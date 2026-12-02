// Fireman's drive (right), from the loaded carry: A sits back on the heels, tucks the toes and dips under the weight,
// then comes up on the toes pulling the arm down and lifting the leg.
// Success ("Drive Opponent Success", Near-Pin): A drives off the toes around the corner to the left with B on the shoulders,
// bows and dumps him off the front onto the back, keeps the arm and turns in chest to chest; B bridges and is settled (NEARFALL).
// Defense ("Drive Opponent Fail", Stalemate): B kicks the free leg down and posts the left hand and the left foot on the mat;
// the base holds, A buckles under the weight, loses the leg and the arm and turns in to the legs on hands and knees while
// B sprawls back and settles on top of him with the front headlock (FRONTHEAD with the roles exchanged).
import { move, D } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { state, PA, PB } from '../../tools/poses_base.mjs';
import { ARCH_B, COVER_A } from '../throws/poses.mjs';
import { mat, grip, kn, knees, carry, dumpKeys, fmA, FM_A, FM_B } from './poses.mjs';
import { UNDER_REACH, nearGrip } from '../legs/poses.mjs';

const [FB2, FA2] = state('FRONTHEAD', true);            // A on hands and knees, B over him with the front headlock
const toes = { fpL: -45, fpR: -45 };
const FMK = knees(fmA.base, fmA.yaw);                   // the knees stay where they are in the carry while A sits back and dips

// ---- setup
// A sits back and tucks the toes, pulling the arm down; B kicks the free leg and pushes off the back
const a5o = { ...fmA, base: [22, -15], pel: [0, 0, 46], pitch: 34, head: -16, ...toes };
const b5 = carry(a5o, { pitch: 86, roll: 4, head: -10, hyaw: 30 }, { fL: [16, 16, -68], fR: [24, -13, -58] },
  { hL: grip(a5o, 0, 'spine_03', [-13, 6, 0], { name: 'Left hand pushes on the back' }) });
// A dips under the weight; B hangs heavier and reaches down
const a11o = { ...fmA, base: [23, -17], pel: [0, 0, 43], pitch: 40, spine: 15, head: -12, ...toes };
const b11 = carry(a11o, { pitch: 90, spine: 20, head: 6 }, { fL: [30, 14, -58], fR: [24, -13, -58] }, { hLd: [-13, 4, -42] });
// boundary: up on the toes, hips rising, the corner started; the arm pulled down, the leg lifted, B's head going down
const a18o = { ...fmA, base: [24, -10], yaw: 102, pel: [0, 0, 57], pitch: 22, spine: 10, stw: 6, head: -22, ...toes };
const b18 = carry(a18o, { yaw: 198, pitch: 95, spine: 18, head: 6 }, { fL: [26, 14, -60], fR: [18, -13, -62] }, { hLd: [-12, 4, -43] });

// ---- success: around the corner and off the front
const a26o = { ...fmA, base: [46, 18], yaw: 185, pel: [0, 0, 52], pitch: 28, head: -18, ...toes };
const b26 = carry(a26o, { yaw: 281, pitch: 92, head: 4 }, { fL: [34, 14, -52], fR: [26, -13, -56] });   // pitch 92 (was 88): the arm grip holds after the shared key (2026-12-01)
// B bridges and turns in, A rides it with the hips high; the bridge is pressed flat again
const a64 = D(PA, { pel: [-2, 0, 34], pitch: 76, head: -24 }), b64 = D(PB, { pel: [0, 0, 19], spine: -10, head: -4, hL: [52, -48, 18], fL: [-40, -24, 14] });

