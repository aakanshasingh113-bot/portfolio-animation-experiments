# The Quiet Kiln: design notes

`the-quiet-kiln.html` is the whole experience in one self-contained file (about 2.3 MB including the supplied photographs; no network requests). The readable source is in `src/`. Run `node build.mjs` to rebuild.

This document covers:

1. What was wrong with the version I was given
2. The research behind the changes, with established findings, observed patterns and my own hypotheses kept separate
3. Features removed, simplified, kept and added
4. The most significant UX improvements
5. Testing: what I actually ran, what it showed, and what is still limited
6. Simulated first-time-user walkthroughs, clearly labelled as simulated

---

## 1. Honest audit of the previous version

The previous build had a lot of craft in it, and its studio photographs are its identity. They are kept here exactly as supplied (`assets/`, embedded byte-for-byte; SHA-256 checked against the delivered zip). What did not work was how the live pot was put into the photo.

**The pot was composited, not placed.** The photo was a CSS background scaled 3.35× by a CSS transform. The pot was a separate WebGL canvas moved around with CSS. Its "shadows" were two CSS blurred ellipses. Nothing tied the pot's perspective, light or shadow to the photograph, which is why it read as floating. Scaling the photo with CSS was also independent of the 3D projection, so alignment could drift at some viewport sizes.

The journey, step by step, at 390×844 (a typical phone):

| Moment | What happened | Why it matters |
|---|---|---|
| Enter | The photo zoomed by CSS and went soft. A separate canvas faded in over it. | The approach degraded the image, with no sense that the lens was focusing on anything. |
| First touch | Three rows of controls, stage tabs, a header, a scene label, a mood label and an undo row covered about 30% of the screen before the clay was touched. | The pot was not the hero. Choice and chrome came before any feeling of clay. |
| Sculpt | The sculpt function mixed horizontal and vertical drag, so the same gesture did different things at different heights. | Unpredictable response breaks the sense of competence, which is a key part of motivation (see research). |
| Tools | 11 tools, several overlapping (smooth vs rib vs sponge, several carve variants), plus size and strength sliders. | Choice overload at the moment people are most uncertain. |
| Decorate / glaze | 12 glazes × 6 finishes, plus moods, prompts, recipes, films and props. | Many of these were not about pottery. The glaze looked the same before and after firing. |
| Fire | A progress transition. | The most ritual moment in real pottery was the least felt. |
| Reveal | The pot reappeared on a coloured gradient "location". | No reveal: nothing changed in the material, and the studio disappeared at the emotional peak. |
| Photograph / share | Eight gradient "locations" and filters. The share link was hard-coded to someone else's domain. | The share link was broken for anyone else hosting the file. |
| Performance | About 4–7 fps in a software-rendered test browser. The file was 2.9 MB, with three.js inlined unminified. | Slow first load on mobile data. |

## 2. Research summary

Each finding is labelled:

- **[E] Established**: peer-reviewed research or a published standard.
- **[O] Observed**: patterns in shipped products or public reviews. This is not research.
- **[H] Hypothesis**: my design judgment. Untested.

I did no user research. Nothing below is a user study I ran.

### Motivation, flow and ownership

- **[E] Competence, autonomy and relatedness predict enjoyment of games.** Ryan, Rigby & Przybylski (2006), *Motivation and Emotion* 30. This means controls must respond predictably (competence), and there are no right answers (autonomy). https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf
- **[E] The IKEA effect: people value things they made themselves, but only if they complete them.** Norton, Mochon & Ariely (2012). In the experiments, unfinished items lost the effect. This is why every path in the app ends in a finished, fired, named and signed piece, and why the draft autosaves. https://dash.harvard.edu/handle/1/12136084
- **[E] Choice overload is real but conditional.** In Chernev, Böckenholt & Goodman's meta-analysis (2015, 99 observations, N = 7,202), the effect depends on moderators: task difficulty, preference uncertainty, choice-set complexity, and decision goal. A first-time potter has high preference uncertainty, so fewer, clearly different options should help here. https://www.kellogg.northwestern.edu/faculty/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual
- **[E] Peak-end rule: people remember an experience mostly by its most intense moment and its end.** Kahneman et al. (1993), *Psychological Science*. This is why the firing and reveal are a ritual, and why the session ends on a lit, finished piece and not on a menu. https://www.psychologicalscience.org/journals/psychological-science/j.1467-9280.1993.tb00589.x/

