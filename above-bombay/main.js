import { mirrors } from './mirror.js';
let mirrorView;
import { lens } from './lens.js';
import { plates } from './plates.js';
const SWATCH = typeof BOMBAY_SWATCHES === 'undefined' ? {} : BOMBAY_SWATCHES;
let photo,
  captureRT = null,
  shots = [],
  cover = 0,
  // After the visitor changes an object (drawer, curtain, door), the view stays
  // on the live scene, which shows it, until they move on.
  hold = 0,
  heldAt = null;
const touch = () => (heldAt = [x, z]);
let finish;
import { loadMaps, maps } from './assets.js';
import { walking } from './movement.js';
let walker;
import { route } from './route.js';
import * as T from 'three';
import { city } from './city.js';
import { tower } from './tower.js';
import { sea } from './sea.js';
import { home, rooms, points, blocks, walls, palettes } from './home.js';
import { Transport, ease, path, curve, opening, clamp } from './path.mjs';
import { plan } from './plan.js';
const $ = (x) => document.querySelector(x),
  canvas = $('canvas'),
  panel = $('#panel'),
  C = (c) => new T.Color(c),
  pi = Math.PI;
const inventory = [
  [18, '3 BHK', '2,850', 'City & partial sea'],
  [24, '4 BHK', '4,200', 'Arabian Sea'],
  [32, '5 BHK', '6,500', 'Panoramic coast'],
  [38, 'Duplex', '8,900', 'Coastal panorama'],
  [42, 'Penthouse', '12,500', 'City & sea'],
];
const icons = {
  menu: 'M3 8H21M3 16H21',
  sound: 'M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4',
  mute: 'M3 11v2m4-5v8m5-12v16m5-11 6 6m0-6-6 6',
  arrow: 'M1 12H23M16 5l7 7-7 7',
  close: 'M5 5l14 14M5 19L19 5',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4v16l14-8z',
  rooms: 'M4 21V3H17V21M1 21H23M13 12v1',
  plan: 'M3 3h18v18H3zM10 3v8H3m7 5v5m5-10h6',
  doll: 'M12 2l10 6v9l-10 5-10-5V8zM2 8l10 5 10-5M12 13v9',
  style: 'M4 15L15 4l5 5L9 20H4zM12 7l5 5',
  time: 'M12 7a5 5 0 1 0 .01 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  camera: 'M2 7h5l2-3h6l2 3h5v13H2zM12 9a4 4 0 1 0 .01 0',
  exit: 'M14 3H4v18h10M10 12h13m-5-5 5 5-5 5',
  turn: 'M4 9C9 3 22 6 22 12S9 20 4 15M3 4v6h6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
};
const icon = (n) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  icons[n] +
  '"/></svg>';
const btn = (a, l, c = '', t = l) =>
    '<button data-act="' +
    a +
    '" class="' +
    c +
    '" title="' +
    t +
    '" aria-label="' +
    t +
    '">' +
    l +
    '</button>',
  ring = (a, i, t, c = '') => btn(a, icon(i), 'ring ' + c, t),
  row = (a, l, b = '→') => btn(a, l + '<span>' + b + '</span>', 'row', l);
const monogram =
  '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M4 41L23 4l19 37M11 41L26.5 11M18 41l12-23M1 34Q19 26 47 34M1 38Q19 30 47 38"/></svg>';

const flight = new Transport();
let desiredOrbit = 0,
  desiredZoom = 1,
  desiredSpin = 0.24,
  desiredTilt = 0.94,
  desiredScale = 1;
let weatherMix = 0,
  lampMix = 1,
  solarTime = 16.5,
  doorAmount = 0,
  curtainAmount = 0;
let guide = null,
  forward = 0,
  strafe = 0,
  angular = 0,
  focusGlow = 0;
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const deltaAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let retreat = null,
  renderer,
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(44, 1, 0.045, 5400),
  outside = new T.Group(),
  g = new T.Group(),
  roof = new T.Group(),
  skyline,
  building,
  water,
  flat,
  outline;
const ambient = new T.HemisphereLight(0xfff8ed, 0xbcae9c, 1.8),
  sun = new T.DirectionalLight(),
  citySun = new T.DirectionalLight(),
  lamp = new T.PointLight(0xffc38a, 28, 17, 1.6),
  ray = new T.Raycaster();
let p = 0,
  target = 0,
  paused = false,
  elapsed = 0,
  mode = '',
  floor = 32,
  orbit = 0,
  zoom = 1,
  yaw = 0,
  pitch = -0.014,
  x = 0,
  z = 8.88,
  doll = false,
  spin = 0.24,
  tilt = 0.94,
  scale = 1,
  hour = 16.5,
  rain = false,
  style = 'Milano',
  lights = true,
  drapes = false,
  sliding = true,
  quiet = matchMedia('(prefers-reduced-motion: reduce)').matches,
  audio,
  volume,
  sound = false,
  quality = matchMedia('(pointer:coarse)').matches ? 0.76 : 1,
  focused = '',
  last = 0,
  manual = false,
  keys = {},
  tour = 0,
  drag,
  timeout,
  turn = 0,
  first = true,
  fail = false,
  dims = true,
  furn = true;
