// Head and arm (right): A snaps the collar tie, pulls B's right arm tight across his chest with the left hand,
// slides the right arm around the head, pivots the hips through and throws B over the hip by head and arm,
// landing in the headlock with the chest on B's chest, then settles across him into the near fall. B lands on the back
// and stays down.
// Defense: B lowers the level, ducks the head out the back of the arm and comes behind; ends in rear standing with B in control.
// Calmed 2026-12-03 (no bridge and no rebound after the landing; one settle from the headlock into NEARFALL).
import { move, D, O } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { state } from '../../tools/poses_base.mjs';
import { TA, TB, PA, PB, air, mat, grip, LAND_B } from './poses.mjs';
import { tieStartB } from '../_start.mjs';   // the start: B's hand on A's elbow lets go from rest (2026-12-04)

const ELBOW = TA.hL, COLLAR = TB.hR;
const WRIST = O('hand_r', [0, 0, 2], { name: 'Left hand pulls the right arm across the chest' });
const lock = b => grip(b, 1, 'head', [-8, -8, -2], { name: 'Right arm around the head' });
const [RA2, RB2] = state('REAR', true);                 // A takes the front place, B the control
// The Fail ends exactly on the game's REAR idle with the roles exchanged (2026-12-01): A's elbows on the last key are given
// (RB's own swivels; the two-pass estimate of dsl.mjs cannot place B's forearms that A holds), and B's lock is a hair off
// REAR's own grips until the last key, which seats them afresh.
const RA2x = D(RA2, { eL: 30.2, eR: 29.9 }), LOCK2 = { hL: O('spine_01', [-16.5, -3, -2], { name: 'Left hand closing the lock' }), hR: O('spine_01', [-16.5, 4, -4], { name: 'Right hand closing the lock' }) };

const a4 = { base: [-46, -10], pel: [0, 0, 73], pitch: 40, spine: 24, head: -28 };
const b6 = { base: [50, 8], yaw: 180, pel: [0, 0, 78], pitch: 28, spine: 14, head: -14 };
const a8 = { base: [-14, -16], yaw: 80, pel: [0, 0, 76], pitch: 12, spine: 12, stw: 14, head: -14, hyaw: 25 };
const b10 = { base: [52, 16], yaw: 188, pel: [0, 0, 72], pitch: 46, spine: 20, head: -10 };
const a13 = { base: [18, -4], yaw: 172, pel: [0, 0, 68], pitch: 24, spine: 16, stw: 16, head: -10, hyaw: 25 };
const b13 = { base: [46, 38], yaw: 200, pel: [0, 0, 68], pitch: 56, spine: 22, head: -4 };
const a18 = { base: [29, 20], yaw: 238, pel: [0, 0, 63], pitch: 30, spine: 18, stw: 20, head: -6, hyaw: 20 };
const b18 = { base: [4, 50], yaw: 248, pel: [0, 0, 80], pitch: 58, spine: 20, stw: -25, head: 0 };
const a22 = { base: [34, 38], yaw: 268, pel: [0, 0, 60], pitch: 56, spine: 20, stw: 24, head: 0, hyaw: 20 };
const b22 = { base: [0, 30], yaw: 290, pel: [0, 0, 98], pitch: 86, twist: 50, spine: 18, head: 10 };
const a24 = { base: [36, 46], yaw: 285, pel: [0, 0, 58], pitch: 40, spine: 16, stw: 10, head: -6 };
const b24 = { base: [0, 14], yaw: 338, pel: [0, 0, 66], pitch: 88, twist: 110, spine: 14, head: 14 };
// A in the headlock position: on the right hip beside B's chest, armpit over the neck, legs spread
const aHead = { base: [46, 40], yaw: -40, pel: [0, 0, 28], pitch: 62, roll: 14, spine: 14, head: -24, fpL: -40, fpR: -30, kL: [-0.5, 0.5, 0.5], kR: [0.6, -0.3, 0.6], eR: [0.8, 0.6, 0.2] };
const headFeet = { fL: [20, 74, 12], fR: [86, 44, 12] };
const bHeld = D(LAND_B, { hR: [58, 52, 12], head: 12 });       // on the back, the far shoulder still a little up
// defense
const aF17 = { ...a13, yaw: 176, pel: [0, 0, 64], pitch: 40, spine: 20, stw: 20 };
const bF17 = { base: [62, 34], yaw: 200, pel: [0, 0, 56], pitch: 54, spine: 22, head: 10 };
const aF22 = { base: [4, -2], yaw: 180, pel: [0, 0, 70], pitch: 34, spine: 18, head: -20 };
const bF22 = { base: [38, 12], yaw: 186, pel: [0, 0, 64], pitch: 40, spine: 18, head: -20, hyaw: -30 };

const aFeet13 = { fL: [10, -18, 14, 180], fR: [14, 10, 14, 160] }, aFeetTop = { fL: [46, 22, 14, 250], fR: [20, 32, 14, 230] };

