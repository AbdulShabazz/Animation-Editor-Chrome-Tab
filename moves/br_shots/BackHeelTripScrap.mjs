// Back heel trip, scrap (right): the same setup as the back heel trip (rear body lock, A's right foot planted behind
// B's right heel, A starting to sit back). B hops the heel up and over the block as it is set, but A is already
// sagging and B's hips are dragged behind his feet: both go down, A on the seat and B on the hip between A's feet,
// and the lock is torn off in the fall. B turns to his knees and crawls out, gets one foot up to stand; A rolls up to
// his knees behind him, catches the waist and the near arm, chops him back down to his base and covers the hips (TOP).
import { single, D, O } from '../../tools/dsl.mjs';
import { RA, OA, OB } from '../../tools/poses_base.mjs';
import { W } from '../trips/poses.mjs';
import Base from '../trips/BackHeelTrip.mjs';
import { COVER_A, COVER_B, RISE_A, RISE_B } from './poses.mjs';
import { nearGrip } from '../legs/poses.mjs';

const BOUNDARY = Base.setup[Base.setup.length - 1][0];               // frame 12, shared with the technique
const LOCK = { hL: RA.hL, hR: RA.hR };                               // the body lock of the setup
const AL = [-1.6, 30.4, 14], BLOCKED = [-9, -26, 14];                // A's feet in the setup: left planted, right behind the heel
const BL = [30, 20, 14];                                             // B's left foot
const armL = O('upperarm_l', [4, 4, -6], { name: 'Left hand on the shoulder' }), armR = O('upperarm_r', [4, -4, -6], { name: 'Right hand on the shoulder' });
const waist = O('spine_01', [6, -12, -4], { name: 'Right arm around the waist' }), hip = O('spine_01', [0, 10, 4], { name: 'Left hand on the hip' });
const chop = O('lowerarm_l', [2, 0, 6], { name: 'Left hand chops the near arm' });

