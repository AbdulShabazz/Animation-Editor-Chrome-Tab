// Reverse lift (right), the clip of the Left / Right Lift Series (redone 2026-12-03 after Mr Shabazz's notes and the
// USA Wrestling film "Level 1 - Olympic Styles - Reverse Lift"). It starts where "Right Lift Success" of the Par Terre
// Series ends (LIFT_HOLD, moves/br_parterre/LiftHold.mjs): A stands at B's right shoulder in the reverse lock, B's hips
// are off the mat, and B has buried his head and both arms between A's legs (his only legal defence besides flattening
// and shuffling: he never touches the lock or A's arms).
// Setup: A sits his hips under the load; B drops his weight and shuffles his knees back.
// Success, one continuous motion (no stop between the lift and the throw; at most three steps): A rips B up from where
// he stands, B's head and arms come out from between his legs, and B passes through the standing inverted hold of the
// film (head by A's right knee, hips at A's chest, legs in the air) while A turns right. Two deliberate steps (the right
// foot, then the left) bring A's back to the centre of the pair; he looks over his right shoulder and throws with a
// rotational back arch: B goes over A's right shoulder head first, his shoulders land flat behind A and he rolls on
// across the mat onto his back, while A goes down on his right side beside him; A rolls in and covers chest to chest,
// which is the near fall (NEARFALL) at its own place, exactly.
// Defense: B keeps his head and arms between A's legs and drops his hips, so the rip only brings the hips up a hand;
// B flattens out wide, A loses the lock, drops to his knees and spins back round B's right side to cover the hips
// (PARTERRE).
import { move, D, O } from '../../tools/dsl.mjs';
import { PA, PB } from '../../tools/poses_base.mjs';
import { PT_A, PT_B } from './poses.mjs';
import { aAt, aAtP, bAt, rel, fwd, lat, lockAt, jointOf, LH_A, LH_B, LH_FR, LH_FL, KR1L, KR2, KR3, KR4, A_DROP } from '../br_parterre/poses.mjs';
import { between } from '../_settle.mjs';   // settle keys at the ends of clips (2026-12-04)

