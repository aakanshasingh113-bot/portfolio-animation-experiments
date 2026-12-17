// Residence 3201 • joinery, suites & study. All measurements in metres.
// Repeated objects are instanced by finish, with movable parts excluded.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export function suites(T, g, m, block, rooms, box, walls = []) {
  const { wood, stone, bronze, linen, dark, olive, rug, light } = m;
  const views = {},
    actions = (g.userData.actions ||= []),
    ticks = [],
    batches = new Map();
  const mat = (color, extra = {}) =>
    new T.MeshStandardMaterial({ color, roughness: 0.78, ...extra });
  const clay = mat('#9d533e'),
    pearl = mat('#fff9ea'),
    oat = mat('#c6a987'),
    ink = mat('#17232a'),
    blue = mat('#577074'),
    robes = mat('#efe3cc'),
    rust = mat('#77382a'),
    sage = mat('#7f866a'),
    leather = mat('#81492c'),
    walnut = mat('#472a20');
  const silver = mat('#9ca8a4', { metalness: 0.25, roughness: 0.2 });
  const glass = mat('#aac7c3', {
    transparent: true,
    opacity: 0.21,
    depthWrite: false,
  });
  const smoke = mat('#5f5750', {
    transparent: true,
    opacity: 0.33,
    depthWrite: false,
  });
  const cube = new T.BoxGeometry(),
    pad = new RoundedBoxGeometry(1, 1, 1, 1, 0.19),
    ball = new T.SphereGeometry(0.5, 11, 8);
  const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 18),
    cone = new T.CylinderGeometry(0.22, 0.48, 1, 20);
  const sphere = new T.SphereGeometry(0.5, 16, 12);
  const pos = sphere.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const puff = (t) => 0.5 * Math.sign(t) * Math.pow(Math.abs(t) * 2, 0.53);
    pos.setXYZ(
      i,
      puff(x),
      puff(y) * (1 + 0.035 * Math.sin(47 * x + z * 7) * Math.abs(x)),
      puff(z),
    );
  }
  sphere.computeVertexNormals();
  const bowl = new T.LatheGeometry(
    [
      [0, 0],
      [0.28, 0],
      [0.39, 0.1],
      [0.475, 0.5],
      [0.5, 1],
      [0.468, 1],
      [0.424, 0.55],
      [0.35, 0.23],
      [0.26, 0.16],
      [0, 0.16],
    ].map(([x, y]) => new T.Vector2(x, y - 0.5)),
    32,
  );
  const vec = new T.Vector3(),
    q = new T.Quaternion(),
    s = new T.Vector3(),
    rot = new T.Quaternion(),
    e = new T.Euler();
  // Origin and orientation of each wall, cabinet or furniture group.
  let ox = 0,
    oz = 0,
    a = 0,
    c = 1,
    f = 0;
  function base(x, z, t = 0) {
    ox = x;
    oz = z;
    a = t;
    c = Math.cos(t);
    f = Math.sin(t);
    q.setFromAxisAngle(new T.Vector3(0, 1, 0), t);
  }
  function solid(x, z, w, d) {
    block(
      ox + x * c + z * f,
      oz + z * c - x * f,
      Math.abs(c) * w + Math.abs(f) * d,
      Math.abs(c) * d + Math.abs(f) * w,
    );
  }
  function p(
    material,
    x,
    y,
    z,
    w,
    h,
    d,
    geometry = cube,
    rx = 0,
    ry = 0,
    rz = 0,
    moving = false,
  ) {
    const tr = new T.Matrix4().compose(
      vec.set(ox + x * c + z * f, y, oz + z * c - x * f),
      rot.setFromEuler(e.set(rx, ry, rz)).premultiply(q),
      s.set(w, h, d),
    );
    if (moving) {
      const mesh = new T.Mesh(geometry, material);
      mesh.applyMatrix4(tr);
      g.add(mesh);
      return mesh;
    }
    if (!batches.has(material)) batches.set(material, new Map());
    let batch = batches.get(material);
    if (!batch.has(geometry)) batch.set(geometry, []);
    batch.get(geometry).push(tr);
  }
  function toggle(mesh, label, update) {
    let open = 0,
      t = 0;
    actions.push({
      mesh,
      label,
      run() {
        open = 1 - open;
      },
    });
    ticks.push((dt) => {
      if (t === open) return;
      t = T.MathUtils.clamp(t + Math.sign(open - t) * dt * 2.3, 0, 1);
      update(t * t * (3 - 2 * t));
    });
  }
  const half = Math.PI / 2;
  const shadowPixels = new Uint8Array(64 * 64 * 4);
  for (let j = 0; j < 4096; j++) {
    let r = Math.hypot(((j % 64) - 31.5) / 32, ((j >> 6) - 31.5) / 32);
    shadowPixels.set(
      [255, 255, 255, Math.round(144 * Math.max(0, 1 - r * r) ** 2)],
      4 * j,
    );
  }
  const ao = new T.DataTexture(shadowPixels, 64, 64);
  ao.magFilter = T.LinearFilter;
  ao.needsUpdate = true;
  const shade = new T.MeshBasicMaterial({
    color: 0x31180e,
    map: ao,
    transparent: true,
    depthWrite: false,
  });
  const plane = new T.PlaneGeometry();
  function shadow(x, z, w, d, y = 0.009) {
    p(shade, x, y, z, w, d, 1, plane, -half);
  }
  function painting(u, h, v, w, d, accent, kind = 0) {
    p(bronze, u, h, v, w, d, 0.045);
    p(robes, u, h, v + 0.024, w - 0.05, d - 0.05, 0.015);
    if (kind === 3 || kind === 5) {
      p(
        accent,
        u,
        h + 0.11 * d,
        v + 0.039,
        Math.min(w, d) * 0.64,
        0.012,
        Math.min(w, d) * 0.64,
        cylinder,
        half,
      );
      p(oat, u, h - 0.13 * d, v + 0.054, w * 0.86, d * 0.32, 0.01);
      p(walnut, u, h - 0.19 * d, v + 0.068, w * 0.86, d * 0.125, 0.01);
      return;
    }
    if (kind === 4) {
      for (let i = -3; i <= 3; i++)
        p(
          i % 2 ? clay : blue,
          u + i * 0.106 * w,
          h + 0.135 * d * Math.sin(i + u),
          v + 0.041,
          0.072 * w,
          0.47 * d,
          0.012,
        );
      return;
    }
    p(
      accent,
      u + 0.12 * w,
      h + 0.17 * d,
      v + 0.036,
      0.56 * w,
      d * 0.45,
      0.01,
      cylinder,
      half,
    );
    p(
      walnut,
      u - 0.125 * w,
      h - 0.035 * d,
      v + 0.047,
      0.37 * w,
      d * 0.6,
      0.009,
    );
    p(oat, u + 0.095 * w, h - 0.228 * d, v + 0.058, 0.61 * w, d * 0.225, 0.01);
    p(bronze, u, h - 0.11 * d, v + 0.067, w * 0.85, 0.014, 0.005);
  }
  function lamp(u, h, v) {
    p(bronze, u, h + 0.04, v, 0.2, 0.08, 0.2, cylinder);
    p(bronze, u, h + 0.17, v, 0.031, 0.32, 0.031, cylinder);
    const glow = mat('#fff6e0', {
      emissive: '#ffca7f',
      emissiveIntensity: 0.8,
    });
    let orb = p(glow, u, h + 0.36, v, 0.26, 0.28, 0.26, ball, 0, 0, 0, true);
    toggle(orb, 'Reading light', (t) => {
      glow.emissiveIntensity = 0.8 * (1 - t);
      glow.color.set('#fff6e0').lerp(oat.color, 0.7 * t);
    });
  }
  function plant(u, h, v, scale = 1) {
    p(
      robes,
      u,
      h + 0.12 * scale,
      v,
      0.26 * scale,
      0.24 * scale,
      0.26 * scale,
      cylinder,
    );
    p(
      dark,
      u,
      h + 0.24 * scale,
      v,
      0.236 * scale,
      0.01,
      0.236 * scale,
      cylinder,
    );
    for (let j = 0; j < 11; j++) {
      let i = j * 2.4,
        r = scale * (0.04 + 0.01 * j);
      p(
        j % 2 ? olive : sage,
        u + Math.sin(i) * r,
        h + scale * (0.45 - 0.012 * j),
        v + Math.cos(i) * r,
        0.1 * scale,
        0.45 * scale,
        0.022 * scale,
        ball,
        0.25 + 0.09 * j,
        i,
      );
    }
  }
  function chair(x, z, accent, turn = 0) {
    shadow(x, z, 1.32, 1.24);
    p(walnut, x, 0.19, z, 0.46, 0.37, 0.46, cylinder);
    p(accent, x, 0.433, z, 0.73, 0.207, 0.71, sphere, 0, turn);
    for (let i = -4; i <= 4; i++) {
      let b = turn + 0.34 * i;
      p(
        accent,
        x - 0.32 * Math.sin(b),
        0.64,
        z - 0.31 * Math.cos(b),
        0.184,
        0.56 - 0.063 * Math.abs(i),
        0.124,
        pad,
        -0.15,
        b,
      );
    }
    solid(x, z, 0.76, 0.76);
  }
  function bookrow(x, y, z, n = 16) {
    for (let i = 0; i < n; i++) {
      let h = 0.16 + 0.13 * (0.5 + 0.5 * Math.cos(i * 3.583 + y)),
        color = [olive, leather, pearl, dark, clay, oat, blue, linen][
          (i + Math.round(y * 3)) % 8
        ];
      p(color, x + 0.045 * i, y + h / 2, z, 0.041, h, 0.19);
      p(bronze, x + 0.045 * i, y + h * 0.77, z + 0.096, 0.032, 0.009, 0.002);
    }
  }
  function desk(large = false) {
    const w = large ? 2.65 : 1.7;
    p(wood, 0, 0.745, 0, w, 0.075, 0.8, pad);
    solid(0, 0, w, 0.8);
    for (let side of [-1, 1]) {
      p(walnut, side * (w / 2 - 0.17), 0.366, 0, 0.13, 0.71, 0.705, pad);
      p(bronze, side * (w / 2 - 0.17), 0.042, 0, 0.14, 0.035, 0.716);
    }
    chair(0, 0.76, large ? leather : olive, Math.PI);
    p(silver, 0, 0.793, -0.134, 0.3, 0.021, 0.18);
    p(silver, 0, 0.978, -0.15, 0.06, 0.37, 0.055);
    p(ink, 0, 1.16, -0.12, 0.734, 0.424, 0.045, pad);
    const display = mat('#14191a', {
      emissive: '#649091',
      emissiveIntensity: 0.72,
    });
    const screen = p(
      display,
      0,
      1.161,
      -0.096,
      0.706,
      0.394,
      0.008,
      cube,
      0,
      0,
      0,
      true,
    );
    const sun = p(
      light,
      0.14,
      1.21,
      -0.09,
      0.155,
      0.004,
      0.155,
      cylinder,
      half,
      0,
      0,
      true,
    );
    const horizon = p(
      ink,
      0,
      1.052,
      -0.085,
      0.705,
      0.168,
      0.006,
      cube,
      0,
      0,
      0,
      true,
    );
    toggle(screen, 'Display power', (v) => {
      display.emissiveIntensity = 0.72 * (1 - v);
      sun.visible = horizon.visible = v < 0.5;
    });
    p(silver, 0, 0.796, 0.186, 0.4, 0.018, 0.132, pad);
    for (let j = 0; j < 5; j++)
      p(dark, 0, 0.806, 0.14 + 0.02 * j, 0.37, 0.003, 0.013);
    p(robes, -0.29, 0.806, 0.2, 0.072, 0.05, 0.115, ball);
    lamp(-w * 0.37, 0.782, -0.11);
    p(clay, w * 0.316, 0.802, 0.12, 0.25, 0.04, 0.323, cube, 0, 0.08);
    p(robes, w * 0.316, 0.825, 0.123, 0.243, 0.022, 0.309, cube, 0, 0.08);
    p(bronze, w * 0.326, 0.842, 0.13, 0.011, 0.011, 0.18, cube, 0, -0.3);
    plant(w * 0.37, 0.785, -0.19, 0.65);
  }
  function bed(width, accent, kind) {
    const w = width;
    shadow(0, 1.38, w + 1.77, 3.96, 0.028);
    shadow(0, 1.4, w + 0.77, 3.25, 0.029);
    p(rug, 0, 0.013, 1.758, w + 1.55, 0.022, 3.32);
    p(wood, 0, 0.185, 1.26, w + 0.185, 0.281, 2.18, pad);
    p(walnut, 0, 0.098, 1.22, w, 0.18, 2.053);
    p(linen, 0, 0.435, 1.26, w + 0.026, 0.29, 2.111, pad);
    solid(0, 1.27, w + 0.18, 2.2);
    p(kind === 3 ? oakColor : wood, 0, 1.465, 0.11, w + 2.18, 2.93, 0.089);
    for (let k = -8; k <= 8; k++)
      p(walnut, (k * (w + 2.18)) / 18, 1.463, 0.157, 0.014, 2.922, 0.014);
    p(light, 0, 1.3, 0.161, w + 2.13, 0.025, 0.019);
    for (let k = -3; k <= 3; k++)
      p(
        kind === 5 ? leather : accent,
        (k * (w + 0.35)) / 7,
        0.815,
        0.215,
        (w + 0.332) / 7,
        1.267,
        0.139,
        pad,
      );
    if (kind === 1 || kind === 5)
      painting(0, 2.131, 0.199, 1.59, 1.083, accent, kind);
    else
      for (let i = -1; i <= 1; i++)
        painting(
          i * 0.65,
          2.146,
          0.198,
          0.565,
          0.89,
          i === 0 ? blue : accent,
          kind,
        );
    p(robes, 0, 0.589, 1.571, w + 0.237, 0.231, 1.716, sphere);
    p(pearl, 0, 0.709, 0.948, w + 0.155, 0.112, 0.385, sphere);
    p(accent, 0, 0.713, 1.996, w + 0.26, 0.097, 0.729, sphere, 0.023, 0.038);
    for (let j = -1; j <= 1; j++)
      p(
        linen,
        0,
        0.761,
        2.163 + 0.038 * j,
        w + 0.19,
        0.008,
        0.018,
        cube,
        0,
        0.038,
      );
    for (let side of [-1, 1]) {
      p(
        pearl,
        side * w * 0.24,
        0.792,
        0.543,
        w * 0.513,
        0.57,
        0.29,
        sphere,
        -0.31,
        0.068 * side,
      );
      p(
        linen,
        side * w * 0.237,
        0.785,
        0.77,
        w * 0.441,
        0.425,
        0.281,
        sphere,
        -0.32,
        0.11 * side,
        -0.03 * side,
      );
      let u = side * (w / 2 + 0.546);
      shadow(u, 0.48, 1.05, 1.05, 0.028);
      p(bronze, u, 0.251, 0.48, 0.365, 0.5, 0.365, cone);
      p(stone, u, 0.511, 0.48, 0.626, 0.074, 0.626, cylinder);
      solid(u, 0.48, 0.62, 0.62);
      if (kind === 1 || kind === 4) {
        p(bronze, u, 2.45, 0.482, 0.019, 2.59, 0.019, cylinder);
        p(bronze, u, 1.262, 0.482, 0.135, 0.24, 0.135, cylinder);
        const lit = mat('#fff6e0', {
            emissive: '#ffca7f',
            emissiveIntensity: 0.8,
          }),
          orb = p(
            lit,
            u,
            1.079,
            0.482,
            0.229,
            0.231,
            0.229,
            ball,
            0,
            0,
            0,
            true,
          );
        toggle(orb, 'Pendant light', (t) => {
          lit.emissiveIntensity = 0.8 * (1 - t);
          lit.color.set('#fff6e0').lerp(oat.color, 0.7 * t);
        });
      } else lamp(u, 0.552, 0.48);
      p(dark, u, 0.572, 0.693, 0.182, 0.044, 0.116, cube, 0, 0.067 * side);
      p(robes, u, 0.579, 0.693, 0.181, 0.018, 0.118, cube, 0, 0.067 * side);
    }
    p(
      kind === 1 ? clay : accent,
      0,
      0.823,
      0.922,
      0.683,
      0.316,
      0.209,
      sphere,
      -0.237,
    );
    if (kind === 1 || kind === 5) {
      shadow(0, 2.99, w + 1.05, 1.13, 0.029);
      p(leather, 0, 0.435, 2.997, w * 0.833, 0.211, 0.519, sphere);
      for (let side of [-1, 1])
        p(walnut, side * w * 0.321, 0.182, 2.997, 0.1, 0.365, 0.367, pad);
      solid(0, 2.997, w * 0.833, 0.519);
    }
  }
  const oakColor = mat('#c2a37e');
  function wardrobe(w = 2, show = false) {
    solid(0, 0.331, w, 0.642);
    p(walnut, 0, 1.58, 0.315, w, 3.16, 0.589);
    let n = show ? 3 : 2;
    for (let i = 0; i < n; i++) {
      let dx = w / n,
        u = -w / 2 + dx * (i + 0.5);
      if (show) {
        p(wood, u, 1.6, 0.329, dx - 0.044, 2.968, 0.595);
        p(walnut, u, 1.604, 0.593, dx - 0.09, 2.919, 0.074);
        // Recessed smoked-glass joinery with hanging cottons and stacked linen.
        for (let y of [0.455, 0.899, 2.544, 3.006]) {
          p(wood, u, y, 0.79, dx - 0.029, 0.058, 0.364);
          p(light, u, y - 0.032, 0.938, dx - 0.054, 0.01, 0.014);
        }
        for (let j = 0; j < 4; j++) {
          p(
            j % 2 ? oat : linen,
            u,
            0.973 + 0.105 * j,
            0.794,
            dx * 0.629,
            0.111,
            0.285,
            sphere,
          );
          p(
            j % 2 ? olive : robes,
            u,
            2.609 + 0.096 * j,
            0.794,
            dx * 0.58,
            0.094,
            0.303,
            sphere,
          );
        }
        p(
          bronze,
          u,
          2.376,
          0.782,
          dx - 0.052,
          0.019,
          0.019,
          cylinder,
          0,
          0,
          half,
        );
        for (let j = 0; j < 6; j++) {
          let t = u + (dx * (j - 2.5)) / 7;
          p(bronze, t, 2.316, 0.782, 0.014, 0.131, 0.015);
          p(
            [pearl, oat, linen, blue, olive, walnut][(i + j) % 6],
            t,
            1.821,
            0.789,
            0.118,
            0.894,
            0.37,
            pad,
            0.012,
            0.074,
          );
        }
        p(bronze, u - dx * 0.5, 1.571, 0.997, 0.03, 3.121, 0.047);
      }
      for (let side of [-1, 1]) {
        let front = show ? 0.993 : 0.624,
          x = u + side * dx * 0.251;
        let panel = p(
          show ? smoke : wood,
          x,
          1.596,
          front,
          dx * 0.49,
          3.079,
          0.037,
          cube,
          0,
          0,
          0,
          show,
        );
        let grip = p(
          bronze,
          u + side * 0.046,
          1.246,
          front + 0.045,
          0.021,
          0.632,
          0.055,
          cube,
          0,
          0,
          0,
          show,
        );
        if (show) {
          const theta = a,
            pivotX = ox + (u + side * dx * 0.5) * c + front * f,
            pivotZ = oz - (u + side * dx * 0.5) * f + front * c;
          toggle(panel, 'Wardrobe door', (t) => {
            let angle = theta + side * t * 1.38;
            for (let [mesh, d, l] of [
              [panel, dx * 0.249, 0],
              [grip, dx * 0.5 - 0.046, 0.045],
            ]) {
              mesh.rotation.set(0, angle, 0);
              mesh.position.x =
                pivotX - side * d * Math.cos(angle) + l * Math.sin(angle);
              mesh.position.z =
                pivotZ + side * d * Math.sin(angle) + l * Math.cos(angle);
            }
          });
        }
      }
    }
    if (show) solid(0, 0.816, w, 0.417);
  }
  const water = mat('#90c3cd', { transparent: true, opacity: 0.63 });
  function basin(x, z, y, width = 0.5) {
    p(pearl, x, y + 0.065, z, width, 0.139, 0.36, bowl);
    const tap = p(
      bronze,
      x,
      y + 0.178,
      z - 0.199,
      0.05,
      0.353,
      0.05,
      cylinder,
      0,
      0,
      0,
      true,
    );
    p(bronze, x, y + 0.34, z - 0.11, 0.049, 0.041, 0.222, pad);
    const flow = p(
      water,
      x,
      y + 0.184,
      z,
      0.018,
      0.284,
      0.018,
      cylinder,
      0,
      0,
      0,
      true,
    );
    flow.visible = false;
    toggle(tap, 'Basin tap', (t) => {
      flow.visible = t > 0.04;
      flow.scale.x = flow.scale.z = 0.018 * t;
    });
  }
  function bath(w, d, main = false, powder = false) {
    const x = -w / 2 + 0.416;
    p(stone, 0, 0.018, d / 2, w - 0.113, 0.031, d - 0.115);
    p(stone, 0, 1.78, 0.095, w - 0.116, 3.56, 0.063);
    const width = main ? 2.4 : 1.52;
    solid(0, 0.413, width, 0.6);
    p(wood, 0, 0.488, 0.411, width, 0.486, 0.515, pad);
    p(stone, 0, 0.75, 0.425, width + 0.076, 0.075, 0.6);
    for (let u of main ? [-0.566, 0.566] : [0]) {
      basin(u, 0.47, 0.79);
      p(light, u, 1.718, 0.149, 0.852, 1.261, 0.045, pad);
      p(bronze, u, 1.718, 0.176, 0.822, 1.231, 0.031, pad);
      p(silver, u, 1.718, 0.197, 0.796, 1.203, 0.016, pad);
    }
    plant(width * 0.42, 0.79, 0.395, 0.653);
    shadow(x, 1.58, 1.23, 0.944, 0.041);
    shadow(0, 0.48, width * 1.65, 1.27, 0.041);
    p(pearl, x, 0.25, 1.58, 0.641, 0.424, 0.419, sphere);
    p(pearl, x, 0.451, 1.58, 0.648, 0.064, 0.438, pad);
    p(silver, x - 0.242, 1.04, 1.58, 0.03, 0.154, 0.237);
    solid(x, 1.58, 0.65, 0.44);
    if (main) {
      p(pearl, 0, 0.352, 3.289, 1.886, 0.644, 0.921, bowl);
      p(bronze, -1.062, 0.436, 3.29, 0.049, 0.816, 0.049, cylinder);
      p(bronze, -0.933, 0.845, 3.29, 0.292, 0.042, 0.046);
      solid(0, 3.289, 1.885, 0.922);
    } else if (!powder) {
      p(glass, 0.57, 1.233, d - 1.108, 1.034, 2.416, 0.022);
      p(bronze, 0.057, 1.233, d - 1.108, 0.028, 2.416, 0.031);
      solid(0.57, d - 1.108, 1.034, 0.022);
      p(bronze, 0, 2.438, d - 0.29, 0.047, 0.039, 0.507);
      p(bronze, 0, 2.4, d - 0.51, 0.324, 0.063, 0.324, cylinder);
      p(bronze, 0, 1.17, d - 0.109, 0.233, 0.139, 0.059, pad);
    }
  }
  function wall(x, z, w, d) {
    walls.push([x, z, w, d]);
    p(robes, x, 1.863, z, w, 3.726, d);
    solid(x, z, w, d);
    p(walnut, x, 0.065, z, w + 0.02, 0.13, d + 0.02);
  }
  function opening(x, z, span) {
    for (let side of [-1, 1])
      wall(x, z + side * (span + 1.15) * 0.25, 0.127, (span - 1.15) / 2);
    p(robes, x, 3.149, z, 0.127, 1.198, 1.151);
    p(wood, x, 2.526, z, 0.145, 0.05, 1.152);
  }
  function kitchen(x, z, show) {
    base(x - 2.419, z, half);
    let n = show ? 10 : 6;
    solid(0, 0.446, n * 0.78, 0.81);
    p(walnut, 0, 0.431, 0.431, n * 0.78, 0.849, 0.751);
    p(stone, 0, 0.914, 0.427, n * 0.78, 0.083, 0.799);
    p(stone, 0, 1.4, 0.089, n * 0.78, 0.976, 0.097);
    for (let i = 0; i < n; i++) {
      let u = 0.78 * (i - (n - 1) / 2);
      p(wood, u, 2.392, 0.261, 0.771, 1.27, 0.42);
      p(light, u, 1.749, 0.45, 0.753, 0.017, 0.018);
      for (let j = 0; j < 3; j++) {
        let y = 0.249 + j * 0.236;
        let drawer = p(
          wood,
          u,
          y,
          0.821,
          0.766,
          0.219,
          0.045,
          cube,
          0,
          0,
          0,
          j === 2 && i === 2,
        );
        if (drawer) {
          let bin = p(
            walnut,
            u,
            y - 0.058,
            0.586,
            0.714,
            0.075,
            0.445,
            cube,
            0,
            0,
            0,
            true,
          );
          let plate = p(
            pearl,
            u,
            y,
            0.598,
            0.29,
            0.066,
            0.29,
            bowl,
            0,
            0,
            0,
            true,
          );
          const items = [drawer, bin, plate].map((o) => [o, o.position.x]);
          toggle(drawer, 'Cutlery drawer', (t) =>
            items.forEach(([o, start]) => (o.position.x = start + 0.428 * t)),
          );
        }
      }
      if (i === 0 || i === n - 1) {
        p(wood, u, 1.582, 0.45, 0.772, 2.905, 0.811);
        p(dark, u, 1.47, 0.869, 0.708, 0.648, 0.035);
        p(silver, u, 1.638, 0.91, 0.661, 0.036, 0.05);
        p(ink, u, 1.364, 0.893, 0.62, 0.35, 0.021);
      }
    }
    p(ink, 0, 0.964, 0.48, 0.855, 0.019, 0.571);
    for (let side of [-1, 1])
      p(dark, 0.211 * side, 0.977, 0.481, 0.316, 0.017, 0.316, cylinder);
    plant(0.962, 0.954, 0.387, 0.912);
    if (show) {
      base(x + 0.21, z);
      shadow(0, 0, 2.7, 5);
      p(wood, 0, 0.451, 0, 1.031, 0.9, 3.106);
      p(stone, 0, 0.93, 0, 1.295, 0.088, 3.282);
      solid(0, 0, 1.295, 3.282);
      for (let side of [-1, 1])
        p(stone, 0, 0.447, 1.6 * side, 1.295, 0.89, 0.082);
      p(silver, 0, 0.984, -0.837, 0.447, 0.024, 0.664, pad);
      p(bronze, 0.284, 1.177, -0.837, 0.041, 0.409, 0.041, cylinder);
      p(bronze, 0.171, 1.36, -0.837, 0.274, 0.042, 0.044);
      p(robes, 0, 1.063, 0.863, 0.433, 0.172, 0.433, bowl);
      for (let j = 0; j < 7; j++)
        p(
          j % 2 ? clay : olive,
          0.111 * Math.cos(j * 2.4),
          1.153 + j * 0.008,
          0.863 + 0.105 * Math.sin(j * 2.4),
          0.133,
          0.127,
          0.133,
          ball,
        );
      for (let i of [-1, 0, 1]) {
        p(bronze, 0, 3.022, i * 1.062, 0.02, 1.457, 0.02, cylinder);
        p(bronze, 0, 2.264, i * 1.062, 0.444, 0.286, 0.444, cone);
        p(light, 0, 2.119, i * 1.062, 0.414, 0.033, 0.414, cylinder);
        shadow(0.97, i * 1.06, 0.93, 0.9);
        p(walnut, 0.97, 0.341, i * 1.06, 0.202, 0.674, 0.202, cone);
        p(leather, 0.97, 0.697, i * 1.06, 0.478, 0.137, 0.478, cylinder);
        solid(0.97, i * 1.06, 0.48, 0.48);
      }
    }
  }
  base(0, 0);
  wall(-13.5, 6, 3, 0.125);
  opening(-12, 4, 4);
  opening(-12, 8, 4);
  base(-13.5, 2);
  bath(3, 4, true);
  base(-14.929, 8, half);
  wardrobe(3.566, true);
  base(-7.075, 6, -half);
  bed(2.02, olive, 1);
  base(0, 0);
  chair(-7.953, 8.946, oat, -2.456);
  plant(-7.469, 9.493, 1.48);
  views['Primary suite'] = [-11.024, 8.41, -0.963];
  views['Primary bath'] = [-13.114, 4.385, 0.21];
  views.Dressing = [-12.592, 8.842, 1.049];
  base(12.526, 6.558, Math.PI);
  desk(true);
  base(14.922, 6, -half);
  p(wood, 0, 1.636, 0.169, 6.213, 3.27, 0.339);
  solid(0, 0.36, 6.214, 0.718);
  for (let j = 0; j < 7; j++) {
    let y = 0.55 + j * 0.396;
    p(walnut, 0, y, 0.542, 6.185, 0.048, 0.387);
    for (let i = -2; i <= 2; i++)
      if ((i + j) % 3) bookrow(i * 1.17 - 0.421, y + 0.026, 0.583, 18);
  }
  for (let j = -2; j <= 2; j++)
    p(wood, j * 1.163 - 0.572, 1.641, 0.535, 0.039, 3.244, 0.389);
  base(10.082, 6, half);
  painting(0, 1.817, 0.046, 2.615, 1.648, clay);
  chair(-2.632, 0.968, olive, 0.913);
  plant(-3.2, 0.437, 1.864);
  views.Study = [11.113, 3.277, -2.671];
  for (let { name, x, z, w, d } of rooms) {
    if (/^Bedroom [2-5]$/.test(name)) {
      let k = +name.slice(-1),
        flip = k === 3 || k === 5;
      base(x, 0);
      wall(-1.3, -3.5, 2.4, 0.127);
      opening(-0.1, -1.75, 3.5);
      base(x - 1.3, -3.5);
      bath(2.4, 3.5);
      views['Bath ' + k] = [x - 0.671, -1.435, 0.435];
      let sign = flip ? 1 : -1;
      base(x + sign * 2.427, k === 4 ? -6.005 : -6.376, -sign * half);
      bed(k === 4 ? 1.361 : 1.807, [null, null, oat, sage, blue, clay][k], k);
      base(x + 2.427, -1.85, -half);
      wardrobe(k === 4 ? 2.11 : 2.708);
      if (k === 4 || k === 3) {
        base(x - sign * 1.949, -8.533, sign * half);
        desk();
      } else {
        base(x, -9);
        chair(-sign * 1.522, 0.113, k === 5 ? leather : olive, -sign * 0.745);
        plant(sign * 1.871, -0.385, 1.335);
      }
      views[name] = [x - sign * 1.436, -4.217, -sign * 0.924];
    }
    if (name === 'Show kitchen' || name === 'Service kitchen') {
      kitchen(x, z, name === 'Show kitchen');
      views[name] = [x + 0.854, z + d * 0.5 - 0.743, 0.38];
    }
    if (name === 'Powder room') {
      base(x, z - d / 2);
      bath(w, d, false, true);
      views[name] = [x + 0.108, z + 0.981, 0.04];
    }
  }
  for (let [material, geometries] of batches)
    for (let [geometry, list] of geometries) {
      let mesh = new T.InstancedMesh(geometry, material, list.length);
      list.forEach((t, i) => mesh.setMatrixAt(i, t));
      g.add(mesh);
    }
  g.userData.suiteTick = (dt) => ticks.forEach((cb) => cb(dt));
  return views;
}
