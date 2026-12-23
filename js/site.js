/* HalpCraft site behaviour: menu, scroll ribbons, card decks, the free reminder form and the mouse ribbon.
   Everything reads without it, and motion is off for visitors who ask for less. */
{
document.documentElement.classList.add('js');
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = x => x * x * (3 - 2 * x);

// menu
const nav = document.getElementById('nav'), tog = document.getElementById('navToggle');
if (nav && tog) {
  const set = o => { nav.classList.toggle('open', o); tog.setAttribute('aria-expanded', o); tog.textContent = o ? 'Close' : 'Menu'; };
  tog.addEventListener('click', () => set(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('nav a')) set(false); });
  nav.addEventListener('keydown', e => { if (e.key === 'Escape') { set(false); tog.focus(); } });
}

// one-off entrances
const seenObs = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); seenObs.unobserve(e.target); } }), { threshold: .3 });
$$('[data-motion]').forEach(e => seenObs ? seenObs.observe(e) : e.classList.add('is-in'));

// one ribbon runs down the whole page. Each section draws its own stretch in its own colour, and every stretch starts
// where the last one left off. Paths are in real pixels so the width never distorts.
$$('.site-foot').forEach(f => f.dataset.ribbon ||= 'end');
const ribs = $$('[data-ribbon]').map(host => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('class', 'rib'); svg.setAttribute('aria-hidden', 'true'); svg.append(path); host.prepend(svg);
  return { host, svg, path, kind: host.dataset.ribbon, len: 0, key: '', drops: [] };
});
const lay = () => { let x = .3; for (const [i, r] of ribs.entries()) {
  const w = r.svg.clientWidth, h = r.svg.clientHeight, from = x, open = r.kind === 'open', end = r.kind === 'end', pts = [];
  if (!w || !h) continue;
  // swing out to one side, then the other, as many times as the section is tall
  const swings = end || h < w * .36 ? 0 : Math.max(1, Math.round(h / clamp(w * .62, 620, 1000)));
  let left = r.kind === 'l'; const wide = w > 860, first = wide ? .14 : .57; // on a phone it comes in below the opening words
  if (open) { pts.push([.93, h * (wide ? .5 : .74)]); x = .3; }
  else { for (let k = 0; k < swings; k++) { pts.push([left ? .05 : .95, h * (k + .5) / swings]); left = !left; }
    x = end ? (from < .5 ? .6 : .4) : swings ? (left ? .3 : .7) : from < .5 ? .7 : .3; }
  const key = [w, h, from].join(); if (key === r.key) continue; r.key = key;
  const over = i < ribs.length - 1 ? 30 : 0, foot = end ? h * .8 : h - over;
  pts.push([x, foot]);
  r.path.style.strokeWidth = clamp(w * .062, 32, 100);
  let d, px, py;
  if (open) { d = `M${w * 1.1} ${h * first}`; px = w * 1.1; py = h * first; } else { d = `M${w * from} -60V0`; px = w * from; py = 0; }
  pts.forEach(([fx, y], k) => { const nx = w * fx, dy = y - py; d += k || !open ? `C${px} ${py + dy * .62} ${nx} ${y - dy * .62} ${nx} ${y}` : `C${w * .98} ${py} ${nx} ${y - dy * .6} ${nx} ${y}`; px = nx; py = y; });
  if (!end) d += `V${h + 60}`;
  r.path.setAttribute('d', d); r.len = r.path.getTotalLength(); r.path.style.strokeDasharray = `${r.len} ${r.len + 400}`;
  r.drops = Array.from({ length: 61 }, (_, k) => r.path.getPointAtLength(r.len * k / 60).y);
} };
// how much of a stretch to draw for the pen to reach y
const drawn = (r, y) => { const d = r.drops; if (y >= d[60]) return 1; if (y <= d[0]) return 0;
  let k = 1; while (d[k] < y) k++; return (k - 1 + (y - d[k - 1]) / (d[k] - d[k - 1] || 1)) / 60; };

