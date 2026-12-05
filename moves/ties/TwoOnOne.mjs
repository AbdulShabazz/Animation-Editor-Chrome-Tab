// Two-on-one, Russian tie (right): from the collar tie A's right hand drops off the collar onto B's left wrist and the left
// hand comes across to the upper arm; B bends the arm and pulls it home. Follow-through: A steps the right foot deep outside,
// turns the corner and wraps the left arm over the upper arm, shoulder into shoulder: the shared TWO_ON_ONE position.
// Defense: B squares the hips to A, drives the trapped elbow down and through and pulls the arm out; both re-tie.
// Calmed 2026-12-03 (no dip and rise of the shoulder drive or B's sway after the position is on; one settle key each;
// the hands reach for the tie once instead of hovering on two keys).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB } from '../../tools/poses_base.mjs';
import { T2A, T2B } from '../../tools/poses_extra.mjs';
import { X, DX } from './poses.mjs';
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

const AL = [-29, 12], AR = [-71, -26], BL = [29, -12], BR = [71, 26];
const A2L = [-19.5, -5.9], A2R = [-32.5, -58.1], B2L = [12.2, -13.8], B2R = [58.8, 13.1];   // mat marks of the feet in TWO_ON_ONE
const LET_GO = { ...TA.hL, blendOut: 2 }, LET_GO_B = { ...TB.hL, blendOut: 2 };   // TIE's own grips (2026-12-01: per-sex offset and elbow, see TA)
const POST = O('upperarm_r', [-4, -4, 6], { name: 'Free hand posted on the shoulder', blendIn: 3 });   // T2B's own grip
const FRONT = O('upperarm_l', [-4, -2, -6], { name: 'Left hand on the front of the upper arm' });

// boundary: wrist in the right hand, left hand on the upper arm, weight loading to step out; B has the arm bent and pulls back
const A12 = X({ base: [-46, -12], yaw: 8, pel: [0, 0, 74], pitch: 38, spine: 23, stw: -8, head: -28, hR: T2A.hR, hL: FRONT,
  eR: [0.1, -0.6, -0.8], eL: [0.3, 0.6, -0.7] }, { fL: AL, fR: AR });
const B12 = X({ base: [50, 8], yaw: 180, pel: [-2, 0, 75], pitch: 38, spine: 22, head: -28, hR: TB.hR, eL: [0, 0.5, -1] }, { fL: BL, fR: BR, hL: [-4, -16, 100] });

