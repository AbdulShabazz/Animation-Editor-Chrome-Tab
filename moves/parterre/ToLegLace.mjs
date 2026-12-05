// From standing takedown criteria to the leg lace hold in the par terre top position, one second. A, on the feet
// behind B's hips, drops to the knees and slides the arms down B's thighs and calves to the ankles; B drives forward
// to get away and is stretched out flat. A wraps both ankles, crosses them and sinks the chest over the calves while B
// pushes up on the hands and tries to pull the knees in.
import { single, D, O } from '../../tools/dsl.mjs';
import { TD_A, TD_B, LACE_A, LACE_B, LACE_L, LACE_R, place } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

// B drives forward off the knees
const B_CRAWL = D(TD_B, { base: [31, 0], pel: [0, 0, 41], pitch: 82, spine: 0, head: -24, hL: [64, 24, 8], hR: [62, -24, 8], fL: [-45, 16, 11], fR: [-45, -16, 11], kL: [1, 0.3, -0.8], kR: [1, -0.3, -0.8] });
// the legs are held back and he lands on the belly, hands still under him
const B_DOWN = D(LACE_B, { base: [45, 0], pel: [0, 0, 22], pitch: 84, spine: -14, head: -26, hL: [54, 26, 8], hR: [56, -26, 8], fL: [-61, 12, 12], fR: [-61, -12, 12], fpL: -75, fpR: -75, kL: [0, 1, -0.5], kR: [0, -1, -0.5] });
// ankles being drawn together and crossed
const B_CROSS = D(LACE_B, { base: [49, 0], pel: [0, 0, 17], spine: -16, head: -24, hL: [52, 24, 8], hR: [52, -26, 8], fL: [-65, 2, 16], fR: [-67, -1, 13] });
const B_PUSH = D(LACE_B, { pel: [0, 0, 18], spine: -28, head: -24, hL: [46, 26, 8], hR: [46, -26, 8], kL: [0.3, 1, -0.3], kR: [0.3, -1, -0.3] });
// A drops to the knees, hands sliding from the waist to the back of the thighs
const A_KNEES = place({ yaw: 0, pitch: 62, spine: 20, head: -30, hL: O('thigh_l', [-8, 8, -10], { name: 'Left hand on the thigh' }), hR: O('thigh_r', [-8, -8, -10], { name: 'Right hand on the thigh' }),
  eL: [0, 0.8, -0.6], eR: [0, -0.8, -0.6], fLW: [-64, 30, 12], kLW: [1, 0.3, -0.9], fRW: [-66, -28, 12], kRW: [1, -0.3, -0.9], fpL: -70, fpR: -70 }, [8, 2, 60]);
// down the calves, pulling the legs back as B goes forward
const A_CALVES = place({ yaw: 0, pitch: 68, spine: 20, head: -32, hL: O('calf_l', [-10, 6, 4], { name: 'Left hand on the calf' }), hR: O('calf_r', [-10, -6, 4], { name: 'Right hand on the calf' }),
  eL: [0, 0.8, -0.6], eR: [0, -0.8, -0.6], fLW: [-70, 32, 12], kLW: [1, 0.8, -0.9], fRW: [-72, -32, 12], kRW: [1, -0.8, -0.9], fpL: -70, fpR: -70 }, [2, 0, 46]);
// both ankles wrapped: lock
const A_WRAP = place({ yaw: 0, pitch: 72, spine: 18, head: -32, hL: LACE_L, hR: LACE_R, eL: [0, 0.6, -1], eR: [0, -0.6, -1],
  fLW: [-72, 34, 12], kLW: [1, 1, -0.8], fRW: [-72, -34, 12], kRW: [1, -1, -0.8], fpL: -70, fpR: -70 }, [5, 0, 39]);
const A_SINK = D(LACE_A, { pel: [0, 0, 29], pitch: 75, head: -32 });

export default liftToes(single({
  id: 'ToLegLace', name: 'Standing takedown criteria to the leg lace hold', from: 'TD_STAND', to: 'LACE',
  keys: [
    [0, TD_A, TD_B],
    [5, A_KNEES, null, { ease: 'in' }],
    [8, null, B_CRAWL],
    [12, A_CALVES, null],
    [14, null, B_DOWN, { ease: 'in' }],
    [19, A_WRAP, null, { ease: 'out' }],
    [21, null, B_CROSS],
    [25, A_SINK, null],
    [26, null, B_PUSH],
    [30, LACE_A, LACE_B, { ease: 'out' }],
  ],
  marks: [[19, 'Lock', 'event']],
}));
