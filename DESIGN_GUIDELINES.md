# Design guidelines for sanathupadhya.com

This describes the design system the site **already uses**, as found in the source on `main`
(commit `6146fa2`, Dec 25 2026) and checked against the live site the same day. It is a record,
not a redesign: when this file and the code disagree, the code wins, and this file should be
corrected. Where something could not be established, it says so.

Screenshots of every page and the main interactive states are in [`visual-baseline/`](visual-baseline/README.md).

## 1. How the site is built

- **No framework, no build step, no CSS framework, no npm dependencies.** Plain HTML, CSS and
  JavaScript in `public/`, served as static files by Caddy (`caddy/sites/personal-site.caddy`
  in the `server-edge` repo). Only `public/` is served; files at the repo root (this one,
  `AGENTS.md`, `visual-baseline/`, `design/`, `contact-sender/`) are not public.
- **One font:** Hanken Grotesk, self-hosted (`public/fonts/hanken-grotesk-latin.woff2`, variable
  weight 100 to 900, Latin subset), preloaded, with a metric-matched local fallback
  (`"Hanken Grotesk Fallback"`, Arial/Liberation Sans/Helvetica/Roboto with `size-adjust:98.8%`)
  so text doesn't jump when the font arrives.
- **Content policy** (set by Caddy, not in this repo):
  `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self'; ...; frame-ancestors 'none'`.
  Nothing may load from another site: no CDNs, web fonts, analytics, embeds or third-party images.
