// Helper of the par terre starts (family "starts"). Files that start with "_" are not specs.
// The ordered par terre start of freestyle and Greco-Roman (UWW International Wrestling Rules, January 2026, Article 44,
// "Ordering of parterre position"): the bottom wrestler lies on his stomach in the centre, arms stretched out to the
// front, legs to the back, hands and feet on the mat; the top wrestler kneels at his side on both knees and places both
// hands on his back; the set; the whistle; the top wrestler covers the hips. Written with B on the bottom and A coming
// to B's left side (y > 0); the other three starts are the roles exchanged and the mirror images.
// Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm.
//
// Rules of the motion (Mr Shabazz, 2026-12-03 and 2026-12-06): at most three distinct steps per wrestler; a turn is a
// pivot on planted feet, with keys of its own, never combined with a step ("Do not combine, to create unnatural sports
// movements"); one settle into each position, then still.
//   B: stride (left), stride (right), about-turn on the spot (the right foot on its heel, the left on its ball), the left
//      foot back into the stance; then he squats, kneels by rolling over the toes, puts the hands down and lowers himself
//      onto the stomach. The feet do not move again: after the whistle only his arms and head take the defensive posture.
//   A: turn on the spot toward B's left side (the left foot on its heel, the right on its ball), stride (right), stride
//      (left), quarter turn to face the place where B will lie (the right foot on its heel, the left on its ball); he
//      waits standing, kneels by rolling over the toes, puts both hands on B's back. His third step is the cover after
//      the whistle: both knees swing behind B together.
// The turns are the warm-up's (moves/br_flow/Warmup.mjs, 2026-12-06): a foot turns on its heel or on its ball, never about
// its ankle (which swept the balls of the feet over the mat), with a key every 3 frames, so that the ankle that moves
// stays under 1 cm per frame (tools/steps.mjs: a pivot, no step). Before (the first draft): both feet turned about their
// ankles, the about-turn in 18 frames.
import { D, O, util, loadRig } from '../../tools/dsl.mjs';
import { PT_A, PT_B, place } from '../parterre/poses.mjs';
import { stand, footOf, flatOf, heelUp, toBody } from './poses.mjs';

const RAD = Math.PI / 180, r1 = v => +v.toFixed(2);
const lerp = (a, b, t) => a + (b - a) * t;
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const unit = t => [Math.cos(t * RAD), Math.sin(t * RAD)];
// highest pelvis that lets both legs reach feet `sep` cm apart with the pelvis between them
const pelvisMax = sep => Math.sqrt(74 * 74 - (sep / 2) ** 2) + 16.6;
// timing of a movement that starts from rest and flows on, and of one that flows in and comes to rest
const GO = [0.42, 0, 0.75, 0.75], REST = [0.25, 0.25, 0.58, 1];

// ---------------------------------------------------------------- frames (30 per second, as all specs)
export const FRAMES = {
  topAside: 2, bottomWalks: 6, bottomDown: 141, bottomSet: 144, topKneels: 154, hands: 163,
  set: 166, whistle: 200, cover: 204, settle: 226, end: 228,
};

// ---------------------------------------------------------------- walking with planted feet
// The editor's curves are cubics through the neighbouring keys, so a foot that lands on one key and is planted on the
// next still slides a few centimetres past its place. Each step is therefore written with four keys: the foot peels off
// (two frames after the step starts), swings through the middle, comes in over its place (two frames before the
// landing) and lands. The planted foot keeps identical numbers on all of them.
/**
 * One step. `st` is the walker's state { at: [x, y], yaw, h, L: [x, y, 14, footYaw], R: [...], f: frame, arm } and is
 * advanced in place. `s`: { foot: 'L' | 'R', to: [x, y, footYaw], n (frames), at (pelvis point on landing; default
 * halfway between the feet), h (pelvis height on landing), lift = 8, via: [x, y] (ankle on the middle key), heel
 * (degrees the rear heel has peeled off on landing), swing (arm swing, cm), start (the step starts from rest), stop (the
 * body comes to rest on the landing), pose / midPose (overrides) }. The body does not turn. Returns [[frame, pose], ...].
 */
