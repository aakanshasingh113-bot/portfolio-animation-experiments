// Stages, tools and the making ritual.
const STAGES = ['Throw', 'Glaze', 'Fire', 'Keep'];
const app = {
  stage: -1, spin: false, tool: 'hands', glaze: 0, gtool: 'dip', undo: [], redo: [],
  learned: store.get('learned', {}), readOnly: false, kept: false, firing: null, shaped: { up: 0, side: 0 }, stageStart: 0,
};
let potAt = 'wheel', potMove = null, flipAmt = 0, flipTarget = 0, doorAngle = 0, doorTarget = 0, heat = 0, spinSpeed = 0;
const contact = { active: false, x: 0, y: 0, tool: '', side: 1, rf: 0, yf: 0, sx: 0, sy: 0, intensity: 0, stroke: null, dip: null, lastHit: null };
const pointers = new Map();
let orbitDrag = null, pinch = null;
let dirtyGeo = false, dirtyRect = null, lastFlush = 0;

function learn(k) { if (app.learned[k]) return false; app.learned[k] = 1; store.set('learned', app.learned); return true; }
let captionTimer = 0;
function caption(text, ms = 4200) {
  const c = $('#caption'); clearTimeout(captionTimer);
  if (!text) { c.classList.remove('on'); return; }
  c.textContent = text; c.classList.add('on');
  if (ms) captionTimer = setTimeout(() => c.classList.remove('on'), ms);
}
let toastTimer = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600); }
function buzz(p) { try { if (isTouch && navigator.vibrate) navigator.vibrate(p); } catch {} }

// ---------------- history & saving
function snapshot() { return JSON.stringify(pot.p); }
function checkpoint() { app.undo.push(snapshot()); if (app.undo.length > 40) app.undo.shift(); app.redo.length = 0; updateUndo(); }
function restore(json) { const p = validPiece(JSON.parse(json)); pot.load(p); pot.setPhase(phaseFor(app.stage)); shadowDirty = true; }
function undo() { if (!app.undo.length || app.stage > 1) return; app.redo.push(snapshot()); restore(app.undo.pop()); updateUndo(); saveDraft(); Audio.click(); }
function redo() { if (!app.redo.length || app.stage > 1) return; app.undo.push(snapshot()); restore(app.redo.pop()); updateUndo(); saveDraft(); }
function updateUndo() { const b = $('#undoBtn'); if (b) b.disabled = !app.undo.length; }
let draftTimer = 0;
function saveDraft() {
  if (app.readOnly || app.kept) return;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => { pot.syncRingsToPiece(); pot.p.stage = Math.max(0, app.stage); if (!store.set('draft', pot.p)) toast('This browser is not keeping drafts. Keep the piece on your shelf when it is done.'); }, 500);
}
const phaseFor = (st) => (st <= 0 ? 'wet' : st === 1 ? 'bisque' : pot.p.fired ? 'fired' : 'bisque');

