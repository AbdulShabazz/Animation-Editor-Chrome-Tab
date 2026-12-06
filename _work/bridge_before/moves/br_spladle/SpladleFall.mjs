// Spladle Fall (right), 2.6 s: the fall from the spladle hold. B turns in toward the held leg and throws a last bridge;
// A rides it, drives the knee to the shoulder and sinks in, and the arch collapses. Both shoulders are flat ('Fall') and
// stay flat for a second while A looks for the referee ('Whistle'). A lets go of the leg and unlaces ('Release') and
// kneels up beyond B's hips; B's legs come down and he lies flat, spent (SPLADLE_FALL_END in _spladle.mjs).
// Timing as moves/br_holdfall2/PetersonFall.mjs: 'Fall' 0.5 s, 'Whistle' 1.5 s, so the 1 s count completes on the
// whistle; the keys are in _spladle.mjs.
import { single } from '../../tools/dsl.mjs';
import { fall } from './_spladle.mjs';

const { keys, marks, keep } = fall();

export default single({
  id: 'SpladleFall', name: 'Spladle Fall', side: 'R', from: 'SPLADLE', to: 'SPLADLE_FALL_END',
  // near-fall criteria from the start to the release; both shoulders held down from 'Fall' to the release ('Whistle' 1 s after 'Fall')
  count: { criteria: [[0, 48]], down: 'auto' },
  calm: { keep },   // B's beats (see _spladle.mjs)
  keys, marks,
});
