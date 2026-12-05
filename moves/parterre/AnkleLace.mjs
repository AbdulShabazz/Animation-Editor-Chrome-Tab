// Ankle lace (right): from the lace hold A cinches the crossed ankles to the chest (the knees stay planted), steps the
// hips out and drops the right shoulder to the mat. Follow-through: A rolls across the shoulders with the ankles hugged
// tight, B is turned over by the legs, back through the mat, and both roll on into the lace hold. Defense: B scissors
// the legs apart, turns the hips back down and gets to the knees; A has to come up the body and cover in the top position.
// Calmed 2026-12-03 (no knee shuffle in the cinch, no push-up of B in the setup; A comes back onto the knees with the
// hips no higher than in the hold (they rose 9 cm above it and dropped again: a bounce) and B rolls flat into the hold in
// one motion; one settle of B onto the knees in the defense, his feet planted once; see CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { LACE_A, LACE_B, LACE_L, LACE_R, place, rollDir } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

// B's ankles through the turn: the middle point M of the two crossed ankles and the turn of the lace about the long axis.
// The left ankle starts on top and to the right of the right ankle; a turn to the right carries the top toward -y.
const feet = (M, deg) => {
  const d = rollDir([1, -4.5, 2.5], deg);
  return { fL: [M[0] - 50 + d[0], M[1] + d[1], M[2] + d[2]], fR: [M[0] - 50 - d[0], M[1] - d[1], M[2] - d[2]] };
};
const bellyKnees = deg => ({ kL: rollDir([0, 1, -0.6], deg), kR: rollDir([0, -1, -0.6], deg) });
// B: base stays under the hips; `deg` is the turn of the hips, the feet are turned by the lace (A is ahead of the hips)
const B = (deg, lace, M, o) => D(LACE_B, { twist: deg, ...feet([M[0], M[1] - (o.base ? o.base[1] : 0), M[2]], lace), ...bellyKnees(deg), ...o });
// A: the neck rides 20 cm from the ankles, on the side his chest faces (dz lifts him off a shoulder); the elbows turn with the body
const A = (deg, M, { dz = 0, ...o } = {}) => place({ yaw: 0, pitch: 86, twist: deg, spine: 22, head: -20, hL: LACE_L, hR: LACE_R,
  eL: rollDir([0, 0.6, -1], deg), eR: rollDir([0, -0.6, -1], deg), fpL: -60, fpR: -60, ...o },
  [M[0] + 21, M[1] + rollDir([0, 0, 20], deg)[1], M[2] + rollDir([0, 0, 20], deg)[2] + dz]);

// ---- setup
const M0 = [-17, 0.5, 15.5];
// A cinches: ankles pulled in and up to the chest, hips already drifting to the right
// (the knees stay where LACE_A has them)
const A_CINCH = A(8, [-18, 0, 20], { pitch: 76, spine: 20, head: -30, fLW: [-72, 34, 12], fRW: [-72, -34, 12], kLW: [1, 1, -0.8], kRW: [0.8, -1, -0.8], fpL: -70, fpR: -70 });
// boundary: A's right shoulder is going to the mat, hips stepped out to the right; B's hips are starting to turn, left hand posted
const MS = [-18, -1, 22];
const A_DROP = A(42, MS, { pitch: 84, spine: 20, head: -24, hyaw: -10, fRP: [-58, -18, 12], kRW: [0.4, 0.4, -0.7], fpR: -50, fyRW: 30, fLP: [-30, 30, 14], kLW: [0.6, 0.6, 0.6], fpL: -10, fyLW: 40 });
const B_TWIST = B(16, 40, MS, { base: [50, -1], pel: [0, 0, 18], spine: -24, stw: -14, head: -22, hyaw: 30, hL: [40, 40, 8], eL: [-0.4, 0.8, 0.5], hR: [50, -22, 8] });

// ---- follow-through
// A on the right side, B's hips on the right side, chest still fighting to stay down
const M1 = [-18, -3, 24];
const A_SIDE = A(95, M1, { dz: 5, head: -16, fRP: [-62, -4, 12], kRW: [0.3, 0.8, -0.3], fyRW: 80, fpR: -40, fLP: [-56, 14, 16], kLW: [0.3, 0.8, 0.5], fyLW: 100, fpL: -30 });
const B_SIDE = B(64, 95, M1, { base: [50, -3], pel: [0, 0, 21], pitch: 86, spine: -14, stw: -28, head: -14, hyaw: 20,
  hL: [44, 34, 14], eL: [-0.5, 0.6, 0.6], hR: [70, -16, 8], eR: [-0.3, -1, 0.1], fpL: -30, fpR: -30, fyL: 90, fyR: 90 });
// A on the back with the ankles on the chest; B is on the back, legs lifted: exposure (A a centimetre lower, clear of the feet)
const M2 = [-18, -4, 42];
const A_BACK = A(182, M2, { dz: -1, pitch: 88, spine: 12, head: -34, hyaw: 0, fLP: [-42, -26, 14], fRP: [-44, 26, 14], fpL: 0, fpR: 0, fyLW: 180, fyRW: 180, kLW: [-0.3, -0.3, 1], kRW: [-0.3, 0.3, 1] });
const B_BACK = B(168, 182, M2, { base: [50, -5], pel: [0, 0, 16], pitch: 89, spine: 2, stw: -8, head: 10, hyaw: 20,
  hL: [46, -42, 22], eL: [-0.3, -0.8, 0.5], hR: [40, 40, 20], eR: [-0.3, 0.8, 0.5], fpL: -30, fpR: -30, fyL: 180, fyR: 180 });
