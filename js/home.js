import { init, $, $$, el, getVaults, getTokens, vaultStats, vaultPic, mixIcons, tokenIcon, fmtPct, ago } from './common.js';
import { hypeUsd, blockNumber } from './chain.js';
init();

/* starfield over the temple sky */
const cv = $('.hero-stars'), cx = cv.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W, H, stars = [], mouse = { x: -999, y: -999 }; const dpr = Math.min(devicePixelRatio || 1, 2);
const size = () => { W = cv.offsetWidth; H = cv.offsetHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  stars = Array.from({ length: Math.round(W * H / 9000) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.2 + .2, vx: (Math.random() - .5) * .06, vy: (Math.random() - .5) * .06, t: Math.random() * 6.28, g: Math.random() < .16 })); };
const draw = () => { cx.clearRect(0, 0, W, H);
  for (let i = 0; i < stars.length; i++) { const s = stars[i]; s.x = (s.x + s.vx + W) % W; s.y = (s.y + s.vy + H) % H; s.t += .02;
    const a = .3 + Math.sin(s.t) * .28; cx.fillStyle = s.g ? `rgba(240,217,164,${a + .2})` : `rgba(239,233,220,${a})`; cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.28); cx.fill();
    if (!s.g) continue;
    for (let j = i + 1; j < stars.length; j++) { const o = stars[j]; if (!o.g) continue; const d = Math.hypot(s.x - o.x, s.y - o.y); if (d < 140) { cx.strokeStyle = `rgba(212,175,106,${(1 - d / 140) * .2})`; cx.lineWidth = .6; cx.beginPath(); cx.moveTo(s.x, s.y); cx.lineTo(o.x, o.y); cx.stroke(); } }
    const dm = Math.hypot(s.x - mouse.x, s.y - mouse.y); if (dm < 170) { cx.strokeStyle = `rgba(240,217,164,${(1 - dm / 170) * .35})`; cx.beginPath(); cx.moveTo(s.x, s.y); cx.lineTo(mouse.x, mouse.y); cx.stroke(); } }
  if (!reduce) requestAnimationFrame(draw); };
addEventListener('resize', size);
$('.hero').addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mouse = { x: e.clientX - b.left, y: e.clientY - b.top }; });
size(); draw();

