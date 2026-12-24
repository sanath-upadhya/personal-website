# contact-sender

The contact form on sanathupadhya.com (the Say hello section of `public/index.html`) posts to
`/api/contact`. Caddy (`caddy/sites/personal-site.caddy` in the `server-edge` repo) forwards that
to this small Java app on `127.0.0.1:3300`, which checks the message and emails it to me through
Brevo's transactional API.

Plain Java 21: the JDK's own HTTP server and HTTP client, no framework and no runtime
dependencies. It runs in about 25 MB of memory (the container is capped at 128 MB).

## What it sends

- **From** the fixed sender in the settings (a sender Brevo has verified), **to** my inbox from the
  settings. Neither address is in this repository.
- **Reply-To** the visitor's address, once it has passed the checks, so Reply answers them.
- Subject "Website message from *name*", and a plain-text body with their name, address and
  message. Nothing they type becomes HTML or a mail header.

## How it keeps spam and abuse out

- A hidden "website" box that people never see or fill in (bots fill in every box).
- The page's script reports how long the form was open; under 3 seconds is a bot.
- Each visitor: 3 messages in 10 minutes and 10 a day (IPv6 counted by /64). Everyone together:
  `DAILY_LIMIT` a day (30 by default), so a flood can't use up Brevo's daily allowance, which
  Hold'em and Churn of Ages need for their sign-up codes.
- The same message twice in a day is sent once.
- Limits on each field (name 80, message 10 to 4,000 characters, at most 3 links), line breaks
  refused in the name and address, and Caddy refuses posts over 16 KB.
- Only the site's own page can post (the browser's `Origin` must be `ALLOWED_ORIGIN`).

Bots that trip the hidden box, the timer or the duplicate check are told "sent", so they learn
nothing. The log has one line per post (`sent`, `invalid email`, `refused slow-down`,
`dropped honeypot` …) and never anyone's address, name or words. The limits live in memory, so a
restart resets them.

## First-time setup on the server

1. **A Brevo API key just for this form.** In Brevo, SMTP & API, API keys, create a key named
   something like `sanathupadhya.com contact form`. A separate key can be revoked without touching
   Hold'em or Churn of Ages.
2. **The settings file**, outside git, readable by root only:

   ```bash
   sudo install -m 600 /opt/personal-website/contact-sender/contact-sender.env.example /etc/contact-sender.env
   sudo nano /etc/contact-sender.env    # fill in BREVO_API_KEY and CONTACT_TO
   ```

   `SENDER_EMAIL` must be a sender Brevo has verified. `no-reply@poker.sanathupadhya.com` works
   today. For mail that comes from the site's own name, add `sanathupadhya.com` as a domain in
   Brevo (Senders, Domains, with its DNS records in Cloudflare) and a sender such as
   `hello@sanathupadhya.com`, then change `SENDER_EMAIL` and restart.
3. **Check port 3300 is free** (`sudo ss -ltnp | grep 3300` prints nothing), then build and start:

   ```bash
   cd /opt/personal-website/contact-sender
   sudo docker compose up -d --build
   sudo docker compose ps        # "healthy" after about 30 seconds
   ```

   The first build downloads Maven's plugins and takes a few minutes; the tests run inside it.
4. **Try it.** Send yourself a message from the form on the site, then check the log:

   ```bash
   sudo docker compose logs --tail 20
   ```

   - `sent`: check your inbox (and the spam folder the first time).
   - `brevo refused status=401 … unrecognised IP`: Brevo blocks API keys from addresses it doesn't
     know. Add the server's IP under Security, Authorised IPs in Brevo, or switch the blocking off.
   - `brevo refused status=400 … sender`: `SENDER_EMAIL` isn't a verified sender.

   To try the form without any mail going out, set `DRY_RUN=true`, run
   `sudo docker compose up -d` and watch for `dry run: would send` in the log.

## After a change to this folder

Merging deploys the page itself within a minute, but not this container. On the server:

```bash
cd /opt/personal-website/contact-sender && sudo docker compose up -d --build
```

After changing `/etc/contact-sender.env`, `sudo docker compose up -d` (no `--build`) picks it up.

## Locally

```bash
cd contact-sender
mvn verify                      # the tests use a stand-in for Brevo; nothing is ever sent
DRY_RUN=true CONTACT_TO=me@example.com SENDER_EMAIL=no-reply@example.com \
  ALLOWED_ORIGIN=http://localhost:8000 java -jar target/contact-sender.jar
```
