import * as old from './baseline.mjs';
import * as now from './path.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
let result = [];
for (let hz of [60, 120])
  for (let [o, r] of [
    [0, 1],
    [-1.44, 0.52],
    [2, 1.48],
  ])
    for (let lib of [old, now])
      for (let dest of [3, 10]) {
        const dt = 1 / hz,
          tr = new now.Transport();
        let p = dest === 3 ? 0 : 3,
          prev = lib.path(p, 1.78, o, r),
          speeds = [],
          peakYaw = 0,
          peakPitch = 0,
          peakFov = 0,
          peakAccel = 0,
          back = 0,
          last = 0;
        tr.reset(p);
        tr.travel(p, dest, o, r);
        while (p !== dest) {
          if (lib === old) {
            p += Math.min(
              dest - p,
              dt *
                (p < 3 ? 0.64 : 0.57) *
                (0.32 + 0.68 * old.curve((dest - p) / 0.42)),
            );
            if (dest - p < 0.003) p = dest;
          } else p = tr.tick(dt, o, r);
          const pos = lib.path(p, 1.78, o, r),
            d = pos.map((v, i) => (v - prev[i]) * hz);
          const v = Math.hypot(...d.slice(0, 3));
          speeds.push(v);
          peakAccel = Math.max(peakAccel, Math.abs(v - last) * hz);
          last = v;
          peakYaw = Math.max(peakYaw, (Math.abs(d[3]) * 180) / Math.PI);
          peakPitch = Math.max(peakPitch, (Math.abs(d[4]) * 180) / Math.PI);
          peakFov = Math.max(peakFov, Math.abs(d[5]));
          if (d[5] < -1e-5) back++;
          prev = pos;
        }
        result.push({
          hz,
          o,
          r,
          version: lib === old ? 2 : 3,
          dest,
          seconds: speeds.length / hz,
          first: speeds[0],
          peak: Math.max(...speeds),
          last,
          peakAccel,
          peakYaw,
          peakPitch,
          peakFov,
          back,
        });
      }
console.table(result.slice(0, 4));
fs.writeFileSync('evidence/camera.json', JSON.stringify(result, null, 2));
let checks = 0;
for (let aspect of [0.46, 1.78, 2.2])
  for (let orbit of [-1.44, -0.6, 0, 1, 2])
    for (let zoom of [0.52, 1, 1.48]) {
      for (let i = 0; i <= 7000; i++) {
        const p = 3 + i / 1000,
          [x, y, z] = now.path(p, aspect, orbit, zoom);
        if (Math.abs(x) < 15 && Math.abs(z - 13) < 0.24) assert(y > 130.4);
        if (Math.abs(x) < 15 && Math.abs(z - 9.91) < 0.3)
          assert(
            now.opening(p, aspect, orbit, zoom) * 1.73 > Math.abs(x) + 0.3,
          );
        checks++;
      }
    }
console.log(checks, 'checks');
