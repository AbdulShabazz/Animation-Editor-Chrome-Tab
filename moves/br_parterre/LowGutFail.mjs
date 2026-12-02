// Low gut wrench, fail (right). The setup is that of moves/parterre/LowGutWrench.mjs: the lock slides down to the hips
// and A steps in. The sloppiness: A never gets his hips under B. He posts a foot, comes up into a squat and tries to
// heave B off the mat with the arms and the back, and B answers by making himself long: belly down, legs straight and
// together. The lock has nothing to hold: it slides down the thighs and pops off over the knees as B drags himself
// forward, and A, still pulling, goes over backward onto his seat. B gets the knees under him, springs to his feet,
// turns on A and drops on the hips while A turns over his left hand to get to his knees; B's knee comes down beside
// him, the arm goes around the waist and A is ridden on hands and knees (TOP with the roles exchanged).
import { single, D } from '../../tools/dsl.mjs';
import { GUT_B, LOW_L, LOW_R, gutTurn } from '../parterre/poses.mjs';
import Base from '../parterre/LowGutWrench.mjs';
import { XT_A, XT_B, xtA, xtB, mat, kneeling } from './poses.mjs';

const T = gutTurn({ L: LOW_L, R: LOW_R, up: -9 });
const boundary = Base.setup[Base.setup.length - 1][0];
const AFR = [-65, -79, 12];                                  // A's right foot at the boundary (pair space)
const POST = [-12, -36, 14, 25], STEP = [-30, -66, 14, 5];   // the feet of his squat: left posted first, then the right
const squat = { kL: [0.9, 0.3, 0.5], kR: [0.9, -0.4, 0.4], fpL: 0, fpR: 0 };

// B makes himself long: belly down, legs straight and together, far arm posted
const b16 = D(GUT_B, { base: [22, 2], pel: [0, 0, 15], twist: 4, spine: -4, head: -10, hyaw: -32, hL: [54, 44, 8], eL: [-0.3, 0.6, 0.7], hR: [60, -36, 8],
  fL: [-72, 18, 12], fR: [-74, -12, 12], kL: [0.1, 0.4, -1], kR: [0.1, -0.4, -1] });
// A posts the left foot beside B's hip and heaves with the arms, chest up and hips out: nothing comes up
const a17 = T.A(b16, .1, { lead: 6, spine: 8, head: 0, nudge: [-6, -3, 5], fLW: POST.slice(0, 3), kLW: [0.7, 0.1, 0.7], fpL: 0, fyLW: 25, fRW: AFR, kRW: [0.7, -0.5, -0.7], fyRW: 10 });
// B pulls himself forward; A is up in a squat, the lock already down on the thighs
const b20 = D(b16, { base: [26, 2], twist: 0, head: -18, hyaw: -20, hL: [62, 34, 8], hR: [64, -30, 8], fL: [-73, 14, 12], fR: [-74, -10, 12] });
const a21 = mat({ base: [-24, -37], yaw: 30, pel: [0, 0, 27], pitch: 54, twist: 12, spine: 10, head: 6, hyaw: 10, ...squat, eL: [0, 0.7, -0.7], eR: [0, -0.7, -0.7] },
  { fL: POST, fR: STEP, hL: [8, 6, 14], hR: [6, -12, 11] });
// B drags the knees out of the loop; the lock pops off and A's own pull takes him over backward
const b24 = D(b16, { base: [31, 2], pel: [0, 0, 17], twist: -4, spine: -10, head: -26, hyaw: 20, hL: [66, 28, 8], hR: [62, -30, 8],
  fL: [-64, 14, 12], fR: [-60, -12, 12], fpL: -75, fpR: -75, kL: [0.3, 1, -0.4], kR: [0.3, -1, -0.4] });
const a25 = mat({ base: [-33, -41], yaw: 26, pel: [0, 0, 27], pitch: 6, spine: 16, head: 10, ...squat }, { fL: POST, fR: STEP, hL: [-10, -14, 58], hR: [-14, -46, 54] });
// he lands on his seat, the left hand going back to catch him
const a29 = mat({ base: [-44, -45], yaw: 24, pel: [0, 0, 18], pitch: -54, spine: 30, head: 10, kL: [0.6, 0.2, 0.8], kR: [0.6, -0.3, 0.8], fpL: 10, fpR: 10, eL: [-0.5, 0.6, 0.3] },
  { fL: POST, fR: [-28, -64, 14, 5], hL: [-82, -34, 8], hR: [-50, -74, 34] });
