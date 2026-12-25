// Optional browser check. Use the Playwright setup in visual-baseline/README.md.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const shots = process.env.SE_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const projects = [
  { slug: 'texas-holdem-poker', key: 'holdem', initial: 'Pre-flop',
    labels: ['Pre-flop', 'Flop', 'Turn', 'River', 'Showdown', 'Hand complete'] },
  { slug: 'churn-of-ages', key: 'churn', initial: 'No field',
    labels: ['No field', 'Building', 'Level 1', 'Upgrading', 'Level 2'] }
];
try {
  for (const [device, width, height] of [
    ['desktop', 1440, 900], ['mobile', 390, 844], ['break900', 900, 900],
    ['break760', 760, 900], ['break640', 640, 900]
  ]) {
    const mobile = device === 'mobile';
    const context = await browser.newContext({
      viewport: { width, height }, isMobile: mobile, hasTouch: mobile,
      deviceScaleFactor: 1, timezoneId: 'America/New_York', locale: 'en-US'
    });
    for (const project of projects) {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.clock.setFixedTime(new Date('2027-01-20T14:00:00-05:00'));
      await page.goto(base + '/projects/' + project.slug + '/');
      const explorer = page.locator('[data-state-explorer="' + project.key + '"]');
      await explorer.waitFor();
      const nodes = explorer.locator('.se-node');
      const detail = explorer.locator('.se-detail');
      const data = await page.evaluate(key => window.stateExplorerExamples[key], project.key);
      assert.equal(await detail.locator('h3').innerText(), project.initial);
      assert.equal(await nodes.count(), project.labels.length);
      assert.equal(await explorer.locator('.se-node[aria-pressed="true"]').count(), 1);
      if (shots && ['desktop', 'mobile'].includes(device)) {
        await explorer.locator('..').locator('..').evaluate(el =>
          window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 80, behavior: 'instant' }));
        await page.screenshot({ path: shots + '/' + project.slug + '-' + device + '.png', animations: 'disabled' });
      }
      for (const state of data.states) {
        const node = nodes.nth(data.states.indexOf(state));
        if (mobile) await node.tap(); else await node.click();
        assert.equal(await node.getAttribute('aria-pressed'), 'true');
        assert.equal(await explorer.locator('.se-node[aria-pressed="true"]').count(), 1);
        assert.equal(await detail.locator('h3').innerText(), state.label);
        assert.equal(await detail.locator('p').first().innerText(), state.description);
        assert.equal(await explorer.locator('.se-next').count(), state.next.length);
        assert.equal(await detail.locator('li').count(), state.next.length);
        for (const [target, condition] of state.next) {
          const targetState = data.states.find(s => s.id === target);
          assert.ok(targetState, 'Missing transition target');
          const go = detail.getByRole('button', { name: 'Go to ' + targetState.label, exact: true });
          assert.ok((await go.locator('..').innerText()).includes(condition));
          if (mobile) await go.tap(); else await go.click();
          assert.equal(await detail.locator('h3').innerText(), targetState.label);
          assert.equal(await page.evaluate(() => document.activeElement?.className.includes('se-node')), true);
          if (mobile) await node.tap(); else await node.click();
        }
      }
      if (project.key === 'holdem') {
        for (const id of ['pre', 'flop', 'turn', 'river']) {
          assert.ok(data.states.find(s => s.id === id).next.some(([target]) => target === 'done'));
        }
        for (const id of ['pre', 'flop', 'turn']) {
          assert.ok(data.states.find(s => s.id === id).next.some(([target]) => target === 'show'));
        }
      } else {
        assert.match(data.states.find(s => s.id === 'building').next[0][1], /settles.*finish time/i);
      }
      await nodes.first().focus();
      await page.keyboard.press('Enter');
      assert.equal(await nodes.first().getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('se-node')), true);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await nodes.last().focus();
      await page.keyboard.press('Space');
      assert.equal(await detail.locator('h3').innerText(), project.labels.at(-1));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.equal(await page.locator('footer#contact').count(), 1);
      if (device === 'desktop') {
        await page.keyboard.press('Control+k');
        await page.locator('dialog.cmdk[open]').waitFor();
        await page.keyboard.press('Escape');
        await page.locator('.term-btn').click();
        await page.locator('dialog.term[open]').waitFor();
        await page.keyboard.press('Escape');
        await page.locator('#contact-open').click();
        await page.locator('#contact-box[open]').waitFor();
        await page.keyboard.press('Escape');
      }
      assert.deepEqual(errors, []);
      await page.close();
      const noJs = await browser.newContext({ viewport: { width, height }, javaScriptEnabled: false });
      const fallback = await noJs.newPage();
      await fallback.goto(base + '/projects/' + project.slug + '/');
      assert.equal(await fallback.locator('[data-state-explorer]').isVisible(), false);
      assert.ok((await fallback.locator('section[aria-labelledby="state-explorer-title"]').innerText()).includes('Explore a fixed illustration'));
      const html = await fallback.content();
      assert.match(html, /<noscript><p>/);
      await noJs.close();
    }
    await context.close();
    console.log(device + ' OK');
  }
} finally {
  await browser.close();
}
