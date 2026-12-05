// Mid gut wrench (right): from the gut hold with the lock at the waist A squeezes, steps the hips in under B's right
// hip and lifts while B widens the base and posts. Follow-through: A loads B onto the hip, bridges and rolls across the
// shoulders; B's back turns through the mat and both finish in the gut hold. Defense: B lifts the near elbow into the
// lock and turns the hips down; A cannot load and resets the hold.
// Calmed 2026-12-03 (both reach the gut hold in one settle and hold it: no separate cover key after the landing, no
// two-key reset after the lock is broken).
import { move, D, O } from '../../tools/dsl.mjs';
import { GUT_A, GUT_B, LOCK_R, gutTurn, LEGS_BACK, LEGS_DRIVE } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const T = gutTurn();
// setup: B answers the squeeze by flattening the chest, kicking the legs wide and posting the near hand
const B_BRACE = D(GUT_B, { pel: [0, 0, 14.5], spine: -5, head: -14, hyaw: -30, hR: [52, -50, 8], hL: [72, 26, 8], fL: [-64, 48, 12], fR: [-70, -20, 12] });
// defense: as A lifts, the right elbow drives up and back into the lock ...
const B_ELBOW = D(T.set[1], { pel: [0, 0, 21], twist: 15, spine: -2, head: -10, hyaw: -40, hR: [38, -27, 22], eR: [-0.9, -0.5, 0.7], hL: [74, 22, 8], fL: [-62, 46, 14], fR: [-70, -18, 12] });
// ... then the hips turn down flat, the far leg kicks out wide and the elbow pries the lock open
const B_DOWN = D(GUT_B, { base: [23, 3], pel: [0, 0, 14.5], twist: -10, spine: -14, head: -30, hyaw: -34,
  hR: [30, -26, 16], eR: [-0.7, -0.8, 0.7], hL: [70, 30, 8], fL: [-60, 54, 12], fR: [-72, -16, 12] });

export default liftToes(move({
  id: 'MidGut', name: 'Mid gut wrench', side: 'R', from: 'GUT', to: 'GUT', failTo: 'GUT', actor: 'A',
  setup: [
    [0, GUT_A, GUT_B],
    // A squeezes the lock and sinks the chest; B widens the base and posts
    [5, T.A(GUT_B, .08, { lead: 5, head: -12, ...LEGS_BACK }), null, { ease: 'out' }],
    [8, null, B_BRACE],
    // boundary: A's hips are stepped in under B's right hip and the lift has started
    [12, ...T.set, { easeA: 'in' }],
  ],
  success: [
    [16, ...T.load, { ease: 'out' }],
    [20, ...T.hip],
    [25, ...T.bridge],
    [31, ...T.over],
    [37, ...T.land],
    // A settles beside the hip, and both hold the gut hold
    [43, GUT_A, GUT_B, { ease: 'inout' }],
    [50, GUT_A, GUT_B, { ease: 'out' }],
  ],
  defense: [
    // A pulls to load; B drives the near elbow up into the lock, the hips only come half way
    [15, null, B_ELBOW, { ease: 'out' }],
    [16, T.A(B_ELBOW, .42, { lead: 13, head: -4, ...LEGS_DRIVE }), null, { ease: 'out' }],
    // hips turned down, far leg wide: the lift dies, A is bumped back off the hip and the near hand is pried out
    [21, null, B_DOWN, { ease: 'out' }],
    [24, T.A(B_DOWN, -.2, { lead: -6, spine: 12, head: 4, hyaw: 6, nudge: [-5, -6, 4], hR: O('spine_01', [-8, -15, 0], { name: 'Right hand pried off the lock' }), eRB: [-1, 0.3, 0.3], ...LEGS_BACK }), null],
    // A works the hand back under the belly and resets the hold; both hold the gut hold
    [31, GUT_A, GUT_B, { ease: 'inout' }],
    [38, GUT_A, GUT_B, { ease: 'out' }],
  ],
  marks: { success: [[16, 'Load'], [25, 'Exposure'], [37, 'Mat']], defense: [[15, 'Elbow in'], [21, 'Hips down'], [24, 'Lock broken']] },
}));
