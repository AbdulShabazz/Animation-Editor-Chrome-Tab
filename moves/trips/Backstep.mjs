// Back-step headlock throw (right): from the collar tie B postures up and squares; A goes with it, steps the right
// foot across in front of B's feet, swings the left foot behind and turns the hips in under B with the right arm
// around the head, then throws B over the back and the right shoulder: A bows and turns hard to his left, B's hips go up
// over A's back and he comes over the right shoulder head down, A lets the head go and steps out to his right, and B
// lands on the back in front of him, still turned a little to his side. Only then does A turn to the mat and come down
// across the chest: the near fall, and A's weight flattens him.
// Defense: B drops the hips, stiff-arms A's hip with the free hand and steps behind it; A has to turn back out to the tie.
// Calmed 2026-12-03 (no bridge after the landing: B lands and stays down, the shoulder rolls flat under A's weight).
// Success re-authored 2026-12-04 (Mr Shabazz): B falls over A, close to A's right shoulder, instead of being swung
// around him, and he has landed before A faces the mat.
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, PA, PB } from '../../tools/poses_base.mjs';
import { W, toBody } from './poses.mjs';
import { air } from '../throws/poses.mjs';
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)
import { tieStartA } from '../_start.mjs';   // the start: A's hand on B's elbow lets go where it is held (2026-12-04)

const WRIST = O('hand_r', [0, 0, 2], { name: 'Left hand pulls the wrist' });
const POST = O('upperarm_r', [10, -2, 0], { name: 'Left hand posts on the biceps', blendIn: 1 });
const BLOCK = O('pelvis', [12, 10, 2], { name: 'Left hand blocks the hip' });
const NECK = O('neck_01', [19, 6, 0]);        // the right arm around the head at the hips-in
const HEAD = O('neck_01', [-4, 6, -4], { name: 'Right arm keeps the head', blendOut: 1 });   // ... and as B goes up over the shoulder

// hips in: A's hips all the way in and under, B on the toes and bent over A's back
const A16 = W({ base: [24, 2], yaw: 186, pel: [0, 0, 58], pitch: 36, spine: 22, head: -20, hR: NECK, hL: WRIST },
  { fL: [28, -12, 14], fR: [22, 22, 14], fwL: 175, fwR: 195, eR: [1, -0.2, 0.1] });
const B16 = W({ base: [54, 18], yaw: 170, pel: [0, 0, 86], pitch: 66, spine: 26, head: 4, hR: O('spine_02', [-21, 12, 7]), hL: O('pelvis', [-2, -10, 14], { blendOut: 1 }), fpL: -40, fpR: -40 },
  { fL: [46, -18, 21], fR: [58, 30, 17] });

export default move({
  id: 'Backstep', name: 'Back-step throw', side: 'R', from: 'TIE', to: 'NEARFALL', failTo: 'TIE', actor: 'A',
  setup: tieStartA([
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
  ]),
  success: [
    // hips all the way in and under; B is on the toes, bent over A's back
    [16, A16, B16, { ease: 'out' }],
    // B's hips come up on A's back, the legs kicked up behind; the head stays under A's right arm
    [18, null, { ...air({ base: [36, 26], yaw: 174, pel: [0, 0, 120], pitch: 112, spine: 18, head: 10, eL: [0, 0.6, 0.8], kL: [-0.9, 0.3, -0.3], kR: [-0.9, -0.3, -0.3] },
      { fL: [10, 14, -70], fR: [16, -8, -66], hR: [34, -30, 40] }), hL: toBody([36, 26], 174, [4, -16, 104]) }],
    // A straightens the legs, bows and turns hard to his left on the feet
    [19, W({ base: [26, 12], yaw: 236, pel: [0, 0, 72], pitch: 56, spine: 20, head: -4, hR: HEAD },
      { fL: [28, -12, 14], fR: [22, 22, 14], fwL: 215, fwR: 240, hL: [22, -12, 76], eR: [-0.2, 0.3, -1] }), null],
    // the top: B upside down against A's right shoulder, the legs over it
    [20, null, air({ base: [-26, 14], yaw: 180, pel: [0, 0, 124], pitch: 176, spine: 12, head: 12 },
      { fL: [12, 10, -54], fR: [16, -8, -50], hL: [26, 30, 48], hR: [30, -30, 44] })],
    // A lets the head go and steps out to his right, still bent; B comes over his shoulder, the back turning to the mat
    [22, W({ base: [31, 38], yaw: 250, pel: [0, 0, 75], pitch: 38, spine: 14, head: -12 },
      { fL: [46, 52, 26], fR: [14, 60, 26], fwL: 240, fwR: 258, hR: [24, 30, 86], hL: [34, 18, 76] }),
      air({ base: [-16, 8], yaw: 180, pel: [0, 0, 102], pitch: 206, twist: -6, spine: 10, head: 12 },
        { fL: [22, 12, -50], fR: [28, -10, -46], hL: [30, 34, 48], hR: [24, -18, 32] })],
    [24, null, air({ base: [-4, -2], yaw: 180, pel: [0, 0, 66], pitch: 240, twist: -14, spine: 8, head: 12 },
      { fL: [22, 12, -46], fR: [26, -10, -42], hL: [30, 36, 48], hR: [20, -16, 30] })],
    // B lands on the back, the near shoulder still turned up; A is still on his feet, bent over him
    [26, W({ base: [36, 50], yaw: 256, pel: [0, 0, 73], pitch: 38, spine: 18, head: -24 },
      { fL: [57, 66, 16], fR: [18, 72, 16], fwL: 252, fwR: 266, hR: [8, 32, 60], hL: [46, 20, 60] }),
      D(PB, { pel: [0, 0, 22], twist: 154, roll: -6, fL: [-44, -20, 26], fR: [-44, 22, 24], hR: [30, 46, 32] }), { easeB: 'in' }],
    // he takes the fall in one motion and stays down
    [29, null, D(PB, { pel: [0, 0, 16.5], twist: 156, roll: -5, fL: [-44, -20, 15], fR: [-44, 22, 14.5], hR: [32, 46, 30] })],
    // only now A turns to the mat and comes down across the chest; B's shoulder goes flat under him
    [35, D(PA, { base: [34, 56], pel: [0, 0, 36], pitch: 74 }), null, { ease: 'out' }],
    [44, PA, PB, { easeA: 'out', easeB: 'inout', reseat: true }],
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
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [33, TA_TIED, null, { easeA: 'out' }],
    [36, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }],
  ],
  marks: { success: [[16, 'Hips in'], [20, 'Over'], [26, 'Landed'], [35, 'Cover']], defense: [[15, 'Hip block']] },
});
