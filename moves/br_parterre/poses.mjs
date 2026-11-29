// Par terre series of the animation branch: the hold of the lift series and the end of the leg lace tech fall.
// Same conventions as moves/parterre/poses.mjs (B flat with the head toward +x; right-handed).
import { P, D, O } from '../../tools/dsl.mjs';
import { state } from '../../tools/poses_base.mjs';
import { mat } from '../throws/poses.mjs';
import { PT_B, place } from '../parterre/poses.mjs';
import ReverseLift from '../parterre/ReverseLift.mjs';

// ---------------------------------------------------------------- LIFT_HOLD
// The reverse lift is locked and B's hips are off the mat. A stands in a half squat at B's left side, facing his feet,
// arms closed under the belly (the reverse lock of moves/parterre/ReverseLift.mjs), back straight, hips under the load.
// B hangs from the lock with the hips high: the left hand is posted on the mat, the right hand pulls at A's wrist,
// the toes drag.
export const REV_L = ReverseLift.setup[5][1].hL, REV_R = ReverseLift.setup[5][1].hR;        // the lock of A_LOCK
export const REV_ELBOWS = { eLW: [0.3, -1, 0.5], eRW: [-0.2, 1, 0.1] };
export const LH_FEET = { fRW: [34, 42, 14], kRW: [-0.6, -0.7, 0.4], fpR: 0, fyRW: -130, fLW: [64, 46, 14], kLW: [-0.3, -0.9, 0.3], fpL: 0, fyLW: -110 };
/** A in the reverse lift: `o` over the squat of the hold, the neck at the pair-space point `at`. */
export const liftA = (o, at) => place({ yaw: -122, pitch: 50, spine: 20, head: -16, hyaw: -10, hL: REV_L, hR: REV_R, ...REV_ELBOWS, ...LH_FEET, ...o }, at);
export const PEEL = O('hand_l', [2, -4, 1], { name: 'Right hand pulls at the lock' });
/** B hanging in the reverse lift: `o` over the pose of the hold. */
export const liftB = o => D(PT_B, { base: [22, 3], pel: [0, 0, 50], pitch: 116, spine: 8, head: -22, hyaw: 20,
  hL: [58, 26, 8], hR: PEEL, eL: [-0.5, 0.8, 0.3], eR: [-0.3, -0.9, 0.2], fL: [-60, 30, 12], fR: [-60, -28, 12], fpL: -70, fpR: -70, kL: [0.3, 0.3, -1], kR: [0.3, -0.3, -1], ...o });
export const LH_A = liftA({}, [26, 9, 76]);
export const LH_B = liftB({});
export const LIFT_HOLD = [LH_A, LH_B];

// ---------------------------------------------------------------- TECH_END_LACE
// After the whistle of the leg lace tech fall. A has let go of the ankles and kneels upright behind B's feet, hands
// on the thighs. B has rolled to the right hip and sits up, propped on the right hand, legs folded, looking back at A.
export const TE_A = P({ base: [-54, 0], yaw: 0, pel: [0, 0, 50], pitch: 8, spine: 10, head: -6,
  hL: [10, 16, 53], hR: [10, -16, 53], eL: [-0.5, 0.8, -0.2], eR: [-0.5, -0.8, -0.2],
  fL: [-18, 34, 12], fR: [-18, -34, 12], fpL: -70, fpR: -70, kL: [1, 0.6, -0.8], kR: [1, -0.6, -0.8] });
export const TE_B = P({ base: [50, -4], yaw: 90, pel: [0, 0, 19], pitch: 2, roll: 14, spine: 26, head: -10, hyaw: 50,
  hR: [-2, -28, 9], hL: [26, 12, 34], eR: [-0.6, -0.6, 0.3], eL: [0, 0.8, -0.5],
  fR: [18, 34, 12], fL: [4, 44, 14], fpR: -40, fpL: -30, fyR: 60, fyL: 70, kR: [1, 0.6, -0.4], kL: [1, 0.4, 0.4] });
export const TECH_END_LACE = [TE_A, TE_B];

// ---------------------------------------------------------------- the end of the gut wrench fails
// TOP with the roles exchanged: A on hands and knees facing -x (his own corner), B riding on A's left side with the
// right arm around the waist. XT_A / XT_B are the position itself (state('TOP', true)); xtA() and xtB() are variants
// that keep the hands, knees and feet on the mat marks of the position (pair space).
export const [XT_A, XT_B] = state('TOP', true);
export const XT_A_MARKS = { fL: [14, -16, 11], fR: [14, 16, 11], hL: [-84, -22, 8], hR: [-84, 22, 8] };
export const XT_B_MARKS = { fL: [-7, -48, 14], fR: [42, -25, 11] };
export const xtA = (o = {}, limbs = {}) => mat({ ...XT_A, ...o }, { ...XT_A_MARKS, ...limbs });
export const xtB = (o = {}, limbs = {}) => mat({ ...XT_B, ...o }, { ...XT_B_MARKS, ...limbs });
/** A pose written in pair space (see mat() in moves/throws/poses.mjs) with a kneeling wrestler's knee and foot angles. */
export const kneeling = { kL: [1, 0.3, -0.8], kR: [1, -0.3, -0.8], fpL: -70, fpR: -70 };
export { mat };
