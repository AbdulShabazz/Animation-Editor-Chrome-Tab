**Basic Overview**

If they do not exist already in MotionEditor.html, I would like to further expand the capabilities of this tab based animations editor, and then update the README.md accordingly. 

I would like the ability to:

1. Create modular animation tracks to target bones
2. Clone bone pose data selections (by position and or direction), from an arbitrary cursor position, to reuse between tracks and or tabs.

I would like to: Merge-, Overlay/Blend-, Clone-/Copy-, Cut-, Delete- pose data from and or to a track currently in or between tabs.
I would like to add editor-wide: Undo-, Redo-, AutoSave- functionality. This includes tracks.

**Editor Operations Explained**

The tracks-based Overlay or Blend operation is a very special operation. It incorporates and preserves the source tracks animation selected bone data by first converting the source track data to relative pose data -- now based upoon the target track's first or nearest bone data to the cursor, to successfully unify both track animations. 
Use whatever method succsefully unifies source and target track animations, from the target track's cursor, in a non destructive manner. The source selection's length disctates how much of the target track should be effected, from the target track's cursor. Always incorporate the entire source track's selection.

The tracks-based Merge operation performs a simple merge without any mathematical operations. Used in editor when the user assumes no likely bone data overlaps.

Clone-/Copy-, Cut-, Delete- are straightforward operations and are thus self-explanatory.

**Editor Features Explained**

As well as supporting the creation of three-axis FK/IK bone mechanics, support creating assignable rotators-, sliders-, and plane- primitives directly in the 3D environment, which can be grouped and assigned to guide pre-chosen axis-movement and or axis-rotation of pre-chosen bones, such as for coordinated movement and or LookAt mechanics, of the bones. Include a Javascript window for each primitive group to reference bones as $bone.axis.[x|y|z] and $bone.[yaw|pitch|roll], and to cache data across invocations, supporting for example, localStorage['currentRot'] = JSON.stringify(currentRot) || '0'; ... ; let currentRot = JSON.parse(localStorage['currentRot']); to create more compelling per-bone visualizations.

Support creating Unreal Engine Anim Notifies as keyframes with optional duration, that are exported in a non destructive manner, if they cannot be preserved in the FBX for a subagent to decode later, such as by exporting as an accompanying json file.

Deploy subagent threads as necessary using Fable 5.2 Extra. These are your tasks. Complete all tasks.