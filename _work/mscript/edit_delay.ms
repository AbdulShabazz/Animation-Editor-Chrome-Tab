// T_CollarTieUp_L_F · 60 fps · 129 frames (2.133 s)
// Decompiled by mscript 1.0. Vectors (forward, left, up) in cm in each wrestler's own frame;
// angles (pitch, yaw, roll) in degrees; time in ms (a block per key frame). The language: tools/MSCRIPT.md.
clip('T_CollarTieUp_L_F', { fps: 60, rig: 'Male' })
// ---- 0 ms · f0
notify('Phase_Setup', { track: 'Phases', ms: 667, payload: { phase: 'Setup' } })
notify('BranchWindow_A', { track: 'Windows', ms: 667, char: 'A', payload: { window: 'branch', wrestler: 'A', role: 'performer', closes: 'Branch', technique: 'CollarTieUp' } })
A.pose(NEUTRAL, { mirror: true })
B.pose(NEUTRAL, { mirror: true })
delay(133) // ---- 133 ms · f8
A.pelvis.to(2.485, 0, -19.648) + A.pelvis.rot(31, 0, 0) + A.elbow_l.swivel(29.29) + A.hand_r.to(56, -12, 102)
  + A.elbow_r.swivel(64.19) + A.knee_l.swivel(5.57) + A.foot_r.to(22, -17, 20) + A.knee_r.swivel(9.97)
  + A.hold(torso.rot, head.rot, hand_l.to, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.yaw, foot_r.roll)
delay(67) // ---- 200 ms · f12
B.pelvis.to(0.485, 0, -18.648) + B.pelvis.rot(29, 0, 0) + B.torso.rot(24, 0, 0) + B.head.rot(-34, 0, 0)
  + B.hand_l.to(54, 14, 104) + B.elbow_l.swivel(49.62) + B.hand_r.to(40, -16, 94) + B.elbow_r.swivel(29.33)
  + B.knee_l.swivel(5.91) + B.knee_r.swivel(8.81)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll)
delay(67) // ---- 267 ms · f16
notify('BranchWindow_B', { track: 'Windows', ms: 400, char: 'B', payload: { window: 'branch', wrestler: 'B', role: 'opponent', closes: 'Branch', technique: 'CollarTieUp' } })
A.pelvis.to(7.485, 1, -19.648) + A.pelvis.rot(32, 0, 0) + A.head.rot(-34, 0, 0) + A.hand_l.to(49, 17, 94)
  + A.elbow_l.swivel(32.35) + A.hand_r.to(53, -9, 96) + A.elbow_r.swivel(43.21) + A.foot_l.to(-10, 19, 19)
  + A.knee_l.swivel(4.91) + A.foot_r.to(26, -16, 14) + A.knee_r.swivel(9.66)
  + A.hold(torso.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.yaw, foot_l.roll, foot_r.yaw, foot_r.roll)
delay(100) // ---- 367 ms · f22
B.pelvis.to(1.485, 1, -18.648) + B.pelvis.rot(30, 0, 0) + B.head.rot(-33, 0, 0) + B.hand_l.to(62, 10, 98)
  + B.elbow_l.swivel(50.82) + B.hand_r.to(43, -13, 90) + B.elbow_r.swivel(29.26) + B.knee_l.swivel(5.95)
  + B.knee_r.swivel(8.55)
  + B.hold(torso.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll)
delay(33) // ---- 400 ms · f24
A.pelvis.to(10.485, 2, -19.648) + A.pelvis.rot(33, 0, 0) + A.head.rot(-33, 0, 0) + A.hand_l.to(52, 16, 98)
  + A.elbow_l.swivel(42.42) + A.hand_r.to(54, -10, 86) + A.elbow_r.swivel(30.13) + A.foot_l.to(-6, 22, 14)
  + A.knee_l.swivel(4.73) + A.knee_r.swivel(8.99)
  + A.hold(torso.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll)
delay(200) // inserted
delay(133) // ---- 533 ms · f32
mark('Reach')
notify('Reach', { track: 'Events', payload: { label: 'Reach' } })
A.pelvis.to(14.485, 5, -18.648) + A.pelvis.rot(34, 0, 0) + A.torso.rot(24, 0, 0) + A.head.rot(-32, 0, 0)
  + A.hand_l.to(60, 15, 106) + A.elbow_l.swivel(142.49) + A.hand_r.to(66, -20, 98) + A.elbow_r.swivel(-21.3)
  + A.knee_l.swivel(5.09) + A.foot_r.to(34, -14, 20) + A.knee_r.swivel(9.82)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.yaw, foot_r.roll)
