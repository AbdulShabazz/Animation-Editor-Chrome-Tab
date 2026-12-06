// Key lists of the cradle ladders, shared by the far-side and the near-side cradle (files that start with "_" are not
// specs). The two holds have the same bodies and differ in the legs: in the near cradle A's right arm hooks B's left knee
// and B's right foot is the free one, planted on A's side; in the far cradle the right knee is hooked and the left foot is
// free, planted away from A. B lies on the back with the head toward +x and A across him from B's right side (+y), so in
// B's body frame +l points toward A (B is on his back). toA is the side of the free foot (+1 on A's side, -1 away).
// B's free right hand stays on A's shoulder (other grips there pass the arm through A's chest); his efforts are bridges on
// the free foot, kicks of the hooked leg, the left elbow, turns and the hips. Where the near and the far hold differ
// physically (which thigh is hooked on A's side), the keys differ by near / far.
//
// Every rung ends on the cradle's pin with fresh grips: on the key before the last both wrestlers hold with other offsets,
// so the pin's own grips start on the last frame, exactly as on the first frame of the next clip.
import { O } from '../../tools/dsl.mjs';
import { D, W, step, CRADLE_HOLD, CRADLE_PIN, CRADLE_HOLD_FAR, CRADLE_PIN_FAR, CRADLE_FALL_END, CA_FL, CA_FR } from './poses.mjs';

export const SIDES = {
  near: { hold: CRADLE_HOLD, pin: CRADLE_PIN, knee: 'calf_l', hook: [4, -2, -6], trap: 'fL', free: 'fR', kTrap: 'kL', kFree: 'kR', toA: 1 },
  far: { hold: CRADLE_HOLD_FAR, pin: CRADLE_PIN_FAR, knee: 'calf_r', hook: [4, 0, -6], trap: 'fR', free: 'fL', kTrap: 'kR', kFree: 'kL', toA: -1 },
};
const add = (a, b) => a.map((v, i) => +(v + b[i]).toFixed(1));

/** Grips of one side: A's arm around the head, A's arm behind the knee, B's free hand on A. */
function grips(s) {
  const head = off => O('neck_01', off, { name: 'Left arm around the head' });
  const knee = d => O(s.knee, add(s.hook, d), { name: 'Right arm behind the knee' });
  return {
    head, knee,
    SQUEEZE: head([-4, -7, 2]), DRIVE: head([-3, -8, -1]), SET: head([-4, -8, 1]),
    KNEE_SQ: knee([0, 0, 2]), KNEE_DEEP: knee([0, -2, 0]), KNEE_SET: knee([0, 0, 1]),
    // B's right hand on A's shoulder: pushing, driving up and away, resting; B's left hand framing on A's head
    PUSH: O('upperarm_l', [-2, -6, 2], { name: 'Right hand driving the shoulder away' }),
    PUSH2: O('upperarm_l', [0, -7, 4], { name: 'Right hand driving the shoulder up and away' }),
    HEAD: O('head', [0, -8, 2], { name: 'Left hand framing on the head', blendOut: 2 }),
    SHOULDER: O('upperarm_l', [-4, -6, 1], { name: 'Right hand on the shoulder' }),
  };
}

/** B posed from the pin: `o` overrides; `t` moves the trapped foot (body frame of B), `f` the free foot. */
const bAt = (s, o = {}, t, f) => {
  const b = D(s.pin[1], o);
  if (t) b[s.trap] = t;
  if (f) b[s.free] = f;
  return b;
};
/** A from the pin, with feet given in pair space (planted unless moved). */
const aAt = (s, o = {}, feet = {}) => W(s.pin[0], o, { fL: CA_FL, fR: CA_FR, ...feet });

