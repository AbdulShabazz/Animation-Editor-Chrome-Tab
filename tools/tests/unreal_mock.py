"""
A stand-in for the module `unreal` of Unreal Engine, for tools/tests/checks_notifies.mjs and
tools/tests/checks_timing.mjs.

It implements the calls that the two Motion Editor import scripts make (asset import, AnimationLibrary,
notify classes) and records them, so the import step can be run and checked without an engine:

    MOCK_LOG=<file.json> python3 run.py   # run.py puts this folder on sys.path and runs a script

At exit the file <MOCK_LOG> receives {"calls": [...], "assets": {path: sequence state}, "warnings": [...]}.
Each sequence state lists its notify tracks with their events (kind, time, duration, class, properties).

Behaviour that follows the engine as Epic's Python API pages describe it (not verified against an engine):
- add_animation_notify_event / add_animation_notify_state_event return the new notify object, or None when
  the track does not exist; an abstract class (AnimNotify, AnimNotifyState) is refused and recorded under
  "abstract" so the checks can prove that it is never passed;
- remove_animation_notify_events_by_track returns the number removed;
- imported sequences are kept per asset path for the life of the process, so a second run of a script in
  the same process sees the notifies of the first run (re-import);
- the length and frame rate of an imported sequence are read from TimeSpanStop and CustomFrameRate of the
  ASCII FBX; with use_default_sample_rate off and custom_sample_rate above 0 the sequence has that rate.
  Each import records "import_options" with these two options as the script set them, and "import_skeleton"
  with the path of the skeleton it was given;
- a re-import keeps the sync markers and the float curves of the sequence (Unreal keeps custom curves unless the
  import options delete them), so a script has to clear what it writes again;
- EditorAssetLibrary.does_asset_exist takes a package path (/Game/Folder/Name) or an object path; delete_asset and
  delete_directory remove the assets from the mock, as the engine removes them from the project;
- load_asset returns a Skeleton for a path that contains "Skeleton", a SkeletalMesh (with its skeleton) for an
  asset named SKM_<name>, and None for anything else that was not imported.
"""
import atexit
import json
import os
import re

CALLS = []
WARNINGS = []
ASSETS = {}


def _rec(*args):
    CALLS.append([a if isinstance(a, (str, int, float, bool, type(None), list, dict)) else repr(a) for a in args])


def _dump():
    path = os.environ.get("MOCK_LOG")
    if not path:
        return
    state = {}
    for p, a in ASSETS.items():
        if isinstance(a, AnimSequence):
            state[p] = {"length": a.length, "rate": a.rate, "props": a.props, "sync": a.sync, "curves": sorted(a.curves),
                        "curve_keys": {k: len(v) for k, v in a.curves.items()},
                        "tracks": {t: [dict(e, props=e["obj"].props, obj=None) for e in ev] for t, ev in a.tracks.items()}}
    with open(path, "w", encoding="utf-8") as fh:
        json.dump({"calls": CALLS, "assets": state, "warnings": WARNINGS}, fh, indent=1, default=repr)


atexit.register(_dump)


def log(msg):
    _rec("log", str(msg))


def log_warning(msg):
    WARNINGS.append(str(msg))
    _rec("log_warning", str(msg))


def log_error(msg):
    WARNINGS.append("ERROR " + str(msg))
    _rec("log_error", str(msg))


# ---- classes ---------------------------------------------------------------------------------------------------
class Class:
    """An unreal.Class (what load_class returns).

    props   the editor properties of its instances: None accepts every name (the engine classes of the
            mock); a set makes get_editor_property and set_editor_property raise for any other name,
            as Unreal does ("Failed to find property")."""

    def __init__(self, name, parent=None, abstract=False, props=None):
        self._name, self._parent, self.abstract, self.props = name, parent, abstract, props

    def get_name(self):
        return self._name

    def __repr__(self):
        return "Class(%s)" % self._name


class Object:
    _class = Class("Object")

    @classmethod
    def static_class(cls):
        return cls._class


class AnimNotify(Object):
    _class = Class("AnimNotify", Object._class, abstract=True)


