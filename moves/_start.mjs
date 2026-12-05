// The starts of clips (2026-12-04). Not a spec (the export skips files that start with "_").
//
// A clip starts where the clip before it ended, and that one ends settled (README, "Settles at the ends of clips"), so
// nothing may jump between frames 0 and 1. tools/dsl.mjs starts every wrestler from rest (START); this file holds what
// the timing alone cannot fix.
//
// tieStartA: the clips that start on TIE and let go of A's left hand on B's right elbow on the first frames. tools/dsl.mjs
// places A's hands before it knows where B's arms are, so the keyed target of that grip lies 46 cm from the elbow the
// editor solves (moves/_tietail.mjs, the same fault at the ends). While the grip holds, that does not show; as it let go,
// the hand was thrown toward the keyed place: 22 cm between frames 0 and 1 and the elbow 50 cm (Head Chancery, Snap-Down
// Double). The grip of the first key now carries the place where the editor holds it as its keyed target (O(..., { keyed })
// of tools/dsl.mjs, measured on the idles of both character sets), so the hand that lets go is already where it is held.
// The grip, its timing and frame 0 are unchanged; nothing else of the clip moves.
import { D } from '../tools/dsl.mjs';
import { TIE_HL } from './_tietail.mjs';

/** A's left hand on B's right elbow in TIE, where the editor holds it: A's body frame (fwd, left, up), 178 cm units. */
export const TIE_HELD = { Male: TIE_HL, Female: [44.87, 14.46, 109.55] };

/**
 * The key list of a clip that starts on TIE with A's left hand on B's elbow (TA.hL, or a variant of it with other blend
 * settings): A's pose on frame 0, and on the keys right after it that repeat that very pose, gets the grip's keyed target
 * TIE_HELD. Returns a new list.
 */
export function tieStartA(keys) {
  const [f0, A0] = keys[0];
  if (f0 !== 0 || !A0 || !A0.hL || A0.hL.on !== 'lowerarm_r') throw new Error('tieStartA: the first key must hold A\'s left hand on B\'s right forearm');
  const A1 = D(A0, { hL: { ...A0.hL, keyed: TIE_HELD } });
  const out = keys.slice();
  for (let i = 0; i < out.length; i++) {
    if (!out[i][1]) continue;
    if (out[i][1] !== A0) break;
    out[i] = [out[i][0], A1, ...out[i].slice(2)];
  }
  return out;
}

/**
 * B's left hand on A's right elbow (TB.hL) in a clip that starts on TIE and moves that hand away on B's first key. B's
 * grips are placed after A's joints, so their keyed targets are right; but the grip of frame 0 was held one spec frame
 * longer and blended out over 4, so the hand stayed on A's elbow while its keyed place left, then caught up at 8 to 13 cm a
 * frame, and the folded elbow flipped. The grip of frame 0 (and of the keys right after it that repeat B's pose) now ends
 * on its own frame and blends out over `blendOut` spec frames, so the hand follows its keys from rest. Frame 0 unchanged.
 */
export function tieStartB(keys, { blendOut = 2 } = {}) {
  const B0 = keys[0][2];
  if (keys[0][0] !== 0 || !B0 || !B0.hL || B0.hL.on !== 'lowerarm_r') throw new Error('tieStartB: the first key must hold B\'s left hand on A\'s right forearm');
  const { extend, blendOut: _bo, ...grip } = B0.hL;
  const B1 = D(B0, { hL: { ...grip, extend: false, blendOut } });
  const out = keys.slice();
  for (let i = 0; i < out.length; i++) {
    if (!out[i][2]) continue;
    if (out[i][2] !== B0) break;
    out[i] = [out[i][0], out[i][1], B1, ...out[i].slice(3)];
  }
  return out;
}

/** Both: tieStartB(tieStartA(keys)) for a clip whose first keys let go of both elbow grips. */
export const tieStart = (keys, opt = {}) => tieStartB(tieStartA(keys), opt);
