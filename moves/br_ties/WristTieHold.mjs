// Wrist tie hold (right, loop): the hold clip of the Wrist Tie Series. From WRIST_TIE: A holds B's left wrist with both
// hands at the right hip. B circles the wrist, loads and rips the elbow back (Pull), stepping the lead foot away, and
// chops A's top hand off the forearm with the free hand; A sits back against the rip, steps in, stacks the hand again
// (Regrip) and hauls the wrist back to the hip, stepping off line to keep the angle. B posts the free hand on A's head,
// turns the wrist out against the thumbs and rips again (Pull): A's bottom hand slips down to the hand, A follows, takes
// the wrist again (Regrip) and drags B back onto the lead foot. Ends exactly on its first pose and loops.
import { single, O } from '../../tools/dsl.mjs';
import { DX, WT_A, WT_B } from '../ties/poses.mjs';
import { pair } from '../starts/poses.mjs';

// mat marks of the feet: the wrist tie (0) and the adjusting steps (1)
const AL0 = [-42, 6], AR0 = [-66, -48], AL1 = [-35, 3], AR1 = [-71, -55];
const BL0 = [30, -12], BR0 = [84, 17], BL1 = [40, -13], BR1 = [90, 19];
// grips taken during the clip (the position's own grips are WT_GRIP_R and WT_GRIP_L inside WT_A)
const GRIP_L2 = O('hand_l', [7, 2, 3], { name: 'Left hand stacked on the forearm again' });
const SLIP_R = O('hand_l', [-5, -2.5, -1], { name: 'Right hand slipped down to the hand' });
const GRIP_R2 = O('hand_l', [-1, 0, 2], { name: 'Right hand on the wrist again' });
const PEEL = O('hand_l', [1, 3, 3], { name: 'Free hand chopping the top hand off' });
const POST = O('head', [8, 5, 6], { name: 'Free hand posted on the head' });

// Variants of the two poses with the feet on their mat marks; the feet keep their direction on the mat when the body turns.
const feet = (p0, o) => { const t = p0.yaw - (o.yaw ?? p0.yaw); return { fyL: p0.fyL + t, fyR: p0.fyR + t }; };
const a = (o = {}, w = {}) => DX(WT_A, { ...feet(WT_A, o), ...o }, { fL: AL0, fR: AR0, ...w });
const b = (o = {}, w = {}) => DX(WT_B, { ...feet(WT_B, o), ...o }, { fL: BL0, fR: BR0, hL: [-33, -34, 78], ...(o.hR ? {} : { hR: [8, 12, 84] }), ...w });
const BACK = [-0.5, 0.7, -0.3];                 // B's left elbow drawn back

