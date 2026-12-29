# Contributing to PeelCSS

A small synthetic failing snippet makes a useful contribution. Please include the browser version, selector, failing width, optional passing width and expected measurement. Remove private text, data attributes, URLs and tokens before posting. Do not attach a full copy of an internal page.

## Local development

Use Node.js 20+ and npm. Build the self-contained HTML after changing files in `src/`.

```sh
npm ci
npx playwright install --only-shell chromium
npm run build
npm test
```

Open `docs/index.html` in a browser. The page is generated from `src/shell.html`, `src/style.css`, `src/mark.svg` and the three browser scripts. Edit the sources. Include the rebuilt HTML in the same commit. Run `git diff --check` before opening a PR.

To check other browser engines, install them with `npx playwright install firefox webkit`. Then run `BROWSER=firefox npm test` and `BROWSER=webkit npm test` on a POSIX shell. For changes to the editor, check English and Chinese, keyboard navigation and a 320px-wide viewport.

## What to test

- Add a regression test that verifies a measurement through the public browser API, the editor or the CLI.
- Use an independent page to check exported examples. Preserve non-failing widths and reject ambiguous selectors.
- Keep input processing local. No analytics, remote scripts, page uploads or code execution from pasted examples.
- Explain any new limitations. The reducer can keep a measurement without preserving its root cause.

To refresh the optional demo with a local Chromium and ffmpeg installation, run `node scripts/demo.mjs`. This records built-in examples only.
