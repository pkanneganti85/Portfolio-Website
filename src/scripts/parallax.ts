// Site-wide layered parallax: the Osmo "parallax layers" technique (GSAP ScrollTrigger, scrubbed, no easing).
// Hero: each [data-layer] sinks by its own share of the hero's height while the page scrolls past it.
// Everywhere else: [data-depth] drifts through its place, [data-depth-img] drifts inside its frame.
// Movement goes through the CSS `translate` property (--py), so it never fights hover, reveal or load-in transforms.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
const PHONE = '(max-width: 760px)';
const TRAVEL = `(min-width: 1000px) and (min-height: 640px), ${PHONE}`; // screens on which the name flies from the hero into 01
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

// ---------- The name: PRABHAV KANNEGANTI leaves the hero, shrinks on the way and lands as a small line in About ----------
// Two copies fly the same path: the light one in the hero, the dark one in About, which clips it. About covers the
// hero as it rises, so the name changes colour exactly where the two sections meet.
// Phones scroll outside the main thread, so a script that moves the name after each scroll event would make it shake.
// There the flight is handed to the browser as a scroll-driven animation wherever that exists (ScrollTimeline).
type Timeline = new (o: { source: Element; axis: 'block' }) => AnimationTimeline;
gsap.matchMedia().add(TRAVEL, () => {
  const phone = window.matchMedia(PHONE).matches;
  const Scroll = phone ? (window as unknown as { ScrollTimeline?: Timeline }).ScrollTimeline : undefined;
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const light = [...document.querySelectorAll<HTMLElement>('.hero .w')];
  const dark = [...document.querySelectorAll<HTMLElement>('.about .m1, .about .m2')];
  if (!hero || light.length !== 2 || dark.length !== 2) return;

  type Path = { x0: number; y0: number; f0: number; x1: number; y1: number; f1: number };
  let paths: Path[] = [], h = 1;
  let runs: Animation[] = [];
  const all = [...light, ...dark];
  const measure = () => {
    runs.forEach((r) => r.cancel()); runs = [];
    all.forEach((el) => { el.style.transform = 'none'; });
    h = hero.offsetHeight;
    const heroBox = hero.getBoundingClientRect(), about = document.querySelector('.about')!.getBoundingClientRect();
    paths = light.map((el, i) => {
      const a = el.getBoundingClientRect(), ac = getComputedStyle(el), b = dark[i].getBoundingClientRect();
      return {
        x0: a.left + parseFloat(ac.paddingLeft), y0: a.top - heroBox.top + parseFloat(ac.paddingTop), f0: parseFloat(ac.fontSize),
        x1: b.left, y1: b.top - about.top, f1: parseFloat(getComputedStyle(dark[i]).fontSize),
      };
    });
    light.forEach((el) => { const c = getComputedStyle(el); el.style.transformOrigin = `${c.paddingLeft} ${c.paddingTop}`; });
    dark.forEach((el) => { el.style.transformOrigin = '0 0'; });
  };
  const label = document.querySelector<HTMLElement>('.about .sec-label')!;
  const clear = document.querySelectorAll<HTMLElement>(phone ? '.hero .tile, .hero .cap-m, .hero .ident > *' : '.hero .tile-play, .hero .ident, .hero .cue');
  // where copy i has to be when the flight is at p
  const pose = (i: number, p: number) => {
    const t = paths[i], s = p * h, d = p * p * (3 - 2 * p);
    const x = t.x0 + (t.x1 - t.x0) * d, y = t.y0 + (t.y1 - t.y0) * d, f = t.f0 + (t.f1 - t.f0) * d; // on screen
    return [
      `translate3d(${(x - t.x0).toFixed(2)}px, ${(y - t.y0 + s).toFixed(2)}px, 0) scale(${(f / t.f0).toFixed(4)})`,
      `translate3d(${(x - t.x1).toFixed(2)}px, ${(y - t.y1 - (h - s)).toFixed(2)}px, 0) scale(${(f / t.f1).toFixed(4)})`,
    ];
  };
  const handOver = () => {
    if (!Scroll) return;
    const page = document.documentElement, max = page.scrollHeight - page.clientHeight, STEPS = 40;
    const timeline = new Scroll({ source: page, axis: 'block' });
    // an exact distance where the browser takes one: a phone's address bar changes the page's scroll length on the way
    const exact = 'rangeEnd' in Animation.prototype, share = exact ? 1 : h / max;
    const range = exact ? { rangeStart: '0px', rangeEnd: `${h}px` } : {};
    [light, dark].forEach((set, k) => set.forEach((el, i) => {
      const frames: Keyframe[] = Array.from({ length: STEPS + 1 }, (_, n) => ({ offset: (n / STEPS) * share, transform: pose(i, n / STEPS)[k] }));
      if (!exact) frames.push({ offset: 1, transform: frames[STEPS].transform });
      runs.push(el.animate(frames, { fill: 'both', timeline, ...range } as KeyframeAnimationOptions));
    }));
  };
  // phones: the words under the name stay readable until the name reaches them, then each one steps aside
  const stepAside = (p: number) => {
    const d = p * p * (3 - 2 * p);
    const floor = Math.max(...paths.map((t) => t.y0 + (t.y1 - t.y0) * d + 0.8 * (t.f0 + (t.f1 - t.f0) * d))); // the lower edge of the name on screen
    const boxes = [...clear].map((el) => el.getBoundingClientRect().top);
    clear.forEach((el, i) => {
      const o = p === 0 ? 1 : el.matches('.tile') ? 1 - Math.min(1, Math.max(0, (p - 0.04) / 0.14)) : Math.min(1, Math.max(0, (boxes[i] - floor - 2) / 22));
      el.style.opacity = o === 1 ? '' : o.toFixed(3); el.style.pointerEvents = o < 0.3 ? 'none' : '';
    });
  };
  const fly = (p: number) => {
    // whatever sits in the name's path steps aside, and the section label waits until it has landed
    const gone = Math.min(1, Math.max(0, (p - 0.06) / 0.2));
    if (phone) stepAside(p);
    else clear.forEach((el) => { el.style.opacity = gone ? String(1 - gone) : ''; el.style.pointerEvents = gone === 1 ? 'none' : ''; });
    label.style.opacity = p >= 1 ? '' : String(Math.max(0, (p - 0.88) / 0.12));
    paths.forEach((_, i) => {
      dark[i].style.visibility = p === 0 ? 'hidden' : '';
      if (runs.length) return; // the browser is moving them
      const [a, b] = pose(i, p);
      light[i].style.transform = p === 0 ? '' : a;
      dark[i].style.transform = p >= 1 ? '' : b;
    });
  };
  const st = ScrollTrigger.create({
    trigger: hero, start: 'top top', end: 'bottom top',
    onUpdate: (s) => fly(s.progress), onRefresh: (s) => { measure(); handOver(); fly(s.progress); },
  });
  measure(); handOver(); fly(st.progress);
  return () => {
    runs.forEach((r) => r.cancel());
    all.forEach((el) => { el.style.transform = ''; el.style.transformOrigin = ''; el.style.visibility = ''; });
    [...clear, label].forEach((el) => { el.style.opacity = ''; el.style.pointerEvents = ''; });
  };
});

document.fonts?.ready.then(() => ScrollTrigger.refresh());
