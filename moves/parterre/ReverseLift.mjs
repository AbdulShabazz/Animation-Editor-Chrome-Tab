// Reverse lift (right), the clip of the Left / Right Lift Series (redone 2026-12-03 after Mr Shabazz's notes and the
// USA Wrestling film "Level 1 - Olympic Styles - Reverse Lift"). It starts where "Right Lift Success" of the Par Terre
// Series ends (LIFT_HOLD, moves/br_parterre/LiftHold.mjs): A stands at B's right shoulder in the reverse lock, B's hips
// are off the mat, and B has buried his head and both arms between A's legs (his only legal defence besides flattening
// and shuffling: he never touches the lock or A's arms).
// Setup: A re-sets the hips and shifts his weight onto the left foot to free the right one; B drops his weight and
// shuffles his knees back.
// Success: A steps the right foot back over B's head (the head is now outside his right leg), sits under and rips B up
// into the standing, inverted hold of the film (B's head by A's right knee, his hips at A's chest, the legs in the air).
// He then walks three steps round to the right, carrying B, until his back is to the centre of the pair, looks over his
// right shoulder and throws with a rotational back arch: B goes over A's right shoulder head first, his shoulders land
// flat on the mat behind A and he rolls on across the mat onto his back, while A goes down on his right side beside
// him; A turns in and covers chest to chest, which is the near fall (NEARFALL) at its own place, exactly.
// Defense: A cannot free his right foot: B keeps his head and arms between A's legs, drops his hips and shuffles his
// knees back, so the rip only brings the hips up a hand; B flattens out wide, A loses the lock and goes back to the hips
// (PARTERRE).
import { move, D, O } from '../../tools/dsl.mjs';
import { PA, PB } from '../../tools/poses_base.mjs';
import { PT_A, PT_B } from './poses.mjs';
import { aAt, aAtP, bAt, rel, fwd, lat, lockAt, jointOf, LH_A, LH_B, LH_FR, LH_FL } from '../br_parterre/poses.mjs';

