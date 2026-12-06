// Escape from the spladle (right). A is held on the upper back with the head toward +x: B lies on his right side curled
// round A's hips, the arms round A's captured left knee and his left leg laced over A's right leg (SPLADLE, A held).
// Setup: A posts both hands by the head and turns onto the right shoulder, pulls both knees to the chest (the laced
// leg first) and the hips come up over the shoulders into a back roll; B is dragged after the knee.
// Success: the knee comes out of B's arms and the lace slips; A rolls back over the right shoulder onto the knees, facing
// B, and builds the base; B comes up on his knees and spins round A's left side to the ride (TOP, A underneath).
// Defense: B hugs the knee, keeps the lace and sits his weight back: A's hips are pulled back down and folded into the
// hold; A stays turned on the right shoulder against it until B's weight flattens him at the end (the Fail leads back
// into the spladle's ladder, so the shoulders are flat only on the last frames).
import { move } from '../../tools/dsl.mjs';
import { W, O, plant, A0 as BASE_A, B0 as RIDE_B } from '../br_peterson/poses.mjs';
import { SPLADLE_HELD } from './poses.mjs';

const [HA, HB] = SPLADLE_HELD;
export const A0 = plant(HA), B0 = plant(HB);
// A's hands posted by the head for the back roll; the right shoulder takes the roll
const POST = { whL: [-12, -30, 9], weL: [0.3, -0.3, 1], whR: [-12, 32, 9], weR: [0.3, 0.3, 1] };

// ---------------------------------------------------------------- setup: hands posted, knees to the chest, hips over
export const A1 = W(A0, { twist: -16, spine: 8, head: 18, hyaw: -24, ...POST });
export const A2 = W(A1, { at: [-66, 1, 42], pitch: 228, twist: -18, spine: 22, head: 22,
  legR: [[-64, 22, 62], [-86, 28, 72]], legL: [[-60, -30, 76], [-82, -40, 88]] });
export const A3 = W(A2, { at: [-52, 2, 58], pitch: 206, twist: -18, spine: 30, head: 24,
  legR: [[-46, 22, 76], [-66, 26, 92]], legL: [[-48, -26, 84], [-70, -36, 98]] });
// boundary: inverted on the right shoulder, the knees over the face; the far knee is still in B's arms
export const A4 = W(A3, { at: [-44, 3, 62], pitch: 192, twist: -18, spine: 32, head: 26,
  legR: [[-34, 22, 78], [-50, 26, 98]], legL: [[-40, -24, 84], [-58, -32, 102]] });
// B is dragged after the knee: up on the right elbow, the lace following A's right leg
const B_LEGR = [[-118, 52, 14], [-100, 82, 17]];                 // B's right leg along the mat, carried with the hips
export const B1 = W(B0, { at: [-112, 18, 26], twist: 54, spine: 26, head: -18 });
export const B2 = W(B0, { at: [-106, 15, 32], pitch: 70, twist: 44, spine: 26, head: -20, legL: [[-92, 46, 48], [-82, 30, 62]], legR: B_LEGR });
export const B3 = W(B0, { at: [-98, 12, 36], pitch: 66, twist: 40, spine: 24, head: -24, legL: [[-84, 42, 58], [-64, 28, 80]], legR: [[-110, 46, 14], [-92, 76, 17]] });

// ---------------------------------------------------------------- success: over the shoulder onto the knees, the base; B spins to the ride
// over the right shoulder, the head tucked to the left; the knees come down beyond the head
export const A5 = W(A4, { at: [-28, 4, 70], pitch: 176, twist: -26, spine: 34, head: 60, hyaw: -50, htilt: -20,
  legR: [[-4, 20, 36], [8, 22, 46]], legL: [[-6, -18, 40], [6, -20, 50]] });
// the hips go on over, the shoulders and the head come off the mat; then coming over onto the knees, the head up
export const A5m = W(A5, { at: [-22, 4, 76], pitch: 150, twist: -14, spine: 24, head: 20, hyaw: -30, htilt: -10 });
export const A5b = W(A5, { at: [-18, 3, 60], pitch: 120, twist: -4, spine: 10, head: -26, hyaw: 0, htilt: 0 });
// on the knees, the chest down over them, the hands posted in front
export const A6 = W(BASE_A, { at: [-16, 2, 44], pitch: 100, spine: 16, head: -12, whL: [-54, -22, 9], whR: [-54, 24, 9] });
export const A7 = W(BASE_A, { at: [-20, 1, 45], pitch: 90, spine: 6, head: -22 });
// B lets the knee go and comes up on the knees at A's left shoulder, his hands on A's shoulder and back; both knees shuffle
// round to A's left side, then the left foot comes up and the right knee swings into the ride
const NEAR_SH = O('upperarm_l', [6, -4, 12], { name: 'Left hand on the near shoulder' }), BACK = O('spine_02', [4, -2, 14], { name: 'Right hand on the back' });
const WAIST = O('spine_01', [-8, 12, -6], { name: 'Right arm around the waist' });
export const B5 = W(RIDE_B, { at: [-90, -6, 44], yaw: 330, pitch: 82, spine: 16, head: -24, whL: [-54, -14, 9], weL: [0.4, 0.6, -0.5], whR: [-60, -42, 9], weR: [0.4, -0.6, -0.5],
  legL: [[-84, 6, 6], [-112, 22, 12]], fpL: -75, legR: [[-86, -18, 6], [-116, -2, 12]], fpR: -75 });
