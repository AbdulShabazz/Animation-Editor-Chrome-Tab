// High gut wrench, fail (right). The setup is that of moves/parterre/HighGut.mjs: the lock walks up under B's arms and
// A steps in. The sloppiness: the lock is loose and far too high, A lifts with the back and leaves the legs trailing
// behind him. B pinches the elbows, digs the toes in and drives forward on the forearms: the lock slides down the ribs
// to the hips, down the thighs and off, and A is left stretched out flat on his belly behind him. B gets the knees
// under him, turns round to his right on hands and knees and comes back at A's side as A pushes up; he catches the
// hips, A turns away from him to get his base, and B covers from behind and locks the waist: A is ridden on hands and
// knees (TOP with the roles exchanged).
import { single, D } from '../../tools/dsl.mjs';
import { OB, KB } from '../../tools/poses_base.mjs';
import { GUT_B, HIGH_L, HIGH_R, LOW_L, LOW_R, gutTurn, LEGS_BACK } from '../parterre/poses.mjs';
import Base from '../parterre/HighGut.mjs';
import { XT_A, XT_B, xtA, xtB, mat } from './poses.mjs';

const T = gutTurn({ L: HIGH_L, R: HIGH_R, up: 15 });
const boundary = Base.setup[Base.setup.length - 1][0];

// B pinches the elbows down on the lock and digs the toes in
const b16 = D(GUT_B, { base: [25, 1], pel: [0, 0, 17], twist: 8, spine: -6, head: -24, hyaw: 0,
  hL: [45, 19, 8], hR: [45, -19, 8], eL: [-1, 0.2, 0.1], eR: [-1, -0.2, 0.1], fL: [-72, 30, 12], fR: [-73, -20, 12], fpL: -60, fpR: -60 });
// A lifts with the back, the legs trailing: the chest rides up and nothing is under B's hip
const a18 = T.A(b16, .2, { lead: 8, spine: 12, head: -4, ...LEGS_BACK });
// B drives forward out of it: the lock slides down the ribs to the hips, A is stretched out behind
const b22 = D(b16, { base: [40, 2], pel: [0, 0, 15], twist: 0, spine: -12, head: -32, hL: [48, 18, 8], hR: [50, -18, 8], fL: [-73, 26, 12], fR: [-70, -18, 12], fpL: -75, fpR: -75 });
const a24 = T.A(b22, .1, { lead: 4, spine: 10, head: 2, hyaw: 10, nudge: [-25, -2, -3], hL: LOW_L, hR: LOW_R, ...LEGS_BACK });
// a second pull and the knees come up through the arms; A is flat on his belly with nothing in his hands
const b27 = D(b22, { base: [58, 3], pel: [0, 0, 26], pitch: 86, spine: -8, head: -30, hL: [50, 20, 8], hR: [48, -20, 8], fL: [-50, 22, 12], fR: [-52, -12, 12], kL: [0.8, 0.5, -0.6], kR: [0.9, -0.2, -0.6] });
const a29 = mat({ ...KB, base: [-2, -36], yaw: 8, pel: [0, 0, 15], pitch: 87, spine: -8, head: -26, hyaw: 20, eL: [-0.2, 0.8, -0.4], eR: [-0.2, -0.8, -0.4] },
  { fL: [-70, -52, 12], fR: [-58, -84, 12], hL: [66, -8, 9], hR: [72, -44, 9] });
// B is up on hands and knees, free, and turns to his right
const hands = { hL: [56, 22, 8], hR: [56, -22, 8] };
const b31 = D(OB, { base: [62, 2], yaw: -14, pel: [0, 0, 44], pitch: 84, head: -30, hyaw: -40, ...hands });
const b36 = D(OB, { base: [58, -22], yaw: -86, pel: [0, 0, 46], pitch: 82, spine: 4, head: -30, hyaw: -30, ...hands });
// A pushes up on the hands and gets the knees under him
const a34 = mat({ ...KB, base: [-22, -40], yaw: 10, pel: [0, 0, 30], pitch: 78, spine: 2, head: -34, hyaw: -20, eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1],
  fpL: -75, fpR: -75, kL: [1, 0.3, -0.6], kR: [1, -0.3, -0.6] }, { fL: [-62, -30, 12], fR: [-56, -62, 12], hL: [24, -12, 8], hR: [30, -52, 8] });
const crawl = (base, yaw, o = {}) => D(XT_A, { base, yaw, pel: [0, 0, 44], pitch: 84, head: -28, ...hands, ...o });
const a39 = crawl([-26, -40], 28, { pel: [0, 0, 43], head: -34, hyaw: -40 });
// B comes round to A's hips; A turns away from him and crawls off
const b41 = D(OB, { base: [38, -46], yaw: -150, pel: [0, 0, 48], pitch: 76, spine: 12, head: -30, hL: [54, 24, 8], hR: [46, -8, 32] });
const a44 = crawl([-24, -28], 76, { hyaw: -30 });
const b46 = mat({ ...OB, base: [22, -40], yaw: 172, pel: [0, 0, 54], pitch: 64, spine: 18, head: -34, fpL: -60 }, { fL: [52, -62, 12], fR: [58, -32, 11], hL: [-22, -46, 50], hR: [-14, -20, 54] });
const a50 = crawl([-22, -13], 128, { hyaw: -20 });
// he covers the hips from behind: the arm goes around the waist, the left foot steps up
const b52 = xtB({ base: [12, -29], yaw: 172, pel: [0, 0, 52], pitch: 64, fpL: -40 }, { fL: [24, -56, 13], fR: [48, -30, 11], hL: [-28, -34, 50] });
const a56 = crawl([-22, -3], 170, { pel: [0, 0, 45], head: -26 });
const b58 = xtB({ base: [7, -22], yaw: 168, pel: [0, 0, 55], pitch: 61 }, { fL: [-4, -50, 14] });
// A is pressed down on the base
const a64 = xtA({ pel: [0, 0, 43], pitch: 87, spine: -6, head: -36 });
const b64 = xtB({ base: [5, -20], pel: [0, 0, 52], pitch: 65, spine: 22, head: -40 });

export default single({
  id: 'HighGutFail', name: 'High gut wrench, fail', side: 'R', from: 'GUT', to: 'TOP (A bottom)',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    [16, null, b16, { ease: 'out' }],
    [18, a18, null, { ease: 'out' }],
    [22, null, b22, { ease: 'out' }],
    [24, a24, null],
    [27, null, b27],
    [29, a29, null],
    [31, null, b31],
    [34, a34, null],
    [36, null, b36],
    [39, a39, null],
    [41, null, b41],
    [44, a44, null],
    [46, null, b46],
    [50, a50, null],
    [52, null, b52],
    [56, a56, null],
    [58, null, b58, { ease: 'out' }],
    [64, a64, b64],
    [72, XT_A, XT_B, { ease: 'out', reseat: true }],
  ],
  marks: [[boundary, 'Defense', 'branch'], [22, 'Lock slips', 'event'], [29, 'Break', 'event'], [58, 'Control', 'event']],
});
