# Motion Script (mscript) 1.1

<!-- Generated from the schema of editor/ext/mscript-core.js by `node tools/mscript.mjs docs`. Do not edit by hand. -->

## What it is

A Motion Script is a readable text form of a clip of the Motion Editor. `node tools/mscript.mjs decompile <clip>.motion.json`
writes it from a project, `node tools/mscript.mjs compile <script>` makes the project again, and the editor's **Script** panel
(key S) shows the clip as a script while you work and applies every edit of the script to the timeline. One file,
`editor/ext/mscript-core.js`, does both in the editor and in Node.

```js
clip('Example', { fps: 60, rig: 'Male' })
A.pose(TIE) + B.pose(TIE)
A.hand_r.snapTo(B.elbow_r)
A.hand_r.push(-12, -8, 8, { ease: 'inOut', ms: 800 }) + A.shoulder_r.push(-1, -1, 0.8, { ease: 'inOut', ms: 800 }) + A.pelvis.push(0, -0.08, 0.08, { ease: 'inOut', ms: 800 })
delay(500)
B.elbow_l.impulse(10, 9.5, -7.8, { settle: 300 })
B.foot_l.snapTo(Mat)
end()
```

## Time

A script runs from the top with a **time cursor** in ms (0 at the first frame).

- Moves on one line, joined by `+`, start together at the cursor. A line may continue on the next line when that line starts
  with `+`. `;` ends a statement like a line break.
- A line lasts as long as its longest timed call; the next line starts when it ends. Timed calls are a move with `ms`, `impulse`,
  `snapTo` and `release` without `blend`, `stepTo` and the movements (`dashTo`, `duck`, ...). A key written without `ms`
  (`to`, `rot`, `pose`, ...) falls on the cursor and takes no time, as do `mark` and `notify`.
- `delay(ms)` advances the cursor, `at(ms)` sets it, `atFrame(f)` sets it to an exact frame, `end()` makes the cursor the
  clip's last frame.
- A key falls on frame round(ms × fps / 1000) (half up): at 60 fps a frame is 16.67 ms, so `delay(133)` is 8 frames. Durations
  (`ms`, `settle`, `blend`, the standards) convert the same way, each on its own.
- The decompiler writes one block per key frame: `delay(<ms since the previous block>) // ---- <ms> · f<frame>`. Inserting a
  `delay` anywhere moves everything after it, with the end of the clip.

## Frames of reference

- **Vectors are (forward, left, up) in cm in each wrestler's own frame**: the frame of the wrestler's root (actor origin), with
  forward where the root faces. In the library A's root is at (-70, 0, 0) of the pair facing +forward (yaw 0), B's at (+70, 0, 0)
  facing A (yaw 180); both are static. So `B.hand_r.to(42, -16, 92)` is 42 cm in front of B. The editor stores these channels
  relative to the root as `[x = left, y = up, z = forward]`; the script only reorders the three numbers, so values are exact.
- `pelvis.to(...)` is the pelvis' **offset from the rig's rest pelvis** (up 0 is standing height; the stance of the library is
  about -19.6). `root.to(...)` is in the pair frame (A's forward, A's left, up).
- Rotations are (pitch, yaw, roll) in degrees as the editor keys them: pelvis and torso (lean, turn, side bend), head (nod, turn,
  tilt), wrist (flex, deviation, twist). Swivels, shrug, heel lift and foot yaw are degrees, the fingers percent.
- **Mirroring.** A mirror image (the Left clips) is left-right exchanged in each wrestler's own frame: its script is the
  right-handed one with `_l` and `_r` exchanged and the left values negated; the roots do not move.
- Grip offsets (`offset`) are in the gripping wrestler's frame from the target joint; mat points (`at`) are points in the
  wrestler's frame. Both convert exactly when the root yaw is a multiple of 90 degrees; otherwise the decompiler writes the
  editor's world axes (`wOff`, `pos`).

## Keys and eases

- `to`, `rot`, `swivel`, ... key the channel at the cursor; called without values they hold (key the value the channel has).
- `push`, `rotBy`, `swivelBy`, ... key a change from the channel's previous key (`--relative` and the **Relative** view of the
  panel write them). Decimals add exactly (0.1 + 0.2 is 0.3), so a relative script compiles to the same numbers.
- `ease` is the timing of the motion that **arrives** at the key; the editor stores it on the key before. `leave` is the
  timing stored on a key itself (needed only on the last key of a channel). Names: linear, in, out, inOut, snap, anticipate,
  hold; or a cubic Bézier `[x1, y1, x2, y2]`.
- `A.hold(torso.rot, hand_l.to, ...)` keys each named channel with the value it has; the decompiler gathers there the channels
  whose key repeats the key before, so the lines show what moves.
