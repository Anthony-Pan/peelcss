import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';

let browser, page;
before(async () => {
  const engine = { chromium, firefox, webkit }[process.env.BROWSER || 'chromium'];
  browser = await engine.launch({ executablePath: process.env.PEEL_BROWSER || undefined });
  page = await browser.newPage();
  await page.setContent('<!doctype html><meta charset="utf-8">');
  await page.addScriptTag({ path: 'src/engine.js' });
});
after(async () => browser?.close());

const reduce = (spec) => page.evaluate(spec => window.PeelCSS.reduce(spec), spec);

test('shrinks a component and reproduces the same overflow at the specified widths in a fresh page', async () => {
  const result = await reduce({
    html: '<h1>Remove me</h1><div class="strip"><div class="tile">Text</div></div><footer>Footer</footer>',
    css: 'body {margin:0} h1 {color: red} .tile {width: 412px; height: 23px; background: navy} .strip {display: block; color: blue}',
    target: '.strip', kind: 'overflow-x', width: 390, control: 768
  });
  assert.equal(result.before.fail.amount, 22);
  assert.equal(result.after.fail.amount, 22);
  assert.equal(result.after.control.amount, 0);
  assert.ok(result.after.bytes < result.before.bytes);
  assert.doesNotMatch(result.html, /h1|footer/);
  assert.doesNotMatch(result.css, /color|background/);
  assert.match(result.css, /412px/);

  const clean = await browser.newPage();
  try {
    await clean.setContent(result.document);
    for (const [width, expected] of [[390, 22], [768, 0]]) {
      await clean.setViewportSize({ width, height: 800 });
      const actual = await clean.locator('.strip').evaluate(el => el.scrollWidth - el.clientWidth);
      assert.equal(actual, expected);
    }
  } finally { await clean.close(); }
});

test('refuses ambiguous, invalid or absent targets and contradictory widths', async () => {
  const base = { html: '<div class="item"><p>Hi</p></div><div></div>', css: 'p{width:540px}', width: 390 };
  await assert.rejects(reduce({ ...base, target: 'div' }), /matches 2/);
  await assert.rejects(reduce({ ...base, target: '.none' }), /not found/);
  await assert.rejects(reduce({ ...base, target: '[' }), /Invalid selector/);
  await assert.rejects(reduce({ ...base, target: 'p' }), /No horizontal overflow/);
  await assert.rejects(reduce({ ...base, target: '.item', control: 410 }), /also fails/);
  await assert.rejects(reduce({ ...base, width: '300px' }), /Width/);
  await assert.rejects(reduce({ ...base, kind: 'other' }), /Unknown/);
  assert.equal(await page.locator('iframe').count(), 0);
});

test('keeps the intersection rectangle of two boxes, and a passing media query', async () => {
  const r = await reduce({
    kind: 'overlap', target: '#first', peer: '#second', width: 320, control: 800,
    html: '<section id="first"></section><aside id="second"></aside>',
    css: 'section,aside{width:100px;height:40px} @media(max-width:400px){aside {margin:-15px 0 0 60px; color: red}}'
  });
  assert.equal(r.after.fail.amount, 600);
  assert.equal(r.after.fail.x, 40);
  assert.equal(r.after.fail.y, 15);
  assert.equal(r.after.control.amount, 0);
  assert.doesNotMatch(r.css, /color/);
  assert.match(r.css, /@media/);
});

test('distinguishes vertical overflow and text lines from page overflow', async () => {
  const base = { target: '.label', html: '<div class="label">Open file</div>', width: 320, control: 640,
    css: '.label{font: 20px/24px monospace; height:24px} @media(max-width:480px){.label{width:6ch}}' };
  const y = await reduce({ ...base, kind: 'overflow-y' });
  assert.equal(y.after.fail.amount, 24);
  assert.equal(y.after.control.amount, 0);
  const wrapped = await reduce({ ...base, kind: 'wrap' });
  assert.equal(wrapped.after.fail.lines, 2);
  assert.equal(wrapped.after.control.lines, 1);
  await assert.rejects(reduce({ ...base, kind: 'wrap', html: '<div class="label"></div>' }), /text/);
});

test('removes nested rules, unused inline declarations, attributes, and snippets in batches', async () => {
  const r = await reduce({
    html: '<style>body{margin:0}.wide{width:430px}</style>' +
      '<header>' + '<p>unused</p>'.repeat(60) + '</header>' +
      '<main id="m" data-detail="private" style="padding:0; color:navy">' +
      '<p class="wide" style="height:2px;opacity:0.9"></p></main>',
    css: '.plain{opacity:0.5}'.repeat(70),
    target: '#m', width: 390, control: 550
  });
  assert.equal(r.after.fail.amount, 40);
  assert.doesNotMatch(r.html, /data-detail|navy|opacity|unused/);
  assert.equal(r.after.elements, 2);
  assert.ok(r.checks < 65, 'removes irrelevant rules and parents in chunks');
  assert.ok(r.causes.some(effect => effect.declaration === 'width: 430px;' && effect.without === 0));
  assert.equal(r.verified, true);
  assert.equal(typeof r.after.document, 'string');
});

