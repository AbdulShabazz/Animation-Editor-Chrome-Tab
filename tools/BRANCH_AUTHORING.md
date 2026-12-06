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

**Turned ends.** When the technique leaves the pair facing the other way round (the opponent's head where his hips were),
end it on the position turned 180 degrees about the pair origin: build both poses with `rot180` and name the end
`<POS>_TURNED`, for example `to: 'BROKEN_TURNED'` with `[rot180(KA), rot180(KB)]` (Back Heel Trip) or
`to: 'NEARFALL_TURNED'` with `[rot180(PA), rot180(PB)]` (Head Chancery Drive Opponent Success). The export puts the point
notify `TurnPair180` on the `Flow` track at the last frame, payload `{ yaw: 180, pivot: 'pair', endsOn: '<POS>' }`: the game
turns the pair 180 degrees about the pair origin there (what `RotOnSuccess` does to `PairYaw`), so the next clip, which
starts on `<POS>`, joins without a jump. The end check compares such a clip with the idle of `<POS>` turned 180 degrees.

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
- Mark the frame on which a thrown, tripped or taken-down wrestler lands with `Impact`, `Mat` or `Landed` (or
  `Hip on the mat`, `Hands on the mat`). The folkstyle check reads the first of these as the landing (see "Ruleset
  legality" below).
- The export gives every notify the Blueprint class of its kind and its payload as `payload.properties`
  (`tools/notify_classes.mjs`; the README, "Anim Notifies of every clip"). A spec does nothing for this.

## Ruleset legality

`tools/clip_meta.mjs` says which rulesets allow each technique (`legal: { folk, free, greco }`) and
`node tools/branch.mjs index` writes it into `entry.json` and `manifest.json`. A new spec is legal in all three unless
the rules of that file say otherwise (par terre positions are off in folkstyle; leg attacks, holds on a leg and leg
rides are off in Greco-Roman). Author with the folkstyle conditions in mind (NCAA Rule 5.6, `TODO.md` 2.2):
- **A lift or throw returns the opponent under control.** Keep a hand of the thrower on the opponent on the key of the
  landing mark: a grip (`O(...)`), not a free hand position. A throw that lets go before the landing is taken out of
  folkstyle by the index (the Back-step throw and the Whizzer hip-over on 2026-12-04).
- **A headlock or front headlock includes the arm:** while one hand holds the head or neck, the other holds the arm, at
  the elbow or above where the technique allows.
- **No choke:** keep the forearm and the hand off the front of the neck. Under the chin and along the jaw is the limit.
- **Double arm bar:** the hands do not meet behind the back.
- **Single-leg finishes:** the attacker does not leave both feet and kick the legs back while he holds the leg.
- **No hand on the eyes, nose or mouth.** Do not name a grip "on the face"; push the forehead, the jaw or the shoulder.
- `node tools/legality_review.mjs --only <Id>` measures these on the exported clip. Report what it prints; the rulings
  are entered in `tools/clip_meta.mjs` with the library tools, not by the author of a clip.

## Response data

A clip that the wrestler underneath or held performs (it starts on a position with "(A bottom)" or "(A held)") needs an
entry in `RESPONSE_ID` of `tools/clip_meta.mjs` (`TODO.md` 2.7). The index names a spec that has none. Give these facts
in your report, for the clip as you wrote it (the mirror image exchanges left and right by itself):
- the option it is: escape, reversal, sit-out, neck bridge, turn in or turn out, and other options its movement contains;
- the posture it starts from: belly down, base, seated, side-lying, back exposed, bridging or standing;
- the mat supports it needs (each hand, elbow, knee and foot, the head, the shoulder blades);
- the limbs and joints that must be free to move (each arm and leg, each hip and shoulder, the neck);
- whether it turns toward the opponent (in), away from him (out) or neither, and where the opponent is at the start;
- what the opponent must be doing for it to work (for example an arm around the waist), and what rules it out;
- the performer's posture at the end of each branch.
The grips at the start and at the end are measured from the clips.

## Response windows

The export adds two notify states, `BranchWindow_A` and `BranchWindow_B`: the frames in which the player or NPC of each
wrestler can still decide the branch. Both close on the boundary. By default A's opens on frame 0 and B's at 40 % of the
setup. A spec can set its own with `window: { A: [from, to], B: [from, to] }` (frames of the spec); `to` is the boundary.

**A rung carries one `Bridge` event** (2026-12-05): the bottom wrestler bridges once in every rung, inside the windows,
and the mark `[frame, 'Bridge', 'event']` sits on the first 60 fps frame on which his pelvis is within 1 cm of the top of
the arch, or at most 3 frames after it, on both rigs. Keep the arch key from the thinning (`calm: { keep: [...] }`). The
game opens the race for the next series on this event.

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
mat with the line of the shoulders at 45 degrees or less, or the chest at 45 degrees or less with the head on the mat, or
the back flat to the mat (the chest at 30 degrees or less from the ceiling) with the lower shoulder within 25 cm.

A clip that leads into a ladder (its entry's `next` is Near-Pin or a hold's `Near Fall 2 Points`) and has no `count` of
its own gets `{ down: 'auto', criteria: 'auto' }` from the export, with `bottom` from its end position, and its
`NearFall_Criteria` carry `scored: false`: the near-fall points start with the first rung. A clip that ends on a hold
whose grips are written as `O(...)` should start those grips afresh on its last key (a grip keeps the offset of the first
key of its run): give the key before the last a hair-different offset, as `ENDRUN` in `moves/throws/Hiplock.mjs` does. Since 2026-12-04 a clip
without `count` that does not lead into a ladder also gets both measured (scored) when it shows back exposure: when it
has a `Landing.*` state (below) or starts in a hold with a wrestler held on his back (`HOLD_POS` in `tools/branch.mjs`). The game adds up contiguous `Shoulders_Down` time across clips, so no sequence other than a fall may show the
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

## No unnecessary movement

Mr Shabazz (2026-12-03): "Make the movements fluid, with no unnecessary movement, to properly demonstrate the technique
being performed."
- Key only the beats the technique needs: the entry, the grips, the level change, the lift, the turn, the throw, the
  exposure.
- No feints, test bridges, probing or slapping hands, hand fights that are not the technique, second attempts, or
  exchanges after the technique has worked.
- The defender reacts only as much as the technique needs.
- At most three distinct steps per wrestler in a clip ("no wrestler's footwork should employ more than three distinct
  steps"). Both feet moving together (a hop, a sprawl, the heels walked in) are one step. Planted feet stay planted.
- No bounces after a landing ("dramatically reduce the defensive player bounces from throws"). A thrown or
  tripped wrestler absorbs the impact in one motion and stays down, settling by at most about 3 cm.
- End with one settle key into the position, then hold. No head bobs and no rocking of `pitch`, `spine`, `head` or `at`
  from key to key.
- Keep a grip on the same bone over a run rather than changing its offset key by key.
- The builder thins the keys as well (`CALM` in `tools/dsl.mjs`, described in the README conventions). It cannot
  remove a whole beat: that is the author's job. `calm: false` keeps a spec as written, `calm: { ... }` tunes the
  tolerances, and `calm: { keep: [frames] }` keeps keys on those frames. `CALM_DEBUG=1` prints which keys stay.

## The first frames

A clip starts where the clip before it ended, settled, so nothing may jump on its first frames (README, "Starts of
clips"). The builder starts each wrestler's first moving segment from rest (`START` in `tools/dsl.mjs`; `start: false`
or `start: { A: false }` keeps the written timing). Give the first beat time: a hand, foot or knee that travels 20 cm or
more needs 4 spec frames or more from frame 0, and a grip that closes on the first beat should close as the hand arrives
(`blendIn: 0` or `1`). A grip of A on B's forearm or hand that lets go on the first frames needs its keyed place
(`O(bone, off, { keyed })`; for TIE use `tieStartA` / `tieStartB` / `tieStart` of `moves/_start.mjs`). Check with the
exported clip: no joint over 2 cm between frames 0 and 1.

## One-wrestler clips

`solo: true` on a single clip writes only A, as `<clip>.fbx`, in the convention of the game's `L_` clips: the left
player's slot, the root static, in place. Use it only for clips that one wrestler plays on his own input (the neutral
cues of `moves/br_neutral/`; TODO.md 2.6). Every other clip is a pair. Key B still on his mark; he is not exported.
A solo spec gets no automatic mirror image.

## States for the game

`states: [[first, last, name, payload?, wrestler?], ...]` (spec frames) adds notify states named like gameplay tags,
for example `Cue.Stance.Lead.Left`, on a track for each kind (`Cues_Stance` for `Cue.Stance.*`, `Cues_TieArm` for
`Cue.Tie.Arm.*`, `Cues_ThrowLift` for `Throw.Lift.*`, `Cues_Landing` for `Landing.*`). Use them for what the game
must read from a clip rather than measure (the neutral cues; TODO.md 2.6). A mirror image exchanges Left and Right.
`states` may also be given per clip: `{ all: [...], S: [...], F: [...], C: [...] }`.

Two generated tables add states by spec id; do not write these by hand:
- `Throw.Start.*`, `Throw.Lift.*`, `Throw.Amplitude.*`, `Landing.*` (the UWW scoring facts, TODO.md 2.2):
  `node tools/uww_facts.mjs` measures every throw, lift and turn on both rigs and writes `tools/uww_states.mjs`. Run it
  again after changing a throw, a trip or a turn, then export.
- `Cue.Tie.*`, `Cue.Level.*`, `Cue.Stance.*` of the tie loops and tie clips: `node tools/tie_cues.mjs` (the arm cues
  per clip are in its table) writes `tools/tie_states.mjs`.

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
- `node tools/steps.mjs moves/<family>/<A>.mjs` (and `--sex Female`) counts each wrestler's steps and the bounces after a
  landing in every clip: `OVER` marks more than three steps. `--all --bounces` covers the library.
- Plan for three or four rounds per spec. Finish every spec of your task before polishing any one of them.

## Report

End with a table, one row per spec: file, id, kind (`move` / `single`), side, from, to, failTo, frames of each
branch, marks, problem counts of the last male and female check, and any flaw you could not remove. List the positions
you defined (name, file, one-line description). For a throw, a headlock, a single-leg finish and a double arm bar, give
the result of `tools/legality_review.mjs`; for a clip of the wrestler underneath, the facts of "Response data". State
plainly what is unfinished.
