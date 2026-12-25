/* Guess the place, the game under the maps on the About page. Five rounds: a drawing shows with no
   name, the visitor drops a pin on one of the two maps and presses "Guess here", and the real spot
   appears with a dotted line to their pin. Closer is worth more, up to 100 a round; the wrong map
   is worth nothing. A score of 400 or more earns the "Local guide" achievement (/extras/main.js).

   Nothing is listed here: the places, their drawings and their true spots (data-at) and each map's
   size in miles (data-miles) are read from the maps on the page, which design/build-places.mjs
   writes, so a new place joins the game by itself. The box, guess.css and the drawings only load
   when someone presses Play. Nothing is stored or sent anywhere. */
(() => {
  'use strict';
  const door = document.getElementById('guess');
  if (!door) return;
  const play = door.querySelector('button');
  door.hidden = false;

  const ROUNDS = 5, GUIDE = 400;
  // drawings that nobody could place from the picture alone
  const SKIP = ['Birmingham'];
  const VERDICTS = [
    [GUIDE, 'Local guide', 'You know your way around. I should be asking you for tips.'],
    [250, 'Frequent flyer', 'You clearly get around. A few more trips and you could run the tour.'],
    [100, 'Tourist', 'Right idea, wrong bus. The maps on this page are good for a refresher.'],
    [0, 'Lost luggage', 'You and your bags ended up in different places. It happens to everyone.'],
  ];
  const snd = (n) => window.siteSound && window.siteSound.play(n);

  /* ---------- what's on the page ---------- */
  const maps = [...document.querySelectorAll('.maps .map')].map((m, i) => {
    const img = m.querySelector('img');
    return { i, title: m.previousElementSibling.textContent, src: img.getAttribute('src'), wide: img.width / img.height, miles: +m.dataset.miles };
  });
  const places = [...document.querySelectorAll('.maps .map')].flatMap((m, map) => [...m.querySelectorAll('li')].map((li) => {
    const [x, y] = li.dataset.at.split(' ').map(Number);
    return { map, x, y, name: li.querySelector('b').textContent, art: li.querySelector('.tip img').dataset.src };
  })).filter((p) => !SKIP.includes(p.name));

  /* ---------- the box, built on the first press ---------- */
  let box, $, loading;
  function build() {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/about/guess.css';
    const styled = new Promise((done) => { css.onload = css.onerror = done; });
    document.head.append(css);

    box = document.createElement('dialog');
    box.className = 'gp';
    box.setAttribute('aria-labelledby', 'gp-title');
    box.innerHTML = `
      <div class="gp-top">
        <h2 id="gp-title">Guess the place</h2>
        <p class="gp-count"></p>
        <button type="button" class="gp-x" aria-label="Close"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="gp-round">
        <img class="gp-art" width="480" height="300" alt="A drawing of the place to guess">
        <div class="gp-tabs" role="group" aria-label="Map">${maps.map((m) => `<button type="button">${m.title}</button>`).join('')}</div>
        <div class="gp-maps">${maps.map((m) => `
          <div class="gp-side" style="--wide:${m.wide}">
            <h3>${m.title}</h3>
            <div class="gp-map" tabindex="0" role="application" aria-label="Map of ${m.title}. Arrow keys move your pin, Enter guesses.">
              <div class="gp-land"><img src="${m.src}" alt=""></div>
              <svg class="gp-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line hidden vector-effect="non-scaling-stroke"/></svg>
              <i class="gp-pin real" hidden></i><i class="gp-pin mine" hidden></i>
            </div>
          </div>`).join('')}
        </div>
        <div class="gp-say">
          <div role="status"><p class="gp-big"></p><p class="gp-small"></p></div>
          <button type="button" class="btn solid gp-go"></button>
        </div>
      </div>
      <div class="gp-end" hidden>
        <p class="gp-score"><b></b> out of ${ROUNDS * 100}</p>
        <h3 tabindex="-1"></h3>
        <p class="gp-line2"></p>
        <ol></ol>
        <div class="cta"><button type="button" class="btn solid gp-again">Play again</button><button type="button" class="btn ghost gp-done">Done</button></div>
      </div>`;
    document.body.append(box);
    $ = (s) => box.querySelector(s);

    const sides = [...box.querySelectorAll('.gp-side')], tabs = [...box.querySelectorAll('.gp-tabs button')];
    maps.forEach((m, i) => {
      const map = sides[i].querySelector('.gp-map');
      Object.assign(m, { side: sides[i], tab: tabs[i], el: map, real: map.querySelector('.real'), mine: map.querySelector('.mine'), line: map.querySelector('line') });
      m.tab.addEventListener('click', () => look(i));
      map.addEventListener('click', (e) => {
        const r = map.getBoundingClientRect();
        drop(i, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);
      });
      map.addEventListener('keydown', (e) => keys(e, i));
      // the same land as on the page, without the pink route line: it would point at two of the answers
      fetch(m.src).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((text) => {
        const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
        svg.querySelectorAll('[stroke-dasharray]').forEach((p) => p.remove());
        map.querySelector('.gp-land').replaceChildren(svg);
      }).catch(() => { /* the picture that's already there does the job */ });
    });
    $('.gp-go').addEventListener('click', () => (over ? next() : guess()));
    $('.gp-again').addEventListener('click', start);
    $('.gp-done').addEventListener('click', () => box.close());
    $('.gp-x').addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    box.addEventListener('close', () => {
      play.focus();
      // the achievement pop-up waits until the box closes, so it isn't hidden behind it
      if (best >= GUIDE && window.siteExtras) window.siteExtras.earn('guess');
    });
    return styled;
  }

  /* ---------- a game ---------- */
  let deal = [], round = 0, score = 0, best = 0, pin = null, over = false, results = [];

  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  // two from each map and a fifth from either, and nothing from the game just played
  function pick() {
    const pool = shuffle(places.filter((p) => !deal.includes(p)));
    const five = maps.flatMap((m) => pool.filter((p) => p.map === m.i).slice(0, 2));
    five.push(pool.find((p) => !five.includes(p)));
    return shuffle(five);
  }
  function start() {
    deal = pick();
    round = score = 0;
    results = [];
    $('.gp-round').hidden = false;
    $('.gp-end').hidden = true;
    look(0);
    show();
  }
  const say = (big, small) => { $('.gp-big').textContent = big; $('.gp-small').textContent = small; };
  const put = (node, x, y) => { node.style.left = x + '%'; node.style.top = y + '%'; node.hidden = false; };

  const count = () => { $('.gp-count').innerHTML = `<span>Round </span>${round + 1} of ${ROUNDS} · ${score} points`; };

  function show() {
    pin = null;
    over = false;
    box.classList.remove('gp-over');
    for (const m of maps) { m.real.hidden = m.mine.hidden = true; m.line.setAttribute('hidden', ''); }
    $('.gp-art').src = deal[round].art;
    count();
    say('Where is this?', 'Drop a pin on a map, then press Guess here.');
    $('.gp-go').textContent = 'Guess here';
    $('.gp-go').disabled = true;
    box.scrollTop = 0;
    maps.find((m) => m.side.classList.contains('on')).el.focus({ preventScroll: true });
    if (deal[round + 1]) new Image().src = deal[round + 1].art;
  }
  // phones show one map at a time
  function look(i) {
    for (const m of maps) {
      m.side.classList.toggle('on', m.i === i);
      m.tab.setAttribute('aria-pressed', m.i === i);
    }
  }
  function drop(map, x, y) {
    if (over) return;
    x = Math.min(100, Math.max(0, x));
    y = Math.min(100, Math.max(0, y));
    if (pin && pin.map !== map) maps[pin.map].mine.hidden = true;
    pin = { map, x, y };
    put(maps[map].mine, x, y);
    $('.gp-go').disabled = false;
  }
  function keys(e, i) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step && !over) {
      e.preventDefault();
      const from = pin && pin.map === i ? pin : { x: 50, y: 50 }, far = e.shiftKey ? 6 : 1.5;
      drop(i, from.x + step[0] * far / maps[i].wide, from.y + step[1] * far);
    } else if (e.key === 'Enter' && pin && !over) {
      e.preventDefault();
      guess();
    }
  }
  function guess() {
    const place = deal[round], m = maps[place.map], hit = pin.map === place.map;
    let points = 0, how = 'That was the other map. No points this time.';
    if (hit) {
      const miles = Math.hypot((pin.x - place.x) * m.wide, pin.y - place.y) / 100 * m.miles;
      // full marks within 50 miles, about a fingertip on a phone, then fewer the farther away
      points = Math.round(100 * Math.exp(-Math.max(0, miles - 50) / 500));
      const pts = points === 1 ? '1 point' : `${points} points`;
      how = miles <= 50 ? `Spot on. ${pts}.` : `About ${(Math.round(miles / 10) * 10).toLocaleString('en-US')} miles away. ${pts}.`;
      for (const [k, v] of Object.entries({ x1: pin.x, y1: pin.y, x2: place.x, y2: place.y })) m.line.setAttribute(k, v);
      m.line.removeAttribute('hidden');
    }
    over = true;
    score += points;
    results.push({ place, points });
    box.classList.add('gp-over');
    put(m.real, place.x, place.y);
    look(place.map);
    count();
    say(place.name, how);
    const go = $('.gp-go');
    go.textContent = round + 1 < ROUNDS ? 'Next place' : 'See your score';
    go.focus({ preventScroll: true });
    // on a small phone the answer and the button can be below the fold
    go.scrollIntoView({ block: 'nearest' });
    snd(points >= 90 ? 'fixed' : points ? 'line' : 'wrong');
  }
  function next() {
    round += 1;
    if (round < ROUNDS) return show();
    best = Math.max(best, score);
    const [, title, line] = VERDICTS.find((v) => score >= v[0]);
    $('.gp-round').hidden = true;
    $('.gp-end').hidden = false;
    $('.gp-count').textContent = '';
    $('.gp-score b').textContent = score;
    $('.gp-end h3').textContent = title;
    $('.gp-line2').textContent = line;
    $('.gp-end ol').replaceChildren(...results.map(({ place, points }) => {
      const li = document.createElement('li'), img = new Image(480, 300), name = document.createElement('b'), pts = document.createElement('span');
      img.src = place.art;
      img.alt = '';
      name.textContent = place.name;
      pts.textContent = `${points} of 100`;
      li.append(img, name, pts);
      return li;
    }));
    box.scrollTop = 0;
    $('.gp-end h3').focus({ preventScroll: true });
    snd(score >= GUIDE ? 'win' : 'ack');
  }

  play.addEventListener('click', async () => {
    loading = loading || build();
    await loading;
    if (box.open) return;
    box.showModal();
    start();
  });
})();
