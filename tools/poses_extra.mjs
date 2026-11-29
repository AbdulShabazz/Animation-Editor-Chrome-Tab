// Shared positions that are not part of the game's original eight. Same conventions as poses_base.mjs.
// Right-handed: the left-hand versions come from mirroring the finished clip.
import { P, D, O } from './dsl.mjs';

// Two-on-one (Russian tie) on B's left arm: A's right hand holds the wrist, A's left arm is wrapped over the
// upper arm with the shoulder driven into B's shoulder; A stands at B's side, B is bent and turned.
export const T2A = P({ base: [-26, -32], yaw: 34, pel: [0, 0, 73], pitch: 34, spine: 24, stw: 8, head: -26, hyaw: -10,
  hR: O('hand_l', [-2, 0, 2], { name: 'Right hand on the wrist' }), hL: O('upperarm_l', [-6, -6, -8], { name: 'Left arm over the upper arm' }),
  fL: [20, 18, 14], fR: [-20, -18, 14], eL: [0.3, 0.6, -0.7] });
export const T2B = P({ base: [34, 2], yaw: 168, pel: [0, 0, 70], pitch: 44, roll: -8, spine: 26, stw: -12, head: -22, hyaw: 14,
  hL: [46, 24, 62], hR: O('upperarm_r', [-4, -4, 6], { name: 'Free hand posted on the shoulder' }), fL: [18, 20, 14], fR: [-22, -16, 14] });

export const EXTRA = { TWO_ON_ONE: [T2A, T2B] };
