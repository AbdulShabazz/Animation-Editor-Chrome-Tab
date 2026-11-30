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
- Anim Notifies for Unreal;
- an FBX round trip that restores the editor data exactly.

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
| `tools/` | The command lines (`me.mjs`, `branch.mjs`), the branch tree (`branch_tree.mjs`), the authoring library (`dsl.mjs`, `poses_*.mjs`; the pose language is described in `tools/AUTHORING.md`, the rules of the branch set in `tools/BRANCH_AUTHORING.md`), the rig descriptions (`rigs/`), the browser automation (`cdp.mjs`, `session.mjs`), the Unreal scripts, `notifies_decode.py` and the test suites (`tests/`, with their two sample projects in `tests/fixtures/`). |

`editor-src/ext.js` is the obsolete location of the 1.1 extension code, which now lives in
`editor/ext/ext-1.1.js`; the build no longer reads it, and it can be deleted.

## Opening the editor

Double-click `MotionEditor.html`. The page runs from `file://` and needs no server and no installation. Keep the
`editor/` folder next to it, because the page loads fourteen script files from there. To get one self-contained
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
| | `motion-editor.clipboard.v1` | The shared clipboard: keys, markers, contacts and notifies. |
| | `motion-editor.poseclip.v1` | The pose clipboard of the Tracks tab. |
| | `motion-editor.history.settings.v1` | The History settings, shared by all tabs. |
| | `motion-editor.fbx-roundtrip.v1` | The two FBX round-trip switches. |
| | `motion-editor.drivers.ui.v1` | The Drivers interface: visibility, Place mode and the script window. |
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
| `editor/ext/cliplist.js` | source | The clip list across a reload: the imported files and the connected folder are kept in IndexedDB and put back on start; Reconnect and Forget for a folder that needs access again. |
| `editor/ext/tracks.js` | source | The Tracks tab, the TRACKS lane and the pose operations. |
| `editor/ext/history.js` | source | Undo steps with reasons, the persistent history, the autosave and the recovery snapshots. |
| `editor/ext/drivers.js` | source | The Drivers tab, the viewport primitives, assignments and scripts. |
| `editor/ext/notifies.js` | source | Anim Notifies: the timeline rows, the panel and the export. |
| `editor/ext/fbx-roundtrip.js` | source | Bone translation curves, the editor data block in the FBX, exact restore and the residual fit. |
| `editor/ext/timing.js` | source | Clip timing: the timing control and panel, the rescale and retime of every time-bearing item, the export line of Bake & Export, exact FBX key times and the metadata duration. |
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
| 2 | **Animate** | The main workspace: viewport, inspector, and a timeline with keys, contact bars, markers, notify rows and the FK, TRACKS and Drivers lanes. |
| 3 | **Curves** | Value curves per channel of the base layer, key dragging, an ease curve per key, and the path type (Spline or Linear). |
| 4 | **Contacts** | Grips and mat pins (ADD, SOLVE PRIORITY, GRIPS AND MAT PINS): attach and release times, blend, orientation hold. |
| 5 | **Rig** | Character import (FBX or GLB) or the built-in mannequin, bone mapping, joint limits and rig profile JSON. |
| 6 | **Bake & Export** | Bake, validation report, export for Unreal, FBX round trip, Anim Notifies, starting offsets, performance, recovery. |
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