- **Dark only.** `color-scheme:dark`; there is no light mode (the owner doesn't want one).
- The one server-side program is the contact form sender in `contact-sender/` (Java 21).

### Page structure

| Page | File | Styles it loads |
|---|---|---|
| Home `/` | `public/index.html` | its own inline `<style>` + `/footer.css` |
| Experience | `public/experience/index.html` | `/projects/project.css`, `experience.css`, `/footer.css` |
| About | `public/about/index.html` | `project.css`, `about.css`, `trek.css` (+ `guess.css` on demand), `/footer.css` |
| Resume (web) | `public/resume/index.html` | `project.css`, `resume.css`, `/footer.css` |
| Just the highlights | `public/highlights/index.html` | `project.css`, `highlights.css`, `/footer.css` |
| Built with AI | `public/built-with-ai/index.html` | `project.css`, `built.css`, `/footer.css` |
| Server map | `public/server-map/index.html` | `project.css`, `how.css`, `/footer.css` |
| Status | `public/status/index.html` | `project.css`, `drill.css`, `status.css`, `history.css` (own footer, no `/footer.css`) |
| Accessibility | `public/accessibility/index.html` | `project.css`, `/footer.css` |
| App controls (private, not in the footer) | `public/controls/index.html` | `project.css`, `/footer.css`, `controls.css` |
| Project write-ups | `public/projects/{texas-holdem-poker,churn-of-ages,ai-agents}/index.html` | `project.css`, `/footer.css` |
| Contact (no-JS form) | `public/contact/index.html` (+ `sent/`, `not-sent/`) | `project.css`, `contact.css`, `/footer.css` |
| Credits (hidden extra) | `public/credits/index.html` | `project.css`, `/footer.css`, `/extras/extras.css` |
| Not found | `public/404.html` | `project.css`, `/footer.css`, `/extras/raid.css` |
| Old address | `public/how-its-built/index.html` | redirect to `/server-map/` only |

Every page except `/how-its-built/` loads these shared scripts with `defer` before `</body>`:
`/cmdk.js` (jump menu), `/terminal.js` (terminal mode), `/contact/box.js` (contact box; not on
`/status/`), `/extras/extras.js` (hidden extras, sound, calendar; not on `/highlights/`).

### Navigation

- **Header** `header.top`: sticky at the top (`z-index:5`), `--sea` background, 1px `--line`
  bottom border, min-height 64px. Left: the name as `.mark` (600, 18px). Right: `<nav>` links
  (16px, `--soft`, padding 10px 12px, radius 8px; hover: `--ink` text on `--line`).
- **Every page shows the same nav:** Apps, Work, Experience, About, Contact. The home nav
  (`aria-label="Sections"`) links to its own sections; inner pages use `aria-label="Site"`
  with `/#apps`, `/#work`, `/experience/`, `/about/` and `#contact`, and mark the current page
  with `aria-current="page"` (shown in `--ink`). No page-specific header links. `/status/` is
  the one exception and keeps its own header. `design/check-footers.py` checks this.
- **Phones (≤640px):** the header stops being sticky and the nav wraps under the name
  (`header.top{position:static}`), so it scrolls away instead of covering the page.
- **Footer:** see section 6. **Jump menu** and **terminal** buttons sit fixed in the bottom-right
  corner (section 7).

## 2. Colour palette

The tokens are defined identically in `public/index.html` (inline `<style>`) and
`public/projects/project.css`:

```css
:root{color-scheme:dark;--sea:#0a2540;--deep:#071a2e;--sky:#8fd3ff;--pink:#ff5c8a;--ink:#ffffff;--soft:#b9cde0;--line:#1f4366}
```

| Token | Hex | Used for |
|---|---|---|
| `--sea` | `#0a2540` | page background, header, cards on the sky field, dialogs |
| `--deep` | `#071a2e` | darker sections (`.deep`, "Lately on GitHub"), chips, art frames, text on pink |
| `--sky` | `#8fd3ff` | section labels, links on dark, ghost buttons, the light "Apps" band (`.sky`) |
| `--pink` | `#ff5c8a` | the accent: solid buttons, Live pill, focus rings, big numbers, footer background |
| `--ink` | `#ffffff` | main text on dark |
| `--soft` | `#b9cde0` | secondary text (ledes, descriptions, nav links) |
| `--line` | `#1f4366` | 1px dividers, borders, nav hover, chip borders |

Other fixed colours that appear in the source (use them only for the same purpose):

| Hex | Where |
|---|---|
| `#ff7aa0` | hover of solid pink buttons (`.btn.solid:hover`, `.cb-send:hover`) |
| `#ffe3eb` | hover of the white "Send me a message" button |
| `#ff8fae` | form error text in the contact box |
| `#ffd27a` | lit windows in the skyline, the hello greeting words |
| `#ffc857` | amber: "some checks failed" bars on `/status/`, the Offline pill of a switched-off app (app cards, `/status/`, `/controls/`), calendar greeting titles, summer accent, game highlights |
| `#3fae6a` | green in the fire drill, status and calendar effects |
| `#04111f` | terminal window background |
| `#ffb3c7` / `#7ee2a8` | terminal error / "up" text |
| `rgba(7,26,46,.62)`, `rgba(4,14,26,.72)` | dialog backdrops (contact box; jump menu and terminal) |
| `#ffb3c8`, `#ffc857`, `#ff9a3c`, `#8fd3ff` | season accent line under the header (spring, summer, autumn, winter; `calendar/effects.css`) |

The skyline has its own day/night colours set by script (`.skyline` custom properties in
`index.html`); the games (`extras/`, `404.html`, `calendar/`) use their own illustration colours.
Shared modules alias the tokens with fallbacks so they work on any page, e.g. `cmdk.css`:
`--c-sea:var(--sea,#0a2540)`, `terminal.css`: `--t-pink:var(--pink,#ff5c8a)`.

### Backgrounds and section rhythm

Sections are full-width bands; colour changes mark sections, not cards or shadows.

- Home: hero `--sea` → Apps `--sky` band with `--sea` cards → Work `--sea` → What I build with
  `--sea` → Earlier projects `--sea` → Lately on GitHub `--deep` → footer `--pink`.
- Inner pages (`project.css`): `.intro` on `--sea`, then `.sec` bands alternating `--sea`,
  `.sec.deep` (`--deep`) and `.sec.sky` (`--sky` with `--sea` text), then the pink footer.
- Text on `--sky` is `--sea`; text on `--pink` is `--deep`.

## 3. Typography

Base: `body{font:17px/1.6 "Hanken Grotesk","Hanken Grotesk Fallback",system-ui,sans-serif}`.
Headings: `h1,h2,h3{margin:0;font-weight:300;line-height:1.05}`. Light (300) large headings are the
site's signature; emphasis and labels use 600.

| Role | Size | Weight / other | Source |
|---|---|---|---|
| Home hero name `h1` | `clamp(48px,6.6vw,84px)` | 300, `letter-spacing:-.02em` | `index.html` `.hero h1` |
| Inner page `h1` | `clamp(44px,7.4vw,96px)` | 300, `-.02em` | `project.css` `.intro h1` |
| Section `h2` | `clamp(32px,4.4vw,52px)` | 300, max-width ~20–22ch | `.apps h2`, `.work h2`, `.sec h2`, `footer h2` |
| Smaller section `h2` | `clamp(28px,3.4vw,40px)` | 300 | `.more h2`, `.gh h2` |
| Card title `h3` | `clamp(28px,3vw,36px)` | 400 | `.app h3` |
| List-item `h3` | 19–21px | 600, line-height 1.25–1.3 | `.win h3`, `.sgroup h3`, `.plist h3` |
| Write-up part `h3` | `clamp(22px,2.4vw,27px)` | 400 | `.parts h3`, `.cv h3` |
| Lede | `clamp(19px,2vw,23px)` | `--soft`, line-height 1.45, max-width 34–46ch; `b` inside in `--ink` | `.lede` |
| Section label | 16px | 600, `--sky` (`--sea` on sky bands, `--deep` in footer) | `.lab` |
| Body | 17px | 400, `p{margin:0 0 1em}` | |
| Secondary text | 16px / 15px / 14px | `--soft` | descriptions, meta, small print |
| Big figure | `clamp(56px,7vw,84px)` | 300, `--pink` | `.big` |
| Monospace | `ui-monospace,"SF Mono",Menlo,Consolas,...` | terminal and key caps only | `terminal.css`, `cmdk.css` |

Long text is kept to readable measures (`max-width:62ch`–`68ch` on body copy in write-ups).

## 4. Layout and spacing

- **Container:** `.wrap{max-width:1240px;margin:0 auto;padding:0 clamp(16px,4vw,40px)}`.
- **Label + content axis:** most sections use
  `.row{display:grid;grid-template-columns:minmax(0,200px) minmax(0,1fr);gap:clamp(20px,4vw,56px)}`
  with a `.lab` label on the left (Apps, Work, Stack, Contact...). At ≤760px it becomes one
  column with a 12px gap. New sections should use this axis.
- **Section padding:** `clamp(48px,7vw,88px) 0` (`.apps`, `.more`, `.gh`, `.sec`);
  `.work` uses `clamp(56px,8vw,104px) 0`; inner `.intro` `clamp(36px,6vw,72px) 0 clamp(36px,5vw,56px)`;
  footer `clamp(40px,6vw,64px) 0`.
- **Fluid sizing:** spacing and type use `clamp()` rather than many breakpoints.
- **Grids:** auto-fit card/list grids, e.g. `repeat(auto-fit,minmax(min(100%,380px),1fr))` for app
  cards, `minmax(min(100%,260px),1fr)` / `280px` for lists. Card gaps are 20px; list gaps 22–40px.
- **Lists as ruled rows:** list items are separated by `1px solid var(--line)` top/bottom borders
  (`.wins`, `.sgroups`, `.agents li`, `.ghlist li`, `.facts`, `.parts li`, `.cv>li`), not boxes.
- Global rules: `*{box-sizing:border-box;min-width:0}`, `body{overflow-x:clip}`,
  `html{scroll-padding-top:72px;scroll-behavior:smooth}` (12px on phones; smooth scroll off with
  reduced motion).
- The spacing scale is not formally defined; the values above are the ones in use. Common small
  steps are 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28px.

## 5. Components to reuse

All of these exist in `public/index.html` (home) and, for inner pages, in `public/projects/project.css`.
Copy the existing class, don't restyle it.

### Buttons and links

| Class | Look | Hover / focus |
|---|---|---|
| `.btn` | pill, `min-height:48px`, `padding:0 22px`, 600 16px, `border-radius:999px` | |
| `.btn.solid` | `--pink` fill, `--deep` text (primary action, one per group) | `#ff7aa0` fill |
| `.btn.ghost` | 1.5px `--sky` border, `--sky` text | fills `--sky`, text `--sea` |
| `footer .cta .btn` | `--deep` fill, `--ink` text on the pink footer | `--sea` fill |
| `footer .cta .btn.write` | white fill, `--deep` text, icon + label | `#ffe3eb` |
| `.quick` | small pill, 36px, 1px `--line` border, `--sky` 15px 600 text, with an arrow | border `--sky`, text `--ink` |
| `.cta` | flex row of buttons, `gap:12px`, wraps | |
| `.crumb` | `--sky` 600 16px text link above an inner `h1` | underline |

Links in body copy inherit colour (`a{color:inherit}`) and are underlined; on dark backgrounds
emphasised links use `--sky` and hover to `--ink`. "→" arrows mark onward links (`Explore the server map →`).

**Focus:** `a:focus-visible,button:focus-visible{outline:3px solid var(--pink);outline-offset:3px;border-radius:4px}`.
On the pink footer the outline is `--deep`. Keep a visible focus ring on anything new.

### Pills (status badges)

`.pill{font-size:14px;font-weight:600;padding:4px 12px;border-radius:999px;white-space:nowrap}`
- `.pill.live`: `--pink` fill, `--deep` text, a dot filled from `/status/<app>`; width is reserved
  (`min-width:5.2em`, hidden dot) so nothing moves when the answer arrives.
- `.pill.down`: outline in `--soft`. `.pill.later`: `--soft` outline. `.pill.local` ("Runs locally"): `--sky` outline.
- `/status/` uses the same look in `.state` (`status.css`), with the word, not only the colour,
  carrying the state.

### Cards

- **App card** `.app`: `--sea` on the sky band, `border-radius:20px`, padding `clamp(22px,3vw,32px)`,
  flex column with `gap:14px`, a `.head` (title + pill), text in `--soft`, `.links` row of
  buttons pinned to the bottom (`margin-top:auto`). Media sits in `.art` (radius 12px, `--deep`).
  `.app.wide` spans the full grid row (AI Agents card).
- **Feature card** `.mapcard` (Server map, Built with AI): `--sea`, radius 20px, 2px transparent
  border that turns `--pink` and lifts `translateY(-2px)` when its link is hovered.
- **Diagram frame** `.diagram` (write-ups): `--sea`, radius 20px; on phones (≤700px) the SVG keeps
  620px and scrolls sideways.
- Cards have **no drop shadows**. Shadows are used only on dialogs (below).

### Chips

`.chips` (What I build with): `min-height:36px`, 1px `--line` border, `--deep` fill, radius 999px,
20px icon + 15px label. As buttons they show `+`/`−`; open state has a `--pink` border and inset
ring, and opens a `.tnote` (3px `--pink` left rule). Icons are recoloured to `--sky`
(`public/stack/icons/`, built by `design/build-stack-icons.py`).

### Write-up building blocks (`project.css`)

`.intro` + `.crumb` + `h1` (+ `.pill`) + `.lede` + `.facts` (dl grid with `--sky` 15px `dt`, 20px `dd`),
`.sec` bands with `.body` (max 68ch), `.parts` (numbered hard parts with `--pink` 32px counters),
`.stack` (two-column definition rows), `.note` (3px `--sky` left rule), `.cap` (caption).
Experience, About, Resume, Built with AI, Server map, Status and Highlights add page CSS on top.

### Dialogs

Native `<dialog>` with `::backdrop`, opened by script:
- Contact box `.contact-box` (`footer.css`): `--sea`, radius 24px, `box-shadow:0 24px 60px rgba(7,26,46,.45)`,
  white inputs with 12px radius and 48px min height, pink invalid border, close button 44px circle.
- Jump menu `.cmdk` (`cmdk.css`): `--deep`, radius 16px, `0 24px 64px rgba(0,0,0,.5)`, selected
  row `--line` with a 3px `--pink` inset bar.
- Terminal `.term` (`terminal.css`): `#04111f`, radius 14px, monospace 15px.
- Hidden extras shelf, guess-the-place, fire drill and boss use the same dark-panel pattern in
  their own CSS.

### Forms

Labels above fields (600 15px `--soft`), white fields with `--deep` text, errors under each field
(`.err`, `#ff8fae`, prefixed "!"), status line `role="status"`. Reuse the contact box form
styles in `footer.css` rather than new form styles.

## 6. Footer

- Shared by every page except `/status/`: the `<footer id="contact">` in `public/index.html`,
  styled by `public/footer.css`, with "Say hello", the white "Send me a message" button,
  LinkedIn / GitHub / X / Resume (PDF) buttons, the small-print link line, and the hidden-extras
  line (`<p class="eggs" data-extras hidden>`) where `extras/sound.js` adds the Sound switch.
- Background `--pink`, text `--deep`, `h2` at section size, small print 14px.
- There is no build step, so **each page carries its own copy**. Change it in `public/index.html`
  and paste the identical `<footer>` into every page; `design/check-footers.py`
  (`.github/workflows/footers.yml`) fails the PR otherwise. It also checks the Vasuki source note
  at the top of every page.
- `/status/` keeps its own footer ("Something down?" with the GitHub issues, LinkedIn, X and Home
  buttons), but its small-print line is the same list of site links as everyone else's.
- Every page is linked from the small-print line. A new page adds its link there.

## 7. Interactive experiences that exist today

| Experience | Files | Notes |
|---|---|---|
| NY skyline with real sun position and weather | inline script in `index.html`, `skyline-weather.js` | weather comes from `/weather.json` written by the server (not in this repo) |
| Hello in Kannada / Hindi / English | inline in `index.html`, `public/hello/*.mp3` | button over empty space so nothing moves |
| Hero data streams | inline SVG in `index.html` | animated dots |
| Live dots on app cards | `public/status/check.js` | asks `/status/poker`, `/status/churn` (Caddy routes) |
| Demo clips | `public/clips/` | load near screen, pause off screen, Pause button, still for reduced motion |
| Tech stack notes | script at end of `index.html` | one note open at a time |
| Lately on GitHub | `public/github-activity.json` | refreshed daily by `.github/workflows/github-activity.yml` |
| Jump menu (Cmd/Ctrl+K) | `cmdk.js`, `cmdk.css` | "Jump to" corner button hidden on phones / touch |
| Terminal mode | `terminal.js`, `terminal.css` | backtick, `>_` corner button with key hint and one-time dot |
| Contact box | `contact/box.js`, `footer.css` | falls back to `/contact/` without JS |
| Bengaluru → New York trip | `about/trip.js`, `trip.svg` | scroll-driven; still row for reduced motion / no JS |
| Base camp trek | `about/trek.js`, `trek.svg`, `trek.css` | scroll-driven altitude; still picture otherwise |
| Where I've been maps + Guess the place | `about/places.js`, `about/guess.js`, `guess.css` | game loads only on Play |
| Server map | `server-map/how.js`, `how.css` | tap a box, "Follow a path" tours |
| Status page + 90-day bars + fire drill | `status/*.js`, `*.css` | uptime from `/status/uptime.json` (server); the drill is fixed text, no real figures |
| Hidden extras (movie lines, achievements, churn, Perfectly balanced, 404 raid, Svarbhanu boss, credits) | `public/extras/*`, `404.html`, `credits/` | progress in localStorage only |
| Sound | `extras/sound.js` | off by default, Web Audio, no audio files |
| Site calendar (40 moments a year) | `public/calendar/*` | date-based effects and greeting card |
| Quiet visit for recruiters | `highlights/highlights.js` | turns off extras and corner buttons for the tab |

README.md has the detail for each.

## 8. Responsive behaviour

Breakpoints in use (all `max-width` unless stated; there is no central list):

| Breakpoint | What changes |
|---|---|
| 900px | home hero grid → one column; highlights grid → one column |
| 760px | `.row` label/content axis → one column; About intro photo stacks |
| 640px | header not sticky, nav wraps under the name; hello greeting shrinks; corner buttons simplify |
| 620 / 560 / 520 / 700px | local tweaks (map card stacks, stack rows, numbered parts, contact form one column, diagrams scroll) |
| `(hover:none) and (pointer:coarse), (max-width:640px)` | "Jump to" button hidden, terminal button a plain circle |
| `(hover:hover) and (pointer:fine)` | keyboard hints shown |
| container query `@container (max-width:362px)` | app card buttons tighten |

Phones get the same content in one column; nothing is removed except corner-button hints.
Headings use `clamp()` so they scale smoothly between breakpoints.

## 9. Motion and interaction conventions

- **Reduced motion is respected everywhere.** Animations are declared inside
  `@media(prefers-reduced-motion:no-preference)` or switched off under `reduce`; scripts check
  `matchMedia('(prefers-reduced-motion: reduce)')` (skyline weather, trip, trek, games, calendar,
  drill). With reduced motion, things are drawn once and stay still.
- **Small, quick transitions:** colour/border changes on hover; `.2s`–`.35s` for transforms and
  opacity (`.mapcard` `transition:border-color .2s,transform .2s`; hello `animation:hi .35s ease-out`;
  dialogs `term-in .18s`).
- **Hover lifts are rare and small** (`translateY(-2px)` on `.mapcard`). Buttons change fill, not size.
- **Motion runs only while on screen** (IntersectionObserver: clips, map-card dots, skyline weather).
- **No layout shift:** space is reserved before content arrives (status pills, hello button over empty
  space, raid stylesheet in `<head>`, calendar card fixed at the bottom). Keep this; Lighthouse is 100.
- **Load on demand:** heavy pieces load only when needed (extras after `load`, calendar effects only
  on moment days, guess game on Play, boss after all achievements). Scripts use `defer`.
- **Keyframe names are prefixed by module** (`cmdk-in`, `term-in`, `rd-*`, `bs-*`, `dr-*`, `gp-*`,
  `cal-*`, `x-*`), as are class names in shared modules (`.cmdk-*`, `.term-*`, `.x-*`, `.cb-*`,
  `.eggs-*`, `.cal-*`, `.hl-*`). New modules should pick their own prefix.
- **Nothing is sent anywhere** by the interactive pieces; state lives in localStorage/sessionStorage
  keys listed in README.md.

## 10. Patterns to follow (examples)

1. **A new home section:** `<section class="NAME" id="NAME"><div class="wrap row"><div class="lab">Label</div><div>…<h2>…</h2>…</div></div></section>`,
   padded `clamp(48px,7vw,88px) 0`, on `--sea` or `--deep`, list items as ruled rows. Add it to
   `ITEMS` in `cmdk.js` if it should be jumpable.
2. **A new inner page:** copy an existing inner page (e.g. `public/accessibility/index.html`): the
   Vasuki source note, `<link rel="stylesheet" href="/projects/project.css">`, an optional page CSS
   file, `/footer.css`, the same header pattern with `aria-current`, `.intro` + `.sec` bands, the
   identical footer, and the four shared scripts. Add it to `public/sitemap.xml` if public.
3. **A new card:** reuse `.app` (or `.mapcard` for a link card) inside the existing grid; status via `.pill`.
4. **A new button:** `.btn.solid` for the one primary action, `.btn.ghost` for the rest.
5. **A new interactive demo:** its own JS/CSS file under `public/<name>/`, loaded with `defer`
   (or on demand), class and keyframe prefix of its own, reduced-motion path, no layout shift,
   no requests to other sites, and a visible label if it is a simulation.

X-ray Mode uses `.xr-label` buttons in separate rows and a native dialog for
section explanations. The labels and section accents appear only while the
mode is enabled. The dialog follows its label on larger screens and sits near
the bottom of the viewport on phones. The enabled-only toolbar stays below
the site header and provides a consistent way to turn the mode off.

The project state explorer uses scoped `.se-*` styles and native state buttons on a
connected map. Pink marks the selection, sky marks outgoing destinations, and dashed
lines distinguish alternative paths. A detail panel explains each transition. The graph
and panel stack when the component is narrow. Fixed paths and betting decisions are
keyboard accessible, with a static explanation available without JavaScript.

## 11. Differences between source and the live site (checked Dec 25 2026)

The live site matched the source layout at 1440 px (header, hero, buttons, skyline, app cards,
footer, status page), and its "Lately on GitHub" list matched `public/github-activity.json` in the
repo. Deploy-on-merge keeps `/opt/personal-website` at `main`. The differences are all from data
or settings that live outside `public/`:

- **Weather:** live reads `/weather.json` written by the server (it showed rain); a local copy has
  no weather.
- **Live dots, status checks and uptime bars:** `/status/poker`, `/status/churn` and
  `/status/uptime.json` are Caddy routes, so locally the status page shows "Couldn't check" and
  "No record"; live showed Up and 90-day bars.
- **Contact form:** `/api/contact` exists only on the server.
- **Headers:** the content policy, HSTS and other headers come from Caddy. A local static server
  doesn't send them, so a change that breaks the policy (an outside request, for example) won't
  show up locally.
- **Calendar:** effects depend on the visitor's date (live on Dec 25 showed Christmas snow and the
  greeting card).