- `A.pose(NEARFALL)` keys the 20 pose channels of a named position for the character set of `clip({ rig })`
  (`{ part: 'B' }`: the other wrestler's part; `{ mirror: true }`: its mirror image). The decompiler writes it for a key that
  equals a position within 0.05 cm (and 0.05 degrees); channels that are not bit-identical follow on the same line, so the
  numbers stay exact. The positions come from `tools/poses_base.mjs` through `editor/ext/mscript-poses.js`
  (`node tools/mscript.mjs poses` rewrites it).

## Contacts

- `A.hand_r.snapTo(B.elbow_r)` grips a joint of the opponent; `B.foot_l.snapTo(Mat)` pins a foot, knee or hand to the mat.
  Hand-written, a snap blends in from the cursor over the standard 200 ms (`snapMs`) and the line lasts that long;
  `release()` ends the latest open contact of that effector at the cursor and blends out over 100 ms (`releaseMs`).
- The decompiler writes the **keyframe form** `snapTo(target, { blend: [in, out] })`: the contact is fully on at the cursor,
  blends in over `in` ms before it and out over `out` ms after its `release()`; such lines take no time.
- A new grip is captured by the editor (`auto`: the offset and orientation of the hand on its first frame). The solved
  offsets of the grips of a decompiled clip are kept in `extras.contacts` and reused while the grip is unchanged.

## Standard movements

`stepTo` and the wrestler movements (`dashTo`, `hopTo`, `duck`, `face`, `retreat`, `sidestep`/`shuffle`, `circle`, `stance`,
`penetrationStep`, `sprawl`, `standUp`, `lunge`) compile into ordinary keys and mat pins, starting from the pose the wrestler
has at the cursor:

- planted feet get mat pins (as foot lock makes them) so they do not slide; a foot that lifts loses its pin and gets a new one
  where it lands;
- `stepTo` of a foot first shifts the weight over the stance foot (the pelvis moves 60 % of the way across and rolls 3 degrees
  toward it, the heel of the stepping foot peels) and returns it after the plant, unless `{ shift: false }`;
- hands that do not hold a grip are carried with the body;
- durations and sizes are the standards (`defaults()`), each overridable per call.

**The decompiler writes these calls back.** It takes a candidate from the pattern of the clip (the mat pins named
`Step: ...`, the key frames of the pelvis and the pose that follows), compiles it in the state the script has at that point,
and keeps it only when every key the call writes and every pin it makes or ends is in the clip exactly. The finished script
is compiled once more and compared with the clip. Whatever fails is written as plain keys and pins
(`decompile --no-calls` and `decompile(p, { calls: false })` write everything so).

- A call is found by the keys it made. When a later statement keyed one of its channels again on a frame of the call, that
  key stays a statement after the call; a call most of whose keys were changed, or one written before a key of an earlier
  time (`at()` back), comes back as plain keys. A call that does nothing (`face(B)` by a wrestler who faces B) leaves
  nothing to find.
- The clip cannot tell `defaults({ stepMs: 320 })` from `{ ms: 320 }` on a call. `defaults()` is written where it makes
  the script shorter (a value that several calls share); otherwise each call names its own. A duration comes back as the
  roundest ms that gives the same frames (at 60 fps, 309 to 324 ms are 19 frames: 320 is written).
- `shuffle` comes back as `sidestep`. An option that changes nothing (`ease` of `stepTo`, `dashTo` and `stance`) is
  not written, and of several option sets that give the same steps (`speed` and `stepLen` of `dashTo`) the one nearest
  the standards is.
- The movements depend on the body measures (rest pelvis, limb lengths) that `compile(text, { rigs })` is given. The
  decompiler writes the measures it checked the calls with into `extras.rigs`, and `compile` takes them from there, so
  the script gives the same keys in the panel, on the command line and in a test.
- In a script with such calls, a grip or mat pin that ends on the frame it begins is written without `release()`: it
  stays open, as after a `snapTo` that is never released, so a following `duck()` or `stepTo()` finds the hand holding
  and the foot pinned.

## Tracks and driver groups

**Tracks.** `A.track('Lift the hips', { mode: 'additive', weight: 80 })` makes a track of A or sets its settings
(`project.tracks`, in the order of their first statements). After `A.track('name')` come the wrestler's parts with their
key moves, in the wrestler's own frame as for the base keys, and `weight()` for the weight curve:

```js
A.track('Lift the hips', { mode: 'additive', weight: 80 })
delay(167)
A.track('Lift the hips').pelvis.to(0, 0, 0) + A.track('Lift the hips').weight(0)
delay(333)
A.track('Lift the hips').pelvis.to(1.25, 0, 4.5, { ease: 'inOut' }) + A.track('Lift the hips').weight(100)
```

- The keys stand in the time blocks, so an inserted `delay` moves them with the rest of the clip. `push`, `rotBy`, ... are
  changes from the track's own previous key and are not clamped (an additive track holds offsets, not joint values).
- The option `weight` (0 to 100) is the track's weight, the move `weight()` its weight curve; `mode`, `targets`,
  `color`, `enabled`, `mute`, `solo`, `locked` and `note` are its other settings. Without `targets` the track targets
  the channels the script keys in it.
- `snapTo`, `stepTo`, `impulse`, `pose` and the movements belong to the wrestler, not to a track.

**Driver groups.** `A.driver('Spine twist')` names a driver group of A (`project.drivers.groups`, in the order of their
first statements); what follows the call writes into the group:

```js
A.driver('Spine twist').rotator('Twist', { bone: 'pelvis', pos: [0, 14, 0], range: [-60, 60] })
A.driver('Spine twist').assign('Twist', 'fk.spine_01.rot', 'y', { scale: 0.2 })
B.driver('LookAt').plane('Look target', { at: [70, 0, 160], range: [[-60, 60], [-45, 45]] })
B.driver('LookAt').lookAt('Look target', 'head')
A.driver('Lag').rotator('Turn', { bone: 'spine_03', range: [-90, 90] })
A.driver('Lag').script(`$head.yaw = clamp($prim.Turn.value, -80, 80);`)
delay(500)
A.driver('Lag').key('Turn', 60, { ease: 'inOut' })
```

- `rotator`, `slider` and `plane` make the primitives. A primitive sits at a point of the wrestler's frame (`at`) or on
  a bone (`bone`, with `pos` in the axes of that bone).
- `assign(primitive, channel, component, { scale, add })` is `channel = add + scale × value`. The component of a position
  is `forward`, `left` or `up`, of a rotation `pitch`, `yaw` or `roll`, of an FK channel `x`, `y` or `z`.
  `lookAt(primitive, bone)` aims a bone at the handle.
- `script(text)` holds the group's JavaScript; a string between backticks spans lines. A script that arrives this way is
  data: the editor runs it only when its text is trusted in the tab (Drivers tab, **Trust scripts in this project**).
- `key(primitive, value)` keys the primitive at the cursor (`key('Look target', 10, -5)` for the u and v of a plane),
  `keyBy` a change from its previous key.

A track, a group or a primitive is named by its name. Where two of one wrestler (two primitives of one group) have the same
name, the decompiler writes `{ id }` on the statement that makes each and names it by that id afterwards. A field that no
option covers is written in `raw`. A track or group whose data no statement can write (a key without a frame, the keys of
a primitive that does not exist) stays as data in `extras.tracks` or `extras.drivers`.

## The Script panel

**S** (or the **Script** button of the viewport bar) opens a panel docked at the right edge of the viewport column; the viewport
gives up its width (drag the left edge of the panel to resize it, 360 to 1100 px; width, view and open state are remembered in
this browser).

- It shows the clip decompiled, and writes it anew whenever the project changes elsewhere (keys, undo and redo, Quick Load,
  timing), keeping the scroll position and the caret line.
- Typing recompiles 300 ms after the last key (Ctrl+Enter at once). A script without errors is applied to the timeline as one
  undo step "Script" per burst of typing, and the text stays as typed; while the script has an error the project is left as it
  is. New or changed grips and pins are captured from the solved pose (as `api.resolveContacts()` does); the others keep their
  solved offsets.
- **Absolute** / **Relative** switches between `to()` and `push()` (`rot` and `rotBy`, ...).
- The block at the playhead is highlighted; a click on a line number moves the playhead to that line's time.
- Completion lists open while typing (after `A.` the parts and the movements, after `A.hand_r.` the moves, inside `{` the
  options, in `pose(` the positions, in `snapTo(` the grip targets, in `hold(` the moves), filtered as you type: Up and Down
  move, Tab or Enter accepts, Esc closes, Ctrl+Space opens. Parameter hints show the call with the current parameter in bold,
  its unit, default and description; Esc hides them. Hovering a name shows its description and an example.
- Marks on the lines: errors (red), warnings (amber), kinematic findings (orange) and the editor's validation (violet), as a dot
  in the gutter and a wavy underline with the message on hover; the list under the code goes to the line on a click. The
  status line counts them.
- `window.__editor.api.script`: `open(on)`, `close()`, `isOpen()`, `text()`, `setText(text, { apply })`, `render()`,
  `view(mode)`, `markers()`, `validate()`, `state()`.

## Command line

```
node tools/mscript.mjs decompile <clip>.motion.json [--relative] [--out <file>.ms] [--no-poses] [--no-calls]
node tools/mscript.mjs compile <script>.ms [--out <file>.motion.json] [--base <project>] [--check [--sex Male|Female]]
node tools/mscript.mjs roundtrip <clip>.motion.json [...] [--relative] [--no-calls]
node tools/mscript.mjs poses        rewrite editor/ext/mscript-poses.js from tools/poses_base.mjs
node tools/mscript.mjs docs         rewrite this file from the schema
```

`compile` prints errors, warnings and kinematic findings as `<file>:<line>:<col>: <kind>: <message>`; `--check` loads the
project into a headless editor, captures new grips and pins, validates and prints each problem on its line. New grips of a
script compiled in Node keep `off: [0, 0, 0]` and `auto: true` until the editor captures them (the Script panel and `--check`
do; so does `api.resolveContacts()`). Examples: `tools/mscript_examples/`. Tests: `tools/tests/mscript_roundtrip.mjs` (the
library) and `tools/tests/checks_mscript.mjs` (the panel).

## Checks

- Errors (syntax, unknown names with a suggestion, wrong values) stop the compile; the panel then leaves the project as it is.
- Kinematic warnings: speed and acceleration of the hand, foot, pelvis and root targets above the human limits below, a call
  shorter than its shortest duration, a reach beyond the limb (movements), a limb that lifts while it is the only support,
  and `push`, `impulse` and the `*By` moves clamped to the joint limits.
- After each compile the Script panel runs the editor's validation (unreachable targets, contacts that cannot be held, joint
  limits, body intersections, parts below the mat) and shows each problem on the line that keyed the part at that frame.
  `node tools/mscript.mjs compile <script> --check` prints the same list from a headless editor.

## The round trip

`compile(decompile(p))` equals `p` after canonicalisation (the order of object keys; numbers as JSON writes them): every key with
its value and ease, the channel properties, the base values, every contact, marker, notify, track and driver group, fps,
length and name. What the statements do not show goes into the closing `extras({...})`: wrestler settings (when they differ
from the library's), base values that differ from the inferred ones (the first key of each channel, the standard root
placement), the ids (by name), the solved grip offsets, the body measures of the movements (`rigs`), the order of lists
that is not the order of the statements, and on its last line the fields of the project that the editor does not know
(`top`). Fields of a contact, marker, notify, track, group or primitive that the options do not cover are written on its
statement (`raw`, `drop`).

