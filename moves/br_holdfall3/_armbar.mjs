// Key lists of the arm-bar ladders, shared by the near arm bar (ARMBAR_NEAR) and the double arm bar (ARMBAR_DOUBLE) (files
// that start with "_" are not specs). The rungs have the lengths, windows, counts and settles of the Peterson ladder
// (moves/br_holdfall2/): rung 2 is 2.5 s with both windows open to the settle at 2.0 s, rungs 3 and 4 are 1.0 s with the
// windows open to 0.5 s, and the fall puts both shoulders down on 'Fall' (0.5 s) and holds them for the second of the
// count to 'Whistle' (1.5 s). A's body and grips follow moves/br_nearpin/NearFall2 to 4 and Pinfall (the same NEARFALL
// ride: hips sunk, chest across, up on the toes for a bridge, toes planted); B's barred arm (or arms) stays folded behind
// his back in every key until the release after the whistle (bar() in poses.mjs). In the near arm bar B's right hand is
// free and frames or pushes on A's hip; in the double arm bar B has no hand and works with the hips, the shoulders and the
// legs only.
//
// The beats of B are kept from the thinning of the spec builder (calm.keep, returned as `keep`): they are the effort.
//
// One effort of B per rung (none is a feint or a second try; each is ridden out and he is flat again for the settle):
//   rung 2  he turns in toward A and walks the heels in, bridges into him to take the weight off the trapped arm, and turns
//           in on the near shoulder, driving it up into A's chest; A rides the bridge and drives him back down
//   rung 3  he walks the heels in and bridges into A, short, and shrimps the hips away as the arch comes down, to make room
//           under the back; A rides the bridge, follows the hips and hooks the thigh deeper (the bridge: Mr Shabazz,
//           2026-12-05, "Give them a short bridge, so that the bottom wrestler can escape or the top wrestler can continue
//           with, once the position is established")
//   rung 4  tiring, he bridges over the barred shoulder, away from A, to roll toward the trapped arm; A walks the left toe out
//           against the roll and squeezes the head
//   fall    a last bridge, which collapses under A's chest; the count; A lets go and kneels up, B rolls the arm (arms) out
//           from under his back and lies flat, spent (FALL_END)
import { D, O, M, step, PA, PA_FL, PA_FR, B_HEELS, FALL_END, PRESS_A, bar, HOLDS } from './poses.mjs';

const A = (o, mat = {}) => M(PA, o, { fL: PA_FL, fR: PA_FR, ...mat });           // A with the toes planted where the hold has them
/** B from the hold: `o` overrides, the barred hand(s) carried with the back (bar), the free hand where `o` puts it. */
const bOf = (k, o = {}, slide) => {
  const h = HOLDS[k], b = D(h.hold[1], o);
  return D(b, bar(h.side, b.pel, b.twist, slide));
};
// B's free right hand (near arm bar): on A's hip, pushing or framing; resting on the mat in the settle
const HIP_PUSH = O('pelvis', [4, -12, -5], { name: 'Right hand pushing the hip' });
const HIP_FRAME = O('pelvis', [4, -12, -4], { name: 'Right hand framing on the hip' });
const freeHand = (k, v) => (HOLDS[k].free ? { hR: v } : {});