### Calm, touch and sound

- **[E] Handling clay improved mood more than handling a ball of soft material in a randomised trial.** Kimport & Robbins (2012), *Art Therapy* 29(2), N = 102. This is physical clay, so its relevance to a screen is an assumption [H]. https://informahealthcare.com/doi/abs/10.1080/07421656.2012.680048
- **[E] ASMR is described by experiencers as a flow-like, relaxing state, often triggered by soft repetitive sounds and close attention.** Barratt & Davis (2015), *PeerJ* (survey, self-report). This informs the continuous wet-clay contact sound tied to finger speed and the quiet room tone. https://peerj.com/articles/851
- **[O] Cozy and low-stress games avoid fail states, timers and scoring.** Oskar Stålberg described Townscaper as "a toy", with no goals (PC Gamer; Bloomberg, 2020). Academic work on "cozy games" is still mostly qualitative student theses (Utrecht, Erasmus). So I treat this as an observed pattern, not as established evidence.
  - https://www.pcgamer.com/townscapers-developer-on-how-its-radically-casual-design-is-inspiring-a-new-wave-of-low-stress-builders-to-adapt-the-blueprint/
  - https://www.bloomberg.com/news/articles/2020-07-24/the-video-game-where-you-build-an-empty-town
  - https://studenttheses.uu.nl/handle/20.500.12932/47430
  - https://thesis.eur.nl/pub/74942/

### Mobile and interface

- **[E] Touch target size.** WCAG 2.2 sets 24×24 CSS px as the minimum (AA, 2.5.8) and 44×44 as enhanced (AAA, 2.5.5). Apple HIG uses 44 pt and Material Design uses 48 dp. Every control here is at least 44 px. https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced
- **[O] Many people use phones one-handed.** In Hoober's 2013 observation of 1,333 people, 49% held the phone in one hand. This is observational and not recent, but the direction is widely reproduced. As a result, all controls sit in a bottom dock within thumb reach, and the top bar only has rarely used actions. https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php
- **[E/O] Progressive disclosure: show what's needed for the current task, and reveal the rest on demand.** Nielsen Norman Group. Tool hints appear once, the first time a tool is chosen, and never again. https://nngroup.com/articles/progressive-disclosure/
- **[O] Pottery apps get recurring complaints.** Pottery.ly reviews complain about ads and paywalls interrupting the making. Common Sense Media notes Let's Create! Pottery needs patience and gives it a privacy rating of "Fail". So this app has no account, no network calls, no ads, and stores everything only on the device.
  - https://justuseapp.com/en/app/1449834010/pottery-ly-3d-ceramic-maker/reviews
  - https://www.commonsensemedia.org/app-reviews/lets-create-pottery-hd

### Real pottery (for realism)

- **[E] Clay shrinks about 10–15% from wet to fired.** For example, Cerritos College ceramics notes; Digitalfire on firing shrinkage. The fired piece is scaled to 0.89. https://www.cerritos.edu/ceramics/art150/art150bct.htm · https://digitalfire.com/glossary/firing+shrinkage
- **[E] Glaze "breaks" (thins and changes colour) over edges and ridges, and pools in recesses.** Digitalfire. Both are simulated from the actual carved and throwing-ring relief, so your marks change how the glaze looks. https://digitalfire.com/glossary/breaking+glaze
- **[E] Raw glaze is chalky and pale, and gets its colour in the fire.** This is standard studio knowledge. The glaze stage therefore shows raw, powdery colour, and the kiln transforms it. That is the reveal.
- The foot is wiped clean of glaze so it doesn't fuse to the kiln shelf. Turning the piece over shows bare clay and your mark.

