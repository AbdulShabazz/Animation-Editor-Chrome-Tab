// Scramble out of the near-cradle pin: EscapeNearCradleScrap (moves/br_esc_cradle, imported, not copied) started on
// CRADLE_PIN, where every rung of the near-cradle ladder ends, instead of CRADLE_HOLD. Same setup as EscapeNearCradlePin.
// Scrap success ends with A on top (TOP), scrap fail with A underneath (TOP, A bottom).
// Count states: frames of this file (30 per second); A is the wrestler on the back.
import { move } from '../../tools/dsl.mjs';
import Base from '../br_esc_cradle/EscapeNearCradleScrap.mjs';
import { swap } from '../br_esc_cradle/poses.mjs';
import { CRADLE_PIN } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [A0, B0] = swap(CRADLE_PIN);                                        // the pin with the roles exchanged: A held

export default liftToes(move({
  ...Base,
  id: 'EscapeNearCradlePinScrap', name: 'Scramble out of the near-cradle pin', from: 'CRADLE_PIN (A held)',
  setup: [[0, A0, B0], ...Base.setup.slice(1)],
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 31]] }, F: { criteria: [[0, 31]] } },
}), { keep: [Base] });