delay(34) // ---- 567 ms · f34
B.pelvis.to(4.485, 3, -17.648) + B.head.rot(-32, 0, 0) + B.hand_l.to(46, 17, 98) + B.elbow_l.swivel(34.43)
  + B.hand_r.to(46, -11, 94) + B.elbow_r.swivel(30.75) + B.knee_l.swivel(6.2) + B.foot_r.to(20, -15, 19)
  + B.knee_r.swivel(8.76)
  + B.hold(pelvis.rot, torso.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.yaw, foot_r.roll)
delay(100) // ---- 667 ms · f40
mark('Defense', { kind: 'branch' })
notify('Phase_Defense', { track: 'Phases', ms: 1467, payload: { phase: 'Defense' } })
notify('Branch', { track: 'Flow', payload: { technique: 'CollarTieUp', label: 'Defense' } })
A.pelvis.to(20.485, 7, -16.648) + A.pelvis.rot(36, 0, 0) + A.torso.rot(22, 0, 0) + A.head.rot(-30, 0, 0)
  + A.hand_l.to(88, 8, 114) + A.elbow_l.swivel(211.42) + A.hand_r.to(86, -22, 96) + A.elbow_r.swivel(-25.26)
  + A.foot_l.to(-7.765, 21.625, 12.209) + A.foot_l.roll(10) + A.knee_l.swivel(5.1) + A.foot_r.to(41, -12, 14)
  + A.knee_r.swivel(10.07)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.yaw, foot_r.yaw, foot_r.roll)
B.pelvis.to(8.485, 5, -16.648) + B.pelvis.rot(32, 0, 0) + B.head.rot(-30, 0, 0) + B.hand_l.to(50, 19, 98)
  + B.elbow_l.swivel(34.22) + B.hand_r.to(48, -9, 96) + B.elbow_r.swivel(30.25) + B.knee_l.swivel(6.28)
  + B.foot_r.to(24, -14, 14) + B.knee_r.swivel(8.63)
  + B.hold(torso.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.yaw, foot_r.roll)
delay(33) // ---- 700 ms · f42
A.pelvis.to(21.242, 7.355, -16.493) + A.pelvis.rot(36.698, 0.028, 0) + A.torso.rot(21.822, 0, 0)
  + A.head.rot(-29.927, 0, 0) + A.hand_l.to(91.08, 4.857, 115.12) + A.hand_r.to(87.846, -21.282, 100.14)
  + A.foot_l.to(-6.752, 22.196, 13.882) + A.foot_l.yaw(12.028) + A.foot_l.roll(6.659)
  + A.foot_r.to(41.414, -11.882, 13.645) + A.foot_r.yaw(-11.972)
  + A.hold(elbow_l.swivel, shoulder_l.shrug, wrist_l.rot, elbow_r.swivel, shoulder_r.shrug, wrist_r.rot, knee_l.swivel, foot_r.roll, knee_r.swivel)
B.pelvis.to(8.768, 5.027, -16.573) + B.pelvis.rot(31.754, -0.623, 0) + B.torso.rot(23.251, 0, 0)
  + B.head.rot(-30.904, 0, 0) + B.hand_l.to(49.81, 18.348, 99) + B.hand_r.to(49.877, -10.431, 100.41)
  + B.foot_l.to(-14.05, 16.96, 13.96) + B.foot_l.yaw(11.377) + B.foot_r.to(24.756, -14.041, 14.157)
  + B.foot_r.yaw(-12.623)
  + B.hold(elbow_l.swivel, shoulder_l.shrug, wrist_l.rot, elbow_r.swivel, shoulder_r.shrug, wrist_r.rot, foot_l.roll, knee_l.swivel, foot_r.roll, knee_r.swivel)
