// Small shared helpers. Everything below lives in one closure (see build.mjs).
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const $ = (s) => document.querySelector(s);
const TAU = Math.PI * 2;
const isTouch = matchMedia('(pointer:coarse)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function hash2(x, y, s) { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2246822519)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
// Value noise that wraps horizontally (period px), so textures meet seamlessly around a pot.
function vnoise(x, y, px, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % px) + px) % px, x1 = (x0 + 1) % px;
  return mix(mix(hash2(x0, iy, s), hash2(x1, iy, s), ux), mix(hash2(x0, iy + 1, s), hash2(x1, iy + 1, s), ux), uy) * 2 - 1;
}
function fbm(u, v, base, s, oct = 4) { let a = 0, amp = .5, f = base; for (let i = 0; i < oct; i++) { a += amp * vnoise(u * f, v * f, f, s + i * 31); f *= 2; amp *= .5; } return a; }

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTex(c, srgb = true, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  return t;
}
function hexRGB(h) { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
// Work in linear light when blending material colours, then store sRGB.
const LIN = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); });
function toLin(hex) { return hexRGB(hex).map((v) => LIN[v]); }
function toSRGB(l) { l = l <= 0 ? 0 : l >= 1 ? 1 : l; return 255 * (l <= .0031308 ? 12.92 * l : 1.055 * Math.pow(l, 1 / 2.4) - .055); }
function lin3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }

const store = {
  get(k, d) { try { const v = localStorage.getItem('qk2-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('qk2-' + k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem('qk2-' + k); } catch {} },
};

const ICONS = {
  hands: '<path d="M8 13.5V6.5a1.6 1.6 0 013.2 0v5M11.2 11V4.6a1.6 1.6 0 013.2 0V11M14.4 11V5.8a1.6 1.6 0 013.2 0v8.4a6.4 6.4 0 01-6.4 6.4h-.8a6 6 0 01-5.1-2.9L3.4 14a1.5 1.5 0 012.4-1.8L8 14.3"/>',
  rib: '<path d="M5 19c-1.6-6 1.4-12 9-14.5 2.2-.7 4.5.6 4.9 2.8.5 2.6-1.2 4.4-3.4 5.6C12 15 9 16.6 7.6 19.4c-.6 1.1-2.3.9-2.6-.4z"/><circle cx="15.2" cy="7.8" r="1.2"/>',
  needle: '<path d="M4 20l9.5-9.5M13.5 10.5l2.2-2.2a1.5 1.5 0 012.1 0l0 0a1.5 1.5 0 010 2.1l-2.2 2.2-2.1-2.1zM17.7 8.4L20 6"/>',
  dip: '<path d="M7 4h10M8 4v4.5c0 1.6-1 2.6-2.2 3.6C4.5 13.2 4 14.6 4 16a5 5 0 005 5h6a5 5 0 005-5c0-1.4-.5-2.8-1.8-3.9C17 11.1 16 10.1 16 8.5V4"/><path d="M4.4 14.5c2.4 1.3 5 1 7.6 0s5.2-1.3 7.6 0"/>',
  brush: '<path d="M14.5 9.5l5.8-5.8M14.5 9.5l-2.6-2.6M14.5 9.5c.7 2.1.2 4.3-1.6 6.1-2 2-5 3.4-8.9 3.4 0-3.9 1.4-6.9 3.4-8.9 1.8-1.8 4-2.3 6.1-1.6"/>',
  wheel: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 3.5v4"/>',
  undo: '<path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.5h9a5.5 5.5 0 010 11h-2" transform="translate(0 -2)"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 010 6M18 6.5a7.8 7.8 0 010 11"/>',
  mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  shelf: '<path d="M3.5 20.5h17M3.5 13h17"/><path d="M6.5 13c-1.2-1.2-1.4-3.4 0-4.6h3c1.4 1.2 1.2 3.4 0 4.6M14 13V7.5h4.5V13M7 20.5c-.8-1.6-.8-3.5.5-4.5h2c1.3 1 1.3 2.9.5 4.5M15 20.5v-3.5h3v3.5"/>',
  turn: '<path d="M4 12a8 8 0 0113.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 01-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8.5 7l1.6-2.5h3.8L15.5 7"/><circle cx="12" cy="13.5" r="3.6"/>',
  keep: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.3a4.3 4.3 0 017.5 2.5C19.5 15.4 12 20 12 20z"/>',
  sign: '<path d="M3.5 17.5c2.5-.5 3.5-6.5 5.5-6.5s.5 5 2.5 5 2-3 3.5-3 1 3 2.5 3 2-1 3-1.5"/><path d="M3.5 21h17"/>',
  fire: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-4.2 3.6-5.7 4-10.3 2.6 1.6 4.2 4 4.4 6.6.8-.7 1.3-1.8 1.4-3 1.9 1.7 3.2 4.1 3.2 6.7 0 3.6-2.6 6.2-6.5 6.2z"/>',
  door: '<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><circle cx="15.5" cy="12" r=".8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  handle: '<path d="M6 5h7v14H6z"/><path d="M13 8.5h1.5a3.5 3.5 0 010 7H13"/>',
};
function icon(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }
