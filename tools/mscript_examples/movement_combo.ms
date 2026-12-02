// Standard movements: A settles into a mid stance, circles 30 degrees to his left keeping the distance, changes level
// and shoots a penetration step; B sprawls as the shot comes in. Every planted foot is pinned to the mat (no slide).
clip('MovementCombo', { fps: 60, rig: 'Male' })
A.pose(NEUTRAL) + B.pose(NEUTRAL)
delay(100)
A.stance('mid')                  // 300 ms
A.circle(30)                     // two pairs of steps of 15 degrees, 500 ms each
B.face(A)                        // B turns to keep facing A
A.duck(16)                       // level change, 250 ms
A.penetrationStep() + B.sprawl() // 350 ms each, together
delay(200)
end()