export default move({
  id: 'HeadAndArm', name: 'Head and arm', side: 'R', from: 'TIE', to: 'NEARFALL', failTo: 'REAR (A held)', actor: 'A',
  share: { frame: 14, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: tieStartB([
    [0, TA, TB],
    // A snaps the collar and pulls the far arm; B answers by standing up out of it
    [4, D(TA, { ...a4, fL: [13, 22, 14], fR: [-29, -16, 14] }), null, { ease: 'out' }],
    [6, null, D(TB, { ...b6, hL: grip(a4, 0, 'upperarm_r', [8, 0, -2], { name: 'Left hand pushes the shoulder' }) })],
    // that is the opening: the right foot steps across, the collar arm slides around the head
    [8, mat({ ...a8, hR: lock(b10), eR: [0.2, 0.4, 1], hL: ELBOW }, { fL: [-29, 12, 14, 50], fR: [14, 10, 14, 150] }), null],
    [10, null, mat({ ...b10, hL: grip(a8, 0, 'pelvis', [0, -13, 4], { name: 'Left hand posts on the hip' }), hR: COLLAR }, { fL: [38, -4, 14], fR: [71, 26, 14] })],
    // boundary: hips through, head clamped under the right arm, B's arm pulled across; his feet are still under him
    [13, mat({ ...a13, hR: lock(b13), hL: WRIST }, aFeet13),
         mat({ ...b13, hL: grip(a13, 0, 'pelvis', [-4, -12, 4], { name: 'Left hand posts on the hip' }), hR: grip(a13, 0, 'spine_03', [12, 0, -4], { name: 'Right arm trapped across the chest' }) }, { fL: [34, 12, 14], fR: [60, 54, 14] }), { easeA: 'in' }],
  ]),
  success: [
    // load: A turns under with the head and arm; B is bent over the hip and his feet leave the mat
    [18, mat({ ...a18, hR: lock(b18), hL: WRIST }, { fL: [42, 12, 14, 250], fR: [16, 18, 14, 225] }),
         mat({ ...b18, hR: grip(a18, 0, 'spine_03', [12, 0, -4], { name: 'Right arm trapped across the chest' }) }, { fL: [25, 74, 22], fR: [5, 82, 28], hL: [26, 30, 70] }), { ease: 'out' }],
    // top: B comes over the right shoulder and hip, head still in the arm, legs overhead
    [22, mat({ ...a22, hR: lock(b22) }, { ...aFeetTop, hL: [30, 2, 70] }),
         air(b22, { fL: [6, 14, -62], fR: [-8, -12, -60], hL: [30, 30, 56], hR: [34, -22, 50] })],
    [24, mat({ ...a24, hR: lock(b24) }, { ...aFeetTop, hL: [44, 16, 62] }),
         air(b24, { fL: [16, 14, -60], fR: [0, -12, -64], hL: [28, 32, 58], hR: [36, -24, 44] })],
    [27, null, D(LAND_B, { hR: [54, 50, 14] }), { ease: 'in' }],
    // A drops with him into the headlock: on the right hip, armpit over the neck, chest on the chest
    [28, mat({ ...aHead, pel: [0, 0, 40], pitch: 52, hR: lock(LAND_B) }, { ...headFeet, hL: [90, 30, 20] }), null],
    [31, mat({ ...aHead, hR: lock(bHeld) }, { ...headFeet, hL: [94, 30, 8] }), bHeld, { ease: 'out' }],
    // A lets go of the head and turns across the chest; B is flat under him: the near fall, held
    [41, ENDRUN(PA), PB, { ease: 'inout' }],
    [48, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B drops the level and pulls the head back down out of the arm, left hand on A's hip
    [17, mat({ ...aF17, hL: WRIST }, { ...aFeet13, hR: [22, 16, 84] }),
         mat({ ...bF17, hL: grip(aF17, 0, 'pelvis', [0, -13, 4], { name: 'Left hand posts on the hip' }) }, { fL: [44, 16, 14], fR: [70, 60, 14], hR: [28, 24, 70] }), { easeB: 'out' }],
    // the head is out the back; B steps in behind and wraps the waist while A stumbles through his own throw
    [22, mat(aF22, { fL: [-8, -16, 14], fR: [14, 10, 14, 170], hR: [-22, 22, 78], hL: [-22, -22, 80] }),
         mat({ ...bF22, ...LOCK2 }, { fL: [20, -18, 14], fR: [58, 28, 14] })],
    [28, D(RA2, { base: [-10, 0], pel: [0, 0, 74], pitch: 32, hL: [30, 14, 70], hR: [30, -14, 70] }),
         mat({ ...RB2, base: [24, 0], pel: [0, 0, 66], pitch: 38, hyaw: -40, ...LOCK2 }, { fL: [2, -30, 14], fR: [44, 8, 14] })],
    // A is on REAR 3 frames early with the hands free on the place of B's forearms; the last key closes the grips there
    // while A holds still (2026-12-04, as moves/_tietail.mjs: dsl.mjs keys these grips 9 to 18 cm off, and the grips that
    // blended in on the last key pulled the hands that way)
    [32, D(RA2x, { hL: [12.4, 21.7, 80], hR: [9.4, -20.4, 79.6] }), null, { easeA: 'out' }],
    [35, D(RA2x, { hL: { ...RA2x.hL, blendIn: 8 }, hR: { ...RA2x.hR, blendIn: 8 } }), RB2, { ease: 'out', easeA: 'hold' }],
  ],
  marks: { success: [[18, 'Loaded'], [27, 'Impact'], [31, 'Headlock']], defense: [[17, 'Level change'], [22, 'Behind']] },
});
