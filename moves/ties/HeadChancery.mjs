// Head chancery (right): from the collar tie A snaps the head down, steps the left foot outside and slides the collar arm
// over the back of the head; B posts and fights to keep the head up. Follow-through: the forearm sinks under the chin line,
// hand at the far jaw, left hand on B's right elbow; B is bent double with the head at A's right hip, and both hold it.
// Defense: B drives the hips under and postures up, peels the wrist with the left hand and pops the head free; both re-tie.
// Calmed 2026-12-03 (no attempt by B to stand up after the hold is on, one settle key each; a shorter push back in the defense).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB } from '../../tools/poses_base.mjs';
import { X, DX, HC_A, HC_B } from './poses.mjs';
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)
import { tieStartA } from '../_start.mjs';   // the start: A's hand on B's elbow lets go where it is held (2026-12-04)

const AL = [-29, 12], AR = [-71, -26], AL1 = [-14, 22], BL = [29, -12], BR = [71, 26];
const OVER = O('head', [5, 9, -3], { name: 'Right arm over the back of the head' });
const LET_GO = { ...TA.hL, blendOut: 1, extend: false }, LET_GO_B = { ...TB.hL, blendOut: 1, extend: false };   // TIE's own grips (2026-12-01: per-sex offset and elbow, see TA)
const TRICEPS = O('upperarm_r', [3, 7, -7], { name: 'Left hand on the triceps', blendIn: 1 });   // blendIn (start, 2026-12-04): the hand travels on its keys and the grip closes on arrival
const B_PUSH = O('upperarm_l', [3, -2, -4], { name: 'Right hand pushes the shoulder' });
const B_POST = O('upperarm_r', [4, 2, -3], { name: 'Left hand posts on the shoulder' });

// boundary: the arm is over the head but the hand has not come under the chin; B is bent, head still up, both hands working
const A12 = X({ base: [-38, 6], yaw: -6, pel: [0, 0, 75], pitch: 38, spine: 24, stw: -6, head: -30, hyaw: -4,
  hR: OVER, hL: TRICEPS, eR: [0.2, -0.7, -0.7] }, { fL: AL1, fR: AR });
const B12 = X({ base: [47, -6], yaw: 186, pel: [0, 0, 76], pitch: 54, spine: 24, head: -26,
  hL: B_POST, hR: O('thigh_l', [6, 0, -4], { name: 'Right hand posts on the hip' }), eL: [0.2, 0.5, -0.8] }, { fL: BL, fR: BR });

export default move({
  id: 'HeadChancery', name: 'Head chancery', side: 'R', from: 'TIE', to: 'HEAD_CHANCERY', failTo: 'TIE', actor: 'A',
  share: { frame: 13, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: tieStartA([
    [0, D(TA, { hL: LET_GO }), D(TB, { hL: LET_GO_B })],     // TA / TB; the hands on the elbows let go at once
    // snap: A hangs the weight on the collar tie; B's head is pulled down and B posts on the shoulder
    [5, DX(TA, { pel: [-3, 0, 74], pitch: 38, spine: 24, head: -28, hL: TRICEPS }, {}), null, { ease: 'out' }],   // (start, 2026-12-04: on frame 5, was 4, so that the hand reaches the triceps from rest)
    [6, null, DX(TB, { base: [48, 4], yaw: 182, pel: [0, 0, 76], pitch: 50, spine: 26, head: -8, hL: B_POST, eL: [0.2, 0.5, -0.8] }, { fL: BL, fR: BR })],
    // A stays tall, the collar hand slides over the back of the head and the left foot steps outside
    [8, X({ base: [-46, 0], yaw: -3, pel: [0, 0, 77], pitch: 31, spine: 22, stw: -4, head: -30,
      hR: O('head', [7, 2, 3]), hL: TRICEPS, eR: [0.2, -0.8, -0.5] }, { fL: [-21, 17, 21], fR: AR }), null],
    [9, null, DX(TB, { base: [48, 0], yaw: 184, pel: [0, 0, 76], pitch: 52, spine: 25, head: -16, hL: B_POST, eL: [0.2, 0.5, -0.8] }, { fL: BL, fR: BR })],
    [12, A12, B12, { easeA: 'in' }],
  ]),
  success: [
    // the forearm sinks under the chin and A walks the hip to the head
    [16, X({ base: [-35, 6], yaw: -7, pel: [0, 0, 74], pitch: 40, spine: 24, stw: -8, head: -30, hyaw: -6, shR: -6,
      hR: HC_A.hR, hL: HC_A.hL, eR: [0.2, -0.7, -0.7], eL: [0, 0.8, -0.4] }, { fL: AL1, fR: [-60, -21, 21] }), null, { ease: 'out' }],
    [18, null, DX(HC_B, { base: [46, -6], pel: [0, 0, 75], pitch: 58, spine: 26, head: -12, hL: B_POST }, { fL: BL, fR: [67, 24, 20] })],
    // B's head is at the hip and B hangs on the wrist; both settle into the hold (one key each) and keep it
    [22, HC_A, null, { ease: 'inout' }],
    [24, null, HC_B, { ease: 'inout' }],
    [40, HC_A, HC_B, { ease: 'out' }],
  ],
  defense: [
    // B catches the wrist, steps the hips under and drives the head up through the arm; A is stood up and pushed back
    [15, null, X({ base: [45, -5], yaw: 185, pel: [2, 0, 77], pitch: 45, spine: 20, head: -32,
      hL: O('hand_r', [2, -4, 0], { name: 'Left hand peels the wrist' }), hR: B_PUSH, eL: [0.3, 0.6, -0.6] }, { fL: BL, fR: [63, 22, 20] }), { ease: 'out' }],
    [18, DX(A12, { base: [-46, 4], pel: [0, 0, 78], pitch: 28, spine: 20, head: -28, shR: 14 }, { fL: AL1, fR: AR }), null],
    [19, null, X({ base: [50, -4], yaw: 183, pel: [0, 0, 78], pitch: 38, spine: 18, head: -32,
      hL: O('hand_r', [2, -4, 0]), hR: B_PUSH, eL: [0.3, 0.6, -0.6] }, { fL: BL, fR: [58, 22] })],
    // the head pops out behind the elbow; the peeled arm is carried down and away and both stand apart
    [22, X({ base: [-52, 2], yaw: -2, pel: [0, 0, 78], pitch: 28, spine: 20, head: -28, hL: [38, 24, 98] }, { fL: [-22, 17, 21], fR: AR, hR: [-12, -24, 100] }), null],
    [23, null, X({ base: [53, -2], yaw: 181, pel: [0, 0, 78], pitch: 28, spine: 18, head: -28,
      hR: [38, -18, 98], eL: [0.2, 0.6, -0.7] }, { fL: BL, fR: [58, 22], hL: [8, -22, 98] })],
    [28, DX(TA, { base: [-52, -6], pel: [0, 0, 76], pitch: 34, hR: [40, -10, 102], hL: [42, 28, 96] }, { fL: AL, fR: AR }),
         DX(TB, { base: [53, 6], pel: [0, 0, 76], pitch: 34, hR: [40, -10, 102], hL: [42, 28, 96] }, { fL: BL, fR: [65, 24, 20] })],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [33, TA_TIED, D(TB, { hR: [60, 14, 114], hL: [44, 17, 110] })],
    [38, TA_SEAT, TB, { ease: 'out', easeA: 'hold' }],
  ],
  marks: { setup: [[4, 'Snap']], success: [[16, 'Chin'], [22, 'Head at the hip']], defense: [[15, 'Posture'], [22, 'Head free']] },
});
