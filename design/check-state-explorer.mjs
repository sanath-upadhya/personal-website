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
  ['texas-holdem-poker', 'holdem', ['hand', 'recovery']],
  ['churn-of-ages', 'churn', ['treasure', 'rope', 'camp', 'raid']]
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
    for (const [slug, key, views] of projects) {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.clock.setFixedTime(new Date('2027-01-20T14:00:00-05:00'));
      await page.goto(base + '/projects/' + slug + '/');
      const explorer = page.locator('[data-state-explorer="' + key + '"]');
      await explorer.waitFor();
      const data = await page.evaluate(k => window.stateExplorerExamples[k], key);
      const nodes = explorer.locator('.se-node');
      const detail = explorer.locator('.se-detail');
      const activate = async locator => mobile ? locator.tap() : locator.click();
      assert.equal(data.views.length, views.length);
      for (const [index, [id, label, graph]] of data.views.entries()) {
        assert.equal(id, views[index]);
        await activate(explorer.getByRole('button', { name: label, exact: true }));
        assert.equal(await detail.locator('h3').innerText(), graph.states.find(s => s.id === graph.initial).label);
        assert.equal(await nodes.count(), graph.states.length);
        assert.equal(await explorer.locator('.se-canvas > svg > path').count() >= graph.edges.length, true);
        if (shots && ['desktop', 'mobile'].includes(device) && [views[0], views[1]].includes(id)) {
          await explorer.screenshot({ path: shots + '/' + slug + '-' + id + '-' + device + '.png', animations: 'disabled' });
        }
        for (const [i, state] of graph.states.entries()) {
          await activate(nodes.nth(i));
          assert.equal(await nodes.nth(i).getAttribute('aria-pressed'), 'true');
          assert.equal(await explorer.locator('.se-node[aria-pressed="true"]').count(), 1);
          assert.equal(await detail.locator('h3').innerText(), state.label);
          const outgoing = graph.edges.filter(e => e.from === state.id);
          assert.equal(await detail.locator('.se-go').count(), outgoing.length);
          assert.equal(await explorer.locator('.se-next').count(), new Set(outgoing.map(e => e.to)).size);
          for (const [j, edge] of outgoing.entries()) {
            const go = detail.locator('.se-go').nth(j);
            assert.ok((await go.innerText()).includes(edge.condition));
            await activate(go);
            assert.equal(await detail.locator('h3').innerText(), graph.states.find(s => s.id === edge.to).label);
            assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('se-node')), true);
            await activate(nodes.nth(i));
          }
        }
        for (const [pathIndex, [, path]] of graph.paths.entries()) {
          const pathPicker = explorer.locator('.se-path-picker');
          await pathPicker.locator('.se-picker-trigger').click();
          await pathPicker.locator('[data-value="' + pathIndex + '"]').click();
          for (const [i, stateId] of path.entries()) {
            assert.equal(await detail.locator('h3').innerText(), graph.states.find(s => s.id === stateId).label);
            if (i < path.length - 1) await activate(explorer.getByRole('button', { name: 'Next', exact: true }));
          }
          assert.equal(await explorer.getByRole('button', { name: 'Next', exact: true }).isDisabled(), true);
          await activate(explorer.getByRole('button', { name: 'Previous', exact: true }));
        }
      }
      if (key === 'holdem') {
        await activate(explorer.getByRole('button', { name: 'Hand lifecycle', exact: true }));
        await activate(explorer.getByRole('button', { name: 'Flop', exact: true }));
        const decision = detail.locator('.se-picker');
        const chooseDecision = async key => {
          await decision.locator('.se-picker-trigger').click();
          await decision.locator('[data-value="' + key + '"]').click();
        };
        await decision.locator('.se-picker-trigger').focus();
        await page.keyboard.press('Enter');
        assert.equal(await decision.locator('.se-picker-options').isVisible(), true);
        await page.keyboard.press('Escape');
        assert.equal(await decision.locator('.se-picker-options').isVisible(), false);
        assert.equal(await decision.locator('.se-picker-trigger').evaluate(el => el === document.activeElement), true);
        await chooseDecision('open');
        await activate(detail.getByRole('button', { name: 'Bet', exact: true }));
        assert.match(await detail.locator('.se-action-result').innerText(), /bet sets/i);
        await chooseDecision('short');
        assert.equal(await detail.getByRole('button', { name: 'Raise', exact: true }).count(), 0);
        await activate(detail.getByRole('button', { name: 'Call', exact: true }));
        assert.match(await detail.locator('.se-action-result').innerText(), /amount owed/i);
        await chooseDecision('facing');
        await activate(detail.getByRole('button', { name: 'Raise', exact: true }));
        await activate(detail.getByRole('button', { name: 'Fold', exact: true }));
        await activate(detail.getByRole('button', { name: 'All-in', exact: true }));
      }
      await nodes.first().focus();
      await page.keyboard.press('Enter');
      assert.equal(await nodes.first().getAttribute('aria-pressed'), 'true');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await nodes.last().focus();
      await page.keyboard.press('Space');
      assert.equal(await nodes.last().getAttribute('aria-pressed'), 'true');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.equal(await page.locator('footer#contact').count(), 1);
      assert.deepEqual(errors, []);
      await page.close();
      const noJs = await browser.newContext({ viewport: { width, height }, javaScriptEnabled: false });
      const fallback = await noJs.newPage();
      await fallback.goto(base + '/projects/' + slug + '/');
      assert.equal(await fallback.locator('[data-state-explorer]').isVisible(), false);
      assert.ok((await fallback.locator('section[aria-labelledby="state-explorer-title"]').innerText()).includes('Explore fixed') ||
        (await fallback.locator('section[aria-labelledby="state-explorer-title"]').innerText()).includes('Explore a fixed'));
      assert.match(await fallback.content(), /<noscript><p>/);
      await noJs.close();
    }
    await context.close();
    console.log(device + ' OK');
  }
} finally {
  await browser.close();
}
