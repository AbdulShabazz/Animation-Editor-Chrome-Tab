// Standing Peterson (right), a counter from rear standing by the wrestler who is held: A traps B's right wrist at the waist
// with the right hand, drops the level and reaches the left arm back inside B's left thigh. Follow-through: A drops to the
// right knee and hip and rolls through under B, lifting the thigh; B is taken over onto the back and A turns in on top
// and settles chest to chest (NEARFALL).
// Defense: B strips the wrist free, sprawls the hips back out of reach and stays behind with the lock (rear standing).
// Calmed 2026-12-03 (no bridge and kick after B lands, A no longer rises above the near-fall height to come back down:
// B lands and stays down, one settle key into the near fall, then a hold).
import { move, D, O } from '../../tools/dsl.mjs';
import { state, PA, PB } from '../../tools/poses_base.mjs';
import { PW, DW, onAt, jointOf, plus } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [A0, B0] = state('REAR', true);
// REAR with the roles exchanged, exactly as the game's REAR idle (2026-12-01): A0's hands hold B's forearms, whose place the
// two-pass estimate of dsl.mjs does not know yet, so the elbows of the first and last key are given (RB's own swivels, 30
// degrees). On the keys before the last, the grips are a hair off REAR's own, so that the last key seats them afresh.
const A0x = D(A0, { eL: 30.2, eR: 29.9 });
// B's right hand lets go of the lock quickly when the setup ends (blendOut 1): in the Fail B steps away at once, and the
// slower release left one frame at 60 fps that could not be held (2026-12-01)
const B0r = D(B0, { hR: { ...B0.hR, blendOut: 1 } });
// blendOut 60 (2026-12-04): A's grips on B's forearms fade out slowly after the key before the last, so that REAR's own
// grips of the last key take over while they still hold (dsl.mjs keys these grips 9 to 18 cm off; while neither held
// fully the hands went there: 2.6 cm per frame in the last frames)
const A_GRIP = { hL: O('lowerarm_l', [-2, -4, 2.5], { blendOut: 60 }), hR: O('lowerarm_r', [-2, 4, 2.5], { blendOut: 60 }) }, B_LOCK = { hR: O('spine_01', [-16.5, 4, -4]) };
// feet in pair space
const A_L = [-30, -20, 14], A_R = [-4, 20, 14], B_L = [2, -30, 14], B_R = [42, 6, 14];
const P_L = [62, 120, 12], P_R = [10, 120, 12];             // A's feet in the near fall

const WRIST = O('hand_r', [-2, 2, 0], { name: 'Right hand on the wrist' });
// A's left arm hooked inside B's left thigh (B posed as b on that key)
const hook = (b, d = [0, 0, 0]) => { const h = jointOf(b, 'thigh_l'), k = jointOf(b, 'calf_l');
  return onAt(b, 'thigh_l', plus([h[0] + (k[0] - h[0]) * 0.55, h[1] + (k[1] - h[1]) * 0.55 + 7, h[2] + (k[2] - h[2]) * 0.55 - 2], d), { name: 'Left arm inside the left thigh' }); };

// ---- B
const B12 = PW({ base: [20, -8], yaw: 174, pel: [0, 0, 58], pitch: 54, roll: 6, spine: 20, head: -24, hL: B0.hL, hR: B0.hR }, { fL: B_L, fR: B_R });
const B16 = PW({ base: [18, -4], yaw: 176, pel: [0, 0, 66], pitch: 40, roll: 18, spine: 22, sbend: 8, head: -20, kL: [1, 0.2, 0.4], fpL: -30 }, { hL: [-18, -22, 78], hR: [-16, 24, 50], fL: [0, -24, 34], fR: [50, 8, 14] });
const B20 = PW({ base: [10, -2], yaw: 178, pel: [0, 0, 38], pitch: -48, roll: 16, spine: 32, head: 10, kL: [1, 0.2, 0.6], kR: [1, -0.2, 0.8], fpL: -30, fpR: -20 }, { hL: [30, -28, 44], hR: [26, 30, 44], fL: [-18, -22, 70], fR: [30, 14, 24] });
const B25 = D(PB, { base: [3, -3], pel: [0, 0, 18], pitch: 82, spine: 8, head: 16, hL: [44, -44, 12], hR: [44, 40, 12], fL: [-30, -20, 60], kL: [-0.4, -0.2, 1], fR: [-40, 22, 14] });

