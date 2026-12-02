// Reverse lift (right): from the par terre position A spins to B's left side to face his feet, closes a reverse body
// lock under the belly and posts the right foot. Follow-through: A steps up on both feet, lifts B clear of the mat,
// turns him over in the air and throws him to the back, landing chest to chest in the near fall. Defense: B hooks the
// kneeling leg with the left arm and flattens with the legs split; A cannot stand up with him and spins back to the hips.
import { move, D, O } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { PA, PB } from '../../tools/poses_base.mjs';
import { PT_A, PT_B, place } from './poses.mjs';

// the reverse lock: A's left arm comes around B's far (right) side, the right arm around the near side
const REV_L = O('spine_01', [1, -3, -11], { name: 'Reverse lock, left hand' });
const REV_R = O('spine_01', [1, 4, -11], { name: 'Reverse lock, right hand' });
const elbows = { eLW: [0.3, -1, 0.5], eRW: [-0.2, 1, 0.1] };

// ---- setup
// (the elbow swivels of the first two keys are given as numbers: direction hints land on the far side of +-180 degrees
// there and the elbows would swing the long way round, through B's back, between the keys)
// A comes up off the hips: both hands let go and lift over B's back, the right knee leaves the mat to step over the legs
const A_LIFT = place({ yaw: -30, pitch: 71, spine: 20, head: -24, hyaw: 22, hLW: [34, 4, 44], hRW: [12, 6, 42], eL: 120, eR: 60,
  fLW: [-24, 66, 12], kLW: [0.8, -0.3, -0.5], fRW: [-46, -8, 22], kRW: [0.8, -0.4, 0.4], fpL: -70, fpR: -40, fyLW: -30, fyRW: -20 }, [32, 2, 41]);
// A half way round: chest still on the hips, body across B, left arm over the back to the far side
const A_PIVOT = place({ yaw: -66, pitch: 70, spine: 20, head: -24, hyaw: 20,
  hL: O('spine_01', [0, -17, 5], { name: 'Left arm over the back' }), hR: O('thigh_l', [3, 9, -7], { name: 'Right arm around the hips' }), eL: 172, eRW: [-0.6, 0.6, -0.2],
  fLW: [22, 78, 12], kLW: [0.3, -0.9, -0.25], fRW: [-26, 30, 28], kRW: [0.4, -0.4, 0.8], fpL: -70, fpR: -30, fyLW: -70, fyRW: -40 }, [20, 2, 39]);
// three quarters round: the left arm hooks down the far flank, the right hand digs under the near side, right foot landing
const A_REACH = place({ yaw: -98, pitch: 62, spine: 22, head: -22, hyaw: 0, shL: 15,
  hL: O('spine_01', [0, -15, -6], { name: 'Left arm around the far side' }), hR: O('spine_01', [2, 13, -7], { name: 'Right arm around the near side' }), eLW: [0.4, -1, 0.6], eRW: [-0.4, 1, 0.2],
  fLW: [41, 61, 12], kLW: [-0.08, -0.85, -0.4], fpL: -70, fyLW: -100, fRW: [6, 46, 14], kRW: [-0.3, -0.7, 0.6], fpR: -10, fyRW: -100 }, [22, 3, 43]);
// B feels the weight leave the hips: hands pulled in under the chest, legs wide, starting to come up on the elbows
const B_BASE = D(PT_B, { pel: [0, 0, 16], spine: -18, head: -30, hyaw: 26, hL: [56, 22, 8], hR: [58, -24, 8], eL: [-0.8, 0.5, 0.1], eR: [-0.8, -0.5, 0.1], fL: [-70, 36, 12], fR: [-70, -32, 12] });
// boundary: A faces B's feet at his left side, lock closed under the belly, right foot posted beside the waist
const A_LOCK = place({ yaw: -122, pitch: 58, spine: 22, head: -20, hyaw: -20, hL: REV_L, hR: REV_R, ...elbows,
  fRW: [34, 37, 14], kRW: [-0.6, -0.5, 0.6], fpR: 0, fyRW: -130, fLW: [62, 50, 12], kLW: [-0.55, -0.8, -0.05], fpL: -70, fyLW: -120 }, [24, 3, 46]);
const B_HEAVY = D(PT_B, { base: [22, 1], pel: [0, 0, 15], spine: -8, head: -14, hyaw: 34, hL: [70, 26, 8], hR: [64, -34, 8], eL: [-0.4, 1, 0.1], eR: [-0.4, -1, 0.1], fL: [-68, 40, 12], fR: [-68, -36, 12] });

