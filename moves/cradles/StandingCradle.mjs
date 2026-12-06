// Standing cradle (right): from the collar tie A snaps B's head down, lays the left arm over the neck and steps in to
// scoop behind B's near (left) knee with the right. Follow-through: A locks the hands, lifts the knee to the face,
// turns the corner and sits B down on the hips and back into the cradle; B hops and posts behind, and both settle in the hold.
// Defense: B kicks the scooped leg back, gets the hips in and postures out of the head wrap; both come back to the tie.
// Calmed 2026-12-03 (no bridge against the lock after B is on the back, A's hips no longer rise again with the lift:
// one settle key into the hold, then a hold).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB } from '../../tools/poses_base.mjs';
import { PW, DW, cradleLock, CRADLE_HOLD_A, CRADLE_HOLD_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { TA_FREE, TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

// feet in pair space
const A_L = [-29, 12, 14], A_R = [-71, -26, 14], A_RIN = [-12, -27, 14], SQ_L = [11, 118, 12], SQ_R = [-15, 72, 12];
const B_L = [29, -12, 14], B_R = [71, 26, 14];

const WRAP = O('neck_01', [-2, 12, -8], { name: 'Left arm over the neck' });
const SCOOP = O('calf_l', [2, -6, 2], { name: 'Right arm behind the near knee' });
const B_FIGHT = O('lowerarm_r', [0, 0, 4], { name: 'Left hand fighting the scoop' });
const B_HIP = O('pelvis', [0, 12, 6], { name: 'Right hand on the hip' });
const B_PUSH = O('upperarm_r', [2, 0, 6], { name: 'Left hand pushing the shoulder' });
const TIE_A = D(TA, { hL: { ...TA.hL, blendOut: 1 } }), TIE_B = D(TB, { hL: { ...TB.hL, blendOut: 1 }, hR: { ...TB.hR, blendOut: 1 } });
const stand = { fyL: 12, fyR: -12 }, bent = { kL: [1, 0.15, 0], kR: [1, -0.2, 0] };
const down = { fpL: -55, fpR: -70, kL: [0.6, 0.3, -0.8], kR: [1, -0.1, -0.7], fyL: 10, fyR: 0 };

// ---- B: bent over at the boundary, then lifted, sat down and rocked back
const B12 = PW({ base: [46, 6], yaw: 180, pel: [0, 0, 64], pitch: 78, spine: 24, head: -24, ...bent, hL: B_FIGHT, hR: B_HIP }, { fL: [22, -12, 14], fR: [68, 24, 14] });
const B16 = PW({ base: [44, 6], yaw: 180, pel: [0, 0, 68], pitch: 58, spine: 48, head: 10, kL: [1, 0, 0.3], kR: [1, -0.2, 0], fpL: -30, hL: B_PUSH, hR: B_HIP }, { fL: [10, -10, 38], fR: [60, 22, 14] });
const B21 = PW({ base: [32, 4], yaw: 182, pel: [0, 0, 44], pitch: 10, spine: 60, head: 22, kL: [1, 0, 0.5], kR: [1, -0.3, 0.2], fpL: -30, fpR: -20 }, { hL: [22, -28, 56], hR: [24, 32, 54], fL: [2, -8, 36], fR: [44, 24, 14] });
const B26 = PW({ base: [26, 0], yaw: 184, pel: [0, 0, 24], pitch: -48, spine: 56, head: 24, kL: [0.5, 0, 1], fpL: -20, kR: [1, -0.2, 1] }, { hL: [44, -26, 32], hR: [44, 28, 30], fL: [-20, -8, 28], fR: [0, 16, 14] });
const B31 = D(CRADLE_HOLD_B, { base: [18, -2], yaw: 8, pel: [0, 0, 26], pitch: 104, twist: 164, spine: 58, head: 26, hL: [58, -36, 12], hR: [62, 44, 10], fR: [-58, 30, 34], kR: [0, 0.4, 1] });

export default liftToes(move({
  id: 'StandingCradle', name: 'Standing cradle', side: 'R', from: 'TIE', to: 'CRADLE', failTo: 'TIE', actor: 'A',
  // Count (2026-12-05): the criteria are written, not measured. B's back is flat to the mat (the chest 18 male, 22 female degrees from the
  // ceiling) with the lower shoulder joint 24.4 cm up on both rigs from frame 70 (60 fps) to the end; the measure scales its
  // heights with the rig (25.2 cm male, 23.8 cm female), so the female clip had no criteria.
  count: { S: { criteria: [[35, 45]], down: 'auto' } },
  setup: tieStart([
    // frame 0 is the tie itself; the grips that are given up first only fade faster
    [0, TIE_A, TIE_B],
    [1, TIE_A, TIE_B],
    // snap on the collar: B's head comes down and he grabs for the hips
    [4, DW(TA, { pel: [2, 0, 72], pitch: 42, spine: 26, head: -26 }, { hL: [-2, 38, 84], fL: A_L, fR: A_R }), null, { ease: 'in' }],
    [5, null, DW(TB, { base: [47, 7], pel: [0, 0, 70], pitch: 62, spine: 26, head: -14, ...bent }, { hL: [-8, -24, 98], hR: [-20, 16, 74], fL: B_L, fR: B_R }), { ease: 'in' }],
    // the left arm goes over the neck, the right foot steps in and the level drops; B tries to pull the head out and up
    [8, PW({ base: [-38, -8], pel: [0, 0, 66], pitch: 46, spine: 24, head: -30, hL: WRAP, eL: [0, 1, 0.2], ...stand }, { hR: [4, -24, 70], fL: A_L, fR: [-40, -28, 22] }),
        PW({ base: [47, 7], yaw: 180, pel: [0, 0, 68], pitch: 68, spine: 20, head: -34, ...bent, hL: B_FIGHT }, { hR: [-30, 6, 70], fL: B_L, fR: B_R })],
    // boundary: head wrapped under the chest, forearm behind the knee, hands not yet locked
    [12, PW({ base: [-40, -13], pel: [0, 0, 60], pitch: 56, spine: 24, head: -34, hyaw: 10, hL: WRAP, eL: [0, 1, 0.2], hR: SCOOP, ...stand, kL: [1, 0.6, 0] }, { fL: A_L, fR: A_RIN }), B12, { easeA: 'in' }],
  ]),
  success: [
    // hands locked, the knee is lifted to the face: B is on one foot
    [16, PW({ base: [-42, -8], yaw: -4, pel: [0, 0, 62], pitch: 34, spine: 18, head: -24, ...cradleLock(B16), ...stand, kL: [1, 0.6, 0] }, { fL: [-22, 30, 22], fR: A_RIN }), B16, { ease: 'out' }],
    // A turns the corner and takes B off the foot
    [21, PW({ base: [-28, 34], yaw: -40, pel: [0, 0, 62], pitch: 28, spine: 16, head: -20, ...cradleLock(B21, 'calf_l', [0, 6, 4]), ...stand }, { fL: [-6, 66, 14], fR: [-20, 14, 22] }), B21],
    // B is sat down on the hips and posts a hand behind
    [26, PW({ base: [-12, 50], yaw: -46, pel: [0, 0, 58], pitch: 40, spine: 22, head: -36, ...cradleLock(B26, 'calf_l', [0, 8, 0]), ...stand, fpL: -30 }, { fL: [2, 90, 20], fR: [-30, 40, 13] }), B26, { easeB: 'in' }],
    // rocked onto the shoulders: B kicks the free leg
    [31, PW({ base: [16, 58], yaw: -53, pel: [0, 0, 46], pitch: 62, spine: 20, head: -34, ...cradleLock(B31, 'calf_l', [0, -4, -2]), ...down }, { fL: [10, 108, 12], fR: [-17, 60, 16] }), B31],
    // both settle into the hold and hold it
    [37, CRADLE_HOLD_A, CRADLE_HOLD_B, { ease: 'inout' }],
    [45, CRADLE_HOLD_A, CRADLE_HOLD_B, { ease: 'out' }],
  ],
  defense: [
    // B kicks the leg back out of the scoop, sprawls the hips away and pushes on the hips; the scoop closes on nothing
    [15, PW({ base: [-42, -13], pel: [0, 0, 62], pitch: 50, spine: 24, head: -34, hyaw: 10, hL: WRAP, eL: [0, 1, 0.2], ...stand, kL: [1, 0.6, 0] }, { hR: [14, -22, 50], fL: A_L, fR: A_RIN }),
         PW({ base: [56, 6], yaw: 180, pel: [0, 0, 62], pitch: 72, spine: 14, head: -40, ...bent }, { hL: [-6, -30, 50], hR: [-24, 6, 68], fL: [60, -18, 14], fR: [68, 24, 14] }), { easeB: 'out' }],
    // he pulls the head out backward and postures up; A's arm slides off the neck
    [21, PW({ base: [-44, -10], pel: [0, 0, 70], pitch: 40, spine: 22, head: -30, ...stand }, { hL: [-2, 16, 100], hR: [0, -20, 98], fL: A_L, fR: [-40, -28, 22] }),
         PW({ base: [60, 8], yaw: 180, pel: [0, 0, 76], pitch: 34, spine: 20, head: -30 }, { hL: [22, -10, 100], hR: [22, 22, 104], fL: [50, -16, 14], fR: [78, 28, 14] })],
    // both step back in and reach for the collar
    [28, DW(TA_FREE, { base: [-50, -8], pel: [0, 0, 76], pitch: 36 }, { fL: A_L, fR: A_R }), DW(TB, { base: [50, 8], pel: [0, 0, 76], pitch: 36 }, { fL: [40, -14, 20], fR: B_R })],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [31, TA_TIED, null, { easeA: 'out' }],
    [34, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }],
  ],
  marks: { success: [[16, 'Lock'], [26, 'Mat'], [31, 'Back']], defense: [[15, 'Leg kicked back']] },
}));
