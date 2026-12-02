// Spladle (right), a counter to the single leg: B is on a knee with A's left leg and shuffles the trail knee up to finish.
// A sprawls the hips onto B's shoulders, laces the captured leg around that near knee and reaches over the back for the
// far leg. Follow-through: A scoops the far thigh with both arms and sits back; B is rolled over his head with the legs split.
// Defense: B pulls the laced knee back in under him, turns the far hip away and keeps the leg; the single leg is on again.
import { move, D, O } from '../../tools/dsl.mjs';
import { state } from '../../tools/poses_base.mjs';
import { PW, DW, legHug, SPLADLE_HOLD_A, SPLADLE_HOLD_B } from './poses.mjs';
import { nearGrip } from '../legs/poses.mjs';

const [A0, B0] = state('SINGLE', true);
// feet in pair space
const A_L = [-12, 12, 14], A_R = [-68, -26, 14], A_RIN = [-52, -34, 14], A_SIT = [-26, -36, 14];
const B_L = [14, -14, 14], B_R = [74, 20, 12], B_RUP = [52, 24, 12];

const KNEE_L = B0.hL, KNEE_R = B0.hR;                       // B's two hands on A's left knee
const BACK_L = A0.hL, BACK_R = A0.hR;                       // A's two hands on B's upper back
const LOWBACK = O('spine_01', [0, 6, 10], { name: 'Left hand on the low back' });
const bKnee = { fpR: -70, kR: [1, -0.1, -0.5] };

// ---- B: flattened at the boundary, then rolled over the head
const B12 = PW({ base: [24, 0], yaw: 180, pel: [0, 0, 40], pitch: 72, spine: 16, head: -14, hR: KNEE_R, kL: [1, 0.5, 0.2], ...bKnee }, { hL: [-24, -34, 9], fL: B_L, fR: B_RUP });
const B16 = PW({ base: [25, 4], yaw: 180, pel: [0, 0, 50], pitch: 104, spine: 30, head: 10, kL: [1, 0.6, 0.4], kR: [0.6, -1, -0.2], fpL: -30, fpR: -60 },
  { hL: [-34, -22, 9], hR: [-36, 28, 9], fL: [12, -24, 30], fR: [46, 32, 12] });
const B21 = PW({ base: [8, 3], yaw: 180, pel: [0, 0, 68], pitch: 146, spine: 36, head: -20, kL: [0.2, 0.6, 0.6], kR: [0, -1, 0], fpL: -30, fpR: -40 },
  { hL: [-30, -30, 9], hR: [-30, 34, 9], fL: [-50, -34, 96], fR: [0, 60, 18] });
const B26 = PW({ base: [-12, 2], yaw: 180, pel: [0, 0, 58], pitch: 190, spine: 50, head: 30, kL: [0.2, 0.6, 0.6], kR: [0, -1, 0.2], fpL: -30, fpR: -30 },
  { hL: [10, -36, 9], hR: [8, 38, 9], fL: [-72, -40, 84], fR: [-36, 62, 16] });
// kick against the split before the hold settles
const B32 = DW(SPLADLE_HOLD_B, { base: [-24, 2], pel: [0, 0, 52], pitch: 198, spine: 44, head: 22 }, { hL: [26, -30, 9], hR: [24, 38, 9], fL: [-82, -40, 80], fR: [-50, 66, 24] });

const sit = { kL: [0.3, 0.4, 1], kR: [0.6, -0.5, 1], fpL: -20 };

