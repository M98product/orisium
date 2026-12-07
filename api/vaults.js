// /api/vaults
//   GET            -> { vaults: [...], storage: 'blob'|'memory' }
//   GET ?id=xxx    -> one vault
//   POST           -> create a vault from a recipe, signed by the creator's wallet
// Storage: Vercel Blob when BLOB_READ_WRITE_TOKEN is set (Vercel → Storage → Blob), else memory (lost on redeploy).
import { verifyMessage, isAddress } from 'viem';
import { loadTokens, buildRecipe } from './_tokens.js';
import { forgeMessage } from './_forge.js';

const EXAMPLES = [
  { id: 'core', name: 'Elysium Core', symbol: 'CORE', picture: 4, weighting: 'liquidity', items: [['USDC', 31], ['HYPE', 27], ['WETH', 22], ['WBTC', 20]], days: 9, rationale: 'The deepest pools on Elysium plus a stablecoin.' },
  { id: 'agents', name: 'Agent Index', symbol: 'AGNT', picture: 0, weighting: 'volume', items: [['NEURA', 40], ['SOLA', 33], ['LYRA', 27]], days: 4, rationale: 'The most traded AI agent tokens.' },
  { id: 'agora', name: 'Meme Agora', symbol: 'AGORA', picture: 7, weighting: 'equal', items: [['PEPEL', 20], ['NYX', 20], ['ICAR', 20], ['ORACL', 20], ['DRAC', 20]], days: 6, rationale: 'Five Elysium memes in equal parts.' },
  { id: 'delphi', name: 'DeFi Pillars', symbol: 'PILR', picture: 2, weighting: 'mcap', items: [['DELPH', 38], ['AEGIS', 30], ['GRID', 20], ['HYPE', 12]], days: 12, rationale: 'The protocols the chain runs on.' },
  { id: 'olympus', name: 'Olympus Ten', symbol: 'OLY10', picture: 5, weighting: 'volume', items: [['HYPE', 18], ['USDC', 14], ['WETH', 12], ['WBTC', 11], ['DELPH', 9], ['NEURA', 8], ['AEGIS', 8], ['SOLA', 7], ['PEPEL', 7], ['ICAR', 6]], days: 2, rationale: 'The ten most traded tokens on Elysium.' }
].map(e => ({ id: e.id, name: e.name, symbol: e.symbol, picture: e.picture, weighting: e.weighting, rationale: e.rationale,
  items: e.items.map(([symbol, weight]) => ({ symbol, weight })), creator: null, example: true, createdAt: Date.now() - e.days * 864e5 }));

const mem = new Map();
const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

async function listStored() {
  if (!hasBlob()) return [...mem.values()];
  const { list } = await import('@vercel/blob');
  const { blobs } = await list({ prefix: 'vaults/', limit: 200 });
  const out = await Promise.all(blobs.map(b => fetch(b.url).then(r => r.json()).catch(() => null)));
  return out.filter(Boolean);
}
async function save(v) {
  if (!hasBlob()) { mem.set(v.id, v); return; }
  const { put } = await import('@vercel/blob');
  await put(`vaults/${v.id}.json`, JSON.stringify(v), { access: 'public', contentType: 'application/json', addRandomSuffix: false });
}

// simple per-instance limit on creations
const hits = new Map();
const limited = (ip) => { const now = Date.now(); const a = (hits.get(ip) || []).filter(t => now - t < 3600e3); a.push(now); hits.set(ip, a); return a.length > 10; };

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const stored = await listStored();
      const all = [...stored.sort((a, b) => b.createdAt - a.createdAt), ...EXAMPLES];
      res.setHeader('cache-control', 'no-store');
      if (req.query?.id) {
        const v = all.find(x => x.id === String(req.query.id));
        return v ? res.status(200).json(v) : res.status(404).json({ error: 'not found' });
      }
      return res.status(200).json({ vaults: all, storage: hasBlob() ? 'blob' : 'memory' });
    }
    if (req.method !== 'POST') { res.setHeader('allow', 'GET, POST'); return res.status(405).json({ error: 'GET or POST' }); }

    let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
    if (limited(ip)) return res.status(429).json({ error: 'Too many vaults created, try again later.' });
    const { address, signature } = b || {};
    if (!isAddress(String(address || ''))) return res.status(400).json({ error: 'Connect a wallet first.' });
    const prepare = b.step === 'prepare';
    const nonce = prepare ? Date.now() : Number(b.nonce);
    if (!prepare && !(Math.abs(Date.now() - nonce) < 10 * 60e3)) return res.status(400).json({ error: 'Signature expired, sign again.' });

    const { list } = await loadTokens();
    const built = buildRecipe(list, { name: b.name, symbol: b.symbol, rationale: b.rationale, weighting: b.weighting || 'custom', tokens: b.items });
    if (built.error) return res.status(400).json({ error: built.error });
    const r = built.recipe;
    const msg = forgeMessage({ name: r.name, symbol: r.symbol, items: r.items, address, nonce });
    if (prepare) return res.status(200).json({ message: msg, nonce, recipe: r });
    const ok = await verifyMessage({ address, message: msg, signature }).catch(() => false);
    if (!ok) return res.status(401).json({ error: 'The signature does not match this wallet.' });

    const v = { id: r.symbol.toLowerCase() + '-' + Number(nonce).toString(36), name: r.name, symbol: r.symbol, picture: Math.max(0, Math.min(11, b.picture | 0)),
      weighting: r.weighting, rationale: r.rationale, items: r.items.map(it => ({ symbol: it.symbol, weight: it.weight })),
      creator: address, signature, createdAt: Date.now(), example: false };
    await save(v);
    return res.status(201).json(v);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Could not save the vault.' });
  }
}
