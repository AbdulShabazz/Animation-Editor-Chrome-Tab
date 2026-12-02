// Side legs ride, turn toward the side the legs are on, Pin Series version ("Right Legs-In Turn Right").
// From SIDE_LEGS_RIDE: A lies across B's back with the figure-four round the right leg, right hand hooked under the
// far (left) arm, left hand on the far hip.
// Setup: A arches and lifts the laced leg, B is tipped onto the left hip and posts the far hand; A moves the hook
// down to the far elbow and peels it off the mat while B drives the lifted hip back down toward the right.
// Success ("... Turn Right Success", Pin Series): A drags the far elbow back and drives across with the lace still
// in: B is rocked up onto the right hip, but swings the free leg out wide, posts the right hand and fights the
// shoulder back down before the back turns to the mat. A does not force it: he keeps the chest on, takes the legs
// out one after the other, steps over to the left side and settles in the ordinary ride, near forearm and far
// shoulder tied up (BROKEN, A on top). Nothing is lost and the back was never exposed.
// Defense ("... Turn Right Fail", Pin Series): A is sloppy. He lets the figure-four go before he has the arm and
// lunges up the back for it, far too far: his hips pass B's spine and his chest hangs over the far shoulder, hands
// on the mat. B kicks the freed leg flat and scoots the hips back and out under A's legs; A slides off onto the
// mat, B comes up on the knees behind him, covers the hips, follows him round as he tries to square up and
// flattens him (BROKEN with the roles exchanged: A flat on the stomach, B riding).
import { move, D, O } from '../../tools/dsl.mjs';
import { KA, KB, state } from '../../tools/poses_base.mjs';
import { SL_A, SL_B } from '../br_legs/poses.mjs';
import { V, M, K, KA_FL, KA_FR, spin, turned } from './poses.mjs';

const FAR_ELBOW = O('lowerarm_l', [-3, 5, 2], { name: 'Right hand hooks the far elbow' });
const ARMPIT = O('upperarm_l', [-5, 8, 3], { name: 'Right hand slips back to the armpit' });
const KA_L = O('lowerarm_l', [2, 0, 7], { name: 'Left hand on the near forearm' }), KA_R = O('upperarm_r', [-4, -6, 9], { name: 'Right hand on the far shoulder' });
const OUT_R = { fpR: -65, wfyR: -20, wkR: [0.8, -0.1, -0.6] };
const UP = { eL: [-0.6, 0.6, 0.5], eR: [-0.6, -0.6, 0.5] };          // elbows of posted arms

// ---- setup (the same work as in the Near-Pin version of this turn)
const A_ARCH = V(SL_A, { at: [8, -13, 41], pitch: 78, spine: 4, head: -28, wfL: [-21, -32, 24], wfR: [-46, -19, 28] });
const B_TIP = V(SL_B, { twist: -28, at: [22, 1, 16], head: -18, hyaw: -30, whL: [76, 36, 8], eL: [-0.5, 1, 0.3], whR: [78, -30, 9], wfR: [-22, -18, 56] });
const A_HOOK = V(A_ARCH, { at: [10, -10, 39], yaw: 52, pitch: 82, spine: 8, head: -32, hR: FAR_ELBOW, wfL: [-22, -33, 20], wfR: [-47, -19, 25] });
const B_FIGHT = V(B_TIP, { twist: -6, at: [22, 0, 15], head: -26, hyaw: -10, whL: [64, 27, 10], eL: [-1, 0.3, 0.5], whR: [78, -36, 9], wfR: [-27, -21, 42] });
const A_PEEL = V(A_HOOK, { at: [9, -9, 41], yaw: 48, pitch: 79, spine: 12, head: -34, wfL: [-23, -33, 17] });
const B_PRY = V(B_FIGHT, { twist: 2, head: -28, hyaw: 4, whL: [62, 27, 13], eL: [-0.7, 0.8, 0.6] });
// boundary: the far elbow is off the mat, B is pushing the hips back to the right
const A0 = V(A_HOOK, { at: [8, -7, 42], yaw: 44, pitch: 77, spine: 12, head: -36, wfL: [-25, -33, 15], wfR: [-48, -19, 22] });
const B0 = V(B_FIGHT, { twist: 6, at: [22, -1, 16], head: -26, hyaw: 12, whL: [60, 28, 16], eL: [-0.6, 0.8, 0.6], whR: [76, -34, 9], wfR: [-33, -22, 37] });

