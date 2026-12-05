// Tracks and driver groups written as statements.
// A track is a layer of one wrestler over the base keys: the additive track lifts A's hips for half a second (its weight
// curve fades it in and out), and the track of B reaches with the left hand. A driver group holds primitives that are
// dragged in the viewport: the rotator 'Twist' turns A's torso and head together through two assignments and is keyed
// like any channel, and the head of B follows the puck of the plane 'Look target'. The script of a group is data: the
// editor runs it only when its text is trusted (Drivers tab, Trust scripts in this project).
clip('TracksAndDrivers', { fps: 60, rig: 'Male' })
A.track('Lift the hips', { mode: 'additive', weight: 80 })
B.track('Reach', { mode: 'additive' })
A.driver('Twist').rotator('Twist', { bone: 'pelvis', pos: [0, 14, 0], size: 34, range: [-60, 60] })
A.driver('Twist').assign('Twist', 'torso.rot', 'yaw', { scale: 0.6 })
A.driver('Twist').assign('Twist', 'head.rot', 'yaw', { scale: 0.3 })
A.driver('Twist').script(`// the head nods a little as the body turns
$head.pitch = $head.pitch - 6 * Math.abs($prim.Twist.value) / 60;
`)
B.driver('LookAt').plane('Look target', { at: [70, 0, 160], range: [[-60, 60], [-45, 45]] })
B.driver('LookAt').lookAt('Look target', 'head')
A.pose(NEUTRAL) + B.pose(NEUTRAL)
A.driver('Twist').key('Twist', 0) + B.driver('LookAt').key('Look target', 0, 0)
delay(167)
A.track('Lift the hips').pelvis.to(0, 0, 0) + A.track('Lift the hips').weight(0)
B.track('Reach').hand_l.to(0, 0, 0)
delay(333)
A.track('Lift the hips').pelvis.to(1.25, 0, 4.5, { ease: 'inOut' }) + A.track('Lift the hips').weight(100, { ease: 'inOut' })
B.track('Reach').hand_l.push(6, -4, 8, { ease: 'out' })
A.driver('Twist').key('Twist', 40, { ease: 'inOut' }) + B.driver('LookAt').key('Look target', 20, -10, { ease: 'inOut' })
delay(333)
A.track('Lift the hips').pelvis.to(0, 0, 0, { ease: 'inOut' }) + A.track('Lift the hips').weight(0, { ease: 'inOut' })
B.track('Reach').hand_l.to(0, 0, 0, { ease: 'inOut' })
A.driver('Twist').key('Twist', -25, { ease: 'inOut' })
delay(367)
A.driver('Twist').key('Twist', 0, { ease: 'inOut' }) + B.driver('LookAt').key('Look target', 0, 0, { ease: 'inOut' })
end()
