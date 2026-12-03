# Authoring clips for the animation branch (addendum to AUTHORING.md)

`Animation_Branch.png` is the tree of series and moves of the game. Every entry of the tree gets one paired clip
(both wrestlers on one timeline). This file states the rules that differ from, or add to, `tools/AUTHORING.md`.
Read `tools/AUTHORING.md` completely first: the pose language, the `check` command and the quality bar are defined there.

## Timing: 2 to 3 seconds, exported at 60 fps

- Specs are still written in the frame numbers of the DSL (30 per second, integers). The branch export doubles every
  frame number and bakes at 60 fps. Do not try to write 60 fps frame numbers.
- **Every clip is 60 to 90 frames long (2.0 to 3.0 s).** This holds for each branch of a `move` and for a `single`.
- A `move`: setup 14 to 26 frames (the boundary is its last key), then follow-through or defense up to frame 60 to 90.
- The motion must fill the time. Do not pad with a frozen pose: use a real setup (hand fight, fake, level change),
  the technique, and a settle into the end position in which both wrestlers keep working (weight shifts, grip
  adjustments, breathing). Use 9 to 14 keys per branch.

## Roles and sides

- **A performs the named technique.** B is the opponent.
- When the performer is the wrestler who is held or underneath (escapes, counters), start on the position with the
  roles exchanged: `state('TOP', true)` for the game's positions, `[rot180(B), rot180(A)]` for any other pose pair.
  Write `from: 'NEARFALL (A bottom)'` and so on.
- Sided techniques are written right-handed (`side: 'R'`). The export makes the left clip by mirroring. Techniques
  without a side leave `side` out.

## Where a clip ends

The text in parentheses after a branch entry is where the game goes next. End the clip on that position:

| Branch text | End position |
| --- | --- |
| (Neutral) | `NEUTRAL` (`NA`, `NB`) |
| (Top / Down), (Top / Bottom) | `TOP` (`OA`, `OB`), with the wrestler who is on top in the A place. If A ends underneath, use `state('TOP', true)` |
| (Near-Pin) | `NEARFALL` (`PA`, `PB`); `state('NEARFALL', true)` when A is on the back |
| (Pin Series) | `BROKEN` (`KA`, `KB`): the opponent flat, the rider on top |
| (Reversal Series) | `TOP` with the wrestler who just escaped underneath, on the base, ready to move |
| (Mat Return Series) | `REAR` (`RA`, `RB`): standing, one wrestler behind with the body lock |
| (Stalemate) | Standing: `OVER_UNDER` from `moves/ties/poses.mjs`, both locked and stalled. On the mat: `FRONTHEAD` (`FA`, `FB`) |
| (… Series) of a hold | The hold of that series. Your task text names the pose pair |

`from`, `to` and `failTo` of the spec name these positions. A clip always starts exactly on a position (frame 0).

## Scrap clips

A "Scrap" is a scramble: the technique is neither finished nor stopped cleanly and both wrestlers fight for position.
- "Scrap Success" ends with the wrestler who performed the technique in the better place, "Scrap Fail" with the opponent
  there. The task text says which position.
- A scrap clip shares the setup of its technique. Import the technique's spec and reuse its keys, for example
  `import Base from '../trips/BackHeelTrip.mjs'` and `keys: [...Base.setup, ...]`, so that the first frames are identical.
- A scrap with one outcome is a `single` with a branch mark on the boundary frame:
  `marks: [[boundary, 'Scrap', 'branch'], [frame, 'Mat', 'event'], ...]`.
- A scrap with two outcomes is a `move` (`success` = Scrap Success, `defense` = Scrap Fail).

## Marks become Anim Notifies

The export turns every mark into an Unreal Anim Notify and adds `Branch` (boundary) and `Outcome` (last frame) itself.
`Outcome` names the winner of the hold: A performs the technique, so Success is A's and Fail is B's.
- Give every branch 2 to 4 marks on the frames where the game should react. `marks: { success: [[f, 'Name']], defense: [...] }`
  for a `move`; `marks: [[f, 'Name', 'event']]` for a `single`.
- Use these names where they fit, otherwise a short plain name of your own: `Grip`, `Level change`, `Lift`, `Impact`,
  `Mat`, `Exposure` (the back is turned to the mat), `Control` (takedown or reversal secured), `Break` (a hold is
  broken), `Escape`, `Fall`, `Whistle`, `Stalemate`.

## Response windows

The export adds two notify states, `BranchWindow_A` and `BranchWindow_B`: the frames in which the player or NPC of each
wrestler can still decide the branch. Both close on the boundary. By default A's opens on frame 0 and B's at 40 % of the
setup. A spec can set its own with `window: { A: [from, to], B: [from, to] }` (frames of the spec); `to` is the boundary.

A `single` that continues into another clip (the rungs of the near-fall ladder in `moves/br_nearpin/`) has no boundary;
its `window` alone gives both states. Each closes on its `to` frame (the payload names the mark on that frame in
`closes`, and `next` the clip that follows when nobody responds). A `single` without `window` has no windows.

## Count states

