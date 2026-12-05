// Peek out (right): A is underneath in B's front headlock. A posts both hands on B's hips to take the weight off the
// neck, shifts the hips right and pops the head out under B's left arm, then circles behind on the knees and covers
// the hips in the top position while B, who has fallen onto the hands, turns away and bases up.
// Defense: B feels the head slipping, sprawls the hips back and down, hops the feet back in once, re-centres over the
// head and keeps the headlock.
// Calmed 2026-12-03 (no squeeze by B before the push, no separate arch and head bob of A; the sprawled feet come back in
// one hop instead of three shuffles; see CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { FHX_A, FHX_B, KNEES, G, beside, Oy, sched } from './poses.mjs';
import { UNDER_REACH } from '../legs/poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { between } from '../_settle.mjs';   // settle keys at the ends of clips (2026-12-04)

const BFL = [98, -26, 13], BFR = [104, 26, 13];          // B's sprawled feet, planted through the setup
const AFL = [-86, 15, 11], AFR = [-86, -15, 11];         // A's feet at the start
const HIP_L = O('thigh_r', [-10, 6, -8], { name: 'Left hand posted on the hip' });
const HIP_R = O('thigh_l', [-10, -6, -8], { name: 'Right hand posted on the hip' });

// B's turn in the follow-through; A is placed around B's hips with it
const Bat = sched({ 12: { yaw: 183, base: [67, -3] }, 17: { yaw: 180, base: [64, -2] }, 22: { yaw: 172, base: [58, 0] }, 28: { yaw: 150, base: [50, 0] },
  34: { yaw: 110, base: [42, 0] }, 40: { yaw: 60, base: [33, 0] }, 45: { yaw: 22, base: [26, 0] }, 50: { yaw: 0, base: [22, 0] } });
const Bk = (f, pose, over = {}) => D(pose, { ...Bat(f), ...over });
const Ak = (f, rel, over = {}) => { const b = Bat(f); return D(KNEES, { ...beside(b.base, b.yaw, rel[0], rel[1], rel[2]), ...over }); };
const ELBOW = f => Oy('upperarm_l', [4, 2, -14], Bat(f).yaw, { name: 'Left hand on the elbow' });
const WAIST = f => Oy('spine_01', [8, -13, -8], Bat(f).yaw, { name: 'Right arm around the waist' });

