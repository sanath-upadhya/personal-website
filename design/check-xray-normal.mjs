// Compare the current normal page with the same page from a Git reference.
// Fresh visits and reduced motion make the local comparison reproducible.
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { pages } from './xray-pages.mjs';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const ref = process.env.XRAY_REF || 'origin/main';
const results = [];
// Serve the complete public tree from the reference, including its scripts,
 // styles, images and data. Both versions use their own origin.
const scratch = mkdtempSync(join(tmpdir(), 'xray-reference-'));
let server;
try {
  const archive = execFileSync('git', ['archive', '--format=tar', ref, 'public'], { maxBuffer: 256e6 });
  execFileSync('tar', ['-xf', '-', '-C', scratch], { input: archive });
  server = spawn('python3', ['-u', '-c', [
    'import http.server, sys',
    'from functools import partial',
    'handler = partial(http.server.SimpleHTTPRequestHandler, directory=sys.argv[1])',
    'server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)',
    'print(server.server_port, flush=True)',
    'server.serve_forever()'
  ].join('\n'), join(scratch, 'public')], { stdio: ['ignore', 'pipe', 'ignore'] });
  const lines = createInterface({ input: server.stdout });
  const [port] = await Promise.race([
    once(lines, 'line'),
    once(server, 'exit').then(() => { throw new Error('Reference preview did not start'); })
  ]);
  lines.close();
  const referenceBase = 'http://127.0.0.1:' + port;
  for (const [device,width,height] of [['desktop',1440,900],['mobile',390,844]]) {
    const selected = process.env.XRAY_PATH ? pages.filter(([path]) => path === process.env.XRAY_PATH) : pages;
    let index = 0;
    async function worker() {
      while (index < selected.length) {
        const [path,file] = selected[index++];
        const images = [];
        const layouts = [];
        let comparator;
        for (const before of [true,false]) {
          const context = await browser.newContext({ viewport:{width,height}, deviceScaleFactor:1,
            isMobile:device==='mobile', hasTouch:device==='mobile', timezoneId:'America/New_York',
            locale:'en-US', colorScheme:'dark', reducedMotion:'reduce' });
          const page = await context.newPage();
          await page.clock.setFixedTime(new Date('2027-01-20T14:00:00-05:00'));
          await page.goto((before ? referenceBase : base) + path);
          await page.evaluate(() => document.fonts.ready);
          await page.evaluate(async () => {
            await Promise.all([...document.images].map(async image => {
              image.loading = 'eager';
              try { await image.decode(); } catch (_) { /* optional image */ }
            }));
          });
          await page.waitForLoadState('networkidle');
          if (path === '/') await page.waitForTimeout(4800);
          else await page.waitForTimeout(350);
          // Dismiss first-visit achievement notices through their normal controls.
          await page.evaluate(() => {
            document.querySelectorAll('.x-toast .x-close').forEach(button => button.click());
            scrollTo({ top:0, behavior:'instant' });
          });
          layouts.push(await page.evaluate(() => [...document.querySelectorAll(
            'header.top, main, main > section, .wrap, .hl-grid, .trip, .maps, .trek, .diagram, h1, h2, footer'
          )].map(el => {
            const r = el.getBoundingClientRect();
            return [el.tagName + '.' + el.className, ...[r.x,r.y,r.width,r.height].map(n => Math.round(n * 10) / 10)];
          })));
          images.push(await page.screenshot({ fullPage:true, animations:'disabled' }));
          if (before) await context.close(); else comparator = {page,context};
        }
        const diff = images[0].equals(images[1]) ? {differentPixels:0} :
          await comparator.page.evaluate(async ([a,b]) => {
            const load = s => new Promise((resolve,reject) => {
              const im=new Image(); im.onload=()=>resolve(im); im.onerror=reject; im.src='data:image/png;base64,'+s;
            });
            const [x,y]=await Promise.all([load(a),load(b)]);
            if(x.width!==y.width || x.height!==y.height) return {original:[x.width,x.height],current:[y.width,y.height]};
            const c=document.createElement('canvas');c.width=x.width;c.height=x.height;
            const ctx=c.getContext('2d',{willReadFrequently:true});
            ctx.drawImage(x,0,0);const p=ctx.getImageData(0,0,c.width,c.height).data;
            ctx.drawImage(y,0,0);const q=ctx.getImageData(0,0,c.width,c.height).data;
            let different=0, over8=0, over32=0;
            for(let i=0;i<p.length;i+=4) {
              const delta=Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),
                Math.abs(p[i+2]-q[i+2]),Math.abs(p[i+3]-q[i+3]));
              if(delta) different++;
              if(delta>8) over8++;
              if(delta>32) over32++;
            }
            return {differentPixels:different,over8,over32,totalPixels:c.width*c.height};
          },images.map(x=>x.toString('base64')));
        const layoutDifferences = layouts[0].flatMap((row,i) =>
          JSON.stringify(row) === JSON.stringify(layouts[1][i]) ? [] : [{before:row,after:layouts[1][i]}]);
        diff.layoutDifferences = layoutDifferences.length;
        if (layoutDifferences.length) diff.layoutChanges = layoutDifferences;
        results.push({device,path,...diff});
        if (process.env.XRAY_DIFFS && (diff.over32 || 0) > 1000) {
          mkdirSync(process.env.XRAY_DIFFS, { recursive:true });
          const name = file.replaceAll('/', '-').replace('.html', '');
          images.forEach((image,i) => writeFileSync(process.env.XRAY_DIFFS + '/' + device + '-' + name + '-' + i + '.png', image));
        }
        await comparator.context.close();
        console.log(device,path,JSON.stringify(diff));
      }
    }
    await Promise.all([worker(),worker(),worker()]);
  }
  if(process.env.XRAY_REPORT) writeFileSync(process.env.XRAY_REPORT,JSON.stringify(results,null,2)+'\n');
} finally {
  if (server && server.exitCode === null) {
    const stopped = once(server, 'exit');
    server.kill();
    await stopped;
  }
  rmSync(scratch, { recursive: true, force: true });
  await browser.close();
}
