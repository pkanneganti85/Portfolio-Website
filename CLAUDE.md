# Portfolio redesign: instructions for Claude

This repo is Prabhav Kanneganti's portfolio, live at https://prabhavkanneganti.com via GitHub Pages from `main`.
We are building a new, visually ambitious version on the `redesign` branch.

## Hard rules
- Work only on the `redesign` branch. Never commit to or push `main`; merging is Prabhav's call.
- Content comes only from `content/CONTENT.md`. Never invent facts, metrics, testimonials or projects. If something is missing, ask.
- Ignore the current design (`index.html`, `styles.css`). It is a placeholder and only its content matters.
- Keep the `CNAME` file (contains `prabhavkanneganti.com`) at the root of whatever gets deployed, or the domain breaks.
- Never publish the phone number.

## Design direction
- Dropped directions: storm / Greek, ember / particle orb, and (Dec 29 2026) the repeated ghost word + "white + GOLD CAPS" heading in every section, and Cormorant for body text.
- Current direction (round 2, Dec 30 2026): a black site whose sections are separate colour worlds, taken from Prabhav's own photos. Hero, 02 Experience, 05 and 06 stay black with off-white #EDEAE4 and solid antique gold #C6A15B (never a gradient). 01 is sand #D8CBB3 with olive and stone panels. 03 is paper and ink. 04 is running-track clay #98412C with chalk text. No blue or pink section colours. No site-wide cursor effects, no marquee.
- What ties the worlds together: the "01 · About" label (`SectionLabel.astro`), two typefaces, one spacing scale, the ink-brush edge between sections (`dryEdge` in `src/lib/ink.ts`), and the track motif (nav logo, 04 badge, ribbon, the bend under 04).
- Hero: professional headshot (`me.jpg`). On wide screens the name flies from the hero and lands as the About wordmark (`src/scripts/parallax.ts`: two copies on one path, so it changes colour at the seam).
- 01: pinned; scroll slides and widens two photo panels (`panels.ts`). 04: pinned three-slide deck driven by scroll, plus arrows and swipe (`deck.ts`), with a lazy-loaded Three.js ribbon (`ribbon.ts`). Phones and reduced motion get unpinned versions.
- Parallax is GSAP ScrollTrigger everywhere: `data-layer` in the hero, `data-depth` on blocks, `data-depth-img` on photos inside a figure. It moves the CSS `translate` property only.
- All photos are in full colour (no greyscale treatment).
- 03 colours: paper #EFEBE0, ink #121212, muted #5C574E, body #3A362F, gold #8A6D2F (large type and graphics only: it is 4.1:1 on paper, too low for small text).
- Type: Cormorant Garamond for 28px and up plus the nav; Instrument Sans (`public/fonts/`) for body, dates, tags and labels. Body #CFCAC0 on black.
- Spacing: section padding `--section-pad`; gaps from 8/16/24/40/64/96px.
- The critic-score chart is drawn from `src/data/critic-tiers.json` (`scripts/critic-tiers.py`) and must keep matching Fig. 2 of the report.
- See `references/NOTES.md` and the tokens in `src/styles/global.css`.
- Avoid generic AI-site defaults: purple gradients, Inter-on-white hero + three feature cards, emoji icons, buzzword slogans.

## Non-negotiables for a recruiter-facing site
- Within ~10 seconds, a visitor knows who he is (AI @ Purdue, ML data/eval/backend), what he's done, and how to contact him.
- The experience section must be readable instantly; flashy effects go in the hero, background and transitions.
- Smooth on a mid-range phone. Respect `prefers-reduced-motion`. Lazy-load heavy assets (3D, video).
- Lighthouse performance 80+ on mobile; total page weight ideally under ~3 MB.
- Keep the old-URL fallback (`404.html`) or an equivalent.

## Deploying
- The site is Astro (build step): `.github/workflows/deploy.yml` that builds and deploys with `actions/deploy-pages`. Put `CNAME` in `public/` so it lands in the build output. Prabhav then switches Settings → Pages → Source to "GitHub Actions" at merge time.
- Preview locally (`npx vite` or `python3 -m http.server`) and check desktop plus a 390px-wide phone view before calling anything done.