- **Season accent line (README vs code):** README.md says `today.js` sets the season accent on every
  page, but the CSS for the accent (`[data-season=…] header.top` in `public/calendar/effects.css`)
  only loads on days with a calendar moment. On quiet days the line doesn't show. This was found
  by reading the code and in the baseline (pinned to a quiet day); whether it is intended is not
  known. Not changed here.

## 12. What could not be established

- No formal spacing scale, type scale or z-index scale exists; the tables above list the values in use.
- Exact contrast ratios were not measured here (`/accessibility/` says contrast was checked).
- Fonts used inside illustrations and games were not catalogued.
- The live site's byte-for-byte parity with `main` could not be checked from this environment
  (the shell can't reach the site); parity was judged visually and from the GitHub activity list.

### Project decision records

The `.dl-log` section uses the shared project row and section styles.
Each `details.dl-record` has a visible summary and a definition list for
context, decision, alternative and trade-off. `decision-log.css` scopes
the record borders, spacing and focus ring to this section. The records
work without JavaScript and stack their labels on narrow screens.


### Production case studies

`public/post-mortems/post-mortems.css` scopes the static timeline and
figure styles with `pm-` classes. Use an ordered list with machine-readable
dates, a text caption for each diagram, and visible focus on links. Timelines
stack on narrow screens. Mark unfinished editorial sections explicitly.