/** Rung 2 (2.5 s): the bridge to free the arm and the turn in on the near shoulder. */
export function rung2(k) {
  const fr = v => freeHand(k, v);
  const TURN = fr(HIP_PUSH);                                                  // the free hand keeps pushing A's hip through the turn in
  return {
    keys: [
      [0, ...HOLDS[k].hold],
      // B turns into A at once (a shoulder off the mat), the free hand on A's hip; A sinks the hips to meet it
      [3, null, bOf(k, { twist: 166, spine: -2, head: -2, hyaw: 6, ...fr(HIP_PUSH) }), { ease: 'out' }],
      [4, A({ pel: [3, 0, 28], pitch: 75, head: -25 }), null, { ease: 'out' }],
      // the heels walk in together under the knees
      [10, null, bOf(k, { pel: [0, 0, 18], twist: 166, spine: -8, head: -8, hyaw: 6, ...fr(HIP_PUSH), ...B_HEELS })],
      // the bridge into A, on the heels and the head, to take the weight off the trapped arm: A goes up with it on the toes
      [15, A({ pel: [-2, 0, 34], pitch: 72, head: -28 }), null, { ease: 'out' }],
      [18, null, bOf(k, { pel: [0, 0, 28], pitch: 87, twist: 160, spine: -20, head: -26, hyaw: 4, ...fr(HIP_PUSH), ...B_HEELS }, [-3, 0]), { ease: 'out' }],
      [22, null, bOf(k, { pel: [0, 0, 27], pitch: 87, twist: 156, roll: -4, spine: -18, head: -24, hyaw: 2, ...fr(HIP_PUSH), ...B_HEELS }, [-4, 0])],
      // A drives his chest across the high shoulder; the arch comes down on the arm and the heels slide back out
      [24, A({ pel: [3, 0, 32], pitch: 73, head: -25 }), null],
      [27, null, bOf(k, { pel: [0, 0, 19], twist: 164, spine: -8, head: -10, ...fr(HIP_PUSH), fL: [-40, -21, 14], fR: [-42, 22, 14] }), { ease: 'in' }],
      [29, A({ pel: [6, 0, 28], pitch: 74, head: -24 }), null],
      // B turns in toward A on the near shoulder and drives it up into A's chest (near arm bar: pushing A's hip away with
      // the free hand), the low shoulder on the mat; A is lifted with it
      [33, null, bOf(k, { pel: [0, 0, 17], pitch: 86, twist: 158, spine: 0, head: -2, hyaw: 8, ...TURN }), { ease: 'out' }],
      [34, A({ pel: [5, 0, 31], pitch: 73, head: -22 }), null],
      [38, null, bOf(k, { pel: [0, 0, 17], pitch: 86, twist: 160, spine: 2, head: -2, hyaw: 8, ...TURN })],
      // A drives him back down; B stays turned in on the hip push while A stays heavy
      [43, A({ pel: [7, 0, 27], pitch: 74, head: -26 }), null, { ease: 'in' }],
      [44, null, bOf(k, { pel: [0, 0, 17], pitch: 86, twist: 166, spine: -2, head: 0, hyaw: 6, ...fr(HIP_PUSH) }), { ease: 'in' }],
      [53, null, bOf(k, { pel: [0, 0, 17], twist: 167, spine: -4, head: 0, hyaw: 6, ...fr(HIP_PUSH) })],
      [55, A({ pel: [8, 0, 25], pitch: 74, head: -28 }), null],
      // the settle: both shoulders flat; A settles the hold, then both hold still
      [60, null, bOf(k, { pel: [0, 0, 15], twist: 178, spine: -2, head: 4, ...fr([44, 36, 18]), fL: [-43, -21, 14], fR: [-43, 22, 14] }), { ease: 'in' }],
      [66, PA, null, { ease: 'inout' }],
      [75, ...HOLDS[k].hold, { ease: 'inout' }],
    ],
    // 'Bridge' (2026-12-05: the mark is on the first 60 fps frame on which the hips are within 1 cm of the top of the arch; it was on the arch key, frame 18)
    marks: [[3, 'Turn', 'event'], [15, 'Bridge', 'event'], [33, 'Turn in', 'event'], [43, 'Flattened', 'event'], [60, 'Settle', 'event']],
    keep: [3, 10, 18, 22, 27, 33, 38, 44, 53],
  };
}