**Ids.** No id depends on the position of a statement, so deleting, inserting or moving a statement changes no other id.

- A marker, notify, track, driver group or primitive takes the id written on its own statement (`{ id: '...' }`), else
  the id that `extras.ids` keeps under its name, else an id made from the clip's name and its own name. The decompiler
  writes `{ id }` only where two items have one name.
- A contact takes the id and the solved offsets of the entry of `extras.contacts` with its signature (who holds what,
  where). Two contacts with one signature (the same grip taken twice) each name their id. A pin that `stepTo` or a
  movement made takes the entry that was captured at the same place (`at`), so a step that the script moves is captured
  anew by the editor.
- A statement with a new name gets a new id, and so does a renamed one. Of two statements with one name and no `id`, the
  first in the script keeps the stored id: write a new one after the old one, or give it its own `id`.
- A script written by mscript 1.0 (the ids of markers and notifies listed by position, tracks and drivers as data in
  `extras`) compiles to the same project as it did.

Limits:

- `pose(NAME)` depends on `tools/poses_base.mjs` (through the generated table) when the script is compiled: a script that
  names a position follows a later change of that position. The movements depend on the standards of the language in the
  same way;
- comments and the layout of a script are not kept in the project: the panel writes the script anew after a change made
  elsewhere (timeline, undo).

## Global functions

| Call | What it does | Example |
| --- | --- | --- |
| `clip(name, { fps, rig, take, start })` | The clip's name, frame rate, character set and take. Write it first. | `clip('T_ArmDrag_R_S', { fps: 60, rig: 'Male' })` |
| `defaults({ snapMs, releaseMs, stepMs, shiftMs, forceMs, impulseMs, … })` | Change the standard durations and sizes for the rest of the script. | `defaults({ snapMs: 200, releaseMs: 100, stepMs: 300 })` |
| `limits(kind)` | The limits of the kinematic checks for this clip: 'general' (ordinary wrestling) or 'throw' (a wrestler is thrown, lifted, taken down or drops to the mat). Without it the kind follows from the motion (see Kinematic limits). | `limits('throw')` |
| `delay(ms)` | Advance the time cursor. Each key falls on the frame nearest to the cursor (frame = round(ms × fps / 1000)). | `delay(500)` |
| `wait(ms)` | The same as delay. | `wait(250)` |
| `at(ms)` | Set the time cursor. | `at(1200)` |
| `atFrame(frame)` | Set the time cursor to an exact frame (used for fractional frames). | `atFrame(48)` |
| `end()` | The clip ends at the cursor (its last frame). | `end()` |
| `mark(name, { kind, id, raw, drop })` | A frame marker at the cursor (an event by default; kind 'branch' is a branch boundary). | `mark('Bridge')` |
| `notify(name, { track, ms, frames, char, payload, color, … })` | An Anim Notify at the cursor; with ms (or frames) a notify state of that length. | `notify('Grip', { track: 'Events', payload: { label: 'Grip' } })` |
| `extras(data)` | Data of the clip that the statements do not show (ids, solved grip offsets, wrestler settings, the body measures of the movements, fields the editor does not know). The decompiler writes it last; keep it to keep the clip exact. | `extras({ ... })` |

Also accepted: `Delay` (delay), `Wait` (wait), `Mark` (mark), `End` (end).

## Wrestlers and constants

| Name | Meaning |
| --- | --- |
| `A` | Wrestler A: performs the technique (left in the profile view). Its root is at forward -70 facing +forward. |
| `B` | Wrestler B: the opponent. Its root is at forward +70, facing A (yaw 180). |
| `Mat` | The mat: snapTo(Mat) pins a foot, knee or hand where it is (or at { at: [f, l, u] }). |
| `NEUTRAL` | Position NEUTRAL: Facing stances, 140 cm apart. |
| `TIE` | Position TIE: Collar ties: right hand on the neck, left on the forearm. |
| `SINGLE` | Position SINGLE: A on a knee with B's left leg, B leaning on A's back. |
| `FRONTHEAD` | Position FRONTHEAD: A has the front headlock over B, who is on hands and knees. |
| `TOP` | Position TOP: Referee's position: B on hands and knees, A on B's left side. |
| `BROKEN` | Position BROKEN: B flat on the stomach, A riding on top. |
| `NEARFALL` | Position NEARFALL: B on the back, A chest to chest across B. |
| `REAR` | Position REAR: Standing, A behind B with a body lock. |

`Player_A` and `Player_B` are accepted for `A` and `B`.

## Effectors and their channels

