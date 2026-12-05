// Pummel hold (loop): the hold clip of the Pummeling Series. From OVER_UNDER, chest to chest, the wrestlers pummel:
// A swims the overhook (left) arm inside for the underhook, B's underhook is pried off and comes over the top, B answers
// with the same swim; the chests come apart for the swim, the heads go back and across, and each wrestler steps the
// left foot back level with the right one. The over-under has changed sides (OVER_UNDER_LEFT, here with the feet
// square). Then B swims the right arm back inside and A answers, each steps the left foot back up, and both are in
// OVER_UNDER again. The second exchange is the mirror image of the first with the roles exchanged, so the clip ends
// exactly on its first pose and loops.
// Calmed 2026-12-03 (no driving in and giving back before and after each swim: only the two swims and their steps).
// Two steps per wrestler (2026-12-03, at most three): the right foot stays on its mark for the whole loop.
import { single } from '../../tools/dsl.mjs';
import { X, DX, OU_A, OU_B } from '../ties/poses.mjs';
import { pair } from '../starts/poses.mjs';
import { OUL_A, mirrorN, asB, PUMMEL_GRIPS as G } from './poses.mjs';

const HALF = 36;
// mat marks of the feet (written for the A place): the stance of OVER_UNDER and the switched stance of OVER_UNDER_LEFT
const FL0 = [-29, 12], FL1 = [-50, 28], FR1 = [-29, -12];      // the right foot starts on [-50, -28] (OU_A's own key)
const FR0 = [-50, -28];                                         // ... and stays there (see plantR)
const STEP_R = [-40, -21, 21], STEP_L = [-39, 21, 21];          // the stepping foot on its middle key
const UNDER = [0.2, -0.6, -0.8], OVER = [0, -0.9, 0.2], LIFT = [0, -0.9, 0.3], KNIFE = [0.1, 0.5, -0.9];   // elbows (right-arm form)
const L = e => [e[0], -e[1], e[2]];

