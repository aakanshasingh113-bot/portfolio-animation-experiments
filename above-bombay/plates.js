// Photographic plates.
// Each supplied photograph is treated as the image a real camera recorded from a
// known pose in this world. At start-up the renderer captures the scene from that
// pose once (colour + depth, low resolution). Every frame the compositor in lens.js
// reconstructs the world position of each pixel, re-projects it into the plate
// camera, checks that the plate camera actually saw that surface (depth test) and
// shows the photograph there. Standing at the pose gives the untouched photograph.
// Moving gives true parallax on the photographed surfaces; surfaces the photograph
// never saw, and objects that moved since (doors, curtains, rain), fall back to the
// rendered scene. The plate is relit by the ratio between the live rendering and
// the reference capture, so time of day, lamps and weather still act on it.
import * as T from 'three';

const urls = typeof BOMBAY_PLATES === 'undefined' ? {} : BOMBAY_PLATES;
const DESK = 16 / 9,
  ROOM = 1280 / 760,
  PHONE = 390 / 844;
// Poses were recovered by sweeping the camera rail against the frames the images
// were made from (tools/sweep.mjs, tools/fit.py). See PLATES.md.
export const plateDefs = [
  { id: 'desktop/Skyline', set: 'wide', p: 0, aspect: ROOM },
  { id: 'desktop/Tower', set: 'wide', p: 3, aspect: DESK },
  { id: 'desktop/Facade', set: 'wide', p: 7.8, aspect: DESK },
  { id: 'desktop/Balcony', set: 'wide', p: 8.8, aspect: DESK },
  { id: 'desktop/Entrance', set: 'wide', p: 9.25, aspect: DESK },
  { id: 'desktop/Living-room', set: 'wide', at: [0, 8.88, 0, -0.014], aspect: DESK },
  { id: 'mobile/Skyline', set: 'tall', p: 0, aspect: PHONE },
  { id: 'mobile/Tower', set: 'tall', p: 3, aspect: PHONE, fit: [1, 0, 1.152, 0.034] },
  { id: 'mobile/Facade', set: 'tall', p: 7.1, aspect: PHONE, fit: [1.12, 0, 1.122, -0.115] },
  { id: 'mobile/Balcony', set: 'tall', p: 8.5, aspect: PHONE },
  { id: 'mobile/Entrance', set: 'tall', p: 9.2, aspect: PHONE },
  { id: 'mobile/Living-room', set: 'tall', at: [0, 8.88, 0, -0.014], aspect: PHONE, fit: [0.53, 0.106, 0.64, -0.034] },
  { id: 'rooms/Residence-3201', room: 'Living room', aspect: ROOM },
  { id: 'rooms/Dining', room: 'Dining', aspect: ROOM },
  { id: 'rooms/Show-kitchen', room: 'Show kitchen', aspect: ROOM },
  { id: 'rooms/Primary-suite', room: 'Primary suite', aspect: ROOM },
  { id: 'rooms/Primary-bath', room: 'Primary bath', aspect: ROOM },
  { id: 'rooms/Dressing', room: 'Dressing', aspect: ROOM },
  { id: 'rooms/Bedroom-2', room: 'Bedroom 2', aspect: ROOM },
  // The four secondary suites share one design. Suites 3 and 5 are built mirrored,
  // so the same photograph is projected mirrored there. Suite 4 has a desk where
  // the photograph has a lounge chair; that corner falls back to the model.
  { id: 'rooms/Bedroom-2#3', room: 'Bedroom 3', aspect: ROOM, mirror: true },
  { id: 'rooms/Bedroom-2#4', room: 'Bedroom 4', aspect: ROOM },
  { id: 'rooms/Bedroom-2#5', room: 'Bedroom 5', aspect: ROOM, mirror: true },
  { id: 'rooms/Study', room: 'Study', aspect: ROOM },
  { id: 'rooms/Sea-terrace', room: 'Sea terrace', aspect: ROOM },
];

