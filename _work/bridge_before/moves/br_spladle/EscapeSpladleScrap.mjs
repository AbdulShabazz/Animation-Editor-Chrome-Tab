// Scramble out of the spladle (right), the same setup as EscapeSpladle: A posts the hands by the head, pulls both knees
// to the chest and the hips come up over the shoulders while B is dragged after the knee.
// Scrap success: the knee and the lace come free and A rolls right through over the shoulder onto his knees; B, who has
// lost the leg, turns to his stomach and swings the hips round to come up on his base, his back to A, and A covers him
// from the left side. The pair ends turned half round (TOP_TURNED: B on hands and knees where A landed, facing -x, A
// riding on B's left side); the game turns the pair 180 degrees there (TurnPair180) and goes on from TOP.
// Scrap fail: A rolls over straight onto the hands and feet to stand up; B comes up on his knees, dives on the hips from
// the left side and drives him back down to the base (TOP, A underneath).
import { move, O, rot180 } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { W, plant, A0 as BASE_A, B0 as RIDE_B } from '../br_peterson/poses.mjs';
import Base, { A5, A5m, A5b, B5 } from './EscapeSpladle.mjs';
import { SPLADLE_HELD } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [, HB] = SPLADLE_HELD;
const B0 = plant(HB);
// TOP turned half round: A rides on B's left side, both facing -x; B on hands and knees at (-22, 0)
const TT_A = plant(rot180(OA)), TT_B = plant(rot180(OB));

// ---------------------------------------------------------------- scrap success: A rolls through, B turns his back, A covers
// A rolls right through over the shoulder and lands on his knees further on, the chest up
const S5 = W(A5, { at: [-20, 4, 70] });
const S5m = W(A5m, { at: [-14, 4, 76] });
const S6 = W(A5b, { at: [2, 2, 62], pitch: 112, spine: 10, head: -26 });
export const S7 = W(TT_A, { at: [8, 0, 44], yaw: 180, pitch: 70, spine: 16, head: -30, whL: [-24, -20, 9], whR: [-24, 24, 9],
  legL: [[2, -16, 6], [34, -18, 12]], fpL: -75, legR: [[2, 16, 6], [34, 18, 12]], fpR: -75 });
// A steps the left foot up beside B's hips and swings the right knee behind them, the hands on the near arm and the waist,
// as B comes up under him
export const S8 = W(TT_A, { at: [6, -18, 54], yaw: 168, pitch: 64, head: -36, hL: O('upperarm_l', [-4, -2, -12], { name: 'Left hand on the near arm' }),
  hR: O('spine_01', [-8, 12, -7], { name: 'Right arm around the waist' }) });
// B lets the leg go and turns to his stomach where he lies, then pivots round his head on the hands: the hips swing
// round through his right side and he comes up on the hands and knees facing away from A
export const T5 = W(B0, { at: [-108, 16, 18], yaw: 300, pitch: 86, twist: 0, roll: 0, spine: -2, head: -22, hyaw: 0, whL: [-56, -35, 9], weL: [0.3, 0.8, 0.5], whR: [-90, -55, 9], weR: [0.3, -0.8, 0.5],
  legL: [[-120, 40, 14], [-136, 70, 14]], fpL: -75, legR: [[-132, 32, 14], [-152, 62, 14]], fpR: -75 });
export const T5m = W(TT_B, { at: [-88, 22, 34], yaw: 276, pitch: 86, spine: 0, head: -24, whL: [-62, -38, 8], whR: [-96, -40, 8],
  legL: [[-83, 57, 14], [-84, 88, 16]], fpL: -75, legR: [[-101, 55, 14], [-102, 86, 16]], fpR: -75 });
export const T6 = W(TT_B, { at: [-65, 22, 46], yaw: 250, pitch: 84, spine: 0, head: -26, whL: [-68, -36, 8], whR: [-100, -24, 8],
  legL: [[-56, 19, 10], [-44, 52, 13]], fpL: -75, legR: [[-74, 25, 10], [-62, 58, 13]], fpR: -75 });
export const T7 = W(TT_B, { at: [-30, 8, 46], yaw: 196, pitch: 84, head: -28 });

