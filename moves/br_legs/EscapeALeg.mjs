// Escape a leg: A is underneath in the double leg ride. A shifts the weight to the left hip, kicks the right leg
// straight so the right hook slides off, whips that knee up under him and posts the hands; the rider hangs on with the
// left hook and moves to the near side. A comes up on the right knee, pulls the left knee under and builds the base;
// the rider gives up the last hook, posts the left foot and takes the ordinary ride with the waist; both settle once.
// "Escape a Leg Success (Top / Down)": ends on TOP with A underneath.
// Calmed 2026-12-03 (no rider re-sprawl at the start, no head turns or rocking on the base, one settle key each into
// TOP and a hold; see CALM of tools/dsl.mjs).
//
// The poses are written in the frame of LEGS_RIDE (rider R at (10, 0), wrestler underneath U at (22, 0), heads toward
// +x) and turned half a circle for the clip, where U is A and R is B.
import { single, O, rot180 } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { V, LR_A, LR_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const keys = list => list.map(([f, u, r, opt]) => [f, u ? rot180(u) : null, r ? rot180(r) : null, ...(opt ? [opt] : [])]);

// ---- grips of the rider
const waist = O('spine_01', [8, -12, -6], { name: 'Right arm around the waist' }), elbow = O('upperarm_l', [4, 3, -13], { name: 'Left hand on the near arm' });
const armL = O('upperarm_l', [0, 4, 6], { name: 'Left hand on the left arm' });
const IN = { eL: [-0.8, 0.6, 0.5], eR: [-0.8, -0.6, 0.5] };          // elbows pulled in under the shoulders

// weight to the left hip, elbows in, eyes to the right
const U_SHIFT = V(LR_B, { twist: -5, head: -24, hyaw: -16, whL: [70, 22, 9], whR: [72, -24, 9], ...IN });
// the right leg is driven straight and inward: the hook slides down the shin and off
const U_KICK = V(LR_B, { twist: -6, spine: -10, head: -28, hyaw: -10, whL: [68, 22, 9], whR: [70, -24, 9], ...IN, wfR: [-54, -12, 12], wkR: [0.1, -0.2, -1] });
const R_LOSE = V(LR_A, { at: [11, 2, 40], pitch: 82, roll: -6, head: -34, hyaw: -24, wfR: [-46, -40, 30], fpR: -30, wnR: [-20, -12, 27] });
// the right knee whips up under the hip, the hands post
const U_KNEE_R = V(OB, { at: [22, -1, 24], pitch: 86, roll: -6, spine: -4, head: -26, hyaw: -8, whL: [76, 24, 8], whR: [78, -24, 8], wfR: [10, -26, 11], wnR: [44, -30, 9], wfL: [-50, 28, 12], wnL: [-13, 26, 8] });
// the rider moves to the near side: right knee down between the legs, the left hook still on
const R_ONE = V(LR_A, { at: [8, 6, 43], yaw: -6, pitch: 76, spine: 8, head: -34, hyaw: -10, hL: armL, whR: [40, -22, 34], wfL: [-46, 37, 19], wnL: [-22, 10, 15], wfR: [-38, -10, 11], fpR: -75, fyR: 0, wnR: [-4, -6, 8] });
// up on the right knee and the hands, the left leg driven straight against the last hook
const U_POSTED = V(OB, { at: [22, 0, 34], pitch: 86, spine: -2, head: -30, whL: [84, 23, 8], whR: [84, -22, 8], wfR: [-4, -18, 11], wnR: [32, -22, 12], wfL: [-50, 20, 12], wkL: [0.1, 0.3, -1] });
const R_HOLD = V(LR_A, { at: [4, 12, 46], yaw: -8, pitch: 72, spine: 12, head: -36, hyaw: 0, hL: elbow, hR: waist, wfL: [-50, 33, 22], wnL: [-20, 19, 23], wfR: [-40, 2, 11], fpR: -75, fyR: 0, wnR: [-5, 2, 8] });
// the left knee comes under
const U_KNEE_L = V(OB, { at: [22, 0, 40], pitch: 85, spine: 0, head: -30, wfL: [-28, 18, 11], wnL: [8, 18, 12], wfR: [-10, -17, 11], wnR: [26, -19, 11] });
// the rider gives up the hook: the left foot comes off and steps out to post
const R_GIVE = V(OA, { at: [0, 15, 50], yaw: -10, pitch: 66, spine: 16, head: -36, hL: elbow, hR: waist, wfL: [-12, 46, 22], wfyL: 6, wnL: [8, 42, 38], wfR: [-42, 10, 11], wnR: [-6, 4, 9] });
const U_UP = V(OB, { at: [22, 0, 44], pitch: 84, spine: 0, head: -30, wfL: [-13, 16, 11], wfR: [-14, -16, 11] });
const R_SIDE = V(OA, { at: [-4, 18, 52], yaw: -12, pitch: 64, spine: 18, head: -36, hL: elbow, hR: waist, wfR: [-42, 12, 11], wnR: [-6, 5, 9] });

// TOP turned for the clip, one object each so that the settle key and the last key are the same pose (a hold)
const END_U = rot180(OB), END_R = rot180(OA);

export default liftToes(single({
  id: 'EscapeALeg', name: 'Escape a leg', from: 'LEGS_RIDE (A bottom)', to: 'TOP (A bottom)', actor: 'A',
  keys: [
    ...keys([
      [0, LR_B, LR_A],
      [5, U_SHIFT, null, { ease: 'out' }],
      [12, U_KICK, null, { ease: 'in' }],
      [14, null, R_LOSE, { ease: 'out' }],
      [20, U_KNEE_R, null],
      [22, null, R_ONE],
      [28, U_POSTED, null],
      [30, null, R_HOLD],
      [36, U_KNEE_L, null],
      [38, null, R_GIVE],
      [44, U_UP, null, { ease: 'out' }],
      [46, null, R_SIDE],
    ]),
    // both settle once into TOP and hold it
    [51, END_U, null, { ease: 'inout' }],
    [54, null, END_R, { ease: 'inout' }],
    [68, END_U, END_R, { ease: 'out' }],
  ],
  marks: [[14, 'Break', 'event'], [28, 'Knee under', 'event'], [38, 'Hook released', 'event'], [44, 'Base', 'event']],
}));
