// Body lock inside trip (right), "Body Lock Inside-Trip Success (Top / Down)" and "Body Lock Inside-Trip Fail".
// Setup: from the collar tie A pummels both arms inside, steps in and locks his hands around B's waist (the game's body
// lock), then steps the right leg between B's feet and hooks it behind B's left calf from the inside.
// Success: A drives chest to chest over the hooked leg; B cannot step back, hops once and goes down backward onto his
// seat and back, turns at once to his left side and on to his knees to save his back, and A rides the turn and covers (TOP).
// Defense: B whizzers the right arm, lifts the leg up and back over the hook, plants it wide and shoots the hips back;
// the lock is stretched and breaks, A pulls the arm out and both work back to the collar tie (TIE).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB } from '../../tools/poses_base.mjs';
import { X, DX } from '../ties/poses.mjs';
import { lay, grip, mat, coverToTop, BASE_A, BASE_B } from './poses.mjs';

const AL = [-29, 12], BL = [29, -12], BR = [71, 26];                               // tie feet (pair space)
const AL1 = [0, 12], AR1 = [-48, -28], AR2 = [-36, -26];                           // A's feet as he walks in
const HOOK = [40, -9, 22];                                                         // A's right ankle behind B's left calf
const LAT_R = O('spine_03', [3, -17, -8], { name: 'Right hand under the arm, on the ribs' });
const LAT_L = O('spine_03', [3, 17, -8], { name: 'Left hand under the arm, on the ribs' });
const DU_L = O('spine_03', [13, 9, 2], { name: 'Left underhook, hand on the back' }), DU_R = O('spine_03', [13, -9, 2], { name: 'Right underhook, hand on the back' });
const LOCK_L = O('spine_02', [10, 11, -2], { name: 'Body lock, left arm around the waist' });
const LOCK_R = O('spine_01', [10, -11, 4], { name: 'Body lock, right arm around the waist' });
const POST_L = O('upperarm_r', [4, 3, 0], { name: 'Left hand posts on the shoulder' });
const POST_R = O('upperarm_l', [4, -3, 0], { name: 'Right hand posts on the shoulder' });
const WHIZ = O('lowerarm_r', [2, -3, -6], { name: 'Whizzer over the right arm, hand under the elbow' });
const SLIP_R = O('upperarm_l', [-2, -4, -14], { name: 'Right arm trapped under the whizzer' });
const elbows = { eR: [0.1, -0.8, -0.6], eL: [0.1, 0.8, -0.6] };

// boundary: the lock is tight, the right leg is hooked inside; B is tall with the whizzer in, weight still on both feet
const A22 = mat({ base: [-5, -6], yaw: -4, pel: [0, 0, 69], pitch: 12, spine: 18, head: -12, hyaw: -22, hL: LOCK_L, hR: LOCK_R, ...elbows, kR: [0.4, 0.8, -0.4] },
  { fL: [...AL1, 14, 6], fR: [...HOOK, -60] });
const B22 = mat({ base: [33, 5], yaw: 180, pel: [-3, 0, 84], pitch: 3, spine: 12, head: -8, hyaw: -20, hL: WHIZ, hR: POST_R, eL: [0, 0.8, 0.4] },
  { fL: [...BL, 14], fR: [58, 23, 14] });

