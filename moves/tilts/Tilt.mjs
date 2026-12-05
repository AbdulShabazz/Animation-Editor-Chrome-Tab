// Two-on-one tilt (right): from the top A chops the near arm and breaks B to the elbow, locks both hands on the near
// wrist under the body (right arm around the waist), steps the right leg through and sits to the hip.
// Follow-through: B is rolled toward A across the thighs with the wrist trapped on the stomach, into the tilt hold, and held.
// Defense: B pulls the wrist back to the ribs with the elbow in, posts the far hand and builds the base again; both settle
// into the ride.
// Calmed 2026-12-03 (no lean back and squeeze and no kick back toward the stomach after the exposure; one settle key in
// the Defense; B's knees no longer slide back in the setup and walk back under in the Defense; see CALM of tools/dsl.mjs).
// TiltLate.mjs shares the setup and the first keys after the boundary, and TILT_END of moves/br_holdfall/poses.mjs measures
// the grips of the last frame (wrist from frame 9, thigh from 23): B's upper body and the keys from frame 17 on stay as written.
import { move, P, D, O } from '../../tools/dsl.mjs';
import { OA, OB, BREAK_A, BREAK_B } from '../../tools/poses_base.mjs';
import { TH_A, TH_B, GRIP_WRIST, GRIP_THIGH, DW } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const GRIP_WRIST_R = O('hand_l', [-3, -3, 0], { name: 'Right hand on the near wrist (around the waist)' });
// two-on-one from the side: chest on the back, both hands on the wrist under the belly
const T2_A = DW(P({ base: [-10, 19], yaw: -12, pel: [0, 0, 45], pitch: 73, spine: 14, head: -46, hyaw: 25, hL: GRIP_WRIST, hR: GRIP_WRIST_R,
  eR: [0.2, -1, -0.4], fpL: -40, fpR: -70, kL: [1, 0.3, -0.6], kR: [1, 0, -0.8] }), { wfL: [-26, 49, 13], wfR: [-58, 20, 12] });
// B's knees stay where the ride had them (TOP): no slide back as he is broken down, no walk back under in the Defense
const KNEES = { fL: OB.fL, fR: OB.fR };
const T2_B = D(BREAK_B, { ...KNEES, pel: [0, 0, 34], pitch: 88, roll: -8, spine: 0, head: -30, hyaw: -25, hL: [18, 6, 16], hR: [60, -30, 8] });

export default liftToes(move({
  id: 'Tilt', name: 'Two-on-one tilt', side: 'R', from: 'TOP', to: 'TILT_HOLD', failTo: 'TOP', actor: 'A',
  start: { B: false },   // B keeps the written start: the wrist grip of A takes its offset on B's first frames, and the end of the Success must stay where it is (2026-12-04)
  setup: [
    [0, OA, OB],
    // chop and drive: B drops to the near elbow, posts the far hand and turns the head away
    // (start, 2026-12-04: A starts slower from rest and makes it up by this key; written 'out', his feet left frame 0
    // at up to 7 cm a frame)
    [4, DW(D(BREAK_A, { pel: [0, 0, 50], pitch: 68 }), { wfL: [-26, 49, 13], wfR: [-58, 20, 12] }), null, { ease: [0.55, 0, 0.65, 1] }],
    [6, null, D(BREAK_B, { ...KNEES, pel: [0, 0, 38], pitch: 87, roll: -8, head: -26, hyaw: -15, hL: [40, 18, 10], hR: [62, -28, 8] })],
    // both hands find the near wrist under the body
    [9, T2_A, null],
    // (start, 2026-12-04: B leaves frame 0 from rest. The key on frame 6 is thinned out, so this timing runs from frame 0;
    // it meets the linear timing on frame 9 (0.9 of the way at 0.9 of the time), where A's wrist grip takes its offset,
    // so the end of the Success stays where it is)
    [10, null, T2_B, { ease: [0.3, 0, 0.6, 0.6279] }],
    // boundary: two-on-one locked; B lifts the hips and the head, trying to drag the elbow back in
    [13, D(T2_A, { pel: [0, 0, 46], pitch: 72, spine: 18 }), D(T2_B, { pel: [1, 0, 38], pitch: 86, head: -40, hyaw: -20, hL: [20, 7, 17], hR: [60, -32, 8] })],
  ],
  success: [
    // A steps the right leg through under the hips and sits; the trapped wrist pulls B's near shoulder under
    [17, DW(P({ base: [-13, 33], yaw: -38, pel: [0, 0, 32], pitch: 54, spine: 24, head: -24, hyaw: 10, hL: GRIP_WRIST, hR: GRIP_WRIST_R,
      eR: [0, -0.7, 0.7], fpL: -40, fpR: -20, kL: [0.5, 0.9, 0], kR: [0.6, -0.3, 0.7] }), { wfL: [-22, 56, 12], wfR: [-20, 2, 12] }), null, { ease: 'out' }],
    [18, null, DW(D(T2_B, { base: [16, 2], pel: [0, 0, 36], pitch: 86, roll: 0, twist: -40, spine: 6, head: -24, hyaw: -30, kR: [0.4, -0.3, -1] }),
      { whL: [26, 8, 21], whR: [68, -24, 10], wfL: [-30, 18, 11], wfR: [-26, -18, 14] })],
    [23, DW(D(TH_A, { base: [-14, 39], yaw: -62, pel: [0, 0, 20], pitch: 24, spine: 28 }), { wfL: [0, 10, 12], wfR: [-14, -14, 12] }), null],
    // B is on the side across the thighs, the far hand has lost the mat; A's right hand leaves the wrist for the far thigh
    [24, null, D(TH_B, { base: [6, 4], pel: [0, 0, 38], pitch: 83, twist: -92, spine: 10, head: 0, hyaw: 10, hL: [24, -16, 38], hR: [48, -22, 46],
      fL: [-58, -8, 14], fR: [-52, -2, 30] })],
    // A sits back and pulls the wrist across: B's back is exposed in the tilt hold, which is held
    [30, TH_A, TH_B, { ease: 'out' }],
    [44, TH_A, TH_B, { ease: 'out' }],
  ],
  defense: [
    // B rips the elbow back to the ribs and lifts the hips; the lock under the body comes apart
    [16, null, D(T2_B, { pel: [-3, 0, 42], pitch: 85, roll: -2, head: -44, hyaw: -10, hL: [36, 16, 22], hR: [62, -28, 8] }), { ease: 'out' }],
    [17, D(T2_A, { pel: [-3, 0, 49], pitch: 69, hL: O('lowerarm_l', [2, 0, 4]), hR: O('spine_01', [4, -12, -6]), eR: null }), null],
    // B posts the near hand again
    [22, null, D(OB, { pel: [-2, 0, 45], pitch: 85, head: -42, hL: [56, 22, 8], hR: [62, -26, 8] })],
    [24, DW(D(OA, { base: [-10, 18], pel: [0, 0, 50], pitch: 66, hL: O('lowerarm_l', [2, 0, 4]) }), { wfL: [-8, 49, 20] }), null],
    // both settle into the ride and hold it
    [30, OA, OB, { ease: 'out' }],
    [35, OA, OB, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[17, 'Step through'], [30, 'Back exposed']], defense: [[16, 'Elbow in'], [22, 'Base']] },
}));
