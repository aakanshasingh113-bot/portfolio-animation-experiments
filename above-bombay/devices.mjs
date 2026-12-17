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
for (let [w, h] of [
  [320, 568],
  [360, 800],
  [375, 667],
  [375, 812],
  [390, 844],
  [393, 852],
  [412, 915],
  [430, 932],
  [768, 1024],
  [820, 1180],
  [1024, 768],
  [1440, 900],
]) {
  for (let [width, height] of [
    [w, h],
    [h, w],
  ]) {
    await page.setViewportSize({ width, height });
    console.log(
      'size',
      width,
      height,
      await page.evaluate(() => {
        review.set(0);
        run(1);
        let initial = textVisible();
        let right = document.body.scrollWidth - innerWidth;
        let tower = [review.project(0, 0, 64), review.project(0, 0, -123)];
        if (innerWidth < 600) {
          ptr('down', 160, 353);
          ptr('move', 160, 200);
          ptr('up', 160, 200);
        } else
          document
            .querySelector('canvas')
            .dispatchEvent(new WheelEvent('wheel', { deltaY: 105 }));
        run(3);
        let approach = textVisible();
        review.command(3);
        run(130);
        let step = document
          .querySelector('[data-act=enter]')
          .getBoundingClientRect();
        act('enter');
        run(230);
        let dock = document.querySelector('#dock').getBoundingClientRect();
        let check =
          review.state()[5] === 'inside' &&
          step.bottom <= innerHeight &&
          step.width > 0 &&
          dock.right <= innerWidth &&
          dock.top >= 0 &&
          right === 0 &&
          !initial &&
          !approach &&
          tower[0][1] >= 0 &&
          tower[1][1] <= innerHeight;
        return check
          ? 'OK'
          : {
              initial,
              approach,
              right,
              tower,
              step: step.toJSON(),
              dock: dock.toJSON(),
            };
      }),
    );
  }
}
for (let [width, height] of [
  [1200, 750],
  [390, 844],
]) {
  await page.setViewportSize({ width, height });
  console.log(
    'journey',
    width,
    await page.evaluate(() => {
      review.set(10);
      run(7);
      let log = {};
      let pos = review.project(0.88, 5.94);
      tap(...pos);
      run(70);
      log.floor = [pos, ...review.state()];
      let before = review.state();
      ptr('down', 110, 300);
      ptr('move', 200, 301);
      ptr('up', 200, 301);
      run(9);
      log.drag = review.state();
      review.set(10);
      run(4);
      log.sofa = review.move(-4.6, 5.2);
      run(165);
      log.sofaEnd = review.state();
      act('rooms');
      act('roomShow kitchen');
      run(450);
      let [a, b, c] = review.drawer();
      let dr = review.project(a, c, b);
      tap(...dr);
      run(9);
      log.drawer = [dr, a, review.drawer()[0], review.state()[6]];
      tap(...review.project(review.drawer()[0], c, b));
      run(9);
      log.closed = review.drawer()[0];
      act('plan');
      document
        .querySelector('[data-room="Primary suite"]')
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      run(450);
      log.plan = review.state();
      act('rooms');
      act('roomGallery');
      run(450);
      run(4);
      log.path = review.move(-8.3, 3.22);
      run(225);
      log.door = review.state();
      review.jump('Sea terrace');
      run(5);
      review.move(0, 13.9);
      run(20);
      log.rail = review.state();
      act('city');
      run(530);
      log.return = [review.state(), textVisible()];
      return log;
    }),
  );
}
await b.close();
