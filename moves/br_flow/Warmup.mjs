// Warm-up before the match (Mr Shabazz, 2026-12-04: "slow and deliberate. Weight shifts. Include stance takes, level
// change, fake penetration, head rolls"): each wrestler warms up on his own end of the starting line (STAND_OUT to
// STAND_OUT), 7.07 s, slowly and with nothing else, one movement after the other:
//   weight shifts   the hips move over one foot and then the other, the free heel peels
//   head rolls      chin down, the head rolled over the left shoulder, back, over the right shoulder, up
//   quarter turn    to the left, in place: the lead (left) foot turns on its heel and the trail foot on its ball, both on
//                   the mat; it ends in a stand at a right angle to the opponent, the lead foot ahead
//   stance          the lead foot steps to its place, the hips sink, the hands come up
//   level change    the hips drop and come back up, the hands go down with the shoulders
//   fake shot       the lead foot drives forward with a level change (a fake penetration step), held for a beat
//   recover         the lead foot comes back and he stands up, still at a right angle
//   turn back       the same quarter turn the other way, to face the opponent
// The stance, the level change and the fake are done at a right angle to the opponent ("should be performed at a right
// angle to the opposing wrestler", 2026-12-04). Three distinct steps (tools/steps.mjs): into the stance, the fake, the
// recovery; the two turns keep both feet on the mat and are no steps. A starts with the weight shifts, B with the head
// rolls; B's drills follow A's by 4 frames (0.13 s).
// calm: false keeps the head rolls, which the key thinning would remove.
//
// 2026-12-06 (Mr Shabazz: "visual artifacts and hand anomalies in the MetaHuman warmup animations"), found frame by frame:
//   the turns    A's quarter turn took 2 frames (0.07 s: his drills were moved 8 frames early, onto the last head-roll
//                key) and B's turn back 4: the whole body snapped a quarter turn, the hands passed through the hips
//                and both feet spun about their ankles (the balls of the feet swept 17 cm over the mat), which left
//                them one behind the other on a line, toe in heel. A first repair made the turn part of the step into
//                the stance and of the recovery. Mr Shabazz, the same day: "I'd rather the player make a turn before
//                the fake-shot, recover, then face the other player. Do not combine, to create unnatural sports
//                movements." So each turn is a movement of its own now (24 frames, a key every 3), finished before the
//                step into the stance begins, and begun after the recovery has ended. It is the facing movement of
//                drill: the foot on the side he turns to stays on its heel (the toes just off the mat), the other one
//                on its ball (the heel just off the mat), and the feet end one ahead of the other and 9 cm apart
//                sideways, which is where the stance wants them. On the balls of both feet they would end toe in heel
//                again (1 cm apart). The step into the stance (14 frames) and the recovery (18) have even timing: with a
//                foot in the air on the middle key they start and stop by themselves. The clip is 32 frames (1.07 s)
//                longer, 7.07 s: 48 frames for the two turns, while the step and the recovery, which had shared 46
//                frames with the old turns, take 32 on their own. No drill was made faster.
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

const r1 = v => +v.toFixed(1), LAST = 212, RAD = Math.PI / 180;
const BALL = 11.1;                 // cm along the foot from the ankle to where the ball stands on the mat (as heelUp)
const TURN = 24, PIVOT = 8;        // a quarter turn: its frames (30 fps) and its keys (one every 3 frames)
const HQ = 87;                     // pelvis height of the stand at a right angle (the feet are 36 cm apart there)

/** Ankle [x, y, up, yaw, pitch] of a standing foot turned `a` degrees about its ball (`lift`: degrees the heel comes up). */
const onBall = (foot, a, lift = 0) => {
  const y0 = foot[3] * RAD, y1 = (foot[3] + a) * RAD, bx = foot[0] + BALL * Math.cos(y0), by = foot[1] + BALL * Math.sin(y0);
  const flat = [r1(bx - BALL * Math.cos(y1)), r1(by - BALL * Math.sin(y1)), 14, r1(foot[3] + a), 0];
  return lift ? heelUp(flat, lift) : flat;
};
/** The same foot turned `a` degrees on its heel: the ankle stays where it is over the mat (`toes`: degrees the toes come up;
 *  the ankle rises with them, as the heel, 5.5 cm behind it, stays on the mat). */
const HEEL = 5.5;
const onHeel = (foot, a, toes = 0) => [foot[0], foot[1], r1(14 + HEEL * Math.sin(toes * RAD) - 9.4 * (1 - Math.cos(toes * RAD))), r1(foot[3] + a), toes];
const mid = (a, b, t = 0.5) => [r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)];
// How much of a quarter turn is done on its key i: half a share on the first and on the last key, a full share on the keys
// between them, so the turn picks up and stops over 3 frames and runs evenly in between (the hips 2.3 degrees per 60-fps
// frame at most, the trail ankle 0.9 cm per frame: under the 1 cm at which tools/steps.mjs would take the foot as moved).
const share = i => (i <= 0 ? 0 : i >= PIVOT ? 1 : (2 * i - 1) / (2 * (PIVOT - 1)));

