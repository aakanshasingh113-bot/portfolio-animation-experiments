// The studio is the photograph this piece has always lived in, used exactly as supplied.
// The pot is real, editable 3D geometry standing on the photographed throwing bat:
// a perspective camera is matched to each photograph (measured from the ellipse of the
// bat), and the photo is drawn inside the same WebGL frame, so cropping and zooming move
// photo and pot together, pixel-locked. The kiln is a separate small room for the firing.
const WHEEL_TOP = 0;          // the bat's surface is the world origin
const BAT_R = .15;            // a 30 cm throwing bat sets the scale of everything
const KILN = new THREE.Vector3(0, 0, 0);
const KILN_SHELF_Y = .4;

// Measured on the supplied images (pixels): centre of the bat's top, its half-width,
// and the minor/major ratio of its ellipse (sin of the viewing elevation).
// ax/ay/zoom are the original framing: where the wheel sits on screen when you sit down.
const PHOTOS = {
  wide: { key: 'wide', w: 1672, h: 941, cx: 849, cy: 446, pr: 81.75, ratio: .138, vfov: 34, ay: .56, zoom: 3.35, arrive: [.5, .56] },
  portrait: { key: 'portrait', w: 941, h: 1672, cx: 474.7, cy: 817, pr: 62.4, ratio: .146, vfov: 58, ay: .53, zoom: 3.45, arrive: [.5, .56] },
};

function grimeTexture(seed, base, stains) {
  const c = canvas(256), x = c.getContext('2d'), d = x.createImageData(256, 256), b = hexRGB(base), s = hexRGB(stains);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const n = fbm(i / 256, j / 256, 3, seed, 5), t = smooth(.05, .45, n + (j / 256) * .25 - .1), k = (j * 256 + i) * 4, f = 1 + (hash2(i, j, seed) - .5) * .05;
    for (let q = 0; q < 3; q++) d.data[k + q] = mix(b[q], s[q], t * .8) * f;
    d.data[k + 3] = 255;
  }
  x.putImageData(d, 0, 0); return canvasTex(c, true, true);
}
function radialShadowTex() {
  const c = canvas(128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return canvasTex(c, false);
}
const BLOB = radialShadowTex();
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
function blob(w, d, op = .45) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: BLOB, transparent: true, opacity: op, depthWrite: false, color: 0x000000 }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
}
function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function roundedBox(w, h, d, r, mat) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w, d, r), { depth: h - r * 2, bevelEnabled: true, bevelSize: r * .9, bevelThickness: r, bevelSegments: 3, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, r, 0);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
function lathe(points, mat, seg = 64) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), seg), mat);
  m.castShadow = m.receiveShadow = true; return m;
}
function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}


function photoCamera(P) {
  const f = (P.h / 2) / Math.tan(P.vfov * Math.PI / 360), D = f * BAT_R / P.pr, e = Math.asin(P.ratio);
  return { pos: new THREE.Vector3(0, Math.sin(e) * D, Math.cos(e) * D), target: new THREE.Vector3(0, 0, 0), fov: P.vfov, D };
}
function loadPhoto(src) {
  const t = new THREE.Texture(), soft = new THREE.Texture();
  for (const x of [t, soft]) { x.colorSpace = THREE.SRGBColorSpace; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; }
  t.anisotropy = 4; t.soft = soft;
  const im = new Image(); im.decoding = 'async';
  // A lens-blurred copy for depth of field, made once from the photo in memory;
  // the supplied file itself is shown untouched wherever the eye is in focus.
  const ready = new Promise((res) => { im.onload = () => {
    t.image = im; t.needsUpdate = true;
    const w = im.naturalWidth >> 1, h = im.naturalHeight >> 1, c = canvas(w, h), x = c.getContext('2d');
    x.filter = 'blur(3px)'; x.drawImage(im, -8, -8, w + 16, h + 16); soft.image = c; soft.needsUpdate = true; res(t);
  }; im.onerror = () => res(t); });
  im.src = src; t.ready = ready; return t;
}

