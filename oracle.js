(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const log = $('#chat-log'), prop = $('#proposal');
  const COLORS = ['#d4af6a', '#9aa7e8', '#e8a95b', '#a68cf0', '#e48a7c', '#7fb7e6', '#7fc9a4', '#86a8d8', '#6b8be0', '#9ccf74', '#e07a7a', '#ef8c8c', '#c7b07a', '#8fd0c8', '#d59ae0', '#b8c46a'];
  const history = [];
  let busy = false;

  // text only, never markup
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmt = (n) => n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n);

  function bubble(role, text, extra) {
    const b = el('div', 'msg ' + (role === 'user' ? 'msg-user' : 'msg-ai') + (extra === 'err' ? ' msg-err' : ''));
    b.appendChild(el('p', '', text));
    if (extra && extra !== 'err') b.appendChild(el('small', '', extra));
    log.appendChild(b); log.scrollTop = log.scrollHeight;
    return b;
  }

  function typing() {
    const b = el('div', 'msg msg-ai'); const t = el('span', 'typing');
    t.append(el('i'), el('i'), el('i')); b.appendChild(t);
    log.appendChild(b); log.scrollTop = log.scrollHeight; return b;
  }

  function showRecipe(r, demo) {
    prop.textContent = '';
    prop.appendChild(el('p', 'prop-k', 'Proposed vault'));
    prop.appendChild(el('h3', 'prop-name', r.name));
    prop.appendChild(el('span', 'prop-sym', '$' + r.symbol + ' · ' + r.items.length + ' tokens · ' + r.weighting + ' weighting'));
    if (r.rationale) prop.appendChild(el('p', 'prop-why', r.rationale));
    const bar = el('div', 'recipe');
    r.items.forEach((it, i) => { const s = el('i'); s.style.background = COLORS[i % 16]; s.style.flexGrow = it.weight; bar.appendChild(s); });
    prop.appendChild(bar);
    const ul = el('ul', 'prop-list');
    r.items.forEach((it, i) => {
      const li = el('li'); const sw = el('b'); sw.style.background = COLORS[i % 16];
      const nm = el('span'); nm.append(el('strong', '', it.symbol + ' '), el('small', '', it.name));
      li.append(sw, nm, el('small', '', 'liq ' + fmt(it.liquidity)), el('em', '', it.weight + '%'));
      ul.appendChild(li);
    });
    prop.appendChild(ul);
    const ch = el('p', 'prop-sym', 'Blended 24h move of the mix: ' + (r.change24h >= 0 ? '+' : '') + r.change24h + '%');
    prop.appendChild(ch);
    (r.warnings || []).forEach(w => prop.appendChild(el('p', 'prop-warn', w)));
    const act = el('div', 'prop-act');
    const forge = el('button', 'btn btn-gold btn-sm', 'Forge this vault'); forge.type = 'button';
    forge.addEventListener('click', () => toast('Forging opens with the testnet — you will sign it with your own wallet.'));
    const copy = el('button', 'btn btn-ghost btn-sm', 'Copy recipe'); copy.type = 'button';
    copy.addEventListener('click', async () => {
      const txt = r.name + ' ($' + r.symbol + ')\n' + r.items.map(it => it.symbol + ' ' + it.weight + '%').join('\n');
      try { await navigator.clipboard.writeText(txt); toast('Recipe copied'); } catch { toast('Copy not allowed here'); }
    });
    act.append(forge, copy); prop.appendChild(act);
    prop.appendChild(el('p', 'prop-note', (demo ? 'Demo token data until the live Elysium feed is connected. ' : '') + 'Not financial advice.'));
    prop.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' });
  }

  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }

  async function ask(q) {
    q = (q || '').trim(); if (!q || busy) return;
    busy = true;
    bubble('user', q); history.push({ role: 'user', content: q });
    const t = typing();
    try {
      const r = await fetch('/api/oracle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-10) }) });
      const j = await r.json().catch(() => ({}));
      t.remove();
      if (!r.ok) { bubble('ai', j.error || 'The Oracle is silent right now.', 'err'); history.pop(); return; }
      bubble('ai', j.reply || '…');
      history.push({ role: 'assistant', content: j.reply || '' });
      if (j.recipe) {
        showRecipe(j.recipe, j.demo);
        history[history.length - 1].content += '\n[Proposed recipe: ' + j.recipe.items.map(it => it.symbol + ' ' + it.weight + '%').join(', ') + ']';
      }
    } catch {
      t.remove(); bubble('ai', 'Could not reach the Oracle. Check your connection and try again.', 'err'); history.pop();
    } finally { busy = false; }
  }

  $('#ask-chat').addEventListener('submit', e => { e.preventDefault(); const i = e.target.q; ask(i.value); i.value = ''; });
  $('#ask-hero').addEventListener('submit', e => {
    e.preventDefault(); const i = e.target.q; const v = i.value; i.value = '';
    $('#oracle').scrollIntoView({ behavior: 'smooth' }); setTimeout(() => ask(v), 450);
  });
  $('#chips').addEventListener('click', e => { if (e.target.matches('button')) ask(e.target.textContent); });
})();
