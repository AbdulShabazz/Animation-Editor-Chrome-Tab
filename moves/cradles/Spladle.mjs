// Spladle (right). Re-authored 2026-12-04 to Mr Shabazz's description and photo: "If Player A has a standing right leg hook,
// then the far left leg is the target. Player B should be standing with hands prone on the mat. Player A reaches across
// his back and grabs the leg ducking his head underneath with such force on Player B's back that he rolls forward
// ultimately stopped by Player A's body hitting the mat, ultimately a pinning position."
// (The earlier spladle, a counter to the single leg from SINGLE (A held), was replaced; "it's not a separate maneuver".)
//
// Start: SIDE_LEGS_RIDE (moves/br_legs/poses.mjs), the position of the Right Legs In Series: A rides across B's back from
// B's right side with the left leg laced in B's right leg (the hook is on from the first frame); B is flat.
// Setup: B posts both hands and comes up on the free (left) foot, hips high, the laced leg held up by the lace (one step);
// A comes up with him onto the right foot, the lace kept: the standing leg hook. A reaches across B's back and wraps both
// arms round the far (left) thigh, and ducks the head down past the far hip with the chest on B's back (boundary, 0.63 s).
// Success: A lifts the far thigh (B's last foot comes off the mat before his hips turn past it) and drives on the back;
// B tucks the head and rolls forward over the shoulders, the hands leaving the mat as the hips pass over them; A goes
// over with B's hips and hits the mat first on his right side in front of them, which stops the roll: B ends on the
// upper back with the hips against A's belly, the far knee pulled toward his left shoulder and the laced leg stretched
// along the mat (SPLADLE, moves/cradles/poses.mjs). A's grips seat on the hold's on the last key (reseat).
// Fail (the counter): B pulls the far knee down out of the arms and sits the hips down onto both knees before A can lift,
// pulling the laced leg out of the lace as it goes down; A, the reach and the hook gone, kneels at B's right side with the
// arm round the waist: the referee's position from the right (TOP_RIGHT_SIDE, moves/starts/poses.mjs).
// Steps: Success A 2, B 1; Fail A 1, B 2. Written key by key (calm: false): every key is a beat of the technique.
import { move, O } from '../../tools/dsl.mjs';
import { SL_A, SL_B } from '../br_legs/poses.mjs';
import { W } from '../br_peterson/poses.mjs';
import { TOP_RIGHT_SIDE } from '../starts/poses.mjs';
import { SPLADLE_HOLD_A as SH_A, SPLADLE_HOLD_B as SH_B } from './poses.mjs';

const [TR_A, TR_B] = TOP_RIGHT_SIDE;
// B's planted hands (as in the ride) and the free foot, pair space
const B_HL = [78, 30, 9], B_HR = [80, -32, 9], B_FL_UP = [8, 22, 14];
const A_FR_UP = [7.1, -47.7, 14];                                 // A's right foot, planted as he comes up (where TOP_RIGHT_SIDE has it)

// ---- setup: B comes up on the hands and the free (left) foot, A rises with him on the right foot, the left leg laced
const B_RISE = W(SL_B, { at: [24, 0, 34], pitch: 96, twist: -6, spine: 0, head: -18, hyaw: -10, whL: B_HL, whR: B_HR,
  legL: [[0, 24, 20], [-24, 24, 30]], fpL: -40, legR: [[2, -22, 18], [-26, -24, 44]] });
const B_UP = W(SL_B, { at: [27, 0, 58], pitch: 118, twist: -4, spine: 8, head: -4, hyaw: -6, whL: B_HL, whR: B_HR,
  wfL: B_FL_UP, fpL: 0, wfyL: 6, wnL: [32, 26, 38], legR: [[12, -20, 38], [-18, -26, 44]] });
const FAR_HIP = O('pelvis', [-2, 15, 6], { name: 'Right hand over the back to the far hip' }), NEAR_HIP = O('pelvis', [-4, -14, 4], { name: 'Left hand on the near hip' });
const A_RISE = W(SL_A, { at: [8, -28, 58], pitch: 72, spine: 10, head: -26 });
const A_UP = W(SL_A, { at: [8, -40, 88], yaw: 62, pitch: 76, spine: 18, head: -30, hyaw: -10, hR: FAR_HIP, hL: NEAR_HIP,
  wfR: A_FR_UP, fpR: 0, wfyR: -11, wkR: [0.3, -0.3, 1], legL: [[14, -6, 50], [0, -32, 38]] });
// the reach across the back: both arms round the far thigh (reachable from the chest on the back; the knee is not)
const FAR_THIGH = O('thigh_l', [3, 12, -12], { name: 'Left arm round the far thigh' });
const THIGH = O('thigh_l', [-4, 8, -6], { name: 'Right arm under the far thigh' });
const A_REACH = W(A_UP, { at: [12, -38, 87], yaw: 66, pitch: 82, spine: 26, head: -16, hyaw: 0, hL: FAR_THIGH, hR: THIGH, eR: [0.2, 0.6, 0.8] });
// boundary: the head ducked under the far hip, the chest on the back
const A_DUCK = W(A_REACH, { at: [14, -36, 86], yaw: 72, pitch: 86, spine: 40, head: 8, hyaw: 12 });
const B_SIT0 = W(B_UP, { at: [26, 0, 56], pitch: 116 });

