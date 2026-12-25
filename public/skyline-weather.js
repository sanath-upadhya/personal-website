/* New York's real weather on the home page's skyline: clouds, fog, rain, snow and storms.

   The server writes /weather.json every 15 minutes from the National Weather Service's latest
   reading (scripts/weather.sh in the server-edge repo). The script beside the skyline in index.html
   does the colors; this one hands it the weather and draws what falls. No file, or one more than
   three hours old, leaves the skyline as it is.

   To look at any weather: /?weather=snow, or another name in SAMPLES. */
(() => {
  'use strict';
  const svg = document.getElementById('skyline');
  if (!svg) return;
  const SAMPLES = {
    clear: { sky: 'clear' },
    some: { sky: 'some' },
    cloudy: { sky: 'cloudy' },
    fog: { sky: 'clear', fog: true },
    drizzle: { sky: 'cloudy', fall: 'rain', strength: 1 },
    rain: { sky: 'cloudy', fall: 'rain', strength: 2 },
    storm: { sky: 'cloudy', fall: 'rain', strength: 3, storm: true },
    sleet: { sky: 'cloudy', fall: 'mix', strength: 2 },
    flurries: { sky: 'cloudy', fall: 'snow', strength: 1 },
    snow: { sky: 'cloudy', fall: 'snow', strength: 2 },
    blizzard: { sky: 'cloudy', fall: 'snow', strength: 3, fog: true },
  };
  const NAMES = { rain: 'rain', snow: 'snow', mix: 'sleet' };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const bolt = svg.querySelector('.bolt');

  let canvas, ctx, drops = [], wide = 0, tall = 0;
  let seen = true, frame = 0, last = 0, nextBolt = 0;
  let now = {};

  function label(w) {
    if (w.storm) return 'in a thunderstorm';
    if (NAMES[w.fall]) return `in ${['', 'light ', '', 'heavy '][w.strength] || ''}${NAMES[w.fall]}`;
    if (w.fog) return 'in fog';
    return w.sky === 'cloudy' ? 'under clouds' : '';
  }

  function fill() {
    drops = [];
    if (!NAMES[now.fall]) return;
    const each = now.fall === 'snow' ? [0, 9, 20, 38] : [0, 10, 24, 44]; // for every 200 by 200 pixels
    const count = Math.round(each[now.strength || 2] * wide * tall / 40000);
    for (let i = 0; i < count; i++) {
      const snow = now.fall === 'snow' || (now.fall === 'mix' && i % 2 === 0);
      const near = Math.random();
      drops.push({
        snow, near, x: Math.random() * wide, y: Math.random() * tall, sway: Math.random() * 6.3,
        fall: snow ? 18 + near * 26 : 260 + near * 200,
      });
    }
  }

  function size() {
    wide = canvas.clientWidth;
    tall = canvas.clientHeight;
    const sharp = Math.min(devicePixelRatio || 1, 2);
    canvas.width = wide * sharp;
    canvas.height = tall * sharp;
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    fill();
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, wide, tall);
    ctx.lineCap = 'round';
    for (const d of drops) {
      // fade in below the top edge, so nothing starts on a hard line
      ctx.globalAlpha = Math.min(1, d.y / (tall * 0.3)) * (d.snow ? 0.55 + d.near * 0.4 : 0.4 + d.near * 0.4);
      ctx.beginPath();
      if (d.snow) {
        ctx.fillStyle = '#fff';
        ctx.arc(d.x + Math.sin(d.sway) * 5, d.y, 1 + d.near * 1.5, 0, 6.3);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#cfe6f7';
        ctx.lineWidth = 0.8 + d.near * 0.7;
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 1.5 - d.near, d.y - 9 - d.near * 6);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function step(time) {
    frame = requestAnimationFrame(step);
    const gone = Math.min(0.05, (time - last) / 1000);
    last = time;
    for (const d of drops) {
      d.y += d.fall * gone;
      d.x += (d.snow ? 6 : d.fall * 0.14) * gone;
      d.sway += gone;
      if (d.y > tall + 12) { d.y = -4; d.x = Math.random() * wide; }
      if (d.x > wide + 6) d.x = -6;
    }
    draw();
    if (now.storm && time > nextBolt) {
      // one soft flash, many seconds apart
      if (nextBolt) bolt.animate([{ opacity: 0 }, { opacity: 0.95, offset: 0.15 }, { opacity: 0 }], { duration: 900 });
      nextBolt = time + 9000 + Math.random() * 9000;
    }
  }

  function run() {
    const go = drops.length > 0 && seen && !document.hidden && !still.matches;
    if (go && !frame) { last = performance.now(); frame = requestAnimationFrame(step); }
    if (!go && frame) { cancelAnimationFrame(frame); frame = 0; }
  }

  function set(weather) {
    now = weather;
    now.label = label(now);
    svg.weather = now;
    svg.dispatchEvent(new Event('weather'));
    if (NAMES[now.fall] && !canvas) {
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      svg.after(canvas);
      ctx = canvas.getContext('2d');
      new ResizeObserver(size).observe(canvas);
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(canvas);
      document.addEventListener('visibilitychange', run);
      still.addEventListener('change', run);
    }
    if (canvas) size();
    run();
  }

  const asked = new URLSearchParams(location.search).get('weather');
  if (Object.hasOwn(SAMPLES, asked)) { set({ ...SAMPLES[asked] }); return; }

  let read = 0;
  async function load() {
    if (document.hidden || Date.now() - read < 15 * 60e3) return;
    read = Date.now();
    try {
      const answer = await fetch('/weather.json');
      const w = answer.ok ? await answer.json() : {};
      set(Date.now() - Date.parse(w.updated) < 3 * 3600e3 ? w : {});
    } catch {
      // offline or no such file: keep what's shown
    }
  }
  load();
  setInterval(load, 60e3);
  document.addEventListener('visibilitychange', load);
})();
