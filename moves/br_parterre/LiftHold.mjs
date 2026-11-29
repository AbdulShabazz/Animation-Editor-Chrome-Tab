// Lift hold (right), the hold of the lift series: from the par terre position A spins to B's left side to face his
// feet, closes the reverse body lock under the belly, posts the feet and lifts B's hips off the mat (the entry of
// moves/parterre/ReverseLift.mjs, slower). He holds the lift in a half squat while B fights it: B pulls at the lock with
// the right hand, walks the hands to find the mat, kicks for the floor and drops the hips heavy; A hitches him back up.
import { single, D } from '../../tools/dsl.mjs';
import { PT_A, PT_B } from '../parterre/poses.mjs';
import ReverseLift from '../parterre/ReverseLift.mjs';
import { liftA, liftB, LH_A, LH_B } from './poses.mjs';

const [, [, A_LIFT], [, A_PIVOT], [, , B_BASE], [, A_REACH], [, A_LOCK, B_HEAVY]] = ReverseLift.setup;
const [[, A_SQUAT, B_HIPS]] = ReverseLift.success;
// at this slower pace the chest is carried a little higher over B's back during the spin
const up = (p, d) => D(p, { pel: [p.pel[0], p.pel[1], p.pel[2] + d] });

// B pulls at the lock and twists the hips to slide out of it, looking back at A
const a38 = liftA({ pitch: 52, head: -14 }, [26, 9, 75]);
const b38 = liftB({ pel: [0, 0, 48], pitch: 114, twist: 8, spine: 10, head: -18, hyaw: 40 });
// A hitches him higher; the toes come off, B drops the right hand back to the mat and walks the hands forward
const a46 = liftA({ pitch: 42, spine: 18, head: -12 }, [27, 10, 86]);
const b46 = liftB({ base: [23, 4], pel: [0, 0, 62], pitch: 124, spine: 12, head: -28, hyaw: 10, hL: [64, 26, 8], hR: [60, -22, 8], eR: [-0.5, -0.8, 0.3],
  fL: [-56, 30, 22], fR: [-54, -26, 31], fpL: -60, fpR: -50 });
// B kicks for the floor and drops the hips heavy; A is bent under the load
const a54 = liftA({ pitch: 60, spine: 22, head: -20 }, [26, 8, 67]);
const b54 = liftB({ pel: [0, 0, 41], pitch: 108, twist: -5, spine: 6, head: -24, hyaw: 24, hL: [60, 28, 8], fL: [-62, 34, 12], fR: [-62, -30, 12] });
// A sits the hips under and lifts again
const a62 = liftA({ pitch: 48, head: -14 }, [26, 9, 79]);
const b62 = liftB({ pel: [0, 0, 53], pitch: 118, spine: 10, head: -20, hyaw: 30, fR: [-58, -28, 16], fpR: -60 });

export default single({
  id: 'LiftHold', name: 'Lift hold', side: 'R', from: 'PARTERRE', to: 'LIFT_HOLD',
  keys: [
    [0, PT_A, PT_B],
    [5, up(A_LIFT, 3), null],
    [10, up(A_PIVOT, 6), null, { ease: 'out' }],
    [14, null, B_BASE],
    [17, A_REACH, null],
    [24, A_LOCK, B_HEAVY, { easeA: 'in' }],
    [31, A_SQUAT, B_HIPS, { ease: 'out' }],
    [38, a38, b38],
    [46, a46, b46, { ease: 'out' }],
    [54, a54, b54],
    [62, a62, b62],
    [70, LH_A, LH_B, { ease: 'out' }],
  ],
  marks: [[24, 'Grip', 'event'], [31, 'Lift', 'event'], [54, 'Heavy', 'event']],
});
