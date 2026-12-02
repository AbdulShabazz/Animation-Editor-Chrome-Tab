# Authoring wrestling clips for the Motion Editor

Clips are written as small JavaScript files in `Animations/moves/<family>/`. `tools/dsl.mjs` turns
them into Motion Editor clips; `tools/me.mjs` loads them into `MotionEditor.html` in headless
browser tabs, where the editor solves, validates, renders contact sheets, and exports FBX.

Run every command from the `Animations` folder.

```
node tools/me.mjs check moves/<family>/<File>.mjs
node tools/me.mjs check moves/<family>/<File>.mjs --branch F --views profile,top,persp --probe 14
```

`check` prints one line per clip plus the editor's validation report, and writes
`_work/sheets/<clip>_<sex>.png`. Open the sheet with the Read tool and look at it.
Options: `--sex Male|Female|both`, `--branch S|F|both`, `--frames 0,6,12`, `--views profile,top,persp,end,endB,profileR`,
`--cell 330`, `--cols 5`, `--max 10`, `--list 14`, `--probe <frame>` (prints joint positions).

## Conventions (the same as the game's existing clips)

- Two wrestlers. **A** (blue) is the wrestler who performs the named technique. **B** (red) is the opponent.
- Pair space: `x` = forward from A's corner toward B's, `y` = A's left, `z` = up. Centimetres at 178 cm
  height (the library rescales for the female rig).
- Actor roots never move: A's root is at `x = -70` facing `+x` (yaw 0), B's at `x = +70` facing `-x`
  (yaw 180). All travel is on the pelvis, exactly like the existing 282 clips. There is no root motion.
- 30 frames per second. Frame numbers are integers.
- Sheets: `profile` looks from A's right side (A starts on the left of the picture); `top` looks down
  with A on the left and A's left side toward the top of the picture.
- Sided techniques are written **right-handed** (`side: 'R'`): A's right hand, arm, or leg performs the
  named action. The left-hand clip is made later by mirroring. Do not write the left version.
  Techniques with no side leave `side` out.

## A pose

`P({...})` makes a pose for one wrestler; missing fields take the neutral stance. `D(pose, {...})`
derives a variant. All positions are `[forward, left, up]`.

