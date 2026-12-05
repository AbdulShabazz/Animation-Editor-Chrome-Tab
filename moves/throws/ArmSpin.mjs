// Arm spin (right): A takes B's right arm in both hands (wrist and above the elbow), steps in and spins underneath it
// with the back to B, drops the level to the knees and throws B over the right shoulder by the arm,
// then follows the arm down chest on chest into the near fall. B lands on the back and stays down.
// Defense: B sits the hips back and pulls the arm and A down; A lands on hands and knees and B covers on top.
// Calmed 2026-12-03 (no bridge and no rebound after the landing; one settle into NEARFALL).
import { move, D, O } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { state } from '../../tools/poses_base.mjs';
import { TA, TB, PA, PB, air, mat, grip, LAND_B } from './poses.mjs';
import { nearGrip } from '../legs/poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { tieStartB } from '../_start.mjs';   // the start: B's hand on A's elbow lets go from rest (2026-12-04)

const FOREARM = TA.hL;
const WRIST = O('hand_r', [0, 0, 2], { name: 'Left hand on the wrist' });
const arm = (b, opt = {}) => grip(b, 1, 'upperarm_r', [10, 2, -10], { name: 'Right hand above the elbow', ...opt });
const [OB2, OA2] = state('TOP', true);                  // A on hands and knees, B on top

const a4 = { base: [-44, -8], pel: [0, 0, 72], pitch: 36, spine: 22, head: -28 };
const b6 = { base: [52, 10], yaw: 182, pel: [0, 0, 74], pitch: 36, spine: 18, head: -26 };
const a8 = { base: [2, 0], yaw: 95, pel: [0, 0, 66], pitch: 20, spine: 14, stw: 10, head: -14, hyaw: 20 };
const b9 = { base: [56, 16], yaw: 190, pel: [0, 0, 72], pitch: 40, spine: 18, head: -22 };
const a12 = { base: [24, 10], yaw: 178, pel: [0, 0, 54], pitch: 30, spine: 18, stw: 10, head: -12, hyaw: 15 };
const b12 = { base: [62, 26], yaw: 200, pel: [0, 0, 72], pitch: 44, spine: 18, head: -16 };
const a16 = { base: [28, 22], yaw: 205, pel: [0, 0, 50], pitch: 50, spine: 20, stw: 20, head: -4, hyaw: 15 };
const b16 = { base: [30, 52], yaw: 240, pel: [0, 0, 80], pitch: 62, spine: 20, stw: -20, head: 4 };
const kneel = { kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] };
const a20 = { base: [34, 40], yaw: 262, pel: [0, 0, 46], pitch: 64, spine: 20, stw: 24, head: 4, hyaw: 20, fpL: -75, fpR: -75, ...kneel };
const b20 = { base: [0, 30], yaw: 290, pel: [0, 0, 90], pitch: 86, twist: 50, spine: 18, head: 12 };
const a22 = { base: [36, 46], yaw: 282, pel: [0, 0, 46], pitch: 44, spine: 16, head: -8, fpL: -75, fpR: -75, ...kneel };
const b22 = { base: [0, 14], yaw: 338, pel: [0, 0, 60], pitch: 88, twist: 110, spine: 14, head: 14 };
const knees = { fL: [48, 76, 11, 262], fR: [20, 78, 11, 262] };
// defense
const aF16 = { base: [24, 10], yaw: 178, pel: [0, 0, 48], pitch: 40, spine: 20, head: -6 };
const bF16 = { base: [70, 30], yaw: 198, pel: [0, 0, 56], pitch: 40, spine: 14, head: -30 };
const aF21 = { base: [2, 4], yaw: 180, pel: [0, 0, 46], pitch: 76, spine: 4, head: -24 };
const bF21 = { base: [40, 10], yaw: 186, pel: [0, 0, 58], pitch: 58, spine: 18, head: -34 };

const aFeet12 = { fL: [14, -6, 14, 180], fR: [18, 26, 14, 165] };