test('reports stripped input and leaves no active or external content in an independent export', async () => {
  const external = [];
  const listen = request => external.push(request.url());
  page.on('request', listen);
  const noisy = {
    html: '<meta name="referrer" content="origin"><script>console.log("sample")</script>' +
      '<link rel="stylesheet" href="https://example.invalid/sample.css">' +
      '<div id="target" onclick="void(0)"><img alt="shape" src="https://example.invalid/image.png" width="512" height="27"></div>',
    css: '@import "https://example.invalid/font.css"; img{display:block} body{margin:0} #target { background-image:url("https://example.invalid/bg.png") }',
    target: '#target', width: 400, control: 700
  };
  try {
    const original = await page.evaluate(spec => PeelCSS.analyze(spec), noisy);
    assert.equal(original.fail.amount, 112);
    assert.ok(original.excluded > 0);
    const output = await reduce(noisy);
    for (const source of [original.document, output.document]) {
      assert.doesNotMatch(source, /example\.invalid|<script|onclick|@import/);
      assert.match(source, /Content-Security-Policy/);
    }
    assert.deepEqual(external, []);
  } finally { page.off('request', listen); }
});

test('range mode keeps a second five-pixel failure that the endpoints alone can miss', async () => {
  const sample = {
    html: '<h1>Sale</h1><section class="tray"><div></div></section>',
    css: 'body{margin:0}.tray>div{width:450px;height:20px;color:red} @media (min-width:501px) and (max-width:505px){.tray>div{width:560px}}',
    target: '.tray', width: 390, control: 768, range: true
  };
  const r = await reduce(sample);
  assert.equal(r.range.count, 379);
  assert.ok(r.after.fail.box.height > 0, 'retain measurable cross-axis height');
  assert.ok(r.range.reduced.every(item => item.box.height > 0), 'no collapsed boxes inside a verified range');
  assert.deepEqual(r.range.failures, [[390,449],[501,505]]);
  assert.doesNotMatch(r.html, /Sale/);
  assert.match(r.css, /501px/);
  const guarded = r.causes.find(row => row.declaration === 'width: 560px;');
  assert.equal(guarded?.width, 503);
  assert.equal(guarded.before, 57);
  assert.equal(guarded.without, 0);
  const independent = await browser.newPage();
  try {
    await independent.setContent(r.document);
    for (const [width, expected] of [[390,60],[450,0],[500,0],[501,59],[503,57],[505,55],[506,0],[768,0]]) {
      await independent.setViewportSize({ width, height: 800 });
      assert.equal(await independent.locator('.tray').evaluate(el => el.scrollWidth - el.clientWidth), expected, width + 'px');
    }
  } finally { await independent.close(); }
  assert.equal(await page.locator('iframe').count(), 0);
});

test('range mode accepts a smaller control and never reports a partial scan as verified', async () => {
  const spec = {
    html: '<div><p>Test</p></div>', css: 'body{margin:0}p{height:10px}@media(min-width:600px){p{width:810px}}',
    kind: 'overflow-x', target: 'div', width: 650, control: 550, range: true
  };
  const r = await reduce(spec);
  assert.deepEqual(r.range.failures, [[600, 650]]);
  assert.equal(r.range.count, 101);
  await assert.rejects(reduce({ ...spec, control: null }), /requires a passing/);
  await assert.rejects(reduce({ ...spec, width: 2500 }), /1,500/);
  await assert.rejects(reduce({ ...spec, css: spec.css + '@media(width:601px){div{display:none}}' }), /601px/);
  const cancelled = await page.evaluate(async spec => {
    const token = new AbortController();
    token.abort();
    try { await PeelCSS.reduce(spec, { signal: token.signal }); } catch (e) { return e.name; }
  }, spec);
  assert.equal(cancelled, 'AbortError');
  assert.equal(await page.locator('iframe').count(), 0);
});

test('a one-pixel interval stays visible and an active scan can be cancelled', async () => {
  const spec = {
    html: '<aside><div>Tag</div></aside>',
    css: 'body{margin:0}div{width:310px;} @media (width:481px){div{width:485px;}}',
    width: 300, control: 700, target: 'aside', range: true
  };
  const r = await reduce(spec);
  assert.deepEqual(r.range.failures, [[300, 309], [481, 481]]);
  assert.equal(r.range.reduced[181].amount, 4);
  assert.equal(r.range.reduced[182].amount, 0);
  const stopped = await page.evaluate(async spec => {
    const controller = new AbortController();
    try {
      await PeelCSS.reduce({ ...spec, control: 1800 }, {
        signal: controller.signal,
        onProgress(e) { if (e.phase === 'Scan') controller.abort(); }
      });
    } catch (e) { return e.name; }
    return 'completed';
  }, spec);
  assert.equal(stopped, 'AbortError');
  assert.equal(await page.locator('iframe').count(), 0);
});

test('preserves layer ordering statements and early empty layers during parsing', async () => {
  for (const order of ['@layer defaults, tickets;', '@layer defaults {}']) {
    const r = await reduce({
      html: '<main><div>Ticket</div></main>', target: 'main', width: 320, control: 640,
      css: 'body{margin:0}' + order + '@layer tickets{main div{width:410px}} @layer defaults{main div{width:195px}}'
    });
    assert.equal(r.before.fail.amount, 90);
    assert.equal(r.after.fail.amount, 90);
    assert.equal(r.after.control.amount, 0);
  }
});

test('keeps declarations inside a nested media query and after a nested rule in cascade order', async () => {
  const r = await reduce({
    html: '<main><div>Gate</div></main>', target: 'main', width: 320, control: 530, range: true,
    css: 'body{margin:0} main div{width:200px; & span{color:red} width:410px; @media(width:505px){width:550px} padding:0 5px}'
  });
  assert.equal(r.before.fail.amount, 100);
  assert.equal(r.after.fail.amount, 100);
  assert.deepEqual(r.range.failures, [[320,419],[505,505]]);
  assert.equal(r.range.reduced[505-320].amount, 55);
  assert.ok(r.causes.some(c => c.width === 505 && c.selector === 'main div' && /550px/.test(c.declaration)));
});
