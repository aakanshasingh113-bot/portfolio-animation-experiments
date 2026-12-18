# Photographic plates: how the supplied realistic images are used

The supplied images are not a gallery. Each image is used in one of three ways: as a photograph projected into the live 3D scene, as a texture on 3D surfaces, or as a material chip in the Interiors panel. Every navigation feature, interaction, light setting, weather setting and palette from the previous build still works on top of them.

## How it works

Each supplied view is treated as a photograph taken by a real camera standing somewhere in this world. That camera position is the plate's pose.

1. **Pose recovery.** For each image I searched the camera rail for the position whose render matched the frame the image was made from. The tools are `tools/sweep.mjs`, `tools/fit.py`, `tools/fit2.py` and side-by-side checks.
   - Some phone images were redrawn at a different framing from the model. For those, a small lens correction is stored with the plate (`fit` in `plates.js`). Near the plate the live lens takes that correction on too, so the photograph fills the screen exactly.
2. **Reference capture.** At start-up the scene is rendered once from every pose, in colour and depth, at low resolution.
3. **Per-frame compositing** (`lens.js`). For each screen pixel the shader works out the 3D world position.
   - It projects that position into the plate camera and checks against the reference depth that the plate camera actually saw that surface.
   - Where it did, the photograph is shown. Where it didn't, the rendered scene shows instead. That covers surfaces the photo never saw, objects that moved (doors, curtains) and rain.
   - At the pose itself you see the untouched photograph. Moving away gives real parallax on the photographed surfaces.
4. **Relighting.** The photograph is multiplied by the ratio of the live render to the reference render, both heavily blurred. Time of day, the interior lamps and the monsoon therefore change the photographs as well. At the photographed state (16:30, dry, lamps on) the ratio is switched off and the photo is exact.
5. **Blending along the journey.** The two nearest plates crossfade by relative distance.
   - A magnification guard stops a far-away photo from being blown up.
   - Sky is borrowed only near a plate's pose, and only where that plate also saw open sky. Elsewhere the rendered sky dome, painted from the supplied `sky` image, takes over.
   - Inside the glass line the 3D room leads between the two photographed poses. The photographed chandelier and doors do not match the model closely enough to stretch across that stretch.
6. **Loading.**
   - Photographs are fetched and decoded with `createImageBitmap`, then uploaded to the GPU before they are used.
   - A plate only gains weight once its texture is ready. It then fades in over 0.35 s, so an unloaded image never appears.
   - The flight plates for the current screen orientation are decoded before the experience starts.
   - Room photographs load when you come near and are released after six idle seconds.
   - Phones and narrow windows (aspect below 0.9) use the phone set. Rotating the device switches set without losing journey progress or room.
7. **In-between screens.** The original camera rail blends between the phone and desktop framings for in-between shapes such as tablets. While the approach photographs are in use, the camera follows the rail of the set it shows, so it stands where those photos were taken.
   - The lens then fills the screen with the photograph, cropping at most a fifth of its height.
   - Where a photograph ends inside the view, it continues as a soft mirror image and dissolves into the live scene. This happens at the sides on a tablet, and above and below landscape room photos on a phone.

## Every supplied image and its use

The WebP zip and the PNG zip contain the same 34 pictures; the PNG `Originals/` folder holds the same five atlases as `assets/`. The WebP versions are used (smaller, same content).

