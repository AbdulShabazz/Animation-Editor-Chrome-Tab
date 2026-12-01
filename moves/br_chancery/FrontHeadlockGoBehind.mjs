// Front headlock, go behind (right). Setup: A hangs on the head, B posts and pushes up, A rides the push and snaps the
// head down to the mat; the left hand drops from the shoulder to B's right arm and the left foot steps out.
// Follow-through: A drags the arm across under B's chest; B's right shoulder goes down and he is turned away. A runs
// round the dragged arm on the toes with the chest on B's back (GO_A), covers the hips from behind, steps over the
// near leg to B's left side and wraps the waist while B bases up underneath (TOP).
// Defense: B keeps the elbow in, posts both hands and backs the head out under the arm; A's arm closes on nothing,
// he posts on B's shoulders, B squares up on the knees and both rise and step apart (NEUTRAL).
import { move, O } from '../../tools/dsl.mjs';
import { FA, FB, FB0, NA, NB } from '../../tools/poses_base.mjs';
import { toQ, V, up, FEET, flat, legs, behind } from './poses.mjs';

const fa = toQ(FA), fb = toQ(FB), na = toQ(NA), nb = toQ(NB);
const DRAG = O('upperarm_r', [-2, 8, -3], { name: 'Left hand drags the right arm' });
const L0 = [-98, 26, 13], R0 = [-104, -26, 13], La = [-76, 56, 13], Ra = [-92, 14, 13];
const bh = { ...fb, base: [30, 0], pel: [0, 0, 40], hL: [-28, -24, 8], hR: [-28, 24, 8] };
const POST_L = O('upperarm_r', [0, 2, 6], { name: 'Left hand posts on the shoulder' }), POST_R = O('upperarm_l', [0, -2, 6], { name: 'Right hand posts on the shoulder' });

// boundary: the head is on the mat, A's left hand is on the arm and the left foot is leaving
const A18 = V(fa, -61, 7, -7, 54, 68, { spine: 24, hL: DRAG, fL: up(L0, La) });
const B18 = V(bh, 30, 0, 180, 38, 85, { head: 2, hL: [-36, -26, 8], hR: [-34, 26, 8] });

export default move({
  id: 'FrontHeadlockGoBehind', name: 'Front headlock, go behind', side: 'R', from: 'FRONTHEAD', to: 'TOP', failTo: 'NEUTRAL', actor: 'A',
  setup: [
    [0, FA, FB0],                                        // the game's FRONTHEAD (FB0: B reaching for the knees; 2026-12-01)
    // B lets go of the legs, posts on the mat and pushes the head up; A rides it
    [4, null, V(bh, 31, 0, 180, 42, 78, { head: -14 }), { ease: 'inout' }],        // (from the idle's place: 21 cm forward)
    [5, V(fa, -64, 0, 0, 56, 67, { spine: 24 }), null],
    [8, null, V(bh, 33, 0, 180, 42, 76, { head: -18, hL: [-22, -24, 8], hR: [-22, 24, 8] })],
    [10, V(fa, -65, 0, 0, 61, 61), null],
    // the snap: A throws the hips back and down and hangs on the head; B's hands slide out
    [13, V(fa, -68, 0, 0, 52, 72, { spine: 26 }), null, { ease: 'in' }],
    [14, null, V(bh, 29, 0, 180, 37, 86, { head: 6, hL: [-36, -26, 8], hR: [-36, 26, 8] }), { ease: 'in' }],
    [18, A18, B18],
  ],
  success: [
    // the drag: B's right arm is pulled across under his chest, the shoulder drops and he is turned away
    [22, V(fa, -50, 22, -22, 56, 66, { hL: DRAG, fL: La, fR: up(R0, Ra) }), null, { ease: 'out' }],
    [23, null, flat(30, 0, 188, 37, { roll: 10, head: 6, hyaw: 20, hL: [44, 26, 8], hR: [30, 4, 12], fL: [-56, 15, 11], fR: [-56, -15, 11] })],
    [26, V(fa, -30, 38, -45, 57, 66, { hL: O('spine_03', [4, 8, 10], { name: 'Left hand on the back' }), ...legs(-30, 38, -45, [-44, 22], [-40, -26, 20]) }), null],
    // round the arm with the chest on B's back (GO_A), behind the hips, over the leg and down on the left hip (TOP)
    ...behind(30),
  ],
  defense: [
    // B clamps the elbow, posts both hands under the shoulders and starts to back out
    [21, null, V(bh, 34, 0, 180, 40, 80, { head: -4, hL: [-20, -24, 8], hR: [-18, 20, 8] }), { ease: 'out' }],
    [22, V(fa, -58, 10, -8, 55, 66, { hL: [-22, 34, 34], fL: La }), null],
    // the head comes back and out from under the arm, which closes on nothing; A posts on the shoulders
    [25, null, V(bh, 46, 0, 180, 38, 81, { head: 0, hL: [-8, -24, 8], hR: [-8, 22, 8] })],
    [26, V(fa, -60, 8, -6, 56, 64, { hR: [-14, -12, 36], hL: POST_L, fL: La }), null],
    [29, null, V(bh, 58, 0, 180, 37, 64, { head: -24, hL: [18, -22, 26], hR: [18, 22, 26] })],
    [30, V(fa, -66, 6, -4, 57, 58, { head: -38, hR: POST_R, hL: POST_L, fL: La }), null, { ease: 'out' }],
    // B squares up on the knees, hands inside; A brings the feet under him
    [34, null, V(bh, 62, 0, 180, 44, 32, { head: -30, hL: [28, -17, 72], hR: [28, 17, 70] })],
    [36, V(fa, -72, 4, -3, 62, 46, { head: -36, hR: [-30, -18, 80], hL: [-28, 22, 82], fL: up(La, na.fL, 22), fR: R0 }), null],
    // both come up: B steps the left foot up, A the right foot in; the hands drop off
    [40, null, V(bh, 64, 0, 180, 52, 32, { head: -32, hL: [26, -17, 86], hR: [26, 17, 84], ...FEET, fpR: -60, kR: [1, -0.2, -0.6], fL: up(fb.fL, nb.fL, 22) })],
    [42, V(na, -73, 2, 0, 67, 38, { hL: [-32, 18, 86], hR: [-36, -16, 82], fpR: -30, fR: up(R0, na.fR, 22) }), null],
    [46, null, V(nb, 68, 0, 180, 64, 34, { hL: [28, -16, 92], hR: [30, 16, 88], fpR: -35, fR: [86, 15, 13] })],
    [48, V(na, -73, 1, 0, 70, 32, { hL: [-30, 17, 96], hR: [-36, -15, 90] }), null],
    // a last reach for a tie, then both settle back into the stance
    [53, null, V(nb, 70, 0, 180, 70, 32, { hL: [26, -17, 96], hR: [34, 15, 90] })],
    [55, V(na, -71, 0, 0, 71, 31, { hL: [-28, 16, 90], hR: [-26, -17, 96] }), null],
    [60, null, V(nb, 70, 0, 180, 72, 30, { hL: [29, -16, 90], hR: [27, 16, 94] })],
    [66, NA, NB, { ease: 'out' }],
  ],
  marks: { setup: [[13, 'Snap', 'event']], success: [[22, 'Arm drag'], [37, 'Behind'], [58, 'Control']], defense: [[21, 'Post'], [29, 'Escape'], [46, 'Stand']] },
});
