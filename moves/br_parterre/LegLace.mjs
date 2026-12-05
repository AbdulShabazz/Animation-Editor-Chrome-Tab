// Leg lace (right): from the par terre position A lifts the chest off B's hips and slides back down the legs, the hands
// running from the hips over the thighs and behind the knees to the ankles (one step back with each knee), while B
// reaches forward and drags himself away on the hands.
// Success ("Leg Lace Success"): A scoops the ankles together, wraps and crosses them and sinks the chest over the
// calves; B pushes up on the hands and tries to pull the knees in (LACE), and the hold is held.
// Defense ("Leg Lace Fail"): B kicks the ankles apart, rips the last ankle free and pulls the knees up under him;
// A lets go, comes back up the body to the hips and breaks him flat again (PARTERRE).
// Calmed 2026-12-03 (one reach of B instead of two knee pulls, no stop of A's hands on the shins, one step back per
// knee; no test of the turn, re-press or settle keys in the hold; no last base-up of B and no settle shuffle in the
// defense; see CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { mat } from '../throws/poses.mjs';
import { PT_A, PT_B, LACE_A, LACE_B, LACE_L, LACE_R, place } from '../parterre/poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

// stations of A's hands on B's legs (pair-space offsets, taken on the flat legs)
const thighL = O('thigh_l', [-13, 13, -1], { name: 'Left hand on the thigh' }), thighR = O('thigh_r', [-13, -13, -1], { name: 'Right hand on the thigh' });
const kneeL = O('calf_l', [2, 8, 6], { name: 'Left hand behind the knee' }), kneeR = O('calf_r', [2, -8, 6], { name: 'Right hand behind the knee' });
const ankleL = O('foot_l', [4, 8, 3], { name: 'Left hand outside the ankle' }), ankleR = O('foot_r', [4, -8, 3], { name: 'Right hand outside the ankle' });
const elbows = { eL: [0, 0.8, -0.6], eR: [0, -0.8, -0.6] };
const A = (o, at) => place({ yaw: 0, pitch: 72, spine: 20, head: -30, fpL: -70, fpR: -70, kLW: [0.8, 1.2, -0.8], kRW: [0.8, -1.2, -0.8], ...elbows, ...o }, at);
const B = (o, hands) => mat(D(PT_B, o), hands);
// A's knees where PT_A has them (pair space), so that they stay planted
const PT_FL = [-53.6, 50, 12], PT_FR = [-58.3, -37.9, 12];
// ... and where LACE_A has them: the knees step back to these and stay through the lace
const LA_FL = [-72, 34, 12], LA_FR = [-72, -34, 12];

// ---- setup
// A's chest comes off the hips, hands to the thighs (the knees stay); B feels the weight go and reaches both hands forward
const a4 = A({ yaw: -2, pitch: 69, head: -28, hyaw: 12, hL: thighL, hR: thighR, fLW: PT_FL, fRW: PT_FR }, [36, 1, 42]);
const b7 = B({ base: [28, 0], pel: [0, 0, 15], spine: -14, head: -34, fL: [-70, 26, 12], fR: [-70, -26, 12] }, { hL: [118, 22, 8], hR: [118, -22, 8] });
// hands behind the knees, the left knee steps back; B drags himself forward on the hands
const a9 = A({ pitch: 70, hL: kneeL, hR: kneeR, fLW: LA_FL, fRW: PT_FR }, [23, 0, 42]);
// boundary: both hands are outside the ankles, the right knee has stepped back, the legs still apart; B looks back
const a20 = A({ pitch: 73, head: -32, hL: ankleL, hR: ankleR, fLW: LA_FL, fRW: LA_FR }, [0, 0, 37]);
const b20 = B({ base: [44, 0], pel: [0, 0, 16], spine: -16, head: -28, hyaw: 24, fL: [-70, 20, 12], fR: [-70, -20, 12] }, { hL: [120, 22, 8], hR: [118, -22, 8] });

