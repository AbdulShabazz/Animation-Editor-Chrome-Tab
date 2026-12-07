// Neutral cue clips (TODO.md 2.6, approved by Mr Shabazz on 2026-12-03): what a wrestler shows in the neutral stance,
// so that the entry clips are chosen by context and never at random. One wrestler each (spec `solo: true`: the export
// writes <clip>.fbx of A only), like the game's own L_ locomotion clips, and exactly their convention: the left
// player's slot, the root static at X = -70 facing +X, played in place with no root motion. The travel comes from the
// character's movement; a planted foot slides back under the hips at the speed of travel, as in L_StepF.
//   stance loops    the lead foot (left, right, square) at two levels (upright, low), one breath per loop
//   stance changes  a single hop from one stance to another (both feet together: one step)
//   hands           guard high, guard low, a reach low or high with each hand; layered from the spine in the game
// Each clip carries what it shows as notify states named like gameplay tags (track Cues, see below), so the game reads the
// cues of TODO.md 2.6 from the clips that play instead of measuring poses (Mr Shabazz, 2026-12-04).
//   steps           the four steps of L_StepF/B/L/R for the right-lead and the square stance (the game's own clips serve the left lead)
//   low steps       the same four steps in the three low stances (2026-12-04, TODO.md 2.6: "steps in the low stances"): the
//                   left lead low, the right lead low and the square low, the hips at the low stance's height
// B stands still on his mark and is not exported. No unnecessary movement (README conventions): calm: false keeps the
// breath, which the key thinning would otherwise remove as too small.
import { single, D, mirror, R } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';

// ---------------------------------------------------------------- stances (body frame of A: forward, left, up; cm)
// LEFT_UP is NEUTRAL (the game's L_Idle and S_NEUTRAL_A); SQ_UP has the feet of the game's L_Square.
const LEFT_UP = NA;
const LEFT_LOW = D(NA, { pel: [0, 0, 58], pitch: 42, spine: 27, head: -47, fL: [18, 20, 14], fR: [-16, -20, 14], hL: [42, 16, 76], hR: [42, -16, 76] });
const SQ_UP = D(NA, { fL: [2, 24, 14], fR: [2, -24, 14] });
const SQ_LOW = D(LEFT_LOW, { fL: [3, 27, 14], fR: [3, -27, 14] });
const RIGHT_UP = mirror(LEFT_UP), RIGHT_LOW = mirror(LEFT_LOW);
const STANCE = { LeftLeadUpright: LEFT_UP, LeftLeadLow: LEFT_LOW, RightLeadUpright: RIGHT_UP, RightLeadLow: RIGHT_LOW, SquareUpright: SQ_UP, SquareLow: SQ_LOW };

// one breath: the hips sink a centimetre and the chest rounds a degree, then back
const breath = p => D(p, { pel: [p.pel[0], p.pel[1], p.pel[2] - 1], spine: p.spine + 1 });
// from / to name the stance a cue starts and ends on: NEUTRAL (the game's idle, the left lead upright) or a cue stance
const cue = (id, name, keys, o = {}) => single({ id, prefix: 'N', name, solo: true, calm: false, from: 'NEUTRAL', to: 'NEUTRAL', actor: 'A', keys, ...o });
const POS = { LeftLeadUpright: 'NEUTRAL' }, posOf = k => POS[k] || `CUE_${k.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()}`;
const loop = (id, name, p, at, tags, n = 30) => cue(id, name, [[0, p, NB], [n / 2, breath(p), null, { ease: 'inout' }], [n, p, NB, { ease: 'inout' }]], { from: at, to: at, states: whole(n, ...tags) });

// ---------------------------------------------------------------- stance changes: one hop, both feet together
const mid = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const hop = (from, to) => D(from, { pel: [0, 0, (from.pel[2] + to.pel[2]) / 2 + 2], fL: [...mid(from.fL.slice(0, 2), to.fL.slice(0, 2), 0.5), 18], fR: [...mid(from.fR.slice(0, 2), to.fR.slice(0, 2), 0.5), 18] });
// the stance it leaves until the feet leave the mat, the hop, the stance it lands in
// (2026-12-04: the feet land on 10, where the new stance's state begins, and the clip ends still; landing on 12, the last
// frame, they were still coming down at 1.8 cm per frame)
const change = (id, name, from, to, a, b) => cue(id, name, [[0, from, NB], [5, hop(from, to), null, { ease: 'out' }], [10, to, null, { ease: 'in' }], [12, to, NB]], { from: posOf(a), to: posOf(b),
  states: [[0, 2, stanceTags(a)[0], {}, 'A'], [2, 10, 'Cue.Motion.Switch', {}, 'A'], [10, 12, stanceTags(b)[0], {}, 'A'], [0, 12, 'Cue.Level.Upright', {}, 'A']] });

