/* Shared structure explorer. The normal page remains usable without it. */
(() => {
  'use strict';
  const annotations = window.xrayPageAnnotations || window.xrayAnnotations;
  if (!Array.isArray(annotations) || !HTMLDialogElement.prototype.showModal) return;

  const entries = annotations.map(item => ({ ...item, node: document.querySelector(item.target) }))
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
  const toolbar = make('div', 'xr-toolbar');
  let enabled = false, opener = null;
  toolbar.hidden = true;
  toolbar.append(control);
  const header = document.querySelector('header.top');
  if (header) header.after(toolbar); else document.body.prepend(toolbar);
  function measureHeader() {
    const sticky = header && getComputedStyle(header).position === 'sticky';
    const height = (sticky ? header.getBoundingClientRect().height : 0) + 'px';
    toolbar.style.setProperty('--xr-header', height);
    if (enabled) {
      const root = document.documentElement.style;
      root.setProperty('--xr-scroll-header', height);
      root.setProperty('--xr-sticky-top', (parseFloat(height) + toolbar.getBoundingClientRect().height + 8) + 'px');
    }
  }
  window.addEventListener('resize', measureHeader);
  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(measureHeader);
    if (header) sizes.observe(header);
    sizes.observe(toolbar);
  }
  // Quiet visits hide the corner controls. Keep a plain, in-page entry in the
  // existing footer so touch visitors can still open the explorer.
  let quietControl;
  try {
    const footer = document.querySelector('footer small');
    if (sessionStorage.getItem('quiet') === '1' && matchMedia('(hover: none) and (pointer: coarse)').matches && footer) {
      quietControl = make('button', 'xr-quiet', 'X-ray Mode');
      quietControl.type = 'button';
      quietControl.setAttribute('aria-pressed', 'false');
      footer.append(' · ', quietControl);
    }
  } catch (_) { /* storage unavailable */ }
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
  document.body.append(dialog);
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
    const preferred = below + box.height <= innerHeight - margin ? below
      : above >= margin ? above : below;
    const top = Math.max(margin, Math.min(preferred, innerHeight - box.height - margin));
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
  function hide() {
    const back = opener;
    opener = null;
    dialog.close();
    if (back?.isConnected) back.focus({ preventScroll: true });
  }
  close.addEventListener('click', hide);
  dialog.addEventListener('cancel', e => { e.preventDefault(); hide(); });
  dialog.addEventListener('click', e => { if (e.target === dialog) hide(); });
  details.addEventListener('toggle', position);
  if ('ResizeObserver' in window) new ResizeObserver(position).observe(dialog);
  window.addEventListener('resize', position);

  function setMode(on, remember = true) {
    if (enabled === on) return;
    enabled = on;
    quietControl?.setAttribute('aria-pressed', String(on));
    if (on) {
      toolbar.hidden = false;
      measureHeader();
      document.documentElement.classList.add('xr-active');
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
      if (remember) requestAnimationFrame(() => {
        if (enabled && !document.querySelector('dialog[open]')) control.focus({ preventScroll: true });
      });
    } else {
      if (dialog.open) hide();
      labels.splice(0).forEach(row => row.remove());
      entries.forEach(item => item.node.classList.remove('xr-region'));
      toolbar.hidden = true;
      document.documentElement.classList.remove('xr-active');
      document.documentElement.style.removeProperty('--xr-scroll-header');
      document.documentElement.style.removeProperty('--xr-sticky-top');
    }
    if (remember) {
      try { sessionStorage.setItem('xray-home', on ? '1' : '0'); } catch (_) { /* storage unavailable */ }
    }
  }
  control.addEventListener('click', () => {
    setMode(false);
    const fallback = quietControl || document.querySelector('.cmdk-hint') || document.querySelector('.term-btn');
    fallback?.focus({ preventScroll: true });
  });
  quietControl?.addEventListener('click', () => setMode(!enabled));
  window.siteXray = {
    toggle: () => setMode(!enabled),
    enable: () => setMode(true),
    get enabled() { return enabled; }
  };
  try { if (sessionStorage.getItem('xray-home') === '1') setMode(true, false); } catch (_) { /* storage unavailable */ }
})();