// ---- success: the lace
const laced = { hL: LACE_L, hR: LACE_R, eL: [0, 0.6, -1], eR: [0, -0.6, -1], kLW: [1, 1, -0.8], kRW: [1, -1, -0.8] };
// the ankles are scooped together and wrapped
const a24 = A({ spine: 18, head: -32, ...laced, fLW: LA_FL, fRW: LA_FR }, [2, 0, 39]);
const b25 = B({ ...LACE_B, base: [46, 0], pel: [0, 0, 20], pitch: 84, spine: -14, head: -26, fL: [-62, 10, 12], fR: [-62, -10, 12], fpL: -75, fpR: -75, kL: [0, 1, -0.5], kR: [0, -1, -0.5] }, { hL: [112, 24, 8], hR: [112, -24, 8] });
// crossed and lifted to the chest
const a29 = A({ spine: 18, head: -32, ...laced, fLW: LA_FL, fRW: LA_FR }, [5, 0, 39]);
const b30 = D(LACE_B, { base: [49, 0], pel: [0, 0, 17], spine: -16, head: -24, hL: [52, 24, 8], hR: [52, -26, 8], fL: [-65, 2, 16], fR: [-67, -1, 13] });
// then A sinks the chest over the calves and B pushes up on the hands and pulls at the knees: LACE, held

// ---- defense: the kick-out
// B kicks the left leg out wide and jerks the right knee up; the right ankle is gone
const b23 = B({ base: [43, 0], pel: [0, 0, 20], pitch: 84, twist: -8, spine: -16, head: -28, hyaw: 20, fL: [-66, 40, 14], fR: [-50, -26, 12], fpL: -70, fpR: -75, fyR: -30, kL: [0.2, 1, -0.4], kR: [0.4, -1, -0.2] }, { hL: [112, 26, 8], hR: [112, -24, 8] });
// A is left with one ankle, the right hand on the mat
const a25 = A({ yaw: 4, pitch: 76, twist: 10, hL: ankleL, hRW: [-18, -26, 12], fLW: LA_FL, fRW: LA_FR }, [-2, 3, 36]);
// B rips it free and pulls both knees up under him
const b29 = B({ base: [38, 0], pel: [0, 0, 34], pitch: 80, spine: -4, head: -30, fL: [-46, 22, 11], fR: [-44, -20, 11], fpL: -75, fpR: -75, kL: [1, 0.3, -0.8], kR: [1, -0.3, -0.8] }, { hL: [104, 22, 8], hR: [104, -22, 8] });
// A lets go and comes up the body, hands on the thighs, both knees stepping in (back to their places of PT_A)
const a31 = A({ pitch: 68, head: -30, hL: thighL, hR: thighR, fLW: PT_FL, fRW: PT_FR }, [26, 2, 50]);
const b35 = B({ base: [36, 0], pel: [0, 0, 36], pitch: 82, spine: -2, head: -26, fL: [-46, 22, 11], fR: [-44, -20, 11], fpL: -75, fpR: -75, kL: [1, 0.3, -0.8], kR: [1, -0.3, -0.8] }, { hL: [102, 20, 8], hR: [102, -20, 8] });
// the chest lands on the hips and the arms close around them
const a37 = A({ yaw: -2, pitch: 68, head: -28, hyaw: 16, hL: PT_A.hL, hR: PT_A.hR, eL: PT_A.eL, eR: PT_A.eR, fLW: PT_FL, fRW: PT_FR }, [50, 1, 52]);
// B is broken down: the hips drop, the legs slide back out
const b43 = B({ base: [28, 0], pel: [0, 0, 22], pitch: 86, spine: -8, head: -24, fL: [-62, 26, 12], fR: [-62, -26, 12] }, { hL: [100, 19, 8], hR: [100, -19, 8] });

export default liftToes(move({
  id: 'LegLace', name: 'Leg lace', side: 'R', from: 'PARTERRE', to: 'LACE', failTo: 'PARTERRE', actor: 'A',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, PT_A, PT_B],
    [4, a4, null, { ease: 'out' }],
    [7, null, b7],
    [9, a9, null],
    [20, a20, b20],
  ],
  success: [
    [24, a24, null, { ease: 'out' }],
    [25, null, b25],
    [29, a29, null],
    [30, null, b30],
    [35, LACE_A, null, { ease: 'out' }],
    [37, null, LACE_B, { ease: 'out' }],
    [66, LACE_A, LACE_B],
  ],
  defense: [
    [23, null, b23, { ease: 'out' }],
    [25, a25, null, { ease: 'out' }],
    [29, null, b29],
    [31, a31, null],
    [35, null, b35],
    [37, a37, null, { ease: 'in' }],
    [43, null, b43, { ease: 'out' }],
    [47, PT_A, null, { ease: 'out' }],
    [50, null, PT_B, { ease: 'out' }],
    [62, PT_A, PT_B, { reseat: true }],
  ],
  marks: { setup: [[9, 'Slide']], success: [[24, 'Grip'], [30, 'Lock'], [35, 'Control']], defense: [[23, 'Break'], [29, 'Knees'], [37, 'Cover']] },
}));
