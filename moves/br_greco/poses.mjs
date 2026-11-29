// Shared helpers and mid poses of the Greco series (family br_greco): the scrap (scramble) clips of the throws and the
// body lock inside trip. Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's),
// y = A's left, z up; cm at 178 cm; right-handed. No new position is defined here: every clip ends on TOP or TIE.
import { P, D, O } from '../../tools/dsl.mjs';
import { air, mat, grip } from '../throws/poses.mjs';
import { dirBody } from '../trips/poses.mjs';
import { OA, OB, KA, KB, BREAK_A, BREAK_B, BASE_A, BASE_B } from '../../tools/poses_base.mjs';

/**
 * One pose from three kinds of limb targets:
 *   own    feet and free hands in the PELVIS frame [front, left, toward the head] (a body that is off its feet:
 *          falling, lying on a side, rolling); see air() of moves/throws/poses.mjs
 *   world  feet and free hands in PAIR space [x, y, up, (foot yaw on the mat)] and knee / elbow directions
 *          kL, kR, eL, eR in pair space; see mat() of moves/throws/poses.mjs
 * Hands given as O(...) pass through in either list.
 */
export function lay(o, own = {}, world = {}) {
  const { kL, kR, eL, eR, ...rest } = world;
  let p = Object.keys(own).length ? air(o, own) : P(o);
  if (Object.keys(rest).length) p = mat(p, rest);
  for (const [k, v] of Object.entries({ kL, kR, eL, eR })) if (v !== undefined) p[k] = typeof v === 'number' ? v : dirBody(p.yaw, v);
  return p;
}

// ---------------------------------------------------------------- the end of every scrap: B builds his base, A covers
// The keys that carry a flattened or half-risen pair into TOP. `t` is the frame of the first key; the pair is
// on TOP at t + 20. B gets the knees under him and pushes up once against A's weight before the position settles;
// A answers each move of B two frames later.
// The grips of the key before the last differ slightly from TOP's, so the last key takes TOP's own grips afresh.
export const WAIST = O('spine_01', [7, -13, -7], { name: 'Right arm around the waist' });
export const NEAR_ARM = O('upperarm_l', [5, 2, -12], { name: 'Left hand on the near arm' });
export const coverToTop = (t, a0 = {}, b0 = {}) => [
  [t, D(OA, { pel: [0, 0, 50], pitch: 66, hL: O('spine_02', [0, 10, 8], { name: 'Left hand on the back' }), hR: O('spine_01', [6, -12, -4], { name: 'Right arm around the waist' }), ...a0 }),
      D(OB, { pel: [0, 0, 39], pitch: 88, head: -20, hL: [56, 26, 8], hR: [58, -24, 8], ...b0 })],
  // B pushes up and tries to clear the hips; A drops the chest on his back and keeps the waist
  [t + 6, null, D(OB, { pel: [2, 0, 50], pitch: 79, spine: 2, head: -24 })],
  [t + 8, D(OA, { pel: [-2, 0, 57], pitch: 58, spine: 22, head: -34, hL: NEAR_ARM, hR: WAIST }), null],
  [t + 12, null, D(OB, { pel: [-1, 0, 44], pitch: 86, head: -34 })],
  [t + 14, D(OA, { pel: [1, 0, 52], pitch: 65, head: -36, hL: NEAR_ARM, hR: WAIST }), null],
  [t + 20, OA, OB, { ease: 'out' }],
];

export { air, mat, grip, OA, OB, KA, KB, BREAK_A, BREAK_B, BASE_A, BASE_B };
