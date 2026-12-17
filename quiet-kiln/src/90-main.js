// Boot and the frame loop.
function soundIcon() {
  const on = Audio.enabled;
  $('#soundBtn').innerHTML = icon(on ? 'sound' : 'mute'); $('#soundBtn').setAttribute('aria-label', on ? 'Sound on. Tap to mute.' : 'Sound off. Tap to turn on.'); $('#soundBtn').setAttribute('aria-pressed', String(on));
  $('#arrivalSound').textContent = on ? 'Sound on' : 'Sound off';
}
const TEST = /[?&]test\b/.test(location.search);
function frame(now) {
  const dt = Math.min(TEST ? .2 : .05, (now - clock.last) / 1000); clock.last = now; clock.t += dt;
  stepContact(dt);
  stepPot(dt);
  stepFiring(dt);
  stepCamera(dt);
  S.timeU.value = clock.t;
  Audio.tick(dt, { spin: spinSpeed > .1, contact: contact.intensity, tool: contact.tool, heat });
  if (recorder) recorder(now);
  if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
  renderer.render(activeScene, cam);
  adaptQuality(dt, now);
  requestAnimationFrame(frame);
}
async function boot() {
  if (!initRenderer()) { $('#nogl').hidden = false; document.body.classList.remove('is-loading'); $('#arrival').hidden = true; return; }
  await Promise.all([loadGrain(), loadWetClay()]);
  S = buildStudio(renderer, Q); activeScene = S.scene;
  await Promise.all([S.photos.wide.ready, S.photos.portrait.ready]);
  Audio.setNight(false);
  pot = new Pot({ tw: Q.tex[0], th: Q.tex[1], seg: Q.seg });
  S.scene.add(pot.group);
  pot.group.position.copy(potAnchor.wheel());
  // Restore whatever was on the wheel last time, so nothing is lost on a phone.
  let start = newPiece(); const draft = store.get('draft', null);
  if (draft) { try { start = validPiece(draft); } catch {} }
  pot.load(start);
  if (start.fired) { pot.setPhase('fired'); pot.group.scale.setScalar(.89); pot.group.position.copy(potAnchor.keep()); potAt = 'keep'; S.potAO.material.opacity = .5; }
  else pot.setPhase(start.stage === 1 ? 'bisque' : 'wet');
  env = captureEnvironment(renderer, S); S.scene.environment = env;
  kilnEnv = kilnEnvironment(renderer, S); S.kilnScene.environment = kilnEnv;
  await refreshShelfPieces();
  P = innerWidth / innerHeight < .88 ? PHOTOS.portrait : PHOTOS.wide; S.setPhoto(P); buildShelfBodies(); layoutShelf();
  resize(); Object.assign(crop, poseFor('arrival')); soundIcon(); arrivalText();
  window.addEventListener('resize', resize);
  const c = $('#gl');
  c.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  c.addEventListener('wheel', onWheel, { passive: false }); c.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  $('#dock').addEventListener('click', onDock);
  $('#steps').addEventListener('click', onStep);
  $('#beginBtn').onclick = sitDown;
  $('#freshBtn').onclick = () => { if (confirm('Start again with fresh clay? The piece you were working on will be set aside.')) { store.del('draft'); pot.load(newPiece()); pot.group.scale.setScalar(1); pot.group.position.copy(potAnchor.wheel()); potAt = 'wheel'; S.potAO.material.opacity = .55; pot.setPhase('wet'); app.undo.length = 0; shadowDirty = true; arrivalText(); sitDown(); } };
  $('#homeBtn').onclick = goHome;
  $('#soundBtn').onclick = $('#arrivalSound').onclick = () => { Audio.setEnabled(!Audio.enabled); soundIcon(); };
  $('#shelfBtn').innerHTML = icon('shelf'); $('#shelfBtn').onclick = shelfSheet;
  $('#sheetWrap').addEventListener('pointerdown', (e) => { if (e.target === e.currentTarget) closeSheet(); });
  $('#importInput').onchange = (e) => { const f = e.target.files[0]; if (f) importFile(f); e.target.value = ''; };
  $('#pieceName').addEventListener('change', (e) => { pot.p.name = e.target.value.trim().slice(0, 48) || pot.p.name; e.target.value = pot.p.name; if (app.kept) dbPut({ id: pot.p.id, kept: new Date().toISOString(), piece: clonePiece(pot.p), thumb: renderShot(360, 450, false).toDataURL('image/jpeg', .8) }).catch(() => {}); else saveDraft(); });
  $('#pieceName').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!$('#sheetWrap').hidden) closeSheet(); else if (e.target.blur) e.target.blur(); return; }
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (!$('#sheetWrap').hidden) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    if (e.code === 'Space' && app.stage >= 0 && app.stage <= 1 && e.target === document.body) { e.preventDefault(); setSpin(!app.spin); }
    if (e.key === 'Enter' && app.stage < 0 && e.target === document.body) sitDown();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { endContact(); saveDraft(); } });
  window.addEventListener('pagehide', () => { pot.syncRingsToPiece(); if (!app.readOnly && !app.kept) store.set('draft', pot.p); });
  setStage(-1, { silent: true });
  if (/[?&]calib\b/.test(location.search)) {
    const pts = Array.from({ length: 129 }, (_, i) => new THREE.Vector3(Math.cos(i / 64 * Math.PI) * BAT_R, .0005, Math.sin(i / 64 * Math.PI) * BAT_R));
    const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xff0000, depthTest: false })); ring.renderOrder = 99; S.scene.add(ring);
  }
  if (TEST) window.__qk = {
    app, get view() { return view; }, get flight() { return !!flight; }, get firing() { return app.firing && app.firing.phase; }, piece: () => pot.p, camPos: () => cam.position.toArray().concat([crop.z, crop.fx, crop.fy]), link: () => shareLink(pot.p),
    shelfScreen: () => [...shelfPots.values()].filter((e) => e.pot.group.parent).map((e) => { const v = e.pot.group.position.clone().add(new THREE.Vector3(0, e.pot.p.H * .4, 0)).project(cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }),
    shelf: () => ({ potAt, potOnShelf, flipAmt: +flipAmt.toFixed(2), pos: pot.group.position.toArray().map((v) => +v.toFixed(3)), rotx: +pot.group.rotation.x.toFixed(2), ids: [...shelfPots.keys()], list: shelfList.map((i) => i.id), cur: pot.p.id, px: (({ u, v }) => [Math.round(u), Math.round(v)])(photoProject(potHome)), home: potHome.toArray().map((v) => +v.toFixed(3)), kept: [...shelfPots.values()].filter((e) => e.pot.group.parent).map((e) => e.pot.group.position.toArray().map((v) => +v.toFixed(3))) }),
    // screen point on the pot's wall at height fraction t (side +1 = right of axis)
    at(t, side = 1, out = 0) {
      const p = pot.p, s = pot.group.scale.x, r = profileR(p.R, t) * s + out, right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize();
      const v = pot.group.position.clone().add(new THREE.Vector3(0, p.H * s * t, 0)).addScaledVector(right, r * side).project(cam);
      return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
    },
  };
  requestAnimationFrame((t) => { clock.last = t; requestAnimationFrame(frame); setTimeout(() => document.body.classList.remove('is-loading'), 120); });
  if (location.hash.startsWith('#piece=')) {
    try { const p = await readLink(location.hash); viewPiece(p, true); toast('Someone made this for you to see.'); }
    catch { toast('This link could not be opened.'); }
  }
}
boot();
