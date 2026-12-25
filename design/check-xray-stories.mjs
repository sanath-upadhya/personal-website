// Check About's pinned illustrations with the optional toolbar visible.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const base = process.env.BASE_URL || 'http://127.0.0.1:8765';
const shots = process.env.XRAY_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
try {
  for (const [device,width,height] of [['desktop',1440,900],['tablet',760,900],['mobile',390,844]]) {
    const context = await browser.newContext({ viewport:{width,height}, isMobile:device==='mobile',
      hasTouch:device==='mobile', reducedMotion:'no-preference' });
    await context.addInitScript(() => sessionStorage.setItem('quiet', '1'));
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2027-01-20T14:00:00-05:00'));
    await page.goto(base + '/about/');
    await page.waitForFunction(() => !!window.siteXray);
    for (const enabled of [false,true]) {
      await page.evaluate(on => on ? siteXray.enable() : siteXray.enabled && siteXray.toggle(), enabled);
      for (const [name, section, pinned] of [['trip','.trip','.trip .pic'],['trek','.trek','.trek .stage']]) {
        await page.locator(section).evaluate(el => {
          const r = el.getBoundingClientRect();
          scrollTo({ top: scrollY + r.top + r.height * .3, behavior:'instant' });
        });
        if (name === 'trek') await page.locator('.trek.live .walked').waitFor();
        await page.waitForTimeout(200);
        const rects = await page.evaluate(sel => {
          const rect = el => el ? el.getBoundingClientRect().toJSON() : null;
          return { pinned:rect(document.querySelector(sel)), toolbar:rect(document.querySelector('.xr-toolbar:not([hidden])')) };
        }, pinned);
        assert(rects.pinned, name);
        if (enabled) {
          assert(rects.toolbar && rects.pinned.top >= rects.toolbar.bottom - 1,
            device + ' ' + name + ' stays below toolbar ' + JSON.stringify(rects));
          assert(rects.pinned.bottom <= height + 1, device + ' ' + name + ' fits viewport');
          if (shots && device !== 'tablet') await page.screenshot({ path:shots + '/' + device + '-' + name + '.png' });
        }
      }
    }
    await page.emulateMedia({ reducedMotion:'reduce' });
    await page.locator('.trek.live').waitFor({ state:'detached' });
    assert.equal(await page.locator('.trip .pic').evaluate(el => getComputedStyle(el).position), 'static');
    assert.equal(await page.locator('.trek.live').count(), 0);
    await context.close();
    console.log(device, 'About stories passed');
  }
} finally { await browser.close(); }