The rows key like any control. A timeline row **FK Bones** per wrestler shows the frames with FK keys; click a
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
the tag NOTIFY. The name of an instant notify is cut before the next notify of its row.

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
notifies of the other wrestler stay.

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
| K | anywhere | Key the selected control, or the active track's targets |
| Shift+K | anywhere | Key the whole pose: every stock control except Body Follow, plus the FK and IK/FK channels in use |
| K / Shift+K | Drivers tab | Key or unkey the selected primitive / key its group |
| Delete, Backspace | anywhere | Delete the selected keys |
| Delete, Backspace | TRACKS row, or Tracks tab | Delete the selected track keys, else the pose selection range |
| Delete, Backspace | NOTIFIES row | Delete the selected notify |
| W / E | anywhere | Gizmo: move / rotate |
| W / E | Place mode | Place gizmo: move / rotate |
| P | Drivers tab, or Place mode | Start or end Place mode |
| F | anywhere | Frame both wrestlers |
| M / Shift+M | anywhere | Add a marker / a branch boundary |
| N / Shift+N | anywhere | Add a notify / a notify state of 10 frames |
| H | anywhere | Open or close the History panel |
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
| Esc | during a timeline drag | Cancel the drag: on the NOTIFIES, TRACKS, Drivers and FK rows, a base key drag, a box selection or a contact drag |
| Esc | anywhere else | Discard an unconfirmed edit (draft); then close the History panel |
| Esc | dragging a primitive, Place mode | Cancel the primitive drag or the Place drag; else end Place mode |
| Esc | NOTIFIES row | Clear the notify selection |
| Esc | Clip timing panel open | Close the panel without applying |
| Enter | Clip timing panel | Apply |
| Up / Down | Clip timing field | Step the frame rate, the frames or the duration (by one frame) |
| Shift / Ctrl while dragging a primitive | viewport | Fine movement / snap |

These rules apply to the table:

- **One selection.** The timeline holds one selection at a time: base keys, a contact, a notify, track keys or the
  pose range of the Tracks tab, or a key of another lane. A new selection drops the previous one, so Delete, Ctrl+C
  and Ctrl+X act on the selection made last.
- **Newest clipboard.** Ctrl+V and Ctrl+Shift+V paste whichever clipboard holds the newest copy: the key clipboard
  (Ctrl+C on base keys, Ctrl+Shift+C) or the pose clipboard (Ctrl+C on a TRACKS row). Ctrl+V merges the pose copy
  only on a TRACKS row; Ctrl+Shift+V merges it on a TRACKS row and in the Tracks tab.
- "TRACKS row" and "NOTIFIES row" mean that the last press on the timeline was on such a row and the timeline has
  the focus.
- **Alt.** A key pressed with Alt does only what an Alt shortcut defines: Alt+V and Alt+Shift+V, and Alt+drag and
  Alt+click on a TRACKS row. Alt+digit and Alt+arrow do nothing.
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
| Characters | `await loadCharacter(url, which = "both", name)`, `rigInfo(ci)` |
| Solve and export | `probe(frame)` (world joint positions and problems), `validate({ step })`, `resolveContacts()`, `await exportClip({ step, fbx, glb, rootMotion, space, embed })`, `sheet({ frames, views, cellW, span, overlay, title, cols })` (PNG data URL; views `profile`, `profileR`, `top`, `end`, `endB`, `persp`) |
| 1.1 tools | `mirror({ keepOriginal })`, `mirrorProject(p, { rename })`, `clone(name)`, `addMarker(f, name, kind)`, `markBoundary(f, name)`, `phases()` |
| History | `history()`, `undo()`, `redo()`, `historyGoto(i)`, `await autosaves()`, `await restoreAutosave(id)`, `await checkpoint(reason)` |
| Notifies | `notifies()`, `addNotify(fields)`, `updateNotify(id, fields)`, `removeNotify(id)`, `copyNotifies({ selectedOnly })`, `pasteNotifies({ atPlayhead })`, `notifiesDoc(step)` (the sidecar) |
| FBX | `fbxRoundTrip()` |
| Drivers | `trustScripts(on)`; `drivers.groups()`, `status(gid)`, `storage(gid)`, `clearStorage(gid)`, `presets()`, `addPreset(id, ci)`, `addGroup(ci, fields)`, `addPrimitive(gid, type, fields)`, `setScript(gid, text)`, `setValue(gid, pid, v)`, `value(gid, pid, f)`, `run()`, `trusted()`, `select(gid, pid)`, `openScript(gid)`, `closeScript()` |
| Tracks | `tracks.list`, `add`, `update`, `duplicate`, `remove`, `move`, `setActive`, `active`, `keyWeight`; `select`, `selection`, `selectionInfo`; `copy`, `cut`, `delete`, `deleteRange`, `clone`, `merge`, `overlay`, `pasteTrack`, `clipboard`, `clearClipboard`, `paste`; `keys.select`, `keys.selected`, `keys.move`, `keys.remove`; `layerValue`, `ownValue`, `channelKind`, `regionOf`, `state` |

