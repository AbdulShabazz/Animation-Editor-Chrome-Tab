// High leg back: A, on the bottom, builds up to a tripod (both hands posted, right foot stepped up under the hips)
// while B drops behind and takes the left ankle in both hands. A kicks the held leg straight back and away through the
// grip; B's hands are torn off and B is rocked back onto the heels while A steps the kicked leg down where it will stay,
// turns to the left over it and steps the right foot back: three steps.
// Defense: B keeps the ankle, stands up into it, lifts it to hip height and drives A forward flat (broken down).
// Calmed 2026-12-03 (every beat is the technique; the kicked leg lands on its place of neutral in line with the posted
// foot, so the turn takes one step of the right foot instead of two steps and a shuffle; B's left foot lands once;
// see CALM of tools/dsl.mjs).
// Calmed again 2026-12-03 (B's knees land once behind A and stay there until he comes up, instead of sliding in two
// small steps as he pulls the ankle in and rocks back: his steps are the drop back and the rise, two).
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { TOPX_A, TOPX_B, BRKX_A, BRKX_B, G } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const HL = [-78, -20, 8], HR = [-78, 20, 8];               // A's posted hands (pair space; A faces -x, so the left hand is at -y)
const RF = [-30, 18, 14];                                  // A's right foot stepped up under the hips
const LF = [-54, 17, 14];                                  // A's left foot on its place of NEUTRAL (NA), where the kicked leg lands
const ANKLE = O('foot_l', [2, -3, 3], { name: 'Left hand on the ankle' });
const SHIN = O('foot_l', [-6, 3, 8], { name: 'Right hand on the shin' });
const UP = { fpR: 0, fyR: -8, kR: [0.9, -0.2, 0.4] };       // right foot flat, knee up under the chest
const BK = { fL: [-34, 16, 11], fR: [-34, -16, 11], fpL: -75, fpR: -75, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] };   // B on both knees
const BKW = { fL: [74, -69, 11], fR: [88, -40, 11] };      // where B's knees land behind A and stay until he comes up (pair space)
const BKW5 = { fL: [62.4, -66, 11], fR: [82.3, -38.1, 11] }; // the knees a little short of it on frame 5: they slide on into it, no overshoot

