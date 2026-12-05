// Whizzer hip-over (right), the standing wrestler's counter to a single leg: B is on a knee with A's left leg. A
// overhooks B's left arm with the right arm, hops the free foot in, drives the right hip under B's chest, kicks the
// captured leg back through B's legs and throws B over the hip to the back, then covers in the near fall: B lands with
// the near shoulder still turned up and A's weight flattens him.
// Defense: B keeps the head up and the hips under him, hugs the leg tight and rides the hop; A has to square back up.
// Calmed 2026-12-03 (no bridge after the landing: B lands and stays down, the shoulder rolls flat under A's weight).
import { move, D, O } from '../../tools/dsl.mjs';
import { state, PA, PB } from '../../tools/poses_base.mjs';
import { W } from './poses.mjs';

const [A0, B0] = state('SINGLE', true);                                            // A stands, B holds A's left leg
const WHIZ = O('upperarm_l', [-6, 6, -9], { name: 'Right arm whizzers the left arm' });
const HEAD = O('neck_01', [-2, 2, 9], { name: 'Left hand on the head' });
const LEG = { hL: B0.hL, hR: B0.hR };                                              // B's lock on the leg

// B on the right knee with both feet where the position has them (pair space), so the base can travel without sliding the feet
const BK = (o, w = {}) => W({ yaw: 180, spine: 20, head: -32, hyaw: -10, fpR: -70, kR: [1, -0.1, -0.8], ...LEG, ...o }, { fL: [14, -14, 14], fR: [74, 20, 12], fwR: 180, ...w });