The timing calls work as follows:

| Call | Result |
| --- | --- |
| `timing()` | `{ fps, frames, lastFrame, duration }`; `frames` = `lastFrame` + 1, `duration` = `lastFrame` / `fps`. |
| `setTiming({ fps, frames, duration, keep, fit })` | Applies the change as **Apply** does, as one undo step "timing". Every field is optional; `frames` and `duration` are alternatives. `keep` is `"duration"` (default) or `"frames"`; `fit` is `"extend"` (default) or `"retime"`. Returns `{ ok: true, fps, frames, lastFrame, duration, merged, scale, snapped, changed, outside }` or `{ ok: false, error }`. A request without a change returns `changed: false` and adds no step. |
| `setFps(fps)` | Unchanged from 1.1: sets the frame rate and moves nothing (undo step "Settings"). |
| `setFps(fps, { rescale: true })` | As `setTiming({ fps, keep: "duration" })`; returns the frame rate and throws a `RangeError` for an invalid one. |

`exportClip` returns `{ files, meta, project }`. `files` holds `A.fbx` and `B.fbx` (with `glb: true`, also
`A.glb.b64` and `B.glb.b64`) and, when the clip has notifies, `<clip>.notifies.json`. `meta` is the content of
`motion_metadata.json`; when driver scripts did not run because they are not trusted, it also has
`untrustedDriverScripts` (the names of their groups).

Extensions use these globals:

- `MotionEditor` (`version`, `internals`, `register`, `extensions()`, `start()`);
- `EXT12`, for example `compile`, `addCompileStage`, `addTab`, `timelineLanes` (with `reveal(id)`),
  `addInspectorSection`, `sharedStore`, `isTypingTarget`, `claimSelection(owner)` and `selectionOwner`, `boneAxes`,
  `allChannelIds`, `history`, `checkpoint`, `on` and `emit`;
- `window.__editor` (`app`, `vp`, `io`, `tl`, `ce`, `ext`, `api`, `ext12`, `drivers`, `notifies`).

A grip may carry `wOff`, a world-space offset from the joint named by `ref`, instead of a bone-space offset.
`resolveContacts` converts it on the grip's first frame.

## Export and Unreal

Bake & Export offers the following:

- BAKE: **Sampling**, **Root space** (*Own actor origin (Unreal)* or *Shared interaction origin*) and **Root
  motion** (off = in place). The Sampling options name the export rate, for example **Every frame (30 fps)** and
  **Every 2nd frame (15 fps)**. The line under them gives the export, for example "Export: 121 frames · 4.000 s at
  30 fps.", and warns when every 2nd frame does not reach an odd last frame or the export rate is not a whole
  number.
- **Validate and bake**, which fills the VALIDATION REPORT.
- EXPORT FOR UNREAL: **Export bundle (.zip)**; **FBX** and **GLB** per wrestler; **Metadata**, **Contacts CSV**,
  **Baked JSON**, **Project file** and **Helper scripts**.
- **Notifies JSON**.
- **Embed editor data in FBX** and **Fit FK residuals on import**.

Bake and export warn when a driver script is not trusted in this tab, because the result then lacks its motion.

