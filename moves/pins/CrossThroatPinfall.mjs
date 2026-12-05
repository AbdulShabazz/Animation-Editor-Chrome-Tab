// Cross throat to pinfall (right), a legal pressing hold, not a choke: A crawls up, slides the right forearm under B's
// jaw line toward the far shoulder and takes the near hip with the left hand; B tucks the chin and fights the wrist.
// A levers head and far shoulder back, lifts the hip, runs the feet round as B goes over and holds the fall.
// Defense: B keeps the chin tucked so there is no lever, bridges up off the far hand and turns the hips back down.
// Calmed 2026-12-03: no bridge on the back and no extra settle key before the fall in the Success, no head bob of B in
// the setup (see CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { KA, KB, PA, PB, PIN_A, PIN_B, BRIDGE_A } from '../../tools/poses_base.mjs';
import { M, mix, step, KA_FL, KA_FR, PA_FL, PA_FR, LEGS } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

// the wrist rides round the jaw line as the chest turns (pair-space offsets from the neck)
const THROAT = off => O('neck_01', off, { name: 'Right forearm under the jaw line' });
const NEAR_HIP = O('pelvis', [6, 13, 3], { name: 'Left hand lifting the near hip' });
const TOP_HIP = O('pelvis', [4, -4, 14], { name: 'Right hand over the top hip' });
// A's toes after crawling up beside the shoulders, and the plants of the run round
const C_FL = [-34, 60, 12], C_FR = [-48, 24, 12], R_FR = [-22, 70, 12], R_FL = [26, 106, 12];

const A0 = M(KA, { base: [13, 20], pel: [0, 0, 36], pitch: 78, spine: 10, head: -30, hR: THROAT([6, -6, -7]), hL: NEAR_HIP, eR: [0.6, 0.6, -0.5], kR: [0.3, 1, 0.1] }, { fL: C_FL, fR: C_FR });
const PUSH = O('upperarm_l', [0, 4, 6], { name: 'Left hand driving the near shoulder over' });
const A3 = D(A0, { base: [13, 31], yaw: -20, pel: [0, 0, 40], pitch: 76, head: -24, hR: THROAT([6, 7, -8]), hL: PUSH });
const AB = D(BRIDGE_A, { hL: PA.hL, hR: TOP_HIP });
// NEARFALL's grips a hair off the hold's own offsets on the keys before the last, so that the last key seats them afresh and
// the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01)
const NEAR_NECK = O('neck_01', [6, -8, -1], { name: PA.hL.name }), NEAR_LEG = O('thigh_r', [-12, -10, 7], { name: PA.hR.name });
const TIGHT = { hL: [40, 22, 9], eL: [-1, 0.3, 0.2], hR: [40, -22, 9], eR: [-1, -0.3, 0.2] };
const WIDE = { fL: [-73, 28, 12], fR: [-73, -28, 12] };
// B at the boundary: chin tucked, near elbow in, far hand on the wrist under the jaw, legs spread
const B0 = D(KB, { twist: 4, spine: -8, head: 8, hyaw: -8, hL: [42, 24, 10], eL: [-1, 0.4, 0.2], hR: [60, -13, 10], eR: [-0.5, -1, 0.8], ...WIDE });

