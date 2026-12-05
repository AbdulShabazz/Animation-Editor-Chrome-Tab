// Reverse tilt (right): riding the broken-down B, A fakes a tilt toward himself by hauling the far shoulder up; B slams
// that shoulder back to the mat and reaches wide. A goes with the reaction: lifts the near hip, steps over the legs and
// rolls under on the far side. Follow-through: B is turned over the far shoulder across A's lap, tilt hold on the
// reverse side, held. Defense: B stays flat with the arms and legs out wide; nothing lifts and A settles back to the ride.
// Calmed 2026-12-03 (no lean back and squeeze and no kick back toward the stomach after the exposure; one settle key into
// BROKEN in the Defense; see CALM of tools/dsl.mjs). The fake stays: it is the reaction the technique uses (setup mark 'Fake').
import { move, D, O, mirror } from '../../tools/dsl.mjs';
import { KA, KB } from '../../tools/poses_base.mjs';
import { TH_A_REV, TH_B_REV, GRIP_WRIST_REV, GRIP_THIGH_REV, DW, SIT_A, LAP_A, ROLL_B2 } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const FAR_ARM = O('upperarm_r', [-4, -6, 8]);                                   // the ride's right hand, over the far shoulder
const HIP_LIFT = O('thigh_l', [0, 6, -6], { name: 'Left hand under the near hip' });
const REV = { hL: GRIP_THIGH_REV, hR: GRIP_WRIST_REV };
// A across B's hips, right leg stepped over to the far side
const OVER_A = DW(D(KA, { base: [4, 2], yaw: 6, pel: [0, 0, 37], pitch: 78, spine: 12, head: -36, hyaw: 20, hL: HIP_LIFT, hR: FAR_ARM, kR: [0.4, -0.8, -0.6] }),
  { wfL: [-44, 44, 12], wfR: [-48, -36, 12] });

export default liftToes(move({
  id: 'ReverseTilt', name: 'Reverse tilt', side: 'R', from: 'BROKEN', to: 'TILT_HOLD_REV', failTo: 'BROKEN', actor: 'A',
  share: { frame: 14, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, KA, KB],
    // the fake: A sits back toward his own side and hauls the far shoulder up
    // (start, 2026-12-04: on frame 4, a frame later than first written: A's head left frame 0 at up to 6 cm a frame)
    [4, DW(D(KA, { base: [-4, 25], pel: [0, 0, 42], pitch: 64, spine: 14, head: -36, kR: [0.8, 0.3, -0.8] }), { wfL: [-46, 64, 12], wfR: [-60, 33, 12] }), null, { ease: 'out' }],
    [5, null, D(KB, { pel: [0, 2, 21], twist: -25, spine: -4, head: -24, hyaw: 25, hL: [58, 32, 9], hR: [50, -24, 18] })],
    // B slams the far shoulder back down, reaches wide and kicks the far leg out: the near side goes light
    [8, null, D(KB, { pel: [0, -3, 15], twist: 9, head: -18, hyaw: -20, hL: [52, 22, 10], hR: [58, -40, 9], fR: [-72, -28, 12] }), { ease: 'out' }],
    // A goes with it: chest across the back, left hand under the near hip, right leg lifting over B's legs
    // (blendIn 5: the hand takes the hip over the same frames as before the fake moved to frame 4)
    [9, DW(D(KA, { base: [2, 9], yaw: -2, pel: [0, 0, 39], pitch: 76, hL: { ...HIP_LIFT, blendIn: 5 }, hR: FAR_ARM }), { wfL: [-46, 52, 12], wfR: [-56, 2, 26] }), null],
    // boundary: A straddles the hips with the near hip in hand; B feels the lift and spreads
    [13, OVER_A, D(KB, { pel: [0, -2, 17], twist: 12, head: -22, hyaw: -25, hL: [50, 22, 10], hR: [56, -38, 9], fR: [-72, -28, 12] })],
  ],
  success: [
    // A drops to the right hip on the far side and steps the left leg through; the near hip is driven over the top
    [17, D(mirror(SIT_A), { base: [-10, -32], hL: HIP_LIFT, hR: FAR_ARM }), null, { ease: 'out' }],
    [18, null, DW(D(KB, { base: [16, -2], pel: [0, 0, 27], pitch: 86, twist: 46, spine: 6, head: -24, hyaw: 30, kL: [0.4, 0.3, -1], kR: [0.2, -0.3, -1] }),
      { whL: [70, 24, 10], whR: [54, -24, 14], wfL: [-48, 16, 22], wfR: [-52, -24, 12] })],
    // A's lap is under B; the right hand slides down the far arm to the wrist, the left arm hooks the top thigh
    [23, D(mirror(LAP_A), REV), null],
    [24, null, mirror(ROLL_B2)],
    // the back is exposed in the reverse tilt hold, which is held
    [30, TH_A_REV, TH_B_REV, { ease: 'out' }],
    [44, TH_A_REV, TH_B_REV, { ease: 'out' }],
  ],
  defense: [
    // B stays flat: arms and legs out wide, hips heavy on the mat
    [16, null, D(KB, { pel: [0, 0, 14], twist: 0, spine: -4, head: -8, hL: [50, 40, 9], hR: [50, -42, 9], fL: [-70, 30, 12], fR: [-70, -32, 12] }), { ease: 'out' }],
    // the lift moves nothing; A strains, then gives it up
    [18, D(OVER_A, { pel: [-2, 0, 41], pitch: 72, spine: 18, head: -30 }), null],
    [22, DW(D(KA, { base: [2, 9], yaw: -2, pel: [0, 0, 39], pitch: 76, hL: [44, 18, 16], hR: FAR_ARM }), { wfL: [-46, 52, 12], wfR: [-56, 2, 26] }), null],
    // both settle into the ride and hold it
    [27, KA, KB, { ease: 'inout' }],
    [33, KA, KB, { ease: 'out' }],
  ],
  marks: { setup: [[3, 'Fake'], [9, 'Reverse']], success: [[17, 'Roll under'], [30, 'Back exposed']], defense: [[16, 'Flat and wide']] },
}));
