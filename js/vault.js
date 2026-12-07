import { init, $, $$, el, toast, getVault, getTokens, vaultStats, vaultPic, tokenIcon, series, sparkPath, fmtUsd, fmtPct, ago } from './common.js';
import { connect, onChange, state as wallet, short } from './wallet.js';
import { hypeUsd } from './chain.js';
import { addressUrl, CONTRACTS } from './config.js';
init();

const COLORS = ['#d4af6a', '#9aa7e8', '#e8a95b', '#a68cf0', '#e48a7c', '#7fb7e6', '#7fc9a4', '#86a8d8', '#6b8be0', '#9ccf74', '#e07a7a', '#ef8c8c', '#c7b07a', '#8fd0c8', '#d59ae0', '#b8c46a'];
const id = new URLSearchParams(location.search).get('id');
let v, st, px = null, mode = 'mint';

function head() {
  const h = $('#vhead'); h.textContent = '';
  const pic = vaultPic(v, 96); pic.classList.add('vpic-lg');
  const info = el('div', 'vhead-info');
  info.append(el('p', 'eyebrow-line', v.example ? 'Example vault' : 'Community vault'));
  const t = el('h1', 'h1'); t.textContent = v.name + ' '; t.append(el('em', '', '$' + v.symbol)); info.append(t);
  const meta = el('p', 'vmeta');
  if (v.example) meta.append(el('span', 'badge', 'Example'), document.createTextNode(' Made by Aelisium to show what a vault looks like.'));
  else { meta.append(document.createTextNode('Created by ')); const a = el('a', 'link-gold mono', short(v.creator)); a.href = addressUrl(v.creator); a.target = '_blank'; a.rel = 'noopener'; meta.append(a, document.createTextNode(' · ' + ago(v.createdAt) + ' · signed')); }
  info.append(meta);
  const stats = el('dl', 'vstats');
  [['Per share', '$' + st.price.toFixed(4)], ['24h', fmtPct(st.change24h)], ['Tokens', String(v.items.length)], ['Thinnest pool', fmtUsd(st.minLiquidity)]].forEach(([k, val], i) => {
    const d = el('div'); d.append(el('dt', '', k)); const dd = el('dd', 'mono' + (i === 1 ? (st.change24h >= 0 ? ' up' : ' down') : ''), val); d.append(dd); stats.append(d);
  });
  h.append(pic, info, stats);
  document.title = v.name + ' ($' + v.symbol + ') · Aelisium';
}

function composition(tokens) {
  const map = Object.fromEntries(tokens.map(t => [t.symbol, t]));
  $('#vweight').textContent = v.weighting ? v.weighting + ' weighting' : '';
  const ns = 'http://www.w3.org/2000/svg', d = $('#donut'); d.textContent = '';
  let a0 = -Math.PI / 2; const R = 52, r = 34;
  v.items.forEach((it, i) => {
    const a1 = a0 + it.weight / 100 * Math.PI * 2, gap = .012;
    const p = (a, rad) => [60 + rad * Math.cos(a), 60 + rad * Math.sin(a)];
    const [x0, y0] = p(a0 + gap, R), [x1, y1] = p(a1 - gap, R), [x2, y2] = p(a1 - gap, r), [x3, y3] = p(a0 + gap, r), big = a1 - a0 > Math.PI ? 1 : 0;
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', `M${x0},${y0}A${R},${R} 0 ${big} 1 ${x1},${y1}L${x2},${y2}A${r},${r} 0 ${big} 0 ${x3},${y3}Z`); path.setAttribute('fill', COLORS[i % 16]);
    d.append(path); a0 = a1;
  });
  const ul = $('#comp'); ul.textContent = '';
  v.items.forEach((it, i) => {
    const t = map[it.symbol] || {}; const li = el('li');
    const sw = el('b'); sw.style.background = COLORS[i % 16];
    const nm = el('span', 'cl-name'); nm.append(tokenIcon(it.symbol, 26)); const tx = el('span'); tx.append(el('strong', '', it.symbol), el('small', '', t.name || '')); nm.append(tx);
    li.append(sw, nm, el('span', 'mono muted', t.price != null ? fmtUsd(t.price) : '—'), el('span', 'mono ' + ((t.change24h || 0) >= 0 ? 'up' : 'down'), t.change24h != null ? fmtPct(t.change24h) : '—'), el('em', 'mono', it.weight + '%'));
    ul.append(li);
  });
  if (v.rationale) { $('#vwhy-card').hidden = false; $('#vwhy').textContent = v.rationale; }
}

