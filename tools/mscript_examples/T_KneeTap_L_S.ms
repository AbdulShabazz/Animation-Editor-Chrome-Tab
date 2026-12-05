// T_KneeTap_L_S · 60 fps · 97 frames (1.600 s) · from T_KneeTap_L_S.motion.json
// Decompiled by mscript 1.1. Vectors (forward, left, up) in cm in each wrestler's own frame;
// angles (pitch, yaw, roll) in degrees; time in ms (a block per key frame). The language: tools/MSCRIPT.md.
clip('T_KneeTap_L_S', { fps: 60, rig: 'Male' })
// ---- 0 ms · f0
notify('Phase_Setup', { track: 'Phases', ms: 333, payload: { phase: 'Setup', properties: { Phase: 'Setup' } }, class: '/Game/Anim/Notifies/BP_ANS_Phase.BP_ANS_Phase_C' })
notify('BranchWindow_A', { track: 'Windows', ms: 333, char: 'A', payload: { window: 'branch', wrestler: 'A', role: 'performer', closes: 'Branch', technique: 'KneeTap', properties: { Wrestler: 'A', Kind: 'branch', Closes: 'Branch', Next: '', Technique: 'KneeTap' } }, class: '/Game/Anim/Notifies/BP_ANS_Window.BP_ANS_Window_C' })
A.pose(TIE, { mirror: true })
B.pose(TIE, { mirror: true })
A.hand_r.snapTo(B.elbow_l, { name: 'Right hand on lowerarm r', ref: 'lowerarm_r', offset: [0, 0, 1], blend: [0, 133] })
A.hand_l.snapTo(B.neck, { name: 'Left hand on neck 01', offset: [8.8, 1.8, 5], blend: [0, 133] })
B.hand_r.snapTo(A.elbow_l, { name: 'Right hand on lowerarm r', ref: 'lowerarm_r', offset: [0, 0, 1], blend: [0, 133] })
B.hand_l.snapTo(A.neck, { name: 'Left hand on neck 01', offset: [8.8, 1.8, 5], blend: [0, 133] })
delay(33) // ---- 33 ms · f2
A.hand_r.release()
B.hand_r.release()
delay(100) // ---- 133 ms · f8
A.hand_l.release()
notify('BranchWindow_B', { track: 'Windows', ms: 200, char: 'B', payload: { window: 'branch', wrestler: 'B', role: 'opponent', closes: 'Branch', technique: 'KneeTap', properties: { Wrestler: 'B', Kind: 'branch', Closes: 'Branch', Next: '', Technique: 'KneeTap' } }, class: '/Game/Anim/Notifies/BP_ANS_Window.BP_ANS_Window_C' })
A.pelvis.to(20.485, 6, -15.648, { ease: 'out' }) + A.pelvis.rot(37, 0, 0, { ease: 'out' })
  + A.torso.rot(23, 0, 0, { ease: 'out' }) + A.head.rot(-28, 0, 0, { ease: 'out' })
  + A.hand_l.to(83.307, -9.8, 115.395, { ease: 'out' }) + A.elbow_l.swivel(157.62, { ease: 'out' })
  + A.hand_r.to(68, -8, 112, { ease: 'out' }) + A.elbow_r.swivel(-79.86, { ease: 'out' })
  + A.knee_l.swivel(4.23, { ease: 'out' }) + A.knee_r.swivel(10.51, { ease: 'out' })
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll, { ease: 'out' })
delay(34) // ---- 167 ms · f10
B.pelvis.rot(40, 0, 0) + B.torso.rot(24, 0, 0) + B.head.rot(-14, 0, 0) + B.hand_l.to(82.156, -4.614, 112.66)
  + B.elbow_l.swivel(164.29) + B.hand_r.to(66, -8, 110) + B.elbow_r.swivel(-52.6) + B.knee_l.swivel(4.42)
  + B.knee_r.swivel(10.22)
  + B.hold(pelvis.to, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll)