| Effector | Also | What it is | Moves (editor channel) |
| --- | --- | --- | --- |
| `root` |  | The actor root: where the wrestler stands and faces. Positions in the pair frame (A's forward, A's left, up); the root is static in the library. | `to` (root.pos), `push` (root.pos), `yaw` (root.yaw), `yawBy` (root.yaw) |
| `pelvis` |  | The pelvis: its offset from the rig's rest pelvis (0 = standing height) and its rotation. | `to` (pelvis.pos), `push` (pelvis.pos), `impulse` (pelvis.pos), `rot` (pelvis.rot), `rotBy` (pelvis.rot) |
| `torso` | `chest`, `spine` | The spine: lean, turn and side bend relative to the pelvis. | `rot` (torso.rot), `rotBy` (torso.rot) |
| `head` |  | The head: nod (negative looks up), turn and tilt relative to the chest. | `rot` (head.rot), `rotBy` (head.rot) |
| `hand_l` | `left_hand` | Left hand: the wrist target of the arm (IK), grips, and the fingers. | `to` (hand_l.pos), `push` (hand_l.pos), `impulse` (hand_l.pos), `snapTo` (contact), `release` (contact), `stepTo` (hand_l.pos), `open` (hand_l.open), `openBy` (hand_l.open), `shape` (hand_l.shape), `spread` (hand_l.spread), `spreadBy` (hand_l.spread), `thumb` (hand_l.thumb), `thumbBy` (hand_l.thumb), `curl0` (hand_l.curl0), `curl0By` (hand_l.curl0), `curl1` (hand_l.curl1), `curl1By` (hand_l.curl1), `curl2` (hand_l.curl2), `curl2By` (hand_l.curl2), `curl3` (hand_l.curl3), `curl3By` (hand_l.curl3), `curl4` (hand_l.curl4), `curl4By` (hand_l.curl4) |
| `wrist_l` | `left_wrist` | Left wrist: flex, deviation and twist (degrees). | `rot` (hand_l.wrist), `rotBy` (hand_l.wrist) |
| `elbow_l` | `left_elbow` | Left elbow: its swivel about the shoulder-wrist line. push and impulse move the forearm (the hand target); the elbow follows by IK. | `swivel` (hand_l.swivel), `swivelBy` (hand_l.swivel), `push` (hand_l.pos), `impulse` (hand_l.pos) |
| `shoulder_l` | `left_shoulder` | Left shoulder: the shoulder raise. push and impulse move the shoulder point: forward turns the torso (20 cm lever), left bends it (45 cm lever), up raises the shoulder (15 cm lever). | `shrug` (hand_l.shrug), `shrugBy` (hand_l.shrug), `push` (torso.rot, shrug), `impulse` (torso.rot, shrug) |
| `foot_l` | `left_foot`, `ankle_l` | Left foot: the ankle target of the leg (IK), the foot's yaw and heel lift, mat pins and steps. | `to` (foot_l.pos), `push` (foot_l.pos), `impulse` (foot_l.pos), `yaw` (foot_l.yaw), `yawBy` (foot_l.yaw), `roll` (foot_l.roll), `rollBy` (foot_l.roll), `snapTo` (contact), `release` (contact), `stepTo` (foot_l.pos) |
| `knee_l` | `left_knee` | Left knee: its swivel, and knee pins on the mat. push, impulse and stepTo move the shin (the foot target); the knee follows by IK. | `swivel` (foot_l.swivel), `swivelBy` (foot_l.swivel), `push` (foot_l.pos), `impulse` (foot_l.pos), `snapTo` (contact), `release` (contact), `stepTo` (foot_l.pos) |
| `hand_r` | `right_hand` | Right hand: the wrist target of the arm (IK), grips, and the fingers. | `to` (hand_r.pos), `push` (hand_r.pos), `impulse` (hand_r.pos), `snapTo` (contact), `release` (contact), `stepTo` (hand_r.pos), `open` (hand_r.open), `openBy` (hand_r.open), `shape` (hand_r.shape), `spread` (hand_r.spread), `spreadBy` (hand_r.spread), `thumb` (hand_r.thumb), `thumbBy` (hand_r.thumb), `curl0` (hand_r.curl0), `curl0By` (hand_r.curl0), `curl1` (hand_r.curl1), `curl1By` (hand_r.curl1), `curl2` (hand_r.curl2), `curl2By` (hand_r.curl2), `curl3` (hand_r.curl3), `curl3By` (hand_r.curl3), `curl4` (hand_r.curl4), `curl4By` (hand_r.curl4) |
| `wrist_r` | `right_wrist` | Right wrist: flex, deviation and twist (degrees). | `rot` (hand_r.wrist), `rotBy` (hand_r.wrist) |
| `elbow_r` | `right_elbow` | Right elbow: its swivel about the shoulder-wrist line. push and impulse move the forearm (the hand target); the elbow follows by IK. | `swivel` (hand_r.swivel), `swivelBy` (hand_r.swivel), `push` (hand_r.pos), `impulse` (hand_r.pos) |
| `shoulder_r` | `right_shoulder` | Right shoulder: the shoulder raise. push and impulse move the shoulder point: forward turns the torso (20 cm lever), left bends it (45 cm lever), up raises the shoulder (15 cm lever). | `shrug` (hand_r.shrug), `shrugBy` (hand_r.shrug), `push` (torso.rot, shrug), `impulse` (torso.rot, shrug) |
| `foot_r` | `right_foot`, `ankle_r` | Right foot: the ankle target of the leg (IK), the foot's yaw and heel lift, mat pins and steps. | `to` (foot_r.pos), `push` (foot_r.pos), `impulse` (foot_r.pos), `yaw` (foot_r.yaw), `yawBy` (foot_r.yaw), `roll` (foot_r.roll), `rollBy` (foot_r.roll), `snapTo` (contact), `release` (contact), `stepTo` (foot_r.pos) |
| `knee_r` | `right_knee` | Right knee: its swivel, and knee pins on the mat. push, impulse and stepTo move the shin (the foot target); the knee follows by IK. | `swivel` (foot_r.swivel), `swivelBy` (foot_r.swivel), `push` (foot_r.pos), `impulse` (foot_r.pos), `snapTo` (contact), `release` (contact), `stepTo` (foot_r.pos) |
| `follow` |  | Body Follow: the trunk follows the limbs. | `body` (follow.body), `bodyBy` (follow.body), `torsoFollow` (follow.torso), `torsoFollowBy` (follow.torso), `reach` (follow.reach), `reachBy` (follow.reach), `smooth` (follow.smooth), `smoothBy` (follow.smooth), `lag` (follow.lag), `lagBy` (follow.lag) |
| `fk.<bone>` | | FK offset of any bone of the rig. | `rot`, `rotBy` (fk.<bone>.rot), `pos`, `posBy` (fk.<bone>.pos) |
| `ikfk.<limb>` | | IK/FK blend of `arm_l`, `arm_r`, `leg_l`, `leg_r`. | `blend`, `blendBy` (ikfk.<limb>) |
| `ch('<id>')` | | Any channel by its id. | `set`, `setBy` |

## Moves of an effector

