// Build to the base from the Peterson hold (right): the automatic transition from PETERSON_HOLD to TOP after the near
// fall. In the hold B is on the back with the head toward +y; A sits at B's right side and lies back across the chest
// with B's right wrist trapped at his waist and the left arm lifting inside B's left thigh. A lets the wrist and the
// thigh go ('Release'), sits up off the chest and turns over toward B. B's leg comes down out of the hook, the far arm
// goes long on the mat past the head and he turns away from A over that shoulder onto the stomach in one motion; then the
// knees come under and he builds to hands and knees in one rise, turning the quarter circle that TOP is turned from the
// hold. A comes chest down onto B's back, steps the left foot up beside the hips and covers with the arm round the waist.
// B's turn and build are those of BuildToBase (_base.mjs) along the places of EscapePeterson Success; A's body is the
// holder's of EscapePeterson Success (moves/br_peterson, imported, not copied, the roles exchanged with swapRoles), half
// again as slow, with a key where he sits up and a key where his left foot steps up, and the left hand on B's back.
import { single } from '../../tools/dsl.mjs';
import Escape from '../br_peterson/EscapePeterson.mjs';
import { PETERSON_HOLD } from '../br_peterson/poses.mjs';
import { swapRoles } from '../starts/poses.mjs';
import { OA, D, M, mix, step, toWorld, ON_BACK, letGo } from './poses.mjs';
import { tail, turnB, byFrame } from './_base.mjs';

const [HA, HB] = PETERSON_HOLD;
// the holder of the escape's follow-through with the roles exchanged, by the escape's frames: 25 the grips are gone and
// he sits up, 30 he has turned toward the mat with the hand on the hip, 36 chest down on the back, 44 the arm round the waist
const S = swapRoles(Escape.success), A = f => S.find(k => k[0] === f && k[1])[1];
const BACK = ON_BACK([-12, 0, 4]);                                             // taken while B's back is toward A; it is carried round on top
const E_OUT = [-0.4, 1, 0.4];                                                  // his left elbow out and up, clear of B's ribs
const TURN = D(A(30), { hL: BACK, kL: [-0.8, 0.3, -0.4] }), COVER = D(A(36), { hL: BACK, eL: E_OUT }), foot = (p, sd) => toWorld(p.base, p.yaw, p['f' + sd]);
// between them the left foot steps up beside B's hips: lifted, the knee turned out to the left (not through the mat)
const STEP_UP = M(mix(TURN, COVER, 0.5), { kL: [0, 1, 0.3], fpL: -30, eL: E_OUT }, { fL: step(foot(TURN, 'L'), foot(COVER, 'L'), 12), fR: step(foot(TURN, 'R'), foot(COVER, 'R'), 3) });

// B's stages of the build turned back toward the hold: flat at (12, -6) facing 55 degrees, then round onto the base
const T = tail(30, { at: [[12, -6], [15, -4], [18, -2], [21, -1]],
  stage: [{ yaw: 55, pel: [0, 0, 21], fL: [-74, 20, 13], fR: [-74, -20, 13], kL: [0.1, 0.5, -0.9] }, { yaw: 38 }, { yaw: 22 }, { yaw: 8 }] });
const B_KEYS = T.keys.filter(k => k[2] && !k[1]);                              // B's stages and his settle on OB (A has his own keys)

export default single({
  id: 'BuildToBasePeterson', name: 'Build to the base (after a near fall in the Peterson hold)', side: 'R', from: 'PETERSON_HOLD', to: 'TOP',
  count: { bottom: 'B', criteria: 'auto', down: 'auto', scored: false },
  calm: { keep: [4, 5, 25, ...T.keep] },    // the release, B's first key, A's step up, B's knees on the mat while they come under
  keys: byFrame([
    // (the starts of clips, 2026-12-04: B's hand on A's shoulder lets go at once, and the first two keys of his turn are on
    // frames 5 and 10, not 4 and 9: that hand has 51 cm to go on the first; held longer, it caught up at 13 cm a frame
    // while the elbow swung. The second key keeps its distance, so the right elbow is no faster than it was)
    [0, HA, letGo(HB, ['hL'])],
    // the release: A lets the wrist and the thigh go and starts to sit up off B's chest
    [4, M(HA, { pel: [0, 0, 23], pitch: -52, head: -16 }, { hR: [-46, 44, 36], hL: [-12, 8, 40] }), null, { ease: 'out' }],
    // B's turn from the hold's place (head toward +y): the right foot stays planted, the left leg comes down out of the
    // hook; the left hand leaves A's shoulder and goes long past the head, the right arm comes back from A's waist
    ...turnB(HB, { f: [5, 10, 14, 19, 24], at: [[-2, -15], [0, -14], [3, -12], [6, -10], [9, -8]], yaw: [90, 89, 87, 82, 70],
      heels: { fR: toWorld(HB.base, HB.yaw, HB.fR) },
      arms: { 0: { twist: 188, spine: 6, head: 8, hyaw: 16, fL: [-30, -18, 24], hR: [49, 28, 26], eR: [0.8, 0.5, -0.3] }, 1: { fL: [-44, -20, 14], fpL: 0 },
        3: { hL: [86, -3, 9] }, 4: { pel: [0, 0, 22], hL: [84, 5, 9] } } }),
    // A: he sits up, the hands free; he turns toward the mat, the hands on B's back and hip; the left foot steps up; chest
    // down on the back; the arm round the waist and the hand on the near arm
    [10, M(A(25), {}, { hL: [-16, 10, 42] }), null],
    [20, TURN, null],
    [25, STEP_UP, null],
    [32, COVER, null],
    [46, A(44), null],
    ...B_KEYS,
    // one settle into the ride, then both hold (B is on OB from frame 56)
    [T.control, OA, null, { ease: 'out' }],
    T.keys[T.keys.length - 1],
  ]),
  marks: [[4, 'Release', 'event'], [14, 'Turn', 'event'], [T.base, 'Base', 'event'], [T.control, 'Control', 'event']],
});
