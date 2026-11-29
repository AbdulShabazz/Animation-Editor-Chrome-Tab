/* =====================================================================================
   Motion Editor 1.2: Unreal Anim Notifies (design section 6)
   -------------------------------------------------------------------------------------
   A notify is a named event on the timeline that Unreal Engine fires while the animation
   plays: an instant "Anim Notify" (duration 0) or an "Anim Notify State" (a span with a
   duration). Notifies live in project.notifies, so undo, autosave, Save/Open and the tabs
   cover them; the foundation (editor/ext/core-1.2.js) sanitises them and carries them
   through library clips, Quick Load, Insert, retime, mirror and Clone.

     Notify = { id, f, dur (frames; 0 = instant, > 0 = state), name, track ("Notifies"),
                class ("" = named notify, or an Unreal class path), payload (free JSON),
                color, char? (wrestler id; absent = every wrestler) }

   This file adds
     - the NOTIFIES rows of the timeline (one row per notify track, under the ruler):
       a diamond flag for an instant notify, a bar for a state; drag to move, drag the
       end of a bar to change the duration, double-click to rename or to add;
     - the shortcuts N (notify at the playhead) and Shift+N (notify state of 10 frames);
       with the notify rows in focus also Delete, Ctrl+C and Ctrl+V;
     - the section ANIM NOTIFIES of the Markers & Notifies tab (tab 7);
     - copy and paste through the clipboard that all tabs of the editor share;
     - the rule that a notify state lies inside the clip (fitState), also after a change of the
       frame rate or the conversion of a clip of another frame rate (EXT12.scaleTime and
       EXT12.convertExtras are wrapped: rounding never turns a state into an instant notify);
     - the export, which never changes the animation data: "notifies" in
       motion_metadata.json, the per-clip sidecar <clip>.notifies.json (bundle, single-file
       button, folder export, api.exportClip().files; written only when the clip has notifies,
       as tools/me.mjs does) and GLB animations[0].extras;
     - EXT12.notifies (used by editor/ext/fbx-roundtrip.js and the patched core) and
       functions on the automation API (window.__editor.api).

   Times in the exported files are seconds computed from the source frames of the project;
   frame numbers are given at the export step as well as in source frames.

   The short names read from `core` are the minified identifiers of the 1.0 bundle
   (INTERNALS in editor-src/build.mjs and editor-src/patches/50-notifies.mjs). Functions
   are called through `core` at call time, because other extensions may wrap them.
   ===================================================================================== */
