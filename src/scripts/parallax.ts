// Site-wide layered parallax: the Osmo "parallax layers" technique (GSAP ScrollTrigger, scrubbed, no easing).
// Hero: each [data-layer] sinks by its own share of the hero's height while the page scrolls past it.
// Everywhere else: [data-depth] drifts through its place, [data-depth-img] drifts inside its frame.
// Movement goes through the CSS `translate` property (--py), so it never fights hover, reveal or load-in transforms.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
const TRAVEL = '(min-width: 1000px) and (min-height: 640px)'; // same screens on which About is pinned
ScrollTrigger.config({ ignoreMobileResize: true });

gsap.matchMedia().add({ wide: '(min-width: 761px)', narrow: '(max-width: 760px)', travel: TRAVEL }, (ctx) => {
  const k = ctx.conditions!.wide ? 1 : 0.5; // phones move half as far

  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (hero) {
    const tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: hero, start: '0% 0%', end: '100% 0%', scrub: true, invalidateOnRefresh: true } });
    hero.querySelectorAll<HTMLElement>('[data-layer]').forEach((el) => {
      if (ctx.conditions!.travel && el.matches('.w')) return; // the name has its own journey, below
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

// ---------- The name: PRABHAV KANNEGANTI leaves the hero and lands as the About wordmark ----------
// Two copies fly the same path: the light one in the hero, the dark one in About, which clips it. About covers the
// hero as it rises, so the name changes colour exactly where the two sections meet.
gsap.matchMedia().add({ travel: TRAVEL, simple: `not all and ${TRAVEL}` }, (ctx) => {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const light = [...document.querySelectorAll<HTMLElement>('.hero .w')];
  const dark = [...document.querySelectorAll<HTMLElement>('.about .m1, .about .m2')];
  if (!hero || light.length !== 2 || dark.length !== 2) return;

  if (!ctx.conditions!.travel) { // phones and small screens: the wordmark slides together as it arrives
    dark.forEach((el, i) => gsap.from(el, { xPercent: i ? 14 : -14, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.about .mark', start: 'top 98%', end: 'top 62%', scrub: true } }));
    return;
  }

  type Path = { x0: number; y0: number; f0: number; x1: number; y1: number; f1: number };
  let paths: Path[] = [], h = 1;
  const all = [...light, ...dark];
  const measure = () => {
    all.forEach((el) => { el.style.transform = 'none'; });
    const intro = document.querySelector<HTMLElement>('[data-intro]')!, was = intro.style.transform;
    intro.style.transform = 'none';
    h = hero.offsetHeight;
    const heroBox = hero.getBoundingClientRect(), stage = document.querySelector('[data-stage]')!.getBoundingClientRect();
    paths = light.map((el, i) => {
      const a = el.getBoundingClientRect(), ac = getComputedStyle(el), b = dark[i].getBoundingClientRect();
      return {
        x0: a.left + parseFloat(ac.paddingLeft), y0: a.top - heroBox.top + parseFloat(ac.paddingTop), f0: parseFloat(ac.fontSize),
        x1: b.left, y1: b.top - stage.top, f1: parseFloat(getComputedStyle(dark[i]).fontSize),
      };
    });
    intro.style.transform = was;
    light.forEach((el) => { const c = getComputedStyle(el); el.style.transformOrigin = `${c.paddingLeft} ${c.paddingTop}`; });
    dark.forEach((el) => { el.style.transformOrigin = '0 0'; });
  };
  const label = document.querySelector<HTMLElement>('.about .sec-label')!;
  const clear = document.querySelectorAll<HTMLElement>('.hero .tile-play, .hero .ident, .hero .cue');
  const fly = (p: number) => {
    const s = p * h;
    // whatever sits in the name's path steps aside, and the section label waits until it has landed
    const gone = Math.min(1, Math.max(0, (p - 0.06) / 0.2));
    clear.forEach((el) => { el.style.opacity = gone ? String(1 - gone) : ''; el.style.pointerEvents = gone === 1 ? 'none' : ''; });
    label.style.opacity = p >= 1 ? '' : String(Math.max(0, (p - 0.88) / 0.12));
    paths.forEach((t, i) => {
      const d = p * p * (3 - 2 * p);
      const x = t.x0 + (t.x1 - t.x0) * d, y = t.y0 + (t.y1 - t.y0) * d, f = t.f0 + (t.f1 - t.f0) * d; // where the name is on screen
      light[i].style.transform = p === 0 ? '' : `translate3d(${(x - t.x0).toFixed(1)}px, ${(y - t.y0 + s).toFixed(1)}px, 0) scale(${(f / t.f0).toFixed(4)})`;
      dark[i].style.transform = p >= 1 ? '' : `translate3d(${(x - t.x1).toFixed(1)}px, ${(y - t.y1 - (h - s)).toFixed(1)}px, 0) scale(${(f / t.f1).toFixed(4)})`;
    });
  };
  const st = ScrollTrigger.create({
    trigger: hero, start: 'top top', end: 'bottom top',
    onUpdate: (s) => fly(s.progress), onRefresh: (s) => { measure(); fly(s.progress); },
  });
  measure(); fly(st.progress);
  return () => {
    all.forEach((el) => { el.style.transform = ''; el.style.transformOrigin = ''; });
    [...clear, label].forEach((el) => { el.style.opacity = ''; el.style.pointerEvents = ''; });
  };
});

document.fonts?.ready.then(() => ScrollTrigger.refresh());
