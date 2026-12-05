// T_KneeTap_L_S · 60 fps · 97 frames (1.600 s) · from T_KneeTap_L_S.motion.json
// Decompiled by mscript 1.1 (relative view: push and *By are deltas from the channel's previous key). Vectors (forward, left, up) in cm in each wrestler's own frame;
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
A.pelvis.push(-1, -2, 0, { ease: 'out' }) + A.pelvis.rotBy(-1, 0, 0, { ease: 'out' })
  + A.torso.rotBy(1, 0, 0, { ease: 'out' }) + A.head.rotBy(2, 0, 0, { ease: 'out' })
  + A.hand_l.push(-1.576, 0, -2.025, { ease: 'out' }) + A.elbow_l.swivelBy(-4.31, { ease: 'out' })
  + A.hand_r.push(-6.542, 37.525, 24.803, { ease: 'out' }) + A.elbow_r.swivelBy(-22.56, { ease: 'out' })
  + A.knee_l.swivelBy(-0.34, { ease: 'out' }) + A.knee_r.swivelBy(0.66, { ease: 'out' })
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll, { ease: 'out' })
delay(34) // ---- 167 ms · f10
B.pelvis.rotBy(2, 0, 0) + B.torso.rotBy(2, 0, 0) + B.head.rotBy(16, 0, 0)
  + B.hand_l.push(-2.727, 5.186, -4.76) + B.elbow_l.swivelBy(2.36) + B.hand_r.push(0.604, -0.753, -2.761)
  + B.elbow_r.swivelBy(4.7) + B.knee_l.swivelBy(-0.15) + B.knee_r.swivelBy(0.37)
  + B.hold(pelvis.to, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll)
delay(66) // ---- 233 ms · f14
A.pelvis.push(8, -12, -10) + A.pelvis.rotBy(11, 3, 0) + A.torso.rotBy(-7, 0, 0) + A.head.rotBy(-8, 0, 0)
  + A.hand_l.push(-16.199, 21.872, -39.395) + A.elbow_l.swivelBy(-76.2)
  + A.hand_r.push(23.906, -25.358, -5.552) + A.elbow_r.swivelBy(63.99) + A.foot_l.push(-2.725, -0.733, -2.562)
  + A.foot_l.yawBy(3) + A.foot_l.rollBy(15) + A.knee_l.swivelBy(-7.39) + A.foot_r.push(15, -16.005, 7)
  + A.foot_r.yawBy(3) + A.knee_r.swivelBy(4.89)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll)
A.hand_r.snapTo(B.shoulder_l, { name: 'Right arm under the left arm', ref: 'upperarm_r', offset: [4, 6, -4], blend: [67, 67] })
delay(34) // ---- 267 ms · f16
B.pelvis.push(-1, -1, 2) + B.pelvis.rotBy(-8, 0, 0) + B.torso.rotBy(-6, 0, 0) + B.head.rotBy(-12, 0, 0)
  + B.hand_l.push(-13.613, 12.853, -13.312) + B.elbow_l.swivelBy(-80.69) + B.hand_r.push(-12, -1, -26)
  + B.elbow_r.swivelBy(78.42) + B.knee_l.swivelBy(0.64) + B.knee_r.swivelBy(-0.83)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll)
