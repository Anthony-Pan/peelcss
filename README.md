# PeelCSS

**Shrink HTML and CSS while keeping a layout bug reproducible.** Pick the element, a width where it breaks, and optionally one where it works. PeelCSS removes code and remeasures the layout in your browser.

[**Try the live editor**](https://anthony-pan.github.io/peelcss/) · [Download the offline HTML](https://github.com/Anthony-Pan/peelcss/releases/latest/download/peelcss.html) · [CLI](#command-line) · [中文说明](README.zh-CN.md)

[![PeelCSS reduces a boarding pass to three elements while keeping 42 pixels of barcode overflow at 390px and none at 768px](docs/demo.gif)](https://anthony-pan.github.io/peelcss/)

## Try it in 20 seconds

1. Open the [boarding pass](https://anthony-pan.github.io/peelcss/?example=ticket). At a viewport width of **390px**, the barcode overflows its container by **42px**. Switch to **768px** and it fits.
2. Click **Reduce code**. In the included Chromium example, 21 elements became 3. The overflow stayed at 42px and the wider layout still passed.
3. Switch between **Original** and **Reduced**. Below the preview, see what happens when each remaining declaration is removed in isolation.
4. **Copy report** gives you Markdown for an issue. **Save HTML** gives you a standalone reproduction. **Edit** lets you test a fix on the smaller example.

The example uses synthetic data. Measurements and normalized code size can vary by browser. [Static screenshot](docs/preview.png)

## Use your own snippet

Choose **Clear** and paste the HTML and CSS into their tabs. You can also open or drop an HTML file with embedded styles, then add a CSS file. Provide a selector that matches one element. Leave it blank to check the whole page for overflow. The passing width is optional.

| Check | What must stay the same at the failing width | Example |
| --- | --- | --- |
| Horizontal overflow | Excess scroll width in CSS pixels | [Barcode](https://anthony-pan.github.io/peelcss/?example=ticket) |
| Vertical overflow | Excess scroll height in CSS pixels | [Clipped note](https://anthony-pan.github.io/peelcss/?example=clipping) |
| Element overlap | Intersection width and height of two boxes | [Overlapping buttons](https://anthony-pan.github.io/peelcss/?example=overlap) |
| Text wrapping | Number of measured horizontal text lines | [Wrapped heading](https://anthony-pan.github.io/peelcss/?example=wrap) |

If a passing width is set, the same target must remain measurable there without the selected symptom. This catches reductions that accidentally turn a mobile-only bug into an all-width bug.

## How it works

PeelCSS parses a static fragment and uses the browser's CSS object model. It tries removing groups of nodes, attributes, rules and declarations. If a group matters, it restores it and tries smaller groups. Selector matches are pinned to source nodes so a positional selector can't silently switch siblings.

The reducer makes up to three passes with a default budget of 1,200 trials. It reopens the resulting document and checks both measurements again. The download includes optional CSS outlines when the measurements still match with those outlines. Byte counts compare normalized fragment markup and CSS, excluding the standalone page wrapper, guides and Markdown.

The evidence table probes up to 60 remaining stylesheet declarations, one at a time, within the same budget. It lists changes in the measured symptom. Removing a height can make a box disappear. Always inspect the result before treating a change as a fix.

### Limitations and privacy

- Use trusted **static** snippets. The preview drops scripts, linked resources, SVG, custom elements and unsupported attributes or CSS rules. Paste styles directly. Check the preview before reducing.
- The browser app works from a single HTML file. It has no analytics, upload endpoint, account or external runtime dependencies. Offline mode is available through **Download offline app**. That download contains the app and its built-in examples, without your edits.
- Text, identifiers and data attributes can remain in a reduced sample. **Read the output before sharing it.** The input filter is intended for layout testing. Do not rely on it to sanitize hostile HTML.
- Overlap uses axis-aligned rectangles, regardless of paint order. Wrap detection groups text rectangles on horizontal lines. Complex writing modes, transforms, pseudo-elements and font substitution can affect results. Page height defaults to 800px.
- Two layouts can share a measurement for different reasons. The search is bounded and heuristic. Inspect the case for yourself, especially when several children overflow the same container.

## Command line

Use a current Node.js LTS (20 or newer) and the Playwright browser for your platform. The web app needs neither.

```sh
git clone https://github.com/Anthony-Pan/peelcss.git
cd peelcss
npm ci
npx playwright install --only-shell chromium
node bin/peelcss.mjs examples/overflow.html --target .strip --width 390 --control 768 --out case.html --json
```

The included sample should give `"fail":22` and `"control":0`. Open `case.html` at both sizes. Existing files are protected against overwrite.

- Use `--css styles.css` for a separate stylesheet, `--raw` to omit outlines or `--height 900` for a different viewport height.
- Use `--kind overflow-y`, `--kind overlap --target .one --peer .two` or `--kind wrap --target h1` to change the test.
- Install the relevant Playwright engine and pass `--browser firefox` or `--browser webkit`. The CLI reads local files only and blocks network requests in the test page.
- Without `--out`, the CLI writes the reproduction to stdout. With `--json`, stdout contains measurements only. A nonzero exit means no verified case was produced.

A packaged CLI is also available in [GitHub Releases](https://github.com/Anthony-Pan/peelcss/releases). See [CONTRIBUTING.md](CONTRIBUTING.md) for builds, tests and small sample contributions.

## Background

[WebKit's guide to test case reduction](https://webkit.org/test-case-reduction/) describes the manual process. [WebCompat's Testcase Reducer](https://github.com/webcompat/testcase-reducer) helps select markup and styles in Firefox. [Lithium](https://github.com/MozillaSecurity/lithium) is a general line-based reducer. PeelCSS focuses on measurable CSS layout symptoms and a passing-width check in a portable browser app.

Development and testing used OpenAI Codex. Code is [MIT licensed](LICENSE). The bundled Hanken Grotesk and IBM Plex Mono fonts carry their own SIL Open Font License notices inside the HTML file.
