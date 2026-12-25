/* Hidden extras: small games hidden around the site.

   1. Movie line hunt. The movie lines already in the copy (see LINES) become buttons that look
      like plain text. Pressing one collects it. Finding all of them unlocks /credits/.
   2. Achievements. A small pop-up when someone explores (see ACH). Everything earned is on the
      shelf that opens from the "Hidden extras" line in the footer.
   3. Churn the ocean. On the home page's Churn of Ages clip: press and hold, then stir three
      circles (or drag with a mouse, or press the knot button) and a pot of amrita comes up.
   4. Perfectly balanced. The footer button turns a random half of what's on screen to dust,
      then brings it all back.
   5. Hold the camp, a 30-second raid on the not-found page, and 6. the fire drill, a pretend
      outage on the status page. Each has its own file (/extras/raid.js, /status/drill.js) and
      awards its achievement through window.siteExtras.earn().
   7. Read the source. The comment at the top of every page's source (Vasuki, drawn in text)
      tells source readers to type vasuki in the terminal; /terminal.js awards "Read the source".
   8. Svarbhanu, the final boss. Earning every achievement in ACH unlocks a fight against him
      (/extras/boss.js and boss.css, loaded only when someone presses "Face Svarbhanu"), and
      beating him fills in the line after the credits on /credits/.

   Guess the place, the game on the About page (/about/guess.js), isn't hidden, but a score of 400
   or more earns "Local guide" the same way.

   Sounds come from /extras/sound.js, and play only for visitors who turn on its footer switch.

   Progress is kept only in this browser (localStorage, key "extras"). Nothing is sent anywhere.
   Every page has <script src="/extras/extras.js" defer></script>, a small loader that starts
   this file once the page has finished loading; this file adds /extras/extras.css itself. The footer's <p class="eggs" data-extras hidden> is shown once the
   stylesheet has loaded, so pages without JavaScript never see it. */
