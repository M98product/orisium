// Real wallet connection (any EIP-1193 wallet: MetaMask, Rabby, OKX…), locked to Elysium.
import { CHAIN } from './config.js';
import { balanceOf } from './chain.js';

const listeners = new Set();
export const state = { address: null, chainId: null, balance: null };
const eth = () => window.ethereum;
const emit = () => listeners.forEach(f => f({ ...state }));
export const onChange = (f) => { listeners.add(f); f({ ...state }); return () => listeners.delete(f); };
export const short = (a) => a ? a.slice(0, 6) + '…' + a.slice(-4) : '';

async function refreshBalance() {
  if (!state.address) return;
  try { state.balance = await balanceOf(state.address); } catch { state.balance = null; }
  emit();
}

export async function ensureChain() {
  const p = eth(); if (!p) throw new Error('no-wallet');
  const cur = await p.request({ method: 'eth_chainId' });
  if (parseInt(cur, 16) === CHAIN.id) return;
  try {
    await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CHAIN.hex }] });
  } catch (e) {
    if (e.code === 4902 || /Unrecognized|not added/i.test(e.message || '')) {
      await p.request({ method: 'wallet_addEthereumChain', params: [{ chainId: CHAIN.hex, chainName: CHAIN.name, nativeCurrency: CHAIN.currency, rpcUrls: [CHAIN.rpc], blockExplorerUrls: [CHAIN.explorer] }] });
    } else throw e;
  }
}

export async function connect() {
  const p = eth();
  if (!p) throw new Error('no-wallet');
  const accs = await p.request({ method: 'eth_requestAccounts' });
  state.address = accs[0] || null;
  try { await ensureChain(); } catch (e) { if (e.code === 4001) throw e; }
  state.chainId = parseInt(await p.request({ method: 'eth_chainId' }), 16);
  try { localStorage.setItem('ael.wallet', '1'); } catch {}
  emit(); refreshBalance();
  return state.address;
}

export function disconnect() {
  state.address = null; state.balance = null;
  try { localStorage.removeItem('ael.wallet'); } catch {}
  emit();
}

export async function signMessage(msg) {
  if (!state.address) await connect();
  return eth().request({ method: 'personal_sign', params: [msg, state.address] });
}

// restore a previous session silently
(async () => {
  const p = eth(); if (!p) return;
  let wanted = false; try { wanted = localStorage.getItem('ael.wallet') === '1'; } catch {}
  if (wanted) {
    try {
      const accs = await p.request({ method: 'eth_accounts' });
      if (accs[0]) { state.address = accs[0]; state.chainId = parseInt(await p.request({ method: 'eth_chainId' }), 16); emit(); refreshBalance(); }
    } catch {}
  }
  p.on?.('accountsChanged', (a) => { state.address = a[0] || null; emit(); refreshBalance(); });
  p.on?.('chainChanged', (c) => { state.chainId = parseInt(c, 16); emit(); refreshBalance(); });
})();
