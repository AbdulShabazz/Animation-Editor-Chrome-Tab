// Out of bounds in the top / down series: the whistle goes in the referee's position (TOP). A takes the hand off the
// elbow, slides the right arm back over B's hips, pushes himself up off B's back and backs away to his end of the
// starting line with three steps, watching B. B comes back off the hands, steps the right foot up, stands and walks to
// his own end in one long stride, where he turns about on the left foot to face A. Both finish on STAND_OUT.
// A walks the 120 cm backward on purpose: it is the one way to be on the mark, facing in, within three seconds.
// Calmed 2026-12-03 (no fidgets before the whistle, no rock back and look round by B, three steps back for A instead of
// four (the path of ClockExpiresTopDown), no settle keys on the mark; level pitch and head through the walks; B gets
// up into a half kneel, stands up through one long stride onto the mark and turns about on that foot: three steps).
import { single, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { stand, walk, pair, heelUp } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { TOPFEET, toHand } from './_a.mjs';

const { AL, AR, AR0, BL } = TOPFEET;
const bent = { eL: null, eR: null };

// ---------------------------------------------------------------- A: lets go, stands up off B's back, backs to his end
const FLANK = O('spine_01', [3, -24, 1], { name: 'Right hand around the far side' });
const BACK = O('pelvis', [-4, -6, 15], { name: 'Right hand on the lower back' });
const a = { at: [-24, 38], yaw: -10, L: AL, R: AR0, f: 22 };
const A = [
  [0, OA],
  // whistle: the left hand leaves the elbow, the right arm comes back round the waist
  [8, D(OA, { pel: [-1, 0, 55], pitch: 58, spine: 18, head: -28, hR: FLANK, hL: toHand([-6, 20], -14, [60, 32, 52]) }), 'inout'],
  // kneels tall with the right hand on B's lower back, the left on his own thigh
  [13, stand({ at: [-8, 23], yaw: -14, h: 57, pitch: 30, spine: 12, head: -10, L: AL, R: AR, kR: [1, 0, -0.8], hL: [27, 20, 51], hR: BACK, ...bent })],
  // pushes off: the right knee leaves the mat, the toes are still tucked
  [18, stand({ at: [-15, 31], yaw: -12, h: 64, pitch: 22, spine: 12, head: -6, L: AL, R: heelUp(AR0, 50), kR: [1, 0, -0.6], hL: [24, 21, 62], hR: [23, -15, 64], ...bent })],
  [22, stand({ at: [-24, 38], yaw: -10, h: 79, pitch: 12, spine: 8, head: -4, L: AL, R: AR0, hL: [12, 25, 85], hR: [12, -24, 85] })],
  // three steps back, eyes on B
  ...walk(a, [
    { foot: 'L', to: [-92, 12], footYaw: 6, yaw: -6, n: 17, via: [-48, 57], swing: -5, pose: { pitch: 5, head: -4 }, midPose: { pitch: 6, head: -4 } },
    { foot: 'R', to: [-128, -11], footYaw: -8, yaw: -2, n: 18, via: [-93, -13], swing: -5, pose: { pitch: 4, head: -4 }, midPose: { pitch: 5, head: -4 } },
    { foot: 'L', to: [-128, 11], footYaw: 8, yaw: 0, n: 16, lift: 6, swing: 0, pose: { pitch: 3, head: -4 }, midPose: { pitch: 4, head: -4 } },
  ]),                                                                                            // on the mark at 73
  [88, STAND_OUT_A],
];

// ---------------------------------------------------------------- B: up off the hands, walks to his end, turns about
const RUP = [58, -13, 14, -6];                                                 // the right foot stepped up in front: a half kneel
const b = { at: [24, -4], yaw: 0, L: BL, R: RUP, f: 25 };
/** walk() in which the planted foot turns with the body: a pivot on the spot (the ankle stays where it is, so it is no
 *  step) that keeps the angle to the body it had when the step began. */
const pivotWalk = (st, list) => list.flatMap(s => {
  const pl = s.foot === 'L' ? 'R' : 'L', P = st[pl], rel = P[3] - st.yaw, y1 = s.yaw ?? st.yaw, yM = (st.yaw + y1) / 2;
  st[pl] = [P[0], P[1], 14, y1 + rel];
  return walk(st, [{ ...s, midPose: { ...(s.midPose || {}), [pl]: [P[0], P[1], 14, yM + rel] } }]);
});
const B = [
  [0, OB],
  // the weight comes off his back: the hands come off the mat and he comes back onto the knees
  [13, D(OB, { pel: [-9, 0, 47.5], pitch: 58, spine: 9, head: -16, hL: [40, 22, 26], hR: [40, -22, 26], ...bent }), 'inout'],
  [17, D(OB, { pel: [-10, 0, 48.5], pitch: 42, spine: 11, head: -12, hL: [26, 21, 40], hR: [22, -20, 42], ...bent })],
  // right foot up in front of him: a half kneel
  [21, stand({ at: [18, -2], yaw: 0, h: 49.5, pitch: 38, spine: 12, head: -12, L: BL, R: [30, -16, 24, -8, -35], kL: [1, 0.2, -0.8], kR: [1, -0.2, 0.3], hL: [26, 20, 40], hR: [24, -19, 46], ...bent })],
  [25, stand({ at: [24, -4], yaw: 0, h: 50, pitch: 36, spine: 12, head: -12, L: BL, R: RUP, kL: [1, 0.2, -0.8], hL: [27, 19, 40], hR: [36, -16, 52], ...bent })],
  ...pivotWalk(b, [
    // stands up through one long stride: the left foot comes through onto its mark
    { foot: 'L', to: [128, -11], footYaw: -20, yaw: -30, n: 24, via: [58, 8], pose: { pitch: 5, head: -4 }, midPose: { h: 72, pitch: 26, spine: 12, head: -10, hL: [16, 22, 74], hR: [28, -17, 70], ...bent } },
    // turns about to the right on the left foot; the right foot comes round onto its mark
    { foot: 'R', to: [128, 11], footYaw: -188, yaw: -180, n: 26, via: [106, -8], at: [128, 0], pose: { pitch: 3, head: -4 }, midPose: { pitch: 4, head: -4, hyaw: -12 } },
  ]),                                                                                            // on the mark at 75
  [88, STAND_OUT_B],
];

export default single({
  id: 'OutOfBoundsTopDown', name: 'Out of bounds in the top / down series: A lets go, both get up and go to the ends of the line',
  from: 'TOP', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[5, 'Whistle', 'event'], [8, 'Break', 'event'], [25, 'Up', 'event'], [75, 'On the mark', 'event']],
});
