import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';

test('every built-in example fails, shrinks, and passes its control', async () => {
  const browser = await ({ chromium, firefox, webkit }[process.env.BROWSER || 'chromium']).launch({ executablePath: process.env.PEEL_BROWSER });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ path: 'src/engine.js' });
    await page.addScriptTag({ path: 'src/examples.js' });
    const cases = await page.evaluate(() => PeelExamples);
    for (const sample of cases) {
      const r = await page.evaluate(spec => PeelCSS.reduce(spec), sample);
      assert.equal(r.verified, true);
      assert.ok(r.after.bytes < r.before.bytes / 2, sample.id);
      assert.equal(r.after.control.amount, 0);
      assert.equal(r.after.fail.amount, r.before.fail.amount);
      if (sample.id === 'ticket') assert.equal(r.after.fail.amount, 42);
      console.info(sample.id, r.before.bytes, '→', r.after.bytes, r.after.fail.amount, 'at', sample.width, 'px');
    }
  } finally { await browser.close(); }
});
