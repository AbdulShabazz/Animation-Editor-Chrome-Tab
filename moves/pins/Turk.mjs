// Turk (right): A steps the right leg over B's near leg, laces the shin under the far thigh and lifts it; B posts the
// far hand and presses the hips flat. A drives the chest across the back, pulls the far shoulder
// over and walks the left foot round: B is turned toward the lifted leg onto the back; A kicks the leg out into the hold.
// Defense: B locks the hooked leg straight, kicks it free and lies flat on the stomach; A pulls the leg back out.
// Calmed 2026-12-03: no bridge on the back and no second settle key of B in the Success, no head bob and no squeeze of
// the legs of B in the setup, B's bottom foot turns under him in one step, A's left foot walks round in two steps
// instead of three; one settle key of B into the ride and no spreading of the legs in the Fail (see CALM of
// tools/dsl.mjs; at most three steps per wrestler and clip).
import { move, D, O } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { KA, KB, PA, PB, BRIDGE_A } from '../../tools/poses_base.mjs';
import { M, mix, step, dir, KA_FL, KA_FR, PA_FL, PA_FR, LEGS } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const SHOULDER = off => O('upperarm_r', off, { name: 'Right hand hooking the far shoulder' });
const NEAR_SH = O('upperarm_l', [-2, 2, 8], { name: 'Left hand pinning the near shoulder' });
const BACK = O('spine_03', [0, 12, 4], { name: 'Left hand driving the back' });
// A's laced right leg: knee driven forward between B's legs, instep under the far thigh
const LACE = { fpR: -30, fyR: -60 };
const knee = (yaw, w) => ({ kR: dir(yaw, w) });      // knee pole of the laced leg, given in pair space
// plants of A's left foot on the way round
const T1_FL = [-3, 97, 12], T2_FL = T1_FL;       // one plant on the way round (two steps of the left foot, 2026-12-03)
// mat point of B's foot -> B's body frame (B keeps yaw 0, so it is the point minus the base)
const bf = (base, w) => [w[0] - base[0], w[1] - base[1], w[2]];

// A at the boundary: up on the left toes, right shin laced under the far thigh
const A0 = M(KA, { base: [6, 20], yaw: -14, pel: [0, 0, 44], pitch: 68, spine: 12, head: -34, hL: NEAR_SH, hR: SHOULDER([-2, -8, 6]), ...LACE, ...knee(-14, [0.55, 0.27, -0.79]) }, { fL: KA_FL, fR: [-24, -24, 16] });
const A1 = D(A0, { base: [20, 40], yaw: -45, pel: [0, 0, 46], pitch: 68, spine: 12, head: -30, hL: BACK, ...knee(-45, [0, 0, -1]) });
const A2 = D(BRIDGE_A, { hL: PA.hL, hR: PA.hR });
// B at the boundary: far knee just off the mat, far hand posted, head up, near leg pinned under A
const B0 = D(KB, { twist: -4, head: -26, hyaw: -12, hL: [56, 28, 9], hR: [60, -36, 9], eR: [-0.3, -1, 0.2],
  fL: [-74, 20, 12], fR: bf([22, 0], [-50, -26, 17]), kR: [0, -0.4, 1], fpR: -70 });
// B turned toward the lifted leg (twist negative): body of the stage, the legs are given per key
const turn = (base, h, pitch, twist, o) => D(KB, { base, pel: [0, 0, h], pitch, twist, ...o });

