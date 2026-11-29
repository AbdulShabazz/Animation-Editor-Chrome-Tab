// Legs-in turn to the right that does not reach the back (Pin Series), from the double leg ride.
// The setup is that of LegsTurn: power half under the near arm, far-arm hook, hips to the near side.
// Success ("Legs-In Turn Right Success", Pin Series): A drives; B is rocked onto the far hip, posts the far arm stiff
// and fights the near shoulder back down before the back is exposed. A stays glued to him, rides him down to the
// stomach, takes the legs out one after the other in his own time, chops the near arm back and sinks the weight on
// the hips: BROKEN with A on top and B flatter and tighter than before. Nothing is lost.
// Defense ("Legs-In Turn Right Fail", Pin Series): A is sloppy: he climbs up the back until the hips are over the
// shoulders and the hooks slide off the shins. B pulls the knees under, lets A's weight go over the top and backs out
// between the legs (the back door); A lands on hands and knees and turns to face him, B stays behind the hips as the
// pair circles, breaks him down and takes the ride: BROKEN with the roles exchanged (A flat, B on top).
//
// The poses of the defense are written in the frame of the start (B backs out toward -x) and turned about the mat
// centre as the pair circles half a turn: spin(pose, degrees).
import { move, D, O, rot180 } from '../../tools/dsl.mjs';
import { KA, KB } from '../../tools/poses_base.mjs';
import LegsTurn from './LegsTurn.mjs';
import { W, V } from './poses.mjs';

const RAD = Math.PI / 180;
const rotv = ([x, y, z], a) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [+(x * c - y * s).toFixed(1), +(x * s + y * c).toFixed(1), z]; };
/** The pose turned about the mat centre (pair-space origin) with the circling pair. Grips are left as written. */
const spin = (p, a) => (a ? { ...p, base: rotv([p.base[0], p.base[1], 0], a).slice(0, 2), yaw: p.yaw + a } : p);
/** A grip that starts while the pair is turned by `a`: the offset is written for the un-turned pair. */
const gripAt = (bone, off, a, opt) => O(bone, rotv(off, a), opt);

const [, A0, B0] = LegsTurn.setup[LegsTurn.setup.length - 1];          // boundary of the turn: half and far-arm hook set
const HOOK = A0.hR;
const NEAR = O('lowerarm_l', [2, 0, 7], { name: 'Left hand chops the near arm' }), FAR = O('upperarm_r', [-4, -6, 9], { name: 'Right hand on the far shoulder' });

// ================================================================== success
// the drive: hips stay low and behind, both hooks on
const A_DRIVE = V(A0, { at: [8, 13, 40], yaw: -10, pitch: 78, head: -34, wfL: [-47, 38, 20], wfR: [-47, -36, 22] });
const A_DRIVE2 = V(A0, { at: [9, 14, 42], yaw: -13, pitch: 76, spine: 10, head: -36, hyaw: -4, wfL: [-47, 38, 21], wfR: [-47, -36, 22] });
// rocked toward the far hip: the far hand posts wide, the near elbow stays tight to the ribs
const B_ROCK = V(B0, { at: [21, 0, 16], twist: 22, head: -22, hyaw: 22, whL: [66, 26, 14], eL: [-0.8, 0.6, 0.2], whR: [62, -40, 9], eR: [-0.2, -1, 0.2], wfL: [-50, 29, 13], wfR: [-51, -27, 12] });
// on the far hip, the far arm stiff on the mat: the turn stops short of the back
const B_HIP = V(B0, { at: [19, 0, 18], twist: 44, spine: 2, head: -14, hyaw: 26, whL: [60, 26, 20], eL: [-0.9, 0.3, 0.3], whR: [58, -47, 8], eR: [-0.4, -0.9, 0.2],
  wfL: [-50, 28, 14], wnL: [-14, 20, 14], wfR: [-52, -24, 12], wnR: [-17, -18, 11] });
// he drives off the post and pulls the near elbow down
const B_FIGHT = V(B0, { at: [19.5, 0, 18], twist: 38, spine: -2, head: -26, hyaw: 4, whL: [62, 25, 16], eL: [-0.9, 0.4, 0.2], whR: [60, -45, 8], eR: [-0.4, -0.9, 0.2],
  wfL: [-50, 28, 14], wnL: [-14, 20, 13], wfR: [-52, -24, 12], wnR: [-17, -18, 10] });
