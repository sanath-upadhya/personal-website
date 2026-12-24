# sanathupadhya.com

My personal website: static pages, no build step.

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

## Search engines

- `public/robots.txt` lets every search engine crawl the site and points them to `public/sitemap.xml`, which lists the home page, the resume page and the project pages. Add a new page there too.
- `public/index.html` has the page title, description and canonical address, plus JSON-LD (the `application/ld+json` block) that tells Google who the page is about and links your LinkedIn, GitHub and X. If any of those links or your job title change, update them there too.
- To see how Google reads the site, use Google Search Console (add the site, submit `https://sanathupadhya.com/sitemap.xml`) and Google's Rich Results Test for the JSON-LD.

## Project pages

Each app has a write-up page at `public/projects/<name>/index.html` (served as `/projects/<name>/`), linked from its card's "How I built it" button. They share `public/projects/project.css`, which copies the home page's colours, font and layout. The facts on them come from each app's own repo (README, docs and history), so update a page when an app changes a lot.

## Accessibility page

`public/accessibility/index.html` (served as `/accessibility/`, linked from the footer's small print) says how the site works with a keyboard, screen readers, reduced motion, contrast and zoom, and lists what doesn't work yet. Everything on it was checked against the site, so when a change adds or removes one of those things (a new animation, a picture, new colours), update the matching line and the "Last reviewed" month.

## Not-found page

`public/404.html` is what visitors see at an address that isn't on the site (a typo, an old link). Caddy serves it with a real 404 status (`handle_errors` in `caddy/sites/personal-site.caddy` in `server-edge`). It's marked `noindex` and stays out of `public/sitemap.xml`. It can show at any depth, like `/projects/typo/`, so its links and files use absolute paths (`/…`).

## Live dots on the app cards

The Hold'em and Churn of Ages cards show Live or Down from a check the page makes when it loads. It asks this site's own server, `/status/poker` and `/status/churn`, which Caddy answers by asking each app's health check (`caddy/sites/personal-site.caddy` in `server-edge`). The answer is only `{"status":"up"}` or `{"status":"down"}`, so the page learns nothing else about the servers and needs no change to its content policy. If there's no answer within 8 seconds, or any other answer, the card stays as plain "Live" with no dot, as before the check existed. The check itself is `public/status/check.js`, shared with the status page below.

## Status page

`public/status/index.html` (served as `/status/`, linked from the footers' small print) shows Up, Down or Couldn't check for Hold'em, Churn of Ages and this site, with the time of the last check. The visitor's browser checks when the page opens, every minute while the tab is on screen, and on "Check again". It uses the same checker as the card dots, `public/status/check.js`: the apps through `/status/poker` and `/status/churn`, and the site itself with a fresh request for `/robots.txt`. "Couldn't check" (no clear answer in 8 seconds) is never shown as Down, since it's usually the visitor's own connection.

`/status/poker` and `/status/churn` are Caddy routes in `server-edge`, not files, so don't add files with those names here. To add an app, add its route in `caddy/sites/personal-site.caddy` there, then a row here and a `data-status` on its card.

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
