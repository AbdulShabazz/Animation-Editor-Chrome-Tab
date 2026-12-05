// Hip lock (right): B pummels in a left underhook; A answers with the whizzer (right arm over that arm),
// cranks B's shoulder down, steps the right hip across in front of him and throws him over it by the trapped arm,
// landing across the chest in the near fall: B lands on the back and stays down while A settles across him.
// Defense: B drops the hips under the whizzer, steps around the hip and keeps the underhook; the two square back up to the tie.
// Calmed 2026-12-03 (no bridge and no rebound after the landing, one settle into NEARFALL).
import { move, D } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { TA, TB, PA, PB, air, mat, grip, ROLL_B, LAND_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)
import { tieStartB } from '../_start.mjs';   // the start: B's hand on A's elbow lets go from rest (2026-12-04)

const ELBOW = TA.hL, COLLAR = TB.hR;
const whiz = b => grip(b, 1, 'upperarm_l', [0, 10, -5], { name: 'Whizzer over the left arm' });
const chin = b => grip(b, 1, 'head', [8, -6, -4], { name: 'Left hand on the chin' });

const b3 = { base: [48, 6], yaw: 180, pel: [0, 0, 72], pitch: 38, spine: 20, head: -28 };
const a5 = { base: [-42, -12], yaw: -6, pel: [0, 0, 72], pitch: 40, spine: 20, head: -30 };
const b7 = { base: [50, 8], yaw: 182, pel: [0, 0, 72], pitch: 36, spine: 18, head: -26 };
const a10 = { base: [-22, -22], yaw: 55, pel: [0, 0, 74], pitch: 12, spine: 10, stw: 10, head: -16, hyaw: 20 };
const b11 = { base: [54, 12], yaw: 188, pel: [0, 0, 70], pitch: 46, spine: 20, stw: -10, head: -24 };
const a15 = { base: [16, -12], yaw: 160, pel: [0, 0, 68], pitch: 28, spine: 18, stw: 10, head: -14, hyaw: 20 };
const b15 = { base: [48, 26], yaw: 198, pel: [0, 0, 70], pitch: 50, spine: 20, stw: -20, head: -20 };
const a20 = { base: [29, 20], yaw: 238, pel: [0, 0, 63], pitch: 30, spine: 18, stw: 20, head: -6, hyaw: 20 };
const b20 = { base: [10, 52], yaw: 250, pel: [0, 0, 84], pitch: 46, spine: 18, stw: -35, head: 0 };
const a24 = { base: [34, 38], yaw: 265, pel: [0, 0, 60], pitch: 56, spine: 20, stw: 24, head: 0, hyaw: 20 };
const b24 = { base: [8, 26], yaw: 350, pel: [0, 0, 94], pitch: 88, twist: 28, spine: 18, head: 10 };
const a26 = { base: [35, 50], yaw: 268, pel: [0, 0, 58], pitch: 58, spine: 18, stw: 14, head: -4 };
const b26 = { base: [4, 6], yaw: 356, pel: [0, 0, 82], pitch: 88, twist: 66, spine: 14, head: 12 };
const a28 = { base: [36, 56], yaw: 270, pel: [0, 0, 54], pitch: 58, spine: 18, stw: 10, head: -8 };
// defense
const aF19 = { ...a15, yaw: 168, pel: [0, 0, 64], pitch: 38, spine: 20, stw: 16 };
const bF19 = { base: [52, 32], yaw: 206, pel: [0, 0, 58], pitch: 44, spine: 16, stw: -10, head: -26 };
const aF25 = { base: [6, -14], yaw: 120, pel: [0, 0, 70], pitch: 24, spine: 16, head: -20 };
const bF25 = { base: [44, 44], yaw: 226, pel: [0, 0, 62], pitch: 40, spine: 16, head: -26 };

const UNDER = grip(TA, 0, 'spine_02', [0, -14, 0], { name: 'Left underhook' });
const aFeet15 = { fL: [3, -24, 14, 165], fR: [15, 2, 14, 145] }, aFeetTop = { fL: [46, 22, 14, 250], fR: [20, 32, 14, 230] };

