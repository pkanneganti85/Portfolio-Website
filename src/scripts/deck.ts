// Outside class: the slide deck. The photo wipes across, the title changes letter by letter, the small text rises line by line.

const root = document.querySelector<HTMLElement>('[data-deck]')!;
const slides = [...root.querySelectorAll<HTMLElement>('[data-slide]')];
const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
const prev = $<HTMLButtonElement>('[data-prev]'), next = $<HTMLButtonElement>('[data-next]');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = 'cubic-bezier(0.65, 0, 0.2, 1)', out = 'cubic-bezier(0.16, 1, 0.3, 1)';
const names = [...root.querySelectorAll<HTMLButtonElement>('[data-go]')];
let at = 0;

const show = (to: number) => {
  if (to === at || !slides[to]) return;
  const dir = to > at ? 1 : -1, a = slides[at], b = slides[to];
  root.getAnimations({ subtree: true }).forEach((an) => { if (!(an instanceof CSSAnimation) && !(an instanceof CSSTransition)) an.cancel(); });
  slides.forEach((s) => s.classList.remove('is-out', 'is-on'));
  b.classList.add('is-on');
  at = to;
  $('[data-now]').textContent = String(to + 1);
  prev.disabled = to === 0; next.disabled = to === slides.length - 1;
  names.forEach((b, i) => b.setAttribute('aria-pressed', String(i === to)));
  if (calm) return;

  a.classList.add('is-out');
  const q = (s: HTMLElement, sel: string) => [...s.querySelectorAll<HTMLElement>(sel)];
  // photo: the new one wipes in over the old one, which slides away more slowly behind it
  const from = dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
  b.querySelector('.pic')!.animate([{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }], { duration: 950, easing: ease });
  b.querySelector('.pic img')!.animate([{ transform: `translateX(${dir * 22}%)` }, { transform: 'none' }], { duration: 950, easing: ease });
  a.querySelector('.pic img')!.animate([{ transform: 'none' }, { transform: `translateX(${dir * -22}%)` }], { duration: 950, easing: ease, fill: 'forwards' })
    .finished.then(() => { a.classList.remove('is-out'); a.getAnimations({ subtree: true }).forEach((an) => an.cancel()); }, () => {});
  // title: letters fall away one by one, then the next title rises the same way
  const order = (els: HTMLElement[]) => (dir > 0 ? els : [...els].reverse());
  order(q(a, '.big .ch')).forEach((el, i) => el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(34%) scaleX(0.55)' }], { duration: 300, delay: i * 16, easing: 'ease-in', fill: 'forwards' }));
  order(q(b, '.big .ch')).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(38%) scaleX(0.5)' }, { opacity: 1, transform: 'none' }], { duration: 760, delay: 330 + i * 34, easing: out, fill: 'backwards' }));
  q(a, '.ln').forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }));
  q(b, '.ln').forEach((el, i) => el.animate([{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(70%)' }, { clipPath: 'inset(0 0 -10% 0)', transform: 'none' }], { duration: 700, delay: 420 + i * 60, easing: out, fill: 'backwards' }));
};

const go = (to: number) => {
  if (!slides[to]) return;
  $('[data-say]').textContent = `Slide ${to + 1} of ${slides.length}: ${slides[to].querySelector('.big .sr-only')!.textContent}`;
  show(to);
};
prev.addEventListener('click', () => go(at - 1));
next.addEventListener('click', () => go(at + 1));
names.forEach((b, i) => b.addEventListener('click', () => go(i)));
prev.disabled = true;

// left and right arrow keys, while the section holds the middle of the screen
window.addEventListener('keydown', (e) => {
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (!step || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable], [role="dialog"]')) return;
  const r = root.getBoundingClientRect(), mid = window.innerHeight / 2;
  if (r.top > mid || r.bottom < mid) return;
  e.preventDefault();
  go(at + step);
});

// swipe
const area = $('[data-deck-slides]');
let sx = 0, sy = 0;
area.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
area.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) go(at + (dx < 0 ? 1 : -1));
}, { passive: true });

// the ginkgo branch: its code and leaf pictures are only fetched when the section is about a screen away
const canvas = root.querySelector<HTMLCanvasElement>('[data-ginkgo]')!;
const near = new IntersectionObserver((es) => {
  if (!es.some((e) => e.isIntersecting)) return;
  near.disconnect();
  import('./ginkgo').then((m) => m.startGinkgo(canvas, root)).catch(() => { canvas.hidden = true; }); // the section works without it
}, { rootMargin: '100% 0px' });
near.observe(root);
export {};
