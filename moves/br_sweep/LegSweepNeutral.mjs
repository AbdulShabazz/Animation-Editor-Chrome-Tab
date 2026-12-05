// Foot sweep from neutral (right): B gives ground, one walking step back with the rear foot, upright, hands guarding.
// A closes with one deep step of the lead foot, forward and to his left, and takes the collar with the right hand and
// B's right elbow with the left. As B's lead (left) foot comes off the mat to follow his retreat, A's right sole
// catches the ankle and carries it across while the hands wheel the upper body the other way. B goes down onto the
// left hip, posts and turns to his base; A brings the sweeping leg back under him and covers behind the hips (TOP).
// Defense: B lifts the lead foot over the sweep, pulls it back out of reach and shoves the collar arm off; A's leg
// swings through, comes back to its own mark, and both recover their stances (NEUTRAL).
// Steps: A lead foot in, sweeping foot to its place (TOP's, or its own mark), lead foot to its place; B rear foot
// back, the swept (or lifted) foot, both feet to the base (or the rear foot back up).
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB, OA, OB } from '../../tools/poses_base.mjs';
import { W, heel, AL0, AR0, BL0, BR0, OAR, FW } from './poses.mjs';

const AL1 = [4, 30, 14];                           // A's lead foot after the deep step in
const BR1 = [102, 15, 14];                         // B's rear foot after the step back
const aL = { fL: AL1, fwL: 0 }, aR = { fR: AR0, fwR: FW.AR }, oaR = { fR: OAR, fwR: FW.OAR };
const bL = { fL: BL0, fwL: FW.BL }, bR = { fR: BR1, fwR: FW.BR };

const collar = O('neck_01', [6, 1, 4], { name: 'Right hand on the collar' });
const sleeve = O('lowerarm_r', [0, 0, 2], { name: 'Left hand on the elbow' });
const bArm = O('lowerarm_r', [1, 3, -2], { name: 'Left hand inside the collar arm' });
const BACK = O('spine_03', [-8, 4, 10], { name: 'Right hand on the back' });
const HIP_R = O('spine_01', [6, -10, -2], { name: 'Right hand on the far hip' });
const HIP_L = O('spine_01', [0, 8, 8], { name: 'Left hand on the near hip' });
const BACK_L = O('spine_02', [0, 10, 8], { name: 'Left hand on the back' });
const WAIST = O('spine_01', [7, -13, -7], { name: 'Right arm around the waist' });      // a hair off OA's own
const NEAR_ARM = O('upperarm_l', [5, 2, -12], { name: 'Left hand on the near arm' });   // a hair off OA's own
const post = [66, -56, 9];                         // B's posted left hand
const sit = { kL: [-0.7, 0.4, 0.6], kR: [-0.7, 0.4, 0.7] };   // B's knees while he sits on the left hip (pair space)
// A's right leg half way through its swing: the foot goes round the outside of B's lead foot, so it meets the ankle from the side
const swing = hR => W({ base: [11, 14], yaw: -7, pel: [0, 0, 73], pitch: 12, roll: -6, spine: 17, stw: -4, head: -23, fpR: 5, hL: sleeve },
  { fL: AL1, fwL: 0, fR: [34, -36, 18], fwR: 30, hR });
const wide = { kL: [0.6, 0.6, -0.6], kR: [0.6, -0.6, -0.6] }; // B's knees drawn up wide under the hips (body frame)

