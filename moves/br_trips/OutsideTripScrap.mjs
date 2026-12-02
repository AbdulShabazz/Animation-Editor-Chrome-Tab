// Outside trip, scrap (right): the same setup as OutsideTrip, the foot is planted behind the heel. A drives, but B
// steps the leg back over the block before his weight is past it; A hops after him and blocks again, B posts the far
// leg wide, sits the hips back and hangs on the over-under. The second drive lifts nothing, A has to bring the leg
// home and the two stall chest to chest (OVER_UNDER, stalemate).
import { single } from '../../tools/dsl.mjs';
import Base, { BLOCK, BR1, aBoundary } from './OutsideTrip.mjs';
import { clA as a, clB as b, OU_A, OU_B, OU_FEET } from './poses.mjs';

const { AL: AL0, AR: AR0, BL: BL0, BR: BR0 } = OU_FEET;
const AL3 = [-34, 16];                           // A's left foot after the hop in
const BLOCK2 = [15, -19, 14, 45];                // the second block, behind the heel that has stepped back
const BL2 = [4, -8], POST = [40, 50, 14, 150];   // B's left foot after the step over, and the far foot posted wide
const outside = { wkR: [0.4, -0.7, 0.5] };

export default single({
  id: 'OutsideTripScrap', name: 'Outside trip, scrap', side: 'R', from: 'OVER_UNDER', to: 'OVER_UNDER', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    // A drives across the block; B lifts the leg and steps it back over the foot
    [27, a([-53, -14, 66], { ...aBoundary, yaw: 8, pitch: 22, spine: 16, fpL: -30 }), null, { ease: 'out' }],
    [28, null, b([-5, 19, 72], { pitch: 12, spine: 14, head: -16, fL: [-8, -6, 28], fR: BR1 })],
    [31, null, b([10, 17, 69], { pitch: 24, spine: 18, head: -20, fL: BL2, fR: BR1 }), { ease: 'out' }],
    // A hops in after him and swings the leg around again
    [32, a([-51, -9, 67], { yaw: 8, pitch: 22, spine: 16, stw: 16, head: -18, fL: [-46, 18, 21], fR: BLOCK, fpR: -20, ...outside }), null],
    [35, a([-42, -6, 68], { yaw: 8, pitch: 20, spine: 16, stw: 16, head: -18, fL: AL3, fR: [-4, -24, 22, 30], ...outside }), null],
    [36, null, b([14, 16, 68], { pitch: 24, spine: 18, head: -20, fL: BL2, fR: [28, 50, 21, 160] })],
    // second block; B's far leg is posted wide, the hips are back and his weight hangs on the lock
    [39, a([-34, -12, 66], { yaw: 10, pitch: 20, spine: 16, stw: 16, head: -18, fL: AL3, fR: BLOCK2, ...outside }),
         b([24, 14, 66], { pitch: 26, spine: 18, head: -22, fL: BL2, fR: POST })],
    // A drives again and nothing moves: both strain
    [43, a([-32, -12, 66], { yaw: 10, pitch: 23, spine: 18, stw: 16, head: -20, fL: AL3, fpL: -25, fR: BLOCK2, ...outside }), null],
    [44, null, b([27, 13, 64], { pitch: 26, spine: 20, head: -24, fL: BL2, fR: POST })],
    // B walks the leg out again; A gives the block up and brings the leg home
    [47, null, b([27, 11, 69], { pitch: 26, spine: 18, head: -22, fL: [16, -11, 22], fR: POST })],
    [48, a([-31, -9, 70], { yaw: 6, pitch: 22, spine: 16, stw: 14, head: -18, fL: AL3, fR: [-14, -28, 22, 10] }), null],
    [51, null, b([29, 9, 72], { pitch: 25, spine: 18, head: -20, fL: BL0, fR: POST })],
    [52, a([-30, -8, 73], { pitch: 23, spine: 17, stw: 12, head: -18, fL: AL3, fR: AR0 }), null],
    [54, null, b([30, 8, 73], { pitch: 25, spine: 18, stw: 12, head: -18, fL: BL0, fR: [46, 38, 20, 170] })],
    [56, a([-30, -8, 75], { pitch: 22, spine: 17, head: -17, fL: [-31, 14, 19], fR: AR0 }), null],
    [57, null, b([30, 8, 74], { pitch: 24, spine: 18, stw: 10, head: -18, fL: BL0, fR: BR0 })],
    // stalled: both square up and lean on each other, breathing
    [60, a([-31, -8, 76], { pitch: 21, spine: 16, head: -16, fL: AL0, fR: AR0 }), null],
    [61, null, b([31, 8, 76], { pitch: 21, spine: 16, stw: 8, hyaw: 8, head: -16, fL: BL0, fR: BR0 })],
    [65, a([-30, -8, 74], { pitch: 25, spine: 19, head: -19, fL: AL0, fR: AR0 }), null],
    [66, null, b([30, 8, 74], { pitch: 25, spine: 19, stw: 8, hyaw: 8, head: -19, fL: BL0, fR: BR0 })],
    [72, OU_A, OU_B, { ease: 'out' }],
  ],
  marks: [[24, 'Scrap', 'branch'], [27, 'Drive', 'event'], [39, 'Post', 'event'], [47, 'Break', 'event'], [60, 'Stalemate', 'event']],
});
