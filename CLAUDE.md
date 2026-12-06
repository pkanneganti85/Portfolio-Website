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
- Look at the screenshots in `references/` before designing. Match their level of craft, not their exact layout.
- Starting idea, which Prabhav can override: lightning blue + storm-grey clouds, atmospheric, depth/3D, a stylized Greek feel. Over-the-top visuals are welcome; this is a personal site.
- Avoid generic AI-site defaults: purple gradients, Inter-on-white hero + three feature cards, emoji icons, buzzword slogans.

## Non-negotiables for a recruiter-facing site
- Within ~10 seconds, a visitor knows who he is (AI @ Purdue, ML data/eval/backend), what he's done, and how to contact him.
- The experience section must be readable instantly; flashy effects go in the hero, background and transitions.
- Smooth on a mid-range phone. Respect `prefers-reduced-motion`. Lazy-load heavy assets (3D, video).
- Lighthouse performance 80+ on mobile; total page weight ideally under ~3 MB.
- Keep the old-URL fallback (`404.html`) or an equivalent.

## Deploying
- Plain HTML/CSS/JS: GitHub Pages serves the repo root as is, so nothing extra is needed.
- With a build step (Vite, React, Three.js via npm, etc.): add `.github/workflows/deploy.yml` that builds and deploys with `actions/deploy-pages`. Put `CNAME` in `public/` so it lands in the build output. Prabhav then switches Settings → Pages → Source to "GitHub Actions" at merge time.
- Preview locally (`npx vite` or `python3 -m http.server`) and check desktop plus a 390px-wide phone view before calling anything done.
