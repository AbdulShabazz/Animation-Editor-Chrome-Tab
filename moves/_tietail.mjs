// The settle of the clips that end on TIE (2026-12-04). Not a spec (the export skips files that start with "_").
//
// Why: TIE's left hand of A holds B's right elbow (TA in tools/poses_base.mjs). tools/dsl.mjs places A's hands before B's
// arms are known (B's elbow comes from a pass in which B's own hand is not yet on A's neck), so the keyed target it writes
// for that grip lies about 46 cm from the elbow the editor solves. While the grip holds (weight 1) that keyed target does not
// matter; while the grip blends in, the hand is pulled toward it. A clip whose last key closed that grip therefore threw A's
// left hand 9 to 13 cm, and the elbow, which sits near the shoulder there, 30 to 44 cm, in the last 3 frames at 60 fps.
// B's grips are placed after A's joints are known and are right.
//
// The settle: A is in TIE three spec frames (0.1 s) or more before the end, with the collar grip closed and the left hand
// free on the place of the elbow grip (TA_TIED); the last key closes the elbow grip with A's timing 'hold' (the keyed values
// stay where they are until the last frame, so the grip blends in on a hand that already rests where it closes) and seats
// the other grips afresh: `[n, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }]`. A holds still over those frames;
// B settles on (or, where his arm still travels at the end, is in TIE on the same key as A). On the female rig the elbow
// lies 3 cm (in the scaled units) from the male place; the grip seats her hand there over its blend of 5 spec frames.
import { D } from '../tools/dsl.mjs';
import { TA } from '../tools/poses_base.mjs';

/** A's left hand on B's right elbow in TIE, as a free target of A's body frame (fwd, left, up; measured on the male idle). */
export const TIE_HL = [44.4, 15.2, 112.8];
/** The elbow of that hand as TA has it, here without the grip it is tied to. */
export const TIE_EL = { swivel: -57.3, bySex: { Female: -94 } };
/** A in TIE with the left hand free on the place of the elbow grip. */
export const TA_FREE = D(TA, { hL: TIE_HL, eL: TIE_EL });
/** The same with the collar grip closed: A's pose three or more spec frames before the end of a clip that ends on TIE. */
export const TA_TIED = D(TA_FREE, { hR: TA.hR });
/** TA for the last key: the elbow grip blends in over 5 spec frames (it seats the female hand without a jerk; over 6 or
 * more it acts while B's elbow still passes close to A's shoulder, and the 60 fps check finds it cannot be held). */
export const TA_SEAT = D(TA, { hL: { ...TA.hL, blendIn: 5 } });
