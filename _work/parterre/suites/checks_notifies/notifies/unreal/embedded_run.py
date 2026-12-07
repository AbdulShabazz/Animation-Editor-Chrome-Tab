"""
Motion Editor -> Unreal Engine: import baked wrestler animations and their contact metadata.

Run inside the Unreal Editor (Python Editor Script Plugin enabled):
    Tools > Execute Python Script...   or   py "C:/path/to/unreal_import_animations.py"

Edit the three settings below first.  The script
  1. imports every FBX listed in <EXPORT_DIR>/motion_metadata.json as an Animation Sequence
     on your existing skeleton (bones are matched by name and hierarchy),
  2. sets root motion on the sequence as it was exported (rootMotion in the metadata),
  3. adds a "Contacts" notify track with a named notify at every grip / pin start and release
     (Contact_<name>_Start, Contact_<name>_End),
  4. adds one float curve per contact (1 while the contact is held, 0 otherwise), which your
     contact-distance and technique-detection Blueprints can read,
  5. adds the frame markers as sync markers on a "Markers" track and a float curve per phase,
  6. adds the Anim Notifies and Anim Notify States of the clip on notify tracks named ME_<track>.
     They are read from <clip>.notifies.json next to the metadata (or from the metadata itself).
     An instant notify is created with AnimationLibrary.add_animation_notify_event, a state with
     add_animation_notify_state_event. The class is the "class" path of the notify; without one
     a concrete engine class that carries the name is used (AnimNotify_PlayMontageNotify /
     AnimNotify_PlayMontageNotifyWindow, property notify_name). A custom class gets the name
     in notify_name too when it declares that property (a Blueprint variable NotifyName);
     a class without it shows its class name, which is warned once. A notify limited to one
     wrestler is added to the sequence of that wrestler only. Running the script again first
     removes the ME_ tracks of the previous run; notify tracks made by hand are left alone.

NOTE: written against the Unreal Engine 5.x Python API and not executed by the editor's
author against your engine version.  If a call fails, the log line tells you which step.
"""
import json
import os

import unreal

# ----------------------------------------------------------------------------- settings
EXPORT_DIR = r"D:/crc_wav/NCWChampionships/Animations/_work/parterre/suites/checks_notifies/notifies/unreal/bundle"   # folder that holds the unzipped export bundle
DESTINATION = "/Game/Animations/MotionEditor"
# Skeleton asset per wrestler id ("A", "B").  Use the skeleton of your wrestler mesh.
SKELETONS = {
    "A": "/Game/Characters/Wrestler/SK_Wrestler_Skeleton",
    "B": "/Game/Characters/Wrestler/SK_Wrestler_Skeleton",
}
# -----------------------------------------------------------------------------


# ---- Motion Editor timing: begin --------------------------------------------------------------
# Generated from tools/unreal_import_wrestling.py of the Motion Editor repository (the same code runs there).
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


def import_animation(fbx_path, skeleton, fps=None):
    task = unreal.AssetImportTask()
    task.filename = fbx_path
    task.destination_path = DESTINATION
    task.automated = True
    task.replace_existing = True
    task.save = True
    ui = unreal.FbxImportUI()
    ui.import_mesh = False
    ui.import_as_skeletal = False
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
    paths = list(task.get_editor_property("imported_object_paths"))
    for p in paths:
        asset = unreal.load_asset(p)
        if isinstance(asset, unreal.AnimSequence):
            return asset
    return None


# ---- Motion Editor notifies: begin ------------------------------------------------------------
# Generated from tools/unreal_import_wrestling.py of the Motion Editor repository (the same code runs there).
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


def add_contacts(seq, contacts, fps):
    lib = unreal.AnimationLibrary
    track = "Contacts"
    try:
        if track in [str(n) for n in lib.get_animation_notify_track_names(seq)]:
            if hasattr(lib, "remove_animation_notify_events_by_track"):
                lib.remove_animation_notify_events_by_track(seq, track)   # a re-import does not duplicate them
        else:
            lib.add_animation_notify_track(seq, track)
    except Exception as exc:  # noqa: BLE001
        unreal.log_warning("Motion Editor: could not create the notify track: {}".format(exc))
        return
    length = lib.get_sequence_length(seq) if hasattr(lib, "get_sequence_length") else seq.get_play_length()
    for c in contacts:
        t0 = min(length, c["startFrame"] / float(fps))
        t1 = min(length, c["endFrame"] / float(fps))
        try:
            me_named_notify(seq, track, t0, "Contact_{}_Start".format(c["curveName"]))
            me_named_notify(seq, track, t1, "Contact_{}_End".format(c["curveName"]))
        except Exception as exc:  # noqa: BLE001
            unreal.log_warning("Motion Editor: notify for '{}' failed: {}".format(c["name"], exc))
        curve = "Contact_{}".format(c["curveName"])
        try:
            if not lib.does_curve_exist(seq, curve, unreal.RawCurveTrackTypes.RCT_FLOAT):
                lib.add_curve(seq, curve, unreal.RawCurveTrackTypes.RCT_FLOAT, False)
            eps = 1.0 / float(fps)
            times = [max(0.0, t0 - eps), t0, t1, min(length, t1 + eps)]
            values = [0.0, 1.0, 1.0, 0.0]
            lib.add_float_curve_keys(seq, curve, times, values)
        except Exception as exc:  # noqa: BLE001
            unreal.log_warning("Motion Editor: curve for '{}' failed: {}".format(c["name"], exc))


