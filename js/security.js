import { init, $, $$ } from './common.js';
init();
const max = 5344;
const bars = $('#bars');
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  $$('.bar-row', bars).forEach(r => { $('.pq', r).style.width = (r.dataset.pq / max * 100) + '%'; $('.ec', r).style.width = Math.max(r.dataset.ec / max * 100, .8) + '%'; });
  io.unobserve(e.target);
}), { threshold: .2 });
io.observe(bars);
const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.random() * 16 | 0]).join('');
$('#sign-demo').addEventListener('click', e => {
  e.preventDefault(); const out = $('#demo-out'); out.hidden = false; const full = hex(3309 * 2); let i = 0;
  const step = () => { i += 180; out.textContent = '0x' + full.slice(0, i); if (i < 1200) requestAnimationFrame(step); else out.textContent = '0x' + full.slice(0, 1200) + '… (3,309 bytes · illustration)'; };
  step();
});
