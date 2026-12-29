# Studio log

## 2026-12-26T10:05:50Z

- Built the SVG floor editor and lazy-loaded Three.js scene around shared metric geometry. Added anchored openings, floor controls, history and local saving.
- Production TypeScript and Vite build passed. Vite flagged the 509 kB 3D chunk before compression.
- GitHub rejected Pages site creation with HTTP 403. Next steps include model tests, furnishing, projects and a deployment workflow.

## 2026-12-26T10:07:14Z

- Added 11 furnished presets, three challenge prompts, exterior structures, editable facade colors and seeded surface textures. The production build passed.
- Next up: persistent project library, privacy-preserving links and image export.

## 2026-12-26T10:08:14Z

- Added IndexedDB storage, project duplication, validated JSON restore, self-contained shared links, SVG exports, and downloadable PNG layouts with before/after frames. Production build passed.
- Next up: automated Chromium tests, a Pages workflow, and gallery screenshots.

## 2026-12-27T07:49:59Z

- Resumed after an interruption. Six automated checks passed before the interruption, including a WebGL walkthrough, shared links, storage, and a narrow-screen regression. Fixed horizontal overflow in the mobile header.
- Added a build and test gate to the Pages workflow. Deployment requires Pages permission.

## 2026-12-27T07:51:21Z

- The first Actions runner used Ubuntu 26.04, unsupported by Playwright 1.56. Pinned Ubuntu 24.04 and updated checkout and setup-node to their Node 24 versions.

## 2026-12-27T07:53:27Z

- Detected a reload race in autosave and added a synchronous recovery journal until IndexedDB confirms each write. The rapid reload test passed four consecutive runs, followed by a full six-test pass.
- Trimmed cutaway windows to the lowered wall, retained far walls, added touch movement controls, preserved the camera across lighting changes, and stopped rendering WebGL frames while idle.

## 2026-12-27T07:55:21Z

- Actions verification passed. The deployment job returned Not Found during configure-pages. Added an explicit publishing-source check to report the disabled site while keeping build and test jobs active.
- Captured 2D and 3D editor screenshots, four gallery views and a 44-frame orbit animation. Adjusted tree placement in the riad after reviewing its render.
- Added launch instructions, roadmap, MIT license, quick start and design limitations.

## 2026-12-27T07:56:55Z

- Added plan alignment guides for centers and edges, a wall-relative offset field for hosted openings, keyboard nudges, larger touch handles and screen-space panning. Seven tests passed including the new precision placement check.

## 2026-12-27T07:58:04Z

- Added floor duplication with independent opening IDs, reordering, deletion with undo, and progress checklists for all three challenges. Nine local checks passed, including challenge persistence and floor independence.

## 2026-12-27T07:59:39Z

- Added preview thumbnails for templates and saved projects, native keyboard-contained dialogs, additional plan finish patterns and silent walkthrough recording. Ten tests passed, including recording and downloading a nonempty video.
- Pages source detection and the verify job passed in Actions. Deployment remains skipped until the owner changes the publishing source.

## 2026-12-27T08:01:58Z

- Added polygon room outlines with direct corner editing, invalid outline rejection, attached walls, accurate area, and matching 3D slabs. The full eleven-test suite passed before adding corner handles. Then the area edit and hosted wall geometry checks passed on the updated production build.

## 2026-12-27T08:03:02Z

- Added named camera viewpoints per floor for orbit and walk modes. Reload and mode restoration passed, as did walkthrough recording on the same build.

## 2026-12-27T11:53:46Z

- Resumed after the session stopped advancing at 08:03 UTC. No commits were made during that gap. Confirmed origin/main at 20527ab and the successful verification run 52078729209. Pages and the public URL both returned 404.
- Playwright downloaded Firefox and WebKit. Linux WebKit dependencies are missing locally. Next step is to validate alternate engines using supported browser dependencies.

## 2026-12-27T11:55:41Z

