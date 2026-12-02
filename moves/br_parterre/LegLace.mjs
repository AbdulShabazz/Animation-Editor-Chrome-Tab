// Leg lace (right): from the par terre position A lifts the chest off B's hips and slides back down the legs, the hands
// running from the hips over the thighs, the knees and the shins to the ankles, while B drags himself forward on the
// elbows and pulls a knee up to get away.
// Success ("Leg Lace Success"): A scoops the ankles together, wraps and crosses them and sinks the chest over the
// calves; B pushes up on the hands and tries to pull the knees in, A cinches and rides it (LACE).
// Defense ("Leg Lace Fail"): B kicks the ankles apart, rips the last ankle free and pulls the knees up under him;
// A lets go, comes back up the body to the hips and breaks him flat again (PARTERRE).
import { move, D, O } from '../../tools/dsl.mjs';
import { mat } from '../throws/poses.mjs';
import { PT_A, PT_B, LACE_A, LACE_B, LACE_L, LACE_R, place } from '../parterre/poses.mjs';

// stations of A's hands on B's legs (pair-space offsets, taken on the flat legs)
const thighL = O('thigh_l', [-13, 13, -1], { name: 'Left hand on the thigh' }), thighR = O('thigh_r', [-13, -13, -1], { name: 'Right hand on the thigh' });
const kneeL = O('calf_l', [2, 8, 6], { name: 'Left hand behind the knee' }), kneeR = O('calf_r', [2, -8, 6], { name: 'Right hand behind the knee' });
const shinL = O('calf_l', [-16, 6, 7], { name: 'Left hand on the shin' }), shinR = O('calf_r', [-16, -6, 7], { name: 'Right hand on the shin' });
const ankleL = O('foot_l', [4, 8, 3], { name: 'Left hand outside the ankle' }), ankleR = O('foot_r', [4, -8, 3], { name: 'Right hand outside the ankle' });
const elbows = { eL: [0, 0.8, -0.6], eR: [0, -0.8, -0.6] };
const A = (o, at) => place({ yaw: 0, pitch: 72, spine: 20, head: -30, fpL: -70, fpR: -70, kLW: [0.8, 1.2, -0.8], kRW: [0.8, -1.2, -0.8], ...elbows, ...o }, at);
const B = (o, hands) => mat(D(PT_B, o), hands);

// ---- setup
// A's chest comes off the hips, hands to the thighs; B feels the weight go and reaches forward
const a4 = A({ yaw: -2, pitch: 69, head: -28, hyaw: 12, hL: thighL, hR: thighR, fLW: [-54, 50, 12], fRW: [-58, -46, 12] }, [36, 1, 42]);
const b6 = B({ base: [26, 0], pel: [0, 0, 15], spine: -14, stw: -8, head: -34, hyaw: -16, fL: [-70, 26, 12], fR: [-70, -25, 12] }, { hL: [100, 17, 8], hR: [116, -22, 12] });
// hands behind the knees, the left knee shuffles back; B pulls himself forward and drags the right knee up
const a9 = A({ pitch: 70, hL: kneeL, hR: kneeR, fLW: [-66, 50, 12], fRW: [-58, -46, 12] }, [23, 0, 42]);
const b11 = B({ base: [32, 0], pel: [0, 0, 16], spine: -12, stw: 8, head: -32, hyaw: 14, fL: [-70, 24, 12], fR: [-60, -26, 12], kR: [0.4, -1, -0.5] }, { hL: [118, 22, 12], hR: [118, -22, 8] });
// down the shins, pulling the legs straight again; B's second pull, the other knee
const a14 = A({ hL: shinL, hR: shinR, fLW: [-66, 50, 12], fRW: [-74, -46, 12] }, [10, 0, 39]);
const b16 = B({ base: [39, 0], pel: [0, 0, 16], spine: -14, stw: -6, head: -32, hyaw: -10, fL: [-62, 24, 12], fR: [-70, -22, 12], kL: [0.4, 1, -0.5] }, { hL: [120, 22, 8], hR: [118, -22, 8] });
// boundary: both hands are outside the ankles, the legs still apart; B looks back and gathers the knees
const a20 = A({ pitch: 73, head: -32, hL: ankleL, hR: ankleR, fLW: [-78, 44, 12], fRW: [-78, -42, 12] }, [0, 0, 37]);
const b20 = B({ base: [44, 0], pel: [0, 0, 16], spine: -16, head: -28, hyaw: 24, fL: [-70, 20, 12], fR: [-70, -20, 12] }, { hL: [120, 22, 8], hR: [118, -22, 8] });

