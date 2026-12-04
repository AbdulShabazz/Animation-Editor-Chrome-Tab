// Head chancery: drive the opponent (right). Setup: A squeezes the head and the hooked arm, lifts B's elbow and walks the
// feet in until the hips are under him; B pushes on the hip and moves the post wider.
// Follow-through ("Drive Opponent Success", near-pin): A drives off the toes along B's side toward his hips with the head
// locked under the arm. B's head is carried round under A's chest, the trapped right arm cannot post and the shoulder
// goes to the mat: he is turned over the trapped arm onto the right side and on to the back, the legs swinging away.
// A walks round with the chest on him, lets the head go for the near leg and slides the hooking arm up round the neck;
// B lands turned toward A on the near shoulder and fights the exposure without coming off the mat, and is driven flat
// at the end (NEARFALL).
// Defense ("Drive Opponent Fail", stalemate): B kicks the left knee out, sits the hips back behind the knees and gets the
// head up; A is carried up on the shoulder and cannot turn him, walks back round in front of the head and sprawls on it
// while B reaches for the legs again (FRONTHEAD).
// Calmed 2026-12-03 (no bridge off the mat after the landing: B stays down on the near shoulder and is flattened at the end; in the defense no stretch forward
// and back by B and no last sprawl by A: one settle, then the hold; see CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { FA, FB, FB0, PA, PB } from '../../tools/poses_base.mjs';
import { toQ, Q, V, up, out, KNEEL, CH_A, CH_B, cha, chb } from './poses.mjs';

const fa = { ...toQ(FA), eRw: [-0.4, -0.7, -0.5] }, fb = toQ(FB), pa = toQ(PA), pb = toQ(PB);
const HEAD = O('neck_01', [6, 5, -11.5], { name: 'Right arm cranks the head' });
const HIP = O('thigh_l', [8, -6, 0.5], { name: 'Right hand pushes on the hip' }), B_ELBOW = O('lowerarm_r', [0, -4, 2], { name: 'Left hand on the elbow of the head arm' });
// the hook on B's right arm, seated afresh on every key of the turn (the arm turns over with him)
const hook = (x, y, z) => O('upperarm_r', [x, y, z], { name: 'Left arm keeps the hooked arm' });
const LEG = O('thigh_r', [-12, -10, 6.5], { name: 'Right hand takes the near leg' }), NECK = O('neck_01', [6, -8, -1.5], { name: 'Left arm round the neck' });
const SHOULDER = O('upperarm_r', [4, 6, -7.5], { name: 'Left hand slips back to the shoulder' }), FAR = O('spine_03', [6, -8, 10], { name: 'Left hand over the far shoulder' });
// A's feet: the chancery marks, the steps in (setup), and the walk round to the near-fall
const L0 = cha.fL, R0 = cha.fR, L1 = [-38, 84, 13], R1 = [-68, 60, 13];
const walk = [[[-24, 92, 13], [-54, 72, 13]], [[-6, 100, 13], [-34, 86, 13]], [[16, 108, 13], [-14, 98, 13]], [[36, 114, 13], [0, 108, 13]], [[52, 118, 12], [6, 116, 12]]];
const drive = (i, x, y, yaw, z, pitch, o = {}) => V(cha, x, y, yaw, z, pitch, { fL: walk[i][0], fR: walk[i][1], ...o });
// B turned over the trapped arm: the body swings round (yaw 180 -> 0) while it rolls over the right side (twist 0 -> 180);
// l / r are the ankles as [back, side, up] of the turning body, h the free left hand and t the trapped right hand (pair space)
const turn = (x, y, yaw, z, twist, l, r, h, t, o = {}) => Q({ ...chb, base: [x, y], yaw, pel: [0, 0, z], pitch: 84, twist, eL: null, eR: null,
  fL: out([x, y], yaw, l), fR: out([x, y], yaw, r), fyL: 186 - yaw, fyR: 186 - yaw, hL: h, hR: t, ...o });
const back = (x, y, z, o = {}) => Q({ ...pb, base: [x, y], pel: [0, 0, z], ...o });

// boundary: A's hips are in and loaded, the hooked elbow is lifted; B's weight is on the left hand and the left knee
const A18 = V(cha, -29, 42, -45, 46, 54, { hR: HEAD, shL: 14, fL: L1, fR: R1 });
const B18 = V(chb, 40, -1, 180, 44, 77, { roll: -8, head: 0, hR: HIP, hL: [-8, -36, 8] });

