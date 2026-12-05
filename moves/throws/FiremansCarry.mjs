// Fireman's carry (right): A slides the left hand up to B's right triceps, pops the arm up and drops to the knees
// under his centre with the head outside the right hip and the right arm through the crotch; he loads B across the
// shoulders, turns the corner on the knees and dumps him off the front onto the back, following into the near fall.
// B lands on the back and stays down.
// Defense: B sprawls the hips back, drops his chest on A's shoulders and overhooks the head; A is left on hands and knees in the front headlock.
// Calmed 2026-12-03 (no bridge and no rebound after the landing; one settle into NEARFALL).
import { move, D } from '../../tools/dsl.mjs';
import { state } from '../../tools/poses_base.mjs';
import { TA, TB, PA, PB, air, mat, grip, LAND_B } from './poses.mjs';
import { UNDER_REACH, nearGrip } from '../legs/poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { tieStartB } from '../_start.mjs';   // the start: B's hand on A's elbow lets go from rest (2026-12-04)

const tri = b => grip(b, 1, 'upperarm_r', [6, 0, -10], { name: 'Left hand on the triceps' });
const crotch = b => grip(b, 1, 'thigh_r', [-6, 6, -8], { name: 'Right arm through the crotch' });
const [FB2, FA2] = state('FRONTHEAD', true);            // A on hands and knees, B over him with the front headlock
const kneel = { kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8], fpL: -75, fpR: -75 };

const a4 = { base: [-46, 2], yaw: 4, pel: [0, 0, 62], pitch: 42, spine: 20, head: -34 };
const b6 = { base: [52, 8], yaw: 181, pel: [0, 0, 72], pitch: 40, spine: 18, head: -26 };
const a8 = { base: [-20, 16], yaw: 6, pel: [0, 0, 52], pitch: 48, spine: 18, head: -36, fpR: -70, kR: [1, -0.2, -0.8] };
const a11 = { base: [0, 12], yaw: 14, pel: [0, 0, 48], pitch: 48, spine: 16, stw: 10, head: -30, fpR: -75, kR: [1, -0.2, -0.8] };
const b11 = { base: [54, 10], yaw: 182, pel: [0, 0, 74], pitch: 42, spine: 18, head: -24 };
// the carry: A is across under B, facing his right side; then he turns the corner to the left with B on the shoulders
const a15 = { base: [36, -14], yaw: 85, pel: [0, 0, 46], pitch: 50, spine: 14, head: -30, ...kneel };
const b15 = { base: [56, 24], yaw: 188, pel: [0, 0, 96], pitch: 70, spine: 16, head: -8 };
const a19 = { base: [36, -6], yaw: 95, pel: [0, 0, 48.5], pitch: 28, spine: 12, head: -20, ...kneel };
const b19 = { base: [56, 24], yaw: 188, pel: [0, 0, 112], pitch: 86, spine: 12, head: 0 };
const a25 = { base: [52, 22], yaw: 185, pel: [0, 0, 48.5], pitch: 28, spine: 12, head: -20, ...kneel };
const b25 = { base: [20, 41], yaw: 278, pel: [0, 0, 112], pitch: 86, spine: 12, head: 0 };
const a31 = { base: [37, 46], yaw: 265, pel: [0, 0, 46], pitch: 60, spine: 20, stw: 16, head: -6, ...kneel };
const b31 = { base: [13, -2], yaw: 355, pel: [0, 0, 88], pitch: 86, twist: 20, spine: 14, head: 8 };
const a33 = { base: [37, 50], yaw: 272, pel: [0, 0, 48], pitch: 44, spine: 16, head: -8, ...kneel };
const b33 = { base: [6, -2], yaw: 358, pel: [0, 0, 58], pitch: 88, twist: 104, spine: 14, head: 14 };
// defense
const aF15 = { base: [-8, 10], yaw: 10, pel: [0, 0, 44], pitch: 70, spine: 8, head: -14, ...kneel };
const bF15 = { base: [80, 10], yaw: 182, pel: [0, 0, 60], pitch: 52, spine: 14, head: -34, fpL: -50, fpR: -50 };
const aF21 = { base: [-22, 0], yaw: 4, pel: [0, 0, 46], pitch: 74, spine: 12, head: -12, ...kneel };
const bF21 = { base: [76, 4], yaw: 181, pel: [0, 0, 56], pitch: 62, spine: 18, head: -38, fpL: -45, fpR: -45 };

const bFeet = { fL: [29, -12, 14], fR: [71, 26, 14] };
const hang = { fL: [30, 13, -58], fR: [24, -13, -60] };

