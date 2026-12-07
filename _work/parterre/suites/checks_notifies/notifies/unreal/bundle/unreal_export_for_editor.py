"""
Unreal Engine -> Motion Editor: export the selected Skeletal Meshes and Animation Sequences.

Select assets in the Content Browser, then run inside the Unreal Editor:
    Tools > Execute Python Script...

Skeletal meshes are written as FBX (mesh + skeleton); animation sequences as FBX clips.
In the Motion Editor use  Rig > Import character  for the mesh, and
Animations > Import (or Connect folder) for the clips.

Set USE_GLTF = True to write GLB files through the glTF Exporter plugin instead.
NOTE: written against the Unreal Engine 5.x Python API; not run against your engine version.
"""
import os

import unreal

EXPORT_DIR = r"C:/Path/To/YourUnrealProject/MotionEditorBridge"   # folder the editor reads with "Connect folder"
USE_GLTF = False


def export_fbx(asset, path):
    task = unreal.AssetExportTask()
    task.object = asset
    task.filename = path
    task.automated = True
    task.prompt = False
    task.replace_identical = True
    opts = unreal.FbxExportOption()
    opts.set_editor_property("ascii", False)
    opts.set_editor_property("level_of_detail", False)
    opts.set_editor_property("collision", False)
    opts.set_editor_property("export_preview_mesh", False)
    task.options = opts
    task.exporter = unreal.AnimSequenceExporterFBX() if isinstance(asset, unreal.AnimSequence) else unreal.SkeletalMeshExporterFBX()
    return unreal.Exporter.run_asset_export_task(task)


def export_gltf(asset, path):
    opts = unreal.GLTFExportOptions()
    opts.set_editor_property("export_vertex_skin_weights", True)
    opts.set_editor_property("export_uniform_scale", 0.01)
    return unreal.GLTFExporter.export_to_gltf(asset, path, opts, set())


def main():
    if not os.path.isdir(EXPORT_DIR):
        os.makedirs(EXPORT_DIR)
    count = 0
    for asset in unreal.EditorUtilityLibrary.get_selected_assets():
        if not isinstance(asset, (unreal.SkeletalMesh, unreal.AnimSequence)):
            continue
        ext = "glb" if USE_GLTF else "fbx"
        path = os.path.join(EXPORT_DIR, "{}.{}".format(asset.get_name(), ext))
        ok = export_gltf(asset, path) if USE_GLTF else export_fbx(asset, path)
        unreal.log("Motion Editor bridge: {} -> {} ({})".format(asset.get_name(), path, "ok" if ok else "failed"))
        count += 1
    unreal.log("Motion Editor bridge: exported {} asset(s) to {}".format(count, EXPORT_DIR))


main()
