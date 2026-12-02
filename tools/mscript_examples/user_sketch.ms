// The same moment in the language's own form (the sketch shown to Mr Shabazz): A takes B's right elbow from the tie,
// draws the arm across with the shoulder and hips following, holds; B's left elbow then jolts and settles, and B's left
// foot is pinned where it stands.
clip('UserSketch', { fps: 60, rig: 'Male' })
A.pose(TIE) + B.pose(TIE)
A.hand_r.snapTo(B.elbow_r)                       // 200 ms blend into the grip (snapMs)
A.hand_r.push(-12, -8, 8, { ease: 'inOut', ms: 800 }) + A.shoulder_r.push(-1, -1, 0.8, { ease: 'inOut', ms: 800 }) + A.pelvis.push(0, -0.08, 0.08, { ease: 'inOut', ms: 800 })
delay(500)
B.elbow_l.impulse(10, 9.5, -7.8, { settle: 300 })
B.foot_l.snapTo(Mat)
delay(300)
end()