export function stride(st, s) {
  const n = s.n, f0 = st.f, f1 = f0 + n, fm = f0 + Math.round(n / 2), sw = s.foot, pl = sw === 'L' ? 'R' : 'L', sign = sw === 'L' ? 1 : -1;
  const yaw = st.yaw, from = st[sw], planted = [st[pl][0], st[pl][1], 14, st[pl][3]], to = [s.to[0], s.to[1], 14, s.to[2] ?? from[3]];
  const sep = Math.hypot(to[0] - planted[0], to[1] - planted[1]), d = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const u = [(to[0] - from[0]) / d, (to[1] - from[1]) / d];
  const at0 = st.at, at1 = s.at ?? lerp2(to, planted, 0.5), h0 = st.h, h1 = Math.min(s.h ?? 89, pelvisMax(sep) - 0.5);
  const atM = lerp2(lerp2(at0, at1, 0.5), planted, s.lean ?? 0.22);
  const hM = Math.min(Math.max(h0, h1) + 1, 90, pelvisMax(2 * Math.hypot(atM[0] - planted[0], atM[1] - planted[1])) - 0.5);
  const via = s.via ?? lerp2(from, to, 0.52), a0 = st.arm ?? 0, a1 = -sign * (s.swing ?? Math.min(7, 2 + sep / 10)), aM = lerp(a0, a1, 0.5);
  const key = (at, h, arm, pitch, stw, feet) => stand({ at, yaw, h, pitch, stw, hL: [3 + arm, 25, h + 1 + Math.abs(arm) / 6], hR: [3 - arm, -25, h + 1 + Math.abs(arm) / 6], ...feet });
  const p = s.start ? 0.1 : 2 / (fm - f0), q = s.stop ? 0.88 : 1 - 2 / (f1 - fm);
  const out = [
    // the foot peels off the mat
    [f0 + 2, key(lerp2(at0, atM, p), lerp(h0, hM, p), lerp(a0, aM, p), 2.5, 0,
      { [sw]: [from[0] + u[0] * Math.min(4, d * 0.1), from[1] + u[1] * Math.min(4, d * 0.1), 16, from[3], -10], [pl]: planted })],
    // middle: the pelvis over the planted foot, the stepping foot passes it
    [fm, D(key(atM, hM, aM, 3, 0, { [sw]: [via[0], via[1], 14 + (s.lift ?? 8), lerp(from[3], to[3], 0.5), -8], [pl]: planted }), s.midPose || {})],
    // the foot comes in over its place
    [f1 - 2, key(lerp2(atM, at1, q), lerp(hM, h1, q), lerp(aM, a1, q), 3.5, sign * -2,
      { [sw]: [to[0] - u[0] * Math.min(5, d * 0.12), to[1] - u[1] * Math.min(5, d * 0.12), 15.5, to[3], 0], [pl]: planted })],
    // landing: the opposite arm is forward, the rear heel may have peeled off the mat
    [f1, D(key(at1, h1, a1, s.stop ? 3 : 4, sign * -3, { [sw]: to, [pl]: s.heel ? heelUp(planted, s.heel) : planted }), s.pose || {})],
  ];
  st.at = at1; st.h = h1; st[sw] = to; st[pl] = planted; st.f = f1; st.arm = a1;
  return out;
}
// a foot turned `a` degrees about its ball (the ball stays where it stands, the heel `lift` degrees off the mat), and on its
// heel (the ankle stays where it is; the toes `toes` degrees off the mat): [x, y, up, yaw, pitch], as in Warmup.mjs
const BALL = 11.1, HEEL = 5.5;
const onBall = (foot, a, lift = 0) => {
  const y0 = foot[3] * RAD, y1 = (foot[3] + a) * RAD, bx = foot[0] + BALL * Math.cos(y0), by = foot[1] + BALL * Math.sin(y0);
  const flat = [r1(bx - BALL * Math.cos(y1)), r1(by - BALL * Math.sin(y1)), 14, r1(foot[3] + a), 0];
  return lift ? heelUp(flat, lift) : flat;
};
const onHeel = (foot, a, toes = 0) => [foot[0], foot[1], r1(14 + HEEL * Math.sin(toes * RAD) - 9.4 * (1 - Math.cos(toes * RAD))), r1(foot[3] + a), toes];
// how much of a turn is done on its key i of p: half a share on the first and the last key, a full share between
const share = (i, p) => (i <= 0 ? 0 : i >= p ? 1 : (2 * i - 1) / (2 * (p - 1)));
/**
 * A turn on the spot, a movement of its own. The foot named by `heel` turns on its heel, the other on its ball (both stay
 * on the mat: no step). A key every 3 frames; the turn picks up and stops over 3 frames and runs evenly between. The
 * pelvis keeps its place over the feet (it moves with the middle of the ankles). `t`: { yaw (facing at the end), L, R
 * (foot yaws at the end), n (frames, a multiple of 3), heel: 'L' | 'R', toes, lift (degrees in the middle of the turn), h }.
 * Returns [[frame, pose], ...]; st is advanced to the end of the turn.
 */