const A_SINK = V(A0, { at: [7, 15, 40], yaw: -12, pitch: 79, spine: 8, head: -32, hyaw: -10, wfL: [-47, 38, 20], wfR: [-47, -36, 22] });
const B_BACK = V(B0, { at: [20.5, 0, 17], twist: 18, head: -28, hyaw: -10, whL: [66, 26, 16], eL: [-0.6, 0.8, 0.4], whR: [62, -40, 9], eR: [-0.3, -1, 0.2], wfL: [-50, 28, 13], wfR: [-51, -26, 12] });
// A rides him down: the right foot is lifted out of the hook over the calf ...
const A_FOOT_R = V(A0, { at: [6, 16, 40], yaw: -12, pitch: 78, spine: 10, head: -34, wfL: [-47, 38, 20], wfR: [-52, -14, 34], fpR: -10, wfyR: -20, wnR: [-20, -2, 18] });
const B_DOWN = V(B0, { at: [22, 0, 15], twist: 4, head: -30, hyaw: -20, whL: [62, 24, 9], eL: [-0.8, 0.6, 0.2], whR: [64, -34, 9], eR: [-0.3, -1, 0.2], wfL: [-51, 27, 12], wfR: [-51, -26, 12] });
// ... and planted between the legs; the left hand leaves the neck for the near arm, the left hook lets go
const A_FOOT_L = V(KA, { at: [4, 17, 40], yaw: -12, pitch: 75, spine: 12, head: -36, hL: NEAR, hR: HOOK, wfL: [-48, 52, 22], wfR: [-57, 6, 13], wnR: [-22, 6, 14] });
// left foot down in the ride; the right shin stays between the legs until the ride is settled
const A_OUT = V(KA, { at: [2, 18, 40], pitch: 74, spine: 12, head: -38, hL: NEAR, hR: FAR, wfR: [-57, 6, 13], wnR: [-22, 6, 13] });
// he gets the elbows under and tries to come up: the near arm is chopped back to the ribs
const B_TRY = D(KB, { pel: [0, 0, 19], pitch: 86, spine: -10, head: -30, hyaw: -10, hL: [48, 23, 9], hR: [50, -24, 9], eL: [-0.8, 0.7, 0.2], eR: [-0.8, -0.7, 0.2], fL: [-73, 23, 12], fR: [-73, -22, 12] });
const A_CHOP = V(KA, { at: [1, 18, 39], pitch: 76, spine: 10, head: -40, hL: NEAR, hR: FAR, wfR: [-57, 6, 13], wnR: [-22, 6, 12] });
const B_CHOPPED = D(KB, { pel: [0, 0, 15], twist: -4, head: -20, hyaw: 20, hL: [30, 27, 9], eL: [-1, 0.5, 0.3], hR: [58, -32, 9], fL: [-74, 22, 12], fR: [-74, -22, 12] });
// the weight sinks on the hips: tighter than the ride he started from
const A_TIGHT = V(KA, { at: [-3, 17, 36.5], pitch: 79, spine: 8, head: -42, hyaw: -10, hL: NEAR, hR: FAR, wfR: [-58, 7, 12], wnR: [-24, 7, 10] });
const B_HELD = D(KB, { pel: [0, 0, 14], head: -8, hyaw: 26, hL: [44, 30, 9], eL: [-0.8, 0.8, 0.2], hR: [60, -30, 9], fL: [-74, 21, 12], fR: [-74, -21, 12] });

// ================================================================== defense (frame of the start, then spun)
// A climbs: the hips creep up the back, the hooks slide up the legs
const A_HIGH1 = V(A0, { at: [22, 9, 46], yaw: -8, pitch: 88, spine: 8, head: -30, hyaw: -10, wfL: [-34, 34, 26], wnL: [-8, 14, 23], wfR: [-34, -32, 29], wnR: [-8, -4, 24] });
const B_FEEL = V(B0, { at: [22, 0, 16], twist: 4, head: -30, hyaw: 0, whL: [66, 22, 9], eL: [-0.8, 0.6, 0.3], whR: [66, -24, 9], eR: [-0.8, -0.6, 0.3], wfL: [-46, 26, 12], wfR: [-46, -26, 12] });
// hips over the shoulders, chest past the head: both hands have to post, both feet are off the shins
const A_HIGH2 = W({ at: [40, 6, 60], yaw: -4, pitch: 100, spine: 6, head: -30, hyaw: 10, whL: [98, 30, 9], whR: [98, -18, 9],
  wfL: [-28, 30, 36], wfR: [-28, -24, 38], fpL: -30, fpR: -30, fyL: 30, fyR: -30, wnL: [6, 26, 42], wnR: [6, -18, 43] });
