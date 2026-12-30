// Site-wide polish: scroll reveals, smooth scrolling, and the hero → About scroll handoff.
// Everything degrades: no JS = all content visible; reduced motion = no motion.

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// ---------- Reveals ----------
const revealEls = document.querySelectorAll<HTMLElement>('[data-reveal]');
if (reduced || !('IntersectionObserver' in window)) {
  revealEls.forEach((el) => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  revealEls.forEach((el) => io.observe(el));
}

// ---------- About opener: find the lines the browser broke the sentence into, then fade them up 80ms apart ----------
const openLine = document.querySelector<HTMLElement>('[data-lines]');
if (openLine && !reduced && 'IntersectionObserver' in window) {
  const words = openLine.textContent!.trim().split(/\s+/);
  const split = () => {
    openLine.innerHTML = words.map((w) => `<span class="ln" style="display:inline-block">${w}</span>`).join(' ');
    let top = -1, line = -1;
    openLine.querySelectorAll<HTMLElement>('.ln').forEach((el) => {
      if (Math.abs(el.offsetTop - top) > 4) { top = el.offsetTop; line++; }
      el.style.setProperty('--l', String(line));
    });
  };
  split();
  const oio = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    openLine.classList.add('is-in');
    oio.disconnect();
  }, { threshold: 0.35 });
  oio.observe(openLine);
}

// ---------- Smooth scroll (desktop pointer only; native scroll on touch and reduced motion) ----------
if (!reduced && fine) {
  import('lenis').then(({ default: Lenis }) => {
    const lenis = new Lenis({ autoRaf: true, anchors: { offset: -72 }, lerp: 0.11 });
    window.addEventListener('pk:lock', () => lenis.stop());
    window.addEventListener('pk:unlock', () => lenis.start());
  });
}

// ---------- Hero → About handoff ----------
// The hero is sticky; as About rises over it, the hero shrinks to 0.8 and tips back -5deg
// while About grows from 0.8 to 1 and straightens from 5deg. Desktop/tablet widths only.
const hero = document.querySelector<HTMLElement>('[data-hero]');
const next = document.querySelector<HTMLElement>('[data-handoff]');
if (hero && next && !reduced) {
  const wide = window.matchMedia('(min-width: 761px)');
  let ticking = false;
  const apply = () => {
    ticking = false;
    if (!wide.matches) { hero.style.transform = ''; next.style.transform = ''; hero.style.opacity = ''; return; }
    const vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, window.scrollY / vh));
    hero.style.transform = `scale(${1 - 0.2 * p}) rotate(${-5 * p}deg)`;
    hero.style.opacity = String(1 - 0.55 * p);
    // About starts pushed down a little so its tilted top edge never cuts into the hero at rest
    next.style.transform = p >= 1 ? '' : `translateY(${(1 - p) * 12}vh) scale(${0.8 + 0.2 * p}) rotate(${5 * (1 - p)}deg)`;
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(apply); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  wide.addEventListener('change', onScroll);
  apply();
}

// ---------- Experience timeline: the gold line draws down as you scroll ----------
const timeline = document.querySelector<HTMLElement>('[data-timeline]');
if (timeline) {
  const jobs = [...timeline.querySelectorAll<HTMLElement>('.job')];
  // The big years: start on the full range, then tick to the role the line has just reached
  const box = document.querySelector<HTMLElement>('[data-years]');
  const slot = (k: string) => box?.querySelector<HTMLElement>(`[data-y="${k}"]`);
  const range = ['', slot('y0')?.textContent ?? '', '', slot('y1')?.textContent ?? ''];
  let shown = '';
  const setYear = (el: HTMLElement | null | undefined, v: string) => {
    if (!el || el.dataset.v === v) return;
    const prev = el.dataset.v ?? el.textContent ?? '';
    el.dataset.v = v;
    el.innerHTML = [...v].map((c, n) => `<span class="dg${c === prev[n] ? '' : ' tick'}" style="--n:${n}">${c}</span>`).join('');
  };
  const showYears = (job: HTMLElement | undefined) => {
    const [m0, y0, m1, y1] = job ? [...job.dataset.from!.split(' '), ...(` ${job.dataset.to!.trim()}`.split(' ').slice(-2))] : range;
    const key = [m0, y0, m1, y1].join();
    if (key === shown) return;
    shown = key;
    slot('m0')!.textContent = m0;
    slot('m1')!.textContent = m1;
    setYear(slot('y0'), y0);
    setYear(slot('y1'), y1);
  };
  if (reduced) {
    timeline.style.setProperty('--p', '1');
    jobs.forEach((j) => j.classList.add('is-lit'));
  } else {
    let tick = false;
    const draw = () => {
      tick = false;
      const r = timeline.getBoundingClientRect();
      const line = window.innerHeight * 0.62 - r.top; // the pen sits a little below mid-screen
      const p = Math.min(1, Math.max(0, line / r.height));
      timeline.style.setProperty('--p', p.toFixed(4));
      let at: HTMLElement | undefined;
      for (const j of jobs) {
        const lit = j.offsetTop + 40 <= line;
        j.classList.toggle('is-lit', lit);
        if (lit) at = j;
      }
      if (box) showYears(at);
    };
    timeline.style.setProperty('--p', '0');
    const req = () => { if (!tick) { tick = true; requestAnimationFrame(draw); } };
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    draw();
  }
}

