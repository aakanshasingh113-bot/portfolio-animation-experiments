import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/tmp/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
});
const page = await b.newPage({ viewport: { width: 640, height: 400 } });
page.on('pageerror', (e) => console.log(e));
// Exercise the unmodified controller at fixed time deltas, suppressing only expensive GPU draws in between checkpoints.
await page.addInitScript(() => {
  let rafs = [];
  window.requestAnimationFrame = (f) => rafs.push(f);
  window.tick = (t) => {
    let arr = rafs;
    rafs = [];
    arr.forEach((f) => f(t));
  };
  for (let name of [
    'drawElements',
    'drawArrays',
    'drawElementsInstanced',
    'drawArraysInstanced',
    'clear',
  ]) {
    const proto = WebGL2RenderingContext.prototype,
      orig = proto[name];
    proto[name] = function (...args) {
      if (window.paint) return orig.apply(this, args);
    };
  }
});
await page.goto('file://' + process.cwd() + '/dist/index.html');
await page.waitForFunction(() => window.ready, null, { polling: 100 });
await page.evaluate(() => {
  window.t = 0;
  window.run = (n, dt = 125) => {
    for (let i = 0; i < n; i++) tick((t += dt));
  };
  window.act = (a) => document.querySelector('[data-act="' + a + '"]').click();
  window.ptr = (kind, x, y) => {
    let c = document.querySelector('canvas');
    c.setPointerCapture = () => {};
    c.dispatchEvent(
      new PointerEvent('pointer' + kind, {
        pointerId: 9,
        pointerType: innerWidth < 600 ? 'touch' : 'mouse',
        clientX: x,
        clientY: y,
        bubbles: true,
      }),
    );
  };
  window.tap = (...p) => {
    ptr('down', ...p);
    ptr('up', ...p);
  };
  window.textVisible = () => document.body.innerText.trim().slice(0, 50);
});
await page.setViewportSize({width:390,height:844})
await page.evaluate(()=>{review.set(3);review.command(10);run(100,40)})
const samples=[]
for(const [width,height] of [[844,390],[390,844],[844,390],[390,844]]){
 const before=await page.evaluate(()=>review.state())
 await page.setViewportSize({width,height})
 const after=await page.evaluate(()=>{run(1,0);return review.state()})
 samples.push({width,height,before,after})
 assert.deepEqual(before,after)
 if(samples.length===2)await page.evaluate(()=>{run(200,50);review.navigate('Dining');run(90,40)})
}
console.log(samples)
fs.writeFileSync('evidence/rotation.json',JSON.stringify(samples,null,2))
await b.close()
