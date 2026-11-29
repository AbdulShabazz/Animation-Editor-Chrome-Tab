// Side legs ride, turn away from the legs, Pin Series version (mirrored it serves "Left Legs-In Turn Right").
// From SIDE_LEGS_RIDE: A lies across B's back with the figure-four round the right leg, right hand hooked under the
// far (left) arm, left hand on the far hip.
// Setup: A slides the hook down under the far elbow and lifts the laced leg high; B is tipped onto the far hip,
// posts the right hand and drives the lifted hip back down; A lifts again, higher.
// Success ("... Turn Right Success", Pin Series): A posts the toes and drives over the hip with the leg split high:
// B is rocked up onto the left hip, but this time the right hand finds the mat; he pushes off it, kicks the lifted
// leg down against the lace and gets the hip back to the mat before the back turns. A gives the lift up without
// losing anything: he sets the leg down, takes the figure-four out, steps over to the left side and settles in the
// ordinary ride with the near forearm and the far shoulder tied up (BROKEN, A on top).
// Defense ("... Turn Right Fail", Pin Series): A is sloppy. Instead of driving across he sits up and leans back to
// haul the leg up, chest off the back and the figure-four open. B gets both hands under him and kicks the leg
// straight: it rips out and A topples backward onto the seat behind B's hip. B swings the hips through and turns
// in on the knees; A rolls to the stomach to get away and B lands on his hips, follows him round and flattens him
// (BROKEN with the roles exchanged: A flat on the stomach, B riding).
// Spec SideLegsTurnSamePin goes the other way: B is rocked onto the right hip, and in its defense A dives too far
// across and slides off the far side.
import { move, D, O } from '../../tools/dsl.mjs';
import { KA, KB, state } from '../../tools/poses_base.mjs';
import { SL_A, SL_B } from '../br_legs/poses.mjs';
import { V, M, K, KA_FL, KA_FR, spin, turned } from './poses.mjs';

const FAR_ELBOW = O('lowerarm_l', [-2, 6, 0], { name: 'Right arm hooks under the far elbow' });
const ARMPIT = O('upperarm_l', [-5, 8, 3], { name: 'Right hand slips back to the armpit' });
const KA_L = O('lowerarm_l', [2, 0, 7], { name: 'Left hand on the near forearm' }), KA_R = O('upperarm_r', [-4, -6, 9], { name: 'Right hand on the far shoulder' });
const OUT_R = { fpR: -65, wfyR: -20, wkR: [0.8, -0.1, -0.6] };
const UP = { eL: [-0.6, 0.6, 0.5], eR: [-0.6, -0.6, 0.5] };          // elbows of posted arms
const TUCK = { whL: [60, 26, 9], eL: [-1, 0.3, 0.6] };              // far fist at the armpit, elbow back along the ribs

// ---- setup (the same work as in the Near-Pin version of this turn)
const A_REACH = V(SL_A, { at: [9, -12, 38], pitch: 81, hR: FAR_ELBOW });
const B_TUCK = V(SL_B, { head: -22, hyaw: -8, ...TUCK, whR: [76, -30, 8] });
const A_LIFT = V(A_REACH, { at: [9, -13, 41], yaw: 52, pitch: 78, spine: 4, head: -30, wfL: [-22, -32, 23], wfR: [-46, -19, 27] });
const B_TIP = V(B_TUCK, { twist: -26, at: [22, 1, 16], head: -16, hyaw: -26, whR: [74, -36, 9], eR: [-0.3, -1, 0.3], wfR: [-23, -18, 54] });
const A_CHOP = V(A_LIFT, { at: [10, -12, 39], yaw: 54, pitch: 81, spine: 10, head: -34, wfL: [-22, -32, 18], wfR: [-46, -19, 24] });
const B_BACK = V(B_TIP, { twist: -8, at: [22, 0, 15], head: -26, hyaw: -10, whL: [61, 25, 9], wfR: [-27, -21, 42] });
// boundary: the far elbow is hooked in, the laced leg is split high and B is on the far hip
const A0 = V(A_LIFT, { at: [10, -11, 43], yaw: 52, pitch: 77, spine: 10, head: -36, wfL: [-21, -30, 26], wfR: [-46, -20, 25] });
const B0 = V(B_TIP, { twist: -30, at: [22, 1, 16], head: -14, hyaw: -30, whL: [59, 24, 9], eL: [-1, 0.2, 0.6], whR: [72, -36, 10], wfR: [-22, -17, 57] });

