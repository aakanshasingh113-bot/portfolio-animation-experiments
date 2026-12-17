// Plan view along the vertical axis. Coordinates in metres, drawing scale 28 SVG units/m.
export function plan(
  rooms,
  walls,
  blocks,
  pos,
  furnished = true,
  dims = false,
) {
  const u = (x) => Math.round(x * 2800) / 100;
  const ink = '#3a342a',
    fine = '#97846e',
    paper = '#faf8f2';
  const rect = (x, z, w, d, extra = '') =>
    `<rect x="${u(x - w / 2)}" y="${u(z - d / 2)}" width="${u(w)}" height="${u(d)}" ${extra}/>`;
  const text = (x, z, word, sz = 13, extra = '') =>
    `<text x="${u(x)}" y="${u(z)}" font-size="${sz}" ${extra}>${word}</text>`;
  const line = (x, z, x2, z2, extra = '') =>
    `<path d="M${u(x)} ${u(z)}L${u(x2)} ${u(z2)}" stroke="${fine}" stroke-width=".9" ${extra}/>`;
  const length = (n) => String(Math.round(n * 100) / 100);
  let base = '',
    labels = '',
    architecture = '',
    details = '',
    marker = '';
  const names = { 'Primary bath': 'En suite', 'Powder room': 'Powder' };
  const active =
    pos &&
    rooms
      .filter(
        (r) =>
          Math.abs(pos[0] - r.x) <= r.w / 2 &&
          Math.abs(pos[1] - r.z) <= r.d / 2,
      )
      .sort((a, b) => a.w * a.d - b.w * b.d)[0];
  for (let r of rooms) {
    let { name, x, z, w, d } = r;
    let balcony = z >= 10,
      wet = /bath|Powder|Utility/i.test(name);
    let color = balcony
      ? '#e4e9e1'
      : wet
        ? '#e6e2d9'
        : name === 'Gallery'
          ? '#efeae0'
          : paper;
    if (r === active) color = '#d9c4a3';
    let lx = x,
      lz = z;
    if (/^Bedroom [2-5]$/.test(name)) lz = -4.49;
    if (name === 'Primary suite') {
      lx = -9.5;
      lz = 3.44;
    }
    if (name === 'Study') lz = 4.13;
    if (name === 'Dining') lz = 2.84;
    if (name === 'Living room') {
      lx = 2.04;
      lz = 8.31;
    }
    if (name === 'Show kitchen') lz = -2;
    if (name === 'Service kitchen') lx += 0.31;
    if (name === 'Sea terrace') lx = 2.25;
    if (name === 'Gallery') lx = -2;
    if (
      pos &&
      Math.abs(pos[0] - lx) < 1.5 &&
      Math.abs(pos[1] - lz) < 0.93 &&
      w > 3.5
    ) {
      if (w >= 6) lx += pos[0] > x ? -1.72 : 1.72;
      else if (d > 4) lz += pos[1] > z ? -1.28 : 1.28;
    }
    const label = names[name] || name,
      small = w < 3.5;
    const size = Math.min(small ? 12 : 14, u(w - 0.24) / (label.length * 0.55));
    const measure = length(w) + ' × ' + length(d);
    const dimensions = measure + ' m';
    let desc = name + ', ' + dimensions;
    base += `<g data-room="${name}" role="button" tabindex="0" aria-label="${desc}"><title>${desc}</title>${rect(x, z, w, d, 'fill="' + color + '"')}</g>`;
    labels += text(
      lx,
      lz + (dims ? -0.02 : 0.14),
      label,
      size,
      'font-weight="600"',
    );
    if (dims)
      labels += text(
        lx,
        lz + 0.48,
        measure,
        small ? 10.5 : 12,
        'fill="#66523c"',
      );
    if (balcony)
      architecture += rect(
        x,
        z,
        w,
        d,
        'stroke="#677665" fill="none" stroke-width="1.5"',
      );
  }
  for (let [x, z, w, d] of blocks) {
    // The bedroom partitions and the exterior glazing share collision outlines with the furniture.
    if (Math.min(w, d) <= 0.2) {
      if (Math.min(w, d) > 0.1) architecture += rect(x, z, w, d);
      else if (Math.abs(z) === 10 || z > 10)
        architecture += rect(x, z, w, d, 'fill="#776d58"');
      else if (furnished) details += rect(x, z, w, d);
      continue;
    }
    if (!furnished) continue;
    if (w === 2.41 && d === 5.36) {
      details += rect(x, z, 1.389, 4.35, 'rx="2"');
      for (let s of [-1, 1]) {
        details += rect(x, z + 2.435 * s, 0.5, 0.51, 'rx="3"');
        for (let j = -2; j <= 2; j++)
          details += rect(x + s * 0.973, z + j * 0.817, 0.5, 0.51, 'rx="3"');
      }
    } else if (Math.abs(w - 2.2) < 0.001 && d > 1.5) {
      details += rect(x, z, w, d, 'rx="4"');
      const sign = blocks.some(
        ([a, b, c]) =>
          Math.abs(a - (x + 0.79)) < 0.02 &&
          Math.abs(b - z) < 2 &&
          Math.abs(c - 0.62) < 0.01,
      )
        ? 1
        : -1;
      for (let s of [-1, 1])
        details += rect(
          x + sign * 0.75,
          z + s * d * 0.236,
          0.46,
          d * 0.43,
          'rx="4" fill="#f8f6ed"',
        );
      details += rect(x - sign * 0.69, z, 0.53, d, 'fill="#c9bca7"');
    } else {
      let round = Math.abs(w - d) < 0.04 || w === 1.885;
      details += rect(x, z, w, d, 'rx="' + (round ? u(w / 2) : 2) + '"');
    }
  }
  for (let [x, z, w, d] of walls) architecture += rect(x, z, w, d);
  // Track lines and moving sections appear over the openings in the perimeter.
  for (let z of [-10, 10]) architecture += line(-15, z, 15, z);
  for (let x of [-10, 0, 12.5])
    architecture += line(x - 1.7, 9.92, x + 1.7, 9.92);
  if (
    pos &&
    Number.isFinite(pos[0]) &&
    Number.isFinite(pos[1]) &&
    Math.abs(pos[0]) <= 15 &&
    Math.abs(pos[1]) <= 13
  ) {
    marker = `<g transform="translate(${u(pos[0])} ${u(pos[1])}) rotate(${(-(pos[2] || 0) * 180) / Math.PI})"><path fill="#a54421" opacity=".28" d="M0 0L-11 -18Q0 -23 11 -18Z"/><circle r="6.5" fill="#ab4f2f" stroke="white" stroke-width="2"/><path fill="#924728" d="M0 -15L-4 -9H4Z"/></g>`;
  }
  let ruler = '';
  for (let x of [-15, 15]) ruler += line(x, -11.1, x, -10.28);
  for (let z of [-10, 10, 13]) ruler += line(15.25, z, 16.14, z);
  ruler += line(-15, -10.72, 15, -10.72) + line(15.86, -10, 15.86, 13);
  const extent =
    text(0, -10.57, '30 m', 13) +
    text(15.86, 0.15, '20 m', 12) +
    text(15.86, 11.65, '3 m', 12);
  if (dims) {
    const bays = rooms.filter((r) => r.z - r.d / 2 === -10);
    for (const r of bays)
      ruler +=
        (r.x - r.w / 2 === 0
          ? ''
          : line(r.x - r.w / 2, -10.88, r.x - r.w / 2, -10.52)) +
        text(r.x, -10.18, length(r.w), 11);
  }
  let footer =
    text(-14.9, 14.36, 'N', 13, 'font-weight="bold"') +
    '<path d="M-397 398h56M-397 398l15 -4v8Z" fill="#423d33" stroke="#423d33"/>';
  footer += text(
    0,
    14.36,
    'ARABIAN SEA   ·   WEST',
    12,
    'letter-spacing="2.7"',
  );
  for (let i = 0; i < 5; i++)
    footer += rect(
      10.5 + i,
      14.15,
      1,
      0.14,
      'stroke="#595346" fill="' + (i % 2 ? paper : ink) + '"',
    );
  footer += text(9.61, 14.31, '0', 12) + text(15.72, 14.31, '5 m', 12);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-458 -320 932 738" width="100%" role="group" aria-label="Residence 3201 floor plan, measurements in metres" fill="${ink}" font-family="Manrope,Arial,sans-serif" text-anchor="middle" style="display:block;background:${paper}">
 <style>g[data-room]{cursor:pointer}g[data-room]:hover rect,g[data-room]:focus rect{fill:#d5c4a5;stroke:#8d6f48;stroke-width:2}</style>
 ${base}<g pointer-events="none">
 <g fill="#e7e0d3" stroke="#ac9b82" stroke-width=".9">${details}</g>
 <g>${architecture}</g><g paint-order="stroke" stroke="${paper}" stroke-width="4" stroke-linejoin="round">${labels}${ruler}${extent}</g>${marker}${footer}</g></svg>`;
}
