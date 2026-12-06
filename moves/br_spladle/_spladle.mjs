// Key lists of the spladle's near-fall ladder (files that start with "_" are not specs). The rungs have the lengths,
// windows, counts and settles of the Peterson and the arm-bar ladders (moves/br_holdfall2/, moves/br_holdfall3/): rung 2
// is 2.5 s with both windows open to the settle at 2.0 s, rungs 3 and 4 are 1.0 s with the windows open to 0.5 s, and the
// fall puts both shoulders down on 'Fall' (0.5 s) and holds them for the second of the count to 'Whistle' (1.5 s).
//
// The hold (SPLADLE, moves/cradles/poses.mjs): B on the upper back with the head toward -x and the hips up against A's
// belly, the far (left) knee pulled up toward his left shoulder in A's arms (the right arm under the thigh, the left arm
// over the knee), the near (right) leg laced by A's left leg and stretched along the mat; A on his right side, curled round
// B's hips, the chest half turned to the mat. A's hands are grips on B's thigh and knee, so they go where the leg goes;
// A's feet and knees are held where the hold has them (W() keeps them in pair space), so A takes no step in a rung.
//
// One effort of B per rung (none is a feint or a second try; each is ridden out and he is flat again for the settle):
//   rung 2  he curls up toward the held leg and drives it straight to tear the knee out of A's arms, bridging on the
//           shoulders; A rides it, pulls the knee back toward the shoulder and sinks the hips in
//   rung 3  he turns toward the laced leg and kicks it straight to free it, and bridges off its heel, short; A's left leg
//           goes with it, he rides the bridge and re-tightens the lace, pulling it back (the bridge: Mr Shabazz, 2026-12-05,
//           "Give them a short bridge, so that the bottom wrestler can escape or the top wrestler can continue with, once
//           the position is established")
//   rung 4  tiring, he reaches up and pulls at A's right wrist under the thigh and bridges once more; A squeezes the knee
//           to the shoulder and the arch gives out
//   fall    a last bridge into the turn, which collapses under A's weight; the count; A lets go of the leg, unlaces and
//           kneels up beyond B's hips; B's legs come down and he lies flat, spent (SPLADLE_FALL_END)
// B's beats are kept from the thinning of the spec builder (calm.keep, returned as `keep`): they are the effort.
// In the bridges B's chin is tucked (head 30; it was 16, which put the back of the head 3 to 3.5 cm into the mat on the
// male rig: L10, 2026-12-04). The first and last keys are the hold, so the seams are unchanged.
// In every key B stays inside the near-fall criteria: both shoulders within 25 cm of the mat, or the lower one on the mat
// with the line of the shoulders at 45 degrees or less. At the start of every clip he curls up or turns, so that a shoulder
// leaves the mat within 0.1 s, and he stays off the mat until the settle, so the flat time across the seams of the rungs stays near 0.6 s.
import { D, O, W, G } from '../br_peterson/poses.mjs';
import { SPLADLE_HOLD, SPLADLE_HOLD_A as HA, SPLADLE_HOLD_B as HB } from './poses.mjs';

/** A from the hold: `o` overrides (pair-space `at`, spine, head ...); feet, knees and the grips on the leg stay. */
const A = (o = {}) => W(HA, o);
/** B from the hold: the left leg (in A's arms) and the laced right leg stay where the hold has them unless given. */
const B = (o = {}) => W(HB, o);
// B's far (left) leg: the hold's, torn out straight, pulled back toward the shoulder (pair-space knee and ankle)
const L_HOLD = [[68, 35, 59], [96, 45, 81]], L_OUT = [[76, 38, 57], [110, 48, 75]], L_IN = [[66, 34, 59], [92, 44, 80]];
// B's laced (right) leg: the hold's and kicked straight; A's left leg over it, with it
const R_HOLD = [[110, -36, 24], [134, -57, 12]], R_KICK = [[114, -40, 20], [145, -60, 13]];
// the laced leg under a bridge: the hips rise away from the planted foot, so it draws in 2 cm (less than a step)
const R_BRIDGE = [[109, -36, 26], [132, -56, 13]];
const AL_HOLD = [[96, -61, 39], [122, -46, 18]], AL_KICK = [[101, -64, 35], [131, -50, 17]];
// B's hands on the mat as the hold has them; the right hand pushes off the mat for the bridges
const HL_MAT = [40, 46, 9], HR_MAT = [36, -46, 9], HR_POST = [40, -40, 9];
// (the grip closes on arrival, blendIn 1: the hand comes up on its keys, see rung4)
const PULL = O('hand_r', [-2, 2, 3], { name: 'Left hand pulls at the wrist under the thigh', blendIn: 1 });
const HL_REACH = [54, 39, 23];                                  // the left hand two fifths of the way up from the mat to A's wrist

