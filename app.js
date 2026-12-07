(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* toast */
  const toast = $('#toast'); let tt;
  const say = (m) => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2200); };

  /* ca copy, connect, burger */
  $('.ca').addEventListener('click', () => say('Contract address coming at launch'));
  $('#connect').addEventListener('click', () => say('Wallet connection opens with the testnet'));
  const burger = $('.burger');
  burger.addEventListener('click', () => { const o = $('.links').classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  $$('.links a').forEach(a => a.addEventListener('click', () => $('.links').classList.remove('open')));

  /* starfield: Elysian constellations */
  const cv = $('.hero-stars'), cx = cv.getContext('2d');
  let W, H, stars = [], dpr = Math.min(devicePixelRatio || 1, 2), mouse = { x: -999, y: -999 };
  const size = () => {
    W = cv.offsetWidth; H = cv.offsetHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(W * H / 9000);
    stars = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.3 + .2, vx: (Math.random() - .5) * .08, vy: (Math.random() - .5) * .08, t: Math.random() * 6.28, g: Math.random() < .18 }));
  };
  const draw = () => {
    cx.clearRect(0, 0, W, H);
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.x += s.vx; s.y += s.vy; s.t += .02;
      if (s.x < 0) s.x = W; if (s.x > W) s.x = 0; if (s.y < 0) s.y = H; if (s.y > H) s.y = 0;
      const a = .35 + Math.sin(s.t) * .3;
      cx.fillStyle = s.g ? `rgba(240,217,164,${a + .2})` : `rgba(239,233,220,${a})`;
      cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.28); cx.fill();
      if (!s.g) continue;
      for (let j = i + 1; j < stars.length; j++) {
        const o = stars[j]; if (!o.g) continue;
        const d = Math.hypot(s.x - o.x, s.y - o.y);
        if (d < 150) { cx.strokeStyle = `rgba(212,175,106,${(1 - d / 150) * .22})`; cx.lineWidth = .6; cx.beginPath(); cx.moveTo(s.x, s.y); cx.lineTo(o.x, o.y); cx.stroke(); }
      }
      const dm = Math.hypot(s.x - mouse.x, s.y - mouse.y);
      if (dm < 180) { cx.strokeStyle = `rgba(240,217,164,${(1 - dm / 180) * .4})`; cx.beginPath(); cx.moveTo(s.x, s.y); cx.lineTo(mouse.x, mouse.y); cx.stroke(); }
    }
    if (!reduce) requestAnimationFrame(draw);
  };
  addEventListener('resize', size);
  $('.hero').addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mouse = { x: e.clientX - b.left, y: e.clientY - b.top }; });
  $('.hero').addEventListener('pointerleave', () => mouse = { x: -999, y: -999 });
  size(); draw();

  /* token palette */
  const TOK = [
    ['HYPE', '#d4af6a'], ['ETH', '#9aa7e8'], ['BTC', '#e8a95b'], ['SOL', '#a68cf0'], ['PAL', '#e48a7c'],
    ['USDC', '#7fb7e6'], ['ZEN', '#7fc9a4'], ['ARB', '#86a8d8'], ['LINK', '#6b8be0'], ['PEPE', '#9ccf74'], ['AVAX', '#e07a7a'], ['OP', '#ef8c8c']
  ];

  /* hero recipe bar cycles through example recipes */
  const recipes = [[[0, 30], [1, 25], [2, 25], [4, 20]], [[3, 40], [6, 35], [9, 25]], [[1, 20], [2, 20], [5, 20], [7, 15], [8, 15], [0, 10]]];
  const rc = $('#recipe'); const leg = document.createElement('div'); leg.className = 'recipe-legend'; rc.after(leg);
  let ri = 0;
  const paint = () => {
    const r = recipes[ri++ % recipes.length];
    rc.innerHTML = r.map(([t, w]) => `<i style="background:${TOK[t][1]};flex-grow:${w}"></i>`).join('');
    leg.innerHTML = r.map(([t, w]) => `<span><b style="background:${TOK[t][1]}"></b>${TOK[t][0]} ${w}%</span>`).join('');
  };
  paint(); if (!reduce) setInterval(paint, 3800);

  /* sample vaults */
  const seed = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const V = [
    { n: 'Pantheon', s: 'PNTH', mix: [0, 1, 2, 4], px: 1.284, ch: 4.2, h: 412, age: 1 },
    { n: 'Bedrock', s: 'BDRK', mix: [1, 2, 5], px: 0.982, ch: -0.6, h: 288, age: 4 },
    { n: 'Quantum Five', s: 'QF5', mix: [4, 0, 6, 1, 3], px: 2.117, ch: 7.9, h: 191, age: 2 },
    { n: 'Meme Agora', s: 'AGORA', mix: [9, 3, 0, 6, 11, 10], px: 0.341, ch: -3.4, h: 640, age: 3 },
    { n: 'Olympus L2', s: 'OLY', mix: [7, 11, 8, 1], px: 1.003, ch: 1.1, h: 97, age: 6, unpriced: true },
    { n: 'Hestia Stable', s: 'HEST', mix: [5, 1], px: 1.0, ch: 0.02, h: 0, age: 5 }
  ];
  V.forEach((v, i) => { const r = seed(i + 7); let y = 50; v.pts = Array.from({ length: 30 }, () => (y += (r() - .48 + v.ch / 60) * 9)); });
  const spark = (pts, up) => {
    const mn = Math.min(...pts), mx = Math.max(...pts), w = 120, h = 32;
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1) * w).toFixed(1)},${(h - 3 - (p - mn) / (mx - mn || 1) * (h - 6)).toFixed(1)}`).join('');
    const c = up ? '#7fc9a4' : '#e48a7c';
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="${c}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
  };
  let filter = 'all', sort = 'new';
  const render = () => {
    let list = V.filter(v => filter === 'all' || (filter === 'priced' ? !v.unpriced : v.h > 0));
    list.sort((a, b) => sort === 'new' ? a.age - b.age : sort === 'hold' ? b.h - a.h : b.ch - a.ch);
    $('#rows').innerHTML = list.map(v => `
      <div class="tr" role="row">
        <span class="v-name"><span class="v-ico" style="background:linear-gradient(135deg,${TOK[v.mix[0]][1]},${TOK[v.mix[1]][1]})">${v.n[0]}</span><span><b>${v.n}</b><small>$${v.s}</small></span></span>
        <span class="mix">${v.mix.slice(0, 5).map(t => `<span style="background:${TOK[t][1]}" title="${TOK[t][0]}">${TOK[t][0][0]}</span>`).join('')}<em>${v.mix.length} tokens</em></span>
        <span>${spark(v.pts, v.ch >= 0)}</span>
        <span class="mono-v">${v.unpriced ? '—' : '$' + v.px.toFixed(3)}</span>
        <span class="mono-v ${v.ch >= 0 ? 'up' : 'down'}">${v.ch >= 0 ? '+' : ''}${v.ch.toFixed(1)}%</span>
        <span class="mono-v">${v.h.toLocaleString('en')}</span>
      </div>`).join('');
  };
  $$('.pill').forEach(p => p.addEventListener('click', () => {
    $$('.pill').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
    p.classList.add('on'); p.setAttribute('aria-selected', 'true'); filter = p.dataset.f; render();
  }));
  $('#sort').addEventListener('change', e => { sort = e.target.value; render(); });
  render();

  /* blocks (simulated preview feed) */
  let height = 11841;
  const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.random() * 16 | 0]).join('');
  const blocks = Array.from({ length: 6 }, (_, i) => ({ h: height - i, hash: hex(8) + '…' + hex(8), tx: Math.random() < .3 ? 1 + (Math.random() * 3 | 0) : 0, at: Date.now() - i * 15000 }));
  const ago = (t) => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? s + 's ago' : Math.floor(s / 60) + 'm ago'; };
  const drawBlocks = (fresh) => {
    $('#blocks').innerHTML = blocks.map((b, i) => `<li class="${fresh && !i ? 'new' : ''}"><b>#${b.h.toLocaleString('en')}</b><span>0x${b.hash}</span><span>${b.tx} txs</span><span>${ago(b.at)}</span></li>`).join('');
    $('#height').textContent = height.toLocaleString('en');
  };
  drawBlocks();
  setInterval(() => { height++; blocks.unshift({ h: height, hash: hex(8) + '…' + hex(8), tx: Math.random() < .3 ? 1 + (Math.random() * 3 | 0) : 0, at: Date.now() }); blocks.pop(); drawBlocks(true); }, 15000);
  setInterval(() => drawBlocks(), 5000);

  /* signature demo: illustrates the byte weight of an ML-DSA-65 signature */
  $('#sign-demo').addEventListener('click', e => {
    e.preventDefault();
    const out = $('#demo-out'); out.hidden = false;
    const full = hex(3309 * 2); let i = 0;
    const step = () => { i += 180; out.textContent = '0x' + full.slice(0, i); if (i < 1200) requestAnimationFrame(step); else out.textContent = '0x' + full.slice(0, 1200) + '… (3,309 bytes · illustration)'; };
    step();
  });

  /* reveal + bars on scroll */
  const max = 5344;
  $$('.pillar, .relic, .sec-head, .bars, .table, .nets, .path li, .forge-in > *').forEach(el => el.classList.add('reveal'));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    if (e.target.matches('.bars')) $$('.bar-row', e.target).forEach(r => {
      $('.pq', r).style.width = (r.dataset.pq / max * 100) + '%';
      $('.ec', r).style.width = Math.max(r.dataset.ec / max * 100, .8) + '%';
    });
    io.unobserve(e.target);
  }), { threshold: .15 });
  $$('.reveal').forEach(el => io.observe(el));
})();
