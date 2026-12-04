// Shared poses, positions and helpers of the family br_holdfall: the near-fall ladders of the far-side cradle, the
// near-side cradle and the two-on-one tilt (right-handed; the left tilt is its mirror image).
// Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm at 178 cm.
//
// The holds that the turns end on (CRADLE_HOLD, CRADLE_HOLD_FAR, TILT_HOLD) do not have B's shoulders on the mat: in the
// cradles B is curled up with the shoulder joints 24 and 33 cm above the mat, on the tilt he lies across A's lap with
// them at 32 and 58 cm (NEARFALL: 15.9). A settle with both shoulders held down cannot end on such a hold, so each ladder
// has its own pin, the hold driven down until both shoulders are on the mat: every rung ends on it (the settle), and the
// next rung, the fall and the escapes of the ladder start on it. The first rung (2 points) carries the step from the
// turn's last frame to the pin.
import { D, O } from '../../tools/dsl.mjs';
import { CRADLE_HOLD_A, CRADLE_HOLD_B, CRADLE_HOLD_FAR_A, CRADLE_HOLD_FAR_B, DW as CW, loc, jointOf } from '../cradles/poses.mjs';
import { TH_A, TH_B } from '../tilts/poses.mjs';
import { step } from '../pins/poses.mjs';

const RAD = Math.PI / 180;
/** Pair-space [x, y, u] of a body-frame point [f, l, u] of a pose. */
export const world = (p, [f, l, u]) => {
  const c = Math.cos(p.yaw * RAD), s = Math.sin(p.yaw * RAD);
  return [+(p.base[0] + f * c - l * s).toFixed(1), +(p.base[1] + f * s + l * c).toFixed(1), u];
};
/** D() with limbs given in pair space: { fL, fR, hL, hR } as [x, y, u] mat points (a planted foot keeps its place). */
export const W = (p, o = {}, w = {}) => CW(p, o, w);
export { D, O, step, loc, jointOf };
/** Calmed 2026-12-03: a key list written by a helper (_cradle.mjs) with beats taken out and poses changed, for the specs
 *  that show less of the struggle than the helper writes. `A` / `B`: { drop: [frames], set: { frame: fields | (pose => pose) } };
 *  `add`: extra keys. A key whose two poses are both gone is left out. */
export const thin = (keys, { A = {}, B = {}, add = [] } = {}) => {
  const one = (p, w, f) => {
    if (!p || (w.drop || []).includes(f)) return null;
    const s = w.set && w.set[f];
    return !s ? p : typeof s === 'function' ? s(p) : D(p, s);
  };
  return [...keys.map(([f, a, b, ...o]) => [f, one(a, A, f), one(b, B, f), ...o]).filter(k => k[1] || k[2]), ...add].sort((x, y) => x[0] - y[0]);
};

// ---------------------------------------------------------------- the cradles
// CRADLE_HOLD (near) and CRADLE_HOLD_FAR, as the turns end: see moves/cradles/poses.mjs. B lies on the back with the head
// toward +x, A across him from B's right side (+y), the left arm around the head and the right arm behind the knee.
export const CRADLE_HOLD = [CRADLE_HOLD_A, CRADLE_HOLD_B], CRADLE_HOLD_FAR = [CRADLE_HOLD_FAR_A, CRADLE_HOLD_FAR_B];
/** B rocked back from the hold until both shoulders are held to the mat (joints 13 to 15 cm high); the head stays
 *  pulled to the knee, the free foot planted. */
export const pinB = b => D(b, { pel: [0, 0, 24], pitch: 132, twist: 178, spine: 56, head: 28 });
/** A sinks with him: hips down, chest heavy across B's hips, the lock unchanged, the right knee turned out off the mat. */
export const pinA = a => D(a, { pel: [0, 0, 38], pitch: 76, spine: 24, head: -32, kR: [1, -0.6, -0.4] });
/** CRADLE_PIN: the near-side cradle with B's shoulders driven to the mat (the pin of the near-cradle ladder). */
export const CRADLE_PIN = [pinA(CRADLE_HOLD_A), pinB(CRADLE_HOLD_B)];
/** CRADLE_PIN_FAR: the far-side cradle with B's shoulders driven to the mat (the pin of the far-cradle ladder). */
export const CRADLE_PIN_FAR = [pinA(CRADLE_HOLD_FAR_A), pinB(CRADLE_HOLD_FAR_B)];
// A's toes in the cradles, in pair space
export const CA_FL = world(CRADLE_HOLD_A, CRADLE_HOLD_A.fL), CA_FR = world(CRADLE_HOLD_A, CRADLE_HOLD_A.fR);

// CRADLE_FALL_END: after a fall in a cradle. A has let go of head and knee and kneels up at B's right side, the hands on the
// thighs; B lies flat on the back where the cradle held him, arms out, the legs down with the knees half bent.
const CFE_A = W(CRADLE_HOLD_A, { base: [30, 66], yaw: -80, pel: [0, 0, 46], pitch: 10, twist: 0, spine: 16, head: -18, hyaw: 0, hL: [10, 16, 52], hR: [10, -16, 52],
  eL: null, eR: null, fpL: -78, fpR: -78, fyL: 0, fyR: 0, kL: [1, 0.25, -0.7], kR: [1, -0.25, -0.7] }, { fL: [24, 112, 12], fR: [-2, 106, 12] });
