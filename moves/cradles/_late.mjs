// Helper of the late turns that end in a sit-roll (FarsideCradleLate, NearsideCradleLate, TurkLate). Files that start with
// "_" are not specs.
// sitRollB(): B, with both hands clamped on one of A's forearms, swings the hips out onto his right hip and rolls onto his
// right side toward the far side; he stays low the whole time and never comes up tall.
// tailKeys(): the end that the two late cradles share. A has been dragged over the top: he turns over onto his back while
// B rolls out from under him to the far side, B comes up on the elbow and swings the chest across (exposure: NEARFALL with
// A on the back), A bridges and turns away onto the belly, pushes up to the base, and B follows round to his left side and
// rides him: TOP with the roles exchanged (A on hands and knees facing -x, B on his left side).
// tailKeysBehind(): the end of the late Turk. A does not stay on his back: he turns straight on to the belly, and B comes up
// behind him out of the roll and takes the ride from the side, without going over the chest.
// Limbs are given in pair space (mat() of moves/throws/poses.mjs) so planted hands, knees and feet stay where they are.
import { O, rot180 } from '../../tools/dsl.mjs';
import { PA, PB, state } from '../../tools/poses_base.mjs';
import { mat } from '../throws/poses.mjs';

export const [XT_A, XT_B] = state('TOP', true);
/** NEARFALL with the roles exchanged: A on the back (head toward -x), B chest to chest from A's right side. */
export const [NFX_A, NFX_B] = [rot180(PB), rot180(PA)];

// ---------------------------------------------------------------- B's sit-out and roll
const B_EL = { eR: [-0.4, -0.9, -0.2], eL: [0.3, 0.9, -0.2] };
/** B's sit-roll with both hands on A's trapped forearm (`trap` and `clamp` are the two grips). He stays low the whole time:
 *  HIP: the hips drop out to the right, onto the right hip, the torso still low over the knees and turning;
 *  SIDE: rolled onto the right side, knees tucked, chin down, sliding out from under A. */
export function sitRollB(trap, clamp) {
  const HIP = mat({ base: [14, -10], yaw: 6, pel: [0, 0, 26], pitch: 74, twist: 40, spine: 34, head: 16, hyaw: -10, hR: trap, hL: clamp, ...B_EL,
    kL: [1, 0.3, 0.1], kR: [1, -0.2, 0.6], fpL: -40, fpR: -30 }, { fL: [-16, 2, 18, 0], fR: [-6, -24, 22, 0] });
  const SIDE = mat({ base: [6, -22], yaw: 6, pel: [0, 0, 26], pitch: 86, twist: 92, spine: 36, head: 24, hR: trap, hL: clamp, ...B_EL,
    kL: [1, 0.5, 0.4], kR: [0.2, -0.2, 1], fpL: -30, fpR: -30 }, { fL: [-40, -46, 20, 0], fR: [-30, -48, 26, 0] });
  return { HIP, SIDE };
}

// ---------------------------------------------------------------- A
// over the top of B's shoulder, turning onto the back
const A_OVER = mat({ base: [-2, 10], yaw: 205, pel: [0, 0, 32], pitch: 80, twist: 120, spine: 8, head: 4, eL: [0, 0.6, 0.8], eR: [0, -0.6, 0.8],
  kL: [-0.3, 0.6, 0.8], kR: [-0.3, -0.2, 1] }, { hL: [-24, -10, 38], hR: [-40, -14, 24], fL: [40, 2, 34, 30], fR: [34, 26, 24, 40] });
// on the back
const A_BACK = mat({ ...NFX_A, base: [1, 2], yaw: 186, pel: [0, 0, 18], twist: 172, spine: -2, head: 8, eR: [0.2, -1, 0.2] }, { hR: [0, -30, 14], fL: [44, -18, 16, 6], fR: [44, 22, 16, 6] });
// bridging, the hips up and turning away from B toward the left side
const A_BRIDGE = mat({ ...NFX_A, base: [-4, 9], yaw: 186, pel: [0, 0, 27], pitch: 74, twist: 210, spine: -18, head: -12, kL: [-0.3, 0.2, 1], kR: [-0.2, 0.6, 0.8] },
  { hL: [-54, 52, 9], hR: [10, -22, 12], fL: [38, -16, 15, 6], fR: [34, 24, 15, 20] });
