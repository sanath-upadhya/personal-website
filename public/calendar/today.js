/* Starts today's calendar moment, if there is one. /extras/extras.js loads this once the page has
   finished loading, so it never slows the page. It reads the visitor's own date (nothing is sent
   anywhere), finds today's moments in /calendar/moments.js and, only on those days, loads
   /calendar/effects.js and effects.css. On other days it just sets the season's accent.
   Preview any day with ?moment=deepavali or ?date=2027-10-29 on any page. */
(() => {
  'use strict';
  const q = new URLSearchParams(location.search);
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  // the day to show: the visitor's own date, or ?date= for a preview
  function today() {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(q.get('date') || '');
    if (m) return new Date(+m[1], +m[2] - 1, +m[3], new Date().getHours(), new Date().getMinutes());
    return new Date();
  }

  // ---------- working out dates ----------
  const day = (y, md) => { const [m, d] = md.split('-').map(Number); return new Date(y, m - 1, d); };
  function rule(r, y) {
    let m;
    if ((m = /^day-(\d+)$/.exec(r))) return new Date(y, 0, +m[1]);
    const W = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
    if ((m = /^last-(\w{3})-(\d{2})$/.exec(r))) {
      const d = new Date(y, +m[2], 0); // last day of the month
      d.setDate(d.getDate() - ((d.getDay() - W[m[1]] + 7) % 7));
      return d;
    }
    if ((m = /^(\d)\w\w-(\w{3})-(\d{2})$/.exec(r))) {
      const d = new Date(y, +m[3] - 1, 1);
      d.setDate(1 + ((W[m[2]] - d.getDay() + 7) % 7) + 7 * (+m[1] - 1));
      return d;
    }
    return null;
  }
  // the [first, last] days of a moment in year y, or null if it has no dates that year
  function span(mo, y) {
    if (mo.rule) { const d = rule(mo.rule, y); return d && [d, d]; }
    const s = mo.on || (mo.dates && mo.dates[y]);
    if (!s) return null;
    const [a, b] = s.split('..');
    return [day(y, a), day(y, b || a)];
  }
  // moments showing on date d, each with which of its days it is (0 = the first)
  function on(d) {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const out = [];
    for (const mo of window.CAL_MOMENTS || []) {
      const s = span(mo, t.getFullYear());
      if (s && t >= s[0] && t <= s[1]) out.push({ mo, nth: Math.round((t - s[0]) / 864e5), days: Math.round((s[1] - s[0]) / 864e5) + 1 });
    }
    return out;
  }
  // the season a date falls in: the latest season turn on or before it
  function season(d) {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    let best = null, at = 0;
    for (const y of [t.getFullYear() - 1, t.getFullYear()]) {
      for (const mo of window.CAL_MOMENTS || []) {
        if (!mo.season) continue;
        const s = span(mo, y);
        if (s && s[0] <= t && s[0] > at) { at = s[0]; best = mo.season; }
      }
    }
    return best;
  }
  // the next moment after date d, for the terminal
  function next(d) {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    let best = null;
    for (const y of [t.getFullYear(), t.getFullYear() + 1]) {
      for (const mo of window.CAL_MOMENTS || []) {
        if (mo.quiet) continue;
        const s = span(mo, y);
        if (s && s[0] > t && (!best || s[0] < best[1])) best = [mo, s[0]];
      }
    }
    return best;
  }

  // ---------- the terminal's today and calendar commands ----------
  const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const reply = {};
  window.siteCalendar = {
    on, span, season, next, today,
    // what's on today, and what comes next
    todayLines() {
      const d = today(), now = on(d).filter((x) => !x.mo.quiet), n = next(d);
      const lines = [now.length ? 'Today: ' + now.map((x) => x.mo.name).join(' and ') + '.' : 'Nothing special on the site today.'];
      if (n) lines.push('Next: ' + n[0].name + ', ' + fmt(n[1]) + '.');
      lines.push('Type {calendar} for the whole year.');
      return lines;
    },
    // the year's moments, in date order
    yearLines() {
      const y = today().getFullYear();
      const rows = (window.CAL_MOMENTS || []).map((mo) => [mo, span(mo, y)]).filter((r) => r[1]).sort((a, b) => a[1][0] - b[1][0]);
      if (!rows.length) return ['No dates for ' + y + ' yet.'];
      return [y + ' on this site:', ...rows.map(([mo, s]) => [fmt(s[0]) + (+s[1] > +s[0] ? ' to ' + fmt(s[1]) : ''), mo.name])];
    },
    // extra terminal replies that today's effects add (see /calendar/effects.js)
    reply,
    command(cmd, arg, raw) {
      for (const k of Object.keys(reply)) { const r = reply[k](cmd, arg, raw); if (r) return r; }
      return null;
    },
  };

  // ---------- start ----------
  function start() {
    const d = today();
    const s = season(d);
    if (s) document.documentElement.dataset.season = s;
    let off = false;
    try { off = sessionStorage.getItem('cal-off') === '1'; } catch (e) { /* ignore */ }
    let list = on(d);
    const pick = q.get('moment');
    if (pick) {
      const mo = (window.CAL_MOMENTS || []).find((m) => m.id === pick);
      // ?day=2 previews a moment's second day; its length comes from this year's dates, or the
      // first year that has some
      let s = mo && span(mo, d.getFullYear());
      for (let y = d.getFullYear() + 1; mo && !s && y < d.getFullYear() + 6; y++) s = span(mo, y);
      const days = s ? Math.round((s[1] - s[0]) / 864e5) + 1 : 1;
      const nth = Math.min(days - 1, Math.max(0, +(q.get('day') || 1) - 1));
      list = mo ? [{ mo, nth, days, preview: true }] : [];
      off = false;
    }
    if (q.get('date')) list.forEach((x) => { x.preview = true; });
    if (off || !list.length) return;
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = '/calendar/effects.css';
    document.head.append(css);
    const js = document.createElement('script');
    js.src = '/calendar/effects.js';
    js.onload = () => window.calEffects && window.calEffects.run(list, d);
    document.body.append(js);
  }

  if (window.CAL_MOMENTS) start();
  else {
    const s = document.createElement('script');
    s.src = '/calendar/moments.js';
    s.onload = start;
    document.body.append(s);
  }
})();
