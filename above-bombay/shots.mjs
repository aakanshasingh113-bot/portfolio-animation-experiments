// Matched camera positions for before/after comparisons.
// node shots.mjs <html> <outdir> [width height] [name regex]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const [file = 'dist/index.html', out = 'shots/after', W = 1280, H = 720, only] =
  process.argv.slice(2);
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/opt/pw-browsers/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
const page = await b.newPage({ viewport: { width: +W, height: +H } });
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400)));
page.on('console', (e) => {
  if (e.type() === 'error' || e.type() === 'warning') console.log('console', e.text().slice(0, 400));
});
await page.addInitScript(() => {
  window.__manual = true;
  window.__benchmark = true;
});
await page.goto('file://' + path.resolve(file));
await page.waitForFunction(() => window.ready, null, { polling: 200, timeout: 300000 });
fs.mkdirSync(out, { recursive: true });
// [name, p, env hour, rain, interior room or [x,z,yaw,pitch]]
const shots = [
  ['01-skyline', 0, 16.5, false],
  ['02-cityscape', 1.4, 16.5, false],
  ['03-tower', 3, 16.5, false],
  ['04-approach', 4.6, 16.5, false],
  ['05-facade', 5.8, 16.5, false],
  ['06-balcony-glass', 7.2, 16.5, false],
  ['07-entrance', 8.8, 16.5, false],
  ['08-living', 10, 16.5, false, 'Living room'],
  ['09-living-reverse', 10, 16.5, false, [0, 3.2, Math.PI, -0.05]],
  ['10-dining', 10, 16.5, false, 'Dining'],
  ['11-kitchen', 10, 16.5, false, 'Show kitchen'],
  ['12-primary-suite', 10, 16.5, false, 'Primary suite'],
  ['13-bedroom', 10, 16.5, false, 'Bedroom 3'],
  ['14-primary-bath', 10, 16.5, false, 'Primary bath'],
  ['15-study', 10, 16.5, false, 'Study'],
  ['16-dressing', 10, 16.5, false, 'Dressing'],
  ['17-window-view', 10, 16.5, false, 'Sea terrace'],
  ['18-morning', 0, 8, false],
  ['19-golden', 3, 18.2, false],
  ['20-night', 3, 21, false],
  ['21-monsoon', 3, 14, true],
  ['22-night-living', 10, 21, false, 'Living room'],
  ['23-monsoon-living', 10, 14, true, 'Living room'],
  ['24-bath2', 10, 16.5, false, 'Bath 3'],
];
for (const [name, p, hour, rain, where] of shots) {
  if (only && !new RegExp(only).test(name)) continue;
  const t0 = Date.now();
  const data = await page.evaluate(
    async ({ p, hour, rain, where }) => {
      review.env(hour, rain);
      if (where) {
        if (typeof where === 'string') review.jump(where);
        else review.place?.(...where);
        if (!review.place && Array.isArray(where)) review.jump('Living room');
      }
      if (where) review.render(0.05);
      else review.step(p, 20);
      await review.loads();
      // settle weather/time lerps and shadows
      for (let i = 0; i < 6; i++) {
        if (!where) review.step(p, 20 + i * 0.05);
        else review.render(0.4);
      }
      review.env(hour, rain);
      if (!where) review.step(p, 20.3);
      else review.render(0.05);
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.92).split(',')[1];
    },
    { p, hour, rain, where },
  );
  fs.writeFileSync(path.join(out, name + '.jpg'), Buffer.from(data, 'base64'));
  console.log(name, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
await b.close();
