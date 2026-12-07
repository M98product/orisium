// Token data for the Oracle.
// If ELYSIUM_TOKENS_URL is set, the list is fetched from there (a JSON array, or { tokens: [...] })
// using the same fields as DEMO_TOKENS below. Otherwise the demo list is used and every answer says so.

export const DEMO_TOKENS = [
  { symbol: 'HYPE', name: 'Hyperliquid', price: 31.42, change24h: 2.8, volume24h: 18400000, liquidity: 42000000, holders: 51200, mcap: 10500000000, category: 'major' },
  { symbol: 'WETH', name: 'Wrapped Ether', price: 3420.5, change24h: 1.1, volume24h: 9800000, liquidity: 26000000, holders: 18400, mcap: 411000000000, category: 'major' },
  { symbol: 'WBTC', name: 'Wrapped Bitcoin', price: 98120, change24h: 0.6, volume24h: 7600000, liquidity: 21000000, holders: 12100, mcap: 1930000000000, category: 'major' },
  { symbol: 'USDC', name: 'USD Coin', price: 1.0, change24h: 0.0, volume24h: 22000000, liquidity: 58000000, holders: 64000, mcap: 72000000000, category: 'stable' },
  { symbol: 'ATHN', name: 'Athena', price: 0.0182, change24h: 12.4, volume24h: 640000, liquidity: 310000, holders: 2140, mcap: 1820000, category: 'launch' },
  { symbol: 'AGORA', name: 'Agora', price: 0.0041, change24h: -6.2, volume24h: 210000, liquidity: 120000, holders: 980, mcap: 410000, category: 'launch' },
  { symbol: 'LYRA', name: 'Lyra AI', price: 0.0093, change24h: 4.7, volume24h: 380000, liquidity: 240000, holders: 1460, mcap: 930000, category: 'ai' },
  { symbol: 'NYX', name: 'Nyx', price: 0.0027, change24h: 21.3, volume24h: 520000, liquidity: 95000, holders: 1890, mcap: 270000, category: 'meme' },
  { symbol: 'DELPH', name: 'Delphi', price: 0.214, change24h: 3.2, volume24h: 1450000, liquidity: 1800000, holders: 6900, mcap: 21400000, category: 'defi' },
  { symbol: 'ORACL', name: 'Oracle Cat', price: 0.00061, change24h: -14.8, volume24h: 160000, liquidity: 22000, holders: 640, mcap: 61000, category: 'meme' },
  { symbol: 'ICAR', name: 'Icarus', price: 0.0115, change24h: 8.9, volume24h: 450000, liquidity: 210000, holders: 2310, mcap: 1150000, category: 'meme' },
  { symbol: 'NEURA', name: 'Neura Agents', price: 0.0388, change24h: 5.5, volume24h: 870000, liquidity: 520000, holders: 3020, mcap: 3880000, category: 'ai' },
  { symbol: 'AEGIS', name: 'Aegis', price: 0.072, change24h: -1.9, volume24h: 690000, liquidity: 1100000, holders: 4100, mcap: 7200000, category: 'defi' },
  { symbol: 'PEPEL', name: 'Pepe Elysium', price: 0.0000043, change24h: 33.0, volume24h: 980000, liquidity: 140000, holders: 4720, mcap: 430000, category: 'meme' },
  { symbol: 'KRON', name: 'Kronos', price: 0.0066, change24h: 2.1, volume24h: 140000, liquidity: 160000, holders: 870, mcap: 660000, category: 'infra' },
  { symbol: 'GRID', name: 'Gridcore', price: 0.051, change24h: -3.6, volume24h: 330000, liquidity: 410000, holders: 1650, mcap: 5100000, category: 'infra' },
  { symbol: 'SOLA', name: 'Solaris AI', price: 0.0154, change24h: 9.8, volume24h: 610000, liquidity: 280000, holders: 2580, mcap: 1540000, category: 'ai' },
  { symbol: 'DRAC', name: 'Drachma', price: 0.0009, change24h: -22.5, volume24h: 90000, liquidity: 8000, holders: 410, mcap: 90000, category: 'meme' }
];

let cache = { at: 0, list: null, live: false };

// live HYPE/USD from the Ramses USDC/WHYPE pool on Elysium (slot0 → sqrtPriceX96)
let hypeCache = { at: 0, v: null };
export async function liveHypeUsd() {
  if (hypeCache.v && Date.now() - hypeCache.at < 60_000) return hypeCache.v;
  try {
    const r = await fetch(process.env.ELYSIUM_RPC || 'https://rpc.elysium.kinetiq.xyz', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: '0xD329b88BA62483918c3F6c9421178345cF9EEBc2', data: '0x3850c7bd' }, 'latest'] }) });
    const j = await r.json();
    const sqrt = Number(BigInt('0x' + j.result.slice(2, 66)));
    const usd = 1 / (((sqrt / 2 ** 96) ** 2) * 1e-12);
    if (usd > 0 && usd < 1e6) { hypeCache = { at: Date.now(), v: usd }; return usd; }
  } catch { /* keep demo price */ }
  return null;
}

