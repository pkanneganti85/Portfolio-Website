# Portfolio redesign: instructions for Claude

This repo is Prabhav Kanneganti's portfolio, live at https://prabhavkanneganti.com via GitHub Pages from `main`.
We are building a new, visually ambitious version on the `redesign` branch.

## Hard rules
- Work only on the `redesign` branch. Never commit to or push `main`; merging is Prabhav's call.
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
- Dropped directions: storm / Greek, ember / particle orb, and (Dec 29 2026) the repeated ghost word + "white + GOLD CAPS" heading in every section, and Cormorant for body text.
- Current direction (round 3, Dec 30 2026): a black site whose sections are separate colour worlds. Hero and 06 stay black with off-white #EDEAE4 and solid antique gold #C6A15B (never a gradient). 01 is warm ivory #F1E9DD with an apricot "AI at Purdue" panel; its right panel is ivory too (picked by Prabhav, Dec 30 2026). 02 is apricot (`--apricot` #E4BFA2, liked by Prabhav) with near-black #241A16 text and bar; the left panel of 01 shares it so it runs straight down into 02, which Prabhav loves. Rejected: khaki sand in 01 ("tanned") and a deeper apricot right panel; navy, charcoal, cognac in 02. 03 is paper and ink. 04 is bottle green #13241B with cream #EFE8DA and ginkgo gold #C9A94E. 05 is light linen #E8D8C3 with dark brown #241A16 and rust #7A3A20 (picked by Prabhav, Dec 30 2026, over the old graphite; 04 stays green so it is the one dark section between the light ones): an index where picking a tool shows where it was used (`usedIn` in `src/data/content.ts`, only uses recorded in CONTENT.md; the rest are plain text). Rejected by Prabhav: olive, espresso brown and oxblood in 01, the orange track clay and the Three.js ribbon in 04, the ash smoke video in 05. No pink section colours; no blue (navy was tried in 02 and rejected). No site-wide cursor effects, no marquee.
- What ties the worlds together: the "01 · About" label (`SectionLabel.astro`), two typefaces, one spacing scale, the ink-brush edge between sections (`dryEdge` in `src/lib/ink.ts`), the track motif (nav logo, 04 badge, the bend under 04), and three handoffs approved by Prabhav: the name from the hero into 01, the beach horizon into the gold rule on top of the 02 list, and the last ink stroke of 03, which turns gold as it enters 04 and fades out by the badge (`src/scripts/handoffs.ts`). No more gold lines. The other joins stay clean cuts.
- Hero: professional headshot (`me.jpg`), who he is, "Open to Summer 2027 internships" and a résumé button, on phones too. Projects order: video game sales, Unbiased LLMs, Planet Protector; each card has a "My part" line. The link preview `public/og.png` is a screenshot of `scripts/og.html`. On wide screens the name flies from the hero and lands as the About wordmark (`src/scripts/parallax.ts`: two copies on one path, so it changes colour at the seam).
- 02 is an index of roles modelled on Prabhav's `02inspo` video: one full-width bar snaps (no glide) from role to role as you scroll (or point, click, tab), the role inside opens and the big dates ride along on the right (`src/scripts/roles.ts`). Pinned from 1000x660 up; on phones every role stays open and the bar follows the one being read. No background animation here: Prabhav asked for the window light to go and rejected navy.
- 01: pinned; scroll slides and widens two photo panels (`panels.ts`). 04: pinned three-slide deck driven by scroll, plus arrows and swipe (`deck.ts`), with a ginkgo branch in the upper-right corner (`ginkgo.ts`, 2D canvas; leaves rendered by `scripts/ginkgo-leaves.py`) and a badge runner who laps in step with the turning text. All three photos share one frame size. Phones and reduced motion get unpinned versions.
- Parallax is GSAP ScrollTrigger everywhere: `data-layer` in the hero, `data-depth` on blocks, `data-depth-img` on photos inside a figure. It moves the CSS `translate` property only.
- The nav logo's runner laps with scroll and closes the loop as the footer comes into view. The footer itself stays as it is.
- All photos are in full colour (no greyscale treatment).
- 03 colours: paper #EFEBE0, ink #121212, muted #5C574E, body #3A362F, gold #8A6D2F (large type and graphics only: it is 4.1:1 on paper, too low for small text).
- Type: Cormorant Garamond for 28px and up plus the nav; Instrument Sans (`public/fonts/`) for body, dates, tags and labels. Body #CFCAC0 on black.
- Section headings in 02, 03 and 05 share `--step-h2` and have no gold words. Labels are 13px (`--step-label`). The menu follows page order: About, Experience, Projects.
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
