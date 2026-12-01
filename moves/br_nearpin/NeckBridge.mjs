// Neck bridge (no side), performed by the wrestler on the back (A). From the near fall A frames under B's armpit and
// against the jaw, walks the heels in under the knees and loads the neck.
// Success: A bridges high on the crown of the head and the feet, B is carried up on the arch; A turns through toward B
// over the near shoulder onto the stomach, pulls the knees under and builds the base. B keeps the chest on him, runs the
// feet round behind and takes the ride (TOP, A underneath).
// Defense: B rides the bridge out on the toes with the hips high and wide, blocks the turn with the chest, then sinks
// the hips; the arch gives way and A is flat again (NEARFALL, A on the back).
import { move, D, O } from '../../tools/dsl.mjs';
import { NF_A, NF_B, DOWN_A, RIDE_B, BR_B, TURN_A, M, step, LEGS, ride, A_HEELS, KNEES,
  B_FL0, B_FR0, B_FL1, B_FR1, B_FL2, B_FR2, NECK, HIP, WAIST, NEAR_ARM } from './poses.mjs';

const ARMPIT = O('upperarm_l', [4, -20, -9], { name: 'Right hand under the armpit' });
const JAW = O('neck_01', [-2, 8, -8], { name: 'Left hand on the jaw' });
const FRAME = { hR: ARMPIT, eR: [0.2, 1, -0.3], hL: JAW };
const TIGHT = { hL: [46, 24, 9], eL: [-1, 0.5, 0.2], hR: [46, -24, 9], eR: [-1, -0.5, 0.2] };
const POSTED = { hL: [62, 22, 8], hR: [62, -22, 8], eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1] };
const WIDE = { fL: [-68, -122, 12], fR: [-4, -122, 12] };                     // B's toes spread to ride the bridge

// A loaded for the bridge (boundary): heels under the knees, crown of the head driving into the mat, hips just leaving it
const A_LOAD = D(NF_A, { pel: [0, 0, 22], pitch: 86, twist: 176, spine: -18, head: -22, ...A_HEELS, ...FRAME });
// the neck bridge: crown of the head and both feet on the mat, hips at 45 cm, shoulders off the mat.
// (The game's BRIDGE_B lifts the whole trunk with the head 30 cm in the air; this pose is pitched over so the head carries it.)
const A_ARCH = D(NF_A, { pel: [0, 0, 45], pitch: 90, twist: 174, spine: -30, head: -36, ...A_HEELS, ...FRAME });
// B carried on the arch: on the toes, hips high, chest still across
const B_UP = D(BR_B, { pel: [-4, 0, 43], pitch: 70, head: -30, hL: NECK([-4, 6, 8]) });

