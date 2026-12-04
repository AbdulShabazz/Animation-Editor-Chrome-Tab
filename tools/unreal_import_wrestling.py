"""
Imports the wrestling clips of Animations/Branch (the branch library) into the Unreal project (headless or in the editor).

    UnrealEditor-Cmd.exe <project>.uproject -run=pythonscript -script="<this file>"
        -unattended -nullrhi -nosplash -stdout

Environment variables (all optional):
    WRESTLING_DIR     folder that holds manifest.json            default: <this file>/../Branch
    WRESTLING_DEST    content path; {sex} is replaced            default: /Game/Characters/{sex}/Anims/Wrestling
    WRESTLING_SAVE    1 = save the imported assets               default: 0 (dry run: import, report, discard)
    WRESTLING_FILTER  only clips whose name contains this text   default: all
    WRESTLING_LIMIT   stop after this many clips                 default: no limit

For every clip of manifest.json the script imports the A and B FBX (a clip with "solo": true, the neutral cues, has
only A, imported under the clip's own name like the game's L_ clips) as Animation Sequences on the
skeleton of that sex (bones are matched by name), leaves root motion off (the roots are static), and adds
    - sync markers on a "Markers" track: Branch_<name> at the setup / follow-through boundary, and one per event,
    - a float curve Phase_<name> per phase (1 while the phase plays),
    - a float curve Contact_<effector> per grip or mat pin (1 while it is held),
    - the Anim Notifies and Anim Notify States of the clip (manifest "notifies", or the sidecar
      <clip>.notifies.json when the manifest names one) on notify tracks named ME_<track>.
      An instant notify is created with AnimationLibrary.add_animation_notify_event, a state with
      add_animation_notify_state_event. The class comes from the "class" path of the notify; without
      one a concrete engine class that carries the name is used (AnimNotify_PlayMontageNotify /
      AnimNotify_PlayMontageNotifyWindow, property notify_name). A notify with "char" set is added
      only to the sequence of that wrestler. A re-import first removes the ME_ tracks of the
      previous run, so notifies are not duplicated; tracks made by hand are left alone.

Each sequence is sampled at the exported frame rate of its clip (manifest "fps", when it is a whole
number; see me_sample_rate), and its frame count and play length are checked against the manifest
("frames"; length = (frames - 1) / fps).

The notify calls follow Epic's Python API pages; like the rest of this script they need one run
against the engine (start with the dry run, WRESTLING_SAVE unset).
"""
import json
import os

import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = (os.environ.get("WRESTLING_DIR") or os.path.join(os.path.dirname(HERE), "Branch")).replace("\\", "/")
DEST = os.environ.get("WRESTLING_DEST") or "/Game/Characters/{sex}/Anims/Wrestling"
SAVE = os.environ.get("WRESTLING_SAVE", "0") == "1"
FILTER = os.environ.get("WRESTLING_FILTER", "")
LIMIT = int(os.environ.get("WRESTLING_LIMIT", "0"))
SKELETON = {"Male": "/Game/Characters/Male/SK_Male_Skeleton", "Female": "/Game/Characters/Female/SK_Female_Skeleton"}

lib = unreal.AnimationLibrary


def log(*a):
    unreal.log_warning("WIMPORT " + " ".join(str(x) for x in a))


def clean(s):
    return "".join(ch if ch.isalnum() else "_" for ch in s).strip("_") or "Marker"


# ---- Motion Editor timing: begin --------------------------------------------------------------
# Shared block: editor-src/patches/60-timing.mjs copies the lines between the two markers into the
# import script that the editor bundles (unreal_import_animations.py). Edit it here only, and keep
# it free of backslashes and backticks. It needs the module unreal.
def me_sample_rate(data, fps):
    """Samples the import at the exported frame rate (fps of the metadata or the manifest).

    FbxAnimSequenceImportData.custom_sample_rate is a whole number (0 lets Unreal choose), so a rate
    such as 12.5 fps (every second frame of a 25 fps clip) is left to Unreal, with a warning.
    Returns the rate that was set, or None."""
    try:
        rate = float(fps)
    except (TypeError, ValueError):
        return None
    if rate <= 0 or abs(rate - round(rate)) > 1e-9:
        unreal.log_warning("Motion Editor: {} fps is not a whole number; Unreal chooses the sample rate of the import".format(fps))
        return None
    try:
        data.set_editor_property("use_default_sample_rate", False)
        data.set_editor_property("custom_sample_rate", int(round(rate)))
    except Exception as exc:  # noqa: BLE001
        unreal.log_warning("Motion Editor: the sample rate could not be set: {}".format(exc))
        return None
    return int(round(rate))
