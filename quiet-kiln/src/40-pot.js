// The pot: genuinely editable geometry plus a painted surface.
// Shape = a radius profile R[] over height H, a wall thickness, and small
// hand-made dents. Surface = relief (throwing rings, carving), glaze coats,
// clay grain. Everything is stored as small, replayable data so undo, saving
// and sharing never need pixels.
const PN = 72;            // profile samples
const POT_MAX_H = .34, POT_MIN_H = .03, POT_MAX_R = .185;

function newPiece() {
  const R = Array.from({ length: PN }, (_, i) => { const t = i / (PN - 1); return .066 + .006 * Math.sin(Math.PI * t * .9) - .004 * t * t + .003 * Math.exp(-t * 30); });
  return {
    v: 2, id: 'qk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), created: new Date().toISOString(),
    name: '', maker: store.get('maker', ''), clay: store.get('clay', 1), H: .088, wall: .0115, R,
    dents: [], rings: [], carves: [], dips: [], brush: [], handle: false, sig: [], fired: false, stage: 0,
  };
}
function clonePiece(p) { return JSON.parse(JSON.stringify(p)); }
function validPiece(raw) {
  if (!raw || !Array.isArray(raw.R) || raw.R.length !== PN || raw.R.some((x) => !Number.isFinite(x))) throw new Error('This file is not a Quiet Kiln piece.');
  const p = Object.assign(newPiece(), raw);
  p.R = raw.R.map((r) => clamp(r, .006, POT_MAX_R)); p.H = clamp(+p.H || .09, POT_MIN_H, POT_MAX_H); p.wall = clamp(+p.wall || .01, .0035, .022);
  p.clay = clamp(p.clay | 0, 0, CLAYS.length - 1);
  const arr = (a, n) => (Array.isArray(a) ? a.slice(0, n) : []);
  p.dents = arr(p.dents, 80).filter((d) => Array.isArray(d) && d.length === 4 && d.every(Number.isFinite));
  p.rings = arr(p.rings, 512).map((v) => (Number.isFinite(v) ? clamp(v, -1, 1) : 0));
  p.carves = arr(p.carves, 400).filter((c) => c && Array.isArray(c.p) && c.p.every(Number.isFinite));
  p.brush = arr(p.brush, 400).filter((c) => c && Array.isArray(c.p) && c.p.every(Number.isFinite) && GLAZES[c.g]);
  p.dips = arr(p.dips, 40).filter((d) => d && GLAZES[d.g] && [d.level, d.tilt, d.phase].every(Number.isFinite));
  p.sig = arr(p.sig, 60).filter((s) => Array.isArray(s) && s.every(Number.isFinite));
  p.name = String(p.name || '').slice(0, 48); p.maker = String(p.maker || '').slice(0, 40);
  p.handle = !!p.handle; p.fired = !!p.fired; p.stage = clamp(p.stage | 0, 0, 3);
  return p;
}
// Profile radius at normalised height t (linear between dense samples).
function profileR(R, t) { const x = clamp(t, 0, 1) * (PN - 1), i = Math.min(PN - 2, Math.floor(x)), f = x - i; return R[i] + (R[i + 1] - R[i]) * f; }
function wallAt(p, t) { return p.wall * (1 + .7 * (1 - t) * (1 - t)); }

