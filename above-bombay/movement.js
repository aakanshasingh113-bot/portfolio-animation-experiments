import * as T from 'three';
import { route } from './route.js';
// A floor is selectable only if it is the first solid surface under the pointer.
// Contact shadows and the woven carpet sit a few centimetres above this plane.
export function walking(g, flat, clear, state, notify) {
  const marker = new T.Mesh(
    new T.RingGeometry(0.154, 0.193, 52),
    new T.MeshBasicMaterial({
      color: 0xfffdf4,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  g.add(marker);
  let path = [],
    speed = 0,
    goal,
    waiting = 0,
    hover;
  const floor = new T.Plane(new T.Vector3(0, 1, 0), -129);
  const can = (x, z) => clear(x, z, true);
  function cancel() {
    path = [];
    goal = null;
    speed = 0;
    marker.visible = false;
  }
  function aim(ray, click) {
    if (!goal) marker.visible = false;
    const hit = ray
      .intersectObjects(g.children, true)
      .find(
        (h) =>
          h.object !== marker &&
          !(h.object.material.transparent && h.object.material.opacity < 0.12),
      );
    let obj = hit?.object;
    while (obj && obj.parent !== g) obj = obj.parent;
    const action =
      hit &&
      hit.distance < 5 &&
      state().actions.find((o) => o.mesh === hit.object || o.mesh === obj);
    if (action) {
      if (click) {
        cancel();
        action.run();
        notify(action.label);
      }
      return action.label;
    }
    let pt = new T.Vector3();
    if (
      !hit ||
      hit.point.y > 129.095 ||
      !ray.ray.intersectPlane(floor, pt) ||
      Math.abs(pt.x) > 15 ||
      pt.z > 13 ||
      pt.z < -10
    )
      return '';
    if (click) return move(pt.x, pt.z);
    if (!goal && can(pt.x, pt.z)) {
      marker.position.set(pt.x, 0.066, pt.z);
      marker.visible = true;
      return 'Walk here';
    }
    return '';
  }
  function move(u, v) {
    let { x, z, quiet } = state();
    if (!can(u, v)) {
      let candidates = [];
      for (let j = 1; j <= 5; j++)
        for (let i = 0; i < 16; i++) {
          let a = u + j * 0.09 * Math.cos((i * Math.PI) / 8),
            b = v + j * 0.09 * Math.sin((i * Math.PI) / 8);
          if (can(a, b)) candidates.push([a, b, j + Math.hypot(a - x, b - z)]);
        }
      if (!candidates.length) {
        notify('Choose an open spot on the floor');
        return false;
      }
      [u, v] = candidates.sort((a, b) => a[2] - b[2])[0];
    }
    const safe = (a, b) =>
      can(a, b) &&
      can(a + 0.018, b) &&
      can(a - 0.018, b) &&
      can(a, b + 0.018) &&
      can(a, b - 0.018);
    let way = route(x, z, safe, u, v);
    if (!way.length) way = route(x, z, can, u, v);
    if (!way.length) {
      notify('Open the terrace doors or choose a closer spot');
      return false;
    }
    path = way;
    goal = [u, v];
    marker.position.set(u, 0.069, v);
    marker.visible = true;
    waiting = 0;
    for (const d of flat.doors)
      if (!d.open) {
        let a = x,
          b = z;
        for (let [c, e] of path) {
          let f = (d.z - b) / (e - b);
          if (f >= 0 && f <= 1 && Math.abs(a + f * (c - a) - d.x) < 0.9) {
            d.open = true;
            waiting = 0.47;
          }
          a = c;
          b = e;
        }
      }
    return true;
  }
  function step(dt, x, z) {
    if (!goal) return null;
    if (waiting > 0) {
      waiting -= dt;
      return [x, z];
    }
    if (state().quiet) {
      let end = goal;
      cancel();
      return end;
    }
    let dist = 0,
      u = x,
      v = z;
    for (const [a, b] of path) {
      dist += Math.hypot(a - u, b - v);
      u = a;
      v = b;
    }
    speed = Math.min(1.35, speed + dt * 2.35, Math.sqrt(3.7 * dist));
    let left = speed * dt;
    while (path.length) {
      const [a, b] = path[0],
        d = Math.hypot(a - x, b - z),
        k = d ? Math.min(1, left / d) : 1;
      u = x + (a - x) * k;
      v = z + (b - z) * k;
      if (!clear(u, v)) {
        cancel();
        break;
      }
      x = u;
      z = v;
      if (k < 1) break;
      left -= d;
      path.shift();
    }
    if (!path.length) cancel();
    return [x, z];
  }
  return {
    ahead(x, z) {
      let left = 1.1;
      for (const [a, b] of path) {
        const d = Math.hypot(a - x, b - z);
        if (d > left)
          return [x + ((a - x) * left) / d, z + ((b - z) * left) / d];
        left -= d;
        x = a;
        z = b;
      }
      return [x, z];
    },
    aim,
    step,
    move,
    cancel,
    active: () => !!goal,
    hide: () => {
      if (!goal) marker.visible = false;
    },
  };
}
