// Check the intended sections on the two project write-ups.
// Uses the Playwright setup in visual-baseline/README.md.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
try {
  for (const [path, overview, diagram] of [
    ['/projects/texas-holdem-poker/', 'A full poker site, not just a table', 'Two servers share the tables'],
    ['/projects/churn-of-ages/', 'Build, pull the rope, raid', 'One set of rules decides everything']
  ]) {
    const page = await browser.newPage();
    await page.goto(base + path);
    await page.waitForFunction(() => !!window.siteXray);
    const expected = [
      [path.includes('churn') ? 'Game overview' : 'Poker overview', overview],
      [path.includes('churn') ? 'Rules diagram' : 'Server diagram', diagram],
      ['State explorer', 'Interactive state explorer'],
      ['Implementation notes', 'What took the most thought'],
      ['Decision log', 'Why this choice?'],
      ['Post-mortem', 'A production lesson']
    ];
    const targets = await page.evaluate(() => window.xrayPageAnnotations.slice(0, -1)
      .map(({ label, target }) => {
        const matches = document.querySelectorAll(target);
        return [label, matches.length, matches[0]?.querySelector('h2')?.textContent.trim()];
      }));
    assert.deepEqual(targets, expected.map(([label, heading]) => [label, 1, heading]), path);
    await page.evaluate(() => siteXray.enable());
    for (const [label, heading] of expected) {
      const section = page.locator('main > section').filter({
        has: page.getByRole('heading', { name: heading, exact: true })
      });
      const button = section.locator('.xr-label').filter({ hasText: label });
      assert.equal(await button.count(), 1, path + ' ' + label);
      await button.click();
      assert.equal(await page.locator('.xr-dialog[open] h2').innerText(), label);
      await page.keyboard.press('Escape');
    }
    await page.close();
    console.log(path, 'section annotations passed');
  }
} finally {
  await browser.close();
}