const A = [
  [0, WT_A],
  [5, a({ pel: [0, 0, 73.5], pitch: 32, stw: -9, head: -27 })],                                   // rides the circling wrist
  [9, a({ base: [-49, -25], yaw: 27, pel: [0.5, 0, 72], pitch: 35, stw: -16, head: -29, hyaw: -10 })],
  [13, a({ pel: [-1.5, 0, 70], pitch: 36, stw: -13, head: -26 })],                                 // clamps it in to the belly
  [16, a({ pel: [-1, 0, 70.5], pitch: 35, stw: -12 })],
  // the rip: the arms are pulled straight, A sits back against it
  [18, a({ base: [-51, -25], yaw: 24, pel: [-0.5, 0, 71.5], pitch: 31, spine: 20, stw: -6, head: -30, hyaw: -4, eR: [-0.2, -0.7, -0.6] })],
  [22, a({ base: [-52, -26], yaw: 23, pel: [-1, 0, 72], pitch: 29, spine: 18, stw: 2, head: -32, hyaw: -8, htilt: 10, eR: [0, -0.7, -0.7] })],
  [26, a({ base: [-52, -26], yaw: 23, pel: [0, 0, 72], pitch: 30, spine: 18, stw: 1, head: -32, hyaw: -8, htilt: 10, eR: [0, -0.7, -0.7] })],
  // the top hand is chopped off; the left foot starts to step in
  [29, a({ base: [-51, -26], yaw: 23, pel: [0, 0, 72], pitch: 31, spine: 19, stw: -4, head: -31, hyaw: -6, htilt: 8, eR: [0, -0.7, -0.7], eL: [0, 0.8, -0.4] },
    { fL: [-39, 5, 20], hL: [-8, -1, 101] })],
  // steps in and stacks the hand again
  [33, a({ base: [-49, -26], yaw: 24, pel: [0, 0, 71.5], pitch: 31, spine: 20, stw: -4, head: -30, hyaw: -6, htilt: 4, eR: [-0.2, -0.7, -0.6], hL: GRIP_L2 }, { fL: AL1 }), 'out'],
  // hauls the wrist to the hip; the right foot steps back and off line
  [37, a({ base: [-51, -27], yaw: 26, pel: [-1, 0, 71], pitch: 33, stw: -11, hL: GRIP_L2 }, { fL: AL1, fR: [-68, -52, 20] })],
  [41, a({ base: [-53, -28], yaw: 28, pel: [-1, 0, 70], pitch: 34, stw: -15, head: -26, hL: GRIP_L2 }, { fL: AL1, fR: AR1 })],
  // B's hand on the head: the head is pushed away
  [45, a({ base: [-53, -28], yaw: 28, pel: [0, 0, 70.5], pitch: 33, spine: 21, stw: -12, head: -31, hyaw: -18, htilt: 8, hL: GRIP_L2 }, { fL: AL1, fR: AR1 })],
  [49, a({ base: [-53, -28], yaw: 28, pel: [-1, 0, 70], pitch: 34, stw: -13, head: -30, hyaw: -20, htilt: 8, hL: GRIP_L2 }, { fL: AL1, fR: AR1 })],
  // second rip: the bottom hand slips down to the hand
  [52, a({ base: [-52, -28], yaw: 28, pel: [0, 0, 71], pitch: 33, spine: 20, stw: -8, head: -31, hyaw: -18, htilt: 6, hR: SLIP_R, hL: GRIP_L2 }, { fL: AL1, fR: AR1 })],
  [55, a({ base: [-52, -27.5], yaw: 27, pel: [0, 0, 70.5], pitch: 33, stw: -8, head: -30, hyaw: -12, hR: SLIP_R, hL: GRIP_L2 }, { fL: AL1, fR: [-68, -51, 20] })],
  // takes the wrist again, the right foot back under the hip
  [58, a({ base: [-51, -26.5], yaw: 26, pel: [0, 0, 71], pitch: 33, stw: -10, head: -29, hyaw: -8, hR: GRIP_R2, hL: GRIP_L2 }, { fL: AL1 }), 'out'],
  [62, a({ base: [-50, -25], yaw: 26, pel: [-1, 0, 70.5], pitch: 35, stw: -12, hR: GRIP_R2, hL: GRIP_L2 }, { fL: [-39, 5, 20] })],
  [66, a({ pel: [-1, 0, 71], pitch: 35, stw: -14, head: -26, hR: GRIP_R2, hL: GRIP_L2 })],
  [74, WT_A],
];

