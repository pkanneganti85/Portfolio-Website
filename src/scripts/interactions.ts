// Site-wide polish: scroll reveals, smooth scrolling, parallax and the Experience timeline.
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
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.11 });
    window.addEventListener('pk:lock', () => lenis.stop());
    window.addEventListener('pk:unlock', () => lenis.start());
    window.addEventListener('pk:scrollto', (e) => { e.preventDefault(); lenis.scrollTo((e as CustomEvent<number>).detail, { duration: 0.9 }); });
  });
}

// ---------- Experience timeline: the gold line draws down as you scroll ----------
const timeline = document.querySelector<HTMLElement>('[data-timeline]');
if (timeline) {
  const jobs = [...timeline.querySelectorAll<HTMLElement>('.job')];
  const room = timeline.closest<HTMLElement>('.experience');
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
      jobs.forEach((j) => j.classList.toggle('is-now', j === at));
      timeline.classList.toggle('has-now', Boolean(at));
      room?.style.setProperty('--l', p.toFixed(3)); // the evening light follows the same line
      if (box) showYears(at);
    };
    timeline.style.setProperty('--p', '0');
    const req = () => { if (!tick) { tick = true; requestAnimationFrame(draw); } };
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    draw();
  }
}

// ---------- Parallax (see parallax.ts) ----------
if (!reduced) import('./parallax');