| Field | Meaning | Stance value |
| --- | --- | --- |
| `base: [x, y]` | Where the body is on the mat, in pair space | A `[-70, 0]`, B `[70, 0]` |
| `yaw` | Facing of the body. 0 faces `+x`, 90 faces `+y`, 180 faces `-x` | A 0, B 180 |
| `pel: [f, l, h]` | Pelvis relative to `base`, in the body's own frame; `h` is the height above the mat | `[0, 0, 72]` |
| `pitch` | Forward lean of the hips. 0 upright, 30 stance, 85 flat face down, negative leans back | 30 |
| `twist` | Turn about the body's long axis (after the pitch). `pitch 86, twist 180` lies on the back; `twist 90` lies on the side | 0 |
| `roll` | Side lean of the hips | 0 |
| `spine`, `stw`, `sbend` | Spine flexion (positive rounds forward), twist, and side bend | 25, 0, 0 |
| `head`, `hyaw`, `htilt` | Head nod (negative looks up), turn, and tilt, relative to the chest | -35, 0, 0 |
| `hL`, `hR` | Hand (wrist) targets: `[f, l, u]` relative to `base` in the body frame, **or** `O(bone, off)` on the opponent | `[42, ±16, 92]` |
| `fL`, `fR` | Ankle targets `[f, l, u]` relative to `base`. A flat foot has `u = 14` | `[16, 17, 14]`, `[-14, -17, 14]` |
| `fpL`, `fpR` | Foot pitch. Negative lifts the heel (toes down); -70 to -85 for a kneeling or sprawled foot | 0 |
| `fyL`, `fyR` | Foot yaw relative to the body | 12, -12 |
| `kL`, `kR` | Direction the knee points, `[f, l, u]` in the body frame (for example `[1, 0.2, -0.8]` for a knee on the mat) | forward and slightly out |
| `kpL`, `kpR` | Knee held on the mat at `[f, l]` relative to `base` (height 6); a pin is created | none |
| `eL`, `eR` | Direction the elbow points, `[f, l, u]` in the body frame, or a number (the editor's Elbow Swivel in degrees) | out and down |
| `shL`, `shR` | Shoulder raise, degrees (-30 to 45) | 0 |
| `wL`, `wR` | Wrist `[flex, deviation, twist]`, degrees | `[0, 0, 0]` |

`O('bone', [f, l, u])` puts the hand on the opponent: the named joint plus an offset in **pair space**
(not rotated with either body). While consecutive keys of a wrestler keep the same `O(...)` on a hand, the
editor holds it as one grip that follows the opponent's bone; a different bone or offset releases and regrips.
Joints: `pelvis`, `spine_01`, `spine_02`, `spine_03`, `neck_01`, `head`, `upperarm_l/r` (the shoulder),
`lowerarm_l/r` (the elbow), `hand_l/r` (the wrist), `thigh_l/r` (the hip), `calf_l/r` (the knee), `foot_l/r` (the ankle).
B's left side is on A's right: when they face each other, A's right hand meets B's left arm.

Other helpers from `tools/dsl.mjs`: `rot180(p)` (the same pose for the wrestler on the other side),
`mirror(p)` (left-right mirror image of a pose).

### Body measurements (male, cm)

Hip joint 89 above the sole when standing straight; thigh 39.5, shin 36.3, ankle 14 above the mat.
Shoulder 137 high when upright, 20 from the centre line; upper arm 28.8, forearm 20.7, so the wrist
reaches **49 cm** from the shoulder. Head joint 156, top of the head about 178. Torso about 28 wide front to
back, thigh 15, upper arm 10. Numeric hand targets beyond reach are pulled in to arm's length and reported.
Pelvis heights that work: standing 86 to 90, stance 72, low level change 50 to 60, kneeling 46 to 54,
hands and knees 46, sitting 18 to 24, flat on the mat 13 to 16.

## Positions and ready-made poses

`tools/poses_base.mjs` holds the game's eight positions and the mid poses of its 29 techniques, unchanged:

| Position | A pose, B pose | What it is |
| --- | --- | --- |
| `NEUTRAL` | `NA`, `NB` | Facing stances, 140 cm apart |
| `TIE` | `TA`, `TB` | Collar ties: right hand on the neck, left on the forearm |
| `SINGLE` | `SA`, `SB` | A on a knee with B's left leg, B leaning on A's back |
| `FRONTHEAD` | `FA`, `FB` | A has the front headlock over B, who is on hands and knees |
| `TOP` | `OA`, `OB` | Referee's position: B on hands and knees, A on B's left side with the right arm around the waist |
| `BROKEN` | `KA`, `KB` | B flat on the stomach, A riding on top |
| `NEARFALL` | `PA`, `PB` | B on the back, A chest to chest across B |
| `REAR` | `RA`, `RB` | Standing, A behind B with a body lock |

`STATES.TOP` is `[OA, OB]`. `state('TOP', true)` gives the pair with the roles exchanged (A takes B's pose
and place). Mid poses: `SHOT_A/B`, `DRIVE_A`, `FALL_B`, `FALL_B2`, `CLIMB_A`, `SPRAWL_B`, `SPRAWLED_A`, `SNAP_A/B`,
`DUCK_A/B`, `TURN_B`, `TAP_A/B`, `LOCK_A/B`, `LIFT_A/B`, `ARM_A/B`, `PIPE_A/B`, `GO_A/B`, `GO_A2/B2`, `CRADLE_A/B`,
`BREAK_A/B`, `TILT_A/B`, `HALF_A/B`, `PIN_A/B`, `BRIDGE_A/B`, `TURN_B2`, `UP_A1/B1`, `SIT_A/B`, `SW_A/B`, `GRAN_A/B`,
`BASE_A/B`, `RET_A/B`, `HF_A/B`, `POST_A/B`, `REACH_A/B`. Read the file: every pose is one line.
`tools/poses_extra.mjs` adds `TWO_ON_ONE` (`T2A`, `T2B`).

Start every clip on a position (frame 0 is exactly that pose pair) and end on a position whenever the
technique allows it, so the game can chain clips. Put poses you invent in `moves/<family>/poses.mjs`.

## A technique

```js
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, NA, NB, OA, OB } from '../../tools/poses_base.mjs';

export default move({
  id: 'KneeTap', name: 'Knee tap', side: 'R', from: 'TIE', to: 'TOP', failTo: 'NEUTRAL', actor: 'A',
  setup:   [ [0, TA, TB], [4, poseA, null, { ease: 'out' }], [6, null, poseB], [10, poseA, poseB] ],
  success: [ [14, poseA, poseB], ..., [48, OA, OB, { ease: 'out' }] ],
  defense: [ [15, poseA, poseB], ..., [38, NA, NB] ],
  marks: { success: [[14, 'Knee blocked']], defense: [[15, 'Sprawl']] },
});
```

- A key is `[frame, poseA, poseB, options]`. Either pose may be `null` (that wrestler has no key on the
  frame). Give the two wrestlers keys on different frames: the opponent reacts a few frames after the action.
- `setup` runs from frame 0 to the **boundary**. Its last key must pose both wrestlers. That frame becomes the
  branch boundary: the editor marks it and it holds a full-pose key for both wrestlers.
- `success` continues after the boundary: the follow-through, the technique works.
- `defense` continues after the same boundary: the opponent stops the technique.
- Frames are absolute in all three lists. Two clips come out: `T_<id>_<side>_S` (setup + follow-through) and
  `T_<id>_<side>_F` (setup + defense). They share frames 0 to the boundary.
- `ease` is the timing of the motion arriving at that key: `linear` (default, flows through), `in` (starts
  slowly, arrives fast), `out` (explodes, settles), `inout`, `snap`, `anticipate`, `hold`. `easeA` / `easeB` set one wrestler.
- `marks` adds named event markers. `actor: 'B'` documents that the named technique is performed from the
  B place of the starting position (escapes and counters); the wrestler doing the technique is still written as A's
  or B's pose according to the place they hold in that position.
- A clip with no branches (1-second positional clips, starting positions) uses
  `single({ id, name, side, keys: [...], marks: [[frame, 'name', 'event']] })` and produces `T_<id>_<side>`.

A complete worked example is `moves/legs/KneeTap.mjs`.

## What a finished clip must show

These are match animations, not demonstrations.

1. **The opponent is always wrestling.** B resists in the setup (posts, pushes back, squares the hips, fights the
   hands, lowers the level) and reacts in the follow-through (loses balance, reaches for the mat, turns, bridges,
   bases up). In the defense branch B's counter is a real one for that technique and A reacts to being stopped.
   Head, spine, and hands carry the body language; a pose where B stands still is wrong.
2. **Setup and follow-through are separate.** The setup creates the opening (tie, level change, angle, grip) and
   stops at the last instant the technique can still be stopped. Setup 8 to 16 frames. Follow-through 24 to 50
   frames. Defense 18 to 40 frames. Both branches end on a position.
3. **Contact is believable.** Hands that hold use `O(...)`. Feet stay where they are unless the wrestler steps:
   keep `fL` / `fR` identical between keys for a planted foot, and lift a stepping foot 6 to 10 cm on a middle key.
   Feet are on the mat (`u = 14`) unless the wrestler is lifted or lying down. Nobody floats and nobody sinks.
4. **The editor's report is clean where it matters.** Zero `reach` and zero `contact` problems. No `intersect`
   deeper than 12 cm for more than 3 frames, apart from what a starting position already contains. `limit`
   warnings are acceptable when the pose looks right.
5. **You have looked at it.** Open the sheet of both branches. Check the profile and the top view of every key:
   heads are beside the opponent's body, not inside it; the gripping hand is on the limb it names; hips and
   shoulders line up the way the technique requires.

Working rhythm: write the three key lists, run `check`, read the report and the sheet, correct, repeat. Three
or four rounds per technique is normal. Keep a technique between 6 and 12 keys per branch.

## Practical notes

- To keep a head out of the opponent's chest, move `base` sideways 10 to 18 cm, or use `stw`, `hyaw`, and `roll`.
- A large change of `pitch`, `twist`, or `yaw` between two keys follows the shortest arc. For a roll of more
  than 150 degrees add a middle key so the direction is not ambiguous.
- A wrestler lying down: `pel` height 13 to 16, `pitch` 86 to 90, feet with `u` 11 to 14 and `fp` near -80
  (face down) or `fy` 180 with knees up (on the back, see `PB`).
- A knee on the mat: ankle `u` 11 or 12, `fp` -65 to -80, and `k` pointing forward and down, or use `kp`. (With
  `u` 11 or 12 the mat check reports the ball of that foot; see below.)
- A lifted wrestler: raise `pel` height above 90 and put the feet where they hang, with `u` above 14.
- If a grip is reported as short, move the gripping wrestler's `base` or `pel` closer, or grip a nearer joint.
- `--probe <frame>` prints joint positions in editor axes (x = A's left, y = up, z = forward).
- Do not edit `tools/`, `editor-src/`, or `MotionEditor.html`. If the library seems wrong, say so in your report.

## Behaviour worth knowing (found while authoring the set)

- **A grip is fixed on the bone at its first key.** The pair-space offset of `O(...)` is read once, on the first
  key of the run, and is then carried with the opponent's bone as it moves and turns. Offsets on later keys of the
  same run are not read. To place the hand afresh (for example exactly on a position's own grip on the last key),
  change the offset slightly on the previous key so the last key starts a new grip.
- **A grip beyond arm's length pulls the gripping wrestler's pelvis toward it.** Nothing is reported. If a body
  drifts from where it was keyed, a grip is out of reach: move `base` closer or grip a nearer joint. `FB` (the
  bottom of FRONTHEAD) solves about 22 cm forward of its keyed place for this reason. The game's idle has B at the keyed
  place, reaching for the knees: that is `FB0`, which `state('FRONTHEAD')` uses; start and end a clip on it.
- **Start and end exactly on the game's idle.** The first and the last frame must match `Branch/Game originals/Position
  idles/<POS>` on every joint (0.5 cm). Use `state('<POS>')`, or `state('<POS>', true)` with "(A bottom)" / "(A held)"
  in `from` / `to`. Seat the position's grips afresh on the last key: `[f, poseA, poseB, { reseat: true }]` (or give the
  key before the last a grip a hair off).
- **Success and Fail are identical up to the boundary.** The editor's curves are local cubics, so the last setup
  segment also follows the first key after the boundary. `move()` therefore adds one key after the boundary, the same
  in both branches (a blend of the two, boundary + 1 to + 4, before the first branch key). `share: { frame, mode, ease,
  weight }` on the spec sets it (`mode` `avg`, `hold` or `mid`; `weight` the Success branch's share, 0.5 by default),
  `share: false` leaves the branches as written. A `single` that branches off a move's setup (a scramble) gives
  `branchOf: <that move's spec>` and gets the same key. A new branch key must come after the shared key.
- **A hand closer than about 8 cm to its own shoulder** is reported as "cannot be held: N cm short". It is the
  arm's minimum fold, not a long reach. TIE's hand on the elbow sits near that edge.
- **The female arm is proportionally shorter** (44.3 cm against 46.7 cm for the scaled male arm). Keep reaches
  under about 46 cm in the authored units, and run `--sex Female` before calling a clip done.
- **A hand that changes from one grip to a grip on the other side of a body** travels in a straight line through
  it. Add a middle key with a free hand lifted around.
- **Numeric hand and foot targets are relative to `base` and `yaw`**, so they move when either changes. To keep a
  foot planted while the body turns, compute the target from a fixed pair-space point (several families keep a
  small helper for this in their `poses.mjs`, for example `W()` in `moves/trips/poses.mjs`).
- **Elbow and knee directions** are turned the short way between keys. For a bent-over pose (pitch above 70) or
  a deep kneel give `kL` / `kR` explicitly.
- **`roll`** positive raises the wrestler's left side.
- **The validation report lists the deepest intersecting pair per frame**, and only above 60 % of the sum of the
  two radii (about 14 cm for torso against head, 17 cm for torso against torso). Fixing one pair can reveal another.
- **Parts below the mat are reported as `mat`** ("left knee 9.0 cm below the mat"): the head, chest, pelvis,
  shoulders, elbows, hands, knees and feet, when their body volume goes more than 1.5 cm into the mat. A foot
  pitched toes-down (`fp` -65 to -80) with the ankle at `u` 11 or 12 puts the ball of the foot about 6 cm into
  the mat; such a foot needs the ankle at about `u` 16.
- With the roles exchanged the bottom wrestler is behind the opponent in `profile`; use `--views profileR,top`.
- `check` returns exit code 2 when any reach, contact, or intersect problem remains, including the small overlaps
  that TOP, BROKEN, NEARFALL and FRONTHEAD contain by themselves. It lists `limit` and `mat` problems but does not
  count them in the exit code.