// success: B on the seat and back, then turning to the left side and to the knees
const b34 = { base: [57, 6], yaw: 180, pel: [0, 0, 21], pitch: -45, spine: 24, head: 0 };
const a34 = { base: [30, -9], yaw: -2, pel: [0, 0, 40], pitch: 40, spine: 12, head: -12, hyaw: -30, fpR: -70 };
const b38 = { base: [50, -2], yaw: 0, pel: [0, 0, 20], pitch: 80, twist: -115, spine: 14, head: 4 };
const a38 = { base: [18, 10], yaw: -8, pel: [0, 0, 46], pitch: 64, spine: 16, head: -30, fpR: -70 };
const b43 = { base: [38, -2], yaw: 0, pel: [0, 0, 30], pitch: 88, twist: -30, spine: 0, head: -14, fpL: -75, fpR: -75 };
const a43 = { base: [6, 16], yaw: -10, pel: [0, 0, 47], pitch: 68, spine: 14, head: -34, fpL: -40, fpR: -70 };
const B34 = lay({ ...b34, hL: WHIZ }, {}, { fL: [28, -34, 24], fR: [46, 42, 13, 150], hR: [92, 36, 26], kL: [-0.5, -0.7, 0.5], kR: [-0.3, 0.9, 0.3] });
const B38 = lay(b38, { fL: [10, 2, -66], fR: [24, -8, -52] }, { hL: [108, -34, 9], hR: [84, -32, 10], kL: [0.3, -1, 0.1], eL: [0.3, -0.2, 1], eR: [0.2, -0.5, 0.8] });
const B43 = lay(b43, {}, { fL: [-12, 16, 11, 0], fR: [-16, -16, 11, 0], hL: [90, 26, 9], hR: [94, -26, 9], kL: [0.9, 0.3, 0], kR: [0.9, -0.3, -0.15], eL: [-0.4, 1, 0.1], eR: [-0.4, -1, 0.1] });