const CFE_B = D(CRADLE_HOLD_B, { pel: [0, 0, 14], pitch: 88, twist: 180, spine: 2, head: 4, hyaw: 6, hL: [40, -48, 9], eL: [-0.3, -1, -0.2], hR: [30, 38, 9], eR: [-0.3, 1, -0.2],
  fL: [-48, -20, 14], kL: [-0.1, -0.4, 1], fpL: 0, fyL: 180, fR: [-60, 22, 12], kR: [0, 0.4, 1], fpR: 30, fyR: 176 });
export const CRADLE_FALL_END = [CFE_A, CFE_B];

// ---------------------------------------------------------------- the tilt
// The last frame of Tilt Success (TILT_HOLD): A's grips there were taken earlier in the turn (the wrist on frame 9, the
// thigh on frame 23) and carried with B's bones, so on the hold the hands sit 5.3 cm (wrist) and 1 cm (thigh) off the
// offsets of TILT_HOLD. These offsets put the hands exactly where they are on that frame (measured in the editor: pair
// space divided by the size of the rig, the mean of male and female), and the elbow poles give the swivels of that frame
// (24.97 and 2.32 degrees male, 24.88 and 1.67 female; these poles give 24.93 / 24.92 and 2.22 / 1.77).
export const TILT_END = [D(TH_A, { hL: O('hand_l', [-0.62, -0.31, -2.73], { name: 'Left hand on the near wrist' }),
  hR: O('calf_r', [1.65, 7.1, 1.75], { name: 'Right arm hooked around the far thigh' }), eL: [-0.6372, 0.706, -0.309], eR: [-0.6341, -0.7089, -0.309] }), TH_B];
export const TILT_HOLD = [TH_A, TH_B];
export const TA_FL = world(TH_A, TH_A.fL), TA_FR = world(TH_A, TH_A.fR);
/** A's left foot posted out wide toward B's head in the pin (pair space). */
export const TA_FL_POST = [26, 26, 12];

// TILT_PIN: B tilted back over A's thighs until both shoulders are on the mat: the hips still on the lap, head and
// shoulders down on the far side (shoulder joints 14 and 16 cm high), the trapped wrist on the stomach, the free hand on
// the mat, the hooked leg high. A leans over him, chest on the ribs, the wrist pinned to the stomach, the thigh lifted,
// the left foot posted out toward B's head.
const TP_B0 = D(TH_B, { pel: [0, 0, 32], pitch: 112, twist: -176, spine: 4, head: 6, hyaw: 10, hR: [58, 34, 10], eR: [0, 1, -0.2], fR: [-48, -18, 54] });
const belly = jointOf(TP_B0, 'spine_02');
/** Body-frame point of B's stomach in a tilted pose, for the trapped wrist (pair-space offset `d` from spine_02). */
export const onBelly = (b, d = [-2, 7, 14]) => { const s = jointOf(b, 'spine_02'); return loc(b, [s[0] + d[0], s[1] + d[1], s[2] + d[2]]); };
export const TILT_PIN_B = D(TP_B0, { hL: loc(TP_B0, [belly[0] - 2, belly[1] + 7, belly[2] + 14]), eL: [0, 1, 0.3] });
export const TILT_PIN_A = W(TH_A, { yaw: -60, pel: [0, 0, 20], pitch: 30, spine: 24, head: -22, hyaw: 20, kL: [0.4, 0.6, 0.6] }, { fL: TA_FL_POST, fR: TA_FR });
export const TILT_PIN = [TILT_PIN_A, TILT_PIN_B];

// TILT_FALL_END: after a fall on the tilt. A has let go of wrist and thigh, slid out from under B's hips and kneels up at
// his side (+y), the hands on the thighs; B lies flat on the back, spent, the left arm out, the right arm across the body.
export const TFE_FL = [6, 80, 12], TFE_FR = [-18, 78, 12];
const TFE_A = W(TH_A, { base: [-2, 40], yaw: -86, pel: [0, 0, 46], pitch: 10, twist: 0, spine: 16, head: -20, hyaw: 6, hL: [10, 16, 52], hR: [10, -16, 52],
  eL: null, eR: null, fpL: -78, fpR: -78, fyL: 0, fyR: 0, kL: [1, 0.25, -0.7], kR: [1, -0.25, -0.7] }, { fL: TFE_FL, fR: TFE_FR });
const TFE_B = D(TH_B, { base: [2, -8], pel: [0, 0, 14], pitch: 88, twist: -180, spine: 0, head: 4, hyaw: 10, hL: [40, -48, 9], eL: [-0.3, -1, -0.2], hR: [22, 6, 20], eR: [0, 1, 0.4],
  fL: [-60, -20, 12], fR: [-50, 22, 14], fpL: 30, fpR: 0, fyL: 180, fyR: 180, kL: [0, -0.4, 1], kR: [-0.1, 0.4, 1] });
export const TILT_FALL_END = [TFE_A, TFE_B];