// ---- success: B is rocked onto the right hip and fights back down; A dismounts in good order
const A_DRAG = V(A0, { at: [9, -5, 43], yaw: 42, pitch: 76, wfL: [-24, -33, 18] });
const B_ROCK1 = V(B0, { twist: 26, at: [22, -1, 16], head: -10, hyaw: 20, hL: [28, 22, 22], eL: [-0.5, 0.9, 0.5], whR: [80, -40, 9], eR: [-0.3, -1, 0.3], wfR: [-31, -22, 38] });
const A_DRIVE = V(A_DRAG, { at: [10, -2, 47], yaw: 40, pitch: 73, spine: 14, head: -32 });
// rocked high: the free leg swings out wide and the toes post
const B_ROCK2 = V(B_ROCK1, { twist: 48, at: [22, -3, 18], head: -14, hyaw: 26, hL: [26, 20, 26], whR: [82, -42, 9], wfL: [-40, 36, 12], fpL: -70, wfyL: 40, wkL: [0.4, 0.8, -0.4], wfR: [-30, -20, 36] });
// he rips the elbow forward out of the hook and drives the shoulder down
const B_DOWN1 = V(B_ROCK2, { twist: 16, at: [22, -1, 16], head: -26, hyaw: 6, whL: [72, 31, 9], eL: [-0.6, 0.8, 0.4], whR: [80, -38, 9], wfL: [-46, 32, 12] });
const A_RIDE1 = V(A_DRIVE, { at: [9, -4, 43], yaw: 42, pitch: 77, hR: ARMPIT });
const B_DOWN2 = V(B_DOWN1, { twist: 2, at: [22, 0, 15], head: -28, hyaw: -6, whL: [74, 32, 9], ...UP, whR: [78, -34, 9], wfL: [-53, 27, 12], fpL: -85, wfyL: 12, wkL: [0.1, 0.3, -1], wfR: [-30, -22, 36] });
// the legs come out one after the other
const A_OUT = V(A_RIDE1, { at: [8, -6, 42], yaw: 40, wfL: [-38, -14, 20], fpL: -45, wfyL: -30, wkL: [0.2, 0.2, -1], wfR: [-56, -21, 26], fpR: -55, wfyR: -10 });
const B_FREE = V(B_DOWN2, { head: -24, hyaw: 10, wfR: [-53, -26, 12], fpR: -85, wkR: [0.1, -0.3, -1] });
const A_STEP = V(A_OUT, { at: [5, 4, 43], yaw: 18, pitch: 76, hL: KA_L, hR: KA_R, wfL: [-45, 28, 28], wfyL: 10, wkL: [0.4, 0.6, -0.7], wfR: [-61, -2, 14], ...OUT_R });
const A_SIDE = M(KA, { base: [0, 16], yaw: -8, pel: [0, 0, 42], pitch: 73, hL: KA_L, hR: KA_R }, { fL: KA_FL, fR: [-61, 11, 21] });
const B_TIED = D(KB, { pel: [0, 0, 15], spine: -8, head: -24, hyaw: -10, hL: [56, 24, 9], eL: [-0.8, 0.7, 0.3], hR: [62, -32, 9] });
const B_SQUIRM = D(KB, { pel: [0, 0, 16], spine: -10, head: -28, hyaw: 12, hL: [58, 26, 9], hR: [58, -28, 9] });

