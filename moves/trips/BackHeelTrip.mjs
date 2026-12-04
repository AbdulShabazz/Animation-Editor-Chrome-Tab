// Back heel trip, mat return (right): from the rear body lock B sinks and fights the hands; A steps the right foot
// behind B's right heel. Success (Mr Shabazz, 2026-12-04: "A blocks the right heel and pulls B's weight onto it. B spins
// falls over the heel onto his hands. A follows him down and they settle together into the ride"; B ends "facing the
// opposite direction"): A sits back with the lock and pulls B's weight onto the blocked heel; B goes back over it, spinning
// to his left as he falls, and lands on his hands facing A's corner; A pivots on the blocking foot, swings round to B's left
// side and drops his knees beside him, and they settle into the ride turned 180 degrees about the mat centre. B turns to
// his left because the turned ride has A on B's left side: turning to the right would bring A round on B's right side.
// Defense: B lifts the foot and steps back over the block, drops the hips and peels the hands; A is back to the rear stance.
// Calmed 2026-12-03 (one settle key into the end, then hold). The setup is unchanged: br_shots/BackHeelTripScrap uses it.
import { move, D, O, rot180 } from '../../tools/dsl.mjs';
import { RA, RB, KA, KB } from '../../tools/poses_base.mjs';
import { W } from './poses.mjs';

const LOCK = { hL: RA.hL, hR: RA.hR };                 // the body lock (Success: held through the pull onto the heel)
const FIGHT = { hL: RB.hL, hR: RB.hR };                // B's hands on the locking arms
const PEEL = { hL: O('hand_l', [1, 2, 3], { name: 'Left hand peels the lock' }), hR: O('hand_r', [1, -2, 3], { name: 'Right hand peels the lock' }) };
const AL = [-1.6, 30.4, 14], AR = [-41.5, -5.6, 14];   // A's feet in the rear stance (pair space)
const BL = [30, 20, 14], BR = [4, -20, 14];            // B's feet
const HEEL = BR;                                       // B's right heel, blocked by A's right foot
const KAT = rot180(KA), KBT = rot180(KB);              // BROKEN turned 180 degrees about the mat centre: B's head toward A's corner

export default move({
  id: 'BackHeelTrip', name: 'Back heel trip, mat return', side: 'R', from: 'REAR', to: 'BROKEN_TURNED', failTo: 'REAR', actor: 'A',
  // to: the ride turned 180 degrees about the mat centre ([rot180(KA), rot180(KB)]); the game turns the pair at the seam into the next clip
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
    // A sits back and pulls B's weight onto the blocked right heel: B's toes come up and the left foot goes light; A pivots
    // on the blocking foot and swings the left foot back round behind it, out of B's way
    [16, W({ base: [-25, -16], yaw: 14, pel: [0, 0, 58], pitch: 16, spine: 12, head: -30, hyaw: -40, ...LOCK },
      { fL: [-32, -4, 28], fR: [-9, -26, 14], fwR: 70 }),
      W({ base: [6, -4], yaw: 10, pel: [0, 0, 68], pitch: 10, spine: 10, head: -20, fpR: 25, ...PEEL },
        { fL: [26, 16, 26], fR: HEEL, fwL: 12, fwR: -12 }), { ease: 'out' }],
    // B goes back over the heel and spins to his left as he falls, the left hand reaching for the mat; A lets go and turns
    // with him at his back
    [20, W({ base: [-22, -36], yaw: 80, pel: [0, 0, 56], pitch: 20, spine: 14, head: -22, hL: O('spine_01', [-2, -8, 4]), hR: O('pelvis', [6, -8, 0]) },
      { fL: [-34, -40, 14], fR: [-9, -26, 14], fwL: 70, fwR: 100, kR: [1, 0.2, -0.2] }),
      W({ base: [-8, 2], yaw: 0, pel: [0, 0, 46], pitch: -40, twist: 80, spine: 16, head: -15 },
        { fL: [20, 4, 26], fR: [4, -20, 15], fwR: -12, hL: [-62, -6, 28], hR: [-34, 26, 60] })],
    // B rolls over onto his front, the hands going to the mat and the legs coming down behind him
    [22, null, W({ base: [-8, 2], yaw: 0, pel: [0, 0, 40], pitch: -62, twist: 135, spine: 10, head: -16, fpL: -45, fpR: -45 },
        { fL: [46, -6, 18], fR: [44, 12, 26], fwL: -78, fwR: -102, hL: [-72, -22, 18], hR: [-60, 20, 34] })],
    // B lands on the hands facing A's corner, the knees down behind him; A comes over his left side
    [24, W({ base: [-10, -34], yaw: 120, pel: [0, 0, 54], pitch: 45, spine: 16, head: -30,
      hL: O('upperarm_l', [4, -4, 6]), hR: O('spine_02', [0, 14, 6]) },
      { fL: [-34, -40, 14], fR: [-9, -26, 14], fwL: 70, fwR: 130, kL: [-0.3, -1, 0.2], kR: [-0.3, -1, 0.2] }),
      W({ base: [-8, 0], yaw: 180, pel: [0, 0, 34], pitch: 80, spine: 6, head: -16, fpL: -85, fpR: -85, kL: KB.kL, kR: KB.kR, eL: KB.eL, eR: KB.eR },
        { fL: [52, -20, 12], fR: [52, 20, 12], hL: [-82, -30, 9], hR: [-82, 30, 9] }), { ease: 'in' }],
    // A drops his knees beside him and his weight takes B flat: they settle together into the ride, turned (one settle key), then hold
    [32, KAT, KBT, { ease: 'inout' }],
    [44, KAT, KBT, { ease: 'hold', reseat: true }],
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
  footLock: { S: [['A', 'foot_l', 20, 24]] },   // A's left foot, planted behind him while B goes down (tools/branch.mjs export pins it)
  marks: { success: [[16, 'Heel blocked'], [20, 'Spin'], [24, 'Hands on the mat']], defense: [[15, 'Step over']] },
});