// on the left side, the forearm along the mat in front, the knees coming under
const A_TURN = mat({ base: [-10, 5], yaw: 184, pel: [0, 0, 32], pitch: 84, twist: 285, spine: 4, head: -6, kL: [0.6, -0.2, 0.6], kR: [0.3, 0.3, -0.9], fpL: -40, fpR: -40,
  eL: [0, -0.2, 1], eR: [-0.4, 0.8, 0.2] }, { hL: [-66, -4, 18], hR: [-62, 34, 10], fL: [50, -14, 20, 150], fR: [46, 20, 18, 160] });
// on the belly, pushing up
const A_PUSH = mat({ base: [-16, 3], yaw: 182, pel: [0, 0, 44], pitch: 86, twist: 360, spine: -2, head: -18, kL: [1, 0.2, -0.3], kR: [1, -0.2, -0.3], fpL: -70, fpR: -70,
  eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1] }, { hL: [-78, -22, 9], hR: [-76, 24, 9], fL: [20, -16, 16, 182], fR: [18, 18, 16, 182] });
// on the base, B's weight on the back
const A_BASE = mat({ ...XT_A, pel: [0, 0, 47], pitch: 86, spine: 0, head: -22 }, { hL: [-82, -22, 9], hR: [-82, 22, 9], fL: [14, -16, 15, 180], fR: [14, 16, 15, 180] });

// ---------------------------------------------------------------- B
// rolled out from under to the far side: on the right side, up on the forearm, knees bent, facing A
const B_UNDER = mat({ base: [-2, -46], yaw: 4, pel: [0, 0, 30], pitch: 80, twist: 84, spine: 18, head: 6, fpL: -20, fpR: -20, kL: [0.6, 0.3, 0.8], kR: [0.6, 0, 0.8],
  eL: [0.3, 0.5, 0.8], eR: [-0.6, -0.4, 0.6] }, { hL: [26, -26, 30], hR: [36, -56, 12], fL: [-70, -52, 22, 0], fR: [-70, -64, 17, 0] });
// up on the right elbow and the knees, swinging the chest across
const B_ELBOW = mat({ base: [-16, -58], yaw: 80, pel: [0, 0, 50], pitch: 66, twist: 30, spine: 12, head: -20, fpL: -50, fpR: -50, kL: [1, 0.3, -0.3], kR: [1, -0.3, -0.1] },
  { hL: [-36, -22, 40], hR: [6, -44, 12], fL: [-30, -88, 18, 80], fR: [-6, -92, 20, 80] });
// chest to chest across A (exposure): the position NEARFALL with the roles exchanged
const B_TOP = NFX_B;
// riding the bridge
const B_RIDE = mat({ ...NFX_B, base: [-30, -60], yaw: 106, pel: [-2, 0, 47], pitch: 70, head: -24, eL: [-0.4, 0.6, 0.6], eR: [0.4, -0.6, 0.6] },
  { hL: [-70, -20, 9], hR: [-6, -26, 9], fL: [-26, -110, 16, 106], fR: [-4, -114, 16, 106] });
// A turns away: B comes up on the knees and slides round to his back, chest on the near side
const B_FOLLOW = mat({ base: [-20, -40], yaw: 128, pel: [0, 0, 46], pitch: 66, spine: 16, head: -26, fpL: -60, fpR: -60, kL: [1, 0.3, -0.6], kR: [1, -0.3, -0.6],
  hL: O('spine_03', [6, 8, 8], { name: 'Left hand on the back' }), hR: O('spine_01', [-2, 4, 14], { name: 'Right hand on the hips' }) },
  { fL: [-20, -84, 16, 128], fR: [4, -72, 16, 128] });
// on the near side, the right arm going round the waist
const B_HIP = mat({ base: [-6, -28], yaw: 148, pel: [0, 0, 51], pitch: 64, spine: 18, head: -30, fpL: -40, fpR: -65, kL: [0.8, 0.5, -0.4], kR: [1, -0.2, -0.6],
  hL: O('spine_03', [2, -6, 12], { name: 'Left hand on the back' }), hR: O('spine_01', [-2, 16, 6], { name: 'Right arm round the waist' }) },
  { fL: [-6, -62, 15, 150], fR: [26, -40, 16, 150] });
