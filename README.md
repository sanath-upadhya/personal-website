# sanathupadhya.com

My personal website: static pages, no build step. The one piece of code that runs on the server is the contact form's sender, in `contact-sender/`.

## X-ray Mode

On any page, choose **Toggle X-ray Mode** from the jump menu or type
`xray` in the terminal. The sticky control turns it off. The choice is kept
for the current tab and follows navigation between pages. Quiet visits hide
the corner buttons. Touch visitors can use the X-ray Mode action in the
footer, and keyboard shortcuts remain available.

`public/xray/annotations.js` describes the homepage sections and
`public/xray/pages.js` supplies the inner-page annotations and source files.
The old `/how-its-built/` address immediately redirects to `/server-map/`.
`xray.js` adds the labels and native detail dialog only when enabled, and
`xray.css` styles the explorer. The normal page remains usable without the
enhancement. Run `design/check-xray.mjs` against a local static server with
the Playwright setup described in `visual-baseline/README.md`. Set
`XRAY_SHOTS` to a directory to save viewport screenshots.

For the full-site sweep, run `node design/check-xray-site.mjs`. The
`design/capture-xray-site.mjs` script saves full-page normal and X-ray shots
and compares them with the saved visual baselines. Set `XRAY_SHOTS` to the
output directory. `design/check-xray-normal.mjs` compares normal pages with
`origin/main` under reduced motion using the complete reference public tree. Set
`XRAY_REF` to compare with another Git reference and `XRAY_REPORT` to save
the results. `node design/check-xray-stories.mjs` checks the About illustrations
with and without the toolbar.

- `public/` is everything the site serves. Edit `public/index.html` and open it in a browser to check it.
- It's served by the Caddy on the VPS (`caddy/sites/personal-site.caddy` in my `server-edge` repo, checked out at `/opt/server-edge`), which reads this folder from `/opt/personal-website/public`.

## Publish a change

