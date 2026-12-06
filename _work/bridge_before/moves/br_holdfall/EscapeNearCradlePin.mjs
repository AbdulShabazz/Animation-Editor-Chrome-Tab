// Escape from the near-cradle pin: the escape of the near-cradle ladder (the response of the bottom wrestler in a rung).
// It is EscapeNearCradle (moves/br_esc_cradle, imported, not copied) started on CRADLE_PIN, where every rung ends, instead of
// CRADLE_HOLD, and with its Fail ending back on the pin so the ladder can go on. From the pin A bridges at once, gets a hand
// on the lock, scoots and kicks. Success: the lock breaks, he turns away over the shoulder and builds the base with B
// riding (TOP, A underneath). Fail: B hangs on and rocks him back onto the shoulders (the pin).
// Count states: frames of this file (30 per second); A is the wrestler on the back.
import { move } from '../../tools/dsl.mjs';
import Base from '../br_esc_cradle/EscapeNearCradle.mjs';
import { swap } from '../br_esc_cradle/poses.mjs';
import { CRADLE_PIN } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [A0, B0] = swap(CRADLE_PIN);                                        // the pin with the roles exchanged: A held
const LAST = Base.defense[Base.defense.length - 1];                     // the Fail's last key: the hold, replaced by the pin

export default liftToes(move({
  ...Base,
  id: 'EscapeNearCradlePin', name: 'Escape from the near-cradle pin', from: 'CRADLE_PIN (A held)',
  share: { frame: 24, mode: 'hold', ease: 'inout' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [[0, A0, B0], ...Base.setup.slice(1)],
  failTo: 'CRADLE_PIN (A held)',
  defense: [...Base.defense.slice(0, -1), [LAST[0], A0, B0, LAST[3]]],
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 32.5]] }, F: { criteria: [[0, 70]] } },
}), { keep: [Base] });
