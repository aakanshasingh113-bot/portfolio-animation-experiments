// Parametric rig. The two sections meet at the user's live inspection pose.
// Distances are in metres, angles in radians. Positive Z faces the sea.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const curve = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const ease = (t) => {
  t = clamp(t);
  return t * t * t * (10 + t * (6 * t - 15));
};
const mix = (a, b, t) => a + (b - a) * t;
const arrival = 8.88;
export const duration = (leg, orbit = 0, zoom = 1) =>
  leg === 0
    ? 5.1 + Math.abs(orbit) * 1.8
    : 10.2 + Math.abs(orbit) * 2.85 + Math.log(zoom) * 1.1;
// Integral of a smoothstep cruise envelope. No stops at intermediate samples.
export function ramp(t, r = 0.19) {
  t = clamp(t);
  if (t > 0.5) return 1 - ramp(1 - t, r);
  if (t >= r) return (t - 0.5 * r) / (1 - r);
  let a = t / r;
  return (r * a * a * a * (1 - 0.5 * a)) / (1 - r);
}
const towerAngle = Math.atan2(-72, 220 - arrival),
  towerRadius = Math.hypot(-72, 220 - arrival);
function pose(u, leg, m, orbit, zoom) {
  let r = towerRadius * zoom,
    a = towerAngle + orbit;
  const pitch = -0.03 - 0.003 * m;
  if (leg === 0) {
    const sx = -462 + 110 * m,
      sz = 375 + 87 * m - arrival;
    const angle0 = Math.atan2(sx, sz),
      length = Math.hypot(sx, sz);
    const angle = mix(angle0, a, u);
    const d = length * Math.exp(u * Math.log(r / length));
    return [
      d * Math.sin(angle),
      105 + 77 * (1 - u) * (1 - 0.27 * u),
      arrival + d * Math.cos(angle),
      angle + (-0.729 + 0.08 * m - angle0) * (1 - ease(u)),
      mix(-0.225 - 0.032 * m, pitch, u),
      40 + 14 * m + 13 * ease(u),
    ];
  }
  // Equal changes in log distance give approximately equal apparent subject growth.
  const d = 4.8 * Math.expm1(Math.log1p(r / 4.8) * (1 - u));
  const heading = a * (1 - ease(u / 0.74));
  const y =
    130.62 - 25.62 * (1 - u) ** 6 + 2.7 * Math.sin(Math.PI * u) ** 2 * (1 - u);
  const tilt = mix(pitch, -0.014, ease(u)) + 0.089 * Math.sin(Math.PI * u) ** 2;
  return [
    d * Math.sin(heading),
    y,
    arrival + d * Math.cos(heading),
    heading,
    tilt,
    53 + 14 * m + (14 - 2 * m) * ease(u),
  ];
}
// Accumulate optical arc length. Count heading changes as well as translation
// so side-on inspections are given enough time to align with the balcony.
let saved = [];
export function path(p, aspect, orbit = 0, zoom = 1) {
  const leg = p > 3 ? 1 : 0,
    t = leg ? (p - 3) / 7 : p / 3,
    m = clamp((1.2 - aspect) / 0.65);
  if (t <= 0 || t >= 1) return pose(clamp(t), leg, m, orbit, zoom);
  let lut = saved[leg];
  const N = 256;
  if (!lut || lut.m !== m || lut.orbit !== orbit || lut.zoom !== zoom) {
    let table = new Float64Array(N + 1),
      a = pose(0, leg, m, orbit, zoom);
    for (let i = 1; i <= N; i++) {
      let b = pose(i / N, leg, m, orbit, zoom);
      let ds = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      let depth =
        4.8 + Math.hypot((a[0] + b[0]) / 2, (a[2] + b[2]) / 2 - arrival);
      table[i] =
        table[i - 1] +
        Math.hypot(
          ds / depth,
          1.5 * (b[3] - a[3]),
          b[4] - a[4],
          (b[5] - a[5]) * 0.013,
        );
      a = b;
    }
    lut = saved[leg] = { m, zoom, orbit, table };
  }
  let s = lut.table,
    q = s[N] * t,
    l = 0,
    h = N;
  while (h - l > 1) {
    let j = (l + h) >> 1;
    if (s[j] < q) l = j;
    else h = j;
  }
  return pose((l + (q - s[l]) / (s[h] - s[l])) / N, leg, m, orbit, zoom);
}
export function opening(p, aspect = 1.78, orbit = 0, zoom = 1) {
  if (p <= 3) return 0;
  const [x, , depth] = path(p, aspect, orbit, zoom);
  const z = arrival + Math.hypot(x, depth - arrival);
  return ease(
    (Math.log(17) - Math.log(Math.max(0.01, z - 4.08))) / Math.log(17 / 7.9),
  );
}
// Reversible transport. A new command captures the rendered pose and speed.
// A small bounded continuation dissipates existing velocity before a reversal.
export class Transport {
  constructor() {
    this.reset(0);
  }
  reset(p) {
    this.p = this.goal = p;
    this.speed = 0;
    this.kind = 'rest';
  }
  travel(p, destination, orbit, zoom) {
    if (this.kind === 'auto' && this.goal === destination) return;
    const leg = p > 3 || (p === 3 && destination === 10) ? 1 : 0;
    this.goal = destination;
    this.end =
      (leg && destination === 0) || (!leg && destination === 10)
        ? 3
        : destination;
    this.start = p;
    this.clock = 0;
    this.initial = this.speed;
    this.seconds =
      duration(leg, orbit, zoom) *
      Math.max(0.12, Math.abs(this.end - p) / (leg ? 7 : 3));
    this.kind = 'auto';
  }
  scrub(p, delta, leg) {
    if (this.kind !== 'hand') this.goal = p;
    if ((this.goal - p) * delta < 0) this.goal = p;
    this.goal = clamp(this.goal + delta, leg ? 3 : 0, leg ? 10 : 3);
    this.kind = 'hand';
    return this.goal;
  }
  tick(dt, orbit, zoom) {
    if (!dt || this.kind === 'rest') return this.p;
    if (this.kind === 'hand') {
      const omega = 15,
        offset = this.p - this.goal,
        k = this.speed + omega * offset,
        e = Math.exp(-omega * dt);
      const next = this.goal + (offset + k * dt) * e;
      this.speed = clamp((this.speed - omega * k * dt) * e, -2.7, 2.7);
      this.p = clamp(this.p + clamp(next - this.p, -dt * 2.7, dt * 2.7), 0, 10);
      if (
        Math.abs(this.goal - this.p) < 0.00017 &&
        Math.abs(this.speed) < 0.005
      )
        this.reset(this.goal);
    } else {
      this.clock += dt;
      let f = clamp(this.clock / this.seconds),
        u = clamp(this.clock / Math.min(0.46, this.seconds));
      const v =
        this.start +
        (this.end - this.start) * ramp(f) +
        this.initial * this.clock * (1 - u) ** 3;
      const next = clamp(
        v,
        this.end > 3 || this.start > 3 ? 3 : 0,
        this.end > 3 || this.start > 3 ? 10 : 3,
      );
      this.speed = (next - this.p) / dt;
      this.p = next;
      if (f === 1) {
        let dest = this.goal;
        this.reset(this.end);
        if (dest !== this.p) this.travel(this.p, dest, orbit, zoom);
      }
    }
    return this.p;
  }
}
