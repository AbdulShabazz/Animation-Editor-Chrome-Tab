// Escape a leg from the side legs ride (right side; A is the wrestler underneath). One outcome: Top / Down.
// Start: SIDE_LEGS_RIDE with the roles exchanged (A flat with the head toward -x, the right leg laced).
// A posts the left hand, drags the free (left) knee up under the hip and climbs onto it with the right leg still
// laced; the laced leg straightens only part of the way, enough to stretch the figure-four open. With the hips up
// the lace has nothing to lift: B lets the legs go, steps over to A's left side and takes the waist; A pulls the
// right knee under and sits on the base: TOP with A underneath; both settle once and hold it.
// Calmed 2026-12-03 (no rider re-sprawl at the start, no head turns or rocking on the base, one settle key each into
// TOP and a hold; see CALM of tools/dsl.mjs).
//
// The keys are written in the frame of the ride ([rider, wrestler underneath], the wrestler underneath at (22, 0)
// with the head toward +x) and turned by under(); in the clip A is the wrestler underneath.
import { single, O, rot180 } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { SL_A, SL_B } from '../br_legs/poses.mjs';
import { V, K, under } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const BACK = O('spine_02', [0, -5, 9], { name: 'Right hand on the back' });
const WAIST = O('spine_01', [7, -12, -5], { name: 'Right arm around the waist' });
const NEAR_ARM = O('upperarm_l', [3, 4, -10], { name: 'Left hand on the near arm' });
const TOE_L = { fpL: -65, wfyL: 10, wkL: [0.8, 0.2, -0.6] }, TOE_R = { fpR: -65, wfyR: 10, wkR: [0.8, -0.3, -0.6] };

// ---- the wrestler underneath
const UP = { eL: [-0.6, 0.6, 0.5], eR: [-0.6, -0.6, 0.5] };          // elbows of the posted arms
const D1 = V(SL_B, { head: -26, hyaw: 14, whL: [74, 30, 8], eL: UP.eL, wkL: [0.1, 1, -0.3] });
// the free knee slides up beside the hip
const D2 = K(D1, { at: [22, 2, 22], twist: 8, pitch: 86, spine: -8, head: -28, whR: [76, -28, 8], eR: UP.eR }, { L: [115, 195] });
const D3 = K(D2, { at: [23, 3, 31], twist: 12, spine: -4, head: -30, hyaw: 6, whL: [82, 24, 8], whR: [82, -24, 8], wfR: [-35, -24, 35] }, { L: [100, 190] });
const D4 = K(D3, { at: [23, 2, 38], twist: 10, spine: -2, head: -32, wfR: [-40, -25, 25], fpR: -50 }, { L: [105, 185] });
const D5 = K(D4, { at: [21, 1, 43], twist: 6, pitch: 84, head: -34, hyaw: -4 }, { L: [120, 182], R: [-165, 185] });
const D6 = V(OB, { at: [22, 0, 45], pitch: 85, head: -32, hyaw: -8 });

// ---- the rider
const T2 = V(SL_A, { at: [7, -13, 40], yaw: 48, pitch: 80, spine: 10, head: -32 });
const T3 = V(T2, { at: [5, -12, 45], yaw: 46, pitch: 76, wfL: [-27, -35, 15], wfR: [-50, -20, 22] });
const T4 = V(T3, { at: [3, -10, 48], yaw: 42, pitch: 72, spine: 12, wfL: [-34, -34, 14], wfR: [-54, -22, 18] });
const T5 = V(T4, { at: [1, -4, 51], yaw: 30, pitch: 68, spine: 16, head: -36, hR: BACK, wfL: [-46, -8, 13], ...TOE_L, wfR: [-56, -26, 12], ...TOE_R });
const T6 = V(T5, { at: [-2, 6, 53], yaw: 12, pitch: 66, hyaw: -10, hR: WAIST, hL: NEAR_ARM, wfL: [-12, 38, 26], fpL: -20, wfyL: 20, wkL: [0.9, 0.4, 0.2], wfR: [-50, -8, 12] });
const T7 = V(OA, { at: [-4, 15, 54], yaw: -6, pitch: 64, hR: WAIST, hL: NEAR_ARM, wfR: [-46, 8, 19] });

const keys = [
  [0, SL_A, SL_B],
  // the left hand is posted under the shoulder
  [4, null, D1, { ease: 'out' }],
  // the free knee is dragged up under the hip
  [10, null, D2],
  [12, T2, null],
  // up onto the knee and both hands; the laced leg drags behind
  [16, null, D3],
  [18, T3, null],
  // the leg straightens part of the way and stretches the figure-four open
  [22, null, D4],
  [24, T4, null],
  [28, null, D5],
  // B lets the legs go and comes up on the toes
  [30, T5, null],
  // right knee under: the base
  [34, null, D6, { ease: 'out' }],
  [36, T6, null],
  [42, T7, null],
];
// TOP turned for the clip (A underneath), one object each so that the settle key and the last key are the same pose (a hold)
const END_A = rot180(OB), END_B = rot180(OA);

export default liftToes(single({
  id: 'EscapeALegSide', name: 'Escape a leg from the side legs ride', side: 'R', from: 'SIDE_LEGS_RIDE (A bottom)', to: 'TOP (A bottom)', actor: 'A',
  keys: [
    ...under(keys),
    // both settle once into TOP and hold it
    [42, END_A, null, { ease: 'inout' }],
    [50, null, END_B, { ease: 'inout' }],
    [66, END_A, END_B, { ease: 'out' }],
  ],
  marks: [[10, 'Knee under', 'event'], [24, 'Break', 'event'], [34, 'Base', 'event'], [42, 'Ride', 'event']],
}));
