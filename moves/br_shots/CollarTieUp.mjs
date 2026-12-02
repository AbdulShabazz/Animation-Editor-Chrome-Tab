// Collar tie-up (right). From neutral A steps in behind a probing lead hand; B slaps it down. A steps again, the left
// hand goes to B's right forearm and the right hand rises for the back of the neck.
// Follow-through: the hand lands on the collar and pulls; B answers by stepping in with his own collar tie and his
// hand on the elbow, and drives in behind it. A gives half a step, then snaps the head down; B's posture breaks and
// he posts back up. A steps back in and both settle forehead to forehead in the collar tie (TIE).
// Defense: B's left hand meets the reaching wrist and shoves it down and across, and he circles away from that hand
// to his right. A turns after him and paws with the lead hand at nothing; both shuffle back onto the line (NEUTRAL).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB, TA, TB } from '../../tools/poses_base.mjs';
import { W, toW, TAL, TAR, AL0, AR0, BL0, BR0 } from './poses.mjs';

const ta = toW(TA), tb = toW(TB);
// The working grips differ from the grips of TA / TB by one centimetre, so the last key takes the position's own grips afresh.
const collar = O('neck_01', [8, 2, 5], { name: 'Right hand on the collar' }), elbow = O('lowerarm_r', [0, 0, 2], { name: 'Left hand on the elbow' });
const bCollar = O('neck_01', [-8, -2, 5], { name: 'Right hand on the collar' }), bElbow = O('lowerarm_r', [0, 0, 2], { name: 'Left hand on the elbow' });
const wristBlock = O('hand_r', [2, 0, -3], { name: 'Left hand blocks the wrist' });
const AR1 = [-76, -22];                                              // A's trail foot after the first shuffle step
const tieA = { hR: collar, hL: elbow }, tieB = { hR: bCollar, hL: bElbow };