/** Rung 3 (1.0 s): a short bridge into A and the shrimp away from him; A rides it, follows the hips and hooks the thigh deeper. */
export function rung3(k) {
  const fr = v => freeHand(k, v);
  const THIGH_DEEP = O('thigh_r', [-9, -12, 8], { name: 'Right hand deep on the near thigh' });
  const FR_OUT = [0, 126, 12];                                                // A's right toe walked out wide as he follows the hips
  return {
    keys: [
      [0, ...HOLDS[k].hold],
      // B frames on A's hip and turns in
      [2, null, bOf(k, { pel: [0, -3, 18], twist: 168, spine: -4, head: -2, ...fr(HIP_FRAME) }), { ease: 'out' }],
      [3, A({ pel: [2, 0, 31], pitch: 78, head: -22 }), null],
      // the heels walk in together under the knees and the hips start up
      [5, null, bOf(k, { pel: [0, -4, 19], twist: 165, spine: -9, head: -9, ...fr(HIP_FRAME), ...B_HEELS })],
      // the bridge into A, on the heels and the head, short: A goes up with it on the toes
      [7, A({ pel: [-2, 0, 34], pitch: 72, head: -28 }), null, { ease: 'out' }],
      [8, null, bOf(k, { pel: [0, -5, 28], pitch: 87, twist: 160, spine: -20, head: -26, hyaw: 4, ...fr(HIP_FRAME), ...B_HEELS }, [-3, 0]), { ease: 'out' }],
      // the shrimp: as the arch comes down the near foot pushes and the hips slide away from A, who follows them
      [10, A({ pel: [4, -3, 31], pitch: 75, head: -24, hyaw: -6 }, { fR: step(PA_FR, FR_OUT, 6) }), null],
      [11, null, bOf(k, { pel: [0, -12, 19], twist: 158, roll: -5, spine: -8, head: -10, hyaw: 8, ...fr(HIP_FRAME), fL: [-42, -30, 14], fR: [-38, 22, 14] }), { ease: 'in' }],
      // A hooks deep on the thigh and drives the chest across: the hips come back under him
      [12, A({ pel: [7, -4, 28], pitch: 74, head: -25, hyaw: -8, hR: THIGH_DEEP }, { fR: FR_OUT }), null],
      [13, null, bOf(k, { pel: [0, -10, 17], twist: 168, roll: -2, spine: -4, head: -4, hyaw: 4, ...fr(HIP_FRAME), fL: [-42, -29, 14], fR: [-40, 22, 14] })],
      [14, A({ pel: [8, -3, 26], pitch: 74, head: -27, hR: THIGH_DEEP }, { fR: FR_OUT }), null],
      // the settle: shoulders flat, the hips pulled back under A
      [15, null, bOf(k, { pel: [0, -6, 15], twist: 178, spine: -2, head: 4, ...fr([42, 34, 16]), fL: [-43, -26, 14], fR: [-42, 22, 14] }), { ease: 'in' }],
      [18, A({ pel: [5, -1, 27], pitch: 76, head: -27, hR: THIGH_DEEP }, { fR: step(FR_OUT, PA_FR, 5) }), null],
      [24, A({ pel: [2, 0, 29], pitch: 78, spine: 11, head: -27, hR: O('thigh_r', [-12, -10, 7]) }), null],
      [30, ...HOLDS[k].hold, { ease: 'out' }],
    ],
    marks: [[2, 'Frame', 'event'], [8, 'Bridge', 'event'], [11, 'Shrimp', 'event'], [12, 'Regrip', 'event'], [15, 'Settle', 'event']],
    keep: [2, 5, 7, 8, 11, 13],
  };
}

/** Rung 4 (1.0 s): the bridge over the barred shoulder, away from A; A walks the left toe out and squeezes the head. */
export function rung4(k) {
  const fr = v => freeHand(k, v);
  const SQUEEZE = O('neck_01', [7, -9, -3], { name: 'Left arm squeezing the head' });
  const FL_OUT = [78, 124, 12];                                               // A's left toe walked out toward B's head, against the roll
  return {
    keys: [
      [0, ...HOLDS[k].hold],
      // the head drives back into the mat and the heels come in; the free hand pushes A's hip
      [2, null, bOf(k, { pel: [0, 0, 17], twist: 190, spine: -10, head: -12, hyaw: -8, ...fr(HIP_PUSH), ...B_HEELS }), { ease: 'out' }],
      [2, A({ pel: [1, 0, 31], pitch: 78, head: -25 }), null],
      // the bridge over the far (barred) shoulder; A goes up with it and walks the left toe out against the roll
      [6, A({ pel: [-1, 0, 34], pitch: 73, head: -27, hL: SQUEEZE }, { fL: step(PA_FL, FL_OUT, 6) }), null, { ease: 'out' }],
      [7, null, bOf(k, { pel: [0, 0, 27], pitch: 87, twist: 197, roll: 4, spine: -20, head: -24, hyaw: -16, ...fr(HIP_PUSH), ...B_HEELS }), { ease: 'out' }],
      [9, A({ pel: [3, 0, 32], pitch: 73, head: -28, hyaw: 8, hL: SQUEEZE }, { fL: FL_OUT }), null],
      // A's weight goes across and the arch gives out
      [11, null, bOf(k, { pel: [0, 0, 20], pitch: 87, twist: 193, spine: -10, head: -12, hyaw: -10, ...fr(HIP_PUSH), ...B_HEELS }), { ease: 'in' }],
      [13, A({ pel: [7, 0, 28], pitch: 74, head: -28, hL: SQUEEZE }, { fL: FL_OUT }), null],
      // the settle: flat on both shoulders, spent
      [15, null, bOf(k, { pel: [0, 0, 14], twist: 182, spine: -1, head: 6, hyaw: -6, ...fr([48, 36, 24]), fL: [-42, -21, 14], fR: [-43, 22, 14] }), { ease: 'in' }],
      [18, A({ pel: [6, 0, 27], pitch: 75, head: -27, hL: SQUEEZE }, { fL: FL_OUT }), null],
      [23, A({ pel: [3, 0, 29], pitch: 78, spine: 12, head: -27, hL: O('neck_01', [6, -8, -1]) }, { fL: step(FL_OUT, PA_FL, 5) }), null],
      [30, ...HOLDS[k].hold, { ease: 'out' }],
    ],
    marks: [[2, 'Heels', 'event'], [7, 'Bridge', 'event'], [11, 'Flattened', 'event'], [15, 'Settle', 'event']],
    keep: [2, 7, 11],
  };
}

