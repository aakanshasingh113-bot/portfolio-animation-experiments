// Signing, photographing, keeping, sharing.
let sheetClose = null;
function openSheet(html, onClose) {
  const w = $('#sheetWrap'), s = $('#sheet');
  s.innerHTML = '<button class="close-x" aria-label="Close">×</button>' + html; w.hidden = false; sheetClose = onClose || null;
  s.querySelector('.close-x').onclick = closeSheet;
  const f = s.querySelector('button.btn,input'); if (f && !isTouch) f.focus({ preventScroll: true });
}
function closeSheet() { if ($('#sheetWrap').hidden) return; $('#sheetWrap').hidden = true; const f = sheetClose; sheetClose = null; f && f(); }

// ---- maker's mark on the foot
function signSheet() {
  const p = pot.p; let strokes = p.sig.map((s) => s.slice()), cur = null;
  openSheet(`<h2 id="sheetTitle">Your mark</h2><p>Draw a signature, initials or a small symbol. It will be on the foot of this piece, under the glaze line.</p>
    <canvas id="sigPad" class="sig-pad" width="600" height="600" aria-label="Drawing area for your mark"></canvas>
    <label class="field">Name for the label (optional)<input type="text" id="makerIn" maxlength="40" value="${esc(p.maker)}" autocomplete="name"></label>
    <div class="row-btns"><button class="btn ghost" id="sigClear">Clear</button><button class="btn primary" id="sigDone">Done</button></div>`);
  const c = $('#sigPad'), x = c.getContext('2d');
  const draw = () => {
    x.clearRect(0, 0, 600, 600); x.save(); x.beginPath(); x.arc(300, 300, 296, 0, TAU); x.clip();
    x.drawImage(pot.baseC, 0, 0, 600, 600);
    x.lineCap = x.lineJoin = 'round'; x.strokeStyle = 'rgba(52,32,20,.85)'; x.lineWidth = 8.4;
    for (const s of strokes) { x.beginPath(); for (let k = 0; k + 1 < s.length; k += 2) k ? x.lineTo(s[k] * 600, s[k + 1] * 600) : x.moveTo(s[k] * 600, s[k + 1] * 600); x.stroke(); }
    x.restore();
  };
  const pt = (e) => { const r = c.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)]; };
  const old = p.sig; p.sig = []; pot.drawBase(); draw();
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); cur = pt(e); strokes.push(cur); draw(); };
  c.onpointermove = (e) => { if (!cur) return; const q = pt(e); if (Math.hypot(q[0] - cur[cur.length - 2], q[1] - cur[cur.length - 1]) > .004) { cur.push(...q); draw(); } };
  c.onpointerup = c.onpointercancel = () => { cur = null; };
  $('#sigClear').onclick = () => { strokes = []; draw(); };
  let done = false;
  $('#sigDone').onclick = () => {
    done = true; checkpoint();
    p.sig = strokes.filter((s) => s.length >= 4).slice(0, 60).map((s) => s.map((v) => Math.round(v * 1000) / 1000));
    p.maker = $('#makerIn').value.trim().slice(0, 40); store.set('maker', p.maker);
    pot.drawBase(); closeSheet(); renderDock(); saveDraft();
    if (p.sig.length) caption('Signed. Now it is unmistakably yours.', 3000);
  };
  sheetClose = () => { if (!done) { p.sig = old; pot.drawBase(); } };
}

