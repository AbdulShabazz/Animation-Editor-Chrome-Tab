// Build to the base from the near-cradle pin (no side): the automatic transition from CRADLE_PIN to TOP after the near
// fall. In the pin B is rocked back on both shoulders with the head pulled to the left knee, the right foot on the mat; A
// lies chest down across him from B's right side, the left arm around the head and the right arm behind the knee, the
// hands locked. A opens the lock ('Release') and eases the chest off: the head and the knee come apart, B's leg comes
// down and his back unrolls while he turns away from A over the far shoulder onto the stomach in one motion (the near
// shoulder is off the mat at once); then the knees come under and he builds to hands and knees in one rise. A's chest
// slides onto B's back, the right hand rides over the hip and round the waist, and he follows round behind the hips into
// the ride (TOP). The turn and the build are those of BuildToBase (_base.mjs) from the pin's own places.
// fromCradle() is shared with the far cradle, which differs in the knee that A holds.
import { single } from '../../tools/dsl.mjs';
import { CRADLE_PIN, CRADLE_PIN_FAR, CA_FL, CA_FR, world, jointOf } from '../br_holdfall/poses.mjs';
import { M, step, followFrom, AWAY, letGo } from './poses.mjs';
import { tail, turnB, byFrame, BACK, HIP } from './_base.mjs';

const plus = (a, b) => a.map((v, i) => +(v + b[i]).toFixed(1));
export function fromCradle(side) {
  const near = side === 'near', [HA, HB] = near ? CRADLE_PIN : CRADLE_PIN_FAR;
  const fol = (t, o, mat) => followFrom(HA)(t, { eL: null, eR: null, ...o }, mat);   // the elbows of the lock are free again
  const TOES = { fL: CA_FL, fR: CA_FR }, FL1 = [-12, 102, 12], FR1 = [-46, 60, 12];      // A's toes in the pin and half way round
  const T = tail(28, { fol, fl1: FL1, fr1: FR1, at: [[21, -3], [22, 0], [22, 0], [22, 0]] });
  // the hands as the lock opens: the left beside B's neck on A's side, the right drawn back off the knee
  const NECK = jointOf(HB, 'neck_01'), KNEE = jointOf(HB, near ? 'calf_l' : 'calf_r');
  // B's held leg coming down and the back unrolling, on the first keys of his turn (body frame)
  const DOWN = near
    ? [{ fL: [8, -2, 60], kL: [0.6, 0, 0.8], fpL: -10 }, { fL: [-22, -14, 34], kL: [0, -0.4, 1], fpL: 0 }]
    : [{ fR: [12, 2, 62], kR: [0.6, -0.3, 0.8], fpR: -10 }, { fR: [-16, 4, 40], kR: [0, -0.5, 1], fpR: 0 }];   // clear of A's chest
  const keys = byFrame([
    // (the starts of clips, 2026-12-04: A's hand behind the knee lets go at once, so the leg that comes down does not drag
    // it along, and the first key of B's turn is on frame 4, not 3: the held leg has 23 cm to go on it)
    [0, letGo(HA, ['hR']), HB],
    // the release: the lock opens, the arms come off the head and the knee, the chest eases off (on frame 4 with the default
    // timing, not on 3 with 'out': the right hand has 20 cm to go and both elbows swing free; the mark stays on frame 3)
    [4, M(HA, { base: [20, 61], pel: [0, 0, 43], pitch: 70, head: -28, eL: null, eR: null }, { ...TOES, hL: plus(NECK, [0, 12, 8]), hR: plus(KNEE, [-2, 16, 2]) }), null],
    ...turnB(HB, { f: [4, 8, 12, 17, 22], at: [[16, -5], [16, -7], [17, -8], [18, -8], [19, -6]], yaw: [9, 8, 6, 4, 2],
      heels: near ? { fR: world(HB, HB.fR) } : { fL: world(HB, HB.fL) },
      arms: { 0: { pel: [0, 0, 24], pitch: 120, spine: 44, head: 20, ...DOWN[0] }, 1: { pel: [0, 0, 25], pitch: 104, spine: 28, head: 10, ...DOWN[1] },
        2: { pel: [0, 0, 25], pitch: 94, spine: 12 }, 3: { pel: [0, 0, 24], pitch: 88 } } }),
    // A's chest is carried up by the shoulder that comes round; the hands ride on the back and over the hip
    [9, M(HA, { base: [20, 63], pel: [0, 0, 47], pitch: 66, head: -26, eL: null, eR: null, hL: BACK, hR: HIP }, TOES), null],
    [19, fol(0.15, { pel: [0, 0, 43], pitch: 70, hL: BACK, hR: HIP }, { fL: CA_FL, fR: step(CA_FR, FR1) }), null],
    [24, fol(0.3, { pel: [0, 0, 40], pitch: 72, hL: BACK, hR: HIP }, { fL: step(CA_FL, FL1), fR: FR1 }), null],
    ...T.keys,
  ]);
  return { keys, keep: [4, ...T.keep], marks: [[3, 'Release', 'event'], [8, 'Turn', 'event'], [T.base, 'Base', 'event'], [T.control, 'Control', 'event']] };
}

const { keys, keep, marks } = fromCradle('near');

export default single({
  id: 'BuildToBaseNearCradle', name: 'Build to the base (after a near fall in the near cradle)', from: 'CRADLE_PIN', to: 'TOP',
  count: { bottom: 'B', criteria: 'auto', down: 'auto', scored: false },
  calm: { keep },    // B's shoulder off the mat at once; his knees stay on the mat while they come under
  keys, marks,
});