// the ride: the hands settle on the waist and the arm; the position's own grips are taken on the last key, where A is in it
const B_RIDE2 = mat({ ...XT_B, pel: [0, 0, 53], pitch: 64, head: -32, hL: O('upperarm_l', [-4, -2, -11], { name: 'Left hand on the arm' }),
  hR: O('spine_01', [-8, 12, -6], { name: 'Right arm round the waist' }) }, { fL: [-7, -48, 14, 166], fR: [42, -25, 15, 166] });
// (late Turk) out of the roll onto the knees beside A's back, the hands going to him
const B_KNEES = mat({ base: [-12, -50], yaw: 150, pel: [0, 0, 46], pitch: 60, spine: 18, head: -24, fpL: -50, fpR: -50, kL: [1, 0.3, -0.4], kR: [1, -0.3, -0.4],
  eL: [-0.6, 0.6, -0.2], eR: [-0.6, -0.6, -0.2], hL: O('spine_03', [6, -12, 10], { name: 'Left hand on the back' }), hR: O('spine_01', [2, -14, 10], { name: 'Right hand on the hip' }) },
  { fL: [6, -80, 17, 150], fR: [22, -60, 17, 150] });
// (late Turk) pushing up out of the roll onto the hands and knees, turning toward A
const B_RISE = mat({ base: [-6, -50], yaw: 70, pel: [0, 0, 46], pitch: 84, twist: 24, spine: 16, head: -18, fpL: -45, fpR: -45, kL: [1, 0.3, -0.1], kR: [1, -0.3, 0],
  eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1], hL: O('pelvis', [0, -12, 12], { name: 'Left hand on the hip' }) }, { hR: [22, -22, 10], fL: [-28, -86, 18, 70], fR: [-8, -90, 18, 70] });

/** Frames of the cradles' tail after T0, the frame on which A is going over the top. */
export const TAIL = [0, 4, 8, 13, 19, 25, 32, 40];
/** The cradles' tail from frame t0: [[frame, poseA, poseB, options], ...]. */
export function tailKeys(t0) {
  const f = TAIL.map(d => t0 + d);
  return [
    [f[0], A_OVER, B_UNDER],
    [f[1], A_BACK, B_ELBOW, { easeA: 'out' }],
    [f[2], NFX_A, B_TOP, { easeB: 'out' }],
    [f[3], A_BRIDGE, B_RIDE, { easeA: 'out' }],
    [f[4], A_TURN, B_FOLLOW],
    [f[5], A_PUSH, B_HIP],
    [f[6], A_BASE, B_RIDE2, { easeA: 'out' }],
    [f[7], XT_A, XT_B, { ease: 'out' }],
  ];
}
/** Event marks of the cradles' tail. */
export const tailMarks = t0 => [[t0 + TAIL[2], 'Exposure'], [t0 + TAIL[3], 'Bridge'], [t0 + TAIL[6], 'Control']];

/** Frames of the late Turk's tail after T0. */
export const TAIL_BEHIND = [0, 4, 9, 15, 22, 30];
/** The late Turk's tail from frame t0: A turns straight on to the belly, B comes up behind him into the ride. */
export function tailKeysBehind(t0) {
  const f = TAIL_BEHIND.map(d => t0 + d);
  return [
    [f[0], A_OVER, B_UNDER],
    [f[1], A_BACK, B_RISE, { easeA: 'out' }],
    [f[1] + 3, null, B_KNEES],
    [f[2], A_TURN, B_FOLLOW],
    [f[3], A_PUSH, B_HIP],
    [f[4], A_BASE, B_RIDE2, { easeA: 'out' }],
    [f[5], XT_A, XT_B, { ease: 'out' }],
  ];
}
/** Event marks of the late Turk's tail. */
export const tailMarksBehind = t0 => [[t0 + TAIL_BEHIND[1], 'Over'], [t0 + TAIL_BEHIND[2], 'Behind'], [t0 + TAIL_BEHIND[4], 'Control']];
