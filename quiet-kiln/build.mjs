// Assembles the single self-contained HTML file: node quiet-kiln/build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');

// three.js r170 ships as an ES module. Turn its single `export{a as X,...}`
// into a plain object so the whole app can live in one classic <script>.
let three = read('vendor/three.module.min.js');
const at = three.lastIndexOf('export{');
if (at < 0) throw new Error('three.js export block not found');
const block = three.slice(at + 7, three.indexOf('}', at));
const pairs = block.split(',').map((p) => {
  const [local, name] = p.split(' as ').map((s) => s.trim());
  return `${name ?? local}:${local}`;
});
three = `const THREE=(()=>{${three.slice(0, at)}return{${pairs.join(',')}};})();`;

// The supplied images, embedded byte-for-byte (never re-encoded).
const img = (f) => `'data:image/webp;base64,${readFileSync(join(root, 'assets', f)).toString('base64')}'`;
const assets = [
  ['STUDIO_WIDE', 'studio-continuous-wide.webp'], ['STUDIO_PORTRAIT', 'studio-continuous-portrait.webp'],
  ['WET_CLAY', 'wet-clay-v7.webp'], ['CLAY_GRAIN', 'clay-grain.webp'],
].map(([k, f]) => `const ${k}=${img(f)};`).join('\n');
const js = readdirSync(join(root, 'src'))
  .filter((f) => f.endsWith('.js'))
  .sort()
  .map((f) => `// ---- ${f}\n` + read('src/' + f))
  .join('\n');

const html = read('src/index.html')
  .replace('/*CSS*/', () => read('src/style.css'))
  .replace('/*LICENSE*/', () => read('vendor/THREE-LICENSE'))
  .replace('/*THREE*/', () => three)
  .replace('/*APP*/', () => `(()=>{"use strict";\n${assets}\n${js}\n})();`);

const out = join(root, 'the-quiet-kiln.html');
writeFileSync(out, html);
console.log('wrote', out, (html.length / 1024).toFixed(0) + ' KB');
