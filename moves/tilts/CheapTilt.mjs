// Stuff head to cheap tilt (right): from the top A stuffs B's head to the mat with the left hand so the hips come up
// light, drops the left hand to the near wrist and the right hand into the crotch (the cheap tilt grip).
// Follow-through: A sits to the hip and pulls B back onto it, turning the back past 45 degrees into the tilt hold, and holds.
// Defense: B gets the head up, pulls the elbow in to the ribs and squares the hips to the mat; A returns to the ride.
// Calmed 2026-12-03 (no lean back and squeeze and no scissor kick back toward the stomach after the exposure; one settle
// key into TOP in the Defense; see CALM of tools/dsl.mjs).
import { move, P, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { TH_A, TH_B, GRIP_WRIST, GRIP_THIGH, DW, SIT_A, LAP_A, ROLL_B1, ROLL_B2 } from './poses.mjs';
import { TILT_END } from '../br_holdfall/poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const GRIP_HEAD = O('neck_01', [4, 3, 7], { name: 'Left hand on the back of the head' });
const GRIP_CROTCH = O('thigh_r', [-4, 4, -10], { name: 'Right hand in the crotch' });
const WAIST = O('spine_01', [8, -13, -8]);
// head stuffed: chest and face driven down between the hands, elbows flared
const STUFF_B = D(OB, { pel: [2, 0, 47], pitch: 95, spine: 14, head: 16, hyaw: -15, eL: [-0.2, 1, 0.3], eR: [-0.2, -1, 0.3] });
const FEET = { wfL: [7, 48, 14], wfR: [-44, 33, 11], kR: [1, 0.35, -0.8] };   // A's feet stay where the ride had them
const STUFF_A = DW(D(OA, { base: [4, 22], pel: [0, 0, 55], pitch: 66, spine: 22, head: -30, hL: GRIP_HEAD, hR: WAIST }), FEET);

export default liftToes(move({
  id: 'CheapTilt', name: 'Stuff head to cheap tilt', side: 'R', from: 'TOP', to: 'TILT_HOLD', failTo: 'TOP', actor: 'A',
  setup: [
    [0, OA, OB],
    // left hand to the back of the head, weight forward; B bulls the neck and pushes into the hands
    [4, DW(D(STUFF_A, { base: [1, 21], pel: [0, 0, 56], pitch: 63 }), FEET), null, { ease: 'out' }],
    [5, null, D(OB, { pel: [1, 0, 46], pitch: 87, spine: 2, head: -40 })],
    // the head is stuffed to the mat, the hips come up light; the right hand slides from the waist into the crotch
    [8, D(STUFF_A, { hR: GRIP_CROTCH }), null, { ease: 'in' }],
    [9, null, STUFF_B, { ease: 'in' }],
    // boundary: left hand chops down to the near wrist; B is pushing the head back up off the mat
    [13, DW(D(OA, { base: [0, 25], pel: [0, 0, 49], pitch: 72, spine: 18, head: -36, hyaw: 15, hL: GRIP_WRIST, hR: GRIP_CROTCH }), FEET),
         D(STUFF_B, { pel: [0, 1, 46], pitch: 91, roll: -6, spine: 10, head: -6, hL: [34, 14, 20], hR: [62, -26, 8] })],
  ],
  success: [
    // A sits to the hip and hauls the crotch and wrist back; B's hips are pulled over the near knee
    [17, D(SIT_A, { base: [-19, 36], hR: GRIP_CROTCH }), null, { ease: 'out' }],
    [18, null, DW(D(ROLL_B1, { base: [12, 2], head: -10 }), { whL: [22, 8, 21], whR: [62, -24, 10], wfL: [-30, 18, 11], wfR: [-28, -18, 14] })],
    [23, LAP_A, null],
    // B lands on the side across the lap; the right arm goes deep around the far thigh
    [24, null, ROLL_B2],
    // the back is exposed in the tilt hold, which is held
    [30, TH_A, TH_B, { ease: 'out' }],
    // the hold as the first rung of the tilt's ladder takes it (TILT_END: Tilt Success's hands and elbows), the grips seated
    // afresh (G1, 2026-12-04: the end was off TiltNearFall2's first frame at A's forearms)
    [44, TILT_END[0], TH_B, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B gets the head up and the elbow in, far knee wide, hips square to the mat
    [16, null, D(OB, { pel: [2, 0, 41], pitch: 82, spine: -4, head: -46, hL: [50, 15, 9], hR: [62, -26, 8], eL: [-1, 0.1, 0.2], fL: [-38, 15, 11], fR: [-40, -23, 11] }), { ease: 'out' }],
    // the wrist is gone and the crotch grip has nothing to lift; A goes back to the waist
    [18, DW(D(OA, { base: [-3, 22], pel: [0, 0, 50], pitch: 68, hR: WAIST }), { whL: [62, 24, 26], ...FEET }), null],
    // both settle into the ride and hold it
    [26, OA, OB, { ease: 'inout' }],
    [33, OA, OB, { ease: 'out', reseat: true }],
  ],
  marks: { setup: [[9, 'Head stuffed']], success: [[17, 'Pull back'], [30, 'Back exposed']], defense: [[16, 'Head up, elbow in']] },
}));