delay(66) // ---- 333 ms · f20
B.hand_l.release()
mark('Follow-through', { kind: 'branch' })
notify('Phase_FollowThrough', { track: 'Phases', ms: 1267, payload: { phase: 'FollowThrough', properties: { Phase: 'FollowThrough' } }, class: '/Game/Anim/Notifies/BP_ANS_Phase.BP_ANS_Phase_C' })
notify('Branch', { track: 'Flow', payload: { technique: 'KneeTap', label: 'Follow-through', properties: { Label: 'Follow-through' } }, class: '/Game/Anim/Notifies/BP_AN_Event.BP_AN_Event_C' })
A.pelvis.push(16, -22, -8, { ease: 'in' }) + A.pelvis.rotBy(6, 3, 0, { ease: 'in' })
  + A.torso.rotBy(-6, 0, 0, { ease: 'in' }) + A.head.rotBy(-4, 8, 0, { ease: 'in' })
  + A.hand_l.push(18.894, 7.931, -26, { ease: 'in' }) + A.elbow_l.swivelBy(-59.31, { ease: 'in' })
  + A.hand_r.push(1.493, 1.333, 1.026, { ease: 'in' }) + A.elbow_r.swivelBy(-14.18, { ease: 'in' })
  + A.foot_l.push(-3.173, -1.181, -1.745, { ease: 'in' }) + A.foot_l.yawBy(3, { ease: 'in' })
  + A.foot_l.rollBy(15, { ease: 'in' }) + A.knee_l.swivelBy(-10.97, { ease: 'in' })
  + A.foot_r.push(11.996, -9.991, -7, { ease: 'in' }) + A.foot_r.yawBy(3, { ease: 'in' })
  + A.knee_r.swivelBy(12.31, { ease: 'in' })
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll, { ease: 'in' })
B.pelvis.push(0, -1, -1) + B.pelvis.rotBy(1, 0, 0) + B.torso.rotBy(1, 0, 0) + B.head.rotBy(4, 0, 0)
  + B.hand_l.push(-11.316, 12.961, -6.541) + B.elbow_l.swivelBy(-8.44) + B.hand_r.push(2, 1, -8)
  + B.elbow_r.swivelBy(-0.04) + B.knee_l.swivelBy(-0.36) + B.knee_r.swivelBy(0.39)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.to, foot_l.yaw, foot_l.roll, foot_r.to, foot_r.yaw, foot_r.roll)
delay(34) // ---- 367 ms · f22
A.pelvis.push(2.965, -1.668, -0.493) + A.pelvis.rotBy(-0.679, 1.105, 0) + A.torso.rotBy(-0.171, 1.8, 0)
  + A.head.rotBy(2.035, -1.468, 0) + A.hand_l.push(3.313, 0.983, -1.413) + A.elbow_l.swivelBy(-4.514)
  + A.hand_r.push(4.103, 1.673, -2.126) + A.elbow_r.swivelBy(2.532) + A.foot_l.push(-0.529, -1.66, 0.343)
  + A.foot_l.yawBy(1.105) + A.foot_l.rollBy(7.384) + A.knee_l.swivelBy(-0.495)
  + A.foot_r.push(0.982, -0.819, -0.572) + A.foot_r.yawBy(1.105) + A.knee_r.swivelBy(-1.558)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll)
B.pelvis.push(-0.733, -0.852, -1.644) + B.pelvis.rotBy(-4.09, -0.31, 1.839) + B.torso.rotBy(1.566, 0, 0)
  + B.head.rotBy(3.045, 0, 0) + B.hand_l.push(-3.709, 10.034, -3.323) + B.elbow_l.swivelBy(-5.112)
  + B.hand_r.push(-2.537, -3.036, 3.808) + B.elbow_r.swivelBy(-0.499) + B.foot_l.push(-0.01, -0.437, 0.988)
  + B.foot_l.yawBy(-0.603) + B.knee_l.swivelBy(0.664) + B.foot_r.push(-1.706, -0.519, 1.044)
  + B.foot_r.yawBy(-0.603) + B.knee_r.swivelBy(-0.339)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(33) // ---- 400 ms · f24
