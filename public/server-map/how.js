/* The map on the Server map page. Every box is one entry in N below: g is its group
 (the band it sits in), t its row inside an app's band, to the boxes it connects to. TOURS are the
 "Follow a path" buttons; a step's line comes from the step before, or from the box named third. Nothing here names a port, address or setting, on purpose: keep it that way.
 When a container is added to or removed from an app's compose file, change N and the counts in index.html. */
{
const N = [
  // outside
  {id:'you', g:'out', c:'outside', name:'Your browser', kind:'Visitor', d:'Opens any of the five sites over HTTPS. Everything starts here.', to:['dns','caddy']},
  {id:'dns', g:'out', c:'outside', name:'Name lookup', kind:'DNS', d:'Turns sanathupadhya.com and the four app addresses into the server\'s address, so your browser knows where to connect. It only answers that one question: the visit itself goes straight from your browser to the server.', to:['you']},
  {id:'github', g:'out', c:'outside', name:'GitHub', kind:'Code, tests and images', d:'Holds the code for all six repositories. GitHub Actions runs the tests on every pull request, builds app container images on release, checks this site for broken links every week and refreshes the "Lately on GitHub" strip every day.', to:['edgetimer','holdemtimer']},
  {id:'le', g:'out', c:'outside', name:"Let's Encrypt", kind:'HTTPS certificates', d:'Gives out the free certificates for HTTPS. Caddy asks for them by itself and renews each one about a month before it runs out.', to:['caddy']},
  {id:'brevo', g:'out', c:'outside', name:'Brevo', kind:'Email', d:'Sends every email: sign-in codes for both games, messages from this site\'s contact form and alert emails.', to:['pbackend','pbackend2','cserver','contact','grafana']},
  {id:'offsite', g:'out', c:'outside', name:'Off-site backups', kind:'Storage', d:'Each night the game apps send an encrypted copy of their databases here, so a lost server doesn\'t lose any games.', to:['pbackup','cbackup']},
  {id:'phone', g:'out', c:'outside', name:'My phone', kind:'Alerts', d:'Alerts arrive by email, and the urgent ones also as a Telegram message. Telegram stays quiet overnight.', to:['grafana']},
  {id:'nws', g:'out', c:'outside', name:'National Weather Service', kind:'Weather', d:'The US government\'s free weather service. The latest reading from Central Park, or from a New York airport when that one is blank, decides what the sky over my home page\'s skyline looks like.', to:['weather']},
  {id:'ollama', g:'out', c:'outside', name:'Mac Ollama', kind:'Local LLM · off-server', d:'Runs embedding and chat models on my own Mac instead of on the server. When I want to enrich pending Mind Palace notes, a sync script connects it on demand to compute embeddings and suggest cross-domain synapses.', to:['mbackend']},
  {id:'aiapi', g:'out', c:'outside', name:'LLM API', kind:'Optional · off-server', d:'An optional external AI service used only when Mind Palace is switched to instant API mode. It embeds newly captured notes and suggests cross-domain synapses right away, leaving notes pending if unreachable.', to:['mbackend']},
  // edge
  {id:'caddy', g:'edge', name:'Caddy', kind:'Web server · container', badge:'Rate limited', d:'The only thing that answers on the internet. It handles HTTPS for all five addresses and sends each visitor to the right place: this site\'s files, the contact form, Hold\'em, Churn of Ages, Cricket Predictor or Mind Palace. It also adds the browser security headers and answers the status page\'s up or down checks. And it caps how fast any one visitor can send requests, turning a flood away before it reaches the apps, with stricter caps on sign-in emails and CPU-heavy cricket simulations. It lives in its own repository, server-edge.', to:['you','le','site','contact','pweb','cweb','crweb','mweb','weather','uptime']},
  // site
  {id:'site', g:'site', t:0, c:'host', name:'Site files', kind:'Plain files on the server', d:'This site is hand-written HTML, CSS and a little JavaScript with no build step. Caddy serves the files straight from a copy of the personal-website repository.', to:['caddy','edgetimer']},
  {id:'contact', g:'site', t:1, name:'Contact sender', kind:'Java · container', d:'Takes a message from the contact form, checks it and emails it to me through Brevo. It keeps nothing: no database, a read-only file system and no saved messages.', to:['caddy','brevo']},
  // poker
  {id:'pweb', g:'poker', t:0, name:'Web front', kind:'nginx · container', d:'Serves the React app and passes game traffic, including the live connection, to the two game servers. If one doesn\'t answer, it tries the other.', to:['caddy','pbackend','pbackend2']},
  {id:'pbackend', g:'poker', t:1, name:'Game server 1', kind:'Spring Boot (Java) · container', d:'Runs the tables, the bots and the chips. The two game servers share the tables: each runs the ones it holds, and if one stops, the other takes its tables over within about 10 seconds.', to:['pweb','pvalkey','pdb','pbao','brevo']},
  {id:'pbackend2', g:'poker', t:1, name:'Game server 2', kind:'Spring Boot (Java) · container', d:'The second copy of the game server. Running two means I can deploy, or lose one, without stopping a hand.', to:['pweb','pvalkey','pdb','pbao','brevo']},
  {id:'pvalkey', g:'poker', t:2, name:'Valkey', kind:'Message bus · container', d:'Carries moves and table changes between the two game servers. It keeps nothing on disk: chips and hands live only in PostgreSQL.', to:['pbackend','pbackend2']},
  {id:'pdb', g:'poker', t:2, name:'PostgreSQL', kind:'Database · container', d:'Players, chips, tables and every hand played.', to:['pbackend','pbackend2','pbackup','pgexp','holdemtimer']},
  {id:'pbao', g:'poker', t:3, name:'OpenBao', kind:'Secrets store · container', d:'Keeps the app\'s passwords and keys locked away, so none of them sit in a settings file.', to:['pbaoinit']},
  {id:'pbaoinit', g:'poker', t:3, name:'Secrets setup', kind:'Runs once at start · container', d:'Starts first, unlocks OpenBao and hands each container only the secrets it needs, then exits.', to:['pbao','pbackend','pbackend2','grafana']},
  {id:'pbackup', g:'poker', t:4, name:'Backup', kind:'Nightly · container', d:'Dumps the database every night, encrypts it and copies it off the server.', to:['pdb','offsite']},
  // churn
  {id:'cweb', g:'churn', t:0, name:'Web front', kind:'nginx · container', d:'Serves the game (React and Phaser) and passes the game\'s requests and live connection to the game server.', to:['caddy','cserver']},
  {id:'cserver', g:'churn', t:1, name:'Game server', kind:'Spring Boot (Java) · container', d:'Runs all of the game\'s rules on the server: timers, raids, the churn meter and the computer-run rival. It pushes live updates to the browser over WebSockets.', to:['cweb','cmongo','cpg','brevo']},
  {id:'cmongo', g:'churn', t:2, name:'MongoDB', kind:'Database · container', d:'The game itself: base camps, troops, raids and the churn meter.', to:['cserver','cbackup']},
  {id:'cpg', g:'churn', t:2, name:'PostgreSQL', kind:'Database · container', d:'Accounts and sign-in, using the same sign-in library I built for Hold\'em.', to:['cserver','cbackup']},
  {id:'cbackup', g:'churn', t:3, name:'Backup', kind:'Nightly · container', d:'Dumps both databases every night, encrypts them and copies them off the server.', to:['cmongo','cpg','offsite']},
  // cricket
  {id:'crweb', g:'cricket', t:0, name:'Cricket app', kind:'FastAPI + React · container', d:'Serves the built React UI (Live, Matchup Lab, Match Simulator, What-If and Model Report) and FastAPI prediction routes from one container. CPU-bound simulations are serialized inside the app and get their own stricter rate limit at Caddy.', to:['caddy','crmodel']},
  {id:'crmodel', g:'cricket', t:1, c:'host', name:'T20 model bundle', kind:'Pre-built files', d:'Pooled men\'s T20 LightGBM and neural models with player and competition embeddings, exact DP chase win probability, live particle filtering and the what-if index. Loaded directly into memory with no database.', to:['crweb']},
  // mind palace
  {id:'mweb', g:'mind', t:0, name:'Web front', kind:'nginx · container', d:'Serves the React and HTML5 Canvas brain UI and forwards API requests to the Mind Palace backend.', to:['caddy','mbackend']},
  {id:'mbackend', g:'mind', t:1, name:'Mind Palace API', kind:'Spring Boot (Java) · container', d:'Computes 2-hop synaptic firing cascades, runs Active Recall challenges, enforces owner-only writes alongside a public read-only view, and dispatches enrichment to the selected AI mode (precomputed, Mac Ollama or external LLM API).', to:['mweb','mpg','ollama','aiapi']},
  {id:'mpg', g:'mind', t:2, name:'PostgreSQL + pgvector', kind:'Database · container', d:'Stores neurons, weighted synapses, Active Recall prompts, attempt history and vector embeddings for cross-domain nearest-neighbor search across brain lobes.', to:['mbackend']},
  // watch
  {id:'alloy', g:'watch', name:'Alloy', kind:'Collector · container', d:'Reads the output of every container on the server, including Churn of Ages, Cricket Predictor, Mind Palace and Caddy, and collects memory, CPU and disk use. It also visits the monitored apps over HTTPS on a schedule, the way a player would.', to:['loki','vm','pgexp','caddy']},
  {id:'loki', g:'watch', name:'Loki', kind:'Log store · container', d:'Keeps the logs from every container, searchable in Grafana.', to:['alloy','grafana']},
  {id:'vm', g:'watch', name:'VictoriaMetrics', kind:'Metrics store · container', d:'Keeps 30 days of numbers: memory, response times, errors and more.', to:['alloy','grafana','uptime']},
  {id:'pgexp', g:'watch', name:'Database metrics', kind:'postgres-exporter · container', d:'Reads Hold\'em\'s database health (connections, size, locks) with a read-only login.', to:['pdb','alloy']},
  {id:'pgmon', g:'watch', name:'Metrics login setup', kind:'Runs once at start · container', d:'Creates that read-only database login on each start, then exits.', to:['pdb','pgexp']},
  {id:'grafana', g:'watch', name:'Grafana', kind:'Dashboards and alerts · container', d:'Dashboards for the whole server, and the alert rules: a site down, a failed backup, memory running out. Alerts go out by email and Telegram. A silent guardian, a watchful protector.', to:['loki','vm','brevo','phone']},
  // host
  {id:'edgetimer', g:'host', c:'host', name:'Deploy on merge', kind:'Timer, every minute', d:'Checks GitHub for new merges to this site and to server-edge. New site files go live at once; a Caddy change is checked first, then Caddy reloads without dropping anyone\'s connection.', to:['github','site','caddy']},
  {id:'holdemtimer', g:'host', c:'host', name:"Hold'em deploy helper", kind:'Timer, every minute', d:'Picks up a request from the Deploy button in Hold\'em\'s admin page and runs the newest release. The app itself can only ask, never run anything on the server.', to:['github','pdb','pweb']},
  {id:'weather', g:'host', c:'host', name:'Weather check', kind:'Timer, every 15 minutes', d:'Asks the National Weather Service what New York\'s sky is doing and saves the answer in a small file, which Caddy serves to the home page. The server does the asking, so your browser never contacts the weather service.', to:['nws','caddy']},
  {id:'uptime', g:'host', c:'host', name:'Uptime count', kind:'Timer, every hour', d:'Counts how many of the regular checks each app passed and adds them to the 90 days of bars on the status page. VictoriaMetrics forgets after 30 days, so this keeps its own daily counts.', to:['vm','caddy']},
];
const tiers = {site:[1,1], poker:[1,2,2,2,1], churn:[1,1,2,1], cricket:[1,1], mind:[1,1,1]};
const TOURS = {
  visit:{name:'Open this site', s:[
    ['you','You type sanathupadhya.com and press Enter.'],
    ['dns','Answers with the server\'s address. Your browser remembers it for a while, so it doesn\'t ask again on every click.'],
    ['caddy','Takes the HTTPS connection, checks you aren\'t sending far more requests than a person would, and picks this site.'],
    ['site','Sends back the page and its files.'],
    ['weather','The page then asks for New York\'s weather. Caddy already has the reading this timer saved, so there\'s no wait.', 'caddy'],
    ['nws','Where that reading came from. The timer picks up a new one every 15 minutes, whether or not anyone visits.'],
  ]},
  poker:{name:'Play a hand of poker', s:[
    ['you','You tap Raise, and it goes out over the live connection.'],
    ['caddy','Takes the HTTPS connection and passes it to Hold\'em.'],
    ['pweb','Hands it to one of the two game servers.'],
    ['pbackend','It might not be running your table. If not, it passes the move on.'],
    ['pvalkey','Carries the move to the server that holds your table.'],
    ['pbackend2','Applies the move and tells everyone at the table.'],
    ['pdb','When the hand ends, the chips are saved here.'],
  ]},
  raid:{name:'Raid the asura camp', s:[
    ['you','You drop your troops and fire your champion\'s astra.'],
    ['caddy','Takes the HTTPS connection and passes it to Churn of Ages.'],
    ['cweb','Hands the raid to the game server.'],
    ['cserver','Plays the raid out under the game\'s rules and pushes each moment to your screen over the live connection.'],
    ['cmongo','Saves what you won and where the churn meter stands.'],
  ]},
  cricket:{name:'Run a cricket what-if', s:[
    ['you','You pick a match state and fork a counterfactual delivery.'],
    ['caddy','Checks the stricter simulation rate limit and forwards the request to Cricket Predictor.'],
    ['crweb','Runs the simulation serialized inside the FastAPI app and sends back the win-probability curves.'],
    ['crmodel','Supplies the pooled men\'s T20 probabilities, exact DP chase table and what-if index from memory.'],
  ]},
  mind:{name:'Fire a Mind Palace wave', s:[
    ['you','You type or say "poker" in the brain view.'],
    ['caddy','Takes the HTTPS connection and passes it to Mind Palace.'],
    ['mweb','Serves the HTML5 Canvas brain and forwards the API call.'],
    ['mbackend','Computes the 2-hop firing cascade and explains each connected synapse.'],
    ['mpg','Stores neurons, weighted synapses, recall streaks and vector embeddings.'],
    ['ollama','When new notes are waiting, Mac Ollama connects on demand to embed them and propose cross-domain links without loading down the server.', 'mbackend'],
  ]},
  contact:{name:'Send me a message', s:[
    ['you','You fill in the contact box and press Send.'],
    ['caddy','Passes it to the contact sender.'],
    ['contact','Checks it, sends it on and keeps nothing.'],
    ['brevo','Delivers it to my inbox.'],
  ]},
  merge:{name:'Merge a change to this site', s:[
    ['github','I merge a pull request on GitHub after its checks pass.'],
    ['edgetimer','Within a minute, sees the new commit.'],
    ['site','The new files land here.'],
    ['caddy','Serves them straight away, with no restart.'],
    ['you','Your next page load has the change.'],
  ]},
  alert:{name:'An app goes down', s:[
    ['alloy','Its regular check of the app gets no answer.'],
    ['vm','Stores the failed checks.'],
    ['grafana','After a few minutes, the alert rule fires.'],
    ['brevo','Sends me the alert email.'],
    ['phone','The urgent ones also reach my phone on Telegram, unless it\'s the middle of the night.'],
  ]},
};
const byId = Object.fromEntries(N.map(n => [n.id, n]));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const badge = n => n.badge ? ` <em class="badge">${esc(n.badge)}</em>` : '';
const chip = n => `<button type="button" class="chip ${n.c||''}" data-id="${n.id}"><i class="n" aria-hidden="true"></i><b>${esc(n.name)}${badge(n)}</b><span>${esc(n.kind)}</span></button>`;

for (const g of ['out','edge','watch','host']) document.getElementById('g-'+g).innerHTML = N.filter(n => n.g===g).map(chip).join('');
for (const g of Object.keys(tiers)) {
  document.getElementById('g-'+g).innerHTML = tiers[g].map((cols, t) =>
    `<div class="tier" style="--n:${cols}">${N.filter(n => n.g===g && n.t===t).map(chip).join('')}</div>`).join('');
}

const map = document.getElementById('map'), wires = document.getElementById('wires');
const panel = document.getElementById('panel'), pbody = document.getElementById('pbody');
const el = id => map.querySelector(`.chip[data-id="${id}"]`);
let state = null; // {type:'node', id} or {type:'tour', key}

function center(e, from) {
  const m = map.getBoundingClientRect(), r = e.getBoundingClientRect();
  return {x:r.left - m.left + r.width/2, y:r.top - m.top + r.height/2, r, m};
}
function edgePoint(e, toward) {
  const c = center(e), dx = toward.x - c.x, dy = toward.y - c.y;
  const hw = c.r.width/2, hh = c.r.height/2;
  const k = Math.min(hw/Math.abs(dx||1e-6), hh/Math.abs(dy||1e-6));
  return {x:c.x + dx*k, y:c.y + dy*k};
}
function wire(a, b, cls) {
  const ca = center(a), cb = center(b);
  if (ca.m.width < 700 && a.closest('.band') !== b.closest('.band') && Math.abs(ca.y - cb.y) > 160) {
    // phones: long wires run down the left margin instead of across the boxes
    const x = -9, ax = ca.r.left - ca.m.left, bx = cb.r.left - cb.m.left;
    return `<path class="${cls}" d="M${ax},${ca.y} C${x},${ca.y} ${x},${ca.y} ${x},${ca.y + Math.sign(cb.y-ca.y)*20} L${x},${cb.y - Math.sign(cb.y-ca.y)*20} C${x},${cb.y} ${x},${cb.y} ${bx},${cb.y}"/>`;
  }
  const p = edgePoint(a, cb), q = edgePoint(b, ca);
  const my = (p.y + q.y)/2;
  const d = Math.abs(p.y - q.y) > 20 ? `M${p.x},${p.y} C${p.x},${my} ${q.x},${my} ${q.x},${q.y}` : `M${p.x},${p.y} L${q.x},${q.y}`;
  return `<path class="${cls}" d="${d}"/>`;
}
function draw() {
  for (const c of map.querySelectorAll('.chip')) { c.classList.remove('on','near','step'); c.firstChild.textContent=''; c.removeAttribute('aria-pressed'); }
  for (const b of document.querySelectorAll('[data-tour]')) b.setAttribute('aria-pressed', String(!!state && state.type==='tour' && state.key===b.dataset.tour));
  map.classList.toggle('focus', !!state);
  if (!state) { wires.innerHTML=''; return; }
  let out = '';
  if (state.type==='node') {
    const a = el(state.id); a.classList.add('on'); a.setAttribute('aria-pressed','true');
    for (const id of byId[state.id].to) { const b = el(id); b.classList.add('near'); out += wire(a, b, ''); }
  } else {
    const s = TOURS[state.key].s;
    s.forEach(([id, , from], i) => { const c = el(id); c.classList.add('on','step'); c.firstChild.textContent = i+1; if (i) out += wire(el(from || s[i-1][0]), c, 'tour'); });
  }
  wires.innerHTML = out;
}
function openNode(id) {
  const n = byId[id];
  state = {type:'node', id};
  pbody.innerHTML = `<p class="kind">${esc(n.kind)}</p><h3>${esc(n.name)}${badge(n)}</h3><p>${esc(n.d)}</p><p class="to">Connects to</p><div class="links">${n.to.map(t => `<button type="button" data-go="${t}">${esc(byId[t].name)}</button>`).join('')}</div>`;
  show();
}
function openTour(key) {
  const t = TOURS[key];
  state = {type:'tour', key};
  pbody.innerHTML = `<p class="kind">Follow a path</p><h3>${esc(t.name)}</h3><ol>${t.s.map(([id, text]) => `<li><b>${esc(byId[id].name)}.</b> ${esc(text)}</li>`).join('')}</ol>`;
  show();
}
function show() { panel.classList.add('open'); draw(); }
// closing a box: a nod to the Marauder's Map, shown in the hint line under the paths
const hint = document.querySelector('.hint');
function hide() { state = null; panel.classList.remove('open'); draw(); if (hint) hint.textContent = 'Mischief managed. Follow a path above, or tap a box to light up what it connects to.'; }

map.addEventListener('click', e => {
  const c = e.target.closest('.chip'); if (!c) return;
  if (state && state.type==='node' && state.id===c.dataset.id) hide(); else openNode(c.dataset.id);
});
pbody.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  openNode(b.dataset.go); el(b.dataset.go).scrollIntoView({block:'nearest', behavior:'smooth'});
});
for (const b of document.querySelectorAll('[data-tour]')) b.addEventListener('click', () => {
  if (state && state.type==='tour' && state.key===b.dataset.tour) hide();
  else { openTour(b.dataset.tour); map.scrollIntoView({block:'start', behavior:'smooth'}); }
});
document.getElementById('close').addEventListener('click', hide);
addEventListener('keydown', e => { if (e.key==='Escape' && state) hide(); });
const ro = new ResizeObserver(() => draw()); ro.observe(map);
}
