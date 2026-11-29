// Warm-up before the match: each wrestler loosens up on his own end of the starting line (STAND_OUT to STAND_OUT).
// A bounces on the toes, swings both arms through two forward circles, steps into a stance, takes a short practice
// level change, steps back and shakes out. B rubs the hands, drops straight into a stance with a short penetration
// step, comes back up, bounces with loose arms and finishes with a windmill (one arm forward, one back).
// The two orders are different on purpose: the wrestlers never do the same thing at the same time.
import { single } from '../../tools/dsl.mjs';
import { stand, walk, pair, heelUp } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { stance, FEET } from './_a.mjs';

const loose = { eL: [-0.8, 0.5, -0.2], eR: [-0.8, -0.5, -0.2] };
/** Hand of a swinging arm: ang 0 hangs down, 90 points forward, 180 up, 270 back; h is the pelvis height. */
const arm = (ang, side, h = 90, r = 45) => {
  const t = ang * Math.PI / 180, s = Math.sin(t), c = Math.cos(t), back = Math.max(0, -s);
  return [+(2 + r * s * (s < 0 ? 0.8 : 1)).toFixed(1), +(side * (22 + 12 * back)).toFixed(1), +(h + 46 - r * c).toFixed(1)];
};

// ---------------------------------------------------------------- A: bounce, arm circles, stance and level change, shake out
const sa = FEET.SA, onA = { at: [-128, 0], yaw: 0, ...sa };
const toesA = deg => ({ L: heelUp(sa.L, deg), R: heelUp(sa.R, deg) });
const circleA = [];                                     // two forward circles of both arms, frames 26 to 50
for (let f = 28; f <= 50; f += 2) {
  const ang = -(f - 26) * 30, top = Math.max(0, -Math.cos(ang * Math.PI / 180));     // down, back, up, front
  circleA.push([f, stand({ ...onA, ...toesA(16 * top), h: 89.5 + 2 * top, pitch: 2 - 3 * Math.sin(ang * Math.PI / 180), spine: 4 - 6 * top, head: -4 - 6 * top,
    hL: arm(ang, 1, 89.5 + 2 * top), hR: arm(ang, -1, 89.5 + 2 * top), eL: [0, 1, -0.3], eR: [0, -1, -0.3], shL: 14 * top, shR: 14 * top })]);
}
const aw = { at: [-128, 0], yaw: 0, L: sa.L, R: sa.R, f: 50 };
const inStance = { pitch: 29, spine: 24, head: -34, hL: [42, 16, 93], hR: [42, -16, 93], eL: null, eR: null, stw: 0 };
const A = [
  [0, STAND_OUT_A],
  // bounces on the toes: the heels pump, the balls of the feet stay where they are
  [3, stand({ ...onA, h: 88.5, pitch: 4, hL: [6, 24, 90], hR: [5, -24, 90] })],
  [6, stand({ ...onA, ...toesA(28), h: 93, hL: [3, 27, 97.5], hR: [5, -26, 97.5], shL: 8, shR: 8 })],
  [10, stand({ ...onA, ...toesA(5), at: [-128, 1], h: 88.5, pitch: 4, hL: [7, 24, 89], hR: [2, -25, 91], htilt: 7 })],
  [14, stand({ ...onA, ...toesA(30), h: 93.3, hL: [2, 26, 97.5], hR: [6, -27, 98], shL: 8, shR: 8 })],
  [18, stand({ ...onA, ...toesA(5), at: [-128, -1], h: 88.5, pitch: 4, hL: [3, 25, 91], hR: [7, -24, 89], htilt: -7 })],
  [22, stand({ ...onA, ...toesA(26), h: 92.8, hL: [5, 27, 97], hR: [3, -26, 97], shL: 6, shR: 6 })],
  [26, stand({ ...onA, h: 89, pitch: 3, hL: arm(0, 1, 89), hR: arm(0, -1, 89) })],
  ...circleA,                                                                                    // ends with the arms down on 50
  // steps the left foot forward into a stance
  ...walk(aw, [{ foot: 'L', to: [-106, 16], footYaw: 12, n: 9, at: [-116.5, 2], h: 73.5, lift: 6, pose: inStance,
    midPose: { h: 83, pitch: 14, spine: 14, head: -18, hL: [26, 20, 92], hR: [24, -20, 92], eL: null, eR: null } }]),         // 59
  [62, stance({ at: [-117, 2.5], L: aw.L, R: aw.R, h: 72, pitch: 31, hL: [43, 15, 91], hR: [40, -17, 94] })],
  // practice level change: the hips drop under the shoulders, the rear heel peels, the hands go to knee height
  [66, stance({ at: [-110.5, 3], L: aw.L, R: heelUp(aw.R, 32), h: 55, pitch: 38, spine: 16, head: -44, hL: [40, 13, 56], hR: [38, -13, 54], kR: [1, -0.1, -0.5] }), 'in'],
  [70, stance({ at: [-116, 2], L: aw.L, R: aw.R, h: 72.5, pitch: 28, hL: [41, 17, 92], hR: [42, -15, 91] }), 'out'],
  [72, stance({ at: [-117, 1.5], L: aw.L, R: aw.R, h: 74, pitch: 26, spine: 22, head: -30, hL: [38, 18, 92], hR: [38, -17, 92] })],
  ...walk({ ...aw, at: [-117, 1.5], f: 72 }, [{ foot: 'L', to: [-128, 11], footYaw: 8, n: 9, at: [-128, 0], lift: 6, pose: { pitch: 3, stw: 0, hL: [5, 25, 90], hR: [4, -25, 90] },
    midPose: { h: 84, pitch: 12, spine: 12, head: -14, hL: [20, 22, 90], hR: [20, -21, 90] } }]),                             // 81
  // shakes out: shoulders up and down, the hands flap, the head rolls from side to side
  [84, stand({ ...onA, at: [-128, 1.5], h: 89.5, shL: 12, shR: 4, hL: [7, 28, 96.5], hR: [1, -24, 92], htilt: 9, wL: [25, 0, 0], wR: [-20, 0, 0], ...loose })],
  [87, stand({ ...onA, at: [-128, -1], h: 89.2, shL: 3, shR: 11, hL: [1, 24, 92], hR: [7, -28, 96.5], htilt: -7, wL: [-20, 0, 0], wR: [25, 0, 0], ...loose })],
  [90, STAND_OUT_A],
];