| Supplied image | Where it lives | How it is used |
|---|---|---|
| References/Skyline-Desktop | `plates/desktop/Skyline.webp` | Opening view, journey progress 0. Projected onto the city, promenade and sea, with the sea surface gently animated. |
| References/Desktop/Tower | `plates/desktop/Tower.webp` | Tower stop, progress 3. Projected onto the tower and city. Orbit and zoom from there show parallax, then fall back to the model. |
| References/Desktop/Facade | `plates/desktop/Facade.webp` | Façade approach, progress 7.8. |
| References/Desktop/Balcony | `plates/desktop/Balcony.webp` | Balcony and glass line, progress 8.8. |
| References/Desktop/Entrance | `plates/desktop/Entrance.webp` | Glass doors opening, progress 9.25. The moving doors themselves stay live 3D. |
| References/Desktop/Living-room | `plates/desktop/Living-room.webp` | Arrival pose inside the residence, on wide screens. |
| References/Skyline-Mobile | `plates/mobile/Skyline.webp` | Phone and portrait version of the opening. |
| References/Mobile/Tower | `plates/mobile/Tower.webp` | Phone tower stop (lens corrected: the image is about 15% taller than the model). |
| References/Mobile/Facade | `plates/mobile/Facade.webp` | Phone façade approach, progress 7.1 (lens corrected). |
| References/Mobile/Balcony | `plates/mobile/Balcony.webp` | Phone balcony, progress 8.5. |
| References/Mobile/Entrance | `plates/mobile/Entrance.webp` | Phone glass doors, progress 9.2. |
| References/Mobile/Living-room | `plates/mobile/Living-room.webp` | Phone arrival pose (lens corrected: the image is framed about twice as wide as the model's view). |
| References/Residence-3201 | `plates/rooms/Residence-3201.webp` | Living room station, used on every screen size. |
| References/Rooms/Dining | `plates/rooms/Dining.webp` | Dining room. |
| References/Rooms/Show-kitchen | `plates/rooms/Show-kitchen.webp` | Show kitchen. |
| References/Rooms/Primary-suite | `plates/rooms/Primary-suite.webp` | Primary suite. |
| References/Rooms/Primary-bath | `plates/rooms/Primary-bath.webp` | Primary bath. |
| References/Rooms/Dressing | `plates/rooms/Dressing.webp` | Dressing room. |
| References/Rooms/Bedroom-2 | `plates/rooms/Bedroom-2.webp` | Bedroom 2. Also Bedroom 3 and 5, which are built mirrored, so the photo is projected mirrored. Also Bedroom 4, where the desk corner falls back to the model. |
| References/Rooms/Study | `plates/rooms/Study.webp` | Study. |
| References/Rooms/Sea-terrace | `plates/rooms/Sea-terrace.webp` | Sea terrace and window view. |
| assets/sky | `assets/sky.webp` | Sky dome, distant city panorama and environment light. |
| assets/material | `assets/material.webp` | Timber, stone and fabric textures on the 3D interiors (2 × 2 atlas). |
| assets/facade | `assets/facade.webp` | Elevation textures on the surrounding city blocks (2 × 2 atlas). |
| assets/tree | `assets/tree.webp` | Foliage cards. |
| assets/art | `assets/art.webp` | The canvas on the living-room feature wall. |
| Swatches/Marble, Travertine, Walnut, Boucle | `swatches/` (originals) and `swatches/chips/` (96 px) | Material chips in the Interiors panel. Walnut, Travertine and Bouclé also texture the palette dots, tinted the way each palette tints the 3D surfaces. |
| Swatches/facade-0 … facade-3 | same | The "Materials of the residence" strip in the Interiors panel. They are crops of the façade atlas, which already textures the city. |
| Originals/*.png (PNG zip) | not copied | Identical content to the five `assets/*.webp` files, which are used instead. |

Previous assets are kept in `backup/assets-v3/` and the previous standalone build is in `backup/Above-Bombay-3.html`.

## Rights

The user supplied these images and said they were made with ChatGPT image generation. They are not third-party photographs and no stock imagery is embedded. Before any public or commercial use, confirm the image-generation terms that applied when they were made. Three.js (MIT) and the two typefaces (SIL OFL) are credited in `licenses/` and in the HTML.

## Testing done

All tests ran in headless Chromium on the SwiftShader software renderer. No physical GPU was available.

- **Matched shots.** 24 stations: skyline, approach, tower, façade, balcony, doors, every main room, morning, golden hour, night and monsoon.
  - `shots/before/`: the previous build.
  - `shots/after/` (1280 × 720) and `shots/after-phone/` (390 × 844): this build.
- **Other viewports.** 10 stations each at 360 × 800, 375 × 812, 393 × 852, 430 × 932, 768 × 1024, 844 × 390, 1440 × 900 and 1920 × 1080. These were reviewed during development; samples are in `shots/viewports/`.
- **Interaction tests.** `controls.mjs`, `devices.mjs` and `rotate.mjs` were re-run.
  - The controls output and the device log are identical to the previous build's evidence.
  - Rotation keeps journey progress and room in both directions, both mid-flight and inside.
  - `validate.mjs` passes.
- **Static site.** `site/` was served over HTTP. Every plate loaded, with no failed requests and no page errors, at desktop and phone sizes.

## Measurements (software renderer, 800 × 450)

`tools/bench2.mjs` measures time to ready and per-checkpoint render plus readback along the path. It is one run each on the same machine.

| | Previous build | This build |
|---|---:|---:|
| Standalone HTML size | 5.35 MB | 12.16 MB |
| Time to ready | 4.2 s | 7.6 s |
| Median render and readback per checkpoint | 482 ms | 455 ms |
| 95th percentile | 910 ms | 737 ms |
| JS heap after the run | 111 MB | 93 MB |

Raw rows are in `evidence/photo-before.json` and `evidence/photo-after.json`.

- These are software-rendering costs and say nothing about frame rate on a real GPU.
- The difference in per-frame cost is within run-to-run noise on this renderer.
- The extra start-up time is mostly the 21 reference captures and decoding the opening photographs.
- The split site (`site/`) first loads a 5.6 MB page, then about 1.7 MB of plates for the current orientation; room photos load on demand.

### Day 3 (whole-frame compositing)

| | Day 2 build | Day 3 build (2 runs) |
|---|---:|---:|
| Time to ready | 8.3 s | 8.3 s / 7.9 s |
| Median render and readback | 536 ms | 439 ms / 416 ms |
| 95th percentile | 898 ms | 995 ms / 899 ms |

The day-2 and day-3 runs were made on this machine, which was more loaded than in the table above. The p95 is the facade-to-balcony checkpoint (p 8.5), where two photographs are blended.

## Honest limitations

- **Between photographed poses the whole frame is 3D** (day 3). It is never part photo, part 3D: views without a matching photograph fade entirely to the model. Until the images in `Above-Bombay-References.zip` are generated, these views are 3D:
  - most of each flight leg;
  - turning around in a room;
  - rooms with no photograph.
- Close to the skyline pose, a faint copy of the tower crown can show in the sky beside the tower on wide screens.
- **Rooms without a supplied photo are 3D only:** secondary baths, the powder room, service areas, the gallery, and views facing away from the photographed direction (for example looking back from the living room).
- **The interior photographs show the Milano palette.** Choosing another palette switches the interior and close façade photos off, so the colours you choose are what you see.
- **On portrait screens the landscape room photos cover the middle of the view.** Above and below them the 3D room continues, with a soft blend.
- **On tablets in portrait the approach photos keep their full height, so the outer edges of the screen are live 3D city.** These edges look softer and hazier than the photograph.
- **Approximate fits.** The phone lens corrections were measured by eye from matching features and are approximate. Bedroom 4 uses the Bedroom 2 photo although its furniture differs.
- **No GPU numbers.** Frame rate on real phones and laptops has not been measured here.
