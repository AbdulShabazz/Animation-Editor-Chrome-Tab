// Lift (right), the Left / Right Lift of the Par Terre Series (redone 2026-12-03; a move since then: Success and Fail
// share the setup). From the par terre position A comes up off the hips, steps over B's legs and walks up B's right
// side to his shoulder, faces his feet across the back and gets his arms round the waist (the boundary).
// B feels it coming and defends as the rules allow: he flattens and widens, turns his head into A's legs and pushes
// his arms in between them; he never touches the lock or A's arms (moves/br_parterre/poses.mjs, UWW Art. 44).
// Success: A sits under and pulls, closes the lock under the belly as the hips come up, drives up and pops B's hips off
// the mat although B buries his head and arms between his legs and drops his weight; A hitches him back up and holds him
// in LIFT_HOLD, where the Lift Series starts (moves/parterre/ReverseLift.mjs; the last frame here is its first frame).
// Fail: B's defence holds: he shuffles the hips away from A's pull, stays flat and wide with the head and arms buried
// between A's legs; the hips never leave the mat, A gives up and goes back to cover the hips (PARTERRE).
import { move, D, O } from '../../tools/dsl.mjs';
import { PT_A, PT_B } from '../parterre/poses.mjs';
import { A_OUT, A_ROUND, B_ARMS, A_BACK, A_OVERLEG, A_STRADDLE, A_KNEE } from '../parterre/ReverseLift.mjs';
import { aAt, aAtP, bAt, lat, lockAt, LH_A, LH_B, LH_FR, LH_FL } from './poses.mjs';

// B flat on the mat leaves no room under the belly: until the hips come up, A's hands are round both sides of the waist
const SIDES = { hL: O('spine_01', [0, -15, -3], { name: 'Left hand round the near side', blendIn: 1 }), hR: O('spine_01', [2, 15, -3], { name: 'Right hand round the far side', blendIn: 1, bySex: { Female: [2, 12, 0] } }),
  eLW: lat(150, 1, 0.3), eRW: lat(150, -1, 0.3) };

// ---- setup: A comes up and round to B's right shoulder; B reads it and starts his defence
// hands on the lower back, A comes up on his feet over the hips
const A_RISE = aAtP({ yaw: 6, pitch: 56, spine: 20, head: -24, hyaw: 10, hLW: [26, 8, 24], hRW: [26, -10, 24],
  fLW: [-50, 40, 14], fyLW: 20, fRW: [-52, -40, 14], fyRW: -10, kLW: [0.8, 0.5, 0.3], kRW: [0.8, -0.5, 0.3] }, [-22, 0, 52]);
const B_UPHEAD = bAt({ ...PT_B, head: -36, hLW: [100, 18, 9], hRW: [100, -18, 9] }, [22, 0, 15]);
// the left foot swings over B's legs to his right side
const A_SWING = aAtP({ yaw: 24, pitch: 54, spine: 20, head: -24, hyaw: 10, hL: [34, 16, 40], hR: [34, -16, 40],
  fLW: [-26, -4, 42], fyLW: 0, kLW: [0.6, 0.2, 1], fRW: [-52, -40, 14], fyRW: -10, kRW: [0.8, -0.5, 0.3] }, [-16, -16, 60]);
const A_SIDE = aAtP({ yaw: 52, pitch: 56, spine: 20, head: -24, hyaw: 10, hL: [34, 16, 40], hR: [34, -16, 40],
  fLW: [0, -46, 14], fyLW: 40, fRW: [-52, -40, 14], fyRW: 20 }, [-14, -34, 62]);
// up B's right side: right foot, then left foot; the arms reach round the waist
const A_UP1 = aAtP({ yaw: 74, pitch: 58, spine: 20, head: -22, hyaw: 10, hL: [36, 16, 38], hR: [36, -16, 38],
  fLW: [0, -46, 14], fyLW: 50, fRW: [-12, -58, 26], fyRW: 70 }, [-2, -42, 64]);
const A_UP2 = aAtP({ yaw: 92, pitch: 60, spine: 20, head: -22, hyaw: 10, hL: [40, 14, 34], hR: [40, -14, 34],
  fLW: [0, -46, 14], fyLW: 70, fRW: [34, -56, 14], fyRW: 90 }, [16, -48, 64]);