# ---- Motion Editor timing: end ----------------------------------------------------------------


def import_fbx(path, dest, name, skeleton, fps=None):
    task = unreal.AssetImportTask()
    task.filename = path
    task.destination_path = dest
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
    me_sample_rate(data, fps)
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


def curve(seq, name, spans, eps):
    if not lib.does_curve_exist(seq, name, unreal.RawCurveTrackTypes.RCT_FLOAT):
        lib.add_curve(seq, name, unreal.RawCurveTrackTypes.RCT_FLOAT, False)
    length = seq.get_play_length()
    times, values = [], []
    for t0, t1 in spans:
        t0, t1 = min(length, t0), min(length, t1)
        times += [max(0.0, t0 - eps), t0, t1, min(length, t1 + eps)]
        values += [0.0, 1.0, 1.0, 0.0]
    lib.add_float_curve_keys(seq, name, times, values)


# ---- Motion Editor notifies: begin ------------------------------------------------------------
# Shared block: editor-src/patches/50-notifies.mjs copies the lines between the two markers into the
# import script that the editor bundles (unreal_import_animations.py). Edit it here only, and keep
# it free of backslashes and backticks. It needs the modules json, os and unreal.
ME_TRACK_PREFIX = "ME_"                                        # notify tracks owned by this importer
ME_DEFAULT_NOTIFY = "AnimNotify_PlayMontageNotify"             # concrete classes of AnimGraphRuntime; each
ME_DEFAULT_NOTIFY_STATE = "AnimNotify_PlayMontageNotifyWindow"  # has the property notify_name
ME_ABSTRACT = ("AnimNotify", "AnimNotifyState")                # never instantiated: abstract base classes


def me_warn(*parts):
    unreal.log_warning("Motion Editor notifies: " + " ".join(str(p) for p in parts))


ME_UNNAMED = set()                                             # classes without notify_name, warned once


def me_has_property(obj, key):
    """True when the notify object has the editor property key (Unreal raises for an unknown name)."""
    try:
        obj.get_editor_property(key)
        return True
    except Exception:  # noqa: BLE001
        return False


def me_notify_class(path, state):
    """Class for a notify (state = True: notify state). Returns (class, is_default).

    The path is an Unreal class path such as /Script/Module.ClassName or
    /Game/Folder/BP_Name.BP_Name_C. Without a usable path the concrete default class is
    returned with is_default True; it carries the notify name in its property notify_name.
    The abstract bases unreal.AnimNotify and unreal.AnimNotifyState are never returned.
    Returns (None, False) when the engine has no usable class."""
    base = unreal.AnimNotifyState if state else unreal.AnimNotify
    cls = None
    if path:
        try:
            cls = unreal.load_class(None, path)
        except Exception as exc:  # noqa: BLE001
            me_warn("load_class failed for", path, "-", exc)
        if cls is None and path.startswith("/Game/"):
            try:
                cls = unreal.EditorAssetLibrary.load_blueprint_class(path.split(".")[0])
            except Exception as exc:  # noqa: BLE001
                me_warn("load_blueprint_class failed for", path, "-", exc)
        if cls is not None:
            try:
                if cls.get_name() in ME_ABSTRACT:
                    me_warn(path, "is an abstract base class; the default class is used")
                    cls = None
                elif not unreal.MathLibrary.class_is_child_of(cls, base.static_class()):
                    me_warn(path, "is not a", base.__name__, "class; the default class is used")
                    cls = None
            except Exception as exc:  # noqa: BLE001
                me_warn("class check skipped for", path, "-", exc)
        elif path:
            me_warn("class", path, "was not found; the default class is used")
    if cls is not None:
        return cls, False
    default = getattr(unreal, ME_DEFAULT_NOTIFY_STATE if state else ME_DEFAULT_NOTIFY, None)
    if default is None:
        me_warn("the engine has no", ME_DEFAULT_NOTIFY_STATE if state else ME_DEFAULT_NOTIFY, "class")
    return default, default is not None


def me_named_notify(seq, track, time, name):
    """Adds an instant notify of the default concrete class that carries the given name. Returns it or None."""
    cls, _ = me_notify_class("", False)
    if cls is None:
        return None
    obj = unreal.AnimationLibrary.add_animation_notify_event(seq, track, time, cls)
    if obj is None:
        me_warn("notify", name, "was not added to track", track)
        return None
    try:
        obj.set_editor_property("notify_name", name)
    except Exception as exc:  # noqa: BLE001
        me_warn("notify", name, "could not be named:", exc)
    return obj


