import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const read = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trimEnd();
const font = file => readFileSync(file).toString('base64');
const sans = 'node_modules/@fontsource-variable/hanken-grotesk';
const mono = 'node_modules/@fontsource/ibm-plex-mono';

const mark = read('src/mark.svg');
const style = read('src/style.css')
  .replace('{{sans}}', () => font(sans + '/files/hanken-grotesk-latin-wght-normal.woff2'))
  .replace('{{mono}}', () => font(mono + '/files/ibm-plex-mono-latin-400-normal.woff2'));
const script = ['engine', 'examples', 'app'].map(name => read('src/' + name + '.js')).join('\n\n');
if (/<\/script/i.test(script)) throw new Error('Unexpected script closing tag in JS source.');
const digest = createHash('sha256').update(script).digest('base64');
const license = ['LICENSE', sans + '/LICENSE', mono + '/LICENSE'].map(read).join('\n\n');
const parts = { mark, style, digest, script, favicon: encodeURIComponent(mark) };
const html = read('src/shell.html')
  .replace(/{{(\w+)}}/g, (_, key) => parts[key] ?? (() => { throw Error(key); })())
  .replace('</head>', () => '<!--\n' + license.replace(/[ \t]+$/gm, '').replaceAll('--', '—') + '\n-->\n</head>');

mkdirSync('docs', { recursive: true });
writeFileSync('docs/index.html', html + '\n');
console.log('docs/index.html · ' + Buffer.byteLength(html + '\n') + ' bytes');
