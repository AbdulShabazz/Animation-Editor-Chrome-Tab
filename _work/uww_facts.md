# UWW scoring facts per throw, lift and turn

Measured by `node tools/uww_facts.mjs` on 2026-12-05 on the clips as the export bakes them (60 fps), male and female. The rules of the measurement are at the top of `tools/uww_facts.mjs`; the UWW points table is in `TODO.md` 2.2.
The classes are in the clips as notify states on the sequence of the wrestler the technique is done to ("Thrown"), one track per kind (`ME_Cues_ThrowStart`, `ME_Cues_ThrowLift`, `ME_Cues_ThrowAmplitude`, `ME_Cues_Landing`): `Throw.Start.*`, `Throw.Lift.*`, `Throw.Amplitude.*`, `Landing.*`. Left clips and mirror images carry the same states. Each rig carries its own measurement (the female clips differ where listed at the end).
Not measured: a clip whose measured wrestler starts on the back (bridges and escapes from pins), the build-to-base clips, the match flow, the idles and the neutral cues.
A proposal to approve: "Reading" is what the facts point to under UWW Art. 38; control, the back angle over time (the `Count` states) and the mat boundary are judged by the game. "Female" lists the classes on the female rig where they differ from the male.

Clips with facts: 103 of 349 measured (male).

