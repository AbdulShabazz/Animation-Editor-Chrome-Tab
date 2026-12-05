// Collar tie-up (right). From neutral A takes one step in with the lead foot and both hands rise: the left toward B's right forearm, the right for the back of the neck. B steps up to meet him, hands high.
// Follow-through: the right hand lands on the collar and pulls, the left cups the elbow; B answers with his own collar
// tie and hand on the elbow, and both settle forehead to forehead in the collar tie (TIE).
// Defense: B's left hand meets the reaching wrist and pushes it down; both step back to neutral (NEUTRAL).
// Calmed 2026-12-03 (at most three steps per wrestler, no probe, slap, snap-down or circling; see CALM of tools/dsl.mjs).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB, TA, TB } from '../../tools/poses_base.mjs';
import { W, toW, TAL, TAR, AL0, AR0, BL0, BR0 } from './poses.mjs';

const ta = toW(TA), tb = toW(TB);
// The working grips differ from the grips of TA / TB by one centimetre; the settle keys take the position's own grips afresh.
// A's hand on the elbow sits 2 cm toward B and 2 cm lower than it did: on the female rig B's elbow comes within the
// arm's minimum fold of A's shoulder as B's hand goes to the collar (L10, 2026-12-04).
const collar = O('neck_01', [8, 2, 5], { name: 'Right hand on the collar' }), elbow = O('lowerarm_r', [2, 0, 0], { name: 'Left hand on the elbow' });
const bCollar = O('neck_01', [-8, -2, 5], { name: 'Right hand on the collar' }), bElbow = O('lowerarm_r', [0, 0, 2], { name: 'Left hand on the elbow' });
const wristBlock = O('hand_r', [2, 0, -3], { name: 'Left hand blocks the wrist' });
const tieA = { hR: collar, hL: elbow }, tieB = { hR: bCollar, hL: bElbow };

export default move({
  id: 'CollarTieUp', name: 'Collar tie-up', side: 'R', from: 'NEUTRAL', to: 'TIE', failTo: 'NEUTRAL', actor: 'A',
  share: { frame: 21, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, NA, NB],
    // one step in with the lead foot; the hands rise. B steps up to meet him
    [8, W({ at: [-62, -2, 72], pitch: 32, spine: 25, head: -34, wfL: [-42, 15, 20], wfR: AR0, hL: [44, 12, 92], hR: [42, -14, 94] }), null],
    [12, null, W({ at: [66, 3, 74], yaw: 180, pitch: 30, spine: 24, head: -32, wfL: [50, -15, 20], wfR: BR0, hL: [42, 14, 94], hR: [42, -14, 98] })],
    // the lead foot is down; the left hand goes to the forearm, the right hand rises for the collar
    [14, W({ at: [-55, -5, 74], pitch: 34, spine: 24, head: -32, wfL: TAL, wfR: AR0, whL: [6, 20, 98], hR: [44, -12, 102], eL: [0.1, 0.5, -0.9] }), null],
    // boundary: the step has landed, the hand is a hand's width from the neck
    [20, W({ at: [-50, -7, 75], pitch: 36, spine: 22, head: -30, wfL: TAL, wfR: AR0, fpR: -10, whL: [16, 22, 96], whR: [18, -8, 114], eL: [0.1, 0.5, -0.9] }),
         W({ at: [62, 5, 75], yaw: 180, pitch: 32, spine: 24, head: -30, wfL: [46, -14], wfR: BR0, hL: [40, 14, 96], hR: [42, -14, 98] })],
  ],
  success: [
    // the hand lands on the collar and pulls, the left hand cups the elbow; the trail foot comes up under him
    [23, W({ ...ta, at: [-49, -8, 75], pitch: 38, spine: 22, head: -30, wfR: [-74, -24, 18], ...tieA }), null, { ease: 'out' }],
    // B's head comes down with the pull and his own right hand goes for the collar
    [25, null, W({ at: [57, 6, 75], yaw: 180, pitch: 37, spine: 24, head: -24, wfL: [40, -13, 20], wfR: BR0, hR: [46, -8, 110], hL: [38, 16, 90] })],
    [30, W({ ...ta, at: [-50, -9, 74], pitch: 40, spine: 24, head: -28, ...tieA }), W({ ...tb, at: [50, 8, 75], pitch: 40, spine: 24, head: -24, wfR: [76, 24, 19], ...tieB })],
    // both settle into the tie (the position's own grips) and hold it
    [40, TA, null, { ease: 'inout' }],
    [46, null, TB, { ease: 'inout' }],
    [67, TA, TB],
  ],
  defense: [
    // B's left hand meets the wrist short of the neck and pushes it down
    [22, null, W({ at: [63, 5, 75], yaw: 182, pitch: 30, spine: 22, head: -34, wfL: [46, -14], wfR: BR0, hL: wristBlock, hR: [40, -14, 98] }), { ease: 'out' }],
    [23, W({ at: [-49, -7, 75], pitch: 37, spine: 22, head: -30, wfL: TAL, wfR: AR0, whR: [14, -16, 110], whL: [14, 22, 96] }), null],
    [28, W({ at: [-50, -6, 74], pitch: 36, spine: 23, head: -31, wfL: TAL, wfR: AR0, whR: [10, -22, 92], whL: [10, 20, 94] }),
         W({ at: [65, 5, 74], yaw: 181, pitch: 30, spine: 22, head: -34, wfL: [46, -14], wfR: BR0, hL: wristBlock, hR: [42, -12, 96] })],
    // both step back to neutral (the lead foot only)
    [40, W({ at: [-60, -2, 72], pitch: 31, spine: 25, head: -34, wfL: [-42, 15, 20], wfR: AR0, hL: [44, 12, 90], hR: [42, -14, 92] }),
         W({ at: [68, 2, 73], yaw: 180, pitch: 30, spine: 24, head: -34, wfL: [50, -16, 20], wfR: BR0, hL: [42, 14, 92], hR: [42, -14, 94] })],
    [50, W({ at: [-67, 0, 72], pitch: 30, spine: 25, head: -35, wfL: AL0, wfR: AR0, hL: [44, 12, 90], hR: [42, -14, 92] }), null],
    [64, NA, NB, { ease: 'out' }],
  ],
  marks: {
    setup: [[14, 'Reach', 'event']],
    success: [[23, 'Grip'], [30, 'Answer']],
    defense: [[22, 'Block'], [40, 'Break']],
  },
});