delay(66) // ---- 233 ms · f14
A.pelvis.to(28.485, -6, -25.648) + A.pelvis.rot(48, 3, 0) + A.torso.rot(16, 0, 0) + A.head.rot(-36, 0, 0)
  + A.hand_l.to(67.108, 12.072, 76) + A.elbow_l.swivel(81.42) + A.hand_r.to(91.906, -33.358, 106.448)
  + A.elbow_r.swivel(-15.87) + A.foot_l.to(-3.725, 25.267, 11.438) + A.foot_l.yaw(15) + A.foot_l.roll(15)
  + A.knee_l.swivel(-3.16) + A.foot_r.to(56, -28.005, 21) + A.foot_r.yaw(-9) + A.knee_r.swivel(15.4)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll)
A.hand_r.snapTo(B.shoulder_l, { name: 'Right arm under the left arm', ref: 'upperarm_r', offset: [4, 6, -4], blend: [67, 67] })
delay(34) // ---- 267 ms · f16
B.pelvis.to(20.485, 7, -13.648) + B.pelvis.rot(32, 0, 0) + B.torso.rot(18, 0, 0) + B.head.rot(-26, 0, 0)
  + B.hand_l.to(68.543, 8.239, 99.348) + B.elbow_l.swivel(83.6) + B.hand_r.to(54, -9, 84)
  + B.elbow_r.swivel(25.82) + B.knee_l.swivel(5.06) + B.knee_r.swivel(9.39)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll)
delay(66) // ---- 333 ms · f20
B.hand_l.release()
mark('Follow-through', { kind: 'branch' })
notify('Phase_FollowThrough', { track: 'Phases', ms: 1267, payload: { phase: 'FollowThrough', properties: { Phase: 'FollowThrough' } }, class: '/Game/Anim/Notifies/BP_ANS_Phase.BP_ANS_Phase_C' })
notify('Branch', { track: 'Flow', payload: { technique: 'KneeTap', label: 'Follow-through', properties: { Label: 'Follow-through' } }, class: '/Game/Anim/Notifies/BP_AN_Event.BP_AN_Event_C' })
A.pelvis.to(44.485, -28, -33.648, { ease: 'in' }) + A.pelvis.rot(54, 6, 0, { ease: 'in' })
  + A.torso.rot(10, 0, 0, { ease: 'in' }) + A.head.rot(-40, 8, 0, { ease: 'in' })
  + A.hand_l.to(86.002, 20.003, 50, { ease: 'in' }) + A.elbow_l.swivel(22.11, { ease: 'in' })
  + A.hand_r.to(93.399, -32.025, 107.474, { ease: 'in' }) + A.elbow_r.swivel(-30.05, { ease: 'in' })
  + A.foot_l.to(-6.898, 24.086, 9.693, { ease: 'in' }) + A.foot_l.yaw(18, { ease: 'in' })
  + A.foot_l.roll(30, { ease: 'in' }) + A.knee_l.swivel(-14.13, { ease: 'in' })
  + A.foot_r.to(67.996, -37.996, 14, { ease: 'in' }) + A.foot_r.yaw(-6, { ease: 'in' })
  + A.knee_r.swivel(27.71, { ease: 'in' })
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll, { ease: 'in' })
B.pelvis.to(20.485, 6, -14.648) + B.pelvis.rot(33, 0, 0) + B.torso.rot(19, 0, 0) + B.head.rot(-22, 0, 0)
  + B.hand_l.to(57.227, 21.2, 92.807) + B.elbow_l.swivel(75.16) + B.hand_r.to(56, -8, 76)
  + B.elbow_r.swivel(25.78) + B.knee_l.swivel(4.7) + B.knee_r.swivel(9.78)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll)
delay(34) // ---- 367 ms · f22
A.pelvis.to(47.45, -29.668, -34.141) + A.pelvis.rot(53.321, 7.105, 0) + A.torso.rot(9.829, 1.8, 0)
  + A.head.rot(-37.965, 6.532, 0) + A.hand_l.to(89.315, 20.986, 48.587) + A.elbow_l.swivel(17.596)
  + A.hand_r.to(97.502, -30.352, 105.348) + A.elbow_r.swivel(-27.518) + A.foot_l.to(-7.427, 22.426, 10.036)
  + A.foot_l.yaw(19.105) + A.foot_l.roll(37.384) + A.knee_l.swivel(-14.625)
  + A.foot_r.to(68.978, -38.815, 13.428) + A.foot_r.yaw(-4.895) + A.knee_r.swivel(26.152)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll)
