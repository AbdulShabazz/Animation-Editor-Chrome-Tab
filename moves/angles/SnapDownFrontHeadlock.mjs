// Snap-down to front headlock: from the collar tie A circles to the left behind the collar, making B step in to
// follow; as B's weight comes onto the stepping foot A snaps the head and the tied arm down and throws the legs back.
// Follow-through: B's hands hit the mat and the knees follow, A covers the head and locks the front headlock (FRONTHEAD).
// Defense: B sinks the hips under the shoulders, keeps the back flat and looks up; the snap slides off and both re-tie (TIE).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, FA, FB0 } from '../../tools/poses_base.mjs';
import { G, feet, TIE_A, TIE_B, BICEPS_A } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)
import { between } from '../_settle.mjs';   // settle keys at the ends of clips (2026-12-04)
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

const AL = TIE_A.L, AR = TIE_A.R, BL = TIE_B.L, BR = TIE_B.R, A1 = feet(FA);
const AL1 = [-30, 32, 14], AR1 = [-68, -6, 14];            // A's feet after the circle step
const BR1 = [56, 24, 14];                                   // B's right foot stepped in
// FRONTHEAD itself holds upperarm_r [4, 6, -8] and neck_01 [6, -8, -8]; the grips close a hair off those so that the
// last key seats the grips of the position afresh.
const HEAD_R = O('neck_01', [6, -8, -7.5], { name: 'Right arm round the head' }), HEAD_L = O('upperarm_r', [4, 6, -7.5], { name: 'Left hand on the far shoulder' });
const B_BICEPS = O('upperarm_r', [9, 11, 3], { name: 'Left hand inside on the right biceps', blendOut: 1 });   // lets go at once when B is snapped
const KNEES = { kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8], fpL: -75, fpR: -75 };

