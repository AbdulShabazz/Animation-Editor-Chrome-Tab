// Hip toss scrap (right), "Hip Toss Left / Right Scrap (Top / Down)": the setup is the hip toss's (right arm under and
// around the back, back-step, hips across). B has sat back and hooked the left arm over A's back, so the load is
// shallow: he comes over the hip low and late, lands on his right side in front of A and hauls A down beside him,
// belly to belly, with a whizzer on the throwing arm. Scramble: B turns his chest to the mat through the whizzer;
// A limp-arms the right arm out, backs down to B's hips on his knees, locks the waist and covers as B builds his base (TOP).
// Calmed 2026-12-03 (B no longer settles on the side before turning; B pulls the knees under once and A covers once into
// TOP, without the flat base, the second base key or the push-up against A's weight; A's knees go to TOP's marks once).
import { single, D, O } from '../../tools/dsl.mjs';
import Base from '../throws/HipToss.mjs';
import { lay, grip, mat, coverToTop, OB, BREAK_A } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const BOUNDARY = Base.setup[Base.setup.length - 1][0];                             // frame 14
const WRIST = O('hand_r', [0, 0, 2], { name: 'Left hand pins the right arm across the chest' });
const pec = a => grip(a, 0, 'spine_03', [12, -8, 0], { name: 'Right arm trapped across the chest' });
const whizzer = (a, v) => grip(a, 0, 'upperarm_r', v, { name: 'Whizzer on the throwing arm' });
const hang = (a, v) => grip(a, 0, 'spine_02', v, { name: 'Left arm hooked over the back' });

// the load: A turns under, but B sits back with the left arm hooked over A's back and only the toes leave the mat
const a18 = { base: [27, 14], yaw: 230, pel: [0, 0, 66], pitch: 26, spine: 16, stw: 20, head: -6, hyaw: 20 };
const b18 = { base: [30, 42], yaw: 266, pel: [0, 0, 80], pitch: 38, spine: 16, head: -6, fpL: -30 };
// over the hip, low: B slides across A's back, hanging on
const a22 = { base: [32, 31], yaw: 260, pel: [0, 0, 55], pitch: 58, spine: 20, stw: 20, head: 0, hyaw: 20 };
const b22 = { base: [12, 27], yaw: 345, pel: [0, 0, 91], pitch: 82, twist: 30, spine: 14, head: 4 };
// B is down on the right side; A is pulled off his feet over the trapped arm
const a26 = { base: [26, 44], yaw: 266, pel: [0, 0, 38], pitch: 22, roll: -56, spine: 12, head: -6 };
const b26 = { base: [14, 10], yaw: 356, pel: [0, 0, 20], pitch: 81, twist: 94, spine: 6, head: 0 };
// both on their sides, belly to belly: A on the left side, B on the right side, the whizzer still on
const a29 = { base: [22, 41], yaw: 2, pel: [0, 0, 20], pitch: 81, twist: -88, spine: 4, head: -6 };
const b29 = { base: [14, 10], yaw: 356, pel: [0, 0, 20], pitch: 81, twist: 84, spine: 4, head: -6 };
// B turns down through the whizzer; A hips back and comes up on the elbow and the knee
const a33 = { base: [12, 42], yaw: 350, pel: [0, 0, 30], pitch: 70, twist: -46, spine: 12, head: -16, fpL: -70 };
const b33 = { base: [15, 9], yaw: 358, pel: [0, 0, 19], pitch: 84, twist: 50, spine: 2, head: -10 };
// B is on his stomach; A is on the knees at his left hip with the chest on his back
const a37 = { base: [0, 32], yaw: 340, pel: [0, 0, 42], pitch: 66, spine: 14, head: -30, fpL: 0, fpR: -75 };
const OA_FL = [7.1, 47.6, 14, 11], OA_FR = [-41.9, 24.8, 11, -26];         // A's ankles in TOP (pair space): the knees go there once
const b37 = { base: [17, 5], yaw: 0, pel: [0, 0, 17], pitch: 88, twist: 10, spine: -4, head: -18, fpL: -80, fpR: -80 };