B.pelvis.to(19.752, 5.148, -16.292) + B.pelvis.rot(28.91, -0.31, 1.839) + B.torso.rot(20.566, 0, 0)
  + B.head.rot(-18.955, 0, 0) + B.hand_l.to(53.518, 31.234, 89.484) + B.elbow_l.swivel(70.048)
  + B.hand_r.to(53.463, -11.036, 79.808) + B.elbow_r.swivel(25.281) + B.foot_l.to(-1.01, 25.563, 14.988)
  + B.foot_l.yaw(11.397) + B.knee_l.swivel(5.364) + B.foot_r.to(39.294, -12.519, 15.044)
  + B.foot_r.yaw(-12.603) + B.knee_r.swivel(9.441)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(33) // ---- 400 ms · f24
B.pelvis.rot(13.002, -3.143, 6.709)
delay(33) // ---- 433 ms · f26
B.pelvis.rot(6.612, -4.613, 9.012)
delay(34) // ---- 467 ms · f28
mark('Knee blocked')
notify('KneeBlocked', { track: 'Events', payload: { label: 'Knee blocked', properties: { Label: 'Knee blocked' } }, class: '/Game/Anim/Notifies/BP_AN_Event.BP_AN_Event_C' })
A.pelvis.to(52.485, -26, -31.648, { ease: 'out' }) + A.pelvis.rot(46, 10, 0, { ease: 'out' })
  + A.torso.rot(12, 10, 0, { ease: 'out' }) + A.head.rot(-30, 0, 0, { ease: 'out' })
  + A.hand_l.to(92.12, 25.342, 58.388, { ease: 'out' }) + A.elbow_l.swivel(23.36, { ease: 'out' })
  + A.hand_r.to(110.938, -18.593, 114.643, { ease: 'out' }) + A.elbow_r.swivel(-43.68, { ease: 'out' })
  + A.foot_l.to(-6.381, 17.811, 12.832, { ease: 'out' }) + A.foot_l.yaw(22, { ease: 'out' })
  + A.foot_l.roll(50, { ease: 'out' }) + A.knee_l.swivel(-10.51, { ease: 'out' })
  + A.foot_r.to(67.998, -38.004, 14, { ease: 'out' }) + A.foot_r.yaw(-2, { ease: 'out' })
  + A.knee_r.swivel(12.63, { ease: 'out' })
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll, { ease: 'out' })
B.pelvis.to(18.485, 2, -19.648, { ease: 'out' }) + B.pelvis.rot(3.939, -5.304, 10.024)
  + B.torso.rot(28, 0, 0, { ease: 'out' }) + B.head.rot(-4, 0, 0, { ease: 'out' })
  + B.hand_l.to(47.124, 42.516, 94.692, { ease: 'out' }) + B.elbow_l.swivel(25.81, { ease: 'out' })
  + B.hand_r.to(40.304, -34.531, 90, { ease: 'out' }) + B.elbow_r.swivel(25.81, { ease: 'out' })
  + B.foot_l.to(-1.999, 22, 20, { ease: 'out' }) + B.foot_l.yaw(6, { ease: 'out' })
  + B.knee_l.swivel(9.59, { ease: 'out' }) + B.foot_r.to(41.002, -12.001, 14, { ease: 'out' })
  + B.foot_r.yaw(-18, { ease: 'out' }) + B.knee_r.swivel(10.51, { ease: 'out' })
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll, { ease: 'out' })
A.hand_l.snapTo(B.knee_r, { name: 'Left hand behind the knee', ref: 'calf_l', offset: [0, -4, 10], blend: [100, 133] })
B.hand_l.snapTo(A.shoulder_r, { name: 'Left hand on the shoulder', ref: 'upperarm_l', offset: [0, -4, 8], blend: [100, 133] })
delay(133) // ---- 600 ms · f36
A.hand_r.release()
B.hand_l.release()
A.pelvis.to(60.485, -24, -33.648) + A.pelvis.rot(48, 12, 0) + A.hand_l.to(94.627, 31.682, 56.436)
  + A.elbow_l.swivel(22.53) + A.hand_r.to(128.33, -10.398, 111.665) + A.elbow_r.swivel(-49.94)
  + A.foot_l.to(21.997, 7.998, 21) + A.foot_l.yaw(24) + A.foot_l.roll(0) + A.knee_l.swivel(-8.46)
  + A.foot_r.to(67.996, -38.004, 14) + A.foot_r.yaw(0) + A.knee_r.swivel(8.91)
  + A.hold(torso.rot, head.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll)