try {
  style = localStorage.abFinish in palettes ? localStorage.abFinish : 'Milano';
} catch {}
function resize() {
  cam.aspect = innerWidth / innerHeight;
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.65,
      Math.sqrt(2200000 / (innerWidth * innerHeight)),
    ) * quality,
  );
  renderer.setSize(innerWidth, innerHeight, false);
  cam.updateProjectionMatrix();
}
function init() {
  T.ShaderChunk.lights_fragment_begin =
    T.ShaderChunk.lights_fragment_begin.replace(
      'directLight.visible && receiveShadow ) ? getShadow( directional',
      'directLight.visible && receiveShadow && dot(directLight.color,vec3(1.)) > 0.00001 ) ? getShadow( directional',
    );
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  const debug = renderer.getContext().getExtension('WEBGL_debug_renderer_info');
  const soft =
    debug &&
    /swiftshader|llvmpipe/i.test(
      renderer.getContext().getParameter(debug.UNMASKED_RENDERER_WEBGL),
    );
  if (soft && !window.__benchmark) {
    quality = 0.64;
  }
  finish = lens(renderer);
  const env = maps.sky.clone();
  env.mapping = T.EquirectangularReflectionMapping;
  env.needsUpdate = true;
  scene.environment = env;
  scene.environmentIntensity = 0.39;
  resize();
  window.addEventListener('resize', () => {
    resize();
    if (!fail) render(0);
  });
  scene.add(
    outside,
    g,
    roof,
    ambient,
    sun,
    sun.target,
    citySun,
    citySun.target,
    lamp,
  );
  citySun.castShadow = true;
  Object.assign(citySun.shadow.camera, {
    left: -480,
    right: 480,
    top: 480,
    bottom: -480,
    near: 1,
    far: 1800,
  });
  citySun.shadow.camera.updateProjectionMatrix();
  citySun.shadow.mapSize.set(1536, 1536);
  citySun.shadow.normalBias = 0.24;
  citySun.shadow.bias = -0.00022;
  citySun.target.position.set(-72, 36, 3);
  g.position.y = roof.position.y = 129;
  lamp.position.set(0, 133, 6);
  scene.fog = new T.FogExp2(0xffe5c8, 0.00085);
  skyline = city(T, outside);
  outside.renderOrder = 3;
  outside.getObjectByName('Back Bay').renderOrder = 5;
  building = tower(T, outside);
  water = sea(T, outside);
  flat = home(g, roof);
  flat.apply(style);
  for (const o of g.userData.actions) {
    const run = o.run;
    o.run = () => (touch(), run());
  }
  const actions = [
    ...g.userData.actions,
    ...flat.doors.map((o) => ({
      mesh: o.panel,
      label: 'Room door',
      run: () => (touch(), door(o)),
    })),
    ...flat.sliders.map((o) => ({
      mesh: o.group,
      label: 'Terrace doors',
      run: () => action('slide'),
    })),
    ...flat.curtains.map((o) => ({
      mesh: o,
      label: 'Curtains',
      run: () => action('curtain'),
    })),
  ];
  walker = walking(g, flat, clear, () => ({ x, z, actions, quiet }), toast);
  mirrorView = mirrors(g, rooms, renderer);
  photo = plates(renderer, capturePlate);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    top: 16,
    bottom: -16,
    near: 1,
    far: 95,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00022;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  sun.target.position.set(0, 129, 3);
  outline = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({
      color: 0xffe3a5,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  outline.add(
    new T.LineSegments(
      new T.EdgesGeometry(outline.geometry),
      new T.LineBasicMaterial({ color: 0xffefcd }),
    ),
  );
  scene.add(outline);
  // Reference captures for the photographic plates, in the photographed palette.
  renderer.shadowMap.needsUpdate = true;
  render(0);
  if (style !== 'Milano') flat.apply('Milano');
  photo.captureAll();
  if (style !== 'Milano') flat.apply(style);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    fallback();
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  updateUI();
}
const sunset = C('#ff994b'),
  wetTint = C('#cfdaed'),
  nightTint = C('#758fbd'),
  tagPoint = new T.Vector3();
const sunDirection = new T.Vector3(),
  warm = C('#ffba83'),
  cloudy = C('#adb6bc'),
  darkSky = C('#263952'),
  modelBg = C('#dad4c8');
function weather(dt) {
  const hour = solarTime;

  const night = curve((hour - 18.52) / 1.35),
    gold = curve((hour - 16.6) / 1.9) * (1 - night),
    wet = weatherMix;
  let horizon = scene.fog.color
    .set('#e5e0d8')
    .lerp(warm, gold)
    .lerp(cloudy, wet)
    .lerp(darkSky, night);
  scene.fog.density = doll ? 0 : 0.00063 + 0.00115 * wet;
  scene.environmentIntensity = 0.31 * (1 - night * 0.95);
  scene.background = doll ? modelBg : horizon;
  let dir = sunDirection
    .set(
      -0.35 * Math.cos((hour - 16.5) * 0.37),
      Math.max(0.035, Math.sin((19 - hour) * 0.203)),
      Math.sin((hour - 12) * 0.21),
    )
    .normalize();
  // Both projections are populated on the first frame and remain resident.
  sun.position.copy(dir).multiplyScalar(44).add(sun.target.position);
  citySun.position.copy(dir).multiplyScalar(920).add(citySun.target.position);
  sun.intensity =
    (2.62 + Math.max(0, 16 - hour) * 0.035) *
    (1 - 0.5 * gold) *
    (1 - night) *
    (1 - 0.88 * wet);
  const nearWeight = doll ? 1 : ease((p - 3.55) / 1.95);
  citySun.intensity = sun.intensity * (1 - nearWeight);
  sun.intensity *= nearWeight;
  sun.color.set('#fff2db').lerp(sunset, gold);
  citySun.color.copy(sun.color);
  ambient.color.set('#fffbef').lerp(wetTint, wet).lerp(nightTint, night);
  ambient.intensity = 1.04 - 0.51 * night - 0.22 * wet;
  lamp.intensity = lampMix * (10 + night * 65);
  flat.m.light.emissiveIntensity = 1.45 * lampMix;
  if (volume)
    volume.gain.value =
      sound && !paused
        ? (0.055 + 0.065 * wet) * (1 - 0.45 * curve((p - 8) / 2))
        : 0;
  if (outside.visible) {
    skyline(quiet ? 0 : elapsed, night);
    building(night);
    water(quiet ? 0 : elapsed, cam, night, wet, dir, horizon, gold);
  }
}
function clear(a, b, openingDoors = false) {
  if (
    Math.abs(a) > 14.72 ||
    b < -9.76 ||
    b > 12.74 ||
    (b > 10 &&
      !(
        (a > -13.8 && a < -7.2) ||
        (a > -5.8 && a < 8.8) ||
        (a > 10.2 && a < 14.8)
      ))
  )
    return false;
  if (
    Math.abs(b - 9.91) < 0.27 &&
    flat.sliders.some((s) => Math.abs(a - s.group.position.x) < 1.04)
  )
    return false;
  return (
    !blocks.some(
      ([u, v, w, d]) =>
        Math.abs(a - u) < w / 2 + 0.19 && Math.abs(b - v) < d / 2 + 0.19,
    ) &&
    !flat.doors.some(
      (o) =>
        Math.abs(a - (openingDoors ? o.x + o.dir * 1.32 : o.panel.position.x)) <
          0.84 && Math.abs(b - o.panel.position.z) < 0.24,
    )
  );
}
function walk(dt) {
  const k = quiet ? 1 : 1 - Math.exp(-19 * dt);
  yaw += lookX * k;
  pitch = clamp(pitch + lookY * k, -1.15, 1.13);
  lookX *= 1 - k;
  lookY *= 1 - k;
  if (guide) {
    if (guide.wait > 0) {
      guide.wait -= dt;
      if (guide.wait <= 0 && !walker.move(...guide.loc)) guide = null;
      return;
    }
    const [a, b] = walker.ahead(x, z),
      dist = Math.hypot(guide.loc[0] - x, guide.loc[1] - z);
    const bearing =
      dist < 1.3 || !walker.active() ? guide.loc[2] : Math.atan2(x - a, z - b);
    const delta = Math.atan2(Math.sin(bearing - yaw), Math.cos(bearing - yaw));
    yaw += clamp(delta * damp(4, dt), -1.56 * dt, 1.56 * dt);
    pitch += (guide.pitch - pitch) * damp(4, dt);
    if (
      !walker.active() &&
      Math.abs(delta) < 0.002 &&
      Math.abs(pitch - guide.pitch) < 0.002
    ) {
      guide = null;
      if (tour) tour = elapsed + 3.5;
    }
  }
  if (walker.active()) {
    let step = walker.step(dt, x, z);
    if (step) [x, z] = step;
  }
  if (retreat) {
    if (retreat.wait > 0) {
      retreat.wait -= dt;
      if (retreat.wait <= 0) {
        if (walker.move(0, 8.88))
          guide = { loc: [0, 8.88, 0], pitch: -0.014, wait: 0 };
        else {
          retreat = null;
          updateUI(true);
        }
      }
    } else if (!guide && !walker.active()) {
      const n = retreat.goal;
      retreat = null;
      if (Math.hypot(x, z - 8.88) < 0.01) go(n, false, true);
      else updateUI(true);
    }
    return;
  }
  let f = (keys.w || keys.ArrowUp ? 1 : 0) - (keys.s || keys.ArrowDown ? 1 : 0),
    r = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
  const length = Math.max(1, Math.hypot(f, r)),
    soften = quiet ? 1 : damp(13, dt);
  forward += (f / length - forward) * soften;
  strafe += (r / length - strafe) * soften;
  angular +=
    ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0) - angular) * soften;
  yaw += angular * dt * 1.7;
  f = forward;
  r = strafe;
  if (turn) {
    let d = Math.min(
      turn,
      dt * Math.min(3.4, Math.sqrt(14 * Math.min(turn, pi - turn + 0.004))),
    );
    turn -= d;
    yaw += d;
  }
  let a = x + dt * 1.28 * (Math.cos(yaw) * r - Math.sin(yaw) * f),
    b = z - dt * 1.28 * (Math.cos(yaw) * f + Math.sin(yaw) * r);
  if (clear(a, z)) x = a;
  if (clear(x, b)) z = b;
}
function render(dt) {
  // Keep the active photographs' light in step with the scene (on change only).
  if (photo && !captureRT && shots.length && cover > 0)
    photo.relightPlates(shots, lightKey(), relightAmount(), capturePlate);
  let inside = p === 10;
  roof.visible = outside.visible = !doll;
  if (doll) {
    let r = scale * Math.max(34, 39 / cam.aspect);
    cam.position.set(
      r * Math.sin(spin) * Math.cos(tilt),
      129 + r * Math.sin(tilt),
      1 + r * Math.cos(spin) * Math.cos(tilt),
    );
    cam.lookAt(0, 129, 1);
    cam.fov = 48;
  } else if (inside) {
    walk(dt);
    cam.position.set(x, 130.62, z);
    cam.rotation.set(pitch, yaw, 0, 'YXZ');
    cam.fov = 67 + 12 * clamp((1.2 - cam.aspect) / 0.65);
  } else {
    let [a, b, c, u, v, f] = path(p, railAspect(), orbit, zoom);
    cam.position.set(a, b, c);
    cam.rotation.set(v, u, 0, 'YXZ');
    cam.fov = f;
  }
  // The central lounge occludes the bay when the lens is inside the railing.
  outside.visible =
    !doll &&
    !(
      cam.position.z < 12.3 &&
      cam.position.z > 5 &&
      Math.abs(cam.position.x) < 0.65 &&
      Math.cos(cam.rotation.y) > 0.995 &&
      Math.abs(cam.rotation.x) < 0.1 &&
      cam.aspect < 2.1 &&
      !renderer.shadowMap.needsUpdate
    );
  cam.near = 0.045 + 0.405 * (1 - curve((p - 3) / 3));
  // Reference renders for image generation (tools/refs.mjs) fix the lens.
  if (window.__fov) cam.fov = window.__fov;
  cam.updateMatrixWorld();
  const res =
    photo && !captureRT && !window.__noplates
      ? photo.update(cam, dt, {
          tall: cam.aspect < 0.9,
          doll,
          inside,
          palette: style,
          quiet,
          instant: quiet || window.__benchmark || dt === 0,
          warm: true,
        })
      : null;
  shots = res ? res.plates : [];
  cover = res ? res.cover * (1 - hold) : 0;
  // Near a plate, frame the lens so the photograph fills the screen (cover fit).
  const lead = shots[0];
  if (lead && cam.aspect > lead.aspect) {
    // Fill the screen with the photograph, but never crop away more than a
    // fifth of its height (tablets showing the portrait set): beyond that the
    // photograph continues as a soft mirrored margin.
    const fill = Math.min(cam.aspect, lead.aspect / 0.8);
    const t = Math.tan((cam.fov * pi) / 360) * (lead.aspect / fill);
    cam.fov += ((Math.atan(t) * 360) / pi - cam.fov) * cover;
  }
  cam.updateProjectionMatrix();
  // Some photographs frame the scene slightly differently from the model (the
  // image maker stretched them). Their plate lens carries that correction; near
  // the plate the live lens takes it on too, so the photograph fills the screen.
  const fitter = captureRT ? capturing : lead;
  if (fitter && fitter.fit) {
    const w = captureRT ? 1 : cover,
      [sx, tx, sy, ty] = fitter.fit,
      e = cam.projectionMatrix.elements,
      kx = 1 + (sx - 1) * w,
      ky = 1 + (sy - 1) * w;
    e[0] *= kx;
    e[8] = e[8] * kx - tx * w;
    e[5] *= ky;
    e[9] = e[9] * ky - ty * w;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  cam.updateMatrixWorld();
  if (!inside) doorAmount = opening(p, railAspect(), orbit, zoom);
  else doorAmount += clamp((sliding ? 1 : 0) - doorAmount, -dt / 1.8, dt / 1.8);
  if (quiet) doorAmount = inside && sliding ? 1 : inside ? 0 : doorAmount;
  let op = inside ? ease(doorAmount) : doorAmount;
  for (let s of flat.sliders)
    s.group.position.x = s.x + s.sign * (0.85 + op * 1.73);
  let gather = drapes && inside ? 1 : 0;
  curtainAmount += clamp(gather - curtainAmount, -dt / 2.65, dt / 2.65);
  if (quiet) curtainAmount = gather;
  for (let dr of flat.curtains) dr.scale.x = 0.16 + 0.84 * ease(curtainAmount);
  for (let o of flat.doors) {
    o.t += clamp((o.open ? 1 : 0) - o.t, -dt / 0.72, dt / 0.72);
    if (quiet) o.t = Number(o.open);
    o.panel.position.x = o.x + ease(o.t) * 1.32 * o.dir;
  }
  flat.tone(dt);
  g.userData.suiteTick?.(dt);
  outline.visible = p === 3 && target === 3;
  focusGlow = outline.visible
    ? quiet
      ? 1
      : Math.min(1, focusGlow + dt * 5)
    : 0;
  outline.material.opacity = 0.34 * curve(focusGlow);
  outline.children[0].material.opacity = curve(focusGlow);
  if (outline.visible) {
    const w = floor === 18 ? 14 : floor === 24 ? 21 : 30,
      h = floor >= 32 ? 8 : 4;
    outline.scale.set(w, h, 26.6);
    outline.position.set(0, 5 + (floor - 1) * 4 + h / 2, 0);
    let a = tagPoint.set(w / 2, outline.position.y, 13.4).project(cam);
    $('#tag').style.left = clamp((a.x + 1) * 50, 14, 85) + '%';
    $('#tag').style.top = clamp((1 - a.y) * 50, 14, 81) + '%';
  }
  mirrorView(x, z, p === 10 && !doll);
  weather(dt);
  if (captureRT) {
    renderer.setRenderTarget(captureRT);
    renderer.render(scene, cam);
    renderer.setRenderTarget(null);
    return;
  }
  finish(scene, cam, curve((p - 4) / 3), quality, shots, {
    time: quiet ? 0 : elapsed,
    cover,
  });
}
// Plates are photographed at 16:30, dry, lamps on. Away from that state they
// take on the light of the live scene.
const relightAmount = () =>
  clamp(Math.abs(solarTime - 16.5) * 0.9 + weatherMix * 1.2 + (1 - lampMix) * 0.8);
const lightKey = () =>
  [Math.round(solarTime * 8), Math.round(weatherMix * 10), Math.round(lampMix * 10), style].join();
// Render the reference view of one photographic plate into its target.
let capturing = null;
// The approach photographs were taken from the phone rail (portrait) and the
// desktop rail (landscape). In-between screens such as tablets follow the rail
// of the photograph set they show, so they stand where those cameras stood;
// the lens fit then frames the photograph for the screen.
function railAspect() {
  if (window.__rail) return window.__rail;
  if (captureRT || window.__noplates || !photo) return cam.aspect;
  return cam.aspect < 0.9 ? Math.min(cam.aspect, 0.55) : Math.max(cam.aspect, 1.2);
}
function capturePlate(pl, rt) {
  capturing = pl;
  const keep = [p, target, x, z, yaw, pitch, doll, doorAmount, sliding, cam.aspect, curtainAmount, guide, lookX, lookY];
  doll = false;
  guide = null;
  lookX = lookY = 0;
  cam.aspect = pl.aspect;
  if (pl.p !== undefined) {
    p = target = pl.p;
  } else {
    p = target = 10;
    const at = pl.at || [...points[pl.room].slice(0, 3), -0.1];
    [x, z, yaw, pitch] = at;
    sliding = true;
    doorAmount = 1;
  }
  captureRT = rt;
  render(0);
  captureRT = null;
  capturing = null;
  // Record the plate lens exactly as it was used, before the live lens returns.
  const shot = {
    vp: new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    position: cam.position.clone(),
    dir: cam.getWorldDirection(new T.Vector3()),
    near: cam.near,
    far: cam.far,
  };
  [p, target, x, z, yaw, pitch, doll, doorAmount, sliding, cam.aspect, curtainAmount, guide, lookX, lookY] = keep;
  cam.updateProjectionMatrix();
  return shot;
}
let autoQuality = true,
  samples = [];
function frame(t) {
  if (window.__manual && t !== 0) return;
  const raw = last ? Math.max(0, (t - last) / 1000) : 0;
  last = t;
  let dt = paused || document.hidden || raw > 0.9 ? 0 : Math.min(0.05, raw);
  // Avoid a jump on slow software renderers while allowing forward progress.
  if (raw > 0.9 && !document.hidden && !paused && raw < 2.5) dt = 0.05;
  if (
    autoQuality &&
    raw &&
    !paused &&
    !document.hidden &&
    p === target &&
    (mode === 'city' || mode === 'tower' || mode === 'inside') &&
    !drag &&
    !walker.active() &&
    !guide &&
    !retreat
  ) {
    samples.push(raw);
    if (samples.length >= 64) {
      let mid = samples.sort((a, b) => a - b)[32];
      if (mid > 0.041 && quality > 0.52) {
        quality = quality > 0.76 ? 0.76 : 0.52;
        resize();
      } else autoQuality = false;
      samples = [];
    }
  } else samples.length = 0;
  elapsed += dt;
  const w = quiet ? 1 : damp(16, dt);
  if (mode === 'tower') {
    orbit += (desiredOrbit - orbit) * w;
    zoom += (desiredZoom - zoom) * w;
  }
  if (doll) {
    spin += (desiredSpin - spin) * w;
    tilt += (desiredTilt - tilt) * w;
    scale += (desiredScale - scale) * w;
  }
  lampMix += (Number(lights) - lampMix) * (quiet ? 1 : damp(5, dt));
  weatherMix += (Number(rain) - weatherMix) * (quiet ? 1 : damp(4, dt));
  if (Math.abs(solarTime - hour) > 0.0001) {
    solarTime += (hour - solarTime) * (quiet ? 1 : damp(6, dt));
    if (Math.abs(hour - solarTime) < 0.025) {
      solarTime = hour;
      renderer.shadowMap.needsUpdate = true;
    }
  }
  if (!paused && flight.kind !== 'rest') p = flight.tick(dt, orbit, zoom);
  if (!paused && !guide && !walker.active() && tour && elapsed >= tour) {
    let seq = [
      'Living room',
      'Dining',
      'Show kitchen',
      'Study',
      'Primary suite',
      'Dressing',
      'Primary bath',
      'Bedroom 2',
      'Sea terrace',
    ];
    let i = seq.indexOf(focused) + 1;
    if (i >= seq.length) {
      tour = 0;
      updateUI(true);
    } else {
      jump(seq[i], true);
      tour = elapsed + 6;
    }
  }
  updateUI();
  // Release the live-scene hold once the visitor has moved on.
  if (heldAt && Math.hypot(x - heldAt[0], z - heldAt[1]) > 1) heldAt = null;
  if (p !== 10) heldAt = null;
  hold += ((heldAt ? 1 : 0) - hold) * (quiet ? 1 : damp(5, dt));
  render(dt);
  if (first) {
    $('#loading').hidden = true;
    first = false;
  }
  if (!fail) requestAnimationFrame(frame);
}
function toast(msg) {
  let h = $('#hint');
  h.hidden = false;
  h.textContent = msg;
  clearTimeout(timeout);
  timeout = setTimeout(() => (h.hidden = true), 3700);
}
function go(n, instant = false, back = false) {
  if (n === 0) floor = 32;
  guide = null;
  retreat = null;
  walker.cancel();
  keys = {};
  forward = strafe = angular = lookX = lookY = 0;
  closePanel();
  doll = false;
  paused = false;
  manual = false;
  tour = 0;
  turn = 0;
  if (
    !back &&
    p === 10 &&
    n !== 10 &&
    !instant &&
    !quiet &&
    (doorAmount < 0.999 ||
      curtainAmount > 0.001 ||
      Math.hypot(x, z - 8.88) > 0.002 ||
      Math.cos(yaw) < 0.999999 ||
      Math.abs(pitch + 0.014) > 0.002)
  ) {
    flat.doors.forEach((o) => (o.open = true));
    sliding = true;
    drapes = false;
    retreat = {
      goal: n,
      wait: Math.max(0.08, (1 - doorAmount) * 1.8 + 0.06, curtainAmount * 2.65),
    };
    updateUI(true);
    toast('Returning through the living room');
    return;
  }
  if (p === 10 && n !== 10) {
    x = 0;
    z = 8.88;
    yaw = 0;
    pitch = -0.014;
    sliding = true;
    drapes = false;
  }
  target = n;
  desiredOrbit = orbit;
  desiredZoom = zoom;
  if (instant || quiet) {
    p = n;
    flight.reset(n);
    if (n === 10) doorAmount = 1;
  } else flight.travel(p, n, orbit, zoom);
  if (n === 10) {
    x = 0;
    z = 8.88;
    yaw = 0;
    pitch = -0.014;
    focused = 'Living room';
    sliding = true;
  }
  updateUI(true);
}
function dissolve() {
  if (quiet) return;
  let layer = document.createElement('canvas');
  layer.width = canvas.width;
  layer.height = canvas.height;
  layer.getContext('2d').drawImage(canvas, 0, 0);
  layer.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
  document.body.append(layer);
  layer.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 460,
    easing: 'ease-in-out',
  }).onfinish = () => layer.remove();
}
function jump(name, auto = false, instant = false) {
  guide = null;
  retreat = null;
  walker.cancel();
  keys = {};
  forward = strafe = angular = lookX = lookY = 0;
  let loc = points[name];
  if (!loc) return;
  if (!auto) tour = 0;
  floor = 32;
  closePanel();
  if (p === 10 && !doll && !quiet && !instant) {
    focused = name;
    turn = 0;
    paused = false;
    keys = {};
    const compact = name === 'Show kitchen' && cam.aspect < 0.9;
    const wait = z > 9.91 !== loc[1] > 9.91 && doorAmount < 0.99;
    if (wait) sliding = true;
    if (wait || walker.move(...loc))
      guide = {
        loc: [loc[0], loc[1], compact ? 0.68 : loc[2]],
        pitch: compact ? -0.19 : -0.1,
        wait: wait ? 1.85 : 0,
      };
    updateUI(true);
    if (guide) toast(name);
    return;
  }
  if (!instant) dissolve();
  p = target = 10;
  flight.reset(10);
  doll = false;
  paused = false;
  turn = 0;
  focused = name;
  [x, z, yaw] = loc;
  pitch = -0.1;
  if (name === 'Show kitchen' && cam.aspect < 0.9) {
    yaw = 0.68;
    pitch = -0.19;
  }
  if (name.includes('balcony') || name === 'Sea terrace') sliding = true;
  updateUI(true);
  toast(name);
}
function currentRoom() {
  let here = rooms
    .filter((r) => Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2)
    .sort((a, b) => a.w * a.d - b.w * b.d)[0];
  return here?.name || 'Residence 3201';
}
let idle;
function wake() {
  document.body.classList.remove('rest');
  clearTimeout(idle);
  if (mode === 'inside')
    idle = setTimeout(() => {
      if (
        panel.hidden &&
        mode === 'inside' &&
        !document.querySelector('button:focus-visible')
      )
        document.body.classList.add('rest');
    }, 5800);
}
for (let name of ['pointerdown', 'pointermove', 'keydown'])
  window.addEventListener(name, wake, { capture: true });
