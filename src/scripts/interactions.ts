// Site-wide polish: scroll reveals, smooth scrolling, custom cursor, magnetic buttons, card tilt.
// Everything degrades: no JS = all content visible; reduced motion = no motion; touch = no cursor effects.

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

// ---------- Custom cursor ----------
if (fine && !reduced) {
  const dot = document.querySelector<HTMLElement>('.cursor-dot');
  const ring = document.querySelector<HTMLElement>('.cursor-ring');
  const ringLabel = ring?.querySelector('span');
  if (dot && ring && ringLabel) {
    document.documentElement.classList.add('has-cursor');
    let x = -100, y = -100, rx = -100, ry = -100, raf = 0, shown = false;
    const tick = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.1 ? requestAnimationFrame(tick) : 0;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!shown) { shown = true; rx = x; ry = y; dot.classList.remove('is-hidden'); ring.classList.remove('is-hidden'); }
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    document.addEventListener('pointerleave', () => { shown = false; dot.classList.add('is-hidden'); ring.classList.add('is-hidden'); });

    const interactive = 'a, button, [data-tilt], label, summary';
    document.addEventListener('pointerover', (e) => {
      const t = e.target as HTMLElement;
      const labelled = t.closest<HTMLElement>('[data-cursor-label]');
      const field = t.closest('input, textarea');
      ring.classList.toggle('is-label', !!labelled);
      ringLabel.textContent = labelled?.dataset.cursorLabel ?? '';
      ring.classList.toggle('is-link', !labelled && !!t.closest(interactive));
      ring.classList.toggle('is-hidden', !!field);
      dot.classList.toggle('is-hidden', !!field);
    });
  }

  // ---------- Magnetic buttons ----------
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.setProperty('--bx', `${(dx * 0.22).toFixed(1)}px`);
      el.style.setProperty('--by', `${(dy * 0.3).toFixed(1)}px`);
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--bx', '0px'); el.style.setProperty('--by', '0px'); });
  });

  // ---------- 3D tilt + glare ----------
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    let raf = 0;
    el.addEventListener('pointermove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', `${((px - 0.5) * 9).toFixed(2)}deg`);
        el.style.setProperty('--rx', `${((0.5 - py) * 7).toFixed(2)}deg`);
        el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      });
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
}
