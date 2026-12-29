(() => {
  'use strict';
  // Capture the pristine app before any sample or user input enters the UI.
  const offlineApp = '<!doctype html>\n' + document.documentElement.outerHTML;
  const $ = id => document.getElementById(id);
  const all = css => [...document.querySelectorAll(css)];
  const examples = window.PeelExamples;
  const icons = {
    book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    external: 'M6 18 18 6M7 6h11v11',
    layers: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
    down: 'm6 9 6 6 6-6',
    open: 'M3 18V6a2 2 0 0 1 2-2h5l2.5 3H19a2 2 0 0 1 2 2v2M3 19l3-8h16l-3 9H4a1 1 0 0 1-1-1z',
    download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    copy: 'M10 9h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM15 6V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2',
    html: 'm7 6-5 6 5 6M17 6l5 6-5 6M14 3l-4 18',
    css: 'M9 3 5 21M18 3l-4 18M3 9h18M2 15h18',
    reduce: 'M3 10h7V3m0 7L3 3M21 14h-7v7m0-7 7 7',
    expand: 'M9 3H3v6m0-6 7 7m5 11h6v-6m0 6-7-7',
    ruler: 'm3 16 13-13 5 5-13 13-5-5Zm3-3 2 2m1-5 3 3m0-6 2 2m1-5 3 3',
    screen: 'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 21h8m-4-3v3',
    local: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8.5 11.5l2.5 2.4 4.8-5',
    verified: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7.5 12l3 3 6-6',
    warning: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 7v6m0 3v.2',
    undo: 'M9 5 3 11l6 6m-6-6h12a6 6 0 0 1 6 6v1',
    edit: 'M4 16 16 4l4 4L8 20l-5 1zM14 6l4 4',
    new: 'M6 3h8l5 5v13H5V3zM14 3v6h5M9 14h6m-3-3v6',
    x: 'M5 5l14 14M5 19 19 5',
    github: 'M9 21v-3c-3 .6-3.6-1.4-4.6-2m10.6 5v-3c0-1-.2-1.6-.8-2.1 3.2-.4 6.3-1.5 6.3-6.1 0-1.3-.4-2.3-1.2-3.2.1-.5.5-2.1-.1-3.6-1.8 0-3.2.8-4.1 1.4a12 12 0 0 0-6.2 0C8 3.8 6.6 3 4.8 3c-.6 1.5-.2 3.1-.1 3.6a4.5 4.5 0 0 0-1.2 3.2c0 4.6 3.1 5.7 6.3 6.1-.6.5-.8 1.1-.8 2.1'
  };
  function draw(el, icon) {
    el.dataset.icon = icon;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[icon] + '"/></svg>';
    return el;
  }
  all('[data-icon]').forEach(el => draw(el, el.dataset.icon));
  document.querySelector('.github').setAttribute('aria-label', 'PeelCSS on GitHub');
  const editor = $('editor');
  const fields = ['kind', 'width', 'control', 'target', 'peer'];
  let zh = navigator.language.startsWith('zh');
  let sample = '', source = { html: '', css: '' }, saved = null;
  let tab = 'html', version = 'original', view = 'fail', measured, result;
  let timer, toastTimer, job, overlay = true;
  const t = (en, cn) => zh ? cn : en;
  const text = (id, value) => { $(id).textContent = value; };
  const pressed = (id, value) => $(id).setAttribute('aria-pressed', String(value));
  const current = () => version === 'reduced' && result ? result.after : source;
  const display = () => version === 'reduced' && result ? result.after : measured;
  const size = n => n.toLocaleString(zh ? 'zh-CN' : 'en-US') + ' B';
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const number = n => String(Math.round(n * 100) / 100);
  const spec = () => ({
    ...source, kind: $('kind').value, target: $('target').value.trim(), peer: $('peer').value.trim(),
    range: $('range').checked, width: Number($('width').value), control: Number($('control').value) || ($('control').value ? 0 : null)
  });

  function notice(message) {
    $('notice').hidden = !message;
    text('notice', message);
  }
  function toast(message) {
    text('toast', message);
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2700);
  }
  function localize(message) {
    if (!zh || !message) return message;
    const dictionary = [
      [/No .+ at (\d+) px.*/, '$1px 宽时没有检测到该问题，请检查选择器和宽度。'],
      [/Control width also fails.*/, '正常宽度也有相同问题。请换一个宽度或将它留空。'],
      [/Invalid selector .*/, '选择器语法有误，请输入有效的 CSS 选择器。'],
      [/Target (.+) not found.*/, '找不到目标 $1。请检查 HTML 或选择器。'],
      [/Selector (.+) matches (\d+) elements.*/, '选择器 $1 匹配了 $2 个元素，请精确选择一个。'],
      [/.*must be a whole number.*/, '宽度必须为 64 至 4096 的整数。'],
      [/Choose both.*/, '请为重叠检查填写两个不同的选择器。'],
      [/Choose two different.*/, '请选中两个不同的元素。'],
      [/Choose an element with .*/, '请选择包含可见文本的元素。'],
      [/Paste HTML.*/, '请先粘贴 HTML。'],
      [/Use a smaller.*/, '请缩小输入片段，最多 30 万字符和 2500 个元素。'],
      [/Target has no measurable.*|Both elements must.*/, '目标尺寸无法测量。请选择可见的块级元素。'],
      [/Range mode requires.*/, '逐像素检查需要填写正常宽度。'],
      [/Choose a range.*/, '逐像素检查的两端宽度最多相差 1,500px。'],
      [/Cannot measure at (\d+)px.*/, '在 $1px 处无法测量目标，请确认它在整个区间内都可见。'],
      [/Could not preserve.*/, '无法保留整个区间的测量结果。请缩小区间再试。'],
      [/The standalone page.*/, '独立文档的测量值发生了变化，请尝试更小的静态片段。']
    ];
    for (const [pattern, translated] of dictionary) if (pattern.test(message)) return message.replace(pattern, translated);
    return message;
  }

  function labels() {
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    all('[data-zh]').forEach(el => {
      el.dataset.en ??= el.textContent;
      el.textContent = t(el.dataset.en, el.dataset.zh);
    });
    text('language', t('中文', 'EN'));
    $('language').lang = t('zh-CN', 'en');
    $('target').placeholder = ['overlap','wrap'].includes($('kind').value) ? '.selector' : t('Whole page', '整页');
    $('control').placeholder = t('Optional', '可选');
    $('scrub').setAttribute('aria-label', t('Preview width', '预览宽度'));
    $('examples').setAttribute('aria-label', t('Load example', '加载示例'));
    document.body.dataset.drop = t('Drop an HTML or CSS file', '拖入 HTML 或 CSS 文件');
    for (const [id, en, cn] of [
      ['restore','Undo replacement','撤销替换'],['copy','Copy current tab','复制当前代码'],
      ['overlay','Toggle measurements','显示或隐藏标线'],['expand','Expand or close preview','展开或关闭预览']
    ]) {
      $(id).title = t(en, cn);
      $(id).setAttribute('aria-label', t(en, cn));
    }
    const list = $('examples');
    list.replaceChildren(new Option(t('Load example', '加载示例'), ''));
    list.options[0].disabled = true;
    examples.forEach(ex => list.add(new Option(ex.name[Number(zh)], ex.id)));
    list.value = sample;
  }

  function syntax(code) {
    // Highlight only the mirror. The editable text never goes into innerHTML.
    if (code.length > 90000) return escape(code);
    if (code.split('\n').some(line => line.length > 2500)) return escape(code);
    const html = /<!--[\s\S]*?-->|<\/?[\w-]+|\/?>|"[^"]*"|'[^']*'|[\w:-]+(?=\s*=)/g;
    const css = /\/\*[\s\S]*?\*\/|[.#][\w-]+|[a-z-]+(?=\s*:)|#[a-f0-9]{3,8}\b|\b\d+(?:\.\d+)?(?:px|%|rem|em|ch)?|"[^"]*"|'[^']*'/gi;
    let rendered = '', start = 0;
    for (const match of code.matchAll(tab === 'html' ? html : css)) {
      const token = match[0];
      const type = /^(<!--|\/\*)/.test(token) ? 'comment' : /^["']/.test(token) ? 'val' :
        /^[<>\./#]/.test(token) ? 'tag' : /^\d/.test(token) ? 'num' : 'key';
      rendered += escape(code.slice(start, match.index)) + '<span class="' + type + '">' + escape(token) + '</span>';
      start = match.index + token.length;
    }
    return rendered + escape(code.slice(start));
  }

  function syncScroll() {
    $('numbers').style.transform = 'translateY(-' + editor.scrollTop + 'px)';
    $('syntax').scrollTop = editor.scrollTop;
    $('syntax').scrollLeft = editor.scrollLeft;
  }
  function paintEditor(reset = false) {
    if (reset) {
      editor.value = current()[tab];
      editor.scrollTo(0, 0);
    }
    editor.readOnly = version === 'reduced' || !!job;
    editor.setAttribute('aria-label', tab.toUpperCase() + ' ' + t(version, version === 'reduced' ? '精简代码' : '源代码'));
    editor.placeholder = tab === 'html' ? t('Paste your HTML here…', '在这里粘贴 HTML…') : t('Paste your CSS here…', '在这里粘贴 CSS…');
    const lines = editor.value.split('\n').length;
    text('numbers', Array.from({ length: lines }, (_, i) => i + 1).join('\n'));
    $('syntax').innerHTML = syntax(editor.value) + '\n';
    syncScroll();
    text('counts', lines + t(lines === 1 ? ' line' : ' lines', ' 行') + '  ·  ' + size(new TextEncoder().encode(editor.value).length));
    for (const key of ['html', 'css']) pressed(key + 'Tab', tab === key);
    $('version').hidden = !!job || !result;
    $('mode').hidden = !!result && !job;
    $('clear').hidden = version === 'reduced';
    $('use').hidden = version !== 'reduced';
    $('restore').hidden = !saved || version === 'reduced';
    pressed('original', version === 'original');
    pressed('reduced', version === 'reduced');
  }

  function reading(value) {
    if (!value.amount) return t('Fits', '正常');
    if (value.lines) return value.lines + t(' lines', ' 行');
    if (value.x !== undefined) return number(value.x) + ' × ' + number(value.y) + t(' px overlap', 'px 重叠');
    return number(value.amount) + t(' px overflow', 'px 溢出');
  }

  function setStatus(id, measurement, width) {
    const el = $(id);
    el.hidden = !measurement;
    el.replaceChildren();
    if (!measurement) return;
    const bad = !!measurement.amount;
    el.className = bad ? 'bad' : 'ok';
    const description = reading(measurement) + t(' at ', ' · ') + width + 'px';
    el.append(draw(document.createElement('i'), bad ? 'warning' : 'verified'), description);
  }

  function rangeOption() {
    const { width, control } = spec();
    const available = Boolean(control && width);
    $('range').disabled = !!job || !available;
    if (!available) $('range').checked = false;
    text('spanCount', available
      ? (Math.abs(width - control) + 1).toLocaleString(zh ? 'zh-CN' : 'en-US') + t(' widths', ' 个宽度')
      : t('Set widths', '需两个宽度'));
    $('range').parentElement.title = t('Check all integer widths between the two values, inclusive.', '检查两个宽度之间的每个整数宽度，含两端。');
  }

  const interval = ([a, b]) => (a === b ? a : a + '–' + b) + 'px';

  function goToWidth(width) {
    if (!result?.range) return;
    const s = spec();
    view = width === s.width ? 'fail' : width === s.control ? 'control' : 'scan';
    $('scrub').value = width;
    paintPreview();
  }

  function paintScan() {
    const range = result?.range;
    $('scanResult').hidden = !range;
    $('segments').replaceChildren();
    $('bands').replaceChildren();
    if (!range) return;
    const { from, to, count, failures } = range;
    const slider = $('scrub');
    slider.min = from;
    slider.max = to;
    text('scanLow', from + 'px');
    text('scanHigh', to + 'px');
    text('verifiedWidths', t('Verified at ' + count + ' widths', '已验证 ' + count + ' 个宽度'));
    for (const pair of failures) {
      const [start, end] = pair;
      const band = document.createElement('span');
      band.style.left = (start - from) * 100 / count + '%';
      band.style.width = (end - start + 1) * 100 / count + '%';
      $('bands').append(band);
      const button = document.createElement('button');
      const mid = Math.floor((start + end) / 2);
      button.textContent = interval(pair);
      button.title = t('Preview at ', '预览 ') + mid + 'px';
      button.onclick = () => goToWidth(mid);
      $('segments').append(button);
    }
  }

  function mark(box, name) {
    const m = document.createElement('div');
    m.className = 'marker ' + name;
    const px = n => n + 'px';
    Object.assign(m.style, {
      left: px(box.left), top: px(box.top),
      width: px(Math.max(1, box.width)), height: px(Math.max(1, box.height))
    });
    $('marks').append(m);
  }

  function previewLayout(reset = false) {
    const currentState = display();
    if (!currentState) return;
    const s = spec();
    const range = result?.range;
    const width = view === 'scan' ? Number($('scrub').value) : view === 'fail' ? s.width : s.control;
    const observation = view === 'scan' ? range?.[version][width - range.from] : currentState[view];
    if (!observation || !width) return;
    if (range) {
      const label = width + 'px · ' + reading(observation);
      $('scrub').value = width;
      $('scrub').setAttribute('aria-valuetext', label);
      text('reading', label);
      $('reading').classList.toggle('failing', !!observation.amount);
    }
    const { box: b, peerBox: p } = observation;
    const stage = $('stage');
    const scale = Math.min(1, (stage.clientWidth - 40) / width);
    if (scale <= 0) return;
    const board = $('board');
    const frame = $('frameWrap');
    const h = Math.max(80, Math.min(stage.clientHeight - 60, Math.ceil(800 * scale)));
    const w = width * scale;
    Object.assign(board.style, { width: width + 'px', height: '800px', transform: 'scale(' + scale + ')' });
    // The unscaled iframe must not reserve scrollable space at its original size.
    $('frameWrap').style.width = $('ruler').style.width = w + 'px';
    $('canvas').style.height = (800 * scale) + 'px';
    frame.style.height = h + 'px';
    text('rulerLabel', width + ' px' + (scale < .995 ? ' · ' + Math.round(scale * 100) + '%' : ''));
    $('marks').replaceChildren();
    if (overlay) {
      mark(b, observation.amount ? '' : 'good');
      if (p) mark(p, 'peer');
      if (observation.amount > 0) {
        switch (s.kind) {
          case 'overflow-x': mark({ ...b, left: b.left + b.width, width: observation.amount }, 'bad'); break;
          case 'overflow-y': mark({ ...b, top: b.top + b.height, height: observation.amount }, 'bad'); break;
          case 'overlap': mark({ left: Math.max(b.left, p.left), top: Math.max(b.top, p.top),
            width: observation.x, height: observation.y }, 'bad'); break;
          case 'wrap': mark(b, 'bad'); break;
        }
      }
    }
    if (reset) {
      const bottom = (b.top + b.height) * scale;
      frame.scrollTop = bottom > h - 8 && b.height * scale < h ? Math.max(0, bottom - h + 32) : 0;
      frame.scrollLeft = 0;
    }
  }

  function paintPreview() {
    const state = display(), s = spec();
    $('empty').hidden = !!state;
    $('frameWrap').hidden = $('ruler').hidden = !state;
    $('viewports').hidden = !state;
    $('pass').hidden = !s.control;
    $('overlay').disabled = !state;
    $('excluded').hidden = !state?.excluded;
    if (view === 'control' && !s.control) view = 'fail';
    text('fail', s.width + 'px');
    text('pass', (s.control || '') + 'px');
    pressed('fail', view === 'fail');
    pressed('pass', view === 'control');
    pressed('overlay', overlay);
    setStatus('observed', state?.fail, s.width);
    setStatus('passing', state?.control, s.control);
    if (!state) {
      $('preview').removeAttribute('srcdoc');
      $('empty').querySelector('p').textContent = t('Paste HTML and choose a target to see its layout.', '请粘贴 HTML 并选择要检查的元素。');
      return;
    }
    previewLayout(true);
    // The frame has no script access. This string is the same static page
    // rechecked by the reducer, not the raw contents of the editor.
    if ($('preview').srcdoc !== state.document) $('preview').srcdoc = state.document;
  }

  function paintResult() {
    paintScan();
    $('result').hidden = !result;
    $('evidence').hidden = !result?.causes.length;
    $('effects').replaceChildren();
    if (!result) return;
    const { before, after, checks, causes, limited } = result;
    const percent = Math.round(100 * (1 - after.bytes / before.bytes));
    const delta = percent > 0 ? percent + t('% smaller', '% 精简') : t('No further reduction', '无法继续精简');
    text('score', delta + ' · ' + reading(after.fail) + t(' at ', ' · ') + spec().width + 'px');
    text('detail', size(before.bytes) + ' → ' + size(after.bytes) + '  ·  ' +
      before.elements + ' → ' + after.elements + t(' elements', ' 个元素') + '  ·  ' +
      checks + t(' trials', ' 次试验') + (limited ? t(' (limit reached)', '（达到上限）') : ''));
    for (const cause of causes) {
      const row = document.createElement('div');
      row.className = 'effect';
      for (const code of [cause.selector, cause.declaration]) {
        const cell = document.createElement('code');
        cell.textContent = code;
        row.append(cell);
      }
      const outcome = document.createElement('span');
      outcome.className = cause.collapsed ? 'collapsed' : cause.without ? '' : 'absent';
      const unit = spec().kind === 'overlap' ? ' px²' : ' px';
      const change = spec().kind === 'wrap'
        ? (cause.before + 1) + ' → ' + (cause.without + 1) + t(' lines', ' 行')
        : number(cause.before) + ' → ' + number(cause.without) + unit;
      outcome.textContent = cause.width + 'px · ' + (cause.collapsed ? t('Box collapsed', '元素尺寸变为 0') : change);
      row.append(outcome);
      $('effects').append(row);
    }
  }

  function measure() {
    clearTimeout(timer);
    rangeOption();
    let error;
    try {
      measured = source.html.trim() ? PeelCSS.analyze(spec()) : null;
      error = measured?.problem;
      const { range, width, control } = spec();
      if (!error && range && Math.abs(width - control) > 1500)
        error = 'Choose a range spanning at most 1,500 px.';
    } catch (e) { measured = null; error = e.message; }
    notice(localize(error));
    $('run').disabled = !job && (!measured || !!error);
    paintPreview();
  }
  function change() {
    rangeOption();
    result = null;
    sample = '';
    $('examples').value = '';
    version = 'original';
    view = 'fail';
    $('run').disabled = true;
    $('peerField').hidden = $('kind').value !== 'overlap';
    $('target').placeholder = ['overlap','wrap'].includes($('kind').value) ? '.selector' : t('Whole page', '整页');
    paintResult();
    paintEditor();
    clearTimeout(timer);
    timer = setTimeout(measure, 200);
  }

  function replace(data, remember = true) {
    if (job) return;
    if (remember && (source.html || source.css)) saved = { ...spec(), id: sample, tab };
    source = { html: data.html || '', css: data.css || '' };
    sample = data.id || '';
    for (const name of fields) $(name).value = data[name] ?? '';
    $('range').checked = !!data.range;
    $('peerField').hidden = $('kind').value !== 'overlap';
    tab = data.tab || 'html';
    version = 'original';
    view = 'fail';
    result = null;
    labels();
    paintEditor(true);
    paintResult();
    measure();
  }

  function running(busy) {
    for (const el of [...fields.map($), $('examples'), $('open'), $('clear'), $('restore'), $('language')]) el.disabled = busy;
    rangeOption();
    $('run').disabled = false;
    editor.readOnly = busy || version === 'reduced';
    draw($('run').querySelector('i'), busy ? 'x' : 'reduce');
    $('run').querySelector('span').textContent = busy ? t('Stop', '停止') : t('Reduce code', '精简代码');
    $('progress').hidden = true;
  }

  async function run() {
    if (job) { job.abort(); return; }
    measure();
    if (!measured || $('run').disabled) return;
    job = new AbortController();
    running(true);
    try {
      result = await PeelCSS.reduce(spec(), {
        signal: job.signal,
        onProgress({ phase, width, from, to, checks }) {
          $('progress').hidden = false;
          text('progress', phase === 'Scan'
            ? t('Checking widths · ', '正在检查宽度 · ') + (width - from + 1) + ' / ' + (to - from + 1)
            : t('Testing removals · ', '正在验证删减 · ') + checks);
        }
      });
      version = 'reduced';
      view = 'fail';
      tab = result.css ? 'css' : 'html';
      paintResult();
      text('announce', $('score').textContent + '. ' + $('detail').textContent);
      if (matchMedia('(max-width:820px)').matches) $('result').scrollIntoView({ block: 'start' });
    } catch (e) {
      if (e.name === 'AbortError') toast(t('Stopped. Source preserved.', '已停止，保留原始代码。'));
      else notice(localize(e.message));
    } finally {
      job = null;
      running(false);
      paintEditor(true);
      paintPreview();
    }
  }

  function save(name, data, type = 'text/html;charset=utf-8') {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([data], { type }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      toast(t('Copied to clipboard', '已复制'));
    } catch {
      const el = document.createElement('textarea');
      el.value = value;
      document.body.append(el);
      el.select();
      const ok = document.execCommand('copy');
      el.remove();
      toast(ok ? t('Copied to clipboard', '已复制') : t('Clipboard unavailable. Select the code manually.', '无法使用剪贴板，请手动选择代码。'));
    }
  }

  function markdown() {
    const s = spec(), { after } = result;
    const title = $('kind').selectedOptions[0].textContent;
    const targets = [s.target || 'html', s.kind === 'overlap' ? s.peer : ''].filter(Boolean).join(' ↔ ');
    const code = result.document.trimEnd();
    const fence = String.fromCharCode(96).repeat(Math.max(3, ...Array.from(code.matchAll(/\x60+/g), m => m[0].length + 1)));
    const out = [ '### ' + title, '', t('Target', '选择器') + '  ' + escape(targets).replaceAll(String.fromCharCode(96), '&#96;').replace(/\s+/g, ' '),
      '', '- ' + s.width + ' × 800 px — ' + reading(after.fail) ];
    if (s.control) out.push('- ' + s.control + ' × 800 px — ' + reading(after.control));
    if (result.range) {
      const { from, to, count, failures } = result.range;
      out.push('- ' + t('Verified at ' + count + ' widths', '已验证 ' + count + ' 个宽度') +
        ' (' + interval([from, to]) + ')', '- ' + t('Fails at ', '出错区间为 ') + failures.map(interval).join(t(', ', '、')));
    }
    out.push('', t('Open this HTML at the viewport sizes above.', '用上述视口尺寸打开此 HTML。'), '',
      fence + 'html', code, fence, '');
    return out.join('\n');
  }

  async function openFile(file) {
    if (!file || job) return;
    if (file.size > 300000) return notice(t('Choose a file smaller than 300 KB.', '请选择小于 300 KB 的文件。'));
    if (!/\.(html?|css|txt)$/i.test(file.name)) return notice(t('Choose HTML, CSS or plain text.', '请选择 HTML、CSS 或纯文本文件。'));
    try {
      const contents = await file.text();
      if (/\.css$/i.test(file.name)) replace({ ...spec(), css: contents, tab: 'css' });
      else replace({ html: contents, css: '', kind: 'overflow-x', width: 390 });
    } catch { notice(t('Could not read this file. Try pasting its text.', '无法读取文件，请直接粘贴文本。')); }
  }

  function expand() {
    const panel = document.querySelector('.preview');
    const expanded = panel.classList.toggle('expanded');
    draw($('expand').querySelector('i'), expanded ? 'x' : 'expand');
    pressed('expand', expanded);
    previewLayout(true);
  }

  for (const key of ['html', 'css']) $(key + 'Tab').onclick = () => { tab = key; paintEditor(true); };
  for (const id of ['original', 'reduced']) $(id).onclick = () => {
    if (!result || job) return;
    version = id;
    paintEditor(true);
    paintPreview();
  };
  $('examples').onchange = e => replace(examples.find(ex => ex.id === e.target.value));
  $('use').onclick = () => {
    if (!result) return;
    replace({ ...spec(), html: result.html, css: result.css, tab });
    saved.tab = 'html';
    editor.focus();
  };
  $('clear').onclick = () => {
    replace({ kind: 'overflow-x', width: 390 });
    editor.focus();
  };
  $('restore').onclick = () => { const data = saved; saved = null; if (data) replace(data, false); };
  $('open').onclick = () => $('file').click();
  $('file').onchange = e => { openFile(e.target.files[0]); e.target.value = ''; };
  $('run').onclick = run;
  $('copy').onclick = () => copy(editor.value);
  $('markdown').onclick = () => copy(markdown());
  $('download').onclick = () => save('repro.html', result.document);
  $('offline').onclick = () => save('peelcss.html', offlineApp);
  $('help').onclick = () => $('guide').showModal();
  $('language').onclick = () => {
    zh = !zh; labels(); paintEditor(); measure(); paintResult();
  };
  $('scrub').oninput = e => goToWidth(Number(e.target.value));
  $('fail').onclick = () => { view = 'fail'; paintPreview(); };
  $('pass').onclick = () => { view = 'control'; paintPreview(); };
  $('overlay').onclick = () => { overlay = !overlay; pressed('overlay', overlay); previewLayout(); };
  $('expand').onclick = expand;
  new ResizeObserver(() => previewLayout()).observe($('stage'));
  for (const name of [...fields, 'range']) $(name).addEventListener('input', () => {
    if (version === 'reduced') {
      version = 'original';
      paintEditor(true);
    }
    change();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.querySelector('.expanded')) { expand(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !$('guide').open && !job) {
      e.preventDefault();
      run();
    }
  });
  editor.oninput = () => { source[tab] = editor.value; change(); };
  editor.onscroll = syncScroll;
  document.addEventListener('dragover', e => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    document.body.classList.add('dropping');
  });
  document.addEventListener('dragleave', e => {
    if (!e.relatedTarget) document.body.classList.remove('dropping');
  });
  document.addEventListener('drop', e => {
    document.body.classList.remove('dropping');
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    openFile(e.dataTransfer.files[0]);
  });

  // Only built-in examples can be opened by URL. Never put user snippets in URLs.
  const params = new URLSearchParams(location.search);
  if (['en', 'zh'].includes(params.get('lang'))) zh = params.get('lang') === 'zh';
  replace(examples.find(ex => ex.id === params.get('example')) || examples[0], false);
})();