// ---- setup: from the hold, A sits his hips under the load; B sinks and shuffles his knees back
const A_HITCH = aAt({ pitch: 66, spine: 22, head: -14, hyaw: 6, ...lockAt(150, 0.3), fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [39, -9, 71]);
const B_SINK = bAt({ ...LH_B, pitch: 108, spine: 12, head: -16, hyaw: -40, hLW: [97, -32, 9], hRW: [90, -47, 9], fLW: [-36, 28, 18], fRW: [-34, -30, 18] }, [25, -3, 46]);
const A_SHIFT = aAt({ pitch: 62, spine: 20, head: -12, hyaw: 0, roll: -4, ...lockAt(148, 0.3), fRW: LH_FR, kRW: [-0.4, 0.6, 0.7], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [41, -12, 70]);
const B_DIG = bAt({ ...LH_B, pitch: 110, spine: 14, head: -24, hyaw: -42, htilt: -14, hLW: [98, -33, 9], hRW: [91, -48, 9], fLW: [-36, 28, 18], fRW: [-34, -30, 18] }, [25, -3, 49]);
// boundary: A's hips under B's, both feet set, about to rip; B's head and arms jammed between A's legs
const A_FREE = aAt({ pitch: 60, spine: 18, head: -10, hyaw: -6, ...lockAt(146, 0.3), fRW: LH_FR, kRW: [-0.2, 0.7, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [42, -12, 68]);
const B_JAM = bAt({ ...LH_B, pitch: 110, spine: 14, head: -24, hyaw: -44, htilt: -14, hLW: [98, -33, 9], hRW: [91, -48, 9], fLW: [-36, 28, 18], fRW: [-34, -30, 18] }, [25, -3, 48]);

// ---- follow-through: one continuous motion from the rip to the throw (Mr Shabazz, 2026-12-03: two deliberate steps
// between the lift and the throw, no stop, the throw uses B's momentum)
// A rips from where he stands: his hips drive up and in, B's hips swing up over his head and his head and arms come out
// from between A's legs in front of him
const A_RIP1 = aAtP({ yaw: 148, pitch: 32, spine: 12, head: -8, hyaw: 0, ...lockAt(148, 0.2), fRW: LH_FR, fyRW: 120, kRW: [0.7, 0.5, 0.4], fLW: LH_FL, fyLW: 170 }, [80, -28, 66]);
const B_UP2 = bAt({ ...LH_B, yaw: -14, pitch: 140, roll: 10, spine: 8, stw: 0, sbend: 0, head: -6, hyaw: -8, htilt: 0, hLW: [88, -4, 12], hRW: [82, -14, 12], eLW: [0.3, 0.3, -1], eRW: [0.3, -0.3, -1],
  fLW: [4, 22, 52], fRW: [8, -18, 58], fpL: -20, fpR: -20, kLW: [0.2, 0.5, 1], kRW: [0.2, 0.2, 1] }, [38, -2, 78]);
const A_RIP2 = aAtP({ yaw: 146, pitch: 18, spine: 8, head: -6, hyaw: 4, ...lockAt(146, 0.1), fRW: LH_FR, fyRW: 120, kRW: [0.6, 0.6, 0.3], fLW: LH_FL, fyLW: 170 }, [81, -27, 79]);
const B_UP3 = bAt({ ...LH_B, yaw: -18, pitch: 154, roll: 18, spine: 6, stw: 0, sbend: 0, head: 0, hyaw: 0, htilt: 0, hLW: [76, 10, 26], hRW: [70, -2, 22], eLW: [0.3, 0.6, -0.4], eRW: [0.3, -0.6, -0.4],
  fLW: [22, 30, 150], fRW: [34, 8, 144], fpL: 0, fpR: 0, kLW: [0, 0.6, 0.8], kRW: [0, 0.6, 0.8] }, [52, -5, 104]);
/** B carried in front of A: A's pelvis at `pa`, facing `yaw`; B's pelvis 30 cm in front of it. */
function carried(yaw, pa, o = {}, ahead = 30, left = 0) {
  const at = rel(pa, yaw, ahead, left, 114);
  const pose = { ...LH_B, yaw: yaw - 160, pitch: 165, roll: 20, twist: 0, spine: 6, stw: 0, sbend: 0, head: 10, hyaw: 0, htilt: 0,
    eLW: lat(yaw, -1, -0.4), eRW: lat(yaw, 1, -0.4), fRW: rel(at, yaw, -42, 22, 146), fLW: rel(at, yaw, 6, 8, 188), fpL: 20, fpR: 0, kLW: [0, 0, 1], kRW: [0, 0, 1], ...o };
  // the arms hang from the shoulders toward the mat, a little ahead of A's legs
  const p0 = bAt(pose, at), f = fwd(yaw), hang = s => [+(s[0] + 12 * f[0]).toFixed(1), +(s[1] + 12 * f[1]).toFixed(1), +Math.max(16, s[2] - 40).toFixed(1)];
  return bAt({ ...pose, hLW: hang(jointOf(p0, 'upperarm_l')), hRW: hang(jointOf(p0, 'upperarm_r')) }, at);
}
const walk = (yaw, pa, feet, o = {}) => aAtP({ yaw, pitch: 4, spine: 2, head: -6, hyaw: 10, ...lockAt(yaw, 0), ...feet, ...o }, pa);
// the peak of the film, passed through without a stop: A upright, B upside down, head by A's right knee, hips at A's
// chest, the right leg over A's left shoulder; A is already turning to his right on the left foot
const PK = [78, -22, 87];
const A_PEAK = walk(140, PK, { fRW: LH_FR, fyRW: 125, fLW: LH_FL, fyLW: 165 });
const B_PEAK = carried(140, PK);
// two deliberate steps round to the right, carrying him: the right foot, pivoting on the left, then the left foot,
// pivoting on the right, until A faces +y with his back to the centre of the pair (K2)
const RS = [76, 8, 14], LS = [36, 34, 14], P1 = [70, -10, 86], K2 = [53, 25, 84];
const A_ST1A = walk(128, [74, -16, 87], { fRW: [88, 2, 20], fyRW: 115, fLW: LH_FL, fyLW: 150 }, { roll: 4 });
const A_ST1 = walk(116, P1, { fRW: RS, fyRW: 105, fLW: LH_FL, fyLW: 135 });
const A_ST2A = walk(104, [61, 6, 86], { fRW: RS, fyRW: 100, fLW: [50, -8, 28], fyLW: 110 }, { roll: -4 });
const B_ST1A = carried(128, [74, -16], {}, 36, 8), B_ST1 = carried(116, P1, {}, 34, 6), B_ST2 = carried(104, [61, 6], {}, 32, 3);
// K2: the left foot comes down and A is already sinking into the throw
const A_SET = walk(90, K2, { fRW: RS, fyRW: 95, fLW: LS, fyLW: 85 }, { pitch: 4, roll: 3, stw: -4, hyaw: -10 });
const B_SET = carried(90, K2);
// the throw: A looks over his right shoulder and turns the hips and shoulders right as he arches back; B goes up and
// over his right shoulder head first, still upside down, turning with him
const A_ARCH1 = aAtP({ yaw: 88, pitch: -6, roll: 12, spine: -6, stw: -15, head: 8, hyaw: -40, ...lockAt(88, 0.3), fRW: RS, fyRW: 95, fLW: LS, fyLW: 85 }, [53, 28, 78]);
const B_ARCH1 = bAt({ ...B_SET, yaw: -100, pitch: 172, roll: 15, hLW: [82, 42, 72], hRW: [72, 52, 68] }, [63, 50, 150]);
const A_ARCH2 = aAtP({ yaw: 84, pitch: -30, roll: 16, spine: -14, stw: -30, head: 24, hyaw: -70, htilt: -10, ...lockAt(84, 0.5), fRW: RS, fyRW: 95, fLW: LS, fyLW: 85 }, [55, 34, 66]);
const B_ARCH2 = bAt({ ...B_SET, yaw: -135, pitch: 172, roll: 22, head: 14, fLW: [54, 40, 188], fRW: [64, 44, 172], hLW: [94, -12, 64], hRW: [92, 4, 68], kLW: [0, 0.3, 1], kRW: [0, 0.3, 1] }, [84, 2, 150]);
// B's shoulders land flat behind A, his hips over them and the legs coming over; A goes down on his right side
const A_FALL = aAt({ yaw: -40, pitch: 84, twist: 110, spine: 10, head: 4, hyaw: -20, hLW: [60, 26, 34], hRW: [74, 30, 20], eLW: [0, 0.5, 1], eRW: [0.3, 0.5, -1], fRW: [62, 74, 14], fyRW: 60, fLW: [38, 70, 14], fyLW: 70, kLW: [0, 0.5, 1], kRW: [0, 0.5, 1] }, [86, 26, 28]);
const B_LAND = bAt({ ...PB, yaw: 0, pitch: 150, twist: 180, roll: 0, spine: 20, head: 30, hyaw: 0, htilt: 0, hLW: [70, -36, 10], hRW: [46, 24, 14], eLW: [0, -0.6, 0.6], eRW: [0, 0.6, 0.6],
  fLW: [-10, -16, 120], fRW: [-4, 22, 116], fyL: 180, fyR: 180, fpL: 0, fpR: 0, kLW: [0, 0, 1], kRW: [0, 0, 1] }, [30, 2, 60]);
// the roll goes on: the hips come down toward -x, the legs fall; A lets go and turns toward his front beside B's head
const A_DOWN = aAt({ yaw: -50, pitch: 78, twist: 40, spine: 10, head: -10, hyaw: 10, hLW: [64, 12, 12], hRW: [88, 36, 12], fRW: [64, 108, 14], fyRW: -60, fLW: [30, 106, 14], fyLW: -40, fpL: -50, fpR: -50, kLW: [0.3, -0.3, 0.6], kRW: [0.4, -0.2, 0.6] }, [80, 26, 32]);
const B_ROLL = bAt({ ...PB, spine: 4, head: 10, hL: [50, -46, 14], hR: [48, 42, 18], fL: [-30, -22, 60], fR: [-26, 24, 66], kL: [-0.2, -0.3, 1], kR: [-0.2, 0.3, 1] }, [4, 0, 22]);
// A rolls onto his front and turns in toward B's chest, the hips kept low; B turns in toward him to get a shoulder up
const A_UP = D(PA, { base: [50, 64], yaw: -70, pel: [0, 0, 31], pitch: 70, spine: 10, head: -18, hL: [60, 0, 34], hR: [56, -20, 30] });
const B_TURNIN = bAt({ ...PB, twist: 152, roll: 0, spine: -2, head: 4, hyaw: 20, hL: [44, -46, 20], hR: [36, 44, 14], fL: [-42, -24, 14], fR: [-40, 18, 20] }, [0, -2, 20]);
const A_TURN = D(PA, { base: [42, 60], yaw: -80, pel: [0, 0, 32], pitch: 76, spine: 12, head: -22, hL: [75, 5, 20], hR: O('thigh_r', [-14, -10, 8], { name: 'Right hand on the far thigh' }) });
// A sinks his weight and B is flattened again; A's grips are seated afresh on the last key
const A_SINK = D(PA, { pel: [-2, 0, 31], pitch: 78, head: -26 });
const B_FLAT = D(PB, { twist: 172, spine: -6, head: 8 });

// ---- defense
// A rips, but B jams the head into the inside of A's right knee and drops the hips
const A_STUCK = aAt({ pitch: 64, spine: 22, head: -10, hyaw: -12, ...lockAt(150, 0.3), fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [40, -10, 70]);
const B_DROP = bAt({ ...LH_B, pitch: 102, spine: 10, head: -26, hyaw: -46, htilt: -16, hLW: [99, -34, 10], hRW: [92, -49, 10], fLW: [-40, 30, 16], fRW: [-38, -32, 16], fpL: -80, fpR: -80, kLW: [0.2, 0.5, -1], kRW: [0.2, -0.5, -1] }, [24, -3, 36]);
// A tries to rip him up anyway: the hips come up a hand and stop, A is pulled forward over him
const A_RIP = aAt({ pitch: 48, spine: 12, head: -4, hyaw: -10, ...lockAt(150, 0.3), fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [41, -11, 78]);
const B_HEAVY = bAt({ ...LH_B, pitch: 106, spine: 8, head: -24, hyaw: -46, htilt: -16, hLW: [99, -34, 10], hRW: [92, -49, 10], fLW: [-40, 30, 16], fRW: [-38, -32, 16], fpL: -80, fpR: -80, kLW: [0.2, 0.5, -1], kRW: [0.2, -0.5, -1] }, [25, -3, 41]);
// B's knees back on the mat, he flattens out wide; the lock slips off the belly, A's hands come onto his back
const A_SLIP = aAt({ pitch: 70, spine: 24, head: -16, hyaw: 0, hLW: [30, -12, 24], hRW: [34, 8, 26], eLW: lat(150, 1, 0.3), eRW: lat(150, -1, 0.3),
  fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [38, -8, 64]);
const B_FLATTEN = bAt({ ...PT_B, yaw: -6, spine: -8, head: -22, hyaw: -30, hLW: [96, -16, 9], hRW: [92, -30, 9], fLW: [-48, 34, 14], fRW: [-46, -32, 14] }, [22, -2, 16]);
// A gives it up, drops to his knees and spins round B's right side back behind the hips (KR4 to KR1L, PARTERRE)
export const B_ARMS = bAt({ ...PT_B, yaw: -2, head: -26, hyaw: -10, hLW: [100, 8, 9], hRW: [98, -26, 9] }, [22, -1, 15]);

export default move({
  id: 'ReverseLift', name: 'Reverse lift', side: 'R', from: 'LIFT_HOLD', to: 'NEARFALL', failTo: 'PARTERRE', actor: 'A',
  setup: [
    [0, LH_A, LH_B],
    [5, A_HITCH, B_SINK, { ease: 'inout' }],
    [10, A_SHIFT, B_DIG],
    [15, A_FREE, B_JAM, { easeA: 'out' }],
  ],
  success: [
    [20, A_RIP1, B_UP2, { easeA: 'in' }],
    [25, A_RIP2, B_UP3],
    [29, A_PEAK, B_PEAK],
    [31, A_ST1A, B_ST1A],
    [33, A_ST1, B_ST1],
    [36, A_ST2A, B_ST2],
    [40, A_SET, B_SET],
    [43, A_ARCH1, B_ARCH1],
    [46, A_ARCH2, B_ARCH2],
    [49, A_FALL, null],
    [50, null, B_LAND],
    [55, A_DOWN, B_ROLL, { ease: 'out' }],
    [60, A_UP, B_TURNIN],
    [66, A_TURN, null],
    [72, A_SINK, B_FLAT, { ease: 'out' }],
    [79, PA, PB, { ease: 'inout', reseat: true }],
  ],
  defense: [
    [20, A_STUCK, B_DROP, { ease: 'out' }],
    [27, A_RIP, B_HEAVY, { ease: 'inout' }],
    [34, A_SLIP, B_FLATTEN, { ease: 'out' }],
    [37, A_DROP, null],
    [40, KR4, null],
    [45, KR3, B_ARMS],
    [50, KR2, null],
    [55, KR1L, null],
    // the settle (2026-12-04, the tail only): A is 90 % of the way into PARTERRE 3 frames before the end; his feet still
    // slid 1.5 to 3 cm per frame on the last frames
    [59, between(KR1L, PT_A, 0.9), null, { easeA: 'out' }],
    [62, PT_A, PT_B, { ease: 'out', easeA: 'inout' }],
  ],
  marks: {
    setup: [[10, 'Weight shift']],
    success: [[29, 'Lift'], [33, 'Step'], [40, 'Turn'], [46, 'Throw'], [50, 'Impact'], [51, 'Exposure'], [55, 'Roll end'], [66, 'Cover']],
    defense: [[20, 'Head buried'], [27, 'Lift stalls'], [34, 'Flat'], [55, 'Cover']],
  },
  calm: false,      // the choreography Mr Shabazz asked for, step for step, with the planted feet of footLock (2026-12-03)
  // planted feet held by mat pins (tools/branch.mjs export), frames of this file: [wrestler, foot, first, last]
  footLock: {
    all: [['A', 'foot_l', 3, 15], ['A', 'foot_r', 3, 15]],
    S: [['A', 'foot_r', 20, 29], ['A', 'foot_l', 20, 34], ['A', 'foot_r', 35, 46], ['A', 'foot_l', 42, 46]],
    F: [['A', 'foot_r', 20, 33], ['A', 'foot_l', 20, 33]],
  },
});