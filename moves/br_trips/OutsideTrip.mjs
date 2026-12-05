// Outside trip (right), Greco series: from the over-under clinch A gives ground circling to his left, so B has to step
// his lead (left) leg in and load it, the trailing foot following at once; A swings the right leg around the outside
// of that leg, plants the foot behind the heel and drives across the block. B cannot step back, goes over the foot to
// his back and A lands on him and walks the hips out to the side; B turns the near shoulder in once without leaving
// the mat and A's weight flattens him, chest on chest (NEARFALL).
// Defense: B lifts the leg back over the block and counter-turns behind his overhook; A, committed over the blocking
// leg, is spun around it with his back to B and goes down first onto hands and knees; B covers (TOP, B on top).
// Calmed 2026-12-03 (no bump before the pull: A shuffles back in one step and B shuffles in with one; no bridge after
// the landing; B's feet go straight to their places on the mat; A's hips no longer rise on the cover; at most three
// steps each).
import { move, D, O } from '../../tools/dsl.mjs';
import { S, clA as a, clB as b, OU_A, OU_B, OU_FEET, LOCK_A, PA, PB, TOPX_A, TOPX_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const { AL: AL0, AR: AR0, BR: BR0 } = OU_FEET;
export const AR1 = [-78, -12], AL2 = [-56, 20];    // A's feet after he has circled back to his left
export const BL1 = [-24, 2], BR1 = [12, 42];       // B's feet after he has been drawn in
export const BLOCK = [-11, -5, 14, 45];            // A's right foot planted behind B's left heel, from the outside

// the boundary: the foot is behind the heel (shared with the scrap clip)
export const aBoundary = { yaw: 10, pitch: 14, spine: 14, stw: 16, head: -18, hyaw: 4, fL: AL2, fpL: -15, fR: BLOCK, wkR: [0.4, -0.7, 0.5] };
export const bBoundary = { pitch: 10, spine: 12, stw: 18, head: -14, hyaw: 2, fL: BL1, fR: BR1 };

// ---- follow-through
const NECK = O('neck_01', [6, -8, -1], { name: 'Left arm around the neck' });
const THIGH = O('thigh_r', [-12, -10, 5], { name: 'Right hand on the far thigh' });
const FRAME = O('upperarm_l', [2, 6, 4], { name: 'Right hand frames on the shoulder' });
// ---- defense
const WAIST = O('spine_01', [-8, 13, -7], { name: 'Right arm around the waist' });
const ARM = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the arm' });
const BACK = O('spine_02', [8, -6, 12], { name: 'Left hand on the back' });
const onBack = { pitch: 86, twist: 180, kL: [-0.2, -0.3, 1], kR: [-0.2, 0.3, 1] };

export default liftToes(move({
  id: 'OutsideTrip', name: 'Outside trip', side: 'R', from: 'OVER_UNDER', to: 'NEARFALL', failTo: 'TOP (A bottom)', actor: 'A',
  setup: [
    [0, OU_A, OU_B],
    // A gives ground, both feet shuffling back and around to his left, and pulls B after him
    [2, a([-31, -8, 75], { pitch: 22, spine: 17, head: -18, fL: AL0, fR: AR0 }), null],
    [4, null, b([30, 8, 74], { pitch: 25, spine: 19, head: -19, fL: [29, -12], fR: BR0 })],
    [6, a([-38, -6, 75], { pitch: 18, spine: 14, stw: 4, head: -16, fL: [-36, 14, 19], fR: [-64, -22, 21] }), null],
    [9, a([-48, -3, 73], { pitch: 13, spine: 12, stw: 2, head: -14, fL: [-48, 18, 20], fR: AR1 }), null, { ease: 'out' }],
    [10, null, b([16, 12, 73], { pitch: 32, spine: 20, head: -14, hyaw: 14, fL: [4, -6, 22], fR: [44, 32, 19] })],
    [12, a([-55, 0, 72], { pitch: 14, spine: 12, stw: 10, head: -16, fL: AL2, fR: AR1 }), null],
    // B lands on the lead leg, drawn across, the trailing foot following at once
    [13, null, b([-1, 17, 69], { pitch: 30, spine: 20, head: -16, hyaw: 14, fL: BL1, fR: [28, 38, 22] }), { ease: 'out' }],
    [15, a([-60, 2, 71], { pitch: 14, spine: 12, stw: 14, head: -16, fL: AL2, fR: AR1 }), null],
    [17, null, b([-8, 19, 71], { pitch: 24, spine: 18, head: -16, fL: BL1, fR: BR1 })],
    // the right leg swings around the outside of the loaded leg
    [19, a([-58, -5, 70], { yaw: 6, pitch: 14, spine: 14, stw: 16, head: -18, fL: AL2, fR: [-48, -24, 24, 20] }), null],
    [21, null, b([-13, 20, 72], { pitch: 16, spine: 14, head: -16, fL: BL1, fR: BR1 })],
    // boundary: the foot is planted behind the heel, the chest is on B's left side; he is still standing over the leg
    [24, a([-54, -10, 66], aBoundary), b([-14, 20, 73], bBoundary), { easeA: 'in' }],
  ],
  success: [
    // A drives across the block; the heel cannot step back and B's shoulders go past his hips
    [27, a([-46, -14, 66], { ...aBoundary, yaw: 8, pitch: 22, spine: 16 }), null, { ease: 'out' }],
    [28, null, b([-8, 18, 70], { pitch: -2, spine: 8, head: -12, fL: BL1, fpL: 15, fR: [16, 44, 20] })],
    // B goes over the foot, the free leg reaching back for a mat that is too far; A follows him down
    [31, a([-36, -5, 61], { yaw: 0, pitch: 40, spine: 14, stw: 0, head: -24, fL: [-52, 20, 16], fpL: -45, fR: BLOCK, wkR: [0.4, -0.7, 0.5] }),
         b([0, 10, 54], { pitch: -30, spine: 22, head: 6, fL: [-28, -22, 36], fR: [22, 38, 22], kR: [1, -0.2, 0.6] })],
    [33, a([-21, -4, 52], { yaw: -2, pitch: 58, spine: 12, stw: 0, head: -24, fL: [-56, 22, 14], fpL: -55, fR: [-28, -10, 22, 20], fpR: -40, kR: [0.8, -0.1, -0.6] }),
         b([5, 4, 36], { pitch: -60, spine: 22, head: 10, fL: [-30, -30, 44], fR: [2, 30, 30], kR: [1, -0.2, 0.6] })],
    // impact: B flat on the back, arms thrown out; A lands across him, the blocking leg outside
    [35, S({ at: [-6, -2, 42], yaw: -10, pitch: 74, spine: 10, head: -22, ...LOCK_A, fL: [-60, 24, 12], fR: [-48, -14, 12], kL: [0.6, 0.3, -0.7], kR: [0.6, -0.3, -0.7], fpL: -60, fpR: -60 }),
         S({ at: [8, -2, 19], ...onBack, pitch: 84, spine: 6, head: 14, hL: [52, -54, 14], hR: [48, 50, 14], fL: [-30, -28, 36, 180], fR: [-34, 16, 22, 180], kR: [-0.3, 0.5, 0.8] })],
    // A walks the hips around to B's right and takes the neck; B gets the feet down and frames on the shoulder
    [39, S({ at: [2, 16, 40], yaw: -26, pitch: 76, spine: 10, head: -24, hL: NECK, hR: [20, 28, 50], fL: [-36, 62, 12], fR: [-46, 26, 12], kL: [0.5, 0.4, -0.7], kR: [0.5, -0.4, -0.7], fpL: -60, fpR: -60 }), null],
    [40, null, S({ at: [7, -2, 17], ...onBack, spine: -2, head: 8, hL: [50, -40, 20], hR: FRAME, fL: [-44, -20, 14, 180], fR: [-44, 22, 14, 180], kR: [-0.2, 0.3, 1] })],
    [45, S({ at: [18, 42, 38], yaw: -58, pitch: 76, spine: 10, head: -26, hL: NECK, hR: THIGH, fL: [18, 102, 12], fR: [-18, 82, 12], kL: [0.4, 0.5, -0.7], kR: [0.4, -0.5, -0.7], fpL: -60, fpR: -60 }), null],
    // B turns in toward A and tries to get the near shoulder off the mat
    [46, null, S({ at: [6, -1, 18], ...onBack, twist: 158, roll: -6, spine: 4, head: 2, hL: [44, -24, 34], hR: FRAME, fL: [-44, -20, 14, 180], fR: [-44, 22, 14, 180] })],
    // A's weight flattens him: one settle into the hold, then hold it
    [56, D(PA, { hL: NECK, hR: THIGH }), null, { ease: 'inout' }],
    [58, null, PB, { ease: 'inout' }],
    [66, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B lifts the leg up and back over the block and turns the hips in behind the overhook
    [27, null, b([-2, 21, 72], { yaw: 196, pitch: 10, spine: 12, stw: -6, head: -18, hR: [-30, 20, 108], fL: [-6, -14, 30], fR: BR1 }), { ease: 'out' }],
    [28, a([-48, -15, 65], { ...aBoundary, yaw: 14, pitch: 22, spine: 16, head: -20, fpL: -30 }), null],
    // the leg lands wide behind and B counter-turns; A's weight is over the blocking leg and he spins around it
    [31, null, b([14, 20, 70], { yaw: 212, pitch: 14, spine: 12, stw: -10, head: -20, hR: [-20, 24, 118], fL: [24, -28, 14, 200], fR: BR1 })],
    [32, a([-38, -16, 66], { yaw: 50, pitch: 22, spine: 14, stw: 12, head: -14, hL: [-28, 32, 96], fL: AL2, fpL: -40, fR: [-11, -5, 14, 70] }), null],
    [35, null, b([16, 16, 70], { yaw: 205, pitch: 20, spine: 14, stw: -6, head: -24, hR: [-14, 10, 106], fL: [24, -28, 14, 200], fR: BR1 })],
    [36, S({ at: [-25, -13, 62], yaw: 115, pitch: 38, spine: 16, stw: 8, head: -12, hL: [-54, 8, 80], hR: [8, -10, 90], fL: [-44, -44, 22, 120], fR: [-11, -5, 14, 110] }), null],
    // A goes down first: the swinging foot lands and he pitches onto the hands, then the knees
    [39, S({ at: [-15, -9, 56], yaw: 170, pitch: 58, spine: 16, head: -14, hL: [-66, -28, 34], hR: [-64, 14, 36], fL: [5, -22, 14, 180], fR: [-11, -5, 14, 170] }), null],
    [40, null, b([17, 7, 65], { yaw: 192, pitch: 45, spine: 20, stw: 0, head: -30, hL: BACK, hR: WAIST, fL: [24, -28, 14, 200], fR: BR1 })],
    [43, S({ at: [-18, -4, 48], yaw: 178, pitch: 82, spine: 2, head: -24, hL: [-80, -24, 8], hR: [-80, 20, 8], eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1], fL: [8, -22, 13, 180], fR: [2, 10, 21, 180], kL: [1, 0.2, -0.6], kR: [1, -0.2, -0.6], fpL: -50, fpR: -50 }), null],
    // B covers: chest on the back, the right foot steps across behind A's feet
    [45, null, b([17, 2, 61], { yaw: 186, pitch: 54, spine: 20, head: -34, hL: BACK, hR: WAIST, fL: [24, -28, 14, 200], fR: [28, 24, 21, 180] })],
    [47, D(TOPX_A, { head: -28 }), null],
    [49, null, b([16, -6, 60], { yaw: 180, pitch: 54, spine: 20, head: -36, hL: BACK, hR: WAIST, fL: [24, -28, 14, 200], fR: [38, 0, 16, 170] })],
    [53, null, S({ at: [11, -15, 57], yaw: 172, pitch: 58, spine: 20, head: -36, hL: BACK, hR: WAIST, fL: [10, -44, 22, 195], fR: [42, -25, 11, 154], kR: [1, 0, -0.8], fpR: -75 })],
    // B settles on the left side with the waist locked; A holds his base under the weight
    [58, null, D(TOPX_B, { pel: [0, 0, 57], pitch: 58, head: -34, hL: ARM, hR: WAIST })],
    [66, TOPX_A, TOPX_B, { ease: 'out' }],
  ],
  marks: {
    setup: [[9, 'Pull', 'event']],
    success: [[31, 'Fall'], [35, 'Impact'], [45, 'Control']],
    defense: [[27, 'Break'], [43, 'Mat'], [53, 'Control']],
  },
}));
