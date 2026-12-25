# Visual baseline

Screenshots of sanathupadhya.com as it was on Dec 25 2026 (`main` at `6146fa2`, the merge of PR #62),
so future changes can be checked against the existing design. Not served by the site: Caddy serves
only `public/`.

## What's here

| Folder | Viewport | Shots |
|---|---|---|
| `desktop/` | 1440 × 900, device scale 1 | 17 full-length pages + 12 parts and states |
| `mobile/` | 390 × 844, device scale 1, touch and mobile mode on | 17 full-length pages + 11 parts and states (no jump menu: its button is hidden on phones) |
| `live/desktop/` | about 1389 × 868 (see below) | 2 reference shots of the live site |
| `capture.mjs` | | the script that took `desktop/` and `mobile/` |

### Full-length pages (both devices)

| File | Page |
|---|---|
| `home.png` | `/` |
| `experience.png` | `/experience/` |
| `about.png` | `/about/` |
| `resume.png` | `/resume/` |
| `highlights.png` | `/highlights/` |
| `built-with-ai.png` | `/built-with-ai/` |
| `server-map.png` | `/server-map/` |
| `status.png` | `/status/` |
| `accessibility.png` | `/accessibility/` |
| `credits.png` | `/credits/` (hidden extra) |
| `contact.png`, `contact-sent.png`, `contact-not-sent.png` | `/contact/` and its two result pages (no form was sent) |
| `not-found.png` | `/404.html` (what any missing address shows) |
| `project-texas-holdem-poker.png`, `project-churn-of-ages.png`, `project-ai-agents.png` | `/projects/<name>/` |

### Parts and interactive states (the visible screen, unless noted)

| File | What | Devices |
|---|---|---|
| `home-header.png` | the header and navigation (element only) | both |
| `home-footer.png` | the shared footer (element only) | both |
| `cmdk-open.png` | jump menu opened with Ctrl+K | desktop |
| `terminal-open.png` | terminal opened with the `>_` button | both |
| `contact-box-open.png` | "Send me a message" box, empty | both |
| `stack-note-open.png` | What I build with, first tool's note open | both |
| `extras-shelf-open.png` | hidden extras shelf from the footer | both |
| `server-map-box-selected.png` | server map with the first box tapped | both |
| `status-fire-drill-open.png` | fire drill dialog, 2.5 s after "Break production" | both |
| `about-guess-open.png` | Guess the place, round 1 | both |
| `about-trip-midway.png` | Bengaluru to New York story, scrolled about halfway | both |
| `about-trek-midway.png` | Everest Base Camp trek, scrolled halfway | both |

`live/desktop/home-2026-12-25.png` and `live/desktop/status-uptime-2026-12-25.png` were taken from
the live site in a cloud browser on Dec 25 2026 at about 13:52 UTC, to show what only the server
provides (weather, Christmas effects, Up states and the 90-day bars). That browser window was
1440 px wide including its scrollbar, so the page is about 1425 CSS px wide, and the saved picture
is scaled to 1389 × 868. Use them as a reference, not for pixel comparison.

## How the baseline was captured

- **Source:** a local static serve of `public/` from this commit
  (`python3 -m http.server 8765 --bind 127.0.0.1 -d public`), not the live site. The live site
  couldn't be reached from the capture machine's shell; it was checked separately in a cloud browser
  (see `DESIGN_GUIDELINES.md`, section 11). Deploy-on-merge keeps the live site at `main`, and the
  live desktop layout matched.
- **Browser:** headless Chromium 158 driven by Playwright 1.63 (`capture.mjs`).
- **Fixed conditions** (so runs are comparable):
  - clock fixed at **Jan 20 2027, 2:00 PM New York time** (`page.clock.setFixedTime`), time zone
    `America/New_York`, locale `en-US`: a quiet weekday with no calendar moment, so the skyline is
    in daytime colours and no seasonal effect or greeting card shows;
  - a fresh browser profile for every shot (no saved achievements, terminal dot showing, no quiet visit);
  - reduced motion **off** (the default experience);
  - each page is scrolled through once to load lazy pieces, then left for 7 s; demo clips are paused
    on their first frame; screenshots use Playwright's `animations: 'disabled'`.

## Dynamic content and limitations

- **Things that only exist on the server** look different locally: no weather on the skyline
  (`/weather.json`), app cards show plain "Live" with no dot and the status page shows
  "Couldn't check" and "No record yet" (`/status/poker`, `/status/churn`, `/status/uptime.json` are
  Caddy routes). See `live/desktop/` for the live versions.
- **Date-dependent:** the skyline (sun, moon, lit windows), calendar effects, the season accent and
  relative times in "Lately on GitHub" ("updated 3 weeks ago" is relative to the fixed clock).
  "Lately on GitHub" also changes whenever the daily workflow rewrites `public/github-activity.json`.
- **Achievement pop-ups** appear in some shots (for example "Jumped around", "Opened the terminal",
  "Found the server map", "Took the pulse"). That is the site's real behaviour on a first visit.
- **Fixed elements in full-length shots:** the corner buttons and any pop-up are drawn once, at the
  position of the first screen (on phones the terminal button sits over the hero streams). That's
  how full-page capture works, not a layout bug.
- **Scroll-driven sections** (the trip and the trek on `/about/`) show as a mostly empty band in the
  full-length `about.png`, because their pictures stick while the page scrolls. The `about-*-midway`
  shots show them properly.
- Animated pieces (hero streams, rain or snow, games) can differ by a few pixels between runs.
- Device scale 1 only (no retina shots), Chromium only (no Safari or Firefox).
- No contact form was submitted and nothing private appears: the web pages carry no phone number or email.

## Comparing a change against the baseline

1. Install Playwright once on your machine (outside this repo; it is not a dependency of the site):
   `npm install -g playwright && npx playwright install chromium`.
2. Serve your branch: `python3 -m http.server 8765 --bind 127.0.0.1 -d public`.
3. Capture to a scratch copy so the baseline isn't overwritten:
   ```bash
   mkdir -p /tmp/vb && cp visual-baseline/capture.mjs /tmp/vb/
   NODE_PATH="$(npm root -g)" node /tmp/vb/capture.mjs          # writes /tmp/vb/desktop and /tmp/vb/mobile
   NODE_PATH="$(npm root -g)" ONLY=home,about node /tmp/vb/capture.mjs   # just some shots
   ```
   (`CHROMIUM_PATH=/path/to/chromium` uses another Chromium if Playwright's own isn't installed.)
4. Compare each file with the same name here. Any image diff tool works; for example with
   ImageMagick: `compare -metric AE visual-baseline/desktop/home.png /tmp/vb/desktop/home.png /tmp/vb/home-diff.png`.
   Pages you didn't mean to change should match apart from the dynamic content above. For pages you
   did change, put the before and after in the pull request.
5. Only replace files in this folder when a change to the design is intended and approved, and say
   so in the pull request.
