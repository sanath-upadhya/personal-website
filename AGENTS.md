# Instructions for AI coding agents

These rules apply to every AI coding tool working in this repository (Codex, Claude Code, Grok and
others). The site, sanathupadhya.com, is live, and merging to `main` deploys it within about a
minute. Read `README.md` (how each part works), `DESIGN_GUIDELINES.md` (the existing design
system) and `visual-baseline/README.md` (how to compare screenshots) before you change anything.

## What this repo is

- Static site in `public/`: plain HTML, CSS and JavaScript. No framework, no build step, no npm.
  Only `public/` is served. `contact-sender/` is a small Java service; `design/` holds build and
  check scripts.
- Served by Caddy from the separate `server-edge` repo, which also sets the content policy
  (`default-src 'self'`, `connect-src 'self'`, no outside scripts, fonts, images or frames).

## Scope

- Implement only the feature you were assigned. No drive-by fixes, refactors, renames,
  reformatting or "improvements" to other pages, even if they look wrong. Mention them in the PR instead.
- Do not redesign existing pages or change their look, copy, layout or behaviour unless the task says so.

## Preserve the look and feel

- Reuse the existing tokens (`--sea`, `--deep`, `--sky`, `--pink`, `--ink`, `--soft`, `--line`),
  the Hanken Grotesk font, and existing components (`.wrap`, `.row` + `.lab`, `.btn.solid`,
  `.btn.ghost`, `.pill`, `.app`, `.mapcard`, `.chips`, `.sec`, `.parts`, `<dialog>` patterns).
  See `DESIGN_GUIDELINES.md` for values and source files.
- Do not add a CSS framework, component library, icon font, web font or JS framework.
- Avoid global CSS changes. Put new styles in a new file for the feature, or in the page that needs
  them, with a class and keyframe prefix of your own. Don't edit `:root`, `body`, `h1–h3`, `.btn`,
  `.row` or other shared rules in `public/index.html` or `public/projects/project.css`.
- Keep desktop and phone behaviour as it is: check 1440 × 900 and 390 × 844 at least, plus the
  breakpoints you touch (900, 760, 640px).
- Respect `prefers-reduced-motion`, keep visible focus rings, keep keyboard access, and don't
  cause layout shift. Lighthouse is 100 on phone and desktop; don't make it worse.
- The footer is copied into every page and checked by `design/check-footers.py`. Don't change it
  unless asked; if asked, change `public/index.html` and paste the same `<footer>` everywhere.
- **Every new page goes in the footer.** When you add a page, add a link to it in the footer's
  line of site links (the `<small>`) in `public/index.html`, paste that footer into every page,
  and paste the same `<small>` line into the `/status/` footer, which keeps its own buttons but
  lists the same site links. `design/check-footers.py` fails if the status page's line differs.
  The one exception is the private App controls page (`/controls/`), which stays out of the
  footer's links, the sitemap, the jump menu and the terminal; it still has the shared footer.
- **Headers are the same on every page except `/status/`.** Every page uses the same
  `<header class="top">`: the name linking home, then Apps, Work, Experience, About, Contact
  (copy it from `public/about/index.html`). Only `aria-current="page"` changes, on the link to the
  page you're on. The home page links to its own sections (`#apps`) but shows the same links.
  Don't add page-specific links to the header; put them in the page or the footer instead.
  `/status/` keeps the header it has. `design/check-footers.py` checks this too.

## Don't break anything

- Don't break existing features (terminal, Cmd+K menu, hidden extras, calendar, contact form,
  status checks, games, scroll stories). New pages must load the shared scripts the way other
  pages do (see `DESIGN_GUIDELINES.md`, "Page structure").
- Don't weaken tests, CI checks (`.github/workflows/`) or security (content policy, headers,
  rate limits, the contact sender's spam checks). Don't edit workflows or `server-edge` unless the
  task is about them.
- Don't add requests to other sites. Everything loads from this site.

## Honesty and privacy

- Clearly label simulated demonstrations as simulations. Never present made-up numbers, traces,
  uptime, load or benchmark results as real. Real metrics must come from a real source, and say which.
- Don't expose secrets, tokens, private endpoints, ports, IP addresses, internal hostnames or
  server settings (the server map deliberately names none). Don't add a phone number or email
  address to web pages.
- Don't add visitor tracking or analytics.

## Before you submit

1. Run the checks that apply:
   - `python3 design/check-footers.py`
   - `node design/check-calendar.mjs`
   - the link check from README.md ("Link check") if you added or changed links
   - `mvn -B verify` in `contact-sender/` if you touched it
2. Open the pages you changed in a browser (serve `public/`, e.g. `python3 -m http.server -d public`)
   at desktop and phone sizes, with and without reduced motion.
3. Compare against `visual-baseline/` as its README describes. Pages you didn't mean to change
   should look the same.
4. Include before/after screenshots (desktop and phone) in the PR for any UI change.
5. Update `README.md` (and `DESIGN_GUIDELINES.md` if you added a reusable pattern) in the same PR.

## Pull Request Requirements

Every pull request must follow the repository's `.github/PULL_REQUEST_TEMPLATE.md`.

Before creating a pull request, the coding agent must:

1. Read and follow `AGENTS.md`.
2. Read and follow `DESIGN_GUIDELINES.md`.
3. Complete the PR Compliance Checklist in the pull request description.
4. Describe the implementation and any relevant design or architectural decisions.
5. Document the tests performed and their results.
6. Include desktop and mobile screenshots for UI changes.

### Important Rules

- Do not mark checklist items as complete unless they have actually been verified.
- If a checklist item is not applicable, explicitly state why.
- Do not introduce unauthorized redesigns or visual changes.
- Do not modify unrelated files or perform unrelated refactoring.
- Preserve existing functionality unless the task explicitly requires changing it.
- Do not merge pull requests automatically. The repository owner is responsible for reviewing and merging them.

## Merging and deploying

Never merge, deploy, push to `main` or run anything on the server without explicit approval from
the owner. Open a pull request on its own branch and stop there.
