// Fireman's scrap drive (right), from the stuffed carry: A, still holding the arm and the leg under B's sprawl, sinks
// and pulls the arm tight, walks the knees round to the left and drives across until both knees are back under B's hips,
// dragging his chest forward onto the shoulders: the position is won back, B's toes are the last thing on the mat.
// Success ("Drive Opponent Success", Near-Pin): A comes up on the toes with B on the shoulders, drives around the corner,
// bows and dumps him off the front onto the back, turns in chest to chest; B bridges up into him and is settled (NEARFALL).
// Defense ("Drive Opponent Fail", Stalemate): B kicks the legs back again before the feet leave the mat; A is flattened
// under the second sprawl, loses the arm and the leg and turns in on hands and knees while B squares up on top with the
// front headlock (FRONTHEAD with the roles exchanged).
import { move, D, O } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { state, PA, PB, BRIDGE_A, BRIDGE_B } from '../../tools/poses_base.mjs';
import { mat, kn, knees, carry, dumpKeys, fmA, fsA, fsB, FS_A, FS_B, FS_HOLD, FS_STUFF, FS_FEET, FS_ARM, FS_LEG, FM_ARM } from './poses.mjs';
import { UNDER_REACH, nearGrip } from '../legs/poses.mjs';

const [FB2, FA2] = state('FRONTHEAD', true);            // A on hands and knees, B over him with the front headlock
const toes = { fpL: -45, fpR: -45 };
const KN = knees(fsA.base, fsA.yaw);
const held = { hL: FM_ARM, hR: FS_LEG };          // across under him the left hand is on the elbow, as in the loaded carry

// ---- setup: winning the position back
// (frame 0 is FIREMANS_SCRAP itself; its left-hand grip only gets a short release, because the hand leaves the triceps
// for the elbow in the few frames in which B's arm is dragged across)
const triOut = O(FS_ARM.on, FS_ARM.off, { name: FS_ARM.name, blendOut: 1 });
const FS_A0 = D(FS_A, { hL: triOut });
// A sinks and pulls the arm in tight; B answers by sprawling harder
const a4 = kn({ ...fsA, base: [5, 21], pel: [0, 0, 41], pitch: 72, head: -8, ...FS_HOLD }, KN);
const b6 = mat({ ...fsB, base: [74, 4], pel: [0, 0, 55], pitch: 56, head: -32, ...FS_STUFF }, FS_FEET);
// the left knee steps round and A starts to circle under the arm he holds
const K10 = knees([9, 19], 18);
const a10 = kn({ ...fsA, base: [9, 19], yaw: 18, pel: [0, 0, 45], pitch: 63, head: -18, ...FS_HOLD }, { fR: KN.fR });
const b12 = mat({ ...fsB, base: [73, 5], pel: [0, 0, 58], pitch: 52, stw: -8, head: -28, ...FS_STUFF }, FS_FEET);
// he drives across off the left leg, the right knee sliding in under B's hips; B is dragged forward and hops the feet in
const a15 = kn({ base: [24, 8], yaw: 42, pel: [0, 0, 45], pitch: 58, spine: 14, head: -22, ...FS_HOLD }, { fL: K10.fL });
const b16 = mat({ ...fsB, base: [66, 8], yaw: 186, pel: [0, 0, 62], pitch: 60, head: -30, ...FS_STUFF }, { fL: [100, -24, 13], fR: [108, 34, 13] });
// the left knee follows, both knees under, turning across; B's chest is pulled onto the shoulders, the feet dragging on the toes
const a20 = kn({ base: [32, -4], yaw: 70, pel: [0, 0, 44], pitch: 56, spine: 14, head: -24, hL: FS_ARM, hR: FS_LEG, eL: [0, 0.8, -0.6], eR: [0.2, -0.8, -0.5] });
const b21 = mat({ ...fsB, base: [58, 12], yaw: 188, pel: [0, 0, 70], pitch: 68, spine: 20, head: -20, ...FS_STUFF }, { fL: [94, -14, 15], fR: [102, 36, 15], hL: [34, -18, 52] });
// boundary: A is across under him again, hips still low; B's weight is on the shoulders, only the toes are down
// (the left hand changes from the triceps to the elbow here: the same place as FM_ARM, taken in one frame)
const elbowIn = O(FM_ARM.on, FM_ARM.off, { name: FM_ARM.name, blendIn: 1 });
const a25o = { ...fmA, base: [34, -14], yaw: 90, pel: [0, 0, 44], pitch: 54, spine: 14, head: -22, ...held, hL: elbowIn, ...toes };
const b25 = carry(a25o, { pitch: 72, spine: 18, head: -10, hyaw: 0, fpL: -55, fpR: -55 }, {}, { fL: [88, -2, 16], fR: [94, 38, 17], hLd: [8, 2, -39] });

