/* Jump menu: press Cmd+K (Mac) or Ctrl+K to open a search box that jumps to any
   section, page, app or link on the site. Loaded with <script src="/cmdk.js" defer>
   on every page; it adds its own stylesheet (/cmdk.css), so nothing else is needed.
   To add or change an entry, edit ITEMS below. */
(() => {
  'use strict';

  const onHome = location.pathname === '/' || location.pathname === '/index.html';
  const sec = (id) => (onHome ? '#' : '/#') + id;

  // group, label, where it goes, extra words to match, and whether it opens a new tab
  const ITEMS = [
    ['Sections', 'Home', onHome ? '#top' : '/', 'top start'],
    ['Sections', 'Apps', sec('apps'), 'projects games'],
    ['Sections', 'Interactive Labs', sec('labs'), 'simulations playgrounds ptp ecosystem ratchet'],
    ['Sections', 'Work', sec('work'), 'goldman sachs job'],
    ['Sections', 'What I build with', sec('stack'), 'tech stack tools languages'],
    ['Sections', 'Lately on GitHub', sec('github'), 'activity commits recent work'],
    ['Sections', 'Contact', sec('contact'), 'say hello email reach message form'],
    ['Tools', 'Toggle X-ray Mode', 'xray:', 'technology architecture structure annotations'],
    ['Pages', 'Send me a message', '/contact/', 'contact email form write'],
    ['Pages', "How I built Texas Hold'em Poker", '/projects/texas-holdem-poker/', 'holdem write-up poker'],
    ['Pages', 'How I built Churn of Ages', '/projects/churn-of-ages/', 'write-up game'],
    ['Pages', 'How I built Cricket Predictor', '/projects/cricket-predictor/', 'cricket ipl t20 ml predictor write-up'],
    ['Pages', 'How I built Mind Palace', '/projects/mind-palace/', 'mind palace brain recall pgvector ollama write-up'],
    ['Pages', 'How I built my AI agents', '/projects/ai-agents/', 'write-up ollama local model swarm'],
    ['Pages', 'AI lab: my agents on four local models', '/ai-lab/', 'ai lab leaderboard eval benchmark models qwen ollama replay swarm runs'],
    ['Pages', 'Lab: PTP Clock Sync (IEEE 1588)', '/labs/ptp/', 'ptp clock sync cisco nexus precision time protocol simulation'],
    ['Pages', 'Lab: Neural Predator-Prey Ecosystem', '/labs/ecosystem/', 'predator prey nn neuroevolution ecosystem simulation'],
    ['Pages', 'Lab: Signal Double Ratchet Visualizer', '/labs/double-ratchet/', 'double ratchet signal e2ee web crypto encryption visualizer'],
    ['Pages', 'How this site was built with AI', '/built-with-ai/', 'claude code behind the scenes making of mockups directed'],
    ['Pages', 'Production Post-mortems', '/post-mortems/', 'incident reliability poker holdem churn timeline lessons'],
    ['Pages', 'My Engineering Principles', '/readme/', 'engineering readme code review testing post mortems architecture documentation ai'],
    ['Pages', 'Accessibility', '/accessibility/', 'a11y screen reader'],
    ['Pages', 'Status', '/status/', 'up down uptime health live'],
    ['Pages', 'Break production (drill)', '/status/#fire-drill', 'fire drill incident outage on call pretend game'],
    ['Pages', 'Open the terminal', 'terminal:', 'command line shell console cli commands'],
    ['Pages', 'Server map', '/server-map/', "how it's built server architecture docker containers caddy infrastructure diagram"],
    ['Apps', "Play Texas Hold'em Poker", 'https://poker.sanathupadhya.com', 'holdem cards app'],
    ['Apps', 'Play Churn of Ages', 'https://churn.sanathupadhya.com', 'game strategy app'],
    ['Apps', 'Open Cricket Predictor', 'https://cricket.sanathupadhya.com', 'cricket ipl t20 predictor ml app'],
    ['Apps', 'Explore Mind Palace', 'https://mind.sanathupadhya.com', 'mind palace brain recall graph app'],
    ['Pages', 'About me', '/about/', 'story photo bio who books games movies favorites shelf places travel map'],
    ['Pages', 'Guess the place', '/about/#guess', 'game play geography map travel drawings'],
    ['Pages', 'Experience', '/experience/', 'career timeline history jobs roles education degrees'],
    ['Pages', 'Resume', '/resume/', 'cv'],
    ['Pages', 'Just the highlights', '/highlights/', 'recruiter quick view summary short one page overview'],
    ['Files', 'Resume (PDF)', '/sanath-upadhya-resume.pdf', 'cv download', true],
    ['Links', 'LinkedIn', 'https://www.linkedin.com/in/sanath-upadhya', 'profile'],
    ['Links', 'GitHub', 'https://github.com/sanath-upadhya', 'code source repos'],
    ['Links', 'AI agents on GitHub', 'https://github.com/sanath-upadhya/ai-agents', 'agents repo'],
    ['Links', 'X', 'https://x.com/SanathUpadhya', 'twitter'],
  ].map(([group, label, href, words, newTab], i) => ({
    group, label, href, newTab: !!newTab, id: 'cmdk-o' + i,
    hay: (label + ' ' + group + ' ' + words).toLowerCase(),
  }));

  const isMac = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');
  const keyText = isMac ? '⌘K' : 'Ctrl K';

  let dialog, input, list, status, opener, matches = [], active = 0, built = false;

  function el(tag, attrs, text) {
    const n = document.createElement(tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text) n.textContent = text;
    return n;
  }

  function build() {
    built = true;
    dialog = el('dialog', { class: 'cmdk', 'aria-label': 'Jump to' });
    const box = el('div', { class: 'cmdk-box' });
    const label = el('label', { class: 'sr', for: 'cmdk-input' }, 'Jump to a section, page or link');
    input = el('input', {
      id: 'cmdk-input', type: 'text', role: 'combobox', autocomplete: 'off', spellcheck: 'false',
      'aria-expanded': 'true', 'aria-controls': 'cmdk-list', 'aria-autocomplete': 'list',
      placeholder: 'Accio anything…',
    });
    list = el('ul', { id: 'cmdk-list', role: 'listbox', 'aria-label': 'Places' });
    status = el('p', { class: 'cmdk-status', role: 'status' });
    const foot = el('p', { class: 'cmdk-foot', 'aria-hidden': 'true' },
      '↑ ↓ to move · Enter to open · Esc to close');
    box.append(label, input, status, list, foot);
    dialog.append(box);
    document.body.append(dialog);

    input.addEventListener('input', () => { active = 0; render(); });
    input.addEventListener('keydown', onKey);
    list.addEventListener('click', (e) => {
      const li = e.target.closest('[role="option"]');
      if (li) go(matches[+li.dataset.i]);
    });
    list.addEventListener('mousemove', (e) => {
      const li = e.target.closest('[role="option"]');
      if (li && +li.dataset.i !== active) { active = +li.dataset.i; mark(); }
    });
    // a click on the dim area around the box closes the menu
    dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('cmdk-on');
      if (opener && opener.isConnected) opener.focus();
    });
  }

  function search(q) {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    // on the home page, leave out sections that aren't showing (Lately on GitHub
    // stays hidden until its list loads)
    const items = ITEMS.filter((it) => !it.href.startsWith('#') || !document.querySelector(it.href)?.closest('[hidden]'));
    if (!words.length) return items;
    const hits = items.filter((it) => words.every((w) => it.hay.includes(w)));
    // labels that start with what was typed come first
    return hits.sort((a, b) =>
      (a.label.toLowerCase().startsWith(words[0]) ? 0 : 1) - (b.label.toLowerCase().startsWith(words[0]) ? 0 : 1));
  }

  function render() {
    matches = search(input.value);
    list.textContent = '';
    let group = '';
    const grouped = !input.value.trim();
    matches.forEach((it, i) => {
      if (grouped && it.group !== group) {
        group = it.group;
        list.append(el('li', { class: 'cmdk-group', role: 'presentation' }, group));
      }
      const li = el('li', { id: it.id, role: 'option', 'data-i': i, 'aria-selected': 'false' }, it.label);
      if (it.newTab) li.append(el('span', { class: 'sr' }, ' (opens in a new tab)'));
      if (/^https?:/.test(it.href)) li.append(el('span', { class: 'cmdk-ext', 'aria-hidden': 'true' }, '↗'));
      if (it.href === 'terminal:') li.append(el('kbd', { class: 'cmdk-key', 'aria-hidden': 'true' }, '`')); // its own key, from /terminal.js
      list.append(li);
    });
    status.textContent = matches.length ? (input.value.trim() ? matches.length + (matches.length === 1 ? ' result' : ' results') : '') : 'Nothing matches that. Just keep searching.';
    mark();
  }

  function mark() {
    list.querySelectorAll('[aria-selected="true"]').forEach((n) => n.setAttribute('aria-selected', 'false'));
    const it = matches[active];
    if (!it) { input.removeAttribute('aria-activedescendant'); return; }
    const li = document.getElementById(it.id);
    li.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', it.id);
    li.scrollIntoView({ block: 'nearest' });
  }

  function onKey(e) {
    const n = matches.length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); active = (active + 1) % n; mark(); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); active = (active - 1 + n) % n; mark(); }
    else if (e.key === 'Home' && n && e.ctrlKey) { e.preventDefault(); active = 0; mark(); }
    else if (e.key === 'End' && n && e.ctrlKey) { e.preventDefault(); active = n - 1; mark(); }
    else if (e.key === 'Enter' && matches[active]) { e.preventDefault(); go(matches[active], e.metaKey || e.ctrlKey); }
    else if (e.key === 'Tab') e.preventDefault(); // the search box is the only stop in the menu
  }

  function go(it, newTab) {
    if (!it) return;
    if (it.href === 'xray:') {
      opener = null;
      dialog.close();
      window.siteXray?.toggle();
      return;
    }
    if (it.href === 'terminal:') { // terminal mode, from /terminal.js
      const back = opener;
      opener = null; // focus returns to where the menu was opened from once the terminal closes
      dialog.close();
      if (window.openTerminal) window.openTerminal(back);
      return;
    }
    opener = null; // the page moves on, so focus goes with it rather than back to the hint
    dialog.close();
    if (it.newTab || newTab) { window.open(it.href, '_blank', 'noopener'); return; }
    if (it.href.startsWith('#')) {
      const target = document.querySelector(it.href);
      history.pushState(null, '', it.href);
      if (target) {
        target.scrollIntoView();
        // move keyboard focus to the section, so Tab carries on from there
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
      return;
    }
    location.href = it.href;
  }

  function open() {
    if (!built) build();
    if (dialog.open) { input.select(); return; }
    opener = document.activeElement;
    input.value = '';
    active = 0;
    render();
    document.documentElement.classList.add('cmdk-on');
    dialog.showModal();
    input.focus();
  }

  function close() { if (dialog && dialog.open) dialog.close(); }

  document.addEventListener('keydown', (e) => {
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      if (dialog && dialog.open) close(); else open();
    }
  });

  // Styles come from their own file. The hint button is added only once they've
  // loaded, and it's fixed to the corner, so nothing on the page moves.
  // In a quiet visit (started by /highlights/) the hint stays away; Cmd+K still works.
  let quiet = false;
  try { quiet = sessionStorage.getItem('quiet') === '1'; } catch (e) { /* ignore */ }
  const css = el('link', { rel: 'stylesheet', href: '/cmdk.css' });
  if (!quiet) css.addEventListener('load', () => {
    const hint = el('button', {
      type: 'button', class: 'cmdk-hint', 'aria-keyshortcuts': 'Meta+K Control+K',
      'aria-label': 'Jump to a section, page or link (' + (isMac ? 'Command K' : 'Control K') + ')',
    });
    hint.append(el('span', {}, 'Jump to'), el('kbd', {}, keyText));
    hint.addEventListener('click', open);
    document.body.append(hint);
  });
  document.head.append(css);
})();
