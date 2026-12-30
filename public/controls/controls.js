// App controls (/controls/): the owner's switch for the four apps on the server. The page is plain
// files; the switching is done by app-switch on the server (server-edge repo, app-switch/), which
// Caddy forwards /api/apps to. Every request but the public /api/apps/state carries the owner's
// token as `Authorization: Bearer ...`; app-switch checks it and refuses an address after five
// wrong ones. The token is kept in this tab's sessionStorage only, never in a cookie or on disk,
// and Sign out forgets it. Everything shown is built with textContent, never innerHTML.
(() => {
  const KEY = 'app-controls-token';
  const $ = id => document.getElementById(id);
  const out = $('ac-out'), inn = $('ac-in'), form = $('ac-sign'), field = $('ac-token');
  const err = $('ac-token-err'), go = $('ac-sign-go'), list = $('ac-apps'), ask = $('ac-ask');
  const words = {on: 'Running', off: 'Switched off', starting: 'Starting', stopping: 'Stopping', down: 'Not running', unknown: "Couldn't check"};
  let timer = null, pending = null, signedIn = false;

  const token = () => { try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const keep = t => { try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch (e) { /* private mode */ } };

  const call = (path, method = 'GET') => fetch(path, {
    method, cache: 'no-store', credentials: 'omit',
    headers: {Authorization: 'Bearer ' + token(), Accept: 'application/json'}
  }).then(r => r.json().catch(() => ({})).then(body => ({code: r.status, body})))
    .catch(() => ({code: 0, body: {}}));

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const gib = b => (b / 1073741824).toFixed(1);

  const when = iso => {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const day = new Date(d); day.setHours(0, 0, 0, 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const time = d.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
    const diff = Math.round((today - day) / 86400000);
    if (diff === 0) return 'Today ' + time;
    if (diff === 1) return 'Yesterday ' + time;
    return d.toLocaleDateString([], {month: 'short', day: 'numeric'}) + ', ' + time;
  };

  const logLine = e => {
    const name = {poker: "Texas Hold'em Poker", churn: 'Churn of Ages', cricket: 'Cricket Predictor', mind: 'Mind Palace'}[e.app] || e.app;
    if (e.result === 'stopped') return 'You switched off ' + name;
    if (e.result === 'health check passed') return 'You switched on ' + name;
    if (e.result === 'started outside App controls') return name + ' was started again by a deploy';
    if (e.result.startsWith('started, but')) return 'You switched on ' + name + ", but it hasn't answered its health check yet";
    if (e.result.startsWith('failed')) return "Couldn't switch " + (e.what === 'on' ? 'on ' : 'off ') + name;
    return name + ': ' + e.result;
  };

  const showSignIn = message => {
    signedIn = false;
    clearTimeout(timer);
    inn.hidden = true;
    out.hidden = false;
    err.hidden = !message;
    err.textContent = message || '';
    if (message) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
  };

  const row = a => {
    const li = el('li');
    li.dataset.app = a.id;
    const busy = a.state === 'starting' || a.state === 'stopping';
    // data-on: what the button does next (1 = it's on, so the button switches it off).
    li.dataset.on = a.state === 'off' || a.state === 'down' || a.state === 'starting' ? '0' : '1';
    if (busy) li.dataset.busy = a.state;
    if (a.state === 'down' || a.state === 'unknown') li.dataset.down = '';
    const name = el('div', 'ac-name');
    name.append(el('b', null, a.name), el('span', null, a.host));
    const use = el('div', 'ac-use');
    const state = el('span', 'ac-state');
    const dot = el('i', 'dot'); dot.setAttribute('aria-hidden', 'true');
    state.append(dot, el('span', 'w', words[a.state] || a.state));
    use.append(state, el('span', 'ac-ram', a.state === 'on' || busy ? gib(a.memory) + ' GiB' : '0.0 GiB'));
    const b = el('button', 'btn ac-go', busy ? (a.state === 'starting' ? 'Starting…' : 'Stopping…') : (li.dataset.on === '1' ? 'Switch off' : 'Switch on'));
    b.type = 'button';
    b.disabled = busy || a.state === 'unknown';
    b.setAttribute('aria-label', b.textContent + ' ' + a.name);
    b.addEventListener('click', () => {
      if (li.dataset.on === '1') {
        pending = a;
        ask.querySelector('[data-n]').textContent = a.name;
        ask.showModal();
      } else switchApp(a, 'start');
    });
    li.append(name, use, b);
    if (busy) {
      const note = el('p', 'ac-busynote', a.state === 'starting'
        ? 'Starting its containers, then waiting for its health check to answer before it shows Running.'
        : 'Asking it to stop cleanly. Its data stays as it is.');
      note.setAttribute('role', 'status');
      li.append(note);
    } else if (a.state === 'down') {
      li.append(el('p', 'ac-busynote', 'It stopped without a switch from here, so the home page shows it as Down. Switch on starts it again.'));
    }
    if (a.problem) li.append(el('p', 'ac-problem', a.problem));
    return li;
  };

  const render = data => {
    const focusApp = document.activeElement && document.activeElement.closest && document.activeElement.closest('#ac-apps li');
    const keepFocus = focusApp && focusApp.dataset.app;
    list.replaceChildren(...data.apps.map(row), (() => {
      const li = el('li', 'ac-fixed');
      const name = el('div', 'ac-name');
      name.append(el('b', null, 'This website'), el('span', null, 'sanathupadhya.com'));
      const use = el('div', 'ac-use');
      use.append(el('span', 'ac-state ac-always', 'Always on'));
      li.append(name, use, el('span', 'ac-why', "Can't be switched off from here, since this page runs on it."));
      return li;
    })());
    if (keepFocus) {
      const b = list.querySelector(`li[data-app="${keepFocus}"] .ac-go`);
      if (b && !b.disabled) b.focus();
    }
    const mem = $('ac-mem');
    if (data.server && data.server.total > 0) {
      const apps = data.apps.reduce((n, a) => n + (a.state === 'on' || a.state === 'stopping' || a.state === 'starting' ? a.memory : 0), 0);
      const other = Math.max(0, data.server.used - apps);
      const bar = $('ac-bar');
      const part = (cls, bytes) => { const i = el('i', cls); i.style.setProperty('--w', (bytes / data.server.total * 100) + '%'); return i; };
      bar.replaceChildren(...data.apps.map(a => part('m-' + a.id, a.state === 'on' || a.state === 'stopping' || a.state === 'starting' ? a.memory : 0)), part('m-other', other));
      $('ac-mem-used').textContent = gib(data.server.used);
      $('ac-mem-total').textContent = gib(data.server.total);
      mem.hidden = false;
    } else mem.hidden = true;
    const log = $('ac-log');
    log.replaceChildren(...data.log.map(e => {
      const li = el('li');
      const t = el('time', null, when(e.at)); t.dateTime = e.at;
      li.append(t, ' ', logLine(e));
      return li;
    }));
    $('ac-log-none').hidden = data.log.length > 0;
  };

  const load = () => {
    clearTimeout(timer);
    return call('/api/apps').then(({code, body}) => {
      if (code === 401) { keep(''); showSignIn('Your sign-in has ended. Please sign in again.'); return; }
      if (code === 429) { keep(''); showSignIn(locked(body)); return; }
      const reach = $('ac-reach');
      if (code !== 200 || !Array.isArray(body.apps)) {
        reach.hidden = !signedIn;
        if (!signedIn) { showSignIn("I can't reach the switch on the server right now. Please try again in a minute."); return; }
        timer = setTimeout(load, 30000);
        return;
      }
      reach.hidden = true;
      signedIn = true;
      out.hidden = true;
      inn.hidden = false;
      render(body);
      // Every 3 seconds while an app is starting or stopping, otherwise every 30 while the tab is open.
      const busy = body.apps.some(a => a.state === 'starting' || a.state === 'stopping');
      if (!document.hidden) timer = setTimeout(load, busy ? 3000 : 30000);
    });
  };

  const locked = body => {
    const mins = Math.max(1, Math.ceil((body.retryAfter || 900) / 60));
    return `Too many wrong tokens from your network. Sign in is paused here for ${mins} minute${mins === 1 ? '' : 's'}.`;
  };

  const switchApp = (a, action) => {
    call(`/api/apps/${a.id}/${action}`, 'POST').then(({code, body}) => {
      if (code === 401) { keep(''); showSignIn('Your sign-in has ended. Please sign in again.'); return; }
      if (code === 429) { keep(''); showSignIn(locked(body)); return; }
      if (code !== 202 && code !== 409) {
        $('ac-reach').hidden = false;
      }
      load();
    });
  };

  ask.querySelector('[data-yes]').addEventListener('click', () => {
    ask.close();
    if (pending) switchApp(pending, 'stop');
    pending = null;
  });
  ask.querySelector('[data-no]').addEventListener('click', () => { ask.close(); pending = null; });
  ask.addEventListener('close', () => { pending = null; });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const t = field.value.trim();
    if (!t) { showSignIn('Please type your owner token.'); field.focus(); return; }
    go.setAttribute('aria-busy', 'true');
    keep(t);
    call('/api/apps').then(({code, body}) => {
      go.removeAttribute('aria-busy');
      if (code === 200) { field.value = ''; load().then(() => { if (signedIn) $('ac-apps-h').focus(); }); return; }
      keep('');
      if (code === 401) {
        const left = body.triesLeft;
        showSignIn(left > 0 ? `That token didn't work. ${left} ${left === 1 ? 'try' : 'tries'} left from your network, then sign in pauses for 15 minutes.`
          : 'That token didn\'t work. Sign in is paused here for 15 minutes.');
      } else if (code === 429) showSignIn(locked(body));
      else showSignIn("I can't reach the switch on the server right now. Please try again in a minute.");
      field.select();
    });
  });

  $('ac-signout').addEventListener('click', () => { keep(''); showSignIn(''); field.focus(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && signedIn) load(); });

  if (token()) load(); else showSignIn('');
})();
