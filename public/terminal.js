/* Terminal mode: press ` (or ~) anywhere, tap the >_ button in the corner (it shows the ` key, a tip on hover, and a dot until first use), pick "Open the
   terminal" in the Cmd+K menu or press Terminal in the footer, to open a small command line for
   getting around the site. Loaded with <script src="/terminal.js" defer> on every page; it adds
   its own stylesheet (/terminal.css). To add or change a command, edit COMMANDS. The hello in the
   browser's developer console is at the end of this file. */
(() => {
  'use strict';

  const PS = 'visitor@sanath:~$';
  const URLS = {
    poker: 'https://poker.sanathupadhya.com',
    churn: 'https://churn.sanathupadhya.com',
    github: 'https://github.com/sanath-upadhya',
    agents: 'https://github.com/sanath-upadhya/ai-agents',
    linkedin: 'https://www.linkedin.com/in/sanath-upadhya',
    x: 'https://x.com/SanathUpadhya',
  };

  // Output lines use two marks: [words](address) is a link, and {words} is a command you can tap.
  const COMMANDS = {
    xray: {
      about: 'toggle the technology explorer',
      run: (arg) => {
        if (!window.siteXray) return ['X-ray Mode is unavailable.'];
        if (arg === 'off' && !window.siteXray.enabled || arg === 'on' && window.siteXray.enabled) {
          return ['X-ray Mode is already ' + (window.siteXray.enabled ? 'on.' : 'off.')];
        }
        close();
        window.siteXray.toggle();
        return null;
      },
    },
    help: {
      about: 'what you can type here',
      run: () => [
        'Type a command and press Enter. Tap any underlined command to run it.',
        '',
        ...HELP.map(([c, d]) => ['{' + c + '}', d]),
      ],
    },
    challenge: {
      about: 'start a three-round site exploration challenge',
      run: (arg) => {
        if (arg === 'exit') return ['No challenge is active.'];
        if (challengeRound) return ['The challenge is already in progress. Continue this round, or type {challenge exit} to leave.'];
        challengeRound = 1;
        return [
          'Welcome to the three-round site challenge. Find the commands that explore this site.',
          ...challengePrompt(),
        ];
      },
    },
    hint: { about: 'reveal the current challenge answer', run: () => ['Start {challenge} to get a hint.'] },
    whoami: {
      about: 'who runs this place',
      run: () => [
        'Sanath Upadhya, software engineer in New York.',
        'I build backend systems that move data in real time: order booking at',
        'Goldman Sachs by day, poker tables and asura camps by night.',
        'Mostly Java and MongoDB, with Kafka, Spring Boot and TypeScript.',
      ],
    },
    projects: {
      about: "what I've built (or ls)",
      run: () => [
        ["[texas-holdem-poker/](/projects/texas-holdem-poker/)", 'Multiplayer poker with bots that learned by playing themselves. {play poker}'],
        ["[churn-of-ages/](/projects/churn-of-ages/)", 'A browser strategy game drawn from Indian mythology. {play churn}'],
        ['[ai-agents/](/projects/ai-agents/)', 'Ten agents I built, most running on local models. {agents}'],
      ],
    },
    play: {
      about: 'play poker or play churn',
      run: (arg) => {
        if (arg === 'poker' || arg === 'holdem') return go(URLS.poker, 'Shuffling up and dealing. Opening poker.sanathupadhya.com');
        if (arg === 'churn') return go(URLS.churn, 'Opening churn.sanathupadhya.com. Mind the poison.');
        return ['Play what? Try {play poker} or {play churn}.'];
      },
    },
    labs: {
      about: 'interactive browser labs (labs ptp | ecosystem | ratchet)',
      run: (arg) => {
        if (arg === 'ptp') return go('/labs/ptp/', 'Opening the PTP Clock-Sync lab.');
        if (arg === 'ecosystem' || arg === 'prey' || arg === 'predator') return go('/labs/ecosystem/', 'Opening the Predator-Prey NN ecosystem.');
        if (arg === 'ratchet' || arg === 'double-ratchet' || arg === 'signal') return go('/labs/double-ratchet/', 'Opening the Signal Double Ratchet visualizer.');
        return [
          ['[PTP Clock Sync](/labs/ptp/)', 'IEEE 1588 clock synchronization simulator. {labs ptp}'],
          ['[Predator-Prey NN](/labs/ecosystem/)', 'Live neuroevolution ecosystem sandbox. {labs ecosystem}'],
          ['[Double Ratchet](/labs/double-ratchet/)', 'Signal E2EE visualizer on Web Crypto. {labs ratchet}'],
        ];
      },
    },
    agents: { about: 'my AI agents on GitHub', run: () => go(URLS.agents, 'Opening the ai-agents repo on GitHub') },
    ailab: { about: 'my agents on four local models: leaderboard and replays', run: () => go('/ai-lab/', 'Opening the AI lab.') },
    resume: {
      about: 'my resume (resume --pdf for the file)',
      run: (arg) => arg === '--pdf'
        ? go('/sanath-upadhya-resume.pdf', 'Opening the PDF')
        : go('/resume/', 'Opening the resume. It lists a very particular set of skills.'),
    },
    stack: {
      about: 'what I build with',
      run: () => [
        ['Backend', 'Java, Spring Boot, Python, MongoDB, PostgreSQL, Kafka, Valkey, WebSockets'],
        ['Front end', 'TypeScript, React, Vite, Tailwind CSS, Phaser 3'],
        ['Infra', 'Docker, Linux, Caddy, GitHub Actions, AWS, Google Cloud, Grafana'],
        ['AI and ML', 'Claude, Codex, Ollama, PyTorch, ONNX Runtime'],
      ],
    },
    map: { about: 'how the server fits together', run: () => go('/server-map/', 'Opening the server map. One server to run them all.') },
    making: { about: 'how this site was built with AI', run: () => go('/built-with-ai/', 'Going behind the scenes. Are you watching closely?') },
    readme: { about: 'how I work: reviews, testing, post-mortems', run: () => go('/readme/', 'Opening my Engineering README.') },
    status: { about: 'are the apps up?', run: status },
    github: { about: 'my code', run: () => go(URLS.github, 'Opening github.com/sanath-upadhya') },
    linkedin: { about: 'my LinkedIn', run: () => go(URLS.linkedin, 'Opening LinkedIn') },
    x: { about: 'my X profile', run: () => go(URLS.x, 'Opening x.com/SanathUpadhya') },
    contact: { about: 'send me a message', run: contact },
    today: {
      about: "what's on the site today",
      run: () => (window.siteCalendar ? window.siteCalendar.todayLines() : ['The calendar is still loading. Try again in a moment.']),
    },
    calendar: {
      about: "this year's festival and fun days",
      run: () => (window.siteCalendar ? window.siteCalendar.yearLines() : ['The calendar is still loading. Try again in a moment.']),
    },
    clear: { about: 'wipe the screen', run: () => { out.textContent = ''; return null; } },
    // the footer's sound switch (/extras/sound.js); help doesn't list it
    sound: { about: 'turn small sounds on or off', run: (arg) => (window.siteSound ? window.siteSound.command(arg) : ['Sound is still loading. Try again in a moment.']) },
    exit: { about: 'close this (or press Esc)', run: () => { setTimeout(close, 700); return ["I'll be back."]; } },
  };
  const ALIASES = { ls: 'projects', '?': 'help', man: 'help', quit: 'exit', cv: 'resume', about: 'whoami' };
  const HELP = ['whoami', 'projects', 'play poker', 'play churn', 'agents', 'ailab', 'resume', 'stack', 'map', 'making', 'readme', 'status', 'today', ...(COMMANDS.xray ? ['xray'] : []), 'challenge', 'hint', 'contact', 'github', 'linkedin', 'x', 'clear', 'exit']
    .map((c) => [c, c === 'play poker' ? "open Texas Hold'em Poker" : c === 'play churn' ? 'open Churn of Ages' : COMMANDS[c].about]);
  const CHIPS = ['help', 'challenge', 'projects', 'play poker', 'resume', 'contact', 'exit'];

  // A few extras that help doesn't list.
  function extra(cmd, arg, raw) {
    // replies that today's calendar moment adds (/calendar/effects.js)
    const cal = window.siteCalendar && window.siteCalendar.command(cmd, arg, raw);
    if (cal) return cal;
    if (cmd === 'vasuki') {
      // the secret in the comment at the top of every page's source (view source to see it)
      if (window.siteExtras) window.siteExtras.earn('source');
      return [
        'Hsss. Vasuki uncoils from the page source and says hello.',
        'Only people who read the source know that word. Want to see him at work? {play churn}',
      ];
    }
    if (cmd === 'sudo' && /^break\s+prod/.test(arg)) {
      // the pretend outage on the status page; nothing real breaks
      const btn = document.getElementById('drill-open');
      if (btn) { setTimeout(() => { close(); btn.click(); }, 450); return ['Breaking production. Only pretend…']; }
      return go('/status/#fire-drill', 'Breaking production. Only pretend: opening the fire drill');
    }
    if (cmd === 'sudo') return ["sudo: these aren't the permissions you're looking for."];
    if (cmd === 'rm') return ['You shall not pass. This site stays in one piece.'];
    if (cmd === 'cd') return ["There's no place like ~"];
    if (cmd === 'matrix' || cmd === 'hack') return ["There is no spoon. There's no root shell either, but I like the spirit."];
    if (cmd === 'hello' || cmd === 'hi' || cmd === 'hey') return ['Hello there. Type {help} to look around.'];
    return ['command not found: ' + raw.split(/\s+/)[0] + '. Type {help} to see what works here.'];
  }

  let dialog, out, input, opener, built = false, history = [], back = 0, challengeRound = 0;

  const CHALLENGE = [
    { answer: 'help', clue: 'Find the command that lists the commands available here.' },
    { answer: 'projects', clue: "Find the command that lists Sanath's projects." },
    { answer: 'xray', clue: "Find the command that opens this site's technology explorer." },
  ];

  function challengePrompt() {
    const round = CHALLENGE[challengeRound - 1];
    return ['Round ' + challengeRound + ' of 3', round.clue, 'Type {hint} if you need a nudge. Type {challenge exit} to leave.'];
  }

  function challengeAnswer(raw) {
    const answer = raw.trim().toLowerCase().split(/\s+/).join(' ');
    if (answer === 'challenge exit') {
      challengeRound = 0;
      return ['Challenge ended. The terminal is back to normal.'];
    }
    if (answer === 'challenge') return ['The challenge is already in progress. Continue this round, or type {challenge exit} to leave.'];
    if (answer === 'hint') return ['The command is {' + CHALLENGE[challengeRound - 1].answer + '}.'];
    if (answer === CHALLENGE[challengeRound - 1].answer) {
      challengeRound++;
      if (challengeRound > CHALLENGE.length) {
        challengeRound = 0;
        return ['You found all three commands. Challenge complete. The terminal is back to normal.'];
      }
      return ['That is right.'].concat(challengePrompt());
    }
    return ["Not quite. Try another command, or type {hint} for a nudge."];
  }

  function el(tag, attrs, text) {
    const n = document.createElement(tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  // Turns '[a](b)' and '{cmd}' marks into links and buttons; everything else stays plain text.
  function rich(text) {
    const frag = document.createDocumentFragment();
    const re = /\[([^\]]+)\]\(([^)]+)\)|\{([^}]+)\}/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      frag.append(text.slice(last, m.index));
      if (m[1]) {
        frag.append(el('a', { href: m[2] }, m[1]));
      } else {
        // keep the command in its own const: m is reused by the loop and is null by the time
        // anyone taps, so reading m[3] inside the listener threw and nothing ran
        const cmd = m[3];
        const b = el('button', { type: 'button', class: 'term-run' }, cmd);
        b.addEventListener('click', () => run(cmd));
        frag.append(b);
      }
      last = re.lastIndex;
    }
    frag.append(text.slice(last));
    return frag;
  }

  function say(lines, kind) {
    if (!lines) return;
    const block = el('div', { class: 'term-block' + (kind ? ' term-' + kind : '') });
    // two-column replies line up on the widest name; long names stack on phones
    const keys = lines.filter(Array.isArray).map((l) => l[0].replace(/\[([^\]]+)\]\([^)]+\)|\{([^}]+)\}/g, '$1$2').length);
    if (keys.length) {
      const w = Math.max(...keys);
      block.style.setProperty('--k', w + 'ch');
      if (w > 12) block.classList.add('term-wide');
    }
    for (const line of lines) {
      if (Array.isArray(line)) {
        const row = el('p', { class: 'term-row' });
        const k = el('span', { class: 'term-k' });
        k.append(rich(line[0]));
        const v = el('span');
        v.append(rich(line[1]));
        row.append(k, v);
        block.append(row);
      } else {
        const p = el('p');
        p.append(line ? rich(line) : '\u00a0');
        block.append(p);
      }
    }
    out.append(block);
    out.scrollTop = out.scrollHeight;
  }

  function go(href, line) {
    setTimeout(() => { location.href = href; }, 450);
    return [line + '…'];
  }

  function contact() {
    const button = document.getElementById('contact-open');
    if (button) { close(); button.click(); return null; }
    return go('/contact/', 'Opening the message page. I reply by email.');
  }

  function status() {
    const line = el('div', { class: 'term-block' });
    const p = el('p', {}, 'Checking…');
    line.append(p);
    out.append(line);
    const check = (name) => (window.siteStatus ? window.siteStatus.app('/status/' + name) : Promise.resolve(null));
    const ready = window.siteStatus ? Promise.resolve() : new Promise((done) => {
      const s = el('script', { src: '/status/check.js' });
      s.onload = s.onerror = done;
      document.head.append(s);
    });
    ready.then(() => Promise.all([check('poker'), check('churn'), check('cricket'), check('mind')])).then(([a, b, c, d]) => {
      const word = (s) => (s === 'up' ? '● up' : s === 'down' ? '● down' : s === 'off' ? '○ switched off' : "couldn't check");
      line.textContent = '';
      line.style.setProperty('--k', '20ch');
      for (const [n, s] of [["Texas Hold'em Poker", a], ['Churn of Ages', b], ['Cricket Predictor', c], ['Mind Palace', d]]) {
        const row = el('p', { class: 'term-row' });
        row.append(el('span', { class: 'term-k' }, n), el('span', { class: 'term-' + (s || 'unknown') }, word(s)));
        line.append(row);
      }
      line.append(rich('All the details are on the [status page](/status/).'));
      out.scrollTop = out.scrollHeight;
    });
    return null;
  }

  function run(raw) {
    raw = raw.trim();
    const echo = el('p', { class: 'term-cmd' });
    echo.append(el('span', { class: 'term-ps', 'aria-hidden': 'true' }, PS + ' '), raw);
    out.append(echo);
    if (raw) { history.push(raw); back = history.length; }
    input.value = '';
    if (!raw) { out.scrollTop = out.scrollHeight; return; }
    const [word, ...rest] = raw.split(/\s+/);
    const cmd = ALIASES[word.toLowerCase()] || word.toLowerCase();
    const arg = rest.join(' ').toLowerCase();
    if (challengeRound) {
      say(challengeAnswer(raw));
      return;
    }
    const c = COMMANDS[cmd];
    say(c ? c.run(arg) : extra(cmd, arg, raw), c ? '' : 'err');
  }

  function complete() {
    const v = input.value.toLowerCase();
    if (!v || v.includes(' ')) {
      if (v === 'play ') input.value = 'play poker';
      return;
    }
    const hits = Object.keys(COMMANDS).filter((k) => k.startsWith(v));
    if (hits.length === 1) input.value = hits[0] + (hits[0] === 'play' ? ' ' : '');
    else if (hits.length > 1) say([hits.join('   ')], 'note');
  }

  function build() {
    built = true;
    dialog = el('dialog', { class: 'term', 'aria-labelledby': 'term-title' });
    const bar = el('div', { class: 'term-bar' });
    const dots = el('span', { class: 'term-dots', 'aria-hidden': 'true' });
    dots.append(el('i'), el('i'), el('i'));
    const title = el('h2', { id: 'term-title' }, 'Terminal');
    title.append(el('span', { class: 'term-host' }, ' sanathupadhya.com'));
    const x = el('button', { type: 'button', class: 'term-x', 'aria-label': 'Close the terminal' });
    x.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    x.addEventListener('click', close);
    bar.append(dots, title, x);

    out = el('div', { class: 'term-out', role: 'log', 'aria-live': 'polite', 'aria-label': 'Terminal output', tabindex: '0' });

    const chips = el('div', { class: 'term-chips', role: 'group', 'aria-label': 'Quick commands' });
    for (const c of CHIPS) {
      const b = el('button', { type: 'button' }, c);
      b.addEventListener('click', () => { run(c); });
      chips.append(b);
    }

    const form = el('form', { class: 'term-line' });
    const label = el('label', { for: 'term-in', class: 'term-ps' });
    label.append(el('span', { 'aria-hidden': 'true' }, PS), el('span', { class: 'sr' }, 'Command'));
    input = el('input', {
      id: 'term-in', type: 'text', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off',
      spellcheck: 'false', enterkeyhint: 'go', 'aria-describedby': 'term-tip',
    });
    const enter = el('button', { type: 'submit', class: 'term-go', 'aria-label': 'Run' });
    enter.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 5v7a3 3 0 0 1-3 3H5"/><path d="M9 11l-4 4 4 4"/></svg>';
    const tip = el('p', { id: 'term-tip', class: 'sr' }, 'Type help to see the commands. Up and down arrows bring back earlier commands. Escape closes.');
    form.append(label, input, enter, tip);
    form.addEventListener('submit', (e) => { e.preventDefault(); run(input.value); input.focus(); });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && history.length) { e.preventDefault(); back = Math.max(0, back - 1); input.value = history[back]; }
      else if (e.key === 'ArrowDown' && history.length) { e.preventDefault(); back = Math.min(history.length, back + 1); input.value = history[back] || ''; }
      else if (e.key === 'Tab' && !e.shiftKey && input.value) { e.preventDefault(); complete(); }
      else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.textContent = ''; }
    });

    dialog.append(bar, out, chips, form);
    document.body.append(dialog);
    dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('term-on');
      if (opener && opener.isConnected) opener.focus();
    });

    say([
      'Sanath Upadhya, software engineer in New York.',
      'Type {help} to see what you can do here, or tap a command below.',
    ]);
  }

  // On phones the keyboard shrinks the visible area, so the terminal follows it.
  function fit() {
    const vv = window.visualViewport;
    if (vv && dialog) dialog.style.setProperty('--vvh', vv.height + 'px');
  }

  function open(from) {
    if (!built) build();
    seen();
    if (dialog.open) { input.focus(); return; }
    opener = from instanceof Element ? from : document.activeElement;
    document.documentElement.classList.add('term-on');
    dialog.showModal();
    fit();
    input.focus();
  }

  function close() { if (dialog && dialog.open) dialog.close(); }

  window.visualViewport?.addEventListener('resize', fit);

  // In a quiet visit (started by /highlights/) there's no corner button or footer link; the ` key
  // (which the source note tells readers about) and the jump menu's "Open the terminal" still work.
  let quiet = false;
  try { quiet = sessionStorage.getItem('quiet') === '1'; } catch (e) { /* ignore */ }
  const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  document.addEventListener('keydown', (e) => {
    if ((e.key === '`' || e.key === '~') && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target)) {
      if (document.querySelector('dialog[open]:not(.term)')) return; // the jump menu or message box is open
      e.preventDefault();
      open();
    }
  });
  window.openTerminal = open; // for the jump menu's "Open the terminal" entry

  const css = el('link', { rel: 'stylesheet', href: '/terminal.css' });
  // The corner button: >_ and, where there's a keyboard, the ` key it answers to. Hovering or
  // focusing it shows a small tip, and a quiet pink dot sits on it until the terminal has been
  // opened once in this browser (localStorage key "term-seen"; nothing is sent anywhere). The
  // tip and the key are aria-hidden: the button's name and aria-keyshortcuts already say both.
  let btn;
  function seen() {
    try { localStorage.setItem('term-seen', '1'); } catch (e) { /* fine */ }
    btn?.classList.remove('term-new');
  }
  const addButton = () => {
    btn = el('button', { type: 'button', class: 'term-btn', 'aria-label': 'Open the terminal', 'aria-keyshortcuts': '`' });
    btn.append(el('span', { class: 'term-glyph', 'aria-hidden': 'true' }, '>_'), el('kbd', { class: 'term-key', 'aria-hidden': 'true' }, '`'));
    const tip = el('span', { class: 'term-tip', 'aria-hidden': 'true' }, 'Open the terminal ');
    tip.append(el('span', {}, '(try '), el('code', {}, 'help'), el('span', {}, ')'));
    btn.append(tip, el('span', { class: 'term-dot', 'aria-hidden': 'true' }));
    let isSeen = false;
    try { isSeen = localStorage.getItem('term-seen') === '1'; } catch (e) { /* fine */ }
    if (!isSeen) btn.classList.add('term-new');
    btn.addEventListener('click', open);
    // Escape hides the tip until the pointer or focus leaves (WCAG 1.4.13)
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn.matches(':hover, :focus-visible')) btn.classList.add('term-tip-off'); });
    const back = () => btn.classList.remove('term-tip-off');
    btn.addEventListener('mouseleave', back);
    btn.addEventListener('blur', back);
    document.body.append(btn);
  };
  if (!quiet) css.addEventListener('load', () => {
    addButton();
    // the footer's Terminal link stays hidden until there's a terminal to open
    document.querySelectorAll('[data-terminal]').forEach((n) => {
      n.hidden = false;
      n.querySelector('button')?.addEventListener('click', open);
    });
  });
  document.head.append(css);
})();


// A short hello for anyone who opens the browser's developer tools. The badge carries its own
// background, so it reads the same in light and dark developer tools.
(() => {
  const badge = 'background:#0a2540;color:#ff5c8a;font:700 20px/1 ui-monospace,Menlo,Consolas,monospace;padding:10px 12px;border-radius:8px 0 0 8px';
  const head = 'background:#0a2540;color:#ffffff;font:600 15px/1 system-ui,sans-serif;padding:12px 14px 13px 4px;border-radius:0 8px 8px 0';
  const body = 'font:14px/1.6 system-ui,sans-serif';
  const key = 'font:600 14px/1.6 system-ui,sans-serif';
  const dim = 'font:12px/1.6 system-ui,sans-serif;color:#8a97a6';
  console.log('%c<S/>%cHi, you found the console.', badge, head);
  console.log("%cI'm Sanath, a backend engineer in New York. If you open developer tools on a personal site, we'd probably get along.", body);
  console.log('%cCode     %chttps://github.com/sanath-upadhya', key, body);
  console.log('%cSay hi   %chttps://sanathupadhya.com/contact/  (or press ` and type contact)', key, body);
  console.log('%cNo trackers, no framework, no build step. View source is the whole story.', dim);
})();
