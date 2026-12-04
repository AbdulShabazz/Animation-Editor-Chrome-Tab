// Back heel trip, mat return (right): from the rear body lock B sinks and fights the hands; A steps the right foot
// behind B's right heel, sags and pulls B backward and down over it. B lands on the right hip and rolls on toward the
// belly without coming back up; A comes onto him and drives him flat onto the mat and rides (broken down).
// Defense: B lifts the foot and steps back over the block, drops the hips and peels the hands; A is back to the rear stance.
// Calmed 2026-12-03 (no turn-out to the knees after the landing: B and A no longer rise and drop again; one settle
// key into BROKEN, then hold). The setup and the first branch keys are unchanged: br_shots/BackHeelTripScrap uses them.
import { move, D, O } from '../../tools/dsl.mjs';
import { RA, RB, KA, KB } from '../../tools/poses_base.mjs';
import { W } from './poses.mjs';

const LOCK = { hL: RA.hL, hR: RA.hR };                 // the body lock, held until B is on the mat
const FIGHT = { hL: RB.hL, hR: RB.hR };                // B's hands on the locking arms
const PEEL = { hL: O('hand_l', [1, 2, 3], { name: 'Left hand peels the lock' }), hR: O('hand_r', [1, -2, 3], { name: 'Right hand peels the lock' }) };
const AL = [-1.6, 30.4, 14], AR = [-41.5, -5.6, 14];   // A's feet in the rear stance (pair space)
const BL = [30, 20, 14], BR = [4, -20, 14];            // B's feet

