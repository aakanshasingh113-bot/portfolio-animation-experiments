# Above Bombay · Photographic edition

This edition builds the supplied realistic images into the live experience. The skyline, tower, façade, balcony, glass doors, living room and every photographed room show the supplied photographs projected onto the 3D scene. You can still orbit, walk, open doors, change the light and weather, switch palettes and use the plan. See PLATES.md for how it works, where each supplied image is used, test results and limitations.

- `dist/index.html`: standalone, single file (about 12 MB, everything embedded).
- `site/`: static folder for Netlify or Vercel. The photographs are separate files and load on demand, so the first page is smaller. It must be served over HTTP: opening `site/index.html` from disk cannot fetch the photographs. Use `dist/` for that.
- `shots/before`, `shots/after`, `shots/after-phone`, `shots/compare-*.jpg`: matched comparisons.

## Start here

Open dist/index.html directly in a recent WebGL 2 browser with hardware acceleration. The standalone HTML contains all the working assets. If a file preview blocks JavaScript, download the file and open it in a browser. On phones where local files are restricted, use a private static server. Nothing has been published or sent to a property developer.

## Explore

- The skyline and first approach are text-free. Tap or click the view, swipe up, scroll or press Enter to approach. Scroll or swipe down to move back along the path. Small strokes move partway. Tap to finish the current approach automatically. The brief circular cue fades away.
- Drag around the tower to orbit. Pinch or scroll to zoom. Choose 32 and Step inside. Four other floor choices are exterior comparisons.
- Tap an open floor area to walk there. Drag anywhere in the scene to look around, including during a walk. A new tap redirects the walk. Escape stops walking. The arrow keys and WASD are secondary controls.
- Tap supported door panels, curtains, drawer fronts, basin taps, lights and wardrobe panels. Open glass doors before crossing. Room doors can open for a planned route. Furniture and walls block floor picking.
- Open Rooms for guided room changes, previous, next, reset view, a guided sequence and a turn-around command. The cutaway model, furnished or architectural plan and walk mode share room coordinates. Use the plan zoom buttons to enlarge the layout, then pan. The room list and plan now walk to the selected position. To reach a distant room quickly, select it in Model. Reduced motion gives instant room changes.
- Interiors changes materials and can save a palette locally. Time controls the sun, lamps and rain. Capture saves a PNG. The plan can print through the browser. The menu also offers reduced motion, resolution, fullscreen and hidden controls. Move the pointer or tap to restore controls. The viewing form only downloads a draft on the device.

## Work on the source

The project is intentionally buildable offline after dependency installation. Use Node 22 or 24 and npm ci, then npm run build. The output is dist/index.html. Source geometry lives in the JavaScript modules. The WebP files in assets are embedded at build time. See ARCHITECTURE.md and QA.md for implementation details, validation and limits.

For a computer-only private review run `python -m http.server 8080 --bind 127.0.0.1 --directory dist` and open http://127.0.0.1:8080. Opening the file directly works as well.

For a future authorised deployment, use the static preset in Netlify or Vercel, select this directory as root, install via npm ci, build via npm run build and serve dist. Alternatively upload only dist to an access-controlled static host. Configure access protection before any deployment. An unlisted link alone does not keep a site private.

The screenshots directory contains captures from the original and revised builds. The MP4 is a separate inspection recording. Neither screenshots nor video are loaded by the app.

## Motion review

The previous standalone build is in backup. The new build in dist works independently. The QA report explains the two different capture methods. The 24 fps previews reconstruct the programmed timings. The WebM records wall-clock playback on a software renderer. Watch the WebM to see the limitations of that environment.

Run `node metrics.mjs` and `node validate.mjs` for path checks. For browser tests set CHROME to the local Chromium executable. Run `node controls.mjs`, `node devices.mjs` and `node rotate.mjs` for interaction checks. Run `node bench.mjs --before` and `node bench.mjs` sequentially for the 800 × 450 rendering comparison. These scripts rewrite the measurements in evidence. The capture script accepts live, phone and wide as arguments. Encode the numbered JPEGs at 24 fps using FFmpeg.