export default move({
  id: 'BodyLockInsideTrip', name: 'Body lock inside trip', side: 'R', from: 'TIE', to: 'TOP', failTo: 'TIE', actor: 'A',
  setup: [
    [0, TA, D(TB, { hL: O('lowerarm_r', [0, 0, 1], { blendOut: 2 }) })],     // TB; the hand on the elbow lets go at once
    // pummel: the collar hand dips inside B's left arm; B clamps that elbow
    [3, DX(TA, { pel: [0, 0, 73], pitch: 40, spine: 24, stw: 8, head: -28 }, { hR: [6, -8, 100] }), null],
    [5, null, DX(TB, { pel: [-2, 0, 77], pitch: 35, spine: 21, head: -27, eL: [0.1, 0.3, -1] }, { hL: [8, -14, 99] })],
    // right arm under; the left hand swims inside the other arm as the right foot steps up
    [7, X({ base: [-43, -9], yaw: 2, pel: [0, 0, 71], pitch: 38, spine: 22, stw: 6, head: -26, hyaw: 8,
      hR: O('upperarm_l', [1, -5, -12], { name: 'Right arm under the left arm' }), eR: [0.2, -0.6, -0.8], eL: [0.1, 0.6, -0.8] }, { fL: AL, fR: [-60, -27, 21], hL: [8, 16, 96] }), null],
    [9, null, DX(TB, { base: [50, 7], pel: [-3, 0, 76], pitch: 36, spine: 21, head: -27, hL: POST_L, eL: [0.2, 0.5, -0.8] }, { fL: BL, fR: BR })],
    // both arms inside, level lowered; B posts on the shoulders and squeezes the elbows
    [11, X({ base: [-38, -8], pel: [0, 0, 70], pitch: 36, spine: 22, head: -24, hyaw: 14, hR: LAT_R, hL: LAT_L, ...elbows }, { fL: AL, fR: AR1 }), null],
    [12, null, X({ base: [50, 6], yaw: 180, pel: [-3, 0, 75], pitch: 36, spine: 20, head: -26, hyaw: 10, hL: POST_L, hR: POST_R,
      eL: [0.2, 0.5, -0.8], eR: [0.2, -0.5, -0.8] }, { fL: BL, fR: BR })],
    // penetration step: hips in, the hands slide down the back and lock around the waist
    [15, X({ base: [-26, -7], pel: [0, 0, 72], pitch: 26, spine: 20, head: -18, hyaw: -10, hR: DU_R, hL: DU_L, ...elbows }, { fL: [-14, 12, 21], fR: AR1 }), null],
    [16, null, X({ base: [42, 6], yaw: 180, pel: [-2, 0, 80], pitch: 18, spine: 16, head: -16, hyaw: -14, hL: WHIZ, hR: POST_R, eL: [0, 0.8, 0.4], eR: [0.2, -0.6, -0.6] }, { fL: BL, fR: [64, 24, 20] })],
    // the lock is on: B is stood up and squeezed, his right foot has stepped in under him; A's right foot leaves the mat
    [18, X({ base: [-10, -7], pel: [0, 0, 73], pitch: 16, spine: 20, head: -12, hyaw: -20, hR: LOCK_R, hL: LOCK_L, ...elbows }, { fL: AL1, fR: [...AR2, 16] }), null],
    [19, null, X({ base: [34, 5], yaw: 180, pel: [-3, 0, 84], pitch: 4, spine: 12, head: -8, hyaw: -20, hL: WHIZ, hR: POST_R, eL: [0, 0.8, 0.4], eR: [0.2, -0.6, -0.6] }, { fL: BL, fR: [58, 23] })],
    // boundary: the right leg has stepped between B's feet and hooked behind his left calf
    [22, A22, B22, { easeA: 'in' }],
  ],
  success: [
    // A drives chest to chest and lifts the hooked leg; B bends back, the left foot is off the mat and the right hops
    [26, mat({ base: [4, -6], yaw: -4, pel: [0, 0, 65], pitch: 20, spine: 18, head: -12, hyaw: -22, hL: LOCK_L, hR: LOCK_R, ...elbows, kR: [0.5, 0.7, -0.3] },
           { fL: [...AL1, 14, 6], fR: [34, -12, 30, -60] }),
         lay({ base: [42, 6], yaw: 181, pel: [-2, 0, 77], pitch: -14, spine: 6, head: -22, hyaw: -20, hL: WHIZ },
           {}, { fL: [22, -18, 38], fR: [72, 26, 17], hR: [48, 44, 104], kL: [-0.9, -0.3, 0.3] }), { ease: 'out' }],
    // B is going down backward over his own right heel, reaching for the mat; A stays glued to his chest
    [30, mat({ base: [16, -6], yaw: -3, pel: [0, 0, 58], pitch: 30, spine: 14, head: -10, hyaw: -24, hL: LOCK_L, hR: LOCK_R, ...elbows, kR: [0.9, -0.1, 0] },
           { fL: [20, 22, 14, 6], fR: [26, -16, 14, -20] }),
         lay({ base: [50, 6], yaw: 181, pel: [0, 0, 52], pitch: -40, spine: 22, head: 6, hL: WHIZ },
           {}, { fL: [16, -30, 44], fR: [68, 32, 14, 200], hR: [80, 42, 46], kL: [-0.4, -0.4, 0.8], kR: [-0.5, 0.5, 0.7] })],
    // B lands on his seat and back, the right hand slapping the mat; A lands on him with the right knee between his legs
    [34, mat({ ...a34, hL: LOCK_L, hR: LOCK_R, ...elbows, kR: [0.9, 0, 0.1], kL: [0.9, 0.3, 0.2] },
           { fL: [10, 20, 14, 10], fR: [2, -14, 12, -10] }), B34, { easeB: 'in' }],
    // B turns to his left side at once, elbow under him, reaching for the mat; A rides the turn with the chest on his ribs
    [38, mat({ ...a38, hR: grip(B38, 1, 'spine_01', [6, -14, 0], { name: 'Right arm over the far hip' }), hL: grip(B38, 1, 'spine_03', [-12, -8, 0], { name: 'Left hand on the back' }), kR: [0.9, -0.1, -0.2], kL: [0.6, 0.6, 0.4] },
           { fL: [-8, 40, 14, 10], fR: [-22, 4, 12, -10] }), B38],
    // B is belly down and pulls the knees under him; A slides down to the hips on the left side
    [43, mat({ ...a43, hR: grip(B43, 1, 'spine_01', [-4, -13, 0], { name: 'Right arm over the far hip' }), hL: grip(B43, 1, 'spine_03', [-13, 6, -4], { name: 'Left hand on the back' }), kR: [0.9, -0.1, -0.4], kL: [0.8, 0.4, -0.2] },
           { fL: [-10, 50, 13, 0], fR: [-40, 22, 12, -10] }), B43],
    [48, D(BASE_A, { base: [-8, 16] }), D(BASE_B, { base: [26, 0] }), { ease: 'out' }],
    ...coverToTop(52),
  ],
  defense: [
    // B cranks the whizzer and lifts the left leg up and back over the hook
    [25, mat({ base: [-8, -5], yaw: -4, pel: [0, 0, 68], pitch: 16, spine: 20, head: -14, hyaw: -22, hL: LOCK_L, hR: LOCK_R, ...elbows, kR: [0.4, 0.8, -0.4] },
           { fL: [...AL1, 14, 6], fR: [36, -7, 20, -50] }),
         mat({ base: [39, 6], yaw: 178, pel: [-2, 0, 80], pitch: 8, spine: 14, head: -14, hyaw: -18, hL: WHIZ, hR: POST_R, eL: [0, 0.8, 0.4], kL: [0.9, 0.2, 0.4] },
           { fL: [42, -22, 36], fR: [58, 23, 14] }), { easeB: 'out' }],
    // the foot comes down wide behind him and the hips shoot back; A's leg swings through nothing and the lock is torn open
    [29, mat({ base: [-8, -6], yaw: -2, pel: [0, 0, 67], pitch: 22, spine: 22, stw: 12, head: -24, hyaw: -10, hR: SLIP_R, eL: [0, 0.9, -0.4] },
           { fL: [...AL1, 14, 6], fR: [14, -18, 14, -10], hL: [36, 34, 84] }),
         mat({ base: [68, 9], yaw: 176, pel: [0, 0, 70], pitch: 28, spine: 14, head: -22, hyaw: -12, hL: WHIZ, hR: POST_R, eL: [0, 0.8, 0.4] },
           { fL: [76, -24, 14], fR: [66, 24, 14] })],
    // B has the collar again and the whizzer drives A's shoulder down
    [33, mat({ base: [-12, -6], yaw: 0, pel: [0, 0, 66], pitch: 28, spine: 22, stw: 14, head: -20, hyaw: -10, hR: SLIP_R, eL: [0, 0.9, -0.4] },
           { fL: [...AL1, 14, 6], fR: [14, -18, 14, -10], hL: [30, 36, 88] }),
         mat({ base: [72, 9], yaw: 178, pel: [0, 0, 69], pitch: 32, spine: 14, head: -24, hyaw: -12, hL: WHIZ, hR: TB.hR, eL: [0, 0.8, 0.4] },
           { fL: [76, -24, 14], fR: [88, 26, 14] })],
    // A pulls the right arm out and stands up out of it, stepping back; B follows him up
    [38, mat({ base: [-38, -9], yaw: 2, pel: [0, 0, 72], pitch: 36, spine: 22, head: -28 },
           { fL: [-20, 12, 14, 8], fR: [-56, -26, 20, -10], hR: [6, -22, 96], hL: [0, 16, 96] }),
         mat({ base: [60, 9], yaw: 180, pel: [0, 0, 70], pitch: 40, spine: 20, head: -30, hR: TB.hR },
           { fL: [48, -16, 20], fR: [84, 26, 14], hL: [12, -22, 98] })],
    // both reach for the collar again and circle back out
    [44, DX(TA, { base: [-46, -8], pel: [0, 0, 73], pitch: 40, hR: [40, -10, 100], hL: [42, 28, 94] }, { fL: [-24, 12, 20], fR: [-62, -26] }),
         DX(TB, { base: [54, 8], pel: [0, 0, 74], pitch: 39, hL: [42, 28, 94] }, { fL: [34, -12], fR: [76, 26, 18] })],
    [50, DX(TA, { hR: [60, 14, 114], hL: [44, 17, 110] }, { fL: AL, fR: [-68, -26, 18] }), D(TB, { hL: [44, 17, 110] })],
    [57, D(TA, { pel: [-2, 0, 75], pitch: 37, spine: 23, head: -28, hR: O('neck_01', [8, 2, 6]), hL: O('lowerarm_r', [0, 1, 1]) }),
         D(TB, { pel: [1, 0, 77], pitch: 36, head: -32, hR: O('neck_01', [-8, -2, 6]), hL: O('lowerarm_r', [0, -1, 1]) })],
    [64, TA, TB, { ease: 'out' }],
  ],
  marks: { setup: [[18, 'Grip', 'event']], success: [[26, 'Trip'], [34, 'Mat'], [48, 'Control']], defense: [[25, 'Step over'], [29, 'Break']] },
});
