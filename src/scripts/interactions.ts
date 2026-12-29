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