def add_markers(seq, meta):
    """Markers become sync markers on a "Markers" track (branch boundaries are prefixed
    with Branch_); every phase becomes a float curve that is 1 while the phase plays."""
    lib = unreal.AnimationLibrary
    track = "Markers"
    length = seq.get_play_length()
    clean = lambda s: "".join(ch if ch.isalnum() else "_" for ch in s).strip("_") or "Marker"
    try:
        if track not in [str(n) for n in lib.get_animation_notify_track_names(seq)]:
            lib.add_animation_notify_track(seq, track)
        for m in meta.get("markers", []):
            name = clean(m["name"])
            if m.get("kind") == "branch":
                name = "Branch_" + name
            lib.add_animation_sync_marker(seq, name, min(length, m["time"]), track)
    except Exception as exc:  # noqa: BLE001
        unreal.log_warning("Motion Editor: markers failed: {}".format(exc))
    phases = meta.get("phases", [])
    if len(phases) < 2:
        return
    eps = 1.0 / float(meta["fps"])
    for ph in phases:
        curve = "Phase_{}".format(clean(ph["name"]))
        try:
            if not lib.does_curve_exist(seq, curve, unreal.RawCurveTrackTypes.RCT_FLOAT):
                lib.add_curve(seq, curve, unreal.RawCurveTrackTypes.RCT_FLOAT, False)
            t0, t1 = min(length, ph["startTime"]), min(length, ph["endTime"])
            lib.add_float_curve_keys(seq, curve, [max(0.0, t0 - eps), t0, t1, min(length, t1 + eps)], [0.0, 1.0, 1.0, 0.0])
        except Exception as exc:  # noqa: BLE001
            unreal.log_warning("Motion Editor: phase curve '{}' failed: {}".format(curve, exc))


def main():
    meta_path = os.path.join(EXPORT_DIR, "motion_metadata.json")
    with open(meta_path, "r", encoding="utf-8") as fh:
        meta = json.load(fh)
    fps = meta["fps"]
    notifies = meta.get("notifies") or []
    if meta.get("notifiesFile") and os.path.exists(os.path.join(EXPORT_DIR, meta["notifiesFile"])):
        found = me_read_notifies(os.path.join(EXPORT_DIR, meta["notifiesFile"]))
        if found is not None:
            notifies = found
    for ch in meta["characters"]:
        fbx = os.path.join(EXPORT_DIR, ch["files"]["fbx"])
        if not os.path.exists(fbx):
            unreal.log_warning("Motion Editor: missing {}".format(fbx))
            continue
        skeleton = unreal.load_asset(SKELETONS.get(ch["id"], ""))
        if not skeleton:
            unreal.log_error("Motion Editor: skeleton for wrestler {} not found; edit SKELETONS.".format(ch["id"]))
            continue
        seq = import_animation(fbx, skeleton, meta["fps"])
        if not seq:
            unreal.log_error("Motion Editor: import failed for {}".format(fbx))
            continue
        seq.set_editor_property("enable_root_motion", bool(meta.get("rootMotion", True)))
        mine = [c for c in meta["contacts"] if c["character"] == ch["id"]]
        add_contacts(seq, mine, fps)
        add_markers(seq, meta)
        add_notifies(seq, notifies, ch["id"])
        unreal.EditorAssetLibrary.save_loaded_asset(seq)
        off = ch["startOffset"]["unreal"]
        unreal.log("Motion Editor: imported {} | start offset X={:.1f} Y={:.1f} Z={:.1f} yaw={:.1f}".format(
            seq.get_path_name(), off["location"][0], off["location"][1], off["location"][2], off["yaw"]))


main()
