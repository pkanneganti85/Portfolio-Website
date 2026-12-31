// One gold line, from the name to the email. Each block holds its own piece as an SVG path; the pieces share the same
// margins, so they join up. A piece is described by "keys": at this scroll position, this much of it is drawn.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 1000px) and (min-height: 700px)');
const q = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const top = (e: Element) => e.getBoundingClientRect().top + scrollY;
const PEN = 0.62; // the pen stays this far down the screen when nothing is pinned

type Seg = { path: SVGPathElement; dot: SVGCircleElement; total: number; keys: [number, number][] };
const seg = (name: string): Seg => { const s = q<SVGElement>(`[data-seg="${name}"]`); return { path: q('path', s), dot: q('circle', s), total: 0, keys: [] }; };
const S = { hero: seg('hero'), work: seg('work'), chart: seg('chart'), rest: seg('rest') };
const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path');
const len = (d: string) => { ruler.setAttribute('d', d); return ruler.getTotalLength(); };
const set = (s: Seg, d: string, keys: [number, number][]) => { s.path.setAttribute('d', d); s.total = len(d); s.keys = keys; };

const hero = q<HTMLElement>('[data-hero]'), turn = q<HTMLElement>('[data-turn]'), wrap = q<HTMLElement>('.names');
const work = q<HTMLElement>('[data-work]'), stage = q<HTMLElement>('[data-stage]'), list = q<HTMLElement>('[data-list]');
const chart = q<HTMLElement>('[data-chart]'), board = q<HTMLElement>('[data-chart-stage]'), plot = q<HTMLElement>('[data-plot]');
const rest = q<HTMLElement>('[data-rest]'), finish = q<HTMLElement>('[data-finish]');
const items = [...document.querySelectorAll<HTMLElement>('[data-it]')], pts = [...document.querySelectorAll<HTMLElement>('[data-pt]')];
const inner = (e: HTMLElement, s: string) => q<HTMLElement>(s, e);

// ---------- the list ----------
let now = -1;
const place = () => {
  if (calm || now < 0) return;
  const px = (k: string, v: number) => list.style.setProperty(k, `${v}px`), it = items[now];
  if (wide.matches) {
    const open = Math.max(...items.map((i) => inner(i, '.in').offsetHeight)) + 22;
    const tops = items.map((i) => inner(i, '.row').offsetHeight);
    px('--open', open); px('--bar-y', tops.slice(0, now).reduce((a, b) => a + b, 0)); px('--bar-h', tops[now] + open);
  } else { px('--bar-y', it.offsetTop); px('--bar-h', it.offsetHeight); }
};
const show = (i: number) => { if (i !== now) { now = i; items.forEach((e, n) => e.classList.toggle('is-now', n === i)); place(); } };