Merge the pull request. Within about a minute the server fast-forwards `/opt/personal-website` to `main`, and Caddy serves the new files at once; nothing needs restarting. A timer in `server-edge` does this (its README's "Deploy on merge" section has the setup, what to do when a deploy fails, and how to pause it):

```bash
journalctl -u server-edge-deploy -n 20   # on the server: what went live, or why not
```

To publish by hand instead, on the server: `cd /opt/personal-website && sudo git pull`. Keep the checkout on `main` with no local edits, or the automatic deploy stops and says so in that log.

## First time on the server

```bash
sudo git clone https://github.com/sanath-upadhya/personal-website /opt/personal-website
```

No login is needed, since the repo is public. Point `sanathupadhya.com` and `www.sanathupadhya.com` at the VPS in DNS (an A record, DNS only, like `poker`), and Caddy from `server-edge` gets the certificates by itself.

## Font

The page uses Hanken Grotesk, served from `public/fonts/` (the Latin subset, under the SIL Open Font License in `public/fonts/OFL.txt`) rather than from Google Fonts, so the page has no outside requests to wait on.

## Link preview card

When the site's link is shared on LinkedIn, X, Slack and the like, they show the title, summary and `public/og-image.png` from the Open Graph and Twitter card tags in `public/index.html`. The image is made by `design/build-og-image.py` (needs `pip install cairosvg` and the Hanken Grotesk font):

```bash
python3 design/build-og-image.py /tmp/og && cp /tmp/og/og-image.png public/
```

LinkedIn keeps an old preview for a while. To refresh it, paste the address into LinkedIn's Post Inspector.

## Resume

The home page's Resume button opens `public/resume/index.html` (served as `/resume/`), the same resume as a web page that reads well on a phone, with a Download PDF button. The footer's Resume (PDF) button opens `public/sanath-upadhya-resume.pdf` directly. The web page leaves out the phone number and email that the PDF has, since search engines index the page but not the PDF.

To change the PDF, edit the text in `design/build-resume.py` and rebuild (needs `pip install python-docx`, LibreOffice and the Carlito font), then check it is still one page:

```bash
python3 design/build-resume.py /tmp/resume && cp /tmp/resume/sanath-upadhya-resume.pdf public/
```

The web page is written by hand, so make the same text change in `public/resume/index.html` too.

## New York skyline

The skyline at the bottom of the home page's first section shows the time of day in New York. The script right below it in `public/index.html` works out how high the sun is there from the date, so the sky, sun, moon, stars and lit windows follow real sunrise and sunset all year, with no request to any service. It repaints once a minute. `design/build-skyline.py` draws the buildings and writes them between the `skyline` markers; without scripts the page shows the night version.

`public/skyline-weather.js` adds New York's real weather: clouds, rain, snow (with white rooftops), sleet, fog and storms. It reads `/weather.json` from this site, which the server refreshes every 15 minutes from the US National Weather Service (`scripts/weather.sh` in the server-edge repo). With no file, or a reading older than three hours, the skyline looks as it does without weather. Rain and snow stand still for visitors who ask for reduced motion, and stop while the skyline is off screen. To see any weather, add it to the address: `/?weather=clear`, `some`, `cloudy`, `fog`, `drizzle`, `rain`, `storm`, `sleet`, `flurries`, `snow` or `blizzard`.

## Hello in three languages

The greeting at the top right of the home page goes through Kannada, Hindi and English once, then rests on Kannada. A tap plays the greeting on screen, and each tap after that plays the next. The recordings are my voice, in `public/hello/` (mono MP3, a few KB each), and load only on a tap. The Kannada and Hindi words are outlines drawn by `design/build-hello.py`, so the page loads no extra font. The button sits over empty space, so it never moves the name or the skyline.

## Experience page

`public/experience/index.html` (served as `/experience/`, linked from the home page's menu and the Cmd+K menu) is the timeline of jobs and degrees. It's plain HTML with no script; its styles are in `public/experience/experience.css`, on top of `/projects/project.css`. Each row is a `.who` (name, role, and the years for screen readers) and a `.track` whose bar is placed by `left` and `width`, percentages of 2014 to 2027. The roles match `/resume/`, so when one changes, change the other. It used to be a section of the home page, so the home page sends old `/#path` links here.

## About page

`public/about/index.html` (served as `/about/`, linked from the home page's menu and the Cmd+K menu) has a photo, a short story from Bengaluru to New York, a bookcase of favorite books, games and movies, and maps of the places I've been. Its styles are in `public/about/about.css`, on top of `/projects/project.css`. The places and jobs in the story match `/resume/`, so when one changes, check the other.

- **Photo:** `public/about/sanath-upadhya.webp`, 720 by 900 with no camera data in it. To replace it, crop the new one to the same 4:5 shape and update the `alt` text.
- **Bookcase:** each book, game and movie is one `<li>`. A book is a spine with its height in `style`; a game is a cartridge and a movie is a poster, each with a small SVG drawn for this site (no studio artwork or logos). The five books are also in `window.CAL_BOOKS` in `public/calendar/moments.js`, for World Book Day.
- **The trip beside the story:** as the story's paragraphs scroll by, a picture beside them slides from Bengaluru (the Vidhana Soudha by day) to New Delhi (India Gate at sunset), Hyderabad (the Charminar at night), a sunrise flight over the sea, UMass Amherst in fall and New York at night, and a pink dot moves along the five place names under it. The strip is one drawing, `public/about/trip.svg` (3420 by 360; the picture shows 480 of it at a time), and `public/about/trip.js` works out where it stands from which paragraph is level with the picture: the `at` and `stop` lists at its top give each paragraph's spot on the strip and on the line of names, so a new paragraph needs a line in each. On a phone the picture sticks to the top of the screen and the story scrolls under it. With reduced motion, or without script, the five place drawings from `places/` sit still in a row above the story instead.
- **Where I've been:** two dotted maps (the US, and India with Nepal) with a pink dot for each place I've lived and a white one for each place I've visited. Hovering over a dot, tapping it or reaching it with the keyboard shows a drawing of the place with its name below. The drawings are written by `design/build-place-art.py`, one function per place. To add a place, draw it there, add its line to `PLACES` in `design/build-places.mjs`, and run both scripts; the second works out where the dot goes and writes it into the page. `public/about/places.js` picks the dot nearest to the pointer, finger or keyboard focus; without it, each dot shows just its name. The top of `build-places.mjs` says how to rebuild the maps themselves.
- **Guess the place:** the "Play: guess the place" button under the maps opens a five-round game, `public/about/guess.js`. A drawing shows without its name, the visitor drops a pin on one of the two maps, and the real spot appears with the distance in miles. A round is worth up to 100 points (full marks within 50 miles, nothing on the wrong map). It reads the places from the maps on the page: `data-at` is each place's true spot and `data-miles` each map's height in miles, both written by `build-places.mjs`, so a new place joins the game by itself. A drawing nobody could place from the picture goes in `SKIP` at the top of `guess.js`. The box, `guess.css` and the drawings load only when someone presses Play, and nothing is stored or sent. A score of 400 or more earns the "Local guide" achievement.

## Just the highlights

The small "Just the highlights" link under the buttons at the top of the home page opens `public/highlights/index.html` (served as `/highlights/`, also in the Cmd+K menu): a calm summary for recruiters that fits on one laptop screen, with the role, experience, education, a Download resume (PDF) button, a See the full site button back to the home page, four lines on Goldman Sachs work, the three apps, the stack and earlier roles. Nothing on it moves. The facts come from the home page and `/resume/`, so when one of those changes, change this page too. Like the resume page, it has no phone number or email.

Opening it starts a quiet visit (`public/highlights/highlights.js`, sessionStorage key `quiet`): until the visitor presses "See the full site" or closes the tab, every page leaves out the hidden extras and the calendar touches (`extras/extras.js` returns early), the terminal's corner button and footer link (`terminal.js`; the backtick key still opens it, as the source note promises), and the Jump to button (`cmdk.js`; Cmd+K still works). The not-found page's raid and the status page's fire drill are part of those pages, so they stay. Nothing is sent anywhere.

## Search engines

- `public/robots.txt` lets every search engine crawl the site and points them to `public/sitemap.xml`, which lists the home page, the resume page and the project pages. Add a new page there too.
- `public/index.html` has the page title, description and canonical address, plus JSON-LD (the `application/ld+json` block) that tells Google who the page is about and links your LinkedIn, GitHub and X. If any of those links or your job title change, update them there too.
- To see how Google reads the site, use Google Search Console (add the site, submit `https://sanathupadhya.com/sitemap.xml`) and Google's Rich Results Test for the JSON-LD.

## Footer

Every page but `/status/` ends with the same footer: the one in `public/index.html`, with its "Send me a message" box. Its styles are in `public/footer.css` and the box's script is `public/contact/box.js`; every page links both. There's no build step, so each page carries its own copy of the `<footer>`. To change it, edit it in `public/index.html` and paste the same `<footer>` into every other page. A check on each pull request (`.github/workflows/footers.yml`) fails if any page's footer differs; run it by hand with:

```bash
python3 design/check-footers.py
```

The footer's small print is the site map: links to the main pages (Home, Experience, About, Resume, Just the highlights, the Hold'em, Churn of Ages and AI Agents write-ups, Built with AI, Engineering README, Post-mortems, Server map, Status, Accessibility). A new page goes into it. `/status/` keeps a footer of its own, with its link to this repo's GitHub issues, but its small print is the same line of site links, and the check fails if it differs.

## Header

Every page but `/status/` has the same header: the name, then Apps, Work, Experience, About and Contact. Only `aria-current="page"` moves to the page you're on, and the home page's links point at its own sections. `design/check-footers.py` checks it against `public/about/index.html`. `/status/` keeps its own header.

## Project pages

Each app has a write-up page at `public/projects/<name>/index.html` (served as `/projects/<name>/`), linked from its card's "How I built it" button. They share `public/projects/project.css`, which copies the home page's colours, font and layout. The facts on them come from each app's own repo (README, docs and history), so update a page when an app changes a lot.

### Interactive state explorer

The Hold’em and Churn of Ages write-ups include an **Interactive state explorer** immediately
after the architecture diagram. Select a box to highlight its outgoing arrows and read their
conditions, follow a transition, or step through a fixed path. Hold’em also offers sample betting
decisions and a separate recovery map. Churn separates the chapter-one treasure lifecycle,
each side’s rope shift, camp settlement and raid resumption. The maps run entirely in the
page and use no live data. Static explanations remain available without JavaScript.

The shared renderer and scoped styles live in `public/state-explorer/explorer.js` and
`explorer.css`. Edit `data.js` for states, edges, example paths and betting decisions.
Path and betting choices use site-styled disclosures. Open them with the keyboard, use Tab
to move between choices, and press Escape to close.
The layout code routes the arrows for each diagram type. Hold’em’s action choices can leave
the hand on the same street; the engine decides when to advance or end it. Hand complete
is a display state. Shared-table recovery restores the starting snapshot and replays commands.
Practice tables run in memory. Sources include [TableEngine](https://github.com/sanath-upadhya/texas-hold-em-poker/blob/bcf95f8fc1feba498100126f9c2afb1b965a42eb/backend/holdem-engine/src/main/java/com/poker/holdem/engine/TableEngine.java),
[LegalActions](https://github.com/sanath-upadhya/texas-hold-em-poker/blob/bcf95f8fc1feba498100126f9c2afb1b965a42eb/backend/holdem-engine/src/main/java/com/poker/holdem/engine/LegalActions.java),
[TableActor](https://github.com/sanath-upadhya/texas-hold-em-poker/blob/bcf95f8fc1feba498100126f9c2afb1b965a42eb/backend/app/src/main/java/com/poker/holdem/table/TableActor.java)
and [architecture](https://github.com/sanath-upadhya/texas-hold-em-poker/blob/bcf95f8fc1feba498100126f9c2afb1b965a42eb/docs/architecture.md).

Churn’s treasure map illustrates Kamadhenu in chapter one. Other chapters have different
rules, including events and the finale countdown. Rope shifts and resource production have
independent timing. Settlement uses recorded times when the camp is read or a command is
applied. Active raids can be rebuilt from their stored setup, seed and inputs. Sources include
[ChapterRules](https://github.com/sanath-upadhya/churn-of-ages/blob/3cb03e4fc2c99eb1ab436b933e4cf2c3647d07bd/rules/src/main/java/com/churnofages/rules/chapter/ChapterRules.java),
[ChurnRules](https://github.com/sanath-upadhya/churn-of-ages/blob/3cb03e4fc2c99eb1ab436b933e4cf2c3647d07bd/rules/src/main/java/com/churnofages/rules/churn/ChurnRules.java),
[Settler](https://github.com/sanath-upadhya/churn-of-ages/blob/3cb03e4fc2c99eb1ab436b933e4cf2c3647d07bd/rules/src/main/java/com/churnofages/rules/Settler.java),
[ChurnService](https://github.com/sanath-upadhya/churn-of-ages/blob/3cb03e4fc2c99eb1ab436b933e4cf2c3647d07bd/server/src/main/java/com/churnofages/server/churn/ChurnService.java)
and [RaidService](https://github.com/sanath-upadhya/churn-of-ages/blob/3cb03e4fc2c99eb1ab436b933e4cf2c3647d07bd/server/src/main/java/com/churnofages/server/raid/RaidService.java).

Run `node design/check-state-explorer.mjs` against the local static server using the
Playwright setup in `visual-baseline/README.md`.

## Tech stack

The "What I build with" section on the home page (`#stack`) lists the tools from the Skills part of the resume and from the app repos, grouped as Backend, Front end, Infra, and AI and ML, with the rest on the "Also" line. Each tool has a small icon from `public/stack/icons/`, made by `design/build-stack-icons.py` from [Simple Icons](https://simpleicons.org) (CC0, so no notice is needed) and recoloured to the site's blue. Tools that Simple Icons doesn't have, or whose icon comes under a licence of its own, get a letter badge instead. The icons are decorative (`alt=""`), since each chip shows the tool's name. To add a tool, add its icon to the script, rebuild, and add a chip in `public/index.html`.

Tapping a tool opens a one-line note on where I used it, usually with a link. The note is in `data-note` on the tool's chip, and the link, if any, in `data-href` and `data-link`, and a small script at the end of the page turns each chip that has a note into a button. Only one note is open at a time. Without JavaScript the chips are plain labels. The facts come from the write-ups, the server map and the resume, so update a note when one of those changes.

## Accessibility page

`public/accessibility/index.html` (served as `/accessibility/`, linked from the footer's small print) says how the site works with a keyboard, screen readers, reduced motion, contrast and zoom, and lists what doesn't work yet. Everything on it was checked against the site, so when a change adds or removes one of those things (a new animation, a picture, new colours), update the matching line and the "Last reviewed" month.

## Not-found page

`public/404.html` is what visitors see at an address that isn't on the site (a typo, an old link). Caddy serves it with a real 404 status (`handle_errors` in `caddy/sites/personal-site.caddy` in `server-edge`). It's marked `noindex` and stays out of `public/sitemap.xml`. It can show at any depth, like `/projects/typo/`, so its links and files use absolute paths (`/…`).

## Live dots on the app cards

All four app cards show Live, Down or Offline from a check the page makes when it loads. It asks this site's own server, `/status/poker`, `/status/churn`, `/status/cricket` and `/status/mind`, which Caddy answers by asking each app's health check (`caddy/sites/personal-site.caddy` in `server-edge`). The answer is only `{"status":"up"}` or `{"status":"down"}`, so the page learns nothing else about the servers and needs no change to its content policy. If there's no answer within 8 seconds, or any other answer, the card stays as plain "Live" with no dot, as before the check existed. The check itself is `public/status/check.js`, shared with the status page below.

Offline (amber, with a hollow dot) means I switched the app off on purpose on the [App controls](#app-controls) page: the card then adds a line saying so and dims its main button. `check.js` asks `/api/apps/state` once for that; if it can't be reached, nothing counts as off and the health checks decide.

## App controls

`public/controls/` (served as `/controls/`) is my own switch for the four apps on the server, to free memory: a row per app with its state, memory use and a Switch on or Switch off button (switching off asks first), the server's memory, and the latest switches. The page is plain files; the switching is done by `app-switch` in the `server-edge` repo (`app-switch/`, README section "App controls"), which Caddy forwards `/api/apps` to. Off stops only the app's web and server containers, so its data, backups and monitoring stay as they are.

- It needs my owner token, which `app-switch` checks (it keeps only the token's SHA-256). The page keeps the token in this tab's sessionStorage only, sends it as `Authorization: Bearer ...`, and forgets it on Sign out. Five wrong tokens from one network pause sign in there for 15 minutes.
- It's private, so it's left out of the footer's site links, the sitemap, the jump menu and the terminal, and has `noindex`. It still has the site's header and footer.
- A switched-off app shows as Offline, not Down, on the home page, the status page and the terminal's `status`, and its time switched off isn't counted in the uptime bars.
- `controls.js` builds everything with `textContent`; `controls.css` has the page's own styles (class prefix `ac-`).

## Status page

`public/status/index.html` (served as `/status/`, linked from the footers' small print) shows Up, Down, Switched off (from [App controls](#app-controls)) or Couldn't check for Hold'em, Churn of Ages, Cricket Predictor, Mind Palace and this site, with the time of the last check. The visitor's browser checks when the page opens, every minute while the tab is on screen, and on "Check again". It uses the same checker as the card dots, `public/status/check.js`: the apps through `/status/poker`, `/status/churn`, `/status/cricket` and `/status/mind`, and the site itself with a fresh request for `/robots.txt`. "Couldn't check" (no clear answer in 8 seconds) is never shown as Down, since it's usually the visitor's own connection.

Under the live checks, **Last 90 days** shows a bar per day (UTC) for each app: pink when every check that day passed, amber when some failed, a short stub when there's no record. Pointing at or tapping a bar shows that day's figures, each chart has a text summary for screen readers, and "Daily figures" opens a table of every day. The numbers come from `/status/uptime.json`, which the server writes every hour from its own checks of each app (every 30 seconds), so nothing comes from visitors (`scripts/uptime-history.sh` and its README section "Uptime history" in `server-edge`). Cricket Predictor's and Mind Palace's bars fill in from the day the Hold'em app's monitoring starts probing them (`PROBE_CRICKET_URL` and `PROBE_MIND_URL`); before that they say "No record yet". `public/status/history.js` draws it and `history.css` styles it. Before the server's first count the file isn't there, and the page says the bars will fill in soon.

`/status/poker`, `/status/churn`, `/status/cricket`, `/status/mind` and `/status/uptime.json` are Caddy routes in `server-edge`, not files, so don't add files with those names here. To add an app, add its route in `caddy/sites/personal-site.caddy` there, then a row here, a `.happ` block and table column under Last 90 days, a link in this page's header, and a `data-status` on its card. Its 90-day bars also need a probe in the Hold'em app's Alloy and its name in `server-edge`'s `uptime-history.sh`.

## Link check

Every pull request runs a link check (`.github/workflows/links.yml`, using [lychee](https://lychee.cli.rs/) with the settings in `lychee.toml`). It has two parts, and the check fails if either finds a broken link:

- **Links inside the site:** every page, file and `#anchor` that the pages, `sitemap.xml` and `robots.txt` point to must exist in `public/`. Links written as `https://sanathupadhya.com/...` are checked against `public/` too, so a page added in the same pull request counts.
- **Links to other sites:** GitHub, the apps and the rest, with three tries each. LinkedIn and X are skipped because they turn away automated checks, so check those by hand if the profile addresses change.

It also runs on `main` after a merge and every Monday, since another site's page can disappear without any change here; GitHub emails you when a scheduled run fails. Run it by hand from the Actions tab (Links, then Run workflow). The run's summary page lists each broken link and the page it's on.

To run it on your own computer (with lychee installed):

```bash
lychee --config lychee.toml --offline --root-dir "$PWD/public" \
  --remap "^https://sanathupadhya\.com/(.*)\$ file://$PWD/public/\$1" \
  'public/**/*.html' public/sitemap.xml public/robots.txt
```

## Lately on GitHub

The "Lately on GitHub" section near the bottom of the home page lists the latest public commit in each of my five most recently active repos. The page reads it from `public/github-activity.json` on this site, so it needs no request to GitHub and no change to its content policy; if the file has nothing in it, the section stays hidden.

A GitHub Action (`.github/workflows/github-activity.yml`) rewrites that file every day at 09:17 UTC with `design/build-github-activity.py`, and commits to `main` only when something changed, so deploy on merge publishes it like any other change. `main` is protected (pull request and checks required), so the Action pushes with a deploy key that has write access, stored as the repo secret `ACTIVITY_DEPLOY_KEY`, and the "Protect main" ruleset lists Deploy keys as allowed to bypass. Keep it the only deploy key with write access, since the bypass covers all of them. To replace the key: make a new one with `ssh-keygen -t ed25519 -N "" -C github-activity -f ~/github-activity-key`, add the `.pub` half under Settings > Deploy keys with write access, put the private half in the secret, delete the old deploy key and both local files. It reads public repos only (no forks, no archived repos), takes commits I made or merged (a merged pull request shows its title), and leaves out bot commits, including its own. If GitHub doesn't answer, the run fails and the file keeps its last good data. The same run counts the pull requests merged in this repo and writes the number into the Built with AI page (`<span data-merged-count>`), so that page is up to a day behind. To refresh it by hand, run the workflow from the repo's Actions tab ("Run workflow"), or locally:

```bash
python3 design/build-github-activity.py public/github-activity.json public/built-with-ai/index.html --dry-run   # print only
```

GitHub pauses scheduled workflows in a repo that has had no commits for 60 days; if that happens, the Actions tab says so and has a button to turn it back on.

## Jump menu (Cmd+K)

`public/cmdk.js` opens a search box with Cmd+K on a Mac or Ctrl+K elsewhere, and jumps to the home page's sections (including What I build with and Lately on GitHub), the project, resume and accessibility pages, the apps, the resume PDF and my profiles. A small "Jump to" button in the bottom corner opens it too; it's hidden on phones and touch screens. Every page loads it with `<script src="/cmdk.js" defer></script>` before `</body>`, and it adds `public/cmdk.css` itself. To add a place to the menu, add a line to `ITEMS` at the top of `cmdk.js`; add the script tag to any new page.

## Hidden extras

Seven small games. Four are in `public/extras/main.js`; the not-found page's raid, the status page's fire drill and the final boss have files of their own. Every page loads `<script src="/extras/extras.js" defer></script>`, a few lines that start `main.js` once the page has finished loading, so the extras never slow a page down; `main.js` adds `extras.css` itself. Progress lives only in the visitor's browser (localStorage key `extras`), and nothing is sent anywhere.

- **Movie line hunt:** the movie lines in the copy turn into buttons that look like plain text. The list is `LINES` at the top of `main.js`, and each entry's words must match the page exactly, or that line can't be found. A line that a script writes later (the status page, the jump menu, the server map hint) is caught as it appears. 17 of the 20 lines count; the status page's all-down line, the contact box's "I'll be back" and `/contact/sent/` don't, because most visitors never see them. Finding all 17 unlocks `public/credits/` (kept out of search and the sitemap), which shows hints until then.
- **Achievements:** `ACH` in `main.js`. Pages, the jump menu, the terminal and the contact box are watched from `main.js`, so their own scripts need no changes. Another script can award one with `window.siteExtras.earn('id')`. The 404 page's `<body data-not-found>` marks it.
- **Churn the ocean:** an overlay on the Churn of Ages clip on the home page. Hold, then stir three circles; a mouse drags straight away; the knot button churns one turn per press.
- **Perfectly balanced:** the footer button. A random half of what's on screen sweeps away as dust (a mask on each piece plus a canvas of specks), and it all comes back after about 3.6 seconds, or straight away with Bring it back or Escape. With reduced motion, half the page just fades for a moment.
- **Hold the camp:** a 30-second asura raid on the not-found page, `public/extras/raid.js` and `raid.css`, loaded by `public/404.html`, whose `<section data-raid>` holds the board (the stylesheet is in its `<head>`, so nothing moves when the script arrives). Strike a side with the arrow keys, WASD or a tap when an asura crosses the dotted ring; green ones take two hits. Winning earns "Held the camp" and shows "You shall not pass.", movie line 15 (the terminal's `rm` reply has it too). The best score is kept in localStorage key `extras-raid`. It pauses when the tab is hidden or a box such as the jump menu opens.
- **Fire drill:** a pretend outage on the status page, `public/status/drill.js` and `drill.css`, with its markup in `<section id="fire-drill">` and `<dialog id="drill">` in `public/status/index.html`. "Break production" fires a mock alert, a pretend on-call chat and two choices, then a blameless postmortem, and earns "Put out the fire" when the box closes. Every reply is fixed text in the script: it calls no server or model and shows no real figures. The jump menu ("Break production (drill)") and the terminal (`sudo break production`) lead to it.
- **Svarbhanu, the final boss:** earning every achievement in `ACH` (counted from the list, so a new achievement raises the bar) shows a "Final boss unlocked" pop-up, a button on the Hidden extras shelf and one on `/credits/`. Only then does `main.js` load `public/extras/boss.js`, `boss.css` and `raid.css`, so no page pays for the fight before that. It runs in its own `<dialog>` on the Hold the camp board: Svarbhanu waits at a glowing side and charges at the pot of amrita; strike that side as he crosses the ring. Twelve strikes win; halfway he splits into Rahu and Ketu, who charge from opposite sides. Three lamps. The best winning time is kept in localStorage key `extras-boss`, and beating him fills in the "After the credits" line at the bottom of `/credits/`. `window.siteExtras.boss()` opens it (only once everything is earned). Start over on the shelf clears it too.

- **Read the source:** every page's source opens with a comment (right after `<!DOCTYPE html>`) where Vasuki, drawn in plain ASCII text, says hello, links this repo and tells source readers to type `vasuki` in the terminal. The terminal (`extra()` in `public/terminal.js`) answers it, though `help` doesn't list it, and awards "Read the source". `design/check-footers.py` keeps the comment the same on every page, the status page included; change it in `public/index.html` and paste it into the rest. Keep it ASCII with no double hyphens, which would end or break an HTML comment.

The footer line (`<p class="eggs" data-extras hidden>`) is part of the shared footer, so `design/check-footers.py` keeps it the same on every page; it stays hidden without JavaScript.

### Sound

Sound is off for every visitor until they turn it on. `public/extras/sound.js` adds a Sound switch (a toggle button with `aria-pressed`) to the end of that footer line, so the switch needs no change to the shared footer and, like the line, doesn't exist without JavaScript. The terminal's `sound`, `sound on` and `sound off` do the same. The choice is kept only in the visitor's browser (localStorage key `extras-sound`).

Every sound is made in the browser with the Web Audio API, so there are no audio files to download and the content policy needs no change. Even with sound on, a page stays silent until the visitor presses, taps or types something on it, so an achievement earned just by opening a page makes no sound. `/extras/extras.js` loads `sound.js` just before `main.js`. Other scripts ask for a sound with `window.siteSound.play('name')`, which does nothing while sound is off; the names and what each is for are in `SOUNDS` in `sound.js`. Today they cover achievements, movie lines, Perfectly balanced, churning the ocean, Hold the camp, the fire drill and the calendar's kites, dahi handi, Deepavali lamps and Holi colour.

## Calendar

On festival and fun days the site shows a small touch for the day: 40 moments a year, so something new turns up about every nine days (Indian festivals, New York and US days, engineer days, the four season turns and three birthdays). The plan, with each moment, its dates through 2030 and where the dates came from, is the "Site calendar 2027 to 2030" doc.

- `public/calendar/moments.js` is the one list of dates. Days that are the same every year use `on`, days worked out from the calendar use `rule` (`last-fri-07`, `4th-thu-11`, `day-256`), and festivals that follow the moon, and the season turns, carry `dates` per year. Festival dates follow the India calendar and widen to cover both days where sources differ by one.
- `public/calendar/today.js` is loaded by `/extras/extras.js` once the page has finished loading, on every page. It reads the visitor's own date in the browser (nothing is sent anywhere), sets the season's thin accent line under the header, and only on a moment's days loads `public/calendar/effects.js` and `effects.css`. Quiet days load nothing else.
- `effects.js` has one effect per moment. A greeting card sits at the bottom of the screen (fixed, so nothing on the page moves when it appears), folds down to its icons after 12 seconds, and its close button hides that day's touches for the rest of the visit. Everything else is drawn on top of the page too. With reduced motion every effect is drawn once and stays still.
- Seven achievements come from it, on their own days: Kite cutter (Sankranti), Pot breaker (Janmashtami), Lamp lighter (Deepavali), Time traveller (April Fools'), 0x100 (Programmers' Day), Regular and Full year (5 and 12 different calendar days, counted only in the visitor's browser, localStorage key `calendar-seen`).
- The terminal gets `today` and `calendar`, plus replies that only work on their day (`pi`, `love`, `use the force`, a 42 for any question on Towel Day, `moon`, `0x100`, `aoc`, a Kannada hello on Rajyotsava, and `books` on World Book Day, which lists the five books in `window.CAL_BOOKS` in `moments.js`).
- To preview a day, add `?moment=deepavali` (and `&day=2` for its second day) or `?date=2027-10-29` to any page. Previews don't earn achievements.

Add the next year's dates to `moments.js` and to `design/calendar-dates.txt` each year before Oct 1: the Calendar check (`.github/workflows/calendar.yml`, also every Monday) fails from then on if a moment has none, and on any pull request whose dates don't match that file. Run it by hand with:

```bash
node design/check-calendar.mjs
```

## Contact form

The Say hello section has a white "Send me a message" button. It opens the form (name, email, message) in a box, a `<dialog>`, which posts to `/api/contact`. Caddy forwards that to the small sender in `contact-sender/`, which checks it, keeps spam out (a hidden box bots fill in, a timer, per-visitor and daily limits) and emails it to me through Brevo, with the visitor's address as Reply-To. When it's sent, the box says so and closes itself after 3 seconds; problems show under each field.

Without JavaScript the button is a plain link to `public/contact/` (`/contact/`), a page with the same form, and the browser lands on `public/contact/sent/` or `public/contact/not-sent/` (both `noindex`, not in the sitemap).

Merging publishes the form itself, but the sender is a container that needs a one-time setup on the server, and a rebuild when its folder changes: see `contact-sender/README.md`. Until it runs, the form says it couldn't send and points to LinkedIn.

## Demo clips

The Hold'em and Churn of Ages cards each show a short, muted, looping clip (Hold'em: the Coach being switched on at a practice table, then a private table with chat; Churn of Ages: a raid on the asura camp) in `public/clips/`: a VP9 `.webm`, an H.264 `.mp4` for browsers without VP9, and a `.webp` still that shows first. They were recorded from local copies of the two games with a test player, never the live sites. A clip loads only when its card comes near the screen, pauses off screen, has a Pause button, and stays on the still picture for visitors who have reduced motion turned on until they press Play.

Both files must be 4:2:0 colour (`-pix_fmt yuv420p`, VP9 profile 0 for the `.webm`): iPhones play nothing else and show a black box instead. Check with `ffprobe public/clips/<name>.webm`. To replace one, keep it 16:9 (960 x 540 or 800 x 450), silent and small (each is under 300 KB), for example:

```bash
ffmpeg -i recording.mp4 -an -vf "scale=800:450,fps=24" -c:v libvpx-vp9 -profile:v 0 -pix_fmt yuv420p -b:v 0 -crf 44 -row-mt 1 public/clips/holdem-hand.webm
ffmpeg -i recording.mp4 -an -vf "scale=800:450,fps=24" -c:v libx264 -preset veryslow -crf 27 -pix_fmt yuv420p -movflags +faststart public/clips/holdem-hand.mp4
ffmpeg -ss 10 -i recording.mp4 -frames:v 1 -vf scale=800:450 -c:v libwebp -quality 75 public/clips/holdem-hand.webp
```

## Built with AI page

`public/built-with-ai/index.html` (served as `/built-with-ai/`, linked from the "Are you watching closely?" card on the home page, the footer, the Cmd+K menu, the terminal's `making` command and the AI Agents write-up) shows how I direct this site and build it with Claude: the five steps from asking to merging, the About page's maps from question to live with my own messages, what I changed or cut, and what broke. It's plain HTML with no script of its own; its styles are in `public/built-with-ai/built.css`, on top of `/projects/project.css`. The dates, times and stories come from this repo's pull requests and the chat they were built in, so keep any new one to what those show. The card's title is a movie line in the hunt, so its words must match `LINES` in `public/extras/main.js`.

## Server map page

`public/server-map/index.html` (served as `/server-map/`, linked from the card under the app cards on the home page, from the footers' small print and from the Cmd+K menu) is a map of the one server behind this site and both apps: Caddy in front, every Docker container of Hold'em, Churn of Ages and the contact sender, the outside services they use, and the timers for deploys, weather and uptime. Tapping a box lights up what it connects to and opens a short description; the "Follow a path" buttons walk through a few requests step by step. The boxes and paths are a list in `public/server-map/how.js`, styled by `how.css` on top of `/projects/project.css`. The facts come from each repo's production compose file and server-edge, so when a container is added or removed there, update the list and the counts on the page. It names no ports, addresses, versions or settings, on purpose. It was first called How it's built: `public/how-its-built/index.html` only sends old links on to `/server-map/`.

The home page's card for it ("One server to run them all, and in the containers bind them") has a small sketch of the server whose pink dots move only while the card is on screen, and never for visitors who ask for reduced motion.

## Terminal mode and the console note

### Terminal Challenge

Type `challenge` in the terminal or select its quick command to start three
rounds. Follow each clue and submit the command you think it describes. Use
`hint` to reveal the answer or `challenge exit` to leave. Commands accept
capitalization and surrounding whitespace. Answers are checked without running
their usual actions, including `xray`. Incorrect answers can be retried.

Typing `challenge` during a round keeps your current progress. Closing and
reopening the terminal resumes the same round. Completing or exiting returns
the terminal to normal commands. Progress lives only in the current page's
memory and resets on navigation or reload. The help output lists the challenge
and hint commands, and the command buttons and on-screen input work with touch.

### Terminal opening and commands

`public/terminal.js` (with `public/terminal.css`) is a small command line on every page. Visitors open it with the backtick key, the `>_` button in the bottom corner, "Open the terminal" in the Cmd+K menu, or Terminal in the footer. The corner button shows the backtick key on devices with a keyboard (the Cmd+K row shows it too), a tip on hover or keyboard focus ("Open the terminal (try help)", which Escape hides), and a small pink dot until the terminal has been opened once in that browser (localStorage key `term-seen`; nothing is sent anywhere). On phones it stays a plain circle with no key or tip. If the button's width changes, move `.cmdk-hint`'s `right` in `public/cmdk.css` to match. Commands are in `COMMANDS` near the top of the file; a few extra replies that `help` doesn't list are in `extra()`. The same file prints a short hello in the browser's developer console, at its end. Like everything else here it loads only this site's own files, so the content policy needs no change.

## Decision logs and engineering README

The three project write-ups have a **Why this choice?** section at
`/projects/texas-holdem-poker/#decision-log`,
`/projects/churn-of-ages/#decision-log` and
`/projects/ai-agents/#decision-log`. Each native disclosure records context,
decision, alternative and trade-off. The alternative is a comparison unless
the source documents a historical choice. Update the record and its source
link when the implementation changes. The styles live in
`public/decision-log.css` and the X-ray descriptions in `public/xray/pages.js`.

Source references include the poker repository's
[architecture](https://github.com/sanath-upadhya/texas-hold-em-poker/blob/master/docs/architecture.md)
and [engine](https://github.com/sanath-upadhya/texas-hold-em-poker/tree/master/backend/holdem-engine),
[Churn's README](https://github.com/sanath-upadhya/churn-of-ages/blob/main/README.md)
and [raid rules](https://github.com/sanath-upadhya/churn-of-ages/blob/main/rules/src/main/java/com/churnofages/rules/raid/RaidRules.java),
and the [AI Agents repository](https://github.com/sanath-upadhya/ai-agents).
The individual records link to their relevant sources.

`public/readme/index.html` serves **My Engineering Principles** at `/readme/`.
Its five sections cover reviews, verification, post-mortems, architecture and
documentation. Update the examples against the project write-ups and the
[build notes](/built-with-ai/) when those change. The page uses the shared
project styles and footer, with light-band text styled in `public/readme/readme.css`.
It is linked from the footer, the "Read how I work" link on the home page's "Are you watching closely?" card and the terminal's `readme` command, and listed in Cmd+K, the sitemap and X-ray Mode.

With the local server and optional Playwright setup in
`visual-baseline/README.md`, run

```bash
python3 design/check-footers.py
node design/check-calendar.mjs
NODE_PATH="$(npm root -g)" node design/check-xray-projects.mjs
NODE_PATH="$(npm root -g)" node design/check-xray-site.mjs
NODE_PATH="$(npm root -g)" node design/check-decision-logs.mjs
git diff --check
```

Run the offline link check above after changing links. The calendar check
requires a path without URL-encoded spaces on affected Node installations.


## Production post-mortems

The static page at `public/post-mortems/index.html` is served at
`/post-mortems/`. Its case studies link directly to `#texas-holdem` and
`#churn-of-ages`. Scoped styles live in `public/post-mortems/post-mortems.css`.

Maintain the timelines in the HTML using dated list items. Link public records
beside verified events and distinguish publication, merge and deployment times.
Keep unknowns explicit. Update the corresponding project links and X-ray
entries if section IDs change.

The poker sources are [PR #107](https://github.com/sanath-upadhya/texas-hold-em-poker/pull/107),
[PR #114](https://github.com/sanath-upadhya/texas-hold-em-poker/pull/114),
[PR #115](https://github.com/sanath-upadhya/texas-hold-em-poker/pull/115) and
the [release history](https://github.com/sanath-upadhya/texas-hold-em-poker/releases).
The Churn sources are [Churn PR #16](https://github.com/sanath-upadhya/churn-of-ages/pull/16),
[Churn PR #29](https://github.com/sanath-upadhya/churn-of-ages/pull/29),
[Hold'em PR #133](https://github.com/sanath-upadhya/texas-hold-em-poker/pull/133) and
[Hold'em PR #134](https://github.com/sanath-upadhya/texas-hold-em-poker/pull/134), with their
commit messages. The repos don't show when the fix reached the server, when the first backup
worked or whether any data was at risk, so the page says so instead of guessing.

Run `python3 design/check-footers.py`, `node design/check-calendar.mjs`,
the link check above, and `node design/check-xray-projects.mjs` against the
local server described in `visual-baseline/README.md`. Run
`node design/check-post-mortems.mjs` with the same Playwright setup.


## Interactive labs

Three client-side browser simulations live under `public/labs/`, sharing scoped
styles in `public/labs/labs.css` (using `.lab-*` and `.labs-*` prefixes so
global styles in `public/index.html` and `public/projects/project.css` stay
untouched):

- `/labs/ptp/` (`public/labs/ptp/index.html`, `ptp.js`): IEEE 1588 Precision
  Time Protocol clock-sync simulation inspired by Cisco Nexus PTP work, with
  drift, jitter, asymmetric path delay and hardware/software timestamping controls.
- `/labs/ecosystem/` (`public/labs/ecosystem/index.html`, `ecosystem.js`): live
  neuroevolution predator-prey simulation adapted from `predator-prey-nn`, with
  population curves, obstacle drawing and a click-to-inspect neural network panel.
- `/labs/double-ratchet/` (`public/labs/double-ratchet/index.html`, `ratchet.js`):
  Signal Double Ratchet visualizer adapted from `double-ratchet` using native
  browser `crypto.subtle` (ECDH P-256, HKDF, AES-GCM), manual packet holding and
  chain-key compromise recovery.

The homepage links to all three in the `#labs` band below Apps, `/experience/`
links the Cisco entry to `/labs/ptp/`, and `public/cmdk.js`, `public/terminal.js`,
`public/sitemap.xml` and the sitewide footer include all three pages.

## AI lab

`/ai-lab/` (`public/ai-lab/index.html`, `ail.css`, `ail.js`) shows real runs of the agents in
[ai-agents](https://github.com/sanath-upadhya/ai-agents) on four local models, recorded on my Mac
with that repo's `lab/run-all.sh` on Dec 26, 2026. It has three parts: a leaderboard from
model-eval's `results.json` (plus a bug-by-bug grid), a table of every agent run that opens a
replay of its timed steps and its unedited answer, and a swarm graph that replays the PR review
swarm and the research swarm with their real timings, sped up.

Nothing on the page is typed by hand. `design/build-ai-lab.py` reads the lab results (from a
checkout of the ai-agents results branch) and rewrites the blocks between `<!-- ail:NAME -->` and
`<!-- /ail:NAME -->` in the page, plus `public/ai-lab/runs/*.json` (one per run, fetched when a
visitor opens it) and `public/ai-lab/graphs.json`. After a new lab run, run the script again with
the new folders and commits (its docstring has the command). The leaderboard, the run table and the
swarm timings are plain HTML, so they work without JavaScript; the replays need it. Styles use the
`ail-` prefix. Linked from the AI Agents card on the home page, the footer, the jump menu, the
sitemap and the terminal (`ailab`).

## Agent control plane page

`/agent-control-plane/` (`public/agent-control-plane/index.html`, `replay.css`, `replay.js`)
is the public, read-only showcase of the agent control plane in
[ai-agents](https://github.com/sanath-upadhya/ai-agents/tree/main/control-plane): an
architecture write-up plus a replay of one finished run — tree, spans, approvals, budget and
audit events — rendered in the browser from `public/agent-control-plane/replay.json`. Nothing
on the page executes an agent and there is no backend; execution stays on my Mac.

The bundle is exported by the localhost console (`GET /api/runs/<id>/replay`, or "Export
replay" in the run detail) by allowlist: no command, paths, logs, prompts, secret names or
operator identity, and the exporter refuses to emit anything its scrub-check flags. The
committed bundle is currently a **labelled sample** (`"sample": true`, generated through the
real exporter from a fake swarm tree) so the page can be checked end to end; the page says so
until a real bundle replaces it. To publish a real run: export it on the Mac, replace
`public/agent-control-plane/replay.json`, run `python3 design/check-replay.py`, and open a PR.

`design/check-replay.py` is the second, independent scrub-check on the committed bundle
(schema, sample labelling, forbidden keys, secret/path/email/IP patterns). It runs by hand
today; to run it in CI, copy `design/replay-workflow.yml` to `.github/workflows/replay.yml`
through the GitHub web UI (Add file → Create new file, name it exactly that, paste the
template, commit on a branch and open a PR, or commit to `main` if the ruleset allows the
owner). Styles use the `acp-` prefix. Linked from the AI Agents card on the home page, the
footer and the sitemap.