// ---------------------------------------------------------------- hands, on the left-lead stance (the game layers them from spine_01)
// (2026-12-05, playthrough review "tie-up pose with both elbows high": the hands were 4 cm behind and 8 cm above the head bone,
// 17 cm from the shoulder, with no elbow direction; the default one (tools/dsl.mjs arms) put both elbows 27.5 cm over the
// shoulders, above the head (female 25.8), so two wrestlers standing still in range looked tied up. The hands now guard in front
// of the face and the elbows are held down in front of the chest.)
const GUARD_HIGH = D(NA, { hL: [58, 12, 120], hR: [58, -12, 120], eL: [0.2, 0.6, -1], eR: [0.2, -0.6, -1] }), GUARD_LOW = D(NA, { hL: [40, 15, 84], hR: [40, -15, 84] });
// (2026-12-04: the hand is back on 13 and the clip ends still; it came back on the last frame, 2.2 cm per frame on the
// frames before)
// (start, 2026-12-04: `via`, a place of the hand on frame 3. The straight way to the high reach takes the hand, 25 cm in
// front of the shoulder, through the line on which the arm has no elbow direction (the line of the elbow's reference,
// tools/dsl.mjs arms): the elbow flipped 60 cm in two frames, on frames 5 to 7 of the clip. With the key the hand passes
// that line 12 cm on the outside and the elbow stays down and out.)
// (way back, 2026-12-06, "hand anomalies" in the game: the way back was still the straight one and passed 1.5 cm from that line
// on frame 10. The elbow went over the top, 44.7 cm in one 60-fps frame (female 39.0); the game showed it as a 55 cm jump of
// the elbow 0.35 s after the whistle. The elbow's direction alone cannot cure it: keys sit on the 30-fps frames and the
// export samples the frames between them, where the elbow's reference turns 123 degrees (with the hand's path kept and the
// direction written on every frame, 24 cm remained on one frame). With `via` the hand now comes back through the place it
// went up through, on frame 10, with the elbow out and half down (`viaElbow`): 12.5 cm in a frame at most (female 11.6; the
// way up has 11.1). The way up, the reach, the frames of the keys 7 and 13 and the low reaches are as they were.)
const reach = (id, name, side, to, tag, via, viaElbow) => cue(id, name, [[0, NA, NB], ...(via ? [[3, D(NA, { ['h' + side]: via }), null, { ease: 'in' }]] : []),
  [7, D(NA, { ['h' + side]: to }), null, { ease: 'out' }], ...(via ? [[10, D(NA, { ['h' + side]: via, ['e' + side]: viaElbow }), null, { ease: 'in' }]] : []),
  [13, NA, null, { ease: via ? 'out' : 'inout' }], [15, NA, NB]], { states: whole(15, tag) });

// ---------------------------------------------------------------- steps in place (L_StepF/B/L/R, 25 spec frames = 50 at 60 fps)
// The first foot (the lead foot; the left in the square stance) lifts 4.4 cm and travels d, is planted and slides back;
// the other slides by -d while planted, then lifts and returns. The hips bob as in the game's clips.
const LIFT = 4.4, BOB = { 0: 0, 4: 0.7, 8: 0.4, 12: -1, 16: 0.4, 20: 0.7, 24: 0, 25: 0 };
const FIRST = { 0: [0, 0], 4: [0.37, LIFT], 8: [0.63, LIFT], 12: [1, 0], 16: [0.26, 0], 20: [0, 0], 24: [0, 0], 25: [0, 0] };
const SECOND = { 0: [0, 0], 4: [-0.37, 0], 8: [-0.63, 0], 12: [-1, 0], 16: [-0.26, LIFT], 20: [0, LIFT], 24: [0, 0], 25: [0, 0] };
const DIR = { F: [13, 0], B: [-13, 0], L: [0, 11], R: [0, -11] };
const moved = (f, t, d) => [f[0] + d[0] * t[0], f[1] + d[1] * t[0], (f[2] ?? 14) + t[1]];
function steps(p, first, dir) {
  const d = DIR[dir], second = first === 'L' ? 'R' : 'L';
  return Object.keys(BOB).map(Number).map(f => [f, D(p, { pel: [0, 0, p.pel[2] + BOB[f]], ['f' + first]: moved(p['f' + first], FIRST[f], d), ['f' + second]: moved(p['f' + second], SECOND[f], d) }),
    f === 0 || f === 25 ? NB : null]);
}
const DIRNAME = { F: 'forward', B: 'back', L: 'to the left', R: 'to the right' };