// ---------------- stage changes
function setStage(n, opts = {}) {
  const prev = app.stage; app.stage = n; pot.p.stage = Math.max(0, n);
  document.body.classList.toggle('at-arrival', n < 0);
  document.querySelectorAll('#steps button').forEach((b, i) => {
    b.classList.toggle('now', i === n); b.classList.toggle('done', i < n);
    b.disabled = app.readOnly || i === n || (pot.p.fired ? i < 3 : i > Math.max(n, 1) || (i === 2 && n < 1));
    if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  $('#titleCard').hidden = n !== 3; $('#readout').hidden = true;
  if (n === 3) fillTitle();
  app.stageStart = clock.t; caption('');
  renderDock();
  if (n !== prev && !opts.silent) saveDraft();
}
function renderDock() {
  const d = $('#dock'), n = app.stage;
  d.hidden = n < 0; if (n < 0) { resize(); return; }
  let h = '';
  const wheelBtn = `<button id="wheelBtn" class="round wheel-btn" aria-pressed="${app.spin}" aria-label="${app.spin ? 'Stop the wheel' : 'Start the wheel'}" title="Wheel (space)">${icon('wheel')}</button>`;
  const undoBtn = `<button id="undoBtn" class="round" aria-label="Undo" title="Undo (Ctrl Z)">${icon('undo')}</button>`;
  const tool = (k, label, cur) => `<button class="tool" data-tool="${k}" aria-pressed="${cur === k}">${icon(k)}<span>${label}</span></button>`;
  if (n === 0) {
    h = `<div class="row">${tool('hands', 'Hands', app.tool)}${tool('rib', 'Rib', app.tool)}${tool('needle', 'Needle', app.tool)}${wheelBtn}${undoBtn}</div>
      <div class="row"><button id="clayBtn" class="chip" aria-label="Clay body: ${CLAYS[pot.p.clay].name}. Tap to change."><span class="dot" style="--c:${CLAYS[pot.p.clay].fired}"></span>${CLAYS[pot.p.clay].short}</button>
      <button id="handleBtn" class="chip" aria-pressed="${pot.p.handle}">${icon('handle').replace('<svg', '<svg width="16" height="16"')}Handle</button>
      <button id="nextBtn" class="next">Let it dry ${icon('next')}</button></div>`;
  } else if (n === 1) {
    h = `<div class="tiles" role="radiogroup" aria-label="Glazes">${GLAZES.map((g, i) => `<button class="tile" role="radio" data-glaze="${i}" aria-pressed="${app.glaze === i}" aria-checked="${app.glaze === i}"><b style="--t:${tileColor(g)}"></b>${g.name}</button>`).join('')}</div>
      <div class="row">${tool('dip', 'Dip', app.gtool)}${tool('brush', 'Brush', app.gtool)}${wheelBtn}${undoBtn}<button id="nextBtn" class="next">Kiln ${icon('next')}</button></div>`;
  } else if (n === 2) {
    const f = app.firing;
    if (!f) h = `<div class="row"><button id="signBtn" class="chip">${icon('sign').replace('<svg', '<svg width="18" height="18"')}${pot.p.sig.length ? 'Your mark is on it' : 'Sign the base'}</button><button id="fireBtn" class="next">${icon('fire')}Close the door and fire</button></div>`;
    else if (f.phase === 'firing') h = `<div class="row"><p class="note">A long, slow firing. Time passes quickly here.</p><button id="skipBtn" class="chip" style="margin-left:auto">Skip ahead</button></div>`;
    else if (f.phase === 'cooled') h = `<div class="row"><p class="note">It's cool enough now.</p><button id="openBtn" class="next">${icon('door')}Open the kiln</button></div>`;
    else if (f.phase === 'open') h = `<div class="row"><p class="note">It shrank a little in the fire. They always do.</p><button id="outBtn" class="next">Bring it into the studio ${icon('next')}</button></div>`;
    else h = `<div class="row"><p class="note">&nbsp;</p></div>`;
  } else {
    const acts = `<button class="tool" id="turnBtn">${icon('turn')}<span>${flipTarget ? 'Turn back' : 'Turn over'}</span></button><button class="tool" id="photoBtn">${icon('camera')}<span>Photograph</span></button>`;
    h = app.readOnly
      ? `<div class="row">${acts}<button id="ownBtn" class="next">Make your own ${icon('next')}</button></div>`
      : `<div class="row">${acts}<button class="tool" id="keepBtn" ${app.kept ? 'aria-pressed="true"' : ''}>${icon('keep')}<span>${app.kept ? 'On your shelf' : 'Keep'}</span></button></div><div class="row"><button id="anotherBtn" class="next" style="margin:0 auto">Make another ${icon('next')}</button></div>`;
  }
  d.innerHTML = h; updateUndo();
  requestAnimationFrame(resize);
}
function fillTitle() {
  const p = pot.p, g = [...new Set([...p.dips.map((d) => d.g), ...p.brush.map((b) => b.g)])].map((i) => GLAZES[i].name);
  if (!p.name) p.name = (g[0] || (p.clay === 1 ? 'Terracotta' : CLAYS[p.clay].short)) + ' ' + formName(p);
  $('#pieceName').value = p.name; $('#pieceName').readOnly = app.readOnly;
  const date = new Date(p.created).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  $('#pieceMeta').textContent = [CLAYS[p.clay].name, g.join(' & ') || 'Unglazed', p.maker ? 'by ' + p.maker : '', date].filter(Boolean).join(' · ');
}

// ---------------- moving the pot through the room
function stepPot(dt) {
  if (potMove) {
    potMove.t += dt; const k = clamp(potMove.t / potMove.dur, 0, 1), e = ease(k);
    pot.group.position.lerpVectors(potMove.from, potMove.end, e); pot.group.position.y += Math.sin(Math.PI * e) * .22;
    S.potAO.material.opacity = potAt === 'wheel' ? .55 * (1 - smooth(0, .15, k)) : 0;
    shadowDirty = true;
    if (k >= 1) { const m = potMove; potMove = null; potAt = m.to; m.done && m.done(); }
  }
  // the wheel turns the pot; the pot follows the head
  const want = app.spin && potAt === 'wheel' && app.stage <= 1 ? (app.stage === 0 ? 1.55 : .9) : 0;
  spinSpeed = mix(spinSpeed, want, 1 - Math.exp(-dt * (want ? 2.2 : 1.4)));
  if (potAt === 'wheel') { pot.spin.rotation.y += spinSpeed * TAU * dt; S.head.rotation.y = pot.spin.rotation.y; if (spinSpeed > .01 && (pot.p.dents.length || pot.p.handle)) shadowDirty = true; }
  // turning the finished piece over to see the foot
  // Off the board first, turned in the air in front of the shelf (clear of the boards above
  // and below), then set back down on its rim; on the bat it simply turns over in place.
  const fPrev = flipAmt; flipAmt = clamp(flipAmt + Math.sign(flipTarget - flipAmt) * dt / (reduceMotion ? .3 : 1.6), Math.min(fPrev, flipTarget), Math.max(fPrev, flipTarget));
  if (potAt === 'keep') {
    const sz = potSize(pot), f = flipAmt, a = Math.PI * smooth(.3, .7, f);
    potOut = potOnShelf ? (sz.R * 2 + .04) * (smooth(0, .3, f) - smooth(.7, 1, f)) : 0;
    potLift = Math.max(0, -sz.H * Math.cos(a)) + sz.R * Math.sin(a) + Math.sin(Math.PI * f) * .015;
    pot.group.rotation.x = a;
    pot.group.position.set(potHome.x, potHome.y + potLift, potHome.z + potOut);
    if (curShade) for (const m of curShade.children) m.material.opacity = (m === curShade.children[0] ? .5 : .26) * (1 - smooth(0, .12, Math.min(f, 1 - f)));
    if (Math.abs(f - fPrev) > 1e-5) shadowDirty = true;
    // the finished piece turns on the bat under your finger, like a banding wheel
    const ry = pot.spin.rotation.y; pot.spin.rotation.y = mix(ry, rig.az, 1 - Math.exp(-dt * 10)); if (Math.abs(ry - pot.spin.rotation.y) > 1e-4) shadowDirty = true;
    S.potAO.material.opacity = potOnShelf ? 0 : .5 * (1 - smooth(0, .12, Math.min(f, 1 - f)));
    S.potAO.scale.setScalar(pot.p.R[0] * 3.4 * pot.group.scale.x / .3);
  } else { pot.group.rotation.x = 0; S.potAO.scale.setScalar(pot.p.R[0] * 3.4 / .3); }
  // kiln door
  const da = doorAngle; doorAngle = mix(doorAngle, doorTarget, 1 - Math.exp(-dt * 3)); S.door.rotation.y = doorAngle; if (Math.abs(da - doorAngle) > 1e-4) shadowDirty = true;
}

// ---------------- pointer input
function rayFrom(x, y) { const v = new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); const r = new THREE.Raycaster(); r.setFromCamera(v, cam); return r.ray; }
// Project the finger onto the vertical plane through the wheel's axis, facing you.
function axisCoords(x, y) {
  const ray = rayFrom(x, y), axis = pot.group.position, n = new THREE.Vector3(cam.position.x - axis.x, 0, cam.position.z - axis.z).normalize();
  const denom = ray.direction.dot(n); if (Math.abs(denom) < 1e-5) return null;
  const s = new THREE.Vector3().subVectors(axis, ray.origin).dot(n) / denom, P = ray.origin.clone().addScaledVector(ray.direction, s);
  const right = new THREE.Vector3(n.z, 0, -n.x);
  return { rf: P.clone().sub(axis).dot(right), yf: P.y - axis.y };
}
function nearPot(x, y) {
  if (potAt !== 'wheel' || app.stage > 1 || flight || potMove) return false;
  const a = axisCoords(x, y); if (!a) return false;
  const p = pot.p, t = a.yf / p.H, margin = isTouch ? .045 : .03;
  if (t < -.12 || t > 1 + margin / p.H + .05) return false;
  return Math.abs(a.rf) < profileR(p.R, clamp(t, 0, 1)) + margin;
}
function onDown(e) {
  if (!$('#sheetWrap').hidden) return;
  $('#gl').setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  Audio.setEnabled(Audio.enabled);
  if (pointers.size === 2) { endContact(); orbitDrag = null; const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, zoom: rig.zoom }; return; }
  if (pointers.size > 2) return;
  if (app.stage < 0 && !flight) { tapArrival(e.clientX, e.clientY); return; }
  if (flight || potMove) return;
  const st = app.stage;
  if ((st === 0 || st === 1) && e.button === 0 && nearPot(e.clientX, e.clientY)) { beginContact(e.clientX, e.clientY); return; }
  if (view === 'wheel') { if (isTouch && learn('touchClay')) caption('Touch the clay itself to shape it. Pinch to come closer.'); return; }
  if (view === 'keep') orbitDrag = { x: e.clientX, y: e.clientY };
}
function onMove(e) {
  const pr = pointers.get(e.pointerId); if (!pr) return;
  const dx = e.clientX - pr.x, dy = e.clientY - pr.y; pr.x = e.clientX; pr.y = e.clientY;
  if (pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    rig.zoom = clamp(pinch.zoom * d / Math.max(20, pinch.d), .6, 1.5);
    if (view === 'keep') orbitBy(cx - pinch.cx, 0); pinch.cx = cx; pinch.cy = cy; return;
  }
  if (contact.active) { contact.x = e.clientX; contact.y = e.clientY; return; }
  if (orbitDrag) orbitBy(dx, dy);
}
function orbitBy(dx) {
  rig.az += dx * .009;
  if (learn('orbited')) caption('');
}
function onUp(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (contact.active && pointers.size === 0) endContact();
  if (!pointers.size) orbitDrag = null;
}
function onWheel(e) { e.preventDefault(); if (view === 'wheel' || view === 'keep') rig.zoom = clamp(rig.zoom * Math.exp(-e.deltaY * .0012), .6, 1.5); }

