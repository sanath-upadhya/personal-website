// The status page's "Last 90 days": a bar per day for each app, from /status/uptime.json.
// That file is written every hour on the server (scripts/uptime-history.sh in server-edge) from
// the server's own checks of each app, every 30 seconds. It has nothing about visitors, and this
// script sends nothing: it only reads that one file from this site.
//
// Each app's day is [checks passed, checks run], keyed by its date in UTC; "last" is today on
// the server, so the bars don't depend on the visitor's clock. A day with no entry had no record.
(() => {
  const box = document.querySelector('.hist');
  if (!box || !window.fetch) return;
  const DAYS = 90;
  const apps = [...box.querySelectorAll('.happ')];
  const read = box.querySelector('.hread');
  const note = box.querySelector('.hnote');
  const table = box.querySelector('.hdays');
  const dayFmt = new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'});
  const longFmt = new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'});
  const num = n => n.toLocaleString('en-US');

  // Percent of checks that passed, cut (not rounded) to two places, so 100% means every check.
  const pct = (up, run) => up === run ? '100%' : `${(Math.floor(up * 10000 / run) / 100).toFixed(2)}%`;

  // Placeholder bars until the file arrives (the space is kept by the CSS either way).
  apps.forEach(a => {
    const bars = a.querySelector('.bars');
    bars.classList.add('wait');
    bars.replaceChildren(...Array.from({length: DAYS}, () => document.createElement('i')));
  });

  const fail = (text, line) => {
    apps.forEach(a => {
      a.querySelector('.hpct').textContent = line;
      a.querySelector('.bars').setAttribute('aria-label', `${a.querySelector('h3').textContent}: ${line}`);
    });
    read.textContent = text;
  };

  const valid = d => d && typeof d.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.last) && d.apps && typeof d.apps === 'object';
  const cell = v => Array.isArray(v) && v.length === 2 && Number.isInteger(v[0]) && Number.isInteger(v[1])
    && v[1] > 0 && v[0] >= 0 && v[0] <= v[1] ? v : null;

  const draw = data => {
    const [y, m, d] = data.last.split('-').map(Number);
    const last = Date.UTC(y, m - 1, d);
    const days = Array.from({length: DAYS}, (_, i) => {
      const t = last - (DAYS - 1 - i) * 86400000;
      return {t, key: new Date(t).toISOString().slice(0, 10), today: i === DAYS - 1};
    });
    const label = day => day.today ? 'Today so far' : dayFmt.format(day.t);
    const rows = [];

    apps.forEach(a => {
      const id = a.dataset.app;
      const name = a.querySelector('h3').textContent;
      const raw = (data.apps[id] && typeof data.apps[id] === 'object') ? data.apps[id] : {};
      const bars = a.querySelector('.bars');
      let up = 0, run = 0, kept = 0;
      const dips = [];
      const values = days.map(day => cell(raw[day.key]));
      bars.classList.remove('wait');
      bars.replaceChildren(...days.map((day, i) => {
        const v = values[i];
        const bar = document.createElement('i');
        bar.dataset.i = i;
        if (v) {
          up += v[0]; run += v[1]; kept++;
          bar.className = v[0] === v[1] ? 'ok' : 'dip';
          if (v[0] !== v[1]) dips.push({day, v});
        }
        return bar;
      }));
      a.values = values;

      const first = days.find((_, i) => values[i]);
      a.querySelector('.h-from').textContent = dayFmt.format(days[0].t);
      if (!kept) {
        a.querySelector('.hpct').textContent = 'No record yet.';
        bars.setAttribute('aria-label', `${name}: no record for the last 90 days yet.`);
        return;
      }
      const b = document.createElement('b');
      b.textContent = `${pct(up, run)} up`;
      a.querySelector('.hpct').replaceChildren(b, ` over ${kept} ${kept === 1 ? 'day' : 'days'} with a record`);

      // What a screen reader hears for the chart; every day's figure is in the table below it.
      const worst = dips.slice().sort((p, q) => p.v[0] / p.v[1] - q.v[0] / q.v[1]).slice(0, 5)
        .map(x => `${label(x.day)}, ${pct(x.v[0], x.v[1])}`);
      bars.setAttribute('aria-label', `${name}, last 90 days: ${pct(up, run)} of checks passed over ${kept} ${kept === 1 ? 'day' : 'days'} with a record, from ${dayFmt.format(first.t)}. `
        + (dips.length ? `Some checks failed on ${dips.length} ${dips.length === 1 ? 'day' : 'days'}${worst.length ? `, the lowest: ${worst.join('; ')}` : ''}.` : 'Every check passed on every day.')
        + ' Each day is in the daily figures table below.');
    });

    // The table: one row per day that has a record for either app, newest first.
    for (let i = DAYS - 1; i >= 0; i--) {
      const vs = apps.map(a => a.values[i]);
      if (vs.some(Boolean)) rows.push([label(days[i]), ...vs.map(v => v ? [pct(v[0], v[1]), `${num(v[0])} of ${num(v[1])} checks`] : ['No record'])]);
    }
    if (rows.length) {
      const tbody = table.querySelector('tbody');
      tbody.replaceChildren(...rows.map(r => {
        const tr = document.createElement('tr');
        r.forEach((text, j) => {
          const c = document.createElement(j ? 'td' : 'th');
          if (!j) {
            c.scope = 'row';
            c.textContent = text;
          } else {
            c.textContent = text[0];
            if (text[1]) {
              const n = document.createElement('span');
              n.className = 'n';
              n.textContent = ` (${text[1]})`;
              c.append(n);
            }
          }
          tr.append(c);
        });
        return tr;
      }));
      table.hidden = false;
    }

    const when = new Date(data.updated);
    note.textContent = isNaN(when) ? '' : `Last counted ${when.toLocaleString([], {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})}.`;
    read.textContent = 'Point at or tap a bar to see that day.';

    // Pointing at a bar (mouse, pen or finger) shows that day under the bars. Keyboard and screen
    // reader users get the same figures from the chart's label and the table.
    let lit = null;
    const show = (a, bar) => {
      if (lit) lit.classList.remove('on');
      lit = bar;
      bar.classList.add('on');
      const i = +bar.dataset.i, v = a.values[i], name = a.querySelector('h3').textContent;
      read.textContent = v
        ? `${name}, ${days[i].today ? 'today so far' : longFmt.format(days[i].t)}: ${pct(v[0], v[1])} up, ${num(v[0])} of ${num(v[1])} checks passed.`
        : `${name}, ${days[i].today ? 'today' : longFmt.format(days[i].t)}: no record.`;
    };
    apps.forEach(a => {
      const bars = a.querySelector('.bars');
      const at = e => {
        const r = bars.getBoundingClientRect();
        const i = Math.max(0, Math.min(DAYS - 1, Math.floor((e.clientX - r.left) / r.width * DAYS)));
        show(a, bars.children[i]);
      };
      bars.addEventListener('pointermove', at);
      bars.addEventListener('pointerdown', at);
    });
  };

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  fetch('/status/uptime.json', {signal: ctl.signal, credentials: 'omit'})
    .then(r => {
      if (r.status === 404) throw new Error('none');
      if (!r.ok) throw new Error('bad');
      return r.json();
    })
    .then(d => {
      if (!valid(d)) throw new Error('bad');
      draw(d);
    })
    .catch(e => e.message === 'none'
      ? fail("The server hasn't counted its first day yet, so the bars will fill in soon.", 'No record yet.')
      : fail("The history couldn't load just now. The checks above still work.", "Couldn't load the history."))
    .finally(() => clearTimeout(timer));
})();
