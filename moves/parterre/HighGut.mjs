// High gut wrench (right): from the gut hold A walks the lock up under B's arms to the chest, chest high on B's
// shoulder blades, and steps the hips in. Follow-through: A loads B onto the hip, bridges and rolls across the
// shoulders; B's back turns through the mat and both finish in the gut hold. Defense: B pinches the elbows to the
// ribs and drives forward off the toes; the lock slides down the body and A has to pull him back and reset.
// Calmed 2026-12-03 (both reach the gut hold in one settle and hold it: no separate cover key after the landing, no
// separate drag-back key before the reset; A's knees stay planted through the pull and step back once).
import { move, D } from '../../tools/dsl.mjs';
import { GUT_A, GUT_B, HIGH_L, HIGH_R, LOW_L, LOW_R, LOCK_L, LOCK_R, gutTurn, LEGS_BACK, LEGS_DRIVE } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const T = gutTurn({ L: HIGH_L, R: HIGH_R, up: 15 });
// setup: B props the chest on the forearms and looks back as the lock climbs
const B_PROP = D(GUT_B, { pel: [0, 0, 15], spine: -16, head: -30, hyaw: -30, hL: [62, 26, 8], hR: [60, -28, 8], eL: [-0.5, 0.8, -0.2], eR: [-0.5, -0.8, -0.2], fL: [-70, 38, 12], fR: [-70, -20, 12] });
// defense: elbows clamped to the ribs on A's arms, toes dug in ...
const B_PINCH = D(GUT_B, { base: [25, 1], pel: [0, 0, 17], twist: 8, spine: -6, head: -24, hyaw: 0,
  hL: [45, 19, 8], hR: [45, -19, 8], eL: [-1, 0.2, 0.1], eR: [-1, -0.2, 0.1], fL: [-72, 30, 12], fR: [-73, -20, 12], fpL: -60, fpR: -60 });
// ... and the drive forward: B crawls out of the lock on the elbows
const B_DRIVE = D(B_PINCH, { base: [40, 2], pel: [0, 0, 15], twist: 0, spine: -12, head: -32,
  hL: [48, 18, 8], hR: [50, -18, 8], eL: [-1, 0.2, 0.1], eR: [-1, -0.2, 0.1], fL: [-73, 26, 12], fR: [-70, -18, 12], fpL: -75, fpR: -75 });

export default liftToes(move({
  id: 'HighGut', name: 'High gut wrench', side: 'R', from: 'GUT', to: 'GUT', failTo: 'GUT', actor: 'A',
  setup: [
    [0, GUT_A, GUT_B],
    // the lock walks up from the waist to the chest, under the arms
    [6, T.hold[0], null, { ease: 'out' }],
    [9, null, B_PROP],
    // boundary: hips stepped in under B's right hip, the lift has started
    [13, ...T.set, { easeA: 'in' }],
  ],
  success: [
    [17, ...T.load, { ease: 'out' }],
    [21, ...T.hip],
    [26, ...T.bridge],
    [32, ...T.over],
    [38, ...T.land],
    // the lock drops back to the waist as A settles beside the hip, and both hold the gut hold
    [44, GUT_A, GUT_B, { ease: 'inout' }],
    [51, GUT_A, GUT_B, { ease: 'out' }],
  ],
  defense: [
    // B pinches the elbows down on the lock and digs the toes in
    [16, null, B_PINCH, { ease: 'out' }],
    [18, T.A(B_PINCH, .35, { lead: 16, head: -6, ...LEGS_DRIVE, fLW: [-55, -52.8, 12], fRW: [-41, -78.8, 12] }), null, { ease: 'out' }],
    // he drives forward out of it: the lock slides down the ribs to the hips, A is stretched out behind
    [22, null, B_DRIVE, { ease: 'out' }],
    [24, T.A(B_DRIVE, .1, { lead: 4, spine: 10, head: 2, hyaw: 10, nudge: [-25, -2, -3], hL: LOW_L, hR: LOW_R, ...LEGS_BACK, fLW: [-64.8, -67.2, 12], fRW: [-36.9, -96.6, 12] }), null],
    // A walks the knees up, drags the hips back in and takes the waist again, and both hold the gut hold
    [31, GUT_A, GUT_B, { ease: 'inout' }],
    [38, GUT_A, GUT_B, { ease: 'out' }],
  ],
  marks: { setup: [[6, 'Lock at the chest']], success: [[17, 'Load'], [26, 'Exposure'], [38, 'Mat']], defense: [[16, 'Elbows pinched'], [22, 'Drive forward']] },
}), { except: ['A.L'] });
