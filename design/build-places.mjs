#!/usr/bin/env node
/* Builds the "Where I've been" maps on the About page.

   To add a place: add a line to PLACES below, draw it in design/build-place-art.py, then run
       python3 design/build-place-art.py
       node design/build-places.mjs
   It works out where each dot goes, nudges dots that would sit on top of each other, and writes
   the lists between the "places" markers in public/about/index.html. Each place also gets data-at,
   its true spot before any nudge (percent from the left and top), which the Guess the place game
   (public/about/guess.js) scores against.

   The two dotted maps (public/about/map-*.svg) only need rebuilding if MAPS changes:
       npm install --no-save world-atlas@2 us-atlas@3 topojson-client@3
       node design/build-places.mjs --maps
   Their land shapes come from Natural Earth and the US Census Bureau, both public domain. The
   India and Nepal map shows land only, with no borders drawn. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const ABOUT = new URL('../public/about/', import.meta.url);

// map: heading, edges in degrees (west, east, south, north), how much to squeeze longitude at
// that latitude, and the least distance between two dots, in map units (each map is 390 tall)
const MAPS = {
  us: { title: 'United States', file: 'map-us.svg', box: [-126.5, -63.5, 23.5, 50.5], squeeze: 0.79, apart: 17 },
  in: { title: 'India and Nepal', file: 'map-india-nepal.svg', box: [65.5, 96.5, 5.5, 37], squeeze: 0.92, apart: 13 },
};
const HEIGHT = 390;

// map, name, state or country, latitude, longitude, and true for places I've lived
const PLACES = [
  ['us', 'Seattle', 'Washington', 47.61, -122.33],
  ['us', 'San Francisco', 'California', 37.77, -122.42],
  ['us', 'Las Vegas', 'Nevada', 36.17, -115.14],
  ['us', 'Salt Lake City', 'Utah', 40.76, -111.89],
  ['us', 'San Antonio', 'Texas', 29.42, -98.49],
  ['us', 'Austin', 'Texas', 30.27, -97.74],
  ['us', 'Dallas', 'Texas', 32.78, -96.80],
  ['us', 'Houston', 'Texas', 29.76, -95.37],
  ['us', 'St. Louis', 'Missouri', 38.63, -90.20],
  ['us', 'Nashville', 'Tennessee', 36.16, -86.78],
  ['us', 'Birmingham', 'Alabama', 33.52, -86.80],
  ['us', 'Great Smoky Mountains National Park', 'Tennessee and North Carolina', 35.61, -83.49],
  ['us', 'Universal Orlando Resort', 'Florida', 28.47, -81.47],
  ['us', 'Raleigh', 'North Carolina', 35.78, -78.64],
  ['us', 'Washington, DC', '', 38.91, -77.04],
  ['us', 'Philadelphia', 'Pennsylvania', 39.95, -75.17],
  ['us', 'New York', 'New York', 40.71, -74.01, true],
  ['us', 'Niagara Falls', 'New York', 43.08, -79.07],
  ['us', 'Amherst', 'Massachusetts', 42.37, -72.52, true],
  ['us', 'Boston', 'Massachusetts', 42.36, -71.06],
  ['us', 'Acadia National Park', 'Maine', 44.34, -68.27],

  ['in', 'Srinagar', 'Jammu and Kashmir', 34.08, 74.80],
  ['in', 'Leh', 'Ladakh', 34.15, 77.58],
  ['in', 'Dehradun', 'Uttarakhand', 30.32, 78.03],
  ['in', 'Jim Corbett National Park', 'Uttarakhand', 29.53, 78.77],
  ['in', 'New Delhi', 'Delhi', 28.61, 77.21, true],
  ['in', 'Mathura', 'Uttar Pradesh', 27.49, 77.67],
  ['in', 'Agra', 'Uttar Pradesh', 27.18, 78.01],
  ['in', 'Jaipur', 'Rajasthan', 26.91, 75.79],
  ['in', 'Udaipur', 'Rajasthan', 24.59, 73.71],
  ['in', 'Prayagraj', 'Uttar Pradesh', 25.44, 81.85],
  ['in', 'Varanasi', 'Uttar Pradesh', 25.32, 82.97],
  ['in', 'Kathmandu', 'Nepal', 27.72, 85.32],
  ['in', 'Everest Base Camp', 'Nepal', 28.00, 86.85],
  ['in', 'Mumbai', 'Maharashtra', 19.08, 72.88],
  ['in', 'Hyderabad', 'Telangana', 17.39, 78.49, true],
  ['in', 'Hampi', 'Karnataka', 15.34, 76.46],
  ['in', 'Shivamogga', 'Karnataka', 13.93, 75.57],
  ['in', 'Udupi', 'Karnataka', 13.34, 74.74, true],
  ['in', 'Belur and Halebidu', 'Karnataka', 13.19, 75.93],
  ['in', 'Bengaluru', 'Karnataka', 12.97, 77.59, true],
  ['in', 'Mysuru', 'Karnataka', 12.30, 76.64],
  ['in', 'Chennai', 'Tamil Nadu', 13.08, 80.27],
  ['in', 'Munnar', 'Kerala', 10.09, 77.06],
];

const sizes = {};
for (const [id, m] of Object.entries(MAPS)) {
  const [w, e, s, n] = m.box;
  const unit = HEIGHT / (n - s);
  sizes[id] = { unit, width: Math.round((e - w) * m.squeeze * unit) };
}
const spot = (id, lat, lon) => {
  const { box, squeeze } = MAPS[id];
  return [(lon - box[0]) * squeeze * sizes[id].unit, (box[3] - lat) * sizes[id].unit];
};
const percent = (id, x, y) => [x / sizes[id].width * 100, y / HEIGHT * 100];
// how many miles a map covers from top to bottom, for scoring in Guess the place
const miles = (id) => Math.round((MAPS[id].box[3] - MAPS[id].box[2]) * 69);
// a drawing is named after its place, such as st-louis.svg
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function pins(id) {
  const list = PLACES.filter((p) => p[0] === id).map(([, name, area, lat, lon, lived]) => {
    const [x, y] = spot(id, lat, lon);
    if (x < 0 || x > sizes[id].width || y < 0 || y > HEIGHT) throw new Error(`${name} is off the ${MAPS[id].title} map`);
    if (!existsSync(new URL(`places/${slug(name)}.svg`, ABOUT))) throw new Error(`${name} has no drawing yet, see design/build-place-art.py`);
    return { name, area, lived, x, y, at: percent(id, x, y) };
  });
  // push dots that are too close apart, a little at a time
  for (let round = 0; round < 200; round++) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
      const push = (MAPS[id].apart - d) / 2;
      if (push <= 0.01) continue;
      a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push;
    }
  }
  return list.map(({ name, area, lived, x, y, at }) => {
    const [left, top] = percent(id, x, y);
    const cls = [lived && 'lived', top < 50 && 'under'].filter(Boolean).join(' ');
    return `              <li${cls ? ` class="${cls}"` : ''} style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%" data-at="${at.map((n) => n.toFixed(1)).join(' ')}"><button type="button"><span class="tip"><img data-src="/about/places/${slug(name)}.svg" width="480" height="300" alt=""><b>${esc(name)}</b><span class="sr">${area ? `, ${esc(area)}` : ''}. ${lived ? 'Lived there' : 'Visited'}.</span></span></button></li>`;
  }).join('\n');
}

const block = Object.entries(MAPS).map(([id, m]) => `          <div class="place-${id}">
            <h3 id="places-${id}">${m.title}</h3>
            <div class="map" data-miles="${miles(id)}">
              <img src="/about/${m.file}" width="${sizes[id].width}" height="${HEIGHT}" alt="" loading="lazy">
              <ul aria-labelledby="places-${id}">
${pins(id)}
              </ul>
            </div>
          </div>`).join('\n');
const page = new URL('index.html', ABOUT);
const html = readFileSync(page, 'utf8');
const marked = /(<!-- places: [^>]*-->\n)[\s\S]*?( *<!-- \/places -->)/;
if (!marked.test(html)) throw new Error('No places markers in public/about/index.html');
writeFileSync(page, html.replace(marked, (_, a, b) => a + block + '\n' + b));
console.log(`${PLACES.length} places written to public/about/index.html`);

if (process.argv.includes('--maps')) {
  const require = createRequire(process.cwd() + '/');
  const { feature } = require('topojson-client');
  const shapes = (file, key) => {
    const topo = require(file), f = feature(topo, topo.objects[key]);
    return (f.features || [f]).flatMap(({ geometry: g }) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates));
  };
  const inside = (ring, x, y) => {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i], [c, d] = ring[j];
      if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit;
    }
    return hit;
  };
  const land = { us: shapes('us-atlas/nation-10m.json', 'nation'), in: shapes('world-atlas/land-50m.json', 'land') };
  // the dotted pink line leaves New York on one map and arrives in New Delhi on the other
  const xy = (id, name) => { const p = PLACES.find((q) => q[1] === name); return spot(id, p[3], p[4]).map(Math.round); };
  const [nx, ny] = xy('us', 'New York'), [dx, dy] = xy('in', 'New Delhi'), wide = sizes.us.width;
  const route = { us: `M${nx} ${ny}Q${wide - 70} 120 ${wide} 70`, in: `M0 ${dy - 9}Q${Math.round(dx * 0.85)} ${dy - 9} ${dx} ${dy}` };
  for (const [id, m] of Object.entries(MAPS)) {
    const { unit, width } = sizes[id];
    let dots = '';
    for (let y = 6, row = 0; y < HEIGHT; y += 11, row++) for (let x = 6 + (row % 2) * 5.5; x < width; x += 11) {
      const lon = m.box[0] + x / (m.squeeze * unit), lat = m.box[3] - y / unit;
      if (land[id].some((p) => inside(p[0], lon, lat) && !p.slice(1).some((h) => inside(h, lon, lat)))) dots += `M${x} ${y}h0`;
    }
    writeFileSync(new URL(m.file, ABOUT), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${HEIGHT}" fill="none" stroke-linecap="round"><path d="${dots}" stroke="#30608c" stroke-width="6.6"/><path d="${route[id]}" stroke="#ff5c8a" stroke-width="3" stroke-dasharray="2 8"/></svg>\n`);
  }
  console.log('Both maps rebuilt');
}
