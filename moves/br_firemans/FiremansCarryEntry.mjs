// Fireman's carry entry (right): from the collar tie A runs the left hand to the triceps, changes level under the
// rising arm and steps in on the right knee with the head outside B's right hip and the right arm through the crotch.
// Success ("Fireman's Carry Success", Fireman's Series): A slides both knees under and turns across, B folds over the
// shoulders and comes off the mat; A straightens under him and holds the loaded carry (FIREMANS).
// Defense ("Fireman's Carry Fail", Fireman's Scrap Series): B kicks the legs back and drops the hips, the chest lands on
// A's shoulders and the left arm whizzers; A keeps the arm and the leg and both settle in the stuffed carry (FIREMANS_SCRAP).
// Calmed 2026-12-03 (no head tug and post-up before the level change; after the load no kick, hitch or second settle, one
// settle into FIREMANS; after the sprawl no hip drive, fight back up or arm rip, one settle into FIREMANS_SCRAP).
import { move } from '../../tools/dsl.mjs';
import { TA, TB } from '../../tools/poses_base.mjs';
import { mat, grip, kn, knees, carry, tri, crotch, fmA, FM_A, FM_B, FM_ARM, fsA, fsB, FS_A, FS_B, FS_HOLD, FS_STUFF, FS_WHIZ, FS_FEET } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

const AL0 = [-29, 12], AR0 = [-71, -26], BL0 = [29, -12], BR0 = [71, 26];       // tie feet
const bFeet = { fL: BL0, fR: BR0 };
const tieA = { hR: TA.hR, hL: TA.hL, eR: TA.eR }, tieB = { hR: TB.hR, hL: TB.hL, eR: TB.eR };
const onKnee = { fpR: -75, kR: [1, -0.2, -0.8] };

// ---- setup
// A slides the left hand from the elbow up to the triceps, where it stays
const triS = tri(TB);
const a4 = mat({ base: [-49, -8], pel: [0, 0, 76], pitch: 38, spine: 22, head: -30, ...tieA, hL: triS }, { fL: AL0, fR: AR0 });
// level change under the rising arm: the collar hand lets go and drops to the knee line, the left hand lifts the arm
const a10o = { base: [-48, 4], yaw: 4, pel: [0, 0, 58], pitch: 42, spine: 20, head: -32 };
const a10 = mat({ ...a10o, hL: triS }, { fL: AL0, fR: AR0, hR: [0, -12, 70] });
// B feels it: hips back a little, left hand on the shoulder, the popped arm still up
const b12o = { base: [52, 8], yaw: 181, pel: [0, 0, 72], pitch: 40, spine: 18, head: -26 };
const b12 = mat({ ...b12o, hL: grip(a10o, 0, 'upperarm_r', [0, 0, 8], { name: 'Left hand posts on the shoulder' }), eR: [0.2, -0.6, 0.6] }, { ...bFeet, hR: [12, 30, 116] });
// the left foot steps outside (lifted on the way)
const a13 = mat({ base: [-37, 12], yaw: 8, pel: [0, 0, 53], pitch: 47, spine: 19, head: -34, fpR: -25, hL: triS }, { fL: [-14, 28, 21, 16], fR: AR0, hR: [10, 0, 60] });
const a16o = { base: [-21, 16], yaw: 10, pel: [0, 0, 49], pitch: 50, spine: 18, head: -34, fpR: -60, kR: [1, -0.2, -0.8] };
const a16 = mat({ ...a16o, hL: triS }, { fL: [4, 38, 14, 20], fR: [-56, -8, 13, 10], hR: [24, 8, 52] });
const b17o = { base: [50, 8], yaw: 182, pel: [0, 0, 73], pitch: 41, spine: 18, head: -25 };
const onBack = a => grip(a, 0, 'spine_02', [-13, -6, 0], { name: 'Left hand on the back' });
const b17 = mat({ ...b17o, hL: onBack(a16o), eR: [0.2, -0.8, 0.3] }, { ...bFeet, hR: [18, 36, 98] });
// boundary: on the right knee under the arm, head outside the right hip, right hand through the legs; B is still on his feet
const a20o = { base: [-8, 16], yaw: 14, pel: [0, 0, 46], pitch: 52, spine: 16, stw: 8, head: -30, ...onKnee };
const b20o = { base: [50, 8], yaw: 182, pel: [0, 0, 74], pitch: 42, spine: 18, head: -24 };
const legS = crotch(b20o);
const a20 = mat({ ...a20o, hL: triS, hR: legS }, { fL: [4, 38, 14, 30], fR: [-32, -2, 11, 14] });
const b20 = mat({ ...b20o, hL: onBack(a20o) }, { ...bFeet, hR: [20, 36, 86] });