const B_FEEL = bAt({ ...PT_B, yaw: -2, spine: -14, head: -30, hyaw: -18, hLW: [96, 26, 9], hRW: [96, -26, 9], fLW: [-46, 32, 14], fRW: [-46, -32, 14] }, [22, 0, 15]);
const A_UP3 = aAtP({ yaw: 118, pitch: 64, spine: 20, head: -20, hyaw: 6, hLW: [34, -2, 18], hRW: [38, 10, 18], eLW: lat(118, 1, 0.3), eRW: lat(118, -1, 0.3),
  fLW: [36, -54, 26], fyLW: 110, fRW: [34, -56, 14], fyRW: 100 }, [40, -52, 64]);
const A_UP4 = aAtP({ yaw: 132, pitch: 66, spine: 20, head: -18, hyaw: 6, hLW: [34, -4, 16], hRW: [36, 8, 16], eLW: lat(132, 1, 0.3), eRW: lat(132, -1, 0.3),
  fLW: LH_FL, fyLW: 170, fRW: [34, -56, 14], fyRW: 110 }, [56, -48, 62]);
const B_TURN = bAt({ ...PT_B, yaw: -6, spine: -12, head: -26, hyaw: -32, htilt: -6, hLW: [98, 10, 9], hRW: [98, -24, 9], fLW: [-46, 32, 14], fRW: [-46, -32, 14] }, [22, -1, 15]);
// the right foot goes round B's head and the arms close round the waist
const A_ROUNDHEAD = aAt({ yaw: 140, pitch: 70, spine: 20, head: -16, hyaw: 6, hL: [46, 10, 30], hR: [46, -10, 30], eLW: lat(140, 1, 0.3), eRW: lat(140, -1, 0.3),
  fLW: LH_FL, fyLW: 170, fRW: [98, -30, 36], fyRW: 120, kRW: [0.3, 0.2, 1] }, [40, -12, 62]);
