// Tilt Near Fall 2 Points (right): the first rung of the tilt ladder, 2.5 s from the end of Tilt Success (TILT_HOLD, with
// A's hands where the turn left them) to the tilt pin (TILT_PIN). B fights inside the near-fall criteria: he drives A's face
// away with the free hand, kicks the hooked leg and bucks the hips, posts the free hand above his head and curls up to turn
// back, then bridges on the head; A leans back and pulls the wrist across, lifts the thigh, comes over him with the chest,
// posts the left foot out toward B's head and rides every effort down. The last 0.5 s ('Settle') B lies with both
// shoulders on the mat across A's thighs and the pair arrives on the pin. The left tilt is the mirror image.
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md).
// Calmed 2026-12-03 (the weak push at the face after the bridge and A's head turn from it, B's left foot shuffling under
// the buck, B's breathing key and A's extra settle key are taken out; B stays turned on the near shoulder until he settles).
import { single } from '../../tools/dsl.mjs';
import { TE_A, TE_AX, TE_B, TP_A, TP_B, bT, aT, step, TA_FL, TA_FL_POST, FACE, WRIST_SET, THIGH_SET } from './_tilt.mjs';

const POST = { fL: TA_FL_POST };
const REST = [0.42, 0, 0.75, 0.75];                                            // from rest, arriving at speed: the motion runs on through the key
const FACE_IN = { ...FACE, blendIn: 1 };                                             // closes late: the hand travels on its keys (2026-12-04)
// B down from the bridge, still turned on the near shoulder, until the arch gives out on 'Settle'
const DOWN = bT(TE_B, { pel: [0, 0, 33], pitch: 106, twist: -163, spine: 6, head: 8, hR: [50, 30, 14], eR: [0, 1, 0.2] });

export default single({
  id: 'TiltNearFall2', name: 'Tilt Near Fall 2 Points', side: 'R', from: 'TILT_HOLD', to: 'TILT_PIN',
  window: { A: [0, 60], B: [0, 60] },
  count: { criteria: [[0, 75]], down: 'auto' },
  calm: { keep: [45] },   // the arch ('Bridge'): the thinning dropped it on the male rig only, so the male clip had no bridge (2026-12-05)
  keys: [
    [0, TE_A, TE_B],
    // the free hand drives A's face away, the back arches against the lap; A turns the head from it and squeezes
    [3, aT(TE_AX, { head: -8, hyaw: 36 }, { fL: TA_FL }), null, { ease: 'out' }],
    [4, null, bT(TE_B, { pel: [0, 0, 36], pitch: 80, twist: -146, spine: 8, head: 4, hyaw: 10, hR: FACE_IN, eR: null }), { ease: REST }],
    // A leans back and pulls the wrist across: B is tilted onto the back
    [8, aT(TE_AX, { pel: [0, 0, 18], pitch: 4, spine: 24, head: -12, hyaw: 30 }, { fL: TA_FL }), null],
    [9, null, bT(TE_B, { pel: [0, 0, 34], pitch: 90, twist: -156, spine: 8, head: 6, hR: FACE, eR: null })],
    // the hips: B kicks the hooked leg and drives the free foot, bucking off the lap; A lifts the thigh
    [14, aT(TE_AX, { pel: [0, 0, 18], pitch: 10, spine: 28, head: -14, hyaw: 26 }, { fL: TA_FL }), null],
    [15, null, bT(TE_B, { pel: [0, 0, 38], pitch: 92, twist: -150, spine: 10, head: 10, hR: FACE, eR: null, fR: [-62, -20, 48], kR: [-0.3, -0.8, 0.6] }), { ease: 'out' }],
    // A comes over him with the chest
    [20, aT(TE_AX, { yaw: -70, pel: [0, 0, 19], pitch: 22, spine: 26, head: -18, hyaw: 22 }, { fL: TA_FL }), null],
    [21, null, bT(TE_B, { pel: [0, 0, 34], pitch: 100, twist: -164, spine: 6, head: 8, hR: [40, 30, 30], eR: [0, 1, 0.3], fR: [-52, -14, 50] })],
    // B posts the free hand above his head and curls up to turn back; A posts the left foot out toward the head
    [26, aT(TE_AX, { yaw: -66, pel: [0, 0, 19], pitch: 24, spine: 26, head: -18 }, { fL: step(TA_FL, TA_FL_POST, 9) }), null],
    [27, null, bT(TE_B, { pel: [0, 0, 33], pitch: 94, twist: -160, spine: 18, head: 20, hR: [58, 34, 10], eR: [0.2, 1, 0.3] }), { ease: 'out' }],
    [31, aT(TE_AX, { yaw: -64, pel: [0, 0, 20], pitch: 26, spine: 26, head: -20, kL: [0.4, 0.6, 0.6] }, POST), null],
    [33, null, bT(TE_B, { pel: [0, 0, 34], pitch: 92, twist: -150, spine: 16, head: 16, hR: [56, 32, 10], eR: [0.2, 1, 0.3] })],
    // A drives the chest across, the post gives
    [38, aT(TE_AX, { yaw: -62, pel: [0, 0, 20], pitch: 30, spine: 24, head: -22, kL: [0.4, 0.6, 0.6] }, POST), null, { ease: 'in' }],
    [39, null, bT(TE_B, { pel: [0, 0, 33], pitch: 104, twist: -166, spine: 6, head: 8, hR: [62, 38, 12], eR: [0, 1, 0.2] })],
    // the bridge on the head; A rides it
    [44, aT(TE_AX, { yaw: -62, pel: [0, 0, 21], pitch: 22, spine: 24, head: -18, kL: [0.4, 0.6, 0.6] }, POST), null],
    [45, null, bT(TE_B, { pel: [0, 0, 38], pitch: 100, twist: -170, spine: -12, head: -16, hR: [60, 30, 10], eR: [0, 1, 0.2] }), { ease: 'out' }],
    [50, aT(TE_AX, { yaw: -61, pel: [0, 0, 20], pitch: 32, spine: 24, head: -22, kL: [0.4, 0.6, 0.6] }, POST), null],
    [51, null, DOWN, { ease: 'in' }],
    [59, null, DOWN],
    // the settle: both shoulders on the mat; A settles the wrist and the thigh, then both hold
    [60, null, bT(TP_B, { twist: -175, spine: 3, head: 5 })],
    [69, aT(TP_A, { pitch: 30.5, hL: WRIST_SET, hR: THIGH_SET }, POST), null],
    [75, TP_A, TP_B, { ease: 'out' }],
  ],
  // 'Bridge' (2026-12-05: the mark is on the first 60 fps frame on which the hips are within 1 cm of the top of the arch; it was on the arch key, frame 45)
  marks: [[4, 'Face', 'event'], [15, 'Kick', 'event'], [27, 'Post', 'event'], [43, 'Bridge', 'event'], [60, 'Settle', 'event']],
});
