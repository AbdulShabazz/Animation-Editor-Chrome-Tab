/* =====================================================================================
   Motion Editor 1.2: the floor anchor
   -------------------------------------------------------------------------------------
   Each wrestler has an anchor: a handle that lies flat on the mat, half a metre behind
   the pelvis along the facing, joined to the spot under the pelvis by a thin line. It is
   separate from the body, so it is easy to grab, and it moves the whole wrestler:

     disc (four arrows)    drag: the wrestler moves on the mat (both horizontal axes)
     ring (curved arrows)  drag: the wrestler turns about the vertical axis through the pelvis
     Ctrl                  steps of 5 cm or 5 degrees
     Alt (at the press)    the whole clip moves: every Root Travel key and every mat pin
     Esc                   cancels the drag and restores everything

   What moves is Root Travel (root.pos, root.yaw) on the frame of the playhead, by the
   Auto Key rules of every control of the editor: the drag keys the frame when Auto Key is
   on or the frame has a key; without keys it changes the rest value; an animated channel
   without a key on the frame refuses the drag with a message. One drag is one undo step
   ("anchor").

   Contact pins. The pins of the wrestler are its enabled contacts that act on the frame:
   mat pins (feet, hands, knees, elbows) and grips on the opponent. During a drag they
   are in one of two states, and all of them together:

     held        every pin can still be held: the pinned limbs stay where they are and the
                 body moves over them. Nothing of the pins changes.
     released    the move makes a pin impossible to hold: the solver reports a contact
                 error for it, the pins pull the pelvis back from where the drag puts it
                 (more than TOL_SHIFT cm further than at the start), or a planted foot is
                 twisted more than TWIST_MAX degrees away from the facing. From then until
                 the end of the drag the pins travel with the wrestler as one rigid body
                 (the pose of the start of the drag, moved and turned), drawn in another
                 colour. On release each of them is stored where it is then: a mat pin at
                 its new place on the mat (same height, turned with the wrestler), a grip
                 with its offset to the held bone taken from the new placement.

   All pins are released together, not only the failing ones, so the result is always one
   of two clean cases (planted limbs with the body moved over them, or the unchanged pose
   at another place) and never a pose with one foot left behind. A pin has one place for
   its whole interval, so a pin stored at a new place is there on all its frames. (Body
   Follow with smoothing or lag reads the Root Travel of the neighbouring frames, which a
   key on one frame does not move, so the body may lean towards them; the pinned limbs
   still land where the move puts them.)

   Alt moves the whole clip instead: every key and the rest value of root.pos and root.yaw
   of the wrestler (base layer and tracks) and every mat pin of the wrestler go through the
   same move, and no key is added. Grips are left as they are: they are relative to the
   opponent.

   The anchor is an editing aid only. It stores nothing in the project (its place follows
   from the solved pose; whether it is shown is kept in localStorage), it is drawn in a
   group of its own that contact sheets hide, and no exporter reads it.

   Automation: window.__editor.api.anchor (info, state, move, begin, drag, end, cancel,
   show). api.anchor.move runs the code of a pointer drag: begin, update, end.

   Core patches: editor-src/patches/17-anchor.mjs (a solve request may carry the moved pins).
   ===================================================================================== */
