// From standing takedown criteria to the gut hold in the par terre top position, one second. A, on the feet behind
// B's hips with the hands on the waist, drops to the mat on B's right side, drives him flat with the chest and closes
// the lock under the belly. B crawls forward, fights to stay on the knees and posts wide when he is flattened.
import { single, D, O } from '../../tools/dsl.mjs';
import { TD_A, TD_B, GUT_A, GUT_B, LOCK_L, LOCK_R, SIDE, ride, place, LEGS_BACK } from './poses.mjs';

// B crawls forward away from the hands
const B_CRAWL = D(TD_B, { base: [27, 0], pel: [0, 0, 45], pitch: 86, spine: -2, head: -26, hyaw: -16, hL: [62, 22, 8], hR: [58, -24, 8], fL: [-40, 16, 11], fR: [-38, -16, 11] });
// the knees go out from under him: belly low, elbows bent, still holding the chest off the mat
const B_SAG = D(GUT_B, { base: [25, 0], pel: [0, 0, 29], pitch: 86, spine: -12, head: -30, hyaw: -20,
  hL: [58, 28, 8], hR: [56, -30, 8], eL: [-0.5, 0.8, 0.3], eR: [-0.5, -0.8, 0.3], fL: [-58, 26, 12], fR: [-56, -18, 12], kL: [0.4, 0.6, -0.8], kR: [0.4, -0.6, -0.8] });
// flat: hands thrown wide to brace
const B_FLAT = D(GUT_B, { base: [23, 0], pel: [0, 0, 15.5], twist: -4, spine: -6, head: -16, hyaw: -24, hL: [70, 26, 8], hR: [58, -42, 8], fL: [-68, 38, 12], fR: [-70, -20, 12] });
const B_BRACE = D(GUT_B, { twist: 3, spine: -10, head: -24, hL: [64, 34, 8], hR: [62, -38, 8], fL: [-68, 38, 12] });
// A steps to the right and drops the right knee beside B's hip, arms going around the waist
const A_DROP = place({ yaw: 20, pitch: 58, spine: 22, head: -26, hyaw: 10,
  hL: O('spine_01', [0, 15, 2], { name: 'Left arm over the far hip' }), hR: O('spine_01', [-2, -15, -3], { name: 'Right arm around the near hip' }), eLW: [-0.3, 1, 0.2], eRW: [0, -1, -0.3],
  fLW: [-34, 6, 14], kLW: [1, 0.2, 0.2], fyLW: 16, fRW: [-42, -48, 12], kRW: [1, -0.2, -0.9], fpR: -70, fyRW: 10 }, [36, -5, 72]);
// chest on the back, driving forward and down; the left hand is already under the belly
const A_DRIVE = ride(B_SAG, SIDE, { nudge: [-2, -2, 8], spine: 20, head: -16, hyaw: 26, hL: LOCK_L, eLB: [1, -0.2, 0.6],
  hR: O('spine_01', [-2, -14, -7], { name: 'Right arm around the near hip' }), eRB: [-1, 0, 0.6], fLP: [-58, -14, 12], fRP: [-40, -46, 12], kLW: [0.6, 0.2, -0.8], kRW: [0.7, -0.3, -0.8], fpL: -60, fpR: -70, fyLW: 30, fyRW: 16 });
// the right hand finds the left under the belly: lock
const A_LOCK = ride(B_FLAT, SIDE, { nudge: [0, 0, 3], spine: 20, head: -14, hyaw: 30, hL: LOCK_L, hR: LOCK_R, eLB: [1, -0.2, 0.6], eRB: [-1, 0, 0.8], fpL: -70, fpR: -70, ...LEGS_BACK });
const A_TIGHT = ride(B_BRACE, SIDE, { spine: 22, head: -18, hyaw: 30, hL: LOCK_L, hR: LOCK_R, eLB: [1, -0.2, 0.6], eRB: [-1, 0, 0.8], fpL: -70, fpR: -70, ...LEGS_BACK });

export default single({
  id: 'ToGutHold', name: 'Standing takedown criteria to the gut hold', from: 'TD_STAND', to: 'GUT',
  keys: [
    [0, TD_A, TD_B],
    [5, A_DROP, null, { ease: 'in' }],
    [7, null, B_CRAWL],
    [12, A_DRIVE, null],
    [14, null, B_SAG, { ease: 'in' }],
    [19, A_LOCK, null, { ease: 'out' }],
    [20, null, B_FLAT, { ease: 'out' }],
    [25, A_TIGHT, B_BRACE],
    [30, GUT_A, GUT_B, { ease: 'out' }],
  ],
  marks: [[19, 'Lock', 'event']],
});
