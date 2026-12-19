# sanathupadhya.com

My personal website: one static page, no build step.

- `public/` is everything the site serves. Edit `public/index.html` and open it in a browser to check it.
- It's served by the Caddy that runs with my Hold'em app on the VPS (`infra/caddy/Caddyfile` in `texas-hold-em-poker`), which reads this folder from `/opt/personal-website/public`.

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

The repo is private, so the clone needs a GitHub login with access (a deploy key or a token). Point `sanathupadhya.com` and `www.sanathupadhya.com` at the VPS in DNS (an A record, DNS only, like `poker`), then deploy the Hold'em release that has the Caddy change.
