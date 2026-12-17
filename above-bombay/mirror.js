// Each vanity has one reflection pass, even if it has two mirrors.
// Surfaces share the same plane and are rendered only inside their room.
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
export function mirrors(home, rooms, renderer) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return () => {};
  const list = [];
  for (let room of rooms.filter((o) => /bath|powder/i.test(o.name))) {
    let main = room.name === 'Primary bath';
    let shapes = (main ? [-0.566, 0.566] : [0]).map((x) => {
      let s = new T.Shape(),
        w = 0.392,
        h = 0.598,
        r = 0.083;
      s.moveTo(x - w + r, -h);
      s.lineTo(x + w - r, -h);
      s.quadraticCurveTo(x + w, -h, x + w, -h + r);
      s.lineTo(x + w, h - r);
      s.quadraticCurveTo(x + w, h, x + w - r, h);
      s.lineTo(x - w + r, h);
      s.quadraticCurveTo(x - w, h, x - w, h - r);
      s.lineTo(x - w, -h + r);
      s.quadraticCurveTo(x - w, -h, x - w + r, -h);
      return s;
    });
    let m = new Reflector(new T.ShapeGeometry(shapes), {
      color: 0xb4b4b3,
      textureWidth: 512,
      textureHeight: 512,
      clipBias: 0.0002,
      multisample: 0,
    });
    m.position.set(room.x, 1.718, room.z - room.d / 2 + 0.207);
    m.visible = false;
    home.add(m);
    list.push([m, room]);
  }
  return (x, z, active) => {
    for (let [m, r] of list)
      m.visible =
        active &&
        Math.abs(x - r.x) < r.w * 0.5 &&
        Math.abs(z - r.z) < r.d * 0.5;
  };
}
