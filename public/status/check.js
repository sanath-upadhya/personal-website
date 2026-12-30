// The site's one up-or-down checker, used by the Live dots on the home page's app cards and by
// the /status/ page. It asks this site's own server: /status/poker, /status/churn, /status/cricket
// and /status/mind are answered by Caddy (caddy/sites/personal-site.caddy in server-edge), which
// asks each app's health check
// and replies only {"status":"up"} or {"status":"down"}. So nothing leaves this site and the
// content policy needs no change.
//
// App controls: /api/apps/state (app-switch in server-edge, through Caddy) says which apps Sanath
// has switched off on purpose. Those resolve to 'off' (shown as Offline), not 'down'. If the
// switch can't be reached, nothing counts as off and the plain checks decide.
//
// Each function resolves to 'up', 'down', 'off' (an app only), or null when there was no clear
// answer within 8 seconds (for example the visitor's own connection dropped). Callers treat null
// as "couldn't check", never as down.
(() => {
  const ask = (url, method) => {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 8000);
    return fetch(url, {method, cache: 'no-store', signal: stop.signal})
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  };
  // Asked once however many apps are checked, until refresh() (the status page's later checks).
  let switches = null;
  const switched = () => {
    if (!switches) {
      switches = ask('/api/apps/state', 'GET')
        .then(r => r && r.ok ? r.json() : null)
        .catch(() => null)
        .then(s => s && s.apps && typeof s.apps === 'object' ? s.apps : {});
    }
    return switches;
  };
  window.siteStatus = {
    // An app, by its route on this site, like '/status/poker'.
    app: url => Promise.all([
      switched(),
      ask(url, 'GET')
        .then(r => r && r.ok ? r.json() : null)
        .catch(() => null)
        .then(a => a && (a.status === 'up' || a.status === 'down') ? a.status : null)
    ]).then(([off, state]) => off[url.split('/').pop()] === 'off' ? 'off' : state),
    // Ask App controls again on the next check.
    refresh: () => { switches = null; },
    // This website itself: a fresh request for a small file it always serves.
    self: () => ask('/robots.txt', 'HEAD').then(r => r && r.ok ? 'up' : null)
  };
})();
