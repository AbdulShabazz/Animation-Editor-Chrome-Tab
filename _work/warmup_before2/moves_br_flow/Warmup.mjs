// Warm-up before the match (Mr Shabazz, 2026-12-04: "slow and deliberate. Weight shifts. Include stance takes, level
// change, fake penetration, head rolls"): each wrestler warms up on his own end of the starting line (STAND_OUT to
// STAND_OUT), 6 s, slowly and with nothing else:
//   weight shifts   the hips move over one foot and then the other, the free heel peels
//   head rolls      chin down, the head rolled over the left shoulder, back, over the right shoulder, up
//   stance          a quarter turn to the left into the stance: the lead (left) foot steps to its place while the trail
//                   foot turns on its ball, the hips sink, the hands come up
//   level change    the hips drop and come back up, the hands go down with the shoulders
//   fake shot       the lead foot drives forward with a level change (a fake penetration step), held for a beat
//   recover         the lead foot comes back onto its mark while he stands up and turns back to face the opponent
// The stance, the level change and the fake are done at a right angle to the opponent ("should be performed at a right
// angle to the opposing wrestler", 2026-12-04). Three distinct steps (tools/steps.mjs): into the stance, the fake, the
// recovery; the trail foot only turns on its ball, together with the lead foot's first and last step. A starts with
// the weight shifts, B with the head rolls; B's drills follow A's by 4 frames (0.13 s).
// calm: false keeps the head rolls, which the key thinning would remove.
//
// 2026-12-06 (Mr Shabazz: "visual artifacts and hand anomalies in the MetaHuman warmup animations"), found frame by frame:
//   the turns    A's quarter turn took 2 frames (0.07 s: his drills were moved 8 frames early, onto the last head-roll
//                key) and B's turn back 4: the whole body snapped a quarter turn, the hands passed through the hips
//                and both feet spun about their ankles (the balls of the feet swept 17 cm over the mat), which left
//                them one behind the other on a line, toe in heel. The turn is now part of the step into the stance
//                and of the recovery (22 to 24 frames each, a middle key): the trail foot turns on its ball, which
//                stays where it stands, and the lead foot is in the air.
//   the hands    at the low point of the level change the hands stayed at chest height in space while the shoulders
//                came down to them: the elbows folded flat (179 degrees) and the fists stood in the shoulders. The
//                hands now go down with the shoulders (the stance's own arm shape at every level).
//   the fake     the lead foot slid 26 cm over the mat (no middle key), and the level was so low (50) that the
//                MetaHuman, whose legs are 18 cm longer than the source's, laid the trail shin flat on the mat: a
//                kneel, not a penetration step, with the fists at the chest. The step now leaves the mat, the level
//                is 57, the trail foot is on its ball (heel up 30 degrees; the knee stays 19 cm over the mat on the
//                MetaHuman) and the hands reach forward to the legs.
import { single } from '../../tools/dsl.mjs';
import { stand, pair, heelUp } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { FEET } from './_a.mjs';

const r1 = v => +v.toFixed(1), LAST = 180, RAD = Math.PI / 180;
const BALL = 11.1;                 // cm along the foot from the ankle to where the ball stands on the mat (as heelUp)
const TURN = 16;                   // frames (30 fps) a quarter turn takes at least

/** Ankle [x, y, up, yaw, pitch] of a standing foot turned `a` degrees about its ball (`lift`: degrees the heel comes up). */
const onBall = (foot, a, lift = 0) => {
  const y0 = foot[3] * RAD, y1 = (foot[3] + a) * RAD, bx = foot[0] + BALL * Math.cos(y0), by = foot[1] + BALL * Math.sin(y0);
  const flat = [r1(bx - BALL * Math.cos(y1)), r1(by - BALL * Math.sin(y1)), 14, r1(foot[3] + a), 0];
  return lift ? heelUp(flat, lift) : flat;
};
const mid = (a, b, t = 0.5) => [r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)];

/**
 * Keys [[frame, pose, ease], ...] of one wrestler. headFirst: the head rolls come before the weight shifts.
 * t: the frames of his drills { go, stance, down, up, fake, held, face }: the step into the stance from go to stance, the
 * level change down and up, the fake reached and held, the recovery from held to face.
 */