// ---- defense: the post
// B kicks the free leg down and throws the left hand at the mat; A's drive stalls
const a22o = { ...fmA, base: [25, -14], yaw: 104, pel: [0, 0, 48], pitch: 50, spine: 14, head: -14, ...toes };
const b22 = carry(a22o, { yaw: 196, pitch: 106, twist: -12, spine: 16, head: -14, fpL: -30, fpR: -40, kR: [-0.3, 0.6, -0.7] }, {}, { fL: [48, 8, 36], fR: [58, 44, 52], hLd: [-4, -2, -44] }, [-7.8, 3, 17]);
// the hand and the foot are on the mat: B stands over him like a bridge; A buckles forward under the weight and
// has to let the arm go to catch himself on the left hand
const a27o = { ...fmA, base: [24, -24], yaw: 100, pel: [0, 0, 40], pitch: 70, spine: 18, head: -6, eL: [-0.3, 0.6, -0.4], ...toes };
const a27 = kn(a27o, { hL: [-10, 30, 9] });
const b27 = carry(a27o, { yaw: 196, pitch: 118, twist: -26, spine: 18, head: -26, fpL: -15, fpR: -40, kR: [-0.3, 0.6, -0.7] }, {}, { fL: [50, 4, 14], fR: [52, 46, 32], hL: [-6, -4, 9] }, [-7.8, 8, 22]);
// B kicks the held leg free and slides the hips down A's right side; A goes to the hands and turns in to the legs
const a33 = kn({ base: [4, -23], yaw: 80, pel: [0, 0, 43], pitch: 70, spine: 14, head: -4 }, { hL: [-4, 30, 9], hR: grip({ base: [44, 20], yaw: 192, pel: [0, 0, 76], pitch: 96 }, 1, 'thigh_r', [-6, 6, -8], { name: 'Right arm losing the leg' }) });
const b33 = nearGrip(mat({ base: [44, 20], yaw: 192, pel: [0, 0, 76], pitch: 96, twist: -8, spine: 20, head: -28, fpL: -30, fpR: -35, hL: FA2.hL }, { fL: [72, -8, 22], fR: [82, 40, 22], hR: [10, 36, 66] }));
const a40 = kn({ base: [-16, -22], yaw: 52, pel: [0, 0, 45], pitch: 74, spine: 14, head: -6 }, { hL: [10, 30, 9], hR: [30, 4, 9] });
const b40 = nearGrip(mat({ base: [54, 10], yaw: 186, pel: [0, 0, 66], pitch: 78, spine: 22, head: -34, fpL: -40, fpR: -40, hL: FA2.hL, hR: FA2.hR }, { fL: [98, -26, 13], fR: [104, 26, 13] }));
const a48d = kn({ base: [-29, -11], yaw: 24, pel: [0, 0, 46], pitch: 78, spine: 14, head: -8 }, { hL: [22, 26, 9], hR: [34, -8, 9] });
const bFeet = { fL: [98, -26, 13], fR: [104, 26, 13] };                      // the feet of the front headlock
const b48d = nearGrip(mat({ ...FA2, base: [60, 4], yaw: 182, pel: [0, 0, 61], pitch: 70 }, bFeet));
// (until the last key A's hands are free and reach for B's knees, and B's grips are a hair off FA's: the clip ends exactly on the
// game's FRONTHEAD with the roles exchanged, A backing out to its place; see UNDER_REACH in ../legs/poses.mjs; 2026-12-01)
const a56 = mat({ ...FB2, base: [-42, -1], yaw: 3, ...UNDER_REACH }, { fL: [-85, 16, 11], fR: [-85, -14, 11] });
const b56 = nearGrip(mat({ ...FA2, base: [66, 0], pel: [0, 0, 60], pitch: 64 }, bFeet));

export default move({
  id: 'FiremansDrive', name: "Fireman's drive", side: 'R', from: 'FIREMANS', to: 'NEARFALL', failTo: 'FRONTHEAD (A bottom)', actor: 'A',
  setup: [
    [0, FM_A, FM_B],
    [5, kn(a5o, FMK), b5],
    [11, kn(a11o, FMK), b11, { ease: 'out' }],
    [18, kn(a18o), b18, { ease: 'in' }],
  ],
  success: [
    [26, kn(a26o), b26],
    ...dumpKeys(34),
    [56, COVER_A, ARCH_B],
    [64, ENDRUN(a64), b64],
    [72, PA, PB, { ease: 'out' }],
  ],
  defense: [
    [22, kn(a22o), b22, { ease: 'out' }],
    [27, a27, b27],
    [33, a33, b33],
    [40, a40, b40],
    [48, a48d, b48d],
    [56, a56, b56],
    [64, FB2, FA2, { ease: 'out' }],
  ],
  marks: { success: [[26, 'Drive'], [37, 'Exposure'], [41, 'Impact'], [56, 'Bridge']], defense: [[22, 'Post'], [33, 'Break'], [56, 'Stalemate']] },
});