export default liftToes(move({
  id: 'SnapDownFrontHeadlock', name: 'Snap-down to front headlock', from: 'TIE', to: 'FRONTHEAD', failTo: 'TIE', actor: 'A',
  share: { frame: 15, mode: 'avg', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: tieStart([
    [0, TA, TB],
    // A circles left behind the collar: lead foot out, then the trail foot; B is turned and has to follow
    [4, G({ base: [-49, -3], yaw: -4, pel: [0, 0, 77], pitch: 36, hL: BICEPS_A, FL: [-30, 22, 21], FR: AR }, TA), null],
    [6, null, G({ base: [49, 8], yaw: 177, pel: [0, 0, 76], pitch: 38, hL: B_BICEPS, FL: BL, FR: BR, fpR: -20 }, TB)],
    [8, G({ base: [-49, 4], yaw: -9, pel: [0, 0, 76], pitch: 37, hL: BICEPS_A, FL: AL1, FR: [-70, -16, 20] }, TA), null],
    [10, null, G({ base: [47, 8], yaw: 173, pel: [1, 0, 76], pitch: 39, hL: B_BICEPS, FL: BL, FR: [64, 25, 21] }, TB)],
    [11, G({ base: [-50, 10], yaw: -12, pel: [0, 0, 75], pitch: 38, hL: BICEPS_A, FL: AL1, FR: AR1 }, TA), null],
    // boundary: B's stepping foot is landing with the weight on it; A's hips are loaded to snap
    [14, G({ base: [-53, 11], yaw: -11, pel: [-1, 0, 73], pitch: 40, spine: 24, head: -28, hL: BICEPS_A, FL: AL1, FR: AR1 }, TA),
         G({ base: [46, 8], yaw: 172, pel: [2, 0, 74], pitch: 42, spine: 24, head: -30, hL: B_BICEPS, FL: BL, FR: BR1 }, TB)],
  ]),
  success: [
    // the snap: head and elbow are ripped down past A's hip while A's lead leg goes back out of reach
    [17, G({ base: [-57, 8], yaw: -8, pel: [0, 0, 67], pitch: 50, spine: 26, head: -30, hL: BICEPS_A, FL: [-54, 30, 20], FR: AR1 }, TA),
         G({ base: [42, 6], yaw: 174, pel: [4, 0, 64], pitch: 66, spine: 28, head: 2, HL: [2, -16, 34], HR: [0, 24, 36], FL: BL, FR: BR1 }, TB), { ease: 'in' }],
    // B's hands slap the mat; A is over the head, right arm sliding round it, both legs back
    [21, G({ base: [-61, 3], yaw: -4, pel: [0, 0, 62], pitch: 60, spine: 22, head: -36, hL: HEAD_L, hR: HEAD_R, FL: A1.L, FR: [-90, -22, 19] }, FA),
         G({ base: [36, 3], yaw: 178, pel: [2, 0, 52], pitch: 78, spine: 20, head: 0, HL: [-20, -22, 9], HR: [-20, 24, 9], FL: [40, -14, 13], FR: [62, 22, 13], fpL: -30, fpR: -30 }, TB), { ease: 'out' }],
    // the knees come down; B is stretched out under A's chest
    [26, G({ base: [-63, 0], yaw: 0, pel: [0, 0, 60], pitch: 64, hL: HEAD_L, hR: HEAD_R, FL: A1.L, FR: A1.R }, FA),
         G({ base: [32, 1], yaw: 180, pel: [0, 0, 43], pitch: 82, spine: 16, head: -2, HL: [-30, -26, 9], HR: [-30, 26, 9], FL: [86, -15, 11], FR: [86, 15, 11], ...KNEES }, TB)],
    // B posts and tries to lift the head and reach the knees; A sinks the hips and squeezes the lock
    // (2026-12-04: B's key is 45 % of the way into FRONTHEAD, so that the sit back ends gently, his hands still free so
    // that the last key seats FB0's grips afresh; from the post itself B and
    // A's hands on his head still moved 2 to 4 cm per frame in the last 3 frames)
    [32, D(FA, { pel: [0, 0, 60], pitch: 64, hL: HEAD_L, hR: HEAD_R }),
         between(G({ base: [30, 0], yaw: 180, pel: [0, 0, 41], pitch: 82, spine: 14, head: -12, HL: [-56, -32, 27], HR: [-52, 32, 27], FL: [86, -15, 11], FR: [86, 15, 11], ...KNEES }, TB), FB0, 0.45)],
    // B sits back over the knees into the game's FRONTHEAD, reaching for A's knees (FB0; 2026-12-01)
    [38, FA, FB0, { easeB: 'inout' }],
  ],
  defense: [
    // B meets the snap by sitting the hips under the shoulders: back flat, chin up, feet walked in under the body
    [17, G({ base: [-57, 8], yaw: -8, pel: [0, 0, 67], pitch: 50, spine: 26, head: -30, hL: BICEPS_A, FL: [-54, 30, 20], FR: AR1 }, TA),
         G({ base: [43, 8], yaw: 173, pel: [7, 0, 66], pitch: 30, spine: 14, head: -50, hL: B_BICEPS, FL: BL, FR: BR1 }, TB), { easeB: 'out' }],
    // the pull has nothing to move: A is stretched out behind the hands with the lead leg already back
    [21, G({ base: [-57, 7], yaw: -7, pel: [-2, 0, 68], pitch: 50, spine: 24, head: -24, hL: BICEPS_A, FL: [-62, 30, 14], FR: AR1 }, TA),
         G({ base: [44, 8], yaw: 174, pel: [7, 0, 68], pitch: 30, spine: 14, head: -48, hL: B_BICEPS, FL: BL, FR: BR1 }, TB)],
    // B stands back up into the tie and walks A straight; A steps the lead leg back in
    [27, G({ base: [-54, 0], yaw: -3, pel: [0, 0, 73], pitch: 42, hL: BICEPS_A, FL: [-46, 22, 20], FR: AR1 }, TA),
         G({ base: [47, 8], yaw: 179, pel: [3, 0, 73], pitch: 34, spine: 18, head: -40, hL: B_BICEPS, FL: BL, FR: [63, 25, 20] }, TB)],
    [33, G({ base: [-52, -8], yaw: 0, pel: [0, 0, 75], pitch: 38, hL: BICEPS_A, FL: AL, FR: [-70, -16, 20] }, TA),
         G({ base: [52, 8], yaw: 180, pel: [0, 0, 75], pitch: 38, hL: B_BICEPS, FL: BL, FR: BR }, TB)],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [36, TA_TIED, null, { easeA: 'out' }],
    [39, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }],
  ],
  marks: { setup: [[10, 'B steps in', 'event']], success: [[17, 'Snap'], [21, 'Hands on the mat']], defense: [[17, 'Hips under']] },
}));
