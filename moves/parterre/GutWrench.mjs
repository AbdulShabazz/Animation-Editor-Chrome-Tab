// Gut wrench (right): from the par terre position A slides off B's hips to the right side, joins the hands under
// the belly and steps the hips in (setup). Follow-through: A loads B onto the hip, bridges and rolls across the
// shoulders; B's back turns through the mat and both finish in the gut hold. Defense: B hand-fights the lock, peels
// the near wrist out from under the belly and A falls back to covering the hips.
// Calmed 2026-12-03 (both reach the end position in one settle and hold it: no separate cover key after the landing,
// no extra settle of B before par terre).
import { move, D, O } from '../../tools/dsl.mjs';
import { PT_A, PT_B, GUT_A, GUT_B, LOCK_L, SIDE, TOPREL, relMix, ride, gutTurn, LEGS_BACK, LEGS_DRIVE } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const T = gutTurn();
const HIP_L = PT_A.hL, HIP_R = PT_A.hR;
// setup: B feels A leave the hips, presses the belly down and clamps the near elbow to block the arm
const B_CLAMP = D(PT_B, { spine: -6, head: -16, hyaw: -24, hL: [70, 24, 8], hR: [56, -24, 8], eR: [-0.8, -0.5, 0.2], fL: [-70, 34, 12], fR: [-70, -22, 12] });
// A half way round: left arm already deep around the waist, left knee stepping over B's legs
const A_SLIDE = ride(PT_B, relMix(TOPREL, SIDE, .55), { spine: 20, head: -20, hyaw: 28, hL: LOCK_L, eLB: [1, -0.2, 0.6], hR: HIP_R, eR: [0.2, -1, -0.3],
  fLW: [-50, 0, 18], kLW: [0.7, 0.3, 0.4], fpL: -30, fRP: [-44, -46, 12], kRW: [0.7, -0.4, -0.8], fpR: -70, fyLW: 20, fyRW: 10 });
const A_LOCKED = T.A(B_CLAMP, 0, { ...LEGS_BACK });
// defense: the right hand goes back to A's wrist ...
const B_FIGHT = D(T.set[1], { pel: [0, 0, 16.5], twist: 5, spine: -4, stw: -10, head: -8, hyaw: -40,
  hR: O('hand_r', [4, -8, 3], { name: 'Right hand on the wrist' }), eR: [-0.6, -0.8, 0.3], hL: [72, 22, 8], fL: [-66, 44, 12], fR: [-70, -20, 12] });
// ... and peels it out to the side while the hips drop flat
const B_PEEL = D(B_FIGHT, { base: [22, 2], pel: [0, 0, 14.5], twist: -6, spine: -10, stw: -6, head: -20, hyaw: -30, eR: [-0.4, -1, 0.3], fL: [-64, 46, 12] });
const B_FREE = D(PT_B, { base: [22, 1], twist: -2, spine: -10, head: -26, hyaw: -10, hL: [76, 20, 8], hR: [70, -26, 8], fL: [-68, 34, 12], fR: [-70, -24, 12] });

export default liftToes(move({
  id: 'GutWrench', name: 'Gut wrench', side: 'R', from: 'PARTERRE', to: 'GUT', failTo: 'PARTERRE', actor: 'A',
  share: { frame: 18, mode: 'avg' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, PT_A, PT_B],
    // A slides the hips off to the right, the left arm reaches around the waist
    [6, A_SLIDE, null, { ease: 'out' }],
    [8, null, B_CLAMP],
    // the right hand digs under the belly and the lock is closed
    [11, A_LOCKED, null],
    // boundary: lock secured, hips stepped in, the lift has started
    [16, ...T.set, { easeA: 'in' }],
  ],
  success: [
    [20, ...T.load, { ease: 'out' }],
    [24, ...T.hip],
    [29, ...T.bridge],
    [35, ...T.over],
    [41, ...T.land],
    // A slides back beside the hip into the gut hold and holds it
    [47, GUT_A, GUT_B, { ease: 'inout' }],
    [54, GUT_A, GUT_B, { ease: 'out' }],
  ],
  defense: [
    // B reaches back under and catches the near wrist as A pulls
    [19, null, B_FIGHT, { ease: 'out' }],
    [20, T.A(B_FIGHT, .36, { lead: 12, head: -6, ...LEGS_DRIVE }), null],
    // the wrist is peeled out past the hip: the lock is gone and A is left with one arm around the waist
    [24, ride(B_PEEL, relMix(SIDE, TOPREL, .2), { spine: 16, head: -4, hyaw: 16, hL: O('spine_01', [-4, 12, -7], { name: 'Left hand slipping on the waist' }), eLB: [1, -0.2, 0.4],
      hRW: [38, -34, 9], eRW: [0.3, -1, 0.4], ...LEGS_BACK, fpL: -70, fpR: -70 }), B_PEEL, { easeB: 'out' }],
    // A gives the side up and climbs back onto the hips
    [30, ride(B_FREE, relMix(SIDE, TOPREL, .7), { spine: 20, head: -22, hyaw: 26, hL: HIP_L, eL: [0, 1, -0.2], hR: HIP_R, eR: [0, -1, -0.2],
      fLW: [-52, 14, 18], kLW: [0.7, 0.4, 0.4], fpL: -30, fRW: [-58, -38, 12], kRW: [1, -1, -1], fpR: -70, fyLW: 10, fyRW: -8 }), PT_B, { easeB: 'inout' }],
    [37, PT_A, PT_B, { ease: 'out' }],
  ],
  marks: { setup: [[11, 'Lock']], success: [[20, 'Load'], [29, 'Exposure'], [41, 'Mat']], defense: [[19, 'Hand fight'], [24, 'Wrist peeled']] },
}));
