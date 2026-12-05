// Rubber arm (limp arm, right): A has the single leg; B throws a whizzer over A's right arm and sits the hips back on
// it. A stops fighting the pressure, turns the palm up and swims the arm back and out of the overhook in a circle; B
// falls through, A lets the leg go and comes up behind the hips as B tries to walk away: standing rear body lock.
// Defense: B feels the arm slipping, re-pummels the whizzer deeper above the elbow and sprawls the leg free; neutral.
// Calmed 2026-12-03 (A holds the leg instead of driving into it before the limp arm; B sits back on the whizzer without
// hopping the back foot; A's knee does not slide back before he stands; see CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { SA, SB, RA, RB, NA, NB } from '../../tools/poses_base.mjs';
import { G, Oy, sched, beside } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const AFL = [-14, 14, 14], AFR = [-74, -20, 12];        // A: left foot up, right knee down
const BFL = [12, -12, 14], BFR = [68, 26, 14];          // B: left leg captured, right leg back
const WHIZ = O('upperarm_r', [6, 6, -10], { name: 'Whizzer over the arm' });
const DEEP = O('upperarm_r', [8, 8, -14], { name: 'Whizzer re-pummelled deep' });
const POST = O('upperarm_l', [4, -2, 6], { name: 'Hand posted on the far shoulder' });
const EW = [-0.4, 0.9, 0.1];                             // whizzer elbow: out and back, over the arm

// B's turn in the follow-through
const Bat = sched({ 13: { yaw: 180, base: [40, 4] }, 18: { yaw: 176, base: [34, 2] }, 23: { yaw: 150, base: [28, 2] }, 28: { yaw: 105, base: [24, 0] },
  33: { yaw: 55, base: [20, 0] }, 38: { yaw: 18, base: [16, 0] }, 43: { yaw: 0, base: [14, 0] } });
const Aat = (f, fw, l, rel) => { const b = Bat(f); return beside(b.base, b.yaw, fw, l, rel); };   // A placed in B's frame

