# World, specification and assets

## Spatial contract

The Three.js scene uses metres. Y points up, +Z points west towards the Arabian Sea and −X points north. The water plane is at zero, the promenade at 5 m and the tower at the horizontal origin. The shoreline is an original curve with a seawall around Z = 65 near the tower. This is an artistic arrangement. It uses no survey, exact landmark placement or geographic data.

A 4 m storey pitch puts level n at 5 + 4(n − 1) metres. Levels 1–2 form the lobby, levels 15, 29 and 44 include gardens, 32–33 share the signature volume, 38–39 and 42–43 are paired shells. Other levels are residential façade modules. The roof has a pool and a fin crown. The tower generator skips both 32 and 33. The home generator fills that footprint from the slab at 128.76 m to the next slab at 136.76 m. The salon has 7.75 m of clear height. The remaining ceilings sit at 3.75 m with screened upper voids.

The camera starts about 595 m offshore for a legible opening composition. Two parametric paths meet at the visitor’s orbit angle and zoom. The camera travels by apparent distance with a separate time envelope for each leg. Progress 3 frames the tower. The main guard is 1.1 m high at Z = 13. The doors meet at X = 0 on the Z = 9.91 track, each travelling 1.73 m. The eye settles at Y = 130.62 and Z = 8.88. This shorter arrival preserves clearance around the tables. The same world remains visible through the glass. The cutaway hides the upper envelope and surroundings. A 16 cm occupancy grid supplies return paths from walk mode. Room selection and guided stops use the same walking controller. The model provides a quick crossfade between scales.

## Residence 3201

The conceptual internal area is 30 × 20 m, or 600 m² / 6,458 sq ft, rounded to 6,500 for the comparison. It includes partitions and the private entry recesses. It excludes the three terraces and shared lift shafts. This conceptual envelope is unsuitable for certified carpet area calculations.

| Space | Metres | m² |
|---|---|---:|
| Living | 12 × 8 | 96 |
| Dining | 5 × 8 | 40 |
| Study | 5 × 8 | 40 |
| Primary suite including bath and dressing | 8 × 8 | 64 |
| Four bedroom suites, each with a 2.4 × 3.5 bath | 4 × 5 × 10 | 200 |
| Show kitchen | 5 × 10 | 50 |
| Service kitchen | 5 × 6 | 30 |
| Powder room | 2.3 × 4 | 9.2 |
| Utility | 2.7 × 4 | 10.8 |
| Gallery | 24 × 2 | 48 |
| Lift lobby and service entry | 2 × 3 × 2 | 12 |
| **Total inside** | | **600** |
| Main, primary and study terraces | (15 + 7 + 5) × 3 | 81 |

The primary suite contains two 3 × 4 m rooms for bathing and dressing. Five en suites and the powder room make six bathrooms. A central gallery separates the entertaining spaces from four bedroom suites. The kitchen sits across the gallery from dining. Lift and service doors are architectural end points only.

## Source and rights

- main.js coordinates the renderer, lighting, state, input, Web Audio, downloads and panels. page.html holds layout and type. build.mjs creates the offline bundle.
- path.mjs and route.js implement the camera and return routes. home.js contains the room dimensions, portals, material textures, palette and collision data. plan.js generates the interactive SVG from the same dimensions and obstacle outlines.
- city.js uses seeded city blocks, texture atlases, planted areas, moving road traffic and night illumination. sea.js generates the sky, wave shading, foam, clouds, boats, birds and rain. tower.js builds the shell using instancing and custom glazing.
- living.js merges custom seating, lighting, joinery, ceramics and artwork by material. suites.js instances the secondary furniture and keeps movable parts separate. All models are generated in JavaScript. No external models or network requests are needed at runtime. Wave sound is synthesised from filtered noise.
- Three.js r170 is MIT licensed. Manrope and Cormorant Garamond are distributed under the SIL Open Font License. Notices are in licenses and the HTML. esbuild and Playwright are development tools. All scene artwork, visual identity, geometry and sound code were made for the project. No third-party reference imagery is embedded. The photographic edition adds the user-supplied realistic images: views in plates and material swatches in swatches. They are documented in PLATES.md. plates.js holds their poses and loading, and lens.js composites them. The five supporting images in assets were supplied for this edition. They provide illustrative scenery and surfaces. sky.webp is the distant city panorama and environment light source. material.webp provides four surface tile samples. facade.webp provides four elevation tiles. tree.webp supplies transparent foliage. art.webp is the feature-wall canvas.
- assets.js decodes the images before entry. lens.js reconstructs depth for contact shading, edge smoothing and highlight compression. mirror.js runs a reflection pass for the occupied bathroom when supported. movement.js filters ray hits and controls walking over the occupancy grid in route.js. The floor marker, collision tests and route planner operate in local metres.

## Limits of this edition

The visual style is illustrative. Materials use procedural maps, ambient lighting, directional shadows and approximated glass. Indirect lighting, long-range reflections, waves, celestial motion, rain and traffic are approximations. There is no wet-surface simulation or measured solar study. Palm and tree foliage includes textured planes.

Only 3201 is navigable. The four comparison entries have approximate façade zones and editorial specifications. They have no individual floor plans, live availability or interior models. The crown and common areas are exterior geometry. The private lift does not travel. No separate family lounge, cinema, staff quarters, pantry, dedicated meditation room or amenity tours were built.

The plan represents the layout with approximate furnishing footprints. The double-height wall can obscure part of the cutaway at low angles. Reduced motion also allows instant room selection. Collision uses footprints rather than full rigid-body physics. The room sliders are tracked, but cupboard swings and drawer extensions retain static footprints. Picking can select an object behind another surface. Folded curtain geometry compresses along its rail. Appliance and plumbing behaviour is limited to selected interactions. The five material presets change shared finishes. They do not replace furniture or offer individual material histories. Comparison is a list. The printable plan serves as the property sheet. No custom brochure generator, filtering system or backend is included.

## Motion and rendering

The control parameter still ranges from 0 to 10 so the surrounding UI and escape commands can keep their existing semantics. The tower stop at 3 separates the two legs. Each leg has a 256-interval table of cumulative travel weighted by camera depth, rotation and field of view. A binary search maps the time envelope to that table. The residence approach decreases radius exponentially and steadily aligns with the centre opening. Door travel follows lens distance in either direction. The standing camera inherits the final lens and pose.

Wheel and swipe input move a bounded target. A critically damped spring follows the target. An automatic command takes over from the current progress and velocity. A 50 ms maximum time step limits single-frame displacement. A long stall can therefore extend the journey. Visibility changes clear the clock and gesture history. The automatic resolution controller uses 64 settled samples before stepping down and leaves the user's explicit quality choice alone.

The city and apartment use separate cached directional shadow projections. Their lighting weights sum to one, with an eased blend before the balcony. The shader skips the inactive shadow sample. The exterior group is culled in a narrow forward-facing section of the lounge. The near plane moves in gradually. Turning back restores the exterior. A time-of-day adjustment refreshes shadow depth when the sun settles.

The room planner first simplifies a 16 cm grid route using direct visibility. It reserves a small extra safety margin where possible, tests rounded corners against the collision map and reverts to the safe bend if an arc cuts into an obstacle. The walker carries leftover travel across short segments and reduces speed according to the remaining distance. Room navigation aims a little ahead. Dragging gives the visitor control of the view.