export function pivot(st, t) {
  const p = Math.round(t.n / 3), out = [], y0 = st.yaw, L0 = st.L, R0 = st.R, h0 = st.h, a0 = st.arm ?? 0, at0 = st.at;
  const aL = t.L - L0[3], aR = t.R - R0[3], m0 = lerp2(L0, R0, 0.5);
  const turned = (side, f0, a, s) => (t.heel === side ? onHeel(f0, a * s, r1((t.toes ?? 8) * Math.sin(Math.PI * s)))
    : onBall(f0, a * s, r1((t.lift ?? 8) * Math.sin(Math.PI * s))));
  let L = L0, R = R0, at = at0;
  for (let i = 1; i <= p; i++) {
    const s = share(i, p), h = lerp(h0, t.h ?? h0, s), arm = lerp(a0, 0, s);
    L = turned('L', L0, aL, s); R = turned('R', R0, aR, s);
    const m = lerp2(L, R, 0.5);
    at = [r1(at0[0] + m[0] - m0[0]), r1(at0[1] + m[1] - m0[1])];
    out.push([st.f + 3 * i, stand({ at, yaw: r1(lerp(y0, t.yaw, s)), h, L, R, hL: [3 + arm, 25, h + 1], hR: [3 - arm, -25, h + 1] })]);
  }
  st.yaw = t.yaw; st.L = [L[0], L[1], 14, L[3]]; st.R = [R[0], R[1], 14, R[3]]; st.at = at; st.f += 3 * p; st.h = t.h ?? h0; st.arm = 0;
  return out;
}
/** A hand place given in pair space [x, y, z] as the body-frame target of a pose standing at `at` and facing `yaw`. */
const hand = (at, yaw, w) => [...toBody(at, yaw, w), w[2]];

// ================================================================ bottom wrestler (B)
// PT_B's ankles (toes down, legs stretched) and the flat standing ankles that kneel onto them
const BL = footOf(PT_B, 'L'), BR = footOf(PT_B, 'R'), BL0 = flatOf(BL), BR0 = flatOf(BR);
const BLk = heelUp(BL0, 75), BRk = heelUp(BR0, 75);                         // kneeling: the balls of the feet stay where they stood
/** The ordered position of the bottom wrestler: PT_B with the arms stretched out to the front, hands flat on the mat, the head low. */
export const B_ORDER = D(PT_B, { spine: -3, head: -6, hL: [93.5, 19.5, 8], hR: [93.5, -19.5, 8], eL: [0, 1, 0.3], eR: [0, -1, 0.3] });

