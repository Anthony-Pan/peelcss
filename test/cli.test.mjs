import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const cli = (...args) => promisify(execFile)(process.execPath, ['bin/peelcss.mjs', ...args]);

test('CLI creates a local file, reports measurements as JSON, and refuses to overwrite', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'peel-cli-'));
  const output = join(dir, 'case.html');
  const args = ['examples/overflow.html', '--target', '.strip', '--width', '390', '--control', '768',
    '--out', output, '--json', '--browser', process.env.BROWSER || 'chromium'];
  const { stdout } = await cli(...args);
  const data = JSON.parse(stdout);
  assert.equal(data.fail, 22);
  assert.equal(data.control, 0);
  assert.equal(data.verified, true);
  assert.doesNotMatch(stdout, /Gallery|<div/);
  const html = await readFile(output, 'utf8');
  assert.match(html, /412px/);
  assert.doesNotMatch(html, /Gallery|<script/);
  await assert.rejects(cli(...args), /already exists/);
  assert.equal(await readFile(output, 'utf8'), html);
  await assert.rejects(cli('https://example.invalid/'), /local/);
  await assert.rejects(cli('examples/overflow.html', '--width', 'NaN'), /whole number/);
});
