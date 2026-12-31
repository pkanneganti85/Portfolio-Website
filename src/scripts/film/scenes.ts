// The nine panels of the day, each built from brush strokes on a 1600x900 page.
import { Builder, PAPER, W, H, ell, quad, drawStroke, type Pt, type Item } from '../../lib/ink';

export type Scene = { caption: string; typed?: boolean; alt: string; build: (b: Builder) => void };

// ---------- Figures ----------
type Pose = {
  head: Pt; neck: Pt; hip: Pt;
  le: Pt; lh: Pt; re: Pt; rh: Pt;
  lk?: Pt; lf?: Pt; rk?: Pt; rf?: Pt;
};

const STAND: Pose = {
  head: [0, -88], neck: [0, -76], hip: [0, -42],
  le: [-10, -60], lh: [-13, -44], re: [10, -60], rh: [13, -44],
  lk: [-5, -21], lf: [-9, 0], rk: [5, -21], rf: [9, 0],
};

function walkPose(ph: number): Pose {
  const s = Math.sin(ph);
  return {
    head: [0, -88], neck: [0, -76], hip: [0, -42],
    le: [-6 - s * 5, -60], lh: [-4 - s * 12, -45], re: [6 + s * 5, -60], rh: [4 + s * 12, -45],
    lk: [s * 7, -21], lf: [s * 14, 0], rk: [-s * 7, -21], rf: [-s * 14, 0],
  };
}

/** Prabhav: a stick figure with a curly head. (x, y) is the point between the feet; s = px per unit (~100 units tall). */
function prabhav(b: Builder, x: number, y: number, s: number, p: Pose, o: { lw?: number; noLegs?: boolean; dur?: number } = {}) {
  const P = (q: Pt): Pt => [x + q[0] * s, y + q[1] * s];
  const lw = o.lw ?? Math.max(3.5, s * 2.4);
  const hr = 10 * s;
  const [hx, hy] = P(p.head);
  const d = o.dur;
  b.s(ell(hx, hy, hr, hr * 1.05, -Math.PI * 0.4), lw, { amp: 0.8, dry: 0.3, dur: d });
  // curls across the top of the head
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + 0.25 + (i / 6) * (Math.PI - 0.5);
    const cx = hx + Math.cos(a) * hr * 1.02, cy = hy + Math.sin(a) * hr * 1.02;
    const cr = hr * (0.3 + b.r() * 0.08);
    const pts: Pt[] = [];
    for (let k = 0; k <= 16; k++) {
      const t = (k / 16) * Math.PI * 2.4 + a;
      const rr = cr * (0.55 + (k / 16) * 0.5);
      pts.push([cx + Math.cos(t) * rr, cy + Math.sin(t) * rr]);
    }
    b.s(pts, Math.max(2.4, lw * 0.6), { amp: 0.3, dry: 0.2, gap: 0.35, dur: d ? d * 0.4 : 0.07, raw: true });
  }
  const neck = P(p.neck), hip = P(p.hip);
  b.s([[hx, hy + hr * 0.95], neck, hip], lw, { dur: d, splat: false });
  b.s([neck, P(p.le), P(p.lh)], lw * 0.9, { dur: d });
  b.s([neck, P(p.re), P(p.rh)], lw * 0.9, { dur: d });
  if (!o.noLegs && p.lk && p.lf && p.rk && p.rf) {
    b.s([hip, P(p.lk), P(p.lf)], lw, { dur: d });
    b.s([hip, P(p.rk), P(p.rf)], lw, { dur: d, splat: b.r() < 0.4 });
  }
}

