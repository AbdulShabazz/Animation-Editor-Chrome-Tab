// Helpers and positions of the match-flow clips Warmup, NeutralIdleMovement, IdleClosing, OutOfBounds(TopDown) and
// ClockExpires(TopDown). Files that start with "_" are not specs.
// Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm.
import { P, D, rot180 } from '../../tools/dsl.mjs';
import { NA, NB, OA, OB } from '../../tools/poses_base.mjs';
import { stand, footOf, flatOf, toBody } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';

// ---------------------------------------------------------------- positions
/** Neutral after a break in the action: the two stances 200 cm apart (60 cm more than NEUTRAL), both a little
 *  taller and looser than the working stance, hands in front of the belt. IdleClosing starts here. */
export const NWA = P({ base: [-100, 0], pel: [0, 0, 79], pitch: 20, spine: 18, head: -24, hL: [34, 18, 98], hR: [34, -18, 98], fL: [14, 16, 14], fR: [-12, -16, 14] });
export const NWB = rot180(NWA);
export const NEUTRAL_WIDE = [NWA, NWB];

// ---------------------------------------------------------------- feet in pair space [x, y, up, footYaw]
const two = p => ({ L: footOf(p, 'L').slice(0, 4), R: footOf(p, 'R').slice(0, 4) });
/** Ankles of the standing positions in the form stand() and walk() take. */
export const FEET = { NA: two(NA), NB: two(NB), WA: two(NWA), WB: two(NWB), SA: two(STAND_OUT_A), SB: two(STAND_OUT_B) };
/** Referee's position: kneeling ankles [x, y, up, yaw, pitch] and the flat ankles they roll up onto. */
export const TOPFEET = {
  AL: footOf(OA, 'L').slice(0, 4), AR: footOf(OA, 'R'), AR0: flatOf(footOf(OA, 'R')),
  BL: footOf(OB, 'L'), BR: footOf(OB, 'R'), BL0: flatOf(footOf(OB, 'L')), BR0: flatOf(footOf(OB, 'R')),
};

// ---------------------------------------------------------------- postures
/** The working stance with the feet given in pair space (NA / NB when the body is at +-70). */
export const stance = o => stand({ h: 72, pitch: 30, spine: 25, head: -35, hL: [42, 16, 92], hR: [42, -16, 92], eL: null, eR: null, ...o });
/** The same pose with the hands on the hips (wrists on the crest of the pelvis, elbows out and back). */
export const hips = (p, o = {}) => D(p, { hL: [1, 21, p.pel[2] + 9], hR: [1, -21, p.pel[2] + 9], eL: [-0.5, 1, 0.1], eR: [-0.5, -1, 0.1], ...o });
/** Hand target [forward, left, up] of a body standing at `at` and facing `yaw` for the pair-space point w = [x, y, z]. */
export const toHand = (at, yaw, w) => [...toBody(at, yaw, w), w[2]];
/** Applies fn to the poses of a per-wrestler key list [[frame, pose, ease?], ...] from frame f0 to f1. */
export const during = (list, f0, f1, fn) => list.map(k => (k[0] >= f0 && k[0] <= f1 ? [k[0], fn(k[1], k[0]), k[2]] : k));

// ---------------------------------------------------------------- walk() step lists
const neg = w => (w ? [-w[0], -w[1]] : w);
/** A step list written for A, for the wrestler on the other side of the mat (point reflection through the centre). */
export const flipSteps = list => list.map(s => ({
  ...s, to: neg(s.to), ...(s.via ? { via: neg(s.via) } : {}), ...(s.at ? { at: neg(s.at) } : {}),
  ...(s.footYaw !== undefined ? { footYaw: s.footYaw + 180 } : {}), ...(s.yaw !== undefined ? { yaw: s.yaw + 180 } : {}),
}));
/** Adds per-step frames and pose overrides to a step list: n[i], pose[i] (landing), mid[i] (middle key). */
export const steps = (list, { n = [], pose = [], mid = [] } = {}) => list.map((s, i) => ({
  ...s, ...(n[i] ? { n: n[i] } : {}), ...(pose[i] ? { pose: { ...(s.pose || {}), ...pose[i] } } : {}), ...(mid[i] ? { midPose: { ...(s.midPose || {}), ...mid[i] } } : {}),
}));

// Turn-about walks from the NEUTRAL stance (lead foot -54 / 17, rear foot -84 / -17) back to the STAND_OUT mark, written
// for A; B uses flipSteps(). The mark is only 58 cm behind the stance, so the walk is a small loop: turn away, a stride
// toward the end of the line, turn back to face. Foot yaws keep counting through the turn (368 is 8 after a full turn).
/** Five steps turning LEFT: the lead foot drops back behind, the right foot swings round to the far side with the
 *  long stride, the left foot pivots, both feet close on the mark. */
export const LOOP_LEFT = [
  { foot: 'L', to: [-100, 8], footYaw: 87, yaw: 35 },
  { foot: 'R', to: [-124, 28], footYaw: 170, yaw: 135, via: [-116, 0] },
  { foot: 'L', to: [-108, 16], footYaw: 265, yaw: 225, lift: 6 },
  { foot: 'R', to: [-128, -11], footYaw: 352, yaw: 310 },
  { foot: 'L', to: [-128, 11], footYaw: 368, yaw: 352, lift: 7 },
];
/** Six steps turning RIGHT: the rear foot opens, the lead foot crosses with the long stride, three turning steps
 *  bring the body round, the left foot closes on the mark. */
export const LOOP_RIGHT = [
  { foot: 'R', to: [-88, -30], footYaw: -85, yaw: -40, lift: 6 },
  { foot: 'L', to: [-118, -30], footYaw: -170, yaw: -125 },
  { foot: 'R', to: [-107, -15], footYaw: -240, yaw: -200, lift: 6 },
  { foot: 'L', to: [-121, 6], footYaw: -290, yaw: -262 },
  { foot: 'R', to: [-128, -11], footYaw: -368, yaw: -325, lift: 7 },
  { foot: 'L', to: [-128, 11], footYaw: -352, yaw: -354, lift: 6 },
];