function athlete({ mark, yaw, feet, start, headFirst, t }) {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  // the drills face a quarter turn to the left of the opponent (yaw + 90): body offsets in that frame to pair space
  const yq = yaw + 90, cq = Math.cos(yq * RAD), sq = Math.sin(yq * RAD);
  const xy = (f, l) => [r1(mark[0] + f * cq - l * sq), r1(mark[1] + f * sq + l * cq)];
  const pt = (f, l, up = 14, fy = 0, fp = 0) => [...xy(f, l), up, r1(yq + fy), fp];
  const keys = [[0, start]];
  const add = (f, o, ease) => keys.push([f, stand({ at: mark, yaw, L: feet.L, R: feet.R, h: 89.5, spine: 4, ...o }), ease]);
  // weight over one foot (1 = left): the pelvis moves over it, that hip rises, the other heel peels
  const over = side => ({ at: [r1(mark[0] - 0.36 * side * 11 * s), r1(mark[1] + 0.36 * side * 11 * c)], roll: r1(2.5 * side), stw: r1(-2 * side), h: 89,
    [side > 0 ? 'R' : 'L']: heelUp(side > 0 ? feet.R : feet.L, 11) });
  const shifts = f0 => { add(f0 + 10, over(1), 'inout'); add(f0 + 24, over(-1), 'inout'); add(f0 + 34, {}, 'inout'); };
  const rolls = f0 => {
    add(f0 + 6, { head: 22 }, 'inout');                         // chin down
    add(f0 + 14, { head: 6, htilt: 28 }, 'inout');              // over the left shoulder
    add(f0 + 22, { head: -26 }, 'inout');                       // back
    add(f0 + 30, { head: 6, htilt: -28 }, 'inout');             // over the right shoulder
    add(f0 + 36, {}, 'inout');                                  // up
  };
  if (headFirst) { rolls(t.go - 74); shifts(t.go - 34); } else { shifts(t.go - 72); rolls(t.go - 36); }
  if (t.stance - t.go < TURN || t.face - t.held < TURN) throw new Error('Warmup: a quarter turn needs ' + TURN + ' frames or more');
  if (t.face > LAST - 2) throw new Error('Warmup: the clip must end still');
  // The stance, taken with a quarter turn to the left: the trail (right) foot turns on its ball, which stays where it stands (the
  // heel swings out), while the lead foot leaves its mark and comes down ahead and to the left; the hips sink and the hands
  // come up. Both feet move in the same frames, so it is one step. The middle key keeps the ball on its spot (a straight line
  // between the end keys would cut the corner) and has the heel off the mat.
  // The hands keep their place against the shoulders at every level (hands(h): [forward, left, up] for a pelvis at h).
  const Rq = onBall(feet.R, 90), Ls = pt(24, 9, 14, 10), hands = (h, fwd = 0) => ({ hL: [38 + fwd, 16, h + 16], hR: [38 + fwd, -16, h + 16] });
  const stance = (o = {}) => ({ yaw: yq, at: xy(5, 0), L: Ls, R: Rq, h: 74, pitch: 28, spine: 24, head: -32, ...hands(74), eL: null, eR: null, ...o });
  // halfway round (to and fro): the lead foot in the air between its mark and where it is going, the trail foot half turned
  const half = (Lair, o) => ({ yaw: yaw + 45, at: mid(mark, xy(5, 0), 0.45), L: Lair, R: onBall(feet.R, 45, 10), h: 85, pitch: 11, spine: 11, head: -14,
    hL: [20, 21, 93], hR: [20, -21, 93], eL: null, eR: null, ...o });
  const Lhalf = to => [...mid(feet.L, to, 0.5), 22, r1(feet.L[3] + 50), -6];
  add(Math.round((t.go + t.stance) / 2), half(Lhalf(Ls)), 'in');
  add(t.stance, stance(), 'out');
  // level change: down and back up; the shoulders come down 23 cm and forward 4, and the hands with them
  add(t.down, stance({ h: 58, pitch: 36, spine: 26, head: -40, hL: [42, 16, 67], hR: [42, -16, 67] }), 'inout');
  add(t.up, stance(), 'inout');
  // fake penetration: the lead foot drives forward (it leaves the mat: a middle key, so that it does not slide), the level drops,
  // the hands go to the legs, the trail heel peels; held for a beat
  const Lf = pt(46, 9, 14, 6);
  const fake = { at: xy(19, 0), L: Lf, R: heelUp(Rq, 30), h: 57, pitch: 42, spine: 22, head: -40, hL: [58, 16, 58], hR: [58, -13, 58] };
  add(Math.round((t.up + t.fake) / 2), stance({ at: xy(11, 0), L: pt(36, 9, 18, 8, -6), R: heelUp(Rq, 12), h: 66, pitch: 35, spine: 23, head: -36, hL: [46, 16, 76], hR: [46, -15, 76] }), 'in');
  add(t.fake, stance(fake), 'out');
  add(t.held, stance(fake), 'inout');
  // recover: the lead foot comes back onto its mark while he stands up and turns back to face the opponent (the trail foot turns
  // back on its ball); one step again, and the clip ends still (2 frames or more)
  add(Math.round((t.held + t.face) / 2), half(Lhalf(Lf), { at: mid(mark, xy(19, 0), 0.4), h: 80, pitch: 16, spine: 13, head: -16, hL: [26, 21, 90], hR: [26, -21, 90] }), 'in');
  keys.push([t.face, start, 'out']); keys.push([LAST, start]);
  keys.sort((x, y) => x[0] - y[0]);
  return keys;
}

// Frames at 30 fps. A's weight shifts are over at 38 and his head rolls at 76; B's head rolls at 42 and his weight shifts at 80.
const A = athlete({ mark: [-128, 0], yaw: 0, feet: FEET.SA, start: STAND_OUT_A, headFirst: false,
  t: { go: 76, stance: 98, down: 112, up: 125, fake: 141, held: 148, face: 172 } });
const B = athlete({ mark: [128, 0], yaw: 180, feet: FEET.SB, start: STAND_OUT_B, headFirst: true,
  t: { go: 80, stance: 102, down: 116, up: 129, fake: 145, held: 151, face: 175 } });

export default single({
  id: 'Warmup', name: 'Warm-up on the two ends of the line',
  from: 'STAND_OUT', to: 'STAND_OUT', calm: false,
  keys: pair(A, B),
  marks: [[4, 'Weight shifts', 'event'], [40, 'Head rolls', 'event'], [78, 'Stance', 'event'], [100, 'Level change', 'event'], [126, 'Fake shot', 'event'], [150, 'Recover', 'event']],
});
