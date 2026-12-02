// Arm chop to a breakdown (right): from the referee's position A slides the left hand to the crook of B's near
// elbow, loads the chest on B's back, then chops the elbow forward while the right arm (tight waist) drives
// forward and across; the near arm folds, the shoulder hits the mat and B is flattened.
// Defense: B locks the arm, posts the hand back out wide and sits the hips back into A, who is bumped off the drive.
import { move, D, O } from '../../tools/dsl.mjs';
import { OA, OB, KA, KB, BREAK_A, BREAK_B } from '../../tools/poses_base.mjs';
import { M } from './poses.mjs';

// mat points (pair space) of the planted limbs in the referee's position
const A_FL = [7, 48, 14], A_FR = [-42, 25, 11];          // A: left foot flat, right knee down
const CHOP = O('lowerarm_l', [-3, 2, 3], { name: 'Left hand in the crook of the near elbow' });
const WAIST = OA.hR;

export default move({
  id: 'ArmChopBreakdown', name: 'Arm chop to a breakdown', side: 'R', from: 'TOP', to: 'BROKEN', failTo: 'TOP', actor: 'A',
  share: { frame: 12, mode: 'mid', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, OA, OB],
    // the hand slides from the upper arm to the crook of the elbow; A rises on the toes to load the chest
    [3, M(OA, { pel: [0, 0, 59], pitch: 57, head: -32, hL: CHOP }, { fL: A_FL, fR: A_FR }), null, { ease: 'out' }],
    // B feels the hand: braces the near arm wider, sinks the hips back and lifts the head
    [5, null, D(OB, { pel: [-6, 0, 44], pitch: 82, spine: -6, head: -42, hL: [64, 28, 8], eL: [-0.5, 0.8, 0.1] })],
    [8, M(OA, { base: [-3, 19], pel: [0, 0, 57], pitch: 64, spine: 16, head: -36, hL: CHOP }, { fL: A_FL, fR: A_FR }), null],
    // boundary: chest heavy on the back, hips in, the chopping hand has just started to move the elbow
    [11, M(OA, { base: [0, 17], pel: [0, 0, 54], pitch: 70, spine: 14, head: -34, hL: CHOP }, { fL: A_FL, fR: A_FR }),
         D(OB, { pel: [0, 0, 45], pitch: 85, roll: -4, spine: -4, head: -34, hL: [66, 27, 8], eL: [-0.1, 0.9, -0.2], hR: [63, -24, 8] }), { easeA: 'in' }],
  ],
  success: [
    // the elbow is chopped forward: the forearm lands on the mat, the near shoulder drops, the far hand reaches to post
    [15, M(BREAK_A, { base: [4, 15], yaw: -12, pel: [0, 0, 50], pitch: 72, hL: CHOP, hR: WAIST }, { fL: [2, 50, 13], fR: A_FR }),
         D(OB, { pel: [5, 0, 41], pitch: 90, roll: -9, spine: -2, head: -22, hyaw: -12, hL: [72, 24, 7], eL: [0.7, 0.5, -0.5], hR: [66, -28, 8] }), { ease: 'out' }],
    // A drives forward and across; B's chest hits and the knees slide back
    [20, M(BREAK_A, { base: [6, 12], yaw: -12, pel: [0, 0, 44], pitch: 76, spine: 10, hL: CHOP, hR: WAIST }, { fL: [-18, 56, 13], fR: [-50, 25, 12] }),
         D(BREAK_B, { pel: [6, 0, 28], roll: -10, head: -14, hyaw: -16, hL: [70, 28, 8], eL: [0.4, 0.9, -0.2], hR: [70, -30, 8], fL: [-58, 18, 11], fR: [-52, -18, 11] })],
    // B is flat; the hips still try to rise once, A's weight keeps them down
    [26, M(KA, { base: [2, 16], pel: [0, 0, 38], pitch: 78, hR: WAIST }, { fL: [-40, 60, 12], fR: [-58, 24, 12] }),
         D(KB, { pel: [4, 0, 19], roll: -5, head: -10, hyaw: -10, hL: [64, 30, 9], hR: [66, -30, 9], fL: [-70, 20, 12], fR: [-64, -20, 12] }), { easeB: 'out' }],
    [31, null, D(KB, { pel: [2, 0, 22], pitch: 85, head: -22, hL: [58, 32, 9], hR: [62, -32, 9], fL: [-72, 20, 12], fR: [-72, -20, 12] })],
    [33, D(KA, { pel: [0, 0, 39], pitch: 77 }), null],
    [40, KA, KB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B locks the elbow, re-posts the hand wide and starts to sit back before the chest can settle
    [15, M(OA, { base: [-4, 19], pel: [0, 0, 56], pitch: 63, spine: 18, head: -32, hL: CHOP }, { fL: A_FL, fR: A_FR }),
         D(OB, { pel: [-7, 0, 44], pitch: 83, spine: -8, head: -44, hL: [57, 32, 8], hR: [57, -24, 8], eL: [-0.7, 0.7, 0.1] }), { easeB: 'out' }],
    // the hips come back into A's lap; A is bumped up and back and the hand slips from the elbow to the upper arm
    [21, M(OA, { base: [-15, 23], pel: [0, 0, 60], pitch: 50, spine: 24, head: -26 }, { fL: A_FL, fR: A_FR }),
         D(OB, { pel: [-17, 0, 41], pitch: 84, spine: -10, head: -46, hL: [57, 32, 8], hR: [57, -24, 8], eL: [-0.7, 0.7, 0.1] })],
    [24, null, D(OB, { pel: [-16, 0, 41], pitch: 82, spine: -10, head: -44, hL: [57, 32, 8], hR: [57, -24, 8], eL: [-0.7, 0.7, 0.1] })],
    // B comes back up to a square base; A settles the chest and the waist again
    [29, M(OA, { base: [-10, 21], pel: [0, 0, 57], pitch: 57 }, { fL: A_FL, fR: A_FR }),
         D(OB, { pel: [-7, 0, 45], pitch: 83, spine: -5, head: -36, hL: [57, 32, 8], hR: [57, -24, 8] })],
    [36, OA, OB, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[15, 'Chop'], [20, 'Chest down']], defense: [[15, 'Post']] },
});
