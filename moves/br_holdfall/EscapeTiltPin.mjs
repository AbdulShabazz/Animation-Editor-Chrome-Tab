// Escape from the tilt pin (right): the escape of the tilt ladder (the response of the bottom wrestler in a rung). It is
// EscapeTilt (moves/br_esc_cradle, imported, not copied) started on TILT_PIN, where every rung ends, instead of TILT_HOLD,
// and with its Fail ending back on the pin so the ladder can go on. From the pin A turns the shoulders up off the mat at
// once and gets the free hand on the grip. Success: the wrist rips free, he posts it, kicks out of the hook and builds the
// base with B riding (TOP, A underneath). Fail: B keeps the wrist and tilts him back onto the shoulders (the pin). The
// left tilt is the mirror image.
// Count states: frames of this file (30 per second); A is the wrestler on the back.
import { move } from '../../tools/dsl.mjs';
import Base from '../br_esc_cradle/EscapeTilt.mjs';
import { swap } from '../br_esc_cradle/poses.mjs';
import { TILT_PIN } from './poses.mjs';

const [A0, B0] = swap(TILT_PIN);                                        // the pin with the roles exchanged: A held
const LAST = Base.defense[Base.defense.length - 1];                     // the Fail's last key: the hold, replaced by the pin

export default move({
  ...Base,
  id: 'EscapeTiltPin', name: 'Escape from the tilt pin', from: 'TILT_PIN (A held)',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [[0, A0, B0], ...Base.setup.slice(1)],
  failTo: 'TILT_PIN (A held)',
  defense: [...Base.defense.slice(0, -1), [LAST[0], A0, B0, LAST[3]]],
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 3.5], [8.5, 15.5]] }, F: { criteria: [[0, 3.5], [8.5, 15.5], [27.5, 43], [59, 68]] } },
});