// ---- defense: B withdraws the far leg and sits the hips down onto his base before A can lift; the hook is cleared
const B_SITS = W(B_UP, { at: [24, 0, 50], pitch: 100, spine: 2, head: -20, legL: [[24, 20, 6], [-12, 17, 11]], fpL: -75, wfyL: 0, legR: [[16, -20, 22], [-14, -22, 28]] });
const B_BASE = W(TR_B, { at: [22, 0, 48], head: -26 });
const A_EMPTY = W(A_DUCK, { at: [12, -36, 80], pitch: 84, spine: 26, head: -24, hyaw: 0, hL: O('spine_01', [2, 14, 2], { name: 'Left hand slips to the waist' }), hR: O('pelvis', [0, 14, 4], { name: 'Right hand on the far hip' }) });
const A_KNEEL = W(TR_A, { at: [-4, -22, 58], pitch: 66, head: -34, legL: [[-8, -16, 20], [-40, -24, 16]], fpL: -60 });

// ---- success: the far knee comes up, B goes over the head, A goes over the hips and hits the mat first
const B_TIP = W(B_UP, { at: [40, 0, 82], pitch: 142, spine: 26, head: 40, legL: [[44, 26, 50], [24, 32, 52]], fpL: -20, legR: [[34, -22, 62], [8, -28, 60]] });
const A_DRIVE = W(A_DUCK, { at: [26, -36, 102], yaw: 62, pitch: 80, spine: 36, head: 4, wfR: [12, -40, 32], legL: [[34, -8, 58], [22, -32, 58]] });
const B_OVER = W(B_UP, { at: [60, 0, 70], pitch: 186, spine: 30, head: 40, whL: [64, 34, 24], weL: [0.3, 1, 0], whR: [66, -34, 24], weR: [0.3, -1, 0],
  legL: [[46, 26, 56], [62, 36, 76]], fpL: 0, legR: [[58, -24, 106], [66, -30, 140]] });
const A_OVER = W(A_DUCK, { at: [72, -22, 96], yaw: 54, pitch: 126, twist: 20, spine: 26, head: -6, wfR: [40, -62, 52], fpR: 0, legL: [[76, -40, 80], [62, -30, 102]] });
const B_LAND = W(SH_B, { at: [76, 0, 46], pitch: 226, spine: 14, head: 20, legR: [[94, -26, 54], [116, -40, 42]] });
const B_MAT = W(SH_B, { at: [80, 0, 35], twist: -14 });
const A_LAND = W(SH_A, { at: [114, -20, 46], yaw: 114, pitch: 103, twist: 40 });

export default move({
  id: 'Spladle', name: 'Spladle', side: 'R', from: 'SIDE_LEGS_RIDE', to: 'SPLADLE', failTo: 'TOP_RIGHT_SIDE', actor: 'A', calm: false,
  setup: [
    [0, SL_A, SL_B],
    // B comes up on the hands and the free foot; A rises with him onto the right foot, the leg laced
    [5, null, B_RISE, { ease: 'out' }],
    [6, A_RISE, null],
    [11, A_UP, B_UP],
    // across the back to the far thigh, then the head ducked down past the far hip
    [15, A_REACH, null],
    [19, A_DUCK, B_SIT0],
  ],
  success: [
    // the far thigh comes up and A drives; B tucks the head between the hands
    [24, A_DRIVE, B_TIP],
    // B over the shoulders, the hands off the mat; A goes over with the hips
    [29, A_OVER, B_OVER],
    [34, A_LAND, B_LAND],
    // A on the mat; B's hips come down against him, the left shoulder still turned up off the mat
    [40, SH_A, B_MAT],
    // both settle into the hold (the grips seat on the hold's); B's shoulders flat for the last 0.4 s, as a clip that
    // leads into a ladder should end
    [49, SH_A, SH_B, { reseat: true }],
    [60, SH_A, SH_B],
  ],
  defense: [
    // B pulls the far knee down out of the arms and sits the hips down onto both knees; the laced leg comes out of the
    // lace as it goes down to its knee
    [24, null, B_SITS, { ease: 'out' }],
    [25, A_EMPTY, null],
    // A's lace is open: he kneels on the left knee at B's right side, the left arm round the waist, the right hand on the
    // near elbow (TOP_RIGHT_SIDE); B squares up on his base
    [31, A_KNEEL, B_BASE],
    [42, TR_A, TR_B, { ease: 'inout', reseat: true }],
    [60, TR_A, TR_B],
  ],
  marks: { success: [[24, 'Far knee'], [29, 'Over'], [40, 'Mat']], defense: [[24, 'Sit down'], [31, 'Hook cleared'], [42, 'Control']] },
});
