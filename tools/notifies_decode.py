#!/usr/bin/env python3
"""
Reads, validates and prints the Anim Notifies that Motion Editor 1.2 exports.

    python3 tools/notifies_decode.py <file> [--json] [--char A] [--quiet]

<file> is one of
    <clip>.notifies.json   the sidecar of an export (format "motion-editor.notifies", DESIGN-1.2 section 6)
    motion_metadata.json   the metadata of an export; its "notifies" list is read
    <clip>_<wrestler>.fbx  an ASCII FBX written by the editor with "Embed editor data in FBX" on; the
                           notifies of the block "MotionEditor-Project" are read and the hash of the
                           curves is checked (the block describes the file only while the hash matches)

Options
    --json     print the normalised document as JSON instead of a table (for other tools)
    --char ID  keep only the notifies that apply to wrestler ID (those without "char" apply to all)
    --quiet    print nothing but errors

Exit code: 0 valid, 1 the file is not valid (errors are printed), 2 the file cannot be read.

Rules (times in seconds are authoritative; frames are informative):
    format "motion-editor.notifies", version 1 (a newer version is read with a warning)
    fps > 0, frames >= 1, length = (frames - 1) / fps
    every notify: a non-empty "name"; "type" "notify" (duration 0) or "state" (duration > 0);
    0 <= time <= length; time + duration <= length; "frame" within 0 .. frames - 1 and within one
    frame of time * fps; "durationFrames" a whole number, 0 for an instant notify, and
    frame + durationFrames <= frames - 1; a non-empty "track"; "class" empty or an Unreal class path
    (/Script/Module.Class or /Game/Path/Asset.Asset_C); "payload" a JSON object; "char" null or a
    wrestler id. Unknown keys are ignored.

The module can also be imported: load(path) -> document, validate(document) -> (errors, warnings),
fbx_block(text) -> (block, hash_ok).
"""
import base64
import json
import re
import sys

FORMAT = "motion-editor.notifies"
VERSION = 1
FBX_FORMAT = "motion-editor.fbx-project"
BEGIN = "; MotionEditor-Project-Begin v1 utf8-json-base64"
END = "; MotionEditor-Project-End"
CLASS_PATH = re.compile(r"^/(Script/[A-Za-z0-9_]+\.[A-Za-z0-9_]+|Game/[^\s.]+\.[A-Za-z0-9_]+_C)$")
EPS = 1e-4


def fnv1a64(data):
    """FNV-1a 64 of bytes, as 16 hex digits (the hash of the MotionEditor-Project block)."""
    h = 0xCBF29CE484222325
    for b in data:
        h = ((h ^ b) * 0x100000001B3) & 0xFFFFFFFFFFFFFFFF
    return "%016x" % h


def fbx_block(text):
    """The MotionEditor-Project block of an FBX text: (block, hash_ok), or (None, False) without a block.
    The hash covers the UTF-8 text from the line "Objects:" to the end of the file with LF line ends."""
    s = text.replace("\r\n", "\n").replace("\r", "\n")
    a = s.find(BEGIN + "\n")
    if a < 0:
        return None, False
    b = s.find("\n" + END, a)
    if b < 0:
        raise ValueError("the MotionEditor-Project block has no end line")
    lines = s[a + len(BEGIN) + 1:b].split("\n")
    if any(not re.match(r"^; [A-Za-z0-9+/=]*$", line) for line in lines):
        raise ValueError("the MotionEditor-Project block contains a line that is not base64")
    block = json.loads(base64.b64decode("".join(line[2:] for line in lines)).decode("utf-8"))
    if not isinstance(block, dict) or block.get("format") != FBX_FORMAT:
        raise ValueError("the block is not Motion Editor project data")
    at = s.find("\nObjects:")
    hash_ok = at >= 0 and (block.get("curves") or {}).get("hash") == "fnv1a64:" + fnv1a64(s[at + 1:].encode("utf-8"))
    return block, hash_ok


