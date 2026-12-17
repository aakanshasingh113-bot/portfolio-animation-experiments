// Renderer and the camera. In the studio the camera is the photographer's camera:
// it never moves, we only crop and zoom the frame, and the 3D pot is cropped with it.
const Q = (() => {
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4, small = Math.min(innerWidth, innerHeight) < 600;
  const low = (isTouch && (mem <= 3 || cores <= 4)) || mem <= 2;
  return { low, maxDpr: Math.min(devicePixelRatio || 1, low ? 1.5 : 2), shadow: low ? 1024 : small ? 1536 : 2048, tex: low ? [768, 384] : [1024, 512], seg: low ? 96 : 128 };
})();

let renderer, S, pot, cam, env, kilnEnv;
const clock = { last: performance.now(), t: 0 };
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
let camFov = 50, flight = null, fade = null, view = 'arrival', P = PHOTOS.wide, activeScene = null;
const crop = { z: 1, fx: 836, fy: 527, ax: .5, ay: .56, blur: 0 };   // current photo framing
const rig = { az: 0, el: 0, zoom: 1 };     // user turn (of the piece) and zoom
const insets = { top: 64, bottom: 150 };
let dpr = Q.maxDpr, frameTimes = [], lastAdapt = 0;
let shadowDirty = true, needsRender = true;
const PHOTO_VIEWS = new Set(['arrival', 'wheel', 'keep']);

function initRenderer() {
  const c = $('#gl');
  try {
    renderer = new THREE.WebGLRenderer({ canvas: c, antialias: Q.maxDpr < 1.6, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  } catch (e) { return false; }
  if (!renderer.getContext()) return false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(dpr);
  cam = new THREE.PerspectiveCamera(50, 1, .02, 30);
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); toast('The graphics context was lost. Reloading the studio…'); setTimeout(() => location.reload(), 1500); });
  return true;
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  const dock = $('#dock'); insets.bottom = dock.hidden ? 40 : dock.getBoundingClientRect().height + 24;
  insets.top = $('#titleCard').hidden ? 64 : Math.min(170, $('#titleCard').getBoundingClientRect().bottom + 14);
  document.documentElement.style.setProperty('--dock-h', (dock.hidden ? 0 : dock.getBoundingClientRect().height) + 'px');
  const next = w / h < .88 ? PHOTOS.portrait : PHOTOS.wide;
  if (next !== P) { P = next; S.setPhoto(P); buildShelfBodies(); layoutShelf(); if (PHOTO_VIEWS.has(view) && !flight) Object.assign(crop, poseFor(view)); }
  needsRender = true;
}

