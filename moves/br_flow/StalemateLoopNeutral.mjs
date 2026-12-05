// Stalemate loop, Neutral (2.5 s). The game plays it while it waits for the first valid input after a tie (PvP), and
// reopens both response windows on every loop (the LoopStart event on frame 0). From NEUTRAL: the two hand-fight in the
// middle without anyone getting a tie. A takes B's right wrist with the lead hand and B circles it free; both circle a
// short step to their own left (the lead foot steps, the body turns on the rear foot); B takes A's lead wrist and A
// snaps it down and out; the lead foot steps back onto its mark and both reset the stance. The last frame is the first
// (NEUTRAL), so the clip loops without a seam.
// Calmed 2026-12-03 (no paw at A's right hand and no swat, no settle keys before the end, the hands stay on the guard
// through the steps; two steps per wrestler instead of four: the rear foot pivots on its mark instead of stepping).
import { single, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { walk, pair, heelUp } from '../starts/poses.mjs';
import { stance, toHand, FEET } from './_a.mjs';

const RAD = Math.PI / 180, r1 = v => +v.toFixed(1);
const TURN = -10;                                                           // the pair circles about 10 degrees (both to their own left)
/** Pair-space point [x, y, z?] turned with the pair. */
const rp = (w, ang = TURN) => { const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD); return [r1(w[0] * c - w[1] * s), r1(w[0] * s + w[1] * c), ...w.slice(2)]; };
/** Ankle [x, y, 14, footYaw] turned with the pair. */
const rf = (f, ang = TURN) => [...rp(f.slice(0, 2), ang), 14, f[3] + ang];

// the marks and the circled marks of the four feet
const AL = FEET.NA.L, AR = FEET.NA.R, BL = FEET.NB.L, BR = FEET.NB.R;
const AL2 = rf(AL, -16), BL2 = rf(BL, -16);                               // the lead foot steps a good 15 cm round the circle
const AT_A = [-70, 0], AT_B = [70, 0];
// after the circle: the lead foot on its circled mark, the rear foot pivoted on its own mark, the body between them
const YA = -8, YB = 172;
const AR1 = [AR[0], AR[1], 14, AR[3] + YA], BR1 = [BR[0], BR[1], 14, BR[3] + YA];
const A2 = [r1((AL2[0] + AR[0]) / 2), r1((AL2[1] + AR[1]) / 2)], B2 = [r1((BL2[0] + BR[0]) / 2), r1((BL2[1] + BR[1]) / 2)];
const off = (p, d) => [r1(p[0] + d[0]), r1(p[1] + d[1])];

// a stance with the hands given in pair space (z is the height); a hand given as O(...) is used as it is
const st = (at, yaw, L, R, o = {}, hands = {}) => {
  const h = {};
  for (const k of ['hL', 'hR']) if (hands[k]) h[k] = hands[k].on ? hands[k] : toHand(at, yaw, hands[k]);
  return stance({ at, yaw, L, R, ...o, ...h });
};
// a step taken in the stance (see NeutralIdleMovement): the level stays down, the hands stay up
const low = (o = {}) => ({ pitch: 30, spine: 25, head: -35, hL: [42, 16, 92], hR: [42, -16, 92], eL: null, eR: null, stw: 0, ...o });
const step = (foot, to, yaw, n, at, o = {}, m = {}) => ({ foot, to: to.slice(0, 2), footYaw: to[3], yaw, n, h: 72, lift: 6, at, pose: low(o), midPose: low({ h: 72.5, ...m }) });
/** walk() in which the planted foot turns with the body: a pivot on the spot (the ankle stays where it is, so it is no
 *  step) that keeps the angle to the body it had when the step began. */
const pivotWalk = (st, list) => list.flatMap(s => {
  const pl = s.foot === 'L' ? 'R' : 'L', P = st[pl], rel = P[3] - st.yaw, y1 = s.yaw ?? st.yaw, yM = (st.yaw + y1) / 2;
  st[pl] = [P[0], P[1], 14, y1 + rel];
  return walk(st, [{ ...s, midPose: { ...(s.midPose || {}), [pl]: [P[0], P[1], 14, yM + rel] } }]);
});

const A_WRIST = O('hand_r', [-3, 1, 2], { name: 'Left hand on the wrist' });
const B_WRIST = O('hand_l', [3, -1, 2], { name: 'Right hand on the wrist' });

