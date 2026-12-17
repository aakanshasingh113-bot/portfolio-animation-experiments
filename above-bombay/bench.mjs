import { chromium } from 'playwright';
import fs from 'node:fs';
const before = process.argv.includes('--before');
let b = await chromium.launch({
  executablePath: process.env.CHROME || '/tmp/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
});
const tab = await b.newPage({ viewport: { width: 800, height: 450 } });
tab.on('pageerror', (e) => console.log(e));
tab.on('console', (e) => {
  if (e.type() === 'error') console.log(e.text().slice(0, 500));
});
await tab.addInitScript(() => {
  window.__manual = true;
  window.__benchmark = true;
});
await tab.goto(
  'file://' + process.cwd() + (before ? '/backup/Above-Bombay-2.html' : '/dist/index.html'),
);
await tab.waitForFunction(() => window.ready, null, {
  polling: 100,
  timeout: 90000,
});
const samples = await tab.evaluate(() => {
  const gl = document.querySelector('canvas').getContext('webgl2'),
    buf = new Uint8Array(4),
    rows = [];
  for (const p of [
    0, 0, 1, 2, 3, 3.5, 4, 4.3, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10,
  ]) {
    let time = performance.now();
    review.step(p, p * 1.8);
    let submit = performance.now() - time;
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    let { calls, triangles } = review.info();
    rows.push({
      p,
      submit: +submit.toFixed(2),
      ms: +(performance.now() - time).toFixed(2),
      calls,
      triangles,
    });
  }
  return rows.slice(1);
});
let sorted = samples.map((i) => i.ms).sort((a, b) => a - b);
console.log(samples, {
  median: sorted[9],
  mean: sorted.reduce((a, b) => a + b) / 19,
  p95: sorted[18],
});
fs.writeFileSync(
  'evidence/' + (before ? 'before' : 'after') + '.json',
  JSON.stringify(samples, null, 2),
);
await b.close();
