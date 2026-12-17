import * as T from 'three';
export const maps = {};
const urls = BOMBAY_ASSETS;
function sample(name, img, x, y, w, h) {
  const tile = document.createElement('canvas');
  tile.width = w;
  tile.height = h;
  const ctx = tile.getContext('2d');
  ctx.drawImage(img, x, y, w, h, 0, 0, w, h);
  const t = new T.CanvasTexture(tile);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
  t.anisotropy = 4;
  maps[name] = t;
}
export async function loadMaps() {
  await Promise.all(
    Object.entries(urls).map(async ([name, url]) => {
      const im = new Image();
      im.src = url;
      await im.decode();
      if (name === 'facade' || name === 'material') {
        let n = im.width / 2;
        for (let i = 0; i < 4; i++)
          sample(
            name + i,
            im,
            (i % 2) * n + 6,
            (i >> 1) * n + 6,
            n - 12,
            n - 12,
          );
      } else sample(name, im, 0, 0, im.width, im.height);
    }),
  );
}
export function applySurfaces(m) {
  const stone = maps.material1,
    wood = maps.material0,
    cloth = maps.material2,
    rock = maps.material3;
  function relief(o, t, scale, r) {
    o.map = t;
    o.bumpMap = t;
    o.bumpScale = scale;
    o.roughness = r;
  }
  relief(m.wood, wood, 0.0014, 0.47);
  relief(m.stone, stone, 0.0006, 0.29);
  for (let f of [m.linen, m.olive, m.rug]) {
    relief(f, cloth, 0.0019, 0.87);
  }
  cloth.repeat.set(4, 4);
  m.bronze.metalness = 0.72;
  m.bronze.roughness = 0.29;
}