B.pelvis.rotBy(-15.908, -2.833, 4.87)
delay(33) // ---- 433 ms · f26
B.pelvis.rotBy(-6.39, -1.47, 2.303)
delay(34) // ---- 467 ms · f28
mark('Knee blocked')
notify('KneeBlocked', { track: 'Events', payload: { label: 'Knee blocked', properties: { Label: 'Knee blocked' } }, class: '/Game/Anim/Notifies/BP_AN_Event.BP_AN_Event_C' })
A.pelvis.push(5.035, 3.668, 2.493, { ease: 'out' }) + A.pelvis.rotBy(-7.321, 2.895, 0, { ease: 'out' })
  + A.torso.rotBy(2.171, 8.2, 0, { ease: 'out' }) + A.head.rotBy(7.965, -6.532, 0, { ease: 'out' })
  + A.hand_l.push(2.805, 4.356, 9.801, { ease: 'out' }) + A.elbow_l.swivelBy(5.764, { ease: 'out' })
  + A.hand_r.push(13.436, 11.759, 9.295, { ease: 'out' }) + A.elbow_r.swivelBy(-16.162, { ease: 'out' })
  + A.foot_l.push(1.046, -4.615, 2.796, { ease: 'out' }) + A.foot_l.yawBy(2.895, { ease: 'out' })
  + A.foot_l.rollBy(12.616, { ease: 'out' }) + A.knee_l.swivelBy(4.115, { ease: 'out' })
  + A.foot_r.push(-0.98, 0.811, 0.572, { ease: 'out' }) + A.foot_r.yawBy(2.895, { ease: 'out' })
  + A.knee_r.swivelBy(-13.522, { ease: 'out' })
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll, { ease: 'out' })
B.pelvis.push(-1.267, -3.148, -3.356, { ease: 'out' }) + B.pelvis.rotBy(-2.673, -0.691, 1.012)
  + B.torso.rotBy(7.434, 0, 0, { ease: 'out' }) + B.head.rotBy(14.955, 0, 0, { ease: 'out' })
  + B.hand_l.push(-6.394, 11.282, 5.208, { ease: 'out' }) + B.elbow_l.swivelBy(-44.238, { ease: 'out' })
  + B.hand_r.push(-13.159, -23.495, 10.192, { ease: 'out' }) + B.elbow_r.swivelBy(0.529, { ease: 'out' })
  + B.foot_l.push(-0.989, -3.563, 5.012, { ease: 'out' }) + B.foot_l.yawBy(-5.397, { ease: 'out' })
  + B.knee_l.swivelBy(4.226, { ease: 'out' }) + B.foot_r.push(1.708, 0.518, -1.044, { ease: 'out' })
  + B.foot_r.yawBy(-5.397, { ease: 'out' }) + B.knee_r.swivelBy(1.069, { ease: 'out' })
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll, { ease: 'out' })
A.hand_l.snapTo(B.knee_r, { name: 'Left hand behind the knee', ref: 'calf_l', offset: [0, -4, 10], blend: [100, 133] })
B.hand_l.snapTo(A.shoulder_r, { name: 'Left hand on the shoulder', ref: 'upperarm_l', offset: [0, -4, 8], blend: [100, 133] })
delay(133) // ---- 600 ms · f36
A.hand_r.release()
B.hand_l.release()
A.pelvis.push(8, 2, -2) + A.pelvis.rotBy(2, 2, 0) + A.hand_l.push(2.507, 6.34, -1.952)
  + A.elbow_l.swivelBy(-0.83) + A.hand_r.push(17.392, 8.195, -2.978) + A.elbow_r.swivelBy(-6.26)
  + A.foot_l.push(28.378, -9.813, 8.168) + A.foot_l.yawBy(2) + A.foot_l.rollBy(-50) + A.knee_l.swivelBy(2.05)
  + A.foot_r.push(-0.002, 0, 0) + A.foot_r.yawBy(2) + A.knee_r.swivelBy(-3.72)
  + A.hold(torso.rot, head.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll)
B.pelvis.push(-4, -4, -6) + B.pelvis.rotBy(-17.386, -8.627, 6.44) + B.torso.rotBy(2, 0, 0)
  + B.head.rotBy(4, 0, 0) + B.hand_l.push(-9.3, -3.623, -3.345) + B.elbow_l.swivelBy(3.72)
  + B.hand_r.push(-6.603, -5.467, 0) + B.elbow_r.swivelBy(-0.3) + B.foot_l.push(-7.999, -14.001, 6)
  + B.foot_l.yawBy(-4) + B.knee_l.swivelBy(1.69) + B.foot_r.push(0.002, 0, 0) + B.foot_r.yawBy(-4)
  + B.knee_r.swivelBy(2.41)
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.roll)
delay(33) // ---- 633 ms · f38
B.pelvis.rotBy(-0.846, -0.078, -0.373)
delay(34) // ---- 667 ms · f40
B.pelvis.rotBy(-2.2, -0.174, -0.969)
delay(33) // ---- 700 ms · f42
B.pelvis.rotBy(-3.217, -0.189, -1.424)
delay(33) // ---- 733 ms · f44
B.pelvis.rotBy(-4.03, -0.119, -1.813)
delay(34) // ---- 767 ms · f46
B.pelvis.rotBy(-4.71, 0.04, -2.187)
delay(33) // ---- 800 ms · f48
B.pelvis.rotBy(-5.302, 0.305, -2.603)
delay(33) // ---- 833 ms · f50
B.pelvis.rotBy(-5.841, 0.726, -3.138)
delay(34) // ---- 867 ms · f52
A.hand_l.release()
A.pelvis.push(14, 2, -8) + A.pelvis.rotBy(8, 2, 0) + A.torso.rotBy(-2, -10, 0) + A.head.rotBy(-6, 0, 0)
  + A.hand_l.push(3.033, 3.25, 5.661) + A.elbow_l.swivelBy(-7.85) + A.hand_r.push(8.494, 5.373, -59.186)
  + A.elbow_r.swivelBy(95.37) + A.foot_l.push(-1.78, -36.791, -12.956) + A.foot_l.yawBy(2)
  + A.foot_l.rollBy(40) + A.knee_l.swivelBy(11.44) + A.foot_r.push(10.008, -7.99, 0) + A.foot_r.yawBy(2)
  + A.knee_r.swivelBy(-11.3)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll)
