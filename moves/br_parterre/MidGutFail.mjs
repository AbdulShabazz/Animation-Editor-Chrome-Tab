// Mid gut wrench, fail (right). The setup is that of moves/parterre/MidGut.mjs: A squeezes the waist lock and steps in.
// The sloppiness: A pulls to load with his hips a hand's width away from B and the lock loose. B drives the near elbow
// up into it, gets the knees under him inside the open lock and turns in to his right, under A's left arm, to face him:
// the shoulder goes into A's belly, the arms close around the waist, and B drives through. A, who was hanging over B's
// back with nothing under him, is bowled over backward onto his back with B on top of him (exposure). A bridges, turns
// away to his left onto the belly and pushes up to the base; B stays on him, slides down to the hip and locks the waist:
// A is ridden on hands and knees (TOP with the roles exchanged).
import { single, D } from '../../tools/dsl.mjs';
import { gutTurn } from '../parterre/poses.mjs';
import Base from '../parterre/MidGut.mjs';
import { XT_A, XT_B, xtA, xtB, mat, kneeling } from './poses.mjs';

const T = gutTurn();
const boundary = Base.setup[Base.setup.length - 1][0];
const AFL = [-70, -53, 12], AFR = [-56, -79, 12];            // A's feet at the boundary (pair space)
const aLegs = { fLW: AFL, fRW: AFR, kLW: [0.5, 0.4, -0.8], kRW: [0.7, -0.5, -0.7], fyLW: 36, fyRW: 10 };

// B drives the near elbow up and back into the lock as A pulls
const b15 = D(T.set[1], { pel: [0, 0, 21], twist: 15, spine: -2, head: -10, hyaw: -40, hR: [38, -27, 22], eR: [-0.9, -0.5, 0.7], hL: [74, 22, 8], fL: [-62, 46, 14], fR: [-70, -18, 12] });
// A pulls with the arms, hips out: there is daylight between his belly and B's hip
const a16 = T.A(b15, .2, { lead: 8, head: -2, nudge: [-6, -9, 5], ...aLegs });
// B's knees come under him inside the open lock; A is carried up on his back, hands sliding
const b19 = mat({ base: [20, 4], yaw: -10, pel: [0, 0, 36], pitch: 82, spine: 0, head: -24, hyaw: -40, ...kneeling, fpL: -75, fpR: -75, eL: [-0.6, 0.6, 0.1], eR: [-0.5, -0.8, 0.4] },
  { fL: [-18, 24, 11], fR: [-14, -12, 11], hL: [78, 24, 8], hR: [62, -24, 10] });
const a20 = mat({ base: [-14, -35], yaw: 26, pel: [0, 0, 30], pitch: 58, twist: 14, spine: 12, head: -6, ...kneeling, eL: [0.3, 1, 0.2], eR: [0, -0.8, -0.6] },
  { fL: AFL, fR: AFR, hL: [32, 12, 46], hR: [26, -16, 30] });
// B turns in on the knees under A's left arm, shoulder into the belly; the lock is gone and A is stood up on his knees
const b23 = mat({ base: [22, 12], yaw: -78, pel: [0, 0, 40], pitch: 68, spine: 16, head: -14, hyaw: -20, ...kneeling, fpL: -75, fpR: -75 },
  { fL: [32, 50, 11], fR: [0, 44, 11], hL: [54, -40, 9], hR: [6, -44, 30] });
const a24 = mat({ base: [-20, -38], yaw: 32, pel: [0, 0, 36], pitch: 22, spine: 14, head: -2, ...kneeling, eL: [0.2, 0.9, 0.4], eR: [0.2, -0.9, 0.3] },
  { fL: [-64, -52, 12], fR: [-52, -76, 12], hL: [-8, 14, 72], hR: [2, -52, 52] });
// he comes up on the knees in front of A, chest to belly, the hands going to the waist
const b25 = mat({ base: [19, 15], yaw: -112, pel: [0, 0, 44], pitch: 46, spine: 14, head: -8, ...kneeling, fpL: -70, fpR: -70 },
  { fL: [46, 38, 11], fR: [18, 50, 11], hL: [0, -40, 44], hR: [-12, -20, 50] });
// both arms around the waist, head outside A's left hip, shoulder in the belly: B drives off the toes
const b27 = mat({ base: [11, 12], yaw: -145, pel: [0, 0, 42], pitch: 64, spine: 16, head: -20, hyaw: 20, ...kneeling, fpL: -60, fpR: -60 },
  { fL: [52, 22, 12], fR: [32, 46, 12], hL: [-16, -50, 36], hR: [-38, -30, 40] });
const a28 = mat({ base: [-26, -42], yaw: 30, pel: [0, 0, 32], pitch: -12, spine: 16, head: 6, kL: [1, 0.4, 0.2], kR: [1, -0.4, 0.2], fpL: -40, fpR: -40, eL: [0, 0.9, 0.4], eR: [0, -0.9, 0.4] },
  { fL: [-52, -46, 13], fR: [-42, -68, 13], hL: [-2, -22, 62], hR: [-18, -64, 58] });
