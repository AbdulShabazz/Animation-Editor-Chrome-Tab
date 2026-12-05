// Lift (right), the Left / Right Lift of the Par Terre Series (redone 2026-12-03; a move since then: Success and Fail
// share the setup). From the par terre position A spins on his knees round B's right hip to his shoulder, comes up on
// his feet facing B's feet across the back and gets his arms round the waist (the boundary).
// B feels it coming and defends as the rules allow: he flattens and widens, turns his head into A's legs and pushes
// his arms in between them; he never touches the lock or A's arms (moves/br_parterre/poses.mjs, UWW Art. 44).
// Success: A sits under and pulls, closes the lock under the belly as the hips come up, drives up and pops B's hips off
// the mat although B buries his head and arms between his legs and drops his weight; A hitches him back up and holds him
// in LIFT_HOLD, where the Lift Series starts (moves/parterre/ReverseLift.mjs; the last frame here is its first frame).
// Fail: B's defence holds: he shuffles the hips away from A's pull, stays flat and wide with the head and arms buried
// between A's legs; the hips never leave the mat, A gives up, drops to his knees and spins back to cover the hips
// (PARTERRE).
import { move, D, O } from '../../tools/dsl.mjs';
import { PT_A, PT_B } from '../parterre/poses.mjs';
import { B_ARMS } from '../parterre/ReverseLift.mjs';
import { aAt, aAtP, bAt, lat, lockAt, LH_A, LH_B, LH_FR, LH_FL, KN1L, KN2, KN3, KN4, KR1L, KR2, KR3, KR4, A_DROP } from './poses.mjs';
import { between } from '../_settle.mjs';   // settle keys at the ends of clips (2026-12-04)

// B flat on the mat leaves no room under the belly: until the hips come up, A's hands are round both sides of the waist
const SIDES = { hL: O('spine_01', [0, -15, -3], { name: 'Left hand round the near side', blendIn: 1 }), hR: O('spine_01', [2, 15, -3], { name: 'Right hand round the far side', blendIn: 1, bySex: { Female: [2, 12, 0] } }),
  eLW: lat(150, 1, 0.3), eRW: lat(150, -1, 0.3) };

// ---- setup: A spins on his knees round B's right hip to his shoulder and comes up into the lock; B reads it and
// starts his defence (at most three steps per wrestler and clip, Mr Shabazz 2026-12-03: the spin is one move)
const B_UPHEAD = bAt({ ...PT_B, head: -36, hLW: [100, 18, 9], hRW: [100, -18, 9] }, [22, 0, 15]);
const B_FEEL = bAt({ ...PT_B, yaw: -2, spine: -14, head: -30, hyaw: -18, hLW: [96, 26, 9], hRW: [96, -26, 9] }, [22, 0, 15]);
const B_TURN = bAt({ ...PT_B, yaw: -6, spine: -12, head: -26, hyaw: -32, htilt: -6, hLW: [98, 10, 9], hRW: [100, -14, 9] }, [22, -1, 15]);
// A comes up off his knees at B's shoulder, the right foot going round B's head; the arms reach for the waist
const A_RISE = aAtP({ yaw: 145, pitch: 66, spine: 20, head: -18, hyaw: 6, hL: [46, 10, 30], hR: [46, -10, 30], eLW: lat(145, 1, 0.3), eRW: lat(145, -1, 0.3),
  fLW: LH_FL, fyLW: 170, fRW: [100, -26, 34], fyRW: 120, kRW: [0.3, 0.2, 1] }, [76, -44, 56]);
const A_STAND = aAt({ yaw: 148, pitch: 68, spine: 20, head: -16, hyaw: 6, hL: [46, 10, 30], hR: [46, -10, 30], eLW: lat(148, 1, 0.3), eRW: lat(148, -1, 0.3),
  fLW: LH_FL, fyLW: 170, fRW: LH_FR, fyRW: 120, kRW: [-0.5, 0.6, 0.6], kLW: [-0.5, -0.8, 0.5] }, [40, -12, 62]);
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
// A gives up: the lock slips off, he drops to his knees and spins back round B's right side to cover the hips
const A_GIVE = aAt({ pitch: 70, spine: 24, head: -16, hyaw: 0, hLW: [30, -12, 24], hRW: [34, 8, 26], eLW: lat(150, 1, 0.3), eRW: lat(150, -1, 0.3),
  fRW: LH_FR, kRW: [-0.5, 0.6, 0.6], fyRW: 120, fLW: LH_FL, kLW: [-0.5, -0.8, 0.5], fyLW: 170 }, [38, -8, 64]);
export default move({
  id: 'LiftHold', name: 'Lift', side: 'R', from: 'PARTERRE', to: 'LIFT_HOLD', failTo: 'PARTERRE', actor: 'A',
  setup: [
    [0, PT_A, PT_B],
    // (start, 2026-12-04, the first segment only: A's timing into his first key starts slower from rest and makes it up
    // by the key; his left foot left frame 0 at up to 8 cm a frame. The key stays on frame 4: a frame later, the next
    // quarter of the spin whips the left knee at 27 cm a frame)
    [4, KN1L, B_UPHEAD, { easeA: [0.55, 0, 0.65, 0.55] }],
    [8, KN2, null],
    [12, KN3, B_FEEL],
    [16, KN4, null],
    [20, A_RISE, B_TURN],
    [25, A_STAND, null],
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
    [52, A_DROP, null],
    [55, KR4, null],
    [60, KR3, B_ARMS],
    [65, KR2, null],
    [70, KR1L, null],
    // the settle (2026-12-04, the tail only): A is 90 % of the way into PARTERRE 3 frames before the end; his feet still
    // slid 1.5 to 3 cm per frame on the last frames
    [74, between(KR1L, PT_A, 0.9), null, { easeA: 'out' }],
    [77, PT_A, PT_B, { ease: 'out', easeA: 'inout' }],
  ],  marks: {
    setup: [[8, 'Spin'], [20, 'Up'], [30, 'Arms round']],
    success: [[36, 'Lock'], [44, 'Head buried'], [52, 'Lift'], [60, 'Heavy']],
    defense: [[36, 'Shuffle'], [49, 'Break'], [70, 'Cover']],
  },
  // planted feet held by mat pins (tools/branch.mjs export), frames of this file: [wrestler, foot, first, last]
  calm: false,      // the choreography Mr Shabazz asked for, step for step, with the planted feet of footLock (2026-12-03)
  footLock: {
    all: [['A', 'foot_l', 22, 30], ['A', 'foot_r', 26, 30]],
    S: [['A', 'foot_r', 35, 66], ['A', 'foot_l', 35, 66]],
    F: [['A', 'foot_r', 35, 49], ['A', 'foot_l', 35, 49]],
  },
});