const B = [
  [0, WT_B],
  // circles the wrist: up and in, forward and out, back
  [4, b({ pel: [0, 0, 72.5], pitch: 43, roll: -9, head: -24, wL: [0, 0, 30] }, { hL: [-30, -29, 85], hR: [9, 12, 88] })],
  [8, b({ pel: [-1.5, 0, 71.5], pitch: 45, roll: -11, stw: -12, head: -27, wL: [0, 0, -20] }, { hL: [-25, -32, 84], hR: [7, 10, 85] })],
  [12, b({ pel: [1, 0, 70.5], pitch: 47, roll: -13, stw: -9, head: -23 }, { hL: [-31, -31, 79], hR: [5, 10, 83] })],
  [15, b({ base: [51, 3], pel: [0, 0, 69.5], pitch: 47, stw: -5 }, { hL: [-31, -33, 79], hR: [6, 6, 84] })],                // loads
  // rips the elbow back and stands up out of it; the lead foot steps away
  [17, b({ base: [54, 6], yaw: 171, pel: [0, 0, 70.5], pitch: 44, roll: -9, spine: 23, stw: 2, head: -27, hyaw: 6, eL: [-0.3, 0.6, -0.6] },
    { fL: [35, -13, 20], hL: [-19, -25, 86], hR: [2, 4, 90] })],
  [20, b({ base: [58.5, 9], yaw: 177, pel: [0, 0, 73], pitch: 37, roll: -3, spine: 23, stw: 12, head: -30, hyaw: 0, htilt: 6, eL: BACK },
    { fL: BL1, hL: [-5, -15, 93], hR: [0, -2, 98] }), 'out'],
  // the free hand comes across onto A's top hand and chops it off the forearm
  [24, b({ base: [59, 10], yaw: 179, pel: [0, 0, 73.5], pitch: 36, roll: -1, spine: 24, stw: 20, head: -30, hyaw: -6, htilt: 10, eL: BACK, hR: PEEL }, { fL: BL1, hL: [-4, -14, 94] })],
  [28, b({ base: [60, 10], yaw: 179, pel: [0, 0, 74], pitch: 34, roll: 0, spine: 24, stw: 16, head: -30, hyaw: -4, htilt: 10, eL: BACK, hR: PEEL }, { fL: BL1, hL: [-1, -15, 95] })],
  [32, b({ base: [59.5, 9], yaw: 177, pel: [0, 0, 73], pitch: 36, roll: -2, spine: 23, stw: 8, head: -30, hyaw: 2, htilt: 6, eL: BACK }, { fL: BL1, hL: [-4, -17, 92], hR: [6, 4, 98] })],
  // A hauls: B is dragged forward, the lead foot has to step back in
  [35, b({ base: [55, 6], yaw: 173, pel: [0, 0, 71], pitch: 43, roll: -8, stw: -2, head: -26, hyaw: 8 }, { fL: [35, -13, 20], hL: [-16, -25, 86], hR: [10, 8, 94] })],
  [39, b({ pel: [1, 0, 70], pitch: 48, roll: -14, stw: -9, head: -22 }, { hL: [-31, -34, 78], hR: [8, 10, 86] })],
  // posts the free hand on A's head and turns the wrist out against the thumbs
  [43, b({ pel: [-1, 0, 71], pitch: 45, roll: -11, stw: -4, head: -28, hyaw: 10, hR: POST }, { hL: [-32, -32, 80] })],
  [47, b({ base: [51, 2], pel: [0, 0, 70], pitch: 46, stw: -4, wL: [0, 0, -40], hR: POST }, { hL: [-31, -33, 79] })],
  // second rip, pushing off the head; the rear foot slides back
  [51, b({ base: [54.5, 6.5], yaw: 171, pel: [-1, 0, 72], pitch: 42, roll: -7, stw: 4, head: -28, hyaw: 8, wL: [0, 0, -50], hR: POST, eL: [-0.3, 0.6, -0.6] },
    { fR: [87, 18, 20], hL: [-13, -24, 88] }), 'out'],
  [55, b({ base: [54.5, 6.5], yaw: 171, pel: [-1, 0, 72.5], pitch: 41, roll: -6, stw: 6, head: -28, hyaw: 8, wL: [0, 0, -30], hR: POST, eL: [-0.3, 0.6, -0.6] },
    { fR: BR1, hL: [-11, -23, 89] })],
  // A has the wrist again and drags: the post slips off the head
  [60, b({ base: [52.5, 4], yaw: 169, pel: [0, 0, 71], pitch: 44, roll: -10, stw: -4, hyaw: 10 }, { fR: [87, 18, 20], hL: [-22, -29, 83], hR: [2, 6, 96] })],
  [66, b({ pel: [1, 0, 70], pitch: 48, roll: -14, stw: -9, head: -23 }, { hL: [-33, -33, 79], hR: [6, 10, 86] })],
  [74, WT_B],
];

export default single({
  id: 'WristTieHold', name: 'Wrist tie hold (loop)', side: 'R', from: 'WRIST_TIE', to: 'WRIST_TIE',
  keys: pair(A, B),
  marks: [[17, 'Pull', 'event'], [33, 'Regrip', 'event'], [49, 'Pull', 'event'], [58, 'Regrip', 'event']],
});
