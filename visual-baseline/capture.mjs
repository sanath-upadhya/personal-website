// Captures the visual baseline in visual-baseline/desktop/ and visual-baseline/mobile/.
// Not part of the site: nothing in public/ loads it, and Caddy serves only public/.
// How to run it is in visual-baseline/README.md. Needs Playwright (not a dependency of this repo).
//
//   BASE_URL       site to capture (default http://127.0.0.1:8765, a static serve of public/)
//   CHROMIUM_PATH  a Chromium binary, if Playwright's own browser isn't installed
//   ONLY           comma-separated shot names to capture just those (e.g. home,cmdk-open)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;

// A fixed, quiet moment: a weekday afternoon in New York with no calendar moment, so the skyline
// shows its daytime colours and no seasonal effect or greeting card appears. The season accent is
// still winter's (the latest season turn before this date).
const CLOCK = new Date('2027-01-20T14:00:00-05:00');

const DEVICES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
};

// Every page, captured full length on both devices.
const PAGES = [
  ['home', '/'],
  ['experience', '/experience/'],
  ['about', '/about/'],
  ['resume', '/resume/'],
  ['highlights', '/highlights/'],
  ['built-with-ai', '/built-with-ai/'],
  ['server-map', '/server-map/'],
  ['status', '/status/'],
  ['accessibility', '/accessibility/'],
  ['credits', '/credits/'],
  ['contact', '/contact/'],
  ['contact-sent', '/contact/sent/'],
  ['contact-not-sent', '/contact/not-sent/'],
  ['not-found', '/404.html'],
  ['project-texas-holdem-poker', '/projects/texas-holdem-poker/'],
  ['project-churn-of-ages', '/projects/churn-of-ages/'],
  ['project-ai-agents', '/projects/ai-agents/'],
];

// Parts and interactive states, captured as the visible screen (or one element).
// devices: which devices get the shot. act: what to do before the picture.
const STATES = [
  { name: 'home-header', path: '/', devices: ['desktop', 'mobile'], element: 'header.top' },
  { name: 'home-footer', path: '/', devices: ['desktop', 'mobile'], element: 'footer#contact' },
  // the two scroll-driven stories on /about/: a full-length picture can't show them (their pictures
  // stick while the page scrolls), so these are the screen partway through each one
  { name: 'about-trip-midway', path: '/about/', devices: ['desktop', 'mobile'], act: async (p) => { await scrollInto(p, '.trip', 0.45); } },
  { name: 'about-trek-midway', path: '/about/', devices: ['desktop', 'mobile'], act: async (p) => { await scrollInto(p, '.trek', 0.5); } },
  { name: 'cmdk-open', path: '/', devices: ['desktop'], act: async (p) => { await p.keyboard.press('Control+k'); await p.waitForSelector('.cmdk[open]'); } },
  { name: 'terminal-open', path: '/', devices: ['desktop', 'mobile'], act: async (p) => { await p.click('.term-btn'); await p.waitForSelector('.term[open]'); } },
  { name: 'contact-box-open', path: '/', devices: ['desktop', 'mobile'], act: async (p) => { await p.click('#contact-open'); await p.waitForSelector('#contact-box[open]'); } },
  { name: 'stack-note-open', path: '/', devices: ['desktop', 'mobile'], act: async (p) => { const b = p.locator('#stack .chips button').first(); await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(300); } },
  { name: 'extras-shelf-open', path: '/', devices: ['desktop', 'mobile'], act: async (p) => { await p.waitForSelector('footer .eggs:not([hidden]) .eggs-shelf'); await p.click('footer .eggs-shelf'); await p.waitForSelector('dialog[open]'); } },
  { name: 'server-map-box-selected', path: '/server-map/', devices: ['desktop', 'mobile'], act: async (p) => { const c = p.locator('.map .chip').first(); await c.scrollIntoViewIfNeeded(); await c.click(); await p.waitForTimeout(600); } },
  { name: 'status-fire-drill-open', path: '/status/', devices: ['desktop', 'mobile'], act: async (p) => { await p.click('#drill-open'); await p.waitForSelector('#drill[open]'); await p.waitForTimeout(2500); } },
  { name: 'about-guess-open', path: '/about/', devices: ['desktop', 'mobile'], act: async (p) => { await p.getByRole('button', { name: 'Play: guess the place' }).click(); await p.waitForSelector('dialog[open]'); await p.waitForTimeout(1200); } },
];

// scroll so that the given fraction of an element's height has passed the top of the screen
async function scrollInto(page, selector, fraction) {
  await page.evaluate(([sel, f]) => {
    const el = document.querySelector(sel);
    const top = el.getBoundingClientRect().top + scrollY;
    scrollTo(0, top + (el.offsetHeight - innerHeight) * f);
  }, [selector, fraction]);
  await page.waitForTimeout(1500);
}

async function settle(page) {
  await page.waitForLoadState('load');
  await page.evaluate(() => document.fonts.ready);
  // scroll through once, so lazy pictures, clips and on-scroll pieces load, then back to the top
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    scrollTo(0, 0);
  });
  // extras, the calendar and the hello greeting start after load; let them finish
  await page.waitForTimeout(7000);
  // demo clips: hold each on its first frame, so the pictures don't change between runs
  await page.evaluate(() => { for (const v of document.querySelectorAll('video')) { try { v.pause(); v.currentTime = 0; } catch {} } });
  await page.waitForTimeout(300);
}

async function newPage(browser, device) {
  const context = await browser.newContext({
    ...DEVICES[device],
    timezoneId: 'America/New_York',
    locale: 'en-US',
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(CLOCK);
  return { context, page };
}

const shot = (device, name) => join(HERE, device, `${name}.png`);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: process.env.CHROMIUM_PATH ? ['--no-sandbox', '--disable-gpu'] : [],
});
for (const device of Object.keys(DEVICES)) mkdirSync(join(HERE, device), { recursive: true });

for (const [name, path] of PAGES) {
  if (ONLY && !ONLY.has(name)) continue;
  for (const device of Object.keys(DEVICES)) {
    // a fresh browser profile each time: /highlights/ starts a quiet visit for the whole tab,
    // and the terminal's one-time dot and the extras' progress live in the browser
    const { context, page } = await newPage(browser, device);
    await page.goto(BASE + path);
    await settle(page);
    await page.screenshot({ path: shot(device, name), fullPage: true, animations: 'disabled' });
    console.log(device, name);
    await context.close();
  }
}

for (const s of STATES) {
  if (ONLY && !ONLY.has(s.name)) continue;
  for (const device of s.devices) {
    const { context, page } = await newPage(browser, device);
    await page.goto(BASE + s.path);
    await settle(page);
    if (s.act) await s.act(page);
    if (s.element) await page.locator(s.element).screenshot({ path: shot(device, s.name), animations: 'disabled' });
    else await page.screenshot({ path: shot(device, s.name), animations: 'disabled' });
    console.log(device, s.name);
    await context.close();
  }
}

await browser.close();
