// Site-wide layered parallax: the Osmo "parallax layers" technique (GSAP ScrollTrigger, scrubbed, no easing).
// Hero: each [data-layer] sinks by its own share of the hero's height while the page scrolls past it.
// Everywhere else: [data-depth] drifts through its place, [data-depth-img] drifts inside its frame.
// Movement goes through the CSS `translate` property (--py), so it never fights hover, reveal or load-in transforms.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

gsap.matchMedia().add({ wide: '(min-width: 761px)', narrow: '(max-width: 760px)' }, (ctx) => {
  const k = ctx.conditions!.wide ? 1 : 0.5; // phones move half as far

  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (hero) {
    const tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: hero, start: '0% 0%', end: '100% 0%', scrub: true, invalidateOnRefresh: true } });
    hero.querySelectorAll<HTMLElement>('[data-layer]').forEach((el) => {
      tl.fromTo(el, { '--py': '0px' }, { '--py': () => `${Math.round(hero.offsetHeight * Number(el.dataset.layer) * k)}px` }, 0);
    });
  }

  document.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
    const d = () => window.innerHeight * 0.5 * Number(el.dataset.depth) * k;
    gsap.fromTo(el, { '--py': () => `${-d()}px` }, {
      '--py': () => `${d()}px`, ease: 'none',
      scrollTrigger: { trigger: el, start: () => `top+=${d()} bottom`, end: () => `bottom+=${d()} top`, scrub: true, invalidateOnRefresh: true },
    });
  });

  document.querySelectorAll<HTMLElement>('[data-depth-img]').forEach((el) => {
    gsap.fromTo(el, { '--py': '-6.5%' }, {
      '--py': '6.5%', ease: 'none',
      scrollTrigger: { trigger: el.closest('figure'), start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
});

document.fonts?.ready.then(() => ScrollTrigger.refresh());
