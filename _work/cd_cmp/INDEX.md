# Branch library

One folder per series of `Animation_Branch.png`, one folder per move, `Male/` and `Female/` inside it.
Each sex folder holds `<clip>_A.fbx` (the wrestler who performs the technique), `<clip>_B.fbx` (the opponent), `<clip>.notifies.json` and `<clip>.motion.json` (the editable project).
`sheet.png` shows eight frames of the male clip. `entry.json` records the source, timing and notifies.

Status: **existing** = the clip was in the set and was re-exported; **new** = written for the branch; **MISSING** = no clip yet.
"Ends on" is the position of the last frame. It is bold where it differs from the position that the parenthesis of the PNG asks for.

Entries: 847 (341 of the PNG, 506 further clips of the set). Existing: 342. New: 505. Missing: 0. Exported: 1. End position differs from the PNG: 44. Winner not on top: 0.
"Winner" is who wins the hold: A performs the named technique, so Success is A and Fail is B. Where Fail and Success of a move lead to the same place, the winner must end on top; **not on top** marks the clips that break this.


## Match Flow

The flow around the wrestling: Warmup, the starting line, Neutral, breaks and the result.

Leads to: Single Leg Series, Double Leg Series, Elbow Tie Series, Inside Tie Series, Russian Series Two on One Series, Double Underhook Series, Pummeling Series, Wrist Tie Series, Collar Tie Series, Snap-Down Series, Greco Series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Warmup | To_The_Starting_Line | `T_Warmup` | new, not exported |  | STAND_OUT |  |
| To_The_Starting_Line (whistle) | Neutral | `T_StartNeutral` | existing, not exported |  |  |  |
| To_The_Starting_Line (Top / Down) (whistle) | Top / Down | `T_StartTopDown_BBottom_TopFromLeftSet` | existing, not exported |  | TOP |  |
| ↳ A bottom, top from the left *(not in the PNG)* | Top / Down | `T_StartTopDown_ABottom_TopFromLeftSet` | existing, not exported |  | TOP (A bottom) |  |
| ↳ A bottom, top from the right *(not in the PNG)* | Top / Down | `T_StartTopDown_ABottom_TopFromRightSet` | existing, not exported |  | TOP_RIGHT_SIDE (A bottom) |  |
| ↳ B bottom, top from the right *(not in the PNG)* | Top / Down | `T_StartTopDown_BBottom_TopFromRightSet` | existing, not exported |  | TOP_RIGHT_SIDE |  |
| Neutral (idle movement) |  | `N_StanceLeftLeadUpright` | new, not exported |  | NEUTRAL |  |
| Idle / Closing | Neutral | `T_IdleClosing` | new, not exported |  | NEUTRAL |  |
| Out of Bounds | To_The_Starting_Line | `T_OutOfBounds` | new, not exported |  | STAND_OUT |  |
| Clock Expires | To_The_Starting_Line_Done / To_The_Starting_Line | `T_ClockExpires` | new, not exported |  | STAND_OUT |  |
| Stalemate | To_The_Starting_Line_Done / To_The_Starting_Line | `T_Stalemate` | new, not exported |  | STAND_OUT |  |
| ↳ On the mat *(not in the PNG)* | To_The_Starting_Line | `T_StalemateMat` | new, not exported |  | STAND_OUT |  |
| Tie Loop Top-Down *(not in the PNG)* | Top / Down | `T_StalemateLoopTopDown` | new, not exported |  | TOP |  |
| Tie Loop Neutral *(not in the PNG)* | Neutral | `T_StalemateLoopNeutral` | new, not exported |  | NEUTRAL |  |
| F (Pinfall) | To_The_Starting_Line_Done | `T_Pinfall` | new (the game had T_PinPressure), not exported |  | FALL_END |  |
| TF (Tech Fall) | To_The_Starting_Line_Done | `T_TechFall` | new, not exported |  | TECH_END |  |
| To_The_Starting_Line_Done | Winner Fail / Winner Success / Winner Tournament Success | `T_ToTheStartingLineDone` | new, not exported |  | CENTER |  |
| Winner Fail |  | `T_WinnerFail` | new (the game had L_Dejected), not exported |  | upright, turned away | B |
| Winner Success |  | `T_WinnerSuccess` | new (the game had L_Celebrate), not exported |  | upright, turned away | A |
| Winner Tournament Success |  | `T_WinnerTournamentSuccess` | new, not exported |  | A on the knees with the fists raised, B offering the hand | A |

### Match Flow / Neutral cues

What a wrestler shows in the neutral stance: the cues from which the entries from neutral are chosen (TODO.md 2.6). One wrestler each, played in place with the root static, like the L_ clips of the game.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Stance Left Lead Upright *(not in the PNG)* |  | `N_StanceLeftLeadUpright` | new, not exported |  | NEUTRAL |  |
| Stance Left Lead Low *(not in the PNG)* |  | `N_StanceLeftLeadLow` | new, not exported |  | CUE_LEFT_LEAD_LOW |  |
| Stance Right Lead Upright *(not in the PNG)* |  | `N_StanceRightLeadUpright` | new, not exported |  | CUE_RIGHT_LEAD_UPRIGHT |  |
| Stance Right Lead Low *(not in the PNG)* |  | `N_StanceRightLeadLow` | new, not exported |  | CUE_RIGHT_LEAD_LOW |  |
| Stance Square Upright *(not in the PNG)* |  | `N_StanceSquareUpright` | new, not exported |  | CUE_SQUARE_UPRIGHT |  |
| Stance Square Low *(not in the PNG)* |  | `N_StanceSquareLow` | new, not exported |  | CUE_SQUARE_LOW |  |
| Change Left to Right *(not in the PNG)* |  | `N_SwitchLeftToRight` | new, not exported |  | CUE_RIGHT_LEAD_UPRIGHT |  |
| Change Right to Left *(not in the PNG)* |  | `N_SwitchRightToLeft` | new, not exported |  | NEUTRAL |  |
| Change Square to Left *(not in the PNG)* |  | `N_SquareToLeft` | new, not exported |  | NEUTRAL |  |
| Change Square to Right *(not in the PNG)* |  | `N_SquareToRight` | new, not exported |  | CUE_RIGHT_LEAD_UPRIGHT |  |
| Change Left to Square *(not in the PNG)* |  | `N_LeftToSquare` | new, not exported |  | CUE_SQUARE_UPRIGHT |  |
| Change Right to Square *(not in the PNG)* |  | `N_RightToSquare` | new, not exported |  | CUE_SQUARE_UPRIGHT |  |
| Hands Guard High *(not in the PNG)* |  | `N_HandsGuardHigh` | new, not exported |  | CUE_HANDS_GUARD_HIGH |  |
| Hands Guard Low *(not in the PNG)* |  | `N_HandsGuardLow` | new, not exported |  | CUE_HANDS_GUARD_LOW |  |
| Hands Reach Low L *(not in the PNG)* |  | `N_HandsReachLowL` | new, not exported |  | NEUTRAL |  |
| Hands Reach Low R *(not in the PNG)* |  | `N_HandsReachLowR` | new, not exported |  | NEUTRAL |  |
| Hands Reach High L *(not in the PNG)* |  | `N_HandsReachHighL` | new, not exported |  | NEUTRAL |  |
| Hands Reach High R *(not in the PNG)* |  | `N_HandsReachHighR` | new, not exported |  | NEUTRAL |  |
| Step Right Lead F *(not in the PNG)* |  | `N_StepRightLeadF` | new, not exported |  | CUE_RIGHT_LEAD_UPRIGHT |  |
| Step Right Lead B *(not in the PNG)* |  | `N_StepRightLeadB` | new, not exported |  | CUE_RIGHT_LEAD_UPRIGHT |  |
| Step Right Lead L *(not in the PNG)* |  | `N_StepRightLeadL` | new, not exported |  | CUE_RIGHT_LEAD_UPRIGHT |  |
| Step Right Lead R *(not in the PNG)* |  | `N_StepRightLeadR` | new, not exported |  | CUE_RIGHT_LEAD_UPRIGHT |  |
| Step Square F *(not in the PNG)* |  | `N_StepSquareF` | new, not exported |  | CUE_SQUARE_UPRIGHT |  |
| Step Square B *(not in the PNG)* |  | `N_StepSquareB` | new, not exported |  | CUE_SQUARE_UPRIGHT |  |
| Step Square L *(not in the PNG)* |  | `N_StepSquareL` | new, not exported |  | CUE_SQUARE_UPRIGHT |  |
| Step Square R *(not in the PNG)* |  | `N_StepSquareR` | new, not exported |  | CUE_SQUARE_UPRIGHT |  |
| Step Left Lead Low F *(not in the PNG)* |  | `N_StepLeftLeadLowF` | new, not exported |  | CUE_LEFT_LEAD_LOW |  |
| Step Left Lead Low B *(not in the PNG)* |  | `N_StepLeftLeadLowB` | new, not exported |  | CUE_LEFT_LEAD_LOW |  |
| Step Left Lead Low L *(not in the PNG)* |  | `N_StepLeftLeadLowL` | new, not exported |  | CUE_LEFT_LEAD_LOW |  |
| Step Left Lead Low R *(not in the PNG)* |  | `N_StepLeftLeadLowR` | new, not exported |  | CUE_LEFT_LEAD_LOW |  |
| Step Right Lead Low F *(not in the PNG)* |  | `N_StepRightLeadLowF` | new, not exported |  | CUE_RIGHT_LEAD_LOW |  |
| Step Right Lead Low B *(not in the PNG)* |  | `N_StepRightLeadLowB` | new, not exported |  | CUE_RIGHT_LEAD_LOW |  |
| Step Right Lead Low L *(not in the PNG)* |  | `N_StepRightLeadLowL` | new, not exported |  | CUE_RIGHT_LEAD_LOW |  |
| Step Right Lead Low R *(not in the PNG)* |  | `N_StepRightLeadLowR` | new, not exported |  | CUE_RIGHT_LEAD_LOW |  |
| Step Square Low F *(not in the PNG)* |  | `N_StepSquareLowF` | new, not exported |  | CUE_SQUARE_LOW |  |
| Step Square Low B *(not in the PNG)* |  | `N_StepSquareLowB` | new, not exported |  | CUE_SQUARE_LOW |  |
| Step Square Low L *(not in the PNG)* |  | `N_StepSquareLowL` | new, not exported |  | CUE_SQUARE_LOW |  |
| Step Square Low R *(not in the PNG)* |  | `N_StepSquareLowR` | new, not exported |  | CUE_SQUARE_LOW |  |

### Match Flow / Position idles

Idles of the positions that clips end on and the game has no idle for (those the game has are under Game originals / Position idles): 1.2 s loops, one breath.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| PARTERRE *(not in the PNG)* |  | `S_PARTERRE` | new, not exported |  | PARTERRE |  |
| TOP_RIGHT_SIDE *(not in the PNG)* |  | `S_TOP_RIGHT_SIDE` | new, not exported |  | TOP_RIGHT_SIDE |  |

## Mat Return Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Cross-Throat Success | Near-Pin | `T_CrossThroatPinfall_R_S` | existing, not exported |  | NEARFALL | A |
| Cross-Throat Fail | Top / Down | `T_CrossThroatPinfall_R_F` | existing, not exported |  | BROKEN | B |
| Left Standing Peterson Fail | Neutral | `T_StandingPeterson_L_F` | existing, not exported |  | **REAR (A held)** | B |
| Left Standing Peterson Success | Near-Pin | `T_StandingPeterson_L_S` | existing, not exported |  | NEARFALL | A |
| Right Standing Peterson Fail | Neutral | `T_StandingPeterson_R_F` | existing, not exported |  | **REAR (A held)** | B |
| Right Standing Peterson Success | Near-Pin | `T_StandingPeterson_R_S` | existing, not exported |  | NEARFALL | A |
| Sprawl - Downblock - Single-leg Fail | Neutral | `T_SingleLegShot_R_F` | new (the game had T_SingleLeg), not exported |  | NEUTRAL | B |
| Single-leg Success | Top / Down | `T_SingleLegShot_R_S` | new (the game had T_SingleLeg), not exported |  | TOP | A |
| Double-leg Success | Top / Down | `T_DoubleLegShot_S` | new (the game had T_DoubleLeg), not exported |  | TOP | A |
| Sprawl - Downblock - Double-leg Fail | Neutral | `T_DoubleLegShot_F` | new (the game had T_DoubleLeg), not exported |  | NEUTRAL | B |
| Back Heel Trip Left Fail | Neutral | `T_BackHeelTrip_L_F` | existing, not exported |  | **REAR** | B |
| Back Heel Trip Left Success | Top / Down | `T_BackHeelTrip_L_S` | existing, not exported |  | BROKEN_TURNED | A |
| Back Heel Trip Left Scrap | Top / Down | `T_BackHeelTripScrap_L` | new, not exported |  | TOP | A |
| Back Heel Trip Right Fail | Neutral | `T_BackHeelTrip_R_F` | existing, not exported |  | **REAR** | B |
| Back Heel Trip Right Success | Top / Down | `T_BackHeelTrip_R_S` | existing, not exported |  | BROKEN_TURNED | A |
| Back Heel Trip Right Scrap | Top / Down | `T_BackHeelTripScrap_R` | new, not exported |  | TOP | A |

## Near-Pin