| File | Contents |
| --- | --- |
| `<clip>_<wrestler>.fbx` | ASCII FBX 7.4: skeleton and baked animation for the existing Unreal skeleton, with the editor data block when enabled. `CustomFrameRate` is the export rate (`TimeMode` 14, custom, for rates without an FBX constant such as 25 or 12.5). Key i is at i × 46 186 158 000 / rate ticks, rounded half up from the exact value. |
| `<clip>_<wrestler>.glb` | Binary glTF: mesh, skeleton and baked animation; the wrestler's notifies in `animations[0].extras`. |
| `motion_metadata.json` | `generator`, `clip`, `take`, `fps`, `frameCount`, `duration`, `units`, `rootSpace`, `rootMotion`, `characters` (with start offsets), `relativeStart`, `contacts`, `validation`, `markers`, `phases`, `notifies`, `notifiesFile`. `fps` is the export rate and `duration` is (`frameCount` − 1) / `fps`, the length of the exported curves. Markers, phases and contacts that start after the exported clip are left out; those that end after it end on its last frame and carry `clamped: true`. |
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
| `tools/unreal_import_wrestling.py` | Imports every clip of `Branch/manifest.json` (its list `clips`, which names every clip once) onto `SK_Male_Skeleton` / `SK_Female_Skeleton`. Root motion stays off. It adds sync markers on a "Markers" track (`Branch_<name>` for boundaries), `Phase_<name>` and `Contact_<effector>` curves, and the notifies (from the sidecar the manifest names, or the manifest itself) on `ME_<track>` tracks. Each sequence is sampled at the clip's `fps` (`custom_sample_rate`, for whole rates), and its frame count and play length ((frames − 1) / fps) are checked. It is a dry run by default; `WRESTLING_SAVE=1` keeps the assets. Further variables are `WRESTLING_DIR`, `WRESTLING_DEST` (with `{sex}`), `WRESTLING_FILTER` and `WRESTLING_LIMIT`. |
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
- a second import does not duplicate the `ME_` tracks.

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

