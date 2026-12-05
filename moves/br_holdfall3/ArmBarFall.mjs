// Arm Bar Fall (right), 2.6 s: the fall from the arm bar hold. B turns into A and throws a last bridge off the heels, the
// free hand on A's hip, the near arm still trapped behind him; A rides it and drives his chest across, and the arch
// collapses. Both shoulders are flat ('Fall') and stay flat for a second under A's weight while A looks for the referee
// ('Whistle'). A lets go of the head and the thigh ('Release') and kneels up at B's side; B rolls the arm out from under his
// back and lies flat, spent (FALL_END, as moves/br_nearpin/Pinfall.mjs ends).
// Timing as moves/br_holdfall2/PetersonFall.mjs: 'Fall' 0.5 s, 'Whistle' 1.5 s, so the 1 s count completes on the
// whistle; the keys are in _armbar.mjs.
import { single } from '../../tools/dsl.mjs';
import { fall } from './_armbar.mjs';
import { firstKey } from './poses.mjs';

// Start (2026-12-04, the starts of clips): B's first key, the free hand to A's hip (21 cm) and the near heel in, is played
// on frame 3 instead of 2 and leaves the hold slowly ('in'): the hand moved 9 cm in one 60 fps frame, now 4. The mark
// 'Turn' stays on frame 2.
const { keys, marks, keep } = firstKey(fall('near'), 'B', { to: 3, ease: 'in', grips: { hR: { blendIn: 0 } } });

export default single({
  id: 'ArmBarFall', name: 'Arm Bar Fall', side: 'R', from: 'ARMBAR_NEAR', to: 'FALL_END',
  // near-fall criteria from the start to the release; both shoulders held down from 'Fall' to the release ('Whistle' 1 s after 'Fall')
  count: { criteria: [[0, 48]], down: 'auto' },
  calm: { keep },   // B's beats (see _armbar.mjs)
  keys, marks,
});
