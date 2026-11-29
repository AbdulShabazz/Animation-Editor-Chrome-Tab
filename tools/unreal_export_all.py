"""
Headless Unreal export for the Motion Editor.

Exports every Skeletal Mesh (rigged, skinned) and every Animation Sequence of the
project as binary FBX into the topmost /Animations folder:

    Animations/Characters/<SkeletalMesh>.fbx        rigged mesh, ready for animation
    Animations/Existing/<Male|Female|...>/<Anim>.fbx  skeleton + baked animation

Run (no editor window):

    UnrealEditor-Cmd.exe <project>.uproject -run=pythonscript
        -script="<this file>" -unattended -nosplash -stdout
        -AllowCommandletRendering -RenderOffscreen

Skeletal Mesh export needs a render device, so -nullrhi must not be used.

The output folder defaults to the folder that holds this script's parent
(…/Animations). Override with the environment variable MOTION_EXPORT_DIR.
"""
import json
import os
import time

import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("MOTION_EXPORT_DIR") or os.path.dirname(HERE)
OUT = OUT.replace("\\", "/")


def log(*a):
    unreal.log_warning("MEXPORT " + " ".join(str(x) for x in a))


def fbx_options(anim):
    o = unreal.FbxExportOption()
    for name, value in (
        ("ascii", False),
        ("collision", False),
        ("level_of_detail", False),
        ("vertex_color", True),
        ("export_morph_targets", False),
        ("export_preview_mesh", False),
        ("map_skeletal_motion_to_root", False),
        ("export_local_time", True),
        ("force_front_x_axis", False),
        ("export_source_mesh", True),
    ):
        try:
            o.set_editor_property(name, value)
        except Exception:
            pass
    return o


def export(asset, filename, exporter, anim):
    os.makedirs(os.path.dirname(filename), exist_ok=True)
    t = unreal.AssetExportTask()
    t.object = asset
    t.filename = filename
    t.automated = True
    t.prompt = False
    t.replace_identical = True
    t.use_file_archive = False
    t.write_empty_files = False
    t.options = fbx_options(anim)
    t.exporter = exporter
    ok = unreal.Exporter.run_asset_export_task(t)
    return bool(ok) and os.path.exists(filename) and os.path.getsize(filename) > 0


def main():
    t0 = time.time()
    reg = unreal.AssetRegistryHelpers.get_asset_registry()
    reg.search_all_assets(True)
    assets = reg.get_assets_by_path("/Game", recursive=True)
    meshes, anims = [], []
    for a in assets:
        cls = str(a.asset_class_path.asset_name)
        if cls == "SkeletalMesh":
            meshes.append(a)
        elif cls == "AnimSequence":
            anims.append(a)
    log("found", len(meshes), "skeletal meshes,", len(anims), "animation sequences; out =", OUT)

    manifest = {"generator": "unreal_export_all.py", "project": unreal.Paths.get_project_file_path(),
                "engine": unreal.SystemLibrary.get_engine_version(), "characters": [], "animations": [], "failed": []}

    for i, a in enumerate(sorted(anims, key=lambda x: str(x.package_name))):
        obj = a.get_asset()
        name = str(a.asset_name)
        pkg = str(a.package_name)
        parts = pkg.split("/")
        group = "Other"
        for g in ("Male", "Female"):
            if g in parts:
                group = g
        dst = f"{OUT}/Existing/{group}/{name}.fbx"
        ok = export(obj, dst, unreal.AnimSequenceExporterFBX(), True)
        info = {"asset": pkg, "file": f"Existing/{group}/{name}.fbx", "ok": ok,
                "seconds": round(obj.get_play_length(), 4),
                "frames": obj.get_number_of_sampled_keys() if hasattr(obj, "get_number_of_sampled_keys") else None,
                "skeleton": obj.get_skeleton().get_path_name() if obj.get_skeleton() else None}
        (manifest["animations"] if ok else manifest["failed"]).append(info)
        if not ok:
            log("anim FAILED", pkg)
        elif i % 25 == 0:
            log("anim", i + 1, "/", len(anims), name)

    os.makedirs(f"{OUT}/Existing", exist_ok=True)
    with open(f"{OUT}/Existing/unreal_export_manifest.json", "w") as f:
        json.dump(manifest, f, indent=1)

    for a in meshes:
        obj = a.get_asset()
        name = str(a.asset_name)
        dst = f"{OUT}/Characters/{name}.fbx"
        ok = export(obj, dst, unreal.SkeletalMeshExporterFBX(), False)
        skel = obj.skeleton
        info = {"asset": str(a.package_name), "file": f"Characters/{name}.fbx", "ok": ok,
                "skeleton": skel.get_path_name() if skel else None,
                "bytes": os.path.getsize(dst) if ok else 0}
        log("mesh", name, "ok" if ok else "FAILED", info["bytes"])
        (manifest["characters"] if ok else manifest["failed"]).append(info)

    with open(f"{OUT}/Existing/unreal_export_manifest.json", "w") as f:
        json.dump(manifest, f, indent=1)
    log("DONE", len(manifest["characters"]), "characters,", len(manifest["animations"]), "animations,",
        len(manifest["failed"]), "failed,", round(time.time() - t0, 1), "s")


try:
    main()
except Exception:
    import traceback
    log("ERROR", traceback.format_exc())