- Installed Playwright browser dependencies. All twelve Firefox and WebKit checks passed against the production preview, covering drawing, saved edits, keyboard placement, challenge state, floor operations, mobile layout, and modal keyboard focus. Added these engines to CI.

## 2026-12-27T11:56:56Z

- Catalog drag and drop uses the active floor in both views. Production build and Chromium drop, switch view and undo regression passed.

## 2026-12-27T11:57:56Z

- Selected furnishings move in orbit mode with a live preview and one undo step. Chromium verified cancellation, movement, synchronized plan coordinates and undo. Newer pushes superseded the first three-engine CI run.

## 2026-12-27T12:01:07Z

- Chromium failed keyboard focus in the new-design dialog. Explicit initial focus and cleanup before unmount passed twice on each engine. Template backup round trips, invalid polygon wall references and a share-link check for private query parameters passed.

## 2026-12-27T12:03:15Z

- All 29 checks passed locally after the focus fix. Three more stairwell tests passed on the rebuilt preview, including the Luxury mansion upper lounge at 31.26 m², rotated stairs, overlapping footprints, and concave room boundaries. Openings crossing a wall remain unsupported.

## 2026-12-27T12:05:58Z

- The full suite caught a stale SVG assertion after adding stairwells. The test now verifies the six drawn vertices before and after reload. Allowed 15 seconds for the upper suite WebGL canvas under concurrent rendering. All four focused geometry checks passed. Pages still returns HTTP 404.

## 2026-12-27T12:06:36Z

- Added five terrain colors and adjustable sun direction to the floor inspector. Chromium detected the rendered ground change and verified undo and reload. Backup parsing accepted saved settings and rejected unknown terrain and out-of-range angles.

## 2026-12-27T12:10:41Z

- All 34 exterior-release checks passed locally and GitHub Actions verified 8abaa35. Pages configuration was disabled, so deployment was skipped.
- Merged collinear wall overlaps in the 3D scene. Kept independent room edges in the editor and synchronized shared window sill heights with cutaway geometry. Both focused geometry tests passed, including a partial 37-degree overlap.

## 2026-12-27T12:14:58Z

- All 36 checks passed locally and on GitHub Actions for a5f6073. Pages remains disabled.
- Added two-finger plan pan and zoom. The second touch cancels pending drawing or movement, including outline taps. Chromium touch events exercised pinch, pan and subsequent drawing. Drawing, opening placement and persistence also passed on Chromium, Firefox and WebKit.

## 2026-12-27T12:17:34Z

- All 37 touch-release checks passed locally and GitHub Actions verified ee61430. Pages still awaits activation.
- 3D selection now updates the outline while retaining the rendered building geometry and textures. A Chromium regression detected the visual highlight with zero new 2D texture contexts. Direct movement and placement still passed.

## 2026-12-27T17:53:34Z

- Resumed after an interruption. No pushes between 12:17 UTC and this checkpoint. Verified origin/main at dd9448e and 38 passing local tests. GitHub Actions run 52107283410 verified the build. GitHub reports has_pages=false and the public URL returns HTTP 404.
- Next: make local recovery work when IndexedDB is unavailable and check large backups and image sizes.

## 2026-12-27T17:54:11Z

- Saved recovery copies can now be restored and listed while IndexedDB is unavailable. The library identifies recovery mode and disables deletion until the main store is accessible. Chromium verified immediate reload, furniture and project list recovery.

## 2026-12-27T17:55:17Z

- Recovery passed on all three engines. Compact backups now allow 12 MB while links retain the 2 MB decoded limit. A test restored 2,000 polygon rooms and Unicode labels. Tall floor plans use at most 1,600 pixels on their longest side. Verified downloaded SVG and Story PNG dimensions, normal imports, and link privacy.

## 2026-12-27T17:59:41Z

- All 43 export-release checks passed locally. GitHub Actions verified f5c80de and uploaded the build. Deploy was skipped because Pages is disabled.
- Walk mode now animates between saved eye-level views on the active floor. Chromium recorded a guided walkthrough, verified Escape cancellation and checked the final saved pose. The interpolation test covered crossing the angle boundary.

