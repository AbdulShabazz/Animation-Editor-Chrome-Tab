// Two-on-one duck-under: A pulls down on the Russian tie; B pulls the arm up to stand, and A goes with it, running
// the wrist overhead with the left arm under the triceps, then drops and steps under the lifted arm.
// Follow-through: A's head comes out behind the shoulder, B hops and is turned, A locks the waist from behind (REAR).
// Defense: B turns in square, stamps the elbow down between them and steps the near leg away; both tie up (TIE).
// Calmed 2026-12-03 (A's rear heel stays down at the boundary and in the first defense key: no extra half step, at most
// three steps per wrestler).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, RA, RB } from '../../tools/poses_base.mjs';
import { T2A, T2B } from '../../tools/poses_extra.mjs';
import { G, feet, TIE_A, TIE_B, REAR_A, REAR_B, COLLAR_A, COLLAR_B, LOCK_L, LOCK_R, GRAB_L, GRAB_R } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)

const A0 = feet(T2A), B0 = feet(T2B);
const WRIST = O('hand_l', [-2, 0, 2], { name: 'Right hand on the wrist' });     // the grip of TWO_ON_ONE
const HIP = O('thigh_l', [-8, -2, 4], { name: 'Left hand on the near hip', blendIn: 0 });   // (blendIn 0 since 2026-12-01: the in-between frame at 60 fps was out of reach)
const PUMMEL = [54, 24, 108];                     // left hand working inside the opponent's right arm (body frame)
const AR2 = [-38, -36, 14];                       // A's right foot stepped under and behind

