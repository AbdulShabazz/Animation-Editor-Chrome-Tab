// Escape from the far-cradle pin: the escape of the far-cradle ladder (the response of the bottom wrestler in a rung).
// It is EscapeFarCradle (moves/br_esc_cradle, imported, not copied) started on CRADLE_PIN_FAR, where every rung ends, instead
// of CRADLE_HOLD_FAR, and with its Fail ending back on the pin so the ladder can go on. A is held on the back with both
// shoulders down; from the pin he bridges on the free foot at once (the shoulders come up within 0.1 s), gets a hand on the
// lock and kicks the leg straight. Success: the lock breaks, he turns away and builds the base with B riding (TOP, A
// underneath). Fail: B hangs on, drives knee and head together and rocks him back onto the shoulders (the pin).
// Count states: frames of this file (30 per second); A is the wrestler on the back.
import { move } from '../../tools/dsl.mjs';
import Base from '../br_esc_cradle/EscapeFarCradle.mjs';
import { swap } from '../br_esc_cradle/poses.mjs';
import { CRADLE_PIN_FAR } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [A0, B0] = swap(CRADLE_PIN_FAR);                                        // the pin with the roles exchanged: A held
const LAST = Base.defense[Base.defense.length - 1];                     // the Fail's last key: the hold, replaced by the pin

export default liftToes(move({
  ...Base,
  id: 'EscapeFarCradlePin', name: 'Escape from the far-cradle pin', from: 'CRADLE_PIN_FAR (A held)',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [[0, A0, B0], ...Base.setup.slice(1)],
  failTo: 'CRADLE_PIN_FAR (A held)',
  defense: [...Base.defense.slice(0, -1), [LAST[0], A0, B0, LAST[3]]],
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 31.5]] }, F: { criteria: [[0, 68]] } },
}), { keep: [Base] });