function beginContact(x, y) {
  const a = axisCoords(x, y); if (!a) return;
  const tool = app.stage === 0 ? app.tool : app.gtool;
  checkpoint();
  Object.assign(contact, { active: true, x, y, sx: x, sy: y, tool, side: Math.sign(a.rf) || 1, rf: a.rf, yf: a.yf, stroke: null, intensity: 0, lastHit: null, moved: 0 });
  if (tool === 'dip') {
    const t = clamp(a.yf / pot.p.H, .03, 1);
    contact.dip = { g: app.glaze, level: t, tilt: 0, phase: 0, seed: (Math.random() * 1e6) | 0 };
    showDipPreview(true);
  }
  buzz(6);
  $('#ghost').classList.remove('on');
}
function endContact() {
  if (!contact.active) return;
  contact.active = false; contact.intensity = 0;
  const p = pot.p;
  if (contact.tool === 'dip' && contact.dip) {
    showDipPreview(false);
    if (contact.dip.level < .985) {
      p.dips.push(contact.dip); pot.rasterDip(contact.dip); pot.composite(); Audio.dip(); buzz([8, 30, 8]);
      if (learn('rawGlaze')) setTimeout(() => caption('Raw glaze looks chalky. The kiln brings out its colour.', 5200), 500);
      else caption('');
      nudgeNext();
    } else app.undo.pop();
    contact.dip = null;
  } else if (contact.stroke) {
    const s = contact.stroke; if (s.p.length >= 2) (s.kind === 'carve' ? p.carves : p.brush).push({ g: s.g, w: s.w, p: s.p.map((v) => Math.round(v * 10000) / 10000) });
    contact.stroke = null;
  }
  if (contact.moved < 1.5 && contact.tool !== 'dip' && app.undo.length) {
    // a tap that changed nothing shouldn't fill the undo history
    if (app.undo[app.undo.length - 1] === snapshot()) app.undo.pop();
  }
  flushSurface(true); pot.syncRingsToPiece(); updateUndo(); saveDraft();
}
function markDirty(x0, y0, x1, y1) {
  if (!dirtyRect) dirtyRect = [x0, y0, x1, y1];
  else { dirtyRect[0] = Math.min(dirtyRect[0], x0); dirtyRect[1] = Math.min(dirtyRect[1], y0); dirtyRect[2] = Math.max(dirtyRect[2], x1); dirtyRect[3] = Math.max(dirtyRect[3], y1); }
}
function flushSurface(force) {
  const now = performance.now();
  if (dirtyGeo) { pot.updateGeometry(); dirtyGeo = false; shadowDirty = true; }
  if (dirtyRect && (force || now - lastFlush > 60)) {
    const [x0, y0, x1, y1] = dirtyRect; dirtyRect = null; lastFlush = now;
    pot.composite(clamp(x0 | 0, 0, pot.TW), clamp(y0 | 0, 0, pot.TH), clamp(Math.ceil(x1), 0, pot.TW), clamp(Math.ceil(y1), 0, pot.TH), force);
  }
}
// Called every frame while a finger is on the clay: the wheel keeps turning under it.
function stepContact(dt) {
  if (!contact.active) { contact.intensity = mix(contact.intensity, 0, .2); return; }
  const a = axisCoords(contact.x, contact.y); if (!a) return;
  const p = pot.p, k = .55, rf = mix(contact.rf, a.rf, k), yf = mix(contact.yf, a.yf, k);
  const dR = (rf - contact.rf) * contact.side, dY = yf - contact.yf; contact.rf = rf; contact.yf = yf;
  const speed = Math.hypot(dR, dY) / Math.max(dt, .001);
  contact.moved += Math.hypot(dR, dY) * 4000;
  const tool = contact.tool, tf = clamp(yf / p.H, 0, 1);
  contact.intensity = mix(contact.intensity, clamp(speed * 9 + (app.spin ? .25 : 0), 0, 1), .3);
  if (tool === 'hands' || tool === 'rib') {
    if (app.spin) {
      const H0 = p.H, before = Math.max(...p.R);
      const rows = pot.throwStep(tf, dR, dY, tool);
      app.shaped.up += Math.max(0, p.H - H0); app.shaped.side += Math.abs(Math.max(...p.R) - before) + Math.abs(dR) * .3;
      markDirty(0, rows.y0, pot.TW, rows.y1); dirtyGeo = true;
      throwHints();
    } else {
      const h = pot.hit(rayFrom(contact.x, contact.y));
      if (h && !h.mouth) { pot.dentStep(h.u, h.t, tool === 'rib' ? -.00008 + dR * .4 : -.00016 + dR * .7); dirtyGeo = true; contact.intensity = .5; buzz(4); }
      if (learn('dent')) caption('With the wheel still, your touch leaves a dent. Start the wheel to throw evenly.', 5200);
    }
  } else if (tool === 'needle' || tool === 'brush') {
    const h = pot.hit(rayFrom(contact.x, contact.y));
    if (!h || h.mouth) { if (contact.stroke && contact.stroke.p.length >= 2) commitLiveStroke(); return; }
    let s = contact.stroke;
    if (!s) { s = contact.stroke = { kind: tool === 'needle' ? 'carve' : 'brush', g: app.glaze, w: tool === 'needle' ? 1.1 : 6, p: [] }; }
    const lu = s.p[s.p.length - 2], lt = s.p[s.p.length - 1];
    let du = lu == null ? 1 : Math.abs(h.u - lu); du = Math.min(du, 1 - du);
    if (lu == null || du * pot.TW + Math.abs(h.t - lt) * pot.TH > .9) {
      const from = s.p.length; s.p.push(h.u, h.t);
      if (s.kind === 'carve') pot.strokeCarve(s, from); else pot.strokeBrush(s, from);
      const px = h.u * pot.TW, py = (1 - h.t) * (pot.TH - 1), pad = (s.w * 3 + 4) * pot.TW / 1024;
      const plu = lu == null ? h.u : lu, plt = lt == null ? h.t : lt, ppx = plu * pot.TW, ppy = (1 - plt) * (pot.TH - 1);
      if (Math.abs(px - ppx) > pot.TW / 2) markDirty(0, Math.min(py, ppy) - pad, pot.TW, Math.max(py, ppy) + pad);
      else markDirty(Math.min(px, ppx) - pad, Math.min(py, ppy) - pad, Math.max(px, ppx) + pad, Math.max(py, ppy) + pad);
      contact.moved += 2;
      contact.intensity = Math.max(contact.intensity, app.spin ? .6 : .4);
    }
  } else if (tool === 'dip' && contact.dip) {
    const d = contact.dip; d.level = clamp(yf / p.H, .03, 1);
    const tiltPx = contact.x - contact.sx; d.tilt = clamp(tiltPx / 380, -.45, .45);
    const camAz = Math.atan2(cam.position.x - pot.group.position.x, cam.position.z - pot.group.position.z);
    d.phase = camAz - pot.spin.rotation.y + Math.PI / 2;
    updateDipPreview(d);
  }
  flushSurface(false);
}
function commitLiveStroke() {
  const s = contact.stroke; if (!s) return;
  (s.kind === 'carve' ? pot.p.carves : pot.p.brush).push({ g: s.g, w: s.w, p: s.p.map((v) => Math.round(v * 10000) / 10000) });
  contact.stroke = null;
}
function throwHints() {
  const sh = app.shaped;
  if (sh.up > .006 && learn('pulled')) caption('Now ease the wall in or out to shape it.', 4600);
  else if (sh.side > .012 && app.learned.pulled && learn('widened')) caption('Lovely. The rib smooths, the needle carves.', 4600);
  if (sh.up + sh.side > .03) nudgeNext();
}
function nudgeNext() { const n = $('#nextBtn'); if (n) n.classList.add('ready'); }