/** Rung 2 (2.5 s): the turn toward the held leg, the leg driven straight, the bridge; A pulls it back. */
export function rung2() {
  return {
    keys: [
      [0, ...SPLADLE_HOLD],
      // B curls up and turns toward the held leg at once (a shoulder comes off the mat); A tightens round the knee
      [3, null, B({ twist: 10, spine: 12, head: 4, hyaw: 8 }), { ease: 'out' }],
      [4, A({ at: [114, -19, 24], spine: 25, head: -16 }), null, { ease: 'out' }],
      // he drives the knee straight out of A's arms, posting the right hand; A is pulled with it
      [10, null, B({ twist: 10, spine: 14, head: 0, hyaw: 10, legL: L_OUT, whR: HR_POST })],
      [13, A({ at: [116, -18, 25], spine: 20, head: -10, hyaw: 14 }), null],
      // the bridge on the shoulders, still turned, to tear the knee free
      [18, null, B({ at: [80, 0, 38], pitch: 244, twist: 13, spine: -6, head: 30, hyaw: 10, legL: L_OUT, legR: R_BRIDGE, whR: HR_POST }), { ease: 'out' }],
      [20, A({ at: [117, -18, 27], spine: 19, head: -8, hyaw: 14 }), null],
      // A pulls the knee back toward the shoulder and sinks the hips in under B's; the bridge comes down
      [27, A({ at: [113, -19, 24], spine: 27, head: -16, hyaw: 8 }), null, { ease: 'in' }],
      [29, null, B({ at: [80, 0, 34], pitch: 247, twist: 10, spine: 12, head: 4, hyaw: 8, legL: L_IN, whR: HR_POST }), { ease: 'in' }],
      // B curls up toward the leg once more; A stays heavy on it
      [38, null, B({ at: [80, 0, 33], pitch: 247, twist: 10, spine: 14, head: 2, hyaw: 10, legL: L_IN, whR: HR_POST })],
      [41, A({ at: [113, -20, 24], spine: 26, head: -14, hyaw: 6 }), null],
      [52, null, B({ twist: 10, spine: 12, head: 4, hyaw: 6, legL: L_IN, whR: HR_POST })],
      // the settle: both shoulders flat; A settles the hold, then both hold still
      [60, null, B({ at: [80, 0, 31], twist: 0, head: 14, hyaw: 2, legL: L_IN, legR: R_HOLD }), { ease: 'in' }],
      [66, A({ spine: 23 }), null, { ease: 'inout' }],
      [75, ...SPLADLE_HOLD, { ease: 'inout', reseat: true }],
    ],
    // 'Bridge' (2026-12-05: the mark is on the first 60 fps frame on which the hips are within 1 cm of the top of the arch; it was on the arch key, frame 18)
    marks: [[3, 'Turn', 'event'], [10, 'Kick', 'event'], [15, 'Bridge', 'event'], [27, 'Regrip', 'event'], [60, 'Settle', 'event']],
    keep: [3, 10, 18, 29, 38, 52, 60],
  };
}

/** Rung 3 (1.0 s): the kick of the laced leg and a short bridge off it; A's left leg goes with it and pulls it back in. */
export function rung3() {
  return {
    keys: [
      [0, ...SPLADLE_HOLD],
      // B turns toward the laced leg (the left shoulder comes up) and kicks it straight
      [3, null, B({ twist: -16, head: 10, hyaw: -8, legR: R_KICK, fpR: 10 }), { ease: 'out' }],
      [4, A({ at: [115, -21, 24], spine: 21, head: -12, legL: AL_KICK }), null, { ease: 'out' }],
      // the bridge on the shoulders off the heel of the kicked leg, still turned, the right hand pushing off the mat; A rides it
      [7, null, B({ at: [80, 0, 38], pitch: 244, twist: -14, spine: -6, head: 30, hyaw: -8, legR: R_KICK, fpR: 10, whR: HR_POST }), { ease: 'out' }],
      [8, A({ at: [117, -20, 26], spine: 20, head: -10, legL: AL_KICK }), null],
      // A re-tightens the lace: the heel pulls the leg back in and the hips sink; the arch comes down
      [10, A({ at: [114, -20, 24], spine: 24, head: -15, legL: AL_HOLD }), null, { ease: 'in' }],
      [11, null, B({ twist: -14, head: 10, hyaw: -6, legR: R_HOLD }), { ease: 'in' }],
      // the settle: flat on both shoulders, then both hold
      [15, null, B({ at: [80, 0, 31], twist: 0, head: 14, hyaw: -2 }), { ease: 'in' }],
      [21, A({ spine: 23, head: -14 }), null, { ease: 'inout' }],
      [30, ...SPLADLE_HOLD, { ease: 'out', reseat: true }],
    ],
    marks: [[3, 'Turn', 'event'], [4, 'Kick', 'event'], [7, 'Bridge', 'event'], [10, 'Regrip', 'event'], [15, 'Settle', 'event']],
    keep: [3, 7, 8, 11, 15],
  };
}

