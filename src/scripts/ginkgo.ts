// A ginkgo branch that hangs in from the upper-right corner and moves in a light wind (plain 2D canvas).
// The leaves are pictures rendered by scripts/ginkgo-leaves.py; branches are drawn here. Three depths: far (soft), middle, near.
// Units: x runs LEFT from the right edge of the canvas, y runs down from its top.
import leafSheet from '../assets/img/ginkgo.webp';

type P = { x: number; y: number };
type Leaf = { at: number; stem: number; size: number; base: number; roll: number; flip: number; sprite: number; phase: number; speed: number; behind: boolean };
type Branch = { depth: 0 | 1 | 2; w0: number; w1: number; phase: number; flex: number; from?: [number, number]; len: number[]; ang: number[]; start: P; pts: P[]; bend: number[]; leaves: Leaf[] };

// [depth, start width, end width, sway, leaves per cluster, points, parent branch, where on the parent (0-1)]
type Spec = [0 | 1 | 2, number, number, number, number, [number, number][], number?, number?];
const SPECS: Spec[] = [
  // far: a quiet canopy behind everything
  [0, 6, 1.5, 0.04, 4, [[-40, 20], [130, 14], [300, 34], [470, 26], [610, 52]]],
  [0, 5, 1.2, 0.06, 4, [[-30, 70], [70, 130], [150, 215], [172, 300]]],
  [0, 4, 1.2, 0.06, 3, [[300, 10], [345, 90], [352, 170], [335, 232]]],
  // middle
  [1, 9, 2, 0.045, 4, [[-40, 62], [70, 118], [128, 205], [140, 300], [122, 392]]],
  [1, 7, 1.8, 0.05, 4, [[80, -40], [230, 18], [400, 26], [540, 62], [640, 74]]],
  // near: the main limb and what hangs from it
  [2, 15, 3, 0.03, 4, [[-60, -34], [90, 38], [235, 74], [380, 82], [500, 116], [580, 172]]],
  [2, 6, 1.6, 0.06, 4, [[0, 0], [24, 62], [30, 140], [12, 226]], 5, 0.42],
  [2, 5, 1.4, 0.065, 4, [[0, 0], [34, 52], [52, 122], [50, 190]], 5, 0.7],
  [2, 5, 1.4, 0.06, 3, [[0, 0], [16, 44], [10, 104]], 5, 0.2],
];

const random = (seed: number) => () => { // mulberry32: the same branch every time
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// a smooth curve through the points, cut into short pieces
const curve = (p: [number, number][], step = 13) => {
  const out: P[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], d = p[i + 2] ?? c;
    const n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < n; j++) {
      const t = j / n, f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push({ x: f(0), y: f(1) });
    }
  }
  out.push({ x: p[p.length - 1][0], y: p[p.length - 1][1] });
  return out;
};

const build = (): Branch[] => {
  const r = random(29);
  return SPECS.map(([depth, w0, w1, flex, per, points, parent, on]) => {
    const pts = curve(points).map((p) => ({ x: p.x + (r() - 0.5) * 2.4, y: p.y + (r() - 0.5) * 2.4 })); // small kinks, like real twigs
    const len: number[] = [], ang: number[] = [];
    for (let i = 1; i < pts.length; i++) { len.push(Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); ang.push(Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x)); }
    const leaves: Leaf[] = [];
    const size = [40, 47, 56][depth];
    for (let at = parent === undefined ? 3 : 2; at < pts.length; at += r() < 0.3 ? 2 : r() < 0.75 ? 3 : 4) {
      const tip = at / (pts.length - 1), n = Math.max(2, Math.round(per + (r() - 0.85) * 2));
      for (let k = 0; k < n; k++) {
        const fan = n > 1 ? (k / (n - 1)) * 2 - 1 : 0;
        leaves.push({
          at, stem: size * (0.42 + r() * 0.55), size: size * (0.72 + r() * 0.5) * (1 - 0.18 * tip),
          base: fan * (0.7 + r() * 0.5) + (r() - 0.5) * 0.6, roll: (r() - 0.5) * 0.7, flip: r() < 0.5 ? -1 : 1,
          sprite: Math.floor(r() * 12), phase: r() * 6.28, speed: 0.7 + r() * 0.9, behind: r() < 0.4,
        });
      }
    }
    return { depth, w0, w1, flex, phase: r() * 6.28, from: parent === undefined ? undefined : [parent, on!], len, ang, start: pts[0], pts, bend: pts.map(() => 0), leaves };
  });
};

