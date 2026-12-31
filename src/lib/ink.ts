// Tiny ink-brush engine: wobbly hand-drawn paths, dry-brush bristles, splatter, clipped hatch fills.
// Everything is drawn on a 1600x900 logical canvas in two colours only.

export const W = 1600;
export const H = 900;
export const PAPER = '#EFEBE0';
export const INK = '#121212';
export const FONT = 'PKMarker';

export type Pt = [number, number];
export type Rng = () => number;

export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function polyLen(p: Pt[]): number {
  let L = 0;
  for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return L;
}

/** Resample a polyline every `step` px, adding a slow hand wobble perpendicular to the path. */
export function wob(r: Rng, src: Pt[], amp = 2.2, step = 6): Pt[] {
  const out: Pt[] = [];
  const ph1 = r() * 6.28, ph2 = r() * 6.28, f1 = 0.006 + r() * 0.01, f2 = 0.028 + r() * 0.02;
  let dist = 0;
  for (let i = 0; i < src.length - 1; i++) {
    const [ax, ay] = src[i];
    const [bx, by] = src[i + 1];
    const L = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / L, ny = (bx - ax) / L;
    const n = Math.max(1, Math.ceil(L / step));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n;
      const d = dist + L * t;
      const o = amp * (Math.sin(d * f1 + ph1) * 0.7 + Math.sin(d * f2 + ph2) * 0.3);
      out.push([lerp(ax, bx, t) + nx * o, lerp(ay, by, t) + ny * o]);
    }
    dist += L;
  }
  return out;
}

export function ell(cx: number, cy: number, rx: number, ry: number, a0 = -Math.PI / 2, sweep = Math.PI * 2 + 0.35, n = 48): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (sweep * i) / n;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}

export function quad(p0: Pt, p1: Pt, p2: Pt, n = 16): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    pts.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
  }
  return pts;
}

// ---------- Strokes ----------
export type Stroke = {
  kind: 'stroke';
  pts: Pt[];
  w: number;
  color: string;
  dry: number;
  splat: boolean;
  clip?: Path2D;
  noclip?: boolean;
  top?: boolean;
  t0: number;
  dur: number;
  fixed: boolean;
  seed: number;
  prep?: Prepped;
  baked?: boolean;
  sounded?: boolean;
};

type Bristle = { xy: Float32Array; gap: Uint8Array; lw: number };
type Prepped = { n: number; bristles: Bristle[]; drops: [number, number, number][] };

function resample(src: Pt[], step: number): Pt[] {
  const out: Pt[] = [src[0]];
  let carry = 0;
  for (let i = 1; i < src.length; i++) {
    const [ax, ay] = src[i - 1];
    const [bx, by] = src[i];
    const L = Math.hypot(bx - ax, by - ay);
    if (L === 0) continue;
    let d = step - carry;
    while (d <= L) {
      out.push([lerp(ax, bx, d / L), lerp(ay, by, d / L)]);
      d += step;
    }
    carry = L - (d - step);
  }
  const last = src[src.length - 1];
  out.push(last);
  return out;
}

