# sanathupadhya.com

My personal website: one static page, no build step.

- `public/` is everything the site serves. Edit `public/index.html` and open it in a browser to check it.
- It's served by the Caddy on the VPS (`caddy/sites/personal-site.caddy` in my `server-edge` repo, checked out at `/opt/server-edge`), which reads this folder from `/opt/personal-website/public`.

## Publish a change

On the server:

```bash
cd /opt/personal-website && git pull
```

Caddy serves the new files at once; nothing needs restarting.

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

The Resume (PDF) buttons open `public/sanath-upadhya-resume.pdf`. To change it, edit the text in `design/build-resume.py` and rebuild (needs `pip install python-docx`, LibreOffice and the Carlito font), then check it is still one page:

```bash
python3 design/build-resume.py /tmp/resume && cp /tmp/resume/sanath-upadhya-resume.pdf public/
```

## Search engines

- `public/robots.txt` lets every search engine crawl the site and points them to `public/sitemap.xml`, which lists the one page.
- `public/index.html` has the page title, description and canonical address, plus JSON-LD (the `application/ld+json` block) that tells Google who the page is about and links your LinkedIn, GitHub and X. If any of those links or your job title change, update them there too.
- To see how Google reads the site, use Google Search Console (add the site, submit `https://sanathupadhya.com/sitemap.xml`) and Google's Rich Results Test for the JSON-LD.
