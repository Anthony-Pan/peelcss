// Optional exhaustive tests. The quick suite is still available via npm test.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import { cases } from './fixtures/layouts.mjs';

const engine = process.env.BROWSER || 'chromium';
let browser, api, original, exported;

before(async () => {
  browser = await { chromium, firefox, webkit }[engine].launch({ executablePath: process.env.PEEL_BROWSER });
  const context = await browser.newContext({ offline: true });
  [api, original, exported] = await Promise.all([context.newPage(), context.newPage(), context.newPage()]);
  await api.addScriptTag({ path: 'src/engine.js' });
  console.info(engine, browser.version());
});
after(() => browser?.close());

// Measure top-level pages independently. This code does not call the reducer's
// own analysis helpers or reuse its frames, normalized input or output metrics.
async function measure(page, spec, width) {
  await page.setViewportSize({ width, height: 800 });
  return page.evaluate(({ kind, target, peer }) => {
    const node = target ? document.querySelector(target) : document.documentElement;
    const { width, height } = node.getBoundingClientRect();
    if (!width || !height) throw new Error('Missing target box');
    switch (kind) {
      case 'overflow-x': return node.scrollWidth - node.clientWidth;
      case 'overflow-y': return node.scrollHeight - node.clientHeight;
      case 'overlap': {
        const a = node.getBoundingClientRect();
        const b = document.querySelector(peer).getBoundingClientRect();
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        return x <= 0 || y <= 0 ? 0 : [x, y];
      }
      case 'wrap': {
        // Both wrapping fixtures use a single text node and constant line height.
        const r = document.createRange();
        r.selectNodeContents(node);
        const tops = [...r.getClientRects()].filter(rect => rect.width && rect.height).map(rect => Math.round(rect.top));
        return new Set(tops).size - 1;
      }
      default: throw new Error('Unsupported fixture');
    }
  }, spec);
}

for (const spec of cases) {
  test(spec.id + ' matches at all 321 widths', async () => {
    const raw = '<!doctype html><meta charset="utf-8"><style>' + spec.css + '</style><body>' + spec.html + '</body>';
    await original.setContent(raw);
    assert.notDeepEqual(await measure(original, spec, spec.width), 0, 'fixture must fail');
    assert.equal(await measure(original, spec, spec.control), 0, 'fixture must pass at control');

    const result = await api.evaluate(async spec => {
      const { document, before, after, range } = await window.PeelCSS.reduce(spec);
      return {
        document, original: before.bytes, reduced: after.bytes, from: range.from, to: range.to,
        amounts: range.reduced.map(row => row.amount)
      };
    }, spec);
    assert.ok(result.reduced < result.original);
    assert.deepEqual([result.from, result.to, result.amounts.length], [320, 640, 321]);
    await exported.setContent(result.document);
    for (let width = 320; width <= 640; width++) {
      const [source, output] = await Promise.all([measure(original, spec, width), measure(exported, spec, width)]);
      assert.deepEqual(output, source, 'standalone result at ' + width + 'px');
      const expected = Array.isArray(source) ? source[0] * source[1] : source;
      assert.equal(result.amounts[width - 320], expected, 'recorded value at ' + width + 'px');
    }
  });
}