// ---------------------------------------------------------------- scrap fail: A comes up to stand, B dives on the hips
// A rolls straight over onto his feet: up on the hands and feet, the hips high
export const FA = W(A5b, { at: [-14, 3, 64], pitch: 128, spine: 12, head: -20, legL: [[-6, -16, 36], [8, -16, 22]], legR: [[-6, 16, 36], [8, 16, 22]] });
export const F7 = W(BASE_A, { at: [-12, 2, 66], pitch: 112, spine: 14, head: -20, whL: [-60, -22, 9], whR: [-60, 24, 9],
  wfL: [8, -16, 14], fpL: 0, wfR: [8, 16, 14], fpR: 0 });
export const F8 = W(BASE_A, { at: [-16, 2, 54], pitch: 98, spine: 8, head: -22, whL: [-70, -22, 9], whR: [-70, 24, 9] });
// B comes up on his knees at A's left shoulder and dives on the hips: the chest on A's lower back, the arm round the waist
const WAIST = O('spine_01', [-8, 12, -6], { name: 'Right arm around the waist' }), NEAR_ARM = O('upperarm_l', [-2, -4, -10], { name: 'Left hand on the near arm' });
export const G6 = W(RIDE_B, { at: [-74, -50, 52], yaw: 45, pitch: 54, spine: 16, head: -24, hL: O('upperarm_l', [6, -4, 12], { name: 'Left hand on the near shoulder' }),
  hR: O('spine_02', [4, -2, 14], { name: 'Right hand on the back' }),
  legL: [[-72, -34, 6], [-96, -58, 12]], fpL: -75, legR: [[-60, -46, 6], [-84, -70, 12]], fpR: -75 });
// the dive: B's chest against A's left hip, the right arm under the belly, the left hand on the near arm
export const G7 = W(RIDE_B, { at: [-8, -62, 48], yaw: 95, pitch: 36, spine: 14, head: -20, hL: NEAR_ARM, hR: O('pelvis', [2, -12, 6], { name: 'Right hand on the near hip' }),
  legL: [[-22, -56, 6], [-14, -90, 12]], fpL: -75, legR: [[0, -50, 6], [10, -84, 12]], fpR: -75 });
export const G8 = W(RIDE_B, { at: [2, -24, 54], yaw: 160, pitch: 62, head: -36, hL: NEAR_ARM, hR: WAIST });

export default liftToes(move({
  id: 'EscapeSpladleScrap', name: 'Escape spladle, scramble', side: 'R', from: 'SPLADLE (A held)', to: 'TOP_TURNED', failTo: 'TOP (A bottom)', actor: 'A',
  // A held on his back at the start (the spladle's ladder): criteria and shoulders down measured on the export
  count: { bottom: 'A', down: 'auto', criteria: 'auto' },
  // A's left foot planted beside B's hips from the step into the ride (the export pins it; the curve would drift 5 cm)
  footLock: { S: [['A', 'foot_l', 41, 60]] },
  setup: Base.setup,
  success: [
    [24, null, T5, { ease: 'out' }],
    [25, S5, null],
    [27, S5m, null],
    [28, null, T5m],
    [29, S6, null],
    [32, S7, T6],
    [40, S8, null],
    [42, null, T7],
    // A settles on top, B on the base, both facing -x
    [52, TT_A, TT_B, { ease: 'inout' }],
    [66, TT_A, TT_B, { ease: 'inout', reseat: true }],
  ],
  defense: [
    [24, null, B5, { ease: 'out' }],
    [25, A5, null],
    [27, A5m, null],
    [30, FA, null],
    [31, null, G6],
    // A comes straight up onto the hands and feet; B dives on the hips and drives him back down
    [34, F7, null, { ease: 'out' }],
    [39, null, G7, { ease: 'in' }],
    [45, F8, null, { ease: 'in' }],
    [47, null, G8],
    [54, BASE_A, RIDE_B, { ease: 'inout' }],
    [66, BASE_A, RIDE_B, { ease: 'inout', reseat: true }],
  ],
  marks: {
    success: [[25, 'Break'], [32, 'Mat'], [52, 'Control']],
    defense: [[25, 'Break'], [34, 'Stand'], [45, 'Control']],
  },
}), { keep: [Base] });
