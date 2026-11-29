// Shared poses and helpers of the scrap (scramble) clips: leg attacks that are neither finished nor stopped cleanly.
// Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm at 178 cm.
// Every scrap here ends in the referee's position: TOP (A on top) or TOP with the roles exchanged (B on top).
import { D, O, rot180 } from '../../tools/dsl.mjs';
import { OA, OB, state } from '../../tools/poses_base.mjs';
import { W, toW } from '../legs/poses.mjs';

export { W, toW };

const RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
/** O() with the offset written in the opponent's own frame (forward, left, up of a body that faces `oyaw`). */
export const Oy = (bone, off, oyaw, opt) => {
  const c = Math.cos(oyaw * RAD), s = Math.sin(oyaw * RAD);
  return O(bone, [r1(off[0] * c - off[1] * s), r1(off[0] * s + off[1] * c), off[2]], opt);
};
/** The pair with the roles exchanged: A takes B's pose and place. */
export const swap = ([a, b]) => [rot180(b), rot180(a)];

// TOP with the roles exchanged: A on hands and knees facing -x, B on A's left side with the right arm around the waist.
export const [XA, XB] = state('TOP', true);

// Legs of a wrestler on the knees (shins back, toes down) and of one sprawled on the toes; body frame.
export const KNEES = { fL: [-36, 16, 11], fR: [-36, -16, 11], fpL: -75, fpR: -75, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] };
export const TOES = { fpL: -45, fpR: -45, kL: [0.3, 0.4, -0.7], kR: [0.3, -0.4, -0.7] };
// Hands posted on the mat under the shoulders (body frame), elbows out.
export const POSTED = { hL: [58, 22, 8], hR: [58, -22, 8], eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1] };

// The ride closing: TOP holds upperarm_l [4, 2, -14] and spine_01 [8, -13, -8]. These grips sit a hair off those, so
// the last key (the position itself) seats its own grips afresh and the clip ends exactly on the position.
export const RIDE_L = O('upperarm_l', [4, 2, -13.5], { name: 'Left hand on the near arm' });
export const RIDE_R = O('spine_01', [8, -13, -7.5], { name: 'Right arm around the waist' });
export const RIBS_L = O('spine_03', [0, 14, 2], { name: 'Left hand on the ribs' });

/**
 * The last keys of a scrap that ends in TOP: the bottom wrestler is flattened under the weight, builds his base back
 * up against the ride, and both settle. `t` is the last frame; returns three keys (t - 13, t - 6, t).
 * `swapped` gives the same keys with the roles exchanged (B rides, A is underneath).
 */
export function settleTop(t, swapped = false) {
  const flat = [D(OA, { pel: [2, 0, 49], pitch: 68, spine: 16, head: -30, hL: RIBS_L, hR: RIDE_R }),
                D(OB, { pel: [2, 0, 37], pitch: 88, spine: 2, head: -16, hL: [56, 27, 8], hR: [59, -25, 8] })];
  const build = [D(OA, { pel: [-2, 0, 56], pitch: 60, spine: 22, head: -34, hL: RIDE_L, hR: RIDE_R }),
                 D(OB, { pel: [-4, 0, 48], pitch: 80, spine: 4, head: -40, hL: [64, 23, 8], hR: [63, -22, 8] })];
  const end = [OA, OB];
  const x = p => (swapped ? swap(p) : p);
  const [f1, f2, f3] = [x(flat), x(build), x(end)];
  return [[t - 13, f1[0], f1[1]], [t - 6, f2[0], f2[1], { ease: 'inout' }], [t, f3[0], f3[1], { ease: 'out' }]];
}
