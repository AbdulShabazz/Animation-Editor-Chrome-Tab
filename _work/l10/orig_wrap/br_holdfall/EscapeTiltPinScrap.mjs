// Scramble out of the tilt pin (right): EscapeTiltScrap (moves/br_esc_cradle, imported, not copied) started on TILT_PIN,
// where every rung of the tilt ladder ends, instead of TILT_HOLD. Same setup as EscapeTiltPin. Scrap success ends with A
// on top (TOP), scrap fail with A underneath (TOP, A bottom). The left tilt is the mirror image.
// Count states: frames of this file (30 per second); A is the wrestler on the back.
import { move } from '../../tools/dsl.mjs';
import Base from '../br_esc_cradle/EscapeTiltScrap.mjs';
import { swap } from '../br_esc_cradle/poses.mjs';
import { TILT_PIN } from './poses.mjs';

const [A0, B0] = swap(TILT_PIN);                                        // the pin with the roles exchanged: A held

export default move({
  ...Base,
  id: 'EscapeTiltPinScrap', name: 'Scramble out of the tilt pin', from: 'TILT_PIN (A held)',
  setup: [[0, A0, B0], ...Base.setup.slice(1)],
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 3.5], [8.5, 15.5]] }, F: { criteria: [[0, 3.5], [8.5, 15.5]] } },
});
