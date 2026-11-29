// Tech fall of the leg lace series: from the lace hold A turns one more ankle lace (the turn of
// moves/parterre/AnkleLace.mjs, a little slower): cinch, hips out, shoulder to the mat, across the back with B's ankles
// on the chest (B's back is exposed) and up over the calves again. The whistle goes. A lets go of the ankles, sits back
// and rises to the knees; B uncrosses the legs, rolls to the right hip and sits up, looking back at him (TECH_END_LACE).
import { single, D } from '../../tools/dsl.mjs';
import { LACE_A, LACE_B } from '../parterre/poses.mjs';
import AnkleLace from '../parterre/AnkleLace.mjs';
import { TE_A, TE_B } from './poses.mjs';

// the lace turn of AnkleLace (setup and follow-through), stretched from 41 to 54 frames
const at = { 0: 0, 5: 6, 8: 10, 12: 16, 16: 22, 17: 23, 21: 29, 22: 30, 27: 37, 28: 38, 33: 45, 34: 46, 41: 54 };
const turn = [...AnkleLace.setup, ...AnkleLace.success].map(([f, a, b, o]) => (o ? [at[f], a, b, o] : [at[f], a, b]));

// A opens the arms and sits back off the calves
const a59 = D(LACE_A, { base: [-52, 0], pel: [0, 0, 32], pitch: 62, spine: 18, head: -22, hL: [40, 20, 20], hR: [40, -20, 20], eL: [0, 1, -0.3], eR: [0, -1, -0.3] });
// B's legs come apart and drop, he sags flat for a breath
const b61 = D(LACE_B, { pel: [0, 0, 15], pitch: 87, spine: -8, head: -12, hL: [54, 28, 8], hR: [56, -28, 8], fL: [-68, 12, 12], fR: [-68, -12, 12], fpL: -80, fpR: -80 });
// A comes up to the knees
const a66 = D(TE_A, { base: [-53, 0], pel: [0, 0, 42], pitch: 34, spine: 16, head: -16, hL: [24, 17, 34], hR: [24, -17, 34] });
// B rolls onto the right hip, the left hand posting in front of the chest
const b68 = D(LACE_B, { base: [50, -3], pel: [0, 0, 20], pitch: 84, twist: 72, spine: 0, head: -4, hyaw: 20,
  hL: [50, 24, 10], eL: [-0.4, 0.6, 0.7], hR: [58, -4, 8], eR: [-0.6, -0.6, 0.2], fL: [-58, 2, 22], fR: [-62, 12, 13], fpL: -30, fpR: -30, fyL: 90, fyR: 90, kL: [0.3, 1, 0.3], kR: [0.4, 1, 0] });
const a73 = D(TE_A, { pel: [0, 0, 52], pitch: 4, spine: 6, head: -2, hL: [8, 17, 56], hR: [8, -17, 56] });
// he pushes up off the right hand
const b75 = D(TE_B, { pel: [0, 0, 20], pitch: 22, roll: 22, spine: 30, head: -4, hyaw: 30, hL: [30, 6, 26] });

export default single({
  id: 'TechFallLace', name: 'Tech fall from the leg lace', from: 'LACE', to: 'TECH_END_LACE',
  keys: [
    ...turn,
    [59, a59, null],
    [61, null, b61],
    [66, a66, null],
    [68, null, b68],
    [73, a73, null, { ease: 'out' }],
    [75, null, b75],
    [82, TE_A, TE_B, { ease: 'out' }],
  ],
  marks: [[16, 'Turn', 'event'], [30, 'Exposure', 'event'], [56, 'Whistle', 'event'], [59, 'Break', 'event']],
});