/** Rung 4 (1.0 s): the hand on A's wrist and the bridge; A squeezes the knee to the shoulder. */
export function rung4() {
  return {
    keys: [
      [0, ...SPLADLE_HOLD],
      // tiring, B curls up toward the held leg and reaches up with the left hand for A's wrist under the thigh. The hand is
      // on its way on this key and takes the wrist on the next (the starts of clips, 2026-12-04: it went the 52 cm from the
      // mat to the wrist by frame 3, 20 cm in one 60 fps frame; now 4 cm a frame, starting from rest)
      [3, null, B({ twist: 8, spine: 14, head: 0, hyaw: 6, whL: HL_REACH, eL: [0.2, 1, 0.2] })],
      [4, A({ at: [114, -19, 24], spine: 24, head: -15 }), null, { ease: 'out' }],
      // the bridge, pulling at the arm
      [7, null, B({ at: [80, 0, 38], pitch: 244, twist: 13, spine: -6, head: 30, hyaw: 6, hL: PULL, eL: [0.2, 1, 0.2], legR: R_BRIDGE, whR: HR_POST }), { ease: 'out' }],
      [8, A({ at: [116, -19, 26], spine: 21, head: -11 }), null],
      // A squeezes the knee to the shoulder; the arch gives out
      [11, A({ at: [113, -19, 24], spine: 27, head: -16 }), B({ at: [80, 0, 34], pitch: 247, twist: 8, spine: 10, head: 4, hyaw: 4, hL: PULL, eL: [0.2, 1, 0.2], legL: L_IN, whR: HR_POST }), { ease: 'in' }],
      // the settle: the hand falls back to the mat, flat on both shoulders, spent
      [15, null, B({ at: [80, 0, 31], twist: 0, head: 14, hyaw: 0, whL: HL_MAT, eL: [-0.2, 1, 0.3], legL: L_IN, legR: R_HOLD }), { ease: 'in' }],
      [21, A({ spine: 23, head: -14 }), null, { ease: 'inout' }],
      [30, ...SPLADLE_HOLD, { ease: 'out', reseat: true }],
    ],
    marks: [[3, 'Reach', 'event'], [7, 'Bridge', 'event'], [11, 'Flattened', 'event'], [15, 'Settle', 'event']],
    keep: [3, 7, 11, 15],
  };
}

// ---------------------------------------------------------------- after the fall
// SPLADLE_FALL_END: A has let go of the leg, unlaced and kneels up over his own knees beyond B's right hip, facing B's
// chest, the hands on the thighs, the toes on the mat; B lies flat on the back (head toward -x, both shoulders on the
// mat), spent: the left knee half bent with the foot on the mat, the right leg long, the arms out on the mat.
const FE_B = W(HB, { at: [74, 0, 14], pitch: 272, twist: 0, spine: 0, head: 4, hyaw: 10, whL: [44, 52, 9], weL: [-0.2, 1, 0.2], whR: [40, -52, 9], weR: [-0.2, -1, 0.2],
  legL: [[94, 30, 34], [123, 36, 15]], fpL: 0, wfyL: 10, legR: [[108, -18, 15], [140, -26, 13]], fpR: 30, wfyR: -10 });
const FE_A = G({ at: [122, -62, 46], yaw: 150, pitch: 8, spine: 14, head: -20, hyaw: 4,
  whL: [110, -64, 52], weL: [0.2, -1, -0.4], whR: [118, -48, 52], weR: [0.2, 1, -0.4],
  legL: [[106, -66, 6], [138, -84, 17]], fpL: -78, wfyL: 150, legR: [[118, -50, 6], [150, -66, 17]], fpR: -78, wfyR: 150 });
