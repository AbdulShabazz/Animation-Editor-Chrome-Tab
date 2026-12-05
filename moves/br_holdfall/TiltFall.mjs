// Tilt Fall (right): the fall from the tilt. From the pin B pushes at A's face once more and throws a weak bridge; A drives
// the chest across and the arch collapses: both shoulders are held ('Fall') for the 1 s count, both still ('Whistle', 1 s
// later). A lets go of the wrist and the thigh ('Release'), draws the right leg out from under B's hips and comes up on
// his knees at B's side; B slides off the thighs and lies flat, spent (TILT_FALL_END). The left tilt is the mirror image.
// Calmed 2026-12-03 (B's leg scrapes and A's small shifts during the count and the extra settle keys at the end are
// taken out: the count is held still, both settle with one key into the end and hold).
import { single } from '../../tools/dsl.mjs';
import { TP_A, TP_B, bT, aT, D, W, TA_FR, TA_FL_POST, FACE } from './_tilt.mjs';
import { TILT_FALL_END } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [FE_A, FE_B] = TILT_FALL_END;
const POST = { fL: TA_FL_POST };
const REST = [0.42, 0, 0.75, 0.75];                                            // from rest, arriving at speed: the motion runs on through the key
const FACE_IN = { ...FACE, blendIn: 1 };                                             // closes late: the hand travels on its keys

export default liftToes(single({
  id: 'TiltFall', name: 'Tilt Fall', side: 'R', from: 'TILT_PIN', to: 'TILT_FALL_END',
  count: { criteria: [[0, 80]], down: 'auto' },
  keys: [
    [0, TP_A, TP_B],
    // a last push at the face and a weak bridge. 2026-12-04: the free hand lay 80 cm from A's face and was on it by frame 3,
    // straight through its own shoulder (30 cm a frame at 60 fps, the elbow flipping). Now B turns by frame 4 with the hand
    // lifted in front of the shoulder, and it reaches the face on 8, with the bridge
    [4, aT(TP_A, { pitch: 26, head: -14, hyaw: 34 }, POST), null, { ease: 'out' }],
    [4, null, bT(TP_B, { pel: [0, 0, 33], pitch: 104, twist: -156, spine: 8, head: 8, hyaw: 12, hR: [55, 27, 52], eR: null }), { ease: REST }],
    [8, null, bT(TP_B, { pel: [0, 0, 36], pitch: 102, twist: -164, spine: -6, head: -8, hR: FACE_IN, eR: null })],
    [10, aT(TP_A, { pitch: 31, head: -22 }, POST), null],
    [14, null, bT(TP_B, { pel: [0, 0, 33], pitch: 107, twist: -163, spine: 3, head: 5, hR: [52, 32, 14], eR: [0, 1, 0.2] })],
    // both shoulders flat: the count
    [15, aT(TP_A, { pitch: 34, spine: 25, head: -24 }, POST), bT(TP_B, { twist: -176, spine: 2, head: 5, hR: [58, 34, 10] }), { easeA: 'in' }],
    // the call
    [45, aT(TP_A, { pitch: 34, spine: 25, head: -24 }, POST), bT(TP_B, { twist: -176, spine: 2, head: 5, hR: [58, 34, 10] })],
    // A lets go: the hands come off wrist and thigh, the chest lifts
    [49, aT(TP_A, { pitch: 18, spine: 22, head: -20, hL: [40, 12, 30], hR: [34, -12, 34], eL: null, eR: null }, POST), null, { ease: 'out' }],
    // B rolls off the thighs away from A, the hooked leg dropping; A sits up on his hands and draws the right knee back
    [53, null, D(bT(TP_B, { pel: [0, -14, 22], pitch: 96, twist: -180, spine: 2, head: 6, fL: [-62, -34, 12], fR: [-50, -26, 20], kR: [0, -0.4, 1], hR: [30, 8, 26], eR: [0, 1, 0.4] }), { hL: [20, -2, 24], eL: [0, 1, 0.4] })],
    [57, W(TP_A, { pel: [0, 0, 22], pitch: -4, spine: 18, head: -12, hL: [26, 14, 24], hR: [22, -14, 24], eL: null, eR: null, kR: [0.4, -0.4, 0.8] }, { fL: TA_FL_POST, fR: [-20, 4, 22] }), null],
    [63, null, FE_B],
    // up onto the knees at B's side
    [64, W(FE_A, { pel: [0, 0, 38], pitch: 36, spine: 20, head: -26, hL: [34, 16, 30], hR: [34, -16, 30] }, { fL: [14, 58, 15], fR: [-20, 54, 18] }), null],
    [71, FE_A, null],
    [80, FE_A, FE_B, { ease: 'out' }],
  ],
  marks: [[3, 'Push', 'event'], [8, 'Bridge', 'event'], [15, 'Fall', 'event'], [45, 'Whistle', 'event'], [49, 'Release', 'event']],
}));
