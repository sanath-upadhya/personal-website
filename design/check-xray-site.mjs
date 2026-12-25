// Browser checks using the same optional Playwright setup as visual-baseline/capture.mjs.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { pages } from './xray-pages.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';

const shots = process.env.XRAY_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const clock = new Date('2027-01-20T14:00:00-05:00');
try {
  for (const [device, width, height] of [['desktop',1440,900],['mobile',390,844]]) {
    if (process.env.XRAY_DEVICE && process.env.XRAY_DEVICE !== device) continue;
    const context = await browser.newContext({
      viewport: { width, height }, deviceScaleFactor: 1, isMobile: device === 'mobile',
      hasTouch: device === 'mobile', timezoneId: 'America/New_York', locale: 'en-US', colorScheme: 'dark'
    });
    const page = await context.newPage();
    await page.clock.setFixedTime(clock);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const [path, file] of pages) {
      await page.goto(base + path);
      await page.waitForFunction(() => !!window.siteXray);
      await page.evaluate(() => document.fonts.ready);
      const name = file.replace(/\/index\.html$/, '').replace(/\.html$/, '').replaceAll('/', '-') || 'home';
      assert.equal(await page.locator('.xr-label').count(), 0, path + ' starts normal');
      if (shots) await page.screenshot({ path: shots + '/' + device + '-' + name + '-normal.png',
        fullPage: true, animations: 'disabled' });
      // Quiet touch visits use the footer action without a keyboard shortcut.
      if (device === 'mobile' && path === '/highlights/') {
        if (process.env.XRAY_FIX_SHOTS) {
          mkdirSync(process.env.XRAY_FIX_SHOTS, { recursive: true });
          await page.locator('.xr-quiet').scrollIntoViewIfNeeded();
          await page.screenshot({ path: process.env.XRAY_FIX_SHOTS + '/mobile-quiet-footer.png' });
        }
        await page.locator('.xr-quiet').tap();
      } else if (device === 'desktop') {
        await page.keyboard.press('Control+k');
        await page.locator('#cmdk-input').fill('X-ray');
        await page.keyboard.press('Enter');
      } else {
        await page.locator('.term-btn').tap();
        await page.locator('.term input').fill('xray on');
        await page.locator('.term input').press('Enter');
      }
      await page.locator('.xr-control:visible').waitFor();
      await page.waitForTimeout(100);
      const labels = page.locator('.xr-label');
      const expected = await page.evaluate(() => (window.xrayPageAnnotations || window.xrayAnnotations).length);
      assert.equal(await labels.count(), expected, path + ' renders every annotation');
      const sources = await page.evaluate(() => (window.xrayPageAnnotations || window.xrayAnnotations).map(x => x.source));
      for (const source of sources) for (const file of source.split(' · ')) {
        assert(existsSync(file), path + ' source exists: ' + file);
      }
      if (shots) await page.screenshot({ path: shots + '/' + device + '-' + name + '-xray.png',
        fullPage: true, animations: 'disabled' });
      for (const button of await labels.all()) {
        await button.focus();
        await page.keyboard.press('Enter');
        const dialog = page.locator('.xr-dialog[open]');
        await dialog.waitFor();
        assert(await dialog.locator('.xr-source').textContent(), path);
        await dialog.locator('summary').click();
        await page.waitForFunction(() => {
          const b = document.querySelector('.xr-dialog[open]').getBoundingClientRect();
          return b.x >= 0 && b.y >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1;
        }, null, { timeout: 5000 }).catch(async e => {
          console.error(path, await dialog.evaluate(d => ({ title: d.querySelector('h2').textContent,
            rect: d.getBoundingClientRect().toJSON(), width: innerWidth, height: innerHeight, style: d.getAttribute('style') })));
          throw e;
        });
        const b = await dialog.boundingBox();
        assert(b && b.x >= 0 && b.y >= 0 && b.x+b.width <= width+1 && b.y+b.height <= height+1, path);
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        await page.waitForFunction(el => document.activeElement === el, await button.elementHandle(), { timeout: 5000 })
          .catch(async e => { console.error(path, 'focus after close', await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 180))); throw e; });
        assert(await button.evaluate(e => e === document.activeElement), path + ' restores focus');
      }
      // Navigation and reload retain the tab preference.
      await page.goto(base + '/experience/');
      await page.locator('.xr-control:visible').waitFor();
      await page.reload();
      await page.locator('.xr-control:visible').waitFor();
      if (device === 'mobile') await page.locator('.xr-control').tap();
      else await page.locator('.xr-control').click();
      assert.equal(await page.locator('.xr-label').count(), 0);
      if (path === '/highlights/') {
        if (device === 'mobile') {
          await page.goto(base + '/about/');
          await page.locator('.xr-quiet').tap();
          await page.locator('.xr-control').tap();
          assert.equal(await page.locator('.xr-quiet').getAttribute('aria-pressed'), 'false');
        }
        await page.evaluate(() => sessionStorage.removeItem('quiet'));
      }
      console.log(device, path, 'passed');
    }
    // Exercise the existing controls in both modes without submitting a form.
    for (const enabled of [false, true]) {
      await page.goto(base + '/about/');
      if (enabled) {
        await page.keyboard.press('Control+k');
        await page.locator('#cmdk-input').fill('X-ray');
        await page.keyboard.press('Enter');
        await page.locator('.xr-control:visible').waitFor();
      }
      await page.locator('#guess button').click();
      await page.locator('dialog[open]').last().waitFor();
      await page.keyboard.press('Escape');
      await page.locator('#contact-open').click();
      await page.locator('#contact-box[open]').waitFor();
      await page.keyboard.press('Escape');
      await page.goto(base + '/server-map/');
      await page.locator('.map .chip').first().click();
      await page.goto(base + '/status/');
      await page.locator('#drill-open').click();
      await page.locator('#drill[open]').waitFor();
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(() => siteXray.enabled), enabled);
    }
    await page.goto(base + '/how-its-built/');
    await page.waitForURL('**/server-map/');
    assert.equal(await page.evaluate(() => siteXray.enabled), true);
    await page.route(base + '/missing-xray-page', route => route.fulfill({
      status: 404, contentType: 'text/html', body: readFileSync('public/404.html')
    }));
    await page.goto(base + '/missing-xray-page');
    await page.locator('.xr-label').first().waitFor();
    assert.match(await page.locator('.xr-label').first().textContent(), /Camp game/);
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally { await browser.close(); }