// decks
const decks = $$('.tool').map(el => ({ el, dir: el.classList.contains('rev') ? 1 : -1, stage: el.querySelector('.stage'), cards: $$('.deck .card', el), lis: $$('.beats li', el), on: 0, tall: !!el.querySelector('.deck .tall') }));
const span = d => d.el.offsetHeight - d.stage.offsetHeight * 2;
const pageTop = el => el.getBoundingClientRect().top + scrollY;
for (const d of decks) d.el.addEventListener('click', e => {
  const b = e.target.closest('.beats button'); if (!b || still) return;
  scrollTo({ top: pageTop(d.el) + span(d) * (d.lis.indexOf(b.closest('li')) + .2) / d.cards.length, behavior: 'smooth' });
});
const fan = $$('.fan .card');
let mx = 0, my = 0, tx = 0, ty = 0, seen = false;
const step = () => {
  const W = innerWidth, H = innerHeight;
  fan.forEach((c, i) => { const s = still ? 0 : clamp(scrollY / 600), q = [[-14, -24, -9], [27, -6, 8], [-6, 17, -3]][i], m = (i + 1) * 4;
    c.style.transform = `translate(-50%,-50%) translate(${q[0] * (1 + s) * W / (W > 860 ? 260 : 140) + tx * m}px,${q[1] * (1 + s * .8) * W / (W > 860 ? 210 : 130) + ty * m}px) rotate(${q[2] * (1 + s)}deg)`; });
  // the pen sits low on the screen, reaches the bottom as the page ends, and keeps moving while a deck is pinned
  const room = document.documentElement.scrollHeight - H, pen = H * (.78 + .4 * (room > 40 ? clamp(scrollY / room) ** 3 : 1));
  for (const r of ribs) { const b = r.host.getBoundingClientRect();
    if (b.bottom < -H || b.top > H * 2) continue;
    const d = decks.find(d => d.stage === r.host), pin = d ? clamp(-d.el.getBoundingClientRect().top / span(d)) * H * .4 : 0;
    r.path.style.strokeDashoffset = r.len * (1 - (still ? 1 : drawn(r, pen - b.top + pin))); }
  for (const d of decks) { const top = d.el.getBoundingClientRect().top, n = d.cards.length;
    if (top > H * 1.5 || top + d.el.offsetHeight < -H) continue;
    const pos = still ? 0 : clamp(-top / span(d)) * n, k = still ? 0 : Math.min(n - 1, Math.floor(pos) + ease(clamp((pos % 1 - .5) / .5)));
    d.cards.forEach((c, i) => { const x = i - k, u = clamp(-x); let t;
      if (still) { const o = i - (n - 1) / 2; t = d.tall ? `translate(${o * 34}%,${o * 7}%) rotate(${o * 5}deg) scale(.72)` : `translate(${o * 14}%,${o * 88 / (n - 1)}%) scale(${n > 3 ? .5 : .62})`; }
      else if (x >= 0) t = `translate(${-d.dir * x * (d.tall ? 11 : 4.5)}%,${-x * (d.tall ? 2 : 8)}%) rotate(${-d.dir * x * (d.tall ? 5 : 2.6)}deg) scale(${1 - x * .07})`;
      else t = `translate(${d.dir * u * W * .8}px,${-u * 18}%) rotate(${d.dir * u * 24}deg)`;
      c.style.transform = 'translate(-50%,-50%) ' + t + (still || x > .6 ? '' : ` rotateY(${tx * 5}deg) rotateX(${-ty * 5}deg)`);
      c.style.zIndex = 9 - i; c.style.visibility = u >= 1 ? 'hidden' : 'visible'; });
    const on = Math.round(k); if (on !== d.on) { d.on = on; d.lis.forEach((l, i) => l.classList.toggle('on', i === on)); } }
};