const b = { at: [70, 0], yaw: 180, h: 90, L: [70, -11, 14, 188], R: [70, 11, 14, 172], f: FRAMES.bottomWalks };
const B0 = stand({ ...b });
const B_L1 = [-6, -18];                                                     // where the first stride lands
const bWalk = [
  // two long strides past the centre: the left foot, then the right foot to its final place, landing in line in front
  // of the left foot, so that the about-turn does not cross the legs
  ...stride(b, { foot: 'L', to: [...B_L1, 188], n: 18, heel: 14, start: true }),
  ...stride(b, { foot: 'R', to: [BR0[0], BR0[1], 172], n: 20, stop: true, h: 84 }),               // b.f = 44
];
const B_TALL = 83.5;                                                        // the feet are 59 cm apart, one in front of the other
const B_TURN0 = b.f + 2;
const bTurn = (() => {
  // stands tall over both feet, then the about-turn away from the top wrestler (through -y): the front (right) foot on its
  // heel, the back (left) foot on its ball; 42 frames, so that the left ankle, which circles its ball, stays under 1 cm a frame
  const keys = [[B_TURN0, stand({ at: b.at, yaw: 180, h: B_TALL, L: b.L, R: b.R }), REST]];
  b.f = B_TURN0; b.h = B_TALL; b.arm = 0;
  keys.push(...pivot(b, { yaw: 360, L: 370, R: 360 + BR0[3], n: 42, heel: 'R', toes: 8, lift: 10 }));      // b.f = 88
  return keys;
})();
const bBack = (() => {
  b.f += 1;
  const hold = [b.f, stand({ at: b.at, yaw: 360, h: B_TALL, L: b.L, R: b.R }), 'hold'];
  // third step: the left foot back and across into the stance, feet as wide as the legs will lie
  return [hold, ...stride(b, { foot: 'L', to: [BL0[0], BL0[1], 360 + BL0[3]], n: 14, at: [BL0[0], 0], h: 87, lift: 7, start: true, stop: true })];   // b.f = 103
})();
const bDown = [
  // squats, heels peel, the hands come forward
  [b.f + 11, stand({ at: [-55, 0], yaw: 360, h: 58, pitch: 38, spine: 14, head: -12, L: heelUp(BL0, 35), R: heelUp(BR0, 35),
    hL: [32, 23, 53], hR: [32, -23, 53], eL: null, eR: null }), GO],      // the hands clear of the thighs (palms 2.9 cm in them before; 2026-12-06)
  // knees to the mat (the feet roll over the toes), torso still up
  [b.f + 18, D(PT_B, { pel: [-45, 0, 47], pitch: 40, spine: 10, head: -18, hL: [-4, 22, 36], hR: [-4, -22, 36], eL: null, eR: null,
    fL: [BLk[0] - 22, BLk[1], BLk[2]], fR: [BRk[0] - 22, BRk[1], BRk[2]], fpL: -75, fpR: -75, kL: [1, 0.25, -0.8], kR: [1, -0.25, -0.8] })],
  // hands to the mat
  [b.f + 25, D(PT_B, { pel: [-36, 0, 45], pitch: 78, spine: 6, head: -20, hL: [26, 22, 8], hR: [26, -22, 8], eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1],
    fL: [BLk[0] - 22, BLk[1], BLk[2]], fR: [BRk[0] - 22, BRk[1], BRk[2]], fpL: -75, fpR: -75, kL: [1, 0.3, -0.8], kR: [1, -0.3, -0.8] })],
  // lowers himself forward, the hands slide out
  [b.f + 32, D(PT_B, { pel: [-15, 0, 29], pitch: 85, spine: 2, head: -14, hL: [62, 20, 8], hR: [62, -20, 8], eL: [-0.3, 0.9, 0.2], eR: [-0.3, -0.9, 0.2],
    fL: [BL[0] - 22, BL[1], 15], fR: [BR[0] - 22, BR[1], 15], fpL: -80, fpR: -80, kL: [0.6, 0.7, -0.9], kR: [0.6, -0.7, -0.9] })],
  // flat on the stomach, arms stretched out to the front: one settle, then still
  [FRAMES.bottomDown, B_ORDER, REST],
  [FRAMES.bottomSet, B_ORDER, 'hold'],
];
if (b.f + 32 >= FRAMES.bottomDown) throw new Error(`_parterre: the bottom wrestler is not down by frame ${FRAMES.bottomDown} (lowering on ${b.f + 32})`);
/** B: walks past the centre, turns about, steps into the stance, kneels and lies down; still from FRAMES.bottomSet. */
export const bottomApproach = [
  [0, B0],
  [FRAMES.bottomWalks, B0, 'hold'],
  ...bWalk, ...bTurn, ...bBack, ...bDown,
];