/** Another person: a solid ink silhouette (bust, or full body when standing). */
function other(b: Builder, x: number, y: number, s: number, full = false, dur?: number) {
  const hr = 10 * s;
  if (full) {
    b.fill([
      [x - 13 * s, y - 70 * s], [x - 9 * s, y - 76 * s], [x + 9 * s, y - 76 * s], [x + 13 * s, y - 70 * s],
      [x + 11 * s, y - 40 * s], [x + 8 * s, y], [x + 2 * s, y], [x, y - 32 * s], [x - 2 * s, y], [x - 8 * s, y], [x - 11 * s, y - 40 * s],
    ], { outline: 2.5, dur });
    b.fill({ cx: x, cy: y - 88 * s, rx: hr, ry: hr * 1.08 }, { outline: 2.5, dur });
  } else {
    b.fill([[x - 17 * s, y], [x - 15 * s, y - 20 * s], [x - 9 * s, y - 27 * s], [x + 9 * s, y - 27 * s], [x + 15 * s, y - 20 * s], [x + 17 * s, y]], { outline: 2.5, dur });
    b.fill({ cx: x, cy: y - 38 * s, rx: hr, ry: hr * 1.08 }, { outline: 2.5, dur });
  }
}

function panel(b: Builder) {
  b.s([[34, 30], [W - 30, 36], [W - 36, H - 32], [30, H - 36], [36, 26]], 7, { at: 0, dur: 0.32, dry: 0.15, amp: 3.5, noclip: true });
  b.s([[46, 46], [W - 48, 48]], 2.2, { at: 0.18, dur: 0.18, dry: 0.5, amp: 2, noclip: true });
}

function caption(b: Builder, text: string, typed: boolean) {
  const size = 40;
  const tw = b.textWidth(text, size);
  const x = 78, y = 70, w = tw + 58, h = 64;
  b.s([[x - 5, y], [x + w + 6, y + 2], [x + w, y + h + 4]], 4.5, { at: 0.06, dur: 0.18, dry: 0.15, noclip: true, top: true });
  b.s([[x + w + 3, y + h], [x - 3, y + h - 2], [x, y - 6]], 4.5, { at: 0.16, dur: 0.18, dry: 0.15, noclip: true, top: true });
  const it = b.text(text, x + 22, y + h / 2 + 2, size, { align: 'left', at: typed ? 0.32 : 0.26, typed: typed ? 0.1 : 0, rot: -0.012 });
  it.bg = [x, y, w, h, 0.06];
}

// ---------- Shared sets ----------
function moon(b: Builder, cx: number, cy: number, r: number) {
  const top: Pt = [cx + r * Math.cos(Math.PI * 1.65), cy + r * Math.sin(Math.PI * 1.65)];
  const bot: Pt = [cx + r * Math.cos(Math.PI * 0.35), cy + r * Math.sin(Math.PI * 0.35)];
  b.s(ell(cx, cy, r, r, Math.PI * 0.35, Math.PI * 1.3, 30), 5, { dry: 0.15, amp: 0.8 });
  b.s(quad(top, [cx - r * 0.25, cy], bot, 14), 4, { dry: 0.15, amp: 0.6 });
}

function dorm(b: Builder, night: boolean) {
  // window
  b.rect(1110, 170, 330, 270, 6);
  b.line([1275, 172], [1277, 438], 4);
  b.line([1112, 305], [1438, 303], 4);
  if (night) {
    moon(b, 1200, 240, 34);
    for (const [sx, sy] of [[1350, 220], [1395, 270], [1330, 380], [1160, 380]] as Pt[]) {
      b.line([sx - 8, sy], [sx + 8, sy], 2.6, { dur: 0.05 });
      b.line([sx, sy - 8], [sx, sy + 8], 2.6, { dur: 0.05 });
    }
  } else {
    b.circle(1200, 238, 30, 30, 5);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.line([1200 + Math.cos(a) * 44, 238 + Math.sin(a) * 44], [1200 + Math.cos(a) * 62, 238 + Math.sin(a) * 62], 3.2, { dur: 0.05, gap: 0.4 });
    }
    b.s(quad([1310, 370], [1360, 330], [1420, 360], 10), 3);
  }
  // floor + wall line
  b.line([40, 708], [W - 40, 712], 4, { dry: 0.7 });
  // desk under window with lamp
  b.line([1080, 560], [1480, 562], 7);
  b.line([1110, 562], [1112, 706], 6);
  b.line([1450, 562], [1448, 706], 6);
  b.s([[1400, 558], [1402, 470], [1360, 440]], 4);
  b.s([[1330, 450], [1392, 420], [1380, 470], [1330, 450]], 4);
  // bed
  b.line([250, 470], [252, 706], 9, { splat: true });
  b.line([250, 600], [1010, 604], 7);
  b.line([1010, 560], [1012, 706], 8);
  b.s([[262, 590], [300, 556], [990, 560], [1006, 596]], 4);
  b.s(ell(330, 560, 70, 28, Math.PI * 0.95, Math.PI * 2.1), 4.5);
  // nightstand + clock
  b.rect(60, 560, 150, 146, 5);
  b.circle(135, 516, 32, 32, 4.5);
  return b;
}

