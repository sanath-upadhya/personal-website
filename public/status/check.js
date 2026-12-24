// The site's one up-or-down checker, used by the Live dots on the home page's app cards and by
// the /status/ page. It asks this site's own server: /status/poker and /status/churn are answered
// by Caddy (caddy/sites/personal-site.caddy in server-edge), which asks each app's health check
// and replies only {"status":"up"} or {"status":"down"}. So nothing leaves this site and the
// content policy needs no change.
//
// Each function resolves to 'up', 'down', or null when there was no clear answer within 8
// seconds (for example the visitor's own connection dropped). Callers treat null as "couldn't
// check", never as down.
(() => {
  const ask = (url, method) => {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 8000);
    return fetch(url, {method, cache: 'no-store', signal: stop.signal})
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  };
  window.siteStatus = {
    // An app, by its route on this site, like '/status/poker'.
    app: url => ask(url, 'GET')
      .then(r => r && r.ok ? r.json() : null)
      .catch(() => null)
      .then(a => a && (a.status === 'up' || a.status === 'down') ? a.status : null),
    // This website itself: a fresh request for a small file it always serves.
    self: () => ask('/robots.txt', 'HEAD').then(r => r && r.ok ? 'up' : null)
  };
})();
