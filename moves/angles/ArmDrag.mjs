// Arm drag (right): from neutral A leans into range on planted feet while B steps in and reaches in with the left
// hand; A posts that wrist with the left hand and hooks the right hand high behind the triceps.
// Follow-through: A drags the arm across the chest and steps outside; B stumbles past reaching for the mat; REAR.
// Defense: B turns with the pull on planted feet, squares the hips to the new angle and rips the elbow back to the ribs; NEUTRAL.
// Calmed 2026-12-03 (at most three steps per wrestler: A no longer steps in and shuffles up in the setup, so his steps are
// the right foot outside, the left foot behind and the right foot into REAR; B's feet stay planted as he straightens).
// Calmed again 2026-12-03 (Fail: B pivots on the planted rear foot to square up instead of stepping it round and back,
// so his steps are the lead foot in and the lead foot back: two).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB, RA, RB } from '../../tools/poses_base.mjs';
import { G, NEU_A, NEU_B, REAR_A, REAR_B, LOCK_L, LOCK_R, GRAB_L, GRAB_R } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { between } from '../_settle.mjs';   // settle keys at the ends of clips (2026-12-04)

const AR0 = NEU_A.R, BR0 = NEU_B.R;
const AL = NEU_A.L, AR2 = [-46, -50, 14];                            // A's lead foot stays on its mark; the right foot stepped outside
const BL = [42, -12, 14];                                              // B's lead foot stepped in
const WRIST = O('hand_l', [-2, 1, 2], { name: 'Left hand posts the left wrist' });
const TRI = O('upperarm_l', [-5, -4, -9], { name: 'Right hand hooks behind the triceps' });
const HIP = O('thigh_l', [-8, -2, 4], { name: 'Left hand on the near hip' });
const GUARD = { hL: [48, 14, 88], hR: [48, -14, 88] };                 // open hands in front of the chest

