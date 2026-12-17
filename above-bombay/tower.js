import { maps, applySurfaces } from './assets.js';
// Above Bombay | coast-facing residential shell. All heights in metres.
export function tower(T, group) {
  const stone = 0xe5d5b9,
    brass = 0x98734f,
    oak = 0x53473b,
    ivory = 0xf5e9d1,
    umber = 0x76563f;
  const lamp = new T.MeshLambertMaterial({ emissive: 0xffbe70 }),
    solid = new T.MeshLambertMaterial();
  const rail = new T.MeshPhongMaterial({
    color: 0x7899a0,
    opacity: 0.31,
    transparent: true,
    depthWrite: false,
    shininess: 85,
    specular: 0xfff4da,
  });
  const night = { value: 0 };
  // Direction-dependent sea/sky reflection over recessed windows with pleated drapes.
  const facade = new T.ShaderMaterial({
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      night,
      plate: { value: maps.sky },
    },
    vertexShader: `
 #include <fog_pars_vertex>
 varying vec3 wp,n,info;
 varying vec2 st;
 void main(){
 vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
 wp=p.xyz;n=normalize(mat3(instanceMatrix)*normal);
 info=instanceColor;st=uv;
 vec4 mvPosition=viewMatrix*p;
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`,
    fragmentShader: `
 #include <fog_pars_fragment>
 varying vec3 wp,n,info;
 varying vec2 st;
 uniform float night;uniform sampler2D plate;
 void main(){
 vec3 i=normalize(wp-cameraPosition),r=reflect(i,n);
 float fres=pow(1.-abs(dot(i,n)),4.);
 float glint=smoothstep(-.018,.028,r.y);
 float dune=sin(r.x*13.+r.y*17.)*.024+sin(33.*r.x-13.*r.y)*.01;
 vec3 cloud=mix(vec3(.16,.235,.25),vec3(.69,.66,.6),glint);
 cloud=mix(cloud,vec3(.17,.3,.42),smoothstep(.01,.62,r.y))+dune;
 float skyline = sin(120.*r.x)*.014+sin(46.*r.x)*.022+sin(14.*r.x)*.02;
 cloud*=1.-.15*smoothstep(.041+skyline,.070+skyline,r.y)*smoothstep(-.20,-.07,-r.y);
 cloud=mix(cloud,texture2D(plate,vec2(.5+r.x*.6,.51+r.y*.52)).rgb,.48)*(1.-night*.925);
 vec2 u=st+vec2(dot(i,cross(vec3(0.,1.,0.),n)),i.y)*.1;
 float folds=.7+.27*cos(u.x*86.)-.1*cos(u.x*173.);
 float drape=1.-smoothstep(info.y,info.y+.01,min(u.x,1.-u.x));
 vec3 room=mix(vec3(.032,.025,.019),vec3(.3,.24,.17)*folds,drape)*(1.-night*.88);
 room+=vec3(1.,.55,.21)*info.x*(.11+night*.98)*(.25+drape*folds+.7*max(0.,1.-length((u-vec2(info.z,.55))*1.7)));
 float shade=1.-.73*pow(st.y,3.);
 gl_FragColor=vec4(mix(room,cloud,.27+.38*fres+info.z*.13)*shade,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
 }`,
  });
  let seed = 1733;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // A radial shadow beneath planters grounds the landscaping in exterior light.
  const shadePixels = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 1024; i++)
    shadePixels.set(
      [
        255,
        255,
        255,
        Math.round(
          110 *
            Math.max(
              0,
              1 - Math.hypot((i % 32) - 15.5, (i >> 5) - 15.5) / 16,
            ) **
              1.7,
        ),
      ],
      4 * i,
    );
  const soft = new T.DataTexture(shadePixels, 32, 32);
  soft.magFilter = T.LinearFilter;
  soft.minFilter = T.LinearFilter;
  soft.needsUpdate = true;
  const shadeMat = new T.MeshBasicMaterial({
    map: soft,
    transparent: true,
    depthWrite: false,
  });
  const quad = new T.PlaneGeometry(),
    disc = quad.clone().rotateX(-Math.PI / 2),
    down = quad.clone().rotateX(Math.PI / 2);
  function shadow(x, y, z, w, d) {
    add(0x251911, x, y + 0.012, z, w, 1, d, disc, shadeMat);
  }
  const batches = new Map(),
    cube = new T.BoxGeometry(),
    leaf = new T.IcosahedronGeometry(1, 0),
    pot = new T.CylinderGeometry(0.5, 0.36, 1, 8);
  const obj = new T.Object3D();
  function add(
    color,
    x,
    y,
    z,
    w,
    h,
    d,
    geom = cube,
    material = solid,
    angle = 0,
    tilt = 0,
  ) {
    const key = geom.id + '/' + material.id;
    if (!batches.has(key)) batches.set(key, { geom, material, items: [] });
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, angle, tilt);
    obj.updateMatrix();
    batches.get(key).items.push([obj.matrix.clone(), new T.Color(color)]);
  }
  // Rounded balcony edges with an inlaid bronze return.
  function round(w, d, r, strip = false) {
    const path = new T.Shape();
    path.moveTo(-w + r, -d);
    path.lineTo(w - r, -d);
    path.absarc(w - r, -d + r, r, -Math.PI / 2, 0, false);
    path.lineTo(w, d - r);
    path.absarc(w - r, d - r, r, 0, Math.PI / 2, false);
    path.lineTo(-w + r, d);
    path.absarc(-w + r, d - r, r, Math.PI / 2, Math.PI, false);
    path.lineTo(-w, -d + r);
    path.absarc(-w + r, -d + r, r, Math.PI, 1.5 * Math.PI, false);
    if (!strip)
      return new T.ExtrudeGeometry(path, {
        depth: 1,
        curveSegments: 5,
        bevelEnabled: false,
      }).rotateX(-Math.PI / 2);
    const pts = path.getPoints(5),
      pos = [],
      idx = [];
    pts.forEach(({ x, y }, j) => {
      pos.push(x, 0, -y, x, 1, -y);
      if (j) {
        let a = j * 2;
        idx.push(a - 2, a, a - 1, a - 1, a, a + 1);
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }
  const slab = round(16.3, 12.25, 3.2),
    edge = round(16.3, 12.25, 3.2, true);
  function terrace(y, w = 1, z = 1, offset = 0.75, balcony = true) {
    add(stone, 0, y - 0.24, offset, w, 0.24, z, slab);
    add(brass, 0, y - 0.22, offset, w + 0.001, 0.059, z + 0.001, edge);
    add(
      0xffe2b3,
      0,
      y - 0.148,
      offset,
      w + 0.001,
      0.022,
      z + 0.001,
      edge,
      lamp,
    );
    if (y !== 137)
      add(0x907560, 0, y - 0.32, offset, w - 0.016, 0.08, z - 0.018, slab);
    if (!balcony) return;
    add(0xffffff, 0, y, offset, w - 0.015, 1.07, z - 0.017, edge, rail);
    add(0xae906a, 0, y + 1.07, offset, w - 0.015, 0.053, z - 0.017, edge);
    add(0x724d31, 0, y, offset, w - 0.015, 0.061, z - 0.017, edge);
    for (let s of [-1, 1])
      for (let k = -6; k <= 6; k++) {
        add(
          0xae906a,
          k * 2 * w,
          y + 0.545,
          offset + s * 12.25 * (z - 0.017),
          0.027,
          1.09,
          0.04,
        );
        if (Math.abs(k) < 5)
          add(
            0xae906a,
            s * 16.3 * (w - 0.015),
            y + 0.545,
            offset + k * 2 * z,
            0.04,
            1.09,
            0.027,
          );
      }
  }
  const canopy = new T.MeshLambertMaterial({
    map: maps.tree,
    side: T.DoubleSide,
    alphaTest: 0.4,
  });
  function plant(x, y, z, a = 1) {
    shadow(x, y, z, 1.6 * a, 1.6 * a);
    add(0xa1866c, x, y + 0.32 * a, z, 0.85 * a, 0.64 * a, 0.85 * a, pot);
    add(0x594636, x, y + 1.07 * a, z, 0.084 * a, 1.06 * a, 0.084 * a);
    for (let k = 0; k < 3; k++)
      add(
        0xd7cfb6,
        x,
        y + 1.38 * a,
        z,
        1.91 * a,
        2.36 * a,
        1,
        quad,
        canopy,
        k * 1.05,
      );
  }
  function planter(x, y, z, w) {
    shadow(x, y, z, w * 1.41, 1.75);
    add(0xcab99e, x, y + 0.32, z, w, 0.64, 0.82);
    add(0x876d51, x, y + 0.59, z, w + 0.033, 0.078, 0.85);
    for (let j = 0; j < w * 2; j++)
      add(
        0xc0c1a0,
        x + (j + 0.5) / 2 - w / 2,
        y + 0.73 + rand() * 0.16,
        z + rand() * 0.43 - 0.2,
        1.13,
        0.98 + rand() * 0.5,
        1,
        quad,
        canopy,
        j * 0.48,
      );
  }
  function pavilion(y, h, width, depth, cz = 0) {
    for (let face = 0; face < 4; face++) {
      let a = (face * Math.PI) / 2,
        s = Math.sin(a),
        c = Math.cos(a),
        len = face % 2 ? depth : width,
        reach = face % 2 ? width : depth;
      const place = (col, u, v, z, w, ht, d, mat = solid) =>
        add(
          col,
          c * u + s * (reach * 0.5 + z),
          y + v,
          cz - s * u + c * (reach * 0.5 + z),
          w,
          ht,
          d,
          mat === facade ? quad : cube,
          mat,
          a,
        );
      const count = Math.round(len / 2);
      for (let j = 0; j < count; j++) {
        let u = ((j + 0.5) * len) / count - len / 2;
        place(
          new T.Color(
            rand() < 0.32 ? 0.18 + rand() * 0.58 : 0,
            rand() ** 2 * 0.59,
            rand(),
          ),
          u,
          h / 2,
          -0.05,
          len / count,
          h,
          0.1,
          facade,
        );
        place(oak, u - len / count / 2, h / 2, 0.046, 0.085, h, 0.17);
        if (j % 3 === 0)
          place(brass, u - len / count / 2, h / 2, 0.16, 0.091, h, 0.092);
      }
      place(oak, 0, h - 0.33, 0.04, len, 0.065, 0.105);
      place(umber, 0, 0.08, 0.065, len, 0.16, 0.11);
      if (h > 5) place(oak, 0, 3.85, 0.05, len, 0.12, 0.14);
    }
  }
  // Arrival forecourt, double-height lobby and planted podium terrace.
  add(0xc1ad97, 0, 5, 0, 1.39, 0.18, 1.83, slab);
  add(0x94877e, 0, 5.18, 17, 43, 0.02, 6.4);
  pavilion(5.18, 7.5, 37, 26);
  for (let s of [-1, 1]) {
    for (let k = 0; k < 6; k++)
      add(stone, s * 19.1, 8.94, k * 4.8 - 12, 0.81, 7.52, 0.92);
    for (let k = 0; k < 3; k++)
      add(ivory, s * (4.5 + k * 5.6), 8.94, 13.4, 0.68, 7.52, 0.78);
    plant(s * 20.33, 5.18, 11, 2.8);
    planter(s * 13, 5.18, 13.8, 8);
    for (let k = 0; k < 4; k++) plant(s * (6.4 + k * 3.84), 5.18, 21, 1.48);
  }
  add(brass, 0, 10.5, 17, 16, 0.46, 8);
  add(0xffe9c3, 0, 10.24, 17, 15.81, 0.06, 7.88, cube, lamp);
  terrace(13, 1.28, 1.29, 0);
  for (let s of [-1, 1])
    for (let k = -2; k <= 2; k++) plant(s * 18.1, 13, k * 5, 1.46);
  // Upper residences. Double-height windows, recessed sky gardens, varied outdoor rooms.
  for (let n = 3; n <= 44; n++) {
    if ([32, 33, 39, 43].includes(n)) continue;
    const y = 5 + 4 * (n - 1),
      garden = [15, 29, 44].includes(n),
      double = n === 38 || n === 42;
    const depth = 1 + 0.035 * Math.sin(n * 0.49) + (garden ? 0.079 : 0);
    if (n !== 3) terrace(y, garden ? 1.095 : 1, depth);
    pavilion(
      y,
      double ? 7.68 : 3.68,
      garden ? 24 : 30,
      garden ? 15 : 20,
      garden ? -1 : 0,
    );
    for (let s of [-1, 1]) {
      add(
        stone,
        s * 14.76,
        y + (double ? 3.84 : 1.84),
        9.73,
        0.68,
        double ? 7.68 : 3.68,
        0.72,
      );
      add(
        brass,
        s * 14.76,
        y + (double ? 3.84 : 1.84),
        10.108,
        0.53,
        double ? 7.68 : 3.68,
        0.05,
      );
      if (garden) {
        for (let k = 0; k < 3; k++) plant(s * 13.88, y, 6 - k * 5.4, 1.24);
        planter(s * 8.5, y, 12.43, 9);
        plant(s * 3.35, y, 10, 1.3);
      } else {
        if (Math.floor((n + 1) / 3) % 2 === (s + 1) / 2)
          planter(s * 10.91, y, 11.81, 4);
        if (rand() < 0.73) plant(s * 13.65, y, 10.99, 0.72 + rand() * 0.46);
        if (rand() < 0.52) {
          shadow(s * 6, y, 11.16, 4.15, 1.9);
          add(0x9d846c, 6 * s, y + 0.21, 11.16, 0.58, 0.42, 0.58, pot);
          add(ivory, 6 * s, y + 0.47, 11.16, 1.14, 0.1, 1.14, pot);
          for (let b of [-1, 1]) {
            add(
              0x9c8469,
              s * 6 + b * 1.16,
              y + 0.23,
              11.16,
              0.76,
              0.46,
              0.78,
              pot,
            );
            add(
              0xdec9a2,
              s * 6 + b * 1.16,
              y + 0.49,
              11.16,
              0.78,
              0.12,
              0.81,
              pot,
            );
            add(0xaa926f, s * 6 + b * 1.46, y + 0.66, 11.16, 0.15, 0.41, 0.65);
          }
        }
      }
      for (let j = 0; j < 5; j++)
        add(
          0xffdb9d,
          s * (1.5 + j * 2.84),
          y + (double ? 7.65 : 3.65),
          11,
          0.155,
          0.064,
          0.155,
          down,
          lamp,
        );
    }
  }
  // Paired limestone fins framing the side elevations.
  for (let s of [-1, 1]) {
    add(stone, s * 15.64, 99, -6, 1, 172, 4);
    for (let i = 0; i <= 6; i++)
      add(
        i % 3 === 0 ? ivory : brass,
        s * 16.32,
        99,
        -7.92 + i * 0.64,
        0.51,
        172,
        0.24,
      );
    add(0xffdb96, s * 16.59, 99, -4.08, 0.043, 172, 0.086, cube, lamp);
    for (let k = 0; k <= 5; k++)
      add(brass, s * 15.43, 70.88, 1 + k * 0.49, 0.8, 115.76, 0.12);
    for (let k = 0; k <= 5; k++)
      add(brass, s * 15.43, 159, 1 + k * 0.49, 0.8, 44, 0.12);
  }
  // Roof pool, changing pavilion, asymmetric fan of bronze sun blades.
  terrace(181, 1, 1, 0.75);
  add(0xddd2bd, 0, 181.31, 6.4, 24, 0.62, 7.5);
  add(0x47999c, 0, 181.623, 6.4, 23.44, 0.055, 7);
  add(0x726354, 0, 183.1, -5, 19, 4.2, 8);
  for (let s of [-1, 1])
    for (let k = 0; k < 4; k++) plant(s * 13, 181, 3 - k * 3.3, 1.18);
  for (let j = -18; j <= 18; j++) {
    const x = j * 0.78,
      h = 6 + 6.4 * Math.cos((j + 7) * 0.082),
      z = -2 + 0.016 * x * x;
    add(brass, x, 181 + h * 0.5, z, 0.21, h, 1.62);
    add(stone, x, 181 + h * 0.5, z + 0.89, 0.21, h, 0.19);
    add(0xffefb3, x, 181 + h - 0.22, z + 0.99, 0.14, 0.39, 0.06, cube, lamp);
    add(umber, x, 181 + h, -5 + x * x * 0.017, 0.25, 0.23, 7.9);
    add(brass, x, 181 + h * 0.5, -8.9 + x * x * 0.017, 0.25, h, 0.36);
  }
  for (let { geom, material, items } of batches.values()) {
    const mesh = new T.InstancedMesh(geom, material, items.length);
    items.forEach(([matrix, col], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, col);
    });
    mesh.receiveShadow = material === solid;
    mesh.castShadow = material === solid;
    group.add(mesh);
  }
  return (value) => {
    night.value = value;
    lamp.emissiveIntensity = 0.56 + 2 * value;
  };
}