function diningHall(b: Builder, night: boolean) {
  // back counter with sneeze guard and pendant lamps
  b.line([40, 470], [W - 40, 474], 5, { dry: 0.6 });
  b.line([900, 380], [1520, 380], 4);
  b.line([900, 380], [880, 470], 4);
  b.line([1520, 380], [1540, 470], 4);
  for (const lx of [260, 620, 1000, 1360]) {
    b.line([lx, 34], [lx + 1, 150], 2.4, { dur: 0.08 });
    b.s(ell(lx, 176, 46, 26, Math.PI, Math.PI, 20), 5, { dur: 0.12 });
    b.line([lx - 48, 176], [lx + 48, 176], 4, { dur: 0.08 });
  }
  if (night) {
    b.rect(80, 210, 260, 200, 5);
    moon(b, 200, 290, 30);
  } else {
    b.rect(80, 210, 260, 200, 5);
    b.line([210, 212], [211, 408], 3.5);
  }
}

function eatingPose(): Pose {
  return {
    head: [0, -88], neck: [0, -76], hip: [0, -38],
    le: [-16, -56], lh: [-26, -40], re: [15, -60], rh: [6, -80],
  };
}

function table(b: Builder) {
  b.line([300, 640], [1300, 644], 9, { splat: true });
  b.line([330, 650], [1270, 654], 3.5, { dry: 0.8 });
  b.line([380, 650], [372, 840], 8);
  b.line([1220, 650], [1230, 840], 8);
}

