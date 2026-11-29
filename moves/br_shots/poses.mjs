// Shared helpers and grips of the br_shots family (shots from neutral, the knee snatch from the tie, the collar
// tie-up and the back-heel-trip scramble). Same conventions as tools/poses_base.mjs: pair space x forward (A's
// corner toward B's), y = A's left, z up, cm at 178 cm; right-handed (the attacked leg is B's left leg, on A's right).
// This family defines no position of its own: every clip starts and ends on one of the game's eight positions.
import { O } from '../../tools/dsl.mjs';
import { W } from '../legs/poses.mjs';

// W() writes a pose in pair space (at: [x, y, pelvis height], wfL / wfR ankles, whL / whR wrists), toW() is its inverse.
// kneeR / kneeL are the two hands locked behind B's left knee, whiz / post B's whizzer and his hand on the neck.
export { W, toW, kneeR, kneeL, whiz, post } from '../legs/poses.mjs';

// Mat marks of the feet (pair space) in NEUTRAL and in TIE.
export const AL0 = [-54, 17], AR0 = [-84, -17], BL0 = [54, -17], BR0 = [84, 17];
export const TAL = [-29, 12], TAR = [-71, -26], TBL = [29, -12], TBR = [71, 26];

// B's hands on the back of a wrestler who is under his chest.
export const backL = O('spine_03', [-2, -10, 12], { name: 'Left hand on the back' });
export const backR = O('spine_03', [-2, 8, 12], { name: 'Right hand on the back' });
// A's hands on B's hips while he climbs to the top position (the grips of CLIMB_A).
export const hipL = O('spine_01', [0, 8, 4], { name: 'Left hand on the hip' });
export const hipR = O('spine_01', [0, -8, 4], { name: 'Right hand on the hip' });

// B's lifted left leg (the knee is carried at A's chest): toes down, knee forward and up, elbow of the whizzer high.
export const lift = { fpL: -30, kL: [1, 0, 0.6], eL: [0, 1, 0.8] };

// ---------------------------------------------------------------- from the seat to the base (clips that end in TOP)
// B has been put on the seat facing A. He turns away, and the knees never leave the mat on the way:
//   turnSide  on the left hip with the back to A, head toward his own corner: the under leg long on the mat, the top leg
//             stepped over in front of him, the under arm reaching along the mat and the top hand posted;
//   turnFlat  flat on the stomach, legs nearly straight behind him, hands beside the head;
//   COVER_B   (a variant of OB) the knees drawn up wide under the hips, the hips still low: A's weight is on them.
// x, y is the place of the pelvis on the mat. A's poses for the same frames are written in the clips.
export const turnSide = (x = 44, y = 0, o = {}) => W({ at: [x, y, 24], yaw: -4, pitch: 72, twist: -78, spine: 10, head: -4,
  wfL: [x - 71, y + 2, 11], fpL: -70, kL: [0, -1, -0.25], wfR: [x - 30, y - 30, 16], fpR: -40, kR: [0.2, -1, 0.1],
  whL: [x + 74, y - 10, 9], eL: [-0.2, -0.5, 0.8], whR: [x + 38, y - 30, 20], ...o });
export const turnFlat = (x = 36, y = 0, o = {}) => W({ at: [x, y, 19], yaw: 0, pitch: 88, twist: -10, spine: 2, head: -14,
  wfL: [x - 72, y + 6, 12], fpL: -80, kL: [0.1, 1, -0.6], wfR: [x - 70, y - 22, 12], fpR: -80, kR: [0.1, -1, -0.6],
  whL: [x + 68, y + 26, 9], eL: [-0.4, 1, 0.3], whR: [x + 66, y - 26, 9], eR: [-0.4, -1, 0.3], ...o });
// The last keys of every clip that ends in TOP: B on his base with the hips low and A's weight on them
// (A's grips are those of OA, so they carry into the position).
export const COVER_A = { pel: [0, 0, 50], pitch: 66 };
export const COVER_B = { pel: [0, 0, 42], pitch: 86, kL: [0.6, 0.6, -0.6], kR: [0.6, -0.6, -0.6], hL: [56, 26, 8], hR: [58, -24, 8] };
// B bases up and pushes back into A before both settle in the position.
export const RISE_A = { pel: [-2, 0, 56], pitch: 60, head: -34 };
export const RISE_B = { pel: [-3, 0, 48], pitch: 80, head: -26 };
