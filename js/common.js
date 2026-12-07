// Shared header, footer, intro, toast, wallet button and small helpers for every page.
import { SITE, CHAIN, addressUrl } from './config.js';
import { connect, disconnect, onChange, short } from './wallet.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const fmtUsd = (n) => n == null || !isFinite(n) ? '—' : n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? '$' + (n / 1e3).toFixed(1) + 'K' : n >= 1 ? '$' + n.toFixed(2) : '$' + n.toPrecision(3);
export const fmtPct = (n) => (n >= 0 ? '+' : '') + n.toFixed(2) + '%';
export const ago = (t) => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? s + 's ago' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago'; };

/* toast */
let tt;
export function toast(m) {
  let t = $('#toast'); if (!t) { t = el('div', 'toast'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2800);
}

/* token picture: a coin drawn from the symbol (same symbol, same coin, everywhere) */
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export function tokenIcon(symbol, size = 24) {
  const ns = 'http://www.w3.org/2000/svg', h = hash(symbol);
  const hue = h % 360, hue2 = (hue + 40 + (h >> 9) % 80) % 360;
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 32 32'); svg.setAttribute('width', size); svg.setAttribute('height', size); svg.classList.add('tok');
  const gid = 'g' + h.toString(36) + size;
  const defs = document.createElementNS(ns, 'defs'), lg = document.createElementNS(ns, 'linearGradient');
  lg.id = gid; lg.setAttribute('x1', '0'); lg.setAttribute('y1', '0'); lg.setAttribute('x2', '1'); lg.setAttribute('y2', '1');
  [[0, `hsl(${hue} 55% 62%)`], [1, `hsl(${hue2} 50% 38%)`]].forEach(([o, c]) => { const s = document.createElementNS(ns, 'stop'); s.setAttribute('offset', o); s.setAttribute('stop-color', c); lg.append(s); });
  defs.append(lg); svg.append(defs);
  const c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', 16); c.setAttribute('cy', 16); c.setAttribute('r', 15.5); c.setAttribute('fill', `url(#${gid})`); svg.append(c);
  const ring = document.createElementNS(ns, 'circle'); ring.setAttribute('cx', 16); ring.setAttribute('cy', 16); ring.setAttribute('r', 13); ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', 'rgba(255,255,255,.28)'); ring.setAttribute('stroke-width', '.8'); svg.append(ring);
  const t = document.createElementNS(ns, 'text'); t.setAttribute('x', 16); t.setAttribute('y', 20.5); t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', symbol.length > 3 ? 10 : 12); t.setAttribute('font-weight', 600); t.setAttribute('font-family', 'IBM Plex Sans, sans-serif'); t.setAttribute('fill', '#fff');
  t.textContent = symbol.slice(0, symbol.length > 3 ? 3 : 4); svg.append(t);
  const title = document.createElementNS(ns, 'title'); title.textContent = symbol; svg.prepend(title);
  return svg;
}

/* vault picture */
export function vaultPic(v, size = 40) {
  const img = el('img', 'vpic'); img.width = size; img.height = size; img.alt = ''; img.loading = 'lazy';
  img.src = '/img/v/' + (((((v.picture | 0) % 12) + 12) % 12) + 1) + '.webp';
  return img;
}

/* data */
let tokP;
export const getTokens = () => tokP || (tokP = fetch('/api/tokens').then(r => r.json()).catch(() => ({ tokens: [], demo: true })));
export async function getVaults() { const r = await fetch('/api/vaults'); if (!r.ok) throw new Error('vaults'); return r.json(); }
export async function getVault(id) { const r = await fetch('/api/vaults?id=' + encodeURIComponent(id)); if (!r.ok) throw new Error(r.status === 404 ? 'not-found' : 'vault'); return r.json(); }

// value of one share (starts at $1 face value), and blended 24h move, from token data
export function vaultStats(v, tokens) {
  const map = Object.fromEntries(tokens.map(t => [t.symbol, t]));
  let ch = 0, liq = Infinity;
  for (const it of v.items) { const t = map[it.symbol]; if (!t) continue; ch += t.change24h * it.weight / 100; liq = Math.min(liq, t.liquidity); }
  const days = Math.max(0, (Date.now() - v.createdAt) / 864e5);
  return { change24h: ch, minLiquidity: liq === Infinity ? null : liq, price: 1 * (1 + ch / 100), ageDays: days };
}

/* header + footer */
const PAGES = [['/vaults', 'Vaults'], ['/oracle', 'Oracle'], ['/network', 'Network'], ['/security', 'Security'], ['/docs', 'Docs']];
function header() {
  const here = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  const ca = SITE.ca ? short(SITE.ca) : 'to be announced';
  return `
<div class="ribbon"><div class="wrap ribbon-in">
  <span class="ribbon-tag"><i class="pulse"></i> ${CHAIN.name} · <span id="rb-block">live</span></span>
  <button class="ca" type="button" id="ca-btn" aria-label="Copy contract address"><span class="ca-k">CA</span><span class="ca-v">${ca}</span>
    <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="8" height="8" rx="1.5"/><path d="M3 10V4a1 1 0 0 1 1-1h6"/></svg></button>
  <a class="ribbon-buy" id="buy-btn" href="${SITE.buy || '#'}" ${SITE.buy ? 'target="_blank" rel="noopener"' : ''}>Buy $${SITE.ticker}</a>
</div></div>
<header class="nav" id="top"><div class="wrap nav-in">
  <a class="brand" href="/" aria-label="${SITE.name} home"><img class="brand-logo" src="/img/logo-128.png" alt="" width="34" height="34"><span>${SITE.name}</span></a>
  <nav class="links" aria-label="Main">${PAGES.map(([h, t]) => `<a href="${h}"${here === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  <div class="nav-act">
    <a class="icon-btn" id="x-link" href="${SITE.x || '#'}" ${SITE.x ? 'target="_blank" rel="noopener"' : ''} aria-label="${SITE.name} on X"><svg viewBox="0 0 24 24"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg></a>
    <a class="icon-btn" href="${SITE.github}" target="_blank" rel="noopener" aria-label="${SITE.name} on GitHub"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg></a>
    <div class="wal" id="wal">
      <button class="btn btn-gold btn-sm" type="button" id="connect">Connect wallet</button>
      <div class="wal-menu" id="wal-menu" hidden>
        <p class="wal-k">Connected to ${CHAIN.name}</p>
        <p class="wal-addr mono" id="wal-addr"></p>
        <p class="wal-bal"><span>Balance</span><b class="mono" id="wal-bal">—</b></p>
        <a class="wal-link" id="wal-exp" target="_blank" rel="noopener">View on explorer ↗</a>
        <button class="wal-link" type="button" id="wal-copy">Copy address</button>
        <button class="wal-link wal-out" type="button" id="wal-out">Disconnect</button>
      </div>
    </div>
    <button class="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span><span></span></button>
  </div>
</div></header>`;
}
function footer() {
  return `<footer class="foot"><div class="wrap foot-grid">
  <div><a class="brand" href="/"><img class="brand-logo" src="/img/logo-128.png" alt="" width="34" height="34"><span>${SITE.name}</span></a>
  <p class="foot-desc">Quantum-safe composite vaults on ${CHAIN.name}: one token holding a fixed basket of up to sixteen tokens, designed with the Oracle.</p></div>
  <div><h5>Product</h5><a href="/vaults">Vaults</a><a href="/oracle">Oracle</a><a href="/oracle#forge">Create a vault</a></div>
  <div><h5>Protocol</h5><a href="/network">Network</a><a href="/security">Security</a><a href="/docs">Docs</a></div>
  <div><h5>Links</h5><a href="${SITE.github}" target="_blank" rel="noopener">GitHub</a>${SITE.x ? `<a href="${SITE.x}" target="_blank" rel="noopener">X</a>` : ''}<a href="${CHAIN.explorer}" target="_blank" rel="noopener">Elysium explorer</a></div>
</div><div class="wrap foot-small">
  <p>Pictures: The Cleveland Museum of Art, Open Access (CC0). Temple of Hephaestus photo by George E. Koronaios (CC0).</p>
  <p>${SITE.name} is independent software on ${CHAIN.name}. A vault holds tokens whose prices move, so a share can lose value. Contracts are not audited yet. Not financial advice.</p>
</div></footer>`;
}

function wireHeader() {
  $('#ca-btn').addEventListener('click', async () => {
    if (!SITE.ca) return toast('Contract address is announced at launch');
    try { await navigator.clipboard.writeText(SITE.ca); toast('Contract address copied'); } catch { toast(SITE.ca); }
  });
  $('#buy-btn').addEventListener('click', e => { if (!SITE.buy) { e.preventDefault(); toast(`$${SITE.ticker} opens for trading at launch`); } });
  $('#x-link').addEventListener('click', e => { if (!SITE.x) { e.preventDefault(); toast('X account coming soon'); } });
  const burger = $('.burger'), links = $('.links');
  burger.addEventListener('click', () => { const o = links.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });

  const btn = $('#connect'), menu = $('#wal-menu');
  btn.addEventListener('click', async () => {
    if (btn.dataset.on) { menu.hidden = !menu.hidden; return; }
    try { btn.disabled = true; btn.textContent = 'Connecting…'; await connect(); }
    catch (e) {
      btn.textContent = 'Connect wallet';
      if (e.message === 'no-wallet') toast('No wallet found. Install MetaMask or Rabby, then try again.');
      else if (e.code === 4001) toast('Connection cancelled');
      else toast('Could not connect the wallet');
    } finally { btn.disabled = false; }
  });
  document.addEventListener('click', e => { if (!$('#wal').contains(e.target)) menu.hidden = true; });
  $('#wal-out').addEventListener('click', () => { disconnect(); menu.hidden = true; toast('Wallet disconnected'); });
  $('#wal-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#wal-addr').dataset.full); toast('Address copied'); } catch {} });
  onChange(s => {
    if (s.address) {
      btn.dataset.on = '1';
      btn.textContent = (s.chainId && s.chainId !== CHAIN.id ? '⚠ ' : '') + short(s.address);
      btn.className = 'btn btn-ghost btn-sm wal-on';
      $('#wal-addr').textContent = short(s.address); $('#wal-addr').dataset.full = s.address;
      $('#wal-bal').textContent = s.balance == null ? '—' : s.balance.toFixed(4) + ' HYPE';
      $('#wal-exp').href = addressUrl(s.address);
    } else {
      delete btn.dataset.on; btn.textContent = 'Connect wallet'; btn.className = 'btn btn-gold btn-sm'; menu.hidden = true;
    }
  });
}

/* intro: first visit of the session on the home page */
function intro() {
  const home = document.body.dataset.page === 'home';
  let seen = false; try { seen = sessionStorage.getItem('ael.intro') === '1'; } catch {}
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!home || seen || reduce) { document.body.classList.add('ready'); return; }
  try { sessionStorage.setItem('ael.intro', '1'); } catch {}
  const o = el('div', 'intro'); o.setAttribute('aria-hidden', 'true');
  o.innerHTML = `<div class="intro-top"></div><div class="intro-bot"></div>
  <div class="intro-c">
    <svg class="intro-ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="56"/></svg>
    <img src="/img/logo-256.png" alt="" class="intro-logo">
    <p class="intro-word">${SITE.name.split('').map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</p>
    <i class="intro-line"></i>
    <p class="intro-sub">Quantum-safe composites on ${CHAIN.name}</p>
  </div>`;
  document.body.append(o);
  const done = () => { if (o.classList.contains('out')) return; o.classList.add('out'); document.body.classList.add('ready'); setTimeout(() => o.remove(), 1400); };
  o.addEventListener('click', done);
  setTimeout(done, 2900);
}

function reveal() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('[data-reveal]').forEach(n => io.observe(n));
}

export function init() {
  document.body.insertAdjacentHTML('afterbegin', header());
  document.body.insertAdjacentHTML('beforeend', footer());
  wireHeader(); intro(); reveal();
  import('./chain.js').then(({ blockNumber }) => {
    const tick = () => blockNumber().then(n => { const b = $('#rb-block'); if (b) b.textContent = 'block ' + n.toLocaleString('en'); }).catch(() => {});
    tick(); setInterval(tick, 15000);
  });
}

/* 7-day series for a vault, estimated from its 24h move (seeded by id so it is stable) */
export function series(v, stats, n = 42) {
  let s = hash(v.id) || 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const drift = stats.change24h / 100 / 6; let y = 1; const pts = [];
  for (let i = 0; i < n; i++) { y *= 1 + drift + (rnd() - .5) * .035; pts.push(y); }
  const last = pts[n - 1]; return pts.map(p => p / last * stats.price);
}
export function sparkPath(pts, w, h, pad = 3) {
  const mn = Math.min(...pts), mx = Math.max(...pts);
  return pts.map((p, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1) * w).toFixed(1)},${(h - pad - (p - mn) / (mx - mn || 1) * (h - pad * 2)).toFixed(1)}`).join('');
}
export function spark(pts, up) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 120 32'); svg.setAttribute('preserveAspectRatio', 'none'); svg.classList.add('spark');
  const p = document.createElementNS(ns, 'path'); p.setAttribute('d', sparkPath(pts, 120, 32)); p.setAttribute('fill', 'none');
  p.setAttribute('stroke', up ? '#7fc9a4' : '#e48a7c'); p.setAttribute('stroke-width', '1.5'); p.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.append(p); return svg;
}
export function mixIcons(items, max = 5) {
  const d = el('span', 'mix');
  items.slice(0, max).forEach(it => d.append(tokenIcon(it.symbol, 24)));
  d.append(el('em', '', items.length + (items.length > 1 ? ' tokens' : ' token')));
  return d;
}
