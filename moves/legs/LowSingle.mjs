// Low single (right): A gives ground into a low squat so that B steps in after him, then dives to both knees and
// the left elbow with the head outside B's left shin; the right hand cups the heel and the shoulder drives through
// the shin until B sits to the hip. A climbs the legs and covers the hips as B turns to his base (TOP).
// Defense: B kicks the foot back, sprawls on A's back and spins; A squares up under a front headlock (FRONTHEAD, roles exchanged).
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB, OA, OB, CLIMB_A, FALL_B2, state } from '../../tools/poses_base.mjs';
import { W, toW, UNDER_POST, UNDER_REACH, nearGrip } from './poses.mjs';

const [FHA, FHB] = state('FRONTHEAD', true), fha = toW(FHA), fhb = toW(FHB);
const AR0 = [-84, -17], BR0 = [84, 17];
const kneesA = { wfL: [-80, 4, 13], wfR: [-86, -22, 13], fpL: -72, fpR: -72, kL: [1, 0.1, -0.8], kR: [1, -0.1, -0.8] };   // both knees on the mat, toes where the feet stood
const heel = O('foot_l', [3, -5, -2], { name: 'Right hand cupping the heel' });
const backL = O('spine_03', [-2, -10, 12], { name: 'Left hand on the back' }), backR = O('spine_03', [-2, 8, 12], { name: 'Right hand on the back' });