export const SPLADLE_FALL_END = [FE_A, FE_B];

/** The fall (2.6 s): the last bridge, the count, the release; A kneels up, B lies flat (SPLADLE_FALL_END). */
export function fall() {
  // B flat on both shoulders, held from 'Fall' to the release; the knee still in A's arms, the leg still laced
  const FLAT = B({ at: [79, 0, 29], pitch: 252, twist: 0, spine: 0, head: 14, hyaw: 4, legL: L_IN });
  return {
    keys: [
      [0, ...SPLADLE_HOLD],
      // B turns in toward the held leg at once and posts the right hand; A sinks the weight
      [2, null, B({ twist: 10, spine: 12, head: 4, hyaw: 6, whR: HR_POST }), { ease: 'out' }],
      [3, A({ at: [114, -19, 24], spine: 25, head: -16 }), null, { ease: 'out' }],
      // the last bridge; A goes up with it
      [8, null, B({ at: [80, 0, 38], pitch: 244, twist: 13, spine: -6, head: 30, hyaw: 8, legR: R_BRIDGE, whR: HR_POST }), { ease: 'out' }],
      [9, A({ at: [117, -18, 27], spine: 20, head: -9 }), null, { ease: 'out' }],
      // A drives the knee to the shoulder and sinks in, and the arch collapses: both shoulders flat on 'Fall'
      [12, A({ at: [113, -19, 24], spine: 27, head: -16 }), B({ at: [80, 0, 34], pitch: 247, twist: 10, spine: 10, head: 4, hyaw: 6, legL: L_IN, whR: HR_POST }), { ease: 'in' }],
      [15, null, FLAT, { ease: 'in' }],
      // the count: the shoulders stay flat; A looks for the referee. The call
      [45, A({ at: [113, -19, 24], spine: 26, head: -20, hyaw: 30 }), FLAT],
      // the release: A's arms come off the leg and his left leg off the lace; he turns his chest down and pulls himself
      // back over his knees, away from under B's knee
      [48, A({ at: [116, -22, 27], pitch: 72, twist: 40, spine: 22, head: -20, hyaw: 20, whL: [86, 24, 46], weL: [0.2, 1, 0.5], whR: [94, 10, 24], weR: [0, 1, -0.5], legL: [[100, -60, 40], [120, -52, 24]], legR: [[128, -56, 18], [108, -89, 17]] }), null, { ease: 'out' }],
      // A gathers the right leg under him off the mat as he comes up
      [51, G({ at: [120, -38, 34], yaw: 128, pitch: 72, twist: 34, spine: 20, head: -22, whL: [100, -24, 34], weL: [0.3, -1, -0.4], whR: [104, -8, 22], weR: [0.2, 1, -0.4],
        legL: [[110, -62, 14], [122, -52, 22]], fpL: -40, legR: [[132, -44, 30], [140, -72, 32]], fpR: -40 }), null],
      // B's left leg comes down to the mat on the left and the right leg runs out
      [53, null, W(FLAT, { at: [76, 0, 20], pitch: 262, head: 8, legL: [[90, 36, 40], [110, 40, 16]], fpL: 0, legR: [[108, -20, 17], [138, -28, 13]] })],
      // A comes up onto the knees, the hands on the thighs; B lies flat. Then both hold
      [55, G({ at: [122, -52, 49], yaw: 140, pitch: 62, twist: 24, spine: 18, head: -24, whR: [112, -24, 36], weR: [0.2, 1, -0.4], whL: [100, -46, 38], weL: [0.3, -1, -0.4],
        legL: [[114, -58, 10], [142, -78, 17]], fpL: -70, legR: [[126, -42, 10], [154, -62, 17]], fpR: -70 }), null, { ease: 'out' }],
      [60, null, FE_B, { ease: 'inout' }],
      [66, FE_A, null, { ease: 'inout' }],
      [78, ...SPLADLE_FALL_END, { ease: 'out' }],
    ],
    marks: [[2, 'Turn', 'event'], [8, 'Bridge', 'event'], [15, 'Fall', 'event'], [45, 'Whistle', 'event'], [48, 'Release', 'event']],
    keep: [2, 8, 12, 15, 53],
  };
}
