// Hip Over Fall (right), 2.6 s: the fall from the hip over hold. B walks the heels in and throws a last bridge, the free
// hand shoving A's head; A rides up on the toes, cranks the whizzer and drives his chest back across, and the arch
// collapses. Both shoulders are flat ('Fall') and stay flat for a second while B's heels scrape and his hips buck under
// A's weight ('Whistle'). A lets go of the whizzer and the hip ('Release'), pushes up off the mat and kneels at B's side;
// B lies flat, spent (HIPOVER_FALL_END).
import { single } from '../../tools/dsl.mjs';
import { W, O, HH_A, HH_B, HIPOVER_FALL_END } from './poses.mjs';

const [FE_A, FE_B] = HIPOVER_FALL_END;
const PUSH = O('head', [1, -7, 2], { name: 'Left hand shoving the head' });
const REST = O('head', [1, -9, 1], { name: 'Left hand on the head' });
const CRANK = O('upperarm_r', [5, 9, -3], { name: 'Left arm cranks the whizzer' });
const HEELS = { wfL: [-56, -30, 14], wfR: [-57, 5, 14] };                    // B's heels walked in under the knees

export default single({
  id: 'HipOverFall', name: 'Hip Over Fall', side: 'R', from: 'HIPOVER_HOLD', to: 'HIPOVER_FALL_END',
  // near-fall criteria from the start to the release; both shoulders held down from 'Fall' to the release ('Whistle' 1 s after 'Fall')
  count: { criteria: [[0, 48]], down: 'auto' },
  keys: [
    [0, HH_A, HH_B],
    // the heels walk in, the hand shoves the head
    [2, null, W(HH_B, { at: [-22, -14, 19], twist: 168, spine: -6, head: 0, hyaw: -10, hL: PUSH, ...HEELS }), { ease: 'out' }],
    [3, W(HH_A, { at: [14, 30, 26], pitch: 62, head: -22, hyaw: 32 }), null],
    // the last bridge; A rides up on the toes
    [6, null, W(HH_B, { at: [-22, -14, 31], twist: 166, spine: -22, head: -26, hyaw: -2, hL: PUSH, whR: [30, 6, 34], ...HEELS }), { ease: 'out' }],
    [7, W(HH_A, { at: [14, 31, 28], pitch: 61, head: -24, hyaw: 30 }), null],
    [10, null, W(HH_B, { at: [-22, -14, 29], twist: 168, spine: -20, head: -24, hyaw: -4, hL: PUSH, whR: [30, 8, 31], ...HEELS })],
    // A cranks the whizzer and drives his chest back across: the arch collapses
    [11, W(HH_A, { at: [14, 30, 28], pitch: 63, head: -28, hyaw: 22, hL: CRANK }), null, { ease: 'in' }],
    [13, null, W(HH_B, { at: [-22, -14, 21], twist: 168, spine: -8, head: -2, hyaw: -8, hL: PUSH, whR: [28, 4, 40], ...HEELS }), { ease: 'in' }],
    [15, W(HH_A, { at: [14, 30, 23], pitch: 68, head: -32, hyaw: 18, hL: CRANK }),
         W(HH_B, { at: [-22, -14, 14], twist: 180, spine: -2, head: 4, hyaw: -14, hL: REST, whR: [24, -2, 46], ...HEELS }), { ease: 'in' }],
    // the count: the heels scrape and the hips buck under A's weight, the shoulders stay flat; A looks for the referee
    [21, null, W(HH_B, { at: [-22, -14, 17], twist: 179, spine: -6, head: 2, hyaw: -10, hL: REST, whR: [24, -2, 45], wfL: [-58, -31, 14], wfR: [-60, 6, 14] })],
    [22, W(HH_A, { at: [14, 30, 23], pitch: 69, head: -30, hyaw: 30, hL: CRANK }), null],
    [28, null, W(HH_B, { at: [-22, -14, 14], twist: 180, spine: -2, head: 4, hyaw: -18, hL: REST, whR: [25, -3, 47], wfL: [-62, -33, 14], wfR: [-64, 8, 14] })],
    [33, W(HH_A, { at: [14, 30, 23], pitch: 68, head: -28, hyaw: 40, hL: CRANK }), null],
    [37, null, W(HH_B, { at: [-22, -14, 14], twist: 181, spine: -1, head: 6, hyaw: -20, hL: REST, whR: [25, -3, 47], wfL: [-66, -35, 14], wfR: [-68, 9, 14] })],
    // the call; then A lets go of the whizzer and the hip and pushes up to his knees
    [45, W(HH_A, { at: [14, 30, 23], pitch: 68, head: -24, hyaw: 44, hL: CRANK }),
         W(HH_B, { at: [-22, -14, 14], twist: 180, spine: -1, head: 5, hyaw: -20, hL: REST, whR: [25, -3, 47], wfL: [-68, -36, 14], wfR: [-70, 10, 14] })],
    [47, null, W(HH_B, { at: [-22, -14, 14], twist: 180, spine: -1, head: 5, hyaw: -20, hL: REST, whR: [44, 8, 26], weR: [0.4, 1, 0.2], wfL: [-68, -36, 14], wfR: [-70, 10, 14] }), { ease: 'out' }],
    [48, W(HH_A, { at: [14, 31, 24], pitch: 67, head: -24, hyaw: 30, whL: [30, 18, 14], weL: [0.6, 0.4, -0.4], whR: [-16, 8, 16], weR: [-0.6, 0.4, -0.4], wnL: [36, 66, 10], wnR: [-8, 66, 10] }), null, { ease: 'out' }],
    [50, null, W(HH_B, { at: [-22, -14, 14], twist: 180, spine: -2, head: 4, hyaw: -22, whL: [20, -52, 16], weL: [-0.4, -0.6, 0.4], whR: [46, 14, 12], weR: [-0.2, 0.8, 0.4], wfL: [-70, -37, 14], wfR: [-72, 11, 14] })],
    [53, W(HH_A, { at: [14, 42, 34], pitch: 48, spine: 12, head: -22, hyaw: 24, whL: [28, 28, 11], weL: [0.6, 0.4, -0.4], whR: [-4, 32, 14], weR: [-0.6, 0.4, -0.4], legL: [[36, 66, 12], [44, 101, 12]], legR: [[-8, 66, 12], [-15, 100, 12]] }), null],
    [56, W(FE_A, { at: [14, 50, 39], pitch: 36, head: -22, hyaw: 20, whL: [27, 40, 22], whR: [0, 40, 22] }), null],
    [58, null, W(FE_B, { hyaw: -20 })],
    [59, W(FE_A, { at: [14, 58, 42], pitch: 24, head: -22, whL: [27, 50, 38], whR: [1, 50, 38] }), null],
    [68, null, W(FE_B, { head: 2, hyaw: -26 })],
    [70, W(FE_A, { head: -16, hyaw: 22 }), null],
    [78, FE_A, FE_B, { ease: 'out' }],
  ],
  marks: [[6, 'Bridge', 'event'], [15, 'Fall', 'event'], [45, 'Whistle', 'event'], [48, 'Release', 'event']],
});