// ---- success: B is rocked onto the left hip, posts and fights back down; A dismounts in good order
const A_DRIVE = V(A0, { at: [11, -7, 45], yaw: 46, pitch: 76, spine: 12, wfL: [-19, -27, 31], wkL: [0, 0.1, -1], wfR: [-51, -22, 14], ...OUT_R, wfyR: 10, wkR: [0.8, -0.2, -0.5] });
const B_ROCK = V(B0, { at: [21, 0, 17], pitch: 86, twist: -48, spine: 0, head: -18, hyaw: -24, whL: [57, 16, 8], eL: [-1, 0.3, 0.6], whR: [74, -42, 9], eR: [-0.3, -1, 0.3],
  wfL: [-52, 14, 12], fpL: -70, wfyL: -30, wkL: [0.3, -1, -0.2], wfR: [-23, -13, 57], fpR: -40, wfyR: -40, wkR: [0, -1, -0.2] });
const A_HOLD = V(A_DRIVE, { at: [11, -5, 46], yaw: 44 });
const B_FIGHT = V(B_ROCK, { twist: -30, at: [22, 0, 16], head: -26, hyaw: -12, whR: [78, -38, 9], wfL: [-52, 20, 12], fpL: -80, wfyL: 0, wkL: [0.1, 0.6, -0.8], wfR: [-24, -17, 50] });
const A_GIVE = V(A0, { at: [10, -9, 43], yaw: 50, pitch: 78, wfL: [-22, -31, 24], wfR: [-46, -20, 25] });
const B_DOWN1 = V(B_FIGHT, { twist: -12, at: [22, 0, 15], head: -28, hyaw: -4, whL: [62, 27, 10], whR: [78, -36, 9], wfR: [-27, -21, 42], wkR: [0.2, -0.3, -1], fpR: -30, wfyR: -12 });
const B_DOWN2 = V(B_DOWN1, { twist: -2, head: -28, hyaw: 6, whL: [74, 32, 9], ...UP, whR: [78, -34, 9], wfL: [-53, 27, 12], fpL: -85, wfyL: 12, wkL: [0.1, 0.3, -1], wfR: [-30, -22, 36] });
const A_OUT = V(A_GIVE, { at: [8, -7, 42], yaw: 44, hR: ARMPIT, wfL: [-38, -14, 20], fpL: -45, wfyL: -30, wkL: [0.2, 0.2, -1], wfR: [-56, -21, 26], fpR: -55, wfyR: -10 });
const B_FREE = V(B_DOWN2, { head: -24, hyaw: -10, wfR: [-53, -26, 12], fpR: -85, wkR: [0.1, -0.3, -1] });
const A_STEP = V(A_OUT, { at: [5, 4, 43], yaw: 18, pitch: 76, hL: KA_L, hR: KA_R, wfL: [-45, 28, 28], wfyL: 10, wkL: [0.4, 0.6, -0.7], wfR: [-61, -2, 14], ...OUT_R });
const A_SIDE = M(KA, { base: [0, 16], yaw: -8, pel: [0, 0, 42], pitch: 73, hL: KA_L, hR: KA_R }, { fL: KA_FL, fR: [-61, 11, 21] });
const B_TIED = D(KB, { pel: [0, 0, 15], spine: -8, head: -24, hyaw: 10, hL: [56, 24, 9], eL: [-0.8, 0.7, 0.3], hR: [62, -32, 9] });
const B_SQUIRM = D(KB, { pel: [0, 0, 16], spine: -10, head: -28, hyaw: -12, hL: [58, 26, 9], hR: [58, -28, 9] });

// ---- defense: A sits back to haul the leg, it rips out, he topples backward; B swings through and gets behind
const [FA, FB] = state('BROKEN', true);       // A flat at (-22, 0) with the head toward -x, B riding at A's left side
const PIVOT = [14.1, -6.4], T0 = 50;          // the pair still has 50 degrees to turn back when B gets behind
const WAIST = O('spine_01', turned([0, 12, 4], T0), { name: 'Right arm over the waist' });
const LOW_BACK = O('spine_02', turned([0, -8, 8], T0), { name: 'Left hand on the back' });
const ARM_L = O('lowerarm_l', turned([-2, 0, 7], 6), { name: 'Left hand chops the near forearm' }), ARM_R = O('upperarm_r', turned([4, 6, 9], 6), { name: 'Right hand on the far shoulder' });