(() => {
  const core = MotionEditor.internals;
  const { T, $n, dn, Rn, Hi } = core;
  const app = T, exportOpts = $n, RULER_H = dn, LABEL_W = Rn, ROW_H = Hi;
  const live = name => (...a) => core[name](...a);
  const listen = live("Ue"), commit = live("$e"), toast = live("at"), el = live("I"), btn = live("Ie"), icon = live("Ut"),
    section = live("zt"), numField = live("Sn"), selectBox = live("tn"), saveFile = live("xi"), setFrame = live("Gt"),
    newId = live("Na"), clipBaseName = live("Gi"), fileNameFor = live("po"), ensureBake = live("mo");

  const DEFAULT_TRACK = "Notifies", DEFAULT_COLOR = "#f59e0b", STATE_FRAMES = 10;
  const SIDECAR_FORMAT = "motion-editor.notifies", SIDECAR_VERSION = 1;
  const CLIPBOARD = "motion-editor.clipboard.v1";            // the clipboard of ext-1.1; notifies use the entry "notifies"
  // A plain JSON object (not an array, an Error or another class instance).
  const isObj = v => !!v && typeof v === "object" && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
  const clone = v => JSON.parse(JSON.stringify(v));
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const notifiesN = n => `${n} ${n === 1 ? "notify" : "notifies"}`;
  const report = (what, err) => console.error(`Motion Editor notifies: ${what}`, err);

  // ---- data ----------------------------------------------------------------------------------
  const all = () => (Array.isArray(app.project.notifies) ? app.project.notifies : (app.project.notifies = []));
  const byId = id => all().find(n => n.id === id) || null;
  const byFrame = (a, b) => a.f - b.f || (a.id < b.id ? -1 : 1);
  const sortList = () => all().sort(byFrame);
  // The notifies in frame order without changing the project (Quick Load, Insert and undo can leave the
  // stored list in another order; the panel, the rows, the clipboard and the export read this copy).
  const sorted = () => all().slice().sort(byFrame);
  const charName = id => { const c = app.project.chars.find(x => x.id === id); return c ? c.name : id; };
  // Track names in display order: the default track first, then by name.
  function trackNames() {
    const names = new Set(all().map(n => n.track || DEFAULT_TRACK));
    const rest = [...names].filter(n => n !== DEFAULT_TRACK).sort((a, b) => a.localeCompare(b));
    return names.has(DEFAULT_TRACK) || !rest.length ? [DEFAULT_TRACK, ...rest] : rest;
  }

  let selected = null;                  // id of the selected notify (state of this tab, not project data)
  let laneFocus = false;                // true while the last pointer press took a notify on a notify row
  const changed = () => { EXT12.emit("notifies"); };

  // A notify state lies inside the clip: it lasts at least one frame and ends on the last frame at the
  // latest (Unreal has no notify state of length 0, and the sidecar validator refuses one). `keep`
  // names what stays when the state does not fit: "start" shortens the state so that it ends on the
  // last frame (when it starts before it), "duration" moves the start back. Instant notifies are left alone.
  function fitState(n, length, keep = "duration") {
    if (!(n.dur > 0)) return n;
    n.dur = Math.max(1, Math.round(n.dur));
    if (n.f + n.dur <= length) return n;
    if (keep === "start" && n.f < length) n.dur = length - n.f;
    else { n.dur = Math.min(n.dur, Math.max(1, length)); n.f = Math.max(0, length - n.dur); }
    return n;
  }

  // A valid notify from loose input; values outside the clip are brought inside, and a notify state is
  // shortened so that it ends on the last frame at the latest (dur 0 when it starts on the last frame).
  function make(input = {}) {
    const p = app.project, f = clamp(Math.round(Number.isFinite(input.f) ? input.f : app.frame), 0, p.length);
    const dur = Number.isFinite(input.dur) && input.dur > 0 ? Math.min(Math.max(1, Math.round(input.dur)), p.length - f) : 0;
    const n = {
      id: newId("ntf"), f, dur,
      name: String(input.name || (dur ? "NotifyState" : "Notify")),
      track: String(input.track || DEFAULT_TRACK),
      class: typeof input.class === "string" ? input.class.trim() : "",
      payload: isObj(input.payload) ? clone(input.payload) : {},
      color: typeof input.color === "string" ? input.color : DEFAULT_COLOR,
    };
    if (input.char !== undefined && input.char !== null && p.chars.some(c => c.id === input.char)) n.char = input.char;
    return n;
  }
  // A name that no other notify of the project uses: "Notify", "Notify 2", ...
  function freeName(base) {
    const names = new Set(all().map(n => n.name));
    if (!names.has(base)) return base;
    for (let i = 2; ; i++) if (!names.has(`${base} ${i}`)) return `${base} ${i}`;
  }

  // Adds a notify (one undo step). Without a name the next free default name is used. A notify state
  // that would end after the clip is shortened to end on the last frame; one that would start on the
  // last frame has no room, so nothing is added (warning toast) and the result is null.
  function add(input = {}, { doCommit = true, select = true } = {}) {
    const n = make({ ...input, name: input.name || freeName(input.dur > 0 ? "NotifyState" : "Notify") });
    if (input.dur > 0 && !(n.dur > 0)) {
      toast(`A notify state needs at least one frame after its start; frame ${n.f} is the last frame of the clip. Move the playhead back or lengthen the clip.`, "warn");
      return null;
    }
    all().push(n); sortList();
    if (select) selected = n.id;
    if (doCommit) { commit("notifies"); changed(); }
    return n;
  }
  // Changes fields of a notify (one undo step). Unknown fields are ignored; values are validated. A new
  // frame or duration keeps a notify state inside the clip: a new duration ends on the last frame at
  // the latest, a new start keeps the duration and stops where the state ends on the last frame.
  function update(id, patch = {}, { doCommit = true } = {}) {
    const n = byId(id), p = app.project;
    if (!n) return null;
    const newF = patch.f !== undefined && Number.isFinite(patch.f), newDur = patch.dur !== undefined && Number.isFinite(patch.dur);
    if (newF) n.f = clamp(Math.round(patch.f), 0, p.length);
    if (newDur) n.dur = patch.dur > 0 ? Math.max(1, Math.round(patch.dur)) : 0;
    if (newF || newDur) {
      const f1 = n.f, d1 = n.dur;
      fitState(n, p.length, newDur && !newF ? "start" : "duration");
      if (n.f !== f1 || n.dur !== d1) toast(`“${n.name}” ${n.f !== f1 ? `starts at frame ${n.f}` : `lasts ${plural(n.dur, "frame")}`} so that it ends on the last frame of the clip (${p.length}).`);
    }
    if (patch.name !== undefined && String(patch.name).trim()) n.name = String(patch.name).trim();
    if (patch.track !== undefined) n.track = String(patch.track).trim() || DEFAULT_TRACK;
    if (patch.class !== undefined) n.class = String(patch.class || "").trim();
    if (patch.payload !== undefined && isObj(patch.payload)) n.payload = clone(patch.payload);
    if (patch.color !== undefined && typeof patch.color === "string") n.color = patch.color;
    if (patch.char !== undefined) { if (patch.char && p.chars.some(c => c.id === patch.char)) n.char = patch.char; else delete n.char; }
    sortList();
    if (doCommit) { commit("notifies"); changed(); }
    return n;
  }
  function remove(id, { doCommit = true } = {}) {
    const i = all().findIndex(n => n.id === id);
    if (i < 0) return false;
    all().splice(i, 1);
    if (selected === id) selected = null;
    if (doCommit) { commit("notifies"); changed(); }
    return true;
  }
  function select(id) {
    selected = id && byId(id) ? id : null;
    if (selected && EXT12.selectionOwner !== "notifies") EXT12.claimSelection("notifies");   // Delete acts on it, not on other selections
    redraw(); refreshSection(true);
  }

  // ---- clipboard shared by every tab (design 6: Copy notifies / Paste / Paste at playhead) -----------
  const shared = EXT12.sharedStore(CLIPBOARD, { label: "shared clipboard" });
  const readClip = () => { const c = shared.get(); return isObj(c) ? c : {}; };
  function copy({ selectedOnly = false } = {}) {
    const items = sorted().filter(n => !selectedOnly || n.id === selected).map(({ id, ...rest }) => clone(rest));
    if (!items.length) { toast(selectedOnly ? "Select a notify first." : "This timeline has no notifies.", "warn"); return 0; }
    const c = readClip();
    c.notifies = { items, at: Date.now(), tab: (window.__editor.api || {}).tab || "", clip: app.project.name, fps: app.project.fps, length: app.project.length };
    if (shared.set(c)) toast(`${notifiesN(items.length)} copied (all tabs)`);
    refreshSection(true);
    return items.length;
  }
  // Pastes the copied notifies on their own frames, or so that the first one lands on the playhead.
  // Frames follow the frame rate of this timeline; the timeline grows when a notify ends after it.
  function paste({ atPlayhead = false } = {}) {
    const c = readClip().notifies, p = app.project;
    if (!c || !Array.isArray(c.items) || !c.items.length) { toast("No notifies on the shared clipboard.", "warn"); return 0; }
    const ratio = p.fps / (c.fps || p.fps), first = Math.min(...c.items.map(n => Math.round(n.f * ratio)));
    const shift = atPlayhead ? Math.round(app.frame) - first : 0;
    let count = 0, last = null;
    for (const src of c.items) {
      const f = Math.round(src.f * ratio) + shift, dur = src.dur > 0 ? Math.max(1, Math.round(src.dur * ratio)) : 0;
      if (f < 0) continue;
      if (f + dur > p.length) p.length = f + dur;
      const n = add({ ...src, f, dur, name: src.name }, { doCommit: false, select: false });
      if (n) { last = n; count++; }
    }
    if (!count) { toast("The copied notifies would start before frame 0 here.", "warn"); return 0; }
    selected = last.id;
    commit("notifies"); changed();
    toast(`${notifiesN(count)} pasted from “${c.clip}”`);
    return count;
  }

  // ---- mirror ------------------------------------------------------------------------------------
  // The foundation swaps left/right words in the names of notifies (EXT12.mirrorExtras, called by the
  // whole-clip mirror of ext-1.1); the name of the notify track follows, so "FootPlant_L" on the track
  // "Left foot" becomes "FootPlant_R" on "Right foot".
  const mirrorExtras0 = EXT12.mirrorExtras;
  EXT12.mirrorExtras = function (q, swapWords = s => s) {
    const out = mirrorExtras0.call(this, q, swapWords);
    for (const n of (q && q.notifies) || []) if (typeof n.track === "string") n.track = swapWords(n.track);
    return out;
  };

  // ---- retime -----------------------------------------------------------------------------------------
  // The foundation scales notify frames and durations with Math.round when the frame rate changes
  // (EXT12.scaleTime: Clip timing, editor/ext/timing.js) and when a clip of another frame rate is
  // loaded or inserted (EXT12.convertExtras: Quick Load, Open Copy, Insert). Rounding alone turns a
  // short notify state into an instant notify (1 frame at 60 fps is 0.4 frames at 24 fps) and can let
  // a state that ended on the last frame end one frame after the clip. Both are corrected here with
  // the rule of fitState: a state stays a state of at least one frame, and a state that ended inside
  // the clip still does.
  //   keepState(n, length): n was a state before the conversion; `length` is the new length of the clip
  //   when the state ended inside it, Infinity otherwise (a state that already ended after the clip stays so).
  const keepState = (n, length) => { n.dur = Math.max(1, Math.round(n.dur || 0)); fitState(n, length); };
  const scaleTime0 = EXT12.scaleTime;
  EXT12.scaleTime = function (project, v) {
    const states = ((project && project.notifies) || []).filter(n => isObj(n) && n.dur > 0).map(n => [n, n.f + n.dur <= project.length]);
    const length = Math.round(project.length * v);            // the length the core sets right after this call
    const out = scaleTime0.call(this, project, v);
    for (const [n, inside] of states) keepState(n, inside ? length : Infinity);
    if (states.length) project.notifies.sort(byFrame);
    return out;
  };
  // The converted notifies are new objects in another order, so each state of the clip carries a mark
  // through the conversion: whether it ended inside the clip. cleanNotify of the foundation keeps
  // unknown fields; the mark is removed before the notifies reach a project.
  const STATE_MARK = "__motionEditorStateInside";
  const convertExtras0 = EXT12.convertExtras;
  EXT12.convertExtras = function (clip, t, conv) {
    const states = isObj(clip) && Array.isArray(clip.notifies) && clip.notifies.some(n => isObj(n) && n.dur > 0);
    const marked = states ? { ...clip, notifies: clip.notifies.map(n => (isObj(n) && n.dur > 0 ? { ...n, [STATE_MARK]: n.f + n.dur <= clip.length } : n)) } : clip;
    const out = convertExtras0.call(this, marked, t, conv);
    if (!states || !out || !Array.isArray(out.notifies)) return out;
    const length = Math.max(1, Math.round(clip.length * t));   // the length of the converted clip (as the core's qw)
    for (const n of out.notifies) {
      if (!(STATE_MARK in n)) continue;
      const inside = n[STATE_MARK] === true;
      delete n[STATE_MARK];
      keepState(n, inside ? length : Infinity);
    }
    out.notifies.sort(byFrame);
    return out;
  };

  // ---- export (design 6) -------------------------------------------------------------------------
  const round6 = v => +(+v).toFixed(6);
  // The notifies of the project as written to the metadata and the sidecar. `step` is the bake step
  // (1 or 2): "frame" and "durationFrames" count baked frames, "sourceFrame" and
  // "sourceDurationFrames" count frames of the project. Times are seconds from the source frames,
  // limited to the length of the exported clip (a notify can lie after the last baked frame when the
  // length is odd and every second frame is baked, or when the clip was shortened after the notify
  // was placed); such an entry is marked "clamped". A clamped state keeps its type while some of it
  // lies inside the clip ("duration" and "durationFrames" end on the last baked frame); a state
  // that starts on or after the end of the clip has no duration left and is written as an instant
  // notify at the end (type "notify"; sourceDurationFrames keeps the duration of the project), so
  // every entry is valid for Unreal and for tools/notifies_decode.py.
  function exportEntries(step = 1, charId) {
    const p = app.project, fps = p.fps || 60, frames = Math.floor(p.length / step) + 1, end = (frames - 1) * step / fps;
    return sorted().filter(n => charId === undefined || n.char === undefined || n.char === charId).map(n => {
      const t0 = Math.min(end, n.f / fps), t1 = Math.min(end, (n.f + (n.dur || 0)) / fps), duration = round6(Math.max(0, t1 - t0));
      const state = n.dur > 0 && duration > 0, frame = Math.min(frames - 1, Math.round(n.f / step));
      const entry = {
        id: n.id, name: n.name, type: state ? "state" : "notify",
        time: round6(t0), duration: state ? duration : 0,
        frame,
        durationFrames: state ? Math.min(Math.max(1, Math.round(n.dur / step)), frames - 1 - frame) : 0,
        sourceFrame: n.f, sourceDurationFrames: n.dur || 0,
        track: n.track || DEFAULT_TRACK, class: n.class || "", payload: isObj(n.payload) ? clone(n.payload) : {},
        char: n.char === undefined ? null : n.char, color: n.color || DEFAULT_COLOR,
      };
      if (n.f / fps > end + 1e-9 || (n.f + (n.dur || 0)) / fps > end + 1e-9) entry.clamped = true;
      return entry;
    });
  }
  const sidecarName = () => `${clipBaseName()}.notifies.json`;
  // The sidecar document <clip>.notifies.json (schema: DESIGN-1.2.md section 6, plus fields that let a
  // tool work without the metadata: generator, take, sourceFps, step, characters, tracks).
  //   baked     a bake (frame rate and frame count of the export), or nothing for the project as it is
  //   charId    limits the list to the notifies of one wrestler (used for the FBX and GLB of a wrestler)
  function sidecar(baked, charId) {
    const p = app.project, step = baked ? baked.step : 1, fps = baked ? baked.fps : p.fps / step;
    const frames = baked ? baked.count : Math.floor(p.length / step) + 1;
    const sources = app.rigs.map(r => (r && r.source) || "builtin"), entries = exportEntries(step, charId);
    return {
      format: SIDECAR_FORMAT, version: SIDECAR_VERSION, generator: `Motion Editor ${MotionEditor.version}`,
      clip: p.name, take: p.take || "", file: sidecarName(),
      fps, sourceFps: p.fps, step, frames, length: round6((frames - 1) / fps),
      skeleton: [...new Set(sources)].join(", "),
      characters: p.chars.map((c, i) => ({ id: c.id, name: c.name, skeleton: sources[i], fbx: fileNameFor(i, "fbx") })),
      tracks: [...new Set(entries.map(e => e.track))],
      notifies: entries,
    };
  }
  const sidecarText = (baked, charId) => JSON.stringify(sidecar(baked, charId), null, 2);

  // One rule for every export path (bundle, FBX ZIP, folder export, api.exportClip, tools/me.mjs): the
  // sidecar <clip>.notifies.json is written only when the clip has notifies. motion_metadata.json always
  // carries "notifies" (an empty list without them); "notifiesFile" names the sidecar, or is null.
  const hasSidecar = () => all().length > 0;
  // motion_metadata.json: "notifies" and the name of the sidecar file.
  const metadata0 = core.nc;
  core.nc = function (baked) {
    const meta = metadata0(baked);
    meta.notifies = exportEntries(baked ? baked.step : 1);
    meta.notifiesFile = hasSidecar() ? sidecarName() : null;
    return meta;
  };
  // The export bundle (ZIP, FBX ZIP, folder export): the sidecar follows contacts.csv.
  const bundle0 = core.Uu;
  core.Uu = async function (onProgress, options) {
    const out = await (options === undefined ? bundle0(onProgress) : bundle0(onProgress, options));
    if (!hasSidecar()) return out;
    const at = out.files.findIndex(f => f.name === "contacts.csv");
    out.files.splice(at < 0 ? out.files.length : at + 1, 0, { name: sidecarName(), data: sidecarText(app.baked) });
    return out;
  };
  // GLB: the notifies of the wrestler become animations[0].extras (called by the patched GLB writer).
  function glbUserData(clip, baked, ci) {
    const c = app.project.chars[ci], doc = sidecar(baked, c && c.id);
    if (doc.notifies.length) clip.userData = { ...(clip.userData || {}), motionEditorNotifies: doc };
  }
  async function downloadSidecar() {
    if (!hasSidecar()) { toast("The clip has no notifies, so there is no sidecar to write", "warn"); return; }
    const baked = await ensureBake(() => {});
    saveFile(sidecarName(), sidecarText(baked), "application/json");
    toast(`${sidecarName()}: ${notifiesN(all().length)}`);
  }

  // ---- timeline rows (design 6) --------------------------------------------------------------------
  const FLAG_FONT = "600 10.5px Inter, system-ui, sans-serif";
  const END_GRIP = 5;                   // px on either side of the end of a bar that take the duration drag
  let drag = null;                      // { id, part: "body" | "end", f0, dur0, x0, moved }
  const redraw = () => EXT12.timelineLanes.redraw();
  const short = (g, text, room) => {
    if (room < 14) return "";
    if (g.measureText(text).width <= room) return text;
    let s = text;
    while (s.length > 1 && g.measureText(s + "…").width > room) s = s.slice(0, -1);
    return s.length > 1 ? s + "…" : "";
  };
  const rowNotifies = row => sorted().filter(n => (n.track || DEFAULT_TRACK) === row.track);
  // Horizontal extent of a notify on the row, in px: [x0, x1] is the bar (x1 = x0 for an instant notify)
  // and `right` includes the name written after an instant notify.
  function extent(tl, n) {
    const x0 = tl.x(n.f), x1 = tl.x(n.f + (n.dur || 0));
    if (n.dur > 0) return { x0, x1, right: x1 };
    tl.ctx.font = FLAG_FONT;
    return { x0, x1, right: x0 + 9 + Math.min(120, tl.ctx.measureText(n.name).width) + 4 };
  }
  // The notify under the pointer and the part that was hit. Later notifies lie on top.
  function hitNotify(h) {
    const list = rowNotifies(h.row);
    for (let i = list.length - 1; i >= 0; i--) {
      const n = list[i], e = extent(h.tl, n);
      if (n.dur > 0) {
        if (h.x >= e.x0 - 3 && h.x <= e.x1 + END_GRIP) return { n, part: Math.abs(h.x - e.x1) <= END_GRIP && h.x > e.x0 + 2 ? "end" : "body" };
      } else if (h.x >= e.x0 - 7 && h.x <= e.right) return { n, part: "body" };
    }
    return null;
  }
  // `room`: px available for the name of an instant notify (up to the next notify of the row).
  function drawNotify(g, tl, n, geom, room = 124) {
    const e = extent(tl, n), sel = n.id === selected, color = n.color || DEFAULT_COLOR, mid = geom.mid;
    const who = n.char !== undefined ? app.project.chars.find(c => c.id === n.char) : null;
    g.font = FLAG_FONT; g.textBaseline = "middle";
    if (n.dur > 0) {
      const w = Math.max(3, e.x1 - e.x0);
      g.fillStyle = color + (sel ? "aa" : "66"); g.fillRect(e.x0, mid - 7, w, 14);
      g.strokeStyle = sel ? "#ffffff" : color; g.lineWidth = sel ? 1.5 : 1; g.strokeRect(e.x0 + .5, mid - 6.5, w - 1, 13);
      g.fillStyle = color; g.fillRect(e.x0, mid - 7, 3, 14);                       // start edge
      g.fillRect(e.x1 - 2, mid - 4, 2, 8);                                          // end grip
      if (who) { g.fillStyle = who.color; g.fillRect(e.x0 + 3, mid - 7, Math.max(0, w - 3), 2); }
      const text = short(g, n.name, w - 12);
      if (text) { g.fillStyle = "#f3f5f8"; g.fillText(text, e.x0 + 7, mid + .5); }
    } else {
      g.beginPath(); g.moveTo(e.x0, mid - 6.5); g.lineTo(e.x0 + 6.5, mid); g.lineTo(e.x0, mid + 6.5); g.lineTo(e.x0 - 6.5, mid); g.closePath();
      g.fillStyle = color; g.fill();
      g.strokeStyle = sel ? "#ffffff" : "#14171c"; g.lineWidth = sel ? 1.5 : 1; g.stroke();
      if (who) { g.fillStyle = who.color; g.beginPath(); g.arc(e.x0, mid, 2.2, 0, 7); g.fill(); }
      g.fillStyle = sel ? "#ffffff" : color; g.fillText(short(g, n.name, Math.min(124, room)), e.x0 + 9, mid + .5);
    }
  }
  EXT12.timelineLanes.add({
    id: "notifies", order: -20,
    // The rows are shown when the project has notifies and on the Markers & Notifies tab.
    rows() {
      if (!all().length && app.tab !== "markers") return [];
      return trackNames().map(track => ({ at: "top", key: `notifies:${track}`, label: track, track }));
    },
    draw(g, row, geom) {
      g.fillStyle = "rgba(245,158,11,.05)"; g.fillRect(geom.left, geom.y, geom.right - geom.left, geom.h);
      // States first, then instant notifies on top; the name of an instant notify ends before the next
      // notify of the row, so names never run into each other or into a bar.
      const list = rowNotifies(row), tl = geom.tl;
      for (const n of list) if (n.dur > 0) drawNotify(g, tl, n, geom);
      list.forEach((n, i) => {
        if (n.dur > 0) return;
        const next = list.slice(i + 1).find(m => m.f > n.f || (m.f === n.f && m.dur > 0));
        const room = next ? tl.x(next.f) - (tl.x(n.f) + 9) - (next.dur > 0 ? 4 : 10) : 124;
        drawNotify(g, tl, n, geom, room);
      });
    },
    drawLabel(g, row, geom) {
      g.fillStyle = "#1a1e25"; g.fillRect(0, geom.y, LABEL_W, geom.h);
      g.fillStyle = DEFAULT_COLOR;
      g.beginPath(); g.moveTo(48, geom.mid - 5); g.lineTo(53, geom.mid); g.lineTo(48, geom.mid + 5); g.lineTo(43, geom.mid); g.closePath(); g.fill();
      g.font = "12px Inter, system-ui, sans-serif"; g.textBaseline = "middle"; g.fillStyle = "#e3c58f";
      g.fillText(short(g, row.track, 96), 62, geom.mid + 1);
      g.font = "10px Inter, system-ui, sans-serif"; g.fillStyle = "#7d8794";
      const tag = "NOTIFY"; g.fillText(tag, LABEL_W - g.measureText(tag).width - 8, geom.mid + 1);
    },
    cursor(e, h) {
      if (h.inLabel) return null;
      const hit = hitNotify(h);
      return hit ? (hit.part === "end" ? "ew-resize" : "pointer") : null;
    },
    down(e, h) {
      if (e.button !== 0) return false;
      const hit = h.inLabel ? null : hitNotify(h);
      // Only a press that takes a notify gives the rows the keyboard focus (Ctrl+C / Ctrl+V, Delete,
      // Escape); a press on the label or on an empty part of a row is a scrub of the base timeline,
      // after which its shortcuts apply.
      laneFocus = !!hit;
      if (!hit) { if (selected && !h.inLabel) { selected = null; redraw(); refreshSection(true); } return false; }   // the base timeline scrubs
      selected = hit.n.id;
      drag = { id: hit.n.id, part: hit.part, f0: hit.n.f, dur0: hit.n.dur || 0, x0: h.x, moved: false };
      redraw(); refreshSection(true);
      return true;
    },
    move(e, h) {
      const n = drag && byId(drag.id);
      if (!n) return;
      const df = Math.round((h.x - drag.x0) / h.tl.ppf), length = app.project.length;
      if (drag.part === "end") {
        const dur = clamp(drag.dur0 + df, 1, Math.max(1, length - n.f));
        if (dur !== n.dur) { n.dur = dur; drag.moved = true; redraw(); }
      } else {
        const f = clamp(drag.f0 + df, 0, Math.max(0, length - (n.dur || 0)));
        if (f !== n.f) { n.f = f; drag.moved = true; redraw(); }
      }
    },
    up() {
      const d = drag;
      drag = null;
      if (!d) return;
      if (d.moved) { sortList(); commit("notifies"); changed(); }       // one undo step per drag
      else setFrame(d.f0);
    },
    cancel() {
      const d = drag, n = d && byId(d.id);
      drag = null;
      if (n) { n.f = d.f0; n.dur = d.dur0; sortList(); }
      redraw();
    },
    dblclick(e, h) {
      if (h.inLabel) return false;
      const hit = hitNotify(h);
      if (hit) {
        const name = prompt("Notify name", hit.n.name);
        if (name && name.trim() && name.trim() !== hit.n.name) update(hit.n.id, { name });
      } else add({ f: clamp(h.frame, 0, app.project.length), track: h.row.track });
      return true;
    },
  });

  // ---- sections added to panels that the core or ext-1.1 rebuild --------------------------------------
  // The Markers and the Bake & Export panels are emptied and rebuilt by their owners on every
  // project event. addPanelSection keeps one more section in such a panel: whenever the panel has
  // been rebuilt, build() is called and its node is placed after the section titled `after` (or at
  // the end). build may return the node of the previous call to keep fields and focus.
  //   EXT12.notifies.addPanelSection(".p-bake", "my-id", () => node, { after: "EXPORT FOR UNREAL" })
  const panelSections = [];             // { selector, id, build, after, node }
  const sectionTitle = sec => { const s = sec.querySelector(":scope > .sec-head span"); return s ? s.textContent : ""; };
  function placeSections(panel) {
    const body = panel.querySelector(":scope > .insp-body");
    if (!body) return;
    for (const s of panelSections) {
      if (!panel.matches(s.selector)) continue;
      let node = null;
      try { node = s.build(panel); } catch (err) { report(`the panel section "${s.id}" could not be built`, err); }
      if (s.node && s.node !== node && s.node.parentNode) s.node.remove();
      s.node = node || null;
      if (!node) continue;
      const anchor = s.after ? [...body.querySelectorAll(":scope > .sec")].find(sec => sec !== node && sectionTitle(sec) === s.after) : null;
      if (anchor) { if (anchor.nextSibling !== node) anchor.after(node); }
      else if (node.parentNode !== body) body.append(node);
    }
  }
  const watched = new Map();            // panel element -> scroll position of its body
  function watchPanel(selector) {
    const panel = document.querySelector(selector);
    if (!panel || watched.has(panel)) return;
    watched.set(panel, 0);
    // The body of a panel is a new element after every rebuild; its scroll position is carried over.
    panel.addEventListener("scroll", e => { if (e.target.classList && e.target.classList.contains("insp-body")) watched.set(panel, e.target.scrollTop); }, true);
    new MutationObserver(() => {
      const body = panel.querySelector(":scope > .insp-body");
      placeSections(panel);
      if (body && watched.get(panel) && body.scrollTop !== watched.get(panel)) body.scrollTop = watched.get(panel);
    }).observe(panel, { childList: true });
    placeSections(panel);
  }
  let started = false;
  function addPanelSection(selector, id, build, { after = null } = {}) {
    const i = panelSections.findIndex(s => s.id === id), entry = { selector, id, build, after, node: null };
    if (i >= 0) { if (panelSections[i].node) panelSections[i].node.remove(); panelSections[i] = entry; } else panelSections.push(entry);
    if (started) { watchPanel(selector); const panel = document.querySelector(selector); if (panel) placeSections(panel); }
  }

  // ---- the section ANIM NOTIFIES of the Markers & Notifies tab -------------------------------------
  const CSS = `
.p-markers .ntf .contact-head .num { flex: none; }
.p-markers .ntf.sel { border-color: var(--accent2); }
.p-markers .ntf .swatch { width: 12px; height: 12px; flex: none; border: 1px solid rgba(255,255,255,.25); cursor: pointer; padding: 0; background: none; }
.p-markers .ntf .swatch.inst { transform: rotate(45deg); border-radius: 2px; }
.p-markers .ntf .swatch.state { width: 16px; border-radius: 3px; }
.p-markers .ntf .unit { color: var(--mute); font-size: 11px; flex: none; margin-left: -3px; }
.p-markers .ntf textarea.code { width: 100%; height: 92px; min-height: 52px; resize: vertical; font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: #12151a; color: #dfe5ec; border: 1px solid var(--line2); border-radius: 5px; padding: 5px 7px; box-sizing: border-box; }
.p-markers .ntf textarea.code.bad, .p-markers .ntf input.text.bad { border-color: #f87171; }
.p-markers .ntf .kv input.text { width: 100%; box-sizing: border-box; }
.p-markers .ntf .ntf-warn, .p-bake .ntf-warn { color: #fbbf24; }
.p-markers .ntf input[type=color] { width: 34px; height: 24px; padding: 0; border: 1px solid var(--line2); border-radius: 4px; background: #12151a; cursor: pointer; }
`;
  let sectionEl = null, dirty = true, fieldEdit = false;
  const stopKeys = e => e.stopPropagation();
  // A committed change of one field: the section keeps its nodes, so the next field keeps the focus.
  const editField = (id, patch) => { fieldEdit = true; try { update(id, patch); } finally { fieldEdit = false; } };
  // A notify that ends after the last frame (the clip was shortened, or the data came from a file):
  // the export limits it to the clip (see exportEntries).
  const pastEnd = n => n.f + (n.dur || 0) > app.project.length;
  const pastEndNote = n => (n.dur > 0 && n.f < app.project.length ? "ends after the clip; exported up to the last frame"
    : n.dur > 0 ? "starts at or after the end of the clip; exported as an instant notify on the last frame" : "lies after the end of the clip; exported on the last frame");
  const fpsNote = n => {
    const fps = app.project.fps || 60, t = (n.f / fps).toFixed(3);
    return n.dur > 0 ? `${t} s for ${(n.dur / fps).toFixed(3)} s` : `${t} s`;
  };

  function notifyCard(n) {
    const p = app.project, sel = n.id === selected, state = n.dur > 0;
    const name = el("input.text", { value: n.name, title: "Name of the notify", onchange: () => { if (name.value.trim()) editField(n.id, { name: name.value }); else name.value = n.name; redraw(); }, onkeydown: stopKeys });
    const color = el("input", { type: "color", value: /^#[0-9a-f]{6}$/i.test(n.color || "") ? n.color : DEFAULT_COLOR, title: "Colour on the timeline", onchange: () => update(n.id, { color: color.value }) });
    const head = el("div.contact-head", null,
      el("button.swatch." + (state ? "state" : "inst"), { style: { background: n.color || DEFAULT_COLOR }, title: state ? "Notify state (has a duration)" : "Instant notify", onclick: e => { e.stopPropagation(); select(n.id); } }),
      name,
      numField({ value: n.f, min: 0, max: p.length, step: 1, width: 56, onCommit: v => update(n.id, { f: v }) }),
      numField({ value: n.dur || 0, min: 0, max: Math.max(0, p.length - n.f), step: 1, width: 52, onCommit: v => update(n.id, { dur: v }) }),
      el("span.unit", { title: "Duration in frames; 0 = instant notify" }, "f"),
      btn("", () => setFrame(n.f), { icon: "right", cls: "icononly", title: "Go to this notify" }),
      btn("", () => remove(n.id), { icon: "trash", cls: "icononly", title: "Delete notify" }));
    const card = el("div.contact.ntf" + (sel ? ".sel" : ""), { "data-notify": n.id, onclick: () => { if (selected !== n.id) select(n.id); } }, head);
    if (!sel) {
      card.append(el("div.contact-sum", null, `${state ? "State" : "Notify"} · ${fpsNote(n)} · track “${n.track || DEFAULT_TRACK}”${n.char !== undefined ? " · " + charName(n.char) : ""}${n.class ? " · " + n.class.split(/[./]/).pop() : ""}`));
      if (pastEnd(n)) card.append(el("div.contact-sum.ntf-warn", null, pastEndNote(n)));
      return card;
    }
    const tracksId = "ntf-tracks";
    const track = el("input.text", { value: n.track || DEFAULT_TRACK, list: tracksId, title: "Notify track in Unreal (created as ME_<name>)", onchange: () => editField(n.id, { track: track.value }), onkeydown: stopKeys });
    const cls = el("input.text", { value: n.class || "", placeholder: "/Game/Notifies/BP_AN_Footstep.BP_AN_Footstep_C", spellcheck: false,
      title: "Unreal class path of the notify. Empty = a named notify (a generic class that carries the name).",
      onchange: () => {
        const v = cls.value.trim(), ok = !v || /^\/[A-Za-z0-9_]+\/[^\s.]+\.[A-Za-z0-9_]+$/.test(v);
        cls.classList.toggle("bad", !ok);
        if (!ok) toast("A class path looks like /Script/Module.ClassName or /Game/Folder/BP_Name.BP_Name_C. The text is kept as typed.", "warn");
        editField(n.id, { class: v });
      }, onkeydown: stopKeys });
    const payload = el("textarea.code", { spellcheck: false, rows: 4, title: "Free JSON object, exported verbatim. The key \"properties\" is applied to the notify object in Unreal.",
      onchange: () => {
        let v = null;
        try { v = JSON.parse(payload.value.trim() || "{}"); } catch (err) { v = err; }
        if (v instanceof Error || !isObj(v)) {
          payload.classList.add("bad");
          toast(v instanceof Error ? `The payload is not valid JSON: ${v.message}` : "The payload must be a JSON object: { … }", "error");
          return;
        }
        payload.classList.remove("bad");
        editField(n.id, { payload: v });
      }, onkeydown: stopKeys });
    payload.value = JSON.stringify(isObj(n.payload) ? n.payload : {}, null, 2);
    card.append(el("div.contact-body", null,
      el("div.kvrow", null,
        el("div.kv", null, el("label", null, "Notify track"), track),
        el("div.kv", null, el("label", null, "Wrestler"), selectBox([["", "All wrestlers"], ...p.chars.map(c => [c.id, c.name])], n.char === undefined ? "" : n.char, v => update(n.id, { char: v || null }), { title: "Limits the notify to the animation of one wrestler" })),
        el("div.kv", { style: { flex: "0 0 auto" } }, el("label", null, "Colour"), color)),
      el("div.kv", null, el("label", null, "Unreal class path (empty = named notify)"), cls),
      el("div.kv", null, el("label", null, "Payload (JSON object)"), payload),
      el("div.note", null, `${state ? "Anim Notify State" : "Anim Notify"} at ${fpsNote(n)}.`),
      pastEnd(n) ? el("div.note.ntf-warn", null, `This notify ${pastEndNote(n)}.`) : null));
    return card;
  }

  function buildSection() {
    const list = sorted(), c = readClip().notifies;
    const hasClip = !!(c && Array.isArray(c.items) && c.items.length);
    const rows = list.length ? list.map(notifyCard)
      : [el("div.note", null, "No notifies yet. A notify is an event that Unreal fires while the animation plays; give it a duration to make it a notify state.")];
    const node = section("ANIM NOTIFIES", [
      el("div.btnrow", null,
        btn("Notify", () => add({}), { icon: "plus", cls: "grow", title: "Add an instant notify at the playhead (N)" }),
        btn("Notify state", () => add({ dur: STATE_FRAMES }), { icon: "plus", cls: "accent-o grow", title: `Add a notify state of ${STATE_FRAMES} frames at the playhead (Shift+N)` })),
      rows,
      el("datalist", { id: "ntf-tracks" }, trackNames().map(t => el("option", { value: t }))),
      el("div.btnrow", null,
        btn("Copy notifies", () => copy(), { icon: "copy", cls: "mini grow", title: "Copy every notify of this timeline to the clipboard shared by all tabs" }),
        btn("Copy selected", () => copy({ selectedOnly: true }), { cls: "mini grow", title: "Ctrl+C while the notify rows of the timeline have the focus" }),
        btn("Paste", () => paste(), { cls: "mini grow", title: "Paste the copied notifies on their original frames" }),
        btn("Paste at playhead", () => paste({ atPlayhead: true }), { cls: "mini grow", title: "Paste so that the first copied notify lands on the playhead (Ctrl+V on the notify rows)" })),
      el("div.kvline", null, el("span", null, "Clipboard"), el("b", null, hasClip ? `${notifiesN(c.items.length)} · “${c.clip}”` : "empty")),
      el("div.note", null, "Exported without touching the animation: motion_metadata.json, the sidecar <clip>.notifies.json and the FBX comment block. The Unreal import scripts create them on notify tracks named ME_<track>."),
    ]);
    node.classList.add("ntf-sec");
    return node;
  }
  // Builds the section anew when the notifies changed; `force` rebuilds it in place (selection, clipboard).
  function refreshSection(force = false) {
    if (force) dirty = true;
    const panel = document.querySelector(".p-markers");
    if (!panel || app.tab !== "markers") return;
    placeSections(panel);
    const hint = panel.querySelector(":scope > .insp-head .hint"), title = panel.querySelector(":scope > .insp-head b");
    if (title) title.textContent = "Markers & Notifies";
    if (hint && !/notif/.test(hint.textContent)) hint.textContent += ` · ${notifiesN(all().length)}`;
  }
  addPanelSection(".p-markers", "notifies", () => {
    if (app.tab !== "markers") return sectionEl;
    if (dirty || !sectionEl) {
      const open = sectionEl ? !sectionEl.classList.contains("closed") : true;
      sectionEl = buildSection();
      sectionEl.classList.toggle("closed", !open);
      dirty = false;
    }
    return sectionEl;
  }, { after: "FRAME MARKERS" });

  // ---- keyboard --------------------------------------------------------------------------------------
  // Ctrl+V on the notify rows pastes notifies when the shared clipboard holds some and the last copy
  // was not one of keys (the entry "keys" of ext-1.1, written by Ctrl+C on the base timeline); otherwise
  // the base paste of keys runs.
  function notifiesOnTop() {
    const c = readClip(), n = c.notifies, k = c.keys;
    if (!n || !Array.isArray(n.items) || !n.items.length) return false;
    return !(k && Array.isArray(k.items) && k.items.length && (k.at || 0) > (n.at || 0));
  }
  function onKey(e) {
    if (EXT12.isTypingTarget(e)) return;
    const mod = e.ctrlKey || e.metaKey, key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (laneFocus && mod && !e.altKey && (key === "c" || key === "v")) {
      // The base build binds Ctrl+C / Ctrl+V to the selected keys; on the notify rows they act on notifies.
      if (key === "c" && !selected) return;
      if (key === "v" && !notifiesOnTop()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (key === "c") copy({ selectedOnly: true }); else paste({ atPlayhead: true });
      return;
    }
    if (mod || e.altKey) return;
    if (key === "n") {
      // Shift is tested instead of the letter case, so Caps Lock does not swap the two commands.
      // A held key adds one notify, not one per auto-repeat.
      e.preventDefault();
      if (e.repeat) return;
      const n = add(e.shiftKey ? { dur: STATE_FRAMES } : {});
      if (n) toast(n.dur ? `Notify state added at frame ${n.f} (${plural(n.dur, "frame")}${n.dur < STATE_FRAMES ? ", up to the last frame" : ""})` : `Notify added at frame ${n.f}`);
    } else if ((key === "Delete" || key === "Backspace") && laneFocus && selected && !app.selKeys.length) {
      e.preventDefault(); e.stopImmediatePropagation();                // the base would delete the selected keys
      remove(selected);
    } else if (key === "Escape" && selected && laneFocus) { selected = null; redraw(); refreshSection(true); }
  }

  // ---- start-up ----------------------------------------------------------------------------------------
  function init() {
    started = true;
    document.head.append(el("style", null, CSS));
    for (const s of new Set(panelSections.map(x => x.selector))) watchPanel(s);
    listen("project", () => {
      if (selected && !byId(selected)) selected = null;                // undo, redo, another clip: the id is gone
      if (!fieldEdit) dirty = true;
      refreshSection();
    });
    listen("tab", () => { dirty = true; refreshSection(); });
    // A selection made elsewhere (base keys, track keys, a contact, a key of another lane) drops the
    // notify selection, so Delete never removes something other than what was selected last.
    EXT12.on("selection-owner", owner => { if (owner !== "notifies" && selected) { selected = null; laneFocus = false; redraw(); refreshSection(true); } });
    shared.on(() => refreshSection(true));
    // The capture phase comes before the key handlers of the base build (window and timeline canvas).
    window.addEventListener("keydown", onKey, true);
    // Any press outside the notify rows ends their keyboard focus (the lane sets it again on its own rows).
    window.addEventListener("pointerdown", () => { laneFocus = false; }, true);

    // No transport button: the transport bar is already wider than the window (Key, Key pose and Length
    // are cut off at 1680 px since 1.1). N, Shift+N, a double-click on the notify rows and the panel add notifies.

    const sidecarButton = () => btn("Notifies JSON", () => downloadSidecar().catch(err => { report("the sidecar could not be written", err); toast(`Export failed: ${err.message}`, "error"); }),
      { icon: "download", cls: "mini grow", title: "The sidecar <clip>.notifies.json: names, times in seconds, durations, tracks, class paths and payloads of the Anim Notifies" });
    addPanelSection(".p-bake", "notifies-export", panel => {
      if (app.tab !== "bake") return null;
      // The single-file buttons of EXPORT FOR UNREAL gain the sidecar, next to "Project file".
      const row = [...panel.querySelectorAll(".btnrow")].find(r => [...r.children].some(b => b.textContent === "Project file"));
      if (row && !row.querySelector("[data-ntf-sidecar]")) { const b = sidecarButton(); b.dataset.ntfSidecar = "1"; row.insertBefore(b, row.lastElementChild); }
      const n = all().length, tracks = trackNames(), late = all().filter(pastEnd).length;
      return section("ANIM NOTIFIES", [
        el("div.kvline", null, el("span", null, "In this clip"), el("b", null, n ? `${notifiesN(n)} on ${plural(tracks.length, "track")} (${tracks.join(", ")})` : "none")),
        late ? el("div.note.ntf-warn", null, `${notifiesN(late)} ${late === 1 ? "ends" : "end"} after the last frame and ${late === 1 ? "is" : "are"} limited to the clip in the export (see the Markers & Notifies tab).`) : null,
        el("div.btnrow", null,
          btn("Edit notifies", () => core.ku("markers"), { icon: "pin", cls: "mini grow", title: "Open the Markers & Notifies tab (7)" })),
        el("div.note", null, "Exported without changing the animation: motion_metadata.json (\"notifies\"), the sidecar <clip>.notifies.json (only when the clip has notifies) in the bundle, the FBX ZIP and the folder export, the editor data of the FBX and the GLB (animations[0].extras). unreal_import_animations.py creates them as Anim Notifies and Notify States on tracks named ME_<track>."),
      ], { open: n > 0 });
    }, { after: "EXPORT FOR UNREAL" });

    // Automation API (tools/me.mjs and the checks).
    const api = window.__editor.api;
    Object.assign(api, {
      notifies: () => clone(all()),
      addNotify: input => clone(add(input || {})),
      updateNotify: (id, patch) => { const n = update(id, patch || {}); return n ? clone(n) : null; },
      removeNotify: id => remove(id),
      copyNotifies: opts => copy(opts), pasteNotifies: opts => paste(opts),
      notifiesDoc: (step = exportOpts.step) => sidecar(app.baked && app.baked.step === step && core.sm() ? app.baked : { step, fps: app.project.fps / step, count: Math.floor(app.project.length / step) + 1 }),
    });
    // api.exportClip().files gains the sidecar when the clip has notifies; meta.notifiesFile names it.
    const exportClip0 = api.exportClip;
    api.exportClip = async function (options) {
      const out = await exportClip0(options);
      if (hasSidecar()) out.files[sidecarName()] = sidecarText(app.baked);
      return out;
    };
    window.__editor.notifies = EXT12.notifies;
    redraw(); refreshSection(true);
  }

  EXT12.notifies = {
    DEFAULT_TRACK, STATE_FRAMES, SIDECAR_FORMAT, SIDECAR_VERSION,
    list: () => all(), byId, add, update, remove, select, get selected() { return selected; },
    copy, paste, trackNames,
    exportEntries, sidecar, sidecarText, sidecarName, glbUserData, downloadSidecar,
    addPanelSection,
  };

  MotionEditor.register("1.2 notifies: Unreal Anim Notifies on the timeline, sidecar export", init);
})();
