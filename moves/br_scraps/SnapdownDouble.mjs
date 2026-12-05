// Snap-down double: from the collar tie A steps the lead foot out to the left and snaps B's head down toward his
// right hip; B has to step the back foot in to catch himself and rips his head and chest back up. A lets the head
// go, changes level under that reaction and takes a double leg with the head outside the right hip.
// Success: the shoulder goes through the hips, B is run back off his feet onto his seat, turns away to his base and
// A climbs the hips and covers (TOP).
// Defense: B gets both legs back, drops his chest on A's back and locks his arms around the body; A cannot finish,
// pops up to his feet, swimming the right arm under: over-under, both locked and stalled.
// Calmed 2026-12-03 (no drive and answer once the over-under is locked, the position is held; one settle key into TOP
// and a hold, see settleTop in ./poses.mjs and CALM of tools/dsl.mjs).
// The setup is shared with SnapdownDoubleScrap.mjs: change them together.
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, CLIMB_A, FALL_B2 } from '../../tools/poses_base.mjs';
import { OU_A, OU_B } from '../ties/poses.mjs';
import { W, toW, TOES, settleTop } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { tieStartA } from '../_start.mjs';   // the start: A's hand on B's elbow lets go where it is held (2026-12-04)

const ta = toW(TA), tb = toW(TB);
const AR0 = [-71, -26], BL0 = [29, -12];                 // tie feet that stay planted
const OA_L = [7.08, 47.66, 14], OA_R = [-41.9, 24.83, 11];   // A's feet in TOP (OA): the lead foot lands there on the run through
export const AL1 = [-30, 30], AR1 = [-66, -8];           // A's feet after the step out to the left
export const AL2 = [0, 40], BR1 = [56, 14];              // A's lead foot after the penetration step, B's foot stepped in
export const dblL = O('thigh_r', [2, 8, -14], { name: 'Left arm around the right thigh' }), dblR = O('thigh_l', [2, -8, -14], { name: 'Right arm around the left thigh' });
const bicepsA = O('upperarm_r', [-9, -11, 3], { name: 'Left hand inside on the right biceps', blendOut: 2 });
const shR = O('upperarm_l', [-3, 3, 5], { name: 'Right hand slides to the shoulder', blendOut: 2 });
const postL = O('upperarm_r', [0, -4, -4], { name: 'Left hand posts on the shoulder', blendOut: 2 }), postR = O('upperarm_l', [0, 4, -4], { name: 'Right hand posts on the shoulder', blendOut: 2 });
const kneesL = O('calf_r', [4, 6, -6], { name: 'Left arm around the right knee' });
const waistL = O('spine_01', [0, 8, 4.5], { name: 'Left hand on the waist' }), waistR = O('spine_01', [0, -8, 4.5], { name: 'Right hand on the waist' });
// B's lock around the body from on top, and the over-under that comes out of it (a hair off OVER_UNDER's own grips)
const lockR = O('spine_02', [0, 15, -4], { name: 'Right arm locked around the body' }), lockL = O('spine_02', [2, -15, -6], { name: 'Left arm locked around the body' });
const hipR = O('thigh_l', [-6, -4, 2], { name: 'Right hand pushes the hip' });
const ouAR = O('spine_03', [8, -18, -1.5], { name: 'Right underhook' }), ouAL = O('lowerarm_r', [0, 0, 1.5], { name: 'Left overhook, hand on the elbow' });
const ouBR = O('spine_03', [-8, 18, -1.5], { name: 'Right underhook' }), ouBL = O('lowerarm_r', [0, 0, 1.5], { name: 'Left overhook, hand on the elbow' });