// ---------------------------------------------------------------- Near Fall 2 Points: from the hold to the pin, 2.5 s
export function rung2(side) {
  const s = SIDES[side], g = grips(s), B0 = s.pin[1], T0 = B0[s.trap], F0 = B0[s.free], k = s.toA, near = side === 'near';
  const FR_OUT = [-24, 84, 12];                                              // A's right toe walked out for base
  const KICK = add(T0, [12, -2, 14]);                                        // the trapped leg driving straight against the hook
  const B = {
    // the free hand drives A's shoulder up and away and the hips start up
    in1: bAt(s, { pel: [0, 0, 31], pitch: 122, twist: 166, spine: 56, head: 22, hyaw: 10, hR: g.PUSH2 }),
    // up on the free foot and the upper back: the hips come off the mat
    bridge: bAt(s, { pel: [0, 0, 35], pitch: 124, twist: 162, spine: 50, head: 18, hyaw: 8, hR: g.PUSH2 }, null, add(F0, [6, -3 * k, 0])),
    // A drives him back toward the mat; he keeps the near shoulder up, the hand back on A's shoulder
    back: bAt(s, { pel: [0, 0, 28], pitch: 124, twist: 168, spine: 56, head: 24, hR: g.PUSH }),
    // the kick: the trapped leg drives straight, he turns away and posts the left elbow
    kick: bAt(s, { pel: [0, 0, 27], pitch: 122, twist: 190, spine: 58, head: 26, hyaw: -10, hL: [22, -36, 12], eL: [-0.3, -1, -0.4], hR: g.SHOULDER }, KICK),
    // up on the elbow, the chin tucked
    elbow: bAt(s, { pel: [0, 0, 27], pitch: 120, twist: 188, spine: 60, head: 28, hyaw: -6, hL: [14, -32, 10], eL: [-0.5, -1, -0.5], hR: g.SHOULDER }, add(KICK, [-4, 0, -6])),
    // the elbow slides out; he turns in again, driving A's shoulder
    face: bAt(s, { pel: [0, 0, 28], pitch: 122, twist: 166, spine: 58, head: 24, hyaw: 12, hL: [44, -44, 12], eL: null, hR: g.PUSH2 }),
    // the buck: hips up off the free foot
    buck: bAt(s, { pel: [0, 0, 32], pitch: 132, twist: 168, spine: 48, head: 24, hR: g.PUSH2 }, null, add(F0, [4, -2 * k, 0])),
    // the arch comes down; one more weak turn in
    weak: bAt(s, { pel: [0, 0, 27], pitch: 126, twist: near ? 188 : 170, spine: 56, head: 26, hL: [48, -40, 13], hR: g.SHOULDER }),
    pre: bAt(s, { pel: [0, 0, 27], pitch: 126, twist: near ? 193 : 165, spine: 56, head: 26, hL: [49, -39, 13], hR: g.SHOULDER }),
    // the settle: flat on both shoulders, breathing
    settle: bAt(s, { pel: [0, 0, 24], pitch: 132, twist: 177, spine: 54, head: 26, hL: [50, -38, 13], hR: g.SHOULDER }),
    breath: bAt(s, { pel: [0, 0, 23.5], pitch: 132, twist: 179, spine: 57, head: 29, hL: [51, -37, 14], hR: g.SHOULDER }),
  };
  const A = {
    react: aAt(s, { pel: [0, 0, 42], pitch: 66, spine: 22, head: -24, hyaw: -12, hL: s.hold[0].hL, hR: s.hold[0].hR }),
    ride: aAt(s, { pel: [0, 0, 45], pitch: 62, spine: 22, head: -22, hyaw: -10, hL: g.SQUEEZE, hR: s.hold[0].hR }),
    drive: aAt(s, { pel: [0, 0, 40], pitch: 72, head: -30, hL: g.SQUEEZE, hR: s.hold[0].hR }),
    walk: aAt(s, { pel: [0, 0, 41], pitch: 72, head: -30, hL: g.SQUEEZE, hR: g.KNEE_SQ }, { fR: step(CA_FR, FR_OUT, 8) }),
    squeeze: aAt(s, { pel: [0, 0, 41], pitch: 72, head: -30, hL: g.SQUEEZE, hR: g.KNEE_SQ }, { fR: FR_OUT }),
    ride2: aAt(s, { pel: [0, 0, 44], pitch: 66, head: -27, hL: g.SQUEEZE, hR: g.KNEE_SQ }, { fR: FR_OUT }),
    sink: aAt(s, { pel: [0, 0, 39], pitch: 75, head: -30, hL: g.DRIVE, hR: g.KNEE_SQ }, { fR: FR_OUT }),
    back: aAt(s, { pel: [0, 0, 40], pitch: 74, head: -32, hL: g.DRIVE, hR: g.KNEE_SQ }, { fR: step(FR_OUT, CA_FR, 7) }),
    heavy: aAt(s, { pel: [0, 0, 38.5], pitch: 75, spine: 25, head: -30, hL: g.DRIVE, hR: g.KNEE_SET }),
    set: aAt(s, { pel: [0, 0, 38], pitch: 76, spine: 24, head: -32, hL: g.SET, hR: g.KNEE_SET }),
  };
  return {
    keys: [
      [0, ...s.hold],
      [3, A.react, null, { ease: 'out' }],
      [4, null, B.in1, { ease: 'out' }],
      [9, A.ride, null],
      [11, null, B.bridge, { ease: 'out' }],
      [15, A.drive, null],
      [17, null, B.back],
      [20, A.walk, null],
      [23, null, B.kick, { ease: 'out' }],
      [25, A.squeeze, null],
      [30, null, B.elbow],
      [32, A.squeeze, null],
      [37, null, B.face],
      [40, A.ride2, null],
      [43, null, B.buck, { ease: 'out' }],
      [47, A.sink, null, { ease: 'in' }],
      [50, null, B.weak],
      [54, A.back, null],
      [59, null, B.pre],
      [60, A.heavy, B.settle],
      [67, null, B.breath],
      [69, A.set, null],
      [75, ...s.pin, { ease: 'out' }],
    ],
    // 'Bridge' (2026-12-05: the mark is on the first 60 fps frame on which the hips are within 1 cm of the top of the arch; it was on the arch key, frame 11)
    marks: [[4, 'Turn', 'event'], [8, 'Bridge', 'event'], [23, 'Kick', 'event'], [30, 'Elbow', 'event'], [43, 'Buck', 'event'], [60, 'Settle', 'event']],
  };
}

