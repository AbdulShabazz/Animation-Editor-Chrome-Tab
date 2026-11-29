// Shared poses and helpers of the "angles" family: standing attacks that win an angle or get behind.
// All techniques pass B's LEFT side (A's right). In pair space B turns clockwise (yaw 180 -> 90 -> 0) while A
// stays on the -x side, exactly like the game's DUCK_B / TURN_B / RB chain, so the clips end on REAR.
import { P, D, O } from '../../tools/dsl.mjs';
import { TA, TB, RA, RB, NA, NB } from '../../tools/poses_base.mjs';

const RAD = Math.PI / 180;
/** Pair-space point [x, y, u] -> body-frame target of a pose that stands on `base` with `yaw`. */
export const toBody = (base, yaw, [x, y, u]) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), dx = x - base[0], dy = y - base[1];
  return [+(dx * c + dy * s).toFixed(1), +(-dx * s + dy * c).toFixed(1), u];
};
/** Body-frame target [f, l, u] of a pose -> pair-space point. */
export const toPair = (base, yaw, [f, l, u]) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [+(base[0] + f * c - l * s).toFixed(1), +(base[1] + f * s + l * c).toFixed(1), u];
};
/** Ankles of a pose in pair space: { L: [x, y, u], R: [x, y, u] }. */
export const feet = p => ({ L: toPair(p.base, p.yaw, p.fL), R: toPair(p.base, p.yaw, p.fR) });
/**
 * A pose written with pair-space limbs. Same fields as P(), plus:
 *   FL, FR  ankle positions in pair space [x, y, u]   (a planted foot keeps the same FL / FR on every key)
 *   HL, HR  free-hand positions in pair space [x, y, u]
 *   YL, YR  foot yaw in pair space (the direction the toes point)
 * `from` is the pose the unspecified fields are taken from (default: the neutral stance).
 */
export const G = (o = {}, from = null) => {
  const { FL, FR, HL, HR, YL, YR, ...rest } = o;
  const p = from ? D(from, rest) : P(rest);
  if (FL) p.fL = toBody(p.base, p.yaw, FL);
  if (FR) p.fR = toBody(p.base, p.yaw, FR);
  if (HL) p.hL = toBody(p.base, p.yaw, HL);
  if (HR) p.hR = toBody(p.base, p.yaw, HR);
  if (YL != null) p.fyL = YL - p.yaw;
  if (YR != null) p.fyR = YR - p.yaw;
  return p;
};

// Where the feet stand in the positions this family starts and ends on (pair space).
export const TIE_A = feet(TA), TIE_B = feet(TB), REAR_A = feet(RA), REAR_B = feet(RB), NEU_A = feet(NA), NEU_B = feet(NB);

// Grips of the collar tie. The tie itself holds the opponent's right elbow, which sits a hand's width from the
// own shoulder; as soon as the bodies move the left hands re-pummel to the right biceps, which stays reachable.
// A grip keeps the place on the opponent's body where it first closed. Grips that close while the bodies are still
// turning therefore use offsets that differ slightly from those of the positions (COLLAR, LOCK, GRAB): the last
// key, which is the position itself, then seats its own grips afresh and the clip ends exactly on the position.
export const NECK_A = O('neck_01', [9, 2, 5]), NECK_B = O('neck_01', [-9, -2, 5]);            // the collar grips of TIE
export const COLLAR_A = O('neck_01', [9, 2, 5.5], { name: 'Collar tie' }), COLLAR_B = O('neck_01', [-9, -2, 5.5], { name: 'Collar tie' });
export const BICEPS_A = O('upperarm_r', [-9, -11, 3], { name: 'Left hand inside on the right biceps' });
export const BICEPS_B = O('upperarm_r', [9, 11, 3], { name: 'Left hand inside on the right biceps' });
// Rear body lock closing (REAR itself uses spine_01 [17, 3, -2] and [17, -4, -4]) and B's hands fighting it.
export const LOCK_L = O('spine_01', [16.5, 3, -2], { name: 'Left hand closing the lock' }), LOCK_R = O('spine_01', [16.5, -4, -4], { name: 'Right hand closing the lock' });
export const GRAB_L = O('lowerarm_l', [2, 4, 2.5], { name: 'Left hand fights the lock' }), GRAB_R = O('lowerarm_r', [2, -4, 2.5], { name: 'Right hand fights the lock' });