| Move | Parameters | Options | What it does | Example |
| --- | --- | --- | --- | --- |
| `to` | forward (cm), left (cm), up (cm) | `ease`, `leave`, `ms`, `raw` | Key the effector's position (cm, the wrestler's own frame). Without values: hold (key the value the channel has). Shortest: 33 ms. | `A.hand_r.to(42, -16, 92)` |
| `push` | forward (cm), left (cm), up (cm) | `ease`, `leave`, `ms`, `raw` | Key a displacement from the channel's previous key (cm, the wrestler's own frame). With ms: an eased push that starts at the cursor. Shortest: 33 ms. | `A.hand_r.push(-12, -8, 8, { ease: 'inOut', ms: 800 })` |
| `impulse` | forward (cm), left (cm), up (cm) | `settle`, `rise`, `damping`, `ease` | A damped spring: the effector is displaced by the vector, overshoots back and settles at rest. Clamped to the joint limits. Shortest: 120 ms. | `B.elbow_l.impulse(10, 9.5, -7.8, { settle: 300 })` |
| `rot` | pitch (°), yaw (°), roll (°) | `ease`, `leave`, `ms`, `raw` | Key the rotation (degrees: pitch, yaw, roll). | `A.torso.rot(25, 0, 0)` |
| `rotBy` | pitch (°), yaw (°), roll (°) | `ease`, `leave`, `ms`, `raw` | Key a rotation change from the previous key (degrees). Clamped to the joint limits. | `A.head.rotBy(-10, 0, 0)` |
| `snapTo` | target | `ms`, `name`, `offset`, `ref`, `at`, `blend`, `orient`, `enabled`, `auto`, `endFrame`, `wOff`, `pos`, `id`, `raw`, `drop` | Grip a joint of the opponent, or pin the limb to the mat. Blends in from the cursor over ms (standard 200 ms); the line lasts that long. With blend: [in, out] it is a keyframe (fully on at the cursor). Standard: snapMs = 200 ms. Shortest: 50 ms. | `A.hand_r.snapTo(B.elbow_r)` |
| `release` | target, optional | `ms` | End the latest open grip or mat pin of the effector at the cursor; it blends out over ms (standard 100 ms) and the line lasts that long. Standard: releaseMs = 100 ms. Shortest: 33 ms. | `A.hand_r.release()` |
| `stepTo` | forward (cm), left (cm) | `ms`, `lift`, `shift`, `shiftMs`, `ease` | Lift, travel and plant in the standard 300 ms, ending in a mat pin so the planted limb does not slide. A foot first shifts the weight over the stance foot and returns it after the plant. Standard: stepMs = 300 ms. Shortest: 150 ms. | `A.foot_l.stepTo(30, 18)` |
| `swivel` | value (°) | `ease`, `leave`, `ms`, `raw` | Key the swivel of the elbow or knee about the line from shoulder to wrist (hip to ankle). Without a value: hold. | `A.elbow_r.swivel(30)` |
| `swivelBy` | delta (°) | `ease`, `leave`, `ms`, `raw` | Key a change of the swivel of the elbow or knee about the line from shoulder to wrist (hip to ankle) from the previous key, clamped to the joint limits where the channel has them. | `A.elbow_r.swivelBy(-15)` |
| `shrug` | value (°) | `ease`, `leave`, `ms`, `raw` | Key the shoulder raise. Without a value: hold. | `A.shoulder_r.shrug(8)` |
| `shrugBy` | delta (°) | `ease`, `leave`, `ms`, `raw` | Key a change of the shoulder raise from the previous key, clamped to the joint limits where the channel has them. | `A.shoulder_r.shrugBy(5)` |
| `yaw` | value (°) | `ease`, `leave`, `ms`, `raw` | Key the yaw (turn) of the foot or of the root. Without a value: hold. | `A.foot_l.yaw(12)` |
| `yawBy` | delta (°) | `ease`, `leave`, `ms`, `raw` | Key a change of the yaw (turn) of the foot or of the root from the previous key, clamped to the joint limits where the channel has them. | `A.foot_l.yawBy(-20)` |
| `roll` | value (°) | `ease`, `leave`, `ms`, `raw` | Key the heel lift of the foot. Without a value: hold. | `A.foot_r.roll(60)` |
| `rollBy` | delta (°) | `ease`, `leave`, `ms`, `raw` | Key a change of the heel lift of the foot from the previous key, clamped to the joint limits where the channel has them. | `A.foot_r.rollBy(20)` |
| `open` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the openness of the hand. Without a value: hold. | `A.hand_r.open(70)` |
| `openBy` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the openness of the hand from the previous key, clamped to the joint limits where the channel has them. | `A.hand_r.openBy(-30)` |
| `spread` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the spread of the fingers. Without a value: hold. | `A.hand_r.spread(20)` |
| `spreadBy` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the spread of the fingers from the previous key, clamped to the joint limits where the channel has them. | `A.hand_r.spreadBy(10)` |
| `thumb` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the thumb opposition. Without a value: hold. | `A.hand_r.thumb(30)` |
| `thumbBy` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the thumb opposition from the previous key, clamped to the joint limits where the channel has them. | `A.hand_r.thumbBy(10)` |
| `curl0` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the thumb curl. Without a value: hold. | `A.hand_r.curl0(20)` |
| `curl0By` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the thumb curl from the previous key, clamped to the joint limits where the channel has them. | `A.hand_r.curl0By(10)` |
| `curl1` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the index curl. Without a value: hold. | `A.hand_r.curl1(20)` |
| `curl1By` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the index curl from the previous key, clamped to the joint limits where the channel has them. | `A.hand_r.curl1By(10)` |
| `curl2` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the middle finger curl. Without a value: hold. | `A.hand_r.curl2(20)` |
| `curl2By` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the middle finger curl from the previous key, clamped to the joint limits where the channel has them. | `A.hand_r.curl2By(10)` |
| `curl3` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the ring finger curl. Without a value: hold. | `A.hand_r.curl3(20)` |
| `curl3By` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the ring finger curl from the previous key, clamped to the joint limits where the channel has them. | `A.hand_r.curl3By(10)` |
| `curl4` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the little finger curl. Without a value: hold. | `A.hand_r.curl4(20)` |
| `curl4By` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the little finger curl from the previous key, clamped to the joint limits where the channel has them. | `A.hand_r.curl4By(10)` |
| `body` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the Body Follow amount. Without a value: hold. | `A.follow.body(40)` |
| `bodyBy` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the Body Follow amount from the previous key, clamped to the joint limits where the channel has them. | `A.follow.bodyBy(10)` |
| `torsoFollow` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the Torso Follow amount. Without a value: hold. | `A.follow.torsoFollow(40)` |
| `torsoFollowBy` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the Torso Follow amount from the previous key, clamped to the joint limits where the channel has them. | `A.follow.torsoFollowBy(10)` |
| `reach` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the reach threshold of Body Follow. Without a value: hold. | `A.follow.reach(85)` |
| `reachBy` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the reach threshold of Body Follow from the previous key, clamped to the joint limits where the channel has them. | `A.follow.reachBy(5)` |
| `smooth` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the path smoothness of Body Follow. Without a value: hold. | `A.follow.smooth(20)` |
| `smoothBy` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the path smoothness of Body Follow from the previous key, clamped to the joint limits where the channel has them. | `A.follow.smoothBy(5)` |
| `lag` | value (s) | `ease`, `leave`, `ms`, `raw` | Key the follow lag. Without a value: hold. | `A.follow.lag(0.1)` |
| `lagBy` | delta (s) | `ease`, `leave`, `ms`, `raw` | Key a change of the follow lag from the previous key, clamped to the joint limits where the channel has them. | `A.follow.lagBy(0.05)` |
| `blend` | value | `ease`, `leave`, `ms`, `raw` | Key the IK/FK blend of the limb (0 IK, 1 FK). Without a value: hold. | `A.ikfk.arm_r.blend(1)` |
| `blendBy` | delta | `ease`, `leave`, `ms`, `raw` | Key a change of the IK/FK blend of the limb (0 IK, 1 FK) from the previous key, clamped to the joint limits where the channel has them. | `A.ikfk.arm_r.blendBy(0.5)` |
| `set` | value | `ease`, `leave`, `ms`, `raw` | Key the value of the channel. Without a value: hold. | `A.ch('hand_r.open').set(70)` |
| `setBy` | delta | `ease`, `leave`, `ms`, `raw` | Key a change of the value of the channel from the previous key, clamped to the joint limits where the channel has them. | `A.ch('hand_r.open').setBy(5)` |
| `shape` | value | `ease`, `leave`, `ms`, `raw` | Key the grip shape of the hand (an enum: the value holds until the next key). | `A.hand_r.shape(1)` |
| `pos` | x (cm), y (cm), z (cm) | `ease`, `leave`, `ms`, `raw` | Key an FK translation offset (cm, in the axes of the parent bone). | `A.fk.spine_02.pos(0, 1, 0)` |
| `posBy` | x (cm), y (cm), z (cm) | `ease`, `leave`, `ms`, `raw` | Key a change of the FK translation offset from the previous key. | `A.fk.spine_02.posBy(0, 1, 0)` |

## Moves of a wrestler: positions and the movement library

| Move | Parameters | Options | What it does | Example |
| --- | --- | --- | --- | --- |
| `pose` | position | `part`, `mirror`, `ease`, `leave` | Key the whole pose of a named position (20 channels, the character set of clip({ rig })). Moves on the same line after it override single channels. | `A.pose(NEUTRAL) + B.pose(NEUTRAL)` |
| `hold` | moves | `ease`, `leave` | Key each named channel with the value it has (a hold). The decompiler gathers the channels whose key repeats the key before. | `A.hold(torso.rot, head.rot, foot_l.to)` |
| `channel` | id, props |  | Set properties of a channel (the path type: interp 'linear'). | `A.channel('pelvis.pos', { interp: 'linear' })` |
| `dashTo` | forward (cm), left (cm) | `speed`, `stepLen`, `lean`, `ease` | A short burst of steps (about 3 m/s, 60 cm steps) leaning forward; the feet keep the stance and are pinned when planted. Standard: dashSpeed = 280 cm/s, dashStep = 60 cm. Shortest: 80 ms. | `A.dashTo(60, 0)` |
| `hopTo` | forward (cm), left (cm) | `ms`, `clearance` | Both feet leave and land together; the hips dip on the take-off and the knees absorb the landing. Standard: hopMs = 350 ms, hopClear = 10 cm. Shortest: 200 ms. | `A.hopTo(20, 0)` |
| `duck` | depth (cm), optional | `ms`, `ease` | A level change: the hips drop with the back straight and the head up; planted feet stay pinned. Standard: duckDepth = 20 cm, duckMs = 250 ms. Shortest: 120 ms. | `A.duck(20)` |
| `face` | target | `ms` | Pivot on the feet to face the opponent or a yaw (faceMs per 90 degrees); a turn of more than 45 degrees steps around. Standard: faceMs = 300 ms. Shortest: 100 ms. | `A.face(B)` |
| `retreat` | distance (cm), optional | `stepMs`, `stepLen`, `steps` | Back steps keeping the stance, the rear foot first. Standard: retreatStep = 30 cm, retreatMs = 300 ms. Shortest: 150 ms. | `A.retreat(60)` |
| `sidestep` | distance (cm), optional, side, optional | `stepMs`, `stepLen`, `steps` | A shuffle to the side: the lead foot, then the trail foot, keeping the stance. Standard: sidestepStep = 30 cm, sidestepMs = 250 ms. Shortest: 120 ms. | `A.sidestep(40, 'left')` |
| `shuffle` | distance (cm), optional, side, optional | `stepMs`, `stepLen`, `steps` | The same as sidestep. Standard: sidestepStep = 30 cm, sidestepMs = 250 ms. Shortest: 120 ms. | `A.shuffle(30, 'right')` |
| `circle` | degrees (°) | `stepMs` | Circle around the opponent keeping the distance and facing him, in pairs of steps (lead foot first). Standard: circleStep = 15 °, circleMs = 500 ms. Shortest: 200 ms. | `A.circle(30)` |
| `stance` | level | `ms`, `ease` | Take a stance: pelvis height 84, 72 or 60 cm (at 178 cm) with the matching hip and spine angles. Standard: stanceMs = 300 ms. Shortest: 150 ms. | `A.stance('low')` |
| `penetrationStep` | none | `ms`, `lead`, `distance`, `depth` | The shot step: the lead foot steps deep, the hips drop and drive forward with the back straight and the head up; the trail foot comes up on the toes. Standard: penDistance = 50 cm, penDepth = 26 cm, penMs = 350 ms. Shortest: 200 ms. | `A.penetrationStep()` |
| `sprawl` | none | `ms`, `back` | Hips to the mat and the legs kicked back, hands posted; the feet are pinned where they land. Standard: sprawlBack = 55 cm, sprawlMs = 350 ms. Shortest: 150 ms. | `B.sprawl()` |
| `standUp` | none | `ms`, `level` | Back up into a stance (mid by default): the feet step under the hips one after the other, then the hips rise. Standard: standUpMs = 700 ms. Shortest: 250 ms. | `A.standUp()` |
| `lunge` | forward (cm), left (cm) | `ms`, `sink`, `lead` | One big step with the lead foot; the hips follow 60 % of the way and drop. Standard: lungeMs = 300 ms, lungeDrop = 15 cm. Shortest: 150 ms. | `A.lunge(40, 0)` |
| `track` | name | `mode`, `weight`, `targets`, `color`, `enabled`, `mute`, `solo`, `locked`, `note`, `id`, `raw`, `drop` | A track of the wrestler: a layer over the base keys (project.tracks), made by its first statement. Alone it sets the track's settings; followed by a part and a move it keys the track at the cursor. | `A.track('Lift the hips', { mode: 'additive', weight: 80 })` |
| `driver` | name | `enabled`, `scriptEnabled`, `ranges`, `id`, `raw`, `drop` | A driver group of the wrestler (project.drivers.groups), made by its first statement: primitives dragged in the viewport, assignments from their values to channels, and a script. Alone it sets the group's settings; followed by rotator, slider, plane, assign, lookAt, script or key it writes into the group. | `A.driver('Spine twist', { enabled: false })` |