// ---- Photo framing.
const ppm = () => P.pr / BAT_R;                                    // photo pixels per metre at the wheel
const coverScale = () => Math.max(innerWidth / P.w, innerHeight / P.h);
const potAnchor = { wheel: () => new THREE.Vector3(0, WHEEL_TOP, 0), keep: () => potHome.clone(), kiln: () => new THREE.Vector3(KILN.x, KILN_SHELF_Y, KILN.z + .02) };
potAnchor.plinth = potAnchor.keep;
// Frame the piece wherever it stands (on the bat or on a shelf board): project its middle
// into the photograph and zoom the crop so it fills a comfortable part of the screen.
function potFrame(fill) {
  const p = pot.p, sc = pot.group.scale.x, keep = view === 'keep', base = keep ? potHome : potAnchor.wheel();
  const H = p.H * sc, W = Math.max(...p.R) * 2 * sc + .05, s0 = coverScale();
  const mid = photoProject(new THREE.Vector3(base.x, base.y + (keep ? potLift * .5 : 0) + H * .48, base.z + (keep ? potOut : 0)));
  const k = mid.k * s0, avail = Math.max(120, innerHeight - insets.top - insets.bottom);
  // On a shelf the piece is shown with its neighbours, and they share its focus (same distance).
  const shelf = keep && potOnShelf, portrait = P === PHOTOS.portrait, zMax = portrait ? 4.4 : 3.6;
  if (shelf) fill *= .7;
  const z = clamp(Math.min(avail * fill / ((H + .045) * k), innerWidth * .78 / (W * k)), 1.8, zMax) * rig.zoom;
  return { z, fx: mid.u, fy: mid.v, ax: .5, ay: (insets.top + avail * .52) / innerHeight, blur: shelf ? clamp((z - 2) * .25, 0, .6) : clamp((z - 1.4) * .9, 0, 2.4) };
}
function poseFor(name) {
  if (name === 'arrival') {
    const b = reduceMotion ? 0 : clock.t;
    return { z: 1.015 + Math.sin(b * .09) * .012, fx: P.w * .5, fy: P.h * .56, ax: .5, ay: .56, blur: 0 };
  }
  if (name === 'wheel') return potFrame(.5);
  if (name === 'keep') return potFrame(.55);
  // the kiln room
  const portrait = innerWidth / innerHeight < .8, p = pot.p, H = p.H * pot.group.scale.y, maxR = Math.max(...p.R) * pot.group.scale.x;
  if (name === 'kiln') return { pos: new THREE.Vector3(KILN.x - (portrait ? .55 : .7), 1.15, KILN.z + (portrait ? 2.2 : 1.75)), target: new THREE.Vector3(KILN.x - .05, .5, KILN.z + .1), fov: portrait ? 56 : 42 };
  const tgt = new THREE.Vector3(KILN.x, KILN_SHELF_Y + H * .5, KILN.z), fov = portrait ? 52 : 40, t = Math.tan(fov * Math.PI / 360);
  const d = Math.max(.5, (H + .12) / 2 / (t * .6), (maxR * 2 + .2) / 2 / (t * (innerWidth / innerHeight) * .7));
  return { pos: new THREE.Vector3(tgt.x + Math.sin(-.25) * Math.cos(.3) * d, tgt.y + Math.sin(.3) * d, tgt.z + Math.cos(-.25) * Math.cos(.3) * d), target: tgt, fov };
}
function cropRect(c, W = innerWidth, H = innerHeight) {
  const s = Math.max(W / P.w, H / P.h) * c.z;
  const w = W / s, h = H / s;
  const x = clamp(c.fx - c.ax * w, 0, P.w - w), y = clamp(c.fy - c.ay * h, 0, P.h - h);
  return { x, y, w, h };
}
function applyCrop(c, W = innerWidth, H = innerHeight) {
  const r = cropRect(c, W, H), pc = photoCamera(P);
  cam.position.copy(pc.pos); cam.up.set(0, 1, 0); cam.lookAt(pc.target);
  cam.fov = pc.fov; cam.aspect = P.w / P.h;
  cam.setViewOffset(P.w, P.h, r.x + P.w / 2 - P.cx, r.y + P.h / 2 - P.cy, r.w, r.h);
  cam.updateProjectionMatrix();
  S.bgU.uCrop.value.set(r.x, r.y, r.w, r.h); S.bgU.uAspect.value = W / H; S.bgU.uBlur.value = c.blur;
  S.bgU.uFocus.value.set((c.fx - r.x) / r.w, 1 - (c.fy - r.y) / r.h);
  return r;
}
function applyFree() {
  const w = innerWidth, h = innerHeight, dy = Math.round((insets.bottom - insets.top) / 2);
  cam.position.copy(camPos); cam.lookAt(camTgt); cam.fov = camFov; cam.aspect = w / h;
  if (dy) cam.setViewOffset(w, h, 0, dy, w, h); else cam.clearViewOffset();
  cam.updateProjectionMatrix();
}
const applyViewOffset = () => {};

