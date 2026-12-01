// Helper of the *Set starts (family "starts"). Files that start with "_" are not specs.
// The NCAA set of the referee's position (Rule 2.1.4): once both wrestlers are in position they stay motionless for
// at least one second, then the referee blows the whistle. A *Set start is the existing start unchanged up to its
// "Set" frame, followed by the motionless hold and the whistle on the last frames. During the hold the bodies do not
// move: only a shallow breath shows in the backs (well under 1 cm at any joint), and the last frames are the position
// itself, so the clip chains into the clips that start there.
import { D } from '../../tools/dsl.mjs';
import { FRAMES } from './StartTopDown_BBottom_TopFromLeft.mjs';

/** Frames (30 per second, as all specs): both set, the whistle 32 frames (1.07 s) later, the end of the clip. */
export const SET = FRAMES.set, WHISTLE = SET + 32, END = WHISTLE + 2;

// One shallow breath: the chest rises a little and settles (spine and head only; pelvis, hands and feet stay).
const inhale = (p, k) => D(p, { spine: +(p.spine - 0.8 * k).toFixed(2), head: +(p.head + 0.6 * k).toFixed(2) });

/** The keys of a start up to its set frame, then the hold and the whistle. `keys` are the keys of the existing start. */
export function setKeys(keys) {
  const head = keys.filter(k => k[0] <= SET), last = head[head.length - 1];
  if (last[0] !== SET || !last[1] || !last[2]) throw new Error(`setKeys: the start has no key of both wrestlers on its set frame ${SET}`);
  const [a, b] = [last[1], last[2]];
  return [
    ...head,
    // the breath: the two backs are a few frames apart, as two people breathe
    [SET + 11, inhale(a, 1), null],
    [SET + 14, null, inhale(b, 1)],
    [SET + 24, a, null],
    [SET + 27, null, b],
    // set: the position itself through the whistle to the end
    // (the grips start afresh on the whistle, when both bodies are the position itself, so that the last frames are the
    // game's idle exactly; 2026-12-01)
    [WHISTLE, a, b, { reseat: true }],
    [END, a, b],
  ];
}
