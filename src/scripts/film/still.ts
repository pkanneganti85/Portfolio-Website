// The hero's play tile: scene 1 of the film as a still ink frame, drawn with the film's own code.
// repaint() lays the same strokes down again in about 1.5 seconds, then holds.
import { INK, PAPER, W, drawStroke, type Stroke } from '../../lib/ink';
import { buildScene } from './scenes';

// the part of the 1600x900 page the tile shows: me in bed on the left, bare wall behind the play ring
const CROP = { x: 325, y: 196, w: 560 };
const SECONDS = 1.5;

export function createStill(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  // the lettering needs the film's marker font, which is only loaded when the film opens
  const strokes = buildScene(0, ctx, 1).filter((it): it is Stroke => it.kind === 'stroke' && !it.top);
  // the tile is small, so the thinnest lines are thickened to stay legible
  for (const s of strokes) { s.w = Math.max(4.6, s.w); s.color = INK; s.dry *= 0.5; }
  const end = Math.max(...strokes.map((s) => s.t0 + s.dur));
  let raf = 0;

  const draw = (t: number) => {
    const k = canvas.width / CROP.w;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, -CROP.x * k, -CROP.y * k);
    for (const s of strokes) {
      const u = (t - s.t0) / s.dur;
      if (u > 0) drawStroke(ctx, s, u >= 1 ? 1 : 1 - Math.pow(1 - u, 3), u >= 1);
    }
  };
  const fit = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.min(W, Math.round(canvas.offsetWidth * dpr));
    canvas.height = Math.round(canvas.width * (canvas.offsetHeight / (canvas.offsetWidth || 1) || r.height / r.width));
    if (!raf) draw(end);
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  return {
    repaint() {
      if (raf) return;
      const t0 = performance.now();
      const tick = () => {
        const p = (performance.now() - t0) / 1000 / SECONDS;
        draw(Math.min(1, p) * end);
        raf = p < 1 ? requestAnimationFrame(tick) : 0;
      };
      raf = requestAnimationFrame(tick);
    },
  };
}
