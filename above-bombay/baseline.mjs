// x, y, z, yaw, pitch, vertical field of view
const keys = [
  [-462, 182, 375, -0.729, -0.225, 40],
  [-285, 155, 341, -0.598, -0.174, 42],
  [-143, 130, 290, -0.433, -0.115, 46],
  [-72, 105, 220, -0.316, -0.03, 53],
  [-34, 115, 127, -0.276, 0.095, 48],
  [-11, 129, 63, -0.196, 0.044, 47],
  [-2, 132, 32, -0.09, 0.022, 49],
  [-0.24, 131.5, 18, -0.022, 0.02, 55],
  [0, 130.87, 12.9, 0, 0.055, 61],
  [0, 130.62, 10, 0, 0.086, 64],
  [0, 130.62, 8.88, 0, -0.014, 67],
];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function curve(t) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}
export function path(p, aspect, orbit = 0, zoom = 1) {
  const i = Math.min(9, Math.floor(p)),
    t = p - i;
  const k = keys[i].map((a, j) => {
    let b = keys[i + 1][j],
      c = keys[Math.max(0, i - 1)][j],
      d = keys[Math.min(10, i + 2)][j];
    let u = (b - a) * (a - c) > 0 ? (b - c) / 2 : 0,
      v = (d - b) * (b - a) > 0 ? (d - a) / 2 : 0;
    return a + (b - a) * curve(t) + t * (1 - t) * ((1 - t) * u - t * v);
  });
  const mobile = clamp((1.2 - aspect) / 0.65);
  k[0] += mobile * 110 * (1 - curve(p / 2));
  k[2] += mobile * 87 * (1 - curve(p / 2));
  k[4] -= mobile * 0.032 * (1 - curve(p / 4));
  k[3] += mobile * 0.08 * (1 - curve(p / 2));
  k[5] += mobile * (14 - 2 * curve((p - 3) / 4));
  const weight = curve((p - 1) / 2) * curve((5 - p) / 2);
  let r = Math.hypot(k[0], k[2]) * (1 + (zoom - 1) * weight),
    a = Math.atan2(k[0], k[2]) + orbit * weight;
  k[0] = Math.sin(a) * r;
  k[2] = Math.cos(a) * r;
  k[3] += orbit * weight;
  return k;
}
export const opening = (p) => curve((p - 6.92) / 1.43);