`check` exits with code 2 when a clip has hard problems or fails to build. `export` works as follows:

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
node tools/branch.mjs index                           rewrite INDEX.md, manifest.json and clips.csv
```

`export` builds every entry of `tools/branch_tree.mjs` from its source in `moves/`, as authored or mirrored, rescales
the key times to 60 fps (the duration stays), adds the Anim Notifies and writes the folder of the entry. `bake` does
the same for a project saved from the editor. `game` imports the game's own FBX clips. See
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
`16-cliplist` (`cliplist.js`: the remove buttons of the clip list, and the list kept across a reload), `20-tracks`, `30-history`, `40-drivers`, `50-notifies` (which
covers `notifies.js` and `fbx-roundtrip.js`) and `60-timing`. Each module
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
| `checks_notifies` | Notifies, sidecar, Unreal scripts (against a mock `unreal` module), FBX round trip | 9893 | `PYTHON` (default `python3`) | 127 |
| `checks_timing` | Clip timing: defaults, Keep duration and Keep frame numbers, Extend, cut and Retime, collisions, undo, errors, export at 25, 30 and 7 fps (FBX key times, metadata, sidecar), Bake & Export, Unreal sample rate (mock), the panel with real mouse and keyboard at 1680×1000 and 1440×900 | 9705 | `MOTION_ONLY=<regexp>`, `PYTHON` (default `python3`) | 89 |
| `checks_cliplist` | Clip list: a remove button on every entry, saved clips, imported files, hidden presets kept after a reload, **Show hidden presets**, Quick Load afterwards; Import of two FBX files kept after a reload, a removal kept, a connected folder listed again after a reload, Reconnect and Forget (with the origin private file system in place of the folder picker) | 9465 | | 21 |

`MOTION_BROWSER`, `MOTION_PORT` and `MOTION_WORK` apply to every suite.

## Known limitations and open issues

**Editing**

- Moving keys onto occupied frames replaces the keys there. When a clip of another frame rate is loaded, inserted or
  pasted, key times are rounded to whole frames without the collision rule of [Clip timing](#clip-timing), and
  merged keys are not counted.
- The timeline bar is wider than a 1680 px window. The controls at its right end are reached by scrolling the bar
  sideways; it shows no scroll bar.
- The clip and pose libraries of two open tabs can overwrite each other's additions.
- Insert uses the stock insert of 1.0 for the base channels. It can still change the cubic segments next to the
  insert point (about 2.6° in a probe); tracks and driver groups keep their values there.
- FK channels have no gizmo and do not appear in the Curves tab. The inspector offers the FK **Offset** only for the
  root, the pelvis and bones without a parent; other bones get `fk.<bone>.pos` through tracks, drivers, the API or
  the residual fit.
- The Curves tab edits the base layer only; with an active track it warns instead of editing the track.
- Composited channels are sampled per integer frame and are linear in between, so a scrub between frames can differ
  slightly from a pure spline.
- Joint-limit diagnostics describe the IK pose before FK and the IK/FK blend.
- Esc does not cancel a gizmo drag or a marker drag.
- The top bar needs about 1270 px; below that its buttons are cut.

**Drivers**

- The aim of a head LookAt is approximate on frames where `fk.neck_01.rot` has an offset (the group status says
  so). LookAt is exact only for the head, the neck and the limb bones.
- An edit of a driven channel does not show while its group is on; the editor warns but does not redirect the edit.
- Scripts from a file, a clip, an imported FBX or another tab do not run until they are trusted; until then the
  viewport, the bake and the export lack their motion (with a warning). There is no fallback to the baked curves of
  an FBX.
- The script scope is not a sandbox, and a single long statement without a loop is not interrupted.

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
- the handle geometry leaks;
- the foot gizmo stores two axes.

## The branch library

`Branch/` holds one paired clip for every entry of `Animation_Branch.png`: both wrestlers on one timeline, 60 fps,
with Anim Notifies. `tools/branch_tree.mjs` is the tree as data and names the source of every entry;
`node tools/branch.mjs export` builds the folder from it. `Branch/INDEX.md` lists every entry with its clip, status,
length, end position and winner. `Branch/WALKTHROUGH.md` shows how to load, create and export a clip by hand.

| Folder | Contents |
| --- | --- |
| `Branch/<Series>/<Move>/` | One entry of the tree. Names follow the PNG; `/` becomes `-` and the apostrophe is dropped. Series that the PNG nests (the four Fireman's series, the four Head Chancery series) are folders inside their series, and outcomes that the PNG nests under a move are folders inside that move. |
| `…/<Move>/Male/`, `…/Female/` | `<clip>_A.fbx` (the wrestler who performs the technique), `<clip>_B.fbx` (the opponent), `<clip>.notifies.json` (the notifies sidecar) and `<clip>.motion.json` (the editable project). |
| `…/<Move>/sheet.png`, `entry.json` | Eight frames of the male clip, and the record of the entry: source file, side, start and end position, timing, notifies, validation counts per sex. |
| `Branch/Match Flow/` | The clips around the wrestling: Warmup, the walk to the starting line, Neutral, Out of Bounds, Clock Expires, Stalemate, Pinfall, Tech Fall, and the result. |
| `Branch/Not in the branch/` | Clips of the set that the PNG does not name: whole techniques, and the other side of a sided technique that the PNG lists without a side. |
| `Branch/Mirror images/` | The mirror image of every technique that has no side. |
| `Branch/Game originals/` | The clips that were in the game (`Techniques`, `Position idles`, `Locomotion`), imported from the Unreal export and baked at 60 fps; `original 30 fps/` in each sex folder holds the files as Unreal exported them. The nine locomotion clips have one wrestler. |

Numbers of 2026-11-29: the PNG has 341 entries in 40 series. 126 of them are served by clips of the first set and
215 by 90 source files written for the branch (`moves/br_*`). With the clips outside the PNG and the mirror images the
library has 620 entries and 75 game originals, for male and female: 2,480 FBX files of the set and 264 of the game
originals, about 890 MB.

### Conventions

- **A is the left character and performs the named technique.** B is the opponent. When the wrestler who is held or
  underneath performs it (escapes, counters), he is still A and the clip starts on the position with the roles
  exchanged; `entry.json` then says so under `from`, for example `NEARFALL (A bottom)`.
- **Success is A's, Fail is B's.** The `Outcome` notify names the winner. Where Fail and Success of a move lead to the
  same place, for example both to Top / Down, the label alone says who wins, and the winner ends on top. Such a Fail
  clip shows the opponent taking advantage of sloppy execution by A; the game delivers it as the result of ill-timed
  earlier choices by A. `INDEX.md` would mark a clip that breaks the rule with **not on top**; there is none.
- **The Pin Series is a precursor, Near-Pin scores.** A clip that leads to the Pin Series shows no back exposure. A
  clip that leads to Near-Pin shows the exposure.
- **60 fps, durations unchanged.** The sources are written with 30 key frames per second; the export doubles every
  frame number and bakes every frame. Clips written for the branch are 2 to 3 s long. Clips of the first set and the
  game originals keep their length.
- **A Scrap is a scramble.** Scrap Success ends with A in the better place, Scrap Fail with B there. A scrap shares the
  first frames of its technique.
- **Left and right.** A sided technique is written right-handed; the left clip is its mirror image.

### Anim Notifies of every clip

| Notify track | Name | Where | For |
| --- | --- | --- | --- |
| `Phases` | `Phase_Setup`, then `Phase_FollowThrough`, `Phase_Defense` or `Phase_Scrap` (states) | Frame 0 to the boundary; the boundary to the end | Which part of the clip is playing |
| `Windows` | `BranchWindow_A` (state, on A's sequence only) | Frame 0 to the boundary | The frames in which A's player or NPC can decide the branch |
| `Windows` | `BranchWindow_B` (state, on B's sequence only) | 40 % of the setup to the boundary | The same for B. The game compares the two responses |
| `Flow` | `Branch` | The boundary frame | The last frame that the Success and the Fail clip share |
| `Flow` | `Outcome_Success`, `Outcome_Fail`, `Outcome_ScrapSuccess`, `Outcome_ScrapFail`, `Outcome_Scrap`, `Outcome_ScrapStalemate`, `Outcome_Done` | 6 frames before the last frame | The result. Payload: `series`, `entry`, `result`, `winner` (`A`, `B` or `none`), `winnerRole`, `next` (the parenthesis of the PNG), `endsOn`, `technique` |
| `Events` | One per mark of the source, for example `Grip`, `LevelChange`, `Lift`, `Impact`, `Mat`, `Exposure`, `Control`, `Break`, `Whistle` | The frame of the event | Sound, effects, scoring |

A clip without a branch (starting positions, match flow, hold clips) has the `Outcome` notify and its events only. A
source file can set its own windows with `window: { A: [from, to], B: [from, to] }`. In Unreal the tracks arrive as
`ME_Phases`, `ME_Windows`, `ME_Flow` and `ME_Events`; the payload stays in the sidecar and the manifest.

### How the entries of the PNG were taken

| Entry of the PNG | Clip |
| --- | --- |
| To_The_Starting_Line (whistle); … (Top / Down) | `StartNeutral`; the four `StartTopDown_*` clips |
| Cross-Throat; Breakdown; Hip Heist; Switch; Sit Out; Standup, Escape (under Reversal Fail) | `CrossThroatPinfall`; `ArmChopBreakdown`; `LowLegOutHighLegBack`; `Reversal`; `SitOutTurn`; `StandupEscape` |
| Far Cradle, Near Cradle; Left / Right Tilt; Gut; High / Mid / Low Gut; Leg Lace Hold | `FarsideCradle`, `NearsideCradle`; `Tilt`; `GutWrench`; `HighGut`, `MidGut`, `LowGutWrench`; `AnkleLace` |
| Left / Right Headlock; Left / Right HipToss; Hip Toss Left / Right; Arm Throw | `HeadAndArm`; `Hiplock`; `HipToss`; `ArmSpin` |
| Single-leg, Double-leg (Mat Return Series) | `SingleLegShot`, `DoubleLegShot`, new; the Fail is the sprawl with the downblock |
| Fireman's Carry Success / Fail | `FiremansCarryEntry`, new: it stops in the loaded carry (`FIREMANS`) or the stuffed carry (`FIREMANS_SCRAP`), where the four Fireman's series start. The full throw of the first set is under `Not in the branch` |
| Left / Right Lift Success; the Left / Right Lift Series | `LiftHold`, new: the reverse lift locked and lifted. The series hold the Reverse Lift of each side (`ReverseLift`) |
| Pummeling Series, Wrist Tie Series; Pummel (Greco) | One hold clip each, `PummelHold` and `WristTieHold`, new, followed by the tie-ups of the first set |
| "Arm Bar Series"; "Left / Right Legs Series"; "Escape Legs Series" | The Near Arm Bar Series; the Left / Right Legs In Series; the escape rows of the Legs Series |
| High / Mid / Low Gut Fail (Top / Down) | `HighGutFail`, `MidGutFail`, `LowGutFail`, new: the wrench is sloppy, the lock slips and the opponent ends on top. The defenses of the first set, in which the attacker stays on top, are under `Not in the branch` |
| Legs-In Turn Left; Legs-In Turn Right (all three legs series) | Two different pairs, not mirror images. Turn Left: Success ends in the near fall, Fail in the ride (`LegsTurn`, `SideLegsTurnSame`, `SideLegsTurnAway`). Turn Right: Success ends in the ride with the rider in control and no exposure, Fail with the opponent riding (`LegsTurnPin`, `SideLegsTurnSamePin`, `SideLegsTurnAwayPin`) |
| The escape rows of the Near-Pin series | Scrap Fail and Scrap Success are the clips of the Peterson, Tilt and Hip Over series. Fail and Success are `NearPinEscapePeterson`, `NearPinEscapeTilt` and `NearPinEscapeHipOver`: both lead to Top / Down there, so in the Success the escaper reverses and ends on top, and in the Fail he is off the back but underneath |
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

Not checked, or known to be wrong:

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
| `trips` | Backstep, LegSweep, Hipover, BackHeelTrip, SuckBack, StraightLift |
| `parterre` | LowGutWrench, MidGut, HighGut, GutWrench, AnkleLace, ReverseLift; one-second: CoverHipsParTerre, ToGutHold, ToLegLace |
| `tilts` | NavyTilt, Tilt, CheapTilt, CrossfaceTilt, ReverseTilt; one-second: CoverHipsFolk |
| `pins` | ArmChopBreakdown, Turk, CrossThroatPinfall, ArmBar, DoubleArmBar, DoubleButcher |
| `cradles` | NearsideCradle, FarsideCradle, StandingCradle, Spladle, StandingPeterson |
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
| CRADLE_HOLD, CRADLE_HOLD_FAR, SPLADLE_HOLD | `moves/cradles/poses.mjs` | cradles and spladle |
| NEUTRAL_START, TOP_RIGHT_SIDE | `moves/starts/poses.mjs` | starting positions |

There are two deviations from the game's own positions:

- In REAR, wrestler A stands 8 cm further to the side, so the head is beside B's back instead of inside it.
- The bottom wrestler of FRONTHEAD solves about 22 cm closer to A than the pose is written, because its hands are
  held on A's knees.

### Measurements reported for the full set

These results were reported for the measurement of 2026-11-26 with Unreal Engine 5.8.4, headless Edge and Node 25,
on the full set made with editor 1.1.

| Check | Reported result |
| --- | --- |
| Unreal export of the existing assets (`unreal_export_all.py`) | 2 skeletal meshes and 282 animation sequences written, 0 failed. |
| Source clips | 79 files: 68 techniques (two clips each), 6 one-second clips and 5 starting positions, 147 clips in total. |
| Export | 588 clips = 1,176 FBX (147 clips × male and female × authored and mirrored), 0 failed, 146 MB. |
| Editor validation of all 588 clips | 0 unreachable targets and 0 contacts that cannot be held. Body-intersection ranges: 1,294 male, 1,666 female (4.4 and 5.7 per clip, most of them overlaps that the positions contain). Joint-limit warnings: 66 male, 70 female. |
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
