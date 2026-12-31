// The one drawn join between sections, drawn by scrolling.
// 01 to 02: the horizon in the beach photo runs out of the picture, turns down the margin and becomes the rule on top of the list of roles.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = window.matchMedia('(min-width: 1000px), (max-width: 760px)'); // where the line can start at the horizon of the beach photo
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const PEN = 0.62; // how far down the screen the pen has come by the time it reaches the list
const HORIZON = [0.5926, 0.0118]; // in beach.jpg: height of the horizon at the left edge, and how far it drops by the right edge

const q = <T extends Element>(s: string) => document.querySelector<T>(s);
const ink = (path: SVGPathElement, total: number, drawn: number) => { path.style.strokeDasharray = `${Math.max(0, drawn).toFixed(1)} ${(total + 10).toFixed(1)}`; path.style.visibility = drawn > 0.5 ? 'visible' : 'hidden'; };
const margin = (wrapLeft: number) => wrapLeft - Math.min(30, wrapLeft / 2);

const about = q<HTMLElement>('.about'), work = q<HTMLElement>('.experience'), rule = q<HTMLElement>('.rule');
const beach = q<HTMLImageElement>('.p-beach img'), seam = q<HTMLElement>('.p-stone'), gold = q<SVGPathElement>('[data-handoff="rail"] path');
const horizon = () => {
  if (!about || !work || !rule || !beach || !seam || !gold) return;
  const vh = window.innerHeight, top = work.getBoundingClientRect().top, r = rule.getBoundingClientRect();
  if (!calm && (top > vh * 3 || r.top < -vh)) return; // nowhere near
  const end = r.top - top + 0.5, lx = margin(r.left), bend = Math.min(28, (r.left - lx) * 1.4);
  const jog = `L${lx} ${end - bend}Q${lx} ${end} ${lx + bend} ${end}L${r.right} ${end}`;
  if (calm || !wide.matches) { // tablets and still pages: a plain line from the top of the section
    gold.setAttribute('d', `M${lx} -14${jog}`);
    const total = gold.getTotalLength();
    ink(gold, total, calm ? total : total * clamp((PEN * vh - top + 14) / (end + 14)));
    return;
  }
  // where the horizon is on screen right now (the photo is cropped with object-fit: cover and moves as you scroll)
  const b = beach.getBoundingClientRect(), k = Math.max(b.width / 4, b.height / 3), w = 4 * k, h = 3 * k;
  const [ox, oy] = getComputedStyle(beach).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
  const at = (sx: number) => b.top + (b.height - h) * oy + h * (HORIZON[0] + (HORIZON[1] * (sx - b.left - (b.width - w) * ox)) / w) - top;
  const sx = seam.getBoundingClientRect().left, R = 46, y = at(lx);
  gold.setAttribute('d', `M${sx} ${at(sx)}L${lx + R} ${at(lx + R)}Q${lx} ${y} ${lx} ${y + R}${jog}`);
  const total = gold.getTotalLength(), lead = sx - lx - R + R * 1.62;
  const seen = (y + top) / vh, across = clamp((0.92 - seen) / 0.4); // the horizon is drawn while it climbs to the middle of the screen
  if (across < 1) return ink(gold, total, lead * across);
  // then down: the pen starts mid-screen, where the horizon has just been finished, and eases to its place at the list
  const pen = (0.52 + (PEN - 0.52) * clamp(((0.52 - seen) * vh) / (end - y))) * vh - top;
  ink(gold, total, lead + (total - lead) * clamp((pen - y - R) / (end - y - R)));
};

let tick = false;
const draw = () => { tick = false; horizon(); };
const ask = () => { if (!tick) { tick = true; requestAnimationFrame(draw); } };
new ResizeObserver(ask).observe(document.body);
window.addEventListener('resize', ask);
if (!calm) window.addEventListener('scroll', ask, { passive: true });