// ---- success: the lace
const laced = { hL: LACE_L, hR: LACE_R, eL: [0, 0.6, -1], eR: [0, -0.6, -1], kLW: [1, 1, -0.8], kRW: [1, -1, -0.8] };
// the ankles are scooped together and wrapped
const a24 = A({ spine: 18, head: -32, ...laced, fLW: [-78, 44, 12], fRW: [-78, -42, 12] }, [2, 0, 39]);
const b25 = B({ ...LACE_B, base: [46, 0], pel: [0, 0, 20], pitch: 84, spine: -14, head: -26, fL: [-62, 10, 12], fR: [-62, -10, 12], fpL: -75, fpR: -75, kL: [0, 1, -0.5], kR: [0, -1, -0.5] }, { hL: [112, 24, 8], hR: [112, -24, 8] });
// crossed and lifted to the chest
const a29 = A({ spine: 18, head: -32, ...laced, fLW: [-74, 38, 12], fRW: [-74, -38, 12] }, [5, 0, 39]);
const b30 = D(LACE_B, { base: [49, 0], pel: [0, 0, 17], spine: -16, head: -24, hL: [52, 24, 8], hR: [52, -26, 8], fL: [-65, 2, 16], fR: [-67, -1, 13] });
// A sinks the chest over the calves; B pushes up on the hands and pulls at the knees
const a35 = D(LACE_A, { pel: [0, 0, 29], pitch: 75, head: -32 });
const b36 = D(LACE_B, { pel: [0, 0, 18], spine: -28, head: -24, hL: [46, 26, 8], hR: [46, -26, 8], kL: [0.3, 1, -0.3], kR: [0.3, -1, -0.3] });
// A steps the hips right and cinches, testing the turn; B looks back over the shoulder and braces the left hand wide
const a43 = D(LACE_A, { base: [-50, -4], pel: [0, 0, 31], pitch: 72, stw: -8, head: -28 });
const b44 = D(LACE_B, { pel: [0, 0, 19], spine: -26, stw: -8, head: -24, hyaw: 26, hL: [44, 32, 8], kL: [0.3, 1, -0.3], kR: [0.3, -1, -0.3] });
// back to the middle and heavy; B is pressed down again
const a51 = D(LACE_A, { base: [-50, 2], pel: [0, 0, 27], pitch: 76, stw: 5, head: -34 });
const b52 = D(LACE_B, { pel: [0, 0, 16], spine: -18, head: -30, hyaw: -8 });
const a59 = D(LACE_A, { pel: [0, 0, 29], pitch: 73 });
const b59 = D(LACE_B, { pel: [0, 0, 17], spine: -25, head: -26 });

