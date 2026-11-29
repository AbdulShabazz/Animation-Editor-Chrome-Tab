// Inside tie: from neutral both reach; A keeps the elbows in and shoots both hands inside B's arms to the crook of the
// elbows as the foreheads meet, B's hands land outside on the shoulders. Follow-through: A steps in behind the forehead and
// spreads the elbows, B's arms are opened and B gives ground. Defense: B circles one hand, then the other, down and back
// inside to the biceps; A's hands are knocked outside onto the shoulders and A is the one pushed back.
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { X, DX, IT_A, IT_B, OUTSIDE_TIE } from './poses.mjs';

const [OT_A, OT_B] = OUTSIDE_TIE;
const AL = [-54, 17], AR = [-84, -17], BL = [54, -17], BR = [84, 17];
const IN_R = O('lowerarm_l', [-2, 3, 2], { name: 'Right inside tie on the biceps', blendOut: 2 });
const IN_L = O('lowerarm_r', [-2, -3, 2], { name: 'Left inside tie on the biceps', blendOut: 2 });

// boundary: the inside ties are on, foreheads together; B still has the elbows squeezed in and pushes back with the head
const A12 = X({ base: [-62, 0], pel: [0, 0, 73], pitch: 37, spine: 24, head: -26, hR: IN_R, hL: IN_L, eR: [0.2, -0.3, -1], eL: [0.2, 0.3, -1] }, { fL: AL, fR: AR });
const B12 = X({ base: [62, 0], yaw: 180, pel: [0, 0, 73], pitch: 38, spine: 24, head: -26, hL: IT_B.hL, hR: IT_B.hR, eL: [0.2, 0.4, -0.9], eR: [0.2, -0.4, -0.9] }, { fL: BL, fR: BR });

export default move({
  id: 'InsideTie', name: 'Inside tie', from: 'NEUTRAL', to: 'INSIDE_TIE', failTo: 'OUTSIDE_TIE', actor: 'A',
  setup: [
    [0, NA, NB],
    // both close the distance: A's hands go low and inside, B reaches over the top for the shoulders
    [4, X({ base: [-67, 0], pel: [0, 0, 72], pitch: 34, spine: 25, head: -32, eR: [0.2, -0.3, -1], eL: [0.2, 0.3, -1] }, { fL: AL, fR: AR, hR: [-26, -13, 94], hL: [-26, 13, 94] }), null],
    [5, null, X({ base: [67, 0], yaw: 180, pel: [0, 0, 72], pitch: 34, spine: 25, head: -32 }, { fL: BL, fR: BR, hR: [24, 22, 102], hL: [24, -22, 102] })],
    [8, X({ base: [-64, 0], pel: [0, 0, 73], pitch: 36, spine: 24, head: -28, eR: [0.2, -0.3, -1], eL: [0.2, 0.3, -1] }, { fL: AL, fR: AR, hR: [-8, -17, 96], hL: [-8, 17, 96] }), null],
    [9, null, X({ base: [64, 0], yaw: 180, pel: [0, 0, 73], pitch: 37, spine: 24, head: -28, hL: IT_B.hL, hR: IT_B.hR, eL: [0.2, 0.4, -0.9], eR: [0.2, -0.4, -0.9] }, { fL: BL, fR: BR })],
    [12, A12, B12],
  ],
  success: [
    // A steps in behind the forehead and drives the elbows apart
    [16, DX(IT_A, { base: [-61, 0], pel: [0, 0, 72], pitch: 40, hR: IN_R, hL: IN_L }, { fL: [-50, 17, 21], fR: AR }), null, { ease: 'out' }],
    [18, null, DX(IT_B, { base: [62, 0], pel: [0, 0, 74], pitch: 35, head: -24, eL: [0.1, 0.9, -0.3], eR: [0.1, -0.9, -0.3] }, { fL: BL, fR: BR })],
    [22, DX(IT_A, { base: [-58, 0], pel: [0, 0, 73], pitch: 40, hR: IN_R, hL: IN_L }), null],
    // B's arms are open and B has to give ground
    [24, null, DX(IT_B, { base: [64, 0], pel: [0, 0, 76], pitch: 30, spine: 22, head: -24 }, { fL: BL, fR: [88, 17, 21] })],
    [30, DX(IT_A, { base: [-59, 0], pel: [0, 0, 74], pitch: 37, hR: IN_R, hL: IN_L }), null],
    [31, null, DX(IT_B, { base: [63, 0], pel: [0, 0, 75], pitch: 33, eL: [0.1, 0.9, -0.2], eR: [0.1, -0.9, -0.2] })],
    [38, D(IT_A, { hR: IN_R, hL: IN_L }), IT_B, { ease: 'out' }],
  ],
  defense: [
    // B drops the left hand off the shoulder, circles it under the forearm and back inside to the biceps
    [15, null, DX(B12, { pel: [0, 0, 72], pitch: 39, eL: [0.2, 0.3, -1] }, { fL: BL, fR: BR, hL: [-2, -32, 86] })],
    [16, DX(A12, { eR: [0.1, -0.8, -0.3] }, { fL: AL, fR: AR, hR: [6, -34, 100] }), null],
    [19, null, DX(B12, { base: [61, 0], pel: [0, 0, 72], pitch: 39, hL: OT_B.hL, eL: [0.2, 0.3, -1] }, { fL: BL, fR: BR, hR: [-2, 32, 86] }), { ease: 'out' }],
    [20, DX(A12, { hR: OT_A.hR, eR: [0.1, -1, 0.1], eL: [0.1, 0.8, -0.3] }, { fL: AL, fR: AR, hL: [6, 34, 100] }), null],
    // both of B's hands are inside; A's hands sit outside on the shoulders
    [23, null, DX(B12, { base: [61, 0], pel: [0, 0, 72], pitch: 40, hL: OT_B.hL, hR: OT_B.hR, eL: [0.2, 0.3, -1], eR: [0.2, -0.3, -1] }, { fL: BL, fR: BR }), { ease: 'out' }],
    [24, DX(A12, { base: [-62, 0], pel: [0, 0, 74], pitch: 35, hR: OT_A.hR, hL: OT_A.hL, eR: [0.1, -1, 0.1], eL: [0.1, 1, 0.1] }, { fL: AL, fR: AR }), null],
    // B steps in and spreads; A gives ground
    [28, null, DX(OT_B, { base: [59, 0], pel: [0, 0, 72], pitch: 40 }, { fL: [50, -17, 21], fR: BR })],
    [30, DX(OT_A, { base: [-64, 0], pel: [0, 0, 76], pitch: 30, spine: 22, head: -24 }, { fL: AL, fR: [-88, -17, 21] }), null],
    [36, OT_A, OT_B, { ease: 'out' }],
  ],
  marks: { setup: [[8, 'Inside']], success: [[22, 'Arms opened']], defense: [[19, 'B left hand inside'], [23, 'B both inside']] },
});
