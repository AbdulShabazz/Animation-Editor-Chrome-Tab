// Blast double: A posts on the shoulders and B bulls in behind his own push; A lets the hands go, drops level under
// them and blasts through both legs with no knee down, head outside the hip, arms locked under the buttocks. B is
// lifted off his feet, tipped over the shoulder to his back and A lands on top, sliding up across the chest (NEARFALL).
// Defense: B throws both legs back, drops his hips on the shoulders and crossfaces; A is flattened under a front headlock.
// Calmed 2026-12-03 (the defense settles in one key into the front headlock and holds; see CALM of tools/dsl.mjs).
// The setup is shared with moves/br_scraps/BlastDoubleScrap.mjs and BlastDoubleScrapStalemate.mjs: change them together.
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB, PA, PB, state } from '../../tools/poses_base.mjs';
import { W, toW, UNDER_POST, UNDER_REACH, nearGrip } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { between } from '../_settle.mjs';   // settle keys at the ends of clips (2026-12-04)

const [FHA, FHB] = state('FRONTHEAD', true), pa = toW(PA), pb = toW(PB);
const AL0 = [-54, 17], AR0 = [-84, -17], BR0 = [84, 17];
const AL = [-12, 36];                                                // A's lead foot after the penetration step
const BL = [18, -27], BR = [54, 7];                                   // B's feet after he has stepped in
const dblL = O('thigh_r', [2, 8, -14], { name: 'Left arm around the right thigh' }), dblR = O('thigh_l', [2, -8, -14], { name: 'Right arm around the left thigh' });
const inR = O('thigh_r', [-10, 10, 4], { name: 'Right hand on the right hip' });
const postL = O('upperarm_r', [0, 4, 4], { name: 'Left hand posted on the shoulder', blendOut: 1 }), postR = O('upperarm_l', [0, -4, 4], { name: 'Right hand posted on the shoulder', blendOut: 1 });
const xface = O('upperarm_l', [4, 4, 0], { name: 'Crossface to the far arm' }), backL = O('spine_02', [-4, -10, 12], { name: 'Left hand on the back' });

