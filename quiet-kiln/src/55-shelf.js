// The photographed shelves. A finished piece leaves the wheel: out of the kiln it goes
// where the studio keeps its pots, standing on the real boards among the potter's own work,
// and everything you keep stays there, visible from the door each time you come back.
//
// Measured on the supplied images (photo pixels): the top edge of each board (v), its
// visible thickness (t), the underside of the board above (above, 0 = open wall), and the
// stretches of board left free between the photographed pots. k is the photo's scale at
// the shelf (pixels per metre), from the pots already standing there.
const SHELF_PX = {
  wide: { k: 380, pref: [1, 2, 0], shelves: [
    { v: 117, t: 24, above: 20, gaps: [[872, 1019], [1129, 1205], [1256, 1383]] },
    { v: 245, t: 14, above: 141, gaps: [[868, 952], [1282, 1384]] },
    { v: 355, t: 22, above: 259, gaps: [[868, 968], [1268, 1384]] },
  ] },
  portrait: { k: 290, pref: [1, 2, 3, 0], shelves: [
    { v: 432, t: 18, above: 0, gaps: [[447, 508], [760, 797]] },
    { v: 535, t: 15, above: 450, gaps: [[447, 553], [632, 682], [716, 797]] },
    { v: 630, t: 10, above: 550, gaps: [[447, 505], [732, 797]] },
    { v: 712, t: 18, above: 640, gaps: [[447, 516], [626, 655], [724, 797]] },
  ] },
};
const SHELF_DEPTH = .37, SHELF_MAX = 7;
const potHome = new THREE.Vector3(0, WHEEL_TOP + .001, 0);
let potOnShelf = false, potOut = 0, potLift = 0;
let shelfList = [];                      // kept pieces, newest first (from IndexedDB)
const shelfPots = new Map();             // id -> { pot, item, aos }
const shelfWorlds = {};

// A ray through a photo pixel, from the photographer's camera. Its optical axis passes
// through the wheel (cx, cy), not the middle of the image, exactly as applyCrop sets it up.
const _pcam = new THREE.PerspectiveCamera();
function photoCam0(Pq = P) {
  const pc = photoCamera(Pq); _pcam.fov = Pq.vfov; _pcam.aspect = Pq.w / Pq.h; _pcam.near = .02; _pcam.far = 30;
  _pcam.position.copy(pc.pos); _pcam.up.set(0, 1, 0); _pcam.lookAt(pc.target); _pcam.clearViewOffset(); _pcam.updateProjectionMatrix(); _pcam.updateMatrixWorld();
  return _pcam;
}
function photoRay(u, v, Pq = P) {
  const r = new THREE.Raycaster(), x = u - Pq.cx + Pq.w / 2, y = v - Pq.cy + Pq.h / 2;
  r.setFromCamera(new THREE.Vector2(x / Pq.w * 2 - 1, 1 - y / Pq.h * 2), photoCam0(Pq)); return r.ray;
}
// Where a world point lands in the photograph, and the photo's scale there (px per metre).
function photoProject(w, Pq = P) {
  const c = photoCam0(Pq), q = w.clone().project(c), f = (Pq.h / 2) / Math.tan(Pq.vfov * Math.PI / 360);
  const d = w.clone().sub(c.position).dot(c.getWorldDirection(new THREE.Vector3()));
  return { u: (q.x + 1) / 2 * Pq.w + Pq.cx - Pq.w / 2, v: (1 - q.y) / 2 * Pq.h + Pq.cy - Pq.h / 2, k: f / d };
}
function shelfWorld(Pq = P) {
  if (shelfWorlds[Pq.key]) return shelfWorlds[Pq.key];
  const D = SHELF_PX[Pq.key], f = (Pq.h / 2) / Math.tan(Pq.vfov * Math.PI / 360), c = photoCamera(Pq);
  const zf = c.pos.z - f / D.k;          // the plane of the boards' front edges
  const at = (u, v) => { const r = photoRay(u, v, Pq), s = (zf - r.origin.z) / r.direction.z; return r.origin.clone().addScaledVector(r.direction, s); };
  const shelves = D.shelves.map((s) => {
    const mid = (s.gaps[0][0] + s.gaps[s.gaps.length - 1][1]) / 2, top = at(mid, s.v).y;
    return {
      y: top, yb: at(mid, s.v + s.t).y, clear: s.above ? at(mid, s.above).y - top : 1,
      x0: at(s.gaps[0][0] - 8, s.v).x, x1: at(s.gaps[s.gaps.length - 1][1] + 8, s.v).x,
      gaps: s.gaps.map(([a, b]) => [at(a, s.v).x, at(b, s.v).x]),
    };
  });
  return (shelfWorlds[Pq.key] = { zf, shelves, pref: D.pref });
}