// ---------- laying the line ----------
let data = { from: 0, to: 0, at: [] as number[] }; // where along the chart piece the data starts, ends, and meets each point
const lay = () => {
  const vw = document.documentElement.clientWidth, H = innerHeight, w = wrap.getBoundingClientRect();
  const edge = parseFloat(getComputedStyle(wrap).paddingLeft) + w.left, m = Math.min(44, edge / 2), xl = edge - m, xr = vw - xl, R = Math.min(40, m * 1.4);
  const pin = wide.matches && !calm, pen = PEN * H;
  let under = 0; // what is left of the pinned screen below the list; the tip holds still on screen while that and the chart scroll past it

  { // out from under the name, round the corner and down
    const h = hero.offsetHeight, y = turn.offsetTop + turn.offsetHeight / 2;
    const head = `M-10 ${y}H${xr - R}Q${xr} ${y} ${xr} ${y + R}`, d = `${head}V${h}`;
    set(S.hero, d, [[0, len(head)], [Math.max(60, h - pen), len(d)]]);
  }
  { // across the top of the list, then down beside it: the tip keeps level with the open row
    const T = top(work) + (pin ? 0 : stage.offsetTop), h = pin ? H : stage.offsetHeight + work.offsetHeight - stage.offsetTop - stage.offsetHeight;
    const y = list.offsetTop - 1, lead = pin ? 0 : -stage.offsetTop;
    const a = `M${xr} ${lead}V${y - R}`, b = `${a}Q${xr} ${y} ${xr - R} ${y}H${xl + R}Q${xl} ${y} ${xl} ${y + R}`, d = `${b}V${h}`;
    const la = len(a), lb = len(b), total = len(d), run = work.offsetHeight - H, bottom = y + list.offsetHeight;
    under = Math.max(0, h - bottom);
    set(S.work, d, pin
      ? [[T - pen, 0], [T + y - R - pen, la], [T, lb], [T + run, lb + bottom - y - R], [T + run + under, total]]
      : [[T + lead - pen, 0], [T + y - R - pen, la], [T + y + 90 - pen, lb], [T + h - pen, total]]);
  }
  { // into the chart: through every median, then out to the other margin
    const T = top(chart), h = board.offsetHeight, b = board.getBoundingClientRect(), p = plot.getBoundingClientRect();
    const P = pts.map((e) => [p.left + (+e.dataset.x! / 100) * p.width, p.top - b.top + (+e.dataset.y! / 100) * p.height]);
    const [x0, y0] = P[0], yn = P[P.length - 1][1], r = Math.min(R, (x0 - xl) * 0.8);
    const a = `M${xl} 0V${y0 - r}Q${xl} ${y0} ${xl + r} ${y0}H${x0}`, c = a + P.slice(1).map(([x, y]) => `L${x} ${y}`).join('');
    const d = `${c}L${xr - r} ${yn}Q${xr} ${yn} ${xr} ${yn + r}V${h}`;
    const at = P.map((_, i) => len(a + P.slice(1, i + 1).map(([x, y]) => `L${x} ${y}`).join('')));
    const la = at[0], lc = len(c), corner = len(`${c}L${xr - r} ${yn}Q${xr} ${yn} ${xr} ${yn + r}`), total = len(d), run = chart.offsetHeight - H;
    data = { from: la, to: lc, at };
    const box = T + p.top - b.top;
    set(S.chart, d, pin
      ? [[T - H + under, 0], [T, la], [T + run * 0.82, lc], [T + run, corner], [T + run + H - pen, total]]
      : [[T - pen, 0], [box - H * 0.45, la], [box + p.height * 0.7 - H * 0.45, lc], [box + p.height - H * 0.4, corner], [T + h - pen + 40, total]]);
    pts.forEach((e, i) => { e.dataset.at = String(at[i]); });
  }
  { // down the page and home
    const T = top(rest), y = finish.getBoundingClientRect().top + scrollY - T + finish.offsetHeight / 2;
    const a = `M${xr} 0V${y - R}`, d = `${a}Q${xr} ${y} ${xr - R} ${y}H${edge + 5}`, last = document.documentElement.scrollHeight - H;
    const la = len(a), turnAt = Math.min(T + y - R - pen, last - H * 0.35);
    set(S.rest, d, [[T - pen, 0], [turnAt, la], [last - 4, len(d)]]);
  }
};

