// "A day in college, in ink": full-screen player for the nine-panel brush animation.
import markerUrl from '@fontsource/permanent-marker/files/permanent-marker-latin-400-normal.woff2?url';
import { W, H, PAPER, FONT, drawStroke, drawText, drawTextBg, type Item, type Stroke } from '../../lib/ink';
import { scenes, buildScene } from './scenes';
import { Sound, BEAT } from './audio';

const SCENE = BEAT * 6; // each panel lasts six beats at 104 BPM (~3.46 s), cutting on the beat
const TOTAL = SCENE * scenes.length;

export function createPlayer(opener: HTMLElement) {
  const root = document.querySelector<HTMLElement>('[data-film]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-film-canvas]')!;
  const live = root.querySelector<HTMLElement>('[data-film-caption]')!;
  const btnClose = root.querySelector<HTMLButtonElement>('[data-film-close]')!;
  const btnMute = root.querySelector<HTMLButtonElement>('[data-film-mute]')!;
  const btnReplay = root.querySelector<HTMLButtonElement>('[data-film-replay]')!;
  const ctx = canvas.getContext('2d')!;
  const done = document.createElement('canvas');
  const dctx = done.getContext('2d')!;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let fontReady: Promise<unknown> | null = null;
  let sound: Sound | null = null;
  let muted = false;
  let raf = 0;
  let t0 = 0;
  let sceneIdx = -1;
  let items: Item[] = [];
  let scale = 1;
  let ended = false;
  let isOpen = false;

  const loadFont = () => {
    if (!fontReady) {
      const face = new FontFace(FONT, `url(${markerUrl}) format('woff2')`);
      fontReady = face.load().then((f) => { document.fonts.add(f); }).catch(() => {});
    }
    return fontReady;
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.round(rect.width * dpr));
    canvas.width = w;
    canvas.height = Math.round((w * H) / W);
    done.width = canvas.width;
    done.height = canvas.height;
    scale = canvas.width / W;
    // re-bake whatever was already finished in this panel
    for (const it of items) if (it.kind === 'stroke') it.baked = false;
    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.clearRect(0, 0, done.width, done.height);
  };
  const ro = new ResizeObserver(() => { if (isOpen) { resize(); if (ended) frame(); } });
  ro.observe(canvas);

  const enterScene = (i: number) => {
    sceneIdx = i;
    items = buildScene(i, ctx, SCENE);
    if (reduced) {
      for (const it of items) {
        if (it.kind === 'stroke') { it.t0 = 0; it.dur = 0.001; }
        if (it.kind === 'text') { it.t0 = 0; it.typed = 0; }
      }
    }
    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.clearRect(0, 0, done.width, done.height);
    live.textContent = scenes[i].alt;
  };

  const frame = () => {
    const now = (performance.now() - t0) / 1000;
    const tt = Math.min(now, TOTAL - 0.001);
    const idx = Math.min(scenes.length - 1, Math.floor(tt / SCENE));
    if (idx !== sceneIdx) enterScene(idx);
    const st = ended ? SCENE : tt - idx * SCENE;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(done, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    dctx.setTransform(scale, 0, 0, scale, 0, 0);

    const liveStroke = (it: Stroke, bake: boolean) => {
      if (st < it.t0) return;
      if (!it.sounded) {
        it.sounded = true;
        if (sound && it.w >= 4 && Math.random() < 0.7) sound.scratch(Math.min(1.4, it.w / 6));
      }
      const u = (st - it.t0) / it.dur;
      if (u >= 1 && bake) {
        if (!it.baked) { drawStroke(dctx, it, 1, true); it.baked = true; }
      } else {
        drawStroke(ctx, it, u >= 1 ? 1 : 1 - Math.pow(1 - u, 3), u >= 1); // ease-out
      }
    };
    for (const it of items) {
      if (it.kind === 'stroke') { if (!it.top) liveStroke(it, true); }
      else if (it.kind === 'dyn') it.draw(ctx, reduced ? 2.8 : st);
    }
    // captions sit on top of the drawing: paper box, frame, then lettering
    for (const it of items) if (it.kind === 'text') drawTextBg(ctx, it, st);
    for (const it of items) if (it.kind === 'stroke' && it.top) liveStroke(it, false);
    for (const it of items) {
      if (it.kind !== 'text') continue;
      drawText(ctx, it, st);
      if (sound && st >= it.t0) {
        const shown = it.typed > 0 ? Math.min(it.text.length, Math.floor((st - it.t0) / it.typed) + 1) : 1;
        const prev = it.clicked ?? 0;
        if (shown > prev) {
          it.clicked = shown;
          if (it.typed > 0 && it.text[shown - 1] !== ' ') sound.click();
          else if (prev === 0 && it.typed === 0 && it.size <= 42) sound.click();
        }
      }
    }

    sound?.tick();
    if (now >= TOTAL) {
      if (!ended) {
        ended = true;
        btnReplay.hidden = false;
        btnReplay.focus();
      }
      return; // hold the last frame
    }
    raf = requestAnimationFrame(frame);
  };

  const play = () => {
    cancelAnimationFrame(raf);
    ended = false;
    btnReplay.hidden = true;
    sceneIdx = -1;
    items = [];
    sound?.stop();
    sound = null;
    try {
      sound = new Sound();
      sound.setMuted(muted);
      sound.begin(TOTAL);
    } catch {
      sound = null;
    }
    t0 = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const focusables = () => [btnMute, btnClose, ...(btnReplay.hidden ? [] : [btnReplay])];
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {
      const f = focusables();
      const i = f.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? f.length - 1 : 1) + f.length) % f.length].focus();
    }
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    cancelAnimationFrame(raf);
    sound?.stop();
    sound = null;
    root.hidden = true;
    document.documentElement.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    window.dispatchEvent(new CustomEvent('pk:unlock'));
    opener.focus();
  };

  btnClose.addEventListener('click', close);
  btnReplay.addEventListener('click', () => { btnClose.focus(); play(); });
  btnMute.addEventListener('click', () => {
    muted = !muted;
    btnMute.setAttribute('aria-pressed', String(muted));
    sound?.setMuted(muted);
  });

  return {
    async open() {
      if (isOpen) return;
      isOpen = true;
      root.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      window.dispatchEvent(new CustomEvent('pk:lock'));
      document.addEventListener('keydown', onKey);
      btnClose.focus();
      resize();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await loadFont();
      if (isOpen) play();
    },
  };
}
