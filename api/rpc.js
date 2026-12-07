// POST /api/rpc — read-only JSON-RPC proxy to Elysium (avoids CORS and keeps the RPC URL in one place).
const UPSTREAM = process.env.ELYSIUM_RPC || 'https://rpc.elysium.kinetiq.xyz';
const ALLOWED = new Set(['eth_blockNumber', 'eth_getBlockByNumber', 'eth_getBalance', 'eth_call', 'eth_gasPrice', 'eth_chainId', 'eth_getTransactionByHash', 'eth_getTransactionReceipt', 'eth_getCode']);

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('allow', 'POST'); return res.status(405).json({ error: 'POST only' }); }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const calls = Array.isArray(body) ? body : [body];
  if (!calls.length || calls.length > 10 || calls.some(c => !c || !ALLOWED.has(c.method))) return res.status(400).json({ error: 'method not allowed' });
  try {
    const r = await fetch(UPSTREAM, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json();
    res.setHeader('cache-control', 'no-store');
    return res.status(200).json(j);
  } catch (e) {
    return res.status(502).json({ error: 'Elysium RPC unreachable' });
  }
}