// "Try one free" forms
for (const form of $$('[data-free-nudge]')) form.addEventListener('submit', async e => {
  e.preventDefault();
  const box = form.parentElement, btn = form.querySelector('button'), err = box.querySelector('[data-err]');
  if (!form.reportValidity()) return;
  btn.disabled = true; err.hidden = true;
  try {
    const res = await fetch('https://app.halpcraft.com/api/sample', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: form.email.value.trim() }) });
    if (!res.ok) throw new Error('Request failed');
    form.hidden = true; form.style.display = 'none'; box.querySelector('[data-note]').hidden = true; box.querySelector('[data-ok]').hidden = false;
  } catch { err.hidden = false; btn.disabled = false; }
});

// the ribbon that follows the mouse: a chain of points, thin at the tail
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches && !still;
const N = 26, pts = []; let cv, cx, rgb = [9, 105, 119], goal = rgb, dirty = false;
if (fine) {
  cv = document.createElement('canvas'); cv.id = 'trail'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); cx = cv.getContext('2d');
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; mx = e.clientX; my = e.clientY; if (!seen) { seen = true; for (let i = 0; i < N; i++) pts[i] = { x: mx, y: my }; } }, { passive: true });
}
const tints = { 'on-azure': [243, 239, 231], 'on-ink': [95, 190, 203], photo: [243, 239, 231], 'site-foot': [95, 190, 203] };
const ribbon = () => {
  const el = document.elementFromPoint(mx, my)?.closest('.on-azure,.on-ink,.on-sage,.on-paper,.on-sheet,.photo,.site-foot,.site-nav,.panel,.slip,.wt-frame');
  goal = el && Object.entries(tints).find(([c]) => el.classList.contains(c))?.[1] || [9, 105, 119];
  rgb = rgb.map((v, i) => v + (goal[i] - v) * .12);
  pts[0].x += (mx - pts[0].x) * .55; pts[0].y += (my - pts[0].y) * .55;
  for (let i = 1; i < N; i++) { pts[i].x += (pts[i - 1].x - pts[i].x) * .42; pts[i].y += (pts[i - 1].y - pts[i].y) * .42; }
  if (dirty) cx.clearRect(0, 0, innerWidth, innerHeight);
  dirty = Math.hypot(pts[0].x - pts[N - 1].x, pts[0].y - pts[N - 1].y) > 2; if (!dirty) return;
  cx.lineCap = 'round';
  for (let i = 1; i < N - 1; i++) { const f = 1 - i / N, a = pts[i - 1], b = pts[i], c = pts[i + 1];
    cx.strokeStyle = `rgba(${rgb.map(Math.round)},${.9 * f})`; cx.lineWidth = .6 + 7 * Math.sin(Math.PI * Math.min(1, f * 1.02)) ** .8 * f;
    cx.beginPath(); cx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); cx.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2); cx.stroke(); }
};

const size = () => { if (cv) { const r = Math.min(2, devicePixelRatio); cv.width = innerWidth * r; cv.height = innerHeight * r; cx.setTransform(r, 0, 0, r, 0, 0); } lay(); step(); };
addEventListener('resize', size); addEventListener('load', size); size();
// opening a question or moving to the next form step changes section heights
if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => { lay(); step(); }); ribs.forEach(r => ro.observe(r.host)); }
if (fine) {
  let last = -1;
  const loop = () => { const gx = seen ? mx / innerWidth * 2 - 1 : 0, gy = seen ? my / innerHeight * 2 - 1 : 0, ox = tx, oy = ty;
    tx += (gx - tx) * .07; ty += (gy - ty) * .07;
    if (scrollY !== last || Math.abs(tx - ox) + Math.abs(ty - oy) > .0004) { last = scrollY; step(); }
    if (seen) ribbon(); requestAnimationFrame(loop); };
  loop();
} else { let t = false; addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(() => { t = false; step(); }); } }, { passive: true }); }
}