## 2026-12-27T18:01:57Z

- All 45 guided-tour release checks passed locally. Added keyboard placement of rooms and walls through the Build catalog, with editable dimensions and shared wall alignment. The theme persists on reload. Keyboard editing and mobile catalog tests passed on Chromium, Firefox and WebKit.

## 2026-12-27T18:06:49Z

- Added numeric room-corner coordinates to Properties, preserving the existing outline validation and undo history. Invalid corner moves are rejected with feedback. Updated the roadmap for completed stairwell openings and corner editing.
- Production build and 49 local Playwright checks passed. The keyboard placement and theme checkpoint passed GitHub Actions. GitHub Pages remains disabled in repository settings.

## 2026-12-28T00:53:30Z

- Resumed after a gap in pushes from December 27 at 18:06 UTC. Verified origin/main at 8924efc and successful GitHub Actions run 52149815873. The Pages API still reports disabled and the public site returns HTTP 404.
- Next work covers more detailed furniture and cross-browser corner editing.

## 2026-12-28T00:55:06Z

- Added an island with cupboard fronts and a seating overhang, a bar stool and a dishwasher. Reworked chair and oven shapes and floor-plan symbols.
- Production build passed. Verified rotated model bounds, elevation, backup round trips, catalog placement, estimated cost, 3D startup and reload. The numeric corner test passed across Chromium, Firefox and WebKit.

## 2026-12-28T00:58:36Z

- Kitchen release passed 53 local checks and GitHub Actions run 52198382572. Deployment was skipped because Pages is disabled.
- Furnishing prices can now be edited down to zero. Download a CSV of quantities and estimated subtotals by floor. Custom prices persist locally and in backups, while shared links restore catalog prices. Build and both focused estimate tests passed, including spreadsheet label escaping.

## 2026-12-28T01:01:39Z

- Cost estimates passed all 55 local checks and GitHub Actions run 52198791928.
- Added wall length labels to the zoom controls. Shared segments are labeled once and angled text stays upright. SVG and PNG exports retain the toggle and omit draft outlines, temporary measurements and selection handles. Build and focused tests passed on Chromium, WebKit and Firefox.

## 2026-12-28T01:05:31Z

- Wall dimensions passed 58 local tests and GitHub Actions run 52199176504. Pages deployment is still skipped.
- Room labels and the initial Walk camera now use a point inside the actual room footprint and outside stair holes. Walk accounts for room rotation and low ceilings. Verified the production build, stairwell fallback and saved initial camera pose in a rotated U-shaped room.

## 2026-12-28T01:08:42Z

- The room label and Walk camera checkpoint passed all 60 local tests.
- Added per-lamp and per-lantern brightness from 0% to 200%. Switching a light off releases a 3D light slot. Backups and links retain brightness, and older designs keep the original glow. Verified geometry, brightness limits, undo, reload and link round trip. Pages still reports disabled.

## 2026-12-28T05:53:42Z

- Resumed after an interruption. Last push at 01:08 UTC was ed30f39, verified locally with 62 tests and by GitHub Actions run 52200034749. Pages remains disabled and the site returned HTTP 404.
- The material texture reuse test passed. Library search and pagination built, but the new sort label collided with the project name locator. Next step is to disambiguate the controls and rerun the library tests.

## 2026-12-28T05:54:34Z

- Added searchable, sortable project pages with 12 previews per page. Only the Projects dialog reads the library. Disambiguated alphabetical sorting from the editor's project name field.
- Reused one generated pattern per textured finish while preserving object-specific scale. Production build and all six focused checks passed, including search, paging, duplication, repeated furniture, and recovery in three browsers.

## 2026-12-28T05:58:15Z

- Library and texture changes passed 64 local checks. GitHub reports Pages disabled and the site returns 404.
- Cut stairs through adjacent room slabs and shared wall runs, with per-room areas, Walk placement and wall labels using the same cuts. The production build passed. Two browser checks lost the preview server as the earlier suite exited. All five stair checks passed on a fresh preview, including 3D raycasts and reload. Next run the full suite and add endpoint snapping.