/**
 * Keys [[frame, pose, ease], ...] of one wrestler. headFirst: the head rolls come before the weight shifts.
 * t: the frames of his drills { go, turned, stance, down, up, fake, held, rec, face }: the quarter turn from go to turned, the
 * step into the stance from turned to stance, the level change down and up, the fake reached and held, the recovery from
 * held to rec, the turn back from rec to face.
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
  if (t.turned - t.go !== TURN || t.face - t.rec !== TURN) throw new Error('Warmup: a quarter turn takes ' + TURN + ' frames');
  if (t.face > LAST - 2) throw new Error('Warmup: the clip must end still');
  // The quarter turn to the left, a movement of its own. The lead (left) foot turns on its heel: its ankle stays where it is
  // and the toes are just off the mat. The trail foot turns on its ball, which stays where it stands (the heel swings out,
  // just off the mat). Both feet stay on the mat, so it is no step. He ends standing at a right angle to the opponent, the
  // lead foot ahead and the feet 9 cm apart sideways; the pelvis has come over the middle of the feet and 2.5 cm down.
  // k: how much of the turn is done (0 the stand facing the opponent at pelvis height h0, 1 the stand at a right angle).
  // The hanging hands open 1.5 cm with the turn: in the stand at a right angle the trail leg is behind, and the female MetaHuman's
  // forearm would otherwise lie on her hip there (0.1 cm).
  const Lq = onHeel(feet.L, 90), Rq = onBall(feet.R, 90), Qat = mid(Lq, Rq);
  const turned = (k, h0) => ({ yaw: r1(yaw + 90 * k), at: mid(mark, Qat, k), L: onHeel(feet.L, 90 * k, r1(11 * Math.sin(Math.PI * k))),
    R: onBall(feet.R, 90 * k, r1(9 * Math.sin(Math.PI * k))), h: r1(h0 + (HQ - h0) * k),
    hL: [3, r1(25 + 1.5 * k), r1(h0 + (HQ - h0) * k) + 1], hR: [3, -r1(25 + 1.5 * k), r1(h0 + (HQ - h0) * k) + 1] });
  const quarterStand = turned(1, HQ);
  for (let i = 1; i < PIVOT; i++) add(t.go + i * TURN / PIVOT, turned(share(i), 89.5));
  add(t.turned, quarterStand);
  // The stance: the lead foot leaves the mat and comes down ahead and to the left, the hips sink and the hands come up; the
  // trail foot stays. One step, with a middle key that has the foot in the air.
  // The hands keep their place against the shoulders at every level (hands(h): [forward, left, up] for a pelvis at h).
  const Ls = pt(24, 9, 14, 10), hands = (h, fwd = 0) => ({ hL: [38 + fwd, 16, h + 16], hR: [38 + fwd, -16, h + 16] });
  const stance = (o = {}) => ({ yaw: yq, at: xy(5, 0), L: Ls, R: Rq, h: 74, pitch: 28, spine: 24, head: -32, ...hands(74), eL: null, eR: null, ...o });
  const air = (to, up) => [...mid(Lq, to), up, r1((Lq[3] + to[3]) / 2), -6];
  add(Math.round((t.turned + t.stance) / 2), { yaw: yq, at: mid(Qat, xy(5, 0)), L: air(Ls, 21), R: Rq, h: 81.5, pitch: 13, spine: 13, head: -16,
    hL: [20, 24, 93], hR: [20, -24, 93], eL: null, eR: null });
  add(t.stance, stance());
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
  // recover: the lead foot comes back to where it stood after the turn while he stands up, still at a right angle to the
  // opponent; the trail heel comes down. One step again.
  add(Math.round((t.held + t.rec) / 2), { yaw: yq, at: mid(Qat, xy(19, 0), 0.45), L: air(Lf, 22), R: heelUp(Rq, 10), h: 77, pitch: 19, spine: 14, head: -18,
    hL: [27, 24, 87], hR: [27, -24, 87], eL: null, eR: null });
  add(t.rec, quarterStand);
  // the turn back to face the opponent: the same quarter turn the other way, onto the marks; the clip ends still (2 frames or more)
  for (let i = 1; i < PIVOT; i++) add(t.rec + i * TURN / PIVOT, turned(1 - share(i), 90));
  keys.push([t.face, start]); keys.push([LAST, start]);
  keys.sort((x, y) => x[0] - y[0]);
  return keys;
}

// Frames at 30 fps. A's weight shifts are over at 38 and his head rolls at 76; B's head rolls at 42 and his weight shifts at 80.
const A = athlete({ mark: [-128, 0], yaw: 0, feet: FEET.SA, start: STAND_OUT_A, headFirst: false,
  t: { go: 76, turned: 100, stance: 114, down: 128, up: 141, fake: 157, held: 164, rec: 182, face: 206 } });
const B = athlete({ mark: [128, 0], yaw: 180, feet: FEET.SB, start: STAND_OUT_B, headFirst: true,
  t: { go: 80, turned: 104, stance: 118, down: 132, up: 145, fake: 161, held: 167, rec: 185, face: 209 } });

export default single({
  id: 'Warmup', name: 'Warm-up on the two ends of the line',
  from: 'STAND_OUT', to: 'STAND_OUT', calm: false,
  keys: pair(A, B),
  marks: [[4, 'Weight shifts', 'event'], [40, 'Head rolls', 'event'], [78, 'Quarter turn', 'event'], [102, 'Stance', 'event'], [116, 'Level change', 'event'],
    [142, 'Fake shot', 'event'], [166, 'Recover', 'event'], [184, 'Turn back', 'event']],
});
