// The animation branch (Animation_Branch.png, corrected version of 2026-11-29) as data, and the clip that serves each entry.
//
//   series   a folder of Branch/. `children` are series that the PNG nests inside another series.
//   entry    { label, next, spec, tag, side }
//              label  the text of the PNG without the parenthesis
//              next   the parenthesis: where the game goes after the clip ('' when the PNG gives none)
//              spec   id of the spec in moves/<family>/<id>.mjs
//              tag    'S' follow-through, 'F' defense, 'C' a single clip
//              side   'L' | 'R' | '' : the side named by the entry. A sided spec is written right-handed;
//                     'L' is its mirror image. '' on a sided spec takes the authored (right) clip.
//              png    the PNG text when the folder name corrects it
//              extra  true: not an entry of the PNG; an existing clip that belongs to this series
//              children  entries that the PNG nests under this entry
//   links    series that the PNG lists inside this series (no clip of their own)
const e = (label, next, spec, tag, side = '', x = {}) => ({ label, next, spec, tag, side, ...x });
const S = 'S', F = 'F', C = 'C';
const TD = 'Top / Down', NP = 'Near-Pin', NEU = 'Neutral', STALE = 'Stalemate', REV = 'Reversal Series', PIN = 'Pin Series';
const lr = fn => [...fn('Left', 'L'), ...fn('Right', 'R')];
// The four outcomes of an escape from a hold (Fail, Success, Scrap Fail, Scrap Success).
const esc4 = (name, spec, side = '') => [
  e(`Escape ${name} Fail`, NP, spec, F, side),
  e(`Escape ${name} Success`, REV, spec, S, side),
  e(`Escape ${name} Scrap Fail`, TD, spec + 'Scrap', F, side),
  e(`Escape ${name} Scrap Success`, TD, spec + 'Scrap', S, side),
];
// The escapes of a hold that has a ladder of its own, wired like the Peterson escapes (2026-12-04, the arm-bar holds): Fail
// back to the ladder (Near-Pin: the following rung of the hold), Success to Top / Down (the escaper has built to the base,
// the holder stays on top), the scrambles as in esc4.
const escHold = (name, spec, side = '') => [
  e(`Escape ${name} Fail`, NP, spec, F, side),
  e(`Escape ${name} Success`, TD, spec, S, side),
  e(`Escape ${name} Scrap Fail`, TD, spec + 'Scrap', F, side),
  e(`Escape ${name} Scrap Success`, TD, spec + 'Scrap', S, side),
];
// Existing clips that belong to a series although the PNG does not list them (tie-ups and the like).
const extra = (name, spec, sided) => (sided
  ? lr((W, s) => [e(`${name} ${W} Success`, '', spec, S, s, { extra: true }), e(`${name} ${W} Fail`, '', spec, F, s, { extra: true })])
  : [e(`${name} Success`, '', spec, S, '', { extra: true }), e(`${name} Fail`, '', spec, F, '', { extra: true })]);
const drive = (spec, s) => [e('Drive Opponent Fail', STALE, spec, F, s), e('Drive Opponent Success', NP, spec, S, s)];
// The far arm bar turn (2026-12-04, Mr Shabazz: "Create a new far-side arm bar turn from both Folkstyle Top / Down and Par
// Terre"; not in the PNG), both sides, in the Pin and the Par Terre Series: Success ends on ARMBAR_FAR (Left: its mirror
// image) and leads to the hop-over of the Far Arm Bar Series that starts there; the late Fail ends in NEUTRAL (B stands up).
const farBar = spec => lr((W, s) => [
  e(`${W} Far Arm Bar Fail`, NEU, spec, F, s, { extra: true }),
  e(`${W} Far Arm Bar Success`, s === 'R' ? 'Far Arm Bar Hop Over' : 'Far Arm Bar Hop Over (mirror image)', spec, S, s, { extra: true }),
]);