function chart() {
  const pts = series(v, st, 84), s = $('#vchart'), ns = 'http://www.w3.org/2000/svg'; s.textContent = '';
  const up = st.change24h >= 0, col = up ? '#7fc9a4' : '#e48a7c';
  const line = sparkPath(pts, 600, 180, 12);
  const g = document.createElementNS(ns, 'linearGradient'); g.id = 'vg'; g.setAttribute('x1', 0); g.setAttribute('x2', 0); g.setAttribute('y1', 0); g.setAttribute('y2', 1);
  [[0, .25], [1, 0]].forEach(([o, op]) => { const st = document.createElementNS(ns, 'stop'); st.setAttribute('offset', o); st.setAttribute('stop-color', col); st.setAttribute('stop-opacity', op); g.append(st); });
  const defs = document.createElementNS(ns, 'defs'); defs.append(g); s.append(defs);
  const area = document.createElementNS(ns, 'path'); area.setAttribute('d', line + 'L600,180L0,180Z'); area.setAttribute('fill', 'url(#vg)'); s.append(area);
  const p = document.createElementNS(ns, 'path'); p.setAttribute('d', line); p.setAttribute('fill', 'none'); p.setAttribute('stroke', col); p.setAttribute('stroke-width', 2); p.setAttribute('vector-effect', 'non-scaling-stroke'); s.append(p);
}

function quote() {
  const amt = parseFloat($('#amt').value) || 0;
  $('#q-px').textContent = px ? '$' + px.toFixed(2) : '—';
  if (!amt || !px) { $('#q-usd').textContent = '—'; $('#q-out').textContent = '—'; return; }
  if (mode === 'mint') { const usd = amt * px; $('#q-usd').textContent = fmtUsd(usd); $('#q-out').textContent = (usd / st.price).toFixed(4) + ' ' + v.symbol; }
  else { const usd = amt * st.price; $('#q-usd').textContent = fmtUsd(usd); $('#q-out').textContent = v.items.length + ' tokens · ' + fmtUsd(usd); }
}

function mintButton(s) {
  const b = $('#mint-btn'), note = $('#mint-note');
  $('#fld-bal').textContent = s.address ? (mode === 'mint' ? 'Balance: ' + (s.balance == null ? '…' : s.balance.toFixed(4) + ' HYPE') : 'Your shares: 0 ' + v?.symbol) : 'Connect a wallet to see your balance';
  if (!s.address) { b.textContent = 'Connect wallet'; b.disabled = false; note.textContent = ''; return; }
  if (!CONTRACTS.factory) { b.textContent = mode === 'mint' ? 'Mint' : 'Redeem'; b.disabled = true; note.textContent = 'Minting opens when the Aelisium vault contracts are deployed on Elysium. This recipe is published and ready.'; return; }
  b.textContent = mode === 'mint' ? 'Mint' : 'Redeem'; b.disabled = false; note.textContent = '';
}

$$('.seg2 button').forEach(b => b.addEventListener('click', () => {
  $$('.seg2 button').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); }); b.classList.add('on'); b.setAttribute('aria-selected', 'true');
  mode = b.dataset.m; $('#fld-k').textContent = mode === 'mint' ? 'You pay' : 'You hand back'; $('#fld-u').textContent = mode === 'mint' ? 'HYPE' : (v ? v.symbol : 'shares');
  mintButton(wallet); quote();
}));
$('#amt').addEventListener('input', quote);
$('#mint-btn').addEventListener('click', async () => {
  if (!wallet.address) { try { await connect(); } catch (e) { toast(e.message === 'no-wallet' ? 'No wallet found. Install MetaMask or Rabby.' : 'Connection cancelled'); } return; }
});
$('#copy-recipe').addEventListener('click', async () => { try { await navigator.clipboard.writeText(v.name + ' ($' + v.symbol + ')\n' + v.items.map(it => it.symbol + ' ' + it.weight + '%').join('\n')); toast('Recipe copied'); } catch { toast('Copy not allowed here'); } });
$('#share').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); toast('Link copied'); } catch { toast(location.href); } });

if (!id) location.replace('/vaults');
Promise.all([getVault(id), getTokens()]).then(([vault, { tokens }]) => {
  v = vault; st = vaultStats(v, tokens);
  head(); composition(tokens); chart(); onChange(mintButton);
  hypeUsd().then(p => { px = p; quote(); }).catch(() => { const h = tokens.find(t => t.symbol === 'HYPE'); px = h ? h.price : null; quote(); });
}).catch(e => {
  $('#vhead').textContent = '';
  const box = el('div', 'vempty'); box.append(el('p', '', e.message === 'not-found' ? 'This vault does not exist.' : 'The vault could not be loaded.'));
  const a = el('a', 'btn btn-gold btn-sm', 'See all vaults'); a.href = '/vaults'; box.append(a); $('#vhead').append(box);
  $('.vgrid').hidden = true;
});