// The boards themselves are only in the photograph, so they are given an invisible body
// here: it writes depth and nothing else, and hides what stands behind it, as wood does.
// The same planes catch soft shadow and contact darkness on the boards and the wall.
function buildShelfBodies() {
  if (S.shelfBodies) { S.scene.remove(S.shelfBodies); S.shelfBodies.traverse((o) => o.geometry && o.geometry.dispose()); }
  const g = new THREE.Group(), W = shelfWorld(), hide = new THREE.MeshBasicMaterial({ colorWrite: false });
  const catchMat = new THREE.ShadowMaterial({ color: 0x2c1a10, opacity: .34, depthWrite: false });
  for (const s of W.shelves) {
    const w = s.x1 - s.x0, h = Math.max(.012, s.y - s.yb);
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, SHELF_DEPTH), hide);
    board.position.set((s.x0 + s.x1) / 2, s.y - h / 2, W.zf - SHELF_DEPTH / 2); board.renderOrder = -500; g.add(board);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(w, SHELF_DEPTH), catchMat);
    top.rotation.x = -Math.PI / 2; top.position.set(board.position.x, s.y + .0008, board.position.z); top.receiveShadow = true; top.renderOrder = 1; g.add(top);
  }
  S.shelfBodies = g; S.scene.add(g);
}

// Soft contact shading for a piece standing on a board: under its foot, and on the wall
// just behind it (the light in the photograph comes from the window on the left).
function contactShade(R, H) {
  const o = new THREE.Group();
  const under = blob(R * 3.1, R * 2.2, .5); under.position.y = .0012; o.add(under);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.9, H * 1.5), new THREE.MeshBasicMaterial({ map: BLOB, transparent: true, opacity: .26, depthWrite: false, color: 0x000000 }));
  wall.position.set(R * .5, H * .45, -SHELF_DEPTH + .012); wall.renderOrder = 1; o.add(wall);
  o.userData.wall = wall; return o;
}
let curShade = null;

// The shelves stand back from the window, in softer, dimmer light than the wheel (the wall
// beside the boards is several times darker than the sunlit wall in the photograph). The
// amount is set by eye against the photographed pots standing on the same boards.
const SHELF_LIGHT = new THREE.Color(.74, .69, .64), FULL_LIGHT = new THREE.Color(1, 1, 1);
function shelfLight(q, on) { for (const m of [q.mat, q.innerMat, q.baseMat]) m.color.copy(on ? SHELF_LIGHT : FULL_LIGHT); if (q.handleMesh) q.handleMesh.material.color.copy(on ? SHELF_LIGHT : FULL_LIGHT); }
const potSize = (q) => ({ R: Math.max(...q.p.R) * q.group.scale.x + (q.p.handle ? .03 : 0), H: q.p.H * q.group.scale.y });