## Moves of a track

After `A.track('name')` come the parts of the wrestler with their key moves (`to`, `push`, `rot`, `rotBy`, `swivel`, ..., `fk.<bone>`, `ikfk.<limb>`, `ch('<id>')`), and:

| Move | Parameters | Options | What it does | Example |
| --- | --- | --- | --- | --- |
| `weight` | value (%) | `ease`, `leave`, `ms`, `raw` | Key the weight curve of the track (0 to 100; it multiplies the track's weight). Without a value: hold. | `A.track('Lift the hips').weight(0)` |
| `weightBy` | delta (%) | `ease`, `leave`, `ms`, `raw` | Key a change of the weight curve of the track from its previous key. | `A.track('Lift the hips').weightBy(50)` |
| `hold` | moves, ... | `ease`, `leave` | Key each named channel of the track with the value it has (a hold). | `A.track('Lift the hips').hold(pelvis.to, hand_r.to)` |
| `channel` | id, props |  | Set properties of a channel of the track (the path type: interp 'linear'). | `A.track('Lift the hips').channel('pelvis.pos', { interp: 'linear' })` |

## Statements of a driver group

After `A.driver('name')`:

| Statement | Parameters | Options | What it does | Example |
| --- | --- | --- | --- | --- |
| `rotator` | name | `bone`, `at`, `pos`, `rot`, `size`, `axis`, `range`, `value`, `id`, `raw`, `drop` | A primitive of the group: a ring with a handle, whose value is an angle about its axis in degrees. It sits in the world (at) or on a bone (bone, pos); key() keys its value. | `A.driver('Spine twist').rotator('Twist', { bone: 'pelvis', pos: [0, 14, 0], range: [-60, 60] })` |
| `slider` | name | `bone`, `at`, `pos`, `rot`, `size`, `axis`, `range`, `value`, `id`, `raw`, `drop` | A primitive of the group: a rail with a knob, whose value is a distance along its axis in cm. It sits in the world (at) or on a bone (bone, pos); key() keys its value. | `A.driver('Reach').slider('Lift', { at: [45, 0, 140], range: [0, 30] })` |
| `plane` | name | `bone`, `at`, `pos`, `rot`, `size`, `axis`, `range`, `value`, `id`, `raw`, `drop` | A primitive of the group: a square with a puck, whose value is two coordinates u and v in cm. It sits in the world (at) or on a bone (bone, pos); key() keys its value. | `A.driver('LookAt').plane('Look target', { at: [70, 0, 160], range: [[-60, 60], [-45, 45]] })` |
| `assign` | primitive, channel, component, optional | `scale`, `add`, `from`, `raw`, `drop` | Drive a channel from the value of a primitive: channel = add + scale × value. Several assignments on one primitive move bones together. | `A.driver('Spine twist').assign('Twist', 'fk.spine_01.rot', 'y', { scale: 0.2 })` |
| `lookAt` | primitive, bone | `weight`, `target`, `raw`, `drop` | Aim a bone at the handle of a primitive (yaw within 90 degrees, pitch within 70). | `A.driver('LookAt').lookAt('Look target', 'head')` |
| `script` | text |  | The script of the group. The editor runs it only when its text is trusted in the tab (Drivers tab, Trust scripts in this project). | `A.driver('Lag').script(`$head.yaw = clamp($prim.Turn.value, -80, 80);`)` |
| `key` | primitive, value, ... | `ease`, `leave`, `ms`, `raw` | Key the value of a primitive at the cursor. Without a value: hold. | `A.driver('Lag').key('Turn', 60, { ease: 'inOut' })` |
| `keyBy` | primitive, delta, ... | `ease`, `leave`, `ms`, `raw` | Key a change of the value of a primitive from its previous key. | `A.driver('Lag').keyBy('Turn', -15)` |
| `channel` | primitive, props |  | Set properties of the key channel of a primitive (the path type: interp 'linear'). | `A.driver('Lag').channel('Turn', { interp: 'linear' })` |

## Options

| Option | Type | Unit | Default | What it does | Example |
| --- | --- | --- | --- | --- | --- |
| `ease` | ease |  | linear | Timing of the motion that arrives at this key (stored on the key before it): linear, in, out, inOut, snap, anticipate, hold, or a cubic Bézier [x1, y1, x2, y2]. Values: `linear`, `in`, `out`, `inOut`, `snap`, `anticipate`, `hold`. | `{ ease: 'out' }` |
| `leave` | ease |  |  | Timing stored on this key itself, for the motion that leaves it. Needed only on the last key of a channel. Values: `linear`, `in`, `out`, `inOut`, `snap`, `anticipate`, `hold`. | `{ leave: 'inOut' }` |
| `ms` | number | ms |  | Duration of the call. A move with ms starts at the cursor (a key holds the value there) and arrives ms later; the line then lasts that long. | `{ ms: 800 }` |
| `raw` | object |  |  | Fields written as they are. The decompiler uses it for data that the other options do not cover. | `{ raw: { footLock: true } }` |
| `drop` | array |  |  | Fields that the compiler writes by default and that this item does not have. | `{ drop: ['auto'] }` |
| `settle` | number | ms | 300 ms | Time from the start of the impulse until the effector is back at rest. | `{ settle: 300 }` |
| `rise` | number | ms | a third of settle | Time to the peak of the impulse. | `{ rise: 80 }` |
| `damping` | number |  | 0.35 | Amplitude kept from one swing of the spring to the next (0 to 0.9). | `{ damping: 0.3 }` |
| `name` | string |  |  | Name of the grip, mat pin or track item. | `{ name: 'Collar tie' }` |
| `offset` | vec | cm | [0, 0, 0] | Where the hand holds, from the target joint (forward, left, up) in the gripping wrestler's frame. | `{ offset: [2, 0, 4] }` |
| `wOff` | vec | cm |  | The same offset in the editor's world axes [x = A's left, y = up, z = A's forward] (written when the wrestler's root yaw is not a multiple of 90). | `{ wOff: [0, 3, 2] }` |
| `ref` | string |  |  | Joint of the target the offset is measured from (default: the joint named by the target). | `{ ref: 'neck_01' }` |
| `at` | vec | cm |  | A point (forward, left, up) in the wrestler's own frame: where a mat pin holds the limb (default: where the limb is), or where a primitive without a bone sits. | `{ at: [20, 18, 14] }` |
| `pos` | vec | cm |  | The same point in the editor's world axes (written when the wrestler's frame cannot express it exactly); for a primitive anchored to a bone, its offset in the axes of that bone. | `{ pos: [17, 13.9, -84] }` |
| `blend` | array | ms |  | [in, out]: keyframe form of snapTo, as the decompiler writes it. The contact is fully on at the cursor; it blends in over the 'in' ms before and out over the 'out' ms after its release. The line takes no time. | `{ blend: [67, 133] }` |
| `orient` | boolean |  |  | Hold the orientation of the limb too. | `{ orient: true }` |
| `enabled` | boolean |  | true | false keeps the contact, track or driver group but switches it off. | `{ enabled: false }` |
| `auto` | boolean |  | true | The editor captures the offset and orientation from the solved pose on the first frame (resolveContacts). | `{ auto: false }` |
| `endFrame` | number | frame |  | Absolute last frame of the contact, for a contact that ends before it starts or without release(). | `{ endFrame: 40 }` |
| `lift` | number | cm | 8 cm | Height of the limb at the middle of the step. | `{ lift: 10 }` |
| `shift` | boolean |  | true for a foot | Shift the weight over the stance foot before the step and back after it. | `{ shift: false }` |
| `shiftMs` | number | ms | 150 ms | Duration of the weight shift. | `{ shiftMs: 120 }` |
| `part` | string |  |  | Which wrestler's part of the position: 'A' or 'B' (default: the wrestler's own). Values: `A`, `B`. | `{ part: 'B' }` |
| `mirror` | boolean |  | false | The mirror image of the position (left and right exchanged), as the Left clips use it. | `{ mirror: true }` |
| `kind` | string |  | event | Kind of marker: event, marker or branch (a branch boundary). Values: `event`, `marker`, `branch`. | `{ kind: 'branch' }` |
| `track` | string |  | Notifies | Notify track (Phases, Windows, Flow, Events, Count, ...). | `{ track: 'Events' }` |
| `frames` | number | frames |  | Duration in frames (instead of ms). | `{ frames: 12 }` |
| `char` | string |  |  | Limit the notify to one wrestler ('A' or 'B'). Values: `A`, `B`. | `{ char: 'A' }` |
| `payload` | object |  |  | The notify's payload, written as it is. | `{ payload: { label: 'Grip' } }` |
| `color` | string |  |  | Colour on the timeline. | `{ color: '#4db6e6' }` |
| `class` | string |  | '' | Unreal notify class path. | `{ class: '' }` |
| `fps` | number | fps | 60 | Frame rate of the clip. | `{ fps: 60 }` |
| `rig` | string |  | Male | Character set of the named positions: Male or Female. Values: `Male`, `Female`. | `{ rig: 'Female' }` |
| `take` | string |  | '' | Take name of the export. | `{ take: '' }` |
| `start` | position |  | NEUTRAL | Position a wrestler starts on when the script moves it before keying it. | `{ start: 'TIE' }` |
| `interp` | string |  |  | Path type of the channel: 'linear' (straight lines between keys) or absent (Spline). Values: `linear`. | `{ interp: 'linear' }` |
| `steps` | number |  |  | Number of steps (pairs of steps for a shuffle); default from the distance. | `{ steps: 3 }` |
| `stepMs` | number | ms |  | Time of one step. | `{ stepMs: 250 }` |
| `stepLen` | number | cm |  | Length of one step. | `{ stepLen: 30 }` |
| `lead` | string |  |  | Which foot steps first: 'l' or 'r' (default: the one on the side of the motion). Values: `l`, `r`. | `{ lead: 'r' }` |
| `clearance` | number | cm | 10 cm | How high the feet leave the mat. | `{ clearance: 12 }` |
| `lean` | number | ° |  | Forward lean of the torso during the motion. | `{ lean: 12 }` |
| `speed` | number | cm/s | 280 cm/s | Travel speed. | `{ speed: 280 }` |
| `distance` | number | cm | 50 cm | Distance of the step. | `{ distance: 55 }` |
| `depth` | number | cm |  | How far the hips drop. | `{ depth: 30 }` |
| `back` | number | cm | 55 cm | How far the feet go back. | `{ back: 60 }` |
| `sink` | number | cm | 15 cm | How far the hips drop. | `{ sink: 12 }` |
| `level` | string |  | mid | Stance level to stand up into. Values: `high`, `mid`, `low`. | `{ level: 'high' }` |
| `id` | string |  |  | Id of the marker, notify, contact, track, driver group or primitive. The decompiler writes it only where the name alone would not tell two of them apart; the other ids are in extras.ids, by name. | `{ id: 'ntfmx90fk24r' }` |
| `mode` | string |  | override | How a track acts on the layers below it: 'override' (its value replaces them, by its weight) or 'additive' (its value is added, times its weight). Values: `override`, `additive`. | `{ mode: 'additive' }` |
| `weight` | number | % | 100 | Weight of a track or of a LookAt, 0 to 100. | `{ weight: 80 }` |
| `targets` | array |  |  | Channel ids a track receives edits for in the editor (default: the channels the script keys in it). | `{ targets: ['pelvis.pos', 'hand_r.pos'] }` |
| `mute` | boolean |  | false | A muted track does not act. | `{ mute: true }` |
| `solo` | boolean |  | false | While a track of a wrestler is soloed, only its soloed tracks act. | `{ solo: true }` |
| `locked` | boolean |  | false | The editor refuses edits of a locked track. | `{ locked: true }` |
| `note` | string |  |  | A note kept with the track. | `{ note: 'for the left clip only' }` |
| `scriptEnabled` | boolean |  | true | false keeps the script of a driver group but does not run it. | `{ scriptEnabled: false }` |
| `ranges` | array | frames |  | Frame ranges on which a driver group acts, [[from, to], ...] (to null: to the end). Default: every frame. | `{ ranges: [[0, 19], [69, null]] }` |
| `bone` | string |  |  | Bone a primitive is anchored to and follows (default: none, it sits in the world). | `{ bone: 'spine_03' }` |
| `rot` | vec | ° | [0, 0, 0] | Orientation of a primitive (pitch, yaw, roll), in the world or in the axes of its bone. | `{ rot: [0, 180, 0] }` |
| `size` | number | cm | 20 | Size of a primitive in the viewport. | `{ size: 30 }` |
| `axis` | string |  | y (rotator), x (slider), z (plane) | Axis of a primitive: the axis a rotator turns about, a slider moves along, or the normal of a plane. Values: `x`, `y`, `z`. | `{ axis: 'y' }` |
| `range` | array |  | ±180 (rotator), ±50 (slider, plane) | Range of a primitive's value: [min, max] (degrees for a rotator, cm for a slider), [[min, max], [min, max]] for the u and v of a plane. | `{ range: [-90, 90] }` |
| `value` | number |  | 0 | Rest value of a primitive (what it has without keys); [u, v] for a plane. | `{ value: 15 }` |
| `scale` | number |  | 1 | Factor of an assignment: channel = add + scale × value. | `{ scale: 0.5 }` |
| `add` | number |  | 0 | Offset of an assignment: channel = add + scale × value. | `{ add: 10 }` |
| `from` | string |  | value | Which value of the primitive an assignment reads: 'value', or 'u' or 'v' of a plane. Values: `value`, `u`, `v`. | `{ from: 'u' }` |
| `target` | string |  |  | Rotation channel a LookAt writes (default: the channel of the bone: head.rot, torso.rot for spine_03, pelvis.rot, else fk.<bone>.rot). | `{ target: 'fk.neck_01.rot' }` |

