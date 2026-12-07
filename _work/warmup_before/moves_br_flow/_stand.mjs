// Shared position of the match-flow clips (family br_flow). Files that start with "_" are not specs.
// Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm.
import { stand } from '../starts/poses.mjs';

/** Whistle break: both wrestlers upright and relaxed at the two ends of the starting line, facing each other.
 *  It is frame 0 of StartNeutral ("To_The_Starting_Line"), so a clip that ends here chains into the walk to the line. */
export const STAND_OUT_A = stand({ at: [-128, 0], yaw: 0, L: [-128, 11, 14, 8], R: [-128, -11, 14, -8] });
export const STAND_OUT_B = stand({ at: [128, 0], yaw: 180, L: [128, -11, 14, 188], R: [128, 11, 14, 172] });
export const STAND_OUT = [STAND_OUT_A, STAND_OUT_B];
