// Steps and mat pins with the standard durations, changed for the clip with defaults(): a step with the weight shift
// (pelvis over the stance foot first, back after the plant), a quick one without it, and a knee put down on the mat.
clip('StepsAndPins', { fps: 60, rig: 'Male' })
defaults({ stepMs: 320, shiftMs: 140 })
A.pose(NEUTRAL) + B.pose(NEUTRAL)
delay(100)
A.foot_l.stepTo(36, 18)                          // shift 140 ms, step 320 ms, back 140 ms; then pinned
B.foot_r.stepTo(-30, -18, { shift: false, ms: 250 })
B.retreat(30)
A.sidestep(24, 'right')
delay(150)
end()