class Pot {
  constructor(opts = {}) {
    this.TW = opts.tw || 1024; this.TH = opts.th || 512; this.S = opts.seg || 128; this.GN = opts.rows || 96;
    this.p = newPiece(); this.phase = 'wet';
    this.group = new THREE.Group();     // positioned in the room
    this.spin = new THREE.Group(); this.group.add(this.spin);
    this.build();
    this.setupSurface();
  }
  // ---------- geometry
  build() {
    const S = this.S, GN = this.GN, LIP = 7, cols = S + 1;
    this.vOuter = 0; this.vLip = GN * cols; this.vInner = this.vLip + LIP * cols; this.vCenter = this.vInner + GN * cols;
    const nv = this.vCenter + 1;
    this.pos = new Float32Array(nv * 3); this.uv = new Float32Array(nv * 2); this.col = new Float32Array(nv * 3);
    const idx = [];
    const strip = (a, b, flip) => { for (let j = 0; j < S; j++) { const v = a + j, w = b + j; if (flip) idx.push(v, w + 1, v + 1, v, w, w + 1); else idx.push(v, v + 1, w + 1, v, w + 1, w); } };
    for (let i = 0; i < GN - 1; i++) strip(this.vOuter + i * cols, this.vOuter + (i + 1) * cols);
    strip(this.vOuter + (GN - 1) * cols, this.vLip);
    for (let k = 0; k < LIP - 1; k++) strip(this.vLip + k * cols, this.vLip + (k + 1) * cols);
    strip(this.vLip + (LIP - 1) * cols, this.vInner + (GN - 1) * cols);
    const outerCount = idx.length;
    for (let i = GN - 1; i > 0; i--) strip(this.vInner + i * cols, this.vInner + (i - 1) * cols);
    for (let j = 0; j < S; j++) idx.push(this.vInner + j + 1, this.vInner + j, this.vCenter);
    this.LIP = LIP;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.setIndex(idx); g.addGroup(0, outerCount, 0); g.addGroup(outerCount, idx.length - outerCount, 1);
    this.geo = g;
    // underside: its own disk so the maker's mark can be drawn on it
    this.baseGeo = new THREE.CircleGeometry(1, S); this.baseGeo.rotateX(Math.PI / 2);
    this.basePos0 = this.baseGeo.attributes.position.array.slice();
  }
  dentAt(t, u, Rt) {
    let r = 0; const H = this.p.H;
    for (const [du0, dt0, amt, size] of this.p.dents) {
      let du = Math.abs(u - du0); du = Math.min(du, 1 - du);
      const dx = du * TAU * Rt, dy = (t - dt0) * H, d2 = (dx * dx + dy * dy) / (size * size);
      if (d2 < 9) r += amt * Math.exp(-d2);
    }
    return r;
  }
  updateGeometry() {
    const p = this.p, S = this.S, GN = this.GN, cols = S + 1, pos = this.pos, uv = this.uv, col = this.col, H = p.H, seed = this.seedPhase || 0;
    const sinT = this.sinT || (this.sinT = Float32Array.from({ length: cols }, (_, j) => Math.sin(j / S * TAU)));
    const cosT = this.cosT || (this.cosT = Float32Array.from({ length: cols }, (_, j) => Math.cos(j / S * TAU)));
    const hasD = p.dents.length > 0;
    // A thrown pot is never perfectly true: a whisper of wobble that grows toward the rim.
    const wob = (t, j) => .00035 * Math.sin(j / S * TAU * 2 + seed + t * 3) * t + .00022 * Math.sin(j / S * TAU * 3 + seed * 1.7) * t * t;
    const outerR = (t, j) => { const Rt = profileR(p.R, t); return Rt + wob(t, j) + (hasD ? this.dentAt(t, j / S, Rt) : 0); };
    const floorY = Math.max(.005, p.wall * 1.35);
    const openness = clamp(profileR(p.R, 1) / Math.max(...p.R), .1, 1);
    for (let i = 0; i < GN; i++) {
      const t = i / (GN - 1), y = t * H, baseFlare = .0012 * Math.exp(-y / .0025);
      for (let j = 0; j <= S; j++) {
        const k = this.vOuter + i * cols + j, r = outerR(t, j) + baseFlare;
        pos[k * 3] = r * sinT[j]; pos[k * 3 + 1] = y; pos[k * 3 + 2] = r * cosT[j];
        uv[k * 2] = j / S; uv[k * 2 + 1] = t;
        const ao = .72 + .28 * smooth(0, .012, y); col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = ao;
        // inner wall
        const yi = floorY + (H - floorY) * t, ti = yi / H, w = wallAt(p, ti);
        let ri = Math.max(.002, outerR(ti, j) - w);
        ri *= mix(.55, 1, smooth(0, .22, t)) ** .5;
        const ki = this.vInner + i * cols + j;
        pos[ki * 3] = ri * sinT[j]; pos[ki * 3 + 1] = yi; pos[ki * 3 + 2] = ri * cosT[j];
        uv[ki * 2] = j / S; uv[ki * 2 + 1] = t;
        const deep = mix(.3 + .35 * openness, 1, Math.pow(t, .8 - .4 * openness)); col[ki * 3] = col[ki * 3 + 1] = col[ki * 3 + 2] = deep;
      }
    }
    // Rounded lip joining outer and inner walls.
    for (let k = 0; k < this.LIP; k++) {
      const a = (k + 1) / (this.LIP + 1) * Math.PI;
      for (let j = 0; j <= S; j++) {
        const o = this.vOuter + (GN - 1) * cols + j, n = this.vInner + (GN - 1) * cols + j;
        const ro = Math.hypot(pos[o * 3], pos[o * 3 + 2]), ri = Math.hypot(pos[n * 3], pos[n * 3 + 2]);
        const rc = (ro + ri) / 2, rw = (ro - ri) / 2, r = rc + Math.cos(a) * rw, y = H + Math.sin(a) * Math.min(rw * .95, .006);
        const v = this.vLip + k * cols + j;
        pos[v * 3] = r * sinT[j]; pos[v * 3 + 1] = y; pos[v * 3 + 2] = r * cosT[j]; uv[v * 2] = j / S; uv[v * 2 + 1] = 1;
        col[v * 3] = col[v * 3 + 1] = col[v * 3 + 2] = 1;
      }
    }
    const c = this.vCenter; pos[c * 3] = 0; pos[c * 3 + 1] = floorY; pos[c * 3 + 2] = 0; uv[c * 2] = .5; uv[c * 2 + 1] = 0; col[c * 3] = col[c * 3 + 1] = col[c * 3 + 2] = .3 + .35 * openness;
    const g = this.geo; g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true; g.attributes.color.needsUpdate = true;
    g.computeVertexNormals();
    // Weld the seam normals so the pot has no visible vertical line.
    const nrm = g.attributes.normal.array;
    const weld = (a, b) => { for (let q = 0; q < 3; q++) { const m = (nrm[a * 3 + q] + nrm[b * 3 + q]) / 2; nrm[a * 3 + q] = nrm[b * 3 + q] = m; } };
    for (let i = 0; i < GN; i++) { weld(this.vOuter + i * cols, this.vOuter + i * cols + S); weld(this.vInner + i * cols, this.vInner + i * cols + S); }
    for (let k = 0; k < this.LIP; k++) weld(this.vLip + k * cols, this.vLip + k * cols + S);
    g.attributes.normal.needsUpdate = true;
    g.computeBoundingSphere();
    // underside follows the foot
    const bp = this.baseGeo.attributes.position.array, b0 = this.basePos0;
    for (let v = 0; v < bp.length / 3; v++) {
      const x = b0[v * 3], z = b0[v * 3 + 2], rr = Math.hypot(x, z);
      if (rr < 1e-6) { bp[v * 3] = bp[v * 3 + 2] = 0; bp[v * 3 + 1] = 0; continue; }
      const j = Math.round(((Math.atan2(x, z) / TAU) + 1) % 1 * S) % cols, r = outerR(0, j) + .0012;
      bp[v * 3] = x * r; bp[v * 3 + 1] = 0; bp[v * 3 + 2] = z * r;
    }
    this.baseGeo.attributes.position.needsUpdate = true; this.baseGeo.computeBoundingSphere();
    if (this.onShape) this.onShape();
  }
  // ---------- surface
  setupSurface() {
    const TW = this.TW, TH = this.TH, n = TW * TH;
    this.colorC = canvas(TW, TH); this.bumpC = canvas(TW, TH); this.rmC = canvas(TW, TH);
    this.colorX = this.colorC.getContext('2d'); this.bumpX = this.bumpC.getContext('2d'); this.rmX = this.rmC.getContext('2d');
    this.colorI = this.colorX.createImageData(TW, TH); this.bumpI = this.bumpX.createImageData(TW, TH); this.rmI = this.rmX.createImageData(TW, TH);
    for (let i = 3; i < n * 4; i += 4) { this.colorI.data[i] = 255; this.bumpI.data[i] = 255; this.rmI.data[i] = 255; }
    this.colorT = canvasTex(this.colorC); this.bumpT = canvasTex(this.bumpC, false); this.rmT = canvasTex(this.rmC, false);
    for (const t of [this.colorT, this.bumpT, this.rmT]) t.wrapS = THREE.RepeatWrapping;
    this.carve = new Float32Array(n); this.rings = new Float32Array(TH);
    this.thick = new Map();
    this.innerC = canvas(256, 128); this.innerX = this.innerC.getContext('2d'); this.innerI = this.innerX.createImageData(256, 128); this.innerT = canvasTex(this.innerC); this.innerT.wrapS = THREE.RepeatWrapping;
    this.innerRmC = canvas(256, 128); this.innerRmX = this.innerRmC.getContext('2d'); this.innerRmI = this.innerRmX.createImageData(256, 128); this.innerRmT = canvasTex(this.innerRmC, false); this.innerRmT.wrapS = THREE.RepeatWrapping;
    this.baseC = canvas(256); this.baseT = canvasTex(this.baseC);
    this.mat = new THREE.MeshPhysicalMaterial({ map: this.colorT, bumpMap: this.bumpT, bumpScale: 1.6, roughnessMap: this.rmT, roughness: 1, clearcoatMap: this.rmT, clearcoat: 1, clearcoatRoughness: .22, ior: 1.5, specularIntensity: .7, vertexColors: true, envMapIntensity: .9 });
    this.innerMat = new THREE.MeshPhysicalMaterial({ map: this.innerT, roughnessMap: this.innerRmT, roughness: 1, clearcoatMap: this.innerRmT, clearcoat: 1, clearcoatRoughness: .25, vertexColors: true, envMapIntensity: .7, side: THREE.FrontSide });
    this.baseMat = new THREE.MeshStandardMaterial({ map: this.baseT, roughness: .85 });
    this.mesh = new THREE.Mesh(this.geo, [this.mat, this.innerMat]); this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.base = new THREE.Mesh(this.baseGeo, this.baseMat); this.base.receiveShadow = true;
    this.spin.add(this.mesh, this.base);
    this.handleMesh = null;
    // Per-pixel grain from a photographed clay tile, plus slow mottling and iron specks.
    this.grain = new Float32Array(n); this.mottle = new Float32Array(n); this.speck = new Uint8Array(n); this.wetIdx = new Int32Array(n);
    const tile = GRAIN_TILE, tw = tile ? tile.w : 1;
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const i = y * TW + x, u = x / TW, v = y / TH;
      const g = tile ? tile.v[((y * 512 / TH * 2) % 512 | 0) * tw + ((x * 512 / TW * 2) % 512 | 0)] : 0;
      if (WET_TILE) { const W = WET_TILE.w, pp = (q, n) => { q %= 2 * n; return q < n ? q : 2 * n - 1 - q; }; this.wetIdx[i] = pp(y * W / TH * .55 | 0, W) * W + pp(x * W * 3 / TW | 0, W); }
      this.grain[i] = g * .8 + (hash2(x, y, 5) - .5) * .5;
      this.mottle[i] = fbm(u, v * .5, 6, 77, 3);
      const h = hash2(x, y, 913);
      this.speck[i] = h < .0065 ? 1 + (hash2(x, y, 17) < .3 ? 1 : 0) : 0;
    }
  }
  glazeArr(g) { let a = this.thick.get(g); if (!a) { a = new Float32Array(this.TW * this.TH); this.thick.set(g, a); } return a; }
  // Replay every recorded mark into the relief and glaze buffers.
  rasterAll() {
    const p = this.p; this.carve.fill(0); this.thick.forEach((a) => a.fill(0));
    this.rings.fill(0); for (let y = 0; y < this.TH; y++) this.rings[y] = p.rings[Math.round(y / (this.TH - 1) * 511)] || 0;
    for (const c of p.carves) this.strokeCarve(c, 0);
    for (const d of p.dips) this.rasterDip(d);
    for (const b of p.brush) this.strokeBrush(b, 0);
  }
  syncRingsToPiece() { const out = new Array(512); for (let k = 0; k < 512; k++) out[k] = Math.round(this.rings[Math.round(k / 511 * (this.TH - 1))] * 1000) / 1000; this.p.rings = out; }
  stamp(arr, cx, cy, r, fn) {
    const TW = this.TW, TH = this.TH, R = Math.ceil(r * 2.6);
    for (let dy = -R; dy <= R; dy++) {
      const y = cy + dy | 0; if (y < 0 || y >= TH) continue;
      for (let dx = -R; dx <= R; dx++) {
        const x = (((cx + dx | 0) % TW) + TW) % TW, d = Math.hypot(x - cx - Math.round((x - cx) / TW) * TW, y - cy) / r;
        if (d < 2.6) fn(y * TW + x, d);
      }
    }
  }
  // stroke points are [u,t,u,t,...]; `from` lets live strokes draw only the new part
  strokeCarve(c, from) {
    const TW = this.TW, TH = this.TH, r = (c.w || 1) * TW / 1024 * 1.6, depth = 1;
    const each = (x, y) => this.stamp(this.carve, x, y, r, (i, d) => {
      const groove = -depth * Math.exp(-d * d * 1.6), burr = .22 * Math.exp(-((d - 1.55) ** 2) * 5);
      const v = d < 1.2 ? Math.min(this.carve[i], groove) : Math.max(this.carve[i], Math.min(burr, .3));
      this.carve[i] = v;
    });
    this.walk(c.p, from, each);
  }
  strokeBrush(b, from) {
    const arr = this.glazeArr(b.g), r = (b.w || 6) * this.TW / 1024;
    this.walk(b.p, from, (x, y) => this.stamp(arr, x, y, r, (i, d) => { arr[i] = Math.min(2.2, arr[i] + .085 * Math.exp(-d * d * 1.3)); }), r * .5);
  }
  walk(pts, from, each, spacing = .8) {
    const TW = this.TW, TH = this.TH, px = (k) => pts[k] * TW, py = (k) => (1 - pts[k + 1]) * (TH - 1);
    if (from === 0 && pts.length >= 2) each(px(0), py(0));
    for (let k = Math.max(2, from); k + 1 < pts.length; k += 2) {
      let x0 = px(k - 2), y0 = py(k - 2), x1 = px(k), y1 = py(k);
      if (Math.abs(x1 - x0) > TW / 2) x0 += x1 > x0 ? TW : -TW;
      const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / spacing));
      for (let s = 1; s <= n; s++) each(mix(x0, x1, s / n), mix(y0, y1, s / n));
    }
  }
  rasterDip(d) {
    const p = this.p, TW = this.TW, TH = this.TH, arr = this.glazeArr(d.g), H = p.H, r = rng(d.seed || 1);
    const nx = Math.sin(d.tilt) * Math.sin(d.phase), ny = Math.cos(d.tilt), nz = Math.sin(d.tilt) * Math.cos(d.phase), level = d.level * H;
    const drips = []; for (let k = 0; k < 7 + r() * 8; k++) drips.push([r(), .004 + r() * .012, .0025 + r() * .003]);
    for (let y = 0; y < TH; y++) {
      const t = 1 - y / (TH - 1), Rt = profileR(p.R, t), hy = t * H - level;
      for (let x = 0; x < TW; x++) {
        const u = x / TW, th = u * TAU, sx = Rt * Math.sin(th), sz = Rt * Math.cos(th);
        let s = sx * nx + hy * ny + sz * nz;
        s += .0011 * vnoise(u * 28, t * 3, 28, d.seed | 0) + .0005 * vnoise(u * 90, t * 9, 90, (d.seed | 0) + 3);
        let a = smooth(-.0005, .0005, s) + .4 * Math.exp(-(((s - .0012) / .0013) ** 2)) * (s > -.001 ? 1 : 0);
        for (const [du, len, w] of drips) {
          let dd = Math.abs(u - du); dd = Math.min(dd, 1 - dd) * TAU * Rt;
          if (dd < w && s < 0 && s > -len) a = Math.max(a, (1 - dd / w) * (1 + s / len) * .9);
        }
        if (a > 0) arr[y * TW + x] = Math.min(2.6, arr[y * TW + x] + a);
      }
    }
  }
  // Re-colour the surface for the current phase: wet clay, bisque with raw glaze, or fired.
  composite(x0 = 0, y0 = 0, x1 = this.TW, y1 = this.TH, uploadInner = true) {
    const TW = this.TW, TH = this.TH, p = this.p, clay = CLAYS[p.clay], phase = this.phase;
    const C = this.colorI.data, B = this.bumpI.data, M = this.rmI.data;
    const cw = toLin(clay.wet), cb = toLin(clay.bisque), cf = toLin(clay.fired), cs = toLin(clay.speckCol);
    const dry = phase === 'wet' ? (this.dry || 0) : 0, base = phase === 'wet' ? lin3(cw, cb, dry) : phase === 'bisque' ? cb : cf;
    const used = [...this.thick.keys()].filter((g) => p.dips.some((d) => d.g === g) || p.brush.some((b) => b.g === g));
    const G = used.map((g) => ({ a: this.thick.get(g), d: GLAZES[g], raw: toLin(GLAZES[g].raw), thin: toLin(GLAZES[g].thin), thick: toLin(GLAZES[g].thick) }));
    const showGlaze = phase !== 'wet' && G.length > 0;
    const grainAmt = clay.grain * (phase === 'wet' ? (WET_TILE ? .35 : 1.1) : 1.5);
    // Wet clay is the supplied photograph of wet clay, tinted for the other clay bodies.
    const WT = phase === 'wet' && WET_TILE, wt = WT ? [cw[0] / WET_TILE.mean[0], cw[1] / WET_TILE.mean[1], cw[2] / WET_TILE.mean[2]] : null, WD = WT ? WET_TILE.d : null;
    for (let y = y0; y < y1; y++) {
      const t = 1 - y / (TH - 1), ring = this.rings[y], rim = smooth(.965, 1, t), foot = smooth(.025, .05, t);
      for (let x = x0; x < x1; x++) {
        const i = y * TW + x, o = i * 4, gr = this.grain[i], mo = this.mottle[i];
        let rel = ring + this.carve[i];
        let r = base[0], g = base[1], b = base[2];
        if (WT) { const j = this.wetIdx[i] * 3, M = WET_TILE.mean; r = mix((M[0] + (LIN[WD[j]] - M[0]) * .7) * wt[0], cb[0], dry); g = mix((M[1] + (LIN[WD[j + 1]] - M[1]) * .7) * wt[1], cb[1], dry); b = mix((M[2] + (LIN[WD[j + 2]] - M[2]) * .7) * wt[2], cb[2], dry); }
        const f = 1 + gr * grainAmt + mo * .05; r *= f; g *= f; b *= f;
        if (this.speck[i] && clay.speck) { const sp = this.speck[i] === 2 ? .75 : .45; r = mix(r, cs[0], sp); g = mix(g, cs[1], sp); b = mix(b, cs[2], sp); }
        let rough, cc;
        if (phase === 'wet') {
          const wetDark = (1 + Math.min(0, ring) * .16) * (1 + Math.min(0, this.carve[i]) * .38) * (1 + Math.max(0, this.carve[i]) * .25); r *= wetDark; g *= wetDark; b *= wetDark;
          rough = mix(.34 + gr * .06 + mo * .04 - Math.max(0, -rel) * .05, .9, dry); cc = (.5 + mo * .1) * (1 - dry);
        } else {
          rough = phase === 'fired' ? clay.firedRough + gr * .05 : .9 + gr * .04; cc = 0;
          if (phase === 'bisque' && this.carve[i] < 0) { const dk = 1 + this.carve[i] * .22; r *= dk; g *= dk; b *= dk; }
          if (phase === 'fired' && (rel < 0)) { const dk = 1 + rel * .1; r *= dk; g *= dk; b *= dk; }
        }
        if (showGlaze) {
          let T = 0; for (let q = 0; q < G.length; q++) T += G[q].a[i];
          T *= foot;
          if (T > .002) {
            let wr = 0, wg = 0, wb = 0, tr = 0, tg = 0, tb = 0, kk = 0, gl = 0, ccg = 0, re = 0;
            const rawMode = phase === 'bisque';
            for (let q = 0; q < G.length; q++) {
              const w = G[q].a[i] / (T / foot || 1); if (w <= 0) continue; const gd = G[q];
              if (rawMode) { wr += gd.raw[0] * w; wg += gd.raw[1] * w; wb += gd.raw[2] * w; }
              else { wr += gd.thin[0] * w; wg += gd.thin[1] * w; wb += gd.thin[2] * w; tr += gd.thick[0] * w; tg += gd.thick[1] * w; tb += gd.thick[2] * w; }
              kk += gd.d.k * w; gl += gd.d.gloss * w; ccg += gd.d.cc * w; re += gd.d.react * w;
            }
            if (rawMode) {
              const op = 1 - Math.exp(-5 * T), pw = 1 + gr * .03 + (hash2(x, y, 4) - .5) * .05;
              r = mix(r, wr * pw, op); g = mix(g, wg * pw, op); b = mix(b, wb * pw, op);
              rough = mix(rough, .97, op); rel = rel * (1 - .3 * op) + T * .25;
            } else {
              // Glaze moves in the kiln: it pools in grooves and breaks thin over ridges and the rim.
              const pool = Math.max(0, -rel), brk = Math.max(0, rel) + rim * .9;
              let Te = T * (1 + 1.5 * pool - 1.7 * brk) * (1 + mo * re * .35);
              if (Te < 0) Te = 0;
              const op = 1 - Math.exp(-kk * Te), dm = smooth(.2, 1.7, Te), mult = 1 + re * .16 * mo + gr * .015;
              const gr0 = mix(wr, tr, dm) * mult, gg0 = mix(wg, tg, dm) * mult, gb0 = mix(wb, tb, dm) * mult;
              r = mix(r, gr0, op); g = mix(g, gg0, op); b = mix(b, gb0, op);
              if (this.speck[i] && clay.speck) { const sp = .5 * (1 - op * .35); r = mix(r, cs[0], sp); g = mix(g, cs[1], sp); b = mix(b, cs[2], sp); }
              rough = mix(rough, gl + mo * re * .06 + Math.abs(gr) * .02, op); cc = ccg * op;
              rel = rel * (1 - .65 * op);
            }
          }
        }
        C[o] = toSRGB(r); C[o + 1] = toSRGB(g); C[o + 2] = toSRGB(b);
        const bv = 128 + rel * 44 + gr * (phase === 'fired' ? 4 : 7);
        B[o] = B[o + 1] = B[o + 2] = bv < 0 ? 0 : bv > 255 ? 255 : bv;
        M[o] = clamp(cc, 0, 1) * 255; M[o + 1] = clamp(rough, .04, 1) * 255; M[o + 2] = 0;
      }
    }
    const w = x1 - x0, h = y1 - y0;
    this.colorX.putImageData(this.colorI, 0, 0, x0, y0, w, h); this.bumpX.putImageData(this.bumpI, 0, 0, x0, y0, w, h); this.rmX.putImageData(this.rmI, 0, 0, x0, y0, w, h);
    this.colorT.needsUpdate = this.bumpT.needsUpdate = this.rmT.needsUpdate = true;
    this.mat.clearcoatRoughness = phase === 'wet' ? .3 : .06;
    this.mat.bumpScale = phase === 'fired' ? 1.1 : 1.6;
    if (uploadInner) { this.compositeInner(); this.drawBase(); this.updateHandle(); }
  }
  compositeInner() {
    const p = this.p, clay = CLAYS[p.clay], phase = this.phase, D = this.innerI.data, M = this.innerRmI.data;
    const base = toLin(phase === 'wet' ? clay.wet : phase === 'bisque' ? clay.bisque : clay.fired);
    const first = phase !== 'wet' && p.dips.length ? GLAZES[p.dips[0].g] : null;
    const raw = first && toLin(first.raw), thin = first && toLin(first.thin), thick = first && toLin(first.thick);
    for (let y = 0; y < 128; y++) {
      const t = 1 - y / 127;
      for (let x = 0; x < 256; x++) {
        const o = (y * 256 + x) * 4, gi = (y * 4 % this.TH) * this.TW + (x * 4 % this.TW), gr = this.grain[gi], mo = this.mottle[gi];
        const f = 1 + gr * clay.grain * 1.3 + mo * .05;
        let r = base[0] * f, g = base[1] * f, b = base[2] * f, rough = phase === 'wet' ? .36 : phase === 'fired' ? clay.firedRough : .9, cc = phase === 'wet' ? .45 : 0;
        if (first) {
          if (phase === 'bisque') { r = raw[0]; g = raw[1]; b = raw[2]; rough = .97; }
          else {
            const Te = 1.15 * (1 + 1.4 * smooth(.2, 0, t) - .9 * smooth(.96, 1, t)) * (1 + mo * first.react * .3), op = 1 - Math.exp(-first.k * Te), dm = smooth(.2, 1.7, Te);
            r = mix(r, mix(thin[0], thick[0], dm), op); g = mix(g, mix(thin[1], thick[1], dm), op); b = mix(b, mix(thin[2], thick[2], dm), op);
            rough = mix(rough, first.gloss, op); cc = first.cc * op;
          }
        }
        D[o] = toSRGB(r); D[o + 1] = toSRGB(g); D[o + 2] = toSRGB(b); D[o + 3] = 255;
        M[o] = cc * 255; M[o + 1] = rough * 255; M[o + 2] = 0; M[o + 3] = 255;
      }
    }
    this.innerX.putImageData(this.innerI, 0, 0); this.innerRmX.putImageData(this.innerRmI, 0, 0);
    this.innerT.needsUpdate = this.innerRmT.needsUpdate = true;
  }
  // The foot: unglazed (it was wiped before firing), trimmed rings, maker's mark.
  drawBase() {
    const p = this.p, clay = CLAYS[p.clay], x = this.baseC.getContext('2d'), c = this.phase === 'wet' ? clay.wet : this.phase === 'bisque' ? clay.bisque : clay.fired;
    x.fillStyle = c; x.fillRect(0, 0, 256, 256);
    const rr = rng(p.created.length * 31 + 7);
    for (let i = 0; i < 1800; i++) { x.fillStyle = rr() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(40,25,15,.06)'; x.fillRect(rr() * 256, rr() * 256, 1 + rr() * 2, 1 + rr() * 2); }
    if (this.phase !== 'wet') {
      x.lineWidth = 1; for (let r = 40; r < 126; r += 3 + rr() * 4) { x.strokeStyle = `rgba(${rr() > .5 ? '255,250,240' : '50,32,20'},${.06 + rr() * .07})`; x.beginPath(); x.arc(128, 128, r, 0, TAU); x.stroke(); }
      x.strokeStyle = 'rgba(40,26,18,.22)'; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 112, 0, TAU); x.stroke();
    }
    if (p.sig.length) {
      x.lineCap = x.lineJoin = 'round';
      for (const pass of [[1.2, 1.2, 'rgba(255,248,236,.35)', 3.2], [0, 0, 'rgba(52,32,20,.78)', 3.6]]) {
        x.strokeStyle = pass[2]; x.lineWidth = pass[3];
        for (const s of p.sig) { x.beginPath(); for (let k = 0; k + 1 < s.length; k += 2) { const px = s[k] * 256 + pass[0], py = s[k + 1] * 256 + pass[1]; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
      }
    }
    this.baseT.needsUpdate = true;
    // underside UVs map the unit disk to the texture
    const uv = this.baseGeo.attributes.uv; if (!this._baseUV) { for (let v = 0; v < uv.count; v++) { const px = this.basePos0[v * 3], pz = this.basePos0[v * 3 + 2]; uv.setXY(v, .5 + px * .5, .5 - pz * .5); } uv.needsUpdate = true; this._baseUV = true; }
  }
  // A pulled handle: glazed with whatever covers the pot where it attaches.
  updateHandle() {
    if (this.handleMesh) { this.spin.remove(this.handleMesh); this.handleMesh.geometry.dispose(); this.handleMesh.material.dispose(); this.handleMesh = null; }
    const p = this.p; if (!p.handle) return;
    const t1 = .8, t2 = .3, r1 = profileR(p.R, t1), r2 = profileR(p.R, t2), H = p.H, reach = clamp(H * .42, .028, .07);
    const pts = [[r1 - .004, t1 * H], [r1 + reach * .7, t1 * H + .008], [Math.max(r1, r2) + reach, (t1 + t2) / 2 * H + .004], [r2 + reach * .55, t2 * H - .004], [r2 - .004, t2 * H]].map(([x, y]) => new THREE.Vector3(x, y, 0));
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, clamp(H * .05, .0045, .009), 12, false);
    geo.scale(1, 1, 1.5);
    const sx = Math.round(.25 * this.TW), sy = Math.round((1 - .55) * (this.TH - 1)), o = (sy * this.TW + sx) * 4, C = this.colorI.data, M = this.rmI.data;
    const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setStyle(`rgb(${C[o]},${C[o + 1]},${C[o + 2]})`), roughness: M[o + 1] / 255, clearcoat: M[o] / 255, clearcoatRoughness: .1 });
    const m = new THREE.Mesh(geo, mat); m.rotation.y = Math.PI / 2; m.castShadow = m.receiveShadow = true;
    this.handleMesh = m; this.spin.add(m);
  }
  setPhase(ph) { this.phase = ph; this.composite(); }
  load(piece) { this.p = piece; this.seedPhase = (parseInt(piece.id.slice(-4), 36) || 1) % 100; this.rasterAll(); this.updateGeometry(); this.composite(); }

  // ---------- picking without triangle tests: march the ray against the lathe profile.
  hit(rayWorld) {
    const inv = this._inv || (this._inv = new THREE.Matrix4()); inv.copy(this.spin.matrixWorld).invert();
    const o = rayWorld.origin.clone().applyMatrix4(inv), d = rayWorld.direction.clone().transformDirection(inv);
    const p = this.p, H = p.H, maxR = Math.max(...p.R) + .006;
    const a = d.x * d.x + d.z * d.z, b = 2 * (o.x * d.x + o.z * d.z), c = o.x * o.x + o.z * o.z - maxR * maxR, disc = b * b - 4 * a * c;
    if (a < 1e-9 || disc < 0) return null;
    const s0 = Math.max(0, (-b - Math.sqrt(disc)) / (2 * a)), s1 = (-b + Math.sqrt(disc)) / (2 * a);
    const steps = 90; let prev = null;
    for (let k = 0; k <= steps; k++) {
      const s = mix(s0, s1, k / steps), y = o.y + d.y * s;
      if (y < -.002 || y > H + .004) { prev = null; continue; }
      const r = Math.hypot(o.x + d.x * s, o.z + d.z * s), inside = r <= profileR(p.R, y / H) + .0006;
      if (inside) {
        let lo = prev ?? s, hi = s;
        for (let q = 0; q < 8; q++) { const m = (lo + hi) / 2, ym = o.y + d.y * m; if (Math.hypot(o.x + d.x * m, o.z + d.z * m) <= profileR(p.R, ym / H)) hi = m; else lo = m; }
        const P = o.clone().addScaledVector(d, hi), t = clamp(P.y / H, 0, 1), rr = Math.hypot(P.x, P.z);
        const mouth = t > .985 && rr < profileR(p.R, 1) - wallAt(p, 1) * .8;
        return { t, u: ((Math.atan2(P.x, P.z) / TAU) + 1) % 1, local: P, mouth };
      }
      prev = s;
    }
    return null;
  }
  // ---------- throwing (axisymmetric, wheel turning)
  throwStep(tf, dR, dY, tool, rowHint) {
    const p = this.p, H = p.H, N = PN;
    const sig = clamp((tool === 'rib' ? .009 : .017) / H, .035, .4);
    const w = (i) => Math.exp(-.5 * ((i / (N - 1) - tf) / sig) ** 2);
    dR = clamp(dR, -.0035, .0035);
    if (tool === 'rib') {
      for (let it = 0; it < 2; it++) { const R = p.R.slice(); for (let i = 1; i < N - 1; i++) { const wi = w(i); if (wi > .01) p.R[i] = mix(R[i], (R[i - 1] + 2 * R[i] + R[i + 1]) / 4, .55 * wi); } }
      for (let i = 0; i < N; i++) p.R[i] += dR * .7 * w(i);
    } else {
      for (let i = 0; i < N; i++) p.R[i] += dR * w(i);
    }
    // Lifting the clay: the wall above your fingers stretches up and thins.
    const tg = clamp(tf, 0, .98), yg = tg * H;
    let lift = 0;
    if (dY > 0 && tool === 'hands' && tf < .97) lift = Math.min(dY, .004) * .55 * (1 - smooth(.85, .97, tf) * .7);
    if (dY < 0 && tf > .8) lift = dY * .75;
    if (lift) {
      const newH = clamp(H + lift, POT_MIN_H, POT_MAX_H);
      if (Math.abs(newH - H) > 1e-6) {
        const R0 = p.R.slice(), thin = Math.pow((H - yg + .001) / (newH - yg + .001), .32);
        for (let i = 0; i < N; i++) {
          const y = i / (N - 1) * newH; let src, f = 1;
          if (y <= yg) src = y; else { src = yg + (y - yg) * (H - yg) / (newH - yg); f = mix(1, thin, smooth(yg, yg + .012, y)); }
          p.R[i] = profileR(R0, src / H) * f;
        }
        if (dY > 0) for (let i = 0; i < N; i++) p.R[i] -= dY * .12 * w(i);
        p.wall = clamp(p.wall * Math.pow(H / newH, .3), .0038, .02);
        p.H = newH;
      }
    }
    this.constrain();
    // Finger ridges: the throwing rings potters leave behind (a rib wipes them away).
    const TH = this.TH, row = Math.round((1 - clamp(tf, 0, 1)) * (TH - 1)), band = Math.max(4, Math.round(.006 / (p.H / TH)));
    const period = Math.max(5, .0042 / (p.H / TH));
    for (let y = row - band * 2; y <= row + band * 2; y++) {
      if (y < 0 || y >= TH) continue;
      const fall = Math.exp(-(((y - row) / band) ** 2));
      if (tool === 'rib') this.rings[y] *= 1 - .22 * fall;
      else this.rings[y] = clamp(this.rings[y] + Math.sin(y / period * TAU) * .05 * fall * (Math.abs(dY) * 400 + .15), -.55, .55);
    }
    return { y0: Math.max(0, row - band * 2), y1: Math.min(TH, row + band * 2 + 1) };
  }
  constrain() {
    const p = this.p, N = PN;
    for (let i = 0; i < N; i++) p.R[i] = clamp(p.R[i], wallAt(p, i / (N - 1)) + .0045, POT_MAX_R);
    const maxStep = .07 * p.H / N * 6 + .002;
    for (let pass = 0; pass < 2; pass++) for (let i = 1; i < N; i++) { const d = p.R[i] - p.R[i - 1]; if (Math.abs(d) > maxStep) p.R[i] = p.R[i - 1] + Math.sign(d) * maxStep; }
    p.R[0] = Math.min(p.R[0], p.R[1] + .002, BAT_R - .012);   // the foot stays on the bat
  }
  // Wheel stopped: a hand presses a soft dent (or pinches it outward).
  dentStep(u, t, push) {
    const p = this.p, size = .011;
    let d = p.dents.find(([du, dt]) => { const a = Math.abs(du - u); return Math.min(a, 1 - a) * TAU * profileR(p.R, t) < .006 && Math.abs(dt - t) * p.H < .006; });
    if (!d) { if (p.dents.length >= 80) p.dents.shift(); d = [u, t, 0, size]; p.dents.push(d); }
    d[2] = clamp(d[2] + push, -.016, .014);
  }
  // ---------- serialise for sharing / saving thumbnails
  shelfMaterial() { return this.mat; }
}

