// About: scroll moves the row left while a curve squeezes whatever is still on the right,
// so each panel starts as a sliver, widens as it arrives, and is overlapped by the next.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const root = document.querySelector<HTMLElement>('[data-panels]')!;
const intro = root.querySelector<HTMLElement>('[data-intro]')!;
const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
const pics = panels.map((p) => p.querySelector<HTMLElement>('picture'));
const focal = panels.map((p) => Number(p.querySelector<HTMLElement>('[data-focal]')?.dataset.focal ?? 0.5));

const A = 0.48;   // the intro's share of the screen
const W = 0.64;   // a panel's width once it has arrived
const END = 0.76; // how far the row travels, in screens
const squeeze = (s: number) => (s <= A ? s : A + (1 - A) * (1 - Math.exp(-(s - A) / 0.51)));

gsap.matchMedia().add('(min-width: 1000px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)', () => {
  let p = 0, q = 1; // p: through the pinned part, q: how far the section has risen into view
  const draw = () => {
    const X = p * END, late = 1.15 * (1 - q * q * (3 - 2 * q)), vw = window.innerWidth;
    const inset = Math.max(Math.min(48, vw * 0.04), (vw - 1240) / 2); // the page margin (--gutter / --wrap)
    intro.style.transform = `translate3d(${(-X * vw).toFixed(1)}px, 0, 0)`;
    const edge = panels.map((_, i) => squeeze(A + W * i - X + late));
    panels.forEach((el, i) => {
      const w = (edge[i + 1] ?? 1) - edge[i];
      const g = Math.min(1, Math.max(0, (w / W - 0.1) / 0.8));
      el.style.setProperty('--x', `${(edge[i] * vw).toFixed(1)}px`);
      el.style.setProperty('--g', g.toFixed(4));
      // keep the person in the visible part of the panel
      pics[i]?.style.setProperty('--s', `${(-Math.max(0, 0.66 - w) * vw * focal[i]).toFixed(1)}px`);
      el.classList.toggle('is-open', g > 0.55 && q > 0.9);
      el.classList.toggle('is-wide', g > 0.86);
      el.style.setProperty('--cx', `${(i ? 0 : Math.max(0, inset - 48 - edge[i] * vw)).toFixed(1)}px`); // the caption stops at the page margin while its panel leaves
    });
  };
  // while the section rises, the panels slide in from the right, clearing the way for the name (see parallax.ts)
  const rise = (s: ScrollTrigger) => { q = s.progress; draw(); }, move = (s: ScrollTrigger) => { p = s.progress; draw(); };
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'top top', onUpdate: rise, onRefresh: rise });
  ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: move, onRefresh: move });
  return () => {
    intro.style.transform = '';
    panels.forEach((el, i) => { el.style.removeProperty('--x'); el.style.removeProperty('--g'); el.style.removeProperty('--cx'); el.classList.remove('is-open', 'is-wide'); pics[i]?.style.removeProperty('--s'); });
  };
});
