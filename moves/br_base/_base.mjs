// Key lists shared by the specs of br_base (files that start with "_" are not specs).
//   fromNearfall()  the whole clip for a hold that has the bodies of NEARFALL (PA across PB): the near fall itself and
//                   the arm bars, which differ in B's arms only
//   tail()          the second half of every clip: B flat on the stomach, the knees drawn under, the hips up, OB; A from
//                   the chest on B's back round behind the hips into the ride, OA
// Frames are those of the specs (30 per second).
import { OA, OB, D, M, step, follow, build, PA_FL, PA_FR, A_FL1, A_FR1, OA_FL, OA_FR, AWAY, FLAT, HALF, POSTED, ON_BACK, ON_HIP, NEAR_ARM, WAIST } from './poses.mjs';

// A's hands while he follows: each stays on its place of B's body and is carried round with it (a grip keeps the offset
// of its first key): the left hand on the back and then on the near arm, the right hand over the hip and then round the waist
export const BACK = ON_BACK([4, 7, -6]), HIP = ON_HIP([-2, 2, 14]), ARM = NEAR_ARM([-8, 6, 6]), ROUND = WAIST([6, -13, -4]);

/**
 * The build and the going behind. B is flat on the stomach on frame `t` and on OB on t + 26; A is on OA on t + 30; both
 * hold to t + 40 (the last key, reseated).
 *   fol       A's blend from his hold pose to OA (followFrom(...) of poses.mjs); fl1 / fr1: his toes half way round
 *   at        B's place [x, y] on the four stages of the build (flat, knees coming under twice, hips up)
 *   stage     fields added to B's pose on each of the four stages; a45: fields added to A's first key
 * Returns { keys, keep (B's stages, kept from the thinning of the builder), base, control, end }.
 */
export function tail(t, { fol = follow, fl1 = A_FL1, fr1 = A_FR1, at = [[20, -2], [22, 0], [22, 0], [22, 0]], stage = [{}, {}, {}, {}], a45 = {} } = {}) {
  return {
    keys: [
      // belly down, the arms where the turn left them; A's chest is on the back, the left hand takes the near arm
      [t, null, build(0, { base: at[0], yaw: 1, pitch: 88, twist: -10, spine: -4, head: -14, ...FLAT, ...stage[0] })],
      [t + 2, fol(0.45, { pel: [0, 0, 36], pitch: 75, kR: [0.3, -0.8, -0.5], hL: ARM, hR: HIP, ...a45 }, { fL: fl1, fR: fr1 }), null],
      // the knees come under and the hips rise with A on them: one rise; A's arm goes round the waist and he steps behind
      [t + 6, null, build(1, { base: at[1], pitch: 89, spine: -2, head: -20, ...HALF, ...stage[1] })],
      [t + 8, fol(0.62, { pel: [0, 0, 42], pitch: 71, hL: ARM, hR: ROUND }, { fL: step(fl1, OA_FL), fR: fr1 }), null],
      [t + 13, null, build(2, { base: at[2], pitch: 88, head: -24, ...POSTED, ...stage[2] })],
      [t + 14, fol(0.8, { pel: [0, 0, 48], pitch: 67, fpR: -65, kR: [0.6, -0.4, -0.7], hL: ARM, hR: ROUND }, { fL: OA_FL, fR: fr1 }), null],
      [t + 19, null, build(3, { base: at[3], pitch: 86, head: -27, ...POSTED, ...stage[3] })],
      [t + 21, fol(0.92, { pel: [0, 0, 52], pitch: 64, fpR: -60, hL: ARM, hR: ROUND }, { fL: OA_FL, fR: step(fr1, OA_FR, 7) }), null],
      // one settle into the base and the ride, then both hold
      [t + 26, null, OB, { ease: 'out' }],
      [t + 30, OA, null, { ease: 'out' }],
      [t + 40, OA, OB, { reseat: true }],
    ],
    keep: [t + 6, t + 13, t + 19], base: t + 26, control: t + 30, end: t + 40,
  };
}

const TOES = { fL: PA_FL, fR: PA_FR };                                         // A's toes where NEARFALL has them
const HEELS = { fL: [-44, -20, 14], fR: [-44, 22, 14] };                       // B's heels where NEARFALL has them (pair space)
/**
 * B's turn off the back: his keys on five frames `f` from the hold pose B0 (on the back, twist 180) to the left side and
 * nearly onto the stomach (twist 194, 215, 240, 270, 315), turning away from A over the far (left) shoulder. The near
 * shoulder is off the mat on the first of them; the knees tip over, the far arm goes long on the mat past the head (he
 * rolls over it) and the near arm comes across the chest to the mat.
 *   at / yaw  his place and facing on the five frames (the near fall: he slides 15 cm toward his head)
 *   heels     his heels on the first two frames, mat points in pair space (planted where the hold has them)
 *   arms      { index: fields } added on a frame, where the hold has his arms (or a leg) elsewhere
 * The first key has the default timing (it was 'out'): the turn starts from rest (tools/dsl.mjs START) and runs on into
 * the second key without slowing, so his hands, elbows and knees do not cover most of their way on frames 1 to 3 of the
 * 60 fps clip (the starts of clips, 2026-12-04). A clip whose arm or leg has far to go on the first key gives it a later
 * frame (f[0] 4 or 5).
 */
