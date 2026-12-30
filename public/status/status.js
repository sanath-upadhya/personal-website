// Fills in the /status/ page with answers from the shared checker (/status/check.js).
(() => {
  const rows = [...document.querySelectorAll('.services li[data-check]')];
  const button = document.getElementById('again');
  const checked = document.getElementById('checked');
  const summary = document.getElementById('summary');
  const announce = document.getElementById('announce');
  const words = {checking: 'Checking…', up: 'Up', down: 'Down', off: 'Switched off', unknown: "Couldn't check"};
  let busy = false, timer = null;

  const show = (row, state) => {
    row.dataset.state = state;
    row.querySelector('.word').textContent = words[state];
  };

  const sentence = states => {
    const named = state => rows.filter((r, i) => states[i] === state).map(r => r.querySelector('a').textContent);
    const down = named('down');
    // Switched off on purpose with App controls: said plainly, and never as a problem.
    const off = named('off');
    const offLine = off.length ? ` ${off.join(' and ')} ${off.length > 1 ? 'are' : 'is'} switched off for now.` : '';
    const unknown = states.filter(s => s === 'unknown').length;
    if (down.length) return `${down.join(' and ')} ${down.length > 1 ? 'are' : 'is'} down.${offLine}`;
    if (off.length && off.length + unknown === rows.length) return offLine.trim();
    if (off.length) return `Everything else is up.${offLine}`;
    if (unknown === rows.length) return "Couldn't check just now. Your connection may be offline. What we've got here is a failure to communicate.";
    if (unknown) return `Everything that answered is up, and ${unknown} couldn't be checked.`;
    return 'Everything is up. Houston, we have no problems.';
  };

  const run = spoken => {
    if (busy) return;
    busy = true;
    button.setAttribute('aria-disabled', 'true');
    rows.forEach(r => { if (!r.dataset.state || r.dataset.state === 'unknown') show(r, 'checking'); });
    siteStatus.refresh();
    Promise.all(rows.map(r =>
      (r.dataset.check === 'self' ? siteStatus.self() : siteStatus.app(r.dataset.check))
        .then(s => { const state = s || 'unknown'; show(r, state); return state; })
    )).then(states => {
      const now = new Date();
      checked.dateTime = now.toISOString();
      checked.textContent = now.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit', second: '2-digit'});
      summary.textContent = sentence(states);
      // Only a check the visitor asked for is read out, so a screen reader isn't interrupted
      // every minute.
      if (spoken) announce.textContent = `${summary.textContent} Checked at ${checked.textContent}.`;
      busy = false;
      button.removeAttribute('aria-disabled');
    });
  };

  const schedule = () => {
    clearInterval(timer);
    timer = document.hidden ? null : setInterval(() => run(false), 60000);
  };

  button.hidden = false;
  button.addEventListener('click', () => run(true));
  // Check again on coming back to the tab, and only every minute while it's on screen.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) run(false); schedule(); });
  run(false);
  schedule();
})();
