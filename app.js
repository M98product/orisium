{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const COLORS = ['#e7e7ea', '#9aa3b5', '#6f7a8f', '#4a5263', '#c9c2b0', '#8f9a86', '#a0939f', '#7d8ea3', '#5d6676', '#b5b5bb', '#7b7468', '#606a5c', '#8b8fa8', '#454b57', '#d0d0d4', '#6b6f78'];
  const fmt = (n) => n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n);

  /* toast */
  const toastEl = $('#toast'); let tt;
  const toast = (m) => { toastEl.textContent = m; toastEl.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('show'), 2600); };

  /* mobile menu */
  const menu = $('.menu'), nav = $('#nav');
  menu.addEventListener('click', () => { const o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });
  $$('#nav a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }));

  /* recipe card (used by the example and by live answers) */
  function recipeCard(r, demo, withActions) {
    const card = el('div', 'recipe-card');
    const top = el('div', 'rc-top');
    top.append(el('b', '', r.name), el('span', '', '$' + r.symbol + ' · ' + r.items.length + ' tokens'));
    card.appendChild(top);
    const bar = el('div', 'bar');
    r.items.forEach((it, i) => { const s = el('i'); s.style.background = COLORS[i % 16]; s.style.flexGrow = it.weight; bar.appendChild(s); });
    card.appendChild(bar);
    const ul = el('ul', 'rc-list');
    r.items.forEach((it, i) => {
      const li = el('li'); const sw = el('b'); sw.style.background = COLORS[i % 16];
      li.append(sw, el('span', '', it.symbol), el('small', '', 'liq ' + fmt(it.liquidity)), el('em', '', it.weight + '%'));
      ul.appendChild(li);
    });
    card.appendChild(ul);
    (r.warnings || []).forEach(w => card.appendChild(el('p', 'rc-warn', w)));
    if (withActions) {
      const act = el('div', 'rc-act');
      const forge = el('button', 'btn btn-primary btn-s', 'Mint this vault'); forge.type = 'button';
      forge.addEventListener('click', () => toast('Minting opens with the public testnet. You will sign in your own wallet.'));
      const copy = el('button', 'btn btn-ghost btn-s', 'Copy recipe'); copy.type = 'button';
      copy.addEventListener('click', async () => {
        const txt = r.name + ' ($' + r.symbol + ')\n' + r.items.map(it => it.symbol + ' ' + it.weight + '%').join('\n');
        try { await navigator.clipboard.writeText(txt); toast('Recipe copied'); } catch { toast('Copy is not allowed here'); }
      });
      act.append(forge, copy); card.appendChild(act);
    }
    card.appendChild(el('p', 'rc-note', (demo ? 'Demo token data. ' : '') + 'Not financial advice.'));
    return card;
  }

  /* example shown before the first question */
  $('#example-recipe').replaceWith(recipeCard({
    name: 'Elysium Core', symbol: 'CORE', items: [
      { symbol: 'USDC', weight: 31, liquidity: 58e6 }, { symbol: 'HYPE', weight: 27, liquidity: 42e6 },
      { symbol: 'WETH', weight: 22, liquidity: 26e6 }, { symbol: 'WBTC', weight: 20, liquidity: 21e6 }]
  }, true, false));

  /* oracle chat */
  const log = $('#log'), form = $('#composer'), input = $('#q'), sendBtn = $('.send');
  const history = []; let busy = false, cleared = false;

  function row(who, text, cls) {
    const r = el('div', 'row' + (cls ? ' ' + cls : ''));
    r.append(el('p', 'who', who));
    if (text != null) r.append(el('p', '', text));
    log.appendChild(r); log.scrollTop = log.scrollHeight;
    return r;
  }

  async function ask(q) {
    q = (q || '').trim(); if (!q || busy) return;
    if (!cleared) { $$('[data-example]', log).forEach(n => n.remove()); cleared = true; }
    busy = true; sendBtn.disabled = true;
    row('You', q, 'row-user'); history.push({ role: 'user', content: q });
    const pending = row('Oracle'); const th = el('span', 'thinking'); th.append(el('i'), el('i'), el('i')); pending.append(th);
    try {
      const res = await fetch('/api/oracle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-10) }) });
      const j = await res.json().catch(() => ({}));
      pending.remove();
      if (!res.ok) { row('Oracle', j.error || 'The Oracle could not answer right now.', 'row-err'); history.pop(); return; }
      const r = row('Oracle', j.reply || '…');
      let content = j.reply || '';
      if (j.recipe) {
        r.appendChild(recipeCard(j.recipe, j.demo, true));
        content += '\n[Proposed recipe: ' + j.recipe.items.map(it => it.symbol + ' ' + it.weight + '%').join(', ') + ']';
      }
      history.push({ role: 'assistant', content });
      log.scrollTop = log.scrollHeight;
    } catch {
      pending.remove(); row('Oracle', 'Could not reach the Oracle. Check your connection and try again.', 'row-err'); history.pop();
    } finally { busy = false; sendBtn.disabled = false; input.focus({ preventScroll: true }); }
  }

  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); });
  $('#tries').addEventListener('click', e => { if (e.target.matches('button')) ask(e.target.textContent); });

  /* vault table (sample data) */
  const V = [
    { n: 'Elysium Core', s: 'CORE', mix: ['USDC', 'HYPE', 'WETH', 'WBTC'], px: 1.284, ch: 1.4, h: 412, age: 3 },
    { n: 'Agent Index', s: 'AGNT', mix: ['NEURA', 'SOLA', 'LYRA'], px: 2.117, ch: 6.9, h: 191, age: 1 },
    { n: 'Meme Ten', s: 'MEME10', mix: ['PEPEL', 'NYX', 'ICAR', 'ORACL', '+6'], px: 0.341, ch: -3.4, h: 640, age: 2 },
    { n: 'DeFi Blue', s: 'DFB', mix: ['DELPH', 'AEGIS', 'GRID', 'HYPE'], px: 0.982, ch: -0.6, h: 288, age: 4 },
    { n: 'Stable Half', s: 'STH', mix: ['USDC', 'HYPE'], px: 1.0, ch: 1.3, h: 97, age: 5 }
  ];
  let sort = 'hold';
  const renderVaults = () => {
    const list = [...V].sort((a, b) => sort === 'hold' ? b.h - a.h : sort === 'chg' ? b.ch - a.ch : a.age - b.age);
    const tb = $('#vrows'); tb.textContent = '';
    list.forEach(v => {
      const tr = el('tr');
      const td1 = el('td'); const nm = el('div', 'vname'); nm.append(el('b', '', v.n), el('small', '', '$' + v.s)); td1.append(nm);
      const td2 = el('td'); const mx = el('div', 'vmix'); v.mix.forEach(m => mx.append(el('span', '', m))); td2.append(mx);
      const td5 = el('td', 'r ' + (v.ch >= 0 ? 'up' : 'down'), (v.ch >= 0 ? '+' : '') + v.ch.toFixed(1) + '%');
      tr.append(td1, td2, el('td', 'r', '$' + v.px.toFixed(3)), td5, el('td', 'r', v.h.toLocaleString('en')));
      tb.appendChild(tr);
    });
  };
  $$('.seg button').forEach(b => b.addEventListener('click', () => {
    $$('.seg button').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
    b.classList.add('on'); b.setAttribute('aria-selected', 'true'); sort = b.dataset.s; renderVaults();
  }));
  renderVaults();

  /* signature size bars */
  const max = 5344;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    $$('.size', e.target).forEach(r => {
      $('.pq', r).style.width = (r.dataset.pq / max * 100) + '%';
      $('.ec', r).style.width = Math.max(r.dataset.ec / max * 100, 1) + '%';
    });
    io.unobserve(e.target);
  }), { threshold: .3 });
  io.observe($('#sizes'));
}
