# prabhavkanneganti.com

Personal portfolio of Prabhav Kanneganti, Artificial Intelligence at Purdue University (Class of 2029).

Built with [Astro](https://astro.build) + TypeScript, a small custom WebGL particle hero, and [Lenis](https://lenis.darkroom.engineering) smooth scrolling. It builds to a fully static site.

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
- `src/scripts/particles.ts`: the WebGL hero (device-aware particle count, DPR cap, pauses off-screen)
- `src/scripts/interactions.ts`: scroll reveals, smooth scroll, custom cursor, magnetic buttons, card tilt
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

- `prefers-reduced-motion`: no smooth scroll, reveals, marquee or cursor effects; the hero shows a still frame.
- Touch devices get no custom cursor or tilt; GPU-less devices (software WebGL) keep a static gradient instead of particles.
- Without JavaScript all content is visible.
