import fs from 'node:fs';
import { build } from 'esbuild';
let code = (
  await build({
    define: {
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
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', s);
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
fs.writeFileSync('dist/index.html', s + '\n<!--\n' + licenses + '\n-->');
