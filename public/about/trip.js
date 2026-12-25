// The trip beside the About page story (/about/): as each paragraph comes level with the picture,
// the strip in trip.svg slides to that paragraph's place, the plane crosses the sea between
// Hyderabad and Amherst, and the pink dot on the line below moves to the place's name.
// With reduced motion this does nothing, and the still pictures stay (see about.css).
(() => {
  const trip = document.querySelector('.trip');
  if (!trip || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pic = trip.querySelector('.pic'), steps = [...trip.querySelectorAll('.story p')],
    box = trip.querySelector('.stops'), names = [...box.querySelectorAll('span')];
  // Where the strip stands (in strip units) and where the dot is (in places) at each paragraph:
  // Bengaluru, New Delhi, Hyderabad, the change of heart (the sea), Amherst, New York, after hours.
  const at = [0, 640, 1280, 1790, 2300, 2940, 2940], stop = [0, 1, 2, 2.5, 3, 4, 4];
  const mix = (a, b, k) => a + (b - a) * k;
  // rest a moment at every place, but fly straight across the sea
  const rest = k => { k = Math.min(1, Math.max(0, (k - .14) / .72)); return k * k * (3 - 2 * k); };
  let due = 0;
  const draw = () => {
    due = 0;
    const r = pic.getBoundingClientRect(), wide = innerWidth > 820, eye = wide ? r.top + r.height / 2 : r.bottom + 90;
    const mid = steps.map(p => { const b = p.getBoundingClientRect(); return b.top + b.height / 2; });
    let i = 0;
    while (i < mid.length - 2 && mid[i + 1] < eye) i++;
    const raw = Math.min(1, Math.max(0, (eye - mid[i]) / (mid[i + 1] - mid[i])));
    const k = i === 2 ? (raw < .14 ? 0 : ((raw - .14) / .86) ** 1.5)
      : i === 3 ? 1 - (raw > .86 ? 0 : ((.86 - raw) / .86) ** 1.5)
      : rest(raw);
    const x = mix(at[i], at[i + 1], k), s = mix(stop[i], stop[i + 1], k), n = Math.min(3, Math.floor(s));
    trip.style.setProperty('--x', x.toFixed(1));
    trip.style.setProperty('--q', Math.min(1, Math.max(0, (x - 1410) / 760)).toFixed(4));
    const c = names.map(e => e.offsetLeft + e.offsetWidth / 2);
    box.style.setProperty('--at', mix(c[n], c[n + 1], s - n).toFixed(1) + 'px');
    names.forEach((e, j) => e.classList.toggle('now', Math.abs(s - j) < .3));
  };
  const ask = () => { due = due || requestAnimationFrame(draw); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  document.fonts.ready.then(ask);
  draw();
})();