export function prep(st: Stroke): Prepped {
  const r = rng(st.seed);
  const pts = resample(st.pts, 2.5);
  const n = pts.length;
  const N = st.w < 3.2 ? 1 : Math.min(10, Math.max(3, Math.round(st.w / 2.1)));
  const bristles: Bristle[] = [];
  for (let b = 0; b < N; b++) {
    const base = N === 1 ? 0 : (b / (N - 1) - 0.5) * st.w;
    const edge = N === 1 ? 0 : Math.abs(base) / (st.w / 2);
    const lw = N === 1 ? st.w : Math.max(1.1, (st.w / N) * 1.75);
    const xy = new Float32Array(n * 2);
    const gap = new Uint8Array(n);
    let run = 0;
    for (let j = 0; j < n; j++) {
      const s = n > 1 ? j / (n - 1) : 0;
      const a = pts[Math.max(0, j - 1)], c = pts[Math.min(n - 1, j + 1)];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      const nx = -(c[1] - a[1]) / L, ny = (c[0] - a[0]) / L;
      const taper = s < 0.08 ? 0.55 + s * 5.6 : 1 - 0.6 * Math.pow(s, 3);
      const o = base * taper + (r() - 0.5) * st.w * 0.07;
      xy[j * 2] = pts[j][0] + nx * o;
      xy[j * 2 + 1] = pts[j][1] + ny * o;
      // dry brush: gaps grow toward the end of the stroke and the outer bristles
      const p = st.dry * (0.08 + 0.92 * s * s) * (0.35 + 0.65 * edge);
      if (run > 0) { gap[j] = 1; run--; }
      else if (r() < p * 0.2) { gap[j] = 1; run = Math.floor(r() * 4); }
    }
    bristles.push({ xy, gap, lw });
  }
  const drops: [number, number, number][] = [];
  if (st.splat) {
    const [ex, ey] = pts[n - 1];
    const count = 5 + Math.floor(r() * 9);
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2;
      const d = 6 + Math.pow(r(), 1.6) * 46;
      drops.push([ex + Math.cos(a) * d, ey + Math.sin(a) * d, 0.8 + Math.pow(r(), 2.2) * 4.5]);
    }
  }
  return { n, bristles, drops };
}