// ---------------------------------------------------------------- Near Fall 3 Points: pin to pin, 1.0 s
// B frames on A's head and shoulder, bridges into the frame (short: up by frame 6, down by 10; Mr Shabazz, 2026-12-05,
// "Give them a short bridge, so that the bottom wrestler can escape or the top wrestler can continue with, once the
// position is established") and shrimps the hips away as the arch comes down; A rides it, follows the hips and re-grips.
export function rung3(side) {
  const s = SIDES[side], g = grips(s), k = s.toA, near = side === 'near';
  const FL_IN = [CA_FL[0] - 8, CA_FL[1] - 10, 12];                           // A's left toe walks after the hips
  // the hips shrimp away from A: toward -l in B's body frame (B is on his back, A on his right side)
  const B = {
    frame: bAt(s, { pel: [0, 0, 28], pitch: 124, twist: 162, spine: 60, head: 24, hyaw: 12, hR: g.PUSH2, hL: g.HEAD, eL: null }),
    // the short bridge into the frame: up on the free foot and the upper back, the hips off the mat (as `bridge` of rung 2)
    bridge: bAt(s, { pel: [0, -3, 34], pitch: 124, twist: 161, spine: 52, head: 19, hyaw: 12, hR: g.PUSH2, hL: g.HEAD, eL: null }, null, add(s.pin[1][s.free], [5, -2 * k, 0])),
    // the shrimp: as the arch comes down the free foot pushes and the hips slide away from A
    out: bAt(s, { pel: [0, -12, 26], pitch: 126, twist: 162, spine: 58, head: 24, hyaw: 10, hR: g.PUSH2, hL: [44, -40, 16], eL: null }, null, add(s.pin[1][s.free], [4, 0, 0])),
    back: bAt(s, { pel: [0, -6, 26], pitch: 126, twist: 164, spine: 56, head: 26, hR: g.SHOULDER }),
    settle: bAt(s, { pel: [0, -2, 24], pitch: 132, twist: 177, spine: 55, head: 27, hL: [49, -37, 13], hR: g.SHOULDER }),
    breath: bAt(s, { pel: [0, 0, 23.5], pitch: 132, twist: 179, spine: 57, head: 29, hL: [51, -36, 14], hR: g.SHOULDER }),
  };
  const A = {
    meet: aAt(s, { pel: [0, 0, 41], pitch: 71, head: -24, hL: g.SQUEEZE }),
    // A rides the bridge, then follows the hips. The near cradle rides lower: with the hooked knee on B's far side, A's right
    // elbow swung 29 cm in one 60 fps frame from the higher ride (12 cm from this one; the far cradle 12 cm from the higher)
    ride: aAt(s, near ? { pel: [0, 0, 42], pitch: 70, head: -22, hyaw: -12, hL: g.SQUEEZE, hR: g.KNEE_DEEP }
      : { pel: [0, 0, 44], pitch: 65, head: -22, hyaw: -10, hL: g.SQUEEZE, hR: g.KNEE_DEEP }, { fL: step(CA_FL, FL_IN, 7) }),
    heavy: aAt(s, { pel: [0, 0, 39.5], pitch: 74, head: -22, hL: g.DRIVE, hR: g.KNEE_DEEP }, { fL: FL_IN }),
    back: aAt(s, { pel: [0, 0, 38], pitch: 76, head: -28, hL: g.DRIVE, hR: g.KNEE_DEEP }, { fL: step(FL_IN, CA_FL, 6) }),
    set: aAt(s, { pel: [0, 0, 38], pitch: 76, spine: 25, head: -33, hL: g.SET, hR: g.KNEE_SET }),
  };
  return {
    keys: [
      [0, ...s.pin],
      [3, A.meet, B.frame, { ease: 'out' }],
      [6, null, B.bridge, { ease: 'out' }],
      [7, A.ride, null],
      [10, null, B.out, { ease: 'in' }],
      [11, A.heavy, null],
      [14, null, B.back],
      [15, null, B.settle],
      [17, A.back, null],
      [22, null, B.breath],
      [24, A.set, null],
      [30, ...s.pin, { ease: 'out' }],
    ],
    marks: [[3, 'Frame', 'event'], [6, 'Bridge', 'event'], [10, 'Shrimp', 'event'], [11, 'Regrip', 'event'], [15, 'Settle', 'event']],
    keep: [3, 6, 7, 10],   // the beats of the bridge and the shrimp (B 3, 6, 10; A rides the bridge on 7)
  };
}

