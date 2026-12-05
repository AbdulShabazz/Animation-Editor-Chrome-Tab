// Arm throw scrap (right), "Arm Throw Left / Right Scrap (Top / Down)": the setup is the arm spin's (B's right arm in
// both hands, spin underneath it, level dropped, the arm over the right shoulder). A drops to the knees and throws,
// but B posts the free hand on A's hip and tucks: he comes over the shoulder in a ball, hits on the right hip and rolls
// straight through across his back before A can settle on the chest. Scramble: A, on his knees and pulled forward by
// the arm, loses it and lunges after him; B comes out of the roll on his left side, back to A, and turns to his knees;
// A dives onto the hips from the left side, locks the waist and covers as B builds his base (TOP).
// Calmed 2026-12-03 (one settle into TOP: no second base key, no push-up against A's weight before the end).
import { single, D, O } from '../../tools/dsl.mjs';
import Base from '../throws/ArmSpin.mjs';
import { lay, grip, mat, coverToTop, BASE_A, BASE_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const BOUNDARY = Base.setup[Base.setup.length - 1][0];                             // frame 12
const WRIST = O('hand_r', [0, 0, 2], { name: 'Left hand on the wrist' });
const arm = (b, opt = {}) => grip(b, 1, 'upperarm_r', [10, 2, -10], { name: 'Right hand above the elbow', ...opt });
const kneel = { kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8], fpL: -75, fpR: -75 };

// the load, as in the throw: A bows and pulls the arm down across his chest, B comes onto the shoulder
const a16 = { base: [28, 22], yaw: 205, pel: [0, 0, 50], pitch: 50, spine: 20, stw: 20, head: -4, hyaw: 15 };
const b16 = { base: [30, 52], yaw: 240, pel: [0, 0, 80], pitch: 62, spine: 20, stw: -20, head: 4 };
// A on the knees; B goes over the shoulder tucked, already turning
const a20 = { base: [34, 40], yaw: 262, pel: [0, 0, 46], pitch: 64, spine: 20, stw: 24, head: 4, hyaw: 20, ...kneel };
const b20 = { base: [0, 31], yaw: 296, pel: [0, 0, 88], pitch: 86, twist: 56, spine: 26, head: 16 };
// B's right hip and shoulder hit the mat, the legs still going over
const a23 = { base: [36, 44], yaw: 278, pel: [0, 0, 46], pitch: 52, spine: 16, head: -8, ...kneel };
const b23 = { base: [6, 26], yaw: 340, pel: [0, 0, 26], pitch: 84, twist: 120, spine: 28, head: 20 };
// across the back, knees to the chest
const a26 = { base: [34, 43], yaw: 288, pel: [0, 0, 46], pitch: 60, spine: 14, head: -20, ...kneel, kL: [1, 0.2, -0.6], kR: [1, -0.2, -0.6] };
const b26 = { base: [10, 13], yaw: 352, pel: [0, 0, 19], pitch: 84, twist: 186, spine: 18, head: 12 };
// out of the roll on the left side, back to A
const a29 = { base: [24, 40], yaw: 302, pel: [0, 0, 46], pitch: 72, spine: 16, head: -26, ...kneel, kL: [1, 0.2, -0.6], kR: [1, -0.2, -0.6] };
const b29 = { base: [13, 2], yaw: 358, pel: [0, 0, 20], pitch: 82, twist: -102, spine: 14, head: 0 };
// B turns to his stomach and gets the elbows and knees under him; A arrives on the hips
const a33 = { base: [8, 34], yaw: 324, pel: [0, 0, 48], pitch: 62, spine: 18, head: -30, fpL: -40, fpR: -70 };
const b33 = { base: [17, 0], yaw: 0, pel: [0, 0, 27], pitch: 89, twist: -34, spine: 0, head: -14, fpL: -75, fpR: -75 };

