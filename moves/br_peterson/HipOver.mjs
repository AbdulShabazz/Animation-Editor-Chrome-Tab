// Whizzer hip over (right) from the bottom of the referee's position. A posts the outside foot and comes up on the
// hands, swims the near arm back over the arm around his waist (the whizzer), steps the inside foot up between B's legs
// and sets the hip under B's chest. Follow-through: A kicks the outside leg up and over and turns, cranking the whizzer
// down; B is thrown across the hip to his back and A falls in chest across chest with the whizzer still over the arm and
// the hips low; B turns in toward A on the shoulder, hips down, and both settle into the hold (HIPOVER_HOLD).
// Defense: B limp-arms out of the whizzer, drops the hips on A's hips and takes the waist again; the kick finds nothing
// and A is back on hands and knees (TOP, A underneath).
// Calmed 2026-12-03 (no drive and no knee block by B in the setup: his left hand goes to the hip and stays; after the
// landing no bridge and no bounce: B turns in on the shoulder with the hips down and holds it, instead of bridge, turn
// and second bridge (his shoulders are off the mat as long as before); one settle onto the base and the ride in the
// defense; the planted left foot stays flat through the kick, so A takes three steps; see CALM of tools/dsl.mjs).
// A keeps his keys on frames 50 and 66 (calm.keep): B's left hand takes A's head on 50, as before, so the last frame
// stays the one br_holdfall2 starts from (HIPOVER_ENTRY); A holds the ride to 66 so that B's arm leaves his back as
// before.
import { move } from '../../tools/dsl.mjs';
import { W, O, onAt, bodyPt, A0, B0, BOT_A, RIDE_B, HH_A, HH_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const WAIST2 = O('spine_01', [-8, 13, -9], { name: 'Right arm around the waist' }), ELBOW2 = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the elbow' });
const ONHIP = O('pelvis', [4, -12, 6], { name: 'Left hand on the hip' }), ONB = O('pelvis', [2, 8, 10], { name: 'Right hand on the hip' });
const WHIZ0 = O('upperarm_r', [2, -6, -10], { name: 'Left arm whizzers the right arm' });
/** B's right hand on A's back, A posed as `a` on that key: [left, front, up] from the waist. */
const around = (a, p = [4, -11, 6]) => onAt(a, 'spine_01', bodyPt(a, p), { name: 'Right arm around the back' }, 0);

// ---- setup: post up, whizzer, hip in
const A_UP = W(A0, { at: [-20, -1, 50], pitch: 90, spine: 0, head: -24, fpR: 0, wfyR: 185, legR: [[-46, 30, 40], [-24, 32, 14]] });
const B_DRIVE = W(B0, { at: [3, -20, 55], pitch: 60, spine: 22, head: -36 });
const A_WHIZ = W(A_UP, { at: [-17, -3, 55], yaw: 178, pitch: 94, spine: 4, head: -20, hL: WHIZ0, wbL: [-50, -16, 38], whR: [-70, 22, 8] });
const B_HANG = W(B_DRIVE, { at: [5, -23, 60], yaw: 168, pitch: 58, head: -30, hL: ONHIP });
const A_STEP = W(A_WHIZ, { at: [-12, -6, 59], yaw: 192, pitch: 96, spine: 10, head: -16, fpL: 0, wfyL: 200, legL: [[-36, -20, 40], [-10, -28, 14]], whR: [-62, 12, 8] });
const B_LEAN = W(B_HANG, { at: [4, -24, 61], yaw: 170, pitch: 60, spine: 20, head: -24 });
const A_LOAD0 = W(A_STEP, { at: [-10, -6, 62], yaw: 206, pitch: 88, spine: 14, head: -10, whR: [-58, 4, 20], wbL: [-36, -34, 44] });
const B_LOADED = W(B_LEAN, { at: [4, -25, 66], yaw: 172, pitch: 64, wbR: [-30, 12, 86], head: -18, hR: around(A_LOAD0, [10, -11, 24]), fpR: -60, legR: [[10, -18, 22], [44, -26, 12]] });
const A_LOAD = A_LOAD0, BACKGRIP = B_LOADED.hR;

// ---- follow-through: B goes over the hip
const A_KICK = W(A_LOAD, { at: [-8, -6, 64], yaw: 218, pitch: 94, spine: 14, head: -4, whR: [-70, -10, 20], fpR: -40, legR: [[4, 22, 58], [30, 36, 72]] });   // the planted left foot stays flat (calm: no pivot shuffle)
const B_LIFT = W(B_LOADED, { at: [0, -22, 80], yaw: 200, pitch: 84, roll: 6, twist: 30, spine: 16, head: -10, whL: [-48, -60, 58], fpL: -40, legL: [[-4, -50, 58], [22, -58, 50]], fpR: -40, legR: [[22, -18, 56], [50, -18, 54]] });
const A_BOW = W(A_KICK, { at: [2, 4, 64], yaw: 244, pitch: 98, head: 0, whR: [-48, -24, 14], legR: [[10, 30, 66], [34, 48, 84]] });
const B_OVER = W(B_LIFT, { at: [-8, -16, 90], yaw: 245, pitch: 98, roll: 0, twist: 85, spine: 14, head: 4, whL: [-30, -74, 70], legL: [[14, -22, 104], [34, -10, 122]], legR: [[14, 14, 92], [34, 30, 104]] });
const A_TURN = W(A_BOW, { at: [16, 22, 64], yaw: 258, pitch: 76, wbL: [40, -14, 50], spine: 8, head: -8, hR: ONB, fpR: -30, wfyR: 250, legR: [[20, 40, 44], [30, 70, 30]], fpL: -30, wfyL: 250, legL: [[0, -8, 34], [6, 10, 36]] });
const B_OVER2 = W(B_OVER, { at: [-22, -16, 46], yaw: 320, pitch: 100, twist: 150, spine: 12, head: 12, whL: [22, -66, 24], legL: [[-50, -14, 68], [-74, -4, 84]], legR: [[-40, 14, 64], [-62, 30, 78]] });
const A_DROP = W(A_TURN, { at: [14, 27, 46], yaw: 268, pitch: 78, wbL: [46, -6, 40], spine: 10, head: -20, hR: ONB, fpR: -50, wfyR: 268, legR: [[-2, 54, 30], [-10, 86, 24]], fpL: -50, wfyL: 268, legL: [[30, 42, 30], [30, 66, 26]] });
const B_FALL = W(B_OVER2, { at: [-22, -14, 30], yaw: 348, pitch: 94, twist: 172, spine: 8, head: 14, whL: [34, -52, 12], legL: [[-52, -32, 56], [-80, -36, 70]], legR: [[-48, 0, 58], [-76, 4, 74]] });
// on the back: B turns in toward A on the shoulder (hips down) and pushes the head, A rides it and sinks the hips into the hold
const B_MAT = W(HH_B, { at: [-22, -14, 17], hR: BACKGRIP, whL: [38, -46, 12], wfL: [-64, -32, 40], wfR: [-62, 8, 36], fpL: -30, fpR: -30 });
const A_ON = W(HH_A, { at: [13, 28, 32], pitch: 70, head: -24, hL: WHIZ0, legL: [[34, 62, 16], [44, 101, 12]], legR: [[-4, 62, 16], [-15, 100, 12]] });
const A_RIDE = W(HH_A, { at: [14, 31, 30], pitch: 62, head: -34, hL: WHIZ0, legL: [[34, 64, 14], [44, 101, 12]], legR: [[-4, 64, 14], [-15, 100, 12]] });
const B_TURNIN = W(HH_B, { at: [-21, -15, 17], twist: 192, spine: 6, head: 12, hR: BACKGRIP });

// ---- defense: limp arm, hips down
const B_LIMP = W(B_LEAN, { at: [10, -26, 60], yaw: 170, pitch: 54, spine: 18, head: -24, whR: [-10, 4, 74], wbR: [8, 12, 80] });
const A_AIR = W(A_LOAD, { at: [-11, -6, 62], yaw: 206, pitch: 90, head: -6, whL: [-34, -34, 62], whR: [-62, 2, 14], fpR: -40, legR: [[-6, 24, 50], [22, 34, 52]] });
const B_HEAVY = W(B_LIMP, { at: [14, -26, 50], yaw: 168, pitch: 50, spine: 18, head: -20, hR: O('spine_01', [6, 6, 10], { name: 'Right hand on the back' }), hL: ONHIP });
const A_FALLS = W(A_AIR, { at: [-16, -3, 52], yaw: 192, pitch: 90, spine: 4, head: -18, whL: [-70, -28, 8], whR: [-74, 20, 8], fpR: 0, legR: [[-46, 30, 40], [-22, 34, 14]], fpL: -75, wfyL: 192, legL: [[-20, -21, 7], [14, -17, 11]] });
const B_REWRAP = W(B_HEAVY, { at: [10, -22, 50], yaw: 167, pitch: 62, head: -30, hR: WAIST2, hL: ELBOW2 });
const A_KNEES = W(A_FALLS, { at: [-21, -1, 46], yaw: 181, pitch: 86, spine: 0, head: -24, whL: [-82, -22, 8], whR: [-82, 22, 8], fpR: -75, wfyR: 168, legR: [[-22, 19, 7], [14, 16, 11]] });

export default liftToes(move({
  id: 'HipOver', name: 'Whizzer hip over', side: 'R', from: 'TOP (A bottom)', to: 'HIPOVER_HOLD', failTo: 'TOP (A bottom)', actor: 'A',
  calm: { keep: [50, 66] },   // A's keys on frames 50 and 66 stay: B's left hand takes A's head on 50, as before (the last frame is HIPOVER_ENTRY of br_holdfall2), and A holds the ride to 66 while B's arm leaves his back
  setup: [
    [0, BOT_A, RIDE_B],
    [5, A_UP, null],   // the default timing (it was 'out'): the foot that posts (40 cm) starts from rest (START; the starts of clips, 2026-12-04)
    [11, A_WHIZ, null],
    [13, null, B_HANG],
    [17, A_STEP, null],
    [19, null, B_LEAN],
    [22, A_LOAD, B_LOADED, { easeA: 'in' }],
  ],
  success: [
    [26, A_KICK, B_LIFT, { ease: 'out' }],
    [30, A_BOW, B_OVER],
    [34, A_TURN, B_OVER2, { easeB: 'in' }],
    [38, A_DROP, B_FALL],
    [42, A_ON, B_MAT, { ease: 'out' }],
    // B turns in on the shoulder, hips down, and holds it; then both settle into the hold
    [50, A_RIDE, B_TURNIN],
    [66, A_RIDE, B_TURNIN],
    [76, HH_A, HH_B, { ease: 'out' }],
  ],
  defense: [
    [25, null, B_LIMP, { easeB: 'out' }],
    [26, A_AIR, null],
    [30, null, B_HEAVY],
    [33, A_FALLS, null, { easeA: 'in' }],
    [38, null, B_REWRAP],
    [41, A_KNEES, null],
    // one settle onto the base and the ride, then both hold
    [48, BOT_A, RIDE_B, { ease: 'inout' }],
    [64, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  marks: { setup: [[11, 'Grip', 'event']], success: [[26, 'Lift'], [34, 'Exposure'], [42, 'Mat'], [50, 'Control']], defense: [[25, 'Break'], [33, 'Fall'], [41, 'Base']] },
}));