def from_block(block, hash_ok):
    """A sidecar document from the editor notifies of an FBX block (frames of the project).
    A notify that ends after the clip is limited to it as the editor's export does: a state keeps
    its type while some of it lies inside the clip; one that starts at the end becomes an instant
    notify on the last frame. Such entries are marked "clamped"."""
    clip = block.get("clip") or {}
    fps = float(clip.get("fps") or 30)
    frames = int(clip.get("length") or 0) + 1
    length = (frames - 1) / fps
    out = []
    for n in block.get("notifies") or []:
        f, dur = int(n.get("f") or 0), int(n.get("dur") or 0)
        t0 = min(length, f / fps)
        t1 = min(length, (f + dur) / fps)
        frame = min(frames - 1, f)
        state = dur > 0 and round(t1 - t0, 6) > 0
        entry = {"name": n.get("name") or "Notify", "type": "state" if state else "notify",
                 "time": round(t0, 6), "duration": round(t1 - t0, 6) if state else 0.0,
                 "frame": frame, "durationFrames": min(dur, frames - 1 - frame) if state else 0,
                 "sourceFrame": f, "sourceDurationFrames": dur, "track": n.get("track") or "Notifies",
                 "class": n.get("class") or "", "payload": n.get("payload") or {},
                 "char": n.get("char") if n.get("char") is not None else None}
        if f + max(dur, 0) > frames - 1:
            entry["clamped"] = True
        out.append(entry)
    char = block.get("character") or {}
    return {"format": FORMAT, "version": VERSION, "clip": clip.get("name") or "", "fps": fps, "frames": frames,
            "length": round(length, 6), "skeleton": char.get("skeleton") or "", "notifies": out,
            "source": {"kind": "fbx-block", "character": char.get("id"), "hashMatches": hash_ok}}


def load(path):
    """Reads a sidecar, a motion_metadata.json or an editor FBX and returns a sidecar document."""
    with open(path, "rb") as fh:
        raw = fh.read()
    if path.lower().endswith(".fbx"):
        if raw.startswith(b"Kaydara FBX Binary"):
            raise ValueError("binary FBX: only the ASCII FBX of the editor carries the block")
        block, ok = fbx_block(raw.decode("utf-8"))
        if block is None:
            raise ValueError("the FBX has no MotionEditor-Project block (exported with \"Embed editor data in FBX\" off, or saved by another program)")
        return from_block(block, ok)
    doc = json.loads(raw.decode("utf-8"))
    if isinstance(doc, dict) and doc.get("format") == FORMAT:
        return doc
    if isinstance(doc, dict) and isinstance(doc.get("notifies"), list) and "characters" in doc:
        fps = float(doc.get("fps") or 30)
        frames = int(doc.get("frameCount") or 1)
        return {"format": FORMAT, "version": VERSION, "clip": doc.get("clip") or "", "fps": fps, "frames": frames,
                "length": round((frames - 1) / fps, 6), "skeleton": ", ".join(sorted({c.get("skeletonSource") or "" for c in doc["characters"]})),
                "notifies": doc["notifies"], "source": {"kind": "motion_metadata.json"}}
    raise ValueError("not a notifies sidecar, a motion_metadata.json or an editor FBX")


def _num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and v == v and abs(v) != float("inf")