export default move({
  id: 'BackHeelTrip', name: 'Back heel trip, mat return', side: 'R', from: 'REAR', to: 'BROKEN', failTo: 'REAR', actor: 'A',
  share: { frame: 13, mode: 'avg', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, RA, RB],
    // B sinks the hips back into the lock and fights the hands; A squeezes and brings the right foot around
    [3, null, W({ base: [12, 0], pel: [0, 0, 75], pitch: 30, spine: 20, head: -26, ...FIGHT }, { fL: BL, fR: BR }), { ease: 'out' }],
    [5, W({ base: [-17, 6], yaw: -8, pel: [0, 0, 69], pitch: 32, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-30, -14, 22], fwL: 6, fwR: -10 }), null],
    [8, null, W({ base: [11, -1], pel: [0, 0, 73], pitch: 31, spine: 20, head: -24, ...PEEL }, { fL: BL, fR: BR })],
    [9, W({ base: [-18, 4], yaw: -12, pel: [0, 0, 68], pitch: 31, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-16, -26, 19], fwL: 6, fwR: 30 }), null],
    // boundary: the foot is planted across behind the heel and A starts to sit back
    [12, W({ base: [-19, 2], yaw: -14, pel: [0, 0, 66], pitch: 30, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-9, -26, 14], fwL: 6, fwR: 55 }),
      W({ base: [10, -2], pel: [0, 0, 72], pitch: 28, spine: 20, head: -22, ...PEEL }, { fL: BL, fR: BR }), { easeA: 'in' }],
  ],
  success: [
    // B is pulled back over the blocked heel: the toes come up and the arms go out for balance
    [16, W({ base: [-31, 6], yaw: -16, pel: [0, 0, 56], pitch: 22, spine: 16, head: -22, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-9, -26, 14], fwL: 6, fwR: 55 }),
      W({ base: [4, -8], pel: [0, 0, 69], pitch: -4, roll: 8, spine: 10, head: -30, fpR: 24 },
        { fL: [28, 18, 22], fR: BR, hL: [28, 32, 100], hR: [20, -42, 94] }), { ease: 'out' }],
    // A sits back with him: B drops between A's feet
    [20, W({ base: [-44, -2], yaw: -12, pel: [0, 0, 43], pitch: 32, spine: 18, head: -22, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-9, -26, 14], fwL: 6, fwR: 55 }),
      W({ base: [-5, -14], yaw: -4, pel: [0, 0, 40], pitch: -24, roll: 12, spine: 30, head: -4, fpL: 20, fpR: 30 },
        { fL: [36, 10, 48], fR: [26, -24, 34], hL: [14, 24, 84], hR: [-12, -50, 44] })],
    // B lands on the right hip and the posted hand
    [24, W({ base: [-50, -6], yaw: -8, pel: [0, 0, 43], pitch: 34, spine: 20, head: -26, hyaw: -20, hL: O('upperarm_l', [4, 4, -6]), hR: O('upperarm_r', [4, -4, -6]) },
      { fL: AL, fR: [-9, -26, 14], fwL: 6, fwR: 55 }),
      W({ base: [-8, -16], yaw: -4, pel: [0, 0, 22], pitch: -8, roll: 18, spine: 34, head: 0 },
        { fL: [38, 6, 14], fR: [34, -30, 14], hL: [20, 2, 52], hR: [-2, -56, 9], kL: [0.4, 0.2, 0.9], kR: [0.5, -0.3, 0.8] }), { easeB: 'in' }],
    // B rolls on from the hip toward the belly, staying down, the legs swinging round; A comes onto him, chest on the back,
    // and drives him forward
    [30, W({ base: [-30, 6], yaw: -10, pel: [0, 0, 44], pitch: 60, spine: 18, head: -34, hL: O('lowerarm_l', [2, 0, 6]), hR: O('spine_01', [6, -12, -4]), fpR: -65 },
      { fL: [-6, 36, 14], fR: [-56, -14, 12], fwL: 0, fwR: -10, kR: [0.9, -0.1, -0.6] }),
      W({ base: [4, -10], yaw: 4, pel: [0, 0, 23], pitch: 60, roll: 20, spine: 14, head: -18, fpL: -70, fpR: -70 },
        { fL: [-26, 8, 18], fR: [-28, -24, 18], hL: [44, 8, 15], hR: [44, -30, 9], kL: [0.9, 0.3, -0.5], kR: [0.9, -0.2, -0.5] })],
    // flat: one settle key into the ride, then hold
    [37, KA, KB, { ease: 'out' }],
    [44, KA, KB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B picks the foot up over the block, drops the hips and gets both hands on the lock
    [15, W({ base: [-21, 2], yaw: -14, pel: [0, 0, 63], pitch: 28, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-9, -26, 14], fwL: 6, fwR: 55 }),
      W({ base: [9, -1], pel: [0, 0, 70], pitch: 36, spine: 22, head: -24, ...PEEL },
        { fL: BL, fR: [8, -36, 40], kR: [0.8, -0.5, 0.4] }), { easeB: 'out' }],
    // the foot comes down wide, outside the block: the heel is free and the hips are low
    [20, W({ base: [-22, 2], yaw: -12, pel: [0, 0, 60], pitch: 36, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-9, -26, 14], fwL: 6, fwR: 55 }),
      W({ base: [8, -8], pel: [0, 0, 60], pitch: 44, spine: 22, head: -26, ...PEEL },
        { fL: BL, fR: [0, -50, 14], fwR: -24 })],
    // nothing to trip over: A has to bring the foot back and re-set; B steps the base back under him
    [27, W({ base: [-20, 6], yaw: -8, pel: [0, 0, 68], pitch: 33, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-30, -16, 22], fwL: 6, fwR: 0 }),
      W({ base: [10, -5], pel: [0, 0, 66], pitch: 38, spine: 22, head: -22, ...PEEL },
        { fL: BL, fR: [0, -50, 14], fwR: -24 })],
    [33, W({ base: [-18, 8], yaw: -6, pel: [0, 0, 70], pitch: 34, spine: 18, head: -24, hyaw: -25, ...LOCK }, { fL: AL, fR: AR }),
      W({ base: [12, -1], pel: [0, 0, 76], pitch: 28, spine: 20, head: -22, ...PEEL }, { fL: BL, fR: [2, -36, 24] })],
    [38, RA, RB, { ease: 'out' }],
  ],
  marks: { success: [[16, 'Heel blocked'], [24, 'Hip on the mat']], defense: [[15, 'Step over']] },
});
