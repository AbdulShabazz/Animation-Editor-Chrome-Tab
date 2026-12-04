// Back-step headlock throw (right): from the collar tie B postures up and squares; A goes with it, steps the right
// foot across in front of B's feet, swings the left foot behind and turns the hips in under B with the right arm
// around the head, then throws B over the right hip and follows to the near fall: B lands with the near shoulder still
// turned up and A's weight flattens him.
// Defense: B drops the hips, stiff-arms A's hip with the free hand and steps behind it; A has to turn back out to the tie.
// Calmed 2026-12-03 (no bridge after the landing: B lands and stays down, the shoulder rolls flat under A's weight).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, PA, PB } from '../../tools/poses_base.mjs';
import { W } from './poses.mjs';

const WRIST = O('hand_r', [0, 0, 2], { name: 'Left hand pulls the wrist' });
const POST = O('upperarm_r', [10, -2, 0], { name: 'Left hand posts on the biceps', blendIn: 1 });
const BLOCK = O('pelvis', [12, 10, 2], { name: 'Left hand blocks the hip' });

export default move({
  id: 'Backstep', name: 'Back-step throw', side: 'R', from: 'TIE', to: 'NEARFALL', failTo: 'TIE', actor: 'A',
  setup: [
    [0, TA, D(TB, { hL: { ...TB.hL, blendOut: 1, extend: false } })],     // TA / TB; B's hand on the elbow lets go at once
    // B postures up, posts on the biceps and steps the lead foot back to square the hips
    [4, null, W({ base: [52, 8], yaw: 180, pel: [0, 0, 79], pitch: 30, spine: 16, head: -26, hR: TB.hR, hL: POST },
      { fL: [36, -13, 21], fR: [71, 26, 14] })],
    // A goes with it: the right foot comes up and crosses in front of B's feet
    [5, W({ base: [-34, -6], yaw: 30, pel: [0, 0, 72], pitch: 30, spine: 20, head: -26, hR: O('neck_01', [9, 0, 4]), hL: O('lowerarm_r', [-2, 0, 1]) },
      { fL: [-29, 12, 14], fR: [-36, -14, 22], fwL: 30, fwR: 50 }), null],
    [8, W({ base: [-24, -8], yaw: 75, pel: [0, 0, 68], pitch: 20, spine: 18, head: -20, hyaw: 10, hR: O('neck_01', [6, 5, 3]), hL: WRIST, fpL: -20 },
      { fL: [-29, 12, 15], fR: [0, 10, 22], fwL: 55, fwR: 120 }),
      W({ base: [54, 12], yaw: 174, pel: [0, 0, 77], pitch: 34, spine: 18, head: -22, hR: O('spine_03', [8, 14, 4]), hL: POST },
        { fL: [42, -14, 14], fR: [71, 26, 14] })],
    // boundary: right foot planted across, hips half turned, arm sliding around the head; B is pulled onto the toes
    [12, W({ base: [-16, -8], yaw: 116, pel: [0, 0, 64], pitch: 14, spine: 16, head: -16, hyaw: 20, hR: O('neck_01', [10, 7, -1]), hL: WRIST, fpL: -35 },
      { fL: [-28, 12, 16], fR: [20, 22, 14], fwL: 70, fwR: 150, eR: [1, -0.3, 0] }),
      W({ base: [52, 14], yaw: 168, pel: [0, 0, 76], pitch: 44, spine: 24, head: -8, hR: O('spine_03', [5, 22, -6]), hL: [30, 20, 70], fpR: -20 },
        { fL: [42, -14, 14], fR: [71, 26, 15] }), { easeA: 'in' }],
  ],
  success: [
    // hips all the way in and under; B is on the toes, bent over A's back
    [16, W({ base: [24, 2], yaw: 186, pel: [0, 0, 58], pitch: 36, spine: 22, head: -20, hR: O('neck_01', [19, 6, 0]), hL: WRIST },
      { fL: [28, -12, 14], fR: [22, 22, 14], fwL: 175, fwR: 195, eR: [1, -0.2, 0.1] }),
      W({ base: [54, 18], yaw: 170, pel: [0, 0, 86], pitch: 66, spine: 26, head: 4, hR: O('spine_02', [-21, 12, 7]), hL: O('pelvis', [-2, -10, 14]), fpL: -40, fpR: -40 },
        { fL: [46, -18, 21], fR: [58, 30, 17] }), { ease: 'out' }],
    // A straightens the legs and bows: B leaves the mat over the right hip
    [20, W({ base: [26, 8], yaw: 212, pel: [0, 0, 74], pitch: 70, spine: 24, head: -10, hR: O('neck_01', [-1, 7, 6]), hL: WRIST },
      { fL: [28, -12, 14], fR: [22, 22, 14], fwL: 190, fwR: 215, eR: [-1, 0.2, 0.2] }),
      W({ base: [16, 21], yaw: 190, pel: [0, 0, 102], pitch: 88, twist: 15, spine: 16, head: 10, hR: O('spine_02', [-16, 8, -12]), hL: O('spine_02', [4, -12, 12]), fpL: -30, fpR: -30 },
        { fL: [80, 26, 96], fR: [78, 44, 90] })],
    [24, W({ base: [28, 16], yaw: 255, pel: [0, 0, 66], pitch: 84, spine: 18, head: -6, hR: O('neck_01', [-6, -2, 8]), hL: WRIST },
      { fL: [36, -4, 14], fR: [18, 28, 14], fwL: 230, fwR: 250, eR: [-0.8, -0.6, 0.2] }),
      W({ base: [5, 17], yaw: 240, pel: [0, 0, 96], pitch: 102, twist: 70, spine: 12, head: 14, hR: O('spine_02', [-3, -3, -13]), fpL: -30, fpR: -30 },
        { fL: [22, 80, 84], fR: [36, 76, 96], hL: [-10, -36, 60] })],
    // B comes down on the shoulders, the legs still going over; A drops with the head
    [28, W({ base: [30, 38], yaw: 285, pel: [0, 0, 54], pitch: 76, spine: 16, head: -16, hR: O('neck_01', [-2, -8, 4]), hL: WRIST, fpL: -40, fpR: -40 },
      { fL: [54, 66, 14], fR: [14, 68, 14], fwL: 280, fwR: 280, eR: [0.3, -0.8, 0.6] }),
      W({ base: [4, 10], yaw: 322, pel: [0, 0, 44], pitch: 106, twist: 150, spine: 10, head: 14 },
        { fL: [-40, 30, 62], fR: [-30, 52, 50], hL: [48, -44, 14], hR: [30, 20, 30] }), { easeB: 'in' }],
    // B lands with the near shoulder still turned up; A's weight rolls it flat, chest to chest
    [33, D(PA, { base: [34, 54], pel: [0, 0, 36], pitch: 74 }), D(PB, { pel: [0, 0, 17], twist: 154, roll: -6, fL: [-50, -18, 30], fR: [-48, 24, 22] }), { ease: 'out' }],
    [44, PA, PB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B sits the hips back, stiff-arms A's hip and pulls the head out
    [15, W({ base: [-8, -6], yaw: 135, pel: [0, 0, 62], pitch: 28, spine: 20, head: -16, hR: O('neck_01', [10, 7, -1]), hL: WRIST, fpL: -35 },
      { fL: [-27, 11, 16], fR: [20, 22, 14], fwL: 90, fwR: 150, eR: [1, -0.3, 0] }),
      W({ base: [56, 8], yaw: 178, pel: [0, 0, 64], pitch: 44, spine: 14, head: -30, hR: O('spine_03', [5, 22, -6]), hL: BLOCK },
        { fL: [42, -14, 14], fR: [71, 26, 14] }), { easeB: 'out' }],
    [20, W({ base: [-10, -6], yaw: 126, pel: [0, 0, 64], pitch: 34, spine: 20, head: -14, fpL: -25 },
      { fL: [-27, 11, 15], fR: [20, 22, 14], fwL: 90, fwR: 150, hR: [-4, 24, 110], hL: [-40, 36, 96] }),
      W({ base: [60, 4], yaw: 174, pel: [0, 0, 66], pitch: 38, spine: 12, head: -32, hL: BLOCK },
        { fL: [54, -24, 14], fR: [71, 26, 14], hR: [6, 34, 96] })],
    // A turns back out, the right foot stepping back; both reach for the tie again
    [27, W({ base: [-46, -10], yaw: 12, pel: [0, 0, 75], pitch: 30, spine: 20, head: -30, hR: O('neck_01', [8, 2, 5]) },
      { fL: [-29, 12, 14], fR: [-50, -18, 22], fwL: 16, fwR: 10, hL: [-8, 26, 100] }),
      W({ base: [56, 8], yaw: 180, pel: [0, 0, 75], pitch: 33, spine: 20, head: -30, hR: O('neck_01', [-8, -2, 5]) },
        { fL: [40, -16, 20], fR: [71, 26, 14], hL: [10, -14, 100] })],
    [36, TA, TB, { ease: 'out' }],
  ],
  marks: { success: [[16, 'Hips in'], [28, 'Mat']], defense: [[15, 'Hip block']] },
});