function buildStudio(renderer, quality) {
  const scene = new THREE.Scene();
  const S = { scene, tod: 'golden', L: { exposure: 1 } };
  const timeU = { value: 0 };
  S.timeU = timeU;
  S.photos = { wide: loadPhoto(STUDIO_WIDE), portrait: loadPhoto(STUDIO_PORTRAIT) };

  // The photograph, drawn first, exactly as supplied (no tone mapping), with an optional
  // lens blur away from the wheel when you lean in, like a camera focused on the clay.
  const bgU = {
    uMap: { value: S.photos.wide }, uSoft: { value: S.photos.wide.soft }, uCrop: { value: new THREE.Vector4(0, 0, 1672, 941) }, uSize: { value: new THREE.Vector2(1672, 941) },
    uFocus: { value: new THREE.Vector2(.5, .5) }, uBlur: { value: 0 }, uAspect: { value: 1 }, uTime: timeU, uDim: { value: 1 },
  };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: bgU, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.99999,1.);}',
    fragmentShader: `uniform sampler2D uMap;uniform sampler2D uSoft;uniform vec4 uCrop;uniform vec2 uSize;uniform vec2 uFocus;uniform float uBlur;uniform float uAspect;uniform float uDim;varying vec2 vUv;
      void main(){
        vec2 px=uCrop.xy+vec2(vUv.x,1.-vUv.y)*uCrop.zw, q=vec2(px.x/uSize.x,1.-px.y/uSize.y);
        vec2 d=(vUv-uFocus)*vec2(uAspect,1.);float r=length(d*vec2(.72,1.25));
        float b=uBlur*smoothstep(.2,.8,r);
        vec3 c=texture2D(uMap,q).rgb;
        if(b>.02){vec3 s=textureLod(uSoft,q,max(0.,b-1.6)).rgb;c=mix(c,s,clamp(b*.45,0.,.8));}
        gl_FragColor=vec4(c*uDim,1.);
        #include <colorspace_fragment>
      }`,
  }));
  bg.frustumCulled = false; bg.renderOrder = -1000; scene.add(bg);
  S.bg = bg; S.bgU = bgU;

  // Light matched to the photograph: low golden sun from the tall window on the left,
  // warm bounce from the plaster and the stone floor.
  const hemi = new THREE.HemisphereLight(0xf1e6d8, 0x6a5242, .9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe4c6, 2.9);
  const dir = new THREE.Vector3(1, -1.25, .22).normalize();
  sun.castShadow = true; sun.shadow.mapSize.set(quality.shadow, quality.shadow); sun.shadow.bias = -.0003; sun.shadow.normalBias = .01; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xf0d6bb, .55); fill.position.set(.6, .5, 1.2); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffe2bf, .7); rim.position.set(-.4, .5, -1); scene.add(rim);

  // The photographed bat receives the pot's real shadow and contact darkness.
  const head = new THREE.Group(); scene.add(head); head.position.y = WHEEL_TOP;
  const catcher = new THREE.Mesh(new THREE.CircleGeometry(BAT_R - .002, 72), new THREE.ShadowMaterial({ color: 0x3b2516, opacity: .42, depthWrite: false }));
  catcher.rotation.x = -Math.PI / 2; catcher.position.y = .0004; catcher.receiveShadow = true; catcher.renderOrder = 1; head.add(catcher);
  const potAO = blob(.3, .3, .55); potAO.position.y = .0008; potAO.renderOrder = 2; head.add(potAO);
  // Slurry ring that collects around the foot while you throw (painted as you work).
  const slurryC = canvas(256), slurryTex = canvasTex(slurryC);
  const slurry = new THREE.Mesh(new THREE.CircleGeometry(BAT_R - .004, 72), new THREE.MeshStandardMaterial({ map: slurryTex, transparent: true, roughness: .35, depthWrite: false }));
  slurry.rotation.x = -Math.PI / 2; slurry.position.y = .0006; slurry.renderOrder = 1; head.add(slurry);
  // An invisible stand-in for the photographed wheel, so taps on it can be detected.
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .3, 24), new THREE.MeshBasicMaterial({ visible: false })); wheel.position.y = -.15; scene.add(wheel);
  Object.assign(S, { sun, sunDir: dir, hemi, head, wheel, potAO, displayAO: potAO, slurry, slurryC, slurryTex, catcher, shelves: new THREE.Group(), dust: new THREE.Group() });
  S.setSunFrame = (center, half) => {
    sun.target.position.copy(center); sun.position.copy(center).addScaledVector(dir, -3);
    const c = sun.shadow.camera; c.left = c.bottom = -half; c.right = c.top = half; c.near = .1; c.far = 8; c.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  };
  S.setSunFrame(new THREE.Vector3(0, .15, 0), .45);
  S.setPhoto = (P) => { bgU.uMap.value = S.photos[P.key]; bgU.uSoft.value = S.photos[P.key].soft; bgU.uSize.value.set(P.w, P.h); };

  // ---------- the kiln room: a separate, quiet space for the firing
  const K = { scene: new THREE.Scene() };
  {
    const scene = K.scene;
    scene.background = new THREE.Color(0x1f1812); scene.fog = new THREE.Fog(0x1f1812, 2.5, 6);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x6d5a49, map: grimeTexture(31, '#776452', '#4a3a2d'), roughness: .9 });
    floorMat.map.repeat.set(3, 3);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const wallM = new THREE.MeshStandardMaterial({ color: 0xc9ad8b, map: grimeTexture(33, '#c9ae8d', '#8a6e52'), roughness: .95 });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), wallM); back.position.set(0, 2, -.75); back.receiveShadow = true; scene.add(back);
    K.hemi = new THREE.HemisphereLight(0xf2d6b4, 0x3a2b20, .55); scene.add(K.hemi);
    const key = new THREE.DirectionalLight(0xffd6a6, 1.6); key.position.set(-2.2, 2.4, 1.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    const kc = key.shadow.camera; kc.left = kc.bottom = -1.2; kc.right = kc.top = 1.2; kc.near = .5; kc.far = 8; key.shadow.bias = -.0005; scene.add(key);
  const kiln = new THREE.Group(); kiln.position.copy(KILN); scene.add(kiln);
    const steel = new THREE.MeshStandardMaterial({ color: 0x8e8a82, map: grimeTexture(21, '#93908a', '#5d544b'), roughness: .48, metalness: .55 });
    const KW = .78, KH = .98, KD = .78;
    kiln.add(box(KW, .14, KD, steel, 0, .07, 0));
    kiln.add(box(.06, KH - .14, KD, steel, -KW / 2 + .03, .07 + (KH - .14) / 2 + .07, 0));
    kiln.add(box(.06, KH - .14, KD, steel, KW / 2 - .03, .07 + (KH - .14) / 2 + .07, 0));
    kiln.add(box(KW, .1, KD, steel, 0, KH, 0));
    kiln.add(box(KW, KH - .14, .06, steel, 0, (KH + .14) / 2, -KD / 2 + .03));
    // Firebrick interior that glows when hot
    const brickC = canvas(256), bx = brickC.getContext('2d'); bx.fillStyle = '#d9c6a6'; bx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { bx.fillStyle = `hsl(36,${30 + Math.random() * 12}%,${74 + Math.random() * 8}%)`; bx.fillRect(c * 64 + (r % 2) * 32 + 1, r * 32 + 1, 62, 30); }
    const brickMat = new THREE.MeshStandardMaterial({ map: canvasTex(brickC), roughness: 1, emissive: new THREE.Color(0), side: THREE.BackSide });
    const cavity = new THREE.Mesh(new THREE.BoxGeometry(KW - .14, KH - .28, KD - .12), brickMat); cavity.position.set(0, (KH + .12) / 2 + .01, .02); cavity.receiveShadow = true; kiln.add(cavity);
    const kshelf = box(KW - .18, .02, KD - .2, new THREE.MeshStandardMaterial({ color: 0xb9a88f, roughness: 1, emissive: new THREE.Color(0) }), 0, KILN_SHELF_Y - .01, 0); kiln.add(kshelf);
    for (const [x, z] of [[-.25, -.2], [.25, -.2], [-.25, .2], [.25, .2]]) kiln.add(box(.03, KILN_SHELF_Y - .16, .03, brickMat, x, .14 + (KILN_SHELF_Y - .16) / 2, z));
    const doorPivot = new THREE.Group(); doorPivot.position.set(KW / 2, 0, KD / 2); kiln.add(doorPivot);
    const door = box(KW, KH - .14, .09, steel, -KW / 2, (KH + .14) / 2, .045); doorPivot.add(door);
    door.add(box(KW - .1, KH - .3, .02, brickMat.clone(), 0, 0, -.05));
    const latch = box(.04, .16, .05, new THREE.MeshStandardMaterial({ color: 0x2c2a27, metalness: .7, roughness: .35 }), -KW / 2 + .06, 0, .07); door.add(latch);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const spy = new THREE.Mesh(new THREE.CircleGeometry(.018, 20), glowMat); spy.position.set(0, .12, .046); door.add(spy);
    const seam = new THREE.Mesh(new THREE.PlaneGeometry(KW - .04, KH - .1), glowMat); seam.position.set(0, (KH + .14) / 2, KD / 2 - .002); kiln.add(seam);
    const ctrl = roundedBox(.2, .26, .09, .02, new THREE.MeshStandardMaterial({ color: 0x2f2d2a, roughness: .5 })); ctrl.position.set(-KW / 2 - .1, .62, .1); kiln.add(ctrl);
    const led = new THREE.Mesh(new THREE.PlaneGeometry(.12, .045), new THREE.MeshBasicMaterial({ color: 0x3d1d10 })); led.position.set(-KW / 2 - .1, .8, .146); kiln.add(led);
    kiln.add(at(blob(1.2, 1.2, .55), 0, .002, 0));
    const kilnLight = new THREE.PointLight(0xff7a2e, 0, 3, 1.8); kilnLight.position.set(KILN.x, .7, KILN.z + .75); scene.add(kilnLight);
    // daylight falling into the open kiln, so the reveal isn't a dark hole
    const peek = new THREE.PointLight(0xfff1dc, 0, 1.6, 1.5); peek.position.set(KILN.x - .1, KILN_SHELF_Y + .35, KILN.z + .55); scene.add(peek);


    Object.assign(K, { kiln, door: doorPivot, brickMat, kshelf, glowMat, ledMat: led.material, kilnLight, peek, seam });
  }
  S.K = K; S.kilnScene = K.scene; S.door = K.door; S.kilnLight = K.kilnLight;
  // Kiln heat 0..1 tints the bricks, seam and spy hole like incandescence.
  const hot = new THREE.Color();
  S.setHeat = (h, doorOpen) => {
    hot.setRGB(1, .28 + h * .45, .06 + h * h * .3).multiplyScalar(h * h * 4);
    K.glowMat.color.copy(hot).multiplyScalar(1.2); K.seam.visible = !doorOpen && h > .01;
    K.brickMat.emissive.copy(hot).multiplyScalar(.5); K.kshelf.material.emissive.copy(hot).multiplyScalar(.35);
    K.kilnLight.intensity = h * h * (doorOpen ? 3 : .9);
    K.peek.intensity = mix(K.peek.intensity, doorOpen ? 1.4 : 0, .05);
    K.ledMat.color.setRGB(.24 + h * .9, .1 + h * .25, .06);
  };
  return S;
}

// Reflections come from the studio photograph itself, so glaze mirrors its window and walls.
function captureEnvironment(renderer, S) {
  const pm = new THREE.PMREMGenerator(renderer), t = S.photos.wide;
  const src = t.clone(); src.mapping = THREE.EquirectangularReflectionMapping; src.needsUpdate = true;
  const env = pm.fromEquirectangular(src).texture; pm.dispose();
  return env;
}
function kilnEnvironment(renderer, S) {
  const pm = new THREE.PMREMGenerator(renderer), cube = new THREE.CubeCamera(.05, 10, new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType }));
  cube.position.set(0, .6, .9); S.K.scene.add(cube); cube.update(renderer, S.K.scene);
  const env = pm.fromCubemap(cube.renderTarget.texture).texture; S.K.scene.remove(cube); cube.renderTarget.dispose(); pm.dispose(); return env;
}
