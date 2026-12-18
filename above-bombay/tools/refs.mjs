// Render every pose in refs/manifest.json from the 3D model (no photographs),
// at the size the generated image should have. node tools/refs.mjs <html> <outdir> [filter]
import { chromium } from 'playwright';
import fs from 'node:fs';
const [html, out, only] = process.argv.slice(2);
const list = JSON.parse(fs.readFileSync('refs/manifest.json', 'utf8')).filter((r) => !only || new RegExp(only).test(r.file));
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const groups = {};
for (const r of list) (groups[r.size + '|' + (r.rail || '') + '|' + (r.fov || '')] ||= []).push(r);
for (const g of Object.values(groups)) {
  const [w, h] = g[0].size;
  const page = await b.newPage({ viewport: { width: w, height: h } });
  await page.addInitScript(({ rail, fov }) => { window.__manual = true; window.__benchmark = true; window.__noplates = true; if (rail) window.__rail = rail; if (fov) window.__fov = fov; }, { rail: g[0].rail, fov: g[0].fov });
  await page.goto('file://' + process.cwd() + '/' + html);
  await page.waitForFunction(() => window.ready, null, { polling: 200, timeout: 300000 });
  for (const r of g) {
    const data = await page.evaluate((r) => {
      review.env(16.5, false);
      if (r.kind === 'station') {
        review.place(...r.at);
        review.doors(1);
        for (let i = 0; i < 4; i++) review.render(0.4);
        review.place(...r.at);
        review.render(0.05);
      } else {
        review.orbit(r.orbit || 0, 1);
        for (let i = 0; i < 4; i++) review.step(r.p, 20 + i * 0.05);
      }
      return document.querySelector('canvas').toDataURL('image/png').split(',')[1];
    }, r);
    fs.writeFileSync(out + '/' + r.file + '.png', Buffer.from(data, 'base64'));
    console.log(r.file);
  }
  await page.close();
}
await b.close();
