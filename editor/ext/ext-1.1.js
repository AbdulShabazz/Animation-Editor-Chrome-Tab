/* =====================================================================================
   Motion Editor extensions 1.1
   -------------------------------------------------------------------------------------
   Frame markers and branch boundaries, whole-clip mirror, clone, clipboard shared by all
   tabs, per-tab autosave, viewport tint for untextured characters, and the automation API
   (window.__editor.api) used by tools/me.mjs for headless batch work.

   Loaded as a classic script after editor/core/motion-editor.core.js and before
   editor/boot.js. The short names destructured below are the minified identifiers of the
   1.0 bundle (editor-src/MotionEditor.base.html), published by the core as
   MotionEditor.internals (list: INTERNALS in editor-src/build.mjs, which checks that
   each one exists). `EXT` stays a global because patched core functions call it.

   Since 1.2 the foundation (editor/ext/core-1.2.js, global EXT12) wraps several core
   functions and extends the control table. Functions are therefore called through
   `core` at call time, and whole-pose operations ask EXT12 for the channel ids.
   ===================================================================================== */
var EXT = (() => {
  const VERSION = MotionEditor.version;

  // ---- bundle internals (minified names) -----------------------------------------------
  const core = MotionEditor.internals;
  // Objects and constants of the bundle. The control table is read as core.Lt, because the
  // foundation replaces it by the extended table.
  const { T, yn, $n, ya, Jp, dn, Rn, r_ } = core;
  const app = T, clipLib = yn, exportOpts = $n, THREE = ya, Timeline = Jp, RULER_H = dn, LABEL_W = Rn;
  const control = id => core.Lt[id];
  // Functions of the bundle, looked up on every call: a later extension may have wrapped them
  // (WRITABLE in editor-src/build.mjs).
  const live = name => (...args) => core[name](...args);
  const listen = live("Ue"), emit = live("Ze"), commit = live("$e"), toast = live("at"), el = live("I"), btn = live("Ie"),
    icon = live("Ut"), section = live("zt"), numField = live("Sn"), selectBox = live("tn"), clearEl = live("on"),
    saveFile = live("xi"), evalAt = live("an"), setKey = live("jn"), cloneVal = live("Yn"), keyChannels = live("Lm"),
    rigOf = live("Dt"), setFrame = live("Gt"), newId = live("Na"), sanitize = live("Qu"), syncSolver = live("Pr"),
    stopPlayback = live("Fu"), setProjectRaw = live("La"), makeState = live("To"), solveState = live("Eo"),
    captureContact = live("cc"), workerEntry = live("Lo"), issueRanges = live("Ou"), saveClip = live("Xx"),
    quickLoad = live("uo"), fbxText = live("am"), glbData = live("om"), metadataOf = live("nc"),
    rebuildModels = live("Ji"), importCharacter = live("Bx"), setTab = live("ku"), copyKeys = live("pc"),
    pasteKeys = live("mc"), quatRot = live("ct"), quatInv = live("Tn");

  // ---- per-tab identity, autosave and hand-off -----------------------------------------
  // Each tab keeps its own working project in sessionStorage (the base build shared one
  // localStorage slot, so two tabs overwrote each other). localStorage still receives the
  // most recent save and seeds new tabs.
  const TAB = (() => {
    try {
      let id = sessionStorage.getItem("motion-editor.tab");
      if (!id) { id = Math.random().toString(36).slice(2, 8); sessionStorage.setItem("motion-editor.tab", id); }
      return id;
    } catch { return "solo"; }
  })();
  try {
    const m = /[#&]handoff=([a-z0-9]+)/i.exec(location.hash);
    if (m) {
      const key = "motion-editor.handoff." + m[1], v = localStorage.getItem(key);
      if (v) { sessionStorage.setItem(r_, v); localStorage.removeItem(key); }
      try { history.replaceState(null, "", location.pathname + location.search); } catch {}
    }
  } catch {}

  let vp = null, tl = null, panel = null, selMarker = null, drag = null;

  // ---- markers --------------------------------------------------------------------------
  const KINDS = {
    marker: { label: "Marker", color: "#c084fc" },
    branch: { label: "Branch boundary", color: "#fbbf24" },
    event: { label: "Event", color: "#f87171" },
  };
  const marks = () => app.project.markers || (app.project.markers = []);
  const sortMarks = () => marks().sort((a, b) => a.f - b.f);
  const cleanMarkers = p => (p.markers || [])
    .filter(m => m && Number.isFinite(m.f))
    .map(m => ({ id: m.id || newId("m"), f: Math.max(0, Math.round(m.f)), name: String(m.name || "Marker"), kind: KINDS[m.kind] ? m.kind : "marker", ...(m.note ? { note: m.note } : {}) }))
    .sort((a, b) => a.f - b.f);

  function addMarker(f = Math.round(app.frame), name, kind = "marker", doCommit = true) {
    f = Math.max(0, Math.min(app.project.length, Math.round(f)));
    let m = marks().find(x => x.f === f && x.kind === kind);
    if (m) { if (name) m.name = name; }
    else {
      m = { id: newId("m"), f, name: name || (kind === "branch" ? "Follow-through" : `Marker ${marks().length + 1}`), kind };
      marks().push(m); sortMarks();
    }
    selMarker = m.id;
    if (doCommit) commit("markers");
    return m;
  }

  // Channel ids of the whole pose of a wrestler: the stock controls and the FK channels in use,
  // without the body-follow settings.
  const poseIds = ci => EXT12.allChannelIds(ci, { used: true }).filter(id => control(id).group !== "follow");

  // A branch boundary is a marker plus a full-pose key on every wrestler at the same frame, so
  // that the clip can be cut or branched there without changing either pose.
  function markBoundary(f = Math.round(app.frame), name) {
    app.project.chars.forEach((c, ci) => keyChannels(ci, poseIds(ci), f));
    const m = addMarker(f, name || "Follow-through", "branch", false);
    commit("markers");
    toast(`Boundary keyed on both wrestlers at frame ${f}`);
    return m;
  }

  function removeMarker(id) {
    const i = marks().findIndex(m => m.id === id);
    if (i >= 0) { marks().splice(i, 1); if (selMarker === id) selMarker = null; commit("markers"); }
  }

  function jumpMarker(dir) {
    const fs = marks().map(m => m.f), f = dir > 0 ? fs.find(x => x > app.frame) : [...fs].reverse().find(x => x < app.frame);
    if (f !== undefined) setFrame(f);
  }

  // Phases derived from the branch boundaries: [0, b1] is the setup, the rest is named by its marker.
  function phases(p = app.project) {
    const br = (p.markers || []).filter(m => m.kind === "branch").sort((a, b) => a.f - b.f), out = [];
    let f0 = 0, name = "Setup";
    for (const m of br) { if (m.f > f0) out.push({ name, start: f0, end: m.f }); f0 = m.f; name = m.name; }
    out.push({ name, start: f0, end: p.length });
    return out;
  }
  const metaMarkers = baked => {
    const p = app.project, step = baked ? baked.step : 1;
    return (p.markers || []).map(m => ({ name: m.name, kind: m.kind, frame: Math.round(m.f / step), sourceFrame: m.f, time: +(m.f / p.fps).toFixed(4) }));
  };
  const metaPhases = baked => {
    const p = app.project, step = baked ? baked.step : 1;
    return phases(p).map(s => ({ name: s.name, startFrame: Math.round(s.start / step), endFrame: Math.round(s.end / step), startTime: +(s.start / p.fps).toFixed(4), endTime: +(s.end / p.fps).toFixed(4) }));
  };

  // ---- timeline drawing and marker dragging --------------------------------------------
  const flagWidth = (g, m) => { g.font = "600 10.5px Inter, system-ui, sans-serif"; const s = m.name.length > 20 ? m.name.slice(0, 19) + "…" : m.name; return { s, w: g.measureText(s).width + 9 }; };
  const baseDraw = Timeline.prototype.draw;
  Timeline.prototype.draw = function () {
    baseDraw.call(this);
    const list = app.project && app.project.markers;
    if (!list || !list.length || !this.w) return;
    const g = this.ctx;
    g.save(); g.beginPath(); g.rect(LABEL_W, 0, this.w - LABEL_W, this.hh); g.clip();
    const br = list.filter(m => m.kind === "branch").sort((a, b) => a.f - b.f);
    if (br.length) {
      let f0 = 0;
      [...br.map(m => m.f), app.project.length].forEach((f1, i) => {
        g.fillStyle = i % 2 ? "rgba(251,191,36,.6)" : "rgba(52,211,153,.55)";
        g.fillRect(this.x(f0), RULER_H - 3, this.x(f1) - this.x(f0), 3); f0 = f1;
      });
    }
    g.textBaseline = "middle";
    for (const m of list) {
      const x = Math.round(this.x(m.f)) + .5, col = (KINDS[m.kind] || KINDS.marker).color, sel = m.id === selMarker;
      g.strokeStyle = col; g.globalAlpha = sel ? 1 : .7; g.lineWidth = sel ? 2 : 1.2;
      g.setLineDash(m.kind === "branch" ? [] : [4, 3]);
      g.beginPath(); g.moveTo(x, 13); g.lineTo(x, this.hh); g.stroke(); g.setLineDash([]);
      const { s, w } = flagWidth(g, m);
      g.globalAlpha = 1; g.fillStyle = col;
      g.beginPath(); g.moveTo(x, 13); g.lineTo(x + w, 13); g.lineTo(x + w + 4, 18); g.lineTo(x + w, 23); g.lineTo(x, 23); g.closePath(); g.fill();
      if (sel) { g.strokeStyle = "#ffffff"; g.lineWidth = 1; g.stroke(); }
      g.fillStyle = "#14171c"; g.fillText(s, x + 4, 18.5);
    }
    g.restore();
  };

  function markerAt(t, x, y) {
    if (y < 12 || y > RULER_H || x < LABEL_W) return null;
    const list = app.project.markers || [];
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i], x0 = t.x(m.f), { w } = flagWidth(t.ctx, m);
      if (x >= x0 - 4 && x <= x0 + w + 5) return m;
    }
    return null;
  }

  function bindTimeline(t) {
    const cv = t.cv, pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener("pointerdown", e => {
      const { x, y } = pos(e), m = e.button === 0 ? markerAt(t, x, y) : null;
      if (!m) return;
      e.stopImmediatePropagation(); e.preventDefault(); cv.setPointerCapture(e.pointerId);
      selMarker = m.id; drag = { id: m.id, f0: m.f, x0: x, moved: false };
      t.draw(); refreshPanel();
    }, true);
    cv.addEventListener("pointermove", e => {
      if (!drag) return;
      e.stopImmediatePropagation();
      const { x } = pos(e), m = marks().find(k => k.id === drag.id);
      if (!m) return;
      const f = Math.max(0, Math.min(app.project.length, Math.round(drag.f0 + (x - drag.x0) / t.ppf)));
      if (f !== m.f) { m.f = f; drag.moved = true; t.draw(); }
    }, true);
    const up = e => {
      if (!drag) return;
      e.stopImmediatePropagation();
      const d = drag; drag = null;
      if (d.moved) { sortMarks(); commit("markers"); } else setFrame(d.f0);
    };
    cv.addEventListener("pointerup", up, true);
    cv.addEventListener("pointercancel", up, true);
    cv.addEventListener("dblclick", e => {
      const { x, y } = pos(e), m = markerAt(t, x, y);
      if (!m) return;
      e.stopImmediatePropagation();
      const n = prompt("Marker name", m.name);
      if (n) { m.name = n; commit("markers"); }
    }, true);
  }

  // ---- clipboard shared by every tab ----------------------------------------------------
  const CLIP = "motion-editor.clipboard.v1";
  // The last copy of each kind made in this tab. When the browser refuses to store a copy (a full
  // storage), it stays here and wins over an older shared copy, so Ctrl+V and Paste use what was
  // copied last; a newer copy of another tab wins over it.
  const localClip = {};
  const readClip = () => {
    let c = {};
    try { c = JSON.parse(localStorage.getItem(CLIP) || "{}") || {}; } catch { c = {}; }
    for (const kind of Object.keys(localClip)) if (!c[kind] || !((c[kind].at || 0) >= localClip[kind].at)) c[kind] = localClip[kind];
    return c;
  };
  const whereTo = shared => (shared ? "(all tabs)" : "(this tab only)");
  const scales = () => app.project.chars.map((c, i) => (rigOf(i) ? rigOf(i).scale : 1));
  const isPos = id => { const d = control(id); return !!d && d.type === "vec3" && d.kind === "pos"; };
  const scaleVal = (id, v, k) => (isPos(id) && Math.abs(k - 1) > 1e-4 ? v.map(x => +(x * k).toFixed(4)) : cloneVal(v));

  // Returns true when the copy reached the shared clipboard, false when it stays in this tab.
  function writeClip(kind, items, extra = {}) {
    const c = readClip(), entry = { items, at: Date.now(), tab: TAB, clip: app.project.name, fps: app.project.fps, scales: scales(), ...extra };
    c[kind] = entry; localClip[kind] = entry;
    let shared = true;
    try { localStorage.setItem(CLIP, JSON.stringify(c)); } catch { shared = false; toast("The shared clipboard is full; the copy stays in this tab only.", "warn"); }
    refreshPanel();
    return shared;
  }

  // Called by the patched copy handler (Ctrl+C) with the tab-local key list; returns where the copy went
  // (true: all tabs). The path type of the channel is recorded with each key, but a paste writes values
  // and ease only: the path type belongs to the whole target channel, which a paste of a few keys keeps.
  function putKeys(list) {
    return writeClip("keys", list.map(k => {
      const ch = app.project.chars[k.ci] && app.project.chars[k.ci].channels[k.id];
      return { ...k, ...(ch && ch.interp ? { interp: ch.interp } : {}) };
    }));
  }
  // Called by the patched paste handler (Ctrl+V): the shared clipboard wins when it holds keys.
  function takeKeys(local) {
    const c = readClip().keys;
    if (!c || !c.items || !c.items.length) return local;
    const fr = app.project.fps / (c.fps || app.project.fps), sc = scales(), n = app.project.chars.length;
    return c.items.filter(k => control(k.id)).map(k => {
      const ci = Math.min(k.ci, n - 1);
      return { ci, id: k.id, df: Math.round(k.df * fr), v: scaleVal(k.id, k.v, sc[ci] / ((c.scales && c.scales[k.ci]) || 1)), e: k.e };
    });
  }

  function copyFrame(all = true) {
    const f = Math.round(app.frame), items = [];
    app.project.chars.forEach((c, ci) => {
      if (!all && ci !== app.sel.ci) return;
      for (const id of poseIds(ci)) items.push({ ci, id, df: 0, v: cloneVal(evalAt(c, id, f)) });
    });
    core.Ao = items;                  // tab-local clipboard of the base build (live binding)
    const shared = writeClip("keys", items, { frame: f, whole: true });
    toast(`Frame ${f} copied for ${all ? "both wrestlers" : app.project.chars[app.sel.ci].name} ${whereTo(shared)}`);
  }

  function copyMarkers() {
    const items = marks().map(m => ({ f: m.f, name: m.name, kind: m.kind }));
    if (!items.length) return toast("This timeline has no markers.", "warn");
    const shared = writeClip("markers", items, { length: app.project.length });
    toast(`${items.length} marker${items.length === 1 ? "" : "s"} copied ${whereTo(shared)}`);
  }
  function pasteMarkers({ atPlayhead = false } = {}) {
    const c = readClip().markers;
    if (!c || !c.items || !c.items.length) return toast("No markers on the shared clipboard.", "warn");
    const fr = app.project.fps / (c.fps || app.project.fps);
    const shift = atPlayhead ? Math.round(app.frame) - Math.round(Math.min(...c.items.map(m => m.f)) * fr) : 0;
    let n = 0;
    for (const m of c.items) {
      const f = Math.round(m.f * fr) + shift;
      if (f < 0) continue;
      if (f > app.project.length) app.project.length = f;
      addMarker(f, m.name, m.kind, false); n++;
    }
    commit("markers");
    toast(`${n} marker${n === 1 ? "" : "s"} pasted from “${c.clip}”`);
  }

  function copyContacts(selectedOnly = false) {
    const items = app.project.contacts.filter(k => !selectedOnly || k.id === app.selContact).map(k => JSON.parse(JSON.stringify(k)));
    if (!items.length) return toast(selectedOnly ? "Select a contact first." : "This timeline has no contacts.", "warn");
    const shared = writeClip("contacts", items);
    toast(`${items.length} contact${items.length === 1 ? "" : "s"} copied ${whereTo(shared)}`);
  }
  function pasteContacts({ atPlayhead = false } = {}) {
    const c = readClip().contacts;
    if (!c || !c.items || !c.items.length) return toast("No contacts on the shared clipboard.", "warn");
    const p = app.project, fr = p.fps / (c.fps || p.fps), sc = scales();
    const shift = atPlayhead ? Math.round(app.frame) - Math.round(Math.min(...c.items.map(k => k.start)) * fr) : 0;
    let n = 0;
    for (const src of c.items) {
      const ci = p.chars.findIndex(ch => ch.id === src.char);
      if (ci < 0 || (src.type === "grip" && !p.chars.some(ch => ch.id === src.tChar))) continue;
      const k = JSON.parse(JSON.stringify(src)), r = sc[ci] / ((c.scales && c.scales[ci]) || 1);
      k.id = newId(k.type);
      k.start = Math.max(0, Math.round(k.start * fr) + shift); k.end = Math.round(k.end * fr) + shift;
      k.blendIn = Math.round((k.blendIn || 0) * fr); k.blendOut = Math.round((k.blendOut || 0) * fr);
      if (k.pos) k.pos = k.pos.map(v => v * r);
      if (k.off) k.off = k.off.map(v => v * r);
      if (k.end > p.length) p.length = k.end;
      p.contacts.push(k); n++;
    }
    commit("contacts");
    toast(`${n} contact${n === 1 ? "" : "s"} pasted from “${c.clip}”`);
  }

  // ---- whole-clip mirror (left <-> right) -----------------------------------------------
  const swapSide = s => (typeof s === "string" ? s.replace(/_(l|r)$/, (m, a) => "_" + (a === "l" ? "r" : "l")) : s);
  const WORDS = { left: "right", right: "left", Left: "Right", Right: "Left", LEFT: "RIGHT", RIGHT: "LEFT" };
  const swapWords = s => String(s)
    .replace(/\b(left|right|Left|Right|LEFT|RIGHT)\b/g, w => WORDS[w])
    .replace(/(^|[_\s(-])([LR])(?=$|[_\s)-])/g, (m, a, b) => a + (b === "L" ? "R" : "L"));
  const mirrorQuat = q => (q ? [q[0], -q[1], -q[2], q[3]] : q);

  // Reflects the whole scene in the plane x = 0: both wrestlers, their travel, contacts,
  // body-follow drivers and the 1.2 data (FK channels, tracks, notifies, drivers; the ids and
  // values of every channel are mapped by EXT12). Timing, easing, markers and solve priority are
  // unchanged.
  function mirrorProject(p, { rename = true } = {}) {
    const q = JSON.parse(JSON.stringify(p));
    q.chars.forEach((c, ci) => {
      const base = {}, ch = {};
      for (const id in c.base) base[EXT12.mirrorId(id, ci)] = EXT12.mirrorValue(id, c.base[id], ci);
      for (const id in c.channels) ch[EXT12.mirrorId(id, ci)] = EXT12.mirrorChannel(id, c.channels[id], ci);
      c.base = base; c.channels = ch;
      if (c.follow && c.follow.driver) c.follow.driver = swapSide(c.follow.driver);
    });
    EXT12.mirrorExtras(q, swapWords);
    for (const k of q.contacts || []) {
      k.eff = swapSide(k.eff);
      if (k.tBone) k.tBone = swapSide(k.tBone);
      if (k.pos) k.pos = [-k.pos[0], k.pos[1], k.pos[2]];
      if (k.off) k.off = [-k.off[0], k.off[1], k.off[2]];
      if (k.rot) k.rot = mirrorQuat(k.rot);
      if (k.yaw !== undefined) k.yaw = -k.yaw;
      if (k.name) k.name = swapWords(k.name);
    }
    if (rename) q.name = swapWords(q.name);
    return q;
  }

  function replaceProject(p, reason = "clip") {
    stopPlayback();
    app.project = sanitize(p);
    app.selKeys = []; app.selContact = null; app.issues = [];
    if (app.frame > app.project.length) app.frame = app.project.length;
    commit(reason); emit("frame");
  }

  function mirrorCurrent({ keepOriginal = false } = {}) {
    const before = app.project.name;
    if (keepOriginal) saveClip(before);
    const m = mirrorProject(app.project);
    if (m.name === before) m.name = before.endsWith(" (mirrored)") ? before.slice(0, -11) : before + " (mirrored)";
    replaceProject(m);
    if (keepOriginal) saveClip(m.name);
    toast(keepOriginal ? `Mirrored copy “${m.name}” saved; “${before}” is kept in the library` : `Mirrored left ↔ right: “${m.name}”`);
    return m.name;
  }

  // ---- clone ----------------------------------------------------------------------------
  const allNames = () => [...clipLib.builtin, ...clipLib.user, ...clipLib.folder].map(c => c.name);
  function uniqueName(base) {
    const names = new Set(allNames());
    if (!names.has(base)) return base;
    for (let i = 2; ; i++) if (!names.has(`${base} ${i}`)) return `${base} ${i}`;
  }
  // Keeps the current timeline in the library under its own name and continues on a renamed copy.
  function cloneCurrent(name) {
    const before = app.project.name;
    name = name || uniqueName(before + " copy");
    saveClip(before);
    app.project.name = name;
    commit("settings");
    saveClip(name);
    toast(`Cloned “${before}” to “${name}”; both are in the library`);
    return name;
  }
  // Opens a second tab that starts on a copy of this timeline (characters come from the cache).
  function cloneToTab(name) {
    const copy = JSON.parse(JSON.stringify(app.project));
    copy.name = name || uniqueName(copy.name + " copy");
    const id = Math.random().toString(36).slice(2, 10);
    try { localStorage.setItem("motion-editor.handoff." + id, JSON.stringify(copy)); }
    catch { toast("The project is too large to hand to a new tab; use Save and Open instead.", "error"); return null; }
    const w = window.open(location.href.split("#")[0] + "#handoff=" + id, "_blank");
    if (!w) toast("The browser blocked the new tab. Allow pop-ups for this page, then try again.", "warn");
    return copy.name;
  }

  // ---- viewport: tint untextured, black characters with the wrestler colour ---------------
  function tintModels() {
    const lum = c => (c ? c.r + c.g + c.b : 3);
    app.rigs.forEach((r, i) => {
      if (!r.view || r.source === "builtin") return;
      const col = app.project.chars[i].color;
      r.view.group.traverse(o => {
        if (!o.isMesh || o.userData.proxy) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const out = mats.map(m => {
          if (m.userData && m.userData.extTint) { m.color.set(col); return m; }
          if (m.map || !(lum(m.color) < .25 || m.vertexColors)) return m;
          const n = new THREE.MeshStandardMaterial({ color: col, roughness: .62, metalness: .02 });
          n.userData.extTint = true;
          return n;
        });
        o.material = Array.isArray(o.material) ? out : out[0];
      });
    });
    if (vp) vp.dirty = true;
  }

  // ---- automation API -----------------------------------------------------------------------
  // Synchronous solve and bake on the UI thread (the same code path the editor uses when a
  // Web Worker is unavailable), so scripted runs are deterministic and need no polling.
  function solveNow(frame, quality = "full") {
    let out = null;
    workerEntry(app.solver.initMsg, () => {});
    workerEntry({ t: "solve", id: -1, rev: app.solver.rev, frame, quality, overrides: null }, m => { out = m; });
    return out;
  }
  function bakeNow(step = exportOpts.step) {
    let out = null;
    workerEntry(app.solver.initMsg, () => {});
    workerEntry({ t: "bake", id: -2, rev: app.solver.rev, from: 0, to: app.project.length, step }, m => { if (m.t === "baked") out = m; });
    out.fps = app.project.fps / step; out.projectRev = EXT12.rev; out.step = step;
    app.baked = out; app.issues = out.issues; emit("issues");
    return out;
  }

  // Completes every contact flagged `auto` from the solved pose at its first frame, in start
  // order (what "Pin / Attach at current pose" does by hand).
  //   grip + wOff : the hand is held at a world-space offset (editor axes, cm) from the joint
  //                 named by `ref` (any bone; default: the attach bone) as it is on that frame.
  //   grip        : offset and orientation are taken from where the hand is on that frame.
  //   pin         : anchor and orientation are taken from where the limb is on that frame.
  // `keepOff` / `keepPos` preserve an authored offset or anchor and only capture the orientation.
  function resolveContacts() {
    const p = app.project, rigs = app.rigs.map(r => r.rig);
    const list = p.contacts.filter(c => c.auto).sort((a, b) => a.start - b.start), done = new Set();
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    for (const c of list) {
      const others = p.contacts.filter(k => k !== c && (!k.auto || done.has(k)));
      const S = makeState({ ...p, contacts: others }, rigs);
      const poses = solveState(S, c.captureAt ?? c.start, { diag: false }).poses;
      if (c.type === "grip" && c.wOff) {
        const ti = p.chars.findIndex(ch => ch.id === c.tChar), rig = rigs[ti], pose = poses[ti], L = rig.attach[c.tBone];
        const ri = c.ref ? rig.skel.names.indexOf(c.ref) : L;
        if (L !== undefined && ri >= 0) {
          const anchor = [pose.pos[ri][0] + c.wOff[0], pose.pos[ri][1] + c.wOff[1], pose.pos[ri][2] + c.wOff[2]];
          c.off = quatRot(quatInv(pose.D[L]), sub(anchor, pose.pos[L])).map(v => +v.toFixed(3));
          c.rot = c.rot || [0, 0, 0, 1];
        }
      } else {
        const cap = captureContact(S, poses, c);
        if (c.type === "grip") { c.rot = cap.rot; if (!c.keepOff || !c.off) c.off = cap.off; }
        else { const pos = c.keepPos && c.pos ? c.pos : cap.pos; Object.assign(c, cap); c.pos = pos; }
      }
      done.add(c);
    }
    if (list.length) commit("contacts");
    return list.length;
  }

  function rigInfo(ci = 0) {
    const R = app.rigs[ci], rig = R.rig, s = rig.sides.l, sk = R.skel;
    const P = n => { const i = sk.names.indexOf(n); return i >= 0 ? sk.pos[i].map(v => +v.toFixed(3)) : null; };
    return {
      source: R.source, bones: sk.names, parents: sk.parent, height: rig.height, scale: rig.scale, restPelvis: rig.restPelvis,
      arm: [s.armL1, s.armL2], leg: [s.legL1, s.legL2], ankleH: s.ankleH, ballOff: s.ballOff, hasFingers: rig.hasFingers,
      rest: Object.fromEntries(sk.names.map(n => [n, P(n)])), attach: Object.fromEntries(Object.entries(rig.attach).map(([k, i]) => [k, sk.names[i]])),
      segments: rig.segments.map(g => ({ tag: g.tag, a: sk.names[g.a], b: sk.names[g.b], r: +g.r.toFixed(2) })), limits: rig.profile.limits,
    };
  }

  // World positions of the main joints of every wrestler on a frame, for numeric checks.
  function probe(frame = Math.round(app.frame)) {
    const m = solveNow(frame), out = { frame, chars: [], diag: m.diag.map(d => ({ type: d.type, ci: d.ci, eff: d.eff, msg: d.msg })) };
    let o = 0;
    app.rigs.forEach((R, ci) => {
      const names = R.skel.names, j = {};
      names.forEach((n, i) => { j[n] = [m.buf[o + i * 7], m.buf[o + i * 7 + 1], m.buf[o + i * 7 + 2]].map(v => +v.toFixed(1)); });
      o += names.length * 7;
      out.chars.push({ id: app.project.chars[ci].id, joints: j, root: m.extra[ci].rootPos, yaw: m.extra[ci].rootYaw });
    });
    return out;
  }

  function validate({ step = 1 } = {}) {
    const b = bakeNow(step), ranges = issueRanges(b.issues, step), byType = {};
    for (const r of ranges) byType[r.type] = (byType[r.type] || 0) + 1;
    return {
      frames: b.count, ms: Math.round(b.ms), problems: ranges.length, byType,
      ranges: ranges.map(r => ({ char: app.project.chars[r.ci] ? app.project.chars[r.ci].id : null, type: r.type, eff: r.eff, start: r.start, end: r.end, peak: r.peak, value: +(+r.value).toFixed(1), msg: r.msg })),
    };
  }

  function b64(bytes) { let s = ""; const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }

  async function exportClip({ step = exportOpts.step, fbx = true, glb = false, rootMotion = true, space = "own" } = {}) {
    exportOpts.step = step; exportOpts.rootMotion = rootMotion; exportOpts.space = space;
    const baked = bakeNow(step), meta = metadataOf(baked), files = {};
    for (let ci = 0; ci < app.project.chars.length; ci++) {
      const id = app.project.chars[ci].id;
      if (fbx) files[id + ".fbx"] = fbxText(baked, ci);
      if (glb) files[id + ".glb.b64"] = b64(await glbData(baked, ci));
    }
    return { files, meta, project: JSON.parse(JSON.stringify(app.project)) };
  }

  async function loadCharacter(url, which = "both", name) {
    const buf = await (await fetch(url)).arrayBuffer();
    name = name || decodeURIComponent(url.split("/").pop().split("?")[0]);
    await importCharacter(new File([buf], name), which, vp);
    tintModels();
    return rigInfo(0);
  }

  async function setProject(p, { frame = 0 } = {}) {
    stopPlayback();
    const key = c => JSON.stringify([c.model, c.rigMap, c.profile, c.color]), cur = app.project;
    const same = cur && cur.chars.length === p.chars.length && p.chars.every((c, i) => key(c) === key(cur.chars[i]));
    setProjectRaw(JSON.parse(JSON.stringify(p)));
    app.frame = Math.min(frame, app.project.length);
    if (same) { syncSolver(); emit("project", "restore"); } else { await rebuildModels(vp); emit("project", "models"); }
    emit("frame");
    return app.project.name;
  }

  // Loads a clip onto the characters that are already in the scene (Quick Load), with the
  // clip's key times and distances converted to this project's frame rate and rig scale.
  function applyClip(clip, { fps, resolve = true, take = "" } = {}) {
    if (fps && app.project.fps !== fps) app.project.fps = fps;
    quickLoad(JSON.parse(JSON.stringify(clip)));
    app.project.take = take;
    const n = resolve ? resolveContacts() : 0;
    app.frame = 0; commit("clip"); emit("frame");
    return { name: app.project.name, length: app.project.length, fps: app.project.fps, contacts: app.project.contacts.length, markers: marks().length, resolved: n };
  }

  // Renders a contact sheet: one row per camera view, one column per frame. Returns a PNG data URL.
  function sheet({ frames, views = ["profile", "top"], cellW = 400, span = 0, overlay = true, title = "", cols = 5 } = {}) {
    const R = vp.renderer, cv = R.domElement, W = cv.width, H = cv.height, aspect = W / H, cellH = Math.round(cellW / aspect);
    frames = frames && frames.length ? frames : [0, Math.round(app.project.length / 2), app.project.length];
    const head = title ? 22 : 0, out = document.createElement("canvas");
    cols = Math.max(1, Math.min(cols, frames.length));
    const bands = Math.ceil(frames.length / cols), bandH = cellH * views.length + 6;
    out.width = cellW * cols; out.height = bandH * bands + head;
    const g = out.getContext("2d");
    g.fillStyle = "#101318"; g.fillRect(0, 0, out.width, out.height);
    const vis = { h: vp.handleGroup.visible, t: vp.tcHelper.visible, p: vp.pathGroup.visible, o: vp.overlay.visible, l: vp.label.style.display };
    vp.handleGroup.visible = false; vp.tcHelper.visible = false; vp.pathGroup.visible = false; vp.overlay.visible = overlay;
    const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -4000, 8000), persp = new THREE.PerspectiveCamera(34, aspect, 5, 8000);
    const marksAt = f => (app.project.markers || []).filter(m => m.f === f).map(m => m.name), keepPose = app.pose;
    frames.forEach((f, idx) => {
      const col = idx % cols, top = head + Math.floor(idx / cols) * bandH;
      const m = solveNow(f);
      app.pose = m;                     // the overlay reads joint positions from the current pose
      vp.applyPose(m);
      // centre on the two pelvises; widen the view when the wrestlers are far apart
      const pts = []; let o = 0;
      app.rigs.forEach(Rg => { const i = Rg.rig.map.pelvis; pts.push([m.buf[o + i * 7], m.buf[o + i * 7 + 1], m.buf[o + i * 7 + 2]]); o += Rg.skel.names.length * 7; });
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[2], 0) / pts.length;
      const ext = Math.max(...pts.map(p => Math.hypot(p[0] - cx, p[2] - cz)));
      const half = span || Math.max(108, (ext + 95) / aspect), cy = half - 22;
      views.forEach((v, row) => {
        let cam = ortho;
        ortho.left = -half * aspect; ortho.right = half * aspect; ortho.top = half; ortho.bottom = -half; ortho.up.set(0, 1, 0);
        if (v === "profile") { ortho.position.set(cx - 900, cy, cz); ortho.lookAt(cx, cy, cz); }
        else if (v === "profileR") { ortho.position.set(cx + 900, cy, cz); ortho.lookAt(cx, cy, cz); }
        else if (v === "end") { ortho.position.set(cx, cy, cz + 900); ortho.lookAt(cx, cy, cz); }
        else if (v === "endB") { ortho.position.set(cx, cy, cz - 900); ortho.lookAt(cx, cy, cz); }
        else if (v === "top") { ortho.up.set(1, 0, 0); ortho.position.set(cx, 900, cz); ortho.lookAt(cx, 0, cz); }
        else { cam = persp; const d = half * 4.1; persp.position.set(cx - d * .72, cy + d * .5, cz - d * .5); persp.lookAt(cx, cy * .62, cz); persp.updateProjectionMatrix(); }
        ortho.updateProjectionMatrix();
        R.render(vp.scene, cam);
        g.drawImage(cv, col * cellW, top + row * cellH, cellW, cellH);
        g.fillStyle = "rgba(16,19,24,.78)"; g.fillRect(col * cellW, top + row * cellH, 132, 18);
        g.fillStyle = "#dfe5ec"; g.font = "12px Inter, system-ui, sans-serif"; g.textBaseline = "middle";
        g.fillText(`f${f} · ${v}`, col * cellW + 6, top + row * cellH + 9.5);
        if (row === 0) {
          const bad = m.diag.filter(d => d.type !== "info"), tags = marksAt(f);
          if (tags.length) { g.fillStyle = "#fbbf24"; g.fillText(tags.join(", "), col * cellW + 140, top + 9.5); }
          if (bad.length) { g.fillStyle = "#f87171"; g.font = "11px Inter, system-ui, sans-serif"; bad.slice(0, 3).forEach((d, k) => g.fillText(`${app.project.chars[d.ci] ? app.project.chars[d.ci].id + ": " : ""}${d.msg}`.slice(0, 64), col * cellW + 6, top + cellH - 10 - k * 13)); }
        }
        g.strokeStyle = "#2a3038"; g.strokeRect(col * cellW + .5, top + row * cellH + .5, cellW - 1, cellH - 1);
      });
    });
    if (title) { g.fillStyle = "#dfe5ec"; g.font = "600 13px Inter, system-ui, sans-serif"; g.textBaseline = "middle"; g.fillText(title, 8, 11); }
    vp.handleGroup.visible = vis.h; vp.tcHelper.visible = vis.t; vp.pathGroup.visible = vis.p; vp.overlay.visible = vis.o;
    if (keepPose) { app.pose = keepPose; vp.applyPose(keepPose); }
    vp.dirty = true; app.solver.request(app.frame);
    return out.toDataURL("image/png");
  }

  const api = {
    version: VERSION, tab: TAB,
    project: () => JSON.parse(JSON.stringify(app.project)),
    setProject, applyClip, loadCharacter, rigInfo, probe, validate, resolveContacts, exportClip, sheet,
    mirror: opts => mirrorCurrent(opts), mirrorProject, clone: cloneCurrent,
    addMarker, markBoundary, phases: () => phases(),
    setFps(fps) { app.project.fps = fps; commit("settings"); return fps; },
    saveToLibrary: name => { saveClip(name || app.project.name); return app.project.name; },
  };

  // ---- Markers tab ------------------------------------------------------------------------
  const ago = t => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 90 ? `${Math.round(s)} s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`; };
  const clipLine = (label, c, noun) => el("div.kvline", null, el("span", null, label),
    el("b", null, c && c.items && c.items.length ? `${c.items.length} ${noun}${c.items.length === 1 ? "" : "s"} · “${c.clip}” · ${c.tab === TAB ? "this tab" : "another tab"} · ${ago(c.at)}` : "empty"));

  function refreshPanel() {
    if (!panel || app.tab !== "markers") return;
    clearEl(panel);
    const p = app.project, list = marks(), c = readClip();
    const rows = list.length ? list.map(m => {
      const name = el("input.text", { value: m.name, onchange: () => { m.name = name.value || m.name; commit("markers"); }, onkeydown: e => e.stopPropagation() });
      return el("div.contact" + (m.id === selMarker ? ".sel" : ""), { onclick: () => { if (selMarker !== m.id) { selMarker = m.id; tl && tl.draw(); refreshPanel(); } } },
        el("div.contact-head", null,
          el("span.dot", { style: { background: (KINDS[m.kind] || KINDS.marker).color } }), name,
          numField({ value: m.f, min: 0, max: p.length, step: 1, width: 58, onCommit: v => { m.f = v; sortMarks(); commit("markers"); } }),
          selectBox(Object.keys(KINDS).map(k => [k, KINDS[k].label]), m.kind, v => { m.kind = v; commit("markers"); }),
          btn("", () => setFrame(m.f), { icon: "right", cls: "icononly", title: "Go to this marker" }),
          btn("", () => removeMarker(m.id), { icon: "trash", cls: "icononly", title: "Delete marker" })));
    }) : [el("div.note", null, "No markers yet. A marker names a frame; a branch boundary also keys the full pose of both wrestlers, so the clip can be cut or branched on that frame.")];
    const ph = phases();
    panel.append(
      el("div.insp-head", null, icon("pin", 15), el("b", null, "Markers & Tools"), el("span.grow"), el("span.hint", null, `${list.length} marker${list.length === 1 ? "" : "s"}`)),
      el("div.insp-body", null,
        section("FRAME MARKERS", [
          el("div.btnrow", null,
            btn("Marker", () => addMarker(), { icon: "plus", cls: "grow", title: "Add a marker at the playhead (M)" }),
            btn("Branch boundary", () => markBoundary(), { icon: "key", cls: "accent-o grow", title: "Key the full pose of both wrestlers at the playhead and mark it as a branch point (Shift+M)" })),
          rows,
          ph.length > 1 ? el("div.note", null, "Phases: " + ph.map(s => `${s.name} ${s.start}–${s.end}`).join("  ·  ")) : null,
          el("div.btnrow", null,
            btn("Copy markers", copyMarkers, { icon: "copy", cls: "mini grow" }),
            btn("Paste", () => pasteMarkers(), { cls: "mini grow", title: "Paste the copied markers on their original frames" }),
            btn("Paste at playhead", () => pasteMarkers({ atPlayhead: true }), { cls: "mini grow", title: "Paste so that the first copied marker lands on the playhead" })),
        ]),
        section("SHARED CLIPBOARD (ALL TABS)", [
          clipLine("Keys", c.keys, "key value"), clipLine("Markers", c.markers, "marker"), clipLine("Contacts", c.contacts, "contact"),
          el("div.btnrow", null,
            btn("Copy selected keys", () => copyKeys(), { icon: "copy", cls: "mini grow", title: "Ctrl+C. Values, timing and ease of the selected keys (the path type stays with each channel)" }),
            btn("Copy frame, both wrestlers", () => copyFrame(true), { cls: "mini grow", title: "Ctrl+Shift+C. The complete pose of both wrestlers on this frame" })),
          el("div.btnrow", null,
            btn("Paste keys at playhead", () => pasteKeys(false), { icon: "insert", cls: "mini accent-o grow", title: "Ctrl+V. Distances are rescaled when the other tab uses a different character" })),
          el("div.btnrow", null,
            btn("Copy contacts", () => copyContacts(false), { icon: "link", cls: "mini grow", title: "All grips and mat pins of this timeline" }),
            btn("Copy selected", () => copyContacts(true), { cls: "mini grow" }),
            btn("Paste contacts", () => pasteContacts(), { cls: "mini grow" })),
          el("div.note", null, "Copies made in any tab of this editor can be pasted in every other tab. Key times follow the frame rate of the receiving timeline."),
        ]),
        section("CLIP TOOLS", [
          el("div.btnrow", null,
            btn("Mirror left ↔ right", () => mirrorCurrent(), { icon: "mirror", cls: "accent-o grow", title: "Reflect both wrestlers, their travel and every contact" }),
            btn("Save mirrored copy", () => mirrorCurrent({ keepOriginal: true }), { cls: "grow", title: "Keep this clip in the library and continue on its mirror image" })),
          el("div.btnrow", null,
            btn("Clone clip…", () => { const n = prompt("Name of the clone", uniqueName(p.name + " copy")); if (n) cloneCurrent(n); }, { icon: "copy", cls: "grow", title: "Keep this clip in the library and continue on a renamed copy" }),
            btn("Clone to new tab", () => cloneToTab(), { cls: "grow", title: "Open a second editor tab that starts on a copy of this timeline" })),
          el("div.note", null, `Tab ${TAB}. Each tab autosaves its own timeline; the most recent save seeds new tabs. Markers and phases are written to motion_metadata.json and become sync markers and a phase curve in Unreal.`),
        ])));
  }

  // ---- start-up -----------------------------------------------------------------------------
  function init() {
    vp = window.__editor.vp; tl = window.__editor.tl;
    bindTimeline(tl);
    panel = document.querySelector(".p-markers");
    for (const ev of ["project", "tab", "clips"]) listen(ev, () => refreshPanel());
    listen("models", tintModels);
    // keep the timeline fitted when a clip of another length is loaded (the base build refits only on resize)
    let fitted = app.project.length;
    listen("project", () => { if (tl.fit && app.project.length !== fitted) { fitted = app.project.length; tl.resize(); } });
    window.addEventListener("storage", e => { if (e.key === CLIP) refreshPanel(); });
    window.addEventListener("keydown", e => {
      if (EXT12.isTypingTarget(e)) return;
      const mod = e.ctrlKey || e.metaKey, key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (mod && e.shiftKey && key === "c") { e.preventDefault(); copyFrame(true); return; }
      if (mod || e.altKey) return;
      // Shift is tested instead of the letter case, so Caps Lock does not swap the two commands.
      if (key === "m") { if (e.shiftKey) markBoundary(); else addMarker(); }
      else if (e.key === "[") jumpMarker(-1);
      else if (e.key === "]") jumpMarker(1);
    });
    const bar = document.querySelector(".transport"), grow = bar && bar.querySelector(":scope > .grow");
    if (grow) {
      bar.insertBefore(btn("Marker", () => addMarker(), { icon: "pin", cls: "mini", title: "Add a marker at the playhead (M)" }), grow);
      bar.insertBefore(btn("Boundary", () => markBoundary(), { icon: "key", cls: "mini", title: "Branch boundary: key both wrestlers and mark the frame (Shift+M)" }), grow);
    }
    tintModels();
    window.__editor.ext = { VERSION, TAB, addMarker, markBoundary, removeMarker, phases, mirrorProject, mirrorCurrent, cloneCurrent, cloneToTab, copyFrame, copyMarkers, pasteMarkers, copyContacts, pasteContacts, tintModels };
    window.__editor.api = api;
    tl.draw(); refreshPanel();
  }

  return { VERSION, TAB, init, cleanMarkers, putKeys, takeKeys, clipEntry: kind => readClip()[kind] || null, metaMarkers, metaPhases, mirrorProject, api };
})();

MotionEditor.register("1.1 markers, mirror, clone, shared clipboard, automation API", () => EXT.init());
