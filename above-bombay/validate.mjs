import { path, opening } from './path.mjs';
for (let aspect of [0.46, 1.78])
  for (let dir of [1, -1]) {
    let n = 0;
    for (let i = 0; i <= 10000; i++) {
      let p = dir === 1 ? i / 1000 : 10 - i / 1000,
        [x, y, z] = path(p, aspect);
      if (
        (Math.abs(z - 13) < 0.25 && y - 129 < 1.4) ||
        (Math.abs(z - 10) < 0.25 &&
          (opening(p) * 1.7 < Math.abs(x) + 0.25 || y > 132.5)) ||
        (z < 13 && y < 130.5)
      )
        throw Error('collision at ' + p);
      n++;
    }
    console.log(aspect, dir, n, 'clear');
  }