// ---- setup: from the hold, A frees the right foot; B sinks and shuffles his knees back
const A_HITCH = aAt({ pitch: 66, spine: 22, head: -14, hyaw: 6, ...lockAt(150, 0.3), fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [39, -9, 71]);
const B_SINK = bAt({ ...LH_B, pitch: 108, spine: 12, head: -16, hyaw: -40, hLW: [97, -32, 9], hRW: [90, -47, 9], fLW: [-36, 28, 18], fRW: [-34, -30, 18] }, [25, -3, 46]);
// weight over the left foot, the right heel comes up
const A_SHIFT = aAt({ pitch: 62, spine: 20, head: -12, hyaw: 0, roll: -6, ...lockAt(148, 0.3), fRW: [95, -2, 17], kRW: [-0.4, 0.6, 0.7], fyRW: 120, fpR: -30, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [41, -13, 73]);
const B_DIG = bAt({ ...LH_B, pitch: 110, spine: 14, head: -24, hyaw: -42, htilt: -14, hLW: [98, -33, 9], hRW: [91, -48, 9], fLW: [-36, 28, 18], fRW: [-34, -30, 18] }, [25, -3, 49]);
// boundary: the right foot is off the mat, about to step back over B's head
const A_FREE = aAt({ pitch: 60, spine: 18, head: -10, hyaw: -10, roll: -8, ...lockAt(146, 0.3), fRW: [93, -4, 26], kRW: [-0.2, 0.7, 0.7], fyRW: 120, fpR: -20, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [42, -14, 74]);
const B_JAM = bAt({ ...LH_B, pitch: 110, spine: 14, head: -24, hyaw: -44, htilt: -14, hLW: [98, -33, 9], hRW: [91, -48, 9], fLW: [-36, 28, 18], fRW: [-34, -30, 18] }, [25, -3, 48]);

// ---- follow-through
// the right foot goes back over B's head and his arms, which come out as his hips are pulled up, and comes down on
// their far side: B's head is now in front of A's right leg
const R0 = [92, -38, 14], L0 = [62, -26, 14];
const A_OVER = aAt({ pitch: 60, spine: 18, head: -10, hyaw: -10, roll: -6, ...lockAt(144, 0.3), fRW: [96, -20, 42], kRW: [-0.2, 0.7, 0.7], fyRW: 120, fpR: 0, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [41, -14, 74]);
const B_OUT = bAt({ ...LH_B, yaw: -16, pitch: 116, spine: 10, head: -14, hyaw: -30, htilt: -6, hLW: [92, -18, 9], hRW: [86, -28, 9], fLW: [-30, 24, 18], fRW: [-28, -28, 18] }, [29, -3, 54]);
const A_STEP = aAtP({ yaw: 132, pitch: 56, spine: 18, head: -12, hyaw: 0, ...lockAt(132, 0.3), fRW: R0, fyRW: 110, kRW: [0.8, 0.1, 0.5], fLW: LH_FL, fyLW: 150 }, [80, -42, 60]);
const B_UP1 = bAt({ ...LH_B, yaw: -8, pitch: 125, roll: 0, spine: 8, stw: 0, sbend: 0, head: -8, hyaw: -16, htilt: 0, hLW: [88, -4, 9], hRW: [82, -16, 9],
  fLW: [-18, 22, 22], fRW: [-16, -26, 24] }, [36, -3, 64]);
// the left foot steps in under him and A pivots to the right under the load; B's hips swing up over his head
const A_LOAD = aAtP({ yaw: 116, pitch: 34, spine: 14, head: -8, hyaw: 0, ...lockAt(116, 0.2), fRW: R0, fyRW: 100, kRW: [0.8, 0.2, 0.5], fLW: [62, -38, 26], fyLW: 120 }, [78, -38, 62]);
const B_UP2 = bAt({ ...LH_B, yaw: -22, pitch: 140, roll: 10, spine: 8, stw: 0, sbend: 0, head: -6, hyaw: -8, htilt: 0, hLW: [94, 2, 10], hRW: [88, -10, 10], eLW: [0.3, 0.3, -1], eRW: [0.3, -0.3, -1],
  fLW: [10, 22, 52], fRW: [14, -18, 58], fpL: -20, fpR: -20, kLW: [0.2, 0.5, 1], kRW: [0.2, 0.2, 1] }, [52, 0, 84]);
// A drives up off both feet; B's chest leaves the mat, his legs swing up
const A_DRIVE = aAtP({ yaw: 98, pitch: 22, spine: 8, head: -6, hyaw: 0, ...lockAt(98, 0.1), fRW: R0, fyRW: 95, kRW: [0.7, 0.4, 0.4], fLW: L0, fyLW: 90 }, [77, -34, 78]);
const B_UP3 = bAt({ ...LH_B, yaw: -48, pitch: 154, roll: 18, spine: 6, stw: 0, sbend: 0, head: 0, hyaw: 0, htilt: 0, hLW: [100, 6, 18], hRW: [94, -6, 14], eLW: [0.3, 0.6, -0.4], eRW: [0.3, -0.6, -0.4],
  fLW: [58, 36, 150], fRW: [72, 12, 142], fpL: 0, fpR: 0, kLW: [0, 0.6, 0.8], kRW: [0, 0.6, 0.8] }, [68, -4, 104]);
// the peak of the film: A upright, facing +y, hips under the load; B upside down, head by A's right knee, the hips at
// A's chest, the right leg bent over A's left shoulder and the left leg reaching up
const YAW = 90;
/** B carried in front of A: A's pelvis at `pa`, facing `yaw`; B's pelvis 30 cm in front of it. */
function carried(yaw, pa, o = {}) {
  const at = rel(pa, yaw, 30, 0, 114);
  const pose = { ...LH_B, yaw: yaw - 160, pitch: 165, roll: 20, twist: 0, spine: 6, stw: 0, sbend: 0, head: 10, hyaw: 0, htilt: 0,
    eLW: lat(yaw, -1, -0.4), eRW: lat(yaw, 1, -0.4), fRW: rel(at, yaw, -42, 22, 146), fLW: rel(at, yaw, 6, 8, 188), fpL: 20, fpR: 0, kLW: [0, 0, 1], kRW: [0, 0, 1], ...o };
  // the arms hang from the shoulders toward the mat, a little ahead of A's legs
  const p0 = bAt(pose, at), f = fwd(yaw), hang = s => [+(s[0] + 12 * f[0]).toFixed(1), +(s[1] + 12 * f[1]).toFixed(1), +Math.max(16, s[2] - 40).toFixed(1)];
  return bAt({ ...pose, hLW: hang(jointOf(p0, 'upperarm_l')), hRW: hang(jointOf(p0, 'upperarm_r')) }, at);
}
const walk = (pa, feet, o = {}) => aAtP({ yaw: YAW, pitch: 4, spine: 2, head: -6, hyaw: 10, ...lockAt(YAW, 0), fyRW: 95, fyLW: 85, ...feet, ...o }, pa);
const PK = [76, -32, 88];
const A_PEAK = walk(PK, { fRW: R0, fLW: L0 });
const B_PEAK = carried(YAW, PK);
// four steps forward, carrying him over the place where he lay, until A's back is to the centre of the pair
const L1 = [50, 0, 14], R1 = [76, 6, 14], L2 = [36, 30, 14], R2 = [66, 22, 14];
const P2 = [70, -18, 86], P4 = [64, -2, 86], P6 = [57, 16, 86], K2 = [51, 30, 82];
const A_S1 = walk([74, -26, 87], { fRW: R0, fLW: [56, -13, 24] }, { roll: -4 });
const A_S2 = walk(P2, { fRW: R0, fLW: L1 });
const A_S3 = walk([68, -12, 87], { fRW: [84, -16, 26], fLW: L1 }, { roll: 4 });
const A_S4 = walk(P4, { fRW: R1, fLW: L1 });
const A_S5 = walk([61, 6, 87], { fRW: R1, fLW: [43, 15, 24] }, { roll: -4 });
const A_S6 = walk(P6, { fRW: R1, fLW: L2 });
const A_S7 = walk([54, 22, 86], { fRW: [71, 14, 22], fLW: L2 }, { roll: 3 });
// K2: set on both feet, back to the centre, the hips sink for the throw
const A_SET = walk(K2, { fRW: R2, fLW: L2 }, { pitch: 8 });
const B_S2 = carried(YAW, P2), B_S4 = carried(YAW, P4), B_S6 = carried(YAW, P6), B_SET = carried(YAW, K2);// the throw: A looks over his right shoulder and turns the hips and shoulders right as he arches back; B goes up and
// over his right shoulder head first, still upside down, turning with him
const A_ARCH1 = aAtP({ yaw: 88, pitch: -6, roll: 12, spine: -6, stw: -15, head: 8, hyaw: -40, ...lockAt(88, 0.3), fRW: R2, fyRW: 95, fLW: L2, fyLW: 85 }, [52, 32, 78]);
const B_ARCH1 = bAt({ ...B_SET, yaw: -100, pitch: 172, roll: 15, hLW: [82, 46, 72], hRW: [72, 56, 68] }, [62, 54, 152]);
const A_ARCH2 = aAtP({ yaw: 84, pitch: -30, roll: 16, spine: -14, stw: -30, head: 24, hyaw: -70, htilt: -10, ...lockAt(84, 0.5), fRW: R2, fyRW: 95, fLW: L2, fyLW: 85 }, [54, 38, 66]);
const B_ARCH2 = bAt({ ...B_SET, yaw: -135, pitch: 172, roll: 22, head: 14, fLW: [44, 50, 196], fRW: [60, 54, 176], hLW: [92, -6, 62], hRW: [84, 4, 58], kLW: [0, 0.3, 1], kRW: [0, 0.3, 1] }, [80, 8, 152]);// B's shoulders land flat behind A, his hips over them and the legs coming over; A goes down on his right side
const A_FALL = aAt({ yaw: -40, pitch: 84, twist: 110, spine: 10, head: 4, hyaw: -20, hLW: [60, 26, 34], hRW: [74, 30, 20], eLW: [0, 0.5, 1], eRW: [0.3, 0.5, -1], fRW: [62, 74, 14], fyRW: 60, fLW: [38, 70, 14], fyLW: 70, kLW: [0, 0.5, 1], kRW: [0, 0.5, 1] }, [86, 26, 28]);
const B_LAND = bAt({ ...PB, yaw: 0, pitch: 150, twist: 180, roll: 0, spine: 20, head: 30, hyaw: 0, htilt: 0, hLW: [70, -36, 10], hRW: [54, 32, 14], eLW: [0, -0.6, 0.6], eRW: [0, 0.6, 0.6],
  fLW: [-10, -16, 120], fRW: [-4, 22, 116], fyL: 180, fyR: 180, fpL: 0, fpR: 0, kLW: [0, 0, 1], kRW: [0, 0, 1] }, [30, 2, 60]);
// the roll goes on: the hips come down toward -x, the legs fall; A lets go and turns toward his front beside B's head
const A_DOWN = aAt({ yaw: -50, pitch: 78, twist: 40, spine: 10, head: -10, hyaw: 10, hLW: [64, 12, 12], hRW: [88, 36, 12], fRW: [64, 108, 14], fyRW: -60, fLW: [30, 106, 14], fyLW: -40, fpL: -50, fpR: -50, kLW: [0.3, -0.3, 0.6], kRW: [0.4, -0.2, 0.6] }, [80, 26, 32]);
const B_ROLL = bAt({ ...PB, spine: 4, head: 10, hL: [50, -46, 14], hR: [48, 42, 18], fL: [-30, -22, 60], fR: [-26, 24, 66], kL: [-0.2, -0.3, 1], kR: [-0.2, 0.3, 1] }, [4, 0, 22]);
// A comes up on his knees and turns in toward B's chest; B turns in toward him to get a shoulder up
const A_UP = D(PA, { base: [52, 64], yaw: -70, pel: [0, 0, 44], pitch: 46, spine: 10, head: -16, hL: [60, 0, 40], hR: [56, -20, 36] });
const B_TURNIN = bAt({ ...PB, twist: 152, roll: 0, spine: -2, head: 4, hyaw: 20, hL: [44, -46, 20], hR: [36, 44, 14], fL: [-42, -24, 14], fR: [-40, 18, 20] }, [0, -2, 20]);
const A_TURN = D(PA, { base: [42, 60], yaw: -80, pel: [0, 0, 34], pitch: 74, spine: 12, head: -22, hL: [75, 5, 20], hR: O('thigh_r', [-14, -10, 8], { name: 'Right hand on the far thigh' }) });// A sinks his weight and B is flattened again; A's grips are seated afresh on the last key
const A_SINK = D(PA, { pel: [-2, 0, 32], pitch: 78, head: -26 });
const B_FLAT = D(PB, { twist: 172, spine: -6, head: 8 });

// ---- defense
// A cannot get the right foot over: B jams the head into the inside of A's right knee and drops the hips
const A_STUCK = aAt({ pitch: 64, spine: 22, head: -10, hyaw: -12, ...lockAt(150, 0.3), fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [40, -10, 70]);
const B_DROP = bAt({ ...LH_B, pitch: 102, spine: 10, head: -26, hyaw: -46, htilt: -16, hLW: [99, -34, 10], hRW: [92, -49, 10], fLW: [-40, 30, 16], fRW: [-38, -32, 16], fpL: -80, fpR: -80, kLW: [0.2, 0.5, -1], kRW: [0.2, -0.5, -1] }, [24, -3, 36]);
// A tries to rip him up anyway: the hips come up a hand and stop, A is pulled forward over him
const A_RIP = aAt({ pitch: 46, spine: 12, head: -4, hyaw: -10, ...lockAt(150, 0.3), fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [42, -11, 84]);
const B_HEAVY = bAt({ ...LH_B, pitch: 106, spine: 8, head: -24, hyaw: -46, htilt: -16, hLW: [99, -34, 10], hRW: [92, -49, 10], fLW: [-40, 30, 16], fRW: [-38, -32, 16], fpL: -80, fpR: -80, kLW: [0.2, 0.5, -1], kRW: [0.2, -0.5, -1] }, [25, -3, 41]);
// B's knees back on the mat, he flattens out wide; the lock slips off the belly, A's hands come onto his back
const A_SLIP = aAt({ pitch: 70, spine: 24, head: -16, hyaw: 0, hLW: [30, -12, 24], hRW: [34, 8, 26], eLW: lat(150, 1, 0.3), eRW: lat(150, -1, 0.3),
  fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [38, -8, 64]);
const B_FLATTEN = bAt({ ...PT_B, yaw: -6, spine: -8, head: -22, hyaw: -30, hLW: [96, -20, 9], hRW: [88, -40, 9], fLW: [-48, 34, 14], fRW: [-46, -32, 14] }, [22, -2, 16]);
// A gives the lock up: he lifts the right foot back over B's head and side-steps along B's right side to the hips
export const A_OUT = aAt({ pitch: 46, spine: 16, head: -20, hyaw: 10, hLW: [38, -12, 32], hRW: [40, 4, 32], eLW: lat(150, 1, 0.3), eRW: lat(150, -1, 0.3),
  fRW: [92, -10, 52], kRW: [0.4, 0.2, 1], fyRW: 140, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [40, -14, 84]);
export const A_ROUND = aAtP({ yaw: 96, pitch: 44, spine: 18, head: -22, hyaw: 0, hL: [24, 16, 56], hR: [24, -16, 56], fRW: [64, -44, 14], fyRW: 100, fLW: [36, -50, 14], fyLW: 90 }, [50, -50, 66]);
export const B_ARMS = bAt({ ...PT_B, yaw: -2, head: -26, hyaw: -10, hLW: [100, 8, 9], hRW: [98, -26, 9] }, [22, -1, 15]);
export const A_BACK = aAtP({ yaw: 64, pitch: 46, spine: 18, head: -24, hyaw: 20, hL: [26, 16, 52], hR: [26, -16, 52], fRW: [20, -42, 14], fyRW: 70, fLW: [-6, -46, 14], fyLW: 50 }, [8, -44, 64]);
// he steps the left leg over B's legs, behind the hips, and goes down to his knees to cover them again (PARTERRE)
export const A_OVERLEG = aAtP({ yaw: 30, pitch: 46, spine: 18, head: -24, hyaw: 16, hL: [28, 16, 50], hR: [28, -16, 50], fRW: [-4, -44, 14], fyRW: 30, fLW: [-26, 0, 50], kLW: [0.5, 0.5, 1], fyLW: 20 }, [-12, -26, 66]);
export const A_STRADDLE = aAtP({ yaw: 4, pitch: 54, spine: 20, head: -24, hyaw: 20, hL: [34, 16, 44], hR: [34, -16, 44], fRW: [-34, -42, 14], fyRW: -10, fLW: [-38, 44, 14], fyLW: 20 }, [-22, 2, 58]);
export const A_KNEE = D(PT_A, { pel: [0, 0, 38], pitch: 70, head: -22, hL: [44, 18, 24], hR: [44, -16, 24] });
export default move({
  id: 'ReverseLift', name: 'Reverse lift', side: 'R', from: 'LIFT_HOLD', to: 'NEARFALL', failTo: 'PARTERRE', actor: 'A',
  setup: [
    [0, LH_A, LH_B],
    [5, A_HITCH, B_SINK, { ease: 'inout' }],
    [10, A_SHIFT, B_DIG],
    [15, A_FREE, B_JAM, { easeA: 'out' }],
  ],
  success: [
    [17, A_OVER, B_OUT],
    [19, A_STEP, B_UP1, { easeA: 'in' }],
    [22, A_LOAD, B_UP2],
    [25, A_DRIVE, B_UP3, { ease: 'out' }],
    [30, A_PEAK, B_PEAK, { ease: 'out' }],
    [32, A_S1, null],
    [35, A_S2, B_S2],
    [37, A_S3, null],
    [40, A_S4, B_S4],
    [42, A_S5, null],
    [45, A_S6, B_S6],
    [47, A_S7, null],
    [50, A_SET, B_SET, { ease: 'out' }],
    [53, A_ARCH1, B_ARCH1, { ease: 'in' }],
    [56, A_ARCH2, B_ARCH2],
    [59, A_FALL, null],
    [60, null, B_LAND, { easeB: 'in' }],
    [64, A_DOWN, B_ROLL, { ease: 'out' }],
    [69, A_UP, B_TURNIN],
    [75, A_TURN, null],
    [81, A_SINK, B_FLAT, { ease: 'out' }],
    [88, PA, PB, { ease: 'inout', reseat: true }],
  ],
  defense: [
    [20, A_STUCK, B_DROP, { ease: 'out' }],
    [27, A_RIP, B_HEAVY, { ease: 'inout' }],
    [34, A_SLIP, B_FLATTEN, { ease: 'out' }],
    [38, A_OUT, null],
    [43, A_ROUND, B_ARMS],
    [48, A_BACK, null],
    [52, A_OVERLEG, null],
    [56, A_STRADDLE, null],
    [61, A_KNEE, null, { easeA: 'out' }],
    [68, PT_A, PT_B, { ease: 'out' }],
  ],
  marks: {
    setup: [[10, 'Weight shift']],
    success: [[19, 'Step over'], [30, 'Lift'], [50, 'Turn'], [56, 'Throw'], [60, 'Impact'], [61, 'Exposure'], [64, 'Roll end'], [75, 'Cover']],
    defense: [[20, 'Head buried'], [27, 'Lift stalls'], [34, 'Flat']],
  },
  // planted feet held by mat pins (tools/branch.mjs export), frames of this file: [wrestler, foot, first, last]
  footLock: {
    all: [['A', 'foot_l', 3, 15], ['A', 'foot_r', 3, 8]],
    S: [['A', 'foot_r', 20, 35], ['A', 'foot_l', 26, 30], ['A', 'foot_l', 36, 40], ['A', 'foot_r', 41, 45], ['A', 'foot_l', 46, 57], ['A', 'foot_r', 51, 57]],
    F: [['A', 'foot_r', 21, 35], ['A', 'foot_l', 20, 37]],
  },
});