export default liftToes(move({
  id: 'Hiplock', name: 'Hip lock', side: 'R', from: 'TIE', to: 'NEARFALL', failTo: 'TIE', actor: 'A',
  setup: tieStartB([
    [0, TA, TB],
    // B steps in and swims the left arm under A's right arm (start, 2026-12-04: on frame 5, was 3, so that the swim from
    // A's elbow to the underhook starts from rest; the underhook closes as the hand arrives)
    // A drops the right arm over it, clamps the whizzer and sags the hips back on it; B posts up to keep his shoulder
    [5, D(TA, { ...a5, hR: whiz(b3), eR: [0.3, -0.8, 0.5], hL: ELBOW, fL: [13, 24, 14], fR: [-29, -14, 14] }),
        mat({ ...b3, hL: { ...UNDER, blendIn: 1 }, hR: COLLAR }, { fL: [24, -12, 14], fR: [71, 26, 14] })],
    [7, null, mat({ ...b7, hL: UNDER, hR: COLLAR }, { fL: [24, -12, 14], fR: [71, 26, 14] })],
    // A circles on the whizzer and cranks the shoulder down; B is bent over but still square
    [10, mat({ ...a10, hR: whiz(b11), eR: [0, -0.6, 0.8], hL: ELBOW }, { fL: [-29, 12, 14, 40], fR: [-20, -34, 14, 30] }), null],
    [11, null, mat({ ...b11, hL: UNDER, hR: COLLAR }, { fL: [24, -12, 14], fR: [71, 26, 14] })],
    // boundary: the right hip has stepped across, B's head is down by A's hip, his feet are still under him
    [15, mat({ ...a15, hR: whiz(b15), eR: [-0.6, 0, 0.8], hL: chin(b15) }, aFeet15),
         mat({ ...b15, hL: UNDER, hR: grip(a15, 0, 'pelvis', [0, -12, 0], { name: 'Right hand blocks the hip' }) }, { fL: [28, -2, 14], fR: [62, 42, 14] }), { easeA: 'in' }],
  ]),
  success: [
    // load: A turns under and pulls the trapped arm and the chin around; B's feet leave the mat
    [20, mat({ ...a20, hR: whiz(b20), eR: [-0.6, 0, 0.8], hL: grip(b20, 1, 'upperarm_l', [4, 4, -14], { name: 'Left hand pulls the trapped arm' }) }, { fL: [42, 12, 14, 250], fR: [16, 18, 14, 225] }),
         mat({ ...b20, hL: grip(a20, 0, 'spine_02', [-5, -15, 2], { name: 'Left arm trapped under the whizzer' }), eL: [0, -1, 0.2] }, { fL: [28, 78, 22], fR: [8, 84, 28], hR: [-30, 34, 84] }), { ease: 'out' }],
    // top: B is whipped across A's back head first, legs trailing in the air
    [24, mat({ ...a24, hL: grip(b24, 1, 'upperarm_r', [4, -4, -10]) }, { ...aFeetTop, hR: [0, 14, 84] }),
         air(b24, { fL: [-6, 14, -72], fR: [-18, -12, -68], hL: [30, 30, 56], hR: [34, -22, 52] })],
    [26, mat({ ...a26, hL: grip(b26, 1, 'upperarm_r', [6, -2, -10]) }, { ...aFeetTop, hR: [8, 8, 76] }),
         air(b26, { fL: [12, 14, -70], fR: [-8, -12, -72], hL: [26, 32, 60], hR: [36, -24, 44] })],
    [28, mat({ ...a28, hL: grip(ROLL_B, 1, 'upperarm_r', [6, -2, -10]) }, { ...aFeetTop, hR: [6, 14, 58] }),
         D(ROLL_B, { base: [2, 8], pel: [0, 0, 52] })],
    [31, null, LAND_B, { ease: 'in' }],
    [32, D(PA, { base: [36, 58], pel: [0, 0, 44], pitch: 68, spine: 12, head: -16, hL: grip(LAND_B, 1, 'upperarm_r', [8, -4, -8]), fL: [-40, 26, 13], fR: [-44, -24, 13], fpL: -40, fpR: -40 }), null],
    // A settles across the chest and B's turn ends flat under him: the near fall, held
    [41, ENDRUN(PA), PB, { ease: 'out' }],
    [49, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B drops the hips under the crank and steps the right foot wide around A's hip, underhook still in
    [19, mat({ ...aF19, hR: whiz(bF19), eR: [-0.6, 0, 0.8], hL: chin(bF19) }, aFeet15),
         mat({ ...bF19, hL: UNDER, hR: grip(aF19, 0, 'pelvis', [0, -12, 0], { name: 'Right hand blocks the hip' }) }, { fL: [28, -2, 14], fR: [54, 64, 14] }), { easeB: 'out' }],
    // he is square to A's side now: the hip has nothing on it and A has to turn back to him
    [25, mat({ ...aF25, hR: whiz(bF25), eR: [0, -0.6, 0.8] }, { fL: [3, -24, 14, 120], fR: [-22, -30, 16, 80], hL: [10, 12, 104] }),
         mat({ ...bF25, hL: UNDER }, { fL: [38, 16, 14], fR: [54, 64, 14], hR: [18, 22, 100] })],
    [29, mat({ base: [-20, -14], yaw: 62, pel: [0, 0, 76], pitch: 14, spine: 10, head: -20, hyaw: -30 }, { fL: [-8, 2, 14], fR: [-22, -30, 14, 60], hR: [0, -22, 104], hL: [-16, 14, 106] }), null],
    [33, mat({ base: [-44, -10], yaw: 8, pel: [0, 0, 75], pitch: 30, head: -28 }, { fL: [-22, 10, 14], fR: [-62, -28, 14], hR: [-8, -20, 108], hL: [-6, 20, 100] }),
         mat({ base: [52, 14], yaw: 186, pel: [0, 0, 73], pitch: 38, head: -28, hL: UNDER }, { fL: [34, -8, 14], fR: [72, 36, 14], hR: [10, 22, 108] })],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [38, TA_TIED, TB, { ease: 'out' }],   // B is in the tie as well: A's hand closes on an elbow that has stopped
    [41, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }],
  ],
  marks: { success: [[20, 'Loaded'], [31, 'Impact']], defense: [[19, 'Hips down']] },
}));