// ---------------------------------------------------------------- Near Fall 4 Points: pin to pin, 1.0 s
export function rung4(side) {
  const s = SIDES[side], g = grips(s), F0 = s.pin[1][s.free], k = s.toA;
  // in the far cradle the hooked leg is the right one, on A's side: rolling over the left shoulder lifts it toward A's
  // head, so there the arch stays lower and A's head comes up and away from the knee
  const far = side === 'far', hip = far ? 30 : 33;
  const B = {
    heel: bAt(s, { pel: [0, 0, 28], pitch: 124, twist: 192, spine: 52, head: 22, hyaw: -12, hL: [40, -46, 10] }, null, add(F0, [6, 0, 0])),
    arch: bAt(s, { pel: [0, 0, hip], pitch: 122, twist: 196, spine: 48, head: 18, hyaw: -16, hL: [34, -50, 9], eL: [-0.2, -1, 0.2] }, null, add(F0, [6, 0, 0])),
    give: bAt(s, { pel: [0, 0, 27], pitch: 126, twist: 192, spine: 52, head: 22, hyaw: -10, hL: [40, -48, 10] }),
    down: bAt(s, { pel: [0, 0, 26.5], pitch: 126, twist: 195, spine: 54, head: 25, hL: [46, -44, 12] }),
    settle: bAt(s, { pel: [0, 0, 24], pitch: 132, twist: 179, spine: 54, head: 27, hL: [52, -40, 12], hR: g.SHOULDER }),
    breath: bAt(s, { pel: [0, 0, 23.5], pitch: 132, twist: 178, spine: 57, head: 29, hL: [50, -38, 13], hR: g.SHOULDER }),
  };
  const A = {
    up: aAt(s, far ? { pel: [0, 0, 43], pitch: 64, head: -18, hyaw: -22, hL: g.SQUEEZE, hR: g.KNEE_SQ } : { pel: [0, 0, 40], pitch: 72, head: -30, hyaw: -12, hL: g.SQUEEZE, hR: g.KNEE_SQ }),
    across: aAt(s, far ? { pel: [0, 0, 41], pitch: 70, head: -24, hyaw: -16, hL: g.SQUEEZE, hR: g.KNEE_SQ } : { pel: [0, 0, 38], pitch: 77, head: -31, hL: g.SQUEEZE, hR: g.KNEE_SQ }),
    heavy: aAt(s, far ? { pel: [0, 0, 41], pitch: 71, head: -16, hyaw: -24, hL: g.DRIVE, hR: g.KNEE_SQ } : { pel: [0, 0, 37], pitch: 78, head: -32, hL: g.DRIVE, hR: g.KNEE_SQ }),
    stay: aAt(s, far ? { pel: [0, 0, 40], pitch: 72, head: -22, hyaw: -16, hL: g.DRIVE, hR: g.KNEE_SQ } : { pel: [0, 0, 37.5], pitch: 77, head: -33, hL: g.DRIVE, hR: g.KNEE_SQ }),
    set: aAt(s, { pel: [0, 0, 38], pitch: 76, spine: 25, head: -32, hL: g.SET, hR: g.KNEE_SET }),
  };
  return {
    keys: [
      [0, ...s.pin],
      [2, null, B.heel, { ease: 'out' }],
      [3, A.up, null, { ease: 'out' }],
      [6, null, B.arch, { ease: 'out' }],
      [8, A.across, null],
      [10, null, B.give, { ease: 'in' }],
      [12, A.heavy, null],
      [14, null, B.down],
      [15, null, B.settle],
      [18, A.stay, null],
      [21, null, B.breath],
      [24, A.set, null],
      [30, ...s.pin, { ease: 'out' }],
    ],
    marks: [[2, 'Heels', 'event'], [6, 'Bridge', 'event'], [10, 'Flattened', 'event'], [15, 'Settle', 'event']],
  };
}

