// Reads from Elysium through our /api/rpc proxy (falls back to the public RPC directly).
import { CHAIN, HYPE_USD_POOL } from './config.js';

let id = 0;
export async function rpc(method, params = []) {
  const body = JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params });
  const opts = { method: 'POST', headers: { 'content-type': 'application/json' }, body };
  let r;
  try { r = await fetch('/api/rpc', opts); if (!r.ok) throw 0; }
  catch { r = await fetch(CHAIN.rpc, opts); }
  const j = await r.json();
  if (j.error) throw new Error(j.error.message || 'rpc error');
  return j.result;
}

export const hexToNum = (h) => parseInt(h, 16);

export async function blockNumber() { return hexToNum(await rpc('eth_blockNumber')); }

export async function getBlock(n) {
  const b = await rpc('eth_getBlockByNumber', ['0x' + n.toString(16), false]);
  return b && { number: hexToNum(b.number), hash: b.hash, time: hexToNum(b.timestamp) * 1000, txs: b.transactions.length, gasUsed: hexToNum(b.gasUsed), gasLimit: hexToNum(b.gasLimit), miner: b.miner };
}

export async function gasPrice() { return hexToNum(await rpc('eth_gasPrice')) / 1e9; }

export async function balanceOf(addr) { return Number(BigInt(await rpc('eth_getBalance', [addr, 'latest']))) / 1e18; }

// slot0() of the USDC/WHYPE pool: sqrtPriceX96 is the first word.
let priceCache = { at: 0, v: null };
export async function hypeUsd() {
  if (priceCache.v && Date.now() - priceCache.at < 30_000) return priceCache.v;
  const res = await rpc('eth_call', [{ to: HYPE_USD_POOL, data: '0x3850c7bd' }, 'latest']);
  const sqrt = Number(BigInt('0x' + res.slice(2, 66)));
  const p = (sqrt / 2 ** 96) ** 2;           // raw WHYPE per raw USDC
  const usd = 1 / (p * 1e-12);                // USDC has 6 decimals, WHYPE 18
  if (!(usd > 0 && usd < 1e6)) throw new Error('bad price');
  priceCache = { at: Date.now(), v: usd };
  return usd;
}