(() => {
  'use strict';

  const KEY = 'extras';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const path = location.pathname.replace(/index\.html$/, '');

  // id, the words on the page, film, where it is, and the hint on /credits/ (with a link where
  // the line is on one page). The words must match the page copy exactly. Three more lines on the
  // site don't count, because most visitors never see them: the status page when nothing answers,
  // the contact box after a message is sent, and /contact/sent/ (only without JavaScript).
  const LINES = [
    ['starwars', "These aren't the pages you're looking for.", 'Star Wars, 1977', 'the not-found page', 'Go to a page that doesn’t exist.'],
    ['houston', 'Houston, we have no problems.', 'Apollo 13, 1995', 'the status page', 'Check the status page while everything is up.', '/status/'],
    ['nemo', 'Just keep searching.', 'Finding Nemo, 2003', 'the jump menu', 'Search the jump menu (Cmd+K) for something that isn’t there.'],
    ['jaws', "You're going to need a bigger rope.", 'Jaws, 1975', 'the Churn of Ages card', 'Read about the apps on the home page.', '/#apps'],
    ['highlander', 'There can be only one pot of amrita.', 'Highlander, 1986', 'the Churn of Ages write-up', 'Read how the Churn of Ages finale works.', '/projects/churn-of-ages/'],
    ['godfather', "It's not personal, it's strictly poker.", 'The Godfather, 1972', "the Hold'em write-up", "Read about the Hold'em practice bots.", '/projects/texas-holdem-poker/'],
    ['jurassic', 'Hands find a way.', 'Jurassic Park, 1993', "the Hold'em write-up", "Read what happens when a Hold'em server crashes.", '/projects/texas-holdem-poker/'],
    ['taken', 'A very particular set of skills', 'Taken, 2008', 'the resume page', 'Look over the resume.', '/resume/'],
    ['mischief', 'Mischief managed.', 'the Harry Potter films', 'the server map', 'Open a box on the server map, then close it.', '/server-map/'],
    ['accio', 'Accio anything…', 'the Harry Potter films', 'the jump menu', 'Cast the summoning spell in the jump menu (Cmd+K).'],
    ['prestige', 'Every hand has three acts: the flop, the turn and the river.', 'The Prestige, 2006', "the Texas Hold'em Poker card", 'Read about the apps on the home page.', '/#apps'],
    ['inception', "You mustn't be afraid to dream a little bigger.", 'Inception, 2010', 'the Churn of Ages card', 'Read about the apps on the home page.', '/#apps'],
    ['tenet', "What's happened, happened.", 'Tenet, 2020', 'the Churn of Ages write-up', 'Read how Churn of Ages raids work.', '/projects/churn-of-ages/'],
    ['knight', 'A silent guardian, a watchful protector.', 'The Dark Knight, 2008', 'the server map', 'Open the Grafana box on the server map.', '/server-map/'],
    ['gandalf', 'You shall not pass.', 'The Lord of the Rings, 2001', 'the not-found page', 'Hold the camp on a page that doesn’t exist.'],
    ['onering', 'One server to run them all', 'The Lord of the Rings, 2001', 'the server map card', 'Look under the apps on the home page.', '/#apps'],
    ['closely', 'Are you watching closely?', 'The Prestige, 2006', 'the Built with AI card', 'Find the way behind the scenes on the home page.', '/#apps'],
  ];
  const ACH = [
    ['map', 'Found the server map', 'Opened the map of how the site runs'],
    ['writeups', 'Read every write-up', 'Opened both "How I built it" pages'],
    ['terminal', 'Opened the terminal', 'Tried terminal mode'],
    ['jump', 'Jumped around', 'Opened the jump menu'],
    ['pulse', 'Took the pulse', 'Checked the status page'],
    ['hello', 'Said hello', 'Sent me a message'],
    ['lost', 'Took a wrong turn', 'Found the not-found page'],
    ['buff', 'Movie buff', 'Found every movie line'],
    ['churn', 'Churned the ocean', 'Pulled a pot of amrita from the sea'],
    ['snap', 'Snapped half the site', 'Pressed Perfectly balanced'],
    ['raid', 'Held the camp', 'Won the raid on the not-found page'],
    ['drill', 'Put out the fire', 'Fixed the pretend outage on the status page'],
    ['source', 'Read the source', 'Found Vasuki in the page source and typed his name'],
    ['guess', 'Local guide', 'Scored 400 or more in Guess the place'],
    // from the calendar (/calendar/effects.js), on their own days
    ['kite', 'Kite cutter', "Cut a kite's string on Makar Sankranti"],
    ['pot', 'Pot breaker', 'Broke the dahi handi on Janmashtami'],
    ['lamps', 'Lamp lighter', 'Lit every lamp on Deepavali'],
    ['retro', 'Time traveller', "Came back to now on April Fools' Day"],
    ['hex', '0x100', "Ran 0x100 in the terminal on Programmers' Day"],
    ['regular', 'Regular', 'Visited on 5 different calendar days'],
    ['fullyear', 'Full year', 'Visited on 12 different calendar days'],
  ];

  /* ---------- saved progress ---------- */
  let st = { lines: [], ach: [], pages: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && typeof saved === 'object') {
      for (const k of Object.keys(st)) if (Array.isArray(saved[k])) st[k] = saved[k].filter((x) => typeof x === 'string');
    }
  } catch (e) { /* no storage: everything still works for this visit */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };

  /* ---------- helpers ---------- */
  function el(tag, attrs, text) {
    const n = document.createElement(tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  const svg = (inner, size) => '<svg aria-hidden="true" width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  const CUP = svg('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>');
  const CROSS = svg('<path d="M6 6l12 12M18 6L6 18"/>', 16);

  // stylesheet first, then show the footer line, so nothing appears unstyled
  // (/credits/ links it in its <head> already, so its list doesn't move when it arrives)
  let css = document.querySelector('link[href="/extras/extras.css"]');
  const ready = css && css.sheet ? Promise.resolve() : new Promise((res) => {
    if (!css) { css = el('link', { rel: 'stylesheet', href: '/extras/extras.css' }); document.head.append(css); }
    css.addEventListener('load', res);
    css.addEventListener('error', res);
  });

  // one polite live region for spoken updates, and a holder for the pop-ups
  const say = el('p', { class: 'x-sr', role: 'status', 'aria-live': 'polite' });
  const toasts = el('div', { class: 'x-toasts' });
  const desc = el('span', { id: 'x-ml-desc', class: 'x-sr' }, 'Movie line. Press to collect it.');
  const descGot = el('span', { id: 'x-ml-got', class: 'x-sr' }, 'Movie line, collected.');
  document.body.append(say, toasts, desc, descGot);
  const speak = (t) => { say.textContent = ''; setTimeout(() => { say.textContent = t; }, 50); };
  // a small sound, only if the visitor turned sound on (/extras/sound.js)
  const snd = (n) => window.siteSound && window.siteSound.play(n);

  /* ---------- achievements ---------- */
  // link is [words, address], or [words, function] for a button; head replaces "Achievement unlocked"
  function toast(a, link, head) {
    const t = el('div', { class: 'x-toast' });
    t.innerHTML = '<span class="x-medal">' + CUP + '</span><div class="x-txt"><div class="x-t1">Achievement unlocked</div><div class="x-t2"></div><div class="x-t3"></div></div><button class="x-close" type="button" aria-label="Dismiss">' + CROSS + '</button>';
    if (head) t.querySelector('.x-t1').textContent = head;
    t.querySelector('.x-t2').textContent = a[1];
    const t3 = t.querySelector('.x-t3');
    if (link && typeof link[1] === 'function') {
      t3.append(a[2] + ' ');
      const b = el('button', { type: 'button', class: 'x-go' }, link[0]);
      b.addEventListener('click', () => { close(); link[1](); });
      t3.append(b);
    } else if (link) t3.append(el('a', { href: link[1] }, link[0])); else t3.textContent = a[2];
    let left = link ? 9000 : 5000, last = Date.now(), held = false;
    const tick = setInterval(() => { if (!held) left -= Date.now() - last; last = Date.now(); if (left <= 0) close(); }, 250);
    function close() { clearInterval(tick); t.remove(); }
    t.addEventListener('pointerenter', () => { held = true; });
    t.addEventListener('pointerleave', () => { held = false; });
    t.addEventListener('focusin', () => { held = true; });
    t.addEventListener('focusout', () => { held = false; });
    t.querySelector('.x-close').addEventListener('click', close);
    toasts.append(t);
    speak((head || 'Achievement unlocked') + ': ' + a[1] + '.');
  }
  function earn(id) {
    const a = ACH.find((x) => x[0] === id);
    if (!a || st.ach.includes(id)) return;
    st.ach.push(id);
    save();
    toast(a, id === 'buff' ? ['Roll the credits', '/credits/'] : null);
    snd('achieve');
    count();
    if (allDone()) toast(['boss', 'Svarbhanu has come for the amrita', 'Every achievement earned.'], ['Face him', () => openBoss()], 'Final boss unlocked');
  }
  // other scripts can award one too: window.siteExtras.earn('terminal')
  window.siteExtras = { earn };

  /* ---------- footer line and shelf ---------- */
  const eggs = document.querySelector('[data-extras]');
  function count() {
    const n = eggs && eggs.querySelector('[data-extras-count]');
    if (n) n.textContent = st.lines.length + ' of ' + LINES.length + ' movie lines · ' + st.ach.length + ' of ' + ACH.length + ' achievements';
    if (shelf && shelf.open) fillShelf();
    if (path === '/credits/') credits();
  }
  let shelf, shelfList, shelfSum, shelfMore;
  function buildShelf() {
    shelf = el('dialog', { class: 'x-shelf', 'aria-labelledby': 'x-shelf-title' });
    shelf.innerHTML = '<div class="x-top"><div><h2 id="x-shelf-title">Hidden extras</h2><p class="x-sum"></p></div><button class="x-close" type="button" aria-label="Close">' + CROSS + '</button></div><ul class="x-list"></ul><p class="x-more"></p><p class="x-fine">Kept only in this browser. <button type="button" class="x-reset">Start over</button></p>';
    shelfList = shelf.querySelector('.x-list');
    shelfSum = shelf.querySelector('.x-sum');
    shelfMore = shelf.querySelector('.x-more');
    shelf.querySelector('.x-close').addEventListener('click', () => shelf.close());
    shelf.addEventListener('click', (e) => { if (e.target === shelf) shelf.close(); });
    shelf.querySelector('.x-reset').addEventListener('click', () => {
      st = { lines: [], ach: [], pages: [] };
      save();
      try { localStorage.removeItem('extras-raid'); localStorage.removeItem(BOSS); } catch (e) { /* ignore */ }
      document.querySelectorAll('.x-ml.x-got').forEach((b) => { b.classList.remove('x-got'); b.setAttribute('aria-describedby', 'x-ml-desc'); });
      count();
      speak('Progress cleared.');
    });
    document.body.append(shelf);
  }
  function fillShelf() {
    shelfSum.textContent = st.lines.length + ' of ' + LINES.length + ' movie lines found · ' + st.ach.length + ' of ' + ACH.length + ' achievements';
    shelfList.innerHTML = '';
    shelf.querySelectorAll('.x-boss').forEach((p) => p.remove());
    for (const a of ACH) {
      const got = st.ach.includes(a[0]);
      const li = el('li', got ? { class: 'x-on' } : {});
      li.innerHTML = '<span class="x-medal">' + CUP + '</span><div><b></b><span></span></div>';
      li.querySelector('b').textContent = a[1];
      li.querySelector('div span').textContent = got ? a[2] : 'Not yet';
      shelfList.append(li);
    }
    shelfMore.textContent = '';
    if (st.lines.length) {
      shelfMore.append(st.lines.length >= LINES.length ? 'Every movie line found. ' : 'Movie lines are hidden in the words on every page. ');
      shelfMore.append(el('a', { href: '/credits/' }, st.lines.length >= LINES.length ? 'Roll the credits' : 'See the hints'));
    } else {
      shelfMore.textContent = 'Movie lines are hidden in the words on every page. Press one when you spot it.';
    }
    if (allDone()) {
      const p = el('p', { class: 'x-boss' });
      const b = el('button', { type: 'button' }, bossBest() ? 'Fight Svarbhanu again' : 'Face Svarbhanu, the final boss');
      b.addEventListener('click', () => openBoss(shelfFrom));
      p.append(b);
      if (bossBest()) p.append(' Your best: ' + clock(bossBest()) + '.');
      shelfMore.before(p);
    }
  }
  let shelfFrom = null;
  function openShelf(from) {
    shelfFrom = from;
    if (!shelf) buildShelf();
    fillShelf();
    shelf.showModal();
    shelf.addEventListener('close', () => from && from.focus(), { once: true });
  }

  /* ---------- 1. movie lines ---------- */
  const SKIP = 'script,style,textarea,input,select,a,button,label,summary,option,[role=option],[role=button],.x-ml,.x-toasts,.x-shelf';
  function wrapIn(root) {
    if (!root || (root.nodeType === 1 && root.closest(SKIP))) return;
    const scan = root.nodeType === 3 ? [root] : [];
    if (root.nodeType === 1) {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.parentElement && !n.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
      });
      while (w.nextNode()) scan.push(w.currentNode);
    }
    for (const node of scan) {
      if (!node.isConnected || !node.parentElement || node.parentElement.closest(SKIP)) continue;
      for (const l of LINES) {
        if (l[0] === 'accio') continue;
        const i = node.nodeValue.indexOf(l[1]);
        if (i < 0) continue;
        const rest = node.splitText(i);
        const after = rest.splitText(l[1].length);
        // a span, not a <button>: a button can't wrap across lines inside a sentence
        const b = el('span', { role: 'button', tabindex: '0', class: 'x-ml', 'data-ml': l[0], 'aria-describedby': st.lines.includes(l[0]) ? 'x-ml-got' : 'x-ml-desc' }, l[1]);
        if (st.lines.includes(l[0])) b.classList.add('x-got');
        rest.replaceWith(b);
        wrapIn(after);
        break;
      }
    }
  }
  function collect(id, near) {
    const l = LINES.find((x) => x[0] === id);
    if (!l) return;
    document.querySelectorAll('.x-ml[data-ml="' + id + '"]').forEach((b) => { b.classList.add('x-got'); b.setAttribute('aria-describedby', 'x-ml-got'); });
    const fresh = !st.lines.includes(id);
    if (fresh) { st.lines.push(id); save(); }
    snd(fresh ? 'line' : 'again');
    const n = st.lines.length;
    // one movie name at a time: a press while it still shows leaves it to vanish on its own
    const shown = near && near.nextElementSibling && near.nextElementSibling.classList.contains('x-film');
    if (near && !shown) {
      const tag = el('span', { class: 'x-film', 'aria-hidden': 'true' }, l[2].split(',')[0].replace(/^the /, ''));
      near.after(tag);
      setTimeout(() => tag.remove(), 3500);
    }
    speak((fresh ? 'Movie line found: ' : 'Already found: ') + l[2].split(',')[0] + '. ' + n + ' of ' + LINES.length + '.');
    count();
    if (n >= LINES.length) earn('buff');
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.x-ml');
    if (b) collect(b.dataset.ml, b);
  });
  document.addEventListener('keydown', (e) => {
    const b = e.target.closest && e.target.closest('.x-ml');
    if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); collect(b.dataset.ml, b); }
  });
  // the jump menu's search box says "Accio anything…": typing the spell collects it
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'cmdk-input' && /accio/i.test(e.target.value) && !st.lines.includes('accio')) collect('accio', null);
  });

  /* ---------- 2. achievements earned by visiting or opening things ---------- */
  function visits() {
    if (path === '/server-map/') earn('map');
    if (path === '/status/') earn('pulse');
    if (document.body.hasAttribute('data-not-found')) earn('lost');
    if (/^\/projects\/(texas-holdem-poker|churn-of-ages)\/$/.test(path) && !st.pages.includes(path)) { st.pages.push(path); save(); }
    if (st.pages.length >= 2) earn('writeups');
  }
  // the jump menu, the terminal and the contact box are watched from here, so their own scripts
  // need no changes: a <dialog class="cmdk"> or <dialog class="term"> opening, or the contact
  // box's "Message sent" panel (#contact-done) appearing
  function watch(muts) {
    for (const m of muts) {
      if (m.type === 'attributes') {
        const t = m.target;
        if (m.attributeName === 'open' && t.open) {
          if (t.classList.contains('cmdk')) earn('jump');
          if (t.classList.contains('term')) earn('terminal');
        }
        if (m.attributeName === 'hidden' && t.id === 'contact-done' && !t.hidden) earn('hello');
      } else {
        m.addedNodes.forEach((n) => { if (n.nodeType === 1 || n.nodeType === 3) wrapIn(n); });
      }
    }
  }

  /* ---------- 3. churn the ocean (home page) ---------- */
  function churn() {
    const art = document.querySelector('.art.clip[data-name="Churn of Ages"]');
    if (!art) return;
    const video = art.querySelector('video');
    art.classList.add('x-sea');
    const wrap = el('div', { class: 'x-churn', 'aria-hidden': 'true' });
    wrap.innerHTML = `<svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice">
<defs><radialGradient id="x-sg" cx="50%" cy="62%" r="70%"><stop offset="0" stop-color="#14507f"/><stop offset="1" stop-color="#061629"/></radialGradient>
<radialGradient id="x-gg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe08a" stop-opacity=".9"/><stop offset="1" stop-color="#ffc857" stop-opacity="0"/></radialGradient>
<clipPath id="x-mc"><path d="M200 46 L232 150 L168 150 Z"/></clipPath></defs>
<rect width="400" height="225" fill="url(#x-sg)"/>
<g class="x-rings" fill="none" stroke="#8fd3ff" stroke-width="2" stroke-linecap="round">
<ellipse cx="200" cy="158" rx="70" ry="18" stroke-dasharray="20 14" opacity=".55"/><ellipse cx="200" cy="158" rx="115" ry="30" stroke-dasharray="30 22" opacity=".4"/>
<ellipse cx="200" cy="158" rx="165" ry="44" stroke-dasharray="44 30" opacity=".28"/><ellipse cx="200" cy="158" rx="220" ry="58" stroke-dasharray="60 40" opacity=".18"/></g>
<circle class="x-glow" cx="200" cy="70" r="70" fill="url(#x-gg)"/>
<path d="M170 118 C 120 126, 70 150, 10 146" fill="none" stroke="#3fae6a" stroke-width="7" stroke-linecap="round"/>
<path d="M230 112 C 280 120, 330 140, 392 132" fill="none" stroke="#3fae6a" stroke-width="7" stroke-linecap="round"/>
<circle cx="16" cy="146" r="7" fill="#8fd3ff"/><circle cx="34" cy="148" r="7" fill="#8fd3ff"/><circle cx="386" cy="132" r="7" fill="#ff5c8a"/><circle cx="368" cy="134" r="7" fill="#ff5c8a"/>
<path d="M200 46 L232 150 L168 150 Z" fill="#7a5a3a"/>
<g clip-path="url(#x-mc)"><path d="M200 46 L232 150 L200 150 Z" fill="#5d4128"/><g class="x-coil" stroke="#3fae6a" stroke-width="9" fill="none"><path d="M150 68 L250 80 M150 86 L250 98 M150 104 L250 116 M150 122 L250 134 M150 140 L250 152"/></g></g>
<g class="x-pot"><ellipse cx="200" cy="96" rx="30" ry="28" fill="#ffc857"/><rect x="186" y="58" width="28" height="14" rx="4" fill="#ffc857"/><ellipse cx="200" cy="58" rx="20" ry="6" fill="#ffe08a"/><path d="M174 92 Q200 104 226 92" stroke="#b9862e" stroke-width="3" fill="none"/><circle cx="200" cy="52" r="4" fill="#ff5c8a"/></g>
<path d="M0 196 Q 50 186 100 196 T 200 196 T 300 196 T 400 196 V225 H0Z" fill="#0a2540" opacity=".9"/></svg>
<div class="x-meter"><svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#1f4366" stroke-width="3"/><circle class="x-arc" cx="12" cy="12" r="9" fill="none" stroke="#ffc857" stroke-width="3" stroke-linecap="round" stroke-dasharray="56.5" stroke-dashoffset="56.5" transform="rotate(-90 12 12)"/></svg><span class="x-turns">0 of 3 turns</span></div>
<div class="x-stir">Now stir in circles</div>
<div class="x-won"><b>Amrita! You churned the ocean.</b></div>`;
    const knot = el('button', { type: 'button', class: 'x-knot', 'aria-label': 'Churn the ocean' });
    knot.innerHTML = svg('<path d="M12 4a8 8 0 1 0 8 8"/><path d="M12 8a4 4 0 1 0 4 4"/><path d="M17 3v4h4"/>', 22);
    const back = el('button', { type: 'button', class: 'x-back' }, 'Back to the clip');
    wrap.querySelector('.x-won').append(back);
    art.append(wrap, knot);
    const rings = wrap.querySelector('.x-rings'), coil = wrap.querySelector('.x-coil'), arc = wrap.querySelector('.x-arc'), turns = wrap.querySelector('.x-turns');
    const GOAL = Math.PI * 6;
    let net = 0, turned = 0, done = false, lastA = null, grabbing = false, holdT = null, start = null, wasPlaying = false, outT = null;

    function show() {
      if (art.classList.contains('x-on')) return;
      wasPlaying = video && !video.paused;
      if (wasPlaying) video.pause();
      art.classList.add('x-on');
      wrap.removeAttribute('aria-hidden');
    }
    function hide() {
      clearTimeout(outT);
      art.classList.remove('x-on', 'x-done', 'x-grab');
      wrap.setAttribute('aria-hidden', 'true');
      net = 0; done = false; draw();
      if (wasPlaying && video) video.play().catch(() => {});
    }
    function draw() {
      const p = Math.min(1, Math.abs(net) / GOAL);
      if (!reduce) {
        rings.setAttribute('transform', 'rotate(' + (net * 180 / Math.PI * 0.35).toFixed(1) + ' 200 158)');
        coil.setAttribute('transform', 'translate(' + ((net * 14) % 18).toFixed(1) + ' ' + ((net * 4) % 18).toFixed(1) + ')');
      }
      arc.setAttribute('stroke-dashoffset', (56.5 * (1 - p)).toFixed(1));
      const n = Math.min(3, Math.floor(Math.abs(net) / (Math.PI * 2) + 1e-6));
      turns.textContent = n + ' of 3 turns';
      if (n > turned && n < 3) snd('stir');
      turned = n;
      if (p >= 1 && !done) win();
    }
    function win() {
      done = true; grabbing = false;
      art.classList.remove('x-grab');
      art.classList.add('x-done');
      speak('Amrita! You churned the ocean.');
      snd('amrita');
      earn('churn');
      outT = setTimeout(hide, 8000);
    }
    function stir(x, y) {
      const r = art.getBoundingClientRect();
      const a = Math.atan2(y - (r.top + r.height * 0.55), x - (r.left + r.width / 2));
      if (lastA !== null) {
        let d = a - lastA;
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        net += d;
      }
      lastA = a;
      show();
      draw();
    }
    back.addEventListener('click', hide);
    // a mouse drags straight away
    art.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || done || e.target.closest('button')) return;
      grabbing = true; lastA = null;
      art.classList.add('x-grab');
      art.setPointerCapture(e.pointerId);
    });
    art.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && grabbing) stir(e.clientX, e.clientY); });
    art.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') { grabbing = false; art.classList.remove('x-grab'); } });
    // a finger holds first, so a quick swipe still scrolls the page
    art.addEventListener('touchstart', (e) => {
      if (done || e.target.closest('button') || e.touches.length > 1) return;
      start = [e.touches[0].clientX, e.touches[0].clientY];
      holdT = setTimeout(() => { holdT = null; grabbing = true; lastA = null; show(); art.classList.add('x-grab'); }, 320);
    }, { passive: true });
    art.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      if (grabbing) { e.preventDefault(); stir(t.clientX, t.clientY); return; }
      if (holdT && Math.hypot(t.clientX - start[0], t.clientY - start[1]) > 10) { clearTimeout(holdT); holdT = null; }
    }, { passive: false });
    const end = () => { clearTimeout(holdT); holdT = null; grabbing = false; art.classList.remove('x-grab'); };
    art.addEventListener('touchend', end);
    art.addEventListener('touchcancel', end);
    art.addEventListener('contextmenu', (e) => { if (grabbing || art.classList.contains('x-on')) e.preventDefault(); });
    // the knot: one turn per press, for keyboards and screen readers
    knot.addEventListener('click', () => {
      if (done) { hide(); return; }
      show();
      const from = net, to = Math.sign(net || 1) * (Math.floor(Math.abs(net) / (2 * Math.PI) + 1e-6) + 1) * 2 * Math.PI;
      const left = () => { if (!done) speak('Turn ' + Math.round(Math.abs(to) / (2 * Math.PI)) + ' of 3.'); };
      if (reduce) { net = to; draw(); left(); return; }
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / 700);
        net = from + (to - from) * (1 - Math.pow(1 - k, 3));
        draw();
        if (k < 1 && !done) requestAnimationFrame(step); else left();
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- 4. perfectly balanced ---------- */
  const PIECES = 'header .mark, nav a, main h1, main h2, main h3, main p, main li, main .btn, main .pill, main .art, main .mapcard svg, main img, main table, main pre, footer h2, footer .hello, footer .cta .btn, footer small';
  let gone = null, dust, ctx, parts = [], raf = 0, bar, barText, backT, countT;
  function snapBar() {
    bar = el('div', { class: 'x-bar', role: 'status' });
    barText = el('span');
    const b = el('button', { type: 'button' }, 'Bring it back');
    b.addEventListener('click', restore);
    bar.append(barText, b);
    dust = el('canvas', { class: 'x-dust', 'aria-hidden': 'true' });
    ctx = dust.getContext('2d');
    document.body.append(dust, bar);
  }
  function loop() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((q) => q.life > 0);
    for (const q of parts) {
      q.vx += (Math.random() - 0.45) * 0.15; q.vy -= 0.01; q.x += q.vx; q.y += q.vy; q.life -= 0.012;
      ctx.globalAlpha = Math.max(0, q.life);
      ctx.fillStyle = q.c;
      ctx.fillRect(q.x, q.y, q.s, q.s);
    }
    ctx.globalAlpha = 1;
    if (parts.length || (gone && gone.sweeping)) raf = requestAnimationFrame(loop);
    else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function snap(e) {
    if (gone) return;
    if (!bar) snapBar();
    const opener = e && e.currentTarget;
    const all = [...document.querySelectorAll(PIECES)].filter((n) => !n.closest('dialog, .x-toasts, .x-bar, .eggs'));
    const set = new Set(all);
    const vis = all.filter((n) => {
      for (const o of set) if (o !== n && n.contains(o)) return false;  // keep the innermost pieces
      const r = n.getBoundingClientRect();
      return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
    });
    for (let i = vis.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [vis[i], vis[j]] = [vis[j], vis[i]]; }
    const half = vis.slice(0, Math.ceil(vis.length / 2));
    gone = { list: half, opener };
    bar.classList.add('x-show');
    bar.querySelector('button').focus();
    snd('snap');
    earn('snap');
    if (reduce) {
      barText.textContent = 'Half the page is resting. Back in 3 seconds.';
      half.forEach((n) => n.classList.add('x-rest'));
      backT = setTimeout(restore, 3000);
      return;
    }
    const d = devicePixelRatio || 1;
    dust.width = innerWidth * d; dust.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const pieces = half.map((n, i) => {
      const r = n.getBoundingClientRect(), cs = getComputedStyle(n), bg = cs.backgroundColor;
      n.style.setProperty('--x-d', (i * 0.12).toFixed(2) + 's');
      n.classList.add('x-dusting');
      return { r, delay: i * 120, rate: Math.max(2, Math.min(14, Math.round(r.width * r.height / 6000))), c: [cs.color, bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg) ? bg : cs.color] };
    });
    gone.sweeping = true;
    barText.textContent = 'Half the page is gone.';
    let n = 3;
    countT = setInterval(() => { n--; if (n > 0) barText.textContent = 'Bringing it back in ' + n + '…'; }, 1000);
    const t0 = performance.now(), g = gone;
    const sweep = (now) => {
      if (gone !== g || !g.sweeping) return;
      let busy = false;
      for (const p of pieces) {
        const k = (now - t0 - p.delay) / 1400;  // the same 1.4s as the sweep in extras.css
        if (k <= 0) { busy = true; continue; }
        if (k >= 1) continue;
        busy = true;
        const x0 = p.r.left + p.r.width * k;
        for (let i = 0; i < p.rate; i++) {
          parts.push({ x: x0 + (Math.random() - 0.5) * 14, y: p.r.top + Math.random() * p.r.height, vx: 0.6 + Math.random() * 1.8, vy: -0.4 - Math.random() * 1.2, s: 1 + Math.random() * 2.2, life: 1, c: Math.random() < 0.7 ? p.c[0] : p.c[1] });
        }
      }
      if (busy) requestAnimationFrame(sweep); else g.sweeping = false;
    };
    requestAnimationFrame(sweep);
    if (!raf) raf = requestAnimationFrame(loop);
    backT = setTimeout(restore, 3600);
  }
  function restore() {
    clearTimeout(backT); clearInterval(countT);
    if (!gone) return;
    const g = gone;
    gone = null;
    snd('back');
    barText.textContent = 'Perfectly balanced, as all things should be.';
    g.list.forEach((n) => { n.classList.remove('x-dusting', 'x-rest'); n.classList.add(reduce ? 'x-still' : 'x-reform'); });
    setTimeout(() => {
      g.list.forEach((n) => { n.classList.remove('x-reform', 'x-still'); n.style.removeProperty('--x-d'); });
      bar.classList.remove('x-show');
      if (g.opener && document.activeElement === bar.querySelector('button')) g.opener.focus({ preventScroll: true });
    }, 1400);
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && gone) restore(); });

  /* ---------- 7. Svarbhanu, the final boss ---------- */
  const BOSS = 'extras-boss';
  const allDone = () => ACH.every((a) => st.ach.includes(a[0]));
  const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function bossBest() {
    try { const v = JSON.parse(localStorage.getItem(BOSS)); return v && v.best > 0 ? v.best : 0; } catch (e) { return 0; }
  }
  // the fight's script and styles arrive only now, so no page pays for them before it's unlocked
  let bossLoad = null;
  function openBoss(from) {
    if (!allDone()) return;
    const back = from || document.activeElement;
    if (shelf && shelf.open) shelf.close();
    if (!bossLoad) {
      const wait = (n) => new Promise((res, rej) => { n.addEventListener('load', res); n.addEventListener('error', rej); });
      const files = ['/extras/raid.css', '/extras/boss.css'].map((href) => {
        const have = document.querySelector('link[href="' + href + '"]');
        if (have) return Promise.resolve();
        const l = el('link', { rel: 'stylesheet', href });
        document.head.append(l);
        return wait(l);
      });
      const s = el('script', { src: '/extras/boss.js' });
      document.body.append(s);
      files.push(wait(s));
      bossLoad = Promise.all(files).catch((e) => { bossLoad = null; throw e; });
    }
    bossLoad.then(() => window.siteBoss.open(back)).catch(() => speak('The fight didn’t load. Try again in a moment.'));
  }
  document.addEventListener('extras:boss', count);
  window.siteExtras.boss = openBoss;
  // the line after the credits on /credits/
  function bossLine() {
    const box = document.getElementById('credits-boss');
    if (!box) return;
    const li = el('li'), best = bossBest(), n = ACH.filter((a) => st.ach.includes(a[0])).length;
    if (best) {
      li.className = 'x-on';
      li.append(el('q', {}, 'The amrita is safe.'));
      const s = el('span', {}, 'Svarbhanu, the final boss from Churn of Ages · beaten in ' + clock(best) + ' ');
      const b = el('button', { type: 'button', class: 'x-go' }, 'Fight again');
      b.addEventListener('click', () => openBoss(() => document.querySelector('#credits-boss .x-go')));
      s.append(b);
      li.append(s);
    } else if (allDone()) {
      li.append(el('q', {}, 'Svarbhanu is waiting.'));
      const s = el('span', {}, 'You’ve earned every achievement. ');
      const b = el('button', { type: 'button', class: 'x-go' }, 'Face Svarbhanu');
      b.addEventListener('click', () => openBoss(() => document.querySelector('#credits-boss .x-go')));
      s.append(b);
      li.append(s);
    } else {
      li.append(el('q', {}, 'Not unlocked yet'));
      li.append(el('span', {}, 'Hint: Earn every achievement (' + n + ' of ' + ACH.length + ' so far).'));
    }
    box.replaceChildren(li);
  }

  /* ---------- /credits/ ---------- */
  function credits() {
    bossLine();
    const list = document.getElementById('credits-list');
    if (!list) return;
    const n = st.lines.length, all = n >= LINES.length;
    const head = document.getElementById('credits-state');
    if (head) head.textContent = all ? 'You found every movie line on the site. Roll the credits.' : 'You’ve found ' + n + ' of ' + LINES.length + '. The rest are still out there, with a hint for each.';
    list.innerHTML = '';
    for (const l of LINES) {
      const got = st.lines.includes(l[0]);
      const li = el('li', got ? { class: 'x-on' } : {});
      li.append(el('q', {}, got ? l[1] : 'Not found yet'));
      const s = el('span');
      if (got) s.textContent = l[2] + ' · ' + l[3];
      else if (l[5]) { s.append('Hint: '); s.append(el('a', { href: l[5] }, l[4])); }
      else s.textContent = 'Hint: ' + l[4];
      li.append(s);
      list.append(li);
    }
  }

  /* ---------- start ---------- */
  wrapIn(document.body);
  new MutationObserver(watch).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden'] });
  visits();
  churn();
  credits();
  ready.then(() => {
    if (!eggs) return;
    eggs.hidden = false;
    count();
    eggs.querySelector('.eggs-shelf')?.addEventListener('click', (e) => openShelf(e.currentTarget));
    eggs.querySelector('.eggs-snap')?.addEventListener('click', snap);
  });
})();
