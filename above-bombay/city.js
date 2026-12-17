import { maps, applySurfaces } from './assets.js';
// Back Bay study. Local metres, sea at 0, promenade at +5.
export function city(T, scene) {
  let seed = 57329;
  const rnd = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const g = new T.Group();
  g.name = 'Back Bay';
  scene.add(g);
  const night = { value: 0 },
    breeze = { value: 0 };
  const lam = (o = {}) => new T.MeshLambertMaterial(o);
  const V = T.Vector3,
    C = T.Color;
  function paint(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  // Facade texture carries warm lit windows in alpha. Constant floor pitch even on setbacks.
  function facade(style) {
    let tex = maps['facade' + style];
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    let m = lam({ map: tex, vertexColors: true });
    m.onBeforeCompile = (s) => {
      s.uniforms.cityNight = night;
      s.fragmentShader =
        'uniform float cityNight;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
      vec2 cell=floor(vMapUv*vec2(6.,5.));
      float seed=fract(sin(dot(cell,vec2(41.31,15.37)))*41732.);
      float lit=step(.62,seed)*(1.-smoothstep(.026,.13,diffuseColor.g));
      totalEmissiveRadiance+=cityNight*lit*vec3(.57,.292,.107);
      diffuseColor.rgb*=1.27;`,
        );
    };
    return m;
  }
  function batch(mat) {
    const p = [],
      u = [],
      co = [],
      index = [];
    function face(a, b, c, d, col, w = 1, h = 1, ao = 1, ox = 0, oy = 0) {
      const n = p.length / 3;
      p.push(...a, ...b, ...c, ...d);
      u.push(ox, oy, ox + w, oy, ox + w, oy + h, ox, oy + h);
      const { r, g, b: blue } = col;
      for (let k of [ao, ao, 1, 1]) co.push(r * k, g * k, blue * k);
      index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    function finish() {
      const geo = new T.BufferGeometry();
      for (const [n, v, s] of [
        ['position', p, 3],
        ['uv', u, 2],
        ['color', co, 3],
      ])
        geo.setAttribute(n, new T.Float32BufferAttribute(v, s));
      geo.setIndex(index);
      geo.computeVertexNormals();
      const obj = new T.Mesh(geo, mat);
      obj.castShadow = obj.receiveShadow = true;
      g.add(obj);
    }
    return { face, finish };
  }
  const solid = batch(lam({ vertexColors: true })),
    fa = [0, 1, 2, 3].map((i) => batch(facade(i)));
  const flat = batch(lam({ vertexColors: true, side: T.DoubleSide }));
  function block(x, y, z, w, h, d, color, angle = 0, style = -1) {
    const c = Math.cos(angle),
      s = Math.sin(angle),
      col = new C(color);
    const at = (i, j, k) => [x + c * i + s * k, y + j, z + c * k - s * i];
    const foot = [
      [-w, d],
      [w, d],
      [w, -d],
      [-w, -d],
    ].map(([a, b]) => at(a * 0.5, 0, b * 0.5));
    const top = foot.map(([x, y, z]) => [x, y + h, z]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      (fa[style] || solid).face(
        foot[i],
        foot[j],
        top[j],
        top[i],
        col,
        Math.max(1, Math.round((i % 2 ? d : w) / 4.25)) / 4,
        Math.max(1, Math.round(h / 3.25)) / 5,
        style < 0 ? 0.66 : 0.35,
        (i % 3) / 4,
        0,
      );
    }
    solid.face(...top, col);
  }
  function instances(geo, mat, items) {
    let mesh = new T.InstancedMesh(geo, mat, items.length),
      o = new T.Object3D();
    items.forEach(([x, y, z, w, h, d, col, a = 0, b = 0], i) => {
      o.position.set(x, y, z);
      o.rotation.set(b, a, 0);
      o.scale.set(w, h, d);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, new C(col));
    });
    g.add(mesh);
    return mesh;
  }
  const coast = (x) =>
    x < -430
      ? -92 + 0.00145 * (x + 430) ** 2 + 0.0000000028 * (x + 430) ** 4
      : x < 0
        ? 65 - 157 * (x / 430) ** 2 * (3 + (2 * x) / 430)
        : 65 + Math.min(480, x * x * 0.0011);
  const arc = [];
  for (let x = -1210, length = 0; x <= 2100; x++) {
    let z = coast(x),
      a = -Math.atan((coast(x + 0.01) - coast(x - 0.01)) * 50);
    if (arc.length) length += Math.hypot(1, z - arc.at(-1).z);
    arc.push({ x, z, a, length });
  }
  let origin = arc[1210].length;
  function road(s, d) {
    const along = s + origin;
    let l = 0,
      r = arc.length - 1;
    while (l + 1 < r) {
      const k = (l + r) >> 1;
      if (arc[k].length < along) l = k;
      else r = k;
    }
    const L = arc[l],
      R = arc[r],
      t = (along - L.length) / (R.length - L.length);
    const a = L.a + t * (R.a - L.a);
    return [
      L.x + t + d * Math.sin(a),
      L.z + t * (R.z - L.z) + d * Math.cos(a),
      a,
    ];
  }
  function strip(d1, y1, d2, y2, color, step = 8, start = -2900, stop = 2300) {
    const pt = (s, d, y) => {
      const [x, z] = road(s, d);
      return [x, y, z];
    };
    for (let s = start; s < stop; s += step)
      flat.face(
        pt(s, d1, y1),
        pt(s + step, d1, y1),
        pt(s + step, d2, y2),
        pt(s, d2, y2),
        new C(color),
      );
  }
  // Ashlar seawall, parapet, pavement, dual carriageway, planted median
  for (let row of [
    [7, -0.6, 0, 4.95, 0x5d5750],
    [0, 5, 0, 5.8, 0xc4b7a1],
    [0, 5.8, -0.5, 5.8, 0xe4d6c3],
    [-0.5, 5.8, -0.5, 5, 0x9e9487],
    [0, 5, -9, 5, 0xc5ac94],
    [-9, 5, -26, 5, 0x605c59],
    [-26, 5, -31, 5, 0xbab19e],
    [-31, 5, -90, 5, 0x796e5f],
    [-17, 5.1, -18, 5.1, 0x96906e],
    [-9, 5.1, -9.25, 5.1, 0xe8d6b2],
    [-25.7, 5.1, -26, 5.1, 0xf6e4c9],
  ])
    strip(...row);
  for (let x = -1210; x < 1280; x += 10)
    flat.face(
      [x, 4.94, coast(x)],
      [x + 10, 4.94, coast(x + 10)],
      [x + 10, 4.94, -390],
      [x, 4.94, -390],
      new C(0x575951),
    );
  const rocks = [],
    poles = [],
    lights = [],
    shrubs = [],
    shadows = [],
    deco = [];
  for (let s = -1900; s < 1300; s += 1.4) {
    let d = rnd() * 7.3,
      [x, z] = road(s, d);
    rocks.push([
      x,
      5 - 0.68 * d,
      z,
      1.8,
      2.3,
      2.3,
      pick([0x6f6b65, 0x888682, 0x56524c]),
      rnd() * 6,
      rnd() * 4,
    ]);
  }
  instances(new T.OctahedronGeometry(0.81), lam(), rocks);
  for (let s = -1950; s < 1650; s += 2.2) {
    const [x, z, a] = road(s, 7 + rnd() * 3.4);
    const len = 0.4 + 2 * rnd(),
      dx = len * Math.cos(a),
      dz = -len * Math.sin(a);
    flat.face(
      [x - dx, 0.08, z - dz],
      [x, 0.08, z + 0.75],
      [x + dx, 0.08, z + dz],
      [x, 0.08, z - 0.42],
      new C(pick([0xced9d4, 0x9ba6a6, 0xadb9ba])),
    );
  }
  for (let s = -2100; s < 1400; s += 7) {
    for (let d of [-13, -22])
      strip(d, 5.08, d - 0.16, 5.08, 0xdad3c3, 3, s, s + 2);
    if (s % 28 === 0) {
      const [x, z, a] = road(s, -6);
      poles.push(
        [x, 9, z, 0.15, 8, 0.15, 0x454743],
        [x - Math.sin(a), 13, z - Math.cos(a), 0.13, 0.13, 2.2, 0x5a5a56, a],
      );
      lights.push([
        x - Math.sin(a) * 2,
        12.9,
        z - Math.cos(a) * 2,
        1,
        0.42,
        1,
        0xffda96,
      ]);
      if (Math.abs(s) < 680) {
        let [bx, bz] = road(s, -3.8);
        poles.push([bx, 5.33, bz, 2.5, 0.63, 0.58, 0x856e53, a]);
      }
    }
    if (Math.abs(s) < 650 && rnd() < 0.61) {
      let [x, z] = road(s, -1 - rnd() * 5);
      poles.push(
        [x, 5.75, z, 0.5, 1.5, 0.38, pick([0x3b4e50, 0xaa5d43, 0xede4d7])],
        [x, 6.62, z, 0.32, 0.32, 0.32, 0x452d21],
      );
    }
  }
  instances(new T.BoxGeometry(), lam(), poles);
  const lm = new T.MeshBasicMaterial();
  instances(new T.OctahedronGeometry(), lm, lights);
  const plaster = [0xf8e8ce, 0xf5f3e7, 0xead1b9, 0xd1d8d2, 0xe7dcd1, 0xe2c5b1];
  function building(x, z, w, d, h, a, style, near) {
    const col =
      style === 1 ? pick([0xaac4c9, 0xd6e0e1, 0xc9b498]) : pick(plaster);
    block(x, 5, z, w, h, d, col, a, style);
    if (near || h > 65) {
      const dx = Math.cos(a),
        dz = -Math.sin(a);
      for (let j = -1; j <= 1; j++) {
        const u = x + dx * w * 0.29 * j,
          v = z + dz * w * 0.29 * j;
        block(u, h + 5.75, v, 2.7, 1.9, 2.2, 0x656057, a);
        block(u, h + 7.65, v, 2.9, 0.17, 2.36, 0xb6ab99, a);
      }
      for (let j of [-1, 1])
        block(
          x + j * dx * w * 0.49,
          h + 5.52,
          z + j * dz * w * 0.49,
          0.29,
          1.15,
          d,
          0xc8beac,
          a,
        );
      block(x, h + 5, z, w + 0.8, 0.68, d + 0.8, 0xada99f, a);
      block(x, h + 5.68, z, w * 0.45, 1.5 + rnd() * 3, d * 0.47, 0xaaa392, a);
      if (rnd() < 0.64)
        block(x + 0.18 * w, h + 5.7, z - 0.25 * d, 2.6, 2.3, 2.6, 0x555251);
      if (h > 62) {
        const sx = Math.sin(a),
          cz = Math.cos(a);
        for (let k of [-0.38, 0.36]) {
          block(x + w * k * cz, 5, z - w * k * sx, 2, h + 3, d + 1.2, col, a);
        }
        if (rnd() < 0.54)
          block(x, h + 6, z, 0.21 * w, 7, 0.63 * d, col, a, style);
      }
    }
    if (near && style === 0 && Math.abs(x) % 5 < 1.5) {
      let bx = x + d * 0.44 * Math.sin(a),
        bz = z + d * 0.44 * Math.cos(a);
      deco.push([bx, 5 + h * 0.5, bz, 4, h, 4, 0x798182]);
      for (let y = 5; y < h + 5; y += 3.25) {
        deco.push([bx, y + 0.66, bz, 4.34, 1.34, 4.34, col]);
        block(
          x + d * 0.49 * Math.sin(a),
          y + 2.91,
          z + d * 0.49 * Math.cos(a),
          w + 0.5,
          0.24,
          1.83,
          col,
          a,
        );
      }
    }
    shadows.push([
      x + 4,
      5.12,
      z - 4,
      w * 2.25,
      1,
      d * 2.6,
      0x261f17,
      a,
      -Math.PI / 2,
    ]);
  }
  for (let s = -2100; s < 1700; s += 39) {
    if (Math.abs(s) < 48) continue;
    let [x, z, a] = road(s, -48);
    building(
      x,
      z,
      22 + 8 * rnd(),
      19 + rnd() * 9,
      3.25 * Math.floor(4 + rnd() ** 1.6 * 6),
      a,
      rnd() < 0.5 ? 0 : 2,
      Math.abs(s) < 860,
    );
  }
  instances(new T.CylinderGeometry(1, 1, 1, 14), lam(), deco);
  // Beyond the promenade, jitter block sizes, roof heights, orientation and setback.
  for (let x = -1196; x < 1780; x += 34) {
    let base = coast(x) - 80 * Math.hypot(1, (coast(x + 1) - coast(x - 1)) / 2);
    if (x < -965) base = Math.min(800, coast(x) - 255);
    for (let z = Math.min(base, 1170); z > -1770; z -= 33) {
      if (Math.abs(x) < 42 && Math.abs(z) < 44) continue;
      const dist = Math.hypot(x, z);
      if (z < -510 || dist > 1100 || rnd() < 0.09) continue;
      const tower = dist > 110 && rnd() < (x > 50 ? 0.18 : 0.142);
      const h = tower
        ? 38 +
          rnd() ** 2 *
            (dist > 620 ? 80 : 52) *
            (0.65 + 0.35 * Math.min(1, Math.abs(x + 0.5 * z) / 290))
        : 11 + 43 * rnd() ** 1.56;
      building(
        x + 9 * rnd(),
        z + 8 * rnd(),
        18 + rnd() * 13,
        17 + rnd() * 11,
        h,
        0.21 * Math.sin(x * 0.004 + z * 0.008),
        tower ? pick([1, 1, 2]) : pick([0, 0, 2, 2, 3]),
        dist < 320,
      );
    }
  }
  solid.finish();
  flat.finish();
  fa.forEach((f) => f.finish());
  const crown = maps.tree;
  const fronds = paint(256, 256, (c) => {
    c.strokeStyle = '#544232';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(127, 256);
    c.quadraticCurveTo(116, 135, 128, 63);
    c.stroke();
    c.translate(128, 63);
    for (let i = 0; i < 17; i++) {
      let end = (i % 2 ? -1 : 1) * (30 + 85 * rnd()),
        h = rnd() * 80 - 24;
      c.strokeStyle =
        'hsl(' + (73 + 19 * rnd()) + ' 34% ' + (20 + rnd() * 23) + '%)';
      for (let j = 0; j < 75; j++) {
        const t = j / 75;
        const x = end * t,
          y = h * t - 128 * t * (1 - t);
        c.lineWidth = 1.9;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + end * 0.07, y + 6 + rnd() * 22 * (1 - t));
        c.stroke();
      }
    }
  });
  const palms = [];
  function tree(x, z, w, palm = false) {
    const h = palm ? w * 1.45 : w * (0.93 + rnd() * 0.32);
    const col = pick([0xb0bfad, 0xe2c395, 0x99aaa9, 0xb5b19f]);
    const yaw = rnd() * Math.PI;
    for (let a of [yaw, yaw + Math.PI / 2])
      (palm ? palms : shrubs).push([x, 5 + h * 0.5, z, w, h, 1, col, a]);
    shadows.push([x, 5.15, z, w * 1.5, 1, w * 1.5, 0x191b0c, 0, -Math.PI / 2]);
  }
  for (let s = -1760; s < 1400; s += 14) {
    let [x, z] = road(s, -7.1);
    if (rnd() < 0.76) tree(x, z, 8 + rnd() * 4, true);
    [x, z] = road(s, -30);
    tree(x, z, 9 + rnd() * 8);
    if (Math.abs(s) > 63 && rnd() < 0.42) {
      [x, z] = road(s, -62);
      tree(x, z, 13 + 11 * rnd());
    }
  }
  for (let i = 0; i < 3100; i++) {
    const x = rnd() * 1900 - 1040,
      z = Math.min(coast(x) - 70, 680) - rnd() * 540;
    if ((Math.abs(x) < 31 && Math.abs(z) < 30) || Math.hypot(x, z) > 1050)
      continue;
    tree(x, z, 11 + 18 * rnd());
  }
  for (let s = -740; s < 580; s += 5) {
    const [x, z] = road(s, -56 - rnd() * 140);
    if (Math.abs(x) < 29 && Math.abs(z) < 32) continue;
    tree(x, z, 14 + 19 * rnd());
  }
  for (let i = 0; i < 95; i++) {
    let x = 31 + 52 * rnd(),
      z = rnd() * 70 - 46;
    tree(i % 2 ? x : -x, z, 12 + 14 * rnd());
  }
  for (const [map, list] of [
    [fronds, palms],
    [crown, shrubs],
  ]) {
    const foliage = lam({ map, alphaTest: 0.32, side: T.DoubleSide });
    foliage.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = breeze;
      shader.vertexShader =
        'uniform float breeze;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n transformed.x+=.013*uv.y*uv.y*sin(breeze+instanceMatrix[3].x*.12);',
        );
    };
    instances(new T.PlaneGeometry(), foliage, list);
  }
  const shadow = paint(64, 64, (c) => {
    let grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(0.44, '#fffa');
    grad.addColorStop(1, '#fff0');
    c.fillStyle = grad;
    c.fillRect(0, 0, 64, 64);
  });
  const glow = new T.MeshBasicMaterial({
    map: shadow,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const halos = instances(
    new T.PlaneGeometry(),
    glow,
    lights.map(([x, y, z]) => [x, y, z, 10, 10, 1, 0xffac47]),
  );
  const shadowGeo = new T.PlaneGeometry().rotateX(-Math.PI / 2);
  instances(
    shadowGeo,
    new T.MeshBasicMaterial({
      map: shadow,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
    shadows
      .filter(([x, y, z]) => Math.hypot(x, z) < 760)
      .map((v) => v.slice(0, 8)),
  );
  const fleet = [],
    parts = [];
  for (let lane = 0; lane < 4; lane++) {
    const dir = lane < 2 ? 1 : -1,
      count = [41, 30, 39, 28][lane];
    for (let i = 0; i < count; i++) {
      const bus = !(i % 11) && !(lane % 2),
        taxi = !bus && rnd() < 0.38;
      const col = bus
        ? 0xb43c2b
        : taxi
          ? 0x1e1e1d
          : pick([0xd6d2ca, 0x414853, 0xebe6e0, 0x777f83]);
      const l = bus ? 10 : 4.3,
        w = bus ? 2.5 : 1.87,
        h = bus ? 1.6 : 0.85;
      fleet.push([
        ((i + 0.55 * rnd()) * 2580) / count,
        dir * (9 + 3 * (lane % 2)),
        [-11, -15, -20, -24][lane],
      ]);
      parts.push(
        [0, 0, 0, l, h, w, col],
        [0, 0, 0, l * 0.8, h * 0.62, w * 0.95, 0x39434a],
        [0, 0, 0, l * 0.76, 0.16, w * 0.96, taxi ? 0xf4b741 : col],
        [0, 0, 0, 0.1, 0.23, w * 0.87, 0xffe4ba],
      );
    }
  }
  const traffic = instances(new T.BoxGeometry(), lam(), parts);
  traffic.frustumCulled = false;
  const o = new T.Object3D();
  return (seconds, dark) => {
    night.value = dark;
    breeze.value = seconds * 1.18;
    glow.opacity = dark * 0.36;
    halos.visible = dark > 0.01;
    lm.color.setScalar(0.55 + dark * 4);
    fleet.forEach(([start, speed, lane], i) => {
      const [x, z, a] = road(
        ((start + 2580 + ((speed * seconds) % 2580)) % 2580) - 1550,
        lane,
      );
      const h = parts[4 * i][4];
      for (let j = 0; j < 4; j++) {
        let [, , , w, sy, d] = parts[4 * i + j];
        o.rotation.y = a;
        o.scale.set(w, sy, d);
        o.position.set(x, 5.2 + h * [0.5, 1.31, 1.62, 0.48][j], z);
        if (j === 3) o.translateX(Math.sign(speed) * parts[i * 4][3] * 0.5);
        o.updateMatrix();
        traffic.setMatrixAt(i * 4 + j, o.matrix);
      }
    });
    traffic.instanceMatrix.needsUpdate = true;
  };
}
