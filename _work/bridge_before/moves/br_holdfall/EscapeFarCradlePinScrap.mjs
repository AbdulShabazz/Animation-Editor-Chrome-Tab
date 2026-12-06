// Scramble out of the far-cradle pin: EscapeFarCradleScrap (moves/br_esc_cradle, imported, not copied) started on
// CRADLE_PIN_FAR, where every rung of the far-cradle ladder ends, instead of CRADLE_HOLD_FAR. Same setup as
// EscapeFarCradlePin. Scrap success ends with A on top (TOP), scrap fail with A underneath (TOP, A bottom).
// Count states: frames of this file (30 per second); A is the wrestler on the back.
import { move } from '../../tools/dsl.mjs';
import Base from '../br_esc_cradle/EscapeFarCradleScrap.mjs';
import { swap } from '../br_esc_cradle/poses.mjs';
import { CRADLE_PIN_FAR } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [A0, B0] = swap(CRADLE_PIN_FAR);                                        // the pin with the roles exchanged: A held

export default liftToes(move({
  ...Base,
  id: 'EscapeFarCradlePinScrap', name: 'Scramble out of the far-cradle pin', from: 'CRADLE_PIN_FAR (A held)',
  setup: [[0, A0, B0], ...Base.setup.slice(1)],
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 29]] }, F: { criteria: [[0, 29]] } },
}), { keep: [Base], except: ['B.L'] });
