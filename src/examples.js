// Synthetic examples. Only the labels change when the interface language changes.
window.PeelExamples = [
  {
    id: 'ticket', name: ['Boarding pass', '登机牌'], kind: 'overflow-x', target: '.barcode',
    width: 390, control: 768,
    html: `<article class="pass">
  <header>
    <b>Orbit Air</b>
    <span>Boarding pass</span>
  </header>
  <section class="route">
    <div>SFO<small>San Francisco</small></div>
    <i></i>
    <div>JFK<small>New York</small></div>
  </section>
  <section class="info">
    <div>Flight<b>OA 246</b></div>
    <div>Gate<b>A12</b></div>
    <div>Seat<b>18F</b></div>
    <div>Boarding<b>08:40</b></div>
  </section>
  <footer class="barcode">
    <div class="stripes"></div>
  </footer>
</article>`,
    css: `body {
  margin: 0;
  background: #f6f6f9;
  color: #171922;
  font: 15px Arial, sans-serif;
}

.pass {
  box-sizing: border-box;
  width: calc(100% - 48px);
  max-width: 500px;
  margin: 26px auto;
  padding: 24px;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 4px 16px #1c184014;
}

header, section {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

header {
  margin: -24px -24px 0;
  padding: 16px 24px;
  background: #ffcc50;
  border-radius: 18px 18px 0 0;
}

header b {
  font-size: 19px;
  font-style: italic;
  letter-spacing: -0.6px;
}

header span {
  font-size: 12px;
  font-weight: bold;
}

.route {
  padding: 22px 0 19px;
  font: bold 36px/1 Arial, sans-serif;
  letter-spacing: -1.4px;
}

.route div:last-child {
  text-align: right;
}

.route small {
  display: block;
  margin-top: 5px;
  font: 12px Arial, sans-serif;
  color: #62626e;
  letter-spacing: 0;
}

.route i {
  flex: 1;
  border-top: 2px dotted #aaa;
  margin: 0 12px 12px;
}

.route i::after {
  content: "";
  display: block;
  width: 34px;
  height: 22px;
  margin: -12px auto;
  background: #1d1a25;
  border-inline: 5px solid white;
  clip-path: polygon(0 18%, 19% 18%, 30% 42%, 47% 42%,
    35% 0, 47% 0, 69% 42%, 88% 42%, 100% 50%, 88% 58%,
    69% 58%, 47% 100%, 35% 100%, 47% 58%, 30% 58%,
    19% 82%, 0 82%, 12% 50%);
}

.info {
  color: #62626e;
  font-size: 12px;
  padding: 18px 0;
  border-top: 1px dashed #c4c4c8;
}

.info b {
  display: block;
  color: #171922;
  font-size: 16px;
  margin-top: 4px;
}

.barcode {
  margin-top: 4px;
}

.stripes {
  min-width: 336px;
  height: 38px;
  background: repeating-linear-gradient(to right,
    #181822 0 3px, white 3px 5px, #181822 5px 7px,
    white 7px 9px, #181822 9px 10px, white 10px 13px,
    #181822 13px 19px, white 19px 22px);
}`
  },
  {
    id: 'overlap', name: ['Overlapping actions', '按钮重叠'], kind: 'overlap',
    target: '.edit', peer: '.send', width: 375, control: 650,
    html: `<main>
  <small>CAMPAIGN 12</small>
  <h1>Summer newsletter</h1>
  <p>Share the latest issue with 820 readers.</p>
  <footer>
    <button class="edit">Edit draft</button>
    <button class="send">Send now</button>
  </footer>
</main>`,
    css: `body { margin: 0; background: #f4f2fb; font: 14px Arial; }
main { margin: 30px; padding: 24px; border-radius: 14px; background: white }
small { color: #6543c9; font-weight: bold; letter-spacing: 1px }
h1 { font-size: 24px; margin: 12px 0 }
p { color: #646170 }
footer { display: flex; justify-content: space-between; margin-top: 28px }
button { flex: none; width: 148px; height: 46px; font: bold 15px Arial; border: 0; border-radius: 8px }
.edit { background: #e3dcfb; color: #38266f }
.send { background: #5431bf; color: white }
@media (max-width: 450px) {
  footer { justify-content: flex-start }
  .send { margin-left: -30px }
}`
  },
  {
    id: 'wrap', name: ['Wrapped heading', '标题换行'], kind: 'wrap',
    target: 'h1', width: 360, control: 720,
    html: `<main>
  <small>THE FIELD GUIDE</small>
  <h1>Walking in the Dolomites</h1>
  <p>Three days on the trail · 12 km</p>
</main>`,
    css: `body { margin: 0; font-family: Arial, sans-serif; background: #f3f5ef; }
main { margin: 24px; background: #203d32; color: white; padding: 28px; border-radius: 12px; }
small { color: #bceab8; letter-spacing: 2px; }
h1 { font-size: 32px; line-height: 1.12; letter-spacing: -0.5px; }
p { margin: 0; color: #d8e3df; }`
  },
  {
    id: 'clipping', name: ['Clipped note', '文字裁切'], kind: 'overflow-y',
    target: 'p', width: 375, control: 800,
    html: `<aside>
  <strong>Delivery instructions</strong>
  <p>Leave the package with the front desk on the second floor. Ring the bell twice.</p>
</aside>`,
    css: `body { margin: 0; background: #fffaf4; font-family: Arial, sans-serif; }
aside { margin: 26px; background: #ffdfcf; border-radius: 14px; padding: 24px; }
strong { font-size: 20px; }
p { font-size: 18px; line-height: 26px; height: 52px; overflow: hidden; }`
  },
  {
    id: 'breakpoints', name: ['Hidden breakpoint', '隐藏断点'], kind: 'overflow-x',
    target: '.tray', width: 390, control: 768, range: true,
    html: `<header>
  <small>EXPRESS · LINE 2</small>
  <h1>Airport shuttle</h1>
</header>
<section class="tray">
  <div class="route">
    <span>Central</span>
    <span>Harbor</span>
    <span>Terminal 1</span>
    <span>Terminal 2</span>
  </div>
</section>
<footer>Boarding opens in 6 minutes</footer>`,
    css: `body {
  margin: 0;
  font: 16px Arial, sans-serif;
  color: #151d36;
  background: #f7f6f1;
}
header { padding: 34px 24px 24px; }
small { letter-spacing: 2px; color: #5142cc; }
h1 { margin: 10px 0; }
.tray { overflow: hidden; }
.route {
  display: flex;
  align-items: center;
  width: 450px;
  height: 100px;
  background: #22234e;
  color: #fff;
}
.route span {
  flex: 1;
  border-top: 4px solid #c4f67e;
  padding-top: 16px;
  text-align: center;
  font-size: 14px;
}
.route span::before {
  content: "";
  display: block;
  width: 10px; height: 10px;
  margin: -26px auto 12px;
  background: #22234e;
  border: 3px solid #c4f67e;
  border-radius: 50%;
}
@media (min-width: 501px) and (max-width: 505px) {
  .route { width: 560px; }
}
footer { padding: 24px; font-size: 14px; }`
  }
];
