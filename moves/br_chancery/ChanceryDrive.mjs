// Head chancery: drive the opponent (right). Setup: A squeezes the head and the hooked arm, lifts B's elbow and loads the
// hips in over the planted feet; B pushes on the hip and moves the post wider.
// Follow-through ("Drive Opponent Success", near-pin; Mr Shabazz, 2026-12-04): A commits the half nelson around the head
// and the underhook of the free arm: the right arm sinks round B's head and the left arm, which only hooked B's right arm,
// digs under it and up onto the back. B rolls sideways onto his back over the left shoulder, about his own long axis, his
// head staying where A holds it: the underhook lifts his right side, he tips onto the left shoulder (his chest toward A's
// first side) and goes on to his back, the hips low throughout. A comes up onto the feet and circles round B's head with
// him, throwing the underhook deeper up the back (shoulder blade, spine, neck): two wide steps (right, left), then both legs
// swing round the head to B's far side, now B's right side, as B lands (A's hands are off him while he rolls). A covers
// across the chest into NEARFALL turned 180 degrees about the pair origin (to: NEARFALL_TURNED, [rot180(PA), rot180(PB)];
// one settle, B flattened at the end). The export adds the notify TurnPair180 on the last frame: the game turns the pair
// there, so the near-fall ladder, which starts on NEARFALL, joins. 2026-12-04, fifth pass (Mr Shabazz: roll SIDEWAYS onto
// his back over the left shoulder; not a far-shoulder roll after a sweep, not a sit-out, not a forward roll; "just add an
// anim notify to reverse the animation").
// Defense ("Drive Opponent Fail", stalemate): B kicks the left knee out, sits the hips back behind the knees and gets the
// head up; A is carried up on the shoulder and cannot turn him, walks back round in front of the head and sprawls on it
// while B reaches for the legs again (FRONTHEAD).
// Calmed 2026-12-03 (in the defense no stretch forward and back by B and no last sprawl by A: one settle, then the hold;
// see CALM of tools/dsl.mjs). 2026-12-04: the setup no longer walks A's feet in (the three steps of the circle are all of
// A's steps in the Success: at most three per clip), so the defense starts from the chancery marks.
import { move, D, O, rot180 } from '../../tools/dsl.mjs';
import { FA, FB, FB0, PA, PB } from '../../tools/poses_base.mjs';
import { toQ, Q, V, up, KNEEL, FEET, CH_A, CH_B, cha, chb } from './poses.mjs';

const fa = { ...toQ(FA), eRw: [-0.4, -0.7, -0.5] }, fb = toQ(FB), pa = toQ(PA), pb = toQ(PB);
const HEAD = O('neck_01', [6, 5, -11.5], { name: 'Right arm cranks the head' });
const HIP = O('thigh_l', [8, -6, 0.5], { name: 'Right hand pushes on the hip' }), B_ELBOW = O('lowerarm_r', [0, -4, 2], { name: 'Left hand on the elbow of the head arm' });
const SHOULDER = O('upperarm_r', [4, 6, -7.5], { name: 'Left hand slips back to the shoulder' });
// A's feet: the chancery marks (planted through the setup), then the three wide steps of the circle, left, right, left;
// the last two land on NEARFALL's marks (PA's feet)
const L0 = cha.fL, R0 = cha.fR, RA = [-104, 6, 14], LB = [-112, 44, 14];
// the end: NEARFALL turned 180 degrees about the pair origin (A on B's right side, now the -y side); its feet
const PAT = rot180(PA), PBT = rot180(PB), pat = toQ(PAT), pbt = toQ(PBT), LC = [-62, -120, 16], RC = [-10, -120, 16];
// the commit: the right arm sinks round the head, the left arm underhooks B's right arm, the hand up on the shoulder blade
const HALF = O('neck_01', [4, 2, -7], { name: 'Right arm round the head (half nelson)' });
// the underhook thrown deeper up B's back on every step: shoulder blade, spine, back of the neck
const UH1 = O('spine_03', [-6, 12, 10], { name: 'Left arm underhooks the free arm' });
const UH2 = O('spine_03', [-6, 4, 12], { name: 'Underhook deeper up the back' });
const UH3 = O('neck_01', [-4, 2, 6], { name: 'Underhook up to the neck' });
// the cover's grips, a hair off NEARFALL's (turned) so that the last key seats them afresh
const LEGT = O('thigh_r', [12, 10, 6.5], { name: 'Right hand takes the near leg' }), NECKT = O('neck_01', [-6, 8, -1.5], { name: 'Left arm round the neck' });
const stand = (x, y, yaw, z, pitch, o = {}) => V(cha, x, y, yaw, z, pitch, { ...FEET, kL: [0.5, 0.6, 0.2], kR: [0.5, -0.6, 0.2], eL: [0, 0.4, -1], spine: 8, head: -16, ...o });
// B's log roll over the left shoulder: he keeps facing -x (yaw 180, his head where A holds it) and turns about his own long
// axis, left side down (twist 0 -> -180), on to his back; the feet and hands are pair-space points
const roll = (x, y, z, twist, o = {}) => Q({ ...chb, base: [x, y], yaw: 180, pel: [0, 0, z], pitch: 86, twist, eL: null, eR: null, fyL: 0, fyR: 0, ...o });
// boundary: A's hips are in and loaded over the chancery marks, the hooked elbow is lifted; B's weight is on the left hand and the left knee
const A18 = V(cha, -29, 42, -45, 46, 54, { hR: HEAD, shL: 14 });
const B18 = V(chb, 40, -1, 180, 44, 77, { roll: -8, head: 0, hR: HIP, hL: [-8, -36, 8] });