export default liftToes(move({
  id: 'PeekOut', name: 'Peek out', side: 'R', from: 'FRONTHEAD (A bottom)', to: 'TOP', failTo: 'FRONTHEAD (A bottom)', actor: 'A',
  setup: [
    [0, FHX_A, FHX_B],
    // A gets the knees under and posts on the hips
    // (A starts on the game's FRONTHEAD, 19 cm further back, reaching for B's knees: he crawls in to post; 2026-12-01)
    [4, G(FHX_A, { base: [-33, -1], pel: [0, 0, 41], pitch: 80, spine: 10, head: -20, hL: HIP_L, hR: HIP_R }, { fL: AFL, fR: AFR }), null, { ease: 'inout' }],
    // the arms straighten into the hips; B is pushed up and back
    [10, null, G(FHX_B, { base: [69, 0], pel: [0, 0, 60], pitch: 64, spine: 22, head: -38 }, { fL: BFL, fR: BFR })],
    // boundary: hips shifted right, head turned out at B's left armpit
    [12, G(FHX_A, { base: [-30, -14], yaw: -8, pel: [0, 0, 43], pitch: 78, spine: 8, head: -8, hyaw: -40, hL: HIP_L, hR: HIP_R }, { fL: AFL, fR: [-84, -30, 11] }),
         G(FHX_B, { ...Bat(12), pel: [0, 0, 57], pitch: 67, spine: 24, stw: -8, head: -30 }, { fL: BFL, fR: BFR }), { easeA: 'in' }],
  ],
  success: [
    // the head pops out under the left arm; B's arms close on nothing and the chest rides A's back
    [16, G(KNEES, { base: [-20, -30], yaw: -5, pel: [0, 0, 42], pitch: 82, spine: 6, head: -30, hyaw: -30, hR: O('thigh_l', [-6, -12, -12]) }, { fL: [-76, -8, 11], fR: [-74, -42, 11], hL: [34, -12, 8] }), null, { ease: 'out' }],
    [17, null, G(FHX_B, { ...Bat(17), pel: [0, 0, 54], pitch: 72, spine: 20, head: -24, hyaw: 35, hL: O('spine_03', [-6, 6, 12]), hR: [50, -16, 30] }, { fL: BFL, fR: BFR })],
    // A's shoulder is in B's ribs, hips swinging out; B lands on the hands
    [21, Ak(21, [55, 59, 212], { pel: [0, 0, 46], pitch: 72, spine: 12, head: -20, hyaw: -20, hR: Oy('pelvis', [-4, 8, 8], Bat(21).yaw), hL: ELBOW(21) }), null],
    [22, null, G(OB, { ...Bat(22), pel: [0, 0, 46], pitch: 84, spine: 0, head: -20, hyaw: 40 }, { fL: [98, -26, 11], fR: [104, 26, 11] })],
    // A climbs onto the hips, chest across the back; B turns away on hands and knees
    [27, Ak(27, [38, 48, 245], { pel: [0, 0, 52], pitch: 58, spine: 14, head: -26, hR: Oy('spine_01', [0, 0, 12], Bat(27).yaw), hL: ELBOW(27) }), null],
    [28, null, Bk(28, OB, { head: -24, hyaw: 30 })],
    [33, Ak(33, [9, 45, 280], { pel: [0, 0, 52], pitch: 58, spine: 16, head: -30, hR: WAIST(33), hL: ELBOW(33), eR: [0.4, -0.4, 0.8] }), null],
    [34, null, Bk(34, OB, { head: -26, hyaw: 15 })],
    [39, Ak(39, [-14, 38, 315], { pel: [0, 0, 53], pitch: 60, spine: 18, head: -34, hR: WAIST(39), hL: ELBOW(39), eR: [0.4, -0.5, 0.8], fL: [-8, 28, 20], fpL: -30 }), null],
    [40, null, Bk(40, OB)],
    // (2026-12-04: both keys are 40 % of the way into TOP, so that the turn ends gently; B's head and hands still moved
    // 1.5 cm per frame on the last frames)
    [44, between(D(OA, { ...beside(Bat(44).base, Bat(44).yaw, -22, 28, 336), hR: WAIST(44), hL: ELBOW(44), eR: [0.3, -0.7, 0.6] }), OA, 0.4), null],
    [45, null, between(Bk(45, OB), OB, 0.4)],
    [50, OA, OB, { ease: 'out' }],
  ],
  defense: [
    // B kicks the legs back and drops the hips to the mat, chest heavy on the shoulders; the posts are stretched out
    [15, null, G(FHX_B, { base: [74, -9], yaw: 176, pel: [0, 0, 36], pitch: 58, spine: 10, head: -30, fpL: -80, fpR: -80, kL: [0.1, 0.4, -1], kR: [0.1, -0.4, -1] }, { fL: [122, -38, 12], fR: [126, 16, 12] }), { ease: 'out' }],
    [16, G(FHX_A, { base: [-30, -12], yaw: -6, pel: [0, 0, 38], pitch: 86, spine: 12, head: 6, hyaw: -20, hL: HIP_L, hR: HIP_R }, { fL: AFL, fR: [-84, -30, 11] }), null],
    // A is flattened under the chest; B brings the hips back over the head and hops the feet in, the chest heavy on A
    [22, G(FHX_A, { base: [-38, -8], yaw: -3, pel: [0, 0, 30], pitch: 88, spine: 8, head: 4 }, { fL: AFL, fR: [-86, -22, 11], hL: [24, 20, 8], hR: [22, -28, 8] }), null],
    [24, null, G(FHX_B, { base: [70, -3], yaw: 179, pel: [0, 0, 44], pitch: 64, spine: 16, head: -32 }, { fL: [110, -32, 20], fR: [115, 21, 20] })],
    // (A's hands are free until the last key, which seats FB0's grips: the clip ends exactly on the game's FRONTHEAD with the
    // roles exchanged; see UNDER_REACH in ../legs/poses.mjs; 2026-12-01)
    [30, G(FHX_A, { base: [-46, -3], pel: [0, 0, 42], pitch: 82, ...UNDER_REACH }, { fL: AFL, fR: AFR }), G(FHX_B, { base: [66, -1], pel: [0, 0, 54], pitch: 66 }, { fL: BFL, fR: BFR })],
    [36, FHX_A, FHX_B, { ease: 'out' }],
  ],
  marks: { success: [[16, 'Head out'], [33, 'Behind']], defense: [[15, 'Sprawl']] },
}));
