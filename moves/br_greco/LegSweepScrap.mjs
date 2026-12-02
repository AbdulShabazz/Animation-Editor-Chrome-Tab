// Leg sweep scrap (right), "Leg Sweep Left / Right Scrap (Top / Down)": the setup is the foot sweep's (circle left, draw
// the collar, B steps to follow). The sole catches the ankle and B goes down to the left hip, but he never lets go of
// the collar: A, on one leg with the sweeping foot high, is hauled down after him and lands on the right knee across
// B's legs. Scramble: B turns over the posted hand to his knees, gets a foot under him and starts to stand; A crawls up
// to the hips, locks the waist from behind and drags him back down to the mat, then covers as B rebuilds his base (TOP).
import { single, D, O } from '../../tools/dsl.mjs';
import { TA, TB, OA, OB, UP_A1, UP_B1 } from '../../tools/poses_base.mjs';
import Base from '../trips/LegSweep.mjs';
import { W } from '../trips/poses.mjs';
import { coverToTop } from './poses.mjs';

const BOUNDARY = Base.setup[Base.setup.length - 1][0];                             // frame 12
const AL = [-36, 32, 14];                                                          // A's planted left foot
const waistL = O('spine_01', [12, 8, 2], { name: 'Left arm around the waist' }), waistR = O('spine_01', [12, -10, 0], { name: 'Right arm around the waist' });

export default single({
  id: 'LegSweepScrap', name: 'Foot sweep scrap', side: 'R', from: 'TIE', to: 'TOP', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    // the sole catches the ankle and carries it across; the hands on the forearms slip off, but B clamps the collar
    // instead of reaching for the mat
    [15, W({ base: [-33, 8], yaw: -10, pel: [0, 0, 69], pitch: 9, spine: 18, stw: -10, head: -24, hR: TA.hR },
      { fL: AL, fR: [10, -7, 16], fwL: 0, fwR: 60, eR: [0, -1, 0.3], hL: [12, 40, 94] }),
      W({ base: [46, 10], yaw: 180, pel: [0, 0, 77], pitch: 26, roll: -5, spine: 18, head: -22, hR: TB.hR },
        { fL: [13, 2, 19], fR: [71, 26, 14], hL: [2, -8, 116] }), { ease: 'out' }],
    // B tips over the swept leg and hangs his weight on A's neck: A is bent double on one leg
    [18, W({ base: [-24, 8], yaw: -8, pel: [0, 0, 67], pitch: 34, spine: 24, stw: -18, head: -34, hR: TA.hR },
      { fL: AL, fR: [6, 24, 30], fwL: 0, fwR: 70, eR: [0, -1, 0.3], hL: [32, 28, 72] }),
      W({ base: [48, 0], yaw: 186, pel: [0, 0, 62], pitch: 28, roll: -42, spine: 24, head: -14, hR: TB.hR, fpR: -30 },
        { fL: [8, 36, 52], fR: [70, 28, 18], hL: [42, -46, 44] })],
    // B lands on the left hip and the posted hand; A comes down on the right knee across his legs, still held by the neck
    [22, W({ base: [-8, 8], yaw: -10, pel: [0, 0, 47], pitch: 60, spine: 20, head: -26, hR: TA.hR, hL: O('calf_r', [-2, 4, 8], { name: 'Left hand on the knee' }), fpR: -60, fpL: -30 },
      { fL: [-34, 32, 15], fR: [-30, -8, 12], fwL: 0, fwR: -10, kR: [0.95, -0.1, -0.2], kL: [0.6, 0.6, 0.4] }),
      W({ base: [50, -14], yaw: 204, pel: [0, 0, 23], pitch: 2, roll: -40, spine: 30, head: -8, hR: TB.hR },
        { fL: [14, 22, 13], fR: [36, 34, 14], hL: [60, -58, 9], kL: [-0.7, 0.4, 0.6], kR: [-0.4, 0.6, 0.7] }), { easeB: 'in' }],
    // B lets the neck go, turns over the posted hand toward his knees; A crawls up his legs to the hips
    [27, W({ base: [-4, 16], yaw: -16, pel: [0, 0, 48], pitch: 64, spine: 20, head: -32, hR: O('spine_01', [4, -12, 0], { name: 'Right hand on the far hip' }), hL: O('spine_01', [0, 10, 8], { name: 'Left hand on the near hip' }), fpR: -65, fpL: -30 },
      { fL: [-28, 44, 14], fR: [-40, 6, 12], fwL: -6, fwR: -20, kR: [0.9, -0.1, -0.4], kL: [0.7, 0.5, 0.4] }),
      W({ base: [38, -8], yaw: 275, pel: [0, 0, 36], pitch: 68, roll: -10, spine: 16, head: -20, fpL: -70, fpR: -70 },
        { fL: [8, 2, 11], fR: [14, 22, 11], hL: [60, -58, 9], hR: [28, -58, 9], kL: [0, -0.8, -0.6], kR: [0.1, -0.9, -0.4] })],
    // B is on hands and knees and keeps turning away; A gets both arms around the waist
    [32, W({ base: [-10, 16], yaw: -12, pel: [0, 0, 52], pitch: 58, spine: 20, head: -32, hL: waistL, hR: waistR, fpR: -65 },
      { fL: [4, 42, 14], fR: [-42, 12, 12], fwL: 6, fwR: -16, kR: [0.9, -0.1, -0.4] }),
      W({ base: [26, -4], yaw: 334, pel: [0, 0, 44], pitch: 84, spine: 4, head: -26, fpL: -75, fpR: -75 },
        { fL: [-6, 22, 11], fR: [-12, -8, 11], hL: [82, -6, 9], hR: [68, -40, 9], kL: [0.9, -0.2, -0.5], kR: [0.8, -0.5, -0.5] })],
    // B posts the left foot and starts to stand, peeling the hands; A hangs on behind him (the stand-up of the game)
    [37, D(UP_A1, { base: [-14, 24], yaw: -16, hyaw: -30 }), UP_B1, { ease: 'out' }],
    // A sits back and drags him down off the foot: B drops to his hands again
    [42, D(OA, { base: [-12, 18], pel: [0, 0, 50], pitch: 56, spine: 22, head: -32, hL: O('spine_01', [14, 8, -2], { name: 'Left arm around the waist' }), hR: O('spine_01', [10, -12, -6], { name: 'Right arm around the waist' }) }),
         D(OB, { pel: [-4, 0, 40], pitch: 74, spine: 8, head: -14, hL: [60, 26, 9], hR: [64, -24, 9] }), { easeB: 'in' }],
    ...coverToTop(46),
  ],
  marks: [[BOUNDARY, 'Scrap', 'branch'], [15, 'Sweep', 'event'], [22, 'Mat', 'event'], [37, 'Stand-up', 'event'], [42, 'Control', 'event']],
});
