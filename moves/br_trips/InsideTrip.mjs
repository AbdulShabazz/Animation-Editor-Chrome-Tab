// Inside trip (right), Greco series: from the over-under clinch A gives ground and pulls, so B has to lunge onto his
// lead (left) leg, the trailing foot following at once; A steps the right leg between B's legs, hooks the loaded calf
// from the inside and drives chest to chest. B goes over backward, A lands on him between the legs and walks the hips
// out to the side; B turns the near shoulder in once without leaving the mat and A's weight flattens him (NEARFALL).
// Defense: B kicks the hooked leg back out of the hook and turns the hips in behind his overhook; the whizzer whips A
// around his own right shoulder, A falls short onto hands and knees with his back to B, and B steps around behind with
// both feet at once (TOP, B on top).
// Calmed 2026-12-03 (B no longer sits back before the pull and shuffles in with one step; no bridge after the landing;
// B's feet go straight to their places on the mat; A's hips no longer rise on the cover; at most three steps each).
import { move, D, O } from '../../tools/dsl.mjs';
import { S, clA as a, clB as b, OU_A, OU_B, OU_FEET, LOCK_A, PA, PB, TOPX_A, TOPX_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const { AR: AR0, BL: BL0, BR: BR0 } = OU_FEET;
export const AL1 = [-72, 16];                    // A's left foot after the step back (the driving foot)
export const BL1 = [-26, -12], BR1 = [10, 28];   // B's feet after he has been pulled in
export const HOOK = [-17, -18, 20, -50];         // A's right ankle behind B's left calf

// the boundary: the hook is in (shared with the scrap clip)
export const aBoundary = { pitch: 14, spine: 14, stw: 16, head: -18, hyaw: 4, fL: AL1, fpL: -15, fR: HOOK, wkR: [0.4, 0.9, 0.3] };
export const bBoundary = { pitch: 8, spine: 12, stw: 18, head: -14, hyaw: 2, fL: BL1, fR: BR1 };

// ---- follow-through
const NECK = O('neck_01', [6, -8, -1], { name: 'Left arm around the neck' });
const THIGH = O('thigh_r', [-12, -10, 5], { name: 'Right hand on the far thigh' });
const PUSH = O('upperarm_l', [2, 6, 4], { name: 'Right hand pushes the shoulder' });
// ---- defense
const WAIST = O('spine_01', [-8, 13, -7], { name: 'Right arm around the waist' });
const ARM = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the arm' });
const BACK = O('spine_02', [8, -6, 12], { name: 'Left hand on the back' });

export default liftToes(move({
  id: 'InsideTrip', name: 'Inside trip', side: 'R', from: 'OVER_UNDER', to: 'NEARFALL', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 25, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, OU_A, OU_B],
    // A lifts the underhook and starts to give ground; B holds his ground
    [3, a([-34, -8, 75], { pitch: 20, spine: 16, stw: 10, head: -16, shR: 14, fL: [-48, 13, 21], fR: AR0 }), null],
    [4, null, b([30, 8, 74], { pitch: 25, spine: 19, head: -19, fL: BL0, fR: BR0 })],
    // the left foot lands behind and A hauls on both arms; B is broken forward and shuffles in after him
    [7, a([-50, -8, 73], { pitch: 14, spine: 12, stw: 12, head: -14, fL: AL1, fR: AR0 }), null, { ease: 'out' }],
    [8, null, b([18, 10, 73], { pitch: 32, spine: 20, head: -14, hyaw: 14, fL: [4, -12, 22], fR: [44, 28, 19] })],
    // B lands on the lead leg, the weight on it; the trailing foot is already coming up
    [11, null, b([0, 10, 69], { pitch: 30, spine: 20, head: -16, hyaw: 14, fL: BL1, fR: [26, 28, 22] }), { ease: 'out' }],
    [12, a([-60, -7, 72], { pitch: 14, spine: 12, stw: 12, head: -16, fL: AL1, fR: [-52, -26, 18] }), null],
    // the trailing foot lands and B tries to stand tall again; A's right leg goes in between the legs
    [15, null, b([-8, 9, 71], { pitch: 20, spine: 16, head: -16, fL: BL1, fR: BR1 })],
    [16, a([-61, -6, 70], { pitch: 14, spine: 14, stw: 14, head: -18, fL: AL1, fR: [-40, -10, 24] }), null],
    [19, null, b([-13, 9, 72], { pitch: 12, spine: 12, head: -16, fL: BL1, fR: BR1 })],
    [20, a([-61, -5, 68], { pitch: 14, spine: 14, stw: 16, head: -18, fL: AL1, fR: [-20, -4, 22, -20] }), null],
    // boundary: the calf is hooked from the inside, hips close; B is still upright on the hooked leg
    [24, a([-61, -5, 67], aBoundary), b([-14, 9, 73], bBoundary), { easeA: 'in' }],
  ],
  success: [
    // A lifts the hook and drives chest to chest; B is carried back over the standing leg
    [27, a([-53, -7, 67], { ...aBoundary, pitch: 20, spine: 16, fpL: -30, fR: [-28, -22, 26, -50] }), null, { ease: 'out' }],
    [28, null, b([-8, 8, 71], { pitch: 0, spine: 8, head: -12, fL: [-38, -19, 26], fR: BR1 })],
    // B sits back over the folding leg, the hooked leg high; A follows him down
    [31, a([-38, -9, 62], { pitch: 38, spine: 14, stw: 0, head: -24, fL: [-68, 16, 16], fpL: -45, fR: [-31, -26, 24, -30], wkR: [0.4, 0.9, 0.3] }),
         b([0, 5, 54], { pitch: -30, spine: 22, head: 6, fL: [-40, -23, 26], fR: [10, 26], kR: [1, -0.2, 0.6] })],
    [33, a([-22, -7, 52], { yaw: -2, pitch: 58, spine: 12, stw: 0, head: -24, fL: [-66, 20, 14], fpL: -55, fR: [-34, -10, 20, -10], kR: [0.8, -0.1, -0.6] }),
         b([5, 2, 36], { pitch: -60, spine: 22, head: 10, fL: [-36, -28, 36], fR: [-6, 24, 26], kR: [1, -0.2, 0.6] })],
    // impact: B flat on the back, arms thrown out; A lands on him between the legs
    [35, S({ at: [-6, -2, 42], yaw: -10, pitch: 74, spine: 10, head: -22, ...LOCK_A, fL: [-62, 26, 12], fR: [-50, -6, 12], kL: [0.6, 0.3, -0.7], kR: [0.6, -0.3, -0.7], fpL: -60, fpR: -60 }),
         S({ at: [8, -2, 19], pitch: 84, twist: 180, spine: 6, head: 14, hL: [52, -54, 14], hR: [48, 50, 14], fL: [-30, -26, 36, 180], fR: [-34, 16, 22, 180], kL: [-0.2, -0.3, 1], kR: [-0.3, 0.5, 0.8] })],
    // A walks the hips out to B's right, the arm goes around the neck; B gets the feet down and pushes on the shoulder
    [39, S({ at: [2, 18, 40], yaw: -28, pitch: 76, spine: 10, head: -24, hL: NECK, hR: [20, 30, 50], fL: [-34, 66, 12], fR: [-46, 30, 12], kL: [0.5, 0.4, -0.7], kR: [0.5, -0.4, -0.7], fpL: -60, fpR: -60 }), null],
    [40, null, S({ at: [7, -2, 17], pitch: 86, twist: 180, spine: -2, head: 8, hL: [50, -40, 20], hR: PUSH, fL: [-44, -20, 14, 180], fR: [-44, 22, 14, 180], kL: [-0.2, -0.3, 1], kR: [-0.2, 0.3, 1] })],
    [44, S({ at: [18, 42, 38], yaw: -58, pitch: 76, spine: 10, head: -26, hL: NECK, hR: THIGH, fL: [18, 102, 12], fR: [-18, 82, 12], kL: [0.4, 0.5, -0.7], kR: [0.4, -0.5, -0.7], fpL: -60, fpR: -60 }), null],
    // B turns in toward A and gets the near shoulder off the mat, the hips staying down
    [48, null, S({ at: [6, -1, 18], pitch: 86, twist: 158, roll: -6, spine: 0, head: 4, hL: [46, -26, 32], hR: PUSH, fL: [-44, -20, 14, 180], fR: [-44, 22, 14, 180], kL: [-0.2, -0.3, 1], kR: [-0.2, 0.3, 1] })],
    // A's weight flattens him: one settle into the hold, then hold it
    [54, D(PA, { hL: NECK, hR: THIGH }), null, { ease: 'inout' }],
    [56, null, PB, { ease: 'inout' }],
    [64, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B kicks the hooked leg up and back out of the hook and turns the hips in behind the overhook
    [27, null, b([0, 13, 72], { yaw: 196, pitch: 10, spine: 12, stw: -6, head: -18, fL: [-4, -26, 30], fR: BR1 }), { ease: 'out' }],
    [28, a([-53, -14, 66], { yaw: 8, pitch: 22, spine: 16, stw: 4, head: -20, fL: AL1, fpL: -30, fR: [-28, -12, 32, -20] }), null],
    // the leg lands wide behind; the whizzer hauls A's right shoulder through and he spins on the foot that missed
    [31, null, b([14, 12, 70], { yaw: 212, pitch: 14, spine: 12, stw: -10, head: -20, hR: [-20, 20, 118], fL: [24, -40, 14, 200], fR: BR1 })],
    [32, a([-38, -16, 66], { yaw: 50, pitch: 22, spine: 14, stw: 12, head: -14, hL: [-30, 30, 96], fL: AL1, fpL: -40, fR: [-14, -6, 14, 60] }), null],
    // A's back comes around to B, the left leg swinging wide behind him
    [35, null, b([16, 10, 70], { yaw: 205, pitch: 20, spine: 14, stw: -6, head: -24, hR: [-14, 6, 106], fL: [24, -40, 14, 200], fR: BR1 })],
    [36, S({ at: [-26, -14, 62], yaw: 115, pitch: 38, spine: 16, stw: 8, head: -12, hL: [-56, 6, 80], hR: [8, -14, 90], fL: [-46, -46, 22, 120], fR: [-14, -6, 14, 110] }), null],
    [40, S({ at: [-16, -11, 56], yaw: 170, pitch: 60, spine: 16, head: -14, hL: [-66, -28, 40], hR: [-64, 14, 42], fL: [4, -24, 14, 180], fR: [-14, -6, 14, 170] }), null],
    [41, null, b([18, 0, 65], { yaw: 190, pitch: 42, spine: 20, stw: 0, head: -30, hL: BACK, hR: WAIST, fL: [24, -40, 14, 200], fR: BR1 })],
    // A falls short onto the hands, then the knees; B drops the chest on his back and steps around behind
    [44, S({ at: [-18, -4, 48], yaw: 178, pitch: 82, spine: 2, head: -24, hL: [-80, -24, 8], hR: [-80, 20, 8], eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1], fL: [8, -22, 13, 180], fR: [2, 10, 21, 180], kL: [1, 0.2, -0.6], kR: [1, -0.2, -0.6], fpL: -50, fpR: -50 }), null],
    [46, null, b([18, -6, 60], { yaw: 184, pitch: 54, spine: 20, head: -34, hL: BACK, hR: WAIST, fL: [10, -46, 22, 195], fR: [30, 4, 21, 180] })],
    [48, D(TOPX_A, { head: -28 }), null],
    // B steps around behind A with both feet at once and settles on the left side with the waist locked; A holds his base
    [51, null, S({ at: [10, -17, 57], yaw: 170, pitch: 58, spine: 20, head: -36, hL: BACK, hR: WAIST, fL: [-7.1, -47.7, 14, 191], fR: [41.9, -24.8, 11, 154], kR: [1, 0, -0.8], fpR: -75 })],
    [57, null, D(TOPX_B, { pel: [0, 0, 57], pitch: 58, head: -34, hL: ARM, hR: WAIST })],
    [64, TOPX_A, TOPX_B, { ease: 'out' }],
  ],
  marks: {
    setup: [[7, 'Pull', 'event']],
    success: [[31, 'Fall'], [35, 'Impact'], [44, 'Control']],
    defense: [[27, 'Break'], [44, 'Mat'], [51, 'Control']],
  },
}));
