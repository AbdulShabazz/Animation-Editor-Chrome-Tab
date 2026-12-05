// Covering the hips in the par terre down position (freestyle), one second. Just after the takedown A is beside B's
// hips in the top position and B turns in and posts a foot to come up. A drops the chest onto the hips, knocks the
// posted leg back, circles behind and flattens him; B keeps pushing up on the hands. Ends on the par terre position.
import { single, D } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { PT_A, PT_B, place } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const HIP_L = PT_A.hL, HIP_R = PT_A.hR;
// B turns toward A and steps the left foot up
const B_UP = D(OB, { base: [22, 2], yaw: 12, pel: [0, 0, 54], pitch: 64, spine: 14, stw: 14, head: -24, hyaw: 30,
  hL: [38, 26, 44], eL: [-0.4, 0.8, -0.4], hR: [48, -22, 36], eR: [-0.6, -0.8, 0.2], fL: [8, 23, 14], fpL: 0, fyL: 20, kL: [1, 0.5, 0.4], fR: [-36, -16, 11] });
// the posted leg is driven back out, B lands on the hands with the hips still off the mat
const B_SAG = D(OB, { base: [22, 1], yaw: 5, pel: [0, 0, 33], pitch: 84, spine: -4, stw: 6, head: -30, hyaw: 10,
  hL: [58, 26, 8], hR: [60, -24, 8], eL: [-0.5, 0.8, 0.3], eR: [-0.5, -0.8, 0.3], fL: [-56, 26, 12], fR: [-54, -20, 12], fpL: -80, fpR: -80, kL: [0.4, 0.5, -1], kR: [0.4, -0.5, -1] });
// flat, still pushing up on the hands
const B_FLAT = D(PT_B, { pel: [0, 0, 17], spine: -18, head: -32, hyaw: -10, hL: [60, 24, 8], hR: [62, -24, 8], eL: [-0.5, 0.8, 0.4], eR: [-0.5, -0.8, 0.4], fL: [-68, 30, 12], fR: [-68, -28, 12] });
const B_PUSH = D(PT_B, { pel: [0, 0, 16], spine: -20, head: -34, hL: [68, 20, 8], hR: [70, -20, 8], eL: [-0.4, 0.8, 0.2], eR: [-0.4, -0.8, 0.2] });
// A: chest down on the hips, arms around them, the right knee starting to come over B's leg
const A_DROP = place({ yaw: -10, pitch: 66, spine: 22, head: -28, hyaw: 20, hL: HIP_L, hR: HIP_R, eL: [0, 1, -0.2], eR: [0, -1, -0.2],
  fLW: [-14, 50, 12], kLW: [1, 0.6, -0.6], fpL: -60, fyLW: 0, fRW: [-48, 20, 16], kRW: [1, -0.2, -0.5], fpR: -60, fyRW: -10 }, [26, 10, 80]);
// behind the hips: right knee between B's legs, weight on the lower back
const A_BEHIND = place({ yaw: -6, pitch: 72, spine: 20, head: -26, hyaw: 24, hL: HIP_L, hR: HIP_R, eL: [0, 1, -0.2], eR: [0, -1, -0.2],
  fLW: [-46, 52, 12], kLW: [1, 1, -0.9], fpL: -70, fyLW: 6, fRW: [-58, -4, 14], kRW: [1, -0.3, -0.8], fpR: -70, fyRW: -6 }, [36, 3, 55]);
// knees wide on both sides, the right knee stepping over B's right leg
const A_SETTLE = place({ yaw: -4, pitch: 73, spine: 20, head: -26, hyaw: 24, hL: HIP_L, hR: HIP_R, eL: [0, 1, -0.2], eR: [0, -1, -0.2],
  fLW: [-54, 50, 12], kLW: [1, 1, -1], fpL: -70, fyLW: 6, fRW: [-58, -30, 20], kRW: [1, -0.8, -0.2], fpR: -50, fyRW: -8 }, [40, 2, 41]);

export default liftToes(single({
  id: 'CoverHipsParTerre', name: 'Covering the hips in the par terre down position', from: 'TOP', to: 'PARTERRE',
  keys: [
    [0, OA, OB],
    // (start, 2026-12-04: both start slower from rest and make it up by their keys; B's hand and foot left frame 0 at up
    // to 9 cm a frame. The keys stay on their frames: with B up a frame later, the leg is knocked back faster and A's
    // arms take the hips on another frame)
    [5, null, B_UP, { ease: [0.55, 0, 0.65, 1] }],
    [6, A_DROP, null, { ease: [0.5, 0, 1, 1] }],
    [11, null, B_SAG, { ease: 'in' }],
    [14, A_BEHIND, null],
    [19, null, B_FLAT, { ease: 'out' }],
    [22, A_SETTLE, null],
    [25, null, B_PUSH],
    [30, PT_A, PT_B, { ease: 'out', reseat: true }],
  ],
  marks: [[6, 'Chest on the hips', 'event'], [19, 'Flat', 'event']],
}));
