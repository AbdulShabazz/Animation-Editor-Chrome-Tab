// Stalemate loop, Neutral (2.5 s). The game plays it while it waits for the first valid input after a tie (PvP), and
// reopens both response windows on every loop (the LoopStart event on frame 0). From NEUTRAL: the two hand-fight in the
// middle without anyone getting a tie. A takes B's right wrist with the lead hand and B circles it free; both circle a
// short step to their own left; B takes A's lead wrist and A snaps it down and out, B paws at A's right hand and A swats
// it away; both circle back onto their marks and reset the stance. The last frame is the first (NEUTRAL), so the clip
// loops without a seam.
import { single, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { walk, pair, heelUp } from '../starts/poses.mjs';
import { stance, toHand, FEET } from './_a.mjs';

const RAD = Math.PI / 180, r1 = v => +v.toFixed(1);
const TURN = -10;                                                           // the pair circles 10 degrees (both to their own left)
/** Pair-space point [x, y, z?] turned with the pair. */
const rp = (w, ang = TURN) => { const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD); return [r1(w[0] * c - w[1] * s), r1(w[0] * s + w[1] * c), ...w.slice(2)]; };
/** Ankle [x, y, 14, footYaw] turned with the pair. */
const rf = (f, ang = TURN) => [...rp(f.slice(0, 2), ang), 14, f[3] + ang];

// the marks and the circled marks of the four feet
const AL = FEET.NA.L, AR = FEET.NA.R, BL = FEET.NB.L, BR = FEET.NB.R;
const AL2 = rf(AL), AR2 = rf(AR), BL2 = rf(BL), BR2 = rf(BR);
const AT_A = [-70, 0], AT_A2 = rp([-70, 0]), AT_B = [70, 0], AT_B2 = rp([70, 0]);

// a stance with the hands given in pair space (z is the height); a hand given as O(...) is used as it is
const st = (at, yaw, L, R, o = {}, hands = {}) => {
  const h = {};
  for (const k of ['hL', 'hR']) if (hands[k]) h[k] = hands[k].on ? hands[k] : toHand(at, yaw, hands[k]);
  return stance({ at, yaw, L, R, ...o, ...h });
};
// a step taken in the stance (see NeutralIdleMovement): the level stays down, the hands stay up
const low = (o = {}) => ({ pitch: 30, spine: 25, head: -35, hL: [42, 16, 92], hR: [42, -16, 92], eL: null, eR: null, stw: 0, ...o });
const step = (foot, to, yaw, n, at, o = {}, m = {}) => ({ foot, to: to.slice(0, 2), footYaw: to[3], yaw, n, h: 72, lift: 6, at, pose: low(o), midPose: low({ h: 72.5, ...m }) });

const A_WRIST = O('hand_r', [-3, 1, 2], { name: 'Left hand on the wrist' });
const B_WRIST = O('hand_l', [3, -1, 2], { name: 'Right hand on the wrist' });
const B_PAW = O('hand_r', [2, 1, 3], { name: 'Left hand paws at the hand' });

// ---------------------------------------------------------------- A
const a1 = { at: AT_A, yaw: 0, L: AL, R: AR, f: 12 };
const a2 = { at: AT_A2, yaw: TURN, L: AL2, R: AR2, f: 47 };
const A = [
  [0, NA],
  // the lead hand shoots out and takes B's right wrist; the weight comes onto the lead foot
  [5, st([-64, 0], 0, AL, AR, { h: 70.5, pitch: 34, stw: -8, head: -31, hR: [40, -15, 90] }, { hL: A_WRIST }), 'out'],
  // B circles it free: the hand comes back to the guard
  [10, st([-68.5, 0.5], 0, AL, AR, { h: 71.5, pitch: 31, stw: -2, head: -35 }, { hL: [-28, 20, 90] })],
  // circles a short step to the left: lead foot, then the rear foot
  ...walk(a1, [
    step('L', AL2, TURN / 2, 9, [-67.5, 6], { hL: [41, 17, 93], hR: [43, -15, 91] }),
    step('R', AR2, TURN, 9, AT_A2, { hL: [43, 15, 92], hR: [41, -17, 92] }),
  ]),                                                                                              // 30
  // B takes the lead wrist: A lets the hand be taken out front
  [33, st(rp([-66, 0]), TURN, AL2, AR2, { h: 71, pitch: 32, head: -33 }, { hL: rp([-3, 18, 104]), hR: rp([-18, -15, 94]) })],
  // and snaps it down and out of the grip, the hips back
  [37, st(rp([-70, 0]), TURN, AL2, AR2, { h: 70, pitch: 33, stw: 6, head: -37 }, { hL: rp([-30, 26, 78]), hR: rp([-2, -16, 104]) }), 'out'],
  // B paws at the right hand: A swats his hand away, outward and down
  [42, st(rp([-68, 0]), TURN, AL2, AR2, { h: 71, pitch: 32, stw: -6, head: -36 }, { hL: rp([-26, 17, 92]), hR: rp([-8, -28, 84]) }), 'out'],
  [46, st(AT_A2, TURN, AL2, AR2, { h: 72, pitch: 30, stw: 0, head: -35 }, { hL: rp([-28, 16, 92]), hR: rp([-27, -16, 92]) })],
  // circles back onto the marks: rear foot, then the lead foot
  ...walk(a2, [
    step('R', AR, TURN / 2, 9, [-69.5, 6], { hL: [41, 17, 93], hR: [43, -15, 91] }),
    step('L', AL, 0, 9, AT_A, { hL: [43, 15, 92], hR: [41, -17, 92] }, { hL: [40, 17, 93] }),
  ]),                                                                                              // 65
  [70, st([-70.3, 0], 0, AL, AR, { h: 72.4, head: -34 }, { hL: [-27, 16, 93], hR: [-29, -16, 91] })],
  [75, NA, 'out'],
];