export default liftToes(move({
  id: 'StandingPeterson', name: 'Standing Peterson', side: 'R', from: 'REAR (A held)', to: 'NEARFALL', failTo: 'REAR (A held)', actor: 'A',
  share: { frame: 13, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, A0x, B0r],
    // the right hand finds the wrist at the waist, the level starts down
    [4, DW(A0, { pel: [2, 0, 72], pitch: 34, spine: 22, head: -16, hR: WRIST }, { fL: A_L, fR: A_R }), null, { ease: 'out' }],
    // B squeezes the lock and settles the hips in behind
    [6, null, DW(B0, { base: [19, -8], pel: [0, 0, 66], pitch: 40, spine: 20, head: -26 }, { fL: B_L, fR: B_R })],
    // squat and turn: the left arm reaches back between the legs
    [8, PW({ base: [-12, 3], yaw: 186, pel: [0, 0, 58], pitch: 52, spine: 26, stw: 20, head: -6, hR: WRIST }, { hL: [-8, -24, 54], fL: A_L, fR: A_R }), null],
    // boundary: wrist trapped, left arm hooked inside the thigh, the right knee is going down; B is pulled down onto the back and sags
    [12, PW({ base: [-8, 8], yaw: 196, pel: [0, 0, 46], pitch: 66, spine: 30, stw: 30, head: 4, hR: WRIST, hL: hook(B12), fpR: -50, kR: [1, -0.3, -0.7], kL: [1, 0.3, 0] }, { fL: A_L, fR: [10, 32, 13] }), B12, { easeA: 'in' }],
  ],
  success: [
    // right knee and hip on the mat; the thigh is lifted and B is tipped onto one foot
    [16, PW({ base: [-2, 26], yaw: 225, pel: [0, 0, 24], pitch: 68, twist: 40, spine: 30, head: 0, hR: WRIST, hL: hook(B16), fpR: -70, kR: [1, -0.2, 0], kL: [0.6, 0.6, 0.6] }, { fL: [-30, -8, 14], fR: [-4, 0, 10] }), B16, { ease: 'out' }],
    // A rolls through on the back in front of him, driving the thigh up; B goes over backward off his foot
    [20, PW({ base: [2, 34], yaw: 205, pel: [0, 0, 20], pitch: 84, twist: 150, spine: 24, head: 10, hL: hook(B20, [0, 0, -4]), fyL: 180, fyR: 180, kL: [-0.3, -0.3, 1], kR: [-0.3, 0.3, 1] }, { hR: [-14, 40, 30], fL: [34, 42, 14], fR: [26, 64, 14] }), B20],
    // A comes off the back onto the right side and pulls out to B's right as he drops
    [23, PW({ base: [12, 48], yaw: 195, pel: [0, 0, 24], pitch: 70, twist: 80, spine: 20, head: -10, fpL: -40, fpR: -40, kL: [0.5, 0.8, 0], kR: [0.8, 0.5, 0] }, { hL: [-20, 10, 44], hR: [-22, 44, 12], fL: [44, 76, 14], fR: [36, 50, 12] }), null],
    // B lands on the back
    [25, null, B25, { easeB: 'in' }],
    // A turns in belly down across the chest
    [27, DW(PA, { base: [30, 60], yaw: -98, pel: [0, 0, 32], pitch: 68, twist: 40, head: -30, kR: [0.3, -0.6, -0.3] }, { hL: [56, -2, 42], fL: [54, 112, 12], fR: [8, 106, 12] }), null],
    // (A's grips a hair off the hold's own offsets, so the last key starts the hold's grips afresh and the clip ends exactly
    // on NEARFALL: a grip keeps the offset of the first key of its run; 2026-12-01)
    [38, D(PA, { pel: [-2, 0, 31], pitch: 79, head: -27, hL: O('neck_01', [6, -8, -1]), hR: O('thigh_r', [-12, -10, 7]) }), D(PB, { pel: [0, 0, 15], spine: -2, hL: [52, -56, 14], hR: [50, 50, 16] }), { ease: 'inout' }],
    [44, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B strips the wrist out and throws the hips back; the hook slides off the thigh
    [15, PW({ base: [-10, 6], yaw: 192, pel: [0, 0, 48], pitch: 62, spine: 28, stw: 24, head: 0, fpR: -40, kR: [1, -0.3, -0.5], kL: [1, 0.3, 0] }, { hL: [-2, -20, 44], hR: [-30, 16, 44], fL: A_L, fR: [8, 30, 13] }),
         PW({ base: [32, -8], yaw: 174, pel: [0, 0, 60], pitch: 60, spine: 16, head: -28, hL: B0.hL }, { hR: [-8, 14, 74], fL: [22, -32, 14], fR: [64, 8, 14] }), { easeB: 'out' }],
    // he keeps the lock from behind and rides the hips; A has to stand back up into it
    [21, DW(A0, { base: [-12, 2], pel: [0, 0, 66], pitch: 42, spine: 22, head: -14, ...A_GRIP }, { fL: A_L, fR: [-2, 24, 20] }),
         DW(B0, { base: [26, -8], pel: [0, 0, 66], pitch: 46, spine: 18, head: -26, ...B_LOCK }, { fL: [12, -30, 20], fR: [56, 8, 14] })],
    [28, DW(A0, { pel: [0, 0, 78], pitch: 28, ...A_GRIP }, { fL: A_L, fR: A_R }), DW(B0, { base: [19, -8], pel: [0, 0, 69], pitch: 36, ...B_LOCK }, { fL: B_L, fR: [46, 6, 20] })],
    [34, A0x, B0, { ease: 'out' }],
  ],
  marks: { success: [[16, 'Hip down'], [25, 'Back']], defense: [[15, 'Wrist free, hips back']] },
}));
