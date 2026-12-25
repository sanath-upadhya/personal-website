/* The walk to Everest Base Camp: walks the hiker up the trail as the page scrolls, with the
   altitude counting up. With reduced motion, on very short screens or without this script, the
   section stays a still picture of the finished climb. The drawing comes from design/build-trek.py. */
(() => {
  'use strict';
  const box = document.querySelector('.trek');
  if (!box) return;
  const ok = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 520px)');
  const $ = (s) => box.querySelector(s);
  const stage = $('.stage'), pan = $('.pan'), walked = $('.walked'), hiker = $('.hiker');
  const alt = $('.alt span'), at = $('.at'), legs = [...box.querySelectorAll('.leg')];
  const stops = [...box.querySelectorAll('.stop')].map((el) => ({ el, x: +el.dataset.x, m: +el.dataset.m, name: el.dataset.name }));
  const last = stops.length - 1, W = 1600, H = 900;
  const BASE = +box.dataset.base, LOW = +box.dataset.low, PER = +box.dataset.per;
  const top = alt.textContent, arrived = at.textContent; // the page starts at the end of the climb
  const total = walked.getTotalLength();
  for (const s of stops) { // how far along the trail each stop is
    let a = 0, b = total;
    for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (walked.getPointAtLength(m).x < s.x) a = m; else b = m; }
    s.d = a;
  }
  let size, queued = false, was = 0, facing = 1;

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
    if (!box.classList.contains('live')) return;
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
    const next = stops.find((s) => s.d > d) || stops[last];
    const m = near ? near.m : Math.round(LOW + (BASE - pt.y) / PER);
    alt.textContent = m.toLocaleString('en-US');
    at.textContent = near === stops[last] ? arrived : near ? near.name : `On the way to ${next.name}`;
    stops.forEach((s) => s.el.classList.toggle('done', s.d <= d + 14));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const setup = () => {
    box.classList.toggle('live', ok.matches);
    if (ok.matches) { measure(); draw(); return; }
    // back to the finished picture
    pan.removeAttribute('style'); walked.removeAttribute('style');
    const end = walked.getPointAtLength(total);
    hiker.setAttribute('transform', `translate(${end.x} ${end.y})`);
    alt.textContent = top; at.textContent = arrived;
    stops.forEach((s) => s.el.classList.add('done'));
    pan.scrollLeft = W; // on a phone, open the picture at base camp
  };
  ok.addEventListener('change', setup);
  addEventListener('resize', setup);
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) addEventListener('scroll', ask, { passive: true }); else removeEventListener('scroll', ask);
    ask();
  }, { rootMargin: '200px' }).observe(box);
  setup();
})();