Clips with back exposure carry `count: { criteria: [[from, to], ...], down: [[from, to], ...] }` (frames of the spec;
`bottom: 'A'` when A is the wrestler on the back, B otherwise). The export writes them on the notify track `Count`:
`NearFall_Criteria` where the bottom wrestler is inside the near-fall criteria (high bridge or both elbows; one shoulder
or the head on the mat and the other shoulder at 45 degrees or less; both shoulders within 4 inches of the mat), and
`Shoulders_Down` where both shoulders are held to the mat. A `move` can give them per branch:
`count: { bottom: 'A', S: { criteria: [...] }, F: { criteria: [...] } }`. A state runs from `from` to `to`, where `to` is
the first frame on which the condition no longer holds (or the last frame).

`down: 'auto'` (used by every clip of the near-fall ladders) lets the export measure the shoulders on the baked 60 fps
clip of each sex: a frame is flat when both shoulder joints (`upperarm_l`, `upperarm_r`) of the bottom wrestler are at
most 18 cm above the mat (17 cm on the female rig; NEARFALL has them at 15.9 cm) with the chest facing up (60 degrees or
less from the ceiling). The states then show exactly what the clip shows. `criteria: 'auto'` measures the criteria the
same way: not facing the mat, and both shoulders within 25 cm of the mat (24 cm female), or the lower shoulder on the
mat with the line of the shoulders at 45 degrees or less, or the chest at 45 degrees or less with the head on the mat.

A clip that leads into a ladder (its entry's `next` is Near-Pin or a hold's `Near Fall 2 Points`) and has no `count` of
its own gets `{ down: 'auto', criteria: 'auto' }` from the export, with `bottom` from its end position, and its
`NearFall_Criteria` carry `scored: false`: the near-fall points start with the first rung. A clip that ends on a hold
whose grips are written as `O(...)` should start those grips afresh on its last key (a grip keeps the offset of the first
key of its run): give the key before the last a hair-different offset, as `ENDRUN` in `moves/throws/Hiplock.mjs` does. The game adds up contiguous `Shoulders_Down` time across clips, so no sequence other than a fall may show the
shoulders flat for 1 s: a clip that can follow a near fall lifts a shoulder within about 0.3 s, and a clip that leads
back into the ladder ends with at most about 0.4 s flat.

## Planted feet

A foot that stands still between keys can still drift a little, because the editor's curves are cubics through the
neighbouring keys. A spec can list the ranges in which a foot is planted:
`footLock: { all: [[wrestler, foot, first, last], ...], S: [...], F: [...], C: [...] }` (frames of the spec; `foot` is
`foot_l` or `foot_r` of a right-handed spec; `all` applies to every clip of the spec, the others to one branch).
`tools/branch.mjs export` holds each range with a mat pin of the editor's foot lock (the pin sits where the foot is on
average, flat on the mat, with blends of 2 spec frames outside the range); in a mirrored clip the feet are exchanged.
Pin only flat feet (not a toes-down kneeling foot), key the step itself (the foot lifted on one key, planted on the
next), keep the ranges of one foot at least 5 frames apart, let the ranges of `all` end by the boundary and those of a
branch start 3 frames after it (Success and Fail stay identical up to the boundary), and leave the first and the last
frames of a clip unpinned when another clip must join it exactly. Used by `moves/parterre/ReverseLift.mjs` and
`moves/br_parterre/LiftHold.mjs`.

## Files

- Write your specs to `moves/<your family>/<Id>.mjs`; the file name equals the `id`. Use exactly the ids of your task.
- Put poses, positions and helpers of your own in `moves/<your family>/poses.mjs`. Export every new position as a
  pose pair, for example `export const PETERSON_HOLD = [PH_A, PH_B];`, with a comment that describes it.
- You may import from `tools/` and from any existing `moves/<family>/` file. **Do not edit** `tools/`, `editor/`,
  `editor-src/`, `MotionEditor.html`, the existing families, or another agent's family. Do not write to `Branch/`,
  `Wrestling/` or `Existing/`. Do not run `tools/me.mjs export`. Do not commit.
- Other agents work in this folder at the same time. `_work/` is shared: never delete it; your sheets are
  `_work/sheets/<clip>_<sex>.png`.

## Checking

- `node tools/me.mjs check moves/<family>/<A>.mjs moves/<family>/<B>.mjs` checks several files in one browser start
  (a start costs about 50 s, so batch files). Add `--views profile,top` (default) or `profileR,top` when A is underneath.
- Open the sheets with the Read tool and look at both branches. A report without a look does not count.
- The bar is that of `AUTHORING.md`: zero `reach` and `contact` problems; no `intersect` deeper than 12 cm for more than
  3 frames apart from what the positions contain; nobody floats or sinks; the opponent is always wrestling.
- Run `--sex Female` once on every finished spec and fix reach problems that appear only there.
- Plan for three or four rounds per spec. Finish every spec of your task before polishing any one of them.

## Report

End with a table, one row per spec: file, id, kind (`move` / `single`), side, from, to, failTo, frames of each
branch, marks, problem counts of the last male and female check, and any flaw you could not remove. List the positions
you defined (name, file, one-line description). State plainly what is unfinished.
