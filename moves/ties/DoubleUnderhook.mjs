// Double underhooks: from the collar tie A swims the right arm, then the left, inside B's arms and steps in to
// body-lock range; B pinches the elbows and posts. Follow-through: A steps the hips under, B is stood up with the elbows
// flared and the weight on the heels; both settle into the position and hold it.
// Defense: B drops the hips back and pinches double overhooks and holds them; A cannot lock, both re-tie.
// Calmed 2026-12-03 (no extra lift and lean back after the hips are in, no creeping while the overhooks hold; one settle key).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB } from '../../tools/poses_base.mjs';
import { X, DX, DU_A, DU_B } from './poses.mjs';
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)

const AL = [-29, 12], AR = [-71, -26], AR1 = [-48, -28], BL = [29, -12], BR = [71, 26];
const LAT_R = O('spine_03', [3, -17, -8], { name: 'Right hand under the arm, on the ribs' });
const LAT_L = O('spine_03', [3, 17, -8], { name: 'Left hand under the arm, on the ribs' });
const OVER_L = O('lowerarm_r', [3, 5, -5], { name: 'Left overhook', blendOut: 3 });
const OVER_R = O('lowerarm_l', [3, -5, -5], { name: 'Right overhook', blendOut: 3 });
const POST_L = O('upperarm_r', [4, 3, 0], { name: 'Left hand posts on the shoulder' });
const POST_R = O('upperarm_l', [4, -3, 0], { name: 'Right hand posts on the shoulder' });

// boundary: both arms are inside but shallow, level lowered, right foot stepped in; B posts on the shoulders, elbows squeezing
const A13 = X({ base: [-38, -8], pel: [0, 0, 70], pitch: 36, spine: 22, head: -24, hyaw: 14, hR: LAT_R, hL: LAT_L,
  eR: [0.1, -0.8, -0.6], eL: [0.1, 0.8, -0.6] }, { fL: AL, fR: AR1 });
const B13 = X({ base: [50, 6], yaw: 180, pel: [-3, 0, 75], pitch: 36, spine: 20, head: -26, hyaw: 10, hL: POST_L, hR: POST_R,
  eL: [0.2, 0.5, -0.8], eR: [0.2, -0.5, -0.8] }, { fL: BL, fR: BR });

// defense: B's hips back with the double overhooks, A stretched out with the arms trapped (each held from 18 / 20 to 25)
const SPRAWL_B = X({ base: [60, 7], yaw: 180, pel: [-4, 0, 68], pitch: 52, spine: 18, head: -34, hyaw: 10, hL: OVER_L, hR: OVER_R,
  eL: [0.3, 0.3, -0.9], eR: [0.3, -0.3, -0.9] }, { fL: [40, -14], fR: BR });
const STRETCH_A = DX(A13, { base: [-36, -8], pel: [2, 0, 66], pitch: 50, spine: 20, head: -16 }, { fL: AL, fR: AR1 });

export default move({
  id: 'DoubleUnderhook', name: 'Double underhooks', from: 'TIE', to: 'DOUBLE_UNDERHOOK', failTo: 'TIE', actor: 'A',
  setup: [
    [0, TA, D(TB, { hL: { ...TB.hL, blendOut: 2 } })],     // TB; the hand on the elbow lets go at once
    // the collar hand dips inside B's left arm; B clamps that elbow
    [4, DX(TA, { pel: [0, 0, 73], pitch: 40, spine: 24, stw: 8, head: -28 }, { hR: [6, -8, 100] }), null],
    [6, null, DX(TB, { pel: [-2, 0, 77], pitch: 35, spine: 21, head: -27, eL: [0.1, 0.3, -1] }, { hL: [8, -14, 99] })],
    // right arm under; the left hand lets go of the elbow and swims inside the other arm as the right foot steps
    [8, X({ base: [-43, -9], yaw: 2, pel: [0, 0, 71], pitch: 38, spine: 22, stw: 6, head: -26, hyaw: 8,
      hR: O('upperarm_l', [1, -5, -12]), eR: [0.2, -0.6, -0.8], eL: [0.1, 0.6, -0.8] }, { fL: AL, fR: [-60, -27, 21], hL: [8, 16, 96] }), null],
    [10, null, DX(TB, { base: [50, 7], pel: [-3, 0, 76], pitch: 36, spine: 21, head: -27, hL: POST_L, eL: [0.2, 0.5, -0.8] }, { fL: BL, fR: BR })],
    [13, A13, B13, { easeA: 'in' }],
  ],
  success: [
    // penetration step between B's feet, hips driving under
    [17, X({ base: [-27, -8], pel: [0, 0, 72], pitch: 27, spine: 20, head: -20, hyaw: 16, hR: DU_A.hR, hL: DU_A.hL,
      eR: [0.1, -0.8, -0.6], eL: [0.1, 0.8, -0.6] }, { fL: [-14, 12, 21], fR: AR1 }), null, { ease: 'out' }],
    [19, null, DX(DU_B, { base: [44, 6], pel: [-2, 0, 79], pitch: 20, spine: 16, head: -18, shL: 8, shR: 8, eL: [0.2, 0.9, 0], eR: [0.2, -0.9, 0] }, { fL: BL, fR: BR })],
    [22, DX(DU_A, { base: [-16, -8], pel: [0, 0, 74], pitch: 19 }, { fL: [0, 12], fR: [-38, -27, 21] }), null],
    // B is stood up, elbows flared, and steps the trail foot in under the hips
    [25, null, DX(DU_B, { base: [34, 6], pel: [-3, 0, 85], pitch: 4, spine: 10, head: -6 }, { fL: BL, fR: [63, 24, 22] })],
    // both settle into the position (one key each) and hold it
    [28, DU_A, null, { ease: 'inout' }],
    [31, null, DU_B, { ease: 'inout' }],
    [38, DU_A, DU_B, { ease: 'out' }],
  ],
  defense: [
    // B shoots the hips back (lead foot hops back) and squeezes both arms above the elbows: double overhooks
    [15, null, X({ base: [55, 7], yaw: 180, pel: [-4, 0, 71], pitch: 45, spine: 19, head: -30, hyaw: 10, hL: OVER_L, hR: OVER_R,
      eL: [0.3, 0.3, -0.9], eR: [0.3, -0.3, -0.9] }, { fL: [35, -13, 20], fR: BR })],
    [18, null, SPRAWL_B, { ease: 'out' }],
    // A is stretched out with the arms trapped on the ribs; the hands cannot meet behind the back. Both hold still
    [20, STRETCH_A, null],
    [25, STRETCH_A, SPRAWL_B],
    // A backs the arms out; both come up and reach for the collar again
    [31, DX(TA, { base: [-46, -8], pel: [0, 0, 72], pitch: 42, hR: [40, -10, 100], hL: [42, 28, 94] }, { fL: AL, fR: [-60, -27, 21] }),
         DX(TB, { base: [55, 8], pel: [0, 0, 72], pitch: 43, hR: [40, -10, 100], hL: [42, 28, 94] }, { fL: [34, -13, 20], fR: BR })],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [36, TA_TIED, D(TB, { hR: [60, 14, 114], hL: [44, 17, 110] })],
    [41, TA_SEAT, TB, { ease: 'out', easeA: 'hold' }],
  ],
  marks: { success: [[22, 'Hips in'], [25, 'Lift']], defense: [[18, 'Hips back'], [25, 'Overhooks']] },
});