export default liftToes(move({
  id: 'BlastDouble', name: 'Blast double', from: 'NEUTRAL', to: 'NEARFALL', failTo: 'FRONTHEAD (A bottom)', actor: 'A',
  share: { frame: 14, mode: 'hold', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, NA, NB],
    // A's hands come up to stiff-arm; B lunges in with the lead foot to push through them
    [4, W({ at: [-66, 2, 72], pitch: 32, spine: 24, head: -34, wfL: AL0, wfR: AR0, hL: [44, 16, 102], hR: [44, -16, 102] }), null],
    [5, null, W({ at: [60, -3, 72], yaw: 180, pitch: 34, spine: 24, head: -32, wfL: [36, -22, 21], wfR: BR0, fpR: -15, hL: [44, 14, 96], hR: [44, -14, 98] })],
    [8, W({ at: [-66, 4, 70], pitch: 36, spine: 22, head: -34, hyaw: 10, wfL: AL0, wfR: AR0, hL: postL, hR: postR }), null],
    [9, null, W({ at: [46, -8, 70], yaw: 180, pitch: 40, spine: 22, head: -34, hyaw: 10, wfL: BL, wfR: [74, 12, 20], hL: O('upperarm_r', [0, -4, -4], { blendOut: 2 }), hR: O('upperarm_l', [0, 4, -4], { blendOut: 2 }) })],
    // the posts are pulled away and A's level drops under B's push; lead foot leaves for the penetration step
    [11, W({ at: [-54, 16, 54], yaw: -4, pitch: 56, spine: 8, head: -48, wfL: [-34, 30, 22], wfR: AR0, fpR: -25, hL: [34, 16, 48], hR: [36, -14, 46] }), null, { ease: 'in' }],
    // boundary: step landed outside B's right foot, head going outside the right hip, arms closing around both thighs
    [13, W({ at: [-32, 26, 50], yaw: -5, pitch: 66, spine: 4, head: -52, wfL: AL, wfR: [-72, -8], fpR: -45, hL: dblL, hR: dblR }),
         W({ at: [34, -10, 71], yaw: 180, pitch: 38, spine: 24, head: -24, wfL: BL, wfR: BR, hL: [46, 14, 82], hR: [46, -14, 80] })],
  ],
  success: [
    // the hit: shoulder through the hip crease, B folds over the back and his feet come off the mat
    [16, W({ at: [-20, 27, 50], yaw: -5, pitch: 66, spine: 6, head: -50, wfL: AL, wfR: [-40, 8, 22], fpR: -30, hL: dblL, hR: dblR }), null, { ease: 'out' }],
    [17, null, W({ at: [31, -10, 80], yaw: 180, pitch: 46, spine: 26, head: -6, wfL: [16, -27, 19], wfR: [48, 5, 20], fpL: 10, fpR: 10, hL: [40, -6, 74], hR: [40, -30, 74] })],
    // the lift: A stands up under him with both legs hugged to the chest
    [20, W({ at: [-13, 27, 70], yaw: -3, pitch: 44, spine: 10, head: -36, wfL: AL, wfR: [-6, 6], hL: dblL, hR: dblR }),
         W({ at: [26, -10, 112], yaw: 180, pitch: 30, spine: 28, head: 0, wfL: [10, -30, 54], wfR: [12, -10, 52], fpL: -25, fpR: -25, kL: [1, 0, 0.2], kR: [1, 0.2, 0.2], hL: [34, 4, 104], hR: [34, -34, 104] })],
    // tipped back over the arms: B goes over backward with his arms thrown up, A follows him down
    [24, W({ at: [-13, 28, 65], yaw: -6, pitch: 58, spine: 8, head: -36, wfL: AL, wfR: [-6, 6], fpL: -15, fpR: -25, hL: dblL, hR: inR, eR: [-0.2, 0.4, 1] }),
         W({ at: [16, -8, 76], yaw: 0, pitch: 40, twist: 180, spine: 30, head: 20, wfL: [-4, -26, 72], wfR: [-2, -10, 74], fyL: 180, fyR: 180, fpL: -20, fpR: -20, kL: [-0.5, -0.1, 1], kR: [-0.5, 0.1, 1], whL: [58, -30, 110], whR: [60, 14, 138] }), { easeB: 'in' }],
    [26, W({ at: [-15, 31, 52], yaw: -10, pitch: 72, spine: 8, head: -32, wfL: [-28, 44, 14], wfR: [-30, 14, 14], fpL: -30, fpR: -40, whL: [6, 46, 34], whR: [12, 22, 34] }), null],
    // B lands flat on his back and slaps the mat; A lands chest on the hips and starts to slide up and out to the side
    [28, W({ at: [-18, 34, 40], yaw: -18, pitch: 80, spine: 8, head: -30, wfL: [-44, 54, 13], wfR: [-60, 22, 13], fpL: -50, fpR: -50, whL: [6, 48, 10], whR: [10, 24, 10] }),
         W({ ...pb, at: [4, -4, 20], pitch: 82, spine: 4, head: 14, wfL: [-32, -22, 34], wfR: [-30, -6, 38], kR: [-0.2, -0.2, 1], whL: [52, -50, 13], whR: [58, 38, 14] }), { easeB: 'out' }],
    // (2026-12-04: A's key is 40 % of the way into NEARFALL, so that the cover ends gently; his feet still slid 1.5 cm per
    // frame on the last frames)
    [33, between(W({ ...pa, at: [12, 48, 40], yaw: -62, pitch: 74, wfL: [34, 106, 12], wfR: [-14, 92, 12] }), PA, 0.4),
         W({ ...pb, at: [1, -1, 18], pitch: 84, spine: -4, head: 10, wfL: [-44, -20, 14], wfR: [-40, 10, 20] })],
    [39, PA, PB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B kicks both legs back as the arms close and drives the right forearm across A's face
    [15, null, W({ at: [42, -8, 62], yaw: 180, pitch: 56, spine: 14, head: -30, wfL: [52, -30, 24], wfR: [80, 18, 24], fpL: -40, fpR: -40, hR: xface, hL: backL }), { ease: 'out' }],
    [16, W({ at: [-24, 24, 48], yaw: -5, pitch: 70, spine: 6, head: -20, hyaw: 30, wfL: AL, wfR: [-72, -8], fpR: -45, hL: [48, 14, 38], hR: [48, -14, 38] }), null],
    // sprawl: feet land far back, hips heavy on the shoulders; A is flattened to his knees
    [19, null, W({ at: [52, -4, 53], yaw: 180, pitch: 64, spine: 14, head: -36, wfL: [88, -28, 13], wfR: [94, 24, 13], fpL: -40, fpR: -40, kL: [0.4, 0.5, -0.6], kR: [0.4, -0.5, -0.6], hR: xface, hL: backL })],
    // (A's hands are free until the last key and B's grips a hair off FA's, so the clip ends exactly on the game's
    // FRONTHEAD with the roles exchanged: see UNDER_REACH in poses.mjs; 2026-12-01)
    [20, W({ at: [-34, 16, 41], yaw: -3, pitch: 80, spine: 8, head: -10, hyaw: 20, wfL: [-70, 26, 12], wfR: [-80, -4, 12], fpL: -70, fpR: -70, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8], ...UNDER_POST }), null],
    [28, D(FHA, UNDER_REACH), nearGrip(FHB), { ease: 'inout' }],
    [34, FHA, FHB, { ease: 'out' }],
  ],
  marks: { setup: [[8, 'Post'], [11, 'Level change']], success: [[16, 'Hit'], [20, 'Lift'], [28, 'Mat']], defense: [[15, 'Sprawl'], [19, 'Hips down']] },
}));