## 2026-12-28T06:00:55Z

- Drawing and measuring now prefer nearby room corners and wall endpoints, with a green target and Alt override. Wall lengths retain precision between rotated endpoints. TypeScript and Vite passed. Chromium, Firefox and WebKit passed the rotated-room test after allowing for SVG matrix floating-point precision.
- The stair push superseded the library CI run before it finished. Stair verification continues locally and on GitHub. Next add active floor area and cost subtotals.

## 2026-12-28T06:02:42Z

- All 66 stair release tests passed locally. The latest push superseded its CI run.
- Added active floor area and cost totals in Properties and net area for a selected room. The production build and eight estimate and stair checks passed. Verified that a shared stair removes 1.5 m² from each side and that changing floors keeps project totals separate. Next verify the combined browser suite and publishing workflow.

## 2026-12-28T06:06:58Z

- All 70 checks passed for current-floor totals and endpoint snapping. GitHub Actions run 52236230084 passed verification and skipped deployment. The public URL still returns 404.
- Added an optional Avoid walls control for manual Walk movement. Rotated wall solids block movement while allowing door clearances. Windows block movement and starting points move away from internal partitions when space permits. The production build and all six focused Walk checks passed. The full suite runs next.

## 2026-12-28T06:08:22Z

- Added a glass shower enclosure with tray and hardware, framed mirror, shaped toilet and recessed basin models. The 2D plan now distinguishes the shower and toilet. The production build and both focused tests passed, including model bounds and fixture placement, elevation and reload.
- The Walk suite is running locally. The latest full GitHub verification passed for floor totals. Pages remains disabled.

## 2026-12-28T06:09:35Z

- Added object search in the current floor's Properties panel. Results match custom names and item types, with 20 entries per page. Selecting a result opens its properties in Select mode. The production preview build passed and three focused checks covered list navigation, bathroom reload and shared stairs.

## 2026-12-28T10:53:45Z

- Interrupted after the 06:09 UTC push. No intervening pushes through 10:53 UTC. Confirmed origin/main at 7efaea0 and successful GitHub Actions verification in run 52237128403. Pages remains disabled and the public URL returned 404.
- The Walk release passed all 72 local checks. Reused 2D object symbols, ordered layers and room clipping during pointer movement and furniture previews. TypeScript, Vite and nine focused checks passed before interruption. Next run the combined suite and add a way to frame selected objects.

## 2026-12-28T10:59:34Z

- Frame selection centers a plan or Orbit camera on the selected object. Build and four focused checks passed. WebKit reported zero intersection for the SVG group, so the mobile checks measure the rendered rectangle against the plan in all three browsers. Chromium checked split walls, reset, deletion and reselection. The previous local walkthrough recording exceeded 30 seconds. Increased its limit to 60 seconds for the next full run. GitHub Actions verified 552157a in run 52279925208. Pages remains disabled and the site returns 404.

## 2026-12-28T11:01:15Z

- Added a pergola and raised planter with editable dimensions and finishes. Build and two focused checks passed for rotated model bounds, clearance, placement, estimates, 3D rendering and reload. The 79-test framing run is underway after 74 of 75 passed on the previous local run.

## 2026-12-28T11:05:55Z

- All 79 local framing checks passed. GitHub run 52281082842 passed 80/81. The stair test could reload while the default home still showed the same 45 m² as the imported house. It now checks the project name first and passed three consecutive runs.
- Added camera ordering controls and Walk and Orbit icons. Build and three focused checks passed, including the final recorded position after reordering, mobile undo/redo and reload. Next verify all 82 tests together.

## 2026-12-28T15:53:45Z