def me_remove_own_tracks(seq):
    """Makes a re-import idempotent: removes the notifies and tracks that an earlier run of this
    importer created (track names that start with ME_). Returns the number of tracks cleared."""
    lib = unreal.AnimationLibrary
    cleared = 0
    for name in [str(n) for n in lib.get_animation_notify_track_names(seq)]:
        if not name.startswith(ME_TRACK_PREFIX):
            continue
        try:
            if hasattr(lib, "remove_animation_notify_events_by_track"):
                lib.remove_animation_notify_events_by_track(seq, name)
            if hasattr(lib, "remove_animation_notify_track"):
                lib.remove_animation_notify_track(seq, name)
            cleared += 1
        except Exception as exc:  # noqa: BLE001
            me_warn("track", name, "could not be cleared:", exc)
    return cleared


def me_read_notifies(path):
    """The list of notifies in a sidecar file <clip>.notifies.json, or None when it cannot be used."""
    try:
        with open(path, "r", encoding="utf-8") as fh:
            doc = json.load(fh)
    except Exception as exc:  # noqa: BLE001
        me_warn("could not read", path, "-", exc)
        return None
    if not isinstance(doc, dict) or doc.get("format") != "motion-editor.notifies" or not isinstance(doc.get("notifies"), list):
        me_warn(path, "is not a Motion Editor notifies file")
        return None
    return doc["notifies"]


def add_notifies(seq, notifies, char_id=None):
    """Creates the Motion Editor notifies on the animation sequence seq.

    notifies   entries of motion_metadata.json "notifies" or of a sidecar: name, type ("notify" or
               "state"), time and duration in seconds, track, class, payload, char
    char_id    wrestler id of this sequence; a notify whose "char" names another wrestler is skipped
    Every failure is logged as a warning and the import goes on. Returns the number created."""
    lib = unreal.AnimationLibrary
    try:
        me_remove_own_tracks(seq)
    except Exception as exc:  # noqa: BLE001
        me_warn("the notify tracks of the sequence could not be read:", exc)
    mine = [n for n in (notifies or []) if isinstance(n, dict) and (not n.get("char") or char_id is None or n.get("char") == char_id)]
    if not mine:
        return 0
    try:
        length = float(seq.get_play_length())
        have = set(str(n) for n in lib.get_animation_notify_track_names(seq))
    except Exception as exc:  # noqa: BLE001
        me_warn("the sequence could not be read:", exc)
        return 0
    made = 0
    for n in sorted(mine, key=lambda item: float(item.get("time") or 0.0)):
        name = str(n.get("name") or "Notify")
        try:
            track = ME_TRACK_PREFIX + (str(n.get("track") or "").strip() or "Notifies")
            if track not in have:
                lib.add_animation_notify_track(seq, track)
                have.add(track)
            state = n.get("type") == "state" or float(n.get("duration") or 0.0) > 0.0
            start = max(0.0, min(length, float(n.get("time") or 0.0)))
            duration = max(0.0, min(length - start, float(n.get("duration") or 0.0))) if state else 0.0
            if state and duration <= 0.0:
                # The editor never writes such an entry; a hand-edited file may hold one.
                me_warn("notify state", name, "has no duration inside the sequence; it is added as an instant notify")
                state = False
            cls, is_default = me_notify_class(str(n.get("class") or ""), state)
            if cls is None:
                me_warn("notify", name, "was skipped: no class")
                continue
            if state:
                obj = lib.add_animation_notify_state_event(seq, track, start, duration, cls)
            else:
                obj = lib.add_animation_notify_event(seq, track, start, cls)
            if obj is None:
                me_warn("notify", name, "was not added to track", track)
                continue
            payload = n.get("payload")
            props = dict(payload["properties"]) if isinstance(payload, dict) and isinstance(payload.get("properties"), dict) else {}
            # The name goes into the property notify_name of the instance: the default classes have it,
            # and so does a custom class that declares it (a Blueprint variable NotifyName). The Python
            # API has no setter for the name of the notify event itself, so a class without the
            # property shows its own name in the editor; that is warned once per class.
            if "notify_name" not in props:
                if is_default or me_has_property(obj, "notify_name"):
                    props["notify_name"] = name
                else:
                    cname = cls.get_name() if hasattr(cls, "get_name") else str(cls)
                    if cname not in ME_UNNAMED:
                        ME_UNNAMED.add(cname)
                        me_warn("class", cname, "has no property notify_name; its notifies (first:", name + ") show the class name")
            for key, value in props.items():
                try:
                    obj.set_editor_property(key, value)
                except Exception as exc:  # noqa: BLE001
                    me_warn("notify", name, "- property", key, "was not set:", exc)
            made += 1
        except Exception as exc:  # noqa: BLE001
            me_warn("notify", name, "failed:", exc)
    return made
