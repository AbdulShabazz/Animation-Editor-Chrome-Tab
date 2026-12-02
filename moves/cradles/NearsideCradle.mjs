// Near-side cradle (right): from the top position A lays the left arm over B's neck, swings the hips out square to B and
// hooks the right arm behind the near knee. Follow-through: A drives the head down to the knee, locks the hands under
// B's chest and rocks B over the far hip onto the shoulders; B posts, kicks the free leg and bridges into the cradle.
// Defense: B kicks the near leg straight back out of the hook, gets the head up and bases; A has to ride again (top).
import { move, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { PW, DW, jointOf, onAt, mid, plus, CRADLE_HOLD_A, CRADLE_HOLD_B } from './poses.mjs';

// A's feet in pair space: the ride, and the square stance A drives from (the same feet as in the hold)
const RIDE_R = [-42, 25, 11], SQ_L = [11, 118, 12], SQ_R = [-15, 72, 12];
// B's planted hands and feet in pair space
const BH_L = [82, 22, 8], BH_R = [82, -22, 8], BF_R = [-14, -16, 11];

const NECK = O('neck_01', [-2, 2, 6], { name: 'Left arm over the neck' });
const HOOK = O('calf_l', [-7, 3, 7], { name: 'Right arm behind the near knee' });
const aLeg = { fpL: -55, fpR: -70, kL: [0.6, 0.3, -0.8], kR: [1, -0.1, -0.7], fyL: 10, fyR: 0 };
// locked hands: both wrists at one point between B's neck and near knee, the elbows wrapped around head and knee
const lock = (b, d = [0, 0, 0]) => {
  const at = plus(mid(jointOf(b, 'neck_01'), jointOf(b, 'calf_l')), d);
  return { hL: onAt(b, 'neck_01', plus(at, [3, 0, 0]), { name: 'Left arm around the head, hands locked' }), hR: onAt(b, 'calf_l', plus(at, [-3, 0, 0]), { name: 'Right arm behind the knee, hands locked' }),
    eL: [0.5, 0.8, -0.3], eR: [-0.5, -0.5, 0.7] };
};

// ---- B through the follow-through
const B16 = DW(OB, { pel: [0, 3, 41], pitch: 78, spine: 40, sbend: -14, head: 16, hyaw: 20, kL: [1, 0.3, -0.6], kR: [1, -0.3, -0.6] }, { hL: [76, 34, 8], hR: [78, -26, 8], fL: [-8, 22, 11], fR: BF_R });
const B20 = DW(OB, { base: [22, -2], yaw: -8, pel: [0, 0, 38], pitch: 84, twist: 38, spine: 56, sbend: -8, head: 22, kL: [1, 0.4, 0], kR: [1, -0.4, -0.5] },
  { hL: [46, 22, 20], hR: [60, -46, 8], fL: [0, 14, 26], fR: [10, -32, 11] });
const B26 = PW({ base: [20, -4], yaw: -22, pel: [0, 0, 30], pitch: 88, twist: 88, spine: 62, head: 24, fyL: 180, fpL: -20, kL: [1, 0.5, 0], kR: [1, 0.6, -0.2], fpR: -40, eR: [1, 0.3, 0.3] },
  { hL: [50, 14, 30], hR: [70, 24, 9], fL: [20, 24, 40], fR: [14, 22, 10] });
const B31 = D(CRADLE_HOLD_B, { base: [18, -4], yaw: -4, pel: [0, 0, 26], pitch: 106, twist: 142, spine: 60, head: 26, hL: [58, -36, 12], hR: [62, 44, 10], fR: [-58, 30, 34], kR: [0, 0.4, 1] });
const B37 = D(CRADLE_HOLD_B, { yaw: 6, pel: [0, 0, 34], pitch: 112, twist: 158, spine: 46, head: 8, hR: [66, 42, 10], fR: [-30, 22, 14] });

export default move({
  id: 'NearsideCradle', name: 'Near-side cradle', side: 'R', from: 'TOP', to: 'CRADLE', failTo: 'TOP', actor: 'A',
  share: { frame: 13, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, OA, OB],
    // the arm comes over the neck, the outside foot starts around; B feels it and gets the head up
    [4, DW(OA, { base: [2, 28], yaw: -28, pel: [0, 0, 54], pitch: 62, spine: 22, head: -34, hL: NECK }, { hR: [28, 2, 67], fL: [8, 70, 22], fR: RIDE_R }), null, { ease: 'out' }],
    [6, null, DW(OB, { pel: [-3, 2, 44], pitch: 83, spine: -4, head: -48 }, { hL: BH_L, hR: BH_R })],
    // hips swing out square; the waist arm lets go and drops for the knee
    [8, PW({ base: [8, 62], yaw: -48, pel: [0, 0, 48], pitch: 68, spine: 22, head: -22, hyaw: 20, hL: NECK, ...aLeg }, { hR: [16, 30, 32], fL: SQ_L, fR: [-32, 50, 19] }), null],
    // boundary: chest in the ribs, head held, forearm behind the knee, hands not yet together; B pushes the knee back and leans in
    [12, PW({ base: [12, 74], yaw: -62, pel: [0, 0, 42], pitch: 76, spine: 22, head: -10, hyaw: 30, hL: NECK, hR: HOOK, ...aLeg }, { fL: SQ_L, fR: SQ_R }),
         DW(OB, { pel: [-6, 5, 40], pitch: 81, roll: -6, spine: -4, head: -48, hyaw: 24, kL: [1, 0.3, -0.5], kR: [1, -0.3, -0.6] }, { hL: [78, 32, 8], hR: BH_R, fL: [-30, 22, 11], fR: BF_R }), { easeA: 'in' }],
  ],
  success: [
    // the head is driven down to the knee, the knee is pulled up under the chest
    [16, PW({ base: [14, 74], yaw: -62, pel: [0, 0, 42], pitch: 76, spine: 26, head: -6, hyaw: 30, hL: NECK, hR: HOOK, ...aLeg }, { fL: SQ_L, fR: SQ_R }), B16, { ease: 'out' }],
    // locked; B is tipped over the far hip, posts the right hand and grabs at the lock
    [20, PW({ base: [18, 66], yaw: -60, pel: [0, 0, 44], pitch: 72, spine: 24, head: -12, hyaw: 20, ...lock(B20, [0, 2, 0]), ...aLeg }, { fL: SQ_L, fR: SQ_R }), B20],
    // on the far side, folded: the knee is at the face
    [26, PW({ base: [20, 62], yaw: -58, pel: [0, 0, 48], pitch: 62, spine: 22, head: -22, ...lock(B26, [0, -2, 0]), ...aLeg }, { fL: SQ_L, fR: SQ_R }), B26, { easeB: 'in' }],
    // on the back: B kicks the free leg and posts to turn out
    [31, PW({ base: [20, 60], yaw: -56, pel: [0, 0, 42], pitch: 66, spine: 20, head: -28, ...lock(B31, [0, -4, -2]), ...aLeg }, { fL: SQ_L, fR: SQ_R }), B31],
    // bridge: the hips come up against the lock, A sinks the chest
    [37, PW({ base: [20, 60], yaw: -55, pel: [0, 0, 44], pitch: 64, spine: 20, head: -30, ...lock(B37, [0, -4, -2]), ...aLeg }, { fL: SQ_L, fR: SQ_R }), B37, { easeB: 'out' }],
    [45, CRADLE_HOLD_A, CRADLE_HOLD_B, { ease: 'out' }],
  ],
  defense: [
    // B kicks the near leg straight back: the knee is gone, the hook closes on the mat
    [15, PW({ base: [12, 76], yaw: -62, pel: [0, 0, 42], pitch: 76, spine: 22, head: -14, hyaw: 30, hL: NECK, ...aLeg }, { hR: [10, 32, 12], fL: SQ_L, fR: SQ_R }),
         DW(OB, { pel: [-2, 5, 39], pitch: 84, roll: -6, spine: -4, head: -50, hyaw: 10, kL: [0.3, 0.3, -1], fpL: -80 }, { hL: [80, 30, 8], hR: BH_R, fL: [-50, 26, 12], fR: BF_R }), { easeB: 'out' }],
    // B comes back up under the hips, head high, and pushes back into A
    [20, PW({ base: [4, 46], yaw: -38, pel: [0, 0, 55], pitch: 60, spine: 20, head: -30, hL: NECK, ...aLeg }, { hR: [26, -8, 67], fL: [10, 106, 13], fR: [-30, 50, 20] }),
         DW(OB, { pel: [-5, 2, 43], pitch: 81, spine: -4, head: -48 }, { hL: BH_L, hR: BH_R, fL: [-30, 20, 14], fR: BF_R })],
    // A gives up the head and goes back behind the hips
    [26, DW(OA, { base: [0, 36], yaw: -30, pel: [0, 0, 54], pitch: 60 }, { fL: [10, 84, 22], fR: RIDE_R }),
         DW(OB, { pel: [-2, 0, 46], pitch: 83, spine: -3, head: -38 }, { hL: BH_L, hR: BH_R })],
    [34, OA, OB, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[20, 'Lock'], [31, 'Back']], defense: [[15, 'Leg kicked free']] },
});