// ---- success: the load
// A slides the knees under and turns, the left hand slipping down to the elbow to pull the arm across his chest;
// B folds over the shoulders, the lead foot dragged up onto the toes
const b25o = { base: [46, 10], yaw: 185, pel: [0, 0, 84], pitch: 58, spine: 18, head: -14, fpL: -40, fpR: -30 };
const a25o = { base: [8, 4], yaw: 46, pel: [0, 0, 46], pitch: 52, spine: 16, head: -32 };
const a25 = kn({ ...a25o, hL: FM_ARM, hR: legS, eL: [0, 0.6, -0.8] });
const b25 = mat({ ...b25o, hL: onBack(a25o) }, { fL: [36, -14, 19], fR: [68, 26, 25], hR: [14, 34, 78] });
// across under him: the feet leave the mat
const a30o = { base: [22, -20], yaw: 85, pel: [0, 0, 46], pitch: 50, spine: 14, head: -30, hL: FM_ARM, hR: legS, eL: [-0.4, 0.2, -0.9] };
const b30 = carry(a30o, { pitch: 72, spine: 16, head: -8, hyaw: 0, fpL: -30, fpR: -30 }, {}, { fL: [57, 2, 24], fR: [69, 26, 28], hLd: [20, 2, -44] });
// loaded: A straightens under the weight, the legs swing through
const a36o = { ...fmA, pel: [0, 0, 49], pitch: 30 };
const b36 = carry(a36o, { head: -6 }, { fL: [36, 14, -52], fR: [26, -13, -58] }, { hLd: [-11, -2, -33] });

// ---- defense: the sprawl
const KN = knees(fsA.base, fsA.yaw);
// B kicks both legs back, hips dropping, the left arm coming over A's right arm
const b23 = mat({ base: [60, 6], yaw: 183, pel: [0, 0, 70], pitch: 48, spine: 18, head: -26, fpL: -40, fpR: -40, hL: FS_WHIZ }, { fL: [72, -20, 21], fR: [96, 30, 19], hR: [22, 34, 80] });
// the sprawl lands on A's shoulders; A is stretched out on both knees but keeps the arm and the leg
const a26 = kn({ ...fsA, base: [2, 20], yaw: 8, pel: [0, 0, 42], pitch: 72, spine: 10, head: -10, ...FS_HOLD }, KN);
const b26 = mat({ ...fsB, base: [75, 5], pel: [0, 0, 56], pitch: 55, head: -32, ...FS_STUFF }, FS_FEET);

export default liftToes(move({
  id: 'FiremansCarryEntry', name: "Fireman's carry entry", side: 'R', from: 'TIE', to: 'FIREMANS', failTo: 'FIREMANS_SCRAP', actor: 'A',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: tieStart([
    [0, TA, TB],
    [4, a4, null, { ease: 'out' }],
    [10, a10, null, { ease: 'out' }],
    [12, null, b12],
    [13, a13, null],
    [16, a16, null],
    [17, null, b17],
    [20, a20, b20, { easeA: 'in' }],
  ]),
  success: [
    [25, a25, b25],
    [30, kn(a30o), b30, { ease: 'out' }],
    [36, kn(a36o), b36],
    // A straightens under him: the carry is loaded, held
    [46, FM_A, FM_B, { ease: 'out' }],
    [68, FM_A, FM_B, { ease: 'out' }],
  ],
  defense: [
    [23, null, b23, { ease: 'out' }],
    [26, a26, b26, { easeB: 'out' }],
    // both settle in the stuffed carry, held
    [38, FS_A, FS_B, { ease: 'out' }],
    [63, FS_A, FS_B, { ease: 'out' }],
  ],
  marks: { setup: [[10, 'Level change']], success: [[30, 'Lift'], [36, 'Control']], defense: [[26, 'Sprawl'], [38, 'Scrap']] },
}));
