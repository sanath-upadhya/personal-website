/* Sound switch: small, gentle sounds for the hidden extras, off until a visitor turns them on.

   /extras/extras.js loads this file just before /extras/main.js, once the page has finished
   loading. It adds a "Sound" toggle to the footer's Hidden extras line (that line is hidden
   without JavaScript, and so is the toggle) and answers the terminal's "sound" command. The
   choice is kept only in this browser (localStorage key "extras-sound"); nothing is sent anywhere.

   Every sound is made in the browser with the Web Audio API, so no audio file is ever downloaded
   and the content policy needs no change. Nothing plays until the visitor turns sound on, and even
   then nothing plays on a page until the visitor has pressed, tapped or typed something on it, so
   a page that has just opened stays silent (an achievement earned just by opening it included).

   Other scripts ask for a sound with window.siteSound.play('name'); it does nothing while sound is
   off. The names are the keys of SOUNDS below. */
(() => {
  'use strict';

  const KEY = 'extras-sound';
  let on = false;
  try { on = localStorage.getItem(KEY) === 'on'; } catch (e) { /* no storage: off for this visit */ }

  let ctx = null, out = null, noiseBuf = null, gestureAt = -1; // -1: nothing pressed on this page yet
  const AC = window.AudioContext || window.webkitAudioContext;

  function audio() {
    if (ctx || !AC) return ctx;
    try { ctx = new AC(); } catch (e) { return null; }
    // a quiet master level, and a compressor so a few sounds at once never get loud
    const comp = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = 0.22;
    out.connect(comp);
    comp.connect(ctx.destination);
    return ctx;
  }

  // a press, a key or a tap is the visitor's own action: audio may start for the next moment
  const touched = () => {
    gestureAt = performance.now();
    if (on && audio() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  };
  for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, touched, { capture: true, passive: true });

  /* ---------- the building blocks ---------- */
  const N = (s) => 440 * Math.pow(2, s / 12); // s semitones from A4
  function env(g, t, dur, vol, attack) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function tone(f, t, dur, o) {
    o = o || {};
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    env(g, t, dur, o.vol || 0.3, o.attack || 0.006);
    osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + dur + 0.03);
  }
  function noise(t, dur, o) {
    o = o || {};
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true;
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1500, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    f.Q.value = o.q || 1;
    env(g, t, dur, o.vol || 0.2, o.attack || 0.005);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t); src.stop(t + dur + 0.03);
  }
  // a soft bell: a sine with a quieter overtone
  const bell = (f, t, dur, vol) => { tone(f, t, dur, { vol }); tone(f * 2.01, t, dur * 0.5, { vol: vol * 0.22 }); };
  const PENTA = [3, 5, 7, 10, 12, 15, 17, 19, 22];

  // name: what it sounds like, and who asks for it
  const SOUNDS = {
    on: (t) => { bell(N(3), t, 0.35, 0.28); bell(N(10), t + 0.09, 0.5, 0.28); },                  // the switch itself
    achieve: (t) => { bell(N(7), t, 0.45, 0.3); bell(N(14), t + 0.11, 0.75, 0.3); },              // any achievement
    line: (t) => { tone(N(12), t, 0.16, { type: 'triangle', vol: 0.28 }); tone(N(19), t + 0.05, 0.22, { vol: 0.16 }); }, // a movie line found
    again: (t) => tone(N(12), t, 0.12, { type: 'triangle', vol: 0.13 }),                           // one found before
    snap: (t) => {                                                                                // Perfectly balanced
      noise(t, 0.05, { f: 2600, q: 2.5, vol: 0.55, attack: 0.001 });
      noise(t + 0.05, 1.3, { type: 'lowpass', f: 3200, to: 300, vol: 0.1, attack: 0.25 });
    },
    back: (t) => {                                                                                // ...and it all comes back
      noise(t, 0.9, { type: 'lowpass', f: 300, to: 2400, vol: 0.08, attack: 0.5 });
      [3, 7, 10].forEach((s, i) => bell(N(s), t + 0.7 + i * 0.08, 0.7, 0.18));
    },
    stir: (t) => { tone(196, t, 0.35, { vol: 0.32, to: 294 }); noise(t, 0.35, { type: 'lowpass', f: 600, vol: 0.07, attack: 0.1 }); }, // a churn turn
    amrita: (t) => { [3, 7, 10, 15].forEach((s, i) => bell(N(s), t + i * 0.1, 0.9, 0.24)); tone(N(27), t + 0.42, 1, { vol: 0.04 }); }, // the pot comes up
    start: (t) => { tone(N(-2), t, 0.1, { type: 'triangle', vol: 0.22 }); tone(N(3), t + 0.1, 0.16, { type: 'triangle', vol: 0.22 }); }, // the raid starts
    hit: (t) => { tone(170, t, 0.12, { type: 'triangle', vol: 0.5, to: 70 }); noise(t, 0.04, { f: 1800, vol: 0.22, attack: 0.001 }); },  // an asura turned back
    dent: (t) => tone(240, t, 0.1, { type: 'triangle', vol: 0.38, to: 150 }),                    // a big one, first hit
    whiff: (t) => noise(t, 0.14, { f: 900, to: 2200, q: 1.2, vol: 0.1, attack: 0.03 }),         // a strike at nothing
    breach: (t) => { tone(90, t, 0.35, { vol: 0.55, to: 45 }); noise(t, 0.2, { type: 'lowpass', f: 400, vol: 0.16 }); }, // a lamp goes out
    win: (t) => { [-2, 3, 7].forEach((s, i) => bell(N(s), t + i * 0.11, 0.4, 0.24)); bell(N(10), t + 0.33, 1, 0.26); }, // camp held
    lose: (t) => { tone(N(3), t, 0.3, { type: 'triangle', vol: 0.22 }); tone(N(-2), t + 0.22, 0.55, { type: 'triangle', vol: 0.22 }); }, // camp lost
    alert: (t) => { for (let i = 0; i < 2; i++) { tone(N(14), t + i * 0.36, 0.14, { type: 'triangle', vol: 0.2 }); tone(N(7), t + i * 0.36 + 0.16, 0.14, { type: 'triangle', vol: 0.2 }); } }, // the drill's page
    ack: (t) => tone(N(10), t, 0.08, { type: 'triangle', vol: 0.18 }),                            // acknowledged, or a choice
    chat: (t) => tone(N(19), t, 0.05, { vol: 0.06 }),                                             // a drill message arrives
    wrong: (t) => tone(150, t, 0.22, { type: 'triangle', vol: 0.32, to: 110 }),                  // a wrong turn in the drill
    fixed: (t) => { bell(N(10), t, 0.5, 0.26); bell(N(15), t + 0.12, 0.85, 0.26); },              // the drill's outage resolved
    kite: (t) => { noise(t, 0.04, { type: 'highpass', f: 4000, vol: 0.26, attack: 0.001 }); tone(1400, t + 0.03, 0.7, { vol: 0.07, to: 500 }); }, // Sankranti
    tap: (t) => { tone(320, t, 0.09, { type: 'triangle', vol: 0.42, to: 200 }); noise(t, 0.03, { f: 1200, vol: 0.18, attack: 0.001 }); }, // the dahi handi
    crack: (t) => { noise(t, 0.35, { type: 'lowpass', f: 2500, to: 500, vol: 0.3, attack: 0.001 }); tone(220, t, 0.2, { type: 'triangle', vol: 0.32, to: 90 }); }, // ...broken
    diya: (t, i) => bell(N(PENTA[(i || 0) % PENTA.length]), t, 0.7, 0.2),                         // a Deepavali lamp, a note each
    splash: (t) => noise(t, 0.25, { type: 'lowpass', f: 900, to: 300, vol: 0.16, attack: 0.01 }), // Holi colour
  };

  function play(name, i) {
    const fn = SOUNDS[name];
    if (!on || !fn || gestureAt < 0 || !audio()) return;
    const go = () => { try { fn(ctx.currentTime + 0.01, i); } catch (e) { /* never break the page for a sound */ } };
    if (ctx.state === 'running') { go(); return; }
    // still paused: start only if the visitor just did something, and drop the sound if audio
    // isn't ready right away, so nothing old plays later
    const asked = performance.now();
    if (asked - gestureAt > 1000) return;
    ctx.resume().then(() => { if (performance.now() - asked < 300) go(); }).catch(() => {});
  }

  /* ---------- the switch ---------- */
  let btn = null;
  const ICON_ON = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const ICON_OFF = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/></svg>';
  function render() {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('.eggs-ic').innerHTML = on ? ICON_ON : ICON_OFF;
    btn.querySelector('.eggs-state').textContent = on ? 'on' : 'off';
  }
  function set(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* this visit only */ }
    render();
    if (on) { gestureAt = performance.now(); play('on'); } else if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
  }
  function mount() {
    const eggs = document.querySelector('[data-extras]');
    if (!eggs || eggs.querySelector('.eggs-sound')) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'eggs-sound';
    // the name stays "Sound" for screen readers, which hear on or off as pressed or not pressed
    btn.innerHTML = '<span class="eggs-ic"></span>Sound<span class="eggs-state" aria-hidden="true"></span>';
    btn.addEventListener('click', () => set(!on));
    eggs.append(btn);
    render();
  }
  if (!AC) return; // a browser without Web Audio gets no switch and no sounds

  // the terminal: "sound", "sound on", "sound off"
  function command(arg) {
    const a = String(arg || '').trim().toLowerCase();
    if (a === 'on' || a === 'off') set(a === 'on');
    else if (a) return ['Try {sound on} or {sound off}.'];
    return on
      ? ['Sound is on: small sounds for achievements, the snap, the churn and the games. Type {sound off} to stop them.']
      : ['Sound is off, as it is for every visitor at first. Type {sound on} to hear small sounds for achievements, the snap, the churn and the games.'];
  }

  window.siteSound = { play, set, command, isOn: () => on };
  mount();
})();
