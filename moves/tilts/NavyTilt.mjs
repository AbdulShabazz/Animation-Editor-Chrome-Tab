// Navy tilt (right): from the top A chops the near arm, drops behind the hips to a navy ride (right arm through
// the crotch hooking the far thigh, left hand on the near wrist), then sits back to the hip and pulls B across the lap.
// Follow-through: B is tilted past 45 degrees onto the near shoulder and held. Defense: B posts the free hand wide,
// kicks the hooked leg straight back out of the hook, frees the wrist and builds the base again.
import { move, P, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { TH_A, TH_B, GRIP_WRIST, GRIP_THIGH, DW } from './poses.mjs';

// navy ride: A low behind B's hips, ear on the near hip, right knee between B's legs
const NV_A = DW(P({ base: [-44, 12], yaw: 12, pel: [0, 0, 41], pitch: 74, spine: 12, head: -36, hyaw: 30, hL: GRIP_WRIST, hR: GRIP_THIGH,
  fpL: -75, fpR: -75, kL: [1, 0.2, -0.8], kR: [1, -0.1, -0.8] }), { wfL: [-60, 32, 11], wfR: [-56, 2, 11] });
const B_HELD = D(OB, { pel: [-3, 2, 42], roll: -6, spine: 4, head: -40, hyaw: -25, hL: [2, 24, 20], hR: [62, -32, 8], fR: [-38, -22, 11] });

export default move({
  id: 'NavyTilt', name: 'Navy tilt', side: 'R', from: 'TOP', to: 'TILT_HOLD', failTo: 'TOP', actor: 'A',
  setup: [
    [0, OA, OB],
    // chop on the near elbow, chest down on the hips; B's arm buckles, B posts the far hand wider and looks away
    [3, D(OA, { pel: [-2, 0, 50], pitch: 66, spine: 20 }), null, { ease: 'out' }],
    [5, null, D(OB, { pel: [0, 2, 44], roll: -6, spine: 2, head: -34, hyaw: -20, hL: [40, 22, 10], hR: [64, -28, 8] })],
    // A slides behind the hips: wrist dragged to the hip, right arm through the crotch to the far thigh
    [8, NV_A, null],
    [10, null, B_HELD],
    // boundary: navy ride locked; B is pushing back up with the head high and the far knee wide
    [13, D(NV_A, { pel: [2, 0, 39], pitch: 76, spine: 16, head: -32 }), D(B_HELD, { pel: [-2, 1, 43], spine: 0, head: -44, hL: [3, 23, 22], hR: [62, -32, 8] })],
  ],
  success: [
    // A sits back to the left hip and shoots the right leg through; B's far knee is lifted and the weight tips toward A
    [17, DW(P({ base: [-41, 28], yaw: -15, pel: [0, 0, 30], pitch: 47, spine: 24, head: -18, hyaw: 15, hL: GRIP_WRIST, hR: GRIP_THIGH,
      fpL: -40, fpR: -20, kL: [0.6, 0.8, 0], kR: [0.7, -0.2, 0.7] }), { wfL: [-60, 32, 12], wfR: [-28, 0, 12] }), null, { ease: 'out' }],
    [18, null, DW(D(OB, { base: [14, 3], pel: [0, 0, 42], twist: -45, spine: 6, head: -20, hyaw: -10, kR: [-0.3, 0, -1] }),
      { whL: [24, 22, 26], whR: [56, -24, 12], wfL: [-14, 16, 11], wfR: [-28, -10, 30] })],   // whR a little closer: in reach after the shared key (2026-12-01)
    [23, DW(D(TH_A, { base: [-23, 39], yaw: -55, pel: [0, 0, 20], pitch: 22, spine: 28 }), { wfL: [-8, 14, 12], wfR: [-14, -14, 12] }), null],
    // B is on the side across the lap, the posting hand has left the mat
    [24, null, D(TH_B, { base: [4, 5], pel: [0, 0, 38], pitch: 83, twist: -92, spine: 10, head: 0, hyaw: 10, hL: [24, -16, 38], hR: [46, -24, 46],
      fL: [-58, -8, 14], fR: [-50, -12, 44] })],
    // A leans back with the pull: the back is fully exposed
    [29, D(TH_A, { pel: [-4, 0, 18], pitch: 2, spine: 24 }), null],
    [30, null, D(TH_B, { pel: [0, 0, 37], twist: -142, head: 0, hR: [44, -30, 40], fR: [-50, -14, 50] }), { ease: 'out' }],
    // B kicks and tries to turn back to the stomach; A squeezes the wrist and the thigh
    [36, null, D(TH_B, { twist: -116, spine: 8, head: 16, hR: [34, -14, 46] })],
    [37, D(TH_A, { pitch: 17, spine: 32 }), null],
    [44, TH_A, TH_B, { ease: 'out' }],
  ],
  defense: [
    // B kicks the hooked leg straight back and posts the free hand out wide
    [16, null, D(B_HELD, { pel: [2, 0, 44], spine: 0, head: -42, hyaw: -10, hL: [3, 23, 22], hR: [60, -38, 8], fR: [-66, -24, 12], fpR: -80, kR: [0.1, -0.1, -1] }), { ease: 'out' }],
    // the hook slides off the straight leg; A is left reaching
    [17, DW(D(NV_A, { pel: [0, 0, 41], pitch: 72, head: -34 }), { whR: [10, -6, 24], whL: [22, 27, 27] }), null],
    // B rips the wrist free and builds the base
    [21, null, D(OB, { pel: [4, -2, 47], spine: -4, head: -44, hL: [50, 22, 9], hR: [62, -34, 8], fR: [-60, -22, 12], kR: [0.3, -0.1, -1] })],
    // A comes back up to cover the hips
    [24, D(OA, { base: [-10, 20], pel: [0, 0, 50], pitch: 66, fL: [6, 30, 22], hL: O('upperarm_l', [4, 2, -14], { blendIn: 2 }) }), null],
    [27, null, D(OB, { pel: [2, 0, 46], hR: [62, -26, 8], fR: [-44, -18, 11], head: -36 })],
    [30, D(OA, { pel: [0, 0, 52] }), null],
    [36, OA, OB, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[17, 'Sit back'], [30, 'Back exposed']], defense: [[16, 'Leg kicked out'], [21, 'Wrist free']] },
});
