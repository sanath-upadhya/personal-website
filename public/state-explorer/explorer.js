// Progressive enhancement for the fixed examples in data.js.
(() => {
  const ns = 'http://www.w3.org/2000/svg';
  const element = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  };
  const svgElement = (tag, attrs) => {
    const el = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  };
  const button = (text, className, click) => {
    const el = element('button', className, text);
    el.type = 'button';
    el.addEventListener('click', click);
    return el;
  };
  // A disclosure of ordinary buttons keeps the popup styled and keyboard accessible.
  let pickerId = 0;
  const closePicker = root => {
    root.classList.remove('se-open');
    root.querySelector('.se-picker-trigger').setAttribute('aria-expanded', 'false');
    root.querySelector('.se-picker-options').hidden = true;
  };
  document.addEventListener('pointerdown', event => {
    for (const root of document.querySelectorAll('.se-picker.se-open')) {
      if (!root.contains(event.target)) closePicker(root);
    }
  });
  function makePicker(label, options, value, change) {
    const root = element('div', 'se-picker');
    const id = 'se-options-' + ++pickerId;
    const trigger = button('', 'se-picker-trigger', () => {
      if (trigger.getAttribute('aria-expanded') === 'true') return closePicker(root);
      root.classList.add('se-open');
      trigger.setAttribute('aria-expanded', 'true');
      list.hidden = false;
      list.querySelector('[aria-pressed="true"]')?.focus();
    });
    trigger.setAttribute('aria-label', label + ': ' + options.find(([key]) => String(key) === String(value))[1]);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', id);
    trigger.append(element('span', '', options.find(([key]) => String(key) === String(value))[1]),
      element('span', 'se-picker-chevron', '⌄'));
    trigger.lastChild.setAttribute('aria-hidden', 'true');
    const list = element('div', 'se-picker-options');
    list.id = id;
    list.hidden = true;
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', label);
    for (const [key, text] of options) {
      const option = button(text, 'se-picker-option', () => {
        closePicker(root);
        change(String(key));
      });
      option.dataset.value = key;
      option.setAttribute('aria-pressed', String(String(key) === String(value)));
      list.append(option);
    }
    root.append(trigger, list);
    root.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !list.hidden) {
        event.preventDefault();
        closePicker(root);
        trigger.focus();
      }
    });
    root.addEventListener('focusout', event => {
      if (!root.contains(event.relatedTarget)) closePicker(root);
    });
    return root;
  }
  for (const host of document.querySelectorAll('[data-state-explorer]')) {
    const example = window.stateExplorerExamples?.[host.dataset.stateExplorer];
    if (!example) continue;
    const views = example.views;
    const tabs = element('div', 'se-views');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Diagram');
    const layout = element('div', 'se-layout');
    const graph = element('div', 'se-graph');
    const graphTitle = element('p', 'se-label');
    const canvas = element('div', 'se-canvas');
    canvas.setAttribute('role', 'group');
    canvas.setAttribute('aria-label', 'State map');
    const legend = element('div', 'se-legend');
    const side = element('div', 'se-side');
    const panel = element('div', 'se-detail');
    const status = element('div', 'sr');
    status.setAttribute('role', 'status');
    const guide = element('div', 'se-guide');
    const guideLabel = element('p', 'se-label', 'Follow a path');
    const pickerSlot = element('div', 'se-path-picker');
    let pathChoice = 0;
    const controls = element('div', 'se-controls');
    const count = element('span', 'se-count');
    const last = element('p', 'se-count');
    const previous = button('Previous', 'se-control', () => {
      if (step > 0) step--;
      selected = current.paths[pathIndex()][1][step];
      render();
    });
    const next = button('Next', 'se-control', () => {
      const path = current.paths[pathIndex()][1];
      step = step < 0 ? 0 : Math.min(step + 1, path.length - 1);
      selected = path[step];
      render();
    });
    controls.append(previous, count, next);
    guide.append(guideLabel, pickerSlot, controls, last);
    side.append(panel, guide);
    graph.append(graphTitle, canvas, legend);
    layout.append(graph, side);
    host.replaceChildren(tabs, layout, status);

    let current, view, selected, step = 0, context = 'facing', action = '';
    let lastWidth = 0;
    const tabButtons = new Map();
    const pathIndex = () => pathChoice;
    const stateMap = () => new Map(current.states.map(s => [s.id, s]));
    const focusNode = id => canvas.querySelector('[data-state="' + id + '"]')?.focus({ preventScroll: true });

    function draw() {
      const width = canvas.clientWidth;
      if (!current || width < 1) return;
      lastWidth = width;
      const ids = current.states.map(s => s.id);
      const w = width, bw = Math.min(112, w * (current.layout === 'treasure' ? .36 : .42));
      const half = bw / 2, h = 44;
      let pos = {}, height;
      if (current.layout === 'treasure') {
        height = 464;
        pos = { unrisen: [w * .5, 28], altar: [w * .25, 125], rival: [w * .75, 230],
          player: [w * .25, 330], kept: [w * .25, 430] };
      } else if (current.layout === 'rope') {
        height = 184;
        pos = { idle: [w * .25, 92], pulling: [w * .75, 92] };
      } else {
        height = ids.length * 72 + 4;
        ids.forEach((id, i) => { pos[id] = [w * (current.layout === 'poker' ? .4 : .36), 28 + i * 72]; });
      }
      canvas.style.height = height + 'px';
      const scene = svgElement('svg', { viewBox: '0 0 ' + w + ' ' + height, 'aria-hidden': 'true' });
      const defs = svgElement('defs', {});
      const kinds = ['normal', 'branch', 'run', 'muted'];
      for (const kind of kinds) {
        const marker = svgElement('marker', { id: 'se-arrow-' + kind, viewBox: '0 0 10 10',
          refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, markerUnits: 'userSpaceOnUse', orient: 'auto' });
        marker.append(svgElement('path', { d: 'M1 1 L9 5 L1 9 Z', fill: 'var(--se-' + kind + ')' }));
        defs.append(marker);
      }
      scene.append(defs);
      function route(e) {
        const [x, y] = pos[e.from], [u, v] = pos[e.to];
        if (current.layout === 'poker' && e.kind === 'branch')
          return 'M' + (x + half) + ' ' + y + ' H' + (w - 6) + ' V' + v + ' H' + (u + half);
        if (current.layout === 'poker' && e.kind === 'run')
          return 'M' + (x - half) + ' ' + y + ' H6 V' + v + ' H' + (u - half);
        if (current.layout === 'rope') {
          if (e.label === 'Start shift') return 'M' + x + ' ' + (y - h / 2) + ' V43 H' + u + ' V' + (v - h / 2);
          const lane = e.label === 'Recall workers' ? 139 : 159;
          return 'M' + x + ' ' + (y + h / 2) + ' V' + lane + ' H' + u + ' V' + (v + h / 2);
        }
        if (current.layout === 'treasure') {
          if (e.from === 'unrisen' && e.to === 'rival') return 'M' + (x + half) + ' ' + y + ' H' + (w - 5) + ' V' + v + ' H' + (u + half);
          if (e.from === 'altar' && e.to === 'rival') return 'M' + (x + half) + ' ' + y + ' H' + u + ' V' + (v - h / 2);
          if (e.from === 'altar' && e.to === 'player') return 'M' + (x - half) + ' ' + y + ' H5 V' + v + ' H' + (u - half);
          if (e.from === 'rival' && e.to === 'player') return 'M' + x + ' ' + (y + h / 2) + ' V285 H' + u + ' V' + (v - h / 2);
          if (e.from === 'player' && e.to === 'rival') return 'M' + (x + half) + ' ' + y + ' H' + (w - 5) + ' V' + v + ' H' + (u + half);
        }
        if (e.from === e.to) return 'M' + (x - half) + ' ' + (y + 10) + ' C' + (x - half - 22) + ' ' + (y + 20) + ' ' + (x - half - 22) + ' ' + (y - 20) + ' ' + (x - half) + ' ' + (y - 10);
        if (current.layout === 'linear' && (v < y || ids.indexOf(e.to) > ids.indexOf(e.from) + 1)) {
          const lane = v < y ? 6 : w - 6;
          const offset = v < y ? -half : half;
          return 'M' + (x + offset) + ' ' + y + ' H' + lane + ' V' + v + ' H' + (u + offset);
        }
        return 'M' + x + ' ' + (y + h / 2) + ' L' + u + ' ' + (v - h / 2);
      }
      const ordered = [...current.edges].sort((a, b) => Number(a.from === selected) - Number(b.from === selected));
      for (const e of ordered) {
        const kind = e.from === selected ? e.kind : 'muted';
        scene.append(svgElement('path', { d: route(e), fill: 'none', stroke: 'var(--se-' + kind + ')',
          'stroke-width': e.from === selected ? 2.7 : 1.5, 'stroke-linejoin': 'round',
          'stroke-dasharray': e.kind === 'normal' ? 'none' : '5 4', 'marker-end': 'url(#se-arrow-' + kind + ')' }));
      }
      if (current.layout === 'poker' || current.layout === 'linear') {
        for (const e of current.edges) {
          const [x, y] = pos[e.from], [, v] = pos[e.to];
          if (e.kind !== 'normal' || ids.indexOf(e.to) !== ids.indexOf(e.from) + 1 ||
              w - x - 20 < e.label.length * 6) continue;
          const label = svgElement('text', { x: x + 9, y: (y + v) / 2 + 4, class: 'se-edge-label' });
          label.textContent = e.label;
          scene.append(label);
        }
      }
      if (current.layout === 'poker' && ['pre', 'flop', 'turn', 'river'].includes(selected)) {
        const [x, y] = pos[selected], l = x - half;
        scene.append(svgElement('path', { d: 'M' + l + ' ' + (y + 10) + ' C' + (l - 22) + ' ' + (y + 20) + ' ' + (l - 22) + ' ' + (y - 20) + ' ' + l + ' ' + (y - 10),
          fill: 'none', stroke: 'var(--se-normal)', 'stroke-width': 2, 'marker-end': 'url(#se-arrow-normal)' }));
      }
      const focused = canvas.contains(document.activeElement) ? document.activeElement.dataset.state : null;
      canvas.replaceChildren(scene);
      const outgoing = new Set(current.edges.filter(e => e.from === selected).map(e => e.to));
      for (const s of current.states) {
        const [x, y] = pos[s.id];
        const node = button(s.label, 'se-node' + (outgoing.has(s.id) ? ' se-next' : ''), () => select(s.id, true));
        node.dataset.state = s.id;
        node.style.left = x + 'px';
        node.style.top = y + 'px';
        node.style.width = bw + 'px';
        node.setAttribute('aria-pressed', String(s.id === selected));
        canvas.append(node);
      }
      if (focused) focusNode(focused);
    }

    function select(id, focus = false) {
      selected = id;
      step = -1;
      action = '';
      render();
      if (focus) focusNode(id);
    }
    function actionPanel() {
      const box = element('div', 'se-actions');
      box.append(element('p', 'se-label', 'Betting actions'));
      const label = element('p', 'se-action-label', 'Example decision');
      const contexts = Object.entries(example.betting).filter(([, c]) => !c.postFlop || selected !== 'pre');
      if (!contexts.some(([key]) => key === context)) context = 'facing';
      const choices = makePicker('Example decision', contexts.map(([key, c]) => [key, c.label]), context, key => {
        context = key;
        action = '';
        render();
        panel.querySelector('.se-picker-trigger').focus();
      });
      box.append(label, choices);
      const row = element('div', 'se-controls');
      for (const name of example.betting[context].actions) {
        const choice = button(name, 'se-action', () => {
          action = name;
          render();
          panel.querySelector('[data-action="' + name + '"]').focus();
        });
        choice.dataset.action = name;
        choice.setAttribute('aria-pressed', String(action === name));
        row.append(choice);
      }
      box.append(row);
      const result = element('p', 'se-action-result', action ? example.outcomes[action] :
        'These are sample legal choices. The engine determines when the next actor or street follows.');
      if (action) result.setAttribute('role', 'status');
      box.append(result);
      return box;
    }
    function render() {
      const states = stateMap(), s = states.get(selected);
      draw();
      panel.replaceChildren(element('p', 'se-label', 'Selected state'), element('h3', '', s.label),
        element('p', 'se-description', s.description));
      const outgoing = current.edges.filter(e => e.from === selected);
      panel.append(element('p', 'se-label', outgoing.length ? 'Outgoing transitions' : 'End of example'));
      for (const e of outgoing) {
        const go = button('→ ' + states.get(e.to).label, 'se-go', () => select(e.to, true));
        go.append(element('small', '', e.label + ' · ' + e.condition));
        panel.append(go);
      }
      if (view === 'hand' && ['pre', 'flop', 'turn', 'river'].includes(selected)) panel.append(actionPanel());
      status.textContent = s.label + '. ' + s.description;
      const path = current.paths[pathIndex()][1];
      const onPath = step >= 0 && path[step] === selected;
      count.textContent = onPath ? (step + 1) + ' / ' + path.length : 'Custom selection';
      previous.disabled = !onPath || step === 0;
      next.disabled = onPath && step === path.length - 1;
      next.textContent = onPath ? 'Next' : 'Start path';
      let edge;
      if (onPath && step > 0) {
        edge = view === 'rope' && step === 2
          ? current.edges.find(e => e.label === (pathIndex() === 0 ? 'Shift ends' : 'Recall workers'))
          : current.edges.find(e => e.from === path[step - 1] && e.to === selected);
      }
      last.textContent = edge ? 'Last transition · ' + edge.label : '';
    }
    function refreshPathPicker() {
      pickerSlot.replaceChildren(makePicker('Follow a path', current.paths.map(([label], i) => [i, label]), pathChoice, key => {
        pathChoice = Number(key);
        step = 0;
        selected = current.paths[pathIndex()][1][0];
        action = '';
        refreshPathPicker();
        render();
        pickerSlot.querySelector('.se-picker-trigger').focus();
      }));
    }
    function setView(key) {
      view = key;
      current = views.find(([id]) => id === key)[2];
      selected = current.initial;
      step = 0;
      action = '';
      context = 'facing';
      for (const [id, tab] of tabButtons) tab.setAttribute('aria-pressed', String(id === key));
      graphTitle.textContent = current.title;
      legend.replaceChildren();
      const keys = view === 'hand' ? [['normal', 'Round / action loop'], ['branch', 'Fold ending'], ['run', 'All-in']]
        : [['normal', 'Transition'], ['branch', 'Alternative / interruption']];
      for (const [kind, text] of keys) {
        const item = element('span', 'se-key');
        item.append(element('i', 'se-line se-line-' + kind), document.createTextNode(text));
        legend.append(item);
      }
      pathChoice = 0;
      refreshPathPicker();
      render();
    }
    for (const [key, label] of views) {
      const tab = button(label, 'se-tab', () => setView(key));
      tabs.append(tab);
      tabButtons.set(key, tab);
    }
    setView(views[0][0]);
    host.hidden = false;
    draw();
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => { if (canvas.clientWidth !== lastWidth) draw(); }).observe(canvas);
    } else {
      window.addEventListener('resize', draw);
    }
  }
})();