export default liftToes(move({
  id: 'CrossThroatPinfall', name: 'Cross throat to pinfall', side: 'R', from: 'BROKEN', to: 'NEARFALL', failTo: 'BROKEN', actor: 'A',
  setup: [
    [0, KA, KB],
    // A crawls up beside the shoulders; the right hand leaves the far shoulder and comes round the front of the head
    [4, M(KA, { base: [4, 18], pel: [0, 0, 38], hR: O('neck_01', [0, -6, 8]) }, { fL: KA_FL, fR: step(KA_FR, C_FR, 7) }), null, { ease: 'out' }],
    // B tucks the chin and pulls both elbows in
    [6, null, D(KB, { head: 14, ...TIGHT, fL: [-74, 24, 12], fR: [-74, -24, 12] })],
    [9, M(KA, { base: [10, 19], pel: [0, 0, 37], pitch: 78, hR: THROAT([6, -6, -7]), eR: [0.6, 0.6, -0.5], kR: [0.3, 1, 0.1] }, { fL: step(KA_FL, C_FL, 7), fR: C_FR }), null],
    // boundary: forearm under the jaw line, left hand on the near hip, the chin is just starting to come up
    [13, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the lever: head and far shoulder go back, the chest turns before the hips
    [17, D(A0, { base: [13, 21], pel: [0, 0, 38], pitch: 76, head: -26, hR: THROAT([6, -1, -10]) }), null, { ease: 'out' }],
    [18, null, D(KB, { base: [21, 0], twist: 12, stw: 22, spine: -16, head: -36, hyaw: -28, hL: [58, 12, 16], eL: [0.2, 0.6, -1], hR: [58, -32, 9], eR: [-0.4, -1, 0.1], ...WIDE })],
    // the near hip is lifted and the hips follow the shoulders
    [21, D(A0, { base: [13, 25], yaw: -15, pel: [0, 0, 39], pitch: 76, head: -24, hR: THROAT([6, 3, -10]), hL: O('pelvis', [6, 11, 8], { name: 'Left hand lifting the near hip' }) }), null],
    [22, null, D(KB, { base: [19, 0], pel: [0, 0, 17], pitch: 86, twist: 38, stw: 14, spine: -12, head: -38, hyaw: -30, hL: [62, 10, 18], eL: [0.2, 0.6, -1], hR: [56, -34, 9], eR: [-0.6, -1, 0.3], ...LEGS.tilt })],
    [26, A3, null],
    // on the side: the top leg reaches back for the mat, the top hand pulls at the forearm
    [27, null, D(KB, { base: [15, 0], pel: [0, 0, 19], pitch: 84, twist: 70, stw: 8, spine: -6, head: -34, hyaw: -24, hL: [60, 14, 22], eL: [0.3, 1, -0.4], hR: [36, -4, 7], eR: [-1, 0, 0.4],
                    ...LEGS.tilt, fL: [-66, -4, 18], fyL: 75, fpL: -50, kL: [0.3, 0.9, 0] })],
    // A runs the feet out to the side; the left arm goes around the head, then the right hand takes the top hip
    [29, M(mix(A3, AB, 0.2), { hR: TOP_HIP, eR: null }, { fL: C_FL, fR: step(C_FR, R_FR) }), null],
    [32, M(mix(A3, AB, 0.45), { hL: NEAR_NECK, hR: TOP_HIP, eR: null }, { fL: step(C_FL, R_FL), fR: R_FR }),
         D(KB, { base: [9, 0], pel: [0, 0, 19], pitch: 84, twist: 112, spine: 0, head: -20, hyaw: -10, hL: [48, -26, 28], eL: [-0.4, -1, 0.4], hR: [38, 22, 12], eR: [-1, 0.5, 0.4], ...LEGS.side })],
    [35, M(mix(A3, AB, 0.7), { hL: NEAR_NECK, hR: TOP_HIP, eR: null }, { fL: R_FL, fR: step(R_FR, PA_FR) }), null],
    [37, null, D(KB, { base: [4, 0], pel: [0, 0, 17], pitch: 85, twist: 150, spine: -4, head: -8, hyaw: 0, hL: [44, -38, 16], eL: [-0.4, -1, 0], hR: [44, 30, 18], eR: [-1, 0.6, 0.2], ...LEGS.over })],
    [38, M(mix(A3, AB, 0.9), { hL: NEAR_NECK, hR: TOP_HIP, eR: null }, { fL: step(R_FL, PA_FL), fR: PA_FR }), null],
    // the back comes down; A plants the left foot and settles chest to chest
    [43, D(PA, { pel: [2, 0, 32], pitch: 80, head: -24, hL: NEAR_NECK, hR: NEAR_LEG }), null],
    // the fall: chest on chest, both shoulders down; then A eases off into the near-fall ride, where Near-Pin goes on (the
    // last key is the game's NEARFALL since 2026-12-01; it was PIN_A / PIN_B, 9 cm and 3 cm off at the pelvis)
    [48, D(PIN_A, { hL: NEAR_NECK, hR: NEAR_LEG }), null, { ease: 'out' }],
    [49, null, PIN_B, { easeB: 'in' }],
    [62, PA, PB, { ease: 'inout' }],
  ],
  defense: [
    // the chin stays down: the forearm slides up the face instead of lifting the head; B gets the far hand under him
    [17, D(A0, { base: [14, 19], pel: [0, 0, 40], pitch: 75, head: -26, hR: THROAT([8, -3, -4]) }), null, { ease: 'out' }],
    [18, null, D(KB, { base: [21, 0], twist: 10, stw: 8, spine: 4, head: 24, hyaw: -10, hL: [44, 24, 10], eL: [-1, 0.4, 0.2], hR: [56, -28, 9], eR: [-0.5, -1, 0.2], ...WIDE })],
    // A lifts the hip anyway; B bridges up on the far hand and the toes with the hips high
    [22, D(A0, { base: [15, 21], yaw: -14, pel: [0, 0, 44], pitch: 72, head: -24, hR: THROAT([8, -2, 2]) }),
         D(KB, { base: [21, 0], pel: [0, 0, 25], pitch: 84, twist: 34, stw: 4, spine: -4, head: 20, hyaw: -6, hL: [48, 26, 10], eL: [-0.8, 0.8, 0.3], hR: [54, -32, 9], eR: [-0.3, -1, 0.2],
                 fL: [-66, 26, 12], fR: [-60, -34, 12], kL: [0.3, 0.5, -0.8], kR: [0.5, -0.8, -0.6] })],
    // the hips turn back down under A; the arm comes off over the back of the head
    [27, D(A0, { base: [13, 20], yaw: -13, pel: [0, 0, 46], pitch: 70, head: -28, hL: KA.hL, hR: KA.hR, eR: null }),
         D(KB, { pel: [0, 0, 30], pitch: 82, twist: 8, spine: -6, head: 6, hL: [56, 28, 9], eL: [-0.6, 1, 0.2], hR: [58, -30, 9], eR: [-0.5, -1, 0.2],
                 fL: [-62, 26, 12], fR: [-58, -30, 12], kL: [0.4, 0.4, -0.8], kR: [0.5, -0.6, -0.7] })],
    // A drops the weight back on the hips and slides down to the ride
    [31, M(mix(A0, KA, 0.4), { pel: [0, 0, 40], hL: KA.hL, hR: KA.hR, eR: null }, { fL: C_FL, fR: step(C_FR, KA_FR, 7) }), null],
    [33, null, D(KB, { pel: [0, 0, 19], head: -8, hL: [58, 30, 9], hR: [60, -30, 9], fL: [-72, 22, 12], fR: [-70, -24, 12] })],
    // (2026-12-04: the left foot is planted on 35 and the right knee points as on the last key; the foot landed on the last
    // frame and the knee swung 5 cm in the last 3)
    [35, M(mix(A0, KA, 0.75), { hL: KA.hL, hR: KA.hR, eR: null, kR: KA.kR }, { fL: KA_FL, fR: KA_FR }), null],
    [40, KA, KB, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[17, 'Lever'], [41, 'Back'], [48, 'Fall']], defense: [[18, 'Chin tucked'], [22, 'Bridge']] },
}));