// Lay out the shelf: the piece you are looking at first, on the board nearest eye level,
// then the pieces you kept, newest first, wherever they genuinely fit. Nothing is ever
// scaled or squeezed: a piece too tall or too wide for the free board waits elsewhere.
function layoutShelf() {
  if (!S || !pot) return;
  const W = shelfWorld(), slots = [];
  for (const i of W.pref) { const s = W.shelves[i]; for (const [a, b] of s.gaps) slots.push({ s, a, b, used: [] }); }
  const place = (R, H) => {
    for (const g of slots) {
      if (H > g.s.clear - .012) continue;
      const need = g.used.reduce((t, r) => t + r * 2 + .02, 0) + R * 2 + .02;
      if (need <= g.b - g.a) { g.used.push(R); return { g, i: g.used.length - 1, R }; }
    }
    return null;
  };
  // Newest first, so the piece you just made keeps its place once it is kept.
  const showCur = potAt === 'keep', want = [];
  let cur = null;
  const list = shelfList.slice(0, SHELF_MAX + 1);
  if (showCur && !list.some((it) => it.id === pot.p.id)) { const z = potSize(pot); cur = place(z.R, z.H); }
  for (const it of list) {
    if (it.id === pot.p.id) { if (showCur) { const z = potSize(pot); cur = place(z.R, z.H); } continue; }
    let e = shelfPots.get(it.id);
    if (!e) {
      const q = new Pot({ tw: 256, th: 128, seg: 48, rows: 40 });
      try { const p = validPiece(it.piece); p.fired = true; q.load(p); q.setPhase('fired'); } catch { continue; }
      q.group.scale.setScalar(.89); q.group.userData.shelfId = it.id; shelfLight(q, true);
      e = { pot: q, item: it }; shelfPots.set(it.id, e);
    }
    const z = potSize(e.pot), at = place(z.R, z.H);
    e.slot = at; if (at) want.push(e);
  }
  potOnShelf = !!cur;
  // spread each board's pieces evenly across its free stretch
  for (const g of slots) {
    if (!g.used.length) continue;
    const tot = g.used.reduce((t, r) => t + r * 2, 0), gap = (g.b - g.a - tot) / (g.used.length + 1);
    let x = g.a + gap; g.xs = g.used.map((r) => { const c = x + r; x += r * 2 + gap; return c; });
  }
  const xFor = (hit) => hit.g.xs[hit.i];
  const zFor = (R) => W.zf - Math.max(R, .05) - .015;
  // the current piece
  if (cur) {
    const z = potSize(pot); potHome.set(xFor(cur), cur.g.s.y + .0006, zFor(cur.R));
    if (curShade) S.scene.remove(curShade);
    curShade = contactShade(z.R, z.H); curShade.position.set(potHome.x, cur.g.s.y, W.zf); curShade.children[0].position.z = potHome.z - W.zf; S.scene.add(curShade);
  } else {
    potHome.set(0, WHEEL_TOP + .001, 0);
    if (curShade) { S.scene.remove(curShade); curShade = null; }
  }
  // the kept pieces
  for (const [id, e] of shelfPots) {
    const keep = want.includes(e);
    if (!keep) { S.scene.remove(e.pot.group); if (e.shade) S.scene.remove(e.shade); if (!list.some((it) => it.id === id && id !== pot.p.id)) { disposePot(e.pot); shelfPots.delete(id); } continue; }
    const R = e.slot.R, x = xFor(e.slot), y = e.slot.g.s.y + .0006, z = zFor(R);
    e.pot.group.position.set(x, y, z); e.pot.spin.rotation.y = (parseInt(id.slice(-3), 36) || 0) % 628 / 100;
    if (e.shade) S.scene.remove(e.shade);
    const zs = potSize(e.pot); e.shade = contactShade(zs.R, zs.H); e.shade.position.set(x, e.slot.g.s.y, W.zf); e.shade.children[0].position.z = z - W.zf;
    S.scene.add(e.pot.group, e.shade);
  }
  if (potAt === 'keep') { pot.group.position.copy(potHome); }
  shelfLight(pot, potOnShelf && potAt === 'keep');
  frameSun(); shadowDirty = true; needsRender = true;
}
function disposePot(q) {
  q.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  for (const m of [q.mat, q.innerMat, q.baseMat]) m.dispose();
  for (const t of [q.colorT, q.bumpT, q.rmT, q.innerT, q.innerRmT, q.baseT]) t.dispose();
  if (q.handleMesh) q.handleMesh.material.dispose();
}
// Point the sun's shadow camera at whatever is being looked at.
function frameSun() {
  if (potAt === 'keep' && potOnShelf) S.setSunFrame(new THREE.Vector3(potHome.x, potHome.y + .12, potHome.z), .42);
  else S.setSunFrame(new THREE.Vector3(0, .15, 0), .45);
}
// What a tap at the door can land on: a kept piece on the boards.
function shelfHit(ray) {
  const objs = [...shelfPots.values()].filter((e) => e.pot.group.parent).map((e) => e.pot.group);
  const h = new THREE.Raycaster(ray.origin, ray.direction).intersectObjects(objs, true)[0];
  if (!h) return null;
  let o = h.object; while (o && !o.userData.shelfId) o = o.parent;
  return o ? shelfPots.get(o.userData.shelfId) : null;
}