/* the Oracle, right in the hero */
const out = $('#orc-out'), form = $('#orc-form'), box = $('#orc');
const history = []; let busy = false;
const COLORS = ['#d4af6a', '#9aa7e8', '#e8a95b', '#a68cf0', '#e48a7c', '#7fb7e6', '#7fc9a4', '#86a8d8', '#6b8be0', '#9ccf74', '#e07a7a', '#ef8c8c', '#c7b07a', '#8fd0c8', '#d59ae0', '#b8c46a'];
function typeInto(node, text) {
  return new Promise(res => {
    if (reduce) { node.textContent = text; return res(); }
    let i = 0; const step = () => { i += Math.max(1, Math.round(text.length / 90)); node.textContent = text.slice(0, i); if (i < text.length) requestAnimationFrame(step); else res(); };
    step();
  });
}
async function askOracle(q) {
  q = (q || '').trim(); if (!q || busy) return; busy = true;
  box.classList.add('thinking'); out.hidden = false; out.textContent = '';
  const you = el('p', 'orc-q', q); const ans = el('p', 'orc-a'); const dots = el('span', 'orc-dots'); dots.append(el('i'), el('i'), el('i')); ans.append(dots);
  out.append(you, ans); history.push({ role: 'user', content: q });
  try {
    const r = await fetch('/api/oracle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-8) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { ans.classList.add('err'); ans.textContent = j.error || 'The Oracle is silent right now.'; history.pop(); return; }
    history.push({ role: 'assistant', content: j.reply || '' });
    await typeInto(ans, j.reply || '…');
    if (j.recipe) {
      const rc = j.recipe, card = el('div', 'orc-recipe');
      const top = el('div', 'orc-rtop'); top.append(el('b', '', rc.name), el('span', '', '$' + rc.symbol + ' · ' + rc.items.length + ' tokens'));
      const bar = el('div', 'recipe'); rc.items.forEach((it, i) => { const sg = el('i'); sg.style.background = COLORS[i % 16]; sg.style.flexGrow = it.weight; bar.append(sg); });
      const tags = el('div', 'orc-tags'); rc.items.forEach(it => { const t = el('span'); t.append(tokenIcon(it.symbol, 18), document.createTextNode(it.symbol + ' ' + it.weight + '%')); tags.append(t); });
      const act = el('div', 'orc-act'); const go = el('a', 'btn btn-gold btn-sm', 'Create this vault'); go.href = '/oracle#forge';
      go.addEventListener('click', () => { try { sessionStorage.setItem('ael.recipe', JSON.stringify({ recipe: rc, demo: j.demo })); } catch {} });
      const more = el('a', 'btn btn-ghost btn-sm', 'Refine in the Oracle'); more.href = '/oracle?q=' + encodeURIComponent(q);
      act.append(go, more); card.append(top, bar, tags, act);
      if (j.demo) card.append(el('p', 'orc-note', 'Demo token data (HYPE price is live). Not financial advice.'));
      out.append(card);
      history[history.length - 1].content += '\n[Proposed recipe: ' + rc.items.map(it => it.symbol + ' ' + it.weight + '%').join(', ') + ']';
    }
  } catch { ans.classList.add('err'); ans.textContent = 'Could not reach the Oracle. Try again.'; history.pop(); }
  finally { busy = false; box.classList.remove('thinking'); }
}
form.addEventListener('submit', e => { e.preventDefault(); const v = e.target.q.value; e.target.q.value = ''; askOracle(v); });
$('#orc-chips').addEventListener('click', e => { if (e.target.matches('button')) askOracle(e.target.textContent); });

/* effects: temple parallax, tilt on cards, count-up */
const temple = $('.hero-temple');
if (!reduce) addEventListener('scroll', () => { const y = scrollY; if (y < 1200) temple.style.translate = `0 ${y * 0.25}px`; }, { passive: true });
function tilt(node) {
  if (reduce || matchMedia('(hover: none)').matches) return;
  node.addEventListener('pointermove', e => { const b = node.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
    node.style.transform = `perspective(800px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-3px)`; node.style.setProperty('--mx', (x + .5) * 100 + '%'); node.style.setProperty('--my', (y + .5) * 100 + '%'); });
  node.addEventListener('pointerleave', () => { node.style.transform = ''; });
}
function countUp(node, to, fmt) {
  if (reduce) { node.textContent = fmt(to); return; }
  const t0 = performance.now(), d = 1100; const f = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); node.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}

/* live figures */
hypeUsd().then(p => { countUp($('#ls-price'), p, v => '$' + v.toFixed(2)); }).catch(() => { $('#ls-price').textContent = 'n/a'; });
let firstBlock = true;
const tick = () => blockNumber().then(n => { if (firstBlock) { firstBlock = false; countUp($('#ls-block'), n, v => Math.round(v).toLocaleString('en')); } else $('#ls-block').textContent = n.toLocaleString('en'); }).catch(() => {});
tick(); setInterval(tick, 8000);

/* featured vaults */
Promise.all([getVaults(), getTokens()]).then(([{ vaults }, { tokens }]) => {
  countUp($('#ls-vaults'), vaults.length, v => String(Math.round(v)));
  $('#featured').textContent = '';
  vaults.slice(0, 3).forEach(v => {
    const st = vaultStats(v, tokens);
    const a = el('a', 'vcard'); a.href = '/vault?id=' + encodeURIComponent(v.id);
    const top = el('div', 'vcard-top'); top.append(vaultPic(v, 56));
    const nm = el('div'); nm.append(el('b', '', v.name), el('small', 'mono', '$' + v.symbol + (v.example ? ' · Example' : ' · ' + ago(v.createdAt))));
    top.append(nm); a.append(top, mixIcons(v.items));
    const bot = el('div', 'vcard-bot'); bot.append(el('span', 'mono', '$' + st.price.toFixed(3)), el('span', 'mono ' + (st.change24h >= 0 ? 'up' : 'down'), fmtPct(st.change24h)));
    a.append(bot); $('#featured').append(a); tilt(a);
  });
}).catch(() => { $('#featured').textContent = 'Vaults could not be loaded.'; });
