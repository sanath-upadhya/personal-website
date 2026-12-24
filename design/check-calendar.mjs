// Checks the site's calendar (public/calendar/moments.js):
//   1. every moment's dates for each year in design/calendar-dates.txt match the plan, and
//   2. from Oct 1 on, every moment that needs dates per year has them for next year too.
// Run it with: node design/check-calendar.mjs   (GitHub runs it on each pull request and weekly)
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
// load moments.js and today.js with just enough of a browser around them
const nodeStub = () => ({ append() {}, prepend() {}, set onload(f) {}, dataset: {}, classList: { add() {} } });
const ctx = {
  window: {}, location: { search: '' }, URLSearchParams, Date, Math, JSON, String, Number,
  sessionStorage: { getItem: () => null }, localStorage: { getItem: () => null, setItem() {} },
  document: { documentElement: nodeStub(), head: nodeStub(), body: nodeStub(), createElement: nodeStub },
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(root + 'public/calendar/moments.js', 'utf8'), ctx);
vm.runInContext(fs.readFileSync(root + 'public/calendar/today.js', 'utf8'), ctx);
const { span } = ctx.siteCalendar;
const moments = ctx.CAL_MOMENTS;
const pad = (n) => String(n).padStart(2, '0');
const md = (d) => pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const fail = [];

// 1. the plan's dates
const want = fs.readFileSync(root + 'design/calendar-dates.txt', 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(' '));
const years = [...new Set(want.map((w) => +w[0]))];
for (const [y, a, b, id] of want) {
  const mo = moments.find((m) => m.id === id);
  if (!mo) { fail.push(id + ': in the plan but not in moments.js'); continue; }
  const s = span(mo, +y);
  if (!s) fail.push(id + ' ' + y + ': no dates (the plan has ' + a + ' to ' + b + ')');
  else if (md(s[0]) !== a || md(s[1]) !== b) fail.push(id + ' ' + y + ': ' + md(s[0]) + ' to ' + md(s[1]) + ', but the plan has ' + a + ' to ' + b);
}
for (const mo of moments) for (const y of years) if (!want.some((w) => w[3] === mo.id && +w[0] === y)) fail.push(mo.id + ' ' + y + ': not in design/calendar-dates.txt');
for (const mo of moments) if (!/^[a-z0-9-]+$/.test(mo.id) || !mo.name || !mo.zone) fail.push(JSON.stringify(mo.id) + ': needs an id, a name and a zone');
const ids = moments.map((m) => m.id);
for (const id of ids) if (ids.indexOf(id) !== ids.lastIndexOf(id)) fail.push(id + ': listed twice');
const fx = fs.readFileSync(root + 'public/calendar/effects.js', 'utf8');
for (const id of ids) if (!fx.includes("'" + id + "'(") && !new RegExp('^\\s{4}' + id.replace(/-/g, '\\-') + '\\(', 'm').test(fx)) fail.push(id + ': no effect in public/calendar/effects.js');

// 2. next year's dates, from Oct 1
const now = new Date();
// the calendar starts in the plan's first year; before that, nothing is due
const need = [now.getFullYear(), now.getFullYear() + 1].filter((y, i) => y >= Math.min(...years) && (i === 0 || now.getMonth() >= 9));
for (const mo of moments) {
  if (!mo.dates) continue;
  for (const y of need) if (!mo.dates[y]) fail.push(mo.name + ': no dates for ' + y + ' yet. Add them to public/calendar/moments.js and design/calendar-dates.txt.');
}

if (fail.length) { console.log(fail.join('\n')); process.exit(1); }
console.log('Calendar OK: ' + moments.length + ' moments, dates checked for ' + years.join(', ') + '.');