// ---- photography: a real render of this room at full resolution
const FORMATS = { portrait: [1080, 1350, '4:5'], story: [1080, 1920, '9:16'], square: [1080, 1080, '1:1'] };
let photoFmt = 'portrait', photoLabel = true;
function renderShot(w, h, label = photoLabel) {
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  // frame the piece for this format in the same photograph, then put the live view back
  const saved = { ...crop }, hot = PHOTO_VIEWS.has(view);
  if (hot) {
    const sc = pot.group.scale.x, k = photoProject(pot.group.position.clone().add(new THREE.Vector3(0, pot.p.H * sc * .5, 0))).k * Math.max(w / P.w, h / P.h), H = pot.p.H * sc + .045, Wd = Math.max(...pot.p.R) * 2 * sc + .05;
    const z = clamp(Math.min(h * .5 / (H * k), w * .66 / (Wd * k)), 1, 6);
    applyCrop({ ...crop, z, ax: .5, ay: .5, blur: clamp((z - 1.6) * .85, 0, 2.6) }, w, h);
  } else { cam.aspect = w / h; cam.clearViewOffset(); cam.updateProjectionMatrix(); }
  renderer.shadowMap.needsUpdate = true; renderer.render(activeScene, cam);
  const out = canvas(w, h), x = out.getContext('2d'); x.drawImage(renderer.domElement, 0, 0, w, h);
  if (label) {
    const p = pot.p, g = x.createLinearGradient(0, h * .72, 0, h); g.addColorStop(0, 'rgba(20,14,10,0)'); g.addColorStop(1, 'rgba(20,14,10,.55)'); x.fillStyle = g; x.fillRect(0, h * .7, w, h * .3);
    const m = w * .07; x.fillStyle = '#fbf6ee'; x.textBaseline = 'alphabetic';
    x.font = `400 ${Math.round(w * .052)}px "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif`; x.fillText(p.name || 'Untitled', m, h - m - w * .055);
    x.globalAlpha = .78; x.font = `500 ${Math.round(w * .019)}px system-ui,-apple-system,"Segoe UI",Arial,sans-serif`;
    const glz = [...new Set([...p.dips.map((d) => d.g), ...p.brush.map((b) => b.g)])].map((i) => GLAZES[i].name).join(' & ') || 'Unglazed';
    const line = [CLAYS[p.clay].name, glz, p.maker ? 'by ' + p.maker : '', new Date(p.created).getFullYear()].filter(Boolean).join('  ·  ').toUpperCase();
    if (x.letterSpacing !== undefined) x.letterSpacing = '2px';
    x.fillText(line, m, h - m); x.globalAlpha = .55; x.textAlign = 'right'; x.fillText('THE QUIET KILN', w - m, h - m); x.globalAlpha = 1; x.textAlign = 'left';
  }
  renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false); Object.assign(crop, saved);
  if (hot) applyCrop(crop); else applyFree();
  needsRender = true;
  return out;
}
const fileName = (ext) => (pot.p.name || 'quiet-kiln-piece').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.' + ext;
function download(blob, name) { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
function photoSheet() {
  Audio.shutter();
  const canShareFiles = !!(navigator.canShare && navigator.share);
  const canVideo = typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;
  const linkable = /^https?:$/.test(location.protocol);
  openSheet(`<h2 id="sheetTitle">A photograph</h2>
    <img id="shot" class="preview" alt="A photograph of your piece in the studio">
    <div class="seg" role="group" aria-label="Format">${Object.entries(FORMATS).map(([k, v]) => `<button data-fmt="${k}" aria-pressed="${k === photoFmt}">${v[2]}</button>`).join('')}</div>
    <label class="check"><input type="checkbox" id="labelIn" ${photoLabel ? 'checked' : ''}> Add a small label with its name</label>
    <button class="btn primary" id="saveShot">${canShareFiles ? 'Share photo' : 'Save photo'}</button>
    ${canShareFiles ? '<button class="btn ghost" id="dlShot">Save to device</button>' : ''}
    <div class="small-links">${canVideo ? '<button id="videoBtn">Make a turntable video</button>' : ''}${linkable && !app.readOnly ? '<button id="linkBtn">Copy a link to this piece</button>' : ''}</div>`);
  const refresh = () => { const [w, h] = FORMATS[photoFmt]; $('#shot').src = renderShot(Math.round(w / 2.4), Math.round(h / 2.4)).toDataURL('image/jpeg', .86); };
  refresh();
  $('#sheet').querySelectorAll('[data-fmt]').forEach((b) => (b.onclick = () => { photoFmt = b.dataset.fmt; $('#sheet').querySelectorAll('[data-fmt]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); refresh(); }));
  $('#labelIn').onchange = (e) => { photoLabel = e.target.checked; refresh(); };
  const blob = () => new Promise((res) => { const [w, h] = FORMATS[photoFmt]; renderShot(w, h).toBlob(res, 'image/jpeg', .93); });
  $('#saveShot').onclick = async () => {
    const b = await blob(); if (!b) { toast('This browser could not make the image.'); return; }
    const f = new File([b], fileName('jpg'), { type: 'image/jpeg' });
    if (canShareFiles && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: pot.p.name }); } catch (e) { if (e.name !== 'AbortError') download(b, f.name); } }
    else { download(b, f.name); toast('Photo saved.'); }
  };
  if ($('#dlShot')) $('#dlShot').onclick = async () => { const b = await blob(); if (b) { download(b, fileName('jpg')); toast('Photo saved.'); } };
  if ($('#videoBtn')) $('#videoBtn').onclick = () => recordTurntable($('#videoBtn'));
  if ($('#linkBtn')) $('#linkBtn').onclick = async () => { try { const url = await shareLink(pot.p); await navigator.clipboard.writeText(url); toast('Link copied. Anyone with it can turn your piece in their hands.'); } catch { toast('Could not copy the link here.'); } };
}
// Six seconds, one slow turn. Records the real renderer.
function recordTurntable(btn) {
  const [w, h] = [720, 900], out = canvas(w, h), x = out.getContext('2d');
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'], type = types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  let rec; const stream = out.captureStream(30), chunks = [];
  try { rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 6e6 } : {}); } catch { toast('Video is not available in this browser.'); return; }
  btn.disabled = true; btn.textContent = 'Recording… 6 s';
  const start = performance.now(), rot0 = pot.spin.rotation.y;
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    stream.getTracks().forEach((t) => t.stop()); recorder = null; btn.disabled = false; btn.textContent = 'Make a turntable video';
    const mt = rec.mimeType || type || 'video/webm', b = new Blob(chunks, { type: mt }), f = fileName(mt.includes('mp4') ? 'mp4' : 'webm');
    const file = new File([b], f, { type: mt });
    if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(() => download(b, f)); else { download(b, f); toast('Video saved.'); }
  };
  rec.start();
  recorder = (now) => {
    const k = clamp((now - start) / 6000, 0, 1);
    pot.spin.rotation.y = rot0 + ease(k) * TAU;
    x.drawImage(renderShot(w, h), 0, 0);
    if (k >= 1) { pot.spin.rotation.y = rot0; recorder = null; rec.stop(); }
  };
}
let recorder = null;