export const TREE = [
  {
    series: 'Match Flow', note: 'The flow around the wrestling: Warmup, the starting line, Neutral, breaks and the result.',
    links: ['Single Leg Series', 'Double Leg Series', 'Elbow Tie Series', 'Inside Tie Series', 'Russian Series Two on One Series', 'Double Underhook Series',
      'Pummeling Series', 'Wrist Tie Series', 'Collar Tie Series', 'Snap-Down Series', 'Greco Series'],
    entries: [
      e('Warmup', 'To_The_Starting_Line', 'Warmup', C),
      e('To_The_Starting_Line (whistle)', NEU, 'StartNeutral', C),
      // The Top / Down starts end with the 1 s set (TODO.md 2.3): motionless on the position, the whistle at the end
      // (the *Set specs, 2026-12-01; the starts without the set are under "Not in the branch").
      e('To_The_Starting_Line (Top / Down) (whistle)', TD, 'StartTopDown_BBottom_TopFromLeftSet', C, '', { children: [
        e('A bottom, top from the left', TD, 'StartTopDown_ABottom_TopFromLeftSet', C, '', { extra: true }),
        e('A bottom, top from the right', TD, 'StartTopDown_ABottom_TopFromRightSet', C, '', { extra: true }),
        e('B bottom, top from the right', TD, 'StartTopDown_BBottom_TopFromRightSet', C, '', { extra: true }),
      ] }),
      // The ordered par terre start of freestyle and Greco-Roman (UWW Article 44; Mr Shabazz, 2026-12-06: "no proper Par
      // Terre position start"; not in the PNG): from the line the bottom wrestler lies on the stomach at the centre, the
      // top wrestler kneels at his side with both hands on the back, the set, the whistle, then the top wrestler covers
      // the hips. Ends on PARTERRE (S_PARTERRE); the starts from the right end on its mirror image (S_PARTERRE_Mirror).
      // The game plays the tail of the B-bottom starts after a Greco-Roman passivity (src_branch.py BrStart, src_rules.py).
      e('To_The_Starting_Line (Par Terre) (whistle)', 'Par Terre Series', 'StartParTerre_BBottom_TopFromLeft', C, '', { extra: true, children: [
        e('A bottom, top from the left', 'Par Terre Series', 'StartParTerre_ABottom_TopFromLeft', C, '', { extra: true }),
        e('A bottom, top from the right', 'Par Terre Series', 'StartParTerre_ABottom_TopFromRight', C, '', { extra: true }),
        e('B bottom, top from the right', 'Par Terre Series', 'StartParTerre_BBottom_TopFromRight', C, '', { extra: true }),
      ] }),
      // The rest in par terre of freestyle and Greco-Roman (2026-12-06; not in the PNG): from the referee's position into the PARTERRE
      // loop, the top wrestler covering the hips; the game plays it when a UWW match comes to rest on TOP (moves/parterre/CoverHipsRest.mjs;
      // a flow clip, lib_meta.FLOW_SLOTS)
      e('Par Terre rest (from the referee\'s position)', 'Par Terre Series', 'CoverHipsRest', C, '', { extra: true }),
      // the neutral loop is the left-lead stance cue since 2026-12-03 (TODO.md 2.6; NeutralIdleMovement is outside the branch)
      e('Neutral (idle movement)', '', 'StanceLeftLeadUpright', C),
      e('Idle / Closing', NEU, 'IdleClosing', C),
      e('Out of Bounds', 'To_The_Starting_Line', 'OutOfBounds', C),
      e('Clock Expires', 'To_The_Starting_Line_Done / To_The_Starting_Line', 'ClockExpires', C),
      e('Stalemate', 'To_The_Starting_Line_Done / To_The_Starting_Line', 'Stalemate', C, '', { children: [
        e('On the mat', 'To_The_Starting_Line', 'StalemateMat', C, '', { extra: true }),
      ] }),
      // Looping ties (2026-12-01): the clip ends on its first frame and plays again until the first valid input (the PvP
      // tie of TODO.md 2.4). The labels avoid the word Stalemate, which winnerOf (tools/branch.mjs) treats specially.
      e('Tie Loop Top-Down', TD, 'StalemateLoopTopDown', C, '', { extra: true }),
      e('Tie Loop Neutral', NEU, 'StalemateLoopNeutral', C, '', { extra: true }),
      e('F (Pinfall)', 'To_The_Starting_Line_Done', 'Pinfall', C),
      e('TF (Tech Fall)', 'To_The_Starting_Line_Done', 'TechFall', C),
      e('To_The_Starting_Line_Done', 'Winner Fail / Winner Success / Winner Tournament Success', 'ToTheStartingLineDone', C),
      e('Winner Fail', '', 'WinnerFail', C),
      e('Winner Success', '', 'WinnerSuccess', C),
      e('Winner Tournament Success', '', 'WinnerTournamentSuccess', C),
    ],
    // Neutral cues (TODO.md 2.6, approved 2026-12-03): one wrestler each, in place like the game's L_ clips; the game
    // plays them from each wrestler's movement input, and the entries from neutral are chosen from what they show.
    children: [{
      series: 'Neutral cues', note: 'What a wrestler shows in the neutral stance: the cues from which the entries from neutral are chosen (TODO.md 2.6). One wrestler each, played in place with the root static, like the L_ clips of the game.',
      entries: [
        ...['LeftLeadUpright', 'LeftLeadLow', 'RightLeadUpright', 'RightLeadLow', 'SquareUpright', 'SquareLow'].map(k => e(`Stance ${k.replace(/([A-Z])/g, ' $1').trim()}`, '', `Stance${k}`, C, '', { extra: true })),
        ...[['Left', 'Right'], ['Right', 'Left'], ['Square', 'Left'], ['Square', 'Right'], ['Left', 'Square'], ['Right', 'Square']].map(([a, b]) =>
          e(`Change ${a} to ${b}`, '', a === 'Left' && b === 'Right' ? 'SwitchLeftToRight' : a === 'Right' && b === 'Left' ? 'SwitchRightToLeft' : `${a}To${b}`, C, '', { extra: true })),
        ...['GuardHigh', 'GuardLow', 'ReachLowL', 'ReachLowR', 'ReachHighL', 'ReachHighR'].map(k => e(`Hands ${k.replace(/([A-Z])/g, ' $1').trim()}`, '', `Hands${k}`, C, '', { extra: true })),
        ...['RightLead', 'Square'].flatMap(st => ['F', 'B', 'L', 'R'].map(d => e(`Step ${st.replace(/([A-Z])/g, ' $1').trim()} ${d}`, '', `Step${st}${d}`, C, '', { extra: true }))),
        // the steps in the low stances (2026-12-04)
        ...['LeftLeadLow', 'RightLeadLow', 'SquareLow'].flatMap(st => ['F', 'B', 'L', 'R'].map(d => e(`Step ${st.replace(/([A-Z])/g, ' $1').trim()} ${d}`, '', `Step${st}${d}`, C, '', { extra: true }))),
      ],
    }, {
      // Position idles of the library (2026-12-04): positions that clips end on and the game has no idle for
      series: 'Position idles', note: 'Idles of the positions that clips end on and the game has no idle for (those the game has are under Game originals / Position idles): 1.2 s loops, one breath.',
      entries: [
        e('PARTERRE', '', 'PARTERRE', C, '', { extra: true }),
        e('TOP_RIGHT_SIDE', '', 'TOP_RIGHT_SIDE', C, '', { extra: true }),
      ],
    }],
  },
  {
    series: 'Mat Return Series',
    entries: [
      e('Cross-Throat Success', NP, 'CrossThroatPinfall', S, ''),
      e('Cross-Throat Fail', TD, 'CrossThroatPinfall', F, ''),
      ...lr((W, s) => [
        e(`${W} Standing Peterson Fail`, NEU, 'StandingPeterson', F, s),
        e(`${W} Standing Peterson Success`, NP, 'StandingPeterson', S, s),     // ends in NEARFALL: the near-fall ladder (2026-12-01)
      ]),
      e('Sprawl - Downblock - Single-leg Fail', NEU, 'SingleLegShot', F),
      e('Single-leg Success', TD, 'SingleLegShot', S),
      e('Double-leg Success', TD, 'DoubleLegShot', S),
      e('Sprawl - Downblock - Double-leg Fail', NEU, 'DoubleLegShot', F),
      ...lr((W, s) => [
        e(`Back Heel Trip ${W} Fail`, NEU, 'BackHeelTrip', F, s),
        e(`Back Heel Trip ${W} Success`, TD, 'BackHeelTrip', S, s),
        e(`Back Heel Trip ${W} Scrap`, TD, 'BackHeelTripScrap', C, s),
      ]),
    ],
  },
  {
    // The near-fall ladder (proposed 2026-12-01, TODO.md 2.5; not in the PNG): every rung starts and ends on NEARFALL and adds criteria time, so the
    // points equal what the player saw: 2.5 s (2 points), +1 s (3), +1 s (4), then the fall. Each rung is one clip with
    // both response windows open from its first frame to its settle; a response by the bottom wrestler leads to an
    // escape (Neck Bridge, Turn in, Turn out, the escapes below), otherwise the clip goes on to its `next`.
    series: 'Near-Pin',
    note: 'The near-fall ladder: Near Fall 2 Points, Near Fall 3 Points, Near Fall 4 Points, then F (Pinfall). Each rung starts and ends on NEARFALL; both response windows are open until the settle (the last 0.5 s, both shoulders down). A failed escape returns to the ladder. The Peterson and the hip over hold have ladders of their own (Left / Right ... Near Fall 2 Points to ... Fall), entered from Peterson and Hip Over Success of the Top / Down series; so do the arm bar and the double arm bar holds (2026-12-04), entered from Arm Bar and Double Arm Bar Success of the Pin Series, and the spladle hold (2026-12-04), entered from Spladle Success of the Left / Right Legs In Series.',
    entries: [
      e('Near Fall 2 Points', 'Near Fall 3 Points', 'NearFall2', C, '', { extra: true }),
      e('Near Fall 3 Points', 'Near Fall 4 Points', 'NearFall3', C, '', { extra: true }),
      e('Near Fall 4 Points', 'F (Pinfall)', 'NearFall4', C, '', { extra: true }),
      e('Neck Bridge Fail', NP, 'NeckBridge', F),
      e('Neck Bridge Success', TD, 'NeckBridge', S),
      e('Turn in Fail', NP, 'TurnIn', F),
      e('Turn in Success', TD, 'TurnIn', S),
      e('Turn out Fail', NP, 'TurnOut', F),
      e('Turn out Success', TD, 'TurnOut', S),
      e('TF (Tech Fall)', 'To_The_Starting_Line_Done', 'TechFall', C),
      e('F (Pinfall)', 'To_The_Starting_Line_Done', 'Pinfall', C),
      // The ladders of the Peterson and the hip over hold (moves/br_holdfall2, 2026-12-01): the same rungs from the hold's
      // own position (A holds, B on his back), entered from Peterson / Hip Over Success of the Top / Down series.
      ...lr((W, s) => [
        e(`${W} Peterson Near Fall 2 Points`, `${W} Peterson Near Fall 3 Points`, 'PetersonNearFall2', C, s, { extra: true }),
        e(`${W} Peterson Near Fall 3 Points`, `${W} Peterson Near Fall 4 Points`, 'PetersonNearFall3', C, s, { extra: true }),
        e(`${W} Peterson Near Fall 4 Points`, `${W} Peterson Fall`, 'PetersonNearFall4', C, s, { extra: true }),
        e(`${W} Peterson Fall`, 'To_The_Starting_Line_Done', 'PetersonFall', C, s, { extra: true }),
        e(`${W} Hip Over Near Fall 2 Points`, `${W} Hip Over Near Fall 3 Points`, 'HipOverNearFall2', C, s, { extra: true }),
        e(`${W} Hip Over Near Fall 3 Points`, `${W} Hip Over Near Fall 4 Points`, 'HipOverNearFall3', C, s, { extra: true }),
        e(`${W} Hip Over Near Fall 4 Points`, `${W} Hip Over Fall`, 'HipOverNearFall4', C, s, { extra: true }),
        e(`${W} Hip Over Fall`, 'To_The_Starting_Line_Done', 'HipOverFall', C, s, { extra: true }),
      ]),
      // The ladders of the arm-bar holds (moves/br_holdfall3, 2026-12-04), modelled on the Peterson ladder: the same rungs
      // from ARMBAR_NEAR (the near arm folded behind B's back) and ARMBAR_DOUBLE (both arms), entered from Arm Bar and
      // Double Arm Bar Success of the Pin Series (Arm Bar also of the Par Terre Series); the arm bar's ladder also from the
      // Far Arm Bar Hop Over (Left from the clip, Right from its mirror image; Far Arm Bar Series). Their escapes are the
      // Near Arm Bar and the Double Arm Bar Series.
      ...lr((W, s) => [
        e(`${W} Arm Bar Near Fall 2 Points`, `${W} Arm Bar Near Fall 3 Points`, 'ArmBarNearFall2', C, s, { extra: true }),
        e(`${W} Arm Bar Near Fall 3 Points`, `${W} Arm Bar Near Fall 4 Points`, 'ArmBarNearFall3', C, s, { extra: true }),
        e(`${W} Arm Bar Near Fall 4 Points`, `${W} Arm Bar Fall`, 'ArmBarNearFall4', C, s, { extra: true }),
        e(`${W} Arm Bar Fall`, 'To_The_Starting_Line_Done', 'ArmBarFall', C, s, { extra: true }),
        e(`${W} Double Arm Bar Near Fall 2 Points`, `${W} Double Arm Bar Near Fall 3 Points`, 'DoubleArmBarNearFall2', C, s, { extra: true }),
        e(`${W} Double Arm Bar Near Fall 3 Points`, `${W} Double Arm Bar Near Fall 4 Points`, 'DoubleArmBarNearFall3', C, s, { extra: true }),
        e(`${W} Double Arm Bar Near Fall 4 Points`, `${W} Double Arm Bar Fall`, 'DoubleArmBarNearFall4', C, s, { extra: true }),
        e(`${W} Double Arm Bar Fall`, 'To_The_Starting_Line_Done', 'DoubleArmBarFall', C, s, { extra: true }),
      ]),
      // The ladders of the cradles and the tilt (moves/br_holdfall, 2026-12-01). Each hold has its own pin pose
      // (CRADLE_PIN, CRADLE_PIN_FAR, TILT_PIN; the holds themselves never have both shoulders down): rung 2 goes from the
      // hold as the turn leaves it to the pin, rungs 3 and 4, the fall and the escapes (the hold's series) start on the pin.
      ...[['Far Cradle', 'FarCradle'], ['Near Cradle', 'NearCradle']].flatMap(([n, id]) => [
        e(`${n} Near Fall 2 Points`, `${n} Near Fall 3 Points`, `${id}NearFall2`, C, '', { extra: true }),
        e(`${n} Near Fall 3 Points`, `${n} Near Fall 4 Points`, `${id}NearFall3`, C, '', { extra: true }),
        e(`${n} Near Fall 4 Points`, `${n} Fall`, `${id}NearFall4`, C, '', { extra: true }),
        e(`${n} Fall`, 'To_The_Starting_Line_Done', `${id}Fall`, C, '', { extra: true }),
      ]),
      ...lr((W, s) => [
        e(`${W} Tilt Near Fall 2 Points`, `${W} Tilt Near Fall 3 Points`, 'TiltNearFall2', C, s, { extra: true }),
        e(`${W} Tilt Near Fall 3 Points`, `${W} Tilt Near Fall 4 Points`, 'TiltNearFall3', C, s, { extra: true }),
        e(`${W} Tilt Near Fall 4 Points`, `${W} Tilt Fall`, 'TiltNearFall4', C, s, { extra: true }),
        e(`${W} Tilt Fall`, 'To_The_Starting_Line_Done', 'TiltFall', C, s, { extra: true }),
      ]),
      // The ladder of the spladle hold (moves/br_spladle, 2026-12-04), modelled on the Peterson and the arm-bar ladders: the
      // same rungs from SPLADLE (B on the upper back, the far knee pulled toward his shoulder, the near leg laced), entered
      // from Spladle Success of the Left / Right Legs In Series. Its escapes are the Spladle Series.
      ...lr((W, s) => [
        e(`${W} Spladle Near Fall 2 Points`, `${W} Spladle Near Fall 3 Points`, 'SpladleNearFall2', C, s, { extra: true }),
        e(`${W} Spladle Near Fall 3 Points`, `${W} Spladle Near Fall 4 Points`, 'SpladleNearFall3', C, s, { extra: true }),
        e(`${W} Spladle Near Fall 4 Points`, `${W} Spladle Fall`, 'SpladleNearFall4', C, s, { extra: true }),
        e(`${W} Spladle Fall`, 'To_The_Starting_Line_Done', 'SpladleFall', C, s, { extra: true }),
      ]),
      // Build to the base after a near fall (2026-12-04, TODO.md 2.3 step 4: "The bottom wrestler builds to the base
      // automatically"): the holder lets the hold go and follows, the bottom wrestler turns off his back onto the stomach
      // and builds to hands and knees; the pair ends on TOP (Top / Down). One clip per hold, starting where its rungs end
      // (moves/br_base). Nobody fights: no Success and no Fail. The spladle's is not finished (moves/br_base/_BuildToBaseSpladle.mjs).
      e('Build to Base', TD, 'BuildToBase', C, '', { extra: true }),
      ...lr((W, s) => [
        e(`${W} Peterson Build to Base`, TD, 'BuildToBasePeterson', C, s, { extra: true }),
        e(`${W} Hip Over Build to Base`, TD, 'BuildToBaseHipOver', C, s, { extra: true }),
        e(`${W} Arm Bar Build to Base`, TD, 'BuildToBaseArmBar', C, s, { extra: true }),
        e(`${W} Double Arm Bar Build to Base`, TD, 'BuildToBaseDoubleArmBar', C, s, { extra: true }),
        e(`${W} Tilt Build to Base`, TD, 'BuildToBaseTilt', C, s, { extra: true }),
      ]),
      e('Far Cradle Build to Base', TD, 'BuildToBaseFarCradle', C, '', { extra: true }),
      e('Near Cradle Build to Base', TD, 'BuildToBaseNearCradle', C, '', { extra: true }),
      // The escapes of the Near-Pin series. Peterson and Hip Over (2026-12-01): the escaper builds to the base and the
      // holder stays on top (EscapePeterson, EscapeHipOver): Success leads to Top / Down, Fail back to the ladder of the
      // hold (the following rung). The Tilt escapes keep the NearPinEscapeTilt clips; the scrap rows are unchanged.
      e('Escape Left Peterson Fail', NP, 'EscapePeterson', F, 'L'),
      e('Escape Left Peterson Success', TD, 'EscapePeterson', S, 'L'),
      e('Escape Left Peterson Scrap Fail', TD, 'EscapePetersonScrap', F, 'L'),
      e('Escape Left Peterson Scrap Success', TD, 'EscapePetersonScrap', S, 'L'),
      e('Escape Right Peterson Fail', NP, 'EscapePeterson', F, 'R'),
      e('Escape Right Peterson Success', TD, 'EscapePeterson', S, 'R'),
      e('Escape Right Peterson Scrap Fail', TD, 'EscapePetersonScrap', F, 'R'),
      e('Escape Right Peterson Scrap Success', TD, 'EscapePetersonScrap', S, 'R'),
      e('Escape Left Tilt Fail', '', 'NearPinEscapeTilt', F, 'L'),
      e('Escape Left Tilt Success', TD, 'NearPinEscapeTilt', S, 'L'),
      e('Escape Left Tilt Scrap Fail', TD, 'EscapeTiltScrap', F, 'L'),
      e('Escape Left Tilt Scrap Success', TD, 'EscapeTiltScrap', S, 'L'),
      e('Escape Right Tilt Fail', TD, 'NearPinEscapeTilt', F, 'R'),
      e('Escape Right Tilt Success', TD, 'NearPinEscapeTilt', S, 'R'),
      e('Escape Right Tilt Scrap Fail', TD, 'EscapeTiltScrap', F, 'R'),
      e('Escape Right Tilt Scrap Success', TD, 'EscapeTiltScrap', S, 'R'),
      // The PNG names the hip over escape without a side; it is split into the right (the PNG's entry) and the left one.
      e('Escape Left Hip Over Near-Pin Fail', NP, 'EscapeHipOver', F, 'L', { extra: true }),
      e('Escape Left Hip Over Near-Pin Success', TD, 'EscapeHipOver', S, 'L', { extra: true }),
      e('Escape Right Hip Over Near-Pin Fail', NP, 'EscapeHipOver', F, 'R', { png: 'Escape Hip Over Near-Pin Fail' }),
      e('Escape Right Hip Over Near-Pin Success', TD, 'EscapeHipOver', S, 'R', { png: 'Escape Hip Over Near-Pin Success' }),
      e('Escape Hip Over Near-Pin Scrap Success', TD, 'EscapeHipOverScrap', S),
    ],
  },
  {
    series: 'Reversal Series',
    entries: [
      e('Reversal Success', TD, 'Reversal', S),
      e('Reversal Fail', '', 'Reversal', F, '', { children: [
        e('Escape Fail', TD, 'StandupEscape', F),
        e('Escape Success', NEU, 'StandupEscape', S),
      ] }),
    ],
  },
  {
    series: 'Leg Lace Success',
    entries: [
      e('Leg Lace Hold Fail', 'Top / Bottom', 'AnkleLace', F),
      e('Leg Lace Success', 'Leg Lace Success', 'AnkleLace', S),
      e('TF (Tech Fall)', 'To_The_Starting_Line_Done', 'TechFallLace', C),
    ],
  },
  {
    // The Pin Series is now the entry to Near-Pin, with no response window between them (merge decided 2026-12-01,
    // TODO.md 2.3): a successful turn goes straight on to the near-fall ladder, and breaking the opponent's base is no
    // longer required. Turk Success (its clip ends in NEARFALL) leads to the near-fall ladder, Far / Near Cradle and Tilt
    // Success to the ladder of their hold; here and in the Par Terre Series. Arm Bar and Double Arm Bar Success end in
    // their hold with the barred arm (arms) still behind B's back and lead to its ladder (2026-12-04; before, Arm Bar
    // ended in NEARFALL with the arm out from under B).
    series: 'Pin Series',
    note: 'The entry to Near-Pin (merged 2026-12-01): a successful turn goes straight on to the near-fall ladder, with no response window between them.',
    entries: [
      // The turns are the late versions (2026-12-01): setup and Success are those of the base spec, the Fail is a late turn
      // that the opponent punishes (cradles, tilt, Turk: B ends on top; arm bars: B stands up and escapes). Each Success
      // leads to the ladder of its hold. The double arm bar (not in the PNG) joined the series on 2026-12-04, and so did the
      // far arm bar (FarArmBarLate, from the referee's position; Left and Right), whose Success leads to the Far Arm Bar Series.
      e('Arm Bar Fail', NEU, 'ArmBarLate', F),
      e('Arm Bar Success', 'Right Arm Bar Near Fall 2 Points', 'ArmBarLate', S),
      e('Double Arm Bar Fail', NEU, 'DoubleArmBarLate', F, '', { extra: true }),
      e('Double Arm Bar Success', 'Right Double Arm Bar Near Fall 2 Points', 'DoubleArmBarLate', S, '', { extra: true }),
      ...farBar('FarArmBarLate'),
      e('Far Cradle Fail', TD, 'FarsideCradleLate', F),
      e('Far Cradle Success', 'Far Cradle Near Fall 2 Points', 'FarsideCradleLate', S),
      e('Near Cradle Fail', TD, 'NearsideCradleLate', F),
      e('Near Cradle Success', 'Near Cradle Near Fall 2 Points', 'NearsideCradleLate', S),
      e('Left Tilt Fail', TD, 'TiltLate', F, 'L'),
      e('Left Tilt Success', 'Left Tilt Near Fall 2 Points', 'TiltLate', S, 'L'),
      ...lr((W, s) => [e(`Turk ${W} Fail`, TD, 'TurkLate', F, s), e(`Turk ${W} Success`, NP, 'TurkLate', S, s)]),
      e('Breakdown/Fail', '', 'ArmChopBreakdown', F),
      e('Clock Expires', 'To_The_Starting_Line_Done / To_The_Starting_Line', 'ClockExpiresTopDown', C),
      e('Breakdown/Success', PIN, 'ArmChopBreakdown', S),
      e('Legs-in Bar Arm Fail', '', 'LegsInBarArm', F),
      e('Legs-in Bar Arm Success', NP, 'LegsInBarArm', S),
      e('Legs-in to Double Bar Arm Fail', 'Legs Series', 'LegsInDoubleBarArm', F),
      e('Legs-in to Double Bar Arm Success', NP, 'LegsInDoubleBarArm', S),
    ],
  },
  {
    series: 'Knee Drop Series',
    entries: lr((W, s) => [e(`Knee Drop Single ${W} Fail`, NEU, 'KneeDropSingle', F, s), e(`Knee Drop Single ${W} Success`, TD, 'KneeDropSingle', S, s)]),
  },
  {
    series: 'Single Leg Series', links: ['Snatch Series'],
    entries: [
      ...lr((W, s) => [e(`Knee Tap ${W} Fail`, NEU, 'KneeTap', F, s), e(`Knee Tap ${W} Success`, TD, 'KneeTap', S, s)]),
      ...lr((W, s) => [e(`Low Single ${W} Fail`, NEU, 'LowSingle', F, s), e(`Low Single ${W} Success`, TD, 'LowSingle', S, s)]),
    ],
  },
  {
    series: 'Double Leg Series',
    entries: [
      e('Blast Double Fail', NEU, 'BlastDouble', F),
      e('Blast Double Success', TD, 'BlastDouble', S),
      e('Blast Double Scrap Fail', TD, 'BlastDoubleScrap', F),
      e('Blast Double Scrap Success', TD, 'BlastDoubleScrap', S),
      e('Blast Double Scrap Stalemate', NEU, 'BlastDoubleScrapStalemate', C),
    ],
  },
  {
    series: 'Gut Wrench Series',
    // Fail and Success both lead to Top / Down, so the label says who wins: in the Fail the opponent takes advantage
    // of a sloppy wrench and ends on top (the *Fail specs). The defenses of the first set, in which the attacker stays
    // on top, are under "Not in the branch".
    entries: [['High Gut', 'HighGut', 'HighGutFail'], ['Mid Gut', 'MidGut', 'MidGutFail'], ['Low Gut', 'LowGutWrench', 'LowGutFail']].flatMap(([n, spec, fail]) =>
      lr((W, s) => [e(`${n} ${W} Fail`, TD, fail, C, s), e(`${n} ${W} Success`, TD, spec, S, s)])),
  },
  // The escapes of the cradles and the tilt start on the pin of their ladder (moves/br_holdfall, 2026-12-01): a response
  // in a rung leads here; Success ends on the base, Fail back on the pin (the following rung).
  { series: 'Far Cradle Series', entries: esc4('Far Cradle', 'EscapeFarCradlePin') },
  { series: 'Near Cradle Series', entries: esc4('Near Cradle', 'EscapeNearCradlePin') },
  // The escapes of the arm-bar holds start on the hold of their ladder (2026-12-04): a response in a rung of the arm bar's or
  // the double arm bar's ladder leads here; Success ends on the base (Top / Down), Fail back in the hold (the following
  // rung).
  // The Far Arm Bar Series (2026-12-04, Mr Shabazz: A can "hop over to the near-side during the hold, and then play out the
  // near arm bar series"): the hold has no ladder of its own; A hops over B to the near side keeping the bar
  // (FarArmBarHopOver, a continuation clip like a rung: both response windows open until the hop, a response by B leads to
  // the escapes below), and the near arm bar's ladder plays out from there. The hop takes A to B's other side, so the clip
  // that starts on ARMBAR_FAR ends on the mirror image of ARMBAR_NEAR (the Left ladder); its mirror image starts on the
  // mirror image of ARMBAR_FAR and ends on ARMBAR_NEAR (the Right ladder). Escape Fail ends back in the far hold and leads
  // to the hop; Success and the scrambles as in the Near Arm Bar Series. The series is reached from Left / Right Far Arm Bar
  // Success of the Pin and the Par Terre Series (2026-12-04, the far arm bar turns FarArmBarLate and FarArmBarParTerreLate):
  // Right ends on ARMBAR_FAR and leads to the hop-over, Left on its mirror image and leads to the hop-over's mirror image.
  // The escapes from that mirror image are the "(mirror image)" rows (EscapeFarArmBar and its scramble mirrored, as in
  // Mirror images), whose Fail leads back to the hop-over's mirror image.
  { series: 'Near Arm Bar Series', note: 'The PNG reaches this series as "Arm Bar Series". The escapes of the arm bar\'s ladder (Left / Right Arm Bar Near Fall ... in Near-Pin).', entries: escHold('Near Arm Bar', 'EscapeNearArmBar') },
  { series: 'Far Arm Bar Series', note: 'A hops over B to the near side and keeps the bar (Far Arm Bar Hop Over), then the near arm bar\'s ladder plays out: the clip on ARMBAR_FAR leads to Left Arm Bar Near Fall 2 Points, its mirror image to Right Arm Bar Near Fall 2 Points. A response by B before the hop leads to the escapes; Escape Fail ends in the far hold and leads to the hop. Reached from Left / Right Far Arm Bar Success of the Pin and the Par Terre Series (2026-12-04): Right ends on ARMBAR_FAR and leads to Far Arm Bar Hop Over, Left on its mirror image and leads to Far Arm Bar Hop Over (mirror image), whose escapes are the (mirror image) rows.',
    entries: [
      e('Far Arm Bar Hop Over', 'Left Arm Bar Near Fall 2 Points', 'FarArmBarHopOver', C, 'R', { extra: true }),
      e('Far Arm Bar Hop Over (mirror image)', 'Right Arm Bar Near Fall 2 Points', 'FarArmBarHopOver', C, 'L', { extra: true }),
      ...escHold('Far Arm Bar', 'EscapeFarArmBar').map(en => (en.label === 'Escape Far Arm Bar Fail' ? { ...en, next: 'Far Arm Bar Hop Over' } : en)),
      // the escapes from the mirror image of the hold (after Left Far Arm Bar Success and the hop-over's mirror image)
      ...escHold('Far Arm Bar (mirror image)', 'EscapeFarArmBar', 'L').map(en => ({ ...en, extra: true, ...(en.label === 'Escape Far Arm Bar (mirror image) Fail' ? { next: 'Far Arm Bar Hop Over (mirror image)' } : {}) })),
    ] },
  { series: 'Double Arm Bar Series', note: 'The escapes of the double arm bar\'s ladder (Left / Right Double Arm Bar Near Fall ... in Near-Pin).', entries: escHold('Double Arm Bar', 'EscapeDoubleArmBar') },
  // The escapes of the spladle hold (moves/br_spladle, 2026-12-04; not in the PNG), wired like those of the arm-bar holds: a
  // response in a rung of the spladle's ladder leads here; Success ends on the base (Top / Down), Fail back in the hold (the
  // following rung); the scramble's Success ends on TOP turned 180 degrees (TOP_TURNED, the game turns the pair).
  { series: 'Spladle Series', note: 'Not in the PNG. The escapes of the spladle\'s ladder (Left / Right Spladle Near Fall ... in Near-Pin).', entries: [...escHold('Left Spladle', 'EscapeSpladle', 'L'), ...escHold('Right Spladle', 'EscapeSpladle', 'R')].map(en => ({ ...en, extra: true })) },
  { series: 'Left Peterson Series', entries: esc4('Left Peterson', 'EscapePeterson', 'L') },
  { series: 'Right Peterson Series', entries: esc4('Right Peterson', 'EscapePeterson', 'R') },
  { series: 'Left Hip Over Series', entries: esc4('Left Hip Over', 'EscapeHipOver', 'L') },
  { series: 'Right Hip Over Series', entries: esc4('Right Hip Over', 'EscapeHipOver', 'R') },
  { series: 'Left Tilt Series', entries: esc4('Left Tilt', 'EscapeTiltPin', 'L') },
  { series: 'Right Tilt Series', entries: esc4('Right Tilt', 'EscapeTiltPin', 'R') },
  {
    // Both turns of each legs ride lead to the near-fall ladder (Near-Pin), like the other turns (agreed 2026-12-04).
    // In the side rides they are SideLegsTurnSame (toward the legs) and SideLegsTurnAway (away from them); in the Legs
    // Series, LegsTurn and its mirror image. The *Pin versions (no exposure; the PNG sends Turn Right to the Pin Series)
    // are in Not in the branch.
    // The spladle (moves/cradles/Spladle.mjs, re-authored 2026-12-04; not in the PNG) starts on the side legs ride: B comes
    // up on his hands and the free foot, A takes the far thigh and rolls him forward over the shoulders into SPLADLE.
    // Success leads to the spladle's ladder; Fail (B sits down onto his base and clears the hook) to Top / Down
    // (TOP_RIGHT_SIDE, the referee's position from the rider's side). Left is the mirror image.
    series: 'Left Legs In Series', note: 'The PNG also calls it "Left Legs Series".',
    entries: [
      e('Left Legs-In Turn Left Fail', PIN, 'SideLegsTurnSame', F, 'L'),
      e('Left Legs-In Turn Left Success', NP, 'SideLegsTurnSame', S, 'L'),
      e('Escape Left Legs Fail', '', 'EscapeSideLegs', F, 'L'),
      e('Escape a Leg Success', TD, 'EscapeALegSide', C, 'L'),
      e('Escape Left Legs Success', REV, 'EscapeSideLegs', S, 'L'),
      e('Left Legs-In Turn Right Fail', PIN, 'SideLegsTurnAway', F, 'L'),
      e('Left Legs-In Turn Right Success', NP, 'SideLegsTurnAway', S, 'L'),
      e('Left Legs-In Spladle Fail', TD, 'Spladle', F, 'L', { extra: true }),
      e('Left Legs-In Spladle Success', 'Left Spladle Near Fall 2 Points', 'Spladle', S, 'L', { extra: true }),
    ],
  },
  {
    series: 'Legs Series',
    entries: [
      e('Legs-In Turn Left Fail', PIN, 'LegsTurn', F, 'L'),
      e('Legs-In Turn Left Success', NP, 'LegsTurn', S, 'L'),
      e('Legs-In Turn Right Fail', PIN, 'LegsTurn', F, 'R'),
      e('Legs-In Turn Right Success', NP, 'LegsTurn', S, 'R'),
      e('Escape Legs Fail', '', 'EscapeLegs', F),
      e('Escape a Leg Success', TD, 'EscapeALeg', C),
      e('Escape Legs Success', REV, 'EscapeLegs', S),
    ],
  },
  {
    series: 'Right Legs In Series', note: 'The PNG also calls it "Right Legs Series".',
    entries: [
      e('Right Legs-In Turn Left Fail', PIN, 'SideLegsTurnAway', F, 'R'),
      e('Right Legs-In Turn Left Success', NP, 'SideLegsTurnAway', S, 'R'),
      e('Escape Right Legs Fail', '', 'EscapeSideLegs', F, 'R'),
      e('Escape a Leg Success', TD, 'EscapeALegSide', C, 'R'),
      e('Escape Right Legs Success', REV, 'EscapeSideLegs', S, 'R'),
      e('Right Legs-In Turn Right Fail', PIN, 'SideLegsTurnSame', F, 'R'),
      e('Right Legs-In Turn Right Success', NP, 'SideLegsTurnSame', S, 'R'),
      e('Right Legs-In Spladle Fail', TD, 'Spladle', F, 'R', { extra: true }),
      e('Right Legs-In Spladle Success', 'Right Spladle Near Fall 2 Points', 'Spladle', S, 'R', { extra: true }),
    ],
  },
  {
    series: 'Top / Down', links: ['Par Terre Series'],
    entries: [
      e('Out of Bounds', 'To_The_Starting_Line (Top / Down)', 'OutOfBoundsTopDown', C),
      e('Breakdown/Fail', '', 'ArmChopBreakdown', F),
      e('Clock Expires', 'To_The_Starting_Line_Done / To_The_Starting_Line', 'ClockExpiresTopDown', C),
      e('Breakdown/Success', PIN, 'ArmChopBreakdown', S),
      e('Standup Fail', '', 'StandupEscape', F),
      e('Standup Success', '', 'StandupEscape', S),
      ...lr((W, s) => [e(`${W} Switch Fail`, '', 'Reversal', F, s), e(`${W} Switch Success`, '', 'Reversal', S, s)]),
      ...lr((W, s) => [e(`${W} Sit Roll Fail`, '', 'SitRoll', F, s), e(`${W} Sit Roll Success`, '', 'SitRoll', S, s)]),
      e('Granby Roll Fail', '', 'GranbyRoll', F),
      e('Granby Roll Success', NEU, 'GranbyRoll', S),
      e('Sit Out Fail', TD, 'SitOutTurn', F),
      e('Sit Out Success', 'Suck Back Series', 'SitOutTurn', S),
      // Peterson and Hip Over Success go straight on to the near-fall ladder of their hold (2026-12-01); the escape series
      // of these holds (esc4 below) are no longer reached
      ...lr((W, s) => [e(`${W} Peterson Fail`, '', 'Peterson', F, s), e(`${W} Peterson Success`, `${W} Peterson Near Fall 2 Points`, 'Peterson', S, s)]),
      ...lr((W, s) => [e(`${W} Hip Over Fail`, '', 'HipOver', F, s), e(`${W} Hip Over Success`, `${W} Hip Over Near Fall 2 Points`, 'HipOver', S, s)]),
    ],
  },
  {
    series: 'Suck Back Series',
    entries: [
      e('Hip Heist Fail', NP, 'LowLegOutHighLegBack', F),
      e('Hip Heist Success', 'Mat Return Series', 'LowLegOutHighLegBack', S),
      e('Suck Back Fail', 'Mat Return Series', 'SuckBack', F),
      e('Suck Back Success', NP, 'SuckBack', S),
      ...lr((W, s) => [e(`${W} Legs-In Fail`, REV, 'SideLegsInEntry', F, s), e(`${W} Legs-In Success`, `${W} Legs Series`, 'SideLegsInEntry', S, s)]),
      e('Legs-in Fail', 'Escape Legs Series', 'LegsInEntry', F),
      e('Legs-in Success', 'Legs Series', 'LegsInEntry', S),
    ],
  },
  {
    series: 'Par Terre Series',
    entries: [
      e('Gut Success', 'Gut Wrench Series', 'GutWrench', S),
      e('Gut Fail', REV, 'GutWrench', F),
      e('Leg Lace Fail', '', 'LegLace', F),
      e('Leg Lace Success', 'Leg Lace Success', 'LegLace', S),
      e('Standup Fail', '', 'StandupEscape', F),
      e('Standup Success', 'Mat Return Series', 'StandupEscape', S),
      // the late turns and the ladders, as in the Pin Series (2026-12-01; the arm bar's own ladder since 2026-12-04); the far
      // arm bar from the par terre position (FarArmBarParTerreLate, 2026-12-04; Left and Right, not in the PNG)
      e('Arm Bar Fail', NEU, 'ArmBarLate', F),
      e('Arm Bar Success', 'Right Arm Bar Near Fall 2 Points', 'ArmBarLate', S),
      ...farBar('FarArmBarParTerreLate'),
      e('Far Cradle Fail', TD, 'FarsideCradleLate', F),
      e('Far Cradle Success', 'Far Cradle Near Fall 2 Points', 'FarsideCradleLate', S),
      e('Near Cradle Fail', TD, 'NearsideCradleLate', F),
      e('Near Cradle Success', 'Near Cradle Near Fall 2 Points', 'NearsideCradleLate', S),
      e('Left Tilt Fail', TD, 'TiltLate', F, 'L'),
      e('Left Tilt Success', 'Left Tilt Near Fall 2 Points', 'TiltLate', S, 'L'),
      e('Right Tilt Fail', TD, 'TiltLate', F, 'R'),
      e('Right Tilt Success', 'Right Tilt Near Fall 2 Points', 'TiltLate', S, 'R'),
      // The Lift (2026-12-03): one move from PARTERRE, LiftHold. Success locks and lifts into LIFT_HOLD, where the Lift
      // Series start; Fail is B's legal defence holding, back to PARTERRE. (Before, the Fail entries played the Reverse
      // Lift's Fail, which now starts on LIFT_HOLD.)
      e('Left Lift Fail', 'Right Tilt Series', 'LiftHold', F, 'L'),
      e('Left Lift Success', 'Left Lift Series', 'LiftHold', S, 'L', { png: 'Left Lift Succes' }),
      e('Right Lift Fail', '', 'LiftHold', F, 'R'),
      e('Right Lift Success', 'Right Lift Series', 'LiftHold', S, 'R', { png: 'Right Lift Succes' }),
    ],
  },
  // The PNG names the two Lift series without moves. They are the Reverse Lift, one series per side (Mr Shabazz, 2026-11-29).
  // "Left / Right Lift Success" of the Par Terre series locks and lifts (LiftHold) and ends in the hold these series start from
  // (LIFT_HOLD); the Reverse Lift starts there (2026-12-03), so the last frame of the one is the first frame of the other.
  ...lr((W, s) => [{
    series: `${W} Lift Series`, note: 'The Reverse Lift on this side. The PNG names the series without moves.',
    entries: [
      e(`Reverse Lift ${W} Fail`, '', 'ReverseLift', F, s, { extra: true }),
      e(`Reverse Lift ${W} Success`, NP, 'ReverseLift', S, s, { extra: true }),
    ],
  }]),
  {
    series: 'Snatch Series',
    entries: [
      ...lr((W, s) => [e(`Snatch Single ${W} Fail`, NEU, 'SnatchSingle', F, s), e(`Snatch Single ${W} Success`, TD, 'SnatchSingle', S, s)]),
      ...lr((W, s) => [e(`Knee Snatch ${W} Fail`, NEU, 'KneeSnatch', F, s), e(`Knee Snatch ${W} Success`, TD, 'KneeSnatch', S, s)]),
    ],
  },
  {
    series: 'High Single Series',
    entries: lr((W, s) => [
      e(`High Single ${W} Fail`, NEU, 'HighSingle', F, s),
      e(`High Single ${W} Success`, TD, 'HighSingle', S, s),
      e(`High Single ${W} Scrap Fail`, TD, 'HighSingleScrap', F, s),
      e(`High Single ${W} Scrap Success`, TD, 'HighSingleScrap', S, s),
    ]),
  },
  {
    series: 'High Crotch Series',
    entries: lr((W, s) => [e(`High Crotch ${W} Fail`, '', 'HighCrotch', F, s), e(`High Crotch ${W} Success`, TD, 'HighCrotch', S, s)]),
  },
  {
    series: 'Russian Series Two on One Series', links: ['Snap-Down Series', 'Snatch Series', 'High Single Series'],
    entries: [...extra('Two on One', 'TwoOnOne', true), ...extra('Two on One Hi Dive', 'TwoOnOneHiDive', false), ...extra('Two on One Duck Under', 'TwoOnOneDuckUnder', false)],
  },
  { series: 'Elbow Tie Series', links: ['High Single Series', 'High Crotch Series'], entries: extra('Elbow Tie', 'ElbowTie', true) },
  {
    series: 'Inside Tie Series', links: ['Snap-Down Series', 'Snatch Series', 'High Single Series', 'Knee Drop Series', 'High Crotch Series'],
    entries: [...extra('Inside Tie', 'InsideTie', false), ...extra('Outside to Inside Tie', 'OutsideToInsideTie', false)],
  },
  { series: 'Double Underhook Series', links: ['Snap-Down Series', 'Snatch Series', 'High Single Series'], entries: extra('Double Underhook', 'DoubleUnderhook', false) },
  { series: 'Collar Tie Series', links: ['Snap-Down Series', 'Knee Drop Series'], entries: extra('Collar Tie', 'CollarTieUp', true) },
  // The PNG names these two series without moves. Each gets one hold clip (Mr Shabazz, 2026-11-29); the tie-ups of the set follow.
  {
    series: 'Pummeling Series', note: 'Named by the PNG without moves. Pummel Hold is the hold clip of the series.',
    entries: [e('Pummel Hold', '', 'PummelHold', C, '', { extra: true }), ...extra('Pummel', 'Pummeling', true), ...extra('Underhook', 'Underhook', true)],
  },
  {
    series: 'Wrist Tie Series', note: 'Named by the PNG without moves. Wrist Tie Hold is the hold clip of the series.',
    entries: [...lr((W, s) => [e(`Wrist Tie Hold ${W}`, '', 'WristTieHold', C, s, { extra: true })]), ...extra('Wrist Tie', 'WristTieBaseball', true)],
  },
  {
    series: 'Greco Series',
    entries: [
      e('Lateral Drop Success', NP, 'LateralDrop', S),
      e('Lateral Drop Fail', STALE, 'LateralDrop', F),
      e('Lateral Drop Scrap', TD, 'LateralDropScrap', C),
      e('Body Lock Inside-Trip Fail', '', 'BodyLockInsideTrip', F),
      e('Body Lock Inside-Trip Success', TD, 'BodyLockInsideTrip', S),
      ...lr((W, s) => [e(`${W} Headlock Fail`, TD, 'HeadAndArm', F, s), e(`${W} Headlock Success`, NP, 'HeadAndArm', S, s)]),
      ...lr((W, s) => [e(`${W} HipToss Fail`, TD, 'Hiplock', F, s), e(`${W} HipToss Success`, NP, 'Hiplock', S, s)]),
      ...lr((W, s) => [
        e(`Fireman's Carry ${W} Fail`, `${W} Fireman's Scrap Series`, 'FiremansCarryEntry', F, s),
        e(`Fireman's Carry ${W} Success`, `${W} Fireman's Series`, 'FiremansCarryEntry', S, s),
      ]),
      ...lr((W, s) => [
        e(`${W} Inside Trip Fail`, TD, 'InsideTrip', F, s),
        e(`${W} Inside Trip Scrap`, STALE, 'InsideTripScrap', C, s),
        e(`${W} Inside Trip Success`, NP, 'InsideTrip', S, s),
        e(`${W} Outside Trip Fail`, TD, 'OutsideTrip', F, s),
        e(`${W} Outside Trip Scrap`, STALE, 'OutsideTripScrap', C, s),
        e(`${W} Outside Trip Success`, NP, 'OutsideTrip', S, s),
      ]),
      ...lr((W, s) => [
        e(`Hip Toss ${W} Fail`, STALE, 'HipToss', F, s),
        e(`Hip Toss ${W} Scrap`, TD, 'HipTossScrap', C, s),
        e(`Hip Toss ${W} Success`, NP, 'HipToss', S, s),
      ]),
      ...lr((W, s) => [e(`Duck Under ${W} Fail`, NEU, 'DuckUnder', F, s), e(`Duck Under ${W} Success`, TD, 'DuckUnder', S, s)]),
      ...lr((W, s) => [
        e(`Arm Throw ${W} Fail`, NEU, 'ArmSpin', F, s),
        e(`Arm Throw ${W} Success`, NP, 'ArmSpin', S, s),
        e(`Arm Throw ${W} Scrap`, TD, 'ArmThrowScrap', C, s),
      ]),
      ...lr((W, s) => [
        e(`Leg Sweep ${W} Fail`, NEU, 'LegSweep', F, s),
        e(`Leg Sweep ${W} Success`, NP, 'LegSweep', S, s),
        e(`Leg Sweep ${W} Scrap`, TD, 'LegSweepScrap', C, s),
      ]),
      // The foot sweep from the open stance (2026-12-04, TODO.md 2.6, the Tie table: B staggered and retreating at a walking
      // pace, upright, at contact or close range): A steps in, takes the collar and the elbow and sweeps B's lead foot as it
      // leaves the mat; B lands on the hip and turns to his base (TOP). Fail: B lifts the foot over the sweep (NEUTRAL).
      ...lr((W, s) => [
        e(`Leg Sweep from Neutral ${W} Fail`, NEU, 'LegSweepNeutral', F, s, { extra: true }),
        e(`Leg Sweep from Neutral ${W} Success`, TD, 'LegSweepNeutral', S, s, { extra: true }),
      ]),
      e('Pummel', '', 'PummelHold', C),
    ],
    children: [
      { series: "Left Fireman's Series", entries: drive('FiremansDrive', 'L') },
      { series: "Left Fireman's Scrap Series", entries: drive('FiremansScrapDrive', 'L') },
      { series: "Right Fireman's Series", entries: drive('FiremansDrive', 'R') },
      { series: "Right Fireman's Scrap Series", entries: drive('FiremansScrapDrive', 'R') },
    ],
  },
  {
    series: 'Front Headlock Series',
    entries: [
      e('Front-Headlock, Go Behind Fail', NEU, 'FrontHeadlockGoBehind', F),
      e('Front-Headlock, Go Behind Success', TD, 'FrontHeadlockGoBehind', S),
      e('Front-Headlock, Left Head Chancery Fail', 'Left Head Chancery Scrap Series', 'FrontHeadlockChancery', F, 'L', { png: 'Front-Headlock, Left Head Chancery Left Fail' }),
      e('Front-Headlock, Left Head Chancery Success', 'Left Head Chancery Series', 'FrontHeadlockChancery', S, 'L'),
      e('Front-Headlock, Right Head Chancery Fail', 'Right Head Chancery Scrap Series', 'FrontHeadlockChancery', F, 'R'),
      e('Front-Headlock, Right Head Chancery Success', 'Right Head Chancery Series', 'FrontHeadlockChancery', S, 'R'),
      e('Front-Headlock, Head Chancery Right', 'Right Head Chancery Series', 'FrontHeadlockChanceryShift', C, 'R'),
    ],
  },
  {
    series: 'Head Chancery Series',
    entries: [e('Head Chancery Left Fail', 'Left Head Chancery Scrap Series', 'FrontHeadlockChancery', F, 'L')],
    children: [
      ...lr((W, s) => [{
        series: `${W} Head Chancery Scrap Series`,
        entries: [
          e(`${W} Body Lock Fail`, '', 'ChanceryBodyLock', F, s, { children: [
            e('Stalemate Fail', TD, 'ChanceryNoLockStalemate', F, s),
            e('Stalemate Success', NEU, 'ChanceryNoLockStalemate', S, s),
          ] }),
          e(`${W} Body Lock Success`, '', 'ChanceryBodyLock', S, s, { children: [
            e('Stalemate Fail', TD, 'ChanceryLockStalemate', F, s),
            e('Stalemate Success', NEU, 'ChanceryLockStalemate', S, s),
          ] }),
        ],
      }]),
      ...lr((W, s) => [{ series: `${W} Head Chancery Series`, entries: drive('ChanceryDrive', s) }]),
    ],
  },
  {
    series: 'Snap-Down Series', links: ['Front Headlock Series', 'Head Chancery Series'],
    entries: [
      e('Snapdown Double Success', TD, 'SnapdownDouble', S),
      e('Snapdown Double Fail', STALE, 'SnapdownDouble', F),
      e('Snapdown Double Scrap Fail', 'Top / Bottom', 'SnapdownDoubleScrap', F),
      e('Snapdown Double Scrap Succeed', 'Top / Bottom', 'SnapdownDoubleScrap', S),
      ...extra('Snap Down to Front Headlock', 'SnapDownFrontHeadlock', false),
    ],
  },
];

/** Folder name of a series or an entry: characters Windows refuses are replaced, the apostrophe is dropped. */
export const folderOf = s => s.replace(/\s*\/\s*/g, '-').replace(/[<>:"\\|?*]/g, '').replace(/'/g, '').replace(/\s+/g, ' ').trim();

/** Every entry of the tree, depth first, with its folder path (array of folder names). */
export function flatten(tree = TREE) {
  const out = [];
  const walkEntries = (entries, path, series) => {
    for (const en of entries || []) {
      const p = [...path, folderOf(en.label)];
      out.push({ ...en, series, path: p });
      if (en.children) walkEntries(en.children, p, series);
    }
  };
  const walkSeries = (list, path) => {
    for (const s of list) {
      const p = [...path, folderOf(s.series)];
      walkEntries(s.entries, p, s.series);
      if (s.children) walkSeries(s.children, p);
    }
  };
  walkSeries(tree, []);
  return out;
}
