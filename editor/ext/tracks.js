/* =====================================================================================
   Motion Editor 1.2: animation tracks and pose operations (DESIGN-1.2 section 3)
   -------------------------------------------------------------------------------------
   Builds on the foundation (editor/ext/core-1.2.js, global EXT12), which stores tracks
   in project.tracks and composites them for the solver. This file adds:

     Tab 8 "Tracks"       track list per wrestler (add, rename, duplicate, delete, reorder,
                          enable, mute, solo, lock, mode, weight and its keyable curve,
                          colour, target picker), the active layer, the pose selection, the
                          shared pose clipboard and the pose operations.
     Timeline             a TRACKS lane under the rows of each wrestler: one row per track
                          with its key diamonds, an own key selection (never T.selKeys),
                          click / Shift+click / box selection, drag to move, and a range
                          selection (Alt+drag; Alt+click sets the selection cursor).
     Active layer         while a track is active for a wrestler, the gizmo, the inspector
                          rows (stock and FK), the key buttons, K, Shift+K and the pose
                          library write the channels the track targets into the track:
                            override track   stores the value itself
                            additive track   stores value - composite without this track
                          Other channels still edit the base. Each edit is one history step.
     Pose operations      Copy, Clone, Cut, Delete, Merge, Overlay / Blend, Paste as new
                          track; the clipboard is shared by every tab of the editor
                          (localStorage "motion-editor.poseclip.v1") and is converted to
                          the frame rate and rig scale of the receiving timeline.
     Automation API       window.__editor.api.tracks (used by tools/tests/checks_tracks.mjs).

   Every operation changes T.project and commits once, so undo, redo, autosave, Save and
   the clip library cover the tracks. UI state (active layer, key selection, pose
   selection, paste options) is per tab and not saved in the project.

   Values of the layers (definitions used throughout this file)
     W(f)        composite of a channel without the track in question (EXT12.compositeOf
                 with { without }): the base and every other acting track.
     own(f)      the track's own value: its channel, or the neutral value where the track
                 has no channel (override: W(f), so the composite does not change;
                 additive: 0).
     layer(f)    the value the user sees and edits in the layer: override own(f), additive
                 W(f) + own(f). It equals the composite when the track is the last one and
                 has the weight 1. Weights are not divided out (as designed): with a weight
                 below 1 an edit moves the composite by weight times the change.

   Tracks made from the pose clipboard (Clone, Paste as new track, Overlay)
     The spline of the editor takes the tangent of a key from its neighbour keys, so a copy of
     the keys inside a range evaluates like the source only together with the keys next to the
     range. Such a track therefore holds:
       span          the copied range on the target timeline, [tc0, tc1]; its weight curve
                     ("track.weight") is 0 before and after the span ("gate", step edges);
       pose keys     the source keys inside the range, shown on the TRACKS lane;
       context keys  up to two source keys on each side outside the range, marked ctx: 1. They
                     only shape the spline inside the span: they are not drawn on the lane, not
                     selectable, not counted, move only when the whole track moves, and are
                     dropped wherever the weight curve would let them act.
     With "Limit pasted tracks to the span" off there is no gate and no context keys: the track
     holds the pose keys plus keys on the range ends, so it holds the end values outside the span.

   Short names read from `core` are minified identifiers of the 1.0 bundle (INTERNALS in
   editor-src/build.mjs and editor-src/patches/20-tracks.mjs). Wrapped functions are
   reassigned through `core` (WRITABLE); calls go through `core` at call time.
   ===================================================================================== */