export function drawStroke(ctx: CanvasRenderingContext2D, st: Stroke, prog: number, withDrops: boolean) {
  const p = st.prep ?? (st.prep = prep(st));
  const m = Math.floor(clamp(prog, 0, 1) * (p.n - 1));
  if (m < 1) return;
  ctx.save();
  if (!st.noclip) { ctx.beginPath(); ctx.rect(42, 40, W - 84, H - 80); ctx.clip(); }
  if (st.clip) ctx.clip(st.clip);
  ctx.strokeStyle = st.color;
  ctx.fillStyle = st.color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const b of p.bristles) {
    ctx.lineWidth = b.lw;
    ctx.beginPath();
    let pen = false;
    for (let j = 0; j <= m; j++) {
      if (b.gap[j]) { pen = false; continue; }
      const x = b.xy[j * 2], y = b.xy[j * 2 + 1];
      if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  if (withDrops) {
    for (const [x, y, rad] of p.drops) {
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- Text ----------
export type Text = {
  kind: 'text';
  text: string;
  x: number;
  y: number;
  size: number;
  align: CanvasTextAlign;
  t0: number;
  typed: number; // seconds per character, 0 = appears at once
  rot: number;
  fixed: boolean;
  bg?: [number, number, number, number, number]; // paper box behind: x, y, w, h, from-time
  clicked?: number;
};

export type Dyn = { kind: 'dyn'; draw: (ctx: CanvasRenderingContext2D, t: number) => void };
export type Item = Stroke | Text | Dyn;

export function drawTextBg(ctx: CanvasRenderingContext2D, it: Text, t: number) {
  if (!it.bg || t < it.bg[4]) return;
  ctx.fillStyle = PAPER;
  ctx.fillRect(it.bg[0], it.bg[1], it.bg[2], it.bg[3]);
}

export function drawText(ctx: CanvasRenderingContext2D, it: Text, t: number) {
  if (t < it.t0) return;
  let s = it.text;
  if (it.typed > 0) s = s.slice(0, Math.min(s.length, Math.floor((t - it.t0) / it.typed) + 1));
  ctx.save();
  ctx.translate(it.x, it.y);
  ctx.rotate(it.rot);
  ctx.font = `${it.size}px ${FONT}, 'Permanent Marker', 'Comic Sans MS', cursive`;
  ctx.fillStyle = INK;
  ctx.textAlign = it.align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, 0, 0);
  ctx.restore();
}

// ---------- Scene builder ----------
type StrokeOpts = { top?: boolean; noclip?: boolean; dur?: number; gap?: number; dry?: number; splat?: boolean; color?: string; clip?: Path2D; at?: number; amp?: number; raw?: boolean };

export class Builder {
  items: Item[] = [];
  t = 0.3;
  /** When true, new items keep their exact times (finish() won't rescale them). */
  pin = false;
  r: Rng;
  measure: CanvasRenderingContext2D;
  private seed: number;
  constructor(seed: number, measure: CanvasRenderingContext2D) {
    this.r = rng(seed);
    this.seed = seed * 7919;
    this.measure = measure;
  }

  /** Add a brush stroke along `pts` (wobbled unless raw). Advances the timeline. */
  s(pts: Pt[], w = 5, o: StrokeOpts = {}): Stroke {
    const path = o.raw ? pts : wob(this.r, pts, o.amp ?? Math.min(3.2, 1 + w * 0.25));
    const len = polyLen(path);
    const dur = o.dur ?? clamp(len / 1500, 0.1, 0.55);
    const t0 = o.at ?? this.t;
    const st: Stroke = {
      kind: 'stroke', pts: path, w, color: o.color ?? INK, dry: o.dry ?? 0.5, splat: o.splat ?? false,
      clip: o.clip, noclip: o.noclip, top: o.top, t0, dur, fixed: o.at !== undefined || this.pin, seed: this.seed++,
    };
    this.items.push(st);
    if (o.at === undefined) this.t = t0 + dur * (o.gap ?? 0.6);
    return st;
  }

  line(a: Pt, b: Pt, w = 5, o: StrokeOpts = {}) { return this.s([a, b], w, o); }
  poly(pts: Pt[], w = 5, o: StrokeOpts = {}) { return this.s(pts, w, o); }
  rect(x: number, y: number, w: number, h: number, lw = 5, o: StrokeOpts = {}) {
    // drawn as two overlapping L-shaped strokes so corners overshoot like a real brush
    this.s([[x - 4, y], [x + w + 6, y + 1], [x + w, y + h + 5]], lw, o);
    this.s([[x + w + 3, y + h], [x - 3, y + h - 1], [x, y - 6]], lw, o);
  }
  circle(cx: number, cy: number, rx: number, ry = rx, lw = 5, o: StrokeOpts = {}) {
    return this.s(ell(cx, cy, rx, ry, -Math.PI * 0.6 + this.r() * 0.5), lw, { amp: 1.2, ...o });
  }

  /** Hatch-fill a closed shape with wide zigzag brush strokes (clipped), plus a rough outline. */
  fill(shape: Pt[] | { cx: number; cy: number; rx: number; ry: number }, o: { w?: number; outline?: number; bands?: number; dur?: number; at?: number; color?: string; gap?: number } = {}) {
    const path = new Path2D();
    let poly: Pt[];
    if (Array.isArray(shape)) {
      poly = shape;
      path.moveTo(poly[0][0], poly[0][1]);
      for (const p of poly.slice(1)) path.lineTo(p[0], p[1]);
      path.closePath();
    } else {
      poly = ell(shape.cx, shape.cy, shape.rx, shape.ry, 0, Math.PI * 2, 40);
      path.ellipse(shape.cx, shape.cy, shape.rx, shape.ry, 0, 0, Math.PI * 2);
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const w = o.w ?? clamp(Math.min(x1 - x0, y1 - y0) * 0.35, 6, 26);
    const bands = o.bands ?? 1;
    const cx = (x0 + x1) / 2;
    const bw = (x1 - x0) / bands;
    const order = Array.from({ length: bands }, (_, i) => i).sort((a, b) => Math.abs(x0 + (a + 0.5) * bw - cx) - Math.abs(x0 + (b + 0.5) * bw - cx));
    for (const bi of order) {
      const bx0 = x0 + bi * bw - 4, bx1 = bx0 + bw + 8;
      const zig: Pt[] = [];
      const step = w * 0.62;
      let flip = false;
      for (let y = y0 - w / 2; y <= y1 + w; y += step) {
        zig.push(flip ? [bx1, y] : [bx0, y]);
        flip = !flip;
      }
      this.s(zig, w, { clip: path, dry: 0.25, amp: 1.5, dur: o.dur, at: o.at, color: o.color, gap: o.gap ?? 0.5 });
    }
    if (o.outline !== 0) this.s([...poly, poly[0]], o.outline ?? 3, { amp: 1.2, dur: 0.14, at: o.at, color: o.color });
    return path;
  }

  text(text: string, x: number, y: number, size = 34, o: { align?: CanvasTextAlign; at?: number; typed?: number; rot?: number } = {}) {
    const it: Text = { kind: 'text', text, x, y, size, align: o.align ?? 'center', t0: o.at ?? this.t, typed: o.typed ?? 0, rot: o.rot ?? 0, fixed: o.at !== undefined || this.pin };
    this.items.push(it);
    return it;
  }

  textWidth(text: string, size: number) {
    this.measure.font = `${size}px ${FONT}, 'Permanent Marker', cursive`;
    return this.measure.measureText(text).width;
  }

  /** Speech bubble: ellipse + tail toward `tail`, text appears once the outline is down. */
  bubble(x: number, y: number, text: string, size = 30, tail?: Pt) {
    const tw = this.textWidth(text, size);
    const rx = tw / 2 + 24, ry = size * 0.72 + 14;
    this.fill({ cx: x, cy: y, rx: rx - 2, ry: ry - 2 }, { color: PAPER, outline: 0, w: 16, dur: 0.06, gap: 0.2 });
    if (tail) {
      const a = Math.atan2(tail[1] - y, tail[0] - x);
      const b1: Pt = [x + Math.cos(a - 0.28) * rx * 0.92, y + Math.sin(a - 0.28) * ry * 0.92];
      const b2: Pt = [x + Math.cos(a + 0.28) * rx * 0.92, y + Math.sin(a + 0.28) * ry * 0.92];
      this.s(ell(x, y, rx, ry, a + 0.32, Math.PI * 2 - 0.64, 40), 3.4, { amp: 1, dry: 0.3, gap: 0.8 });
      this.s([b1, tail, b2], 3.2, { amp: 0.6, dry: 0.2, gap: 0.6 });
    } else {
      this.s(ell(x, y, rx, ry), 3.4, { amp: 1, dry: 0.3, gap: 0.8 });
    }
    this.text(text, x, y + 1, size);
    this.t += 0.02;
  }

  dyn(draw: (ctx: CanvasRenderingContext2D, t: number) => void) { this.items.push({ kind: 'dyn', draw }); }

  /** Fit the stroke timeline into [start, end] seconds of the scene. */
  finish(start: number, end: number) {
    let maxEnd = start;
    for (const it of this.items) {
      if (it.kind === 'stroke' && !it.fixed) maxEnd = Math.max(maxEnd, it.t0 + it.dur);
      if (it.kind === 'text' && !it.fixed) maxEnd = Math.max(maxEnd, it.t0);
    }
    const k = Math.min(1.25, (end - start) / Math.max(0.01, maxEnd - start));
    for (const it of this.items) {
      if ((it.kind === 'stroke' || it.kind === 'text') && !it.fixed) {
        it.t0 = start + (it.t0 - start) * k;
        if (it.kind === 'stroke') it.dur *= Math.max(0.55, k);
      }
    }
    return this.items;
  }
}

// ---------- SVG output: the same strokes for the page itself (runs at build time) ----------
const f1 = (n: number) => String(Math.round(n * 10) / 10);

/** Polyline -> SVG path data. */
export const toPath = (pts: Pt[], close = false) => 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + (close ? 'Z' : '');

/** One wobbly hand-drawn line through `pts`. */
export const wobPath = (seed: number, pts: Pt[], amp = 1.4, step = 14) => toPath(wob(rng(seed), pts, amp, step));

/** A hand-drawn frame just inside a w x h box: two overlapping L strokes, like the film's rect(). */
export function framePath(seed: number, w: number, h: number, inset = 3, amp = 1.4) {
  const r = rng(seed), a = inset, x = w - inset, y = h - inset;
  return toPath(wob(r, [[a - 1, a], [x + 1, a + 0.6], [x, y + 1]], amp, 14)) + toPath(wob(r, [[x + 1, y], [a - 1, y - 0.6], [a, a - 1]], amp, 14));
}

/** One wide dry-brush swash filling a w x h box: tapered bristles, wet at the start, streaky and dry at the tail. */
export function swash(seed: number, w: number, h: number, n = 46): string {
  const r = rng(seed), gap = h / n, bow = (x: number) => Math.sin((x / w) * Math.PI * 1.15 + 0.4) * h * 0.05;
  let d = '';
  const streak = (x0: number, x1: number, y: number, t: number) => {
    const L = x1 - x0, tip = Math.min(26, L * 0.3), m = x0 + L / 2;
    const p = (x: number, o: number): Pt => [x, y + bow(x) + o];
    d += toPath([p(x0, 0), p(x0 + tip, -t), p(x0 + L / 4, -t), p(m, -t), p(x0 + L * 0.75, -t), p(x1 - tip * 1.6, -t * 0.8), p(x1, 0), p(x1 - tip * 1.6, t * 0.8), p(x0 + L * 0.75, t), p(m, t), p(x0 + L / 4, t), p(x0 + tip, t)], true);
  };
  for (let i = 0; i < n; i++) {
    const side = Math.abs(i / (n - 1) - 0.5) * 2; // 0 in the middle of the brush, 1 at its sides
    const y = gap * (i + 0.5) + (r() - 0.5) * gap * 0.5, t = gap * (0.62 + r() * 0.4);
    const wet = w * (0.85 + r() * 0.08 - side * side * r() * 0.08), end = w * (0.9 + r() * 0.12 - side * r() * 0.08);
    streak(r() * w * 0.02 + side * side * w * 0.01, wet, y, t);
    for (let x = wet + 4 + r() * 22; x < end; x += 10 + r() * 34) { // what is left on the brush skips along the paper
      const L = Math.min(end - x, 18 + r() * 80);
      if (L > 8 && r() > side * 0.4) streak(x, x + L, y, t * (0.35 + r() * 0.4));
      x += L;
    }
  }
  return d;
}

/** Dry-brush edge: a filled strip whose top breaks up into bristle streaks. y = h is solid, y = 0 is bare. */
export function dryEdge(seed: number, w = 1440, h = 56): string {
  const r = rng(seed);
  const top: Pt[] = [];
  let y = h * 0.62;
  for (let x = 0; x <= w; x += 12 + r() * 26) {
    y = clamp(y + (r() - 0.5) * 11, h * 0.46, h * 0.82);
    top.push([x, y]);
  }
  let d = toPath([[0, h + 1], [0, h * 0.62], ...top, [w, h * 0.62], [w, h + 1]], true);
  // loose bristles dragged along the edge, thinner and sparser the further out they are
  for (let i = 0; i < 95; i++) {
    const k = Math.pow(r(), 1.5);
    const by = h * 0.72 - k * h * 0.68, L = (60 + r() * 330) * (1 - k * 0.6), x0 = r() * (w + 100) - 100, t = 0.5 + (1 - k) * r() * 2.6, s = (r() - 0.5) * 5;
    d += toPath([[x0, by], [x0 + L * 0.5, by + s * 0.4 - t * 0.5], [x0 + L, by + s], [x0 + L * 0.55, by + s * 0.5 + t]], true);
  }
  return d;
}
