// Hip toss (right): A pummels the right arm under to B's back, keeps the left hand on B's right elbow,
// back-steps so the right hip is across and below B's hips, loads B on the hip and tosses him over it,
// following chest on chest into the near fall: B lands on the back and stays down while A settles across him.
// Defense: B sags the hips back out of the hip pocket and posts the free hand on A's hip; A has to square back up to the tie.
// Calmed 2026-12-03 (no bridge and no rebound after the landing, one settle into NEARFALL).
import { move, D, O } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { TA, TB, PA, PB, air, mat, grip, ROLL_B, LAND_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)
import { tieStartB } from '../_start.mjs';   // the start: B's hand on A's elbow lets go from rest (2026-12-04)

const ELBOW = TA.hL;                                   // the tie's grip on B's right elbow is never released
const COLLAR = TB.hR;

// bodies of the keys (hands are added below, because each hand is placed on the other wrestler's pose)
const a5 = { base: [-34, -17], pel: [0, 0, 74], pitch: 30, spine: 18, head: -24, hyaw: -10 };
const b6 = { base: [52, 8], yaw: 180, pel: [0, 0, 73], pitch: 38, spine: 18, head: -26 };
const a9 = { base: [-12, -16], yaw: 85, pel: [0, 0, 74], pitch: 16, spine: 14, stw: 16, head: -16, hyaw: 20 };
const b10 = { base: [48, 16], yaw: 190, pel: [0, 0, 74], pitch: 30, spine: 14, head: -16 };
const a14 = { base: [20, -10], yaw: 185, pel: [0, 0, 70], pitch: 20, spine: 16, stw: 14, head: -14, hyaw: 25 };
const b14 = { base: [44, 28], yaw: 200, pel: [0, 0, 74], pitch: 32, spine: 16, head: -14, hyaw: -20 };
const a19 = { base: [29, 20], yaw: 238, pel: [0, 0, 63], pitch: 26, spine: 16, stw: 20, head: -6, hyaw: 20 };
const b19 = { base: [27, 44], yaw: 272, pel: [0, 0, 84], pitch: 40, spine: 16, head: -4 };
const a23 = { base: [34, 38], yaw: 265, pel: [0, 0, 62], pitch: 52, spine: 20, stw: 24, head: 0, hyaw: 20 };
const b23 = { base: [8, 26], yaw: 352, pel: [0, 0, 98], pitch: 84, twist: 24, spine: 16, head: 6 };
const a25 = { base: [35, 50], yaw: 268, pel: [0, 0, 60], pitch: 56, spine: 18, stw: 14, head: -4 };
const b25 = { base: [4, 6], yaw: 356, pel: [0, 0, 88], pitch: 86, twist: 62, spine: 14, head: 10 };
const a27 = { base: [36, 56], yaw: 270, pel: [0, 0, 56], pitch: 56, spine: 18, stw: 10, head: -8 };
// defense
const aF18 = { ...a14, yaw: 195, pel: [0, 0, 66], pitch: 32, spine: 20, stw: 18 };
const aF24 = { ...a14, base: [18, -12], yaw: 180, pitch: 22, spine: 18, stw: 8 };
const bF18 = { base: [64, 34], yaw: 205, pel: [0, 0, 60], pitch: 50, spine: 14, head: -30 };
const bF24 = { base: [66, 34], yaw: 205, pel: [0, 0, 58], pitch: 52, spine: 14, head: -32 };

const PEC = grip(a14, 0, 'spine_03', [12, -8, 0], { name: 'Right arm trapped across the chest' });
const WRIST = O('hand_r', [0, 0, 2], { name: 'Left hand pins the right arm across the chest' });
const aFeet14 = { fL: [10, -26, 14, 190], fR: [14, 0, 14, 170] }, aFeet23 = { fL: [46, 22, 14, 250], fR: [20, 32, 14, 230] };
const bFeetF = { fL: [52, 12, 14], fR: [80, 52, 14] };