// boundary: arms round the waist, feet set; B flat and wide, the head turned into A's legs, the arms pushing in between
const A_LOCKED = aAt({ pitch: 66, spine: 22, head: -16, hyaw: 6, ...SIDES, fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [36, -7, 58]);
const B_BURY = bAt({ ...PT_B, yaw: -10, spine: -6, head: -24, hyaw: -38, htilt: -8, hLW: [94, -22, 9], hRW: [86, -38, 9], fLW: [-46, 34, 14], fRW: [-46, -34, 14] }, [22, -1, 16]);

// ---- follow-through: the hips come off the mat
// A sits under and pulls, the lock closes under the belly; B shuffles the knees in to keep his weight down, the head
// and arms go through A's legs
const A_PULL = aAt({ pitch: 68, spine: 22, head: -14, hyaw: 6, ...lockAt(150, 0.3), fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [38, -8, 64]);
const B_S1 = bAt({ ...LH_B, pitch: 100, spine: 10, head: -32, hyaw: -36, fLW: [-40, 30, 16], fRW: [-38, -32, 16], kLW: [0.2, 0.5, -1], kRW: [0.2, -0.5, -1] }, [24, -2, 30]);
// A drives his hips up; B's hips follow, his chest stays down
const A_DRIVE = aAt({ pitch: 62, spine: 20, head: -12, hyaw: 6, ...lockAt(150, 0.3), fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [40, -8, 72]);
const B_S2 = bAt({ ...LH_B, pitch: 106, spine: 12, head: -20, hyaw: -36 }, [25, -2, 42]);
// the pop: B's hips high, toes dragging
const A_POP = aAt({ pitch: 60, spine: 20, head: -12, hyaw: 4, ...lockAt(150, 0.3), fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [41, -8, 77]);
const B_S3 = bAt({ ...LH_B, pitch: 114, spine: 14, head: -12, hyaw: -36 }, [26, -2, 54]);
// B drops his weight, A sinks with it and hitches him back up
const A_SAG = aAt({ pitch: 66, spine: 22, head: -16, hyaw: 6, ...lockAt(150, 0.3), fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [39, -8, 70]);
const B_S4 = bAt({ ...LH_B, pitch: 108, spine: 12, head: -18, hyaw: -40 }, [25, -2, 45]);

// ---- defense: the hips stay on the mat
// B shuffles the hips away from the pull, flat and wide, head and arms between A's legs
const A_PULLF = aAt({ pitch: 70, spine: 22, head: -14, hyaw: 6, roll: 4, ...SIDES, fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [36, -6, 58]);
const B_SCOOT = bAt({ ...PT_B, yaw: -14, spine: -4, head: -22, hyaw: -40, htilt: -8, hLW: [95, -24, 9], hRW: [87, -40, 9], fLW: [-44, 40, 14], fRW: [-46, -26, 14] }, [22, 6, 16]);
// A pulls again; the hips come up a hand and drop back
const A_STRAIN = aAt({ pitch: 62, spine: 20, head: -10, hyaw: 4, ...SIDES, fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [38, -7, 64]);
const B_HAND = bAt({ ...PT_B, yaw: -12, pitch: 96, spine: -2, head: -22, hyaw: -40, htilt: -8, hLW: [95, -24, 9], hRW: [87, -40, 9], fLW: [-44, 40, 14], fRW: [-46, -26, 14] }, [22, 4, 24]);
const B_WIDE = bAt({ ...PT_B, yaw: -10, spine: -8, head: -24, hyaw: -38, htilt: -8, hLW: [95, -24, 9], hRW: [87, -40, 9], fLW: [-46, 40, 14], fRW: [-46, -34, 14] }, [22, 2, 15]);
// A gives up (the return of moves/parterre/ReverseLift.mjs)
const A_GIVE = aAt({ pitch: 70, spine: 24, head: -16, hyaw: 0, hLW: [30, -12, 24], hRW: [34, 8, 26], eLW: lat(150, 1, 0.3), eRW: lat(150, -1, 0.3),
  fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [38, -8, 64]);

export default move({
  id: 'LiftHold', name: 'Lift', side: 'R', from: 'PARTERRE', to: 'LIFT_HOLD', failTo: 'PARTERRE', actor: 'A',
  setup: [
    [0, PT_A, PT_B],
    [4, A_RISE, B_UPHEAD, { ease: 'out' }],
    [7, A_SWING, null],
    [10, A_SIDE, null],
    [13, A_UP1, B_FEEL],
    [16, A_UP2, null],
    [19, A_UP3, null],
    [22, A_UP4, B_TURN],
    [26, A_ROUNDHEAD, null],
    [30, A_LOCKED, B_BURY, { easeA: 'out' }],
  ],
  success: [
    [36, A_PULL, B_S1, { ease: 'out' }],
    [44, A_DRIVE, B_S2],
    [52, A_POP, B_S3, { ease: 'out' }],
    [60, A_SAG, B_S4, { ease: 'inout' }],
    [70, LH_A, LH_B, { ease: 'inout', reseat: true }],
  ],
  defense: [
    [36, A_PULLF, B_SCOOT, { ease: 'out' }],
    [43, A_STRAIN, B_HAND, { ease: 'inout' }],
    [49, A_GIVE, B_WIDE, { ease: 'out' }],
    [54, A_OUT, null],
    [59, A_ROUND, B_ARMS],
    [64, A_BACK, null],
    [68, A_OVERLEG, null],
    [72, A_STRADDLE, null],
    [77, A_KNEE, null, { easeA: 'out' }],
    [84, PT_A, PT_B, { ease: 'out' }],
  ],
  marks: {
    setup: [[10, 'Step over'], [30, 'Arms round']],
    success: [[36, 'Lock'], [44, 'Head buried'], [52, 'Lift'], [60, 'Heavy']],
    defense: [[36, 'Shuffle'], [49, 'Break'], [77, 'Cover']],
  },
  // planted feet held by mat pins (tools/branch.mjs export), frames of this file: [wrestler, foot, first, last]
  footLock: {
    all: [['A', 'foot_r', 5, 10], ['A', 'foot_l', 11, 16], ['A', 'foot_r', 17, 23], ['A', 'foot_l', 24, 30]],
    S: [['A', 'foot_r', 33, 66], ['A', 'foot_l', 35, 66]],
    F: [['A', 'foot_r', 33, 51], ['A', 'foot_l', 35, 54]],
  },
});