// ================================================================ top wrestler (A), at B's left side
/** A's facing in the ordered position: at B's left side, turned toward his back. */
export const TOP_YAW = -40;
const dA = unit(TOP_YAW), lA = unit(TOP_YAW + 90);
// knees on the mat beside B's waist (clear of his left hip and thigh), the kneeling ankles behind them, and the flat
// standing ankles that kneel onto them
const KNEE_R = [18.5, 26.5], KNEE_L = [KNEE_R[0] + 28 * lA[0], KNEE_R[1] + 28 * lA[1]];
const AKL = [r1(KNEE_L[0] - 35.8 * dA[0]), r1(KNEE_L[1] - 35.8 * dA[1]), 17.75, TOP_YAW, -75], AKR = [r1(KNEE_R[0] - 35.8 * dA[0]), r1(KNEE_R[1] - 35.8 * dA[1]), 17.75, TOP_YAW, -75];
const AL0 = flatOf(AKL), AR0 = flatOf(AKR), A_AT = lerp2(AL0, AR0, 0.5), KNEES = lerp2(KNEE_L, KNEE_R, 0.5);
const WALK_YAW = TOP_YAW + 90;                                              // he walks out with the left side leading the turn back
const a = { at: [-70, 0], yaw: 0, h: 90, L: [-70, 11, 14, 8], R: [-70, -11, 14, -8], f: FRAMES.topAside };
const A0 = stand({ ...a });
const wL = unit(WALK_YAW + 90);
// the left ankle before the turn to TOP_YAW: turned about its ball from WALK_YAW + 4 to TOP_YAW, it comes to AL0
const AL1 = (() => { const bx = AL0[0] + BALL * Math.cos(TOP_YAW * RAD), by = AL0[1] + BALL * Math.sin(TOP_YAW * RAD), y = (WALK_YAW + 4) * RAD;
  return [r1(bx - BALL * Math.cos(y)), r1(by - BALL * Math.sin(y))]; })();
const aOut = [
  // a turn on the spot toward B's left side (50 degrees to the left: the left foot on its heel, the right on its ball)
  ...pivot(a, { yaw: WALK_YAW, L: WALK_YAW + 8, R: WALK_YAW - 8, n: 15, heel: 'L' }),             // a.f = 17
  // two strides out of the centre: the right foot, then the left foot round it to land in line in front of it
  ...stride(a, { foot: 'R', to: [AR0[0], AR0[1], WALK_YAW - 4], n: 14, heel: 12, start: true }),
  // (the left foot lands where its ball will turn it onto AL0, and the pelvis between the feet: the turn that follows brings both
  // to the kneeling stance's places)
  ...stride(a, { foot: 'L', to: [AL1[0], AL1[1], WALK_YAW + 4], n: 15, stop: true, at: lerp2(AL1, AR0, 0.5), h: 89, lean: 0.1,
    via: [AR0[0] + wL[0] * 14 - 6 * unit(WALK_YAW)[0], AR0[1] + wL[1] * 14 - 6 * unit(WALK_YAW)[1]] }),   // a.f = 46
];
const A_TURN0 = a.f + 2;
const aFace = (() => {
  const keys = [[A_TURN0, stand({ at: a.at, yaw: WALK_YAW, h: 89, L: a.L, R: a.R }), REST]];
  a.f = A_TURN0; a.h = 89; a.arm = 0;
  // quarter turn to the right to face the place where B will lie (the right foot on its heel, the left on its ball); then he
  // waits, standing and still
  keys.push(...pivot(a, { yaw: TOP_YAW, L: TOP_YAW, R: TOP_YAW, n: 24, heel: 'R' }));            // a.f = 72
  return keys;
})();
const A_WAIT = stand({ at: A_AT, yaw: TOP_YAW, h: 89, L: AL0, R: AR0 });
const KNEEL0 = FRAMES.topKneels - 18;                                       // he starts down as B comes to rest
// both hands on B's back: the right hand on the lower back, the left hand between the shoulder blades
export const BACK_R = O('spine_01', [0, 3, 13], { name: 'Right hand on the lower back' });
export const BACK_L = O('spine_02', [7.5, 10, 13], { name: 'Left hand on the back' });
const kneeling = { L: AKL, R: AKR, kL: [1, 0.1, -0.8], kR: [1, -0.1, -0.8] };
/** The ordered position of the top wrestler: on both knees at B's left side, both hands on his back. */
export const A_ORDER = stand({ at: [KNEES[0] - 20 * dA[0], KNEES[1] - 20 * dA[1]], yaw: TOP_YAW, h: 42, pitch: 56, spine: 22, stw: -8, head: -28, ...kneeling,
  hL: BACK_L, hR: BACK_R, eL: [-0.2, 1, 0.3], eR: [-0.5, -1, 0.3] });