delay(33) // ---- 733 ms · f44
mark('Block')
notify('Block', { track: 'Events', payload: { label: 'Block' } })
B.pelvis.to(7.485, 5, -16.648, { ease: 'out' }) + B.pelvis.rot(30, -2, 0, { ease: 'out' })
  + B.torso.rot(22, 0, 0, { ease: 'out' }) + B.head.rot(-34, 0, 0, { ease: 'out' })
  + B.hand_l.to(47.464, 17.595, 98, { ease: 'out' }) + B.elbow_l.swivel(30.86, { ease: 'out' })
  + B.hand_r.to(52.667, -13.333, 108.333, { ease: 'out' }) + B.elbow_r.swivel(45.85, { ease: 'out' })
  + B.foot_l.to(-14.004, 17, 14, { ease: 'out' }) + B.foot_l.yaw(10, { ease: 'out' })
  + B.knee_l.swivel(6.49, { ease: 'out' }) + B.foot_r.to(23.997, -14.005, 14, { ease: 'out' })
  + B.foot_r.yaw(-14, { ease: 'out' }) + B.knee_r.swivel(8.93, { ease: 'out' })
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll, { ease: 'out' })
B.hand_r.snapTo(A.hand_l, { name: 'Right hand blocks the wrist', ref: 'hand_r', offset: [-2, 0, -3], blend: [33, 133] })
delay(34) // ---- 767 ms · f46
A.pelvis.to(21.485, 7, -16.648) + A.pelvis.rot(37, 0, 0) + A.torso.rot(22, 0, 0) + A.head.rot(-30, 0, 0)
  + A.hand_l.to(84, 16, 110) + A.elbow_l.swivel(192.01) + A.hand_r.to(84, -22, 96) + A.elbow_r.swivel(18.43)
  + A.foot_l.to(-6, 22, 14) + A.foot_l.yaw(12) + A.foot_l.roll(0) + A.knee_l.swivel(4.96)
  + A.foot_r.to(41, -12, 14) + A.foot_r.yaw(-12) + A.knee_r.swivel(10.02)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll)
