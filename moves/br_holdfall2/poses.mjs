// Shared poses, positions and helpers of the near-fall ladders of the Peterson hold and the hip over hold (br_holdfall2).
//
// Both holds are those of moves/br_peterson/poses.mjs, with A, the wrestler who rolled or threw the opponent and now
// scores the near fall, holding, and B on the back (the library convention: A performs the named technique, and in the
// rungs A is the wrestler who scores, as in moves/br_nearpin/NearFall2.mjs). Written right-handed; the left clips are
// their mirror images.
//
// PETERSON_HOLD: B on the back with the head toward +y, the right wrist trapped at A's waist by A's right hand and the
// left thigh lifted by A's left arm; A sits at B's right shoulder (-x) and lies back across his chest, facing -x.
// In this hold B's upper back is rounded by the lifted leg: his shoulder joints are 21.2 cm above the mat (male and
// female), 5.3 cm higher than in NEARFALL (15.9). The rungs flatten him to 18 cm or less in the settle and the hold
// folds him back at the end.
// HIPOVER_HOLD: B on the back with the head toward +x, A chest down across him from B's right side (+y) with the
// whizzer over B's right arm, the right hand blocking the far hip and the legs sprawled; B's shoulders at 15.9 cm.
import { D, O } from '../../tools/dsl.mjs';
import { W, G, onAt, bodyPt, thighPt, joints, toBody, toWorld, PETERSON_HOLD, HIPOVER_HOLD, PH_A, PH_B, HH_A, HH_B, TRAP, HOOK, WHIZ } from '../br_peterson/poses.mjs';
export { D, O, W, G, onAt, bodyPt, thighPt, joints, toBody, toWorld, PETERSON_HOLD, HIPOVER_HOLD, PH_A, PH_B, HH_A, HH_B, TRAP, HOOK, WHIZ };

// ---------------------------------------------------------------- the holds as the entries leave them
// The Peterson roll (Peterson.mjs, success) and the hip over (HipOver.mjs, success) end on their hold, but grips that
// started earlier in those clips are carried with the opponent's bone, so on the last frame three hands are not where
// the hold's own grips put them: A's right hand on the wrist 5.6 cm away, B's left hand 0.8 cm (Peterson); B's left
// hand on A's head 0.8 cm (hip over). The first rung starts on these hands and ends on the hold.
const PE_TRAP = O('hand_r', [1.6, -1.2, -2.2], { name: 'Right hand traps the wrist at the waist' });
const PE_PUSH = O('upperarm_l', [3.6, 6.3, -7.5], { name: 'Left hand pushing the shoulder' });
const HE_HEAD = O('head', [0.15, -7.95, -0.8], { name: 'Left hand pushing the head' });
// The offsets are those of the male rig; the female rig carries B's left hand 0.3 cm elsewhere. The elbows keep the
// swivel that the roll's last key gives them (27.4 and 92.0 degrees; the female rig 27.4 and 91.1).
/** PETERSON_HOLD on the last frame of the Peterson roll. */
export const PETERSON_ENTRY = [D(PH_A, { hR: PE_TRAP, eR: 27.4 }), D(PH_B, { hL: PE_PUSH, eL: 91.96 })];
/** HIPOVER_HOLD on the last frame of the hip over. */
export const HIPOVER_ENTRY = [HH_A, D(HH_B, { hL: HE_HEAD })];

// ---------------------------------------------------------------- after the fall
// PETERSON_FALL_END: A has let go of the wrist and the thigh and sits up at B's right shoulder, the hands on his knees,
// the feet where they were in the hold; B lies flat on the back, spent: the left leg dropped with the knee half bent, the
// right foot slid out, the left arm out on the mat and the right arm fallen beside A.
const PFE_A = W(PH_A, { at: [-46, 33, 20], pitch: 6, twist: 8, spine: 24, head: -14, hyaw: 18, whL: [-63, 15, 49], weL: [-0.2, 0.6, -0.4], whR: [-69, 47, 51], weR: [-0.2, -0.6, -0.4] });
const PFE_B = W(PH_B, { at: [-2, -15, 14], twist: 180, spine: -3, head: 4, hyaw: 24, whL: [56, 38, 9], weL: [0.3, -1, 0.15], whR: [-32, 68, 9], weR: [-0.6, 0.2, 0.3],
  legL: [[16, -36, 38], [18, -62, 14]], fpL: 0, wfyL: -90, wfR: [-17, -68, 14] });
export const PETERSON_FALL_END = [PFE_A, PFE_B];

// HIPOVER_FALL_END: A has let go of the whizzer and the hip and kneels up at B's right side, the knees where they were in
// the sprawl, toes on the mat, the hands on his thighs; B lies flat on the back, spent, the arms out on the mat and the
// feet slid out.
const HFE_A = W(HH_A, { at: [14, 64, 44], pitch: 12, spine: 14, head: -18, hyaw: 16, whL: [26, 56, 46], weL: [0.6, 0.4, -0.4], whR: [2, 56, 46], weR: [-0.6, 0.4, -0.4],
  legL: [[36, 66, 12], [44, 101, 12]], legR: [[-8, 66, 12], [-15, 100, 12]] });
const HFE_B = W(HH_B, { at: [-22, -14, 14], spine: -2, head: 4, hyaw: -24, whL: [36, -74, 9], weL: [-0.2, -0.8, 0.2], whR: [44, 40, 9], weR: [-0.2, 0.8, 0.2],
  wfL: [-72, -38, 14], wfR: [-76, 12, 14] });
export const HIPOVER_FALL_END = [HFE_A, HFE_B];
