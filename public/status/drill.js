/* Fire drill on the status page: a pretend outage that runs only in this browser, one of the
   hidden extras. "Break production" opens a box (<dialog id="drill">) where a mock alert fires,
   you acknowledge it, a pretend on-call chat asks what to do, and choosing well fixes it. Wrong
   choices get a fixed, playful answer and add 30 pretend seconds. It ends with a short blameless
   postmortem and the "Put out the fire" achievement. Every message is written below; it calls
   nothing, asks no server or model, and shows nothing about the real servers. The numbers are
   made up and the graph has none.

   status/index.html has the markup in <section id="fire-drill"> and the dialog, links
   /status/drill.css in its <head> and loads this file with <script src="/status/drill.js" defer>.
   The .dr-js class it adds swaps the "needs JavaScript" line for the button. */
(() => {
  'use strict';
  const sec = document.getElementById('fire-drill');
  const open = document.getElementById('drill-open');
  const dlg = document.getElementById('drill');
  if (!sec || !open || !dlg) return;
  sec.classList.add('dr-js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const log = dlg.querySelector('.dr-log');
  const picks = dlg.querySelector('.dr-picks');
  const alertEl = dlg.querySelector('.dr-alert');
  const stateEl = dlg.querySelector('.dr-state');
  const clock = dlg.querySelector('.dr-clock');
  const graph = dlg.querySelector('.dr-graph');
  const pm = dlg.querySelector('.dr-pm');
  // small sounds, only if the visitor turned sound on (/extras/sound.js)
  const snd = (n) => window.siteSound && window.siteSound.play(n);
  let t0 = 0, penalty = 0, wrong = 0, tick = 0, run = 0, timers = [], fixed = false;

  const PEOPLE = {
    bot: ['Watchdog', 'bot', 'w'],
    you: ['You', 'on call', 'y'],
    nandi: ['Nandi', 'player support', 'n'],
    asura: ['Asura rival', 'game bot', 'a'],
  };
  const wait = (ms) => new Promise((r) => { const id = setTimeout(r, reduce ? 0 : ms); timers.push(id); });
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function elapsed() { return (performance.now() - t0) / 1000 + penalty; }
  async function msg(who, text, ms = 750) {
    const me = run;
    if (!reduce) {
      const typing = document.createElement('li');
      typing.className = 'dr-typing'; typing.setAttribute('aria-hidden', 'true');
      typing.innerHTML = '<span></span><span></span><span></span>';
      log.append(typing); scroll();
      await wait(ms);
      typing.remove();
    }
    if (me !== run) return;
    const [name, role, cls] = PEOPLE[who];
    const li = document.createElement('li');
    li.className = 'dr-m ' + cls;
    const h = document.createElement('b'); h.textContent = name;
    const r = document.createElement('i'); r.textContent = role;
    const p = document.createElement('p'); p.textContent = text;
    li.append(h, r, p);
    log.append(li); scroll();
    snd('chat');
  }
  function scroll() {
    // the newest message, the choices or the postmortem, whichever is last on screen
    const lastEl = [pm, picks, log.lastElementChild].find((x) => x && !x.hidden && x.childElementCount !== 0) || log;
    lastEl.scrollIntoView({ block: 'end', behavior: reduce ? 'auto' : 'smooth' });
  }
  function ask(q, options) {
    return new Promise((resolve) => {
      picks.innerHTML = '';
      const l = document.createElement('p'); l.className = 'dr-q'; l.textContent = q; picks.append(l);
      options.forEach(([label, key]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'dr-pick'; b.textContent = label;
        b.addEventListener('click', () => { snd('ack'); picks.innerHTML = ''; resolve(key); });
        picks.append(b);
      });
      picks.querySelector('button').focus({ preventScroll: true });
      scroll();
    });
  }
  function setAlert(state, word) { alertEl.dataset.state = state; stateEl.textContent = word; }
  async function oops(...lines) {
    wrong += 1; penalty += 30;
    snd('wrong');
    for (const [who, text] of lines) await msg(who, text);
    await msg('bot', 'Drill note: that cost 30 pretend seconds.', 400);
  }

  async function play() {
    const me = ++run;
    dlg.querySelector('.dr-left').append(graph);
    log.innerHTML = ''; picks.innerHTML = ''; graph.hidden = true; pm.hidden = true;
    graph.classList.remove('fixed', 'rolling');
    penalty = 0; wrong = 0; t0 = performance.now();
    clearInterval(tick);
    tick = setInterval(() => { clock.textContent = fmt(elapsed()); }, 250);
    clock.textContent = '0:00';
    setAlert('firing', 'Firing');
    alertEl.classList.remove('in'); void alertEl.offsetWidth; alertEl.classList.add('in');
    snd('alert');
    const ack = dlg.querySelector('.dr-ack');
    ack.hidden = false; ack.focus({ preventScroll: true });
    await new Promise((r) => { ack.onclick = r; });
    if (me !== run) return;
    ack.hidden = true;
    snd('ack');
    setAlert('acked', 'Acknowledged');
    await msg('bot', 'Page acknowledged. Opening #raids-drill.', 400);
    await msg('nandi', 'Two players say their raid has said "Marching…" for five minutes.');
    await msg('asura', "I haven't been raided in ages. Is this a trick?");
    if (me !== run) return;

    for (;;) {
      const a = await ask('What do you check first?', [['Open the dashboards', 'dash'], ['Restart everything', 'restart'], ['Post "all good" in #general', 'fine']]);
      if (me !== run) return;
      if (a === 'dash') break;
      if (a === 'restart') await oops(['you', 'Restarting every server.'], ['nandi', 'Raids are still stuck, and now everyone was logged out.']);
      else await oops(['you', 'All good here!'], ['nandi', 'Players can see that it isn\u2019t. Let\u2019s look properly.']);
      if (me !== run) return;
    }
    await msg('you', 'Opening the raid dashboard.', 300);
    graph.hidden = false;
    // on a phone the dashboard joins the chat, so it isn't scrolled out of sight
    if (matchMedia('(max-width: 760px)').matches) { const li = document.createElement('li'); li.append(graph); log.append(li); }
    graph.scrollIntoView({ block: 'nearest' });
    await msg('bot', 'Raids waiting to start: climbing since the deploy six minutes ago.', 600);
    if (me !== run) return;

    for (;;) {
      const a = await ask('The queue started growing right after a deploy. What now?', [['Roll back the deploy', 'back'], ['Blame DNS', 'dns'], ['Add more servers', 'more']]);
      if (me !== run) return;
      if (a === 'back') break;
      if (a === 'dns') await oops(['you', 'It\u2019s always DNS.'], ['bot', 'It\u2019s not DNS. It\u2019s never DNS. Except when it is, but not today.']);
      else await oops(['you', 'Adding two more servers.'], ['bot', 'The queue grows on the new servers too. The new code is stuck, not busy.']);
      if (me !== run) return;
    }
    await msg('you', 'Rolling back to the last good version.', 300);
    graph.classList.add('rolling');
    await wait(1600);
    if (me !== run) return;
    graph.classList.add('fixed');
    await msg('bot', 'Rollback done. Raids waiting: back to normal.', 500);
    setAlert('resolved', 'Resolved');
    snd('fixed');
    await msg('nandi', 'Players say raids are marching again.');
    await msg('asura', 'Finally. Prepare to be raided.');
    if (me !== run) return;
    clearInterval(tick);
    const total = elapsed();
    clock.textContent = fmt(total);
    pm.querySelector('.dr-pm-time').textContent = fmt(total);
    pm.querySelector('.dr-pm-wrong').textContent = wrong ? wrong + (wrong === 1 ? ' wrong turn' : ' wrong turns') + ', 30 pretend seconds each' : 'None, straight to the fix';
    pm.hidden = false;
    scroll();
    pm.querySelector('h3').focus({ preventScroll: false });
    // the achievement pop-up waits until the box closes, so it isn't hidden behind it
    fixed = true;
  }
  function stop() { run += 1; clearInterval(tick); timers.forEach(clearTimeout); timers = []; }

  open.addEventListener('click', () => { if (!dlg.open) dlg.showModal(); play(); });
  dlg.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) dlg.close();
    if (e.target.closest('[data-again]')) play();
  });
  dlg.addEventListener('close', () => {
    stop();
    open.focus();
    if (fixed && window.siteExtras) window.siteExtras.earn('drill');
  });
})();