delay(133) // ---- 900 ms · f54
B.hand_r.release()
B.pelvis.to(4.485, 12, -17.648) + B.pelvis.rot(30, -8, 0) + B.hand_l.to(47.261, 18.038, 96)
  + B.elbow_l.swivel(32.01) + B.hand_r.to(57.197, -22.397, 91) + B.elbow_r.swivel(24.9)
  + B.foot_l.to(-13.999, 17.004, 14) + B.foot_l.yaw(4) + B.knee_l.swivel(8.06)
  + B.foot_r.to(18.001, -6.004, 20) + B.foot_r.yaw(-20) + B.knee_r.swivel(9.71)
  + B.hold(torso.rot, head.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(33) // ---- 933 ms · f56
A.pelvis.to(22.485, 6, -17.648) + A.pelvis.rot(38, -2, 0) + A.torso.rot(23, 0, 0)
  + A.hand_l.to(80.003, 23.997, 90) + A.elbow_l.swivel(30.65) + A.hand_r.to(79.998, -20, 94)
  + A.elbow_r.swivel(23.62) + A.foot_l.to(-5.999, 21.997, 14) + A.foot_l.yaw(10) + A.knee_l.swivel(4.65)
  + A.foot_r.to(41.003, -12.004, 14) + A.foot_r.yaw(-14) + A.knee_r.swivel(10.77)
  + A.hold(head.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(134) // ---- 1067 ms · f64
mark('Circle')
notify('Circle', { track: 'Events', payload: { label: 'Circle' } })
B.pelvis.to(2.485, 20, -18.648) + B.pelvis.rot(31, -16, 0) + B.torso.rot(24, 0, 0)
  + B.hand_l.to(46.232, 21.881, 94) + B.elbow_l.swivel(31.74) + B.hand_r.to(36.04, -6.406, 90)
  + B.elbow_r.swivel(28.07) + B.foot_l.to(-20.005, 32, 20) + B.foot_l.yaw(-4) + B.knee_l.swivel(7.1)
  + B.foot_r.to(16.002, 2.003, 14) + B.foot_r.yaw(-28) + B.knee_r.swivel(11.04)
  + B.hold(head.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(33) // ---- 1100 ms · f66
A.pelvis.to(20.485, 4, -18.648) + A.pelvis.rot(35, -7, 0) + A.torso.rot(24, 0, 0) + A.head.rot(-32, 0, 0)
  + A.hand_l.to(61.652, 15.006, 88) + A.elbow_l.swivel(27.77) + A.hand_r.to(64.438, -11.531, 98)
  + A.elbow_r.swivel(49.56) + A.foot_l.to(-6, 22.003, 14) + A.foot_l.yaw(5) + A.knee_l.swivel(4.82)
  + A.foot_r.to(40.997, -11.998, 14) + A.foot_r.yaw(-19) + A.knee_r.swivel(12.25)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(133) // ---- 1233 ms · f74
A.pelvis.to(18.485, 3, -18.648) + A.pelvis.rot(35, -9, 0) + A.hand_l.to(60.01, 12.546, 88)
  + A.hand_r.to(72.001, -24, 104) + A.elbow_r.swivel(22.76) + A.foot_l.to(-6.003, 21.999, 14)
  + A.foot_l.yaw(3) + A.knee_l.swivel(4.79) + A.foot_r.to(35.996, -14.997, 20) + A.foot_r.yaw(-21)
  + A.knee_r.swivel(11.89)
  + A.hold(torso.rot, head.rot, elbow_l.swivel, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
B.pelvis.to(0.485, 24, -19.648) + B.pelvis.rot(30, -20, 0) + B.torso.rot(25, 0, 0) + B.head.rot(-35, 0, 0)
  + B.hand_l.to(44.939, 24.67, 92) + B.elbow_l.swivel(30.27) + B.hand_r.to(33.995, -5.4, 92)
  + B.elbow_r.swivel(30.27) + B.foot_l.to(-21.999, 37.998, 14) + B.foot_l.yaw(-8) + B.knee_l.swivel(7.11)
  + B.foot_r.to(16.001, 2.001, 14) + B.foot_r.yaw(-32) + B.knee_r.swivel(11.66)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(134) // ---- 1367 ms · f82
A.pelvis.to(14.485, 1, -19.648) + A.pelvis.rot(33, -10, 0) + A.torso.rot(25, 0, 0) + A.head.rot(-34, 0, 0)
  + A.hand_l.to(58.14, 9.464, 90) + A.elbow_l.swivel(29.81) + A.hand_r.to(52.931, -20.081, 92)
  + A.elbow_r.swivel(31.84) + A.foot_l.to(-5.997, 22.001, 14) + A.foot_l.yaw(2) + A.knee_l.swivel(4.62)
  + A.foot_r.to(30.004, -17.998, 14) + A.foot_r.yaw(-22) + A.knee_r.swivel(10.61)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(66) // ---- 1433 ms · f86
B.pelvis.to(0.485, 18, -19.648) + B.pelvis.rot(30, -14, 0) + B.hand_l.to(44.623, 23.364, 92)
  + B.hand_r.to(36.882, -7.685, 92) + B.foot_l.to(-21.996, 37.995, 14) + B.foot_l.yaw(-2)
  + B.knee_l.swivel(5.4) + B.foot_r.to(15.003, -4.003, 19) + B.foot_r.yaw(-26) + B.knee_r.swivel(10.4)
  + B.hold(torso.rot, head.rot, elbow_l.swivel, shoulder_l.shrug, wrist_l.rot, elbow_r.swivel, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(100) // ---- 1533 ms · f92
mark('Break')
notify('Break', { track: 'Events', payload: { label: 'Break' } })
A.pelvis.to(9.485, 0, -19.648) + A.pelvis.rot(31, -8, 0) + A.head.rot(-35, 0, 0)
  + A.hand_l.to(52.818, 9.999, 92) + A.elbow_l.swivel(30.5) + A.hand_r.to(48.364, -21.69, 92)
  + A.elbow_r.swivel(30.5) + A.foot_l.to(-10.002, 20.999, 19) + A.foot_l.yaw(4) + A.knee_l.swivel(4.47)
  + A.foot_r.to(30, -17.998, 14) + A.foot_r.yaw(-20) + A.knee_r.swivel(11.18)
  + A.hold(torso.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(100) // ---- 1633 ms · f98
B.pelvis.to(0.485, 10, -19.648) + B.pelvis.rot(30, -8, 0) + B.hand_l.to(43.818, 19.999, 92)
  + B.hand_r.to(39.364, -11.69, 92) + B.foot_l.to(-19.002, 29.999, 19) + B.foot_l.yaw(4)
  + B.knee_l.swivel(4.83) + B.foot_r.to(16.003, -11.002, 14) + B.foot_r.yaw(-20) + B.knee_r.swivel(9.44)
  + B.hold(torso.rot, head.rot, elbow_l.swivel, shoulder_l.shrug, wrist_l.rot, elbow_r.swivel, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(67) // ---- 1700 ms · f102
A.pelvis.to(5.485, 0, -19.648) + A.pelvis.rot(30, -4, 0) + A.hand_l.to(48.014, 13.031, 92)
  + A.elbow_l.swivel(30.27) + A.hand_r.to(45.782, -18.891, 92) + A.elbow_r.swivel(30.27)
  + A.foot_l.to(-14.001, 17.999, 14) + A.foot_l.yaw(8) + A.knee_l.swivel(5.36)
  + A.foot_r.to(22.998, -17.999, 18) + A.foot_r.yaw(-16) + A.knee_r.swivel(9.83)
  + A.hold(torso.rot, head.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(133) // ---- 1833 ms · f110
B.pelvis.to(0.485, 4, -19.648) + B.pelvis.rot(30, -3, 0) + B.hand_l.to(42.78, 17.78, 92)
  + B.hand_r.to(41.105, -14.176, 92) + B.foot_l.to(-15.001, 20.998, 14) + B.foot_l.yaw(9)
  + B.knee_l.swivel(5.72) + B.foot_r.to(15.997, -15.003, 17) + B.foot_r.yaw(-15) + B.knee_r.swivel(9.03)
  + B.hold(torso.rot, head.rot, elbow_l.swivel, shoulder_l.shrug, wrist_l.rot, elbow_r.swivel, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(67) // ---- 1900 ms · f114
A.pelvis.to(1.485, 0, -19.648) + A.pelvis.rot(30, -1, 0) + A.hand_l.to(43.273, 15.265, 92)
  + A.hand_r.to(42.714, -16.731, 92) + A.foot_l.to(-13.996, 17.004, 17) + A.foot_l.yaw(11)
  + A.knee_l.swivel(5.58) + A.foot_r.to(15.996, -17.004, 14) + A.foot_r.yaw(-13) + A.knee_r.swivel(8.9)
  + A.hold(torso.rot, head.rot, elbow_l.swivel, shoulder_l.shrug, wrist_l.rot, elbow_r.swivel, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(100) // ---- 2000 ms · f120
B.pelvis.to(0.485, 1, -19.648) + B.pelvis.rot(30, 0, 0) + B.hand_l.to(42, 17, 92) + B.hand_r.to(42, -15, 92)
  + B.foot_l.to(-14, 18, 17) + B.foot_l.yaw(12) + B.knee_l.swivel(5.64) + B.foot_r.to(16, -17, 14)
  + B.foot_r.yaw(-12) + B.knee_r.swivel(8.72)
  + B.hold(torso.rot, head.rot, elbow_l.swivel, shoulder_l.shrug, wrist_l.rot, elbow_r.swivel, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(33) // ---- 2033 ms · f122
notify('Outcome_Fail', { track: 'Flow', payload: { series: 'Collar Tie Series', entry: 'Collar Tie Left Fail', result: 'Fail', winner: 'B', winnerRole: 'opponent', next: '', endsOn: 'NEUTRAL', technique: 'CollarTieUp' } })
delay(100) // ---- 2133 ms · f128
A.pose(NEUTRAL, { mirror: true, ease: 'out' })
B.pose(NEUTRAL, { mirror: true, ease: 'out' })
end()

// ---- data the statements above do not show (ids, solved grip offsets, settings); keep it to keep the clip exact
extras({
  base: { B: { 'root.yaw': -180 } },
  ids: {
    markers: ['mmx50xk2d11q', 'mmx50xk2d11p', 'mmx50xk2d11r', 'mmx50xk2d11s', 'mmx50xk2d11t'],
    notifies: ['ntfmx50xk2w11u', 'ntfmx50xk3211x', 'ntfmx50xk3411y', 'ntfmx50xk3611z', 'ntfmx50xk2y11v', 'ntfmx50xk3011w', 'ntfmx50xk38120', 'ntfmx50xk3a121', 'ntfmx50xk3c122', 'ntfmx50xk3e123'],
  },
  contacts: [{ sig: 'B.hand_r>A.hand_l|hand_r|[0,-3,2]', id: 'gripmx50xk2d11o', off: [-2.622, -2.379, -0.682], rot: [0, 0, 0, 1] }],
})
