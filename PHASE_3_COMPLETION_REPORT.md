# Completion Report — Phase 3: Animation

| Field | Detail |
|---|---|
| Phase | 3 — Animation |
| Status | **Code complete.** Needs one run on the real phone before final sign-off (see Known Limitations). |

## Implemented features (all Phase 3 items from the master prompt)
- Keyframe animation, timeline, Dope Sheet, Graph Editor (position / rotation / scale channels)
- Animation of position, rotation, scale, camera, light power and colour, material colour, opacity, roughness
- Interpolation: smooth, linear, ease in, ease out, step, and custom Bezier curve per key
- **Animation layers (new):** up to 8 layers stacked on the Base keys. Override layers blend toward their pose by weight; Additive layers add movement on top (weight 0–2). Each layer has a name, weight, mute, rename, delete. The Dope Sheet shows one row per layer per object.
- **Timeline markers (new):** add, rename, delete, list, previous / next marker, "Range ← markers" to set the playback range between two markers. Markers show on the timeline and the Dope Sheet and in the time label.
- Procedural motion (sway, spin, pulse), playback speed, reverse, ping-pong, loop, FPS, frame range, copy / paste / move / shift keys
- Scene sequencing ("Play all scenes")
- Save / load: layers, markers and layer keys are stored in the project, versions, backups and undo

## Files
- Created: `anim.js` (pure animation maths, no THREE or DOM), `tests/` (4 files), this report
- Modified: `app.js`, `index.html`, `style.css`, `foundation.js` (project validation for markers and layers), `sw.js` (cache v28, adds anim.js)

## Integration
anim.js is loaded before app.js. app.js uses it for sampling, layer composition and keying. foundation.js validates the new project fields. Projects saved before this update open normally (no markers, no layers).

## Bug fixed on the way
Two buttons shared `id="loop"` (Loop cut in the mesh bar and the playback Loop toggle), so the playback Loop button did not work. The playback button is now `id="ploop"`.

## Tests
- `node tests/anim.test.js`: 84 passed, 0 failed (curves, colour and light channels, override and additive layers, stacking order, keying on a layer reproduces the pose the user set, markers)
- `node tests/ui.test.js`: 29 passed, 0 failed (headless Chromium with a stand-in for three.js: markers, layers, dope sheet, mute, weight, delete, undo, reload persistence, Loop button)
- `node tests/regression.test.js`: all buttons pressed in the old and new app; the same four errors appear in both (caused by the stand-in, not by this update); no new errors
- Syntax check of every JS file: passed

## Known limitations
- The tests used a stand-in for three.js because the build machine cannot download it. Drawing, touch gizmo and real GPU behaviour were **not** tested. Open the app on the Android phone and play the sample animation once.
- Layer weight for Override layers is limited to 0–1.
- Keying on a layer while another layer above it is Override at full weight shows no change on screen (the upper layer covers it).
- Layers apply to objects. The viewport camera path (Camera key) stays on the Base only.
