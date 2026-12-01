// Technical fall (TF), no side. A holds the back points in the near fall ('Exposure'); B walks the heels in, bridges and
// fights up onto the right side toward A, pushing at the far shoulder; A sprawls the hips back, stays chest on the high
// shoulder and presses him back toward the mat. The whistle ends the match on points ('Whistle'). A lets go and sits
// back on the heels; B rolls to the right hip, props on the elbow and sits up (TECH_END).
import { single, D, O } from '../../tools/dsl.mjs';
import { PA, PB, M, step, LEGS, PA_FL, PA_FR, B_HEELS, TECH_END, dir } from './poses.mjs';

const [TE_A, TE_B] = TECH_END;
const PUSH_SH = O('upperarm_l', [4, -6, 4], { name: 'Left hand pushing the far shoulder' });
const TOP_HIP = O('pelvis', [-4, -4, 14], { name: 'Right hand over the top hip' });
const HIP_PUSH = O('pelvis', [4, -12, -5], { name: 'Right hand pushing the hip' });
const NK = off => O('neck_01', off, { name: 'Left arm around the head' });   // re-placed as B's neck turns under it
const BACK_FL = [62, 126, 12], BACK_FR = [10, 126, 12];                         // A's toes after the sprawl
// B on the right side, belly toward A: as far as he gets
const B_SIDE = D(PB, { base: [4, 0], pel: [0, 0, 22], pitch: 88, twist: 128, spine: -4, head: -10, hL: PUSH_SH, hR: [58, 30, 8], ...LEGS.over });
const A_STUFF = M(PA, { base: [38, 64], pel: [-3, 0, 37], pitch: 72, head: -24, hL: NK([6, -9, 4]), hR: TOP_HIP }, { fL: BACK_FL, fR: BACK_FR });
// B's seat on the way up (pair-space mat points for hands and feet)
const seat = (o, mat) => M(D(TE_B, o), {}, mat);

