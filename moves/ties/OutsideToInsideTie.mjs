// Outside to inside tie: both reach from neutral and B wins the first exchange: B's hands are inside on the biceps, A's hands
// are outside on the triceps. A circles the right hand down under the forearm and up inside; B squeezes and pulls.
// Follow-through: the left hand circles in as well, A has both inside ties and spreads B's arms.
// Defense: B clamps the elbows to the ribs, re-takes the biceps and keeps inside position; A's hands end outside again.
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { X, DX, IT_A, IT_B, OUTSIDE_TIE } from './poses.mjs';

const [OT_A, OT_B] = OUTSIDE_TIE;
const AL = [-54, 17], AR = [-84, -17], BL = [54, -17], BR = [84, 17];
// B's inside ties (same places as in OUTSIDE_TIE) that let go quickly when A's arm circles out of them
const B_IN_L = O('lowerarm_r', [2, 3, 2], { name: 'Left inside tie on the biceps', blendOut: 2 });
const B_IN_R = O('lowerarm_l', [2, -3, 2], { name: 'Right inside tie on the biceps', blendOut: 2 });
const TIGHT_A = { eR: [0.2, -0.3, -1], eL: [0.2, 0.3, -1] }, WIDE_A = { eR: [0.1, -1, 0.1], eL: [0.1, 1, 0.1] };
const TIGHT_B = { eL: [0.2, 0.3, -1], eR: [0.2, -0.3, -1] }, WIDE_B = { eL: [0.1, 1, 0.1], eR: [0.1, -1, 0.1] };

const A_BODY = { base: [-63, 0], pel: [0, 0, 73], pitch: 37, spine: 24, head: -26 };
const B_BODY = { base: [63, 0], yaw: 180, pel: [0, 0, 73], pitch: 37, spine: 24, head: -26 };
// boundary: A's right hand has circled under the forearm and is coming up inside; B's left hand has been stripped off the
// biceps, the right one still holds
const A14 = X({ ...A_BODY, hL: OT_A.hL, eR: [0.2, -0.2, -1], eL: [0.1, 1, 0.1] }, { fL: AL, fR: AR, hR: [6, -15, 90] });
const B14 = X({ ...B_BODY, pel: [0, 0, 72], pitch: 39, hR: B_IN_R, eL: [0.2, 0.5, -0.8], eR: [0.2, -0.3, -1] }, { fL: BL, fR: BR, hL: [-10, -31, 98] });

