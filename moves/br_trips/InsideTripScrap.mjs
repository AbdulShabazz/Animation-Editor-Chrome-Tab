// Inside trip, scrap (right): the same setup as InsideTrip, the hook goes in. A lifts it and drives, but B posts the
// free leg wide behind him, sits the hips back and hangs on the over-under with the hooked leg stretched out in the
// hook; the drive runs out against the post. The hook slips off, both bring the feet back under them at once and the
// two stall chest to chest (OVER_UNDER, stalemate).
// Calmed 2026-12-03 (no hops on the post and no hop of A's left foot after the drive; one settle into the clinch, then
// hold, without the breathing; at most three steps each).
import { single } from '../../tools/dsl.mjs';
import Base, { aBoundary, AL1 } from './InsideTrip.mjs';
import { clA as a, clB as b, OU_A, OU_B, OU_FEET } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const { AL: AL0, AR: AR0, BL: BL0, BR: BR0 } = OU_FEET;
const hook = (x, y, u) => ({ fR: [x, y, u, -50], wkR: [0.4, 0.9, 0.3] });     // A's hooking leg as it follows B's calf
const POST1 = [32, 48, 14, 150];                                                // B's free foot, posted wide and behind

export default liftToes(single({
  id: 'InsideTripScrap', name: 'Inside trip, scrap', side: 'R', from: 'OVER_UNDER', to: 'OVER_UNDER', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    // A lifts the hook and drives; B throws the free leg back and wide and gets the hips away
    [27, a([-55, -5, 67], { ...aBoundary, pitch: 20, spine: 16, fpL: -30, ...hook(-25, -17, 30) }), null, { ease: 'out' }],
    [28, null, b([-3, 11, 71], { pitch: 18, spine: 16, head: -18, fL: [-34, -13, 30], fR: [22, 40, 22, 160] })],
    // the post lands: B hangs on the lock with the hips back, the hooked leg stretched out in the hook
    [31, null, b([11, 13, 65], { pitch: 28, spine: 18, head: -22, fL: [-26, -14, 30], fR: POST1 }), { ease: 'out' }],
    // A drives into him, but the post holds: the drive runs out
    [34, a([-50, -5, 67], { pitch: 22, spine: 16, stw: 16, head: -18, fL: AL1, fpL: -30, ...hook(-16, -17, 28) }), null],
    [37, null, b([15, 13, 66], { pitch: 28, spine: 18, head: -24, fL: [-22, -14, 29], fR: POST1 })],
    // the hook slips off: both bring the feet back under them
    [42, a([-42, -7, 71], { pitch: 22, spine: 16, stw: 14, head: -18, fL: [-52, 14, 22], fR: [-30, -22, 24] }), null],
    [43, null, b([22, 11, 70], { pitch: 26, spine: 18, head: -20, fL: [4, -13, 24], fR: [42, 38, 20, 165] })],
    [48, a([-31, -8, 74], { pitch: 23, spine: 17, head: -18, fL: AL0, fR: AR0 }), b([30, 8, 74], { pitch: 24, spine: 18, stw: 10, head: -18, fL: BL0, fR: BR0 })],
    // stalled chest to chest: one settle into the clinch, then hold it
    [54, OU_A, OU_B, { ease: 'inout' }],
    [70, OU_A, OU_B, { ease: 'out' }],
  ],
  marks: [[24, 'Scrap', 'branch'], [27, 'Drive', 'event'], [31, 'Post', 'event'], [42, 'Break', 'event'], [54, 'Stalemate', 'event']],
}), { keep: [Base] });
