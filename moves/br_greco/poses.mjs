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

// ---------------------------------------------------------------- the end of every scrap: B on his base, A covers
// The keys that carry a pair that is already on the mat into TOP: one settle key on frame `t` (B on TOP's base, A on
// TOP's cover with the grips a hair off TOP's own), then held to t + 20, where the last key takes TOP's own grips afresh.
// Calmed 2026-12-03: B no longer pushes up against A's weight before the position settles (no rebound, no second
// settle); `a0` / `b0` adjust the settle key.
export const WAIST = O('spine_01', [7, -13, -7], { name: 'Right arm around the waist' });
export const NEAR_ARM = O('upperarm_l', [5, 2, -12], { name: 'Left hand on the near arm' });
export const coverToTop = (t, a0 = {}, b0 = {}) => [
  [t, D(OA, { hL: NEAR_ARM, hR: WAIST, ...a0 }), D(OB, b0), { ease: 'out' }],
  [t + 20, OA, OB, { ease: 'out' }],
];
export { air, mat, grip, OA, OB, KA, KB, BREAK_A, BREAK_B, BASE_A, BASE_B };
