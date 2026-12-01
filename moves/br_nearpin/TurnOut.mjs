// Turn out (right), performed by the wrestler on the back (A). B lies across the chest from A's right side.
// Setup: A's near (right) hand finds B's hip, the far foot is planted, the arm straightens and holds B's hips off while
// A's own hips walk away and start to turn.
// Success: A turns away from B over the far shoulder onto the stomach, lets the post go as the back comes round, gets
// the elbows under and builds the base. B's chest slides onto the back; he follows round behind into the ride (TOP).
// Defense: B follows the hips at once (the post has nothing to hold), reaches over the chest, hooks the far arm and
// pulls the shoulders back to the mat (NEARFALL, A on the back).
import { move, D, O } from '../../tools/dsl.mjs';
import { NF_A, NF_B, DOWN_A, RIDE_B, M, step, LEGS, legsMirror, ride, KNEES, B_FL0, B_FR0, B_FL1, B_FR1, B_FL2, B_FR2, NECK, HIP, WAIST, NEAR_ARM } from './poses.mjs';

const POST = O('thigh_l', [0, 10, -4], { name: 'Right hand posted on the hip' });
const HOOK = O('upperarm_l', [-4, 4, 6], { name: 'Left arm hooking the far arm' }), E_HOOK = [-0.4, -0.2, 1];   // elbow high, clear of A's face
const NEAR_HIP = HIP([2, -8, 8], 'Right hand pulling the near hip back');
const THIGH = off => O('thigh_r', off, { name: 'Right hand back on the thigh' });   // re-placed until the hold's own grip on the last key
const E_POST = [0.2, 0.4, -1];                                               // the posting elbow stays under B, toward the mat
const TIGHT = { hL: [46, 24, 9], eL: [-1, 0.5, 0.2], hR: [46, -24, 9], eR: [-1, -0.5, 0.2] };
const POSTED = { hL: [62, 22, 8], hR: [62, -22, 8], eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1] };
// A's feet on the mat (pair space)
const A_FL = [36, 27, 14], A_FR = [44, -22, 14], A_FL0 = [44, 20, 14];
// B's toes after the hips are pushed off, and after he has followed A's hips (defense)
const HIPS = { fL: [-58, -120, 12], fR: [-6, -120, 12] };
const OFF = { fL: [-62, -125, 12], fR: [-10, -125, 12] };
// A's legs turning away: the mirror images of the legs that turn toward B
const AWAY = { over: legsMirror(LEGS.over), side: legsMirror(LEGS.side),
  tilt: legsMirror({ fL: [-66, 2, 18], fyL: 70, fpL: -55, kL: [0.3, 0.9, -0.1], fR: [-68, -22, 13], fyR: 50, fpR: -60, kR: [0.3, 1, -0.2] }) };

// boundary: the arm is straight on the hip, A's hips have walked away and started to turn, the far hand reaches for the mat
const A_POST = M(NF_A, { base: [0, 6], yaw: 185, pel: [0, 0, 18], pitch: 86, twist: 205, spine: -6, head: 0, hyaw: 30, hR: POST, eR: E_POST, hL: [50, -48, 12],
  kL: [-0.2, -0.7, 0.7], kR: [-0.2, 0.2, 1] }, { fL: A_FL, fR: A_FR });
const B_OFF = M(NF_B, { base: [-36, -66], pel: [0, 0, 31], pitch: 77, head: -22 }, OFF);

