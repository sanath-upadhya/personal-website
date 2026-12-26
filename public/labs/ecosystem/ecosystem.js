/* Client-side neuroevolution predator-prey ecosystem simulation (inspired by predator-prey-nn). */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const world = $('world');
  const pChart = $('pop-chart');
  const bCanvas = $('brain-canvas');
  if (!world || !pChart || !bCanvas) return;

  const ctx = world.getContext('2d');
  const pctx = pChart.getContext('2d');
  const bctx = bCanvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const W = world.width;
  const H = world.height;
  let paused = reducedMotion;
  let simSpeed = 1;
  let tool = 'inspect';
  let drawingWall = false;

  let mutationRate = 0.18;
  let foodRate = 5;
  let visionRange = 115;

  let agents = [];
  let foods = [];
  let walls = [];
  let popHistory = [];
  let selectedAgent = null;
  let tick = 0;

  if (paused) $('btn-pause').textContent = 'Resume';

  function makeBrain(parent) {
    const randW = () => (Math.random() * 2 - 1) * 1.4;
    const mut = (w) => (Math.random() < mutationRate ? w + (Math.random() * 2 - 1) * 0.45 : w);
    if (!parent) {
      return {
        w1: Array.from({ length: 5 }, () => Array.from({ length: 6 }, randW)),
        w2: Array.from({ length: 2 }, () => Array.from({ length: 5 }, randW)),
        lastIn: [0, 0, 0, 0, 0, 0],
        lastHid: [0, 0, 0, 0, 0],
        lastOut: [0, 0]
      };
    }
    return {
      w1: parent.w1.map((row) => row.map(mut)),
      w2: parent.w2.map((row) => row.map(mut)),
      lastIn: [0, 0, 0, 0, 0, 0],
      lastHid: [0, 0, 0, 0, 0],
      lastOut: [0, 0]
    };
  }

  function forward(brain, inputs) {
    brain.lastIn = inputs;
    const hid = brain.w1.map((row) => Math.tanh(row.reduce((s, w, i) => s + w * inputs[i], 0)));
    brain.lastHid = hid;
    const out = brain.w2.map((row) => Math.tanh(row.reduce((s, w, i) => s + w * hid[i], 0)));
    brain.lastOut = out;
    return out;
  }

  function spawnAgent(type, x, y, parent = null) {
    return {
      type,
      x: x ?? Math.random() * (W - 40) + 20,
      y: y ?? Math.random() * (H - 40) + 20,
      angle: Math.random() * Math.PI * 2,
      energy: type === 'pred' ? 110 : 85,
      gen: parent ? parent.gen + 1 : 1,
      brain: makeBrain(parent ? parent.brain : null)
    };
  }

  function init() {
    agents = [];
    foods = [];
    walls = [];
    popHistory = [];
    tick = 0;
    for (let i = 0; i < 34; i++) agents.push(spawnAgent('prey'));
    for (let i = 0; i < 11; i++) agents.push(spawnAgent('pred'));
    for (let i = 0; i < 65; i++) foods.push({ x: Math.random() * (W - 30) + 15, y: Math.random() * (H - 30) + 15 });
    selectedAgent = agents[0];
    stepSim();
  }

  const RAY_ANGLES = [-0.65, -0.32, 0, 0.32, 0.65];

  function sense(ag) {
    const vals = [0, 0, 0, 0, 0];
    const targetList = ag.type === 'pred' ? agents.filter((a) => a.type === 'prey') : foods;
    const threatList = ag.type === 'prey' ? agents.filter((a) => a.type === 'pred') : [];

    for (let r = 0; r < 5; r++) {
      const ra = ag.angle + RAY_ANGLES[r];
      const dx = Math.cos(ra);
      const dy = Math.sin(ra);
      let best = 0;

      for (const t of targetList) {
        const vx = t.x - ag.x;
        const vy = t.y - ag.y;
        const dist = Math.hypot(vx, vy);
        if (dist > visionRange || dist < 1) continue;
        if ((vx * dx + vy * dy) / dist > 0.92) {
          const score = 1 - dist / visionRange;
          if (score > best) best = score;
        }
      }
      for (const th of threatList) {
        const vx = th.x - ag.x;
        const vy = th.y - ag.y;
        const dist = Math.hypot(vx, vy);
        if (dist > visionRange || dist < 1) continue;
        if ((vx * dx + vy * dy) / dist > 0.9) {
          const score = -(1 - dist / visionRange);
          if (Math.abs(score) > Math.abs(best)) best = score;
        }
      }
      vals[r] = best;
    }
    vals.push(Math.min(1, ag.energy / 140));
    return vals;
  }

  function stepSim() {
    tick++;
    if (foods.length < 110 && Math.random() < foodRate * 0.08) {
      foods.push({ x: Math.random() * (W - 30) + 15, y: Math.random() * (H - 30) + 15 });
    }

    const newborns = [];
    for (const ag of agents) {
      const inputs = sense(ag);
      const [turn, throttle] = forward(ag.brain, inputs);
      ag.angle += turn * 0.16;
      const speed = (ag.type === 'pred' ? 2.45 : 2.15) * (0.45 + 0.55 * ((throttle + 1) / 2));
      const nx = ag.x + Math.cos(ag.angle) * speed;
      const ny = ag.y + Math.sin(ag.angle) * speed;

      let blocked = nx < 10 || nx > W - 10 || ny < 10 || ny > H - 10;
      if (!blocked) {
        for (const w of walls) {
          if (Math.hypot(nx - w.x, ny - w.y) < w.r + 5) { blocked = true; break; }
        }
      }
      if (blocked) {
        ag.angle += Math.PI * 0.75;
      } else {
        ag.x = nx;
        ag.y = ny;
      }

      ag.energy -= ag.type === 'pred' ? 0.34 : 0.18;

      if (ag.type === 'prey') {
        for (let i = foods.length - 1; i >= 0; i--) {
          if (Math.hypot(ag.x - foods[i].x, ag.y - foods[i].y) < 10) {
            foods.splice(i, 1);
            ag.energy = Math.min(160, ag.energy + 34);
            break;
          }
        }
      }
    }

    for (const pred of agents) {
      if (pred.type !== 'pred' || pred.energy <= 0) continue;
      for (const prey of agents) {
        if (prey.type !== 'prey' || prey.energy <= 0) continue;
        if (Math.hypot(pred.x - prey.x, pred.y - prey.y) < 11) {
          prey.energy = 0;
          pred.energy = Math.min(190, pred.energy + 65);
          break;
        }
      }
    }

    for (const ag of agents) {
      const thresh = ag.type === 'pred' ? 150 : 125;
      if (ag.energy > thresh && agents.length + newborns.length < 110) {
        ag.energy *= 0.52;
        newborns.push(spawnAgent(ag.type, ag.x + 6, ag.y + 6, ag));
      }
    }

    agents = agents.filter((a) => a.energy > 0).concat(newborns);

    const preds = agents.filter((a) => a.type === 'pred');
    const preys = agents.filter((a) => a.type === 'prey');
    if (preys.length < 6) agents.push(spawnAgent('prey'));
    if (preds.length < 3) agents.push(spawnAgent('pred'));

    if (!agents.includes(selectedAgent)) selectedAgent = agents[0] || null;

    if (tick % 8 === 0 || popHistory.length === 0) {
      popHistory.push({ p: preds.length, r: preys.length });
      if (popHistory.length > 90) popHistory.shift();
    }
  }

  function drawWorld() {
    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(31, 67, 102, 0.28)';
    ctx.lineWidth = 1;
    for (let x = 40; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 40; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    ctx.fillStyle = '#1f4366';
    for (const w of walls) {
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffd27a';
    for (const f of foods) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (selectedAgent) {
      for (let r = 0; r < 5; r++) {
        const ra = selectedAgent.angle + RAY_ANGLES[r];
        const val = selectedAgent.brain.lastIn[r];
        ctx.strokeStyle = val > 0.05 ? 'rgba(110, 231, 183, 0.7)' : val < -0.05 ? 'rgba(255, 92, 138, 0.7)' : 'rgba(143, 211, 255, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(selectedAgent.x, selectedAgent.y);
        ctx.lineTo(selectedAgent.x + Math.cos(ra) * visionRange, selectedAgent.y + Math.sin(ra) * visionRange);
        ctx.stroke();
      }
    }

    for (const ag of agents) {
      ctx.save();
      ctx.translate(ag.x, ag.y);
      ctx.rotate(ag.angle);
      ctx.fillStyle = ag.type === 'pred' ? '#ff5c8a' : '#8fd3ff';
      const sz = ag.type === 'pred' ? 7.5 : 5.8;
      ctx.beginPath();
      ctx.moveTo(sz, 0);
      ctx.lineTo(-sz * 0.75, -sz * 0.65);
      ctx.lineTo(-sz * 0.75, sz * 0.65);
      ctx.closePath();
      ctx.fill();

      if (ag === selectedAgent) {
        ctx.strokeStyle = '#ffd27a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, sz + 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawPopChart() {
    const cw = pChart.width;
    const ch = pChart.height;
    pctx.clearRect(0, 0, cw, ch);
    if (popHistory.length < 2) return;
    const maxPop = Math.max(40, ...popHistory.map((d) => Math.max(d.p, d.r)));

    const plot = (key, color) => {
      pctx.strokeStyle = color;
      pctx.lineWidth = 2;
      pctx.beginPath();
      popHistory.forEach((d, i) => {
        const x = (i / Math.max(1, popHistory.length - 1)) * (cw - 16) + 8;
        const y = ch - 10 - (d[key] / maxPop) * (ch - 22);
        if (i === 0) pctx.moveTo(x, y);
        else pctx.lineTo(x, y);
      });
      pctx.stroke();
    };
    plot('r', '#8fd3ff');
    plot('p', '#ff5c8a');
  }

  function drawBrain() {
    const bw = bCanvas.width;
    const bh = bCanvas.height;
    bctx.clearRect(0, 0, bw, bh);
    if (!selectedAgent) return;

    const br = selectedAgent.brain;
    const layers = [
      { vals: br.lastIn, x: 56, labels: ['Ray -2', 'Ray -1', 'Ray 0', 'Ray +1', 'Ray +2', 'Energy'] },
      { vals: br.lastHid, x: bw / 2, labels: [] },
      { vals: br.lastOut, x: bw - 68, labels: ['Turn', 'Speed'] }
    ];

    const pos = layers.map((L) =>
      L.vals.map((_, i) => ({ x: L.x, y: ((i + 1) / (L.vals.length + 1)) * bh }))
    );

    const drawWeights = (wMat, fromPos, toPos) => {
      toPos.forEach((tp, ti) => {
        fromPos.forEach((fp, fi) => {
          const w = wMat[ti][fi];
          bctx.strokeStyle = w > 0
            ? `rgba(143, 211, 255, ${Math.min(0.8, Math.abs(w) * 0.45)})`
            : `rgba(255, 92, 138, ${Math.min(0.8, Math.abs(w) * 0.45)})`;
          bctx.lineWidth = 1.2;
          bctx.beginPath();
          bctx.moveTo(fp.x, fp.y);
          bctx.lineTo(tp.x, tp.y);
          bctx.stroke();
        });
      });
    };
    drawWeights(br.w1, pos[0], pos[1]);
    drawWeights(br.w2, pos[1], pos[2]);

    bctx.font = '600 10.5px ui-monospace, monospace';
    layers.forEach((L, li) => {
      L.vals.forEach((v, i) => {
        const p = pos[li][i];
        bctx.fillStyle = v >= 0
          ? `rgba(110, 231, 183, ${0.25 + Math.min(0.75, Math.abs(v))})`
          : `rgba(255, 92, 138, ${0.25 + Math.min(0.75, Math.abs(v))})`;
        bctx.strokeStyle = '#b9cde0';
        bctx.lineWidth = 1.2;
        bctx.beginPath();
        bctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
        bctx.fill();
        bctx.stroke();

        if (L.labels[i]) {
          bctx.fillStyle = '#b9cde0';
          bctx.textAlign = li === 0 ? 'right' : 'left';
          bctx.fillText(L.labels[i], li === 0 ? p.x - 11 : p.x + 11, p.y + 3.5);
        }
      });
    });

    $('sel-tag').textContent = selectedAgent.type === 'pred' ? 'PREDATOR' : 'PREY';
    $('sel-energy').textContent = `Energy: ${selectedAgent.energy.toFixed(0)}`;
    $('sel-gen').textContent = `Gen: ${selectedAgent.gen}`;
    $('sel-out').textContent = `Out: ${br.lastOut[0].toFixed(2)} / ${br.lastOut[1].toFixed(2)}`;
  }

  function loop() {
    if (!paused) {
      for (let s = 0; s < simSpeed; s++) stepSim();
    }
    drawWorld();
    drawPopChart();
    drawBrain();

    const preds = agents.filter((a) => a.type === 'pred').length;
    const preys = agents.length - preds;
    const maxGen = agents.reduce((m, a) => Math.max(m, a.gen), 1);
    $('cnt-pred').textContent = preds;
    $('cnt-prey').textContent = preys;
    $('cnt-gen').textContent = maxGen;
    $('tick-label').textContent = `Tick ${tick}`;

    requestAnimationFrame(loop);
  }

  function getCanvasPt(e) {
    const r = world.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }

  world.addEventListener('pointerdown', (e) => {
    const pt = getCanvasPt(e);
    if (tool === 'wall') {
      drawingWall = true;
      walls.push({ x: pt.x, y: pt.y, r: 12 });
    } else {
      let best = null;
      let bestD = 30;
      for (const ag of agents) {
        const d = Math.hypot(ag.x - pt.x, ag.y - pt.y);
        if (d < bestD) { bestD = d; best = ag; }
      }
      if (best) selectedAgent = best;
    }
  });

  world.addEventListener('pointermove', (e) => {
    if (!drawingWall || tool !== 'wall') return;
    const pt = getCanvasPt(e);
    const last = walls[walls.length - 1];
    if (!last || Math.hypot(last.x - pt.x, last.y - pt.y) > 10) {
      walls.push({ x: pt.x, y: pt.y, r: 12 });
    }
  });

  window.addEventListener('pointerup', () => { drawingWall = false; });

  $('tool-inspect').addEventListener('click', () => {
    tool = 'inspect';
    $('tool-inspect').className = 'lab-btn sky';
    $('tool-wall').className = 'lab-btn';
  });

  $('tool-wall').addEventListener('click', () => {
    tool = 'wall';
    $('tool-wall').className = 'lab-btn sky';
    $('tool-inspect').className = 'lab-btn';
  });

  $('btn-clear-walls').addEventListener('click', () => { walls = []; });

  $('btn-pause').addEventListener('click', () => {
    paused = !paused;
    $('btn-pause').textContent = paused ? 'Resume' : 'Pause';
  });

  $('btn-speed').addEventListener('click', () => {
    simSpeed = simSpeed === 1 ? 3 : 1;
    $('btn-speed').textContent = `Speed: ${simSpeed}×`;
  });

  $('btn-reset').addEventListener('click', init);

  $('sl-mut').addEventListener('input', (e) => {
    mutationRate = +e.target.value / 100;
    $('v-mut').textContent = `${e.target.value}%`;
  });

  $('sl-food').addEventListener('input', (e) => {
    foodRate = +e.target.value;
    $('v-food').textContent = foodRate <= 3 ? 'Scarce' : foodRate <= 7 ? 'Medium' : 'Abundant';
  });

  $('sl-vis').addEventListener('input', (e) => {
    visionRange = +e.target.value;
    $('v-vis').textContent = `${visionRange} px`;
  });

  init();
  requestAnimationFrame(loop);
})();