export default move({
  id: 'NeckBridge', name: 'Neck bridge', from: 'NEARFALL (A bottom)', to: 'TOP (A bottom)', failTo: 'NEARFALL (A bottom)', actor: 'A',
  // A is the wrestler on the back. Success: criteria until A turns through past 45 degrees; Fail: the bridge is ridden out
  // and A stays inside the criteria to the end
  // (down, measured on the export: the first frame, the load of the bridge, and in the Fail the last 0.25 to 0.3 s)
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 30]] }, F: { criteria: [[0, 72]] } },
  setup: [
    [0, NF_A, NF_B],
    // A turns a little away at once (the near shoulder comes off the mat into the frame), gets the near hand under the armpit
    // and walks the left heel in
    [4, D(NF_A, { twist: 187, head: 0, hR: ARMPIT, eR: FRAME.eR, hL: [50, -36, 24], fL: [-39, -21, 20] }), null, { ease: 'out' }],
    // B feels the frame: hips low, chest heavy
    [6, null, D(NF_B, { pel: [1, 0, 28], pitch: 77, head: -26 })],
    [8, D(NF_A, { twist: 188, spine: -6, head: -4, ...FRAME, fL: A_HEELS.fL, fR: [-39, 21, 20] }), null],
    // the hand on the jaw turns B's head away
    [11, null, D(NF_B, { pel: [2, 0, 27], pitch: 75, head: -24, hyaw: 16 })],
    // both heels under the knees, the chin tucks and the hips sink before the drive
    [12, D(NF_A, { pel: [0, 0, 15], twist: 186, spine: -2, head: 10, ...FRAME, ...A_HEELS }), null],
    [16, D(NF_A, { pel: [0, 0, 17], pitch: 87, twist: 182, spine: -10, head: -10, ...FRAME, ...A_HEELS }), null],
    [17, null, D(NF_B, { pel: [2, 0, 30], pitch: 77, head: -26, hyaw: 12 })],
    // boundary: the head goes back, the hips leave the mat
    [20, A_LOAD, D(NF_B, { pel: [1, 0, 33], pitch: 77, head: -26, hyaw: 8 }), { easeA: 'in' }],
  ],
  success: [
    // the high bridge: neck and feet, B is carried up on the chest
    [24, A_ARCH, B_UP, { ease: 'out' }],
    // he drives up on the toes and the crown and starts the hips over; B is still on top of the arch
    [27, D(A_ARCH, { pel: [0, 0, 46], twist: 164, spine: -28, head: -32 }), D(B_UP, { pel: [-3, 0, 44], pitch: 70, head: -28 })],
    // A turns through toward B over the near shoulder; the near elbow tucks, the far hand reaches over for the mat
    [31, D(A_ARCH, { base: [-5, 0], pel: [0, 0, 34], pitch: 92, twist: 128, spine: -18, head: -14, hR: [40, 6, 22], eR: [-1, 0.3, -0.2], hL: [64, 8, 30],
                     fL: [-39, -22, 14], fR: [-39, 22, 14], fyL: 165, fyR: 150, kL: [-0.1, 0.2, 1], kR: [0, 0.8, 0.7] }), null],
    [32, null, ride(0.12, { pel: [0, 0, 41], pitch: 71, head: -30, hL: NECK([-6, 4, 8]), hR: HIP([0, 2, 14]) }, { fL: B_FL0, fR: step(B_FR0, B_FR1) })],
    [35, D(TURN_A, { pel: [0, 0, 21], head: -4, hR: [46, 12, 8], eR: [-1, 0.2, 0], hL: [56, 22, 12], ...LEGS.side }), null],
    [37, null, ride(0.3, { pel: [0, 0, 38], pitch: 74, hL: NECK([-4, 4, 10]), hR: HIP([2, 6, 16]) }, { fL: step(B_FL0, B_FL1), fR: B_FR1 })],
    // belly down under B, elbows in
    [40, D(TURN_A, { base: [-17, 0], pel: [0, 0, 19], pitch: 87, twist: 50, spine: 2, head: -10, hR: [50, -4, 9], eR: [-1, -0.2, 0.1], hL: [54, 28, 9], eL: [-0.6, 1, 0.2],
                     fL: [-66, 2, 18], fyL: 70, fpL: -55, kL: [0.3, 0.9, -0.1], fR: [-68, -22, 13], fyR: 50, fpR: -60, kR: [0.3, 1, -0.2] }), null],
    [42, null, ride(0.45, { pel: [0, 0, 35], pitch: 76, hL: NECK([0, -6, 10]), hR: HIP([0, 10, 12]) }, { fL: B_FL1, fR: B_FR1 })],
    [46, D(DOWN_A, { base: [-21, 0], pel: [0, 0, 18], pitch: 88, twist: 12, spine: -4, head: -14, ...TIGHT, ...KNEES[0] }), null],
    [48, null, ride(0.62, { pel: [0, 0, 37], pitch: 74, hL: NEAR_ARM([-2, -4, 4]), hR: WAIST([-4, 14, 2]) }, { fL: step(B_FL1, B_FL2), fR: B_FR1 })],
    // the knees come under one after the other and the hips rise with B on them
    [53, D(DOWN_A, { pel: [0, 0, 33], pitch: 90, roll: 8, spine: -2, head: -20, hL: [50, 24, 8], eL: [-0.8, 0.6, 0.2], hR: [56, -24, 8], eR: [-0.6, -0.6, 0.1], ...KNEES[1] }),
         ride(0.8, { pel: [0, 0, 45], pitch: 70, fpR: -65, kR: [0.6, -0.4, -0.7], hL: NEAR_ARM([-2, -4, 2]), hR: WAIST([-6, 13, -2]) }, { fL: B_FL2, fR: B_FR1 })],
    [59, null, ride(0.92, { pel: [0, 0, 48], pitch: 67, fpR: -60, hL: NEAR_ARM([-3, -3, -4]), hR: WAIST([-7, 13, -4]) }, { fL: B_FL2, fR: step(B_FR1, B_FR2, 7) })],
    [61, D(DOWN_A, { pel: [0, 0, 39], pitch: 88, roll: -4, head: -24, ...POSTED, ...KNEES[2] }), null],
    [65, null, D(RIDE_B, { pel: [0, 0, 51], pitch: 65, hL: NEAR_ARM([-3, -2, -8]), hR: WAIST([-7, 13, -6]) })],
    // settle: A sits the hips back under him, B tightens the waist and the arm
    [69, D(DOWN_A, { pel: [-1, 0, 44], pitch: 82, head: -22, ...POSTED, ...KNEES[3] }), null],
    [72, null, D(RIDE_B, { pel: [-2, 0, 53], pitch: 60, head: -34, hL: NEAR_ARM([-4, -2, -12]), hR: WAIST([-8, 13, -7]) })],
    [78, DOWN_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    // A bridges; B goes up with it on the toes, hips high and wide, and keeps the chest across
    [24, D(A_ARCH, { pel: [0, 0, 43], twist: 168 }), M(B_UP, { pel: [-2, 0, 42], pitch: 69 }, WIDE), { ease: 'out' }],
    // the turn is blocked by the chest: B drives across and leans on the high shoulder
    [30, D(A_ARCH, { pel: [0, 0, 41], twist: 160, spine: -28, head: -30 }), M(B_UP, { pel: [3, 0, 42], pitch: 71, head: -26 }, WIDE)],
    // B sinks the hips, the arch is pressed down
    [37, D(A_ARCH, { pel: [0, 0, 33], pitch: 88, twist: 166, spine: -24, head: -28 }), M(B_UP, { pel: [4, 0, 37], pitch: 73, head: -26 }, WIDE)],
    [44, D(NF_A, { pel: [0, 0, 24], pitch: 88, twist: 174, spine: -16, head: -22, hR: ARMPIT, eR: FRAME.eR, hL: [54, -34, 30], ...A_HEELS }),
         M(NF_B, { pel: [4, 0, 33], pitch: 76, head: -24, hL: NECK([-5, 7, 3]) }, WIDE), { ease: 'in' }],
    [51, D(NF_A, { pel: [0, 0, 15], twist: 172, spine: 0, head: 8, hR: ARMPIT, eR: FRAME.eR, hL: [52, -40, 22], fL: [-38, -22, 14], fR: [-37, 22, 14] }),
         M(NF_B, { pel: [3, 0, 29], pitch: 76, head: -24, hL: NECK([-6, 8, 0]) }, WIDE), { ease: 'out' }],
    // A keeps turning into B and bucks once more; B walks the toes back in and settles the hold, and A is flat only at the end
    [55, D(NF_A, { pel: [0, 0, 17], twist: 166, spine: -4, head: 2, hR: ARMPIT, eR: FRAME.eR, hL: [54, -38, 26], fL: [-38, -22, 14], fR: [-37, 22, 14] }), null],
    [56, null, M(NF_B, { pel: [2, 0, 29], pitch: 76, head: -26, hL: NECK([-6, 8, 0]) }, { fL: step(WIDE.fL, B_FL0, 6), fR: WIDE.fR })],
    [59, D(NF_A, { pel: [0, 0, 18], pitch: 87, twist: 168, spine: -10, head: -10, hR: [52, 34, 28], hL: [54, -42, 24], fL: [-41, -21, 14], fR: [-40, 22, 14] }), null],
    [61, null, M(NF_B, { pel: [1, 0, 32], pitch: 77, head: -26, hL: NECK([-6, 8, 0]) }, { fL: B_FL0, fR: step(WIDE.fR, B_FR0, 6) })],
    [66, D(NF_A, { pel: [0, 0, 15], spine: -2, head: 8 }), M(NF_B, { pel: [1, 0, 29], pitch: 77, head: -28, hL: NECK([-6, 7, -1]) }, { fL: B_FL0, fR: B_FR0 })],
    [72, NF_A, NF_B, { ease: 'out' }],
  ],
  marks: { success: [[24, 'Bridge'], [40, 'Break'], [61, 'Base']], defense: [[24, 'Bridge'], [30, 'Ride'], [51, 'Exposure']] },
});