class AnimNotifyState(Object):
    _class = Class("AnimNotifyState", Object._class, abstract=True)


class AnimNotify_PlayMontageNotify(AnimNotify):
    _class = Class("AnimNotify_PlayMontageNotify", AnimNotify._class)


class AnimNotify_PlayMontageNotifyWindow(AnimNotifyState):
    _class = Class("AnimNotify_PlayMontageNotifyWindow", AnimNotifyState._class)


CLASSES = {
    "/Script/Engine.AnimNotify": AnimNotify._class,
    "/Script/Engine.AnimNotifyState": AnimNotifyState._class,
    "/Script/AnimGraphRuntime.AnimNotify_PlayMontageNotify": AnimNotify_PlayMontageNotify._class,
    "/Script/AnimGraphRuntime.AnimNotify_PlayMontageNotifyWindow": AnimNotify_PlayMontageNotifyWindow._class,
    # Blueprint notifies: BP_AN_Impact_C declares a variable NotifyName (notify_name in Python),
    # BP_ANS_Window_C does not.
    "/Game/Notifies/BP_AN_Impact.BP_AN_Impact_C": Class("BP_AN_Impact_C", AnimNotify._class, props={"notify_name", "strength"}),
    "/Game/Notifies/BP_ANS_Window.BP_ANS_Window_C": Class("BP_ANS_Window_C", AnimNotifyState._class, props={"grip"}),
    "/Script/Engine.StaticMesh": Class("StaticMesh", Object._class),
    # The Blueprint notify classes of the game with their variables (tools/notify_classes.mjs). Only BP_AN_Outcome
    # declares NotifyName; the mock knows a variable by the name the Blueprint gives it.
    "/Game/Anim/Notifies/BP_AN_Outcome.BP_AN_Outcome_C": Class("BP_AN_Outcome_C", AnimNotify._class, props={"Series", "Entry", "Result", "Winner", "WinnerRole", "Next", "EndsOn", "Technique", "NotifyName"}),
    "/Game/Anim/Notifies/BP_AN_TurnPair.BP_AN_TurnPair_C": Class("BP_AN_TurnPair_C", AnimNotify._class, props={"Yaw", "Pivot", "EndsOn"}),
    "/Game/Anim/Notifies/BP_AN_Event.BP_AN_Event_C": Class("BP_AN_Event_C", AnimNotify._class, props={"Label"}),
    "/Game/Anim/Notifies/BP_ANS_Window.BP_ANS_Window_C": Class("BP_ANS_Window_C", AnimNotifyState._class, props={"Wrestler", "Kind", "Closes", "Next", "Technique"}),
    "/Game/Anim/Notifies/BP_ANS_Count.BP_ANS_Count_C": Class("BP_ANS_Count_C", AnimNotifyState._class, props={"Count", "Bottom", "Scored"}),
    "/Game/Anim/Notifies/BP_ANS_Cue.BP_ANS_Cue_C": Class("BP_ANS_Cue_C", AnimNotifyState._class, props={"TagName"}),
    "/Game/Anim/Notifies/BP_ANS_Phase.BP_ANS_Phase_C": Class("BP_ANS_Phase_C", AnimNotifyState._class, props={"Phase"}),
}


def _as_class(cls):
    if isinstance(cls, Class):
        return cls
    if isinstance(cls, type) and issubclass(cls, Object):
        return cls._class
    return None


def load_class(outer, path):
    _rec("load_class", path)
    return CLASSES.get(path)


class MathLibrary:
    @staticmethod
    def class_is_child_of(test, parent):
        c = _as_class(test)
        while c is not None:
            if c is parent:
                return True
            c = c._parent
        return False


class _Notify:
    def __init__(self, cls):
        self.cls, self.props = cls, {}

    def _check(self, key):
        known = getattr(self.cls, "props", None)
        if known is not None and key not in known:
            raise Exception("Failed to find property '%s' on '%s'" % (key, self.cls.get_name()))

    def set_editor_property(self, key, value):
        _rec("notify.set_editor_property", key, value)
        self._check(key)
        self.props[key] = value

    def get_editor_property(self, key):
        self._check(key)
        return self.props.get(key)


