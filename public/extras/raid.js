/* Hold the camp: a 30-second asura raid on the not-found page (public/404.html), one of the
   hidden extras. Asuras walk in from four sides toward the camp in the middle; strike a side
   (arrow keys, WASD, or a tap on that side of the board) when one crosses the dotted ring. Three
   lamps; each asura that reaches the camp puts one out. Hold for 30 seconds with a lamp still lit
   to win, which earns the "Held the camp" achievement. The best score is kept only in this
   browser (localStorage key "extras-raid"); nothing is sent anywhere.

   404.html has the board's markup in <section data-raid>, links /extras/raid.css in its <head>
   (so the page doesn't move when this arrives) and loads this file with
   <script src="/extras/raid.js" defer>. The .rd-js class it adds swaps the "needs JavaScript"
   line for the Start button. */
(() => {
  'use strict';
  const sec = document.querySelector('[data-raid]');
  const board = document.getElementById('raid');
  if (!sec || !board) return;
  board.classList.add('rd-js');

  const svg = board.querySelector('svg.rd-field');
  const layer = svg.querySelector('.rd-foes');
  const flashes = svg.querySelector('.rd-flashes');
  const camp = svg.querySelector('.rd-camp');
  const cover = board.querySelector('.rd-cover');
  const timeEl = board.querySelector('.rd-time');
  const scoreEl = board.querySelector('.rd-score');
  const lampBox = board.querySelector('.rd-lamps');
  const lampEls = [...board.querySelectorAll('.rd-lamp')];
  const say = board.querySelector('.rd-say');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const C = 200, START = 236, CAMP = 52, REACH = 122, LEN = 30;
  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const KEYS = { ArrowUp: 'N', ArrowRight: 'E', ArrowDown: 'S', ArrowLeft: 'W', w: 'N', d: 'E', s: 'S', a: 'W' };
  const NAMES = { N: 'top', E: 'right', S: 'bottom', W: 'left' };
  let foes = [], t = 0, last = 0, nextSpawn = 0, lamps = 3, score = 0, cool = 0, running = false, raf = 0, lastLane = '';
  // small sounds, only if the visitor turned sound on in the footer (/extras/sound.js)
  const snd = (n) => window.siteSound && window.siteSound.play(n);
  let best = 0;
  try { best = +localStorage.getItem('extras-raid') || 0; } catch (e) { /* fine */ }

  function show(state, quiet) {
    cover.hidden = false;
    cover.querySelectorAll('[data-state]').forEach((p) => { p.hidden = p.dataset.state !== state; });
    const b = cover.querySelector('[data-state="' + state + '"] button');
    if (b && !quiet) b.focus({ preventScroll: true });
  }
  function hud() {
    timeEl.textContent = '0:' + String(Math.max(0, Math.ceil(LEN - t))).padStart(2, '0');
    scoreEl.textContent = score;
    lampEls.forEach((l, i) => l.classList.toggle('out', i >= lamps));
    lampBox.setAttribute('aria-label', lamps + (lamps === 1 ? ' lamp left' : ' lamps left'));
  }
  function spawn() {
    let lane;
    do lane = 'NESW'[Math.floor(Math.random() * 4)]; while (lane === lastLane && Math.random() < 0.5);
    lastLane = lane;
    const big = t > 10 && Math.random() < 0.22;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'rd-foe' + (big ? ' big' : ''));
    const u = document.createElementNS(NS, 'use');
    u.setAttribute('href', big ? '#rd-asura-big' : '#rd-asura');
    g.append(u);
    layer.append(g);
    const speed = (70 + 60 * (t / LEN)) * (big ? 0.72 : 1);
    foes.push({ lane, d: START, hp: big ? 2 : 1, speed, g, big });
  }
  function place(f) {
    const [dx, dy] = DIRS[f.lane];
    f.g.setAttribute('transform', 'translate(' + (C + dx * f.d).toFixed(1) + ' ' + (C + dy * f.d).toFixed(1) + ')');
  }
  function flash(lane, hit) {
    const [dx, dy] = DIRS[lane];
    const f = document.createElementNS(NS, 'use');
    f.setAttribute('href', hit ? '#rd-strike' : '#rd-whiff');
    const ang = { N: 0, E: 90, S: 180, W: 270 }[lane];
    f.setAttribute('transform', 'translate(' + (C + dx * 84) + ' ' + (C + dy * 84) + ') rotate(' + ang + ')');
    f.setAttribute('class', 'rd-fx');
    flashes.append(f);
    setTimeout(() => f.remove(), reduce ? 160 : 320);
  }
  function strike(lane) {
    if (!running || cool > 0) return;
    let target = null;
    for (const f of foes) if (f.lane === lane && f.d <= REACH && (!target || f.d < target.d)) target = f;
    flash(lane, !!target);
    if (!target) { snd('whiff'); cool = 0.38; board.classList.add('rd-miss'); setTimeout(() => board.classList.remove('rd-miss'), 200); return; }
    cool = 0.12;
    target.hp -= 1;
    if (target.hp > 0) { snd('dent'); target.d += 46; target.g.classList.add('dent'); place(target); return; }
    score += 1;
    snd('hit');
    foes = foes.filter((f) => f !== target);
    const g = target.g;
    g.classList.add('gone');
    if (!reduce) { const [dx, dy] = DIRS[lane]; g.setAttribute('transform', 'translate(' + (C + dx * (target.d + 60)) + ' ' + (C + dy * (target.d + 60)) + ')'); }
    setTimeout(() => g.remove(), 360);
    hud();
  }
  function breach(f) {
    foes = foes.filter((x) => x !== f);
    f.g.remove();
    lamps -= 1;
    snd('breach');
    if (!reduce) { camp.classList.remove('shake'); void camp.getBBox(); camp.classList.add('shake'); }
    say.textContent = lamps ? 'An asura got through from the ' + NAMES[f.lane] + '. ' + lamps + (lamps === 1 ? ' lamp' : ' lamps') + ' left.' : '';
    hud();
    if (!lamps) end(false);
  }
  function frame(now) {
    if (!running) return;
    // the jump menu, the terminal or the contact box opened on top: stop the clock
    if (document.querySelector('dialog[open]')) { pause(); return; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt; cool = Math.max(0, cool - dt);
    nextSpawn -= dt;
    if (nextSpawn <= 0) { spawn(); nextSpawn = 1.15 - 0.62 * (t / LEN); }
    for (const f of [...foes]) { f.d -= f.speed * dt; if (f.d <= CAMP) breach(f); else place(f); }
    if (!running) return;
    hud();
    if (t >= LEN) { end(true); return; }
    raf = requestAnimationFrame(frame);
  }
  function start() {
    cancelAnimationFrame(raf);
    foes.forEach((f) => f.g.remove());
    foes = []; t = 0; lamps = 3; score = 0; cool = 0; nextSpawn = 0.6; lastLane = '';
    hud();
    cover.hidden = true;
    board.classList.add('rd-on');
    board.querySelector('.rd-stage').focus({ preventScroll: true });
    say.textContent = 'Raid started. 30 seconds. Strike with the arrow keys.';
    snd('start');
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function end(won) {
    running = false;
    cancelAnimationFrame(raf);
    board.classList.remove('rd-on');
    foes.forEach((f) => f.g.classList.add('gone'));
    const isBest = score > best;
    if (isBest) { best = score; try { localStorage.setItem('extras-raid', String(best)); } catch (e) { /* fine */ } }
    const box = cover.querySelector('[data-state="' + (won ? 'won' : 'lost') + '"]');
    box.querySelector('.rd-n').textContent = score + (score === 1 ? ' asura' : ' asuras');
    box.querySelector('.rd-at') && (box.querySelector('.rd-at').textContent = '0:' + String(Math.max(0, Math.ceil(LEN - t))).padStart(2, '0'));
    box.querySelector('.rd-best').textContent = isBest && score ? 'A new best on this browser.' : 'Your best here: ' + best + '.';
    show(won ? 'won' : 'lost');
    snd(won ? 'win' : 'lose');
    say.textContent = won ? 'You held the camp. ' + score + ' asuras turned back.' : 'The asuras took the camp. ' + score + ' turned back.';
    if (won && window.siteExtras) window.siteExtras.earn('raid');
  }
  function pause() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    board.classList.remove('rd-on');
    show('paused');
  }
  function resume() {
    cover.hidden = true;
    board.classList.add('rd-on');
    board.querySelector('.rd-stage').focus({ preventScroll: true });
    running = true; last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  board.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    ({ start, resume, quit: () => { show('ready'); foes.forEach((f) => f.g.remove()); foes = []; t = 0; lamps = 3; score = 0; hud(); } })[b.dataset.act]();
  });
  svg.addEventListener('pointerdown', (e) => {
    if (!running) return;
    e.preventDefault();
    const r = svg.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 400 - C, y = (e.clientY - r.top) / r.height * 400 - C;
    strike(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'E' : 'W') : (y > 0 ? 'S' : 'N'));
  });
  addEventListener('keydown', (e) => {
    if (!running || document.querySelector('dialog[open]')) return;
    const lane = KEYS[e.key] || KEYS[e.key.toLowerCase && e.key.toLowerCase()];
    if (lane) { e.preventDefault(); if (!e.repeat) strike(lane); }
    else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); pause(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  board.querySelector('.rd-pause').addEventListener('click', pause);
  hud();
  show('ready', true);
})();