export default move({
  id: 'WhizzerHipOver', name: 'Whizzer hip-over', side: 'R', from: 'SINGLE (A held)', to: 'NEARFALL', failTo: 'SINGLE (A held)', actor: 'A',
  setup: [
    [0, A0, B0],
    // the whizzer goes in over the left arm; B widens the base, posting the lead foot out, and sinks the hips
    [3, D(A0, { pel: [-6, 0, 79], hR: WHIZ, eR: [0.2, -0.7, 0.6] }), null, { ease: 'out' }],
    [5, null, BK({ base: [40, 5], pel: [0, 0, 49], pitch: 38, head: -34 }, { fL: [17, -24, 20] })],
    // A hops the free foot up and starts to turn the hip in, pushing the head down with the left hand
    [8, W({ base: [-26, -8], yaw: 25, pel: [0, 0, 79], pitch: 38, spine: 24, head: -24, hR: WHIZ, hL: HEAD },
      { fL: [-12, 12, 14], fR: [-30, -26, 22], fwL: 12, fwR: 30, eR: [0.2, -0.7, 0.6] }), null],
    [9, null, BK({ base: [38, 6], yaw: 176, pel: [0, 0, 52], pitch: 40, roll: 6, head: -30 }, { fL: [20, -34, 14], kL: [-0.4, -0.9, 0.2] })],
    // boundary: the foot is planted under B's chest, the hip is on the shoulder and the whizzer is cranked
    [13, W({ base: [-15, -15], yaw: 95, pel: [0, 0, 78], pitch: 24, spine: 22, head: -20, hyaw: 20, hR: WHIZ, hL: HEAD, fpL: -20 },
      { fL: [-12, 12, 15], fR: [0, -25, 14], fwL: 40, fwR: 110, eR: [0.6, -0.4, 0.7] }),
      BK({ base: [36, 10], yaw: 166, pel: [0, 0, 57], pitch: 44, roll: 12, spine: 22, head: -24 }, { fL: [20, -34, 14], kL: [-0.4, -0.9, 0.2] }), { easeA: 'in' }],
  ],
  success: [
    // hips in and under; the captured leg kicks back through the grip, between B's legs, and B comes off the knee
    [17, W({ base: [10, -4], yaw: 186, pel: [0, 0, 68], pitch: 46, spine: 22, head: -20, hR: WHIZ },
      { fL: [50, -10, 30], fR: [6, 10, 14], fwL: 180, fwR: 195, eR: [0.6, 0, 0.8], kL: [0.3, 0, -1], hL: [-24, -22, 70] }),
      W({ base: [36, 16], yaw: 160, pel: [0, 0, 70], pitch: 60, roll: 10, spine: 24, head: 0, fpL: -40, fpR: -60 },
        { fL: [44, -34, 28], fR: [70, 30, 22], hR: [-4, 50, 40], hL: [-34, 22, 78], eL: [0, 0.7, -0.7] }), { ease: 'out' }],
    // A bows with the leg high: B is over the right hip, feet off the mat
    [21, W({ base: [14, 2], yaw: 212, pel: [0, 0, 76], pitch: 76, spine: 24, head: -10, hR: WHIZ },
      { fL: [76, -6, 98], fR: [6, 10, 14], fwL: 200, fwR: 215, eR: [0.4, 0.3, 0.9], hL: [-12, -34, 60] }),
      W({ base: [6, 18], yaw: 190, pel: [0, 0, 102], pitch: 88, twist: 15, spine: 16, head: 10, fpL: -30, fpR: -30 },
        { fL: [74, -22, 86], fR: [66, 44, 92], hL: [-40, -2, 72], hR: [-40, 28, 60], eL: [-0.3, 1, 0] })],
    [25, W({ base: [20, 12], yaw: 255, pel: [0, 0, 66], pitch: 84, spine: 18, head: -6 },
      { fL: [30, -10, 24], fR: [8, 22, 14], fwL: 230, fwR: 250, hR: [-18, -8, 40], hL: [22, -40, 40] }),
      W({ base: [-4, 14], yaw: 240, pel: [0, 0, 96], pitch: 102, twist: 70, spine: 12, head: 14, fpL: -30, fpR: -30 },
        { fL: [14, 78, 84], fR: [28, 74, 96], hL: [-18, -38, 60], hR: [-34, -10, 50] })],
    // B comes down on the shoulders, the legs still going over; A falls in on top
    [29, W({ base: [28, 36], yaw: 285, pel: [0, 0, 54], pitch: 76, spine: 16, head: -16, fpL: -40, fpR: -40 },
      { fL: [52, 66, 14], fR: [12, 66, 14], fwL: 280, fwR: 280, hR: [12, -10, 34], hL: [54, -16, 30] }),
      W({ base: [2, 8], yaw: 322, pel: [0, 0, 44], pitch: 106, twist: 150, spine: 10, head: 14 },
        { fL: [-42, 28, 62], fR: [-32, 50, 50], hL: [46, -46, 14], hR: [28, 18, 30] }), { easeB: 'in' }],
    // B lands with the near shoulder still turned up; A's weight rolls it flat, chest to chest
    // (A's grips a hair off the hold's own offsets, so the last key seats them afresh and the clip ends exactly on NEARFALL;
    // 2026-12-01)
    [34, D(PA, { base: [34, 54], pel: [0, 0, 36], pitch: 74, hL: O('neck_01', [6, -8, -1]), hR: O('thigh_r', [-12, -10, 7]) }),
      D(PB, { pel: [0, 0, 17], twist: 154, roll: -6, fL: [-50, -18, 30], fR: [-48, 24, 22] }), { ease: 'out' }],
    [45, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B keeps the head up, sits the hips under and hugs the leg to the chest: the hip finds nothing to lift
    [16, W({ base: [-18, -19], yaw: 106, pel: [0, 0, 79], pitch: 26, spine: 22, head: -18, hyaw: 20, hR: WHIZ, hL: HEAD, fpL: -30 },
      { fL: [-12, 12, 16], fR: [0, -25, 14], fwL: 40, fwR: 110, eR: [0.6, -0.4, 0.7] }),
      BK({ base: [35, 9], yaw: 172, pel: [0, 0, 48], pitch: 32, roll: 6, spine: 18, head: -44 }, { fL: [20, -34, 14], kL: [-0.4, -0.9, 0.2] }), { easeB: 'out' }],
    [21, W({ base: [-20, -18], yaw: 96, pel: [0, 0, 79], pitch: 26, spine: 22, head: -20, hyaw: 20, hR: WHIZ, hL: HEAD, fpL: -20 },
      { fL: [-12, 12, 15], fR: [0, -25, 14], fwL: 40, fwR: 110, eR: [0.6, -0.4, 0.7] }),
      BK({ base: [35, 8], yaw: 176, pel: [0, 0, 50], pitch: 34, roll: 4, spine: 18, head: -42 }, { fL: [20, -34, 14], kL: [-0.4, -0.9, 0.2] })],
    // A has to hop back out and square the hips over the leg again; B brings the lead foot back under him
    [28, W({ base: [-41, -6], yaw: 12, pel: [0, 0, 80], pitch: 36, spine: 24, head: -24, hR: O('spine_03', [2, -12, 12]), hL: O('spine_03', [2, 12, 12]) },
      { fL: [-12, 12, 14], fR: [-50, -30, 22], fwL: 12, fwR: 6 }),
      BK({ base: [41, 5], yaw: 178, pel: [0, 0, 50], pitch: 38, head: -34 }, { fL: [17, -24, 20] })],
    [36, A0, B0, { ease: 'out' }],
  ],
  marks: { success: [[17, 'Hip in'], [29, 'Mat']], defense: [[16, 'Leg held']] },
});
