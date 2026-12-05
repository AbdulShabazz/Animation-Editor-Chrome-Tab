// Peterson roll (right) from the bottom of the referee's position. A traps the wrist of the arm around his waist with the
// right hand, steps the outside foot up, sits through onto the right hip under B's chest and reaches the left arm back
// inside B's posted left thigh. Follow-through: A lifts the thigh and pulls the trapped arm across; B is rolled over A's
// hips onto his right side and his back, and A sits up and lies back across his chest with the wrist and the thigh
// (PETERSON_HOLD); A leans back into the hold, B lifts the hips once and his free hand comes up to A's shoulder, and
// both settle. Defense: B rips the wrist out, kicks the leg back out of the hook and sprawls the hips back and down on
// A's shoulders; A has to turn back to his base and B covers (TOP, A underneath).
// Calmed 2026-12-03 (no drive by B in the setup; once the hold is set no bridge and no kick by B, one slow lift of the
// hips instead of bridge, kick and bridge; one settle onto the base and the ride in the defense; see CALM of
// tools/dsl.mjs). The keys on frame 66 stay as they were (A's by calm.keep): B's left hand takes A's shoulder there, so
// the last frame stays the one br_holdfall2 starts from (PETERSON_ENTRY).
import { move } from '../../tools/dsl.mjs';
import { W, O, onAt, bodyPt, thighPt, A0, B0, BOT_A, RIDE_B, PH_A, PH_B, TRAP } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const BACK = O('spine_03', [6, -10, 8], { name: 'Left hand on the back' });
const WAIST2 = O('spine_01', [-8, 13, -9], { name: 'Right arm around the waist' }), ELBOW2 = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the elbow' });
/** A's left arm hooked inside B's left thigh, B posed as `b` on that key. */
const hook = (b, t = 0.62, d = [0, 0, 0], inside = 7) => onAt(b, 'thigh_l', thighPt(b, 'l', t, inside, d), { name: 'Left arm inside the thigh' });
/** B's right hand on A's waist, A posed as `a` on that key: [left, front, up] from the waist. */
const waist = (a, p, name = 'Right arm trapped at the waist') => onAt(a, 'spine_01', bodyPt(a, p), { name }, 0);

// ---- setup: wrist, outside foot, sit through
const A_TRAP = W(A0, { at: [-21, -3, 47], head: -22, hR: TRAP });
// The key of the grip (the starts of clips, 2026-12-04). The hand has 59 cm to go to the wrist. tools/dsl.mjs places A's
// hands before it knows B's arms, so its keyed place for this grip lay 15 cm from the wrist and the grip pulled the hand
// over while it blended in (14 cm in one 60 fps frame). The grip of this key carries the place where the editor holds it
// (A's body frame, measured on both character sets) and closes on arrival (blendIn 1): the hand comes in on its keys.
const A_TRAP0 = { ...A_TRAP, hR: { ...TRAP, keyed: { Male: [16.1, -13, 41.6], Female: [16.3, -13, 40.2] }, blendIn: 1 } };
const B_DRIVE = W(B0, { at: [3, -20, 54], pitch: 62, spine: 22, head: -36 });
const A_POST = W(A_TRAP, { at: [-18, -1, 48], yaw: 182, pitch: 82, spine: 2, head: -16, whL: [-72, -24, 8], wfR: [-22, 30, 14], fpR: 0, wfyR: 185, wnR: [-46, 28, 42] });
const B_FOLLOW = W(B_DRIVE, { at: [4, -21, 53], yaw: 166, pitch: 64, head: -30 });
const A_DROP = W(A_POST, { at: [-14, 3, 32], yaw: 190, pitch: 66, twist: 36, spine: 14, head: -10, whL: [-34, -22, 30],
  wfR: [-22, 42, 10], fpR: -40, wfyR: 100, wnR: [-48, 22, 12], wfL: [-10, -20, 13], fpL: -50, wfyL: 200, wnL: [-40, -16, 14] });