(() => {
  const core = MotionEditor.internals;
  const X = EXT12;
  const app = core.T, CONTROLS = core.Gn;
  const RULER_H = core.dn, LABEL_W = core.Rn, ROW_H = core.Hi;
  const live = name => (...a) => core[name](...a);
  const listen = live("Ue"), emitCore = live("Ze"), commit = live("$e"), toast = live("at"), el = live("I"), btn = live("Ie"),
    icon = live("Ut"), section = live("zt"), numField = live("Sn"), selectBox = live("tn"), clearEl = live("on"), slider = live("sc"),
    evalAt = live("an"), evalChannel = live("UM"), setKey = live("jn"), cloneVal = live("Yn"), setFrame = live("Gt"), newId = live("Na"),
    selectControl = live("Kn"), rigOf = live("Dt"), syncSolver = live("Pr");

  const CLIP_KEY = "motion-editor.poseclip.v1";
  const COLORS = ["#38bdf8", "#f472b6", "#a3e635", "#fbbf24", "#c084fc", "#fb923c", "#2dd4bf", "#f87171"];
  const EPS = 1e-6;                    // two keys closer than this are on the same frame (as in the core)
  const KINDS = ["position", "direction", "other"];

  // ---- small helpers ------------------------------------------------------------------------
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const finite = Number.isFinite;
  const clone = v => JSON.parse(JSON.stringify(v));
  const hasKeys = ch => !!ch && Array.isArray(ch.keys) && ch.keys.length > 0;
  const keyIndex = (ch, f) => (ch && ch.keys ? ch.keys.findIndex(k => Math.abs(k.f - f) < EPS) : -1);
  // Keys the user sees and edits: every key except the context keys of clipboard-made tracks.
  const hasUserKeys = ch => !!ch && Array.isArray(ch.keys) && ch.keys.some(k => !k.ctx);
  const userKeyIndex = (ch, f) => (ch && ch.keys ? ch.keys.findIndex(k => !k.ctx && Math.abs(k.f - f) < EPS) : -1);
  const zero = def => (def.type === "vec3" ? [0, 0, 0] : 0);
  const addV = (a, b) => (Array.isArray(a) ? a.map((x, i) => x + b[i]) : a + b);
  const subV = (a, b) => (Array.isArray(a) ? a.map((x, i) => x - b[i]) : a - b);
  const mulV = (a, w) => (Array.isArray(a) ? a.map(x => x * w) : a * w);
  const plural = (n, word, many = word + "s") => `${n} ${n === 1 ? word : many}`;
  const report = (what, err) => console.error(`Motion Editor 1.2 tracks: ${what}`, err);
  const project = () => app.project;
  const charIndex = id => project().chars.findIndex(c => c.id === id);
  const tracksOf = charId => (project().tracks || []).filter(t => isObj(t) && t.char === charId);
  const trackById = id => (id && (project().tracks || []).find(t => isObj(t) && t.id === id)) || null;
  const frameOf = v => Math.round(+v);

  // Kind of a channel for the Position / Direction / Other filters:
  //   position   vec3 distances (cm): root.pos, pelvis.pos, hand/foot targets, fk.<bone>.pos
  //   direction  rotations: vec3 angles (pelvis.rot, torso.rot, head.rot, wrists, fk.<bone>.rot)
  //              and scalar angles in degrees (root yaw, swivels, shoulder raise, foot yaw/roll)
  //   other      everything else: fingers, grip shape, IK/FK blends, body follow settings
  function channelKind(id) {
    const d = X.control(id);
    if (!d || id === "track.weight") return null;
    if (d.kind === "pos") return "position";
    if (d.kind === "rot" || d.unit === "°") return "direction";
    return "other";
  }
  const isPosId = id => channelKind(id) === "position";

  // Body region of a channel, for the target picker.
  const REGIONS = [["core", "Root and pelvis"], ["spine", "Spine, neck and head"], ["arm_l", "Left arm"], ["fingers_l", "Left hand"],
    ["arm_r", "Right arm"], ["fingers_r", "Right hand"], ["leg_l", "Left leg"], ["leg_r", "Right leg"], ["follow", "Body follow"], ["other", "Other bones"]];
  const GROUP_REGION = { root: "core", pelvis: "core", torso: "spine", head: "spine", hand_l: "arm_l", hand_r: "arm_r",
    fingers_l: "fingers_l", fingers_r: "fingers_r", foot_l: "leg_l", foot_r: "leg_r", follow: "follow" };
  function regionOf(ci, id) {
    const p = X.parseId(id), d = X.control(id);
    if (p && p.kind === "ikfk") return { arm_l: "arm_l", arm_r: "arm_r", leg_l: "leg_l", leg_r: "leg_r" }[p.limb] || "other";
    if (p && p.bone) {
      const owner = X.boneControl(p.bone, ci), od = owner && X.control(owner);
      if (od && GROUP_REGION[od.group]) return GROUP_REGION[od.group];
      const b = X.bones(ci), i = b ? b.index[p.bone] : undefined;
      return i !== undefined && b.kind[i] === "trunk" ? "spine" : "other";
    }
    return (d && GROUP_REGION[d.group]) || "other";
  }

  // ---- per-tab state (not project data) ----------------------------------------------------------
  const state = {
    active: new Map(),            // wrestler id -> id of the active track (absent: the base is active)
    lost: new Map(),              // wrestler id -> id of an active track that went away (undo, delete);
                                  // it is active again when undo or redo brings it back
    keys: [],                     // selected track keys [{ track, f }]
    // Pose selection (design 3): source layer, range [from, to], cursor, channel filter, channel subset.
    // targets: null (all channels of the source) | [channel ids] | "control" (channels of the selected
    // control) | "track" (targets of the active track); the two names are resolved when used.
    sel: { source: "base", char: null, from: null, to: null, cursor: null, filter: { position: true, direction: true, other: true }, targets: null },
    paste: { cursor: null, gate: true, weight: 1, anchor: "cursor", output: "track", sample: false },
    focus: false,                 // the TRACKS lane has the keyboard (last press on the timeline was on it)
    picker: { track: null, filter: { position: true, direction: true, other: true } },
  };
  let gesture = null;             // pointer gesture on the lane: { type: "keys" | "box" | "range", ... }
  let tl = null, panel = null, tabEntry = null;
  // Builder of the Tracks tab (EXT12.addTab calls it once with the empty panel).
  function buildTab(node) { panel = node; refreshPanel({ force: true }); }

  // ---- layers ----------------------------------------------------------------------------------
  // The active track of wrestler ci, or null when the base is active.
  function activeTrack(ci) {
    const p = project(), c = p && p.chars[ci];
    if (!c) return null;
    const t = trackById(state.active.get(c.id));
    return t && t.char === c.id ? t : null;
  }
  // The track that receives edits of channel `id` of wrestler ci, or null (the edit goes to the base).
  // Additive tracks cannot hold enum channels (there is no sum of two grip shapes).
  function routed(ci, id) {
    const t = activeTrack(ci), def = X.control(id);
    if (!t || !def || !Array.isArray(t.targets) || !t.targets.includes(id)) return null;
    return t.mode === "additive" && def.type === "enum" ? null : t;
  }
  const without = (ci, t, id, f) => X.compositeOf(project(), ci, id, f, { without: t.id });
  function ownValue(ci, t, id, f) {
    const def = X.control(id), ch = t.channels[id];
    const neutral = t.mode === "additive" ? zero(def) : without(ci, t, id, f);
    return hasKeys(ch) ? evalChannel(ch, neutral, f, def.type) : neutral;
  }
  function layerValue(ci, t, id, f) {
    const own = ownValue(ci, t, id, f);
    return t.mode === "additive" ? addV(without(ci, t, id, f), own) : own;
  }
  // What a track stores when the user sets the layer value v on frame f.
  const storedValue = (ci, t, id, v, f) => (t.mode === "additive" ? subV(v, without(ci, t, id, f)) : cloneVal(v));
  // Keys channel `id` of track t on frame f (the core's jn). A context key on that frame becomes an
  // ordinary key: the user has keyed the frame.
  function keyTrack(t, id, f, v) {
    const k = setKey(t, id, f, v);
    if (k && k.ctx) delete k.ctx;
    return k;
  }

  let lockedAt = 0;
  function lockedWarn(t) {
    if (performance.now() - lockedAt < 2500) return;
    lockedAt = performance.now();
    toast(`The track “${t.name}” is locked. Unlock it in the Tracks tab, or make another layer active.`, "warn");
  }

  // A layer descriptor: { ci, char, track } (track null = the base). `id` is "base" or a track id.
  function layerOf(ci, id) {
    const c = project().chars[ci];
    if (!c) return null;
    if (!id || id === "base") return { ci, char: c, track: null };
    const t = trackById(id);
    return t && t.char === c.id ? { ci, char: c, track: t } : null;
  }
  const layerName = L => (L.track ? `“${L.track.name}”` : "the base");
  const layerChannels = L => (L.track ? L.track.channels : L.char.channels);
  // The layer's own value of a channel: base channel and default, or the track value (see ownValue).
  const layerOwn = (L, id, f) => (L.track ? ownValue(L.ci, L.track, id, f) : evalAt(L.char, id, f));

  // ---- the write path of the store, redirected into the active track ----------------------------
  // Installed while this file loads, like the foundation's wrappers, so the first inspector the
  // core builds already uses them. Every wrapper falls through to the stock function when no track
  // is active for the wrestler or the track does not target the channel.

  // Value shown by the inspector and used by the gizmo as its start value.
  const Fn0 = core.Fn;
  core.Fn = (r, e, t = app.frame) => { const tr = routed(r, e); return tr ? layerValue(r, tr, e, t) : Fn0(r, e, t); };

  // Write mode of a channel: "key", "base" or null (refused). In a track the first key of a channel
  // makes it constant, as the default does in the base; a channel with keys needs Auto Key or a key
  // on the frame, as in the base.
  const editMode0 = core.l_;
  core.l_ = (r, e) => {
    const tr = routed(r, e);
    if (!tr) return editMode0(r, e);
    if (tr.locked) { lockedWarn(tr); return null; }
    const ch = tr.channels[e];
    return app.autoKey || !hasKeys(ch) || userKeyIndex(ch, app.frame) >= 0 ? "key" : null;
  };

  // The value write used by setValue (Lr), commitLive (Im) and Reset (Nm).
  const writeValue0 = core.Cm;
  core.Cm = (r, e, v) => {
    const tr = routed(r, e);
    if (!tr) return writeValue0(r, e, v);
    if (tr.locked) { lockedAt = performance.now(); toast(`The track “${tr.name}” is locked. Unlock it in the Tracks tab, or make another layer active.`, "warn"); return false; }
    if (!core.l_(r, e)) {
      toast(`The track “${tr.name}” animates this control but has no key on this frame. Turn on Auto Key or press K to add one.`, "warn");
      return false;
    }
    keyTrack(tr, e, app.frame, storedValue(r, tr, e, v, app.frame));
    return true;
  };

  // The key button of an inspector row: add or remove a key of the track on this frame.
  const toggleKey0 = core.Dm;
  core.Dm = (r, e) => {
    const tr = routed(r, e);
    if (!tr) return toggleKey0(r, e);
    if (tr.locked) { lockedWarn(tr); return; }
    // Removing the last key the user sees removes the channel (with its context keys, which would
    // otherwise go on shaping a curve that has no visible key).
    const ch = tr.channels[e], i = userKeyIndex(ch, app.frame);
    if (i >= 0) { ch.keys.splice(i, 1); if (!hasUserKeys(ch)) delete tr.channels[e]; }
    else keyTrack(tr, e, app.frame, ownValue(r, tr, e, app.frame));
    commit("key");
  };

  // Key the current values (K, Shift+K, branch boundaries): channels the active track targets are
  // keyed in the track with its own value, so the pose does not change.
  const keyChannels0 = core.Lm;
  core.Lm = (r, e, t = app.frame) => {
    const tr = activeTrack(r);
    if (!tr) return keyChannels0(r, e, t);
    const base = [], mine = [];
    for (const id of e) (routed(r, id) ? mine : base).push(id);
    if (base.length) keyChannels0(r, base, t);
    if (!mine.length) return;
    if (tr.locked) { lockedWarn(tr); return; }
    const values = mine.map(id => ownValue(r, tr, id, t));
    mine.forEach((id, i) => keyTrack(tr, id, t, values[i]));
  };

  // The key button shows the key state of the track for the channels it receives.
  const keyButton0 = core.Qw;
  core.Qw = (r, e) => {
    const b = keyButton0(r, e), sync0 = b.sync;
    b.sync = () => {
      const tr = routed(r, e);
      b.classList.toggle("trk", !!tr);
      if (!tr) { b.style.removeProperty("--trk"); b.title = "Add / remove a key on this frame"; return sync0(); }
      const ch = tr.channels[e];
      b.classList.toggle("on", userKeyIndex(ch, app.frame) >= 0);
      b.classList.toggle("anim", hasKeys(ch));
      b.style.setProperty("--trk", tr.color);
      b.title = `Add / remove a key of the track “${tr.name}” on this frame`;
    };
    return b;
  };

  // Ctrl+V / Ctrl+Shift+V of base keys (the core's mc): pasted keys of channels the active track
  // receives go into the track (as the layer value, like K and the inspector), so the paste shows.
  // Keys for a locked track are left out with a warning.
  const pasteKeys0 = core.mc;
  core.mc = function (toSelected = false) {
    const write0 = core.jn, into = new Map(), locked = new Set();
    let base = 0;
    core.jn = (char, id, f, v, e) => {
      const ci = project().chars.indexOf(char), tr = ci >= 0 ? routed(ci, id) : null;
      if (!tr) { base++; return write0(char, id, f, v, e); }
      if (tr.locked) { locked.add(tr.name); return null; }
      const k = write0(tr, id, f, storedValue(ci, tr, id, v, f), e);
      if (k && k.ctx) delete k.ctx;
      into.set(tr.name, (into.get(tr.name) || 0) + 1);
      return k;
    };
    try { return pasteKeys0(toSelected); }
    finally {
      core.jn = write0;
      if (into.size) toast(`Pasted ${[...into].map(([name, n]) => `${plural(n, "key")} into the active track “${name}”`).join(" and ")}${base ? ` and ${plural(base, "key")} into the base` : ""}.`);
      if (locked.size) toast(`Keys of ${[...locked].map(n => `“${n}”`).join(", ")} were not pasted: the track is locked.`, "warn");
    }
  };

  // The pose library (apply a pose, paired presets) blends from the layer value and keys the track.
  const applyPose0 = core.Dr;
  core.Dr = function (r, pose, strength = 1, opts = {}) {
    const tr = activeTrack(r);
    if (!tr || !pose) return applyPose0(r, pose, strength, opts);
    const rest = {}, mine = [];
    for (const id of Object.keys(pose)) { if (routed(r, id)) mine.push(id); else rest[id] = pose[id]; }
    if (!mine.length) return applyPose0(r, pose, strength, opts);
    if (tr.locked) { lockedWarn(tr); return applyPose0(r, rest, strength, opts); }
    const rig = rigOf(r), k = rig ? rig.scale : 1, normalized = opts.normalized !== false, f = app.frame;
    const writes = mine.map(id => {
      const def = X.control(id);
      const target = normalized && def.type === "vec3" && def.kind === "pos" ? pose[id].map(x => +(x * k).toFixed(4)) : cloneVal(pose[id]);
      const cur = layerValue(r, tr, id, f);
      const v = def.type === "enum" ? (strength >= 0.5 ? target : cur) : strength >= 1 ? target : addV(cur, mulV(subV(target, cur), strength));
      return [id, storedValue(r, tr, id, v, f)];
    });
    for (const [id, v] of writes) keyTrack(tr, id, f, v);
    return applyPose0(r, rest, strength, opts);           // the base part, and the one commit ("pose")
  };

  // Uncommitted edits (gizmo drags, slider drags) reach the solver as overrides. An edit of a
  // channel the active track receives is sent as the composite it will have once committed.
  X.addOverrideFilter((item, frame) => {
    if (item.trackWeight) return item;                 // a preview of a track weight: already the composite
    const tr = routed(item.ci, item.id);
    if (!tr || tr.locked) return undefined;
    const ch = tr.channels[item.id], s = storedValue(item.ci, tr, item.id, item.v, frame);
    const keys = (ch ? ch.keys.filter(k => Math.abs(k.f - frame) >= EPS) : []).concat({ f: frame, v: s }).sort((a, b) => a.f - b.f);
    const p = project(), q = { ...p, tracks: p.tracks.map(t => (t === tr ? { ...t, channels: { ...t.channels, [item.id]: { ...(ch || {}), keys } } } : t)) };
    return { ...item, v: X.compositeOf(q, item.ci, item.id, frame), mode: "key" };
  });

  // The rotate gizmo of the head, the hands and the feet. The stock drag writes the value it reads off
  // the solved bones (the parent and the proxy), which hold every layer, the track weights and the FK
  // offsets; written as the layer value, a drag would move the active layer toward the composite and
  // add the FK offset once more. The drag is made relative to its start instead: the value the stock
  // drag gives for the untouched proxy (vs) is taken at the press, together with the layer value L0
  // (core.Fn, wrapped above), and every move writes L0 changed by the rotation from vs to the new
  // stock value v. head.rot composes the rotations (the editor's Euler order, in the parent frame):
  // L = v * vs^-1 * L0; the wrist angles and the foot yaw and roll take the change per component. A
  // drag that has not rotated the proxy writes L0 itself, so a press without a turn changes nothing.
  const RELATIVE_ROTATE = control => control === "head" || /^(hand|foot)_[lr]$/.test(control);
  const wrap180 = d => ((d + 540) % 360 + 360) % 360 - 180;
  function relativeRotation(id, L0, vs, v) {
    if (id === "head.rot") return core.Ii(core.ft(core.ft(core.Ar(v), core.Tn(core.Ar(vs))), core.Ar(L0)));
    if (Array.isArray(v)) return v.map((x, i) => L0[i] + wrap180(x - vs[i]));
    const def = X.control(id);
    let out = L0 + wrap180(v - vs);
    if (def && finite(def.min) && finite(def.max)) out = Math.max(def.min, Math.min(def.max, out));
    return out;
  }
  function wrapGizmo(vp) {
    if (!vp || typeof vp.dragStart !== "function" || typeof vp.dragMove !== "function" || vp.dragMove.relative) return;
    const start0 = vp.dragStart, move0 = vp.dragMove;
    // The values the stock rotate drag writes for the proxy as it is now, without writing them.
    const capture = () => {
      const out = {}, write0 = core.Vn;
      core.Vn = (ci, id, v) => { out[id] = cloneVal(v); };
      try { move0.call(vp); } finally { core.Vn = write0; }
      return out;
    };
    vp.dragStart = function () {
      const r = start0.apply(this, arguments), d = this.drag;
      if (d && d.mode !== "translate" && RELATIVE_ROTATE(d.control)) {
        try {
          const start = capture(), layer = {};
          for (const id of Object.keys(start)) layer[id] = cloneVal(core.Fn(d.ci, id));
          d.relative = { start, layer };
        } catch (err) { report("the rotate drag could not be made relative", err); }
      }
      return r;
    };
    vp.dragMove = function () {
      const d = this.drag;
      if (!d || !d.relative) return move0.apply(this, arguments);
      const now = capture(), still = Math.abs(this.proxy.quaternion.dot(d.q0)) > 1 - 1e-12;
      for (const id of Object.keys(now)) {
        const L0 = d.relative.layer[id], vs = d.relative.start[id];
        core.Vn(d.ci, id, L0 === undefined || vs === undefined ? now[id] : still ? cloneVal(L0) : relativeRotation(id, L0, vs, now[id]));
      }
    };
    vp.dragMove.relative = true;
  }

  // ---- events of this extension ---------------------------------------------------------------------
  const changed = (type, extra = {}) => X.emit("tracks", { type, ...extra });
  const selected = () => { X.emit("track-select", { active: Object.fromEntries(state.active), keys: state.keys.slice() }); redraw(); };
  const selectionChanged = () => { X.emit("pose-selection", clone(state.sel)); redraw(); refreshPanel(); };
  function redraw() { if (tl) tl.draw(); }

  // ---- track management --------------------------------------------------------------------------------
  function nextColor(charId) {
    const used = new Set(tracksOf(charId).map(t => t.color));
    return COLORS.find(c => !used.has(c)) || COLORS[tracksOf(charId).length % COLORS.length];
  }
  const resolveCi = opts => {
    if (opts && finite(opts.ci)) return opts.ci;
    if (opts && typeof opts.char === "string") return charIndex(opts.char);
    return app.sel.ci;
  };
  // Channels of the selected control (its own group; the fingers have their own group).
  const controlIds = control => CONTROLS.filter(d => d.group === control).map(d => d.id);
  const fail = (error, quiet) => { if (!quiet) toast(error, "warn"); return { ok: false, error }; };

  // While an enabled track of a wrestler is soloed, only soloed tracks play (EXT12.activeTracks). A new
  // track of that wrestler would then do nothing, so it joins the solo. Returns true when it did.
  function joinSolo(t) {
    const solo = (project().tracks || []).some(x => isObj(x) && x !== t && x.char === t.char && x.enabled !== false && x.solo);
    if (!solo || t.solo) return false;
    t.solo = true;
    return true;
  }
  const soloNote = (soloed, c) => (soloed ? ` It is soloed as well, because another track of ${c ? c.name : "this wrestler"} is soloed (only soloed tracks play).` : "");

  function setActive(ci, trackId) {
    const c = project().chars[ci];
    if (!c) return false;
    const t = trackId ? trackById(trackId) : null;
    if (trackId && (!t || t.char !== c.id)) return false;
    if (t) state.active.set(c.id, t.id); else state.active.delete(c.id);
    state.lost.delete(c.id);                    // the user chose the layer
    saveActive();
    selected();
    emitCore("selection");                      // the inspector rows read the layer values again
    refreshPanel();
    return true;
  }

  function addTrack(opts = {}) {
    const ci = resolveCi(opts), c = project().chars[ci];
    if (!c) return fail("There is no such wrestler.", opts.quiet);
    const mode = opts.mode === "additive" ? "additive" : "override";
    const n = tracksOf(c.id).length + 1;
    let targets = Array.isArray(opts.targets) ? opts.targets.filter(id => !!X.control(id) && id !== "track.weight") : controlIds(app.sel.control);
    if (mode === "additive") targets = targets.filter(id => X.control(id).type !== "enum");
    const t = {
      id: newId("trk"), name: String(opts.name || `${mode === "additive" ? "Additive" : "Override"} ${n}`), char: c.id,
      enabled: true, mute: false, solo: false, locked: false, mode, weight: finite(opts.weight) ? Math.max(0, Math.min(1, opts.weight)) : 1,
      targets: [...new Set(targets)], channels: {}, color: opts.color || nextColor(c.id),
    };
    (project().tracks = project().tracks || []).push(t);
    const soloed = joinSolo(t);
    if (opts.activate !== false) { state.active.set(c.id, t.id); state.lost.delete(c.id); saveActive(); }
    commit("tracks");
    changed("add", { id: t.id });
    selected(); emitCore("selection");
    if (!opts.quiet) toast(`Track “${t.name}” added to ${c.name}. ${t.targets.length ? `It receives ${plural(t.targets.length, "channel")}; the active layer is now this track.` : "Choose its targets in the Tracks tab."}${soloNote(soloed, c)}`);
    return { ok: true, id: t.id, soloed };
  }

  // Changes settings of a track: name, mode, weight, enabled, mute, solo, locked, color, note, targets.
  function updateTrack(id, patch = {}, { quiet = false, reason = "tracks" } = {}) {
    const t = trackById(id);
    if (!t) return fail("There is no such track.", quiet);
    const out = {};
    if (patch.name !== undefined) { const n = String(patch.name).trim(); if (n) out.name = n; }
    if (patch.mode === "override" || patch.mode === "additive") out.mode = patch.mode;
    if (finite(patch.weight)) out.weight = Math.max(0, Math.min(1, patch.weight));
    for (const f of ["enabled", "mute", "solo", "locked"]) if (typeof patch[f] === "boolean") out[f] = patch[f];
    if (typeof patch.color === "string" && /^#[0-9a-f]{6}$/i.test(patch.color)) out.color = patch.color;
    if (typeof patch.note === "string") out.note = patch.note;
    if (Array.isArray(patch.targets)) out.targets = [...new Set(patch.targets.filter(x => !!X.control(x) && x !== "track.weight"))];
    const mode = out.mode || t.mode;
    if (mode === "additive" && (out.targets || out.mode)) out.targets = (out.targets || t.targets).filter(x => X.control(x).type !== "enum");
    Object.assign(t, out);
    if (out.note === "") delete t.note;
    commit(reason);
    changed("update", { id, patch: Object.keys(out) });
    if (out.mode && !quiet) toast(`“${t.name}” is now ${mode === "additive" ? "additive: its values are added to the layers below" : "an override: its values replace the layers below"}. The keys were kept as they are.`);
    return { ok: true };
  }

  function duplicateTrack(id, { quiet = false } = {}) {
    const t = trackById(id);
    if (!t) return fail("There is no such track.", quiet);
    const copy = { ...clone(t), id: newId("trk"), name: `${t.name} copy`, color: nextColor(t.char), solo: false };
    const list = project().tracks;
    list.splice(list.indexOf(t) + 1, 0, copy);
    const soloed = joinSolo(copy);
    commit("tracks");
    changed("add", { id: copy.id, from: id });
    if (!quiet) toast(`Track “${t.name}” duplicated as “${copy.name}”.${soloNote(soloed, project().chars[charIndex(t.char)])}`);
    return { ok: true, id: copy.id, soloed };
  }

  function removeTrack(id, { quiet = false } = {}) {
    const t = trackById(id);
    if (!t) return fail("There is no such track.", quiet);
    changed("before-remove", { id });            // e.g. a recovery snapshot of the history extension
    const list = project().tracks;
    list.splice(list.indexOf(t), 1);
    if (state.active.get(t.char) === id) { state.active.delete(t.char); state.lost.set(t.char, id); saveActive(); }
    state.keys = state.keys.filter(k => k.track !== id);
    commit("tracks");
    changed("remove", { id });
    selected(); emitCore("selection");
    if (!quiet) toast(`Track “${t.name}” deleted (Ctrl+Z brings it back).`);
    return { ok: true };
  }

  // Moves a track up (dir < 0) or down among the tracks of its wrestler (evaluation order).
  function moveTrack(id, dir, { quiet = false } = {}) {
    const t = trackById(id);
    if (!t) return fail("There is no such track.", quiet);
    const list = project().tracks, mine = list.filter(x => isObj(x) && x.char === t.char), i = mine.indexOf(t), j = i + (dir < 0 ? -1 : 1);
    if (j < 0 || j >= mine.length) return { ok: false, error: "The track is already at the end." };
    const a = list.indexOf(t), b = list.indexOf(mine[j]);
    list[a] = mine[j]; list[b] = t;
    commit("tracks");
    changed("move", { id });
    return { ok: true };
  }

  // Frames of a track that carry a key the user sees in a pose channel (the weight channel is shown
  // apart; context keys are not shown).
  const poseIds = t => Object.keys(t.channels || {}).filter(id => id !== "track.weight" && hasKeys(t.channels[id]));
  function poseFrames(t) {
    const set = new Set();
    for (const id of poseIds(t)) for (const k of t.channels[id].keys) if (!k.ctx) set.add(k.f);
    return [...set].sort((a, b) => a - b);
  }
  const keyCount = t => poseIds(t).reduce((n, id) => n + t.channels[id].keys.filter(k => !k.ctx).length, 0);

  // The weight curve ("track.weight", 0..100) of a track: value on a frame and key toggle.
  const weightCurve = (t, f) => (hasKeys(t.channels["track.weight"]) ? evalChannel(t.channels["track.weight"], 100, f, "num") : 100);
  // Context keys must never act: those on frames where the weight curve is above 0 are dropped (the
  // track then holds its nearest key there), and so is a channel left without any key.
  function tidyContext(t) {
    let dropped = 0;
    for (const id of poseIds(t)) {
      const ch = t.channels[id], keys = ch.keys.filter(k => !k.ctx || weightCurve(t, k.f) <= 0);
      dropped += ch.keys.length - keys.length;
      if (keys.length) ch.keys = keys; else delete t.channels[id];
    }
    return dropped;
  }
  function keyWeight(id, f = app.frame, v, { quiet = false } = {}) {
    const t = trackById(id);
    if (!t) return fail("There is no such track.", quiet);
    if (t.locked) return fail(`The track “${t.name}” is locked.`, quiet);
    const value = finite(v) ? Math.max(0, Math.min(100, v)) : weightCurve(t, f);
    setKey(t, "track.weight", f, value);
    tidyContext(t);
    commit("tracks");
    return { ok: true, value };
  }
  function unkeyWeight(id, f = app.frame) {
    const t = trackById(id), ch = t && t.channels["track.weight"], i = keyIndex(ch, f);
    if (i < 0) return { ok: false, error: "No weight key on this frame." };
    ch.keys.splice(i, 1);
    if (!ch.keys.length) delete t.channels["track.weight"];
    tidyContext(t);
    commit("tracks");
    return { ok: true };
  }

  // ---- the span ("gate") of a track -------------------------------------------------------------------------
  // Weight-curve keys that limit a track to the frames [a, b]: 0 up to a - 1 (step), 100 on a..b
  // (step at b), 0 from b + 1. The key before a is written even when a is 0, so the gate also
  // holds for the frames before the clip that Body Follow reads, and stays closed when the track
  // is moved.
  const gateChannel = (a, b) => ({
    interp: "linear",
    keys: [{ f: a - 1, v: 0, e: "step" }, ...(b > a ? [{ f: a, v: 100 }] : []), { f: b, v: 100, e: "step" }, { f: b + 1, v: 0 }],
  });
  // The gate of a track, or null when its weight curve has no such edge: { a, b, lead, tail, ch }.
  // lead is the 0 key before a (a = -Infinity without it), tail the 0 key after b (b = Infinity
  // without it). Keys in between (a keyed weight inside the span, as Insert keeps them) are allowed.
  function gateOf(t) {
    const ch = t.channels["track.weight"];
    if (!hasKeys(ch) || ch.keys.length < 2) return null;
    const ks = ch.keys, n = ks.length, next = (x, y) => Math.abs(y.f - x.f - 1) < EPS;
    const lead = ks[0].v === 0 && ks[0].e === "step" && ks[1].v > 0 && next(ks[0], ks[1]) ? ks[0] : null;
    const tail = ks[n - 1].v === 0 && ks[n - 2].e === "step" && ks[n - 2].v > 0 && next(ks[n - 2], ks[n - 1]) ? ks[n - 1] : null;
    if (!lead && !tail) return null;
    return { ch, lead, tail, a: lead ? ks[1].f : -Infinity, b: tail ? ks[n - 2].f : Infinity };
  }
  // Moves the edges of gate g to [a, b] (a <= b; an edge the gate does not have is left alone): the
  // edge keys follow with their values, weight keys that would fall outside the new span are dropped.
  function setGate(g, a, b) {
    const ks = g.ch.keys, n = ks.length, first = g.lead ? ks[1] : null, last = g.tail ? ks[n - 2] : null;
    const lo = g.lead ? a : -Infinity, hi = g.tail ? b : Infinity;
    const out = ks.filter(k => k !== g.lead && k !== g.tail && k !== first && k !== last && k.f > lo + EPS && k.f < hi - EPS);
    const edge = (k, f, e) => { const x = { ...k, f }; if (e) x.e = e; else delete x.e; return x; };
    if (g.lead) out.push(edge(g.lead, a - 1, "step"));
    if (g.lead && g.tail && b <= a) out.push(edge(last, a, "step"));          // a span of one frame
    else {
      if (g.lead) out.push(first === last ? edge(first, a, null) : { ...first, f: a });
      if (g.tail) out.push(edge(last, b, "step"));
    }
    if (g.tail) out.push({ ...g.tail, f: b + 1 });
    g.ch.keys = out.sort((x, y) => x.f - y.f);
  }

  // ---- track keys on the timeline (own selection) ------------------------------------------------------
  const isKeySelected = (trackId, f) => state.keys.some(k => k.track === trackId && Math.abs(k.f - f) < EPS);
  function selectKeys(list, { add = false } = {}) {
    const out = add ? state.keys.slice() : [];
    for (const k of list || []) {
      const t = trackById(k.track);
      if (t && poseFrames(t).some(f => Math.abs(f - k.f) < EPS) && !out.some(x => x.track === t.id && Math.abs(x.f - k.f) < EPS)) out.push({ track: t.id, f: k.f });
    }
    state.keys = out;
    if (out.length && X.selectionOwner !== "tracks") X.claimSelection("tracks");
    selected();
    refreshPanel();
    return state.keys.slice();
  }
  // How the selected keys can move (used by moveKeys and by the preview of a drag on the lane): per
  // track the selected frames, whether they are every key the track shows ("whole") and its gate;
  // and the range [min, max] of frame offsets. The selection moves as one block that stays inside
  // the clip, so no key is pressed onto the first or last frame. A track that moves whole takes its
  // span along, which must stay inside the clip as well.
  function movePlan() {
    const byTrack = new Map();
    for (const k of state.keys) { const t = trackById(k.track); if (t) (byTrack.get(t) || byTrack.set(t, []).get(t)).push(k.f); }
    let lo = Infinity, hi = -Infinity;
    const plans = [...byTrack].map(([t, frames]) => {
      const whole = poseFrames(t).every(f => frames.some(g => Math.abs(g - f) < EPS)), gate = gateOf(t);
      for (const f of frames) { lo = Math.min(lo, f); hi = Math.max(hi, f); }
      if (whole && gate) { if (finite(gate.a)) lo = Math.min(lo, gate.a); if (finite(gate.b)) hi = Math.max(hi, gate.b); }
      return { t, frames, whole, gate };
    });
    return { plans, min: finite(lo) ? -lo : 0, max: finite(hi) ? project().length - hi : 0 };
  }
  const clampMove = (plan, df) => (plan.min > plan.max ? 0 : Math.max(plan.min, Math.min(plan.max, Math.round(df))));

  // Moves the selected keys by df frames (one undo step).
  //   whole track   every key of the track moves: pose keys, context keys and the weight curve, so a
  //                 clipboard-made track keeps its span and plays the same motion df frames later;
  //   some keys     the selected keys move; a key already on a destination frame is replaced, as on
  //                 the base timeline. In a track with a span (gate) an edge that sits on a moved
  //                 key follows it, and the span grows over keys moved past its edges; context keys
  //                 that would then act are dropped.
  // The toast reports replaced keys, a move limited by the clip, and keys left where the weight
  // curve is 0 (they have no effect there).
  function moveKeys(df, { quiet = false } = {}) {
    const want = Math.round(df);
    if (!want || !state.keys.length) return { ok: false, error: "No track keys are selected." };
    const plan = movePlan(), locked = plan.plans.find(x => x.t.locked);
    if (locked) return fail(`The track “${locked.t.name}” is locked; its keys cannot be moved.`, quiet);
    df = clampMove(plan, want);
    if (!df) return fail(`The selected keys are already at the ${want < 0 ? "start" : "end"} of the clip.`, quiet);
    let replaced = 0;
    const idle = [];
    for (const { t, frames, whole, gate } of plan.plans) {
      if (whole) {
        for (const id of Object.keys(t.channels)) for (const k of t.channels[id].keys) k.f += df;
        continue;
      }
      const at = f => frames.some(g => Math.abs(g - f) < EPS);
      const edgeA = !!gate && finite(gate.a) && at(gate.a), edgeB = !!gate && finite(gate.b) && at(gate.b);
      for (const id of poseIds(t)) {
        const ch = t.channels[id], moving = ch.keys.filter(k => !k.ctx && at(k.f));
        if (!moving.length) continue;
        let keys = ch.keys.filter(k => !moving.includes(k));
        for (const k of moving) {
          const to = k.f + df, hit = keys.filter(x => Math.abs(x.f - to) < EPS);
          replaced += hit.filter(x => !x.ctx).length;
          keys = keys.filter(x => !hit.includes(x));
          keys.push({ ...k, f: to });
        }
        ch.keys = keys.sort((a, b) => a.f - b.f);
      }
      const shown = poseFrames(t);
      if (gate && shown.length) {
        let a = gate.a, b = gate.b;
        if (finite(a)) a = Math.min(edgeA ? shown[0] : a, shown[0]);
        if (finite(b)) b = Math.max(edgeB ? shown[shown.length - 1] : b, shown[shown.length - 1]);
        if (a !== gate.a || b !== gate.b) setGate(gate, a, b);
      }
      tidyContext(t);
      const off = poseFrames(t).filter(f => weightCurve(t, f) <= 0).length;
      if (off) idle.push([t, off]);
    }
    state.keys = state.keys.map(k => ({ track: k.track, f: k.f + df }));
    commit("keys");
    selected();
    if (!quiet && (replaced || df !== want || idle.length)) {
      const parts = [];
      if (df !== want) parts.push(`The move was limited to the clip: ${df > 0 ? "+" : ""}${df} frames instead of ${want > 0 ? "+" : ""}${want}.`);
      if (replaced) parts.push(`${plural(replaced, "key")} on the destination frames ${replaced === 1 ? "was" : "were"} replaced.`);
      for (const [t, n] of idle) parts.push(`${plural(n, "key")} of “${t.name}” ${n === 1 ? "lies" : "lie"} where its weight curve is 0 and ${n === 1 ? "has" : "have"} no effect there; key the weight curve to let ${n === 1 ? "it" : "them"} play.`);
      toast(parts.join(" "), replaced || idle.length ? "warn" : "info");
    }
    return { ok: true, moved: state.keys.length, replaced, df, limited: df !== want, idle: idle.map(([t, n]) => ({ track: t.id, keys: n })) };
  }
  // Deletes the selected keys. A channel whose last visible key goes is removed with its context keys.
  function deleteKeys({ quiet = false } = {}) {
    if (!state.keys.length) return { ok: false, error: "No track keys are selected." };
    let removed = 0;
    const locked = state.keys.map(k => trackById(k.track)).find(t => t && t.locked);
    if (locked) return fail(`The track “${locked.name}” is locked; its keys cannot be deleted.`, quiet);
    for (const k of state.keys) {
      const t = trackById(k.track);
      if (!t) continue;
      for (const id of poseIds(t)) {
        const ch = t.channels[id], i = userKeyIndex(ch, k.f);
        if (i >= 0) { ch.keys.splice(i, 1); removed++; if (!hasUserKeys(ch)) delete t.channels[id]; }
      }
    }
    state.keys = [];
    commit("keys");
    selected();
    if (!quiet) toast(`${plural(removed, "track key")} deleted.`);
    return { ok: true, removed };
  }

  // ---- pose selection ------------------------------------------------------------------------------------
  // Sets fields of the pose selection (source, char, from, to, cursor, filter, targets).
  function setSelection(patch = {}) {
    const s = state.sel;
    if (typeof patch.char === "string") s.char = patch.char;
    if (finite(patch.ci) && project().chars[patch.ci]) s.char = project().chars[patch.ci].id;
    if (patch.source !== undefined) s.source = patch.source || "base";
    for (const f of ["from", "to", "cursor"]) if (patch[f] === null || finite(patch[f])) s[f] = patch[f] === null ? null : frameOf(patch[f]);
    if (isObj(patch.filter)) for (const k of KINDS) if (typeof patch.filter[k] === "boolean") s.filter[k] = patch.filter[k];
    if (patch.targets === null || Array.isArray(patch.targets) || patch.targets === "control" || patch.targets === "track") s.targets = Array.isArray(patch.targets) ? patch.targets.slice() : patch.targets;
    if (hasRange() && X.selectionOwner !== "tracks") X.claimSelection("tracks");      // the keyboard acts on this range
    selectionChanged();
    return clone(s);
  }
  // The selection with defaults and checks: wrestler, layer, ordered range inside the clip, cursor.
  function normSelection(sel = state.sel) {
    const p = project(), s = { ...state.sel, ...sel, filter: { ...state.sel.filter, ...(sel.filter || {}) } };
    const ci = finite(sel.ci) ? sel.ci : s.char ? charIndex(s.char) : app.sel.ci;
    if (ci < 0 || !p.chars[ci]) return { error: "The pose selection names a wrestler that this timeline does not have." };
    const L = layerOf(ci, s.source);
    if (!L) return { error: "The source track of the pose selection no longer exists." };
    let f0 = s.from, f1 = s.to;
    if (f0 === null && f1 === null) return { error: "Select a range first: Alt+drag on a TRACKS row of the timeline, or set From and To in the Tracks tab." };
    f0 = frameOf(f0 === null ? f1 : f0); f1 = frameOf(f1 === null ? f0 : f1);
    if (f0 > f1) [f0, f1] = [f1, f0];
    f0 = Math.max(0, Math.min(p.length, f0)); f1 = Math.max(0, Math.min(p.length, f1));
    const fc = s.cursor === null ? f0 : Math.max(0, Math.min(p.length, frameOf(s.cursor)));
    return { ci, L, f0, f1, fc, filter: s.filter, targets: s.targets };
  }
  // Channel ids that a selection takes from its layer: channels with keys, filtered by kind and by the
  // subset. The body follow settings are taken only when the subset names them.
  function selectionIds(n) {
    const chans = layerChannels(n.L);
    let subset = n.targets;
    if (subset === "control") subset = n.ci === app.sel.ci ? controlIds(app.sel.control) : null;
    else if (subset === "track") { const t = activeTrack(n.ci); subset = t ? t.targets : null; }
    return Object.keys(chans).filter(id => {
      const kind = channelKind(id);
      if (!kind || !hasKeys(chans[id]) || !n.filter[kind]) return false;
      if (Array.isArray(subset)) return subset.includes(id);
      return X.control(id).group !== "follow";
    });
  }
  function selectionInfo() {
    const n = normSelection();
    if (n.error) return { error: n.error };
    const ids = selectionIds(n), chans = layerChannels(n.L);
    const keys = ids.reduce((a, id) => a + chans[id].keys.filter(k => !k.ctx && k.f >= n.f0 - EPS && k.f <= n.f1 + EPS).length, 0);
    return { ...n, ids, keys };
  }

  // ---- the pose clipboard (shared by all tabs) ---------------------------------------------------------
  // { kind: "pose", version: 1, fps, scale, char, charIndex, charName, clip, tab, at,
  //   source: { layer, name, mode }, from, to, cursor, length, cursorOffset, filter,
  //   channels: { id: { type, kind, interp?, anchor, keys: [{ df, v, e?, ctx?, syn? }] } } }
  // df is relative to `from`. Keys inside the range are copied as they are. syn marks a key made on
  // `from` or `to` from the evaluated value when no key is there (Merge writes these, so the
  // segment is reproduced on the boundary frames). ctx marks the keys outside the range that shape
  // its spline: the editor takes the tangent of a key from its two neighbours, so a side whose
  // range end is a key needs one such key and any other side two; with them the clipboard channel
  // evaluates exactly like the source anywhere inside the range. Tracks made from the clipboard
  // (Clone, Paste as new track, Overlay) that are limited to their span use the keys without syn
  // and keep the ctx keys as context keys (see the header); ungated tracks and Merge use the keys
  // without ctx.
  const store = X.sharedStore(CLIP_KEY, { label: "pose clipboard" });
  let localClip = null;               // this tab's last copy, in case the browser refused to share it
  function readClip() {
    const shared = store.get(), s = isObj(shared) && shared.kind === "pose" && isObj(shared.channels) ? shared : null;
    return localClip && (!s || (localClip.at || 0) > (s.at || 0)) ? localClip : s;
  }
  const easeBefore = (keys, f) => { let e; for (const k of keys) { if (k.f <= f + EPS) e = k.e; else break; } return e; };

  function makeClip(n) {
    const p = project(), { L, f0, f1, fc } = n, ids = selectionIds(n);
    if (!ids.length) return { error: `${layerName(L)[0].toUpperCase() + layerName(L).slice(1)} has no keys in the selected channels${n.filter.position && n.filter.direction && n.filter.other ? "" : " (check the Position / Direction / Other filter)"}.` };
    const chans = layerChannels(L), channels = {};
    for (const id of ids) {
      const ch = chans[id], def = X.control(id), keys = ch.keys;
      const value = f => (L.track ? evalChannel(ch, zero(def), f, def.type) : evalAt(L.char, id, f));
      const put = (k, flag) => ({ df: k.f - f0, v: cloneVal(k.v), ...(k.e !== undefined ? { e: cloneVal(k.e) } : {}), ...(flag ? { [flag]: 1 } : {}) });
      const out = [
        ...keys.filter(k => k.f < f0 - EPS).slice(keyIndex(ch, f0) >= 0 ? -1 : -2).map(k => put(k, "ctx")),
        ...keys.filter(k => k.f >= f0 - EPS && k.f <= f1 + EPS).map(k => put(k)),
        ...keys.filter(k => k.f > f1 + EPS).slice(0, keyIndex(ch, f1) >= 0 ? 1 : 2).map(k => put(k, "ctx")),
      ];
      const synth = f => { if (keyIndex(ch, f) < 0) { const e = easeBefore(keys, f); out.push({ df: f - f0, v: cloneVal(value(f)), ...(e !== undefined ? { e: cloneVal(e) } : {}), syn: 1 }); } };
      synth(f0);
      if (f1 > f0) synth(f1);
      out.sort((a, b) => a.df - b.df);
      channels[id] = { type: def.type, kind: channelKind(id), ...(ch.interp ? { interp: ch.interp } : {}), anchor: cloneVal(value(fc)), keys: out };
    }
    const rig = rigOf(n.ci), t = L.track;
    return {
      kind: "pose", version: 1, fps: p.fps, scale: rig ? rig.scale : 1, char: L.char.id, charIndex: n.ci, charName: L.char.name,
      clip: p.name, tab: (window.EXT && EXT.TAB) || "", at: Date.now(),
      source: { layer: t ? t.id : "base", name: t ? t.name : "Base", mode: t ? t.mode : "base" },
      from: f0, to: f1, cursor: fc, length: f1 - f0, cursorOffset: fc - f0, filter: { ...n.filter }, channels,
    };
  }
  const clipKeys = clip => Object.values(clip.channels).reduce((a, c) => a + c.keys.filter(k => !k.ctx).length, 0);

  // The clipboard in the frame rate and rig scale of wrestler ci of this timeline: key times times
  // fps / clip fps (rounded to frames), distances (position channels) times scale / clip scale. The
  // values are not rounded, so a paste from 30 to 60 fps evaluates exactly like the source.
  // A channel keeps one key per frame of this timeline (the core finds keys by frame). Of keys that
  // round onto one frame a key of the range wins over a key made on its ends (syn), which wins over
  // a context key (ctx); among equals the key nearest in time, then the later one. A context key that
  // rounds into the range is dropped, since it would act inside it. Going down in frame rate, keys
  // on every source frame therefore give the source values on every frame of this timeline.
  function convertClip(clip, ci) {
    const p = project(), r = p.fps / (clip.fps || p.fps), rig = rigOf(ci), k = (rig ? rig.scale : 1) / (clip.scale || 1);
    const frame = df => Math.round(df * r) + 0;                     // + 0: no negative zero
    const length = frame(clip.length), rank = key => (key.ctx ? 2 : key.syn ? 1 : 0);
    const channels = {}, skipped = [];
    for (const id of Object.keys(clip.channels || {})) {
      const src = clip.channels[id], def = X.control(id);
      if (!def || !isObj(src) || !Array.isArray(src.keys)) { skipped.push(id); continue; }
      const scale = v => (isPosId(id) && Math.abs(k - 1) > 1e-12 ? v.map(x => x * k) : cloneVal(v));
      const byFrame = new Map();
      for (const key of [...src.keys].sort((a, b) => a.df - b.df)) {
        const df = frame(key.df), err = Math.abs(key.df * r - df), held = byFrame.get(df);
        if (key.ctx && df >= 0 && df <= length) continue;
        if (held && (rank(held.key) < rank(key) || (rank(held.key) === rank(key) && held.err < err))) continue;
        byFrame.set(df, { key, err });
      }
      const keys = [...byFrame].sort((a, b) => a[0] - b[0]).map(([df, { key }]) =>
        ({ df, v: scale(key.v), ...(key.e !== undefined ? { e: cloneVal(key.e) } : {}), ...(key.ctx ? { ctx: 1 } : {}), ...(key.syn ? { syn: 1 } : {}) }));
      channels[id] = { type: def.type, kind: channelKind(id), interp: src.interp, anchor: scale(src.anchor), keys };
    }
    return { r, k, length, cursorOffset: frame(clip.cursorOffset), channels, skipped };
  }
  const mergeKeys = cc => cc.keys.filter(k => !k.ctx);
  const exactKeys = cc => { const real = cc.keys.filter(k => !k.syn); return real.length ? real : cc.keys.filter(k => k.syn); };

  // Inserts or replaces a key; unlike jn it never gives a new key the easing of the key before it.
  // Returns true when a key on that frame was replaced.
  function putKey(chans, id, f, v, e, { interp, keepEase = false } = {}) {
    let ch = chans[id];
    if (!ch) { ch = chans[id] = { keys: [] }; if (interp) ch.interp = interp; }
    const i = keyIndex(ch, f), key = { f, v: cloneVal(v) };
    if (e !== undefined && e !== null) key.e = cloneVal(e);
    else if (keepEase && i >= 0 && ch.keys[i].e !== undefined) key.e = ch.keys[i].e;
    if (i >= 0) { const was = ch.keys[i]; ch.keys[i] = key; return !was.ctx; }      // a context key is no overlap
    ch.keys.push(key);
    ch.keys.sort((a, b) => a.f - b.f);
    return false;
  }

  // Where a paste lands: wrestler, layer, cursor and the span of the clipboard on this timeline.
  function pasteTarget(opts, clip) {
    const ci = resolveCi(opts), c = project().chars[ci];
    if (!c) return { error: "There is no such wrestler." };
    const cv = convertClip(clip, ci);
    if (!Object.keys(cv.channels).length) return { error: "The pose clipboard holds no channel that this editor knows." };
    const tc = frameOf(finite(opts.cursor) ? opts.cursor : finite(state.paste.cursor) ? state.paste.cursor : app.frame);
    return { ci, c, cv, tc };
  }
  function extendTo(f) {
    const p = project();
    if (f <= p.length) return false;
    p.length = f;
    return true;
  }
  const spanError = (tc0, co) => `The selection would start before frame 0 (at ${tc0}): put the target cursor on frame ${co} or later, or move the selection cursor nearer to its start.`;

  // ---- pose operations ----------------------------------------------------------------------------------
  // Copy: the pose selection to the clipboard of all tabs.
  function copy(sel = {}, { quiet = false } = {}) {
    const n = normSelection(sel);
    if (n.error) return fail(n.error, quiet);
    const clip = makeClip(n);
    if (clip.error) return fail(clip.error, quiet);
    localClip = clip;
    const shared = store.set(clip);
    refreshPanel();
    const keys = clipKeys(clip), chans = Object.keys(clip.channels).length;
    if (!quiet) toast(`Copied ${plural(chans, "channel")} (${plural(keys, "key")}) of ${layerName(n.L)}, frames ${n.f0}–${n.f1}, cursor ${n.fc}${shared ? " (all tabs)" : " (this tab only)"}.`);
    return { ok: true, channels: chans, keys, shared, from: n.f0, to: n.f1, cursor: n.fc };
  }

  // Delete: removes the keys of the selected channels inside [from, to] from the source layer. A channel
  // that keeps keys outside the range gets keys on from - 1 and to + 1 with its values there, so the
  // frames next to the range keep their values. Only keys the user sees count here: a channel left
  // with context keys only is removed with them (they would shape a curve without visible keys).
  function planDelete(n) {
    const L = n.L, chans = layerChannels(L), ids = selectionIds(n), p = project(), plan = [];
    for (const id of ids) {
      const ch = chans[id];
      let inside = ch.keys.filter(k => k.f >= n.f0 - EPS && k.f <= n.f1 + EPS);
      if (!inside.length && L.track && !hasUserKeys(ch)) {
        // A channel with context keys only (the range held no key of it) moves in the whole span
        // of the track: a delete over that span removes it.
        const g = gateOf(L.track), a = g && finite(g.a) ? g.a : -Infinity, b = g && finite(g.b) ? g.b : Infinity;
        if (n.f0 <= b && n.f1 >= a) inside = ch.keys.slice();
      }
      if (!inside.length) continue;
      const left = ch.keys.some(k => !k.ctx && k.f < n.f0 - EPS), right = ch.keys.some(k => !k.ctx && k.f > n.f1 + EPS), adds = [];
      if (left || right) {
        const def = X.control(id), value = f => (L.track ? evalChannel(ch, zero(def), f, def.type) : evalAt(L.char, id, f));
        if (n.f0 - 1 >= 0 && keyIndex(ch, n.f0 - 1) < 0) adds.push({ f: n.f0 - 1, v: cloneVal(value(n.f0 - 1)) });
        if ((right || n.f1 + 1 <= p.length) && keyIndex(ch, n.f1 + 1) < 0) { const e = easeBefore(ch.keys, n.f1 + 1); adds.push({ f: n.f1 + 1, v: cloneVal(value(n.f1 + 1)), ...(e !== undefined ? { e } : {}) }); }
      }
      plan.push({ id, inside, adds });
    }
    return plan;
  }
  function applyDelete(L, plan) {
    const chans = layerChannels(L);
    let removed = 0;
    for (const { id, inside, adds } of plan) {
      const ch = chans[id];
      ch.keys = ch.keys.filter(k => !inside.includes(k));
      removed += inside.filter(k => !k.ctx).length;
      for (const a of adds) putKey(chans, id, a.f, a.v, a.e);
      if (!hasUserKeys(ch)) delete chans[id];
    }
    return removed;
  }
  function deleteRange(sel = {}, { quiet = false } = {}) {
    const n = normSelection(sel);
    if (n.error) return fail(n.error, quiet);
    if (n.L.track && n.L.track.locked) return fail(`The track “${n.L.track.name}” is locked.`, quiet);
    const plan = planDelete(n);
    if (!plan.length) return fail(`No keys of the selected channels lie in frames ${n.f0}–${n.f1} of ${layerName(n.L)}.`, quiet);
    changed("before-delete", { layer: n.L.track ? n.L.track.id : "base" });
    const removed = applyDelete(n.L, plan);
    commit("keys");
    changed("delete", { layer: n.L.track ? n.L.track.id : "base" });
    if (!quiet) toast(`Deleted ${plural(removed, "key")} of ${plural(plan.length, "channel")} in frames ${n.f0}–${n.f1} of ${layerName(n.L)}.`);
    return { ok: true, removed, channels: plan.length };
  }

  // Cut: copy, then delete (one undo step).
  function cut(sel = {}, { quiet = false } = {}) {
    const n = normSelection(sel);
    if (n.error) return fail(n.error, quiet);
    if (n.L.track && n.L.track.locked) return fail(`The track “${n.L.track.name}” is locked.`, quiet);
    const clip = makeClip(n);
    if (clip.error) return fail(clip.error, quiet);
    const plan = planDelete(n);
    localClip = clip;
    const shared = store.set(clip);
    changed("before-delete", { layer: n.L.track ? n.L.track.id : "base" });
    const removed = applyDelete(n.L, plan);
    commit("keys");
    changed("delete", { layer: n.L.track ? n.L.track.id : "base" });
    if (!quiet) toast(`Cut ${plural(removed, "key")} of ${plural(Object.keys(clip.channels).length, "channel")} from ${layerName(n.L)}, frames ${n.f0}–${n.f1}${shared ? " (clipboard of all tabs)" : " (this tab only)"}.`);
    return { ok: true, removed, channels: Object.keys(clip.channels).length, shared };
  }

  // A new track from the clipboard: keys at tc0 + df (the clipboard cursor on the target cursor),
  // values from mapValue (default: as copied).
  //   gate on    limited to the span [tc0, tc1] by its weight curve; the keys of the range and the
  //              context keys (kept as such), so the track reproduces the source exactly in the span;
  //   gate off   no weight curve; the keys of the range and keys on its ends, so outside the span
  //              the track holds the first and last value of the selection.
  function trackFromClip(clip, t, { mode, name, weight = 1, gate = true, mapValue = null, skipEnum = false }) {
    const { ci, c, cv, tc } = t, tc0 = tc - cv.cursorOffset, tc1 = tc0 + cv.length;
    if (tc0 < 0) return { error: spanError(tc0, cv.cursorOffset) };
    const channels = {}, targets = [], skipped = cv.skipped.slice();
    for (const id of Object.keys(cv.channels)) {
      const cc = cv.channels[id];
      if ((skipEnum || mode === "additive") && cc.type === "enum") { skipped.push(id); continue; }
      const keys = (gate ? exactKeys(cc) : mergeKeys(cc)).map(k => ({ f: tc0 + k.df, v: mapValue ? mapValue(cc, k.v) : cloneVal(k.v),
        ...(k.e !== undefined ? { e: cloneVal(k.e) } : {}), ...(gate && k.ctx ? { ctx: 1 } : {}) }));
      channels[id] = { keys, ...(cc.interp ? { interp: cc.interp } : {}) };
      targets.push(id);
    }
    if (!targets.length) return { error: "No channel of the clipboard can go on this track (grip shapes cannot be added)." };
    if (gate) channels["track.weight"] = gateChannel(tc0, tc1);
    return {
      track: { id: newId("trk"), name, char: c.id, enabled: true, mute: false, solo: false, locked: false, mode, weight, targets, channels, color: nextColor(c.id) },
      span: [tc0, tc1], skipped, ci,
    };
  }
  function pushTrack(made, reason, message, quiet, kind = "info") {
    project().tracks = project().tracks || [];
    project().tracks.push(made.track);
    const soloed = joinSolo(made.track);
    const extended = extendTo(made.span[1]);
    commit(reason);
    changed("add", { id: made.track.id });
    if (!quiet) toast(message + soloNote(soloed, project().chars[made.ci]) + (extended ? ` The timeline was extended to frame ${project().length}.` : "") + (made.skipped.length ? ` Left out: ${made.skipped.join(", ")}.` : ""), kind);
    return { ok: true, id: made.track.id, span: made.span, channels: made.track.targets.length, skipped: made.skipped, extended, soloed };
  }

  // Paste as new track, its cursor on the target cursor: an override track, or an additive track when
  // the clipboard holds the offsets of an additive track (opts.mode chooses otherwise).
  function pasteTrack(opts = {}) {
    const quiet = !!opts.quiet, clip = readClip();
    if (!clip) return fail("The pose clipboard is empty. Copy a pose selection first (Ctrl+C on a TRACKS row).", quiet);
    const t = pasteTarget(opts, clip);
    if (t.error) return fail(t.error, quiet);
    const offsets = clip.source && clip.source.mode === "additive";
    const mode = opts.mode === "additive" || opts.mode === "override" ? opts.mode : offsets ? "additive" : "override";
    const made = trackFromClip(clip, t, { mode, name: opts.name || `Paste: ${clip.source.name} (${clip.clip})`, gate: opts.gate !== undefined ? !!opts.gate : state.paste.gate });
    if (made.error) return fail(made.error, quiet);
    const note = offsets && mode === "additive" ? ` It is additive because the clipboard holds the offsets of the additive track “${clip.source.name}”.`
      : offsets ? ` The clipboard holds the offsets of the additive track “${clip.source.name}”; as an override track they replace the pose instead of adding to it.`
        : mode === "additive" ? " The clipboard holds absolute values; this additive track adds them." : "";
    const res = pushTrack(made, "tracks", `Pasted ${plural(made.track.targets.length, "channel")} as the new ${mode} track “${made.track.name}”, frames ${made.span[0]}–${made.span[1]}.${note}`, quiet,
      offsets !== (mode === "additive") ? "warn" : "info");
    return { ...res, mode };
  }

  // Clone: copy the pose selection and paste it as a new track of the same mode (the base gives an
  // override track) at the target cursor.
  function cloneSelection(sel = {}, opts = {}) {
    const quiet = !!opts.quiet, n = normSelection(sel);
    if (n.error) return fail(n.error, quiet);
    const c = copy(sel, { quiet: true });
    if (!c.ok) return fail(c.error, quiet);
    const clip = readClip(), t = pasteTarget(opts, clip);
    if (t.error) return fail(t.error, quiet);
    const mode = n.L.track ? n.L.track.mode : "override";
    const made = trackFromClip(clip, t, { mode, name: opts.name || `Clone of ${n.L.track ? n.L.track.name : "base"} ${n.f0}–${n.f1}`, gate: opts.gate !== undefined ? !!opts.gate : state.paste.gate });
    if (made.error) return fail(made.error, quiet);
    return pushTrack(made, "tracks", `Cloned ${plural(made.track.targets.length, "channel")} of ${layerName(n.L)} (${n.f0}–${n.f1}) to the new ${mode} track “${made.track.name}” at frame ${t.tc}.`, quiet);
  }

  // The layer that receives Merge and Overlay with "bake": the active layer of the wrestler.
  function targetLayer(ci, opts) {
    if (opts && opts.layer !== undefined) return layerOf(ci, opts.layer);
    const t = activeTrack(ci);
    return layerOf(ci, t ? t.id : "base");
  }

  // Merge: writes the clipboard keys (inside the range, with the boundary keys) into the active layer,
  // the clipboard cursor on the target cursor, overwriting keys on the same frames. No arithmetic: the
  // values are written as copied (converted to this frame rate and rig scale).
  function merge(opts = {}) {
    const quiet = !!opts.quiet, clip = readClip();
    if (!clip) return fail("The pose clipboard is empty. Copy a pose selection first (Ctrl+C on a TRACKS row).", quiet);
    const t = pasteTarget(opts, clip);
    if (t.error) return fail(t.error, quiet);
    const L = targetLayer(t.ci, opts);
    if (!L) return fail("The target layer does not exist.", quiet);
    if (L.track && L.track.locked) return fail(`The track “${L.track.name}” is locked.`, quiet);
    const tc0 = t.tc - t.cv.cursorOffset;
    if (tc0 < 0) return fail(spanError(tc0, t.cv.cursorOffset), quiet);
    const chans = layerChannels(L), skipped = t.cv.skipped.slice(), frames = new Set();
    let keys = 0, overlaps = 0, channels = 0, maxF = 0, added = 0;
    changed("before-merge", { layer: L.track ? L.track.id : "base" });           // e.g. a recovery snapshot
    for (const id of Object.keys(t.cv.channels)) {
      const cc = t.cv.channels[id];
      if (L.track && L.track.mode === "additive" && cc.type === "enum") { skipped.push(id); continue; }
      channels++;
      for (const k of mergeKeys(cc)) {
        const f = tc0 + k.df;
        if (putKey(chans, id, f, k.v, k.e, { interp: cc.interp })) overlaps++;
        keys++; maxF = Math.max(maxF, f); frames.add(f);
      }
      if (L.track && !L.track.targets.includes(id)) { L.track.targets.push(id); added++; }
    }
    if (!channels) return fail("No channel of the clipboard can be merged into this layer.", quiet);
    const extended = extendTo(maxF);
    commit("keys");
    changed("merge", { layer: L.track ? L.track.id : "base" });
    // Merge does no arithmetic, so the toast says when the clipboard and the layer hold different
    // kinds of values: offsets of an additive track written into an absolute layer, or the reverse.
    const offsets = clip.source && clip.source.mode === "additive", intoAdditive = !!L.track && L.track.mode === "additive";
    const mismatch = offsets === intoAdditive ? null : offsets ? "offsets-into-absolute" : "absolute-into-additive";
    const kindNote = mismatch === "absolute-into-additive" ? " The clipboard holds absolute values; this additive track adds them."
      : mismatch ? ` The clipboard holds the offsets of the additive track “${clip.source.name}”, and ${layerName(L)} stores absolute values: the merged keys are offsets, not poses (Ctrl+Z undoes the merge).` : "";
    const idle = L.track ? idleNote(L.track, [...frames]) : { text: "", keys: 0 };
    if (!quiet) toast(`Merged ${plural(keys, "key")} of ${plural(channels, "channel")} into ${layerName(L)} at frame ${t.tc}: ${overlaps ? `${plural(overlaps, "key")} overlapped and ${overlaps === 1 ? "was" : "were"} overwritten` : "no overlaps"}.`
      + (added ? ` ${plural(added, "channel")} added to the track targets.` : "") + (extended ? ` The timeline was extended to frame ${project().length}.` : "") + kindNote + idle.text, mismatch || idle.text ? "warn" : "info");
    return { ok: true, keys, channels, overlaps, extended, skipped, layer: L.track ? L.track.id : "base", cursor: t.tc, mismatch, idle: idle.keys };
  }
  // Keys written into track t on `frames` that will not play, as a note for the toast: the track does
  // not play at all, or its weight curve is 0 on some of the frames. { text, keys } (keys: frames
  // without effect).
  function idleNote(t, frames) {
    if (!acting(t)) return { keys: frames.length, text: ` “${t.name}” does not play (${t.enabled === false ? "it is disabled" : t.mute ? "it is muted" : "another track is soloed"}), so these keys have no effect until it does.` };
    const off = frames.filter(f => weightCurve(t, f) <= 0).length;
    return { keys: off, text: off ? ` ${plural(off, "frame")} of the merged keys ${off === 1 ? "lies" : "lie"} where the weight curve of “${t.name}” is 0, so ${off === 1 ? "it has" : "they have"} no effect there.` : "" };
  }

  // Overlay / Blend: relative re-basing (design 3). For every clipboard channel
  //   delta(t) = src(from + t) - src(cursor)            t in [0, length]
  //   result(tc0 + t) = target(tc0 + t) + w * delta(t)  tc0 = target cursor - (cursor - from)
  // The default output is a new additive track whose keys are the source keys minus the anchor
  // value, gated to the span [tc0, tc0 + length] by its weight curve, with the weight w: the target
  // data stays as it is, the composite changes only inside the span, and the weight slider is the blend.
  // "Bake into active layer" writes the same result as keys of the active layer instead: the layer's
  // own value plus w * delta / gain, where gain is how far the composite moves per unit of the
  // layer value (the layer's weight times 1 - weight of every override track above it that keys
  // the channel; see layerGain), so the composite becomes target + w * delta. Keys go on the frames of
  // the layer keys and of the clipboard keys inside the span and on the span ends, or on every
  // frame with "sample every frame"; keys on tc0 - 1 and tc1 + 1 keep the values next to the span.
  // A bake is refused (bakeRefusal) where it could not give that result: a layer that does not
  // play or has no weight on a frame of the span, a channel overridden by a track above at full
  // weight, or an override layer that does not animate a channel yet (it would then hold that
  // channel on the whole timeline, which changes the animation outside the span).
  // Anchor "key": the zero point of the relative data is the target key nearest to the cursor inside
  // the span (frame k): delta(t) = src(from + t) - src(from + k - tc0), so the overlay adds nothing on
  // that keyed pose of the target. The span itself stays where the target cursor puts it.
  function overlay(opts = {}) {
    const quiet = !!opts.quiet, clip = readClip();
    if (!clip) return fail("The pose clipboard is empty. Copy a pose selection first (Ctrl+C on a TRACKS row).", quiet);
    const t = pasteTarget(opts, clip);
    if (t.error) return fail(t.error, quiet);
    const w = Math.max(0, Math.min(1, finite(opts.weight) ? opts.weight : state.paste.weight));
    const anchor = opts.anchor === "key" || (opts.anchor === undefined && state.paste.anchor === "key") ? "key" : "cursor";
    const output = (opts.output || state.paste.output) === "bake" ? "bake" : "track";
    const sample = opts.sample !== undefined ? !!opts.sample : state.paste.sample;
    const ids = Object.keys(t.cv.channels).filter(id => t.cv.channels[id].type !== "enum");
    const skipped = t.cv.skipped.concat(Object.keys(t.cv.channels).filter(id => t.cv.channels[id].type === "enum"));
    if (!ids.length) return fail("The clipboard holds no channel that can be blended (grip shapes cannot be blended).", quiet);
    const L = output === "bake" ? targetLayer(t.ci, opts) : null;
    if (output === "bake" && !L) return fail("The target layer does not exist.", quiet);
    if (L && L.track && L.track.locked) return fail(`The track “${L.track.name}” is locked.`, quiet);
    const tc0 = t.tc - t.cv.cursorOffset, tc1 = tc0 + t.cv.length;
    if (tc0 < 0) return fail(spanError(tc0, t.cv.cursorOffset), quiet);
    let note = t.cv.cursorOffset ? ` The selection cursor (${plural(t.cv.cursorOffset, "frame")} after the start of the selection) lies on the target cursor, frame ${t.tc}.` : "", keyAt = null;
    if (anchor === "key") {
      const near = nearestKey(t.ci, L, ids, t.tc, [tc0, tc1]);
      if (near === null) note += " The target has no keys in these channels inside the span; the value at the cursor is the anchor.";
      else { keyAt = near; note += ` Anchor: the target key on frame ${near}, where the overlay adds nothing.`; }
    }
    // The value of the source that delta is measured from: at the source cursor, or (anchor "key")
    // at the frame of the source that lands on the target key.
    const anchorOf = (id, cc) => {
      if (keyAt === null) return cc.anchor;
      const def = X.control(id), ch = { keys: exactKeys(cc).map(k => ({ f: k.df, v: k.v, ...(k.e !== undefined ? { e: k.e } : {}) })), ...(cc.interp ? { interp: cc.interp } : {}) };
      return evalChannel(ch, zero(def), keyAt - tc0, def.type);
    };
    const anchors = {};
    for (const id of ids) anchors[id] = anchorOf(id, t.cv.channels[id]);
    const name = `Overlay: ${clip.source.name} (${clip.clip})`;
    if (output === "track") {
      const idOf = new Map(ids.map(id => [t.cv.channels[id], id]));
      const made = trackFromClip(clip, t, { mode: "additive", name, weight: w, gate: true, mapValue: (cc, v) => subV(v, anchors[idOf.get(cc)]), skipEnum: true });
      if (made.error) return fail(made.error, quiet);
      const res = pushTrack(made, "tracks", `Overlay added as the additive track “${made.track.name}” on ${t.c.name}: frames ${tc0}–${tc1}, blend ${Math.round(w * 100)} %. The target keys are unchanged; the track weight is the blend.${note}`, quiet);
      return { ...res, cursor: t.tc, weight: w, anchor, anchorKey: keyAt, output };
    }
    // Bake: check that the result can show, compute every value, then write.
    const chans = layerChannels(L), p = project(), writes = [], deltas = {};
    for (const id of ids) {
      const cc = t.cv.channels[id];
      deltas[id] = { keys: exactKeys(cc).map(k => ({ f: tc0 + k.df, v: subV(k.v, anchors[id]), ...(k.e !== undefined ? { e: k.e } : {}) })), ...(cc.interp ? { interp: cc.interp } : {}) };
    }
    const deltaAt = (id, f) => { const def = X.control(id); return evalChannel(deltas[id], zero(def), f, def.type); };
    const refusal = bakeRefusal(L, ids, deltaAt, tc0, tc1, w);
    if (refusal) return fail(refusal, quiet);
    changed("before-bake", { layer: L.track ? L.track.id : "base" });
    let lowest = 1;
    for (const id of ids) {
      const cc = t.cv.channels[id];
      const frames = new Set([tc0, tc1]);
      if (sample) for (let f = tc0; f <= tc1; f++) frames.add(f);
      else {
        for (const k of mergeKeys(cc)) frames.add(tc0 + k.df);
        if (hasKeys(chans[id])) for (const k of chans[id].keys) if (!k.ctx && k.f >= tc0 - EPS && k.f <= tc1 + EPS) frames.add(k.f);
      }
      const values = [...frames].sort((a, b) => a - b).map(f => {
        const g = layerGain(L, id, f), own = layerOwn(L, id, f);
        if (g < GAIN_MIN) return [f, cloneVal(own)];                       // the delta is 0 here (bakeRefusal)
        lowest = Math.min(lowest, g);
        return [f, addV(own, mulV(deltaAt(id, f), w / g))];
      });
      // Frames next to the span keep their values (the layer holds its end values beyond its keys).
      const edges = [tc0 - 1, tc1 + 1].filter(f => f >= 0 && f <= p.length && keyIndex(chans[id], f) < 0).map(f => [f, cloneVal(layerOwn(L, id, f))]);
      writes.push({ id, values, edges, interp: cc.interp });
    }
    let keys = 0;
    for (const { id, values, edges, interp } of writes) {
      for (const [f, v] of values) { putKey(chans, id, f, v, undefined, { interp, keepEase: true }); keys++; }
      for (const [f, v] of edges) putKey(chans, id, f, v, undefined, { interp, keepEase: true });
      if (L.track && !L.track.targets.includes(id)) L.track.targets.push(id);
    }
    const extended = extendTo(tc1);
    commit("keys");
    changed("bake", { layer: L.track ? L.track.id : "base" });
    const divided = lowest < 1 - 1e-9 ? ` The values were divided by the effective weight of ${layerName(L)} on each frame (lowest ${+(lowest * 100).toFixed(1)} %), so the result equals the overlay.` : "";
    if (!quiet) toast(`Overlay baked into ${layerName(L)}: ${plural(keys, "key")} on ${plural(writes.length, "channel")}, frames ${tc0}–${tc1}, blend ${Math.round(w * 100)} %${sample ? ", every frame" : ""}.${divided}${note}${extended ? ` The timeline was extended to frame ${p.length}.` : ""}`);
    return { ok: true, keys, channels: writes.length, span: [tc0, tc1], cursor: t.tc, weight: w, anchor, anchorKey: keyAt, output, skipped, extended, gain: lowest };
  }

  // How far the composite of channel id moves on frame f when the own value of layer L moves by one
  // (per component; the composite is affine in it, see EXT12.compositeOf): the weight of the layer
  // (1 for the base; 0 for a track that does not play), times 1 - weight of every override track
  // evaluated after the layer that keys the channel. Additive tracks above do not change it.
  const GAIN_MIN = 1e-3;
  function layerGain(L, id, f) {
    const list = X.activeTracks(project(), L.char.id);
    let i = 0, g = 1;
    if (L.track) { i = list.indexOf(L.track) + 1; if (!i) return 0; g = X.trackWeight(L.track, f); }
    for (; i < list.length && g > 0; i++) if (list[i].mode !== "additive" && hasKeys(list[i].channels[id])) g *= 1 - X.trackWeight(list[i], f);
    return g;
  }
  const labelOf = id => (X.control(id) ? X.control(id).label : id);
  const listIds = ids => ids.slice(0, 3).map(labelOf).join(", ") + (ids.length > 3 ? ` and ${ids.length - 3} more` : "");
  const bigger = v => (Array.isArray(v) ? Math.max(...v.map(Math.abs)) : Math.abs(v));
  // Why a bake of the overlay (w * delta on frames tc0..tc1) into layer L cannot give the overlay
  // result, as the text of the refusal; null when it can.
  function bakeRefusal(L, ids, deltaAt, tc0, tc1, w) {
    const t = L.track, span = `frames ${tc0}–${tc1}`, alt = "Use the output “New additive track”";
    if (t && !acting(t)) {
      const why = t.enabled === false ? ["it is disabled", "enable"] : t.mute ? ["it is muted", "unmute"] : ["another track of this wrestler is soloed", "solo"];
      return `The overlay cannot be baked into “${t.name}”: ${why[0]}, so the result would not show. ${alt}, or ${why[1]} the track first.`;
    }
    if (t && t.mode === "override") {
      const missing = ids.filter(id => !hasKeys(t.channels[id]));
      if (missing.length) return `The overlay cannot be baked into “${t.name}”: this override track does not animate ${listIds(missing)}, so the bake would make it hold ${missing.length === 1 ? "that channel" : "these channels"} on the whole timeline and change the animation outside ${span}. ${alt}, or bake into the base or an additive track.`;
    }
    if (w <= 0) return null;
    for (const id of ids) for (let f = tc0; f <= tc1; f++) {
      if (layerGain(L, id, f) >= GAIN_MIN || bigger(deltaAt(id, f)) < 1e-9) continue;
      if (t && X.trackWeight(t, f) < GAIN_MIN) return `The overlay cannot be baked into “${t.name}”: its weight is 0 on frame ${f} (the span is ${span}), so the result would not show there. ${alt}, or raise the weight of the track there.`;
      const list = X.activeTracks(project(), L.char.id), above = list.slice(t ? list.indexOf(t) + 1 : 0).filter(x => x.mode !== "additive" && hasKeys(x.channels[id]));
      const top = above.reduce((a, x) => (!a || X.trackWeight(x, f) > X.trackWeight(a, f) ? x : a), null);
      return `The overlay cannot be baked into ${layerName(L)}: ${labelOf(id)} is overridden on frame ${f} by the track “${top ? top.name : "?"}” at full weight, so the result would not show there. ${alt}, or make “${top ? top.name : "that track"}” the active layer.`;
    }
    return null;
  }
  // Nearest key frame to f among the given channels of a layer (or, without a layer, of the base and
  // every track of the wrestler), inside [span[0], span[1]] when a span is given; the earlier frame on
  // a tie.
  function nearestKey(ci, L, ids, f, span = null) {
    const c = project().chars[ci], sources = L ? [layerChannels(L)] : [c.channels, ...tracksOf(c.id).map(t => t.channels)];
    let best = null;
    for (const chans of sources) for (const id of ids) {
      if (!hasKeys(chans[id])) continue;
      for (const k of chans[id].keys) {
        if (k.ctx) continue;
        const g = Math.round(k.f);
        if (span && (g < span[0] || g > span[1])) continue;
        if (best === null || Math.abs(g - f) < Math.abs(best - f) || (Math.abs(g - f) === Math.abs(best - f) && g < best)) best = g;
      }
    }
    return best;
  }

  // Runs an operation from the user interface; failures are already reported by a toast.
  function run(fn) {
    try { return fn(); } catch (err) { report("an operation failed", err); toast(`The track operation failed: ${err.message}`, "error"); return { ok: false, error: err.message }; }
  }

  // ---- the TRACKS lane of the timeline ----------------------------------------------------------------------
  // Rows per wrestler: a header row (collapse triangle, "TRACKS", a + button; its body is the base
  // layer for range selection) and one row per track. Shown while the Tracks tab is open and, in the
  // other tabs, for wrestlers that have tracks.
  const BADGES = [["mode", 142], ["mute", 158], ["solo", 174], ["locked", 190]];
  const BADGE_W = 14;
  const badgeAt = x => { for (const [name, x0] of BADGES) if (x >= x0 && x < x0 + BADGE_W) return name; return null; };
  const ellipsis = (g, s, w) => { if (g.measureText(s).width <= w) return s; while (s.length > 1 && g.measureText(s + "…").width > w) s = s.slice(0, -1); return s + "…"; };
  const acting = t => X.activeTracks(project(), t.char).includes(t);
  const hasRange = () => state.sel.from !== null || state.sel.to !== null;
  const rowLayer = row => (row.kind === "head" ? "base" : row.track);

  function keyAtRow(row, h) {
    const t = trackById(row.track);
    if (!t) return null;
    let best = null, d = 7;
    for (const f of poseFrames(t)) { const dx = Math.abs(h.tl.x(f) - h.x); if (dx < d) { d = dx; best = f; } }
    return best;
  }

  const lane = {
    id: "tracks", order: 10,
    rows(view) {
      const rows = [], p = project();
      if (!p || app.tab === "contacts") return rows;
      p.chars.forEach((c, ci) => {
        const list = tracksOf(c.id);
        if ((!list.length && app.tab !== "tracks") || view.collapsed.has(c.id)) return;
        const key = `tracks:${c.id}`, act = activeTrack(ci);
        rows.push({ at: ci, key, label: "TRACKS", ci, kind: "head", count: list.length, selected: !act && app.tab === "tracks" && app.sel.ci === ci });
        if (!view.collapsed.has(key)) for (const t of list) rows.push({ at: ci, key: `track:${t.id}`, label: t.name, ci, kind: "track", track: t.id, selected: act === t });
      });
      return rows;
    },
    drawLabel(g, row, geom) {
      const { y, h, mid } = geom;
      g.textBaseline = "middle";
      if (row.kind === "head") {
        g.fillStyle = row.selected ? "#1c2a33" : "#1b1f26"; g.fillRect(0, y, LABEL_W, h);
        const closed = geom.tl.collapsed.has(row.key);
        g.fillStyle = "#c9d1db"; g.beginPath();
        if (closed) { g.moveTo(12, y + 6); g.lineTo(18, mid); g.lineTo(12, y + h - 6); } else { g.moveTo(10, y + 8); g.lineTo(20, y + 8); g.lineTo(15, y + h - 7); }
        g.fill();
        g.font = "600 11px Inter, system-ui, sans-serif"; g.fillStyle = "#e6eaf0"; g.fillText("TRACKS", 30, mid + 1);
        g.font = "11px Inter, system-ui, sans-serif"; g.fillStyle = row.selected ? "#7fe3f5" : "#6b7582";
        g.fillText(row.selected ? "base active" : row.count ? String(row.count) : "none", 82, mid + 1);
        g.strokeStyle = "#8f99a6"; g.lineWidth = 1.4; g.beginPath();
        const px = LABEL_W - 14;
        g.moveTo(px - 4, mid); g.lineTo(px + 4, mid); g.moveTo(px, mid - 4); g.lineTo(px, mid + 4); g.stroke();
        return;
      }
      const t = trackById(row.track);
      if (!t) return;
      g.fillStyle = row.selected ? "#1c2a33" : geom.index % 2 ? "#15191e" : "#171b21"; g.fillRect(0, y, LABEL_W, h);
      const on = acting(t);
      g.globalAlpha = on ? 1 : 0.5;
      g.fillStyle = t.color; g.fillRect(30, mid - 4, 8, 8);
      g.font = (row.selected ? "600 " : "") + "12px Inter, system-ui, sans-serif"; g.fillStyle = row.selected ? "#7fe3f5" : "#c9d1db";
      g.fillText(ellipsis(g, t.name, 96), 44, mid + 1);
      g.globalAlpha = 1;
      g.font = "700 9.5px Inter, system-ui, sans-serif";
      for (const [name, x0] of BADGES) {
        const lit = name === "mode" ? true : !!t[name];
        const col = name === "mode" ? (t.mode === "additive" ? "#a3e635" : "#38bdf8") : name === "mute" ? "#f87171" : name === "solo" ? "#fbbf24" : "#c084fc";
        g.fillStyle = lit && name !== "mode" ? col : "#232830"; g.fillRect(x0, mid - 6.5, BADGE_W, 13);
        g.strokeStyle = name === "mode" ? col : lit ? col : "#343b46"; g.lineWidth = 1; g.strokeRect(x0 + .5, mid - 6, BADGE_W - 1, 12);
        g.fillStyle = name === "mode" ? col : lit ? "#14171c" : "#6b7582";
        const s = name === "mode" ? (t.mode === "additive" ? "A" : "O") : name === "mute" ? "M" : name === "solo" ? "S" : "L";
        g.fillText(s, x0 + (BADGE_W - g.measureText(s).width) / 2, mid + 1);
      }
    },
    draw(g, row, geom) {
      const c = project().chars[row.ci];
      if (!c) return;
      const { y, h, mid, x } = geom, s = state.sel, mine = s.char === c.id && s.source === rowLayer(row);
      if (mine && hasRange()) {
        const f0 = Math.min(s.from ?? s.to, s.to ?? s.from), f1 = Math.max(s.from ?? s.to, s.to ?? s.from);
        g.fillStyle = state.focus ? "rgba(34,211,238,.20)" : "rgba(34,211,238,.11)"; g.fillRect(x(f0), y + 1, Math.max(2, x(f1) - x(f0)), h - 2);
        g.fillStyle = "#22d3ee"; g.fillRect(x(f0) - 1, y + 1, 2, h - 2); g.fillRect(x(f1) - 1, y + 1, 2, h - 2);
      }
      if (row.kind === "head") {
        if (!tracksOf(c.id).length && !(mine && hasRange())) {
          g.font = "11px Inter, system-ui, sans-serif"; g.fillStyle = "#6b7582"; g.textBaseline = "middle";
          g.fillText("Base layer · Alt+drag selects a range for the pose operations · + adds a track", geom.left + 10, mid + 1);
        }
      } else {
        const t = trackById(row.track);
        if (!t) return;
        g.globalAlpha = acting(t) ? 1 : 0.4;
        // frames where the weight is 0: the track has no effect there
        const wch = t.channels["track.weight"];
        if ((finite(t.weight) && t.weight === 0) || hasKeys(wch)) {
          const fa = Math.max(Math.floor(geom.tl.f(geom.left)), -1), fb = Math.min(Math.ceil(geom.tl.f(geom.right)), project().length + 1);
          g.fillStyle = "rgba(0,0,0,.33)";
          let run = null;                                            // first frame of the current run of zero weight
          for (let f = fa; f <= fb + 1; f++) {
            const off = f <= fb && X.trackWeight(t, f) === 0;
            if (off && run === null) run = f;
            else if (!off && run !== null) { g.fillRect(x(run - .5), y, x(f - .5) - x(run - .5), h); run = null; }
          }
        }
        const frames = poseFrames(t);
        if (frames.length > 1) { g.fillStyle = t.color + "44"; g.fillRect(x(frames[0]), mid - 3, x(frames[frames.length - 1]) - x(frames[0]), 6); }
        const dragging = gesture && gesture.type === "keys" ? gesture.df : 0;
        for (const f of frames) {
          const sel = isKeySelected(t.id, f), xx = x(f + (sel ? dragging : 0));
          g.beginPath(); g.moveTo(xx, mid - 5.5); g.lineTo(xx + 5.5, mid); g.lineTo(xx, mid + 5.5); g.lineTo(xx - 5.5, mid); g.closePath();
          g.fillStyle = sel ? "#ffffff" : "#14171c"; g.fill();
          g.strokeStyle = sel ? "#22d3ee" : t.color; g.lineWidth = 1.5; g.stroke();
        }
        if (hasKeys(wch)) {
          g.fillStyle = "#e6eaf0";
          for (const k of wch.keys) if (k.f >= 0) { g.beginPath(); g.arc(x(k.f), y + h - 3.5, 2, 0, 7); g.fill(); }
        }
        g.globalAlpha = 1;
      }
      if (mine && s.cursor !== null) {
        const xc = Math.round(x(s.cursor)) + .5;
        g.strokeStyle = "#fbbf24"; g.lineWidth = 1.2; g.setLineDash([3, 2]);
        g.beginPath(); g.moveTo(xc, y + 1); g.lineTo(xc, y + h - 1); g.stroke(); g.setLineDash([]);
        g.fillStyle = "#fbbf24"; g.beginPath(); g.moveTo(xc - 4, y + 1); g.lineTo(xc + 4, y + 1); g.lineTo(xc, y + 6); g.closePath(); g.fill();
      }
      if (gesture && gesture.type === "box") {
        const bx = Math.min(gesture.x0, gesture.x1), by = Math.min(gesture.y0, gesture.y1);
        g.strokeStyle = "#22d3ee"; g.lineWidth = 1; g.setLineDash([4, 3]);
        g.strokeRect(bx + .5, by + .5, Math.abs(gesture.x1 - gesture.x0), Math.abs(gesture.y1 - gesture.y0)); g.setLineDash([]);
        g.fillStyle = "rgba(34,211,238,.08)"; g.fillRect(bx, by, Math.abs(gesture.x1 - gesture.x0), Math.abs(gesture.y1 - gesture.y0));
      }
    },
    cursor(e, h) {
      if (h.inLabel) return h.row.kind === "track" && badgeAt(h.x) && badgeAt(h.x) !== "mode" ? "pointer" : h.row.kind === "head" && (h.x < 26 || h.x >= LABEL_W - 26) ? "pointer" : "default";
      if (e.altKey) return "col-resize";
      return h.row.kind === "track" && keyAtRow(h.row, h) !== null ? "pointer" : "crosshair";
    },
    down(e, h) {
      state.focus = true;
      if (e.button !== 0) return false;
      const row = h.row, c = project().chars[row.ci];
      if (h.inLabel) {
        if (row.kind === "head") {
          if (h.x < 26) h.tl.toggleCollapse(row.key);
          else if (h.x >= LABEL_W - 26) run(() => addTrack({ ci: row.ci }));
          else { if (app.sel.ci !== row.ci) selectControl(row.ci); setActive(row.ci, null); }
          return true;
        }
        const t = trackById(row.track);
        if (!t) return true;
        const b = badgeAt(h.x);
        if (b && b !== "mode") run(() => updateTrack(t.id, { [b]: !t[b] }, { quiet: true }));
        else { if (app.sel.ci !== row.ci) selectControl(row.ci); setActive(row.ci, t.id); }
        return true;
      }
      if (e.altKey) {
        gesture = { type: "range", row, f0: Math.max(0, Math.min(project().length, h.frame)), x0: h.x, moved: false };
        return true;
      }
      if (row.kind === "track") {
        const f = keyAtRow(row, h);
        if (f !== null) {
          if (e.shiftKey) {
            if (isKeySelected(row.track, f)) state.keys = state.keys.filter(k => !(k.track === row.track && Math.abs(k.f - f) < EPS));
            else state.keys.push({ track: row.track, f });
          } else if (!isKeySelected(row.track, f)) state.keys = [{ track: row.track, f }];
          gesture = { type: "keys", x0: h.x, df: 0, plan: movePlan() };
          selected();
          refreshPanel();
          return true;
        }
      }
      gesture = { type: "box", x0: h.x, y0: h.y, x1: h.x, y1: h.y, add: e.shiftKey, ci: c ? row.ci : app.sel.ci };
      return true;
    },
    move(e, h) {
      if (!gesture) return;
      if (gesture.type === "keys") { const df = clampMove(gesture.plan, (h.x - gesture.x0) / h.tl.ppf); if (df !== gesture.df) { gesture.df = df; redraw(); } }
      else if (gesture.type === "box") { gesture.x1 = Math.max(LABEL_W, Math.min(h.tl.w, h.x)); gesture.y1 = Math.max(RULER_H, Math.min(h.tl.hh, h.y)); redraw(); }
      else if (gesture.type === "range") {
        if (Math.abs(h.x - gesture.x0) > 3) gesture.moved = true;
        if (gesture.moved) {
          const c = project().chars[gesture.row.ci], f1 = Math.max(0, Math.min(project().length, h.frame));
          state.sel.char = c.id; state.sel.source = rowLayer(gesture.row); state.sel.from = Math.min(gesture.f0, f1); state.sel.to = Math.max(gesture.f0, f1);
          if (state.sel.cursor === null || state.sel.cursor < state.sel.from || state.sel.cursor > state.sel.to) state.sel.cursor = state.sel.from;
          redraw();
        }
      }
    },
    up(e, h) {
      const g = gesture;
      gesture = null;
      if (!g) return;
      if (g.type === "keys") { if (g.df) run(() => moveKeys(g.df)); else redraw(); return; }
      if (g.type === "range") {
        const c = project().chars[g.row.ci];
        if (!g.moved) { state.sel.char = c.id; state.sel.source = rowLayer(g.row); state.sel.cursor = g.f0; }
        selectionChanged();
        return;
      }
      // box: a click clears the selection and moves the playhead, as on the base rows
      if (Math.abs(g.x1 - g.x0) < 4 && Math.abs(g.y1 - g.y0) < 4) {
        if (!g.add && state.keys.length) { state.keys = []; selected(); refreshPanel(); }
        setFrame(Math.max(0, Math.min(project().length, h.frame)));
        redraw();
        return;
      }
      const x0 = Math.min(g.x0, g.x1), x1 = Math.max(g.x0, g.x1), y0 = Math.min(g.y0, g.y1), y1 = Math.max(g.y0, g.y1), out = [];
      h.tl.rows.forEach((r, i) => {
        if (r.lane !== lane || r.kind !== "track") return;
        const cy = h.tl.rowY(i) + ROW_H / 2, t = trackById(r.track);
        if (!t || cy < y0 || cy > y1) return;
        for (const f of poseFrames(t)) { const xx = h.tl.x(f); if (xx >= x0 && xx <= x1) out.push({ track: t.id, f }); }
      });
      selectKeys(out, { add: g.add });
    },
    cancel() { gesture = null; redraw(); },
    dblclick(e, h) {
      if (h.row.kind !== "track" || !h.inLabel || badgeAt(h.x)) return false;
      const t = trackById(h.row.track), name = t && prompt("Track name", t.name);
      if (name) run(() => updateTrack(t.id, { name }));
      return true;
    },
  };
  X.timelineLanes.add(lane);

  // ---- keyboard ------------------------------------------------------------------------------------------
  // Registered on window in the capture phase, so it runs before the base handlers (window keydown and
  // the timeline canvas); a key it handles is stopped there. Scope:
  //   lane        the last press on the timeline was on a TRACKS row and the timeline has the focus
  //   tab         the Tracks tab is open, no base key is selected and the last selection the user
  //               made was one of this extension (track keys or the range; EXT12.selectionOwner),
  //               not a notify, a contact or a key of another lane
  //   Ctrl+C        copy (lane; elsewhere Ctrl+C keeps its base meaning, copy the selected base keys;
  //                 the frame of both wrestlers is Ctrl+Shift+C of ext-1.1);
  //                 without a range, the selected track keys give the range (From key selection)
  //   Ctrl+X        cut (lane; tab while a range is selected)
  //   Delete, Backspace   the selected track keys, else the range of the pose selection (lane; tab
  //                 while track keys or a range are selected)
  //   Ctrl+V, Ctrl+Shift+V  merge (lane; Ctrl+Shift+V also in the tab) when the pose clipboard holds
  //                 the newest copy; when the key clipboard of the base (Ctrl+C on base keys,
  //                 Ctrl+Shift+C) is newer, the base paste runs
  //   Alt+V         overlay / blend          Alt+Shift+V   paste as new track       (everywhere)
  //   Escape        cancels a drag on the lane
  // A held key (auto-repeat) does not repeat the commands that make tracks or keys.
  const KEY_CLIP = "motion-editor.clipboard.v1";      // the key clipboard of ext-1.1 (entry "keys")
  function poseClipNewest() {
    const clip = readClip();
    if (!clip) return false;
    let keys = null;
    // EXT.clipEntry also sees a key copy that the storage refused (it stays in this tab).
    try { keys = typeof EXT === "object" && EXT.clipEntry ? EXT.clipEntry("keys") : (JSON.parse(localStorage.getItem(KEY_CLIP) || "{}") || {}).keys; } catch (err) { keys = null; }
    return !(keys && Array.isArray(keys.items) && keys.items.length && (keys.at || 0) > (clip.at || 0));
  }
  function onKey(e) {
    if (X.isTypingTarget(e) || !project()) return;
    const mod = e.ctrlKey || e.metaKey, key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const owner = X.selectionOwner, mine = owner === null || owner === "tracks";
    const inLane = state.focus && tl && document.activeElement === tl.cv, inTab = app.tab === "tracks" && !app.selKeys.length && mine;
    const take = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    let handled = false;
    if (key === "Escape" && gesture) { gesture = null; redraw(); handled = true; }
    else if (mod && !e.altKey && !e.shiftKey && key === "c" && inLane) { run(() => { if (!hasRange() && state.keys.length) fromKeySelection(); return copy(); }); handled = true; }
    else if (mod && !e.altKey && !e.shiftKey && key === "x" && (inLane || (inTab && hasRange()))) { if (!e.repeat) run(() => cut()); handled = true; }
    else if (!mod && !e.altKey && (key === "Delete" || key === "Backspace") && (inLane || (inTab && (state.keys.length || hasRange())))) {
      if (!e.repeat) run(() => (state.keys.length ? deleteKeys() : deleteRange()));
      handled = true;
    }
    else if (mod && !e.altKey && key === "v" && (e.shiftKey ? inLane || inTab : inLane) && poseClipNewest()) { if (!e.repeat) run(() => merge()); handled = true; }
    else if (!mod && e.altKey && e.code === "KeyV") { if (!e.repeat) run(() => (e.shiftKey ? pasteTrack() : overlay())); handled = true; }
    if (handled) take();
  }
  // A press anywhere outside the lane takes the keyboard from it (the lane's own press runs later
  // and takes it back).
  document.addEventListener("pointerdown", () => { if (state.focus) { state.focus = false; redraw(); } }, true);

  // ---- the Tracks tab --------------------------------------------------------------------------------------
  let syncers = [];                   // frame-dependent parts of the panel: { sync() }
  const check = (label, value, onChange, title = "") => {
    const input = el("input", { type: "checkbox", checked: !!value, onchange: () => onChange(input.checked) });
    return el("label.check", { title }, input, label);
  };
  const kv = (label, node) => el("div.kv", null, el("label", null, label), node);
  const isControl = target => !!(target && target.closest && target.closest("input,select,button,textarea,.slider,.num,label"));

  // Rebuilds the panel while it is on screen; otherwise marks it, and the next visit rebuilds it.
  // Does nothing once another builder has replaced the tab (EXT12.addTab).
  function refreshPanel({ force = false } = {}) {
    if (!panel || !project() || (tabEntry && tabEntry.build !== buildTab)) return;
    if (app.tab !== "tracks" && !force) { panel.dataset.stale = "1"; return; }
    const body = panel.querySelector(".insp-body"), top = body ? body.scrollTop : 0;
    try { buildPanel(); }
    catch (err) { report("the Tracks tab could not be built", err); toast(`The Tracks tab could not be built: ${err.message}`, "error"); }
    const nb = panel.querySelector(".insp-body");
    if (nb) nb.scrollTop = top;
    delete panel.dataset.stale;
  }

  function buildPanel() {
    clearEl(panel);
    syncers = [];
    const p = project(), ci = Math.min(app.sel.ci, p.chars.length - 1), c = p.chars[ci], list = tracksOf(c.id), act = activeTrack(ci);
    panel.append(
      el("div.insp-head", null, icon("curve", 15), el("b", null, "Tracks"), el("span.grow"),
        el("span.hint", null, `${c.name} · ${plural(list.length, "track")} · editing ${act ? `“${act.name}”` : "base"}`)),
      el("div.insp-body", null, layersSection(ci, c, list, act), targetsSection(ci, c), selectionSection(ci, c), clipboardSection(), pasteSection(ci, c, act)));
    syncPanel();
  }
  function syncPanel() { for (const s of syncers) { try { s.sync(); } catch (err) { report("a panel value could not be updated", err); } } }

  function layersSection(ci, c, list, act) {
    const p = project();
    const wrestler = selectBox(p.chars.map((ch, i) => [i, ch.name]), ci, v => selectControl(+v), { title: "Wrestler whose tracks are shown (also selects the wrestler)" });
    const layer = selectBox([["", "Base"], ...list.map(t => [t.id, t.name])], act ? act.id : "", v => setActive(ci, v || null),
      { title: "Layer that receives gizmo, inspector and K / Shift+K edits of the channels it targets" });
    const cards = list.map((t, i) => trackCard(ci, t, i, list.length, act === t));
    return section(`LAYERS · ${c.name.toUpperCase()}`, [
      el("div.kvrow", null, kv("Wrestler", wrestler), kv("Active layer", layer)),
      el("div.btnrow", null,
        btn("Override track", () => run(() => addTrack({ ci, mode: "override" })), { icon: "plus", cls: "mini grow", title: "New track whose values replace the layers below (weight = how much)" }),
        btn("Additive track", () => run(() => addTrack({ ci, mode: "additive" })), { icon: "plus", cls: "mini grow", title: "New track whose values are added to the layers below" })),
      cards.length ? el("div.trk-list", null, cards)
        : el("div.note", null, "No tracks yet. A track is a layer on top of the base animation that animates the channels it targets. New tracks target the selected control and become the active layer."),
      el("div.note", null, act ? `Edits of ${plural(act.targets.length, "target channel")} go to “${act.name}” (${act.mode === "additive" ? "stored relative to the layers below" : "stored as values"}); every other channel edits the base.`
        : "The base is the active layer: edits change the base channels. Click a track (here or on its timeline row) to edit it instead."),
    ]);
  }

  // Preview of a weight on the frame on screen: the composite of every channel of the track, sent to
  // the solver as live overrides of that frame (marked, so the override filters leave them as they are).
  function previewWeight(t, w) {
    const ci = charIndex(t.char);
    if (ci < 0) return;
    const was = t.weight, f = app.frame, items = [];
    t.weight = w;
    try {
      for (const id of Object.keys(t.channels)) {
        if (id === "track.weight" || !hasKeys(t.channels[id]) || !X.control(id)) continue;
        items.push({ ci, id, v: cloneVal(X.compositeOf(project(), ci, id, f)), mode: "key", trackWeight: t.id });
      }
    } finally { t.weight = was; }
    app.live = (app.live || []).filter(o => !o.trackWeight).concat(items);
    core.Ro("draft");
  }
  function endWeightPreview() { if (app.live && app.live.some(o => o.trackWeight)) app.live = app.live.filter(o => !o.trackWeight); }

  function trackCard(ci, t, index, count, isActive) {
    const name = el("input.text", { value: t.name, title: "Track name", onchange: () => run(() => updateTrack(t.id, { name: name.value })), onkeydown: e => e.stopPropagation() });
    const color = el("input.trk-color", { type: "color", value: t.color, title: "Colour", onchange: () => run(() => updateTrack(t.id, { color: color.value })) });
    const mode = selectBox([["override", "Override"], ["additive", "Additive"]], t.mode, v => run(() => updateTrack(t.id, { mode: v })), { title: "Override replaces the layers below; additive adds to them" });
    const flag = (label, field, title) => btn(label, () => run(() => updateTrack(t.id, { [field]: !t[field] }, { quiet: true })), { cls: `mini trk-flag f-${field}${t[field] ? " on" : ""}`, title });
    const enabled = btn("", () => run(() => updateTrack(t.id, { enabled: t.enabled === false }, { quiet: true })), { icon: "eye", cls: `mini icononly trk-flag f-enabled${t.enabled !== false ? " on" : ""}`, title: t.enabled !== false ? "Enabled: click to disable" : "Disabled: click to enable" });
    // weight: static multiplier (slider) and the keyable weight curve at the playhead
    let preview = null;
    const wNum = numField({ value: Math.round(t.weight * 100), min: 0, max: 100, step: 1, unit: "%", width: 58, onCommit: v => run(() => updateTrack(t.id, { weight: v / 100 }, { quiet: true })) });
    // While the slider moves, the frame on screen is previewed with live overrides (one solve of that
    // frame); the project is compiled once, when the slider is let go.
    const wSlider = slider({ value: Math.round(t.weight * 100), min: 0, max: 100, step: 1,
      onInput: v => { wNum.set(v); if (preview === null) preview = t.weight; previewWeight(t, v / 100); },
      onCommit: v => { const before = preview === null ? t.weight : preview; preview = null; t.weight = before; endWeightPreview(); run(() => updateTrack(t.id, { weight: v / 100 }, { quiet: true })); } });
    const curveNum = numField({ value: weightCurve(t, app.frame), min: 0, max: 100, step: 1, unit: "%", width: 58, onCommit: v => run(() => keyWeight(t.id, app.frame, v)) });
    const curveKey = el("button.keybtn.trk", { title: "Add / remove a key of the weight curve on this frame", style: { "--trk": t.color },
      onclick: () => run(() => (keyIndex(t.channels["track.weight"], app.frame) >= 0 ? unkeyWeight(t.id) : keyWeight(t.id))) }, icon("key", 13));
    syncers.push({ sync: () => { const ch = t.channels["track.weight"]; curveNum.set(weightCurve(t, app.frame)); curveKey.classList.toggle("on", keyIndex(ch, app.frame) >= 0); curveKey.classList.toggle("anim", hasKeys(ch)); } });
    const labels = t.targets.map(id => (X.control(id) ? X.control(id).label : id));
    const summary = t.targets.length ? `${plural(t.targets.length, "target")}: ${labels.slice(0, 4).join(", ")}${labels.length > 4 ? ", …" : ""}` : "no targets yet";
    const nKeys = keyCount(t);
    const status = t.enabled === false ? "disabled" : t.mute ? "muted" : !acting(t) ? "not playing (another track is soloed)" : "";
    return el(`div.contact.trk-card${isActive ? ".sel" : ""}${t.enabled === false || t.mute || !acting(t) ? ".off" : ""}`,
      { "data-track": t.id, onclick: e => { if (!isControl(e.target) && !isActive) setActive(ci, t.id); } },
      el("div.contact-head", null, color, name, mode, enabled, flag("M", "mute", "Mute: the track is not played"), flag("S", "solo", "Solo: only soloed tracks of this wrestler are played"),
        flag("L", "locked", "Lock: the keys of the track cannot be changed")),
      el("div.trk-body", null,
        el("div.row", null, el("label", null, "Weight"), wSlider, wNum),
        el("div.row", null, el("label", { title: "The weight curve (0–100 %) multiplies the weight; keyed like a control" }, "Weight curve"), el("span.grow.dim", null, hasKeys(t.channels["track.weight"]) ? `${plural(t.channels["track.weight"].keys.length, "key")}` : "not animated"), curveNum, curveKey),
        el("div.trk-meta", null,
          el("span.grow.dim", { title: t.targets.join(", ") }, `${summary} · ${plural(nKeys, "key")}${status ? ` · ${status}` : ""}`),
          btn("Targets…", () => { state.picker.track = t.id; refreshPanel(); const s = panel.querySelector(".trk-targets"); if (s) { s.classList.remove("closed"); s.scrollIntoView({ block: "nearest" }); } }, { cls: "mini", title: "Choose the channels this track animates" }),
          btn("", () => run(() => moveTrack(t.id, -1)), { icon: "chevron", cls: "mini icononly trk-up", title: "Move up (evaluated earlier)", disabled: index === 0 }),
          btn("", () => run(() => moveTrack(t.id, 1)), { icon: "chevron", cls: "mini icononly trk-down", title: "Move down (evaluated later)", disabled: index === count - 1 }),
          btn("", () => run(() => duplicateTrack(t.id)), { icon: "copy", cls: "mini icononly", title: "Duplicate" }),
          btn("", () => run(() => removeTrack(t.id)), { icon: "trash", cls: "mini icononly", title: "Delete track (undoable)" }))));
  }

  function targetsSection(ci, c) {
    const t = trackById(state.picker.track) || activeTrack(ci);
    if (!t || t.char !== c.id) return section("TARGETS", [el("div.note", null, "Choose a track (Targets… on its card, or make it the active layer) to pick the controls and bones it animates.")], { open: false });
    const F = state.picker.filter, chosen = new Set(t.targets), additive = t.mode === "additive";
    const set = ids => run(() => updateTrack(t.id, { targets: ids }, { quiet: true }));
    const shown = X.allChannelIds(ci).filter(id => { const k = channelKind(id); return k && F[k]; });
    const groups = new Map(REGIONS.map(([k]) => [k, []]));
    for (const id of shown) groups.get(regionOf(ci, id)).push(id);
    const used = id => hasKeys(t.channels[id]);
    const blocks = REGIONS.filter(([k]) => groups.get(k).length).map(([k, label]) => {
      const ids = groups.get(k), on = ids.filter(id => chosen.has(id)).length;
      const all = el("input", { type: "checkbox", checked: on === ids.length, onchange: () => set(all.checked ? [...new Set([...t.targets, ...ids.filter(id => !(additive && X.control(id).type === "enum"))])] : t.targets.filter(id => !ids.includes(id))) });
      if (on && on < ids.length) all.indeterminate = true;
      return el("div.tgt-group", null,
        el("label.check.tgt-head", null, all, el("b", null, label), el("span.hint", null, `${on}/${ids.length}`)),
        el("div.tgt-items", null, ids.map(id => {
          const def = X.control(id), blocked = additive && def.type === "enum";
          const box = el("input", { type: "checkbox", checked: chosen.has(id), disabled: blocked, onchange: () => set(box.checked ? [...t.targets, id] : t.targets.filter(x => x !== id)) });
          return el(`label.check.tgt.k-${channelKind(id)}${used(id) ? ".used" : ""}`, { title: `${id}${blocked ? " (an additive track cannot hold a grip shape)" : ""}${used(id) ? " · keyed in this track" : ""}` }, box, def.label.replace(/^FK /, ""));
        })));
    });
    const node = section(`TARGETS · ${t.name.toUpperCase()}`, [
      el("div.chiprow", null,
        check("Position", F.position, v => { F.position = v; refreshPanel(); }, "Distances: hand and foot targets, root, pelvis, bone offsets"),
        check("Direction", F.direction, v => { F.direction = v; refreshPanel(); }, "Rotations: pelvis, chest, head, wrists, foot yaw and roll, swivels, bone rotations"),
        check("Other", F.other, v => { F.other = v; refreshPanel(); }, "Fingers, grip shape, IK/FK blends, body follow")),
      el("div.btnrow", null,
        btn("Selected control", () => set([...new Set([...t.targets, ...controlIds(app.sel.control).filter(id => !(additive && X.control(id).type === "enum"))])]), { cls: "mini grow", title: "Add the channels of the control selected in the viewport" }),
        btn("All shown", () => set([...new Set([...t.targets, ...shown.filter(id => !(additive && X.control(id).type === "enum"))])]), { cls: "mini grow" }),
        btn("None shown", () => set(t.targets.filter(id => !shown.includes(id))), { cls: "mini grow" })),
      el("div.tgt-list", null, blocks),
      el("div.note", null, `${plural(t.targets.length, "channel")} targeted; underlined channels hold keys in this track. Removing a target keeps its keys (the track still plays them) but edits go to the base again.`),
    ]);
    node.classList.add("trk-targets");
    return node;
  }

  function selectionSection(ci, c) {
    const s = state.sel, p = project(), info = selectionInfo();
    const owner = s.char ? charIndex(s.char) : ci, oc = p.chars[owner >= 0 ? owner : ci];
    const layers = [["base", "Base"], ...tracksOf(oc.id).map(t => [t.id, t.name])];
    const source = selectBox(layers, s.source, v => setSelection({ source: v, char: oc.id }), { title: "Layer the pose data is taken from" });
    const who = selectBox(p.chars.map((ch, i) => [ch.id, ch.name]), oc.id, v => setSelection({ char: v, source: "base" }));
    const field = (key, title) => numField({ value: s[key] === null ? (key === "cursor" ? (s.from ?? app.frame) : app.frame) : s[key], min: 0, max: p.length, step: 1, width: 0, onCommit: v => setSelection({ [key]: v, char: oc.id }) });
    const here = key => btn("", () => setSelection({ [key]: app.frame, char: oc.id }), { icon: "pin", cls: "mini icononly", title: `Set to the playhead (frame ${app.frame})` });
    const scope = selectBox([["all", "All channels"], ["control", "Selected control"], ["track", "Active track targets"]],
      s.targets === null ? "all" : typeof s.targets === "string" ? s.targets : "all", v => setSelection({ targets: v === "all" ? null : v }));
    const text = info.error ? info.error : `${plural(info.ids.length, "channel")} of ${layerName(info.L)} · ${plural(info.keys, "key")} in frames ${info.f0}–${info.f1} (${info.f1 - info.f0 + 1} frames) · cursor ${info.fc}${info.fc !== info.f0 ? ` (+${info.fc - info.f0})` : ""}`;
    const kinds = s.filter;
    return section("POSE SELECTION", [
      el("div.kvrow", null, kv("Wrestler", who), kv("Source layer", source)),
      el("div.kvrow.trk-range", null,
        kv("From", el("div.trk-f", null, field("from"), here("from"))), kv("To", el("div.trk-f", null, field("to"), here("to"))), kv("Cursor", el("div.trk-f", null, field("cursor"), here("cursor")))),
      el("div.chiprow", null,
        check("Position", kinds.position, v => setSelection({ filter: { position: v } })), check("Direction", kinds.direction, v => setSelection({ filter: { direction: v } })),
        check("Other", kinds.other, v => setSelection({ filter: { other: v } }))),
      el("div.row", null, el("label", null, "Channels"), el("div.grow", null, scope)),
      el("div.btnrow", null,
        btn("Whole clip", () => setSelection({ from: 0, to: p.length, char: oc.id }), { cls: "mini grow" }),
        btn("From key selection", () => fromKeySelection(), { cls: "mini grow", title: "Range of the selected keys (track keys, else the base keys of the timeline)" }),
        btn("Clear", () => setSelection({ from: null, to: null, cursor: null }), { cls: "mini grow" })),
      el(`div.note${info.error ? ".warn" : ""}`, null, text),
    ]);
  }
  // The range (and layer) of the selected track keys, or of the base keys selected on the timeline.
  function fromKeySelection() {
    if (state.keys.length) {
      const t = trackById(state.keys[0].track), frames = state.keys.filter(k => k.track === t.id).map(k => k.f);
      return setSelection({ char: t.char, source: t.id, from: Math.min(...frames), to: Math.max(...frames), cursor: Math.min(...frames) });
    }
    if (app.selKeys.length) {
      const ci = app.selKeys[0].ci, frames = app.selKeys.filter(k => k.ci === ci).map(k => k.f);
      const ids = [...new Set(app.selKeys.filter(k => k.ci === ci).flatMap(k => core.bo(k.g).map(d => d.id)))];
      return setSelection({ ci, source: "base", from: Math.min(...frames), to: Math.max(...frames), cursor: Math.min(...frames), targets: ids });
    }
    toast("No keys are selected on the timeline.", "warn");
    return null;
  }

  const ago = t => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 90 ? `${Math.round(s)} s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`; };
  function clipboardSection() {
    const clip = readClip();
    const what = clip ? `${plural(Object.keys(clip.channels).length, "channel")} · ${clip.length + 1} frames at ${clip.fps} fps · ${clip.source.name} of ${clip.charName} · “${clip.clip}” · ${clip.tab === ((window.EXT && EXT.TAB) || "") ? "this tab" : "another tab"} · ${ago(clip.at)}` : "empty";
    return section("POSE CLIPBOARD (ALL TABS)", [
      el("div.kvline", null, el("span", null, "Holds"), el("b", null, what)),
      el("div.btnrow", null,
        btn("Copy", () => run(() => copy()), { icon: "copy", cls: "mini grow", title: "Copy the pose selection (Ctrl+C on a TRACKS row)" }),
        btn("Cut", () => run(() => cut()), { cls: "mini grow", title: "Copy, then delete the selection (Ctrl+X)" }),
        btn("Delete", () => run(() => deleteRange()), { icon: "trash", cls: "mini grow", title: "Delete the keys of the selection; the frames next to it keep their values (Delete)" }),
        btn("Clone", () => run(() => cloneSelection()), { cls: "mini grow", title: "Copy, then paste as a new track of the same mode at the target cursor" })),
      el("div.note", null, "Copies hold the keys inside the range with keys on its ends and the value at the cursor. Another tab pastes them at its frame rate; distances follow the size of its character."),
    ]);
  }

  function pasteSection(ci, c, act) {
    const P = state.paste, p = project();
    const at = numField({ value: finite(P.cursor) ? P.cursor : app.frame, min: 0, max: p.length * 4, step: 1, width: 70, onCommit: v => { P.cursor = v; refreshPanel(); } });
    const follow = check("Playhead", !finite(P.cursor), v => { P.cursor = v ? null : app.frame; refreshPanel(); }, "The target cursor follows the playhead");
    syncers.push({ sync: () => { if (!finite(P.cursor)) at.set(app.frame); } });
    const blendNum = numField({ value: Math.round(P.weight * 100), min: 0, max: 100, step: 1, unit: "%", width: 58, onCommit: v => { P.weight = v / 100; blend.set(v); } });
    const blend = slider({ value: Math.round(P.weight * 100), min: 0, max: 100, step: 1, onInput: v => blendNum.set(v), onCommit: v => { P.weight = v / 100; } });
    const anchor = selectBox([["cursor", "Target value at the cursor"], ["key", "Nearest target key to the cursor"]], P.anchor, v => { P.anchor = v; });
    const output = selectBox([["track", "New additive track (non-destructive)"], ["bake", "Bake into the active layer"]], P.output, v => { P.output = v; refreshPanel(); });
    const sample = check("Sample every frame", P.sample, v => { P.sample = v; }, "Bake a key on every frame of the span, so the baked result equals the overlay track exactly");
    if (P.output !== "bake") sample.classList.add("dim");
    sample.querySelector("input").disabled = P.output !== "bake";
    const hint = P.output === "bake" ? bakeHint(ci) : null;
    return section(`PASTE INTO ${c.name.toUpperCase()} · ${act ? act.name.toUpperCase() : "BASE"}`, [
      el("div.row", null, el("label", null, "Target cursor"), at, follow),
      check("Limit pasted tracks to the span", P.gate, v => { P.gate = v; }, "New tracks get a weight curve that is 0 outside the pasted frames"),
      el("div.btnrow", null,
        btn("Merge", () => run(() => merge()), { icon: "insert", cls: "mini grow", title: "Write the clipboard keys into the active layer; keys on the same frames are overwritten (Ctrl+Shift+V)" }),
        btn("Paste as new track", () => run(() => pasteTrack()), { icon: "plus", cls: "mini grow", title: "A new track with the clipboard keys: override, or additive when they were copied from an additive track (Alt+Shift+V)" })),
      el("div.trk-sub", null, "OVERLAY / BLEND"),
      el("div.row", null, el("label", null, "Blend"), blend, blendNum),
      el("div.row", null, el("label", null, "Anchor"), el("div.grow", null, anchor)),
      el("div.row", null, el("label", null, "Output"), el("div.grow", null, output)),
      hint ? el(`div.note${hint.warn ? ".warn" : ""}.trk-bake`, null, hint.text) : null,
      sample,
      el("div.btnrow", null, btn("Overlay / Blend", () => run(() => overlay()), { icon: "curve", cls: "accent-o grow", title: "Add the source motion relative to its cursor on top of the target from the target cursor (Alt+V)" })),
      el("div.note", null, "Overlay makes the source relative to its cursor (source − source at the cursor) and adds it, times the blend, to the target from the target cursor on, for exactly the length of the selection. The default output is a new additive track, so the target keys stay as they are and the track weight is the blend."),
    ]);
  }

  // What the paste section says about a bake into the active layer of wrestler ci with the current
  // clipboard: { text, warn } when the bake would be refused or its values are scaled, else null.
  // (The frame-by-frame checks of bakeRefusal need the target cursor and run when the bake runs.)
  function bakeHint(ci) {
    const clip = readClip(), L = targetLayer(ci);
    if (!clip || !L || !L.track) return null;
    const t = L.track;
    if (!acting(t)) return { warn: true, text: `“${t.name}” does not play (${t.enabled === false ? "disabled" : t.mute ? "muted" : "another track is soloed"}): a bake into it is refused.` };
    if (t.mode === "override") {
      const cv = convertClip(clip, ci), missing = Object.keys(cv.channels).filter(id => cv.channels[id].type !== "enum" && !hasKeys(t.channels[id]));
      if (missing.length) return { warn: true, text: `“${t.name}” (override) does not animate ${listIds(missing)}. A bake would change the animation outside the span, so it is refused: bake into the base or an additive track instead.` };
    }
    if (t.weight < 1) return { warn: false, text: `“${t.name}” has the weight ${Math.round(t.weight * 100)} %: baked values are divided by it, so the result equals the overlay.` };
    return null;
  }

  // ---- inspector: the layer the edits of the selected wrestler go to --------------------------------
  X.addInspectorSection("tracks", ci => {
    const p = project(), c = p && p.chars[ci];
    if (!c) return null;
    const list = tracksOf(c.id);
    if (!list.length) return null;
    const act = activeTrack(ci);
    const pick = selectBox([["", "Base"], ...list.map(t => [t.id, t.name])], act ? act.id : "", v => setActive(ci, v || null), { title: "Layer that receives the edits of the channels it targets" });
    const rows = [el("div.row", null, el("label", null, "Edit layer"), el("div.grow", null, pick))];
    if (act) {
      const ids = controlIds(app.sel.control), mine = ids.filter(id => routed(ci, id));
      const missing = ids.filter(id => !mine.includes(id) && !(act.mode === "additive" && X.control(id).type === "enum"));
      rows.push(el(`div.note${act.locked || act.mute || act.enabled === false ? ".warn" : ""}`, null,
        `${act.locked ? "Locked: edits are refused. " : act.mute || act.enabled === false ? "This track is muted or disabled: its edits are not visible. " : ""}`
        + `${mine.length} of ${ids.length} channels of this control go to “${act.name}” (${act.mode}${act.weight < 1 ? `, weight ${Math.round(act.weight * 100)} %` : ""}); the others edit the base. Key buttons in the track colour belong to the track.`));
      if (missing.length && !act.locked) rows.push(el("div.btnrow", null, btn(`Add ${plural(missing.length, "channel")} of this control to “${act.name}”`, () => run(() => updateTrack(act.id, { targets: [...act.targets, ...missing] }, { quiet: true })), { cls: "mini grow" })));
    }
    return section("TRACK LAYER", rows, { open: !!act });
  });

  // ---- state that refers to project data ---------------------------------------------------------------------
  // After undo, redo, Open or a deleted track, drops what no longer exists.
  // The active track of a wrestler that goes away is remembered and made active again when undo or
  // redo brings it back (until the user chooses another layer). A pose selection whose wrestler or
  // source track goes away is dropped (range and cursor cleared): it is never moved to another layer.
  function prune() {
    const p = project();
    if (!p) return;
    let changedActive = false;
    for (const [cid, tid] of [...state.active]) {
      const t = trackById(tid);
      if (!t || t.char !== cid || charIndex(cid) < 0) { state.active.delete(cid); state.lost.set(cid, tid); changedActive = true; }
    }
    for (const [cid, tid] of [...state.lost]) {
      const t = trackById(tid);
      if (state.active.has(cid)) state.lost.delete(cid);
      else if (t && t.char === cid && charIndex(cid) >= 0) { state.active.set(cid, tid); state.lost.delete(cid); changedActive = true; }
    }
    if (changedActive) { saveActive(); selected(); }
    state.keys = state.keys.filter(k => { const t = trackById(k.track); return t && poseFrames(t).some(f => Math.abs(f - k.f) < EPS); });
    const dropRange = () => { state.sel.source = "base"; state.sel.from = state.sel.to = state.sel.cursor = null; };
    if (state.sel.char && charIndex(state.sel.char) < 0) { state.sel.char = null; dropRange(); }
    if (state.sel.source !== "base") { const t = trackById(state.sel.source); if (!t || (state.sel.char && t.char !== state.sel.char)) dropRange(); }
    if (state.picker.track && !trackById(state.picker.track)) state.picker.track = null;
  }
  // The active layer of every wrestler, kept per browser tab (sessionStorage) so a reload of the tab
  // goes on editing the same layer.
  const ACTIVE_KEY = "motion-editor.tracks.active.v1";
  function saveActive() {
    try { sessionStorage.setItem(ACTIVE_KEY, JSON.stringify({ active: Object.fromEntries(state.active), lost: Object.fromEntries(state.lost) })); } catch (err) { /* private mode: per page load only */ }
  }
  function loadActive() {
    let v = null;
    try { v = JSON.parse(sessionStorage.getItem(ACTIVE_KEY) || "null"); } catch (err) { v = null; }
    if (!isObj(v)) return;
    for (const src of [v.active, v.lost]) if (isObj(src)) for (const [cid, tid] of Object.entries(src)) if (typeof tid === "string" && !state.active.has(cid)) state.lost.set(cid, tid);
  }

  // ---- automation API (window.__editor.api.tracks) --------------------------------------------------------
  const quietly = opts => ({ ...(opts || {}), quiet: (opts && opts.quiet) !== false });
  const api = {
    list: (ci = app.sel.ci) => tracksOf(project().chars[ci].id).map(t => ({ id: t.id, name: t.name, mode: t.mode, weight: t.weight, enabled: t.enabled !== false, mute: !!t.mute, solo: !!t.solo, locked: !!t.locked, targets: t.targets.slice(), keys: keyCount(t), acting: acting(t) })),
    add: (opts = {}) => addTrack(quietly(opts)),
    update: (id, patch) => updateTrack(id, patch, { quiet: true }),
    duplicate: id => duplicateTrack(id, { quiet: true }),
    remove: id => removeTrack(id, { quiet: true }),
    move: (id, dir) => moveTrack(id, dir, { quiet: true }),
    setActive: (ci, id) => setActive(ci, id || null),
    active: (ci = app.sel.ci) => { const t = activeTrack(ci); return t ? t.id : null; },
    keyWeight: (id, f, v) => keyWeight(id, f, v, { quiet: true }),
    // pose selection and clipboard
    select: patch => setSelection(patch || {}),
    selection: () => clone(state.sel),
    selectionInfo: () => { const i = selectionInfo(); return i.error ? { error: i.error } : { ci: i.ci, layer: i.L.track ? i.L.track.id : "base", from: i.f0, to: i.f1, cursor: i.fc, ids: i.ids, keys: i.keys }; },
    copy: sel => copy(sel || {}, { quiet: true }),
    cut: sel => cut(sel || {}, { quiet: true }),
    delete: sel => deleteRange(sel || {}, { quiet: true }),
    deleteRange: sel => deleteRange(sel || {}, { quiet: true }),
    clone: (sel, opts) => cloneSelection(sel || {}, quietly(opts)),
    merge: opts => merge(quietly(opts)),
    overlay: opts => overlay(quietly(opts)),
    pasteTrack: opts => pasteTrack(quietly(opts)),
    clipboard: () => { const c = readClip(); return c ? clone(c) : null; },
    clearClipboard: () => { localClip = null; store.remove(); refreshPanel(); return true; },
    paste: patch => { if (isObj(patch)) Object.assign(state.paste, patch); refreshPanel(); return clone(state.paste); },
    // track keys
    keys: {
      select: (list, opts) => selectKeys(list, opts || {}),
      selected: () => state.keys.slice(),
      move: df => moveKeys(df, { quiet: true }),
      remove: () => deleteKeys({ quiet: true }),
    },
    // values, for checks: the layer value (what the inspector shows when the layer is active) and the
    // value a layer stores for a layer value
    layerValue: (ci, layer, id, f = app.frame) => { const L = layerOf(ci, layer); if (!L) return undefined; return L.track ? layerValue(ci, L.track, id, f) : evalAt(L.char, id, f); },
    ownValue: (ci, layer, id, f = app.frame) => { const L = layerOf(ci, layer); return L ? layerOwn(L, id, f) : undefined; },
    channelKind,
    regionOf: (ci, id) => regionOf(ci, id),
    state: () => ({ active: Object.fromEntries(state.active), keys: state.keys.slice(), selection: clone(state.sel), paste: clone(state.paste), focus: state.focus }),
  };

  // ---- styles -------------------------------------------------------------------------------------------
  const CSS = `
.keybtn.trk { color: var(--trk, #c084fc); opacity: .55; }
.keybtn.trk.anim { opacity: .85; }
.keybtn.trk.on { opacity: 1; filter: drop-shadow(0 0 3px var(--trk, #c084fc)); }
.p-tracks .trk-list { display: flex; flex-direction: column; gap: 6px; }
.p-tracks .trk-card .contact-head { gap: 4px; }
.p-tracks .trk-card.sel { border-color: var(--accent); box-shadow: inset 3px 0 0 var(--accent); }
.p-tracks .trk-card .select { width: 86px; flex: none; }
.p-tracks .trk-color { width: 16px; height: 16px; padding: 0; border: 0; background: none; cursor: pointer; flex: none; }
.p-tracks .trk-color::-webkit-color-swatch-wrapper { padding: 0; }
.p-tracks .trk-color::-webkit-color-swatch { border: 0; border-radius: 3px; }
.p-tracks .trk-flag { width: 24px; padding: 0; font-weight: 700; flex: none; color: var(--mute); }
.p-tracks .trk-flag.on.f-mute { color: #14171c; background: #f87171; border-color: #f87171; }
.p-tracks .trk-flag.on.f-solo { color: #14171c; background: #fbbf24; border-color: #fbbf24; }
.p-tracks .trk-flag.on.f-locked { color: #14171c; background: #c084fc; border-color: #c084fc; }
.p-tracks .trk-flag.on.f-enabled { color: var(--accent); }
.p-tracks .trk-body { display: flex; flex-direction: column; gap: 3px; padding: 0 8px 6px 10px; }
.p-tracks .trk-body .row > label { flex-basis: 86px; }
.p-tracks .trk-meta { display: flex; align-items: center; gap: 4px; min-height: 26px; }
.p-tracks .trk-meta .dim { font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.p-tracks .trk-up svg { transform: rotate(180deg); }
.p-tracks .tgt-list { display: flex; flex-direction: column; gap: 6px; max-height: 340px; overflow: auto; padding-right: 2px; }
.p-tracks .tgt-group { border: 1px solid var(--line); border-radius: 5px; padding: 4px 6px 5px; background: #171b21; }
.p-tracks .tgt-head { width: 100%; }
.p-tracks .tgt-head .hint { margin-left: auto; }
.p-tracks .tgt-items { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1px 10px; margin-top: 3px; }
.p-tracks .tgt { font-size: 12px; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.p-tracks .tgt.used { text-decoration: underline; text-decoration-color: var(--accent2); text-underline-offset: 3px; }
.p-tracks .tgt.k-position input { accent-color: #38bdf8; } .p-tracks .tgt.k-direction input { accent-color: #f472b6; } .p-tracks .tgt.k-other input { accent-color: #a3e635; }
.p-tracks .trk-range .kv { flex: 1 1 0; }
.p-tracks .trk-f { display: flex; gap: 2px; align-items: center; }
.p-tracks .trk-f .num { flex: 1 1 auto; }
.p-tracks .trk-sub { font-size: 11px; letter-spacing: .4px; color: var(--dim); margin-top: 4px; border-top: 1px solid var(--line); padding-top: 6px; }
.p-tracks .check.dim { opacity: .5; }
`;

  // ---- the Curves tab -----------------------------------------------------------------------------------
  // The curve editor of the core shows and edits the base channels of the selected wrestler. When a
  // track is the active layer, or a change made there is hidden by an override track at full
  // weight, the user is told so (the curves of a track are edited on the TRACKS lane, in the
  // inspector and with the gizmo).
  let curveSnap = null, curveNoteAt = 0;
  function snapCurves() {
    const c = project() && project().chars[app.sel.ci];
    curveSnap = c ? { ci: app.sel.ci, json: new Map(Object.entries(c.channels).map(([id, ch]) => [id, JSON.stringify(ch)])) } : null;
  }
  function curvesNote(text) {
    if (performance.now() - curveNoteAt < 4000) return;
    curveNoteAt = performance.now();
    toast(text, "warn");
  }
  // Why a change of the base channel `id` of wrestler ci does not show on frame f, or null.
  function hiddenBy(ci, id, f) {
    const c = project().chars[ci], act = routed(ci, id);
    if (act) return `the active layer is the track “${act.name}”, which receives this channel`;
    const over = X.activeTracks(project(), c.id).find(t => t.mode !== "additive" && hasKeys(t.channels[id]) && X.trackWeight(t, f) >= 1 - 1e-9);
    return over ? `it is overridden by the track “${over.name}” at full weight` : null;
  }
  function watchCurves() {
    listen("tab", () => {
      if (app.tab !== "curves") { curveSnap = null; return; }
      snapCurves();
      const t = activeTrack(app.sel.ci);
      if (t) curvesNote(`The Curves tab shows and edits the base layer. The active layer of ${project().chars[app.sel.ci].name} is the track “${t.name}”: edit its keys on the TRACKS lane, in the inspector or with the gizmo.`);
    });
    listen("selection", () => { if (app.tab === "curves") snapCurves(); });
    listen("project", reason => {
      if (app.tab !== "curves") return;
      const before = curveSnap;
      snapCurves();
      if (reason !== "keys" || !before || before.ci !== app.sel.ci) return;
      const c = project().chars[app.sel.ci], hidden = [];
      for (const [id, ch] of Object.entries(c.channels)) {
        if (before.json.get(id) === JSON.stringify(ch)) continue;
        const why = hiddenBy(app.sel.ci, id, app.frame);
        if (why) hidden.push([id, why]);
      }
      if (hidden.length) curvesNote(`The Curves tab edits the base layer: the change of ${hidden.map(([id]) => (X.control(id) ? X.control(id).label : id)).join(", ")} does not show, because ${hidden[0][1]}. Edit the track on the TRACKS lane, in the inspector or with the gizmo.`);
    });
  }

  // ---- start-up ------------------------------------------------------------------------------------------
  function init() {
    tl = window.__editor.tl;
    wrapGizmo(window.__editor.vp);
    document.head.append(el("style", null, CSS));
    tabEntry = X.addTab("tracks", "Tracks", buildTab, { keepOnContactSelect: true });
    window.addEventListener("keydown", onKey, true);
    loadActive();
    prune();
    listen("project", () => { prune(); refreshPanel(); });
    // Another selection (base keys, a notify, a contact, a key of another lane) takes the keyboard:
    // the track key selection is dropped. The range stays for the panel buttons, but Delete and
    // Ctrl+X in the tab no longer act on it (see onKey).
    X.on("selection-owner", owner => { if (owner !== "tracks" && state.keys.length) { state.keys = []; selected(); refreshPanel(); } });
    // On the Tracks tab the TRACKS rows are scrolled into view (they sit below the rows of the wrestlers).
    listen("tab", () => { if (app.tab === "tracks") { refreshPanel(); setTimeout(() => X.timelineLanes.reveal("tracks"), 0); } });
    listen("selection", () => { if (app.tab === "tracks") refreshPanel(); });
    listen("models", () => refreshPanel());
    listen("frame", () => { if (app.tab === "tracks") syncPanel(); });
    store.on(() => { if (app.tab === "tracks") refreshPanel(); });
    watchCurves();
    window.__editor.api.tracks = api;
    tl.draw();
    emitCore("selection");                                   // the inspector gains the TRACK LAYER section
  }

  MotionEditor.register("1.2 tracks: track layers, active-layer editing, pose clipboard and operations", init);
})();