export default move({
  id: 'ChanceryDrive', name: 'Head chancery, drive the opponent', side: 'R', from: 'CHANCERY', to: 'NEARFALL', failTo: 'FRONTHEAD', actor: 'A',
  share: { frame: 19, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, CH_A, CH_B],
    // A squeezes and lifts the hooked elbow; B's right shoulder comes up and he pushes on the hip
    [4, V(cha, -34, 42, -42, 49, 51, { hR: HEAD, shL: 12 }), null],
    [5, null, V(chb, 40, 0, 180, 44, 75, { roll: -6, head: -2, hR: HIP })],
    // A walks the feet in, right then left; B moves the post wider
    [8, V(cha, -33, 42, -43, 48, 52, { hR: HEAD, shL: 14, fR: up(R0, R1) }), null],
    [10, null, V(chb, 41, -1, 180, 44, 76, { roll: -8, head: 0, hR: HIP, hL: [-10, -33, 16] })],
    [12, V(cha, -31, 42, -44, 47, 53, { hR: HEAD, shL: 14, fR: R1, fL: up(L0, L1) }), null],
    [14, null, V(chb, 41, -1, 180, 44, 77, { roll: -8, head: 0, hR: HIP, hL: [-8, -36, 8] })],
    [18, A18, B18, { easeA: 'in' }],
  ],
  success: [
    // the drive: the head is carried round, the left post buckles and the trapped shoulder goes to the mat
    [22, drive(0, -20, 46, -52, 47, 58, { hR: HEAD, hL: hook(2, -4, -8), shL: 8 }), null, { ease: 'out' }],
    [23, null, turn(37, -5, 150, 42, 22, [-46, 15, 11], [-46, -15, 11], [-14, -24, 10], [-2, 30, 16], { pitch: 82, spine: 34, head: 26, ...KNEEL, kL: [0.9, 0.5, -0.6], kR: [0.9, 0.3, -0.5], eRw: [0, 0.6, 0.6] })],
    // B is on the right side, the head under A's chest and the legs swinging away
    [27, drive(1, -8, 55, -62, 55, 58, { hR: O('neck_01', [-4, 9, 13], { name: 'Right arm keeps the head' }), hL: O('spine_03', [8, 0, 8], { name: 'Left hand on the back' }) }), null],
    [28, null, turn(27, -10, 104, 32, 55, [-44, 10, 16], [-46, -8, 11], [-16, 8, 12], [-8, 34, 18], { spine: 38, head: 26, kL: [0.4, 1, 0.1], kR: [0.4, 1, -0.1], fpL: -40, fpR: -40, eRw: [-0.5, 0, 0.8] })],
    [32, drive(2, 3, 63, -72, 53, 62, { hR: O('upperarm_l', [0, 2, 7], { name: 'Right hand drives the top shoulder over' }), hL: O('spine_02', [6, 4, 8], { name: 'Left hand on the back' }) }), null],
    [33, null, turn(13, -12, 56, 22, 125, [-44, -4, 30], [-44, 8, 14], [62, 10, 40], [30, 30, 30], { spine: 12, head: 0, kL: [0.2, 0.8, 0.6], kR: [0.2, 0.8, 0.4], fpL: -20, fpR: -20, eRw: [0, 0, 1] })],
    // he lands on the back; A follows with the chest and takes the near leg
    [37, drive(3, 20, 63, -81, 46, 68, { hR: O('pelvis', [0, 8, 14], { name: 'Right hand on the hip' }), hL: hook(-2, 4, 6), eR: null, eRw: [-0.3, 0.5, 0.8] }), null],
    [38, null, turn(4, -4, 14, 18, 166, [-44, -14, 24], [-42, 18, 18], [58, -36, 28], [52, 40, 26], { spine: 6, head: 8, kL: [-0.1, 0.2, 1], kR: [-0.1, 0.5, 1], fpL: 0, fpR: 0 }), { ease: 'in' }],
    [42, Q({ ...pa, base: [30, 64], yaw: -87, pel: [0, 0, 36], pitch: 76, fL: walk[4][0], fR: walk[4][1], hR: O('thigh_r', [-8, -4, 12], { name: 'Right hand goes to the near leg' }), hL: hook(-4, 2, 6), eRw: [-0.3, 0.5, 0.8] }), null],
    // B stays down turned toward A on the near shoulder and fights the exposure; A rides him, slides the arm round the
    // neck and drives him flat at the end
    [43, null, back(1, 0, 17, { pitch: 85, twist: 166, spine: 0, head: 10, hL: [56, -38, 26], hR: [52, 38, 28], fL: [-44, -20, 16], fR: [-43, 22, 18] }), { ease: 'out' }],
    [48, Q({ ...pa, base: [36, 66], pel: [0, 0, 38], pitch: 71, hR: LEG, hL: FAR }), null],
    [50, null, back(1, 0, 18, { pitch: 84, twist: 152, roll: -8, spine: -4, head: -4, hL: [54, -38, 26], hR: [50, 36, 28], fL: [-44, -20, 16], fR: [-43, 22, 18] })],
    [56, Q({ ...pa, base: [36, 66], pel: [0, 0, 38], pitch: 71, hR: LEG, hL: FAR }), null],
    [60, null, back(1, 0, 18, { pitch: 84, twist: 152, roll: -8, spine: -4, head: -4, hL: [54, -38, 26], hR: [50, 36, 28], fL: [-44, -20, 16], fR: [-43, 22, 18] })],
    [66, null, back(0, 0, 15, { pitch: 86, spine: 0, head: 4, hL: [52, -52, 16], hR: [50, 46, 18] }), { ease: 'in' }],
    [67, Q({ ...pa, base: [36, 63], pel: [0, 0, 32], pitch: 78, hR: LEG, hL: NECK }), null, { ease: 'in' }],
    [74, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B kicks the left knee out wide and sits the hips back behind the knees
    [21, null, V(chb, 48, -2, 180, 45, 74, { head: -8, hR: HIP, hL: [6, -28, 10], fL: [86, -34, 11], kL: [1, 0.6, -0.8] }), { ease: 'out' }],
    [22, drive(0, -22, 44, -50, 49, 56, { hR: HEAD, shL: 8, fL: L1, fR: R1 }), null],
    // the head comes up; A is carried up on the shoulder and cannot turn him
    [26, null, V(chb, 57, -2, 180, 43, 66, { head: -18, hR: HIP, hL: B_ELBOW, fL: [86, -34, 11], kL: [1, 0.6, -0.8] })],
    [27, V(cha, -16, 46, -47, 54, 53, { hR: HEAD, fL: L1, fR: R1 }), null],
    // A gives up the angle and walks back round in front of the head, left foot first; B comes forward with him
    [31, V(cha, -26, 38, -36, 54, 58, { hR: HEAD, hL: SHOULDER, fL: up(L1, [-72, 64, 13]), fR: R1 }), null],
    [33, null, V(chb, 54, -1, 180, 44, 70, { head: -14, hR: [6, 24, 12], hL: B_ELBOW, fL: [86, -30, 11], kL: [1, 0.5, -0.8] })],
    [36, V(fa, -40, 26, -24, 55, 62, { hR: HEAD, hL: SHOULDER, fL: [-72, 64, 13], fR: up(R1, [-90, 22, 13]) }), null],
    [39, null, V(chb, 47, 0, 180, 45, 75, { head: -10, hR: [-10, 24, 8], hL: [-8, -30, 8], fL: [86, -22, 11] })],
    [41, V(fa, -52, 14, -13, 56, 64, { hR: HEAD, hL: SHOULDER, fL: up([-72, 64, 13], fa.fL), fR: [-90, 22, 13] }), null],
    // B is under the chest again with the hands on the mat; A's right foot lands in front of the head
    [45, null, V(chb, 40, 0, 180, 44, 78, { head: -8, hR: [-22, 24, 8], hL: [-20, -24, 8], fL: [86, -17, 11] })],
    [46, V(fa, -60, 6, -6, 57, 66, { hR: HEAD, hL: SHOULDER, fR: up([-90, 22, 13], fa.fR) }), null],
    [51, V(fa, -63, 1, -1, 57, 67, { hR: HEAD, hL: SHOULDER }), null],
    // B sits back to the game's FRONTHEAD and reaches for the knees (FB0; his hands are free until the last key, which seats
    // FB0's grips, and A's grips are a hair off FA's: the clip ends exactly on the game's idle; 2026-12-01). Then the hold
    [58, D(FA, { hR: HEAD, hL: SHOULDER }), D(FB0, { pel: [10, 0, 43], pitch: 81, hL: [84, 28, 33], hR: [84, -29, 32] })],
    [66, FA, FB0, { ease: 'out' }],
  ],
  marks: { success: [[22, 'Drive'], [33, 'Exposure'], [38, 'Mat'], [48, 'Control']], defense: [[21, 'Base'], [27, 'Break'], [58, 'Stalemate']] },
});
