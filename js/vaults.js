import { init, $, $$, el, getVaults, getTokens, vaultStats, vaultPic, mixIcons, spark, series, fmtPct, ago } from './common.js';
import { state as wallet, onChange, short } from './wallet.js';
import { addressUrl } from './config.js';
init();

let all = [], tokens = [], demo = true, filter = 'all', sort = 'new', q = '';
const params = new URLSearchParams(location.search);
if (params.get('f')) filter = params.get('f');

function render() {
  const rows = $('#rows'); rows.textContent = '';
  const me = wallet.address?.toLowerCase();
  let list = all.filter(v =>
    (filter === 'all' || (filter === 'example' && v.example) || (filter === 'community' && !v.example) || (filter === 'mine' && me && v.creator?.toLowerCase() === me)) &&
    (!q || v.name.toLowerCase().includes(q) || v.symbol.toLowerCase().includes(q) || v.items.some(it => it.symbol.toLowerCase().includes(q))));
  list = list.map(v => ({ v, st: vaultStats(v, tokens) }));
  list.sort((a, b) => sort === 'chg' ? b.st.change24h - a.st.change24h : sort === 'tokens' ? b.v.items.length - a.v.items.length : sort === 'name' ? a.v.name.localeCompare(b.v.name) : b.v.createdAt - a.v.createdAt);
  if (!list.length) {
    const e = el('div', 'vempty');
    e.append(el('p', '', filter === 'mine' && !me ? 'Connect your wallet to see the vaults you created.' : filter === 'mine' ? 'You have not created a vault yet.' : 'No vault matches.'));
    const a = el('a', 'btn btn-gold btn-sm', 'Create a vault'); a.href = '/oracle'; e.append(a); rows.append(e); return;
  }
  for (const { v, st } of list) {
    const r = el('a', 'vtr'); r.href = '/vault?id=' + encodeURIComponent(v.id); r.setAttribute('role', 'row');
    const n = el('span', 'vname'); n.append(vaultPic(v, 40)); const t = el('span'); t.append(el('b', '', v.name), el('small', '', '$' + v.symbol)); n.append(t);
    const c = el('span'); c.append(spark(series(v, st), st.change24h >= 0));
    const creator = el('span', 'r vcreator');
    if (v.example) creator.append(el('span', 'badge', 'Example'));
    else { creator.append(el('span', 'mono', short(v.creator))); creator.append(el('small', '', ago(v.createdAt))); }
    r.append(n, mixIcons(v.items), c, el('span', 'r mono', '$' + st.price.toFixed(3)), el('span', 'r mono ' + (st.change24h >= 0 ? 'up' : 'down'), fmtPct(st.change24h)), creator);
    rows.append(r);
  }
}

$$('.pill').forEach(p => {
  if (p.dataset.f === filter) { $$('.pill').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); }); p.classList.add('on'); p.setAttribute('aria-selected', 'true'); }
  p.addEventListener('click', () => {
    $$('.pill').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
    p.classList.add('on'); p.setAttribute('aria-selected', 'true'); filter = p.dataset.f; render();
  });
});
$('#sort').addEventListener('change', e => { sort = e.target.value; render(); });
$('#search').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); render(); });
onChange(() => { if (all.length) render(); });

Promise.all([getVaults(), getTokens()]).then(([vj, tj]) => {
  all = vj.vaults; tokens = tj.tokens; demo = tj.demo;
  $('#vnote').textContent = `${all.length} vaults · ` + (demo ? 'Token prices are demo data (except HYPE, read live on Elysium); 7-day lines are estimates from the mix.' : 'Prices from the live Elysium feed.');
  render();
}).catch(() => { $('#rows').textContent = 'Vaults could not be loaded. Try again in a moment.'; });
