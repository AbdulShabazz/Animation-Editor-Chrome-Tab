// Inside trip, scrap (right): the same setup as InsideTrip, the hook goes in. A lifts it and drives, but B posts the
// free leg wide behind him, sits the hips back and hangs on the over-under with the hooked leg stretched out in the
// hook; he is hopped backward twice on the posted leg without going over. The hook slips off, both feet come back
// under them and the two stall chest to chest (OVER_UNDER, stalemate).
import { single } from '../../tools/dsl.mjs';
import Base, { aBoundary } from './InsideTrip.mjs';
import { clA as a, clB as b, OU_A, OU_B, OU_FEET } from './poses.mjs';

const { AL: AL0, AR: AR0, BL: BL0, BR: BR0 } = OU_FEET;
const hook = (x, y, u) => ({ fR: [x, y, u, -50], wkR: [0.4, 0.9, 0.3] });     // A's hooking leg as it follows B's calf
const POST1 = [32, 48, 14, 150], POST2 = [50, 42, 14, 160];                    // B's free foot, posted wide and behind

export default single({
  id: 'InsideTripScrap', name: 'Inside trip, scrap', side: 'R', from: 'OVER_UNDER', to: 'OVER_UNDER', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    // A lifts the hook and drives; B throws the free leg back and wide and gets the hips away
    [27, a([-55, -5, 67], { ...aBoundary, pitch: 20, spine: 16, fpL: -30, ...hook(-25, -17, 30) }), null, { ease: 'out' }],
    [28, null, b([-3, 11, 71], { pitch: 18, spine: 16, head: -18, fL: [-34, -13, 30], fR: [22, 40, 22, 160] })],
    // the post lands: B hangs on the lock with the hips back, the hooked leg stretched out in the hook
    [31, null, b([11, 13, 65], { pitch: 28, spine: 18, head: -22, fL: [-26, -14, 30], fR: POST1 }), { ease: 'out' }],
    [32, a([-51, -5, 67], { pitch: 20, spine: 16, stw: 16, head: -18, fL: [-62, 16, 21], ...hook(-18, -17, 28) }), null],
    // A hops in behind the drive; B is carried back and hops the post
    [35, a([-44, -5, 68], { pitch: 22, spine: 16, stw: 16, head: -18, fL: [-54, 15, 14], ...hook(-10, -17, 28) }),
         b([17, 13, 67], { pitch: 28, spine: 18, head: -22, fL: [-18, -14, 30], fR: [42, 46, 21, 160] })],
    [38, null, b([23, 12, 66], { pitch: 28, spine: 18, head: -24, fL: [-12, -14, 28], fR: POST2 })],
    [39, a([-38, -6, 68], { pitch: 22, spine: 16, stw: 16, head: -18, fL: [-54, 15, 14], fpL: -30, ...hook(-4, -17, 26) }), null],
    // second hop: the drive runs out, B is still on his feet
    [42, a([-33, -7, 70], { pitch: 22, spine: 16, stw: 16, head: -18, fL: [-42, 14, 21], ...hook(2, -17, 26) }),
         b([28, 10, 68], { pitch: 27, spine: 18, head: -22, fL: [-6, -14, 28], fR: POST2 })],
    [45, a([-30, -8, 71], { pitch: 22, spine: 16, stw: 14, head: -18, fL: AL0, ...hook(9, -17, 24) }), null],
    [46, null, b([30, 9, 70], { pitch: 26, spine: 18, head: -20, fL: [2, -14, 26], fR: [50, 36, 20, 170] })],
    // B kicks the leg back out of the hook and gets both feet under him
    [49, null, b([30, 8, 72], { pitch: 25, spine: 18, head: -20, fL: [18, -13, 24], fR: BR0 })],
    [50, a([-30, -8, 72], { pitch: 22, spine: 16, stw: 12, head: -18, fL: AL0, fR: [-14, -22, 24] }), null],
    [53, null, b([30, 8, 74], { pitch: 24, spine: 18, stw: 12, head: -18, fL: BL0, fR: BR0 })],
    [55, a([-30, -8, 74], { pitch: 24, spine: 18, head: -18, fL: AL0, fR: AR0 }), null],
    // stalled: both square up and lean on each other, breathing
    [59, a([-31, -8, 76], { pitch: 21, spine: 16, head: -16, fL: AL0, fR: AR0 }), null],
    [60, null, b([31, 8, 76], { pitch: 21, spine: 16, stw: 8, hyaw: 8, head: -16, fL: BL0, fR: BR0 })],
    [64, a([-30, -8, 74], { pitch: 25, spine: 19, head: -19, fL: AL0, fR: AR0 }), b([30, 8, 74], { pitch: 25, spine: 19, stw: 8, hyaw: 8, head: -19, fL: BL0, fR: BR0 })],
    [70, OU_A, OU_B, { ease: 'out' }],
  ],
  marks: [[24, 'Scrap', 'branch'], [27, 'Drive', 'event'], [31, 'Post', 'event'], [49, 'Break', 'event'], [59, 'Stalemate', 'event']],
});