// ---- follow-through
// A steps up into a squat on both feet; B's hips come off the mat, hands and toes still down
const B_HIPS = D(PT_B, { base: [22, 3], pel: [0, 0, 47], pitch: 114, spine: 8, head: -26, hyaw: 20,
  hL: [58, 26, 8], hR: [58, -24, 8], eL: [-0.5, 0.8, 0.3], eR: [-0.5, -0.8, 0.3], fL: [-60, 30, 12], fR: [-60, -28, 12], fpL: -70, fpR: -70, kL: [0.3, 0.3, -1], kR: [0.3, -0.3, -1] });
const A_SQUAT = place({ yaw: -122, pitch: 52, spine: 20, head: -16, hyaw: -10, hL: REV_L, hR: REV_R, ...elbows,
  fRW: [34, 42, 14], kRW: [-0.6, -0.7, 0.4], fpR: 0, fyRW: -130, fLW: [64, 46, 14], kLW: [-0.3, -0.9, 0.3], fpL: -20, fyLW: -110 }, [26, 9, 74]);
// A stands and arches: B hangs from the lock, belly down, clear of the mat, reaching for it
const B_AIR = D(PT_B, { base: [28, 16], pel: [0, 0, 106], pitch: 118, spine: 34, head: 4, hyaw: 20,
  hL: [50, 26, 52], hR: [54, -22, 46], eL: [-0.3, 0.8, 0.5], eR: [-0.3, -0.8, 0.5], fL: [-50, 22, 66], fR: [-58, -18, 84], fpL: -40, fpR: -40, kL: [0.3, 0.2, -1], kR: [0.3, -0.2, -1] });
const A_STAND = place({ yaw: -118, pitch: 4, spine: 4, head: -10, hyaw: -10, hL: REV_L, hR: REV_R, ...elbows,
  fRW: [34, 42, 14], kRW: [-0.6, -0.8, 0.1], fyRW: -130, fLW: [64, 46, 14], kLW: [-0.2, -1, 0.1], fyLW: -110 }, [38, 36, 132]);
// A turns and throws: B is rolled over in the arms, belly toward A, on the way down
const B_TURNED = D(PT_B, { base: [14, 6], pel: [0, 0, 70], pitch: 106, twist: 88, spine: 18, head: 10, hyaw: 0,
  hL: [36, 22, 104], eL: [-0.5, 0.3, 0.8], hR: [56, 14, 30], eR: [-0.6, -0.4, -0.3], fL: [-56, 20, 84], fR: [-60, -8, 52], fyL: 90, fyR: 90, fpL: -30, fpR: -30, kL: [0.3, 1, 0.2], kR: [0.3, 1, -0.2] });
const A_THROW = place({ yaw: -104, pitch: 46, spine: 22, head: -14, hyaw: 0,
  hL: O('spine_02', [2, -15, 2], { name: 'Left arm around the back' }), hR: O('spine_01', [-6, 8, -6], { name: 'Right hand under the hip' }), eLW: [0.6, 0.3, 0.6], eRW: [-0.6, 0.6, -0.3],
  fRW: [30, 52, 14], kRW: [-0.6, -0.8, 0.1], fyRW: -120, fLW: [64, 46, 14], kLW: [0.1, -1, 0.1], fyLW: -100 }, [28, 16, 104]);
// B lands flat on the back; A sprawls the legs away and comes down chest to chest
const B_SLAM = D(PB, { base: [3, 0], pel: [0, 0, 22], pitch: 93, twist: 174, spine: 4, head: 16,
  hL: [50, -44, 14], hR: [46, 40, 18], fL: [-40, -20, 44], fR: [-44, 22, 50], fyL: 180, fyR: 180, fpL: -30, fpR: -30, kL: [-0.2, -0.3, 1], kR: [-0.2, 0.3, 1] });
const A_DROP = D(PA, { base: [38, 54], yaw: -94, pel: [0, 0, 46], pitch: 66, spine: 16, head: -20, fL: [-44, 26, 13], fR: [-48, -26, 13], fpL: -40, fpR: -40 });
// B bridges once under the weight, A settles
const B_KICK = D(PB, { pel: [0, 0, 24], pitch: 80, spine: -16, head: -16, hL: [50, -50, 14], hR: [48, 44, 16], fL: [-40, -24, 14], fR: [-40, 26, 14] });
const A_HEAVY = D(PA, { pel: [-2, 0, 36], pitch: 74, head: -22 });