const aFeet18 = { fL: [40, 8, 14, 245], fR: [16, 16, 14, 222] }, aFeet22 = { fL: [46, 22, 14, 250], fR: [20, 32, 14, 230] };
const A18 = mat(a18, aFeet18), B18 = mat(b18, { fL: [34, 70, 16], fR: [12, 66, 24] });
const A22 = mat(a22, aFeet22), B22 = lay(b22, { fL: [-4, 12, -60], fR: [12, -12, -58], hR: [34, -22, 52] });
const A26 = lay(a26, {}, { fL: [0, 52, 14, 300], fR: [-12, 30, 24, 280], kL: [0.8, -0.2, 0.5], kR: [-0.3, -0.6, 0.7] }), B26 = lay({ ...b26, fpR: -60 }, { fL: [6, 9, -62] }, { fR: [-54, -12, 12, 0], kR: [0.3, 1, 0.1], hR: [58, 30, 9], eR: [0.3, 0.2, 1] });   // the lower foot lands where it stays
const A29 = lay(a29, { fL: [0, 0, -75], fR: [4, -9, -70] }, { kL: [0.3, -1, 0.1], eL: [0.3, -0.2, 1] });
const B29 = lay(b29, { fR: [0, 0, -74], fL: [2, 9, -66] }, { kR: [0.3, 1, 0.1], hR: [58, 28, 9], eR: [0.3, 0.2, 1] });
const A33 = lay(a33, {}, { fL: [-30, 56, 12, -10], kL: [0.9, 0.2, 0.15], fR: [-34, 30, 14, -20], kR: [0.3, -0.3, 0.9], hL: [48, 52, 8] });
const B33 = lay({ ...b33, fpL: -80, fpR: -80 }, {}, { fL: [-56, 18, 12, 0], fR: [-54, -12, 12, 0], kR: [0.3, 1, 0.1], hR: [72, -12, 9], eR: [0.2, -0.6, 0.8] });
const A37 = lay(a37, {}, { fL: OA_FL, kL: [0.9, 0.2, -0.4], fR: OA_FR, kR: [0.9, -0.2, -0.2] });
const B37 = lay(b37, {}, { fL: [-56, 18, 12, 0], fR: [-54, -12, 12, 0], hL: [72, 30, 9], hR: [78, -24, 9], kL: [0, 1, -0.3], kR: [0, -1, -0.3], eL: [-0.4, 1, 0.1], eR: [-0.4, -1, 0.1] });

export default liftToes(single({
  id: 'HipTossScrap', name: 'Hip toss scrap', side: 'R', from: 'TIE', to: 'TOP', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    // A sinks and turns under, but B sits back and hangs on his back: the hip gets only half of him
    [18, D(A18, { hR: grip(B18, 1, 'pelvis', [2, -15, 6], { name: 'Right arm around the waist' }), hL: WRIST }),
         D(B18, { hR: pec(A18), hL: hang(A18, [-13, -8, 0]) }), { ease: 'out' }],
    // B comes over low and late, hanging on A's back; A is bowed under the weight
    [22, mat({ ...A22, hL: grip(B22, 1, 'upperarm_r', [4, -4, -10], { name: 'Left hand on the right arm' }) }, { hR: [10, 12, 82] }),
         D(B22, { hL: hang(A22, [-12, 8, 2]) })],
    // B hits the mat on the right side and the whizzer pulls A off his feet
    [26, D(A26, { hR: grip(B26, 1, 'spine_02', [2, 14, -2], { name: 'Right arm trapped under the whizzer' }), hL: WRIST }),
         D(B26, { hL: whizzer(A26, [0, -8, -8]) }), { easeB: 'in' }],
    // both on their sides, belly to belly
    [29, D(A29, { hR: grip(B29, 1, 'spine_03', [2, 14, 0], { name: 'Right arm trapped under the whizzer' }), hL: WRIST }), null, { easeA: 'in' }],
    // B turns his chest down, cranking the whizzer; A lets the wrist go, posts and backs the hips out
    [33, D(A33, { hR: grip(B33, 1, 'spine_02', [-13, 4, 0], { name: 'Right hand on the back' }) }),
         D(B33, { hL: whizzer(A33, [2, -8, -6]) })],
    // B is belly down; A has the arm out and the chest on his back, right arm over the far hip
    [37, D(A37, { hR: grip(B37, 1, 'spine_01', [-4, -13, 0], { name: 'Right arm over the far hip' }), hL: grip(B37, 1, 'upperarm_l', [-8, 4, -8], { name: 'Left hand on the near arm' }) }), null],
    // B pulls the knees under him; A locks the waist from the left side
    [42, mat(D(BREAK_A, { fpL: 0, fpR: -75 }), { fL: OA_FL, fR: OA_FR }), D(OB, { pel: [0, 0, 34], pitch: 88, head: -20, hL: [56, 26, 8], hR: [58, -24, 8] }), { ease: 'out' }],
    ...coverToTop(52),
  ],
  marks: [[BOUNDARY, 'Scrap', 'branch'], [18, 'Lift', 'event'], [26, 'Mat', 'event'], [42, 'Control', 'event']],
}), { keep: [Base] });