// ---------------------------------------------------------------- B: hands, stance with a penetration step, bounce, windmill
const sb = FEET.SB, onB = { at: [128, 0], yaw: 180, ...sb };
const toesB = deg => ({ L: heelUp(sb.L, deg), R: heelUp(sb.R, deg) });
const bw = { at: [128, -1], yaw: 180, L: sb.L, R: sb.R, f: 8 };
const BACK_R = [150, 16, 14, 166], LEAD = [113, -12, 14, 190];                // rear foot of the stance, lead foot after the penetration step
const windmill = [];                                    // left arm forward circle, right arm backward circle, frames 70 to 86
for (let f = 72; f <= 86; f += 2) {
  const ang = (f - 70) * 22.5, t = ang * Math.PI / 180;
  windmill.push([f, stand({ ...onB, h: 89.5, pitch: 2, spine: 3, stw: 9 * Math.sin(t), head: -4,
    hL: arm(-ang, 1, 89.5), hR: arm(ang, -1, 89.5), eL: [0, 1, -0.3], eR: [0, -1, -0.3], shL: 7 - 7 * Math.cos(t), shR: 7 - 7 * Math.cos(t) })]);
}
const B = [
  [0, STAND_OUT_B],
  // rubs the hands in front of the chest, looks down the line
  [4, stand({ ...onB, at: [128, -1.5], h: 89.5, pitch: 5, head: 2, hL: [25, 4, 108], hR: [24, -5, 107], eL: null, eR: null })],
  [8, stand({ ...onB, at: [128, -1], h: 89, pitch: 5, head: 0, hL: [22, 6, 104], hR: [26, -4, 106], eL: null, eR: null })],
  // the right foot drops back: stance
  ...walk(bw, [{ foot: 'R', to: [BACK_R[0], BACK_R[1]], footYaw: BACK_R[3], n: 9, at: [139, 2], h: 73.5, lift: 6, pose: { ...inStance, hL: [41, 17, 92], hR: [43, -15, 94] },
    midPose: { h: 83, pitch: 16, spine: 14, head: -18, hL: [30, 16, 98], hR: [30, -16, 98], eL: null, eR: null } }]),         // 17
  [20, stance({ at: [139.5, 2], yaw: 180, L: sb.L, R: BACK_R, h: 72, pitch: 30, hL: [40, 18, 93], hR: [44, -14, 90] })],
  // short penetration step: the lead foot goes in, the hips drop, the rear heel peels
  [23, stance({ at: [134, 1], yaw: 180, L: [121, -11.5, 20, 189, -8], R: BACK_R, h: 65, pitch: 35, spine: 20, head: -40, hL: [42, 15, 76], hR: [42, -14, 74] })],
  [26, stance({ at: [127, 0], yaw: 180, L: LEAD, R: heelUp(BACK_R, 34), h: 54, pitch: 40, spine: 15, head: -46, hL: [40, 13, 54], hR: [38, -13, 52], kR: [1, -0.1, -0.5] }), 'in'],
  [31, stance({ at: [131, 1], yaw: 180, L: LEAD, R: BACK_R, h: 70, pitch: 30, hL: [42, 16, 90], hR: [41, -16, 91] }), 'out'],
  // back out of it: lead foot back, then the rear foot up beside it
  ...walk({ at: [131, 1], yaw: 180, L: LEAD, R: BACK_R, f: 31 }, [
    { foot: 'L', to: [128, -11], footYaw: 188, n: 8, at: [138.5, 2], h: 79, lift: 6, pose: { pitch: 18, spine: 16, head: -20, hL: [28, 19, 92], hR: [28, -19, 92], eL: null, eR: null, stw: 0 },
      midPose: { h: 75, pitch: 26, spine: 22, head: -30, hL: [38, 17, 92], hR: [38, -17, 92], eL: null, eR: null } },
    { foot: 'R', to: [128, 11], footYaw: 172, n: 9, at: [128, 0], lift: 6, pose: { pitch: 3, stw: 0, hL: [4, 25, 90], hR: [5, -25, 90] },
      midPose: { h: 85, pitch: 9, spine: 9, head: -10, hL: [14, 23, 90], hR: [14, -23, 90] } },
  ]),                                                                                            // 48
  // bounces with loose arms and shoulders
  [51, stand({ ...onB, ...toesB(27), h: 92.8, hL: [5, 27, 97.5], hR: [2, -26, 97.5], shL: 9, shR: 9 })],
  [55, stand({ ...onB, ...toesB(5), at: [128, 1], h: 88.5, pitch: 4, hL: [2, 24, 90], hR: [7, -25, 89], htilt: -8, wL: [20, 0, 0], wR: [-20, 0, 0] })],
  [58, stand({ ...onB, ...toesB(30), h: 93.2, hL: [6, 26, 98], hR: [3, -27, 97], shL: 10, shR: 4 })],
  [62, stand({ ...onB, ...toesB(5), at: [128, -1], h: 88.5, pitch: 4, hL: [7, 25, 89], hR: [2, -24, 91], htilt: 8, wL: [-20, 0, 0], wR: [20, 0, 0] })],
  [65, stand({ ...onB, ...toesB(26), h: 92.6, hL: [3, 27, 97], hR: [5, -26, 98], shL: 4, shR: 10 })],
  [70, stand({ ...onB, h: 89.5, pitch: 2, hL: arm(0, 1, 89.5), hR: arm(0, -1, 89.5) })],
  ...windmill,                                                                                   // arms come down on 86
  [90, STAND_OUT_B],
];

export default single({
  id: 'Warmup', name: 'Warm-up on the two ends of the line',
  from: 'STAND_OUT', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[26, 'Level change', 'event'], [50, 'Stance', 'event'], [66, 'Level change', 'event'], [81, 'Shake out', 'event']],
});