export default liftToes(move({
  id: 'HighLegBack', name: 'High leg back', side: 'R', from: 'TOP (A bottom)', to: 'NEUTRAL', failTo: 'BROKEN (A bottom)', actor: 'A',
  setup: [
    [0, TOPX_A, TOPX_B],
    // A pushes up off the hands; B lets the waist go and drops back to the left ankle
    [4, G(TOPX_A, { base: [-24, 1], pel: [0, 0, 48], pitch: 84, spine: 0, head: -24 }, { fL: [14, -16, 11], fR: [14, 16, 11], hL: [-82, -22, 8], hR: [-82, 22, 8] }), null, { ease: 'out' }],
    // (start, 2026-12-04: B starts slower from rest and makes it up by this key; his knees left frame 0 at up to 8 cm a frame)
    [5, null, G(TOPX_B, { base: [42, -41], yaw: 156, pel: [0, 0, 46], pitch: 66, spine: 16, head: -30, hL: ANKLE, hR: [44, -14, 30], ...BK }, BKW5), { ease: [0.45, 0, 0.65, 0.6] }],
    // the right foot steps up: tripod; B has the ankle in both hands and pulls it in
    [9, G(TOPX_A, { base: [-28, 3], pel: [0, 0, 56], pitch: 98, spine: 6, head: -30, ...UP, fpL: -60 }, { fL: [14, -16, 12], fR: RF, hL: HL, hR: HR }), null],
    [11, null, G(TOPX_B, { base: [50, -40], yaw: 155, pel: [0, 0, 40], pitch: 70, spine: 14, head: -26, hL: ANKLE, hR: SHIN, ...BK }, BKW)],
    // boundary: hips high over the posted foot, the held leg bent and loaded; B starts to lift
    [14, G(TOPX_A, { base: [-30, 4], pel: [0, 0, 62], pitch: 106, spine: 10, head: -34, ...UP, fpL: -40, kL: [0.9, 0.1, -0.5] }, { fL: [18, -16, 22], fR: RF, hL: HL, hR: HR }),
         G(TOPX_B, { base: [48, -38], yaw: 156, pel: [0, 0, 44], pitch: 64, spine: 14, head: -28, hL: ANKLE, hR: SHIN, ...BK }, BKW), { easeA: 'in' }],
  ],
  success: [
    // the kick: the leg goes straight back and out past B's shoulder, the hands are torn off the ankle
    [18, G(TOPX_A, { base: [-36, 4], pel: [0, 0, 62], pitch: 104, spine: 8, head: -30, ...UP, fpL: -30, kL: [0.2, 0, -1] }, { fL: [40, 10, 60], fR: RF, hL: HL, hR: HR }), null, { ease: 'out' }],
    [19, null, G(TOPX_B, { base: [54, -40], yaw: 158, pel: [0, 0, 37], pitch: 28, spine: 20, head: -12, hL: [26, 38, 62], hR: [30, -32, 72], ...BK }, BKW)],
    // the leg comes down in line in front of the posted foot (its place of neutral) and A pushes off the hands; B is
    // rocked back onto the heels
    [22, G(TOPX_A, { base: [-42, 17], pel: [0, 0, 68], pitch: 64, spine: 14, head: -20, hyaw: 30, ...UP, kL: null }, { fL: LF, fR: RF, hL: [-78, -3, 34], hR: [-76, 37, 40] }), null],
    [24, null, G(TOPX_B, { base: [54, -38], yaw: 158, pel: [0, 0, 40], pitch: 44, spine: 22, head: -24, hL: [40, 18, 52], hR: [40, -16, 56], ...BK }, BKW)],
    // A turns to the left over the planted left foot and steps the right foot back; B comes forward to the feet
    [27, G(NA, { base: [-59, 12], yaw: 250, pel: [0, 0, 74], pitch: 38, spine: 22, stw: 16, head: -24, hyaw: 30 }, { fL: LF, fR: [-66, 16, 24] }), null],
    [30, null, G(TOPX_B, { base: [56, -18], yaw: 176, pel: [0, 0, 54], pitch: 50, spine: 20, head: -28, fpL: 0, kL: null, fpR: -75, kR: [1, -0.2, -0.8], hL: [40, 18, 50], hR: [42, -14, 56] }, { fL: [40, -36, 14], fR: [90, -10, 11] })],
    [32, G(NA, { base: [-62, 0], yaw: 320, pel: [0, 0, 72], pitch: 34, stw: 8 }, { fL: LF, fR: [-84, -17, 14] }), null],
    [37, G(NA, { base: [-68, 0], yaw: 352, pel: [0, 0, 72], pitch: 31 }, { fL: LF, fR: [-84, -17, 14] }),
         G(NB, { base: [64, -4], pel: [0, 0, 66], pitch: 38, hL: [40, 16, 84], hR: [40, -16, 80] }, { fL: [54, -17, 14], fR: [80, 12, 20] })],
    [43, NA, NB, { ease: 'out' }],
  ],
  defense: [
    // B keeps both hands on the ankle through the kick, stands up into it and lifts it to hip height
    [17, null, G(TOPX_B, { base: [40, -34], yaw: 160, pel: [0, 0, 62], pitch: 46, spine: 16, head: -30, hL: ANKLE, hR: SHIN, fpL: 0, kL: null, fpR: -40, kR: null }, { fL: [14, -52, 14], fR: [68, -30, 14] }), { ease: 'out' }],
    [18, G(TOPX_A, { base: [-38, 4], pel: [0, 0, 58], pitch: 108, spine: 8, head: -20, ...UP, fpL: -30, kL: [0.7, 0, -0.7] }, { fL: [16, -18, 56], fR: RF, hL: HL, hR: HR }), null],
    // driven forward over the hands: the arms buckle, the posted foot slides out
    [23, null, G(TOPX_B, { base: [22, -28], yaw: 164, pel: [0, 0, 60], pitch: 50, spine: 18, head: -34, hL: ANKLE, hR: SHIN, fpL: 0, kL: null, fpR: -40, kR: null }, { fL: [-2, -48, 14], fR: [52, -30, 14] })],
    [24, G(TOPX_A, { base: [-34, 2], pel: [0, 0, 34], pitch: 92, spine: -4, head: -16, fpR: -70, kR: [0.3, -0.3, -1], fpL: -60, kL: [0.3, 0, -1] }, { fL: [10, -20, 44], fR: [16, 22, 12], hL: [-92, -28, 9], hR: [-92, 28, 9] }), null],
    // flat on the stomach; B drops the leg and covers the hips
    [30, G(BRKX_A, { base: [-26, 0], pel: [0, 0, 18] }, { fL: [46, -20, 14], fR: [48, 20, 12] }),
         D(BRKX_B, { base: [8, -20], yaw: 168, pel: [0, 0, 42], pitch: 70 })],
    [36, BRKX_A, BRKX_B, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[18, 'Kick'], [27, 'Turn']], defense: [[17, 'Ankle lifted'], [24, 'Broken down']] },
}));
