import { init, $, el, toast, ago } from './common.js';
import { blockNumber, getBlock, gasPrice, hypeUsd } from './chain.js';
import { ensureChain } from './wallet.js';
import { blockUrl } from './config.js';
init();

let blocks = [];
async function refresh() {
  try {
    const n = await blockNumber();
    $('#k-block').textContent = n.toLocaleString('en');
    const need = []; for (let i = 0; i < 10; i++) if (!blocks.find(b => b.number === n - i)) need.push(n - i);
    const got = (await Promise.all(need.map(x => getBlock(x).catch(() => null)))).filter(Boolean);
    blocks = [...got, ...blocks].filter((b, i, a) => a.findIndex(x => x.number === b.number) === i).sort((a, b) => b.number - a.number).slice(0, 10);
    if (blocks.length > 1) { const span = (blocks[0].time - blocks[blocks.length - 1].time) / (blocks[0].number - blocks[blocks.length - 1].number) / 1000; $('#k-bt').textContent = span.toFixed(2) + ' s'; }
    $('#k-block-t').textContent = blocks[0] ? 'mined ' + ago(blocks[0].time) : '';
    const ol = $('#blocks'); ol.textContent = '';
    for (const b of blocks) {
      const li = el('li'); const a = el('a', '', '#' + b.number.toLocaleString('en')); a.href = blockUrl(b.number); a.target = '_blank'; a.rel = 'noopener';
      const bn = el('b'); bn.append(a);
      li.append(bn, el('span', '', b.hash.slice(0, 10) + '…' + b.hash.slice(-6)), el('span', '', b.txs + (b.txs === 1 ? ' tx' : ' txs')), el('span', '', ago(b.time)));
      ol.append(li);
    }
    $('#net-st').textContent = 'Live'; $('#net-st').className = 'st st-live';
  } catch {
    $('#net-st').textContent = 'RPC unreachable'; $('#net-st').className = 'st';
  }
  gasPrice().then(g => { $('#k-gas').textContent = g < 0.01 ? g.toExponential(2) : g.toFixed(3); }).catch(() => {});
  hypeUsd().then(p => { $('#k-px').textContent = '$' + p.toFixed(3); }).catch(() => { $('#k-px').textContent = 'n/a'; });
}
refresh(); setInterval(refresh, 5000);

$('#add-chain').addEventListener('click', async () => {
  try { await ensureChain(); toast('Elysium is ready in your wallet'); }
  catch (e) { toast(e.message === 'no-wallet' ? 'No wallet found. Install MetaMask or Rabby.' : e.code === 4001 ? 'Cancelled' : 'Could not add Elysium'); }
});
