/* Optional homepage structure explorer. The normal page remains usable without it. */
(() => {
  'use strict';
  if (!Array.isArray(window.xrayAnnotations) || !HTMLDialogElement.prototype.showModal) return;

  const entries = window.xrayAnnotations.map(item => ({ ...item, node: document.querySelector(item.target) }))
    .filter(item => item.node);
  if (!entries.length) return;

  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const control = make('button', 'xr-control', 'X-ray Mode · On');
  control.type = 'button';
  control.setAttribute('aria-label', 'Turn off X-ray Mode');
  const dialog = make('dialog', 'xr-dialog');
  dialog.setAttribute('aria-labelledby', 'xr-title');
  const title = make('h2', 'xr-title');
  title.id = 'xr-title';
  const tech = make('p', 'xr-tech');
  const purpose = make('p', 'xr-purpose');
  const details = make('details', 'xr-details');
  const summary = make('summary', '', 'How it works');
  const detail = make('p');
  const source = make('p', 'xr-source');
  const close = make('button', 'xr-close', 'Close');
  close.type = 'button';
  details.append(summary, detail);
  dialog.append(title, tech, purpose, details, source, close);
  document.body.append(control, dialog);
  let enabled = false, opener = null;
  const labels = [];

  function position() {
    if (!dialog.open || !opener) return;
    if (matchMedia('(max-width: 640px)').matches) {
      dialog.style.removeProperty('left');
      dialog.style.removeProperty('top');
      return;
    }
    const r = opener.getBoundingClientRect();
    const box = dialog.getBoundingClientRect();
    const gap = 12, margin = 12;
    const left = Math.max(margin, Math.min(r.left, innerWidth - box.width - margin));
    const below = r.bottom + gap;
    const above = r.top - box.height - gap;
    const top = below + box.height <= innerHeight - margin ? below
      : above >= margin ? above : Math.max(margin, Math.min(below, innerHeight - box.height - margin));
    dialog.style.left = left + 'px';
    dialog.style.top = top + 'px';
  }
  function show(item, button) {
    opener = button;
    title.textContent = item.label;
    tech.textContent = item.tech;
    purpose.textContent = item.purpose;
    detail.textContent = item.detail;
    source.textContent = 'Source · ' + item.source;
    details.open = false;
    dialog.showModal();
    position();
    close.focus({ preventScroll: true });
  }
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  details.addEventListener('toggle', position);
  window.addEventListener('resize', position);

  function setMode(on, remember = true) {
    if (enabled === on) return;
    enabled = on;
    if (on) {
      entries.forEach(item => {
        const row = make('div', 'xr-label-row');
        const button = make('button', 'xr-label', item.label + ' · ' + item.tech);
        button.type = 'button';
        button.setAttribute('aria-haspopup', 'dialog');
        button.addEventListener('click', () => show(item, button));
        row.append(button);
        if (item.node instanceof SVGElement) {
          item.node.before(row);
        } else {
          item.node.prepend(row);
        }
        item.node.classList.add('xr-region');
        labels.push(row);
      });
      control.hidden = false;
      if (remember) requestAnimationFrame(() => {
        if (enabled && !document.querySelector('dialog[open]')) control.focus({ preventScroll: true });
      });
    } else {
      if (dialog.open) dialog.close();
      labels.splice(0).forEach(row => row.remove());
      entries.forEach(item => item.node.classList.remove('xr-region'));
      control.hidden = true;
    }
    if (remember) {
      try { sessionStorage.setItem('xray-home', on ? '1' : '0'); } catch (_) { /* storage unavailable */ }
    }
  }
  control.hidden = true;
  control.addEventListener('click', () => {
    setMode(false);
    const fallback = document.querySelector('.cmdk-hint') || document.querySelector('.term-btn');
    fallback?.focus({ preventScroll: true });
  });
  window.siteXray = {
    toggle: () => setMode(!enabled),
    enable: () => setMode(true),
    get enabled() { return enabled; }
  };
  try { if (sessionStorage.getItem('xray-home') === '1') setMode(true, false); } catch (_) { /* storage unavailable */ }
})();