export default move({
  id: 'OutsideToInsideTie', name: 'Outside to inside tie', from: 'NEUTRAL', to: 'INSIDE_TIE', failTo: 'OUTSIDE_TIE', actor: 'A',
  share: { frame: 15, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, NA, NB],
    // both reach; B is lower and quicker to the inside, A's hands land outside on the triceps
    [3, X({ base: [-67, 0], pel: [0, 0, 72], pitch: 33, spine: 25, head: -32 }, { fL: AL, fR: AR, hR: [-26, -24, 102], hL: [-26, 24, 102] }), null],
    [4, null, X({ base: [67, 0], yaw: 180, pel: [0, 0, 71], pitch: 35, spine: 25, head: -32, ...TIGHT_B }, { fL: BL, fR: BR, hR: [26, 13, 94], hL: [26, -13, 94] })],
    [7, X({ ...A_BODY, hR: OT_A.hR, hL: OT_A.hL, ...WIDE_A }, { fL: AL, fR: AR }),
        X({ ...B_BODY, hL: B_IN_L, hR: B_IN_R, ...TIGHT_B }, { fL: BL, fR: BR })],
    // A drops the right hand off the triceps and circles it down under B's forearm; B pulls on the other arm
    [10, X({ ...A_BODY, pel: [0, 0, 72], pitch: 38, hL: OT_A.hL, eR: [0.2, -0.6, -0.8], eL: [0.1, 1, 0.1] }, { fL: AL, fR: AR, hR: [2, -35, 84] }), null],
    [11, null, X({ ...B_BODY, pel: [0, 0, 72], pitch: 39, hL: B_IN_L, hR: B_IN_R, ...TIGHT_B }, { fL: BL, fR: BR })],
    [14, A14, B14],
  ],
  success: [
    // right inside tie on; the left hand circles down and in the same way
    [17, X({ ...A_BODY, hR: IT_A.hR, eR: [0.2, -0.3, -1], eL: [0.2, 0.6, -0.8] }, { fL: AL, fR: AR, hL: [2, 35, 84] }), null],
    [18, null, X({ ...B_BODY, hL: IT_B.hL, eL: [0.1, 0.9, -0.3], eR: [0.2, -0.5, -0.8] }, { fL: BL, fR: BR, hR: [-10, 31, 98] })],
    [22, X({ ...A_BODY, base: [-62, 0], hR: IT_A.hR, hL: IT_A.hL, ...TIGHT_A }, { fL: AL, fR: AR }), null, { ease: 'out' }],
    [23, null, X({ ...B_BODY, pel: [0, 0, 74], pitch: 36, hL: IT_B.hL, hR: IT_B.hR, eL: [0.1, 0.9, -0.3], eR: [0.1, -0.9, -0.3] }, { fL: BL, fR: BR })],
    // A steps in behind the forehead and spreads; B's arms are opened and B gives ground
    [27, DX(IT_A, { base: [-61, 0], pel: [0, 0, 72], pitch: 40 }, { fL: [-50, 17, 21], fR: AR }), null],
    [30, null, DX(IT_B, { pel: [0, 0, 76], pitch: 30, spine: 22, head: -24 }, { fL: BL, fR: [88, 17, 21] })],
    [32, DX(IT_A, { base: [-59, 0], pel: [0, 0, 73], pitch: 39 }), null],
    [37, IT_A, IT_B, { ease: 'out' }],
  ],
  defense: [
    // B clamps the left elbow to the ribs and takes the biceps again; A's hand is shut out and has to go back outside
    [16, null, X({ ...B_BODY, base: [62, 0], pel: [0, 0, 72], pitch: 40, hL: B_IN_L, hR: B_IN_R, eL: [0.3, 0.1, -1], eR: [0.2, -0.3, -1] }, { fL: BL, fR: BR }), { ease: 'out' }],
    [17, X({ ...A_BODY, hL: OT_A.hL, eR: [0.2, -0.7, -0.6], eL: [0.1, 1, 0.1] }, { fL: AL, fR: AR, hR: [4, -36, 88] }), null],
    // A goes back to the triceps and tries the left hand; that elbow is clamped too
    [21, X({ ...A_BODY, hR: OT_A.hR, eR: [0.1, -1, 0.1], eL: [0.2, 0.6, -0.8] }, { fL: AL, fR: AR, hL: [2, 35, 84] }), null],
    [22, null, X({ ...B_BODY, base: [62, 0], pel: [0, 0, 72], pitch: 40, hL: B_IN_L, hR: B_IN_R, eL: [0.3, 0.1, -1], eR: [0.3, -0.1, -1] }, { fL: BL, fR: BR })],
    [26, X({ ...A_BODY, pel: [0, 0, 74], pitch: 35, hR: OT_A.hR, hL: OT_A.hL, ...WIDE_A }, { fL: AL, fR: AR }), null],
    // B steps in and spreads the elbows; A gives ground with the arms open
    [28, null, DX(OT_B, { base: [59, 0], pel: [0, 0, 72], pitch: 40 }, { fL: [50, -17, 21], fR: BR })],
    [31, DX(OT_A, { pel: [0, 0, 76], pitch: 30, spine: 22, head: -24 }, { fL: AL, fR: [-88, -17, 21] }), null],
    [37, OT_A, OT_B, { ease: 'out' }],
  ],
  marks: { setup: [[7, 'B inside, A outside'], [10, 'Right hand circles']], success: [[17, 'Right inside'], [22, 'Both inside']], defense: [[16, 'Elbows clamped'], [26, 'A outside']] },
});
