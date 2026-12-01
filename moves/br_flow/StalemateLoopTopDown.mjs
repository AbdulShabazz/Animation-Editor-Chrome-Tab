// Stalemate loop, Top / Down (2.5 s). The game plays it while it waits for the first valid input after a tie (PvP), and
// reopens both response windows on every loop (the LoopStart event on frame 0). From TOP (referee's position, after a
// restart or a stall): nobody gains position. B rocks back into A to test him and A rides the hips; B takes A's wrist at
// the waist with the right hand and pulls at it, A keeps the arm locked and B posts the hand again; A's left hand comes
// off the elbow and feints a chop at the near arm, B pulls the elbow in and A puts the hand back on it; B rocks forward,
// A follows with the chest, and both settle. The last frame is the first (TOP), so the clip loops without a seam.
import { single, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';

const ELBOW = OA.hL;                                                        // A's left hand on B's left elbow (the position's own grip)
const CHOP = O('lowerarm_l', [-2, 2, 6], { name: 'Left hand feints a chop at the near arm' });
const WRIST = O('hand_r', [1, -2, 2], { name: 'Right hand on the wrist at the waist' });

// ---------------------------------------------------------------- A (top)
const A = [
  [0, OA],
  // the chest sinks onto B's back
  [6, D(OA, { pel: [2, 0, 52.5], pitch: 64, spine: 21, head: -37 }), 'inout'],
  // B rocks back: A rides the hips, chest up a little
  [14, D(OA, { pel: [-3, -1, 55.5], pitch: 59, spine: 22, head: -33, hyaw: -6 })],
  // B pulls at the wrist: A clamps the arm, weight into the hips
  [22, D(OA, { pel: [0, -1, 53], pitch: 63, spine: 21, stw: 4, head: -36, hyaw: -4 })],
  [29, D(OA, { pel: [1, 0, 53.5], pitch: 62, stw: 0, head: -38 })],
  // the left hand comes off the elbow and feints the chop at the near arm
  [36, D(OA, { pel: [3, 1, 52], pitch: 65, spine: 22, stw: -6, head: -40, hyaw: 6, hL: CHOP }), 'out'],
  // B has pulled the elbow in: the hand comes back over the arm and settles on the elbow as B posts again (the grip is
  // taken where B is in the position's own pose, so that it is the same grip as on frame 0)
  [42, D(OA, { pel: [1, 0, 54], pitch: 63, spine: 21, stw: -4, head: -38, hL: O('upperarm_l', [2, 5, -6], { name: 'Left hand back to the arm' }) })],
  [47, D(OA, { pel: [0, 0, 54.5], pitch: 62, spine: 20, stw: -2, head: -37, hL: ELBOW })],
  // B rocks forward: A follows with the chest
  [54, D(OA, { pel: [3, 0, 53], pitch: 64, spine: 21, head: -36 })],
  [65, D(OA, { pel: [0.5, 0, 54.3], pitch: 62.5, head: -38.5 })],
  [75, OA, 'out'],
];

// ---------------------------------------------------------------- B (bottom)
const B = [
  [0, OB],
  // rocks back into A: hips toward the heels, head up
  [9, D(OB, { pel: [-3, 0, 46.5], pitch: 82, spine: 2, head: -24 }), 'inout'],
  // the right hand comes off the mat and takes A's wrist at the waist; the weight shifts onto the left hand
  [16, D(OB, { pel: [-3, 2, 45], pitch: 83, roll: -5, spine: 4, head: -22, hyaw: -12, hR: WRIST, eR: [-0.7, -0.6, 0.1] })],
  // pulls at the wrist: it does not come
  [23, D(OB, { pel: [-5, 3, 44.5], pitch: 82, roll: -7, spine: 8, head: -20, hyaw: -16, hR: WRIST, eR: [-0.7, -0.6, 0.1] })],
  // gives it up and posts the hand again
  [30, D(OB, { pel: [-1, 1, 46], pitch: 84, roll: -2, spine: 0, head: -28, hyaw: -4 }), 'out'],
  // A's chop: the near elbow comes in to the ribs, the hand off the mat
  [39, D(OB, { pel: [-2, -2, 45], pitch: 85, roll: 4, spine: -1, head: -32, hyaw: 6, hL: [50, 17, 15], eL: [-1, 0.3, 0.1] }), 'out'],
  // and posts again
  [47, D(OB, { head: -30 })],
  // rocks forward over the hands
  [56, D(OB, { pel: [4, 0, 45.5], pitch: 86, spine: -4, head: -34 })],
  [66, D(OB, { pel: [0.5, 0, 46.2], head: -31 })],
  [75, OB, 'out'],
];

const pair = (a, b) => {
  const rows = new Map();
  const put = (list, i) => { for (const [f, p, ease] of list) { const r = rows.get(f) || [f, null, null, {}]; r[1 + i] = p; if (ease) r[3]['ease' + 'AB'[i]] = ease; rows.set(f, r); } };
  put(a, 0); put(b, 1);
  return [...rows.values()].sort((x, y) => x[0] - y[0]);
};

export default single({
  id: 'StalemateLoopTopDown', name: 'Stalemate loop, top / down: hold, shift, hand fight, reset', from: 'TOP', to: 'TOP', loop: true,
  // both response windows open with each pass (LoopStart) and close 0.1 s before the end, where the clip plays again
  window: { A: [0, 72], B: [0, 72] },
  // the last key starts the grips afresh (reseat), so that the last frame is the first frame and the game's TOP (2026-12-01)
  keys: pair(A, B).map((r, i, all) => (i === all.length - 1 ? [r[0], r[1], r[2], { ...r[3], reseat: true }] : r)),
  marks: [[0, 'LoopStart', 'event'], [16, 'Hand fight', 'event'], [36, 'Feint', 'event'], [47, 'Reset', 'event']],
});
