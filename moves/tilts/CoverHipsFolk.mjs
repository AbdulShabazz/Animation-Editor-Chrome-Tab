// Covering the hips in the down position (folkstyle), one second: from the referee's position B steps the far foot
// up and heists the hips away to get out; A follows the hips, drops the chest on B's lower back and squeezes the
// waist with both arms. B's foot is driven back under and B is returned to the base; the pair ends on TOP.
import { single, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { DW } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const WAIST_L = O('spine_01', [6, 13, -8], { name: 'Left hand on the near hip' });
const STEP = { fpR: 0, fyR: -20, kR: [0.7, -0.5, 0.6] };                          // B's far foot flat on the mat, knee up

export default liftToes(single({
  id: 'CoverHipsFolk', name: "Covering the opponent's hips in the down position (folkstyle)",
  keys: [
    [0, OA, OB],
    // B's far foot comes off the mat and steps up, hips starting to turn away
    // (start, 2026-12-04: the foot is at its highest on frame 3 instead of 2 and the step starts from rest and runs
    // through without a stop there; the foot left frame 0 at 8 cm a frame)
    [3, null, D(OB, { pel: [1, -3, 47], yaw: -3, head: -34, fR: [-20, -22, 22], fpR: -35, kR: [0.9, -0.4, 0] })],
    [5, null, DW(D(OB, { pel: [3, -7, 48], yaw: -8, pitch: 84, spine: 0, head: -38, hyaw: -15, fR: [-4, -25, 14], ...STEP }), { whL: [84, 14, 8], whR: [83, -30, 8] }), { ease: [0.42, 0, 0.75, 0.75] }],
    // A feels the hips go and follows them: left foot steps in, weight onto the lower back
    [6, DW(D(OA, { base: [-3, 14], yaw: -20, pel: [0, 0, 55], pitch: 63, spine: 22, head: -34 }), { wfL: [11, 42, 22], wfR: [-40, 19, 11] }), null, { ease: 'out' }],
    // B pushes off the foot and the hands, hips highest and farthest away
    [9, null, DW(D(OB, { pel: [5, -10, 50], yaw: -10, pitch: 83, spine: 2, head: -42, hyaw: -20, fR: [-4, -25, 14], ...STEP }), { whL: [84, 10, 8], whR: [82, -34, 8] })],
    // hips covered: chest on the lower back, both arms squeezing the waist
    [12, DW(D(OA, { base: [2, 9], yaw: -28, pel: [0, 0, 58], pitch: 62, spine: 26, head: -30, hL: WAIST_L }), { wfL: [14, 36, 14], wfR: [-36, 12, 11] }), null],
    // B's hips are driven back down and the foot is forced back under
    [16, null, DW(D(OB, { pel: [2, -6, 45], yaw: -6, pitch: 86, spine: 2, head: -28, fR: [-24, -22, 13], fpR: -50, kR: [1, -0.3, -0.5] }), { whL: [84, 14, 8], whR: [83, -30, 8] }), { ease: 'in' }],
    [18, DW(D(OA, { base: [-1, 11], yaw: -22, pel: [0, 0, 55], pitch: 65, spine: 24, head: -32, hL: WAIST_L }), { wfL: [14, 36, 14], wfR: [-38, 14, 11] }), null],
    // B is back on the base, braced; A slides back out to the side and takes the arm again
    [23, null, D(OB, { pel: [0, -2, 45], yaw: -2, head: -32 })],
    [24, DW(D(OA, { base: [-5, 17], yaw: -16, pel: [0, 0, 53], pitch: 63, hL: O('upperarm_l', [4, 2, -14], { blendIn: 2 }) }), { wfL: [9, 45, 20], wfR: [-41, 22, 11] }), null],
    [30, OA, OB, { ease: 'out' }],
  ],
  marks: [[5, 'Hip out', 'event'], [12, 'Hips covered', 'event'], [23, 'Returned to the base', 'event']],
}));