## Standard durations and sizes (`defaults()`)

| Name | Standard | Unit | What it sets |
| --- | --- | --- | --- |
| `snapMs` | 200 | ms | Blend into a grip or mat pin (snapTo). |
| `releaseMs` | 100 | ms | Blend out of a grip or mat pin (release). |
| `stepMs` | 300 | ms | Lift, travel and plant of stepTo. |
| `shiftMs` | 150 | ms | Weight shift over the stance foot before a step, and back after it. |
| `forceMs` | 300 | ms | Duration of an eased push of the first proposal's dialect (invoke_force_vector). |
| `impulseMs` | 300 | ms | Settle time of impulse: rise, overshoot and back to rest. |
| `liftFoot` | 8 | cm | Lift of a foot in a step. |
| `liftKnee` | 4 | cm | Lift of a knee in a step. |
| `liftHand` | 6 | cm | Lift of a hand in a step. |
| `dashSpeed` | 280 | cm/s | Speed of dashTo. |
| `dashStep` | 60 | cm | Step length of dashTo. |
| `hopMs` | 350 | ms | Take-off to landing of hopTo. |
| `hopClear` | 10 | cm | Foot clearance of hopTo. |
| `duckDepth` | 20 | cm | How far duck drops the hips. |
| `duckMs` | 250 | ms | Duration of duck. |
| `faceMs` | 300 | ms | Time of face for a turn of 90 degrees. |
| `retreatStep` | 30 | cm | Step length of retreat. |
| `retreatMs` | 300 | ms | Time of one step of retreat. |
| `sidestepStep` | 30 | cm | Step length of sidestep and shuffle. |
| `sidestepMs` | 250 | ms | Time of one step of sidestep and shuffle. |
| `circleStep` | 15 | ° | Arc of one pair of steps of circle. |
| `circleMs` | 500 | ms | Time of one pair of steps of circle. |
| `stanceMs` | 300 | ms | Duration of stance. |
| `penDistance` | 50 | cm | Length of the penetration step. |
| `penDepth` | 26 | cm | How far below the mid stance (72 cm) the hips go in the penetration step. |
| `penMs` | 350 | ms | Duration of the penetration step. |
| `sprawlMs` | 350 | ms | Duration of sprawl. |
| `sprawlBack` | 55 | cm | How far sprawl kicks the feet back. |
| `standUpMs` | 700 | ms | Duration of standUp. |
| `lungeMs` | 300 | ms | Duration of lunge. |
| `lungeDrop` | 15 | cm | How far lunge drops the hips. |