// Moving between views: a slow push of the lens in the studio, a camera move in the kiln
// room, and a fade through warm dark when you walk from one to the other.
function flyTo(name, opts = {}) {
  const from = view, dur = reduceMotion ? .35 : (opts.dur || 2.2);
  document.body.classList.add('is-moving');
  if (PHOTO_VIEWS.has(from) !== PHOTO_VIEWS.has(name)) {
    fade = { t: 0, dur: reduceMotion ? .2 : .55, name, opts, swapped: false };
    return;
  }
  view = name;
  if (PHOTO_VIEWS.has(name)) flight = { photo: true, t: 0, dur, c0: { ...crop }, name, done: opts.done };
  else {
    const p0 = camPos.clone(), end = poseFor(name), mid = p0.clone().lerp(end.pos, .5);
    mid.y += opts.lift ?? Math.min(.4, p0.distanceTo(end.pos) * .12);
    flight = { t: 0, dur, p0, c: mid, t0: camTgt.clone(), fov0: camFov, name, done: opts.done };
  }
}
function stepCamera(dt) {
  const veil = $('#fade');
  if (fade) {
    fade.t += dt;
    if (!fade.swapped) {
      veil.style.opacity = clamp(fade.t / fade.dur, 0, 1);
      if (fade.t >= fade.dur) {
        fade.swapped = true; fade.t = 0; view = fade.name;
        activeScene = PHOTO_VIEWS.has(view) ? S.scene : S.kilnScene;
        if (fade.opts.swap) fade.opts.swap();
        if (PHOTO_VIEWS.has(view)) Object.assign(crop, poseFor(view));
        else { const e = poseFor(view); camPos.copy(e.pos).add(new THREE.Vector3(-.15, .12, .35)); camTgt.copy(e.target); camFov = e.fov; flight = { t: 0, dur: fade.opts.dur || 2.2, p0: camPos.clone(), c: camPos.clone().lerp(e.pos, .5), t0: camTgt.clone(), fov0: camFov, name: view, done: null }; }
        shadowDirty = true;
      }
    } else {
      veil.style.opacity = 1 - clamp(fade.t / (fade.dur * 1.4), 0, 1);
      if (fade.t >= fade.dur * 1.4 && !flight) { const f = fade; fade = null; veil.style.opacity = 0; document.body.classList.remove('is-moving'); f.opts.done && f.opts.done(); }
      else if (fade.t >= fade.dur * 1.4 && flight) { const f = fade; fade = null; veil.style.opacity = 0; flight.done = f.opts.done; }
    }
  }
  if (flight) {
    flight.t += dt; const k = clamp(flight.t / flight.dur, 0, 1), e = ease(k), end = poseFor(flight.name);
    if (flight.photo) {
      // zoom in log space so the push feels even
      crop.z = Math.exp(mix(Math.log(flight.c0.z), Math.log(end.z), e));
      for (const q of ['fx', 'fy', 'ax', 'ay', 'blur']) crop[q] = mix(flight.c0[q], end[q], e);
    } else {
      const a = flight.p0.clone().lerp(flight.c, e), b = flight.c.clone().lerp(end.pos, e);
      camPos.copy(a.lerp(b, e)); camTgt.copy(flight.t0).lerp(end.target, e); camFov = mix(flight.fov0, end.fov, e);
    }
    if (k >= 1) { const f = flight; flight = null; if (!fade) document.body.classList.remove('is-moving'); f.done && f.done(); }
  } else if (!fade && !contact.active) {
    const want = poseFor(view), k = 1 - Math.exp(-dt * (view === 'arrival' ? 2 : 5));
    if (PHOTO_VIEWS.has(view)) { crop.z = Math.exp(mix(Math.log(crop.z), Math.log(want.z), k)); for (const q of ['fx', 'fy', 'ax', 'ay', 'blur']) crop[q] = mix(crop[q], want[q], k); }
    else { camPos.lerp(want.pos, k); camTgt.lerp(want.target, k); camFov = mix(camFov, want.fov, k); }
  }
  if (PHOTO_VIEWS.has(view)) applyCrop(crop); else applyFree();
}

// Dynamic resolution keeps it smooth on mid-range phones.
function adaptQuality(dt, now) {
  frameTimes.push(dt); if (frameTimes.length > 90) frameTimes.shift();
  if (now - lastAdapt < 2000 || frameTimes.length < 60) return;
  lastAdapt = now;
  const avg = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
  let next = dpr;
  if (avg > 1 / 42 && dpr > .75) next = Math.max(.75, dpr - .2);
  else if (avg < 1 / 57 && dpr < Q.maxDpr) next = Math.min(Q.maxDpr, dpr + .1);
  if (Math.abs(next - dpr) > .01) { dpr = next; renderer.setPixelRatio(dpr); resize(); frameTimes.length = 0; }
}