def validate(doc):
    """Checks a sidecar document. Returns (errors, warnings), two lists of strings."""
    errors, warnings = [], []
    if not isinstance(doc, dict):
        return ["the document is not a JSON object"], warnings
    if doc.get("format") != FORMAT:
        errors.append('"format" is not "%s"' % FORMAT)
    version = doc.get("version")
    if not _num(version):
        errors.append('"version" is missing')
    elif version > VERSION:
        warnings.append("version %s is newer than this decoder (%d); unknown fields are ignored" % (version, VERSION))
    fps, frames, length = doc.get("fps"), doc.get("frames"), doc.get("length")
    if not _num(fps) or fps <= 0:
        errors.append('"fps" must be a positive number')
        fps = None
    if not isinstance(frames, int) or frames < 1:
        errors.append('"frames" must be a whole number of at least 1')
        frames = None
    if fps and frames and _num(length) and abs(length - (frames - 1) / fps) > EPS:
        errors.append('"length" %.6f differs from (frames - 1) / fps = %.6f' % (length, (frames - 1) / fps))
    if not _num(length):
        errors.append('"length" must be a number of seconds')
        length = None
    notifies = doc.get("notifies")
    if not isinstance(notifies, list):
        errors.append('"notifies" must be a list')
        return errors, warnings
    for i, n in enumerate(notifies):
        where = "notify %d" % (i + 1)
        if not isinstance(n, dict):
            errors.append("%s is not an object" % where)
            continue
        name = n.get("name")
        if not isinstance(name, str) or not name.strip():
            errors.append("%s: \"name\" must be a non-empty string" % where)
        else:
            where = "notify %d (%s)" % (i + 1, name)
        kind, t, d = n.get("type"), n.get("time"), n.get("duration")
        if kind not in ("notify", "state"):
            errors.append('%s: "type" must be "notify" or "state"' % where)
        if not _num(t) or t < -EPS:
            errors.append('%s: "time" must be a number of seconds >= 0' % where)
            t = None
        if not _num(d) or d < -EPS:
            errors.append('%s: "duration" must be a number of seconds >= 0' % where)
            d = None
        if kind == "state" and d is not None and d <= 0:
            errors.append("%s: a notify state needs a duration > 0" % where)
        if kind == "notify" and d:
            errors.append("%s: an instant notify has duration 0" % where)
        if length is not None and t is not None:
            if t > length + EPS:
                errors.append("%s: time %.4f s is after the end of the clip (%.4f s)" % (where, t, length))
            elif d is not None and t + d > length + EPS:
                errors.append("%s: ends at %.4f s, after the end of the clip (%.4f s)" % (where, t + d, length))
        frame = n.get("frame")
        if frame is not None:
            if not isinstance(frame, int) or (frames is not None and not 0 <= frame <= frames - 1):
                errors.append('%s: "frame" %r is not a frame of the clip' % (where, frame))
            elif fps and t is not None and abs(frame - t * fps) > 1 + EPS:
                warnings.append("%s: frame %d does not match time %.4f s at %g fps" % (where, frame, t, fps))
        span = n.get("durationFrames")
        if span is not None:
            if not isinstance(span, int) or isinstance(span, bool) or span < 0:
                errors.append('%s: "durationFrames" must be a whole number >= 0' % where)
            elif kind == "notify" and span:
                errors.append('%s: an instant notify has "durationFrames" 0' % where)
            elif isinstance(frame, int) and frames is not None and 0 <= frame <= frames - 1 and frame + span > frames - 1:
                errors.append('%s: "durationFrames" %d from frame %d ends after the last frame %d' % (where, span, frame, frames - 1))
        track = n.get("track")
        if not isinstance(track, str) or not track.strip():
            errors.append('%s: "track" must be a non-empty string' % where)
        cls = n.get("class", "")
        if cls is None:
            cls = ""
        if not isinstance(cls, str):
            errors.append('%s: "class" must be a string' % where)
        elif cls and not CLASS_PATH.match(cls):
            warnings.append("%s: class %r does not look like /Script/Module.Class or /Game/Path/Asset.Asset_C" % (where, cls))
        if not isinstance(n.get("payload", {}), dict):
            errors.append('%s: "payload" must be a JSON object' % where)
        char = n.get("char")
        if char is not None and not isinstance(char, str):
            errors.append('%s: "char" must be a wrestler id or null' % where)
    return errors, warnings


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    as_json, quiet = "--json" in argv, "--quiet" in argv
    char = None
    if "--char" in argv:
        k = argv.index("--char")
        char = argv[k + 1] if k + 1 < len(argv) else None
        args = [a for a in args if a != char]
    if len(args) != 1:
        print(__doc__.strip().split("\n\n")[1], file=sys.stderr)
        return 2
    try:
        doc = load(args[0])
    except (OSError, ValueError) as exc:
        print("error: %s: %s" % (args[0], exc), file=sys.stderr)
        return 2
    errors, warnings = validate(doc)
    src = doc.get("source") or {}
    if src.get("kind") == "fbx-block" and not src.get("hashMatches"):
        warnings.append("the curves of the FBX were changed after the export; the block may no longer describe the animation")
    if char is not None:
        doc = dict(doc, notifies=[n for n in doc.get("notifies") or [] if isinstance(n, dict) and n.get("char") in (None, char)])
    if as_json:
        print(json.dumps(doc, indent=2, ensure_ascii=False))
    elif not quiet:
        print("%s  %s  %g fps  %d frames  %.4f s  skeleton %s" % (args[0], doc.get("clip", ""), doc.get("fps") or 0, doc.get("frames") or 0, doc.get("length") or 0, doc.get("skeleton") or "-"))
        print("%9s %9s  %-6s %-14s %-24s %-5s %s" % ("time s", "dur s", "type", "track", "name", "char", "class"))
        for n in doc.get("notifies") or []:
            if not isinstance(n, dict):
                continue
            print("%9.4f %9.4f  %-6s %-14s %-24s %-5s %s" % (n.get("time") or 0, n.get("duration") or 0, n.get("type", "?"), n.get("track", ""), n.get("name", ""), n.get("char") or "all", n.get("class") or "(named notify)"))
        print("%d notifies, %d errors, %d warnings" % (len(doc.get("notifies") or []), len(errors), len(warnings)))
    for w in warnings:
        if not quiet:
            print("warning: " + w, file=sys.stderr)
    for e in errors:
        print("error: " + e, file=sys.stderr)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
