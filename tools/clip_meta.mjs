// Data about the techniques of the branch library that the game needs and the clips cannot show by themselves
// (TODO.md 2.2 and 2.7, decided 2026-12-04). Keyed by spec id, kept apart from the specs in moves/, and merged into
// entry.json and manifest.json by `node tools/branch.mjs index` (and by every export, which ends with the index):
// nothing is baked.
//
//   legal      which rulesets allow the technique:  { folk, free, greco, conditions, checks, why, review? }
//   response   for the clips in which the wrestler underneath or held acts (escape, reversal, sit-out, neck bridge,
//              turn in, turn out): what the move needs and how it ends
//
// Both are written per sex, into entry.json `sexes.<Sex>.legal` / `.response` and into every record of manifest.json
// `clips` (`legal`, `response`). Records of `gameOriginals` and `solo` (the game's own clips) carry neither.
//
// ---------------------------------------------------------------- legal
//   folk, free, greco   true / false: NCAA folkstyle, UWW freestyle, UWW Greco-Roman
//   conditions          the folkstyle conditions of TODO.md 2.2 that apply to the technique (NCAA Rule 5.6):
//                         noSlam           a lift or throw returns the opponent under control (5.6.1, 5.6.3)
//                         controlledTrip   a trip stays controlled (5.3)
//                         headlockWithArm  a headlock or front headlock includes the arm (5.6.1)
//                         noChoke          no pressure on the throat or neck that restricts breathing (5.6.1)
//                         noHandsLocked    the hands are not locked behind the back in a double arm bar (5.6.8)
//                         noCutBack        a single-leg finish does not leave both feet and kick back (App. A 42)
//                         noBackTrip       no high, outside single-leg back trip to the buttocks side (5.6.11)
//                         handsOffFace     no hand on the eyes, nose or mouth (5.6.12)
//   checks              what was found for each condition: true (met), false (not met) or null (not judged yet).
//                       noSlam, controlledTrip and headlockWithArm are measured on the contacts of the technique's
//                       Success clip of the same sex and side whenever the index is written; the others come from the
//                       review of the clips (REVIEWED below; node tools/legality_review.mjs measures them).
//   why                 the reason for every false value and every condition, in a few words ('' when there is none)
//   review              a note for the designer where the ruling is open
// `folk` is false when the technique does not exist in folkstyle, or when a check of one of its conditions is false.
//
// Rules (TODO.md 2.2):
//   - Everything is legal in all three rulesets unless a rule below says otherwise.
//   - Folkstyle has no par terre: the ordered position, the gut wrench, the leg lace and the lifts are UWW only. The
//     neutral Greco-Roman and freestyle techniques are allowed in folkstyle, under the conditions above.
//   - Greco-Roman allows no hold below the hips and no active use of the legs: leg attacks, holds on the opponent's
//     legs and techniques that hook, lace or ride with the legs are off, and so is every clip that starts from a
//     position only such a technique reaches. Trips and sweeps are the exception the designer made (TODO.md 2.6 lists
//     the body lock inside trip and the foot sweep as legal in all three rulesets): they stay on, with a review note.
//   - Freestyle allows everything the library has.
const FOLK_OFF_POS = new Set(['PARTERRE', 'GUT', 'LACE', 'LIFT_HOLD', 'TD_STAND', 'TECH_END_LACE']);
// positions that only a leg attack, a hold on the legs or a leg ride reaches
const GRECO_OFF_POS = new Set(['SINGLE', 'HIGH_SINGLE', 'FIREMANS', 'FIREMANS_SCRAP', 'CRADLE', 'CRADLE_HOLD', 'CRADLE_HOLD_FAR', 'CRADLE_PIN', 'CRADLE_PIN_FAR',
  'CRADLE_FALL_END', 'SPLADLE', 'SPLADLE_FALL_END', 'LEGS_RIDE', 'SIDE_LEGS_RIDE', 'SITOUT_REAR', 'TILT_HOLD', 'TILT_PIN', 'TILT_HOLD_REV', 'TILT_FALL_END',
  'PETERSON_HOLD', 'PETERSON_FALL_END', 'LACE', 'TECH_END_LACE']);
// positions on the feet
const STANDING = new Set(['NEUTRAL', 'NEUTRAL_WIDE', 'TIE', 'REAR', 'OVER_UNDER', 'TWO_ON_ONE', 'WRIST_TIE', 'ELBOW_TIE', 'INSIDE_TIE', 'OUTSIDE_TIE', 'UNDERHOOK', 'UNDERHOOKED',
  'DOUBLE_UNDERHOOK', 'HEAD_CHANCERY', 'SINGLE', 'HIGH_SINGLE', 'FIREMANS', 'TD_STAND', 'STAND_OUT', 'CENTER']);
const GRECO_OFF_FAMILY = { legs: 'leg attack', br_shots: 'leg attack', br_firemans: 'the arm goes between the legs (fireman\'s carry)', cradles: 'holds the leg',
  br_legs: 'rides or turns with the legs', br_legs2: 'rides or turns with the legs', br_spladle: 'holds and laces the legs' };
