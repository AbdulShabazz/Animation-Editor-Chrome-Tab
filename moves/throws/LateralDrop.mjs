// Lateral drop (right): A pummels into the over-under (right arm over B's left, left arm under his right) and circles;
// he steps the left foot outside and deep, pops the hips in, arches and twists to the right, and B is thrown
// sideways over him onto the back with A turning in on top, chest on chest, for the near fall. B lands on the back and
// stays down while A settles across him.
// Defense: B squares the hips, sinks and widens the base; the arch lifts nothing, the throw stalls and both work back to the tie.
// Calmed 2026-12-03 (no bridge and no rebound after the landing, one settle into NEARFALL).
import { move, D } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { TA, TB, PA, PB, air, mat, grip, LAND_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

const over = b => grip(b, 1, 'upperarm_l', [0, 8, -10], { name: 'Right overhook' });
const under = b => grip(b, 1, 'spine_03', [-12, -9, -4], { name: 'Left underhook on the back' });
const bOver = a => grip(a, 0, 'upperarm_l', [0, 8, -10], { name: 'Overhook on the underhook arm' });
const bUnder = a => grip(a, 0, 'spine_03', [-12, -9, -4], { name: 'Underhook on the back' });

// the clinch circles a quarter turn to A's left while they pummel
const a4 = { base: [-30, -8], yaw: 10, pel: [0, 0, 77], pitch: 20, spine: 14, head: -18, hyaw: -15 };
const b5 = { base: [40, 24], yaw: 195, pel: [0, 0, 77], pitch: 20, spine: 14, head: -18, hyaw: -15 };
const a8 = { base: [-2, 4], yaw: 40, pel: [0, 0, 77], pitch: 16, spine: 12, head: -16, hyaw: -15 };
const b9 = { base: [28, 46], yaw: 222, pel: [0, 0, 74], pitch: 18, spine: 12, head: -16, hyaw: -15 };
const a12 = { base: [18, 16], yaw: 65, pel: [0, 0, 75], pitch: 12, spine: 10, head: -14, hyaw: -15 };
const b13 = { base: [26, 66], yaw: 250, pel: [0, 0, 72], pitch: 16, spine: 12, head: -14, hyaw: -15 };
const a16 = { base: [34, 30], yaw: 85, pel: [0, 0, 70], pitch: 8, spine: 6, head: -10, hyaw: -15 };
const b16 = { base: [24, 78], yaw: 268, pel: [0, 0, 72], pitch: 14, spine: 10, head: -12, hyaw: -15 };
// the throw
const a20 = { base: [34, 34], yaw: 60, pel: [0, 0, 84], pitch: -28, spine: -10, head: -10 };
const b20 = { base: [28, 58], yaw: 268, pel: [0, 0, 98], pitch: 25, roll: -30, spine: 10, head: -6 };
const a24 = { base: [34, 40], yaw: 0, pel: [0, 0, 80], pitch: 10, roll: 50, spine: 0, head: -10 };
const b24 = { base: [16, 34], yaw: 0, pel: [0, 0, 110], pitch: 86, twist: -100, spine: 10, head: 10 };
const a28 = { base: [35, 52], yaw: -60, pel: [0, 0, 64], pitch: 48, roll: 20, spine: 10, head: -14 };
const b28 = { base: [4, 8], yaw: 0, pel: [0, 0, 50], pitch: 86, twist: -156, spine: 8, head: 14 };
// defense
const aF20 = { base: [34, 32], yaw: 80, pel: [0, 0, 78], pitch: -12, spine: -6, head: -10, hyaw: -15 };
const bF20 = { base: [24, 86], yaw: 268, pel: [0, 0, 60], pitch: 30, spine: 10, head: -24, hyaw: -15 };
const aF26 = { base: [32, 26], yaw: 82, pel: [0, 0, 72], pitch: 18, spine: 12, head: -16, hyaw: -15 };
const bF26 = { base: [24, 88], yaw: 268, pel: [0, 0, 62], pitch: 32, spine: 12, head: -24, hyaw: -15 };

const aFeet16 = { fL: [10, 56, 14, 100], fR: [44, 20, 14, 70] }, bFeet16 = { fL: [42, 66, 14, 250], fR: [8, 86, 14, 280] };

export default liftToes(move({
  id: 'LateralDrop', name: 'Lateral drop', side: 'R', from: 'TIE', to: 'NEARFALL', failTo: 'TIE', actor: 'A',
  share: { frame: 17, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: tieStart([
    [0, TA, TB],
    // A steps in and pummels: right arm over B's left, left arm swimming under his right
    [4, mat({ ...a4, hR: over(b5) }, { fL: [-10, 12, 14, 20], fR: [-71, -26, 14], hL: [8, 22, 96] }), null, { ease: 'out' }],
    [5, null, mat({ ...b5, hL: bUnder(a4) }, { fL: [29, -12, 14], fR: [58, 50, 14, 200], hR: [4, 36, 108] })],
    // locked over-under, chest to chest; A circles left, B pummels back and turns with him
    [8, mat({ ...a8, hR: over(b9), hL: under(b9) }, { fL: [-10, 12, 14, 40], fR: [-14, -14, 14, 30] }), null],
    [9, null, mat({ ...b9, hL: bUnder(a8), hR: bOver(a8) }, { fL: [34, 26, 14, 215], fR: [58, 50, 14, 230] })],
    [12, mat({ ...a12, hR: over(b13), hL: under(b13) }, { fL: [8, 36, 14, 75], fR: [-14, -14, 14, 50] }), null],
    [13, null, mat({ ...b13, hL: bUnder(a12), hR: bOver(a12) }, { fL: [34, 26, 14, 240], fR: [12, 76, 14, 260] })],
    // boundary: left foot stepped outside and deep, hips in under B; he is tall and tight but still on his feet
    [16, mat({ ...a16, hR: over(b16), hL: under(b16) }, aFeet16),
         mat({ ...b16, hL: bUnder(a16), hR: bOver(a16) }, bFeet16), { easeA: 'in' }],
  ]),
  success: [
    // A arches back and lifts with the underhook; B's feet come off the mat and he tips over the overhooked arm
    [20, mat({ ...a20, hR: over(b20), hL: under(b20) }, aFeet16),
         mat({ ...b20, hL: bUnder(a20), hR: bOver(a20) }, { fL: [40, 78, 24], fR: [14, 86, 31] }), { ease: 'out' }],   // fR 1 cm higher: in reach after the shared key (2026-12-01)
    // A twists to the right under him; B goes over sideways, flat in the air
    [24, mat({ ...a24, hR: over(b24), hL: under(b24) }, { fL: [10, 56, 14, 60], fR: [50, 30, 20, 0] }),
         air(b24, { fL: [10, 14, -70], fR: [-10, -12, -68], hL: [20, 40, 50], hR: [24, -16, 46] })],
    [28, mat({ ...a28, hR: over(b28), hL: under(b28) }, { fL: [48, 84, 13, -60], fR: [16, 72, 13, -60] }),
         air(b28, { fL: [20, 14, -62], fR: [2, -12, -70], hL: [14, 44, 50], hR: [8, -42, 40] })],
    [31, null, LAND_B, { ease: 'in' }],
    // A finishes the turn on top, over-under still locked, chest on the chest
    [32, D(PA, { base: [36, 58], pel: [0, 0, 44], pitch: 68, spine: 12, head: -16, hL: grip(LAND_B, 1, 'upperarm_r', [0, -8, -6], { name: 'Left arm under the near arm' }), fL: [-40, 26, 13], fR: [-44, -24, 13], fpL: -40, fpR: -40 }), null],
    // A settles across the chest and B's turn ends flat under him: the near fall, held
    [41, ENDRUN(PA), PB, { ease: 'out' }],
    [49, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B squares the hips, sinks and spreads the feet; A arches into a weight that will not come up
    [20, mat({ ...aF20, hR: over(bF20), hL: under(bF20) }, aFeet16),
         mat({ ...bF20, hL: bUnder(aF20), hR: bOver(aF20) }, { fL: [50, 76, 14, 240], fR: [-2, 98, 14, 290] }), { easeB: 'out' }],
    // the throw has stalled: A comes back down onto his feet, B's weight is low and forward on him
    [26, mat({ ...aF26, hR: over(bF26), hL: under(bF26) }, { fL: [10, 56, 14, 100], fR: [44, 12, 14, 70] }),
         mat({ ...bF26, hL: bUnder(aF26), hR: bOver(aF26) }, { fL: [50, 76, 14, 240], fR: [-2, 98, 14, 290] })],
    // they pummel out of the clinch and circle back to the collar tie
    [34, mat({ ...a12, base: [14, 10], hR: over(b13), hL: under(b13) }, { fL: [8, 36, 14, 75], fR: [14, -12, 14, 50] }),
         mat({ ...b13, base: [24, 62], pel: [0, 0, 70] }, { fL: [40, 46, 14, 240], fR: [6, 78, 14, 260], hL: [22, 26, 100], hR: [2, 40, 104] })],
    [42, mat({ ...a8, base: [-16, -2], yaw: 28 }, { fL: [-10, 12, 14, 40], fR: [-36, -22, 14, 20], hR: [6, 2, 104], hL: [-2, 26, 100] }),
         mat({ ...b9, base: [40, 36], yaw: 208 }, { fL: [32, 10, 14, 205], fR: [58, 54, 14, 215], hL: [14, 10, 102], hR: [8, 36, 106] })],
    [50, mat({ ...a4, base: [-38, -8], yaw: 4, pitch: 32, spine: 20, head: -28, hyaw: 0 }, { fL: [-20, 12, 14], fR: [-62, -26, 14], hR: [-4, -16, 106], hL: [-4, 20, 98] }),
         mat({ ...b5, base: [50, 10], yaw: 184, pitch: 34, spine: 20, head: -28, hyaw: 0 }, { fL: [30, -12, 14], fR: [72, 28, 14], hL: [12, -6, 104], hR: [6, 20, 108] })],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [53, TA_TIED, TB, { ease: 'out' }],   // B is in the tie as well: A's hand closes on an elbow that has stopped
    [56, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }],
  ],
  marks: { success: [[20, 'Arch'], [31, 'Impact']], defense: [[20, 'Base'], [26, 'Stalled']] },
}));
