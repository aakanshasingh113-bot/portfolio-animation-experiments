// Route to the original balcony camera without crossing furnishings.
// Walk the occupancy grid then remove redundant bends by line of sight.
export function route(x, z, clear, tx = 0, tz = 8.88) {
  const size = 201,
    cell = 0.16,
    at = (u, v) =>
      Math.round(u / cell) + 100 + (Math.round(v / cell) + 75) * size;
  const read = (i) => [
    ((i % size) - 100) * cell,
    (Math.floor(i / size) - 75) * cell,
  ];
  let start = at(x, z),
    goal = at(tx, tz),
    queue = [start],
    seen = new Map([[start, start]]);
  for (let i = 0; i < queue.length && !seen.has(goal); i++) {
    let a = queue[i];
    for (let k of [1, -1, size, -size]) {
      let b = a + k;
      if (seen.has(b)) continue;
      let free = clear(...read(b));
      seen.set(b, free ? a : -1);
      if (free) queue.push(b);
    }
  }
  if (!seen.has(goal) || seen.get(goal) < 0) return [];
  let raw = [[tx, tz]];
  for (let i = goal; i !== start; i = seen.get(i)) raw.push(read(i));
  raw.push([x, z]);
  raw.reverse();
  function segment([a, b], [c, d]) {
    let steps = Math.ceil(Math.hypot(c - a, d - b) / 0.009);
    for (let i = 1; i <= steps; i++)
      if (!clear(a + ((c - a) * i) / steps, b + ((d - b) * i) / steps))
        return false;
    return true;
  }
  let way = [];
  for (let i = 0; i < raw.length - 1; ) {
    let j = raw.length - 1;
    while (j > i + 1 && !segment(raw[i], raw[j])) j--;
    way.push(raw[j]);
    i = j;
  }
  const result = [];
  function toward(a, b) {
    const t = Math.min(
      0.42,
      0.64 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1),
    );
    return a.map((v, j) => v + (b[j] - v) * t);
  }
  for (let i = 0; i < way.length - 1; i++) {
    const c = way[i],
      a = toward(c, way[i - 1] || [x, z]),
      b = toward(c, way[i + 1]);
    let arc = Array.from({ length: 9 }, (_, k) => {
      const t = k / 8;
      return c.map(
        (v, j) => a[j] * (1 - t) ** 2 + 2 * t * (1 - t) * v + b[j] * t * t,
      );
    });
    if (arc.every((q, j) => !j || segment(arc[j - 1], q))) result.push(...arc);
    else result.push(c);
  }
  return result.concat(way.slice(-1));
}