const knees = { fL: [48, 76, 11, 262], fR: [20, 78, 11, 262] };
const A16 = mat(a16, { fL: [36, 8, 14, 215], fR: [14, 28, 14, 200] });
const B16 = mat({ ...b16, eR: [1, 0, 0.8] }, { fL: [50, 74, 22], fR: [30, 84, 28] });
const B20 = lay(b20, { fL: [18, 13, -52], fR: [8, -12, -56], hL: [26, 30, 52], hR: [36, -20, 44] });
const B23 = lay(b23, { fL: [30, 12, -42], fR: [22, -10, -48], hL: [24, 32, 40], hR: [30, -22, 40] });
const B26 = lay(b26, { fL: [36, 10, -34], fR: [32, -10, -38], hL: [22, 34, 34], hR: [24, -32, 34] });
const B29 = lay(b29, { fL: [14, 0, -62], fR: [26, -8, -50], hL: [34, 6, 44] }, { hR: [58, -30, 9], kL: [0.3, -1, 0.1], eR: [0.2, -0.5, 0.8] });
const B33 = lay(b33, {}, { fL: [-34, 18, 11, 0], fR: [-38, -14, 11, 0], hL: [68, 28, 9], hR: [74, -24, 9], kL: [0.9, 0.3, -0.15], kR: [0.9, -0.3, -0.3], eL: [-0.4, 1, 0.1], eR: [-0.4, -1, 0.1] });

export default liftToes(single({
  id: 'ArmThrowScrap', name: 'Arm throw scrap', side: 'R', from: 'TIE', to: 'TOP', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    // A bows and pulls the arm down; B comes onto the shoulder but gets the free hand on A's hip
    [16, D(A16, { hL: WRIST, hR: arm(B16) }),
         D(B16, { hR: grip(A16, 0, 'spine_03', [13, -4, -2], { name: 'Right arm pulled over the shoulder' }), hL: grip(A16, 0, 'spine_01', [-12, 8, 2], { name: 'Left hand posts on the hip' }) }), { ease: 'out' }],
    // A is on the knees; B goes over the right shoulder tucked into a ball
    [20, mat({ ...a20, hR: arm(B20) }, { ...knees, hL: [14, -14, 50] }), B20],
    // B's right hip hits and he keeps rolling; the arm drags A forward off his base
    [23, mat(a23, { ...knees, hL: [58, 16, 46], hR: [32, 22, 46] }), B23, { easeB: 'in' }],
    // B is across his back for an instant, knees to the chest; A lunges for the chest and the arm slips out
    [26, mat({ ...a26, hL: grip(B26, 1, 'upperarm_r', [6, -4, 4], { name: 'Left hand on the near shoulder', blendOut: 2, extend: false }) }, { ...knees, hR: [38, 4, 44] }), B26],
    // B comes out on the left side with his back to A and reaches for the mat; A scrambles after the hips on the knees
    [29, mat({ ...a29, hR: grip(B29, 1, 'pelvis', [-4, -13, 4], { name: 'Right hand on the hip' }) }, { fL: [40, 76, 11, 290], fR: [8, 70, 11, 290], hL: [60, 24, 10] }),
         B29],
    // B turns to his stomach and pulls the knees under; A's chest lands on his back, right arm reaching around the waist
    [33, lay({ ...a33, hR: grip(B33, 1, 'spine_01', [-4, -13, 0], { name: 'Right arm over the far hip' }), hL: grip(B33, 1, 'spine_03', [-13, 6, -4], { name: 'Left hand on the back' }) },
           {}, { fL: [12, 66, 13, 310], fR: [-22, 48, 12, 320], kL: [0.8, -0.5, -0.3], kR: [0.8, -0.5, -0.5] }),
         B33],
    // B is on his base and tries to crawl out; A locks the waist from the left side
    [38, D(BASE_A, { base: [-10, 20], yaw: -14 }), D(BASE_B, { base: [20, 0] }), { ease: 'out' }],
    ...coverToTop(46),
  ],
  marks: [[BOUNDARY, 'Scrap', 'branch'], [16, 'Lift', 'event'], [23, 'Mat', 'event'], [26, 'Exposure', 'event'], [38, 'Control', 'event']],
}), { keep: [Base] });