export default liftToes(move({
  id: 'ArmDrag', name: 'Arm drag', side: 'R', from: 'NEUTRAL', to: 'REAR', failTo: 'NEUTRAL', actor: 'A',
  share: { frame: 16, mode: 'mid', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, NA, NB],
    // both close the distance behind their hands: A leans in on planted feet, B steps in
    [3, G({ base: [-66, -2], pel: [0, 0, 73], hL: [40, 12, 92], hR: [38, -14, 90], FL: AL, FR: AR0 }, NA), null],
    [4, null, G({ base: [66, 2], pel: [0, 0, 73], hL: [40, 12, 92], hR: [38, -16, 90], FL: [48, -15, 21], FR: BR0 }, NB)],
    [6, G({ base: [-61, -5], pel: [0, 0, 71], pitch: 33, hL: [42, 10, 92], hR: [40, -12, 90], FL: AL, FR: AR0 }, NA), null],
    // B reaches inside with the left hand, weight coming forward
    [8, null, G({ base: [62, 4], pel: [0, 0, 72], pitch: 33, head: -34, HL: [6, -14, 98], hR: [34, -18, 90], FL: BL, FR: BR0, fpR: -15 }, NB)],
    // A meets the reach: the left hand catches the wrist across the body
    [10, G({ base: [-58, -8], pel: [0, 0, 71], pitch: 34, stw: -8, hL: WRIST, hR: [40, -10, 92], FL: AL, FR: AR0 }, NA), null],
    [12, null, G({ base: [60, 5], pel: [2, 0, 72], pitch: 36, head: -34, HL: [-12, -16, 94], hR: [32, -20, 88], FL: BL, FR: BR0, fpR: -25 }, NB)],
    // boundary: wrist posted, right hand hooked high behind the triceps, hips loaded to step off the line
    [15, G({ base: [-57, -12], yaw: 5, pel: [0, 0, 69], pitch: 37, stw: 8, head: -32, hL: WRIST, hR: TRI, FL: AL, FR: AR0 }, NA),
         G({ base: [59, 6], pel: [2, 0, 72], pitch: 36, head: -32, hyaw: 6, HL: [-10, -17, 92], hR: [32, -20, 88], FL: BL, FR: BR0, fpR: -25 }, NB)],
  ],
  success: [
    // the drag: B's arm is ripped across A's chest and B is pulled over the lead leg; A's right foot leaves to step outside
    [18, G({ base: [-50, -24], yaw: 5, pel: [0, 0, 68], pitch: 40, stw: 12, head: -28, hyaw: 8, hL: WRIST, hR: TRI, FL: AL, FR: [-66, -34, 22], fpR: -20 }, NA),
         G({ base: [50, 3], yaw: 166, pel: [3, 0, 71], pitch: 44, spine: 26, stw: -20, head: -18, hyaw: 20, HL: [-34, 2, 84], HR: [18, 32, 84], FL: BL, FR: BR0, fpR: -40 }, NB), { ease: 'out' }],
    // B stumbles past with the free hand going for the mat; A lets the wrist go and gets the chest to the back of the shoulder
    [22, G({ base: [-40, -24], yaw: 12, pel: [0, 0, 66], pitch: 42, head: -24, hyaw: 14, hL: HIP, HR: [30, -12, 82], FL: AL, FR: AR2 }, NA),
         G({ base: [39, -2], yaw: 128, pel: [2, 0, 68], pitch: 54, spine: 24, stw: -12, head: -10, hyaw: 20, HL: [2, 38, 62], HR: [40, 52, 60], FL: [30, 0, 22], YL: 115, FR: BR0, fpR: -50 }, NB)],
    [27, G({ base: [-30, -16], yaw: 6, pel: [0, 0, 66], pitch: 40, head: -22, hyaw: 10, hL: O('spine_01', [4, 16, -2]), hR: O('thigh_r', [2, -6, 6]), FL: [-26, 25, 22], FR: AR2 }, NA),
         G({ base: [30, -5], yaw: 82, pel: [0, 0, 70], pitch: 50, spine: 24, stw: -6, head: -14, hyaw: 24, HL: [30, 42, 62], HR: [60, 26, 64], FL: REAR_B.L, YL: 44, FR: [42, -18, 22], YR: 70 }, NB)],
    // B catches the balance and comes back up; A is already locked round the waist
    [32, G({ base: [-23, -5], yaw: 0, pel: [0, 0, 68], pitch: 38, spine: 20, head: -24, hyaw: -10, hL: O('spine_01', [14, 9, -2]), hR: O('spine_01', [12, -12, -2]), FL: REAR_A.L, FR: AR2, fpR: -20 }, RA),
         G({ base: [22, -3], yaw: 36, pel: [0, 0, 75], pitch: 38, spine: 22, head: -20, hyaw: 14, HL: [44, 28, 80], HR: [48, -6, 82], FL: REAR_B.L, YL: 12, FR: REAR_B.R, YR: 12 }, NB)],
    [38, G({ base: [-22, 10], yaw: -8, pel: [0, 0, 69], pitch: 33, spine: 16, hL: LOCK_L, hR: LOCK_R, FL: REAR_A.L, FR: [-44, -18, 20] }, RA),
         G({ base: [16, -1], yaw: 10, pel: [0, 0, 77], pitch: 30, spine: 20, head: -24, hL: GRAB_L, hR: GRAB_R, FL: REAR_B.L, YL: 12, FR: REAR_B.R, YR: -12 }, RB)],
    [44, RA, RB, { ease: 'out' }],
  ],
  defense: [
    // B goes with the pull instead of against it: the elbow bends and comes home while he pivots on the planted feet
    [18, G({ base: [-53, -22], yaw: 6, pel: [0, 0, 68], pitch: 40, stw: 12, head: -28, hyaw: 8, HL: [2, -12, 94], HR: [4, -26, 92], FL: AL, FR: [-70, -32, 22], fpR: -20 }, NA),
         G({ base: [59, 3], yaw: 188, pel: [-3, 0, 72], pitch: 34, stw: -6, head: -34, hL: [22, 16, 92], eL: [-0.8, 0.3, -0.5], hR: [48, -14, 90], FL: BL, FR: BR0, fpR: -25 }, NB), { easeB: 'out' }],
    // hips square to the new angle, elbow tight to the ribs; A has stepped out and is holding nothing
    [22, G({ base: [-54, -28], yaw: 12, pel: [0, 0, 71], pitch: 34, head: -32, ...GUARD, FL: AL, FR: [-58, -48, 14] }, NA),
         G({ base: [63, 1], yaw: 193, pel: [0, 0, 72], pitch: 32, head: -34, hL: [26, 16, 90], eL: [-0.8, 0.3, -0.5], hR: [48, -14, 90], FL: BL, FR: BR0, fpR: -15 }, NB)],
    // both give ground back to open stance
    [26, G({ base: [-60, -20], yaw: 8, pel: [0, 0, 72], pitch: 32, ...GUARD, FL: AL, FR: [-72, -34, 21] }, NA), null],
    [27, null, G({ base: [65, 1], yaw: 189, pel: [0, 0, 72], pitch: 31, ...GUARD, FL: BL, FR: BR0 }, NB)],
    [30, G({ base: [-64, -10], yaw: 4, pel: [0, 0, 72], ...GUARD, FL: AL, FR: AR0 }, NA), null],
    [31, null, G({ base: [67, 0], yaw: 184, pel: [0, 0, 72], ...GUARD, FL: BL, FR: BR0 }, NB)],
    [34, G({ base: [-68, -3], yaw: 1, pel: [0, 0, 73], FL: AL, FR: AR0 }, NA), null],
    // (2026-12-04: B's foot is half way down on 35, so that the step ends gently; it landed on the last frame at 1.6 to 2 cm
    // per frame)
    [35, null, between(G({ base: [69, 0], yaw: 181, pel: [0, 0, 73], FL: [48, -15, 20], FR: BR0 }, NB), NB, 0.45)],
    [38, NA, NB, { ease: 'out' }],
  ],
  marks: { setup: [[10, 'Wrist posted', 'event']], success: [[18, 'Drag'], [27, 'Behind']], defense: [[18, 'Follows the drag']] },
}));