const ARRIVAL = new T.Vector3(0, 130.62, 8.88);
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function plates(renderer, capture) {
  const list = [];
  const cache = {};
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const fwd = new T.Vector3(),
    kf = new T.Vector3(),
    S = new T.Vector3();
  for (const def of plateDefs) {
    const src = def.id.split('#')[0];
    if (!urls[src]) continue;
    const tall = def.aspect < 1;
    const w = tall ? 216 : 384,
      h = Math.round(w / def.aspect);
    const rt = new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(w, h),
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    list.push({
      ...def,
      src,
      flight: def.p !== undefined,
      rt,
      rtNow: null,
      litKey: '',
      relight: 0,
      vp: new T.Matrix4(),
      pos: new T.Vector3(),
      dir: new T.Vector3(),
      near: 0.05,
      far: 5400,
      scale: 4,
      subject: 1,
      get tex() {
        return cache[src]?.tex || null;
      },
      ready: 0,
      weight: 0,
      sky: 0,
      trust: 0,
      dist: 9,
    });
  }
  // Capture reference colour + depth from every plate pose. Done once, under the
  // reference lighting (afternoon, dry, lamps on), with the photographed palette.
  function captureAll() {
    for (const pl of list) {
      const shot = capture(pl, pl.rt);
      pl.vp.copy(shot.vp);
      pl.pos.copy(shot.position);
      pl.dir.copy(shot.dir);
      pl.near = shot.near;
      pl.far = shot.far;
      pl.subject = pl.pos.distanceTo(ARRIVAL) + 2;
      // Distance over which parallax stays believable.
      pl.scale = pl.flight ? Math.max(3.2, pl.subject) : 3.2;
    }
  }
  function load(pl) {
    const c = (cache[pl.src] ||= { tex: null, loading: null, idle: 0 });
    c.idle = 0;
    if (c.loading) return c.loading;
    c.loading = (async () => {
      const blob = await (await fetch(urls[pl.src])).blob();
      const bmp = await createImageBitmap(blob, {
        imageOrientation: 'flipY',
        colorSpaceConversion: 'none',
        premultiplyAlpha: 'none',
      });
      const t = new T.Texture(bmp);
      t.flipY = false;
      t.colorSpace = T.NoColorSpace; // composited after the display transform
      t.generateMipmaps = true;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.anisotropy = aniso;
      t.needsUpdate = true;
      renderer.initTexture(t); // upload before it is ever shown
      c.tex = t;
    })().catch((e) => console.warn('plate', pl.src, e));
    return c.loading;
  }
  let set = 'wide';
  // How much of the screen the photographs N and F cover between them, sampled
  // on a 3x3 grid of view rays (1 = every sample falls inside a picture or its
  // soft mirrored margin).
  const ray = new T.Vector3(),
    pt = new T.Vector4();
  function coverage(cam, plates) {
    let worst = 1;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        ray.set(i * 0.98, j * 0.98, 0.5).unproject(cam).sub(cam.position).normalize();
        let best = 0;
        for (const pl of plates) {
          // Rooms: rays meet walls a few metres away; flights: the tower.
          const reach = pl.flight ? cam.position.distanceTo(ARRIVAL) + 2 : 3;
          const r = ray.clone().multiplyScalar(reach).add(cam.position);
          pt.set(r.x, r.y, r.z, 1).applyMatrix4(pl.vp);
          if (pt.w <= 0) continue;
          const u = pt.x / pt.w * 0.5 + 0.5,
            v = pt.y / pt.w * 0.5 + 0.5;
          const over = Math.max(0, -Math.min(u, 1 - u, v, 1 - v));
          best = Math.max(best, 1 - smooth(0.04, 0.13, over));
        }
        worst = Math.min(worst, best);
      }
    return worst;
  }
  // Choose up to two photographs for the current camera and how much of the
  // frame is photographic. The frame is either photograph or live scene as a
  // whole: the two never split the screen.
  function update(cam, dt, opts) {
    set = opts.tall ? 'tall' : 'wide';
    cam.getWorldDirection(fwd);
    const live = [];
    for (const c of Object.values(cache)) c.idle += dt;
    for (const pl of list) {
      const own = pl.set ? pl.set === set : true;
      const dist = cam.position.distanceTo(pl.pos) / pl.scale;
      pl.dist = dist;
      let w = 0;
      if (own && !opts.doll) {
        if (pl.flight) {
          // Hold the photograph across its leg; step aside only when the camera
          // has come so close that the plate would be visibly magnified.
          const mag = pl.subject / Math.max(1, cam.position.distanceTo(ARRIVAL) + 2);
          // Reprojection stays clean only close to the pose; further along the
          // leg the next photograph (or, where none was supplied yet, the live
          // scene as a whole frame) takes over.
          w = (1 - smooth(0.12, 0.32, dist)) * (1 - smooth(2.1, 3.6, mag));
          if (opts.inside) w = 0;
          pl.score = dist;
        } else {
          // A standing point: photographs hold within about a metre of it.
          w = 1 - smooth(0.25, 0.6, dist);
          if (pl.room && !opts.inside) w = 0;
          // Prefer the photograph looking the way the visitor looks.
          pl.score = dist + (1 - fwd.dot(kf.copy(pl.dir))) * 1.5;
        }
        if ((!pl.flight || pl.p > 7) && opts.palette !== 'Milano') w = 0;
      }
      const near = own && !opts.doll && dist < (pl.flight ? 2.4 : 1.2);
      if (near || (opts.warm && pl.set === set)) load(pl);
      if (pl.tex) pl.ready = Math.min(1, pl.ready + (opts.instant ? 1 : dt / 0.35));
      else pl.ready = 0;
      pl.base = w;
      pl.weight = 0;
      if (own && pl.tex && w > 0.002) live.push(pl);
    }
    // Release photographs nobody has needed for a while (rooms mostly).
    for (const [src, c] of Object.entries(cache))
      if (c.tex && c.idle > 6 && !src.startsWith(set === 'tall' ? 'mobile' : 'desktop') && !src.startsWith('flight-' + set)) {
        c.tex.dispose();
        delete cache[src];
      }
    live.sort((a, b) => a.score - b.score);
    const N = live[0],
      F = live[1];
    let cover = 0;
    if (N) {
      // Closer plate leads; per pixel the shader prefers whichever saw it.
      const s = F ? N.score / (N.score + F.score + 1e-6) : 0;
      N.weight = Math.max(0.02, 1 - s);
      if (F) F.weight = Math.max(0.02, s);
      const pair = F ? [N, F] : [N];
      const presence = Math.max(N.base * N.ready, F ? F.base * F.ready * smooth(0.3, 0.5, s) : 0);
      cover = presence * coverage(cam, pair);
    }
    return { plates: [N, F].filter(Boolean), cover };
  }
  function warm(tall) {
    return Promise.all(
      list.filter((pl) => pl.set === (tall ? 'tall' : 'wide') && pl.p === 0).map(load),
    );
  }
  // Re-capture the reference view of an active plate under the current light, so
  // the photograph can be relit by the ratio (one plate per call, on change only).
  function relightPlates(active, key, amount, capture) {
    for (const pl of active) {
      pl.relight = amount > 0.002 && pl.litKey === key ? amount : 0;
    }
    if (amount <= 0.002) return false;
    const pl = active.find((o) => o.litKey !== key);
    if (!pl) return false;
    pl.rtNow ||= new T.WebGLRenderTarget(pl.rt.width, pl.rt.height, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    capture(pl, pl.rtNow);
    pl.litKey = key;
    return true;
  }
  const pending = () => Promise.all(Object.values(cache).map((c) => c.loading).filter(Boolean));
  return { list, captureAll, update, warm, load, pending, relightPlates };
}