// ---------- Project covers: colour when in view on touch screens (hover does it elsewhere) ----------
if (!fine && 'IntersectionObserver' in window) {
  const cio = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle('in-view', e.isIntersecting)),
    { rootMargin: '-30% 0px -30% 0px' },
  );
  document.querySelectorAll('.projects .card').forEach((c) => cio.observe(c));
}

// ---------- Hero tiles: slight parallax on scroll and with the pointer (desktop only) ----------
const tiles = [
  { el: document.querySelector<HTMLElement>('.tile-play'), scroll: 0.07, move: 9 },
  { el: document.querySelector<HTMLElement>('.tile-art'), scroll: 0.14, move: -14 },
].filter((t): t is { el: HTMLElement; scroll: number; move: number } => Boolean(t.el));
if (hero && tiles.length && !reduced) {
  const wide = window.matchMedia('(min-width: 761px)');
  let tx = 0, ty = 0, cx = 0, cy = 0, frame = 0;
  const render = () => {
    frame = 0;
    if (!wide.matches) { tiles.forEach((t) => (t.el.style.translate = '')); return; }
    cx += (tx - cx) * 0.08;
    cy += (ty - cy) * 0.08;
    const sy = Math.min(window.scrollY, window.innerHeight * 1.2);
    for (const t of tiles) t.el.style.translate = `${(cx * t.move).toFixed(2)}px ${(cy * t.move - sy * t.scroll).toFixed(2)}px`;
    if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) frame = requestAnimationFrame(render);
  };
  const kick = () => { if (!frame) frame = requestAnimationFrame(render); };
  if (fine) {
    hero.addEventListener('pointermove', (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      kick();
    });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick(); });
  }
  window.addEventListener('scroll', kick, { passive: true });
  wide.addEventListener('change', kick);
}

// ---------- Parallax below the hero ----------
// Each layer moves at its own rate relative to the viewport centre, using the CSS `translate` property
// (so it never fights the reveal and hover transforms). Photos drift inside their frames: the image is
// scaled up slightly and shifted within its overscan. One rAF per scroll, only for layers near the screen.
// Phones get half the movement; reduced motion gets none. Experience text and all body copy stay still.
if (!reduced && 'IntersectionObserver' in window) {
  type Layer = { el: HTMLElement; speed: number; inner: HTMLElement | null; y: number };
  const spec: [string, number, boolean][] = [
    ['.projects .ghost', 0.16, false],    // the one ghost word lags behind
    ['.about .ph img', 0.09, true],
    ['.projects .w-num', -0.09, false],
    ['.projects .cover img', 0.1, true],
    ['.beyond .b-photo img', 0.1, true],
    ['.skills .s-video', 0.18, true],
  ];
  const layers: Layer[] = [];
  for (const [sel, speed, inner] of spec) {
    document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      const frameEl = inner ? (el.closest('figure, .s-bg') as HTMLElement | null) : null;
      if (inner) el.classList.add('par-in');
      layers.push({ el, speed, inner: frameEl, y: 0 });
    });
  }
  const live = new Set<Layer>();
  const pio = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      layers.filter((l) => (l.inner ?? l.el) === e.target).forEach((l) => (e.isIntersecting ? live.add(l) : live.delete(l)));
    }),
    { rootMargin: '25% 0px 25% 0px' },
  );
  new Set(layers.map((l) => l.inner ?? l.el)).forEach((t) => pio.observe(t));

  const narrow = window.matchMedia('(max-width: 760px)');
  let queued = false;
  const update = () => {
    queued = false;
    const vh = window.innerHeight;
    const k = narrow.matches ? 0.5 : 1;
    for (const l of live) {
      const box = l.inner ?? l.el;
      const r = box.getBoundingClientRect();
      const top = l.inner ? r.top : r.top - l.y; // measure without our own offset
      const d = top + r.height / 2 - vh / 2;
      let y = -d * l.speed * k;
      if (l.inner) { const lim = r.height * 0.055; y = Math.max(-lim, Math.min(lim, y)); }
      if (Math.abs(y - l.y) < 0.1) continue;
      l.y = y;
      l.el.style.translate = `0 ${y.toFixed(1)}px`;
    }
  };
  const req = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  req();
}