export const B6 = W(RIDE_B, { at: [-72, -46, 50], yaw: 45, pitch: 70, spine: 20, head: -30, hL: NEAR_SH, hR: BACK,
  legL: [[-72, -34, 6], [-96, -58, 12]], fpL: -75, legR: [[-60, -46, 6], [-84, -70, 12]], fpR: -75 });
export const B7 = W(RIDE_B, { at: [-34, -58, 58], yaw: 110, pitch: 48, spine: 20, head: -32, hL: NEAR_SH, hR: BACK,
  legL: [[-45, -47, 6], [-33, -79, 12]], fpL: -75, legR: [[-29, -41, 6], [-17, -73, 12]], fpR: -75 });
export const B8 = W(RIDE_B, { at: [-2, -26, 54], yaw: 160, pitch: 62, head: -36, hR: WAIST });

// ---------------------------------------------------------------- defense: B keeps the knee and the lace and folds A back
const B9 = W(B0, { at: [-104, 15, 30], pitch: 72, twist: 50, spine: 28, head: -14, legL: [[-90, 48, 44], [-90, 34, 52]], legR: B_LEGR });
const A9 = W(A4, { at: [-56, 2, 52], pitch: 214, twist: -20, spine: 26, head: 22,
  legR: [[-60, 24, 66], [-80, 30, 74]], legL: [[-54, -28, 82], [-76, -38, 94]] });
const A10 = W(A1, { at: [-70, 1, 40], pitch: 232, twist: -18, spine: 14, head: 20,
  legR: [[-86, 30, 46], [-108, 42, 34]], legL: [[-62, -32, 70], [-84, -42, 86]] });
const B10 = W(B0, { at: [-112, 19, 26], twist: 58, spine: 24, head: -16 });
const A11 = W(A1, { at: [-79, 0, 33], pitch: 245, twist: -14, spine: 8, head: 16, legR: [[-106, 37, 30], [-131, 55, 12]] });

export default move({
  id: 'EscapeSpladle', name: 'Escape spladle', side: 'R', from: 'SPLADLE (A held)', to: 'TOP (A bottom)', failTo: 'SPLADLE (A held)', actor: 'A',
  // A is the held wrestler on his back (the spladle's ladder): criteria and shoulders down measured on the export
  // Count (2026-12-05): the Fail's criteria are written, not measured. The measure left a gap on 60 fps frames 44 to 51 (44 to 48
  // female): A is on his upper back all the while (the chest 47 to 53 degrees from the ceiling under the lifted hips, the
  // shoulder joints 20 to 26.3 cm up, the higher one 0.3 to 1.1 cm over the measure's 25.2 cm; 24.7 against 23.8 female).
  count: { bottom: 'A', down: 'auto', criteria: 'auto', F: { criteria: [[0, 62]] } },
  setup: [
    [0, HA, HB],
    // the hands post by the head and A turns onto the right shoulder: a shoulder is off the mat at once (on frame 4 with
    // 'in', it was 3 with 'out': the hands have 32 and 28 cm to go and moved 11 cm in one 60 fps frame; the curve through
    // the keys rounds the arrival off. The starts of clips, 2026-12-04)
    [4, A1, null, { ease: 'in' }],
    [6, null, B1],
    // both knees come to the chest, the laced leg first; B is dragged after the knee
    [9, A2, null],
    [11, null, B2],
    [15, A3, null],
    [17, null, B3],
    // boundary: the hips are over the shoulders, the far knee is still in B's arms
    [20, A4, B3],
  ],
  success: [
    [24, null, B5, { ease: 'out' }],
    [25, A5, null],
    [27, A5m, null],
    [29, A5b, null],
    [32, A6, B6],
    [38, A7, null],
    [39, null, B7],
    [46, null, B8],
    // one settle onto the base and the ride, then both hold
    [50, BASE_A, null, { ease: 'inout' }],
    [54, null, RIDE_B, { ease: 'inout' }],
    [66, BASE_A, RIDE_B, { ease: 'out', reseat: true }],
  ],
  defense: [
    [24, null, B9, { ease: 'out' }],
    [25, A9, null],
    [33, A10, B10],
    // A stays turned on the right shoulder against the weight; B settles into the hold, then flattens him
    [44, A11, null],
    [48, null, HB, { ease: 'inout' }],
    // (2026-12-04: the flattening starts 4 frames earlier and is eased in and out; with 'in' from 56 the hands and the
    // head arrived at 5 cm per frame on the last frame)
    [52, A11, null],
    [62, HA, HB, { ease: 'inout', reseat: true }],
  ],
  marks: {
    success: [[25, 'Escape'], [32, 'Mat'], [50, 'Base']],
    defense: [[24, 'Clamp'], [33, 'Folded'], [62, 'Flattened']],
  },
});
