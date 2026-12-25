/* The walk to Everest Base Camp: walks the hiker up the trail as the page scrolls, with the
   altitude counting up. The page starts with trek.svg as a picture of the finished climb; when the
   section comes near, this puts the drawing itself into the page, so the page's HTML stays small.
   With reduced motion, on very short screens or without this script, the section stays a still
   picture. The drawing comes from design/build-trek.py. */
(() => {
  'use strict';
  const box = document.querySelector('.trek');
  if (!box) return;
  const ok = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 520px)');
  const $ = (s) => box.querySelector(s);
  const stage = $('.stage'), pan = $('.pan'), pic = $('.pan img');
  const alt = $('.alt span'), at = $('.at');
  const W = 1600, H = 900;
  const BASE = +box.dataset.base, LOW = +box.dataset.low, PER = +box.dataset.per;
  const top = alt.textContent, arrived = at.textContent; // the page starts at the end of the climb
  let walked, hiker, legs, stops, total, failed = false;
  let size, queued = false, was = 0, facing = 1;

  const moving = () => ok.matches && !failed;
  const measure = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    const small = w / h < 1.25, tall = small ? h * 0.78 : 0; // on phones the words get the top of the screen
    const k = Math.max(w / W, tall / H);
    size = { w, h, k, small };
    pan.style.width = `${W * k}px`;
    pan.style.height = `${H * k}px`;
  };
  const draw = () => {
    queued = false;
    if (!walked || !box.classList.contains('live')) return;
    const r = box.getBoundingClientRect(), stuck = parseFloat(getComputedStyle(stage).top) || 0;
    const raw = (stuck - r.top) / (r.height - size.h);
    const p = Math.min(1, Math.max(0, (raw - 0.03) / 0.85)); // a pause at each end
    const d = p * total, pt = walked.getPointAtLength(d);
    walked.style.strokeDasharray = `${d} ${total + 9}`;
    if (Math.abs(d - was) > 0.5) facing = d > was ? 1 : -1;
    was = d;
    hiker.setAttribute('transform', `translate(${pt.x} ${pt.y}) scale(${facing} 1)`);
    const swing = p === 0 || p === 1 ? 6 : Math.sin(d / 7) * 24;
    legs[0].setAttribute('transform', `rotate(${swing} 0 -24)`);
    legs[1].setAttribute('transform', `rotate(${-swing} 0 -24)`);
    const cam = Math.max(size.w - W * size.k, Math.min(0, size.w * 0.42 - pt.x * size.k));
    // small screens also follow the climb upwards
    const lift = size.small ? (walked.getPointAtLength(total).y - pt.y) * size.k * 0.45 : 0;
    pan.style.transform = `translate3d(${cam}px,${lift}px,0)`;
    const near = stops.find((s) => Math.abs(s.d - d) < 14);
    const next = stops.find((s) => s.d > d) || stops[stops.length - 1];
    const m = near ? near.m : Math.round(LOW + (BASE - pt.y) / PER);
    alt.textContent = m.toLocaleString('en-US');
    at.textContent = near === stops[stops.length - 1] ? arrived : near ? near.name : `On the way to ${next.name}`;
    stops.forEach((s) => s.el.classList.toggle('done', s.d <= d + 14));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const setup = () => {
    box.classList.toggle('live', moving());
    if (moving()) { measure(); draw(); return; }
    // back to the finished picture
    pan.removeAttribute('style');
    if (walked) {
      walked.removeAttribute('style');
      const end = walked.getPointAtLength(total);
      hiker.setAttribute('transform', `translate(${end.x} ${end.y})`);
      stops.forEach((s) => s.el.classList.add('done'));
    }
    alt.textContent = top; at.textContent = arrived;
    pan.scrollLeft = W; // on a phone, open the picture at base camp
  };

  // Put the drawing itself in the page, in place of the picture of it.
  const load = () => fetch(pic.currentSrc || pic.src).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((text) => {
    const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
    if (svg.localName !== 'svg') throw new Error('not a drawing');
    svg.querySelector('style')?.remove(); // trek.css styles the drawing in the page
    pan.replaceChildren(document.importNode(svg, true));
    walked = $('.walked'); hiker = $('.hiker'); legs = [...box.querySelectorAll('.leg')];
    stops = [...box.querySelectorAll('.stop')].map((el) => ({ el, x: +el.dataset.x, m: +el.dataset.m, name: el.dataset.name }));
    total = walked.getTotalLength();
    for (const s of stops) { // how far along the trail each stop is
      let a = 0, b = total;
      for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (walked.getPointAtLength(m).x < s.x) a = m; else b = m; }
      s.d = a;
    }
    setup();
  }).catch(() => { failed = true; setup(); }); // keep the picture

  ok.addEventListener('change', setup);
  addEventListener('resize', setup);
  // The X-ray toolbar can change the pinned stage height without a window resize.
  if ('ResizeObserver' in window) new ResizeObserver(() => {
    if (box.classList.contains('live') && walked) { measure(); ask(); }
  }).observe(stage);
  const soon = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { soon.disconnect(); load(); }
  }, { rootMargin: '3000px 0px' });
  soon.observe(box);
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) addEventListener('scroll', ask, { passive: true }); else removeEventListener('scroll', ask);
    ask();
  }, { rootMargin: '200px' }).observe(box);
  setup();
})();