// Translucent liquid glaze showing where a dip will reach before you let go.
let dipMesh = null, dipUniforms = null;
function showDipPreview(on) {
  if (on && !dipMesh) {
    dipUniforms = { uN: { value: new THREE.Vector3(0, 1, 0) }, uL: { value: 0 } };
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .18, clearcoat: 1, transparent: true, opacity: .86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, dipUniforms);
      sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
      sh.fragmentShader = 'uniform vec3 uN;uniform float uL;varying vec3 vObj;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (dot(vObj - vec3(0.0, uL, 0.0), uN) < 0.0) discard;');
    };
    dipMesh = new THREE.Mesh(pot.geo, m); dipMesh.scale.setScalar(1.006); dipMesh.renderOrder = 3;
  }
  if (!dipMesh) return;
  if (on) { dipMesh.material.color.set(GLAZES[app.glaze].raw); pot.spin.add(dipMesh); }
  else pot.spin.remove(dipMesh);
}
function updateDipPreview(d) {
  if (!dipUniforms) return;
  dipUniforms.uN.value.set(Math.sin(d.tilt) * Math.sin(d.phase), Math.cos(d.tilt), Math.sin(d.tilt) * Math.cos(d.phase));
  dipUniforms.uL.value = d.level * pot.p.H;
}

