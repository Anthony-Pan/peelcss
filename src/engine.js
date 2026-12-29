// The same browser code runs in the playground and the optional Playwright CLI.
(() => {
  'use strict';

  const policy = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; script-src 'none'";
  const head = '<!doctype html>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<meta http-equiv="Content-Security-Policy" content="' + policy + '">\n';

  function standalone(html, css) {
    const safe = css.replace(/<\/style/gi, text => '\\3c ' + text.slice(1));
    return head + '<title>Layout reproduction</title>\n<style>\n' + safe +
      '\n</style>\n<body>' + html + '</body>\n';
  }

  // Parse in an inert template. Rebuild a small, positive set of static HTML
  // before moving anything into a browsing context.
  const tags = new Set(('a abbr address article aside b bdi bdo blockquote br button caption cite code col colgroup ' +
    'data dd del details dfn div dl dt em fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr ' +
    'i img input ins kbd label legend li main mark menu nav ol optgroup option output p picture pre q rp rt ruby s ' +
    'samp section select small span strong sub summary sup table tbody td textarea tfoot th thead time tr u ul var wbr').split(' '));
  const attrs = /^(?:class|id|style|dir|lang|role|hidden|width|height|span|colspan|rowspan|type|open|disabled|checked|selected|multiple|size|rows|cols|placeholder|start|reversed|alt|for|wrap|readonly|inert|aria-[\w-]+|data-[\w-]+)$/;
  const resource = /(?:url|image-set|image|src|paint|element|cross-fade)\s*\(|@import/i;

  function declarations(style) {
    // cssText is CSSOM's normalized spelling. Keep shorthands readable.
    const text = style.cssText;
    const parts = [];
    let quote = '', depth = 0, start = 0;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i];
      if (c === '\\') { i++; continue; }
      if (quote) { if (c === quote) quote = ''; continue; }
      if (c === "'" || c === '"') { quote = c; continue; }
      if (c === '(' || c === '[' || c === '{') depth++;
      if (c === ')' || c === ']' || c === '}') depth--;
      if ((c === ';' && !depth) || i === text.length) {
        const line = text.slice(start, i).trim();
        if (line && !resource.test(line)) parts.push(line + ';');
        start = i + 1;
      }
    }
    return parts;
  }

  function readRules(list) {
    const entries = [];
    for (const rule of list) {
      if (rule.selectorText !== undefined && rule.style) {
        entries.push({ label: rule.selectorText, props: declarations(rule.style), children: readRules(rule.cssRules || []) });
      } else if (rule.cssRules && /^@(media|supports|layer|container|scope)\b/i.test(rule.cssText)) {
        entries.push({ label: rule.cssText.slice(0, rule.cssText.indexOf('{')).trim(), props: [], children: readRules(rule.cssRules) });
      }
    }
    return entries;
  }

  function formatRules(rules, indent = '') {
    const lines = [];
    for (const rule of rules) {
      const nested = formatRules(rule.children, indent + '  ');
      if (!rule.props.length && !nested) continue;
      lines.push(indent + rule.label + ' {');
      for (const line of rule.props) lines.push(indent + '  ' + line);
      if (nested) lines.push(nested);
      lines.push(indent + '}');
    }
    return lines.join('\n');
  }

  function prepare(spec) {
    const content = document.createElement('template');
    content.innerHTML = spec.html;
    const styles = [];
    let excluded = 0;
    if (content.content.querySelectorAll('*').length > 2500) throw new Error('Use a smaller fragment (2,500 elements max).');
    for (const el of content.content.querySelectorAll('*')) {
      if (!content.content.contains(el)) continue;
      if (el.localName === 'style' && el.namespaceURI === 'http://www.w3.org/1999/xhtml') {
        styles.push(el.media ? '@media ' + el.media + ' {' + el.textContent + '}' : el.textContent);
        el.remove();
        continue;
      }
      if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || !tags.has(el.localName)) {
        excluded++;
        el.remove();
        continue;
      }
      for (const name of el.getAttributeNames()) {
        if (!attrs.test(name)) { excluded++; el.removeAttribute(name); }
      }
      if (el.hasAttribute('style')) {
        if (resource.test(el.style.cssText)) excluded++;
        el.setAttribute('style', declarations(el.style).join(' '));
      }
    }
    const walker = document.createTreeWalker(content.content, NodeFilter.SHOW_COMMENT);
    const comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    for (const comment of comments) comment.remove();
    const rules = [];
    for (const source of [...styles, spec.css || '']) {
      if (resource.test(source)) excluded++;
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(source);
      rules.push(...readRules(sheet.cssRules));
    }
    return { content, rules, excluded };
  }

  // Layout still runs inside an offscreen frame. No sample scripts, browsing
  // context navigation or resource loading are needed for a measurement.
  function viewport(width, height = 800) {
    const node = document.createElement('iframe');
    node.setAttribute('sandbox', 'allow-same-origin');
    node.setAttribute('aria-hidden', 'true');
    node.inert = true;
    node.style.cssText = 'position:fixed;left:-20000px;top:0;border:0;opacity:0;pointer-events:none';
    node.style.width = width + 'px';
    node.style.height = height + 'px';
    document.body.append(node);
    const doc = node.contentDocument;
    doc.open();
    doc.write(standalone('', ''));
    doc.close();
    const style = doc.querySelector('style');
    return {
      render(html, css) {
        style.textContent = css;
        doc.body.innerHTML = html;
        return doc;
      },
      reopen(source) {
        doc.open();
        doc.write(source);
        doc.close();
        return doc;
      },
      close() { node.remove(); }
    };
  }

  function options(input) {
    const spec = { kind: 'overflow-x', width: 390, height: 800, target: '', peer: '', ...input };
    for (const [key, label] of [['width', 'Width'], ['height', 'Height'], ['control', 'Control width']]) {
      if (key === 'control' && spec[key] == null) continue;
      if (!Number.isInteger(spec[key]) || spec[key] < 64 || spec[key] > 4096) {
        throw new Error(label + ' must be a whole number between 64 and 4096 px.');
      }
    }
    if (!['overflow-x', 'overflow-y', 'overlap', 'wrap'].includes(spec.kind)) throw new Error('Unknown layout check.');
    if (typeof spec.html !== 'string' || !spec.html.trim()) throw new Error('Paste HTML to start.');
    if (spec.html.length + (spec.css || '').length > 300000) throw new Error('Use a smaller snippet (300,000 characters max).');
    return spec;
  }

  function select(doc, selector) {
    if (!selector) return doc.documentElement;
    let matches;
    try { matches = doc.querySelectorAll(selector); }
    catch { throw new Error('Invalid selector “' + selector + '”.'); }
    if (!matches.length) throw new Error('Target “' + selector + '” not found.');
    if (matches.length !== 1) throw new Error('Selector “' + selector + '” matches ' + matches.length + ' elements. Choose one.');
    return matches[0];
  }

  function measure(doc, spec) {
    const el = select(doc, spec.target);
    if (spec.kind === 'overlap') {
      if (!spec.target || !spec.peer) throw new Error('Choose both target and second selector for overlap.');
      const peer = select(doc, spec.peer);
      if (el === peer) throw new Error('Choose two different elements.');
      const a = el.getBoundingClientRect(), b = peer.getBoundingClientRect();
      if (!a.width || !b.width || !a.height || !b.height) throw new Error('Both elements must have visible boxes.');
      const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return { amount: x * y, x, y };
    }
    if (spec.kind === 'wrap') {
      if (!spec.target) throw new Error('Choose an element with text to check for wrapping.');
      const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const range = doc.createRange();
      const rects = [];
      while (walker.nextNode()) {
        if (!walker.currentNode.data.trim()) continue;
        range.selectNodeContents(walker.currentNode);
        for (const rect of range.getClientRects()) if (rect.width && rect.height) rects.push(rect);
      }
      if (!rects.length) throw new Error('Choose an element with visible text.');
      rects.sort((a, b) => a.top - b.top);
      let lines = 0, center = -Infinity;
      for (const rect of rects) {
        if (rect.top >= center) {
          lines++;
          center = (rect.top + rect.bottom) / 2;
        }
      }
      return { amount: lines - 1, lines };
    }
    if (spec.kind === 'overflow-y') {
      if (!el.clientHeight) throw new Error('Target has no measurable height. Select a visible block.');
      return { amount: Math.max(0, el.scrollHeight - el.clientHeight) };
    }
    if (!el.clientWidth) throw new Error('Target has no measurable width. Select a visible block.');
    return { amount: Math.max(0, el.scrollWidth - el.clientWidth) };
  }

  const names = { 'overflow-x': 'horizontal overflow', 'overflow-y': 'vertical overflow', overlap: 'overlap', wrap: 'text wrapping' };
  const rect = el => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return { left, top, width, height };
  };

  function inspect(doc, spec, source) {
    const reading = measure(doc, spec);
    const target = select(doc, spec.target);
    const peer = spec.kind === 'overlap' ? select(doc, spec.peer) : null;
    // Pin selectors to their source nodes across removals. A positional
    // selector must not silently switch to a look-alike sibling.
    const rendered = [...doc.body.querySelectorAll('*')];
    let originals;
    function identify(el) {
      if (el === doc.documentElement || el === doc.body) return el.localName;
      originals ??= source.querySelectorAll('*');
      const index = rendered.indexOf(el);
      if (index < 0 || !originals[index] || originals[index].localName !== el.localName)
        throw new Error('Use a target in the body of a well-formed HTML fragment.');
      return originals[index];
    }
    const root = target === doc.documentElement;
    reading.box = root ? { left: 0, top: 0, width: target.clientWidth, height: target.clientHeight } : rect(target);
    reading.peerBox = peer && rect(peer);
    return { reading, target: identify(target), peer: peer && identify(peer) };
  }

  function *walkRules(list) {
    for (const rule of list) {
      yield rule;
      yield* walkRules(rule.children);
    }
  }

  function snapshot(model, frames, spec, reopen = false) {
    const html = model.content.innerHTML;
    const css = formatRules(model.rules);
    const source = model.content.content;
    const results = frames.map(frame => {
      const doc = reopen ? frame.reopen(standalone(html, css)) : frame.render(html, css);
      return inspect(doc, spec, source);
    });
    return { html, css, results };
  }

  function summary(model, { html, css, results }) {
    const els = model.content.content.querySelectorAll('*');
    let props = 0;
    for (const rule of walkRules(model.rules)) props += rule.props.length;
    for (const el of els) if (el.hasAttribute('style')) props += declarations(el.style).length;
    return {
      html, css, excluded: model.excluded, document: standalone(html, css), elements: els.length, declarations: props,
      bytes: new TextEncoder().encode(html + css).length,
      fail: results[0].reading, control: results[1]?.reading || null
    };
  }

  function compatible(original, candidate) {
    return original.results.every(({ reading, target, peer }, i) => {
      const other = candidate.results[i];
      if (target !== other.target || peer !== other.peer) return false;
      const next = other.reading;
      return i === 0
        ? reading.amount === next.amount && reading.x === next.x && reading.y === next.y
        : !next.amount;
    });
  }

  function problem({ fail, control }, spec) {
    if (!fail.amount) return 'No ' + names[spec.kind] + ' at ' + spec.width + ' px. Check the target or width.';
    if (control?.amount) return 'Control width also fails. Choose a passing width or leave it blank.';
    return '';
  }

  function create(input) {
    const spec = options(input);
    const model = prepare(spec);
    const frames = [viewport(spec.width, spec.height)];
    if (spec.control) frames.push(viewport(spec.control, spec.height));
    return { spec, model, frames, close: () => frames.forEach(frame => frame.close()) };
  }

  function analyze(input) {
    const { spec, model, frames, close } = create(input);
    try {
      const state = summary(model, snapshot(model, frames, spec));
      return { ...state, problem: problem(state, spec) };
    } finally { close(); }
  }

  function removeNode(node) {
    const { parentNode, nextSibling } = node;
    node.remove();
    return () => parentNode.insertBefore(node, nextSibling);
  }

  function removeAttribute([el, name]) {
    const value = el.getAttribute(name);
    el.removeAttribute(name);
    return () => el.setAttribute(name, value);
  }

  function removeItem(list, item) {
    const index = list.indexOf(item);
    list.splice(index, 1);
    return () => list.splice(index, 0, item);
  }

  // A minimized box can be invisible. The download gets optional outlines,
  // using structural paths rather than interpolating input selector strings.
  // The raw HTML and CSS in the editor stay untouched.
  function visibleExample(final, model, frames, spec) {
    function path(node) {
      if (typeof node === 'string') return node;
      const indices = [];
      while (node.parentNode) {
        indices.unshift([...node.parentNode.children].indexOf(node) + 1);
        node = node.parentNode;
      }
      return 'body' + indices.map(n => ' > :nth-child(' + n + ')').join('');
    }
    const { target, peer } = final.results[0];
    const a = path(target), b = peer ? path(peer) : a + ' > *';
    const widths = spec.width + 'px' + (spec.control ? ' and ' + spec.control + 'px' : '');
    const note = '/* Check ' + names[spec.kind] + ' at ' + widths + ' (height ' + spec.height + 'px). Optional guides below. */';
    const css = final.css + '\n\n' + note + '\n' +
      a + ' { outline: 2px solid #6041df; background-color: #6041df12; }\n' +
      b + ' { outline: 2px dashed #e44729; background-color: #ff57221c; }';
    const annotated = standalone(final.html, css);
    try {
      const results = frames.map(frame => inspect(frame.reopen(annotated), spec, model.content.content));
      if (compatible(final, { results })) return annotated;
    } catch { /* A selector may be sensitive to the exported document. */ }
    return standalone(final.html, final.css);
  }

  // Try a whole group first. Split only the groups that change the measurement.
  // Each rejection restores the exact nodes in reverse mutation order.
  async function reduce(input, hooks = {}) {
    const { spec, model, frames, close } = create(input);
    const { signal, onProgress, budget = 1200 } = hooks;
    const root = model.content.content;
    let checks = 0, accepted = 0, lastYield = performance.now(), phase = 'HTML';
    try {
      const original = snapshot(model, frames, spec);
      const before = summary(model, original);
      const issue = problem(before, spec);
      if (issue) throw new Error(issue);

      async function check() {
        signal?.throwIfAborted();
        if (performance.now() - lastYield > 14) {
          onProgress?.({ phase, checks, accepted });
          await new Promise(resolve => setTimeout(resolve, 0));
          signal?.throwIfAborted();
          lastYield = performance.now();
        }
        checks++;
        try { return snapshot(model, frames, spec); }
        catch { return null; } // target disappeared or lost its measurable box
      }

      async function prune(items, remove) {
        if (!items.length || checks >= budget) return;
        const undo = items.map(remove);
        const result = await check();
        if (result && compatible(original, result)) {
          accepted += items.length;
          return;
        }
        for (const restore of undo.reverse()) restore();
        if (items.length > 1) {
          const half = Math.floor(items.length / 2);
          await prune(items.slice(0, half), remove);
          await prune(items.slice(half), remove);
        }
      }

      for (let pass = 0; pass < 3 && checks < budget; pass++) {
        const previous = accepted;
        phase = 'HTML';
        const parents = [root];
        while (parents.length && checks < budget) {
          const parent = parents.pop();
          await prune([...parent.childNodes], removeNode);
          for (const el of parent.children) if (el.hasChildNodes()) parents.push(el);
        }
        const els = [...root.querySelectorAll('*')];
        const attributes = els.flatMap(el => el.getAttributeNames().map(name => [el, name]));
        await prune(attributes, removeAttribute);

        phase = 'CSS';
        for (const el of els) {
          if (!el.hasAttribute('style')) continue;
          const props = declarations(el.style);
          await prune([...props], line => {
            const undo = removeItem(props, line);
            el.setAttribute('style', props.join(' '));
            return () => { undo(); el.setAttribute('style', props.join(' ')); };
          });
        }
        const groups = [model.rules];
        while (groups.length && checks < budget) {
          const list = groups.pop();
          await prune([...list], rule => removeItem(list, rule));
          for (const rule of list) {
            if (rule.children.length) groups.push(rule.children);
            await prune([...rule.props], line => removeItem(rule.props, line));
          }
        }
        if (accepted === previous) break;
      }

      phase = 'Evidence';
      const causes = [];
      let probes = 0;
      // One change at a time, on the final sample. A disappearing element
      // isn't evidence that removing a property resolves the symptom.
      for (const rule of walkRules(model.rules)) {
        for (const line of [...rule.props]) {
          if (probes++ >= 60 || checks >= budget) break;
          const undo = removeItem(rule.props, line);
          const result = await check();
          undo();
          if (!result || result.results[0].target !== original.results[0].target) continue;
          const without = result.results[0].reading.amount;
          if (without !== before.fail.amount) causes.push({ selector: rule.label, declaration: line, without });
        }
      }
      const final = snapshot(model, frames, spec, true);
      if (!compatible(original, final)) throw new Error('The standalone page produced a different result. Try a smaller static sample.');
      const after = summary(model, final);
      return {
        before, after, html: after.html, css: after.css, document: visibleExample(final, model, frames, spec),
        checks, limited: checks >= budget, verified: true, causes
      };
    } finally { close(); }
  }

  window.PeelCSS = Object.freeze({ analyze, reduce });
})();