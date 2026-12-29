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
      for (const j of jobs) j.classList.toggle('is-lit', j.offsetTop + 40 <= line);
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
