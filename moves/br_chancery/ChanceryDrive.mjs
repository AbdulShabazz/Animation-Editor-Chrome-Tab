// Head chancery: drive the opponent (right). Setup: A squeezes the head and the hooked arm, lifts B's elbow and loads the
// hips in over the planted feet; B pushes on the hip and moves the post wider.
// Follow-through ("Drive Opponent Success", near-pin; Mr Shabazz, 2026-12-04): A commits the half nelson around the head
// and the underhook of the free arm: the right arm sinks round B's head and the left arm, which only hooked B's right arm,
// digs under it and up onto the back. A comes up onto the feet and circles toward the underhook in three wide steps (left,
// right, left), throwing the underhook deeper up B's back with each one (shoulder blade, spine, back of the neck). The circle
// sweeps B round face down, flattened with the hips low and his head carried round under A's chest, until the head is past
// A; then B rolls sideways onto his back over the left shoulder, about his own long axis, toward A with his back to A's
// chest (A's hands come off him while he rolls). The underhook arm ends under the neck and A covers across the chest into
// NEARFALL (one settle, B flattened at the end). 2026-12-04, fourth pass (Mr Shabazz: roll SIDEWAYS onto his back over the
// left shoulder; not the far-shoulder roll with the chest to A, not a sit-out, not a forward roll).
// Defense ("Drive Opponent Fail", stalemate): B kicks the left knee out, sits the hips back behind the knees and gets the
// head up; A is carried up on the shoulder and cannot turn him, walks back round in front of the head and sprawls on it
// while B reaches for the legs again (FRONTHEAD).
// Calmed 2026-12-03 (in the defense no stretch forward and back by B and no last sprawl by A: one settle, then the hold;
// see CALM of tools/dsl.mjs). 2026-12-04: the setup no longer walks A's feet in (the three steps of the circle are all of
// A's steps in the Success: at most three per clip), so the defense starts from the chancery marks.
import { move, D, O } from '../../tools/dsl.mjs';
import { FA, FB, FB0, PA, PB } from '../../tools/poses_base.mjs';
import { toQ, Q, V, up, out, KNEEL, FEET, CH_A, CH_B, cha, chb } from './poses.mjs';

const fa = { ...toQ(FA), eRw: [-0.4, -0.7, -0.5] }, fb = toQ(FB), pa = toQ(PA), pb = toQ(PB);
const HEAD = O('neck_01', [6, 5, -11.5], { name: 'Right arm cranks the head' });
const HIP = O('thigh_l', [8, -6, 0.5], { name: 'Right hand pushes on the hip' }), B_ELBOW = O('lowerarm_r', [0, -4, 2], { name: 'Left hand on the elbow of the head arm' });
const SHOULDER = O('upperarm_r', [4, 6, -7.5], { name: 'Left hand slips back to the shoulder' });
// A's feet: the chancery marks (planted through the setup), then the three wide steps of the circle, left, right, left;
// the last two land on NEARFALL's marks (PA's feet)
const L0 = cha.fL, R0 = cha.fR, LA = [8, 94, 14], RB = [10, 120, 16], LC = [62, 120, 16];
// coming up onto the feet, the right heel goes down about the ball of the foot (the ankle target of the toes on R0)
const R0F = [-86, 62, 14];
// the commit: the right arm sinks round the head, the left arm underhooks B's right arm, the hand up on the shoulder blade
const HALF = O('neck_01', [4, 2, -7], { name: 'Right arm round the head (half nelson)' });
// the underhook thrown deeper up B's back on every step: shoulder blade, spine, back of the neck
const UH1 = O('spine_03', [-6, 12, 10], { name: 'Left arm underhooks the free arm' });
const UH2 = O('spine_03', [-6, 4, 12], { name: 'Underhook deeper up the back' });
const UH3 = O('neck_01', [-4, 2, 6], { name: 'Underhook up to the neck' });
const LEG = O('thigh_r', [-12, -10, 6.5], { name: 'Right hand takes the near leg' }), NECK = O('neck_01', [6, -8, -1.5], { name: 'Left arm round the neck' });
const stand = (x, y, yaw, z, pitch, o = {}) => V(cha, x, y, yaw, z, pitch, { ...FEET, kL: [0.5, 0.6, 0.2], kR: [0.5, -0.6, 0.2], eL: [0, 0.4, -1], spine: 8, head: -16, ...o });
// B turned round face down with A's circle (yaw 180 -> 0, the head carried round under A's chest), then rolled sideways over
// the left shoulder about his own long axis (twist 0 -> -180, left side down); l / r are the ankles as [forward, left, up] of
// the turning body (yaw only), h the left hand and t the right hand (pair space)
const turn = (x, y, yaw, z, twist, l, r, h, t, o = {}) => Q({ ...chb, base: [x, y], yaw, pel: [0, 0, z], pitch: 84, twist, eL: null, eR: null,
  fL: out([x, y], yaw, l), fR: out([x, y], yaw, r), fyL: 186 - yaw, fyR: 186 - yaw, hL: h, hR: t, ...o });