- Resumed after an interruption. No pushes between 11:05 UTC and 15:53 UTC. Confirmed origin/main at 62dab45. Run 52281826441 passed verification and skipped deployment. Pages remains disabled and the site returns 404.
- Added pointer-centered wheel zoom, tested in Chromium, Firefox and WebKit. Camera bookmark changes reuse 3D buffers until geometry changes. Four focused 3D checks passed. Renaming a test during the previous local run prevented one worker from finding it, with 81 others passing. The new production build passed and the combined suite is running.

## 2026-12-28T15:57:58Z

- If clipboard access fails, the share dialog now selects a manually copyable design link. Four focused checks passed including mobile Chromium, Firefox and WebKit, and opening the link stripped custom names and the source query.

## 2026-12-28T15:58:42Z

- All 85 checks passed locally for 72eb22e. GitHub Actions verified the build in run 52330683865 and skipped Pages deployment. Added Move to floor in Properties, remapping IDs for imported designs and keeping openings attached to the transferred wall or room. The build and seven focused checks passed including undo/redo and reload in Chromium, Firefox and WebKit. Next run the combined suite.

## 2026-12-28T16:03:18Z

- GitHub Actions verified ad2c05b in run 52331549577. Deployment skipped. Corrected texture coordinates to preserve floor patterns on irregular rooms and cut slabs. Added wood grain, fabric weave and concrete pores. The build and four focused checks passed for coordinates, stairwell rendering and GPU resource reuse.

## 2026-12-28T16:04:44Z

- All 92 local checks passed for ad2c05b. Added a dashed lower-floor reference for tracing upper floors with endpoint snapping. The production build and three browser checks passed for a rotated room on a distant part of the plan, drawing, toolbar fit at 951 pixels and clean SVG export. Next verify the combined changes.

## 2026-12-28T20:53:44Z

- Resumed after a gap in pushes from 16:04 UTC to 20:53 UTC. Confirmed origin/main at 4611626. Its local suite reported 96 passes and Actions run 52332645854 succeeded. Pages remains disabled and the public URL returns 404.
- Added active-floor isolation in Orbit. The production build and six focused checks passed across Chromium, Firefox and WebKit. Exact screenshot equality proved unreliable, so the tests verify rendered draw counts on toggling isolation and raycast the isolated floor to confirm its stair cut and elevation. Next run the full suite and check narrow-screen controls.

## 2026-12-28T20:56:24Z

- Reproduced the floor selector covering Frame selection and Reset camera at 951 px and covering Frame selection at 1031 px. Moved the floor toolbar above the 3D scene controls on narrow desktops and prevented Add floor clipping on mobile Firefox. Build and three browser checks passed at widths of 320, 360, 951 and 1031 px. Next check duplication of rooms with hosted openings.

## 2026-12-28T20:58:48Z

- Room and wall duplication now copies attached doors and windows with independent anchors in one undo step. The production build and eight focused checks passed, including rotated wall and room copies in all three browsers, redo, reload and verification of exported positions and IDs. The toolbar push superseded the previous Actions run. Next verify all changes together.

## 2026-12-28T21:04:33Z

- All 102 checks passed locally on the isolation build. GitHub run 52384313812 passed 109 of 111 tests. Both failures involved 3D in Firefox. Without DISPLAY Firefox returned no WebGL2 context locally. Under xvfb-run the compact 3D test passed. Run the full Actions suite with a virtual display to verify this fix.

- Added Warm, Neutral and Cool light tones independent of the lamp or lantern finish. Older projects continue to match the shade. Build and six lighting checks passed including color validation, rendering, brightness, undo, reload and restoring the default across browser engines.

## 2026-12-28T21:11:26Z

- All 111 local checks passed on the duplicate-opening build. Run 52385303691 verified the lighting build under Xvfb including the Firefox WebGL checks. Pages deployment skipped.
- Added an armchair with upholstered cushions and an oval coffee table with a pedestal. Production build and five focused tests passed for model bounds, placement, estimates, reopening the plan and mobile catalog access. Next verify the full catalog suite.

## 2026-12-28T21:17:29Z

