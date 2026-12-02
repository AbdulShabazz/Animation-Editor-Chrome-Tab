// Low gut wrench (right): from the gut hold A slides the lock down to the hips, sits the chest low on B's seat and
// steps the hips in. Follow-through: A loads B's hips onto his own hip, bridges and rolls across the shoulders; B's
// back turns through the mat and both finish in the gut hold. Defense: B flattens, spreads the legs wide and posts
// the far arm; A strains but cannot load and resets the hold.
import { move, D } from '../../tools/dsl.mjs';
import { GUT_A, GUT_B, LOW_L, LOW_R, gutTurn, LEGS_BACK, LEGS_DRIVE } from './poses.mjs';

const T = gutTurn({ L: LOW_L, R: LOW_R, up: -9 });
// setup: B feels the lock drop and crawls the hands forward, hips pressed down
const B_CRAWL = D(GUT_B, { pel: [0, 0, 14.5], spine: -14, head: -30, hyaw: 10, hL: [74, 26, 8], hR: [70, -30, 8], eL: [-0.4, 0.8, 0.3], eR: [-0.4, -0.8, 0.3], fL: [-70, 38, 12], fR: [-70, -20, 12] });
// defense: belly and chest flat, legs split wide, the far (left) arm posted straight out
const B_FLAT = D(GUT_B, { base: [22, 2], pel: [0, 0, 16], twist: 6, spine: -3, head: -8, hyaw: -36,
  hL: [50, 52, 8], eL: [-0.3, 0.6, 0.7], hR: [60, -38, 8], fL: [-56, 58, 12], fR: [-72, -18, 12], kL: [0.2, 1, -0.5] });
const B_FLATTER = D(B_FLAT, { base: [22, 3], pel: [0, 0, 14], twist: -5, spine: -1, head: -4, hL: [46, 55, 8], fL: [-52, 62, 12] });
const B_SETTLE = D(GUT_B, { base: [22, 1], twist: -2, hL: [60, 42, 8], fL: [-64, 46, 12] });

export default move({
  id: 'LowGutWrench', name: 'Low gut wrench', side: 'R', from: 'GUT', to: 'GUT', failTo: 'GUT', actor: 'A',
  share: { frame: 14, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, GUT_A, GUT_B],
    // the lock slides from the waist down to the hips, A's chest drops onto B's seat
    [6, T.hold[0], null, { ease: 'out' }],
    [9, null, B_CRAWL],
    // boundary: hips stepped in under B's right hip, the lift has started
    [13, ...T.set, { easeA: 'in' }],
  ],
  success: [
    [17, ...T.load, { ease: 'out' }],
    [21, ...T.hip],
    [26, ...T.bridge],
    [32, ...T.over],
    [38, ...T.land],
    [44, ...T.cover],
    // the lock comes back up to the waist as A settles beside the hip
    [51, GUT_A, GUT_B, { ease: 'out' }],
  ],
  defense: [
    // B drops flat, splits the legs and throws the far arm out before the hips leave the mat
    [16, null, B_FLAT, { ease: 'out' }],
    // A arches and pulls: nothing comes up
    [18, T.A(B_FLAT, .4, { lead: 22, spine: 6, head: 6, hyaw: 10, ...LEGS_DRIVE }), null, { ease: 'out' }],
    [23, null, B_FLATTER],
    [25, T.A(B_FLATTER, .3, { lead: 12, spine: 14, head: -4, ...LEGS_DRIVE }), null],
    // A lets the hips back out to the side and takes the waist lock again
    [31, T.A(B_SETTLE, .05, { head: -14, ...LEGS_BACK }), B_SETTLE],
    [38, GUT_A, GUT_B, { ease: 'out' }],
  ],
  marks: { setup: [[6, 'Lock at the hips']], success: [[17, 'Load'], [26, 'Exposure'], [38, 'Mat']], defense: [[16, 'Flat, far arm posted'], [25, 'No load']] },
});
