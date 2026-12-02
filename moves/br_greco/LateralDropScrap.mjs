// Lateral drop scrap (right), "Lateral Drop Scrap (Top / Down)": the setup is the lateral drop's (over-under, circle,
// left foot outside and deep). A arches and twists, but B sinks his weight and hangs on, so the arch lifts too little:
// both topple sideways and hit the mat on their sides, belly to belly, heads the same way, the over-under still locked.
// Scramble: B turns his chest to the mat to save his back; A lets the overhook go, comes up on the hip and swings over
// the top onto B's back as he turns, rides him flat, and covers the hips when B builds his base (TOP).
import { single, D } from '../../tools/dsl.mjs';
import Base from '../throws/LateralDrop.mjs';
import { lay, grip, mat, coverToTop, KA, KB, BREAK_A, BREAK_B, BASE_A, BASE_B } from './poses.mjs';

const BOUNDARY = Base.setup[Base.setup.length - 1][0];                             // frame 16
const aFeet16 = { fL: [10, 56, 14, 100], fR: [44, 20, 14, 70] };                    // A's feet on the boundary (pair space)

// grips, placed on the other wrestler's body as it is on that key
const over = (b, v = [0, 8, -10]) => grip(b, 1, 'upperarm_l', v, { name: 'Right overhook' });
const under = (b, v = [-12, -9, -4]) => grip(b, 1, 'spine_03', v, { name: 'Left underhook on the back' });
const bOver = (a, v = [0, 8, -10]) => grip(a, 0, 'upperarm_l', v, { name: 'Overhook on the underhook arm' });
const bUnder = (a, v = [-12, -9, -4]) => grip(a, 0, 'spine_03', v, { name: 'Underhook on the back' });

// the arch: B sinks, the right leg sprawls back and the left toes stay on the mat
const a20 = { base: [34, 33], yaw: 64, pel: [0, 0, 82], pitch: -24, spine: -8, head: -10 };
const b20 = { base: [28, 61], yaw: 266, pel: [0, 0, 88], pitch: 28, roll: -26, spine: 12, head: -8, fpL: -35 };
// both toppling to A's right, A's hips sliding back under the weight
const a24 = { base: [28, 8], yaw: 82, pel: [0, 0, 50], pitch: -10, roll: 52, spine: -4, head: -6 };
const b24 = { base: [18, 38], yaw: 266, pel: [0, 0, 58], pitch: 8, roll: -62, spine: 8, head: 2 };
// on the mat: A on the right side, B on the left side, belly to belly, heads toward +x
const a28 = { base: [22, -24], yaw: 2, pel: [0, 0, 20], pitch: 81, twist: 86, spine: 4, head: -4 };
const b28 = { base: [10, 8], yaw: 0, pel: [0, 0, 20], pitch: 81, twist: -92, spine: 2, head: -12 };
// B turns the chest down; A comes up on the hip and the right knee, the left leg swinging over B's shins
const a32 = { base: [12, -26], yaw: 18, pel: [0, 0, 36], pitch: 68, twist: 30, spine: 14, head: -14, fpR: -70 };
const b32 = { base: [13, 8], yaw: 0, pel: [0, 0, 19], pitch: 84, twist: -62, spine: 4, head: -8 };
// B is on his stomach; A is over the top, knees either side of the thighs, chest on the back
const a37 = { base: [6, -8], yaw: 14, pel: [0, 0, 42], pitch: 72, spine: 16, head: -30, fpR: -70 };
const b37 = { base: [18, 3], yaw: 0, pel: [0, 0, 16], pitch: 88, twist: -14, spine: -4, head: -16, fpL: -80, fpR: -80 };

