// AI lab (/ai-lab/): replays real agent runs and swarm timings recorded on my Mac.
// The data comes from design/build-ai-lab.py: /ai-lab/runs/<agent>--<model>.json is fetched when a
// run is opened, /ai-lab/graphs.json when the swarm section is first used. Nothing is sent anywhere.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const fmt = s => {
    s = Math.round(s);
    if (s < 60) return s + ' s';
    const m = Math.floor(s / 60), r = s % 60;
    return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min ' + String(r).padStart(2, '0') + ' s';
  };
  const el = (tag, attrs = {}, text) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text != null) n.textContent = text;
    return n;
  };

  // ---------- run replay ----------
  const play = $('ail-play');
  if (play) {
    const steps = $('ail-steps'), out = $('ail-out'), outlab = $('ail-outlab');
    let run = null, timer = 0, current = null;
    const cache = new Map();
    const stop = () => { clearTimeout(timer); timer = 0; };
    const addStep = (s, last) => {
      steps.querySelectorAll('.ail-now').forEach(n => n.classList.remove('ail-now'));
      const li = el('li', { class: 'ail-new' + (last ? '' : ' ail-now') });
      li.append(el('span', {}, '+' + fmt(s[0])), el('div', {}, s[1]));
      steps.append(li);
      steps.scrollTop = steps.scrollHeight;
    };
    const showOutput = () => {
      steps.querySelectorAll('.ail-now').forEach(n => n.classList.remove('ail-now'));
      outlab.hidden = !run.output;
      out.hidden = !run.output;
      out.textContent = run.output || '';
      $('ail-skip').hidden = true;
    };
    const replay = () => {
      stop();
      steps.textContent = '';
      out.hidden = outlab.hidden = true;
      out.scrollTop = 0;
      const list = run.steps || [];
      if (!list.length) {
        steps.append(el('li', {}, 'This agent printed its progress together with its answer, so there are no timed steps to replay.'));
        showOutput();
        return;
      }
      if (still) { list.forEach(s => addStep(s, true)); showOutput(); return; }
      $('ail-skip').hidden = false;
      const total = Math.max(list[list.length - 1][0], 1);
      const length = Math.min(12000, Math.max(3000, list.length * 450));
      let i = 0;
      const next = () => {
        addStep(list[i], i === list.length - 1);
        i++;
        if (i >= list.length) { timer = setTimeout(showOutput, 500); return; }
        const gap = Math.max(120, (list[i][0] - list[i - 1][0]) / total * length);
        timer = setTimeout(next, Math.min(gap, 2500));
      };
      next();
    };
    const open = async (link) => {
      const id = link.dataset.run;
      stop();
      if (current) current.removeAttribute('aria-current');
      current = link;
      link.setAttribute('aria-current', 'true');
      play.hidden = false;
      $('ail-play-title').textContent = 'Loading\u2026';
      $('ail-play-sub').textContent = '';
      steps.textContent = '';
      out.hidden = outlab.hidden = true;
      play.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'nearest' });
      try {
        if (!cache.has(id)) {
          const r = await fetch('/ai-lab/runs/' + id + '.json');
          if (!r.ok) throw new Error(r.status);
          cache.set(id, await r.json());
        }
      } catch (e) {
        $('ail-play-title').textContent = 'Couldn\u2019t load this run.';
        $('ail-play-src').replaceChildren(el('a', { href: link.href }, 'Open it on GitHub \u2192'));
        return;
      }
      if (current !== link) return;
      run = cache.get(id);
      $('ail-play-title').textContent = run.agent + ' on ' + run.model;
      $('ail-play-sub').textContent = run.task + '. ' + run.note + ', after ' + fmt(run.seconds) + '.';
      const src = $('ail-play-src');
      src.textContent = (run.cut ? 'The answer is cut here. ' : '') + 'Recorded ' +
        new Date(run.started).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET. ';
      src.append(el('a', { href: run.source }, 'The whole run on GitHub \u2192'));
      replay();
    };
    document.querySelectorAll('.ail-run').forEach(a => a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      open(a);
    }));
    $('ail-replay').addEventListener('click', () => run && replay());
    $('ail-skip').addEventListener('click', () => {
      if (!run) return;
      stop();
      steps.textContent = '';
      (run.steps || []).forEach(s => addStep(s, true));
      showOutput();
    });
  }

  // ---------- swarm graph ----------
  const box = $('ail-graph');
  if (!box) return;
  const SWARMS = [['pr-review-swarm', 'PR review swarm'], ['research-openai', 'Research: OpenAI'], ['research-anthropic', 'Research: Anthropic']];
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const svg = $('ail-svg'), go = $('ail-go'), clock = $('ail-clock');
  let data = null, swarm = SWARMS[0][0], model = null, raf = 0, shapes = [];
  box.hidden = false;

  const seg = (holder, items, pick) => {
    holder.textContent = '';
    for (const [key, label] of items) {
      const b = el('button', { type: 'button', 'aria-pressed': String(key === pick()) }, label);
      b.dataset.key = key;
      holder.append(b);
    }
  };
  const isSearch = n => /^s\d+$/.test(n.id);
  const short = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '\u2026' : s;

  const draw = () => {
    cancelAnimationFrame(raf);
    const g = data[swarm][model];
    svg.textContent = '';
    shapes = [];
    const first = g.nodes[0], mid = g.nodes.filter(n => n !== first && n.id !== 'lead' && n.id !== 'write' && n.id !== 'out');
    const after = g.nodes.filter(n => n.id === 'lead' || n.id === 'write' || n.id === 'out');
    const w = 168, h = 64, gap = 74, H = Math.max(320, mid.length * gap + 24);
    svg.setAttribute('viewBox', '0 0 760 ' + H);
    const place = [];
    place.push([first, 16, H / 2 - h / 2]);
    mid.forEach((n, i) => place.push([n, 296, (H - gap * mid.length) / 2 + i * gap + (gap - h) / 2]));
    after.forEach((n, i) => place.push([n, after.length > 1 ? 540 : 576, H / 2 - h / 2 + (after.length > 1 ? (i - (after.length - 1) / 2) * 110 : 0)]));
    const pos = new Map(place.map(([n, x, y]) => [n.id, { x, y }]));
    const edges = [];
    const wide = n => w + (isSearch(n) ? 60 : 0);
    const link = (a, b) => {
      const p = pos.get(a.id), q = pos.get(b.id);
      const x1 = p.x + wide(a), y1 = p.y + h / 2, x2 = q.x, y2 = q.y + h / 2;
      const path = svgEl('path', { d: `M${x1} ${y1} C${x1 + 50} ${y1} ${x2 - 50} ${y2} ${x2} ${y2}`, class: 'ail-edge' });
      svg.append(path);
      edges.push([path, b]);
    };
    mid.forEach(n => link(first, n));
    if (after.length) mid.forEach(n => link(n, after[0]));
    for (let i = 1; i < after.length; i++) {
      const p = pos.get(after[i - 1].id), q = pos.get(after[i].id);
      const path = svgEl('path', { d: `M${p.x + w / 2} ${p.y + h} L${q.x + w / 2} ${q.y}`, class: 'ail-edge' });
      svg.append(path);
      edges.push([path, after[i]]);
    }
    for (const [n, x, y] of place) {
      const grp = svgEl('g', { class: 'ail-node' + (n.bad ? ' ail-bad' : ''), transform: `translate(${x} ${y})` });
      const label = isSearch(n) ? 'Search ' + n.id.slice(1) + ': ' + n.label : n.label;
      grp.append(svgEl('rect', { width: wide(n), height: h, rx: 10 }));
      const t1 = svgEl('text', { x: 12, y: 19, class: 'ail-nlabel' }); t1.textContent = short(label, isSearch(n) ? 30 : 22);
      const t2 = svgEl('text', { x: 12, y: 38, class: 'ail-ndetail' });
      const t3 = svgEl('text', { x: 12, y: 55, class: 'ail-ndetail' });
      const title = svgEl('title', {}); title.textContent = label + (n.detail ? ': ' + n.detail : '');
      grp.append(title, t1, t2, t3);
      svg.append(grp);
      shapes.push({ n, grp, t2, t3 });
    }
    shapes.edges = edges;
    $('ail-graph-cap').textContent = 'Recorded on ' + g.model + '. The whole run took ' + fmt(g.total) +
      (swarm === 'pr-review-swarm' ? '. The specialists ran one at a time, in the order shown.' : '. The search agents ran one at a time, top to bottom.');
    paint(-1, g);
    clock.textContent = 'Press Play to watch ' + fmt(g.total) + ' of work in about 12 seconds.';
    go.textContent = 'Play';
  };

  const paint = (t, g) => {
    for (const { n, grp, t2, t3 } of shapes) {
      const ran = t >= n.end, running = t >= n.start && t < n.end, wideNode = /^s\d+$/.test(n.id);
      grp.classList.toggle('ail-ran', ran);
      grp.classList.toggle('ail-running', running);
      if (n.id === 'out') { t2.textContent = ran ? short(n.detail, 22) : ''; t3.textContent = ''; continue; }
      t2.textContent = ran ? fmt(n.end - n.start) : running ? 'working\u2026' : '';
      t3.textContent = ran ? short(n.detail || '', wideNode ? 30 : 23) : '';
    }
    for (const [path, b] of shapes.edges) path.classList.toggle('ail-lit', t >= b.start);
  };

  const run = () => {
    const g = data[swarm][model];
    cancelAnimationFrame(raf);
    if (still) { paint(g.total + 1, g); clock.textContent = 'Real time: ' + fmt(g.total) + '.'; return; }
    const length = 12000, t0 = performance.now();
    go.textContent = 'Replay';
    const tick = now => {
      const k = Math.min(1, (now - t0) / length), t = k * g.total;
      paint(k >= 1 ? g.total + 1 : t, g);
      clock.textContent = 'Real time: ' + fmt(t) + ' of ' + fmt(g.total);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };

  const pickers = () => {
    seg($('ail-swarms'), SWARMS.filter(([k]) => data[k] && Object.keys(data[k]).length), () => swarm);
    const models = Object.entries(data[swarm]).map(([k, g]) => [k, g.model]);
    if (!data[swarm][model]) model = models[0][0];
    seg($('ail-models'), models, () => model);
  };

  const load = async () => {
    if (data) return true;
    try {
      const r = await fetch('/ai-lab/graphs.json');
      if (!r.ok) throw new Error(r.status);
      data = await r.json();
    } catch (e) {
      clock.textContent = 'Couldn\u2019t load the swarm timings. The tables below have the same numbers.';
      return false;
    }
    pickers();
    draw();
    return true;
  };

  $('ail-swarms').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    swarm = b.dataset.key; pickers(); draw();
  });
  $('ail-models').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    model = b.dataset.key; pickers(); draw();
  });
  go.addEventListener('click', async () => { if (await load()) run(); });
  // Load the small timing file once the section is near, so the picture is there before Play.
  new IntersectionObserver((entries, io) => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); load(); }
  }, { rootMargin: '300px' }).observe(box);
})();
