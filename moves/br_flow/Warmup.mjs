// Warm-up before the match (Mr Shabazz, 2026-12-04: "slow and deliberate. Weight shifts. Include stance takes, level
// change, fake penetration, head rolls"): each wrestler warms up on his own end of the starting line (STAND_OUT to
// STAND_OUT), 6 s, slowly and with nothing else:
//   weight shifts   the hips move over one foot and then the other, the free heel peels
//   head rolls      chin down, the head rolled over the left shoulder, back, over the right shoulder, up
//   stance          the lead (left) foot steps forward into the stance, hands up
//   level change    the hips drop and come back up
//   fake shot       the lead foot drives forward with a level change (a fake penetration step), held for a beat
//   recover         the lead foot comes back onto its mark and he stands up
// The stance, the level change and the fake are done at a right angle to the opponent ("should be performed at a right
// angle to the opposing wrestler", 2026-12-04): each pivots a quarter turn to his left on the balls of his feet first,
// which puts the left foot ahead, and pivots back before he stands. Three steps of the lead foot at most; the trail foot
// stays on its mark. A starts with the weight shifts, B with the head rolls; B's drills follow A's by 0.47 s.
// calm: false keeps the head rolls, which the key thinning would remove.
import { single } from '../../tools/dsl.mjs';
import { stand, pair, heelUp } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { FEET } from './_a.mjs';

const r1 = v => +v.toFixed(1), LAST = 180;

/** Keys [[frame, pose, ease], ...] of one wrestler; order: 'shifts first' or 'head first'. */
function athlete({ mark, yaw, feet, start, headFirst, d = 0 }) {
  const c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180);
  // the drills face a quarter turn to the left of the opponent (yaw + 90): body offsets in that frame to pair space
  const yq = yaw + 90, cq = Math.cos(yq * Math.PI / 180), sq = Math.sin(yq * Math.PI / 180);
  const pt = (f, l, up = 14, fy = 0, fp = 0) => [r1(mark[0] + f * cq - l * sq), r1(mark[1] + f * sq + l * cq), up, r1(yq + fy), fp];
  const keys = [[0, start]];
  const add = (f, o, ease) => keys.push([f, stand({ at: mark, yaw, L: feet.L, R: feet.R, h: 89.5, spine: 4, ...o }), ease]);
  // weight over one foot (1 = left): the pelvis moves over it, that hip rises, the other heel peels
  const over = side => ({ at: [r1(mark[0] - 0.36 * side * 11 * s), r1(mark[1] + 0.36 * side * 11 * c)], roll: r1(2.5 * side), stw: r1(-2 * side), h: 89,
    [side > 0 ? 'R' : 'L']: heelUp(side > 0 ? feet.R : feet.L, 11) });
  const shifts = f0 => { add(f0 + 10, over(1), 'inout'); add(f0 + 24, over(-1), 'inout'); add(f0 + 36, {}, 'inout'); };
  const rolls = f0 => {
    add(f0 + 6, { head: 22 }, 'inout');                         // chin down
    add(f0 + 14, { head: 6, htilt: 28 }, 'inout');              // over the left shoulder
    add(f0 + 22, { head: -26 }, 'inout');                       // back
    add(f0 + 30, { head: 6, htilt: -28 }, 'inout');             // over the right shoulder
    add(f0 + 36, {}, 'inout');                                  // up
  };
  if (headFirst) { rolls(6); shifts(48); } else { shifts(4); rolls(42); }
  // the quarter turn: a pivot on the balls of both feet, the feet stay on their marks (the left foot now ahead)
  const turned = { yaw: yq, L: [feet.L[0], feet.L[1], 14, r1(feet.L[3] + 90)], R: [feet.R[0], feet.R[1], 14, r1(feet.R[3] + 90)] };
  add(88 + d, turned, 'inout');
  // the stance: the lead foot steps forward, the hips sink, the hands come up
  const stance = (o = {}) => ({ yaw: yq, at: [r1(mark[0] + 14 * cq), r1(mark[1] + 14 * sq)], L: pt(30, 15, 14, 10), R: pt(-11, -2, 14, -22), h: 74, pitch: 28, spine: 24,
    head: -32, hL: [38, 16, 90], hR: [38, -16, 90], eL: null, eR: null, ...o });
  add(98 + d, { ...stance(), L: pt(15, 14, 22, 6), h: 82, pitch: 14, spine: 14, head: -18 }, 'inout');
  add(108 + d, stance(), 'out');
  // level change: down and back up
  add(121 + d, stance({ h: 58, pitch: 36, spine: 26, head: -40 }), 'inout');
  add(132 + d, stance(), 'inout');
  // fake penetration: the lead foot drives forward, the level drops, the hands go to the legs, held for a beat
  const fake = { at: [r1(mark[0] + 30 * cq), r1(mark[1] + 30 * sq)], L: pt(56, 14, 14, 6), h: 50, pitch: 40, spine: 20, head: -38, hL: [50, 14, 60], hR: [50, -14, 60] };
  add(146 + d, stance(fake), 'out');
  add(152 + d, stance(fake), 'inout');
  // recover: the lead foot comes back onto its mark and he stands up
  add(162 + d, { ...stance(), L: pt(16, 13, 22, 4), h: 80, pitch: 16, spine: 14, head: -16 }, 'inout');
  // the foot is back on its mark; the pivot back follows and ends 2 frames or more before the last frame, so that the clip
  // ends still (2026-12-04: B, whose drills come late, pivoted back over the last 4 frames)
  const tEnd = Math.min(177 + d, LAST - 2), tTurn = Math.min(170 + d, tEnd - 4);
  add(tTurn, turned, 'out');
  keys.push([tEnd, start, 'inout']); keys.push([LAST, start]);
  keys.sort((x, y) => x[0] - y[0]);
  return keys;
}

const A = athlete({ mark: [-128, 0], yaw: 0, feet: FEET.SA, start: STAND_OUT_A, headFirst: false, d: -8 });   // A's drills 14 frames (0.47 s) ahead of B's
const B = athlete({ mark: [128, 0], yaw: 180, feet: FEET.SB, start: STAND_OUT_B, headFirst: true, d: 6 });

export default single({
  id: 'Warmup', name: 'Warm-up on the two ends of the line',
  from: 'STAND_OUT', to: 'STAND_OUT', calm: false,
  keys: pair(A, B),
  marks: [[4, 'Weight shifts', 'event'], [42, 'Head rolls', 'event'], [84, 'Stance', 'event'], [104, 'Level change', 'event'], [128, 'Fake shot', 'event'], [154, 'Recover', 'event']],
});
