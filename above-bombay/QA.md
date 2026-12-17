# Above Bombay · Motion review

## What changed

The old rail advanced by a similar amount through sections of very different lengths. On the second leg it started moving immediately, briefly narrowed the lens and then widened it again. Manual tower inspection was blended out in the first part of that path. The renderer also replaced its shadow projection partway through the shot. Each effect could make a different part of the approach feel abrupt.

The revised camera eases into motion, holds its direction through the door and arrives at the first-person position with a matching lens. Orbit and zoom determine the starting pose and the duration. The second shadow projection is built up front. The door animation follows the camera in both directions.

## Camera measurements

These are numerical samples of both controllers at 60 updates per second. The test also ran at 120 updates per second. The results describe camera movement independently of GPU speed.

| Tower to residence | Previous | Revised |
|---|---:|---:|
| Default programmed time | 12.82 s | 10.20 s |
| First update, distance per second | 55.98 m/s | 0.008 m/s |
| Maximum pitch rate | 5.47°/s | 2.00°/s |
| Maximum lens change | 3.91°/s | 3.14°/s |
| Updates moving the lens in the opposite direction | 210 | 0 |
| Peak yaw rate with orbit 2 radians and distance multiplier 1.48 | 47.15°/s | 12.11°/s |

The default peak translation speed increased from 60.86 to 74.22 m/s out in the open. The speed drops near the railing. The longer orbit test uses 16.33 seconds to align the lens gradually. Full values including acceleration are in evidence/camera.json. Peak acceleration there measures the change of scalar speed, including departure from rest.

## Interaction tests

Chromium ran the bundled page with synthetic pointer, wheel, keyboard-equivalent commands and controlled animation timestamps. The fast controller runs suppressed GPU drawing between checks. Separate render and recording runs used WebGL. These tests used browser viewports on one computer. Physical phones and high-refresh displays were unavailable.

- The 24 layout checks covered portrait and landscape, including 360 × 800, 375 × 812, 390 × 844, 393 × 852, 430 × 932 and 768 × 1024. They checked the opening text state, overflow, tower control and interior dock. The rotation test changed viewport during approach and during a walk.
- Small and repeated wheel events, reversal, movement before pointer release, drag, pinch, an interrupted approach, a 12-second synthetic visibility gap, entry and return, dollhouse selection, a panel opening mid-walk and reduced motion were exercised. The visibility event cleared the first elapsed interval on return.
- All 24 room and terrace targets reached their coordinates from the entry. Three routes had initially stopped near furniture. Shorter collision sampling intervals and extra clearance corrected them. The recorded maximum step was 0.068 m at 50 ms including rounding. Redirecting mid-walk preserved position. Both phone and desktop tests picked a floor point, opened and closed a drawer, walked through a doorway and rejected a destination beyond the railing.
- The numerical clearance checks cover 315,045 sampled poses across three aspect ratios, five orbit angles and three zoom settings. A separate forward and reverse sweep checked 40,004 default poses. These are tests of the central railing and doorway geometry. Other city objects and every possible input combination have not been exhaustively collision tested.

## Recordings and limitations

The WebM is the live WebGL canvas recorded with MediaRecorder during the refinement pass. A 512 × 288 software-rendered surface completed 204 controller updates in 93.3 seconds. Encoding captured 107 video frames. Test workloads overlapped part of the capture. This shows the limits of software rendering. The controller caps elapsed time per step, so slow devices can take longer to finish the move.

The MP4s sample the same camera path at 24 steps per second, then encode the canvas frames at 24 fps. The portrait version continues walking into the lounge. These silent previews omit browser controls. They show intended timing and cannot establish delivered frame rate. The earlier build is preserved in backup. Its prior video was frame sampled. No matched live recording of the earlier build was obtained.

The environment did not provide a physical GPU profile, shader timing, reliable texture residency in bytes or a breakdown of garbage collection. The application has no guaranteed 60 fps desktop or 30 fps mobile result. Cached shadows add startup work and memory. Shadows on small moving objects can remain static until the next lighting refresh. Some long walks take more than 15 seconds. Model selection and reduced motion offer faster alternatives.

## Rendering comparison

The same Chromium software WebGL renderer drew 19 checkpoints at 800 × 450 after a warm-up frame. Each timed sample includes submission and a synchronous pixel read to wait for the renderer. The two paths differ in framing at intermediate positions. These are per-checkpoint costs, so interpreting them as display frame rates would be misleading.

| Measurement | Previous | Revised |
|---|---:|---:|
| Mean render and readback, ms | 575.3 | 554.5 |
| Median render and readback, ms | 568.1 | 438.5 |
| 95th and 99th percentiles, ms | 837.5 | 1,328.6 |
| Median submission, ms | 5.3 | 5.6 |
| Peak draw calls | 518 | 343 |
| Peak triangles | 1,100,116 | 588,270 |
| Triangles at arrival | 568,110 | 337,562 |

With 19 checkpoints, nearest-rank p95 and p99 both identify the slowest sample. Every readback exceeded 50 ms on this renderer. The previous shadow refresh at progress 4.5 submitted 518 calls and 1,100,116 triangles. Caching reduced that point to 336 and 588,016. The first revised run averaged 530.8 ms, with a 460.6 ms median and a 948.1 ms maximum. The final rerun is in the table. Variability and expensive close-ups remain. The raw samples are included in evidence.
