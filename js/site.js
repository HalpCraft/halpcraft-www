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

// ribbons, drawn in real pixels so their width never distorts
const ribs = $$('[data-ribbon]').map(host => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('class', 'rib'); svg.setAttribute('aria-hidden', 'true'); svg.append(path); host.prepend(svg);
  return { host, svg, path, kind: host.dataset.ribbon, len: 0 };
});
const lay = () => { for (const r of ribs) {
  const w = r.svg.clientWidth, h = r.svg.clientHeight, X = f => w * f, Y = f => h * f, k = r.kind;
  r.path.style.strokeWidth = k === 'open' ? clamp(w * .045, 22, 70) : clamp(w * .1, 44, 150);
  r.path.setAttribute('d', k === 'open'
    ? (w < 861 ? `M${X(1.1)} ${Y(.5)}C${X(.8)} ${Y(.56)} ${X(1.02)} ${Y(.88)} ${X(.7)} ${Y(.9)}S${X(.3)} ${Y(.9)} ${X(.2)} ${Y(1.1)}`
               : `M${X(1.08)} ${Y(.2)}C${X(.86)} ${Y(.2)} ${X(.93)} ${Y(.86)} ${X(.7)} ${Y(.86)}S${X(.4)} ${Y(.78)} ${X(.28)} ${Y(1.12)}`)
    : k === 'l' ? `M${X(.62)} ${-150}C${X(.62)} ${Y(.35)} ${X(.02)} ${Y(.2)} ${X(.08)} ${Y(.6)}S${X(.72)} ${Y(.62)} ${X(.8)} ${h + 150}`
    : `M${X(.3)} ${-150}C${X(.3)} ${Y(.35)} ${X(.98)} ${Y(.2)} ${X(.92)} ${Y(.6)}S${X(.3)} ${Y(.62)} ${X(.2)} ${h + 150}`);
  r.len = r.path.getTotalLength(); r.path.style.strokeDasharray = r.len;
} };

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
  for (const r of ribs) { const el = r.host.closest('.tool') || r.host, b = el.getBoundingClientRect();
    if (b.bottom < -H || b.top > H * 2) continue;
    r.path.style.strokeDashoffset = r.len * (1 - (still ? 1 : r.kind === 'open' ? clamp(.72 + scrollY / 900) : clamp(.3 + (H - b.top) / (b.height + H * .2) * .8))); }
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