The near-fall ladder: Near Fall 2 Points, Near Fall 3 Points, Near Fall 4 Points, then F (Pinfall). Each rung starts and ends on NEARFALL; both response windows are open until the settle (the last 0.5 s, both shoulders down). A failed escape returns to the ladder. The Peterson and the hip over hold have ladders of their own (Left / Right ... Near Fall 2 Points to ... Fall), entered from Peterson and Hip Over Success of the Top / Down series; so do the arm bar and the double arm bar holds (2026-12-04), entered from Arm Bar and Double Arm Bar Success of the Pin Series, and the spladle hold (2026-12-04), entered from Spladle Success of the Left / Right Legs In Series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Near Fall 2 Points *(not in the PNG)* | Near Fall 3 Points | `T_NearFall2` | new, not exported |  | NEARFALL |  |
| Near Fall 3 Points *(not in the PNG)* | Near Fall 4 Points | `T_NearFall3` | new, not exported |  | NEARFALL |  |
| Near Fall 4 Points *(not in the PNG)* | F (Pinfall) | `T_NearFall4` | new, not exported |  | NEARFALL |  |
| Neck Bridge Fail | Near-Pin | `T_NeckBridge_F` | new (the game had T_BridgeTurn), not exported |  | NEARFALL (A bottom) | B |
| Neck Bridge Success | Top / Down | `T_NeckBridge_S` | new (the game had T_BridgeTurn), not exported |  | TOP (A bottom) | A |
| Turn in Fail | Near-Pin | `T_TurnIn_R_F` | new, not exported |  | NEARFALL (A bottom) | B |
| Turn in Success | Top / Down | `T_TurnIn_R_S` | new, not exported |  | TOP (A bottom) | A |
| Turn out Fail | Near-Pin | `T_TurnOut_R_F` | new, not exported |  | NEARFALL (A bottom) | B |
| Turn out Success | Top / Down | `T_TurnOut_R_S` | new, not exported |  | TOP (A bottom) | A |
| TF (Tech Fall) | To_The_Starting_Line_Done | `T_TechFall` | new, not exported |  | TECH_END |  |
| F (Pinfall) | To_The_Starting_Line_Done | `T_Pinfall` | new (the game had T_PinPressure), not exported |  | FALL_END |  |
| Left Peterson Near Fall 2 Points *(not in the PNG)* | Left Peterson Near Fall 3 Points | `T_PetersonNearFall2_L` | new, not exported |  | PETERSON_HOLD |  |
| Left Peterson Near Fall 3 Points *(not in the PNG)* | Left Peterson Near Fall 4 Points | `T_PetersonNearFall3_L` | new, not exported |  | PETERSON_HOLD |  |
| Left Peterson Near Fall 4 Points *(not in the PNG)* | Left Peterson Fall | `T_PetersonNearFall4_L` | new, not exported |  | PETERSON_HOLD |  |
| Left Peterson Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_PetersonFall_L` | new, not exported |  | PETERSON_FALL_END |  |
| Left Hip Over Near Fall 2 Points *(not in the PNG)* | Left Hip Over Near Fall 3 Points | `T_HipOverNearFall2_L` | new, not exported |  | HIPOVER_HOLD |  |
| Left Hip Over Near Fall 3 Points *(not in the PNG)* | Left Hip Over Near Fall 4 Points | `T_HipOverNearFall3_L` | new, not exported |  | HIPOVER_HOLD |  |
| Left Hip Over Near Fall 4 Points *(not in the PNG)* | Left Hip Over Fall | `T_HipOverNearFall4_L` | new, not exported |  | HIPOVER_HOLD |  |
| Left Hip Over Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_HipOverFall_L` | new, not exported |  | HIPOVER_FALL_END |  |
| Right Peterson Near Fall 2 Points *(not in the PNG)* | Right Peterson Near Fall 3 Points | `T_PetersonNearFall2_R` | new, not exported |  | PETERSON_HOLD |  |
| Right Peterson Near Fall 3 Points *(not in the PNG)* | Right Peterson Near Fall 4 Points | `T_PetersonNearFall3_R` | new, not exported |  | PETERSON_HOLD |  |
| Right Peterson Near Fall 4 Points *(not in the PNG)* | Right Peterson Fall | `T_PetersonNearFall4_R` | new, not exported |  | PETERSON_HOLD |  |
| Right Peterson Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_PetersonFall_R` | new, not exported |  | PETERSON_FALL_END |  |
| Right Hip Over Near Fall 2 Points *(not in the PNG)* | Right Hip Over Near Fall 3 Points | `T_HipOverNearFall2_R` | new, not exported |  | HIPOVER_HOLD |  |
| Right Hip Over Near Fall 3 Points *(not in the PNG)* | Right Hip Over Near Fall 4 Points | `T_HipOverNearFall3_R` | new, not exported |  | HIPOVER_HOLD |  |
| Right Hip Over Near Fall 4 Points *(not in the PNG)* | Right Hip Over Fall | `T_HipOverNearFall4_R` | new, not exported |  | HIPOVER_HOLD |  |
| Right Hip Over Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_HipOverFall_R` | new, not exported |  | HIPOVER_FALL_END |  |
| Left Arm Bar Near Fall 2 Points *(not in the PNG)* | Left Arm Bar Near Fall 3 Points | `T_ArmBarNearFall2_L` | new, not exported |  | ARMBAR_NEAR |  |
| Left Arm Bar Near Fall 3 Points *(not in the PNG)* | Left Arm Bar Near Fall 4 Points | `T_ArmBarNearFall3_L` | new, not exported |  | ARMBAR_NEAR |  |
| Left Arm Bar Near Fall 4 Points *(not in the PNG)* | Left Arm Bar Fall | `T_ArmBarNearFall4_L` | new, not exported |  | ARMBAR_NEAR |  |
| Left Arm Bar Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_ArmBarFall_L` | new, not exported |  | FALL_END |  |
| Left Double Arm Bar Near Fall 2 Points *(not in the PNG)* | Left Double Arm Bar Near Fall 3 Points | `T_DoubleArmBarNearFall2_L` | new, not exported |  | ARMBAR_DOUBLE |  |
| Left Double Arm Bar Near Fall 3 Points *(not in the PNG)* | Left Double Arm Bar Near Fall 4 Points | `T_DoubleArmBarNearFall3_L` | new, not exported |  | ARMBAR_DOUBLE |  |
| Left Double Arm Bar Near Fall 4 Points *(not in the PNG)* | Left Double Arm Bar Fall | `T_DoubleArmBarNearFall4_L` | new, not exported |  | ARMBAR_DOUBLE |  |
| Left Double Arm Bar Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_DoubleArmBarFall_L` | new, not exported |  | FALL_END |  |
| Right Arm Bar Near Fall 2 Points *(not in the PNG)* | Right Arm Bar Near Fall 3 Points | `T_ArmBarNearFall2_R` | new, not exported |  | ARMBAR_NEAR |  |
| Right Arm Bar Near Fall 3 Points *(not in the PNG)* | Right Arm Bar Near Fall 4 Points | `T_ArmBarNearFall3_R` | new, not exported |  | ARMBAR_NEAR |  |
| Right Arm Bar Near Fall 4 Points *(not in the PNG)* | Right Arm Bar Fall | `T_ArmBarNearFall4_R` | new, not exported |  | ARMBAR_NEAR |  |
| Right Arm Bar Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_ArmBarFall_R` | new, not exported |  | FALL_END |  |
| Right Double Arm Bar Near Fall 2 Points *(not in the PNG)* | Right Double Arm Bar Near Fall 3 Points | `T_DoubleArmBarNearFall2_R` | new, not exported |  | ARMBAR_DOUBLE |  |
| Right Double Arm Bar Near Fall 3 Points *(not in the PNG)* | Right Double Arm Bar Near Fall 4 Points | `T_DoubleArmBarNearFall3_R` | new, not exported |  | ARMBAR_DOUBLE |  |
| Right Double Arm Bar Near Fall 4 Points *(not in the PNG)* | Right Double Arm Bar Fall | `T_DoubleArmBarNearFall4_R` | new, not exported |  | ARMBAR_DOUBLE |  |
| Right Double Arm Bar Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_DoubleArmBarFall_R` | new, not exported |  | FALL_END |  |
| Far Cradle Near Fall 2 Points *(not in the PNG)* | Far Cradle Near Fall 3 Points | `T_FarCradleNearFall2` | new, not exported |  | CRADLE_PIN_FAR |  |
| Far Cradle Near Fall 3 Points *(not in the PNG)* | Far Cradle Near Fall 4 Points | `T_FarCradleNearFall3` | new, not exported |  | CRADLE_PIN_FAR |  |
| Far Cradle Near Fall 4 Points *(not in the PNG)* | Far Cradle Fall | `T_FarCradleNearFall4` | new, not exported |  | CRADLE_PIN_FAR |  |
| Far Cradle Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_FarCradleFall` | new, not exported |  | CRADLE_FALL_END |  |
| Near Cradle Near Fall 2 Points *(not in the PNG)* | Near Cradle Near Fall 3 Points | `T_NearCradleNearFall2` | new, not exported |  | CRADLE_PIN |  |
| Near Cradle Near Fall 3 Points *(not in the PNG)* | Near Cradle Near Fall 4 Points | `T_NearCradleNearFall3` | new, not exported |  | CRADLE_PIN |  |
| Near Cradle Near Fall 4 Points *(not in the PNG)* | Near Cradle Fall | `T_NearCradleNearFall4` | new, not exported |  | CRADLE_PIN |  |
| Near Cradle Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_NearCradleFall` | new, not exported |  | CRADLE_FALL_END |  |
| Left Tilt Near Fall 2 Points *(not in the PNG)* | Left Tilt Near Fall 3 Points | `T_TiltNearFall2_L` | new, not exported |  | TILT_PIN |  |
| Left Tilt Near Fall 3 Points *(not in the PNG)* | Left Tilt Near Fall 4 Points | `T_TiltNearFall3_L` | new, not exported |  | TILT_PIN |  |
| Left Tilt Near Fall 4 Points *(not in the PNG)* | Left Tilt Fall | `T_TiltNearFall4_L` | new, not exported |  | TILT_PIN |  |
| Left Tilt Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_TiltFall_L` | new, not exported |  | TILT_FALL_END |  |
| Right Tilt Near Fall 2 Points *(not in the PNG)* | Right Tilt Near Fall 3 Points | `T_TiltNearFall2_R` | new, not exported |  | TILT_PIN |  |
| Right Tilt Near Fall 3 Points *(not in the PNG)* | Right Tilt Near Fall 4 Points | `T_TiltNearFall3_R` | new, not exported |  | TILT_PIN |  |
| Right Tilt Near Fall 4 Points *(not in the PNG)* | Right Tilt Fall | `T_TiltNearFall4_R` | new, not exported |  | TILT_PIN |  |
| Right Tilt Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_TiltFall_R` | new, not exported |  | TILT_FALL_END |  |
| Left Spladle Near Fall 2 Points *(not in the PNG)* | Left Spladle Near Fall 3 Points | `T_SpladleNearFall2_L` | new, not exported |  | SPLADLE |  |
| Left Spladle Near Fall 3 Points *(not in the PNG)* | Left Spladle Near Fall 4 Points | `T_SpladleNearFall3_L` | new, not exported |  | SPLADLE |  |
| Left Spladle Near Fall 4 Points *(not in the PNG)* | Left Spladle Fall | `T_SpladleNearFall4_L` | new, not exported |  | SPLADLE |  |
| Left Spladle Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_SpladleFall_L` | new, not exported |  | SPLADLE_FALL_END |  |
| Right Spladle Near Fall 2 Points *(not in the PNG)* | Right Spladle Near Fall 3 Points | `T_SpladleNearFall2_R` | new, not exported |  | SPLADLE |  |
| Right Spladle Near Fall 3 Points *(not in the PNG)* | Right Spladle Near Fall 4 Points | `T_SpladleNearFall3_R` | new, not exported |  | SPLADLE |  |
| Right Spladle Near Fall 4 Points *(not in the PNG)* | Right Spladle Fall | `T_SpladleNearFall4_R` | new, not exported |  | SPLADLE |  |
| Right Spladle Fall *(not in the PNG)* | To_The_Starting_Line_Done | `T_SpladleFall_R` | new, not exported |  | SPLADLE_FALL_END |  |
| Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBase` | new, not exported |  | TOP |  |
| Left Peterson Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBasePeterson_L` | new, not exported |  | TOP |  |
| Left Hip Over Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBaseHipOver_L` | new, not exported |  | TOP |  |
| Left Arm Bar Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBaseArmBar_L` | new, not exported |  | TOP |  |
| Left Double Arm Bar Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBaseDoubleArmBar_L` | new, not exported |  | TOP |  |
| Left Tilt Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBaseTilt_L` | new, not exported |  | TOP |  |
| Right Peterson Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBasePeterson_R` | new, not exported |  | TOP |  |
| Right Hip Over Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBaseHipOver_R` | new, not exported |  | TOP |  |
| Right Arm Bar Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBaseArmBar_R` | new, not exported |  | TOP |  |
| Right Double Arm Bar Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBaseDoubleArmBar_R` | new, not exported |  | TOP |  |
| Right Tilt Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBaseTilt_R` | new, not exported |  | TOP |  |
| Far Cradle Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBaseFarCradle` | new, not exported |  | TOP |  |
| Near Cradle Build to Base *(not in the PNG)* | Top / Down | `T_BuildToBaseNearCradle` | new, not exported |  | TOP |  |
| Escape Left Peterson Fail | Near-Pin | `T_EscapePeterson_L_F` | new, not exported |  | PETERSON_HOLD (A held) | B |
| Escape Left Peterson Success | Top / Down | `T_EscapePeterson_L_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Left Peterson Scrap Fail | Top / Down | `T_EscapePetersonScrap_L_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Left Peterson Scrap Success | Top / Down | `T_EscapePetersonScrap_L_S` | new, not exported |  | TOP | A |
| Escape Right Peterson Fail | Near-Pin | `T_EscapePeterson_R_F` | new, not exported |  | PETERSON_HOLD (A held) | B |
| Escape Right Peterson Success | Top / Down | `T_EscapePeterson_R_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Right Peterson Scrap Fail | Top / Down | `T_EscapePetersonScrap_R_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Right Peterson Scrap Success | Top / Down | `T_EscapePetersonScrap_R_S` | new, not exported |  | TOP | A |
| Escape Left Tilt Fail |  | `T_NearPinEscapeTilt_L_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Left Tilt Success | Top / Down | `T_NearPinEscapeTilt_L_S` | new, not exported |  | TOP | A |
| Escape Left Tilt Scrap Fail | Top / Down | `T_EscapeTiltScrap_L_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Left Tilt Scrap Success | Top / Down | `T_EscapeTiltScrap_L_S` | new, not exported |  | TOP | A |
| Escape Right Tilt Fail | Top / Down | `T_NearPinEscapeTilt_R_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Right Tilt Success | Top / Down | `T_NearPinEscapeTilt_R_S` | new, not exported |  | TOP | A |
| Escape Right Tilt Scrap Fail | Top / Down | `T_EscapeTiltScrap_R_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Right Tilt Scrap Success | Top / Down | `T_EscapeTiltScrap_R_S` | new, not exported |  | TOP | A |
| Escape Left Hip Over Near-Pin Fail *(not in the PNG)* | Near-Pin | `T_EscapeHipOver_L_F` | new, not exported |  | HIPOVER_HOLD (A held) | B |
| Escape Left Hip Over Near-Pin Success *(not in the PNG)* | Top / Down | `T_EscapeHipOver_L_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Right Hip Over Near-Pin Fail *(PNG: "Escape Hip Over Near-Pin Fail")* | Near-Pin | `T_EscapeHipOver_R_F` | new, not exported |  | HIPOVER_HOLD (A held) | B |
| Escape Right Hip Over Near-Pin Success *(PNG: "Escape Hip Over Near-Pin Success")* | Top / Down | `T_EscapeHipOver_R_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Hip Over Near-Pin Scrap Success | Top / Down | `T_EscapeHipOverScrap_R_S` | new, not exported |  | TOP | A |

## Reversal Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Reversal Success | Top / Down | `T_Reversal_R_S` | existing, not exported |  | TOP | A |
| Reversal Fail |  | `T_Reversal_R_F` | existing, not exported |  | TOP (A bottom) | B |
| ↳ Escape Fail | Top / Down | `T_StandupEscape_R_F` | existing, not exported |  | TOP (A bottom) | B |
| ↳ Escape Success | Neutral | `T_StandupEscape_R_S` | existing, not exported |  | NEUTRAL | A |

## Leg Lace Success

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Leg Lace Hold Fail | Top / Bottom | `T_AnkleLace_R_F` | existing, not exported |  | TOP | B |
| Leg Lace Success | Leg Lace Success | `T_AnkleLace_R_S` | existing, not exported |  | LACE | A |
| TF (Tech Fall) | To_The_Starting_Line_Done | `T_TechFallLace` | new, not exported |  | TECH_END_LACE |  |

## Pin Series

The entry to Near-Pin (merged 2026-12-01): a successful turn goes straight on to the near-fall ladder, with no response window between them.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Arm Bar Fail | Neutral | `T_ArmBarLate_R_F` | existing, not exported |  | NEUTRAL | B |
| Arm Bar Success | Right Arm Bar Near Fall 2 Points | `T_ArmBarLate_R_S` | existing, not exported |  | ARMBAR_NEAR | A |
| Double Arm Bar Fail *(not in the PNG)* | Neutral | `T_DoubleArmBarLate_F` | existing, not exported |  | NEUTRAL | B |
| Double Arm Bar Success *(not in the PNG)* | Right Double Arm Bar Near Fall 2 Points | `T_DoubleArmBarLate_S` | existing, not exported |  | ARMBAR_DOUBLE | A |
| Left Far Arm Bar Fail *(not in the PNG)* | Neutral | `T_FarArmBarLate_L_F` | new, not exported |  | NEUTRAL | B |
| Left Far Arm Bar Success *(not in the PNG)* | Far Arm Bar Hop Over (mirror image) | `T_FarArmBarLate_L_S` | new, not exported |  | ARMBAR_FAR | A |
| Right Far Arm Bar Fail *(not in the PNG)* | Neutral | `T_FarArmBarLate_R_F` | new, not exported |  | NEUTRAL | B |
| Right Far Arm Bar Success *(not in the PNG)* | Far Arm Bar Hop Over | `T_FarArmBarLate_R_S` | new, not exported |  | ARMBAR_FAR | A |
| Far Cradle Fail | Top / Down | `T_FarsideCradleLate_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Far Cradle Success | Far Cradle Near Fall 2 Points | `T_FarsideCradleLate_R_S` | existing, not exported |  | CRADLE | A |
| Near Cradle Fail | Top / Down | `T_NearsideCradleLate_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Near Cradle Success | Near Cradle Near Fall 2 Points | `T_NearsideCradleLate_R_S` | existing, not exported |  | CRADLE | A |
| Left Tilt Fail | Top / Down | `T_TiltLate_L_F` | existing, not exported |  | TOP (A bottom) | B |
| Left Tilt Success | Left Tilt Near Fall 2 Points | `T_TiltLate_L_S` | existing, not exported |  | TILT_HOLD | A |
| Turk Left Fail | Top / Down | `T_TurkLate_L_F` | existing, not exported |  | TOP (A bottom) | B |
| Turk Left Success | Near-Pin | `T_TurkLate_L_S` | existing, not exported |  | NEARFALL | A |
| Turk Right Fail | Top / Down | `T_TurkLate_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Turk Right Success | Near-Pin | `T_TurkLate_R_S` | existing, not exported |  | NEARFALL | A |
| Breakdown/Fail |  | `T_ArmChopBreakdown_R_F` | existing, not exported |  | TOP | B |
| Clock Expires | To_The_Starting_Line_Done / To_The_Starting_Line | `T_ClockExpiresTopDown` | new, not exported |  | STAND_OUT |  |
| Breakdown/Success | Pin Series | `T_ArmChopBreakdown_R_S` | existing, not exported |  | BROKEN | A |
| Legs-in Bar Arm Fail |  | `T_LegsInBarArm_R_F` | new, not exported |  | LEGS_RIDE | B |
| Legs-in Bar Arm Success | Near-Pin | `T_LegsInBarArm_R_S` | new, not exported |  | NEARFALL | A |
| Legs-in to Double Bar Arm Fail | Legs Series | `T_LegsInDoubleBarArm_F` | new, not exported |  | LEGS_RIDE | B |
| Legs-in to Double Bar Arm Success | Near-Pin | `T_LegsInDoubleBarArm_S` | new, not exported |  | NEARFALL | A |