export default move({
  id: 'ChanceryDrive', name: 'Head chancery, drive the opponent', side: 'R', from: 'CHANCERY', to: 'NEARFALL_TURNED', failTo: 'FRONTHEAD', actor: 'A',
  share: { frame: 19, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  // the flat feet of the circle are pinned to the mat (the right heel down on its mark, the left foot after the first step)
  footLock: { S: [['A', 'foot_r', 31, 42], ['A', 'foot_l', 39, 42]] },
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
    // the half nelson around the head and the underhook of the free arm; A comes up onto the feet and drives the head down
    [23, stand(-28, 45, -48, 54, 70, { fL: L0, fR: R0, fpL: -40, fpR: -40, hR: HALF, hL: UH1, shL: 6 }), null, { ease: 'out' }],
    // B's head goes down, the underhook lifts his right shoulder and he starts over toward the left shoulder
    [24, null, V(chb, 40, -2, 180, 44, 80, { roll: -14, head: 10, hR: HIP, hL: [-8, -36, 8] })],
    // step 1: the right foot steps round toward B's head; B tips onto the left shoulder
    [27, stand(-40, 42, -38, 56, 72, { fL: L0, fR: up(R0, RA, 24), fpL: -40, fpR: -30, hR: HALF, hL: UH1 }), null],
    [31, stand(-56, 34, -24, 56, 74, { fL: L0, fR: RA, fpL: -40, hR: HALF, hL: UH2 }), null],
    [32, null, roll(32, -8, 40, -40, { ...KNEEL, kL: [1, -0.5, 0], spine: 18, head: 8, hL: [-4, -30, 8], hR: [10, 20, 30] })],
    // step 2: the left foot steps round; B is over on the left side, the head under A's chest
    [35, stand(-62, 26, -10, 56, 76, { fL: up(L0, LB, 26), fR: RA, fpL: -30, hR: HALF, hL: UH2 }), null],
    [39, stand(-66, 14, 4, 54, 76, { fL: LB, fR: RA, hR: HALF, hL: UH3 }), null],
    [40, null, roll(20, -14, 28, -90, { spine: 10, head: 10, fL: [64, -14, 14], fR: [60, -8, 32], fpL: -20, fpR: -20, kL: [0.4, -0.7, 0.2], kR: [0.4, -0.7, 0.4], eL: [0.2, -0.3, 1], hL: [-34, -26, 10], hR: [-10, 20, 40] })],
    // A lets go and swings both legs round B's head to the far side while B rolls on to his back (no grips while he rolls)
    [43, stand(-68, 6, 26, 48, 80, { fL: LB, fR: RA, kL: [0.3, 0.6, -0.3], kR: [0.3, -0.6, -0.3], hR: [-26, -20, 30], hL: [-46, 26, 14] }), null],
    [46, null, roll(8, -8, 22, -145, { spine: 4, head: 6, fL: [48, -12, 22], fR: [50, 10, 28], kL: [0, -0.3, 1], kR: [0, -0.2, 1], eL: [0.2, 0.3, 1], hL: [-50, 34, 20], hR: [-40, -30, 30] })],
    [47, stand(-58, -34, 58, 43, 80, { fL: [-100, -62, 16], fR: [-74, -94, 16], fpL: -60, fpR: -60, kL: [0.3, 0.6, -0.5], kR: [0.3, -0.6, -0.5], hR: [-22, -30, 22], hL: [-44, 28, 16] }), null],
    [51, Q({ ...pat, base: [-44, -56], yaw: 84, pel: [0, 0, 38], pitch: 78, fL: LC, fR: RC, hR: [-14, -8, 24], hL: [-52, 22, 16] }), null],
    // B comes down on his back with the right shoulder still a little off the mat; A covers across the chest and the grips
    // close again
    [53, null, Q({ ...pbt, base: [2, -2], pel: [0, 0, 18], twist: -165, head: 8 }), { ease: 'out' }],
    [55, Q({ ...pat, base: [-34, -64], yaw: 92, pel: [0, 0, 36], pitch: 76, hR: LEGT, hL: NECKT }), null, { ease: 'out' }],
    // one settle into NEARFALL turned 180 degrees (B flattened), then the hold; the game turns the pair at the seam
    [74, PAT, PBT, { ease: 'out', reseat: true }],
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