// ---- defense
// B throws the left arm out around the ankle of A's kneeling leg, so the foot cannot step up, and drops flat, legs split
const HOOK = O('foot_l', [3, 3, 2], { name: 'Left arm hooked around the ankle' });
const B_HOOK = D(B_HEAVY, { base: [23, 3], pel: [0, 0, 15], twist: 6, spine: -4, stw: 14, head: -6, hyaw: 50, hL: HOOK, eL: [0.6, 0.6, -0.4], hR: [70, -30, 8], fL: [-60, 50, 12], fR: [-64, -46, 12] });
// A tries to stand: the hooked foot cannot move and B's hips only come a hand high
const A_STRAIN = place({ yaw: -122, pitch: 72, spine: 14, head: -2, hyaw: -10, hL: REV_L, hR: REV_R, ...elbows,
  fRW: [34, 37, 14], kRW: [-0.7, -0.5, 0.4], fpR: 0, fyRW: -130, fLW: [62, 50, 12], kLW: [-0.55, -0.8, -0.3], fpL: -60, fyLW: -120 }, [27, 5, 50]);
const B_STUCK = D(B_HOOK, { pel: [0, 0, 22], pitch: 94, twist: 8, spine: -2, head: -10 });
// B pulls the ankle in and sinks: A is tipped back onto the knee and loses the lock
const B_SINK = D(B_HOOK, { base: [24, 4], pel: [0, 0, 14.5], twist: 2, fL: [-56, 54, 12], fR: [-62, -48, 12] });
const A_TIPPED = place({ yaw: -112, pitch: 64, spine: 20, head: -18, hyaw: 10, hL: O('spine_01', [0, -8, 14], { name: 'Left hand on the back' }), hR: O('thigh_l', [3, 9, -7], { name: 'Right arm around the hips' }), eLW: [0.6, -0.3, 0.8], eRW: [-0.6, 0.6, -0.2],
  fRW: [40, 46, 12], kRW: [-0.6, -0.7, -0.4], fpR: -60, fyRW: -120, fLW: [62, 50, 12], kLW: [-0.55, -0.8, -0.2], fpL: -70, fyLW: -120 }, [22, 4, 42]);
const B_LOOSE = D(PT_B, { base: [22, 1], spine: -10, head: -24, hyaw: 20, hL: [70, 26, 8], hR: [74, -22, 8], fL: [-68, 36, 12], fR: [-68, -34, 12] });
// A gives it up and spins back behind the hips, hands coming over the back to the hips again
const A_BACK = place({ yaw: -50, pitch: 72, spine: 20, head: -26, hyaw: 20, hLW: [30, 16, 36], hRW: [16, -8, 38], eLW: [0.2, 0.7, 0.7], eRW: [-0.6, -0.5, 0.6],
  fLW: [4, 80, 12], kLW: [0.5, -0.8, -0.25], fRW: [-40, 20, 28], kRW: [0.5, -0.3, 0.8], fpL: -70, fpR: -30, fyLW: -50, fyRW: -30 }, [24, 3, 39]);

export default move({
  id: 'ReverseLift', name: 'Reverse lift', side: 'R', from: 'PARTERRE', to: 'NEARFALL', failTo: 'PARTERRE', actor: 'A',
  share: { frame: 16, mode: 'avg', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, PT_A, PT_B],
    [3, A_LIFT, null],
    [6, A_PIVOT, null, { ease: 'out' }],
    [9, null, B_BASE],
    [11, A_REACH, null],
    [15, A_LOCK, B_HEAVY, { easeA: 'in' }],
  ],
  success: [
    [20, A_SQUAT, B_HIPS, { ease: 'out' }],
    [26, A_STAND, B_AIR],
    [31, A_THROW, B_TURNED, { ease: 'in' }],
    [36, A_DROP, B_SLAM],
    [41, ENDRUN(A_HEAVY), B_KICK, { ease: 'out' }],
    [47, PA, PB],
  ],
  defense: [
    [18, null, B_HOOK, { ease: 'out' }],
    [21, A_STRAIN, null, { ease: 'out' }],
    [22, null, B_STUCK],
    [27, A_TIPPED, B_SINK, { easeB: 'out' }],
    [33, A_BACK, B_LOOSE],
    [40, PT_A, PT_B, { ease: 'out' }],
  ],
  marks: { setup: [[15, 'Reverse lock']], success: [[26, 'Lift'], [31, 'Throw'], [36, 'Back on the mat']], defense: [[18, 'Leg hooked'], [27, 'Flat']] },
});