// ---- defense: the dive over the far shoulder, the slide off, B out from under the legs and behind
const [FA, FB] = state('BROKEN', true);       // A flat at (-22, 0) with the head toward -x, B riding at A's left side
const PIVOT = [11.5, 3.8], T0 = -130;         // the pair still has 130 degrees to spin when B gets behind
// B's grips while the pair turns: hips first, the arms once the chest is down (offsets as they are when each grip starts)
const WAIST = O('spine_01', turned([0, 12, 4], T0), { name: 'Right arm over the waist' });
const LOW_BACK = O('spine_02', turned([0, -8, 8], T0), { name: 'Left hand on the back' });
const ARM_L = O('lowerarm_l', turned([-2, 0, 7], -8), { name: 'Left hand chops the near forearm' }), ARM_R = O('upperarm_r', turned([4, 6, 9], -8), { name: 'Right hand on the far shoulder' });

// the legs let go and A lunges up the back and over the far shoulder
const A_DIVE = V(A0, { at: [16, 2, 45], yaw: 48, pitch: 78, spine: 10, head: -30, whL: [36, 56, 30], whR: [62, 44, 26], wfL: [-46, -36, 42], fpL: -30, wfyL: 40, wkL: [0.2, 0, -1], wfR: [-36, -46, 40], fpR: -30, wfyR: 50, wkR: [0.2, 0, -1] });
const B_FEEL = V(B0, { twist: 0, at: [22, 0, 16], head: -30, hyaw: -10, whL: [72, 31, 9], ...UP, whR: [78, -34, 9], wfR: [-50, -25, 19], fpR: -70 });
// too far: the hips are past the spine, the chest hangs over the far shoulder, both hands go to the mat
const A_OVER = V(A_DIVE, { at: [24, 14, 44], yaw: 50, pitch: 84, spine: 6, head: -20, whL: [40, 74, 9], whR: [70, 50, 9], wfL: [-36, -28, 34], wfR: [-22, -38, 34] });
// B stays low, kicks the leg flat and scoots the hips back and out to the left under A's legs
const B_SCOOT = V(B_FEEL, { at: [16, 6, 18], yaw: 4, twist: -8, spine: -10, head: -26, hyaw: 10, whL: [66, 36, 8], whR: [72, -22, 8], wfL: [-60, 22, 12], wfR: [-56, -24, 12], fpR: -85, wkR: [0.1, -0.3, -1] });
const A_SLIDE = V(A_OVER, { at: [30, 31, 21], yaw: 50, pitch: 88, spine: 2, head: -14, whL: [46, 90, 8], whR: [80, 62, 8], wfL: [-30, -14, 13], fpL: -70, wfR: [0, -38, 13], fpR: -70 });
const B_OUT = K(B_SCOOT, { at: [7, 16, 30], yaw: 12, twist: 0, pitch: 80, spine: 4, head: -32, hyaw: 20, hL: LOW_BACK, hR: WAIST }, { L: [12 + 170, 12 + 182], R: [12 - 165, 12 + 178] });
// from here on: the end position turned back about PIVOT
const A_MAT = D(FA, { pel: [0, 0, 17], spine: -10, head: -24, hyaw: -10, hL: [56, 26, 9], hR: [58, -26, 9], eL: [-0.5, 1, 0.3], eR: [-0.5, -1, 0.3] });
const B_COVER = D(FB, { pel: [0, 0, 44], pitch: 68, spine: 16, head: -36, hR: WAIST, hL: LOW_BACK });
const A_PUSH = D(A_MAT, { pel: [0, 0, 24], pitch: 86, spine: -14, head: -30, hyaw: 0, hL: [56, 24, 9], hR: [56, -24, 9] });
const A_PUSH2 = D(A_PUSH, { pel: [0, 0, 26], pitch: 85, spine: -12, head: -32, hyaw: 14 });
const A_SAG = D(A_MAT, { pel: [0, 0, 20], spine: -6, head: -18, hyaw: 10, hL: [52, 34, 9], hR: [58, -28, 9] });
const A_FLAT = D(FA, { pel: [0, 0, 14], spine: -2, head: -8, hyaw: 20, hL: [62, 36, 9], hR: [62, -36, 9] });
const stepR = p => D(p, { fR: [p.fR[0], p.fR[1], p.fR[2] + 8] }), stepL = p => D(p, { fL: [p.fL[0], p.fL[1], p.fL[2] + 8] });
const at = (ang, a, b) => [spin(a, ang, PIVOT), spin(b, ang, PIVOT)];

