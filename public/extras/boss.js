/* Svarbhanu, the final boss of the hidden extras. Earning every achievement on the site (every
   entry in ACH in /extras/main.js) unlocks it. In Churn of Ages Svarbhanu is the asura who slips
   in and steals the pot of amrita once in the finale; here he comes for the pot in the middle of
   the board, the same board as Hold the camp on the not-found page.

   He waits at the edge of one side, then charges. Strike that side (arrow keys, WASD, or a tap on
   that side of the board) once he crosses the dotted ring. Twelve strikes win. Halfway down he
   splits into Rahu and Ketu, who charge from opposite sides one after the other, and small asuras
   come in now and then before that. Three lamps; each one that reaches the camp puts one out.

   main.js loads this file and /extras/boss.css only when someone presses "Face Svarbhanu", so no
   page pays for it until then, and calls window.siteBoss.open(). The game is drawn in its own
   <dialog>. Winning keeps the best time in this browser (localStorage key "extras-boss") and
   fires an "extras:boss" event so main.js can update the shelf and the line on /credits/.
   Nothing is sent anywhere. */
(() => {
  'use strict';
  if (window.siteBoss) return;
  const KEY = 'extras-boss';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const C = 200, START = 236, WAIT = 178, CAMP = 52, REACH = 122;
  const HP = 12, SPLIT = 6;
  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };
  const KEYS = { ArrowUp: 'N', ArrowRight: 'E', ArrowDown: 'S', ArrowLeft: 'W', w: 'N', d: 'E', s: 'S', a: 'W' };
  const NAMES = { N: 'top', E: 'right', S: 'bottom', W: 'left' };
  const WHO = { svar: 'Svarbhanu', rahu: 'Rahu', ketu: 'Ketu' };

  // the raid's sounds, only if the visitor turned sound on (/extras/sound.js)
  const snd = (n) => window.siteSound && window.siteSound.play(n);
  const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const readBest = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && v.best > 0 ? v.best : 0; } catch (e) { return 0; } };

  const LAMP = '<svg class="rd-lamp" viewBox="0 0 30 30" aria-hidden="true"><path class="fl" d="M15 3c3 4 4 7 0 11c-4-4-3-7 0-11z"/><path class="bowl" d="M4 16h22c0 6-5 10-11 10S4 22 4 16z" fill="#e0a43a" stroke="#120a06" stroke-width="1.5"/><circle cx="10" cy="20" r="1.2" fill="#fff"/><circle cx="15" cy="21" r="1.2" fill="#fff"/><circle cx="20" cy="20" r="1.2" fill="#fff"/></svg>';
  // the face Svarbhanu and Rahu share: dark as an eclipse, with a crown and a gold ring behind it
  const FACE = '<path d="M-17 -16 C-30 -24 -33 -36 -24 -42 C-22 -33 -16 -27 -9 -23Z M17 -16 C30 -24 33 -36 24 -42 C22 -33 16 -27 9 -23Z" fill="#f4ead2" stroke="#120a06" stroke-width="2"/>'
    + '<circle r="25" fill="#272c5c" stroke="#120a06" stroke-width="3"/>'
    + '<path d="M-20 -17 h40 l-4 -9 l-6 6 l-5 -9 l-5 9 l-5 -9 l-5 9 l-6 -6z" fill="#ffc857" stroke="#120a06" stroke-width="1.5"/>'
    + '<circle cx="0" cy="-22" r="2.4" fill="#ff5c8a"/>'
    + '<path d="M-19 -6 q8 -8 15 -1 q-7 7 -15 1z M19 -6 q-8 -8 -15 -1 q7 7 15 1z" fill="#fff" stroke="#120a06" stroke-width="1.6"/>'
    + '<circle cx="-10" cy="-5.5" r="2.8" fill="#c8371e"/><circle cx="10" cy="-5.5" r="2.8" fill="#c8371e"/>'
    + '<path d="M-17 -13 l12 4 M17 -13 l-12 4" stroke="#120a06" stroke-width="2.8" stroke-linecap="round"/>'
    + '<path d="M-11 5 h22 q-11 11 -22 0z" fill="#c8371e" stroke="#120a06" stroke-width="1.5"/>'
    + '<path d="M-9 5 l2.5 6 l2.5 -6z M9 5 l-2.5 6 l-2.5 -6z" fill="#fff"/>'
    + '<path d="M-18 14 q18 12 36 0" fill="none" stroke="#ffc857" stroke-width="2.2"/>';
  const BOARD = `<svg class="rd-field" viewBox="0 0 400 400" aria-hidden="true">
<defs>
<pattern id="bs-waves" width="40" height="22" patternUnits="userSpaceOnUse"><path d="M0 14 q10 -8 20 0 t20 0" fill="none" stroke="#8fd3ff" stroke-opacity=".22" stroke-width="2"/></pattern>
<symbol id="bs-asura" viewBox="-26 -30 52 56" width="52" height="56" x="-26" y="-30" overflow="visible">
<path d="M-12 -12 C-20 -18 -22 -26 -16 -30 C-15 -24 -11 -20 -6 -17Z M12 -12 C20 -18 22 -26 16 -30 C15 -24 11 -20 6 -17Z" fill="#f4ead2" stroke="#120a06" stroke-width="1.8"/>
<circle r="17" fill="#5a2d7a" stroke="#120a06" stroke-width="2.4"/>
<path d="M-13 -5 q6 -6 11 -1 q-5 5 -11 1z M13 -5 q-6 -6 -11 -1 q5 5 11 1z" fill="#fff" stroke="#120a06" stroke-width="1.4"/>
<circle cx="-7" cy="-4.6" r="2" fill="#120a06"/><circle cx="7" cy="-4.6" r="2" fill="#120a06"/>
<path d="M-12 -11 l9 3 M12 -11 l-9 3" stroke="#120a06" stroke-width="2.2" stroke-linecap="round"/>
<path d="M-6 2 h12 q-6 6 -12 0z" fill="#c8371e" stroke="#120a06" stroke-width="1.2"/>
</symbol>
<symbol id="bs-svar" viewBox="-50 -50 100 100" width="100" height="100" x="-50" y="-50" overflow="visible">
<circle r="44" fill="none" stroke="#ffc857" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"/>
<circle r="37" fill="#0b1026" stroke="#ffc857" stroke-width="2"/>
<path d="M-30 30 q30 -20 60 0 v12 h-60z" fill="#3b2a6b" stroke="#120a06" stroke-width="2.4"/>
<path d="M-12 22 l12 10 l12 -10" fill="none" stroke="#ffc857" stroke-width="2.4"/>
${FACE}
<path d="M26 -40 a9 9 0 1 0 8 13 a7 7 0 1 1 -8 -13z" fill="#f4ead2" stroke="#120a06" stroke-width="1.4"/>
</symbol>
<symbol id="bs-rahu" viewBox="-50 -50 100 100" width="84" height="84" x="-42" y="-42" overflow="visible">
<path d="M-22 18 q-10 16 -2 30 q4 -12 12 -16 q-2 14 12 22 q-2 -12 4 -20 q8 10 18 10 q-6 -10 -2 -24z" fill="#4a4f7a" opacity=".8"/>
<circle r="33" fill="#0b1026" stroke="#ffc857" stroke-width="2"/>
${FACE}
</symbol>
<symbol id="bs-ketu" viewBox="-50 -50 100 100" width="84" height="84" x="-42" y="-42" overflow="visible">
<path d="M0 -36 c-26 4 -26 22 -4 26 c22 4 24 24 -2 28 c-16 2 -22 10 -14 22" fill="none" stroke="#120a06" stroke-width="17" stroke-linecap="round"/>
<path d="M0 -36 c-26 4 -26 22 -4 26 c22 4 24 24 -2 28 c-16 2 -22 10 -14 22" fill="none" stroke="#2f6b3f" stroke-width="12" stroke-linecap="round"/>
<path d="M0 -36 c-26 4 -26 22 -4 26 c22 4 24 24 -2 28 c-16 2 -22 10 -14 22" fill="none" stroke="#ffc857" stroke-width="2.4" stroke-dasharray="2 7" stroke-linecap="round"/>
<path d="M0 -36 q12 -6 18 -16 q-2 12 6 18 q-12 0 -24 -2z" fill="#ff5c8a" stroke="#120a06" stroke-width="1.6"/>
<circle cx="4" cy="-38" r="5" fill="#ffc857" stroke="#120a06" stroke-width="1.4"/>
</symbol>
<symbol id="bs-strike" viewBox="-40 -40 80 80" width="80" height="80" x="-40" y="-40" overflow="visible">
<path d="M-30 4 Q0 -26 30 4" fill="none" stroke="#ffc857" stroke-width="7" stroke-linecap="round"/>
<path d="M0 -16 v-14 M-16 -10 l-8 -10 M16 -10 l8 -10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
</symbol>
<symbol id="bs-whiff" viewBox="-40 -40 80 80" width="80" height="80" x="-40" y="-40" overflow="visible">
<path d="M-26 4 Q0 -20 26 4" fill="none" stroke="#b9cde0" stroke-width="3" stroke-dasharray="4 6" stroke-linecap="round"/>
</symbol>
</defs>
<rect width="400" height="400" fill="#0a1a33"/>
<rect width="400" height="400" fill="url(#bs-waves)"/>
<g fill="#b8894a" stroke="#120a06" stroke-width="2"><rect x="172" y="-5" width="56" height="410"/><rect x="-5" y="172" width="410" height="56"/></g>
<g class="bs-warns">
<path data-lane="N" d="M174 2 h52 v74 h-52z"/><path data-lane="S" d="M174 324 h52 v74 h-52z"/>
<path data-lane="W" d="M2 174 h74 v52 h-74z"/><path data-lane="E" d="M324 174 h74 v52 h-74z"/>
</g>
<g stroke="#120a06" stroke-opacity=".35" stroke-width="2" stroke-dasharray="2 12" stroke-linecap="round"><path d="M200 0 V400 M0 200 H400"/></g>
<circle class="rd-ring" cx="200" cy="200" r="122" fill="none" stroke="#8fd3ff" stroke-width="2.5" stroke-dasharray="6 9" opacity=".7"/>
<g class="rd-foes"></g>
<g class="rd-camp">
<circle cx="200" cy="200" r="50" fill="#f0cf8c" stroke="#120a06" stroke-width="2.5"/>
<circle cx="200" cy="200" r="42" fill="none" stroke="#c8371e" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>
<ellipse cx="200" cy="210" rx="19" ry="17" fill="#ffc857" stroke="#120a06" stroke-width="2"/>
<rect x="191" y="184" width="18" height="10" rx="3" fill="#ffc857" stroke="#120a06" stroke-width="2"/>
<ellipse cx="200" cy="184" rx="13" ry="4" fill="#ffe08a" stroke="#120a06" stroke-width="1.6"/>
<path d="M184 208 Q200 216 216 208" stroke="#b9862e" stroke-width="2.4" fill="none"/>
<circle cx="200" cy="179" r="3" fill="#ff5c8a"/>
</g>
<g class="rd-flashes"></g>
<rect x="5" y="5" width="390" height="390" rx="12" fill="none" stroke="#ffc857" stroke-width="4"/>
<rect x="11" y="11" width="378" height="378" rx="8" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="0 9" stroke-linecap="round" opacity=".8"/>
</svg>`;

  let dlg, board, svg, layer, flashes, camp, cover, timeEl, hpEl, hpBox, lampBox, lampEls, say, warns, opener;
  let heads = [], minions = [], t = 0, last = 0, hp = HP, lamps = 3, cool = 0, gap = 0, mNext = 0, phase = 1, lastLane = '', running = false, raf = 0, best = 0;

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'bs';
    dlg.setAttribute('aria-labelledby', 'bs-title');
    dlg.innerHTML = `<div class="bs-top"><div><p class="bs-kick">The final boss</p><h2 id="bs-title">Svarbhanu</h2></div><button class="bs-x" type="button" aria-label="Close"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="raid bs-board">
<div class="rd-hud">
<div class="rd-lamps" role="img" aria-label="3 lamps left">${LAMP}${LAMP}${LAMP}</div>
<div class="bs-hp" role="img" aria-label="Svarbhanu: 12 of 12 strikes to go"><span class="bs-hp-bar"><i></i></span><b><span class="bs-hp-n">12</span><span class="bs-hp-l"> to go</span></b></div>
<div class="rd-stat"><span>Time <b class="rd-time">0:00</b></span></div>
<button class="rd-pause" type="button" aria-label="Pause"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg></button>
</div>
<div class="rd-stage" tabindex="-1" role="application" aria-label="Boss board. Strike up, right, down or left with the arrow keys.">
${BOARD}
<div class="rd-cover">
<div data-state="ready">
<h3>He's come for the amrita</h3>
<p>Svarbhanu waits at one side, which glows, then charges at the pot. Strike that side as he crosses the dotted ring. Halfway, he splits into <b>Rahu</b> and <b>Ketu</b>, who come from opposite sides.</p>
<p>Twelve strikes win. Three lamps.</p>
<div class="rd-keys" aria-hidden="true"><span>↑</span><span>←</span><span>↓</span><span>→</span></div>
<p>Arrow keys, or tap that side of the board.</p>
<div class="row2"><button type="button" data-act="start">Face Svarbhanu</button></div>
</div>
<div data-state="paused" hidden><h3>Paused</h3><div class="row2"><button type="button" data-act="resume">Keep going</button><button type="button" class="ghost" data-act="quit">Stop</button></div></div>
<div data-state="won" hidden>
<h3>The amrita is safe</h3>
<p>You turned back Svarbhanu, Rahu and Ketu in <b class="bs-at">0:00</b>. <span class="rd-best"></span></p>
<div class="row2"><button type="button" data-act="start">Fight again</button><a class="ghost" href="/credits/#after">See your credits line</a></div>
</div>
<div data-state="lost" hidden>
<h3>He got away with the pot</h3>
<p>The last lamp went out at <b class="bs-at">0:00</b>, with <b class="bs-left">0 strikes</b> to go.</p>
<div class="row2"><button type="button" data-act="start">Try again</button><button type="button" class="ghost" data-act="close">Close</button></div>
</div>
</div>
</div>
<div class="bs-sr" role="status" aria-live="polite"><span class="rd-say"></span></div>
</div>`;
    document.body.append(dlg);
    board = dlg.querySelector('.bs-board');
    svg = dlg.querySelector('svg.rd-field');
    layer = svg.querySelector('.rd-foes');
    flashes = svg.querySelector('.rd-flashes');
    camp = svg.querySelector('.rd-camp');
    warns = svg.querySelectorAll('.bs-warns path');
    cover = dlg.querySelector('.rd-cover');
    timeEl = dlg.querySelector('.rd-time');
    hpEl = dlg.querySelector('.bs-hp-bar i');
    hpBox = dlg.querySelector('.bs-hp');
    lampBox = dlg.querySelector('.rd-lamps');
    lampEls = [...dlg.querySelectorAll('.rd-lamp')];
    say = dlg.querySelector('.rd-say');

    dlg.querySelector('.bs-x').addEventListener('click', () => dlg.close());
    dlg.querySelector('.rd-pause').addEventListener('click', pause);
    dlg.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (b) ({ start, resume, quit: () => { reset(); show('ready'); }, close: () => dlg.close() })[b.dataset.act]();
    });
    // Escape pauses a running fight instead of closing the box
    dlg.addEventListener('cancel', (e) => { if (running) { e.preventDefault(); pause(); } });
    dlg.addEventListener('close', () => {
      stop();
      reset();
      // opener can be a function, for a button that main.js redraws while the fight is open
      const back = typeof opener === 'function' ? opener() : opener;
      if (back && back.isConnected) back.focus({ preventScroll: true });
    });
    dlg.addEventListener('keydown', (e) => {
      if (!running) return;
      const lane = KEYS[e.key] || KEYS[e.key.length === 1 ? e.key.toLowerCase() : ''];
      if (lane) { e.preventDefault(); if (!e.repeat) strike(lane); }
      else if (e.key === 'p' || e.key === 'P') { e.preventDefault(); pause(); }
    });
    svg.addEventListener('pointerdown', (e) => {
      if (!running) return;
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * 400 - C, y = (e.clientY - r.top) / r.height * 400 - C;
      strike(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'E' : 'W') : (y > 0 ? 'S' : 'N'));
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  }

  function show(state, quiet) {
    cover.hidden = false;
    cover.querySelectorAll('[data-state]').forEach((p) => { p.hidden = p.dataset.state !== state; });
    const b = cover.querySelector('[data-state="' + state + '"] button');
    if (b && !quiet) b.focus({ preventScroll: true });
  }
  function hud() {
    timeEl.textContent = clock(t);
    hpEl.style.transform = 'scaleX(' + (hp / HP) + ')';
    dlg.querySelector('.bs-hp-n').textContent = hp;
    hpBox.setAttribute('aria-label', (phase === 1 ? 'Svarbhanu' : 'Rahu and Ketu') + ': ' + hp + ' of ' + HP + ' strikes to go');
    lampEls.forEach((l, i) => l.classList.toggle('out', i >= lamps));
    lampBox.setAttribute('aria-label', lamps + (lamps === 1 ? ' lamp left' : ' lamps left'));
  }
  function warn(lane, on) {
    warns.forEach((w) => { if (w.dataset.lane === lane) w.classList.toggle('on', on); });
  }
  function place(f) {
    const [dx, dy] = DIRS[f.lane];
    f.g.setAttribute('transform', 'translate(' + (C + dx * f.d).toFixed(1) + ' ' + (C + dy * f.d).toFixed(1) + ')');
  }
  function add(href, cls) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', cls);
    const u = document.createElementNS(NS, 'use');
    u.setAttribute('href', href);
    g.append(u);
    layer.append(g);
    return g;
  }
  function pick(not) {
    const free = 'NESW'.split('').filter((l) => !not.includes(l));
    return free[Math.floor(Math.random() * free.length)];
  }

  // one charge: Svarbhanu alone, or after the split Rahu and Ketu from opposite sides
  function charge() {
    const done = HP - hp;
    if (phase === 1) {
      const lane = pick([lastLane, ...minions.filter((m) => m.d < WAIT).map((m) => m.lane)]);
      lastLane = lane;
      heads.push(head('svar', lane, Math.max(0.7, 1.1 - done * 0.06), 115 + done * 6));
      say.textContent = 'Svarbhanu on the ' + NAMES[lane] + '.';
    } else {
      const a = pick([lastLane]), b = OPP[a];
      lastLane = a;
      const first = Math.random() < 0.5 ? 'rahu' : 'ketu';
      heads.push(head(first, a, 0.85, 130), head(first === 'rahu' ? 'ketu' : 'rahu', b, 1.3, 130));
      say.textContent = WHO[first] + ' on the ' + NAMES[a] + ', then ' + WHO[first === 'rahu' ? 'ketu' : 'rahu'] + ' on the ' + NAMES[b] + '.';
    }
  }
  function head(kind, lane, wait, speed) {
    const h = { kind, lane, d: WAIT, mode: 'wait', timer: wait, speed, g: add('#bs-' + kind, 'bs-boss') };
    place(h);
    warn(lane, true);
    return h;
  }
  function minion() {
    const lane = pick(heads.map((h) => h.lane));
    const m = { lane, d: START, speed: 78, g: add('#bs-asura', 'rd-foe') };
    place(m);
    minions.push(m);
  }
  function flash(lane, hit) {
    const [dx, dy] = DIRS[lane];
    const f = document.createElementNS(NS, 'use');
    f.setAttribute('href', hit ? '#bs-strike' : '#bs-whiff');
    f.setAttribute('transform', 'translate(' + (C + dx * 84) + ' ' + (C + dy * 84) + ') rotate(' + { N: 0, E: 90, S: 180, W: 270 }[lane] + ')');
    f.setAttribute('class', 'rd-fx');
    flashes.append(f);
    setTimeout(() => f.remove(), reduce ? 160 : 320);
  }
  function retreat(h) {
    h.mode = 'back';
    warn(h.lane, false);
    h.g.classList.add('gone');
  }
  function strike(lane) {
    if (!running || cool > 0) return;
    let target = null;
    for (const h of heads) if (h.lane === lane && h.mode === 'charge' && h.d <= REACH && (!target || h.d < target.d)) target = h;
    for (const m of minions) if (m.lane === lane && m.d <= REACH && (!target || m.d < target.d)) target = m;
    flash(lane, !!target);
    if (!target) { snd('whiff'); cool = 0.38; board.classList.add('rd-miss'); setTimeout(() => board.classList.remove('rd-miss'), 200); return; }
    cool = 0.12;
    snd('hit');
    if (!target.kind) {
      minions = minions.filter((m) => m !== target);
      target.g.classList.add('gone');
      setTimeout(() => target.g.remove(), 360);
      return;
    }
    hp -= 1;
    retreat(target);
    if (!reduce) target.g.classList.add('hit');
    if (hp <= 0) { hud(); end(true); return; }
    if (phase === 1 && hp <= SPLIT) split();
    else say.textContent = WHO[target.kind] + ' struck. ' + hp + ' to go.';
    hud();
  }
  function split() {
    phase = 2;
    heads.forEach(retreat);
    minions.forEach((m) => { m.g.classList.add('gone'); setTimeout(() => m.g.remove(), 360); });
    minions = [];
    gap = 1.6;
    board.classList.add('bs-split');
    setTimeout(() => board.classList.remove('bs-split'), 1200);
    say.textContent = 'Svarbhanu splits into Rahu and Ketu. ' + hp + ' to go.';
  }
  function breach(f) {
    lamps -= 1;
    snd('breach');
    if (!reduce) { camp.classList.remove('shake'); void camp.getBBox(); camp.classList.add('shake'); }
    if (f.kind) retreat(f);
    else { minions = minions.filter((m) => m !== f); f.g.remove(); }
    say.textContent = lamps ? (f.kind ? WHO[f.kind] : 'An asura') + ' reached the pot from the ' + NAMES[f.lane] + '. ' + lamps + (lamps === 1 ? ' lamp' : ' lamps') + ' left.' : '';
    hud();
    if (!lamps) end(false);
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt; cool = Math.max(0, cool - dt);
    for (const h of [...heads]) {
      if (h.mode === 'wait') { h.timer -= dt; if (h.timer <= 0) { h.mode = 'charge'; warn(h.lane, false); } }
      else if (h.mode === 'charge') { h.d -= h.speed * dt; if (h.d <= CAMP) { breach(h); if (!running) return; } }
      else { h.d += 420 * dt; if (h.d > START + 30) { h.g.remove(); heads = heads.filter((x) => x !== h); } }
      if (heads.includes(h)) place(h);
    }
    for (const m of [...minions]) { m.d -= m.speed * dt; if (m.d <= CAMP) { breach(m); if (!running) return; } else place(m); }
    if (!heads.length) { gap -= dt; if (gap <= 0) { charge(); gap = phase === 1 ? 0.45 : 0.6; } }
    if (phase === 1) { mNext -= dt; if (mNext <= 0) { minion(); mNext = 2.6 + Math.random() * 1.2; } }
    hud();
    raf = requestAnimationFrame(frame);
  }
  function reset() {
    heads.concat(minions).forEach((f) => f.g.remove());
    heads = []; minions = []; t = 0; hp = HP; lamps = 3; cool = 0; gap = 0.5; mNext = 1.8; phase = 1; lastLane = '';
    warns.forEach((w) => w.classList.remove('on'));
    board.classList.remove('rd-on', 'bs-split');
    hud();
  }
  function stop() { running = false; cancelAnimationFrame(raf); board.classList.remove('rd-on'); }
  function start() {
    stop();
    reset();
    cover.hidden = true;
    board.classList.add('rd-on');
    board.querySelector('.rd-stage').focus({ preventScroll: true });
    say.textContent = 'The fight has started. Strike with the arrow keys.';
    snd('start');
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function end(won) {
    stop();
    heads.concat(minions).forEach((f) => f.g.classList.add('gone'));
    warns.forEach((w) => w.classList.remove('on'));
    const box = cover.querySelector('[data-state="' + (won ? 'won' : 'lost') + '"]');
    box.querySelector('.bs-at').textContent = clock(t);
    if (won) {
      const secs = Math.max(1, Math.round(t)), isBest = !best || secs < best;
      if (isBest) { best = secs; try { localStorage.setItem(KEY, JSON.stringify({ best })); } catch (e) { /* fine */ } }
      box.querySelector('.rd-best').textContent = isBest ? 'Your best time on this browser.' : 'Your best here: ' + clock(best) + '.';
      document.dispatchEvent(new CustomEvent('extras:boss', { detail: { best } }));
      say.textContent = 'The amrita is safe. You won in ' + clock(t) + '.';
    } else {
      box.querySelector('.bs-left').textContent = hp + (hp === 1 ? ' strike' : ' strikes');
      say.textContent = 'He got away with the pot, with ' + hp + ' strikes to go.';
    }
    snd(won ? 'win' : 'lose');
    show(won ? 'won' : 'lost');
  }
  function pause() {
    if (!running) return;
    stop();
    show('paused');
  }
  function resume() {
    cover.hidden = true;
    board.classList.add('rd-on');
    board.querySelector('.rd-stage').focus({ preventScroll: true });
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  window.siteBoss = {
    open(from) {
      if (!dlg) build();
      opener = from || document.activeElement;
      best = readBest();
      reset();
      dlg.showModal();
      show('ready');
    },
  };
})();