// B pulls both knees under and the hips come up under the weight
const B_KNEES = W({ at: [22, 0, 30], yaw: 0, pitch: 86, spine: -4, head: -26, whL: [78, 22, 8], whR: [78, -22, 8], eL: [-0.6, 0.7, 0.2], eR: [-0.6, -0.7, 0.2],
  wfL: [12, 26, 11], wfR: [12, -26, 11], fpL: -75, fpR: -75, fyL: 10, fyR: -10, wnL: [46, 31, 9], wnR: [46, -31, 9] });
// the back door: B ducks and backs out between the legs; A's hips drop with nothing under them
const A_FALL = W({ at: [36, 4, 52], yaw: 0, pitch: 92, spine: 4, head: -26, hyaw: 20, whL: [98, 28, 8], whR: [98, -20, 8],
  wfL: [0, 32, 24], wfR: [0, -30, 24], fpL: -40, fpR: -40, fyL: 10, fyR: -10, wnL: [38, 32, 17], wnR: [38, -28, 17] });
const B_OUT = W({ at: [0, 2, 30], yaw: 0, pitch: 92, spine: 20, head: 10, whL: [66, 20, 8], whR: [66, -16, 8], eL: [-0.4, 0.5, 1], eR: [-0.4, -0.5, 1],
  wfL: [-6, 14, 11], wfR: [-6, -10, 11], fpL: -75, fpR: -75, fyL: 6, fyR: -6, wnL: [30, 14, 9], wnR: [30, -10, 9] });
// all the way out: the head clears the hips; A's knees come down either side of where he was
const B_OUT2 = W({ at: [-34, 4, 34], yaw: 0, pitch: 84, spine: 24, head: 10, whL: [8, 22, 10], whR: [8, -14, 10], eL: [-0.5, 0.6, 0.8], eR: [-0.5, -0.6, 0.8],
  wfL: [-48, 16, 11], wfR: [-48, -8, 11], fpL: -75, fpR: -75, fyL: 6, fyR: -6, wnL: [-12, 16, 10], wnR: [-12, -8, 10] });
const A_KNEEL = W({ at: [42, 2, 46], yaw: 0, pitch: 88, spine: 4, head: -24, hyaw: 36, whL: [104, 28, 8], whR: [102, -22, 8],
  wfL: [6, 32, 11], wfR: [6, -32, 11], fpL: -75, fpR: -75, fyL: 6, fyR: -6, wnL: [42, 30, 8], wnR: [42, -30, 8] });
// B is out behind the hips with both arms round the waist; A looks back and turns toward him
const A_TURN = W({ at: [38, 0, 45], yaw: 0, pitch: 86, spine: 4, head: -20, hyaw: 44, whL: [102, 26, 8], whR: [100, -22, 8],
  wfL: [4, 32, 11], wfR: [4, -32, 11], fpL: -75, fpR: -75, fyL: 6, fyR: -6, wnL: [39, 29, 8], wnR: [39, -29, 8] });
const waistR = a => gripAt('spine_01', [8, -13, -6], a, { name: 'Right arm around the waist' }), waistL = a => gripAt('spine_01', [8, 13, -6], a, { name: 'Left arm around the waist' });
const WR = waistR(90), WL = waistL(90);
// he comes up behind the hips before he closes: the head goes over the back, not through it
const B_RISE = W({ at: [-24, 5, 44], yaw: -2, pitch: 45, spine: 20, head: -20, whL: [24, 22, 54], whR: [24, -12, 54],
  wfL: [-40, 16, 11], wfR: [-40, -6, 11], fpL: -75, fpR: -75, fyL: 6, fyR: -6, wnL: [-4, 15, 8], wnR: [-4, -5, 8] });
const B_BEHIND = W({ at: [-8, 6, 43], yaw: -4, pitch: 62, spine: 18, head: -30, hyaw: -10, hR: WR, hL: WL,
  wfL: [-24, 16, 11], wfR: [-24, -4, 11], fpL: -75, fpR: -75, fyL: 6, fyR: -6, wnL: [12, 14, 8], wnR: [12, -2, 8] });
// the drive from behind: A's knees slide out and back, the hips go down
const A_BREAK = W({ at: [27, 0, 30], yaw: 0, pitch: 86, spine: -4, head: -28, hyaw: 30, whL: [89, 28, 8], whR: [87, -26, 8], eL: [-0.5, 0.9, 0.2], eR: [-0.5, -0.9, 0.2],
  wfL: [-33, 30, 12], wfR: [-33, -30, 12], fpL: -80, fpR: -80, fyL: 12, fyR: -12, wnL: [1, 36, 9], wnR: [1, -36, 9] });