// ---------------------------------------------------------------- the cues as notify states (TODO.md 2.6, 2026-12-04)
// Named like gameplay tags, on the track Cues, for the wrestler who plays the clip (A): Cue.Stance.Lead.Left / .Right /
// Cue.Stance.Square, Cue.Level.Upright / .Low, Cue.Hands.GuardHigh / .GuardLow / .ReachLow.Left ... , Cue.Motion.Still /
// .Advance / .Retreat / .Circle.Left / .Circle.Right / .Switch. The range between the wrestlers is measured by the game.
const STANCE_TAG = { LeftLead: 'Cue.Stance.Lead.Left', RightLead: 'Cue.Stance.Lead.Right', Square: 'Cue.Stance.Square' };
const stanceTags = k => { const [, st, lv] = /^(LeftLead|RightLead|Square)(Upright|Low)$/.exec(k); return [STANCE_TAG[st], `Cue.Level.${lv}`]; };
const whole = (n, ...tags) => tags.map(t => [0, n, t, {}, 'A']);
const MOTION_TAG = { F: 'Cue.Motion.Advance', B: 'Cue.Motion.Retreat', L: 'Cue.Motion.Circle.Left', R: 'Cue.Motion.Circle.Right' };

export default [
  ...Object.entries(STANCE).map(([k, p]) => loop(`Stance${k}`, `Neutral cue: stance, ${k.replace(/([A-Z])/g, ' $1').trim().toLowerCase()} (loop)`, p, posOf(k), [...stanceTags(k), 'Cue.Motion.Still'])),
  change('SwitchLeftToRight', 'Neutral cue: switch from the left lead to the right lead (one hop)', LEFT_UP, RIGHT_UP, 'LeftLeadUpright', 'RightLeadUpright'),
  change('SwitchRightToLeft', 'Neutral cue: switch from the right lead to the left lead (one hop)', RIGHT_UP, LEFT_UP, 'RightLeadUpright', 'LeftLeadUpright'),
  change('SquareToLeft', 'Neutral cue: from square to the left lead (one hop)', SQ_UP, LEFT_UP, 'SquareUpright', 'LeftLeadUpright'),
  change('SquareToRight', 'Neutral cue: from square to the right lead (one hop)', SQ_UP, RIGHT_UP, 'SquareUpright', 'RightLeadUpright'),
  change('LeftToSquare', 'Neutral cue: from the left lead to square (one hop)', LEFT_UP, SQ_UP, 'LeftLeadUpright', 'SquareUpright'),
  change('RightToSquare', 'Neutral cue: from the right lead to square (one hop)', RIGHT_UP, SQ_UP, 'RightLeadUpright', 'SquareUpright'),
  loop('HandsGuardHigh', 'Neutral cue: hands guarding high, at the head (loop, layered from the spine)', GUARD_HIGH, 'CUE_HANDS_GUARD_HIGH', ['Cue.Hands.GuardHigh']),
  loop('HandsGuardLow', 'Neutral cue: hands guarding low, at the chest (loop, layered from the spine)', GUARD_LOW, 'CUE_HANDS_GUARD_LOW', ['Cue.Hands.GuardLow']),
  reach('HandsReachLowL', 'Neutral cue: the left hand reaches low, at chest height, and comes back', 'L', [74, 8, 104], 'Cue.Hands.ReachLow.Left'),
  reach('HandsReachLowR', 'Neutral cue: the right hand reaches low, at chest height, and comes back', 'R', [74, -8, 104], 'Cue.Hands.ReachLow.Right'),
  reach('HandsReachHighL', 'Neutral cue: the left hand reaches high, toward the head, and comes back', 'L', [68, 6, 132], 'Cue.Hands.ReachHigh.Left', [54, 25, 111], [0, 1, -0.5]),
  reach('HandsReachHighR', 'Neutral cue: the right hand reaches high, toward the head, and comes back', 'R', [68, -6, 132], 'Cue.Hands.ReachHigh.Right', [54, -25, 111], [0, -1, -0.5]),
  ...['F', 'B', 'L', 'R'].map(d => cue(`StepRightLead${d}`, `Neutral cue: a step ${DIRNAME[d]} in the right-lead stance (in place, like L_Step${d})`, steps(RIGHT_UP, 'R', d), { from: posOf('RightLeadUpright'), to: posOf('RightLeadUpright'), states: whole(25, ...stanceTags('RightLeadUpright'), MOTION_TAG[d]) })),
  // the steps in the low stances (2026-12-04): the same cycle from the low stance loops, so a low step blends from and into them
  ...[['LeftLeadLow', LEFT_LOW, 'L', 'the left-lead low'], ['RightLeadLow', RIGHT_LOW, 'R', 'the right-lead low'], ['SquareLow', SQ_LOW, 'L', 'the square low']].flatMap(([k, p, first, words]) =>
    ['F', 'B', 'L', 'R'].map(d => cue(`Step${k}${d}`, `Neutral cue: a step ${DIRNAME[d]} in ${words} stance (in place, like L_Step${d})`, steps(p, first, d), { from: posOf(k), to: posOf(k), states: whole(25, ...stanceTags(k), MOTION_TAG[d]) }))),
  ...['F', 'B', 'L', 'R'].map(d => cue(`StepSquare${d}`, `Neutral cue: a step ${DIRNAME[d]} in the square stance (in place, like L_Step${d})`, steps(SQ_UP, 'L', d), { from: posOf('SquareUpright'), to: posOf('SquareUpright'), states: whole(25, ...stanceTags('SquareUpright'), MOTION_TAG[d]) })),
];