export async function startGinkgo(canvas: HTMLCanvasElement, section: HTMLElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const sheet = new Image();
  sheet.src = leafSheet.src;
  await sheet.decode();
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(nav.connection?.saveData);
  const branches = build();
  let W = 0, k = 1, dpr = 1;

  const wind = (t: number, ph: number) => (0.62 + 0.38 * Math.sin(t * 0.17 + 1)) * (0.7 * Math.sin(t * 0.62 + ph) + 0.3 * Math.sin(t * 1.27 + ph * 1.9)) + 0.25;

  const pose = (t: number) => {
    for (const b of branches) {
      let x = b.start.x, y = b.start.y, carried = 0;
      if (b.from) {
        const p = branches[b.from[0]], i = Math.round(b.from[1] * (p.pts.length - 1));
        x = p.pts[i].x; y = p.pts[i].y; carried = p.bend[i];
      }
      const n = b.len.length;
      b.pts[0].x = x; b.pts[0].y = y; b.bend[0] = carried;
      for (let i = 0; i < n; i++) {
        const d = carried + b.flex * ((i + 1) / n) ** 1.3 * 1.6 * wind(t - i * 0.045, b.phase);
        x += Math.cos(b.ang[i] + d) * b.len[i]; y += Math.sin(b.ang[i] + d) * b.len[i];
        b.pts[i + 1].x = x; b.pts[i + 1].y = y; b.bend[i + 1] = d;
      }
    }
  };

  // one tapered pass along the branch; three of them, each thinner and nearer the light, give it a round body
  const limb = (b: Branch, width: number, shift: number, color: string) => {
    const L: P[] = [], R: P[] = [], n = b.pts.length;
    for (let i = 0; i < n; i++) {
      const p = b.pts[i], q = b.pts[Math.min(n - 1, i + 1)], o = b.pts[Math.max(0, i - 1)];
      const l = Math.hypot(q.x - o.x, q.y - o.y) || 1, nx = -(q.y - o.y) / l, ny = (q.x - o.x) / l;
      const w = b.w0 + (b.w1 - b.w0) * (i / (n - 1)) ** 0.8, knot = 1 + 0.13 * Math.sin(i * 2.3 + b.phase);
      const h = (w * knot * width) / 2, sx = shift * w * 0.5, sy = -shift * w;
      L.push({ x: p.x + nx * h + sx, y: p.y + ny * h + sy }); R.push({ x: p.x - nx * h + sx, y: p.y - ny * h + sy });
    }
    ctx.beginPath();
    L.forEach((p, i) => (i ? ctx.lineTo(W - p.x * k, p.y * k) : ctx.moveTo(W - p.x * k, p.y * k)));
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(W - R[i].x * k, R[i].y * k);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  };

  const leaves = (b: Branch, behind: boolean, t: number) => {
    const far = b.depth === 0;
    ctx.strokeStyle = far ? '#38452a' : '#8b8143'; ctx.lineCap = 'round';
    for (const l of b.leaves) {
      if (l.behind !== behind) continue;
      const p = b.pts[l.at], gust = wind(t - l.at * 0.045, b.phase);
      const a = l.base + b.bend[l.at] * 1.4 + gust * 0.05 + 0.075 * Math.sin(t * l.speed + l.phase); // 0 = straight down
      const ox = W - p.x * k, oy = p.y * k, s = l.stem * k;
      const ex = ox + Math.sin(a) * s, ey = oy + Math.cos(a) * s;
      ctx.lineWidth = Math.max(0.7, (far ? 1.1 : 1.5) * k);
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(ox + Math.sin(a * 1.25) * s * 0.5, oy + Math.cos(a * 1.25) * s * 0.42, ex, ey); ctx.stroke();
      // each leaf turns on its own stem: it swings, and narrows and widens as it catches the air
      const turn = 0.9 + 0.13 * Math.sin(t * l.speed * 1.35 + l.phase * 2.1) + gust * 0.04;
      const swing = -a * 0.8 + l.roll + 0.11 * Math.sin(t * l.speed * 0.9 + l.phase + 1.1);
      const c = Math.cos(swing), n = Math.sin(swing), size = (l.size * k) / 0.52;
      ctx.setTransform(dpr * c * turn * l.flip, dpr * n * turn * l.flip, -dpr * n, dpr * c, dpr * ex, dpr * ey);
      const cell = far ? 128 : 256;
      ctx.drawImage(sheet, (l.sprite % 6) * cell, (far ? 512 : 0) + Math.floor(l.sprite / 6) * cell, cell, cell, -size / 2, -size * 0.2, size, size);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };

  const draw = (t: number) => {
    pose(t);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const b of branches) {
      ctx.globalAlpha = b.depth === 0 && section.dataset.tone === 'light' ? 0.3 : 1; // on a light ground the far leaves fade into the air instead of the dark
      leaves(b, true, t);
      if (b.depth === 0) limb(b, 1, 0, '#27301f');
      else { limb(b, 1, 0, '#2b2218'); limb(b, 0.68, 0.12, '#51412d'); limb(b, 0.28, 0.24, '#7d694a'); }
      leaves(b, false, t);
    }
  };

  const size = () => {
    const box = canvas.getBoundingClientRect();
    W = box.width; dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(box.height * dpr);
    k = Math.min(W / 700, box.height / 500);
    if (still) draw(4);
  };
  new ResizeObserver(size).observe(canvas);
  size(); draw(4);
  canvas.classList.add('is-live');
  if (still) return;

  let raf = 0;
  const frame = (ms: number) => { draw(ms / 1000 + 4); raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(frame); }).observe(section);
}
