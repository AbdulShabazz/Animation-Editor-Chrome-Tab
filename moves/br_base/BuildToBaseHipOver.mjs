// Build to the base from the hip over hold (right): the automatic transition from HIPOVER_HOLD to TOP after the near
// fall. In the hold B is on the back with the head toward +x; A lies chest down across his chest from B's right side with
// the whizzer over B's right arm and the right hand blocking the far hip, the legs sprawled wide. A eases the chest off
// and lets the whizzer and the hip go ('Release'); B's near shoulder is off the mat at once, the far arm goes long on the
// mat past the head and he turns away from A over that shoulder onto the stomach in one motion; then he plants the hands,
// draws the knees under and pulls himself forward to hands and knees in one rise. A's chest slides onto B's back, the
// right hand rides over the hip and round the waist, and he swings the legs round behind the hips into the ride (TOP).
// The turn and the build are those of BuildToBase (_base.mjs) from the hold's own places.
import { single } from '../../tools/dsl.mjs';
import { HIPOVER_HOLD } from '../br_peterson/poses.mjs';
import { M, step, followFrom, toWorld } from './poses.mjs';
import { tail, turnB, byFrame, BACK, HIP } from './_base.mjs';

const [HA, HB] = HIPOVER_HOLD;
const fol = (t, o, mat) => followFrom(HA)(t, { eL: null, ...o }, mat);          // the whizzer's elbow is free again
// A's toes (pair space): in the hold, half way round
const TL = toWorld(HA.base, HA.yaw, HA.fL), TR = toWorld(HA.base, HA.yaw, HA.fR), FL1 = [0, 92, 12], FR1 = [-46, 62, 12];
// B on the stomach at (2, -8), then pulling himself forward onto the base: the hands are planted where OB has them
const T = tail(28, { fol, fl1: FL1, fr1: FR1, at: [[2, -8], [8, -5], [14, -3], [19, -1]],
  stage: [{}, { hL: [72, 27, 8], hR: [72, -17, 8] }, { hL: [68, 25, 8], hR: [68, -19, 8] }, { hL: [64, 23, 8], hR: [64, -21, 8] }],
  a45: { pel: [0, 0, 37], pitch: 68 } });

export default single({
  id: 'BuildToBaseHipOver', name: 'Build to the base (after a near fall in the hip over hold)', side: 'R', from: 'HIPOVER_HOLD', to: 'TOP',
  count: { bottom: 'B', criteria: 'auto', down: 'auto', scored: false },
  calm: { keep: [4, ...T.keep] },    // B's shoulder off the mat at once; his knees stay on the mat while they come under
  keys: byFrame([
    [0, HA, HB],
    // the release: A's chest comes off, the whizzer and the hand on the hip let go
    [3, M(HA, { base: [14, 32], pel: [0, 0, 31], pitch: 61, head: -26, eL: null }, { fL: TL, fR: TR, hL: [30, 16, 24], hR: [-20, -20, 32] }), null, { ease: 'out' }],
    // B's turn from the hold's place: the hand leaves A's head and goes long past his own, the whizzered arm comes down
    // out of A's armpit to his side and then across
    // (the first key on frame 4, not 3: the whizzered hand has 33 cm to go on it; the starts of clips, 2026-12-04)
    ...turnB(HB, { f: [4, 8, 12, 17, 22], at: [[-22, -15], [-20, -17], [-17, -17], [-11, -16], [-5, -12]], yaw: [1, 3, 4, 4, 3],
      heels: { fL: toWorld(HB.base, HB.yaw, HB.fL), fR: toWorld(HB.base, HB.yaw, HB.fR) },
      arms: { 0: { head: 4, hyaw: 0, hL: [50, -30, 28] }, 1: { hyaw: 16, hL: [68, -36, 12] } } }),
    // A's chest is carried up by the shoulder that comes round; the hands ride on the back and over the hip
    [9, M(HA, { base: [14, 33], yaw: -89, pel: [0, 0, 36], pitch: 59, head: -26, eL: null, hL: BACK, hR: HIP }, { fL: TL, fR: TR }), null],
    [19, fol(0.15, { pel: [0, 0, 36], pitch: 62, hL: BACK, hR: HIP }, { fL: TL, fR: step(TR, FR1) }), null],
    [24, fol(0.3, { pel: [0, 0, 38], pitch: 65, hL: BACK, hR: HIP }, { fL: step(TL, FL1), fR: FR1 }), null],
    ...T.keys,
  ]),
  marks: [[3, 'Release', 'event'], [8, 'Turn', 'event'], [T.base, 'Base', 'event'], [T.control, 'Control', 'event']],
});
