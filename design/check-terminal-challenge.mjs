// Local browser check. Uses the Playwright setup in visual-baseline/README.md.
// Set BASE_URL, CHROMIUM_PATH and optionally CHALLENGE_SHOTS to save screenshots.
// BEFORE_URL may point at a local copy of the site before this change.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const shots = process.env.CHALLENGE_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });

try {
  for (const [device, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const context = await browser.newContext({
        viewport: { width, height }, deviceScaleFactor: 1, isMobile: device === 'mobile',
        hasTouch: device === 'mobile', reducedMotion, timezoneId: 'America/New_York',
        locale: 'en-US', colorScheme: 'dark',
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.clock.setFixedTime(new Date('2027-01-20T14:00:00-05:00'));
      if (shots && process.env.BEFORE_URL && reducedMotion === 'no-preference') {
        await page.goto(process.env.BEFORE_URL);
        await page.locator('.term-btn').click();
        await page.screenshot({ path: shots + '/' + device + '-before.png', animations: 'disabled' });
      }
      await page.goto(base);
      await page.locator('.term-btn').click();
      const dialog = page.locator('.term[open]');
      const input = dialog.locator('input');
      const output = dialog.locator('.term-out');
      const submit = async (text) => {
        await input.fill(text);
        if (device === 'mobile') await dialog.locator('.term-go').tap();
        else await input.press('Enter');
      };
      const last = () => output.locator('.term-block').last().innerText();
      await submit('challenge');
      assert.match(await last(), /Round 1 of 3/);
      if (shots && reducedMotion === 'no-preference') {
        await page.screenshot({ path: shots + '/' + device + '-after.png', animations: 'disabled' });
      }
      await submit('challenge exit');
      await submit('help');
      assert.match(await last(), /challenge/);
      if (device === 'desktop') {
        await input.fill('cha');
        await input.press('Tab');
        assert.equal(await input.inputValue(), 'challenge');
        await input.press('Enter');
      } else {
        await dialog.locator('.term-chips button').filter({ hasText: /^challenge$/ }).tap();
      }
      assert.match(await last(), /Round 1 of 3/);
      await submit('wrong');
      assert.match(await last(), /Not quite/);
      await submit(' HINT ');
      assert.match(await last(), /help/);
      await submit('challenge');
      assert.match(await last(), /already in progress/);
      if (device === 'mobile') {
        await submit('hint');
        await output.locator('.term-block').last().getByRole('button', { name: 'help' }).tap();
      } else await submit(' HeLP ');
      assert.match(await last(), /Round 2 of 3/);
      if (device === 'mobile') await dialog.locator('.term-chips button').filter({ hasText: /^projects$/ }).tap();
      else await submit('projects');
      assert.match(await last(), /Round 3 of 3/);
      await dialog.getByRole('button', { name: 'Close the terminal' }).click();
      await page.locator('.term-btn').click();
      assert.match(await last(), /Round 3 of 3/);
      await submit('contact');
      assert.match(await last(), /Not quite/);
      await submit('resume');
      await page.waitForTimeout(550); // Normal navigation is delayed by 450 ms.
      assert.equal(page.url().replace(/\/$/, ''), base.replace(/\/$/, ''));
      assert.equal(await dialog.count(), 1);
      await submit('xray off');
      assert.match(await last(), /Not quite/);
      if (device === 'mobile') {
        await submit('hint');
        await output.locator('.term-block').last().getByRole('button', { name: 'xray' }).tap();
      } else await submit(' XrAy ');
      assert.match(await last(), /Challenge complete/);
      assert.equal(page.url().replace(/\/$/, ''), base.replace(/\/$/, ''));
      assert.equal(await page.evaluate(() => window.siteXray.enabled), false);
      assert.equal(await dialog.count(), 1);
      await submit('projects');
      assert.match(await last(), /texas-holdem-poker/);
      await submit('challenge');
      await submit('exit');
      assert.match(await last(), /Not quite/);
      await submit(' CHALLENGE   EXIT ');
      assert.match(await last(), /Challenge ended/);
      await submit('help');
      assert.match(await last(), /what you can type here|challenge/);
      if (device === 'desktop') {
        await input.press('ArrowUp');
        assert.equal(await input.inputValue(), 'help');
        await input.press('Escape');
        await page.locator('.term[open]').waitFor({ state: 'detached' });
        await page.keyboard.press('`');
        await dialog.waitFor();
      }
      await submit('xray');
      await page.locator('.xr-control:visible').waitFor();
      assert.equal(await page.evaluate(() => window.siteXray.enabled), true);
      assert.equal(await page.locator('.term[open]').count(), 0);
      await page.locator('.xr-control').click();
      assert.equal(await page.evaluate(() => window.siteXray.enabled), false);
      if (device === 'desktop' && reducedMotion === 'reduce') {
        await page.locator('.term-btn').click();
        for (const size of [900, 760, 640]) {
          await page.setViewportSize({ width: size, height });
          const box = await dialog.boundingBox();
          assert(box && box.x >= 0 && box.x + box.width <= size + 1);
        }
        await input.fill('');
        await input.press('Shift+Tab');
        assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'BUTTON');
        await page.setViewportSize({ width, height });
        await submit('challenge');
        await page.evaluate(() => sessionStorage.setItem('quiet', '1'));
        await page.reload();
        assert.equal(await page.locator('.term-btn').count(), 0);
        await page.evaluate(() => window.openTerminal());
        await submit('hint');
        assert.match(await last(), /Start challenge/);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepEqual(errors, []);
      await context.close();
      console.log(device, reducedMotion, 'challenge checks passed');
    }
  }
} finally {
  await browser.close();
}
