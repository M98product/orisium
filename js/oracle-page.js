import { init, $, el, toast, tokenIcon, fmtUsd } from './common.js';
import { connect, signMessage, state as wallet, onChange } from './wallet.js';
init();

const COLORS = ['#d4af6a', '#9aa7e8', '#e8a95b', '#a68cf0', '#e48a7c', '#7fb7e6', '#7fc9a4', '#86a8d8', '#6b8be0', '#9ccf74', '#e07a7a', '#ef8c8c', '#c7b07a', '#8fd0c8', '#d59ae0', '#b8c46a'];
const log = $('#chat-log'), prop = $('#proposal');
const history = []; let busy = false, current = null, pic = 0;

function bubble(role, text, err) {
  const b = el('div', 'msg ' + (role === 'user' ? 'msg-user' : 'msg-ai') + (err ? ' msg-err' : ''));
  b.append(el('p', '', text)); log.append(b); log.scrollTop = log.scrollHeight; return b;
}
function typing() { const b = el('div', 'msg msg-ai'), t = el('span', 'typing'); t.append(el('i'), el('i'), el('i')); b.append(t); log.append(b); log.scrollTop = log.scrollHeight; return b; }

function showRecipe(r, demo) {
  current = r; prop.textContent = '';
  prop.append(el('p', 'prop-k', 'Proposed vault'), el('h3', 'prop-name', r.name), el('span', 'prop-sym', '$' + r.symbol + ' · ' + r.items.length + ' tokens · ' + r.weighting + ' weighting'));
  if (r.rationale) prop.append(el('p', 'prop-why', r.rationale));
  const bar = el('div', 'recipe'); r.items.forEach((it, i) => { const s = el('i'); s.style.background = COLORS[i % 16]; s.style.flexGrow = it.weight; bar.append(s); }); prop.append(bar);
  const ul = el('ul', 'prop-list');
  r.items.forEach((it, i) => { const li = el('li'), sw = el('b'); sw.style.background = COLORS[i % 16];
    const nm = el('span', 'cl-name'); nm.append(tokenIcon(it.symbol, 22), el('strong', '', it.symbol));
    li.append(sw, nm, el('small', '', 'liq ' + fmtUsd(it.liquidity)), el('em', '', it.weight + '%')); ul.append(li); });
  prop.append(ul, el('p', 'prop-sym', 'Blended 24h move of the mix: ' + (r.change24h >= 0 ? '+' : '') + r.change24h + '%'));
  (r.warnings || []).forEach(w => prop.append(el('p', 'prop-warn', w)));
  const act = el('div', 'prop-act'), go = el('a', 'btn btn-gold btn-sm', 'Create this vault'); go.href = '#forge';
  const copy = el('button', 'btn btn-ghost btn-sm', 'Copy recipe'); copy.type = 'button';
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(r.name + ' ($' + r.symbol + ')\n' + r.items.map(it => it.symbol + ' ' + it.weight + '%').join('\n')); toast('Recipe copied'); } catch { toast('Copy not allowed here'); } });
  act.append(go, copy); prop.append(act, el('p', 'prop-note', (demo ? 'Demo token data (HYPE price is live). ' : '') + 'Not financial advice.'));
  prop.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' });
  // feed the create form
  $('#f-name').value = r.name; $('#f-sym').value = r.symbol;
  const fr = $('#f-recipe'); fr.textContent = '';
  const fb = el('div', 'recipe'); r.items.forEach((it, i) => { const s = el('i'); s.style.background = COLORS[i % 16]; s.style.flexGrow = it.weight; fb.append(s); }); fr.append(fb);
  const tags = el('div', 'ff-tags'); r.items.forEach(it => { const t = el('span', 'ff-tag'); t.append(tokenIcon(it.symbol, 18), document.createTextNode(it.symbol + ' ' + it.weight + '%')); tags.append(t); }); fr.append(tags);
  updateSubmit();
}

async function ask(q) {
  q = (q || '').trim(); if (!q || busy) return; busy = true;
  bubble('user', q); history.push({ role: 'user', content: q });
  const t = typing();
  try {
    const r = await fetch('/api/oracle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-10) }) });
    const j = await r.json().catch(() => ({})); t.remove();
    if (!r.ok) { bubble('ai', j.error || 'The Oracle is silent right now.', true); history.pop(); return; }
    bubble('ai', j.reply || '…'); history.push({ role: 'assistant', content: j.reply || '' });
    if (j.recipe) { showRecipe(j.recipe, j.demo); history[history.length - 1].content += '\n[Proposed recipe: ' + j.recipe.items.map(it => it.symbol + ' ' + it.weight + '%').join(', ') + ']'; }
  } catch { t.remove(); bubble('ai', 'Could not reach the Oracle. Check your connection and try again.', true); history.pop(); }
  finally { busy = false; }
}

$('#ask-chat').addEventListener('submit', e => { e.preventDefault(); const i = e.target.q; ask(i.value); i.value = ''; });
$('#chips').addEventListener('click', e => { if (e.target.matches('button')) ask(e.target.textContent); });
const q0 = new URLSearchParams(location.search).get('q'); if (q0) setTimeout(() => ask(q0), 300);
try { const h = JSON.parse(sessionStorage.getItem('ael.recipe') || 'null'); if (h?.recipe) { sessionStorage.removeItem('ael.recipe'); showRecipe(h.recipe, h.demo); bubble('ai', 'Here is the recipe from the home page. Name it, pick a picture and sign below.'); } } catch {}

/* picture picker */
const pics = $('#pics');
for (let i = 0; i < 12; i++) {
  const b = el('button', 'pic' + (i === 0 ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-label', 'Picture ' + (i + 1));
  const img = el('img'); img.src = '/img/v/' + (i + 1) + '.webp'; img.alt = ''; img.loading = 'lazy'; b.append(img);
  b.addEventListener('click', () => { pics.querySelectorAll('.pic').forEach(x => x.classList.remove('on')); b.classList.add('on'); pic = i; });
  pics.append(b);
}

/* create the vault: prepare → sign → publish */
function updateSubmit() {
  const s = $('#f-submit');
  s.disabled = !current;
  s.textContent = !current ? 'Ask the Oracle first' : wallet.address ? 'Sign and publish' : 'Connect wallet to publish';
}
onChange(updateSubmit);
$('#forge-form').addEventListener('submit', async e => {
  e.preventDefault(); if (!current) return;
  const s = $('#f-submit'), note = $('#f-note');
  try {
    if (!wallet.address) { await connect(); return; }
    s.disabled = true; s.textContent = 'Preparing…';
    const body = { name: $('#f-name').value.trim(), symbol: $('#f-sym').value.trim(), rationale: current.rationale, weighting: 'custom',
      items: current.items.map(it => ({ symbol: it.symbol, weight: it.weight })), picture: pic, address: wallet.address };
    const p = await fetch('/api/vaults', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, step: 'prepare' }) });
    const pj = await p.json(); if (!p.ok) throw new Error(pj.error || 'Could not prepare the vault');
    s.textContent = 'Sign in your wallet…';
    const signature = await signMessage(pj.message);
    s.textContent = 'Publishing…';
    const r = await fetch('/api/vaults', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, nonce: pj.nonce, signature }) });
    const v = await r.json(); if (!r.ok) throw new Error(v.error || 'Could not publish');
    toast('Vault published'); location.href = '/vault?id=' + encodeURIComponent(v.id);
  } catch (err) {
    note.textContent = err.code === 4001 ? 'Signature cancelled.' : err.message === 'no-wallet' ? 'No wallet found. Install MetaMask or Rabby.' : err.message;
    updateSubmit();
  }
});