export default single({
  id: 'BackHeelTripScrap', name: 'Back heel trip, scrap', side: 'R', from: 'REAR', to: 'TOP', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...Base.setup,
    // B picks the foot up over the block; A is already sitting back hard
    [15, W({ base: [-24, 3], yaw: -14, pel: [0, 0, 61], pitch: 26, spine: 18, head: -24, hyaw: -25, ...LOCK }, { fL: AL, fR: BLOCKED, fwL: 6, fwR: 55 }),
         W({ base: [9, -1], pel: [0, 0, 72], pitch: 34, spine: 22, head: -24, hL: O('hand_l', [1, 2, 3]), hR: O('hand_r', [1, -2, 3]) }, { fL: BL, fR: [10, -34, 36], kR: [0.8, -0.5, 0.4] }), { easeB: 'out' }],
    // the foot comes down wide and free, but the hips are behind it: the arms go out and the toes come up
    [19, W({ base: [-34, 2], yaw: -12, pel: [0, 0, 50], pitch: 20, spine: 16, head: -22, hyaw: -25, ...LOCK }, { fL: AL, fR: BLOCKED, fwL: 6, fwR: 55 }),
         W({ base: [0, -4], pel: [0, 0, 62], pitch: 6, roll: 6, spine: 14, head: -28, fpL: 18 }, { fL: [30, 20, 19], fR: [16, -44, 14], fwR: -20, hL: [26, 32, 96], hR: [14, -46, 88] })],
    // both land: A on the seat, B on the hip between A's feet; the lock has come off and A has him by the shoulders
    [25, W({ base: [-46, 0], yaw: -10, pel: [0, 0, 22], pitch: -12, spine: 28, head: -6, hyaw: -15, hL: armL, hR: armR }, { fL: AL, fR: BLOCKED, fwL: 6, fwR: 55, kL: [0.3, 0.4, 0.9], kR: [0.4, -0.3, 0.9] }),
         W({ base: [-8, -2], yaw: -4, pel: [0, 0, 25], pitch: -14, roll: 14, spine: 32, head: -2, fpL: 20, fpR: 20 }, { fL: [36, 14, 28], fR: [32, -36, 18], hL: [18, 22, 58], hR: [2, -36, 26], kL: [0.4, 0.2, 0.9], kR: [0.5, -0.3, 0.8] }), { ease: 'in' }],
    // B rolls over the posted hand toward his knees; A rocks forward off the seat, one arm going around the waist
    [30, W({ base: [-42, 2], yaw: -10, pel: [0, 0, 28], pitch: 20, spine: 26, head: -20, hL: armL, hR: waist }, { fL: AL, fR: [-30, -16, 17], fwL: 6, fwR: 10, kL: [0.4, 0.4, 0.8], kR: [0.5, -0.3, 0.8] }),
         W({ base: [-2, -6], yaw: -10, pel: [0, 0, 26], pitch: 30, roll: 22, spine: 24, head: -12, fpL: -40, fpR: -60 }, { fL: [18, 16, 13], fR: [8, -34, 12], hL: [34, 10, 36], hR: [32, -38, 10], kL: [0.8, 0.5, 0.2], kR: [0.9, -0.3, -0.3] })],
    // B is on hands and knees and crawling out; A comes onto his knees behind him and lunges for the hips
    [35, W({ base: [-34, 6], yaw: -10, pel: [0, 0, 42], pitch: 50, spine: 20, head: -30, hL: hip, hR: waist, fpR: -65 }, { fL: AL, fR: [-62, -10, 12], fwL: 0, fwR: -10, kL: [0.7, 0.5, 0.5], kR: [0.9, -0.1, -0.6] }),
         W({ base: [8, -6], yaw: -6, pel: [0, 0, 44], pitch: 76, roll: 6, spine: 10, head: -20, fpL: -70, fpR: -70 }, { fL: [-26, 10, 12], fR: [-28, -28, 12], hL: [56, 12, 9], hR: [52, -28, 9], kL: [0.9, 0.3, -0.5], kR: [0.9, -0.2, -0.5] })],
    [38, null, W({ base: [11, -5], yaw: -5, pel: [0, 0, 46], pitch: 72, roll: 4, spine: 12, head: -22, fpL: -30, fpR: -65 }, { fL: [0, 16, 20], fR: [-24, -23, 12], hL: [58, 14, 10], hR: [53, -27, 10], kL: [0.9, 0.4, 0.2], kR: [0.9, -0.2, -0.5] })],
    // B gets the left foot up to stand; A's chest lands on the hips and the left hand goes to the near arm
    [40, W({ base: [-22, 10], yaw: -10, pel: [0, 0, 48], pitch: 58, spine: 18, head: -34, hL: hip, hR: waist, fpR: -65 }, { fL: AL, fR: [-56, -10, 12], fwL: 0, fwR: -10, kL: [0.7, 0.5, 0.5], kR: [0.9, -0.1, -0.6] }),
         W({ base: [14, -4], yaw: -4, pel: [0, 0, 48], pitch: 68, spine: 14, head: -24, fpR: -60 }, { fL: [18, 16, 14], fR: [-22, -24, 12], hL: [60, 16, 14], hR: [54, -26, 14], kL: [0.9, 0.15, 0.3], kR: [0.9, -0.2, -0.5] })],
    // the arm is chopped and the hips are pulled back under him: the knee goes back to the mat
    [46, W({ base: [-12, 16], yaw: -12, pel: [0, 0, 48], pitch: 68, spine: 14, head: -36, hL: chop, hR: waist, fpR: -75 }, { fL: [2, 42, 19], fR: [-48, 12, 11], fwL: 6, fwR: -14, kL: [0.7, 0.5, 0.5], kR: [0.9, -0.1, -0.7] }),
         W({ base: [20, -1], pel: [0, 0, 44], pitch: 85, roll: 6, spine: 0, head: -24, fpL: -75, fpR: -75 }, { fL: [-14, 16, 11], fR: [-14, -17, 11], hL: [74, 26, 8], hR: [80, -24, 8], kL: [0.9, 0.3, -0.7], kR: [0.9, -0.3, -0.7] }), { ease: 'out' }],
    // (A's grips are a hair off TOP's own until the last key, which seats them afresh: the clip ends exactly on TOP; 2026-12-01)
    [53, nearGrip(D(OA, COVER_A)), D(OB, COVER_B)],
    // B bases up and pushes back into him; A rides it and settles
    [59, nearGrip(D(OA, RISE_A)), D(OB, RISE_B)],
    [65, nearGrip(D(OA, { pel: [0, 0, 53], pitch: 63 })), D(OB, { pel: [0, 0, 45], pitch: 85 })],
    [70, OA, OB, { ease: 'out' }],
  ],
  marks: [[BOUNDARY, 'Scrap', 'branch'], [15, 'Heel free', 'event'], [25, 'Mat', 'event'], [46, 'Control', 'event']],
});
