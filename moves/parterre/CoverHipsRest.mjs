// The rest in par terre of freestyle and Greco-Roman (2026-12-06): the pair has come to rest on the referee's position
// (TOP) and, under the UWW rules, rests in par terre instead (Mr Shabazz: "a wrestler who ends on top on the mat rests in
// par terre"). B lowers himself flat on the stomach, the hands sliding forward and the knees back, into the defensive
// posture; A brings the chest onto B's hips, the arms round them, and both knees come round behind B. Nothing else: no
// post, no exchange (CoverHipsParTerre, the technique of the same cover, has B post a foot and A knock it back; as the
// game's rest it showed a 12.9 cm jump of B's foot in one 60-fps frame). 1.2 s, from TOP to PARTERRE, both exactly.
// The game plays it as the tail into the PARTERRE loop when a UWW match comes to rest on TOP (Tools/src_branch.py BrPtRest);
// a flow clip (lib_meta.FLOW_SLOTS), so it is no technique: nobody picks it and the no-repeat rotation never flags it.
// A's keys are those of CoverHipsParTerre (the chest on the hips, behind, settled), spread over the longer clip.
import { single, D } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { PT_A, PT_B, place } from './poses.mjs';
import { liftToes } from '../_toes.mjs';

const HIP_L = PT_A.hL, HIP_R = PT_A.hR;
// B: the hips come down and the knees slide back, the hands slide forward; then flat, the legs stretched back
const B_LOW = D(OB, { pel: [0, 0, 33], pitch: 86, spine: -4, head: -28, hL: [68, 21, 8], hR: [68, -21, 8], eL: [-0.5, 0.8, 0.2], eR: [-0.5, -0.8, 0.2],
  fL: [-50, 20, 11], fR: [-50, -20, 11], kL: [0.6, 0.4, -0.9], kR: [0.6, -0.4, -0.9] });
const B_FLAT = D(PT_B, { pel: [0, 0, 17], spine: -10, head: -26, hL: [74, 19, 8], hR: [74, -19, 8], eL: [-0.3, 0.9, -0.3], eR: [-0.3, -0.9, -0.3],
  fL: [-64, 26, 12], fR: [-64, -26, 12] });
// A: chest down on the hips, arms around them, the right knee starting to come over B's leg
const A_DROP = place({ yaw: -10, pitch: 66, spine: 22, head: -28, hyaw: 20, hL: HIP_L, hR: HIP_R, eL: [0, 1, -0.2], eR: [0, -1, -0.2],
  fLW: [-14, 50, 12], kLW: [1, 0.6, -0.6], fpL: -60, fyLW: 0, fRW: [-48, 20, 16], kRW: [1, -0.2, -0.5], fpR: -60, fyRW: -10 }, [26, 10, 80]);
// behind the hips: the right knee between B's legs, the weight on the lower back
const A_BEHIND = place({ yaw: -6, pitch: 72, spine: 20, head: -26, hyaw: 24, hL: HIP_L, hR: HIP_R, eL: [0, 1, -0.2], eR: [0, -1, -0.2],
  fLW: [-46, 52, 12], kLW: [1, 1, -0.9], fpL: -70, fyLW: 6, fRW: [-58, -4, 14], kRW: [1, -0.3, -0.8], fpR: -70, fyRW: -6 }, [36, 3, 55]);
// the right knee comes up between B's legs, then over B's right calf (the thigh clear of it)
const A_LIFT = place({ yaw: -6, pitch: 72, spine: 20, head: -26, hyaw: 24, hL: HIP_L, hR: HIP_R, eL: [0, 1, -0.2], eR: [0, -1, -0.2],
  fLW: [-48, 52, 12], kLW: [1, 1, -1], fpL: -70, fyLW: 6, fRW: [-60, -6, 34], kRW: [1, -0.3, -0.2], fpR: -55, fyRW: -7 }, [37, 3, 50]);
const A_OVER = place({ yaw: -5, pitch: 72, spine: 20, head: -26, hyaw: 24, hL: HIP_L, hR: HIP_R, eL: [0, 1, -0.2], eR: [0, -1, -0.2],
  fLW: [-50, 51, 12], kLW: [1, 1, -1], fpL: -70, fyLW: 6, fRW: [-62, -24, 34], kRW: [1, -0.5, -0.25], fpR: -55, fyRW: -8 }, [38, 2, 46]);
// knees wide on both sides, the right knee down on B's right side
const A_SETTLE = place({ yaw: -4, pitch: 73, spine: 20, head: -26, hyaw: 24, hL: HIP_L, hR: HIP_R, eL: [0, 1, -0.2], eR: [0, -1, -0.2],
  fLW: [-54, 50, 12], kLW: [1, 1, -1], fpL: -70, fyLW: 6, fRW: [-60, -28, 20], kRW: [1, -0.7, -0.5], fpR: -55, fyRW: -8 }, [40, 2, 41]);

export default liftToes(single({
  id: 'CoverHipsRest', name: 'The rest in par terre: the top wrestler covers the hips', from: 'TOP', to: 'PARTERRE',
  keys: [
    [0, OA, OB],
    [10, null, B_LOW, { easeB: [0.42, 0, 0.75, 1] }],
    [12, A_DROP, null],
    [17, A_BEHIND, null],
    [20, A_LIFT, null],
    [21, null, B_FLAT],
    [24, A_OVER, null],
    [29, A_SETTLE, null],
    [36, PT_A, PT_B, { ease: 'out', reseat: true }],
  ],
  marks: [[12, 'Chest on the hips', 'event'], [21, 'Flat', 'event']],
}));