const aKneel = [
  // squats, heels peel
  [KNEEL0 + 10, stand({ at: [A_AT[0] + 7 * dA[0], A_AT[1] + 7 * dA[1]], yaw: TOP_YAW, h: 60, pitch: 32, spine: 14, head: -8, L: heelUp(AL0, 35), R: heelUp(AR0, 35),
    hL: [31, 24, 55], hR: [31, -24, 55], eL: null, eR: null }), GO],      // the hands clear of the thighs (2026-12-06)
  // both knees to the mat (the feet roll over the toes), the hands on their way to the back
  [FRAMES.topKneels, stand({ at: [KNEES[0] - 15 * dA[0], KNEES[1] - 15 * dA[1]], yaw: TOP_YAW, h: 46, pitch: 34, spine: 14, stw: -3, head: -14, ...kneeling,
    hL: [36, 14, 50], hR: [36, -12, 48], eL: null, eR: null })],
  // both hands on the back: one settle, then still
  [FRAMES.hands, A_ORDER, REST],
  [FRAMES.set, A_ORDER, 'hold'],
];
/** A: clears the centre to B's left side, waits standing, kneels, both hands on the back; still from FRAMES.hands. */
export const topApproach = [
  [0, A0],
  [FRAMES.topAside, A0, 'hold'],
  ...aOut, ...aFace,
  [a.f + 1, A_WAIT],
  [KNEEL0, A_WAIT, 'hold'],
  ...aKneel,
];

// ================================================================ the set and the whistle
// Both motionless for 34 frames (1.13 s): one shallow breath as in _set.mjs (spine and head only, well under 1 cm at
// any joint; the two backs a few frames apart), then still into the whistle.
const inhale = (p, k) => D(p, { spine: +(p.spine - 0.8 * k).toFixed(2), head: +(p.head + 0.6 * k).toFixed(2) });
const S = FRAMES.set, W = FRAMES.whistle;
export const topSet = [[S + 11, inhale(A_ORDER, 1)], [S + 24, A_ORDER], [W, A_ORDER, 'hold']];
export const bottomSet = [[S, B_ORDER, 'hold'], [S + 14, inhale(B_ORDER, 1)], [S + 27, B_ORDER], [W, B_ORDER, 'hold']];

// ================================================================ after the whistle
// B takes the defensive posture: elbows in, head up. Nothing else of him moves.
export const bottomDefend = [
  [W + 5, D(PT_B, { spine: -7, head: -16, hL: [86, 18, 8], hR: [86, -18, 8], eL: [-0.1, 1, -0.1], eR: [-0.1, -1, -0.1] }), GO],
  [W + 12, PT_B, REST],
  [FRAMES.settle, PT_B, 'hold'],
  [FRAMES.end, PT_B, 'hold'],
];
// A covers the hips: the chest comes down onto B's lower back and the arms go round the hips (the knees stay), then
// both knees leave the mat together and swing behind B, the right leg over B's legs, and he settles astride.
// The hips stay at their height through the swing (no hop): the legs are kicked back and circle like a sprawl.
const HIP_L = PT_A.hL, HIP_R = PT_A.hR;
const OVER_L = O('pelvis', [16, 20, 7], { name: 'Left hand down the near side' }), OVER_R = O('pelvis', [4, -14, 10], { name: 'Right hand over the back' });
// the knees are about to leave the mat on this key (the feet 3 cm back), so that they do not drift before it
const off = (k, d, up) => [r1(k[0] - d * dA[0]), r1(k[1] - d * dA[1]), k[2] + up, k[3], k[4] + 5];
const A_CHEST = stand({ at: [KNEES[0] - 25 * dA[0], KNEES[1] - 25 * dA[1]], yaw: -44, h: 43.5, pitch: 70, spine: 22, head: -22, hyaw: 10,
  L: off(AKL, 3, 0.5), R: off(AKR, 3, 0.5), kL: kneeling.kL, kR: [1, 0.1, -0.8], hL: OVER_L, hR: OVER_R, eL: [0, 1, 0.1], eR: [0.2, -1, 0.2] });