// ---- defense: the kick-out
// B kicks the left leg out wide and jerks the right knee up; the right ankle is gone
const b23 = B({ base: [43, 0], pel: [0, 0, 20], pitch: 84, twist: -8, spine: -16, head: -28, hyaw: 20, fL: [-66, 40, 14], fR: [-50, -26, 12], fpL: -70, fpR: -75, fyR: -30, kL: [0.2, 1, -0.4], kR: [0.4, -1, -0.2] }, { hL: [112, 26, 8], hR: [112, -24, 8] });
// A is left with one ankle, the right hand on the mat
const a25 = A({ yaw: 4, pitch: 76, twist: 10, hL: ankleL, hRW: [-18, -26, 12], fLW: [-78, 44, 12], fRW: [-78, -42, 12] }, [-2, 3, 36]);
// B rips it free and pulls both knees up under him
const b29 = B({ base: [38, 0], pel: [0, 0, 34], pitch: 80, spine: -4, head: -30, fL: [-46, 22, 11], fR: [-44, -20, 11], fpL: -75, fpR: -75, kL: [1, 0.3, -0.8], kR: [1, -0.3, -0.8] }, { hL: [104, 22, 8], hR: [104, -22, 8] });
// A lets go and comes up the body, hands on the thighs, the left knee stepping in
const a31 = A({ pitch: 68, head: -30, hL: thighL, hR: thighR, fLW: [-50, 50, 12], fRW: [-70, -44, 12] }, [26, 2, 50]);
const b35 = B({ base: [36, 0], pel: [0, 0, 36], pitch: 82, spine: -2, head: -26, fL: [-46, 22, 11], fR: [-44, -20, 11], fpL: -75, fpR: -75, kL: [1, 0.3, -0.8], kR: [1, -0.3, -0.8] }, { hL: [102, 20, 8], hR: [102, -20, 8] });
// the chest lands on the hips and the arms close around them
const a37 = A({ yaw: -2, pitch: 68, head: -28, hyaw: 16, hL: PT_A.hL, hR: PT_A.hR, eL: PT_A.eL, eR: PT_A.eR, fLW: [-50, 50, 12], fRW: [-54, -42, 12] }, [50, 1, 52]);
// B is broken down: the hips drop, the legs slide back out
const b43 = B({ base: [28, 0], pel: [0, 0, 22], pitch: 86, spine: -8, head: -24, fL: [-62, 26, 12], fR: [-62, -26, 12] }, { hL: [100, 19, 8], hR: [100, -19, 8] });
const a44 = D(PT_A, { base: [-11, 4], pel: [0, 0, 35], pitch: 71 });
const a50 = D(PT_A, { base: [-15, 4], pel: [0, 0, 32] });
const b50 = D(PT_B, { base: [24, 0], pel: [0, 0, 16], spine: -16, head: -28 });
// B tries to base up once more, A sinks on the hips
const a56 = D(PT_A, { pel: [0, 0, 32], pitch: 73, head: -22 });
const b56 = D(PT_B, { pel: [0, 0, 17], spine: -16, head: -34, hL: [72, 20, 8], hR: [72, -20, 8] });

export default move({
  id: 'LegLace', name: 'Leg lace', side: 'R', from: 'PARTERRE', to: 'LACE', failTo: 'PARTERRE', actor: 'A',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, PT_A, PT_B],
    [4, a4, null, { ease: 'out' }],
    [6, null, b6],
    [9, a9, null],
    [11, null, b11],
    [14, a14, null],
    [16, null, b16],
    [20, a20, b20],
  ],
  success: [
    [24, a24, null, { ease: 'out' }],
    [25, null, b25],
    [29, a29, null],
    [30, null, b30],
    [35, a35, null],
    [36, null, b36],
    [43, a43, null],
    [44, null, b44],
    [51, a51, null],
    [52, null, b52],
    [59, a59, b59],
    [66, LACE_A, LACE_B, { ease: 'out' }],
  ],
  defense: [
    [23, null, b23, { ease: 'out' }],
    [25, a25, null, { ease: 'out' }],
    [29, null, b29],
    [31, a31, null],
    [35, null, b35],
    [37, a37, null, { ease: 'in' }],
    [43, null, b43, { ease: 'out' }],
    [44, a44, null],
    [50, a50, b50],
    [56, a56, b56],
    [62, PT_A, PT_B, { ease: 'out' }],
  ],
  marks: { setup: [[9, 'Slide']], success: [[24, 'Grip'], [30, 'Lock'], [35, 'Control']], defense: [[23, 'Break'], [29, 'Knees'], [37, 'Cover']] },
});
