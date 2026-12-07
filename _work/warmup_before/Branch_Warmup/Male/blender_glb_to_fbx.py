"""
Convert Motion Editor GLB exports to binary FBX with Blender's established exporter.

    blender --background --python blender_glb_to_fbx.py -- <folder with .glb files>

Every <name>.glb in the folder is written as <name>_blender.fbx (armature + baked animation,
no leaf bones).  Use this route when you prefer Blender's FBX writer to the editor's
built-in ASCII FBX export.  Validate the result in Unreal on your wrestler skeleton.
"""
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
folder = argv[0] if argv else os.getcwd()

for name in sorted(os.listdir(folder)):
    if not name.lower().endswith(".glb"):
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(folder, name))
    out = os.path.join(folder, os.path.splitext(name)[0] + "_blender.fbx")
    bpy.ops.export_scene.fbx(
        filepath=out,
        object_types={"ARMATURE", "MESH"},
        add_leaf_bones=False,
        bake_anim=True,
        bake_anim_use_all_bones=True,
        bake_anim_use_nla_strips=False,
        bake_anim_use_all_actions=False,
        bake_anim_force_startend_keying=True,
        bake_anim_simplify_factor=0.0,
        primary_bone_axis="Y",
        secondary_bone_axis="X",
        axis_forward="-Z",
        axis_up="Y",
    )
    print("Motion Editor: wrote", out)
