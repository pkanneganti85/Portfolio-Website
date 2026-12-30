// The two drawn joins between sections. Both lines keep to the same left margin and are drawn by scrolling.
// 01 to 02: the horizon in the beach photo runs out of the picture, turns down the margin and becomes the timeline's gold line.
// 03 to 04: the last ink stroke sweeps left, turns gold as it enters the green, runs down the side like the straight of a
//           track and merges into the bend under 04.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pinned = window.matchMedia('(min-width: 1000px) and (min-height: 640px)'); // when About has its moving panels
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const PEN = 0.62; // where on the screen the timeline's line is drawn (same as interactions.ts)
const HORIZON = [0.5926, 0.0118]; // in beach.jpg: height of the horizon at the left edge, and how far it drops by the right edge

const q = <T extends Element>(s: string) => document.querySelector<T>(s);
const ink = (path: SVGPathElement, total: number, drawn: number) => { path.style.strokeDasharray = `${Math.max(0, drawn).toFixed(1)} ${(total + 10).toFixed(1)}`; path.style.visibility = drawn > 0.5 ? 'visible' : 'hidden'; };
const margin = (wrapLeft: number) => wrapLeft - Math.min(30, wrapLeft / 2);

const about = q<HTMLElement>('.about'), work = q<HTMLElement>('.experience'), rail = q<HTMLElement>('.rail');
const beach = q<HTMLImageElement>('.p-espresso img'), seam = q<HTMLElement>('.p-stone'), gold = q<SVGPathElement>('[data-handoff="rail"] path');
const horizon = () => {
  if (!about || !work || !rail || !beach || !seam || !gold) return;
  const vh = window.innerHeight, top = work.getBoundingClientRect().top, r = rail.getBoundingClientRect();
  if (!calm && (top > vh * 3 || r.top < -vh)) return; // nowhere near
  const x = r.left + 0.5, end = r.top - top, lx = margin(r.left);
  const jog = `L${lx} ${end - 70}C${lx} ${end - 30} ${x} ${end - 42} ${x} ${end + 1}`;
  if (calm || !pinned.matches) { // phones and still pages: a plain line from the top of the section
    gold.setAttribute('d', `M${lx} -14${jog}`);
    const total = gold.getTotalLength();
    ink(gold, total, calm ? total : total * clamp((PEN * vh - top + 14) / (end + 14)));
    return;
  }
  const p = clamp(-about.getBoundingClientRect().top / (about.offsetHeight - vh));
  // where the horizon is on screen right now (the photo is cropped with object-fit: cover and moves as you scroll)
  const b = beach.getBoundingClientRect(), k = Math.max(b.width / 4, b.height / 3), w = 4 * k, h = 3 * k;
  const [ox, oy] = getComputedStyle(beach).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
  const at = (sx: number) => b.top + (b.height - h) * oy + h * (HORIZON[0] + (HORIZON[1] * (sx - b.left - (b.width - w) * ox)) / w) - top;
  const sx = seam.getBoundingClientRect().left, R = 46, y = at(lx);
  gold.setAttribute('d', `M${sx} ${at(sx)}L${lx + R} ${at(lx + R)}Q${lx} ${y} ${lx} ${y + R}${jog}`);
  const total = gold.getTotalLength(), lead = sx - lx - R + R * 1.62;
  const across = clamp((p - 0.4) / 0.58);
  if (across < 1) return ink(gold, total, lead * across);
  // then down: the pen starts at the horizon's height on screen and eases to the timeline's pen
  const gone = vh - top, all = vh + end - PEN * vh, from = (vh + y) / vh; // y is measured up from the section, which starts one screen down
  const pen = (from + (PEN - from) * clamp(gone / all)) * vh - top;
  ink(gold, total, lead + (total - lead) * clamp((pen - y - R) / (end - y - R)));
};

const paper = q<HTMLElement>('.projects'), works = q<HTMLElement>('.works'), green = q<HTMLElement>('.beyond'), bend = q<SVGElement>('.bend');
const stroke = [...document.querySelectorAll<SVGPathElement>('[data-handoff="lane"] path')], fade = q<SVGLinearGradientElement>('#ink-to-gold');
let lane = { y: 0, R: 0, lead: 0, end: 0, total: 0 };
const layLane = () => {
  if (!paper || !works || !green || !bend || !fade) return;
  const s = paper.getBoundingClientRect(), wr = works.getBoundingClientRect(), vw = document.documentElement.clientWidth;
  const pad = s.bottom - wr.bottom, y = wr.bottom - s.top + pad * 0.42, lx = margin(wr.left), mid = vw / 2, R = Math.min(120, pad * 0.62);
  const bh = bend.getBoundingClientRect().height, base = s.height + green.offsetHeight - 1;
  const track = (x: number) => { const u = x / vw; return base + (bh / 120) * (-24 + 284 * u * (1 - u)); }; // the first lane of the bend
  const mx = lx + Math.max(80, vw * 0.11), slope = (track(mx) - track(mx - 20)) / 20;
  const sweep = (o: number, from: number) => `M${mid + from} ${y + o}C${mid} ${y - 7 + o} ${mid - (mid - lx) * 0.25} ${y + 7 + o} ${mid - (mid - lx) * 0.45} ${y + o * 0.6}S${lx + R * 1.5} ${y - 5 + o * 0.3} ${lx + R} ${y + 2}C${lx + R * 0.4} ${y + 9} ${lx} ${y + R * 0.45} ${lx} ${y + R}`;
  stroke[0].setAttribute('d', sweep(0, 62)); // measured first without the straight
  const lead = stroke[0].getTotalLength();
  stroke[0].setAttribute('d', `${sweep(0, 62)}L${lx} ${track(lx) - 90}C${lx} ${track(lx) - 20} ${mx - 60} ${track(mx) - slope * 60} ${mx} ${track(mx)}`);
  stroke[1].setAttribute('d', sweep(-3.4, 70)); stroke[2].setAttribute('d', sweep(3.6, 54));
  fade.setAttribute('y1', String(s.height - 12)); fade.setAttribute('y2', String(s.height + 40));
  lane = { y, R, lead, end: track(mx), total: stroke[0].getTotalLength() };
};
const track = () => {
  if (!paper || !stroke.length) return;
  const vh = window.innerHeight, top = paper.getBoundingClientRect().top, { y, R, lead, end, total } = lane;
  const across = calm ? 1 : clamp((0.92 * vh - top - y) / (0.36 * vh));
  const down = calm ? 1 : clamp((0.56 * vh - top - y) / (end - y - R));
  ink(stroke[0], total, lead * across + (total - lead) * (across < 1 ? 0 : down));
  ink(stroke[1], lead, lead * 0.58 * across); ink(stroke[2], lead, lead * 0.36 * across); // stray bristles run dry early
};

let tick = false;
const draw = () => { tick = false; horizon(); track(); };
const ask = () => { if (!tick) { tick = true; requestAnimationFrame(draw); } };
new ResizeObserver(() => { layLane(); ask(); }).observe(document.body);
window.addEventListener('resize', () => { layLane(); ask(); });
if (!calm) window.addEventListener('scroll', ask, { passive: true });
