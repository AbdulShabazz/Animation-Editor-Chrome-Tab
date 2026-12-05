// Stuff head to crossface tilt (right): from the top A stuffs B's head with the left hand, swings out square to B's side,
// drives the left forearm across the face to the far shoulder and takes the near leg above the knee with the right hand.
// Follow-through: A backs the hips out and pulls; B is tilted toward A onto the back and A covers chest to chest (near fall).
// Defense: B turns the head into the crossface, peels the hand with the far hand and comes back to a base; A returns to the ride.
// Calmed 2026-12-03 (no bridge and turn of B after the exposure, one settle key into NEARFALL; one settle key each into TOP
// in the Defense; see CALM of tools/dsl.mjs).
import { move, P, D, O } from '../../tools/dsl.mjs';
import { OA, OB, PA, PB } from '../../tools/poses_base.mjs';
import { DW } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const GRIP_HEAD = O('neck_01', [4, 3, 7], { name: 'Left hand on the back of the head' });
const CROSSFACE = O('head', [3, -9, -2], { name: 'Crossface: left forearm across the face, hand to the far shoulder' });
const GRIP_LEG = O('calf_l', [-2, 8, 16], { name: 'Right hand on the near leg above the knee' });
const WAIST = O('spine_01', [8, -13, -8]);
const KNEEL = { fL: [-40, 12, 12], fR: [-38, -12, 12], fpL: -70, fpR: -70, fyL: 0, fyR: 0, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] };
// A square to B's near shoulder, chest on the lat, crossface in
const XF_A = P({ base: [40, 66], yaw: -80, pel: [0, 0, 46], pitch: 62, spine: 20, head: -40, hyaw: 20, hL: CROSSFACE, hR: GRIP_LEG, eL: [0.4, 1, 0], ...KNEEL });
const STUFF_B = D(OB, { pel: [2, 0, 47], pitch: 95, spine: 14, head: 16, hyaw: -15, eL: [-0.2, 1, 0.3], eR: [-0.2, -1, 0.3] });
// B crossfaced: head turned away and cranked back, far hand posted wide
const XF_B = D(OB, { pel: [0, -2, 45], pitch: 86, roll: 4, spine: 4, stw: -10, head: -34, hyaw: -48, htilt: -10, hL: [60, 20, 8], hR: [60, -34, 8] });

export default liftToes(move({
  id: 'CrossfaceTilt', name: 'Stuff head to crossface tilt', side: 'R', from: 'TOP', to: 'NEARFALL', failTo: 'TOP', actor: 'A',
  share: { frame: 17, mode: 'avg', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, OA, OB],
    // left hand to the back of the head; A starts to swing the hips out to the side; B bulls the neck
    // (start, 2026-12-04: the swing starts from rest and runs on through this key into the next; written 'out', A's
    // feet left frame 0 at 7 cm a frame and stopped here)
    [4, DW(D(OA, { base: [14, 36], yaw: -40, pel: [0, 0, 54], pitch: 62, spine: 22, head: -32, hL: GRIP_HEAD, hR: WAIST, fpL: -20 }), { wfL: [30, 72, 20], wfR: [-20, 50, 11] }), null, { ease: [0.42, 0, 0.75, 0.75] }],
    [5, null, D(OB, { pel: [1, 0, 46], pitch: 87, spine: 2, head: -40 })],
    // head stuffed to the mat; the right hand drops to the near leg
    [8, D(XF_A, { base: [28, 54], yaw: -64, pel: [0, 0, 50], pitch: 64, hL: GRIP_HEAD, eL: null }), null],
    [9, null, STUFF_B, { ease: 'in' }],
    // B fights the head back up into the crossface
    [12, XF_A, null],
    [13, null, XF_B],
    // boundary: crossface driven across the jaw, near leg held; B posts wide on the far hand and sits the hips away
    [15, D(XF_A, { pel: [2, 0, 44], pitch: 64, spine: 24 }), D(XF_B, { pel: [0, -4, 44], roll: 6, head: -30, hyaw: -52, hR: [58, -38, 8] })],
  ],
  success: [
    // A backs the hips out and pulls: the near knee comes off the mat, the far hand loses its post
    [19, D(XF_A, { base: [40, 72], yaw: -84, pel: [0, 0, 38], pitch: 66, spine: 22 }), null, { ease: 'out' }],
    [20, null, DW(D(XF_B, { base: [18, 2], pel: [0, 0, 40], pitch: 86, roll: 0, twist: -38, spine: 8, stw: 0, head: -24, hyaw: -40, htilt: 0, kL: [0.9, 0.5, 0] }),
      { whL: [66, 20, 9], whR: [66, -22, 20], wfL: [-10, 26, 20], wfR: [-18, -16, 11] })],
    // the near leg is let go and the right hand reaches over for the far hip; B falls back toward A onto the near side
    [25, D(PA, { base: [38, 70], pel: [0, 0, 36], pitch: 70, hL: CROSSFACE }), null],
    [26, null, DW(P({ base: [8, 2], yaw: 0, pel: [0, 0, 24], pitch: 86, twist: -95, spine: 10, head: -6, hyaw: -30,
      fpL: -30, fpR: -30, fyL: -90, fyR: -90, kL: [0.5, -0.8, 0.3], kR: [0.3, -0.5, 0.8] }), { whL: [46, 26, 12], whR: [50, -20, 44], wfL: [-26, -6, 13], wfR: [-40, -14, 30] })],
    [31, D(PA, { pel: [-4, 0, 36], pitch: 72 }), null],
    [32, null, D(PB, { base: [2, 0], pel: [0, 0, 20], twist: -152, spine: -8, head: 0, hL: [52, -30, 34], hR: [50, 40, 22], fL: [-40, -10, 22], fR: [-44, 24, 14] }), { ease: 'out' }],
    // A settles the weight chest to chest and holds the near fall
    [39, PA, PB, { ease: 'inout' }],
    [44, PA, PB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B turns the face into the crossface so the forearm slides over the back of the head, and reaches for the hand
    [18, null, D(XF_B, { pel: [-2, 0, 44], roll: 0, stw: 0, head: -14, hyaw: 32, htilt: 0, hL: [60, 22, 8], hR: O('hand_l', [0, -3, 0], { name: 'Far hand peels the crossface hand' }) }), { ease: 'out' }],
    [19, D(XF_A, { pel: [0, 0, 46], pitch: 62, hL: O('neck_01', [6, -6, 6], { name: 'Left hand slides behind the head' }), eL: null }), null],
    // the hand is peeled off and thrown forward; B's knees come back under
    [23, null, D(OB, { pel: [-2, 0, 45], head: -38, hyaw: 10, hL: [60, 22, 8], hR: [60, -16, 26] })],
    [24, DW(D(XF_A, { base: [34, 60], yaw: -70, pel: [0, 0, 50], pitch: 58, eL: null, hR: [40, -12, 44] }), { whL: [86, 14, 34] }), null],
    [28, null, OB, { ease: 'inout' }],
    // A scrambles back behind the hips and settles into the ride
    [29, DW(D(OA, { base: [12, 38], yaw: -40, pel: [0, 0, 54], pitch: 60, hL: [40, 14, 60], hR: WAIST, fpL: -20 }), { wfL: [26, 70, 20], wfR: [-22, 48, 11] }), null],
    [34, OA, null, { ease: 'inout' }],
    [39, OA, OB, { ease: 'out' }],
  ],
  marks: { setup: [[9, 'Head stuffed'], [13, 'Crossface']], success: [[19, 'Pull'], [32, 'Back exposed']], defense: [[18, 'Head turned in'], [23, 'Hand peeled']] },
}));