## Knee Drop Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Knee Drop Single Left Fail | Neutral | `T_KneeDropSingle_L_F` | existing, not exported |  | **FRONTHEAD (A bottom)** | B |
| Knee Drop Single Left Success | Top / Down | `T_KneeDropSingle_L_S` | existing, not exported |  | **SINGLE** | A |
| Knee Drop Single Right Fail | Neutral | `T_KneeDropSingle_R_F` | existing, not exported |  | **FRONTHEAD (A bottom)** | B |
| Knee Drop Single Right Success | Top / Down | `T_KneeDropSingle_R_S` | existing, not exported |  | **SINGLE** | A |

## Single Leg Series

Leads to: Snatch Series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Knee Tap Left Fail | Neutral | `T_KneeTap_L_F` | existing, not exported |  | NEUTRAL | B |
| Knee Tap Left Success | Top / Down | `T_KneeTap_L_S` | existing, not exported |  | TOP | A |
| Knee Tap Right Fail | Neutral | `T_KneeTap_R_F` | existing, not exported |  | NEUTRAL | B |
| Knee Tap Right Success | Top / Down | `T_KneeTap_R_S` | existing, not exported |  | TOP | A |
| Low Single Left Fail | Neutral | `T_LowSingle_L_F` | existing, not exported |  | **FRONTHEAD (A bottom)** | B |
| Low Single Left Success | Top / Down | `T_LowSingle_L_S` | existing, not exported |  | TOP | A |
| Low Single Right Fail | Neutral | `T_LowSingle_R_F` | existing, not exported |  | **FRONTHEAD (A bottom)** | B |
| Low Single Right Success | Top / Down | `T_LowSingle_R_S` | existing, not exported |  | TOP | A |

## Double Leg Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Blast Double Fail | Neutral | `T_BlastDouble_F` | existing, not exported |  | **FRONTHEAD (A bottom)** | B |
| Blast Double Success | Top / Down | `T_BlastDouble_S` | existing, not exported |  | **NEARFALL** | A |
| Blast Double Scrap Fail | Top / Down | `T_BlastDoubleScrap_F` | new, not exported |  | TOP (A bottom) | B |
| Blast Double Scrap Success | Top / Down | `T_BlastDoubleScrap_S` | new, not exported |  | TOP | A |
| Blast Double Scrap Stalemate | Neutral | `T_BlastDoubleScrapStalemate` | new, not exported |  | NEUTRAL |  |

## Gut Wrench Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| High Gut Left Fail | Top / Down | `T_HighGutFail_L` | new, not exported |  | TOP (A bottom) | B |
| High Gut Left Success | Top / Down | `T_HighGut_L_S` | existing, not exported |  | **GUT** | A |
| High Gut Right Fail | Top / Down | `T_HighGutFail_R` | new, not exported |  | TOP (A bottom) | B |
| High Gut Right Success | Top / Down | `T_HighGut_R_S` | existing, not exported |  | **GUT** | A |
| Mid Gut Left Fail | Top / Down | `T_MidGutFail_L` | new, not exported |  | TOP (A bottom) | B |
| Mid Gut Left Success | Top / Down | `T_MidGut_L_S` | existing, not exported |  | **GUT** | A |
| Mid Gut Right Fail | Top / Down | `T_MidGutFail_R` | new, not exported |  | TOP (A bottom) | B |
| Mid Gut Right Success | Top / Down | `T_MidGut_R_S` | existing, not exported |  | **GUT** | A |
| Low Gut Left Fail | Top / Down | `T_LowGutFail_L` | new, not exported |  | TOP (A bottom) | B |
| Low Gut Left Success | Top / Down | `T_LowGutWrench_L_S` | existing, not exported |  | **GUT** | A |
| Low Gut Right Fail | Top / Down | `T_LowGutFail_R` | new, not exported |  | TOP (A bottom) | B |
| Low Gut Right Success | Top / Down | `T_LowGutWrench_R_S` | existing, not exported |  | **GUT** | A |

## Far Cradle Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Far Cradle Fail | Near-Pin | `T_EscapeFarCradlePin_F` | new, not exported |  | CRADLE_PIN_FAR (A held) | B |
| Escape Far Cradle Success | Reversal Series | `T_EscapeFarCradlePin_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Far Cradle Scrap Fail | Top / Down | `T_EscapeFarCradlePinScrap_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Far Cradle Scrap Success | Top / Down | `T_EscapeFarCradlePinScrap_S` | new, not exported |  | TOP | A |

## Near Cradle Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Near Cradle Fail | Near-Pin | `T_EscapeNearCradlePin_F` | new, not exported |  | CRADLE_PIN (A held) | B |
| Escape Near Cradle Success | Reversal Series | `T_EscapeNearCradlePin_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Near Cradle Scrap Fail | Top / Down | `T_EscapeNearCradlePinScrap_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Near Cradle Scrap Success | Top / Down | `T_EscapeNearCradlePinScrap_S` | new, not exported |  | TOP | A |

## Near Arm Bar Series

The PNG reaches this series as "Arm Bar Series". The escapes of the arm bar's ladder (Left / Right Arm Bar Near Fall ... in Near-Pin).

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Near Arm Bar Fail | Near-Pin | `T_EscapeNearArmBar_F` | new, not exported |  | ARMBAR_NEAR (A held) | B |
| Escape Near Arm Bar Success | Top / Down | `T_EscapeNearArmBar_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Near Arm Bar Scrap Fail | Top / Down | `T_EscapeNearArmBarScrap_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Near Arm Bar Scrap Success | Top / Down | `T_EscapeNearArmBarScrap_S` | new, not exported |  | TOP | A |

## Far Arm Bar Series

A hops over B to the near side and keeps the bar (Far Arm Bar Hop Over), then the near arm bar's ladder plays out: the clip on ARMBAR_FAR leads to Left Arm Bar Near Fall 2 Points, its mirror image to Right Arm Bar Near Fall 2 Points. A response by B before the hop leads to the escapes; Escape Fail ends in the far hold and leads to the hop. Reached from Left / Right Far Arm Bar Success of the Pin and the Par Terre Series (2026-12-04): Right ends on ARMBAR_FAR and leads to Far Arm Bar Hop Over, Left on its mirror image and leads to Far Arm Bar Hop Over (mirror image), whose escapes are the (mirror image) rows.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Far Arm Bar Hop Over *(not in the PNG)* | Left Arm Bar Near Fall 2 Points | `T_FarArmBarHopOver_R` | new, not exported |  | ARMBAR_NEAR (mirror image) |  |
| Far Arm Bar Hop Over (mirror image) *(not in the PNG)* | Right Arm Bar Near Fall 2 Points | `T_FarArmBarHopOver_L` | new, not exported |  | ARMBAR_NEAR (mirror image) |  |
| Escape Far Arm Bar Fail | Far Arm Bar Hop Over | `T_EscapeFarArmBar_F` | new, not exported |  | ARMBAR_FAR (A held) | B |
| Escape Far Arm Bar Success | Top / Down | `T_EscapeFarArmBar_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Far Arm Bar Scrap Fail | Top / Down | `T_EscapeFarArmBarScrap_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Far Arm Bar Scrap Success | Top / Down | `T_EscapeFarArmBarScrap_S` | new, not exported |  | TOP | A |
| Escape Far Arm Bar (mirror image) Fail *(not in the PNG)* | Far Arm Bar Hop Over (mirror image) | `T_EscapeFarArmBar_Mirror_F` | new, not exported |  | ARMBAR_FAR (A held) | B |
| Escape Far Arm Bar (mirror image) Success *(not in the PNG)* | Top / Down | `T_EscapeFarArmBar_Mirror_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Far Arm Bar (mirror image) Scrap Fail *(not in the PNG)* | Top / Down | `T_EscapeFarArmBarScrap_Mirror_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Far Arm Bar (mirror image) Scrap Success *(not in the PNG)* | Top / Down | `T_EscapeFarArmBarScrap_Mirror_S` | new, not exported |  | TOP | A |

## Double Arm Bar Series

The escapes of the double arm bar's ladder (Left / Right Double Arm Bar Near Fall ... in Near-Pin).

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Double Arm Bar Fail | Near-Pin | `T_EscapeDoubleArmBar_F` | new, not exported |  | ARMBAR_DOUBLE (A held) | B |
| Escape Double Arm Bar Success | Top / Down | `T_EscapeDoubleArmBar_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Double Arm Bar Scrap Fail | Top / Down | `T_EscapeDoubleArmBarScrap_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Double Arm Bar Scrap Success | Top / Down | `T_EscapeDoubleArmBarScrap_S` | new, not exported |  | TOP | A |

## Spladle Series

Not in the PNG. The escapes of the spladle's ladder (Left / Right Spladle Near Fall ... in Near-Pin).

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Left Spladle Fail *(not in the PNG)* | Near-Pin | `T_EscapeSpladle_L_F` | new, not exported |  | SPLADLE (A held) | B |
| Escape Left Spladle Success *(not in the PNG)* | Top / Down | `T_EscapeSpladle_L_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Left Spladle Scrap Fail *(not in the PNG)* | Top / Down | `T_EscapeSpladleScrap_L_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Left Spladle Scrap Success *(not in the PNG)* | Top / Down | `T_EscapeSpladleScrap_L_S` | new, not exported |  | TOP_TURNED | A |
| Escape Right Spladle Fail *(not in the PNG)* | Near-Pin | `T_EscapeSpladle_R_F` | new, not exported |  | SPLADLE (A held) | B |
| Escape Right Spladle Success *(not in the PNG)* | Top / Down | `T_EscapeSpladle_R_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Right Spladle Scrap Fail *(not in the PNG)* | Top / Down | `T_EscapeSpladleScrap_R_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Right Spladle Scrap Success *(not in the PNG)* | Top / Down | `T_EscapeSpladleScrap_R_S` | new, not exported |  | TOP_TURNED | A |

## Left Peterson Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Left Peterson Fail | Near-Pin | `T_EscapePeterson_L_F` | new, not exported |  | PETERSON_HOLD (A held) | B |
| Escape Left Peterson Success | Reversal Series | `T_EscapePeterson_L_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Left Peterson Scrap Fail | Top / Down | `T_EscapePetersonScrap_L_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Left Peterson Scrap Success | Top / Down | `T_EscapePetersonScrap_L_S` | new, not exported |  | TOP | A |

## Right Peterson Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Right Peterson Fail | Near-Pin | `T_EscapePeterson_R_F` | new, not exported |  | PETERSON_HOLD (A held) | B |
| Escape Right Peterson Success | Reversal Series | `T_EscapePeterson_R_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Right Peterson Scrap Fail | Top / Down | `T_EscapePetersonScrap_R_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Right Peterson Scrap Success | Top / Down | `T_EscapePetersonScrap_R_S` | new, not exported |  | TOP | A |

## Left Hip Over Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Left Hip Over Fail | Near-Pin | `T_EscapeHipOver_L_F` | new, not exported |  | HIPOVER_HOLD (A held) | B |
| Escape Left Hip Over Success | Reversal Series | `T_EscapeHipOver_L_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Left Hip Over Scrap Fail | Top / Down | `T_EscapeHipOverScrap_L_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Left Hip Over Scrap Success | Top / Down | `T_EscapeHipOverScrap_L_S` | new, not exported |  | TOP | A |

## Right Hip Over Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Right Hip Over Fail | Near-Pin | `T_EscapeHipOver_R_F` | new, not exported |  | HIPOVER_HOLD (A held) | B |
| Escape Right Hip Over Success | Reversal Series | `T_EscapeHipOver_R_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Right Hip Over Scrap Fail | Top / Down | `T_EscapeHipOverScrap_R_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Right Hip Over Scrap Success | Top / Down | `T_EscapeHipOverScrap_R_S` | new, not exported |  | TOP | A |

## Left Tilt Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Left Tilt Fail | Near-Pin | `T_EscapeTiltPin_L_F` | new, not exported |  | TILT_PIN (A held) | B |
| Escape Left Tilt Success | Reversal Series | `T_EscapeTiltPin_L_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Left Tilt Scrap Fail | Top / Down | `T_EscapeTiltPinScrap_L_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Left Tilt Scrap Success | Top / Down | `T_EscapeTiltPinScrap_L_S` | new, not exported |  | TOP | A |

## Right Tilt Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Escape Right Tilt Fail | Near-Pin | `T_EscapeTiltPin_R_F` | new, not exported |  | TILT_PIN (A held) | B |
| Escape Right Tilt Success | Reversal Series | `T_EscapeTiltPin_R_S` | new, not exported |  | TOP (A bottom) | A |
| Escape Right Tilt Scrap Fail | Top / Down | `T_EscapeTiltPinScrap_R_F` | new, not exported |  | TOP (A bottom) | B |
| Escape Right Tilt Scrap Success | Top / Down | `T_EscapeTiltPinScrap_R_S` | new, not exported |  | TOP | A |

## Left Legs In Series

The PNG also calls it "Left Legs Series".

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Left Legs-In Turn Left Fail | Pin Series | `T_SideLegsTurnSame_L_F` | new, not exported |  | BROKEN | B |
| Left Legs-In Turn Left Success | Near-Pin | `T_SideLegsTurnSame_L_S` | new, not exported |  | NEARFALL | A |
| Escape Left Legs Fail |  | `T_EscapeSideLegs_L_F` | new, not exported |  | SIDE_LEGS_RIDE (A bottom) | B |
| Escape a Leg Success | Top / Down | `T_EscapeALegSide_L` | new, not exported |  | TOP (A bottom) | A |
| Escape Left Legs Success | Reversal Series | `T_EscapeSideLegs_L_S` | new, not exported |  | TOP (A bottom) | A |
| Left Legs-In Turn Right Fail | Pin Series | `T_SideLegsTurnAway_L_F` | new, not exported |  | BROKEN | B |
| Left Legs-In Turn Right Success | Near-Pin | `T_SideLegsTurnAway_L_S` | new, not exported |  | NEARFALL | A |
| Left Legs-In Spladle Fail *(not in the PNG)* | Top / Down | `T_Spladle_L_F` | existing, not exported |  | TOP_RIGHT_SIDE | B |
| Left Legs-In Spladle Success *(not in the PNG)* | Left Spladle Near Fall 2 Points | `T_Spladle_L_S` | existing, not exported |  | SPLADLE | A |

## Legs Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Legs-In Turn Left Fail | Pin Series | `T_LegsTurn_L_F` | new, not exported |  | BROKEN | B |
| Legs-In Turn Left Success | Near-Pin | `T_LegsTurn_L_S` | new, not exported |  | NEARFALL | A |
| Legs-In Turn Right Fail | Pin Series | `T_LegsTurn_R_F` | new, not exported |  | BROKEN | B |
| Legs-In Turn Right Success | Near-Pin | `T_LegsTurn_R_S` | new, not exported |  | NEARFALL | A |
| Escape Legs Fail |  | `T_EscapeLegs_F` | new, not exported |  | LEGS_RIDE (A bottom) | B |
| Escape a Leg Success | Top / Down | `T_EscapeALeg` | new, not exported |  | TOP (A bottom) | A |
| Escape Legs Success | Reversal Series | `T_EscapeLegs_S` | new, not exported |  | TOP (A bottom) | A |

## Right Legs In Series

The PNG also calls it "Right Legs Series".

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Right Legs-In Turn Left Fail | Pin Series | `T_SideLegsTurnAway_R_F` | new, not exported |  | BROKEN | B |
| Right Legs-In Turn Left Success | Near-Pin | `T_SideLegsTurnAway_R_S` | new, not exported |  | NEARFALL | A |
| Escape Right Legs Fail |  | `T_EscapeSideLegs_R_F` | new, not exported |  | SIDE_LEGS_RIDE (A bottom) | B |
| Escape a Leg Success | Top / Down | `T_EscapeALegSide_R` | new, not exported |  | TOP (A bottom) | A |
| Escape Right Legs Success | Reversal Series | `T_EscapeSideLegs_R_S` | new, not exported |  | TOP (A bottom) | A |
| Right Legs-In Turn Right Fail | Pin Series | `T_SideLegsTurnSame_R_F` | new, not exported |  | BROKEN | B |
| Right Legs-In Turn Right Success | Near-Pin | `T_SideLegsTurnSame_R_S` | new, not exported |  | NEARFALL | A |
| Right Legs-In Spladle Fail *(not in the PNG)* | Top / Down | `T_Spladle_R_F` | existing, not exported |  | TOP_RIGHT_SIDE | B |
| Right Legs-In Spladle Success *(not in the PNG)* | Right Spladle Near Fall 2 Points | `T_Spladle_R_S` | existing, not exported |  | SPLADLE | A |