// B has the knees under him and pushes up
const b28 = mat({ base: [34, 0], yaw: 0, pel: [0, 0, 38], pitch: 84, spine: -2, head: -30, hyaw: -30, ...kneeling, fpL: -75, fpR: -75, eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1] },
  { fL: [-4, 16, 11], fR: [-2, -16, 11], hL: [94, 22, 8], hR: [92, -22, 8] });
// B is on his feet in a crouch and turns to his right, toward A
const b32 = mat({ base: [30, -6], yaw: -45, pel: [0, 0, 58], pitch: 52, spine: 22, head: -30 }, { fL: [34, 20, 14, -20], fR: [4, -16, 14, -70], hL: [50, -30, 52], hR: [34, -46, 48] });
const b36 = mat({ base: [24, -18], yaw: -125, pel: [0, 0, 60], pitch: 50, spine: 22, head: -28 }, { fL: [36, 8, 14, -100], fR: [4, -42, 14, -140], hL: [2, -52, 52], hR: [-12, -32, 54] });
// A turns over the posted hand: the hips come up and round, the knees go down
const a33 = mat({ base: [-39, -32], yaw: 196, pel: [0, 0, 32], pitch: 50, twist: 250, spine: 18, head: -10, kL: [0.6, -0.8, -0.1], kR: [0.3, -0.8, 0.5], fpL: -40, fpR: -20, eL: [-0.3, -0.3, -0.9] },
  { fL: [-4, -32, 13], fR: [-20, -54, 18], hL: [-82, -34, 8], hR: [-66, -30, 52] });
const a37 = mat({ base: [-31, -15], yaw: 188, pel: [0, 0, 43], pitch: 74, twist: 322, spine: 6, head: -18, kL: [1, -0.2, -0.45], kR: [0.8, -0.5, -0.1], fpL: -65, fpR: -45 },
  { fL: [6, -26, 12], fR: [-4, -22, 20], hL: [-80, -30, 8], hR: [-84, 2, 26] });
const a42 = xtA({ base: [-25, -5], yaw: 182, pel: [0, 0, 44], pitch: 84, head: -20 }, { fL: [12, -18, 11], fR: [10, 8, 13], hL: [-80, -26, 8], hR: [-80, 16, 8] });
// B drops on the hips from behind as A gets to hands and knees
const b41 = mat({ base: [16, -26], yaw: -168, pel: [0, 0, 58], pitch: 56, spine: 22, head: -32 }, { fL: [0, -56, 14, 190], fR: [44, -30, 14, 180], hL: [-26, -24, 56], hR: [-20, 2, 58] });
const a47 = xtA({ base: [-23, -1], yaw: 180, pel: [0, 0, 45], pitch: 84, head: -22 }, { hL: [-80, -22, 8], hR: [-80, 22, 8] });
const b47 = xtB({ base: [9, -21], yaw: 168, pel: [0, 0, 55], pitch: 60, fpR: -60 }, { fR: [44, -27, 13] });
// A sits back and reaches for the hand on his waist to get up; B sinks his weight on the hips and breaks him back down
const a54 = xtA({ base: [-20, 0], pel: [0, 0, 47], pitch: 80, spine: 2, head: -14 }, { hL: [-74, -22, 8], hR: [-26, 16, 42] });
const b54 = xtB({ pel: [0, 0, 57], pitch: 58, head: -34 });
const a62 = xtA({ pel: [0, 0, 44], pitch: 87, spine: -6, head: -34 });
const b62 = xtB({ base: [5, -20], pel: [0, 0, 52], pitch: 65, spine: 22, head: -40 });

export default single({
  id: 'LowGutFail', name: 'Low gut wrench, fail', side: 'R', from: 'GUT', to: 'TOP (A bottom)',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    [16, null, b16, { ease: 'out' }],
    [17, a17, null, { ease: 'out' }],
    [20, null, b20],
    [21, a21, null],
    [24, null, b24],
    [25, a25, null],
    [28, null, b28, { ease: 'out' }],
    [29, a29, null, { ease: 'in' }],
    [32, null, b32],
    [33, a33, null],
    [36, null, b36],
    [37, a37, null],
    [41, null, b41],
    [42, a42, null],
    [47, a47, b47, { ease: 'out' }],
    [54, a54, b54],
    [62, a62, b62],
    [70, XT_A, XT_B, { ease: 'out', reseat: true }],
  ],
  marks: [[boundary, 'Defense', 'branch'], [21, 'Lock slips', 'event'], [25, 'Break', 'event'], [29, 'Mat', 'event'], [47, 'Control', 'event']],
});