// ---------------------------------------------------------------- A
const a1 = { at: AT_A, yaw: 0, L: AL, R: AR, f: 12 };
const a2 = { at: A2, yaw: YA, L: AL2, R: AR1, f: 47 };
const A = [
  [0, NA],
  // the lead hand shoots out and takes B's right wrist; the weight comes onto the lead foot
  // (start, 2026-12-04: this hand and B's below start slower from rest and make it up by their keys; written 'out',
  // the hands left frame 0 at up to 7 cm a frame, the elbows at 9)
  [5, st([-64, 0], 0, AL, AR, { h: 70.5, pitch: 34, stw: -8, head: -31, hR: [40, -15, 90] }, { hL: A_WRIST }), [0.55, 0, 0.65, 1]],
  // B circles it free: the hand comes back to the guard
  [10, st([-68.5, 0.5], 0, AL, AR, { h: 71.5, pitch: 31, stw: -2, head: -35 }, { hL: [-28, 20, 90] })],
  // circles a short step to the left: the lead foot steps, the body turns on the rear foot
  ...pivotWalk(a1, [step('L', AL2, YA, 18, A2)]),                                                 // 30
  // B takes the lead wrist: A lets the hand be taken out front
  [33, st(off(A2, [3.9, -0.7]), YA, AL2, AR1, { h: 71, pitch: 32, head: -33 }, { hL: rp([-3, 18, 104]), hR: rp([-18, -15, 94]) })],
  // and snaps it down and out of the grip, the hips back
  [37, st(A2, YA, AL2, AR1, { h: 70, pitch: 33, stw: 6, head: -37 }, { hL: rp([-30, 26, 78]), hR: rp([-18, -15, 94]) }), 'out'],
  // back to the guard
  [46, st(A2, YA, AL2, AR1, { h: 72, pitch: 30, stw: 0, head: -35 }, { hL: rp([-28, 16, 92]), hR: rp([-28, -16, 92]) })],
  // circles back: the lead foot steps back onto its mark
  ...pivotWalk(a2, [step('L', AL, 0, 18, AT_A)]),                                                 // 65
  [75, NA, 'out'],
];

// ---------------------------------------------------------------- B
const b1 = { at: AT_B, yaw: 180, L: BL, R: BR, f: 14 };
const b2 = { at: B2, yaw: YB, L: BL2, R: BR1, f: 49 };
const B = [
  [0, NB],
  // the right hand comes out to meet A's
  [4, st([67, 0], 180, BL, BR, { h: 71.5, pitch: 33, head: -32 }, { hR: [3, 15, 104], hL: [28, -15, 91] }), [0.55, 0, 0.65, 1]],
  // circles the wrist down and out of the grip, the hips back
  [9, st([72, 0], 180, BL, BR, { h: 71, pitch: 31, stw: 8, head: -37 }, { hR: [22, 25, 80], hL: [27, -16, 93] }), 'out'],
  [14, st([70, 0], 180, BL, BR, { h: 72, head: -35 }, { hR: [27, 17, 93], hL: [28, -16, 92] })],
  ...pivotWalk(b1, [step('L', BL2, YB, 18, B2)]),                                                 // 32
  // takes A's lead wrist with the right hand
  [34, st(off(B2, [-3.9, 0.7]), YB, BL2, BR1, { h: 71, pitch: 33, stw: 6, head: -33 }, { hR: B_WRIST, hL: rp([22, -15, 92]) }), 'out'],
  // A has snapped it free: the hand comes back
  [38, st(off(B2, [-1, 0.2]), YB, BL2, BR1, { h: 71.5, pitch: 31, stw: 0, head: -35 }, { hR: rp([22, 19, 90]), hL: rp([22, -15, 92]) })],
  // back to the guard
  [48, st(B2, YB, BL2, BR1, { h: 72, pitch: 30, stw: 0, head: -35 }, { hR: rp([28, 16, 92]), hL: rp([28, -16, 92]) })],
  ...pivotWalk(b2, [step('L', BL, 180, 18, AT_B)]),                                               // 67
  [75, NB, 'out'],
];

export default single({
  id: 'StalemateLoopNeutral', name: 'Stalemate loop, neutral: hand fighting, a short circle, reset', from: 'NEUTRAL', to: 'NEUTRAL', loop: true,
  // both response windows open with each pass (LoopStart) and close 0.1 s before the end, where the clip plays again
  window: { A: [0, 72], B: [0, 72] },
  keys: pair(A, B),
  marks: [[0, 'LoopStart', 'event'], [5, 'Hand fight', 'event'], [12, 'Circle', 'event'], [33, 'Hand fight', 'event'], [47, 'Circle back', 'event'], [65, 'Reset', 'event']],
});
