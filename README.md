<div align="center">
  <img src="public/logo.svg" width="70" alt="DreamHouse logo">
  <h1>DreamHouse</h1>
  <p><strong>Imagine it. Build it. Live in it.</strong></p>

  [Quick start](#quick-start) · [House gallery](#house-gallery) · [Deployment](LAUNCH.md) · [Roadmap](ROADMAP.md)
</div>

Draw a floor plan in meters, furnish each room, then walk through the same design in your browser. DreamHouse runs locally with React, TypeScript, SVG and Three.js. Your projects stay in browser storage unless you export or share them.

**Live demo pending GitHub Pages activation.** The intended URL is https://chaimaaaouloul.github.io/DreamHouse/. [Deployment status](LAUNCH.md)

![Scandinavian home in the DreamHouse 3D editor](docs/studio.webp)

## Make your first room

1. Choose **New → Empty project**. Drag with **Room** to lay out the first rectangle. Use **Outline** to click the corners of an irregular room and drag the corner handles to adjust it. Open **Room corners** in Properties to enter corner coordinates for any room. Use **Wall** for partitions.
   For keyboard placement, choose **Build → Add room** or **Build → Add wall**. Set dimensions and position under **Properties**.
2. Open **Build** in the catalog. Add a door or window and drag it along a wall. Change width, height and finishes in **Properties**. Use **Door swing** to choose the hinge end and the side the door opens toward.
3. Choose furniture, move it with the pointer, and drag the circular handles to resize or rotate. Furniture includes an upholstered armchair and an oval coffee table. The Kitchen catalog includes an island with a seating overhang, a bar stool, a dishwasher and a four-burner oven. The Bath catalog includes a glass shower enclosure, a framed mirror, a recessed tub and a toilet. Under Outdoors, add a slatted pergola for shade or a raised planter. The footer shows project totals. Open Properties with nothing selected to see usable area and estimated furnishing cost for the current floor. Select a room to see its usable area. Use Find objects to search the current floor by item name or type. Choose **Frame selection** to center the plan or Orbit camera on the selected object.
4. Switch to **3D**. Orbit with a drag, zoom with the wheel or pinch, and turn off **Cutaway** to see the roof. Use **Show only active floor** to inspect one level at a time. In Properties, use **Roof style** to switch between flat, gable and hip roofs while keeping your dimensions and finish. Choose **Walk** to explore at eye level.
5. Mark a **Before** frame with the camera button. Edit the room, then use **Export & Share** for a side-by-side PNG.

![2D floor plan with editable room areas and furniture](docs/plan.webp)

## House gallery

| Modern villa | Moroccan riad |
| --- | --- |
| ![Two-room villa, terrace and outdoor pool](docs/modern.webp) | ![Riad with a central pool and two salons](docs/riad.webp) |
| **Japanese house** | **Cozy cabin at sunset** |
| ![Japanese house with tatami and terrace](docs/japanese.webp) | ![Sunset inside a timber cabin](docs/cabin.webp) |

New designs also include a luxury mansion, small apartment, tiny house, Scandinavian home, student apartment, Mediterranean villa and futuristic house. Try a design challenge in the tiny house, mansion or dream bedroom.

<p align="center"><img src="docs/orbit.gif" alt="Orbiting the Scandinavian home in cutaway mode" width="440"></p>

## Controls

| Action | Control |
| --- | --- |
| Select or move | Click or drag an object in 2D |
| Pan or zoom | Drag empty space, scroll to zoom around the pointer, or use the zoom toolbar |
| Measure | Drag with Measure active |
| Lock on canvas | Select an object and toggle the padlock in Properties. This prevents dragging, handle edits and keyboard move, rotate or delete actions. You can still edit it in Properties. |
| Nudge | Arrow keys in plan view. Shift + arrows moves 1 cm. Doors and windows slide along their host. |
| Snap endpoints | With the grid on, draw rooms, outlines, walls or measurements near a room corner or wall end. A green ring marks the exact endpoint. Hold Alt to use the grid alone. |
| Align | With snapping enabled, drag near a matching center or edge. Hold Alt to suppress alignment guides. |
| Rotate 90° | R |
| Duplicate | Ctrl or Cmd + D. Room and wall copies include their attached doors and windows. |
| Delete | Delete or Backspace |
| Undo or redo | Ctrl or Cmd + Z, then Shift + Z with the same modifier to redo |
| Cancel a plan or Orbit object drag, or clear selection when idle | Escape |
| 3D camera | Shift + arrows turns the Orbit or Walk camera in 5° steps. Use + and − to zoom in Orbit. |
| Walk | WASD, arrow keys or on-screen controls. Drag to look around. Turn on **Avoid walls** to walk through doors and stop at walls and windows. |

The plan supports rectangular and polygonal rooms, angled wall segments, and multiple floors. Ceiling heights control the distance between levels. The floor selector switches levels. On upper floors, **Show floor below** traces the rooms, walls and stairs beneath you. Snap to lower wall ends and room corners while drawing. The dashed lines stay out of exports. Use **Move to floor** in Properties to transfer a selected object. Rooms and walls take their attached doors and windows with them. Furniture moves individually. With the selection cleared, use Properties to copy, reorder or remove floors. Drag catalog cards onto the plan or 3D floor to place items directly. In Orbit mode, select furniture and drag it to move it. Press Escape during a drag to cancel, or drag the background to orbit. Use the mobile footer buttons for the catalog and inspector. Pinch and pan with two fingers on the 2D plan. Toggle **Wall lengths** beside the zoom controls to label each wall segment in meters. The labels appear in SVG and 2D PNG exports.

Clear the selection and open **Properties → 3D surroundings** to choose a terrain and change the sun direction. These settings travel with backups and shared designs. Select a lamp or outdoor lantern to adjust **Brightness** between 0% (off) and 200%. Use **Light tone** to match the shade color or choose Warm, Neutral or Cool illumination. To keep rendering responsive, the first eight active lights illuminate nearby surfaces. Additional shades still glow.

Stairs automatically cut a dashed opening when their top reaches the next floor and their footprint fits inside one room or a group of adjacent rooms. A stair crossing a shared wall opens a gap in that wall. Each affected room must retain some floor area. Move, rotate or resize the stairs on the lower floor to adjust the opening. Room and project areas exclude stair openings. Overlapping openings are counted only for the first valid staircase.

## Saving and sharing

- **Projects** opens the IndexedDB library. Search project names or sort by name or most recent edit. Duplicate designs before experimenting. If IndexedDB becomes unavailable, the library shows recovery copies from local storage. If both storage methods fail, use **Retry save** or **Back up** before leaving the tab. Browser data can be cleared, so save JSON backups for long-term storage.
- **Import project** restores JSON up to 12 MB as a new project. Backups retain custom labels.
- **Projects → Library backup and restore** saves every project in one JSON file up to 60 MB, including names and prices. Restoring adds independent copies after validating all designs. The current project stays open.
- **Cost estimates** use illustrative USD prices. Edit the price of a furnishing in Properties, then choose **Export & Share → Download cost estimate CSV** for quantities and subtotals by floor. Backups retain your prices.
- **Design links** encode a copy in the URL fragment and replace custom project, floor and object names. Shared copies use catalog prices. If clipboard access is blocked, copy the selected link from the dialog. Anyone with a link can read the geometry and finishes. Changes to a shared copy stay independent.
- **SVG** exports the active floor from 2D. Nonempty floor plans include a metric scale bar in SVG and PNG. **PNG** captures the current design in landscape, square, portrait or 1080 × 1920 Story format. Portrait and Story stack comparisons vertically. SVG and PNG exports hide custom names by default, including room labels in both comparison frames and the project name in the filename. Choose **Names in SVG and PNG** to include them.
- **Walkthroughs** record the 3D canvas without audio. Video and 3D image exports hide selection outlines. Use the video control, orbit or walk, then stop to download a WebM or MP4 file when your browser supports capture.
- **Camera views** store named orbit or walk positions per floor. Saved views return with the project after a reload. Use the arrows in **Camera views** to reorder saved positions. In Walk mode, save at least two views on the same floor and choose **Play walkthrough** to follow them in order. Playback skips Orbit views. Press Escape or move the camera to stop. Start recording before playback to export the tour.

## Quick start

Use Node.js 24 and npm.

```sh
git clone https://github.com/ChaimaaAouloul/DreamHouse.git
cd DreamHouse
npm ci
npm run dev
```

Open the local URL printed by Vite. A browser with WebGL 2 supports both views. Run the production checks with the following commands.

```sh
npm run build
npx playwright install chromium firefox webkit
npm test
```

On a clean Linux runner, install browser dependencies with `npx playwright install --with-deps chromium firefox webkit`. Playwright starts the production preview automatically. The static output lives in `dist/`.

## Scope and roadmap

DreamHouse supports conceptual design. Room area sums room footprints, including any overlap. Furniture costs are illustrative USD estimates. Use a qualified professional for architectural, structural, code and construction decisions.

[Roadmap](ROADMAP.md) · [Progress](PROGRESS.md)

## License

[MIT](LICENSE). Furniture geometry, procedural textures and the house logo are original to this project. Third-party packages retain their own licenses.