// ---------- drawing it ----------
let intro = calm ? 1 : 0; // the first stretch draws itself when the page opens
const amount = ({ keys, total }: Seg, y: number) => {
  if (calm) return total;
  if (y <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [y1, v1] = keys[i], [y0, v0] = keys[i - 1];
    if (y < y1) return v0 + ((v1 - v0) * (y - y0)) / Math.max(1, y1 - y0);
  }
  return keys[keys.length - 1][1];
};
const draw = () => {
  const y = scrollY, all = Object.values(S);
  const got = all.map((s) => amount(s, y) * (s === S.hero ? intro : 1));
  const tip = got.reduce((t, v, i) => (v > 0.5 ? i : t), 0);
  all.forEach((s, i) => {
    s.path.style.strokeDasharray = `${got[i].toFixed(1)} ${(s.total + 20).toFixed(1)}`;
    s.path.style.visibility = got[i] > 0.5 ? 'visible' : 'hidden';
    const on = i === tip && got[i] > 0.5;
    s.dot.style.visibility = on ? 'visible' : 'hidden';
    if (on) { const p = s.path.getPointAtLength(got[i]); s.dot.setAttribute('cx', String(p.x)); s.dot.setAttribute('cy', String(p.y)); }
  });
  // the chart appears with the line
  const c = got[2], p = c <= 0 ? 0 : S.chart.path.getPointAtLength(c).x - plot.getBoundingClientRect().left;
  plot.style.setProperty('--seen', `${c >= data.to ? 100 : c < data.from ? 0 : clamp(p / plot.offsetWidth) * 100}%`);
  pts.forEach((e, i) => e.classList.toggle('is-in', c >= data.at[i] - 2));
  if (calm) return;
  if (wide.matches) show(Math.min(items.length - 1, Math.floor(clamp((y - top(work)) / (work.offsetHeight - innerHeight)) * items.length)));
  else show(Math.max(0, items.filter((e) => e.getBoundingClientRect().top <= innerHeight * PEN).length - 1));
};

// ---------- header: takes the colour of the section under it, steps aside while scrolling down ----------
const head = q<HTMLElement>('[data-top]'), grounds = [...document.querySelectorAll<HTMLElement>('[data-ground]')];
let last = scrollY;
const header = () => {
  const y = scrollY, under = grounds.filter((g) => g.getBoundingClientRect().top <= 30).pop() ?? grounds[0];
  head.classList.toggle('on-ivory', under.dataset.ground === 'ivory'); head.classList.toggle('on-black', under.dataset.ground !== 'ivory');
  head.classList.toggle('is-first', y < innerHeight * 0.5);
  if (Math.abs(y - last) > 4) { head.classList.toggle('is-away', y > last && y > 80); last = y; }
};

let tick = false;
const ask = () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; draw(); header(); }); } };
const relay = () => { lay(); place(); ask(); };
show(0); lay(); draw(); header();
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', relay);
new ResizeObserver(relay).observe(document.body);
document.fonts?.ready.then(relay);
if (!calm) {
  const t0 = performance.now() + 350;
  const open = (t: number) => { const p = clamp((t - t0) / 1500); intro = 1 - (1 - p) ** 3; draw(); if (p < 1) requestAnimationFrame(open); };
  requestAnimationFrame(open);
}

// ---------- picking a row: pointing, clicking and tabbing move the page to that row's stretch of scroll ----------
const go = (i: number) => {
  if (calm || !wide.matches || i === now) return;
  const y = top(work) + ((i + 0.5) / items.length) * (work.offsetHeight - innerHeight);
  if (dispatchEvent(new CustomEvent('pk:jump', { detail: y, cancelable: true }))) scrollTo({ top: y, behavior: 'instant' });
  show(i);
};
let wheel = 0, was = [0, 0];
addEventListener('wheel', () => { wheel = performance.now(); }, { passive: true });
items.forEach((e, i) => {
  e.addEventListener('click', () => go(i));
  e.addEventListener('focusin', () => go(i));
  e.addEventListener('pointermove', (v) => {
    const moved = Math.hypot(v.clientX - was[0], v.clientY - was[1]) > 2; was = [v.clientX, v.clientY];
    const t = work.getBoundingClientRect().top;
    if (moved && v.pointerType === 'mouse' && performance.now() - wheel > 300 && t <= 0 && -t <= work.offsetHeight - innerHeight) go(i);
  });
});

if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  import('lenis').then(({ default: Lenis }) => {
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.11 });
    addEventListener('pk:jump', (e) => { e.preventDefault(); lenis.scrollTo((e as CustomEvent<number>).detail, { immediate: true }); });
  });
}
export {};