B.pelvis.to(14.485, -2, -25.648) + B.pelvis.rot(-13.447, -13.931, 16.464) + B.torso.rot(30, 0, 0)
  + B.head.rot(0, 0, 0) + B.hand_l.to(37.824, 38.893, 91.347) + B.elbow_l.swivel(29.53)
  + B.hand_r.to(33.701, -39.998, 90) + B.elbow_r.swivel(25.51) + B.foot_l.to(-9.998, 7.999, 26)
  + B.foot_l.yaw(2) + B.knee_l.swivel(11.28) + B.foot_r.to(41.004, -12.001, 14) + B.foot_r.yaw(-22)
  + B.knee_r.swivel(12.92)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(33) // ---- 633 ms · f38
B.pelvis.rot(-14.293, -14.009, 16.091)
delay(34) // ---- 667 ms · f40
B.pelvis.rot(-16.493, -14.183, 15.122)
delay(33) // ---- 700 ms · f42
B.pelvis.rot(-19.71, -14.372, 13.698)
delay(33) // ---- 733 ms · f44
B.pelvis.rot(-23.74, -14.491, 11.885)
delay(34) // ---- 767 ms · f46
B.pelvis.rot(-28.45, -14.451, 9.698)
delay(33) // ---- 800 ms · f48
B.pelvis.rot(-33.752, -14.146, 7.095)
delay(33) // ---- 833 ms · f50
B.pelvis.rot(-39.593, -13.42, 3.957)
delay(34) // ---- 867 ms · f52
A.hand_l.release()
A.pelvis.to(74.485, -22, -41.648) + A.pelvis.rot(56, 14, 0) + A.torso.rot(10, 0, 0) + A.head.rot(-36, 0, 0)
  + A.hand_l.to(97.66, 34.932, 62.097) + A.elbow_l.swivel(14.68) + A.hand_r.to(136.824, -5.025, 52.479)
  + A.elbow_r.swivel(45.43) + A.foot_l.to(20.217, -28.793, 8.044) + A.foot_l.yaw(26) + A.foot_l.roll(40)
  + A.knee_l.swivel(2.98) + A.foot_r.to(78.004, -45.994, 14) + A.foot_r.yaw(2) + A.knee_r.swivel(-2.39)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll)