export default single({
  id: 'TechFall', name: 'Technical fall', from: 'NEARFALL', to: 'TECH_END',
  // near-fall criteria (measured: B's chest at 45 degrees or less to the mat) until B gets onto the side, and again from
  // when he is pressed back until he rolls away after the whistle
  count: { criteria: [[0, 24], [37, 47]], down: 'auto' },    // down, measured on the export: the first frame only
  keys: [
    [0, PA, PB],
    // the back points are held: A settles, B turns into him at once (a shoulder off the mat) and walks the heels in
    [4, null, D(PB, { twist: 168, head: 0, hR: HIP_PUSH, fL: [-39, -21, 20] }), { ease: 'out' }],
    [5, D(PA, { pel: [2, 0, 27], pitch: 76, head: -26 }), null],
    [8, null, D(PB, { pel: [0, 0, 15], twist: 170, spine: -2, head: 8, hR: HIP_PUSH, fL: B_HEELS.fL, fR: [-41, 22, 20] })],
    [12, D(PA, { pel: [2, 0, 29], pitch: 76, head: -28, hyaw: -8 }), D(PB, { pel: [0, 0, 18], pitch: 87, twist: 166, spine: -10, head: -14, hR: HIP_PUSH, ...B_HEELS })],
    // B bridges and turns in toward A
    [17, D(PA, { pel: [-2, 0, 37], pitch: 72, head: -28 }), D(PB, { pel: [0, 0, 28], pitch: 88, twist: 152, roll: -4, spine: -20, head: -24, ...B_HEELS, hL: [52, -30, 36], hR: HIP_PUSH }), { ease: 'out' }],
    // he fights up onto the side; A sprawls the hips back and keeps the chest on the high shoulder
    [23, M(A_STUFF, { pel: [-4, 0, 39], pitch: 71, hL: NK([6, -8, 2]) }, { fL: BACK_FL, fR: step(PA_FR, BACK_FR, 6) }), D(B_SIDE, { pel: [0, 0, 23], twist: 136, hL: [56, -20, 40] })],
    [29, A_STUFF, D(B_SIDE, { twist: 120, head: -8 })],
    // pressed back toward the mat
    [35, M(A_STUFF, { pel: [1, 0, 35], pitch: 74, head: -22, hL: NK([6, -8, 2]) }, { fL: BACK_FL, fR: BACK_FR }), D(B_SIDE, { twist: 132, spine: -8, head: -10 })],
    [40, M(A_STUFF, { pel: [3, 0, 33], pitch: 76, head: -28, hL: NK([6, -8, 0]) }, { fL: BACK_FL, fR: BACK_FR }), D(B_SIDE, { base: [3, 0], pel: [0, 0, 20], twist: 146, spine: -6, head: -4 })],
    // the whistle: A looks up and lets go
    [44, M(A_STUFF, { pel: [2, 0, 33], pitch: 75, head: -38, hL: NK([6, -8, -1]) }, { fL: BACK_FL, fR: BACK_FR }), D(B_SIDE, { base: [3, 0], pel: [0, 0, 19], twist: 150, spine: -2, head: 2, hL: [54, -30, 30] })],
    [47, M(A_STUFF, { pel: [0, 0, 35], pitch: 72, head: -36 }, { fL: BACK_FL, fR: BACK_FR, hL: [80, 6, 16], hR: [2, 24, 30] }), null],
    [49, null, D(B_SIDE, { base: [3, 1], pel: [0, 0, 20], twist: 126, spine: 4, head: 6, hL: [50, 10, 26] })],
    [50, M(PA, { base: [36, 68], pel: [0, 0, 38], pitch: 60, spine: 14, head: -32, hL: [36, 18, 30], hR: [34, -18, 30] }, { fL: BACK_FL, fR: BACK_FR }), null],
    // A sits back; B rolls to the hip and props on the elbow
    [56, M(TE_A, { base: [36, 86], pel: [0, 0, 44], pitch: 36, spine: 18, head: -26, hL: [26, 17, 40], hR: [26, -17, 40] }, { fL: BACK_FL, fR: BACK_FR }), null],
    [58, null, seat({ base: [2, 2], yaw: 172, pel: [0, 0, 17], pitch: -56, twist: -38, roll: 0, spine: 16, head: 10, fpL: -10, fyL: 8, fyR: -8, kL: dir(172, [-0.4, 0, 1]), kR: dir(172, [-0.2, 0.9, 0.4]) },
                     { fL: [-48, -12, 14], fR: [-46, 18, 12], hR: [36, 36, 7], hL: [16, 6, 36] })],
    [64, M(TE_A, { base: [36, 102], pel: [0, 0, 36], pitch: 20, spine: 20, head: -20, hL: [8, 15, 38], hR: [8, -15, 38] }, { fL: BACK_FL, fR: step(BACK_FR, PA_FR, 5) }), null],
    [67, null, seat({ yaw: 165, pel: [0, 0, 18], pitch: -26, twist: -14, roll: 14, spine: 28, head: 0, kL: dir(165, [-0.5, -0.2, 1]), kR: dir(165, [-0.3, 0.9, 0.1]) },
                     { fL: [-44, -14, 14], fR: [-40, 20, 11], hR: [24, 34, 7], hL: [-10, -8, 44] })],
    [72, M(TE_A, { pel: [0, 0, 34], pitch: 16, head: -18 }, { fL: step(BACK_FL, PA_FL, 5), fR: PA_FR }), null],
    [76, null, seat({ pitch: -6, roll: 12, spine: 30, head: -2 }, { fL: [-44, -14, 14], fR: [-36, 22, 10], hR: [-4, 36, 16], hL: [-22, -12, 50] })],
    [84, TE_A, TE_B, { ease: 'out' }],
  ],
  marks: [[5, 'Exposure', 'event'], [17, 'Bridge', 'event'], [44, 'Whistle', 'event'], [50, 'Release', 'event']],
});
