import { init, $, el, getVaults, getTokens, vaultStats, vaultPic, mixIcons, fmtPct, ago } from './common.js';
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

/* ask bar → Oracle page */
$('#ask-hero').addEventListener('submit', e => { e.preventDefault(); const q = e.target.q.value.trim(); location.href = '/oracle' + (q ? '?q=' + encodeURIComponent(q) : ''); });

/* live figures */
hypeUsd().then(p => { $('#ls-price').textContent = '$' + p.toFixed(2); }).catch(() => { $('#ls-price').textContent = 'n/a'; });
const tick = () => blockNumber().then(n => { $('#ls-block').textContent = n.toLocaleString('en'); }).catch(() => {});
tick(); setInterval(tick, 8000);

/* featured vaults */
Promise.all([getVaults(), getTokens()]).then(([{ vaults }, { tokens }]) => {
  $('#ls-vaults').textContent = vaults.length;
  const box = $('#featured'); box.textContent = '';
  vaults.slice(0, 3).forEach(v => {
    const st = vaultStats(v, tokens);
    const a = el('a', 'vcard'); a.href = '/vault?id=' + encodeURIComponent(v.id);
    const top = el('div', 'vcard-top'); top.append(vaultPic(v, 56));
    const nm = el('div'); nm.append(el('b', '', v.name), el('small', 'mono', '$' + v.symbol + (v.example ? ' · Example' : ' · ' + ago(v.createdAt))));
    top.append(nm); a.append(top, mixIcons(v.items));
    const bot = el('div', 'vcard-bot'); bot.append(el('span', 'mono', '$' + st.price.toFixed(3)), el('span', 'mono ' + (st.change24h >= 0 ? 'up' : 'down'), fmtPct(st.change24h)));
    a.append(bot); box.append(a);
  });
}).catch(() => { $('#featured').textContent = 'Vaults could not be loaded.'; });
