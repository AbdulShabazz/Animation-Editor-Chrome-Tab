# Tie cues of the tie loops and the tie clips

Written by `node tools/tie_cues.mjs` on 2026-12-05 (TODO.md 2.6, "Entries from the tie position"). The rules are at the top of the tool.
Each wrestler carries his own cues on his own sequence, one track per kind (`ME_Cues_TieWeight`, `ME_Cues_TieArm`, `ME_Cues_Level`, `ME_Cues_Stance`). Frames are seconds of the clip; the mirror images exchange Left and Right.

| Clip | Wrestler | Weight | Arms | Level | Stance |
| --- | --- | --- | --- | --- | --- |
| CollarTieUp Success | A | Pull 0.77-0.97, Still 0.97-2.23 | CollarHead 0.77-2.23 | Upright 0.77-2.23 | Lead.Left 0.77-2.23 |
| CollarTieUp Success | B | Push 0.77-1.02, Still 1.02-2.23 | CollarHead 1.00-2.23 | Upright 0.77-2.23 | Lead.Left 0.77-2.23 |
| CollarTieUp Fail | A | - | - | - | - |
| CollarTieUp Fail | B | - | - | - | - |
| ElbowTie Success | A | Still 0.00-0.32, Pull 0.32-0.52, Still 0.52-1.27 | CollarHead 0.00-1.27 | Upright 0.00-1.27 | Lead.Left 0.00-1.27 |
| ElbowTie Success | B | Still 0.00-0.25, Pull 0.25-0.40, Push 0.40-0.78, Still 0.78-1.27 | CollarHead 0.00-0.40 | Upright 0.00-1.27 | Lead.Left 0.00-1.27 |
| ElbowTie Fail | A | Still 0.00-0.32, Pull 0.32-0.40, Push 0.40-0.63, Pull 0.63-0.73 | CollarHead 0.00-0.50 | Upright 0.00-0.73 | Lead.Left 0.00-0.73 |
| ElbowTie Fail | B | Still 0.00-0.25, Pull 0.25-0.53, Still 0.53-0.73 | CollarHead 0.00-0.40 | Upright 0.00-0.73 | Lead.Left 0.00-0.73 |
| InsideTie Success | A | Still 0.73-1.27 | - | Upright 0.73-1.27 | Lead.Left 0.73-1.27 |
| InsideTie Success | B | Still 0.73-1.27 | ElbowOut 0.73-1.27 | Upright 0.73-1.27 | Lead.Left 0.73-1.27 |
| InsideTie Fail | A | Still 0.77-1.20 | ElbowOut 0.77-1.20 | Upright 0.77-1.20 | Lead.Left 0.77-1.20 |
| InsideTie Fail | B | Still 0.77-1.20 | - | Upright 0.77-1.20 | Lead.Left 0.77-1.20 |
| OutsideToInsideTie Success | A | Still 0.23-1.23 | ElbowOut 0.23-0.57 | Upright 0.23-1.23 | Lead.Left 0.23-1.23 |
| OutsideToInsideTie Success | B | Still 0.23-1.23 | ElbowOut 0.73-1.23 | Upright 0.23-1.23 | Lead.Left 0.23-1.23 |
| OutsideToInsideTie Fail | A | Still 0.23-1.23 | ElbowOut 0.23-1.23 | Upright 0.23-1.23 | Lead.Left 0.23-1.23 |
| OutsideToInsideTie Fail | B | Still 0.23-1.23 | - | Upright 0.23-1.23 | Lead.Left 0.23-1.23 |
| TwoOnOne Success | A | Still 0.00-0.40, Push 0.40-0.93, Still 0.93-1.23 | CollarHead 0.00-0.27 | Upright 0.00-1.23 | Lead.Left 0.00-1.23 |
| TwoOnOne Success | B | Still 0.00-0.40, Push 0.40-0.95, Still 0.95-1.23 | CollarHead 0.00-0.40 | Upright 0.00-1.23 | Lead.Left 0.00-1.23 |
| TwoOnOne Fail | A | Still 0.00-0.40, Push 0.40-0.55, Still 0.55-1.27 | CollarHead 0.00-0.27, CollarHead 0.80-1.27 | Upright 0.00-1.27 | Lead.Left 0.00-1.27 |
| TwoOnOne Fail | B | Still 0.00-0.57, Pull 0.57-0.68, Still 0.68-1.27 | CollarHead 0.00-0.40, CollarHead 0.80-1.27 | Upright 0.00-1.27 | Lead.Left 0.00-1.27 |
| TwoOnOneHiDive Success | A | Still 0.00-0.33 | - | Upright 0.00-0.33 | Lead.Left 0.00-0.33 |
| TwoOnOneHiDive Success | B | Pull 0.00-0.33 | - | Upright 0.00-0.33 | Lead.Left 0.00-0.33 |
| TwoOnOneHiDive Fail | A | Still 0.00-0.33 | - | Upright 0.00-0.33 | Lead.Left 0.00-0.33 |
| TwoOnOneHiDive Fail | B | Pull 0.00-0.33 | - | Upright 0.00-0.33 | Lead.Left 0.00-0.33 |
| TwoOnOneDuckUnder Success | A | Still 0.00-0.40 | - | Upright 0.00-0.40 | Lead.Left 0.00-0.40 |
| TwoOnOneDuckUnder Success | B | Pull 0.00-0.40 | - | Upright 0.00-0.40 | Lead.Left 0.00-0.40 |
| TwoOnOneDuckUnder Fail | A | Still 0.00-0.40, Pull 0.83-0.98, Still 0.98-1.30 | CollarHead 0.83-1.30 | Upright 0.00-0.40, Upright 0.83-1.30 | Lead.Left 0.00-0.40, Lead.Left 0.83-1.30 |
| TwoOnOneDuckUnder Fail | B | Pull 0.00-0.40, Pull 0.83-1.02, Still 1.02-1.30 | CollarHead 0.83-1.30 | Upright 0.00-0.40, Upright 0.83-1.30 | Lead.Left 0.00-0.40, Lead.Left 0.83-1.30 |
| DoubleUnderhook Success | A | Still 0.00-0.15, Push 0.15-0.83 | CollarHead 0.00-0.20, Underhook 0.53-1.27 | Upright 0.00-0.83 | Lead.Left 0.00-0.83 |
| DoubleUnderhook Success | B | Still 0.00-0.43, Push 0.43-0.83 | CollarHead 0.00-0.33, ElbowOut 0.53-1.27 | Upright 0.00-0.83 | Lead.Left 0.00-0.83 |
| DoubleUnderhook Fail | A | Still 0.00-0.15, Push 0.15-0.43, Still 0.43-0.85, Pull 0.85-1.15, Still 1.15-1.37 | CollarHead 0.00-0.20, CollarHead 1.00-1.37 | Upright 0.00-1.37 | Lead.Left 0.00-1.37 |
| DoubleUnderhook Fail | B | Still 0.00-0.43, Pull 0.43-0.73, Still 0.73-0.87, Push 0.87-1.20, Still 1.20-1.37 | CollarHead 0.00-0.33, CollarHead 1.00-1.37 | Upright 0.00-1.37 | Lead.Left 0.00-1.37 |
| PummelHold | A | Still 0.00-0.42, Pull 0.42-0.52, Still 0.52-1.65, Pull 1.65-1.75, Still 1.75-2.40 | Underhook 0.00-2.40 | Upright 0.00-2.40 | Lead.Left 0.00-0.65, Square 0.65-1.80, Lead.Left 1.80-2.40 |
| PummelHold | B | Still 0.00-0.45, Pull 0.45-0.55, Still 0.55-1.62, Pull 1.62-1.72, Still 1.72-2.40 | Underhook 0.00-2.40 | Upright 0.00-2.40 | Lead.Left 0.00-0.67, Square 0.67-1.80, Lead.Left 1.80-2.40 |
| Pummeling Success | A | Push 0.00-0.38, Still 0.38-1.33 | CollarHead 0.00-0.27, Underhook 0.27-1.33 | Upright 0.00-1.33 | Lead.Left 0.00-1.33 |
| Pummeling Success | B | Push 0.00-0.30, Still 0.30-0.77, Pull 0.77-1.22, Still 1.22-1.33 | CollarHead 0.00-0.27, Underhook 0.27-0.50 | Upright 0.00-1.33 | Lead.Left 0.00-1.33 |
| Pummeling Fail | A | Push 0.00-0.38, Still 0.38-0.77, Pull 0.77-1.23, Still 1.23-1.33 | CollarHead 0.00-0.27, Underhook 0.27-0.50 | Upright 0.00-1.33 | Lead.Left 0.00-1.33 |
| Pummeling Fail | B | Push 0.00-0.30, Still 0.30-1.33 | CollarHead 0.00-0.27, Underhook 0.27-1.33 | Upright 0.00-1.33 | Lead.Left 0.00-1.33 |
| Underhook Success | A | Still 0.00-0.15, Push 0.15-0.30, Still 0.30-0.40, Push 0.40-0.72, Still 0.72-1.27 | CollarHead 0.00-0.27, Underhook 0.40-1.27 | Upright 0.00-1.27 | Lead.Left 0.00-1.27 |
| Underhook Success | B | Still 0.00-0.50, Push 0.50-0.87, Pull 0.87-0.97, Still 0.97-1.27 | CollarHead 0.00-0.40 | Upright 0.00-1.27 | Lead.Left 0.00-1.27 |
| Underhook Fail | A | Still 0.00-0.15, Push 0.15-0.30, Still 0.30-0.40, Push 0.40-0.53 | CollarHead 0.00-0.27 | Upright 0.00-0.53 | Lead.Left 0.00-0.53 |
| Underhook Fail | B | Still 0.00-0.40, Pull 0.40-0.53 | CollarHead 0.00-0.40 | Upright 0.00-0.53 | Lead.Left 0.00-0.53 |
| WristTieHold | A | Still 0.00-1.17, Pull 1.17-1.35, Still 1.35-1.70, Push 1.70-1.80, Still 1.80-2.47 | - | Upright 0.00-2.47 | Lead.Left 0.00-2.47 |
| WristTieHold | B | Still 0.00-0.48, Pull 0.48-0.68, Still 0.68-1.05, Push 1.05-1.30, Still 1.30-1.55, Pull 1.55-1.70, Still 1.70-2.47 | Posting 1.37-1.83 | Upright 0.00-2.47 | Lead.Left 0.00-2.47 |
| WristTieBaseball Success | A | Push 0.33-0.67, Still 0.67-1.27 | - | Upright 0.33-1.27 | Lead.Left 0.33-1.27 |
| WristTieBaseball Success | B | Pull 0.33-0.53, Push 0.53-0.80, Still 0.80-1.27 | - | Upright 0.33-1.27 | Lead.Left 0.33-1.27 |
| WristTieBaseball Fail | A | Push 0.33-0.53 | - | Upright 0.33-0.53 | Lead.Left 0.33-0.53 |
| WristTieBaseball Fail | B | Pull 0.33-0.53 | - | Upright 0.33-0.53 | Lead.Left 0.33-0.53 |

Tags (register them as gameplay tags): `Cue.Tie.Weight.Push`, `Cue.Tie.Weight.Still`, `Cue.Tie.Weight.Pull`, `Cue.Tie.Arm.CollarHead`, `Cue.Tie.Arm.Underhook`, `Cue.Tie.Arm.Extended`, `Cue.Tie.Arm.Posting`, `Cue.Tie.Arm.ElbowOut`, `Cue.Tie.Arm.WristFree`, `Cue.Level.Upright`, `Cue.Level.Low`, `Cue.Stance.Lead.Left`, `Cue.Stance.Lead.Right`, `Cue.Stance.Square`.
