// Writes refs/manifest.json: every camera pose that still needs a photograph.
// Each entry is rendered from the 3D model by tools/refs.mjs, given to an image
// generator to be made photorealistic, and comes back as plates/<id>.webp.
import fs from 'node:fs';
const out = [];
const room = (name, x, z, yaw, tier, file) => {
  const dirs = ['front', 'right', 'back', 'left'];
  dirs.forEach((d, i) =>
    out.push({
      id: 'stations/' + file + '-' + d,
      file: `T${tier}-room-${file}-${i + 1}-${d}`,
      kind: 'station', tier, room: name,
      at: [x, z, yaw - (i * Math.PI) / 2, 0],
      size: [1024, 1024], fov: 90,
    }),
  );
};
// Flight: between the photographed poses, both orientations.
for (const p of [0.75, 1.5, 2.25, 3.75, 4.5, 5.25, 6, 6.75, 8.3, 9.6])
  out.push({ id: 'flight-wide/p' + p, file: `T1-flight-desktop-p${p}`, kind: 'flight', tier: 1, set: 'wide', p, rail: 1.78, size: [1536, 1024] });
for (const p of [0.75, 1.5, 2.25, 3.75, 4.5, 5.25, 6, 6.5, 7.8, 9.6])
  out.push({ id: 'flight-tall/p' + p, file: `T1-flight-phone-p${p}`, kind: 'flight', tier: 1, set: 'tall', p, rail: 0.462, size: [1024, 1536] });
// Main rooms: four directions from each standing point.
const pts = JSON.parse(fs.readFileSync('refs/points.json', 'utf8'));
const t1 = { 'Living room': 'Living', Dining: 'Dining', 'Show kitchen': 'Kitchen', 'Primary suite': 'Primary-suite', 'Primary bath': 'Primary-bath', Dressing: 'Dressing', Study: 'Study', 'Bedroom 2': 'Bedroom', 'Sea terrace': 'Sea-terrace' };
for (const [n, f] of Object.entries(t1)) room(n, ...pts[n], 1, f);
// Optional: orbit around the tower, and secondary spaces.
for (const deg of [-135, -90, -45, 45, 90, 135, 180]) {
  out.push({ id: 'orbit-wide/a' + deg, file: `T2-orbit-desktop-${deg}deg`, kind: 'orbit', tier: 2, set: 'wide', p: 3, orbit: (deg * Math.PI) / 180, rail: 1.78, size: [1536, 1024] });
  out.push({ id: 'orbit-tall/a' + deg, file: `T2-orbit-phone-${deg}deg`, kind: 'orbit', tier: 2, set: 'tall', p: 3, orbit: (deg * Math.PI) / 180, rail: 0.462, size: [1024, 1536] });
}
const t2 = { Gallery: 'Gallery', 'Bath 2': 'Bath', 'Powder room': 'Powder-room', 'Service kitchen': 'Service-kitchen', 'Lift lobby': 'Lift-lobby', 'Suite balcony': 'Suite-balcony', 'East balcony': 'East-balcony', 'Service entry': 'Service-entry', Utility: 'Utility' };
for (const [n, f] of Object.entries(t2)) room(n, ...pts[n], 2, f);
fs.writeFileSync('refs/manifest.json', JSON.stringify(out, null, 1));
console.log(out.length, 'poses;', out.filter((o) => o.tier === 1).length, 'tier 1');