## Grip targets

| Joint | Contact bone (`tBone`) | Measured from (`ref`) |
| --- | --- | --- |
| `B.pelvis` | pelvis | pelvis |
| `B.spine_01` | pelvis | spine_01 |
| `B.spine_02` | chest | spine_02 |
| `B.chest` | chest | spine_03 |
| `B.neck` | neck | neck_01 |
| `B.head` | head | head |
| `B.shoulder_l` | upperarm_l | upperarm_l |
| `B.elbow_l` | lowerarm_l | lowerarm_l |
| `B.hand_l` | hand_l | hand_l |
| `B.hip_l` | thigh_l | thigh_l |
| `B.knee_l` | calf_l | calf_l |
| `B.foot_l` | foot_l | foot_l |
| `B.shoulder_r` | upperarm_r | upperarm_r |
| `B.elbow_r` | lowerarm_r | lowerarm_r |
| `B.hand_r` | hand_r | hand_r |
| `B.hip_r` | thigh_r | thigh_r |
| `B.knee_r` | calf_r | calf_r |
| `B.foot_r` | foot_r | foot_r |

Bone names are accepted too (`B.lowerarm_r` is `B.elbow_r`), and `B.bone('<tBone>')` names any contact bone.

## Kinematic checks

| Check | Limit |
| --- | --- |
| Speed of the hand target | 10.0 m/s (`general`), 15.0 m/s (`throw`); see Kinematic limits |
| Speed of the foot target | 10.0 m/s (`general`), 15.0 m/s (`throw`); see Kinematic limits |
| Speed of the pelvis target | 4.0 m/s (`general`), 7.0 m/s (`throw`); see Kinematic limits |
| Speed of the root target | 4.0 m/s (`general`), 7.0 m/s (`throw`); see Kinematic limits |
| Acceleration of the hand target | 150 m/s² (`general`), 300 m/s² (`throw`) |
| Acceleration of the foot target | 150 m/s² (`general`), 300 m/s² (`throw`) |
| Acceleration of the pelvis target | 60 m/s² (`general`), 150 m/s² (`throw`) |
| Acceleration of the root target | 60 m/s² (`general`), 150 m/s² (`throw`) |
| Shortest `push` | 33 ms |
| Shortest `to` | 33 ms |
| Shortest `impulse` | 120 ms |
| Shortest `snapTo` | 50 ms |
| Shortest `release` | 33 ms |
| Shortest `stepTo` | 150 ms |
| Shortest `dashTo` | 80 ms |
| Shortest `hopTo` | 200 ms |
| Shortest `duck` | 120 ms |
| Shortest `face` | 100 ms |
| Shortest `retreat` | 150 ms |
| Shortest `sidestep` | 120 ms |
| Shortest `shuffle` | 120 ms |
| Shortest `circle` | 200 ms |
| Shortest `stance` | 150 ms |
| Shortest `penetrationStep` | 200 ms |
| Shortest `sprawl` | 150 ms |
| Shortest `standUp` | 250 ms |
| Shortest `lunge` | 150 ms |
| Reach (every hand and foot key, and the movements) | a hand target farther from the pelvis than its shoulder offset + arm length (99.5 cm male), a foot farther than its hip offset + leg length (85 cm); the editor's validation measures the exact reach |
| Joint limits (push, impulse, *By) | swivel ±180°, knee swivel ±120°, shrug -30 to 45°, heel lift -30 to 90°, foot yaw ±180°, fingers 0 to 100 %, torso lean -35 to 85°, turn ±65°, side ±40°, head nod ±60°, turn ±80°, tilt ±45°, wrist flex ±80°, deviation ±35°, twist ±95° |

## Kinematic limits

The speed of a target is measured from one frame to the next, its acceleration over 50 ms before and after a frame (a step of the velocity at a key counts over that time). Both are taken on the targets the solver follows, in the wrestler's own frame; the root, which the library keeps static, has its own limit. Frames on which a grip or a mat pin holds the part are left out. The limits depend on the kind of clip:

| Kind | Clips | Speed of the hand, foot, pelvis, root | Acceleration of the hand, foot, pelvis, root |
| --- | --- | --- | --- |
| `general` | Ordinary wrestling, standing and on the mat: ties, hand fighting, steps, rides, turns, escapes, holds. | 10.0, 10.0, 4.0, 4.0 m/s | 150, 150, 60, 60 m/s² |
| `throw` | A wrestler is thrown, lifted and returned, taken down, or drops to the mat (a shot, a sprawl, a sit-out). | 15.0, 15.0, 7.0, 7.0 m/s | 300, 300, 150, 150 m/s² |

The kind of a clip is, in this order:

1. the option `kind` of `plausibility(project, map, { kind: 'throw' })`;
2. the script's `limits('throw')` or `limits('general')`, which the project keeps as its field `limits` and the decompiler writes back;
3. else it follows from the motion: `throw` when a pelvis target comes down by 25 % of the rest pelvis height or more during the clip (23 cm for the male rig), else `general`.

Each finding names its limit and the kind: `B.pelvis moves at 8.1 m/s around frame 51, above the pelvis speed limit of 7.0 m/s (throw limits: B's hips come down 83 cm).`

The values are human figures: for `general` a hand as fast as a punch, a foot as fast as a sprinter's and hips as fast as a hard shot, with the acceleration of a punch and of a sprint start; for `throw` the whipping limbs of a thrown body, hips that fall from a lift with the thrower's drive, and a stop on the mat within 50 ms. They were set on 2026-12-04 and checked against the library (`node tools/mscript_limits.mjs`; the measurement is in `README.md`, "Kinematic limits"). The designer judges them: change the constant `LIMITS` of `editor/ext/mscript-core.js` (`speed`, `accel`, `kinds`, `accelMs`, `drop`), run the tool again and regenerate this file.