// ---------------- dock events
function onDock(e) {
  const b = e.target.closest('button'); if (!b) return;
  Audio.setEnabled(Audio.enabled);
  if (b.dataset.tool) {
    const k = b.dataset.tool; Audio.click();
    if (app.stage === 0) app.tool = k; else app.gtool = k;
    document.querySelectorAll('[data-tool]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const tips = { rib: 'Glide along the wall to smooth it and lift away finger marks.', needle: 'Hold still while it turns to carve a ring. Stop the wheel to draw.', brush: 'Hold still while it turns for a band of glaze. Stop the wheel to paint freely.', dip: 'Drag down the pot to dip it. Sideways tilts the line.', hands: 'Draw upward to raise the clay; in or out to shape the wall.' };
    if (learn('tool-' + k)) caption(tips[k], 5000);
    if ((k === 'brush') && !app.spin) setSpin(true);
    return;
  }
  if (b.dataset.glaze) {
    app.glaze = +b.dataset.glaze; Audio.click();
    document.querySelectorAll('[data-glaze]').forEach((x) => { const on = x === b; x.setAttribute('aria-pressed', String(on)); x.setAttribute('aria-checked', String(on)); });
    caption(GLAZES[app.glaze].name + (app.gtool === 'dip' ? '. Drag down the pot to dip.' : ''), 2200);
    return;
  }
  switch (b.id) {
    case 'wheelBtn': setSpin(!app.spin); break;
    case 'undoBtn': undo(); break;
    case 'clayBtn': {
      checkpoint(); pot.p.clay = (pot.p.clay + 1) % CLAYS.length; store.set('clay', pot.p.clay); pot.composite(); renderDock(); caption(CLAYS[pot.p.clay].name, 1800); saveDraft(); break;
    }
    case 'handleBtn': checkpoint(); pot.p.handle = !pot.p.handle; pot.updateHandle(); b.setAttribute('aria-pressed', String(pot.p.handle)); shadowDirty = true; saveDraft(); break;
    case 'nextBtn': if (app.stage === 0) toGlaze(); else toFire(); break;
    case 'signBtn': signSheet(); break;
    case 'fireBtn': fire(); break;
    case 'skipBtn': if (app.firing) app.firing.skip = true; break;
    case 'openBtn': openKiln(); break;
    case 'outBtn': toKeep(); break;
    case 'turnBtn': flipTarget = flipTarget ? 0 : 1; Audio.click(); renderDock(); if (flipTarget) caption(pot.p.sig.length ? 'Your mark, on the foot.' : 'The foot was wiped clean of glaze so it wouldn\u2019t stick to the kiln shelf.', 4200); break;
    case 'photoBtn': photoSheet(); break;
    case 'keepBtn': keepPiece(); break;
    case 'anotherBtn': case 'ownBtn': makeAnother(); break;
  }
}
function setSpin(on) {
  app.spin = on; const b = $('#wheelBtn');
  if (b) { b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Stop the wheel' : 'Start the wheel'); }
  Audio.click();
}

// ---------------- the making journey
function sitDown() {
  Audio.setEnabled(Audio.enabled);
  const target = pot.p.fired ? 3 : clamp(pot.p.stage, 0, 1);
  if (target === 3) { toKeep(true); return; }
  if (target === 1) pot.setPhase('bisque');
  setStage(-1, { silent: true });
  flyTo('wheel', { dur: 2.6, lift: .25, done: () => { setStage(target); if (target === 0) { setSpin(true); introHint(); } } });
}
function introHint() {
  if (app.learned.pulled) { caption('Touch the clay. The wheel is turning.', 3200); return; }
  setTimeout(() => {
    if (app.stage !== 0 || contact.active) return;
    const p = pot.p, local = new THREE.Vector3(profileR(p.R, .3) + .004, p.H * .25, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(cam.position.x, cam.position.z) + Math.PI / 2);
    const s = local.add(pot.group.position).project(cam), g = $('#ghost'), top = new THREE.Vector3(0, p.H * 1.1, 0).add(pot.group.position).project(cam);
    g.style.left = ((s.x + 1) / 2 * innerWidth) + 'px'; g.style.top = ((1 - s.y) / 2 * innerHeight) + 'px';
    g.style.setProperty('--gy', ((s.y - top.y) / 2 * innerHeight) + 'px');
    g.classList.add('on');
    caption('Touch the clay and draw your hand upward.', 0);
  }, reduceMotion ? 100 : 500);
}
function toGlaze() {
  if (app.stage !== 0) return;
  setSpin(false); $('#ghost').classList.remove('on');
  caption('Drying to leather-hard… then a first, gentle firing.', 2600);
  const steps = reduceMotion ? 1 : 6; let i = 0;
  const tick = () => {
    i++; pot.dry = i / steps; pot.composite();
    if (i < steps) setTimeout(tick, 170);
    else { pot.dry = 0; pot.rasterAll(); pot.setPhase('bisque'); setStage(1); caption(app.learned.rawGlaze ? 'Choose a glaze, then drag down the pot to dip it.' : 'Bisque, ready for glaze. Choose one, then drag down the pot to dip it.', 5200); }
  };
  tick();
}
function toFire() {
  if (app.stage !== 1) return;
  app.spin = false; setStage(2);
  $('#dock').hidden = true; resize();
  doorTarget = 1.75; doorAngle = 1.75;
  flyTo('kiln', { dur: 2.4, swap: () => { S.kilnScene.add(pot.group); pot.group.position.copy(potAnchor.kiln()); pot.spin.rotation.y = 0; potAt = 'kiln'; },
    done: () => { renderDock(); if (!pot.p.dips.length && !pot.p.brush.length) caption('Bare clay is beautiful too.', 3000); else if (learn('sign')) caption('Potters sign the foot before it goes in.', 4200); } });
}
const FIRE_NOTES = [[0, 'Driving off the last water'], [450, 'Quartz shifts at 573°'], [900, 'The glaze begins to melt'], [1180, 'Cone 6 bends'], [-1, 'Cooling slowly. No peeking.']];
function fire() {
  if (app.firing) return;
  app.firing = { phase: 'closing', t: 0, skip: false, swapped: false, ping: 0 };
  doorTarget = 0; renderDock(); Audio.click();
  setTimeout(() => { Audio.clunk(); buzz(18); app.firing.phase = 'firing'; renderDock(); $('#readout').hidden = false; }, reduceMotion ? 50 : 950);
}
function stepFiring(dt) {
  const f = app.firing; if (!f) { heat = mix(heat, 0, dt * .5); S.setHeat(heat, doorTarget > .5); return; }
  if (f.phase === 'firing') {
    f.t += dt * (f.skip ? 6 : 1);
    const T = 10.5, k = clamp(f.t / T, 0, 1);
    let temp; if (k < .62) temp = 20 + 1220 * ease(k / .62); else if (k < .72) temp = 1240; else temp = 1240 - 1080 * easeOut((k - .72) / .28);
    heat = clamp((temp - 450) / 790, 0, 1);
    $('#temp').textContent = Math.round(temp).toLocaleString() + '°';
    const note = k >= .72 ? FIRE_NOTES[4][1] : [...FIRE_NOTES].reverse().find(([v]) => v >= 0 && temp >= v)[1];
    $('#tempNote').textContent = note;
    if (k > .66 && !f.swapped) { f.swapped = true; pot.p.fired = true; pot.setPhase('fired'); pot.group.scale.setScalar(.89); }
    if (k > .75) { f.ping -= dt; if (f.ping < 0) { f.ping = .4 + Math.random() * 1.2; Audio.ping(); } }
    if (k >= 1) { f.phase = 'cooled'; $('#temp').textContent = '160°'; $('#tempNote').textContent = 'Cool enough to open.'; renderDock(); buzz([10, 40, 10]); }
  }
  S.setHeat(heat, doorTarget > .5);
}
function openKiln() {
  const f = app.firing; if (!f) return;
  f.phase = 'opening'; renderDock(); doorTarget = 1.75; Audio.clunk(); $('#readout').hidden = true;
  setTimeout(() => { Audio.chime(); buzz([10, 50, 14]); }, 500);
  flyTo('kilnPeek', { dur: 2.4, lift: .1, done: () => { f.phase = 'open'; renderDock(); saveDraft(); } });
}
function toKeep(direct) {
  app.firing = null; heat = 0;
  rig.az = 0; rig.el = 0; rig.zoom = 1; flipTarget = 0;
  setStage(-1, { silent: true }); document.body.classList.remove('at-arrival');
  const place = () => { S.scene.add(pot.group); pot.spin.rotation.y = 0; potAt = 'keep'; flipAmt = 0; layoutShelf(); pot.group.position.copy(potAnchor.keep()); shadowDirty = true; };
  if (!direct) caption('');
  flyTo('keep', { dur: direct ? 2.6 : 2.4, swap: place, done: () => {
    if (potAt !== 'keep') place(); setStage(3);
    if (!potOnShelf) caption('Too big for the free space on the shelves, so it stays by the wheel for now.', 4600);
    else if (learn('orbit')) caption('On the shelf with the studio\u2019s own pots. Drag to turn it.', 4600);
  } });
  if (direct) place();
}
async function makeAnother() {
  if (!app.readOnly && !app.kept && pot.p.fired) { await keepPiece(true); }
  app.readOnly = false; app.kept = false; app.undo.length = 0; app.redo.length = 0; flipTarget = 0; flipAmt = 0;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  const draft = store.get('draft', null);
  const p = draft && !draft.fired ? (() => { try { return validPiece(draft); } catch { return newPiece(); } })() : newPiece();
  rig.az = rig.el = 0; rig.zoom = 1;
  setStage(-1, { silent: true }); document.body.classList.remove('at-arrival');
  // the finished piece stays on the shelf (now as one of your kept pieces);
  // a fresh lump of clay is centred on the bat
  pot.group.scale.setScalar(1); pot.group.rotation.x = 0; pot.spin.rotation.y = 0; pot.load(p); pot.setPhase(p.stage === 1 ? 'bisque' : 'wet');
  S.scene.add(pot.group); pot.group.position.copy(potAnchor.wheel()); potAt = 'wheel'; S.potAO.material.opacity = .55; potOut = potLift = 0;
  layoutShelf(); shadowDirty = true;
  flyTo('wheel', { dur: 2.2, done: () => { setStage(p.stage === 1 ? 1 : 0); if (app.stage === 0) { setSpin(true); introHint(); } } });
  store.set('draft', p);
}
function goHome() {
  if (app.firing || flight) return;
  endContact(); caption(''); $('#ghost').classList.remove('on');
  setStage(-1, { silent: true }); arrivalText();
  flyTo('arrival', { dur: 2.4, lift: .2 });
}
function onStep(e) {
  const b = e.target.closest('[data-step]'); if (!b || b.disabled) return;
  const n = +b.dataset.step;
  if (n === 0 && app.stage === 1) { checkpoint(); pot.setPhase('wet'); setStage(0); setSpin(true); caption('Back on the wheel. The glaze will wait.', 3000); }
  else if (n === 1 && app.stage === 0) toGlaze();
  else if (n === 2 && app.stage === 1) toFire();
}
function tapArrival(x, y) {
  const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), cam);
  const hit = ray.intersectObjects([S.wheel, pot.group], true)[0], kept = shelfHit(ray.ray);
  if (kept && (!hit || hit.distance > ray.ray.origin.distanceTo(kept.pot.group.position) - .2)) { viewPiece(kept.item.piece, false); return; }
  if (hit) sitDown();
}
function arrivalText() {
  const draft = store.get('draft', null), hasDraft = !!draft && (draft.fired || (draft.stage | 0) > 0 || (draft.rings && draft.rings.some((v) => v)));
  const n = shelfCount;
  $('#beginBtn').textContent = hasDraft ? (draft.fired ? 'Back to your piece' : 'Return to your piece') : 'Sit at the wheel';
  $('#freshBtn').hidden = !hasDraft;
  const day = Math.floor(Date.now() / 864e5);
  $('#arrivalNote').textContent = n ? `Welcome back. ${n === 1 ? 'Your piece is' : n + ' of your pieces are'} on the shelf.` : INVITATIONS[day % INVITATIONS.length];
}