// sloppy: chest off the back, lock open, leaning back on the lifted leg
const A_SIT = V(A0, { at: [7, -13, 43], yaw: 50, pitch: 46, spine: 16, head: -20, hyaw: 0, whL: [10, 18, 32], whR: [38, -8, 38], wfL: [-20, -30, 34], wfR: [-46, -30, 16], fpR: -60, wkR: [0.5, -0.5, -0.7] });
const B_SEE = V(B0, { twist: -22, head: -30, hyaw: -14, whL: [72, 30, 9], ...UP, whR: [76, -34, 9], wfR: [-21, -16, 58] });
const A_HAUL = V(A_SIT, { at: [6, -14, 44], pitch: 30, spine: 20, head: -14, whL: [4, 14, 36], whR: [32, -14, 42], wfL: [-19, -29, 38] });
// the kick: the leg snaps straight and back
const B_KICK = V(B_SEE, { twist: -2, at: [22, 0, 16], head: -32, hyaw: 0, wfR: [-53, -26, 13], fpR: -85, wfyR: -12, wkR: [0.1, -0.3, -1] });
const A_TOPPLE = V(A_HAUL, { at: [-2, -23, 34], pitch: -8, spine: 26, head: 4, whL: [-18, 2, 44], whR: [-4, -52, 46], wfL: [-2, -44, 50], fpL: 0, wfyL: 50, wkL: [0.5, 0.4, 0.8], wfR: [-40, -44, 14], fpR: -20, wfyR: 60, wkR: [0.6, 0.5, 0.6] });
// on the seat, back rounded, hands at the knees (the same body as yaw 50, pitch -40, written from the other side for the roll)
const A_SEAT = V(A_TOPPLE, { at: [-11, -33, 17], yaw: 230, pitch: 40, twist: 180, spine: 36, head: 10, whL: [-10, -8, 36], whR: [8, -44, 36], wfL: [0, -14, 14], fpL: 10, wfyL: 50, wkL: [0.5, 0.4, 1], wfR: [14, -50, 14], fpR: 10, wfyR: 50, wkR: [0.5, 0.2, 1] });
// B swings the hips through and turns in to the right on hands and knees
const B_H1 = K(B_KICK, { at: [21, -6, 30], yaw: -45, twist: 0, pitch: 82, spine: -2, head: -30, hyaw: -20, whL: [79, -32, 8], whR: [47, -64, 8] }, { L: [125, 135], R: [150, 135] });
const B_H2 = K(B_H1, { at: [18, -16, 38], yaw: -100, pitch: 76, spine: 6, head: -32, hyaw: -10, whL: [30, -76, 8], whR: [-10, -66, 30] }, { L: [70, 80], R: [95, 80] });
// A rolls away over the left side to the stomach
const A_ROLL = V(A_SEAT, { at: [-13, -31, 16], pitch: 82, twist: 268, spine: 12, head: 0, whL: [-56, -92, 8], weL: [0.6, -0.4, 0.6], whR: [-58, -54, 14], weR: [-0.5, 0.5, 0.7], wfL: [26, 0, 16], fpL: -40, wfyL: 60, wkL: [-0.8, 0.5, 0.2], wfR: [14, 24, 14], fpR: -50, wfyR: 80, wkR: [-0.7, 0.6, 0.2] });
// from here on: the end position turned about PIVOT
const A_MAT = D(FA, { pel: [0, 0, 17], spine: -10, head: -24, hyaw: 10, hL: [56, 26, 9], hR: [58, -26, 9], eL: [-0.5, 1, 0.3], eR: [-0.5, -1, 0.3] });
const B_COVER = D(FB, { pel: [0, 0, 44], pitch: 68, spine: 16, head: -36, hR: WAIST, hL: LOW_BACK });
const A_PUSH = D(A_MAT, { pel: [0, 0, 25], pitch: 86, spine: -14, head: -30, hyaw: 0, hL: [56, 24, 9], hR: [56, -24, 9] });
const A_SAG = D(A_MAT, { pel: [0, 0, 20], spine: -6, head: -18, hyaw: -10, hL: [58, 28, 9], hR: [52, -34, 9] });
const A_FLAT = D(FA, { pel: [0, 0, 14], spine: -2, head: -8, hyaw: -20, hL: [62, 36, 9], hR: [62, -36, 9] });
const stepR = p => D(p, { fR: [p.fR[0], p.fR[1], p.fR[2] + 8] }), stepL = p => D(p, { fL: [p.fL[0], p.fL[1], p.fL[2] + 8] });
const at = (ang, a, b) => [spin(a, ang, PIVOT), spin(b, ang, PIVOT)];