const TRIP_NOTE = 'UWW Greco-Roman forbids tripping and the active use of the legs; TODO.md 2.6 lists the body lock inside trip and the foot sweep as legal in all three rulesets, so the trips stay on until the designer rules';
// per technique: { folk, free, greco } replace the rules; cond adds conditions; why and review are notes
export const LEGAL_ID = {
  // ---- not leg attacks although their family is
  CollarTieUp: { greco: true },
  BackHeelTripScrap: { greco: true, review: TRIP_NOTE },
  // ---- leg attacks and holds on the legs that the family and position rules do not catch
  BlastDoubleScrap: { greco: false, why: 'leg attack (double leg)' },
  BlastDoubleScrapStalemate: { greco: false, why: 'leg attack (double leg)' },
  HighSingleScrap: { greco: false, why: 'leg attack (single leg)', cond: ['noCutBack', 'noBackTrip'] },
  SnapdownDouble: { greco: false, why: 'leg attack (the snap-down is followed by a double leg)', review: 'TODO.md 2.6 lists the snap-down double with the upper-body entries that are legal in all three rulesets, but the clip takes both legs' },
  SnapdownDoubleScrap: { greco: false, why: 'leg attack (the snap-down is followed by a double leg)' },
  TwoOnOneHiDive: { greco: false, why: 'leg attack (ends on the single leg)', cond: ['noCutBack'] },
  FiremansCarry: { greco: false, why: 'the arm goes between the legs (fireman\'s carry)', cond: ['noSlam'] },
  FiremansDrive: { cond: ['noSlam'] }, FiremansScrapDrive: { cond: ['noSlam'] },
  Turk: { greco: false, why: 'hooks and lifts the leg' }, TurkLate: { greco: false, why: 'hooks and lifts the leg' },
  CrossfaceTilt: { greco: false, why: 'holds the thigh' },
  Reversal: { greco: false, why: 'the switch levers on the thigh' },
  StandingPeterson: { greco: false, why: 'lifts the thigh' },
  HighLegBack: { greco: false, why: 'answers a hold on the ankle' },
  // ---- trips and sweeps (the designer's exception)
  BodyLockInsideTrip: { review: TRIP_NOTE, cond: ['noSlam'] },
  LegSweep: { review: TRIP_NOTE, cond: ['controlledTrip'] }, LegSweepScrap: { review: TRIP_NOTE, cond: ['controlledTrip'] }, LegSweepNeutral: { review: TRIP_NOTE, cond: ['controlledTrip'] },
  InsideTrip: { review: TRIP_NOTE, cond: ['controlledTrip'] }, InsideTripScrap: { review: TRIP_NOTE }, OutsideTrip: { review: TRIP_NOTE, cond: ['controlledTrip'] }, OutsideTripScrap: { review: TRIP_NOTE },
  BackHeelTrip: { review: TRIP_NOTE, cond: ['controlledTrip'] },
  // ---- lifts and throws: legal in folkstyle only when the opponent is returned under control
  HipToss: { cond: ['noSlam'] }, HipTossScrap: { cond: ['noSlam'] }, Hiplock: { cond: ['noSlam'] }, ArmSpin: { cond: ['noSlam'] }, ArmThrowScrap: { cond: ['noSlam'] },
  LateralDrop: { cond: ['noSlam'] }, LateralDropScrap: { cond: ['noSlam'] }, StraightLift: { cond: ['noSlam'] }, SuckBack: { cond: ['noSlam'] }, WhizzerHipOver: { cond: ['noSlam'] },
  BlastDouble: { cond: ['noSlam'] }, StandingCradle: { cond: ['noSlam'] }, HighCrotch: { cond: ['noSlam', 'noCutBack'] },
  // ---- headlocks and front headlocks: with the arm, and never a choke
  HeadAndArm: { cond: ['noSlam', 'headlockWithArm', 'noChoke'] }, Backstep: { cond: ['noSlam', 'headlockWithArm', 'noChoke'] },
  HeadChancery: { cond: ['headlockWithArm', 'noChoke'] }, SnapDownFrontHeadlock: { cond: ['headlockWithArm', 'noChoke'] },
  FrontHeadlockGoBehind: { cond: ['headlockWithArm', 'noChoke'] }, FrontHeadlockChancery: { cond: ['headlockWithArm', 'noChoke'] },
  FrontHeadlockChanceryShift: { cond: ['headlockWithArm', 'noChoke'] }, ChanceryDrive: { cond: ['headlockWithArm', 'noChoke'] },
  ChanceryBodyLock: { cond: ['headlockWithArm', 'noChoke'] }, ChanceryNoLockStalemate: { cond: ['headlockWithArm', 'noChoke'] },
  CrossThroatPinfall: { cond: ['noChoke'] },
  // ---- the double arm bar: the hands must not lock in the middle of the back
  DoubleArmBar: { cond: ['noHandsLocked'] }, DoubleArmBarLate: { cond: ['noHandsLocked'] }, LegsInDoubleBarArm: { cond: ['noHandsLocked'] },
  DoubleArmBarNearFall2: { cond: ['noHandsLocked'] }, DoubleArmBarNearFall3: { cond: ['noHandsLocked'] }, DoubleArmBarNearFall4: { cond: ['noHandsLocked'] }, DoubleArmBarFall: { cond: ['noHandsLocked'] },
  // ---- single-leg finishes
  SingleLegShot: { cond: ['noCutBack'] }, KneeSnatch: { cond: ['noSlam', 'noCutBack'] }, SnatchSingle: { cond: ['noCutBack'] }, SnatchSingleLeg: { cond: ['noCutBack'] },
  KneeDropSingle: { cond: ['noCutBack'] }, LowSingle: { cond: ['noCutBack'] }, HighSingle: { cond: ['noCutBack', 'noBackTrip'] },
  // ---- a hand on the face (the grip is named so in the clip; by the wrestler underneath)
  EscapeFarArmBar: { cond: ['handsOffFace'] }, EscapeFarArmBarScrap: { cond: ['handsOffFace'] },
  TiltNearFall2: { cond: ['handsOffFace'] }, TiltFall: { cond: ['handsOffFace'] },
};
// What the review of the clips found for the conditions that the contacts do not show (2026-12-04, both sexes, the
// authored clips; measured by tools/legality_review.mjs, written up in Animations/_work/legality_review.md).
// true: the condition is met. A condition that is not listed is open (null in `checks`): the measurement could not
// settle it and the designer has to look at the clip. Measure again and correct this table when a clip changes.
const OK_CUT = { noCutBack: true }, OK_BAR = { noHandsLocked: true }, OK_NECK = { noChoke: true };
export const REVIEWED = {
  // single-leg finishes: the attacker never has both feet and both knees off the mat with the legs going back while the
  // defender stands (SingleLegShot and KneeSnatch hop both feet for 0.08 to 0.12 s as they follow the seated defender down)
  SingleLegShot: OK_CUT, KneeSnatch: OK_CUT, SnatchSingle: OK_CUT, SnatchSingleLeg: OK_CUT, KneeDropSingle: OK_CUT, LowSingle: OK_CUT, HighCrotch: OK_CUT, TwoOnOneHiDive: OK_CUT,
  // the high single: no trip of the standing leg (nearest 17 cm, in front of it); in the scrap the defender goes down
  // backward off a double leg with the attacker in front of him, not on the side of the buttocks
  HighSingle: { noCutBack: true, noBackTrip: true }, HighSingleScrap: { noCutBack: true, noBackTrip: true },
  // the double arm bar: with both hands behind the back they are never closer than 26 cm
  DoubleArmBar: OK_BAR, DoubleArmBarLate: OK_BAR, LegsInDoubleBarArm: OK_BAR, DoubleArmBarNearFall2: OK_BAR, DoubleArmBarNearFall3: OK_BAR, DoubleArmBarNearFall4: OK_BAR, DoubleArmBarFall: OK_BAR,
  // head holds whose forearm is within 6 cm of the front of the neck for 0.07 s at most; open: FrontHeadlockChancery,
  // FrontHeadlockChanceryShift, ChanceryDrive, HeadChancery and CrossThroatPinfall (0.1 to 0.95 s under the chin or jaw)
  SnapDownFrontHeadlock: OK_NECK, FrontHeadlockGoBehind: OK_NECK, ChanceryBodyLock: OK_NECK, ChanceryNoLockStalemate: OK_NECK, HeadAndArm: OK_NECK, Backstep: OK_NECK,
};
const WHY_COND = { noSlam: 'a lift or throw: under control only (NCAA 5.6.1, 5.6.3)', controlledTrip: 'a trip: controlled only (NCAA 5.3)', headlockWithArm: 'a headlock: with the arm only (NCAA 5.6.1)',
  noChoke: 'no pressure on the throat (NCAA 5.6.1)', noHandsLocked: 'the hands are not locked behind the back (NCAA 5.6.8)', noCutBack: 'no single-leg cut back (NCAA App. A 42)',
  noBackTrip: 'no outside back trip to the buttocks side (NCAA 5.6.11)', handsOffFace: 'no hand on the face (NCAA 5.6.12)' };