# ---- assets ----------------------------------------------------------------------------------------------------
class Skeleton(Object):
    def __init__(self, path):
        self.path = path


class SkeletalMesh(Object):
    def __init__(self, path):
        self.path, self.skeleton = path, Skeleton(path + "_Skeleton")


class AnimSequence(Object):
    def __init__(self, path, length, rate=30.0):
        self.path, self.length, self.rate, self.props, self.tracks, self.sync, self.curves = path, length, rate, {}, {}, [], {}

    def get_play_length(self):
        return self.length

    def set_editor_property(self, key, value):
        self.props[key] = value

    def get_path_name(self):
        return self.path


class _Props:
    def __init__(self):
        self.props = {}

    def set_editor_property(self, key, value):
        self.props[key] = value

    def get_editor_property(self, key):
        return self.props.get(key)


class AssetImportTask(_Props):
    def __init__(self):
        super().__init__()
        self.filename = self.destination_path = self.destination_name = ""
        self.automated = self.replace_existing = self.save = False
        self.options = None


class FbxImportUI(_Props):
    def __init__(self):
        super().__init__()
        self.anim_sequence_import_data = _Props()


class FBXImportType:
    FBXIT_ANIMATION = "FBXIT_ANIMATION"


class FBXAnimationLengthImportType:
    FBXALIT_EXPORTED_TIME = "FBXALIT_EXPORTED_TIME"


class RawCurveTrackTypes:
    RCT_FLOAT = "RCT_FLOAT"


def _fbx_timing(path):
    """(length in seconds, frame rate) of an ASCII FBX, from TimeSpanStop and CustomFrameRate."""
    with open(path, "r", encoding="utf-8") as fh:
        text = fh.read()
    stop = re.search(r'"TimeSpanStop", "KTime", "Time", "",(\d+)', text)
    rate = re.search(r'"CustomFrameRate", "double", "Number", "",([0-9.]+)', text)
    return (int(stop.group(1)) / 46186158000.0 if stop else 1.0), (float(rate.group(1)) if rate else 30.0)


class _AssetTools:
    def import_asset_tasks(self, tasks):
        for t in tasks:
            name = t.destination_name or os.path.splitext(os.path.basename(t.filename))[0]
            path = "%s/%s.%s" % (t.destination_path, name, name)
            _rec("import", os.path.basename(t.filename), path)
            # The sample-rate options of the import (Unreal samples at custom_sample_rate when
            # use_default_sample_rate is off and the rate is above 0).
            data = getattr(t.options, "anim_sequence_import_data", None)
            opts = dict(data.props) if isinstance(data, _Props) else {}
            sample = {k: opts[k] for k in ("use_default_sample_rate", "custom_sample_rate") if k in opts}
            _rec("import_options", os.path.basename(t.filename), sample)
            _rec("import_skeleton", os.path.basename(t.filename), getattr(getattr(t.options, "skeleton", None), "path", None))
            length, rate = _fbx_timing(t.filename)
            if sample.get("use_default_sample_rate") is False and (sample.get("custom_sample_rate") or 0) > 0:
                rate = float(sample["custom_sample_rate"])
            seq = ASSETS.get(path)
            if not isinstance(seq, AnimSequence):          # a re-import keeps the asset and its notifies
                seq = ASSETS[path] = AnimSequence(path, length, rate)
            else:
                seq.length, seq.rate = length, rate
            t.props["imported_object_paths"] = [path]


class AssetToolsHelpers:
    @staticmethod
    def get_asset_tools():
        return _AssetTools()


def load_asset(path):
    if path in ASSETS:
        return ASSETS[path]
    if "Skeleton" in path:
        return ASSETS.setdefault(path, Skeleton(path))
    if path.rsplit("/", 1)[-1].startswith("SKM_"):
        return ASSETS.setdefault(path, SkeletalMesh(path))
    return None


