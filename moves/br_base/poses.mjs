// Poses and helpers of the family br_base: the automatic "build to the base" after a near fall (TODO.md 2.3 step 4).
// Every clip of the family is a single: the holder (A) lets the hold go and follows, the bottom wrestler (B) turns off
// his back onto the stomach and builds to hands and knees, and the pair ends on TOP (OA, OB) with A riding. Nobody
// fights: there is no Success and no Fail.
// Conventions of tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm at 178 cm.
// In all the holds B lies with the head toward +x (or +y, Peterson) and A is on B's right side (+y); B turns away from A
// over his far (left) shoulder, twist 180 -> 360, so on the stomach his left side is toward A, as TOP has it.
import { D, O } from '../../tools/dsl.mjs';
import { PA, PB, OA, OB } from '../../tools/poses_base.mjs';
import { toBody, M, mix, step, LEGS, PA_FL, PA_FR } from '../pins/poses.mjs';
import { toWorld, legsMirror, KNEES } from '../br_nearpin/poses.mjs';

export { D, O, M, mix, step, toBody, toWorld, PA, PB, OA, OB, PA_FL, PA_FR, KNEES };

// ---------------------------------------------------------------- A going behind: from across the chest to the ride
// A's toes on the mat (pair space): half way round, and in the TOP ride (the left foot flat, the right shin down)
export const A_FL1 = [30, 84, 12], A_FR1 = [-22, 78, 12];
export const OA_FL = toWorld(OA.base, OA.yaw, OA.fL), OA_FR = toWorld(OA.base, OA.yaw, OA.fR);
/**
 * A's body on the way from a hold pose `from` (t = 0) to the ride OA (t = 1): base, yaw, lean and pelvis are blended,
 * the feet (and free hands) are given as mat points in pair space. Before t = 0.75 the legs are the sprawled legs of the
 * hold, after it the kneeling legs of the ride.
 */
export const followFrom = from => (t, o = {}, mat = {}) => M(t < 0.75 ? mix(from, OA, t) : mix(OA, from, 1 - t), o, mat);
/** From NEARFALL (PA). */
export const follow = followFrom(PA);

// ---------------------------------------------------------------- B turning away from A onto the stomach, and the base
// B's legs through the turn (body frame): knees tipped over, on the left side, nearly prone
export const AWAY = {
  over: legsMirror(LEGS.over), side: legsMirror(LEGS.side),
  tilt: legsMirror({ fL: [-66, 2, 18], fyL: 70, fpL: -55, kL: [0.3, 0.9, -0.1], fR: [-68, -22, 13], fyR: 50, fpR: -60, kR: [0.3, 1, -0.2] }),
};
// B's legs while he builds the base (body frame of OB): flat on the stomach, then the knees drawn up under the hips
// with the toes dragging, for a pelvis 18, 28, 38 and 43.5 cm high (the knee joints stay on the mat, 7 to 7.5 cm, as in
// OB; tools/dsl.mjs estimates them). OB itself is the last stage.
const kneel = (x, u, fp, k = 0.2) => ({ fL: [x, 17, u], fR: [x, -17, u], fpL: fp, fpR: fp, fyL: 12, fyR: -12, kL: [1, k, -0.8], kR: [1, -k, -0.8] });
export const BUILD = [
  { h: 18, ...kneel(-76, 12, -82), fL: [-76, 20, 12], fR: [-76, -20, 12], kL: [0.1, 0.3, -1], kR: [0.1, -0.3, -1] },
  { h: 28, ...kneel(-71.5, 11.5, -80, 0.25) },
  { h: 38, ...kneel(-62.5, 11, -78) },
  { h: 43.5, ...kneel(-53, 11, -76) },
];
/** B on the way up from the stomach: stage `i` of BUILD on OB's place, with `o`. */
export const build = (i, o = {}) => { const { h, ...legs } = BUILD[i]; return D(OB, { pel: [0, 0, h], ...legs, ...o }); };
// B's hands on the stomach: as he comes down off the left side (the left arm long on the mat past the head, where he
// rolled over it; the right hand on the mat beside the ribs), the hands drawn in under the shoulders, then posted as OB
// has them
export const FLAT = { hL: [80, 14, 7], eL: [-0.2, 1, 0.5], hR: [46, -34, 8], eR: [-1, -0.6, 0.3] };
export const HALF = { hL: [56, 24, 8], eL: [-0.6, 0.6, 0.1], hR: [56, -24, 8], eR: [-0.6, -0.6, 0.1] };
export const POSTED = { hL: [62, 22, 8], hR: [62, -22, 8], eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1] };

// ---------------------------------------------------------------- A's grips while he follows
export const ON_BACK = (off, name = 'Left hand on the back') => O('spine_03', off, { name });
export const ON_HIP = (off, name = 'Right hand over the hip') => O('pelvis', off, { name });
export const NEAR_ARM = (off, name = 'Left hand on the near arm') => O('upperarm_l', off, { name });
export const WAIST = (off, name = 'Right arm round the waist') => O('spine_01', off, { name });

// ---------------------------------------------------------------- the start of a clip (2026-12-04)
/**
 * The hold pose of frame 0 with the grips of `hands` (['hL', 'hR']) letting go at once: the grip ends on frame 0 and
 * blends out in `blendOut` frames (2), instead of holding a frame longer and blending out in 4. A hand that the release
 * frees then leaves on its own keys, which start from rest (tools/dsl.mjs START). Held longer, it stayed on the
 * opponent's limb while that limb and its own keyed place moved apart (up to 34 cm), was dragged along on the first
 * frames, and then caught up while its elbow, which is not held, had already swung. The pose itself, and so frame 0,
 * is unchanged.
 */
export const letGo = (pose, hands, blendOut = 2) => {
  const q = { ...pose };
  for (const h of hands) { if (!q[h] || !q[h].on) throw new Error(`letGo: ${h} is not a grip`); q[h] = { ...q[h], extend: false, blendOut }; }
  return q;
};