## Top-Down

Leads to: Par Terre Series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Out of Bounds | To_The_Starting_Line (Top / Down) | `T_OutOfBoundsTopDown` | new, not exported |  | STAND_OUT |  |
| Breakdown/Fail |  | `T_ArmChopBreakdown_R_F` | existing, not exported |  | TOP | B |
| Clock Expires | To_The_Starting_Line_Done / To_The_Starting_Line | `T_ClockExpiresTopDown` | new, not exported |  | STAND_OUT |  |
| Breakdown/Success | Pin Series | `T_ArmChopBreakdown_R_S` | existing, not exported |  | BROKEN | A |
| Standup Fail |  | `T_StandupEscape_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Standup Success |  | `T_StandupEscape_R_S` | existing, not exported |  | NEUTRAL | A |
| Left Switch Fail |  | `T_Reversal_L_F` | existing, not exported |  | TOP (A bottom) | B |
| Left Switch Success |  | `T_Reversal_L_S` | existing, not exported |  | TOP | A |
| Right Switch Fail |  | `T_Reversal_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Right Switch Success |  | `T_Reversal_R_S` | existing, not exported |  | TOP | A |
| Left Sit Roll Fail |  | `T_SitRoll_L_F` | existing, not exported |  | TOP (A bottom) | B |
| Left Sit Roll Success |  | `T_SitRoll_L_S` | existing, not exported |  | NEARFALL | A |
| Right Sit Roll Fail |  | `T_SitRoll_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Right Sit Roll Success |  | `T_SitRoll_R_S` | existing, not exported |  | NEARFALL | A |
| Granby Roll Fail |  | `T_GranbyRoll_R_F` | existing, not exported |  | BROKEN (A bottom) | B |
| Granby Roll Success | Neutral | `T_GranbyRoll_R_S` | existing, not exported |  | NEUTRAL | A |
| Sit Out Fail | Top / Down | `T_SitOutTurn_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Sit Out Success | Suck Back Series | `T_SitOutTurn_R_S` | existing, not exported |  | NEUTRAL | A |
| Left Peterson Fail |  | `T_Peterson_L_F` | new, not exported |  | TOP (A bottom) | B |
| Left Peterson Success | Left Peterson Near Fall 2 Points | `T_Peterson_L_S` | new, not exported |  | PETERSON_HOLD | A |
| Right Peterson Fail |  | `T_Peterson_R_F` | new, not exported |  | TOP (A bottom) | B |
| Right Peterson Success | Right Peterson Near Fall 2 Points | `T_Peterson_R_S` | new, not exported |  | PETERSON_HOLD | A |
| Left Hip Over Fail |  | `T_HipOver_L_F` | new, not exported |  | TOP (A bottom) | B |
| Left Hip Over Success | Left Hip Over Near Fall 2 Points | `T_HipOver_L_S` | new, not exported |  | HIPOVER_HOLD | A |
| Right Hip Over Fail |  | `T_HipOver_R_F` | new, not exported |  | TOP (A bottom) | B |
| Right Hip Over Success | Right Hip Over Near Fall 2 Points | `T_HipOver_R_S` | new, not exported |  | HIPOVER_HOLD | A |

## Suck Back Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Hip Heist Fail | Near-Pin | `T_LowLegOutHighLegBack_R_F` | existing, not exported |  | **TOP (A bottom)** | B |
| Hip Heist Success | Mat Return Series | `T_LowLegOutHighLegBack_R_S` | existing, not exported |  | **NEUTRAL** | A |
| Suck Back Fail | Mat Return Series | `T_SuckBack_R_F` | existing, not exported |  | REAR | B |
| Suck Back Success | Near-Pin | `T_SuckBack_R_S` | existing, not exported |  | **TOP** | A |
| Left Legs-In Fail | Reversal Series | `T_SideLegsInEntry_L_F` | new, not exported |  | TOP | B |
| Left Legs-In Success | Left Legs Series | `T_SideLegsInEntry_L_S` | new, not exported |  | SIDE_LEGS_RIDE | A |
| Right Legs-In Fail | Reversal Series | `T_SideLegsInEntry_R_F` | new, not exported |  | TOP | B |
| Right Legs-In Success | Right Legs Series | `T_SideLegsInEntry_R_S` | new, not exported |  | SIDE_LEGS_RIDE | A |
| Legs-in Fail | Escape Legs Series | `T_LegsInEntry_F` | new, not exported |  | TOP | B |
| Legs-in Success | Legs Series | `T_LegsInEntry_S` | new, not exported |  | LEGS_RIDE | A |

## Par Terre Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Gut Success | Gut Wrench Series | `T_GutWrench_R_S` | existing, not exported |  | GUT | A |
| Gut Fail | Reversal Series | `T_GutWrench_R_F` | existing, not exported |  | **PARTERRE** | B |
| Leg Lace Fail |  | `T_LegLace_R_F` | new, not exported |  | PARTERRE | B |
| Leg Lace Success | Leg Lace Success | `T_LegLace_R_S` | new, not exported |  | LACE | A |
| Standup Fail |  | `T_StandupEscape_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Standup Success | Mat Return Series | `T_StandupEscape_R_S` | existing, not exported |  | **NEUTRAL** | A |
| Arm Bar Fail | Neutral | `T_ArmBarLate_R_F` | existing, not exported |  | NEUTRAL | B |
| Arm Bar Success | Right Arm Bar Near Fall 2 Points | `T_ArmBarLate_R_S` | existing, not exported |  | ARMBAR_NEAR | A |
| Left Far Arm Bar Fail *(not in the PNG)* | Neutral | `T_FarArmBarParTerreLate_L_F` | new, not exported |  | NEUTRAL | B |
| Left Far Arm Bar Success *(not in the PNG)* | Far Arm Bar Hop Over (mirror image) | `T_FarArmBarParTerreLate_L_S` | new, not exported |  | ARMBAR_FAR | A |
| Right Far Arm Bar Fail *(not in the PNG)* | Neutral | `T_FarArmBarParTerreLate_R_F` | new, not exported |  | NEUTRAL | B |
| Right Far Arm Bar Success *(not in the PNG)* | Far Arm Bar Hop Over | `T_FarArmBarParTerreLate_R_S` | new, not exported |  | ARMBAR_FAR | A |
| Far Cradle Fail | Top / Down | `T_FarsideCradleLate_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Far Cradle Success | Far Cradle Near Fall 2 Points | `T_FarsideCradleLate_R_S` | existing, not exported |  | CRADLE | A |
| Near Cradle Fail | Top / Down | `T_NearsideCradleLate_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Near Cradle Success | Near Cradle Near Fall 2 Points | `T_NearsideCradleLate_R_S` | existing, not exported |  | CRADLE | A |
| Left Tilt Fail | Top / Down | `T_TiltLate_L_F` | existing, not exported |  | TOP (A bottom) | B |
| Left Tilt Success | Left Tilt Near Fall 2 Points | `T_TiltLate_L_S` | existing, not exported |  | TILT_HOLD | A |
| Right Tilt Fail | Top / Down | `T_TiltLate_R_F` | existing, not exported |  | TOP (A bottom) | B |
| Right Tilt Success | Right Tilt Near Fall 2 Points | `T_TiltLate_R_S` | existing, not exported |  | TILT_HOLD | A |
| Left Lift Fail | Right Tilt Series | `T_LiftHold_L_F` | new, not exported |  | PARTERRE | B |
| Left Lift Success *(PNG: "Left Lift Succes")* | Left Lift Series | `T_LiftHold_L_S` | new, not exported |  | LIFT_HOLD | A |
| Right Lift Fail |  | `T_LiftHold_R_F` | new, not exported |  | PARTERRE | B |
| Right Lift Success *(PNG: "Right Lift Succes")* | Right Lift Series | `T_LiftHold_R_S` | new, not exported |  | LIFT_HOLD | A |

## Left Lift Series

The Reverse Lift on this side. The PNG names the series without moves.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Reverse Lift Left Fail *(not in the PNG)* |  | `T_ReverseLift_L_F` | existing, not exported |  | PARTERRE | B |
| Reverse Lift Left Success *(not in the PNG)* | Near-Pin | `T_ReverseLift_L_S` | existing, not exported |  | NEARFALL | A |

## Right Lift Series

The Reverse Lift on this side. The PNG names the series without moves.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Reverse Lift Right Fail *(not in the PNG)* |  | `T_ReverseLift_R_F` | existing, not exported |  | PARTERRE | B |
| Reverse Lift Right Success *(not in the PNG)* | Near-Pin | `T_ReverseLift_R_S` | existing, not exported |  | NEARFALL | A |

## Snatch Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Snatch Single Left Fail | Neutral | `T_SnatchSingle_L_F` | existing, not exported |  | NEUTRAL | B |
| Snatch Single Left Success | Top / Down | `T_SnatchSingle_L_S` | existing, not exported |  | **HIGH_SINGLE** | A |
| Snatch Single Right Fail | Neutral | `T_SnatchSingle_R_F` | existing, not exported |  | NEUTRAL | B |
| Snatch Single Right Success | Top / Down | `T_SnatchSingle_R_S` | existing, not exported |  | **HIGH_SINGLE** | A |
| Knee Snatch Left Fail | Neutral | `T_KneeSnatch_L_F` | new, not exported |  | NEUTRAL | B |
| Knee Snatch Left Success | Top / Down | `T_KneeSnatch_L_S` | new, not exported |  | TOP | A |
| Knee Snatch Right Fail | Neutral | `T_KneeSnatch_R_F` | new, not exported |  | NEUTRAL | B |
| Knee Snatch Right Success | Top / Down | `T_KneeSnatch_R_S` | new, not exported |  | TOP | A |

## High Single Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| High Single Left Fail | Neutral | `T_HighSingle_L_F` | existing, not exported |  | NEUTRAL | B |
| High Single Left Success | Top / Down | `T_HighSingle_L_S` | existing, not exported |  | **HIGH_SINGLE** | A |
| High Single Left Scrap Fail | Top / Down | `T_HighSingleScrap_L_F` | new, not exported |  | TOP (A bottom) | B |
| High Single Left Scrap Success | Top / Down | `T_HighSingleScrap_L_S` | new, not exported |  | TOP | A |
| High Single Right Fail | Neutral | `T_HighSingle_R_F` | existing, not exported |  | NEUTRAL | B |
| High Single Right Success | Top / Down | `T_HighSingle_R_S` | existing, not exported |  | **HIGH_SINGLE** | A |
| High Single Right Scrap Fail | Top / Down | `T_HighSingleScrap_R_F` | new, not exported |  | TOP (A bottom) | B |
| High Single Right Scrap Success | Top / Down | `T_HighSingleScrap_R_S` | new, not exported |  | TOP | A |

## High Crotch Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| High Crotch Left Fail |  | `T_HighCrotch_L_F` | existing, not exported |  | NEUTRAL | B |
| High Crotch Left Success | Top / Down | `T_HighCrotch_L_S` | existing, not exported |  | TOP | A |
| High Crotch Right Fail |  | `T_HighCrotch_R_F` | existing, not exported |  | NEUTRAL | B |
| High Crotch Right Success | Top / Down | `T_HighCrotch_R_S` | existing, not exported |  | TOP | A |

## Russian Series Two on One Series

Leads to: Snap-Down Series, Snatch Series, High Single Series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Two on One Left Success *(not in the PNG)* |  | `T_TwoOnOne_L_S` | existing, not exported |  | TWO_ON_ONE | A |
| Two on One Left Fail *(not in the PNG)* |  | `T_TwoOnOne_L_F` | existing, not exported |  | TIE | B |
| Two on One Right Success *(not in the PNG)* |  | `T_TwoOnOne_R_S` | existing, not exported |  | TWO_ON_ONE | A |
| Two on One Right Fail *(not in the PNG)* |  | `T_TwoOnOne_R_F` | existing, not exported |  | TIE | B |
| Two on One Hi Dive Success *(not in the PNG)* |  | `T_TwoOnOneHiDive_S` | existing, not exported |  | SINGLE | A |
| Two on One Hi Dive Fail *(not in the PNG)* |  | `T_TwoOnOneHiDive_F` | existing, not exported |  | NEUTRAL | B |
| Two on One Duck Under Success *(not in the PNG)* |  | `T_TwoOnOneDuckUnder_S` | existing, not exported |  | REAR | A |
| Two on One Duck Under Fail *(not in the PNG)* |  | `T_TwoOnOneDuckUnder_F` | existing, not exported |  | TIE | B |

## Elbow Tie Series

Leads to: High Single Series, High Crotch Series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Elbow Tie Left Success *(not in the PNG)* |  | `T_ElbowTie_L_S` | existing, not exported |  | ELBOW_TIE | A |
| Elbow Tie Left Fail *(not in the PNG)* |  | `T_ElbowTie_L_F` | existing, not exported |  | NEUTRAL | B |
| Elbow Tie Right Success *(not in the PNG)* |  | `T_ElbowTie_R_S` | existing, not exported |  | ELBOW_TIE | A |
| Elbow Tie Right Fail *(not in the PNG)* |  | `T_ElbowTie_R_F` | existing, not exported |  | NEUTRAL | B |

## Inside Tie Series

Leads to: Snap-Down Series, Snatch Series, High Single Series, Knee Drop Series, High Crotch Series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Inside Tie Success *(not in the PNG)* |  | `T_InsideTie_S` | existing, not exported |  | INSIDE_TIE | A |
| Inside Tie Fail *(not in the PNG)* |  | `T_InsideTie_F` | existing, not exported |  | OUTSIDE_TIE | B |
| Outside to Inside Tie Success *(not in the PNG)* |  | `T_OutsideToInsideTie_S` | existing, not exported |  | INSIDE_TIE | A |
| Outside to Inside Tie Fail *(not in the PNG)* |  | `T_OutsideToInsideTie_F` | existing, not exported |  | OUTSIDE_TIE | B |

## Double Underhook Series

Leads to: Snap-Down Series, Snatch Series, High Single Series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Double Underhook Success *(not in the PNG)* |  | `T_DoubleUnderhook_S` | existing, not exported |  | DOUBLE_UNDERHOOK | A |
| Double Underhook Fail *(not in the PNG)* |  | `T_DoubleUnderhook_F` | existing, not exported |  | TIE | B |

## Collar Tie Series

Leads to: Snap-Down Series, Knee Drop Series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Collar Tie Left Success *(not in the PNG)* |  | `T_CollarTieUp_L_S` | new (the game had T_CollarTie), not exported |  | TIE | A |
| Collar Tie Left Fail *(not in the PNG)* |  | `T_CollarTieUp_L_F` | new (the game had T_CollarTie), not exported |  | NEUTRAL | B |
| Collar Tie Right Success *(not in the PNG)* |  | `T_CollarTieUp_R_S` | new (the game had T_CollarTie), not exported |  | TIE | A |
| Collar Tie Right Fail *(not in the PNG)* |  | `T_CollarTieUp_R_F` | new (the game had T_CollarTie), not exported |  | NEUTRAL | B |

## Pummeling Series

Named by the PNG without moves. Pummel Hold is the hold clip of the series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Pummel Hold *(not in the PNG)* |  | `T_PummelHold` | new, not exported |  | OVER_UNDER |  |
| Pummel Left Success *(not in the PNG)* |  | `T_Pummeling_L_S` | existing, not exported |  | UNDERHOOK | A |
| Pummel Left Fail *(not in the PNG)* |  | `T_Pummeling_L_F` | existing, not exported |  | UNDERHOOKED | B |
| Pummel Right Success *(not in the PNG)* |  | `T_Pummeling_R_S` | existing, not exported |  | UNDERHOOK | A |
| Pummel Right Fail *(not in the PNG)* |  | `T_Pummeling_R_F` | existing, not exported |  | UNDERHOOKED | B |
| Underhook Left Success *(not in the PNG)* |  | `T_Underhook_L_S` | existing, not exported |  | UNDERHOOK | A |
| Underhook Left Fail *(not in the PNG)* |  | `T_Underhook_L_F` | existing, not exported |  | NEUTRAL | B |
| Underhook Right Success *(not in the PNG)* |  | `T_Underhook_R_S` | existing, not exported |  | UNDERHOOK | A |
| Underhook Right Fail *(not in the PNG)* |  | `T_Underhook_R_F` | existing, not exported |  | NEUTRAL | B |

## Wrist Tie Series

Named by the PNG without moves. Wrist Tie Hold is the hold clip of the series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Wrist Tie Hold Left *(not in the PNG)* |  | `T_WristTieHold_L` | new, not exported |  | WRIST_TIE |  |
| Wrist Tie Hold Right *(not in the PNG)* |  | `T_WristTieHold_R` | new, not exported |  | WRIST_TIE |  |
| Wrist Tie Left Success *(not in the PNG)* |  | `T_WristTieBaseball_L_S` | existing, not exported |  | WRIST_TIE | A |
| Wrist Tie Left Fail *(not in the PNG)* |  | `T_WristTieBaseball_L_F` | existing, not exported |  | NEUTRAL | B |
| Wrist Tie Right Success *(not in the PNG)* |  | `T_WristTieBaseball_R_S` | existing, not exported |  | WRIST_TIE | A |
| Wrist Tie Right Fail *(not in the PNG)* |  | `T_WristTieBaseball_R_F` | existing, not exported |  | NEUTRAL | B |

## Greco Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Lateral Drop Success | Near-Pin | `T_LateralDrop_R_S` | existing, not exported |  | NEARFALL | A |
| Lateral Drop Fail | Stalemate | `T_LateralDrop_R_F` | existing, not exported |  | **TIE** | B |
| Lateral Drop Scrap | Top / Down | `T_LateralDropScrap_R` | new, not exported |  | TOP | A |
| Body Lock Inside-Trip Fail |  | `T_BodyLockInsideTrip_R_F` | new (the game had T_BodyLock), not exported |  | TIE | B |
| Body Lock Inside-Trip Success | Top / Down | `T_BodyLockInsideTrip_R_S` | new (the game had T_BodyLock), not exported |  | TOP | A |
| Left Headlock Fail | Top / Down | `T_HeadAndArm_L_F` | existing, not exported |  | **REAR (A held)** | B |
| Left Headlock Success | Near-Pin | `T_HeadAndArm_L_S` | existing, not exported |  | NEARFALL | A |
| Right Headlock Fail | Top / Down | `T_HeadAndArm_R_F` | existing, not exported |  | **REAR (A held)** | B |
| Right Headlock Success | Near-Pin | `T_HeadAndArm_R_S` | existing, not exported |  | NEARFALL | A |
| Left HipToss Fail | Top / Down | `T_Hiplock_L_F` | existing, not exported |  | **TIE** | B |
| Left HipToss Success | Near-Pin | `T_Hiplock_L_S` | existing, not exported |  | NEARFALL | A |
| Right HipToss Fail | Top / Down | `T_Hiplock_R_F` | existing, not exported |  | **TIE** | B |
| Right HipToss Success | Near-Pin | `T_Hiplock_R_S` | existing, not exported |  | NEARFALL | A |
| Fireman's Carry Left Fail | Left Fireman's Scrap Series | `T_FiremansCarryEntry_L_F` | new, not exported |  | FIREMANS_SCRAP | B |
| Fireman's Carry Left Success | Left Fireman's Series | `T_FiremansCarryEntry_L_S` | new, not exported |  | FIREMANS | A |
| Fireman's Carry Right Fail | Right Fireman's Scrap Series | `T_FiremansCarryEntry_R_F` | new, not exported |  | FIREMANS_SCRAP | B |
| Fireman's Carry Right Success | Right Fireman's Series | `T_FiremansCarryEntry_R_S` | new, not exported |  | FIREMANS | A |
| Left Inside Trip Fail | Top / Down | `T_InsideTrip_L_F` | new, not exported |  | TOP (A bottom) | B |
| Left Inside Trip Scrap | Stalemate | `T_InsideTripScrap_L` | new, not exported |  | OVER_UNDER |  |
| Left Inside Trip Success | Near-Pin | `T_InsideTrip_L_S` | new, not exported |  | NEARFALL | A |
| Left Outside Trip Fail | Top / Down | `T_OutsideTrip_L_F` | new, not exported |  | TOP (A bottom) | B |
| Left Outside Trip Scrap | Stalemate | `T_OutsideTripScrap_L` | new, not exported |  | OVER_UNDER |  |
| Left Outside Trip Success | Near-Pin | `T_OutsideTrip_L_S` | new, not exported |  | NEARFALL | A |
| Right Inside Trip Fail | Top / Down | `T_InsideTrip_R_F` | new, not exported |  | TOP (A bottom) | B |
| Right Inside Trip Scrap | Stalemate | `T_InsideTripScrap_R` | new, not exported |  | OVER_UNDER |  |
| Right Inside Trip Success | Near-Pin | `T_InsideTrip_R_S` | new, not exported |  | NEARFALL | A |
| Right Outside Trip Fail | Top / Down | `T_OutsideTrip_R_F` | new, not exported |  | TOP (A bottom) | B |
| Right Outside Trip Scrap | Stalemate | `T_OutsideTripScrap_R` | new, not exported |  | OVER_UNDER |  |
| Right Outside Trip Success | Near-Pin | `T_OutsideTrip_R_S` | new, not exported |  | NEARFALL | A |
| Hip Toss Left Fail | Stalemate | `T_HipToss_L_F` | existing, not exported |  | **TIE** | B |
| Hip Toss Left Scrap | Top / Down | `T_HipTossScrap_L` | new, not exported |  | TOP | A |
| Hip Toss Left Success | Near-Pin | `T_HipToss_L_S` | existing, not exported |  | NEARFALL | A |
| Hip Toss Right Fail | Stalemate | `T_HipToss_R_F` | existing, not exported |  | **TIE** | B |
| Hip Toss Right Scrap | Top / Down | `T_HipTossScrap_R` | new, not exported |  | TOP | A |
| Hip Toss Right Success | Near-Pin | `T_HipToss_R_S` | existing, not exported |  | NEARFALL | A |
| Duck Under Left Fail | Neutral | `T_DuckUnder_L_F` | existing, not exported |  | **TIE** | B |
| Duck Under Left Success | Top / Down | `T_DuckUnder_L_S` | existing, not exported |  | **REAR** | A |
| Duck Under Right Fail | Neutral | `T_DuckUnder_R_F` | existing, not exported |  | **TIE** | B |
| Duck Under Right Success | Top / Down | `T_DuckUnder_R_S` | existing, not exported |  | **REAR** | A |
| Arm Throw Left Fail | Neutral | `T_ArmSpin_L_F` | existing, not exported |  | **TOP (A bottom)** | B |
| Arm Throw Left Success | Near-Pin | `T_ArmSpin_L_S` | existing, not exported |  | NEARFALL | A |
| Arm Throw Left Scrap | Top / Down | `T_ArmThrowScrap_L` | new, not exported |  | TOP | A |
| Arm Throw Right Fail | Neutral | `T_ArmSpin_R_F` | existing, not exported |  | **TOP (A bottom)** | B |
| Arm Throw Right Success | Near-Pin | `T_ArmSpin_R_S` | existing, not exported |  | NEARFALL | A |
| Arm Throw Right Scrap | Top / Down | `T_ArmThrowScrap_R` | new, not exported |  | TOP | A |
| Leg Sweep Left Fail | Neutral | `T_LegSweep_L_F` | existing, not exported |  | **TIE** | B |
| Leg Sweep Left Success | Near-Pin | `T_LegSweep_L_S` | existing, not exported |  | **TOP** | A |
| Leg Sweep Left Scrap | Top / Down | `T_LegSweepScrap_L` | new, not exported |  | TOP | A |
| Leg Sweep Right Fail | Neutral | `T_LegSweep_R_F` | existing, not exported |  | **TIE** | B |
| Leg Sweep Right Success | Near-Pin | `T_LegSweep_R_S` | existing, not exported |  | **TOP** | A |
| Leg Sweep Right Scrap | Top / Down | `T_LegSweepScrap_R` | new, not exported |  | TOP | A |
| Leg Sweep from Neutral Left Fail *(not in the PNG)* | Neutral | `T_LegSweepNeutral_L_F` | new, not exported |  | NEUTRAL | B |
| Leg Sweep from Neutral Left Success *(not in the PNG)* | Top / Down | `T_LegSweepNeutral_L_S` | new, not exported |  | TOP | A |
| Leg Sweep from Neutral Right Fail *(not in the PNG)* | Neutral | `T_LegSweepNeutral_R_F` | new, not exported |  | NEUTRAL | B |
| Leg Sweep from Neutral Right Success *(not in the PNG)* | Top / Down | `T_LegSweepNeutral_R_S` | new, not exported |  | TOP | A |
| Pummel |  | `T_PummelHold` | new, not exported |  | OVER_UNDER |  |

### Greco Series / Left Firemans Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Drive Opponent Fail | Stalemate | `T_FiremansDrive_L_F` | new, not exported |  | FRONTHEAD (A bottom) | B |
| Drive Opponent Success | Near-Pin | `T_FiremansDrive_L_S` | new, not exported |  | NEARFALL | A |

### Greco Series / Left Firemans Scrap Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Drive Opponent Fail | Stalemate | `T_FiremansScrapDrive_L_F` | new, not exported |  | FRONTHEAD (A bottom) | B |
| Drive Opponent Success | Near-Pin | `T_FiremansScrapDrive_L_S` | new, not exported |  | NEARFALL | A |

### Greco Series / Right Firemans Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Drive Opponent Fail | Stalemate | `T_FiremansDrive_R_F` | new, not exported |  | FRONTHEAD (A bottom) | B |
| Drive Opponent Success | Near-Pin | `T_FiremansDrive_R_S` | new, not exported |  | NEARFALL | A |

### Greco Series / Right Firemans Scrap Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Drive Opponent Fail | Stalemate | `T_FiremansScrapDrive_R_F` | new, not exported |  | FRONTHEAD (A bottom) | B |
| Drive Opponent Success | Near-Pin | `T_FiremansScrapDrive_R_S` | new, not exported |  | NEARFALL | A |

## Front Headlock Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Front-Headlock, Go Behind Fail | Neutral | `T_FrontHeadlockGoBehind_R_F` | new (the game had T_GoBehind), not exported |  | NEUTRAL | B |
| Front-Headlock, Go Behind Success | Top / Down | `T_FrontHeadlockGoBehind_R_S` | new (the game had T_GoBehind), not exported |  | TOP | A |
| Front-Headlock, Left Head Chancery Fail *(PNG: "Front-Headlock, Left Head Chancery Left Fail")* | Left Head Chancery Scrap Series | `T_FrontHeadlockChancery_L_F` | new, not exported |  | CHANCERY_SCRAP | B |
| Front-Headlock, Left Head Chancery Success | Left Head Chancery Series | `T_FrontHeadlockChancery_L_S` | new, not exported |  | CHANCERY | A |
| Front-Headlock, Right Head Chancery Fail | Right Head Chancery Scrap Series | `T_FrontHeadlockChancery_R_F` | new, not exported |  | CHANCERY_SCRAP | B |
| Front-Headlock, Right Head Chancery Success | Right Head Chancery Series | `T_FrontHeadlockChancery_R_S` | new, not exported |  | CHANCERY | A |
| Front-Headlock, Head Chancery Right | Right Head Chancery Series | `T_FrontHeadlockChanceryShift_R` | new, not exported |  | CHANCERY |  |

## Head Chancery Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Head Chancery Left Fail | Left Head Chancery Scrap Series | `T_FrontHeadlockChancery_L_F` | new, not exported |  | CHANCERY_SCRAP | B |

### Head Chancery Series / Left Head Chancery Scrap Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Left Body Lock Fail |  | `T_ChanceryBodyLock_L_F` | new, not exported |  | CHANCERY_NOLOCK | B |
| ↳ Stalemate Fail | Top / Down | `T_ChanceryNoLockStalemate_L_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Stalemate Success | Neutral | `T_ChanceryNoLockStalemate_L_S` | new, not exported |  | NEUTRAL |  |
| Left Body Lock Success |  | `T_ChanceryBodyLock_L_S` | new, not exported |  | CHANCERY_LOCK | A |
| ↳ Stalemate Fail | Top / Down | `T_ChanceryLockStalemate_L_F` | new, not exported |  | TOP | A |
| ↳ Stalemate Success | Neutral | `T_ChanceryLockStalemate_L_S` | new, not exported |  | NEUTRAL |  |