// boundary: A's hips are in and loaded over the chancery marks, the hooked elbow is lifted; B's weight is on the left hand and the left knee
const A18 = V(cha, -29, 42, -45, 46, 54, { hR: HEAD, shL: 14 });
const B18 = V(chb, 40, -1, 180, 44, 77, { roll: -8, head: 0, hR: HIP, hL: [-8, -36, 8] });

export default move({
  id: 'ChanceryDrive', name: 'Head chancery, drive the opponent', side: 'R', from: 'CHANCERY', to: 'NEARFALL', failTo: 'FRONTHEAD', actor: 'A',
  share: { frame: 19, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  // the flat feet of the circle are pinned to the mat (the right heel down on its mark, the left foot after the first step)
  footLock: { S: [['A', 'foot_r', 23, 32], ['A', 'foot_l', 31, 40]] },
  setup: [
    [0, CH_A, CH_B],
    // A squeezes and lifts the hooked elbow; B's right shoulder comes up and he pushes on the hip
    [4, V(cha, -34, 42, -42, 49, 51, { hR: HEAD, shL: 12 }), null],
    [5, null, V(chb, 40, 0, 180, 44, 75, { roll: -6, head: -2, hR: HIP })],
    // A loads the hips in over the planted feet; B moves the post wider
    [8, V(cha, -33, 42, -43, 48, 52, { hR: HEAD, shL: 14 }), null],
    [10, null, V(chb, 41, -1, 180, 44, 76, { roll: -8, head: 0, hR: HIP, hL: [-10, -33, 16] })],
    [12, V(cha, -31, 42, -44, 47, 53, { hR: HEAD, shL: 14 }), null],
    [14, null, V(chb, 41, -1, 180, 44, 77, { roll: -8, head: 0, hR: HIP, hL: [-8, -36, 8] })],
    [18, A18, B18, { easeA: 'in' }],
  ],
  success: [
    // the half nelson around the head and the underhook of the free arm; A comes up onto the feet and drives
    [23, stand(-28, 45, -48, 54, 70, { fL: L0, fR: R0F, fpL: -40, hR: HALF, hL: UH1, shL: 6 }), null, { ease: 'out' }],
    // B's head is pulled down and round with A's circle, the underhook lifts his right shoulder
    [24, null, V(chb, 40, -2, 174, 44, 80, { roll: -10, head: 8, hR: HIP, hL: [-8, -36, 8] })],
    // step 1: the left foot leads out round toward the underhook; B is swept round face down, his head under A's chest
    [27, stand(-22, 50, -54, 56, 74, { fL: up(L0, LA, 24), fR: R0F, fpL: -20, hR: HALF, hL: UH1 }), null],
    [31, stand(-22, 56, -60, 56, 76, { fL: LA, fR: R0F, hR: HALF, hL: UH2 }), null],
    [32, null, turn(34, -8, 140, 34, -6, [-66, 14, 13], [-66, -14, 13], [-24, -14, 8], [8, 22, 10], { pitch: 86, fpL: -70, fpR: -70, kL: [0.2, 0.2, -1], kR: [0.2, -0.2, -1], spine: 16, head: 8 })],
    // step 2: the right foot comes round; B is flattened on his belly, the hips low, and swept on round
    [35, stand(-6, 64, -68, 51, 76, { fL: LA, fR: up(R0F, RB, 26), fpR: -30, hR: HALF, hL: UH2 }), null],
    [39, stand(6, 68, -75, 46, 78, { fL: LA, fR: RB, fpR: -65, hR: HALF, hL: UH3 }), null],
    [40, null, turn(22, -18, 90, 24, -8, [-72, 10, 14], [-72, -10, 14], [6, 62, 10], [40, 20, 12], { pitch: 88, spine: 6, head: 6, eL: [0.3, 0, 1], eR: [0.3, 0, 1], fpL: -70, fpR: -70, kL: [0, 0.6, 0.3], kR: [0, -0.6, 0.3] })],
    // step 3: the left foot steps round again and A lets the head go; B, face down with the head come round past A, rolls
    // sideways over the left shoulder toward A, his back to A's chest, on to his back (A's hands are free while he rolls)
    [43, stand(16, 70, -80, 47, 76, { fL: up(LA, LC, 24), fR: RB, fpL: -30, fpR: -65, hR: [12, 10, 34], hL: UH3 }), null],
    [46, null, turn(10, -14, 30, 22, -45, [-54, -8, 16], [-56, -18, 22], [80, 42, 12], [40, -20, 30], { pitch: 88, spine: 6, head: 4, eL: [0.2, 0.3, 1], fpL: -40, fpR: -40, kL: [0.4, -0.5, 0.3], kR: [0.4, -0.5, 0.4] })],
    [47, stand(26, 70, -85, 47, 76, { fL: LC, fR: RB, fpL: -65, fpR: -65, hR: [14, 8, 30], hL: [44, 18, 34] }), null],
    [50, null, turn(6, -8, 14, 23, -115, [-40, -14, 22], [-42, 10, 24], [86, 18, 18], [50, -30, 30], { pitch: 87, spine: 0, head: 4, eL: [0.2, 0, 1], fpL: -10, fpR: -10, kL: [0.3, -0.3, 0.9], kR: [0.3, 0.2, 0.9] })],
    // B comes down on his back with the right shoulder still a little off the mat; A covers across the chest and the grips
    // close again
    [53, null, Q({ ...pb, base: [3, -3], yaw: 6, pel: [0, 0, 18], twist: -163, head: 8, hL: [54, -38, 26], hR: [52, 36, 30] }), { ease: 'out' }],
    [55, Q({ ...pa, base: [34, 64], yaw: -88, pel: [0, 0, 36], pitch: 76, hR: LEG, hL: NECK }), null, { ease: 'out' }],
    // one settle into NEARFALL (B flattened), then the hold
    [74, PA, PB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B kicks the left knee out wide and sits the hips back behind the knees
    [21, null, V(chb, 48, -2, 180, 45, 74, { head: -8, hR: HIP, hL: [6, -28, 10], fL: [86, -34, 11], kL: [1, 0.6, -0.8] }), { ease: 'out' }],
    [22, V(cha, -22, 44, -50, 49, 56, { hR: HEAD, shL: 8 }), null],
    // the head comes up; A is carried up on the shoulder and cannot turn him
    [26, null, V(chb, 57, -2, 180, 43, 66, { head: -18, hR: HIP, hL: B_ELBOW, fL: [86, -34, 11], kL: [1, 0.6, -0.8] })],
    [27, V(cha, -16, 46, -47, 54, 53, { hR: HEAD }), null],
    // A gives up the angle and walks back round in front of the head, left foot first; B comes forward with him
    [31, V(cha, -26, 38, -36, 54, 58, { hR: HEAD, hL: SHOULDER, fL: up(L0, [-72, 64, 13]) }), null],
    [33, null, V(chb, 54, -1, 180, 44, 70, { head: -14, hR: [6, 24, 12], hL: B_ELBOW, fL: [86, -30, 11], kL: [1, 0.5, -0.8] })],
    [36, V(fa, -40, 26, -24, 55, 62, { hR: HEAD, hL: SHOULDER, fL: [-72, 64, 13], fR: up(R0, [-90, 22, 13]) }), null],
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
  marks: { success: [[23, 'Half nelson'], [47, 'Exposure'], [53, 'Mat'], [55, 'Control']], defense: [[21, 'Base'], [27, 'Break'], [58, 'Stalemate']] },
});