### Hypotheses this design rests on (untested)

- **[H]** If the pot shares the photograph's camera, light and shadow, people read it as standing in that room, and that belief is what makes a photographed studio feel like a place and not a backdrop.
- **[H]** Softening the photo away from the wheel as you lean in reads as a lens focusing on the clay, not as a low-resolution image.
- **[H]** Hiding all chrome during camera moves makes the moves feel like leaning in, not loading.
- **[H, replaced]** I first assumed that showing the fired piece back on the wheel, in the same light, would make the transformation easiest to see. The project owner questioned this on first use: a finished pot doesn't go back on the wheel. That is one person's reaction, not a study, but it matches studio practice (the wheel is for wet work, finished ware goes to the shelf). So the hypothesis is now:
- **[H]** A finished piece belongs on the shelf with the studio's own pots. There it reads as *done*, and as part of the place. Over several visits the shelf fills with your work. That is a quiet, visible record of making, with no counters.

---

## 3. Features: removed, simplified, kept, added

### Kept exactly as supplied

- `studio-continuous-wide.webp` (landscape) and `studio-continuous-portrait.webp` (portrait). This is the same continuous pair and the same anchor and zoom the original used: wheel at (0.507, 0.474) wide and (0.503, 0.486) portrait, about 3.35× and 3.45× zoom.
- `wet-clay-v7.webp` is applied to the 3D clay material. The default clay, terracotta, takes its colour from this photo, and other clay bodies are tinted from it.
- `clay-grain.webp` provides the fine grain of the fired and bisque surface.

The other variants in the zip (`studio-wide-v1`, `studio-portrait-v1`, `studio.webp`, full-resolution PNGs and previews) are not used. The README names them as alternatives, and the v1 images already contain a photographed pot, which would sit under the live one.

### Removed

| Feature | Why |
|---|---|
| CSS-scaled photo + separate 3D canvas + CSS shadow ellipses | Replaced by one WebGL frame: the photo and the pot share a camera matched to the photo, and the pot casts a real shadow on the photographed bat. |
| "Mentor" coaching panel | Instruction text competed with the clay. Replaced by one-time captions at the moment of need. |
| "Shape with words" (text to pottery) | An AI-shaped shortcut that skips the making, which is the point. It undermines the IKEA effect. |
| Sketch to pottery | Same reason. |
| Photo palette extraction | Not pottery. Added choices without adding feeling. |
| Glaze "recipes" | Choice at the wrong moment. Glaze is now a small set of test tiles. |
| Film filters and 8 gradient "locations" | The piece is photographed where it was made, in the studio photograph. |
| Props | Decoration around the pot distracted from the pot. |
| Four-mood modal | A setting that changed nothing about the clay. |
| Gift wrapping and certificate | The certificate became an optional small label on the photo (name, clay, glaze, date). |
| Software CPU renderer fallback | Very slow and looked different. Replaced by a clear message if WebGL is unavailable. |
| Size and strength sliders | Pressure is expressed by how far and fast you move your finger, like real hands. |
| 6 "finishes" | Finish is now part of each glaze (gloss, satin or matte), as with real glazes. |
| Hard-coded share URL | It was a bug. Links now use the current page, and are only offered when the page is served over http(s). |

### Simplified

| Was | Now |
|---|---|
| 5 stages | 4: **Throw, Glaze, Fire, Keep**. Decoration lives inside Throw (needle) and Glaze (brush). |
| 11 sculpting tools | 3 tools with clearly different jobs: **Hands** (raise, open, shape), **Rib** (smooth and refine), **Needle** (carve rings or draw). |
| 12 glazes | 8 glazes, chosen to be clearly different and historically real (celadon, tenmoku, shino, Chun blue, honey, wood ash, satin white, persimmon). |
| Wheel speed control | One toggle. The speed differs by stage automatically. |
| Many always-visible controls | One dock, one row on most stages, nothing visible during camera moves. |