export default move({
  id: 'LegSweepNeutral', name: 'Foot sweep from neutral', side: 'R', from: 'NEUTRAL', to: 'TOP', failTo: 'NEUTRAL', actor: 'A',
  // the keys just before a foot is put down (9, 42, 43, 55: the curves do not carry the foot past its place), the last
  // keys of a planted foot before it steps (49, 50: it does not creep first), B's lead foot still flat (16), and his
  // fall and settle on the hip (35, 39, 42: the hips come down once and stay down)
  calm: { keep: [9, 16, 35, 39, 42, 43, 49, 50, 55] },
  setup: [
    [0, NA, NB],
    // B gives ground: the rear foot steps back, the hips drift after it, the hands stay up
    [5, null, W({ base: [72, 0], yaw: 180, pel: [0, 0, 73], pitch: 28, spine: 25, head: -34 },
      { ...bL, fR: [93, 16, 21], fwR: FW.BR, hL: [30, -15, 96], hR: [30, 15, 96] })],
    // A follows with one deep step of the lead foot, forward and to his left
    [6, W({ base: [-58, 4], pel: [0, 0, 71], pitch: 31, spine: 25, head: -34 },
      { fL: [-26, 24, 22], fwL: 6, ...aR, hL: [-13, 21, 96], hR: [-14, -12, 99] }), null],
    [9, W({ base: [-47, 7], yaw: -2, pel: [0, 0, 67.5], pitch: 32, spine: 24, head: -33 },
      { fL: [-2, 29.5, 16.5], fwL: 2, ...aR, hL: [0, 26, 99], hR: [0, -7, 106] }), null],
    [10, null, W({ base: [75, 0], yaw: 180, pel: [0, 0, 74], pitch: 26, spine: 24, head: -33 },
      { ...bL, ...bR, hL: [33, -15, 100], hR: [33, 14, 100] })],
    [11, W({ base: [-38, 9], yaw: -3, pel: [0, 0, 65], pitch: 32, spine: 24, head: -32, fpR: -30 },
      { ...aL, fR: heel(AR0, FW.AR, -30), fwR: FW.AR, hL: [12, 29, 101], hR: [12, -4, 112] }), null],
    // the weight goes over the lead foot and the trail foot leaves the mat; he rises and the hands go for the collar and the elbow
    [14, W({ base: [-24, 13], yaw: -4, pel: [0, 0, 68], pitch: 30, spine: 22, head: -31, fpR: -50 },
      { ...aL, fR: [-66, -17, 22], fwR: -10, hL: [28, 31, 100], hR: [26, -8, 118] }), null],
    [16, null, W({ base: [79, 1], yaw: 180, pel: [0, 0, 76], pitch: 23, spine: 22, head: -31 },
      { ...bL, ...bR, hL: [38, -13, 106], hR: [38, 14, 102] })],
    [17, W({ base: [-10, 17], yaw: -4, pel: [0, 0, 72], pitch: 26, spine: 20, head: -29, fpR: -45 },
      { ...aL, fR: [-50, -14, 26], fwR: -8, hL: [42, 30, 96], hR: [42, -14, 126] }), null],
    [20, W({ base: [1, 20], yaw: -4, pel: [0, 0, 76], pitch: 22, spine: 18, stw: 6, head: -26, fpR: -30, hR: collar, hL: sleeve },
      { ...aL, fR: [-32, -12, 25], fwR: -6 }), null],
    // boundary: the collar and the elbow are held, B's lead foot is unweighted (heel up); A's right foot passes under him into the sweep
    [23, W({ base: [7, 20], yaw: -5, pel: [0, 0, 77], pitch: 18, spine: 18, stw: 2, head: -24, fpR: -20, hR: collar, hL: sleeve },
      { ...aL, fR: [-12, -12, 22], fwR: -5 }),
      W({ base: [81, 1], yaw: 180, pel: [0, 0, 77], pitch: 21, spine: 21, head: -28, fpL: -30 },
        { fL: heel(BL0, FW.BL, -30), fwL: FW.BL, ...bR, hL: [44, -8, 118], hR: [40, 15, 100] })],
  ],
  success: [
    // the right leg swings low round the outside of B's lead foot
    [27, swing(collar), null],
    // the sole catches the ankle as it leaves the mat and carries it across; the hands wheel B the other way
    [29, W({ base: [14, 10], yaw: -8, pel: [0, 0, 71], pitch: 8, roll: -10, spine: 16, stw: -8, head: -22, fpR: 15, hR: collar, hL: sleeve },
      { ...aL, fR: [46, -27, 16], fwR: 60, eR: [0, -1, 0.3] }),
      W({ base: [82, 1], yaw: 180, pel: [0, 0, 77], pitch: 24, roll: -4, spine: 20, head: -22, fpL: -25 },
        { fL: heel([54, -17, 18.5], FW.BL, -25), fwL: FW.BL, ...bR, hL: [46, -10, 116], hR: [42, 16, 102] }), { ease: 'out' }],
    [32, W({ base: [16, 8], yaw: -6, pel: [0, 0, 71], pitch: 16, roll: -4, spine: 20, stw: -28, head: -26, hR: collar, hL: sleeve },
      { ...aL, fR: [44, 10, 30], fwR: 70, eR: [0, -1, 0.3] }),
      W({ base: [80, -5], yaw: 186, pel: [0, 0, 64], pitch: 26, roll: -38, spine: 24, head: -14, fpR: -30 },
        { fL: [48, 16, 44], fR: heel([98, 16, 17], FW.BR, -30), fwR: FW.BR, hL: [75, -51, 44], hR: [50, 14, 96] })],
    // B tips over the swept leg, the rear foot leaving the mat, the left hand reaching for it
    [35, null, W({ base: [71, -11], yaw: 196, pel: [0, 0, 41], pitch: 12, roll: -42, spine: 27, head: -11 },
      { fL: [40, 21, 34], fR: [78, 22, 22], hL: [70, -54, 26], hR: [44, 4, 78], ...sit }), { ease: 'in' }],
    // B lands on the left hip and the posted hand; A lowers with him, the sweeping leg coming back under him
    [37, W({ base: [8, 14], yaw: -12, pel: [0, 0, 63], pitch: 46, spine: 22, head: -32, fpR: -30, hR: BACK, hL: sleeve },
      { ...aL, fR: [-8, 12, 25], fwR: -14 }),
      W({ base: [64, -15], yaw: 204, pel: [0, 0, 22], pitch: 2, roll: -40, spine: 30, head: -8 },
        { fL: [30, 21, 17], fR: [56, 28, 22], hL: post, hR: [36, -5, 60], ...sit })],
    // he absorbs the landing and stays down, the feet coming to rest
    [39, null, W({ base: [64, -15], yaw: 206, pel: [0, 0, 20], pitch: 4, roll: -40, spine: 32, head: -4 },
      { fL: [28, 21, 13], fR: [50, 30, 14], hL: post, hR: [38, -9, 54], ...sit })],
    // A's right foot comes down behind him where TOP has it
    [42, W({ base: [7, 15], yaw: -14, pel: [0, 0, 58], pitch: 52, spine: 21, head: -33, fpR: -75, hR: BACK },
      { ...aL, fR: [-38, 23.4, 13.3], fwR: FW.OAR, kR: [0.9, -0.1, -0.5], hL: [50, -2, 60] }),
      W({ base: [63, -15], yaw: 208, pel: [0, 0, 20.5], pitch: 6, roll: -40, spine: 32, head: -2 },
        { fL: [28, 21, 13], fR: [50, 30, 14], hL: post, hR: [40, -14, 46], ...sit })],
    [44, W({ base: [6, 16], yaw: -15, pel: [0, 0, 57], pitch: 54, spine: 21, head: -33, fpR: -75, hR: BACK },
      { ...aL, ...oaR, kR: [0.9, -0.1, -0.5], hL: [48, -4, 54] }), null],
    // B turns over the posted hand toward the knees; A is at the hips
    [51, W({ base: [4, 17], yaw: -18, pel: [0, 0, 56], pitch: 56, spine: 20, head: -34, fpR: -75, hR: HIP_R, hL: HIP_L },
      { ...aL, ...oaR, kR: [0.9, -0.1, -0.5] }),
      W({ base: [40, -8], yaw: 275, pel: [0, 0, 41], pitch: 66, roll: -10, spine: 16, head: -20, fpL: -70, fpR: -70 },
        { fL: [12, 1, 11], fR: [18, 21, 11], hL: post, hR: [32, -53, 12], kL: [0, -1, -0.35], kR: [0.1, -1, -0.2] })],
    // the lead foot steps out to its place in TOP
    [56, W({ base: [-2, 19], yaw: -16, pel: [0, 0, 55], pitch: 60, spine: 20, head: -36, fpR: -75, hR: HIP_R, hL: HIP_L },
      { fL: [5, 39, 21], fwL: 6, ...oaR, kR: [1, -0.2, -0.8] }), null],
    [61, D(OA, { pel: [0, 0, 55], pitch: 60, hL: BACK_L, hR: WAIST }),
      D(OB, { base: [27, -2], yaw: -12, pel: [0, 0, 45], pitch: 86, ...wide, hL: [56, 26, 9], hR: [58, -24, 9] })],
    // one settle into the position, then hold it
    [69, D(OA, { hL: NEAR_ARM, hR: WAIST }), D(OB, { pel: [0, 0, 45.5], pitch: 85 }), { ease: 'out' }],
    [82, OA, OB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B picks the lead foot up and pulls it back; the collar slips off his neck and the sweep passes underneath
    [27, swing([57, 3, 128]), W({ base: [84, 3], yaw: 180, pel: [0, 0, 78], pitch: 16, spine: 18, head: -26, fpL: -20, hL: bArm },
      { fL: [62, -15, 38], fwL: FW.BL, ...bR, hR: [44, 16, 104], kL: [-0.9, -0.2, 0.4] }), { easeB: 'out' }],
    [29, W({ base: [14, 11], yaw: -8, pel: [0, 0, 71], pitch: 10, roll: -8, spine: 16, stw: -8, head: -22, fpR: 15, hL: sleeve },
      { ...aL, fR: [48, -25, 16], fwR: 60, hR: [52, 4, 126] }), null],
    // B shoves the collar arm off; A's leg swings through
    [32, null, W({ base: [87, 3], yaw: 180, pel: [0, 0, 78], pitch: 12, spine: 16, head: -28, fpL: -15, hL: bArm },
      { fL: [72, -14, 34], fwL: FW.BL, ...bR, hR: [50, 18, 100], kL: [-0.9, -0.2, 0.4] })],
    [33, W({ base: [10, 16], yaw: -5, pel: [0, 0, 72], pitch: 18, roll: -3, spine: 20, stw: -4, head: -28 },
      { ...aL, fR: [44, 8, 26], fwR: 70, hR: [40, -2, 110], hL: [38, 30, 100] }), null],
    // the leg comes back the way it went; B puts the lead foot back on its mark
    [39, W({ base: [-8, 14], yaw: -4, pel: [0, 0, 70], pitch: 26, spine: 22, head: -31, fpR: -20 },
      { ...aL, fR: [-20, -8, 24], fwR: -8, hR: [30, -6, 100], hL: [30, 30, 98] }),
      W({ base: [84, 3], yaw: 180, pel: [0, 0, 77], pitch: 18, spine: 20, head: -31, fpL: -10 },
        { fL: [60, -16, 24], fwL: FW.BL, ...bR, hL: [42, -14, 102], hR: [44, 16, 100] })],
    // A's right foot lands on its own mark and he sits back over it
    [43, W({ base: [-28, 10], yaw: -1, pel: [0, 0, 67.5], pitch: 29, spine: 23, head: -32 },
      { ...aL, fR: [-76, -15.5, 16.5], fwR: FW.AR, hR: [12, -8, 95], hL: [12, 26, 95] }), null],
    [44, null, W({ base: [80, 1], yaw: 180, pel: [0, 0, 76], pitch: 22, spine: 22, head: -32 },
      { ...bL, ...bR, hL: [38, -15, 98], hR: [38, 15, 98] })],
    [46, W({ base: [-38, 8], pel: [0, 0, 65], pitch: 32, spine: 24, head: -33 },
      { ...aL, ...aR, hR: [2, -10, 92], hL: [2, 23, 92] }), null],
    [48, null, W({ base: [76, 0], yaw: 180, pel: [0, 0, 74], pitch: 26, spine: 24, head: -33 },
      { ...bL, ...bR, hL: [34, -16, 94], hR: [34, 16, 94] })],
    [49, W({ base: [-41, 7], pel: [0, 0, 65.5], pitch: 32, spine: 24, head: -33 },
      { ...aL, ...aR, hR: [-1, -11, 92], hL: [-1, 22, 92] }), null],
    [50, W({ base: [-42, 7], pel: [0, 0, 65.7], pitch: 32, spine: 24, head: -33 },
      { ...aL, ...aR, hR: [-2, -11, 92], hL: [-2, 22, 92] }), null],
    // the lead foot comes back to its mark; B's rear foot steps back up
    [53, W({ base: [-54, 4], pel: [0, 0, 69], pitch: 31, spine: 25, head: -34 },
      { fL: [-24, 24, 22], fwL: 6, ...aR, hR: [-13, -13, 92], hL: [-13, 20, 92] }), null],
    [54, null, W({ base: [73, 0], yaw: 180, pel: [0, 0, 73], pitch: 28, spine: 25, head: -34 },
      { ...bL, fR: [93, 16, 21], fwR: FW.BR, hL: [31, -16, 92], hR: [31, 16, 92] })],
    [55, W({ base: [-61, 2], pel: [0, 0, 70.5], pitch: 30, spine: 25, head: -35 },
      { fL: [-45, 19, 17], fwL: 10, ...aR, hR: [-19, -15, 92], hL: [-19, 17, 92] }), null],
    [58, W({ base: [-67, 0], pel: [0, 0, 71], pitch: 30, spine: 25, head: -35 },
      { fL: AL0, fwL: FW.AL, ...aR, hR: [-25, -16, 92], hL: [-25, 16, 92] }), null],
    [59, null, W({ base: [71, 0], yaw: 180, pel: [0, 0, 72], pitch: 30, spine: 25, head: -35 },
      { ...bL, fR: BR0, fwR: FW.BR, hL: [29, -16, 92], hR: [29, 16, 92] })],
    // both settle in the stance and hold it
    [64, NA, NB, { ease: 'inout' }],
    [70, NA, NB, { ease: 'out' }],
  ],
  marks: {
    setup: [[20, 'Grip', 'event']],
    success: [[29, 'Sweep'], [37, 'Hip on the mat'], [61, 'Control']],
    defense: [[27, 'Foot lifted'], [30, 'Break']],
  },
});