export default liftToes(move({
  id: 'TwoOnOneDuckUnder', name: 'Two-on-one duck-under', from: 'TWO_ON_ONE', to: 'REAR', failTo: 'TIE', actor: 'A',
  setup: [
    [0, T2A, T2B],
    // A snaps the arm down; B answers by pulling it up and away to stand, free hand shoving A's head
    [3, D(T2A, { pel: [-1, 0, 70], pitch: 37, spine: 26, head: -24 }), null, { ease: 'out' }],
    [5, null, G({ base: [36, 3], pel: [-2, 0, 71], pitch: 43, head: -24, hyaw: 20, HR: [8, 4, 109], FL: B0.L, FR: B0.R }, T2B)],
    // A goes with the pull: the wrist is run up overhead and the left arm lifts under the triceps
    [8, G({ base: [-27, -31], yaw: 22, pel: [0, 0, 70], pitch: 34, spine: 22, head: -32, hR: WRIST, hL: O('upperarm_l', [-4, -4, -12], { name: 'Left arm lifts under the triceps' }), FL: A0.L, FR: A0.R }, T2A), null],
    [9, null, G({ base: [38, 3], pel: [-3, 0, 74], pitch: 36, spine: 22, head: -28, hyaw: 22, hL: [36, 26, 104], eL: [0.4, 0.8, 0.3], HR: [10, 2, 106], FL: B0.L, FR: B0.R }, T2B)],
    // boundary: arm overhead, A's hips have dropped under it and the head is at the armpit; B is tall and leaning away
    [12, G({ base: [-29, -30], yaw: 12, pel: [0, 0, 62], pitch: 44, spine: 22, head: -34, hyaw: 8, hR: WRIST, hL: O('upperarm_l', [-2, -4, -10]), FL: A0.L, FR: A0.R }, T2A),
         G({ base: [38, 3], pel: [-4, 0, 76], pitch: 32, spine: 20, stw: -6, head: -30, hyaw: 24, hL: [26, 28, 128], eL: [0.3, 0.8, 0.5], HR: [8, -2, 100], FL: B0.L, FR: B0.R }, T2B)],
  ],
  success: [
    // under the arm: the right foot steps behind B's heel, the head pops out behind the shoulder
    [15, G({ base: [-27, -27], yaw: 10, pel: [0, 0, 56], pitch: 50, spine: 20, head: -24, hyaw: 14, hL: HIP, hR: O('upperarm_l', [10, -4, -8], { name: 'Right hand behind the left shoulder' }), FL: A0.L, FR: [-36, -46, 21] }, T2A),
         G({ base: [33, 2], yaw: 150, pel: [0, 0, 75], pitch: 34, spine: 22, stw: -10, head: -24, hyaw: 30, HL: [2, -8, 100], eL: [0.2, 0.7, 0.4], HR: [-4, 22, 98], FL: B0.L, FR: B0.R, fpR: -30 }, T2B), { easeA: 'in' }],
    // A stands up into the hip with the right arm round the waist; B hops the near foot away and reaches back
    [19, G({ base: [-25, -23], yaw: 10, pel: [0, 0, 63], pitch: 44, spine: 20, head: -24, hyaw: 14, hL: HIP, hR: O('spine_02', [7, -10, 6]), FL: A0.L, FR: AR2 }, T2A),
         G({ base: [28, 0], yaw: 120, pel: [0, 0, 76], pitch: 38, spine: 22, stw: -10, head: -18, hyaw: 34, HL: [0, 26, 84], HR: [30, 50, 96], FL: [18, 2, 22], YL: 120, FR: B0.R, fpR: -45 }, T2B), { easeA: 'out' }],
    [24, G({ base: [-23, -14], yaw: 5, pel: [0, 0, 66], pitch: 40, spine: 20, head: -22, hyaw: 8, hL: O('spine_01', [4, 16, -2]), hR: O('thigh_r', [2, -6, 6]), FL: [-10, 14, 22], FR: AR2 }, T2A),
         G({ base: [24, -4], yaw: 82, pel: [0, 0, 76], pitch: 38, spine: 22, stw: -6, head: -20, hyaw: 30, HL: [24, 34, 80], HR: [56, 20, 92], FL: REAR_B.L, YL: 44, FR: [50, -12, 24], YR: 70 }, T2B)],
    // B plants the trailing foot and straightens to fight the hands; A follows the hips and closes the lock
    [29, G({ base: [-21, -4], yaw: 0, pel: [0, 0, 68], pitch: 38, spine: 20, head: -24, hyaw: -10, hL: O('spine_01', [14, 9, -2]), hR: O('spine_01', [12, -12, -2]), FL: REAR_A.L, FR: AR2, fpR: -20 }, RA),
         G({ base: [19, -3], yaw: 36, pel: [0, 0, 77], pitch: 32, spine: 20, head: -20, hyaw: 20, HL: [40, 30, 84], HR: [44, -8, 86], FL: REAR_B.L, YL: 12, FR: REAR_B.R, YR: 14 }, T2B)],
    [34, G({ base: [-22, 10], yaw: -8, pel: [0, 0, 69], pitch: 33, spine: 16, hL: LOCK_L, hR: LOCK_R, FL: REAR_A.L, FR: [-42, -20, 20] }, RA),
         D(RB, { base: [15, -1], yaw: 10, pel: [0, 0, 77], pitch: 30, spine: 20, head: -24, hL: GRAB_L, hR: GRAB_R })],
    [40, RA, RB, { ease: 'out' }],
  ],
  defense: [
    // B turns in to face, stamps the elbow down between the bodies and pulls the near leg back; A's head meets the forearm
    [15, G({ base: [-34, -30], yaw: 16, pel: [0, 0, 62], pitch: 44, spine: 22, head: -28, hyaw: 6, hR: WRIST, HL: [6, -30, 90], FL: A0.L, FR: A0.R }, T2A),
         G({ base: [42, 2], yaw: 182, pel: [-3, 0, 72], pitch: 40, spine: 22, stw: 0, roll: 0, head: -30, hyaw: 6, HL: [0, -14, 80], eL: [-0.3, 0.4, -0.9], HR: [-4, 4, 106], FL: [20, -18, 20], FR: B0.R }, T2B), { easeB: 'out' }],
    // hips square, the elbow is home on the ribs; B posts and pushes A upright, A lets the wrist go and reaches for the collar
    [20, G({ base: [-36, -24], yaw: 10, pel: [0, 0, 70], pitch: 38, spine: 22, head: -30, HL: [8, 10, 106], hR: COLLAR_A, FL: A0.L, FR: [-50, -44, 20] }, TA),
         G({ base: [44, 3], yaw: 188, pel: [-2, 0, 74], pitch: 36, spine: 22, stw: 0, roll: 0, head: -32, HL: [7, -35, 98], hR: COLLAR_B, FL: TIE_B.L, YL: 196, FR: [64, 18, 20] }, TB)],
    // both step back onto the line of the tie
    [27, G({ base: [-47, -14], yaw: 5, pel: [0, 0, 74], pitch: 38, hL: PUMMEL, hR: COLLAR_A, FL: [-24, 4, 20], FR: TIE_A.R }, TA),
         G({ base: [50, 7], yaw: 184, pel: [0, 0, 75], pitch: 38, hL: PUMMEL, hR: COLLAR_B, FL: TIE_B.L, FR: TIE_B.R }, TB)],
    [33, G({ base: [-52, -8], yaw: 0, pel: [0, 0, 75], pitch: 38, hL: PUMMEL, hR: COLLAR_A, FL: TIE_A.L, FR: TIE_A.R }, TA),
         G({ base: [52, 8], yaw: 180, pel: [0, 0, 75], pitch: 38, hL: PUMMEL, hR: COLLAR_B, FL: TIE_B.L, FR: TIE_B.R }, TB)],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [36, TA_TIED, null, { easeA: 'out' }],
    [39, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }],
  ],
  marks: { setup: [[8, 'Arm lifted', 'event']], success: [[15, 'Head under'], [24, 'Behind']], defense: [[15, 'Elbow down']] },
}));