export default liftToes(move({
  id: 'FiremansCarry', name: "Fireman's carry", side: 'R', from: 'TIE', to: 'NEARFALL', failTo: 'FRONTHEAD (A bottom)', actor: 'A',
  setup: tieStartB([
    [0, TA, TB],
    // A changes level and runs the left hand up to the triceps, popping B's arm off his neck
    [4, mat({ ...a4, hL: TA.hL }, { fL: [-29, 12, 14], fR: [-71, -26, 14], hR: [0, -14, 72] }), null, { ease: 'out' }],
    // B feels the level change: hips back a little, left hand on the shoulder, arm pulling home
    [6, null, mat({ ...b6, hL: grip(a4, 0, 'upperarm_r', [0, 0, 8], { name: 'Left hand posts on the shoulder' }) }, { ...bFeet, hR: [14, 20, 104] }), { easeB: [0.3, 0, 0.75, 0.75] }],   // (start, 2026-12-04: from rest, a little quicker than the library start, so that A keeps his hand on B's elbow through the level change)
    // right knee to the mat between B's feet, head going outside the right hip
    [8, mat({ ...a8, hL: tri(b6) }, { fL: [-2, 34, 14, 20], fR: [-50, 0, 11, 8], hR: [30, 6, 52] }), null],
    // boundary: under the arm on a knee, right hand reaching through the legs; B's weight is still on his own feet
    [11, mat({ ...a11, hL: tri(b11), hR: crotch(b11) }, { fL: [16, 34, 14, 30], fR: [-32, 0, 11, 14] }),
         mat({ ...b11, hL: grip(a11, 0, 'spine_02', [-13, -6, 0], { name: 'Left hand on the back' }) }, { ...bFeet, hR: [22, 34, 84] }), { easeA: 'in' }],
  ]),
  success: [
    // A slides both knees under and turns across; B folds over the shoulders and his feet leave the mat
    [15, mat({ ...a15, hL: tri(b15), hR: crotch(b15) }, { fL: [16, -40, 11, 85], fR: [50, -44, 11, 85] }),
         mat({ ...b15 }, { fL: [70, 10, 22], fR: [82, 34, 26], hL: [36, -4, 62], hR: [18, 40, 70] }), { ease: 'out' }],
    // loaded: B lies across the shoulders, head hanging on the arm side, legs on the crotch side
    [19, mat({ ...a19, hL: tri(b19), hR: crotch(b19) }, { fL: [18, -36, 11, 95], fR: [52, -40, 11, 95] }),
         air(b19, { ...hang, hL: [40, 30, 30], hR: [44, -16, 34] })],
    // A turns the corner to the left on the knees, pulling the arm down and lifting the leg
    [25, mat({ ...a25, hL: tri(b25), hR: crotch(b25) }, { fL: [82, 2, 11, 185], fR: [84, 36, 11, 185] }),
         air(b25, { ...hang, hL: [40, 30, 30], hR: [44, -16, 34] })],
    // he bows and B starts off the front of the shoulders
    [31, mat({ ...a31, hL: tri(b31) }, { fL: [52, 80, 11, 265], fR: [20, 82, 11, 265], hR: [4, 10, 60] }),
         air(b31, { fL: [14, 14, -66], fR: [-4, -12, -64], hL: [30, 30, 54], hR: [36, -20, 44] })],
    [33, mat({ ...a33, hL: tri(b33) }, { fL: [52, 82, 11, 268], fR: [20, 84, 11, 268], hR: [6, 16, 50] }),
         air(b33, { fL: [18, 14, -60], fR: [2, -12, -64], hL: [28, 32, 58], hR: [34, -24, 44] })],
    [36, null, D(LAND_B, { hR: [58, 34, 30] }), { ease: 'in' }],
    // A keeps the arm and drops across the chest from the knees
    [37, mat({ ...PA, base: [36, 56], pel: [0, 0, 42], pitch: 66, spine: 12, head: -16, hL: tri(LAND_B), fpL: -75, fpR: -75 }, { fL: [52, 90, 12], fR: [18, 94, 12] }), null],
    // he settles across the chest; B's turn ends flat under him: the near fall, held
    [46, PA, PB, { ease: 'out' }],
    [54, PA, PB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B kicks the legs back and drops the hips; his chest lands on A's shoulders and the right arm wraps the head
    [15, mat({ ...aF15 }, { fL: [-44, 26, 11, 10], fR: [-44, -6, 11, 10], hL: [36, 30, 9], hR: [38, -8, 9] }),
         mat({ ...bF15, hR: grip(aF15, 0, 'neck_01', [2, 8, -8], { name: 'Right arm overhooks the head' }), hL: grip(aF15, 0, 'upperarm_r', [0, -6, -4], { name: 'Left hand on the arm' }) }, { fL: [112, -14, 13], fR: [116, 30, 13] }), { easeB: 'out' }],
    // A is flattened onto hands and knees under the sprawl and has to back out
    [21, mat({ ...aF21 }, { fL: [-58, 16, 11, 4], fR: [-58, -16, 11, 4], hL: [28, 22, 9], hR: [28, -22, 9] }),
         mat({ ...bF21, hR: grip(aF21, 0, 'neck_01', [2, 8, -8], { name: 'Right arm overhooks the head' }), hL: grip(aF21, 0, 'upperarm_r', [0, -6, -4], { name: 'Left hand on the arm' }) }, { fL: [112, -22, 13], fR: [116, 30, 13] })],
    // (A's hands are free until the last key and B's grips a hair off FA's, so the clip ends exactly on the game's
    // FRONTHEAD with the roles exchanged: see UNDER_REACH in ../legs/poses.mjs; 2026-12-01)
    [29, D(FB2, { base: [-40, 0], ...UNDER_REACH }), nearGrip(D(FA2, { base: [70, 0] }))],
    [37, FB2, FA2, { ease: 'out' }],
  ],
  marks: { success: [[19, 'Loaded'], [36, 'Impact']], defense: [[15, 'Sprawl'], [21, 'Front headlock']] },
}));