const WHY_FAIL = { noSlam: 'the thrower has no grip on the opponent at the landing', controlledTrip: 'the tripper has no grip on the opponent at the landing', headlockWithArm: 'the head is held without the arm' };
// A landing: the first of these events of the clip (track Events). The opponent is under control when a hand of the
// performer holds him on that frame. A clip records a grip as short contacts on its keys, so the holds are put together
// first (holdsOf): the contacts of one hand follow each other without a gap when the ease out of one meets the ease in
// of the next (the hand slides or re-grips without leaving the opponent), and a hold counts from the middle of its
// ease in to the middle of its ease out. A hand that lets go before the landing, and takes hold again after it, shows
// as a gap (the back-step throw of 2026-12-04).
// A headlock includes the arm when, while a hand of the performer is on the head or neck after the boundary, his other
// hand is on an arm of the opponent within HEADLOCK_TOL seconds (the interim check of Tools/lib_data.py, the same).
export const LANDING_MARKS = ['Impact', 'Mat', 'Landed', 'Landing', 'HipOnTheMat', 'HandsOnTheMat'], HEADLOCK_TOL = 0.3;
const HEAD_BONE = /^(head|neck)/, ARM_BONE = /^(upperarm|lowerarm|hand)_/;

export const basePos = s => String(s || '').replace(/\s*\(.*$/, '').replace(/_TURNED$/, '').trim().toUpperCase();
const grips = v => (v.contacts || []).filter(k => k.character === 'A' && k.targetCharacter === 'B' && k.type === 'grip');

// the holds of each hand of the performer on the opponent: [{ effector, bones, t0, t1 }] in seconds
export function holdsOf(v) {
  const fps = v.fps || 60, by = new Map(), out = [];
  for (const k of grips(v)) { if (!by.has(k.effector)) by.set(k.effector, []); by.get(k.effector).push(k); }
  for (const [effector, list] of by) {
    list.sort((a, b) => a.startFrame - b.startFrame || a.endFrame - b.endFrame);
    let cur = null;
    for (const k of list) {
      const easeIn = k.easeInFrames || 0, easeOut = k.easeOutFrames || 0;
      if (cur && k.startFrame - cur.end <= cur.easeOut + easeIn) { if (k.endFrame >= cur.end) { cur.end = k.endFrame; cur.easeOut = easeOut; } cur.bones.add(k.targetBone); }
      else { cur = { effector, bones: new Set([k.targetBone]), start: k.startFrame, end: k.endFrame, easeIn, easeOut }; out.push(cur); }
    }
  }
  return out.map(h => ({ effector: h.effector, bones: [...h.bones], t0: Math.max(0, h.start - h.easeIn / 2) / fps, t1: (h.end + h.easeOut / 2) / fps }));
}
export const landingOf = v => (v.notifies || []).filter(n => n.track === 'Events' && LANDING_MARKS.includes(n.name)).sort((a, b) => a.time - b.time)[0] || null;
export function landingControlled(v) {
  const hit = landingOf(v), frame = 1 / (v.fps || 60);
  if (!hit) return null;
  return holdsOf(v).some(h => h.t0 - frame <= hit.time && hit.time <= h.t1 + frame);
}
export function headlockWithArm(v) {
  const b = v.boundaryTime || 0, all = grips(v), head = all.filter(k => HEAD_BONE.test(k.targetBone || '') && k.endTime >= b);
  if (!head.length) return null;
  return head.some(h => all.some(k => k.effector !== h.effector && ARM_BONE.test(k.targetBone || '') && k.startTime <= h.endTime + HEADLOCK_TOL && k.endTime >= h.startTime - HEADLOCK_TOL));
}

// rec: an entry record (entry.json); v: its record of one sex; sv: the record of the same sex of the technique's
// Success clip (or its only clip) on the same side, which shows the technique carried out; srec: that clip's entry.
export function legalOf(rec, v, sv = v, srec = rec) {
  const id = rec.technique, t = LEGAL_ID[id] || {}, why = [];
  let folk = true, free = true, greco = true;
  const from = basePos(rec.from), to = basePos(srec.endsOn), ends = [from, to];
  if (ends.some(p => FOLK_OFF_POS.has(p))) { folk = false; why.push('par terre: not in folkstyle'); }
  let g = null;
  if (GRECO_OFF_POS.has(from)) g = 'starts from a position that a leg attack or a hold on the legs reaches';
  else if (GRECO_OFF_POS.has(to)) g = 'ends in a hold on the legs';
  else if (GRECO_OFF_FAMILY[rec.family]) g = GRECO_OFF_FAMILY[rec.family];
  if (g) greco = false;
  if (t.folk !== undefined) folk = t.folk;
  if (t.free !== undefined) free = t.free;
  if (t.greco !== undefined) { greco = t.greco; g = t.greco ? null : (t.why || g); } else if (g && t.why) g = t.why;
  if (!greco) why.push(`${g || t.why || 'not in Greco-Roman'}: not in Greco-Roman`);
  // conditions: those of the table, and noSlam for every clip that lifts the opponent from the feet and ends on the mat
  const conditions = [...(t.cond || [])];
  if (!conditions.includes('noSlam') && STANDING.has(from) && !STANDING.has(to) && (sv.notifies || []).some(n => n.track === 'Events' && n.name === 'Lift')) conditions.unshift('noSlam');
  const checks = {}, seen = REVIEWED[id] || {};
  for (const c of conditions) {
    checks[c] = c === 'noSlam' || c === 'controlledTrip' ? landingControlled(sv) : c === 'headlockWithArm' ? headlockWithArm(sv) : seen[c] === undefined ? null : seen[c];
    if (seen[c] !== undefined && (c === 'noSlam' || c === 'controlledTrip' || c === 'headlockWithArm')) checks[c] = seen[c];      // a reviewed ruling replaces the measurement
    why.push(checks[c] === false ? `${WHY_FAIL[c] || WHY_COND[c]}: not in folkstyle` : WHY_COND[c]);
    if (checks[c] === false && folk) folk = false;
  }
  return { folk, free, greco, conditions, checks, why: why.join('; '), ...(t.review ? { review: t.review } : {}) };
}

// ---------------------------------------------------------------- response (TODO.md 2.7)
// For every clip that the wrestler underneath or held performs, per spec (written for the clip as authored; the mirror
// image exchanges left and right):
//   class         the option of 2.7 it is offered under: escape | reversal | sitout | bridge | turnin | turnout
//   also          further options whose movement it contains (a sit-out that turns in and escapes, a bridge that turns)
//   route         the technique in a few words
//   posture       the posture it starts from: BellyDown | Base | Seated | SideLying | BackExposed | Bridging | Standing
//   supports      the mat supports it needs: HandL HandR ElbowL ElbowR KneeL KneeR FootL FootR Head Shoulders
//   free          the limbs and joints that must be free to move along its path: ArmL ArmR LegL LegR HipL HipR
//                 ShoulderL ShoulderR Neck
//   side          In (it turns toward the opponent) | Out (away from him) | None
//   opponentSide  where the opponent is when it starts, seen from the performer: L | R | Front | Behind | Above
//   hold          compatible: the restraint of the start position (Waist LegRide FrontHead RearStanding SingleLeg Chest
//                 Cradle Tilt ArmBar Peterson); requires: what the opponent must be doing for it to work; clears: the
//                 restraints it removes when it succeeds; blockedBy: restraints that make it unavailable
//   end           S / F / C: the performer's posture at the end of the Success, the Fail or the single clip
// The names are those of the game's masks (Tools/lib_meta.py: POSTURE, SUPPORT, LIMB, HOLD, SIDE). Added per clip by
// responseOf: start.position and end.position (the clip's from and end position), end.onTop, end.holdCleared, and the
// contacts held on the first and on the last frame, measured on the clip of each sex.
export const POSTURE = ['BellyDown', 'Base', 'Seated', 'SideLying', 'BackExposed', 'Bridging', 'Standing'];
export const SUPPORT = ['HandL', 'HandR', 'ElbowL', 'ElbowR', 'KneeL', 'KneeR', 'FootL', 'FootR', 'Head', 'Shoulders'];
export const LIMB = ['ArmL', 'ArmR', 'LegL', 'LegR', 'HipL', 'HipR', 'ShoulderL', 'ShoulderR', 'Neck'];
export const HOLD = ['Waist', 'LegRide', 'FrontHead', 'RearStanding', 'SingleLeg', 'Chest', 'Cradle', 'Tilt', 'ArmBar', 'Peterson', 'GutLock', 'Lace'];
export const SIDE = ['None', 'In', 'Out'];
export const RESPONSE_CLASS = ['escape', 'reversal', 'sitout', 'bridge', 'turnin', 'turnout'];
// the restraint of each position (as HOLD_OF_POS of Tools/lib_meta.py)
export const HOLD_OF_POS = { TOP: 'Waist', TOP_RIGHT_SIDE: 'Waist', BROKEN: 'Waist', PARTERRE: 'Waist', SITOUT_REAR: 'Waist', LEGS_RIDE: 'LegRide', SIDE_LEGS_RIDE: 'LegRide',
  FRONTHEAD: 'FrontHead', REAR: 'RearStanding', SINGLE: 'SingleLeg', HIGH_SINGLE: 'SingleLeg', NEARFALL: 'Chest', CRADLE: 'Cradle', CRADLE_HOLD: 'Cradle', CRADLE_HOLD_FAR: 'Cradle',
  CRADLE_PIN: 'Cradle', CRADLE_PIN_FAR: 'Cradle', SPLADLE: 'Cradle', TILT_HOLD: 'Tilt', TILT_PIN: 'Tilt', TILT_HOLD_REV: 'Tilt', ARMBAR_NEAR: 'ArmBar', ARMBAR_FAR: 'ArmBar',
  ARMBAR_DOUBLE: 'ArmBar', PETERSON_HOLD: 'Peterson', HIPOVER_HOLD: 'Peterson', GUT: 'GutLock', LIFT_HOLD: 'GutLock', LACE: 'Lace' };
const R = (cls, route, o) => ({ class: cls, route, also: [], side: 'None', requires: [], blockedBy: [], ...o });
const BACK = 'BackExposed';
export const RESPONSE_ID = {
  // ---- from the bottom of the referee's position (TOP, A underneath on hands and knees; the opponent rides on A's left)
  StandupEscape: R('escape', 'stand-up, break the lock at the waist, cut away and face', { posture: 'Base', supports: ['HandL', 'HandR', 'KneeL', 'FootL', 'FootR'], free: ['ArmL', 'ArmR', 'LegL', 'LegR'],
    side: 'Out', opp: 'L', blockedBy: ['LegRide'], end: { S: 'Standing', F: 'Base' } }),
  Reversal: R('reversal', 'switch: sit out to the far hip, lever the arm at the waist over the thigh, come behind', { also: ['sitout'], posture: 'Base', supports: ['HandL', 'FootL'],
    free: ['ArmR', 'LegR', 'HipL', 'HipR'], side: 'Out', opp: 'L', requires: ['an arm around the waist'], blockedBy: ['LegRide'], end: { S: 'Base', F: 'Base' } }),
  SitOutTurn: R('sitout', 'sit out, strip the hands, turn in and come up facing', { also: ['turnin', 'escape'], posture: 'Base', supports: ['HandL', 'HandR', 'FootL', 'FootR'],
    free: ['ArmR', 'LegL', 'LegR', 'HipL', 'HipR', 'ShoulderR'], side: 'In', opp: 'L', blockedBy: ['LegRide'], end: { S: 'Standing', F: 'Base' } }),
  SitRoll: R('reversal', 'sit out, clamp the arm that reaches over the shoulder, roll through under the opponent', { also: ['sitout'], posture: 'Base', supports: ['HandL', 'HandR', 'FootL', 'FootR'],
    free: ['ArmL', 'ArmR', 'HipL', 'HipR', 'ShoulderR'], side: 'Out', opp: 'L', requires: ['an arm reaching over the shoulder'], blockedBy: ['LegRide'], end: { S: 'BellyDown', F: 'Base' } }),
  SitThrough: R('sitout', 'sit through: tripod, kick the near leg through to the far side, hip heist and face', { also: ['escape'], posture: 'Base', supports: ['HandL', 'FootR'], free: ['ArmR', 'LegL', 'HipL', 'HipR'],
    side: 'Out', opp: 'L', blockedBy: ['LegRide'], end: { S: 'Standing', F: 'BellyDown' } }),
  GranbyRoll: R('escape', 'Granby roll across the shoulders, away from the opponent', { posture: 'Base', supports: ['HandL', 'FootL', 'FootR', 'Shoulders'],
    free: ['ArmR', 'LegL', 'LegR', 'HipL', 'HipR', 'ShoulderR', 'Neck'], side: 'Out', opp: 'L', blockedBy: ['LegRide'], end: { S: 'Standing', F: 'BellyDown' } }),
  LowLegOutHighLegBack: R('escape', 'hip heist: sit out to the far hip, low leg out, high leg back, face', { also: ['sitout'], posture: 'Base', supports: ['HandL', 'HandR'],
    free: ['ArmL', 'LegL', 'LegR', 'HipL', 'HipR'], side: 'Out', opp: 'L', requires: ['an arm around the waist'], blockedBy: ['LegRide'], end: { S: 'Standing', F: 'Base' } }),
  HighLegBack: R('escape', 'tripod, kick the held leg back through the grip, turn and face', { posture: 'Base', supports: ['HandL', 'HandR', 'FootR'], free: ['LegL', 'HipL', 'HipR'],
    side: 'In', opp: 'L', requires: ['the ankle held from behind'], end: { S: 'Standing', F: 'BellyDown' } }),
  Peterson: R('reversal', 'Peterson roll: trap the wrist at the waist, sit through under the chest, lift the thigh and roll the opponent over', { also: ['sitout'], posture: 'Base',
    supports: ['HandL', 'KneeL', 'FootR'], free: ['ArmL', 'ArmR', 'LegR', 'HipR'], side: 'In', opp: 'L', requires: ['an arm around the waist'], blockedBy: ['LegRide'], end: { S: 'Seated', F: 'Base' } }),
  HipOver: R('reversal', 'whizzer hip over: overhook the arm at the waist, step the hip under the chest, kick over', { posture: 'Base', supports: ['HandL', 'HandR', 'FootL', 'FootR'],
    free: ['ArmL', 'LegL', 'LegR', 'HipL'], side: 'In', opp: 'L', requires: ['an arm around the waist'], blockedBy: ['LegRide'], end: { S: 'BellyDown', F: 'Base' } }),
  // ---- under the front headlock, and standing counters of the wrestler who is held
  PeekOut: R('reversal', 'peek out: post on the hips, pop the head out under the arm, go behind', { posture: 'Base', supports: ['KneeL', 'KneeR', 'FootL', 'FootR'], free: ['ArmL', 'ArmR', 'HipR', 'Neck'],
    side: 'Out', opp: 'Front', end: { S: 'Base', F: 'Base' } }),
  ArmWhizzer: R('escape', 'whizzer: overhook the arm on the leg, sit the hips back, kick the leg free', { posture: 'Standing', supports: ['FootR'], free: ['ArmL', 'LegL', 'HipL', 'HipR'],
    opp: 'Front', end: { S: 'Standing', F: 'Standing' } }),
  WhizzerHipOver: R('reversal', 'whizzer hip-over throw off the single leg', { posture: 'Standing', supports: ['FootR'], free: ['ArmR', 'LegL', 'HipR'], side: 'In', opp: 'Front', end: { S: 'BellyDown', F: 'Standing' } }),
  StandingPeterson: R('reversal', 'standing Peterson: trap the wrist at the waist, drop under and roll the opponent over the thigh', { posture: 'Standing', supports: ['FootL', 'FootR'],
    free: ['ArmL', 'ArmR', 'LegR', 'HipR'], side: 'In', opp: 'Behind', requires: ['the hands locked at the waist'], end: { S: 'BellyDown', F: 'Standing' } }),
  // ---- on the back in the near fall (the opponent lies across the chest from A's right)
  NeckBridge: R('bridge', 'frame, high bridge on the head and the feet, turn through toward the opponent to the base', { also: ['turnin'], posture: BACK, supports: ['FootL', 'FootR', 'Head'],
    free: ['ArmL', 'ArmR', 'HipL', 'HipR', 'Neck'], side: 'In', opp: 'R', end: { S: 'Base', F: BACK } }),
  TurnIn: R('turnin', 'near elbow inside, walk the hips away, turn toward the opponent onto the knees', { posture: BACK, supports: ['ElbowR', 'FootL'], free: ['ArmR', 'LegL', 'HipL', 'HipR', 'ShoulderR'],
    side: 'In', opp: 'R', end: { S: 'Base', F: BACK } }),
  TurnOut: R('turnout', 'post on the hip, walk the hips away, turn away over the far shoulder to the stomach and the base', { posture: BACK, supports: ['ElbowL', 'FootL'],
    free: ['ArmR', 'HipL', 'HipR', 'ShoulderL'], side: 'Out', opp: 'R', end: { S: 'Base', F: BACK } }),
  // ---- out of the arm bars (held on the back, the holder across the chest from A's right)
  EscapeNearArmBar: R('escape', 'frame on the hip, bridge, slide the barred arm out, turn away to the base', { also: ['bridge', 'turnout'], posture: BACK, supports: ['FootL', 'FootR', 'Shoulders'],
    free: ['ArmR', 'HipL', 'HipR', 'ShoulderL'], side: 'Out', opp: 'R', end: { S: 'Base', F: BACK } }),
  EscapeNearArmBarScrap: R('escape', 'rip the barred arm out, sit up, scramble for the top', { also: ['bridge', 'sitout'], posture: BACK, supports: ['FootL', 'FootR', 'Shoulders'],
    free: ['ArmL', 'ArmR', 'HipL', 'HipR'], opp: 'R', end: { S: 'Base', F: 'Base' } }),
  EscapeFarArmBar: R('escape', 'push the head away, bridge into the opponent, slide the barred arm out, turn in under the chest to the base', { also: ['bridge', 'turnin'], posture: BACK,
    supports: ['FootL', 'FootR', 'Shoulders'], free: ['ArmL', 'HipL', 'HipR', 'ShoulderR'], side: 'In', opp: 'R', end: { S: 'Base', F: BACK } }),
  EscapeFarArmBarScrap: R('escape', 'shove the head down, rip the barred arm out, sit up, scramble for the top', { also: ['sitout'], posture: BACK, supports: ['FootL', 'FootR', 'Shoulders'],
    free: ['ArmL', 'ArmR', 'HipL', 'HipR'], opp: 'R', end: { S: 'Base', F: 'Base' } }),
  EscapeDoubleArmBar: R('escape', 'heels in, high bridge on the head and the feet, kick the hips over away from the opponent, drag the arms out', { also: ['bridge', 'turnout'], posture: BACK,
    supports: ['FootL', 'FootR', 'Head'], free: ['LegR', 'HipL', 'HipR', 'Neck'], side: 'Out', opp: 'R', end: { S: 'Base', F: BACK } }),
  EscapeDoubleArmBarScrap: R('escape', 'high bridge that throws the opponent off, sit up on both hands, scramble for the top', { also: ['bridge', 'sitout'], posture: BACK,
    supports: ['FootL', 'FootR', 'Head'], free: ['HipL', 'HipR', 'Neck'], opp: 'R', end: { S: 'Base', F: 'Base' } }),
  // ---- out of the cradles (held on the back with a knee locked to the head, the holder across from A's right)
  EscapeFarCradle: R('escape', 'bridge on the free foot, hand on the lock, kick the trapped leg straight, turn the hips down away from the opponent', { also: ['bridge', 'turnout'], posture: BACK,
    supports: ['FootL', 'Shoulders'], free: ['ArmL', 'ArmR', 'LegR', 'HipL', 'HipR'], side: 'Out', opp: 'R', end: { S: 'Base', F: BACK } }),
  EscapeFarCradleScrap: R('escape', 'kick the trapped leg straight, sit up on the free hand, scramble for the top', { also: ['bridge', 'sitout'], posture: BACK, supports: ['FootL', 'Shoulders'],
    free: ['ArmL', 'ArmR', 'LegR', 'HipL', 'HipR'], opp: 'R', end: { S: 'Base', F: 'Base' } }),
  EscapeNearCradle: R('escape', 'bridge, hand on the lock, scoot away, kick the trapped leg straight, turn away over the far shoulder', { also: ['bridge', 'turnout'], posture: BACK,
    supports: ['FootR', 'Shoulders', 'Head'], free: ['ArmL', 'LegL', 'HipL', 'HipR', 'ShoulderL'], side: 'Out', opp: 'R', end: { S: 'Base', F: BACK } }),
  EscapeNearCradleScrap: R('escape', 'kick the trapped leg straight, sit up, scramble for the top', { also: ['bridge', 'sitout'], posture: BACK, supports: ['FootR', 'Shoulders'],
    free: ['ArmL', 'ArmR', 'LegL', 'HipL', 'HipR'], opp: 'R', end: { S: 'Base', F: 'Base' } }),
  // ---- out of the tilt (across the opponent's lap on the left shoulder, chest up; the opponent sits behind)
  EscapeTilt: R('escape', 'free hand on the grip, rip the wrist free and post it, kick out of the thigh hook, turn the hips down', { also: ['turnout'], posture: [BACK, 'SideLying'],
    supports: ['FootL', 'FootR', 'Shoulders'], free: ['ArmR', 'LegR', 'HipL', 'HipR'], side: 'Out', opp: 'Behind', end: { S: 'Base', F: BACK } }),
  EscapeTiltScrap: R('escape', 'rip the wrist free, sit out off the lap on the freed hand, scramble for the top', { also: ['sitout'], posture: [BACK, 'SideLying'], supports: ['FootL', 'FootR', 'Shoulders'],
    free: ['ArmL', 'ArmR', 'HipL', 'HipR'], opp: 'Behind', end: { S: 'Base', F: 'Base' } }),
  NearPinEscapeTilt: R('reversal', 'sit up turned in, drag the reaching arm across, come up behind', { also: ['sitout', 'turnin'], posture: [BACK, 'SideLying'], supports: ['FootL', 'FootR', 'Shoulders'],
    free: ['ArmL', 'ArmR', 'HipL', 'HipR'], side: 'In', opp: 'Behind', end: { S: 'Base', F: 'Base' } }),
  // ---- out of the Peterson and the hip over holds (held on the back, the holder on A's right)
  EscapePeterson: R('escape', 'plant the free foot, bridge, work the trapped wrist to the ribs, kick the hooked leg long, turn away to the base', { also: ['bridge', 'turnout'], posture: BACK,
    supports: ['FootR', 'Shoulders'], free: ['ArmL', 'LegL', 'HipL', 'HipR', 'ShoulderL'], side: 'Out', opp: 'R', end: { S: 'Base', F: BACK } }),
  EscapePetersonScrap: R('escape', 'rip the wrist out, sit up into the opponent, scramble for the top', { also: ['bridge', 'sitout', 'turnin'], posture: BACK, supports: ['FootR', 'Shoulders'],
    free: ['ArmL', 'ArmR', 'LegL', 'HipL', 'HipR'], side: 'In', opp: 'R', end: { S: 'Base', F: 'Base' } }),
  NearPinEscapePeterson: R('reversal', 'turn in under the opponent as he sits up, wrap the waist, heist the leg under and come up behind', { also: ['bridge', 'turnin'], posture: BACK,
    supports: ['FootR', 'Shoulders'], free: ['ArmL', 'ArmR', 'LegL', 'HipL', 'HipR'], side: 'In', opp: 'R', end: { S: 'Base', F: 'Base' } }),
  EscapeHipOver: R('escape', 'feet in, push the head away, bridge, slide the arm out of the whizzer, turn away to hands and knees', { also: ['bridge', 'turnout'], posture: BACK,
    supports: ['FootL', 'FootR', 'Shoulders'], free: ['ArmL', 'HipL', 'HipR', 'ShoulderL'], side: 'Out', opp: 'R', end: { S: 'Base', F: BACK } }),
  EscapeHipOverScrap: R('escape', 'bridge, hip-escape out from under, sit up, scramble for the top', { also: ['bridge', 'sitout', 'turnin'], posture: BACK, supports: ['FootL', 'FootR', 'Shoulders'],
    free: ['ArmL', 'ArmR', 'HipL', 'HipR'], side: 'In', opp: 'R', end: { S: 'Base', F: 'Base' } }),
  NearPinEscapeHipOver: R('reversal', 'underhook the back as the whizzer slips, sit up turning in, throw the opponent past the hip and come up behind', { also: ['bridge', 'sitout', 'turnin'], posture: BACK,
    supports: ['FootL', 'FootR', 'Shoulders'], free: ['ArmL', 'ArmR', 'HipL', 'HipR'], side: 'In', opp: 'R', end: { S: 'Base', F: 'Base' } }),
  // ---- out of the spladle (on the upper back, the holder curled round the hips)
  EscapeSpladle: R('escape', 'post the hands by the head, pull the knees to the chest, back roll over the shoulder onto the knees', { posture: BACK, supports: ['HandL', 'HandR', 'Shoulders'],
    free: ['ArmL', 'ArmR', 'LegL', 'LegR', 'Neck'], opp: 'Front', end: { S: 'Base', F: BACK } }),
  EscapeSpladleScrap: R('escape', 'back roll over the shoulder, scramble for the top', { posture: BACK, supports: ['HandL', 'HandR', 'Shoulders'], free: ['ArmL', 'ArmR', 'LegL', 'LegR', 'Neck'],
    opp: 'Front', end: { S: 'Base', F: 'Base' } }),
  // ---- out of the leg rides (flat on the stomach, the rider on top)
  EscapeLegs: R('escape', 'elbows under, arch, drive both legs straight out of the hooks, build the base', { posture: 'BellyDown', supports: ['ElbowL', 'ElbowR'], free: ['LegL', 'LegR', 'HipL', 'HipR'],
    opp: 'Above', end: { S: 'Base', F: 'BellyDown' } }),
  EscapeALeg: R('escape', 'shift to the hip, kick one leg straight out of its hook, knee under, build the base', { posture: 'BellyDown', supports: ['HandL', 'HandR', 'ElbowL', 'ElbowR'],
    free: ['LegR', 'HipL', 'HipR'], opp: 'Above', end: { C: 'Base' } }),
  EscapeSideLegs: R('escape', 'hands under the shoulders, kick the laced leg straight out of the figure-four, knees under, build the base', { posture: 'BellyDown', supports: ['HandL', 'HandR'],
    free: ['LegR', 'HipL', 'HipR'], opp: 'Above', end: { S: 'Base', F: 'BellyDown' } }),
  EscapeALegSide: R('escape', 'post the far hand, climb onto the free knee, stretch the figure-four open, build the base', { posture: 'BellyDown', supports: ['HandL', 'KneeL'], free: ['LegL', 'HipL', 'HipR'],
    opp: 'Above', end: { C: 'Base' } }),
};
// the escapes of the pins are those of their holds, started on the pin (moves/br_holdfall)
for (const [pin, hold] of [['EscapeFarCradlePin', 'EscapeFarCradle'], ['EscapeFarCradlePinScrap', 'EscapeFarCradleScrap'], ['EscapeNearCradlePin', 'EscapeNearCradle'],
  ['EscapeNearCradlePinScrap', 'EscapeNearCradleScrap'], ['EscapeTiltPin', 'EscapeTilt'], ['EscapeTiltPinScrap', 'EscapeTiltScrap']]) RESPONSE_ID[pin] = { ...RESPONSE_ID[hold], posture: BACK };

const swapLR = s => (/L$/.test(s) ? s.slice(0, -1) + 'R' : /R$/.test(s) ? s.slice(0, -1) + 'L' : s);
const order = (list, vocab) => vocab.filter(x => list.includes(x));
// A spec that starts with the roles exchanged ("(A bottom)", "(A held)") is a response of the wrestler underneath or held.
export const isResponseStart = from => /\(A (bottom|held)\)/i.test(String(from || ''));
// The grips on a frame of a clip: who holds what, in the bones of the rig. A clip records a grip as contacts on its keys.
// The first frame is reliable: every clip starts exactly on its position with the grips set. The last frame is not (a
// clip that settles into a position often has its last grip keys before the end), so the grips at the end of a clip
// are those of the position it ends on, taken from the first frame of the clips that start there (positionGrips).
const contactOf = k => ({ by: k.character, effector: k.effector, on: k.targetCharacter || 'mat', bone: k.targetBone || null, type: k.type });
function contactsAt(v, first) {
  const last = (v.frames || 1) - 1, out = [], seen = new Set();
  for (const k of v.contacts || []) {
    if (first ? k.startFrame > 0 : k.endFrame + (k.easeOutFrames || 0) / 2 < last) continue;
    const c = contactOf(k), key = JSON.stringify(c);
    if (!seen.has(key)) { seen.add(key); out.push(c); }
  }
  return out;
}
// A position as a clip starts or ends on it: the position, whether the performer is underneath or held there, whether
// it is the mirror image (a mirrored clip, or "(mirror image)" in the text of an authored one), and the sex.
const posKey = (text, mirrored, sex) => {
  const t = String(text || '');
  return `${basePos(t)}|${/\(A (bottom|held)/i.test(t)}|${/\(mirror image\)/i.test(t) !== !!mirrored}|${sex}`;
};
// positionGrips(recs): key -> the grips most clips have on their first frame when they start on that position
function positionGrips(recs) {
  const votes = new Map(), out = new Map();
  for (const r of recs) for (const [sex, v] of Object.entries((r && r.sexes) || {})) {
    if (!r.from) continue;
    const key = posKey(r.from, r.mirrored, sex), text = JSON.stringify(contactsAt(v, true));
    if (!votes.has(key)) votes.set(key, new Map());
    votes.get(key).set(text, (votes.get(key).get(text) || 0) + 1);
  }
  for (const [key, m] of votes) out.set(key, JSON.parse([...m].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0]));
  return out;
}

