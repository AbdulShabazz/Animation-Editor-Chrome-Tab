/* =====================================================================================
   Motion Editor foundation 1.2 (global EXT12)
   -------------------------------------------------------------------------------------
   Shared infrastructure of version 1.2. The feature extensions (tracks, history, drivers,
   notifies) build on the API returned at the end of this file.

     Data model     project.version 2; project.tracks, project.notifies, project.drivers;
                    channels fk.<bone>.rot, fk.<bone>.pos, ikfk.<limb> on a wrestler and
                    track.weight on a track. Sanitised on load and carried through the clip
                    library, Quick Load, Open Copy, Insert, retime, mirror and clone.
     Solver         FK offsets and the IK/FK blend, installed on the UI-thread copy of the
                    solver here and on the worker copy by the build (editor/solver-ext.js).
     Compile        EXT12.compile(project): what the solver receives. Order of evaluation:
                    base channels -> compile stages "before-tracks" -> tracks (in array
                    order) -> compile stages "after-tracks" (drivers).
     Revision       EXT12.rev, a counter that only grows; the bake is current when it was
                    requested at the present revision.
     User interface tabs, timeline lanes, inspector sections, a store shared by all tabs.

   Loaded as a classic script after ext-1.1.js. Everything that changes the solver, the
   control table or core functions is installed while this file loads, that is, before the
   editor starts; init() only attaches the user interface.

   The short names read from `core` are the minified identifiers of the 1.0 bundle
   (INTERNALS in editor-src/build.mjs). Functions are called through `core` at call time,
   because any extension may wrap the ones listed in WRITABLE.
   ===================================================================================== */