export default move({
  id: 'SideLegsTurnAwayPin', name: 'Side legs ride: turn away from the legs (Pin Series)', side: 'R', from: 'SIDE_LEGS_RIDE', to: 'BROKEN', failTo: 'BROKEN (A bottom)', actor: 'A',
  setup: [
    [0, SL_A, SL_B],
    // the hook slides down under the far elbow; B tucks the arm
    [4, A_REACH, null, { ease: 'out' }],
    [6, null, B_TUCK],
    // the laced leg is lifted: B is tipped onto the far hip and posts the right hand
    [9, A_LIFT, null],
    [11, null, B_TIP],
    // he drives the hip back down; A settles and lifts again
    [14, A_CHOP, null],
    [16, null, B_BACK],
    [20, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // A posts the toes and drives over the hip: B is rocked onto the left hip, but the right hand finds the mat
    [24, A_DRIVE, null, { ease: 'out' }],
    [25, null, B_ROCK],
    [28, A_HOLD, null],
    // he pushes off the hand and kicks the lifted leg down
    [30, null, B_FIGHT],
    [33, A_GIVE, null],
    [35, null, B_DOWN1],
    [39, null, B_DOWN2, { ease: 'out' }],
    // the figure-four is taken out in good order and A steps over to the left side
    [40, A_OUT, null],
    [42, null, B_FREE],
    [45, A_STEP, null],
    [50, A_SIDE, null],
    [51, null, B_TIED],
    [55, M(KA, { pel: [0, 0, 39], pitch: 75, hL: KA_L, hR: KA_R }, { fL: KA_FL, fR: KA_FR }), null],
    [57, null, B_SQUIRM],
    [61, D(KA, { base: [0, 18], pel: [0, 0, 36], pitch: 79, hL: KA_L, hR: KA_R }), null],
    [62, null, D(KB, { pel: [0, 0, 14], spine: -3, head: -10, hyaw: 16 })],
    [68, KA, KB, { ease: 'out' }],
  ],
  defense: [
    // sloppy: A sits up and leans back to haul the leg, the lock open
    [23, A_SIT, null],
    [24, null, B_SEE],
    [26, A_HAUL, null],
    // B kicks the leg straight: it rips out and A topples backward
    [27, null, B_KICK, { ease: 'out' }],
    [28, A_TOPPLE, null],
    [31, null, B_H1],
    [32, A_SEAT, null, { ease: 'out' }],
    [35, null, B_H2],
    [36, A_ROLL, null],
    // A is on the stomach; B lands on his hips from behind
    [39, ...at(T0, A_MAT, B_COVER)],
    // A pushes up and tries to crawl away; B follows him round
    [44, ...at(36, A_PUSH, stepL(D(B_COVER, { pel: [0, 0, 46], pitch: 66 })))],
    [49, ...at(22, A_PUSH, stepR(D(B_COVER, { pel: [0, 0, 44], pitch: 70 })))],
    // the hips are driven forward and the arm is chopped: flat
    [54, ...at(8, A_SAG, stepL(D(B_COVER, { pel: [0, 0, 41], pitch: 72 })))],
    [59, A_FLAT, D(FB, { pel: [0, 0, 37], pitch: 76, hL: ARM_L, hR: ARM_R }), { easeA: 'out' }],
    [65, D(FA, { pel: [0, 0, 16], spine: -8, head: -20, hyaw: 8 }), D(FB, { pel: [0, 0, 35], pitch: 79, hL: ARM_L, hR: ARM_R })],
    [72, FA, FB, { ease: 'out' }],
  ],
  marks: { success: [[25, 'Rocked'], [39, 'Back down'], [45, 'Legs out'], [61, 'Control']], defense: [[23, 'Sits back'], [27, 'Leg free'], [39, 'Reversal'], [59, 'Control']] },
});