function updateUI(force = false) {
  let next = retreat
    ? 'moving'
    : doll
      ? 'model'
      : p === 10 && target === 10
        ? 'inside'
        : p === 3 && target === 3
          ? 'tower'
          : p === 0 && target === 0
            ? 'city'
            : 'moving';
  $('#progress').style.transform =
    'scaleX(' + (next === 'moving' ? p * 0.1 : 0) + ')';
  document.body.classList.toggle('approach', next === 'moving' && p <= 3);
  if (mode === next && !force) {
    if (mode === 'inside') {
      let label = $('#current'),
        name = currentRoom();
      if (label.textContent !== name) label.textContent = name;
    }
    return;
  }
  if (next === 'city' || next === 'tower') {
    $('#hint').hidden = true;
    canvas.style.cursor = next === 'city' ? 'pointer' : 'grab';
  }
  if (next === 'inside' && mode === 'moving')
    toast('Tap the floor to walk · Drag to look around');
  mode = next;
  document.body.className =
    mode + (mode === 'moving' && p <= 3 ? ' approach' : '');
  $('#select').hidden = $('#tag').hidden = mode !== 'tower';
  $('#dock').hidden = !['inside', 'model'].includes(mode);
  $('#travel').hidden = mode !== 'moving';
  $('#brand').innerHTML =
    mode === 'inside' || doll
      ? '<span id="current">Residence 3201</span><span class="specs">5 bedrooms · 6 bathrooms · 6,500 sq ft</span>'
      : monogram;
  $('#tools').innerHTML =
    ring('sound', sound ? 'sound' : 'mute', sound ? 'Mute' : 'Enable sound') +
    ring('pause', paused ? 'play' : 'pause', paused ? 'Resume' : 'Pause') +
    (mode === 'inside'
      ? ring('exit', 'exit', 'Return to tower')
      : ring('time', 'time', 'Time and weather', 'minor')) +
    btn('menu', '<span class="txt">Menu</span>' + icon('menu'), 'oval', 'Menu');
  $('#travel').innerHTML =
    btn('city', '← City') +
    '<span>' +
    (p > 3 ? 'Residence 3201' : 'Approaching the tower') +
    '</span>' +
    btn('tower', 'Tower') +
    btn('resume', 'Continue') +
    btn('skip', 'Skip inside →');
  $('#dock').innerHTML = (
    doll
      ? ['rooms', 'plan', 'doll', 'camera']
      : ['rooms', 'plan', 'doll', 'style', 'time', 'camera', 'turn', 'tour']
  )
    .map((a, i) =>
      btn(
        a,
        icon(a === 'tour' ? (tour ? 'pause' : 'play') : a) +
          (doll
            ? ['Rooms', 'Plan', 'Walk', 'Capture']
            : [
                'Rooms',
                'Plan',
                'Model',
                'Interiors',
                'Time',
                'Capture',
                'Turn',
                'Tour',
              ])[i],
        '',
        a === 'doll' ? 'Toggle dollhouse' : a,
      ),
    )
    .join('');
  if (mode === 'city') {
    desiredOrbit = orbit = 0;
    desiredZoom = zoom = 1;
  }
  if (mode === 'tower') select(floor);
  if (mode === 'inside') {
    $('#current').textContent = currentRoom();
    wake();
  }
}
function select(n) {
  if (floor !== n) focusGlow = 0;
  floor = n;
  let [f, type, area, view] = inventory.find((a) => a[0] === n);
  $('#select').innerHTML =
    '<small class="eyebrow">Level ' +
    n +
    ' &nbsp; / &nbsp; ' +
    (n === 32 ? 'Walkthrough' : 'Exterior preview') +
    '</small><h2>Residence ' +
    n +
    '01</h2><p>' +
    type +
    ' &nbsp; · &nbsp; ' +
    area +
    ' sq ft &nbsp; · &nbsp; ' +
    view +
    '</p><div id="levels">' +
    inventory.map(([a]) => btn('fl' + a, a, a === n ? 'active' : '')).join('') +
    '</div>' +
    btn(
      n === 32 ? 'enter' : 'compare',
      (n === 32 ? 'Step inside' : 'Compare homes') + icon('arrow'),
      'primary',
      'Explore ' + n + '01',
    ) +
    btn('city', '← Skyline') +
    '<div class="instructions">Drag to orbit &nbsp; · &nbsp; Scroll to zoom</div>';
  $('#tag').textContent = n + '01  →';
  $('#tag').dataset.act = n === 32 ? 'enter' : 'compare';
}
function closePanel() {
  if (!panel.hidden && !quiet) {
    const copy = panel.cloneNode(true);
    copy.classList.add('departing');
    copy.querySelectorAll('[data-act],[data-room]').forEach((node) => {
      node.removeAttribute('data-act');
      node.removeAttribute('data-room');
    });
    copy.inert = true;
    copy.setAttribute('aria-hidden', 'true');
    copy.style.cssText = 'pointer-events:none;animation:none';
    document.body.appendChild(copy);
    copy.scrollTop = panel.scrollTop;
    copy.animate(
      [
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(9px)' },
      ],
      { duration: 220, easing: 'ease-out' },
    ).onfinish = () => copy.remove();
  }
  panel.hidden = true;
  panel.innerHTML = '';
}
window.review = {
  pose: () => [
    ...cam.position.toArray(),
    cam.rotation.y,
    cam.rotation.x,
    cam.fov,
    p,
    doorAmount,
    orbit,
    zoom,
  ],
  orbit(a, r) {
    desiredOrbit = orbit = a;
    desiredZoom = zoom = r;
  },
  command: go,
  project: (a, b, h = 0) => {
    let pt = new T.Vector3(a, h + 129, b).project(cam);
    return [(1 + pt.x) * innerWidth * 0.5, (1 - pt.y) * innerHeight * 0.5];
  },
  drawer: () =>
    g.userData.actions
      .find((o) => o.label === 'Cutlery drawer')
      .mesh.position.toArray(),
  move: (u, v) => walker.move(u, v),
  state: () => [x, z, yaw, pitch, p, mode, walker.active()],
  routes: () =>
    Object.entries(points).map(([k, [u, v]]) => [k, route(u, v, clear).length]),
  frame,
  step(n, t) {
    p = target = n;
    flight.reset(n);
    elapsed = t;
    render(0.05);
  },
  set(n) {
    go(n, true);
    render(0.09);
  },
  jump: (n) => jump(n, false, true),
  doors(v) {
    sliding = !!v;
    doorAmount = v ? 1 : 0;
  },
  loads: () => photo.pending(),
  plates: () => shots.map((o) => [o.id, +o.weight.toFixed(3), +o.dist.toFixed(3)]),
  cover: () => +cover.toFixed(3),
  place(a, b, c, d = -0.05) {
    jump('Living room', false, true);
    [x, z, yaw, pitch] = [a, b, c, d];
  },
  navigate: jump,
  action,
  render,
  points,
  clear,
  info: () => renderer.info.render,
  plan: () => plan(rooms, walls, blocks, null, true, true),
  env(h, r) {
    hour = solarTime = h;
    rain = r;
    weatherMix = r ? 1 : 0;
    renderer.shadowMap.needsUpdate = true;
    render(0.05);
  },
};
function openPanel(a) {
  turn = 0;
  guide = null;
  walker?.cancel();
  if (retreat) {
    retreat = null;
    updateUI(true);
  }
  forward = strafe = angular = 0;
  keys = {};
  if (tour) {
    tour = 0;
    updateUI(true);
  }
  panel.hidden = false;
  panel.className = a === 'plan' ? 'wide' : '';
  let title = '',
    body = '';
  const chips = (s) => '<div class="chips">' + s + '</div>';
  if (a === 'menu') {
    title = 'Above Bombay.';
    body =
      '<p>Private residences overlooking the Arabian Sea.</p>' +
      row('city', 'Skyline') +
      row('tower', 'Explore the tower') +
      row('compare', 'Compare residences') +
      row('skip', 'Residence 3201', 'Step inside') +
      row('plan', 'Floor plan') +
      row('rooms', 'Room directory') +
      row('time', 'Light & weather') +
      row('hide', 'Hide controls') +
      row('camera', 'Save this view', 'PNG') +
      row(
        'full',
        document.fullscreenElement ? 'Leave fullscreen' : 'Fullscreen',
      ) +
      row('motion', 'Reduced motion', quiet ? 'On' : 'Off') +
      row(
        'quality',
        'Render resolution',
        quality === 1 ? 'High' : quality === 0.76 ? 'Balanced' : 'Economy',
      ) +
      row('visit', 'Plan a private viewing', 'Demo') +
      row('reset', 'Reset tour and saved palette') +
      '<p>Drag to look around. Tap the floor to walk. Tap a new spot to change course, or press Escape to stop. Tap a door, lamp or drawer to interact. Press Escape to go back.</p><p>A fictional design study. The coast is an artistic interpretation of South Bombay.</p>';
  } else if (a === 'visit') {
    title = 'Private viewing';
    body =
      '<p>This is a fictional residence. Create a local draft for your own reference. No information is sent and no appointment is booked.</p><form id="visit"><label>Residence<select name="Residence">' +
      inventory
        .map(
          ([n]) =>
            '<option ' +
            (n === (p === 10 ? 32 : floor) ? 'selected' : '') +
            '>' +
            n +
            '01</option>',
        )
        .join('') +
      '</select></label><label>Format<select name="Format"><option>In person</option><option>Video call</option></select></label><label>Preferred date<input type="date" required name="Date" min="' +
      new Date().toISOString().slice(0, 10) +
      '"></label><label>Preferred time in Mumbai<input type="time" required name="Time"></label><label>Name<input name="Name" autocomplete="off" maxlength="70" required></label><label>Contact email<input type="email" name="Email" autocomplete="off" required></label><label>Notes (optional)<textarea name="Notes" maxlength="500"></textarea></label><button class="oval" type="submit">Download draft</button></form>';
  } else if (a === 'compare') {
    title = 'The residences';
    body =
      '<p>Fictional floor areas in square feet. Only 3201 has an interior tour.</p>' +
      inventory
        .map(([n, t, s, v]) =>
          row('choose' + n, n + '01 &nbsp; ' + t + '<br>' + v, s + ' sq ft'),
        )
        .join('');
  } else if (a === 'rooms') {
    title = 'Residence 3201';
    body =
      chips(
        btn('prev', 'Previous') +
          btn('next', 'Next') +
          btn('center', 'Reset view') +
          btn('roomLiving room', 'Living room') +
          btn('plan', 'Plan') +
          btn('model', '3D model') +
          btn('turn', 'Turn around') +
          btn('tour', tour ? 'End tour' : 'Guided tour'),
      ) +
      rooms
        .map((r) =>
          row('room' + r.name, r.name, +r.w.toFixed(1) + ' × ' + r.d + ' m'),
        )
        .join('') +
      '<p>Bedroom dimensions include their en suites.</p>';
  } else if (a === 'plan') {
    title = 'Residence 3201';
    body =
      '<p>Level 32 &nbsp; · &nbsp; 5 bedrooms &nbsp; · &nbsp; 6 bathrooms &nbsp; · &nbsp; Approx. 6,500 sq ft &nbsp; · &nbsp; ' +
      style +
      '</p>' +
      chips(
        btn('dims', 'Dimensions', dims ? 'active' : '') +
          btn('furn', 'Furnished', furn ? 'active' : '') +
          btn('model', '3D model') +
          btn('backWalk', 'Walk') +
          btn('print', 'Print / Save PDF'),
      ) +
      '<div id="plan">' +
      plan(rooms, walls, blocks, p === 10 ? [x, z, yaw] : null, furn, dims) +
      '</div><p>Metres. Bedroom dimensions include en suites. The 600 m² interior includes partitions and excludes 81 m² of terraces. Fictional study, subject to design development.</p>' +
      (fail ? '' : row('rooms', 'Choose a room'));
  } else if (a === 'time') {
    title = 'Light & weather';
    body =
      '<h3 id="clock">' +
      clock() +
      '</h3><input aria-label="Local time" type="range" min="6.5" max="23.5" step=".08333333" value="' +
      hour +
      '">' +
      chips(
        ['Morning', 'Noon', 'Afternoon', 'Sunset', 'Night']
          .map((l, i) => btn('hour' + [8, 13, 16.5, 18.6, 21][i], l))
          .join(''),
      ) +
      row('rain', 'Monsoon', rain ? 'On' : 'Off') +
      row('lights', 'Interior lights', lights ? 'On' : 'Off') +
      '<p>Light is an artistic approximation. View sunset from the sea terrace.</p>' +
      row('roomSea terrace', 'Go to terrace');
  } else if (a === 'style') {
    title = 'Interiors';
    body =
      '<p>Choose a palette for the stone, timber, upholstery and metal finishes.</p>' +
      Object.entries(palettes)
        .map(([k, v]) =>
          row(
            'style' + k,
            k + (style === k ? ' •' : ''),
            v
              .map((c, i) => {
                // Timber, stone and upholstery chips show the supplied swatch
                // photographs, tinted the way the palette tints the 3D surfaces.
                const img = SWATCH[['Walnut', 'Travertine', 'Boucle', null, 'Boucle'][i]];
                return (
                  '<i class="sw" style="background:' +
                  c +
                  (img ? ' url(' + img + ') center/cover;background-blend-mode:multiply' : '') +
                  '"></i>'
                );
              })
              .join(''),
          ),
        )
        .join('') +
      '<p>Materials of the residence</p><div class="mats">' +
      [
        ['Marble', 'Calacatta marble'],
        ['Travertine', 'Travertine'],
        ['Walnut', 'Walnut'],
        ['Boucle', 'Bouclé'],
        ['facade-0', 'Façade bay I'],
        ['facade-1', 'Façade bay II'],
        ['facade-2', 'Façade bay III'],
        ['facade-3', 'Façade bay IV'],
      ]
        .filter(([k]) => SWATCH[k])
        .map(([k, l]) => '<figure><img alt="" src="' + SWATCH[k] + '"><figcaption>' + l + '</figcaption></figure>')
        .join('') +
      '</div>' +
      row('save', 'Save palette on this device') +
      row('curtain', 'Living room curtains', drapes ? 'Open' : 'Close') +
      row('slide', 'Terrace doors', sliding ? 'Close' : 'Open') +
      row('lights', 'Interior lights', lights ? 'On' : 'Off') +
      row('near', 'Nearest room door', 'Slide') +
      row('objects', 'Interactive objects');
  } else if (a === 'objects') {
    title = 'Objects nearby';
    body =
      g.userData.actions
        .map(({ mesh, label }, i) => ({
          d: Math.hypot(mesh.position.x - x, mesh.position.z - z),
          label,
          i,
        }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 6)
        .map((o) => row('obj' + o.i, o.label, o.d.toFixed(1) + ' m'))
        .join('') +
      '<p>Distances are measured through walls. Select an item to toggle it.</p>' +
      row('style', 'Interiors');
  }
  panel.innerHTML =
    ring('close', 'close', 'Close') +
    '<small>Above Bombay &nbsp; / &nbsp; South Bombay</small><h2>' +
    title +
    '</h2>' +
    body;
  panel.scrollTop = 0;
  panel.querySelector('[data-act=close]').id = 'close';
  $('#close').focus({ preventScroll: true });
  if (a === 'visit')
    $('#visit').onsubmit = (e) => {
      e.preventDefault();
      let txt =
        'ABOVE BOMBAY — PRIVATE VIEWING DRAFT\nFictional study. No appointment booked. Times in IST.\n\n' +
        Array.from(new FormData(e.target), ([k, v]) => k + ' — ' + v).join(
          '\n',
        );
      let link = document.createElement('a');
      link.download = 'Viewing-draft.txt';
      link.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(txt);
      link.click();
      e.target.reset();
      closePanel();
      toast('Draft only. No request sent.');
    };
  if (a === 'plan') {
    const area = $('#plan'),
      svg = area.querySelector('svg'),
      fingers = new Map();
    let old = 0;
    area.insertAdjacentHTML(
      'beforebegin',
      '<div class="zoom"><button type="button" aria-label="Zoom out">−</button><button type="button" aria-label="Zoom in">+</button></div>',
    );
    panel.querySelectorAll('.zoom button').forEach(
      (b, i) =>
        (b.onclick = () => {
          svg.style.width =
            clamp(svg.clientWidth * (i ? 1.28 : 0.78), area.clientWidth, 1750) +
            'px';
        }),
    );
    area.onpointerdown = (e) => {
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      old = 0;
    };
    area.onpointermove = (e) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size === 2) {
        let [a, b] = fingers.values(),
          dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (old)
          svg.style.width =
            clamp((svg.clientWidth * dist) / old, area.clientWidth, 1750) +
            'px';
        old = dist;
      }
    };
    area.onpointerup = area.onpointercancel = (e) =>
      fingers.delete(e.pointerId);
  }
  if (a === 'time')
    $('#panel input').oninput = (e) => {
      hour = +e.target.value;
      $('#clock').textContent = clock();
    };
}
function clock() {
  let t = Math.round(hour * 60);
  return (
    String(Math.floor(t / 60)).padStart(2, '0') +
    ':' +
    String(t % 60).padStart(2, '0')
  );
}
function door(o) {
  if (Math.abs(z - o.z) < 0.4 && Math.abs(x - o.x) < 1.9)
    return toast('Step away from the doorway');
  o.open = !o.open;
  toast(o.open ? 'Opening door' : 'Closing door');
}
async function action(a) {
  if (!a) return;
  if (fail) {
    if (a === 'print') print();
    else if (a === 'close') location.reload();
    return;
  }
  if (a.startsWith('fl') && a !== 'full') return select(+a.slice(2));
  if (a.startsWith('choose')) {
    go(3);
    return select(+a.slice(6));
  }
  if (a.startsWith('room') && a !== 'rooms') return jump(a.slice(4));
  if (a.startsWith('hour')) {
    hour = +a.slice(4);
    return openPanel('time');
  }
  if (a.startsWith('style') && a !== 'style') {
    style = a.slice(5);
    flat.apply(style, !quiet);
    return openPanel('style');
  }
  if (/^obj\d/.test(a)) {
    g.userData.actions[+a.slice(3)].run();
    return closePanel();
  }
  if (
    [
      'menu',
      'rooms',
      'plan',
      'time',
      'style',
      'compare',
      'objects',
      'visit',
    ].includes(a)
  )
    return openPanel(a);
  if (a === 'resume') {
    if (retreat) {
      paused = false;
      return;
    }
    return go(p < 3 ? 3 : 10);
  }
  if (a === 'close') return closePanel();
  if (a === 'backWalk') {
    closePanel();
    if (p !== 10) {
      dissolve();
      go(10, true);
    }
    if (doll) action('doll');
    return;
  }
  if (a === 'hide') {
    closePanel();
    document.body.classList.add('rest');
    return;
  }
  if (a === 'next' || a === 'prev' || a === 'center') {
    const i = rooms.findIndex((r) => r.name === currentRoom());
    return jump(
      rooms[
        (i + (a === 'next' ? 1 : a === 'prev' ? -1 : 0) + rooms.length) %
          rooms.length
      ].name,
    );
  }
  if (a === 'model') {
    if (p !== 10) go(10, true);
    if (doll) return closePanel();
    return action('doll');
  }
  if (a === 'save') {
    try {
      localStorage.abFinish = style;
      toast('Palette saved');
    } catch {
      toast('Storage unavailable');
    }
    return closePanel();
  }
  if (a === 'reset') {
    try {
      localStorage.removeItem('abFinish');
    } catch {}
    location.reload();
    return;
  }
  if (a === 'city') return go(0);
  if (['explore', 'tower', 'exit'].includes(a)) return go(3);
  if (a === 'skip' || a === 'enter') {
    floor = 32;
    return go(10, a === 'skip');
  }
  if (a === 'pause') {
    paused = !paused;
    keys = {};
    if (paused) toast('Paused');
  }
  if (a === 'doll') {
    turn = 0;
    keys = {};
    forward = strafe = angular = lookX = lookY = 0;
    closePanel();
    walker.cancel();
    guide = null;
    dissolve();
    doll = !doll;
    tour = 0;
    if (doll) toast('Drag to rotate  ·  Choose a room in the model');
  }
  if (a === 'turn') {
    closePanel();
    if (p !== 10) go(10, true);
    doll = false;
    paused = false;
    guide = null;
    tour = 0;
    if (quiet) yaw += pi;
    else turn = pi;
  }
  if (a === 'tour') {
    closePanel();
    if (tour) {
      guide = null;
      walker.cancel();
      tour = 0;
    } else {
      jump('Living room', true);
      tour = elapsed + 6;
    }
  }
  if (a === 'near') {
    closePanel();
    let d = (o) => Math.hypot(o.x - x, o.z - z);
    let o = flat.doors.slice().sort((a, b) => d(a) - d(b))[0];
    return door(o);
  }
  if (a === 'curtain' || a === 'slide') {
    paused = false;
    touch();
    if (a === 'curtain') drapes = !drapes;
    else if (Math.abs(z - 10) > 0.4) sliding = !sliding;
    else toast('Step away from the doors');
    closePanel();
  }
  if (a === 'lights') {
    lights = !lights;
    closePanel();
    toast(lights ? 'Interior lights on' : 'Interior lights off');
  }
  if (a === 'rain') {
    rain = !rain;
    return openPanel('time');
  }
  if (a === 'furn' || a === 'dims') {
    if (a === 'dims') dims = !dims;
    else furn = !furn;
    return openPanel('plan');
  }
  if (a === 'print') return print();
  if (a === 'motion') {
    quiet = !quiet;
    document.body.dataset.reduced = String(quiet);
    if (quiet && flight.kind !== 'rest') go(target, true);
    return openPanel('menu');
  }
  if (a === 'quality') {
    autoQuality = false;
    quality = quality === 1 ? 0.76 : quality === 0.76 ? 0.52 : 1;
    resize();
    return openPanel('menu');
  }
  if (a === 'full') {
    closePanel();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast('Fullscreen unavailable in this window');
    }
  }
  if (a === 'camera') {
    closePanel();
    try {
      let el = document.createElement('a');
      el.download = 'Above-Bombay-' + clock().replace(':', '') + '.png';
      render(0);
      el.href = canvas.toDataURL();
      el.click();
    } catch {
      toast('Capture unavailable');
    }
  }
  if (a === 'sound') {
    try {
      if (!audio) {
        audio = new AudioContext();
        let buf = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate),
          v = buf.getChannelData(0);
        for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
        let src = audio.createBufferSource(),
          filter = audio.createBiquadFilter(),
          lfo = audio.createOscillator(),
          depth = audio.createGain();
        src.buffer = buf;
        src.loop = true;
        filter.frequency.value = 740;
        lfo.frequency.value = 0.13;
        depth.gain.value = 410;
        lfo.connect(depth).connect(filter.frequency);
        lfo.start();
        volume = audio.createGain();
        volume.gain.value = 0;
        src.connect(filter).connect(volume).connect(audio.destination);
        src.start();
      }
      await audio.resume();
      sound = !sound;
    } catch {
      toast('Sound unavailable');
    }
  }
  updateUI(true);
}
document.onclick = (e) => {
  let r = e.target.closest('[data-room]');
  if (r && !fail) return jump(r.dataset.room);
  action(e.target.closest('button')?.dataset.act);
};
function pick(e, click) {
  ray.setFromCamera(
    {
      x: (2 * e.clientX) / innerWidth - 1,
      y: 1 - (2 * e.clientY) / innerHeight,
    },
    cam,
  );
  const point = new T.Vector3();
  if (
    mode === 'model' &&
    click &&
    ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -129), point)
  ) {
    let r = rooms
      .filter(
        (o) =>
          Math.abs(point.x - o.x) < o.w / 2 &&
          Math.abs(point.z - o.z) < o.d / 2,
      )
      .sort((a, b) => a.w * a.d - b.w * b.d)[0];
    if (r) jump(r.name);
  } else if (mode === 'tower') {
    let hit = ray.ray.intersectBox(
      new T.Box3(new T.Vector3(-16, 5, -12), new T.Vector3(16, 184, 13)),
      point,
    );
    let n =
      hit &&
      inventory.find(
        ([f]) =>
          point.y >= 5 + 4 * (f - 1) - 1 &&
          point.y < 5 + 4 * (f - 1) + (f >= 32 ? 9 : 5) &&
          Math.abs(point.x) < (f === 18 ? 7 : f === 24 ? 10.5 : 16),
      );
    canvas.style.cursor = n ? 'pointer' : 'grab';
    if (n && floor !== n[0]) select(n[0]);
    if (click && n) action(floor === 32 ? 'enter' : 'compare');
  } else if (mode === 'inside') {
    if (click) {
      tour = 0;
      turn = 0;
      paused = false;
    }
    if (click) {
      guide = null;
      forward = strafe = angular = 0;
    }
    let hint = walker.aim(ray, click);
    canvas.style.cursor = hint ? 'pointer' : 'grab';
  } else if (click && mode === 'city') go(3);
  else if (click && mode === 'moving' && !retreat) go(p <= 3 ? 3 : 10);
}
const pointers = new Map();
let span = 0,
  lookX = 0,
  lookY = 0,
  lastPick = 0;