B.pelvis.to(8.485, -8, -51.648, { ease: 'in' }) + B.pelvis.rot(-46, -12, 0)
  + B.torso.rot(34, 0, 0, { ease: 'in' }) + B.head.rot(20, 0, 0, { ease: 'in' })
  + B.hand_l.to(-12.001, 28.005, 34, { ease: 'in' }) + B.elbow_l.swivel(44.19, { ease: 'in' })
  + B.hand_r.to(6.375, 2.882, 84.418, { ease: 'in' }) + B.elbow_r.swivel(20.94, { ease: 'in' })
  + B.foot_l.to(46.546, 2.004, 26.377, { ease: 'in' }) + B.foot_l.yaw(0, { ease: 'in' })
  + B.foot_l.roll(-20, { ease: 'in' }) + B.knee_l.swivel(-23.37, { ease: 'in' })
  + B.foot_r.to(44.324, -15.036, 24.377, { ease: 'in' }) + B.foot_r.yaw(-24, { ease: 'in' })
  + B.foot_r.roll(-20, { ease: 'in' }) + B.knee_r.swivel(-6.77, { ease: 'in' })
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, { ease: 'in' })
A.hand_r.snapTo(B.spine_01, { offset: [0, 12, 6], blend: [167, 133] })
B.hand_r.snapTo(A.head, { name: 'Right hand pushing the head', offset: [-3, 5, 5], blend: [167, 133] })
delay(33) // ---- 900 ms · f54
A.hand_r.release()
B.hand_r.release()
B.pelvis.rot(-54.58, -61.053, 32.184)
delay(33) // ---- 933 ms · f56
B.pelvis.rot(-46.113, -104.956, 60.814)
delay(34) // ---- 967 ms · f58
B.pelvis.rot(-30.448, -131.722, 72.388)
delay(33) // ---- 1000 ms · f60
B.pelvis.rot(-14.547, -149.914, 74.738)
delay(33) // ---- 1033 ms · f62
B.pelvis.rot(-0.95, -164.402, 72.682)
delay(34) // ---- 1067 ms · f64
B.pelvis.rot(9.263, -176.479, 68.588)
delay(33) // ---- 1100 ms · f66
B.pelvis.rot(15.634, -185.422, 64.462)
delay(33) // ---- 1133 ms · f68
mark('Mat')
notify('Mat', { track: 'Events', payload: { label: 'Mat', properties: { Label: 'Mat' } }, class: '/Game/Anim/Notifies/BP_AN_Event.BP_AN_Event_C' })
A.pelvis.to(64.485, -16, -45.648, { ease: 'out' }) + A.pelvis.rot(68, 8, 0, { ease: 'out' })
  + A.torso.rot(14, 0, 0, { ease: 'out' }) + A.hand_l.to(111.161, 0.581, 31.148, { ease: 'out' })
  + A.elbow_l.swivel(30.69, { ease: 'out' }) + A.hand_r.to(111.161, -15.419, 31.148, { ease: 'out' })
  + A.elbow_r.swivel(29.42, { ease: 'out' }) + A.foot_l.to(11.797, -30.766, 7.222, { ease: 'out' })
  + A.foot_l.yaw(20, { ease: 'out' }) + A.foot_l.roll(75, { ease: 'out' })
  + A.knee_l.swivel(-14.1, { ease: 'out' }) + A.foot_r.to(77.083, -47.657, 14, { ease: 'out' })
  + A.foot_r.yaw(-11, { ease: 'out' }) + A.knee_r.swivel(-39.17, { ease: 'out' })
  + A.hold(head.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll, { ease: 'out' })
