import { chromium } from 'playwright';
import fs from 'node:fs';
import { ramp, duration } from './path.mjs';
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/tmp/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
});
for (const mode of process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['live', 'phone', 'wide']) {
  const live = mode === 'live',
    mobile = mode === 'phone';
  const page = await b.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 800, height: 450 },
  });
  page.on('pageerror', (e) => console.log(e.message.slice(0, 300)));
  if (!live)
    await page.addInitScript(() => {
      window.__manual = true;
      window.__benchmark = true;
    });
  await page.goto('file://' + process.cwd() + '/dist/index.html');
  await page.waitForFunction(() => window.ready, null, {
    polling: 100,
    timeout: 90000,
  });
  if (live) {
    const out = await page.evaluate(async () => {
      review.set(3);
      await new Promise(requestAnimationFrame);
      const canvas = document.querySelector('canvas'),
        stream = canvas.captureStream(30);
      const r = new MediaRecorder(stream, {
          mimeType: 'video/webm;codecs=vp8',
          videoBitsPerSecond: 3500000,
        }),
        chunks = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      const end = new Promise((resolve) => (r.onstop = resolve));
      r.start();
      let t = performance.now(),
        frames = [];
      review.command(10);
      while (review.state()[4] < 10 && performance.now() - t < 220000) {
        await new Promise(requestAnimationFrame);
        frames.push([performance.now() - t, review.state()[4]]);
      }
      await new Promise((resolve) => setTimeout(resolve, 450));
      r.stop();
      await end;
      let file = new FileReader();
      let done = new Promise(
        (resolve) => (file.onload = () => resolve(file.result)),
      );
      file.readAsDataURL(new Blob(chunks));
      return { data: await done, frames, w: canvas.width, h: canvas.height };
    });
    fs.writeFileSync(
      'Approach-Live.webm',
      Buffer.from(out.data.split(',')[1], 'base64'),
    );
    delete out.data;
    fs.writeFileSync('evidence/live.json', JSON.stringify(out));
    console.log(out.frames.length, out.frames.at(-1));
  } else {
    fs.mkdirSync(mode, { recursive: true });
    let fps = 24;
    for (let i = 0; i <= (mobile ? 330 : 254); i++) {
      const t = i / fps,
        p = 3 + 7 * ramp(t / duration(1));
      const data = await page.evaluate(
        ({ p, t, i }) => {
          if (i <= 245) review.step(p, t);
          else {
            if (i === 246) {
              review.set(10);
              review.move(0, 5.6);
            }
            review.render(1 / 24);
          }
          return document
            .querySelector('canvas')
            .toDataURL('image/jpeg', 0.95)
            .split(',')[1];
        },
        { p, t, i },
      );
      fs.writeFileSync(
        mode + '/' + String(i).padStart(4, '0') + '.jpg',
        Buffer.from(data, 'base64'),
      );
      if (i % 50 === 0) console.log(mode, i);
    }
  }
  await page.close();
}
await b.close();