export async function loadTokens() {
  const url = process.env.ELYSIUM_TOKENS_URL;
  if (!url) {
    const h = await liveHypeUsd();
    const list = h ? DEMO_TOKENS.map(t => t.symbol === 'HYPE' ? { ...t, price: +h.toFixed(4), livePrice: true } : t) : DEMO_TOKENS;
    return { list, live: false };
  }
  if (cache.list && Date.now() - cache.at < 60_000) return cache;
  try {
    const r = await fetch(url, { headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('status ' + r.status);
    const j = await r.json();
    const arr = Array.isArray(j) ? j : j.tokens;
    if (!Array.isArray(arr) || !arr.length) throw new Error('empty');
    const list = arr.map(t => ({
      symbol: String(t.symbol || '').toUpperCase(), name: String(t.name || t.symbol || ''),
      address: t.address, price: +t.price || 0, change24h: +t.change24h || 0, volume24h: +t.volume24h || 0,
      liquidity: +t.liquidity || 0, holders: +t.holders || 0, mcap: +t.mcap || 0, category: t.category || 'other'
    })).filter(t => t.symbol);
    cache = { at: Date.now(), list, live: true };
    return cache;
  } catch (e) {
    console.error('token feed failed, using demo list:', e.message);
    return { list: DEMO_TOKENS, live: false };
  }
}

const KEYS = { volume: 'volume24h', liquidity: 'liquidity', holders: 'holders', mcap: 'mcap', change: 'change24h' };

export function searchTokens(list, { query, category, sort_by = 'volume', limit = 10, min_liquidity = 0 } = {}) {
  const q = (query || '').toLowerCase().trim();
  let r = list.filter(t =>
    (!q || t.symbol.toLowerCase().includes(q) || t.name.toLowerCase().includes(q)) &&
    (!category || t.category === category) &&
    t.liquidity >= (+min_liquidity || 0));
  const k = KEYS[sort_by] || 'volume24h';
  r.sort((a, b) => b[k] - a[k]);
  return r.slice(0, Math.min(Math.max(+limit || 10, 1), 30));
}

export function getToken(list, symbol) {
  return list.find(t => t.symbol === String(symbol || '').toUpperCase()) || null;
}

// Build a recipe from symbols + a weighting method (or custom weights). Returns { recipe } or { error }.
export function buildRecipe(list, { name, symbol, rationale, weighting = 'equal', tokens = [] }) {
  if (!Array.isArray(tokens) || !tokens.length) return { error: 'tokens is empty' };
  if (tokens.length > 16) return { error: 'a vault holds at most 16 tokens' };
  const picked = [], unknown = [];
  for (const it of tokens) {
    const sym = typeof it === 'string' ? it : it.symbol;
    const t = getToken(list, sym);
    if (!t) unknown.push(sym); else if (!picked.find(p => p.t.symbol === t.symbol)) picked.push({ t, w: typeof it === 'object' ? +it.weight || 0 : 0 });
  }
  if (unknown.length) return { error: 'unknown tokens: ' + unknown.join(', ') + '. Use search_tokens to find real symbols.' };
  const k = { volume: 'volume24h', liquidity: 'liquidity', mcap: 'mcap' }[weighting];
  let raw = picked.map(p => weighting === 'custom' ? p.w : k ? Math.sqrt(p.t[k]) : 1);
  if (raw.some(x => !(x > 0))) raw = raw.map(x => x > 0 ? x : 1);
  const sum = raw.reduce((a, b) => a + b, 0);
  // weights in whole percent, summing to exactly 100
  let w = raw.map(x => Math.max(1, Math.floor(x / sum * 100)));
  let diff = 100 - w.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => i).sort((a, b) => raw[b] - raw[a]);
  for (let i = 0; diff !== 0; i = (i + 1) % order.length) { const j = order[i]; if (diff > 0) { w[j]++; diff--; } else if (w[j] > 1) { w[j]--; diff++; } }
  const items = picked.map((p, i) => ({ symbol: p.t.symbol, name: p.t.name, weight: w[i], price: p.t.price, change24h: p.t.change24h, liquidity: p.t.liquidity }));
  const change = items.reduce((a, it) => a + it.change24h * it.weight / 100, 0);
  const warnings = items.filter(it => it.liquidity < 50_000).map(it => `${it.symbol} has thin liquidity ($${Math.round(it.liquidity).toLocaleString('en')}), so buying it through the zap may slip.`);
  return {
    recipe: {
      name: String(name || 'Oracle Vault').slice(0, 40),
      symbol: String(symbol || 'ORV').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'ORV',
      rationale: String(rationale || '').slice(0, 400),
      weighting, items,
      sharePrice: 1, // a new vault starts at 1 HYPE-equivalent per share; amounts per share are derived from it at forge time
      change24h: +change.toFixed(2),
      warnings
    }
  };
}
