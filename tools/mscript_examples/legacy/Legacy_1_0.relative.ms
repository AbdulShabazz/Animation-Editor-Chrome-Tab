// Legacy_1_0 · 60 fps · 139 frames (2.300 s)
// Decompiled by mscript 1.0 (relative view: push and *By are deltas from the channel's previous key). Vectors (forward, left, up) in cm in each wrestler's own frame;
// angles (pitch, yaw, roll) in degrees; time in ms (a block per key frame). The language: tools/MSCRIPT.md.
clip('Legacy_1_0', { fps: 60, rig: 'Male' })
// ---- 0 ms · f0
notify('Phase_Setup', { track: 'Phases', ms: 1000, payload: { phase: 'Setup' } })
A.pose(TIE)
B.pose(TIE)
delay(200) // ---- 200 ms · f12
mark('Beat')
notify('Step', { track: 'Events', char: 'A' })
A.hold(pelvis.to, torso.rot, hand_r.to, shoulder_r.shrug)
A.hand_r.snapTo(B.elbow_r, { blend: [200, 100], raw: { auto: false } })
delay(467) // ---- 667 ms · f40
A.hand_r.release()
delay(333) // ---- 1000 ms · f60
mark('Draw', { kind: 'branch' })
notify('Branch', { track: 'Flow', payload: { label: 'Draw' } })
A.pelvis.push(0, -0.08, 0.08, { ease: 'inOut' }) + A.torso.rotBy(0, -2.862, 1.273, { ease: 'inOut' })
  + A.hand_r.push(-12, -8, 8, { ease: 'inOut' }) + A.shoulder_r.shrugBy(3.053, { ease: 'inOut' })
delay(167) // ---- 1167 ms · f70
A.hand_r.snapTo(B.elbow_r, { blend: [100, 150], raw: { auto: false } })
delay(333) // ---- 1500 ms · f90
B.hold(hand_l.to)
delay(100) // ---- 1600 ms · f96
mark('Beat')
notify('Step', { track: 'Events', char: 'B' })
B.hand_l.push(10, 9.5, -7.8)
delay(67) // ---- 1667 ms · f100
B.hand_l.push(-13.5, -12.825, 10.53)
delay(66) // ---- 1733 ms · f104
B.hand_l.push(4.725, 4.489, -3.686)
delay(67) // ---- 1800 ms · f108
B.hand_l.push(-1.225, -1.164, 0.956)
delay(33) // ---- 1833 ms · f110
A.hand_r.release()
delay(167) // ---- 2000 ms · f120
B.foot_l.snapTo(Mat, { blend: [200, 100] })
B.foot_l.release()
delay(300) // ---- 2300 ms · f138
end()

// ---- data the statements above do not show (ids, solved grip offsets, settings); keep it to keep the clip exact
extras({
  tracks: [
    { id: 'trkmx90d01', name: 'Lift the hips', char: 'A', enabled: true, mute: false, solo: false, locked: false, mode: 'additive', weight: 0.8, targets: ['pelvis.pos', 'hand_r.pos'], channels: { 'pelvis.pos': { keys: [{ f: 10, v: [0, 0, 0] }, { f: 30, v: [0, 4.5, 1.25], e: [0.42, 0, 0.58, 1] }, { f: 50, v: [0, 0, 0] }] }, 'track.weight': { keys: [{ f: 30, v: 80 }] } }, color: '#38bdf8' },
    { id: 'trkmx90d02', name: 'Look', char: 'B', enabled: true, mute: false, solo: false, locked: false, mode: 'override', weight: 1, targets: ['head.rot'], channels: { 'head.rot': { keys: [{ f: 0, v: [-30, 10, 0] }, { f: 40, v: [-20, -10, 5] }] } }, color: '#f472b6' },
  ],
  drivers: { groups: [{ id: 'drvmx90e01', name: 'Spine twist', enabled: true, char: 'A', script: '', scriptEnabled: true, trusted: false, channels: { 'prim.prmmx90f01': { keys: [{ f: 0, v: 0 }, { f: 46, v: 40, e: [0.42, 0, 0.58, 1] }, { f: 92, v: -25 }] } }, primitives: [{ id: 'prmmx90f01', name: 'Twist', type: 'rotator', anchor: { bone: 'pelvis', pos: [0, 14, 0] }, orient: [0, 0, 0], size: 34, axis: 'y', range: [-60, 60], value: 0, assign: [{ target: 'fk.spine_01.rot', component: 1, scale: 0.2, offset: 0, from: 'value' }, { target: 'fk.spine_02.rot', component: 1, scale: 0.3, offset: 0, from: 'value' }, { target: 'fk.spine_03.rot', component: 1, scale: 0.5, offset: 0, from: 'value' }] }] }, { id: 'drvmx90e02', name: 'LookAt', enabled: true, char: 'B', script: '// the head follows the puck\nif (frame === 0) console.log(\'look\');\n', scriptEnabled: true, trusted: false, channels: {}, primitives: [{ id: 'prmmx90f02', name: 'Look target', type: 'plane', anchor: { pos: [0, 160, 0] }, orient: [0, 180, 0], size: 20, axis: 'z', range: [[-60, 60], [-45, 45]], value: [0, 0], assign: [{ target: 'head.rot', component: null, scale: 1, offset: 0, from: 'value', kind: 'lookAt', bone: 'head' }] }] }] },
  ids: {
    markers: ['mmx90b01', 'mmx90b02', 'mmx90b03'],
    notifies: ['ntfmx90c01', 'ntfmx90c02', 'ntfmx90c03', 'ntfmx90c04'],
  },
  contacts: [
    { sig: 'A.hand_r>B.lowerarm_r|lowerarm_r|[0,0,0]', id: 'gripmx90a01', off: [1.25, -0.5, 2], rot: [0, 0, 0, 1] },
    { sig: 'A.hand_r>B.lowerarm_r|lowerarm_r|[0,0,0]', id: 'gripmx90a02', off: [1.5, -0.25, 2.5], rot: [0, 0, 0, 1] },
    { sig: 'B.foot_l>Mat|auto', id: 'pinmx90a03', pos: [-12, 14, 29] },
  ],
  order: { contacts: [0, 2, 1] },
})