B.pelvis.push(-6, -6, -26, { ease: 'in' }) + B.pelvis.rotBy(-6.407, 1.42, -3.957)
  + B.torso.rotBy(4, 0, 0, { ease: 'in' }) + B.head.rotBy(20, 0, 0, { ease: 'in' })
  + B.hand_l.push(-49.825, -10.888, -57.347, { ease: 'in' }) + B.elbow_l.swivelBy(14.66, { ease: 'in' })
  + B.hand_r.push(-27.326, 42.88, -5.582, { ease: 'in' }) + B.elbow_r.swivelBy(-4.57, { ease: 'in' })
  + B.foot_l.push(56.544, -5.995, 0.377, { ease: 'in' }) + B.foot_l.yawBy(-2, { ease: 'in' })
  + B.foot_l.rollBy(-20, { ease: 'in' }) + B.knee_l.swivelBy(-34.65, { ease: 'in' })
  + B.foot_r.push(3.32, -3.035, 10.377, { ease: 'in' }) + B.foot_r.yawBy(-2, { ease: 'in' })
  + B.foot_r.rollBy(-20, { ease: 'in' }) + B.knee_r.swivelBy(-19.69, { ease: 'in' })
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, { ease: 'in' })
A.hand_r.snapTo(B.spine_01, { offset: [0, 12, 6], blend: [167, 133] })
B.hand_r.snapTo(A.head, { name: 'Right hand pushing the head', offset: [-3, 5, 5], blend: [167, 133] })
delay(33) // ---- 900 ms · f54
A.hand_r.release()
B.hand_r.release()
B.pelvis.rotBy(-8.58, -49.053, 32.184)
delay(33) // ---- 933 ms · f56
B.pelvis.rotBy(8.467, -43.903, 28.63)
delay(34) // ---- 967 ms · f58
B.pelvis.rotBy(15.665, -26.766, 11.574)
delay(33) // ---- 1000 ms · f60
B.pelvis.rotBy(15.901, -18.192, 2.35)
delay(33) // ---- 1033 ms · f62
B.pelvis.rotBy(13.597, -14.488, -2.056)
delay(34) // ---- 1067 ms · f64
B.pelvis.rotBy(10.213, -12.077, -4.094)
delay(33) // ---- 1100 ms · f66
B.pelvis.rotBy(6.371, -8.943, -4.126)
delay(33) // ---- 1133 ms · f68
mark('Mat')
notify('Mat', { track: 'Events', payload: { label: 'Mat', properties: { Label: 'Mat' } }, class: '/Game/Anim/Notifies/BP_AN_Event.BP_AN_Event_C' })
A.pelvis.push(-10, 6, -4, { ease: 'out' }) + A.pelvis.rotBy(12, -6, 0, { ease: 'out' })
  + A.torso.rotBy(4, 0, 0, { ease: 'out' }) + A.hand_l.push(13.501, -34.351, -30.949, { ease: 'out' })
  + A.elbow_l.swivelBy(16.01, { ease: 'out' }) + A.hand_r.push(-25.663, -10.394, -21.331, { ease: 'out' })
  + A.elbow_r.swivelBy(-16.01, { ease: 'out' }) + A.foot_l.push(-8.42, -1.973, -0.822, { ease: 'out' })
  + A.foot_l.yawBy(-6, { ease: 'out' }) + A.foot_l.rollBy(35, { ease: 'out' })
  + A.knee_l.swivelBy(-17.08, { ease: 'out' }) + A.foot_r.push(-0.921, -1.663, 0, { ease: 'out' })
  + A.foot_r.yawBy(-13, { ease: 'out' }) + A.knee_r.swivelBy(-36.78, { ease: 'out' })
  + A.hold(head.rot, shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_r.roll, { ease: 'out' })