def _object_path(path):
    """/Game/Folder/Name -> /Game/Folder/Name.Name (the key of ASSETS); an object path stays."""
    name = path.rsplit("/", 1)[-1]
    return path if "." in name else path + "." + name


class EditorAssetLibrary:
    @staticmethod
    def save_loaded_asset(asset):
        _rec("save", getattr(asset, "path", repr(asset)))
        return True

    @staticmethod
    def does_asset_exist(path):
        return isinstance(ASSETS.get(_object_path(path)), AnimSequence)

    @staticmethod
    def does_directory_exist(path):
        return any(isinstance(a, AnimSequence) and p.startswith(path.rstrip("/") + "/") for p, a in ASSETS.items())

    @staticmethod
    def delete_asset(path):
        _rec("delete_asset", path)
        return ASSETS.pop(_object_path(path), None) is not None

    @staticmethod
    def delete_directory(path):
        _rec("delete_directory", path)
        for p in [p for p, a in ASSETS.items() if isinstance(a, AnimSequence) and p.startswith(path.rstrip("/") + "/")]:
            del ASSETS[p]
        return True

    @staticmethod
    def load_blueprint_class(path):
        _rec("load_blueprint_class", path)
        return None


class SystemLibrary:
    @staticmethod
    def execute_console_command(world, command):
        _rec("console", command)


class AnimationLibrary:
    @staticmethod
    def get_animation_notify_track_names(seq):
        return list(seq.tracks)

    @staticmethod
    def add_animation_notify_track(seq, name, color=None):
        _rec("add_track", name)
        seq.tracks.setdefault(name, [])

    @staticmethod
    def remove_animation_notify_events_by_track(seq, name):
        n = len(seq.tracks.get(name, []))
        _rec("remove_events_by_track", name, n)
        if name in seq.tracks:
            seq.tracks[name] = []
        return n

    @staticmethod
    def remove_animation_notify_track(seq, name):
        _rec("remove_track", name)
        seq.tracks.pop(name, None)

    @staticmethod
    def _add(kind, seq, track, time, duration, cls):
        c = _as_class(cls)
        if track not in seq.tracks:
            _rec("refused_no_track", kind, track)
            return None
        if c is None or c.abstract:
            _rec("abstract", kind, c.get_name() if c else repr(cls))
            return None
        obj = _Notify(c)
        seq.tracks[track].append({"kind": kind, "time": round(time, 6), "duration": round(duration, 6), "class": c.get_name(), "obj": obj})
        _rec(kind, track, round(time, 6), round(duration, 6), c.get_name())
        return obj

    @staticmethod
    def add_animation_notify_event(seq, track, time, cls):
        return AnimationLibrary._add("notify", seq, track, time, 0.0, cls)

    @staticmethod
    def add_animation_notify_state_event(seq, track, time, duration, cls):
        return AnimationLibrary._add("state", seq, track, time, duration, cls)

    @staticmethod
    def get_sequence_length(seq):
        return seq.length

    @staticmethod
    def get_num_frames(seq):
        return int(round(seq.length * seq.rate))

    @staticmethod
    def add_animation_sync_marker(seq, name, time, track):
        _rec("sync_marker", name, round(time, 6), track)
        seq.sync.append([name, round(time, 6), track])

    @staticmethod
    def remove_animation_sync_markers_by_track(seq, track):
        n = len([m for m in seq.sync if m[2] == track])
        _rec("remove_sync_markers_by_track", track, n)
        seq.sync[:] = [m for m in seq.sync if m[2] != track]
        return n

    @staticmethod
    def get_animation_curve_names(seq, kind):
        return list(seq.curves)

    @staticmethod
    def remove_curve(seq, name, remove_name_from_skeleton=False):
        _rec("remove_curve", name)
        seq.curves.pop(name, None)

    @staticmethod
    def does_curve_exist(seq, name, kind):
        return name in seq.curves

    @staticmethod
    def add_curve(seq, name, kind, meta):
        seq.curves[name] = []

    @staticmethod
    def add_float_curve_keys(seq, name, times, values):
        seq.curves.setdefault(name, []).extend(zip(times, values))
