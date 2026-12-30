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
- Current direction: black, off-white #EDEAE4 and greys with one solid antique gold #C6A15B (never a gradient), plus one paper section. Goth-Styling-like hero (PRABHAV / KANNEGANTI over the full-colour beach photo), sticky hero → About handoff, gold laser + Kanye quote footer. No site-wide cursor effects, no marquee.
- Every section opens differently and has one signature moment; the only shared part is the small "01 · About" label (`SectionLabel.astro`). About: one very large sentence. Experience: gold years that tick with the timeline (the only "white + GOLD CAPS" heading). Projects: paper and ink. Outside class: six track lanes. Toolkit: skills inside the ash-flow. Contact: the email address as giant type.
- Projects is the paper-and-ink world of the film: paper #EFEBE0, ink #121212, muted #5C574E, body #3A362F, gold #8A6D2F (large type and graphics only: it is 4.1:1 on paper, too low for small text). Brush marks come from `src/lib/ink.ts`, shared with the film.
- Type: Cormorant Garamond for 28px and up plus the nav; Instrument Sans (`public/fonts/`) for body, dates, tags and labels. Body #CFCAC0 on black.
- Spacing: section padding `--section-pad`; gaps from 8/16/24/40/64/96px. Photos outside the hero use `.photo-tone` (greyscale → colour).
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