// ---------------------------------------------------------------- the fall: pin, the 1 s count, the release, 2.6 s
export function fall(side) {
  const s = SIDES[side], g = grips(s), F0 = s.pin[1][s.free], T0 = s.pin[1][s.trap], k = s.toA;
  const [FE_A, FE_B] = CRADLE_FALL_END;
  const FR_WIDE = [-24, 82, 12], FL_WIDE = [20, 124, 12];
  const B = {
    push: bAt(s, { pel: [0, 0, 28], pitch: 124, twist: 165, spine: 60, head: 24, hyaw: 14, hR: g.PUSH2 }),
    bridge: bAt(s, { pel: [0, 0, 30], pitch: 128, twist: 166, spine: 52, head: 22, hR: g.PUSH2 }, null, add(F0, [6, -2 * k, 0])),
    sag: bAt(s, { pel: [0, 0, 26.5], pitch: 126, twist: side === 'near' ? 193 : 167, spine: 56, head: 26, hL: [48, -42, 12], hR: g.SHOULDER }),
    flat: bAt(s, { pel: [0, 0, 24], pitch: 132, twist: 178, spine: 55, head: 27, hL: [52, -42, 11], hR: g.SHOULDER }),
    kick1: bAt(s, { pel: [0, 0, 24], pitch: 133, twist: 177, spine: 54, head: 26, hL: [54, -46, 10], hR: g.SHOULDER }, null, add(F0, [-10, 2 * k, 0])),
    kick2: bAt(s, { pel: [0, 0, 23.5], pitch: 132, twist: 179, spine: 56, head: 28, hL: [48, -50, 10], hR: g.SHOULDER }, add(T0, [6, 0, 6]), add(F0, [-14, 3 * k, 0])),
    spent: bAt(s, { pel: [0, 0, 23.5], pitch: 132, twist: 178, spine: 57, head: 29, hL: [50, -48, 10], hR: g.SHOULDER }, null, add(F0, [-14, 3 * k, 0])),
    // the release: the trapped leg drops, the back unrolls
    drop: D(FE_B, { pel: [0, 0, 18], pitch: 104, twist: 178, spine: 34, head: 18, hR: [28, 36, 12], [s.trap]: [-10, s.trap === 'fL' ? -6 : 6, 46], [s.kTrap]: [0.4, 0, 1] }),
    lie: D(FE_B, { spine: 6, head: 8, [s.trap]: [-36, s.trap === 'fL' ? -14 : 14, 20], [s.kTrap]: [-0.1, 0, 1] }),
  };
  const A = {
    ride: aAt(s, { pel: [0, 0, 41], pitch: 69, head: -26, hyaw: -10, hL: g.SQUEEZE, hR: g.KNEE_SQ }),
    sink: aAt(s, { pel: [0, 0, 41.5], pitch: 70, head: -28, hL: g.SQUEEZE, hR: g.KNEE_SQ }),
    press: aAt(s, { pel: [0, 0, 38], pitch: 77, head: -33, hL: g.DRIVE, hR: g.KNEE_SQ }),
    wide: aAt(s, { pel: [0, 0, 37], pitch: 78, head: -34, hL: g.DRIVE, hR: g.KNEE_SQ }, { fR: step(CA_FR, FR_WIDE, 7) }),
    hold: aAt(s, { pel: [0, 0, 37], pitch: 78.5, head: -35, hL: g.DRIVE, hR: g.KNEE_SQ }, { fR: FR_WIDE, fL: step(CA_FL, FL_WIDE, 6) }),
    call: aAt(s, { pel: [0, 0, 37], pitch: 78, head: -38, hL: g.DRIVE, hR: g.KNEE_SQ }, { fR: FR_WIDE, fL: FL_WIDE }),
    // let go: the hands come out to the mat and the chest lifts
    open: aAt(s, { pel: [0, 0, 40], pitch: 70, head: -34, hL: [66, 14, 10], hR: [30, -22, 12], eL: null, eR: null }, { fR: FR_WIDE, fL: FL_WIDE }),
    push: W(FE_A, { pel: [0, 0, 38], pitch: 50, spine: 18, head: -30, hL: [40, 18, 30], hR: [40, -18, 30] }, { fR: FR_WIDE, fL: FL_WIDE }),
    knees: W(FE_A, { pel: [0, 0, 44], pitch: 24, spine: 16, head: -24, hL: [24, 17, 44], hR: [24, -17, 44] }, { fR: step(FR_WIDE, [-2, 106, 12], 7), fL: FL_WIDE }),
    up: W(FE_A, { pel: [0, 0, 46], pitch: 14, head: -20 }, { fL: step(FL_WIDE, [24, 112, 12], 6) }),
  };
  return {
    keys: [
      [0, ...s.pin],
      [3, null, B.push, { ease: 'out' }],
      [4, A.ride, null, { ease: 'out' }],
      [8, null, B.bridge],
      [10, A.sink, null],
      [14, null, B.sag],
      [15, A.press, B.flat, { easeA: 'in' }],
      [22, A.wide, B.kick1],
      [30, A.hold, B.kick2],
      [38, null, B.spent],
      [39, A.call, null],
      [45, A.call, D(B.spent, { head: 30 })],
      [49, A.open, null, { ease: 'out' }],
      [51, null, B.drop],
      [56, A.push, null],
      [62, A.knees, B.lie],
      [69, A.up, null],
      [78, FE_A, FE_B, { ease: 'out' }],
    ],
    marks: [[3, 'Push', 'event'], [8, 'Bridge', 'event'], [15, 'Fall', 'event'], [45, 'Whistle', 'event'], [49, 'Release', 'event']],
  };
}