export default move({
  id: 'TwoOnOne', name: 'Two-on-one (Russian tie)', side: 'R', from: 'TIE', to: 'TWO_ON_ONE', failTo: 'TIE', actor: 'A',
  share: { frame: 13, mode: 'mid', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: tieStart([
    [0, D(TA, { hL: LET_GO }), D(TB, { hL: LET_GO_B })],     // TA / TB; the hands on the elbows let go at once
    // A shucks the elbow free and drops the collar hand toward the wrist, the left hand starts across
    [4, DX(TA, { pel: [0, 0, 75], pitch: 37, spine: 23, stw: -4, eR: [0.1, -0.6, -0.8], eL: [0.1, 0.5, -0.9] }, { hR: [6, -24, 104], hL: [-6, 8, 100] }), null],
    [5, null, DX(TB, { pel: [-1, 0, 76], pitch: 38, eL: [0, 0.5, -1] }, { fL: BL, fR: BR, hL: [2, -15, 104] })],
    // right hand on the wrist, left hand on the upper arm
    [8, X({ base: [-47, -10], yaw: 5, pel: [0, 0, 75], pitch: 38, spine: 23, stw: -6, head: -29, hR: T2A.hR, hL: FRONT,
      eR: [0.1, -0.6, -0.8], eL: [0.3, 0.6, -0.7] }, { fL: AL, fR: AR }), null],
    [9, null, DX(TB, { base: [50, 8], pel: [-2, 0, 76], pitch: 38, eL: [0, 0.5, -1] }, { fL: BL, fR: BR, hL: [-2, -16, 102] })],
    [12, A12, B12],
  ]),
  success: [
    // the right foot steps deep outside B's lead foot and A turns the corner, dragging the wrist down to the hip
    [16, X({ base: [-38, -20], yaw: 18, pel: [0, 0, 73], pitch: 36, spine: 24, stw: 6, head: -27, hyaw: -6, hR: T2A.hR, hL: FRONT,
      eL: [0.3, 0.6, -0.7] }, { fL: AL, fR: [-52, -44, 22] }), null, { ease: 'out' }],
    [18, null, X({ base: [46, 12], yaw: 176, pel: [0, 0, 73], pitch: 41, roll: -4, spine: 25, stw: -6, head: -24, hyaw: 8, eL: [0, 0.5, -1] },
      { fL: [20, -13, 21], fR: BR, hL: [-8, -18, 88], hR: [10, 30, 94] })],
    [22, X({ base: [-30, -28], yaw: 28, pel: [0, 0, 73], pitch: 35, spine: 24, stw: 6, head: -26, hyaw: -8, hR: T2A.hR, hL: FRONT,
      eL: [0.3, 0.6, -0.7] }, { fL: [-24, 2, 21], fR: A2R }), null],
    // B is pulled onto the lead foot, bent and turned; the free hand comes over to post on A's shoulder
    [24, null, X({ base: [38, 6], yaw: 171, pel: [0, 0, 70], pitch: 45, roll: -7, spine: 26, stw: -10, head: -22, hyaw: 12 },
      { fL: B2L, fR: BR, hL: [-14, -14, 72], hR: [10, 14, 114] })],
    // the left arm goes over the top of the upper arm and the shoulder comes in; B's trail foot steps up; both hold
    [28, T2A, DX(T2B, { hR: POST }, { fL: B2L, fR: [65, 20, 20] })],
    [37, T2A, T2B, { ease: 'out' }],
  ],
  defense: [
    // B squares the hips, sinks, and punches the trapped elbow down and through between A's hands
    [15, null, X({ base: [50, 8], yaw: 180, pel: [0, 0, 70], pitch: 44, spine: 24, stw: 4, head: -26, hR: TB.hR, eL: [0.5, 0.2, -0.8] },
      { fL: BL, fR: BR, hL: [-10, -20, 80] }), { ease: 'out' }],
    [17, DX(A12, { base: [-45, -11], pel: [2, 0, 72], pitch: 42, eL: [0.3, 0.6, -0.7] }, { fL: AL, fR: AR, hL: [8, -6, 92] }), null],
    // the arm comes out; A is left holding nothing and is pulled forward
    [21, null, X({ base: [52, 8], yaw: 180, pel: [-2, 0, 73], pitch: 38, spine: 22, stw: 2, head: -28, hR: TB.hR, eL: [-0.5, 0.5, -0.7] },
      { fL: BL, fR: BR, hL: [26, -22, 94] })],
    [23, DX(TA, { base: [-46, -9], yaw: 2, pel: [0, 0, 73], pitch: 41, eR: [0.1, -0.6, -0.8] }, { fL: AL, fR: AR, hR: [0, -20, 92], hL: [-4, 14, 98] }), null],
    // both come up and reach for the tie again
    [29, DX(TA, { pel: [0, 0, 75], pitch: 39, hR: [56, 10, 110], hL: [42, 26, 98] }, { fL: AL, fR: AR }),
         DX(TB, { base: [50, 8], pel: [0, 0, 75], pitch: 39, hL: [42, 26, 98] }, { fL: BL, fR: BR })],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [35, TA_TIED, null, { easeA: 'out' }],
    [38, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }],
  ],
  marks: { setup: [[8, 'Wrist and upper arm']], success: [[16, 'Step outside'], [28, 'Two-on-one']], defense: [[15, 'Square, elbow through'], [21, 'Arm out']] },
});