// A goes over on his back, the legs kicked up either side of B, who lands on top of him chest to chest
const b31 = mat({ base: [-2, -8], yaw: 212, pel: [0, 0, 42], pitch: 70, spine: 16, head: -24, hyaw: 20, kL: [0.6, 0.5, -0.6], kR: [0.6, -0.5, -0.6], fpL: -50, fpR: -50 },
  { fL: [46, -6, 12], fR: [38, 26, 12], hL: [-42, -58, 26], hR: [-58, -30, 30] });
const a32 = mat({ base: [-36, -42], yaw: 205, pel: [0, 0, 19], pitch: 76, twist: 180, spine: 6, head: 16, kL: [-0.2, -0.8, 0.6], kR: [-0.2, 0.8, 0.6], fpL: -20, fpR: -20, fyL: 180, fyR: 180 },
  { fL: [-22, 10, 24], fR: [0, -78, 28], hL: [-70, -18, 30], hR: [-88, -78, 22] });
const b36 = mat({ base: [-24, -34], yaw: 206, pel: [0, 0, 38], pitch: 76, spine: 10, head: -22, hyaw: 30, kL: [0.5, 0.6, -0.6], kR: [0.5, -0.6, -0.6], fpL: -60, fpR: -60 },
  { fL: [38, -46, 12], fR: [36, -14, 12], hL: [-64, -84, 9], hR: [-88, -30, 9] });
const a37 = mat({ base: [-37, -42], yaw: 205, pel: [0, 0, 15], pitch: 88, twist: 180, spine: -2, head: 8, kL: [-0.2, -0.9, 0.5], kR: [-0.2, 0.9, 0.5], fpL: 0, fpR: 0, fyL: 180, fyR: 180 },
  { fL: [-16, 12, 14], fR: [6, -80, 14], hL: [-62, -18, 26], hR: [-76, -86, 20] });
// A bridges and turns away to his left; B rides the turn on his back
const a42 = mat({ base: [-36, -32], yaw: 200, pel: [0, 0, 25], pitch: 84, twist: 248, spine: -8, head: -6, hyaw: -20, kL: [0.2, -1, 0.1], kR: [0.1, -0.8, 0.6], fpL: -30, fpR: -30 },
  { fL: [4, 4, 13], fR: [0, -30, 22], hL: [-78, -8, 9], hR: [-86, -20, 18] });
const b42 = mat({ base: [-13, -43], yaw: 194, pel: [0, 0, 49], pitch: 68, spine: 16, head: -26, kL: [0.6, 0.4, -0.6], kR: [0.8, -0.2, -0.6], fpL: -50, fpR: -65 },
  { fL: [28, -68, 12], fR: [44, -34, 12], hL: [-56, -58, 42], hR: [-48, -24, 48] });
const a47 = mat({ base: [-33, -13], yaw: 190, pel: [0, 0, 24], pitch: 86, twist: 332, spine: -8, head: -22, kL: [0.1, 1, -0.6], kR: [0.2, -1, -0.3], fpL: -70, fpR: -50, eL: [-0.5, 0.7, 0.3], eR: [-0.5, -0.7, 0.5] },
  { fL: [16, -6, 12], fR: [10, 8, 18], hL: [-80, -30, 8], hR: [-84, 6, 9] });
const b47 = mat({ ...XT_B, base: [-1, -35], yaw: 182, pel: [0, 0, 46], pitch: 70, head: -32, fpL: -50 }, { fL: [22, -60, 12], fR: [46, -36, 11] });
// up to the base with B on the hip
const a52 = xtA({ base: [-25, -3], yaw: 181, pel: [0, 0, 41], pitch: 86, head: -26 }, { fL: [15, -11, 11], hL: [-80, -24, 8], hR: [-80, 20, 8] });
const b53 = xtB({ base: [7, -25], yaw: 170, pel: [0, 0, 52], pitch: 64, fpL: -20 }, { fL: [0, -52, 13], fR: [44, -29, 11] });
// A tries to push back into him and stand; B drops his weight and holds him down
const a60 = xtA({ base: [-20, 0], pel: [0, 0, 47], pitch: 80, spine: 2, head: -14 }, { hL: [-74, -22, 8], hR: [-74, 22, 8] });
const b60 = xtB({ base: [7, -20], pel: [0, 0, 56], pitch: 60, head: -34 });

export default single({
  id: 'MidGutFail', name: 'Mid gut wrench, fail', side: 'R', from: 'GUT', to: 'TOP (A bottom)',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    [15, null, b15, { ease: 'out' }],
    [16, a16, null, { ease: 'out' }],
    [19, null, b19],
    [20, a20, null],
    [23, null, b23],
    [24, a24, null],
    [25, null, b25],
    [27, null, b27],
    [28, a28, null],
    [31, null, b31, { ease: 'out' }],
    [32, a32, null, { ease: 'in' }],
    [36, null, b36],
    [37, a37, null, { ease: 'out' }],
    [42, a42, b42],
    [47, a47, b47],
    [52, a52, null],
    [53, null, b53],
    [60, a60, b60],
    [68, XT_A, XT_B, { ease: 'out', reseat: true }],
  ],
  marks: [[boundary, 'Defense', 'branch'], [19, 'Lock slips', 'event'], [23, 'Break', 'event'], [36, 'Exposure', 'event'], [53, 'Control', 'event']],
});
