// Near Cradle Near Fall 3 Points (no side): the second rung of the near-cradle ladder, 1.0 s from CRADLE_PIN back to it. B
// frames the right forearm across A's neck, turns in and shrimps the hips away from A; A follows the hips on planted feet
// and hooks the knee deeper. The last 0.5 s B settles flat on both shoulders.
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md); the keys are in _cradle.mjs.
// Calmed 2026-12-03 (A's left toe walked in and back and B's breathing key are taken out; see thin() in poses.mjs).
import { single } from '../../tools/dsl.mjs';
import { rung3, SIDES } from './_cradle.mjs';
import { thin } from './poses.mjs';

const FL = { fL: SIDES.near.pin[0].fL };
const r = rung3('near');
const keys = thin(r.keys, { A: { drop: [17], set: { 7: FL, 11: FL } }, B: { drop: [22] } }), marks = r.marks;

export default single({
  id: 'NearCradleNearFall3', name: 'Near Cradle Near Fall 3 Points', from: 'CRADLE_PIN', to: 'CRADLE_PIN',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys, marks,
});
