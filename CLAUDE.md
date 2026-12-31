# Portfolio redesign: instructions for Claude

This repo is Prabhav Kanneganti's portfolio, live at https://prabhavkanneganti.com via GitHub Pages from `main`.
The redesign is live; changes go to a branch and reach `main` through a pull request.

## Hard rules
- Never commit to or push `main`; merging is Prabhav's call. Current work branch: `polish`.
- Content comes only from `content/CONTENT.md`. Never invent facts, metrics, testimonials or projects. If something is missing, ask.
- Ignore the current design (`index.html`, `styles.css`). It is a placeholder and only its content matters.
- Keep the `CNAME` file (contains `prabhavkanneganti.com`) at the root of whatever gets deployed, or the domain breaks.
- Never publish the phone number.

## This branch: `one-line` (prototype, Dec 31 2026)
Prabhav chose "Try B: one line" after a full review. It replaces the design below ON THIS BRANCH ONLY; `main` and `redesign` keep the current one, and work here goes to `one-line`, never to `main`.
- One idea: a single gold line from the name to the email, drawn by scrolling (`src/scripts/line.ts`). It rounds the hero, tops the work list, keeps level with the open row, becomes the median line of the sales chart, and ends under the email.
- Strict system in `src/styles/line.css`: five text sizes (one fitted to the page width), a 12-column grid used as 4 / 5 / 3, black + ivory + apricot, gold for the line only, one link style (`.lk`). Do not add sizes, colours or other motifs.
- Components in `src/components/line/`. Hero, Work and Chart are the prototype. `Rest.astro` (about, running, tools, contact) is a rough placeholder; the contact form and the quote are not in it yet.

## Design direction
- Clean-up, Dec 31 2026 (branch `polish`): same site and section identities, one system underneath. Prabhav asked for it because Projects sat too far down and "the sections don't fully feel like one site". The "one line" prototype (branch `one-line`) felt "like a gimmick" to him and is on hold; a second, more minimal version comes after this one is final.
- **Six sizes only** (tokens in `src/styles/global.css`): label 13px, body `--step-0`, item title `--step-title`, heading `--step-h2`, and two fitted display sizes (hero name / email, and 04's slide titles). Capital labels all use `--track`.
- **One grid**: `.grid`, 12 columns; things start on column 1, 5 or 9 in every section (dates in 02 hang on the right margin). Section padding is `--section-pad`.
- **One of each**: link `.lk`, bullet `.dash`, item title `.title`, label `.label`.
- **Colours**: black, `--ivory` (01, 03, 05), `--apricot` (02, the left panel of 01, the picture mounts in 03), `--green` (04). `--gold` on dark, `--gold-ink` on light, `--ink` / `--ink-body` / `--ink-muted` for text on light. Do not add more. Sections 06 and the footer stay black and gold.
- Rejected by Prabhav: storm / Greek, ember orb, khaki sand ("tanned"), deeper apricot, navy, charcoal, cognac, graphite, olive, espresso, oxblood, orange clay, pink, blue, a ribbon in 04, smoke in 05, marquee, site-wide cursor effects.
- The name flies from the hero and shrinks to a small line above the 01 heading (Prabhav's pick, Dec 31 2026; `parallax.ts`, two copies on one path so it changes colour at the seam). Phones have it too (Prabhav's ask, Dec 31 2026), run by the browser as a ScrollTimeline animation where that exists; the hero text fades just before the name reaches it. Reduced motion shows the small name in place.
- Only 02 pins. 01 is a statement plus two photo panels; the left one is apricot so it runs straight into 02, which Prabhav loves; the panels stay side by side on phones for the same reason. 04 is a three-slide deck picked by name, arrows, swipe or the left and right arrow keys (`deck.ts`), with the ginkgo branch (`ginkgo.ts`) and the badge runner.
- 02 is an index of roles modelled on Prabhav's `02inspo` video: one dark bar snaps (no glide) from role to role as you scroll, point, click or tab (`roles.ts`). On phones every role stays open and the bar follows the one being read.
- 03: text on column 1, picture from column 5, for every project. Chart and screenshots share one apricot mount with an inked edge; screenshots are toned to ink and show their own colours on hover, or once scrolled into view on touch screens. Photos stay in full colour. The chart is drawn from `src/data/critic-tiers.json` (`scripts/critic-tiers.py`) and must keep matching Fig. 2 of the report.
- 05: picking a tool shows where it was used (`usedIn` in `src/data/content.ts`, only uses recorded in CONTENT.md).
- Joins: the "01 · About" label (`SectionLabel.astro`), the ink-brush edge (`dryEdge` in `src/lib/ink.ts`), and one drawn line (`handoffs.ts`): the beach horizon into the rule on top of 02. The ink stroke from 03 into 04 was removed (Dec 31 2026) because it crowded that join. No more gold lines.
- Hero: headshot (`me.jpg`), who he is, "Open to Summer 2027 internships" and a résumé button, on phones too. Who he is takes `--step-title` where there is room and body size beside the surname on small laptops, never 13px; tile labels are `--text`. Projects order: video game sales, Unbiased LLMs, Planet Protector; each has a "My part" line. The link preview `public/og.png` is a screenshot of `scripts/og.html`.
- Parallax is GSAP ScrollTrigger (`parallax.ts`): `data-layer` in the hero, `data-depth` on blocks, `data-depth-img` on photos inside a figure. It moves the CSS `translate` property only.
- Type: Cormorant Garamond for titles, headings and the nav; Instrument Sans for everything read at text size.
- See `references/NOTES.md`. Avoid generic AI-site defaults: purple gradients, Inter-on-white hero + three feature cards, emoji icons, buzzword slogans.

## Non-negotiables for a recruiter-facing site
- Within ~10 seconds, a visitor knows who he is (AI @ Purdue, ML data/eval/backend), what he's done, and how to contact him.
- The experience section must be readable instantly; flashy effects go in the hero, background and transitions.
- Smooth on a mid-range phone. Respect `prefers-reduced-motion`. Lazy-load heavy assets (3D, video).
- Lighthouse performance 80+ on mobile; total page weight ideally under ~3 MB.
- Keep the old-URL fallback (`404.html`) or an equivalent.

## Deploying
- The site is Astro (build step): `.github/workflows/deploy.yml` that builds and deploys with `actions/deploy-pages`. Put `CNAME` in `public/` so it lands in the build output. Prabhav then switches Settings → Pages → Source to "GitHub Actions" at merge time.
- Preview locally (`npx vite` or `python3 -m http.server`) and check desktop plus a 390px-wide phone view before calling anything done.