const B_DRIVE = V(KA, { at: [-5, 12, 45], yaw: -8, pitch: 68, spine: 14, head: -34, hR: WR, hL: WL, wfL: [-50, 18, 12], wnL: [-16, 18, 9], wfR: [-56, -2, 12], wnR: [-22, -2, 10] });
// flat: A is on the stomach, B settles into the ride on the near side
const A_FLAT = V(KB, { at: [22, 0, 17], head: -24, hyaw: 20, wfL: [-50, 22, 12], wfR: [-50, -22, 12] });
const nearAt = a => gripAt('lowerarm_l', [2, 0, 7], a, { name: 'Left hand on the near arm' }), farAt = a => gripAt('upperarm_r', [-4, -6, 9], a, { name: 'Right hand on the far shoulder' });
const NB = nearAt(160), FB = farAt(160);
// the left leg steps out over the calf into the ride; the right shin stays between the legs
const B_ON = V(KA, { at: [-2, 18, 39], pitch: 75, spine: 12, head: -36, hL: NB, hR: FB, wfL: [-48, 42, 26], wnL: [-14, 40, 21], wfR: [-58, 3, 12], wnR: [-24, 4, 10] });
const A_PUSH = D(KB, { pel: [0, 0, 20], pitch: 86, spine: -10, head: -28, hyaw: -10, hL: [48, 23, 9], hR: [50, -24, 9], eL: [-0.8, 0.7, 0.2], eR: [-0.8, -0.7, 0.2], fL: [-73, 23, 12], fR: [-73, -22, 12] });
const B_PRESS = V(KA, { at: [-1, 18, 38], pitch: 77, spine: 8, head: -42, hL: NB, hR: FB, wfR: [-58, 4, 12], wnR: [-24, 5, 10] });
const A_DOWN = D(KB, { pel: [0, 0, 15], head: -18, hyaw: 22, hL: [58, 27, 9], hR: [58, -30, 9], fL: [-74, 22, 12], fR: [-74, -23, 12] });
const B_RIDE = V(KA, { at: [-2, 18, 37], hyaw: -10, hL: NB, hR: FB, wfR: [-58, 5, 12], wnR: [-24, 6, 10] });

export default move({
  id: 'LegsTurnPin', name: 'Legs-in turn to the ride', side: 'R', from: 'LEGS_RIDE', to: 'BROKEN', failTo: 'BROKEN (A bottom)', actor: 'A',
  setup: LegsTurn.setup,
  success: [
    [24, A_DRIVE, null],
    [25, null, B_ROCK, { ease: 'out' }],
    [30, A_DRIVE2, null],
    [31, null, B_HIP],
    [36, A_SINK, B_FIGHT],
    [41, A_FOOT_R, B_BACK],
    [45, A_FOOT_L, null],
    [46, null, B_DOWN, { ease: 'out' }],
    [50, A_OUT, null],
    [52, null, B_TRY],
    [55, A_CHOP, null],
    [58, null, B_CHOPPED],
    [63, A_TIGHT, null, { ease: 'in' }],
    [65, null, B_HELD],
    [74, KA, KB, { ease: 'out' }],
  ],
  defense: [
    [24, A_HIGH1, null],
    [25, null, B_FEEL],
    [28, A_HIGH2, null],
    [29, null, B_KNEES, { ease: 'out' }],
    [33, spin(A_FALL, 30), spin(B_OUT, 30)],
    [36, null, spin(B_OUT2, 55)],
    [37, spin(A_KNEEL, 60), null],
    [38, null, spin(B_RISE, 72)],
    [41, spin(A_TURN, 90), spin(B_BEHIND, 90)],
    [46, spin(A_BREAK, 128), spin(B_DRIVE, 128)],
    [52, spin(A_FLAT, 160), spin(B_ON, 160), { easeA: 'out' }],
    [59, spin(A_PUSH, 174), null],
    [61, null, spin(B_PRESS, 174)],
    [68, spin(A_DOWN, 180), spin(B_RIDE, 180)],
    [76, rot180(KB), rot180(KA), { ease: 'out' }],
  ],
  marks: { success: [[31, 'On the hip'], [46, 'Mat'], [50, 'Hooks out'], [63, 'Control']], defense: [[28, 'Hooks loose'], [36, 'Back door'], [52, 'Mat'], [61, 'Control']] },
});
