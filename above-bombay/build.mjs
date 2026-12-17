import fs from 'node:fs';
import { build } from 'esbuild';
import path from 'node:path';
// node build.mjs          -> dist/index.html, fully self-contained
// node build.mjs --split  -> site/ with plates as separate files (smaller first load)
const split = process.argv.includes('--split');
const outDir = split ? 'site' : 'dist';
const plates = {};
for (const dir of ['desktop', 'mobile', 'rooms'])
  for (const f of fs.readdirSync('plates/' + dir).filter((f) => f.endsWith('.webp'))) {
    const id = dir + '/' + f.slice(0, -5);
    if (split) {
      fs.mkdirSync(path.join(outDir, 'plates', dir), { recursive: true });
      fs.copyFileSync('plates/' + id + '.webp', path.join(outDir, 'plates', id + '.webp'));
      plates[id] = 'plates/' + id + '.webp';
    } else
      plates[id] =
        'data:image/webp;base64,' + fs.readFileSync('plates/' + id + '.webp').toString('base64');
  }
let code = (
  await build({
    define: {
      BOMBAY_PLATES: JSON.stringify(plates),
      // Supplied material swatches, reduced to chips for the Interiors panel.
      BOMBAY_SWATCHES: JSON.stringify(
        Object.fromEntries(
          fs
            .readdirSync('swatches/chips')
            .filter((f) => f.endsWith('.webp'))
            .map((f) => [
              f.slice(0, -5),
              'data:image/webp;base64,' + fs.readFileSync('swatches/chips/' + f).toString('base64'),
            ]),
        ),
      ),
      BOMBAY_ASSETS: JSON.stringify(
        Object.fromEntries(
          fs
            .readdirSync('assets')
            .filter((f) => f.endsWith('.webp'))
            .map((f) => [
              f.slice(0, -5),
              'data:image/webp;base64,' +
                fs.readFileSync('assets/' + f).toString('base64'),
            ]),
        ),
      ),
    },
    entryPoints: ['main.js'],
    bundle: true,
    write: false,
    minify: true,
    legalComments: 'inline',
  })
).outputFiles[0].text;
let s = fs
  .readFileSync('page.html', 'utf8')
  .replace('/*APP*/', () => code.replaceAll('</script', '<\\/script'));
for (let f of ['manrope', 'cormorant-garamond'])
  s = s.replace(
    '@' + f,
    fs
      .readFileSync(
        'node_modules/@fontsource/' +
          f +
          '/files/' +
          f +
          '-latin-500-normal.woff2',
      )
      .toString('base64'),
  );
fs.mkdirSync(outDir, { recursive: true });
const licenses = [
  'three',
  '@fontsource/manrope',
  '@fontsource/cormorant-garamond',
]
  .map(
    (lib) =>
      lib + '\n' + fs.readFileSync('node_modules/' + lib + '/LICENSE', 'utf8'),
  )
  .join('\n\n');
fs.writeFileSync(outDir + '/index.html', s + '\n<!--\n' + licenses + '\n-->');
if (split) {
  // Static-host settings for a future, access-protected deployment. Nothing is
  // deployed by this script. Search engines are asked not to index the site.
  fs.writeFileSync(outDir + '/robots.txt', 'User-agent: *\nDisallow: /\n');
  fs.writeFileSync(
    outDir + '/netlify.toml',
    '[[headers]]\n  for = "/*"\n  [headers.values]\n    X-Robots-Tag = "noindex, nofollow"\n[[headers]]\n  for = "/plates/*"\n  [headers.values]\n    Cache-Control = "public, max-age=31536000, immutable"\n',
  );
  fs.writeFileSync(
    outDir + '/vercel.json',
    JSON.stringify(
      {
        headers: [
          { source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
          { source: '/plates/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
        ],
      },
      null,
      2,
    ) + '\n',
  );
}