// One exchange written for the A place, right underhook -> left underhook. Two versions: the wrestler who starts the
// exchange (FIRST) and the wrestler who answers (ANSWER); each is [frame, pose].
// ---- FIRST: the left hand leaves the elbow, knifes down past the own ribs and up under the arm; the right underhook
// slides down to the lat as the chests come apart
const FIRST = [
  [0, OU_A],
  [12, X({ base: [-32, -10], pel: [0, 0, 76], pitch: 19, spine: 13, stw: 3, head: -16, hyaw: 10, hR: G.shallowR, eR: UNDER, eL: KNIFE },
    { fL: FL0, fR: STEP_R, hL: [-11, 13, 101] })],
  // up and back: the hand is under the arm (the right foot written here is the mirrored step of the second half)
  [15, X({ base: [-35, -11], pel: [0, 0, 76.5], pitch: 15, spine: 9, stw: -2, head: -18, hyaw: 14, htilt: 8, hR: G.shallowR, eR: UNDER, eL: KNIFE },
    { fL: FL0, fR: FR1, hL: [4, 24, 103] })],
  // the head crosses, cheek past cheek; the opponent's swim lifts the right arm off the back and over the top
  [18, X({ base: [-36.5, 0], pel: [0, 0, 76.5], pitch: 15, spine: 9, stw: -5, head: -20, hyaw: 18, hL: G.shallowL, eL: L(UNDER), eR: LIFT, shR: 10 },
    { fL: FL0, fR: FR1, hR: [10, -36, 110] })],
  [21, X({ base: [-34, 10], pel: [0, 0, 76.5], pitch: 16, spine: 10, stw: -6, head: -18, hyaw: 6, htilt: -8, hL: G.shallowL, eL: L(UNDER), eR: OVER, shR: 6 },
    { fL: STEP_L, fR: FR1, hR: [6, -35, 105] })],
  // back in on the other side: left underhook deep, right hand on the elbow, left foot back
  [25, X({ base: [-32, 10.5], pel: [0, 0, 76], pitch: 21, spine: 15, stw: -8, head: -15, hyaw: -8, htilt: -8, hL: G.underL1, hR: G.overR1, eL: L(UNDER), eR: OVER },
    { fL: FL1, fR: FR1 })],
  [HALF, OUL_A],
];
// ---- ANSWER: the underhook is pried off and goes over the top, then the left arm swims in turn
const ANSWER = [
  [0, OU_A],
  [13, X({ base: [-32, -10], pel: [0, 0, 76], pitch: 20, spine: 14, stw: 6, head: -16, hyaw: 10, hR: G.shallowR, hL: G.overL, eR: UNDER, eL: L(OVER) },
    { fL: FL0, fR: STEP_R })],
  // the right arm is lifted off the back; the left hand starts its own swim
  [16, X({ base: [-35, -11], pel: [0, 0, 76.5], pitch: 15, spine: 9, stw: 2, head: -18, hyaw: 14, htilt: 8, eR: LIFT, shR: 10, eL: KNIFE },
    { fL: FL0, fR: FR1, hR: [10, -36, 110], hL: [-11, 13, 101] })],
  [19, X({ base: [-36.5, 0], pel: [0, 0, 76.5], pitch: 15, spine: 9, stw: -4, head: -20, hyaw: 18, eR: OVER, shR: 6, eL: KNIFE },
    { fL: FL0, fR: FR1, hR: [4, -33, 108], hL: [4, 24, 103] })],
  [22, X({ base: [-34, 10], pel: [0, 0, 76.5], pitch: 16, spine: 10, stw: -6, head: -18, hyaw: 6, htilt: -8, hL: G.shallowL, hR: G.overR1, eL: L(UNDER), eR: OVER },
    { fL: STEP_L, fR: FR1 })],
  [26, X({ base: [-32, 10.5], pel: [0, 0, 76], pitch: 21, spine: 15, stw: -8, head: -15, hyaw: -8, htilt: -8, hL: G.underL1, hR: G.overR1, eL: L(UNDER), eR: OVER },
    { fL: FL1, fR: FR1 })],
  [HALF, OUL_A],
];

// first half: A starts, B answers. Second half: the mirror image with the roles exchanged (B starts, A answers).
const second = list => list.slice(1).map(([f, p]) => [f + HALF, mirrorN(p)]);
// The right foot stays on FR0 all through the loop (2026-12-03: at most three steps). Of the feet written above only
// the left foot's step back (first half) and, mirrored, the right foot's step up as the left foot's step back up
// (second half) remain: two steps per wrestler.
const plantR = list => list.map(([f, p], i) => [f, i ? DX(p, {}, { fR: FR0 }) : p]);
const A = plantR([...FIRST, ...second(ANSWER)]);
const B = plantR([...ANSWER, ...second(FIRST)]).map(([f, p]) => [f, asB(p)]);
B[0][1] = OU_B; A[A.length - 1][1] = OU_A; B[B.length - 1][1] = OU_B;      // the last pose is the first pose
// A's left hand on B's elbow (the run before the last key) fades out over 60 frames, so that OU_A's grip on the same elbow
// takes over while it still holds (2026-12-04). tools/dsl.mjs keys A's grips on B's forearm 23 cm off (it places A's hands
// before B's arms are known); while neither grip held fully, the hand went toward that place, 5 cm per frame before the
// end of the loop.
for (const k of A) if (k[0] > HALF && k[0] < A[A.length - 1][0] && k[1].hL && k[1].hL.on === 'lowerarm_r') k[1] = { ...k[1], hL: { ...k[1].hL, blendOut: 60 } };

export default single({
  id: 'PummelHold', name: 'Pummel hold (loop)', from: 'OVER_UNDER', to: 'OVER_UNDER',
  keys: pair(A, B),
  marks: [[12, 'Swim', 'event'], [HALF + 12, 'Swim', 'event']],
});