export default move({
  id: 'LowSingle', name: 'Low single', side: 'R', from: 'NEUTRAL', to: 'TOP', failTo: 'FRONTHEAD (A bottom)', actor: 'A',
  share: { frame: 14, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, NA, NB],
    // A slides the lead foot back and sinks; B follows him in, reaching for a tie
    [4, W({ at: [-74, -2, 64], pitch: 42, spine: 22, head: -40, wfL: [-70, 14, 20], wfR: AR0, hL: [38, 18, 62], hR: [38, -18, 60] }), null],
    [5, null, W({ at: [66, 0, 72], yaw: 180, pitch: 30, spine: 25, head: -34, wfL: [48, -17, 20], wfR: BR0, hL: [46, 14, 100], hR: [46, -14, 102] })],
    [7, W({ at: [-76, -4, 55], pitch: 54, spine: 14, head: -48, wfL: [-80, 12], wfR: AR0, fpL: -15, fpR: -15, hL: [36, 16, 38], hR: [36, -16, 36] }), null, { ease: 'out' }],
    [9, null, W({ at: [54, 0, 73], yaw: 180, pitch: 28, spine: 25, head: -30, wfL: [32, -17], wfR: BR0, fpR: -15, hL: [46, 12, 96], hR: [48, -12, 94] })],
    // the dive: hips shoot forward and down under B's reaching hands, angled to the outside of the lead leg
    [10, W({ at: [-60, -12, 45], yaw: -8, pitch: 72, spine: 6, head: -44, wfL: [-80, 8, 13], wfR: [-86, -20, 13], fpL: -55, fpR: -55, whR: [-4, -26, 26], whL: [-12, -6, 22] }), null, { ease: 'in' }],
    // boundary: knees touching down, head going outside the shin, right hand a hand's width from the heel
    [13, W({ at: [-36, -24, 36], yaw: -6, pitch: 86, spine: -2, stw: 10, head: -28, ...kneesA, whR: [22, -24, 13], whL: [4, -8, 14] }),
         W({ at: [54, 0, 71], yaw: 180, pitch: 36, spine: 24, head: -18, wfL: [32, -17], kL: [1, -0.1, 0.2], wfR: BR0, fpR: -15, hL: [44, 14, 72], hR: [44, -14, 74] })],
  ],
  success: [
    // heel cupped, left forearm on the mat, shoulder against the shin; B folds over A's back but the foot is stuck
    [16, W({ at: [-32, -25, 34], yaw: -4, pitch: 88, spine: -2, stw: 18, head: -24, ...kneesA, hR: heel, whL: [10, -4, 6], eL: [0.2, 0.3, -1] }), null, { ease: 'out' }],
    [17, null, W({ at: [57, 0, 60], yaw: 180, pitch: 62, spine: 18, head: -20, wfL: [32, -17], kL: [1, -0.1, 0.2], wfR: BR0, fpR: -25, hL: backL, hR: backR })],
    // shoulder driven through the shin while the heel is pulled in; the knee locks out and B goes over backward
    [20, W({ at: [-26, -26, 36], yaw: -2, pitch: 86, spine: 0, stw: 18, head: -22, ...kneesA, hR: heel, whL: [16, -2, 6], eL: [0.2, 0.3, -1] }),
         W({ at: [62, -2, 44], yaw: 172, pitch: 0, spine: 30, head: 4, wfL: [24, -20, 15], fpL: 15, kL: [1, -0.3, 0.5], wfR: [62, 22, 22], whR: [74, 34, 52], hL: [26, 24, 72] }), { easeB: 'in' }],
    // B sits to the hip, already turning away with the right hand posted; A lets the elbow come off the mat for the knee
    [24, W({ at: [-22, -28, 38], yaw: 0, pitch: 82, spine: 4, stw: 14, head: -24, ...kneesA, hR: heel, hL: O('foot_l', [-4, 5, 8], { name: 'Left hand on the ankle' }) }),
         W({ at: [60, -2, 22], yaw: 152, pitch: -48, spine: 30, head: 16, wfL: [12, -21, 14], fpL: 15, kL: [0.4, -0.5, 1], wfR: [36, 18], kR: [0.5, -0.2, 1], whR: [86, 12, 24], whL: [40, -14, 48] }), { easeB: 'out' }],
    // A climbs the legs to the hips while B turns to his knees
    [30, W({ at: [-12, -12, 44], yaw: 4, pitch: 68, spine: 14, head: -34, wfL: [-34, 8, 13], wfR: [-66, -22, 12], fpL: -50, fpR: -70, kR: [1, -0.1, -0.8], hL: CLIMB_A.hL, hR: CLIMB_A.hR }), null],
    [31, null, D(FALL_B2, { base: [46, 0], hR: [42, -18, 30] })],
    [36, CLIMB_A, null],
    [42, D(OA, { pel: [0, 0, 50], pitch: 66 }), D(OB, { pel: [0, 0, 36], pitch: 88, hL: [56, 26, 8], hR: [58, -24, 8] })],
    [48, OA, OB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B snatches the foot back before the hand closes and drops his chest toward A's back
    [15, null, W({ at: [58, -2, 60], yaw: 182, pitch: 60, spine: 16, head: -30, wfL: [56, -14, 24], fpL: -40, kL: [1, -0.3, 0.2], wfR: BR0, fpR: -25, hL: backL, hR: backR }), { ease: 'out' }],
    [16, W({ at: [-32, -25, 34], yaw: -4, pitch: 88, spine: 0, stw: 14, head: -10, ...kneesA, whR: [34, -22, 8], whL: [10, -4, 6], eL: [0.2, 0.3, -1] }), null],
    // sprawl: both legs go back and the hips land on A's shoulders
    [19, null, W({ at: [62, -6, 54], yaw: 184, pitch: 64, spine: 14, head: -36, wfL: [98, -24, 13], fpL: -40, kL: [0.4, 0.3, -0.6], wfR: [96, 22, 22], fpR: -40, hL: backL, hR: backR })],
    [22, W({ at: [-36, -20, 38], yaw: -4, pitch: 84, spine: 8, head: -6, ...kneesA, ...UNDER_POST }), null],
    // B spins for the side; A gets his knees under him and squares up, reaching for B's knees
    // (A's hands are free until the last key and B's grips a hair off FA's, so the clip ends exactly on the game's
    // FRONTHEAD with the roles exchanged: see UNDER_REACH in poses.mjs; 2026-12-01)
    [23, null, nearGrip(W({ at: [58, 20, 56], yaw: 202, pitch: 64, spine: 18, head: -38, wfL: [98, -26, 13], wfR: [104, 26, 13], fpL: -40, fpR: -40, kL: [0.4, 0.5, -0.6], kR: [0.4, -0.5, -0.6], hL: FHB.hL, hR: O('spine_03', [-6, 12, 8]) }))],
    [28, W({ ...fha, at: [-46, -8, 43], yaw: 4, pitch: 80, spine: 12, head: -8, wfL: [-84, 10, 11], wfR: [-88, -18, 11], ...UNDER_REACH }),
         nearGrip(W({ ...fhb, at: [63, 6, 57], yaw: 187, pitch: 66, spine: 20, head: -40 }))],
    [34, FHA, FHB, { ease: 'out' }],
  ],
  marks: { setup: [[10, 'Dive']], success: [[16, 'Heel cupped'], [24, 'Mat']], defense: [[15, 'Foot kicked back'], [19, 'Sprawl']] },
});