export default liftToes(move({
  id: 'Turk', name: 'Turk', side: 'R', from: 'BROKEN', to: 'NEARFALL', failTo: 'BROKEN', actor: 'A',
  share: { frame: 15, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, KA, KB],
    // A's weight goes to the left knee and the right foot lifts over B's near leg
    // (start, 2026-12-04: A starts slower from rest and makes it up by this key; written 'out', the lifting knee left
    // frame 0 at up to 11 cm a frame)
    [4, M(KA, { base: [0, 20], pel: [0, 0, 40], pitch: 72, kR: [0, 1, 0.4] }, { fL: KA_FL, fR: [-44, 8, 26] }), null, { ease: [0.5, 0, 0.65, 1] }],
    // B feels the step and widens the hands
    [6, null, D(KB, { head: -24, hL: [58, 30, 9], hR: [60, -34, 9] })],
    // the foot lands between B's legs with the knee on the mat
    [9, M(KA, { base: [3, 20], yaw: -13, pel: [0, 0, 42], pitch: 70, ...LACE, fyR: -20, ...knee(-13, [0.62, -0.3, -0.7]) }, { fL: KA_FL, fR: [-32, -8, 12] }), null],
    [11, null, D(KB, { head: -25, hyaw: -8, hL: [57, 29, 9], hR: [60, -35, 9] })],
    // boundary: the shin is under the far thigh, the knee is just off the mat
    [14, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the turk lifts the far leg and the far hip leaves the mat; A's chest goes across the back
    [18, M(A0, { base: [9, 17], pel: [0, 0, 46], pitch: 68, hR: SHOULDER([2, -8, 0]), ...knee(-14, [0.6, 0.17, -0.78]) }, { fL: KA_FL, fR: [-22, -26, 30] }),
         turn([21, 0], 16, 88, -22, { head: -24, hyaw: -20, hL: [62, 26, 9], hR: [58, -30, 10], eR: [-0.3, -1, 0.3],
              fL: bf([21, 0], [-52, 20, 12]), fR: bf([21, 0], [-44, -30, 34]), kR: [-0.2, -0.4, 1], fpR: -50 }), { ease: 'out' }],
    [20, M(mix(A0, A1, 0.25), { hR: SHOULDER([2, -8, 0]), ...knee(-22, [0.6, 0.15, -0.8]) }, { fL: step(KA_FL, T1_FL), fR: [-20, -26, 36] }), null],
    // B is tipped onto the near hip, the lifted leg split high; the far hand loses the mat
    [22, M(mix(A0, A1, 0.4), { hR: SHOULDER([2, -8, 0]), ...knee(-26, [0.58, 0.09, -0.81]) }, { fL: T1_FL, fR: [-18, -24, 42] }),
         turn([20, 0], 17, 86, -50, { spine: 0, head: -18, hyaw: -24, hL: [62, 22, 9], eL: [-0.6, 1, 0.2], hR: [50, -30, 22], eR: [-0.4, -1, 0.4],
              ...LEGS.tilt, fL: bf([20, 0], [-52, 14, 15]), fyL: -30, kL: [0.3, -1, -0.2], fR: bf([20, 0], [-40, -26, 48]), kR: [-0.2, -0.5, 1], fpR: -40, fyR: -40 })],
    [25, M(mix(A0, A1, 0.7), { hL: BACK, hR: SHOULDER([2, -8, 2]), ...knee(-36, [0, 0, -1]) }, { fL: T1_FL, fR: [-16, -18, 45] }), null],
    // on the near side with the back to A: the top leg is held up by the lace, the far shoulder is pulled over
    [27, M(A1, { hR: SHOULDER([2, -6, 4]) }, { fL: T2_FL, fR: [-14, -10, 46] }),
         turn([14, 0], 20, 82, -90, { spine: 4, head: -6, hyaw: -10, hL: [70, -6, 8], eL: [-0.6, -1, 0.3], hR: [40, -30, 40], eR: [-0.6, -0.6, 0.6],
              fL: bf([14, 0], [-49, 2, 15]), fyL: -90, fpL: -40, kL: [0.4, -1, 0], fR: bf([14, 0], [-36, -8, 56]), kR: [0.2, -0.6, 1], fpR: -30, fyR: -90 })],
    [30, M(mix(A1, A2, 0.35), { hL: PA.hL, hR: SHOULDER([2, -2, 8]), ...knee(-61, [0, 0, -1]) }, { fL: step(T2_FL, PA_FL), fR: [-16, 2, 44] }), null],
    // the shoulders come down toward A; he climbs over the top shoulder, left arm around the head
    [32, M(mix(A1, A2, 0.6), { hL: PA.hL, hR: SHOULDER([0, 2, 8]), ...knee(-72, [0.2, -0.3, -0.9]) }, { fL: PA_FL, fR: [-18, 10, 40] }),
         turn([8, 0], 18, 84, -135, { spine: 2, head: 2, hyaw: 10, hL: [50, -30, 10], eL: [-0.6, -1, 0.2], hR: [36, 30, 10], eR: [-0.5, 1, 0.3],
              fL: bf([8, 0], [-44, -20, 14]), fyL: -150, fpL: -20, kL: [0, -0.3, 1], fR: bf([8, 0], [-36, 14, 44]), kR: [0, 0.4, 1], fpR: -20, fyR: -140 })],
    // B comes down on the back; the laced leg still holds the thigh up as A settles over him
    [37, M(D(A2, { pel: [-3, 0, 36], pitch: 73 }), { ...LACE, ...knee(-90, [0.4, -0.31, -0.86]) }, { fL: PA_FL, fR: [-20, 28, 34] }), null],
    // A kicks the leg out into the hold and B is flat; then the hold
    // (2026-12-04: the leg is planted on 43; it landed on the last frame, 4 cm per frame on the frames before)
    [43, ENDRUN(M(D(PA, { pel: [-2, 0, 34], pitch: 76 }), {}, { fL: PA_FL, fR: PA_FR })), null],
    [46, null, PB, { easeB: 'inout' }],
    [50, PA, PB, { ease: 'inout' }],
  ],
  defense: [
    // B locks the knee straight and drives the heel down: the lift only raises the foot
    [18, M(A0, { base: [8, 19], pel: [0, 0, 46], pitch: 68, ...knee(-14, [0.6, 0.2, -0.78]) }, { fL: KA_FL, fR: [-26, -24, 20] }),
         D(B0, { twist: -8, pel: [0, 0, 15], head: -30, hyaw: -4, hR: [60, -38, 9], fR: bf([22, 0], [-52, -22, 13]), kR: [0, -0.3, -1], fpR: -85 }), { easeB: 'out' }],
    // the kick: the leg snaps out wide and back, off the shin
    [22, M(A0, { base: [6, 20], pel: [0, 0, 44], pitch: 70, hL: KA.hL, ...knee(-14, [0.6, -0.3, -0.75]) }, { fL: KA_FL, fR: [-28, -14, 13] }),
         D(B0, { twist: 0, pel: [0, 0, 14], head: -32, hyaw: 0, hR: [60, -36, 9], fR: bf([22, 0], [-46, -40, 18]), kR: [0, -0.6, -0.8], fpR: -70 })],
    // stomach down, legs heavy; A is left kneeling between them with nothing to lift
    [27, M(KA, { base: [3, 20], yaw: -13, pel: [0, 0, 42], pitch: 72, ...LACE, fyR: -20, ...knee(-13, [0.62, -0.3, -0.7]) }, { fL: KA_FL, fR: [-34, -6, 12] }),
         D(KB, { pel: [0, 0, 14], head: -22, hL: [58, 32, 9], hR: [60, -34, 9] })],
    // A pulls the leg back over the near leg and settles into the ride
    [32, M(KA, { base: [0, 19], pel: [0, 0, 40], pitch: 74, kR: [0, 1, 0.4] }, { fL: KA_FL, fR: [-46, 10, 24] }), null],
    [36, M(KA, { pel: [0, 0, 37] }, { fL: KA_FL, fR: KA_FR }), null],
    [41, KA, KB, { ease: 'inout', reseat: true }],
  ],
  marks: { success: [[18, 'Turk lifted'], [37, 'Back']], defense: [[18, 'Leg straight'], [22, 'Kick free']] },
}));