function distance() {
  let [a, b] = pointers.values();
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function scrub(delta) {
  if (retreat || doll || mode === 'inside' || !panel.hidden) return;
  const leg = p > 3 || (p === 3 && target > 3) ? 1 : 0;
  if (quiet) {
    go(delta > 0 ? (leg ? 10 : 3) : leg ? 3 : 0, true);
    return;
  }
  paused = false;
  manual = true;
  target = flight.scrub(p, delta * (leg ? 7 : 3), leg);
}
canvas.onwheel = (e) => {
  e.preventDefault();
  if (!panel.hidden || !e.deltaY) return;
  let raw =
    e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
  const dy = Math.sign(raw) * Math.min(165, Math.abs(raw));
  if (mode === 'tower')
    desiredZoom = clamp(desiredZoom * Math.exp(-dy * 0.001), 0.52, 1.48);
  else if (doll)
    desiredScale = clamp(desiredScale * Math.exp(-dy * 0.001), 0.58, 1.8);
  else scrub(dy / (p < 3 ? 900 : 1480));
};
canvas.onpointerdown = (e) => {
  if (!panel.hidden) {
    closePanel();
    drag = null;
    return;
  }
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size > 1) {
    drag = null;
    span = distance();
    return;
  }
  drag = {
    x: e.clientX,
    y: e.clientY,
    startY: e.clientY,
    d: 0,
    limit: e.pointerType === 'touch' ? 9 : 5,
    id: e.pointerId,
  };
};
canvas.onpointermove = (e) => {
  if (pointers.has(e.pointerId))
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size > 1) {
    let d = distance(),
      k = span / Math.max(1, d);
    if (doll) desiredScale = clamp(desiredScale * k, 0.58, 1.8);
    else if (mode === 'tower') desiredZoom = clamp(desiredZoom * k, 0.52, 1.48);
    span = d;
    return;
  }
  if (!drag) {
    if (
      !fail &&
      panel.hidden &&
      e.pointerType === 'mouse' &&
      !walker.active() &&
      !guide &&
      performance.now() - lastPick > 95
    ) {
      lastPick = performance.now();
      pick(e, false);
    }
    return;
  }
  if (e.pointerId !== drag.id) return;
  let a = e.clientX - drag.x,
    b = e.clientY - drag.y;
  if (!drag.d && Math.hypot(a, b) < drag.limit) return;
  drag.d += Math.hypot(a, b);
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (doll) {
    desiredSpin -= a * 0.006;
    desiredTilt = clamp(desiredTilt + b * 0.005, 0.42, 1.56);
  } else if (mode === 'inside') {
    guide = null;
    walker.hide();
    tour = 0;
    let s = e.pointerType === 'touch' ? 0.0042 : 0.0032;
    lookX += a * s;
    lookY += b * s;
    turn = 0;
  } else if (mode === 'tower') {
    desiredOrbit = clamp(desiredOrbit - a * 0.005, -1.44, 2);
    desiredZoom = clamp(desiredZoom + b * 0.002, 0.52, 1.48);
  } else if (b) scrub(-b / (innerHeight * (p <= 3 ? 0.76 : 1.25)));
};
canvas.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (!drag || drag.id !== e.pointerId) return;
  let delta = drag.startY - e.clientY;
  if (
    !drag.d &&
    Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < drag.limit
  )
    pick(e, true);
  else if (
    manual &&
    pointers.size === 0 &&
    mode !== 'tower' &&
    mode !== 'inside' &&
    !doll
  ) {
    const gap = target - p;
    if (Math.abs(gap) > 0.005) scrub(clamp(gap * 0.05, -0.055, 0.055));
  }
  drag = null;
};
canvas.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  drag = null;
};
canvas.onpointerleave = () => walker?.hide();
document.addEventListener('visibilitychange', () => {
  last = 0;
  keys = {};
  drag = null;
  pointers.clear();
  lookX = lookY = 0;
});
window.onblur = () => {
  keys = {};
  drag = null;
  pointers.clear();
};
window.onkeydown = (e) => {
  if (fail) return;
  if (e.key === 'Escape') {
    if (walker.active() || guide || retreat) {
      retreat = null;
      guide = null;
      tour = 0;
      walker.cancel();
      updateUI(true);
      return;
    }
    if (!panel.hidden) closePanel();
    else if (doll) action('doll');
    else go(p > 3 ? 3 : 0);
    return;
  }
  if (!panel.hidden) {
    if (e.key === 'Tab') {
      const focusable = panel.querySelectorAll(
        'button,input,textarea,select,[tabindex="0"]',
      );
      if (
        !e.shiftKey &&
        document.activeElement === focusable[focusable.length - 1]
      ) {
        e.preventDefault();
        focusable[0].focus();
      } else if (e.shiftKey && document.activeElement === focusable[0]) {
        e.preventDefault();
        focusable[focusable.length - 1].focus();
      }
    }
    if (e.target.dataset.room && ['Enter', ' '].includes(e.key))
      jump(e.target.dataset.room);
    return;
  }
  if (e.target.tagName === 'BUTTON' && ['Enter', ' '].includes(e.key)) return;
  let k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (
    mode === 'inside' &&
    [
      'w',
      'a',
      's',
      'd',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
    ].includes(k)
  ) {
    guide = null;
    tour = turn = 0;
    walker.cancel();
  }
  keys[k] = true;
  if (k === ' ' && !e.repeat) action('pause');
  if (k === 'Enter' && !e.repeat && mode !== 'inside')
    action(
      mode === 'moving'
        ? 'resume'
        : mode === 'tower'
          ? floor === 32
            ? 'enter'
            : 'compare'
          : 'explore',
    );
  if (k === 'p' && p > 3 && !e.repeat) action('plan');
  if (mode === 'tower') {
    if (k === 'ArrowLeft') desiredOrbit = Math.max(-1.44, desiredOrbit - 0.1);
    if (k === 'ArrowRight') desiredOrbit = Math.min(2, desiredOrbit + 0.1);
  }
  if (mode !== 'inside' && ['ArrowDown', 'ArrowUp'].includes(k))
    go(k === 'ArrowDown' ? (p < 3 ? 3 : 10) : p > 3 ? 3 : 0);
};
window.onkeyup = (e) =>
  (keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false);
function fallback() {
  fail = true;
  $('#loading').hidden = true;
  openPanel('plan');
  $('#panel h2').insertAdjacentHTML(
    'afterend',
    '<p>3D is unavailable in this browser. Explore the layout below or close to retry.</p>',
  );
  panel
    .querySelectorAll('button:not(#close):not([data-act=print])')
    .forEach((b) => b.remove());
  panel.insertAdjacentHTML(
    'beforeend',
    rooms
      .map(
        (r) =>
          '<p>' + r.name + ' &nbsp; ' + r.w.toFixed(1) + ' × ' + r.d + ' m</p>',
      )
      .join(''),
  );
}
loadMaps()
  .then(async () => {
    init();
    // The opening plate must be resident before the first frame is shown.
    await photo.warm(innerWidth / innerHeight < 0.9);
    frame(0);
    window.ready = true;
  })
  .catch((e) => {
    console.error(e);
    fallback();
    window.ready = true;
  });
