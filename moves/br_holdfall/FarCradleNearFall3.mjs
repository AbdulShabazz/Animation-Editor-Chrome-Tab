// Far Cradle Near Fall 3 Points (no side): the second rung of the far-cradle ladder, 1.0 s from CRADLE_PIN_FAR back to it. B
// frames on A's head and shoulder, turns in, bridges into the frame, short ('Bridge', 2026-12-05), and shrimps the hips away
// from A on the free foot as the arch comes down; A rides the bridge, follows the hips on planted feet and hooks the knee deeper. The last 0.5 s B settles flat on both shoulders.
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md); the keys are in _cradle.mjs.
// Calmed 2026-12-03 (A's left toe walked in and back and B's breathing key are taken out; see thin() in poses.mjs).
import { single } from '../../tools/dsl.mjs';
import { rung3, SIDES } from './_cradle.mjs';
import { thin, D } from './poses.mjs';

const FL = { fL: SIDES.far.pin[0].fL };
const r = rung3('far');
// 2026-12-04, the first frames: B's left hand was on A's head by frame 3 (45 cm past its own shoulder, the elbow flipping).
// On 3 it is lifted on the way, the elbow led, and it frames on the head on 6; B's first key starts from rest and runs on.
const REST = [0.42, 0, 0.75, 0.75];
const keys = thin(r.keys, { A: { drop: [17], set: { 7: FL, 11: FL } }, B: { drop: [22], set: { 3: { hL: [51, -29, 38], eL: [-0.5, -0.6, 0.6] }, 6: p => D(p, { hL: { ...p.hL, blendOut: 1 } }) } } })
  .map(k => (k[0] === 3 ? [k[0], k[1], k[2], { ...k[3], easeB: REST }] : k)), marks = r.marks;

export default single({
  id: 'FarCradleNearFall3', name: 'Far Cradle Near Fall 3 Points', from: 'CRADLE_PIN_FAR', to: 'CRADLE_PIN_FAR',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  calm: { keep: r.keep },   // the beats of the bridge and the shrimp (see _cradle.mjs)
  keys, marks,
});
