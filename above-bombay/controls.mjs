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
let data = await page.evaluate(() => {
  const c = document.querySelector('canvas'),
    wheel = (d) => c.dispatchEvent(new WheelEvent('wheel', { deltaY: d }));
  const log = {},
    P = () => review.pose()[6];
  review.set(0);
  run(1);
  wheel(30);
  run(6, 16);
  log.slow = P();
  for (let i = 0; i < 15; i++) wheel(150);
  run(10, 16);
  log.rapid = P();
  wheel(-130);
  run(12, 16);
  log.reverse = P();
  review.set(0);
  ptr('down', 200, 300);
  ptr('move', 200, 150);
  run(7, 16);
  log.drag = P();
  ptr('up', 200, 150);
  review.command(3);
  run(120, 50);
  log.tower = review.state();
  ptr('down', 200, 300);
  ptr('move', 350, 300);
  ptr('up', 350, 300);
  run(20, 40);
  function touch(kind, id, x) {
    c.dispatchEvent(
      new PointerEvent('pointer' + kind, {
        pointerId: id,
        pointerType: 'touch',
        clientX: x,
        clientY: 200,
        bubbles: true,
      }),
    );
  }
  touch('down', 2, 40);
  touch('down', 3, 150);
  touch('move', 3, 310);
  touch('up', 3, 310);
  touch('up', 2, 40);
  run(25, 40);
  log.orbit = review.pose();
  review.command(10);
  run(53, 40);
  log.interrupt = P();
  review.command(3);
  run(90, 40);
  log.ret = P();
  review.orbit(2, 1.48);
  review.command(10);
  run(36, 40);
  let prev = P();
  document.dispatchEvent(new Event('visibilitychange'));
  run(1, 12000);
  log.tab = P() - prev;
  run(450, 40);
  log.entry = review.state();
  review.action('doll');
  run(14);
  log.model = review.state();
  review.navigate('Living room');
  run(10);
  log.return = review.state();
  log.rooms = {};
  for (const [name, [a, b]] of Object.entries(review.points)) {
    review.set(10);
    review.navigate(name);
    let n = 0,
      dist = 0,
      last = review.state();
    do {
      run(1, 50);
      const s = review.state();
      dist = Math.max(dist, Math.hypot(s[0] - last[0], s[1] - last[1]));
      last = s;
      n++;
    } while (last[6] && n < 650);
    log.rooms[name] = [
      +Math.hypot(last[0] - a, last[1] - b).toFixed(3),
      +dist.toFixed(3),
      n,
    ];
  }
  review.set(10);
  review.navigate('Dining');
  run(20, 40);
  const here = review.state();
  review.navigate('Show kitchen');
  log.redirect = [here, review.state()];
  run(410, 50);
  log.kitchen = review.state();
  review.navigate('Study');
  run(20, 40);
  review.action('rooms');
  run(10);
  log.panel = review.state();
  review.action('close');
  review.navigate('Gallery');
  run(28, 40);
  review.command(3);
  run(830, 50);
  log.walkExit = review.state();
  review.orbit(0, 1);
  review.set(3);
  review.command(10);
  run(155, 50);
  log.balcony = P();
  review.command(3);
  run(4, 16);
  log.reversing = P();
  run(250, 50);
  log.back = P();
  review.command(10);
  run(240, 50);
  log.again = review.state();
  review.action('slide');
  run(45, 50);
  log.shut = review.pose()[7];
  review.command(3);
  run(300, 50);
  log.fromClosed = review.state();
  review.set(10);
  review.action('motion');
  review.action('close');
  review.navigate('Study');
  run(1);
  log.quiet = review.state();
  return log;
});
console.log(JSON.stringify(data));
fs.writeFileSync('evidence/controls.json', JSON.stringify(data, null, 2));
await b.close();