(() => {
  "use strict";
  const core = MotionEditor.internals, X = EXT12;
  const { T, ya, nf } = core;
  const app = T, THREE = ya, Solver = nf;
  const live = name => (...a) => core[name](...a);
  const listen = live("Ue"), emitCore = live("Ze"), commit = live("$e"), toast = live("at"), el = live("I"), btn = live("Ie"),
    select = live("Kn"), markEdit = live("Co"), requestPose = live("Ro"), cancelLive = live("Pm"), commitLive = live("Im"),
    writeValue = live("Cm"), layerValue = live("Fn"), editMode = live("l_"), weightOf = live("lc"),
    makeState = live("To"), solveState = live("Eo"), withOverrides = live("h_"), qmul = live("ft"), qinv = live("Tn"), qrot = live("ct");
  const report = (what, err) => console.error(`Motion Editor 1.2 anchor: ${what}`, err);

  // ---- constants --------------------------------------------------------------------------------
  const UI_KEY = "motion-editor.anchor.ui.v1";
  const BEHIND = 50;                       // cm from the pelvis to the anchor, against the facing (times the rig scale)
  const R_MOVE = 10, R_TURN_IN = 12.5, R_TURN_OUT = 17;      // cm: the disc, and the ring around it (times the rig scale)
  const LIFT = 0.9;                        // cm above the mat, so the lines of the mat do not show through
  const TOL_SHIFT = 1;                     // cm the pins may pull the pelvis further than at the start of the drag
  const TOL_ERR = 0.5;                     // cm a contact error may grow
  const TWIST_MAX = 70;                    // degrees a planted foot may point away from the facing
  const SNAP_CM = 5, SNAP_DEG = 5;         // Ctrl
  const DEG = Math.PI / 180;
  const COLOR = { glyph: 0xffffff, ring: 0xdbe4ee, hot: 0x5eead4, susp: 0xff4d6d, clip: 0xfbbf24, ghost: 0x94a3b8 };
  const REFUSED = "Root Travel is animated but has no key on this frame. Turn on Auto Key, key the root control (K), or hold Alt to move every frame.";

  // ---- small maths ------------------------------------------------------------------------------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const len = v => (Array.isArray(v) ? Math.hypot(v[0], v[1], v[2]) : 0);
  const wrap180 = a => ((a % 360) + 540) % 360 - 180;
  const facing = deg => [Math.sin(deg * DEG), Math.cos(deg * DEG)];          // [x, z] of the direction a yaw faces
  const polar = (r, a) => [r * Math.sin(a), r * Math.cos(a)];
  const cloneVal = v => (Array.isArray(v) ? v.slice() : v);
  const num = v => (Number.isFinite(+v) ? +v : 0);
  const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
  const fmt = v => { const r = Math.round(v * 10) / 10; return (r > 0 ? "+" : r < 0 ? "−" : "") + Math.abs(r); };

  // The move of a drag as a map of the mat: a turn of `yaw` degrees about the vertical axis through
  // `pivot` ([x, z]), then a shift by (dx, dz). Heights are kept. A pure shift adds exactly (dx, dz).
  function transformOf(pivot, dx, dz, yaw) {
    if (!yaw) {
      return { dx, dz, yaw: 0, q: [0, 0, 0, 1], vector: v => v.slice(), point: v => [v[0] + dx, v[1], v[2] + dz], flat: v => [v[0] + dx, v[1] + dz] };
    }
    const c = Math.cos(yaw * DEG), s = Math.sin(yaw * DEG), h = yaw * DEG / 2;
    const vector = v => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
    const point = v => { const r = vector([v[0] - pivot[0], 0, v[2] - pivot[1]]); return [pivot[0] + r[0] + dx, v[1], pivot[1] + r[2] + dz]; };
    return { dx, dz, yaw, q: [0, Math.sin(h), 0, Math.cos(h)], vector, point, flat: v => { const p = point([v[0], 0, v[1]]); return [p[0], p[2]]; } };
  }

  // ---- interface state (not project data, not in the history) ------------------------------------
  const ui = { show: true };
  function loadUi() {
    try { const v = JSON.parse(localStorage.getItem(UI_KEY) || "null"); if (v && typeof v.show === "boolean") ui.show = v.show; } catch { /* a convenience only */ }
  }
  function saveUi() {
    try { localStorage.setItem(UI_KEY, JSON.stringify({ show: ui.show })); } catch { /* a convenience only */ }
  }

  let vp = null, root = null, marks = null, label = null, toolbarBtn = null;
  let items = [], itemsKey = "";       // one handle per wrestler
  let hover = null;                    // { ci, part: "move" | "turn" } under the pointer
  let drag = null;                     // the running drag (see begin)
  let altAt = 0;                       // time of a press with Alt, so the browser menu does not take the key

  // ---- the solve of a drag on the UI thread ---------------------------------------------------------
  // The overrides as the solver receives them: Solver.request passes uncommitted edits through the
  // filters of the foundation (an edit of a channel that tracks key becomes its composite). A stand-in
  // that looks busy keeps the request, so nothing is posted.
  function sentOverrides(list, frame) {
    if (!list || !list.length) return null;
    const stub = { busy: true, pending: null, seq: 0, rev: 0, stats: { coalesced: 0 } };
    try { Solver.prototype.request.call(stub, frame, { quality: "full", overrides: list }); }
    catch (err) { report("the overrides of the drag could not be prepared", err); return list; }
    return stub.pending && Array.isArray(stub.pending.overrides) ? stub.pending.overrides : list;
  }
  // The pose of the frame of the drag: the committed project (compiled), the uncommitted Root Travel and
  // the pins that travel with the wrestler. This is what the worker solves for the screen (see _post).
  function solveFor(d) {
    let p = withOverrides(d.compiled, sentOverrides(app.live, d.frame), d.frame);
    if (d.cpatch) p = { ...p, contacts: (p.contacts || []).map((k, i) => (d.cpatch[i] ? { ...k, ...d.cpatch[i] } : k)) };
    return solveState(makeState(p, d.rigs), d.frame, { quality: "full", diag: false });
  }
  const post0 = Solver.prototype._post;
  Solver.prototype._post = function (msg) {
    if (drag && drag.cpatch && msg && msg.t === "solve" && this === app.solver && msg.frame === drag.frame) msg = { ...msg, cpatch: drag.cpatch };
    return post0.call(this, msg);
  };

  // ---- pins of a wrestler on a frame ------------------------------------------------------------------
  // The enabled contacts of wrestler d.ci that act on the frame, with what a rigid move needs of each:
  // a mat pin its place, yaw and orientation; a grip its target in the world (the held bone as solved).
  function pinsOf(d, res) {
    const p = app.project, id = p.chars[d.ci].id, out = [];
    p.contacts.forEach((k, index) => {
      if (!k || k.char !== id || k.enabled === false || !(weightOf(k, d.frame) > 0)) return;
      const e = { index, id: k.id, name: k.name || "contact", type: k.type, eff: String(k.eff), start: k.start, end: k.end };
      if (k.type === "grip") {
        const ti = p.chars.findIndex(c => c.id === k.tChar), bone = ti >= 0 ? d.rigs[ti].attach[k.tBone] : undefined;
        if (bone === undefined) return;                       // the solver ignores such a grip
        const E = res.poses[ti];
        Object.assign(e, { ti, bone, world: add(E.pos[bone], qrot(E.D[bone], k.off || [0, 0, 0])), worldRot: Array.isArray(k.rot) ? qmul(E.D[bone], k.rot) : null });
      } else {
        if (!Array.isArray(k.pos)) return;
        Object.assign(e, { type: "pin", pos: k.pos.slice(), yaw: typeof k.yaw === "number" ? k.yaw : undefined, rot: Array.isArray(k.rot) ? k.rot.slice() : null, holdsYaw: k.orient !== false });
      }
      out.push(e);
    });
    return out;
  }
  // Why the pins cannot be held with the wrestler where the drag puts it, as a sentence; null while
  // every pin can be held.
  function unheld(d, res) {
    if (!d.pins.length) return null;
    const pose = res.poses[d.ci];
    const effs = new Set(d.pins.map(k => k.eff));
    for (const g of pose.diag || []) if (g.type === "contact" && effs.has(g.eff) && g.value > (d.err0.get(g.eff) || 0) + TOL_ERR) return g.msg[0].toUpperCase() + g.msg.slice(1);
    for (const k of d.pins) {
      if (k.type !== "pin" || k.yaw === undefined || !k.holdsYaw || !k.eff.startsWith("foot")) continue;
      const before = Math.abs(wrap180(k.yaw - d.yaw0)), now = Math.abs(wrap180(k.yaw - d.yaw0 - d.dyaw));
      if (now > Math.max(TWIST_MAX, before + 1)) return `${k.name} would be twisted ${Math.round(now)}° away from the facing`;
    }
    const pull = len(pose.pinShift) - d.shift0;
    if (pull > TOL_SHIFT) return `The pinned limbs of ${d.name} are out of reach (they hold the body back by ${pull.toFixed(1)} cm)`;
    return null;
  }
  // The pins that travel with the wrestler, as fields per index of project.contacts. A mat pin is moved
  // in the world. A grip is stored in the space of the held bone, which may move with the wrestler (the
  // opponent may hold on to it), so its offset is taken from the solve and solved again until the hand
  // target is where the move puts it.
  function carry(d) {
    const tr = d.tr, patch = {}, grips = d.carried.filter(k => k.type === "grip");
    for (const k of d.carried) {
      if (k.type !== "pin") continue;
      patch[k.index] = { pos: tr.point(k.pos) };
      if (k.yaw !== undefined) patch[k.index].yaw = k.yaw + tr.yaw;
      if (k.rot && tr.yaw) patch[k.index].rot = qmul(tr.q, k.rot);
    }
    const before = d.cpatch || {};
    d.cpatch = { ...patch };
    for (const k of grips) if (before[k.index]) d.cpatch[k.index] = before[k.index];
    for (let pass = 0; grips.length && pass < 4; pass++) {
      const res = solveFor(d), next = { ...patch };
      let worst = 0;
      for (const k of grips) {
        const E = res.poses[k.ti], target = tr.point(k.world), has = d.cpatch[k.index];
        worst = Math.max(worst, has ? len(sub(add(E.pos[k.bone], qrot(E.D[k.bone], has.off)), target)) : Infinity);
        next[k.index] = { off: qrot(qinv(E.D[k.bone]), sub(target, E.pos[k.bone])) };
        if (k.worldRot) next[k.index].rot = qmul(qinv(E.D[k.bone]), tr.yaw ? qmul(tr.q, k.worldRot) : k.worldRot);
      }
      d.cpatch = next;
      if (worst < 1e-3) break;
    }
    if (!Object.keys(d.cpatch).length) d.cpatch = null;
  }

  // ---- a drag: begin, update, end -------------------------------------------------------------------
  // Pointer drags and api.anchor.move both run these three functions.
  function refuse(message, show = true) {
    if (show) toast(message, "warn");
    return { ok: false, error: message };
  }
  // kind "move" writes root.pos; "turn" and "both" write root.pos and root.yaw (the pivot is the pelvis,
  // so a turn moves the root as well). clip: the whole clip moves and the Auto Key rules do not apply.
  function begin(ci = app.sel.ci, { kind = "both", clip = false } = {}) {
    if (drag) return refuse("An anchor drag is already running.", false);
    const p = app.project, c = p && p.chars[ci];
    if (!c || !app.rigs[ci] || !app.rigs[ci].rig) return refuse(`There is no wrestler ${ci}.`, false);
    if (app.live.length) commitLive();                         // an unconfirmed edit of another control stays a step of its own
    const turns = kind !== "move", modes = {};
    if (!clip) for (const id of turns ? ["root.pos", "root.yaw"] : ["root.pos"]) { modes[id] = editMode(ci, id); if (!modes[id]) return refuse(REFUSED); }
    const d = { ci, kind, clip: !!clip, turns, modes, frame: app.frame, name: c.name || c.id, compiled: X.compile(p), rigs: app.rigs.map(r => r.rig),
      cpatch: null, dx: 0, dz: 0, dyaw: 0, moved: false, suspended: false, carried: [] };
    const res = solveFor(d), pose = res.poses[ci], rig = d.rigs[ci], pel = pose.pos[rig.map.pelvis], f = facing(pose.rootYaw);
    d.scale = rig.scale || 1;
    d.pivot = [pel[0], pel[2]];
    d.root0 = pose.rootPos.slice();                            // Root Travel as solved (base, tracks and drivers)
    d.yaw0 = pose.rootYaw;
    d.anchor0 = [d.pivot[0] - f[0] * BEHIND * d.scale, d.pivot[1] - f[1] * BEHIND * d.scale];
    if (!clip) { d.layerPos = cloneVal(layerValue(ci, "root.pos")); d.layerYaw = layerValue(ci, "root.yaw"); }
    d.shift0 = len(pose.pinShift);
    d.err0 = new Map();
    for (const g of pose.diag || []) if (g.type === "contact") d.err0.set(g.eff, Math.max(d.err0.get(g.eff) || 0, g.value));
    d.pins = pinsOf(d, res);
    d.tr = transformOf(d.pivot, 0, 0, 0);
    if (clip) { d.suspended = true; d.carried = d.pins.filter(k => k.type === "pin"); }      // every mat pin goes along; grips stay
    drag = d;
    refresh();
    return { ok: true, ...state() };
  }

  // Uncommitted values of the drag, as the live edit of a control (core Vn), with one solve request for all.
  function setLive(ci, list) {
    markEdit();
    for (const it of list) {
      const e = { ci, id: it.id, v: cloneVal(it.v), mode: it.mode };
      if (it.composite) e.trackWeight = true;                  // the value is the composite already (see liveOverrides of the foundation)
      const i = app.live.findIndex(o => o.ci === ci && o.id === it.id);
      if (i >= 0) app.live[i] = e; else app.live.push(e);
    }
  }
  const yawInRange = v => { while (v > 720) v -= 360; while (v < -720) v += 360; return v; };

  function update(dx, dz, dyaw) {
    const d = drag;
    if (!d) return null;
    dx = num(dx); dz = num(dz); dyaw = d.turns ? num(dyaw) : 0;
    d.dx = dx; d.dz = dz; d.dyaw = dyaw;
    if (dx || dz || dyaw) d.moved = true;
    const tr = d.tr = transformOf(d.pivot, dx, dz, dyaw), list = [];
    if (d.clip) {
      // The preview of the frame on screen; the keys are moved on release.
      list.push({ id: "root.pos", v: tr.point(d.root0), mode: "key", composite: true });
      if (d.turns) list.push({ id: "root.yaw", v: d.yaw0 + dyaw, mode: "key", composite: true });
    } else {
      const by = dyaw ? sub(tr.point(d.root0), d.root0) : [dx, 0, dz];
      list.push({ id: "root.pos", v: [d.layerPos[0] + by[0], d.layerPos[1], d.layerPos[2] + by[2]], mode: d.modes["root.pos"] });
      if (d.turns) list.push({ id: "root.yaw", v: yawInRange(d.layerYaw + dyaw), mode: d.modes["root.yaw"] });
    }
    setLive(d.ci, list);
    if (!d.clip && !d.suspended && d.pins.length) {
      const why = unheld(d, solveFor(d));
      if (why) {
        d.suspended = true; d.carried = d.pins; d.why = why;
        const one = d.pins.length === 1;
        toast(`${why}. ${one ? "The contact pin" : `The ${d.pins.length} contact pins`} of ${d.name} ${one ? "travels" : "travel"} with the wrestler and ${one ? "snaps" : "snap"} to the new place on release (Esc cancels).`, "warn");
      }
    }
    if (d.suspended) carry(d);
    requestPose("draft");
    for (const it of list) emitCore("live", d.ci, it.id);
    refresh();
    return state();
  }

  // Alt: every key and the rest value of Root Travel (base layer and tracks) and every mat pin of the
  // wrestler go through the move. An additive track holds differences, which only turn.
  function moveClip(d, tr) {
    const p = app.project, c = p.chars[d.ci], count = { keys: 0, pins: 0 };
    const each = (holder, id, fn) => {
      const ch = holder.channels && holder.channels[id];
      if (ch && Array.isArray(ch.keys)) for (const k of ch.keys) { k.v = fn(k.v); count.keys++; }
    };
    const turnYaw = v => v + tr.yaw;
    each(c, "root.pos", tr.point); each(c, "root.yaw", turnYaw);
    c.base = c.base || {};
    c.base["root.pos"] = tr.point(Array.isArray(c.base["root.pos"]) ? c.base["root.pos"] : [0, 0, 0]);
    c.base["root.yaw"] = turnYaw(num(c.base["root.yaw"]));
    for (const t of Array.isArray(p.tracks) ? p.tracks : []) {
      if (!t || t.char !== c.id) continue;
      const additive = t.mode === "additive";
      each(t, "root.pos", additive ? tr.vector : tr.point);
      if (!additive) each(t, "root.yaw", turnYaw);
    }
    for (const k of p.contacts) {
      if (!k || k.char !== c.id || k.type === "grip" || !Array.isArray(k.pos)) continue;
      k.pos = tr.point(k.pos);
      if (typeof k.yaw === "number") k.yaw += tr.yaw;
      if (Array.isArray(k.rot) && tr.yaw) k.rot = qmul(tr.q, k.rot);
      count.pins++;
    }
    return count;
  }

  function releasePointer(d) {
    if (d.pointer === undefined || !vp) return;
    const cv = vp.renderer.domElement;
    try { cv.releasePointerCapture(d.pointer); } catch { /* already released */ }
    cv.style.cursor = "";
  }
  // Release: one undo step. cancel (Esc, a lost pointer): everything is as before the drag.
  function end(cancel = false) {
    const d = drag;
    if (!d) return null;
    drag = null;
    releasePointer(d);
    const out = { ok: true, cancelled: true, ci: d.ci, frame: d.frame, mode: d.clip ? "clip" : "frame", dx: d.dx, dz: d.dz, dyaw: d.dyaw, pivot: d.pivot.slice(),
      suspended: false, why: d.why || null, pins: d.pins.map(k => ({ index: k.index, id: k.id, name: k.name, type: k.type, eff: k.eff, start: k.start, end: k.end, repinned: false })) };
    if (cancel || !(d.dx || d.dz || d.dyaw)) {
      if (app.live.length) cancelLive(); else requestPose("full");
      refresh();
      return out;
    }
    out.cancelled = false;
    const p = app.project;
    if (d.clip) {
      app.live = [];
      const moved = moveClip(d, d.tr);
      out.keys = moved.keys; out.matPins = moved.pins;
      for (const k of out.pins) k.repinned = k.type === "pin";
      toast(`${d.name} moved on every frame: ${plural(moved.keys, "Root Travel key")} and ${plural(moved.pins, "mat pin")}.`);
    } else {
      const list = app.live;
      app.live = [];
      for (const o of list) writeValue(o.ci, o.id, o.v);
      if (d.suspended && d.cpatch) {
        out.suspended = true;
        for (const k of d.carried) {
          const patch = d.cpatch[k.index];
          if (!patch || !p.contacts[k.index]) continue;
          Object.assign(p.contacts[k.index], patch);
          out.pins.find(q => q.index === k.index).repinned = true;
        }
        const names = d.carried.map(k => `${k.name} ${k.start}–${k.end}`);
        toast(`${d.name}: ${plural(names.length, "contact pin")} re-pinned at the new place (${names.join(", ")}).`);
      }
    }
    commit("anchor");
    refresh();
    return out;
  }
  // A change of the project or of the frame that is not the drag's own ends the drag without a step.
  function abort() {
    const d = drag;
    if (!d) return;
    drag = null;
    releasePointer(d);
    const mine = o => o.ci === d.ci && (o.id === "root.pos" || o.id === "root.yaw");
    if (app.live.some(mine)) { app.live = app.live.filter(o => !mine(o)); requestPose("full"); }
    refresh();
  }
  function move(ci = app.sel.ci, o = {}) {
    const dx = num(o.dx), dz = num(o.dz !== undefined ? o.dz : o.dy), dyaw = num(o.dyaw);
    const b = begin(ci, { kind: dyaw ? "both" : "move", clip: !!o.clip });
    if (!b.ok) return b;
    try { update(dx, dz, dyaw); }
    catch (err) { end(true); throw err; }
    return end(false);
  }
  function state() {
    const d = drag;
    return { dragging: !!d, ci: d ? d.ci : null, kind: d ? d.kind : null, clip: d ? d.clip : false, suspended: d ? d.suspended && !d.clip : false, why: d && d.why ? d.why : null,
      dx: d ? d.dx : 0, dz: d ? d.dz : 0, dyaw: d ? d.dyaw : 0, pins: d ? d.pins.length : 0, carried: d ? d.carried.length : 0,
      marks: marks ? marks.children.length : 0, label: label && label.style.display !== "none" ? label.textContent : "", hover: hover ? { ...hover } : null };
  }

  // ---- where the anchor is --------------------------------------------------------------------------------
  // From the pose on screen: under the pelvis, BEHIND cm against the facing of the root.
  function bonePos(ci, bone) {
    const pose = app.pose;
    let o = 0;
    for (let i = 0; i < ci; i++) o += app.rigs[i].rig.n * 7;
    o += bone * 7;
    return pose && pose.buf && o + 2 < pose.buf.length ? [pose.buf[o], pose.buf[o + 1], pose.buf[o + 2]] : null;
  }
  function placement(ci) {
    const d = drag && drag.ci === ci ? drag : null;
    if (d) return { anchor: d.tr.flat(d.anchor0), pelvis: d.tr.flat(d.pivot), yaw: d.yaw0 + d.dyaw, scale: d.scale };
    const pose = app.pose, R = app.rigs[ci], rig = R && R.rig;
    if (!pose || !rig || !pose.extra || !pose.extra[ci] || !(rig.map.pelvis >= 0)) return null;
    const pel = bonePos(ci, rig.map.pelvis), yaw = pose.extra[ci].rootYaw, s = rig.scale || 1;
    if (!pel || !Number.isFinite(yaw)) return null;
    const f = facing(yaw);
    return { anchor: [pel[0] - f[0] * BEHIND * s, pel[2] - f[1] * BEHIND * s], pelvis: [pel[0], pel[2]], yaw, scale: s };
  }
  function effectorPos(ci, eff) {
    const rig = app.rigs[ci] && app.rigs[ci].rig, side = rig && rig.sides[eff.slice(-1)];
    if (!side) return null;
    const bone = { hand: side.hand, foot: side.foot, elbow: side.lowerarm, knee: side.calf }[eff.split("_")[0]];
    return bone >= 0 ? bonePos(ci, bone) : null;
  }

  // ---- drawing ------------------------------------------------------------------------------------------
  // Flat shapes on the mat, given as triangles of [x, z] in the frame of the anchor (z points at the pelvis).
  function flat(tris) {
    const pos = [];
    for (const t of tris) for (const [x, z] of t) pos.push(x, 0, z);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }
  function arc(r0, r1, a0, a1, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n;
      out.push([polar(r0, t0), polar(r1, t0), polar(r1, t1)], [polar(r0, t0), polar(r1, t1), polar(r0, t1)]);
    }
    return out;
  }
  const discShape = r => { const out = []; for (let i = 0; i < 40; i++) out.push([[0, 0], polar(r, i / 40 * 2 * Math.PI), polar(r, (i + 1) / 40 * 2 * Math.PI)]); return out; };
  function moveGlyph(r) {                                     // four arrows
    const out = [], tip = .8 * r, base = .46 * r, half = .25 * r, shaft = .075 * r;
    for (let k = 0; k < 4; k++) {
      const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2), R = ([x, z]) => [x * c + z * s, -x * s + z * c];
      out.push([[0, tip], [-half, base], [half, base]].map(R), [[-shaft, 0], [shaft, 0], [shaft, base]].map(R), [[-shaft, 0], [shaft, base], [-shaft, base]].map(R));
    }
    return out;
  }
  function turnGlyph() {                                      // a curved double arrow on each side
    const out = [], mid = (R_TURN_IN + R_TURN_OUT) / 2, half = (R_TURN_OUT - R_TURN_IN) / 2 + .7, head = 15 * DEG;
    for (const centre of [90, 270]) {
      const a0 = (centre - 36) * DEG, a1 = (centre + 36) * DEG;
      out.push(...arc(R_TURN_IN + 1.2, R_TURN_OUT - 1.2, a0, a1, 12));
      out.push([polar(mid - half, a0), polar(mid + half, a0), polar(mid, a0 - head)], [polar(mid - half, a1), polar(mid + half, a1), polar(mid, a1 + head)]);
    }
    return out;
  }
  function tetherShape() {                                    // the line to the spot under the pelvis, and that spot
    const w = .45, z0 = R_TURN_OUT + 1.5, z1 = BEHIND - 4.6;
    return [[[-w, z0], [w, z0], [w, z1]], [[-w, z0], [w, z1], [-w, z1]], ...arc(3, 4.4, 0, 2 * Math.PI, 24).map(t => t.map(([x, z]) => [x, z + BEHIND]))];
  }
  const material = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide });

  function buildItem(ci) {
    const c = app.project.chars[ci], group = new THREE.Group();
    group.name = `anchor-${ci}`;
    const body = new THREE.Color(c.color || "#8b96a5").lerp(new THREE.Color(0xffffff), .12);
    const part = (shape, color, order) => { const m = new THREE.Mesh(flat(shape), material(color, 1)); m.renderOrder = order; group.add(m); return m; };
    const parts = {
      tether: part(tetherShape(), body, 16),
      band: part(arc(R_TURN_IN, R_TURN_OUT, 0, 2 * Math.PI, 64), body, 16),
      arrows: part(turnGlyph(), COLOR.ring, 17),
      disc: part(discShape(R_MOVE), body, 17),
      rim: part(arc(R_MOVE - 1.1, R_MOVE, 0, 2 * Math.PI, 48), COLOR.glyph, 18),
      glyph: part(moveGlyph(R_MOVE), COLOR.glyph, 18),
    };
    root.add(group);
    return { ci, group, parts, shown: false, pos: [0, 0], yaw: 0, scale: 1 };
  }
  function dropItem(it) {
    root.remove(it.group);
    for (const m of Object.values(it.parts)) { m.geometry.dispose(); m.material.dispose(); }
  }
  function syncItems() {
    const chars = app.project ? app.project.chars : [], key = chars.map(c => c.color).join("|");
    if (key === itemsKey && items.length === chars.length) return;
    items.forEach(dropItem);
    items = chars.map((c, ci) => buildItem(ci));
    itemsKey = key;
  }

  // Marks of the pins that travel with the wrestler: a ring at each pinned limb, and a faint ring where
  // the mat pin was. The geometry and the materials are shared.
  let markShapes = null;
  function syncMarks() {
    marks.clear();
    const d = drag;
    if (!d || !d.suspended || !d.carried.length) return;
    markShapes = markShapes || {
      ring: new THREE.TorusGeometry(8.6, 1.05, 6, 28).rotateX(Math.PI / 2), susp: material(COLOR.susp, .95), clip: material(COLOR.clip, .95), ghost: material(COLOR.ghost, .5),
    };
    const ring = (p, m, foot) => {
      const o = new THREE.Mesh(markShapes.ring, m);
      o.position.set(p[0], foot ? .6 : Math.max(.6, p[1]), p[2]);
      o.renderOrder = 16;
      marks.add(o);
    };
    for (const k of d.carried) {
      const foot = k.eff.startsWith("foot"), now = effectorPos(d.ci, k.eff);
      if (k.type === "pin" && d.moved) ring(k.pos, markShapes.ghost, foot);
      if (now) ring(now, d.clip ? markShapes.clip : markShapes.susp, foot);
    }
  }

  function refresh() {
    if (!root || !vp) return;
    try {
      syncItems();
      for (const it of items) {
        const pl = ui.show ? placement(it.ci) : null;
        it.shown = !!pl;
        it.group.visible = it.shown;
        if (!pl) continue;
        it.pos = pl.anchor; it.yaw = pl.yaw; it.scale = pl.scale; it.pelvis = pl.pelvis;
        it.group.position.set(pl.anchor[0], LIFT, pl.anchor[1]);
        it.group.rotation.set(0, pl.yaw * DEG, 0);
        it.group.scale.setScalar(pl.scale);
        const active = drag && drag.ci === it.ci ? drag : null, part = hover && hover.ci === it.ci ? hover.part : null;
        const k = active || it.ci === app.sel.ci ? 1 : .42;                            // the anchor of the other wrestler is dimmed
        const tone = active ? (active.clip ? COLOR.clip : active.suspended ? COLOR.susp : COLOR.hot) : null;
        const P = it.parts;
        P.disc.material.opacity = (part === "move" || (active && active.kind !== "turn") ? 1 : .86) * k;
        P.rim.material.opacity = .95 * k; P.glyph.material.opacity = .95 * k; P.tether.material.opacity = .6 * k;
        P.band.material.opacity = (part === "turn" || (active && active.kind === "turn") ? .55 : .3) * k;
        P.arrows.material.opacity = .92 * k;
        P.rim.material.color.setHex(tone !== null ? tone : part === "move" ? COLOR.hot : COLOR.glyph);
        P.arrows.material.color.setHex(tone !== null && active.turns ? tone : part === "turn" ? COLOR.hot : COLOR.ring);
      }
      syncMarks();
      syncLabel();
    } catch (err) { report("the anchor could not be drawn", err); }
    vp.dirty = true;
  }

  // The label under the anchor: what a press would do, or what the drag does.
  let labelFor = null;
  function syncLabel() {
    const d = drag, it = d ? items[d.ci] : hover ? items[hover.ci] : null;
    labelFor = it && it.shown ? it : null;
    if (!labelFor) { label.style.display = "none"; return; }
    let text;
    if (d) {
      const amount = d.kind === "turn" ? `${fmt(d.dyaw)}°` : `${fmt(d.dx)}, ${fmt(d.dz)} cm${d.dyaw ? `, ${fmt(d.dyaw)}°` : ""}`;
      const pins = d.clip ? "every frame" : d.suspended ? `${plural(d.carried.length, "pin")} released: ${d.carried.length === 1 ? "it snaps" : "they snap"} here on release`
        : d.pins.length ? `${plural(d.pins.length, "pin")} held` : "";
      text = `${d.name}  ${amount}${pins ? "  ·  " + pins : ""}`;
    } else {
      const c = app.project.chars[hover.ci];
      text = `${hover.part === "turn" ? "Turn" : "Move"} ${c.name || c.id}  ·  Alt: every frame`;
    }
    label.textContent = text;
    label.className = "anchor-label" + (d && d.suspended && !d.clip ? " susp" : d && d.clip ? " clip" : "");
    label.style.display = "block";
    placeLabel();
  }
  function placeLabel() {
    if (!labelFor || !label || label.style.display === "none") return;
    const v = new THREE.Vector3(labelFor.pos[0], 0, labelFor.pos[1]).project(vp.activeCam);
    if (v.z >= 1) { label.style.visibility = "hidden"; return; }
    label.style.visibility = "";
    // centred under the anchor, but kept inside the viewport
    const w = vp.host.clientWidth, half = label.offsetWidth / 2 + 4;
    label.style.left = Math.max(half, Math.min(w - half, (v.x + 1) / 2 * w)) + "px";
    label.style.top = (1 - v.y) / 2 * vp.host.clientHeight + 26 + "px";
  }

  // ---- pointer ------------------------------------------------------------------------------------------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  // The point of the mat under the pointer, as [x, z]; null when the mat is seen edge-on or lies behind the camera.
  function floorHit(e) {
    const r = vp.renderer.domElement.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, vp.activeCam);
    const o = ray.ray.origin, dir = ray.ray.direction;
    if (Math.abs(dir.y) < .03) return null;
    const t = -o.y / dir.y;
    if (!(t > 0) || !Number.isFinite(t)) return null;
    const x = o.x + dir.x * t, z = o.z + dir.z * t;
    return Math.hypot(x, z) < 1e5 ? [x, z] : null;
  }
  function pickAt(e) {
    const at = floorHit(e);
    if (!at) return null;
    let best = null;
    for (const it of items) {
      if (!it.shown) continue;
      const r = Math.hypot(at[0] - it.pos[0], at[1] - it.pos[1]) / it.scale;
      const part = r <= R_MOVE ? "move" : r >= R_TURN_IN - .8 && r <= R_TURN_OUT + 1.2 ? "turn" : null;
      if (!part) continue;
      const selected = it.ci === app.sel.ci;
      if (!best || (selected && !best.selected) || (selected === best.selected && r < best.r)) best = { ci: it.ci, part, at, r, selected };
    }
    return best;
  }
  const angleAbout = (pivot, at) => Math.atan2(at[0] - pivot[0], at[1] - pivot[1]) / DEG;
  // Other handles of the viewport come first: the control gizmo under the pointer, and the driver primitives.
  function othersFirst() {
    if (vp.tc.enabled !== false && vp.tc.object && vp.tc.axis !== null) return true;
    const D = window.__editor.drivers;
    return !!(D && (D.dragging || (D.ui && D.ui.place) || (D.layer && D.layer.hover)));
  }
  function press(e, hit) {
    const cv = vp.renderer.domElement;
    if (hit.ci !== app.sel.ci) select(hit.ci);
    if (e.altKey) altAt = performance.now();
    if (!begin(hit.ci, { kind: hit.part, clip: e.altKey }).ok) return;      // the press is taken (no orbit), nothing is edited
    const d = drag;
    d.pointer = e.pointerId; d.grab = hit.at;
    if (hit.part === "turn") {
      // The turn is measured about the pelvis, from where the pointer is now.
      d.turn = 0; d.angle = angleAbout(d.pivot, hit.at);
    }
    try { cv.setPointerCapture(e.pointerId); } catch { /* the pointer may be gone */ }
    cv.style.cursor = "grabbing";
    hover = { ci: hit.ci, part: hit.part };
    refresh();
  }
  function dragTo(e) {
    const d = drag, at = floorHit(e), snap = e.ctrlKey || e.metaKey;
    if (!at) return;
    if (d.kind === "turn") {
      if (Math.hypot(at[0] - d.pivot[0], at[1] - d.pivot[1]) < 3) return;       // too close to the pivot to give an angle
      const a = angleAbout(d.pivot, at);
      d.turn += wrap180(a - d.angle); d.angle = a;
      update(0, 0, snap ? Math.round(d.turn / SNAP_DEG) * SNAP_DEG : d.turn);
    } else {
      const dx = at[0] - d.grab[0], dz = at[1] - d.grab[1];
      update(snap ? Math.round(dx / SNAP_CM) * SNAP_CM : dx, snap ? Math.round(dz / SNAP_CM) * SNAP_CM : dz, 0);
    }
  }
  function setHover(next) {
    const cv = vp.renderer.domElement;
    if ((next && next.ci) === (hover && hover.ci) && (next && next.part) === (hover && hover.part)) return;
    hover = next;
    if (next) cv.style.cursor = "grab"; else if (cv.style.cursor === "grab") cv.style.cursor = "";
    refresh();
  }
  function bindViewport() {
    const cv = vp.renderer.domElement;
    // Capture phase: runs before OrbitControls, the gizmo and the click-to-select of the viewport,
    // which therefore never see a press on an anchor.
    cv.addEventListener("pointerdown", e => {
      if (e.button !== 0 || drag || !ui.show || othersFirst()) return;
      const hit = pickAt(e);
      if (!hit) return;
      e.stopImmediatePropagation(); e.preventDefault();
      try { press(e, hit); }
      catch (err) { abort(); report("an anchor drag could not start", err); toast(`The anchor could not be dragged: ${err.message}`, "error"); }
    }, true);
    cv.addEventListener("pointermove", e => {
      if (drag && drag.pointer !== undefined) {
        e.stopImmediatePropagation();
        try { dragTo(e); }
        catch (err) { report("an anchor drag failed", err); end(true); toast(`The drag was cancelled: ${err.message}`, "error"); }
        return;
      }
      if (drag) return;
      if (e.buttons || !ui.show || othersFirst()) { if (hover) setHover(null); return; }
      const hit = pickAt(e);
      setHover(hit ? { ci: hit.ci, part: hit.part } : null);
    }, true);
    const up = e => {
      if (!drag || drag.pointer === undefined) return;
      e.stopImmediatePropagation();
      try { end(e.type === "pointercancel"); }
      catch (err) { abort(); report("an anchor drag could not be stored", err); toast(`The move could not be stored: ${err.message}`, "error"); }
    };
    cv.addEventListener("pointerup", up, true);
    cv.addEventListener("pointercancel", up, true);
    cv.addEventListener("pointerleave", () => { if (hover && !drag) setHover(null); });
    // The hover cursor is set again after every other handler of the move (bubble phase), because the hover
    // code of the driver primitives clears a "grab" cursor that is not its own.
    cv.addEventListener("pointermove", () => { if (hover && !drag && cv.style.cursor !== "grab") cv.style.cursor = "grab"; });
  }
  // Esc cancels the drag, before the shortcuts of the editor see the key. The Alt of an Alt-drag is not
  // left to the browser, which would open its menu.
  function onKey(e) {
    if (e.key !== "Escape" || !drag) return;
    e.preventDefault(); e.stopImmediatePropagation();
    try { end(true); } catch (err) { abort(); report("the drag could not be cancelled", err); }
  }
  function onKeyUp(e) {
    if (e.key === "Alt" && performance.now() - altAt < 5000) { e.preventDefault(); altAt = 0; }
  }

  // ---- visibility -------------------------------------------------------------------------------------
  function setShow(on) {
    ui.show = !!on;
    saveUi();
    if (!ui.show) { if (drag) end(true); hover = null; }
    if (toolbarBtn) toolbarBtn.classList.toggle("on", ui.show);
    refresh();
    return ui.show;
  }

  // ---- automation ---------------------------------------------------------------------------------------
  // Placement of the anchor of wrestler ci as drawn, in the world (cm) and in page coordinates.
  function info(ci = app.sel.ci) {
    refresh();
    const it = items[ci], pl = placement(ci);
    if (!it || !pl) return { ci, shown: false };
    const cv = vp.renderer.domElement.getBoundingClientRect();
    const page = p => { const v = new THREE.Vector3(p[0], 0, p[1]).project(vp.activeCam); return [cv.left + (v.x + 1) / 2 * cv.width, cv.top + (1 - v.y) / 2 * cv.height]; };
    const f = facing(pl.yaw), side = [f[1], -f[0]], s = pl.scale, mid = (R_TURN_IN + R_TURN_OUT) / 2 * s;
    return {
      ci, shown: it.shown && it.group.visible && root.visible, selected: ci === app.sel.ci, anchor: [pl.anchor[0], 0, pl.anchor[1]], pelvis: pl.pelvis.slice(), yaw: pl.yaw,
      behind: BEHIND * s, scale: s, radius: { move: R_MOVE * s, turn: [R_TURN_IN * s, R_TURN_OUT * s] }, opacity: it.parts.disc.material.opacity,
      screen: { move: page(pl.anchor), turn: page([pl.anchor[0] + side[0] * mid, pl.anchor[1] + side[1] * mid]), pivot: page(pl.pelvis) },
    };
  }
  function installApi() {
    const api = window.__editor.api;
    api.anchor = {
      info, state, move,
      begin: (ci, o = {}) => begin(ci === undefined || ci === null ? app.sel.ci : ci, { kind: o.kind || "both", clip: !!o.clip }),
      drag: (o = {}) => update(num(o.dx), num(o.dz !== undefined ? o.dz : o.dy), num(o.dyaw)),
      end: () => end(false),
      cancel: () => end(true),
      show: on => setShow(on === undefined ? !ui.show : on),
      get shown() { return ui.show; },
    };
    // Contact sheets never show the anchors (they are editing aids).
    const sheet0 = api.sheet;
    if (typeof sheet0 === "function") {
      api.sheet = function (...args) {
        const keep = { r: root.visible, l: label.style.display };
        root.visible = false; label.style.display = "none";
        try { return sheet0.apply(this, args); }
        finally { root.visible = keep.r; label.style.display = keep.l; vp.dirty = true; }
      };
    }
    window.__editor.anchor = {
      ui, get root() { return root; }, get items() { return items; }, get dragging() { return !!drag; }, get drag() { return drag; },
      constants: { BEHIND, R_MOVE, R_TURN_IN, R_TURN_OUT, TOL_SHIFT, TOL_ERR, TWIST_MAX, SNAP_CM, SNAP_DEG, UI_KEY },
      sheetUnwrapped: typeof sheet0 === "function" ? (...args) => sheet0.apply(api, args) : null,
      // What a press at a page position would take: { ci, part } or null.
      pick: (x, y) => { const hit = ui.show && !othersFirst() ? pickAt({ clientX: x, clientY: y }) : null; return hit ? { ci: hit.ci, part: hit.part } : null; },
    };
  }

  const CSS = `
.anchor-label { position: absolute; transform: translate(-50%, 0); background: rgba(17, 20, 24, .9); border: 1px solid #5eead4; color: #fff; padding: 3px 8px;
  border-radius: 5px; font-size: 12px; pointer-events: none; white-space: nowrap; display: none; z-index: 2; }
.anchor-label.susp { border-color: #ff4d6d; color: #ffd9df; }
.anchor-label.clip { border-color: #fbbf24; color: #fde9b5; }
`;

  // ---- start-up -------------------------------------------------------------------------------------
  function init() {
    vp = window.__editor.vp;
    if (!vp) throw new Error("the viewport is missing");
    loadUi();
    document.head.append(el("style", { id: "anchor-css" }, CSS));
    root = new THREE.Group();
    root.name = "anchor";
    marks = new THREE.Group();
    marks.name = "anchor-marks";
    root.add(marks);
    vp.scene.add(root);
    label = el("div.anchor-label");
    vp.host.append(label);
    bindViewport();
    const rendered0 = vp.onRendered;
    vp.onRendered = function (...args) {
      try { placeLabel(); } catch (err) { report("the label of the anchor failed", err); }
      return typeof rendered0 === "function" ? rendered0.apply(this, args) : undefined;
    };
    const bar = document.querySelector(".viewport .vp-bar") || document.querySelector(".vp-bar");
    if (bar) {
      toolbarBtn = btn("Anchor", () => setShow(!ui.show), { cls: "mini", title: "Show the floor anchor behind each wrestler. Drag its disc to move the wrestler on the mat, its ring to turn the wrestler. Alt: the whole clip. Ctrl: steps. Esc: cancel." });
      toolbarBtn.classList.add("anchor-show");
      toolbarBtn.classList.toggle("on", ui.show);
      bar.append(toolbarBtn);
    }
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKeyUp, true);
    listen("pose", refresh);
    listen("selection", refresh);
    listen("models", refresh);
    listen("frame", () => { if (drag && app.frame !== drag.frame) abort(); else refresh(); });
    listen("project", () => { if (drag) abort(); else refresh(); });
    installApi();
    refresh();
  }

  MotionEditor.register("anchor: a floor handle that moves and turns the whole wrestler", init);
})();
