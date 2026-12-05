// Switch (right): A pivots on the inside foot and sits out to the right hip with the back on B's right shoulder,
// then reaches the right arm back over B's arm to the inside of B's right thigh; B hangs on to the waist.
// Follow-through: A kicks the hips away so the lever drives B's shoulder to the mat, and swings behind for the reversal.
// Defense: B sprawls the thigh out of reach, brings the knee back under and follows the hips; A is covered and goes back
// to the base.
// Calmed 2026-12-03 (defense only: B's left foot no longer steps out and back, and his hips overshoot the ride less and
// do not rise above the ride and drop again).
// Setup and follow-through are unchanged: moves/tilts/TiltLate.mjs plays them with the roles exchanged.
import { move, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { W, A0, B0, BOT_A, RIDE_B, spinPair } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const WAIST = O('spine_01', [-8, 13, -8]), ELBOW = O('upperarm_l', [-4, -2, -14]);
const WAIST2 = O('spine_01', [10, -2, 6], { name: 'Right arm around the waist' });
const CROTCH = O('thigh_r', [-6, 6, -8], { name: 'Right hand inside the right thigh' });
const PIN = O('hand_r', [0, 2, 3], { name: 'Left hand pins the wrist to the waist' });
// A's top grips while the pair is still turning: OA's own offsets turned back to where B is when they start
const TOP_R = O('spine_01', [-11.4, -10.2, -8], { name: 'Right arm around the waist' }), TOP_L = O('upperarm_l', [4.4, 0.5, -14], { name: 'Left hand on the arm' });

// ---- setup
// weight on the left hand, the inside (left) foot posts under the hips, the right hand leaves the mat
const A_SHIFT = W(A0, { base: [-23, 3], pel: [0, 0, 50], pitch: 92, spine: 4, head: -20, wfL: [-2, -22, 14], fpL: 0, wfyL: 195, kL: [1, 0.5, 0.2], hR: [44, -16, 24], wfR: [10, 18, 14], fpR: -40 });
const B_LOAD = W(B0, { base: [4, -21], pel: [0, 0, 60], pitch: 60, spine: 18, head: -36, hR: WAIST, hL: ELBOW });
// the right leg slides through, the hips drop toward the right hip and turn away from B
const A_SLIDE = W(A_SHIFT, { base: [-32, 16], yaw: 135, pel: [0, 0, 32], pitch: 34, roll: 14, spine: 20, head: -14, hL: [36, 26, 30], hR: [30, -24, 40], wfR: [-40, 50, 14], fpR: 10, wfyR: 100, kR: [0.8, -0.4, 0.5],
  wfL: [-34, 4, 20], fpL: -20, wfyL: 150, kL: [0.8, 0.5, 0.4] });
const B_HANG = W(B0, { base: [3, -21], yaw: 164, pel: [0, 0, 54], pitch: 66, spine: 18, head: -34, hR: O('spine_01', [0, 12, 2], { name: 'Right arm slides around the hip' }), hL: [50, 24, 30] });
// boundary: seated on the right hip, back on B's shoulder, right arm over B's arm and hooked inside the thigh
const A_SWITCH = W(A_SLIDE, { base: [-40, 31], yaw: 70, pel: [0, 0, 20], pitch: -20, roll: 10, spine: 22, head: -8, hyaw: -30, hR: CROTCH, hL: PIN, wfL: [-62, 56, 14], fpL: 0, wfyL: 110, kL: [0.3, 0.4, 1],
  wfR: [-28, 78, 13], fpR: 25, wfyR: 80, kR: [0.3, -0.2, 1] });
const B_PULLED = W(B0, { base: [4, -22], yaw: 164, pel: [0, 0, 49], pitch: 74, spine: 16, head: -30, hR: WAIST2, whL: [-52, -36, 9] });

// ---- follow-through
// hips kicked away: A drives back over the trapped arm, B's right shoulder is levered to the mat
const A_KICK = W(A_SWITCH, { base: [-30, 26], yaw: 50, pel: [0, 0, 30], pitch: -22, roll: 6, spine: 16, head: 0, hyaw: -30, hL: [14, 30, 46] });
// the hook comes out as B goes flat; A turns over the top of him, right arm swinging high over the back
const A_SWING = W(A_KICK, { base: [-25, 16], yaw: 28, pel: [0, 0, 40], pitch: 14, roll: 0, spine: 16, head: -16, hyaw: -10, hR: [34, -14, 62], hL: [30, 24, 50], wfL: [-56, 44, 16], fpL: -30, wfyL: 60, kL: [0.8, 0.5, 0.2],
  wfR: [-30, 60, 13], fpR: -40, wfyR: 40, kR: [1, -0.2, 0.2] });
const B_DOWN1 = D(OB, { base: [6, -18], yaw: 200, pel: [0, 0, 42], pitch: 88, roll: 14, spine: 6, head: -16, hyaw: 25, hL: [56, 28, 9], hR: WAIST2 });
// A comes over the top of the hips with the right arm around the waist; the legs swing around behind
const A_COVER = W(A_KICK, { base: [-15, 7], yaw: 8, pel: [0, 0, 48], pitch: 52, roll: 0, spine: 14, head: -30, hyaw: 0, hR: TOP_R, hL: [40, 22, 40],
  wfL: [-50, 22, 12], fpL: -70, wfyL: 10, kL: [1, 0.2, -0.8], wfR: [-48, -14, 13], fpR: -50, wfyR: 0, kR: [1, -0.3, -0.5] });
const B_DOWN2 = D(OB, { base: [12, -12], yaw: 280, pel: [0, 0, 34], pitch: 88, roll: 6, spine: 0, head: -20, hL: [58, 24, 9], hR: [58, -24, 9] });
// behind: the pair is still turning as B bases up under the new top man
const [aBehind, B_BASE] = spinPair(D(OA, { pel: [0, 0, 50], pitch: 66, head: -34 }), D(OB, { pel: [0, 0, 38], pitch: 88, hL: [56, 26, 8], hR: [58, -24, 8] }), -20, [18, -5]);
const [aRide, B_UP] = spinPair(D(OA, { pel: [0, 0, 52], pitch: 64 }), D(OB, { pel: [0, 0, 43], pitch: 86 }), -5, [21, -1]);
const A_BEHIND = D(aBehind, { hR: TOP_R, hL: TOP_L }), A_RIDE = D(aRide, { hR: TOP_R, hL: TOP_L });

// ---- defense
// B sprawls the right leg back out of the hook and sinks his chest on A's shoulder; the hand finds nothing
const A_MISS = W(A_SWITCH, { base: [-38, 30], yaw: 66, pel: [0, 0, 21], pitch: -12, roll: 6, spine: 24, head: -6, hyaw: -30, whR: [-8, 0, 36], hL: [22, 28, 30] });
const B_STEP = W(B0, { base: [14, -24], yaw: 158, pel: [0, 0, 44], pitch: 78, spine: 14, head: -32, hR: WAIST2, whL: [-48, -38, 9], wfR: [62, -16, 12], fpR: -60, kR: [0.5, -0.2, -0.9] });
// B brings the sprawled knee back under and follows the hips; A is pushed off the hip and has to put the hands down
const A_TURNBACK = W(A_SWITCH, { base: [-36, 20], yaw: 124, pel: [0, 0, 31], pitch: 62, roll: 0, spine: 10, head: -20, hyaw: 0, hL: [46, 22, 10], hR: [46, -18, 10], wfL: [-22, -2, 13], fpL: -40, wfyL: 150, kL: [1, 0.4, -0.2],
  wfR: [-10, 36, 13], fpR: -60, wfyR: 120, kR: [1, -0.3, -0.6] });
const B_BEHIND = W(B0, { base: [0, -14], yaw: 152, pel: [0, 0, 55], pitch: 56, spine: 18, head: -36, hR: O('spine_01', [-2, 12, -2], { name: 'Right arm around the waist' }), hL: [46, 22, 40], wfR: [38, -10, 11] });
const A_REBASE = W(A0, { base: [-26, 4], yaw: 174, pel: [0, 0, 42], pitch: 82, spine: 2, head: -22 });
const B_COVER = W(B0, { base: [4, -18], yaw: 164, pel: [0, 0, 56], pitch: 60, hL: ELBOW, hR: WAIST });

export default liftToes(move({
  id: 'Reversal', name: 'Switch', side: 'R', from: 'TOP (A bottom)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 17, mode: 'avg', ease: 'inout' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, BOT_A, RIDE_B],
    // (start, 2026-12-04: A's first key starts slower off frame 0; the female right elbow moved 2.5 cm on the first frame)
    [4, A_SHIFT, B_LOAD, { easeA: [0.55, 0, 0.6, 1] }],
    [8, A_SLIDE, B_HANG],
    [13, A_SWITCH, B_PULLED, { easeA: 'out' }],
  ],
  success: [
    [19, A_KICK, B_DOWN1, { easeA: 'inout', easeB: 'out' }],
    [22, A_SWING, null],
    [26, A_COVER, B_DOWN2],
    [33, A_BEHIND, B_BASE],
    [40, A_RIDE, B_UP],
    [46, OA, OB, { ease: 'out' }],
  ],
  defense: [
    [18, A_MISS, B_STEP, { easeB: 'out' }],
    [24, A_TURNBACK, B_BEHIND],
    [31, A_REBASE, B_COVER],
    [37, BOT_A, RIDE_B, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[19, 'Hips kicked away'], [26, 'Behind'], [33, 'Reversal']], defense: [[18, 'Thigh pulled away'], [24, 'Hips followed']] },
}));
