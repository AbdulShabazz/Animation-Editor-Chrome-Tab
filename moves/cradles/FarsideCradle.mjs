// Far-side cradle (right): from the top position A crossfaces with the left forearm across B's jaw toward the far arm, climbs across
// the back and reaches the right arm down the far side for the far knee. Follow-through: the crossface folds B back onto
// the hips, A hooks the far knee, locks the hands and rolls B over toward himself onto the shoulders; B posts, kicks, bridges.
// Defense: B turns the head into the crossface and shoots the far leg back and straight; the hook finds no knee (top).
import { move, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { PW, DW, jointOf, onAt, mid, plus, CRADLE_HOLD_FAR_A, CRADLE_HOLD_FAR_B } from './poses.mjs';

// A's feet in pair space: the ride, up on the toes across B's back, and the square stance of the hold
const RIDE_L = [7, 48, 14], RIDE_R = [-42, 25, 11], UP_L = [24, 78, 13], UP_R = [-8, 66, 13], SQ_L = [11, 118, 12], SQ_R = [-15, 72, 12];
// B's planted hands and feet in pair space
const BH_L = [82, 22, 8], BH_R = [82, -22, 8], BF_L = [-14, 16, 11], BF_R = [-14, -16, 11];

const FACE = O('head', [2, 7, -5], { name: 'Left hand on the jaw' });
const CROSS = O('head', [0, -9, -4], { name: 'Crossface: forearm across the jaw' });
const HOOK = O('calf_r', [-4, -4, 6], { name: 'Right arm behind the far knee' });
const xf = { eL: [0.67, 0.74, -0.2] }, over = { eR: [0.5, -0.7, 0.5] };
const aToes = { fpL: -50, fpR: -55, kL: [0.7, 0.3, -0.6], kR: [0.9, -0.1, -0.5], fyL: 10, fyR: 0 };
const aLeg = { fpL: -55, fpR: -70, kL: [0.6, 0.3, -0.8], kR: [1, -0.1, -0.7], fyL: 10, fyR: 0 };
// locked hands: both wrists between B's neck and far knee, the elbows wrapped around head and knee
const lock = (b, d = [0, 0, 0]) => {
  const at = plus(mid(jointOf(b, 'neck_01'), jointOf(b, 'calf_r')), d);
  return { hL: onAt(b, 'neck_01', plus(at, [3, 0, 0]), { name: 'Left arm around the head, hands locked' }), hR: onAt(b, 'calf_r', plus(at, [-3, 0, 0]), { name: 'Right arm behind the far knee, hands locked' }),
    eL: [0.5, 0.8, -0.3], eR: [-0.5, -0.5, 0.7] };
};

// ---- B through the follow-through
const B16 = DW(OB, { pel: [-22, -2, 36], pitch: 68, spine: 40, sbend: 10, head: 10, hyaw: -20 }, { hL: [70, 26, 8], hR: [58, -32, 8], fL: BF_L, fR: BF_R });
const B21 = DW(OB, { yaw: 12, pel: [-20, 4, 30], pitch: 74, twist: -45, spine: 46, sbend: 6, head: 16, hyaw: -10, kL: [1, 0.1, -0.4], kR: [1, -0.3, 0.3] }, { hL: [56, 40, 8], hR: [56, -28, 12], fL: [-12, 20, 11], fR: [0, -20, 16] });
const B26 = PW({ base: [10, 2], yaw: 26, pel: [0, 0, 31], pitch: 86, twist: -82, spine: 56, head: 22, fyR: 180, fpR: -20, kR: [1, -0.4, 0.2], kL: [1, -0.6, -0.2], fpL: -40, eL: [1, -0.3, 0.3] },
  { hL: [62, -12, 9], hR: [48, -10, 34], fL: [0, -22, 10], fR: [20, -18, 50] });
const B31 = D(CRADLE_HOLD_FAR_B, { base: [14, -2], yaw: 8, pel: [0, 0, 26], pitch: 104, twist: -150, spine: 60, head: 24, hL: [58, -40, 10], hR: [64, 38, 12], fL: [-60, -28, 34], kL: [0, -0.3, 1] });
const B36 = D(CRADLE_HOLD_FAR_B, { yaw: 8, pel: [0, 0, 34], pitch: 112, twist: 176, spine: 46, head: 8, hR: [66, 42, 10], fL: [-30, -20, 14] });

export default move({
  id: 'FarsideCradle', name: 'Far-side cradle', side: 'R', from: 'TOP', to: 'CRADLE', failTo: 'TOP', actor: 'A',
  setup: [
    [0, OA, OB],
    // the left hand comes off the arm onto the jaw; A starts up the back
    [4, DW(OA, { base: [10, 24], yaw: -22, pel: [0, 0, 55], pitch: 62, spine: 22, head: -34, hL: FACE }, { fL: [14, 60, 22], fR: RIDE_R }), null, { ease: 'out' }],
    // B's head is turned away by the crossface; he braces on the hands
    [6, null, DW(OB, { pel: [-2, -2, 45], pitch: 84, spine: -2, head: -30, hyaw: -28 }, { hL: BH_L, hR: BH_R })],
    [8, PW({ base: [18, 30], yaw: -36, pel: [0, 0, 55], pitch: 63, spine: 22, head: -28, hL: CROSS, ...xf, ...aToes }, { hR: [34, -14, 62], fL: UP_L, fR: [-24, 42, 19] }), null],
    // boundary: chest across the shoulders, crossface through, right hand reaching down the far side; B tucks the chin, turns in and slides the far leg back
    [12, PW({ base: [24, 36], yaw: -48, pel: [0, 0, 54], pitch: 64, roll: 10, spine: 22, head: -20, hL: CROSS, ...xf, ...aToes }, { hR: [26, -28, 30], fL: UP_L, fR: UP_R }),
         DW(OB, { pel: [-4, -2, 43], pitch: 82, spine: 4, head: -20, hyaw: 22, kR: [1, -0.3, -0.5] }, { hL: BH_L, hR: [78, -32, 8], fL: BF_L, fR: [-36, -22, 11] }), { easeA: 'in' }],
  ],
  success: [
    // B is folded back onto the hips, the far knee comes up under the elbow and A hooks it
    [16, PW({ base: [26, 38], yaw: -58, pel: [0, 0, 47], pitch: 72, roll: 22, spine: 24, head: -14, hL: CROSS, ...xf, hR: HOOK, ...over, ...aToes }, { fL: UP_L, fR: UP_R }), B16, { ease: 'out' }],
    // A sits the hips back, knee and head come together and B starts over the near hip; he posts on the near side
    [21, PW({ base: [24, 46], yaw: -58, pel: [0, 0, 47], pitch: 66, roll: 12, spine: 24, head: -18, hL: O('neck_01', [0, -2, 6], { name: 'Left arm over the head' }), ...xf, hR: HOOK, ...over, ...aToes }, { fL: UP_L, fR: UP_R }), B21],
    // on the near side, back toward A: the hands lock around head and knee
    [26, PW({ base: [20, 56], yaw: -58, pel: [0, 0, 47], pitch: 60, spine: 22, head: -22, ...lock(B26, [0, 2, 2]), ...aLeg }, { fL: SQ_L, fR: [-10, 68, 18] }), B26, { easeB: 'in' }],
    // onto the shoulders: B kicks the free leg and posts to turn out
    [31, PW({ base: [19, 60], yaw: -56, pel: [0, 0, 46], pitch: 62, spine: 20, head: -28, ...lock(B31, [0, 0, 0]), ...aLeg }, { fL: SQ_L, fR: SQ_R }), B31],
    // bridge against the lock, A sinks the chest
    [37, PW({ base: [20, 60], yaw: -55, pel: [0, 0, 44], pitch: 64, spine: 20, head: -30, ...lock(B36, [0, -4, -2]), ...aLeg }, { fL: SQ_L, fR: SQ_R }), B36, { easeB: 'out' }],
    [45, CRADLE_HOLD_FAR_A, CRADLE_HOLD_FAR_B, { ease: 'out' }],
  ],
  defense: [
    // the far leg shoots back and straight; A's hand closes on the hip instead of the knee
    [15, PW({ base: [25, 37], yaw: -48, pel: [0, 0, 54], pitch: 64, roll: 12, spine: 22, head: -20, hL: CROSS, ...xf, ...aToes }, { hR: [18, -30, 24], fL: UP_L, fR: UP_R }),
         DW(OB, { pel: [-2, -3, 40], pitch: 84, roll: 5, spine: 2, head: -16, hyaw: 30, kR: [0.3, -0.3, -1], fpR: -80 }, { hL: BH_L, hR: [78, -32, 8], fL: BF_L, fR: [-48, -22, 12] }), { easeB: 'out' }],
    // B's head comes through under the arm and up; the crossface slides off behind the neck
    [20, PW({ base: [18, 32], yaw: -38, pel: [0, 0, 56], pitch: 60, spine: 20, head: -28, hL: O('neck_01', [-2, 4, 6], { name: 'Left hand slipping behind the neck' }), ...aToes }, { hR: [30, -12, 64], fL: UP_L, fR: UP_R }),
         DW(OB, { pel: [-4, 0, 44], pitch: 80, spine: -4, head: -48, hyaw: 10 }, { hL: BH_L, hR: BH_R, fL: BF_L, fR: [-30, -18, 14] })],
    // A drops back behind the hips to ride
    [27, DW(OA, { base: [4, 24], yaw: -22, pel: [0, 0, 55], pitch: 60 }, { fL: [16, 62, 22], fR: [-28, 40, 18] }),
         DW(OB, { pel: [-2, 0, 46], pitch: 83, spine: -3, head: -38 }, { hL: BH_L, hR: BH_R })],
    [35, OA, OB, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[16, 'Knee hooked'], [26, 'Lock'], [31, 'Back']], defense: [[15, 'Leg back']] },
});