export default liftToes(move({
  id: 'SnapdownDouble', name: 'Snap-down double', from: 'TIE', to: 'TOP', failTo: 'OVER_UNDER', actor: 'A',
  setup: tieStartA([
    // frame 0 is the collar tie itself; the hands on the elbows let go as soon as the bodies move
    [0, D(TA, { hL: { ...TA.hL, extend: false, blendOut: 1 } }), D(TB, { hL: { ...TB.hL, extend: false, blendOut: 1 } })],
    // the lead foot steps out to the left while the collar is loaded
    [3, W({ ...ta, at: [-49, -5, 77], yaw: -2, pitch: 36, spine: 22, head: -30, wfL: [-30, 22, 21], wfR: AR0, hL: bicepsA }), null],
    // the snap: head and arm are ripped down toward the right hip; B's back foot has to come in under him
    [6, W({ ...ta, at: [-56, 5, 71], yaw: -6, pitch: 44, spine: 26, head: -30, wfL: AL1, wfR: AR0, whL: [-12, 24, 70] }), null, { ease: 'in' }],
    [7, null, W({ ...tb, at: [45, 5, 66], yaw: 194, pitch: 64, spine: 28, head: 2, wfL: BL0, wfR: [62, 20, 20], hR: shR, whL: [10, -18, 44] }), { ease: 'out' }],
    [10, W({ ...ta, at: [-54, 12, 72], yaw: -8, pitch: 42, spine: 24, head: -30, wfL: AL1, wfR: [-68, -14, 20], hL: [36, 16, 70] }),
         W({ at: [44, 1, 66], yaw: 190, pitch: 58, spine: 26, head: -8, wfL: BL0, wfR: BR1, hR: shR, whL: [12, -22, 46] })],
    // B rips his head back up and posts on the shoulders, chin high; A lets the collar go
    [13, W({ at: [-48, 16, 67], yaw: -8, pitch: 44, spine: 16, head: -40, wfL: AL1, wfR: AR1, hL: [34, 16, 60], hR: [36, -14, 56] }),
         W({ at: [45, -5, 78], yaw: 182, pitch: 26, spine: 14, head: -46, wfL: BL0, wfR: BR1, hL: postL, hR: postR }), { easeB: 'out' }],
    // level change under the posting hands, the lead foot leaves for the penetration step
    [16, W({ at: [-38, 22, 55], yaw: -6, pitch: 58, spine: 8, head: -48, wfL: [-16, 36, 21], wfR: AR1, fpR: -25, hL: [34, 16, 46], hR: [36, -14, 44] }), null, { ease: 'in' }],
    // boundary: the step has landed outside B's right foot, head outside the hip, arms closing around both thighs
    [18, W({ at: [-20, 28, 50], yaw: -5, pitch: 66, spine: 4, head: -52, wfL: AL2, wfR: [-62, -4], fpR: -45, hL: dblL, hR: dblR }),
         W({ at: [44, -5, 73], yaw: 180, pitch: 36, spine: 22, head: -26, wfL: BL0, wfR: BR1, hL: [46, 14, 82], hR: [46, -14, 80] })],
  ]),
  success: [
    // the hit: shoulder through the hip crease, B folds over the back
    [21, W({ at: [-8, 28, 50], yaw: -5, pitch: 66, spine: 6, head: -50, wfL: AL2, wfR: [-34, 10, 17], fpR: -30, hL: dblL, hR: dblR }), null, { ease: 'out' }],
    [22, null, W({ at: [43, -6, 79], yaw: 180, pitch: 46, spine: 26, head: -6, wfL: [27, -12, 19], wfR: [52, 14, 20], fpL: 10, fpR: 10, hL: [40, -6, 74], hR: [40, -30, 74] })],
    // A runs through; B is carried back off his feet and reaches behind him for the mat
    [25, W({ at: [2, 26, 52], yaw: -6, pitch: 60, spine: 8, head: -42, wfL: AL2, wfR: [-10, 12], hL: dblL, hR: dblR }),
         W({ at: [52, -8, 64], yaw: 180, pitch: 6, spine: 30, head: 6, wfL: [26, -26, 28], wfR: [32, -2, 30], kL: [1, 0.3, 0.2], kR: [1, 0.3, 0.2], fpL: 10, fpR: 10, hL: [14, 30, 76], hR: [12, -32, 78] })],
    [29, W({ at: [10, 24, 44], yaw: -8, pitch: 68, spine: 8, head: -36, wfL: [12, 47, 22], wfR: [-14, 12, 13], fpR: -40, hL: kneesL, hR: [42, -12, 46] }),
         W({ at: [64, -8, 26], yaw: 180, pitch: -42, spine: 32, head: 18, wfL: [24, -30, 28], wfR: [26, -6, 26], kL: [1, 0.2, 1], kR: [1, 0.2, 1], fpL: 20, fpR: 20, hL: [-18, 26, 22], hR: [-18, -26, 22] }), { easeB: 'in' }],
    // B sits up on a hand and starts to turn away; A drops to the knees with the legs still hugged
    [34, W({ at: [0, 21, 47], yaw: -8, pitch: 66, spine: 10, head: -34, wfL: OA_L, fyL: 18, wfR: [-32, 15, 12], fpR: -70, kR: [1, -0.1, -0.8], hL: kneesL, hR: [44, -8, 42] }),
         W({ at: [62, -7, 24], yaw: 170, pitch: -26, spine: 34, head: 6, wfL: [26, -32, 24], wfR: [30, -8, 20], kL: [1, 0.2, 1], kR: [1, 0.2, 1], fpL: 20, fpR: 20, hL: [10, 34, 40], hR: [-10, -26, 24] })],
    // he turns onto the hip to get to his knees; A lets the legs go, lifts his chest over the turn and climbs to the waist
    [37, W({ at: [-4, 20, 54], yaw: -8, pitch: 52, spine: 12, head: -20, wfL: OA_L, fyL: 18, wfR: [-38, 21, 12], fpR: -72, kR: [1, -0.1, -0.8], hL: [28, 30, 52], hR: [34, -10, 56] }), null],
    [40, W({ ...toW(D(CLIMB_A, { base: [0, 16], pel: [0, 0, 50] })), wfL: OA_L, fpL: 0, fyL: 19, wfR: OA_R, fpR: -75, kR: [1, 0, -0.8], hL: waistL, hR: waistR }), D(FALL_B2, { base: [46, 0] }), { ease: 'out' }],
    // covered: both settle into the ride and hold it
    ...settleTop(63, false, true),
  ],
  defense: [
    // sprawl: both legs go back as the arms close; B's hips come across onto the head and shoulders
    [20, null, W({ at: [48, 2, 66], yaw: 178, pitch: 52, spine: 16, head: -30, wfL: [54, -24, 24], wfR: [80, 28, 24], fpL: -40, fpR: -40, whR: [4, 26, 76], whL: [6, -8, 74] }), { ease: 'out' }],
    [21, W({ at: [-14, 28, 48], yaw: -5, pitch: 70, spine: 6, head: -24, hyaw: 20, wfL: [-10, 39, 15], fpL: -20, wfR: [-62, 0, 12], fpR: -60, hL: [48, 14, 38], hR: [48, -14, 38] }), null],
    // the feet land far back, the hips are heavy and the arms lock around the body; A is flattened to his knees
    [24, null, W({ at: [52, 12, 55], yaw: 178, pitch: 60, spine: 14, head: -36, wfL: [92, -14, 13], wfR: [96, 38, 13], ...TOES, hR: lockR, hL: lockL })],
    [25, W({ at: [-22, 24, 41], yaw: -4, pitch: 82, spine: 8, head: -4, wfL: [-58, 38, 12], fpL: -72, kL: [1, 0.2, -0.8], wfR: [-62, 4, 12], fpR: -72, kR: [1, -0.1, -0.8], hL: [50, 22, 8], hR: [52, -18, 8] }), null],
    // A pushes the hips away from under the chest, knees where they landed; B hangs on the lock
    [30, W({ at: [-28, 18, 45], yaw: 0, pitch: 78, spine: 10, head: -10, wfL: [-58, 38, 12], fpL: -72, kL: [1, 0.2, -0.8], wfR: [-62, 4, 12], fpR: -72, kR: [1, -0.1, -0.8], hL: [50, 24, 8], hR: hipR }),
         W({ at: [50, 13, 59], yaw: 178, pitch: 56, spine: 14, head: -34, wfL: [92, -14, 13], wfR: [96, 38, 13], ...TOES, hR: lockR, hL: lockL })],
    // he pops up off the knees, both feet coming under him at once, and gets his head out on the left of the chest; B
    // has to walk his feet in to stay on him
    [36, W({ at: [-36, -4, 54], yaw: -2, pitch: 62, roll: -6, spine: 14, head: -22, hyaw: 10, wfL: [-40, 22, 22], fpL: -20, wfR: [-60, -2, 17], fpR: -60, kR: [1, -0.1, -0.6], hL: [40, 24, 34], eL: [-0.2, 1, -0.3], hR: hipR }),
         W({ at: [46, 18, 63], yaw: 180, pitch: 48, spine: 16, head: -32, wfL: [72, -10, 14], fpL: -20, wfR: [86, 36, 20], fpR: -30, hR: lockR, hL: lockL })],
    // up on both feet, the right arm swims under as they come chest to chest
    [42, W({ at: [-34, -4, 66], yaw: 0, pitch: 40, spine: 18, stw: 6, head: -22, hyaw: 8, wfL: [-29, 12, 14], wfR: [-56, -24, 22], hR: ouAR, whL: [2, 30, 98], eL: [-0.3, 1, 0.2] }),
         W({ at: [41, 11, 69], yaw: 180, pitch: 36, spine: 18, stw: 6, head: -22, hyaw: 8, wfL: [52, -12, 20], wfR: [70, 32], hR: ouBR, whL: [-4, -18, 100] })],
    // locked up chest to chest: neither can turn the other, and both hold it
    [48, OU_A, OU_B, { ease: 'inout' }],
    [66, OU_A, OU_B, { ease: 'out' }],
  ],
  marks: {
    setup: [[6, 'Snap'], [16, 'Level change']],
    success: [[21, 'Impact'], [29, 'Mat'], [50, 'Control']],
    defense: [[20, 'Sprawl'], [24, 'Grip'], [42, 'Break'], [48, 'Stalemate']],
  },
}));
