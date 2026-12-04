// Par terre series of the animation branch: the hold of the lift series and the end of the leg lace tech fall.
// Same conventions as moves/parterre/poses.mjs (B flat with the head toward +x; right-handed).
import { P, D, O, util, loadRig } from '../../tools/dsl.mjs';
import { state } from '../../tools/poses_base.mjs';
import { mat } from '../throws/poses.mjs';
import { PT_A, PT_B, place } from '../parterre/poses.mjs';

// ---------------------------------------------------------------- the reverse lift (2026-12-03)
// Right-handed, as the rest of the par terre family: A works from B's right side (-y). A stands at B's right shoulder,
// faces B's feet across his back and closes the reverse lock: both arms around the waist, the hands locked under the
// belly (left hand on the near side, right hand round the far side). Every pose of the lift clips is written in pair
// space with place() (moves/parterre/poses.mjs): `at` is where a joint is (A: the neck; B: the pelvis), and the limbs
// with the W suffix are points of the mat, so that a planted foot or hand stays where it is between keys.
//
// Legal defence of the bottom wrestler (Mr Shabazz, 2026-12-03, and UWW Art. 44): B never grips, peels or hand-fights
// the lock or A's arms. He flattens and widens his base, shuffles along the mat, and buries his head and arms between
// A's legs, the arms open (no closed arms, no blocking with the elbows or the knees, no active use of the legs).
export const REV_L = O('spine_01', [1, -4, -11], { name: 'Reverse lock, left hand' });
export const REV_R = O('spine_01', [1, 3, -11], { name: 'Reverse lock, right hand' });
/** A pose of A placed with its neck at `at` (pair space); limbs with the W suffix are pair-space points. */
export const aAt = (o, at) => place({ yaw: 150, pitch: 60, spine: 20, head: -18, hyaw: 0, ...o }, at);
/** A pose of A placed with its pelvis at `at`. */
export const aAtP = (o, at) => place({ yaw: 150, pitch: 60, spine: 20, head: -18, hyaw: 0, ...o }, at, 'pelvis');
/** A pose of B placed with its pelvis at `at`. */
export const bAt = (o, at) => place({ ...PT_B, ...o }, at, 'pelvis');
/** Pair-space directions of a body facing `yaw`: forward, and the side `s` (1 left, -1 right) with a height `up`. */
const RAD = Math.PI / 180;
export const fwd = yaw => [Math.cos(yaw * RAD), Math.sin(yaw * RAD)];
export const lat = (yaw, s, up = 0) => [+(-s * Math.sin(yaw * RAD)).toFixed(2), +(s * Math.cos(yaw * RAD)).toFixed(2), up];
/** A point of pair space `a` cm ahead and `b` cm to the left of `at` for a body facing `yaw`, at height `h`. */
export const rel = (at, yaw, a, b, h) => { const f = fwd(yaw); return [+(at[0] + a * f[0] - b * f[1]).toFixed(1), +(at[1] + a * f[1] + b * f[0]).toFixed(1), h]; };
/** Where a joint of a pose is (pair space [fwd, left, up], male rig; the torso and the head are exact, limbs estimated). */
export const jointOf = (p, bone) => { const j = util.body(loadRig('Male'), 1, p).j[bone]; return [+j[2].toFixed(1), +j[0].toFixed(1), +j[1].toFixed(1)]; };
/** The lock with its elbows out to the sides of a body facing `yaw`. */
export const lockAt = (yaw, up = 0.3) => ({ hL: REV_L, hR: REV_R, eLW: lat(yaw, 1, up), eRW: lat(yaw, -1, up) });
// the feet of the hold: the right foot by B's right ear, the left one by his right ribs; B's head between them
export const LH_FR = [95, -2, 14], LH_FL = [64, -46, 14];
export const LH_A = aAt({ pitch: 64, spine: 22, head: -16, hyaw: 6, hL: REV_L, hR: REV_R, eLW: [-0.2, -1, 0.3], eRW: [0.3, 1, 0.3],
  fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [40, -8, 74]);
// B: hips off the mat, chest low, head and both arms pushed in between A's legs, the hands open on the mat beyond them
export const LH_B = bAt({ yaw: -14, pitch: 112, twist: 0, spine: 14, stw: -10, sbend: -8, head: -10, hyaw: -36, htilt: -10,
  hLW: [96, -30, 9], hRW: [88, -44, 9], eLW: [0, 0.6, 0.8], eRW: [0, -0.6, 0.8],
  fLW: [-30, 26, 18], fRW: [-28, -28, 18], fpL: -70, fpR: -70, kLW: [0.3, 0.4, -1], kRW: [0.3, -0.4, -1] }, [26, -2, 51]);
export const LIFT_HOLD = [LH_A, LH_B];
export { PT_A, PT_B };

// A on his knees round B's right side, chest over B's back, the toes dragging behind him (the spin between the hips and
// the shoulder; Mr Shabazz, 2026-12-03: at most three steps per wrestler and clip, so A spins on his knees instead of
// walking round). From the hips (KN1) to the shoulder (KN4); the pelvis keeps clear of B's right leg and side.
export const kneelAt = (yaw, at, o = {}) => aAtP({ yaw, pitch: 70, spine: 18, head: -24, hyaw: 10, hL: [42, 14, 30], hR: [42, -14, 30],
  fL: [-34, 17, 15], fR: [-34, -17, 15], fpL: -70, fpR: -70, kL: [1, 0.35, -0.9], kR: [1, -0.35, -0.9], ...o }, at);
// The toes ride a little off the mat while the knees carry him, a little higher the further they still have to go, so that
// each foot makes one movement from its last plant to its next (tools/steps.mjs: at most three steps per wrestler).
// Into the spin (the setup, from PARTERRE): the left leg first lifted over B's legs (KN1L), then the toes come down
// toward the stance; the right toes rise toward the step round B's head.
const toes = (l, r) => ({ fL: [-34, 17, l], fR: [-34, -17, r] });
export const KN1L = kneelAt(30, [-14, -28, 42], { fL: [-6, 26, 36], fpL: -20, kL: [0.6, 0.4, 0.7], fR: [-34, -17, 13] });
export const KN2 = kneelAt(70, [2, -52, 42], toes(28, 14)), KN3 = kneelAt(110, [30, -60, 44], toes(23, 15)), KN4 = kneelAt(140, [58, -58, 46], toes(20, 16));
// Back out of the spin (the Fail, to PARTERRE): the right toes come down from the step back over B's head, the left
// toes rise toward the lift over B's legs (KR1L)
export const KR4 = kneelAt(140, [58, -58, 46], toes(18, 20)), KR3 = kneelAt(110, [30, -60, 44], toes(20, 17)), KR2 = kneelAt(70, [2, -52, 42], toes(22, 15));
export const KR1L = kneelAt(30, [-14, -28, 42], { fL: [-6, 26, 36], fpL: -20, kL: [0.6, 0.4, 0.7], fR: [-34, -17, 14] });
// A gives the lock up and drops toward his knees, the right foot lifted back over B's head
export const A_DROP = aAt({ pitch: 72, spine: 22, head: -20, hyaw: 0, hLW: [32, -14, 28], hRW: [38, 4, 28], eLW: lat(150, 1, 0.3), eRW: lat(150, -1, 0.3),
  fRW: [96, -34, 36], kRW: [0.3, -0.2, 1], fyRW: 140, fLW: LH_FL, kLW: [-0.5, -0.8, 0.2], fyLW: 170 }, [42, -16, 56]);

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