// A pose placed by its neck (place() of the par terre family) whose legs are given by the knee and the ankle in pair
// space, each as [x, y, height]: the knee is one thigh length from the hip at that height, in the direction of [x, y]
// from the hip; the ankle one shin length from the knee at its height, in the direction of its [x, y] from the knee.
const RIG = loadRig('Male'), pairOf = v => [v[2], v[0], v[1]];
const reach = (p, q, l) => { const dz = q[2] - p[2], h = Math.sqrt(Math.max(1, l * l - dz * dz)), n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) * h / n, p[1] + (q[1] - p[1]) * h / n, q[2]]; };
function swung(pose, at, legs) {
  const j = util.body(RIG, 0, place(pose, at)).j, ex = {};
  for (const S of ['L', 'R']) {
    const g = legs[S], hip = pairOf(j['thigh_' + S.toLowerCase()]), knee = reach(hip, g.knee, RIG.leg[0]), foot = reach(knee, g.foot, RIG.leg[1]);
    ex['f' + S + 'W'] = foot.map(r1); ex['k' + S + 'W'] = [0, 1, 2].map(i => r1(knee[i] - (hip[i] + foot[i]) / 2));
    ex['fy' + S + 'W'] = g.yaw; ex['fp' + S] = g.pitch;
  }
  return place({ ...pose, ...ex }, at);
}
const FAR_R = O('pelvis', [1, -20, 2], { name: 'Right hand down the far hip' });
const riding = { spine: 21, head: -26, hL: HIP_L, hR: HIP_R, eL: [0, 1, -0.2], eR: [0, -1, -0.2] };
// the legs kicked back off the mat, the weight on the chest
const A_KICK = swung({ ...riding, hR: FAR_R, yaw: -34, pitch: 81, hyaw: 16 }, [40.5, 8.5, 42.5], {
  L: { knee: [10, 72, 12], foot: [-25, 80, 24], yaw: -34, pitch: -60 }, R: { knee: [-40, 47, 24], foot: [-70, 50, 38], yaw: -32, pitch: -50 } });
// the right knee over B's left leg, between his legs
const A_OVER = swung({ ...riding, yaw: -20, pitch: 78, hyaw: 20 }, [40.5, 4.5, 40], {
  L: { knee: [-12, 62, 12], foot: [-46, 68, 22], yaw: -18, pitch: -60 }, R: { knee: [-46, 2, 26], foot: [-80, 12, 36], yaw: -16, pitch: -50 } });
// the right knee over B's right leg, the left knee coming down
const A_ASTRIDE = swung({ ...riding, yaw: -9, pitch: 75, hyaw: 24 }, [40.3, 2.5, 38.5], {
  L: { knee: [-17, 49, 9], foot: [-52, 52, 15], yaw: 0, pitch: -66 }, R: { knee: [-36, -29, 17], foot: [-68, -31, 22], yaw: -10, pitch: -62 } });
// the grips of the last key start afresh (a grip keeps the offsets of the first key of its run): a hair off before it
const PT_A1 = D(PT_A, { hL: O('thigh_l', [3, 9, -7.02], { name: 'Left arm around the hips' }), hR: O('thigh_r', [3, -9, -7.02], { name: 'Right arm around the hips' }) });
export const topCover = [
  [FRAMES.cover, A_CHEST, GO],
  [W + 12, A_KICK],
  [W + 18, A_OVER],
  [W + 23, A_ASTRIDE],
  [FRAMES.settle, PT_A1, REST],
  [FRAMES.end, PT_A, 'hold'],
];

export const marks = [
  [FRAMES.topAside, 'Top steps aside', 'event'], [FRAMES.bottomWalks, 'Bottom walks in', 'event'], [FRAMES.bottomDown, 'Bottom down', 'event'],
  [FRAMES.bottomSet, 'Bottom set', 'event'], [FRAMES.topKneels, 'Top kneels', 'event'], [FRAMES.hands, 'Hands on the back', 'event'],
  [FRAMES.set, 'Set', 'event'], [FRAMES.whistle, 'Whistle', 'event'], [FRAMES.cover, 'Cover', 'event'],
];
/** The key lists of the two wrestlers, [[frame, pose, ease?], ...]: A on top, B on the bottom. */
export const topKeys = [...topApproach, ...topSet, ...topCover];
export const bottomKeys = [...bottomApproach, ...bottomSet, ...bottomDefend];