// ---- success
// up on the toes: the feet leave the mat
const a30o = { ...fmA, base: [34, -10], yaw: 96, pel: [0, 0, 52], pitch: 30, head: -20, ...held, ...toes };
const b30 = carry(a30o, { yaw: 190, pitch: 88, head: 0 }, { fL: [40, 14, -48], fR: [28, -13, -56] });
// around the corner with him
const a38o = { ...fmA, base: [48, 18], yaw: 185, pel: [0, 0, 50], pitch: 30, head: -18, ...held, ...toes };
const b38 = carry(a38o, { yaw: 281, pitch: 88, head: 4 }, { fL: [30, 14, -58], fR: [26, -13, -56] });
// B bridges up into A and tries to turn in; A stays heavy on the chest and it is pressed flat
const a74 = D(PA, { pel: [-2, 0, 34], pitch: 76, head: -24 }), b74 = D(PB, { pel: [0, 0, 20], spine: -8, head: 0, hL: [52, -48, 18], hR: [50, 38, 24] });

// ---- defense: the second sprawl
const bFeet = { fL: [98, -26, 13], fR: [104, 26, 13] };                      // the feet of the front headlock
const b28 = nearGrip(mat({ ...fsB, base: [60, 14], yaw: 188, pel: [0, 0, 66], pitch: 62, head: -30, hL: FA2.hL }, { fL: [94, -14, 20], fR: [104, 26, 13], hR: [26, 40, 60] }));
const a29 = kn({ base: [30, -16], yaw: 84, pel: [0, 0, 41], pitch: 70, spine: 14, head: -8, hL: FM_ARM, eR: [0.3, -0.8, -0.4] }, { hR: [60, 26, 9] });
// A is flat on hands and knees and turns in to the legs; the arm is ripped out and goes around the neck
const a35 = kn({ base: [10, -22], yaw: 66, pel: [0, 0, 43], pitch: 72, spine: 14, head: -4 }, { hL: [10, 36, 9], hR: [48, 16, 9] });
const b35 = nearGrip(mat({ ...fsB, base: [62, 10], yaw: 186, pel: [0, 0, 62], pitch: 66, head: -32, hL: FA2.hL }, { ...bFeet, hR: [30, 32, 62] }));
const a42 = kn({ base: [-8, -18], yaw: 44, pel: [0, 0, 45], pitch: 76, spine: 14, head: -6 }, { hL: [16, 32, 9], hR: [36, 2, 9] });
const b42 = nearGrip(mat({ ...FA2, base: [64, 6], yaw: 184, pel: [0, 0, 60], pitch: 68 }, bFeet));
const a50 = kn({ base: [-24, -9], yaw: 20, pel: [0, 0, 46], pitch: 78, spine: 14, head: -8 }, { hL: [22, 26, 9], hR: [34, -10, 9] });
const b50 = nearGrip(mat({ ...FA2, base: [65, 2], yaw: 182, pel: [0, 0, 59], pitch: 66 }, bFeet));
// (until the last key A's hands are free and reach for B's knees, and B's grips are a hair off FA's: the clip ends exactly on the
// game's FRONTHEAD with the roles exchanged, A backing out to its place; see UNDER_REACH in ../legs/poses.mjs; 2026-12-01)
const a58 = mat({ ...FB2, base: [-42, -1], yaw: 3, ...UNDER_REACH }, { fL: [-85, 16, 11], fR: [-85, -14, 11] });
const b58 = nearGrip(mat({ ...FA2, base: [66, 0], pel: [0, 0, 60], pitch: 64 }, bFeet));

export default move({
  id: 'FiremansScrapDrive', name: "Fireman's scrap drive", side: 'R', from: 'FIREMANS_SCRAP', to: 'NEARFALL', failTo: 'FRONTHEAD (A bottom)', actor: 'A',
  share: { frame: 27, mode: 'avg' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, FS_A0, FS_B],
    [4, a4, null, { ease: 'out' }],
    [6, null, b6],
    [10, a10, null],
    [12, null, b12],
    [15, a15, null, { ease: 'out' }],
    [16, null, b16],
    [20, a20, null],
    [21, null, b21],
    [25, kn(a25o), b25, { easeA: 'in' }],
  ],
  success: [
    [30, kn(a30o), b30, { ease: 'out' }],
    [38, kn(a38o), b38],
    ...dumpKeys(45),
    [67, BRIDGE_A, BRIDGE_B],
    [74, ENDRUN(a74), b74],
    [82, PA, PB, { ease: 'out' }],
  ],
  defense: [
    [28, null, b28, { ease: 'out' }],
    [29, a29, null],
    [35, a35, b35],
    [42, a42, b42],
    [50, a50, b50],
    [58, a58, b58],
    [66, FB2, FA2, { ease: 'out' }],
  ],
  marks: { setup: [[15, 'Drive']], success: [[30, 'Lift'], [48, 'Exposure'], [52, 'Impact']], defense: [[28, 'Sprawl'], [35, 'Break'], [58, 'Stalemate']] },
});
