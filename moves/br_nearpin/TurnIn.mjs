// Turn in (right), performed by the wrestler on the back (A). B lies across the chest from A's right side.
// Setup: A bumps, slides the near (right) elbow inside between the chests with the hand on B's far shoulder, plants the
// far foot and walks the hips away until he is on the right hip with room to turn; B takes the near hip to hold it.
// Success: A turns toward B over the right elbow, tucks the knees, rolls onto them with the hips back over the heels
// and comes up on hands and knees facing into B. B sprawls on the shoulders, covers, spins behind and takes the ride
// (TOP, A underneath).
// Defense: B crossfaces (left forearm across the jaw), turns the head away, drives the chest back across and walks A
// flat again; the elbow is squeezed out (NEARFALL, A on the back).
import { move, D, O } from '../../tools/dsl.mjs';
import { NF_A, NF_B, DOWN_A, RIDE_B, M, step, ride, B_FL0, B_FR0, B_FL1, B_FR1, B_FL2, B_FR2, NECK, HIP, WAIST, NEAR_ARM } from './poses.mjs';

const FAR_SH = O('upperarm_r', [-2, -2, -5], { name: 'Right forearm inside, hand on the far shoulder' });
const E_IN = [-0.8, 0.55, -0.15];                                           // the elbow kept low beside the ribs
const OVER_SH = O('upperarm_l', [2, 2, 9], { name: 'Left hand over the near shoulder' });
const E_UP = [0, -0.6, 0.8];
const CROSSFACE = O('head', [-2, 6, 5], { name: 'Crossface: left forearm across the jaw' });
const ON_WRIST = O('lowerarm_l', [0, 2, 3], { name: 'Left hand on the crossface arm' });
const NEAR_HIP = HIP([2, -8, 8], 'Right hand on the near hip');
const THIGH = off => O('thigh_r', off, { name: 'Right hand back on the thigh' });   // re-placed until the hold's own grip on the last key
const HEAD_DOWN = off => NECK(off, 'Left hand on the back of the head');
const ON_BACK = off => O('spine_02', off, { name: 'Right hand on the back' });
// A's feet on the mat (pair space): the far foot planted to push the hips away, the near foot where the hold has it
const A_FL = [36, 27, 14], A_FR = [44, -22, 14], A_FL0 = [44, 20, 14];
// A's toes once he is on the knees (they stay while the hips come forward over the knees)
const K_FL = [15, 2, 11], K_FR = [3, 29, 11];
const KNEEL = { fpL: -75, fpR: -75, fyL: 12, fyR: -12, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] };
const SPRAWL = { fL: [-64, -128, 12], fR: [-12, -128, 12] };                // B's toes kicked back

// boundary: A on the right hip, elbow inside, the far hand over B's shoulder; B pried up off the chest
const A_HIP = M(NF_A, { base: [0, 10], yaw: 190, pel: [0, 0, 18], pitch: 86, twist: 150, spine: 4, head: 10, hR: FAR_SH, eR: E_IN, hL: OVER_SH, eL: E_UP,
  kL: [-0.2, 0.2, 1], kR: [-0.2, 0.8, 0.6] }, { fL: A_FL, fR: A_FR });
const B_PRIED = D(NF_B, { base: [-36, -64], pel: [0, 0, 32], pitch: 76, head: -22, hR: NEAR_HIP });