// ---------- The day ----------
export const scenes: Scene[] = [
  {
    caption: '8:30 am',
    alt: '8:30 am. Waking up in my dorm room, stretching in bed while the sun comes up.',
    build(b) {
      dorm(b, false);
      // clock hands + ringing marks
      b.line([135, 516], [135, 494], 3.2, { dur: 0.05 });
      b.line([135, 516], [150, 528], 3.2, { dur: 0.05 });
      for (const [a, c] of [[[86, 470], [72, 452]], [[184, 470], [198, 452]], [[78, 500], [58, 496]], [[192, 500], [212, 496]]] as [Pt, Pt][]) b.line(a, c, 3, { dur: 0.05 });
      // blanket over the legs
      b.s([[420, 600], [470, 560], [600, 548], [760, 566], [900, 552], [990, 586]], 6);
      b.s(quad([520, 590], [640, 566], [760, 592], 14), 3);
      prabhav(b, 430, 598, 2.6, {
        head: [0, -58], neck: [0, -46], hip: [0, 0],
        le: [-12, -62], lh: [-20, -82], re: [12, -62], rh: [20, -82],
      });
      b.text('yawn~', 560, 330, 34, { rot: -0.08 });
    },
  },
  {
    caption: '9:30 am',
    alt: '9:30 am. A long classroom in one-point perspective, rows of dark seated students and me among them.',
    build(b) {
      const vp: Pt = [800, 360];
      const bw: [number, number, number, number] = [610, 250, 990, 470];
      b.rect(bw[0], bw[1], bw[2] - bw[0], bw[3] - bw[1], 5);
      for (const c of [[40, 40], [W - 40, 40], [W - 40, H - 40], [40, H - 40]] as Pt[]) {
        const to: Pt = [c[0] < vp[0] ? bw[0] : bw[2], c[1] < vp[1] ? bw[1] : bw[3]];
        b.line(c, to, 5, { dry: 0.6 });
      }
      // board
      b.rect(650, 280, 300, 110, 4.5);
      b.s([[680, 310], [700, 300], [720, 316], [745, 300]], 2.6, { dur: 0.08 });
      b.s([[770, 318], [860, 318]], 2.6, { dur: 0.06 });
      b.s([[680, 350], [760, 344], [800, 356], [900, 346]], 2.6, { dur: 0.08 });
      // ceiling lights in perspective
      for (const t of [0.25, 0.5, 0.75]) {
        const y = 40 + (bw[1] - 40) * t;
        const half = (1 - t) * 300 + t * 90;
        b.line([800 - half * 0.5, y], [800 + half * 0.5, y], 4, { dur: 0.06 });
      }
      // desk rows on the floor
      const rows = [500, 560, 640, 740];
      rows.forEach((y, i) => {
        const t = (y - bw[3]) / (H - 40 - bw[3]);
        const xl = bw[0] - (bw[0] - 40) * t + 40, xr = bw[2] + (W - 40 - bw[2]) * t - 40;
        const sc = 0.6 + i * 0.42;
        const n = 4 + i;
        for (let k = 0; k < n; k++) {
          const x = xl + ((k + 0.5) / n) * (xr - xl);
          if (i === 3 && k === 4) continue;
          other(b, x, y, sc);
        }
        b.line([xl - 20, y + 2], [xr + 20, y + 4], 4 + i * 1.5, { dry: 0.5 });
      });
      // me, in the nearest row, drawn as an outline so I stand out from the silhouettes
      {
        const y = 740, t = (y - bw[3]) / (H - 40 - bw[3]);
        const xl = bw[0] - (bw[0] - 40) * t + 40, xr = bw[2] + (W - 40 - bw[2]) * t - 40;
        const mx = xl + (4.5 / 7) * (xr - xl);
        prabhav(b, mx, y - 4, 1.95, { head: [0, -46], neck: [0, -35], hip: [0, -2], le: [-11, -20], lh: [-17, -3], re: [11, -20], rh: [17, -3] }, { noLegs: true });
      }
    },
  },
  {
    caption: '11:30 am',
    alt: '11:30 am. Eating pasta at the dining hall for lunch.',
    build(b) {
      diningHall(b, false);
      prabhav(b, 800, 768, 3.4, eatingPose(), { noLegs: true });
      table(b);
      // plate of pasta
      b.s(ell(800, 618, 170, 34, 0, Math.PI * 2.1), 5);
      for (let i = 0; i < 9; i++) {
        const cx = 700 + i * 24 + b.r() * 10, cy = 606 + b.r() * 10;
        const pts: Pt[] = [];
        for (let k = 0; k <= 14; k++) {
          const a = (k / 14) * Math.PI * 3;
          pts.push([cx + Math.cos(a) * (10 + k), cy + Math.sin(a) * 6 - k * 0.4]);
        }
        b.s(pts, 2.6, { raw: true, dur: 0.07, gap: 0.5 });
      }
      // fork from the hand to the mouth, with a strand hanging
      b.line([822, 498], [852, 446], 4);
      b.s(quad([852, 452], [860, 486], [848, 510], 10), 2.4);
      // drink cup
      b.s([[1050, 640], [1040, 560], [1100, 560], [1090, 640]], 4.5);
      b.text('PASTA', 1210, 420, 34, { rot: -0.02 });
    },
  },
  {
    caption: '1:30 pm',
    typed: true,
    alt: '1:30 pm. Walking down the hallway to class and saying hi to a friend standing at the classroom door.',
    build(b) {
      const vp: Pt = [800, 400];
      const end: [number, number, number, number] = [720, 290, 880, 500];
      for (const c of [[40, 40], [W - 40, 40], [W - 40, H - 40], [40, H - 40]] as Pt[]) {
        const to: Pt = [c[0] < vp[0] ? end[0] : end[2], c[1] < vp[1] ? end[1] : end[3]];
        b.line(c, to, 5, { dry: 0.6 });
      }
      b.rect(end[0], end[1], end[2] - end[0], end[3] - end[1], 4);
      // the classroom door at the end, with my friend in the doorway
      b.rect(765, 360, 70, 140, 3.5);
      other(b, 800, 498, 1.25, true);
      // side doors + lockers in perspective
      const side = (t: number, left: boolean) => {
        const x = left ? 40 + (end[0] - 40) * t : W - 40 - (W - 40 - end[2]) * t;
        const top = 40 + (end[1] - 40) * t, bot = H - 40 - (H - 40 - end[3]) * t;
        return { x, top, bot };
      };
      for (const left of [true, false]) {
        for (const [t0, t1] of [[0.18, 0.3], [0.52, 0.6], [0.78, 0.83]]) {
          const a = side(t0, left), c = side(t1, left);
          const h = (y0: number, y1: number, k: number) => y0 + (y1 - y0) * k;
          b.s([[a.x, h(a.top, a.bot, 0.3)], [c.x, h(c.top, c.bot, 0.3)], [c.x, c.bot], [a.x, a.bot]], 4, { dur: 0.12 });
          b.line([(a.x + c.x) / 2 + (left ? 6 : -6), h(a.top, a.bot, 0.65)], [(a.x + c.x) / 2 + (left ? 6 : -6), h(a.top, a.bot, 0.7)], 4, { dur: 0.04 });
        }
      }
      // ceiling lights
      for (const t of [0.2, 0.45, 0.68]) {
        const y = 40 + (end[1] - 40) * t;
        const half = (1 - t) * 260 + t * 60;
        b.line([800 - half * 0.4, y], [800 + half * 0.4, y], 5, { dur: 0.05 });
      }
      // me walking toward the door, drawn live each frame
      const walk = (t: number) => {
        const k = Math.min(1, Math.max(0, (t - 0.5) / 2.6));
        const e = 1 - Math.pow(1 - k, 2);
        return { x: 760 - e * 60, y: 860 - e * 160, s: 2.7 - e * 0.85, ph: t * 7.5 * (k < 1 ? 1 : 0) };
      };
      b.dyn((ctx, t) => {
        const w = walk(t);
        const tb = new Builder(4242, ctx);
        prabhav(tb, w.x, w.y, w.s, walkPose(w.ph), { dur: 0.1 });
        for (const it of tb.items) if (it.kind === 'stroke') drawStroke(ctx, it, 1, false);
      });
      const at = walk(2.7);
      b.t = 2.65;
      b.pin = true;
      b.bubble(at.x + 150, at.y - 100 * at.s - 30, 'hi!', 38, [at.x + 16 * at.s, at.y - 94 * at.s]);
    },
  },
  {
    caption: '3:30 pm',
    alt: '3:30 pm. A huge lecture hall of about 500 students, speech bubbles everywhere as people chat.',
    build(b) {
      // screen + stage
      b.rect(640, 70, 320, 150, 5);
      b.line([560, 250], [1040, 252], 6);
      // tiered rows of heads, getting bigger toward us
      const rows = 9;
      for (let i = 0; i < rows; i++) {
        const r = 120 + i * 78;
        const span = Math.PI * (0.72 - i * 0.012);
        const a0 = Math.PI / 2 - span / 2;
        const arc: Pt[] = [];
        for (let k = 0; k <= 30; k++) {
          const a = a0 + (span * k) / 30;
          arc.push([800 + Math.cos(a) * r * 1.5, 170 + Math.sin(a) * r]);
        }
        b.s(arc, 2.6 + i * 0.5, { dry: 0.6, dur: 0.12, gap: 0.3 });
        const hr = 4 + i * 1.5;
        const n = Math.floor((span * r * 1.5) / (hr * 2.9));
        const hy = -hr * 1.4;
        for (let k = 0; k < n; k++) {
          const a = a0 + (span * (k + 0.5)) / n;
          if (b.r() < 0.07) continue;
          const x = 800 + Math.cos(a) * r * 1.5 + (b.r() - 0.5) * hr * 0.9, y = 170 + Math.sin(a) * r + hy + (b.r() - 0.5) * hr * 0.7;
          if (y > H - 50 || x < 60 || x > W - 60) continue;
          const z = hr * (0.8 + b.r() * 0.4);
          b.fill({ cx: x, cy: y, rx: z, ry: z * 1.12 }, { outline: 0, w: z * 1.4, dur: 0.04, gap: 0.12 });
          if (i > 3) b.s(quad([x - z * 1.5, y + z * 2.2], [x, y + z * 0.6], [x + z * 1.5, y + z * 2.2], 8), Math.max(2.4, z * 0.45), { dur: 0.03, gap: 0.1, amp: 0.4 });
        }
      }
      // chatter
      const lines: [number, number, string, number][] = [
        [330, 330, 'hi', 30], [1240, 320, "how's your day been?", 28], [520, 520, 'watchu gonna be up to after class?', 27],
        [1180, 520, 'did you finish the hw?', 27], [260, 700, 'wanna grab food?', 28], [1320, 720, 'lol same', 28],
        [820, 410, 'hey!!', 28], [800, 760, 'quiz tmrw??', 28], [1060, 640, "what'd i miss", 26],
      ];
      for (const [x, y, s, z] of lines) b.bubble(x, y, s, z, [x + (x < 800 ? 30 : -30), y + 70]);
    },
  },
  {
    caption: '6:00 pm',
    alt: "6:00 pm. A tiny me standing in front of the gym, saying \"Gym\" in a speech bubble, a huge dark building that spreads across the page, like Purdue's Córdova Recreational Sports Center.",
    build(b) {
      b.line([40, 640], [W - 40, 646], 5, { dry: 0.6 });
      b.s([[740, 660], [560, 860]], 4.5);
      b.s([[860, 660], [1040, 860]], 4.5);
      const shape: Pt[] = [
        [70, 640], [70, 330], [300, 300], [300, 250], [560, 230], [640, 120], [980, 100], [1060, 210], [1340, 220], [1340, 280], [1530, 300], [1530, 640],
      ];
      b.fill(shape, { w: 30, outline: 6, bands: 9, dur: 0.32 });
      // the glass atrium and floor lines scratched back in paper
      for (let i = 0; i < 9; i++) {
        const x = 660 + i * 38;
        b.line([x, 150 - i * 2], [x + 2, 600], 3.2, { color: PAPER, dur: 0.08, dry: 0.5 });
      }
      for (const y of [260, 380, 500]) b.line([640, y], [1000, y - 4], 3, { color: PAPER, dur: 0.08 });
      for (const y of [400, 500]) {
        b.line([110, y], [560, y - 6], 4, { color: PAPER, dur: 0.1, dry: 0.6 });
        b.line([1080, y], [1500, y + 4], 4, { color: PAPER, dur: 0.1, dry: 0.6 });
      }
      b.rect(760, 520, 80, 120, 4, { color: PAPER });
      // me, small, seen from behind
      prabhav(b, 800, 830, 1.15, STAND);
      b.bubble(990, 742, 'Gym', 40, [826, 722]);
    },
  },
  {
    caption: '8:00 pm',
    alt: '8:00 pm. Dinner at the dining hall: chicken, rice and broccoli.',
    build(b) {
      diningHall(b, true);
      prabhav(b, 800, 768, 3.4, eatingPose(), { noLegs: true });
      table(b);
      b.s(ell(800, 618, 180, 36, 0, Math.PI * 2.1), 5);
      // rice
      for (let i = 0; i < 26; i++) {
        const x = 680 + b.r() * 90, y = 600 + b.r() * 26;
        b.line([x, y], [x + 7, y - 2], 3, { dur: 0.012, gap: 0.3 });
      }
      // chicken pieces
      b.s([[790, 616], [800, 592], [850, 590], [860, 614], [790, 616]], 4.5);
      b.s([[812, 600], [840, 598]], 2.4);
      // broccoli
      for (const [x, y] of [[890, 606], [920, 600], [905, 588]] as Pt[]) {
        b.line([x, y + 16], [x, y], 4, { dur: 0.04 });
        b.fill({ cx: x, cy: y - 6, rx: 13, ry: 11 }, { outline: 2.5, dur: 0.06 });
      }
      b.line([822, 498], [852, 446], 4);
      b.s([[1050, 640], [1040, 560], [1100, 560], [1090, 640]], 4.5);
    },
  },
  {
    caption: '9:30 pm',
    alt: '9:30 pm. Stepping into the shower, steam rising.',
    build(b) {
      // tiles
      for (let y = 120; y <= 840; y += 90) b.line([760, y], [1480, y + 2], 2.4, { dur: 0.06, dry: 0.7, gap: 0.4 });
      for (let x = 760; x <= 1480; x += 90) b.line([x, 120], [x + 1, 840], 2.4, { dur: 0.06, dry: 0.7, gap: 0.4 });
      // curtain rod + gathered curtain
      b.line([700, 110], [1500, 112], 7, { splat: true });
      for (let i = 0; i < 5; i++) b.s(quad([710 + i * 22, 112], [690 + i * 28, 480], [720 + i * 18, 840], 14), 4);
      // shower pipe + head + water
      b.s([[1300, 112], [1300, 200], [1240, 230]], 6);
      b.s(ell(1220, 240, 40, 16, 0, Math.PI * 2.1), 5);
      for (let i = 0; i < 12; i++) {
        const x = 1190 + i * 6;
        for (let k = 0; k < 4; k++) {
          const y = 280 + k * 120 + (i % 3) * 30;
          b.line([x + (x - 1220) * k * 0.4, y], [x + (x - 1220) * (k + 0.5) * 0.4, y + 50], 2.4, { dur: 0.02, gap: 0.2 });
        }
      }
      // towel on hook
      b.s([[300, 260], [300, 240], [330, 240]], 4);
      b.s([[260, 260], [340, 262], [350, 520], [250, 520], [260, 260]], 4.5);
      // floor + me stepping in
      b.line([40, 840], [W - 40, 844], 5);
      prabhav(b, 900, 840, 3.6, { ...STAND, le: [-14, -64], lh: [-20, -78], re: [14, -60], rh: [24, -54], rk: [12, -30], rf: [22, -16] });
      // steam
      for (const x of [1000, 1100, 1380]) b.s([[x, 520], [x + 20, 480], [x - 10, 440], [x + 20, 400], [x, 360]], 3.2, { dry: 0.8 });
    },
  },
  {
    caption: 'lights out',
    alt: 'Lights out. Back in bed in the dorm room, fast asleep under the moon.',
    build(b) {
      dorm(b, true);
      prabhav(b, 400, 560, 2.2, {
        head: [-20, -6], neck: [-6, -2], hip: [40, 0],
        le: [10, 6], lh: [24, 4], re: [10, -6], rh: [26, -10],
      });
      b.s([[440, 600], [460, 540], [620, 528], [800, 546], [960, 532], [996, 590]], 7);
      b.s(quad([520, 580], [660, 556], [820, 582], 14), 3);
      b.text('z', 470, 450, 30, { rot: 0.1 });
      b.text('z', 510, 400, 40, { rot: 0.1 });
      b.text('Z', 560, 340, 56, { rot: 0.1 });
    },
  },
];

export function buildScene(i: number, measure: CanvasRenderingContext2D, sceneLen: number): Item[] {
  const sc = scenes[i];
  const b = new Builder(1000 + i * 97, measure);
  panel(b);
  caption(b, sc.caption, !!sc.typed);
  b.t = 0.3;
  sc.build(b);
  return b.finish(0.3, sceneLen * 0.8);
}
