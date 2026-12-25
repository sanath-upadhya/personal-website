// Capture normal and X-ray pages under the visual-baseline conditions.
// Requires the optional Playwright setup used by visual-baseline/capture.mjs.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pages } from './xray-pages.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const output = process.env.XRAY_SHOTS;
if (!output) throw new Error('Set XRAY_SHOTS to the screenshot output directory.');
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const report = [];
const names = file => file === 'index.html' ? 'home' : file === '404.html' ? 'not-found' :
  file.replace(/\/index\.html$/, '').replace(/^projects\//, 'project-').replaceAll('/', '-');
try {
  for (const [device, width, height] of [['desktop',1440,900],['mobile',390,844]]) {
    let next = 0;
    async function worker() {
      while (next < pages.length) {
        const [path, file] = pages[next++];
        const name = names(file);
        const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1,
          isMobile: device === 'mobile', hasTouch: device === 'mobile', timezoneId: 'America/New_York',
          locale: 'en-US', colorScheme: 'dark', reducedMotion: 'no-preference' });
        try {
          const page = await ctx.newPage();
          await page.clock.setFixedTime(new Date('2027-01-20T14:00:00-05:00'));
          await page.goto(base + path);
          await page.waitForFunction(() => !!window.siteXray);
          await page.evaluate(async () => {
            await document.fonts.ready;
            const step = Math.max(200, Math.floor(innerHeight * .8));
            for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
              scrollTo({ top: y, behavior: 'instant' });
              await new Promise(resolve => setTimeout(resolve, 120));
            }
            scrollTo({ top: 0, behavior: 'instant' });
          });
          await page.waitForTimeout(7000);
          await page.evaluate(() => {
            for (const v of document.querySelectorAll('video')) {
              try { v.pause(); v.currentTime = 0; } catch (_) { /* not loaded */ }
            }
          });
          await page.waitForTimeout(300);
          const normal = await page.screenshot({ path: output + '/' + device + '-' + name + '-normal.png',
            fullPage: true, animations: 'disabled' });
          const baseline = readFileSync(new URL('../visual-baseline/' + device + '/' + name + '.png', import.meta.url));
          const diff = await page.evaluate(async ([a,b]) => {
            const load = s => new Promise((resolve,reject) => {
              const im = new Image(); im.onload = () => resolve(im); im.onerror = reject;
              im.src = 'data:image/png;base64,' + s;
            });
            const [x,y] = await Promise.all([load(a),load(b)]);
            if (x.width !== y.width || x.height !== y.height)
              return { actual:[x.width,x.height], baseline:[y.width,y.height] };
            const canvas = document.createElement('canvas'); canvas.width=x.width; canvas.height=x.height;
            const ctx=canvas.getContext('2d',{willReadFrequently:true});
            ctx.drawImage(x,0,0); const p=ctx.getImageData(0,0,x.width,x.height).data;
            ctx.drawImage(y,0,0); const q=ctx.getImageData(0,0,x.width,x.height).data;
            let different=0;
            for(let i=0;i<p.length;i+=4) if(p[i]!==q[i] || p[i+1]!==q[i+1] || p[i+2]!==q[i+2] || p[i+3]!==q[i+3]) different++;
            return { width:x.width, height:x.height, differentPixels:different, totalPixels:x.width*x.height };
          }, [normal.toString('base64'),baseline.toString('base64')]);
          report.push({ device, path, ...diff });
          await page.evaluate(() => window.siteXray.enable());
          await page.evaluate(() => scrollTo({ top:0, behavior:'instant' }));
          await page.screenshot({ path: output + '/' + device + '-' + name + '-xray.png',
            fullPage: true, animations: 'disabled' });
          console.log(device, path, 'captured');
        } finally { await ctx.close(); }
      }
    }
    await Promise.all([worker(),worker(),worker()]);
  }
  writeFileSync(output + '/comparison.json', JSON.stringify(report.sort((a,b) =>
    (a.device+a.path).localeCompare(b.device+b.path)), null, 2) + '\n');
} finally { await browser.close(); }