export default move({
  id: 'TurnIn', name: 'Turn in', side: 'R', from: 'NEARFALL (A bottom)', to: 'TOP (A bottom)', failTo: 'NEARFALL (A bottom)', actor: 'A',
  // A is the wrestler on the back. Success: criteria until A turns past 45 degrees over the elbow; Fail: walked flat
  // again, inside the criteria to the end
  // (down, measured on the export: the first frame, and in the Fail the last 0.25 to 0.3 s)
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 21]] }, F: { criteria: [[0, 68]] } },
  setup: [
    [0, NF_A, NF_B],
    // a short bump turning into B makes room (the far shoulder comes off the mat) and the right hand slides inside
    [4, D(NF_A, { pel: [0, 0, 18], twist: 172, spine: -8, head: 0, hR: [40, 30, 22], eR: E_IN, hL: [54, -40, 24] }), null, { ease: 'out' }],
    [6, null, D(NF_B, { pel: [0, 0, 31], pitch: 79, head: -24 })],
    [8, M(NF_A, { twist: 172, hR: FAR_SH, eR: E_IN, hL: [54, -38, 22] }, { fL: step(A_FL0, A_FL), fR: A_FR }), null],
    // B sinks the hips to take the room back
    [10, null, D(NF_B, { pel: [1, 0, 28], pitch: 76, head: -26, hyaw: -10 })],
    // the far foot is planted and the hips walk away from B
    [12, M(NF_A, { base: [0, 4], yaw: 184, twist: 172, hR: FAR_SH, eR: E_IN, hL: [56, -36, 22] }, { fL: A_FL, fR: A_FR }), null],
    // B lets the thigh go and takes the near hip to stop it
    [15, null, D(NF_B, { base: [-36, -63], pel: [0, 0, 30], pitch: 77, head: -24, hyaw: -6, hR: NEAR_HIP })],
    [16, M(NF_A, { base: [0, 8], yaw: 187, pel: [0, 0, 17], twist: 162, spine: 0, head: 8, hR: FAR_SH, eR: E_IN, hL: [58, -26, 30], kR: [-0.2, 0.6, 0.8] }, { fL: A_FL, fR: A_FR }), null],
    // boundary: on the right hip, the forearm pries B's chest up
    [20, A_HIP, B_PRIED, { easeA: 'in' }],
  ],
  success: [
    // A turns toward B over the right elbow, the left hand keeps the shoulder up; B's chest is carried off
    [24, D(A_HIP, { base: [-2, 10], yaw: 194, pel: [0, 0, 20], twist: 110, spine: 10, head: 4, hR: [40, 20, 8], eR: [-1, 0.2, 0.1],
                    fL: [-52, -6, 18], fR: [-50, 16, 13], fpL: -30, fpR: -40, fyL: 110, fyR: 100, kL: [0.3, 1, 0.3], kR: [0.4, 1, -0.1] }), null, { ease: 'out' }],
    [25, null, M(NF_B, { base: [-37, -68], pel: [0, 0, 40], pitch: 68, head: -22, hL: HEAD_DOWN([-4, 2, 10]), hR: HIP([2, 4, 14]) }, { fL: B_FL0, fR: B_FR0 })],
    // the knees tuck
    [29, D(A_HIP, { base: [-4, 10], yaw: 198, pel: [0, 0, 24], pitch: 84, twist: 70, spine: 14, head: -4, hR: [40, 6, 8], eR: [-1, 0, 0.1], hL: [44, 24, 20], eL: [-0.6, 0.8, 0.4],
                    fL: [-30, 4, 16], fR: [-26, 14, 12], fpL: -60, fpR: -60, fyL: 60, fyR: 50, kL: [0.7, 0.7, -0.1], kR: [0.7, 0.7, -0.3] }), null],
    // B sprawls: toes back, hips heavy on the shoulders
    [31, null, M(NF_B, { base: [-38, -70], yaw: 88, pel: [0, 0, 46], pitch: 66, head: -26, hL: HEAD_DOWN([-2, 0, 12]), hR: ON_BACK([0, 4, 14]), eR: [-0.4, -0.4, 1] }, SPRAWL)],
    // onto the knees with the hips back over the heels
    [34, M(DOWN_A, { base: [-4, 10], yaw: 204, pel: [0, 0, 36], pitch: 86, twist: 24, spine: 8, head: -14, hR: [38, -14, 9], eR: [-1, -0.3, 0.2], hL: [40, 26, 9], eL: [-0.8, 0.6, 0.2], ...KNEEL },
                   { fL: K_FL, fR: K_FR }), null],
    [37, null, ride(0.12, { base: [-36, -64], yaw: 96, pel: [0, 0, 53], pitch: 64, head: -30, hL: NEAR_ARM([-4, 0, -8]), hR: ON_BACK([2, 10, 17]), eR: [-0.4, -0.4, 1] }, { fL: SPRAWL.fL, fR: step(SPRAWL.fR, B_FR1) })],
    // up on hands and knees facing into B; B covers and starts round behind
    [40, M(DOWN_A, { base: [-23, 1.5], yaw: 206, pel: [0, 0, 43], pitch: 80, spine: 4, head: -28, ...KNEEL }, { fL: K_FL, fR: K_FR, hL: [-66, -46, 8], hR: [-84, -12, 8] }), null],
    [43, null, ride(0.34, { pel: [0, 0, 51], pitch: 64, hL: NEAR_ARM([-3, -2, -6]), hR: WAIST([-2, 12, 8]), eR: [-0.4, -0.4, 1] }, { fL: step(SPRAWL.fL, B_FL1), fR: B_FR1 })],
    [47, M(DOWN_A, { base: [-23, 1], yaw: 200, pel: [0, 0, 42], pitch: 84, head: -22, ...KNEEL }, { fL: [15, -3, 11], fR: [6, 26, 11], hL: [-74, -40, 8], hR: [-84, -12, 8] }), null],
    [49, null, ride(0.56, { pel: [0, 0, 51], pitch: 65, hL: NEAR_ARM([-3, -3, -4]), hR: WAIST([-4, 13, 4]) }, { fL: B_FL1, fR: B_FR1 })],
    [54, M(DOWN_A, { base: [-22, 1], yaw: 193, pel: [0, 0, 43], pitch: 84, head: -26, ...KNEEL }, { fL: [15, -8, 11], fR: [9, 22, 11], hL: [-74, -40, 8], hR: [-85, 4, 8] }), null],
    [55, null, ride(0.78, { pel: [0, 0, 52], pitch: 64, fpR: -65, kR: [0.6, -0.4, -0.7], hL: NEAR_ARM([-3, -2, -6]), hR: WAIST([-6, 13, -2]) }, { fL: step(B_FL1, B_FL2), fR: B_FR1 })],
    [61, M(DOWN_A, { base: [-22, 0.5], yaw: 186, pel: [0, 0, 44], pitch: 84, head: -28, ...KNEEL }, { fL: [14.5, -12, 11], fR: [12, 19, 11], hL: [-81, -30, 8], hR: [-85, 4, 8] }),
         ride(0.92, { pel: [0, 0, 52], pitch: 64, fpR: -60, hL: NEAR_ARM([-3, -2, -9]), hR: WAIST([-7, 13, -5]) }, { fL: B_FL2, fR: step(B_FR1, B_FR2, 7) })],
    [67, M(DOWN_A, { yaw: 182, pel: [-1, 0, 45], pitch: 83, head: -24 }, { fL: [14, -15, 11], fR: [13.5, 17, 11], hL: [-84, -23, 8], hR: [-84, 16, 8] }),
         D(RIDE_B, { pel: [-2, 0, 53], pitch: 61, head: -34, hL: NEAR_ARM([-4, -2, -12]), hR: WAIST([-8, 13, -7]) })],
    [76, DOWN_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    // the crossface: B's left forearm goes across the jaw and turns the head away, the chest drives back across
    [23, null, D(NF_B, { base: [-36, -63], pel: [3, 0, 34], pitch: 76, head: -26, hL: CROSSFACE, hR: NEAR_HIP }), { ease: 'out' }],
    [25, D(A_HIP, { twist: 152, head: -6, hyaw: 34, hL: [58, -20, 34], eL: null }), null],
    [29, null, D(NF_B, { base: [-36, -62], pel: [5, 0, 34], pitch: 76, head: -28, hL: CROSSFACE, hR: NEAR_HIP })],
    // the elbow is squeezed out and the hips are walked flat
    [31, M(A_HIP, { base: [0, 7], yaw: 187, pel: [0, 0, 17], twist: 164, spine: 0, head: -8, hyaw: 40, hR: [46, 34, 22], eR: [-0.4, 1, -0.3], hL: [56, -30, 30], eL: null }, { fL: A_FL, fR: A_FR }), null],
    [36, null, D(NF_B, { pel: [4, 0, 32], pitch: 76, head: -26, hL: CROSSFACE, hR: NEAR_HIP })],
    [38, M(NF_A, { base: [0, 3], yaw: 183, twist: 176, spine: -4, head: -4, hyaw: 36, hR: [50, 36, 24], hL: ON_WRIST }, { fL: A_FL, fR: A_FR }), null],
    [44, M(NF_A, { base: [0, 1], yaw: 181, pel: [0, 0, 15], twist: 170, spine: -2, head: 0, hyaw: 28, hL: ON_WRIST }, { fL: A_FL, fR: A_FR }),
         D(NF_B, { pel: [2, 0, 29], pitch: 76, head: -26, hL: CROSSFACE, hR: THIGH([12, 9, 6]) })],
    // B slides the arm back round the head; A keeps turning in against it, his far foot walks back out, and he is flat only at the end
    [50, M(NF_A, { pel: [0, 0, 17], twist: 167, spine: -8, head: -4, hyaw: 16, hL: [54, -40, 26] }, { fL: step(A_FL, A_FL0, 6), fR: A_FR }), null],
    [52, null, D(NF_B, { pel: [1, 0, 29], pitch: 77, head: -26, hL: NECK([-6, 6, 2]), hR: THIGH([12, 10, 5]) })],
    [56, D(NF_A, { pel: [0, 0, 16], twist: 171, spine: -6, head: 2, hyaw: 6 }), null],
    [60, null, D(NF_B, { pel: [1, 0, 30], pitch: 78, head: -28, hL: NECK([-6, 7, 0]), hR: THIGH([12, 10, 5]) })],
    [62, D(NF_A, { pel: [0, 0, 15], spine: -2, head: 8 }), null],
    [68, NF_A, NF_B, { ease: 'out' }],
  ],
  marks: { setup: [[8, 'Grip', 'event']], success: [[34, 'Break'], [40, 'Knees'], [61, 'Covered']], defense: [[23, 'Crossface'], [44, 'Exposure']] },
});
