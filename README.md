# prabhavkanneganti.com

Personal portfolio of Prabhav Kanneganti, Artificial Intelligence at Purdue University (Class of 2029).

Built with [Astro](https://astro.build) + TypeScript and [Lenis](https://lenis.darkroom.engineering) smooth scrolling, plus a small canvas engine for the hand-drawn ink film. It builds to a fully static site.

## Run locally

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # type-checks, then builds to dist/
npm run preview    # serves dist/
```

## Where things live

- `content/CONTENT.md`: the source of truth for every fact on the site
- `src/data/content.ts`: that content as typed data the pages render
- `src/components/`: one component per section (Hero, About, Experience, Projects, Beyond, Skills, Contact)
- `src/scripts/film/`: the "A day in college, in ink" film behind the hero's play tile: `scenes.ts` (the nine panels), `audio.ts` (original Web Audio beat at 104 BPM, brush scratches, key clicks), `player.ts` (dialog, X / mute / replay). Loaded only when the play button is pressed.
- `src/lib/ink.ts`: the brush engine, shared by the film and the paper-and-ink Projects section
- `src/scripts/interactions.ts`: scroll reveals, smooth scroll and the Experience timeline
- `src/scripts/parallax.ts`: site-wide parallax (GSAP ScrollTrigger) and the name that travels from the hero into About
- `src/scripts/panels.ts`, `deck.ts`, `ginkgo.ts`: the About panels, the Outside class slides and their ginkgo branch (leaf pictures: `scripts/ginkgo-leaves.py`)
- `src/scripts/handoffs.ts`: the drawn lines that lead from 01 into 02 and from 03 into 04
- `src/components/TierChart.astro`: the critic-score chart, from `src/data/critic-tiers.json` (regenerate with `scripts/critic-tiers.py`)
- `src/styles/global.css`: design tokens and shared styles
- `src/assets/img/`: photos (Astro converts them to AVIF/WebP at build time)
- `public/`: `CNAME`, favicon, `og.png` (regenerate with `node scripts/make-og.mjs`)
- `references/`: design inspiration, with notes in `references/NOTES.md`

## Contact form (needs one key)

The form posts to [Web3Forms](https://web3forms.com) (free, works on static hosting).
Until a key is set, submitting opens the visitor's email app with the message pre-filled (mailto fallback).

1. Go to https://web3forms.com, enter `pkannega@purdue.edu`, and copy the access key they email you.
2. Paste it into `src/config.ts` in place of `YOUR_WEB3FORMS_ACCESS_KEY`.

## Deploying

`.github/workflows/deploy.yml` builds and deploys `dist/` to GitHub Pages on every push to `main`.
At merge time, switch **Settings → Pages → Source** to **GitHub Actions**. `public/CNAME` keeps the custom domain.
Old page URLs land on the 404 page, which sends visitors to the homepage.

## Accessibility and motion

- `prefers-reduced-motion`: no smooth scroll, reveals, parallax or pinned sections; the ink film shows each panel fully drawn instead of painting it stroke by stroke.
- Touch devices use native scrolling; phones get a stacked hero, half-strength parallax and no pinned sections.
- Without JavaScript all content is visible.