B.pelvis.to(30.485, 0, -67.648, { ease: 'out' }) + B.pelvis.rot(17.903, -189.065, 62.569)
  + B.torso.rot(12, 0, 0, { ease: 'out' }) + B.head.rot(0, 0, 0, { ease: 'out' })
  + B.hand_l.to(10, 50, 22, { ease: 'out' }) + B.elbow_l.swivel(22.66, { ease: 'out' })
  + B.hand_r.to(50, 44, 12, { ease: 'out' }) + B.elbow_r.swivel(-88.52, { ease: 'out' })
  + B.foot_l.to(14.327, -50.947, 8.832, { ease: 'out' }) + B.foot_l.yaw(102, { ease: 'out' })
  + B.foot_l.roll(50, { ease: 'out' }) + B.knee_l.swivel(31.85, { ease: 'out' })
  + B.foot_r.to(45.673, -58.947, 8.832, { ease: 'out' }) + B.foot_r.yaw(78, { ease: 'out' })
  + B.foot_r.roll(50, { ease: 'out' }) + B.knee_r.swivel(-39.83, { ease: 'out' })
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, { ease: 'out' })
A.hand_r.snapTo(B.spine_01, { offset: [0, 8, 4], blend: [167, 133] })
A.hand_l.snapTo(B.spine_01, { offset: [0, -8, 4], blend: [167, 133] })
delay(34) // ---- 1167 ms · f70
A.hand_r.release()
A.hand_l.release()
B.pelvis.rot(26.83, -182.857, 56.084)
delay(33) // ---- 1200 ms · f72
B.pelvis.rot(36.326, -177.289, 50.155)
delay(33) // ---- 1233 ms · f74
B.pelvis.rot(46.248, -172.267, 44.626)
delay(34) // ---- 1267 ms · f76
B.pelvis.rot(56.481, -167.748, 39.314)
delay(33) // ---- 1300 ms · f78
B.pelvis.rot(66.932, -163.833, 33.92)
delay(33) // ---- 1333 ms · f80
B.pelvis.rot(77.515, -161.311, 27.476)
delay(34) // ---- 1367 ms · f82
A.pelvis.to(64.485, -20, -41.648) + A.pelvis.rot(66, 14, 0) + A.torso.rot(20, 0, 0) + A.head.rot(-38, 0, 0)
  + A.hand_l.to(108.086, 13, 27.047) + A.elbow_l.swivel(27.64) + A.hand_r.to(141.647, -22.025, 26.012)
  + A.elbow_r.swivel(29.86) + A.foot_l.to(12.508, -32.434, 7.222) + A.foot_l.yaw(26) + A.knee_l.swivel(-17.28)
  + A.foot_r.to(77.079, -47.657, 14) + A.knee_r.swivel(-26.43)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.yaw, foot_r.roll)
B.pelvis.to(48.485, 0, -55.648) + B.pelvis.rot(88, -180, 0) + B.torso.rot(-2, 0, 0) + B.head.rot(-30, 0, 0)
  + B.hand_l.to(-10, -24, 8) + B.elbow_l.swivel(22.7) + B.hand_r.to(-8, 26, 8) + B.elbow_r.swivel(21.59)
  + B.foot_l.to(100.97, -12.393, 7.222) + B.foot_l.yaw(192) + B.foot_l.roll(75) + B.knee_l.swivel(4.51)
  + B.foot_r.to(100.97, 12.393, 7.222) + B.foot_r.yaw(168) + B.foot_r.roll(75) + B.knee_r.swivel(4.51)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot)
A.hand_r.snapTo(B.shoulder_r, { name: 'Right hand on upperarm l', ref: 'upperarm_l', offset: [4, 2, -14], blend: [167, 133], id: 'gripmx7xv7yzm5' })
A.hand_l.snapTo(B.spine_01, { offset: [8, -13, -8], blend: [167, 133], id: 'gripmx7xv7yzm6' })
delay(33) // ---- 1400 ms · f84
A.hand_r.release()
A.hand_l.release()
delay(100) // ---- 1500 ms · f90
notify('Outcome_Success', { track: 'Flow', payload: { series: 'Single Leg Series', entry: 'Knee Tap Left Success', result: 'Success', winner: 'A', winnerRole: 'performer', next: 'Top / Down', endsOn: 'TOP', technique: 'KneeTap', properties: { Series: 'Single Leg Series', Entry: 'Knee Tap Left Success', Result: 'Success', Winner: 'A', WinnerRole: 'performer', Next: 'Top / Down', EndsOn: 'TOP', Technique: 'KneeTap', NotifyName: 'Outcome_Success' } }, class: '/Game/Anim/Notifies/BP_AN_Outcome.BP_AN_Outcome_C' })
delay(100) // ---- 1600 ms · f96
A.pose(TOP, { mirror: true, ease: 'out' })
B.pelvis.to(48.485, 0, -45.648, { ease: 'out' }) + B.pelvis.rot(84, -180, 0, { ease: 'out' })
  + B.hand_l.to(-14, -22, 8, { ease: 'out' }) + B.elbow_l.swivel(26.07, { ease: 'out' })
  + B.hand_r.to(-14, 22, 8, { ease: 'out' }) + B.elbow_r.swivel(26.07, { ease: 'out' })
  + B.knee_l.swivel(5.17, { ease: 'out' }) + B.knee_r.swivel(5.17, { ease: 'out' })
  + B.hold(torso.rot, head.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll, { ease: 'out' })
