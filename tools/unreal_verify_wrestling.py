"""
Verifies exported wrestling clips against the editor: imports the sampled clips of verify.json (written by
`node tools/me.mjs export --verify <n>`) onto the project skeletons, compares joint positions on three frames with
the positions the editor solved, reports the largest error, and discards the imported assets (nothing is saved).

    UnrealEditor-Cmd.exe <project>.uproject -run=pythonscript -script="<this file>" -unattended -nullrhi -nosplash -stdout

WRESTLING_DIR overrides the folder that holds verify.json (default: <this file>/../Wrestling).
"""
import json
import os

import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = (os.environ.get("WRESTLING_DIR") or os.path.join(os.path.dirname(HERE), "Wrestling")).replace("\\", "/")
DEST = "/Game/__WrestlingVerify"
SKELETON = {"Male": "/Game/Characters/Male/SK_Male_Skeleton", "Female": "/Game/Characters/Female/SK_Female_Skeleton"}
lib = unreal.AnimationLibrary


def log(*a):
    unreal.log_warning("WVERIFY " + " ".join(str(x) for x in a))


def import_fbx(path, name, skeleton):
    task = unreal.AssetImportTask()
    task.filename = path
    task.destination_path = DEST
    task.destination_name = name
    task.automated = True
    task.replace_existing = True
    task.save = False
    ui = unreal.FbxImportUI()
    ui.import_mesh = False
    ui.import_as_skeletal = True
    ui.import_animations = True
    ui.import_materials = False
    ui.import_textures = False
    ui.automated_import_should_detect_type = False
    ui.mesh_type_to_import = unreal.FBXImportType.FBXIT_ANIMATION
    ui.skeleton = skeleton
    data = ui.anim_sequence_import_data
    data.set_editor_property("animation_length", unreal.FBXAnimationLengthImportType.FBXALIT_EXPORTED_TIME)
    data.set_editor_property("import_bone_tracks", True)
    data.set_editor_property("remove_redundant_keys", False)
    task.options = ui
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    for p in task.get_editor_property("imported_object_paths"):
        asset = unreal.load_asset(p)
        if isinstance(asset, unreal.AnimSequence):
            return asset
    return None


def component_position(seq, bone, frame):
    chain = [str(x) for x in lib.find_bone_path_to_root(seq, bone)]   # bone ... root
    m = None
    for bn in chain:
        lt = lib.get_bone_pose_for_frame(seq, bn, frame, False)
        m = lt if m is None else unreal.MathLibrary.compose_transforms(m, lt)
    return m.translation


def main():
    unreal.SystemLibrary.execute_console_command(None, "Interchange.FeatureFlags.Import.FBX 0")
    samples = json.load(open(SRC + "/verify.json"))
    worst, worst_at, n, bad = 0.0, "", 0, 0
    for s in samples:
        skeleton = unreal.load_asset(SKELETON[s["sex"]])
        for cid in ("A", "B"):
            seq = import_fbx(SRC + "/" + s["files"][cid], "V_%s_%s_%s" % (s["sex"], s["clip"], cid), skeleton)
            if not seq:
                log("IMPORT FAILED", s["clip"], s["sex"], cid)
                bad += 1
                continue
            frames = lib.get_num_frames(seq)
            for f_str, chars in s["expected"].items():
                f = min(int(f_str), frames)
                for bone, e in chars[cid].items():
                    loc = component_position(seq, bone, f)
                    err = ((loc.x - e[0]) ** 2 + (loc.y - e[1]) ** 2 + (loc.z - e[2]) ** 2) ** 0.5
                    n += 1
                    if err > worst:
                        worst, worst_at = err, "%s %s %s %s f%s" % (s["clip"], s["sex"], cid, bone, f_str)
    try:
        unreal.EditorAssetLibrary.delete_directory(DEST)
    except Exception as exc:  # noqa: BLE001
        log("cleanup", exc)
    log("DONE", len(samples), "clips,", n, "joint samples, import failures", bad, ", worst error (cm)", round(worst, 3), "at", worst_at)


try:
    main()
except Exception:
    import traceback
    log("ERROR", traceback.format_exc())
