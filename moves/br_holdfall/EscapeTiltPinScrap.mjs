// Scramble out of the tilt pin (right): EscapeTiltScrap (moves/br_esc_cradle, imported, not copied) started on TILT_PIN,
// where every rung of the tilt ladder ends, instead of TILT_HOLD. Same setup as EscapeTiltPin. Scrap success ends with A
// on top (TOP), scrap fail with A underneath (TOP, A bottom). The left tilt is the mirror image.
// Count states: frames of this file (30 per second); A is the wrestler on the back.
import { move } from '../../tools/dsl.mjs';
import Base from '../br_esc_cradle/EscapeTiltScrap.mjs';
import { SETUP } from './EscapeTiltPin.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

export default liftToes(move({
  ...Base,
  id: 'EscapeTiltPinScrap', name: 'Scramble out of the tilt pin', from: 'TILT_PIN (A held)',
  setup: SETUP,
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 3.5], [8.5, 15.5]] }, F: { criteria: [[0, 3.5], [8.5, 15.5]] } },
}), { keep: [Base, { setup: SETUP }] });
