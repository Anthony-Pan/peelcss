import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import { pathToFileURL } from 'node:url';
import { readFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = process.env.PEEL_APP || new URL('../docs/index.html', import.meta.url).href;
let browser;
before(async () => {
  browser = await { chromium, firefox, webkit }[process.env.BROWSER || 'chromium'].launch({ executablePath: process.env.PEEL_BROWSER });
});
after(() => browser?.close());

async function workspace(t, url = base, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(5500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.goto(url);
  await page.locator('#observed').waitFor();
  return page;
}

async function download(page, id) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click(id)]);
  assert.equal(await file.failure(), null);
  const path = join(await mkdtemp(join(tmpdir(), 'peel-test-')), file.suggestedFilename());
  await file.saveAs(path);
  return path;
}

test('a fresh visitor can compare both widths and open the exported test case offline', async t => {
  const p = await workspace(t, base + '?lang=en');
  assert.match(await p.innerText('#observed'), /42 px/);
  await p.click('#pass');
  assert.equal(await p.frameLocator('#preview').locator('.barcode').evaluate(el => el.scrollWidth - el.clientWidth), 0);
  await p.click('#run');
  await p.waitForSelector('#score');
  assert.match(await p.innerText('#score'), /42 px/);
  assert.ok(await p.locator('#effects .effect').count() >= 2);
  await p.click('#original');
  assert.match(await p.inputValue('#editor'), /repeating-linear-gradient/);
  await p.click('#reduced');
  assert.doesNotMatch(await p.inputValue('#editor'), /repeating-linear-gradient/);
  const file = await download(p, '#download');
  const html = await readFile(file, 'utf8');
  assert.doesNotMatch(html, /<script\b/);
  const clean = await browser.newPage({ viewport: { width: 390, height: 800 } });
  try {
    await clean.setContent(html);
    assert.equal(await clean.locator('.barcode').evaluate(el => el.scrollWidth - el.clientWidth), 42);
    assert.ok(await clean.locator('.barcode').evaluate(el => getComputedStyle(el).outlineStyle !== 'none'), 'visible without devtools');
  } finally { await clean.close(); }
});

test('offline app download opens without private edits or a network connection', async t => {
  const p = await workspace(t);
  await p.fill('#editor', '<section>private-draft-802</section>');
  const file = await download(p, '#offline');
  const html = await readFile(file, 'utf8');
  assert.doesNotMatch(html, /private-draft-802/);
  const offline = await browser.newPage();
  try {
    await offline.context().setOffline(true);
    await offline.goto(pathToFileURL(file).href + '?lang=en');
    await offline.locator('#run').click({ timeout: 4000 });
    assert.match(await offline.innerText('#score'), /42 px/);
  } finally { await offline.close(); }
});

test('copy in a new snippet, recover from an invalid selector and edit the reduced case', async t => {
  const p = await workspace(t);
  await p.click('#clear');
  await p.fill('#editor', '<style>body{margin:0}main{width:405px}</style><main>Example</main>');
  await p.fill('#target', '#absent');
  await p.locator('#notice').waitFor();
  assert.equal(await p.isDisabled('#run'), true);
  await p.fill('#target', '');
  await p.locator('#run').click();
  assert.match(await p.innerText('#score'), /15 px/);
  await p.click('#use');
  assert.equal(await p.locator('#editor').getAttribute('readonly'), null);
  assert.equal(await p.isVisible('#result'), false);
  await p.click('#restore');
  assert.match(await p.inputValue('#editor'), /Example/);
});

test('Chinese UI and small screens keep controls reachable', async t => {
  const p = await workspace(t, base + '?lang=zh&example=overlap', 320);
  assert.match(await p.innerText('#observed'), /重叠/);
  for (const width of [320, 375, 390, 768, 820, 901, 1024, 1280]) {
    await p.setViewportSize({ width, height: 800 });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'at ' + width);
  }
  await p.click('#language');
  assert.match(await p.innerText('#run'), /Reduce/);
  await p.selectOption('#examples', 'wrap');
  await p.press('#editor', 'Control+Enter');
  await p.waitForSelector('#result');
  assert.match(await p.innerText('#score'), /lines/);
  await p.click('#expand');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('.expanded').count(), 0);
});
