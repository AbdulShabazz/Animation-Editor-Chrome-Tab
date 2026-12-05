// Pummeling (right): from the collar tie both step in to over-under, chest to chest, and swim for inside position:
// right arms under, then left arms under, heads side by side. Follow-through: A swims the right arm back inside, clamps
// B's right elbow so B's swim is blocked, and comes up with the underhook and inside control.
// Defense: B wins the same exchange: B's right arm goes under, A's swim is blocked, and A is the one lifted and turned.
import { move, D, O, rot180 } from '../../tools/dsl.mjs';
import { TA, TB } from '../../tools/poses_base.mjs';
import { X, DX, UH_A, UH_B, OU_A, OU2_A } from './poses.mjs';
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

const FEET = { fL: [-29, 12], fR: [-50, -28] };
const LET_GO = { ...TA.hL, blendOut: 1, extend: false }, LET_GO_B = { ...TB.hL, blendOut: 1 };   // TIE's own grips (2026-12-01: per-sex offset and elbow, see TA)
// stepping in from the tie: the right hand leaves the collar and dives under the arm while the right foot closes the distance
const IN_A = X({ base: [-40, -8], pel: [0, 0, 75], pitch: 32, spine: 22, stw: 6, head: -26, hyaw: 4, eR: [0.2, -0.6, -0.8], eL: [0, 0.9, 0.2] },
  { fL: [-29, 12], fR: [-61, -27, 21], hR: [2, -12, 98], hL: [-12, 28, 106] });
// middle of a swim (right arm under -> left arm under): the left hand knifes down between the chests, the right elbow
// lifts over the top; the posture bobs up as the shoulders turn
const SWIM_A = X({ base: [-32, -8], pel: [0, 0, 77], pitch: 19, spine: 16, stw: 0, head: -14, hyaw: 8, eL: [0.1, 0.5, -0.9], eR: [0, -0.9, 0.4], shR: 14 },
  { ...FEET, hL: [-4, 6, 92], hR: [8, -30, 114] });
// the winning swim (left arm under -> right arm under) with the free hand already clamping the elbow
const WIN19 = X({ base: [-32, -9], pel: [0, 0, 76], pitch: 20, spine: 16, stw: 2, head: -14, hyaw: 4, hL: UH_A.hL, eR: [0.1, -0.5, -0.9] },
  { ...FEET, hR: [-2, -14, 92] });
const WIN24 = X({ base: [-30, -11], yaw: 6, pel: [0, 0, 75], pitch: 23, spine: 16, stw: 10, head: -20, hyaw: -12, shR: 14, hR: UH_A.hR, hL: UH_A.hL,
  eR: [0.2, -0.6, -0.8] }, { fL: [-21, 10, 21], fR: [-50, -28] });
// the losing side of the same exchange: the right hand is stuck low, the left arm is forced over the top
const LOSE20 = X({ base: [32, 8], yaw: 180, pel: [0, 0, 76], pitch: 20, spine: 16, stw: 4, head: -14, hyaw: 8, hL: UH_B.hL, eL: [0, 0.8, 0.5], eR: [0.1, -0.4, -0.9] },
  { fL: [29, -12], fR: [50, 28], hR: [8, 24, 90] });
const LOSE25 = DX(UH_B, { base: [36, 4], yaw: 177, pel: [0, 0, 79], pitch: 18, roll: 4, spine: 14, head: -16, shL: 14 }, { fL: [29, -12], fR: [50, 28] });

const win = [
  [19, WIN19, null, { ease: 'out' }],
  [20, null, LOSE20],
  [24, WIN24, null],
  [25, null, LOSE25],
  // hips in and up: the loser is jacked up on the underhook side and hops the back foot to stay standing
  [30, DX(UH_A, { pel: [0, 0, 78], pitch: 20, shR: 26 }, { fL: [-14, 8], fR: [-50, -28] }), null],
  [32, null, DX(UH_B, { base: [41, 5], pel: [0, 0, 85], pitch: 8, roll: 13, spine: 8, head: -8, shL: 30 }, { fL: [29, -12], fR: [56, 26, 21] })],
  [35, DX(UH_A, { pel: [0, 0, 77], pitch: 22 }, { fL: [-14, 8], fR: [-47, -31, 19] }), null],
  [40, UH_A, UH_B, { ease: 'out' }],
];
// the same exchange with the roles exchanged
const exchanged = keys => keys.map(([f, a, b, o = {}]) => [f, b ? rot180(b) : null, a ? rot180(a) : null,
  { ...(o.ease ? { ease: o.ease } : {}), ...(o.easeA ? { easeB: o.easeA } : {}), ...(o.easeB ? { easeA: o.easeB } : {}) }]);

export default move({
  id: 'Pummeling', name: 'Pummeling', side: 'R', from: 'TIE', to: 'UNDERHOOK', failTo: 'UNDERHOOKED', actor: 'A',
  setup: tieStart([
    [0, D(TA, { hL: LET_GO }), D(TB, { hL: LET_GO_B })],     // TA / TB; the hands on the elbows let go at once
    // both let go of the collar and swim the right arm inside while stepping in: over-under, chest to chest
    [4, IN_A, null, { ease: 'in' }],
    [5, null, rot180(IN_A), { ease: 'in' }],
    [8, OU_A, null, { ease: 'out' }],
    [9, null, rot180(OU_A), { ease: 'out' }],
    // first swim: left arms dive inside, right arms come over the top
    [11, SWIM_A, null],
    [12, null, rot180(SWIM_A)],
    [15, OU2_A, rot180(OU2_A)],
  ]),
  success: win,
  defense: exchanged(win),
  marks: { setup: [[8, 'Over-under'], [11, 'Swim']], success: [[19, 'Swim, elbow clamped'], [30, 'Underhook']], defense: [[19, 'B swims, elbow clamped'], [30, 'B underhook']] },
});