const A20 = mat(a20, aFeet16), B20 = mat(b20, { fL: [40, 74, 16, 250], fR: [12, 88, 30] });
const A24 = lay(a24, { fL: [8, 12, -64], fR: [28, -9, -40] }), B24 = lay(b24, { fL: [14, 10, -60], fR: [-10, -12, -64] });
const A28 = lay(a28, { fR: [0, 0, -75], fL: [4, 9, -70] }, { kR: [0.3, 1, 0.1], eR: [0.3, 0.2, 1] });
const B28 = lay(b28, { fL: [0, 2, -73], fR: [-2, -9, -70] }, { kL: [0.3, -1, 0.1], eL: [0.3, -0.2, 1] });
const A32 = lay(a32, {}, { fR: [0, -50, 12, 10], kR: [0.9, -0.1, -0.25], fL: [-32, 2, 36, 30], kL: [0.2, 0.5, 0.8] });
const B32 = lay(b32, { fL: [0, 4, -70], fR: [-2, -8, -70] }, { kL: [0.3, -1, 0.1], eL: [0, 0.3, 1] });
const A37 = lay(a37, {}, { fR: [-36, -24, 12, 10], kR: [0.9, -0.3, -0.5], fL: [-26, 26, 14, 20], kL: [0.7, 0.5, 0.5] });
const B37 = lay(b37, {}, { fL: [-56, 16, 12, 0], fR: [-54, -14, 12, 0], hL: [72, 30, 9], hR: [78, -26, 9], kL: [0, 1, -0.3], kR: [0, -1, -0.3], eL: [-0.4, 1, 0.1], eR: [-0.4, -1, 0.1] });

export default single({
  id: 'LateralDropScrap', name: 'Lateral drop scrap', side: 'R', from: 'TIE', to: 'TOP', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    // A arches and twists; B has sunk his hips and sprawled the right leg, the left toes still drag on the mat
    [20, D(A20, { hR: over(B20), hL: under(B20) }), D(B20, { hL: bUnder(A20), hR: bOver(A20) }), { ease: 'out' }],
    // the throw only half loads: both topple to A's right and A's hips slide back under the weight
    [24, D(A24, { hR: over(B24), hL: under(B24, [-6, -14, -6]) }), D(B24, { hL: bUnder(A24, [-4, -14, -4]), hR: bOver(A24) })],
    // both land on their sides, belly to belly, still locked over-under
    [28, D(A28, { hR: over(B28, [9, -5, -10]), hL: under(B28, [-2, -15, -6]) }),
         D(B28, { hL: grip(A28, 0, 'upperarm_r', [6, 4, -10], { name: 'Left arm under the overhook arm' }), hR: { ...bOver(A28), blendOut: 1, extend: false } }), { ease: 'in' }],
    // B lets go and turns his chest toward the mat, reaching for it; A lets go of the overhook, posts and comes up on the hip
    [32, D(A32, { hL: grip(B32, 1, 'spine_03', [-12, -6, 0], { name: 'Left hand on the back' }), hR: [40, -24, 8] }),
         lay(B32, {}, { hL: [56, 32, 8], hR: [76, -18, 14], eR: [0.2, -0.6, 0.8] })],
    // B is belly down, reaching for the mat; A swings over the top with the chest on his back
    [37, D(A37, { hL: grip(B37, 1, 'upperarm_l', [-8, 4, -8], { name: 'Left hand on the near arm' }), hR: grip(B37, 1, 'spine_02', [-12, -12, 0], { name: 'Right hand on the far ribs' }) }), B37],
    // the right leg follows over B's calves
    [40, lay({ base: [0, 6], yaw: 2, pel: [0, 0, 42], pitch: 72, spine: 14, head: -34, hL: grip(B37, 1, 'upperarm_l', [-8, 4, -8], { name: 'Left hand on the near arm' }), hR: grip(B37, 1, 'spine_02', [-12, -12, 0], { name: 'Right hand on the far ribs' }) },
      {}, { fR: [-54, -2, 32, 0], fL: [-26, 26, 14, 20], kR: [0.5, -0.4, 0.4], kL: [0.7, 0.6, 0.3] }), null],
    // A rides him flat from the left side; B gets the elbows under him
    [43, D(KA, { base: [-4, 16], pel: [0, 0, 40], pitch: 72 }), D(KB, { pel: [0, 0, 16], head: -22, hL: [56, 28, 9], hR: [58, -30, 9] }), { ease: 'out' }],
    [49, BREAK_A, BREAK_B],
    [55, BASE_A, BASE_B],
    ...coverToTop(60),
  ],
  marks: [[BOUNDARY, 'Scrap', 'branch'], [20, 'Lift', 'event'], [28, 'Mat', 'event'], [43, 'Control', 'event']],
});