const B_DOWN = W(B_FOLLOW, { at: [4, -19, 49], yaw: 166, pitch: 72, spine: 18, head: -12, hL: BACK, wnL: [-29, -34, 36] });
const B_BOUND0 = W(B_DOWN, { at: [4, -18, 45], yaw: 168, pitch: 78, spine: 18, head: -10, wnL: [-28, -34, 34] });
const A_HIP0 = W(A_DROP, { at: [-12, 6, 19], yaw: 196, pitch: 70, twist: 60, spine: 22, head: -6, hyaw: 20, wfR: [-24, 42, 9], wnR: [-48, 20, 8], wnL: [-41, -16, 9] });
// boundary: the wrist is pulled under A's belly, the left arm is hooked inside the thigh
const TRAPPED = waist(A_HIP0, [2, 12, 4]);
const B_BOUND = W(B_BOUND0, { hR: TRAPPED, wbR: [-34, -18, 30] }), A_HIP = W(A_HIP0, { hL: hook(B_BOUND0) });

// ---- follow-through
const B_TIP = W(B_BOUND, { at: [2, -17, 52], yaw: 166, pitch: 72, roll: 18, twist: 14, spine: 18, head: -12, whL: [-50, -36, 26], wfL: [-8, -40, 26], fpL: -20, wnL: [-26, -24, 48] });
const A_LIFT = W(A_HIP, { at: [-16, 7, 19], yaw: 190, pitch: 76, twist: 80, spine: 20, head: 0, hL: hook(B_TIP, 0.82, [0, -2, -6], 3), wbL: [-36, -18, 28] });
const B_OVER = W(B_TIP, { at: [-1, -12, 56], yaw: 150, pitch: 86, roll: 0, twist: 62, spine: 16, head: -6, whL: [-50, 24, 40], wbR: [-40, -12, 34], wfL: [-44, -30, 48], fpL: -30, wnL: [-39, -8, 66],
  wfR: [38, -16, 12], fpR: -60, wnR: [8, -4, 12] });
const A_UNDER = W(A_LIFT, { at: [-20, 10, 19], yaw: 184, pitch: 76, twist: 96, head: 6, hL: hook(B_OVER) });
const A_RISE = W(A_UNDER, { at: [-28, 16, 20], yaw: 192, pitch: 46, twist: 56, spine: 26, head: -2, hyaw: 10, wfL: [-46, -8, 16], fpL: -20, wfyL: 190, wnL: [-52, -4, 30], wfR: [-50, 44, 11], wnR: [-58, 32, 12] });
const B_SIDE = W(B_OVER, { at: [2, -14, 30], yaw: 116, pitch: 84, twist: 112, spine: 10, head: 4, hR: waist(A_RISE, [-10, 9, 6]), wbR: [-36, 32, 12], whL: [10, 36, 24],
  wfL: [-28, -24, 40], wfyL: -150, wnL: [-22, -2, 58], wfR: [20, -62, 12], wfyR: -60, wnR: [34, -30, 10] });
const A_RISE2 = W(A_RISE, { hL: hook(B_SIDE) });
const HIPGRIP = B_SIDE.hR;
const B_BACK = W(PH_B, { at: [-2, -15, 18], yaw: 96, twist: 166, spine: 6, head: 6, hR: HIPGRIP, whL: [38, 26, 20], wfL: [2, -26, 40], wnL: [-2, 4, 52], wfR: [-10, -58, 24], fpR: -20, wnR: [-12, -36, 50] });
const A_SIT = W(A_RISE, { at: [-36, 22, 20], yaw: 198, pitch: 8, twist: 18, spine: 28, head: -8, hyaw: 20, hL: hook(B_BACK),
  wfL: [-74, 6, 14], fpL: 0, wfyL: 185, wnL: [-58, 4, 46], wfR: [-74, 42, 14], fpR: 0, wfyR: 175, wnR: [-60, 40, 48] });
// on the back: A lies back across the chest with the wrist and the thigh; B lifts the hips once, his free hand on A's shoulder
const B_FLAT = W(PH_B, { hR: HIPGRIP, head: 4, whL: [36, 30, 14] });
const A_LAND = W(PH_A, { at: [-40, 28, 22], pitch: -44, twist: 24, spine: 26, head: -14 });
const A_RIDE = W(PH_A, { at: [-41, 31, 22], pitch: -52, twist: 22, spine: 24, head: -16 });
const B_BRIDGE2 = W(PH_B, { at: [-3, -15, 23], spine: -4, head: 0, hR: HIPGRIP });