export default move({
  id: 'Spladle', name: 'Spladle', side: 'R', from: 'SINGLE (A held)', to: 'SPLADLE', failTo: 'SINGLE (A held)', actor: 'A',
  share: { frame: 14, mode: 'hold', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, A0, B0],
    // B shuffles the trail knee up and drives in to finish
    [3, null, DW(B0, { base: [30, 0], pel: [0, 0, 48], pitch: 56, spine: 22, head: -16 }, { fL: B_L, fR: B_RUP })],
    // A sprawls: the hips go back and down on B's shoulders
    [5, DW(A0, { base: [-40, -4], pel: [0, 0, 73], pitch: 52, spine: 20, head: -30 }, { fL: [-10, 12, 16], fR: A_R }), null, { ease: 'out' }],
    [8, PW({ base: [-32, -2], pel: [0, 0, 76], pitch: 58, spine: 20, head: -28, hL: LOWBACK, fpL: -20, kL: [1, 0.6, 0] }, { hR: [22, -22, 58], fL: [4, 30, 22], fR: [-58, -25, 20] }),
        PW({ base: [26, 0], yaw: 180, pel: [0, 0, 44], pitch: 62, spine: 18, head: -16, hL: KNEE_L, hR: KNEE_R, kL: [1, 0.5, 0.2], ...bKnee }, { fL: B_L, fR: B_RUP })],
    // boundary: the captured leg is laced around B's near knee, the right hand reaches down the far side for the thigh
    [12, PW({ base: [-18, 2], pel: [0, 0, 66], pitch: 60, spine: 22, head: -26, hL: LOWBACK, fpL: -30, kL: [1, 0.7, 0.1], kR: [1, -0.7, 0] }, { hR: [14, -26, 44], fL: [24, 36, 13], fR: A_RIN }), B12, { easeA: 'in' }],
  ],
  success: [
    // both arms scoop the far thigh, A starts to sit back and B's hips come up
    [16, PW({ base: [-30, 0], pel: [0, 0, 52], pitch: 40, spine: 26, head: -20, ...legHug(B16), fpL: -30, kL: [1, 0.8, 0.3] }, { fL: [14, 44, 14], fR: A_RIN }), B16, { ease: 'out' }],
    // A sits; B goes over his head, posting both hands
    [21, PW({ base: [-48, 0], pel: [0, 0, 30], pitch: 8, spine: 30, head: -10, ...legHug(B21), ...sit }, { fL: [-6, 52, 26], fR: [-28, -34, 14] }), B21],
    // B is on the shoulders, the legs are pulled apart
    [26, PW({ base: [-58, 0], pel: [0, 0, 22], pitch: -8, spine: 30, head: -6, ...legHug(B26), ...sit }, { fL: [-22, 52, 28], fR: A_SIT }), B26, { easeB: 'in' }],
    // he kicks against the split and bridges the hips; A leans back and holds
    [32, PW({ base: [-60, 0], pel: [0, 0, 22], pitch: -20, spine: 28, head: -2, ...legHug(B32), ...sit }, { fL: [-32, 52, 30], fR: A_SIT }), B32],
    [40, SPLADLE_HOLD_A, SPLADLE_HOLD_B, { ease: 'out' }],
  ],
  defense: [
    // (the grips of SINGLE are a hair off the position's own until the last key, which seats them afresh: the Fail ends exactly
    // on the game's SINGLE with the roles exchanged; 2026-12-01)
    // B pulls the laced knee back in under him and circles the hips away from the reach; the lace and the hand come up empty
    [15, PW({ base: [-22, 2], pel: [0, 0, 70], pitch: 58, spine: 22, head: -26, hL: LOWBACK, fpL: -30, kL: [1, 0.6, 0.1], kR: [1, -0.7, 0] }, { hR: [16, -20, 54], fL: [20, 40, 16], fR: A_RIN }),
         nearGrip(PW({ base: [28, 12], yaw: 194, pel: [0, 0, 44], pitch: 66, spine: 18, head: -18, hL: KNEE_L, hR: KNEE_R, kL: [1, 0.3, 0.2], ...bKnee }, { fL: [18, -10, 14], fR: [60, 16, 12] })), { easeB: 'out' }],
    // he drives up into the leg again; A has to get the hips back and hop on the standing foot
    [21, nearGrip(DW(A0, { base: [-36, -4], pel: [-4, 0, 78], pitch: 44, spine: 22, head: -30 }, { fL: [-8, 14, 17], fR: [-60, -30, 20] })),
         nearGrip(DW(B0, { base: [36, 6], yaw: 186, pel: [0, 0, 47], pitch: 56, spine: 20, head: -20 }, { fL: [16, -13, 14], fR: [72, 18, 12] })), { easeA: 'out' }],
    [28, nearGrip(DW(A0, { pel: [-6, 0, 77], pitch: 43 }, { fL: A_L, fR: A_R })), nearGrip(DW(B0, { pel: [0, 0, 51], pitch: 39 }, { fL: B_L, fR: B_R }))],
    [33, A0, B0, { ease: 'out' }],
  ],
  marks: { success: [[16, 'Far leg scooped'], [26, 'Shoulders']], defense: [[15, 'Knee pulled in']] },
});
