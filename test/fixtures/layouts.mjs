// Standalone examples without any copied applications or external resources.
const base = `
body { margin:0; color:#363455; font-family:Arial,sans-serif; }
h2 { margin:0; padding-block:12px; }
aside { color:#716e85; }
.unused { display:flex; line-height:1.5; }
`;

function example(id, elements, css, settings = {}) {
  return {
    id,
    target: '.case',
    html: '<header><h2>Sample preview</h2></header>' + elements + '<aside>Updated today</aside>',
    css: base + css, kind: 'overflow-x', width: 320, control: 640, range: true,
    ...settings
  };
}

export const cases = [
  example('flex-min-content',
    '<main class="case"><b>Key</b><span>TRACK-6670-81-LONG-LABEL-EXAMPLE-99</span></main>',
    '.case {display:flex;gap:14px} b{flex:none;width:94px} span{font:16px monospace;white-space:nowrap}'),
  example('grid-minimum',
    '<section class="case"><div>Article</div><p>Intro</p></section>',
    '.case{display:grid;grid-template-columns:190px minmax(200px,1fr);column-gap:18px}p{padding:3px}'),
  example('nested-box-sizing',
    '<article class="case"><form><input type="text" placeholder="Filter"></form></article>',
    'form{max-width:388px}input{width:100%;padding:12px 20px;border:1px solid;box-sizing:content-box}'),
  example('absolute-badge',
    '<div class="case"><div>Results</div><b>SALE</b></div>',
    '.case {position:relative;height:32px}.case b{position:absolute;left:315px;top:0;width:75px}'),
  example('css-variable',
    '<main class="case" style="--cell:95px;--gap:16px;--accent:red"><section>Tile</section></main>',
    'main section{width:calc(var(--cell)*4 + var(--gap)*3);color:var(--accent)}'),
  example('container-query',
    '<article><main class="case"><div>Product name</div></main></article>',
    'article{container-type:inline-size}@container(max-width:410px){.case div{width:455px}}'),
  example('cascade-layers',
    '<section class="case"><p>Featured</p></section>',
    '@layer layout{.case p{min-width:400px}}@layer paint{p{background:linen;font-weight:600}}'),
  example('css-nesting',
    '<section class="case"><div class="product">Lamp</div></section>',
    '.case {display:block;& > .product {width:420px; padding-inline:8px;}}'),
  example('layer-order',
    '<main class="case"><div>Transfer</div></main>',
    '@layer defaults, tickets; @layer tickets{main div{width:410px}} @layer defaults{main div{width:195px}}'),
  example('empty-layer-order',
    '<main class="case"><div>Seat</div></main>',
    '@layer defaults{} @layer tickets{main div{width:418px}} @layer defaults{main div{width:195px}}'),
  example('nested-media-declarations',
    '<main class="case"><div>Departures</div></main>',
    'main div{width:200px; @media (max-width:397px){width:417px} @media(width:505px){width:540px}}'),
  example('declarations-after-nesting',
    '<main class="case"><div>Boarding</div></main>',
    'main div{width:225px; & span{color:red} width:438px; @media(width:488px){width:552px} padding:0 5px}'),
  example('reverse-control',
    '<div class="case"><div>Label</div></div>',
    '@media (min-width:600px){.case > div{width:715px}}',
    { width: 640, control: 320 }),
  example('page-overflow',
    '<main><div>Headline</div></main>',
    'main {margin-inline:24px} main div{min-width:400px}', { target: '' }),
  example('card-height',
    '<section class="case"><p>First line</p><p>Second line</p></section>',
    '.case{height:48px;overflow:hidden}p{margin:0;line-height:35px}@media(min-width:440px){.case{display:flex;gap:14px}}',
    { kind: 'overflow-y' }),
  example('badge-overlap',
    '<main><b class="case">In stock</b><span class="flag">Sale</span></main>',
    'main{position:relative;height:80px}b,span{position:absolute;top:0;height:34px}b{left:25px;width:210px}span{right:25px;width:120px}',
    { kind: 'overlap', peer: '.flag' }),
  example('latin-wrap',
    '<p class="case">A mountain trail along the coast</p>',
    'p{font:24px/36px monospace;padding:0;margin:0}',
    { kind: 'wrap' }),
  example('cjk-wrap',
    '<p class="case" lang="zh">请在发车前十分钟到达车站入口排队</p>',
    '.case{font:24px/36px system-ui;margin:0;letter-spacing:1px}',
    { kind: 'wrap' }),
  example('single-pixel-query',
    '<main class="case"><div>Track</div></main>',
    '.case > div{width:340px} @media(width:502px){.case > div{width:540px}}')
];