export default move({
  id: 'CollarTieUp', name: 'Collar tie-up', side: 'R', from: 'NEUTRAL', to: 'TIE', failTo: 'NEUTRAL', actor: 'A',
  share: { frame: 21, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, NA, NB],
    // A steps in and probes for the wrist with the lead hand; B's hands come up and slap it down
    [4, W({ at: [-68, 0, 72], pitch: 31, spine: 25, head: -35, wfL: [-48, 17, 20], wfR: AR0, whL: [-14, 12, 102], hR: [40, -16, 92] }), null],
    [6, null, W({ at: [70, 0, 73], yaw: 180, pitch: 29, spine: 24, head: -34, wfL: BL0, wfR: BR0, whR: [16, 14, 104], hL: [40, 16, 94] })],
    [8, W({ at: [-63, -1, 72], pitch: 32, spine: 25, head: -34, wfL: [-44, 16], wfR: [-80, -19, 19], hL: [46, 10, 96], hR: [42, -16, 94] }), null],
    [11, null, W({ at: [69, 1, 73], yaw: 180, pitch: 30, spine: 24, head: -33, wfL: BL0, wfR: BR0, whR: [8, 10, 98], hL: [42, 14, 90] })],
    [12, W({ at: [-60, -2, 72], pitch: 33, spine: 25, head: -33, wfL: [-44, 16], wfR: AR1, hL: [44, 12, 86], hR: [42, -14, 98] }), null],
    // second step: the left hand goes to the forearm, the right hand rises for the collar; B edges in with the hands high
    [16, W({ at: [-56, -5, 73], pitch: 34, spine: 24, head: -32, wfL: [-36, 14, 20], wfR: AR1, whL: [-4, 20, 98], hR: [46, -10, 106], eL: [0.1, 0.5, -0.9] }), null],
    [17, null, W({ at: [66, 3, 74], yaw: 180, pitch: 30, spine: 24, head: -32, wfL: [50, -15, 19], wfR: BR0, hL: [42, 14, 94], hR: [42, -14, 98] })],
    // boundary: the step has landed, the hand is a hand's width from the neck
    [20, W({ at: [-50, -7, 75], pitch: 36, spine: 22, head: -30, wfL: TAL, wfR: AR1, fpR: -10, whL: [16, 22, 96], whR: [18, -8, 114], eL: [0.1, 0.5, -0.9] }),
         W({ at: [62, 5, 75], yaw: 180, pitch: 32, spine: 24, head: -30, wfL: [46, -14], wfR: BR0, hL: [40, 14, 96], hR: [42, -14, 98] })],
  ],
  success: [
    // the hand lands on the collar and pulls, the left hand cups the elbow; the trail foot comes up under him
    [23, W({ ...ta, at: [-49, -8, 75], pitch: 38, spine: 22, head: -30, wfR: [-74, -24, 18], ...tieA }), null, { ease: 'out' }],
    // B's head comes down with the pull; he steps in and his own right hand goes for the collar
    [25, null, W({ at: [57, 6, 75], yaw: 180, pitch: 37, spine: 24, head: -24, wfL: [40, -13, 20], wfR: BR0, hR: [46, -8, 110], hL: [38, 16, 90] })],
    [28, W({ ...ta, at: [-50, -9, 74], pitch: 40, spine: 24, head: -28, ...tieA }), null],
    [30, null, W({ ...tb, at: [52, 8, 75], pitch: 40, spine: 24, head: -22, wfR: [78, 22, 19], ...tieB })],
    // B drives in behind his tie; A is stood up and gives half a step with the trail foot
    [33, W({ ...ta, at: [-52, -8, 77], pitch: 34, spine: 22, head: -32, ...tieA }), null],
    [35, null, W({ ...tb, at: [48, 8, 75], pitch: 40, spine: 22, head: -28, ...tieB })],
    [37, W({ ...ta, at: [-54, -8, 78], pitch: 32, spine: 20, head: -34, wfR: [-76, -27, 19], ...tieA }), null],
    [39, null, W({ ...tb, at: [46, 8, 75], pitch: 40, spine: 22, head: -28, ...tieB })],
    [40, W({ ...ta, at: [-55, -9, 77], pitch: 33, spine: 21, head: -33, wfR: [-78, -28], ...tieA }), null],
    [42, null, W({ ...tb, at: [45, 8, 76], pitch: 38, spine: 22, head: -30, ...tieB })],
    // A sits back on the planted foot and snaps the head down; B's posture breaks
    [44, W({ ...ta, at: [-59, -9, 73], pitch: 40, spine: 24, head: -27, wfR: [-78, -28], ...tieA }), null, { ease: 'out' }],
    [46, null, W({ ...tb, at: [48, 8, 72], pitch: 45, spine: 26, head: -14, ...tieB })],
    // B posts back up; A steps back in under him
    [49, W({ ...ta, at: [-54, -8, 76], pitch: 36, spine: 22, head: -30, wfR: [-78, -28], ...tieA }), null],
    [51, null, W({ ...tb, at: [49, 8, 78], pitch: 33, spine: 21, head: -33, ...tieB })],
    [53, W({ ...ta, at: [-51, -8, 76], pitch: 37, spine: 22, head: -30, wfR: [-74, -27, 19], ...tieA }), null],
    [56, null, W({ ...tb, at: [49, 8, 76], pitch: 37, spine: 22, head: -31, ...tieB })],
    [57, W({ ...ta, at: [-50, -8, 76], pitch: 38, spine: 22, head: -30, wfR: TAR, ...tieA }), null],
    [62, W({ ...ta, at: [-50, -8, 77], pitch: 37, ...tieA }), W({ ...tb, at: [50, 8, 77], pitch: 37, ...tieB })],
    [67, TA, TB, { ease: 'out' }],
  ],
  defense: [
    // B's left hand meets the wrist short of the neck
    [22, null, W({ at: [63, 5, 75], yaw: 182, pitch: 30, spine: 22, head: -34, wfL: [46, -14], wfR: BR0, hL: wristBlock, hR: [40, -14, 98] }), { ease: 'out' }],
    [23, W({ at: [-49, -7, 75], pitch: 37, spine: 22, head: -30, wfL: TAL, wfR: AR1, whR: [14, -16, 110], whL: [14, 22, 96] }), null],
    // the wrist is shoved down and across; B's lead foot steps off the line
    [27, null, W({ at: [66, 12, 74], yaw: 188, pitch: 30, spine: 22, head: -34, wfL: [52, -6, 20], wfR: BR0, hL: wristBlock, hR: [42, -12, 96] })],
    [28, W({ at: [-48, -6, 74], yaw: 2, pitch: 38, spine: 23, head: -30, wfL: TAL, wfR: AR1, whR: [10, -24, 90], whL: [10, 20, 94] }), null],
    // B circles away to his right; A turns after him and the lead hand paws at nothing
    [32, null, W({ at: [68, 20, 73], yaw: 196, pitch: 31, spine: 24, head: -34, wfL: [54, 2], wfR: [90, 32, 20], hL: [40, 16, 90], hR: [42, -14, 94] })],
    [33, W({ at: [-50, -4, 73], yaw: 7, pitch: 35, spine: 24, head: -32, wfL: TAL, wfR: AR1, hR: [40, -16, 88], hL: [46, 10, 98] }), null],
    [37, W({ at: [-52, -3, 73], yaw: 9, pitch: 35, spine: 24, head: -32, wfL: [-34, 15, 20], wfR: AR1, whL: [2, 24, 104], hR: [40, -16, 88] }),
         W({ at: [70, 24, 72], yaw: 200, pitch: 30, spine: 25, head: -35, wfL: [54, 2], wfR: [92, 38], hL: [42, 16, 92], hR: [42, -16, 92] })],
    [41, W({ at: [-56, -1, 72], yaw: 10, pitch: 33, spine: 25, head: -34, wfL: [-40, 18], wfR: AR1, hR: [42, -16, 90], hL: [42, 14, 92] }), null],
    // both shuffle back onto the line
    [43, null, W({ at: [70, 18, 72], yaw: 194, pitch: 30, wfL: [55, -4, 19], wfR: [92, 38] })],
    [46, W({ at: [-61, 0, 72], yaw: 8, pitch: 31, wfL: [-40, 18], wfR: [-80, -21, 19] }), null],
    [49, null, W({ at: [70, 10, 72], yaw: 188, pitch: 30, wfL: [54, -11], wfR: [89, 30, 19] })],
    [51, W({ at: [-65, 0, 72], yaw: 4, pitch: 30, wfL: [-47, 18, 18], wfR: [-84, -18] }), null],
    [55, null, W({ at: [70, 4, 72], yaw: 183, pitch: 30, wfL: [54, -15, 17], wfR: [85, 21] })],
    [57, W({ at: [-69, 0, 72], yaw: 1, pitch: 30, wfL: AL0, wfR: [-84, -17, 17] }), null],
    [60, null, W({ at: [70, 1, 72], yaw: 180, pitch: 30, wfL: BL0, wfR: [84, 18, 17] })],
    [64, NA, NB, { ease: 'out' }],
  ],
  marks: {
    setup: [[16, 'Reach', 'event']],
    success: [[23, 'Grip'], [30, 'Answer'], [44, 'Snap']],
    defense: [[22, 'Block'], [32, 'Circle'], [46, 'Break']],
  },
});