// ---------------------------------------------------------------- B
const b1 = { at: AT_B, yaw: 180, L: BL, R: BR, f: 14 };
const b2 = { at: AT_B2, yaw: 180 + TURN, L: BL2, R: BR2, f: 49 };
const B = [
  [0, NB],
  // the right hand comes out to meet A's
  [4, st([67, 0], 180, BL, BR, { h: 71.5, pitch: 33, head: -32 }, { hR: [3, 15, 104], hL: [28, -15, 91] }), 'out'],
  // circles the wrist down and out of the grip, the hips back
  [9, st([72, 0], 180, BL, BR, { h: 71, pitch: 31, stw: 8, head: -37 }, { hR: [22, 25, 80], hL: [27, -16, 93] }), 'out'],
  [14, st([70, 0], 180, BL, BR, { h: 72, head: -35 }, { hR: [27, 17, 93], hL: [28, -16, 92] })],
  ...walk(b1, [
    step('L', BL2, 180 + TURN / 2, 9, [67.5, -6], { hL: [41, 17, 93], hR: [43, -15, 91] }),
    step('R', BR2, 180 + TURN, 9, AT_B2, { hL: [43, 15, 92], hR: [41, -17, 92] }),
  ]),                                                                                              // 32
  // takes A's lead wrist with the right hand
  [34, st(rp([66, 0]), 180 + TURN, BL2, BR2, { h: 71, pitch: 33, stw: 6, head: -33 }, { hR: B_WRIST, hL: rp([22, -15, 92]) }), 'out'],
  // A has snapped it free: the hand comes back
  [38, st(rp([69, 0]), 180 + TURN, BL2, BR2, { h: 71.5, pitch: 31, stw: 0, head: -35 }, { hR: rp([22, 19, 90]), hL: rp([12, -16, 94]) })],
  // paws at A's right hand with the left
  [40, st(rp([64, 0]), 180 + TURN, BL2, BR2, { h: 71, pitch: 35, stw: -6, head: -32 }, { hR: rp([24, 17, 92]), hL: B_PAW }), 'out'],
  // knocked away: hips back, hands to the guard
  [44, st(rp([70.5, 0]), 180 + TURN, BL2, BR2, { h: 72, pitch: 30, stw: 4, head: -37 }, { hR: rp([27, 17, 93]), hL: rp([30, -26, 84]) })],
  [48, st(AT_B2, 180 + TURN, BL2, BR2, { h: 72.3, pitch: 30, stw: 0, head: -35 }, { hR: rp([28, 16, 92]), hL: rp([28, -16, 92]) })],
  ...walk(b2, [
    step('R', BR, 180 + TURN / 2, 9, [69.5, -6], { hL: [41, 17, 93], hR: [43, -15, 91] }),
    step('L', BL, 180, 9, AT_B, { hL: [43, 15, 92], hR: [41, -17, 92] }),
  ]),                                                                                              // 67
  [71, st([70.4, 0], 180, BL, BR, { h: 72.5, head: -34 }, { hR: [27, 17, 92], hL: [29, -15, 93] })],
  [75, NB, 'out'],
];

export default single({
  id: 'StalemateLoopNeutral', name: 'Stalemate loop, neutral: hand fighting, a short circle, reset', from: 'NEUTRAL', to: 'NEUTRAL', loop: true,
  // both response windows open with each pass (LoopStart) and close 0.1 s before the end, where the clip plays again
  window: { A: [0, 72], B: [0, 72] },
  keys: pair(A, B),
  marks: [[0, 'LoopStart', 'event'], [5, 'Hand fight', 'event'], [12, 'Circle', 'event'], [33, 'Hand fight', 'event'], [47, 'Circle back', 'event'], [65, 'Reset', 'event']],
});
