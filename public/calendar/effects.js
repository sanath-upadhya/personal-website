/* The calendar's effects, one per moment in /calendar/moments.js. /calendar/today.js loads this
   file only on days that have a moment, and calls calEffects.run(). Everything sits on top of the
   page (absolute or fixed, and pointer-events off except what you can tap), so nothing on the page
   moves when an effect starts. With reduced motion, every effect is drawn once and stays still.
   The greeting bar's close button hides the effects for the rest of the visit. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PATH = location.pathname;
  const HOME = PATH === '/' || PATH === '/index.html';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  let undo = [];
  const keep = (fn) => undo.push(fn);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // add a block of markup; it's removed again by stop()
  function add(parent, html, cls, first) {
    if (!parent) return null;
    const d = document.createElement('div');
    d.className = cls; d.innerHTML = html;
    if (first) parent.prepend(d); else parent.append(d);
    keep(() => d.remove());
    return d;
  }
  function htmlClass(c) { document.documentElement.classList.add(c); keep(() => document.documentElement.classList.remove(c)); }
  const hour = () => (window.calNow || new Date()).getHours();
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // a small sound, only if the visitor turned sound on (/extras/sound.js)
  const snd = (n, i) => window.siteSound && window.siteSound.play(n, i);

  // achievements live in /extras/main.js, which may still be loading
  let PREVIEW = false;
  async function earn(id) {
    if (PREVIEW) return; // previews (?moment=, ?date=) don't count
    for (let i = 0; i < 40 && !(window.siteExtras && window.siteExtras.earn); i++) await wait(250);
    if (window.siteExtras && window.siteExtras.earn) window.siteExtras.earn(id);
  }
  // run fn once a part of the page comes on screen
  function seen(node, fn, threshold) {
    if (!node) return;
    if (STILL || !('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: threshold || 0.15 });
    io.observe(node); keep(() => io.disconnect());
  }

  /* ---------- greeting bar under the header, shared by every moment ---------- */
  let bar = null;
  function hello(icon, html, colours) {
    if (!bar) {
      // a card fixed to the bottom of the screen, so nothing on the page moves when it appears;
      // after a few seconds it folds down to its icons, and a tap opens it again
      bar = document.createElement('div');
      bar.className = 'cal-hi';
      bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', "Today on this site");
      bar.innerHTML = '<div class="cal-stripe" hidden></div><div class="wrap"><button class="cal-lines" type="button" aria-expanded="true"></button><button class="x" type="button" aria-label="Hide today\'s greeting and effects"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
      document.body.append(bar);
      const lines = bar.querySelector('.cal-lines');
      const fold = (on) => { bar.classList.toggle('min', on); lines.setAttribute('aria-expanded', String(!on)); };
      lines.addEventListener('click', () => fold(!bar.classList.contains('min')));
      const t = setTimeout(() => fold(true), 12000);
      keep(() => clearTimeout(t));
      const b = bar;
      keep(() => { b.remove(); bar = null; });
      b.querySelector('.x').addEventListener('click', () => {
        stop();
        try { sessionStorage.setItem('cal-off', '1'); } catch (e) { /* ignore */ }
      });
    }
    if (colours) {
      const s = bar.querySelector('.cal-stripe');
      s.hidden = false;
      s.style.background = 'linear-gradient(90deg,' + colours.map((c, i) => c + ' ' + (i * 100 / colours.length) + '% ' + ((i + 1) * 100 / colours.length) + '%').join(',') + ')';
    }
    const line = document.createElement('span');
    line.className = 'cal-line';
    line.innerHTML = '<span class="ic" aria-hidden="true">' + (icon || '') + '</span><span class="tx">' + html + '</span>';
    bar.querySelector('.cal-lines').append(line);
    return line;
  }
  const kn = (s) => ' <span class="kn" lang="kn">' + s + '</span>';
  const en = (s) => '<span class="en">' + s + '</span>';

  /* ---------- small drawings ---------- */
  const G = {
    diya: '<svg viewBox="0 0 60 70"><circle class="gl" cx="30" cy="30" r="27" fill="url(#cal-glow)"/><path class="fl" d="M30 11C36 23 38.5 31 30 40C21.5 31 24 23 30 11Z" fill="url(#cal-flame)"/><path d="M30 40v-4" stroke="#3a1a0c" stroke-width="1.6" stroke-linecap="round"/><path d="M5 41Q30 38 55 41Q52 61 30 64Q8 61 5 41Z" fill="url(#cal-clay)"/><ellipse cx="30" cy="41" rx="25" ry="5" fill="#f08a45"/><ellipse cx="30" cy="41" rx="19" ry="3" fill="#7a2e12"/><g fill="#ffc857"><circle cx="15" cy="50" r="1.8"/><circle cx="23" cy="53" r="1.8"/><circle cx="30" cy="54" r="1.8"/><circle cx="37" cy="53" r="1.8"/><circle cx="45" cy="50" r="1.8"/></g><path d="M12 56Q30 61 48 56" stroke="#ffc857" stroke-width="1.3" fill="none"/></svg>',
    kite: (a, b) => '<svg viewBox="0 0 40 60"><path d="M20 2 38 22 20 46 2 22Z" fill="' + a + '"/><path d="M20 2 38 22 20 22Z M20 22 2 22 20 46Z" fill="' + b + '"/><path d="M20 46q-4 6 0 12" stroke="#8fd3ff" stroke-width="2" fill="none"/></svg>',
    snow: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffc857" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 15A7.5 7.5 0 0 1 15 3Z" fill="#fff4c2"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffc857" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.5" fill="#ffc857"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M19.4 4.6l-2.1 2.1M6.7 17.3l-2.1 2.1"/></svg>',
    leaf: '<svg viewBox="0 0 24 24"><path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15Z" fill="#ff9a3c"/><path d="M5 19 15 9" stroke="#7a2e12" stroke-width="1.4"/></svg>',
    blossom: '<svg viewBox="0 0 24 24"><g fill="#ffb3c8"><circle cx="12" cy="6" r="4"/><circle cx="18" cy="11" r="4"/><circle cx="15.5" cy="18" r="4"/><circle cx="8.5" cy="18" r="4"/><circle cx="6" cy="11" r="4"/></g><circle cx="12" cy="12.5" r="2.6" fill="#ffc857"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11Z" fill="#ff5c8a"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="#8fd3ff" stroke-width="1.8" stroke-linejoin="round"><path d="M3 5c3-1 6-1 9 1v14c-3-2-6-2-9-1Z"/><path d="M21 5c-3-1-6-1-9 1v14c3-2 6-2 9-1Z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="m12 2 2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6Z" fill="#ffc857"/></svg>',
    towel: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2" fill="#8fd3ff"/><path d="M5 15h14M5 17.5h14" stroke="#ff5c8a" stroke-width="1.5"/></svg>',
    wave: '<svg viewBox="0 0 24 24" fill="none" stroke="#8fd3ff" stroke-width="2" stroke-linecap="round"><path d="M2 9c3-3 5 3 8 0s5 3 8 0 3-1 4 0M2 15c3-3 5 3 8 0s5 3 8 0 3-1 4 0"/></svg>',
    lander: '<svg viewBox="0 0 24 24" class="cal-land"><path d="M8 6h8l2 6H6Z" fill="#ffc857"/><path d="M6 12h12v3H6Z" fill="#b9cde0"/><path d="M7 15l-3 6M17 15l3 6M3 21h3M18 21h3" stroke="#b9cde0" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="9" r="1.6" fill="#071a2e"/></svg>',
    hat: '<svg viewBox="0 0 24 24"><path d="M12 2 19 20H5Z" fill="#ff5c8a"/><path d="M8 12h8M6.6 16h10.8" stroke="#ffc857" stroke-width="1.8"/><circle cx="12" cy="2.5" r="2" fill="#ffc857"/></svg>',
    cup: '<svg viewBox="0 0 24 24"><path d="M6 6h12l-1.5 14h-9Z" fill="#ffc857"/><path d="M6 6h12" stroke="#ff9a3c" stroke-width="2"/><path d="M8 10h8" stroke="#fff4c2" stroke-width="1.4"/></svg>',
    modak: '<svg viewBox="0 0 24 24"><path d="M12 3c2 4 6 7 6 11a6 6 0 0 1-12 0c0-4 4-7 6-11Z" fill="#fff4c2" stroke="#d9a441" stroke-width="1.2"/><path d="M12 6v12M9 9.5c1 3 1 6 1 9M15 9.5c-1 3-1 6-1 9" stroke="#d9a441" stroke-width=".9" fill="none"/></svg>',
    flower: '<svg viewBox="0 0 24 24"><g fill="#ff9a3c"><circle cx="12" cy="5.5" r="3.6"/><circle cx="18.2" cy="10" r="3.6"/><circle cx="15.8" cy="17.4" r="3.6"/><circle cx="8.2" cy="17.4" r="3.6"/><circle cx="5.8" cy="10" r="3.6"/></g><circle cx="12" cy="12" r="3" fill="#ffc857"/></svg>',
    flag: (cs) => '<svg viewBox="0 0 24 24">' + cs.map((c, i) => '<rect x="3" y="' + (5 + i * 14 / cs.length) + '" width="18" height="' + (14 / cs.length + 0.2) + '" fill="' + c + '"/>').join('') + '</svg>',
    elephant: '<svg viewBox="0 0 120 90"><rect x="38" y="6" width="44" height="22" rx="4" fill="#ffc857"/><path d="M38 6h44l-6-6H44Z" fill="#ff5c8a"/><path d="M44 12h32M44 18h32" stroke="#c8371e" stroke-width="2"/><path d="M24 40c0-12 14-16 34-16h18c18 0 26 8 26 22v6c0 6-4 10-10 10H34c-6 0-10-4-10-10Z" fill="#8a8f99"/><path d="M34 26h52l-8 20H42Z" fill="#c8371e"/><path d="M38 30h44" stroke="#ffc857" stroke-width="3"/><g fill="#ffc857"><circle cx="46" cy="40" r="2"/><circle cx="56" cy="42" r="2"/><circle cx="66" cy="42" r="2"/><circle cx="76" cy="40" r="2"/></g><path d="M100 40c8 2 12 8 12 16 0 8-2 14-6 18" stroke="#8a8f99" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="102" cy="36" r="12" fill="#8a8f99"/><path d="M96 26c6-4 14-2 16 4l-10 6Z" fill="#ff5c8a"/><circle cx="106" cy="34" r="1.8" fill="#071a2e"/><path d="M100 46l8 4" stroke="#fff" stroke-width="3" stroke-linecap="round"/><g fill="#7a7f89"><rect x="32" y="60" width="11" height="24" rx="3"/><rect x="48" y="60" width="11" height="24" rx="3"/><rect x="74" y="60" width="11" height="24" rx="3"/><rect x="90" y="60" width="11" height="24" rx="3"/></g></svg>',
  };

  // gradients the lamps share
  function defs() {
    if ($('#cal-defs')) return;
    const s = document.createElementNS(NS, 'svg');
    s.id = 'cal-defs'; s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'cal-defs');
    s.innerHTML = '<defs><radialGradient id="cal-glow"><stop offset="0" stop-color="#ffd36b" stop-opacity=".9"/><stop offset=".45" stop-color="#ffb13b" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a1f" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="cal-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7a1a"/><stop offset=".55" stop-color="#ffc23a"/><stop offset="1" stop-color="#fff4c2"/></linearGradient>' +
      '<linearGradient id="cal-str" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="cal-clay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9733a"/><stop offset="1" stop-color="#9c3f1c"/></linearGradient></defs>';
    document.body.prepend(s); keep(() => s.remove());
  }

  /* ---------- a canvas over the page for falling and bursting things ---------- */
  let skyApi = null;
  function sky() {
    if (skyApi) return skyApi;
    const c = document.createElement('canvas');
    c.className = 'cal-sky'; c.setAttribute('aria-hidden', 'true');
    document.body.append(c);
    const x = c.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0, raf = 0, on = !document.hidden;
    const parts = [], flows = [];
    const size = () => { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; draw(); };
    function shape(p) {
      x.globalAlpha = Math.max(0, Math.min(1, p.a * (p.life === undefined ? 1 : p.life)));
      x.fillStyle = p.col;
      if (p.k === 'leaf') {
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
        x.beginPath(); x.moveTo(0, -p.r * 2); x.quadraticCurveTo(p.r * 1.6, 0, 0, p.r * 2); x.quadraticCurveTo(-p.r * 1.6, 0, 0, -p.r * 2); x.fill();
        x.restore();
      } else if (p.k === 'heart') {
        const r = p.r; x.beginPath();
        x.moveTo(p.x, p.y + r); x.bezierCurveTo(p.x - r * 2, p.y - r * 0.4, p.x - r, p.y - r * 1.8, p.x, p.y - r * 0.7);
        x.bezierCurveTo(p.x + r, p.y - r * 1.8, p.x + r * 2, p.y - r * 0.4, p.x, p.y + r); x.fill();
      } else if (p.k === 'star') {
        const tw = 0.55 + 0.45 * Math.sin(p.w); x.globalAlpha = p.a * tw;
        x.beginPath(); x.arc(p.x, p.y * H, p.r, 0, 7); x.fill();
      } else { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); }
    }
    function draw() {
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      for (const f of flows) for (const p of f.items) shape(p);
      for (const p of parts) shape(p);
      x.globalAlpha = 1;
    }
    function tick() {
      for (const f of flows) for (const p of f.items) f.step(p);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.life -= p.fade;
        if (p.rot !== undefined) p.rot += p.spin;
      }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0 || parts[i].y > H + 40) parts.splice(i, 1);
      draw();
      raf = (on && (parts.length || flows.some((f) => f.moving))) ? requestAnimationFrame(tick) : 0;
    }
    const go = () => { if (!raf && on && !STILL) raf = requestAnimationFrame(tick); };
    const vis = () => { on = !document.hidden; if (on) go(); else { cancelAnimationFrame(raf); raf = 0; } };
    document.addEventListener('visibilitychange', vis); addEventListener('resize', size);
    size();
    skyApi = {
      // n sparks from (cx, cy), in screen pixels
      burst(cx, cy, cols, n, speed, opts) {
        if (STILL) return;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + Math.random() * 0.2, s = (speed || 2.6) * (0.6 + Math.random() * 0.6);
          parts.push(Object.assign({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.035, drag: 0.985, life: 1, fade: 0.013, r: 2.1, a: 1, col: cols[i % cols.length] }, opts || {}));
        }
        go();
      },
      // things that keep falling (or, for stars, twinkle in place)
      flow(kind, n, cols) {
        const make = (top) => {
          const p = { k: kind, x: Math.random() * W, y: top ? -12 : Math.random() * H, w: Math.random() * 6.28, a: 0.45 + Math.random() * 0.5, col: cols[Math.floor(Math.random() * cols.length)] };
          if (kind === 'snow') Object.assign(p, { r: 1 + Math.random() * 2.4, v: 0.35 + Math.random() * 0.7 });
          if (kind === 'leaf') Object.assign(p, { r: 3 + Math.random() * 3, v: 0.5 + Math.random() * 0.8, rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.04, a: 0.85 });
          if (kind === 'star') Object.assign(p, { y: Math.random() * 0.42, r: 0.6 + Math.random() * 1.2, a: 0.35 + Math.random() * 0.6 });
          return p;
        };
        const f = {
          moving: !STILL, items: Array.from({ length: n }, () => make(false)),
          step(p) {
            if (kind === 'star') { p.w += 0.03; return; }
            p.y += p.v; p.w += 0.012; p.x += Math.sin(p.w) * (kind === 'leaf' ? 0.8 : 0.35);
            if (p.rot !== undefined) p.rot += p.spin;
            if (p.y > H + 12) Object.assign(p, make(true));
          },
        };
        flows.push(f); draw(); go();
        return f;
      },
      draw,
    };
    keep(() => { cancelAnimationFrame(raf); c.remove(); document.removeEventListener('visibilitychange', vis); removeEventListener('resize', size); skyApi = null; });
    return skyApi;
  }
  const count = (perPx, max) => Math.round(Math.min(max, innerWidth / perPx));
  function fireworks(n, cols) {
    if (STILL) return;
    const s = sky();
    for (let i = 0; i < n; i++) {
      setTimeout(() => s.burst(innerWidth * (0.18 + Math.random() * 0.64), innerHeight * (0.14 + Math.random() * 0.3), [cols[Math.floor(Math.random() * cols.length)]], 46), 200 + i * 650);
    }
  }
  const PI = '3.1415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679821480865132823066470938446095505822317253594081284811174502841027019385211055596446229489549303819644288109756659334461284756482337867831652712019091456485669234603486104543266482133936072602491412737245870066063';
  const FW = ['#ffc857', '#ff5c8a', '#8fd3ff', '#fff4c2', '#ff9a3c'];
  // after dark on the visitor's clock: a few fireworks on the first scroll
  function nightFireworks(fromHour, cols) {
    if (STILL || hour() < fromHour) return;
    const go = () => fireworks(6, cols || FW);
    addEventListener('scroll', go, { once: true, passive: true });
    keep(() => removeEventListener('scroll', go));
  }
  // once per day per browser, for fireworks that greet the first visit
  function firstToday(key) {
    const k = 'cal-' + key + '-' + (window.calNow || new Date()).toDateString();
    try { if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); } catch (e) { /* ignore */ }
    return true;
  }

  /* ---------- things along the top edge of the footer, and in its corner ---------- */
  const footer = () => $('body > footer') || $('footer');
  function footerTop(html, cls) { return add(footer(), html, 'cal-ftop ' + (cls || ''), true); }
  function corner(html, cls) { return add(footer(), html, 'cal-corner ' + (cls || '')); }
  // a strip that hangs just under the greeting bar
  function under(html, cls) {
    const lay = add(document.body, html, 'cal-under ' + (cls || ''));
    const place = () => { const h = $('header.top'); if (h) lay.style.top = (h.offsetTop + h.offsetHeight) + 'px'; };
    place(); addEventListener('resize', place); keep(() => removeEventListener('resize', place));
    return lay;
  }
  // an overlay inside one of the home page's cards
  function onCard(node, html, cls) {
    if (!node) return null;
    node.classList.add('cal-host'); keep(() => node.classList.remove('cal-host'));
    return add(node, html, 'cal-oncard ' + (cls || ''));
  }
  const appCard = (name) => $$('.app').find((a) => (a.querySelector('h3') || {}).textContent && a.querySelector('h3').textContent.includes(name));

  /* ---------- kites ---------- */
  const KITES = [
    // desktop [left %, top px, size px], phone [left %, top px, size px], drift px, seconds
    [[62, 40, 58], [70, 34, 44], 80, 17],
    [[80, 170, 46], [50, 440, 30], -60, 21],
    [[44, 250, 38], [74, 380, 36], 70, 19],
    [[38, 24, 42], null, 90, 23],
  ];
  function kiteSvg(a, b) {
    return '<svg viewBox="0 0 40 96" aria-hidden="true"><g class="bob">' +
      '<path class="str" d="M20 30C8 80-20 130-70 190" stroke="url(#cal-str)" stroke-width="1.2" fill="none"/>' +
      '<path d="M20 0 40 22 20 52 0 22Z" fill="' + a + '"/><path d="M20 0 40 22 20 22Z M20 22 0 22 20 52Z" fill="' + b + '"/>' +
      '<path d="M20 0V52M0 22H40" stroke="#071a2e" stroke-opacity=".45" stroke-width="1"/>' +
      '<path d="M20 52q-6 8 0 14t0 14q-5 6 0 12" stroke="' + b + '" stroke-width="1.6" fill="none"/>' +
      '<path d="M15 62 20 66 15 70Z M25 62 20 66 25 70Z M15 77 20 81 15 85Z M25 77 20 81 25 85Z" fill="' + a + '"/></g></svg>';
  }
  function kites(colours) {
    defs();
    const phone = innerWidth < 640;
    const layer = add(document.body, '', 'cal-kites');
    const head = $('header.top');
    if (head) layer.style.top = (head.offsetTop + head.offsetHeight) + 'px';
    let cut = false;
    KITES.forEach((k, i) => {
      const at = phone ? k[1] : k[0];
      if (!at) return;
      const [a, b] = colours[i % colours.length];
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'cal-kite';
      btn.setAttribute('aria-label', 'Cut kite ' + (i + 1) + "'s string");
      const dx = phone ? Math.round(k[2] / -4) : k[2];
      btn.style.cssText = 'left:' + at[0] + '%;top:' + at[1] + 'px;--s:' + at[2] + 'px;--dx:' + dx + 'px;--d:' + k[3] + 's;--dl:-' + (i * 3.1) + 's';
      btn.innerHTML = kiteSvg(a, b);
      btn.addEventListener('click', () => {
        if (btn.classList.contains('cut')) return;
        btn.classList.add('cut'); btn.setAttribute('aria-label', 'Kite string cut');
        snd('kite');
        if (!cut) { cut = true; earn('kite'); }
      });
      layer.append(btn);
    });
  }

  /* ---------- rangoli and pookalam ---------- */
  function rangoli() {
    let p = '', q = '', dots = '';
    for (let i = 0; i < 8; i++) p += '<ellipse class="d d2" pathLength="100" cx="0" cy="-27" rx="8" ry="17" transform="rotate(' + i * 45 + ')"/>';
    for (let i = 0; i < 8; i++) q += '<path class="d d3" pathLength="100" d="M0-44 6-37 0-30-6-37Z" transform="rotate(' + (i * 45 + 22.5) + ')"/>';
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; dots += '<circle cx="' + (47 * Math.sin(a)).toFixed(1) + '" cy="' + (-47 * Math.cos(a)).toFixed(1) + '" r="1.6"/>'; }
    return '<svg viewBox="-50 -50 100 100" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle class="d" pathLength="100" r="12" stroke="#071a2e" stroke-width="2.4"/><circle class="d" pathLength="100" r="6" stroke="#ffc857" stroke-width="2.4"/>' +
      '<g stroke="#fff" stroke-width="2">' + p + '</g><g stroke="#ffc857" stroke-width="1.8">' + q + '</g>' +
      '<circle class="dots" r="40" stroke="#071a2e" stroke-width="1.4" stroke-dasharray="2 4"/><g class="dots" fill="#071a2e">' + dots + '</g></svg>';
  }
  function pookalam() {
    // rings of petals, outside in, the way a pookalam is laid
    const rings = [[44, 24, '#7a2e8a', 7], [35, 20, '#ff9a3c', 6.5], [26, 16, '#ffc857', 6], [17, 12, '#c8371e', 5.5], [8, 8, '#fff4c2', 5]];
    let g = '';
    rings.forEach(([r, n, col, s], k) => {
      let ring = '';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ring += '<ellipse cx="' + (r * Math.sin(a)).toFixed(1) + '" cy="' + (-r * Math.cos(a)).toFixed(1) + '" rx="' + (s * 0.55).toFixed(1) + '" ry="' + s + '" transform="rotate(' + (i * 360 / n).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1) + ' ' + (-r * Math.cos(a)).toFixed(1) + ')"/>';
      }
      g += '<g class="ring" style="--k:' + k + '" fill="' + col + '">' + ring + '</g>';
    });
    return '<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="49" fill="#2e9e5b"/>' + g + '<circle r="3" fill="#ff5c8a"/></svg>';
  }

  /* ---------- the effects ---------- */
  const FX = {
    'new-year'(c) {
      hello(G.spark, '<b>Happy New Year</b> ' + en('Welcome to ' + c.year + '.'));
      if (c.preview || firstToday('ny')) fireworks(7, FW);
    },

    sankranti() {
      hello(G.kite('#ff5c8a', '#ffc857'), '<b>Happy Sankranti</b>' + kn('ಎಳ್ಳು ಬೆಲ್ಲ ತಿಂದು ಒಳ್ಳೆ ಮಾತಾಡಿ') + en('Eat ellu bella and speak sweetly. Tap a kite to cut its string.'));
      kites([['#ff5c8a', '#ffc857'], ['#8fd3ff', '#ffffff'], ['#ffc857', '#2e9e5b'], ['#ff9a3c', '#7a5cff']]);
    },

    'republic-day'() {
      hello(G.flag(['#ff9933', '#ffffff', '#138808']), '<b>Happy Republic Day</b>', ['#ff9933', '#ffffff', '#138808']);
    },

    'vasant-panchami'() {
      htmlClass('cal-basanti');
      hello(G.flower.replace('#ff9a3c', '#ffd23f'), '<b>Happy Vasant Panchami</b> ' + en('A day for learning: Saraswati Puja.'), ['#ffd23f']);
    },

    valentines() {
      hello(G.heart, "<b>Happy Valentine's Day</b>");
      window.siteCalendar.reply.love = (cmd) => cmd === 'love' ? ['I love well-tested code.'] : null;
      if (!HOME) return;
      seen($('#apps .appgrid'), () => {
        const s = sky();
        $$('.app').slice(0, 2).forEach((a, i) => {
          const r = a.getBoundingClientRect();
          setTimeout(() => s.burst(r.left + r.width * 0.5, r.top + 20, ['#ff5c8a', '#ff8fae', '#ffc857'], 14, 1.6, { k: 'heart', r: 6, g: -0.02, fade: 0.008 }), i * 500);
        });
      });
    },

    shivaratri() {
      hello(G.moon, '<b>Maha Shivaratri</b> ' + en('A quiet night of stars and prayer.'));
      if (hour() >= 18 || hour() < 5) { sky().flow('star', count(16, 80), ['#ffffff', '#fff4c2', '#cfe9ff']); htmlClass('cal-night'); }
    },

    'pi-day'() {
      hello('<svg viewBox="0 0 24 24"><text x="12" y="18" text-anchor="middle" font-size="18" font-weight="700" fill="#8fd3ff" font-family="Georgia,serif">π</text></svg>', '<b>Happy Pi Day</b> ' + en('3.14159… Type <code>pi</code> in the terminal for more.'));
      window.siteCalendar.reply.pi = (cmd) => cmd === 'pi' ? ['314 digits of pi:', PI] : null;
      corner('<span aria-hidden="true">π</span>', 'cal-pi');
    },

    holi(c) {
      if (c.nth === 0) {
        hello('<svg viewBox="0 0 24 24"><path d="M12 3c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-4 2-5 0 2 1 3 2 3 0-3 0-5 1-8Z" fill="#ff9a3c"/><path d="M5 21h14" stroke="#b5562a" stroke-width="2.4" stroke-linecap="round"/></svg>', '<b>Holika Dahan tonight</b> ' + en('Holi colours start tomorrow.'));
        add(document.body, '', 'cal-bonfire');
        return;
      }
      hello('<svg viewBox="0 0 24 24"><circle cx="8" cy="9" r="5" fill="#ff5c8a"/><circle cx="16" cy="9" r="5" fill="#ffc857" opacity=".9"/><circle cx="12" cy="16" r="5" fill="#2e9e5b" opacity=".9"/></svg>', '<b>Happy Holi</b> ' + en('Tap anywhere to throw some colour.'));
      const cols = ['#ff5c8a', '#ffc857', '#2e9e5b', '#7a5cff', '#ff9a3c', '#8fd3ff'];
      if (STILL) { corner('<svg viewBox="0 0 100 100" aria-hidden="true">' + cols.map((col, i) => '<circle cx="' + (20 + (i % 3) * 30) + '" cy="' + (30 + Math.floor(i / 3) * 34) + '" r="16" fill="' + col + '" opacity=".85"/>').join('') + '</svg>', 'cal-gulal'); return; }
      const s = sky();
      setTimeout(() => { for (let i = 0; i < 4; i++) setTimeout(() => s.burst(innerWidth * (0.2 + i * 0.2), innerHeight * 0.35, [cols[i], cols[i + 1]], 60, 3.2, { r: 3, fade: 0.01 }), i * 180); }, 300);
      const splash = (e) => { if (e.target.closest('dialog')) return; snd('splash'); s.burst(e.clientX, e.clientY, [cols[Math.floor(Math.random() * cols.length)]], 26, 2.4, { r: 2.6 }); };
      document.addEventListener('pointerdown', splash, { passive: true });
      keep(() => document.removeEventListener('pointerdown', splash));
    },

    spring() { hello(G.blossom, '<b>Spring equinox</b> ' + en('Day and night are about equal today, and the site moves to its spring colours.')); },
    summer() { hello(G.sun, '<b>Summer solstice</b> ' + en('The longest day of the year.')); },
    autumn() { hello(G.leaf, '<b>Autumn equinox</b> ' + en('Day and night are about equal again, and the site moves to its autumn colours.')); },
    winter() {
      hello(G.snow, '<b>Winter solstice</b> ' + en('The longest night of the year.'));
      if (hour() >= 16 || hour() < 6) sky().flow('star', count(18, 70), ['#ffffff', '#cfe9ff']);
    },

    'april-fools'(c) {
      htmlClass('cal-retro');
      const win = add(document.body,
        '<div class="cal-win" role="dialog" aria-labelledby="cal-win-t"><div class="cal-win-bar"><span id="cal-win-t">Welcome to SanathOS 97</span><button type="button" class="cal-win-x" aria-label="Close">×</button></div>' +
        '<div class="cal-win-in"><p>This site is now running at 1997 speed. Please do not unplug your modem.</p><p class="cal-win-small">Happy April Fools\' Day.</p>' +
        '<div class="cal-win-acts"><button type="button" class="cal-btn" data-now>Back to now</button><button type="button" class="cal-btn" data-keep>Keep it</button></div></div></div>' +
        '<div class="cal-task"><button type="button" class="cal-btn" data-now>Back to now</button><span class="cal-clock"></span></div>', 'cal-retro-ui');
      const clock = win.querySelector('.cal-clock');
      const tickClock = () => { clock.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
      tickClock(); const t = setInterval(tickClock, 20000); keep(() => clearInterval(t));
      const dlg = win.querySelector('.cal-win');
      const hide = () => { dlg.hidden = true; };
      win.querySelector('.cal-win-x').addEventListener('click', hide);
      win.querySelector('[data-keep]').addEventListener('click', hide);
      $$('[data-now]', win).forEach((b) => b.addEventListener('click', () => {
        document.documentElement.classList.remove('cal-retro');
        win.remove();
        earn('retro');
      }));
    },

    ugadi() {
      hello('<svg viewBox="0 0 24 24"><path d="M12 3c4 3 5 8 0 18-5-10-4-15 0-18Z" fill="#2e9e5b"/><path d="M12 5v15" stroke="#1d6b3c" stroke-width="1.2"/></svg>', '<b>Happy Ugadi</b>' + kn('ಯುಗಾದಿ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು') + en('Bevu bella: a little bitter, a little sweet, for the year ahead.'));
      let leaves = '';
      const n = Math.ceil(innerWidth / 30);
      for (let i = 0; i < n; i++) {
        const x = i * 30 + 15;
        if (i % 4 === 2) { leaves += '<circle cx="' + x + '" cy="12" r="7" fill="#ff9a3c"/><circle cx="' + x + '" cy="12" r="3" fill="#ffc857"/><circle cx="' + x + '" cy="25" r="5" fill="#ff9a3c"/>'; continue; }
        leaves += '<g transform="translate(' + x + ' 6) rotate(' + ((i % 2 ? 1 : -1) * 5) + ')"><path d="M0 0c9 7 10 21 0 34-10-13-9-27 0-34Z" fill="' + (i % 2 ? '#2e9e5b' : '#3fae6a') + '"/><path d="M0 2v30" stroke="#1d6b3c" stroke-width="1.2"/></g>';
      }
      under('<svg width="100%" height="44" aria-hidden="true"><path d="M0 6H' + innerWidth + '" stroke="#ffc857" stroke-width="2.4"/>' + leaves + '</svg>', 'cal-toran');
    },

    'ram-navami'() {
      hello(G.cup, '<b>Sri Rama Navami wishes</b> ' + en('Panaka and kosambari day.'), ['#ff9933']);
    },

    'book-day'() {
      const books = (window.CAL_BOOKS || []).filter(Boolean);
      hello(G.book, '<b>Happy World Book Day</b>' + (books.length ? ' ' + en('Type <code>books</code> in the terminal for five I like.') : ''));
      if (/^\/projects\//.test(PATH)) htmlClass('cal-book');
      if (books.length) window.siteCalendar.reply.books = (cmd) => cmd === 'books' ? ['Five books I like:', ...books.map((b) => '- ' + b)] : null;
    },

    'may-4'() {
      hello(G.star, '<b>May the 4th be with you</b>');
      htmlClass('cal-force');
      window.siteCalendar.reply.force = (cmd, arg) => (cmd === 'use' && /force/.test(arg)) || cmd === 'force' ? ['The force is strong with this one. Try {help} for the rest.'] : null;
    },

    'towel-day'() {
      hello(G.towel, "<b>Happy Towel Day</b> " + en("Don't panic."));
      const lede = $('[data-not-found] .lede');
      if (lede) { const p = document.createElement('p'); p.className = 'cal-panic'; p.textContent = "Don't panic."; lede.after(p); keep(() => p.remove()); }
      window.siteCalendar.reply.towel = (cmd, arg, raw) => /\?\s*$/.test(raw) ? ['42.'] : null;
    },

    'oceans-day'() {
      hello(G.wave, '<b>World Oceans Day</b> ' + en(HOME ? 'Try churning the ocean on the Churn of Ages card.' : 'The Churn of Ages card on the home page has an ocean to churn.'));
      under('<svg width="100%" height="26" viewBox="0 0 400 26" preserveAspectRatio="none" aria-hidden="true"><path class="w1" d="M0 10Q25 2 50 10T100 10T150 10T200 10T250 10T300 10T350 10T400 10V26H0Z" fill="#f4f8ff" opacity=".9"/><path class="w2" d="M0 16Q25 8 50 16T100 16T150 16T200 16T250 16T300 16T350 16T400 16V26H0Z" fill="#8fd3ff" opacity=".55"/></svg>', 'cal-sea');
      htmlClass('cal-churnday');
    },

    'july-4'() {
      hello(G.spark, '<b>Happy Fourth of July</b> ' + en('From New York.'));
      // a small skyline on the footer's top edge, generic towers and a spire
      const T = [[0, 34], [18, 52], [34, 40], [50, 70], [66, 44], [80, 88], [96, 58], [112, 46], [128, 76], [146, 38], [160, 62], [176, 48], [192, 30]];
      const towers = T.map(([x, h]) => '<rect x="' + x + '" y="' + (96 - h) + '" width="15" height="' + h + '"/>').join('');
      const towers2 = Array.from({ length: Math.ceil(innerWidth / 210) + 1 }, (_, k) => '<g transform="translate(' + k * 210 + ' 0)">' + towers + '</g>').join('');
      add(footer(), '<svg width="100%" height="64" viewBox="0 0 ' + innerWidth + ' 96" preserveAspectRatio="xMinYMax slice" aria-hidden="true"><g fill="#071a2e" opacity=".22">' + towers2 + '</g></svg>', 'cal-skyline');
      nightFireworks(20, ['#ff5c8a', '#ffffff', '#8fd3ff']);
    },

    'moon-landing'(c) {
      hello(G.lander, '<b>Moon Landing Day</b> ' + en('On this day in 1969, people first walked on the Moon. Type <code>moon</code> in the terminal.'));
      window.siteCalendar.reply.moon = (cmd) => cmd === 'moon' ? ['The Eagle has landed. (Apollo 11, July 20, 1969)'] : null;
    },

    'sysadmin-day'() {
      hello(G.hat, '<b>Happy SysAdmin Day</b> ' + en("Thank your sysadmin today (that's me)."));
      onCard($('.mapcard'), G.hat, 'cal-hat');
    },

    'raksha-bandhan'() {
      hello(G.flower, '<b>Happy Raksha Bandhan</b> ' + en("Hold'em and Churn of Ages share the same sign-in library, so they get a rakhi too."));
      const grid = $('.appgrid'), [a, b] = $$('.app');
      if (!grid || !a || !b) return;
      grid.classList.add('cal-host'); keep(() => grid.classList.remove('cal-host'));
      const lay = add(grid, '', 'cal-rakhi');
      const draw = () => {
        const g = grid.getBoundingClientRect(), r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect();
        const side = Math.abs(r1.top - r2.top) < 10;
        const p1 = side ? [r1.right - g.left - 10, r1.top - g.top + 70] : [r1.left - g.left + r1.width * 0.5, r1.bottom - g.top - 10];
        const p2 = side ? [r2.left - g.left + 10, r2.top - g.top + 70] : [r2.left - g.left + r2.width * 0.5, r2.top - g.top + 10];
        const m = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
        lay.innerHTML = '<svg width="' + g.width + '" height="' + g.height + '" aria-hidden="true"><path d="M' + p1 + 'Q' + m[0] + ' ' + (m[1] + (side ? 26 : 0)) + ' ' + p2 + '" stroke="#c8371e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M' + p1 + 'Q' + m[0] + ' ' + (m[1] + (side ? 26 : 0)) + ' ' + p2 + '" stroke="#ffc857" stroke-width="1.2" stroke-dasharray="3 5" fill="none"/>' +
          '<g transform="translate(' + m[0] + ' ' + (m[1] + (side ? 13 : 0)) + ')"><circle r="17" fill="#ff9a3c"/><g fill="#ffc857">' + [0, 60, 120, 180, 240, 300].map((d) => '<ellipse cx="0" cy="-11" rx="4" ry="6" transform="rotate(' + d + ')"/>').join('') + '</g><circle r="6" fill="#c8371e"/><circle r="2.4" fill="#fff4c2"/></g></svg>';
      };
      draw(); addEventListener('resize', draw); keep(() => removeEventListener('resize', draw));
    },

    'independence-day'() {
      hello(G.flag(['#ff9933', '#ffffff', '#138808']), '<b>Happy Independence Day</b> ' + en('Kites over the rooftops, as on every Aug 15. Tap one to cut its string.'), ['#ff9933', '#ffffff', '#138808']);
      kites([['#ff9933', '#ffffff'], ['#ffffff', '#138808'], ['#138808', '#ff9933'], ['#ff9933', '#138808']]);
    },

    janmashtami() {
      hello('<svg viewBox="0 0 24 24"><path d="M5 10h14c0 6-3 10-7 10s-7-4-7-10Z" fill="#b5562a"/><ellipse cx="12" cy="10" rx="7" ry="2" fill="#fff4c2"/><path d="M9 4h6" stroke="#ffc857" stroke-width="2"/></svg>', '<b>Happy Janmashtami</b> ' + en('Three taps break the dahi handi.'));
      const lay = under('<button type="button" class="cal-handi" aria-label="Tap the dahi handi (3 taps break it)"><svg viewBox="0 0 80 150" aria-hidden="true"><path d="M40 0v58" stroke="#ffc857" stroke-width="2"/><g class="pot"><path d="M14 80c0-14 12-22 26-22s26 8 26 22c0 22-12 36-26 36S14 102 14 80Z" fill="#b5562a"/><path d="M16 78h48" stroke="#ffc857" stroke-width="3"/><path d="M20 92q20 8 40 0" stroke="#ff5c8a" stroke-width="2.4" fill="none"/><ellipse cx="40" cy="60" rx="14" ry="4" fill="#7a2e12"/><circle cx="28" cy="86" r="2" fill="#ffc857"/><circle cx="40" cy="89" r="2" fill="#ffc857"/><circle cx="52" cy="86" r="2" fill="#ffc857"/></g><g class="bits" fill="#b5562a"><path d="M20 90l10-6 2 14Z"/><path d="M50 84l12 4-8 10Z"/><path d="M34 104l10 2-6 10Z"/></g><g class="butter" fill="#fff4c2"><circle cx="40" cy="118" r="9"/><circle cx="28" cy="126" r="6"/><circle cx="54" cy="125" r="6"/></g></svg></button>', 'cal-handi-lay');
      const btn = lay.querySelector('.cal-handi');
      let taps = 0;
      btn.addEventListener('click', () => {
        if (taps >= 3) return;
        taps++;
        snd(taps === 3 ? 'crack' : 'tap');
        btn.classList.remove('hit'); void btn.offsetWidth; btn.classList.add('hit');
        if (taps === 3) { btn.classList.add('broke'); btn.setAttribute('aria-label', 'The dahi handi is broken'); earn('pot'); }
        else btn.setAttribute('aria-label', 'Tap the dahi handi (' + (3 - taps) + ' more to break it)');
      });
    },

    onam() {
      hello(G.flower, '<b>Happy Onam</b> ' + en('A pookalam, laid ring by ring.'));
      const p = corner(pookalam(), 'cal-pook');
      seen(p, () => p.classList.add('lay'), 0.3);
    },

    ganesh() {
      hello(G.modak, '<b>Happy Ganesh Chaturthi</b>' + kn('ಗೌರಿ ಗಣೇಶ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು'));
      // a string of marigolds swung along the top of the footer
      const W = Math.max(360, innerWidth), n = Math.max(2, Math.round(W / 220));
      let g = '';
      for (let s = 0; s < n; s++) {
        const x0 = s * W / n, x1 = (s + 1) * W / n;
        for (let i = 0; i <= 14; i++) {
          const t = i / 14, x = x0 + (x1 - x0) * t, y = 6 + Math.sin(Math.PI * t) * 26;
          g += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="6.5" fill="' + (i % 2 ? '#ff9a3c' : '#ffc23a') + '"/>';
        }
        g += '<path d="M' + x1 + ' 6v18" stroke="#2e9e5b" stroke-width="2"/><circle cx="' + x1 + '" cy="30" r="5" fill="#c8371e"/>';
      }
      footerTop('<svg viewBox="0 0 ' + W + ' 40" preserveAspectRatio="none" aria-hidden="true">' + g + '</svg>', 'cal-garland');
    },

    'programmers-day'() {
      hello('<svg viewBox="0 0 24 24" fill="none" stroke="#8fd3ff" stroke-width="2" stroke-linecap="round"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg>', "<b>Happy Programmers' Day</b> " + en('Day 256 of the year, or 0x100. Try <code>0x100</code> in the terminal.'));
      const was = document.title;
      document.title = 'Day 0x100 · ' + was;
      keep(() => { document.title = was; });
      window.siteCalendar.reply.hex = (cmd) => cmd === '0x100' ? (earn('hex'), ["0x100 = 256. Happy Programmers' Day."]) : null;
    },

    navaratri(c) {
      const last = c.days - 1;
      const COL = ['#ff5c8a', '#ffc857', '#2e9e5b', '#8fd3ff', '#ff9a3c', '#7a5cff', '#ffffff', '#c8371e', '#3fae6a'];
      const night = Math.min(9, c.nth + 1);
      if (c.nth === last) hello(G.elephant, '<b>Happy Vijayadashami</b>' + kn('ದಸರಾ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು') + en('A Mysore Dasara procession walks along the footer.'), ['#ffc857', '#c8371e']);
      else if (c.nth === last - 1) hello('<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#ff9a3c"/><circle cx="12" cy="12" r="4" fill="#ffc857"/></svg>', '<b>Ayudha Puja</b> ' + en('The tools get marigold garlands today, the server included.'), [COL[8]]);
      else hello('<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4" fill="' + COL[(night - 1) % 9] + '"/><path d="M6 21l6-11 6 11Z" fill="' + COL[(night - 1) % 9] + '"/></svg>', '<b>Happy Navaratri</b> ' + en('Night ' + night + ' of 9. A new doll joins the steps each night.'), [COL[(night - 1) % 9]]);
      // gombe: one doll a night on three steps, in the spirit of a Mysore bombe display
      const dolls = Math.min(9, c.nth + 1);
      let d = '';
      for (let i = 0; i < dolls; i++) {
        const step = Math.floor(i / 3), x = 18 + (i % 3) * 30 + step * 12, y = 60 - step * 18, col = COL[i % 9], skin = '#e0a36a';
        d += '<g transform="translate(' + x + ' ' + y + ')"><path d="M-9 0h18l-5-16h-8Z" fill="' + col + '"/><path d="M-9 0h18" stroke="#ffc857" stroke-width="2"/><circle cy="-21" r="5" fill="' + skin + '"/><path d="M-5-26h10l-2-5-3 3-3-3Z" fill="#ffc857"/></g>';
      }
      footerTop('<svg viewBox="0 0 140 70" aria-hidden="true"><g fill="#1f4366"><rect x="0" y="60" width="140" height="10"/><rect x="12" y="42" width="128" height="18"/><rect x="24" y="24" width="116" height="18"/></g><g fill="#ff5c8a" opacity=".5"><rect x="0" y="60" width="140" height="2"/><rect x="12" y="42" width="128" height="2"/><rect x="24" y="24" width="116" height="2"/></g>' + d + '</svg>', 'cal-gombe');
      if (c.nth === last - 1) onCard($('.mapcard'), '<svg viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true">' + Array.from({ length: 31 }, (_, i) => { const t = i / 30; return '<circle cx="' + (t * 300).toFixed(1) + '" cy="' + (4 + Math.sin(Math.PI * t) * 24).toFixed(1) + '" r="5.5" fill="' + (i % 2 ? '#ff9a3c' : '#ffc23a') + '"/>'; }).join('') + '</svg>', 'cal-mgarland');
      if (c.nth === last) footerTop('<div class="walk">' + G.elephant + '</div>', 'cal-parade');
    },

    deepavali(c) {
      defs();
      hello('<span class="on">' + G.diya + '</span>', '<b>Happy Deepavali</b>' + kn('ದೀಪಾವಳಿ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು') + en('Tap the lamps on the footer to light them all.'));
      const N = 9;
      let html = '';
      for (let i = 0; i < N; i++) html += '<button class="cal-diya" type="button" aria-pressed="false" aria-label="Light lamp ' + (i + 1) + ' of ' + N + '">' + G.diya + '</button>';
      const row = footerTop(html, 'cal-diyas');
      if (!row) return;
      const lamps = [...row.children];
      let done = false;
      const light = (b) => {
        b.classList.add('lit'); b.setAttribute('aria-pressed', 'true');
        if (!done && lamps.every((x) => x.classList.contains('lit'))) { done = true; earn('lamps'); }
      };
      lamps.forEach((b, i) => b.addEventListener('click', () => { if (!b.classList.contains('lit')) snd('diya', i); light(b); }));
      // five light by themselves, one after another; the other four are left for the visitor
      const auto = [4, 3, 5, 2, 6];
      seen(footer(), () => auto.forEach((i, k) => (STILL ? light(lamps[i]) : setTimeout(() => light(lamps[i]), 350 + k * 420))), 0.1);
      const ran = corner(rangoli(), 'cal-rangoli');
      seen(ran, () => ran.classList.add('draw'), 0.3);
      nightFireworks(18, FW);
    },

    halloween() {
      hello('<svg viewBox="-26 -30 52 56"><circle r="17" fill="#5a2d7a"/><path d="M-12-12C-20-18-22-26-16-30C-15-24-11-20-6-17Z M12-12C20-18 22-26 16-30C15-24 11-20 6-17Z" fill="#f4ead2"/><circle cx="-7" cy="-4" r="2.4" fill="#fff"/><circle cx="7" cy="-4" r="2.4" fill="#fff"/></svg>', '<b>Happy Halloween</b> ' + en('Some asuras from Churn of Ages wandered in.'));
      const A = '<svg viewBox="-26 -32 52 60" aria-hidden="true"><path d="M-12 -12 C-20 -18 -22 -26 -16 -30 C-15 -24 -11 -20 -6 -17Z M12 -12 C20 -18 22 -26 16 -30 C15 -24 11 -20 6 -17Z" fill="#f4ead2" stroke="#120a06" stroke-width="1.8"/><circle r="17" fill="#5a2d7a" stroke="#120a06" stroke-width="2.4"/><path d="M-14 6 q14 10 28 0" fill="none" stroke="#ffc857" stroke-width="2"/><path d="M-13 -5 q6 -6 11 -1 q-5 5 -11 1z M13 -5 q-6 -6 -11 -1 q5 5 11 1z" fill="#fff" stroke="#120a06" stroke-width="1.4"/><circle cx="-7" cy="-4.6" r="2" fill="#120a06"/><circle cx="7" cy="-4.6" r="2" fill="#120a06"/><path d="M-12 -11 l9 3 M12 -11 l-9 3" stroke="#120a06" stroke-width="2.2" stroke-linecap="round"/><path d="M-6 2 h12 q-6 6 -12 0z" fill="#c8371e" stroke="#120a06" stroke-width="1.2"/></svg>';
      const lay = add(document.body, '<div class="cal-peek l" style="top:38%">' + A + '</div><div class="cal-peek r" style="top:62%">' + A + '</div><div class="cal-peek r" style="top:18%">' + A + '</div>', 'cal-edges');
      if (STILL) return;
      const peeks = $$('.cal-peek', lay);
      const near = (e) => {
        for (const p of peeks) {
          const r = p.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          p.classList.toggle('duck', dx * dx + dy * dy < 160 * 160);
        }
      };
      addEventListener('pointermove', near, { passive: true }); keep(() => removeEventListener('pointermove', near));
    },

    rajyotsava() {
      hello(G.flag(['#ffd200', '#e2231a']), '<b>Happy Kannada Rajyotsava</b>' + kn('ಕನ್ನಡ ರಾಜ್ಯೋತ್ಸವದ ಶುಭಾಶಯಗಳು') + en('The terminal speaks a little Kannada today.'), ['#ffd200', '#e2231a']);
      window.siteCalendar.reply.kannada = (cmd) => {
        if (cmd === 'hello' || cmd === 'hi' || cmd === 'hey' || cmd === 'namaskara') return ['ನಮಸ್ಕಾರ! (Hello.) Type {help} to look around.'];
        if (cmd === 'thanks' || cmd === 'dhanyavada') return ['ಧನ್ಯವಾದ! (Thank you.)'];
        return null;
      };
    },

    'childrens-day'() {
      hello('<svg viewBox="0 0 24 24"><path d="M4 20 16 4l4 3L8 23Z" fill="#ffc857"/><path d="M16 4l4 3 1-3-3-2Z" fill="#ff5c8a"/></svg>', "<b>Happy Children's Day</b> " + en('Crayons are out.'));
      const cols = ['#ffc857', '#ff5c8a', '#3fae6a', '#7a5cff'];
      $$('.app, .mapcard').forEach((card, i) => {
        const r = (n) => (Math.random() * n - n / 2).toFixed(1);
        onCard(card, '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M' + r(2) + ' ' + r(2) + ' L' + (100 + +r(2)) + ' ' + r(3) + ' L' + (100 + +r(2)) + ' ' + (100 + +r(3)) + ' L' + r(3) + ' ' + (100 + +r(2)) + 'Z" fill="none" stroke="' + cols[i % 4] + '" stroke-width="1.4" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-dasharray="14 3 6 2"/></svg>', 'cal-crayon');
      });
      if (STILL || !matchMedia('(pointer: fine)').matches) return;
      const s = sky();
      let last = 0;
      const trail = (e) => { const t = performance.now(); if (t - last < 30) return; last = t; s.burst(e.clientX, e.clientY, [cols[Math.floor(t / 400) % 4]], 1, 0.2, { r: 3, g: 0, fade: 0.025 }); };
      addEventListener('pointermove', trail, { passive: true }); keep(() => removeEventListener('pointermove', trail));
    },

    thanksgiving() {
      hello(G.leaf, '<b>Happy Thanksgiving</b> ' + en('Thanks to the open-source projects this site and the apps run on, from Caddy to Phaser.'));
      sky().flow('leaf', count(40, 28), ['#ff9a3c', '#c8371e', '#ffc857', '#b5562a']);
    },

    'advent-of-code'(c) {
      const day = c.nth + 1;
      corner('<span class="sr">Advent of Code, day ' + day + ' of 25</span>' + Array.from({ length: 25 }, (_, i) => '<i class="' + (i < day ? 'on' : '') + '"></i>').join(''), 'cal-aoc');
      window.siteCalendar.reply.aoc = (cmd) => cmd === 'aoc' ? ['Advent of Code, day ' + day + ' of 25. ' + day + (day === 1 ? ' star' : ' stars') + ' in the footer so far.'] : null;
    },

    'holdem-birthday'(c) {
      const age = Math.max(1, c.year - c.mo.born);
      hello(G.star, "<b>Texas Hold'em Poker turns " + age + ' today</b>');
      const art = (appCard("Hold'em") || {}).querySelector ? appCard("Hold'em").querySelector('.art') : null;
      let chips = '';
      for (let i = 0; i < Math.min(age, 8); i++) chips += '<ellipse cx="20" cy="' + (44 - i * 5) + '" rx="16" ry="5" fill="' + (i % 2 ? '#ff5c8a' : '#ffffff') + '" stroke="#071a2e" stroke-width="1.2"/>';
      onCard(art, '<svg viewBox="0 0 40 52" aria-hidden="true">' + chips + '<text x="20" y="' + (40 - Math.min(age, 8) * 5) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#ffc857">' + age + '</text></svg>', 'cal-chips');
    },

    'site-birthday'(c) {
      const age = Math.max(1, c.year - c.mo.born);
      hello(G.hat, '<b>This site turns ' + age + ' today</b> ' + en('Thanks for stopping by.'));
      const icon = $('link[rel="icon"][type="image/svg+xml"]');
      if (icon) { const was = icon.href; icon.href = '/calendar/favicon-party.svg'; keep(() => { icon.href = was; }); }
      let candles = '';
      for (let i = 0; i < Math.min(age, 10); i++) {
        const x = 50 + (i - (Math.min(age, 10) - 1) / 2) * 10;
        candles += '<rect x="' + (x - 1.5) + '" y="20" width="3" height="12" fill="#8fd3ff"/><path class="fl" d="M' + x + ' 11c2.5 3 3 5 0 8-3-3-2.5-5 0-8Z" fill="#ffc23a"/>';
      }
      corner('<svg viewBox="0 0 100 90" aria-hidden="true">' + candles + '<rect x="18" y="32" width="64" height="22" rx="4" fill="#fff4c2"/><path d="M18 40q8 6 16 0t16 0 16 0 16 0" stroke="#ff5c8a" stroke-width="3" fill="none"/><rect x="12" y="54" width="76" height="26" rx="4" fill="#071a2e"/><path d="M12 62q9 6 19 0t19 0 19 0 19 0" stroke="#ffc857" stroke-width="3" fill="none"/><rect x="6" y="80" width="88" height="5" rx="2" fill="#b9cde0"/></svg>', 'cal-cake');
    },

    'churn-birthday'(c) {
      const age = Math.max(1, c.year - c.mo.born);
      hello('<svg viewBox="0 0 24 24"><path d="M12 3 18 19H6Z" fill="#7a5a3a"/><path d="M4 15c5-2 11-2 16 0" stroke="#3fae6a" stroke-width="2.4" fill="none"/></svg>', '<b>Churn of Ages turns ' + age + ' today</b>');
      const card = appCard('Churn');
      onCard(card && card.querySelector('.art'), '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="#071a2e" stroke="#ffc857" stroke-width="2"/><g class="turn"><path d="M30 12 42 44H18Z" fill="#7a5a3a"/><path d="M14 28c10-5 22-5 32 0M14 36c10-5 22-5 32 0" stroke="#3fae6a" stroke-width="3.4" fill="none" stroke-linecap="round"/></g></svg>', 'cal-mandara');
    },

    christmas(c) {
      hello(G.snow, '<b>Merry Christmas</b> ' + en('and happy holidays from New York.'));
      htmlClass('cal-cap');
      const bank = footerTop('<svg viewBox="0 0 1200 46" preserveAspectRatio="none" aria-hidden="true"><path class="b" d="M0 46V30C60 18 120 26 180 22S300 14 380 22 520 30 600 20 760 12 840 22 1000 30 1080 20 1160 14 1200 18V46Z" fill="#ffffff"/><path class="b" d="M0 46V38C120 32 220 40 340 34S560 30 700 36 960 30 1200 36V46Z" fill="#e6f3ff"/></svg>', 'cal-bank');
      const s = sky();
      s.flow('snow', Math.round(count(14, 90) * (STILL ? 0.5 : 1)), ['#ffffff']);
      if (STILL || !bank) return;
      let g = 0.35; bank.style.setProperty('--g', g);
      const grow = setInterval(() => { g = Math.min(1, g + 0.05); bank.style.setProperty('--g', g); if (g >= 1) clearInterval(grow); }, 2500);
      keep(() => clearInterval(grow));
    },

    'new-years-eve'(c) {
      const line = hello(G.spark, "<b>Happy New Year's Eve</b>");
      const tx = line && line.querySelector('.tx');
      const y = c.year + 1;
      const tick = () => {
        const now = window.calNow ? new Date(window.calNow.getTime() + (Date.now() - window.calStart)) : new Date();
        const left = new Date(y, 0, 1) - now;
        if (left <= 0) {
          tx.innerHTML = '<b>Happy New Year</b> ' + en('Welcome to ' + y + '.');
          fireworks(8, FW); clearInterval(t); return;
        }
        if (left <= 3600e3) {
          const m = Math.floor(left / 60e3), sec = Math.floor(left / 1e3) % 60;
          tx.innerHTML = '<b>' + m + ':' + String(sec).padStart(2, '0') + ' to ' + y + '</b> ' + en("Happy New Year's Eve.");
        }
      };
      const t = setInterval(tick, 1000); keep(() => clearInterval(t)); tick();
    },
  };

  // greetings, stripes and accents for days with more than one moment show together, but two
  // effects that use the same part of the page don't: the one listed first in moments.js wins
  function stop() { undo.reverse().forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); undo = []; for (const k of Object.keys((window.siteCalendar || {}).reply || {})) delete window.siteCalendar.reply[k]; }
  function run(list, d) {
    stop();
    window.calNow = d; window.calStart = Date.now();
    PREVIEW = list.some((x) => x.preview);
    const used = new Set();
    for (const it of list) {
      const fx = FX[it.mo.id];
      if (!fx) continue;
      if (it.mo.zone !== 'season' && used.has(it.mo.zone)) continue;
      used.add(it.mo.zone);
      try { fx({ mo: it.mo, nth: it.nth, days: it.days, year: d.getFullYear(), date: d, preview: !!it.preview }); } catch (e) { /* one effect failing leaves the page as it was */ }
    }
    // Regular (5 different moments) and Full year (12), counted only in this browser
    const real = list.filter((x) => !x.preview && !x.mo.quiet);
    if (!real.length) return;
    let got = [];
    try { got = JSON.parse(localStorage.getItem('calendar-seen')) || []; } catch (e) { /* ignore */ }
    if (!Array.isArray(got)) got = [];
    for (const x of real) { const k = d.getFullYear() + ':' + x.mo.id; if (!got.includes(k)) got.push(k); }
    try { localStorage.setItem('calendar-seen', JSON.stringify(got.slice(-200))); } catch (e) { /* ignore */ }
    if (got.length >= 5) earn('regular');
    if (got.length >= 12) earn('fullyear');
  }
  window.calEffects = { run, stop };
})();