var EXT12 = (() => {
  const VERSION = "1.2.0", FILE_VERSION = 2;
  const core = MotionEditor.internals;

  // ---- bundle internals --------------------------------------------------------------------
  const { T, Gn, Yn, Na, Jp, dn, Rn, Hi, My, $n, nf } = core;
  const app = T, CONTROLS = Gn, cloneVal = Yn, newId = Na, Timeline = Jp, RULER_H = dn, LABEL_W = Rn, ROW_H = Hi,
    TABS = My, exportOpts = $n, Solver = nf;
  const live = name => (...a) => core[name](...a);
  const listen = live("Ue"), emitCore = live("Ze"), commit = live("$e"), toast = live("at"), el = live("I"), icon = live("Ut"),
    section = live("zt"), selectBox = live("tn"), clearEl = live("on"), evalAt = live("an"), evalChannel = live("UM"),
    keyChannels = live("Lm"), setFrame = live("Gt"), setTab = live("ku"), controlRow = live("rn"), syncSolver = live("Pr"),
    quatMul = live("ft"), quatInv = live("Tn"), quatRot = live("ct"), eulerToQuat = live("Ar"), quatToEuler = live("Ii");

  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const finite = Number.isFinite;
  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const clone = v => JSON.parse(JSON.stringify(v));
  const hasKeys = ch => !!ch && Array.isArray(ch.keys) && ch.keys.length > 0;
  const report = (what, err) => console.error(`Motion Editor 1.2: ${what}`, err);

  // ---- events of the 1.2 extensions -------------------------------------------------------
  // Names in use: rev, compile, tracks, track-select, notifies, drivers, pose-selection, fk-bone.
  // A failing listener is reported and does not stop the others.
  const listeners = new Map();
  function on(name, fn) {
    if (typeof fn !== "function") throw new TypeError("EXT12.on needs a function");
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(fn);
    return () => listeners.get(name).delete(fn);
  }
  function emit(name, ...args) {
    for (const fn of [...(listeners.get(name) || [])]) {
      try { fn(...args); } catch (err) { report(`a listener of "${name}" failed`, err); }
    }
  }

  // ---- revision counter and bake freshness (design 2.4) --------------------------------------
  // The base build compared the bake with the undo index, which repeats after an undo, after
  // opening a project and when the history is full. The revision below only grows: on every
  // commit, undo, redo, project replacement and on every project handed to the solver.
  let rev = 1;
  function bump(reason = "") { rev++; emit("rev", rev, reason); return rev; }

  const commit0 = core.$e, restore0 = core.a_, setProject0 = core.La;
  core.$e = function (reason = "project") { bump("commit"); return commit0(reason); };
  core.a_ = function (snapshot) { bump("restore"); return restore0(snapshot); };
  core.La = function (project, opts) { bump("set"); return setProject0(project, opts); };

  // The bake is stamped with the revision at the time of the request, so an edit made while
  // the bake runs leaves it stale.
  core.im = async function (onProgress) {
    const p = app.project, stamp = rev, step = exportOpts.step;
    const baked = await app.solver.bake({ from: 0, to: p.length, step }, onProgress);
    baked.fps = p.fps / step;
    baked.projectRev = stamp;
    app.baked = baked; app.issues = baked.issues;
    emitCore("issues");
    return baked;
  };
  core.sm = () => !!app.baked && app.baked.projectRev === rev && app.baked.step === exportOpts.step;

  // ---- solver extension on the UI thread (design 2.1, 2.2) ----------------------------------
  if (typeof MotionEditorSolverExt !== "function") throw new Error("editor/solver-ext.js is not loaded");
  if (typeof MotionEditorSolverWorker !== "function" || !MotionEditorSolverWorker.toString().includes("MotionEditorSolverExt("))
    throw new Error("editor/core/solver.worker.js was built without the 1.2 solver extension; run: node editor-src/build.mjs");
  const SOLVER = MotionEditorSolverExt({
    bm: core.bm, setBm: f => { core.bm = f; }, Jy: core.Jy, setJy: f => { core.Jy = f; },
    ev: core.UM, weight: core.lc, mul: core.ft, inv: core.Tn, rot: core.ct, add: core.It, sub: core.Ke, euler: core.Ar, slerp: core.$u,
    table: core.Lt, setTable: t => { core.Lt = t; },
  });
  const LIMBS = SOLVER.LIMBS;
  const parseId = SOLVER.parse;
  // Definition of a channel id in the extended control table, or null.
  const control = id => { const d = typeof id === "string" ? core.Lt[id] : null; return isObj(d) && d.id === id ? d : null; };
  const isExtId = id => { const p = parseId(id); return !!p && p.kind !== "weight"; };

  // A solver exception on the UI thread left the solver marked busy for the rest of the session.
  // The request is now abandoned with a message, and the next request runs normally.
  let solverErrorAt = 0;
  Solver.prototype._post = function (msg) {
    if (this.worker) { this.worker.postMessage(msg); return; }
    setTimeout(() => {
      try { core.Lo(msg, m => this._onMsg(m)); }
      catch (err) {
        this.busy = false; this.pending = null;
        report("the solver failed on the UI thread", err);
        if (performance.now() - solverErrorAt > 3000) toast(`The pose could not be solved: ${err.message}`, "error");
        solverErrorAt = performance.now();
      }
    }, 0);
  };
  const fallback0 = Solver.prototype._fallback;
  Solver.prototype._fallback = function () {
    const threaded = !!this.worker;
    fallback0.call(this);
    if (threaded) toast("The solver worker stopped. Poses are now solved on the UI thread; reload the page to restart it.", "warn");
  };

  // ---- bones of a character (design 2.5) -----------------------------------------------------
  const rigOfChar = ci => (app.rigs[ci] && app.rigs[ci].rig) || null;

  // Skeleton of wrestler ci: parallel arrays indexed by bone.
  //   kind       "root" | "trunk" (offset before IK) | "limb" | "other" (both offset after IK)
  //   limb       "arm_l" | "arm_r" | "leg_l" | "leg_r" | null
  //   translate  true where the inspector offers fk.<bone>.pos (root, pelvis, bones without a
  //              parent); the solver applies fk.<bone>.pos to every bone (design 6b)
  function bones(ci = app.sel.ci) {
    const rig = rigOfChar(ci);
    if (!rig) return null;
    const sk = rig.skel, cls = SOLVER.classify(rig);
    return {
      names: sk.names.slice(), parents: sk.parent.slice(),
      rest: { pos: sk.pos.map(v => v.slice()), quat: sk.quat.map(q => q.slice()) },
      kind: sk.names.map((n, i) => (i === rig.map.root ? "root" : cls.trunk[i] ? "trunk" : cls.limbOf[i] >= 0 ? "limb" : "other")),
      limb: sk.names.map((n, i) => (cls.limbOf[i] >= 0 ? LIMBS[cls.limbOf[i]] : null)),
      translate: sk.names.map((n, i) => !!cls.translate[i]),
      index: Object.fromEntries(sk.names.map((n, i) => [n, i])),
    };
  }

  // The stock control that owns a bone (hand_r -> "hand_r.pos"), or null for a bone that only
  // fk.<bone>.rot can move.
  function boneControl(bone, ci = app.sel.ci) {
    const rig = rigOfChar(ci), i = rig ? rig.skel.names.indexOf(bone) : -1;
    if (i < 0) return null;
    const m = rig.map;
    if (i === m.root) return "root.pos";
    if (i === m.pelvis) return "pelvis.pos";
    if (m.spine.includes(i)) return "torso.rot";
    if (i === m.neck || i === m.head) return "head.rot";
    for (const s of ["l", "r"]) {
      const d = rig.sides[s];
      if (i === d.clavicle) return `hand_${s}.shrug`;
      if (i === d.upperarm || i === d.lowerarm || i === d.hand) return `hand_${s}.pos`;
      if ((d.fingers || []).some(f => f && f.bones.includes(i))) return `hand_${s}.open`;
      if (i === d.thigh || i === d.calf || i === d.foot || i === d.ball) return `foot_${s}.pos`;
    }
    return null;
  }

  // Axis convention of the FK channels and the channel that drives a named axis of a bone.
  // The convention itself is implemented in editor/solver-ext.js (see the comment there).
  //   angle(bone, "yaw" | "pitch" | "roll", ci)  -> { id, component }   rotation, degrees
  //   axis(bone, "x" | "y" | "z", ci)            -> { id, component }   translation, cm
  // `component` is the index into a vec3 value, or null for a scalar channel. A bone owned by a
  // stock control resolves to that control (its axes are those of the control, as labelled in
  // the inspector); any other bone resolves to its fk channel.
  const boneAxes = Object.freeze({
    order: "YXZ",                       // q = Ry(y) * Rx(x) * Rz(z), intrinsic
    rotFrame: "bone",                   // fk.<bone>.rot turns the bone about its own rest axes
    posFrame: "parent",                 // fk.<bone>.pos is expressed in the axes of the parent bone
    rot: Object.freeze({ pitch: 0, yaw: 1, roll: 2 }),
    pos: Object.freeze({ x: 0, y: 1, z: 2 }),
    angle(bone, name, ci = app.sel.ci) {
      const c = boneAxes.rot[name];
      if (c === undefined) return null;
      const rig = rigOfChar(ci), i = rig ? rig.skel.names.indexOf(bone) : -1, fk = { id: `fk.${bone}.rot`, component: c };
      if (i < 0) return fk;
      const m = rig.map;
      if (i === m.pelvis) return { id: "pelvis.rot", component: c };
      if (i === rig.chest) return { id: "torso.rot", component: c };
      if (i === m.head) return { id: "head.rot", component: c };
      if (i === m.root && name === "yaw") return { id: "root.yaw", component: null };
      for (const s of ["l", "r"]) {
        if (i === rig.sides[s].hand) return { id: `hand_${s}.wrist`, component: c };       // flex, deviation, twist
        if (i === rig.sides[s].foot && name !== "pitch") return { id: `foot_${s}.${name}`, component: null };
      }
      return fk;
    },
    axis(bone, name, ci = app.sel.ci) {
      const c = boneAxes.pos[name];
      if (c === undefined) return null;
      const owner = boneControl(bone, ci), rig = rigOfChar(ci), i = rig ? rig.skel.names.indexOf(bone) : -1;
      const ends = rig && ["l", "r"].some(s => i === rig.sides[s].hand || i === rig.sides[s].foot);
      if (owner && owner.endsWith(".pos") && (ends || owner === "root.pos" || owner === "pelvis.pos")) return { id: owner, component: c };
      return { id: `fk.${bone}.pos`, component: c };
    },
  });

  // ---- left / right ------------------------------------------------------------------------
  const flip = a => (a === "l" ? "r" : a === "r" ? "l" : a === "L" ? "R" : "L");
  // Swaps a trailing _l / _r of a bone name or of the bone part of a channel id.
  const swapSide = s => (typeof s === "string" ? s.replace(/_(l|r)(?=$|\.)/g, (m, a) => "_" + flip(a)) : s);
  const WORDS = { left: "right", right: "left", Left: "Right", Right: "Left", LEFT: "RIGHT", RIGHT: "LEFT" };
  const sideSpellings = n => [
    n.replace(/_(l|r)$/i, (m, a) => "_" + flip(a)), n.replace(/\.(l|r)$/i, (m, a) => "." + flip(a)),
    n.replace(/^(l|r)_/i, (m, a) => flip(a) + "_"), n.replace(/_(l|r)_/i, (m, a) => "_" + flip(a) + "_"),
    n.replace(/left|right/i, w => WORDS[w] || (w.toLowerCase() === "left" ? "right" : "left")),
  ];
  const pairCache = new WeakMap();
  // Index of the opposite bone for every bone of a rig (the bone itself on the centre line).
  function mirrorPairs(rig) {
    let pairs = pairCache.get(rig);
    if (pairs) return pairs;
    const names = rig.skel.names, L = rig.sides.l, R = rig.sides.r;
    pairs = names.map((n, i) => i);
    const link = (a, b) => { if (a >= 0 && b >= 0) { pairs[a] = b; pairs[b] = a; } };
    for (const k of ["clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball"]) link(L[k], R[k]);
    (L.fingers || []).forEach((f, d) => { const g = (R.fingers || [])[d]; if (f && g) f.bones.forEach((b, k) => link(b, g.bones[k] === undefined ? -1 : g.bones[k])); });
    names.forEach((n, i) => {
      if (pairs[i] !== i) return;
      for (const other of sideSpellings(n)) { const j = other === n ? -1 : names.indexOf(other); if (j >= 0 && pairs[j] === j) { link(i, j); break; } }
    });
    pairCache.set(rig, pairs);
    return pairs;
  }
  function mirrorBone(bone, ci = app.sel.ci) {
    const rig = rigOfChar(ci), i = rig ? rig.skel.names.indexOf(bone) : -1;
    return i >= 0 ? rig.skel.names[mirrorPairs(rig)[i]] : swapSide(bone);
  }

  // Reflection in the plane x = 0 of an FK value.
  //   Rotation   An offset q of bone i (own axes, rest rotation Ri) becomes q' = C^-1 * M(q) * C on the
  //              opposite bone j, with M(q) = (qx, -qy, -qz, qw) and C = M(Ri)^-1 * Rj.
  //   Offset     A translation v of bone i (axes of its parent, rest rotation Rp) becomes
  //              Rpj^-1 * X(Rp * v) in the axes of the parent of j, with X(w) = (-wx, wy, wz).
  // On skeletons whose rest axes are mirror images both are a change of sign per component. That
  // is exact: mirroring twice restores every value, and the interpolation between keys is kept.
  // Otherwise the value is converted (a rotation through a quaternion, exact on the keys only) and
  // only floating-point noise is removed from the result.
  const mirrorQ = q => [q[0], -q[1], -q[2], q[3]];
  const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  // The signs when every axis maps onto itself or its opposite, else null.
  const signsOf = images => { const d = images.map((v, k) => v[k]); return d.every(x => Math.abs(Math.abs(x) - 1) < 1e-4) ? d.map(Math.sign) : null; };
  const ruleCache = new WeakMap();
  function mirrorRule(rig, i) {
    let rules = ruleCache.get(rig);
    if (!rules) ruleCache.set(rig, rules = []);
    if (rules[i]) return rules[i];
    const j = mirrorPairs(rig)[i], q = rig.skel.quat, par = rig.skel.parent;
    const C = quatMul(quatInv(mirrorQ(q[i])), q[j]), Ci = quatInv(C);
    const rule = { j, C, Ci, p: par[i], pj: par[j] };
    rule.pos = v => {
      const w = rule.p >= 0 ? quatRot(q[rule.p], v) : v, m = [-w[0], w[1], w[2]];
      return rule.pj >= 0 ? quatRot(quatInv(q[rule.pj]), m) : m;
    };
    rule.signs = signsOf([[1, 0, 0], [0, -1, 0], [0, 0, -1]].map(a => quatRot(Ci, a)));
    rule.posSigns = signsOf(AXES.map(rule.pos));
    return (rules[i] = rule);
  }
  const nearAngle = (v, ref) => v - 360 * Math.round((v - ref) / 360);
  // A value within 1e-9 of a number with four decimals becomes that number; any other value is kept.
  const tidy = x => { const r = Math.round(x * 1e4) / 1e4; return Math.abs(x - r) < 1e-9 ? r : x; };
  const signed = (v, signs) => [v[0] * signs[0] + 0, v[1] * signs[1] + 0, v[2] * signs[2] + 0];     // + 0: no negative zero
  function mirrorFkValue(p, v, ci, prev) {
    const rig = rigOfChar(ci), i = rig ? rig.skel.names.indexOf(p.bone) : -1;
    if (p.kind === "rot") {
      if (i < 0) return signed(v, [1, -1, -1]);
      const r = mirrorRule(rig, i);
      if (r.signs) return signed(v, r.signs);
      const e = quatToEuler(quatMul(quatMul(r.Ci, mirrorQ(eulerToQuat(v))), r.C)).map(tidy);
      return prev ? e.map((x, k) => nearAngle(x, prev[k])) : e;
    }
    if (i < 0) return signed(v, [-1, 1, 1]);
    const r = mirrorRule(rig, i);
    return r.posSigns ? signed(v, r.posSigns) : r.pos(v).map(tidy);
  }

  // Id and value of a channel of wrestler ci after a left/right mirror (stock and 1.2 ids).
  function mirrorId(id, ci = app.sel.ci) {
    const p = parseId(id);
    if (!p) return core.By(id);
    if (p.kind === "weight") return id;
    return p.kind === "ikfk" ? "ikfk." + swapSide(p.limb) : `fk.${mirrorBone(p.bone, ci)}.${p.kind}`;
  }
  function mirrorValue(id, v, ci = app.sel.ci, prev) {
    const p = parseId(id);
    if (!p) return id === "root.yaw" ? -v : core.zy(id, v);
    return p.kind === "rot" || p.kind === "pos" ? mirrorFkValue(p, v, ci, prev) : v;
  }
  // Mirrored copy of a channel object (keys in order, so converted angles stay continuous).
  function mirrorChannel(id, ch, ci = app.sel.ci) {
    let prev = null;
    return { ...ch, keys: ch.keys.map(k => { const v = mirrorValue(id, k.v, ci, prev); prev = v; return { ...k, v }; }) };
  }
  function mirrorChannels(channels, ci) {
    const out = {};
    for (const id of Object.keys(channels || {})) out[mirrorId(id, ci)] = mirrorChannel(id, channels[id], ci);
    return out;
  }

  // ---- channel ids of a wrestler (design 2.1) ---------------------------------------------
  // Every id that can hold data of wrestler ci: the stock controls, then the FK ids of the bones
  // of its rig and the IK/FK blends. With { used: true } the 1.2 ids are limited to those that
  // hold data (a channel or a default), which is what "key the whole pose" needs.
  function allChannelIds(ci = app.sel.ci, { used = false } = {}) {
    const ids = CONTROLS.map(c => c.id), c = app.project.chars[ci];
    if (used) {
      const seen = new Set();
      for (const src of [c && c.channels, c && c.base]) for (const id of Object.keys(src || {})) if (isExtId(id)) seen.add(id);
      return ids.concat([...seen]);
    }
    const b = bones(ci);
    if (!b) return ids;
    b.names.forEach(n => { ids.push(`fk.${n}.rot`); ids.push(`fk.${n}.pos`); });      // the solver moves every bone (design 6b)
    for (const limb of LIMBS) if (b.limb.includes(limb)) ids.push(`ikfk.${limb}`);
    return ids;
  }
  const poseIds = ci => allChannelIds(ci, { used: true }).filter(id => control(id).group !== "follow");

  // "Key pose" (Shift+K) also keys the FK channels in use.
  core.fc = function (ci = app.sel.ci) { keyChannels(ci, poseIds(ci)); commit("key"); };

  // ---- tracks: evaluation (design 1) ---------------------------------------------------------
  // Tracks of a wrestler that take part in the composite, in evaluation order. A track is out when
  // it is disabled or muted; when any enabled track of the wrestler is soloed, only soloed tracks
  // remain.
  function activeTracks(project, charId) {
    const mine = (project.tracks || []).filter(t => isObj(t) && t.char === charId && t.enabled !== false && isObj(t.channels));
    const solo = mine.some(t => t.solo);
    return mine.filter(t => !t.mute && (!solo || t.solo));
  }
  // Weight of a track on frame f: track.weight (0..1) times its "track.weight" channel (0..100).
  function trackWeight(track, f) {
    let w = finite(track.weight) ? track.weight : 1;
    const ch = track.channels && track.channels["track.weight"];
    if (hasKeys(ch)) w *= evalChannel(ch, 100, f, "num") / 100;
    return clamp01(w);
  }
  // False for a track whose weight is zero on every frame: such a track changes no value, so the
  // compiler and the live overrides leave the channels it keys exactly as they are.
  function canAct(track) {
    const ch = track.channels["track.weight"];
    return (finite(track.weight) ? track.weight : 1) > 0 && !(hasKeys(ch) && ch.keys.every(k => k.v === 0));
  }
  const actingTracks = (project, charId) => activeTracks(project, charId).filter(canAct);
  // Composite of channel `id`: the base value, then every track in `list` that keys the channel.
  //   override   v = lerp(v, track value, w)       additive   v = v + w * track value
  // per component. An enum channel takes the track value when w >= 0.5; additive does not apply.
  // opts.base replaces the base value, opts.without leaves one track (by id) out.
  function compositeValue(char, list, id, def, f, opts = {}) {
    let v = opts.base !== undefined ? opts.base : evalAt(char, id, f);
    for (const t of list) {
      const ch = t.channels[id];
      if (!hasKeys(ch) || t.id === opts.without) continue;
      const w = trackWeight(t, f), add = t.mode === "additive";
      if (def.type === "enum") { if (!add && w >= 0.5) v = evalChannel(ch, v, f, "enum"); continue; }
      const tv = evalChannel(ch, v, f, def.type);
      if (def.type === "vec3") v = add ? [v[0] + w * tv[0], v[1] + w * tv[1], v[2] + w * tv[2]]
        : w >= 1 ? tv.slice() : w <= 0 ? v : [v[0] + (tv[0] - v[0]) * w, v[1] + (tv[1] - v[1]) * w, v[2] + (tv[2] - v[2]) * w];
      else v = add ? v + w * tv : w >= 1 ? tv : w <= 0 ? v : v + (tv - v) * w;
    }
    return v;
  }
  // Composite value of a channel of wrestler ci in any project: base and tracks, no compile stages.
  function compositeOf(project, ci, id, f, opts = {}) {
    const c = project.chars[ci], def = control(id);
    if (!c || !def) return undefined;
    return compositeValue(c, activeTracks(project, c.id), id, def, f, opts);
  }

  // ---- compile pipeline (design 2.3) -----------------------------------------------------------
  // compile(project) returns what the solver gets: a plain project whose tracks and stage outputs
  // are folded into ordinary channels. A composited channel is sampled with straight lines between
  // the samples:
  //   - on every integer frame of its key range, which is where the bake and the exporters solve;
  //   - on the frames in between that the solver reads while it solves an integer frame. Body
  //     Follow looks back by Follow Lag and averages over the Path Smoothness window, so the
  //     channels it reads get a sample on exactly those frames (followTimes below).
  // The solve of an integer frame therefore sees the composite exactly. A solve of a frame between
  // two integer frames, and Body Follow at draft quality (live drags), read the straight lines.
  // Channels that no track changes are passed by reference, so a project without tracks, or with
  // tracks of weight zero only, solves bit-identically.
  const stages = [];                    // { name, fn, when }
  let cache = null;                     // { rev, sig, chars, project } of the last compile
  let compileErrorAt = 0;

  // Adds or replaces a compile stage. fn(copy, ctx) may change `copy` (the project being compiled:
  // its chars[i].channels and chars[i].base are private objects; channel objects are shared with
  // the source and must be replaced, not edited). A channel written with ctx.setSamples holds one
  // value per integer frame and is read as straight lines in between.
  //   when   "after-tracks" (default; drivers) or "before-tracks"
  //   ctx    { source, when, rev, fps, length, sample(ci, id, f), setSamples(ci, id, values, from = 0),
  //            setValue(ci, id, v) }
  // The result is cached per revision and project content; call EXT12.invalidate() when a stage
  // depends on anything else.
  function addCompileStage(name, fn, { when = "after-tracks" } = {}) {
    if (typeof name !== "string" || typeof fn !== "function") throw new TypeError("EXT12.addCompileStage(name, fn)");
    if (when !== "before-tracks" && when !== "after-tracks") throw new RangeError(`unknown compile stage position "${when}"`);
    const i = stages.findIndex(s => s.name === name), stage = { name, fn, when };
    if (i >= 0) stages[i] = stage; else stages.push(stage);
    invalidate();
    // Removes this registration only: a stage that replaced it under the same name stays.
    return () => { if (stages.includes(stage)) removeCompileStage(name); };
  }
  function removeCompileStage(name) {
    const i = stages.findIndex(s => s.name === name);
    if (i >= 0) { stages.splice(i, 1); invalidate(); }
  }
  // Discards the compiled project and hands the solver a fresh one.
  function invalidate() {
    cache = null;
    bump("invalidate");
    if (app.solver && app.project) syncSolver();
  }

  // ctx.isolated: the compile is for a computation of its own (compileIsolated), not for the project
  // on screen; a stage must then leave the state it keeps for the project on screen alone.
  function stageContext(source, copy, when, isolated = false) {
    return {
      source, when, rev, fps: copy.fps, length: copy.length, isolated,
      sample: (ci, id, f) => evalAt(copy.chars[ci], id, f),
      setSamples(ci, id, values, from = 0) {
        if (!control(id)) throw new Error(`unknown channel id "${id}"`);
        copy.chars[ci].channels[id] = { keys: values.map((v, i) => ({ f: from + i, v: cloneVal(v) })), interp: "linear" };
      },
      setValue(ci, id, v) {
        if (!control(id)) throw new Error(`unknown channel id "${id}"`);
        delete copy.chars[ci].channels[id];
        copy.chars[ci].base[id] = cloneVal(v);
      },
    };
  }
  function runStages(when, source, copy, isolated = false) {
    for (const s of stages) if (s.when === when) s.fn(copy, stageContext(source, copy, when, isolated));
  }

  // Channels that Body Follow reads between the integer frames: the trunk (root, pelvis, chest,
  // head, shoulders), the follow amounts, the position of the follow driver and the FK offsets,
  // which the trunk state of editor/solver-ext.js evaluates on the same frame.
  const FOLLOW_READS = new Set(["root.pos", "root.yaw", "pelvis.pos", "pelvis.rot", "torso.rot", "head.rot", "hand_l.shrug", "hand_r.shrug",
    "follow.body", "follow.torso", "follow.reach"]);
  const readByFollow = (char, id) => FOLLOW_READS.has(id) || (!!char.follow && id === `${char.follow.driver}.pos`) || /^fk\./.test(id);
  const FOLLOW_TAPS = 8;                // samples on each side of the smoothing window at full quality
  // The core treats two keys less than 1e-6 frames apart as one key (pm), so samples keep twice that
  // distance from each other and from the integer frames. Otherwise a live override written on a
  // frame could land on the neighbour and leave the key of the frame itself unchanged.
  const KEY_GAP = 2e-6;
  // The frames between the integer frames that Body Follow reads when a frame of the clip (0..length)
  // is solved at full quality, in ascending order. This repeats the arithmetic of the solver (HM in
  // the core: lag s = follow.lag * fps, window a = follow.smooth / 100 * 0.3 * fps, read at t - s + x
  // and t + x for x = p * a / 8, p = -8..8; without smoothing at t - s only), so each number is the
  // very frame the solver asks for and a key on it is returned without interpolation. With Path
  // Smoothness that is up to 33 samples per frame. A frame within KEY_GAP of an integer frame or of
  // another one is left out: the straight line through its neighbours has the same value there
  // within rounding (Follow Lag 0.1 s at 30 fps is such a case: 0.1 * 30 is not exactly 3).
  function followTimes(char, fps, length) {
    const times = new Set();
    for (let t = 0; t <= length; t++) {
      const s = evalAt(char, "follow.lag", t) * fps, a = evalAt(char, "follow.smooth", t) / 100 * .3 * fps;
      if (a < .5) { times.add(t - s); continue; }
      for (let p = -FOLLOW_TAPS; p <= FOLLOW_TAPS; p++) { const x = p * a / FOLLOW_TAPS; times.add(t - s + x); times.add(t + x); }
    }
    let last = -Infinity;
    return [...times].sort((a, b) => a - b).filter(f => {
      if (Math.abs(f - Math.round(f)) <= KEY_GAP || f - last <= KEY_GAP) return false;
      last = f;
      return true;
    });
  }

  // Replaces every channel that a track with an effect keys by its sampled composite.
  function compositeTracks(source, copy) {
    const fps = source.fps || 60, length = Math.round(source.length);
    const pad = Math.ceil(2 * fps) + 2, lo = -pad, hi = length + pad;      // Body Follow reads up to 1.3 s outside the clip
    copy.chars.forEach(c => {
      const list = actingTracks(source, c.id);
      if (!list.length) return;
      const ids = new Set();
      for (const t of list) for (const id of Object.keys(t.channels)) if (id !== "track.weight" && hasKeys(t.channels[id])) ids.add(id);
      // Follow Lag and Path Smoothness first: the frames that Body Follow reads depend on their composite.
      const timing = id => id === "follow.lag" || id === "follow.smooth";
      let between = null;
      for (const id of [...ids].sort((a, b) => timing(b) - timing(a))) {
        const def = control(id);
        if (!def) continue;
        // Outside the keys of all its contributors the composite is constant.
        let f0 = Infinity, f1 = -Infinity;
        const span = ch => { if (hasKeys(ch)) { f0 = Math.min(f0, ch.keys[0].f); f1 = Math.max(f1, ch.keys[ch.keys.length - 1].f); } };
        span(c.channels[id]);
        for (const t of list) if (hasKeys(t.channels[id])) { span(t.channels[id]); span(t.channels["track.weight"]); }
        f0 = Math.min(hi, Math.max(lo, Math.floor(f0))); f1 = Math.min(hi, Math.max(lo, Math.ceil(f1)));
        let frames = [];
        for (let f = f0; f <= f1; f++) frames.push(f);
        if (readByFollow(c, id)) {
          between = between || followTimes(c, fps, length);
          const extra = between.filter(f => f > f0 && f < f1);
          if (extra.length) frames = frames.concat(extra).sort((a, b) => a - b);
        }
        c.channels[id] = { keys: frames.map(f => ({ f, v: cloneVal(compositeValue(c, list, id, def, f)) })), interp: "linear" };
      }
    });
  }

  const signature = p => JSON.stringify([p.fps, p.length, p.chars.map(c => [c.id, c.base, c.channels]), p.tracks || null, p.drivers || null]);

  function compile(project) {
    if (!isObj(project) || project.__compiled || !Array.isArray(project.chars)) return project;
    const tracked = Array.isArray(project.tracks) && project.tracks.some(t => isObj(t) && t.enabled !== false && !t.mute && isObj(t.channels) && canAct(t));
    if (!tracked && !stages.length) return project;                // nothing to fold in: the solver gets the project itself
    try {
      const sig = signature(project);
      if (!cache || cache.rev !== rev || cache.sig !== sig) {
        // Private copies of the channel and default maps, so compile() never changes its input.
        const copy = { ...project, chars: project.chars.map(c => ({ ...c, channels: { ...c.channels }, base: { ...c.base } })) };
        runStages("before-tracks", project, copy);
        compositeTracks(project, copy);
        copy.tracks = [];
        runStages("after-tracks", project, copy);
        cache = { rev, sig, chars: copy.chars, project };
        emit("compile", rev);
      }
      cache.project = project;
      // Tracks are removed and the result is marked, so compiling it again changes nothing.
      return { ...project, chars: cache.chars, tracks: [], __compiled: true };
    } catch (err) {
      report("the layers of the project could not be compiled", err);
      if (performance.now() - compileErrorAt > 3000) toast(`Tracks and drivers could not be applied (${err.message}). The pose shows the base animation only.`, "error");
      compileErrorAt = performance.now();
      return project;
    }
  }

  // Compiles a project for a computation of its own (the residual fit of an FBX import): the same
  // stages and tracks, but the compile cache, the "compile" event and the state that the stages keep
  // for the project on screen are left alone. Errors are thrown.
  function compileIsolated(project) {
    if (!isObj(project) || project.__compiled || !Array.isArray(project.chars)) return project;
    const copy = { ...project, chars: project.chars.map(c => ({ ...c, channels: { ...c.channels }, base: { ...c.base } })) };
    runStages("before-tracks", project, copy, true);
    compositeTracks(project, copy);
    copy.tracks = [];
    runStages("after-tracks", project, copy, true);
    return { ...copy, tracks: [], __compiled: true };
  }

  // Value of a channel of wrestler ci as the solver sees it: base, tracks and, unless
  // { stages: false }, the compile stages (exact on integer frames). opts.base and opts.without
  // as in compositeOf; they evaluate base and tracks only.
  // With compile stages the compiled project of the present revision is read without comparing
  // the project content again, so this is cheap enough for display code. After a change of the
  // project that is not committed, call EXT12.bump() to have it seen here.
  function compositeAt(ci, id, f = app.frame, opts = {}) {
    const p = app.project;
    if (!p || !p.chars[ci] || !control(id)) return undefined;
    if (stages.length && opts.stages !== false && opts.base === undefined && opts.without === undefined) {
      const chars = cache && cache.rev === rev && cache.project === p ? cache.chars : compile(p).chars;
      if (chars !== p.chars) return evalAt(chars[ci], id, f);
    }
    return compositeOf(p, ci, id, f, opts);
  }

  // The solver receives the compiled project on every path: the worker and the bake through
  // setProject, contact capture and the automation API through makeState (To).
  const makeState0 = core.To;
  core.To = function (project, rigs) { return makeState0(compile(project), rigs); };
  const solverSetProject0 = Solver.prototype.setProject;
  Solver.prototype.setProject = function (project, rigs) {
    bump("solver");
    return solverSetProject0.call(this, compile(project), rigs);
  };

  // Uncommitted edits reach the solver as overrides of single channels. An edit addresses the base
  // layer, while the solver holds composited channels, so the override of a channel that tracks
  // key is replaced by the composite of the edited base value, set as a key on the frame.
  // A filter may take over an override: fn(item, frame) returns the item to send, or nothing.
  // An item flagged trackWeight (the preview of a track's weight) already holds the composite.
  // The returned function removes this registration; further calls of it do nothing.
  const overrideFilters = [];
  function addOverrideFilter(fn) {
    if (typeof fn !== "function") throw new TypeError("EXT12.addOverrideFilter needs a function");
    const entry = { fn };
    overrideFilters.push(entry);
    return () => { const i = overrideFilters.indexOf(entry); if (i >= 0) overrideFilters.splice(i, 1); };
  }
  function liveOverrides(list, frame) {
    const p = app.project;
    return list.map(item => {
      if (item && item.trackWeight) return item;       // a track weight preview carries the composite
      for (const { fn } of [...overrideFilters]) {
        try { const r = fn(item, frame); if (r) return r; } catch (err) { report("an override filter failed", err); }
      }
      const c = p.chars[item.ci], def = control(item.id);
      if (!c || !def) return item;
      const list2 = actingTracks(p, c.id).filter(t => hasKeys(t.channels[item.id]));
      return list2.length ? { ...item, v: compositeValue(c, list2, item.id, def, frame, { base: item.v }), mode: "key" } : item;
    });
  }
  const solverRequest0 = Solver.prototype.request;
  Solver.prototype.request = function (frame, opts = {}) {
    if (opts.overrides && opts.overrides.length && app.project) opts = { ...opts, overrides: liveOverrides(opts.overrides, frame) };
    return solverRequest0.call(this, frame, opts);
  };

  // ---- sanitising (design 1) ------------------------------------------------------------------
  const TRACK_COLORS = ["#38bdf8", "#f472b6", "#a3e635", "#fbbf24", "#c084fc", "#fb923c", "#2dd4bf", "#f87171"];
  const validValue = (def, v) => (def.type === "vec3" ? Array.isArray(v) && v.length === 3 && v.every(finite) : finite(v));
  const validEase = e => e === "step" || (Array.isArray(e) && e.length === 4 && e.every(finite));
  // The channel with its valid keys in frame order (the later of two keys on one frame is kept), or
  // null when no key is left. `valid` tests a key value.
  function cleanChannel(ch, valid, note) {
    if (!isObj(ch) || !Array.isArray(ch.keys)) return null;
    const byFrame = new Map();
    for (const k of ch.keys) {
      if (isObj(k) && finite(k.f) && valid(k.v)) byFrame.set(k.f, k); else note.keys++;
    }
    if (!byFrame.size) return null;
    const keys = [...byFrame.values()].sort((a, b) => a.f - b.f);
    for (const k of keys) if (k.e !== undefined && !validEase(k.e)) delete k.e;
    return { ...ch, keys };
  }
  function cleanTrack(t, charIds, note, index = 0) {
    if (!isObj(t) || !charIds.has(t.char)) { note.entries++; return null; }
    const channels = {};
    for (const id of Object.keys(isObj(t.channels) ? t.channels : {})) {
      const def = control(id), ch = def ? cleanChannel(t.channels[id], v => validValue(def, v), note) : null;
      if (ch) channels[id] = ch; else if (!def) note.keys++;
    }
    return {
      ...t,
      id: typeof t.id === "string" && t.id ? t.id : newId("trk"),
      name: String(t.name || "Layer"),
      enabled: t.enabled !== false, mute: t.mute === true, solo: t.solo === true, locked: t.locked === true,
      mode: t.mode === "additive" ? "additive" : "override",
      weight: finite(t.weight) ? clamp01(t.weight) : 1,
      targets: (Array.isArray(t.targets) ? t.targets : []).filter(id => id !== "track.weight" && !!control(id)),
      channels,
      color: typeof t.color === "string" ? t.color : TRACK_COLORS[index % TRACK_COLORS.length],
    };
  }
  function cleanNotify(n, charIds, note) {
    if (!isObj(n) || !finite(n.f)) { note.entries++; return null; }
    const out = {
      ...n,
      id: typeof n.id === "string" && n.id ? n.id : newId("ntf"),
      f: Math.max(0, Math.round(n.f)),
      dur: finite(n.dur) && n.dur > 0 ? Math.round(n.dur) : 0,
      name: String(n.name || "Notify"),
      track: String(n.track || "Notifies"),
      class: typeof n.class === "string" ? n.class : "",
      payload: isObj(n.payload) ? n.payload : {},
      color: typeof n.color === "string" ? n.color : "#f59e0b",
    };
    if (out.char !== undefined && !charIds.has(out.char)) delete out.char;       // unknown wrestler: applies to all
    return out;
  }
  const PRIMITIVES = { rotator: [-180, 180], slider: [-50, 50], plane: [[-50, 50], [-50, 50]] };
  const vec3 = (v, d) => (Array.isArray(v) && v.length === 3 && v.every(finite) ? v : d);
  function cleanPrimitive(p, note) {
    if (!isObj(p) || !PRIMITIVES[p.type]) { note.entries++; return null; }
    const plane = p.type === "plane", pair = v => Array.isArray(v) && v.length === 2 && v.every(finite);
    const anchor = isObj(p.anchor) ? p.anchor : {};
    return {
      ...p,
      id: typeof p.id === "string" && p.id ? p.id : newId("prm"),
      name: String(p.name || p.type),
      anchor: { ...(typeof anchor.bone === "string" && anchor.bone ? { bone: anchor.bone } : {}), pos: vec3(anchor.pos, [0, 0, 0]) },
      orient: vec3(p.orient, [0, 0, 0]),
      size: finite(p.size) && p.size > 0 ? p.size : 20,
      axis: ["x", "y", "z"].includes(p.axis) ? p.axis : "y",
      range: plane ? (Array.isArray(p.range) && p.range.length === 2 && p.range.every(pair) ? p.range : clone(PRIMITIVES.plane)) : pair(p.range) ? p.range : PRIMITIVES[p.type].slice(),
      value: plane ? (pair(p.value) ? p.value : [0, 0]) : finite(p.value) ? p.value : 0,
      assign: (Array.isArray(p.assign) ? p.assign : []).filter(a => isObj(a) && !!control(a.target)).map(a => ({
        ...a, component: [0, 1, 2].includes(a.component) ? a.component : null, scale: finite(a.scale) ? a.scale : 1,
        offset: finite(a.offset) ? a.offset : 0, from: ["value", "u", "v"].includes(a.from) ? a.from : "value",
      })),
    };
  }
  // Frame ranges of a driver group: [[from, to], ...] with integer frames, `to` null for "to the end";
  // sorted and merged. A group without `frames` acts on every frame (Insert sets them, see insertExtras).
  function cleanRanges(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const r of list) {
      if (!Array.isArray(r) || r.length !== 2 || !finite(r[0]) || !(r[1] === null || finite(r[1]))) continue;
      const a = Math.max(0, Math.round(r[0])), b = r[1] === null ? null : Math.round(r[1]);
      if (b !== null && b < a) continue;
      out.push([a, b]);
    }
    out.sort((x, y) => x[0] - y[0]);
    const merged = [];
    for (const r of out) {
      const last = merged[merged.length - 1];
      if (last && (last[1] === null || r[0] <= last[1] + 1)) { if (last[1] !== null) last[1] = r[1] === null ? null : Math.max(last[1], r[1]); }
      else merged.push(r.slice());
    }
    return merged;
  }
  // Whether driver group g acts on frame f.
  const groupActive = (g, f) => !Array.isArray(g.frames) || g.frames.some(([a, b]) => f >= a && (b === null || f <= b));
  // The ranges after an Insert of len + 1 frames at n: what lay at or after n moves by len + 1, and
  // the inserted frames [n, n + len] are cut out (they show the clip, not this group).
  function insertRanges(frames, n, len) {
    const out = [];
    for (const [a, b] of cleanRanges(frames || [[0, null]])) {
      if (b !== null && b < n) { out.push([a, b]); continue; }
      if (a >= n) { out.push([a + len + 1, b === null ? null : b + len + 1]); continue; }
      out.push([a, n - 1], [n + len + 1, b === null ? null : b + len + 1]);
    }
    return cleanRanges(out);
  }
  function cleanDriverGroup(g, charIds, note) {
    if (!isObj(g) || !charIds.has(g.char)) { note.entries++; return null; }
    const frames = cleanRanges(g.frames);
    const primitives = (Array.isArray(g.primitives) ? g.primitives : []).map(p => cleanPrimitive(p, note)).filter(Boolean);
    const prims = new Set(primitives.map(p => "prim." + p.id)), channels = {};
    const value = v => finite(v) || (Array.isArray(v) && v.length === 2 && v.every(finite));
    for (const id of Object.keys(isObj(g.channels) ? g.channels : {})) {
      const ch = prims.has(id) ? cleanChannel(g.channels[id], value, note) : null;
      if (ch) channels[id] = ch; else if (!prims.has(id)) note.keys++;
    }
    return {
      ...g,
      id: typeof g.id === "string" && g.id ? g.id : newId("drv"),
      name: String(g.name || "Group"),
      enabled: g.enabled !== false,
      script: typeof g.script === "string" ? g.script : "",
      scriptEnabled: g.scriptEnabled !== false,
      trusted: false,              // trust is granted per tab session and never read from project data
      primitives, channels,
      ...(frames ? { frames } : { frames: undefined }),
    };
  }
  const uniqueIds = (list, prefix) => { const seen = new Set(); for (const x of list) { if (seen.has(x.id)) x.id = newId(prefix); seen.add(x.id); } return list; };

  // Called by the patched project sanitiser (Qu) on every project that is loaded, opened or set.
  // A version 1 project is a version 2 project without tracks, notifies and drivers; nothing in it
  // is changed.
  function sanitize(p) {
    const note = { entries: 0, keys: 0 }, charIds = new Set((p.chars || []).map(c => c && c.id));
    for (const c of p.chars || []) {
      if (!isObj(c)) continue;
      for (const id of Object.keys(c.channels || {})) {
        if (!isExtId(id)) continue;
        const def = control(id), ch = cleanChannel(c.channels[id], v => validValue(def, v), note);
        if (ch) c.channels[id] = ch; else delete c.channels[id];
      }
      for (const id of Object.keys(c.base || {})) if (isExtId(id) && !validValue(control(id), c.base[id])) { delete c.base[id]; note.keys++; }
    }
    p.tracks = uniqueIds((Array.isArray(p.tracks) ? p.tracks : []).map((t, i) => cleanTrack(t, charIds, note, i)).filter(Boolean), "trk");
    p.notifies = uniqueIds((Array.isArray(p.notifies) ? p.notifies : []).map(n => cleanNotify(n, charIds, note)).filter(Boolean), "ntf").sort((a, b) => a.f - b.f);
    p.drivers = { ...(isObj(p.drivers) ? p.drivers : {}), groups: uniqueIds(((isObj(p.drivers) && Array.isArray(p.drivers.groups)) ? p.drivers.groups : []).map(g => cleanDriverGroup(g, charIds, note)).filter(Boolean), "drv") };
    if (finite(p.version) && p.version > FILE_VERSION)
      toast(`This project was written by a newer Motion Editor (file version ${p.version}). Data that this version does not know is kept but not used.`, "warn");
    else p.version = FILE_VERSION;
    if (note.entries || note.keys) {
      const msg = `Invalid layer data was removed from “${p.name || "the project"}”: ${note.entries} entr${note.entries === 1 ? "y" : "ies"}, ${note.keys} key${note.keys === 1 ? "" : "s"} or channel${note.keys === 1 ? "" : "s"}.`;
      console.warn("Motion Editor 1.2: " + msg);
      toast(msg, "warn");
    }
    return p;
  }

  // ---- carrying the 1.2 data through clips (design 1) ---------------------------------------
  // Applies frame -> frame' to every key of a channel map; of two keys that land on one frame the
  // later one is kept.
  function retimeChannels(channels, frame) {
    for (const id of Object.keys(channels || {})) {
      const byFrame = new Map();
      for (const k of channels[id].keys) { k.f = frame(k.f); byFrame.set(k.f, k); }
      channels[id].keys = [...byFrame.values()].sort((a, b) => a.f - b.f);
    }
  }
  // Scales distances (position channels) by k, as the clip library does for the stock channels.
  function scaleChannels(channels, k, skip = () => false) {
    if (Math.abs(k - 1) < 1e-9) return;
    for (const id of Object.keys(channels || {})) {
      const def = control(id);
      if (def && def.type === "vec3" && def.kind === "pos" && !skip(id)) for (const key of channels[id].keys) key.v = key.v.map(x => x * k);
    }
  }
  const driverGroups = p => (isObj(p.drivers) && Array.isArray(p.drivers.groups) ? p.drivers.groups : []);

  // Tracks, notifies and drivers of a project as stored in a library clip: wrestlers are referred
  // to by index, as the clip does for contacts. Also used for a project file imported as a clip.
  function clipExtras(p) {
    const chars = Array.isArray(p.chars) ? p.chars : [], index = id => chars.findIndex(c => c && c.id === id);
    const list = v => (Array.isArray(v) ? v.filter(isObj) : []);
    return {
      tracks: clone(list(p.tracks)).map(t => ({ ...t, char: index(t.char) })).filter(t => t.char >= 0),
      notifies: clone(list(p.notifies)).map(n => { const i = index(n.char); if (i >= 0) n.char = i; else delete n.char; return n; }),
      drivers: { groups: clone(list(driverGroups(p))).map(g => ({ ...g, char: index(g.char), trusted: false })).filter(g => g.char >= 0) },
    };
  }
  const fileExtras = clipExtras;

  // The extras of a clip converted to the current project: frames times `t` (frame-rate ratio),
  // distances times the rig scale ratio of the wrestler (conv[i].k), new ids, wrestler indices
  // resolved to the ids of this project. `conv` is the per-wrestler result of the clip conversion.
  function convertExtras(clip, t, conv) {
    const p = app.project, note = { entries: 0, keys: 0 }, charIds = new Set(p.chars.map(c => c.id));
    const toId = v => (typeof v === "number" ? (p.chars[v] || {}).id : charIds.has(v) ? v : undefined);
    const scaleOf = id => { const c = conv && conv[p.chars.findIndex(ch => ch.id === id)]; return c && finite(c.k) ? c.k : 1; };
    const frame = f => Math.round(f * t), list = v => (Array.isArray(v) ? v.filter(isObj) : []);
    const tracks = [], notifies = [], groups = [];
    list(clip.tracks).forEach((src, i) => {
      const tr = cleanTrack({ ...clone(src), char: toId(src.char), id: newId("trk") }, charIds, note, i);
      if (!tr) return;
      retimeChannels(tr.channels, frame); scaleChannels(tr.channels, scaleOf(tr.char));
      tracks.push(tr);
    });
    for (const src of list(clip.notifies)) {
      const n = cleanNotify({ ...clone(src), id: newId("ntf"), ...(src.char !== undefined ? { char: toId(src.char) } : {}) }, charIds, note);
      if (!n) continue;
      n.f = frame(n.f); n.dur = frame(n.dur);
      notifies.push(n);
    }
    for (const src of list(driverGroups(clip))) {
      const g = cleanDriverGroup({ ...clone(src), char: toId(src.char), id: newId("drv") }, charIds, note);
      if (!g) continue;
      const k = scaleOf(g.char);
      retimeChannels(g.channels, frame);
      if (Array.isArray(g.frames)) g.frames = cleanRanges(g.frames.map(([a, b]) => [frame(a), b === null ? null : frame(b)]));
      for (const prim of g.primitives) { prim.anchor.pos = prim.anchor.pos.map(x => x * k); prim.size *= k; }
      groups.push(g);
    }
    if (note.entries || note.keys) toast(`“${clip.name || "The clip"}” contained layer data that does not fit this project; ${note.entries + note.keys} item${note.entries + note.keys === 1 ? " was" : "s were"} left out.`, "warn");
    return { tracks, notifies: notifies.sort((a, b) => a.f - b.f), drivers: { groups } };
  }

  // A clip may hold data for some wrestlers only (conv.chars[i] is null for the others; the
  // animation import makes such clips). The core then leaves the channels of the other wrestlers
  // alone, and so must the layers that belong to them. Returns the ids of the wrestlers the
  // converted clip `conv` has data for.
  const clipCharIds = (project, conv) => new Set(project.chars.filter((c, i) => !Array.isArray(conv.chars) || !!conv.chars[i]).map(c => c.id));

  // Quick Load and Open Copy: the clip replaces the tracks and driver groups of the wrestlers it has
  // data for, and all notifies (as it replaces all markers), so nothing of the previous clip remains
  // on them. Tracks and driver groups of the other wrestlers stay with their channels.
  function applyExtras(project, conv) {
    const replaced = clipCharIds(project, conv), kept = list => (Array.isArray(list) ? list.filter(x => isObj(x) && !replaced.has(x.char)) : []);
    project.tracks = kept(project.tracks).concat(conv.tracks || []);
    project.notifies = conv.notifies || [];
    project.drivers = { ...(conv.drivers || {}), groups: kept(driverGroups(project)).concat((conv.drivers && conv.drivers.groups) || []) };
  }
  // Quick Load merges the defaults of the clip into the wrestler; FK defaults of the previous clip
  // that the new clip does not set would otherwise stay.
  function dropExtBase(base) {
    for (const id of Object.keys(base || {})) if (isExtId(id)) delete base[id];
  }
  // Insert: the controls to carry are the stock ones plus the FK ids present on either side.
  // `clipChar` is the converted copy of the clip. An FK id that only the project uses gets its
  // default there, so the inserted frames show the clip without the FK pose of the project.
  function insertControls(char, clipChar) {
    const ids = new Set();
    for (const src of [char.channels, char.base, clipChar.channels, clipChar.base]) for (const id of Object.keys(src || {})) if (isExtId(id)) ids.add(id);
    if (!ids.size) return CONTROLS;
    const defs = [...ids].map(control);
    for (const def of defs) if (!clipChar.channels[def.id] && clipChar.base[def.id] === undefined) clipChar.base[def.id] = cloneVal(def.def);
    return CONTROLS.concat(defs);
  }
  // Limits a track to the frames [from, to] with keys on its weight channel.
  function gateTrack(track, from, to) {
    const w = track.channels["track.weight"], at = f => (w ? evalChannel(w, 100, f, "num") : 100);
    const edge = f => (w && w.keys.find(k => k.f === f)) || {};
    const keys = (w ? w.keys : []).filter(k => k.f > from && k.f < to);
    keys.push({ ...edge(from), f: from, v: at(from) }, { f: to, v: at(to), e: "step" }, { f: to + 1, v: 0 });
    if (from > 0) keys.push({ f: from - 1, v: 0, e: "step" });
    track.channels["track.weight"] = { ...(w || {}), keys: keys.sort((a, b) => a.f - b.f) };
  }
  // Insert of a clip of `len` frames at frame n. Keys at or after n move by len + 1 in the tracks and
  // driver groups of the wrestlers the clip has data for; like the channels of a wrestler, those of
  // the other wrestlers stay where they are. Notifies move like markers and contacts, whatever
  // their wrestler; a notify state that spans n is stretched like a contact. The tracks of the clip
  // are added after the existing ones and limited to the inserted frames.
  //
  // The layers of the timeline keep their values on the frames before n and after the inserted
  // frames: a channel with keys on both sides of n gets keys at n - 1 and n with its values there
  // before it moves (holdKeys), so the curve is not stretched across the inserted frames. Tracks of
  // the moved wrestlers are switched off on the inserted frames (their weight is 0 there), and their
  // driver groups do not act there (group.frames); the groups of the clip act on the inserted
  // frames only. So the frames before n are those of the timeline, and the inserted frames show the
  // clip with its own layers.
  function holdKeys(channels, n, neutralOf) {
    for (const id of Object.keys(channels || {})) {
      const ch = channels[id];
      if (!ch || !Array.isArray(ch.keys) || !ch.keys.length || n <= 0) continue;
      if (!(ch.keys[0].f < n && ch.keys[ch.keys.length - 1].f >= n)) continue;
      const def = id === "track.weight" ? { type: "num" } : control(id), v0 = ch.keys[0].v;
      // A channel that is not a control (a primitive: a number or [u, v]) is evaluated per component.
      const value = f => {
        if (def) return cloneVal(evalChannel(ch, neutralOf(id), f, def.type));
        if (!Array.isArray(v0)) return evalChannel(ch, neutralOf(id), f, "num");
        const neutral = neutralOf(id);
        return v0.map((_, i) => evalChannel({ ...ch, keys: ch.keys.map(k => ({ ...k, v: Array.isArray(k.v) ? k.v[i] : k.v })) }, Array.isArray(neutral) ? neutral[i] : 0, f, "num"));
      };
      const add = [n - 1, n].filter(f => !ch.keys.some(k => Math.abs(k.f - f) < 1e-6)).map(f => ({ f, v: value(f) }));
      if (add.length) ch.keys = ch.keys.concat(add).sort((a, b) => a.f - b.f);
    }
  }
  // Weight 0 on [n, n + len] for a track that was shifted by insertExtras; unchanged elsewhere.
  function gateOut(track, n, len) {
    const w = track.channels["track.weight"], at = f => (w ? evalChannel(w, 100, f, "num") : 100);
    const before = n > 0 ? at(n - 1) : null, after = at(n + len + 1);
    const keys = (w ? w.keys : []).filter(k => k.f < n - 1 || k.f > n + len + 1);
    const old = f => (w && w.keys.find(k => Math.abs(k.f - f) < 1e-6)) || {};
    if (before !== null) keys.push({ ...old(n - 1), f: n - 1, v: before, e: "step" });
    keys.push({ f: n, v: 0, e: "step" }, { ...old(n + len + 1), f: n + len + 1, v: after });
    track.channels["track.weight"] = { ...(w || {}), keys: keys.sort((a, b) => a.f - b.f) };
  }
  function insertExtras(project, conv, n, len) {
    const shift = f => (f >= n ? f + len + 1 : f), place = f => f + n, moved = clipCharIds(project, conv);
    const neutralTrack = id => (id === "track.weight" ? 100 : cloneVal((control(id) || { def: 0 }).def));
    for (const t of project.tracks || []) {
      if (!moved.has(t.char)) continue;
      holdKeys(t.channels, n, neutralTrack);
      retimeChannels(t.channels, shift);
      gateOut(t, n, len);
    }
    for (const m of project.notifies || []) { if (m.f >= n) m.f += len + 1; else if (m.dur > 0 && m.f + m.dur >= n) m.dur += len + 1; }
    for (const g of driverGroups(project)) {
      if (!moved.has(g.char)) continue;
      const prims = new Map((g.primitives || []).filter(isObj).map(q => ["prim." + q.id, q]));
      holdKeys(g.channels, n, id => cloneVal(prims.has(id) ? prims.get(id).value : 0));
      retimeChannels(g.channels, shift);
      g.frames = insertRanges(g.frames, n, len);
    }
    project.tracks = project.tracks || []; project.notifies = project.notifies || [];
    for (const t of conv.tracks || []) { retimeChannels(t.channels, place); gateTrack(t, n, n + len); project.tracks.push(t); }
    for (const m of conv.notifies || []) { m.f += n; project.notifies.push(m); }
    project.notifies.sort((a, b) => a.f - b.f);
    if (!isObj(project.drivers)) project.drivers = { groups: [] };
    for (const g of (conv.drivers && conv.drivers.groups) || []) {
      retimeChannels(g.channels, place);
      // The clip's own ranges (if any) inside the clip, placed at n; otherwise the inserted frames.
      const own = cleanRanges(g.frames || [[0, len]]).map(([a, b]) => [a, b === null ? len : Math.min(b, len)]).filter(([a, b]) => a <= len && b >= a);
      g.frames = cleanRanges(own.map(([a, b]) => [a + n, b + n]));
      project.drivers.groups.push(g);
    }
  }
  // Frame-rate change with "rescale key times": every frame number times v.
  function scaleTime(project, v) {
    const frame = f => Math.round(f * v);
    for (const t of project.tracks || []) retimeChannels(t.channels, frame);
    for (const m of project.notifies || []) { m.f = frame(m.f); m.dur = frame(m.dur || 0); }
    for (const g of driverGroups(project)) {
      retimeChannels(g.channels, frame);
      if (Array.isArray(g.frames)) g.frames = cleanRanges(g.frames.map(([a, b]) => [frame(a), b === null ? null : frame(b)]));
    }
  }
  // A wrestler received a character of another size: distances in its tracks follow, with the rule
  // of the base channels (Root Travel keeps its world distances).
  function rescaleChar(char, k) {
    for (const t of app.project.tracks || []) if (t.char === char.id) scaleChannels(t.channels, k, id => id.startsWith("root"));
  }
  // A primitive of a driver group in the mirror M = diag(-1, 1, 1). Its frame R becomes M R M (what
  // orient [x, -y, -z] gives), so the handle keeps its world position mirrored only when its local
  // coordinate along the local x axis of the primitive changes sign. Per type and axis letter (the
  // frames of editor/ext/drivers.js) the rule names the value component that holds that coordinate
  // (null: the value is a number) and the pivot b of the map v -> b - v: a rotator about its local
  // z measures its angle from local x, so the angle becomes 180 - angle; the other rules negate.
  // Rest value, range and every key of the channel "prim.<id>" are mapped; returns the rule or null.
  const PRIM_MIRROR = { rotator: { y: [null, 0], z: [null, 180] }, slider: { x: [null, 0] }, plane: { y: [1, 0], z: [0, 0] } };
  function mirrorPrimitive(prim, channel) {
    const rule = (PRIM_MIRROR[prim.type] || {})[prim.axis || "y"];
    if (!rule) return null;
    const [k, b] = rule, flip = x => b - x, two = v => Array.isArray(v) && v.length === 2 && v.every(finite);
    const map = v => (k === null ? (finite(v) ? flip(v) : v) : Array.isArray(v) ? v.map((x, i) => (i === k && finite(x) ? flip(x) : x)) : v);
    prim.value = map(prim.value);
    const range = k === null ? prim.range : Array.isArray(prim.range) ? prim.range[k] : null;
    if (two(range)) { const swapped = [flip(range[1]), flip(range[0])]; if (k === null) prim.range = swapped; else prim.range[k] = swapped; }
    if (channel && Array.isArray(channel.keys)) for (const key of channel.keys) key.v = map(key.v);
    return rule;
  }
  // Left/right mirror of the extras of project q, whose wrestlers are already mirrored.
  // swapWords renames "left"/"right" in names (ext-1.1).
  function mirrorExtras(q, swapWords = s => s) {
    const ciOf = id => q.chars.findIndex(c => c.id === id);
    for (const t of q.tracks || []) {
      const ci = ciOf(t.char);
      t.targets = (t.targets || []).map(id => mirrorId(id, ci));
      t.channels = mirrorChannels(t.channels, ci);
      t.name = swapWords(t.name);
    }
    for (const n of q.notifies || []) n.name = swapWords(n.name);
    for (const g of driverGroups(q)) {
      const ci = ciOf(g.char), rig = rigOfChar(ci);
      g.name = swapWords(g.name);
      for (const prim of g.primitives || []) {
        prim.name = swapWords(prim.name);
        if (prim.anchor && prim.anchor.bone) prim.anchor.bone = mirrorBone(prim.anchor.bone, ci);
        if (prim.anchor && prim.anchor.pos) prim.anchor.pos = [-prim.anchor.pos[0], prim.anchor.pos[1], prim.anchor.pos[2]];
        if (prim.orient) prim.orient = [prim.orient[0], -prim.orient[1], -prim.orient[2]];
        const rule = mirrorPrimitive(prim, isObj(g.channels) ? g.channels["prim." + prim.id] : null);
        for (const a of prim.assign || []) {
          if (a.kind === "lookAt") {                 // aims at the (mirrored) handle; the weight stays
            a.target = mirrorId(a.target, ci);
            if (typeof a.bone === "string") a.bone = mirrorBone(a.bone, ci);
            continue;
          }
          // The driven value changes sign (sigma) where the mirrored channel component does. When
          // the value the assignment reads went to b - value (mirrorPrimitive), scale and offset
          // follow, so that offset + scale * value is the mirror image of the old output.
          const def = control(a.target), probe = def && def.type === "vec3" ? [1, 1, 1] : 1, m = def ? mirrorValue(a.target, probe, ci) : probe;
          const s = Array.isArray(m) ? (a.component === null ? 1 : Math.sign(m[a.component]) || 1) : Math.sign(m) || 1;
          const sigma = s < 0 && rig ? -1 : 1, flipped = !!rule && rule[0] === (prim.type === "plane" ? (a.from === "v" ? 1 : 0) : null);
          a.target = mirrorId(a.target, ci);
          const scale = finite(a.scale) ? a.scale : 1, offset = finite(a.offset) ? a.offset : 0;
          a.offset = sigma * (flipped && rule[1] ? offset + scale * rule[1] : offset) + 0;
          a.scale = (flipped ? -sigma : sigma) * scale + 0;
        }
      }
    }
    return q;
  }

  // ---- keyboard and shared storage (design 2.5) -----------------------------------------------
  // True when a key event comes from a place where the user types text, or from inside an element
  // marked data-own-keys (a window that handles its own keys, such as the script window of the
  // drivers: a button there must not pass N, P or K on to the editor).
  function isTypingTarget(e) {
    const t = e && e.target;
    if (!t || !t.tagName) return false;
    return /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable === true
      || !!(t.closest && t.closest('[contenteditable=""],[contenteditable="true"],[data-own-keys]'));
  }

  // A JSON value in localStorage that every tab of the editor shares.
  //   get()        the stored value, or null
  //   set(value)   true when stored; false (with a message to the user) when the browser refused
  //   remove()
  //   on(fn)       fn(value, { remote }) after every change; remote = made by another tab
  const stores = new Map();
  function sharedStore(key, { label = "shared data" } = {}) {
    if (stores.has(key)) return stores.get(key);
    const fns = new Set();
    const read = text => {
      if (text == null) return null;
      try { return JSON.parse(text); } catch (err) { report(`the stored value of "${key}" is not valid JSON`, err); return null; }
    };
    const notify = (value, remote) => { for (const fn of [...fns]) { try { fn(value, { remote }); } catch (err) { report(`a listener of the shared store "${key}" failed`, err); } } };
    const store = {
      key,
      get() { try { return read(localStorage.getItem(key)); } catch (err) { report(`the shared store "${key}" cannot be read`, err); return null; } },
      set(value) {
        try { localStorage.setItem(key, JSON.stringify(value)); }
        catch (err) {
          const full = err && (err.name === "QuotaExceededError" || err.code === 22);
          toast(full ? `The browser storage is full: the ${label} could not be shared with the other tabs.` : `The ${label} could not be stored (${err.message}).`, "warn");
          return false;
        }
        notify(value, false);
        return true;
      },
      remove() { try { localStorage.removeItem(key); } catch (err) { report(`the shared store "${key}" cannot be cleared`, err); } notify(null, false); },
      on(fn) { fns.add(fn); return () => fns.delete(fn); },
      _remote(text) { notify(read(text), true); },
    };
    stores.set(key, store);
    return store;
  }
  window.addEventListener("storage", e => { const s = e.key && stores.get(e.key); if (s) s._remote(e.newValue); });

  // ---- tabs (design 2.5) ------------------------------------------------------------------------
  // addTab(id, label, build, options) adds a tab with the right-hand panel div.rpanel.p-<id>, or
  // replaces the label and panel builder of a tab added earlier (the foundation registers "tracks"
  // and "drivers" as placeholders). build(panel) fills the empty panel once; the extension
  // refreshes it afterwards. Digits 1 to 9 select the first nine tabs.
  //   options.keepOnContactSelect   selecting a contact on the timeline does not leave the tab
  const tabs = new Map();
  const KEEP_ON_CONTACT = new Set(["markers"]);
  // Nine tabs need more room than the seven of 1.1; how much depends on the fonts of the system,
  // on the selected tab (its label is bold) and on what other extensions add to the top bar. The
  // tab buttons are therefore fitted by measurement instead of fixed window widths: fitTopBar
  // applies the roomiest step of BAR_FIT at which the top bar holds all of its content, so the
  // buttons at its right end (Bake, Export FBX) are not pushed out of the window. The buttons of
  // the bar keep their size. Below the tightest step (about 1270 px) the bar is cut off, as in 1.1.
  // Each step: side padding of a tab, type size of a tab, gap between tabs, gap between the items
  // of the bar, in px. The first step is the look of the base style sheet.
  const BAR_FIT = [[16, 14.5, 4, 8], [13, 14.5, 3, 8], [10, 14.5, 2, 8], [8, 14, 1, 8], [6, 13.5, 0, 8], [4, 13.5, 0, 8], [3, 13, 0, 8], [3, 13, 0, 6]];
  const TAB_BAR_CSS = `.topbar { gap: var(--bar-gap, 8px); }
.topbar > .btn, .topbar > .saved { flex-shrink: 0; }
nav.tabs { gap: var(--tab-gap, 4px); }
nav.tabs button { padding: 0 var(--tab-pad, 16px); font-size: var(--tab-font, 14.5px); }
`;
  function fitTopBar() {
    const bar = document.querySelector("header.topbar");
    if (!bar || !bar.clientWidth) return;
    for (let i = 0; i < BAR_FIT.length; i++) {
      const [pad, font, gap, barGap] = BAR_FIT[i];
      bar.style.setProperty("--tab-pad", pad + "px"); bar.style.setProperty("--tab-font", font + "px");
      bar.style.setProperty("--tab-gap", gap + "px"); bar.style.setProperty("--bar-gap", barGap + "px");
      bar.dataset.fit = String(i);
      if (bar.scrollWidth <= bar.clientWidth) break;                // reading the width lays the bar out with this step
    }
  }
  // Fits the bar again whenever its width or its content changes.
  function watchTopBar() {
    const bar = document.querySelector("header.topbar");
    if (!bar) return;
    if (typeof ResizeObserver === "function") new ResizeObserver(fitTopBar).observe(bar);
    else window.addEventListener("resize", fitTopBar);
    new MutationObserver(fitTopBar).observe(bar, { childList: true, subtree: true, characterData: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTopBar);
    fitTopBar();
  }
  let started = false, styleEl = null;
  function addTab(id, label, build, { keepOnContactSelect = false } = {}) {
    if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`invalid tab id "${id}"`);
    if (typeof build !== "function") throw new TypeError("EXT12.addTab needs a function that builds the panel");
    const tab = tabs.get(id) || { id, panel: null };
    Object.assign(tab, { label, build, keepOnContactSelect });
    tabs.set(id, tab);
    const entry = TABS.find(t => t[0] === id);
    if (entry) entry[1] = label; else TABS.push([id, label]);
    if (started) mountTab(tab);
    return tab;
  }
  const keepsTab = id => KEEP_ON_CONTACT.has(id) || (tabs.has(id) && tabs.get(id).keepOnContactSelect);
  function mountTab(tab) {
    const n = TABS.findIndex(t => t[0] === tab.id) + 1, nav = document.querySelector("nav.tabs");
    if (!tab.panel) {
      tab.panel = el(`div.rpanel.p-${tab.id}`);
      document.querySelector("aside.right").append(tab.panel);
      if (!styleEl) document.head.append(styleEl = el("style", null, TAB_BAR_CSS));
      styleEl.textContent += `body[data-tab="${tab.id}"] .p-${tab.id} { display: flex; }\n`;
    }
    let button = nav && nav.querySelector(`[data-tab="${tab.id}"]`);
    if (nav && !button) nav.append(button = el("button", { "data-tab": tab.id, onclick: () => setTab(tab.id) }));
    if (button) { button.textContent = tab.label; button.title = n <= 9 ? `${tab.label} (${n})` : tab.label; button.classList.toggle("on", app.tab === tab.id); }
    clearEl(tab.panel);
    try { tab.build(tab.panel); }
    catch (err) { report(`the ${tab.label} tab could not be built`, err); toast(`The ${tab.label} tab could not be built: ${err.message}`, "error"); }
  }
  const placeholder = (title, text) => panel => panel.append(
    el("div.insp-head", null, icon("curve", 15), el("b", null, title)),
    el("div.insp-body", null, el("div.note", null, text)));
  addTab("tracks", "Tracks", placeholder("Tracks", "Animation tracks are not installed in this build (editor/ext/tracks.js)."), { keepOnContactSelect: true });
  addTab("drivers", "Drivers", placeholder("Drivers", "Viewport drivers are not installed in this build (editor/ext/drivers.js)."), { keepOnContactSelect: true });

  // ---- timeline lanes (design 2.5) --------------------------------------------------------------
  // A lane adds rows to the timeline and owns their bodies.
  //   timelineLanes.add({
  //     id, order,                         lanes are asked in ascending order
  //     rows(tl) -> [{ label, at, head, key, ... }]
  //                                        at: "top" (under the ruler) | wrestler index (after the rows
  //                                        of that wrestler) | "contacts" (above CONTACTS) | "bottom"
  //                                        (default). head: true gives a collapsible header row
  //                                        (collapsed when tl.collapsed.has(key)). Other properties
  //                                        are kept on the row for the lane's own use.
  //     draw(g, row, geom)                 paints the body of one row; the canvas is clipped to the row
  //                                        below the ruler. geom: { tl, row, y, h, mid, left, right, x(f) }
  //     drawLabel(g, row, geom)            optional, paints over the label cell
  //     down(e, hit) -> true               optional pointer handlers. hit: { tl, row, x, y, f, frame,
  //     move, up, cancel, dblclick, cursor   inLabel }. When down returns true the lane receives move
  //                                        and up (or cancel) and the base timeline ignores the gesture;
  //                                        otherwise the base scrubs or box-selects as on any row.
  //                                        cursor(e, hit) -> CSS cursor | nothing is asked while the
  //                                        pointer hovers over the row with no button pressed.
  //   })
  // Pointer events are taken in the capture phase, before the handlers of the base timeline. A lane
  // sees no events of a gesture that the base timeline or another lane has started.
  const lanes = [];
  const laneErrors = new Set();
  let timeline = null;
  function laneError(lane, err) {
    report(`the timeline lane "${lane.id}" failed`, err);
    if (!laneErrors.has(lane.id)) { laneErrors.add(lane.id); toast(`The timeline lane “${lane.id}” failed: ${err.message}`, "error"); }
  }
  const timelineLanes = {
    add(lane) {
      if (!isObj(lane) || typeof lane.id !== "string" || typeof lane.rows !== "function" || typeof lane.draw !== "function")
        throw new TypeError("a timeline lane needs an id, rows(tl) and draw(g, row, geom)");
      timelineLanes.remove(lane.id);
      lanes.push(lane);
      lanes.sort((a, b) => (a.order || 0) - (b.order || 0));
      laneErrors.delete(lane.id);
      timelineLanes.redraw();
      return lane;
    },
    remove(id) { const i = lanes.findIndex(l => l.id === id); if (i >= 0) lanes.splice(i, 1); timelineLanes.redraw(); },
    get: id => lanes.find(l => l.id === id) || null,
    list: () => lanes.slice(),
    redraw() { if (timeline) timeline.draw(); },
    // Scrolls the timeline vertically so that the rows of lane `id` are in view. When they do not all
    // fit, the scroll position shows the most of them, a content row (a track, a group) counting twice
    // as much as a head row; a tie keeps the current position, then takes the higher one. Returns true when the lane has rows.
    reveal(id) {
      if (!timeline || !timeline.hh) return false;
      timeline.buildRows();
      const rows = timeline.rows.map((r, i) => (r.lane && r.lane.id === id ? { i, w: r.kind === "head" ? 1 : 2 } : null)).filter(Boolean);
      if (!rows.length) return false;
      const view = timeline.hh - RULER_H, max = Math.max(0, timeline.rows.length * ROW_H - view);
      const clampV = v => Math.max(0, Math.min(max, v));
      const score = v => rows.reduce((a, r) => a + (r.i * ROW_H >= v - 1e-6 && (r.i + 1) * ROW_H <= v + view + 1e-6 ? r.w : 0), 0);
      let best = clampV(timeline.vscroll || 0), top = score(best);
      const all = rows.reduce((a, r) => a + r.w, 0);
      if (top < all) {
        for (const v of rows.flatMap(r => [r.i * ROW_H, (r.i + 1) * ROW_H - view]).map(clampV).sort((a, b) => a - b)) {
          const sc = score(v);
          if (sc > top) { top = sc; best = v; }
        }
      }
      if (best !== timeline.vscroll) { timeline.vscroll = best; timeline.draw(); }
      return true;
    },
  };

  const buildRows0 = Timeline.prototype.buildRows;
  Timeline.prototype.buildRows = function () {
    buildRows0.call(this);
    if (!lanes.length) return;
    const fixed = { top: [], contacts: [], bottom: [] }, perChar = new Map();
    for (const lane of lanes) {
      let rows = [];
      try { rows = lane.rows(this) || []; } catch (err) { laneError(lane, err); }
      for (const r of rows) {
        const row = { ...r, type: r.head ? "chead" : "lane", lane, label: String(r.label === undefined ? lane.id : r.label), key: r.key || `lane:${lane.id}` };
        if (typeof r.at === "number") { if (!perChar.has(r.at)) perChar.set(r.at, []); perChar.get(r.at).push(row); }
        else (fixed[r.at] || fixed.bottom).push(row);
      }
    }
    const out = fixed.top.slice();
    let ci = -1;
    const closeChar = () => { if (ci >= 0 && perChar.has(ci)) out.push(...perChar.get(ci)); ci = -1; };
    for (const row of this.rows) {
      if (row.type === "char") { closeChar(); ci = row.ci; }
      else if (row.type === "chead") { closeChar(); out.push(...fixed.contacts); }
      out.push(row);
    }
    closeChar();
    this.rows = out.concat(fixed.bottom);
  };

  const draw0 = Timeline.prototype.draw;          // base draw, wrapped by ext-1.1 (markers)
  Timeline.prototype.draw = function () {
    draw0.call(this);
    if (!lanes.length || !app.project || !this.w) return;
    const g = this.ctx;
    let painted = false;
    this.rows.forEach((row, index) => {
      if (!row.lane || row.type !== "lane") return;                 // header rows are painted by the base
      const y = this.rowY(index), top = Math.max(y, RULER_H);
      if (y + ROW_H <= RULER_H || y > this.hh) return;
      const geom = { tl: this, row, index, y, h: ROW_H, mid: y + ROW_H / 2, left: LABEL_W, right: this.w, x: f => this.x(f) };
      const cell = (x, w, fn) => {
        g.save(); g.beginPath(); g.rect(x, top, w, y + ROW_H - top); g.clip();
        try { fn.call(row.lane, g, row, geom); } catch (err) { laneError(row.lane, err); }
        g.restore();
      };
      cell(LABEL_W, this.w - LABEL_W, row.lane.draw);
      if (typeof row.lane.drawLabel === "function") cell(0, LABEL_W, row.lane.drawLabel);
      painted = true;
    });
    if (!painted) return;
    // The playhead belongs on top of the lane bodies.
    const x = Math.round(this.x(app.frame)) + .5;
    if (x >= LABEL_W) {
      g.save(); g.beginPath(); g.rect(LABEL_W, RULER_H, this.w - LABEL_W, this.hh - RULER_H); g.clip();
      g.strokeStyle = "#22d3ee"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, RULER_H); g.lineTo(x, this.hh); g.stroke();
      g.restore();
    }
  };

  // ---- the selection the keyboard acts on --------------------------------------------------------
  // The timeline holds several selections: base keys (T.selKeys), a contact (T.selContact), notifies,
  // track keys and the pose range of the Tracks tab. A selection made in one place clears the key
  // selections of the others, so Delete, Ctrl+C and Ctrl+X act on what the user selected last.
  // Owners: "base" (keys of the base rows), "contacts", the id of a timeline lane that took a press
  // ("notifies", "tracks", "drivers", "fk"), or a name an extension claims for a selection made in
  // its panel. Listeners of the event "selection-owner" (owner) drop their own key selection when
  // the owner is another one; claimSelection clears T.selKeys itself.
  let selectionOwner = null;
  function claimSelection(owner) {
    selectionOwner = owner || null;
    if (selectionOwner !== "base" && app.selKeys && app.selKeys.length) { app.selKeys = []; if (timeline) timeline.draw(); }
    emit("selection-owner", selectionOwner);
    return selectionOwner;
  }

  function bindLanes(tl) {
    const cv = tl.cv;
    let active = null, taken = false, contact0 = null, ignored = null, lastHit = null;
    const hit = e => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, row = y >= RULER_H ? tl.rowAt(y) : null;
      return { tl, x, y, row: row && row.lane && row.type === "lane" ? row : null, f: tl.f(x), frame: Math.round(tl.f(x)), inLabel: x < LABEL_W };
    };
    const call = (lane, name, e, h) => {
      if (typeof lane[name] !== "function") return false;
      try { return lane[name](e, h); } catch (err) { laneError(lane, err); return false; }
    };
    cv.addEventListener("pointerdown", e => {
      taken = false; contact0 = app.selContact; ignored = null;
      const h = hit(e);
      if (!h.row || !call(h.row.lane, "down", e, h)) return;
      taken = true;
      e.stopImmediatePropagation(); e.preventDefault();
      cv.focus(); cv.setPointerCapture(e.pointerId);
      active = { lane: h.row.lane, row: h.row, pointerId: e.pointerId };
      lastHit = h;
      claimSelection(h.row.lane.id);
    }, true);
    // A press the base timeline handled (bubble phase, after its own listeners): a key or contact it
    // selected takes the keyboard from the lanes. Box selections end on the release.
    const baseClaim = () => {
      if (taken) return;
      if (app.selKeys.length && selectionOwner !== "base") claimSelection("base");
      else if (app.selContact && app.selContact !== contact0 && selectionOwner !== "contacts") claimSelection("contacts");
    };
    cv.addEventListener("pointerdown", baseClaim);
    cv.addEventListener("pointerup", baseClaim);
    // Escape cancels a drag of a lane: the lane restores what it moved, and the rest of the gesture is
    // ignored. Registered on window in the capture phase before the key handlers of the extensions.
    window.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      if (!active && (tl.mode === "keys" || tl.mode === "box" || tl.mode === "contact")) {
        // a key drag, box selection or contact drag of the base timeline: its release then does nothing
        tl.mode = null; tl.dragDf = 0; tl.box = null; tl.dragContact = null; tl.draw();
        e.preventDefault(); e.stopImmediatePropagation();
        return;
      }
      if (!active) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const a = active;
      active = null; ignored = a.pointerId;
      try { cv.releasePointerCapture(a.pointerId); } catch (err) { /* already released */ }
      call(a.lane, "cancel", e, { ...(lastHit || { tl }), row: a.row });
    }, true);
    cv.addEventListener("pointermove", e => {
      if (ignored !== null && e.pointerId === ignored) { e.stopImmediatePropagation(); return; }
      if (active) { e.stopImmediatePropagation(); lastHit = hit(e); call(active.lane, "move", e, { ...lastHit, row: active.row }); }
    }, true);
    // The cursor of a lane is a hover effect. It is set after the handlers of the base timeline have
    // run (bubble phase, registered after them) and never while a gesture is in progress, so the
    // base timeline receives every move of its own drags: scrub, key drag, box select, contacts.
    cv.addEventListener("pointermove", e => {
      if (active || tl.mode || e.buttons) return;
      const h = hit(e), cursor = h.row && call(h.row.lane, "cursor", e, h);
      if (cursor) cv.style.cursor = cursor;
    });
    const end = e => {
      if (ignored !== null && e.pointerId === ignored) { ignored = null; taken = true; e.stopImmediatePropagation(); return; }
      if (!active) return;
      e.stopImmediatePropagation();
      const a = active;
      active = null;
      call(a.lane, e.type === "pointercancel" ? "cancel" : "up", e, { ...hit(e), row: a.row });
    };
    cv.addEventListener("pointerup", end, true);
    cv.addEventListener("pointercancel", end, true);
    cv.addEventListener("dblclick", e => { const h = hit(e); if (h.row && call(h.row.lane, "dblclick", e, h)) e.stopImmediatePropagation(); }, true);
  }

  // ---- FK in the inspector and on the timeline (minimal exposure) ---------------------------
  // Inspector sections of extensions, placed after the sections of the selected control.
  // fn(ci) returns a node or nothing.
  const inspectorBuilders = [];
  function addInspectorSection(id, fn) {
    const i = inspectorBuilders.findIndex(b => b.id === id);
    if (i >= 0) inspectorBuilders[i] = { id, fn }; else inspectorBuilders.push({ id, fn });
    if (started) emitCore("selection");                              // rebuilds the inspector
  }
  function inspectorSections(ci) {
    const out = [];
    for (const b of inspectorBuilders) {
      try { const node = b.fn(ci); if (node) out.push(node); } catch (err) { report(`the inspector section "${b.id}" failed`, err); }
    }
    return out;
  }

  const fkBone = {};                       // wrestler id -> bone chosen in the FK section (not project data)
  function selectFkBone(ci, bone) {
    const c = app.project.chars[ci];
    if (!c) return;
    fkBone[c.id] = bone || "";
    emit("fk-bone", ci, fkBone[c.id]);
    emitCore("selection");
  }
  // Bones of a wrestler that carry FK data (a channel or a default).
  function fkBonesInUse(c) {
    const used = new Set();
    for (const src of [c.channels, c.base]) for (const id of Object.keys(src || {})) { const p = parseId(id); if (p && p.bone) used.add(p.bone); }
    return used;
  }
  const fkBoneLabel = (name, used) => (used.has(name) ? `${name}  •` : name);
  let fkPick = null;                       // { ci, select }: the bone list of the section on screen
  // Keeps the marks of the bone list current; the inspector is not rebuilt after an edit.
  function markFkBones() {
    const c = fkPick && app.project.chars[fkPick.ci];
    if (!c || !fkPick.select.isConnected) return;
    const used = fkBonesInUse(c);
    for (const option of fkPick.select.options) if (option.value) option.textContent = fkBoneLabel(option.value, used);
  }
  function fkSection(ci) {
    const b = bones(ci), c = app.project.chars[ci];
    if (!b || !c) return null;
    const used = fkBonesInUse(c);
    const bone = b.index[fkBone[c.id]] === undefined ? "" : fkBone[c.id];
    const pick = selectBox([["", "Choose a bone…"], ...b.names.map(n => [n, fkBoneLabel(n, used)])], bone, v => selectFkBone(ci, v),
      { title: "Bones marked with a dot carry FK data" });
    fkPick = { ci, select: pick };
    const rows = [el("div.row", null, el("label", null, "Bone"), el("div.grow", null, pick))];
    if (bone) {
      const i = b.index[bone], kind = b.kind[i];
      rows.push(controlRow(ci, `fk.${bone}.rot`, { label: "Rotation" }));
      if (b.translate[i]) rows.push(controlRow(ci, `fk.${bone}.pos`, { label: "Offset" }));
      if (b.limb[i]) rows.push(controlRow(ci, `ikfk.${b.limb[i]}`, { label: "IK ↔ FK" }));
      rows.push(el("div.note", null,
        (kind === "trunk" ? "Trunk bone: the offset is applied before the limbs are solved, so hands and feet stay on their targets."
          : kind === "limb" ? "Limb bone: the offset is applied to the solved pose, so the hand or foot leaves its target. IK ↔ FK at 100 % poses the limb from its rest pose and these offsets only."
            : kind === "root" ? "Root: the offset moves the whole solved character; contacts are not solved again."
              : "The offset is applied to the solved pose and carries the bones below it.")
        + " X, Y and Z are the bone's own axes, applied in the order Y, X, Z."));
    } else rows.push(el("div.note", null, "Rotate a single bone on top of the solved pose. The values are keyed like any other control (Auto Key, the key button of a row, Shift+K)."));
    return section("FK BONES", rows, { open: !!bone });
  }
  addInspectorSection("fk", fkSection);

  // One row per wrestler that has FK keys: a diamond on every frame with a key of an FK channel.
  // Click a diamond to go to its frame, drag it to move the FK keys of that frame.
  const fkKeyFrames = c => {
    const set = new Set();
    for (const id of Object.keys(c.channels)) if (isExtId(id)) for (const k of c.channels[id].keys) set.add(k.f);
    return [...set].sort((a, b) => a - b);
  };
  function moveFkKeys(ci, from, to) {
    const c = app.project.chars[ci];
    for (const id of Object.keys(c.channels)) {
      if (!isExtId(id)) continue;
      const keys = c.channels[id].keys, key = keys.find(k => k.f === from);
      if (!key) continue;
      c.channels[id].keys = keys.filter(k => k !== key && k.f !== to);      // a key on the target frame is replaced, as in the base timeline
      key.f = to;
      c.channels[id].keys.push(key);
      c.channels[id].keys.sort((a, b) => a.f - b.f);
    }
    commit("keys");
  }
  let fkDrag = null;
  const fkHit = h => { let best = null, d = 7; for (const f of h.row.frames) { const dx = Math.abs(h.tl.x(f) - h.x); if (dx < d) { d = dx; best = f; } } return best; };
  timelineLanes.add({
    id: "fk", order: 0,
    rows(tl) {
      const rows = [];
      if (app.tab === "contacts") return rows;
      app.project.chars.forEach((c, ci) => {
        const frames = tl.collapsed.has(c.id) ? [] : fkKeyFrames(c);
        if (frames.length) rows.push({ at: ci, key: `fk:${c.id}`, label: "FK Bones", icon: "curve", ci, frames });
      });
      return rows;
    },
    draw(g, row, geom) {
      const color = app.project.chars[row.ci].color, fr = row.frames;
      if (fr.length > 1) { g.fillStyle = color + "55"; g.fillRect(geom.x(fr[0]), geom.mid - 3, geom.x(fr[fr.length - 1]) - geom.x(fr[0]), 6); }
      for (const f of fr) {
        const moving = fkDrag && fkDrag.ci === row.ci && fkDrag.f === f, x = geom.x(moving ? f + fkDrag.df : f);
        g.beginPath(); g.moveTo(x, geom.mid - 5.5); g.lineTo(x + 5.5, geom.mid); g.lineTo(x, geom.mid + 5.5); g.lineTo(x - 5.5, geom.mid); g.closePath();
        g.fillStyle = moving ? "#ffffff" : "#14171c"; g.fill();
        g.strokeStyle = moving ? "#22d3ee" : color; g.lineWidth = 1.5; g.stroke();
      }
    },
    cursor: (e, h) => (!h.inLabel && fkHit(h) !== null ? "pointer" : null),
    down(e, h) {
      const f = h.inLabel || e.button !== 0 ? null : fkHit(h);
      if (f === null) return false;
      fkDrag = { ci: h.row.ci, f, x0: h.x, df: 0 };
      return true;
    },
    move(e, h) {
      const df = Math.round((h.x - fkDrag.x0) / h.tl.ppf);
      if (df !== fkDrag.df) { fkDrag.df = df; h.tl.draw(); }
    },
    up(e, h) {
      const d = fkDrag, to = Math.max(0, Math.min(app.project.length, d.f + d.df));
      fkDrag = null;
      if (to !== d.f) moveFkKeys(d.ci, d.f, to); else { setFrame(d.f); h.tl.draw(); }
    },
    cancel(e, h) { fkDrag = null; h.tl.draw(); },
  });

  // ---- start-up -------------------------------------------------------------------------------
  function init() {
    started = true;
    timeline = window.__editor.tl;
    for (const tab of tabs.values()) mountTab(tab);
    bindLanes(timeline);
    listen("project", markFkBones);
    listen("tab", () => {
      for (const tab of tabs.values()) { const b = document.querySelector(`nav.tabs [data-tab="${tab.id}"]`); if (b) b.classList.toggle("on", app.tab === tab.id); }
      fitTopBar();
    });
    watchTopBar();
    window.__editor.ext12 = EXT12;
    timeline.draw();
    emitCore("selection");                                         // the inspector gains the FK section
  }

  return {
    VERSION, FILE_VERSION, init,
    // events and revision
    on, emit, get rev() { return rev; }, bump,
    // extended control table, bones, sides
    LIMBS, control, parseId, isExtId, allChannelIds, bones, boneControl, boneAxes,
    swapSide, mirrorBone, mirrorId, mirrorValue, mirrorChannel,
    // tracks and compile pipeline
    activeTracks, trackWeight, compositeOf, compositeAt, compile, compileIsolated, addCompileStage, removeCompileStage, invalidate, addOverrideFilter,
    // sanitising and carrying (called by the patched core and by ext-1.1)
    sanitize, clipExtras, fileExtras, convertExtras, applyExtras, dropExtBase, insertControls, insertExtras, scaleTime, rescaleChar, mirrorExtras,
    cleanRanges, groupActive, insertRanges,
    // user interface
    isTypingTarget, sharedStore, addTab, keepsTab, timelineLanes, addInspectorSection, inspectorSections, selectFkBone,
    claimSelection, get selectionOwner() { return selectionOwner; },
  };
})();

MotionEditor.register("1.2 foundation: FK and IK/FK blend, tracks compiler, revision counter, tabs and timeline lanes", () => EXT12.init());