### Head Chancery Series / Right Head Chancery Scrap Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Right Body Lock Fail |  | `T_ChanceryBodyLock_R_F` | new, not exported |  | CHANCERY_NOLOCK | B |
| ↳ Stalemate Fail | Top / Down | `T_ChanceryNoLockStalemate_R_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Stalemate Success | Neutral | `T_ChanceryNoLockStalemate_R_S` | new, not exported |  | NEUTRAL |  |
| Right Body Lock Success |  | `T_ChanceryBodyLock_R_S` | new, not exported |  | CHANCERY_LOCK | A |
| ↳ Stalemate Fail | Top / Down | `T_ChanceryLockStalemate_R_F` | new, not exported |  | TOP | A |
| ↳ Stalemate Success | Neutral | `T_ChanceryLockStalemate_R_S` | new, not exported |  | NEUTRAL |  |

### Head Chancery Series / Left Head Chancery Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Drive Opponent Fail | Stalemate | `T_ChanceryDrive_L_F` | new, not exported |  | FRONTHEAD | B |
| Drive Opponent Success | Near-Pin | `T_ChanceryDrive_L_S` | new, not exported |  | NEARFALL_TURNED | A |

### Head Chancery Series / Right Head Chancery Series

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Drive Opponent Fail | Stalemate | `T_ChanceryDrive_R_F` | new, not exported |  | FRONTHEAD | B |
| Drive Opponent Success | Near-Pin | `T_ChanceryDrive_R_S` | new | 2.47 | NEARFALL_TURNED | A |

## Snap-Down Series

Leads to: Front Headlock Series, Head Chancery Series.

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| Snapdown Double Success | Top / Down | `T_SnapdownDouble_S` | new (the game had T_Snapdown), not exported |  | TOP | A |
| Snapdown Double Fail | Stalemate | `T_SnapdownDouble_F` | new (the game had T_Snapdown), not exported |  | OVER_UNDER | B |
| Snapdown Double Scrap Fail | Top / Bottom | `T_SnapdownDoubleScrap_F` | new, not exported |  | TOP (A bottom) | B |
| Snapdown Double Scrap Succeed | Top / Bottom | `T_SnapdownDoubleScrap_S` | new, not exported |  | TOP | A |
| Snap Down to Front Headlock Success *(not in the PNG)* |  | `T_SnapDownFrontHeadlock_S` | existing, not exported |  | FRONTHEAD | A |
| Snap Down to Front Headlock Fail *(not in the PNG)* |  | `T_SnapDownFrontHeadlock_F` | existing, not exported |  | TIE | B |

## Not in the branch

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| ↳ Arm drag Left Success *(not in the PNG)* |  | `T_ArmDrag_L_S` | existing, not exported |  | REAR | A |
| ↳ Arm drag Left Fail *(not in the PNG)* |  | `T_ArmDrag_L_F` | existing, not exported |  | NEUTRAL | B |
| ↳ Arm drag Right Success *(not in the PNG)* |  | `T_ArmDrag_R_S` | existing, not exported |  | REAR | A |
| ↳ Arm drag Right Fail *(not in the PNG)* |  | `T_ArmDrag_R_F` | existing, not exported |  | NEUTRAL | B |
| ↳ Slide-by Left Success *(not in the PNG)* |  | `T_SlideBy_L_S` | existing, not exported |  | REAR | A |
| ↳ Slide-by Left Fail *(not in the PNG)* |  | `T_SlideBy_L_F` | existing, not exported |  | TIE | B |
| ↳ Slide-by Right Success *(not in the PNG)* |  | `T_SlideBy_R_S` | existing, not exported |  | REAR | A |
| ↳ Slide-by Right Fail *(not in the PNG)* |  | `T_SlideBy_R_F` | existing, not exported |  | TIE | B |
| ↳ Front headlock, head chancery right Left *(not in the PNG)* |  | `T_FrontHeadlockChanceryShift_L` | new, not exported |  | CHANCERY |  |
| ↳ Front headlock, go behind Left Success *(not in the PNG)* |  | `T_FrontHeadlockGoBehind_L_S` | new (the game had T_GoBehind), not exported |  | TOP | A |
| ↳ Front headlock, go behind Left Fail *(not in the PNG)* |  | `T_FrontHeadlockGoBehind_L_F` | new (the game had T_GoBehind), not exported |  | NEUTRAL | B |
| ↳ Escape from the far-side cradle Success *(not in the PNG)* |  | `T_EscapeFarCradle_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape from the far-side cradle Fail *(not in the PNG)* |  | `T_EscapeFarCradle_F` | new, not exported |  | CRADLE_HOLD_FAR (A held) | B |
| ↳ Scramble out of the far-side cradle Success *(not in the PNG)* |  | `T_EscapeFarCradleScrap_S` | new, not exported |  | TOP | A |
| ↳ Scramble out of the far-side cradle Fail *(not in the PNG)* |  | `T_EscapeFarCradleScrap_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Escape from the near-side cradle Success *(not in the PNG)* |  | `T_EscapeNearCradle_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape from the near-side cradle Fail *(not in the PNG)* |  | `T_EscapeNearCradle_F` | new, not exported |  | CRADLE_HOLD (A held) | B |
| ↳ Scramble out of the near-side cradle Success *(not in the PNG)* |  | `T_EscapeNearCradleScrap_S` | new, not exported |  | TOP | A |
| ↳ Scramble out of the near-side cradle Fail *(not in the PNG)* |  | `T_EscapeNearCradleScrap_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Escape from the tilt Left Success *(not in the PNG)* |  | `T_EscapeTilt_L_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape from the tilt Left Fail *(not in the PNG)* |  | `T_EscapeTilt_L_F` | new, not exported |  | TILT_HOLD (A held) | B |
| ↳ Escape from the tilt Right Success *(not in the PNG)* |  | `T_EscapeTilt_R_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape from the tilt Right Fail *(not in the PNG)* |  | `T_EscapeTilt_R_F` | new, not exported |  | TILT_HOLD (A held) | B |
| ↳ Far arm bar Left Success *(not in the PNG)* |  | `T_FarArmBar_L_S` | new, not exported |  | ARMBAR_FAR | A |
| ↳ Far arm bar Left Fail *(not in the PNG)* |  | `T_FarArmBar_L_F` | new, not exported |  | TOP | B |
| ↳ Far arm bar Right Success *(not in the PNG)* |  | `T_FarArmBar_R_S` | new, not exported |  | ARMBAR_FAR | A |
| ↳ Far arm bar Right Fail *(not in the PNG)* |  | `T_FarArmBar_R_F` | new, not exported |  | TOP | B |
| ↳ Far arm bar from par terre Left Success *(not in the PNG)* |  | `T_FarArmBarParTerre_L_S` | new, not exported |  | ARMBAR_FAR | A |
| ↳ Far arm bar from par terre Left Fail *(not in the PNG)* |  | `T_FarArmBarParTerre_L_F` | new, not exported |  | TOP | B |
| ↳ Far arm bar from par terre Right Success *(not in the PNG)* |  | `T_FarArmBarParTerre_R_S` | new, not exported |  | ARMBAR_FAR | A |
| ↳ Far arm bar from par terre Right Fail *(not in the PNG)* |  | `T_FarArmBarParTerre_R_F` | new, not exported |  | TOP | B |
| Neutral, idle movement (loop): circling, a hand feint, a level fake *(not in the PNG)* |  | `T_NeutralIdleMovement` | new (the game had L_Idle), not exported |  | NEUTRAL |  |
| ↳ Body lock inside trip Left Success *(not in the PNG)* |  | `T_BodyLockInsideTrip_L_S` | new (the game had T_BodyLock), not exported |  | TOP | A |
| ↳ Body lock inside trip Left Fail *(not in the PNG)* |  | `T_BodyLockInsideTrip_L_F` | new (the game had T_BodyLock), not exported |  | TIE | B |
| ↳ Lateral drop scrap Left *(not in the PNG)* |  | `T_LateralDropScrap_L` | new, not exported |  | TOP |  |
| ↳ Legs-in turn to the ride Left Success *(not in the PNG)* |  | `T_LegsTurnPin_L_S` | new, not exported |  | BROKEN | A |
| ↳ Legs-in turn to the ride Left Fail *(not in the PNG)* |  | `T_LegsTurnPin_L_F` | new, not exported |  | BROKEN (A bottom) | B |
| ↳ Legs-in turn to the ride Right Success *(not in the PNG)* |  | `T_LegsTurnPin_R_S` | new, not exported |  | BROKEN | A |
| ↳ Legs-in turn to the ride Right Fail *(not in the PNG)* |  | `T_LegsTurnPin_R_F` | new, not exported |  | BROKEN (A bottom) | B |
| ↳ Legs-in bar arm Left Success *(not in the PNG)* |  | `T_LegsInBarArm_L_S` | new, not exported |  | NEARFALL | A |
| ↳ Legs-in bar arm Left Fail *(not in the PNG)* |  | `T_LegsInBarArm_L_F` | new, not exported |  | LEGS_RIDE | B |
| ↳ Side legs ride: turn away from the legs (Pin Series) Left Success *(not in the PNG)* |  | `T_SideLegsTurnAwayPin_L_S` | new, not exported |  | BROKEN | A |
| ↳ Side legs ride: turn away from the legs (Pin Series) Left Fail *(not in the PNG)* |  | `T_SideLegsTurnAwayPin_L_F` | new, not exported |  | BROKEN (A bottom) | B |
| ↳ Side legs ride: turn away from the legs (Pin Series) Right Success *(not in the PNG)* |  | `T_SideLegsTurnAwayPin_R_S` | new, not exported |  | BROKEN | A |
| ↳ Side legs ride: turn away from the legs (Pin Series) Right Fail *(not in the PNG)* |  | `T_SideLegsTurnAwayPin_R_F` | new, not exported |  | BROKEN (A bottom) | B |
| ↳ Side legs ride: turn toward the legs (Pin Series) Left Success *(not in the PNG)* |  | `T_SideLegsTurnSamePin_L_S` | new, not exported |  | BROKEN | A |
| ↳ Side legs ride: turn toward the legs (Pin Series) Left Fail *(not in the PNG)* |  | `T_SideLegsTurnSamePin_L_F` | new, not exported |  | BROKEN (A bottom) | B |
| ↳ Side legs ride: turn toward the legs (Pin Series) Right Success *(not in the PNG)* |  | `T_SideLegsTurnSamePin_R_S` | new, not exported |  | BROKEN | A |
| ↳ Side legs ride: turn toward the legs (Pin Series) Right Fail *(not in the PNG)* |  | `T_SideLegsTurnSamePin_R_F` | new, not exported |  | BROKEN (A bottom) | B |
| ↳ Turn in Left Success *(not in the PNG)* |  | `T_TurnIn_L_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Turn in Left Fail *(not in the PNG)* |  | `T_TurnIn_L_F` | new, not exported |  | NEARFALL (A bottom) | B |
| ↳ Turn out Left Success *(not in the PNG)* |  | `T_TurnOut_L_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Turn out Left Fail *(not in the PNG)* |  | `T_TurnOut_L_F` | new, not exported |  | NEARFALL (A bottom) | B |
| ↳ Leg lace Left Success *(not in the PNG)* |  | `T_LegLace_L_S` | new, not exported |  | LACE | A |
| ↳ Leg lace Left Fail *(not in the PNG)* |  | `T_LegLace_L_F` | new, not exported |  | PARTERRE | B |
| ↳ Near-pin escape from the hip over hold Left Success *(not in the PNG)* |  | `T_NearPinEscapeHipOver_L_S` | new, not exported |  | TOP | A |
| ↳ Near-pin escape from the hip over hold Left Fail *(not in the PNG)* |  | `T_NearPinEscapeHipOver_L_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Near-pin escape from the hip over hold Right Success *(not in the PNG)* |  | `T_NearPinEscapeHipOver_R_S` | new, not exported |  | TOP | A |
| ↳ Near-pin escape from the hip over hold Right Fail *(not in the PNG)* |  | `T_NearPinEscapeHipOver_R_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Near-pin escape from the Peterson hold Left Success *(not in the PNG)* |  | `T_NearPinEscapePeterson_L_S` | new, not exported |  | TOP | A |
| ↳ Near-pin escape from the Peterson hold Left Fail *(not in the PNG)* |  | `T_NearPinEscapePeterson_L_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Near-pin escape from the Peterson hold Right Success *(not in the PNG)* |  | `T_NearPinEscapePeterson_R_S` | new, not exported |  | TOP | A |
| ↳ Near-pin escape from the Peterson hold Right Fail *(not in the PNG)* |  | `T_NearPinEscapePeterson_R_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Single-leg shot Left Success *(not in the PNG)* |  | `T_SingleLegShot_L_S` | new (the game had T_SingleLeg), not exported |  | TOP | A |
| ↳ Single-leg shot Left Fail *(not in the PNG)* |  | `T_SingleLegShot_L_F` | new (the game had T_SingleLeg), not exported |  | NEUTRAL | B |
| ↳ Arm whizzer Left Success *(not in the PNG)* |  | `T_ArmWhizzer_L_S` | existing, not exported |  | NEUTRAL | A |
| ↳ Arm whizzer Left Fail *(not in the PNG)* |  | `T_ArmWhizzer_L_F` | existing, not exported |  | SINGLE (A held) | B |
| ↳ Arm whizzer Right Success *(not in the PNG)* |  | `T_ArmWhizzer_R_S` | existing, not exported |  | NEUTRAL | A |
| ↳ Arm whizzer Right Fail *(not in the PNG)* |  | `T_ArmWhizzer_R_F` | existing, not exported |  | SINGLE (A held) | B |
| ↳ High leg back Left Success *(not in the PNG)* |  | `T_HighLegBack_L_S` | existing, not exported |  | NEUTRAL | A |
| ↳ High leg back Left Fail *(not in the PNG)* |  | `T_HighLegBack_L_F` | existing, not exported |  | BROKEN (A bottom) | B |
| ↳ High leg back Right Success *(not in the PNG)* |  | `T_HighLegBack_R_S` | existing, not exported |  | NEUTRAL | A |
| ↳ High leg back Right Fail *(not in the PNG)* |  | `T_HighLegBack_R_F` | existing, not exported |  | BROKEN (A bottom) | B |
| ↳ Low leg out, high leg back (hip heist) Left Success *(not in the PNG)* |  | `T_LowLegOutHighLegBack_L_S` | existing, not exported |  | NEUTRAL | A |
| ↳ Low leg out, high leg back (hip heist) Left Fail *(not in the PNG)* |  | `T_LowLegOutHighLegBack_L_F` | existing, not exported |  | TOP (A bottom) | B |
| ↳ Peek out Left Success *(not in the PNG)* |  | `T_PeekOut_L_S` | existing, not exported |  | TOP | A |
| ↳ Peek out Left Fail *(not in the PNG)* |  | `T_PeekOut_L_F` | existing, not exported |  | FRONTHEAD (A bottom) | B |
| ↳ Peek out Right Success *(not in the PNG)* |  | `T_PeekOut_R_S` | existing, not exported |  | TOP | A |
| ↳ Peek out Right Fail *(not in the PNG)* |  | `T_PeekOut_R_F` | existing, not exported |  | FRONTHEAD (A bottom) | B |
| ↳ Rubber arm (limp arm) Left Success *(not in the PNG)* |  | `T_RubberArm_L_S` | existing, not exported |  | REAR | A |
| ↳ Rubber arm (limp arm) Left Fail *(not in the PNG)* |  | `T_RubberArm_L_F` | existing, not exported |  | NEUTRAL | B |
| ↳ Rubber arm (limp arm) Right Success *(not in the PNG)* |  | `T_RubberArm_R_S` | existing, not exported |  | REAR | A |
| ↳ Rubber arm (limp arm) Right Fail *(not in the PNG)* |  | `T_RubberArm_R_F` | existing, not exported |  | NEUTRAL | B |
| ↳ Far-side cradle Left Success *(not in the PNG)* |  | `T_FarsideCradle_L_S` | existing, not exported |  | CRADLE | A |
| ↳ Far-side cradle Left Fail *(not in the PNG)* |  | `T_FarsideCradle_L_F` | existing, not exported |  | TOP | B |
| ↳ Far-side cradle Right Success *(not in the PNG)* |  | `T_FarsideCradle_R_S` | existing, not exported |  | CRADLE | A |
| ↳ Far-side cradle Right Fail *(not in the PNG)* |  | `T_FarsideCradle_R_F` | existing, not exported |  | TOP | B |
| ↳ Far-side cradle, locked late Left Success *(not in the PNG)* |  | `T_FarsideCradleLate_L_S` | existing, not exported |  | CRADLE | A |
| ↳ Far-side cradle, locked late Left Fail *(not in the PNG)* |  | `T_FarsideCradleLate_L_F` | existing, not exported |  | TOP (A bottom) | B |
| ↳ Near-side cradle Left Success *(not in the PNG)* |  | `T_NearsideCradle_L_S` | existing, not exported |  | CRADLE | A |
| ↳ Near-side cradle Left Fail *(not in the PNG)* |  | `T_NearsideCradle_L_F` | existing, not exported |  | TOP | B |
| ↳ Near-side cradle Right Success *(not in the PNG)* |  | `T_NearsideCradle_R_S` | existing, not exported |  | CRADLE | A |
| ↳ Near-side cradle Right Fail *(not in the PNG)* |  | `T_NearsideCradle_R_F` | existing, not exported |  | TOP | B |
| ↳ Near-side cradle, locked late Left Success *(not in the PNG)* |  | `T_NearsideCradleLate_L_S` | existing, not exported |  | CRADLE | A |
| ↳ Near-side cradle, locked late Left Fail *(not in the PNG)* |  | `T_NearsideCradleLate_L_F` | existing, not exported |  | TOP (A bottom) | B |
| ↳ Standing cradle Left Success *(not in the PNG)* |  | `T_StandingCradle_L_S` | existing, not exported |  | CRADLE | A |
| ↳ Standing cradle Left Fail *(not in the PNG)* |  | `T_StandingCradle_L_F` | existing, not exported |  | TIE | B |
| ↳ Standing cradle Right Success *(not in the PNG)* |  | `T_StandingCradle_R_S` | existing, not exported |  | CRADLE | A |
| ↳ Standing cradle Right Fail *(not in the PNG)* |  | `T_StandingCradle_R_F` | existing, not exported |  | TIE | B |
| ↳ Granby roll Left Success *(not in the PNG)* |  | `T_GranbyRoll_L_S` | existing, not exported |  | NEUTRAL | A |
| ↳ Granby roll Left Fail *(not in the PNG)* |  | `T_GranbyRoll_L_F` | existing, not exported |  | BROKEN (A bottom) | B |
| ↳ Sit out, turn in Left Success *(not in the PNG)* |  | `T_SitOutTurn_L_S` | existing, not exported |  | NEUTRAL | A |
| ↳ Sit out, turn in Left Fail *(not in the PNG)* |  | `T_SitOutTurn_L_F` | existing, not exported |  | TOP (A bottom) | B |
| ↳ Sit through Left Success *(not in the PNG)* |  | `T_SitThrough_L_S` | existing, not exported |  | NEUTRAL | A |
| ↳ Sit through Left Fail *(not in the PNG)* |  | `T_SitThrough_L_F` | existing, not exported |  | BROKEN (A bottom) | B |
| ↳ Sit through Right Success *(not in the PNG)* |  | `T_SitThrough_R_S` | existing, not exported |  | NEUTRAL | A |
| ↳ Sit through Right Fail *(not in the PNG)* |  | `T_SitThrough_R_F` | existing, not exported |  | BROKEN (A bottom) | B |
| ↳ Standup and escape Left Success *(not in the PNG)* |  | `T_StandupEscape_L_S` | existing, not exported |  | NEUTRAL | A |
| ↳ Standup and escape Left Fail *(not in the PNG)* |  | `T_StandupEscape_L_F` | existing, not exported |  | TOP (A bottom) | B |
| ↳ Snatch single leg, run the pipe Left Success *(not in the PNG)* |  | `T_SnatchSingleLeg_L_S` | existing, not exported |  | TOP | A |
| ↳ Snatch single leg, run the pipe Left Fail *(not in the PNG)* |  | `T_SnatchSingleLeg_L_F` | existing, not exported |  | NEUTRAL | B |
| ↳ Snatch single leg, run the pipe Right Success *(not in the PNG)* |  | `T_SnatchSingleLeg_R_S` | existing, not exported |  | TOP | A |
| ↳ Snatch single leg, run the pipe Right Fail *(not in the PNG)* |  | `T_SnatchSingleLeg_R_F` | existing, not exported |  | NEUTRAL | B |
| ↳ Ankle lace Left Success *(not in the PNG)* |  | `T_AnkleLace_L_S` | existing, not exported |  | LACE | A |
| ↳ Ankle lace Left Fail *(not in the PNG)* |  | `T_AnkleLace_L_F` | existing, not exported |  | TOP | B |
| Covering the hips in the par terre down position *(not in the PNG)* |  | `T_CoverHipsParTerre` | existing, not exported |  | PARTERRE |  |
| ↳ Gut wrench Left Success *(not in the PNG)* |  | `T_GutWrench_L_S` | existing, not exported |  | GUT | A |
| ↳ Gut wrench Left Fail *(not in the PNG)* |  | `T_GutWrench_L_F` | existing, not exported |  | PARTERRE | B |
| ↳ High gut wrench Left Fail *(not in the PNG)* |  | `T_HighGut_L_F` | existing, not exported |  | GUT | B |
| ↳ High gut wrench Right Fail *(not in the PNG)* |  | `T_HighGut_R_F` | existing, not exported |  | GUT | B |
| ↳ Low gut wrench Left Fail *(not in the PNG)* |  | `T_LowGutWrench_L_F` | existing, not exported |  | GUT | B |
| ↳ Low gut wrench Right Fail *(not in the PNG)* |  | `T_LowGutWrench_R_F` | existing, not exported |  | GUT | B |
| ↳ Mid gut wrench Left Fail *(not in the PNG)* |  | `T_MidGut_L_F` | existing, not exported |  | GUT | B |
| ↳ Mid gut wrench Right Fail *(not in the PNG)* |  | `T_MidGut_R_F` | existing, not exported |  | GUT | B |
| Standing takedown criteria to the gut hold *(not in the PNG)* |  | `T_ToGutHold` | existing, not exported |  | GUT |  |
| Standing takedown criteria to the leg lace hold *(not in the PNG)* |  | `T_ToLegLace` | existing, not exported |  | LACE |  |
| ↳ Arm bar Left Success *(not in the PNG)* |  | `T_ArmBar_L_S` | existing, not exported |  | ARMBAR_NEAR | A |
| ↳ Arm bar Left Fail *(not in the PNG)* |  | `T_ArmBar_L_F` | existing, not exported |  | BROKEN | B |
| ↳ Arm bar Right Success *(not in the PNG)* |  | `T_ArmBar_R_S` | existing, not exported |  | ARMBAR_NEAR | A |
| ↳ Arm bar Right Fail *(not in the PNG)* |  | `T_ArmBar_R_F` | existing, not exported |  | BROKEN | B |
| ↳ Arm bar, turned late Left Success *(not in the PNG)* |  | `T_ArmBarLate_L_S` | existing, not exported |  | ARMBAR_NEAR | A |
| ↳ Arm bar, turned late Left Fail *(not in the PNG)* |  | `T_ArmBarLate_L_F` | existing, not exported |  | NEUTRAL | B |
| ↳ Arm chop to a breakdown Left Success *(not in the PNG)* |  | `T_ArmChopBreakdown_L_S` | existing, not exported |  | BROKEN | A |
| ↳ Arm chop to a breakdown Left Fail *(not in the PNG)* |  | `T_ArmChopBreakdown_L_F` | existing, not exported |  | TOP | B |
| ↳ Cross throat to pinfall Left Success *(not in the PNG)* |  | `T_CrossThroatPinfall_L_S` | existing, not exported |  | NEARFALL | A |
| ↳ Cross throat to pinfall Left Fail *(not in the PNG)* |  | `T_CrossThroatPinfall_L_F` | existing, not exported |  | BROKEN | B |
| ↳ Double arm bar Success *(not in the PNG)* |  | `T_DoubleArmBar_S` | existing, not exported |  | ARMBAR_DOUBLE | A |
| ↳ Double arm bar Fail *(not in the PNG)* |  | `T_DoubleArmBar_F` | existing, not exported |  | BROKEN | B |
| ↳ Double butcher Left Success *(not in the PNG)* |  | `T_DoubleButcher_L_S` | existing, not exported |  | NEARFALL | A |
| ↳ Double butcher Left Fail *(not in the PNG)* |  | `T_DoubleButcher_L_F` | existing, not exported |  | TOP | B |
| ↳ Double butcher Right Success *(not in the PNG)* |  | `T_DoubleButcher_R_S` | existing, not exported |  | NEARFALL | A |
| ↳ Double butcher Right Fail *(not in the PNG)* |  | `T_DoubleButcher_R_F` | existing, not exported |  | TOP | B |
| ↳ Turk Left Success *(not in the PNG)* |  | `T_Turk_L_S` | existing, not exported |  | NEARFALL | A |
| ↳ Turk Left Fail *(not in the PNG)* |  | `T_Turk_L_F` | existing, not exported |  | BROKEN | B |
| ↳ Turk Right Success *(not in the PNG)* |  | `T_Turk_R_S` | existing, not exported |  | NEARFALL | A |
| ↳ Turk Right Fail *(not in the PNG)* |  | `T_Turk_R_F` | existing, not exported |  | BROKEN | B |
| ↳ Down-block Left *(not in the PNG)* |  | `T_Downblock_L` | existing, not exported |  |  |  |
| ↳ Down-block Right *(not in the PNG)* |  | `T_Downblock_R` | existing, not exported |  |  |  |
| ↳ Down-block and sprawl Left *(not in the PNG)* |  | `T_DownblockSprawl_L` | existing, not exported |  |  |  |
| ↳ Down-block and sprawl Right *(not in the PNG)* |  | `T_DownblockSprawl_R` | existing, not exported |  |  |  |
| Top / down start: A bottom, B top from the left *(not in the PNG)* |  | `T_StartTopDown_ABottom_TopFromLeft` | existing, not exported |  |  |  |
| Top / down start: A bottom, B top from the right *(not in the PNG)* |  | `T_StartTopDown_ABottom_TopFromRight` | existing, not exported |  |  |  |
| Top / down start: B bottom, A top from the left *(not in the PNG)* |  | `T_StartTopDown_BBottom_TopFromLeft` | existing, not exported |  |  |  |
| Top / down start: B bottom, A top from the right *(not in the PNG)* |  | `T_StartTopDown_BBottom_TopFromRight` | existing, not exported |  |  |  |
| ↳ Fireman's carry Left Success *(not in the PNG)* |  | `T_FiremansCarry_L_S` | existing, not exported |  | NEARFALL | A |
| ↳ Fireman's carry Left Fail *(not in the PNG)* |  | `T_FiremansCarry_L_F` | existing, not exported |  | FRONTHEAD (A bottom) | B |
| ↳ Fireman's carry Right Success *(not in the PNG)* |  | `T_FiremansCarry_R_S` | existing, not exported |  | NEARFALL | A |
| ↳ Fireman's carry Right Fail *(not in the PNG)* |  | `T_FiremansCarry_R_F` | existing, not exported |  | FRONTHEAD (A bottom) | B |
| ↳ Lateral drop Left Success *(not in the PNG)* |  | `T_LateralDrop_L_S` | existing, not exported |  | NEARFALL | A |
| ↳ Lateral drop Left Fail *(not in the PNG)* |  | `T_LateralDrop_L_F` | existing, not exported |  | TIE | B |
| ↳ Head chancery Left Success *(not in the PNG)* |  | `T_HeadChancery_L_S` | existing, not exported |  | HEAD_CHANCERY | A |
| ↳ Head chancery Left Fail *(not in the PNG)* |  | `T_HeadChancery_L_F` | existing, not exported |  | TIE | B |
| ↳ Head chancery Right Success *(not in the PNG)* |  | `T_HeadChancery_R_S` | existing, not exported |  | HEAD_CHANCERY | A |
| ↳ Head chancery Right Fail *(not in the PNG)* |  | `T_HeadChancery_R_F` | existing, not exported |  | TIE | B |
| ↳ Stuff head to cheap tilt Left Success *(not in the PNG)* |  | `T_CheapTilt_L_S` | existing, not exported |  | TILT_HOLD | A |
| ↳ Stuff head to cheap tilt Left Fail *(not in the PNG)* |  | `T_CheapTilt_L_F` | existing, not exported |  | TOP | B |
| ↳ Stuff head to cheap tilt Right Success *(not in the PNG)* |  | `T_CheapTilt_R_S` | existing, not exported |  | TILT_HOLD | A |
| ↳ Stuff head to cheap tilt Right Fail *(not in the PNG)* |  | `T_CheapTilt_R_F` | existing, not exported |  | TOP | B |
| Covering the opponent's hips in the down position (folkstyle) *(not in the PNG)* |  | `T_CoverHipsFolk` | existing, not exported |  |  |  |
| ↳ Stuff head to crossface tilt Left Success *(not in the PNG)* |  | `T_CrossfaceTilt_L_S` | existing, not exported |  | NEARFALL | A |
| ↳ Stuff head to crossface tilt Left Fail *(not in the PNG)* |  | `T_CrossfaceTilt_L_F` | existing, not exported |  | TOP | B |
| ↳ Stuff head to crossface tilt Right Success *(not in the PNG)* |  | `T_CrossfaceTilt_R_S` | existing, not exported |  | NEARFALL | A |
| ↳ Stuff head to crossface tilt Right Fail *(not in the PNG)* |  | `T_CrossfaceTilt_R_F` | existing, not exported |  | TOP | B |
| ↳ Navy tilt Left Success *(not in the PNG)* |  | `T_NavyTilt_L_S` | existing, not exported |  | TILT_HOLD | A |
| ↳ Navy tilt Left Fail *(not in the PNG)* |  | `T_NavyTilt_L_F` | existing, not exported |  | TOP | B |
| ↳ Navy tilt Right Success *(not in the PNG)* |  | `T_NavyTilt_R_S` | existing, not exported |  | TILT_HOLD | A |
| ↳ Navy tilt Right Fail *(not in the PNG)* |  | `T_NavyTilt_R_F` | existing, not exported |  | TOP | B |
| ↳ Reverse tilt Left Success *(not in the PNG)* |  | `T_ReverseTilt_L_S` | existing, not exported |  | TILT_HOLD_REV | A |
| ↳ Reverse tilt Left Fail *(not in the PNG)* |  | `T_ReverseTilt_L_F` | existing, not exported |  | BROKEN | B |
| ↳ Reverse tilt Right Success *(not in the PNG)* |  | `T_ReverseTilt_R_S` | existing, not exported |  | TILT_HOLD_REV | A |
| ↳ Reverse tilt Right Fail *(not in the PNG)* |  | `T_ReverseTilt_R_F` | existing, not exported |  | BROKEN | B |
| ↳ Two-on-one tilt Left Success *(not in the PNG)* |  | `T_Tilt_L_S` | existing, not exported |  | TILT_HOLD | A |
| ↳ Two-on-one tilt Left Fail *(not in the PNG)* |  | `T_Tilt_L_F` | existing, not exported |  | TOP | B |
| ↳ Two-on-one tilt Right Success *(not in the PNG)* |  | `T_Tilt_R_S` | existing, not exported |  | TILT_HOLD | A |
| ↳ Two-on-one tilt Right Fail *(not in the PNG)* |  | `T_Tilt_R_F` | existing, not exported |  | TOP | B |
| ↳ Back-step throw Left Success *(not in the PNG)* |  | `T_Backstep_L_S` | existing, not exported |  | NEARFALL | A |
| ↳ Back-step throw Left Fail *(not in the PNG)* |  | `T_Backstep_L_F` | existing, not exported |  | TIE | B |
| ↳ Back-step throw Right Success *(not in the PNG)* |  | `T_Backstep_R_S` | existing, not exported |  | NEARFALL | A |
| ↳ Back-step throw Right Fail *(not in the PNG)* |  | `T_Backstep_R_F` | existing, not exported |  | TIE | B |
| ↳ Straight lift, mat return Left Success *(not in the PNG)* |  | `T_StraightLift_L_S` | existing, not exported |  | BROKEN | A |
| ↳ Straight lift, mat return Left Fail *(not in the PNG)* |  | `T_StraightLift_L_F` | existing, not exported |  | REAR | B |
| ↳ Straight lift, mat return Right Success *(not in the PNG)* |  | `T_StraightLift_R_S` | existing, not exported |  | BROKEN | A |
| ↳ Straight lift, mat return Right Fail *(not in the PNG)* |  | `T_StraightLift_R_F` | existing, not exported |  | REAR | B |
| ↳ Suck-back Left Success *(not in the PNG)* |  | `T_SuckBack_L_S` | existing, not exported |  | TOP | A |
| ↳ Suck-back Left Fail *(not in the PNG)* |  | `T_SuckBack_L_F` | existing, not exported |  | REAR | B |
| ↳ Whizzer hip-over Left Success *(not in the PNG)* |  | `T_WhizzerHipOver_L_S` | existing, not exported |  | NEARFALL | A |
| ↳ Whizzer hip-over Left Fail *(not in the PNG)* |  | `T_WhizzerHipOver_L_F` | existing, not exported |  | SINGLE (A held) | B |
| ↳ Whizzer hip-over Right Success *(not in the PNG)* |  | `T_WhizzerHipOver_R_S` | existing, not exported |  | NEARFALL | A |
| ↳ Whizzer hip-over Right Fail *(not in the PNG)* |  | `T_WhizzerHipOver_R_F` | existing, not exported |  | SINGLE (A held) | B |

## Mirror images

| Entry | Next | Clip | Status | Seconds | Ends on | Winner |
| --- | --- | --- | --- | --- | --- | --- |
| ↳ Snap-down to front headlock (mirror image) Success *(not in the PNG)* |  | `T_SnapDownFrontHeadlock_Mirror_S` | existing, not exported |  | FRONTHEAD | A |
| ↳ Snap-down to front headlock (mirror image) Fail *(not in the PNG)* |  | `T_SnapDownFrontHeadlock_Mirror_F` | existing, not exported |  | TIE | B |
| ↳ Two-on-one duck-under (mirror image) Success *(not in the PNG)* |  | `T_TwoOnOneDuckUnder_Mirror_S` | existing, not exported |  | REAR | A |
| ↳ Two-on-one duck-under (mirror image) Fail *(not in the PNG)* |  | `T_TwoOnOneDuckUnder_Mirror_F` | existing, not exported |  | TIE | B |
| ↳ Two-on-one to high dive (mirror image) Success *(not in the PNG)* |  | `T_TwoOnOneHiDive_Mirror_S` | existing, not exported |  | SINGLE | A |
| ↳ Two-on-one to high dive (mirror image) Fail *(not in the PNG)* |  | `T_TwoOnOneHiDive_Mirror_F` | existing, not exported |  | NEUTRAL | B |
| ↳ Build to the base (after a near fall) (mirror image) *(not in the PNG)* |  | `T_BuildToBase_Mirror` | new, not exported |  | TOP |  |
| ↳ Build to the base (after a near fall in the far cradle) (mirror image) *(not in the PNG)* |  | `T_BuildToBaseFarCradle_Mirror` | new, not exported |  | TOP |  |
| ↳ Build to the base (after a near fall in the near cradle) (mirror image) *(not in the PNG)* |  | `T_BuildToBaseNearCradle_Mirror` | new, not exported |  | TOP |  |
| ↳ Escape double arm bar (mirror image) Success *(not in the PNG)* |  | `T_EscapeDoubleArmBar_Mirror_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape double arm bar (mirror image) Fail *(not in the PNG)* |  | `T_EscapeDoubleArmBar_Mirror_F` | new, not exported |  | ARMBAR_DOUBLE (A held) | B |
| ↳ Escape double arm bar, scramble (mirror image) Success *(not in the PNG)* |  | `T_EscapeDoubleArmBarScrap_Mirror_S` | new, not exported |  | TOP | A |
| ↳ Escape double arm bar, scramble (mirror image) Fail *(not in the PNG)* |  | `T_EscapeDoubleArmBarScrap_Mirror_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Escape far arm bar (mirror image) Success *(not in the PNG)* |  | `T_EscapeFarArmBar_Mirror_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape far arm bar (mirror image) Fail *(not in the PNG)* |  | `T_EscapeFarArmBar_Mirror_F` | new, not exported |  | ARMBAR_FAR (A held) | B |
| ↳ Escape far arm bar, scramble (mirror image) Success *(not in the PNG)* |  | `T_EscapeFarArmBarScrap_Mirror_S` | new, not exported |  | TOP | A |
| ↳ Escape far arm bar, scramble (mirror image) Fail *(not in the PNG)* |  | `T_EscapeFarArmBarScrap_Mirror_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Escape near arm bar (mirror image) Success *(not in the PNG)* |  | `T_EscapeNearArmBar_Mirror_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape near arm bar (mirror image) Fail *(not in the PNG)* |  | `T_EscapeNearArmBar_Mirror_F` | new, not exported |  | ARMBAR_NEAR (A held) | B |
| ↳ Escape near arm bar, scramble (mirror image) Success *(not in the PNG)* |  | `T_EscapeNearArmBarScrap_Mirror_S` | new, not exported |  | TOP | A |
| ↳ Escape near arm bar, scramble (mirror image) Fail *(not in the PNG)* |  | `T_EscapeNearArmBarScrap_Mirror_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Escape from the far-side cradle (mirror image) Success *(not in the PNG)* |  | `T_EscapeFarCradle_Mirror_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape from the far-side cradle (mirror image) Fail *(not in the PNG)* |  | `T_EscapeFarCradle_Mirror_F` | new, not exported |  | CRADLE_HOLD_FAR (A held) | B |
| ↳ Scramble out of the far-side cradle (mirror image) Success *(not in the PNG)* |  | `T_EscapeFarCradleScrap_Mirror_S` | new, not exported |  | TOP | A |
| ↳ Scramble out of the far-side cradle (mirror image) Fail *(not in the PNG)* |  | `T_EscapeFarCradleScrap_Mirror_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Escape from the near-side cradle (mirror image) Success *(not in the PNG)* |  | `T_EscapeNearCradle_Mirror_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape from the near-side cradle (mirror image) Fail *(not in the PNG)* |  | `T_EscapeNearCradle_Mirror_F` | new, not exported |  | CRADLE_HOLD (A held) | B |
| ↳ Scramble out of the near-side cradle (mirror image) Success *(not in the PNG)* |  | `T_EscapeNearCradleScrap_Mirror_S` | new, not exported |  | TOP | A |
| ↳ Scramble out of the near-side cradle (mirror image) Fail *(not in the PNG)* |  | `T_EscapeNearCradleScrap_Mirror_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Clock expires on the feet: both relax, hands on the hips, walk back to the ends of the line (mirror image) *(not in the PNG)* |  | `T_ClockExpires_Mirror` | new, not exported |  | STAND_OUT |  |
| ↳ Clock expires on the mat: A lets go, both rest, get up and go to the ends of the line (mirror image) *(not in the PNG)* |  | `T_ClockExpiresTopDown_Mirror` | new, not exported |  | STAND_OUT |  |
| ↳ Idle / closing: from the wide neutral both circle in and settle into the stance (mirror image) *(not in the PNG)* |  | `T_IdleClosing_Mirror` | new, not exported |  | NEUTRAL |  |
| ↳ Neutral, idle movement (loop): circling, a hand feint, a level fake (mirror image) *(not in the PNG)* |  | `T_NeutralIdleMovement_Mirror` | new (the game had L_Idle), not exported |  | NEUTRAL |  |
| ↳ Out of bounds on the feet: whistle, both walk back to the ends of the line (mirror image) *(not in the PNG)* |  | `T_OutOfBounds_Mirror` | new, not exported |  | STAND_OUT |  |
| ↳ Out of bounds in the top / down series: A lets go, both get up and go to the ends of the line (mirror image) *(not in the PNG)* |  | `T_OutOfBoundsTopDown_Mirror` | new, not exported |  | STAND_OUT |  |
| ↳ Stalemate on the feet (mirror image) *(not in the PNG)* |  | `T_Stalemate_Mirror` | new, not exported |  | STAND_OUT |  |
| ↳ Stalemate loop, neutral: hand fighting, a short circle, reset (mirror image) *(not in the PNG)* |  | `T_StalemateLoopNeutral_Mirror` | new, not exported |  | NEUTRAL |  |
| ↳ Stalemate loop, top / down: hold, shift, hand fight, reset (mirror image) *(not in the PNG)* |  | `T_StalemateLoopTopDown_Mirror` | new, not exported |  | TOP | A |
| ↳ Stalemate on the mat (mirror image) *(not in the PNG)* |  | `T_StalemateMat_Mirror` | new, not exported |  | STAND_OUT |  |
| ↳ To the starting line, match done: handshake (mirror image) *(not in the PNG)* |  | `T_ToTheStartingLineDone_Mirror` | new, not exported |  | CENTER |  |
| ↳ Warm-up on the two ends of the line (mirror image) *(not in the PNG)* |  | `T_Warmup_Mirror` | new, not exported |  | STAND_OUT |  |
| ↳ Winner: A has lost (mirror image) *(not in the PNG)* |  | `T_WinnerFail_Mirror` | new (the game had L_Dejected), not exported |  | upright, turned away |  |
| ↳ Winner: A has won (mirror image) *(not in the PNG)* |  | `T_WinnerSuccess_Mirror` | new (the game had L_Celebrate), not exported |  | upright, turned away |  |
| ↳ Winner: A has won the tournament (mirror image) *(not in the PNG)* |  | `T_WinnerTournamentSuccess_Mirror` | new, not exported |  | A on the knees with the fists raised, B offering the hand |  |
| ↳ Escape from the far-cradle pin (mirror image) Success *(not in the PNG)* |  | `T_EscapeFarCradlePin_Mirror_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape from the far-cradle pin (mirror image) Fail *(not in the PNG)* |  | `T_EscapeFarCradlePin_Mirror_F` | new, not exported |  | CRADLE_PIN_FAR (A held) | B |
| ↳ Scramble out of the far-cradle pin (mirror image) Success *(not in the PNG)* |  | `T_EscapeFarCradlePinScrap_Mirror_S` | new, not exported |  | TOP | A |
| ↳ Scramble out of the far-cradle pin (mirror image) Fail *(not in the PNG)* |  | `T_EscapeFarCradlePinScrap_Mirror_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Escape from the near-cradle pin (mirror image) Success *(not in the PNG)* |  | `T_EscapeNearCradlePin_Mirror_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape from the near-cradle pin (mirror image) Fail *(not in the PNG)* |  | `T_EscapeNearCradlePin_Mirror_F` | new, not exported |  | CRADLE_PIN (A held) | B |
| ↳ Scramble out of the near-cradle pin (mirror image) Success *(not in the PNG)* |  | `T_EscapeNearCradlePinScrap_Mirror_S` | new, not exported |  | TOP | A |
| ↳ Scramble out of the near-cradle pin (mirror image) Fail *(not in the PNG)* |  | `T_EscapeNearCradlePinScrap_Mirror_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Far Cradle Fall (mirror image) *(not in the PNG)* |  | `T_FarCradleFall_Mirror` | new, not exported |  | CRADLE_FALL_END |  |
| ↳ Far Cradle Near Fall 2 Points (mirror image) *(not in the PNG)* |  | `T_FarCradleNearFall2_Mirror` | new, not exported |  | CRADLE_PIN_FAR |  |
| ↳ Far Cradle Near Fall 3 Points (mirror image) *(not in the PNG)* |  | `T_FarCradleNearFall3_Mirror` | new, not exported |  | CRADLE_PIN_FAR |  |
| ↳ Far Cradle Near Fall 4 Points (mirror image) *(not in the PNG)* |  | `T_FarCradleNearFall4_Mirror` | new, not exported |  | CRADLE_PIN_FAR |  |
| ↳ Near Cradle Fall (mirror image) *(not in the PNG)* |  | `T_NearCradleFall_Mirror` | new, not exported |  | CRADLE_FALL_END |  |
| ↳ Near Cradle Near Fall 2 Points (mirror image) *(not in the PNG)* |  | `T_NearCradleNearFall2_Mirror` | new, not exported |  | CRADLE_PIN |  |
| ↳ Near Cradle Near Fall 3 Points (mirror image) *(not in the PNG)* |  | `T_NearCradleNearFall3_Mirror` | new, not exported |  | CRADLE_PIN |  |
| ↳ Near Cradle Near Fall 4 Points (mirror image) *(not in the PNG)* |  | `T_NearCradleNearFall4_Mirror` | new, not exported |  | CRADLE_PIN |  |
| ↳ Par terre position idle (loop) (mirror image) *(not in the PNG)* |  | `S_PARTERRE_Mirror` | new, not exported |  | PARTERRE |  |
| ↳ Top / down position idle, top wrestler on the right side (loop) (mirror image) *(not in the PNG)* |  | `S_TOP_RIGHT_SIDE_Mirror` | new, not exported |  | TOP_RIGHT_SIDE |  |
| ↳ Escape a leg (mirror image) *(not in the PNG)* |  | `T_EscapeALeg_Mirror` | new, not exported |  | TOP (A bottom) |  |
| ↳ Escape legs (mirror image) Success *(not in the PNG)* |  | `T_EscapeLegs_Mirror_S` | new, not exported |  | TOP (A bottom) | A |
| ↳ Escape legs (mirror image) Fail *(not in the PNG)* |  | `T_EscapeLegs_Mirror_F` | new, not exported |  | LEGS_RIDE (A bottom) | B |
| ↳ Legs-in entry (mirror image) Success *(not in the PNG)* |  | `T_LegsInEntry_Mirror_S` | new, not exported |  | LEGS_RIDE | A |
| ↳ Legs-in entry (mirror image) Fail *(not in the PNG)* |  | `T_LegsInEntry_Mirror_F` | new, not exported |  | TOP | B |
| ↳ Legs-in to double bar arm (mirror image) Success *(not in the PNG)* |  | `T_LegsInDoubleBarArm_Mirror_S` | new, not exported |  | NEARFALL | A |
| ↳ Legs-in to double bar arm (mirror image) Fail *(not in the PNG)* |  | `T_LegsInDoubleBarArm_Mirror_F` | new, not exported |  | LEGS_RIDE | B |
| ↳ Near Fall 2 Points (mirror image) *(not in the PNG)* |  | `T_NearFall2_Mirror` | new, not exported |  | NEARFALL |  |
| ↳ Near Fall 3 Points (mirror image) *(not in the PNG)* |  | `T_NearFall3_Mirror` | new, not exported |  | NEARFALL |  |
| ↳ Near Fall 4 Points (mirror image) *(not in the PNG)* |  | `T_NearFall4_Mirror` | new, not exported |  | NEARFALL |  |
| ↳ Neck bridge (mirror image) Success *(not in the PNG)* |  | `T_NeckBridge_Mirror_S` | new (the game had T_BridgeTurn), not exported |  | TOP (A bottom) | A |
| ↳ Neck bridge (mirror image) Fail *(not in the PNG)* |  | `T_NeckBridge_Mirror_F` | new (the game had T_BridgeTurn), not exported |  | NEARFALL (A bottom) | B |
| ↳ Pinfall (mirror image) *(not in the PNG)* |  | `T_Pinfall_Mirror` | new (the game had T_PinPressure), not exported |  | FALL_END |  |
| ↳ Technical fall (mirror image) *(not in the PNG)* |  | `T_TechFall_Mirror` | new, not exported |  | TECH_END |  |
| ↳ Tech fall from the leg lace (mirror image) *(not in the PNG)* |  | `T_TechFallLace_Mirror` | new, not exported |  | TECH_END_LACE |  |
| ↳ Blast double scrap (mirror image) Success *(not in the PNG)* |  | `T_BlastDoubleScrap_Mirror_S` | new, not exported |  | TOP | A |
| ↳ Blast double scrap (mirror image) Fail *(not in the PNG)* |  | `T_BlastDoubleScrap_Mirror_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Blast double scrap, stalemate (mirror image) *(not in the PNG)* |  | `T_BlastDoubleScrapStalemate_Mirror` | new, not exported |  | NEUTRAL |  |
| ↳ Snap-down double (mirror image) Success *(not in the PNG)* |  | `T_SnapdownDouble_Mirror_S` | new (the game had T_Snapdown), not exported |  | TOP | A |
| ↳ Snap-down double (mirror image) Fail *(not in the PNG)* |  | `T_SnapdownDouble_Mirror_F` | new (the game had T_Snapdown), not exported |  | OVER_UNDER | B |
| ↳ Snap-down double scrap (mirror image) Success *(not in the PNG)* |  | `T_SnapdownDoubleScrap_Mirror_S` | new, not exported |  | TOP | A |
| ↳ Snap-down double scrap (mirror image) Fail *(not in the PNG)* |  | `T_SnapdownDoubleScrap_Mirror_F` | new, not exported |  | TOP (A bottom) | B |
| ↳ Double-leg shot (mirror image) Success *(not in the PNG)* |  | `T_DoubleLegShot_Mirror_S` | new (the game had T_DoubleLeg), not exported |  | TOP | A |
| ↳ Double-leg shot (mirror image) Fail *(not in the PNG)* |  | `T_DoubleLegShot_Mirror_F` | new (the game had T_DoubleLeg), not exported |  | NEUTRAL | B |
| ↳ Pummel hold (loop) (mirror image) *(not in the PNG)* |  | `T_PummelHold_Mirror` | new, not exported |  | OVER_UNDER |  |
| ↳ Blast double (mirror image) Success *(not in the PNG)* |  | `T_BlastDouble_Mirror_S` | existing, not exported |  | NEARFALL | A |
| ↳ Blast double (mirror image) Fail *(not in the PNG)* |  | `T_BlastDouble_Mirror_F` | existing, not exported |  | FRONTHEAD (A bottom) | B |
| ↳ Covering the hips in the par terre down position (mirror image) *(not in the PNG)* |  | `T_CoverHipsParTerre_Mirror` | existing, not exported |  | PARTERRE |  |
| ↳ Standing takedown criteria to the gut hold (mirror image) *(not in the PNG)* |  | `T_ToGutHold_Mirror` | existing, not exported |  | GUT |  |
| ↳ Standing takedown criteria to the leg lace hold (mirror image) *(not in the PNG)* |  | `T_ToLegLace_Mirror` | existing, not exported |  | LACE |  |
| ↳ Double arm bar (mirror image) Success *(not in the PNG)* |  | `T_DoubleArmBar_Mirror_S` | existing, not exported |  | ARMBAR_DOUBLE | A |
| ↳ Double arm bar (mirror image) Fail *(not in the PNG)* |  | `T_DoubleArmBar_Mirror_F` | existing, not exported |  | BROKEN | B |
| ↳ Double arm bar, turned late (mirror image) Success *(not in the PNG)* |  | `T_DoubleArmBarLate_Mirror_S` | existing, not exported |  | ARMBAR_DOUBLE | A |
| ↳ Double arm bar, turned late (mirror image) Fail *(not in the PNG)* |  | `T_DoubleArmBarLate_Mirror_F` | existing, not exported |  | NEUTRAL | B |
| ↳ Neutral starting position (mirror image) *(not in the PNG)* |  | `T_StartNeutral_Mirror` | existing, not exported |  |  |  |
| ↳ Top / down start: A bottom, B top from the left (mirror image) *(not in the PNG)* |  | `T_StartTopDown_ABottom_TopFromLeft_Mirror` | existing, not exported |  |  |  |
| ↳ Top / down start: A bottom, B top from the left, set and whistle (mirror image) *(not in the PNG)* |  | `T_StartTopDown_ABottom_TopFromLeftSet_Mirror` | existing, not exported |  | TOP (A bottom) |  |
| ↳ Top / down start: A bottom, B top from the right (mirror image) *(not in the PNG)* |  | `T_StartTopDown_ABottom_TopFromRight_Mirror` | existing, not exported |  |  |  |
| ↳ Top / down start: A bottom, B top from the right, set and whistle (mirror image) *(not in the PNG)* |  | `T_StartTopDown_ABottom_TopFromRightSet_Mirror` | existing, not exported |  | TOP_RIGHT_SIDE (A bottom) |  |
| ↳ Top / down start: B bottom, A top from the left (mirror image) *(not in the PNG)* |  | `T_StartTopDown_BBottom_TopFromLeft_Mirror` | existing, not exported |  |  |  |
| ↳ Top / down start: B bottom, A top from the left, set and whistle (mirror image) *(not in the PNG)* |  | `T_StartTopDown_BBottom_TopFromLeftSet_Mirror` | existing, not exported |  | TOP |  |
| ↳ Top / down start: B bottom, A top from the right (mirror image) *(not in the PNG)* |  | `T_StartTopDown_BBottom_TopFromRight_Mirror` | existing, not exported |  |  |  |
| ↳ Top / down start: B bottom, A top from the right, set and whistle (mirror image) *(not in the PNG)* |  | `T_StartTopDown_BBottom_TopFromRightSet_Mirror` | existing, not exported |  | TOP_RIGHT_SIDE |  |
| ↳ Double underhooks (mirror image) Success *(not in the PNG)* |  | `T_DoubleUnderhook_Mirror_S` | existing, not exported |  | DOUBLE_UNDERHOOK | A |
| ↳ Double underhooks (mirror image) Fail *(not in the PNG)* |  | `T_DoubleUnderhook_Mirror_F` | existing, not exported |  | TIE | B |
| ↳ Inside tie (mirror image) Success *(not in the PNG)* |  | `T_InsideTie_Mirror_S` | existing, not exported |  | INSIDE_TIE | A |
| ↳ Inside tie (mirror image) Fail *(not in the PNG)* |  | `T_InsideTie_Mirror_F` | existing, not exported |  | OUTSIDE_TIE | B |
| ↳ Outside to inside tie (mirror image) Success *(not in the PNG)* |  | `T_OutsideToInsideTie_Mirror_S` | existing, not exported |  | INSIDE_TIE | A |
| ↳ Outside to inside tie (mirror image) Fail *(not in the PNG)* |  | `T_OutsideToInsideTie_Mirror_F` | existing, not exported |  | OUTSIDE_TIE | B |
| ↳ Covering the opponent's hips in the down position (folkstyle) (mirror image) *(not in the PNG)* |  | `T_CoverHipsFolk_Mirror` | existing, not exported |  |  |  |
