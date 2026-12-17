# Handoff: where this stopped

Branch: `claude/affectionate-gates-abe522`. Everything below is committed and pushed. Nothing has been published or deployed anywhere.

## Done

- **Supplied images integrated into the live experience as projected photo plates** (`plates.js`, `lens.js`, changes in `main.js`).
  - Covers desktop and phone sets for skyline → tower → façade → balcony → glass doors → living room, plus 9 room photographs, mirrored where suites are mirrored.
  - Photos are relit by time of day, lamps and monsoon, with crossfades along the journey.
- **Supplied texture atlases** now drive the 3D surfaces (`assets/`). The swatch images appear in the Interiors panel.
- **Fixes in this session:**
  - Plate lens recorded at the wrong aspect on non-16:9 windows.
  - Floating tower-crown fragments in the phone sky.
  - Hard sky rectangles mid-flight.
  - Chandelier smear between the doors and the living room.
  - Exterior photos leaking inside rooms.
  - Hard seam above and below room photos on portrait screens.
  - Lens corrections for the phone Tower, Façade and Living-room images.
- **Builds.**
  - `dist/index.html`: standalone.
  - `site/`: Netlify/Vercel folder with noindex headers and robots.txt; tested over HTTP with no failed requests.
  - `Above-Bombay-4.zip`: the project, without node_modules.
- **Tests.**
  - controls, devices and rotate match the previous evidence; validate passes.
  - 24 matched shots: `shots/before` vs `shots/after` (1280×720) and `shots/after-phone` (390×844).
  - Viewport samples are in `shots/viewports/`.
  - Montages: `shots/compare-desktop.jpg`, `shots/compare-phone.jpg`.
- **Measurements** (software renderer only) are in `PLATES.md` and `evidence/photo-*.json`.
- **Docs.** `PLATES.md` covers the method, every supplied image and its use, tests, measurements and limitations. `README.md` and `ARCHITECTURE.md` are updated.

## Pending / next ideas

1. `shots/viewports/` was captured shortly before the last two small fixes: exterior plates off inside, and a tighter arrival-plate range. Re-run it to refresh:
   `node shots.mjs dist/index.html shots/viewports/<WxH> W H '^(01|03|05|06|07|08|10|12|17|20)'`
2. The mid-flight city still looks projection-mapped in places. A possible improvement is per-plate fade-out by reprojection error, or more intermediate flight plates if more images are supplied.
3. The glass doors double up briefly in the balcony → entrance crossfade.
4. Rooms with no supplied photo stay 3D: secondary baths, powder room, gallery, service rooms, reverse views. More images would fill these.
5. The phone lens corrections (`fit` in `plates.js`) were measured by eye. They could be refined with feature matching against the 3D at the plate pose.
6. Measure on a real phone and laptop GPU. Only software-renderer numbers exist.

## Commands

```bash
npm ci
node build.mjs            # dist/index.html (standalone)
node build.mjs --split    # site/ (serve over HTTP)
node shots.mjs dist/index.html shots/after 1280 720
CHROME=/opt/pw-browsers/chromium node controls.mjs
node tools/bench2.mjs dist/index.html after
```