/** The fall (2.6 s): the last bridge, the count, the release; B rolls the barred arm (arms) out and lies flat (FALL_END). */
export function fall(k) {
  const [FE_A, FE_B] = FALL_END;
  // the free hand pushes A's hip with the elbow out to the side as it lies at the end, so that the hand drops to the mat
  // on 'Fall' without the elbow swinging under it
  const fr = v => (HOLDS[k].free ? (v === HIP_PUSH ? { hR: v, eR: FE_B.eR } : { hR: v }) : {});
  const TOES = { fL: PA_FL, fR: PA_FR };
  // B flat on both shoulders, held from 'Fall' to the release; the free hand has let A's hip go and lies on the mat
  const FLAT = bOf(k, { pel: [0, 0, 13], twist: 180, spine: 0, head: 4, hyaw: 4, ...fr(FE_B.hR), ...(HOLDS[k].free ? { eR: FE_B.eR } : {}), fL: [-41, -21, 14], fR: [-42, 22, 14] });
  // after the release: the barred arm (arms) slides out from under the back along the mat
  const OUT = HOLDS[k].free
    ? { hL: [28, -34, 8], eL: [-0.3, -1, -0.2] }
    : { hL: [28, -34, 8], eL: [-0.3, -1, -0.2], hR: [26, 32, 8], eR: [-0.3, 1, -0.2] };
  return {
    keys: [
      [0, ...HOLDS[k].hold],
      // B turns into A at once, the free hand on A's hip, and walks the heels in; A sinks the weight
      [2, null, bOf(k, { twist: 170, head: 2, hyaw: 4, ...fr(HIP_PUSH), fL: [-39, -21, 20] }), { ease: 'out' }],
      [3, A({ pel: [4, 0, 27], pitch: 76, head: -26 }), null, { ease: 'out' }],
      [5, null, bOf(k, { pel: [0, 0, 17], twist: 170, spine: -4, head: 4, ...fr(HIP_PUSH), ...B_HEELS })],
      // the last bridge; A goes up with it on the toes
      [8, null, bOf(k, { pel: [0, 0, 27], pitch: 87, twist: 168, spine: -20, head: -26, hyaw: 2, ...fr(HIP_PUSH), ...B_HEELS }, [-3, 0]), { ease: 'out' }],
      [9, A({ pel: [-2, 0, 36], pitch: 72, head: -28 }), null, { ease: 'out' }],
      // A drives across the high shoulder and the arch collapses: both shoulders flat on 'Fall'
      [12, A({ pel: [6, 0, 30], pitch: 74, head: -24 }), bOf(k, { pel: [0, 0, 20], pitch: 87, twist: 164, spine: -12, head: -14, ...fr(HIP_PUSH), fL: [-38, -22, 14], fR: [-40, 22, 14] }), { ease: 'in' }],
      [15, PRESS_A, FLAT, { ease: 'in', easeB: [0.9, 0, 1, 1] }],
      // the count: the shoulders stay flat under A's weight; A looks for the referee. The call
      [45, M(PRESS_A, { pel: [7, 0, 25], pitch: 73, head: -38 }, TOES), FLAT],
      // the release: A's arm comes out round the crown of the head, both hands go to the mat and the chest lifts; B rolls
      // the barred arm out from under his back
      [48, M(PRESS_A, { pel: [6, 0, 27], pitch: 72, head: -34 }, { ...TOES, hL: [79, 2, 10], hR: [0, 22, 14] }), null],
      [51, M(PA, { pel: [4, 0, 30], pitch: 70, head: -32 }, { ...TOES, hL: [66, 30, 8], hR: [4, 34, 8] }), null],
      [52, null, D(FLAT, { head: 6, ...OUT })],
      // A kneels up at B's side; B's legs run out. Then both hold
      [56, M(PA, { base: [36, 70], pel: [0, 0, 39], pitch: 50, spine: 14, head: -30, hL: [32, 18, 36], hR: [30, -18, 32] }, TOES), null],
      [60, null, FE_B, { ease: 'inout' }],
      [66, FE_A, null, { ease: 'inout' }],
      [78, FE_A, FE_B, { ease: 'out' }],
    ],
    marks: [[2, 'Turn', 'event'], [8, 'Bridge', 'event'], [15, 'Fall', 'event'], [45, 'Whistle', 'event'], [48, 'Release', 'event']],
    keep: [2, 5, 8, 12, 52],
  };
}