export function turnB(B0, { f = [3, 8, 12, 17, 22], at = [[0, -1], [1, -4], [4, -5], [10, -7], [15, -5]], yaw = [1, 4, 5, 4, 3], heels = HEELS, arms = {} } = {}) {
  const b = (i, o) => M(B0, { base: at[i], yaw: yaw[i], ...o, ...arms[i] }, i < 2 ? heels : {});
  return [
    [f[0], null, b(0, { pel: [0, 0, 17], twist: 194, head: 2, hyaw: 12, hL: [60, -43, 18], eL: [-0.3, -1, 0.4], hR: [48, 24, 22], eR: [-0.5, 0.8, -0.3] })],
    [f[1], null, b(1, { pel: [0, 0, 18], twist: 215, spine: -4, head: 0, hyaw: 20, hL: [71, -34, 10], eL: [-0.2, -1, 0.5], hR: [48, 10, 30], eR: [-0.7, 0.6, 0],
                        kL: [-0.2, -0.7, 0.7], kR: [-0.2, -0.2, 1] })],
    [f[2], null, b(2, { pel: [0, 0, 19], twist: 240, spine: 0, head: -4, hyaw: 20, hL: [82, -19, 8], eL: [0, -0.5, 0.9], hR: [50, 2, 33], eR: [-1, 0.5, 0.3], ...AWAY.over })],
    // on the left side with the back to A, the top arm over
    [f[3], null, b(3, { pel: [0, 0, 22], twist: 270, spine: 6, head: 0, hyaw: 0, hR: [50, 4, 30], eR: [-1, 0.6, 0.4], hL: [86, -3, 7], eL: [0, -0.3, 1], ...AWAY.side })],
    [f[4], null, b(4, { pel: [0, 0, 20], pitch: 87, twist: 315, spine: 2, head: -8, hyaw: 0, hR: [52, -26, 9], eR: [-0.6, -1, 0.3], hL: [84, 5, 7], eL: [0, 0.3, 1], ...AWAY.tilt, fL: [-75, 22, 17] })],
  ];
}
/** Key rows in the order of their frames (rows of the two wrestlers may share a frame). */
export const byFrame = keys => keys.map((k, i) => [k, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(x => x[0]);

/**
 * From a hold with the bodies of NEARFALL ([A0, B0]: A across B's chest from +y, B on the back with the head toward +x)
 * to TOP in 68 frames. `arms`: B's arm fields on the five frames of his turn (turnB) where the hold has his arms
 * elsewhere (the arm bars). `f0`: the frame of the first key of his turn (3; the double arm bar 4, see turnB).
 * Returns { keys, keep, marks: { release, turn, base, control } }.
 */
export function fromNearfall([A0, B0], arms = {}, f0 = 3) {
  const T = tail(28);
  const keys = byFrame([
    [0, A0, B0],
    // the release: A's chest comes off, the arm slides out from under the head and the hand leaves the thigh
    [3, M(A0, { base: [36, 63], pel: [0, 0, 35], pitch: 75, head: -24 }, { ...TOES, hL: [60, 8, 20], hR: [-10, 12, 28] }), null, { ease: 'out' }],
    ...turnB(B0, { arms, f: [f0, 8, 12, 17, 22] }),
    // A's chest is carried up by the shoulder that comes round; the hands ride on the back and over the hip
    [9, M(A0, { base: [35, 65], yaw: -89, pel: [0, 0, 39], pitch: 71, head: -24, hL: BACK, hR: HIP }, TOES), null],
    [19, follow(0.15, { pel: [0, 0, 41], pitch: 71, hL: BACK, hR: HIP }, { fL: PA_FL, fR: step(PA_FR, A_FR1) }), null],
    [24, follow(0.3, { pel: [0, 0, 38], pitch: 73, hL: BACK, hR: HIP }, { fL: step(PA_FL, A_FL1), fR: A_FR1 }), null],
    ...T.keys,
  ]);
  // kept from the thinning: B's shoulder off the mat at once (f0), his knees on the mat while they come under (the tail)
  return { keys, keep: [f0, ...T.keep], marks: { release: 3, turn: 8, base: T.base, control: T.control } };
}
