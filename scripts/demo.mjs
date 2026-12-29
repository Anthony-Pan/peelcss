// Capture actual application states. Optional: requires Chromium and ffmpeg.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const base = new URL('../docs/index.html', import.meta.url);
const dir = fileURLToPath(new URL('../.work/demo/', import.meta.url));
await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
const frames = [];
try {
  const page = await browser.newPage({ viewport: { width: 1250, height: 930 }, reducedMotion: 'reduce' });
  await page.goto(base.href + '?lang=en');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForSelector('#observed');
  await page.screenshot({ path: 'docs/preview.png' });

  async function capture(seconds, control) {
    if (control) await page.hover(control);
    await page.waitForTimeout(90);
    const name = 'frame-' + frames.length + '.png';
    await page.screenshot({ path: dir + name });
    frames.push("file '" + name + "'\nduration " + seconds);
  }
  await capture(2.3);
  await capture(.7, '#pass');
  await page.click('#pass');
  await capture(1.5);
  await page.click('#fail');
  await capture(1.3, '#run');
  await page.click('#run');
  await page.waitForSelector('#score');
  await page.mouse.move(0, 0);
  await capture(2.8);
  await page.click('#htmlTab');
  await capture(1.6);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await capture(2.8);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('#original');
  await page.mouse.move(0, 0);
  await capture(1.8);

  await page.selectOption('#examples', 'breakpoints');
  await page.click('#run');
  await page.locator('#segments button').last().click();
  await page.click('#original');
  await page.click('#htmlTab');
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.setViewportSize({ width: 1250, height: 1260 });
  await page.waitForFunction(() => document.querySelector('#scrub').value === '503');
  const clip = await page.evaluate(() => {
    const { x, y, width } = document.querySelector('#scanResult').getBoundingClientRect();
    const { bottom } = document.querySelector('.workspace').getBoundingClientRect();
    return { x: x - 12, y: y - 12, width: width + 24, height: bottom - y + 24 };
  });
  await page.screenshot({ path: 'docs/breakpoints.png', clip });
} finally { await browser.close(); }
await writeFile(dir + 'frames.txt', frames.join('\n') + "\nfile 'frame-0.png'\n");
execFileSync('ffmpeg', ['-v','error','-y','-f','concat','-i',dir+'frames.txt',
  '-filter_complex','fps=5,scale=1100:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[pal];[b][pal]paletteuse=dither=bayer:bayer_scale=4',
  '-loop','0','docs/demo.gif'], { stdio: 'inherit' });