| Technique | Clip | Thrown | Start | Lift (s) | Amplitude (hips cm, flight cm, turned over) | Landing (s; chest from the ceiling at contact, +0.05 s, +0.1 s; lowest in 0.5 s) | Reading | Female |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **angles** | | | | | | | | |
| Snap-down to front headlock Success | `T_SnapDownFrontHeadlock_S` | B | Standing | None | Short | Prone 0.62 to 1.13; 178, 179, 179; 177 | 2: brought to the stomach (throw or takedown, with control) |  |
| **br_chancery** | | | | | | | | |
| Head chancery, drive the opponent Success | `T_ChanceryDrive_R_S` | B | ParTerre | None | Short | Danger (turn) 1.37 to 2.48; 81, 67, 54; 10 | 2: turned into danger |  |
| Head chancery missed lock, stalemate Fail | `T_ChanceryNoLockStalemate_R_F` | A | ParTerre | None | Short | Flank 0.97 to 1.33; 102, 97, 93; 88 |  |  |
| **br_fararmbar** | | | | | | | | |
| Far arm bar Success | `T_FarArmBar_R_S` | B | ParTerre | None | Short | Danger (turn) 1.13 to 1.88; 81, 67, 54; 4 | 2: turned into danger |  |
| Far arm bar, turned late Success | `T_FarArmBarLate_R_S` | B | ParTerre | None | Short | Danger (turn) 1.13 to 1.88; 81, 67, 54; 4 | 2: turned into danger |  |
| Far arm bar from par terre Success | `T_FarArmBarParTerre_R_S` | B | ParTerre | None | Short | Danger (turn) 1.13 to 1.88; 81, 67, 54; 4 | 2: turned into danger |  |
| Far arm bar from par terre, turned late Success | `T_FarArmBarParTerreLate_R_S` | B | ParTerre | None | Short | Danger (turn) 1.13 to 1.88; 81, 67, 54; 4 | 2: turned into danger |  |
| **br_firemans** | | | | | | | | |
| Fireman's carry entry Success | `T_FiremansCarryEntry_R_S` | B | ParTerre | Full 1.02 to 2.28 | Short (112, 26, yes) | none in this clip | no landing in this clip (the next clip lands) |  |
| Fireman's drive Success | `T_FiremansDrive_R_S` | B | Standing (from the start position) | Full 0.00 to 1.32 | Grand (125, 162, yes) | Danger 1.32 to 2.42; 50, 20, 15; 2 | 5: grand amplitude from standing into danger |  |
| Fireman's scrap drive Success | `T_FiremansScrapDrive_R_S` | B | ParTerre | Full 0.88 to 1.68 | Grand (113, 166, yes) | Danger 1.68 to 2.75; 50, 20, 15; 2 | 5: lifted from par terre, high amplitude, into danger |  |
| **br_greco** | | | | | | | | |
| Arm throw scrap | `T_ArmThrowScrap_R` | B | Standing | Full 0.52 to 0.75 | Short (88, 70, yes) | Danger 0.75 to 1.00; 77, 42, 10; 10 | 4: from standing into danger |  |
| Body lock inside trip Success | `T_BodyLockInsideTrip_R_S` | B | Standing | None | Short | Danger 1.12 to 1.32; 60, 52, 53; 51 | 4: from standing into danger |  |
| Hip toss scrap | `T_HipTossScrap_R` | B | Standing | Full 0.63 to 0.85 | Short (91, 67, no) | Flank 0.85 to 1.12; 95, 92, 102; 86 | 2: brought to the side (throw or takedown, with control) |  |
| Lateral drop scrap | `T_LateralDropScrap_R` | B | Standing | None | Short | Flank 0.92 to 1.12; 88, 95, 107; 88 | 2: brought to the side (throw or takedown, with control) |  |
| Foot sweep scrap | `T_LegSweepScrap_R` | B | Standing | None | Short | Flank 0.72 to 0.83; 108, 117, 134; 105 | 2: brought to the side (throw or takedown, with control) |  |
| **br_legs** | | | | | | | | |
| Legs-in turn Success | `T_LegsTurn_R_S` | B | ParTerre | None | Short | Danger (turn) 1.33 to 2.62; 84, 74, 64; 34 | 2: turned into danger |  |
| Legs-in turn to the ride Fail | `T_LegsTurnPin_R_F` | A | ParTerre | Partial 0.80 to 0.92 | Short | Prone 0.92 to 1.43; 170, 172, 175; 170 |  |  |
| **br_legs2** | | | | | | | | |
| Legs-in bar arm Success | `T_LegsInBarArm_R_S` | B | ParTerre | None | Short | Danger (turn) 1.70 to 2.75; 83, 71, 60; 10 | 2: turned into danger |  |
| Legs-in to double bar arm Success | `T_LegsInDoubleBarArm_S` | B | ParTerre | None | Short | Danger (turn) 1.77 to 2.82; 83, 71, 60; 10 | 2: turned into danger |  |
| Side legs ride: turn away from the legs Success | `T_SideLegsTurnAway_R_S` | B | ParTerre | None | Short | Danger (turn) 1.12 to 2.55; 84, 79, 73; 4 | 2: turned into danger |  |
| Side legs ride: turn away from the legs (Pin Series) Fail | `T_SideLegsTurnAwayPin_R_F` | A | ParTerre | None | Short | Danger (turn) 0.98 to 1.22; 85, 75, 70; 64 | 2: turned into danger |  |
| Side legs ride: turn toward the legs Success | `T_SideLegsTurnSame_R_S` | B | ParTerre | None | Short | Danger (turn) 1.67 to 2.68; 83, 71, 60; 10 | 2: turned into danger |  |
| **br_parterre** | | | | | | | | |
| Lift Success | `T_LiftHold_R_S` | B | ParTerre | Partial (hips held up) 1.53 to 1.92 | Short | none in this clip | no landing in this clip (the next clip lands) |  |
| Low gut wrench, fail | `T_LowGutFail_R` | A | ParTerre | None | Short | Danger (turn) 0.92 to 1.13; 82, 54, 59; 54 | 2: turned into danger |  |
| Mid gut wrench, fail | `T_MidGutFail_R` | A | ParTerre | None | Short | Danger (turn) 0.95 to 1.45; 83, 64, 26; 0 | 2: turned into danger |  |
| Tech fall from the leg lace | `T_TechFallLace` | B | ParTerre | None | Short | Danger (turn) 0.88 to 1.27; 84, 56, 29; 5 | 2: turned into danger |  |
| **br_peterson** | | | | | | | | |
| Whizzer hip over Success | `T_HipOver_R_S` | B | Standing | Full 0.78 to 1.22 | Short (90, 82, yes) | Danger 1.22 to 2.55; 16, 8, 5; 1 | 4: from standing into danger |  |
| Whizzer hip over Fail | `T_HipOver_R_F` | A | Standing | None | Short | Prone 0.88 to 1.40; 174, 174, 176; 172 | 2: brought to the stomach (throw or takedown, with control) |  |
| Peterson roll Success | `T_Peterson_R_S` | B | ParTerre | None | Short | Danger 1.12 to 2.55; 75, 55, 35; 5 | 2: turned into danger |  |
| **br_scraps** | | | | | | | | |
| Blast double scrap Success | `T_BlastDoubleScrap_S` | B | Standing | None | Short | Prone 1.07 to 1.58; 161, 165, 166; 161 | 2: brought to the stomach (throw or takedown, with control) |  |
| Blast double scrap Fail | `T_BlastDoubleScrap_F` | A | Standing | None | Short | Prone 0.60 to 1.12; 161, 164, 166; 161 | 2: brought to the stomach (throw or takedown, with control) |  |
| High single scrap Success | `T_HighSingleScrap_R_S` | B | Standing | None | Short | Danger 1.27 to 1.43; 68, 69, 71; 68 | 4: from standing into danger |  |
| High single scrap Fail | `T_HighSingleScrap_R_F` | A | Standing | None | Short | Prone 1.35 to 1.87; 174, 173, 172; 168 | 2: brought to the stomach (throw or takedown, with control) |  |
| Snap-down double Success | `T_SnapdownDouble_S` | B | Standing | Full 0.75 to 1.15 | Short (78, 61, no) | Flank 1.15 to 1.47; 96, 125, 125; 96 | 2: brought to the side (throw or takedown, with control) | Standing / Partial / Short / Flank |
| Snap-down double scrap Success | `T_SnapdownDoubleScrap_S` | B | Standing | Partial 1.22 to 1.33 | Short | none: put down on the feet | no landing in this clip (the next clip lands) |  |
| Snap-down double scrap Fail | `T_SnapdownDoubleScrap_F` | A | Standing | None | Short | Prone 0.73 to 1.25; 161, 165, 168; 161 | 2: brought to the stomach (throw or takedown, with control) |  |
| **br_shots** | | | | | | | | |
| Back heel trip, scrap | `T_BackHeelTripScrap_R` | B | Standing | None | Short | Flank 0.83 to 1.02; 95, 107, 117; 95 | 2: brought to the side (throw or takedown, with control) |  |
| Double-leg shot Success | `T_DoubleLegShot_S` | B | Standing | None | Short | Flank 1.38 to 1.83; 85, 83, 82; 82 | 2: brought to the side (throw or takedown, with control) |  |
| Knee snatch Success | `T_KneeSnatch_R_S` | B | Standing | None | Short | Danger 1.52 to 1.78; 66, 64, 63; 62 | 4: from standing into danger |  |
| Single-leg shot Success | `T_SingleLegShot_R_S` | B | Standing | None | Short | Danger 1.80 to 2.05; 68, 66, 64; 64 | 4: from standing into danger |  |
| **br_sweep** | | | | | | | | |
| Foot sweep from neutral Success | `T_LegSweepNeutral_R_S` | B | Standing | None | Short | Flank 1.22 to 1.52; 106, 107, 108; 105 | 2: brought to the side (throw or takedown, with control) |  |
| **br_trips** | | | | | | | | |
| Inside trip Success | `T_InsideTrip_R_S` | B | Standing | None | Short | Danger 1.13 to 2.15; 24, 5, 1; 0 | 4: from standing into danger |  |
| Inside trip Fail | `T_InsideTrip_R_F` | A | Standing | None | Short | Prone 1.45 to 1.97; 169, 169, 169; 168 | 2: brought to the stomach (throw or takedown, with control) |  |
| Outside trip Success | `T_OutsideTrip_R_S` | B | Standing | None | Short | Danger 1.13 to 2.22; 24, 5, 1; 0 | 4: from standing into danger |  |
| Outside trip Fail | `T_OutsideTrip_R_F` | A | Standing | None | Short | Prone 1.40 to 1.92; 167, 169, 169; 167 | 2: brought to the stomach (throw or takedown, with control) |  |
| **counters** | | | | | | | | |
| High leg back Fail | `T_HighLegBack_R_F` | A | ParTerre | Partial (hips held up) 0.38 to 0.68 | Short | Prone 0.90 to 1.22; 170, 170, 169; 169 |  |  |
| Peek out Success | `T_PeekOut_R_S` | B | ParTerre | None | Short | Prone 0.68 to 1.20; 172, 170, 169; 168 |  |  |
| **cradles** | | | | | | | | |
| Far-side cradle Success | `T_FarsideCradle_R_S` | B | ParTerre | None | Short | Danger (turn) 0.92 to 1.52; 79, 60, 42; 17 | 2: turned into danger |  |
| Far-side cradle, locked late Success | `T_FarsideCradleLate_R_S` | B | ParTerre | None | Short | Danger (turn) 0.92 to 1.52; 79, 60, 42; 17 | 2: turned into danger |  |
| Far-side cradle, locked late Fail | `T_FarsideCradleLate_R_F` | A | ParTerre | Full 0.77 to 0.98 | Short (74, 69, yes) | Danger 0.98 to 1.57; 49, 24, 10; 3 | 4: lifted from the ground into danger, short amplitude |  |
| Near-side cradle Success | `T_NearsideCradle_R_S` | B | ParTerre | None | Short | Danger (turn) 0.90 to 1.52; 82, 66, 51; 18 | 2: turned into danger |  |
| Near-side cradle, locked late Success | `T_NearsideCradleLate_R_S` | B | ParTerre | None | Short | Danger (turn) 0.90 to 1.52; 82, 66, 51; 18 | 2: turned into danger |  |
| Near-side cradle, locked late Fail | `T_NearsideCradleLate_R_F` | A | ParTerre | Full 0.77 to 0.98 | Short (74, 71, yes) | Danger 0.98 to 1.57; 49, 24, 10; 3 | 4: lifted from the ground into danger, short amplitude |  |
| Spladle Success | `T_Spladle_R_S` | B | ParTerre | Partial (hips held up) 0.27 to 1.05 | Short | Danger 1.05 to 2.02; 51, 43, 37; 23 | 2: turned into danger |  |
| Standing cradle Success | `T_StandingCradle_R_S` | B | Standing | None | Short | Danger 0.87 to 1.52; 88, 68, 52; 18 | 4: from standing into danger |  |
| Standing Peterson Success | `T_StandingPeterson_R_S` | B | Standing | None | Short | Danger 0.78 to 1.48; 34, 10, 9; 0 | 4: from standing into danger |  |
| **escapes** | | | | | | | | |
| Granby roll Fail | `T_GranbyRoll_R_F` | A | ParTerre | Partial (hips held up) 0.17 to 0.33 | Short | Flank 0.33 to 0.77; 123, 109, 94; 78 |  | ParTerre / Partial / Short / Danger |
| Switch Fail | `T_Reversal_R_F` | A | ParTerre | None | Short | Danger (turn) 0.42 to 0.60; 83, 82, 82; 82 | 2: turned into danger | none |
| Sit out and roll Success | `T_SitRoll_R_S` | B | ParTerre | None | Short | Danger (turn) 0.68 to 1.45; 84, 61, 45; 5 | 2: turned into danger |  |
| Standup and escape Fail | `T_StandupEscape_R_F` | A | Standing | Full 0.65 to 0.97 | Short (100, 38, no) | Prone 1.03 to 1.42; 175, 173, 172; 168 | 2: brought to the stomach (throw or takedown, with control) |  |
| **legs** | | | | | | | | |
| Blast double Success | `T_BlastDouble_S` | B | Standing | Full 0.58 to 0.92 | Short (112, 120, no) | Danger 0.92 to 1.32; 8, 4, 1; 0 | 4: from standing into danger |  |
| Blast double Fail | `T_BlastDouble_F` | A | Standing | None | Short | Prone 0.58 to 1.10; 165, 170, 172; 165 | 2: brought to the stomach (throw or takedown, with control) |  |
| High crotch Success | `T_HighCrotch_R_S` | B | Standing | None | Short | Prone 1.02 to 1.53; 174, 173, 176; 168 | 2: brought to the stomach (throw or takedown, with control) |  |
| Knee-drop single Fail | `T_KneeDropSingle_R_F` | A | Standing | None | Short | Prone 0.38 to 0.90; 145, 147, 153; 145 | 2: brought to the stomach (throw or takedown, with control) |  |
| Knee tap Success | `T_KneeTap_R_S` | B | Standing | None | Short | Flank 1.00 to 1.22; 79, 97, 108; 79 | 2: brought to the side (throw or takedown, with control) |  |
| Low single Success | `T_LowSingle_R_S` | B | Standing | None | Short | Danger 0.73 to 0.87; 75, 61, 75; 60 | 4: from standing into danger | Standing / None / Short / Flank |
| Low single Fail | `T_LowSingle_R_F` | A | Standing | None | Short | Prone 0.32 to 0.83; 159, 163, 166; 159 | 2: brought to the stomach (throw or takedown, with control) |  |
| Snatch single leg, run the pipe Success | `T_SnatchSingleLeg_R_S` | B | Standing | None | Short | Danger 1.32 to 1.55; 80, 67, 63; 62 | 4: from standing into danger |  |
| **parterre** | | | | | | | | |
| Ankle lace Success | `T_AnkleLace_R_S` | B | ParTerre | None | Short | Danger (turn) 0.65 to 0.93; 84, 45, 10; 2 | 2: turned into danger |  |
| Gut wrench Success | `T_GutWrench_R_S` | B | ParTerre | None | Short | Danger (turn) 0.80 to 1.20; 85, 59, 35; 12 | 2: turned into danger |  |
| High gut wrench Success | `T_HighGut_R_S` | B | ParTerre | None | Short | Danger (turn) 0.70 to 1.10; 85, 59, 35; 12 | 2: turned into danger |  |
| Low gut wrench Success | `T_LowGutWrench_R_S` | B | ParTerre | None | Short | Danger (turn) 0.70 to 1.10; 85, 59, 35; 12 | 2: turned into danger |  |
| Mid gut wrench Success | `T_MidGut_R_S` | B | ParTerre | None | Short | Danger (turn) 0.67 to 1.07; 85, 59, 35; 12 | 2: turned into danger |  |
| Reverse lift Success | `T_ReverseLift_R_S` | B | ParTerre | Full 0.72 to 1.65 | Grand (150, 264, yes) | Danger 1.67 to 2.65; 49, 25, 8; 1 | 5: lifted from par terre, high amplitude, into danger |  |
| **pins** | | | | | | | | |
| Arm bar Success | `T_ArmBar_R_S` | B | ParTerre | None | Short | Danger (turn) 0.93 to 1.68; 81, 67, 54; 5 | 2: turned into danger |  |
| Arm bar, turned late Success | `T_ArmBarLate_R_S` | B | ParTerre | None | Short | Danger (turn) 0.93 to 1.68; 81, 67, 54; 5 | 2: turned into danger |  |
| Cross throat to pinfall Success | `T_CrossThroatPinfall_R_S` | B | ParTerre | None | Short | Danger (turn) 1.00 to 2.08; 82, 72, 60; 15 | 2: turned into danger |  |
| Double arm bar Success | `T_DoubleArmBar_S` | B | ParTerre | None | Short | Danger (turn) 1.07 to 1.82; 81, 67, 54; 3 | 2: turned into danger |  |
| Double arm bar, turned late Success | `T_DoubleArmBarLate_S` | B | ParTerre | None | Short | Danger (turn) 1.07 to 1.82; 81, 67, 54; 3 | 2: turned into danger |  |
| Double butcher Success | `T_DoubleButcher_R_S` | B | ParTerre | None | Short | Danger (turn) 1.07 to 1.82; 81, 66, 51; 3 | 2: turned into danger |  |
| Turk Success | `T_Turk_R_S` | B | ParTerre | None | Short | Danger (turn) 0.93 to 1.68; 81, 68, 54; 5 | 2: turned into danger |  |
| Turk, hooked late Success | `T_TurkLate_R_S` | B | ParTerre | None | Short | Danger (turn) 0.93 to 1.68; 81, 68, 54; 5 | 2: turned into danger |  |
| Turk, hooked late Fail | `T_TurkLate_R_F` | A | ParTerre | Full 0.80 to 1.02 | Short (74, 69, yes) | Danger 1.02 to 1.28; 50, 24, 11; 6 | 4: lifted from the ground into danger, short amplitude |  |
| **throws** | | | | | | | | |
| Arm spin Success | `T_ArmSpin_R_S` | B | Standing | Full 0.52 to 0.80 | Short (90, 97, yes) | Danger 0.80 to 1.48; 39, 8, 4; 3 | 4: from standing into danger |  |
| Arm spin Fail | `T_ArmSpin_R_F` | A | Standing | None | Short | Prone 0.65 to 1.17; 158, 165, 166; 158 | 2: brought to the stomach (throw or takedown, with control) |  |
| Fireman's carry Success | `T_FiremansCarry_R_S` | B | Standing | Full 0.48 to 1.17 | Grand (112, 157, yes) | Danger 1.17 to 1.82; 48, 17, 8; 2 | 5: grand amplitude from standing into danger |  |
| Fireman's carry Fail | `T_FiremansCarry_R_F` | A | Standing | None | Short | Prone 0.27 to 0.78; 147, 147, 145; 145 | 2: brought to the stomach (throw or takedown, with control) |  |
| Head and arm Success | `T_HeadAndArm_R_S` | B | Standing | Full 0.58 to 0.87 | Short (98, 92, yes) | Danger 0.87 to 1.62; 44, 20, 18; 2 | 4: from standing into danger |  |
| Hip lock Success | `T_Hiplock_R_S` | B | Standing | Full 0.65 to 1.00 | Short (94, 100, yes) | Danger 1.00 to 1.65; 48, 17, 8; 2 | 4: from standing into danger |  |
| Hip toss Success | `T_HipToss_R_S` | B | Standing | Full 0.62 to 0.97 | Short (98, 102, yes) | Danger 0.97 to 1.62; 48, 17, 8; 2 | 4: from standing into danger |  |
| Lateral drop Success | `T_LateralDrop_R_S` | B | Standing | Full 0.63 to 1.02 | Short (110, 127, no) | Danger 1.02 to 1.65; 11, 17, 11; 1 | 4: from standing into danger |  |
| **tilts** | | | | | | | | |
| Stuff head to cheap tilt Success | `T_CheapTilt_R_S` | B | ParTerre | None | Short | Danger (turn) 0.82 to 1.48; 82, 66, 53; 42 | 2: turned into danger |  |
| Stuff head to crossface tilt Success | `T_CrossfaceTilt_R_S` | B | ParTerre | None | Short | Danger (turn) 0.88 to 1.48; 78, 57, 41; 1 | 2: turned into danger |  |
| Navy tilt Success | `T_NavyTilt_R_S` | B | ParTerre | None | Short | Danger (turn) 0.82 to 1.48; 83, 66, 53; 42 | 2: turned into danger |  |
| Reverse tilt Success | `T_ReverseTilt_R_S` | B | ParTerre | None | Short | Danger (turn) 0.82 to 1.48; 83, 66, 53; 42 | 2: turned into danger |  |
| Two-on-one tilt Success | `T_Tilt_R_S` | B | ParTerre | None | Short | Danger (turn) 0.82 to 1.48; 82, 66, 53; 42 | 2: turned into danger |  |
| Two-on-one tilt, started late Success | `T_TiltLate_R_S` | B | ParTerre | None | Short | Danger (turn) 0.82 to 1.48; 82, 66, 53; 42 | 2: turned into danger |  |
| **trips** | | | | | | | | |
| Back heel trip, mat return Success | `T_BackHeelTrip_R_S` | B | Standing | None | Short | Prone 0.72 to 1.23; 120, 146, 170; 120 | 2: brought to the stomach (throw or takedown, with control) |  |
| Back-step throw Success | `T_Backstep_R_S` | B | Standing | Full 0.55 to 0.85 | Grand (124, 177, yes) | Danger 0.85 to 1.48; 34, 31, 30; 4 | 5: grand amplitude from standing into danger |  |
| Foot sweep Success | `T_LegSweep_R_S` | B | Standing | None | Short | Flank 0.72 to 0.85; 108, 113, 125; 105 | 2: brought to the side (throw or takedown, with control) |  |
| Straight lift, mat return Success | `T_StraightLift_R_S` | B | Standing | Full 0.47 to 0.90 | Short (112, 66, no) | Prone 0.90 to 1.35; 132, 139, 154; 132 | 2: brought to the stomach (throw or takedown, with control) |  |
| Suck-back Success | `T_SuckBack_R_S` | B | Standing | None | Short | Flank 0.73 to 0.88; 97, 108, 122; 97 | 2: brought to the side (throw or takedown, with control) |  |
| Whizzer hip-over Success | `T_WhizzerHipOver_R_S` | B | Standing | Full 0.58 to 0.95 | Short (102, 88, yes) | Danger 0.95 to 1.52; 45, 31, 31; 3 | 4: from standing into danger |  |

## Where the female rig differs

- T_SnapdownDouble_S: male Standing / Full / Short / Flank, female Standing / Partial / Short / Flank
- T_GranbyRoll_R_F: male ParTerre / Partial / Short / Flank, female ParTerre / Partial / Short / Danger
- T_Reversal_R_F: male ParTerre / None / Short / Danger, female none
- T_LowSingle_R_S: male Standing / None / Short / Danger, female Standing / None / Short / Flank