// ---- defense
const HIP = O('spine_01', [12, -8, 8], { name: 'Right hand on the hip' }), NECK = O('spine_03', [-6, -8, 10], { name: 'Left forearm across the shoulders' });
const B_STRIP = W(B_BOUND0, { at: [12, -22, 48], yaw: 170, pitch: 70, spine: 18, head: -24, hR: HIP, fpL: -30, legL: [[-16, -42, 34], [10, -56, 20]] });
const A_MISS = W(A_HIP0, { at: [-13, 6, 20], yaw: 194, pitch: 68, twist: 50, head: -10, whL: [-30, -26, 26], whR: [-34, 22, 22] });
const B_SPRAWL = W(B_STRIP, { at: [20, -20, 38], yaw: 172, pitch: 78, spine: 14, head: -20, hL: NECK, fpL: -65, wfyL: 175, legL: [[42, -38, 10], [76, -50, 12]], fpR: -65, wfyR: 170, legR: [[46, -8, 10], [82, -12, 12]] });
const A_PRESSED = W(A_MISS, { at: [-17, 4, 24], yaw: 188, pitch: 80, twist: 30, spine: 10, head: -16, hyaw: 0, whL: [-64, -22, 8], whR: [-62, 26, 8],
  fpR: -70, wfyR: 150, legR: [[-44, 22, 8], [-10, 36, 11]], fpL: -70, wfyL: 195, legL: [[-46, -14, 9], [-12, -24, 12]] });
const A_BELLY = W(A_PRESSED, { at: [-19, 1, 36], yaw: 182, pitch: 86, twist: 8, spine: 2, head: -22, whL: [-76, -22, 8], whR: [-74, 24, 8], fpR: -75, wfyR: 168, legR: [[-34, 30, 8], [2, 22, 11]], fpL: -75, wfyL: 192, legL: [[-34, -29, 8], [2, -22, 11]] });
const B_COVER = W(B_SPRAWL, { at: [14, -21, 46], yaw: 170, pitch: 70, spine: 18, head: -34, hR: WAIST2, hL: ELBOW2, fpL: -20, wfyL: 191, legL: [[-12, -48, 34], [20, -52, 14]], fpR: -75, wfyR: 154, legR: [[18, -16, 7], [54, -23, 11]] });

export default liftToes(move({
  id: 'Peterson', name: 'Peterson roll', side: 'R', from: 'TOP (A bottom)', to: 'PETERSON_HOLD', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 23, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  calm: { keep: [66] },   // A's key on frame 66 stays: B's left hand takes A's shoulder there (the last frame is PETERSON_ENTRY of br_holdfall2)
  setup: [
    [0, BOT_A, RIDE_B],
    // on frame 6, not 5, so that the hand has time for its way (the mark 'Grip' stays on 5), and leaving the mat more
    // slowly than 'out' does: the straight arm unlocks at the elbow first
    [6, A_TRAP0, null, { ease: [0.5, 0, 0.58, 1] }],
    [11, A_POST, null],
    [13, null, B_FOLLOW],
    [17, A_DROP, null],
    [19, null, B_DOWN],
    [22, A_HIP, B_BOUND, { easeA: 'in' }],
  ],
  success: [
    [26, A_LIFT, B_TIP, { ease: 'out' }],
    [30, A_UNDER, B_OVER],
    [34, A_RISE2, B_SIDE],
    [38, A_SIT, B_BACK],
    [43, A_LAND, B_FLAT, { ease: 'out' }],
    // one slow settle: A leans back into the hold, B lifts the hips once and the left hand comes up to the shoulder
    [66, A_RIDE, B_BRIDGE2],
    [76, PH_A, PH_B, { ease: 'out' }],
  ],
  defense: [
    [25, null, B_STRIP, { easeB: 'out' }],
    [26, A_MISS, null],
    [31, null, B_SPRAWL],
    [33, A_PRESSED, null],
    [40, A_BELLY, B_COVER],
    // one settle onto the base and the ride, then both hold
    [48, BOT_A, null, { ease: 'inout' }],
    [50, null, RIDE_B, { ease: 'inout' }],
    [66, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  marks: { setup: [[5, 'Grip', 'event']], success: [[26, 'Lift'], [34, 'Exposure'], [43, 'Control']], defense: [[25, 'Break'], [31, 'Sprawl'], [48, 'Base']] },
}));
