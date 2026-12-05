// Build to the base from the tilt pin (right): the automatic transition from TILT_PIN to TOP after the near fall. In the
// pin A sits on the hip at B's back with B tilted back over his thighs: the left hand holds B's left wrist on the
// stomach, the right arm is hooked round B's far (right) thigh, the left foot is posted out toward B's head; B's hips are
// on A's lap and both his shoulders are on the mat on the far side. A lets the wrist and the thigh go ('Release'); B's
// near shoulder is off the mat at once, the leg comes down out of the hook and he turns the hips down, away from A, off
// the lap and onto the stomach in one motion, the far arm long on the mat past the head; then the knees come under and he
// builds to hands and knees in one rise. A draws the right leg back from under him, comes up on that knee with the arm
// over B's hips, steps the left foot up beside them and covers into the ride (TOP).
// B's turn and build are those of BuildToBase (_base.mjs) from the lap; A's body is the holder's of EscapeTilt Success
// (moves/br_esc_cradle, imported, not copied, the roles exchanged with swapRoles), slower, with his left foot kept on its
// post until it steps up and his right knee kept outside B's left leg until B's knees are under him.
import { single, O } from '../../tools/dsl.mjs';
import Escape from '../br_esc_cradle/EscapeTilt.mjs';
import { TILT_PIN, TA_FL_POST, TA_FR, jointOf } from '../br_holdfall/poses.mjs';
import { swapRoles } from '../starts/poses.mjs';
import { W } from '../br_peterson/poses.mjs';
import { OA, D, M, step, AWAY, OA_FL, OA_FR, WAIST, NEAR_ARM, letGo } from './poses.mjs';
import { tail, turnB, byFrame } from './_base.mjs';

const [HA, HB] = TILT_PIN;
// the holder of the escape's follow-through with the roles exchanged, by the escape's frames: 25 the wrist is gone, 31 up
// on the right knee with the arm over the hips, 37 chest over the back, 44 on B, 51 riding
const S = swapRoles(Escape.success), A = f => S.find(k => k[0] === f && k[1])[1];
// A's right leg while he comes up beside B's hips, as [knee, ankle] places in pair space (W of moves/br_peterson): the
// knee stays on the mat outside B's left leg until B's knees are under him, then it steps in to the ride
const kneel = (p, leg) => { const { _w, ...q } = p; return W(q, { legR: leg, fpR: -75 }); };
const K1 = [[-48, 19, 7], [-30, 30, 12]], K2 = [[-34, 38, 9], [-62, 56, 11]], K3 = [[-22, 34, 7], [-52, 50, 11]], TOE3 = [-53.8, 51, 11];
const POST = TA_FL_POST, plus = (a, b) => a.map((v, i) => +(v + b[i]).toFixed(1));
const OVER_HIPS = O('spine_01', [2, 6, 13], { name: 'Right arm over the hips' }), TOP_SH = O('upperarm_r', [0, 6, 4], { name: 'Left hand on the top shoulder' });
const ROUND = WAIST([8, -13, -6]), ARM = NEAR_ARM([2, 4, -10]);
const WRIST = jointOf(HB, 'spine_02'), HOOK = jointOf(HB, 'calf_r');           // where A's hands are in the pin: B's stomach, his far knee

// B's stages of the build from where the turn leaves him: flat at (14, -6), then forward onto the base
const T = tail(28, { at: [[14, -6], [16, -4], [19, -2], [21, -1]] });
const B_KEYS = T.keys.filter(k => k[2] && !k[1]);                              // B's stages and his settle on OB (A has his own keys)
const LAP = { kL: [-0.4, -1, 0.2], kR: [-0.2, -0.7, 0.7] };                    // B's knees as the pin has them: on his left side, toward -y

export default single({
  id: 'BuildToBaseTilt', name: 'Build to the base (after a near fall on the tilt)', side: 'R', from: 'TILT_PIN', to: 'TOP',
  count: { bottom: 'B', criteria: 'auto', down: 'auto', scored: false },
  calm: { keep: [4, ...T.keep] },    // B's shoulder off the mat at once; his knees stay on the mat while they come under
  keys: byFrame([
    // (the starts of clips, 2026-12-04: A's hand on the wrist lets go at once, and the first two keys of B's turn are on
    // frames 4 and 9, not 3 and 8: his freed hand has 41 cm to go on the first and the elbow swings half round; the second
    // keeps its distance, so the right elbow is no faster than it was)
    [0, letGo(HA, ['hL']), HB],
    // the release: the hands leave the wrist and the thigh, A sits back a little
    [4, M(HA, { pitch: 26, head: -16 }, { fL: POST, fR: TA_FR, hL: plus(WRIST, [-4, 14, 20]), hR: plus(HOOK, [-6, 16, 2]) }), null, { ease: 'out' }],
    // B's turn from the lap: the hips come down off A's thighs as they turn, the hooked leg comes down, the freed hand
    // goes long past the head
    ...turnB(HB, { f: [4, 9, 12, 17, 22], at: [[-2, 5], [0, 2], [3, -1], [7, -4], [11, -6]], yaw: [0, 1, 2, 2, 2], heels: {},
      arms: { 0: { pel: [0, 0, 30], pitch: 108, spine: 4, head: 4, twist: 196, hL: [40, -26, 34], fR: [-54, -14, 44] },
        1: { pel: [0, 0, 28], pitch: 102, spine: 2, hL: [62, -34, 18], fR: [-58, -10, 30], ...LAP },
        2: { pel: [0, 0, 27], pitch: 96, ...AWAY.side }, 3: { pel: [0, 0, 24], pitch: 90 }, 4: { pel: [0, 0, 21], pitch: 88 } } }),
    // A: the hands are free and the right leg starts back from under B; up on the right knee, the arm over B's hips and the
    // hand on his top shoulder; chest over the back; the left foot steps up and the arm goes round the waist; riding
    [10, M(A(25), {}, { fL: POST, fR: [-16, -8, 12], hL: plus(WRIST, [-6, 22, 18]), hR: plus(HOOK, [-10, 26, 6]) }), null],
    [18, kneel(M(A(31), { hR: OVER_HIPS, hL: TOP_SH }, { fL: POST }), K1), null],
    [28, kneel(M(A(37), { hR: OVER_HIPS, hL: TOP_SH }, { fL: POST }), K2), null],
    [38, kneel(M(A(44), { base: [-8, 29], pel: [0, 0, 45], hR: ROUND, hL: ARM }, { fL: step(POST, OA_FL, 8) }), K3), null],
    [48, M(A(51), { hR: ROUND, hL: ARM }, { fL: OA_FL, fR: step(TOE3, OA_FR, 7) }), null],
    ...B_KEYS,
    // one settle into the ride, then both hold (B is on OB from frame 54)
    [T.control, OA, null, { ease: 'out' }],
    T.keys[T.keys.length - 1],
  ]),
  marks: [[4, 'Release', 'event'], [12, 'Turn', 'event'], [T.base, 'Base', 'event'], [T.control, 'Control', 'event']],
});