# ---- Motion Editor notifies: end --------------------------------------------------------------


def clip_notifies(clip):
    """Notifies of a manifest clip: the sidecar named by files.notifies when it exists, else the manifest list."""
    side = (clip.get("files") or {}).get("notifies")
    if side and os.path.exists(SRC + "/" + side):
        found = me_read_notifies(SRC + "/" + side)
        if found is not None:
            return found
    return clip.get("notifies") or []


def annotate(seq, clip, char_id):
    eps = 1.0 / float(clip["fps"])
    length = seq.get_play_length()
    track = "Markers"
    if track not in [str(n) for n in lib.get_animation_notify_track_names(seq)]:
        lib.add_animation_notify_track(seq, track)
    for m in clip["markers"]:
        name = clean(m["name"])
        if m.get("kind") == "branch":
            name = "Branch_" + name
        lib.add_animation_sync_marker(seq, name, min(length, m["time"]), track)
    if len(clip["phases"]) > 1:
        for ph in clip["phases"]:
            curve(seq, "Phase_" + clean(ph["name"]), [(ph["startTime"], ph["endTime"])], eps)
    spans = {}
    for c in clip["contacts"]:
        if c["character"] == char_id:
            spans.setdefault("Contact_" + clean(c["effector"]), []).append((c["startTime"], c["endTime"]))
    for name, sp in spans.items():
        curve(seq, name, sorted(sp), eps)
    add_notifies(seq, clip_notifies(clip), char_id)
    seq.set_editor_property("enable_root_motion", False)


def main():
    unreal.SystemLibrary.execute_console_command(None, "Interchange.FeatureFlags.Import.FBX 0")
    with open(SRC + "/manifest.json", "r", encoding="utf-8") as fh:
        manifest = json.load(fh)
    clips = [c for c in manifest["clips"] if FILTER in c["clip"]]
    if LIMIT:
        clips = clips[:LIMIT]
    done, failed, touched = 0, [], set()
    for clip in clips:
        sex = clip["sex"]
        skeleton = unreal.load_asset(SKELETON[sex])
        dest = DEST.format(sex=sex)
        # a solo clip (the neutral cues) has one wrestler: <clip>.fbx, imported as <clip> like the game's L_ clips
        for char_id in (("A",) if clip.get("solo") else ("A", "B")):
            path = SRC + "/" + clip["files"][char_id]
            name = clip["clip"] if clip.get("solo") else clip["clip"] + "_" + char_id
            fps = clip.get("fps") or manifest.get("fps")
            try:
                seq = import_fbx(path, dest, name, skeleton, fps)
                if not seq:
                    raise RuntimeError("no animation sequence was created")
                annotate(seq, clip, char_id)
                frames = lib.get_num_frames(seq)
                if abs(frames - (clip["frames"] - 1)) > 1:
                    raise RuntimeError("frame count %d, expected %d" % (frames, clip["frames"] - 1))
                if fps:
                    length, expected = float(seq.get_play_length()), (clip["frames"] - 1) / float(fps)
                    if abs(length - expected) > 0.5 / float(fps):
                        raise RuntimeError("play length %.4f s, expected %.4f s" % (length, expected))
                if SAVE:
                    unreal.EditorAssetLibrary.save_loaded_asset(seq)
                done += 1
                touched.add(dest)
            except Exception as exc:  # noqa: BLE001
                failed.append((name, sex, str(exc)))
                log("FAILED", name, sex, exc)
    if not SAVE:
        for d in touched:
            try:
                unreal.EditorAssetLibrary.delete_directory(d)
            except Exception as exc:  # noqa: BLE001
                log("cleanup", d, exc)
    log("DONE", done, "sequences from", len(clips), "clips;", len(failed), "failed;", "saved" if SAVE else "dry run, nothing saved")


try:
    main()
except Exception:
    import traceback
    log("ERROR", traceback.format_exc())
