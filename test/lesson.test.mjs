import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';

test('the five-pixel lesson measures the rendered boxes and restores the missing rule', async () => {
  const browser = await { chromium, firefox, webkit }[process.env.BROWSER || 'chromium'].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 760 }, locale: 'en-US' });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    if (!process.env.PEEL_LESSON) await page.context().setOffline(true);
    await page.goto(process.env.PEEL_LESSON || new URL('../docs/five-pixels.html', import.meta.url).href);
    page.setDefaultTimeout(3500);
    const slider = page.locator('#viewport');
    assert.equal(await slider.inputValue(), '503');
    for (const restored of [false, true]) {
      if (restored) await page.click('#keep');
      for (const w of [390, 449, 450, 500, 501, 502, 503, 504, 505, 506, 768]) {
        await slider.fill(String(w));
        const excess = await page.locator('.tray').evaluateAll(nodes => nodes.map(el => el.scrollWidth - el.clientWidth));
        const normal = Math.max(0, 450 - w);
        const full = w >= 501 && w <= 505 ? 560 - w : normal;
        assert.deepEqual(excess, [full, restored ? full : normal], 'overflow at ' + w);
        assert.equal(await page.locator('#difference').isVisible(), !restored && full !== normal);
      }
    }
    await page.click('#widths button[value="503"]');
    await page.click('#keep');
    assert.equal(await slider.inputValue(), '503');
    assert.equal(await page.locator('#difference').isVisible(), true);
    assert.match(await page.innerText('#original output'), /57px/);
    assert.match(await page.innerText('#reduced output'), /Fits/);
    await page.click('#language');
    assert.match(await page.innerText('h1'), /像素/);
    for (const width of [320, 384, 640, 900, 1440]) {
      await page.setViewportSize({ width, height: 820 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page at ' + width);
    }
    const url = new URL(page.url());
    for (const lang of ['zh', 'en']) {
      url.searchParams.set('lang', lang);
      await page.goto(url.href);
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      const tool = new URL(await page.locator('#tool').getAttribute('href'));
      assert.equal(tool.searchParams.get('lang'), lang);
      assert.equal(tool.searchParams.get('example'), 'breakpoints');
      assert.match(await page.innerText('#original output'), /57px/);
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
