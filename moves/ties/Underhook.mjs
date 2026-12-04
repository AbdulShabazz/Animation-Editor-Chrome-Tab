// Underhook (right): from the collar tie A drops the collar hand, pummels the right arm under B's left arm and steps the
// hips in; B pinches the elbow and squares. Follow-through: A drives up, hand on the back of the shoulder, B is lifted and turned.
// Defense: B whizzers hard, drops the hip away and limp-arms the arm out; both step back to neutral.
// Calmed 2026-12-03 (defense: no circling off after the limp arm, B's trail foot steps once instead of twice).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, NA, NB } from '../../tools/poses_base.mjs';
import { X, DX, UH_A, UH_B } from './poses.mjs';

const AL = [-29, 12], AR = [-71, -26], AR1 = [-50, -30], BL = [29, -12], BR = [71, 26];
const SHALLOW = O('upperarm_l', [5, -4, -7], { name: 'Right arm under the armpit' });

// boundary: the arm is through but shallow, the right foot has stepped in; B squares with the elbow clamped on the arm
const A12 = X({ base: [-42, -14], yaw: 6, pel: [0, 0, 72], pitch: 34, spine: 20, stw: 10, head: -26, hyaw: -10, shR: 10,
  hR: SHALLOW, hL: TA.hL, eR: [0.2, -0.6, -0.8] }, { fL: AL, fR: AR1 });
const B12 = X({ base: [50, 4], yaw: 182, pel: [-2, 0, 76], pitch: 34, spine: 20, head: -26, hyaw: 8,
  hL: O('upperarm_r', [5, 3, -2], { name: 'Left hand blocks the shoulder' }), hR: UH_B.hR, eL: [0.1, 0.3, -1] }, { fL: BL, fR: BR });

export default move({
  id: 'Underhook', name: 'Underhook', side: 'R', from: 'TIE', to: 'UNDERHOOK', failTo: 'NEUTRAL', actor: 'A',
  share: { frame: 14, mode: 'avg' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, TA, D(TB, { hL: { ...TB.hL, blendOut: 2 } })],     // TB; the hand on the elbow lets go at once
    // A lets go of the collar and dips the right hand inside B's left arm; B feels it and clamps the elbow to the ribs
    [4, DX(TA, { pel: [0, 0, 73], pitch: 40, spine: 24, stw: 8, head: -28 }, { hR: [6, -8, 100] }), null],
    [6, null, DX(TB, { pel: [-2, 0, 77], pitch: 35, spine: 21, head: -27, eL: [0.1, 0.3, -1] }, { hL: [8, -14, 99] })],
    // the hand swims under the armpit while the right foot steps in
    [8, X({ base: [-43, -11], yaw: 3, pel: [0, 0, 72], pitch: 38, spine: 22, stw: 8, head: -27, hyaw: -6,
      hR: O('upperarm_l', [1, -5, -12]), hL: TA.hL, eR: [0.2, -0.6, -0.8] }, { fL: AL, fR: [-60, -28, 21] }), null],
    [12, A12, B12, { easeA: 'in' }],
  ],
  success: [
    // hips in: the left foot steps under B and A drives up through the armpit
    [16, X({ base: [-33, -14], yaw: 8, pel: [0, 0, 74], pitch: 29, spine: 18, stw: 10, head: -24, hyaw: -12, shR: 16,
      hR: UH_A.hR, hL: UH_A.hL, eR: [0.2, -0.6, -0.8] }, { fL: [-21, 10, 21], fR: AR1 }), null, { ease: 'out' }],
    [18, null, DX(UH_B, { base: [46, 4], yaw: 178, pel: [-1, 0, 79], pitch: 24, roll: 4, spine: 16, head: -20, shL: 14 }, { fL: BL, fR: BR })],
    // B's shoulder is jacked up; B hops the right foot under to stay standing
    [22, DX(UH_A, { pel: [0, 0, 78], pitch: 20, shR: 26 }, { fL: [-14, 8], fR: AR1 }), null],
    [25, null, DX(UH_B, { base: [42, 5], pel: [0, 0, 85], pitch: 8, roll: 13, spine: 8, head: -8, shL: 30 }, { fL: BL, fR: [66, 25, 22] })],
    [30, DX(UH_A, { pel: [0, 0, 77], pitch: 22 }, { fL: [-14, 8], fR: [-46, -33, 20] }), DX(UH_B, { pel: [0, 0, 83], pitch: 12, roll: 10 }, { fL: BL, fR: [60, 24] })],
    [38, UH_A, UH_B, { ease: 'out' }],
  ],
  defense: [
    // whizzer: B drives the left shoulder down over the arm and kicks the hips back and away
    [16, null, X({ base: [54, 6], yaw: 172, pel: [-4, 0, 74], pitch: 36, roll: -10, spine: 20, stw: 8, head: -24,
      hL: O('upperarm_r', [-6, -6, -12], { name: 'Whizzer' }), hR: UH_B.hR, eL: [0.3, 0.8, 0.3] }, { fL: BL, fR: [82, 19, 19] }), { ease: 'out' }],
    [18, DX(A12, { base: [-40, -13], yaw: 8, pel: [0, 0, 65], pitch: 50, roll: 9, spine: 24, head: -16 }, { fL: AL, fR: AR1 }), null],
    // limp arm: B throws the arm forward and down through the hole and steps straight back
    [22, DX(A12, { base: [-40, -12], yaw: 6, pel: [2, 0, 65], pitch: 52, roll: 5, spine: 22, head: -14, hL: [44, 14, 84] }, { fL: AL, fR: AR1, hR: [16, -24, 82] }),
         X({ base: [64, 6], yaw: 174, pel: [-2, 0, 71], pitch: 42, roll: -6, spine: 20, head: -26,
           hR: [38, -16, 90], eL: [0, 0.4, -1] }, { fL: [42, -9, 21], fR: [84, 17], hL: [18, -18, 60] })],
    [28, X({ base: [-54, -4], pel: [0, 0, 69], pitch: 40, spine: 22, head: -28, hL: [42, 16, 90], hR: [44, -14, 86] }, { fL: AL, fR: [-68, -24, 21] }),
         X({ base: [70, 3], yaw: 178, pel: [0, 0, 71], pitch: 34, spine: 24, head: -32, hL: [40, 16, 90], hR: [42, -16, 92] }, { fL: [54, -17], fR: [84, 17] })],
    [33, DX(NA, { base: [-64, -1], pel: [0, 0, 71], pitch: 33 }, { fL: [-42, 15, 21], fR: [-84, -17] }), DX(NB, { base: [70, 1], pel: [0, 0, 72] }, { fL: [54, -17], fR: [84, 17] })],
    [39, NA, NB, { ease: 'out' }],
  ],
  marks: { success: [[22, 'Underhook deep']], defense: [[16, 'Whizzer'], [22, 'Limp arm']] },
});
