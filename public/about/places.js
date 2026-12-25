/* The maps in "Where I've been" on the About page. Pointing at, tapping or sliding along a map
   shows a drawing and the name of the nearest place, so dots that sit close together
   are still easy to pick.
   With a keyboard, Tab goes to a map and the arrow keys move between its dots; Escape hides the
   name. Without this script each dot still shows its own name (about.css). */
(() => {
  'use strict';
  const REACH = { mouse: 18, pen: 22, touch: 30 }; // how far from a dot still counts, in pixels
  let shown = null; // one name at a time, across both maps

  const show = (dot) => {
    if (dot === shown) return;
    if (shown) shown.parentElement.classList.remove('on');
    shown = dot;
    if (!dot) return;
    draw(dot);
    // put the card above or below its dot, wherever the map has more room, and slide it sideways
    // so that it never sticks out of the map's sides
    const place = dot.parentElement, card = dot.querySelector('.tip');
    const map = dot.closest('.map').getBoundingClientRect(), at = dot.getBoundingClientRect();
    place.classList.add('on');
    place.classList.toggle('under', map.bottom - at.bottom > at.top - map.top);
    card.style.translate = '';
    const box = card.getBoundingClientRect();
    const slide = Math.max(0, map.left + 8 - box.left) || Math.min(0, map.right - 8 - box.right);
    card.style.translate = `${slide}px 0`;
  };
  // the drawings are only fetched once someone uses the map
  const draw = (dot) => {
    const img = dot.querySelector('img');
    if (!img.src) img.src = img.dataset.src;
  };

  document.querySelectorAll('.map').forEach((map) => {
    const dots = [...map.querySelectorAll('button')];
    if (!dots.length) return;
    map.classList.add('ready');
    for (const type of ['pointerenter', 'focusin']) map.addEventListener(type, () => dots.forEach(draw), { once: true });
    dots.forEach((d, i) => { d.tabIndex = i ? -1 : 0; });

    const nearest = (e) => {
      let best = null, least = REACH[e.pointerType] || REACH.touch;
      for (const d of dots) {
        const r = d.getBoundingClientRect();
        const far = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
        if (far < least) { least = far; best = d; }
      }
      return best;
    };

    map.addEventListener('pointerdown', (e) => show(nearest(e)));
    map.addEventListener('pointermove', (e) => show(nearest(e)));
    // a finger lifting off keeps the name on screen; a mouse leaving the map hides it
    map.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(null); });
    document.addEventListener('pointerdown', (e) => { if (map.contains(shown) && !map.contains(e.target)) show(null); });

    map.addEventListener('focusin', (e) => {
      const dot = e.target.closest('button');
      if (!dot) return;
      dots.forEach((d) => { d.tabIndex = d === dot ? 0 : -1; });
      show(dot);
    });
    map.addEventListener('focusout', () => { if (map.contains(shown)) show(null); });
    map.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return show(null);
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      const at = dots.indexOf(document.activeElement);
      const to = e.key === 'Home' ? 0 : e.key === 'End' ? dots.length - 1 : step ? (at + step + dots.length) % dots.length : -1;
      if (to < 0 || at < 0) return;
      e.preventDefault();
      dots[to].focus();
    });
  });
})();