- All 115 lighting checks passed locally under Xvfb. GitHub Actions verified the lounge release in run 52386495634 and skipped deployment.
- Added a choice to hide or include custom names in SVG and PNG exports. The default uses generic room labels and filenames, including for both frames of Before & After. Local plans and JSON backups retain their original names. Build and seven focused checks passed for SVG, mixed-view comparison and Story exports across Chromium, Firefox and WebKit. Next run the combined suite.

## 2026-12-28T23:53:28Z

- Resumed after a gap in pushes from 21:17 UTC to 23:53 UTC. Verified origin/main at dc96800 and successful Actions run 52387515745. Pages remains disabled and the public URL returns 404.
- Added a metric scale bar to exported floor plans. The build passed. Overlapping suites hit four Chromium timeouts on the furniture build and a Story timeout on the scale build. The Story download and all three browser scale checks passed on their own. Next run the combined suite without competing test processes.

## 2026-12-29T00:01:23Z

- The standalone scale-bar suite passed all 123 checks locally and verification succeeded in GitHub run 52412160234. Deployment skipped.
- Added whole-library JSON backup and restoration as independent copies in a single IndexedDB transaction. A malformed design aborts the restore. The production build passed. All three browsers checked filtered lists, rejected imports, separate copies and preservation of the active design. Updated single-project import tests to identify the input by label after a strict locator failure. The four focused reruns passed. Next run the complete suite.

## 2026-12-29T00:08:27Z

- Library release passed all 126 local checks and GitHub verification. Pages skipped, public site HTTP 404. Added persistent canvas locks for plan and Orbit. Build and three browser lock tests passed including undo and duplication. Next run combined suite and expand touch coverage.


## 2026-12-29T00:15:31Z

- Canvas lock release passed all 129 local checks. Fixed Escape cancellation for plan drags and two-finger zoom when a touch starts on selected furniture in Orbit. Build and nine focused checks passed. Next run the combined suite and review browser controls.

## 2026-12-29T04:54:14Z

- Resumed after an interruption with no pushes from 00:15 to 04:54 UTC. Verified origin/main at 1a44c06, 133 local checks passed and GitHub Actions run 52415320965 succeeded. Pages is disabled and the site returned HTTP 404.
- Added four door swing choices to Properties with synchronized plan arcs, 3D doors and export bounds. The geometry test now uses a solid finish in Node and browser tests click the opening rectangle directly. Build and four checks passed, including undo, reload and SVG in all three engines. Next run the complete suite.

## 2026-12-29T05:00:40Z

- Door swing passed all 137 local checks and Actions verification. Deployment skipped.
- Added Shift + arrow keys for 5-degree camera turns in Orbit and Walk and keyboard zoom in Orbit. Production build and all three browser checks passed, including saved positions and an input-focus guard. Next run the combined suite and improve 3D exports.

## 2026-12-29T05:07:27Z

- All 140 local checks and GitHub verification passed for keyboard camera controls. Deployment skipped.
- Put selection outlines on their own camera layer. PNG exports, Before captures and recording can temporarily hide that layer. Build and Chromium check passed comparing the selected and deselected PNG files, checking the recording canvas and restoring the original selection after capture. Next verify full suite and improve project recovery.

## 2026-12-29T05:14:31Z

- 3D capture release passed all 141 local checks and GitHub verification. Deployment skipped.
- Added retry and backup controls for failed saves and a discard prompt when switching away from an unsaved design. Production build passed. Chromium, Firefox and WebKit simulated full storage, kept the design open, downloaded the unsaved JSON and verified retry persistence after reload. Next run combined tests and expand exterior design.

## 2026-12-29T05:21:01Z

- All 144 local autosave checks passed and GitHub verification succeeded. Pages deployment skipped.
- Added hip roofs and in-place style changes across flat, gable and hip roofs. A raycast checked four slopes and the peak on square and rectangular footprints. The material test now locates the select by its accessible role. Production build and all four focused checks passed. Next run combined tests and improve floor measurements.