export default liftToes(move({
  id: 'HipToss', name: 'Hip toss', side: 'R', from: 'TIE', to: 'NEARFALL', failTo: 'TIE', actor: 'A',
  share: { frame: 15, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: tieStartB([
    [0, TA, TB],
    // A lets go of the collar and swims the right arm under, head outside B's shoulder; B clamps an overhook on that arm
    [5, mat({ ...a5, hL: ELBOW }, { fL: [-8, 4, 14], fR: [-71, -26, 14], hR: [18, -16, 92] }), null, { ease: 'out' }],
    [6, null, D(TB, { ...b6, hL: grip(a5, 0, 'upperarm_r', [0, -6, -10], { name: 'Overhook on the underhook arm' }), hR: COLLAR, fL: [22, 20, 14], fR: [-20, -18, 14] })],
    // right foot steps across in front of B's feet and the hips start to turn; B stands up into it and backs the lead foot out
    [9, mat({ ...a9, hR: grip(b10, 1, 'upperarm_l', [-8, -6, -8], { name: 'Right arm under the arm and around the back' }), eR: [-1, -0.3, -0.5], hL: ELBOW }, { fL: [-8, 4, 14, 60], fR: [14, 0, 14, 150] }), null],
    [10, null, mat({ ...b10, hL: grip(a9, 0, 'upperarm_r', [-5, -2, 2], { name: 'Overhook on the underhook arm' }), hR: COLLAR }, { fL: [40, 2, 14], fR: [71, 26, 14] })],
    // boundary: the back-step is finished, A's hips are in front of B's, but B's weight is still on his own feet
    [14, mat({ ...a14, hR: grip(b14, 1, 'upperarm_l', [-8, -6, -6], { name: 'Right arm under the arm and around the back' }), eR: [0, 1, -0.5], hL: WRIST }, aFeet14),
         mat({ ...b14, hL: grip(a14, 0, 'spine_02', [-13, -8, 0], { name: 'Left hand pushes on the back' }), hR: PEC }, { fL: [40, 2, 14], fR: [60, 42, 14] }), { easeA: 'in' }],
  ]),
  success: [
    // load: A sinks, turns under and pulls the elbow across; B comes up on the hip and his feet leave the mat
    [19, mat({ ...a19, hR: grip(b19, 1, 'pelvis', [-6, -12, 6], { name: 'Right arm around the waist' }), hL: WRIST }, { fL: [42, 12, 14, 250], fR: [16, 18, 14, 225] }),
         mat({ ...b19, hR: PEC }, { fL: [30, 76, 22], fR: [8, 68, 30], hL: [62, -6, 80] }), { ease: 'out' }],
    // top: B lies across A's back, head down toward A's left, legs trailing in the air
    [23, mat({ ...a23, hL: grip(b23, 1, 'upperarm_r', [4, -4, -10]) }, { ...aFeet23, hR: [0, 14, 86] }),
         air(b23, { fL: [-6, 14, -72], fR: [-16, -12, -70], hL: [26, 34, 62], hR: [34, -22, 52] })],
    // roll off the back in front of A; A comes up off the bow so his chest can follow B down
    [25, mat({ ...a25, hL: grip(b25, 1, 'upperarm_r', [6, -2, -10]) }, { ...aFeet23, hR: [8, 8, 80] }),
         air(b25, { fL: [10, 14, -70], fR: [-8, -12, -72], hL: [26, 32, 60], hR: [36, -24, 44] })],
    [27, mat({ ...a27, hL: grip(ROLL_B, 1, 'upperarm_r', [6, -2, -10]) }, { ...aFeet23, hR: [6, 14, 60] }),
         D(ROLL_B, { base: [2, 8] })],
    [30, null, LAND_B, { ease: 'in' }],
    [31, D(PA, { base: [36, 58], pel: [0, 0, 44], pitch: 68, spine: 12, head: -16, hL: grip(LAND_B, 1, 'upperarm_r', [8, -4, -8]), fL: [-40, 26, 13], fR: [-44, -24, 13], fpL: -40, fpR: -40 }), null],
    // A settles across the chest and B's turn ends flat under him: the near fall, held
    [40, ENDRUN(PA), PB, { ease: 'out' }],
    [48, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B drops the hips back out of the pocket, jams the left hand into A's hip and straightens the right arm on his back
    [18, mat({ ...aF18, hL: WRIST }, { ...aFeet14, hR: [14, 28, 100] }),
         mat({ ...bF18, hL: grip(aF18, 0, 'pelvis', [-12, -8, 4], { name: 'Hand posted on the hip' }), hR: grip(aF18, 0, 'spine_03', [-13, -6, 4], { name: 'Stiff arm on the back' }) }, bFeetF), { easeB: 'out' }],
    // A pulls on a body that will not come; B's weight stays behind his feet
    [24, mat({ ...aF24, hL: WRIST }, { ...aFeet14, hR: [12, 30, 104] }),
         mat({ ...bF24, hL: grip(aF24, 0, 'pelvis', [-12, -8, 4], { name: 'Hand posted on the hip' }), hR: grip(aF24, 0, 'spine_03', [-13, -6, 4], { name: 'Stiff arm on the back' }) }, bFeetF)],
    // A has to step back out and turn to face him again; B comes up behind his hands
    [29, mat({ base: [-10, -16], yaw: 110, pel: [0, 0, 75], pitch: 14, spine: 12, head: -16, hyaw: -40 }, { fL: [10, -26, 14, 150], fR: [-30, -26, 16, 60], hR: [10, -18, 100], hL: [-14, 10, 104] }),
         mat({ base: [62, 22], yaw: 194, pel: [0, 0, 66], pitch: 42, spine: 16, head: -30 }, { ...bFeetF, hL: [22, 4, 98], hR: [20, 30, 100] })],
    [35, mat({ base: [-40, -10], yaw: 6, pel: [0, 0, 75], pitch: 34, head: -30 }, { fL: [-18, 10, 14], fR: [-60, -26, 14], hR: [-4, -20, 106], hL: [-2, 20, 98] }),
         mat({ base: [55, 10], yaw: 183, pel: [0, 0, 74], pitch: 38, head: -28 }, { fL: [36, -10, 14], fR: [76, 30, 14], hL: [16, -6, 104], hR: [10, 20, 108] })],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [39, TA_TIED, TB, { ease: 'out' }],   // B is in the tie as well: A's hand closes on an elbow that has stopped
    [42, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }],
  ],
  marks: { success: [[19, 'Loaded'], [30, 'Impact']], defense: [[18, 'Hips back']] },
}));
