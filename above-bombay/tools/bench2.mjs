// Same-machine comparison of the pre-photograph build (backup/Above-Bombay-3.html)
// and the current dist build: time to ready, frame time along the path, draw calls.
// Software renderer (SwiftShader) only: absolute numbers are not GPU numbers.
// node tools/bench2.mjs <html> <label> [W H]
import { chromium } from 'playwright';
import fs from 'node:fs';
const [file, label, W = 800, H = 450] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const tab = await b.newPage({ viewport: { width: +W, height: +H } });
await tab.addInitScript(() => { window.__manual = true; window.__benchmark = true; });
const t0 = Date.now();
await tab.goto('file://' + process.cwd() + '/' + file);
await tab.waitForFunction(() => window.ready, null, { polling: 50, timeout: 600000 });
const ready = Date.now() - t0;
const rows = await tab.evaluate(async () => {
  const gl = document.querySelector('canvas').getContext('webgl2'), buf = new Uint8Array(4), out = [];
  for (const p of [0, 0, 1, 2, 3, 4, 5, 6, 7, 7.8, 8.5, 9, 9.25, 9.6, 10]) {
    review.step(p, 20); if (review.loads) await review.loads();
    const t = performance.now(); review.step(p, 20.05); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    const { calls, triangles } = review.info(); out.push({ p, ms: +(performance.now() - t).toFixed(1), calls, triangles });
  }
  return out.slice(1);
});
const heap = await tab.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
const ms = rows.map((r) => r.ms).sort((a, b) => a - b);
const res = { label, file, viewport: W + 'x' + H, bytes: fs.statSync(file).size, readyMs: ready, heapMB: heap, medianFrameMs: ms[Math.floor(ms.length / 2)], p95FrameMs: ms[Math.floor(ms.length * 0.95)], rows };
console.log(JSON.stringify({ ...res, rows: undefined }));
fs.writeFileSync('evidence/photo-' + label + '.json', JSON.stringify(res, null, 2));
await b.close();
