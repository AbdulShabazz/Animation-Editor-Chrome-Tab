# Folkstyle legality review of the library clips

2026-12-04, for the designer. It covers the clips that `TODO.md` 2.2 marks to check against NCAA Rule 5.6, and what
the same pass found elsewhere.

## Summary

| Item of the TODO | Result |
| --- | --- |
| Single-leg finishes: no cut back with both feet off the mat (App. A 42) | Clear. No clip shows it |
| High Single trips: no outside back trip to the buttocks side (5.6.11) | Clear. No trip, and the attacker is in front |
| Double Arm Bar: no hands locked in the middle of the back (5.6.8) | Clear. The hands stay at least 26 cm apart |
| Front headlock and chancery: the arm included (5.6.1) | Clear. Every clip takes the arm |
| Front headlock and chancery: no choke (5.6.1) | Six techniques clear; five are open, see question 1 |

Found in the same pass:

- **Two throws let go before the landing** and are now off in folkstyle (`legal.folk: false`): the Back-step throw
  and the Whizzer hip-over (question 2).
- **A hand pushes the face** in the Far Arm Bar escapes and in two rungs of the tilt ladder (question 3).
- **Greco-Roman:** the trips and the snap-down double need a ruling (questions 4 and 5).

## Method

- The contacts of every clip give the grips: which hand holds which bone, and when.
- `node tools/legality_review.mjs` loads each clip into the headless editor and reads the joints of both wrestlers on
  every frame (60 per second), for both sexes. The numbers below are male / female. All of them are in
  `_work/legality_review.json`.
- The rig has no jaw, throat or face. A hold "under the chin" and a hold "on the throat" are about 5 cm apart, which
  the measurement cannot separate. Those clips are listed as open.
- The rulings are in `tools/clip_meta.mjs` (`LEGAL_ID`, `REVIEWED`). `node tools/branch.mjs index` writes them into
  `manifest.json` as `legal.checks`: `true` (met), `false` (not met, off in folkstyle) or `null` (open, still on).

## 1. Single-leg finishes

A cut back is the attacker leaving both feet and kicking the legs back while he holds the leg. Measured: the frames on
which the attacker has neither a foot nor a knee on the mat while a hand is on the leg.

| Clip (Success) | Frames off the mat | When | Feet travel back |
| --- | --- | --- | --- |
| Single-leg shot | 5 / 7 (0.08 / 0.12 s) | After the defender is seated (hips at 21 / 23 cm) | 1.2 / 1.5 cm |
| Knee snatch | 0 / 5 (0.08 s) | After the defender is down (hips at 20 cm) | 1.8 cm |
| Snatch single, Snatch single leg (run the pipe), Knee-drop single, Low single, High single, High single scrap, High crotch, Two-on-one to high dive | 0 / 0 | | |

The two short hops are the attacker bringing both feet round as he follows the seated defender down. The legs do not
go back. Ruling: no cut back in any clip (`noCutBack: true`).

## 2. High Single

| Clip | Nearest the attacker's lower leg comes to the standing leg | The defender goes down |
| --- | --- | --- |
| High single, Success | 16.6 / 19.6 cm, in front of the leg | No, he stays on one foot (HIGH_SINGLE) |
| High single scrap, Success | 10.0 / 10.1 cm, in front of the leg | Backward by 13 / 11 cm, off a change to the double leg; the attacker is 58 / 55 cm in front of his hips |
| High single scrap, Fail | 32 cm | No |

Nobody trips the standing leg, and the attacker is never on the side of the buttocks. Ruling: `noBackTrip: true`.

## 3. Double Arm Bar

The smallest distance between the attacker's hands while both are behind the defender's back:

| Clip | Distance |
| --- | --- |
| Double arm bar and Double arm bar, turned late (Success) | 28.6 / 27.4 cm |
| Legs-in to double bar arm (Success) | 26.7 / 26.1 cm |
| Double Arm Bar Near Fall 2, 3, 4 Points and Fall | 73 to 79 cm |

The hands never meet behind the back. (In the Fail of the late turn the hands are 9 cm apart, locked at the waist of
the standing defender, which is the ordinary rear lock.) Ruling: `noHandsLocked: true`.

## 4. Front headlock and chancery grips

**The arm.** In every clip the second hand takes the arm while the first holds the head or neck
(`headlockWithArm: true`).

| Technique | Hold on the head | Hold on the arm |
| --- | --- | --- |
| Front headlock: Go Behind, Head Chancery, Head Chancery Right; Chancery: Drive, Body Lock, Missed lock stalemate | Right arm round the head or neck | Left hand or arm on the upper arm (chop, hook under the arm, post on the shoulder) |
| Snap-down to front headlock | Right arm round the head | Left hand on the forearm, then inside on the biceps |
| Head chancery (tie) | Right arm over the back of the head, hand at the far jaw | Left hand on the forearm, the triceps, the elbow |
| Head and arm; Back-step throw | Right arm around the head | Left hand on the forearm, then pulling the wrist across the chest: below the elbow |