B.pelvis.push(22, 8, -16, { ease: 'out' }) + B.pelvis.rotBy(2.269, -3.643, -1.893)
  + B.torso.rotBy(-22, 0, 0, { ease: 'out' }) + B.head.rotBy(-20, 0, 0, { ease: 'out' })
  + B.hand_l.push(22.001, 21.995, -12, { ease: 'out' }) + B.elbow_l.swivelBy(-21.53, { ease: 'out' })
  + B.hand_r.push(43.625, 41.118, -72.418, { ease: 'out' }) + B.elbow_r.swivelBy(-109.46, { ease: 'out' })
  + B.foot_l.push(-32.219, -52.951, -17.545, { ease: 'out' }) + B.foot_l.yawBy(102, { ease: 'out' })
  + B.foot_l.rollBy(70, { ease: 'out' }) + B.knee_l.swivelBy(55.22, { ease: 'out' })
  + B.foot_r.push(1.349, -43.911, -15.545, { ease: 'out' }) + B.foot_r.yawBy(102, { ease: 'out' })
  + B.foot_r.rollBy(70, { ease: 'out' }) + B.knee_r.swivelBy(-33.06, { ease: 'out' })
  + B.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, { ease: 'out' })
A.hand_r.snapTo(B.spine_01, { offset: [0, 8, 4], blend: [167, 133] })
A.hand_l.snapTo(B.spine_01, { offset: [0, -8, 4], blend: [167, 133] })
delay(34) // ---- 1167 ms · f70
A.hand_r.release()
A.hand_l.release()
B.pelvis.rotBy(8.927, 6.208, -6.485)
delay(33) // ---- 1200 ms · f72
B.pelvis.rotBy(9.496, 5.568, -5.929)
delay(33) // ---- 1233 ms · f74
B.pelvis.rotBy(9.922, 5.022, -5.529)
delay(34) // ---- 1267 ms · f76
B.pelvis.rotBy(10.233, 4.519, -5.312)
delay(33) // ---- 1300 ms · f78
B.pelvis.rotBy(10.451, 3.915, -5.394)
delay(33) // ---- 1333 ms · f80
B.pelvis.rotBy(10.583, 2.522, -6.444)
delay(34) // ---- 1367 ms · f82
A.pelvis.push(0, -4, 4) + A.pelvis.rotBy(-2, 6, 0) + A.torso.rotBy(6, 0, 0) + A.head.rotBy(-2, 0, 0)
  + A.hand_l.push(-3.075, 12.419, -4.101) + A.elbow_l.swivelBy(-3.05) + A.hand_r.push(30.486, -6.606, -5.136)
  + A.elbow_r.swivelBy(0.44) + A.foot_l.push(0.711, -1.668, 0) + A.foot_l.yawBy(6) + A.knee_l.swivelBy(-3.18)
  + A.foot_r.push(-0.004, 0, 0) + A.knee_r.swivelBy(12.74)
  + A.hold(shoulder_l.shrug, wrist_l.rot, shoulder_r.shrug, wrist_r.rot, foot_l.roll, foot_r.yaw, foot_r.roll)
B.pelvis.push(18, 0, 12) + B.pelvis.rotBy(10.485, -18.689, -27.476) + B.torso.rotBy(-14, 0, 0)
  + B.head.rotBy(-30, 0, 0) + B.hand_l.push(-20, -74, -14) + B.elbow_l.swivelBy(0.04)
  + B.hand_r.push(-58, -18, -4) + B.elbow_r.swivelBy(110.11) + B.foot_l.push(86.643, 38.554, -1.61)
  + B.foot_l.yaw(192) + B.foot_l.rollBy(25) + B.knee_l.swivelBy(-27.34) + B.foot_r.push(55.297, 71.34, -1.61)
  + B.foot_r.yawBy(90) + B.foot_r.rollBy(25) + B.knee_r.swivelBy(44.34)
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
B.pelvis.push(0, 0, 10, { ease: 'out' }) + B.pelvis.rotBy(-4, 0, 0, { ease: 'out' })
  + B.hand_l.push(-4, 2, 0, { ease: 'out' }) + B.elbow_l.swivelBy(3.37, { ease: 'out' })
  + B.hand_r.push(-6, -4, 0, { ease: 'out' }) + B.elbow_r.swivelBy(4.48, { ease: 'out' })
  + B.knee_l.swivelBy(0.66, { ease: 'out' }) + B.knee_r.swivelBy(0.66, { ease: 'out' })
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