export default move({
  id: 'TurnOut', name: 'Turn out', side: 'R', from: 'NEARFALL (A bottom)', to: 'TOP (A bottom)', failTo: 'NEARFALL (A bottom)', actor: 'A',
  // A is the wrestler on the back. Success: criteria until A turns past 45 degrees over the far shoulder; Fail: the
  // shoulders are pulled back, inside the criteria to the end
  // (down, measured on the export: the first frames, and in the Fail the last 0.25 to 0.3 s)
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 23]] }, F: { criteria: [[0, 70]] } },
  setup: [
    [0, NF_A, NF_B],
    // the near hand goes down between the bodies to the hip; the hips already turn away (the near shoulder comes off the mat)
    [4, D(NF_A, { twist: 187, head: 0, hyaw: 10, hR: [40, 44, 22] }), null, { ease: 'out' }],
    [6, null, D(NF_B, { pel: [1, 0, 29], pitch: 77, head: -26 })],
    [7, M(NF_A, { twist: 188, hyaw: 15, hR: POST, eR: E_POST }, { fL: step(A_FL0, A_FL), fR: A_FR }), null],
    [11, M(NF_A, { pel: [0, 0, 17], twist: 188, hyaw: 20, hR: POST, eR: E_POST, hL: [56, -40, 20] }, { fL: A_FL, fR: A_FR }), null],
    // B sinks; the straight arm holds his hips off and they slide back
    [12, null, D(NF_B, { pel: [1, 0, 28], pitch: 76, head: -24 })],
    [15, M(NF_A, { base: [0, 3], yaw: 183, pel: [0, 0, 17], twist: 190, spine: -4, head: 0, hyaw: 25, hR: POST, eR: E_POST, hL: [52, -46, 16] }, { fL: A_FL, fR: A_FR }), null],
    [16, null, M(NF_B, { base: [-36, -65], pel: [0, 0, 30], pitch: 77, head: -24 }, { fL: step(B_FL0, OFF.fL, 5), fR: B_FR0 })],
    // boundary
    [20, A_POST, B_OFF, { easeA: 'in' }],
  ],
  success: [
    // A turns away over the far shoulder; the post keeps B's hips from following
    [24, M(A_POST, { base: [-3, 4], yaw: 186, pel: [0, 0, 19], twist: 232, spine: 0, head: -4, hyaw: 20, hL: [56, -30, 9], eL: [-0.6, -1, 0.1], ...AWAY.over }),
    // B's chest is carried up by the shoulder that comes round
         M(NF_B, { base: [-34, -66], yaw: 92, pel: [0, 0, 39], pitch: 71, head: -24, hL: NECK([-6, 2, 8]), hR: HIP([2, -2, 14]) }, OFF), { ease: 'out' }],
    // on the left side with the back to B: the post lets go, the top arm comes over
    [28, D(A_POST, { base: [-10, 7], yaw: 184, pel: [0, 0, 20], twist: 270, spine: 6, head: 0, hyaw: 0, hR: [50, 4, 30], eR: [-1, 0.6, 0.4], hL: [58, -14, 8], eL: [-1, -0.2, 0], ...AWAY.side }), null],
    [31, null, ride(0.15, { pel: [0, 0, 40], pitch: 72, hL: NECK([-4, -4, 10]), hR: HIP([2, 4, 16]) }, { fL: OFF.fL, fR: step(OFF.fR, B_FR1) })],
    [33, D(A_POST, { base: [-15, 5], yaw: 183, pel: [0, 0, 19], pitch: 87, twist: 315, spine: 2, head: -8, hyaw: 0, hR: [52, -26, 9], eR: [-0.6, -1, 0.2], hL: [52, 6, 9], eL: [-1, 0.2, 0.1], ...AWAY.tilt }), null],
    [36, null, ride(0.3, { pel: [0, 0, 37], pitch: 74, hL: NECK([0, -6, 10]), hR: HIP([0, 8, 14]) }, { fL: step(OFF.fL, B_FL1), fR: B_FR1 })],
    // belly down, elbows in
    [39, D(DOWN_A, { base: [-20, 2], yaw: 181, pel: [0, 0, 18], pitch: 88, twist: -10, spine: -4, head: -14, ...TIGHT, ...KNEES[0] }), null],
    [41, null, ride(0.45, { pel: [0, 0, 35], pitch: 76, hL: NEAR_ARM([-2, -4, 6]), hR: WAIST([-2, 13, 6]) }, { fL: B_FL1, fR: B_FR1 })],
    // the knees come under and the hips rise with B on them
    [47, D(DOWN_A, { pel: [0, 0, 33], pitch: 90, roll: -8, spine: -2, head: -20, hL: [56, 24, 8], eL: [-0.6, 0.6, 0.1], hR: [50, -24, 8], eR: [-0.8, -0.6, 0.2], ...KNEES[1] }),
         ride(0.62, { pel: [0, 0, 41], pitch: 72, hL: NEAR_ARM([-2, -4, 4]), hR: WAIST([-4, 14, 2]) }, { fL: step(B_FL1, B_FL2), fR: B_FR1 })],
    [53, null, ride(0.8, { pel: [0, 0, 46], pitch: 69, fpR: -65, kR: [0.6, -0.4, -0.7], hL: NEAR_ARM([-2, -4, 0]), hR: WAIST([-6, 13, -2]) }, { fL: B_FL2, fR: B_FR1 })],
    [55, D(DOWN_A, { pel: [0, 0, 39], pitch: 88, roll: 4, head: -24, ...POSTED, ...KNEES[2] }), null],
    [59, null, ride(0.92, { pel: [0, 0, 49], pitch: 66, fpR: -60, hL: NEAR_ARM([-3, -3, -5]), hR: WAIST([-7, 13, -4]) }, { fL: B_FL2, fR: step(B_FR1, B_FR2, 7) })],
    [63, D(DOWN_A, { pel: [-1, 0, 44], pitch: 82, head: -22, ...POSTED, ...KNEES[3] }), null],
    [65, null, D(RIDE_B, { pel: [-1, 0, 52], pitch: 63, head: -34, hL: NEAR_ARM([-4, -2, -11]), hR: WAIST([-8, 13, -6]) })],
    [74, DOWN_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    // B follows the hips: the chest comes across and the left arm reaches over for the far arm
    [23, null, M(NF_B, { base: [-33, -64], pel: [8, 0, 33], pitch: 76, head: -24, hL: HOOK, eL: E_HOOK, hR: NEAR_HIP }, { fL: step(OFF.fL, HIPS.fL, 5), fR: OFF.fR }), { ease: 'out' }],
    // A keeps turning; the post folds because the hip is on top of it
    [24, M(A_POST, { base: [-2, 7], pel: [0, 0, 19], twist: 217, hyaw: 24, hL: [54, -36, 9] }, { fL: A_FL, fR: A_FR }), null],
    [28, null, M(NF_B, { base: [-32, -62], pel: [10, 0, 33], pitch: 75, head: -24, hL: HOOK, eL: E_HOOK, hR: NEAR_HIP }, { fL: HIPS.fL, fR: step(OFF.fR, HIPS.fR, 5) })],
    // the far arm is hooked and lifted: the shoulders come back
    [30, M(A_POST, { base: [-1, 6], pel: [0, 0, 19], twist: 212, hyaw: 10, hL: [50, -30, 24] }, { fL: A_FL, fR: A_FR }), null],
    [34, null, M(NF_B, { base: [-32, -62], pel: [7, 0, 32], pitch: 76, head: -24, hL: HOOK, eL: E_HOOK, hR: NEAR_HIP }, HIPS)],
    [36, M(NF_A, { base: [0, 4], yaw: 183, pel: [0, 0, 17], twist: 198, spine: -4, head: 0, hyaw: 0, hR: [44, 38, 14], eR: [0.2, 1, -0.3], hL: [50, -30, 30] }, { fL: A_FL, fR: A_FR }), null],
    [40, null, M(NF_B, { base: [-33, -62], pel: [4, 0, 32], pitch: 76, head: -24, hL: HOOK, eL: E_HOOK, hR: NEAR_HIP }, HIPS)],
    // nearly flat again
    [43, M(NF_A, { base: [0, 1], yaw: 181, pel: [0, 0, 15], twist: 186, spine: -2, head: 6, hR: [48, 36, 22], eR: [0.2, 1, -0.3], hL: [52, -34, 28] }, { fL: A_FL, fR: A_FR }), null, { ease: 'out' }],
    [47, null, M(NF_B, { base: [-35, -62], pel: [1, 0, 29], pitch: 76, head: -24, hL: HOOK, eL: E_HOOK, hR: THIGH([12, 9, 6]) }, { fL: step(HIPS.fL, B_FL0, 5), fR: HIPS.fR })],
    // A pushes under the armpit, bucks and turns away once more; B lets the hooked arm go and takes the head again, and A is flat only at the end
    [51, M(NF_A, { pel: [0, 0, 18], pitch: 85, twist: 189, spine: -8, head: -4, hR: [50, 34, 28], hL: [54, -40, 24] }, { fL: step(A_FL, A_FL0, 6), fR: A_FR }), null],
    [54, null, M(NF_B, { base: [-35, -62], pel: [1, 0, 30], pitch: 77, head: -26, hL: NECK([-6, 6, 2]), hR: THIGH([12, 10, 5]) }, { fL: B_FL0, fR: step(HIPS.fR, B_FR0, 5) })],
    [58, D(NF_A, { pel: [0, 0, 15], twist: 187, spine: -2, head: 8, hR: [50, 34, 28] }), null],
    [62, null, D(NF_B, { pel: [1, 0, 30], pitch: 78, head: -28, hL: NECK([-6, 7, 0]), hR: THIGH([12, 10, 5]) })],
    [64, D(NF_A, { pel: [0, 0, 16], spine: -4, head: 4 }), null],
    [70, NF_A, NF_B, { ease: 'out' }],
  ],
  marks: { setup: [[7, 'Grip', 'event']], success: [[28, 'Break'], [39, 'Mat'], [55, 'Base']], defense: [[23, 'Follow'], [28, 'Hook'], [43, 'Exposure']] },
});
