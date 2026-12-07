// POST /api/oracle  — the Aelisium Oracle, an AI agent (Groq) that designs composite vaults.
// Body: { messages: [{ role: 'user'|'assistant', content: string }] }
// Reply: { reply: string, recipe: object|null, demo: boolean }
// Env: GROQ_API_KEY (required), GROQ_MODEL (optional), ELYSIUM_TOKENS_URL (optional live token feed)

import { loadTokens, searchTokens, getToken, buildRecipe } from './_tokens.js';

// first model that works wins; GROQ_MODEL (if set) is tried first
const MODELS = [...new Set([process.env.GROQ_MODEL, 'openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'meta-llama/llama-4-scout-17b-16e-instruct', 'llama-3.1-8b-instant'].filter(Boolean))];
let workingModel = null;
const KEY = () => (process.env.GROQ_API_KEY || '').trim();
const MAX_STEPS = 6;

const SYSTEM = `You are the Oracle of Aelisium, an AI agent on the Elysium chain. Aelisium vaults ("composites") are single tokens that hold a fixed recipe of 1 to 16 tokens; the recipe can never change after the vault is forged; users mint with HYPE in one trade and can redeem for the underlying tokens at any time; actions are signed with post-quantum ML-DSA keys.

Your job: help the user design a vault.
- Always use the tools to look at token data. Never invent a token, a price or a figure.
- When the user wants a vault (or asks you to build/forge/make one), pick the tokens with search_tokens/get_token, then call propose_recipe exactly once with your final choice. Prefer tokens with real liquidity; mention thin-liquidity risks.
- If the request is vague, make a sensible choice and say what you assumed, rather than asking many questions.
- Keep replies short: 2 to 5 sentences, plain text only (no markdown, no bold, no tables). Reply in the user's language.
- You never move funds and never sign anything: the user reviews and signs the forge themselves.
- This is not financial advice; say so briefly when you propose a recipe.`;

const TOOLS = [
  { type: 'function', function: { name: 'search_tokens', description: 'List Elysium tokens, filtered and sorted.', parameters: { type: 'object', properties: {
    query: { type: 'string', description: 'part of a symbol or name' },
    category: { type: 'string', enum: ['major', 'stable', 'meme', 'ai', 'defi', 'infra', 'launch'] },
    sort_by: { type: 'string', enum: ['volume', 'liquidity', 'holders', 'mcap', 'change'] },
    min_liquidity: { type: 'number', description: 'minimum pool liquidity in USD' },
    limit: { type: 'integer', minimum: 1, maximum: 30 } } } } },
  { type: 'function', function: { name: 'get_token', description: 'Get one token by symbol.', parameters: { type: 'object', properties: { symbol: { type: 'string' } }, required: ['symbol'] } } },
  { type: 'function', function: { name: 'propose_recipe', description: 'Propose the final vault recipe to the user. Weights are computed by the server from the weighting method; with weighting=custom give a weight per token.', parameters: { type: 'object', properties: {
    name: { type: 'string', description: 'short vault name, e.g. "Elysium Blue Chips"' },
    symbol: { type: 'string', description: '3 to 8 letters' },
    rationale: { type: 'string', description: 'one or two sentences on why' },
    weighting: { type: 'string', enum: ['equal', 'volume', 'liquidity', 'mcap', 'custom'] },
    tokens: { type: 'array', minItems: 1, maxItems: 16, items: { type: 'object', properties: { symbol: { type: 'string' }, weight: { type: 'number' } }, required: ['symbol'] } } },
    required: ['name', 'symbol', 'weighting', 'tokens'] } } }
];

// best-effort per-instance rate limit
const hits = new Map();
function limited(ip) {
  const now = Date.now(), win = 10 * 60_000, max = 25;
  const arr = (hits.get(ip) || []).filter(t => now - t < win);
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}

const slim = t => ({ symbol: t.symbol, name: t.name, category: t.category, price: t.price, change24h: t.change24h, volume24h: t.volume24h, liquidity: t.liquidity, holders: t.holders, mcap: t.mcap });

async function callGroq(model, messages) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY()}` },
    body: JSON.stringify({ model, messages, tools: TOOLS, tool_choice: 'auto', temperature: 0.3, max_tokens: 700 })
  });
  if (r.ok) return (await r.json()).choices?.[0]?.message;
  const j = await r.json().catch(() => ({}));
  const err = new Error(j.error?.message || ('HTTP ' + r.status)); err.status = r.status; err.code = j.error?.code; throw err;
}

async function groq(messages) {
  const order = workingModel ? [workingModel, ...MODELS.filter(m => m !== workingModel)] : MODELS;
  let last;
  for (const model of order) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try { const m = await callGroq(model, messages); workingModel = model; return m; }
      catch (e) {
        last = e;
        if (e.status === 401 || e.status === 403) throw e;              // bad key: no point trying other models
        if (e.status === 429) throw e;                                  // rate limited
        if (e.code === 'tool_use_failed' && attempt === 0) continue;    // model wrote a bad tool call: retry once
        break;                                                          // model missing/decommissioned/other: next model
      }
    }
  }
  throw last;
}

export async function runOracle(history) {
  const { list, live } = await loadTokens();
  const messages = [
    { role: 'system', content: SYSTEM + (live ? '' : '\nNote: token data is a DEMO list until the live Elysium feed is connected; say so in one short clause when you show figures.') },
    ...history
  ];
  let recipe = null;
  for (let step = 0; step < MAX_STEPS; step++) {
    const msg = await groq(messages);
    if (!msg) break;
    const calls = msg.tool_calls || [];
    if (!calls.length) return { reply: (msg.content || '').replace(/\*\*|__|`/g, '').replace(/^#+\s*/gm, '').trim(), recipe, demo: !live };
    messages.push({ role: 'assistant', content: msg.content || '', tool_calls: calls });
    for (const c of calls) {
      let args = {};
      try { args = JSON.parse(c.function.arguments || '{}'); } catch { /* keep empty */ }
      let out;
      if (c.function.name === 'search_tokens') out = { demo: !live, tokens: searchTokens(list, args).map(slim) };
      else if (c.function.name === 'get_token') { const t = getToken(list, args.symbol); out = t ? slim(t) : { error: 'not found' }; }
      else if (c.function.name === 'propose_recipe') { const r = buildRecipe(list, args); if (r.recipe) recipe = r.recipe; out = r.recipe ? { ok: true, recipe: r.recipe, note: 'Shown to the user as a card. Now write your short reply.' } : r; }
      else out = { error: 'unknown tool' };
      messages.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(out) });
    }
  }
  return { reply: recipe ? 'Here is the vault I would forge.' : 'I could not finish that one, try rephrasing?', recipe, demo: !live };
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    // diagnostic: /api/oracle — is the key there, and does Groq accept it?
    const out = { keySet: !!KEY(), keyLooksRight: KEY().startsWith('gsk_'), models: MODELS };
    if (out.keySet) {
      try {
        const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { authorization: `Bearer ${KEY()}` } });
        const j = await r.json().catch(() => ({}));
        out.groqStatus = r.status;
        if (r.ok) { const ids = (j.data || []).map(m => m.id); out.available = MODELS.filter(m => ids.includes(m)); }
        else out.groqError = j.error?.message || 'HTTP ' + r.status;
      } catch (e) { out.groqError = 'Groq unreachable: ' + e.message; }
    }
    res.setHeader('cache-control', 'no-store');
    return res.status(200).json(out);
  }
  if (req.method !== 'POST') { res.setHeader('allow', 'GET, POST'); return res.status(405).json({ error: 'POST only' }); }
  if (!KEY()) return res.status(503).json({ error: 'The Oracle is not configured yet: add GROQ_API_KEY in Vercel, then redeploy.' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
  if (limited(ip)) return res.status(429).json({ error: 'Too many questions, give the Oracle a few minutes.' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const history = (Array.isArray(body?.messages) ? body.messages : [])
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-10)
    .map(m => ({ role: m.role, content: m.content.slice(0, 1200) }));
  if (!history.length || history[history.length - 1].role !== 'user') return res.status(400).json({ error: 'Send a question.' });

  try {
    const out = await runOracle(history);
    res.setHeader('cache-control', 'no-store');
    return res.status(200).json(out);
  } catch (e) {
    console.error(e);
    if (e.status === 429) return res.status(429).json({ error: 'The Oracle is busy (Groq rate limit), try again in a moment.' });
    if (e.status === 401 || e.status === 403) return res.status(502).json({ error: 'Groq refused the API key. Check GROQ_API_KEY in Vercel (it starts with gsk_), then redeploy.' });
    return res.status(502).json({ error: 'The Oracle could not answer: ' + String(e.message || 'unknown error').slice(0, 160) });
  }
}
