// Optional Playwright checks using the setup in visual-baseline/README.md.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const shots = process.env.SHOTS_DIR;
const before = process.env.BEFORE_URL;
if (shots) mkdirSync(shots, { recursive: true });
const projects = ['texas-holdem-poker', 'churn-of-ages', 'ai-agents'];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const [width, height] of [[1440,900],[390,844],[900,900],[760,900],[640,900]]) {
    for (const reducedMotion of ['no-preference','reduce']) {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion,
        hasTouch: width === 390, isMobile: width === 390, timezoneId: 'America/New_York' });
      const page = await context.newPage();
      await page.clock.setFixedTime(new Date('2027-01-20T14:00:00-05:00'));
      for (const slug of [...projects, 'readme']) {
        const path = slug === 'readme' ? '/readme/' : '/projects/' + slug + '/';
        await page.goto(base + path);
        await page.evaluate(() => document.fonts.ready);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' overflow');
        assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), 'https://sanathupadhya.com' + path);
        await page.waitForFunction(() => !!window.siteXray);
        const targets = await page.evaluate(() => window.xrayPageAnnotations.map(x => ({
          target: x.target, count: document.querySelectorAll(x.target).length
        })));
        assert(targets.every(x => x.count === 1), path + ' annotation targets');
        const headings = await page.evaluate(() => window.xrayPageAnnotations
          .filter(x => x.target === '#decision-log' || location.pathname === '/readme/' && x.target !== '#contact')
          .map(x => document.querySelector(x.target)?.querySelector('h2')?.textContent.trim()));
        const expectedHeadings = slug === 'readme'
          ? ['Code reviews','Testing and verification','Blameless post-mortems',
             'Simplicity and architecture','Documentation and AI-assisted development']
          : ['Why this choice?'];
        assert.deepEqual(headings, expectedHeadings, path + ' annotation headings');
        await page.evaluate(() => siteXray.enable());
        assert.equal(await page.locator('.xr-label').count(), targets.length, path);
        await page.evaluate(() => siteXray.toggle());
        if (slug !== 'readme') {
          const records = page.locator('#decision-log details');
          assert.equal(await records.count(), 3);
          for (const record of await records.all()) {
            assert.deepEqual(await record.locator('dt').allTextContents(), ['Context','Decision','Alternative','Trade-off']);
            const summary = record.locator('summary');
            await summary.focus();
            await page.keyboard.press('Enter');
            assert(await record.evaluate(e => e.open));
            await page.keyboard.press('Space');
            assert(!(await record.evaluate(e => e.open)));
            if (width === 390) {
              await summary.tap();
              assert(await record.evaluate(e => e.open));
              await summary.tap();
            }
          }
          if (slug !== 'ai-agents') {
            assert(await page.locator('.se-explorer').count());
            await page.locator('.se-explorer button').first().click();
          }
        } else {
          assert.equal(await page.title(), 'My Engineering Principles | Sanath Upadhya');
          assert.equal(await page.locator('main > section').count(), 6);
        }
        if (shots && reducedMotion === 'no-preference' && [1440,390].includes(width)) {
          const device = width === 1440 ? 'desktop' : 'mobile';
          if (slug !== 'readme') {
            await page.locator('#decision-log details').first().locator('summary').click();
            await page.locator('#decision-log').screenshot({ path: shots + '/' + device + '-' + slug + '-after.png', animations: 'disabled' });
          } else {
            await page.locator('main').screenshot({ path: shots + '/' + device + '-readme-after.png', animations: 'disabled' });
          }
          if (before && slug !== 'readme') {
            await page.goto(before + path);
            await page.getByRole('heading', { name: 'What took the most thought' }).locator('..').screenshot({
              path: shots + '/' + device + '-' + slug + '-before.png', animations: 'disabled'
            });
          }
        }
      }
      await page.goto(base + '/readme/');
      await page.keyboard.press('Control+k');
      await page.locator('#cmdk-input').fill('engineering readme');
      assert(await page.getByRole('option', { name: /My Engineering Principles/ }).count());
      await page.keyboard.press('Escape');
      await page.keyboard.press('Backquote');
      assert(await page.locator('.term').isVisible());
      await page.keyboard.press('Escape');
      await page.getByText('Send me a message', { exact: true }).first().click();
      assert(await page.locator('.contact-box[open]').count());
      await context.close();
    }
    console.log(width, 'passed');
  }
  const noScript = await browser.newContext({ javaScriptEnabled: false });
  const page = await noScript.newPage();
  for (const slug of projects) {
    await page.goto(base + '/projects/' + slug + '/');
    await page.locator('.dl-record summary').first().click();
    assert(await page.locator('.dl-record').first().evaluate(e => e.open));
  }
  await noScript.close();
  console.log('Native disclosures without JavaScript passed');
} finally {
  await browser.close();
}
