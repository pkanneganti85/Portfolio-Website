// Site-wide polish: scroll reveals, smooth scrolling, parallax and the Experience list.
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
    window.addEventListener('pk:jump', (e) => { e.preventDefault(); lenis.scrollTo((e as CustomEvent<number>).detail, { immediate: true }); });
  });
}

// ---------- Experience (see roles.ts) ----------
if (!reduced) import('./roles');

// ---------- Parallax (see parallax.ts) ----------
if (!reduced) import('./parallax');