### Kept

- Undo and redo (now on replayable shape data, so they're exact)
- Shelf of kept pieces
- Photo export (4:5, 9:16, 1:1), now rendered in the studio photograph
- Turntable video
- Share link (fixed)
- Backup and restore file
- Signature on the foot
- A handle option for mugs

### Added

- A camera calibrated to each photograph. The bat's ellipse was measured in the image (about 8° viewing elevation; 163 px across in the wide photo, 125 px in portrait) to set the camera, so the pot stands on the photographed bat at the right scale and angle. Zooming crops the photo and the 3D projection together, so they cannot drift.
- Real shadow and contact occlusion from the pot onto the photographed bat, from a light matched to the window. Reflections in glaze come from the studio photo.
- **Finished work goes on the photographed shelves.** The boards were measured in both photographs: each board's top edge, thickness and clear height, and the free stretches between the studio's own pots. The boards were then given an invisible 3D body at the shelf's measured distance (about 1.2 m behind the wheel in the wide photo). That body hides whatever stands behind the wood, and catches contact shading.
  - Out of the kiln, your piece goes to the free spot nearest eye level.
  - The pieces you keep (the newest seven) stand in the remaining free spots. They are all real 3D pieces rebuilt from their saved shape and glaze data.
  - A piece is never scaled to fit. If it is too tall or too wide for any free spot, it stays by the wheel, and a caption says so.
  - "Turn over" takes the piece off the board and turns it in front of the shelf, clear of the boards above and below, then sets it down on its rim.
  - Tap a kept piece at the door to pick it up. On a phone, the shelf sheet has "Stand up and see them on the shelf".
- Depth of field: when you sit at the wheel, the photo softens away from the clay.
- Firing ritual in a separate kiln room. The photos contain no kiln, so you cross to it through a short fade:
  - You close the door. The temperature rises and falls with real milestones (573° quartz inversion, cone 6), and the kiln glows and pings as it cools.
  - You open it yourself. Skippable.
- Material transformation: wet clay (the supplied photo), then leather-hard, bisque with chalky raw glaze, then fired. Fired glaze pools and breaks, and the piece shrinks 11%.
- With the wheel stopped, Hands presses dents and Needle or Brush draws freely.
- Your draft autosaves, so closing the tab never loses work. A finished piece is kept automatically if you start another.
- A synthesised soundscape: room tone, birds, the wheel motor, wet clay under your fingers, and the kiln roar and pings.

---

## 4. Most significant UX improvements

1. **The pot belongs to the photograph.** Same camera, same light direction, a real shadow on the bat, and reflections taken from the room.
2. **Direct manipulation throwing.** Your finger is projected onto the pot's axis plane, so:
   - moving in or out changes the wall under your finger
   - drawing upward lifts and thins the clay above it
   - pressing down at the rim compresses it

   No mode, no slider.
3. **Sculpting can't move the view.** One finger on the clay only shapes. One finger off the clay does nothing at the wheel. Pinch zooms. The framing is frozen while you touch the clay. The page never scrolls (`touch-action: none`).
4. **The firing is a ritual and the reveal is a real change.** Raw glaze is chalky and dull. After the firing it is glossy, deep and broken over your carved lines, and it comes out of the kiln onto the photographed shelf, standing among the studio's own pots.
5. **Progressive disclosure.** One caption at a time, and only the first time. The first instruction is a ghost finger on the clay, with no text panel.
6. **Ownership.** You sign the foot and name the piece. It stands on the real shelf in the photograph, and every piece you keep is still there next time you walk in. Tap one at the door to pick it up again. No points, streaks or notifications.
7. **The UI recedes.** All chrome hides during camera moves. A 44 px minimum target applies everywhere. Controls are within thumb reach.

---

## 5. Testing: what was actually run

All tests ran in headless Chromium (Playwright) with **software WebGL** (SwiftShader). No GPU was available in the build environment. Frame rates below are therefore CPU-emulation numbers: useful for comparing before and after, not a prediction of phone performance. No test was run on a physical phone.

### Full journey, scripted, at all five required sizes

One script (`journey.js`, kept out of the repo) runs every step:

1. load, then "Sit at the wheel"
2. two upward pulls, push out at the belly, pull in at the neck, carve a ring with the needle
3. "Let it dry", dip in Chun blue, dip the rim in tenmoku, brush a band
4. go to the kiln, fire, skip ahead, open, bring the piece back
5. turn it over and back, open the photo sheet and close it with Escape
6. keep it, then open the shelf
7. "Make another" (the finished piece must stay in the same spot on the shelf while fresh clay appears on the wheel)
8. stand up and look at the studio from the door

It screenshots each step and records every console error and page error.

| Viewport | Steps completed | Console / page errors | Escape closes sheet | Piece placed on a shelf, and still in the same spot after "Make another" | Wheel-view fps (software WebGL) |
|---|---|---|---|---|---|
| 360×800 | 19 / 19 | 0 | yes | yes | 19.0 |
| 390×844 | 19 / 19 | 0 | yes | yes | 17.3 |
| 430×932 | 19 / 19 | 0 | yes | yes | 18.3 |
| 768×1024 | 19 / 19 | 0 | yes | yes | 11.0 |
| 1440×900 | 19 / 19 | 0 | yes | yes | 5.3 |

These fps numbers are noisy because the CPU is shared. At 1440×900, a back-to-back rerun measured 7.3 fps for this build and 6.7 fps for the build before the shelves were added, so the shelves don't slow the wheel view. The previous version measured about 4–7 fps in the same software renderer.

### Shelf checks (390×844 and 1440×900)

A second script seeds two kept pieces (a low bowl and a tall vase) and a fired draft, then:

- Checks that, at the door, the kept pieces are visible standing on the photographed boards.
- Checks that "Back to your piece" puts the draft on the free board nearest eye level, with the vase beside it. The foot projects onto the photographed board edge (photo pixel row 536 against the measured edge at 535).
- Turns it over and back. The piece reaches upside-down, resting on its rim, at 0.107 m lift (its fired height).
- Checks that "Make another" leaves it on the shelf, and that three pieces are counted on the arrival note.
- Taps the vase at the door. That opens it in the keep view at the exact spot where it stood.

0 errors at both sizes. Load to first frame from a local file takes a few seconds, most of it decoding the embedded photographs and three.js. The file is 2.3 MB, compared with 2.9 MB before.

### Reliability checks (390×844, touch events sent through the Chrome DevTools Protocol)

| Check | Result |
|---|---|
| Fresh visit offers "Sit at the wheel" | Pass |
| A one-finger drag off the clay leaves the camera, the photo framing and the clay unchanged | Pass |
| The page never scrolls | Pass |
| A touch pull on the clay raises it (0.088 m → 0.134 m) | Pass |
| Undo restores the exact previous height | Pass |
| After a reload, the button reads "Return to your piece" | Pass |
| The draft's height survives a reload exactly | Pass |
| Share link is compact (about 950 characters, gzip in the URL fragment, nothing uploaded) | Pass |
| The share link opens the same piece read-only, with "Make your own" | Pass |
| No page errors | Pass |

### Alignment check

In a test-only mode (`?calib`), a red 3D circle of the bat's radius is drawn on the bat. Screenshots at 1440×900 and 390×844 show it lying on the photographed bat's edge in both photographs, within a few pixels.

### Bugs found by testing and fixed

- A syntax error (`-x ** 2`) stopped the whole app from loading.
- The kiln door opened toward the camera and hid the piece. A glow plane covered the kiln mouth and turned black when the door opened, so the reveal shot was black. This was in the earlier procedural kiln and was fixed before it moved to the kiln room.
- The clay reached its maximum height after two pulls. It now rises at about half the finger's travel, and stops once your finger passes the rim.
- Escape did not close the photo sheet when focus was on its checkbox (found at 1440×900).
- The first shelf placement floated about 20 photo pixels above the board in the portrait photo. The cause was that the photo camera's optical axis runs through the wheel, not the centre of the image; shelf rays now use the same offset as the crop.
- The depth-of-field shader made the wheel view about 7× slower than the arrival in software rendering. Replaced by a pre-blurred copy: 1.7 → about 7 fps (arrival is about 11 fps) at 1440×900.

### Remaining limitations, honestly

- **Photo resolution.** The supplied photographs are 1672×941 and 941×1672, so the studio softens when you lean in. The depth-of-field softening is designed to make that read as focus, but on a large, high-density screen it is still a limit of the image. Higher-resolution masters of the same photo would fix it with no code change.
- **The view can't orbit in the studio.** It is a photograph, so you can't walk around the wheel. You turn the piece instead.
- **The kiln is a different space.** The photos contain no kiln, so the firing happens in a small 3D kiln room reached through a short fade. It is a deliberate scene change, not a continuous camera move.
- **Fixed light.** The photo is golden-hour light, and the pot's lighting is matched to it. Light does not follow the real time of day.
- **Shadow edge.** The pot's shadow is received only on the bat's top surface. A very wide pot's shadow stops at the bat edge and does not fall onto the splash pan.
- **Shelf limits.**
  - The shelf holds the newest seven kept pieces, and only where there is genuinely free board. With large pieces that can be fewer. The rest are in the shelf sheet.
  - The shelf's dimmer light is a fixed tint, set by eye against the photographed pots on the same boards. It is not measured.
  - On a shelf, the shadow is soft contact shading. The window light falls toward the camera, so a true cast shadow would land on the board's top, which is almost edge-on in the photo.
  - Pieces are shown about 30% smaller than at the wheel, because the shelf really is further away. Close inspection is limited by the photo's resolution.
  - Turning a piece over lifts it in the air with no visible hands.
- **Real devices.** Untested on physical phones. Touch was tested with emulated touch events only.
- **Audio.** It is synthesised, so it doesn't play until the first tap (browser policy). I couldn't listen to it in this environment. It was checked only for errors.
- **Accessibility.**
  - All controls are real buttons with labels, there are keyboard shortcuts (Space for the wheel, Ctrl/Cmd+Z for undo, Escape to close), and reduced motion is respected.
  - Shaping the clay itself requires a pointer. There is no non-pointer way to sculpt.

---

## 6. Simulated first-time-user walkthroughs

**These are simulated.** I walked the journey as each persona would, using the screenshots and the scripted run. They are not real users and not usability-test data. They are a structured way to look for problems, and should be replaced by observing five or six real people.

**"Instagram scroller", 24, phone, one hand, sound off.**

- Sees the studio photo with the clay already on the wheel and a single button.
- Taps "Sit at the wheel". The lens leans in and a ghost finger shows where to touch.
- The first drag upward visibly raises the clay, which should be the hook.
- Risk: they may never discover the rib or needle. That is acceptable, since the core loop works with Hands alone.
- Likely to tap through glaze quickly. The chalky-to-glossy change after the kiln is the moment that makes the piece feel like theirs.
- Photograph with the label is two taps away.

**"Real potter", 45, tablet.**

- Will judge the throwing. The direct mapping of in, out and up behaves like hands, and pressing at the rim compresses it.
- Will notice there is no centring or opening step. It's a deliberate simplification.
- Will check the glaze breaking on ridges, raw glaze being chalky, shrinkage and the wiped foot. All are present.
- Likely complaint: the wheel can't vary its speed.

**"Tired evening user", 38, laptop, wants calm.**

- The soft sound, no timers and no score fit.
- The firing countdown is skippable, and "Time passes quickly here" sets the expectation.
- Risk: the "Let it dry" button may read as an instruction to wait. It moves on at once.
- On return, the button reads "Return to your piece", which fits the "worth revisiting" goal without any notification.
