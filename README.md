# Motion Editor 1.2 and the wrestling animation set

`MotionEditor.html` is a browser-based animation editor for two interacting wrestlers. Both characters share
one timeline and are solved together on every frame, with timed grips and mat pins, body follow, visible errors,
deterministic curves and baked export for Unreal Engine. The solver runs in a Web Worker and the viewport is
drawn with three.js (WebGL 2).

Version 1.1 added frame markers and branch boundaries, whole-clip mirroring, cloning, a clipboard shared by all
tabs and an automation API. Version 1.2 adds the following:

- animation tracks (override and additive layers) and pose operations on frame ranges;
- an undo history with reasons that survives a reload, together with recovery snapshots;
- three-axis FK offsets on every bone and an IK/FK blend per limb;
- Drivers: viewport primitives, assignments and scripts;
- Anim Notifies for Unreal, with a timeline lane for the response windows of the branch clips;
- an FBX round trip that restores the editor data exactly;
- a mat check in the validation, and one-click fixes of the validation report (Push apart, Lift) as tracks;
- foot lock, which finds planted feet (and, on request, knees and hands) and pins them to the mat;
- a floor anchor that moves and turns a wrestler on the mat (an editing aid that is never exported); a pin it releases
  takes its new place only on the frames on which the drag moved the wrestler;
- a chain drawer above the timeline that previews animations of the clip list one after another; its cards are stored
  in the project and every change of them is one undo step;
- a Script panel (key S): the clip as a Motion Script that is edited with completions and parameter hints and applied to
  the timeline as you type, with an exact round trip and kinematic checks (see
  [Motion Script](#motion-script-the-script-panel-key-s)); tracks and driver groups are statements, `stepTo` and the
  movements come back as calls, comments and layout survive a change made elsewhere, and Ctrl+Z in the panel follows
  the editor's history;
- every joint of both wrestlers selectable (spine bones, neck, clavicles, shoulders, elbows, hips, knees, toes) and moved
  with a translate, rotate or combined gizmo that observes IK, FK and contacts, switched by two toggles in the lower-left
  corner of the viewport; the Foot turns about three axes (see [Joints and the transform gizmo](#joints-and-the-transform-gizmo));
- Quick Load of a project file at the rig scale of the character it names (see [Opening the editor](#opening-the-editor)).

This folder also holds everything exported from and for the Unreal project `NCWChampionships`, including the
wrestling animation set made with the editor (see [The branch library](#the-branch-library) and
[The wrestling set](#the-wrestling-set)).

| Path | Contents |
| --- | --- |
| `MotionEditor.html` | The editor's page shell. It loads the scripts in `editor/` (see [File layout](#file-layout)). |
| `editor/` | The editor's scripts: the runtime, the solver extension, the generated core and worker, the extensions and the start-up script. |
| `editor-src/` | `MotionEditor.base.html` (the 1.0 bundle), the build script `build.mjs` and the feature modules (`patches/`). |
| `Characters/` | `SK_Male.fbx` and `SK_Female.fbx`: rigged, skinned meshes exported from Unreal (23 bones, no finger bones). |
| `Animation_Branch.png` | The tree of series and moves of the game. |
| `Branch/` | The animation library: one folder per series of the tree, one folder per move, every clip at 60 fps with Anim Notifies (see [The branch library](#the-branch-library)). `Branch/INDEX.md` lists every entry, `Branch/WALKTHROUGH.md` shows how to add one. |
| `Branch/Game originals/` | The 282 animation sequences that were already in the project: re-exported at 60 fps, with the files as Unreal exported them in `original 30 fps/`. |
| `Branch/manifest.json`, `clips.csv`, `verify.json` | One record per clip (files, frames, boundary, markers, phases, contacts, notifies, start placement), and the sampled clips that `tools/unreal_verify_wrestling.py` compares in Unreal. |
| `Existing/`, `Wrestling/` | Superseded by `Branch/`: the Unreal export of the game's own clips, and the 30 fps export of the first 147 clips. Every animation of both is in `Branch/`; the folders can be deleted. |
| `moves/` | The authored source of every clip: the twelve families of the first set (see [Contents](#contents-68-techniques-6-one-second-clips-5-starting-positions)) and the `br_*` families written for the branch. |
| `tools/` | The command lines (`me.mjs`, `branch.mjs`), the branch tree (`branch_tree.mjs`), the authoring library (`dsl.mjs`, `poses_*.mjs`; the pose language is described in `tools/AUTHORING.md`, the rules of the branch set in `tools/BRANCH_AUTHORING.md`), the Motion Script command line (`mscript.mjs`; the
language in `tools/MSCRIPT.md`, examples in `mscript_examples/`), the rig descriptions (`rigs/`), the browser automation (`cdp.mjs`, `session.mjs`), the Unreal scripts, `notifies_decode.py` and the test suites (`tests/`, with their two sample projects in `tests/fixtures/`). |

`editor-src/ext.js` is the obsolete location of the 1.1 extension code, which now lives in
`editor/ext/ext-1.1.js`; the build no longer reads it, and it can be deleted.

## Opening the editor

Double-click `MotionEditor.html`. The page runs from `file://` and needs no server and no installation. Keep the
`editor/` folder next to it, because the page loads twenty-five script files from there. To get one self-contained
file, run `node editor-src/build.mjs --single`, which also writes `MotionEditor.single.html`.

The editor is developed and tested in Chromium browsers. The headless suites drive Chrome; `tools/cdp.mjs` accepts
Chrome or Edge. Other browsers have not been tested. The editor needs WebGL 2. It solves in a Web Worker (on the
UI thread if the worker fails) and uses IndexedDB, Web Locks and BroadcastChannel when they are available. On the
first start it opens the built-in clip *Arm Drag* (60 fps, 241 frames: frames 0–240, 4 s) on the built-in mannequin.
**New** starts an empty project with the same timing.

To work on the game characters:

1. Choose **Rig > Import for both** and pick `Characters/SK_Male.fbx` or `SK_Female.fbx`. The file is cached in
   the browser. Characters without textures are tinted with the colour of their wrestler.
2. **Open** a project of the library, `Branch/<Series>/<Move>/<Male|Female>/<clip>.motion.json`.

**The clip list.** The Animations panel lists the built-in presets, the clips stored with **Save timeline as clip**,
and the files added with **Import** or from a connected folder. The play button of an entry (Quick Load into the
timeline) loads it. The × button of an entry removes it:

- a saved clip leaves the library of this browser;
- an imported file leaves the list; the file itself is not deleted;
- a file of a connected folder leaves the list until the folder is listed again (the folder still holds the file);
- a built-in preset is hidden in this browser. **Show N hidden presets** under the list brings the hidden presets back.

A reload of the page keeps the list. The imported files are stored in the browser, and the connected folder is listed
again. When the browser asks for access to that folder again, the panel shows **Reconnect “<folder>”**, which asks
once, and **Forget**, which stops offering the folder. The timeline itself comes back from the autosave, and the editor
never deletes or changes a file on disk; it writes into a connected folder only with **Write bundle to “<folder>”**
(into its subfolder `MotionEditorExports`).

**Which wrestler a file goes to.** An FBX, GLB or glTF file holds one wrestler. When its name ends on a wrestler of
the timeline (`S_NEUTRAL_A.fbx`, `S_NEUTRAL_B.fbx`; also `…_Wrestler_B`, `…-b`, in any case), **Import** reads it for
that wrestler, and so do Quick Load (the play button of the row or **+ Quick Load**), **Open Copy** and **Insert** of
a file of a connected folder, whichever wrestler is selected. The chain drawer reads its cards by the same rule. Any
other file is read for the selected wrestler. A Motion Editor JSON (`.motion.json`) holds both wrestlers and replaces
both. Each Quick Load is one undo step.

**The rig scale of a project file.** Quick Load, **Open Copy**, **Insert** and the chain drawer convert the distances of
a clip from the scale of the rig it was made on to the scale of the rig of the timeline (the rig scale is the height of
the character over 170.8 cm: SK_Male 0.991, SK_Female 0.929, the mannequin 1). A clip saved with **Save timeline as
clip** states its scale. A project file (`.motion.json`) states none, but names the model of each wrestler
(`chars[i].model`: `"builtin"` or `{ "asset": "SK_Male.fbx" }`), and each wrestler is read at the scale of that model:

| The model a wrestler of the file names | Read at |
| --- | --- |
| `"builtin"` (or no model) | 1, the mannequin |
| A character loaded for a wrestler of the timeline | The scale of that rig, so a library project of SK_Male quick-loaded onto SK_Male keeps its distances exactly, as **Open** shows it (A at root.pos z -70) |
| A character loaded before in this browser | The scale it had then (kept in localStorage `motion-editor.rigscales.v1`): a project of SK_Female quick-loaded onto SK_Male grows by 0.991 / 0.929 |
| Any other character | 1, as before |

A file that has the field `scale` keeps it. Until 2026-12-04 every project file was read at the scale of the
mannequin, so a library project quick-loaded onto SK_Male stood about 0.6 cm closer to the centre (A at z -69.4). The
project files themselves are unchanged; **Open** never scales.

When a clip of one wrestler goes to the other wrestler (for example an FBX of B renamed without `_B`, read with A
selected), it is turned into the place of the wrestler that receives it, so the two wrestlers never stand inside each
other. The two places of a pair are related by a turn of 180° about the centre of the pair (in the library A stands at
root.pos [0, 0, -70] with yaw 0 and B at [0, 0, 70] with yaw 180): root.pos x and z are negated and root.yaw changes
by 180°, on every key and the rest value, in the base layer and in the wrestler's tracks (an additive track turns its
position offsets only), together with `fk.<bone>.pos` of a bone without a parent and the wrestler's pins. The message
of the import says so. A file without editor data (an Unreal FBX, a GLB) has no placement of its own and keeps the
place the receiving wrestler has on frame 0, as before. An entry imported by an earlier version, which read every file
for the selected wrestler, is turned the same way when it is quick-loaded or inserted (the entry in the list stays as
it is); import the file again to have it on the wrestler of its name.

**Drag and drop.** Files dragged from the file explorer can be dropped anywhere on the editor: the viewport, the
timeline, the panels, the top bar or the status bar. While files are over the window, an outline reads **Drop to Quick
Load**. A drop opens FBX, GLB, glTF and Motion Editor JSON files:

1. The files are imported exactly as **Import** imports them, by the rule of the file name above, and join the clip
   list. They are kept for the next reload, and the last one is selected.
2. The first animation of each file is quick-loaded, one file per wrestler. A pair such as `S_NEUTRAL_A.fbx` with
   `S_NEUTRAL_B.fbx` loads A and B together, and a Motion Editor clip JSON loads every wrestler it holds. A further file
   for a wrestler that the drop has already filled, and the further takes of a file with several animations, are only
   added to the list; a message names them.
3. Everything one drop loads is one undo step. The timeline takes the length of the longest clip. When the two clips of
   a pair have different names that end on their wrestlers (the fitted Unreal files `S_NEUTRAL_A`, `S_NEUTRAL_B`), the
   timeline is named after the pair (`S_NEUTRAL`), so exports are named as the pair again.

A **project file** (`.motion.json` as **Save** writes it, with `"app": "MotionEditor"`) is opened as **Open** opens it:
the whole project with its own frame rate, length, keys, layers and characters, unscaled, as one undo step. It is not
converted to the timeline's frame rate and not scaled to the loaded rig. It joins the clip list as an entry tagged
**project**, kept for the next reload; Quick Load of that entry (its play button, **+ Quick Load** or a double-click)
opens the project again in the same way, while **Open Copy**, **Insert** and the chain drawer use it as a clip. Any other
files of the same drop are only added to the list. (A project file added with **Import** is still listed as a clip.)

Other files are refused with a message, and so is a folder (connect a folder with the folder button of the Animations
panel instead). An FBX or GLB without animation, such as `Characters/SK_Male.fbx`, is not a clip: the message points
to **Rig > Import character…**. A JSON file that is not a Motion Editor project or clip (a `.notifies.json` sidecar)
gives the message of **Import**. A drop made while an earlier drop is still being read is refused with a message. Drags
that carry no files, such as the cards of the chain drawer, are not affected. **Import** still opens the file picker and
only imports.

**The chain drawer.** A clip of the game ends on a position (for example TOP or NEUTRAL) on which the next clip
begins. The chain drawer plays several animations of the clip list one after another in the viewport, so a chain can
be watched without loading anything into the timeline.

The drawer is docked at the bottom of the viewport column, directly above the timeline. The viewport gives up the
space of the drawer (it gets smaller), so the drawer covers neither the viewport nor the timeline and its controls.

- **Collapsed**, the drawer is a handle bar that shows **Chain**, the number of cards, **Seam hints**, **Play** and
  **Loop**.
- **Opening and closing.** Drag the handle up to open the drawer and set its height (96 px up to 480 px; the
  viewport keeps at least 160 px). Drag it down to the timeline, or double-click it, to collapse it. A click on the
  handle opens or collapses it once the time of a double-click has passed, so a double-click never opens it on the
  way. The height is remembered in this browser.
- **Adding cards.** Drag an entry of the clip list onto the drawer: it becomes a card at the drop position (a mark
  shows where). Dropped on the handle, the card goes to the end and the drawer opens. **Ctrl+click** on an entry
  appends a card and opens the drawer. One entry can give several cards.
- **Cards.** Each card shows its number, name and length (a file of a connected folder shows its type until it has been
  read; with **Seam hints** on it is read in the background) and a × button. Drag a card to move it. **Clear** removes every card. A row of the clip list that has cards
  shows their numbers on its corner. A card whose folder is not connected is greyed and reads **missing** (see
  *Folder files* below).
- **Pairs.** A card of one wrestler (an FBX imported for A or for B) acts as its Quick Load acts: it replaces that
  wrestler, and the other wrestler plays what the timeline holds. The A entry and the B entry of one clip on adjacent
  cards form one step and are shown as one card, marked **A + B**.
- **Playing.** **Play** plays the cards back to back, each at its own frame rate and length, and becomes **Stop**.
  **Loop** starts again after the last card. A double-click on a card plays from that card. The card that plays is
  highlighted and scrolled into view, and its rows in the clip list are marked. The viewport shows a bar with the
  number and name of the card, the frame, the time, a progress bar per card (a click plays from that card), Pause,
  Loop and Stop. Esc stops; Space pauses; Left and Right step one frame (Shift: ten frames). Without Loop the last
  frame stays for half a second, then the timeline shows again.
- **The context menu** of a card (right-click) offers **Play from here**, **Return to Quick Load** and **Remove from
  chain**. Esc or a click elsewhere closes it. **Return to Quick Load** puts the card's animation back into the clip
  list as an imported entry, which is kept after a reload like the other imported entries, so it can be quick-loaded
  and saved (**Save timeline as clip** or **Save**). A card of a folder file returns with the animation read from the
  file, so it no longer needs the folder. If the entry the card came from is still listed, nothing is added: that
  entry is selected and a message says so. The card stays in the drawer. It belongs to the new entry and holds the
  data of that entry from now on, so the card of a folder file no longer needs the folder either.

Cards and entries are independent. Each card keeps its own copy of what it plays, taken when it is added: the clip
data, or for a file of a connected folder what identifies the file (the name of the folder, the file name and the
wrestler it is read for). The × of a card removes only the card. The × of an entry (a saved clip, an imported file, a
folder file, a hidden preset) leaves its cards in the drawer, and they still play.

**The cards are stored in the project**, as its top-level field `chain`. A project without cards has no such field,
so its file is what it was before.

```json
"chain": {
  "cards": [
    { "name": "Sprawl", "kind": "preset", "clip": "9c41d2a07be35f18" },
    { "name": "T_X_A", "kind": "folder", "file": "T_X_A.fbx", "folder": "Male", "wrestler": "A" }
  ],
  "clips": { "9c41d2a07be35f18": { "name": "Sprawl", "fps": 60, "length": 168, "chars": ["…"] } }
}
```

- **What keeps them.** The cards survive a reload (the autosave of the tab), **Save** and **Open**, a dropped project
  file, `api.setProject` and `api.project()`, the recovery snapshots and **Clone to new tab**, and they play
  afterwards. After a reload the drawer starts collapsed; its handle shows the number of cards. The rows of the clip
  list show the card numbers again: a card finds its entry by its data (or by its file).
- **Clip data and its size.** Every distinct clip is stored once, under a hash of its JSON text (16 hex digits), and
  the cards refer to it, so several cards of one entry share one clip. A clip is about 10 to 20 KB of JSON (a preset,
  an FBX of the library, a fitted Unreal FBX). That size is part of the project wherever the project goes: the saved
  file, the autosave, every recovery snapshot (compressed) and every undo step in memory (the stored history keeps
  differences only). Twenty distinct clips add about 0.4 MB to each of these and about 3 ms to every edit.
- **Folder files.** A card of a file of a connected folder stores no clip data (a file handle cannot be written into a
  project file). After a reload, or in a project that is opened, its file is looked for in the connected folder of
  that name. Until it is found the card is **missing**: greyed, with a tooltip that names the file and the folder to
  connect, counted on the handle ("2 missing") and skipped by the preview with the message of a file that cannot be
  read. Connect the folder again (the folder button, or **Reconnect** in the Animations panel) and the card plays
  again. A folder is known by its name only.
- **Undo.** Adding a card (a drop, Ctrl+click), moving it, removing it (×, the context menu), **Clear** and **Return to
  Quick Load** are each one undo step, named **Chain: add card**, **Chain: move card**, **Chain: remove card**,
  **Chain: clear** and **Chain: return to Quick Load**. Ctrl+Z and Ctrl+Y, the History list (which shows for example
  "chain cards 2 → 3") and `api.undo()` take a step back and bring it back exactly. The steps go through the editor's
  commit, so the autosave and the persistent history carry them. Like every edit, a change of the cards ends a draft
  and makes a bake stale.
- **Loading.** Quick Load, Open Copy and Insert change the timeline and leave the cards, so a chain can be built across
  Quick Loads. A project that is opened (**Open**, a dropped project file, Quick Load of a **project** entry) brings
  its own cards, which replace the cards of the drawer (a message says so, and undo brings them back); when it has
  none, the cards of the drawer stay and become part of it. **New**, the restore of a
  snapshot, undo, redo and `api.setProject` show exactly the cards of the project they bring (none after **New**).
  Mirror and a timing change leave the cards as they are.
- **Exports.** The FBX files (with their editor data), the GLB files, the baked JSON, the metadata, the CSV and the
  notifies sidecar hold nothing of the cards. Only the project does: the file of **Save**, the project file of a
  bundle, and `api.exportClip().project` (which has the field `chain` only when there are cards).

How a card plays:

- A card holding both wrestlers replaces everything and plays at its own frame rate.
- A card of one wrestler is converted to the frame rate of the timeline, as Quick Load converts it.
- A file of a connected folder is read from disk when the preview starts. An FBX or GLB whose name ends on a wrestler
  (`…_A`, `…_B`) is read for that wrestler, as Quick Load reads it, any other one for the wrestler that was selected
  when the card was added.
  A file that cannot be read is skipped with a message, its card gets a dashed red border, and the other cards play.
- A card lasts (frames − 1) / frame rate. Its last frame and the first frame of the next card fall on the same moment,
  and the next card is shown.

**Seams.** The preview does not blend. When a clip ends on the pose the next clip begins with (within 0.5 cm and 1°
for every bone), the seam plays without a visible cut. Otherwise the pose jumps from the last frame of one card to the
first frame of the next. The card after such a cut has an amber left edge, the bar in the viewport marks it, and the
message at the start lists every cut with the largest distance of a joint. Left and Right step across a seam frame by
frame, so both poses of a seam can be compared.

**Seam hints** show where and how two neighbouring cards do not meet, and suggest what to change. They are hints only:
they change no clip, card, entry of the clip list, project, undo history or stored data (apart from their own
switch). The **Seam hints** switch of the handle turns them on and off (on by default; remembered in this browser).

- **Measuring.** While the hints are on, every seam between neighbouring cards (a pair counts as one card) is measured
  whenever the cards change, without a preview: the last frame of the earlier card against the first frame of the later
  one, per wrestler, for Root Travel (position and yaw), the pelvis (position and rotation) and every joint. Each card is
  built as for a preview, so files of a connected folder are read in the background. The seams of cards of one wrestler
  are measured again when the timeline changes, because the other wrestler plays the timeline.
- **Badges.** A clean seam (within 0.5 cm and 1°) shows nothing between its cards. A cut shows an amber badge with its
  largest gap, for example **95 cm** (or the largest turn in degrees when no joint moves). "…" marks a seam that is not
  measured yet; a seam next to a card that cannot be read stays unmeasured.
- **The hint panel.** A click on a badge opens it; a second click, Esc or a click elsewhere closes it. It lists per
  wrestler the largest differences in words, with their direction in the wrestler's own frame (forward is where the
  wrestler faces at the end of the earlier card): Root Travel, the pelvis, then up to three body parts. For example:
  "Right foot: card 4 starts 91 cm further left than card 3 ends." A wrestler that meets is named as meeting. One
  suggestion follows:
  - **Needs a transition clip** when a wrestler starts more than 40 cm away from where it ends, faces more than 45°
    apart, changes level (the pelvis more than 30 cm higher or lower), or any joint is more than 60 cm away;
  - **the Root Travel differs** when a wrestler's pose matches within 3 cm once its Root Travel is moved and turned:
    change the Root Travel at the end of the earlier card (or at the start of the later one);
  - **Small gap** (up to 15 cm): key the last frames of the earlier card to the first pose of the later card, naming
    the body parts that differ most, or change the start of the later card instead;
  - **Medium gap**: change the end of the earlier card toward the first pose of the later card, or put a short
    transition clip between them.

  The end of the earlier card is suggested first because a clip begins on a position that the clip before it should
  end on.
- **The seam view.** **Show in viewport** in the panel opens the preview paused on the last frame of the earlier card.
  The viewport draws an outline of the first pose of the later card (a stick figure with a point on every joint,
  without fingers) and a line from every joint of the pose shown to its place in the outline, for the joints more than
  0.5 cm away: yellow under 5 cm, orange under 20 cm, red above. The bar in the viewport names the seam. Esc or Stop
  closes it; Space plays on from there.
- **During a preview** the same outline shows during the last 0.4 s before every cut.

**What the preview leaves alone.** The preview does not change the tab's work. When it stops, the project, the
playhead frame, the selection and the active tab are as before. It adds no undo step and no history snapshot, writes
no autosave and does not change the clip library. Each card is built on a copy of the project by the Quick Load of the
editor. The poses are solved on the UI thread and written straight into the viewport. While the preview runs, the
camera can be turned, moved and zoomed, but nothing in the viewport can be selected or dragged; handles, paths, contact
marks, driver primitives and the floor anchors are hidden. A change of the timeline (a moved playhead, an edit, undo, Quick Load,
playback) stops the preview, and so does a change of the cards.

Use **Save** (Ctrl+S) to download a portable `<name>.motion.json`. Projects are saved as file version 2. Files of
version 1 (1.1) open unchanged. A file with a newer version opens with a warning.

Each browser tab keeps its own timeline, undo history and autosave, so several clips can be open side by side.

**What is stored where.** All of it is stored in the browser profile, per origin. Clearing the site data
removes it.

| Storage | Name | Contents |
| --- | --- | --- |
| localStorage | `motion-editor.project.v1` | The last autosaved project. A new tab starts from it. |
| | `motion-editor.ui.v1` | Interface settings. |
| | `motion-editor.clips.v1`, `motion-editor.poses.v1` | The user clip library and the user pose library. |
| | `motion-editor.clips.hidden.v1` | The built-in presets hidden in the clip list. |
| | `motion-editor.rigscales.v1` | The rig scale of every character loaded in this browser, by file name, for the Quick Load of project files ([Opening the editor](#opening-the-editor)). |
| | `motion-editor.chain.drawer.v1` | The open height of the chain drawer. |
| | `motion-editor.chain.hints.v1` | The **Seam hints** switch of the chain drawer. |
| | `motion-editor.clipboard.v1` | The shared clipboard: keys, markers, contacts and notifies. |
| | `motion-editor.poseclip.v1` | The pose clipboard of the Tracks tab. |
| | `motion-editor.history.settings.v1` | The History settings, shared by all tabs. |
| | `motion-editor.fbx-roundtrip.v1` | The two FBX round-trip switches. |
| | `motion-editor.drivers.ui.v1` | The Drivers interface: visibility, Place mode and the script window. |
| | `motion-editor.footlock.v1` | The foot-lock settings (limbs, wrestlers and limits), shared by all tabs. |
| | `motion-editor.anchor.ui.v1` | Whether the floor anchors are shown (the **Anchor** button). |
| | `motion-editor.gizmo.v1` | The **Translate** and **Rotate** toggles of the gizmo (`{ translate, rotate }`). |
| | `motion-editor.driver.<group id>.<key>` | What driver scripts store through their `localStorage`. |
| | `motion-editor.handoff.<id>` | A temporary hand-off for **Clone to new tab**. |
| sessionStorage | `motion-editor.project.v1` | The autosave of this tab. A reload restores it. |
| | `motion-editor.tab` | The id of this tab. A copied tab takes a new one. |
| | `motion-editor.history.head.v1`, `.journal.v1`, `.page.v1` | The history state written when the page is hidden or left, and the marker of the open page. |
| | `motion-editor.tracks.active.v1` | The active track of each wrestler in this tab. |
| | `motion-editor.drivers.trust.v1` | The driver script texts trusted in this tab, with the tab id. |
| IndexedDB | `motion-editor.history` (stores `history`, `autosave`) | The undo history of each tab, the recovery snapshots, and the autosave when the other storage is full. |
| | `motion-editor` (store `assets`) | Imported character files (the cache of 1.0). |
| | `motion-editor.cliplist` (store `kv`) | The imported files of the clip list (`imported`) and the handle of the connected folder (`folder`), shared by the tabs of the browser. |

Without IndexedDB the history and the snapshots are kept in memory, and the panel says so. The open page of a tab
holds the Web Lock `motion-editor.tab.<id>`.

## File layout

| File | Kind | Role |
| --- | --- | --- |
| `MotionEditor.html` | generated | The page shell: one `<script src>` per file below, in this order. |
| `editor/runtime.js` | source | The global `MotionEditor`: `version` ("1.2.0"), `internals`, `register(name, init)`, `extensions()` and `start()`. A failing extension is reported with a message and skipped. |
| `editor/solver-ext.js` | source | `MotionEditorSolverExt`: the FK offsets, the IK/FK blend and the extended control table. The same function text runs in both solver copies. |
| `editor/core/solver.worker.js` | generated | The solver Web Worker (`MotionEditorSolverWorker`). |
| `editor/core/motion-editor.core.js` | generated | The 1.0 bundle with the patches applied. It publishes its internals as `MotionEditor.internals`. |
| `editor/ext/ext-1.1.js` | source | Markers, mirror, clone, the shared clipboard and the automation API. |
| `editor/ext/core-1.2.js` | source | The 1.2 foundation (global `EXT12`): data model, FK, the compile pipeline, the revision counter, tabs, timeline lanes, the selection owner and the shared store. |
| `editor/ext/cliplist.js` | source | The clip list across a reload: the imported files and the connected folder are kept in IndexedDB and put back on start; Reconnect and Forget for a folder that needs access again. The rule of the wrestler of a file name (`nameTail`, `wrestlerOf`), shared by Import, Quick Load and the chain drawer. |
| `editor/ext/dropload.js` | source | Drag and drop of animation files anywhere on the editor: the outline while files are over the window; the dropped files are imported as **Import** imports them and quick-loaded, one file per wrestler, as one undo step; a project file is opened as **Open** opens it. `window.MotionEditorDrop.open(files)` does what a drop does. |
| `editor/ext/anchor.js` | source | The floor anchor: a handle on the mat behind each wrestler that moves and turns the whole wrestler, holds or re-pins its contact pins, and is never saved or exported. |
| `editor/ext/chain.js` | source | The chain drawer above the timeline: cards copied from the clip list, drag and drop, the context menu, the preview of the cards one after another in the viewport, and the seam hints (badges, hint panel, outline). |
| `editor/ext/footlock.js` | source | Foot lock: planted feet, knees and hands found from the solved pose, the FOOT LOCK section of the Contacts tab, its timeline rows and the mat pins it makes. |
| `editor/ext/tracks.js` | source | The Tracks tab, the TRACKS lane and the pose operations. |
| `editor/ext/matcheck.js` | source | The mat check of the validation (type `mat`, the viewport marks) and the Push apart and Lift buttons of the validation report. |
| `editor/ext/windowlane.js` | source | The WINDOWS lane: the response windows and sweet spots of each wrestler on the timeline, edited by dragging (they stay notifies of `notifies.js`). |
| `editor/ext/history.js` | source | Undo steps with reasons, the persistent history, the autosave and the recovery snapshots. |
| `editor/ext/drivers.js` | source | The Drivers tab, the viewport primitives, assignments and scripts. |
| `editor/ext/notifies.js` | source | Anim Notifies: the timeline rows, the panel and the export. |
| `editor/ext/fbx-roundtrip.js` | source | Bone translation curves, the editor data block in the FBX, exact restore and the residual fit; a clip of one wrestler read for the other wrestler is turned into its place. |
| `editor/ext/mscript-core.js` | source | Motion Script: the schema of the language, the parser, compiler and decompiler, the kinematic checks and the completion, hint and tooltip queries (global `MScript`; `tools/mscript.mjs` loads the same file in Node). |
| `editor/ext/mscript-poses.js` | generated | The named positions for `pose(NAME)` (`node tools/mscript.mjs poses`). |
| `editor/ext/mscript-merge.js` | source | Motion Script: a change of the clip made elsewhere merged into the text of the panel, so its comments and layout stay (global `MScriptMerge`; also `node tools/mscript.mjs decompile --keep`). |
| `editor/ext/mscript.js` | source | The Script panel: the code editor, live decompile, apply as undo steps, the marks of errors, warnings and validation problems, and its undo and redo in line with the history of the editor. |
| `editor/ext/timing.js` | source | Clip timing: the timing control and panel, the rescale and retime of every time-bearing item, the export line of Bake & Export, exact FBX key times and the metadata duration. |
| `editor/ext/jointgizmo.js` | source | Joints and the transform gizmo (global `MotionEditorJoints`): a handle on every joint, the joints in the SCENE tree, the IK/FK rules of a joint drag, the Translate / Rotate toggles and the combined gizmo, W / E and Shift+W / Shift+E. |
| `editor/boot.js` | source | Calls `MotionEditor.start()`. |

Edit the source files directly. A browser reload picks up the change without a build. The generated files change
only through the build (see [Building](#building)).

**Why classic scripts.** Browsers refuse ES modules and worker URLs on pages opened from the file system. Every
file is therefore a classic script that shares globals with the others.

**Why a Blob worker.** A worker cannot be started from a `file://` URL. The core builds the worker from a Blob that
holds the text of `MotionEditorSolverExt` followed by the source of `MotionEditorSolverWorker`.

The two solver copies (UI thread and worker) are minified separately, and that is why the solver extension is a
separate self-contained function. If the worker stops, poses are solved on the UI thread and a message asks for a
reload.

## Tabs

The digits 1 to 9 switch tabs.

| Key | Tab | Purpose |
| --- | --- | --- |
| 1 | **Pose** | Pose library, paired presets for both wrestlers, Pose Strength, Mirror, Copy to other; the inspector. |
| 2 | **Animate** | The main workspace: viewport, inspector, and a timeline with keys, contact bars, markers, notify rows and the WINDOWS, FK, TRACKS and Drivers lanes. |
| 3 | **Curves** | Value curves per channel of the base layer, key dragging, an ease curve per key, and the path type (Spline or Linear). |
| 4 | **Contacts** | Grips and mat pins (ADD, SOLVE PRIORITY, FOOT LOCK, GRIPS AND MAT PINS): attach and release times, blend, orientation hold; [foot lock](#foot-lock-tab-4). |
| 5 | **Rig** | Character import (FBX or GLB) or the built-in mannequin, bone mapping, joint limits and rig profile JSON. |
| 6 | **Bake & Export** | Bake, validation report (with Push apart and Lift), export for Unreal, FBX round trip, Anim Notifies, starting offsets, performance, recovery. |
| 7 | **Markers & Notifies** | Frame markers and branch boundaries, Anim Notifies, the shared clipboard, and the mirror and clone tools. |
| 8 | **Tracks** | Track layers per wrestler, their targets, the pose selection, the pose clipboard and the pose operations. |
| 9 | **Drivers** | Driver groups with primitives, assignments, LookAt and scripts; presets. |

Opening tab 8 or 9 scrolls the timeline so that the TRACKS rows or the Drivers rows are in view.

## New in 1.2

### Tracks and pose operations (tab 8)

A **track** is a layer of one wrestler (`project.tracks`). Each track has the following settings:

- a mode, *Override* or *Additive*;
- a weight (0 to 100 %) and a keyable **Weight curve**;
- a list of target channels (**Targets…**, which lists `fk.<bone>.rot` and `fk.<bone>.pos` for every bone);
- a colour;
- eye (enabled), **M** (mute), **S** (solo) and **L** (lock).

Use **Override track** or **Additive track** to add one, and the up and down buttons to reorder it. Each card also
has **Duplicate** and **Delete track**. Every change is one undo step. The weight slider previews the frame on
screen while it moves and records one undo step when it is released.

The composite of a channel is evaluated in this order:

1. the base keys;
2. the compile stages that run before the tracks;
3. each acting track in list order;
4. the stages after the tracks (drivers).

An override track sets `v = lerp(v, track value, w)` and an additive track sets `v = v + w × track value`. The
weight `w` is the track weight multiplied by the weight curve. A disabled or muted track does not act, and while any
track of a wrestler is soloed, only its soloed tracks act.

**Active layer.** **Active layer** in the Tracks tab, or **Edit layer** in the inspector section TRACK LAYER,
selects where edits go. While a track is active, the gizmo, the inspector rows, K, Shift+K, the pose library and
Ctrl+V of copied keys write the channels it targets into the track. An override track stores the value itself. An
additive track stores the value minus the composite without the track. Other channels still edit the base. The
rotate gizmo turns the layer value relative to its value at the start of the drag, so a press without a turn
changes nothing. Pasted keys for a locked track are skipped with a warning.

The active track of each wrestler is kept per tab: undo and redo bring it back when its track returns, and a
reload of the tab keeps it. The Curves tab always shows and edits the base layer; it says so with a warning when a
track is active, or when an active or full-weight override track hides a curve edit.

**TRACKS lane.** The timeline shows a TRACKS header row per wrestler and one row per track, with O/A, M, S and L
badges. The lane works as follows:

- Click or Shift+click selects keys, a drag on empty space box-selects them, and dragging a key moves it.
- Alt+drag selects a frame range and Alt+click sets the selection cursor.
- In the header, the triangle collapses the rows, a click in the middle makes the base active, and **+** adds a
  track.
- A double-click on a track label renames it.

**Pose selection.** A pose selection consists of these parts:

- **Source layer** (the base or a track);
- **From**, **To** and **Cursor**;
- **Channels**: *All channels*, *Selected control* or *Active track targets*.

Set it with Alt+drag and Alt+click on a TRACKS row, **Whole clip** or **From key selection**, and remove it with
**Clear**. A pose selection whose track disappears (for example by an undo) is dropped; it never moves to the base.

The pose clipboard (POSE CLIPBOARD (ALL TABS)) is shared by all tabs through `motion-editor.poseclip.v1`. When the
storage refuses it, the copy stays in the tab and the message says "(this tab only)". When the clipboard is pasted
into another timeline, key times are converted to its frame rate (rounded to whole frames) and position channels are
converted to its rig scale.

The paste operations act on the wrestler named in PASTE INTO … with these settings:

- **Target cursor**: with **Playhead** ticked, it follows the playhead.
- **Blend**, **Anchor**, **Output** and **Sample every frame**: these apply to Overlay / Blend.
- **Limit pasted tracks to the span**: on by default.

| Operation | UI | Exact effect |
| --- | --- | --- |
| **Copy** | Button, or Ctrl+C on a TRACKS row | Copies the keys of the selected channels inside [From, To], keys synthesised on From and To, and up to two context keys beyond each end, which only shape the spline. Ctrl+C on a TRACKS row with selected track keys and no range copies the frames of those keys. |
| **Cut** | Button, or Ctrl+X | Copy, then Delete, as one undo step. |
| **Delete** | Button, or Delete / Backspace | Removes the keys of the selected channels inside [From, To] from the source layer. A channel that keeps keys outside the range gets keys on From − 1 and To + 1 with its values there, so the neighbouring frames keep their values. |
| **Clone** | Button | Copy (it replaces the clipboard), then paste as a new track of the same mode at the target cursor. The base gives an override track. The track is named `Clone of <layer> <from>–<to>`. |
| **Merge** | Button; Ctrl+V on a TRACKS row; Ctrl+Shift+V on a TRACKS row or in the Tracks tab | Writes the clipboard keys into the active layer, with the clipboard cursor on the target cursor, and overwrites keys on the same frames. Merge does no arithmetic. The message counts the overlaps and warns when offsets of an additive track go into an absolute layer, or the reverse. Missing channels are added to the track targets. It is refused on a locked track and when the span would start before frame 0. The keys run Merge only when the pose clipboard holds a newer copy than the key clipboard; otherwise they paste the copied keys. |
| **Paste as new track** | Button, or Alt+Shift+V | A new track named `Paste: <source> (<clip>)`. It is an override track, or an additive track when the clipboard came from an additive track. With **Limit pasted tracks to the span**, its weight curve is 0 outside the pasted frames. |
| **Overlay / Blend** | Button, or Alt+V | Relative re-basing, described below the table. |

Overlay / Blend works as follows. For each clipboard channel:

- `delta(t) = src(From + t) − src(Cursor)` for t from 0 to To − From;
- `tc0 = target cursor − (Cursor − From)` and `tc1 = tc0 + (To − From)`;
- `result(tc0 + t) = target(tc0 + t) + w × delta(t)`, where w is **Blend**.

With **Anchor** *Nearest target key to the cursor*, the span stays where the target cursor puts it, and the delta
is measured from the source frame that lands on the target key nearest to the cursor inside the span, so the
overlay adds nothing on that key. Grip shapes cannot be blended and are left out.

**Output** controls where the result goes:

- *New additive track (non-destructive)* (the default) adds the track `Overlay: <source> (<clip>)`. Its weight is
  w, and its weight curve is 0 outside [tc0, tc1], so the target keys stay as they are.
- *Bake into the active layer* writes keys into the active layer instead. It divides by the effective weight of the
  layer so that the composite equals the result. Keys go on the layer keys and the clipboard keys inside the span,
  on its ends, or on every frame with **Sample every frame**. Keys on tc0 − 1 and tc1 + 1 keep the neighbouring
  values. The bake is refused when the result could not show:
  - the layer is locked, does not play, or has no weight inside the span;
  - an override track above it holds the channel at full weight;
  - the layer is an override track that does not animate the channel yet.

Merge, Paste and Overlay extend the timeline when the span passes its end. Merge, the overlay bake, Cut and Delete
store a recovery snapshot first.

**Insert with layers.** **Insert** of the clip library places a clip at frame n. The tracks and driver groups of
the clip act only on the inserted frames: its tracks get a weight curve that is 0 outside them, and its groups get
frame ranges. The tracks and groups of the timeline, for each wrestler that the clip has data for, keep their
values before n and after the inserted frames: a channel with keys on both sides of n gets keys on n − 1 and n
before the keys move, their tracks have weight 0 on the inserted frames, and their groups get frame ranges that
leave those frames out (see the **Frames** row under [Drivers](#drivers-tab-9)). Notifies at or after n move with
the frames, and a notify state that spans n is stretched. The base channels use the stock insert of 1.0 (see
[Known limitations](#known-limitations-and-open-issues)).

Automation: `api.tracks` (see [Automation API](#automation-api)).

### Undo, Redo, AutoSave, persistent history and recovery

**Undo** and **Redo** are the arrow buttons of the top bar (Ctrl+Z; Ctrl+Shift+Z or Ctrl+Y). They are disabled at
the ends, and their tooltip names the step. Every step records a reason and a time, and its details name what
changed (for example "notifies 0 → 1"). New, Open and the restore of a snapshot are undo steps too, so they no
longer reset the history. Undo and redo cancel drafts and drop selections whose ids are gone.

The **History** panel opens in four ways: with H, with the **Saved** chip of the top bar, with the **History n/n**
button of the status bar, and with **Recover…** or **History…** in the RECOVERY section of Bake & Export. Esc
closes it, but cancels a draft first. The panel has three tabs:

- **Steps** lists every step; a click returns to that step.
- **Recover** lists the snapshots with **Restore**, **Download** and delete, and has **Snapshot now**.
- **Settings** has the fields in the table below and the buttons **Clear undo history** and **Delete snapshots of
  this tab**.

| Setting | Default | Range |
| --- | --- | --- |
| Undo steps | 200 | 10 to 1000 (a memory budget can trim further) |
| Automatic snapshots | on | |
| Snapshot every | 2 min | 0.25 to 120 min, while the timeline changes |
| Snapshots kept | 30 per tab | 1 to 200 |

**Persistence.** The history of each tab is stored in IndexedDB (`motion-editor.history`). The first step is
stored in full and every later step as a difference. The history is restored after a reload. When the page is
hidden or left, the history is also written to sessionStorage, because a database write that starts during unload
may be lost. A tab that the browser copied (**Clone to new tab**, or Duplicate in the browser) takes a new id, so it
does not overwrite the original's history.

**AutoSave.** The page writes the per-tab sessionStorage copy and the localStorage copy whenever it is hidden or
unloaded. When the storage is full, a message reports it and the autosave goes to IndexedDB.

**Recovery snapshots** are stored at these times, each with its reason:

- on the timer;
- before Quick Load, Insert or mirror;
- before a track or a driver group is deleted;
- before a merge, an overlay bake (*Bake into the active layer*), or a range is cut or deleted;
- before New, Open or the restore of a snapshot;
- before a timing change ([Clip timing](#clip-timing));
- on **Snapshot now**.

Automation: `api.history()`, `undo()`, `redo()`, `historyGoto(i)`, `autosaves()`, `restoreAutosave(id)`,
`checkpoint(reason)`; `EXT12.history` for extensions.

### Three-axis FK and the IK/FK blend

Each wrestler has the following FK channels:

| Channel | Value |
| --- | --- |
| `fk.<bone>.rot` | `[x, y, z]` degrees about the bone's own rest axes, with Euler order YXZ (`q = Ry(y) · Rx(x) · Rz(z)`), the order of every rotation control of the editor. |
| `fk.<bone>.pos` | `[x, y, z]` cm added to the bone's local translation, in the axes of its parent. It acts on every bone. |
| `ikfk.<limb>` | 0 to 100 for `arm_l`, `arm_r`, `leg_l` and `leg_r`. 0 keeps the IK result; 100 poses the limb from its rest pose and its FK offsets only and ignores the IK target; values in between interpolate each bone spherically. |

The offsets are applied in two groups:

- The trunk bones (pelvis, spine, neck, head and clavicles) are rotated before the limbs are solved, so hands and
  feet stay on their targets. The pelvis translation is applied at the same stage.
- All other offsets are applied after the solve. Such a bone carries its children, so an effector leaves its target,
  and an offset on the root moves the whole solved character.

Contacts are tested again on the final pose, so a grip or pin that FK breaks is reported.

To use them in the UI, open the inspector section **FK BONES** in the Pose, Animate and Curves tabs and pick a
**Bone**. A dot marks the bones that carry FK data. The section shows these rows:

- **Rotation**, for every bone;
- **Offset**, for the root, the pelvis and any bone without a parent;
- **IK ↔ FK**, for the bones of a limb.

The rows key like any control. In the viewport, a rotation of a trunk joint, of the toes or of a limb bone in FK writes
`fk.<bone>.rot`, and the section follows the selected joint (see
[Joints and the transform gizmo](#joints-and-the-transform-gizmo)). A timeline row **FK Bones** per wrestler shows the frames with FK keys; click a
diamond to go to its frame, or drag it to move those keys. The other bones receive `fk.<bone>.pos` from tracks
(the **Targets…** picker lists it for every bone), driver assignments and scripts, the API or the residual fit of an
FBX import.

Mirror, the clip library, Quick Load, Insert, retiming and the FBX round trip carry the FK data. The viewport shows
the translation of every bone that has `fk.<bone>.pos` data. The FBX, GLB and baked JSON writers add a translation
curve for every bone whose baked translation leaves its rest value.

Automation: `EXT12.boneAxes` maps names to channels. `angle(bone, "yaw" | "pitch" | "roll")` uses pitch = 0, yaw = 1
and roll = 2, and `axis(bone, "x" | "y" | "z")` returns the translation channel.

### Drivers (tab 9)

A **driver group** belongs to one wrestler. It holds primitives that are dragged in the 3D viewport, assignments
that let their values move bones without code, and an optional JavaScript script. The data is part of the project
(`project.drivers.groups`), so undo, autosave, Save and Open, the clip library, Insert, Quick Load, mirror and the
other tabs carry it.

Add a group with **Group** (the button with the plus icon) or start from **Add preset…**:

- *LookAt (head follows plane puck)*;
- *Coordinated spine twist (rotator drives spine_01..03 yaw with falloff)*, a 20 / 30 / 50 % falloff;
- *Scripted: lagged head turn (localStorage cache)*, the example below.

A group card has **Wrestler**, up and down, duplicate and delete, the add buttons **Rotator**, **Slider** and
**Plane**, and **Key all**. A group that Insert has limited to frame ranges (`group.frames`) also shows a **Frames**
row with those ranges (for example "0–19, 69–end"); its **All** button lets the group act on every frame again.

**Primitives.** There are three types:

| Type | Value | Default range | Ctrl snaps to |
| --- | --- | --- | --- |
| Rotator | A ring with a handle: an angle about its axis, in degrees. | ±180° | 5° |
| Slider | A rail with a knob: a distance along its axis, in cm. | ±50 cm | 1 cm |
| Plane | A square with a puck: two coordinates u and v, in cm. | ±50 cm each | 1 cm |

Drag the handle. Shift moves it finely (a quarter of the speed) and Esc cancels the drag. A primitive sits in the
world or is anchored to a bone, which it then follows. **Place (P)** shows a second gizmo for the selected
primitive: W moves it and E rotates it, Esc during a drag puts it back, and Esc or P ends Place mode. The
**Drivers** button of the viewport toolbar shows or hides the primitives. Contact sheets (`api.sheet`) never show
them.

**Keys.** The value of a primitive is the key channel `prim.<id>` of its group and follows the Auto Key rules of
the editor:

- A drag keys the frame when Auto Key is on or the frame has a key.
- While the primitive has no keys, a drag changes its rest value.
- When the primitive is animated and the frame has no key, the drag is refused with a message.

One drag is one undo step. On the Drivers tab, K keys or unkeys the selected primitive and Shift+K keys the whole
group. The timeline shows a row `Drivers: <group>` after the rows of its wrestler: click a diamond to go to its
frame, drag it to move the keys of that frame, or double-click the row to key the group.

**Assignments.** **Assignment** adds `channel component = offset + scale × value`. A plane assigns u or v. Several
assignments on one primitive move bones together. The channel picker lists the stock controls and
`fk.<bone>.rot` / `fk.<bone>.pos` for every bone.

**LookAt** adds an assignment that aims the forward axis of a bone at the handle. It has a weight from 0 to 1 and
limits of ±90° yaw and ±70° pitch. The picker offers the bones whose aim is exact: the head, the neck and the limb
bones. The solver moves the pelvis, the spine and the clavicles after the aim (torso turn, Body Follow, contacts and
arm IK). A script may still aim them, and the group then reports the aim as approximate. The aim of the head is
also approximate on frames where `fk.neck_01.rot` has an offset, because the head control turns the neck as well;
the group status says so.

**Order.** Groups are evaluated wrestler by wrestler (all groups of wrestler A, then those of B), and in list order
within a wrestler. Each group sees the outputs of the groups before it, so the groups of B see what the groups of A
did, but not the reverse. Put a LookAt group after the groups of its wrestler that move it. The order of the list
across wrestlers does not change the motion.

**Driven channels.** The inspector section **DRIVEN CHANNELS** lists the channel components of the selected
wrestler that driver groups set. An edit of such a component (a key, a value, a track key) does not show while the
group is on, unless its script adds to the value it reads; a commit whose edit does not show gives a warning that
names the group.

**Scripts.** The SCRIPT section of a group has **Edit script…**, **Run** and **Clear storage**. **Edit script…**
opens a window with these parts:

- line numbers, a syntax check while typing and the error line;
- **Enabled**;
- **Run** (Ctrl+Enter or Ctrl+S) and **Revert**;
- the console of the last pass;
- **Reference**;
- **Go to line**.

Keys typed in the window, its buttons included, are not editor shortcuts.

A script runs once per frame, on frames 0 to length in order, every time the project is compiled. While a
primitive is dragged, it also runs for the frame on screen. It can use these names:

| Name | Meaning |
| --- | --- |
| `frame`, `time`, `fps`, `length`, `dt` | The frame being evaluated, its time in s, frames per second, the last frame, and 1 / fps. |
| `$prim.<Name>.value` (`.u`, `.v`, `.min`, `.max`, `.world`) | A primitive of the group (read-only). |
| `$<bone>.yaw`, `.pitch`, `.roll` | The rotation of the bone in degrees. A read gives the value before the group, or what the group wrote on this frame; a write drives it. |
| `$<bone>.axis.x`, `.y`, `.z` | The translation of the bone in cm, read and write. |
| `$<bone>.world`, `bone("name")` | The world position from the previous solve (read-only); `bone()` gives the same object for any bone name. |
| `lookAt(bone, target, { weight, up, limit, axis })` | Aims a bone at `[x, y, z]`, a primitive or a bone. |
| `clamp`, `lerp`, `deg`, `rad`, `Math`, `JSON` | Helpers. |
| `localStorage` | Storage of this group, kept between page loads. A pass reads it and does not change it; **Run** stores what its pass stored. A key that was never stored reads `null`. |
| `console.log` / `warn` / `error` | Shown in the script window with their frame (200 lines per pass). |

`yaw`, `pitch` and `roll` of these bones map to stock controls:

- the pelvis to `pelvis.rot`;
- the chest (spine_03) to `torso.rot`;
- the head to `head.rot`;
- a hand to `hand_<s>.wrist` (flex, deviation, twist);
- a foot to `foot_<s>.yaw` and `foot_<s>.roll` (a foot has no pitch control);
- the root's yaw to `root.yaw`.

Every other bone uses `fk.<bone>.rot`. `axis.x|y|z` of the hands, the feet, the root and the pelvis is their IK or
placement control (`hand_<s>.pos`, `foot_<s>.pos`, `root.pos`, `pelvis.pos`). Every other bone uses
`fk.<bone>.pos`.

`$<bone>.world` comes from the previous solve of the whole clip. After a key edit, only the frames that the edit
can reach are solved again for it.

The script `localStorage` is kept in the browser as `motion-editor.driver.<group id>.<key>`, and a missing key
reads `null`. The cached value must be read before it is used, as in this example (the preset *Scripted: lagged
head turn*):

```
let currentRot = JSON.parse(localStorage['currentRot']);
if (frame === 0 || currentRot === null) currentRot = $prim.Turn.value;
currentRot = lerp(currentRot, $prim.Turn.value, clamp(6 * dt, 0, 1));
$head.yaw = clamp(currentRot, -80, 80);
localStorage['currentRot'] = JSON.stringify(currentRot) || '0';
```

A `let` cannot be read before its declaration. In the order that writes `currentRot` before the line
`let currentRot = …`, the script stops with "Cannot access 'currentRot' before initialization", and the error banner
adds a hint to read the cache first.

**Determinism.** Every pass restarts at frame 0 and visits the frames in order. A pass reads the stored keys and
keeps its writes in memory, so the same project and the same stored keys always give the same motion: an edit
elsewhere, an undo, a bake or an export shows what the viewport shows. The stored keys change only by an explicit
action: **Run** (also Ctrl+Enter or Ctrl+S in the script window, and `api.drivers.run()`), a script set in this
page, a preset, and ticking the trust box. Such a pass starts from the stored keys and stores what it stored at its
end; the motion shown is then the pass from that new state, which every later compile repeats. The outputs are
sampled per frame into ordinary channels of the compiled project, so the viewport, Bake, Export and the automation
API solve the same data.

A script that throws or has a syntax error is reported once with its line and frame, and its group is skipped; the
editor keeps running. Loops are stopped after 200 ms of script time per pass (60 ms for the preview while dragging).
A single long statement without a loop is not interrupted. **Clear storage** removes what a group has stored.

**Trust.** A script runs only when its exact text is trusted in this tab. That is the case for a script written in
the script window or set with `api.drivers.setScript`, and for one that comes from a preset.

Scripts that arrive with an opened file, a clip, an imported FBX or another tab (a cloned or duplicated tab
included) are shown but not run until **Trust scripts in this project** is ticked (or `api.trustScripts(true)` is
called). Ticking it also trusts the earlier texts of those scripts in the undo history, so an undo does not stop
them. Trust is kept in the tab's sessionStorage under its tab id, so it survives a reload of the tab, and it is
never saved with the project. These rules also apply:

- Duplicate keeps the trust of the original.
- A script given to `api.drivers.addGroup` is treated as data.
- An edit of an untrusted script is kept but stays untrusted.
- The syntax check only parses the text, so reading or editing an untrusted script never runs it.
- Bake and export warn when an untrusted script did not run, and `api.exportClip` then names those groups in
  `meta.untrustedDriverScripts`.

The script scope is a convenience, not a sandbox: trust is the protection.

**Mirror** (Markers & Notifies tab, `api.mirror()`) reflects the positions, orientations, values, keys, ranges and
assignments of the primitives, so handles and driven bones land on their mirror images. Scripts are kept as
written.

Automation: `api.trustScripts(on)` and `api.drivers`.

### Anim Notifies (tab 7)

A notify belongs to the project (`project.notifies`) and carries these fields:

- a name;
- a frame;
- a duration in frames (0 = instant notify, more than 0 = notify state);
- a notify track (default "Notifies");
- an optional wrestler;
- an Unreal class path;
- a JSON payload;
- a colour (default amber).

**Adding notifies.** N adds an instant notify at the playhead, and Shift+N adds a notify state of 10 frames. Near
the end, a state is shortened to the last frame; on the last frame no state is added. The same can be done with
**Notify** and **Notify state** in the section ANIM NOTIFIES of the Markers & Notifies tab.

**The NOTIFIES rows.** The timeline shows one row per notify track at the top, labelled with the track name and
the tag NOTIFY. The name of an instant notify is cut before the next notify of its row. The track `Windows` is shown
by the WINDOWS rows instead (see [Response windows](#response-windows-windows-lane)).

- A click selects a notify, shows its card and moves the playhead there.
- A drag moves a notify, and a drag on the end of a state changes its duration.
- A double-click renames a notify, or adds one on an empty spot.

With the rows focused, Ctrl+C and Ctrl+V copy the selected notify and paste it at the playhead, Delete removes it
and Esc clears the selection. Every change is one undo step.

**The card** has these fields:

- name, frame, duration ("f"), a go button and delete;
- **Notify track**;
- **Wrestler** (*All wrestlers* or one);
- **Colour**;
- **Unreal class path (empty = named notify)**: a class path of another form gives a warning but is kept;
- **Payload (JSON object)**: invalid JSON is refused with an error and the field is marked. Its `"properties"`
  object is applied to the notify in Unreal.

**Copy notifies**, **Copy selected**, **Paste** and **Paste at playhead** use the shared clipboard. Frames and
durations are converted to the receiving frame rate.

The clip library, Quick Load, Insert, retiming, mirror (left and right words are swapped in names) and **Clone to
new tab** carry notifies.

**Export.** Times in seconds are authoritative. They are computed from the timeline frames, so they do not depend
on the export step. A state that would end after the last frame is limited to the clip and marked, and the panel
and Bake & Export name such notifies. The notifies appear in these places:

- `motion_metadata.json` always has `notifies` (one entry per notify; an empty list without notifies) and
  `notifiesFile` (the sidecar's name, or `null` without notifies).
- The sidecar `<clip>.notifies.json` is written only when the clip has notifies. It is then part of the bundle
  (after `contacts.csv`), the FBX ZIP, the folder export and `api.exportClip().files`, and `tools/me.mjs export`
  writes it next to the FBX files. **Notifies JSON** in Bake & Export downloads it alone; without notifies the
  button only shows a warning.
- The GLB of each wrestler holds that wrestler's notifies in `animations[0].extras.motionEditorNotifies`.
- The FBX holds them in the editor data block (see the next section).

The sidecar has this schema (format `motion-editor.notifies`, version 1):

```
{ "format": "motion-editor.notifies", "version": 1, "generator": "Motion Editor 1.2.0",
  "clip": "<clip>", "take": "", "file": "<clip>.notifies.json",
  "fps": 15, "sourceFps": 30, "step": 2, "frames": 25, "length": 1.6,
  "skeleton": "SK_Male.fbx",
  "characters": [ { "id": "A", "name": "Wrestler A", "skeleton": "SK_Male.fbx", "fbx": "<clip>_Wrestler_A.fbx" }, ... ],
  "tracks": [ "Notifies" ],
  "notifies": [ { "id", "name", "type": "notify" | "state", "time", "duration",         // seconds
                  "frame", "durationFrames",                                          // at the export step
                  "sourceFrame", "sourceDurationFrames",                              // timeline frames
                  "track", "class", "payload", "char": null | "A" | "B", "color", "clamped"? } ] }
```

The rules are:

- `length = (frames − 1) / fps`;
- `0 ≤ time` and `time + duration ≤ length`;
- `frame + durationFrames ≤ frames − 1`;
- `class` is empty or of the form `/Script/Module.Class` or `/Game/Path/Asset.Asset_C`.

`python3 tools/notifies_decode.py <file>` checks a file against these rules.

**Import into Unreal.** Either Unreal script can do the import.

- With an export bundle:
  1. Unzip the bundle.
  2. Set `EXPORT_DIR`, `DESTINATION` and `SKELETONS` at the top of the bundled `unreal_import_animations.py`.
  3. Run the script in the Unreal Editor (**Tools > Execute Python Script…**).
- For the wrestling set, run `tools/unreal_import_wrestling.py` (see [Export and Unreal](#export-and-unreal)).

Both scripts add each notify on a notify track named `ME_<track>` with the methods listed below. A notify with a
wrestler is added only to that wrestler's sequence. A re-import first removes the `ME_` tracks of the previous
run; tracks made by hand stay.

| Notify | Method | Class and name |
| --- | --- | --- |
| Instant notify | `AnimationLibrary.add_animation_notify_event` | The `class` path. Without one: `AnimNotify_PlayMontageNotify`. |
| Notify state | `add_animation_notify_state_event` | The `class` path. Without one: `AnimNotify_PlayMontageNotifyWindow`. |

The notify name goes into the property `notify_name` of the new notify. The two default classes have it, and so
does a custom class that declares it (for example a Blueprint notify with a variable `NotifyName`). A `notify_name`
in `payload.properties` takes precedence. The Unreal Python API has no setter for the name of the notify event
itself, so a custom class without that property shows its class name in Unreal; the script warns once per class.

### Response windows (WINDOWS lane)

A clip of the branch library gives each wrestler a response window: a notify state on the notify track `Windows`,
limited to that wrestler and named `BranchWindow_A` or `BranchWindow_B` (see
[Anim Notifies of every clip](#anim-notifies-of-every-clip)). While it is open, that wrestler's player or NPC can
respond, and the game compares the two timed responses. The ideal frame of a window can be marked with an instant
notify `SweetSpot_A` or `SweetSpot_B` on the same track.

The timeline shows them in the WINDOWS rows: one row per wrestler under the NOTIFIES rows, labelled with the
wrestler's name and the tag WINDOW, and drawn in the wrestler's colour.

- Every notify state of the track `Windows` with that wrestler is a bar, labelled with its name and frames (for
  example `BranchWindow_B 8–20`).
- Every instant notify of the track with that wrestler is a diamond: the sweet spot.

The rows are shown when the clip has a notify on the track `Windows`, and on the Markers & Notifies tab.

| Action | Result |
| --- | --- |
| Click | Selects the window or the sweet spot and moves the playhead to it (to the closing frame for a click on the end of a bar). The notify card of tab 7 shows the same selection. |
| Drag a bar | Moves the window; its sweet spots move with it. |
| Drag either end of a bar | Changes the length while the other end stays. A window lasts at least one frame and stays inside the clip. |
| Drag a diamond | Moves the sweet spot. It stays on a frame on which its window is open: from the first frame of the window to the frame before the window closes. |
| Double-click on an empty part of a row | Adds `BranchWindow_A` or `BranchWindow_B` of 0.35 s (21 frames at 60 fps) from that frame, moved back when it would end after the clip, with `SweetSpot_A` or `SweetSpot_B` in its middle. |
| Double-click on a bar | Puts the sweet spot of that window on that frame, or adds one when the window has none. |
| Delete, Backspace | Removes the selected sweet spot, or the selected window together with its sweet spots. |
| Esc | Cancels a drag; otherwise clears the selection. |

Every change is one undo step, named "Windows" in the History panel. The cursor shows what a drag does: a
resize arrow over the ends of a bar, a hand over its body.

A sweet spot belongs to the window of its wrestler that is open on its frame, else to the nearest window of that
wrestler. A window that becomes shorter takes its sweet spot along. The lane and `api.windows` keep a sweet spot inside
its window; the notify card and `api.updateNotify` can still move it out, and the lane then draws it with a dashed
amber outline.

The items stay ordinary notifies. The card of tab 7, the clipboard, mirror and retime treat them as any notify; the
sidecar, the metadata, the FBX block and the GLB carry them unchanged; an edit in the card shows in the lane. New items
get the colour of the library (`#e06c9f`) and the payload `{ "window": "branch", "wrestler": "A" }` or
`{ "sweetSpot": true, "wrestler": "A" }`.

The lane replaces the NOTIFIES row of the track `Windows`, on which the windows of both wrestlers would lie over each
other. That row comes back while the track holds a notify that belongs to no wrestler, which the lane cannot show.

Automation: `api.windows` (see [Automation API](#automation-api)).

### FBX round trip

The exported FBX stays a standard ASCII FBX 7.4 file with one animation stack, which holds the baked composite of
base, tracks, FK and drivers.

When **Embed editor data in FBX** is on (Bake & Export, FBX ROUND TRIP; on by default), the writer adds comment
lines after the three header comments:

```
; MotionEditor-Project-Begin v1 utf8-json-base64
; <base64 of UTF-8 JSON, 76 characters per line>
; MotionEditor-Project-End
```

The JSON (format `motion-editor.fbx-project`, version 1) holds the data of the file's one wrestler:

- the channels and defaults, body follow, tracks, notifies and driver groups (always untrusted);
- the wrestler's contacts and the markers;
- the clip name, frame rate and length;
- the hash of the curves.

The hash is `fnv1a64:` of the UTF-8 text from the line `Objects:` to the end of the file, with LF line ends. The
block consists of comment lines only, so other programs read the file as before.

**Import** an FBX through **Import** in the Animations panel:

- **Exact restore.** When the block is present and the hash matches, the editor data is restored exactly and a
  message says "editor data restored". No fit runs. The clip keeps the name stored in the block, and the restored
  tracks and driver groups keep their order in the list. The scripts of the file stay untrusted: a warning names
  them, `api.fbxRoundTrip().lastImport.untrustedScripts` lists them, and their motion appears once **Trust scripts
  in this project** is ticked.
- **Fit fallback.** When there is no block, the block is damaged, or the curves were changed elsewhere (with a
  warning), the stock fit to the 45 controls runs. When **Fit FK residuals on import** is on (the default), the
  remaining difference of every bone then goes into `fk.<bone>.rot` and `fk.<bone>.pos` keys. The target is
  0.5 cm and 0.5°, and a warning names larger differences. A fit keeps the markers and the notifies that belong to
  all wrestlers; when the hash does not match, the fitted clip receives the notifies and markers of the block,
  converted to the frame rate. A fitted clip whose root starts at the origin, as an export in the *Own actor
  origin* space does, is moved to the placement stored in the block (without a block, to the wrestler's placement on
  frame 0 of the project).

The block is read from ASCII FBX only. An imported FBX holds one wrestler, and its Quick Load replaces only what
that wrestler owns. Importing `A.fbx` and then `B.fbx` therefore restores the whole project, and the contacts and
notifies of the other wrestler stay. A block of the other wrestler of the pair (an FBX of B read for A) is turned into
the place of the receiving wrestler, restored or fitted (see [Which wrestler a file goes to](#opening-the-editor));
`api.fbxRoundTrip().lastImport.turned` names the wrestler the file was made for.

Automation: `api.exportClip({ embed })` chooses the block for one call, and `api.fbxRoundTrip()` returns
`{ embed, residual, lastImport }`. Both switches are kept per browser in `motion-editor.fbx-roundtrip.v1`.

### Clip timing

The timing control of the timeline bar replaces the frame-rate select and the **Length** field of 1.1. It shows
the frame rate, the number of frames and the duration, for example `30 fps · 61 frames · 2.000 s`, and is not wider
than the two controls it replaces (a summary that does not fit writes `f` for frames). A click opens the panel
**Clip timing**:

- **Frame rate**: a whole number from 1 to 240 fps. The buttons 24, 25, 30, 48, 50, 60 and 120 set it.
- **Frames**: the number of frames, at least 2. It counts frame 0 and the last frame; the panel shows the range, for
  example `frames 0–60`.
- **Duration** (s): (frames − 1) / frame rate. A duration that does not fall on a whole frame is rounded to the
  nearest frame, and the panel shows the result, for example `nearest: 2.033 s`.

The three fields are linked: a change in one updates the other two. Up and Down step a field (the duration by one
frame). Two choices decide what happens to the motion; each is active only when its change is made:

| Choice | Option | Effect |
| --- | --- | --- |
| **Frame rate change** | **Keep duration (rescale key times)** (default) | Every frame f becomes round(f × new rate / old rate). The number of frames follows, and the motion keeps its duration. |
| | **Keep frame numbers (motion plays faster or slower)** | Nothing moves. The duration changes. |
| **Frames or duration change** | **Extend or cut the timeline** (default) | Nothing moves. A cut keeps everything after the new last frame: it is not played or exported, and it returns when the clip is lengthened. |
| | **Retime motion to fit** | Every frame f becomes round(f × new last frame / old last frame), so the motion ends on the new last frame. |

The panel describes the result before it is applied, including merged keys and what a cut leaves after the end.
**Apply** or Enter applies the change as one undo step ("Timing"). **Cancel**, Esc, × and a click outside the panel
close it without a change. Keys typed in the panel are not editor shortcuts.

When the motion moves (**Keep duration** or **Retime motion to fit**), every time-bearing item moves by one factor:

- the keys of every channel of both wrestlers: stock controls, `fk.*` and `ikfk.*`;
- contacts: start, end, blend in and blend out;
- markers and branch boundaries, and with them the phases;
- the channels of tracks, `track.weight` included;
- notifies: frame and duration. A state stays a state of at least one frame, and a state that ended inside the clip
  still does;
- driver groups: the `prim.*` keys and the frame ranges. Ranges that met before still meet.

A change of frame rate and length together with **Retime motion to fit** uses the single factor new last frame / old
last frame.

**Collisions.** Rounding can put two keys of one channel on one frame. One key per frame is kept: the first or the
last key of the channel, then a key on a branch boundary, then the key nearest to its exact time; on a tie, the later
key. The message of the change counts the merged keys.

The playhead keeps its time and stays on the clip. The selection of the timeline is dropped, and the pose range of
the Tracks tab follows the keys. After a cut, the message counts the keys, contacts, notifies and markers that lie
after the new last frame.

New projects and the built-in clips use 60 fps. For the 30 fps of the game, export **Every 2nd frame (30 fps)**, or
set the clip to 30 fps with **Keep duration**.

Automation: `api.timing()` and `api.setTiming(request)`; `api.setFps(fps, { rescale: true })` (see
[Automation API](#automation-api)).

### Floor anchor

Each wrestler has an anchor: a handle that lies flat on the mat 50 cm behind the pelvis, against the facing,
joined to the spot under the pelvis by a thin line. It is away from the body, so it is easy to grab, and it moves
the whole wrestler on the mat:

| Part | Drag |
| --- | --- |
| Disc (four arrows) | Moves the wrestler on both axes of the mat (x and z of the editor, X and Y in Unreal). The height never changes. |
| Ring (curved arrows) | Turns the wrestler about the vertical axis through the pelvis. |

Ctrl moves in steps of 5 cm or 5°. Alt at the press moves the whole clip (below). Esc cancels the drag and restores
everything. A press on the anchor of the other wrestler selects that wrestler. The pointer over the anchor shows
what a press would do, and during a drag a label under the anchor shows the move and the state of the pins. The
anchor of the selected wrestler is bright, the other one dimmed. The **Anchor** button of the viewport toolbar
shows or hides both; the choice is kept in this browser (`motion-editor.anchor.ui.v1`). The gizmo of the selected
control and the driver primitives take a press before the anchor; a press on empty space still orbits the camera.

**Root Travel.** A drag writes Root Travel (`root.pos`, and for a turn also `root.yaw`) on the frame of the
playhead, by the Auto Key rules of every control: it keys the frame when Auto Key is on or the frame has a key;
without keys it changes the rest value; when Root Travel is animated and the frame has no key, the drag is refused
with a message. With an active track that targets Root Travel, the drag keys the track, as the root control does.
One drag is one undo step ("Anchor").

**Contact pins.** The pins of the wrestler are its enabled contacts that act on the frame: mat pins (feet, hands,
knees, elbows) and grips on the opponent. During a drag they are in one of two states, all of them together:

- **Held.** The pinned limbs stay where they are and the body moves or turns over them. The rim of the anchor is teal and
  the label says "n pins held". Nothing of the pins changes.
- **Released.** As soon as the move makes a pin impossible to hold, the pins are released for the rest of the drag
  and travel with the wrestler: the pose of the start of the drag, moved and turned. A pin is impossible to hold
  when the solver reports a contact error for it that grows by more than 0.5 cm, when the pins hold the pelvis back
  more than 1 cm further than at the start of the drag, or when a planted foot would be twisted more than 70° away
  from the facing. The rim of the anchor and the label turn red, each pinned limb shows a red ring and each mat pin a grey ring
  where it was, and a message gives the reason. On release every pin is stored where it is then: a mat pin at its
  new place on the mat (same height, turned with the wrestler), a grip with a new offset on the same bone of the
  opponent. The opponent does not move. For which frames a pin is stored there is described below.

All pins are released together, so the result is either the planted limbs with the body moved over them, or the
unchanged pose at another place; never a pose with one foot left behind.

**Where a released pin is stored.** A contact has one place for its whole interval, but a drag moves the wrestler
only on the frames that its write to Root Travel reaches. A released pin therefore takes the new place on the frames
on which the wrestler moved and keeps its old place on the others. On release the editor compares Root Travel before
and after the write on every frame, as the solver gets it (base layer, tracks, drivers); a frame counts as moved when
the position or the yaw changed by more than 0.001 cm or degrees.

| What the drag wrote | Frames on which the wrestler moved | A released pin |
| --- | --- | --- |
| The rest value (Root Travel has no keys), or the only key of Root Travel | All | Takes the new place for its whole interval and stays one contact. |
| A key on the playhead, with a key before it | From the frame after that key on | Is split at the playhead. The earlier part is the contact itself (id, name, settings, start, blend-in) with the old place, and ends on the frame before the playhead (a knee or elbow pin earlier, see below). The later part is a new contact (a new id from the id function of the core, the same name and settings) with the new place, or for a grip the new offset, from the playhead to the old end with the old blend-out. |
| A key on the playhead, with a key after it | Up to the frame before that key | The part at the new place ends on the frame before that key, and a new contact (a new id) holds the old place from the key to the old end, with the old blend-out. |

With keys on both sides of the playhead a pin has three parts; with keys after it only, the contact itself takes the
new place from its start and one new contact holds the old place from the next key on. The parts follow each other in
the contact list, in the order of time, where the contact was; the order towards every
other contact is kept. The part at the new place ends at the next key because from that key on Root Travel puts the
wrestler where it was, and there the old place is the one the limb can hold: a part that ran to the old end would show
on those frames the problem that the split removes before the playhead. A drag on that key later moves the third part
in the same way. Without a key after the playhead the wrestler stays where the drag put it, and the part at the new
place runs to the old end.

Between an unmoved frame and the playhead Root Travel leads from the old place to the new one, and the limb travels
with the body instead of jumping:

- **Hands and feet (mat pins and grips).** The earlier part holds up to the frame before the playhead, and the later
  part has a blend-in that reaches back to the last unmoved frame (20 frames when the key before the playhead is 20
  frames back, none when it is on the frame before). The solver applies the contacts of a limb in list order, each as
  a blend towards its place by its weight, so on these frames the limb glides in a straight line from the old place to
  the new one and is exactly there on the playhead. A third part blends in over the frames after the playhead in the
  same way.
- **Knees and elbows.** The solver takes the last contact of the list for a knee or an elbow, so two parts must not
  act on one frame. The earlier part ends on the last unmoved frame and fades out with the blend-out of the contact,
  and the later part fades in over as many frames (each over at most half of the way). Between them the joint is free.

A playhead on the first frame of the interval, or before it in the blend-in, leaves no earlier part. On the last frame
the part at the new place is that one frame, with the old blend-out. A pin that only blends in or out on the playhead
is handled as if the playhead were on its first or last frame. When the wrestler did not move on that frame, such a
pin keeps its place and is not re-pinned; its blend is shortened so that it ends (or begins) on the playhead, where the
limb is then where the drag put it, and the label says "they keep their place". A contact that follows a split pin in
this way does the work of its third part. This happens in a second drag inside the blend of an earlier split, where
the limb stands between the places of two pins: the pin that holds there is then stored where the limb was, moved, so
the pose on the playhead is again the one that the drag showed. With an active track that targets Root Travel the
frames are read from the composite. Body Follow smoothing or lag reads Root Travel of the neighbouring frames, so the
body leans towards the new key a few frames before the first moved frame; the pinned limbs stay where the contacts
hold them.

**Shift** stores every released pin for its whole interval instead, as one contact, whatever the drag wrote. The label
under the anchor shows the choice during the drag: "2 pins released: they snap here on release, from frame 60 · Shift:
all their frames", and with Shift down "..., on all their frames". The Shift key on release decides. The message on
release says what was done, for example "Wrestler A: 2 contact pins re-pinned from frame 60 (Left foot pin 60–240,
Right foot pin 60–240). The old places hold up to frame 40." The split is part of the undo step of the drag, and Esc
or any other interruption leaves the contacts as they were.

**Whole clip (Alt).** Alt at the press moves every key and the rest value of Root Travel of the wrestler (base
layer and tracks; the keys of an additive track are differences, which are only turned) and every mat pin of the wrestler through the same move, on every
frame. No key is added and Auto Key does not matter. Grips stay as they are, because they are relative to the
opponent. The rim of the anchor and the label are yellow during an Alt
drag.

**Not exported.** The anchor is an editing aid like a gizmo. It is drawn in a group of its own in the viewport (not
in a character), it adds no bone, node, mesh, primitive or field, and contact sheets do not show it. A saved project,
the autosave, the FBX (with its editor block), the GLB, the metadata, `contacts.csv`, the notifies sidecar, the baked
JSON, the bundle ZIP and `api.exportClip` hold only what the drag wrote: the Root Travel keys or rest values, the
new places of the re-pinned contacts and, where a pin was split, its parts, which are ordinary contacts (the shortened
contact and one or two new ones with the fields of the first). `checks_anchor` compares every one of them with the
same motion made without the anchor: Root Travel written by the root control, and the contacts set as data.

Automation: `api.anchor` (see [Automation API](#automation-api)).

### Foot lock (tab 4)

Sliding feet are the flaw that comes up most often in the authored clips. The section **FOOT LOCK** of the Contacts
tab, between SOLVE PRIORITY and GRIPS AND MAT PINS, finds the frame ranges in which a foot is planted and pins the
foot there with a mat pin, the contact type of the base build that holds a limb on the mat. Knees and hands on the mat
can be included. Nothing changes until **Apply**.

**Detect** solves every frame of the clip for both wrestlers, from the final pose (tracks, drivers, contacts and FK
included; on the UI thread, as the automation API does), and lists the planted ranges. A limb is planted on a frame
when its contact point is at most **Max height** above the mat (any depth below the mat counts as on it) and moves
slower than **Max speed**, and a planted range lasts at least **Min hold**. The speed is measured over the
neighbouring frames, so the limits do not depend on the frame rate. Breaks of up to 1/30 s (2 frames at 60 fps, 1 at
30 fps) inside a range do not end it.

| Limb | Contact point | Height 0 (on the mat) |
| --- | --- | --- |
| Foot | The ball joint (the ankle when the rig has no ball bone). The foot roll of the editor turns about the ball, so the ball is the point a planted foot keeps still. | The ball at its rest height: the sole on the mat. |
| Knee | The knee joint (calf bone). | The joint one shin radius above the mat. |
| Hand | The wrist joint (hand bone). | The joint one hand radius above the mat. |

| Setting | Default | Range |
| --- | --- | --- |
| **Feet**, **Knees**, **Hands** | Feet | The limbs that are examined. |
| Wrestlers | Both wrestlers | Both, or one wrestler. |
| **Max height** (cm) | 3 | 0 to 50 |
| **Max speed** (cm/s) | 25 | 1 to 500 |
| **Min hold** (s) | 0.1: 6 frames at 60 fps, 3 at 30 fps | 0.01 to 5 (at least 2 frames) |
| **Max slide** (cm) | 10 | 0.5 to 500 |
| **Blend** (s) | 0.05: 3 frames at 60 fps, 2 at 30 fps | 0 to 1 |

The defaults suit the clips of the library: a planted foot there stays within 0.2 cm of the mat and moves at 0 to
15 cm/s, while a step leaves the mat by more than 3 cm within a few frames and moves at 40 cm/s or more. The line
under the fields states the rule in frames at the clip's rate, for example "At 60 fps: planted means within 3.0 cm of
the mat and slower than 25 cm/s for at least 6 frames". A change of a setting detects again while a list is shown.
The settings are kept in `motion-editor.footlock.v1` for all tabs.

**The list** has one row per range: a checkbox, the wrestler (A or B, with its colour), the limb, the frames, and how
far the limb slides now (the largest distance between two positions of its contact point in the range). The arrow
goes to the first frame of the range. A note under a row explains these cases:

- the range was cut around a contact of the same limb, which is named;
- a contact holds the whole range already: the row names it, and its checkbox is off and cannot be checked;
- the limb slides more than **Max slide** or turns more than 20° in the range, probably a step or a pivot: the
  checkbox is off but can be checked;
- a foot or knee lies deeper than **Max height** below the mat (a rolled foot of a wrestler lying down): the pin keeps
  the average height.

Every other range is checked. While a list is shown, the timeline has a row per wrestler and limb, for example
"Lock: L foot", under the rows of that wrestler. A checked range is an amber bar with its blends, an unchecked one an
amber outline and a held one a grey bar; a click on a bar checks or unchecks it. **Clear** removes the list and the
rows. After an edit of the timeline the list is out of date: its bars are dimmed, a note says so, and **Apply** waits
for **Detect**.

**Apply** creates one mat pin per checked range, as one undo step (Foot lock):

- the name is `Foot lock: <limb>` and the pin carries `footLock: true`;
- the pin holds at full weight from the first to the last frame of the range. Its blends in and out (**Blend**) lie
  outside the range; they are shortened at the ends of the clip and between two ranges of one limb;
- it sits at the average position of the limb over the range, flat on the mat. For a foot this is the ankle at its
  rest height (the sole on the mat) with the average yaw (Hold orientation on). For a knee it is the joint one shin
  radius above the mat, without orientation. A hand keeps its average height, but not lower than one hand radius,
  because the height of the wrist depends on how the hand is placed; it keeps its average orientation.

Each range is measured again at the moment of Apply. After Apply the list is detected again, so it shows the ranges
held by the new pins. The pins are ordinary mat pins: they are listed under GRIPS AND MAT PINS, can be edited there,
and are exported like any contact (`motion_metadata.json`, `contacts.csv`, the contact curves in Unreal).

**Existing contacts.** Foot lock never duplicates or fights a contact of the same wrestler and limb: a pin, or a grip
of that hand, enabled or not. A range is cut where such a contact acts (its blends included), with room for the
blends of both, so that no frame is under two of them. Pieces shorter than **Min hold** are dropped. Apply checks the
ranges again and skips, with the reason, a range that overlaps a contact or another range of the same call.

**Remove foot-lock pins (n)** deletes every pin with `footLock: true` or a name that starts with `Foot lock: `, as one
undo step (Foot lock removed). Pins made by hand stay. Mirror swaps the side words of the names (`Foot lock: Right
foot`) and keeps the flag.

Automation: `api.footLock` (see [Automation API](#automation-api)).

### Mat check and Push apart

**Mat check.** The validation has a problem type for body parts below the mat, `mat`. A part is reported on a frame
when its body volume goes more than 1.5 cm (times the rig scale) into the mat, the plane y = 0. The message gives the
depth, for example "left knee 9.0 cm below the mat". The volumes are spheres on the solved bones; their radii are the
body radii of the rig (the **Rig** tab), the radii that the intersection check uses:

| Part (`eff`) | Volume |
| --- | --- |
| `head` | The head radius, centred 9 cm above the head joint. |
| `chest`, `pelvis` | 0.8 × the torso radius, on the chest bone and on the pelvis. |
| `shoulder_l`, `shoulder_r` | The upper-arm radius, on the shoulder joint. |
| `elbow_l`, `elbow_r` | The forearm radius, on the elbow. |
| `hand_l`, `hand_r` | The hand radius on the wrist, and 0.75 × it on the knuckles (8 cm along the hand). |
| `knee_l`, `knee_r` | The shin radius, on the knee. |
| `foot_l`, `foot_r` | The heel (0.8 × the foot radius, below and behind the ankle) and the ball of the foot (the height of the ball joint in the rest pose, 2 to 6 cm). In the rest pose both touch the mat. |

The depth is the radius minus the height of the centre; for a hand or a foot the deeper sphere counts. The check
runs wherever the validation runs:

- the VALIDATION REPORT of Bake & Export, with one range per part as for the other types (orange rows);
- the ruler of the timeline, with orange marks;
- the VISIBLE ERRORS of the inspector and the status bar, for the frame on screen;
- the viewport, which marks each part below the mat on the frames where it occurs: an orange ring and disc on the
  mat where the volume crosses it, and a line from the part down to the mat;
- `api.validate`, `api.probe`, `api.sheet` and `validation` in `motion_metadata.json`.

The check works on the solved joint positions on the UI thread, after the solver (the solver itself is unchanged).
`tools/me.mjs check` lists the mat ranges but does not count them in its exit code (see
[Headless pipeline](#headless-pipeline)).

**Push apart and Lift.** Every intersection range of the VALIDATION REPORT has a **Push apart** button, and every
mat range a **Lift** button. One click adds an additive track to the wrestler that moves, as one undo step
("Push apart"), then bakes again so that the report shows the result:

| Setting of the track | Value |
| --- | --- |
| Name | `Push apart: <limb> <first>–<last>` (for example `Push apart: left shin 41–47`), or `Lift: <part> <first>–<last>` |
| Mode and target | Additive, with one target channel: the hand or foot target of the limb (`hand_l.pos`, `foot_r.pos`, ...), its elbow or knee direction (`hand_l.swivel`, `foot_r.swivel`), or the pelvis offset (`pelvis.pos`) |
| Keys | The offset on as few frames of the range as reproduce the needed offset on every frame |
| Weight curve | 0 outside the range and its ease; an ease in and out (ease in-out keys) of 0.1 s, longer for a large move so that the part moves at most about 1.5 m/s (at most 0.4 s); 100 % on the frames of the range |
| Note | What was moved, out of what, on which frames and through which channel |

The track can be seen, muted, changed or deleted in the Tracks tab like any other; Ctrl+Z removes it.

How the offset is found: on every frame of the range the channel is moved with the UI-thread solver until the
overlap is half the report threshold (an intersection), or until the volume just touches the mat (a part below the
mat). An intersection is pushed away from the opponent's segment, in the direction that separates the two segments
(blended with its average over the range; a segment within 25 cm of the mat is not pushed down); a part below the mat
is lifted straight up. The result is then solved with the track in place, and a frame still above 90 % of the
threshold (an intersection) or above half the tolerance (the mat) gets a key of its own. The range is cleared when no
frame of it is above the report threshold any more.

Which body moves, and through which channel:

1. Intersections: a limb before the torso or the head; a limb whose hand or foot no contact holds (no grip or pin of
   the hand, foot, elbow or knee on the frames) before a held one; then the smaller, more distal segment (hand,
   forearm, foot, shin, upper arm, thigh); then the wrestler who is not the driver of SOLVE PRIORITY. The channels
   of both limbs come before the pelvis. An upper arm or a thigh tries its elbow or knee direction first (the hand or
   foot stays where it is), the other limb segments their hand or foot target first.
2. Parts below the mat: a hand through its target; an elbow through the hand target or the elbow direction; a knee
   through the foot target or the knee direction; a foot through its target; the head, chest, pelvis and shoulders
   through the pelvis offset; the pelvis offset is the last choice for every part.
3. Of these, the first that clears the range without a new problem on the frames of the track is used; otherwise the
   one that clears the range with the fewest frames of new problems; otherwise the one that leaves the least overlap.
   The message of the fix gives the overlap or depth before and after, and says when the move adds other problems
   nearby (for example a lifted leg that now touches the opponent).

A range that no channel can improve (for example a limb that contacts hold on both sides) is left unchanged with a
message. Automation: `api.pushApart(rangeIndex, { mover, channel, dryRun })` and `api.matCheck(frame)` (see
[Automation API](#automation-api)).

### Motion Script: the Script panel (key S)

A Motion Script is the clip as readable text: one time block per key frame (`delay(<ms>)`), simultaneous moves joined by
`+`, values in each wrestler's own frame (forward, left, up in cm; angles in degrees), grips as `snapTo` / `release`,
markers as `mark('Bridge')`, a key that equals a game position as `pose(NEARFALL)`, tracks and driver groups as
`A.track('Lift the hips')...` and `A.driver('Twist')...`, and a closing `extras({...})` with the data the statements do not
show (the ids, by name, and the solved grip offsets). Compiling the decompiled script gives back the same project, exactly.
The language, its frames of reference, the standard movements, tracks and driver groups, the ids and the round-trip
guarantee are described in [`tools/MSCRIPT.md`](tools/MSCRIPT.md), which is generated from the schema of the language.

```js
A.hand_r.snapTo(B.elbow_r)
A.hand_r.push(-12, -8, 8, { ease: 'inOut', ms: 800 }) + A.pelvis.push(0, -0.08, 0.08, { ease: 'inOut', ms: 800 })
delay(500)
B.elbow_l.impulse(10, 9.5, -7.8, { settle: 300 })
A.stance('mid') ; A.circle(30) ; A.duck(16) ; A.penetrationStep() + B.sprawl()
A.track('Lift the hips', { mode: 'additive', weight: 80 }) ; A.track('Lift the hips').pelvis.to(0, 0, 4.5, { ease: 'inOut' })
A.driver('Twist').rotator('Twist', { bone: 'pelvis', range: [-60, 60] })
A.driver('Twist').assign('Twist', 'torso.rot', 'yaw', { scale: 0.6 }) ; A.driver('Twist').key('Twist', 40)
```

**The panel.** **S** (or the **Script** button of the viewport bar) docks the panel at the right edge of the viewport
column; the viewport gives up its width (drag the panel's left edge to resize it). It is a panel rather than a tenth tab,
so the tabs and their digit keys stay as they are.

- It shows the clip as a script and follows every change made elsewhere (keys, markers, undo and redo, Quick Load,
  timing). The change is merged into the text that is there (`editor/ext/mscript-merge.js`): your comments, empty lines,
  the order of the statements, `defaults({ ... })`, movement calls and the layout stay, and only the statements of the
  change are rewritten. A term that changed is replaced in place, a new term joins the statement of its neighbours, a new
  statement goes after the one before it, and a new time block between its neighbours. The comments the decompiler wrote
  itself (the block headers, the first lines) follow the new values. The caret and the scroll position stay.
  **Absolute** / **Relative** rewrites the statements (`to()` ↔ `push()`) the same way and keeps the rest.
- The merged text is checked every time: it must compile, and to the project exactly (`MScript.canon`). When it does
  not, because the text says the changed part in its own words (a movement call, a move with `{ ms }`, a `push()` in the
  absolute script), the time blocks of the changed frames are written anew and the status line says "blocks rewritten";
  when that does not pass either, the whole script is written anew and the comment lines at its top are kept. A clip of
  another name (Quick Load, Open) is always written anew. A comment behind a statement goes with the statement when the
  change deletes it; a change of data that only `extras(...)` shows (solved offsets, ids, the chain cards) rewrites
  `extras(...)` and leaves every line above it alone.
- Every state of the project keeps the text it had. Undo, redo and a click on a step of the History panel, from
  anywhere in the editor, show that text to the character. The texts are held in memory (the last 240 states, found by
  the canonical form of the project); nothing is written into the project, the library or an export, so a reload or
  another tab starts from the decompiled clip. To keep a commented script, save it as a file:
  `node tools/mscript.mjs decompile <clip>.motion.json --keep <old>.ms [--out <new>.ms]` merges a clip into a script
  file by the same rules and says how much of the file it kept.
- Typing recompiles 300 ms after the last key (Ctrl+Enter at once). A script without errors is applied as one undo step
  "Script" per burst of typing; while the script has an error the project is left as it is. New grips and mat pins are
  captured from the solved pose, and their solved offsets are added to `extras(...)`; the others keep their solved
  offsets. An edit of comments or layout alone changes nothing in the project and adds no undo step. The completion
  list stays closed inside a comment.
- **Undo in the panel** (Ctrl+Z; Ctrl+Y or Ctrl+Shift+Z) is one line of steps with the editor's history, in this order:
  (1) typing that is not applied yet (the script has an error, or the 300 ms have not passed) is taken back first, as a
  whole, to the last applied text, and the project is not touched; (2) then the edits of comments and layout made on this
  state of the project, one burst of typing at a time; (3) then the editor's steps, exactly as the arrows of the top bar
  take them, each with the text it had. Redo mirrors it, and brings back typing that step (1) took away as long as
  nothing was typed since. The caret returns to where the typing began (undo) or ended (redo). An undo made elsewhere
  shows the newest text of the state it reaches, so no edit of a comment is lost by it. Typing that is not applied yet
  stays in place when a change made elsewhere is merged around it; it is dropped when that change touches the same
  place or when undo, redo or Quick Load replace the text.
- The block at the playhead is highlighted; a click on a line number moves the playhead to that line's time.
- Completion lists, parameter hints (the current parameter in bold, with its unit, standard value and description) and
  tooltips come from the schema; see [Keyboard](#keyboard) for the keys.
- Errors, warnings, kinematic findings (speed and acceleration above human limits, calls shorter than their minimum, a limb
  lifting while it is the only support, moves clamped at joint limits) and the problems of the editor's validation are
  marked on the line that caused them: a dot in the gutter, a wavy underline, the message on hover, and a list under the
  code. The status line counts them.

**Standard movements.** `stepTo` (lift, travel and plant in 300 ms after a weight shift over the stance foot, ending in a mat
pin), `snapTo` (200 ms blend) and `release` (100 ms), and the movements `dashTo`, `hopTo`, `duck`, `face`, `retreat`,
`sidestep` / `shuffle`, `circle`, `stance`, `penetrationStep`, `sprawl`, `standUp` and `lunge` compile into ordinary keys and
mat pins; their standard durations and sizes are part of the schema and change with `defaults({ ... })` or per call.
The decompiler writes `stepTo` and the movements back as calls: it takes a candidate from the pattern of keys and mat
pins (the pins named `Step: ...`, the key frames of the pelvis), compiles it in the state the script has at that point
and keeps it only when the call gives exactly the keys and pins of the clip; anything else stays plain keys
(`--no-calls`: all of it). `defaults()` comes back for a value that several calls share, otherwise each call names its
own options; the body measures the calls were checked with are written into `extras.rigs`, and `compile` uses them.

**Command line and tests.**

```
node tools/mscript.mjs decompile <clip>.motion.json [--relative] [--no-calls] [--out <file>.ms]
node tools/mscript.mjs compile <script>.ms [--out <file>.motion.json] [--check]
node tools/mscript.mjs roundtrip <clip>.motion.json [...]
node tools/mscript.mjs poses | docs        rewrite editor/ext/mscript-poses.js | tools/MSCRIPT.md
node tools/tests/mscript_roundtrip.mjs [--all] [--no-editor]
```

On 2026-12-04 all 1,765 projects of `Branch/` decompile and compile back to the identical project, in the absolute and the
relative view (`mscript_roundtrip.mjs --all`); the solved poses of a sample of 10 are equal to 0.000 cm in the editor.
Three things hold besides:

- Tracks and driver groups are statements (a track's settings and keys, a group's primitives, assignments, script and
  keys), so they are edited in the script like the base keys; `extras` keeps as data only a track or group that no
  statement can write.
- No id depends on the position of a statement. A marker, notify, track, group or primitive takes the id written on its
  statement (`{ id }`, which the decompiler writes only where two of them have one name), else the id that `extras.ids`
  keeps under its name, else an id made from its name; a contact takes its entry of `extras.contacts` by signature. Deleting,
  inserting or moving a statement therefore changes no other id. Of two statements with one name and no `id`, the first in
  the script keeps the stored id.
- A script written by mscript 1.0 (ids listed by position, tracks and drivers as data in `extras`) compiles to the same
  project as before.

Examples are in `tools/mscript_examples/` (the first proposal in its own words, the same in the language's form, the
movements, steps and pins, tracks and driver groups, a library clip decompiled in both views, and in `legacy/` a script in
the form of 1.0 with the project it stands for).

**Kinematic limits.** The kinematic findings compare the targets the solver follows (hands, feet, pelvis, root) with
human limits: the speed from one frame to the next and the acceleration over 50 ms, in the wrestler's own frame (the
world, as long as the root is static, which it is in the whole library). Frames on which a grip or a mat pin holds the
part are left out. The limits depend on the kind of clip:

| Kind | Clips | Speed of the hand, foot, pelvis, root | Acceleration of the hand, foot, pelvis, root |
| --- | --- | --- | --- |
| `general` | Ordinary wrestling, standing and on the mat: ties, hand fighting, steps, rides, turns, escapes, holds. | 10, 10, 4, 4 m/s | 150, 150, 60, 60 m/s² |
| `throw` | A wrestler is thrown, lifted and returned, taken down, or drops to the mat (a shot, a sprawl, a sit-out). | 15, 15, 7, 7 m/s | 300, 300, 150, 150 m/s² |

The kind is, in this order: the option `kind` of `MScript.plausibility(project, map, { kind: 'throw' })`; the script's
statement `limits('throw')` or `limits('general')`, which the project keeps as its field `limits` and the decompiler
writes back; else it follows from the motion: `throw` when a pelvis target comes down by 25 % of the rest pelvis height
or more during the clip (23 cm male, 22 cm female), else `general`. The Script panel needs no setting for it. Each
finding names its limit and the kind, for example `B.pelvis moves at 8.1 m/s around frame 51, above the pelvis speed
limit of 7.0 m/s (throw limits: B's hips come down 83 cm).`

Measured on 2026-12-04 against the 1,765 projects of `Branch/` (883 male, 882 female; 1,168 `general`, 597 `throw`) with
`node tools/mscript_limits.mjs`; the columns p95, p99 and max are those of the largest value of each clip:

| Speed, m/s | Part | Projects | p95 | p99 | max | Old limit | Flagged before | New limit | Flagged now |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `general` | hand | 1168 | 7.0 | 12.2 | 14.3 | 6.0 | 118 (10.1 %) | 10.0 | 30 (2.6 %) |
| `general` | foot | 1168 | 9.2 | 10.6 | 14.7 | 5.0 | 318 (27.2 %) | 10.0 | 18 (1.5 %) |
| `general` | pelvis | 1168 | 3.1 | 3.5 | 4.2 | 3.0 | 65 (5.6 %) | 4.0 | 2 (0.2 %) |
| `general` | root | 124 | 0.0 | 0.0 | 0.0 | 3.0 | 0 (0.0 %) | 4.0 | 0 (0.0 %) |
| `throw` | hand | 597 | 14.6 | 19.8 | 21.0 | 6.0 | 251 (42.0 %) | 15.0 | 24 (4.0 %) |
| `throw` | foot | 597 | 16.5 | 18.9 | 25.8 | 5.0 | 406 (68.0 %) | 15.0 | 45 (7.5 %) |
| `throw` | pelvis | 597 | 8.2 | 11.5 | 12.6 | 3.0 | 320 (53.6 %) | 7.0 | 46 (7.7 %) |
| `throw` | root | 43 | 0.0 | 0.2 | 0.2 | 3.0 | 0 (0.0 %) | 7.0 | 0 (0.0 %) |

| Acceleration, m/s² | Part | Projects | p95 | p99 | max | Old limit | Flagged before | New limit | Flagged now |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `general` | hand | 1168 | 98 | 173 | 195 | 150 | 259 (22.2 %) | 150 | 18 (1.5 %) |
| `general` | foot | 1168 | 135 | 190 | 254 | 150 | 358 (30.7 %) | 150 | 34 (2.9 %) |
| `general` | pelvis | 1168 | 46 | 66 | 96 | 60 | 327 (28.0 %) | 60 | 20 (1.7 %) |
| `general` | root | 124 | 0 | 0 | 0 | 60 | 0 (0.0 %) | 60 | 0 (0.0 %) |
| `throw` | hand | 597 | 235 | 341 | 369 | 150 | 311 (52.1 %) | 300 | 20 (3.4 %) |
| `throw` | foot | 597 | 254 | 312 | 599 | 150 | 428 (71.7 %) | 300 | 6 (1.0 %) |
| `throw` | pelvis | 597 | 131 | 175 | 225 | 60 | 453 (75.9 %) | 150 | 28 (4.7 %) |
| `throw` | root | 43 | 0 | 0 | 0 | 60 | 0 (0.0 %) | 150 | 0 (0.0 %) |

The acceleration columns p95, p99 and max are over 50 ms; "Flagged before" counts the acceleration from one frame to
the next, the measure until then, whose p95 is 239 / 310 / 113 m/s² (`general`: hand / foot / pelvis) and
635 / 543 / 264 m/s² (`throw`).

| Projects above a limit | Projects | Before: speed | Before: acceleration | Before: either | Now: speed | Now: acceleration | Now: either |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `general` | 1168 | 410 (35.1 %) | 534 (45.7 %) | 597 (51.1 %) | 44 (3.8 %) | 60 (5.1 %) | 80 (6.8 %) |
| `throw` | 597 | 459 (76.9 %) | 497 (83.2 %) | 505 (84.6 %) | 83 (13.9 %) | 48 (8.0 %) | 83 (13.9 %) |
| all | 1765 | 869 (49.2 %) | 1031 (58.4 %) | 1102 (62.4 %) | 127 (7.2 %) | 108 (6.1 %) | 163 (9.2 %) |

- **Before:** one set for every clip (hand 6, foot 5, pelvis and root 3 m/s; 150 and 60 m/s² from one frame to the
  next) flagged 62.4 % of the library, and 2.4 % of the game's own clips (`Game originals`, none now).
- **The values are human figures**, each checked to lie at or above the 90th percentile of its kind. `general`: a hand
  as fast as a punch and a foot as fast as a sprinter's (10 m/s), hips as fast as a hard shot (4 m/s), the acceleration
  of a punch (150 m/s²) and of a sprint start (60 m/s²). `throw`: the whipping limbs of a thrown body (15 m/s), hips
  that fall from a lift with the thrower's drive (7 m/s; a free fall from 1.5 m reaches 5.4 m/s), and a stop on the mat
  within the 50 ms (300 and 150 m/s²).
- **The measure.** The fast clips are fast over several frames (over 3 frames the speed is 0.93 of the one-frame speed,
  median) and by the limb's own motion (0.92 of it relative to the pelvis), so the speed is measured as before; a jump
  of one frame is still found (30 cm in a frame is 18 m/s). The acceleration from one frame to the next measured the
  timing of the keys instead: 86 % of its peaks above the old limits sat on a key frame, where an ease starts or ends
  and the velocity steps. Over 50 ms the old acceleration limits fit ordinary wrestling as they are, so their values
  stay and the measure changed (`accelMs: 0` gives the one-frame measure back).
- **What is still flagged** is 42 techniques (163 projects with their sides, mirror images and sexes). The 177 speed
  findings are authored key distances: 18 to 142 cm (median 77) between two keys 4 to 8 frames apart, 11 of them 2
  frames apart (the hips in Drive Opponent Fail of the Fireman's scrap, a foot in Reversal Fail and Knee Snatch Fail);
  none is a one-frame jump or a moving root. They are the throws of the first set (Back-step throw: feet 25.8, hips
  12.6 m/s; Headlock, Arm Throw, Hip Toss, Fireman's carry: a hand at 18 to 21, the feet at 18 to 19 m/s), Reverse Lift
  Success (the hips fall 105 cm in 0.13 s; a free fall takes 0.46 s), the Greco scraps and the late cradles; under
  `general` mostly a hand that starts a Near-Pin clip 37 to 78 cm from its grip (measured on the two frames before the
  grip holds it) and the kicked feet of the cradle escapes. `node tools/mscript_limits.mjs --top 40` lists them. They
  are retimed, or the limits are raised: the 99th percentiles (13 / 11 / 4 m/s `general`, 20 / 19 / 12 m/s `throw`)
  would flag 1.5 % by speed, and are no human figures.

**The designer judges the final values.** They are the constant `LIMITS` of `editor/ext/mscript-core.js`: `speed` and
`accel` (the kind `general`, in cm/s and cm/s²), `kinds.throw`, `accelMs` and `drop`. One clip is set with
`limits('throw')` in its script (`defaults()` sets durations and sizes, not limits). After a change of the constant run
`node tools/mscript_limits.mjs` (the tables above with `--md`, the worst clips with `--top`, the breakdown by what
`entry.json` records with `--by family|series|from|kind`, every measurement with `--json`), `node tools/mscript.mjs docs`
and `node tools/tests/mscript_limits.mjs`.

### Joints and the transform gizmo

Every joint of both wrestlers, from the hands and feet up to and including the torso, can be selected and moved with the
gizmo of the viewport. Besides the eight controls of 1.0 (Root, Pelvis, Chest, Head, Left and Right Hand at the wrist,
Left and Right Foot at the ankle), the joints are:

| Joint | Bone (mannequin and game characters) | Belongs to the control |
| --- | --- | --- |
| Spine 1, Spine 2, Spine 3 | `spine_01` to `spine_03` (every bone of the rig's spine; the last one is the chest bone) | Chest |
| Neck | `neck_01` | Head |
| Left / Right Clavicle, Shoulder, Elbow | `clavicle_l`, `upperarm_l`, `lowerarm_l` (and `_r`) | Left / Right Hand (the arm) |
| Left / Right Hip, Knee, Toes | `thigh_l`, `calf_l`, `ball_l` (and `_r`) | Left / Right Foot (the leg) |

**Selecting.**

- In the viewport each joint of the selected wrestler has a small sphere (2 cm). The joints of the other wrestler appear
  while the pointer is over it (within 28 px of its bones on screen), so the view is not cluttered. A click within 10 px of
  a joint selects it; a handle of the 1.0 controls under the pointer whose centre is nearer wins. A click on a body selects
  the joint or control of that wrestler nearest to the point clicked. The selected joint is drawn in the selection
  colour, with its name above it. The **Controls** switch of the viewport bar shows and hides the joint handles with the
  other handles; **Paths** is unchanged (it shows the path of the control that owns the joint).
- The SCENE tree lists the joints of each wrestler with their bone names: Spine 1 to 3 before Chest, Neck before Head,
  clavicle, shoulder and elbow before each hand, hip and knee before each foot and the toes after it.
- A selected joint keeps the control it belongs to as the selected control, so the inspector shows that control
  (Target, Wrist, Elbow Swivel, Shoulder Raise for an arm joint), titled with the joint's name. **FK BONES** shows the
  joint's bone, and a section **JOINT** says what Rotate and Move do on this frame, and why a drag would be refused.
- K keys the control the joint belongs to and the joint's `fk.<bone>.rot` (when the gizmo writes it or it holds data),
  as one step.

**What a drag writes.** A limb is in FK on a frame when its IK ↔ FK blend is 100 there, and in IK otherwise. A hand or
foot is *held* when an enabled grip or mat pin of it acts on the frame.

| Joint | Rotate | Move (translate) |
| --- | --- | --- |
| Spine 1–3, Neck, Clavicle | `fk.<bone>.rot`. These are trunk bones, turned before the limbs are solved, so hands and feet stay on their targets. | Not offered: the rotate gizmo shows, as for Chest and Head. |
| Shoulder, IK | The whole arm turns about the shoulder: `hand_<s>.pos` and `hand_<s>.swivel` are set so that elbow and wrist are their start positions turned about the shoulder (the hand keeps its angle to the forearm). Hand held: `hand_<s>.swivel` only, the part of the turn about the shoulder–wrist line. | The clavicle turns (`fk.clavicle_<s>.rot`) so that the shoulder moves toward the pointer at the clavicle's length; in IK the hand stays on its target. |
| Elbow, IK | Bends: the target turns about the elbow and the swivel keeps the elbow where it is (the upper arm does not move). Hand held: refused. | The shoulder stays; the elbow goes toward the pointer at the upper-arm length and the arm turns about the shoulder with it (target and swivel). Hand held: `hand_<s>.swivel` only; the elbow moves round the shoulder–wrist line toward the pointer. |
| Hip, IK | As the shoulder, with `foot_<s>.pos` and `foot_<s>.swivel`. The foot is carried by the shin, about all three axes: `foot_<s>.yaw` takes the part of the turn about the vertical and `fk.foot_<s>.rot` the pitch and the roll, so the foot keeps the rotation it had to the shin; the heel lift keeps its value. Foot held: the swivel only, and the foot does not turn. | The pelvis moves by the drag (`pelvis.pos`): both hips; the feet stay on their targets. |
| Knee, IK | As the elbow; the foot is carried by the shin as for the hip. Foot held: refused. | As the elbow; the foot is carried as for the hip. |
| Foot, IK | All three axes, so that the foot bone turns by the turn of the ring: `foot_<s>.yaw` takes the turn about the vertical, `foot_<s>.roll` (the heel lift, about the ball) the pitch within its range of −30° to 90°, and `fk.foot_<s>.rot` the rest: the roll about the length of the foot and a pitch beyond that range. Foot held by a contact that keeps its yaw (a mat pin): `fk.foot_<s>.rot` alone, about the ankle, which stays on the pin. | The IK target (`foot_<s>.pos`), as in 1.0. |
| Toes | `fk.ball_<s>.rot` | Not offered. |
| Shoulder, Elbow, Hip, Knee of a limb in FK | `fk.<bone>.rot`. Hand or foot held: refused. | Elbow and knee: `fk.upperarm_<s>.rot` / `fk.thigh_<s>.rot` turns so that the joint goes toward the pointer (held: refused). Shoulder and hip: as in IK. |
| Hand, Foot of a limb in FK | `fk.hand_<s>.rot` / `fk.foot_<s>.rot` (the wrist and foot channels do not act in pure FK). The handle of such a hand sits on the hand, not on its unused IK target. | The IK target, as before. |
| Root, Pelvis, Chest, Head; Hand in IK | The controls of 1.0, unchanged (`root.yaw`, `pelvis.rot`, `torso.rot`, `head.rot`, the wrist). | Unchanged (`root.pos`, `pelvis.pos`, the hand target). |

An elbow or knee held by a contact of its own refuses every drag of the shoulder, elbow, hip or knee of that limb. A
refused drag writes nothing; a message says why, and the label of the joint says "refused" while the pointer is held.

**The foot: three axes.** The solver gives the foot of a leg in IK the orientation Ry(yaw) · Rx(heel lift), whatever
the shin does, and turns the heel lift about the ball of the foot. Two channels cannot hold a third axis, so the rest
of a foot's rotation is stored in `fk.foot_<s>.rot`, the three-axis FK rotation of the foot bone
([Three-axis FK and the IK/FK blend](#three-axis-fk-and-the-ikfk-blend)). The solver applies it to the solved foot,
about the ankle; the toes are carried, and the ankle stays on its target.

- This channel was chosen over new foot channels in the solver because it already exists: mirror, the clip library,
  Quick Load, Insert, retiming, the FBX round trip, Motion Script and every exporter carry it, and the solver is
  unchanged. A clip without `fk.foot_<s>.rot` solves, bakes and exports exactly as before, and the channel at
  `[0, 0, 0]` changes nothing. Two things could have spoken against it and do not: the heel lift turns about the
  ball and the FK rotation about the ankle, but the FK value is measured on the solved frame, so the foot bone ends
  where the ring asks whichever channel takes which part; and a pin holds the yaw of a foot, but the FK rotation acts
  on top of the pin and leaves the ankle on it.
- A ring drag of the Foot. With B the orientation that yaw and heel lift give the foot at the press and q the turn of
  the ring, the Euler angles (order Y, X, Z) of q · B give the new yaw (Y) and heel lift (X), as changes from the press;
  the heel lift stops at its limits. The frame is then solved with these values and
  e(v′) = e(v) · W₁⁻¹ q W₀ gives the new `fk.foot_<s>.rot` (W₀ the world rotation of the foot bone at the press, W₁ the
  one solved now). The foot bone therefore ends at q · W₀ whatever limits the two stock channels. For a foot flat on
  the mat the Y ring is the Foot Yaw alone and the X ring the Heel Lift alone, as in 1.0, and the Z ring is
  `fk.foot_<s>.rot` alone. The heel lift turns about the ball, so a pitch moves the ankle and leaves the ball; the FK
  rotation turns about the ankle.
- A hip or knee turn (and a knee moved with the arrows). The foot yaw changes by the part of the turn about the
  vertical (the twist of the turn about Y). The frame is solved, and `fk.foot_<s>.rot` is set by the same formula with
  q the turn the shin made in the solve, so the foot keeps the rotation it had to the shin. If the knee cannot reach
  its side with that yaw (the solver aims the knee by the foot yaw, and the knee swivel stops at ±120°), the yaw
  follows the forward direction of the foot instead, the rule before the foot had its third axis.
- `fk.foot_<s>.rot` is not written while the other channels of a drag hold the turn within 0.002°: a turn of a flat
  foot about the vertical, or of a leg about the vertical, adds no FK channel.
- The formula is exact in IK, in FK and in an IK ↔ FK blend, because the FK rotation of a bone is applied last and
  about the bone's own axes. Of the two Euler triples of the result the one nearer to the value at the press is stored.
- The **JOINT** section is shown for a selected Foot as well, and **FK BONES** shows the foot bone when a Foot is
  selected (another bone can then be chosen). K with a Foot, or with a joint of its leg, also keys `fk.foot_<s>.rot`
  when it holds data.

How the values are found:

- `fk.<bone>.rot` for a world turn q of the gizmo: e(v′) = e(v) · W⁻¹ q W, with W the world rotation of the bone at the
  press and e() the Euler angles of the editor (order Y, X, Z). This is exact for trunk bones and for limb bones in
  pure IK or pure FK (`editor/solver-ext.js`).
- A target moves exactly with the drag (a hand target is the root position plus the root yaw applied to `hand_<s>.pos`).
  The swivel, and for a foot that turns its target, are found by solving the frame on the UI thread and correcting by what
  is measured, until the elbow or knee is on the wanted side within 0.0001° and the wrist or ankle on its place within
  0.001 mm (two solves per pointer move, at most six). The elbow swivel wraps at ±180°; the knee swivel stops at ±120°.
- Every drag follows the Auto Key rules of the editor: before anything is written, each channel of the drag is checked;
  with Auto Key on or a key on the frame the frame is keyed, without keys the rest value changes, and a channel that is
  animated and has no key on the frame refuses the drag with a message. Three channels are left as they are instead:
  the foot yaw and the `fk.foot_<s>.rot` of a hip or knee drag (the foot then turns about the vertical only, or not at
  all), and the foot yaw and heel lift of a Foot drag (`fk.foot_<s>.rot` then takes their part; if that channel cannot
  be written the Foot drag is refused). One drag is one undo step "Joint"; a press without a move writes nothing.

**The gizmo: Translate and Rotate.** Two icon toggles float in the lower-left corner of the viewport: **Translate**
(three arrows) and **Rotate** (three rings). ("Lower left panel" is read as this corner of the viewport, not the lower part
of the left side panel.)

- Either one or both can be on. With both on the gizmo is combined, like the combined transform widget of Unreal: the
  arrows and the rings around the same centre, the rings 1.45 times larger so that they lie outside the arrows. The
  pointer decides: over an arrow, a plane square or the centre the drag translates, over a ring it rotates (the
  translate handles win where both are).
- They can never both be off: turning off the only one that is on switches to the other one.
- W shows translate only and E rotate only, as before; Shift+W and Shift+E add or remove translate or rotate. The move and
  rotate buttons of the viewport bar do what W and E do and show the modes that are on.
- The choice is kept in this browser (`motion-editor.gizmo.v1`).
- X is red, Y green and Z blue. The arrows are on the world axes; the rings of a joint turn about the bone's own axes,
  those of a control about the axes the control had in 1.0.
- An element without the chosen mode shows the mode it has: Chest, Head, the spine bones, the neck, the clavicles and
  the toes only rotate. The Root shows its arrows and its ring about the vertical only, while Root Travel is shown.

Automation: `api.joints` (see [Automation API](#automation-api)).

## From 1.1, still present

**Markers and branch boundaries.**

- A marker names a frame and is drawn as a flag on the ruler. Drag a flag to move it; a double-click asks for a new
  name.
- There are three kinds: Marker, Branch boundary and Event. M or **Marker** in the transport bar adds a marker named
  "Marker N" at the playhead.
- Shift+M or **Boundary** adds a branch boundary, named "Follow-through". On both wrestlers it keys every stock
  control except Body Follow, plus the FK and IK/FK channels that the wrestler already uses, at the playhead, then
  marks the frame. The ruler shows the phases on each side as coloured bands.
- [ and ] jump to the previous and next marker.

Markers are saved in projects and library clips and follow Quick Load and Insert. They follow a timing change with
**Keep duration** or **Retime motion to fit** ([Clip timing](#clip-timing)). They are written to
`motion_metadata.json` as `markers` and `phases`.

**Mirror and clone** (Markers & Notifies, CLIP TOOLS).

- **Mirror left ↔ right** reflects the whole clip: both wrestlers, their placement and facing, every key, grip, mat
  pin and body-follow driver, and the 1.2 data (FK, tracks, notifies, drivers). Mirroring twice restores the
  project exactly.
- Name swapping is limited. Mirror swaps the whole words left and right (in lower case, capitalised or upper case)
  and a capital L or R that stands alone or is bounded by `_`, `-`, a space or a parenthesis (`FootPlant_L`). It
  swaps them in the names of the clip, contacts, tracks, notifies and driver groups. Marker names are not changed.
- **Save mirrored copy** keeps the current clip in the library and continues on its mirror image.
- **Clone clip…** keeps the current clip in the library and continues on a renamed copy.
- **Clone to new tab** opens a second editor tab on a copy of the timeline.

**Shared clipboard** (SHARED CLIPBOARD (ALL TABS); localStorage `motion-editor.clipboard.v1`). Key times are
converted to the receiving frame rate and distances to the receiving rig scale.

| What | Copy | Paste |
| --- | --- | --- |
| Selected keys (values, timing and ease) | Ctrl+C, **Copy selected keys** | Ctrl+V or **Paste keys at playhead** (each key onto its own wrestler); Ctrl+Shift+V onto the selected wrestler |
| The frame of both wrestlers | Ctrl+Shift+C, **Copy frame, both wrestlers** | Ctrl+V at the playhead |
| Markers | **Copy markers** | **Paste** (same frames) or **Paste at playhead** |
| Grips and mat pins | **Copy contacts**, **Copy selected** | **Paste contacts** |
| Notifies | **Copy notifies**, **Copy selected** | **Paste**, **Paste at playhead** |

The path type (Spline or Linear) belongs to the whole channel, so a paste of keys leaves it as it is. A paste that
reaches past the last frame extends the timeline. When the browser refuses to store a copy of keys, a frame,
markers or contacts (a full storage), a warning appears, the message of the copy ends with "(this tab only)", and
Ctrl+V and **Paste** in this tab use that copy until a newer one is made.

## Keyboard

Every shortcut is ignored while the focus is in a text field, a number field, a select, a contenteditable element
or a window marked `data-own-keys`, such as the script window (`EXT12.isTypingTarget`). Ctrl stands for Ctrl or Cmd.

| Key | Where | Action |
| --- | --- | --- |
| Space | anywhere | Play / pause |
| Left / Right | anywhere | Previous / next frame (Shift: 10 frames) |
| Home / End | anywhere | First / last frame |
| `,` / `.` | anywhere | Previous / next key of the selected control (of any control when it has none) |
| `[` / `]` | anywhere | Previous / next marker |
| 1 to 9 | anywhere | Switch tab |
| K | anywhere | Key the selected control, or the active track's targets; with a joint selected, the control it belongs to and the joint's FK rotation |
| Shift+K | anywhere | Key the whole pose: every stock control except Body Follow, plus the FK and IK/FK channels in use |
| K / Shift+K | Drivers tab | Key or unkey the selected primitive / key its group |
| Delete, Backspace | anywhere | Delete the selected keys |
| Delete, Backspace | TRACKS row, or Tracks tab | Delete the selected track keys, else the pose selection range |
| Delete, Backspace | NOTIFIES row | Delete the selected notify |
| Delete, Backspace | WINDOWS row | Delete the selected sweet spot, or the selected window with its sweet spots |
| W / E | anywhere | Gizmo: translate only / rotate only (the **Translate** and **Rotate** toggles of the viewport) |
| Shift+W / Shift+E | anywhere | Gizmo: add or remove translate / rotate; removing the only mode that is on switches to the other one |
| W / E | Place mode | Place gizmo: move / rotate |
| P | Drivers tab, or Place mode | Start or end Place mode |
| F | anywhere | Frame both wrestlers |
| M / Shift+M | anywhere | Add a marker / a branch boundary |
| N / Shift+N | anywhere | Add a notify / a notify state of 10 frames |
| H | anywhere | Open or close the History panel |
| S | anywhere | Open or close the Script panel |
| Ctrl+Space | Script panel | Open the completion list |
| Up / Down | Script panel, completion list open | Move in the list |
| Tab, Enter | Script panel, completion list open | Accept the completion |
| Esc | Script panel | Close the completion list; then hide the parameter hint |
| Tab | Script panel, no list open | Insert two spaces |
| Ctrl+Enter | Script panel | Compile and apply now (otherwise 300 ms after the last key) |
| Ctrl+Z | Script panel | Undo: first the typing that is not applied yet, then the edits of comments and layout of this state, then the editor's steps, each with the text it had ([the panel](#motion-script-the-script-panel-key-s)) |
| Ctrl+Y, Ctrl+Shift+Z | Script panel | Redo, the mirror of Ctrl+Z |
| Click on a line number | Script panel | Move the playhead to the time of that line |
| Ctrl+Z | anywhere | Undo |
| Ctrl+Shift+Z, Ctrl+Y | anywhere | Redo |
| Ctrl+S | anywhere | Download the project file |
| Ctrl+C | anywhere | Copy the selected keys (shared clipboard) |
| Ctrl+V | anywhere | Paste the copied keys at the playhead (into the active track for the channels it targets) |
| Ctrl+Shift+V | anywhere | Paste the copied keys onto the selected wrestler |
| Ctrl+Shift+C | anywhere | Copy the frame of both wrestlers |
| Ctrl+C | TRACKS row | Copy the pose selection to the pose clipboard; without a range, the frames of the selected track keys |
| Ctrl+X | TRACKS row, or Tracks tab with a range | Cut |
| Ctrl+V | TRACKS row | Merge, when the pose clipboard holds the newest copy |
| Ctrl+Shift+V | TRACKS row, or Tracks tab | Merge, when the pose clipboard holds the newest copy |
| Alt+V / Alt+Shift+V | anywhere | Overlay / Blend; Paste as new track |
| Ctrl+C / Ctrl+V | NOTIFIES row | Copy the selected notify / paste at the playhead |
| Ctrl+Enter, Ctrl+S | script window | Run the script |
| Esc | during a timeline drag | Cancel the drag: on the NOTIFIES, WINDOWS, TRACKS, Drivers and FK rows, a base key drag, a box selection or a contact drag |
| Esc | anywhere else | Discard an unconfirmed edit (draft); then close the History panel |
| Esc | dragging a primitive, Place mode | Cancel the primitive drag or the Place drag; else end Place mode |
| Esc | dragging the floor anchor | Cancel the drag: Root Travel and the contact pins are as before |
| Esc | NOTIFIES row | Clear the notify selection |
| Esc | WINDOWS row | Clear the selection of a window or sweet spot |
| Esc | Clip timing panel open | Close the panel without applying |
| Enter | Clip timing panel | Apply |
| Up / Down | Clip timing field | Step the frame rate, the frames or the duration (by one frame) |
| Shift / Ctrl while dragging a primitive | viewport | Fine movement / snap |
| Ctrl, Cmd or Alt + wheel | timeline, Curves tab | Zoom the time axis (Curves: Shift + wheel pans, plain wheel zooms the value axis). The step follows the wheel distance: about 7 % per notch of a mouse wheel, smaller for trackpad events, at most 15 % per event; with Shift as well, a fine step of about 2.5 % per notch |
| Ctrl while dragging the floor anchor | viewport | Steps of 5 cm or 5° |
| Alt at the press on the floor anchor | viewport | Move or turn the whole clip of the wrestler |
| Ctrl+click | clip list entry | Append a card to the chain drawer (and open it) |
| Esc | chain preview | Stop the preview |
| Space | chain preview | Pause / continue the preview (the timeline does not play) |
| Left / Right | chain preview | Previous / next frame of the preview, across the seams (Shift: 10 frames) |
| Esc | dragging an entry or a card of the chain | Cancel the drag |
| Esc | context menu of a card | Close the menu |
| Esc | hint panel of a seam | Close the panel |

These rules apply to the table:

- **One selection.** The timeline holds one selection at a time: base keys, a contact, a notify, track keys or the
  pose range of the Tracks tab, or a key of another lane. A new selection drops the previous one, so Delete, Ctrl+C
  and Ctrl+X act on the selection made last.
- **Newest clipboard.** Ctrl+V and Ctrl+Shift+V paste whichever clipboard holds the newest copy: the key clipboard
  (Ctrl+C on base keys, Ctrl+Shift+C) or the pose clipboard (Ctrl+C on a TRACKS row). Ctrl+V merges the pose copy
  only on a TRACKS row; Ctrl+Shift+V merges it on a TRACKS row and in the Tracks tab.
- "TRACKS row" and "NOTIFIES row" mean that the last press on the timeline was on such a row and the timeline has
  the focus. "WINDOWS row" means that the last press on the timeline took a window or a sweet spot of such a row, or
  added one with a double-click.
- **Alt.** A key pressed with Alt does only what an Alt shortcut defines: Alt+V and Alt+Shift+V, Alt+drag and
  Alt+click on a TRACKS row, and Alt+drag of the floor anchor. Alt+digit and Alt+arrow do nothing.
- **Held keys.** Auto-repeat does not repeat N, Shift+N, Alt+V, Alt+Shift+V, or Delete, Ctrl+X and Merge on the
  TRACKS rows.
- Esc does not cancel a gizmo drag or a marker drag.

## Automation API

`window.__editor.api` is available in every tab. The calls marked async return a Promise; the others return their
result directly. Bake, validate and export run on the UI thread.

| Group | Calls |
| --- | --- |
| Identity | `version` ("1.2.0"), `tab` (tab id) |
| Project | `project()`, `await setProject(p, { frame })`, `applyClip(clip, { fps, resolve, take })` (Quick Load, then resolves `auto` contacts), `saveToLibrary(name)` |
| Timing | `timing()`, `setTiming({ fps, frames, duration, keep, fit })`, `setFps(fps)`, `setFps(fps, { rescale: true })` |
| Characters | `await loadCharacter(url, which = "both", name)`, `rigInfo(ci)`; the global `MotionEditorClipList`: `sourceScale(clip, ci)` (the rig scale a clip of a project file is read at, from its `models`), `rememberRigs()` (the scales known in this browser, by file name) |
| Solve and export | `probe(frame)` (world joint positions and problems), `validate({ step })`, `resolveContacts()`, `await exportClip({ step, fbx, glb, rootMotion, space, embed })`, `sheet({ frames, views, cellW, span, overlay, title, cols })` (PNG data URL; views `profile`, `profileR`, `top`, `end`, `endB`, `persp`) |
| 1.1 tools | `mirror({ keepOriginal })`, `mirrorProject(p, { rename })`, `clone(name)`, `addMarker(f, name, kind)`, `markBoundary(f, name)`, `phases()` |
| History | `history()`, `undo()`, `redo()`, `historyGoto(i)`, `await autosaves()`, `await restoreAutosave(id)`, `await checkpoint(reason)` |
| Notifies | `notifies()`, `addNotify(fields)`, `updateNotify(id, fields)`, `removeNotify(id)`, `copyNotifies({ selectedOnly })`, `pasteNotifies({ atPlayhead })`, `notifiesDoc(step)` (the sidecar) |
| Response windows | `windows.list()`, `windows.add(ci, frame, frames, { spot, select })`, `windows.addSpot(id, frame)`, `windows.update(id, { f, dur })`, `windows.remove(id)`, `windows.select(id)`, `windows.selected()`, `windows.rows()` |
| FBX | `fbxRoundTrip()` |
| Drivers | `trustScripts(on)`; `drivers.groups()`, `status(gid)`, `storage(gid)`, `clearStorage(gid)`, `presets()`, `addPreset(id, ci)`, `addGroup(ci, fields)`, `addPrimitive(gid, type, fields)`, `setScript(gid, text)`, `setValue(gid, pid, v)`, `value(gid, pid, f)`, `run()`, `trusted()`, `select(gid, pid)`, `openScript(gid)`, `closeScript()` |
| Tracks | `tracks.list`, `add`, `update`, `duplicate`, `remove`, `move`, `setActive`, `active`, `keyWeight`; `select`, `selection`, `selectionInfo`; `copy`, `cut`, `delete`, `deleteRange`, `clone`, `merge`, `overlay`, `pasteTrack`, `clipboard`, `clearClipboard`, `paste`; `keys.select`, `keys.selected`, `keys.move`, `keys.remove`; `layerValue`, `ownValue`, `channelKind`, `regionOf`, `state` |
| Mat check and Push apart | `matCheck(frame)`, `pushApart(rangeIndex, { mover, channel, dryRun })` |
| Foot lock | `footLock.detect(opts)`, `proposals()`, `check(id, on)`, `apply(ranges)`, `remove()`, `pins()`, `settings(patch)`, `clear()`, `stale()`, `isFootLock(contact)` |
| Floor anchor | `anchor.move(ci, { dx, dz, dyaw, clip, repin })`, `anchor.begin(ci, { kind, clip, repin })`, `anchor.drag({ dx, dz, dyaw, repin })`, `anchor.end({ repin })`, `anchor.cancel()`, `anchor.state()`, `anchor.info(ci)`, `anchor.show(on)`, `anchor.shown` |
| Script | `script.open(on)`, `close()`, `isOpen()`, `text()`, `setText(text, { apply })`, `render()`, `view(mode)`, `markers()`, `validate()`, `state()` (the Script panel; the language itself is the global `MScript`: `compile`, `decompile`, `canon`, `complete`, `signature`, `hover`, see `tools/MSCRIPT.md`) |
| Chain | `chain.entries()`, `set(list)`, `add(list, at)`, `remove(card)`, `move(card, to)`, `clear()`, `loop(on)`, `drawer({ open, height })`, `await returnToList(card)`; `await preview({ from, loop, paused })`, `stop()`, `pause(on)`, `seek(seconds)`, `seek({ step, frame })`, `step(frames)`, `state()`, `shown()`; `seams()`, `await measure()`, `hints(on)`, `await seamView(card)`, `outline()`; `stored()` (the cards as the project holds them, each clip with its size in place of its data; `null` without cards). `set`, `add`, `remove`, `move`, `clear` and `returnToList` are each one undo step. The cards themselves are `api.project().chain`; `state().chain[]` also has `clip` (the key of its clip), `folder` and `missing`, and `state().cards[]` has `missing` |
| Joints and gizmo | `joints.list(ci)`, `select(ci, joint)`, `selected()`, `rule(ci, joint, mode)`, `rotate(ci, joint, { axis, deg, quat, space })`, `translate(ci, joint, [dx, dy, dz])`, `lastDrag()`; `modes()`, `setModes({ translate, rotate })`, `toggle(mode)`, `gizmo()`, `gizmoPoint(mode, axis)`, `hit(x, y)`, `pick(x, y)`, `shown()`, `hover()` |

The timing calls work as follows:

| Call | Result |
| --- | --- |
| `timing()` | `{ fps, frames, lastFrame, duration }`; `frames` = `lastFrame` + 1, `duration` = `lastFrame` / `fps`. |
| `setTiming({ fps, frames, duration, keep, fit })` | Applies the change as **Apply** does, as one undo step "timing". Every field is optional; `frames` and `duration` are alternatives. `keep` is `"duration"` (default) or `"frames"`; `fit` is `"extend"` (default) or `"retime"`. Returns `{ ok: true, fps, frames, lastFrame, duration, merged, scale, snapped, changed, outside }` or `{ ok: false, error }`. A request without a change returns `changed: false` and adds no step. |
| `setFps(fps)` | Unchanged from 1.1: sets the frame rate and moves nothing (undo step "Settings"). |
| `setFps(fps, { rescale: true })` | As `setTiming({ fps, keep: "duration" })`; returns the frame rate and throws a `RangeError` for an invalid one. |

The calls of the mat check and Push apart work as follows:

| Call | Result |
| --- | --- |
| `validate({ step })` | As in 1.1; `ranges` and `byType` include the type `mat` (`eff` is the part, `value` the depth in cm). |
| `matCheck(frame)` | Solves the frame and returns `{ frame, tolerance, parts }`: for every part of every wrestler `{ char, eff, label, depth, y, r, tolerance, reported }` (depth in cm, negative above the mat; `y` and `r` of the deeper volume). |
| `pushApart(rangeIndex, opts)` | What the button of range `rangeIndex` of the report does (the index into `validate().ranges`; the last bake is used when it is current, otherwise every frame is validated first), without the bake afterwards. `mover` (a wrestler id or index) chooses the wrestler of an intersection that moves, `channel` the channel, and `dryRun: true` works the track out without adding it. Returns `{ ok: true, track, name, char, channel, part, kind, frames, ease, keys, before, after, threshold, clear, stillReported, newProblems, newProblemFrames }` (depths in cm; `clear`: no frame of the range is above the report threshold; `newProblemFrames`: frames of the track on which the validation reports a problem it did not report before) or `{ ok: false, error }`. |

For extensions, `window.MotionEditorMatCheck` has `pushApart(range, opts)` (a range object of the report, as
`MotionEditor.internals.Ou` makes them), `pushApartIndex(i, opts)`, `currentRanges()`, `matCheck(frame)`,
`volumes(ci)` (the volumes of a wrestler), `fixButton(range)` and the constants `TOLERANCE`, `EASE_S`, `AIM` and
`ACCEPT`.

The foot-lock calls work as follows ([Foot lock](#foot-lock-tab-4)):

| Call | Result |
| --- | --- |
| `footLock.detect(opts)` | Detects as **Detect** does and shows the list. `opts` changes the settings first (and keeps them): `feet`, `knees`, `hands` (booleans), `who` (`"both"` or a wrestler id), `height`, `speed`, `hold`, `maxSlide`, `blend`. Returns `{ fps, frames, ms, hold, blend, limbs, settings, stale, ranges }`; `hold` and `blend` are in frames, `limbs` counts the limbs examined. |
| `footLock.proposals()` | The ranges of the list. Each has `id` (`"A:foot_l:0-66"`), `char`, `ci`, `eff`, `limb`, `start`, `end`, `frames`, `status` (`new`, `trimmed` or `held`), `selectable`, `checked`, `slide`, `height` (average, cm), `turn` (degrees), `snapped`, `lift` (cm the pin moves the limb up), `blendIn`, `blendOut`, `note`, `by` (the contacts that cut or hold it), `run` (the planted frames before the cut) and `pin` (`pos`, `orient`, `yaw` or `rot`). |
| `footLock.check(id, on)` | Checks or unchecks a range (toggles without `on`); `false` for a held or unknown range. |
| `footLock.apply(ranges)` | Creates the pins as **Apply** does, as one undo step "foot lock". Without `ranges`, the checked ranges of the list; otherwise an array of range ids, ranges, or `{ char` or `ci, eff, start, end, blendIn, blendOut }` (blends default to **Blend**). Returns `{ ok, added, skipped, step }`; every skipped range has a `reason`. |
| `footLock.remove()` | Deletes the foot-lock pins as one undo step "foot lock removed"; returns `{ removed, step }`. |
| `footLock.pins()`, `settings(patch)`, `clear()`, `stale()` | The foot-lock pins; the settings (changed by `patch`, which detects again while a list is shown); removes the list; whether the list is out of date. |

`api.anchor` runs the code of a pointer drag of the [floor anchor](#floor-anchor). `move` is a whole drag: `begin`,
one `drag` and `end`. `dx` and `dz` are cm on the mat (`dy` is read as `dz`), `dyaw` is degrees, and `clip: true`
is the Alt drag. `kind` is `"move"`, `"turn"` or `"both"` (the default). `repin` is the choice that Shift makes for
released pins: `"moved"` (the default: a pin keeps its old place on the frames on which the wrestler did not move) or
`"interval"` (every released pin moves for its whole interval); it can be given at any of the calls, the last one
counts, and another value is refused by `begin` and `move`. `move` and `end` return `{ ok, cancelled, ci, frame, mode,
dx, dz, dyaw, pivot, suspended, why, repin, reach, added, pins }`, where `suspended` tells that the pins were
released, `reach` is `{ from, to }`, the frames around the playhead on which the drag moved the wrestler (`null` at an
end: every frame on that side moved; `reach` itself is `null` for `"interval"` and when no pin was released), and
`added` counts the contacts that the split added. `pins` lists each pin as it was at the start of the drag (`index`,
`id`, `name`, `type`, `eff`, `start`, `end`) with `repinned`, the frames `from` and `to` of its part at the new place,
and `parts`, its contacts in the order of time as `{ id, start, end, place }` with `place` `"old"` or `"new"`. A
refused drag returns `{ ok: false, error }`. `state()` describes the running drag (with `repin` and the `reach` that
the label shows) and `info(ci)` the placement of the anchor (world and page coordinates).

The chain calls work as follows. Cards count from 1, in the order of the drawer; a pair of A and B entries is one card.

| Call | Result |
| --- | --- |
| `entries()` | The clip list as the panel shows it: `[{ index, name, kind, file, wrestlers }]`. |
| `set(list)`, `add(list, at)` | Make cards of entries of the clip list (an index, a name, `{ name, kind, wrestler }` or the entry object) and replace the chain with them, or insert them before card `at` (at the end without it). |
| `remove(card)`, `move(card, to)`, `clear()` | Remove a card, move card `card` so that it becomes card `to`, remove every card. |
| `drawer({ open, height })` | Opens or collapses the drawer and sets its open height; returns `{ open, height, openHeight }`. |
| `returnToList(card)` | **Return to Quick Load** of the context menu; resolves to `{ added, found, failed }` (names). |
| `preview({ from, loop, paused })` | Prepares and starts the preview (from card `from`); resolves to `state()` once it plays. |
| `seek(seconds)`, `seek({ step, frame })`, `step(frames)`, `pause(on)`, `stop()` | Move within the preview (`step` is a card number), pause, stop. |
| `state()` | `{ chain, cards, loop, previewing, phase, seams, ended, drawer }`; while the preview plays also `card`, `cardCount`, `name`, `frame`, `lastFrame`, `fps`, `time`, `elapsed`, `total`, `paused`, `atEnd`, `loops`, `skipped` and `played` (the cards that play, with frame rate, frames and duration). |
| `shown()` | The world position of every bone of both wrestlers as the viewport shows it, with the card and frame during a preview. |
| `seams()` | `{ hints, measuring, seams }`: per seam between neighbouring cards `{ from, to, cut, cm, deg, badge, wrestlers, lines, suggestion }`. `wrestlers` holds per wrestler `root` (`cm`, `yaw`), `pelvis` (`cm`, `deg`) and `joints` (`part`, `bone`, `cm`), each with `up`, `forward` and `right` in the wrestler's frame, and `rel` (the pose gap once the Root Travel is moved and turned); `lines` and `suggestion` are the words of the hint panel. |
| `measure()` | Measures the seams now; resolves to `seams()`. |
| `hints(on)` | Reads or sets the **Seam hints** switch. |
| `seamView(card)` | Opens the seam view of the seam into card `card`. |
| `outline()` | What the viewport draws for the hints: `{ visible, from, to, cm, seamView, segments, joints, gaps, maxGap }`. |

The calls of `joints` act as the viewport does ([Joints and the transform gizmo](#joints-and-the-transform-gizmo)). A
`joint` is a bone name of a joint (`"lowerarm_l"`) or the name of a 1.0 control (`"hand_l"`, `"pelvis"`, ...).

| Call | Result |
| --- | --- |
| `joints.list(ci)` | Every selectable element of wrestler `ci` (default: the selected one): `{ joint, stock, bone, kind, side, label, owner, limb, modes, world, screen, shown }`; `screen` is the page position of its handle. |
| `joints.select(ci, joint)`, `selected()` | Selects a joint (the inspector, FK BONES and the SCENE tree follow) or a control; returns `true` when it did. `selected()` returns `{ ci, joint, control, label }` (`joint` is `null` for a control). |
| `joints.rule(ci, joint, mode)` | What a drag in `mode` (`"rotate"` or `"translate"`) does on this frame: `{ kind, writes, note, refused, optional, brief }`. `kind` is `stock`, `fk`, `foot` (the rotation of a Foot in IK), `orbit`, `twist`, `bend`, `swing`, `swivel`, `swing-fk`, `shoulder`, `hip` or `none`; `writes` lists the channels, and `optional` those of them that are left as they are when the Auto Key rules do not let the drag write them (the others refuse the drag). `brief` is the note in a few words, shown beside the gizmo during the drag. |
| `joints.rotate(ci, joint, { axis, deg, quat, space })`, `translate(ci, joint, [dx, dy, dz])` | Selects the element and runs the code of a gizmo drag (press, one move, release) for a world turn (`axis` and `deg`, or a quaternion `quat`; `space: "local"` takes the axis in the frame of the rotate gizmo) or a world move in cm. Returns `lastDrag()` (also for the rotation of a Foot, kind `foot`), or `{ ok: true, kind: "stock" }` for the other drags of a control of 1.0, or `{ ok: false, error }`. |
| `joints.lastDrag()` | The last joint drag: `{ ok, refused, ci, joint, mode, kind, note, writes, input: { q, v }, committed }` (`q` the world turn, `v` the world move). |
| `joints.modes()`, `setModes({ translate, rotate })`, `toggle(mode)` | The toggles; `setModes` with both off turns translate on, `toggle` of the only mode that is on switches to the other one. Each returns the modes. |
| `joints.gizmo()` | `{ attached, mode, twin, combined, space, shown, twinShown, size, twinSize, center, world, quat, axis, enabled, gizmoMode, effective, bar, panel }`: the interactive gizmo (`mode`), the one drawn beside it in combined mode (`twin`), the centre on the page, the buttons of the viewport bar and the toggles (page positions). |
| `joints.gizmoPoint(mode, axis)`, `hit(x, y)` | A page point on the arrow or ring of `axis` (`"X"`, `"Y"`, `"Z"`) that a press takes (its neighbours 2 px away take it too), or `null`; the gizmo handle `{ mode, axis }` at a page point. |
| `joints.pick(x, y)`, `shown()`, `hover()` | What a click at a page point selects (`{ ci, joint }`, `{ ci, control }`, `{ pathKey: true }` or `null`); the joint handles drawn now; the wrestler and joint under the pointer. |

The calls of `windows` act as the WINDOWS lane does ([Response windows](#response-windows-windows-lane)). Each change is
one undo step "windows".

| Call | Result |
| --- | --- |
| `windows.list()` | Every window and sweet spot that the lane shows, per wrestler in frame order: `{ id, kind: "window" \| "spot", char, ci, name, f, dur, end, track }`. A sweet spot also has `window` (the id of its window, or `null`) and `inside`. |
| `windows.add(ci, frame, frames, { spot, select })` | Adds `BranchWindow_<id>` for wrestler `ci` (index or id) at `frame` (default: the playhead) for `frames` frames (default 0.35 s), moved back so that it ends on the last frame at the latest, with `SweetSpot_<id>` in its middle unless `spot` is `false`. Returns `{ window, spot }` as in `list()`, or `null`. |
| `windows.addSpot(id, frame)` | Puts the sweet spot of window `id` on `frame` (kept inside the window), or adds one. Returns the sweet spot. |
| `windows.update(id, { f, dur })` | A window: new start and length, kept inside the clip; its sweet spots move with it and stay inside. A sweet spot: new frame, kept inside its window. Returns the item. |
| `windows.remove(id)` | Removes a sweet spot, or a window with its sweet spots. Returns `true` when something was removed. |
| `windows.select(id)`, `windows.selected()` | `select` selects an item and returns whether it did (`null` clears the selection, which is the notify selection); `selected` returns the id of the selected window or sweet spot, or `null`. |
| `windows.rows()` | The WINDOWS rows: `{ ci, char, label, index, y, mid }`, with `index` in the timeline rows and `y`, `mid` in pixels of the timeline canvas. |

`exportClip` returns `{ files, meta, project }`. `files` holds `A.fbx` and `B.fbx` (with `glb: true`, also
`A.glb.b64` and `B.glb.b64`) and, when the clip has notifies, `<clip>.notifies.json`. `meta` is the content of
`motion_metadata.json`; when driver scripts did not run because they are not trusted, it also has
`untrustedDriverScripts` (the names of their groups).

Extensions use these globals:

- `MotionEditor` (`version`, `internals`, `register`, `extensions()`, `start()`);
- `EXT12`, for example `compile`, `addCompileStage`, `addTab`, `timelineLanes` (with `reveal(id)`),
  `addInspectorSection`, `sharedStore`, `isTypingTarget`, `claimSelection(owner)` and `selectionOwner`, `boneAxes`,
  `allChannelIds`, `history`, `checkpoint`, `notifies`, `windows`, `on` and `emit`;
- `window.__editor` (`app`, `vp`, `io`, `tl`, `ce`, `ext`, `api`, `ext12`, `drivers`, `notifies`, `anchor`, `joints`).

A grip may carry `wOff`, a world-space offset from the joint named by `ref`, instead of a bone-space offset.
`resolveContacts` converts it on the grip's first frame.

## Export and Unreal

Bake & Export offers the following:

- BAKE: **Sampling**, **Root space** (*Own actor origin (Unreal)* or *Shared interaction origin*) and **Root
  motion** (off = in place). The Sampling options name the export rate, for example **Every frame (30 fps)** and
  **Every 2nd frame (15 fps)**. The line under them gives the export, for example "Export: 121 frames · 4.000 s at
  30 fps.", and warns when every 2nd frame does not reach an odd last frame or the export rate is not a whole
  number.
- **Validate and bake**, which fills the VALIDATION REPORT: unreachable targets (`reach`), broken contacts (`contact`),
  joint limits (`limit`), body intersections (`intersect`) and parts below the mat (`mat`), each as frame ranges. A
  click on a row goes to its peak frame; **Push apart** and **Lift** fix an intersection or a mat range with a track
  (see [Mat check and Push apart](#mat-check-and-push-apart)).
- EXPORT FOR UNREAL: **Export bundle (.zip)**; **FBX** and **GLB** per wrestler; **Metadata**, **Contacts CSV**,
  **Baked JSON**, **Project file** and **Helper scripts**.
- **Notifies JSON**.
- **Embed editor data in FBX** and **Fit FK residuals on import**.

Bake and export warn when a driver script is not trusted in this tab, because the result then lacks its motion.

| File | Contents |
| --- | --- |
| `<clip>_<wrestler>.fbx` | ASCII FBX 7.4: skeleton and baked animation for the existing Unreal skeleton, with the editor data block when enabled. `CustomFrameRate` is the export rate (`TimeMode` 14, custom, for rates without an FBX constant such as 25 or 12.5). Key i is at i × 46 186 158 000 / rate ticks, rounded half up from the exact value. |
| `<clip>_<wrestler>.glb` | Binary glTF: mesh, skeleton and baked animation; the wrestler's notifies in `animations[0].extras`. |
| `motion_metadata.json` | `generator`, `clip`, `take`, `fps`, `frameCount`, `duration`, `units`, `rootSpace`, `rootMotion`, `characters` (with start offsets), `relativeStart`, `contacts`, `validation`, `markers`, `phases`, `notifies`, `notifiesFile`. `validation` holds the ranges of the VALIDATION REPORT (`character`, `type`: `reach`, `contact`, `limit`, `intersect` or `mat`, `startFrame`, `endFrame`, `message`). `fps` is the export rate and `duration` is (`frameCount` − 1) / `fps`, the length of the exported curves. Markers, phases and contacts that start after the exported clip are left out; those that end after it end on its last frame and carry `clamped: true`. |
| `contacts.csv` | One row per contact: name, type, wrestler, effector, target, start and end frame and time. |
| `<clip>.notifies.json` | The notifies sidecar, only for a clip with notifies (see [Anim Notifies](#anim-notifies-tab-7)). |
| `<clip>.motion.json`, `<clip>_baked.json` | The project and the baked joint data. |
| `unreal_import_animations.py` | Bundled importer: the FBX files on your skeleton, sampled at the export rate (`custom_sample_rate`, for whole rates), root motion as exported, a "Contacts" notify track (`Contact_<name>_Start` / `_End`), one curve per contact, sync markers and phase curves, and the `ME_` notify tracks. |
| `unreal_export_for_editor.py`, `blender_glb_to_fbx.py` | Unreal to editor export of selected assets; Blender conversion of GLB exports to binary FBX. |

There are two ZIP files:

- **Export bundle (.zip)** writes `<clip>_bundle.zip`: the FBX and GLB per wrestler, the metadata, the CSV, the
  sidecar (when there are notifies), the project, the baked JSON and the three helper scripts.
- **Export FBX** in the top bar writes `<clip>_fbx.zip`, the same without the GLB and the baked JSON.

The metadata and CSV file names do not carry the clip name, so unzip each ZIP into its own folder.

**Scripts for the wrestling set.** Run them headless with
`UnrealEditor-Cmd.exe <project>.uproject -run=pythonscript -script=<file> -unattended -nullrhi -nosplash -stdout`.

| Script | Purpose |
| --- | --- |
| `tools/unreal_export_all.py` | Exports every Skeletal Mesh and Animation Sequence of the project to `Characters/` and `Existing/`. Needs `-AllowCommandletRendering -RenderOffscreen` (not `-nullrhi`). `node tools/branch.mjs game` then brings the clips of `Existing/` into `Branch/Game originals/` at 60 fps. |
| `tools/unreal_import_wrestling.py` | Imports the clips of `Branch/manifest.json` onto `SK_Male_Skeleton` / `SK_Female_Skeleton`: the lists `clips` (the library), `gameOriginals` (the game's own paired clips at 60 fps, with the position idles and their mirror images) and `solo` (the game's one-wrestler `L_` clips). A pair becomes `<clip>_A` and `<clip>_B`; a clip with one wrestler (`solo: true`, or no B file) becomes `<clip>`. Root motion stays off. It adds sync markers on a "Markers" track (`Branch_<name>` for boundaries), `Phase_<name>` and `Contact_<effector>` curves, and the notifies (from the sidecar the manifest names, or the manifest itself) on `ME_<track>` tracks, each with the Blueprint class its `class` path names and `payload.properties` set on the instance. Each sequence is sampled at the clip's `fps` (`custom_sample_rate`, for whole rates), and its frame count and play length ((frames − 1) / fps) are checked. It is a dry run by default; `WRESTLING_SAVE=1` keeps the assets. See the variables below. |
| `tools/unreal_verify_wrestling.py` | Imports the sampled clips of `Branch/verify.json`, compares joint positions on three frames with the editor, and discards the assets. |

`python3 tools/notifies_decode.py <file> [--json] [--char A] [--quiet]` reads a sidecar, a `motion_metadata.json`
or an ASCII FBX with the editor block. It validates the notifies, checks the FBX hash and prints a table or JSON.
The exit codes are 0 (valid), 1 (invalid) and 2 (unreadable).

**Check in Unreal after an import:**

- the sequences use the right skeleton and play at the exported length and frame rate;
- root motion is set as intended (off for the set);
- the `Markers` sync markers and the `Phase_` and `Contact_` curves are present;
- each notify sits on its `ME_<track>` at the exported time, and states have their duration;
- notifies limited to one wrestler appear only on that wrestler's sequence;
- the class is the one named in the class path, or the PlayMontage class;
- `notify_name` holds the name where the class has that property, and the payload properties are set;
- a second import does not duplicate the `ME_` tracks, the sync markers or the keys of the `Phase_` and `Contact_` curves.

**Variables of `tools/unreal_import_wrestling.py`** (environment, all optional):

| Variable | Meaning | Default |
| --- | --- | --- |
| `WRESTLING_DIR` | The folder that holds `manifest.json` | `Branch/` next to `tools/` |
| `WRESTLING_DEST` | The content path; `{sex}` is replaced | `/Game/Characters/{sex}/Anims/Wrestling` |
| `WRESTLING_SAVE` | `1` saves the imported assets | `0`: a dry run |
| `WRESTLING_FILTER` | Only clips whose name contains this text | All |
| `WRESTLING_LIMIT` | Stop after this many clips | No limit |
| `WRESTLING_LISTS` | The manifest lists to import, comma-separated | `clips,gameOriginals,solo` |
| `WRESTLING_SKIP_EXISTING` | `1` leaves a sequence that is already in the destination untouched, to resume a run | `0`: import again over it |
| `WRESTLING_SKELETON` | The skeleton path; `{sex}` is replaced. A Skeletal Mesh gives its skeleton | `/Game/Characters/{sex}/SK_{sex}_Skeleton` |
| `WRESTLING_SKELETON_MALE`, `WRESTLING_SKELETON_FEMALE` | The skeleton of one sex | |
| `WRESTLING_RUN` | `1` runs `main()` whatever the module name is; `0` never runs it | Run when executed as a script |

- **A second import is idempotent.** Before a sequence is annotated again, the `ME_` tracks, the sync markers of the
  `Markers` track and the `Phase_` and `Contact_` curves of the earlier run are removed. Tracks, markers on other tracks
  and curves made by hand stay.
- **A dry run deletes only what it created:** the sequences that were not in the destination before the run, and a
  destination folder that did not exist before it. (Before 2026-12-04 it deleted the whole destination folder.)
- **A missing skeleton** fails the clips of that sex with a message, before any import.
- **`main()` runs only when the file is run as a script** (`__name__ == "__main__"`: the commandlet, **Execute Python
  Script**). Another tool can import the file, or execute its source, and call `import_fbx`, `annotate`,
  `add_notifies` and `clip_notifies` itself. A launcher that executes the source under another module name sets
  `WRESTLING_RUN=1` to run the import. The game's asset pipeline (`Tools/50_branch_assets.py`) executes the text
  above the last `try:` / `main()` block, so that block stays last in the file, at column 0.

## Headless pipeline

The pipeline requires Node 22 or newer (global `fetch` and `WebSocket`) and Chrome or Edge (set `MOTION_BROWSER`
when the browser is not found). Nothing has to be installed: `tools/cdp.mjs` talks to the browser over the DevTools
protocol. `MOTION_WORK` moves the working folder (default `_work/`). Run the commands from this folder.

```
node tools/me.mjs rigs                          write tools/rigs/rig_<sex>.json from Characters/
node tools/me.mjs check moves/legs/KneeTap.mjs  build, validate, render _work/sheets/<clip>_<sex>.png
     [--sex Male|Female|both] [--branch S|F|both] [--frames 0,8,...] [--views profile,top,...]
     [--cell 330] [--max 10] [--cols 5] [--probe <frame>]
node tools/me.mjs review [--family legs] [--rows 6]   montage sheets (_work/review) and a problem table
node tools/me.mjs export [spec.mjs...] [--sex both] [--out Wrestling] [--tabs 3] [--verify <n>]
```

`check` exits with code 2 when a clip has hard problems (`reach`, `contact` or `intersect`) or fails to build. It also
lists `limit` and `mat` problems, which do not count: the clips of the library were authored before the mat check and
many of them report some parts below the mat (often the ball of a foot pitched toes-down by a few centimetres), and
the volumes of the check are approximations; the depth in the list tells which ones need work. `review` adds a
`mat` column to its table. `export` works as follows:

1. It opens several editor tabs per character set (`--tabs`, default 3).
2. It loads every clip of `moves/<family>/*.mjs` (or the files given), as authored and mirrored.
3. It bakes each clip at 30 fps.
4. It writes `<out>/<sex>/<clip>_A.fbx` and `_B.fbx`, a `<clip>.notifies.json` when the clip has notifies,
   `<out>/Projects/<sex>/<clip>.motion.json`, `manifest.json` (generator "Motion Editor 1.2 / tools/me.mjs
   export"), `clips.csv` and, with `--verify n`, `verify.json` for every n-th clip.

`tools/me.mjs export` writes the flat 30 fps layout of the first set (to `Wrestling/` unless `--out` names another
folder). The library in `Branch/` is written by `tools/branch.mjs`:

```
node tools/branch.mjs list [--missing]                the tree and the clip of every entry
node tools/branch.mjs export [--only <text>] [--series <text>] [--spec <id,id>] [--sex Male|Female|both]
     [--tabs 4] [--new] [--existing] [--branch] [--no-sheets] [--verify <n>]
node tools/branch.mjs bake <file.motion.json> --to "<Series>/<Move>" [--sex Male]
node tools/branch.mjs game [--from Existing] [--only <text>]
node tools/branch.mjs mirror-idles [--only <POS>] [--sex Male|Female|both]   the mirror images of the position idles
node tools/branch.mjs index                           rewrite INDEX.md, manifest.json and clips.csv
node tools/branch.mjs stamp [--only <text>] [--dry-run]     write the notify classes into the clips on disk, no bake
     [--outcome-class <path>] [--notify-classes <file.json>|none]     for export, game, mirror-idles and stamp
node tools/legality_review.mjs [--only <Technique,...>] [--sex Male|Female|both]   measure the folkstyle conditions
```

`export` builds every entry of `tools/branch_tree.mjs` from its source in `moves/`, as authored or mirrored, rescales
the key times to 60 fps (the duration stays), adds the Anim Notifies and writes the folder of the entry. `bake` does
the same for a project saved from the editor. `game` imports the game's own FBX clips. `mirror-idles` makes the mirror
images of the eight position idles with the same mirror as the Left clips (`Position idles/<POS> (mirror image)`). See
[The branch library](#the-branch-library).

## Building

```
node editor-src/build.mjs            write MotionEditor.html, editor/core/motion-editor.core.js, editor/core/solver.worker.js
node editor-src/build.mjs --single   also write MotionEditor.single.html (everything inlined)
```

The build splits `editor-src/MotionEditor.base.html` (the 1.0 bundle) into the shell, the core and the worker
source. It then applies these lists:

- `PATCHES` (`[label, find, replace, count = 1]`, literal text) to the core;
- `WORKER_PATCHES` to the worker;
- the guards `NEEDS` and `WORKER_NEEDS`, which check the minified identifiers that the extensions use.

It publishes the `INTERNALS` (getters) and `WRITABLE` (setters as well) as `MotionEditor.internals` and writes one
`<script src>` per file. Every patch must match exactly `count` times, or the build stops.

**Feature modules.** `editor-src/patches/*.mjs` are applied in file-name order: `15-transport` (the play button),
`16-cliplist` (`cliplist.js`: the remove buttons of the clip list, the list kept across a reload, and Import and
Quick Load of a file named after a wrestler for that wrestler; the file reader keeps the models of a project file and
the conversion of a clip reads its distances at their scale), `17-anchor`
(`anchor.js`: the floor anchor; one patch in each solver copy lets a solve request carry the contact pins that
travel with a drag), `18-chain` (`chain.js`: the chain drawer above the timeline and its preview; Quick Load gets the
option `dry`, which builds the project and stops before the selection, the playhead, the undo step and the message),
`19-footlock` (`footlock.js`: the FOOT LOCK section in the Contacts panel), `20-tracks`, `21-matcheck` (`matcheck.js`:
the mat check, and the Push apart and Lift buttons of the validation report; it makes `Lo`, the message entry of the
UI-thread solver, writable), `23-windowlane`
(`windowlane.js`: the WINDOWS lane; no core patch), `24-mscript` (`mscript-poses.js`, `mscript-core.js`, `mscript.js`:
the Script panel; no core patch), `25-wheelzoom` (no extension: the wheel zoom of the timeline and the Curves tab
follows the wheel distance instead of a fixed 15 % per event), `26-jointgizmo` (`jointgizmo.js`: every joint selectable and
the translate / rotate / combined gizmo; the SCENE tree takes the joints and the inspector title names a selected joint,
and `Io`, the key command K, is made writable), `27-dropload` (`dropload.js`: drag and drop of files; the import of
the Animations panel takes the dropped files and returns what it read, and the panel publishes
`MotionEditor.animationsPanel` with `importFiles`, `select` and `keyEvery`; **Open** of the top bar takes a dropped
project file and is published as `MotionEditor.openProject(file)`; a list entry with `project` is tagged **project**), `30-history`, `40-drivers`, `50-notifies` (which covers
`notifies.js` and `fbx-roundtrip.js`; it makes Quick Load `uo` and Insert `qx` writable) and `60-timing`. Each module
default-exports `{ extensions, internals, writable, patches, workerPatches, needs, workerNeeds }`; all fields are
optional and have the formats of the lists in `build.mjs`.

`50-notifies` and `60-timing` also copy the Python blocks between `# ---- Motion Editor notifies: begin` and `end`
and between `# ---- Motion Editor timing: begin` and `end` from `tools/unreal_import_wrestling.py` into the bundled
`unreal_import_animations.py`. These blocks must not contain a backslash, a backtick or `${`.

To add a feature:

1. Write `editor/ext/<feature>.js` as a classic script. Read core functions through `MotionEditor.internals` at call
   time, and build on `EXT12`.
2. Add `editor-src/patches/<nn>-<feature>.mjs`, which lists the extension file, the internals it reads, the ones it
   wraps (`writable`) and any core patches.
3. Add `tools/tests/checks_<feature>.mjs` and its name to `SUITES` in `run_all.mjs`.
4. Run the build.

Solver changes belong in `editor/solver-ext.js`, because a patch reaches only one of the two solver copies.

## Tests

`node tools/tests/run_all.mjs [name ...]` runs the suites one after another. Each suite gets the DevTools port
`MOTION_PORT + n` (default base 9500; n counts the selected suites from 1) and the folder `MOTION_WORK/<suite>`. The
full output goes to `MOTION_WORK/<suite>.log`. The exit code is 1 when any suite fails. A suite can also be run
alone with `node tools/tests/<suite>.mjs`; each suite has its own default port, so suites run alone at the same
time do not share a browser.

| Suite | Covers | Port when run alone | Extra variables | Checks |
| --- | --- | --- | --- | --- |
| `editor_checks` | 1.1: markers, boundaries, mirror, validate, export, clipboard between tabs, autosave, clone | 9404 | | 13 |
| `editor_checks_12` | Foundation: data model, FK, IK/FK, compile stages, tabs, keyboard, lanes, carry through library and retime | 9412 | | 86 |
| `checks_tracks` | Tracks, active layer, lane, pose operations, selections and clipboards | 9431 | | 111 |
| `checks_history` | History, persistence, autosave, snapshots, recovery | 9831 | `CHECKS_ONLY=<regexp>` | 88 |
| `checks_drivers` | Drivers, primitives, assignments, scripts, trust, evaluation order | 9441 | `MOTION_ONLY=<regexp>`, `MOTION_DEBUG=1` | 121 |
| `checks_notifies` | Notifies, sidecar, Unreal scripts (against a mock `unreal` module), FBX round trip; the library importer as a tool (the script guard and the game's way of loading it, the three manifest lists, one-wrestler records, skip-existing, skeleton overrides, a second import without doubled markers or curve keys, a dry run that deletes only what it created); the notify classes (`tools/notify_classes.mjs`, the import with and without the classes in the project); legality and response data (`tools/clip_meta.mjs`, and `Branch/manifest.json`) | 9893 | `PYTHON` (default `python3`) | 145 |
| `checks_timing` | Clip timing: defaults, Keep duration and Keep frame numbers, Extend, cut and Retime, collisions, undo, errors, export at 25, 30 and 7 fps (FBX key times, metadata, sidecar), Bake & Export, Unreal sample rate (mock), the panel with real mouse and keyboard at 1680×1000 and 1440×900 | 9705 | `MOTION_ONLY=<regexp>`, `PYTHON` (default `python3`) | 89 |
| `checks_cliplist` | Clip list: a remove button on every entry, saved clips, imported files, hidden presets kept after a reload, **Show hidden presets**, Quick Load afterwards; Import of two FBX files kept after a reload, a removal kept, a connected folder listed again after a reload, Reconnect and Forget (with the origin private file system in place of the folder picker) | 9465 | | 21 |
| `checks_quickload` | Quick Load of the files of one wrestler, on SK_Male with the game idles NEUTRAL and TOP (male), both the 60 fps editor FBX and the `original 30 fps` Unreal FBX: the rule of the file name; `_B` then `_A` and `_A` then `_B` with A and with B selected, from Import and from a connected folder (origin private file system), with the play button and **+ Quick Load**: both wrestlers on every joint as in the pair project (pelvises, places), one undo step per Quick Load (undo and redo exact), the message; the chain drawer reads the same wrestlers; the pair project unchanged; a clip of one wrestler on the other wrestler turned into its place (restored, fitted with changed curves, an entry imported by an earlier version on Quick Load and Insert), a file without editor data keeping the place of the receiving wrestler; the rig scale of a project file (a project of SK_Male on SK_Male as Open shows it, also by Insert, Open Copy and as a clip JSON; the mannequin, a wrestler of each, a stated `scale`, an unknown model, and a model loaded before: SK_Female on SK_Male); screenshots in `MOTION_WORK/quickload` | 9467 | | 99 |
| `checks_dropload` | Drag and drop, on SK_Male with the game idles NEUTRAL and TOP (male): a real drag through Chrome (DevTools `Input.dispatchDragEvent` with the files on disk) shows the outline, and the drop of `S_NEUTRAL_A.fbx` + `S_NEUTRAL_B.fbx` loads both wrestlers on every joint as in the pair project as one undo step (undo and redo exact), lists both files for their wrestlers, selects the last, shows the Animations list and stores the list for a reload; drops on eight parts of the window (top bar, SCENE tree, clip list, viewport, chain drawer, timeline, inspector, status bar); the `original 30 fps` pair (fitted) named after the pair; a project file opened as **Open** opens it (its 60 fps, length and keys unchanged over a 30 fps timeline, unscaled on SK_Male, one undo step, undo exact), listed and selected as a stored **project** entry whose Quick Load opens it again, alone and with an FBX (only listed); a clip JSON quick-loaded; a second file for a wrestler only listed, a text file refused, a `.notifies.json` reported; an FBX without animation (SK_Female) and other files change nothing; a drag without files left alone; the outline going away; a drop during a drop refused; **Import** unchanged; no console errors; screenshot in `MOTION_WORK/dropload` | 9469 | | 24 |
| `checks_anchor` | Floor anchor: placement, the Anchor button, contact sheets without it, the Auto Key rules, held pins (move and turn), released pins and their storage on release (move, turn, grips), the frames on which a released pin keeps its old place (the split at the playhead with its ids, settings and blends, a key before and after the playhead, the first and the last frame, pins that only blend out there, a turn, the rest value and the first key, a knee pin, a track, a second drag inside the blend of the first, the validation before and after, Shift and `repin`), Esc and interruptions, undo and redo, the whole clip (Alt), tracks, real mouse and keyboard (hover, drag of the disc and the ring, held then released pins, Esc, Ctrl, Alt, Shift, the other wrestler, orbit beside it), and that nothing of it is saved or exported (project, bundle files and ZIP, `api.exportClip`, compared with the same motion made without the anchor, a split included) | 9470 | `MOTION_ONLY=<regexp>` | 120 |
| `checks_chain` | Chain drawer, with real mouse and keyboard: docked above the timeline without covering it; opened, resized, kept within its limits, collapsed (drag, click, double-click) and its height remembered; entries dragged onto the handle and between cards, Ctrl+click, cards moved, removed and cleared, Esc cancelling a drag; a preview of presets, an FBX pair for A and B (one card), folder files and an unreadable file (skipped); the card and frame shown at given times compared with Quick Load in the timeline; the end, Loop, Esc and Stop; the tab unchanged by the previews (project with its cards, frame, selection, tab, undo history, autosave, library, no storage writes); cards and entries independent both ways; the context menu and Return to Quick Load (a folder card, a removed saved clip and a pair card, no duplicate for a listed entry, kept after a reload); seam hints: clean seams without a badge, badges of cuts, the hint panel (open, close, words and suggestions), the seam view and its outline, the outline before a cut in time, the switch, the gaps against Quick Load of both cards, and nothing changed or stored but the switch; the cards in the project: `project.chain` with every distinct clip stored once, no field without cards, each change (drop, Ctrl+click, move, ×, Clear, menu, Return to Quick Load) one named undo step, undone and redone exactly with Ctrl+Z, Ctrl+Y, the History list and `api.undo()`, stored only by the autosave and the history; kept by a reload (with the undo history), Save and Open (the buttons of the top bar), a dropped project file (with and without cards of its own), Quick Load, `api.setProject`, a recovery snapshot, Clone and Clone to new tab, mirror and a timing change; New; a card of a folder file missing after a reload (greyed, tooltip, skipped) and playing again after Reconnect; a project that is set tidied; exports with and without cards the same but for `api.exportClip().project`; screenshots in `MOTION_WORK/chain` | 9475 | | 140 |
| `checks_footlock` | Foot lock: a drifting foot on the mannequin (detection, list, timeline rows, Apply holds it within 0.5 cm), a kneeling knee and a posted hand, ranges cut around existing pins and no duplicate pins, one undo step with exact undo and redo, Remove, mirror, the section and the timeline bars with real mouse and keys, 30 fps, settings after a reload, Knee Tap on SK_Male; screenshots in `MOTION_WORK/footlock` | 9480 | `MOTION_ONLY=<regexp>` | 84 |
| `checks_matcheck` | Mat check: knees and an elbow below the mat reported with the frames and depths worked out from `api.probe` and the body radii, the metadata, the viewport marks, the visible errors and the status bar, a clip without such poses (feet of a standing pose on the mat); Push apart on an intersection and Lift on a knee: the range cleared, one additive track with its keys and weight curve, one undo step, exact undo and redo; the report buttons with real mouse clicks; screenshots of the report and of the viewport before and after (in `MOTION_WORK/matcheck`) | 9485 | `MOTION_ONLY=<regexp>` | 24 |
| `checks_windowlane` | WINDOWS lane on the library clips Knee Tap Left Success and Fail, with real mouse and keyboard at 1680×1000: the rows, their order and pixels, the replaced NOTIFIES row, cursors, click selection shared with the notify card, moving and resizing windows by dragging, adding with a double-click, sweet spots kept inside their windows, Esc and Ctrl+Z during a drag, Delete, undo and redo exact, the lane against `api.notifies()`, the cards, the sidecar and the export, an edit in the card, `api.windows`; screenshots in `MOTION_WORK/windowlane` | 9490 | | 46 |
| `checks_jointgizmo` | Joints and the gizmo, with real mouse and keyboard at 1680×1000: every joint listed for both wrestlers and in the SCENE tree; a click on each of the 16 joints of A and of B (also while the other wrestler is selected), the joints of the other wrestler shown on hover, the Controls switch, a click in the SCENE tree (inspector title, FK BONES, one marked leaf), a stock handle as before; ring drags of the shoulder and the hip in IK (hand and foot orbit the joint within 0.05 cm, bone lengths exact, one undo step "Joint", the foot yaw and the FK rotation of the foot), bends of the elbow and the knee (the joint stays); the elbow moved with a pinned hand (the hand within 0.5 cm, swivel only), a refused elbow turn and a swivel-only shoulder turn with the hand held; elbow, shoulder (clavicle), hip (pelvis) and knee moved; FK writes `fk.<bone>.rot` (shoulder, elbow, hip, knee, the Hand of an arm in FK) and FK BONES follows; each spine bone, the neck and the clavicles turned with hands and feet on their targets, Pelvis, Chest and Head as before, K on a joint; the toggles (lower-left corner, combined gizmo, the pointer choosing ring or arrow, real drags of both, never both off, localStorage, kept after a reload); W, E, Shift+W, Shift+E; undo and redo exact (also of a hip turn that carries the foot and of a Foot turn); Hand, Pelvis, Head and Root as before, the Foot with its yaw and heel lift as before and the rest of the turn in `fk.foot_<s>.rot`; the Auto Key rules; the foot: real drags of the X, Y and Z ring of a foot of A and of B (the foot bone turned by the turn of the pointer within 0.01°, about the axis of the ring), how the turn is stored (yaw alone, heel lift alone about the ball, `fk.foot_<s>.rot` alone about the ankle with the toes carried, a pitch beyond the range of the heel lift, an IK ↔ FK blend), the inspector (FOOT, FK BONES on the foot bone, JOINT) and `api.joints.rule`; the hip and the knee carrying the foot (real ring drags and turns about chosen axes: the foot keeps its rotation to the shin within 0.02°, ankle and toes on their places within 0.05 cm, no FK channel for a turn about the vertical, an IK ↔ FK blend, the knee moved with the arrows); a pinned foot (each ring: `fk.foot_<s>.rot` alone, the ankle on its pin; free again after the pin; the hip swivel-only and the knee refused as before); the Auto Key rules of the foot (keys on the frame, rest values, a refused Foot turn, channels left as they are); K with a Foot and with a knee; the preset exported to the same FBX text and solved to the same pose before and after gizmo turns of the feet, and `fk.foot_<s>.rot` at zero changing nothing; screenshots in `MOTION_WORK/jointgizmo` | 10600 | `MOTION_ONLY=<regexp>` | 125 |
| `checks_mscript` | Script panel, with real mouse and keyboard at 1680×1000: S opens it on the decompiled clip and gives it the viewport's width; the block at the playhead and a click on a line number; typing applies one undo step "Script" and undo shows the clip again; an error on its line (status, underline, tooltip) leaves the project alone; completion with Tab, targets after `snapTo(`, Esc; parameter hints that follow the parameter, with units; a hover tooltip; a typed grip captured and its solved offset added to `extras`; the Relative view compiles to the same clip; live updates after an edit elsewhere, undo, timing and Quick Load; typed comments, an empty line and two statements that changed places survive a key moved elsewhere (one line of the script changes), a marker, a timing change, a change of data that only `extras` shows, and undo and redo made elsewhere (each text to the character, the merged text compiles to the project exactly); the fallbacks (a move with a duration whose key is changed elsewhere: its time blocks are written anew; Quick Load of another clip: the whole script; the step before shows the commented text again); Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z in the panel (an applied edit with its caret, edits of comments one by one and kept by an undo made elsewhere, a script with an error, a change made elsewhere while the script has an error, Ctrl+Z within the 300 ms, the view); the kinematic checks (an unreachable push, a push too fast, a step with and without the weight shift, a lift of the only support, an impulse clamped at a joint limit), each on its line; screenshots in `MOTION_WORK/mscript`. The merge itself is checked without a browser by `node tools/tests/mscript_merge.mjs` (38 checks: 17 kinds of change on a commented script, the fallbacks, the view, `decompile --keep`; `--all` runs the changes over every clip of `Branch/`: 28,861 merges on 2026-12-04, all exact and at the statement level) | 9495 | | 49 |

`tools/tests/mscript_roundtrip.mjs` (not in `run_all`; port 10320; 36 checks, of which the first 19 need no browser and
are all that `--no-editor` runs) checks the round trip of the library: 110 projects (`--all`: every project) in both
views. Without a browser it also checks scripts written by mscript 1.0 (`tools/mscript_examples/legacy/`); tracks and
driver groups as statements (the example, nine edits through the statements, new statements, errors, 240 made-up
projects with plain and odd tracks and groups, and project fields the editor does not know, among them a chain of 400
cards); `stepTo` and every movement coming back as the call it was (54 scripts with the standard and with other
options, `defaults()`, joined calls, grips and pins before them, a second rig, pins as the editor captures them, and 150
made-up scripts); and ids that stay when statements are deleted, inserted, moved and reordered. In the editor it checks a
project with tracks, foot-lock pins and the three driver presets (written as statements, edited through them and loaded
again), the solved poses of 10, three edits loaded and validated, the examples with their contact sheets
(`MOTION_WORK/mscript`), the movement library on two rigs, and two examples read back from the editor with captured pins.

`MOTION_BROWSER`, `MOTION_PORT` and `MOTION_WORK` apply to every suite. The 1.1 issue baseline of `editor_checks_12`
("bake issues ... are those of 1.1") hashes the issues of the solver and leaves the `mat` issues of the mat check out;
it still compares the whole lists of the worker and of the UI thread.

## Known limitations and open issues

**Library data (2026-12-04)**

- The notify classes are in the sidecars, the projects, `entry.json` and the manifest. The editor block inside the FBX
  files still holds the notifies without a class, because `stamp` does not touch the FBX files. A clip that is exported
  again gets them there too.
- The legality review left questions for the designer (`_work/legality_review.md`): five head holds whose forearm lies
  at the front of the neck, two throws that let go before the landing, a hand on the face in four clips, and the trips
  and the snap-down double in Greco-Roman. Until they are answered the defaults of that file apply.
- Legality is ruled for NCAA folkstyle from `TODO.md` 2.2. The UWW illegal holds were not reviewed: freestyle allows
  every clip, and Greco-Roman excludes only what uses or holds the legs.
- The response data (posture, supports, free limbs, side) are written by hand from the description of each spec, not
  measured. The grips at the start and at the end are measured.
- 18 files in `Branch/` are named by no `entry.json` and were left as they are: the sidecars and projects of
  `T_EscapeTilt_*` in the four `Near-Pin/Escape ... Tilt ...` folders (those entries now play `T_NearPinEscapeTilt_*`),
  and `Match Flow/Warmup/Male/T_Warmup_Mirror_Take_01.*`.
- The Unreal calls of the import script were run against the mock only (`tools/tests/unreal_mock.py`).

**Editing**

- Moving keys onto occupied frames replaces the keys there. When a clip of another frame rate is loaded, inserted or
  pasted, key times are rounded to whole frames without the collision rule of [Clip timing](#clip-timing), and
  merged keys are not counted.
- The timeline bar is wider than a 1680 px window. The controls at its right end are reached by scrolling the bar
  sideways; it shows no scroll bar.
- The clip and pose libraries of two open tabs can overwrite each other's additions.
- Insert uses the stock insert of 1.0 for the base channels. It can still change the cubic segments next to the
  insert point (about 2.6° in a probe); tracks and driver groups keep their values there.
- FK rotations have a gizmo only through the joints of the viewport (the trunk bones, the toes, and the limb bones in
  FK); the fingers have none, FK offsets (`fk.<bone>.pos`) have none, and FK channels do not appear in the Curves tab.
  The inspector offers the FK **Offset** only for the root, the pelvis and bones without a parent; other bones get
  `fk.<bone>.pos` through tracks, drivers, the API or the residual fit.
- The Curves tab edits the base layer only; with an active track it warns instead of editing the track.
- Composited channels are sampled per integer frame and are linear in between, so a scrub between frames can differ
  slightly from a pure spline.
- Joint-limit diagnostics describe the IK pose before FK and the IK/FK blend.
- Esc does not cancel a gizmo drag or a marker drag.
- The top bar needs about 1270 px; below that its buttons are cut.
- Only the WINDOWS lane and `api.windows` keep a sweet spot inside its window. The notify card, `api.updateNotify`,
  a paste or the rounding of a timing change can leave it outside; the lane then draws it with an amber outline, and
  the next drag of it or of its window in the lane brings it back inside.
- A clip of one wrestler loaded onto the other wrestler is turned about the origin of the mat, the centre of the pair in
  the library; in a timeline whose pair stands elsewhere it lands at the point opposite its own place. A driver
  primitive of such a clip that is anchored to the world (not to a bone) is not turned.
- A project file (`.motion.json`) carries no rig scale; Quick Load reads it at the scale of the model each wrestler
  names (see [Opening the editor](#opening-the-editor)). A model that was never loaded in this browser is read at the
  scale of the mannequin, as before; load that character once (Rig tab) and Quick Load the file again. An entry that
  **Import** added before 2026-12-04 kept no models and is read as before; import the file again. A model is known by
  its file name only, so two different characters saved under one file name share one remembered scale.

**Joints and the gizmo**

- The foot has three axes in two kinds of channel: the yaw and the heel lift of 1.0, and `fk.foot_<s>.rot` for the
  rest. The heel lift turns about the ball and the FK rotation about the ankle, so the pitch part of a ring drag of a
  free foot moves the ankle (as the Heel Lift always did), and a pitch beyond the range of the heel lift continues
  about the ankle. A pinned foot turns about the ankle only; its heel is raised about the ball with **Foot Roll /
  Heel Lift** in the inspector. The FK rotation acts on top of a pin, so a pinned foot can be turned off the mat without a contact
  problem (the pin holds the ankle), and the mat check does not see the toes.
- Foot lock and the mat pins read and hold the foot yaw. The part of a foot's turn that `fk.foot_<s>.rot` holds is not
  seen by the turn test of the foot lock (20°) and is not held by a pin: it plays on under the pin as keyed.
- While the toes of a foot point within 5.7° of straight up or down, the foot yaw is not defined; a Foot drag keeps it
  there and `fk.foot_<s>.rot` takes the turn.
- A hip or knee turn that cannot keep the knee on its side with the foot yaw of the turn about the vertical falls back
  to the earlier rule: the yaw follows the forward direction of the foot, which can change by a large amount when the
  leg passes the vertical. The pose of the frame is as asked; between two keys on either side of such a turn the foot
  can roll, because yaw and `fk.foot_<s>.rot` are interpolated separately.
- A knee bend about an axis that is not the hinge of the knee turns the thigh about its own length (the solver keeps
  the knee where it is); the foot follows the shin, which then has not turned by the turn of the ring.
- With IK ↔ FK between 1 and 99 the IK rules apply to the targets; the limb on screen is a blend of the two poses, so it
  follows the drag only in part.
- When Body Follow is driven by the limb that is dragged, moving its target moves the trunk as well, so the hand or foot
  orbits a shoulder or hip that itself moves. The bone lengths stay exact.
- With an active track the drag writes the track (as every control does). The swivel is corrected on the solved
  composite; `fk.<bone>.rot` is computed from the layer value, which is exact on the base layer and for override tracks
  at full weight.
- The knee swivel stops at ±120°, so a hip turn beyond it leaves the knee at the limit. Moving the shoulder keeps the
  clavicle's length, so the part of the drag along the clavicle is dropped.
- In combined mode the free-rotation ball at the centre of the rotate gizmo lies under the translate centre and cannot
  be taken; use rotate only for it. Esc does not cancel a gizmo drag (as before).
- Joint handles are picked on screen (10 px). Where two joints of a pose fall on the same pixel, the joint of the
  selected wrestler wins; turn the view to reach the other.
- A joint drag of an IK limb solves the frame on the UI thread two to six times per pointer move.
- The Hand of an arm in pure FK is moved by its IK target, which the arm ignores until IK ↔ FK goes below 100.

**Chain drawer**

- The clip data of the cards is part of the project (about 10 to 20 KB for each distinct clip): it is in the saved
  file, the autosave, every recovery snapshot and every undo step in memory, the solver receives it with the project,
  and the Script panel shows it among the fields it does not know. **Clone to new tab** hands the project over through
  the browser storage (about 5 MB), which a very long chain can exceed. A project that is saved with cards and then
  baked into the library (`tools/branch.mjs bake`) keeps them in the library's project file; use **Clear** before
  **Save** when that is not wanted.
- A card of a folder file knows its folder by name only, because a file handle cannot be written into a project file
  and the browser does not tell the path of a folder. Two folders of one name (the `Male` folders of two techniques)
  cannot be told apart: the card plays the file of its name in the connected folder of that name. While no such folder
  is connected the card is missing.
- **Return to Quick Load** adds an entry to the clip list, which is not part of the undo history: undo takes back the
  change of the card, and the entry stays in the list.
- The cards are not mirrored by mirror and not retimed by a timing change: each card is a clip of its own. The
  **Loop** switch and whether the drawer is open are not stored.
- The preview cuts at every seam whose poses differ; it does not blend.
- A card of one wrestler plays the timeline for the other wrestler, at the frame rate of the timeline, as Quick Load
  does; an edit of the timeline afterwards makes the measured seams of such a chain stale until the next preview.
- The frames are solved on the UI thread when they are first shown, and the files of a connected folder are read (FBX
  files fitted) when the preview starts, so a long chain takes a moment to prepare.
- Seam hints are rules of thumb. The directions use the Root Travel yaw of each wrestler at the end of the earlier card,
  so they read oddly for a wrestler lying on the mat. Body parts are named from Unreal bone names; other bones keep their
  own names.
- The measurement after each change of the cards builds every card again; with many cards of connected-folder FBX files
  this takes a moment, and a fitted file shows its import messages when it is first read.
- The outline in the viewport is drawn with 1-pixel lines and has no fingers; the hints offer no automatic fix, by design.

**Drivers**

- The aim of a head LookAt is approximate on frames where `fk.neck_01.rot` has an offset (the group status says
  so). LookAt is exact only for the head, the neck and the limb bones.
- An edit of a driven channel does not show while its group is on; the editor warns but does not redirect the edit.
- Scripts from a file, a clip, an imported FBX or another tab do not run until they are trusted; until then the
  viewport, the bake and the export lack their motion (with a warning). There is no fallback to the baked curves of
  an FBX.
- The script scope is not a sandbox, and a single long statement without a loop is not interrupted.

**Validation, mat check and Push apart**

- The mat check uses spheres on the joints. It does not see a shin or a forearm lying flat between two joints, the
  fingers or the toes beyond the ball of the foot, and a mat that is not the plane y = 0.
- The tolerance (1.5 cm) and the volumes are fixed in `editor/ext/matcheck.js`; only the body radii come from the rig
  profile.
- Push apart moves one channel of one wrestler and checks the frames of its track only. A move can cause other
  problems on those frames (the message says so) and, through Body Follow or a grip of the opponent, on others; the
  bake after the click shows them in the report.
- A limb that contacts hold, or a part that no channel can move far enough within 60 cm or 90°, is not cleared; the
  fix is refused, or the message counts the frames that are still reported.
- Push apart works on the report as it was baked. After an edit it acts on the frames of the row as they are now.
- The offsets are found with the UI-thread solver, so a click on a long range takes a moment (about 30 ms for a range
  of ten frames on the test machine).

**Foot lock**

- The contact point of a foot is the ball, about which the foot roll of the editor turns. A heel planted with the
  toes raised is not found, and a foot that pivots on its heel is held at the ball.
- A foot pin holds the ankle target at zero roll and the yaw; the roll stays as keyed. A foot that turns more than 20°
  in a range is listed unchecked, because its pin would hold one direction.
- The wrist height of a hand on the mat depends on how the hand is placed. A hand that rests on its back or its
  knuckles can lie higher than the default **Max height**; raise it to find such hands.
- Detection solves every frame on the UI thread. It takes a few hundredths of a second for the clips of the library
  (about 0.1 ms per frame and wrestler); the page waits meanwhile.
- A pin that the limb cannot reach is reported by the validation as for any contact ("cannot be held").

**Floor anchor**

- A released pin is split by the frames on which the drag moved the wrestler (see
  [Floor anchor](#floor-anchor)), which adds one or two contacts per pin and drag: the contact list and the CONTACTS
  rows of the timeline grow. Shift on release keeps one contact per pin; that contact then moves for its whole
  interval and can show a problem on the frames on which Root Travel did not move with it.
- Only the pins that act on the playhead are released and re-pinned. A contact of the wrestler that acts on other
  frames keeps its place, also where the drag moved the wrestler: after a drag that changed the rest value or set the
  first key of Root Travel (every frame moves), the mat pins of other intervals are where they were. Alt moves every
  mat pin of the wrestler.
- Between an unmoved frame and the playhead a hand or foot follows the blend of a contact (ease in and out), and Root
  Travel follows its own curve between the keys. Where the wrestler stands still before and after, the two agree.
  Otherwise the limb can lead or lag the body on those frames, and after a large move the validation can report there
  a limb that cannot reach. A knee or elbow pin is free between its parts, and while it fades the validation can
  report that the pin is missed.
- A frame counts as moved from a change of 0.001 cm or degrees. An eased Root Travel curve is that close to the old
  one a few frames before the next key, so the third part of a split can start a few frames before that key.
- The pin switch of the inspector (CONTACT PINS) ends the contact under the playhead only: a later part of a split
  pin stays.
- With an active track that has keys on both sides of the playhead, an uncommitted Root Travel edit reaches the solver
  as one key of the sampled composite, on the playhead only. Body Follow smoothing averages that key away in the
  preview, so the pins can seem to hold although the stored key moves the wrestler out of their reach. This is so for
  every live edit of Root Travel under tracks, not only for the anchor.
- With Body Follow smoothing or lag (`follow.smooth`, `follow.lag`), the body follows the Root Travel of the
  neighbouring frames. A key that the anchor sets on one frame therefore bends the body towards the frames around
  it, in the preview as in the result; the pinned limbs land where the move puts them.
- Once released, the pins stay released for the rest of the drag, even when the drag comes back within reach. Esc
  cancels the drag.
- All pins of the wrestler are released together, not only the one that cannot be held.
- The anchor is picked on the plane of the mat, so it cannot be grabbed in a view that sees the mat edge-on (the
  orthographic side views).
- The anchor is drawn over the bodies, like a gizmo, and a press on it takes precedence over the body behind it.

**Export and Unreal**

- `api.exportClip` overwrites the Sampling, Root space and Root motion options of the panel.
- `motion_metadata.json` and `contacts.csv` have fixed names.
- The GLB includes the mesh and can be large (about 83 MB per wrestler for the game characters); writing it can take
  long.
- The Unreal scripts have been checked against a mock `unreal` module only. Whether the Unreal FBX importer accepts
  every file with the comment block has not been checked in Unreal.
- A custom notify class without a `notify_name` property shows its class name in Unreal, because the Python API
  cannot set the name of the notify event; the import script warns once per class.
- Only the bundled `unreal_import_animations.py` adds the "Contacts" notify track. `tools/unreal_import_wrestling.py`
  adds contact curves only.
- The editor block is read from ASCII FBX only; a binary FBX is always fitted.
- `tools/notifies_decode.py` checks class paths more strictly than the editor, which only warns.

**Automation**

- `api.loadCharacter(url)` uses `fetch`, so `file://` URLs need a browser started with `--allow-file-access-from-files`,
  as `tools/cdp.mjs` does.
- Bake and export through the API solve on the UI thread.

**Viewport**

These issues were reported by the viewport audit and are not fixed:

- a stale bounding sphere;
- F skews the orthographic views;
- the handle geometry leaks.

## The branch library

`Branch/` holds one paired clip for every entry of `Animation_Branch.png`: both wrestlers on one timeline, 60 fps,
with Anim Notifies. `tools/branch_tree.mjs` is the tree as data and names the source of every entry;
`node tools/branch.mjs export` builds the folder from it. `Branch/INDEX.md` lists every entry with its clip, status,
length, end position and winner. `Branch/WALKTHROUGH.md` shows how to load, create and export a clip by hand.
`tools/notify_classes.mjs` names the Blueprint class of every notify, and `tools/clip_meta.mjs` holds the ruleset
legality and the response data of the techniques (see [Anim Notifies of every clip](#anim-notifies-of-every-clip) and
the section after it).

| Folder | Contents |
| --- | --- |
| `Branch/<Series>/<Move>/` | One entry of the tree. Names follow the PNG; `/` becomes `-` and the apostrophe is dropped. Series that the PNG nests (the four Fireman's series, the four Head Chancery series) are folders inside their series, and outcomes that the PNG nests under a move are folders inside that move. |
| `…/<Move>/Male/`, `…/Female/` | `<clip>_A.fbx` (the wrestler who performs the technique), `<clip>_B.fbx` (the opponent), `<clip>.notifies.json` (the notifies sidecar) and `<clip>.motion.json` (the editable project). |
| `…/<Move>/sheet.png`, `entry.json` | Eight frames of the male clip, and the record of the entry: source file, side, start and end position, timing, notifies, validation counts per sex. |
| `Branch/Match Flow/` | The clips around the wrestling: Warmup, the walk to the starting line (the Top / Down starts with the 1 s set and the whistle), Neutral, Out of Bounds, Clock Expires, Stalemate, the two looping ties (Tie Loop Top-Down, Tie Loop Neutral), Pinfall, Tech Fall, and the result. In the game (2026-12-05) the match intro plays Warmup (or its mirror image) for both wrestlers, then To_The_Starting_Line (`T_StartNeutral`) from its first frame, which is the Warmup's last (STAND_OUT); the whistle of the first period falls at its end, where the stance loop blends in. The clips are used as exported. |
| `Branch/Not in the branch/` | Clips of the set that the PNG does not name: whole techniques, and the other side of a sided technique that the PNG lists without a side. |
| `Branch/Mirror images/` | The mirror image of every technique that has no side. |
| `Branch/Game originals/` | The clips that were in the game (`Techniques`, `Position idles`, `Locomotion`), imported from the Unreal export and baked at 60 fps; `original 30 fps/` in each sex folder holds the files as Unreal exported them. The nine locomotion clips have one wrestler. `Position idles/<POS> (mirror image)/` holds the mirror image of each of the eight idles (`S_<POS>_Mirror_A.fbx`, `_B.fbx`, `.motion.json`, `.notifies.json`), on which the Left and mirror-image clips start and end; they are made from the idles with the editor's whole-clip mirror (`node tools/branch.mjs mirror-idles`) and have no Unreal original. |

Numbers of 2026-11-29: the PNG has 341 entries in 40 series. 126 of them are served by clips of the first set and
215 by 90 source files written for the branch (`moves/br_*`). With the clips outside the PNG and the mirror images the
library has 620 entries and 75 game originals, for male and female: 2,480 FBX files of the set and 264 of the game
originals, about 890 MB. On 2026-12-01 the near-fall ladder added three entries to Near-Pin (`moves/br_nearpin/NearFall2.mjs`
to `NearFall4.mjs`) and their three mirror images: 626 entries, 2,504 FBX files of the set. The integration of the same
day (the Peterson and hip over ladders, their escapes to the base, the Top / Down starts with the set, the tie loops, and
the clips these replaced, now under `Not in the branch`), and that of the late turns and the cradle and tilt ladders,
bring the library to 726 entries, all exported, for male and female: 1,452 sex records in `manifest.json`, 2,904 FBX
files of the set (with 726 `entry.json`, 726 sheets, 1,452 sidecars and 1,452 projects), plus the 75 game originals.
341 entries are those of the PNG, 51 of them end on another position than the PNG's parenthesis.

### Conventions

- **A is the left character and performs the named technique.** B is the opponent. When the wrestler who is held or
  underneath performs it (escapes, counters), he is still A and the clip starts on the position with the roles
  exchanged; `entry.json` then says so under `from`, for example `NEARFALL (A bottom)`.
- **Success is A's, Fail is B's.** The `Outcome` notify names the winner. Where Fail and Success of a move lead to the
  same place, for example both to Top / Down, the label alone says who wins, and the winner ends on top. Such a Fail
  clip shows the opponent taking advantage of sloppy execution by A; the game delivers it as the result of ill-timed
  earlier choices by A. `INDEX.md` would mark a clip that breaks the rule with **not on top**; there is none.
- **The Pin Series is the entry to Near-Pin, Near-Pin scores.** Since 2026-12-01 a successful turn of the Pin Series goes
  straight on to the near-fall ladder, with no response window between them, and breaking the opponent's base is no
  longer required. Turk Success leads to the near-fall ladder; Arm Bar, Far / Near Cradle and Tilt Success lead to the
  ladder of their hold; in the Pin and the Par Terre Series (Double Arm Bar, in the Pin Series only, as well: see "The
  arm-bar holds and their ladders"). The turns are the late versions (`*Late` specs): setup and
  Success are those of the turn, the Fail is a late turn that the opponent punishes. A clip that leads to the Pin Series
  shows no back exposure; a clip that leads to Near-Pin shows the exposure.
- **60 fps, durations unchanged.** The sources are written with 30 key frames per second; the export doubles every
  frame number and bakes every frame. Clips written for the branch are 2 to 3 s long. Clips of the first set and the
  game originals keep their length, except the Reverse Lift (`moves/parterre/ReverseLift.mjs`), redone on 2026-12-03
  at Mr Shabazz's request: 2.07 s (Fail) and 2.63 s (Success) since the second pass of the same day (two deliberate steps, a continuous lift into the throw), before 1.33 s and 1.57 s.
- **A Scrap is a scramble.** Scrap Success ends with A in the better place, Scrap Fail with B there. A scrap shares the
  first frames of its technique.
- **Success and Fail are the same up to the boundary.** Since 2026-12-01 the two clips of a move, and a scrap that
  branches off its setup, are identical on every frame from 0 to the boundary at 60 fps (0.000 cm, every joint, both
  sexes). The editor's curves are local cubics: the last setup segment also follows the first key after the boundary,
  and that key differed between the branches (up to 16 cm at a hand or an elbow). The spec builder (`tools/dsl.mjs`,
  `shareBranches`) therefore gives both clips one more key after the boundary, the same in both: every channel at a
  blend of the two branches on that frame, between boundary + 1 and boundary + 4 (spec frames, 30 per second) and
  before the first key of either branch. The frame, the blend (`avg` the average, `hold` the average with the elbow and
  knee planes held from the boundary, `mid` halfway to the setup's own motion carried on), the timing into the key and
  the weight of the Success branch are the ones that add the least joint acceleration in a search over the baked 60 fps
  clips, then give the fewest validation findings; the spec records the choice as `share: { frame, mode, ease, weight }`.
  A scrap names its move in `branchOf` and gets the same key. `share: false` keeps a move as written. The 11 moves whose
  branches already agreed (the late turns among them) get no key and were not exported again.
- **Left and right.** A sided technique is written right-handed; the left clip is its mirror image.
- **Par terre: the bottom wrestler's legal defence** (Mr Shabazz, 2026-12-03; UWW Art. 44). In every lift from par
  terre (the Lift of the Par Terre Series and the Reverse Lift of the Lift Series, Success and Fail) the bottom
  wrestler never grips, peels or hand-fights the lock, the top wrestler's grips or his arms. His only defences are
  flattening and widening his base, shuffling along the mat (short scoots, never fleeing, which Art. 44 forbids) and
  burying his head and arms between the top wrestler's legs, the arms open: no closed arms and no blocking with the
  elbows or knees, no active use of the legs (Greco-Roman), no two closed arms (freestyle). In a Fail the defence works;
  in a Success the top wrestler overcomes it.
- **Planted feet.** A spec can list the ranges in which a foot is planted (`footLock`, `tools/BRANCH_AUTHORING.md`);
  the export holds each with a mat pin of the editor's foot lock, so the foot does not slide. Used by the two lift
  clips since 2026-12-03.
- **No unnecessary movement** (Mr Shabazz, 2026-12-03: "Make the movements fluid, with no unnecessary movement, to
  properly demonstrate the technique being performed"). A clip shows the technique and nothing else.
  - No feints, test bridges, probing or slapping hands, hand fights that are not the technique, second attempts, or
    exchanges after the technique has worked (snap-downs, re-posts, drives).
  - At most three distinct steps per wrestler in a clip (Mr Shabazz: "no wrestler's footwork should employ more than
    three distinct steps"). Both feet moving together (a hop, a sprawl, the heels walked in) are one step. Planted feet
    stay planted.
  - The end is one settle key into the position, then a hold, with no head bobs and no rocking of the hips.
  - No bounces after a landing ("dramatically reduce the defensive player bounces from throws"). A wrestler who is
    thrown, tripped or taken down absorbs the impact in one motion and stays down, settling by at most about 3 cm.
  - Every spec was re-authored this way on 2026-12-03, except the two lift clips (the choreography Mr Shabazz asked for,
    `calm: false`).
  - The spec builder also thins the keys (`CALM` in `tools/dsl.mjs`). A key goes when the straight motion between its
    neighbours passes it within a tolerance for each part of the body: trunk 7 cm, head 12, elbows and hands 12,
    knees 10, a planted foot 3.5.
  - A foot that travels between the remaining keys takes one step: it stays planted, swings at the highest point the
    removed keys gave it, and is planted again (a shuffle becomes one step).
  - Never dropped: the first and last keys, the boundary, a key that starts or ends a grip or a knee pin, `reseat`
    keys and the keys around a `hold`.
  - `calm: false` keeps a spec as written, and `calm: { trunk, head, arm, knee, foot, step, keep: [frames] }` tunes it.
    `CALM_DEBUG=1` prints which keys stay.

### Neutral cues (2026-12-03)

The entries from neutral are chosen from what the opponent shows, never at random (`TODO.md` 2.6, approved by
Mr Shabazz). `Branch/Match Flow/Neutral cues/` holds what a wrestler can show (source
`moves/br_neutral/NeutralCues.mjs`, 38 clips for both sexes):
- six stance loops: left lead, right lead or square, each upright or low;
- six stance changes, each one hop;
- six hand clips (guard high or low; a reach low or high with either hand), layered from the spine in the game;
- the in-place steps of the right-lead and the square stance (the game's `L_StepF/B/L/R` serve the left lead);
- since 2026-12-04 the same four steps in each of the three low stances (`N_StepLeftLeadLowF/B/L/R`,
  `N_StepRightLeadLow…`, `N_StepSquareLow…`): the hips at the low stance's height, the same cycle and the same in-place
  convention, states `Cue.Stance.*`, `Cue.Level.Low` and `Cue.Motion.*`.
`Neutral (idle movement)` now plays `N_StanceLeftLeadUpright`, which is the NEUTRAL idle with one breath, and
`NeutralIdleMovement` is under `Not in the branch`.

Each cue clip carries what it shows as notify states named like gameplay tags, one track for each kind of cue:
`Cue.Stance.*` (`Cues_Stance`), `Cue.Level.*`, `Cue.Hands.*` and `Cue.Motion.*`. A stance change switches its stance state
at the hop. The game reads the cues of `TODO.md` 2.6 from the clips that play (2026-12-04). The spec field is
`states: [[first, last, name, payload?, wrestler?]]`, and a mirror image exchanges Left and Right in the names.

They are the one exception to "one paired clip per entry": one wrestler each (`solo: true` in the spec). They follow
the convention of the game's `L_` clips exactly:
- one FBX `<clip>.fbx`;
- the left player's slot (X = -70, facing +X);
- the root bone static and the hips not travelling: no root motion; the character's movement carries the wrestler,
  and a planted foot slides back under the hips at the speed of travel, as in `L_StepF`.
This was checked on the FBX curves: root translation 0 throughout, pelvis X and Z constant, as in `L_StepF` and
`L_Idle`. `manifest.json` marks them `solo: true`. The import script brings each one in as a single sequence named
like the clip. B stands still on his mark in the editor projects and is not exported.

**The high reach, its way back (2026-12-06).** Mr Shabazz reported "hand anomalies"; in the game the elbow of
`N_HandsReachHighL/R` jumped 55 cm in one frame. The editor's arm takes the elbow's direction from a reference fixed to the
chest (`tools/dsl.mjs`, arms). On the line through the shoulder along that reference (forward, up and in) the arm has no
elbow direction, and the high reach lies 18 cm from that line. The hand's way up was taken 12 cm round the line on
2026-12-04 (`via`, frame 3). Its way back was still the straight one and passed 1.5 cm from the line on frame 10: the
reference turned 123 degrees between two 60-fps frames and the elbow went over the top, from 20 cm above the shoulder to
23 cm below it in one frame.

The elbow's direction on the keys cannot cure that. Keys sit on the 30-fps frames and the export samples the frames
between them: with the hand's path kept and a direction written on every frame of the way back, 24 cm remained on one
frame. So the hand now comes back through the place it went up through (`via` again, on frame 10, with the elbow out and
half down: `[0, ±1, -0.5]`), and the last segment arrives with `out`.

| Largest step in one 60-fps frame, male (female) | before | after |
|---|---|---|
| Elbow, library FBX | 44.7 cm (39.0) | 12.5 cm (11.6) |
| Elbow, MetaHuman solve (`Tools/branch_solve.py`) | 46.8 cm (42.1) | 12.7 cm (11.7) |
| Any joint of the MetaHuman | 57.5 cm (52.0) | 14.8 cm (14.1) |
| Hand, library FBX | 10.0 cm (9.3) | 9.7 cm (8.9) |
| In the game after the whistle: the player's elbow against his shoulder | 46.6 cm (41.9) | 12.7 cm (13.0) |

What stayed: frames 0 to 14 at 60 fps (the way up and the reach) are the same in every joint; the reach target, the
frames of the keys 7 and 13 (the hand is back on 13 and still to 15), the 0.5 s, the notify state
`Cue.Hands.ReachHigh.*` and `Outcome_Done`; the low reaches (not exported again). What changed: the hand and the elbow of
the reaching arm on frames 15 to 25, the hand by 14.1 cm at most (female 13.1, on frame 20). The way up moves the elbow
11.1 cm in a frame, so the clip's largest step is now its own speed. A smaller detour is worse: 9 cm from the old path
leaves 15 cm elbow steps, 6.5 cm leaves 22.

### Position idles of the library (2026-12-04)

Mr Shabazz: "These require idles (1s-1.5s)". Two positions that clips end on had no idle of their own, unlike the
game's eight under `Game originals/Position idles/`. `Branch/Match Flow/Position idles/` now holds one for each,
from `moves/br_idles/PositionIdles.mjs`:
- `S_PARTERRE`: the par terre down position, where the Par Terre and Lift Series clips end;
- `S_TOP_RIGHT_SIDE`: the referee's position with the top wrestler on the bottom wrestler's right side, where the
  Top / Down starts from the right end.

Each is a paired loop of 1.2 s, male and female, that starts and ends exactly on the position, with one breath and
nothing else. The breath key keeps the start's reach (`keepReach`), so straight arms stay where they are. A clip that
ends on a position with the roles exchanged, "(A bottom)", plays the same idle with the characters exchanged, as the
game does with `S_TOP`. The mirror images in `Mirror images/` serve the Left clips.

Checked on all joints with the editor's probe: every clip that starts or ends on either position, authored and
mirrored, both sexes, matches the idle (or its mirror image) within 0.5 cm. Covering the Hips (par terre) and the
Leg Lace Fail needed `reseat` on their last key so that the end grips seat afresh.

### Anim Notifies of every clip

| Notify track | Name | Where | For |
| --- | --- | --- | --- |
| `Phases` | `Phase_Setup`, then `Phase_FollowThrough`, `Phase_Defense` or `Phase_Scrap` (states) | Frame 0 to the boundary; the boundary to the end | Which part of the clip is playing |
| `Windows` | `BranchWindow_A` (state, on A's sequence only) | Frame 0 to the boundary | The frames in which A's player or NPC can decide the branch |
| `Windows` | `BranchWindow_B` (state, on B's sequence only) | 40 % of the setup to the boundary | The same for B. The game compares the two responses |
| `Windows` | `BranchWindow_A`, `BranchWindow_B` of a continuation clip (states, one per sequence) | The frames of the spec's `window`; the rungs of the near-fall ladders open both on frame 0 and close them where the settle begins; the tie loops open them on 'LoopStart' (frame 0) and close them 0.1 s before the end | A clip without a boundary that goes on to another clip. Payload: `window: "continuation"`, `wrestler`, `role`, `closes` (the mark on the closing frame, `Settle`, or `Window end`), `next` (the clip that follows when nobody responds), `technique` |
| `Count` | `NearFall_Criteria` (state, both sequences) | Where the wrestler on the bottom is inside the near-fall criteria: the source's frames, or measured (`criteria: 'auto'`: not facing the mat, and both shoulders within 25 cm of the mat (24 cm female), or the lower shoulder on the mat with the line of the shoulders at 45 degrees or less, or the chest at 45 degrees or less with the head on the mat, or, since 2026-12-04, the back flat to the mat (the chest at 30 degrees or less from the ceiling) with the lower shoulder within 25 cm). Since 2026-12-04 also every clip with back exposure outside the ladders: a throw, trip or turn with a `Landing.*` state, and a clip that starts in a hold with a wrestler held on his back (scored) | Near-fall points: the game adds up uninterrupted criteria time across clips. Payload: `count: "criteria"`, `bottom` (`A` or `B`, the wrestler on the back), and `scored: false` in a clip that leads into a ladder (the points start with the first rung) |
| `Count` | `Shoulders_Down` (state, both sequences) | Every frame on which both shoulders of the bottom wrestler are flat on the mat, measured on the baked clip of each sex (`down: 'auto'`: both shoulder joints at most 18 cm above the mat, 17 cm female, with the chest facing up, 60 degrees or less) | The fall: the game adds up contiguous down time across clips, and 1 s is a fall. No sequence other than a fall shows 1 s. Payload: `count: "down"`, `bottom` |
| `Flow` | `Branch` | The boundary frame | The last frame that the Success and the Fail clip share |
| `Flow` | `Outcome_Success`, `Outcome_Fail`, `Outcome_ScrapSuccess`, `Outcome_ScrapFail`, `Outcome_Scrap`, `Outcome_ScrapStalemate`, `Outcome_Done` | 6 frames before the last frame | The result. Payload: `series`, `entry`, `result`, `winner` (`A`, `B` or `none`), `winnerRole`, `next` (the parenthesis of the PNG), `endsOn`, `technique` |
| `Flow` | `TurnPair180` (only in a clip whose end position is `<POS>_TURNED`) | The last frame | The clip ends on its position turned 180° about the pair origin (built with `rot180`: Back Heel Trip Success on `BROKEN_TURNED`, Head Chancery Drive Opponent Success on `NEARFALL_TURNED`, 2026-12-04). The game turns the pair 180° about the pair origin, as `RotOnSuccess` does to `PairYaw`, so the next clip, which starts on the base position, joins without a jump. Payload: `yaw: 180`, `pivot: "pair"`, `endsOn` (the base position, for example `NEARFALL`) |
| `Events` | One per mark of the source, for example `Grip`, `LevelChange`, `Lift`, `Impact`, `Mat`, `Exposure`, `Control`, `Break`, `Whistle` | The frame of the event | Sound, effects, scoring |
| `Cues_ThrowStart`, `Cues_ThrowLift`, `Cues_ThrowAmplitude`, `Cues_Landing` | `Throw.Start.Standing` / `.ParTerre`, `Throw.Lift.Full` / `.Partial` / `.None`, `Throw.Amplitude.Grand` / `.Short`, `Landing.Danger` / `.Prone` / `.Flank` / `.Chest` (states, on the sequence of the wrestler thrown) | From the lift (or the start of the fall or the turn) to the landing; the landing while it holds | The UWW points (Art. 35 to 38, `TODO.md` 2.2), with the game's control and back angle. Measured per rig (2026-12-04, see "UWW scoring states, tie cues and the new clips") |
| `Cues_TieWeight`, `Cues_TieArm`, `Cues_Level`, `Cues_Stance` | `Cue.Tie.Weight.*`, `Cue.Tie.Arm.*`, `Cue.Level.*`, `Cue.Stance.*` (states, each wrestler on his own sequence) | The frames in the tie of the tie loops and the tie clips | The entries from the tie (`TODO.md` 2.6). 2026-12-04 |

A clip without a branch (starting positions, match flow, hold clips) has the `Outcome` notify and its events only, unless
its source gives `window` (a continuation clip, above) or `count`. A source file can set its own windows with
`window: { A: [from, to], B: [from, to] }`, and count states with `count: { criteria: [[from, to]], down: [[from, to]] }`
or `down: 'auto'` (per branch of a move: `count: { bottom: 'A', down: 'auto', S: {...}, F: {...} }`; frames of the source,
see `tools/BRANCH_AUTHORING.md`).
In the editor the windows appear
in the WINDOWS rows of the timeline, where they can be moved and resized and an ideal frame can be marked as
`SweetSpot_A` or `SweetSpot_B` (see [Response windows](#response-windows-windows-lane)); the library clips have no sweet
spots yet. In Unreal the tracks arrive as
`ME_Phases`, `ME_Windows`, `ME_Flow`, `ME_Events` and `ME_Count` (and `ME_Cues_<kind>` for the cue states: one track per kind of tag, `Cues_Stance` for `Cue.Stance.*`, `Cues_TieArm` for `Cue.Tie.Arm.*`, `Cues_ThrowLift` for `Throw.Lift.*`, `Cues_Landing` for `Landing.*`).

**Notify classes (2026-12-04).** Every notify of the library names the Blueprint class of its kind and carries its
payload a second time as `payload.properties`, the instance variables of that class. The import script creates the
notify with the class and sets the properties, so the payload reaches the game. The classes are the game's, in
`/Game/Anim/Notifies` (`Tools/src_notify.py`); the table is `tools/notify_classes.mjs`.

| Kind | Notifies | Class | Properties |
| --- | --- | --- | --- |
| outcome | `Outcome_<Result>` | `BP_AN_Outcome` | `Series`, `Entry`, `Result`, `Winner`, `WinnerRole`, `Next`, `EndsOn`, `Technique`, `NotifyName` |
| turn | `TurnPair180` | `BP_AN_TurnPair` | `Yaw` (number), `Pivot`, `EndsOn` |
| event | Every other instant notify: `Branch` and the marks | `BP_AN_Event` | `Label` (the mark as written, for example "Grip broken") |
| window | `BranchWindow_A`, `BranchWindow_B` | `BP_ANS_Window` | `Wrestler`, `Kind` (`branch` or `continuation`), `Closes`, `Next`, `Technique` |
| count | `NearFall_Criteria`, `Shoulders_Down` | `BP_ANS_Count` | `Count` (`criteria` or `down`), `Bottom`, `Scored` (true or false) |
| cue | States named like gameplay tags (`Cue.*`, `Throw.*`, `Landing.*`) | `BP_ANS_Cue` | `TagName` |
| phase | `Phase_<Name>` | `BP_ANS_Phase` | `Phase` |

- The class path has the form Unreal loads: `/Game/Anim/Notifies/BP_AN_Outcome.BP_AN_Outcome_C`.
- A property is a string unless the table says otherwise; a payload field that is missing gives an empty string.
- `export`, `game` and `mirror-idles` write the class and the properties as they bake. `--outcome-class <path>` replaces
  the class of the Outcome notifies, `--notify-classes <file.json>` other entries (`{ "<kind>": "<path>" | null, "dir":
  "/Game/Other" }`), and `--notify-classes none` exports without classes.
- `node tools/branch.mjs stamp` writes them into the clips that are already on disk, without baking: the sidecar, the
  project (`<clip>.motion.json`) and `entry.json` of every entry, then the index. It writes only files that change, so
  a second run writes nothing. The FBX files are not touched; the editor block inside them keeps the notifies as baked.
- A notify that names another class keeps it. A state of no listed kind gets none.
- Without the classes in the project the import still completes: the script warns for each class path and uses its
  default classes.
- The game's asset pipeline maps the same notifies to the same properties when it annotates its own sequences
  (`map_notify` in `Tools/50_branch_assets.py`). On 2026-12-04 both gave the same class and properties for all 14,020
  notifies of the manifest.

### Ruleset legality and response data (2026-12-04)

Two facts the game needs and a clip cannot show by itself are kept in `tools/clip_meta.mjs`, keyed by spec id, apart
from the specs in `moves/`. `node tools/branch.mjs index` merges them into `entry.json` (`sexes.<Sex>.legal`,
`sexes.<Sex>.response`) and into every record of `manifest.json` `clips` (`legal`, `response`); every export ends with
the index. Nothing is baked. The records of `gameOriginals` and `solo` carry neither.

**`legal`** (every clip): which rulesets allow the technique (`TODO.md` 2.2).

| Field | Contents |
| --- | --- |
| `folk`, `free`, `greco` | true or false: NCAA folkstyle, UWW freestyle, UWW Greco-Roman. The Success and the Fail of a technique carry the same values |
| `conditions` | The folkstyle conditions that apply: `noSlam`, `controlledTrip`, `headlockWithArm`, `noChoke`, `noHandsLocked`, `noCutBack`, `noBackTrip`, `handsOffFace` |
| `checks` | For each condition: true (met), false (not met) or null (open) |
| `why` | The reason for every false value and every condition |
| `review` | A note where the ruling is the designer's to make |

- Folkstyle has no par terre. Greco-Roman has no leg attacks, no holds on a leg, no leg rides, and nothing that starts
  from a position only those reach; trips stay on by `TODO.md` 2.6, with a review note. Freestyle allows everything.
- `noSlam`, `controlledTrip` and `headlockWithArm` are measured from the contacts of the technique's Success clip each
  time the index is written. A throw is under control when a hand of the thrower holds the opponent on the frame of the
  landing mark (`Impact`, `Mat`, `Landed`, `HipOnTheMat`, `HandsOnTheMat`). A check that fails sets `folk` to false.
- The other conditions need the joints. `node tools/legality_review.mjs` measures them on the clips, and the rulings
  are entered in `REVIEWED` of `tools/clip_meta.mjs`.
- On 2026-12-04, of 253 techniques: 16 are par terre (off in folkstyle), 98 are off in Greco-Roman, and two throws
  fail `noSlam` (the Back-step throw and the Whizzer hip-over), while 24 lifts, throws and trips pass. The review for the designer is `_work/legality_review.md`.

**`response`** (the clips in which the wrestler underneath or held acts: 48 specs, 376 clips): what the move needs
and how it ends (`TODO.md` 2.7). The names are those of the game's masks (`Tools/lib_meta.py`).

| Field | Contents |
| --- | --- |
| `class`, `also` | The option it is offered under (`escape`, `reversal`, `sitout`, `bridge`, `turnin`, `turnout`), and further options its movement contains |
| `route` | The technique in a few words |
| `posture` | The posture it starts from, one or a list: `BellyDown`, `Base`, `Seated`, `SideLying`, `BackExposed`, `Bridging`, `Standing` |
| `supports` | The mat supports it needs: `HandL`, `HandR`, `ElbowL`, `ElbowR`, `KneeL`, `KneeR`, `FootL`, `FootR`, `Head`, `Shoulders` |
| `free` | The limbs and joints that must be free to move: `ArmL`, `ArmR`, `LegL`, `LegR`, `HipL`, `HipR`, `ShoulderL`, `ShoulderR`, `Neck` |
| `side` | `In` (it turns toward the opponent), `Out` (away from him) or `None` |
| `opponentSide` | Where the opponent is when it starts, seen from the performer: `L`, `R`, `Front`, `Behind`, `Above` |
| `hold` | `compatible`: the restraint of the start position (`Waist`, `LegRide`, `FrontHead`, `RearStanding`, `SingleLeg`, `Chest`, `Cradle`, `Tilt`, `ArmBar`, `Peterson`); `clears`: the restraints a success removes; `requires`: what the opponent must be doing; `blockedBy`: restraints that rule it out |
| `start` | `position` (the clip's `from`) and `contacts`: the grips on the first frame |
| `end` | `position`, `posture` of the performer, `onTop` (`A`, `B` or null on the feet), `holdCleared` (false when the clip ends under the same restraint), `contacts` and `contactsFrom` |

- The table is written for the clip as authored. A mirror image has left and right exchanged in `supports`, `free` and
  `opponentSide`; `side` stays, because it is relative to the opponent.
- A contact is `{ by, effector, on, bone, type }`: who holds, with which hand, whom, on which bone.
- The grips at the end are those of the position the clip ends on, taken from the first frame of the clips that start
  there (`contactsFrom: "position"`). A clip records its last grips some frames before its end, so its own last frame
  is used only where no clip starts on that position (`contactsFrom: "clip"`).
- The index names a spec that starts with the roles exchanged ("(A bottom)", "(A held)") and has no entry in the table.

### The near-fall ladder (Near-Pin, 2026-12-01)

The near fall is a ladder of single clips (`moves/br_nearpin/NearFall2.mjs`, `NearFall3.mjs`, `NearFall4.mjs`; proposed
in `TODO.md` 2.5). Every rung starts and ends exactly on NEARFALL (`PA`, `PB`: A on top across B), so the rungs chain
into each other, into F (Pinfall) and TF (Tech Fall), and, with the roles exchanged, into Neck Bridge, Turn in and Turn
out. Each rung adds criteria time, so the points equal what the player saw; the last 0.5 s of each is the settle, B flat
with both shoulders down, below the 1 s fall count. The Fail entries of Neck Bridge, Turn in and Turn out lead back to
Near-Pin (the ladder continues); a response by the bottom wrestler inside a rung leads to an escape.

| Entry | Clip | Seconds | `BranchWindow_A`, `_B` | `NearFall_Criteria` | `Shoulders_Down` | Next | Events |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Near Fall 2 Points | `T_NearFall2` | 2.50 | 0 to 2.00 s | 0 to 2.50 s | the first frame; 2.00 s (male 1.98 s) to the end | Near Fall 3 Points | Turn, Bridge, Elbows, Buck, Settle |
| Near Fall 3 Points | `T_NearFall3` | 1.00 | 0 to 0.50 s | 0 to 1.00 s | the first frame; 0.50 s to the end | Near Fall 4 Points | Frame, Bridge, Shrimp, Regrip, Settle |
| Near Fall 4 Points | `T_NearFall4` | 1.00 | 0 to 0.50 s | 0 to 1.00 s | the first frame; 0.50 s (male 0.48 s) to the end | F (Pinfall) | Heels, Bridge, Flattened, Settle |

Criteria held without a break: 2.5 s after the first rung (2 points under NCAA), 3.5 s after the second (3), 4.5 s after
the third (4). The second and third rungs are 1 s long on purpose: each adds one second. In the first rung B turns in,
walks the heels in and bridges, posts on the elbows, bucks and turns in once more while A sinks the hips, rides the
bridge on the toes, walks both toes wide and re-grips the head; in the second B frames on the neck and the hip, bridges
into the frame, short, and shrimps away as the arch comes down while A rides it, follows the hips and re-grips the near
thigh (the bridge since 2026-12-05, see below); in the third, tiring, B bridges over the far shoulder
to roll away while A walks the left toe out and squeezes the head. Each rung is one clip, so `Outcome_Done` carries
`winner: none`; `next` names the following rung.

**The `Bridge` event of every rung (2026-12-05).** Mr Shabazz: "in the near pin series, insert an Anim Notify or verify
one exists at the moment the bottom player bridges -- the first player input after this moment advances the series to one
favorable for that player", and, for the rungs that had no bridge: "Give them a short bridge, so that the bottom wrestler
can escape or the top wrestler can continue with, once the position is established." Every rung of every ladder (nine
holds, Near Fall 2, 3 and 4 Points, both sides) and the Far Arm Bar Hop Over now shows the bottom wrestler bridge once and
carries one event `Bridge` (track `Events`, class `BP_AN_Event`, `Label` "Bridge") inside its response windows.
- The moment: the first 60 fps frame on which his pelvis is within 1 cm of the top of the arch. The mark sits on that
  frame or at most 3 frames after it, on both rigs (an arch key arrives a few frames before its frame, so some marks sit
  a frame or two before their key: Arm Bar, Double Arm Bar and Spladle Near Fall 2 on spec frame 15, the cradles' Near
  Fall 2 on 8, Peterson Near Fall 2 on 32, Tilt Near Fall 2 on 43, Double Arm Bar Near Fall 4 on 5, Far Cradle Near Fall
  4 on 4).
- New short bridges (up and down in 0.2 to 0.4 s, the top of the arch 0.20 to 0.27 s into the clip, the windows close at
  0.5 s): Near Fall 3, Arm Bar and Double Arm Bar Near Fall 3 (heels in, a bridge into A, then the shrimp as the arch
  comes down), Near and Far Cradle Near Fall 3 (a bridge into the frame on the free foot, then the shrimp), Peterson Near
  Fall 3 (a bridge off the free foot with the kick and the turn away), Hip Over Near Fall 3 (a bridge on the elbows and
  the heels in place of the sit-up) and 4 (a bridge over the far shoulder as the roll away), Tilt Near Fall 3 and 4 (an
  arch on the head off A's thighs; in 4 the free foot stays on the mat), Spladle Near Fall 3 (a bridge off the heel of the
  kicked leg) and the hop over (a bridge over the free shoulder before A hops). The hips rise 11 to 14 cm where B lies
  flat (NEARFALL, the arm bars, Peterson, Hip Over, the hop over), 10 cm in the cradles, 6 to 8 cm in the tilt and the
  spladle, where they are 32 cm up in the hold already; that is what the bridges of the same holds' other rungs do.
- Arch keys that the thinning had dropped are kept (`calm.keep`): Tilt Near Fall 2 (male only: the male clip had no
  bridge), Peterson Near Fall 2 and Near / Far Cradle Near Fall 4.
- Lengths, windows, first and last frames (the seams) and the count rules are unchanged; `Shoulders_Down` does not
  cover an arch and `NearFall_Criteria` runs through it. The falls keep their `Bridge` marks as they were.


Count states of the other Near-Pin clips. `Shoulders_Down` marks every frame on which the bottom wrestler's shoulders are
flat, measured on the exported clip of each sex (`down: 'auto'`); male first, female in parentheses where it differs:

| Clip | Bottom | `NearFall_Criteria` | `Shoulders_Down` |
| --- | --- | --- | --- |
| `T_Pinfall` | B | 0 to 2.10 s (to the Release) | the first frame; 0.35 to 0.47 s (0.40 to 0.45 s) while the heels come in; 0.90 s (Fall) to the end, so the 1 s count completes on Whistle (1.90 s) |
| `T_TechFall` | B | 0 to 0.80 s, 1.23 to 1.57 s (B is on his side in between) | the first frame |
| `T_NeckBridge_S`, `_F` | A | 0 to 1.00 s (A turns through); the whole clip | the first frames (0.05 s); 0.23 to 0.68 s (0.45 to 0.67 s) while the bridge is loaded; Fail also 2.12 s (2.15 s) to the end |
| `T_TurnIn_R_S`, `_F` | A | 0 to 0.70 s (A turns past 45 degrees); the whole clip | the first frame; Fail also 1.23 to 1.37 s (male only) and 1.97 s (2.02 s) to the end |
| `T_TurnOut_R_S`, `_F` | A | 0 to 0.77 s; the whole clip | the first frames (0.05 s); Fail also 1.38 to 1.48 s (male only) and 2.02 s (2.08 s) to the end |

The ranges were measured in the editor, frame by frame and for both sexes: criteria where the chest of the bottom
wrestler faces the ceiling at 45 degrees or less (the line of his shoulders and spine), down where both shoulder joints are
within 18 cm of the mat (17 cm female; 15.9 cm in NEARFALL). Inside the rungs the chest stays at 33.5 degrees or less
(NearFall2; 31.6 female), 30.4 (NearFall3; 29.9) and 26.0 (NearFall4; 23.6), and the bottom wrestler lifts his
shoulders within 0.05 s of the start. The last frame of every rung equals the first frame of NearFall2, NearFall3,
NearFall4, Pinfall and TechFall, and, with A and B exchanged, of Neck Bridge, Turn in and Turn out (both branches), to
the 0.1 cm of the editor's probe (all 23 joints of both wrestlers, male and female, measured on the exported 60 fps
projects); so does the last frame of the Fail clips of Neck Bridge, Turn in and Turn out against the first rung. (Arm Bar
Success ended on NEARFALL until 2026-12-04; it now ends on the arm bar's own hold and ladder, see "The arm-bar holds and
their ladders".)

**No sequence other than a fall shows the shoulders flat for 1 s** (decided 2026-12-01). The game adds up contiguous
`Shoulders_Down` time across clips. Measured on the exported 60 fps clips for every allowed sequence (each rung to each
rung, to Pinfall, to TechFall and, with the roles exchanged, to both branches of Neck Bridge, Turn in and Turn out; the
Fail clips of Neck Bridge, Turn in and Turn out back to the first rung), the longest contiguous flat time is 0.57 s
(male) and 0.52 s (female): a rung's settle and the first frames of the next clip. For this the openings of Neck
Bridge, Turn in, Turn out, TechFall and Pinfall were changed on 2026-12-01: the bottom wrestler turns into the top man
at once (in Neck Bridge and Turn out a little away from him, into the frame) and lifts a shoulder within 0.05 s. The
Fail clips of Neck Bridge, Turn in and Turn
out keep A turning until late and end with at most 0.32 s flat. In Pinfall B holds the turn until the arch gives out
on 'Fall' (0.90 s), so after any rung the 1 s count first completes on 'Whistle' (1.90 s).

**The ladders of the holds** (`moves/br_holdfall2/`, 2026-12-01). The Peterson and the hip over hold have ladders of
their own in Near-Pin, written right-handed (the left ones are mirror images): `Left / Right Peterson Near Fall 2
Points` (2.5 s), `… 3 Points` (1.0 s), `… 4 Points` (1.0 s), then `Left / Right Peterson Fall`, and the same for `Hip
Over`. A holds and scores, B is on his back (`bottom: 'B'`). Peterson and Hip Over Success of the Top / Down series lead
straight to the first rung of their hold (its first frame is where the roll leaves the pair: 0.10 cm male and 0.33 cm
female from the end of Peterson Success, 0.000 cm for the hip over); the rungs and the falls start and end on
`PETERSON_HOLD` and `HIPOVER_HOLD`. Windows 0 to 2.00 s and 0 to 0.50 s as in the generic ladder; each fall has
'Fall' at 0.50 s and 'Whistle' at 1.50 s, and the 1 s count first completes on the whistle. In the Peterson hold B's
far shoulder stays at about 21 cm, so `Shoulders_Down` there covers only part of each settle (0.25 to 0.32 s) and the
fall; in the hip over hold it covers the first frame, each settle (0.50 s) and the fall.

**Escapes to the base.** The Peterson and Hip Over rows of the Near-Pin escapes are `EscapePeterson` and
`EscapeHipOver` (`moves/br_peterson/`): the held wrestler (A, `bottom: 'A'`) builds to the base and the holder stays on
top. Success leads to Top / Down; Fail ends in the hold and leads back to the ladder (the following rung). Measured on
the exports, both sexes, for every sequence of these ladders (entry to the first rung, rung to rung, rung to the fall,
rung to both escapes with the roles exchanged, the Fail of an escape back to a rung): the longest contiguous flat time
is 0.72 s (male) and 0.70 s (female), a hip over settle followed by the first 0.2 s of the escape, and every seam is
0.000 cm except the entry into the Peterson ladder above.

**The ladders of the cradles and the tilt** (`moves/br_holdfall/`, 2026-12-01). `Far Cradle` and `Near Cradle` (no
side; their mirror images are under `Mirror images`) and `Left / Right Tilt` each have `… Near Fall 2 Points` (2.5 s),
`… 3 Points`, `… 4 Points` (1.0 s each) and `… Fall` in Near-Pin. The holds themselves never have both shoulders down,
so each has a pin of its own (`CRADLE_PIN`, `CRADLE_PIN_FAR`, `TILT_PIN`): rung 2 goes from the hold as the turn leaves
it to the pin; rungs 3 and 4, the fall and the escapes start on the pin. Far / Near Cradle and Tilt Success of the Pin
and the Par Terre Series lead to rung 2 of their hold (Tilt Success into its rung 2: 0.10 cm; the cradles 0.000 cm). The
escape series of these holds (`Far Cradle Series`, `Near Cradle Series`, `Left / Right Tilt Series`) now hold
`EscapeFarCradlePin`, `EscapeNearCradlePin`, `EscapeTiltPin` and their scrambles, which start on the pin: Success ends
on the base, Fail back on the pin (the following rung). The earlier escapes from the holds (`EscapeFarCradle`,
`EscapeNearCradle`, `EscapeTilt`) are under `Not in the branch`.

**The ladders of the arm-bar holds** (`moves/br_holdfall3/`, 2026-12-04). `Left / Right Arm Bar` and `Left / Right
Double Arm Bar` each have `… Near Fall 2 Points` (2.5 s), `… 3 Points`, `… 4 Points` (1.0 s each) and `… Fall` in
Near-Pin, on the holds `ARMBAR_NEAR` and `ARMBAR_DOUBLE`, entered from Arm Bar Success (Pin and Par Terre Series) and
Double Arm Bar Success (Pin Series); their escapes are the Near Arm Bar and the Double Arm Bar Series. See "The arm-bar
holds and their ladders".

**The ladder of the spladle hold** (`moves/br_spladle/`, 2026-12-04). `Left / Right Spladle Near Fall 2 Points` (2.5 s),
`… 3 Points`, `… 4 Points` (1.0 s each) and `… Fall` in Near-Pin, on the hold `SPLADLE`, entered from Spladle Success
of the Left / Right Legs In Series; its escapes are the Spladle Series. See "The spladle and its ladder".

**Clips that lead into a ladder.** (2026-12-05: a clip is a lead-in also when it has no `next` of its own and does not
start in a hold, and another entry of the same clip of its spec leads into a ladder (its other side, its mirror image, its
"Not in the branch" copy) or it ends on a hold with a ladder; 28 such clips carried `scored: true`, unlike their
originals.) Every clip whose `next` is Near-Pin or a hold's `Near Fall 2 Points` and that has
no count of its own (the turns and throws into NEARFALL, the cradle and tilt turns, Peterson, Hip Over and Standing
Peterson Success, the escapes back into a hold) gets measured count states on export: `Shoulders_Down` and
`NearFall_Criteria` as the clip shows them, with `bottom` from its end position. Their `NearFall_Criteria` carry
`scored: false`: the game can check the 1 s rule across the seam into rung 2 from the notifies, but the near-fall points
start with rung 2, as the ladder is designed. Thirteen of these clips ended a few centimetres off NEARFALL because A's
grips kept the offsets of an earlier key (as Arm Bar and Standing Peterson Success did); their key before the last now
restarts the hold's grips (`ENDRUN` in each file), so they end exactly on NEARFALL. Cross-Throat Success ended on the pin
it holds (`PIN_A`, `PIN_B`), 14 cm (A's head, male) and 32 cm (B's right hand) off NEARFALL; since 2026-12-01 A eases off
the pin into NEARFALL on the last key, which seats the hold's grips afresh, so it ends on NEARFALL too.

**Starts with the set, and the tie loops** (`moves/starts/*Set.mjs`, `moves/br_flow/StalemateLoop*.mjs`). The four Top
/ Down starts of the Match Flow now play the start, then hold the position for the 1 s set (TODO.md 2.3) with one breath,
with 'Whistle' 0.07 s before the end (6.33 s clips). They carry no response windows: the window belongs to the clip that
plays after the whistle. `Tie Loop Top-Down` and `Tie Loop Neutral` are looping clips for a tie (TODO.md 2.4): the last
frame is the first, so the clip plays again until the first valid input; the 'LoopStart' event marks each pass, and
both continuation windows open on it and close 0.1 s before the end, so the game reopens them on every pass.

**Late turns** (`moves/cradles/*Late.mjs`, `moves/tilts/TiltLate.mjs`, `moves/pins/TurkLate.mjs`, `ArmBarLate.mjs`,
`DoubleArmBarLate.mjs`). The Far / Near Cradle, Tilt, Turk and Arm Bar entries of the Pin and the Par Terre Series, and
Double Arm Bar of the Pin Series (since 2026-12-04), play the late versions: setup and Success are the base turn's (the
same frames), the Fail is a late turn the opponent punishes. The cradle, tilt and Turk Fails end in Top / Down with B on
top; the arm bar Fails end in Neutral (B stands up and escapes).

### The arm-bar holds and their ladders (2026-12-04)

Mr Shabazz (2026-12-04): "the clips end in Player B (Loser) rolling to their back out of the arm bar, but as a result of
the arm bar, which is not technically correct." Arm Bar and Double Arm Bar Success turned B onto his back, but the barred
arm (both arms) came out from under him as he landed, in NEARFALL, and no clip ended in the arm-bar holds, so the escapes
of the Near and the Double Arm Bar Series were never reached. Now the holds, the near fall and the escapes follow from
the arm bar:

- **The turns end in the hold.** `moves/pins/ArmBar.mjs` (played by `ArmBarLate` in the Pin and the Par Terre Series)
  ends exactly on `ARMBAR_NEAR`: B lands on his back on the near arm, which stays folded behind him under his own
  weight, and A is chest to chest as in NEARFALL. `DoubleArmBar.mjs` ends exactly on `ARMBAR_DOUBLE`: both arms stay
  behind his back; the far arm, which he rolls over, lies straight under him through the roll and folds back up behind
  the back with the elbow along the mat (a B key at 1.50 s, kept from the thinning). Setups, boundaries, Fails and the
  other keys are unchanged: the Fail clips are identical to their earlier export on every frame, and the Success clips
  differ from 0.92 s (Arm Bar) and 0.62 s (Double Arm Bar) on.
- **Double Arm Bar in the Pin Series.** `moves/pins/DoubleArmBarLate.mjs` follows `ArmBarLate`: the setup and the
  Success of `DoubleArmBar` (B's legs stay where they lie in the setup), and a late turn for the Fail: before the second
  bar closes B clamps both elbows, rips the arms out, comes up on the base, then stands up and escapes to NEUTRAL (the
  stand-up of `StandupEscape` with the roles exchanged). The Pin Series has `Double Arm Bar Fail` (Neutral) and `Double
  Arm Bar Success` (its ladder); neither is in the PNG. `DoubleArmBar` itself stays under `Not in the branch`.
- **The ladders** (`moves/br_holdfall3/`: `ArmBarNearFall2` to `4`, `ArmBarFall`, `DoubleArmBarNearFall2` to `4`,
  `DoubleArmBarFall`; the keys are in `_armbar.mjs`). They are modelled on the Peterson ladder: the same rung lengths,
  `count` (criteria; shoulders down measured), windows and settles, written right-handed with the Left entries as mirror
  images. A rides as in the NEARFALL rungs (hips sunk, chest across, up on the toes for a bridge, toes planted). B makes
  one effort per rung and never gets the barred arm out: the barred hand stays under the small of the back and moves
  with it (in the near arm bar his right hand is free and frames or pushes on A's hip; in the double arm bar he has no
  hand). Rung 2: he turns in, walks the heels in, bridges into A to unweight the arm and turns in on the near shoulder;
  A rides it and flattens him. Rung 3: he shrimps the hips away to make room under the back; A follows and hooks the
  thigh deeper. Rung 4: he bridges over the barred shoulder, away from A, to roll toward the trapped arm; A walks the
  left toe out and squeezes the head. The fall: a last bridge collapses on 'Fall', the count, the release, and B rolls
  the arm (arms) out from under his back and lies flat; A kneels up (`FALL_END`, as Pinfall ends).

| Entry (Left / Right) | Clip | Seconds | `BranchWindow_A`, `_B` | `NearFall_Criteria` | `Shoulders_Down` (male; female) | Next | Events |
| --- | --- | --- | --- | --- | --- | --- | --- |
| … Arm Bar Near Fall 2 Points | `T_ArmBarNearFall2_R` (`_L`) | 2.50 | 0 to 2.00 s | 0 to 2.50 s | the first frame; 1.97 s (2.00 s) to the end | … 3 Points | Turn, Bridge, TurnIn, Flattened, Settle |
| … Arm Bar Near Fall 3 Points | `T_ArmBarNearFall3_R` | 1.00 | 0 to 0.50 s | 0 to 1.00 s | the first frame; 0.48 s (0.50 s) to the end | … 4 Points | Frame, Shrimp, Regrip, Settle |
| … Arm Bar Near Fall 4 Points | `T_ArmBarNearFall4_R` | 1.00 | 0 to 0.50 s | 0 to 1.00 s | 0 to 0.08 s (0.02 s); 0.48 s (0.50 s) to the end | … Fall | Heels, Bridge, Flattened, Settle |
| … Arm Bar Fall | `T_ArmBarFall_R` | 2.60 | none | 0 to 1.60 s (the release) | the first frame; 0.50 s ('Fall') to the end | To_The_Starting_Line_Done | Turn, Bridge, Fall, Whistle (1.50 s), Release |
| … Double Arm Bar … | `T_DoubleArmBarNearFall2_R` to `T_DoubleArmBarFall_R` | the same | the same | the same | the same | the same | the same |

- **The escapes** (Near Arm Bar Series: `EscapeNearArmBar` and its scramble; Double Arm Bar Series: `EscapeDoubleArmBar`
  and its scramble) start on the hold with the roles exchanged and are wired like the Peterson escapes: Escape Fail
  leads back to the ladder (Near-Pin, the following rung), Escape Success to Top / Down (the escaper on the base, the
  holder on top), the scrambles to Top / Down as before. Changes for the ladder: count states measured on the export
  (`bottom: 'A'`); the Fail of both escapes keeps A turned on his side until B flattens him at the end (0.22 s and 0.20 s
  flat at the end, before 0.82 s and 0.93 s); in the double arm bar escape A turns a little away as the heels walk in,
  so a shoulder is off the mat by 0.20 s (before 0.45 s); and the female hand on the knee in the double scramble's
  Success moved 3 cm closer (it was 1.0 cm out of reach at 1.27 s).
- **The Far Arm Bar Series** has no ladder of its own: A hops over B to the near side and the near arm bar's ladder plays
  out from there (the hop over, below). It is reached from the far arm bar turns (below, 2026-12-04), which end in
  `ARMBAR_FAR`.

Measured on the exported 60 fps projects, male and female (50 entries re-exported, among them 20 new ones; the index
has 777 entries):
- Every first and last frame matches its position on all joints of both wrestlers: the game's idles (or mirror idles)
  for BROKEN, TOP and NEUTRAL, and the holds and `FALL_END` built from their poses (mirrored with the editor's mirror for
  the Left clips): 200 comparisons, largest 0.41 cm (BROKEN, mirrored; the holds and `FALL_END` 0.000 cm).
- Seams: turn to rung 2, rung to rung, rung 4 to the fall, every rung to the four escapes (roles exchanged) and the
  Fail of each escape back to rungs 3, 4 and the fall, Right and Left: 160 seams, all 0.000 cm.
- Success and Fail of the 16 moves (authored and mirrored) are identical up to the boundary (0.000 cm).
- Longest contiguous `Shoulders_Down` across any of these seams: 0.78 s male, 0.58 s female (the settle of a rung and
  the first 0.27 s, female 0.10 s, of the near arm bar escape); turn to rung 2 0.23 s; rung to rung 0.58 s; escape Fail
  to a rung 0.28 s. In both falls the flat shoulders start on 'Fall' (0.50 s), so the 1 s count completes on 'Whistle'
  (1.50 s).
- In the rungs the bottom wrestler stays inside the near-fall criteria on every frame (chest at 31.1 degrees or less)
  and the barred hands stay behind the back.
- Steps: at most two per wrestler in the rungs and the falls, at most three in the turns and `DoubleArmBarLate`; no
  bounces. The double scramble's Fail keeps its flagged rise (A's stand-up attempt, listed above).
- No reach or contact findings at 60 fps in any of these clips. The rungs show the overlaps of the NEARFALL rungs (A's
  chest and head over B's torso as he drives across; female up to 16 cm, as in `NearFall2` to `4`).

**The hop over: the Far Arm Bar Series** (2026-12-04, `moves/br_holdfall3/FarArmBarHopOver.mjs`). Mr Shabazz: "The Far Arm
Bar Series can have Player A hop over to the near-side during the hold, and then play out the near arm bar series." In
`ARMBAR_FAR` A lies across B from B's right side and the barred arm (B's right) is folded behind B's back on A's side. A hops
over B's body to B's left side and keeps the bar; the barred arm, which stays where it is under the small of the back, is
then on the side away from A, as in the near arm bar.
- **What it shows** (2.07 s, male and female): as A comes off the knees onto the toes, B turns to his free side to take
  the weight off the trapped arm ('Turn', 0.13 s): the right shoulder comes up and the knees fall to that side, the feet
  where they are; A's right hand leaves the crotch for B's far hip. A drives the hips up and hops ('Hop', 0.43 s): the
  chest stays on B's chest as the pivot, the hands post on B (the left on B's right shoulder, the right on the far hip),
  and the legs, knees out and down, straddle B's fallen knees and swing over. A comes down on the toes on the near side
  ('Land', 1.10 s); the right hand goes under the head and the left into the crotch, and he sinks onto the knees while
  B's knees come back up. A drives the chest across the high shoulder ('Flattened', 1.57 s) and B is flat on both
  shoulders from 1.65 s (female 1.67 s) to the end ('Settle', 1.73 s). One step for A (the hop, both feet together),
  none for B, no bounce.
- **The sides.** The hop takes A to B's other side, so a clip that starts on `ARMBAR_FAR` cannot end on `ARMBAR_NEAR`:
  it ends on its mirror image, where the Left arm bar's ladder starts. The authored clip `T_FarArmBarHopOver_R` (starts on
  `ARMBAR_FAR`, where the far escapes start) leads to `Left Arm Bar Near Fall 2 Points`; its mirror image
  `T_FarArmBarHopOver_L` (starts on the mirror image of `ARMBAR_FAR`) ends exactly on `ARMBAR_NEAR` and leads to `Right Arm
  Bar Near Fall 2 Points`. The Left ladder's escapes are the mirror images of the Near Arm Bar Series (`Mirror images`),
  as for any Left ladder (TODO.md).
- **Kind, windows, count.** A continuation clip like a rung (a `single`, no boundary, no Fail clip): `BranchWindow_A` and
  `_B` from the first frame to 'Hop' (0.43 s; `closes: "Hop"`, `next` the first rung); a response by B in them leads to
  the escapes of the Far Arm Bar Series, which start on `ARMBAR_FAR`. `Outcome_Done`, winner none. `NearFall_Criteria`
  over the whole clip with `scored: false` (the points start with the first rung, as after a turn); `Shoulders_Down`
  measured: the first frame and the last 0.42 s (female 0.40 s).
- **The tree.** Far Arm Bar Series: `Far Arm Bar Hop Over` (the `_R` clip, next `Left Arm Bar Near Fall 2 Points`) and
  `Far Arm Bar Hop Over (mirror image)` (`_L`, next `Right Arm Bar Near Fall 2 Points`), neither in the PNG; the escapes
  are wired like those of the near and the double arm bar, except that Escape Far Arm Bar Fail, which ends back in the
  far hold, leads to the hop over (it led to Near-Pin, which has no clip on `ARMBAR_FAR`), and Escape Far Arm Bar Success
  now leads to Top / Down (the PNG and before: Reversal Series). For this the Fail of `EscapeFarArmBar` keeps A turned
  toward the bar under B's chest until B flattens him at the end (0.23 s flat at the end, female 0.22 s; before about
  1 s), and both far escapes carry measured count states (`bottom: 'A'`). Setup and Success are unchanged (the shared
  key after the boundary moved B's catching hand by 0.03 cm).
- **Measured** on the exported 60 fps projects, male and female: first and last frames of both clips on all joints
  against `ARMBAR_NEAR` (and its mirror image) built from the poses, the first frames of both rungs 2 and of the four far
  escape clips and their mirror images (roles exchanged): 0.000 cm (the probe's 0.1 cm). Seams hop over to rung 2 and
  far escape Fail (and its mirror image) to the hop over: 0.000 cm. B inside the near-fall criteria on every frame (chest
  at 16.2 degrees or less, male; 16.1 female). Longest contiguous `Shoulders_Down` across a seam: hop over to rung 2
  0.43 s (female 0.42 s), escape Fail to the hop over 0.25 s (0.23 s). No reach or contact findings; the overlaps are
  those of the holds (A's upper arm 10 to 12 cm into B's thigh at the crotch grip, female torsos up to 15 cm for 2
  frames).
- **In the game** (2026-12-04, late): the game's library tour measured 2.47 cm (A's barring hand) from the end of both
  clips to the rung that follows. The library's seam is 0.000 cm; the game's asset solve (`Tools/branch_solve.py`) read
  `to: 'ARMBAR_NEAR (mirror image)'` without the remark, so it solved the last frame on the wrong mirror image of the hold,
  without the hold's grips. It now reads the remark as the game's data does (`Tools/lib_data.py`), and the solved seam is
  0.000 cm too. Nothing here changed. Note for single-sex exports: `node tools/branch.mjs export --sex Male` writes
  `entry.json` (and so `manifest.json`) with that sex only. The male Head Chancery Drive Opponent Success, exported
  alone that evening, had dropped the female record; it was exported again with `--sex both` (motion and notifies of both
  sexes unchanged, only the notify ids are new).
- `INDEX.md` no longer prints the escape rows of the arm-bar holds, the cradle and the tilt pins in bold: `NEXT_POS` of
  `tools/branch.mjs` lists those holds for Near-Pin.

**The far arm bar turn** (2026-12-04, `moves/br_fararmbar/`). No technique ended in `ARMBAR_FAR`, so the Far Arm Bar
Series could not be reached. Mr Shabazz chose option 1 of the open question (TODO.md): "Create a new far-side arm bar turn
from both Folkstyle Top / Down and Par Terre", and added: "Create a series for both sides and both sexes in both styles, as
is standard." A bars the far arm, the one DoubleArmBar bars second, and turns B toward the bar, over the far shoulder onto
his own barred arm, so the arm ends folded behind B's back under A's chest: exactly `ARMBAR_FAR`.
- **The specs.** `FarArmBar` starts on `TOP` (the referee's position, folkstyle Top / Down), `FarArmBarParTerre` on
  `PARTERRE`; both are right-handed (`side: 'R'`), the Left clips are their mirror images. Their late versions
  `FarArmBarLate` and `FarArmBarParTerreLate` follow `ArmBarLate`: the setup and the Success are imported, the Fail is a
  late turn that B punishes by standing up. The tree plays the late versions, as for the arm bar and the double arm bar;
  the base specs (Fail: B frees the arm and builds to the base, `TOP`) are under `Not in the branch`. The shared keys of
  the follow-through are in `moves/br_fararmbar/poses.mjs`.
- **What it shows** (Success 1.87 s, male and female). From `TOP`: A's right arm leaves the waist, reaches over B's back
  and the far shoulder and hooks the far elbow, the left hand staying on the near arm; B sits back and lifts the head,
  then the far hand comes off the mat as A pulls the elbow back and B sinks onto the far shoulder, the knees still under
  him (the boundary, 0.53 s). From `PARTERRE`: A lets go of the hips and comes up off the knees onto B's left side in one
  move (the right knee swings round behind B's feet, the left foot steps up beside the waist, the plants of the
  referee's position), hooks the far elbow over the far shoulder and takes the near elbow; B stays flat, lifts the head
  and pulls the elbows in, and the far elbow is pried off the mat (0.53 s). Then both clips go on alike: A pries the far
  arm up behind B's back and drives across the shoulders ('Bar lifted', 0.67 s); without the far post B tips over the far
  shoulder, toward the bar, onto the barred arm; A lets the elbow go to B's weight, puts the right hand over the top hip
  and walks round to the head (the left foot, the right foot, then both feet together into the sprawl), the left arm
  going round the head; B comes down flat on his back with the arm folded behind him ('Back', 1.43 s) and A settles
  chest to chest from B's right side. Steps: A two (`TOP`) or three (`PARTERRE`, with the move off the knees), B one (the
  legs through the roll); no bounce.
- **The Fail** (late, 2.60 s): A starts to drive, but B clamps the far elbow to his ribs, rips it out of the hook and posts
  the hand ('Arm free', 0.67 s), pushes back up to the base ('Base', 0.77 s; from `PARTERRE` the knees come under him on
  the way) while A's right arm goes back round the waist, and goes on from the referee's position (0.93 s) into the
  stand-up of `StandupEscape` with the roles exchanged, as `ArmBarLate`: 'Step up' 1.20 s, 'On the feet' 1.63 s, 'Grip
  broken' 1.83 s, 'Cut away' 2.07 s, `NEUTRAL`. B takes three steps (the stand-up's), A two (three from `PARTERRE`). The
  base specs' Fail (1.27 s) stops on the base: `TOP`.
- **Windows and count.** The default windows (`BranchWindow_A` 0 to 0.53 s, `_B` 0.22 to 0.53 s). The Success carries
  measured count states (`count: { bottom: 'B', S: { criteria: 'auto', down: 'auto', scored: false } }`; it leads to the
  hop-over, not straight to a ladder, so it states them itself): `NearFall_Criteria` from 1.27 s to the end, not scored
  (the points start with the first rung of the ladder the hop-over leads to), and `Shoulders_Down` the last 0.25 s
  (female 0.20 s). `tools/uww_facts.mjs` measured the turn: `Throw.Start.ParTerre`, `Throw.Lift.None`,
  `Throw.Amplitude.Short` at 0.98 s and `Landing.Danger` from 1.13 s (the other entries of `tools/uww_states.mjs` came
  out unchanged). The Fail has no back exposure and no count states. Legal: the `TOP` turn in all three rulesets, the par
  terre turn not in folkstyle (par terre is UWW only).
- **The tree.** Pin Series: `Left Far Arm Bar Fail` / `Success` and `Right Far Arm Bar Fail` / `Success`
  (`FarArmBarLate`); Par Terre Series: the same four entries (`FarArmBarParTerreLate`); none in the PNG. Fail leads to
  Neutral. Right Success ends on `ARMBAR_FAR` and leads to `Far Arm Bar Hop Over` (the `_R` clip, then `Left Arm Bar Near
  Fall 2 Points`); Left Success ends on its mirror image and leads to `Far Arm Bar Hop Over (mirror image)` (the `_L` clip,
  then `Right Arm Bar Near Fall 2 Points`). For the Left side the Far Arm Bar Series has the escapes of the mirror image of
  the hold as rows of its own: `Escape Far Arm Bar (mirror image) Fail` (next `Far Arm Bar Hop Over (mirror image)`),
  `Success`, `Scrap Fail` and `Scrap Success` (Top / Down), the mirror images of `EscapeFarArmBar` and its scramble that
  `Mirror images` already had; the authored rows and folders are unchanged. The index has 847 entries.
- **Measured** on the exported 60 fps projects, male and female, all 46 joints of both wrestlers: first frames against
  the game's `TOP` idle and `S_PARTERRE` (mirror idles for the Left clips), last frames against `ARMBAR_FAR` built from
  the poses (its mirror image with the editor's mirror), and the idles of `TOP` and `NEUTRAL`: 64 comparisons, largest
  0.32 cm (the `TOP` idle's head, the probe's 0.1 cm per axis; `ARMBAR_FAR` and `PARTERRE` 0.000 cm). Seams from every
  Success (Right and Left, the four specs) into the hop-over and into the four far escape clips (roles exchanged; their
  mirror images for Left): 80 seams, all 0.000 cm. Longest contiguous `Shoulders_Down` across these seams: 0.27 s into
  the hop-over (female 0.22 s), 0.52 s into an escape (female 0.45 s). No reach or contact findings at 60 fps; the deepest
  overlaps are those of the positions (A's right shin along B's left calf in `TOP`, up to 10.8 cm; A's upper arm at the
  crotch grip in the hold, 10 cm) and A's right thigh over B's left thigh for one frame as he steps round (14.4 cm male,
  13.4 cm female, par terre).

### The spladle and its ladder (2026-12-04)

Mr Shabazz rejected the earlier spladle (a counter to the single leg from `SINGLE (A held)`, outside the branch): "If
Player A has a standing right leg hook, then the far left leg is the target. Player B should be standing with hands prone
on the mat. Player A reaches across his back and grabs the leg ducking his head underneath with such force on Player B's
back that he rolls forward ultimately stopped by Player A's body hitting the mat, ultimately a pinning position." He sent
a photo of the end, and added: "You can just start the spladle from wherever you need to complete the animation."
`moves/cradles/Spladle.mjs` is re-authored to that (the old spec and poses are kept outside the repository):

- **Start: `SIDE_LEGS_RIDE`**, the position of the Left and Right Legs In Series. No position of the library has B up on
  his feet with the hands on the mat and A standing with a leg hook (TD_STAND has B on his knees and is not reached by
  the branch; REAR has B upright). The side legs ride already has the hook on (A's leg laced in B's right leg, from the
  first frame), has B's far leg as the target, and is reached by the legs-in entries, so the spladle is a third turn of
  those series. The Right clip hooks B's right leg and takes the far left one; the Left clip is its mirror image.
- **Setup** (0 to 0.63 s): B posts both hands and comes up on the free foot, hips high, the laced leg held up (one step);
  A comes up with him onto the right foot with the lace kept, the right hand over the back to the far hip. A reaches
  across the back and wraps both arms round the far thigh (the knee is out of reach from the back), then ducks the head
  down past the far hip with the chest on B's back: the boundary.
- **Success** (2.00 s): A lifts the far thigh, so B's last foot leaves the mat before his hips turn past it ('Far knee',
  0.80 s), and drives on the back; B tucks the head and rolls forward over the shoulders, the hands leaving the mat as
  the hips pass over them ('Over', 0.97 s). A goes over with B's hips and hits the mat first on his right side in front of
  them ('Mat', 1.33 s): the roll stops against his body, B's left shoulder still up; both settle into `SPLADLE` (1.63 s),
  B's shoulders flat for the last 0.52 s (female 0.48 s), then the first rung.
- **Fail** (2.00 s), the counter: B pulls the far knee down out of the arms and sits the hips down onto both knees
  before A can lift ('Sit down', 0.80 s), pulling the laced leg out of the lace as it goes down ('Hook cleared', 1.03 s);
  A kneels at B's right side with the arm round the waist ('Control', 1.40 s): `TOP_RIGHT_SIDE`, the referee's position
  from the rider's side, which leads to Top / Down. Steps: Success A 2, B 1; Fail A 1, B 2; no bounces.
- **The hold, `SPLADLE`** (`moves/cradles/poses.mjs`, redefined; the name is kept), compared with the photo: as there, A
  lies on his side on the mat (the right, the chest half turned to the mat so his own shoulders are not exposed), curled
  round B's hips, which rest against his belly; his arms hold B's far leg up near his head (the right arm under the
  thigh, the left over the knee); his left leg keeps B's other leg laced along the mat. B is on his upper back with the
  head away from A. Unlike the photo, B's far knee is pulled toward his own left shoulder (hip flexion) rather than split
  wide, as the research notes on the technique ask. Both of B's shoulders are on the mat (15.0 cm) with the chest 23
  degrees from the ceiling: inside the near-fall criteria, and flat for `Shoulders_Down`.
- **The ladder** (`moves/br_spladle/`: `SpladleNearFall2` to `4`, `SpladleFall`; the keys are in `_spladle.mjs`), modelled
  on the Peterson and the arm-bar ladders (lengths, windows, `count`, settles), right-handed with the Left entries as
  mirror images. A rides the hold without a step in rungs 2 and 4; B makes one effort per rung and never gets out. Rung 2:
  he curls up toward the held leg, drives it straight to tear the knee out of A's arms and bridges; A pulls the knee back
  toward the shoulder. Rung 3: he turns toward the laced leg and kicks it straight; A's left leg goes with it and
  re-tightens the lace. Rung 4: tiring, he pulls at A's wrist under his thigh and bridges once more; A squeezes the knee to
  the shoulder. The fall: a last bridge collapses, the count, the release; A lets go, unlaces and kneels up, B lies flat
  (`SPLADLE_FALL_END`).

| Entry (Left / Right) | Clip | Seconds | `BranchWindow_A`, `_B` | `NearFall_Criteria` | `Shoulders_Down` (male; female) | Next | Events |
| --- | --- | --- | --- | --- | --- | --- | --- |
| … Spladle Near Fall 2 Points | `T_SpladleNearFall2_R` (`_L`) | 2.50 | 0 to 2.00 s | 0 to 2.50 s | 0 to 0.03 s; 1.90 s (1.92 s) to the end | … 3 Points | Turn, Kick, Bridge, Regrip, Settle |
| … Spladle Near Fall 3 Points | `T_SpladleNearFall3_R` | 1.00 | 0 to 0.50 s | 0 to 1.00 s | 0 to 0.05 s; 0.43 s (0.45 s) to the end | … 4 Points | Turn, Kick, Regrip, Settle |
| … Spladle Near Fall 4 Points | `T_SpladleNearFall4_R` | 1.00 | 0 to 0.50 s | 0 to 1.00 s | 0 to 0.03 s; 0.45 s (0.47 s) to the end | … Fall | Reach, Bridge, Flattened, Settle |
| … Spladle Fall | `T_SpladleFall_R` | 2.60 | none | 0 to 1.60 s (the release) | 0 to 0.03 s; 0.47 s to the end | To_The_Starting_Line_Done | Turn, Bridge, Fall, Whistle (1.50 s), Release |

- **The escapes** (Spladle Series, Left and Right, not in the PNG; `EscapeSpladle` and `EscapeSpladleScrap`) start on the
  hold with the roles exchanged and are wired like those of the arm-bar holds (`escHold`): Escape Fail back to the
  ladder (B keeps the leg and the lace and folds A back; flat only for the last 0.08 s, female 0.05 s), Escape Success
  to Top / Down (A pulls the knee out and rolls back over his shoulder onto his knees, B follows onto the ride: `TOP
  (A bottom)`), the scramble to Top / Down: Scrap Fail on `TOP (A bottom)`, Scrap Success on `TOP_TURNED` (the pair
  turned half round, "Turned ends" in `tools/BRANCH_AUTHORING.md`: the hold lies 60 to 100 cm off the pair origin, and a
  plain TOP would have B travel 137 cm through A). In the Escape Success and the Scrap Fail B covers about 120 cm round
  A with three steps, for the same reason.
- **The tree.** Left and Right Legs In Series: `… Legs-In Spladle Fail` (Top / Down) and `… Legs-In Spladle Success`
  (`… Spladle Near Fall 2 Points`); Near-Pin: the eight rungs and falls; the Spladle Series: the eight escape rows. None
  is in the PNG. The old spladle's `Not in the branch/Spladle` folder is gone. `NEXT_POS` lists `SPLADLE` for Near-Pin.

Measured on the exported 60 fps projects (`node tools/branch.mjs export --spec Spladle,…`: 20 entries, 80 FBX, 0
failed; the index has 795 entries), male and female, with the editor's probe on all joints of both wrestlers:
- Starts and ends: 76 comparisons (the Spladle against the first frame of the side legs turns, `SPLADLE` and the
  `TOP_RIGHT_SIDE` idle or their mirror images; rungs and falls against `SPLADLE`; the escapes against `SPLADLE` with the
  roles exchanged and the game's TOP idle, exchanged or turned): largest 0.32 cm (the TOP idle), all others 0.000 cm.
- Seams: Spladle Success to rung 2, rung to rung, rung 4 to the fall, every rung to the four escape clips (roles
  exchanged) and Escape Fail to rungs 3, 4 and the fall, Right and Left: 76 seams, all 0.000 cm. Success and Fail of the
  three moves are identical up to the boundary (0.000 cm).
- Longest contiguous `Shoulders_Down` across a seam: 0.65 s male, 0.63 s female (rung 2's settle and the first 0.05 s of
  rung 3); Spladle Success to rung 2 0.55 s (0.52 s); Escape Fail to a rung 0.13 s (0.10 s). In the fall the flat
  shoulders start at 0.47 s, so the 1 s count completes 0.03 s before 'Whistle'.
- In every rung and the fall up to the release B is inside the near-fall criteria on every frame: chest at 36.9 degrees
  or less (female 32.4), shoulders at most 22.7 cm.
- No reach or contact findings in any of the 40 clip records. The overlaps are the lace (A's left thigh 11 to 14 cm into
  B's right thigh), A's head and arm against the far thigh as he ducks (up to 12.5 cm), and in the female Success A's
  torso 15 cm into B's on one frame of the drive.

### Start and end positions: the game's idles (2026-12-01)

A clip that starts or ends on one of the game's eight positions (`from`, `endsOn`) has to match the game's idle of that
position on its first or last frame, so that the game can cut between them. The references are
`Game originals/Position idles/<POS>` for the authored clips and `Position idles/<POS> (mirror image)` for the Left and
mirror-image clips. These mirror idles are made from the idles with the editor's whole-clip mirror
(`node tools/branch.mjs mirror-idles`), the same mirror that makes the Left clips. Left and right are exchanged in each
wrestler's own frame (the FBX X is negated), and A stays at x = -70 facing +x, B at +70. They equal the reflected idles
to 0.000 cm, both sexes. Where `from` or `endsOn` says "(A bottom)" or "(A held)", the roles are exchanged and A is
compared with the idle's B.

The check measures every joint of both wrestlers on the exported 60 fps projects, with the editor's probe, for male and
female. Before 2026-12-01, 39 authored clips and their 40 mirror counterparts were 8 to 39 cm (pelvis) off the idle they
named. The fixes:

- `RA` is the game's again (it stood 8 cm to the side) and `FB0` is the bottom of FRONTHEAD as the idle has it (see
  "Positions added by the set"; `O(bone, off, { bySex: { Female: [...] } })` in `tools/dsl.mjs` gives the female rig its
  own grip offset, since its arm is proportionally shorter). The clips that start on FRONTHEAD let the bottom wrestler
  move from the idle's place to the clip's own over the first 4 or 5 key frames (eased). The clips that end there free
  his hands on the key before the last.
- Names that missed the exchanged roles were corrected: Blast Double, Knee Drop Single, Low Single and Fireman's Carry
  Fail end on `FRONTHEAD (A bottom)`; Arm Spin (Arm Throw) Fail on `TOP (A bottom)`; Head and Arm (Headlock) Fail on
  `REAR (A held)`; Standing Peterson starts (and its Fail ends) on `REAR (A held)`; Spladle, Whizzer Hip-over and Arm
  Whizzer start on `SINGLE (A held)` (Arm Whizzer said "(A defending)", which no tool reads as exchanged). (The Spladle
  starts on `SIDE_LEGS_RIDE` since its re-authoring of 2026-12-04, see "The spladle and its ladder".)
- Grips that kept the offset of an earlier key are seated afresh on the last key: a hair off the position's own on the
  key before the last (16 source files of the first pass), or `reseat: true` on the last key (`tools/dsl.mjs`; 37 source
  files of the second pass, and the whistle of the four Top / Down starts with the set in `moves/starts/_set.mjs`). Cross-Throat Success now ends
  on NEARFALL instead of the pin.
- **TIE.** `TA`'s left hand holds B's elbow near the arm's shortest fold. The default elbow of `tools/dsl.mjs` pointed in
  and down there (its estimate of B's forearm is a pass behind), 22.9 cm (female 16.9 cm) from the idle's, which points
  out and up. `TA` now gives that elbow as a swivel (-57.3 degrees, female -94) that holds while the hand keeps that grip;
  keys that move the hand elsewhere keep the default. The female hand and the male collar grip take the idle's offsets.
  The new forms are `eL: { swivel, bySex, with: 'onElbow' }` with the grip tagged `onElbow: true`, and `O(..., { bySex })`.
  `TB` is `rot180(TA)`, so both wrestlers match.
- **TOP, female.** The bottom wrestler's hands (`OB`) are free targets that `tools/dsl.mjs` stops at 98.5 % of the arm;
  the female idle has them at 99.6 %, which bent her elbows 1.5 cm. `OB` has `reach: { Female: 0.995 }`, used only on the
  keys of a clip's start and end (the first and the last key and the keys next to them that repeat the same pose). On the
  keys in between it is not used: two keys with nearly straight arms would be out of reach on the frames between them.
  The male hands are at 97.5 % and do not change.

Both passes changed 29 and then 128 source files, all of them exported again for both sexes (111 and then 492 entries).
The index still has 726 entries and 1,452 sex records, and 148 game originals with the 16 records of the mirror idles.

Results of 2026-12-01, for male and female (1,740 start and end comparisons per sex, 292 authored and 277 mirrored clips):

| Check | Before | After |
| --- | --- | --- |
| Pelvis more than 1 cm or 2 degrees off the idle (FBX, `scan.mjs`) | 39 authored and 40 mirrored clips, each sex | none |
| All joints within 0.5 cm, authored clips (male / female) | 616 / 447 of 896 comparisons | 896 / 896 (largest 0.45 cm male, 0.33 cm female) |
| All joints within 0.5 cm, mirrored clips against the mirror idles (male / female) | 565 / 414 of 844 | 844 / 844 (the same largest) |

The seams into the near-fall ladder of the clips that now end exactly on NEARFALL (Cross-Throat, Blast Double, Double
Arm Bar, Double Butcher, Back-step, Fireman's Carry, Stuff Head to Crossface Tilt and Sit Roll Success) are 0.000 cm, as
are the loops of both tie loops. No ladder clip moved on its first frame or on an end in a hold or in NEARFALL. Durations,
boundaries, windows and the measured `Count` states are unchanged. The exception is the `NearFall_Criteria` of Inside and
Outside Trip Success: they now come out shorter and broken into pieces, from the measure of the present exporter, on a
clip whose motion did not change (0.00 cm on every frame).

### The par terre lift and the reverse lift (2026-12-03)

Redone after Mr Shabazz's notes: the bottom wrestler defends only as the rules allow (see "Conventions"), and the
reverse lift follows the USA Wrestling film "Level 1 - Olympic Styles - Reverse Lift" (frames he sent: the lock across
the back, the standing inverted hold, the rotational back arch, the landing and roll). Both specs are right-handed:
A works from B's right side and turns to his right; the Left entries are the mirror images.

**The chain.** Before, the Lift Series played `ReverseLift`, which started on PARTERRE and locked again, and the Par
Terre Series' Lift Fail played the same clip's Fail. Now:

| Entry | Clip | From | Ends on | Seconds |
| --- | --- | --- | --- | --- |
| Par Terre Series / Left, Right Lift Success | `T_LiftHold_L_S`, `T_LiftHold_R_S` | PARTERRE | LIFT_HOLD | 2.33 |
| Par Terre Series / Left, Right Lift Fail | `T_LiftHold_L_F`, `T_LiftHold_R_F` | PARTERRE | PARTERRE | 2.57 |
| Left, Right Lift Series / Reverse Lift Success | `T_ReverseLift_L_S`, `T_ReverseLift_R_S` | LIFT_HOLD | NEARFALL (Near-Pin) | 2.63 |
| Left, Right Lift Series / Reverse Lift Fail | `T_ReverseLift_L_F`, `T_ReverseLift_R_F` | LIFT_HOLD | PARTERRE | 2.07 |

`LiftHold` (`moves/br_parterre/`) is a move: Success and Fail share its setup. The last frame of Lift Success equals the
first frame of both Reverse Lift clips, 0.000 cm on every joint of both wrestlers, both sexes and both sides (its last
key seats the lock afresh, `reseat: true`, and no foot pin acts on the seam frames). Reverse Lift Success ends on
NEARFALL (0.22 cm male, 0.20 cm female from the idle) and its last frame equals the first frame of `T_NearFall2`
(the mirror image for the Left clip) at 0.000 cm. The clip names of the Par Terre Lift changed (`T_LiftHold_R` became
`T_LiftHold_R_S` and `_F`); nothing outside `Animations/` named them. LIFT_HOLD itself was redefined: A at B's right
shoulder in the reverse lock, B's hips off the mat, his head and both arms pushed in between A's legs.

**What the clips show** (times at 60 fps, the names of the `Events` notifies):

- *Lift Success.* A spins on his knees round B's right hip to his shoulder ('Spin' 0.27 s) and comes up on his feet
  there, the right foot going round B's head ('Up' 0.67 s); B reads it, flattens and widens, turns his head into A's
  legs. Boundary 1.00 s ('ArmsRound': B is flat, so A's hands are round both sides of the waist). A sits under and
  pulls, the lock closes under the belly as the hips come up ('Lock' 1.20 s); B shuffles his knees and buries his head
  and arms between A's legs ('HeadBuried' 1.47 s); A pops the hips ('Lift' 1.73 s), B drops his weight ('Heavy'
  2.00 s), A hitches him back up into LIFT_HOLD.
- *Lift Fail.* The same setup; B scoots his hips away from the pull and stays flat and wide with the head and arms
  between A's legs ('Shuffle' 1.20 s); the hips come up a hand and drop back, A gives up ('Break' 1.63 s), lifts the
  right foot back over B's head, drops to his knees and spins back round B's right side to cover the hips ('Cover'
  2.33 s).
- *Reverse Lift Success.* One continuous motion from the rip to the throw (Mr Shabazz: two deliberate steps, no stop,
  the throw uses B's momentum). A sits his hips under ('WeightShift' 0.33 s); B sinks and shuffles his knees back.
  Boundary 0.50 s. A rips B up from where he stands; B's head and arms come out from between A's legs and B passes
  through the standing inverted hold of the film ('Lift' 0.97 s: A upright, B upside down, head by A's right knee, hips
  at A's chest, the right leg over A's left shoulder) while A already turns right. Two steps, the right foot ('Step'
  1.10 s) and then the left, bring A's back to the centre of the pair ('Turn' 1.33 s). A looks over his right shoulder
  and turns his hips and shoulders right in a back arch ('Throw' 1.53 s); B goes over his right shoulder head first,
  his shoulders land flat behind A ('Impact' 1.67 s, 'Exposure' 1.70 s) and he rolls on over them onto his back
  ('RollEnd' 1.83 s) in one motion, without a rebound, while A goes down on his right side beside him. A rolls in with
  his hips low, B turns in to get a shoulder up, A covers chest to chest ('Cover' 2.20 s) and sinks into NEARFALL at its
  placement.
- *Reverse Lift Fail.* The rip stalls: B jams his head against the inside of A's knee, keeps his arms through and
  drops his hips ('HeadBuried' 0.67 s); the hips come up a hand ('LiftStalls' 0.90 s); B flattens out wide ('Flat'
  1.13 s); A's hands slip off the belly, he drops to his knees and spins back to the hips as in the Lift Fail ('Cover'
  1.83 s, PARTERRE).

**Footwork and planted feet.** No wrestler takes more than three distinct steps in a clip (Mr Shabazz, 2026-12-03;
both feet moving together, as in the spin on the knees or the fall, count as one): the top wrestler takes three in
Reverse Lift Success (two steps and the fall), at most two in the other three clips; the bottom wrestler at most
three. Pivots on a planted foot are not steps. Every step is keyed (the foot lifted on one key, planted on the next)
and every planted foot of A is held by a mat pin over its range: `footLock` in the two specs, applied by
`tools/branch.mjs export` after the mirror (`api.footLock.apply`; the pin sits where the foot is on average, flat on
the mat). Inside the pinned ranges the ankle moves 0.00 cm at 60 fps, both sexes. Pins of a branch start after the
boundary, so Success and Fail stay identical up to it. The specs keep `calm: false`: their keys are built as written.

**Counts.** Reverse Lift Success leads to Near-Pin, so the export measures its `Count` states (`scored: false`) from
the landing on. B lies flat on the last 18 frames (male) and 5 frames (female) at 60 fps; with the first frame of the
ladder that is about 0.3 s and 0.1 s flat across the seam, well under the 1 s of a fall.

### UWW scoring states, tie cues and the new clips (2026-12-04)

The library track L4, L5, L7, L8 and L10 of `D:\crc_wav\NCWChampionships\IMPLEMENTATION_PLAN.md`. Every entry was
exported again for both sexes (`node tools/branch.mjs export --sex both --tabs 4`, 827 entries, 3,308 FBX, 0 failed; every clip at 60 fps).

**UWW scoring states (L4).** Every throw, lift and turn carries, on the sequence of the wrestler it is done to, the facts
the UWW points need (`TODO.md` 2.2): `Throw.Start.Standing` / `.ParTerre`, `Throw.Lift.Full` / `.Partial` / `.None`,
`Throw.Amplitude.Grand` / `.Short` (from the lift, or the start of the fall or the turn, to the landing) and
`Landing.Danger` / `.Prone` / `.Flank` / `.Chest` (from the landing while it holds), one track per kind
(`Cues_ThrowStart`, `Cues_ThrowLift`, `Cues_ThrowAmplitude`, `Cues_Landing`; class `BP_ANS_Cue`).
- They are measured, not authored: `node tools/uww_facts.mjs` bakes every clip at 60 fps on both rigs, measures the
  wrestler thrown frame by frame (the rules are at the top of the tool: off the mat, hips carried, the arc and the
  inversion of a grand amplitude after UWW Art. 37, the back under 80 degrees for danger after Art. 35, the start
  standing or par terre) and writes `tools/uww_states.mjs`; `tools/dsl.mjs` adds the states to the specs by id.
- 99 clips of 88 specs carry them (male); each rig carries its own measurement (the female rig differs in class in four
  clips: Snap-down double Success, Granby roll Fail, Switch Fail and Low single Success). Not measured: a clip whose
  wrestler starts on the back (bridges, escapes from pins), the build-to-base clips, the match flow, the idles, the cues.
- The table for the designer, with the reading each clip points to under Art. 38, is `_work/uww_facts.md`. The game
  combines the states with control, the back angle over time (the `Count` states) and the mat boundary.

**Count states outside the ladders (L5).** A clip with back exposure that does not lead into a ladder now gets measured
`Count` states (`down: 'auto'`, `criteria: 'auto'`, scored) for the wrestler underneath, when its source has none: a
throw, trip or turn with a `Landing.*` state (the Greco scraps among them), and a clip that starts in a hold with a
wrestler held on his back (`HOLD_POS` in `tools/branch.mjs`). A clip whose measurement finds nothing gets none.
- About 110 entries per sex gained them: the throws and turns outside the branch, the escapes from the cradle and
  tilt holds, the late-turn Fails, the sit and roll, the Granby Fail. The Greco scraps that land on the side (Hip Toss,
  Lateral Drop, Foot Sweep) and the Body Lock Inside Trip meet no criteria and carry none. No exported clip shows the
  shoulders flat for 1 s outside a fall.
- **Inside and Outside Trip Success.** Their `NearFall_Criteria` came out as two or three spans with gaps of 0.03 to
  0.08 s: B rocks on his back after the landing (the chest 7 to 28 degrees from the ceiling) with the higher shoulder
  just over 25 cm and the lower one 19 to 22 cm high, which none of the three rules took. The measurement now also takes
  the back flat to the mat (the chest at 30 degrees or less from the ceiling) with the lower shoulder within 25 cm (24
  cm female): one span each now, from 1.17 s for 0.97 s (Inside) and 1.03 s (Outside) on the male rig, the female within 0.02 s. The change affects only measured criteria (`criteria: 'auto'`), never the authored ones of the rungs.
- Band data: not added. With the ladder (`TODO.md` 2.5) the rungs score by the criteria time the `Count` states carry,
  which the game adds up across clips; a band in the window payload would repeat it, and a new property of
  `BP_ANS_Window` would need the game's class and `map_notify` changed in step.

**Tie cues (L7).** The tie loops and the tie clips of the tie series (Collar Tie, Elbow Tie, Inside Tie, Russian Two on
One, Double Underhook, Pummeling and Wrist Tie Series: 13 specs) carry what each wrestler shows in the tie, on his own
sequence (`TODO.md` 2.6): `Cue.Tie.Weight.Push` / `.Still` / `.Pull` (track `Cues_TieWeight`), `Cue.Tie.Arm.CollarHead`
/ `.Underhook` / `.Extended` / `.Posting` / `.ElbowOut` / `.WristFree` (`Cues_TieArm`), `Cue.Level.Upright` / `.Low` and
`Cue.Stance.Lead.Left` / `.Lead.Right` / `Cue.Stance.Square`.
- `node tools/tie_cues.mjs` writes `tools/tie_states.mjs` and the table `_work/tie_cues.md`. The arm cues are authored
  per clip in the tool (from the position on those frames: TIE is the collar and the head for both, OVER_UNDER an
  underhook each, DOUBLE_UNDERHOOK and INSIDE_TIE put the outside wrestler's elbows out, B posts on A's head in the wrist
  tie hold). Weight, level and stance are measured per rig on the frames in the tie: the hips toward or away from the
  opponent faster than 0.15 m/s (dead band 0.05), the trunk at 35 degrees or more with the head at the opponent's chest or
  lower (dead band 5 degrees), the lead foot along the line to the opponent with square within 15 cm (dead band 5 cm);
  runs shorter than 0.1 s join the run before.
- No clip shows `Cue.Tie.Arm.Extended` or `.WristFree` yet: they come from B's own tie cue clips, which do not exist (an
  open item, like the neutral cues before 2026-12-03). The TIE idle (`S_TIE`, a game original) has no states; it shows
  `CollarHead`, `Still`, `Upright` and the left lead for both.

**New clips (L8).**
- **Leg Sweep from Neutral** (`moves/br_sweep/LegSweepNeutral.mjs`, Greco Series, `Leg Sweep from Neutral Left / Right
  Success` and `Fail`): B gives ground with one walking step back; A steps in deep, takes the collar and the elbow, and
  sweeps the lead foot as it leaves the mat; B lands on the hip, posts and turns to his base (TOP, Top / Down). Fail: B
  lifts the foot over the sweep and shoves the collar arm off (NEUTRAL). Three steps at most each, no bounce; it starts
  and ends on the idles at 0.000 cm.
- **Build to the base** (`moves/br_base/`, Near-Pin, `TODO.md` 2.3 step 4): the automatic transition after a near fall.
  The holder lets the hold go and follows round behind the hips; the bottom wrestler lifts the near shoulder at once,
  turns away over the far shoulder onto the stomach and builds to hands and knees in one rise; both end on TOP. One clip
  per hold, starting exactly where its rungs end: `Build to Base` (NEARFALL), `Left / Right Peterson`, `Hip Over`, `Arm
  Bar`, `Double Arm Bar` and `Tilt Build to Base`, `Far / Near Cradle Build to Base`. Every rung (2, 3 and 4) joins its
  build-to-base at 0.05 cm or less and every build-to-base joins TOP at 0.05 cm or less, both rigs. No Success, no Fail;
  the count states are measured (not scored). The spladle's (`_BuildToBaseSpladle.mjs`) is a draft: from frame 29 to 35
  B is carried by the hands alone while the chest swings under the hips, and a sound back roll ends 45 cm off TOP.
- **Low-stance steps**: `N_StepLeftLeadLow…`, `N_StepRightLeadLow…`, `N_StepSquareLow…` (F, B, L, R) in
  `Match Flow/Neutral cues/` (above, "Neutral cues").

**Polish (L10).**
- Small validation findings fixed: Turn in Success, Escape Tilt (and its pin and Near-Pin versions), Side Legs Turn Same
  Pin Success, Pinfall and Collar Tie Success (a grip offset or a blend each); 0 reach and 0 contact in these, both rigs.
- Toes in the mat: `moves/_toes.mjs` (`liftToes`, used by 126 specs) raises the ankle of a foot pitched toes-down more
  than 3 cm into the mat until the ball is 2.5 cm in on the male rig (on the female rig it then touches the mat), or turns
  a kneeling foot up about the knee. It leaves alone every foot planted where a clip starts or ends (the game's idles
  BROKEN, FRONTHEAD, NEARFALL, SINGLE and TOP have the toes 6 to 6.6 cm in themselves), keys taken from another spec, and
  any raise that would move a knee, change a kept key or change a step count. 1,041 key feet in 110 specs; clips with a
  mid-clip foot over 5 cm: 116 to 91 (male). `MOTION_TOES=off` builds the specs as before. Loading every spec takes about
  9 s instead of 1.4 s.
- The spladle rung bridges: B's chin is tucked (nod 30) so the head no longer dips 3.2 to 3.5 cm into the mat; the seams
  stay exact.
- What stays: the accepted clips (Back Heel Trip, Back-step, the lifts, Warm-up, Head Chancery Drive, the arm bars and
  their ladders, the Far Arm Bar hop-over, the spladle) and the toes of the positions themselves; B's right foot 2 cm in
  the spladle hold (`SPLADLE_HOLD_B`); the built-in presets on SK_Male (feet 5.9 cm under the mat: the pose library's foot
  targets are the mannequin's 8 cm ankle, and the fix is a change to the editor's conversions and a rebuild of the bundle).

**Seams the game measured (G1, 2026-12-04).** Four ends sat off the first frame of the clip that follows, in the source:
Escape Peterson Fail (5.6 cm to `PetersonNearFall2`, roles exchanged), Navy Tilt Success (17.8 cm) and Cheap Tilt
Success (1.5 cm) to `TiltNearFall2`, Wrist Tie Baseball Success (7.7 cm) to `WristTieHold`. Each now ends on the exact
pose the next clip starts on with its grips seated afresh (`reseat: true`): 0.000 cm on both rigs and in the mirror
images. Escape Spladle Fail (left) to `SpladleNearFall2` is 0.000 cm in the source; the 4.8 cm the game saw appears only
after the MetaHuman solve.

**Renames and removals.** The Whizzer hip-over spec is `WhizzerHipOver` (`moves/trips/WhizzerHipOver.mjs`, clips
`T_WhizzerHipOver_{L,R}_{S,F}`), so its clips no longer differ from the Hip Over's `T_HipOver_*` by letter case only.
36 files that no `entry.json` named were removed (the `T_EscapeTilt_*` FBX, sidecars and projects in the four
`Near-Pin/Escape … Tilt …` folders and `Match Flow/Warmup/Male/T_Warmup_Mirror_Take_01.*`), with the old
`Not in the branch/Whizzer hip-over` folder; they are in git history.

### Settles at the ends of clips (2026-12-04)

The game measured joints that still moved in the last 3 frames of many clips (52 of 1,735 male sequences over 5 cm,
241 over 1.5 cm). Measured on the exported 60 fps projects with the editor's probe (pelvis, head, hands and feet, both
wrestlers, both sexes): 142 of 1,616 clip records moved a joint more than 1.5 cm in one of the last 3 frames or more
than 3 cm over them, 80 more than 5 cm. After: 8 records, all of them Winner Success and Winner Fail, which end walking
off by design. On every joint (elbows and knees too): 168 before, 36 after (elbows only, 1.4 to 2.1 cm per frame, and
Winner Success and Winner Fail).

- **The cause in the clips that end on TIE.** TIE's left hand of A holds B's right elbow. `tools/dsl.mjs` places A's
  hands before B's arms are known, so the keyed target of a grip of A on B's forearm or hand is off (46 cm for TIE's
  elbow grip, 9 to 45 cm elsewhere). While the grip holds, that does not matter; while it blends in or out, the hand is
  pulled toward the keyed place. A clip whose last key closed the elbow grip threw A's hand 9 to 13 cm and the elbow
  (near the shoulder there) 30 to 44 cm in the last 3 frames. B's grips are placed after A's joints and are right.
- **The settle** (`moves/_tietail.mjs`): A is in TIE 3 spec frames (0.1 s) before the end, the collar grip closed and the
  left hand free on the elbow's place (`TA_TIED`); the last key closes the elbow grip with A's timing `hold`, so the grip
  blends in on a hand that already rests there (`[n, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }]`; the grip
  blends over 5 spec frames, which seats the female hand, 3 cm from the male place; over 6 or more the 60 fps check finds
  it cannot be held). The Fails of Double Underhook, Head Chancery, Standing Cradle, Lateral Drop, Body Lock Inside Trip,
  Two-on-One, Two-on-One Duck Under, Duck Under, Snap-Down to Front Headlock, Slide By, Hip Toss, Back-step and Hip Lock;
  in the three throws B is in TIE on the same key, so that A's hand closes on an elbow that has stopped.
- **Grips that hand over to the last key's grip on the same forearm** keep holding until it has taken over
  (`blendOut: 60` on the grip before it): Front Headlock to Chancery Fail, Standing Peterson Fail, Pummel hold. Head and
  Arm Fail uses the hold of TIE (A on REAR with the hands free on B's forearms 3 frames before the end).
- **Other ends** that moved into the last frame: a step or a hop landing on it (Turk and Turk late Success, Cross-Throat
  Fail, the six neutral stance changes, Arm Drag Fail), an ease `in` into the last frame (Escape Spladle Fail), a settle
  key crowded into the last 2 to 6 frames (Out of Bounds, Escape Tilt Pin Fail, the Warm-up's B, the four neutral hand
  reaches), and long settles that still moved on the last frames (Blast Double, Peek Out and Snap-Down Success; Lift Hold
  and Reverse Lift Fail). The key before the last is now part of the way to the end (`between()` of
  `moves/_settle.mjs`), or the landing or the arrival is a few frames earlier.
- **Accepted clips: only the tail changed.** Back-step Fail (the re-tie after the hip block; the throw and the Success are
  untouched), the Warm-up (B's pivot back ends 2 frames before the last frame; nothing else moves), Lift Hold and Reverse
  Lift Fail (a settle key 3 frames before the end). The Head Chancery Drive needed nothing.

Checked: every changed clip, both sexes, mirror images included, starts and ends on the same frames as before (the
largest difference on all joints 0.1 cm, the probe's resolution), so every seam is unchanged; Success and Fail are
identical up to the boundary (0.000 cm); durations, boundaries, marks and notifies are unchanged except the measured
`Shoulders_Down` at the end of Escape Spladle Fail (0.18 s, was 0.08) and Escape Tilt Pin Fail (0.07 s, was 0.03); the
step counts of `tools/steps.mjs` are unchanged; `uww_facts` and `tie_cues` measure the same states; no new reach or contact
finding at 60 fps (reach 4 to 2, contact 2 to 2 in the changed clips). Left: Winner Success and Winner Fail (they end
walking off); elbow swings of 3 to 5 cm in the last frames of Leg Sweep Fail (10.6 cm, female), Snatch Single Leg, Low
Single, Leg Sweep, Suck Back, Knee Tap Success, Downblock Sprawl and Escape Far Cradle Pin Fail (the hands and feet are
within the target); the re-tie reach of the TIE Fails is now 3 frames shorter, so in the three throws the hands move up to
10 to 12 cm per frame about 0.2 s before the end (6 to 7 before), and the elbows of A and B still swing round in the reach
(up to 30 cm per frame, as before).

### Starts of clips (2026-12-04)

The game measured 216 of 1,735 male sequences in which a joint moves more than 5 cm between frames 0 and 1 (the clip
before ends settled, so in play this is a one-frame pop). Measured on the exported 60 fps projects with the editor's probe
(pelvis, head, hands, feet, elbows and knees, both wrestlers, both sexes, mirror images included), every one of them is in
the source: of the game's 214 sequences over 5 cm, all are over 2 cm in the source and 204 over 5 cm.

- **The editor's first segment has no key before it**, so with the default timing a wrestler left frame 0 at the average
  speed of his first segment ('out' at 1.72 times, 'snap' at 9 times). `tools/dsl.mjs` now starts every wrestler from rest
  (`START`): when the first segment that moves would start faster than 1.5 cm per spec frame, its timing is replaced by one
  that leaves frame 0 at rest and arrives as the written one did (linear becomes `[.42, 0, .75, .75]`, 'out' becomes
  'inout'); keys that only repeat the pose of frame 0 are held still. Only the timing of that segment changes; its path and
  every key stay. `start: false`, `start: { A: false }` or `{ B: false }` keeps a spec's written timing (Tilt's B, the arm
  bars' B, one wrestler of Fireman's Carry and Arm Bar Near Fall 2, where the eased start shifted a grip or counted a heel
  slide as a step).
- **TIE**: A's grip on B's elbow had a keyed target 46 cm off (the cause found at the ends, `moves/_tietail.mjs`); clips
  that let go of it at once threw the hand 22 cm and the elbow 50 cm between frames 0 and 1. A grip may now carry its keyed
  place (`O(bone, off, { keyed })` of `tools/dsl.mjs`, a body-frame place per character set): `tieStartA` of
  `moves/_start.mjs` writes the measured place of TIE's elbow grip on the first key (14 specs). B's grip on A's elbow was
  held one frame longer and caught up later at 8 to 13 cm a frame: `tieStartB` lets it go on frame 0 over 2 spec frames
  (19 specs). Frame 0 is unchanged in both.
- **First beats too short for their travel** (B's hands framing or pushing within 2 or 3 spec frames on the ladders, the
  escapes' first reach, a few steps and kicks): the key of that limb moved 1 to 3 spec frames later, a key on the way, or a
  grip that closes as the hand arrives (`blendIn: 0` or `1`), marked `(start, 2026-12-04: ...)` on each key.

In all, 91 specs were edited and the builder's rule alone changes 140 more; 724 entries were exported again, both sexes
(`Head Chancery Drive` is unchanged and was not exported).

| 60 fps, source | Male before | Male after | Female before | Female after |
| --- | --- | --- | --- | --- |
| Sequences with a joint over 5 cm between frames 0 and 1: pelvis, head, hands, feet | 210 | 0 | 204 | 0 |
| The same with elbows and knees | 356 | 0 | 344 | 0 |
| Records with a one-frame step over 5 cm in frames 0 to 3: pelvis, head, hands, feet | 216 | 4 | 196 | 4 |
| The same over 10 cm, with elbows and knees | 176 | 38 | 152 | 44 |
| Records over 1.5 cm in one of frames 0 to 3 or 3 cm over them: pelvis, head, hands, feet | 648 | 526 | 632 | 494 |

The last row stays high because a beat that starts from rest still accelerates to its speed by frame 3 (1.5 to 5 cm a
frame); nothing jumps between frames 0 and 1 any more (hands, feet, head and pelvis 2.7 cm at most).

Checked: first and last frames of every clip unchanged (all joints, 0.1 cm), so every seam is unchanged; durations,
boundaries and marks unchanged; Success and Fail identical up to the boundary (604 pairs, 0.000 cm); 0 new reach or contact
findings at 60 fps; step counts unchanged except two that dropped (Pinfall, Build to Base Peterson), bounces unchanged;
`uww_facts` and `tie_cues` measure the same states. The measured `Shoulders_Down` and `NearFall_Criteria` that start on
frame 0 last 1 to 5 frames longer (276 clip records; the longest is Escape Far Arm Bar's, 17 frames). The changes reach
past the first frames only as a lag of at most 3 frames along each wrestler's first segment (a 2.6 s walk-in in the Top /
Down starts) and as grip offsets that moved 0.1 to 0.6 cm in some clips; the accepted clips change in their first 0.08 to
0.53 s only. Where a first key moved, its mark stays on the old frame.

Left:
- **TIE elbows**: TIE holds the left hands on the elbows 12 cm in front of the shoulder, at the arm's shortest fold, so the
  first few centimetres of hand travel turn the elbow up to 140 degrees about the line from shoulder to hand: 12 to 42 cm
  in one frame on frames 2 and 3 in Snap-Down Double (and its scramble), Hip Lock, Lateral Drop (and its scramble), Head
  Chancery, Snatch Single, Back-step, Fireman's Carry, Hip Toss (and its scramble) and Fireman's Carry Entry, while the
  hands move 4 cm a frame or less. A cure needs the TIE grip further from the shoulder (the game's idle) or the hand routed
  out first.
- **Standup Escape**: A's hand 5.9 cm on frames 2 to 3; its setup is replayed in the middle of Arm Bar Late, Double Arm Bar
  Late, Far Arm Bar Late and Far Arm Bar Par Terre Late, which would change with it.
- **Later in the clips** (not the first frames): A's TIE elbow grip let go on a later key still pulls toward the keyed
  estimate (Arm Spin, Hip Toss, Head and Arm, Fireman's Carry, Knee Snatch, Double Underhook, Body Lock Inside Trip, Snatch
  Single, Hip Lock); elbow flips at grip releases after the first beat (Near Fall 3 at frame 20, Tilt Near Fall 3 at 21,
  the cradle rungs at 12 to 17) and a knee in Build to Base Far Cradle at frame 16, as before.

### The warm-up and the walk to the line (2026-12-06)

Mr Shabazz, 2026-12-06: "There are visual artifacts and hand anomalies in the MetaHuman warmup animations." The warm-up
(`Match Flow/Warmup`, `moves/br_flow/Warmup.mjs`) and the walk that follows it in the game (`Match Flow/To_The_Starting_Line
(whistle)`, `moves/starts/StartNeutral.mjs`) were captured frame by frame in the game and measured in the library
(`D:\crc_wav\NCWChampionships\IMPLEMENTATION_NOTES.md`, "Warm-up artifacts"). What was wrong in the library, and what the
clips are now (the same drills in the same order; the warm-up 7.07 s since the separate turns, the walk 4.00 s as before;
both sexes and both mirror images exported):

- **The quarter turns snapped.** A turned in 2 frames at 30 fps (frames 78 to 80: his drills had been moved 8 frames
  early, onto the last head-roll key) and B turned back in 4 (174 to 178). At 60 fps the hips turned up to 40.9 degrees
  in one frame and the hands moved 16.5 cm. Both feet turned about their ankles, so the balls of the feet swept 17 cm over
  the mat and the feet ended one behind the other on a line. A first repair made the turn part of the step into the
  stance and of the recovery (6.00 s; hips 3.3 degrees per frame, hands 5.9 cm). Mr Shabazz, the same day: "I'd rather
  the player make a turn before the fake-shot, recover, then face the other player. Do not combine, to create unnatural
  sports movements." So each turn is a movement of its own now. The order: weight shifts, head rolls, the quarter turn
  (24 frames at 30 fps, a key every 3), the step into the stance (14), the level change, the fake shot, the hold, the
  recovery (18), the turn back (24). The turn is a pivot, not a step: the foot on the side he turns to turns on its heel
  (`onHeel`, the toes just off the mat), the other on its ball (`onBall`, the heel just off the mat), both stay on the
  mat, and he ends at a right angle to the opponent with the feet one ahead of the other and 9 cm apart sideways, where
  the stance wants them. The turn starts and stops over 3 frames (`share`) and runs evenly between: the hips turn 2.32
  degrees per 60-fps frame at most, the hands move 4.6 cm (female 4.1) and the trail ankle 0.9 cm, under the 1 cm at
  which `tools/steps.mjs` takes a foot as moved. The step into the stance begins after the turn has ended, and the turn
  back after the recovery has ended. `tools/steps.mjs` counts three distinct steps per wrestler, with no overlaps (into
  the stance, the fake, the recovery). No drill was made faster: the clip is 32 frames (1.07 s) longer, 7.07 s, and the
  game reads the length from the asset, so the walk and the whistle come 1.07 s later.
- **The hands stood in the shoulders at the low point of the level change.** The hands kept their height (90) while the
  pelvis went from 74 to 58, so the elbows folded 179 degrees with the hands 8 cm from the shoulder joints. The hands now
  go down with the shoulders (`hL: [42, 16, 67]`): at most 132 degrees in the whole clip, which is the arm of the stance
  itself.
- **The fake shot.** The lead foot slid 26 cm over the mat (no key between the stance and the fake) and the level was 50,
  at which the MetaHuman (legs 18 cm longer) lies the trail shin on the mat. It has a middle key with the foot off the
  mat, the level is 57, the trail foot is on its ball (`heelUp(…, 30)`) and the hands reach to the legs
  (`[58, 16, 58]`, `[58, -13, 58]`).
- **The set of the walk, A.** `NEUTRAL_START` (`moves/starts/poses.mjs`) lowered A's pelvis 5 cm and kept NA's hands, which
  put them 12 cm from the shoulder joints (elbows 159 degrees). The hands are 8 cm lower and 2 forward now
  (`[44, ±16, 84]`): 139 degrees, as B's. Nothing else of the walk changed; its notifies are where they were.
- The event notifies of the warm-up (30 fps frames): Weight shifts 4, Head rolls 40, Quarter turn 78 (new), Stance 102,
  Level change 116, Fake shot 142, Recover 166, Turn back 184 (new); `Outcome_Done` on the last frame. A's drills: the
  turn 76 to 100, the stance 114, down 128, up 141, the fake 157, held to 164, recovered 182, facing again 206; B's follow
  by 3 to 4 frames.

On the MetaHumans the standing arms were bent 82 degrees with the hands at the hips although the library's hang 48: that
came from the game's solve, not from these clips, and is fixed there (`Tools/branch_solve.py`, the hanging-arm rule). Left as
it is: the hands of the stance itself (in front of the chest, the fingers toward each other), which is the pose of every
neutral clip of the library and of the game's stance loop.

### The par terre start (2026-12-06)

Mr Shabazz, 2026-12-06: "The game's Freesstyle and Greco wrestling styles has no proper Par Terre position start or idle
animations. Locate the authored ones in the Animations/ folder, import them into the game and properly integrate them into the
Freestyle and Greco animation branches and or chains." and "Correct and or I agree, to all. Author the missing animation in
MotionEditor.html." The library had the par terre idle (`S_PARTERRE`, `Position idles/PARTERRE`, and its mirror image) and the
Par Terre Series, but no start. The start is new, written in the spec language like the Top / Down starts and exported by
`node tools/branch.mjs export` (the editor's own engine and FBX export):

| Entry (`Match Flow/To_The_Starting_Line (Par Terre) (whistle)/`) | Clip | Ends on |
| --- | --- | --- |
| the entry itself: B bottom, A top from the left | `T_StartParTerre_BBottom_TopFromLeft` | `PARTERRE` (`S_PARTERRE`) |
| `A bottom, top from the left` | `T_StartParTerre_ABottom_TopFromLeft` | `PARTERRE (A bottom)` |
| `A bottom, top from the right` | `T_StartParTerre_ABottom_TopFromRight` | `PARTERRE (A bottom) (mirror image)` |
| `B bottom, top from the right` | `T_StartParTerre_BBottom_TopFromRight` | `PARTERRE (mirror image)` (`S_PARTERRE_Mirror`) |

Each is 469 frames at 60 fps (7.80 s), male and female, `_A.fbx`, `_B.fbx`, `.notifies.json` and a `.motion.json` that opens in
MotionEditor.html. Their mirror images are under `Mirror images/Par terre start ... (mirror image)/` (`..._Mirror`), as for every
clip without a side. Specs: `moves/starts/_parterre.mjs` (the keys and the poses), `StartParTerre_BBottom_TopFromLeft.mjs`,
`StartParTerre_ABottom_TopFromLeft.mjs` (the roles exchanged: `swapRoles`), `StartParTerre_BBottom_TopFromRight.mjs`,
`StartParTerre_ABottom_TopFromRight.mjs` (the mirror images of both wrestlers' keys). Legal in freestyle and Greco-Roman, not in
folkstyle (par terre); next: the Par Terre Series.

What it shows, by the UWW rules (January 2026, Article 44, "Ordering of parterre position", printed page 31): "The bottom wrestler
must lie on his stomach in the center of the mat. Arms shall be stretched out to the front and legs shall be stretched out to the
back. ... Hands and feet of the bottom wrestler must touch the mat. The top wrestler is placed sideways to the opponent, with both
knees on the mat, placing both hands on the back the opponent without any hesitation after the parterre position is ordered."
Then the whistle, after which the bottom wrestler may defend. In order (60 fps frames; the event notifies carry these names):

- From the line (as the Top / Down starts: A at -70, B at +70), the top wrestler turns on the spot toward the bottom wrestler's
  left side (`TopStepsAside` 4), walks there in two strides and turns to face the place where he will lie; the bottom wrestler
  (`BottomWalksIn` 12) walks past the centre in two strides, turns about on the spot, and puts the left foot back into his
  stance. He squats, kneels by rolling over the toes, puts the hands down and lowers himself onto the stomach, arms stretched
  out to the front, legs to the back (`BottomDown` 282, `BottomSet` 288).
- The top wrestler kneels on both knees at his side (`TopKneels` 308) and places both hands on his back (`HandsOnTheBack` 326:
  the right hand on the lower back, the left between the shoulder blades).
- Both are still (`Set` 332): one shallow breath each, a few frames apart, as in the Top / Down set (the farthest any joint moves
  from the set frame: 0.62 cm male, 0.52 female). The whistle (`Whistle` 400, 1.13 s later).
- The top wrestler covers the hips (`Cover` 408): chest onto the lower back, arms round the hips, both knees swing behind
  together, the right leg high over the bottom wrestler's legs and down beside his right foot (0.23 s for that last move);
  the bottom wrestler takes the defensive posture (elbows in, head up). `Outcome_Done` 462; the last frame is the
  position itself.

The motion rules, checked on the exported clips:
- **Steps** (`tools/steps.mjs`, both sexes): 3 per wrestler. Bottom: two strides, the step back into the stance. Top: two
  strides, the cover (both knees together; on the female rig the kneel and the cover count as that one step).
- **Turns are movements of their own** (his words today, about the warm-up: "Do not combine, to create unnatural sports
  movements"): every turn is a pivot with keys of its own between steps, never inside one. As in the warm-up, a foot turns on
  its heel or on its ball, not about its ankle: the top wrestler's first turn (50 degrees, frames 4 to 34) on the left heel and
  the right ball, his quarter turn to face (96 to 144) on the right heel and the left ball, the bottom wrestler's about-turn
  (92 to 176) on the right heel and the left ball; the balls stay within 0.14 cm and the heel feet's ankles within 0.7 cm of
  their places, the moving ankle under 1 cm per 30-fps frame (no step for the counter). A first draft turned both feet about
  their ankles (the balls swept the mat), the about-turn in 18 frames; it takes 42 now, and the clip grew from 6.80 to 7.60 s.
  The game's first test (hold h1) then found the bottom wrestler's foot 1.7 cm off the loop when the player was on the bottom:
  the asset solve lets a foot near the opponent go with the opponent's part, and the top wrestler's right shin, swept low across
  the bottom wrestler's right ankle (6.8 cm off it), dragged that foot 17 cm sideways and back in the last 0.4 s, which the source
  does not have. The right leg now crosses high, 19 cm or more from the ankle, and comes down beside the foot over 7 frames (30 fps);
  the clip grew to 7.80 s. Solved, the bottom wrestler's feet now move at most 0.89 cm per 60-fps frame in the cover (2.17
  before), and three frames before the end the bottom wrestler is 0.26 cm (female 0.21) and the top wrestler 0.67 cm (0.70)
  from the loop (1.57 and 0.77 before).
- **No bounce or snap:** the largest distance any joint moves from one 60-fps frame to the next is 6.48 cm (male; 6.14 female),
  the top wrestler's right knee as it comes over in the cover.
- **Hands:** no wrist inside a body in any frame (capsules round the bones of both wrestlers, `_work/parterre/handcheck.mjs`). The
  squat's hands were moved off the thighs (the palm 2.9 cm in them before). A point 7 cm past the wrist along the forearm reaches
  up to 2.6 cm into the bottom wrestler's trunk while the hands rest on his back: that point assumes a straight wrist, and the
  accepted Top / Down start reads the same way (4.4 cm with the hand on the elbow).
- **The end** is the par terre idle exactly: 0.000 cm on all 46 joints against frame 0 of `S_PARTERRE` (from the right:
  `S_PARTERRE_Mirror`; the A-bottom starts with the characters exchanged), both sexes, with `reseat` on the last key.
- The mat check reports the bottom wrestler's knees 2.3 to 2.9 cm and feet 4.4 cm below the mat once he lies down, and the top
  wrestler's feet 6.1 cm at the end: these are the `S_PARTERRE` pose's own figures, unchanged, which the game's solve seats.

Opened in MotionEditor.html headlessly (`_work/parterre/openplay.mjs`): each project loads with its two wrestlers, 60 fps, 456
frames and its 10 notifies, plays (120 frames in 2 s of wall time) and shows "No problems on this frame"; picture
`D:\crc_wav\NCWChampionships\Saved\AgentLogs\parterre\anim\play_T_StartParTerre_BBottom_TopFromLeft.png`. Measurements:
`Saved\AgentLogs\parterre\anim\` (`measure.txt`, `steps.txt`, `handcheck.txt`). The game plays the last 1.40 s before the
whistle and the cover after it, after a Greco-Roman passivity (`D:\crc_wav\NCWChampionships\IMPLEMENTATION_NOTES.md`, "Par terre
in freestyle and Greco-Roman").

**The rest in par terre** (`Match Flow/Par Terre rest (from the referees position)/`, `T_CoverHipsRest`, and its mirror image
under `Mirror images/The rest in par terre the top wrestler covers the hips/`; spec `moves/parterre/CoverHipsRest.mjs`; new,
2026-12-06). Under the UWW rules a pair that comes to rest on the mat with a wrestler on top rests in par terre, not in the
referee's position: the game plays this clip from `TOP` into the `PARTERRE` loop. The bottom wrestler lowers himself flat on the
stomach, the hands sliding forward and the knees back; the top wrestler brings the chest onto the hips, the arms round them, and
both knees come round behind. Nothing else: 36 frames at 30 fps (1.20 s, exported at 60 fps), both sexes, a `.motion.json`. The
cover technique of the same position, `CoverHipsParTerre` (one second; the bottom wrestler posts a foot and the top wrestler knocks
it back), stays a technique; as the game's rest it showed a 12.9 cm jump of a foot in one 60-fps frame. Checked: steps A 2, B 1
(both sexes); at most 5.81 cm (male) and 5.85 cm (female) per joint per 60-fps frame; the first frame 0.316 cm from `S_TOP`
(the head), the last 0.000 cm from `S_PARTERRE` (the mirror image the same against `S_TOP_Mirror` and `S_PARTERRE_Mirror`); a
wrist reads inside a body only in `S_TOP`'s own hand-on-the-elbow frames at the start (0 to 7; `S_TOP` itself reads so in all its
frames). The point 7 cm past the wrist (a straight wrist) reads up to 3.2 cm into the bottom wrestler's thigh while the hands
hold the hips and his legs slide back (60-fps frames 32 to 62), and clear in `S_PARTERRE` (1.8 cm): an approximation of a hand
that wraps the hip, as for the start (2.6 cm) and the accepted Top / Down start (4.4 cm). A flow clip (`lib_meta.FLOW_SLOTS` slot 26):
no technique, never picked, never flagged by the rotation; legal in freestyle and Greco-Roman, not in folkstyle.

### How the entries of the PNG were taken

| Entry of the PNG | Clip |
| --- | --- |
| To_The_Starting_Line (whistle); … (Top / Down) | `StartNeutral`; the four `StartTopDown_*Set` clips (since 2026-12-01: the start, the 1 s set and the whistle; the starts without the set are under `Not in the branch`) |
| Cross-Throat; Breakdown; Hip Heist; Switch; Sit Out; Standup, Escape (under Reversal Fail) | `CrossThroatPinfall`; `ArmChopBreakdown`; `LowLegOutHighLegBack`; `Reversal`; `SitOutTurn`; `StandupEscape` |
| Far Cradle, Near Cradle; Left / Right Tilt; Turk; Arm Bar (Pin and Par Terre Series) | `FarsideCradleLate`, `NearsideCradleLate`, `TiltLate`, `TurkLate`, `ArmBarLate` (since 2026-12-01): the setup and the Success of `FarsideCradle`, `NearsideCradle`, `Tilt`, `Turk`, `ArmBar`, which are now under `Not in the branch`, and a late-turn Fail (B ends on top; after the arm bar B stands up and escapes). Double Arm Bar (Pin Series, not in the PNG, since 2026-12-04): `DoubleArmBarLate`, the same for `DoubleArmBar` |
| Gut; High / Mid / Low Gut; Leg Lace Hold | `GutWrench`; `HighGut`, `MidGut`, `LowGutWrench`; `AnkleLace` |
| Left / Right Headlock; Left / Right HipToss; Hip Toss Left / Right; Arm Throw | `HeadAndArm`; `Hiplock`; `HipToss`; `ArmSpin` |
| Single-leg, Double-leg (Mat Return Series) | `SingleLegShot`, `DoubleLegShot`, new; the Fail is the sprawl with the downblock |
| Fireman's Carry Success / Fail | `FiremansCarryEntry`, new: it stops in the loaded carry (`FIREMANS`) or the stuffed carry (`FIREMANS_SCRAP`), where the four Fireman's series start. The full throw of the first set is under `Not in the branch` |
| Left / Right Lift Success and Fail; the Left / Right Lift Series | `LiftHold`, a move since 2026-12-03: Success locks and lifts into `LIFT_HOLD`, Fail is the bottom wrestler's legal defence holding (back to PARTERRE). The series hold the Reverse Lift of each side (`ReverseLift`), which starts on `LIFT_HOLD` (see "The par terre lift and the reverse lift") |
| Pummeling Series, Wrist Tie Series; Pummel (Greco) | One hold clip each, `PummelHold` and `WristTieHold`, new, followed by the tie-ups of the first set |
| "Arm Bar Series"; "Left / Right Legs Series"; "Escape Legs Series" | The Near Arm Bar Series; the Left / Right Legs In Series; the escape rows of the Legs Series |
| High / Mid / Low Gut Fail (Top / Down) | `HighGutFail`, `MidGutFail`, `LowGutFail`, new: the wrench is sloppy, the lock slips and the opponent ends on top. The defenses of the first set, in which the attacker stays on top, are under `Not in the branch` |
| Legs-In Turn Left; Legs-In Turn Right (all three legs series) | Since 2026-12-04 both turns lead to the near-fall ladder (Near-Pin), like the other turns; Success ends in the near fall, Fail in the ride. Legs Series: `LegsTurn` and its mirror image. Side rides: `SideLegsTurnSame` (toward the legs) and `SideLegsTurnAway` (away from them), so the Left series turns right with `SideLegsTurnAway` and the Right series with `SideLegsTurnSame`. The PNG sends Turn Right to the Pin Series without exposure; those clips (`LegsTurnPin`, `SideLegsTurnSamePin`, `SideLegsTurnAwayPin`) are under `Not in the branch` |
| The escape rows of the Near-Pin series | Scrap Fail and Scrap Success are the clips of the Peterson, Tilt and Hip Over series. Peterson and Hip Over (since 2026-12-01): `EscapePeterson`, `EscapeHipOver`, the escaper builds to the base and the holder stays on top; Success leads to Top / Down, Fail back to the ladder of the hold. The unsided Hip Over row of the PNG is split into Right (the PNG's) and Left. Tilt: `NearPinEscapeTilt`, both lead to Top / Down, in the Success the escaper reverses and ends on top, in the Fail he is off the back but underneath. `NearPinEscapePeterson` and `NearPinEscapeHipOver` are now under `Not in the branch` |
| (Stalemate) | Standing, the clip ends stalled in the over-under clinch (`OVER_UNDER`); on the mat, in the front headlock (`FRONTHEAD`). `Stalemate` and `StalemateMat` of the Match Flow start there |
| (Reversal Series) | The clip ends in Top / Down with the wrestler who just escaped underneath, on the base |
| (… Series) of a hold | The clip ends in the hold in which the clips of that series start |
| Legs series | Legs Series: both legs in, a double grapevine on a flat opponent (`LEGS_RIDE`). Left / Right Legs In Series: the cross-body ride with a figure-four on one leg (`SIDE_LEGS_RIDE`). They are entered from the position after a sit-out (`SITOUT_REAR`) |
| Stalemate Fail / Success under Body Lock Fail / Success | `Stalemate Success (Neutral)`: both stall, the whistle, they separate. `Stalemate Fail (Top/Down)`: no stalemate; after a successful body lock A finishes on top, after a failed one B does |

Positions added for the branch, each in the `poses.mjs` of its family: `FIREMANS`, `FIREMANS_SCRAP` (`br_firemans`);
`LIFT_HOLD`, `TECH_END_LACE` (`br_parterre`); `CHANCERY`, `CHANCERY_SCRAP`, `CHANCERY_LOCK`, `CHANCERY_NOLOCK`
(`br_chancery`); `ARMBAR_NEAR`, `ARMBAR_FAR`, `ARMBAR_DOUBLE` (`br_esc_armbar`); `PETERSON_HOLD`, `HIPOVER_HOLD`
(`br_peterson`); `SITOUT_REAR`, `LEGS_RIDE`, `SIDE_LEGS_RIDE` (`br_legs`); `FALL_END`, `TECH_END` (`br_nearpin`);
`OVER_UNDER_LEFT` (`br_ties`); `STAND_OUT`, `NEUTRAL_WIDE`, `CENTER` (`br_flow`). The game needs an idle for each
position it is to hold.

### What was checked, and what was not

Checked on 2026-12-03 (no unnecessary movement, the three-step limit, no bounces, the neutral cues):

- **Rework:**
  - Every technique file except the two lift clips was re-authored by hand (`Calmed 2026-12-03` in each header), and
    the spec builder now thins the keys (`CALM` in `tools/dsl.mjs`).
  - `node tools/steps.mjs --all`: 0 of 372 clips have a wrestler with more than three steps, on both rigs; there were
    90 before (male).
  - Bounces after a landing: 59 clips had one; 13 male and 11 female clips are still flagged, and none is a rebound:
    - the lifts of Blast Double, High Crotch and the Backstep;
    - the level changes and stand-ups of the shots (Single Leg, Knee Snatch, High Single scrap, Snap-Down Double scrap);
    - the jump of Winner Tournament Success;
    - three that are part of the hold: the hip lift that seats Peterson Success on the Peterson hold (7 cm), the switch
      lever in Tilt Late Fail (8 cm) and A's stand-up attempt in the Double Arm Bar scramble Fail;
    - a 3 cm settle in Neck Bridge Fail (male), within the 3 cm a landing may settle.
- **Export:** 753 entries, both sexes, 0 failed.
- **Validation at 60 fps** (the 692 clips that existed before, per sex), before → after:

  | | Intersect | Mat | Limit | Reach | Contact |
  | --- | --- | --- | --- | --- | --- |
  | Male | 4,282 → 3,888 | 5,160 → 4,778 | 178 → 170 | 4 → 6 | 10 → 6 |
  | Female | 5,186 → 4,706 | 5,236 → 4,922 | 206 → 184 | 20 → 14 | 8 → 10 |

  - A few clips have a new reach finding (0.5 to 2.2 cm, 1 to 5 frames): Turn in Success, Escape Tilt (and its pin
    wrapper and Near-Pin escape), Side Legs Turn Same Pin Success (B's foot).
  - A few have a new contact finding (1.6 to 2.3 cm, 1 or 2 frames, female): Pinfall, Collar Tie Success.
  - The builder rules that keep these small: a key is not thinned when a hand would leave its reach on the straight
    motion; the key before the last is never thinned (the end grips seat as written); between the start and the end a
    free hand stops at 0.97 of the arm instead of 0.985.
- **Start and end on the idles:** all-joint check of every authored and mirrored clip against the game's idles and
  mirror idles: 0 over 0.5 cm, both sexes.
  - The neutral cues other than the left lead start and end on their own stances (`CUE_*` in `entry.json`).
  - Turn in Success and Back Heel Trip Success needed `reseat` on their last key to seat the end grips afresh.
- **Success against Fail** up to the boundary: identical in every move, both sexes. The one exception is the Far Arm
  Bar scramble (`share: false`): its channels differ in B's left hand, which a grip holds, as before the rework.
- **Notifies:** `tools/notifies_decode.py` accepts all 1,749 sidecars and checked FBX files.
- **Test suites:** all 16 pass.
- **Not checked:** playback. The rework was judged from sheets, the counters and the validation. Long holds now end
  several Fail clips, because the clip lengths are fixed.

Checked on 2026-11-29 with headless Chrome and Node 25:

- All 620 entries exported for male and female, 0 failed. Every one of the 341 entries of the PNG has a folder with
  both sexes.
- Every one of the 588 clips of the first export is in the library with the same duration and twice the frames minus
  one. Every file of the Unreal export of the game's clips has its copy; the largest difference between an imported
  game clip and its file is 0.06 cm.
- `tools/notifies_decode.py` accepts all 1,308 sidecars and every eighth FBX (327 files: block, hash, notifies).
- Every clip has its `Outcome` notify; every clip with a boundary has both windows, and they close on the boundary.
  The Success and the Fail clip of a move have the same boundary and the same windows.
- In every pair of Fail and Success that leads to the same place, the winner ends on top.
- `tools/unreal_import_wrestling.py` reads `Branch/manifest.json` and adds the four `ME_` tracks, against the mock
  `unreal` module of the test suites.
- The four test suites that read the sample projects pass with the projects in `tools/tests/fixtures/` (412 checks).

Checked on 2026-12-01 (the near-fall ladder and the `Count` track):

- Re-exported for male and female with `--spec` and `--only`: the 24 entries served by NearFall2, NearFall3,
  NearFall4, Pinfall, TechFall, NeckBridge, TurnIn and TurnOut (Near-Pin, Match Flow, Not in the branch, Mirror images),
  and the three Arm Bar Success entries (Pin Series, Par Terre Series, Not in the branch). `INDEX.md`, `manifest.json`
  and `clips.csv` are rebuilt from the `entry.json` files on disk: no entry was lost (12 sex records added for the
  rungs), and a file put by hand into a clip folder was left in place.
- `tools/notifies_decode.py` accepts the sidecar and the FBX of the new clips; the `Count` states are in the sidecar,
  the FBX of both wrestlers, `entry.json` and `manifest.json`. The measured `Shoulders_Down` states equal the flat frames
  of every Near-Pin clip, frame for frame at 60 fps, for both sexes.
- At 60 fps no clip of `moves/br_nearpin/` and no Arm Bar Success has an unreachable target or a contact that cannot
  be held (the female Neck Bridge had one before its opening was changed; the Peterson scrap escapes of the Near-Pin
  series, from another family, still report one unreachable target in the female clip). In the rungs the editor reports only what NEARFALL
  contains by itself (A's right upper arm 10 to 12 cm into B's thigh, A's toes 6.5 cm into the mat, and in the female rig
  the torsos 14 to 15 cm into each other), plus B's elbows 1.8 to 2.3 cm into the mat on a few frames of NearFall2 and
  NearFall4, A's left arm 8.3 cm into B's head on one frame of the female NearFall2, and A's head 14 cm into B's torso on
  two frames of the female NearFall3. The new openings add one or two frames of torso overlap at the level of the hold
  (14 to 15 cm, female).
- The integration: the 16 entries of the hold ladders, the 16 Peterson and Hip Over escape entries (Near-Pin and the
  hold series), 8 `Not in the branch` entries of the replaced near-pin escapes, Peterson, Hip Over and Standing Peterson
  Success, the 4 set starts and the 2 tie loops with their mirror images, and the 4 starts without the set, for male and
  female. Afterwards `manifest.json` has 1,324 sex records; the only folders that left it are the two unsided Hip Over
  escape rows of Near-Pin, now Left and Right. The hold ladders and their escapes have no unreachable target and no
  contact that cannot be held; Peterson Success (one contact, both sexes) and the female Standing Peterson Success
  (one unreachable target) report what they reported before.
- Part 2 of the integration (the late turns, the cradle and tilt ladders and their pin escapes, the measured count
  states of every clip that leads into a ladder, the end-grip fixes, the loop windows): every entry exported again that
  it touched, 726 of 726 entries exported afterwards, none lost.
- All the ladders, measured on the exported 60 fps clips for male and female (`node` scripts in the session scratchpad,
  not in `tools/`): 144 clips per sex, 366 sequences per sex (every entry into rung 2, rung to rung, rung to the fall,
  rung to every escape and scramble with the roles exchanged, every escape Fail back to a rung; generic ladder, Peterson,
  Hip Over, both cradles and the tilt, left mirrors included). The notified `Shoulders_Down` states equal the flat frames
  in every clip. The longest contiguous flat time outside a fall is 0.717 s (male) and 0.700 s (female): a hip over
  settle and the first 0.2 s of its escape. Every fall's 1 s count first completes on its 'Whistle' (Pinfall 1.90 s, the
  hold falls 1.50 s), after any rung. Of the 366 seams per sex, 361 are 0.000 cm; the others are Peterson Success into
  its rung 2 (0.10 cm male, 0.33 cm female), Tilt Success into its rung 2 (0.10 cm, both sides) and Cross-Throat Success
  into the near-fall ladder (14 cm and 32 cm, see above; 0.000 cm since 2026-12-01, with 0.53 s flat across that seam).
- Pre-existing problems that the late turns and ladders carry: one contact that cannot be held in Near Cradle Success
  (male, the base turn's) and in Standing Peterson Fail (both sexes; gone since 2026-12-01), one unreachable target in the
  female late cradle Fails and in some female scrambles of the holds, all on one or two frames at 60 fps.

Checked on 2026-12-01 (start and end positions against the game's idles, see "Start and end positions"):

- The changed source files exported again for male and female with `--spec` (29 files and 111 entries in the first
  pass, 128 files and 492 entries in the second, 0 failed); `INDEX.md`, `manifest.json` and `clips.csv` rebuilt, 726
  entries and 1,452 sex records as before. `mirror-idles` added 8 folders (16 sex records) to the game originals of the
  index and of `manifest.json` (`gameOriginals`, with `mirrored: true` and `mirrorOf`; 148 records).
- The FBX check (root and pelvis of the first and last frame, both sexes): 1,740 of 1,740 comparisons per sex within
  1 cm and 2 degrees, mirrored clips against the mirror idles; before, 133 per sex were off. Every root is static.
- The all-joint check with the editor's probe: every start and end within 0.5 cm, see "Start and end positions".
- Validation at 60 fps, whole library (`manifest.json`, one record per clip and sex): male 4 unreachable targets and 10
  contacts that cannot be held (16 at the start of 2026-12-01), female 26 and 8 (30). No clip has a problem it did not
  have before; what remains is on one or two frames, for example Standing Peterson Success (female, 0.5 cm) and
  Fireman's Scrap Drive Fail (female, 0.6 cm).

Checked on 2026-12-01 (Success and Fail up to the boundary, see "Conventions"):

- Before: 125 of 136 moves and the 11 scraps that branch off a move differed on the frames up to the boundary by more
  than 0.05 cm (median 2.6 cm, largest 16.4 cm: Hip Lock, male, B's left lower arm). After: 0.000 cm in all 294
  comparisons (136 moves and 11 scraps, both sexes), the sources built as the export builds them.
- Exported again for male and female: the 136 changed specs, 546 entries, 0 failed; the other 180 entries are
  untouched. `INDEX.md`, `manifest.json` and `clips.csv`: 726 entries, 1,452 sex records, 148 game originals.
- Starts and ends: 1,740 of 1,740 FBX comparisons per sex, every joint within 0.5 cm of the idle or the mirror idle.
  The seams into the near-fall ladder and the tie loops stay at 0.000 cm.
- Joint acceleration (cm per frame² at 60 fps, every joint of both wrestlers, from 3 spec frames before the boundary to
  6 after, against the clips before the change): 90 of 522 clips, in 45 specs, have a peak above 1.2 times the old one
  and 2 more. The excess over that limit is up to 1 in 15 specs, 1 to 3 in 17, 3 to 6 in 11 and 6 to 10 in 2. The
  largest: Low Gut Fail (19.1 to 32.4, male), the Peterson scrap escape (27 to 39), Escape Far Arm Bar Fail (13.6 to
  22.1), Chancery Body Lock Success (5.8 to 12.9, female), Spladle Success (31.5 to 42.9). The peak of a move rises by
  1.9 at the median and by 13.2 at most; 14 moves have the same or a lower peak.
- Validation, flagged frames of the 546 entries before and after: unreachable targets male 4 and 4, female 28 and 22;
  contacts that cannot be held 6 and 6 for both; limits male 462 and 448, female 474 and 456; mat male 146,339 and
  146,208, female 141,366 and 141,277; overlaps male 18,980 and 18,988, female 20,532 and 20,491. No clip has a new
  unreachable target or contact. Whole library: male 4 unreachable targets and 10 contacts, female 20 and 8 (26 and 8
  before). For this, four sources changed after the boundary: Lateral Drop (B's right foot 1 cm higher on the lift),
  Navy Tilt (B's posted hand about 5 cm closer), Sit Through (A's posted hand about 6 cm closer) and Fireman's Drive
  (B 4 degrees further over on the drive).
- Notifies: frame counts, durations, boundaries, windows, events and `Shoulders_Down` unchanged. The measured
  `NearFall_Criteria` of the Peterson and Hip Over scrap escapes (26 sex records) moved by a few frames at the
  boundary: spans of 0.02 to 0.15 s.

Checked on 2026-12-03 (the par terre lift and the reverse lift, see above; the first pass of the day. The second pass
the same day gave the Reverse Lift two deliberate steps and a continuous lift into the throw (2.63 s, Fail 2.07 s); it
was re-exported with the whole library, see the check above):

- `LiftHold` and `ReverseLift` built as the export builds them (60 fps, foot lock, mirror) and then exported for male
  and female with `--spec LiftHold,ReverseLift`: 8 entries, 32 FBX, 0 failed. `INDEX.md`, `manifest.json` and
  `clips.csv`: 726 entries, 1,452 sex records, 148 game originals; `T_LiftHold_L`/`_R` left `clips`, their `_S` and
  `_F` came in. `tools/notifies_decode.py` accepts all 16 sidecars and 32 FBX.
- Validation at 60 fps, every clip and sex: 0 unreachable targets, 0 contacts that cannot be held. Overlaps deeper
  than 12 cm last at most 3 frames at 60 fps (A's arms in the lock and B's arm as B goes over A's shoulder, 12 to
  16 cm); the leg hooked over A's shoulder in the inverted hold sits 7 to 9 cm into A's upper arm; the end on NEARFALL
  keeps what NEARFALL contains. Whole library unchanged: male 4 unreachable targets and 10 contacts, female 20 and 8.
- Success against Fail on frames 0 to the boundary: 0.000 cm (both specs, both sexes, authored and mirrored). Seams
  (exported projects): Lift Success into both Reverse Lift clips and Reverse Lift Success into the first rung 0.000 cm.
- The FBX idle scan: 1,740 of 1,740 comparisons per sex; the all-joint check: the Reverse Lift Success ends 0.22 cm
  (male) and 0.20 cm (female) from NEARFALL and its mirror idle.
- Quality was judged from contact sheets of every key (profile, front, perspective and top views, both sexes), not
  in playback.

Not checked, or known to be wrong:

- **The lifts in playback.** The throw (1.87 to 2.13 s of Reverse Lift Success) is fast and was judged frame by frame;
  the four-step walk carrying B is brisk (0.67 s). The Par Terre setup walks A from the hips to the shoulder in 1 s.

- **Acceleration at the shared key.** Success and Fail are the same up to the boundary since 2026-12-01 (see
  "Conventions"). Where the two branches leave the boundary in opposite directions, the key between them adds joint
  acceleration in 45 specs (see the check above); the clips were judged from the numbers, not in playback.

- **Leftover files.** The four Tilt escape rows of Near-Pin (`Escape Left / Right Tilt Fail / Success`) still hold the
  `T_EscapeTilt_*` files of the export of 2026-11-29 next to their current `T_NearPinEscapeTilt_*` clips, and
  `Match Flow/Warmup/Male` holds an export made by hand in the editor. The exporter leaves files it did not write; they
  are not in `manifest.json`.

- **Unreal.** Nothing of the library has been imported into the engine or played in the game.
- **Quality was judged from contact sheets**, not from playback. The male sheets of every new clip were looked at;
  most female clips and all mirrored clips were judged from the validation report alone. The reports of the authors
  name feet and knees that slide where a wrestler turns on the mat, short deep overlaps where bodies pass each other,
  and quiet setups in the hold series.
- **One-frame grip errors at 60 fps.** At the 30 key frames per second of the sources no clip has an unreachable target
  or a contact that cannot be held. Baked at 60 fps, 66 clip records (old and new) show such a problem on a single
  in-between frame, 0.5 to 3.5 cm short.
- **End positions.** 55 entries end on another position than the parenthesis of the PNG names, most of them clips of
  the first set (for example Knee Drop Single Success ends in the single-leg position, not in Top / Down). `INDEX.md`
  prints them in bold.
- **The Fail of a Near-Pin escape reuses the follow-through of the escape** (the escaper gets off the back and the
  holder covers him), so its event notifies are still named `Escape` and `Base`, and it shows no sloppy moment of A.
- **The same clip serves several entries** (Arm Bar in the Pin and the Par Terre series, for example). In
  `manifest.json`, `clips` names every clip once and `entries` every folder.

## The wrestling set

This section describes the first 147 source clips (twelve families) and their 30 fps export of 2026-11-26. The same
sources are in the library at 60 fps.

The clips follow the same conventions as the clips that were already in the game:

- 30 frames per second in the source files and in the first export. The library is baked at 60 fps.
- Actor roots are static: wrestler A at X = -70 facing +X, wrestler B at X = +70 facing -X (Unreal axes, cm). All
  travel is on the pelvis, and there is no root motion.
- A is the wrestler who performs the named technique; B is the opponent.
- `T_<Technique>_<Side>_S_<A|B>.fbx` holds the setup and follow-through (the technique works).
  `T_<Technique>_<Side>_F_<A|B>.fbx` holds the same setup, then the defense (the technique is stopped). Both share
  frames 0 to `boundaryFrame`, where each holds an identical full-pose key for both wrestlers, so the game can play
  the setup and branch on that frame.
- Side `R` is the authored clip (A's right hand, arm or leg performs the action), and `L` is its mirror image.
  Techniques without a side have a `Mirror` copy instead.
- One-second positional clips and starting positions have no branches: `T_<Name>[_<Side>]_<A|B>.fbx`.
- Clips start on one of the game's positions (NEUTRAL, TIE, SINGLE, FRONTHEAD, TOP, BROKEN, NEARFALL, REAR) or on a
  position defined in `moves/<family>/poses.mjs`. They end on a position where the technique allows.
- Male and female clips are built separately from the same source against each skeleton.

The manifest (`Branch/manifest.json`; `Wrestling/manifest.json` for the first export) lists the following for every clip:

- its files, frame count and duration;
- `boundaryFrame` and `boundaryTime`;
- phases, markers and contact intervals;
- the start placement and the editor's validation counts.

An export with the 1.2 `tools/me.mjs` also writes the notifies of each clip into its record, and, for a clip with
notifies, the sidecar under `files.notifies`.

### Contents (68 techniques, 6 one-second clips, 5 starting positions)

| Family (`moves/…`) | Clips |
| --- | --- |
| `ties` | Underhook, DoubleUnderhook, Pummeling, HeadChancery, InsideTie, OutsideToInsideTie, ElbowTie, WristTieBaseball, TwoOnOne |
| `angles` | SlideBy, DuckUnder, ArmDrag, TwoOnOneHiDive, TwoOnOneDuckUnder, SnapDownFrontHeadlock |
| `legs` | KneeTap, HighSingle, LowSingle, SnatchSingle, SnatchSingleLeg, KneeDropSingle, BlastDouble, HighCrotch |
| `throws` | Hiplock, HipToss, HeadAndArm, ArmSpin, LateralDrop, FiremansCarry |
| `trips` | Backstep, LegSweep, WhizzerHipOver, BackHeelTrip, SuckBack, StraightLift |
| `parterre` | LowGutWrench, MidGut, HighGut, GutWrench, AnkleLace, ReverseLift; one-second: CoverHipsParTerre, ToGutHold, ToLegLace |
| `tilts` | NavyTilt, Tilt, CheapTilt, CrossfaceTilt, ReverseTilt; one-second: CoverHipsFolk |
| `pins` | ArmChopBreakdown, Turk, CrossThroatPinfall, ArmBar, DoubleArmBar, DoubleButcher |
| `cradles` | NearsideCradle, FarsideCradle, StandingCradle, Spladle (re-authored 2026-12-04: from the side legs ride, in the Legs In Series), StandingPeterson |
| `escapes` | GranbyRoll, StandupEscape, Reversal (switch), SitOutTurn, SitThrough, SitRoll |
| `counters` | PeekOut, ArmWhizzer, RubberArm, LowLegOutHighLegBack (hip heist), HighLegBack |
| `starts` | one-second: Downblock, DownblockSprawl; StartNeutral, StartTopDown_BBottom_TopFromLeft, StartTopDown_BBottom_TopFromRight, StartTopDown_ABottom_TopFromLeft, StartTopDown_ABottom_TopFromRight |

Escapes and counters are performed by the wrestler who is underneath or being attacked. That wrestler is still A,
so those clips start on a position with the roles exchanged (for example "TOP (A bottom)"). The manifest fields
`from` and `to` name the start and end position of every clip.

### How names with more than one reading were taken

Each source file in `moves/` starts with a comment that states its setup, follow-through and defense.

| Name in the request | Reading used |
| --- | --- |
| (left) / (right) | The side of the wrestler doing the technique: the hand, arm or leg that performs the named action. |
| hipover | The whizzer hip-over: a counter to a single leg that throws the attacker over the hip. |
| cross throat to pinfall | A legal pressing hold (forearm under the jaw line to the far shoulder), turning the opponent to the back and holding the fall. The frame of the fall carries the marker `Fall`. |
| low leg out, high leg back | The hip heist from the bottom. |
| high leg back | From a tripod with the ankle held: the high leg is kicked back and away to break the grip. |
| reversal | The switch. |
| snatch single / Snatch Single Leg | The first ends in standing single-leg control (HIGH_SINGLE); the second runs the pipe and finishes on top. |
| rubber arm | The limp arm out of a whizzer. |
| arm whizzer | The overhook defense of a single leg. From the game's SINGLE position the held leg is the left one, so the authored clip is `L` and `R` is its mirror. |
| standing takedown criteria | Position TD_STAND: the opponent on hands and knees, the attacker standing behind the hips with both hands on the waist. |
| spladle | Since 2026-12-04, Mr Shabazz's description: from the side legs ride the opponent comes up on his hands and the free foot, the attacker keeps the leg hook standing, takes the far thigh across the back with the head ducked and rolls him forward over the shoulders into the pin (SPLADLE). Before, a counter to the single leg. |
| top/down start, top from the right | The arms are the mirror image (left arm around the waist, right hand on the right elbow); the right arm cannot reach around the waist from the right side. |

### Positions added by the set

The game has eight positions. These clips end on (or start from) further positions, defined in
`tools/poses_extra.mjs` and `moves/<family>/poses.mjs`. The game needs an idle for each one it is to hold.

| Position | Defined in | Used by |
| --- | --- | --- |
| TWO_ON_ONE | `tools/poses_extra.mjs` | TwoOnOne (end), TwoOnOneHiDive, TwoOnOneDuckUnder (start) |
| UNDERHOOK, DOUBLE_UNDERHOOK, OVER_UNDER, HEAD_CHANCERY, INSIDE_TIE, OUTSIDE_TIE, ELBOW_TIE, WRIST_TIE | `moves/ties/poses.mjs` | the tie-ups |
| HIGH_SINGLE | `moves/legs/poses.mjs` | HighSingle, SnatchSingle |
| PARTERRE, GUT, LACE, TD_STAND | `moves/parterre/poses.mjs` | par terre turns and one-second clips |
| TILT_HOLD, TILT_HOLD_REV | `moves/tilts/poses.mjs` | the tilts |
| CRADLE_HOLD, CRADLE_HOLD_FAR, SPLADLE_HOLD | `moves/cradles/poses.mjs` | the cradles; the spladle (end; SPLADLE redefined 2026-12-04), its ladder and escapes (`moves/br_spladle/`) |
| NEUTRAL_START, TOP_RIGHT_SIDE | `moves/starts/poses.mjs` | starting positions |

Until 2026-12-01 the positions deviated from the game's own in these points; all are corrected (see "Start and end
positions: the game's idles" under The branch library):

- In REAR, wrestler A stood 8 cm further to the side (to keep the head beside B's back). `RA` is the game's again.
- The bottom wrestler of FRONTHEAD solved about 22 cm (female 23 cm) closer to A than `FB` is written, because its
  hands hold A's knees, which are out of reach, and the grips pull the pelvis. `FB0` in `tools/poses_base.mjs` is the
  game's pose (the arms reach for the knees), and `state('FRONTHEAD')` is `[FA, FB0]`. `FB` stays for the poses that
  hold the knees.
- TIE and the female TOP did not match the idles at the elbows (TIE 22.9 cm, female TOP 1.5 cm); `TA` and `OB` carry
  the idle's elbow and reach since then.

### Measurements reported for the full set

These results were reported for the measurement of 2026-11-26 with Unreal Engine 5.8.4, headless Edge and Node 25,
on the full set made with editor 1.1.

| Check | Reported result |
| --- | --- |
| Unreal export of the existing assets (`unreal_export_all.py`) | 2 skeletal meshes and 282 animation sequences written, 0 failed. |
| Source clips | 79 files: 68 techniques (two clips each), 6 one-second clips and 5 starting positions, 147 clips in total. |
| Export | 588 clips = 1,176 FBX (147 clips × male and female × authored and mirrored), 0 failed, 146 MB. |
| Editor validation of all 588 clips | 0 unreachable targets and 0 contacts that cannot be held. Body-intersection ranges: 1,294 male, 1,666 female (4.4 and 5.7 per clip, most of them overlaps that the positions contain). Joint-limit warnings: 66 male, 70 female. Measured before the mat check of 1.2, which these counts do not include. |
| Joint positions in Unreal (`unreal_verify_wrestling.py`) | 25 sampled clips, both wrestlers, 3,450 joint samples on three frames each: the largest difference from the editor was 0.08 cm. |
| Import of the whole set (`unreal_import_wrestling.py`, dry run) | 1,176 sequences imported onto `SK_Male_Skeleton` and `SK_Female_Skeleton` with sync markers and curves, 0 failed. Nothing was saved to the project. |

Timing of the authored clips: follow-through clips average 1.48 s (1.13 to 2.07 s) and defense clips 1.26 s. The
branch boundary lies 0.42 s after the start on average.

The following has not been verified:

- The clips have not been played in the game or wired into its Blueprints, technique data assets or state graph.
  `unreal_import_wrestling.py` has only been run as a dry run, and its notify code only against a mock.
- Quality was judged from contact sheets (`Wrestling/Review/`), not from playback at speed. Every clip was checked
  on the male character. Female clips were checked by the validation report, with a few sheets opened.
- The clips are keyed poses solved by inverse kinematics, which has these consequences:
  - feet slide during some turns in the throws and during go-behinds;
  - fast hip throws pass the torsos through each other for one or two frames;
  - hands are placed on the opponent without finger contact, because the skeleton has no finger bones.
- The game's own positions are the reference for chaining. Clips that end on a position added by this set have no
  idle clip in the game yet.
