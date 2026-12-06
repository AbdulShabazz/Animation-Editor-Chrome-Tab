// Escape from the tilt pin (right): the escape of the tilt ladder (the response of the bottom wrestler in a rung). It is
// EscapeTilt (moves/br_esc_cradle, imported, not copied) started on TILT_PIN, where every rung ends, instead of TILT_HOLD,
// and with its Fail ending back on the pin so the ladder can go on. From the pin A turns the shoulders up off the mat at
// once and gets the free hand on the grip. Success: the wrist rips free, he posts it, kicks out of the hook and builds the
// base with B riding (TOP, A underneath). Fail: B keeps the wrist and tilts him back onto the shoulders (the pin). The
// left tilt is the mirror image.
// Count states: frames of this file (30 per second); A is the wrestler on the back.
import { move, D } from '../../tools/dsl.mjs';
import Base from '../br_esc_cradle/EscapeTilt.mjs';
import { swap } from '../br_esc_cradle/poses.mjs';
import { TILT_PIN } from './poses.mjs';
import { liftToes } from '../_toes.mjs';
import { between } from '../_settle.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [A0, B0] = swap(TILT_PIN);                                        // the pin with the roles exchanged: A held
const LAST = Base.defense[Base.defense.length - 1];                     // the Fail's last key: the hold, replaced by the pin
const [K5, K11] = Base.setup.filter(k => k[0] > 0 && k[1]);                // A's first two keys of EscapeTilt's setup: frames 5 and 11
const REST = [0.42, 0, 0.75, 0.75];                                      // from rest, arriving at speed: the turn runs on into the tilt
// A's right hand (2026-12-04). From the pin it came 73 cm to the grip in 10 frames at 60 fps, straight through its own shoulder
// (15 cm a frame, the elbow 27). Now the turn of key 5 carries the arm as it lay (the hand by the head, the same elbow
// swivel), key 8 (half way between A's keys 5 and 11) brings the hand round in front of the shoulder, and it closes on B's
// gripping hand on key 11 (keyed: where the grip holds it there, 19 cm from the builder's estimate). EscapeTiltPinScrap
// uses this setup too.
const A_TURN = D(K5[1], { hR: [57, 21, 67], eR: -14 });
const A_ACROSS = between(K5[1], K11[1], 0.5, { hR: [46.5, -5, 78], eR: [0, 0.1, 1] });
const A_GRIP = D(K11[1], { hR: { ...K11[1].hR, keyed: [19.8, -9.2, 54.6], blendIn: 2 } });
export const SETUP = [[0, A0, B0], ...Base.setup.slice(1).flatMap(k => (k === K5 ? [[k[0], A_TURN, k[2], { ...k[3], ease: REST }]]
  : k === K11 ? [[8, A_ACROSS, null], [k[0], A_GRIP, ...k.slice(2)]] : [k]))];

export default liftToes(move({
  ...Base,
  id: 'EscapeTiltPin', name: 'Escape from the tilt pin', from: 'TILT_PIN (A held)',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: SETUP,
  failTo: 'TILT_PIN (A held)',
  // The keys before the last are on the way to the pin, A's half way and B's three quarters (2026-12-04: from the hold,
  // B's legs came 32 cm round into the pin over the last 6 frames, 6 cm per frame on the last ones, and A was still
  // falling back onto the shoulders)
  defense: [...Base.defense.slice(0, -3), [60, between(Base.defense[Base.defense.length - 3][1], A0, 0.5), null],
    [62, null, between(Base.defense[Base.defense.length - 2][2], B0, 0.75)], [LAST[0], A0, B0, LAST[3]]],
  // (2026-12-05: the Fail's third span ends on 45, not 43, and the last begins on 55, not 59: A's back is at 45 degrees or less
  // to the mat on those frames as on the others. The gaps that remain are his turns up past 45 degrees.)
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 3.5], [8.5, 15.5]] }, F: { criteria: [[0, 3.5], [8.5, 15.5], [27.5, 45], [55, 68]] } },
}), { keep: [Base, { setup: SETUP }] });