// Decoded once: luminance of the photographed clay tile, normalised to -1..1.
let GRAIN_TILE = null, WET_TILE = null;
async function loadWetClay() {
  try {
    const im = new Image(); im.src = WET_CLAY; await im.decode();
    const W = im.naturalWidth, c = canvas(W, W), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const src = x.getImageData(0, 0, W, W).data, d = new Uint8Array(W * W * 3), mean = [0, 0, 0];
    for (let i = 0, j = 0; i < W * W; i++, j += 3) { d[j] = src[i * 4]; d[j + 1] = src[i * 4 + 1]; d[j + 2] = src[i * 4 + 2]; for (let q = 0; q < 3; q++) mean[q] += LIN[d[j + q]]; }
    for (let q = 0; q < 3; q++) mean[q] /= W * W;
    WET_TILE = { w: W, d, mean };
    // terracotta is the clay in the photograph: its wet colour is the photo's own
    CLAYS[1].wet = '#' + mean.map((v) => Math.round(toSRGB(v)).toString(16).padStart(2, '0')).join('');
  } catch { WET_TILE = null; }
}
async function loadGrain() {
  try {
    const im = new Image(); im.src = CLAY_GRAIN; await im.decode();
    const c = canvas(512), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 512, 512);
    const d = x.getImageData(0, 0, 512, 512).data, v = new Float32Array(512 * 512); let mean = 0;
    for (let i = 0; i < v.length; i++) { v[i] = d[i * 4]; mean += v[i]; } mean /= v.length;
    let sd = 0; for (let i = 0; i < v.length; i++) sd += (v[i] - mean) ** 2; sd = Math.sqrt(sd / v.length) || 1;
    for (let i = 0; i < v.length; i++) v[i] = clamp((v[i] - mean) / sd / 2.5, -1, 1);
    GRAIN_TILE = { w: 512, v };
  } catch { GRAIN_TILE = null; }
}