// ---- keeping: IndexedDB, with the piece also placed on the studio shelf
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => { const r = indexedDB.open('quiet-kiln', 1); r.onupgradeneeded = () => r.result.createObjectStore('pieces', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return dbp;
}
async function dbAll() { const d = await db(); return new Promise((res, rej) => { const r = d.transaction('pieces').objectStore('pieces').getAll(); r.onsuccess = () => res(r.result.sort((a, b) => b.kept.localeCompare(a.kept))); r.onerror = () => rej(r.error); }); }
async function dbPut(v) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('pieces', 'readwrite'); t.objectStore('pieces').put(v); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function dbDel(id) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('pieces', 'readwrite'); t.objectStore('pieces').delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
let shelfCount = 0;
async function keepPiece(quiet) {
  if (app.kept) { if (!quiet) shelfSheet(); return; }
  pot.syncRingsToPiece(); pot.p.name = $('#pieceName').value.trim() || pot.p.name;
  const thumb = renderShot(360, 450, false).toDataURL('image/jpeg', .8);
  try { await dbPut({ id: pot.p.id, kept: new Date().toISOString(), piece: clonePiece(pot.p), thumb }); }
  catch { toast('This browser will not store pieces. Use “Back up” on the shelf to keep a file.'); return; }
  app.kept = true; store.del('draft'); if (!quiet) renderDock(); buzz(12);
  await refreshShelfPieces();
  if (!quiet) caption(shelfCount > 1 ? 'Kept, with the others on your shelf.' : 'Kept. It will wait for you on your shelf.', 3600);
  else toast('Kept on your shelf.');
}
// How many pieces are kept on this device (the photographed shelves hold the studio's own work).
async function refreshShelfPieces() {
  let list = []; try { list = await dbAll(); } catch {}
  shelfCount = list.length; shelfList = list; layoutShelf();
}
async function shelfSheet() {
  let list = []; try { list = await dbAll(); } catch { list = null; }
  openSheet(`<h2 id="sheetTitle">Your shelf</h2>
    ${list === null ? '<p>This browser is not allowing pieces to be stored. You can still restore a backup file.</p>' : list.length ? '<p>Everything you have kept on this device. The newest stand on the studio shelf; tap one there to pick it up.</p>' : '<p>Nothing here yet. The first piece you keep will stand on the studio shelf.</p>'}
    <div class="shelf-grid">${(list || []).map((it) => `<article class="shelf-item"><img alt="" src="${esc(it.thumb)}"><div><strong>${esc(it.piece.name || 'Untitled')}</strong><small>${esc(new Date(it.kept).toLocaleDateString())}</small></div><div class="acts"><button data-view="${esc(it.id)}">View</button><button data-del="${esc(it.id)}" aria-label="Remove ${esc(it.piece.name)}">Remove</button></div></article>`).join('')}</div>
    ${view !== 'arrival' && !app.firing && list && list.length ? '<button class="btn ghost" id="toStudio">Stand up and see them on the shelf</button>' : ''}
    <div class="small-links"><button id="backupBtn" ${list && list.length ? '' : 'hidden'}>Back up all pieces</button><button id="restoreBtn">Restore from a backup</button></div>`);
  $('#sheet').querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => { const it = list.find((x) => x.id === b.dataset.view); closeSheet(); viewPiece(it.piece, false); }));
  $('#sheet').querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => { const it = list.find((x) => x.id === b.dataset.del); if (!confirm(`Remove “${it.piece.name}” from your shelf? This can't be undone.`)) return; await dbDel(it.id); await refreshShelfPieces(); arrivalText(); shelfSheet(); }));
  if ($('#toStudio')) $('#toStudio').onclick = () => { closeSheet(); goHome(); };
  $('#backupBtn').onclick = () => download(new Blob([JSON.stringify({ type: 'quiet-kiln-backup', v: 2, pieces: list })], { type: 'application/json' }), 'quiet-kiln-shelf.quietkiln');
  $('#restoreBtn').onclick = () => $('#importInput').click();
}
async function importFile(file) {
  try {
    const data = JSON.parse(await file.text()); let n = 0;
    const items = data.type === 'quiet-kiln-backup' ? data.pieces : [{ piece: data.piece || data, thumb: '' }];
    for (const it of items.slice(0, 500)) { const p = validPiece(it.piece); p.fired = true; await dbPut({ id: p.id, kept: it.kept || new Date().toISOString(), piece: p, thumb: typeof it.thumb === 'string' && it.thumb.startsWith('data:image/') ? it.thumb : '' }); n++; }
    await refreshShelfPieces(); arrivalText(); closeSheet(); toast(n === 1 ? 'One piece restored to your shelf.' : n + ' pieces restored to your shelf.');
  } catch (e) { toast('That file could not be read: ' + e.message); }
}
// Look at a kept or shared piece, standing on the shelf.
function viewPiece(piece, readOnly) {
  let p; try { p = validPiece(piece); } catch (e) { toast(e.message); return; }
  p.fired = true; app.readOnly = readOnly; app.kept = !readOnly; app.undo.length = 0; flipTarget = 0;
  pot.load(p); pot.setPhase('fired'); pot.group.scale.setScalar(.89);
  const place = () => { S.scene.add(pot.group); pot.spin.rotation.y = 0; potAt = 'keep'; flipAmt = 0; layoutShelf(); pot.group.position.copy(potAnchor.keep()); S.potAO.material.opacity = potOnShelf ? 0 : .5; shadowDirty = true; };
  if (PHOTO_VIEWS.has(view)) place();
  rig.az = rig.el = 0; rig.zoom = 1;
  setStage(-1, { silent: true }); document.body.classList.remove('at-arrival');
  flyTo('keep', { dur: 2.6, swap: place, done: () => setStage(3, { silent: true }) });
}

// ---- links that carry the whole piece in the URL fragment (nothing is uploaded)
const b64u = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
async function shareLink(p) {
  const c = clonePiece(p); c.R = c.R.map((v) => Math.round(v * 1e5) / 1e5); c.rings = c.rings.map((v) => Math.round(v * 100) / 100);
  let data = new TextEncoder().encode(JSON.stringify(c)), pre = 'j';
  if ('CompressionStream' in window) { data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); pre = 'g'; }
  return location.href.split('#')[0] + '#piece=' + pre + b64u(data);
}
async function readLink(hash) {
  const raw = hash.slice(7), pre = raw[0]; let bytes = unb64u(raw.slice(1));
  if (pre === 'g') bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return JSON.parse(new TextDecoder().decode(bytes));
}
