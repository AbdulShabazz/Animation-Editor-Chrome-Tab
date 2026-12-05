// DRAFT, NOT A SPEC YET (the file name starts with "_", so the tools skip it): rename it to BuildToBaseSpladle.mjs when it
// is finished. State on 2026-12-04: it builds and validates without reach or contact problems, starts exactly on SPLADLE
// and ends exactly on TOP, three steps at most, no bounces, B's shoulders flat for the first 1.5 frames only. It is not
// at the bar: from frame 29 to 35 B's knees are still in the air while his chest swings through under the hips, so he is
// carried by the hands alone (he floats). The escape's follow-through, which these bodies come from, passes there in 7
// frames; at the pace of an automatic transition it shows. A sound back roll puts the knees down beyond the head, about
// 45 cm behind the knees of OB, so the end on TOP at its usual place needs another route or a decision. On the female rig
// B's hands on frame 33 are 7 to 8 cm beyond reach of the posts by the head (pulled in by the builder; no validation finding).
//
// Build to the base from the spladle (right): the automatic transition from SPLADLE to TOP after the near fall. In the
// hold B is on the upper back with the head toward -x and the hips up against A's belly, the far (left) knee pulled up
// toward his shoulder in A's arms and the near (right) leg laced by A's left leg; A lies on his right side curled round
// B's hips. A's arms come off the leg and his left leg off the lace ('Release'). B's hips are already above his
// shoulders: he posts the hands by the head, draws both knees to the chest and rolls on back over the right shoulder
// onto the knees ('Roll'), the chest down over them, and builds to hands and knees. A comes up on his knees beside him
// and goes round B's left side to the ride (TOP).
// The bodies are those of EscapeSpladle (moves/br_spladle, imported, not copied) with the roles exchanged (swapRoles):
// B's are the held wrestler's of its setup and follow-through, a third slower; A's are the holder's of its
// follow-through, after the release of the spladle's fall (_spladle.mjs) instead of being dragged after the knee.
import { single } from '../../tools/dsl.mjs';
import Escape from '../br_spladle/EscapeSpladle.mjs';
import { SPLADLE_HOLD, W } from '../br_spladle/poses.mjs';
import { swapRoles } from '../starts/poses.mjs';
import { OA, OB, D } from './poses.mjs';

const [HA, HB] = SPLADLE_HOLD;
// the escape with the roles exchanged, by its frames. B (held): 4 hands posted, turned onto the right shoulder; 9, 15, 20
// knees to the chest and the hips over; 25, 27, 29 over the shoulder; 32 on the knees; 38 chest up. A (holder): 24 up on
// hands and knees; 32, 39 on the knees at B's left side, the hands on his shoulder and back; 46 behind, the arm round the waist
const S = swapRoles([...Escape.setup, ...Escape.success]), A = f => S.find(k => k[0] === f && k[1])[1], B = f => S.find(k => k[0] === f && k[2])[2];
// the release, as the spladle's fall has it: the arms off the leg, the left leg off the lace, the chest turned down
const RELEASE = W(HA, { at: [116, -22, 27], pitch: 72, twist: 40, spine: 22, head: -20, hyaw: 20, whL: [86, 24, 46], weL: [0.2, 1, 0.5], whR: [94, 10, 24], weR: [0, 1, -0.5],
  legL: [[102, -66, 46], [124, -58, 30]], legR: [[128, -56, 18], [108, -89, 17]] });   // the left leg a little higher than there: B's leg draws out under it
// over the shoulder: the hips 6 cm higher than in the escape and the head held up between the arms as the chest swings
// through, so the head stays clear of the mat; A at his side keeps the head up
const up = (p, d) => D(p, { pel: [p.pel[0], p.pel[1], p.pel[2] + d] });
const TUCK = up(B(25), 6), OVER = D(up(B(27), 6), { head: -20 }), LAND = up(B(29), 4), BESIDE = D(A(32), { pel: [0, 0, 54], pitch: 64, head: -38 });

export default single({
  id: 'BuildToBaseSpladle', name: 'Build to the base (after a near fall in the spladle)', side: 'R', from: 'SPLADLE', to: 'TOP',
  count: { bottom: 'B', criteria: 'auto', down: 'auto', scored: false },
  calm: { keep: [4, 10, 16, 22, 27, 30, 33, 37] },    // B's roll: every stage of it stays a key
  keys: [
    [0, HA, HB],
    // the release; B posts the hands and turns onto the right shoulder (a shoulder off the mat at once)
    [4, RELEASE, B(4), { ease: 'out' }],   // (the escape's first key is on its frame 4 since 2026-12-04, the starts of clips)
    // the knees come to the chest and the hips go over the shoulders
    [10, null, B(9)],
    [16, null, B(15)],
    [22, null, B(20)],
    // A comes up on hands and knees beside him
    [24, A(24), null],
    // over the right shoulder: the knees come down beyond the head, the head comes up
    [27, null, TUCK],
    [30, null, OVER],
    [33, null, LAND],
    // on the knees, the chest down over them; A at his left side, the hands on the shoulder and the back
    [37, BESIDE, B(32)],
    [45, A(39), B(38)],
    // A goes round behind, the arm round the waist
    [52, A(46), null],
    // one settle into the base and the ride, then both hold
    [54, null, OB, { ease: 'out' }],
    [58, OA, null, { ease: 'out' }],
    [68, OA, OB, { reseat: true }],
  ],
  marks: [[4, 'Release', 'event'], [22, 'Roll', 'event'], [37, 'Mat', 'event'], [54, 'Base', 'event'], [58, 'Control', 'event']],
});