export default move({
  id: 'SideLegsTurnSamePin', name: 'Side legs ride: turn toward the legs (Pin Series)', side: 'R', from: 'SIDE_LEGS_RIDE', to: 'BROKEN', failTo: 'BROKEN (A bottom)', actor: 'A',
  share: { frame: 23, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, SL_A, SL_B],
    // A arches: the laced leg is lifted and B is tipped onto the far hip
    [5, A_ARCH, null, { ease: 'out' }],
    [7, null, B_TIP],
    // the hook moves down to the far elbow; B drives the hip back down and pulls the elbow in
    [11, A_HOOK, null],
    [13, null, B_FIGHT],
    [17, A_PEEL, null],
    [19, null, B_PRY],
    [22, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the elbow is dragged back and A drives across: B is rocked onto the right hip
    [25, A_DRAG, null],
    [26, null, B_ROCK1, { ease: 'out' }],
    [30, A_DRIVE, null],
    [31, null, B_ROCK2],
    // he fights the shoulder back down; A keeps the chest on and lets the turn go
    [35, null, B_DOWN1],
    [36, A_RIDE1, null],
    [40, null, B_DOWN2, { ease: 'out' }],
    // the figure-four is taken out in good order and A steps over to the left side
    [41, A_OUT, null],
    [43, null, B_FREE],
    [46, A_STEP, null],
    [51, A_SIDE, null],
    [52, null, B_TIED],
    [56, M(KA, { pel: [0, 0, 39], pitch: 75, hL: KA_L, hR: KA_R }, { fL: KA_FL, fR: KA_FR }), null],
    [58, null, B_SQUIRM],
    [62, D(KA, { base: [0, 18], pel: [0, 0, 36], pitch: 79, hL: KA_L, hR: KA_R }), null],
    [63, null, D(KB, { pel: [0, 0, 14], spine: -3, head: -10, hyaw: -16 })],
    [70, KA, KB, { ease: 'out' }],
  ],
  defense: [
    // sloppy: the legs let go and A lunges up the back for the arm
    [25, A_DIVE, null],
    [26, null, B_FEEL],
    // too far: the chest is over the far shoulder and the hands are on the mat
    [29, A_OVER, null, { ease: 'out' }],
    // B scoots the hips back and out under his legs; A slides off the far side
    [30, null, B_SCOOT, { ease: 'out' }],
    [33, A_SLIDE, null],
    [34, null, B_OUT],
    // A is on the mat; B comes up behind him, over the hips
    [38, ...at(T0, A_MAT, B_COVER)],
    // A pushes up and turns in to square up; B follows him round
    [43, ...at(-104, A_PUSH, stepR(D(B_COVER, { pel: [0, 0, 46], pitch: 66 })))],
    [48, ...at(-78, A_PUSH2, stepL(D(B_COVER, { pel: [0, 0, 45], pitch: 68 })))],
    [53, ...at(-52, A_PUSH, stepR(D(B_COVER, { pel: [0, 0, 44], pitch: 70 })))],
    // the hips are driven forward and the arm is chopped: flat
    [58, ...at(-28, A_SAG, stepL(D(B_COVER, { pel: [0, 0, 41], pitch: 72 })))],
    [63, ...at(-8, A_FLAT, D(FB, { pel: [0, 0, 37], pitch: 76, hL: ARM_L, hR: ARM_R })), { easeA: 'out' }],
    [68, D(FA, { pel: [0, 0, 16], spine: -8, head: -20, hyaw: -8 }), D(FB, { pel: [0, 0, 35], pitch: 79, hL: ARM_L, hR: ARM_R })],
    [74, FA, FB, { ease: 'out' }],
  ],
  marks: { success: [[26, 'Rocked'], [40, 'Back down'], [46, 'Legs out'], [62, 'Control']], defense: [[25, 'Too far across'], [33, 'Slides off'], [38, 'Reversal'], [63, 'Control']] },
});