// rec: an entry record; v: its record of one sex; grips: positionGrips of the library (optional)
export function responseOf(rec, v, sex = null, grips = null) {
  const t = RESPONSE_ID[rec.technique];
  if (!t) return null;
  const tag = rec.kind === 'success' ? 'S' : rec.kind === 'defense' ? 'F' : 'C', m = !!rec.mirrored, lr = list => order(m ? list.map(swapLR) : list, [...SUPPORT, ...LIMB]);
  const from = basePos(rec.from), to = basePos(rec.endsOn), hold = HOLD_OF_POS[from] || null, endHold = HOLD_OF_POS[to] || null;
  const held = /\(A (bottom|held)/i.test(String(rec.endsOn || ''));      // the performer still underneath or held at the end
  // the restraint of the start is cleared when the clip ends anywhere else than under that restraint
  const cleared = !(held && endHold === hold);
  const atEnd = grips && grips.get(posKey(rec.endsOn, rec.mirrored, sex));
  return {
    class: t.class, also: t.also, route: t.route,
    posture: t.posture, supports: lr(t.supports), free: lr(t.free), side: t.side,
    opponentSide: m ? swapLR(t.opp) : t.opp,
    hold: { compatible: hold ? [hold] : [], requires: t.requires, clears: hold ? [hold] : [], blockedBy: t.blockedBy },
    start: { position: rec.from || null, contacts: contactsAt(v, true) },
    end: { position: rec.endsOn || null, posture: (t.end || {})[tag] || null, onTop: STANDING.has(to) ? null : held ? 'B' : 'A', holdCleared: cleared,
      contacts: atEnd || contactsAt(v, false), contactsFrom: atEnd ? 'position' : 'clip' },
  };
}

// ---------------------------------------------------------------- merge
// recs: every entry record of the library that has a spec. Returns apply(rec): sets sexes.<Sex>.legal and .response on
// the record (response only where the table has the technique), and `missing`: specs that start with the roles
// exchanged but have no response data yet.
export function clipMeta(recs) {
  const main = new Map(), missing = new Set(), grips = positionGrips(recs);
  for (const r of recs) {
    if (!r || !r.technique || (r.kind !== 'success' && r.kind !== 'single')) continue;
    const k = `${r.technique}|${!!r.mirrored}`;
    if (!main.has(k)) main.set(k, r);
  }
  return {
    missing, grips,
    apply(rec) {
      if (!rec || !rec.technique || !rec.sexes) return rec;
      const srec = main.get(`${rec.technique}|${!!rec.mirrored}`) || rec;
      if (isResponseStart(rec.from) && !RESPONSE_ID[rec.technique]) missing.add(rec.technique);
      for (const [sex, v] of Object.entries(rec.sexes)) {
        v.legal = legalOf(rec, v, (srec.sexes || {})[sex] || v, srec);
        const resp = responseOf(rec, v, sex, grips);
        if (resp) v.response = resp; else delete v.response;
      }
      return rec;
    },
  };
}
