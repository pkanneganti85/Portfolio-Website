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
- The storm / Greek direction (dropped Dec 2026) and the ember / particle-orb direction (dropped Dec 28 2026) are both gone. Current direction: black, off-white #EDEAE4 and greys with one solid antique gold #C6A15B (never a gradient), Cormorant Garamond (the nav font) everywhere: hero, headings, body and labels, gold tracked caps for accent words (no gold italics). Goth-Styling-like hero (PRABHAV / KANNEGANTI overlapping the beach photo, play tile that opens the two-colour ink film, AI/ML art tile), sticky hero → About scroll handoff, editorial section heads (ghost word + gold number), site-wide parallax (translate-only, half on phones, off for reduced motion). Gold laser video + Kanye quote in the footer, silver ash-flow loop behind Toolkit, hero load-in, gold Experience timeline, greyscale→colour project covers, résumé PDF (phone removed) in nav + Contact. No custom cursor, no marquee. See `references/NOTES.md` and the tokens in `src/styles/global.css`.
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
