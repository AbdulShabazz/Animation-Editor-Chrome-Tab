// Outside trip, scrap (right): the same setup as OutsideTrip, the foot is planted behind the heel. A drives, but B
// steps the leg back over the block, well behind him, before his weight is past it, sits the hips back and hangs on
// the over-under: the drive lifts nothing. A gives the block up, both bring the feet back under them at once and the
// two stall chest to chest (OVER_UNDER, stalemate).
// Calmed 2026-12-03 (no hop after him, no second block and no second drive; one settle into the clinch, then hold,
// without the breathing; at most three steps each).
import { single } from '../../tools/dsl.mjs';
import Base, { BLOCK, BR1, AL2, aBoundary } from './OutsideTrip.mjs';
import { clA as a, clB as b, OU_A, OU_B, OU_FEET } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const { AL: AL0, AR: AR0, BL: BL0, BR: BR0 } = OU_FEET;
const outside = { wkR: [0.4, -0.7, 0.5] };

export default liftToes(single({
  id: 'OutsideTripScrap', name: 'Outside trip, scrap', side: 'R', from: 'OVER_UNDER', to: 'OVER_UNDER', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    // A drives across the block; B lifts the leg and steps it back over the foot, well behind him
    [27, a([-53, -14, 66], { ...aBoundary, yaw: 8, pitch: 22, spine: 16 }), null, { ease: 'out' }],
    [28, null, b([-5, 19, 72], { pitch: 12, spine: 14, head: -16, fL: [-8, -6, 28], fR: BR1 })],
    // the leg lands behind the block and B sits the hips back on the lock: the drive lifts nothing
    [33, null, b([10, 17, 69], { pitch: 24, spine: 18, head: -20, fL: BL0, fR: BR1 }), { ease: 'out' }],
    [34, a([-50, -12, 67], { yaw: 8, pitch: 22, spine: 16, stw: 16, head: -18, fL: AL2, fR: BLOCK, ...outside }), null],
    // A gives the block up and both bring the feet back under them
    [42, a([-42, -10, 71], { yaw: 4, pitch: 22, spine: 16, stw: 14, head: -18, fL: [-42, 16, 21], fR: [-32, -18, 22, 10] }),
         b([20, 13, 72], { pitch: 24, spine: 18, head: -20, fL: BL0, fR: [32, 36, 21, 170] })],
    [48, a([-31, -8, 74], { pitch: 23, spine: 17, head: -18, fL: AL0, fR: AR0 }), b([30, 8, 74], { pitch: 24, spine: 18, stw: 10, head: -18, fL: BL0, fR: BR0 })],
    // stalled chest to chest: one settle into the clinch, then hold it
    [54, OU_A, OU_B, { ease: 'inout' }],
    [72, OU_A, OU_B, { ease: 'out' }],
  ],
  marks: [[24, 'Scrap', 'branch'], [27, 'Drive', 'event'], [33, 'Post', 'event'], [42, 'Break', 'event'], [54, 'Stalemate', 'event']],
}), { keep: [Base] });
