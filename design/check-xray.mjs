// Optional browser check. Requires the same Playwright setup as visual-baseline/capture.mjs.
// Run against a local static server with BASE_URL and CHROMIUM_PATH if needed.
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const shots = process.env.XRAY_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
try {
  for (const [device, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const context = await browser.newContext({
      viewport: { width, height }, deviceScaleFactor: 1, isMobile: device === 'mobile',
      hasTouch: device === 'mobile', timezoneId: 'America/New_York', locale: 'en-US', colorScheme: 'dark'
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2027-01-20T14:00:00-05:00'));
    await page.goto(base);
    await page.locator('#github:not([hidden])').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(async () => {
      const step = Math.max(200, Math.floor(innerHeight * .8));
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
        scrollTo(0, y);
        await new Promise(resolve => setTimeout(resolve, 120));
      }
      scrollTo(0, 0);
    });
    await page.waitForTimeout(7000);
    await page.evaluate(() => {
      for (const video of document.querySelectorAll('video')) {
        try { video.pause(); video.currentTime = 0; } catch (_) { /* not loaded */ }
      }
    });
    await page.waitForTimeout(300);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('.xr-label, .xr-control:visible').count(), 0);
    await page.screenshot({ path: shots && shots + '/' + device + '-normal.png' || undefined });
    // Compare the full normal page with the stored baseline, reporting differing pixels.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const normal = await page.screenshot({ fullPage: true, animations: 'disabled' });
    const baseline = readFileSync(new URL('../visual-baseline/' + device + '/home.png', import.meta.url));
    const diff = await page.evaluate(async ([a, b]) => {
      const load = s => new Promise((resolve, reject) => {
        const im = new Image(); im.onload = () => resolve(im); im.onerror = reject;
        im.src = 'data:image/png;base64,' + s;
      });
      const [x, y] = await Promise.all([load(a), load(b)]);
      if (x.width !== y.width || x.height !== y.height) return { actual: [x.width,x.height], baseline: [y.width,y.height] };
      const c = document.createElement('canvas'); c.width = x.width; c.height = x.height;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(x,0,0); const p = ctx.getImageData(0,0,c.width,c.height).data;
      ctx.drawImage(y,0,0); const q = ctx.getImageData(0,0,c.width,c.height).data;
      let count = 0; for (let i = 0; i < p.length; i += 4)
        if (p[i] !== q[i] || p[i+1] !== q[i+1] || p[i+2] !== q[i+2] || p[i+3] !== q[i+3]) count++;
      return { width: c.width, height: c.height, differentPixels: count, totalPixels: c.width*c.height };
    }, [normal.toString('base64'), baseline.toString('base64')]);
    console.log(device, 'baseline comparison', diff);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (device === 'desktop') {
      await page.keyboard.press('Control+k');
      await page.locator('#cmdk-input').fill('X-ray');
      await page.keyboard.press('Enter');
    } else {
      await page.locator('.term-btn').click();
      await page.locator('.term input').fill('xray on');
      await page.locator('.term input').press('Enter');
    }
    await page.locator('.xr-control:visible').waitFor();
    assert.equal(await page.locator('.xr-label').count(), 8);
    for (const dismiss of await page.locator('.x-toast .x-close').all()) await dismiss.click();
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: shots && shots + '/' + device + '-xray.png' || undefined });
    const label = page.locator('.xr-label').first();
    await label.focus();
    await page.keyboard.press('Enter');
    const dialog = page.locator('.xr-dialog[open]');
    await dialog.waitFor();
    await dialog.locator('summary').click();
    assert.equal(await dialog.locator('details').evaluate(e => e.open), true);
    const box = await dialog.boundingBox();
    assert(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1);
    await page.screenshot({ path: shots && shots + '/' + device + '-details.png' || undefined });
    await page.keyboard.press('Escape');
    assert.equal(await label.evaluate(e => document.activeElement === e), true);
    for (const button of await page.locator('.xr-label').all()) {
      if (device === 'mobile') await button.tap(); else await button.click();
      await dialog.waitFor();
      assert(await dialog.locator('.xr-source').textContent());
      await page.keyboard.press('Escape');
    }
    if (device === 'desktop') {
      for (const breakpoint of [900, 760, 640]) {
        await page.setViewportSize({ width: breakpoint, height });
        await label.click();
        const bounds = await dialog.boundingBox();
        assert(bounds && bounds.x >= 0 && bounds.x + bounds.width <= breakpoint + 1);
        await page.keyboard.press('Escape');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      }
      await page.setViewportSize({ width, height });
    }
    await page.reload();
    await page.locator('.xr-control:visible').waitFor();
    if (device === 'mobile') await page.locator('.xr-control').tap();
    else await page.locator('.xr-control').click();
    assert.equal(await page.locator('.xr-label').count(), 0);
    await page.reload();
    assert.equal(await page.locator('.xr-label').count(), 0);
    // Existing dialogs and disclosures remain usable after switching off.
    await page.locator('#contact-open').click();
    await page.locator('#contact-box[open]').waitFor();
    await page.keyboard.press('Escape');
    if (device === 'desktop') {
      await page.keyboard.press('Control+k');
      await page.locator('#cmdk-input').fill('Work');
      await page.keyboard.press('Escape');
      await page.keyboard.press('`');
      await page.locator('.term[open]').waitFor();
      await page.keyboard.press('Escape');
    }
    assert.deepEqual(errors, []);
    await context.close();
    console.log(device, 'interaction checks passed');
  }
} finally { await browser.close(); }
