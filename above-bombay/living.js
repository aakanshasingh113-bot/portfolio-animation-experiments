import { maps, applySurfaces } from './assets.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// All room coordinates are metres, relative to the finished floor at level 32.
export function living(T, g, m, block) {
  const pi = Math.PI,
    tau = 2 * pi,
    sin = Math.sin,
    cos = Math.cos,
    V = (...a) => new T.Vector3(...a);
  let seed = 1937;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mat = (color, opt) =>
    new T.MeshStandardMaterial({ color, roughness: 0.78, ...opt });
  const { wood, stone, bronze, linen, dark, olive, rug, light } = m,
    clay = mat(0x91472c),
    teak = mat(0x88563b),
    chalk = mat(0xf0e5cb),
    ink = mat(0x251d19),
    sand = mat(0xb89874),
    leaf = [mat(0x3d4b22), mat(0x223216), mat(0x697135)],
    glass = mat(0xbdd1d4, {
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      roughness: 0.05,
    });
  const scene = new T.Group(),
    make = (s, d, x, y, z, rot = 0, rx = 0, rz = 0, p = scene) => {
      const a = new T.Mesh(s, d);
      a.position.set(x, y, z);
      a.rotation.set(rx, rot, rz, 'YXZ');
      p.add(a);
      return a;
    };
  function group(x, z, a) {
    let o = new T.Group();
    o.position.set(x, 0, z);
    o.rotation.y = a;
    scene.add(o);
    return o;
  }
  const box = (d, x, y, z, w, h, l, r = 0, p, rot = 0, rx = 0, rz = 0) =>
    make(
      r
        ? new RoundedBoxGeometry(w, h, l, r > 0.06 ? 5 : 2, r)
        : new T.BoxGeometry(w, h, l),
      d,
      x,
      y,
      z,
      rot,
      rx,
      rz,
      p,
    );
  const cyl = (d, x, y, z, r, h, b = r, p, n = 24) =>
    make(new T.CylinderGeometry(r, b, h, n), d, x, y, z, 0, 0, 0, p);
  const ball = (d, x, y, z, w, h, l, p) => {
    let q = make(new T.SphereGeometry(1, 14, 9), d, x, y, z, 0, 0, 0, p);
    q.scale.set(w, h, l);
    return q;
  };
  function path(d, r, points, p, closed = false, n = 24) {
    let c = new T.CatmullRomCurve3(
      points.map((v) => V(...v)),
      closed,
    );
    return make(new T.TubeGeometry(c, n, r, 6, closed), d, 0, 0, 0, 0, 0, 0, p);
  }
  function rod(d, r, a, b, p) {
    const u = V(...a),
      v = V(...b),
      q = cyl(
        d,
        ...u.clone().lerp(v, 0.5).toArray(),
        r,
        u.distanceTo(v),
        r,
        p,
        7,
      );
    q.quaternion.setFromUnitVectors(V(0, 1, 0), v.sub(u).normalize());
  }
  function tex(n, fn) {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    fn(c.getContext('2d'), n);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  const soft = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: tex(128, (c) => {
      let a = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      a.addColorStop(0, '#1b110baf');
      a.addColorStop(0.54, '#21130666');
      a.addColorStop(1, '#25190800');
      c.fillStyle = a;
      c.fillRect(0, 0, 128, 128);
    }),
  });
  function ao(x, z, w, l, y = 0.012, p) {
    make(new T.PlaneGeometry(w, l), soft, x, y, z, 0, -pi / 2, 0, p);
  }
  function vase(d, x, y, z, h, r, p) {
    const curve = [
      [0, 0],
      [0.57, 0],
      [0.86, 0.09],
      [1, 0.34],
      [0.96, 0.56],
      [0.75, 0.7],
      [0.38, 0.84],
      [0.34, 0.97],
      [0.38, 1],
      [0.27, 1],
      [0.23, 0.92],
      [0, 0.58],
    ];
    make(
      new T.LatheGeometry(
        curve.map(([a, b]) => new T.Vector2(a * r, b * h)),
        24,
      ),
      d,
      x,
      y,
      z,
      0,
      0,
      0,
      p,
    );
  }
  function books(x, y, z, w, p) {
    for (let i = 0; i < 3; i++) {
      const a = rand() * 0.32 - 0.16;
      box([clay, ink, sand][i], x, y + 0.021, z, w, 0.042, w * 0.73, 0, p, a);
      box(chalk, x, y + 0.021, z, w + 0.002, 0.031, w * 0.735, 0, p, a);
      y += 0.042;
      w *= 0.94;
    }
  }
  // A hand-built print of the headland, overlaid with fine contour lines.
  function print(x, y, z, w, h, rot = 0) {
    const canvas = tex(768, (c, n) => {
      c.fillStyle = '#dbc9a8';
      c.fillRect(0, 0, n, n);
      c.fillStyle = '#b04d2e';
      c.beginPath();
      c.arc(460, 270, 155, 0, tau);
      c.fill();
      for (let i = 0; i < 4; i++) {
        const top = (j) =>
          365 + i * 94 + 90 * sin(j / 213 + i * 2.3) + 9 * sin(j / 58);
        c.beginPath();
        c.moveTo(0, n);
        for (let j = 0; j <= n; j++) c.lineTo(j, top(j));
        c.lineTo(n, n);
        c.fillStyle = ['#9c7957', '#535840', '#233c37', '#162423'][i];
        c.fill();
        c.strokeStyle = '#f4cf9177';
        c.lineWidth = 0.97;
        for (let k = 0; k < 32; k++) {
          c.beginPath();
          for (let j = 0; j <= n; j += 3)
            c.lineTo(j, top(j) + k * 5 + 5 * sin(j / 89 + k * 0.25));
          c.stroke();
        }
      }
      let px = c.getImageData(0, 0, n, n);
      for (let i = 0; i < px.data.length; i += 4) {
        const a = (rand() - 0.5) * 39;
        for (let j = 0; j < 3; j++) px.data[i + j] += a;
      }
      c.putImageData(px, 0, 0);
    });
    box(ink, x, y, z, w + 0.075, h + 0.075, 0.06, 0, scene, rot);
    make(
      new T.PlaneGeometry(w, h),
      mat(0xffffff, { map: maps.art || canvas }),
      x + 0.032 * sin(rot),
      y,
      z + 0.032 * cos(rot),
      rot,
    );
  }
  // Fluted timber, travertine and a continuous recessed console.
  const glow = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: tex(64, (c) => {
      const a = c.createLinearGradient(0, 0, 0, 64);
      a.addColorStop(0, '#ffb760a0');
      a.addColorStop(0.48, '#cf783f22');
      a.addColorStop(1, '#1c090766');
      c.fillStyle = a;
      c.fillRect(0, 0, 64, 64);
    }),
  });
  block(-0.5, 2.29, 9, 0.78);
  box(wood, -0.5, 3.87, 2, 9, 7.74, 0.18);
  for (let side of [-1, 1]) {
    let xx = -0.5 + side * 3.45;
    for (let i = -11; i <= 11; i++)
      box(wood, xx + i * 0.09, 3.87, 2.137, 0.057, 7.74, 0.092);
    box(light, xx - side * 1.045, 3.87, 2.259, 0.019, 7.74, 0.015);
    for (let i = 0; i < 4; i++) {
      let y = 0.64 + i * 0.61;
      box(wood, xx, y, 2.366, 1.91, 0.05, 0.44);
      box(light, xx, y - 0.028, 2.49, 1.83, 0.01, 0.014);
      if (i < 3)
        make(new T.PlaneGeometry(1.904, 0.56), glow, xx, y + 0.305, 2.192);
      if (i % 2 === 0) books(xx + side * 0.42, y + 0.026, 2.39, 0.38);
      if (i < 3)
        vase(
          [sand, chalk, ink][i],
          xx - side * (0.43 - i * 0.21),
          y + 0.026,
          2.36,
          0.31 + i * 0.056,
          0.14,
        );
    }
    box(wood, xx, 0.34, 2.376, 1.92, 0.57, 0.49);
  }
  for (let i = -1; i <= 1; i++)
    box(stone, -0.5 + i * 1.59, 3.87, 2.149, 1.584, 7.74, 0.18);
  print(-0.5, 2.68, 2.29, 3.03, 3.03);
  box(ink, -0.5, 0.26, 2.34, 4.69, 0.48, 0.43);
  for (let i = -3; i <= 3; i++)
    box(wood, -0.5 + i * 0.676, 0.32, 2.54, 0.666, 0.4, 0.12);
  box(stone, -0.5, 0.57, 2.39, 4.8, 0.09, 0.56);
  box(light, -0.5, 0.46, 2.636, 4.61, 0.012, 0.012);
  books(-1.73, 0.616, 2.43, 0.43);
  vase(ink, 1.1, 0.616, 2.41, 0.52, 0.173);
  vase(clay, 0.77, 0.616, 2.44, 0.29, 0.123);
  for (let j = 0; j < 8; j++)
    box(ink, -0.5, 6.7 + j * 0.035, 2.246, 4.15, 0.012, 0.012);
  // Suspended, twisted bronze ellipses with a porcelain diffuser along each lip.
  cyl(bronze, -0.36, 7.676, 5.58, 0.77, 0.106);
  for (let j = 0; j < 3; j++) {
    let R = 1.67 - j * 0.33;
    const ring = (a, dy) => [
      -0.36 + R * cos(a),
      3.69 + j * 0.49 + 0.34 * sin(2 * a + j * 1.83) + dy,
      5.58 + R * 0.745 * sin(a),
    ];
    for (let k of [0, -0.042])
      path(
        k ? light : bronze,
        k ? 0.023 : 0.034,
        Array.from({ length: 32 }, (_, i) => ring((i * tau) / 32, k)),
        scene,
        true,
        80,
      );
    for (let i = 0; i < 3; i++) {
      let a = (i * tau) / 3 + j;
      rod(bronze, 0.005, ring(a, 0), [
        -0.36 + 0.69 * cos(a),
        7.65,
        5.58 + 0.69 * sin(a),
      ]);
    }
  }
  box(rug, -0.45, 0.018, 5.64, 6.82, 0.033, 4.65, 0.015);
  for (let i = 0; i < 3; i++)
    for (let s of [-1, 1]) {
      box(
        sand,
        -0.45,
        0.036,
        5.64 + s * (2.18 - i * 0.035),
        6.59,
        0.002,
        0.011,
      );
      box(
        sand,
        -0.45 + s * (3.29 - i * 0.035),
        0.036,
        5.64,
        0.014,
        0.002,
        4.35,
      );
    }
  function cushion(d, x, y, z, w, h, l, p, a, b) {
    const u = box(d, x, y, z, w, h, l, 0.094, p, 0, a, b);
    let pos = u.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      let bow = (1 - (4 * x * x) / w / w) * (1 - (4 * y * y) / h / h);
      let ripple =
        0.009 *
        Math.sin(36 * x + y * 12) *
        Math.cos(26 * y + z) *
        Math.cos(x * 11);
      pos.setZ(i, z * (1 + 0.47 * bow) + ripple);
      pos.setY(i, y + 0.007 * Math.cos(20 * x + z * 3));
    }
    u.geometry.computeVertexNormals();
  }
  function chair(x, z, a, d, out = false) {
    const p = group(x, z, a);
    block(x, z, 0.94, 0.95);
    ao(0, 0, 1.57, 1.5, out ? 0.016 : 0.043, p);
    cyl(ink, 0, 0.099, 0, 0.3, 0.145, 0.32, p);
    box(wood, 0, 0.232, 0, 0.85, 0.134, 0.87, 0.064, p);
    box(linen, 0, 0.385, 0.09, 0.716, 0.21, 0.726, 0.104, p);
    // A single padded leather shell with twin seams and a rolled rim.
    const skin = mat(out ? 0x61593d : 0x653d2b, {
      side: T.DoubleSide,
      roughness: 0.57,
      bumpMap: maps.material2,
      bumpScale: 0.0004,
    });
    let back = new T.PlaneGeometry(1, 1, 62, 24),
      pos = back.attributes.position;
    function surface(a, b) {
      const theta = (a - 0.5) * 4.34,
        t = b * tau,
        soft = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.39);
      let lift = 0.23 + 0.076 * cos(theta),
        r = 0.432 + 0.073 * soft(cos(t)) + 0.017 * sin(t);
      return [
        sin(theta) * r,
        0.231 + lift * (1 + soft(sin(t))),
        -cos(theta) * r,
      ];
    }
    for (let i = 0; i < pos.count; i++)
      pos.setXYZ(i, ...surface(pos.getX(i) + 0.5, pos.getY(i) + 0.5));
    back.computeVertexNormals();
    make(back, skin, 0, 0, 0, 0, 0, 0, p);
    for (let q of [0.172, 0.307])
      path(
        teak,
        0.0036,
        Array.from({ length: 51 }, (_, i) => surface(i / 50, q)),
        p,
        false,
        54,
      );
    for (let i of [0, 1]) {
      let fin = new T.CircleGeometry(0.1, 32),
        f = fin.attributes.position;
      f.setXYZ(
        0,
        ...surface(i, 0).map((v, j) => (v + surface(i, 0.5)[j]) * 0.5),
      );
      for (let k = 1; k < f.count; k++)
        f.setXYZ(k, ...surface(i, (k - 1) / 32));
      fin.computeVertexNormals();
      make(fin, skin, 0, 0, 0, 0, 0, 0, p);
    }
    cushion(linen, 0, 0.645, -0.217, 0.625, 0.498, 0.194, p, -0.23, 0.024);
  }
  // Sofa modules follow a circular plan, with an independent seat and back on each.
  for (let i = -2; i <= 2; i++) {
    let a = i * 0.198,
      x = -3.04 + 4.16 * (1 - cos(a)),
      z = 5.61 + 4.16 * sin(a),
      p = group(x, z, pi / 2 + a);
    ao(0, 0, 1.82, 1.81, 0.042, p);
    block(x, z, 1.06, 0.844);
    box(ink, 0, 0.133, 0, 0.746, 0.168, 0.85, 0.046, p);
    box(linen, 0, 0.241, 0, 0.85, 0.225, 1.072, 0.085, p);
    box(linen, 0, 0.385, 0.141, 0.805, 0.207, 0.82, 0.091, p);
    for (let v of [0.313, 0.445]) {
      let seam = [];
      for (let j = 0; j < 32; j++) {
        let t = (j * pi) / 16,
          soft = (k) => Math.sign(k) * Math.pow(Math.abs(k), 0.19);
        seam.push([0.394 * soft(cos(t)), v, 0.141 + 0.405 * soft(sin(t))]);
      }
      path(linen, 0.005, seam, p, true, 48);
    }
    box(linen, 0, 0.537, -0.407, 0.904, 0.614, 0.267, 0.11, p, -0.069);
    cushion(linen, 0, 0.688, -0.198, 0.806, 0.583, 0.268, p, -0.172, 0);
    path(
      sand,
      0.005,
      [
        [-0.394, 0.405, 0.407],
        [-0.327, 0.405, 0.545],
        [0, 0.405, 0.55],
        [0.327, 0.405, 0.545],
        [0.394, 0.405, 0.407],
      ],
      p,
    );
    if (Math.abs(i) === 2)
      box(
        linen,
        -Math.sign(i) * 0.337,
        0.466,
        0.04,
        0.21,
        0.424,
        0.89,
        0.097,
        p,
      );
    if (i !== 0)
      cushion(
        i < 0 ? olive : clay,
        i * 0.051,
        0.642,
        0.074,
        0.438,
        0.454,
        0.189,
        p,
        -0.282,
        i * 0.122,
      );
  }
  chair(1.62, 4.64, -1.06, teak);
  chair(1.69, 6.518, -2.05, teak);
  function table(x, z, r, h, d, out = false) {
    ao(x, z, 3 * r, 3 * r, out ? 0.016 : 0.044);
    block(x, z, 1.78 * r, 1.78 * r);
    cyl(wood, x, h * 0.47, z, r * 0.57, h * 0.94, r * 0.686);
    for (let i = 0; i < 36; i++) {
      let a = (i * tau) / 36;
      rod(
        bronze,
        0.011,
        [x + 0.69 * r * cos(a), 0.04, z + 0.69 * r * sin(a)],
        [x + 0.57 * r * cos(a), h - 0.047, z + 0.57 * r * sin(a)],
      );
    }
    cyl(d, x, h - 0.039, z, r, 0.069, r * 0.98, scene, 52);
    cyl(d, x, h - 0.009, z, 0.985 * r, 0.018, r, scene, 52);
  }
  table(-0.884, 5.274, 0.74, 0.403, stone);
  table(0.115, 6.084, 0.49, 0.32, wood);
  ao(-1.05, 5.52, 0.81, 0.69, 0.405);
  ao(-0.63, 5.061, 0.394, 0.394, 0.405);
  books(-1.05, 0.404, 5.52, 0.395);
  vase(olive, -0.63, 0.404, 5.061, 0.309, 0.117);
  cyl(bronze, 0.107, 0.335, 6.083, 0.298, 0.028);
  ball(chalk, 0.14, 0.403, 6.086, 0.131, 0.067, 0.128);
  // Arc reading lamp and spun brass shade.
  function lamp(x, z) {
    block(x, z, 0.47, 0.47);
    cyl(ink, x, 0.042, z, 0.254, 0.084);
    path(bronze, 0.022, [
      [x, 0.06, z],
      [x, 1.62, z],
      [x + 0.09, 1.95, z],
      [x + 0.42, 2.062, z],
      [x + 0.721, 1.924, z],
      [x + 0.73, 1.79, z],
    ]);
    cyl(bronze, x + 0.73, 1.7, z, 0.126, 0.216, 0.299);
    cyl(light, x + 0.73, 1.593, z, 0.281, 0.021);
  }
  lamp(-3.951, 3.586);
  function plant(x, z, s) {
    block(x, z, 0.61 * s, 0.61 * s);
    ao(x, z, 1.24 * s, 1.24 * s);
    cyl(sand, x, 0.29 * s, z, 0.324 * s, 0.58 * s, 0.225 * s);
    cyl(ink, x, 0.582 * s, z, 0.294 * s, 0.024 * s);
    for (let i = 0; i < 9; i++) {
      const a = 2.4 * i,
        r = (0.29 + rand() * 0.38) * s,
        h = (2.47 - i * 0.155) * s;
      let pts = [
        [x, 0.575 * s, z],
        [x + r * 0.37 * cos(a), h * 0.737, z + r * 0.37 * sin(a)],
        [x + r * cos(a), h, z + r * sin(a)],
      ];
      path(teak, 0.014 * s, pts, scene, false, 6);
      for (let k = 0; k < 19; k++) {
        let b = a + 2.4 * k,
          t = 0.43 + (0.57 * k) / 18;
        let origin = pts[0].map((e, j) => e * (1 - t) + pts[2][j] * t);
        let leafShape = new T.PlaneGeometry(1, 1, 4, 7),
          p = leafShape.attributes.position;
        let l = (0.19 + 0.25 * rand()) * s,
          droop = rand() * 0.34;
        for (let n = 0; n < p.count; n++) {
          let f = p.getY(n) + 0.5,
            v = p.getX(n);
          p.setXYZ(
            n,
            v * l * 0.57 * Math.pow(Math.sin(f * pi), 0.67),
            l *
              (0.63 * f -
                (0.5 + droop) * f * f +
                0.23 * v * v +
                0.022 * sin(16 * f)),
            l * f,
          );
        }
        leafShape.computeVertexNormals();
        leaf[k % 3].side = T.DoubleSide;
        make(
          leafShape,
          leaf[k % 3],
          ...origin,
          b,
          -0.37 + rand() * 0.36,
          rand() - 0.5,
        );
      }
    }
  }
  plant(3.235, 3.601, 0.926);
  plant(-5.838, 8.286, 1.157);
  // Dining table with paired pedestal, individually bent walnut chair backs and stemware.
  const tx = 7.62,
    tz = 6.06;
  block(tx, tz, 2.41, 5.36);
  ao(tx, tz, 3.61, 6.17);
  for (let dz of [-1.23, 1.23]) {
    cyl(wood, tx, 0.352, tz + dz, 0.324, 0.704, 0.402);
    cyl(bronze, tx, 0.044, tz + dz, 0.413, 0.074);
  }
  box(stone, tx, 0.74, tz, 1.389, 0.084, 4.35, 0.04);
  box(olive, tx, 0.787, tz, 0.316, 0.009, 4.221);
  function place(x, z, a) {
    let p = group(x, z, a);
    ao(0, 0, 1.056, 1.056, 0.019, p);
    for (let dx of [-0.214, 0.214])
      for (let dz of [-0.199, 0.199])
        rod(wood, 0.025, [dx, 0.006, dz], [dx * 0.865, 0.422, dz * 0.837], p);
    box(wood, 0, 0.415, 0, 0.518, 0.066, 0.502, 0.025, p);
    box(linen, 0, 0.478, 0, 0.496, 0.094, 0.485, 0.046, p);
    for (let dx of [-0.204, 0.204])
      rod(wood, 0.025, [dx, 0.41, -0.153], [dx, 0.866, -0.237], p);
    box(wood, 0, 0.813, -0.251, 0.561, 0.257, 0.066, 0.031, p, -0.09);
    box(olive, 0, 0.81, -0.219, 0.539, 0.22, 0.058, 0.024, p, -0.09);
    ao(0, 0.522, 0.572, 0.58, 0.785, p);
    cyl(bronze, 0, 0.792, 0.522, 0.186, 0.014, 0.16, p);
    cyl(chalk, 0, 0.805, 0.522, 0.17, 0.021, 0.136, p);
    box(linen, 0, 0.826, 0.522, 0.105, 0.022, 0.227, 0.007, p, 0.113);
    for (let dx of [-0.217, 0.217])
      box(bronze, dx, 0.79, 0.541, 0.016, 0.011, 0.197, 0.005, p);
    cyl(glass, 0.19, 0.787, 0.742, 0.041, 0.01, 0.045, p);
    cyl(glass, 0.19, 0.85, 0.742, 0.006, 0.124, 0.006, p);
    cyl(glass, 0.19, 0.956, 0.742, 0.047, 0.129, 0.036, p);
  }
  for (let i = -2; i <= 2; i++)
    for (let s of [-1, 1]) place(tx + s * 0.973, tz + i * 0.817, (-s * pi) / 2);
  place(tx, tz - 2.435, 0);
  place(tx, tz + 2.435, pi);
  for (let i = -1; i <= 1; i++) {
    vase(
      [sand, chalk, clay][i + 1],
      tx,
      0.794,
      tz + i * 0.366,
      i === 0 ? 0.496 : 0.297,
      0.143,
    );
  }
  box(bronze, tx, 3.709, tz, 0.191, 0.082, 3.29);
  for (let i = -4; i <= 4; i++) {
    let y = 2.146 + 0.162 * cos(i * 1.57),
      z = tz + i * 0.39;
    rod(bronze, 0.007, [tx, 3.701, z], [tx, y, z]);
    ball(light, tx, y, z, 0.154, 0.124, 0.154);
    cyl(bronze, tx, y + 0.128, z, 0.062, 0.041);
  }
  box(wood, 9.68, 0.437, 5.33, 0.477, 0.827, 3.488);
  box(stone, 9.68, 0.865, 5.33, 0.496, 0.046, 3.49);
  block(9.68, 5.33, 0.49, 3.49);
  vase(ink, 9.671, 0.888, 5.99, 0.479, 0.166);
  books(9.65, 0.891, 4.54, 0.31);
  for (let i = -2; i <= 2; i++)
    box(teak, 9.428, 0.444, 5.33 + i * 0.694, 0.039, 0.771, 0.684);
  // A triptych of turned brass and patinated timber reliefs on the dining wall.
  for (let j = -1; j <= 1; j++) {
    const z = 5.33 + j * 0.921;
    box(wood, 9.879, 1.987, z, 0.077, 1.52, 0.847);
    box([olive, ink, teak][j + 1], 9.831, 1.987, z, 0.04, 1.462, 0.793);
    for (let i = 0; i < 6; i++) {
      const y = 1.985 + 0.251 * sin(2 * j);
      make(
        new T.TorusGeometry(0.107 + 0.043 * i, 0.009, 6, 48),
        bronze,
        9.798,
        y,
        z,
        pi / 2,
      );
      if (!i) ball(sand, 9.802, y, z, 0.034, 0.091, 0.091);
    }
  }
  // Terrace seating leaves the centreline and full 1.7m arrival passage clear.
  chair(-4.716, 11.619, 1.457, olive, true);
  chair(-2.1, 11.625, -1.334, olive, true);
  table(-3.405, 11.629, 0.432, 0.424, stone, true);
  vase(sand, -3.393, 0.425, 11.619, 0.168, 0.076);
  plant(-5.527, 12.415, 0.783);
  plant(8.34, 12.318, 0.922);
  for (let i = 0; i < 2; i++)
    chair(3.94 + i * 1.106, 10.975, 0.088, teak, true);
  table(4.49, 12.039, 0.411, 0.398, wood, true);
  plant(3.018, 10.655, 0.677);
  // Combine static geometry by finish, maintaining live material links.
  scene.updateMatrixWorld(true);
  const pools = new Map();
  scene.traverse((q) => {
    if (!q.isMesh) return;
    let a = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry;
    a.applyMatrix4(q.matrixWorld);
    if (!pools.has(q.material)) pools.set(q.material, []);
    pools.get(q.material).push(a);
  });
  for (let [material, geos] of pools) {
    const o = new T.Mesh(mergeGeometries(geos), material);
    o.name = 'Sea lounge • ' + (material.name || material.type);
    o.receiveShadow = true;
    o.castShadow = !material.transparent;
    g.add(o);
  }
}
