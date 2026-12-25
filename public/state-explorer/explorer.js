// Progressive enhancement for the fixed examples in data.js.
(() => {
  for (const host of document.querySelectorAll('[data-state-explorer]')) {
    const example = window.stateExplorerExamples?.[host.dataset.stateExplorer];
    if (!example) continue;
    const states = new Map(example.states.map(state => [state.id, state]));
    const nodes = document.createElement('div');
    nodes.className = 'se-nodes';
    nodes.setAttribute('role', 'group');
    nodes.setAttribute('aria-label', 'Example states');
    const detail = document.createElement('div');
    detail.className = 'se-detail';
    const title = document.createElement('h3');
    const description = document.createElement('p');
    const status = document.createElement('div');
    status.className = 'sr';
    status.setAttribute('role', 'status');
    const label = document.createElement('p');
    label.className = 'se-label';
    label.textContent = 'Available transitions';
    const transitions = document.createElement('ul');
    transitions.className = 'se-transitions';
    const buttons = new Map();
    let current = example.initial;

    for (const state of example.states) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'se-node';
      const name = document.createElement('span');
      name.textContent = state.label;
      const marker = document.createElement('span');
      marker.className = 'se-marker';
      marker.setAttribute('aria-hidden', 'true');
      button.append(name, marker);
      button.addEventListener('click', () => select(state.id));
      nodes.append(button);
      buttons.set(state.id, button);
    }

    function select(id) {
      if (!states.has(id)) return;
      current = id;
      const state = states.get(current);
      const outgoing = new Set(state.next.map(([target]) => target));
      for (const [key, button] of buttons) {
        button.setAttribute('aria-pressed', String(key === current));
        button.classList.toggle('se-next', outgoing.has(key));
        button.lastChild.textContent = key === current ? 'Selected' : outgoing.has(key) ? 'Next' : '';
      }
      title.textContent = state.label;
      description.textContent = state.description;
      transitions.replaceChildren();
      for (const [target, condition] of state.next) {
        const item = document.createElement('li');
        const go = document.createElement('button');
        go.type = 'button';
        go.className = 'se-go';
        go.textContent = 'Go to ' + states.get(target).label;
        go.addEventListener('click', () => {
          select(target);
          buttons.get(target).focus();
        });
        const text = document.createElement('span');
        text.textContent = condition;
        item.append(go, text);
        transitions.append(item);
      }
      label.hidden = !state.next.length;
      transitions.hidden = !state.next.length;
      status.textContent = state.label + '. ' + state.description;
    }

    detail.append(title, description, label, transitions, status);
    select(current);
    host.replaceChildren(nodes, detail);
    host.hidden = false;
  }
})();