// A through to the left side; B's hips whipped over onto the left side, shoulders coming round to the belly
const M3 = [-18, -3, 23];
const A_LEFT = A(270, M3, { dz: 5, head: -16, fLP: [-70, 6, 12], kLW: [0.5, 0.5, -0.5], fyLW: -80, fpL: -40, fRP: [-56, -14, 16], kRW: [0.3, -0.8, 0.5], fyRW: -100, fpR: -30 });
// A comes back onto the knees over the calves, the hips no higher than in the hold (pitch and spine of LACE_A)
const M4 = [-17, -1, 18];
const A_OVER = A(338, M4, { pitch: 74, spine: 18, head: -26, fLP: [-34, 28, 12], kLW: [1, 0.6, -0.6], fpL: -60, fRP: [-30, -30, 14], kRW: [0.8, -0.8, 0.2], fpR: -40 });
const B_LEFT = B(258, 270, M3, { base: [50, -3], pel: [0, 0, 24], pitch: 86, spine: -6, stw: 14, head: -10, hyaw: -20,
  hL: [54, -22, 8], eL: [-0.6, 0.3, 0.5], hR: [50, -36, 18], eR: [-0.5, 0.3, 0.8], fpL: -30, fpR: -30, fyL: -90, fyR: -90 });

// ---- defense
// B rips the legs apart (left leg kicked out, right knee driven under him to its place on the knees) and turns the hips back down
const B_SCISSOR = D(B_TWIST, { base: [48, 0], pel: [0, 0, 20], twist: -6, pitch: 80, spine: -20, stw: 0, head: -26, hyaw: 0,
  hL: [46, 26, 8], hR: [48, -24, 8], fL: [-66, 28, 12], fR: [-62, -16, 12], fpL: -75, fpR: -75, fyL: 10, fyR: -30, kL: [0.2, 1, -0.4], kR: [0.3, -1, -0.3] });
// B on the knees, hips back over the heels
// (the feet already where OB has them, so that they stay planted while he sits back)
const B_KNEES = D(OB, { base: [32, 0], pel: [0, 0, 44], pitch: 78, spine: 4, head: -28, hL: [60, 22, 8], hR: [58, -22, 8], fL: [-46, 16, 11], fR: [-46, -16, 11] });
// A is left with one ankle, lets it go and comes up the body to the hips
const A_LOST = place({ yaw: 4, pitch: 80, twist: 14, spine: 20, head: -30, hL: O('foot_l', [2, -4, 4], { name: 'Left hand still on one ankle' }), hRW: [-4, -22, 16], eL: [0, 0.6, -1], eR: [0.2, -0.8, -0.6],
  fLP: [-28, 32, 12], kLW: [1, 0.8, -0.8], fRP: [-48, -24, 12], kRW: [0.6, -0.3, -0.8], fpL: -70, fpR: -70 }, [2, 2, 36]);
const A_CHASE = place({ yaw: 6, pitch: 66, spine: 20, head: -30, hL: O('thigh_l', [0, 9, 2], { name: 'Left hand on the hip' }), hR: O('thigh_r', [0, -9, 2], { name: 'Right hand on the hip' }),
  fLP: [-6, 30, 14], kLW: [1, 0.4, 0.2], fpL: 0, fyLW: 20, fRP: [-38, -14, 12], kRW: [1, -0.1, -0.8], fpR: -70 }, [28, 10, 62]);
const A_COVER = D(OA, { base: [-12, 18], yaw: -10, pel: [0, 0, 52], pitch: 60, fL: [2, 30, 14], fR: [-38, -4, 11] });

export default liftToes(move({
  id: 'AnkleLace', name: 'Ankle lace', side: 'R', from: 'LACE', to: 'LACE', failTo: 'TOP', actor: 'A',
  share: { frame: 13, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, LACE_A, LACE_B],
    [5, A_CINCH, null, { ease: 'out' }],
    [12, A_DROP, B_TWIST, { easeA: 'in' }],
  ],
  success: [
    [16, A_SIDE, null, { ease: 'out' }],
    [17, null, B_SIDE],
    [21, A_BACK, null],
    [22, null, B_BACK],
    [27, A_LEFT, null],
    [28, null, B_LEFT],
    [33, A_OVER, null],
    // A settles into the hold and B rolls flat into it in one motion
    [41, LACE_A, LACE_B, { ease: 'out' }],
  ],
  defense: [
    [15, null, B_SCISSOR, { ease: 'out' }],
    [17, A_LOST, null, { ease: 'out' }],
    [22, null, B_KNEES],
    [24, A_CHASE, null],
    // A covers; B settles on the knees and holds
    [30, A_COVER, OB],
    [36, OA, OB, { ease: 'out', reseat: true }],
  ],
  marks: { setup: [[5, 'Ankles cinched']], success: [[16, 'Shoulder down'], [22, 'Exposure']], defense: [[15, 'Scissor'], [22, 'Knees']] },
}));