export default liftToes(move({
  id: 'ArmSpin', name: 'Arm spin', side: 'R', from: 'TIE', to: 'NEARFALL', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 14, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: tieStartB([
    [0, TA, TB],
    // A lets go of the neck and takes the collar-tie arm in both hands: right on the wrist, left under the elbow
    [4, D(TA, { ...a4, hL: FOREARM, hR: O('hand_r', [0, 0, -2], { name: 'Right hand on the wrist', blendOut: 1 }), fL: [15, 20, 14], fR: [-27, -18, 14] }), null, { ease: 'out' }],
    // B feels it, hauls the arm back toward his ribs and pushes on the shoulder
    [6, null, mat({ ...b6, hL: grip(a4, 0, 'upperarm_r', [8, 0, 2], { name: 'Left hand pushes the shoulder' }) }, { fL: [29, -12, 14], fR: [71, 26, 14], hR: [2, 4, 108] })],
    // A goes with the pull: the right foot steps in, he turns under the arm, right arm hooking above the elbow
    [8, mat({ ...a8, hL: WRIST }, { fL: [-29, 12, 14, 60], fR: [18, 26, 16, 150], hR: [20, 40, 98] }), null],
    [9, null, mat({ ...b9, hL: grip(a8, 0, 'spine_03', [-12, -8, 0], { name: 'Left hand on the back' }) }, { fL: [34, -6, 14], fR: [71, 26, 14], hR: [8, 22, 112] })],
    // boundary: back to B, level dropped, the arm is over the right shoulder; B's hips are still behind him
    [12, mat({ ...a12, hL: WRIST, hR: arm(b12, { blendIn: 1 }) }, aFeet12),
         mat({ ...b12, hL: grip(a12, 0, 'spine_02', [-13, 8, 0], { name: 'Left hand on the back' }), hR: grip(a12, 0, 'spine_03', [13, -4, -2], { name: 'Right arm pulled over the shoulder' }), eR: [1, 0, 0.8] }, { fL: [40, 2, 14], fR: [78, 40, 14] }), { easeA: 'in' }],
  ]),
  success: [
    // A bows and pulls the arm down across his chest; B comes onto the shoulder and his feet leave the mat
    [16, mat({ ...a16, hL: WRIST, hR: arm(b16) }, { fL: [36, 8, 14, 215], fR: [14, 28, 14, 200] }),
         mat({ ...b16, hR: grip(a16, 0, 'spine_03', [13, -4, -2], { name: 'Right arm pulled over the shoulder' }), eR: [1, 0, 0.8] }, { fL: [50, 74, 22], fR: [30, 84, 28], hL: [34, 14, 70] }), { ease: 'out' }],
    // A is on the knees, B goes over the right shoulder with the legs overhead
    [20, mat({ ...a20, hR: arm(b20) }, { ...knees, hL: [14, -14, 50] }),
         air(b20, { fL: [6, 14, -62], fR: [-8, -12, -60], hL: [30, 30, 56], hR: [36, -20, 44] })],
    [22, mat({ ...a22, hR: arm(b22) }, { ...knees, hL: [44, 14, 44] }),
         air(b22, { fL: [16, 14, -60], fR: [0, -12, -64], hL: [28, 32, 58], hR: [36, -24, 44] })],
    [25, null, D(LAND_B, { twist: 170, hR: [58, 34, 30], hL: [36, -60, 20] }), { ease: 'in' }],
    // A keeps the arm and drops across the chest from the knees
    [26, mat({ ...PA, base: [36, 54], pel: [0, 0, 42], pitch: 66, spine: 12, head: -16, hL: WRIST, hR: arm(D(LAND_B, { twist: 170 })), fpL: -75, fpR: -75 }, { fL: [52, 88, 12], fR: [18, 92, 12] }), null],
    // he lets the arm go and settles across the chest; B's turn ends flat under him: the near fall, held
    [36, ENDRUN(PA), PB, { ease: 'out' }],
    [44, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B sits the hips back and down and hauls his arm back; A is stretched under it and his knees give
    [16, mat({ ...aF16, hL: WRIST }, { ...aFeet12, hR: [6, 26, 70] }),
         mat({ ...bF16, hL: grip(aF16, 0, 'spine_03', [-13, 6, 2], { name: 'Left hand drives the shoulders down' }) }, { fL: [48, 6, 14], fR: [86, 46, 14], hR: [30, 32, 76] }), { easeB: 'out' }],
    // A is pulled down onto hands and knees; B follows him to the mat with the chest on his back
    [21, mat({ ...aF21, fpL: -75, fpR: -75, ...kneel }, { fL: [38, -12, 11, 180], fR: [38, 20, 11, 180], hL: [-50, -18, 8], hR: [-50, 24, 8] }),
         mat({ ...bF21, hL: grip(aF21, 0, 'spine_02', [-10, 12, 0], { name: 'Left hand on the back' }), hR: grip(aF21, 0, 'spine_01', [-8, -13, 0], { name: 'Right arm around the waist' }) }, { fL: [48, -14, 14], fR: [80, 30, 13] })],
    // B moves around to the side and locks the waist; A builds his base
    [29, D(OB2, { base: [-16, 0], pel: [0, 0, 44], pitch: 86 }),
         nearGrip(D(OA2, { base: [16, -14], yaw: 172, pel: [0, 0, 56], pitch: 60 }))],   // (B's grips a hair off TOP's own until the last key; 2026-12-01)
    [37, OB2, OA2, { ease: 'out' }],
  ],
  marks: { success: [[16, 'Loaded'], [25, 'Impact']], defense: [[16, 'Hips back'], [21, 'Hands and knees']] },
}));
