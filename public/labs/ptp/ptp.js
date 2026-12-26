/* Client-side IEEE 1588 Precision Time Protocol (PTP) clock-sync simulation. */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const canvas = $('ptp-canvas');
  const spark = $('spark-canvas');
  if (!canvas || !spark) return;

  const ctx = canvas.getContext('2d');
  const sctx = spark.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let paused = false;
  let hwMode = true;
  const baseDelay = 12; // microseconds
  let asymUs = 0;       // fwd - rev
  let jitterUs = 0.5;
  let driftPpm = 20;

  let gmTimeUs = 0;
  let trueOffsetUs = 42.0;
  let servoFreqAdj = 0;
  let cycleCount = 1;
  let cycleProgress = 0;

  let lastT = { t1: 0, t2: 12, t3: 40, t4: 52, estOff: 0, estDel: 12 };
  let offsetHistory = [];

  function randn() {
    return (Math.random() + Math.random() + Math.random() - 1.5) * 1.2;
  }

  function runPtpExchange() {
    const fwd = Math.max(2, baseDelay + asymUs / 2 + randn() * jitterUs);
    const rev = Math.max(2, baseDelay - asymUs / 2 + randn() * jitterUs);
    const swNoise = hwMode ? 0.04 : 8.5;

    const t1 = gmTimeUs;
    const t2 = gmTimeUs + fwd + trueOffsetUs + randn() * swNoise;
    const t3 = t2 + 25;
    const t4 = (t3 - trueOffsetUs) + rev + randn() * swNoise;

    const estOff = ((t2 - t1) - (t4 - t3)) / 2;
    const estDel = ((t2 - t1) + (t4 - t3)) / 2;

    const kp = hwMode ? 0.52 : 0.25;
    const ki = hwMode ? 0.14 : 0.06;
    servoFreqAdj += -estOff * ki;
    servoFreqAdj = Math.max(-200, Math.min(200, servoFreqAdj));
    trueOffsetUs += -estOff * kp + (driftPpm * 0.15) + servoFreqAdj * 0.12;

    lastT = { t1, t2, t3, t4, estOff, estDel };
    offsetHistory.push(trueOffsetUs);
    if (offsetHistory.length > 70) offsetHistory.shift();
    cycleCount++;
  }

  function fmtClockHtml(us) {
    const totalSec = Math.max(0, us / 1e6);
    const mins = Math.floor(totalSec / 60) % 60;
    const secs = Math.floor(totalSec) % 60;
    const frac = Math.floor(Math.abs(us) % 1e6);
    return `00:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}<span class="lab-frac">.${String(frac).padStart(6, '0')}</span>`;
  }

  function drawHandshake() {
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const leftX = 110;
    const rightX = W - 110;
    const topY = 44;
    const botY = H - 26;

    ctx.strokeStyle = '#1f4366';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftX, topY);
    ctx.lineTo(leftX, botY);
    ctx.moveTo(rightX, topY);
    ctx.lineTo(rightX, botY);
    ctx.stroke();

    ctx.font = '600 14px "Hanken Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fd3ff';
    ctx.fillText('Grandmaster (GM)', leftX, 26);
    ctx.fillStyle = '#ff5c8a';
    ctx.fillText('Follower Switch', rightX, 26);

    const phases = [
      { name: '1. Sync (t1 → t2)', from: leftX, to: rightX, y0: 70, y1: 118, color: '#8fd3ff', tsL: 't1', tsR: 't2' },
      { name: '2. Follow_Up (carries t1)', from: leftX, to: rightX, y0: 132, y1: 162, color: '#7f9bb8', dash: true },
      { name: '3. Delay_Req (t3 → t4)', from: rightX, to: leftX, y0: 192, y1: 242, color: '#ff5c8a', tsR: 't3', tsL: 't4' },
      { name: '4. Delay_Resp (carries t4)', from: leftX, to: rightX, y0: 256, y1: 288, color: '#ffd27a', dash: true }
    ];

    const activeIdx = reducedMotion ? 4 : Math.min(3, Math.floor(cycleProgress * 4));
    const localP = (cycleProgress * 4) % 1;

    phases.forEach((ph, idx) => {
      const isDone = idx < activeIdx;
      const isNow = idx === activeIdx;
      const alpha = isDone ? 0.9 : isNow ? 1 : 0.24;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ph.color;
      ctx.lineWidth = isNow ? 2.5 : 1.75;
      if (ph.dash) ctx.setLineDash([6, 5]);

      const endX = isNow ? ph.from + (ph.to - ph.from) * localP : ph.to;
      const endY = isNow ? ph.y0 + (ph.y1 - ph.y0) * localP : ph.y1;

      ctx.beginPath();
      ctx.moveTo(ph.from, ph.y0);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      if (isNow) {
        ctx.fillStyle = ph.color;
        ctx.beginPath();
        ctx.arc(endX, endY, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = '600 12px ui-monospace, monospace';
      ctx.fillStyle = ph.color;
      ctx.textAlign = 'center';
      ctx.fillText(ph.name, (leftX + rightX) / 2, (ph.y0 + ph.y1) / 2 - 7);

      ctx.font = '700 12px ui-monospace, monospace';
      if (ph.tsL) {
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'right';
        ctx.fillText(ph.tsL, leftX - 14, (ph.from === leftX ? ph.y0 : ph.y1) + 4);
      }
      if (ph.tsR) {
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.fillText(ph.tsR, rightX + 14, (ph.from === rightX ? ph.y0 : ph.y1) + 4);
      }
      ctx.restore();
    });
  }

  function drawSparkline() {
    const W = spark.width;
    const H = spark.height;
    sctx.clearRect(0, 0, W, H);
    const midY = H / 2;

    sctx.strokeStyle = '#1f4366';
    sctx.setLineDash([4, 4]);
    sctx.beginPath();
    sctx.moveTo(0, midY);
    sctx.lineTo(W, midY);
    sctx.stroke();
    sctx.setLineDash([]);

    if (offsetHistory.length < 2) return;
    const maxAbs = Math.max(15, ...offsetHistory.map((v) => Math.abs(v)));
    $('spark-range').textContent = `±${maxAbs.toFixed(0)} μs`;

    sctx.strokeStyle = Math.abs(trueOffsetUs) > 5 ? '#ff5c8a' : '#6ee7b7';
    sctx.lineWidth = 2;
    sctx.beginPath();
    offsetHistory.forEach((v, i) => {
      const x = (i / Math.max(1, offsetHistory.length - 1)) * (W - 12) + 6;
      const y = midY - (v / maxAbs) * (H * 0.42);
      if (i === 0) sctx.moveTo(x, y);
      else sctx.lineTo(x, y);
    });
    sctx.stroke();
  }

  function updateReadouts() {
    $('gm-clock').innerHTML = fmtClockHtml(gmTimeUs);
    $('fl-clock').innerHTML = fmtClockHtml(gmTimeUs + trueOffsetUs);
    $('cycle-num').textContent = `Cycle #${cycleCount}`;

    const absOff = Math.abs(trueOffsetUs);
    const offEl = $('true-offset');
    offEl.textContent = `${trueOffsetUs >= 0 ? '+' : ''}${trueOffsetUs.toFixed(2)} μs`;
    offEl.className = 'lab-metric-v ' + (absOff < 1.5 ? 'good' : absOff < 8 ? 'warn' : 'bad');

    $('est-offset').textContent = `PTP estimate: ${lastT.estOff >= 0 ? '+' : ''}${lastT.estOff.toFixed(2)} μs`;
    $('path-delay').textContent = `${lastT.estDel.toFixed(2)} μs`;

    const fwd = baseDelay + asymUs / 2;
    const rev = baseDelay - asymUs / 2;
    $('asym-note').textContent = asymUs === 0
      ? `Symmetric (${fwd.toFixed(0)} / ${rev.toFixed(0)} μs)`
      : `Asymmetric (${fwd.toFixed(0)} fwd / ${rev.toFixed(0)} rev μs)`;

    $('servo-state').textContent = `${absOff < 1.5 ? 'LOCKED' : 'SLEWING'} · freq ${servoFreqAdj >= 0 ? '+' : ''}${servoFreqAdj.toFixed(1)} ppm`;
    $('f-off-res').textContent = `${lastT.estOff >= 0 ? '+' : ''}${lastT.estOff.toFixed(2)} μs`;
    $('f-del-res').textContent = `${lastT.estDel.toFixed(2)} μs`;
  }

  let lastFrame = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (!paused) {
      gmTimeUs += dt * 1e6;
      cycleProgress += dt * (reducedMotion ? 0.35 : 0.65);
      if (cycleProgress >= 1) {
        cycleProgress -= 1;
        runPtpExchange();
      }
      drawHandshake();
      drawSparkline();
      updateReadouts();
    }
    requestAnimationFrame(loop);
  }

  function setPresetActive(id) {
    document.querySelectorAll('.lab-bar .lab-btn').forEach((b) => b.classList.remove('is-active'));
    if (id) $(id).classList.add('is-active');
  }

  function syncSliders() {
    $('sl-drift').value = driftPpm;
    $('val-drift').textContent = `${driftPpm >= 0 ? '+' : ''}${driftPpm} ppm`;
    $('sl-asym').value = asymUs;
    $('val-asym').textContent = `${asymUs >= 0 ? '+' : ''}${asymUs} μs`;
    $('sl-jitter').value = jitterUs;
    $('val-jitter').textContent = `${jitterUs.toFixed(1)} μs`;
    $('mode-hw').className = hwMode ? 'is-sky' : '';
    $('mode-sw').className = !hwMode ? 'is-pink' : '';
    $('ts-mode-label').textContent = hwMode ? 'HW NIC' : 'SW OS STACK';
  }

  $('mode-hw').addEventListener('click', () => { hwMode = true; syncSliders(); });
  $('mode-sw').addEventListener('click', () => { hwMode = false; syncSliders(); });
  $('sl-drift').addEventListener('input', (e) => { driftPpm = +e.target.value; syncSliders(); });
  $('sl-asym').addEventListener('input', (e) => { asymUs = +e.target.value; syncSliders(); });
  $('sl-jitter').addEventListener('input', (e) => { jitterUs = +e.target.value; syncSliders(); });

  $('btn-step').addEventListener('click', () => {
    trueOffsetUs += 150;
    $('preset-hint').textContent = 'Injected +150 μs step — watch the PI servo pull the follower clock back to 0.';
  });

  $('btn-pause').addEventListener('click', () => {
    paused = !paused;
    $('btn-pause').textContent = paused ? 'Resume' : 'Pause';
  });

  $('btn-reset').addEventListener('click', () => {
    hwMode = true; driftPpm = 20; asymUs = 0; jitterUs = 0.5;
    trueOffsetUs = 42; servoFreqAdj = 0; offsetHistory = []; cycleCount = 1;
    setPresetActive('pr-clean');
    $('preset-hint').textContent = 'Hardware timestamping on symmetric links locks within ±0.1 μs.';
    syncSliders();
  });

  $('pr-clean').addEventListener('click', () => {
    hwMode = true; asymUs = 0; jitterUs = 0.5; driftPpm = 20;
    setPresetActive('pr-clean');
    $('preset-hint').textContent = 'Hardware timestamping on symmetric links locks within ±0.1 μs.';
    syncSliders();
  });

  $('pr-asym').addEventListener('click', () => {
    hwMode = true; asymUs = 24; jitterUs = 0.5; driftPpm = 10;
    setPresetActive('pr-asym');
    $('preset-hint').textContent = 'PTP estimate reads ~0 μs while True Offset is stuck at −12 μs (half of 24 μs asymmetry).';
    syncSliders();
  });

  $('pr-sw').addEventListener('click', () => {
    hwMode = false; asymUs = 0; jitterUs = 9.0; driftPpm = 25;
    setPresetActive('pr-sw');
    $('preset-hint').textContent = 'OS stack interrupts and queuing noise make the follower wander by ±10 μs.';
    syncSliders();
  });

  $('pr-step').addEventListener('click', () => {
    trueOffsetUs += 150;
    setPresetActive('pr-step');
    $('preset-hint').textContent = 'Injected +150 μs step — watch the PI servo damp out the transient.';
  });

  syncSliders();
  runPtpExchange();
  drawHandshake();
  drawSparkline();
  updateReadouts();
  requestAnimationFrame(loop);
})();