**The throat.** Measured: the distance between the forearm of the holding arm and a point 5 cm in front of the middle
of the neck, and the longest time it stays within 6 cm on that side.

| Technique | Nearest | Longest within 6 cm | Ruling |
| --- | --- | --- | --- |
| Front headlock, go behind | 9.5 / 10.4 cm | 0 | Clear |
| Snap-down to front headlock | 10.4 / 10.0 cm | 0 | Clear |
| Chancery body lock; Chancery missed lock, stalemate | 6.9 to 9.3 cm | 0 | Clear |
| Head and arm (Success) | 1.1 / 2.0 cm | 0.07 / 0.05 s, as the arm goes round | Clear |
| Back-step throw (Success) | 3.4 / 3.7 cm | 0.02 s | Clear |
| Front headlock to head chancery (Success) | 4.0 / 3.2 cm | 0.80 / 0.95 s, "hand under the chin" | Open |
| Front headlock, head chancery right | 4.5 / 4.3 cm | 0.77 / 0.82 s, "hand deeper under the chin" | Open |
| Head chancery, drive the opponent | 2.6 / 3.0 cm | 0.23 / 0.35 s (Success), 0.13 / 0.52 s (Fail) | Open |
| Head chancery (tie, Success) | 3.3 / 3.8 cm | 0.10 / 0.80 s, "hand at the far jaw" | Open |
| Cross throat to pinfall | 0.6 / 0.5 cm | 0.63 s (Success), 0.27 / 0.25 s (Fail), "forearm under the jaw line" | Open |

## 5. Other findings

**Throws that let go before the landing (5.6.1, 5.6.3).** A lift or throw is legal in folkstyle only when the
opponent is returned under control. Measured: a hand of the thrower holds the opponent on the frame he lands. 24
lifts, throws and trips pass. Two do not:

| Clip | Last hold ends | Landing | Next hold |
| --- | --- | --- | --- |
| Back-step throw, Success | 0.68 s (the arm round the head) | 0.87 s | 1.08 s |
| Whizzer hip-over (the counter to a single leg), Success | 0.77 s (the whizzer) | 0.97 s | 1.07 s |

**A hand on the face (5.6.12).** The rule forbids a hand on the eyes, nose or mouth. These grips are named so in
the clips:

| Clip | Grip | Time |
| --- | --- | --- |
| Escape far arm bar, and its scramble | The escaper's "left hand pushing the face away" | 1.2 s |
| Tilt Near Fall 2 Points; Tilt Fall | The held wrestler's "right hand pushing the face" | 0.37 s; 0.17 s |

Crossfaces (legal unless forceful, 5.3) are in: Crossface tilt, Far-side cradle and its late version, the Fail of Turn
in, the Fail of the Knee-drop single.

**Greco-Roman.** 98 of the 253 techniques are off: the leg attacks, the holds on a leg (cradles, tilts with the thigh
hook, the Turk, the spladle, the Peterson, the switch, the lace), the leg rides, and every clip that starts from a
position only those reach. Par terre (16 techniques) is off in folkstyle. Freestyle allows everything.

## Questions

Each has a default, which is what the data holds now.

1. **The five open head holds** (the two front headlock chanceries, the chancery drive, the head chancery tie, the
   cross throat). Is the forearm on the chin and jaw (legal), or does the clip need the hand moved off the front of
   the neck? Default: legal, marked open (`noChoke: null`).
2. **Back-step throw and Whizzer hip-over.** Should the thrower keep his hold through the landing (a change of two
   keys in each spec), or do they stay out of folkstyle? Default: out of folkstyle until the clips change. The
   Back-step was approved as it is on 2026-12-04, with the release.
3. **The hand on the face.** Should the hand move to the forehead, the jaw or the shoulder in those four clips?
   Default: left as they are, marked open (`handsOffFace: null`), still on in folkstyle.
4. **Trips in Greco-Roman.** UWW forbids tripping and the active use of the legs there. `TODO.md` 2.6 lists the body
   lock inside trip and the foot sweep as legal in all three rulesets. Default: all trips stay on in Greco-Roman
   (Body lock inside trip, Foot sweep and its scrap, Inside trip, Outside trip, Back heel trip, and their scraps).
5. **Snap-down double in Greco-Roman.** `TODO.md` 2.6 lists it with the upper-body entries, but the clip takes both
   legs. Default: off in Greco-Roman.
6. **Leg holds from the mat in Greco-Roman.** The switch (it levers on the thigh), the Peterson roll, the tilts with
   the thigh hook and the High leg back (it answers a hold on the ankle) are off there by the rule against holds
   below the hips. Default: off.

## To measure again

After a clip changes:

1. `node tools/branch.mjs index` (the measured checks follow the clips).
2. `node tools/legality_review.mjs --only <Technique>` and correct `REVIEWED` in `tools/clip_meta.mjs`.
3. `node tools/branch.mjs index` again.