export default liftToes(move({
  id: 'RubberArm', name: 'Rubber arm (limp arm)', side: 'R', from: 'SINGLE', to: 'REAR', failTo: 'NEUTRAL', actor: 'A',
  setup: [
    [0, SA, SB],
    // B's overhook goes in over the outside arm; A holds the leg
    [4, null, G(SB, { pel: [-9, 0, 78], pitch: 42, spine: 23, stw: 8, head: -20, hL: WHIZ, eL: EW }, { fL: BFL, fR: BFR }), { ease: 'out' }],
    [6, SA, null],
    // B sits the hips back on the whizzer and posts on the far shoulder
    [9, null, G(SB, { base: [38, 4], pel: [-10, 0, 72], pitch: 50, spine: 22, stw: 12, head: -16, hL: WHIZ, eL: EW, hR: POST }, { fL: BFL, fR: BFR })],
    // A lets the right hand come off the knee, palm turning up
    [11, G(SA, { base: [-37, -4], pel: [0, 0, 50], pitch: 44, spine: 24, roll: 5, head: -20, wR: [0, 0, -70] }, { fL: AFL, fR: AFR, hR: [8, -30, 46] }), null],
    // boundary: B fully committed to the whizzer; A's arm is limp, elbow dropping back
    [13, G(SA, { base: [-37, -4], pel: [0, 0, 48], pitch: 50, spine: 26, roll: 8, head: -10, wR: [0, 0, -90] }, { fL: AFL, fR: AFR, hR: [-4, -36, 40] }),
         G(SB, { ...Bat(13), pel: [-10, 0, 66], pitch: 56, spine: 20, stw: 14, head: -12, hL: WHIZ, eL: EW, hR: POST, fpL: -25 }, { fL: BFL, fR: BFR }), { easeB: 'in' }],
  ],
  success: [
    // the arm swims back and out; the overhook closes on nothing and B pitches forward over A's shoulder
    [17, G(SA, { ...Aat(17, 62, 24, 188), pel: [0, 0, 50], pitch: 44, spine: 18, head: -30 }, { fL: AFL, fR: AFR, hR: [-34, -44, 52] }), null, { ease: 'out' }],
    [18, null, G(SB, { ...Bat(18), pel: [-2, 0, 74], pitch: 48, spine: 24, head: -6, hL: O('spine_03', [0, -8, 16]), eL: [0, 0.6, 0.8] }, { fL: BFL, fR: [60, 24, 14] })],
    // A lets the leg go and comes up at B's left hip, arms going around the waist; B steps down and tries to walk away
    [22, G(SA, { ...Aat(22, 30, 54, 225), pel: [0, 0, 58], pitch: 42, spine: 20, stw: -10, head: -28, hyaw: 15, fpR: -20, kR: null,
         hL: Oy('thigh_l', [0, 6, -4], Bat(22).yaw), hR: Oy('spine_01', [-10, 0, 8], Bat(22).yaw), eR: [0.2, -0.9, 0.1] }, { fL: [-14, 6, 14], fR: [-56, -36, 22] }), null],
    [23, null, G(SB, { ...Bat(23), pel: [-2, 0, 76], pitch: 40, spine: 22, head: -20, hyaw: 40, hR: [34, -30, 96] }, { fL: [22, -12, 14], fR: [56, 16, 22], hL: [2, -8, 96] })],
    [27, G(SA, { ...Aat(27, 0, 50, 265), pel: [0, 0, 64], pitch: 36, spine: 20, stw: -8, head: -26, fpR: 0, kR: null, fyR: -12,
         hL: Oy('thigh_l', [0, 6, -4], Bat(27).yaw), hR: Oy('spine_01', [0, -14, 0], Bat(27).yaw), eR: [0.2, -0.9, 0.1] }, { fL: [-14, 6, 14], fR: [-46, -22, 14] }), null],
    [28, null, G(SB, { ...Bat(28), pel: [0, 0, 78], pitch: 34, spine: 20, head: -18, hyaw: 30, hR: [36, -24, 98], fR: [-10, -18, 14] }, { fL: [22, -12, 14], hL: [10, 28, 90] })],
    // behind the hips: the hands lock around the waist, B reaches down to fight them
    [32, G(SA, { ...Aat(32, -26, 26, 320), pel: [0, 0, 70], pitch: 26, spine: 16, head: -20, hyaw: -10, fpR: 0, kR: null, fyR: -12,
         hL: Oy('spine_01', [10, 12, -2], Bat(32).yaw), hR: Oy('spine_01', [8, -13, -2], Bat(32).yaw), eR: [0.2, -0.9, 0.1] }, { fL: [-8, 16, 22], fR: [-46, -22, 14] }), null],
    [33, null, G(RB, { ...Bat(33), pel: [0, 0, 80], pitch: 28, head: -16, hyaw: 20, hL: [30, 26, 90], hR: [34, -22, 92], fL: [16, 20, 24] }, { fR: [44, -5, 14] })],
    [37, G(RA, { ...Aat(37, -32, 14, 348), pel: [0, 0, 71], pitch: 24, spine: 16, head: -20, hyaw: 0, hL: Oy('spine_01', [17, 3, -2], Bat(37).yaw), hR: Oy('spine_01', [17, -4, -4], Bat(37).yaw) }, { fL: [-2, 30, 14], fR: [-42, -10, 20] }), null],
    // (B's hands a hair off REAR's own grips, so that the last key seats them afresh and the clip ends exactly on the
    // game's REAR: a grip keeps the offset of the first key of its run; 2026-12-01)
    [38, null, D(RB, { ...Bat(38), fR: [-10, -20, 20], hL: O('lowerarm_l', [2, 4, 2.5], { name: 'Left hand fights the lock' }), hR: O('lowerarm_r', [2, -4, 2.5], { name: 'Right hand fights the lock' }) })],
    [43, RA, RB, { ease: 'out' }],
  ],
  defense: [
    // B drives the overhook in deeper above the elbow and kicks the leg back out of the one hand that holds it
    [16, null, G(SB, { base: [48, 4], pel: [-10, 0, 58], pitch: 62, spine: 14, stw: 14, head: -14, hL: DEEP, eL: EW, hR: POST, fpL: -40, fpR: -40 }, { fL: [98, -18, 13], fR: [102, 28, 13] }), { ease: 'out' }],
    [17, G(SA, { base: [-34, -4], pel: [0, 0, 46], pitch: 58, spine: 26, roll: 12, head: 0 }, { fL: AFL, fR: AFR, hL: [20, 12, 36], hR: [4, -24, 44] }), null],
    // B's weight is on the shoulder; A is flattened to hands and knees
    [22, null, G(SB, { base: [50, 4], pel: [-10, 0, 54], pitch: 64, spine: 12, stw: 16, head: -18, hL: DEEP, eL: EW, hR: POST, fpL: -40, fpR: -40 }, { fL: [98, -18, 13], fR: [102, 28, 13] })],
    [23, G(SA, { base: [-38, -4], pel: [0, 0, 38], pitch: 78, spine: 16, roll: 12, head: 8, fpL: -75, kL: [1, 0.1, -0.8] }, { fL: [-60, 14, 11], fR: AFR, hL: [14, 14, 9], hR: [2, -26, 36] }), null],
    // B lets go and squares up; A backs out and stands
    [29, null, G(NB, { base: [62, 2], pel: [4, 0, 62], pitch: 48, spine: 20, head: -26, hL: [40, 18, 70], hR: [44, -10, 64] }, { fL: [76, -18, 22], fR: [102, 28, 13] })],
    [30, G(SA, { base: [-50, -2], pel: [0, 0, 50], pitch: 52, spine: 22, head: -20, fpL: -75, kL: [1, 0.1, -0.8] }, { fL: [-60, 14, 11], fR: [-80, -19, 12], hL: [-6, 20, 30], hR: [-8, -22, 40] }), null],
    [36, G(NA, { base: [-64, -2], pel: [0, 0, 62], pitch: 42, hL: [40, 16, 80], hR: [40, -16, 76] }, { fL: [-54, 17, 14], fR: [-84, -17, 14] }),
         G(NB, { base: [68, 0], pel: [0, 0, 70], pitch: 34 }, { fL: [54, -17, 14], fR: [92, 22, 20] })],
    [43, NA, NB, { ease: 'out' }],
  ],
  marks: { success: [[17, 'Arm out'], [32, 'Hands locked']], defense: [[16, 'Whizzer re-pummelled']] },
}));
