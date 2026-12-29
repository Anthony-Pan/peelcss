#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';

const help = `Usage: peelcss file.html [options]

  --target SELECTOR     Unique CSS selector. Default is page overflow.
  --width PX            Failing width (default 390)
  --control PX          Optional width that must pass
  --range               Check every integer width up to --control (max span 1,500 px)
  --height PX           Viewport height (default 800)
  --kind CHECK          overflow-x (default), overflow-y, overlap or wrap
  --peer SELECTOR       Second selector for overlap
  --css FILE            Append a local stylesheet after embedded styles
  --browser ENGINE      chromium (default), webkit or firefox
  --out FILE            Write HTML to a new file instead of stdout
  --raw                 Omit the optional box outlines from the HTML
  --json                Print metrics to stdout instead of HTML
  -h, --help            Show this help

Use trusted static fragments. Scripts and network resources are omitted.
Install the matching Playwright browser before running a reduction.`;

async function local(path) {
  if (/^[a-z]+:\/\//i.test(path)) throw new Error('Only local files are supported.');
  const info = await stat(path);
  if (!info.isFile() || info.size > 1200000) throw new Error('Expected a small local text file.');
  return readFile(path, 'utf8');
}

async function main() {
  const str = { type: 'string' }, flag = { type: 'boolean' };
  const { values: v, positionals } = parseArgs({
    allowPositionals: true, options: {
      width: str, height: str, control: str, css: str, target: str, kind: str, peer: str,
      browser: str, out: str, json: flag, raw: flag, range: flag, help: { ...flag, short: 'h' }
    }
  });
  if (v.help) { console.log(help); return; }
  if (positionals.length !== 1) throw new Error(help);
  const html = await local(positionals[0]);
  const css = v.css ? await local(v.css) : '';
  const name = v.browser || 'chromium';
  const engine = new Map(Object.entries({ chromium, firefox, webkit })).get(name);
  if (!engine) throw new Error('Expected chromium, firefox or webkit.');
  if (v.out && existsSync(v.out)) throw new Error('Output already exists. Choose a new path.');
  const spec = {
    html, css, width: Number(v.width ?? 390), height: Number(v.height ?? 800),
    range: !!v.range, control: v.control == null ? null : Number(v.control),
    kind: v.kind ?? 'overflow-x', target: v.target || '', peer: v.peer || ''
  };
  for (const key of ['width', 'control', 'height']) {
    const number = spec[key];
    if (number != null && (!Number.isInteger(number) || number < 64 || number > 4096))
      throw new Error('--' + key + ' expects a whole number from 64 to 4096.');
  }
  if (v.range && spec.control == null) throw new Error('--range requires a passing width via --control.');
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    await page.route('**/*', route => route.abort());
    await page.addScriptTag({ path: fileURLToPath(new URL('../src/engine.js', import.meta.url)) });
    const result = await page.evaluate(options => window.PeelCSS.reduce(options), spec);
    const { after, before, checks, verified, limited } = result;
    const output = v.raw ? after.document : result.document;
    if (v.out) await writeFile(v.out, output, { flag: 'wx', mode: 0o600 });
    const stats = {
      browser: name, kind: spec.kind, width: spec.width, height: spec.height,
      controlWidth: spec.control, fail: after.fail.amount, control: after.control?.amount ?? null,
      unit: spec.kind === 'overlap' ? 'px²' : spec.kind === 'wrap' ? 'extra lines' : 'px',
      beforeBytes: before.bytes, afterBytes: after.bytes, checks, limited, verified
    };
    if (result.range) {
      const { from, to, count, failures } = result.range;
      stats.range = { from, to, count, failures };
    }
    if (v.json) console.log(JSON.stringify(stats));
    else {
      if (!v.out) process.stdout.write(output);
      const verifiedAt = stats.range
        ? `${stats.range.count} widths (${stats.range.from}–${stats.range.to}px)`
        : `${spec.width}px` + (spec.control ? ` and ${spec.control}px` : '');
      console.error(`${before.bytes} → ${after.bytes} bytes · ${checks} trials · verified at ` + verifiedAt +
        (limited ? ' · trial limit reached' : ''));
      if (stats.range) console.error('Fails at ' + stats.range.failures
        .map(([a, b]) => (a === b ? a : a + '–' + b) + 'px').join(', '));
    }
  } finally { await browser.close(); }
}

main().catch(error => {
  console.error('peelcss: ' + error.message.split('\n    at ')[0].replace(/^page.evaluate: Error: /, ''));
  process.exitCode = 1;
});
