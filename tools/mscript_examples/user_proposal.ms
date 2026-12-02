// Mr Shabazz's first proposal, in its own words (the dialect the compiler accepts: Player_A, right_hand,
// snap_to.<wrestler>.<joint>, invoke_force_vector.EaseInOut(...) / .Impulse(...), Delay). Only the clip line is added:
// it names the clip and starts both wrestlers in TIE. Forces are displacements (the solver is kinematic), in each
// wrestler's own frame (forward, left, up), cm; an eased force lasts forceMs (300 ms), an impulse impulseMs (300 ms).
clip('UserProposal', { fps: 60, rig: 'Male', start: 'TIE' })
Player_A.right_hand.snap_to.Player_B.right_elbow;
Player_A.right_hand.invoke_force_vector.EaseInOut(-12.0,-8.0,8) + Player_A.right_shoulder.invoke_force_vector.EaseInOut(-1.0,-1.0,0.8) + Player_A.pelvis.invoke_force_vector.EaseInOut(-0.01,-0.08,0.08)
Delay(500); // ms
Player_B.left_elbow.invoke_force_vector.Impulse(10.0,9.5,-7.8);
end()
