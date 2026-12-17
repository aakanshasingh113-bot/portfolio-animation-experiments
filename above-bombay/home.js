import { maps, applySurfaces } from './assets.js';
import * as T from 'three';
import { living } from './living.js';
import { suites } from './suites.js';
export const rooms = [],
  walls = [],
  blocks = [],
  points = {
    'Living room': [0, 8.2, 0],
    Dining: [5.55, 7.6, -0.92],
    'Sea terrace': [0, 11.45, Math.PI],
    'Suite balcony': [-10, 11, Math.PI],
    'East balcony': [12.5, 11, Math.PI],
    Gallery: [0, 1, -1.57],
    'Lift lobby': [-12.44, 1, 1.57],
    'Service entry': [12.7, 1, -1.57],
    Utility: [13.8, -1.1, 0],
  };
function room(name, a, b, c, d) {
  rooms.push({ name, x: (a + b) / 2, z: (c + d) / 2, w: b - a, d: d - c });
}
room('Living room', -7, 5, 2, 10);
room('Dining', 5, 10, 2, 10);
room('Primary suite', -15, -7, 2, 10);
room('Study', 10, 15, 2, 10);
for (let i = 0; i < 4; i++) {
  let x = i * 5 - 15;
  room('Bedroom ' + (i + 2), x, x + 5, -10, 0);
  room('Bath ' + (i + 2), x, x + 2.4, -3.5, 0);
}
room('Show kitchen', 5, 10, -10, 0);
room('Service kitchen', 10, 15, -10, -4);
room('Powder room', 10, 12.3, -4, 0);
room('Utility', 12.3, 15, -4, 0);
room('Primary bath', -15, -12, 2, 6);
room('Dressing', -15, -12, 6, 10);
room('Gallery', -12, 12, 0, 2);
room('Lift lobby', -15, -12, 0, 2);
room('Service entry', 12, 15, 0, 2);
room('Sea terrace', -6, 9, 10, 13);
room('Suite balcony', -14, -7, 10, 13);
room('East balcony', 10, 15, 10, 13);
export const palettes = {
  Milano: ['#754832', '#eee2ce', '#f2e4ce', '#b58b58', '#716e50'],
  Kyoto: ['#bd9265', '#e2dccb', '#d6d3c1', '#88705a', '#5c705b'],
  Bombay: ['#8f4625', '#f6d9b2', '#ac5437', '#dbad56', '#265451'],
  Paris: ['#90684f', '#faf1e6', '#b6c7d1', '#b6956d', '#876361'],
  Monaco: ['#3f3029', '#716b66', '#697984', '#ac7553', '#453e35'],
};
export function home(g, roof) {
  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, ...o }),
    m = {},
    timber = maps.material0,
    stone = maps.material1,
    cloth = maps.material2;
  const keys = ['wood', 'stone', 'linen', 'bronze', 'olive'];
  keys.forEach(
    (key, i) =>
      (m[key] = mat(0xffffff, {
        map: [timber, stone, cloth, null, cloth][i],
        roughness: i === 3 ? 0.28 : 0.68,
        metalness: i === 3 ? 0.42 : 0,
      })),
  );
  const apply = (style) => {
    keys.forEach((k, i) => m[k].color.set(palettes[style][i]));
    m.wood.color.lerp(
      new T.Color(0xffffff),
      style === 'Monaco' ? 0.12 : style === 'Kyoto' ? 0.99 : 0.52,
    );
    m.stone.color.lerp(new T.Color(0xffffff), 0.31);
  };
  apply('Milano');
  Object.assign(m, {
    dark: mat(0x302822),
    light: mat(0xffebc4, { emissive: 0xffb360, emissiveIntensity: 1 }),
    rug: mat(0xb6a489, { map: cloth }),
  });
  applySurfaces(m);
  let plasterTex = maps.material3.clone();
  plasterTex.repeat.set(4, 2);
  plasterTex.needsUpdate = true;
  let ctx = document.createElement('canvas');
  ctx.width = ctx.height = 512;
  let c = ctx.getContext('2d');
  c.drawImage(maps.material3.image, 0, 0, 512, 512);
  c.fillStyle = 'rgba(238,233,225,.76)';
  c.fillRect(0, 0, 512, 512);
  plasterTex.image = ctx;
  let plaster = mat(0xfff9f2, {
      map: plasterTex,
      bumpMap: plasterTex,
      bumpScale: 0.0011,
    }),
    edge = mat(0xe5d5b9),
    metal = mat(0x53473b),
    glass = new T.MeshPhysicalMaterial({
      color: 0xadbfc1,
      transparent: true,
      opacity: 0.095,
      depthWrite: false,
      roughness: 0.075,
      metalness: 0.22,
      envMapIntensity: 1.8,
      clearcoat: 0.9,
    });
  const cube = new T.BoxGeometry();
  function box(material, x, y, z, w, h, d, parent = g) {
    let a = new T.Mesh(cube, material);
    a.scale.set(w, h, d);
    a.position.set(x, y, z);
    parent.add(a);
    return a;
  }
  function block(x, z, w, d) {
    blocks.push([x, z, w, d]);
  }
  function wall(x, z, w, d, h = 3.76, material = plaster) {
    box(material, x, h / 2, z, w, h, d);
    walls.push([x, z, w, d]);
    block(x, z, w, d);
    if (h >= 3) box(m.wood, x, 0.055, z, w + 0.012, 0.11, d + 0.012);
  }
  const sliders = [],
    curtains = [],
    doors = [];
  function partition(a, b, z, door) {
    for (let [l, h] of [
      [a, door - 0.65],
      [door + 0.65, b],
    ])
      if (h > l) wall((h + l) / 2, z, h - l, 0.14);
    box(plaster, door, 3.21, z, 1.3, 1.1, 0.14);
    let panel = box(m.wood, door, 1.32, z - 0.105, 1.3, 2.64, 0.058);
    let handle = box(m.bronze, 0, 0, 0, 0.034, 0.21, 0.088);
    panel.add(handle);
    handle.position.set(-0.39, -0.075, 0);
    handle.scale.set(0.03, 0.09, 2);
    doors.push({
      panel,
      x: door,
      z,
      t: 1,
      open: true,
      dir: door - a > b - door ? -1 : 1,
    });
  }
  box(edge, 0, -0.12, 0, 30.2, 0.24, 20.2);
  let floor = m.stone.clone();
  floor.map = maps.material1.clone();
  floor.bumpMap = floor.map;
  floor.map.repeat.set(7.5, 5);
  floor.map.needsUpdate = true;
  box(floor, 0, -0.019, 0, 30, 0.04, 20);
  for (let i = -14; i <= 14; i += 2) box(edge, i, 0.002, 0, 0.009, 0.002, 20);
  for (let i = -9; i <= 9; i += 2) box(edge, 0, 0.002, i, 30, 0.002, 0.009);
  for (let [x, z, w, d, h] of [
    [0, -4, 30, 12, 3.75],
    [-11, 6, 8, 8, 3.75],
    [10, 6, 10, 8, 3.75],
    [-1, 6, 12, 8, 7.75],
  ]) {
    box(plaster, x, h + 0.1, z, w, 0.2, d, roof);
    for (let k of [-1, 1])
      box(
        m.light,
        x,
        h - 0.022,
        z + k * (d / 2 - 0.28),
        w - 0.5,
        0.04,
        0.044,
        roof,
      );
  }
  for (let [x, z, w, d] of [
    [-7, 6, 0.14, 8],
    [5, 6, 0.14, 8],
    [-1, 2, 12, 0.14],
  ])
    box(plaster, x, 5.805, z, w, 3.89, d, roof);
  for (let x of [-15, 15]) wall(x, 0, 0.18, 20, 7.75);
  for (let x of [-10, -5, 0, 5, 10]) wall(x, -5, 0.14, 10);
  for (let x of [-7, 10]) wall(x, 6, 0.15, 8);
  for (let i = 0; i < 4; i++)
    partition(i * 5 - 15, i * 5 - 10, 0, i * 5 - 11.25);
  partition(5, 10, 0, 7.5);
  partition(10, 12.3, 0, 11.15);
  partition(12.3, 15, 0, 13.7);
  partition(10, 15, -4, 13.75);
  wall(12.3, -2, 0.12, 4);
  partition(-15, -7, 2, -8.15);
  partition(10, 15, 2, 11.5);
  block(-0.5, 2.3, 9, 0.65);
  walls.push([-0.5, 2, 9, 0.15]);
  for (let a of [-14, -6, 10]) {
    let w = a == -14 ? 7 : a == -6 ? 15 : 5,
      x = a + w / 2;
    box(edge, x, -0.12, 11.5, w, 0.24, 3);
    box(m.bronze, x, -0.19, 13, w, 0.06, 0.04);
    for (let k of [-1, 1]) {
      let l = x + (k * w) / 2;
      box(glass, l, 0.55, 11.5, 0.045, 1.1, 3);
      box(m.bronze, l, 1.1, 11.5, 0.048, 0.04, 3);
      block(l, 11.5, 0.09, 3);
    }
    box(glass, x, 0.55, 13, w, 1.1, 0.05);
    box(m.bronze, x, 1.1, 13, w, 0.05, 0.05);
    for (let i = 0; i <= w; i++) box(metal, a + i, 0.55, 13, 0.018, 1.1, 0.048);
  }
  function pane(x, z, w, h, parent = g) {
    box(glass, x, h / 2, z, w, h, 0.028, parent);
    for (let k of [-1, 1])
      box(metal, x + (k * w) / 2, h / 2, z, 0.043, h, 0.066, parent);
    box(metal, x, h, z, w, 0.06, 0.065, parent);
  }
  for (let [a, b] of [
    [-15, -11.7],
    [-8.3, -1.7],
    [1.7, 10.8],
    [14.2, 15],
    [-15, 15],
  ]) {
    let z = b === 15 && a === -15 ? -10 : 10,
      n = Math.ceil((b - a) / 1.7);
    block((a + b) / 2, z, b - a, 0.08);
    for (let i = 0; i < n; i++)
      pane(a + ((i + 0.5) * (b - a)) / n, z, (b - a) / n, 3.75);
  }
  for (let x of [-10, 0, 12.5]) {
    for (let sign of [-1, 1]) {
      let group = new T.Group();
      g.add(group);
      pane(0, 9.91, 1.7, 3.3, group);
      sliders.push({ group, x, sign });
    }
    box(metal, x, 3.32, 10, 3.4, 0.08, 0.1);
    box(glass, x, 3.55, 10, 3.4, 0.42, 0.035);
  }
  for (let i = 0; i < 18; i++) {
    let top = new T.Group();
    roof.add(top);
    top.position.y = 3.76;
    pane(-15 + ((i + 0.5) * 30) / 18, 10, 30 / 18, 3.99, top);
  }
  for (let z of [-10, 10]) {
    box(metal, 0, 3.76, z, 30, 0.17, 0.16, roof);
    if (z < 0) box(metal, 0, 5.8, z, 30, 3.9, 0.12, roof);
  }
  for (let sign of [-1, 1]) {
    let drape = new T.Group();
    g.add(drape);
    drape.position.set(sign * 4.78, 0, 9.69);
    let fabric = new T.PlaneGeometry(4.8, 7.62, 190, 25),
      v = fabric.attributes.position;
    for (let i = 0; i < v.count; i++) {
      let u = v.getX(i) + 2.4,
        h = v.getY(i),
        a = u * 31 + 0.13 * Math.sin(h * 1.1 + u * 6);
      v.setXYZ(
        i,
        -sign * u,
        h + 3.83 + 0.015 * Math.sin(a),
        0.076 * Math.cos(a) + 0.019 * Math.sin(2 * a),
      );
    }
    fabric.computeVertexNormals();
    let linen = m.linen.clone();
    linen.side = T.DoubleSide;
    drape.add(new T.Mesh(fabric, linen));
    curtains.push(drape);
  }
  for (let [x, z] of [
    [14.55, -2],
    [9.65, 8],
  ])
    box(m.wood, x, 1.85, z, 0.48, 3.7, 1.65);
  box(m.wood, 12.78, 0.49, -3.42, 0.85, 0.98, 0.8);
  box(m.stone, 12.78, 1, -3.42, 0.85, 0.07, 0.9);
  block(12.78, -3.42, 0.85, 0.9);
  for (let s of [-1, 1]) {
    box(m.wood, s * 14.863, 1.86, 1, 0.08, 3.72, 1.99);
    box(m.dark, s * 14.81, 1.39, 1, 0.07, 2.78, 1.6);
    for (let k of [-1, 1])
      box(
        s < 0 ? m.bronze : metal,
        s * 14.766,
        1.38,
        1 + k * 0.38,
        0.031,
        2.75,
        0.751,
      );
    box(m.dark, s * 14.77, 3.01, 1, 0.06, 0.23, 0.54);
    box(m.light, s * 14.73, 3, 1, 0.02, 0.025, 0.22);
    box(m.bronze, s * 14.78, 1.32, 0.109, 0.065, 0.24, 0.107);
    box(m.light, s * 14.735, 1.32, 0.109, 0.025, 0.039, 0.038);
    for (let j = 0; j < 3; j++)
      box(m.light, s * (12.32 + j * 0.84), 3.728, 1, 0.026, 0.038, 1.92, roof);
  }
  // Recessed bronze louvers conceal the upper service voids.
  for (const [u, v] of [
    [-15, -7],
    [5, 15],
  ]) {
    box(metal, (u + v) / 2, 5.8, 9.72, v - u, 3.89, 0.1, roof);
    for (let a = u + 0.11; a < v; a += 0.21)
      box(m.bronze, a, 5.8, 9.85, 0.058, 3.89, 0.17, roof);
  }
  // Batch fixed millwork, keeping movable panels independent.
  for (let parent of [g, roof, ...curtains]) {
    let sets = new Map();
    for (let o of parent.children)
      if (
        o.geometry === cube &&
        !o.material.transparent &&
        !doors.some((d) => d.panel === o)
      ) {
        if (!sets.has(o.material)) sets.set(o.material, []);
        sets.get(o.material).push(o);
      }
    for (let [material, list] of sets)
      if (list.length > 2) {
        let b = new T.InstancedMesh(cube, material, list.length);
        list.forEach((o, i) => {
          o.updateMatrix();
          b.setMatrixAt(i, o.matrix);
          parent.remove(o);
        });
        parent.add(b);
      }
  }
  living(T, g, m, block);
  Object.assign(points, suites(T, g, m, block, rooms, box, walls));
  g.traverse((o) => {
    if (o.isMesh && !o.material.transparent) {
      o.receiveShadow = true;
      o.castShadow = true;
    }
  });
  let blend = null,
    progress = 0;
  return {
    m,
    tone(dt) {
      if (!blend) return;
      progress = Math.min(1, progress + dt / 0.62);
      for (let [color, start, end] of blend)
        color.lerpColors(start, end, progress * progress * (3 - 2 * progress));
      if (progress === 1) blend = null;
    },
    apply: (s, smooth = false) => {
      const colors = [...keys.map((k) => m[k].color), floor.color];
      const from = colors.map((c) => c.clone());
      apply(s);
      floor.color.copy(m.stone.color);
      progress = 0;
      blend = smooth ? colors.map((c, i) => [c, from[i], c.clone()]) : null;
      if (smooth) colors.forEach((c, i) => c.copy(from[i]));
    },
    sliders,
    curtains,
    doors,
  };
}