A.hand_r.snapTo(B.shoulder_r, { name: 'Right hand on upperarm l', ref: 'upperarm_l', offset: [4, 2, -14], blend: [167, 133], id: 'gripmx7xv7yzm7' })
A.hand_l.snapTo(B.spine_01, { offset: [8, -13, -8], blend: [167, 133], id: 'gripmx7xv7yzm8' })
A.hand_r.release()
A.hand_l.release()
end()

// ---- data the statements above do not show (ids, solved grip offsets, settings); keep it to keep the clip exact
extras({
  base: { B: { 'root.yaw': -180 } },
  ids: {
    markers: { 'Follow-through': 'mmx7xv7yzm9', 'Knee blocked': 'mmx7xv7yzma', Mat: 'mmx7xv7yzmb' },
    notifies: { Phase_Setup: 'ntfmx7xv7zlmc', BranchWindow_A: 'ntfmx7xv7zrmf', BranchWindow_B: 'ntfmx7xv7ztmg', Phase_FollowThrough: 'ntfmx7xv7znmd', Branch: 'ntfmx7xv7zpme', KneeBlocked: 'ntfmx7xv7zvmh', Mat: 'ntfmx7xv7zxmi', Outcome_Success: 'ntfmx7xv7zzmj' },
  },
  contacts: [
    { sig: 'A.hand_r>B.lowerarm_l|lowerarm_r|[0,1,0]', id: 'gripmx7xv7yzlu', off: [0.837, 0.323, 0.442], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_l>B.neck|neck_01|[1.8,5,8.8]', id: 'gripmx7xv7yzlv', off: [1.8, -3.194, -9.604], rot: [0, 0, 0, 1] },
    { sig: 'B.hand_r>A.lowerarm_l|lowerarm_r|[0,1,0]', id: 'gripmx7xv7yzlw', off: [0.837, 0.323, 0.442], rot: [0, 0, 0, 1] },
    { sig: 'B.hand_l>A.neck|neck_01|[-1.8,5,-8.8]', id: 'gripmx7xv7yzlx', off: [1.8, -3.194, -9.604], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_r>B.upperarm_l|upperarm_r|[6,-4,4]', id: 'gripmx7xv7yzly', off: [-5.233, 0.844, -6.317], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_l>B.calf_r|calf_l|[-4,10,0]', id: 'gripmx7xv7yzlz', off: [-1.013, 10.713, -0.464], rot: [0, 0, 0, 1] },
    { sig: 'B.hand_l>A.upperarm_r|upperarm_l|[4,8,0]', id: 'gripmx7xv7yzm0', off: [-0.372, -3.934, -8.024], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_r>B.pelvis|spine_01|[12,6,0]', id: 'gripmx7xv7yzm1', off: [11.738, 14.011, 3.818], rot: [0, 0, 0, 1] },
    { sig: 'B.hand_r>A.head|head|[-5,5,3]', id: 'gripmx7xv7yzm2', off: [4.126, 6.39, 1.068], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_r>B.pelvis|spine_01|[8,4,0]', id: 'gripmx7xv7yzm3', off: [0.083, 16.992, 1.204], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_l>B.pelvis|spine_01|[-8,4,0]', id: 'gripmx7xv7yzm4', off: [6.674, 2.611, -1.194], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_r>B.upperarm_r|upperarm_l|[2,-14,4]', id: 'gripmx7xv7yzm5', off: [-4.213, -11.202, 8.53], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_l>B.pelvis|spine_01|[-13,-8,8]', id: 'gripmx7xv7yzm6', off: [13, 15.764, 9.509], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_r>B.upperarm_r|upperarm_l|[2,-14,4]', id: 'gripmx7xv7yzm7', off: [-6.096, -13.366, 0.451], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_l>B.pelvis|spine_01|[-13,-8,8]', id: 'gripmx7xv7yzm8', off: [13, 15.168, 10.027], rot: [0, 0, 0, 1] },
  ],
})
