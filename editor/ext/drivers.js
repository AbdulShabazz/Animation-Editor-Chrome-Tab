/* =====================================================================================
   Motion Editor extension "drivers" (version 1.2, DESIGN-1.2 section 5)
   -------------------------------------------------------------------------------------
   Viewport primitives that drive bones, and a JavaScript window per primitive group.

     Data           project.drivers.groups[] (inside the project, so undo, autosave, Save /
                    Open, tabs and the clip library carry it). A group belongs to one
                    wrestler and holds primitives, their key channels and a script:

                      group     { id, name, enabled, char, script, scriptEnabled, trusted,
                                  primitives: [...], channels: { "prim.<pid>": { keys } } }
                      primitive { id, name, type: "rotator" | "slider" | "plane",
                                  anchor: { bone?, pos }, orient, size, axis, range, value,
                                  assign: [{ target, component, scale, offset, from,
                                             kind?: "lookAt", bone? }] }

                    `trusted` is always false in project data (the sanitiser enforces it);
                    trust is kept for the tab only (see "Trust" below).

     Primitives     rotator (an angle about its axis, degrees), slider (a distance along its
                    axis, cm), plane (a puck with two coordinates u and v, cm). They are
                    drawn in the 3D viewport in an own THREE.Group, dragged with the mouse
                    (capture-phase pointer handling, so orbit and selection do not react),
                    anchored to the world or to a bone, and placed with a second gizmo
                    (Place mode). Their values are key channels of the group ("prim.<pid>"),
                    keyed by the Auto Key rules of the base editor; one drag is one undo step.
     Assignments    target channel component = offset + scale * value, and the LookAt
                    assignment (a bone is aimed at the handle of a primitive). They need no
                    code; several assignments on one primitive give coordinated movement.
     Scripts        One script per group, run once per frame in frame order 0..length on
                    the UI thread whenever the project is compiled. See SCRIPT_REFERENCE
                    for the names a script can use.
     Determinism    The outputs of assignments and scripts are sampled per integer frame
                    into ordinary channels by a compile stage (EXT12.addCompileStage), so
                    the viewport, Bake, Export and the automation API solve the same data.
                    While a primitive is dragged the same evaluation runs for the frame on
                    screen and travels to the solver as overrides of that frame.
     Safety         A script runs only when its exact text is trusted in this tab: written in
                    the script window, taken from the Presets, or accepted with "Trust scripts
                    in this project" (which also accepts the earlier texts of those scripts in
                    the undo history). Trust survives a reload of the tab (sessionStorage, under
                    the tab id) and is never saved with the project. Scripts that arrive with
                    an opened file, a clip or another tab (a copy of the tab included) are shown
                    but not run; a duplicate or an edit of such a script is not run either. Untrusted
                    text is only ever parsed (the Function constructor), never executed, also by
                    the syntax check of the script window. A failing script and a script that
                    exceeds its time budget are reported and their group is skipped; the editor
                    keeps running.

   Loaded as a classic script after editor/ext/core-1.2.js. The short names read from
   `core` are the minified identifiers of the 1.0 bundle (INTERNALS in
   editor-src/build.mjs and editor-src/patches/40-drivers.mjs). Functions are called
   through `core` at call time, because other extensions may wrap them.
   ===================================================================================== */
(() => {
  const core = MotionEditor.internals;

  // ---- bundle internals --------------------------------------------------------------------
  const { T, ya, nf, Rn, dn } = core;
  const app = T, THREE = ya, Solver = nf, LABEL_W = Rn, RULER_H = dn;
  const live = name => (...a) => core[name](...a);
  const listen = live("Ue"), emitCore = live("Ze"), commit = live("$e"), toast = live("at"), el = live("I"), btn = live("Ie"),
    icon = live("Ut"), section = live("zt"), numField = live("Sn"), selectBox = live("tn"), clearEl = live("on"),
    evalAt = live("an"), evalChannel = live("UM"), setKey = live("jn"),
    cloneVal = live("Yn"), setFrame = live("Gt"), newId = live("Na"), requestPose = live("Ro"), makeState = live("To"),
    solveState = live("Eo"), qmul = live("ft"), qinv = live("Tn"), qrot = live("ct"), eulerQ = live("Ar"), quatEuler = live("Ii");

  // A switch in the style of the bundle (button.toggle with its knob). The bundle's own widget keeps
  // its state in HTMLButtonElement.value, which the DOM turns into the string "true" or "false", so
  // once off it cannot be switched on again and passes a string; this one keeps a boolean.
  function toggleBox(on, onChange, title = "") {
    let state = !!on;
    const node = el("button.toggle" + (state ? ".on" : ""), { title, onclick: () => { node.set(!state); onChange(state); } }, el("i"));
    node.set = v => { state = !!v; node.classList.toggle("on", state); };
    Object.defineProperty(node, "checked", { get: () => state });
    return node;
  }

  // ---- constants --------------------------------------------------------------------------------
  const PASS_BUDGET_MS = 200;           // script time of one group for one pass over all frames
  const LIVE_BUDGET_MS = 60;            // the same for the preview pass while something is dragged
  const LOG_LIMIT = 200;                // console lines kept per pass
  const STORAGE_PREFIX = "motion-editor.driver.";
  const UI_KEY = "motion-editor.drivers.ui.v1";
  const TYPES = {
    rotator: { label: "Rotator", tag: "ROT", unit: "°", step: 1, snap: 5, range: [-180, 180], color: 0xfbbf24, css: "#fbbf24" },
    slider: { label: "Slider", tag: "SLD", unit: "cm", step: 0.5, snap: 1, range: [-50, 50], color: 0x38bdf8, css: "#38bdf8" },
    plane: { label: "Plane", tag: "PLN", unit: "cm", step: 0.5, snap: 1, range: [[-50, 50], [-50, 50]], color: 0x34d399, css: "#34d399" },
  };
  // Local frame of a primitive for each axis letter: [a1, a2, axis], right-handed (a1 x a2 = axis).
  //   rotator   the ring lies in the plane a1-a2; the angle runs from a1 towards a2 (positive about axis)
  //   slider    the knob moves along axis
  //   plane     u runs along a1, v along a2; axis is the normal
  const FRAMES = { x: [[0, 1, 0], [0, 0, 1], [1, 0, 0]], y: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], z: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
  const DEG = Math.PI / 180;
  const IDENTITY = [0, 0, 0, 1];

  // ---- small helpers ----------------------------------------------------------------------------
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const finite = Number.isFinite;
  const pair = v => Array.isArray(v) && v.length === 2 && finite(v[0]) && finite(v[1]);
  const vec3 = v => Array.isArray(v) && v.length === 3 && v.every(finite);
  const hasKeys = ch => !!ch && Array.isArray(ch.keys) && ch.keys.length > 0;
  const clampNum = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const round = (v, d = 3) => { const k = 10 ** d; return Math.round(v * k) / k + 0; };
  const now = () => performance.now();
  const report = (what, err) => console.error(`Motion Editor drivers: ${what}`, err);
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mulS = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const unit = a => { const l = len(a); return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : null; };
  const wrap180 = a => a - 360 * Math.round(a / 360);
  const clone = v => JSON.parse(JSON.stringify(v));
  // 53-bit hash of a text (cyrb53); used for trust fingerprints and cache keys.
  function hash53(text, seed = 0) {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < text.length; i++) {
      const ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }

  // ---- project data -----------------------------------------------------------------------------
  const driversOf = p => (p && isObj(p.drivers) && Array.isArray(p.drivers.groups) ? p.drivers.groups : []);
  // The group list of the current project, created when missing (before an edit).
  function groupList() {
    const p = app.project;
    if (!isObj(p.drivers)) p.drivers = { groups: [] };
    if (!Array.isArray(p.drivers.groups)) p.drivers.groups = [];
    return p.drivers.groups;
  }
  const findGroup = (gid, p = app.project) => driversOf(p).find(g => isObj(g) && g.id === gid) || null;
  const findPrim = (g, pid) => (g && Array.isArray(g.primitives) ? g.primitives.find(q => isObj(q) && q.id === pid) : null) || null;
  const charIndex = (p, id) => (p && Array.isArray(p.chars) ? p.chars.findIndex(c => c && c.id === id) : -1);
  const rigOf = ci => (app.rigs[ci] && app.rigs[ci].rig) || null;
  const boneIndex = (rig, name) => (rig && typeof name === "string" && name ? rig.skel.names.indexOf(name) : -1);
  const channelId = pid => "prim." + pid;
  const frameNow = () => Math.round(app.frame);
  const keyAt = (ch, f) => (hasKeys(ch) ? ch.keys.find(k => Math.abs(k.f - f) < 1e-6) : undefined);
  const charName = ci => { const c = app.project.chars[ci]; return c ? c.name || c.id : "?"; };

  // The range of a primitive, valid for its type.
  function rangeOf(prim) {
    if (prim.type === "plane") return Array.isArray(prim.range) && prim.range.length === 2 && prim.range.every(pair) ? prim.range : TYPES.plane.range;
    return pair(prim.range) ? prim.range : TYPES[prim.type].range;
  }
  // A value limited to the range of the primitive.
  function clampValue(prim, v) {
    const r = rangeOf(prim);
    if (prim.type === "plane") {
      const u = pair(v) ? v : [0, 0];
      return [clampNum(u[0], Math.min(...r[0]), Math.max(...r[0])), clampNum(u[1], Math.min(...r[1]), Math.max(...r[1]))];
    }
    return clampNum(finite(v) ? v : 0, Math.min(...r), Math.max(...r));
  }
  // Primitive ids are unique within their group only (Insert and the clip library copy groups with
  // the ids of their primitives), so whatever is kept per primitive is keyed by group and primitive.
  const primKey = (gid, pid) => `${gid}|${pid}`;
  // Uncommitted values of primitives being dragged: primKey -> { v, f, mode: "key" | "base" }.
  // A "key" draft stands for a key on frame f; a "base" draft replaces the rest value on every frame.
  const drafts = new Map();
  // Uncommitted position and orientation of the primitive being placed: { gid, pid, pos, orient }.
  let placeDraft = null;

  // Value of a primitive on frame f: a number, or [u, v] for a plane. `pending` are drafts to apply.
  function primValue(g, prim, f, pending = null) {
    const d = pending && pending.get(primKey(g.id, prim.id));
    if (d && (d.mode === "base" || d.f === f)) return cloneVal(d.v);
    const ch = g.channels && g.channels[channelId(prim.id)];
    if (prim.type === "plane") {
      const rest = pair(prim.value) ? prim.value : [0, 0];
      if (!hasKeys(ch)) return rest.slice();
      // The channel evaluator of the editor knows numbers and three-component values; u and v are
      // evaluated as two number channels with the keys, timing and path type of the plane channel.
      const part = k => ({ keys: ch.keys.map(key => ({ f: key.f, v: pair(key.v) ? key.v[k] : rest[k], ...(key.e !== undefined ? { e: key.e } : {}) })), ...(ch.interp ? { interp: ch.interp } : {}) });
      return [evalChannel(part(0), rest[0], f, "num"), evalChannel(part(1), rest[1], f, "num")];
    }
    const rest = finite(prim.value) ? prim.value : 0;
    return hasKeys(ch) ? evalChannel(ch, rest, f, "num") : rest;
  }
  // Anchor position and orientation of a primitive, with the placement draft when it is being placed.
  function primGeom(g, prim) {
    if (placeDraft && placeDraft.pid === prim.id && placeDraft.gid === g.id) return { pos: placeDraft.pos, orient: placeDraft.orient };
    return { pos: vec3(prim.anchor && prim.anchor.pos) ? prim.anchor.pos : [0, 0, 0], orient: vec3(prim.orient) ? prim.orient : [0, 0, 0] };
  }
  // Position of the handle (ring handle, knob or puck) in the local frame of the primitive.
  function handleLocal(prim, value) {
    const [a1, a2, ax] = FRAMES[prim.axis] || FRAMES.y;
    if (prim.type === "rotator") { const a = value * DEG, r = prim.size || 20; return add(mulS(a1, Math.cos(a) * r), mulS(a2, Math.sin(a) * r)); }
    if (prim.type === "slider") return mulS(ax, value);
    return add(mulS(a1, value[0]), mulS(a2, value[1]));
  }
  // World frame { P, Q } of a primitive, given the world position and rest-relative rotation of
  // its anchor bone (bonePos / boneD are null for an anchor in the world). The anchor offset is
  // expressed in the axes of the bone as they are in the rest pose (in the rest pose: world axes).
  function primFrame(g, prim, bonePos, boneD) {
    const { pos, orient } = primGeom(g, prim), q = eulerQ(orient);
    return bonePos ? { P: add(bonePos, qrot(boneD, pos)), Q: qmul(boneD, q) } : { P: pos.slice(), Q: q };
  }

  // ---- trust (design 5, "Security") ---------------------------------------------------------------
  // A script is run only when its exact text has been trusted in this tab. The set below is not part
  // of the project, of the autosave or of any shared storage: it is kept in the sessionStorage of
  // the tab under the tab id (TRUST_KEY), so a reload of the tab keeps it, while a script that
  // arrives with an opened file, a clip or another tab is not run until the user accepts it. A copy
  // of the tab (Clone to new tab, a duplicated tab) takes a new tab id and starts without trust.
  // Text written in the script window of this page (unless it is an edit of an
  // untrusted script, see runScript), api.drivers.setScript and the built-in presets are trusted
  // when they are applied; nothing else grants trust (Duplicate copies the text, so the copy runs
  // exactly when the original does; a script handed to addGroup is data). api.trustScripts(true)
  // trusts every script of this session (headless automation).
  const trusted = new Set();
  let trustAll = false, trustLoaded = false;
  const TRUST_KEY = "motion-editor.drivers.trust.v1";
  const tabId = () => {
    if (window.__editor && window.__editor.ext && window.__editor.ext.TAB) return window.__editor.ext.TAB;
    try { return sessionStorage.getItem("motion-editor.tab") || "solo"; } catch { return "solo"; }
  };
  const fingerprint = text => `${hash53(text).toString(36)}.${text.length}`;
  const hasCode = text => typeof text === "string" && text.trim() !== "";
  const isTrusted = text => !hasCode(text) || trustAll || trusted.has(fingerprint(text));
  function saveTrust() {
    try { if (trusted.size) sessionStorage.setItem(TRUST_KEY, JSON.stringify({ tab: tabId(), list: [...trusted] })); else sessionStorage.removeItem(TRUST_KEY); }
    catch { /* storage unavailable: trust lasts for this page */ }
  }
  // The trust of this tab before a reload (only a record written under this tab id is taken).
  function loadTrust() {
    let added = 0;
    try {
      const r = JSON.parse(sessionStorage.getItem(TRUST_KEY) || "null");
      if (isObj(r) && r.tab === tabId() && Array.isArray(r.list))
        for (const fp of r.list) if (typeof fp === "string" && /^[0-9a-z]+\.\d+$/.test(fp) && !trusted.has(fp)) { trusted.add(fp); added++; }
    } catch { /* no record */ }
    return added;
  }
  const trustText = text => { if (hasCode(text) && !trusted.has(fingerprint(text))) { trusted.add(fingerprint(text)); saveTrust(); } };
  // The scripts of every step of the undo history: a script that the user trusts stays trusted when
  // an undo brings back an earlier text of it that was trusted along with the project.
  function historyScripts() {
    const out = new Set();
    for (const text of app.history || []) {
      if (typeof text !== "string" || !text.includes('"script"')) continue;
      try { for (const g of driversOf(JSON.parse(text))) if (isObj(g) && hasCode(g.script)) out.add(g.script); } catch { /* not a project */ }
    }
    return out;
  }
  const untrustedGroups = (p = app.project) => driversOf(p).filter(g => isObj(g) && hasCode(g.script) && !isTrusted(g.script));

  // ---- storage of a group ("localStorage" in a script) ------------------------------------------------
  // The object a script sees as `localStorage`: the keys of one group in the localStorage of the
  // browser, stored as "motion-editor.driver.<group id>.<key>". Like the real object it converts
  // values to text and supports localStorage["k"], localStorage.k, getItem, setItem, removeItem,
  // clear, key(i), length, `in`, `delete` and Object.keys. One difference, on purpose: a key that
  // was never stored reads as null (what getItem returns) instead of undefined, so
  // JSON.parse(localStorage["k"]) gives null before the first store instead of an exception.
  // With `sandbox` the writes stay in memory: a pass reads what is stored and never changes it, so
  // the same project always gives the same motion. A `sandbox` object receives commit(), which
  // writes what the pass stored to the browser storage (the passes of Run, see stage).
  function groupStorage(gid, sandbox = false) {
    const prefix = `${STORAGE_PREFIX}${gid}.`, overlay = sandbox ? new Map() : null;         // overlay: key -> text | null (removed)
    if (sandbox && typeof sandbox === "object") sandbox.commit = () => {
      for (const [k, v] of overlay) {
        try { if (v === null) localStorage.removeItem(prefix + k); else localStorage.setItem(prefix + k, v); }
        catch (err) {
          const full = err && (err.name === "QuotaExceededError" || err.code === 22);
          throw new Error(full ? `localStorage is full: "${k}" could not be stored (the browser gives all editor data about 5 MB)` : `localStorage["${k}"] could not be stored: ${err.message}`);
        }
      }
      overlay.clear();
    };
    const realKeys = () => {
      const out = [];
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(prefix)) out.push(k.slice(prefix.length)); } } catch { /* storage unavailable */ }
      return out;
    };
    const keys = () => {
      if (!overlay) return realKeys().sort();
      const set = new Set(realKeys());
      for (const [k, v] of overlay) { if (v === null) set.delete(k); else set.add(k); }
      return [...set].sort();
    };
    const methods = {
      getItem(k) {
        k = String(k);
        if (overlay && overlay.has(k)) return overlay.get(k);
        try { return localStorage.getItem(prefix + k); } catch { return null; }
      },
      setItem(k, v) {
        k = String(k); v = String(v);
        if (overlay) { overlay.set(k, v); return; }
        try { localStorage.setItem(prefix + k, v); }
        catch (err) {
          const full = err && (err.name === "QuotaExceededError" || err.code === 22);
          throw new Error(full ? `localStorage is full: "${k}" could not be stored (the browser gives all editor data about 5 MB)` : `localStorage["${k}"] could not be stored: ${err.message}`);
        }
      },
      removeItem(k) {
        k = String(k);
        if (overlay) { overlay.set(k, null); return; }
        try { localStorage.removeItem(prefix + k); } catch { /* storage unavailable */ }
      },
      clear() { for (const k of keys()) methods.removeItem(k); },
      key(i) { const k = keys()[i]; return k === undefined ? null : k; },
    };
    const reserved = k => k === "length" || Object.prototype.hasOwnProperty.call(methods, k);
    return new Proxy({}, {
      get(t, k) { return typeof k === "symbol" ? undefined : k === "length" ? keys().length : reserved(k) ? methods[k] : methods.getItem(k); },
      set(t, k, v) {
        if (typeof k === "symbol") return true;
        if (reserved(k)) throw new TypeError(`localStorage.${k} is a method of localStorage and cannot be used as a key`);
        methods.setItem(k, v);
        return true;
      },
      deleteProperty(t, k) { if (typeof k !== "symbol" && !reserved(k)) methods.removeItem(k); return true; },
      has(t, k) { return typeof k !== "symbol" && (reserved(k) || methods.getItem(k) !== null); },
      ownKeys() { return keys(); },
      getOwnPropertyDescriptor(t, k) { const v = typeof k === "symbol" ? null : methods.getItem(k); return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true }; },
    });
  }
  // Keys and values a group has stored (for the script window and the tests).
  function storageSnapshot(gid) {
    const s = groupStorage(gid), out = {};
    for (const k of Object.keys(s)) out[k] = s.getItem(k);
    return out;
  }
  const storageText = gid => JSON.stringify(Object.entries(storageSnapshot(gid)));

  // ---- script compiler ------------------------------------------------------------------------------
  // Names a script receives as arguments on every frame. `$prim`, `$<bone>` and the allowed
  // standard globals are resolved through the scope object (see runGroup).
  const PARAMS = ["frame", "time", "fps", "length", "dt", "lookAt", "clamp", "lerp", "deg", "rad", "bone", "localStorage", "console", "__g", "__it"];
  const GLOBALS = new Set(["Math", "JSON", "Number", "String", "Boolean", "Array", "Object", "Date", "Map", "Set", "WeakMap", "WeakSet", "Symbol",
    "RegExp", "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError", "BigInt", "Float32Array", "Float64Array", "Int32Array",
    "Uint8Array", "isFinite", "isNaN", "parseFloat", "parseInt", "Infinity", "NaN", "undefined", "structuredClone"]);
  // The script is the body of a strict function inside `with (scope)`, so that names such as
  // $head resolve dynamically. The extra block lets a script declare its own `let frame`, `time`, ...
  const wrapSource = code => `with (__scope) { return function (${PARAMS.join(", ")}) { "use strict"; {\n${code}\n} }; }`;

  // Loop guards. A script runs on the UI thread, so a loop that never ends would freeze the editor.
  // guardLoops rewrites the loop headers of a script so that every iteration calls __g(), which
  // throws once the time budget of the pass is used up:
  //     while (c)            ->  while (__g()&&(c))          (also the `while` of do ... while)
  //     for (a; c; u)        ->  for (a; __g()&&(c); u)      (for (a;; u) -> for (a; __g(); u))
  //     for (x of list)      ->  for (x of __it(list))
  // The text is split into tokens first (strings, template literals, regular expressions and
  // comments are skipped), no line is added or removed, and the result is compiled before use: if
  // it does not compile while the original does, the original runs unguarded and the script window
  // says so. Returns the rewritten text, or null when the text cannot be split.
  const PUNCTUATORS = [">>>=", "...", "===", "!==", "**=", "<<=", ">>=", ">>>", "&&=", "||=", "??=", "=>", "==", "!=", "<=", ">=", "&&", "||", "??",
    "?.", "++", "--", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<", ">>", "**"];
  const REGEX_AFTER = new Set(["return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await"]);
  const NUMBER = /(?:0[xXoObB][\da-fA-F_]+|\d[\d_]*\.?[\d_]*(?:[eE][+-]?\d+)?|\.\d[\d_]*(?:[eE][+-]?\d+)?)n?/y;
  const WORD = /[A-Za-z_$\u0080-\uffff][\w$\u0080-\uffff]*/y;
  const SPACE = /[\s\u00a0\u2028\u2029\ufeff]/;
  function guardLoops(src) {
    const n = src.length;
    let toks = [];
    const fail = () => { throw new Error("unbalanced text"); };
    const push = (t, s, e) => toks.push({ t, s, e, v: src.slice(s, e) });
    const regexAllowed = () => {
      const t = toks[toks.length - 1];
      if (!t) return true;
      if (t.t === "p") return t.v !== ")" && t.v !== "]";
      return t.t === "w" && REGEX_AFTER.has(t.v);
    };
    const regexEnd = i => {                                   // index after a regular expression that starts at i, or -1
      let inClass = false;
      for (let j = i + 1; j < n; j++) {
        const c = src[j];
        if (c === "\\") { j++; continue; }
        if (c === "\n") return -1;
        if (c === "[") inClass = true;
        else if (c === "]") inClass = false;
        else if (c === "/" && !inClass) { WORD.lastIndex = j + 1; const m = WORD.exec(src); return m ? m.index + m[0].length : j + 1; }
      }
      return -1;
    };
    const templateEnd = i => {                                // index after the template literal that starts at i
      for (let j = i + 1; j < n; j++) {
        const c = src[j];
        if (c === "\\") { j++; continue; }
        if (c === "`") return j + 1;
        if (c === "$" && src[j + 1] === "{") { const keep = toks; toks = []; j = scan(j + 2, true); toks = keep; }
      }
      return fail();
    };
    // Splits the code from index i. With `nested` it stops at the "}" that closes a template substitution.
    function scan(i, nested) {
      let depth = 0;
      while (i < n) {
        const c = src[i];
        if (SPACE.test(c)) { i++; continue; }
        if (c === "/" && src[i + 1] === "/") { const e = src.indexOf("\n", i); i = e < 0 ? n : e; continue; }
        if (c === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i + 2); if (e < 0) fail(); i = e + 2; continue; }
        if (c === '"' || c === "'") {
          let j = i + 1;
          for (; j < n && src[j] !== c; j++) { if (src[j] === "\\") j++; else if (src[j] === "\n") fail(); }
          if (j >= n) fail();
          push("s", i, j + 1); i = j + 1; continue;
        }
        if (c === "`") { const e = templateEnd(i); push("s", i, e); i = e; continue; }
        if (c === "/" && regexAllowed()) { const e = regexEnd(i); if (e > 0) { push("r", i, e); i = e; continue; } }
        WORD.lastIndex = i;
        let m = WORD.exec(src);
        if (m) { push("w", i, i + m[0].length); i += m[0].length; continue; }
        NUMBER.lastIndex = i;
        m = (c >= "0" && c <= "9") || c === "." ? NUMBER.exec(src) : null;
        if (m && m[0] !== "") { push("n", i, i + m[0].length); i += m[0].length; continue; }
        if (nested) { if (c === "{") depth++; else if (c === "}") { if (depth === 0) return i; depth--; } }
        const p = PUNCTUATORS.find(x => src.startsWith(x, i)) || c;
        push("p", i, i + p.length); i += p.length;
      }
      if (nested) fail();
      return n;
    }
    try { scan(0, false); } catch { return null; }

    const inserts = [];                                       // [position, text]
    const isP = (t, v) => !!t && t.t === "p" && t.v === v;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.t !== "w" || (t.v !== "while" && t.v !== "for")) continue;
      if (isP(toks[i - 1], ".") || isP(toks[i - 1], "?.")) continue;             // a property named while / for
      let open = i + 1;
      if (t.v === "for" && toks[open] && toks[open].t === "w" && toks[open].v === "await") open++;
      if (!isP(toks[open], "(")) continue;
      let depth = 0, close = -1, of = -1;
      const semis = [];
      for (let j = open; j < toks.length; j++) {
        const u = toks[j];
        if (u.t === "p") {
          if (u.v === "(" || u.v === "[" || u.v === "{") depth++;
          else if (u.v === ")" || u.v === "]" || u.v === "}") { if (--depth === 0) { close = j; break; } }
          else if (u.v === ";" && depth === 1) semis.push(j);
        } else if (u.t === "w" && u.v === "of" && depth === 1 && of < 0 && j > open + 1 && !isP(toks[j - 1], ".")) of = j;
      }
      if (close < 0) return null;
      if (t.v === "while") inserts.push([toks[open].e, "__g()&&("], [toks[close].s, ")"]);
      else if (semis.length === 2) {
        if (semis[1] === semis[0] + 1) inserts.push([toks[semis[0]].e, "__g()"]);
        else inserts.push([toks[semis[0]].e, "__g()&&("], [toks[semis[1]].s, ")"]);
      } else if (semis.length === 0 && of > 0) inserts.push([toks[of].e, " __it("], [toks[close].s, ")"]);
    }
    if (!inserts.length) return src;
    inserts.sort((a, b) => a[0] - b[0]);
    let out = "", at = 0;
    for (const [pos, text] of inserts) { out += src.slice(at, pos) + text; at = pos; }
    return out + src.slice(at);
  }

  // Line of a syntax error, found without running any of the text. The Function constructor reports
  // no line, but it only parses: the text it is given is never executed, also when the text tries to
  // close the wrapper and continue outside it (that is refused as "Single function literal
  // required"). The text is therefore parsed again in prefixes of whole lines, wrapped like the
  // script. A prefix that ends before the error either parses or fails only because the rest is
  // missing; every prefix that contains the error fails with the message of the whole text. The
  // error lies on the first line from which on all prefixes fail with that message, found from the
  // end. A long script switches to a binary search after SYNTAX_SCAN_MS. Returns the line (1-based)
  // or null.
  const SYNTAX_SCAN_MS = 40;
  function syntaxLine(code, message) {
    const lines = code.split("\n");
    const failsAlike = n => {
      try { new Function("__scope", wrapSource(lines.slice(0, n).join("\n"))); return false; }
      catch (err) { return `${err.name || "Error"}: ${err.message}` === message; }
    };
    if (!failsAlike(lines.length)) return null;
    const t0 = now();
    let n = lines.length;
    while (n > 1 && failsAlike(n - 1)) {
      n--;
      if (now() - t0 > SYNTAX_SCAN_MS) {
        let lo = 1, hi = n;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (failsAlike(mid)) hi = mid; else lo = mid + 1; }
        return lo;
      }
    }
    return n;
  }
  // The message V8 gives for a text that closes the function it is wrapped in.
  const ESCAPES_WRAPPER = /Single function literal required/;
  const scriptUrl = n => `motion-driver-script-${n}.js`;
  const STACK_AT = /motion-driver-script-\d+\.js:(\d+):(\d+)/;
  // Line of the generated function on which line 1 of a script lies, minus 1 (measured, because it
  // depends on how the browser prints the head of a generated function).
  const LINE_OFFSET = (() => {
    try { new Function("__scope", `${wrapSource("throw new Error('probe')")}\n//# sourceURL=${scriptUrl(0)}`)({})(); }
    catch (err) { const m = STACK_AT.exec(String((err && err.stack) || "")); if (m) return +m[1] - 1; }
    return null;
  })();
  // What to show for an exception thrown while a script runs: message, and line and column in the
  // script when the stack names them.
  function errorInfo(err) {
    const isErr = err instanceof Error || (isObj(err) && typeof err.message === "string");
    const out = { message: isErr ? `${err.name || "Error"}: ${err.message}` : `Thrown value: ${String(err)}`, line: null, col: null };
    const m = isErr && LINE_OFFSET !== null ? STACK_AT.exec(String(err.stack || "")) : null;
    if (m && +m[1] - LINE_OFFSET >= 1) { out.line = +m[1] - LINE_OFFSET; out.col = +m[2]; }
    // A `let` or `const` read before its line (the cache example written store-first) gets a hint.
    const tdz = isErr && err.name === "ReferenceError" ? /^Cannot access '([^']+)' before initialization/.exec(err.message) : null;
    if (tdz) out.message += ` (a variable declared with let or const cannot be read before its declaration: read the cache first, for example let ${tdz[1]} = JSON.parse(localStorage['${tdz[1]}']); at the top, and store it at the end)`;
    return out;
  }
  // Compiled scripts by text: { make(scope) -> function(frame, ...), guarded, error }.
  const compiled = new Map();
  let scriptSeq = 0;
  function compileScript(code) {
    let c = compiled.get(code);
    if (c) return c;
    c = { make: null, guarded: false, error: null };
    const url = scriptUrl(++scriptSeq), build = text => new Function("__scope", `${wrapSource(text)}\n//# sourceURL=${url}`);
    const guarded = guardLoops(code);
    try {
      if (guarded !== null) { try { c.make = build(guarded); c.guarded = true; } catch (err) { if (!(err instanceof SyntaxError)) throw err; } }
      if (!c.make) c.make = build(code);
    } catch (err) {
      const message = `${err.name || "Error"}: ${err.message}`, line = err instanceof SyntaxError ? syntaxLine(code, message) : null;
      c.error = { message: ESCAPES_WRAPPER.test(message) ? "SyntaxError: the script closes more blocks or brackets than it opens" : message,
        line, col: null, frame: null, syntax: true };
    }
    if (compiled.size >= 32) compiled.delete(compiled.keys().next().value);
    compiled.set(code, c);
    return c;
  }
  class BudgetError extends Error {
    constructor(ms) { super(`the script used more than ${ms} ms for one pass over the frames`); this.name = "TimeBudgetError"; }
  }

  // ---- evaluation of one group ---------------------------------------------------------------------
  // What a group can contribute to a project: its wrestler and rig, whether it has assignments, and
  // the script text when the script may run. `scriptState` says why a script does not run:
  // "empty", "off" (disabled), "untrusted", or "ok".
  function planOf(g, project) {
    const ci = charIndex(project, g.char), rig = ci >= 0 ? rigOf(ci) : null;
    const plan = { ci, rig, state: "ok", assign: false, script: "", scriptState: "empty" };
    if (g.enabled === false) plan.state = "disabled";
    else if (!rig) plan.state = "nochar";
    plan.assign = (g.primitives || []).some(q => isObj(q) && Array.isArray(q.assign) && q.assign.length > 0);
    if (!hasCode(g.script)) plan.scriptState = "empty";
    else if (g.scriptEnabled === false) plan.scriptState = "off";
    else if (!isTrusted(g.script)) plan.scriptState = "untrusted";
    else { plan.scriptState = "ok"; plan.script = g.script; }
    plan.active = plan.state === "ok" && (plan.assign || plan.script !== "");
    return plan;
  }
  // A name usable after "$prim." for a primitive name with other characters ("Look target" -> Look_target).
  const identifier = name => String(name).replace(/[^\w$]/g, "_").replace(/^(\d)/, "_$1");
  const describe = v => (typeof v === "number" ? String(v) : v === null ? "null" : Array.isArray(v) ? "an array" : typeof v);
  function formatLogValue(v) {
    if (typeof v === "string") return v;
    if (typeof v === "number") return finite(v) ? String(+v.toFixed(6)) : String(v);
    if (v === undefined || v === null || typeof v === "boolean" || typeof v === "bigint") return String(v);
    if (typeof v === "function") return "[function]";
    if (v instanceof Error) return `${v.name}: ${v.message}`;
    try { const text = JSON.stringify(v, (k, x) => (typeof x === "number" && finite(x) ? +x.toFixed(6) : x)); return text.length > 400 ? text.slice(0, 399) + "…" : text; }
    catch { return Object.prototype.toString.call(v); }
  }
  const SCRIPT_MATH = Object.freeze({
    clamp: (v, lo, hi) => Math.min(Math.max(v, lo), hi),
    lerp: (a, b, t) => a + (b - a) * t,
    deg: radians => radians / DEG,
    rad: degrees => degrees * DEG,
  });
  // [pitch, yaw, roll] in degrees with Ry(yaw) * Rx(pitch) * Rz(roll) * a = l, for unit vectors a
  // and l and a given roll. Of the two solutions the one with the smaller pitch is taken.
  function aimYawPitch(l, a, rollDeg) {
    const r = rollDeg * DEG, cr = Math.cos(r), sr = Math.sin(r);
    const w = [a[0] * cr - a[1] * sr, a[0] * sr + a[1] * cr, a[2]];                    // Rz(roll) * a
    const A = w[1], B = -w[2], h = Math.hypot(A, B);
    let pitch = 0;
    if (h > 1e-9) {
      const base = Math.atan2(B, A), d = Math.acos(clampNum(l[1] / h, -1, 1));
      const p1 = wrap180((base + d) / DEG), p2 = wrap180((base - d) / DEG);
      pitch = (Math.abs(p1) <= Math.abs(p2) ? p1 : p2) * DEG;
    }
    const cp = Math.cos(pitch), sp = Math.sin(pitch), x = w[0], z = w[1] * sp + w[2] * cp;   // Rx(pitch) * w
    return [pitch / DEG, wrap180((Math.atan2(l[0], l[2]) - Math.atan2(x, z)) / DEG), rollDeg];
  }
  // The same with the roll chosen so that the direction `up0` of the bone points along `up` as far
  // as the aim allows. Returns null when a direction is degenerate.
  function aimWithUp(l, a, up0, up) {
    const xs = unit(cross(up0, a)), xd = unit(cross(up, l));
    if (!xs || !xd) return null;
    const ys = cross(a, xs), yd = cross(l, xd);
    const m = (r, c) => xd[r] * xs[c] + yd[r] * ys[c] + l[r] * a[c];                   // [xd yd l] * [xs ys a]^T
    return [Math.asin(clampNum(-m(1, 2), -1, 1)) / DEG, Math.atan2(m(0, 2), m(2, 2)) / DEG, Math.atan2(m(1, 0), m(1, 1)) / DEG];
  }
  // Bones whose aim is exact: the head and the neck (the share of the head control that turns the
  // neck is corrected for), and the bones the solver turns after IK (limbs, and bones such as
  // fingers). The solver moves the other trunk bones after the aim has been computed: the torso
  // turn is spread over the spine, Body Follow and the contacts turn the trunk back, the shoulders
  // follow the arm IK. Measured on the sample clip (SK_Male, frame 60) they miss by 2 to 12°, so the
  // LookAt picker does not offer them and an aim at one of them is reported as approximate.
  function aimIsExact(ci, bone, b = EXT12.bones(ci)) {
    const rig = rigOf(ci), i = b && b.index ? b.index[bone] : undefined;
    if (!rig || i === undefined) return false;
    if (i === rig.map.head || i === rig.map.neck) return true;
    return b.kind[i] === "limb" || b.kind[i] === "other";
  }
  const APPROXIMATE_AIM = bone => `lookAt of “${bone}” is approximate: the solver moves this bone after the aim (torso turn spread over the spine, Body Follow, contacts, arm IK). The aim is exact for the head, the neck and the limb bones.`;
  // The bone a LookAt assignment aims: the bone of an fk target, else the bone named on it.
  function lookBone(a) {
    const p = typeof a.target === "string" ? EXT12.parseId(a.target) : null;
    return p && p.kind === "rot" ? p.bone : typeof a.bone === "string" ? a.bone : "head";
  }

  // Evaluates a group on the frames of env.frames (ascending): assignments first, then the script.
  //   env = { project, fps, length, frames, drafts, sandbox, budget,
  //           sample(ci, id, f)   value of a channel before this group,
  //           pose(f)             solved poses [{ pos[], D[] }] before this group ("previous solve") }
  // Returns { outputs: Map(channel id -> array indexed by frame, holes where nothing was written),
  //           error, log, dropped, notes, ms, solveMs, frames, guarded }. After an error the outputs
  // are empty: the group contributes nothing.
  function runGroup(g, plan, env) {
    const { ci, rig } = plan, names = rig.skel.names, char = env.project.chars[ci], prims = (g.primitives || []).filter(isObj);
    const out = new Map(), notes = new Set(), skel = EXT12.bones(ci) || { translate: [], kind: [], limb: [], index: {} };
    const res = { outputs: out, error: null, log: [], dropped: 0, notes: [], ms: 0, solveMs: 0, frames: 0, guarded: true, components: new Map() };
    let f = 0, written = new Map(), solveMs = 0;
    // Components the group writes on some frame (channel id -> Set of component indices).
    const touch = (id, k) => { let set = res.components.get(id); if (!set) res.components.set(id, set = new Set()); set.add(k); };

    const pose = () => { const t0 = now(); try { return env.pose(f)[ci]; } finally { solveMs += now() - t0; } };
    const sample = id => env.sample(ci, id, f);
    const current = id => (written.has(id) ? written.get(id) : sample(id));
    const read = (id, component) => { const v = current(id); return Array.isArray(v) ? v[component] : v; };
    // Sets the output of a channel component on this frame. Number channels are kept inside the
    // range of their control; angles of three-angle channels are free.
    const write = (id, component, value, what) => {
      const def = EXT12.control(id);
      if (!def || def.type === "enum" || id === "track.weight") throw new TypeError(`${what}: the channel "${id}" cannot be driven`);
      if (!finite(value)) throw new TypeError(`${what} needs a finite number, not ${describe(value)}`);
      if (def.type === "vec3") {
        if (component !== 0 && component !== 1 && component !== 2) throw new TypeError(`${what}: "${id}" has three components; one must be chosen`);
        const v = current(id).slice();
        v[component] = value;
        written.set(id, v);
        touch(id, component);
      } else { written.set(id, clampNum(value, finite(def.min) ? def.min : -Infinity, finite(def.max) ? def.max : Infinity)); touch(id, 0); }
    };
    const boneOf = name => {
      const i = names.indexOf(name);
      if (i < 0) throw new ReferenceError(`no bone named "${name}" on ${char.name || char.id} (bones: ${names.join(", ")})`);
      return i;
    };
    const handleWorld = prim => {
      const bi = boneIndex(rig, prim.anchor && prim.anchor.bone), p = bi >= 0 ? pose() : null;
      const fr = primFrame(g, prim, p ? p.pos[bi] : null, p ? p.D[bi] : null);
      return add(fr.P, qrot(fr.Q, handleLocal(prim, primValue(g, prim, f, env.drafts))));
    };

    // Aims a bone at a world point and writes its rotation channel (see lookAt in SCRIPT_REFERENCE).
    // The solver composes the world rotation of the bone (relative to the rest pose) as P * E(v) * F
    // for a stock control (head, chest, pelvis; F = FK offset of the bone) and the bone's own world
    // rotation as B * E(v) for an FK bone, with E(v) the Euler rotation of the channel value v.
    // P or B is recovered from the previous solve and the value it was solved with; then E(v) is
    // chosen so that the aim axis (rest forward, +Z) points at the target.
    function aim(boneName, point, opts) {
      const b = boneOf(boneName), map = EXT12.boneAxes.angle(boneName, "yaw", ci), def = map && EXT12.control(map.id);
      if (!def || def.type !== "vec3" || def.kind !== "rot" || map.component !== 1 || /\.wrist$/.test(map.id))
        throw new TypeError(`lookAt cannot aim "${boneName}": its rotation is not a three-angle channel`);
      if (!vec3(point)) throw new TypeError("lookAt needs a target point [x, y, z]");
      const id = map.id, fkBone = id.startsWith("fk."), p = pose(), R = rig.skel.quat[b], before = sample(id);
      if (!aimIsExact(ci, boneName, skel)) notes.add(APPROXIMATE_AIM(boneName));
      else if (fkBone) {
        // A limb between IK and FK blends the aimed rotation with the IK pose.
        const limb = skel.limb[b], blend = limb ? sample(`ikfk.${limb}`) : 0;
        if (finite(blend) && blend > 0 && blend < 100) notes.add(`lookAt of “${boneName}” is approximate while ikfk.${limb} is between 0 and 100 (now ${round(blend, 1)}).`);
      }
      const fwd = (vec3(opts.axis) && unit(opts.axis)) || [0, 0, 1];
      const offsetOf = (name, rest) => { const v = sample(`fk.${name}.rot`); return v[0] || v[1] || v[2] ? qmul(qmul(rest, eulerQ(v)), qinv(rest)) : IDENTITY; };
      let P, a, up0;
      if (fkBone) { P = qmul(qmul(p.D[b], R), qinv(eulerQ(before))); a = qrot(qinv(R), fwd); up0 = qrot(qinv(R), [0, 1, 0]); }
      else { const F = offsetOf(boneName, R); P = qmul(qmul(p.D[b], qinv(F)), qinv(eulerQ(before))); a = qrot(F, fwd); up0 = qrot(F, [0, 1, 0]); }
      const Pinv = qinv(P), up = vec3(opts.up) ? unit(opts.up) : null;
      const weight = finite(opts.weight) ? clampNum(opts.weight, 0, 1) : 1;
      const limit = opts.limit === false ? null : { yaw: finite(opts.limit && opts.limit.yaw) ? Math.abs(opts.limit.yaw) : 90, pitch: finite(opts.limit && opts.limit.pitch) ? Math.abs(opts.limit.pitch) : 70 };
      // The head control also turns the neck (by 0.4 of its angles), which moves the head. The eye
      // point is therefore corrected with the neck rotation that the new value gives.
      const neck = rig.map.neck;
      let neckD = null;
      if (!fkBone && b === rig.map.head && neck >= 0 && rig.skel.parent[b] === neck && rig.off && rig.off[b]) {
        // With an FK offset on the neck the solver turns the neck about other axes than this
        // correction assumes, so the eye point is off by a little: the aim is reported as approximate.
        const nv = sample(`fk.${names[neck]}.rot`);
        if (vec3(nv) && (Math.abs(nv[0]) > 1e-6 || Math.abs(nv[1]) > 1e-6 || Math.abs(nv[2]) > 1e-6))
          notes.add(`lookAt of “${boneName}” is approximate on frames where fk.${names[neck]}.rot has an offset: the head control also turns the neck, and the aim does not correct for that offset exactly and can be off by a few degrees.`);
        const Fn = offsetOf(names[neck], rig.skel.quat[neck]), Pn = qmul(qmul(p.D[neck], qinv(Fn)), qinv(eulerQ(mulS(before, 0.4))));
        neckD = v => qmul(qmul(Pn, eulerQ(mulS(v, 0.4))), Fn);
      }
      let eye = p.pos[b], v = before.slice();
      for (let pass = 0; pass < (neckD ? 4 : 1); pass++) {
        const d = unit(sub(point, eye));
        if (!d) break;
        const l = qrot(Pinv, d);
        const aimed = (up && aimWithUp(l, a, up0, qrot(Pinv, up))) || aimYawPitch(l, a, before[2]);
        v = before.map((x, k) => x + wrap180(aimed[k] - x) * weight);
        if (limit) { v[0] = clampNum(v[0], -limit.pitch, limit.pitch); v[1] = clampNum(v[1], -limit.yaw, limit.yaw); }
        if (neckD) eye = add(p.pos[neck], qrot(neckD(v), rig.off[b]));
      }
      written.set(id, v);
      touch(id, 0); touch(id, 1); touch(id, 2);
      return { yaw: v[1], pitch: v[0], roll: v[2] };
    }

    // Assignments of every primitive of the group.
    const assignments = [];
    for (const prim of prims) for (const a of prim.assign || []) if (isObj(a)) assignments.push({ prim, a });
    function applyAssignments() {
      for (const { prim, a } of assignments) {
        if (a.kind === "lookAt") {
          const bone = lookBone(a);
          if (boneIndex(rig, bone) < 0) { notes.add(`LookAt of “${prim.name}”: the character has no bone “${bone}”.`); continue; }
          try { aim(bone, handleWorld(prim), { weight: finite(a.scale) ? a.scale : 1 }); }
          catch (err) { notes.add(`LookAt of “${prim.name}”: ${err.message}.`); }
          continue;
        }
        const def = EXT12.control(a.target), value = primValue(g, prim, f, env.drafts);
        if (!def || def.type === "enum") { notes.add(`An assignment of “${prim.name}” has no usable target.`); continue; }
        if (def.type === "vec3" && a.component !== 0 && a.component !== 1 && a.component !== 2) { notes.add(`An assignment of “${prim.name}” to ${def.label} needs a component.`); continue; }
        const x = Array.isArray(value) ? (a.from === "v" ? value[1] : value[0]) : value;
        write(a.target, a.component, (finite(a.offset) ? a.offset : 0) + (finite(a.scale) ? a.scale : 1) * x, `the assignment of “${prim.name}”`);
      }
    }

    // ---- the script and what it sees ----
    let call = null, storage = null, consoleApi = null, lookAt = null, boneFn = null;
    if (plan.script) {
      const c = compileScript(plan.script);
      res.guarded = c.guarded;
      if (c.error) { res.error = { ...c.error }; return res; }
      const worldPoint = v => { const w = [v[0], v[1], v[2]]; w.x = v[0]; w.y = v[1]; w.z = v[2]; return Object.freeze(w); };
      const readOnly = what => () => { throw new TypeError(`${what} is read-only`); };
      const bones = new Map(), views = new Map(), primOfView = new WeakMap();
      const boneApi = name => {
        let o = bones.get(name);
        if (o) return o;
        const index = boneOf(name), axis = {};
        for (const k of ["x", "y", "z"]) Object.defineProperty(axis, k, { enumerable: true,
          get() { const m = EXT12.boneAxes.axis(name, k, ci); return read(m.id, m.component); },
          set(v) { const m = EXT12.boneAxes.axis(name, k, ci); write(m.id, m.component, v, `$${name}.axis.${k}`); } });
        o = { name, axis: Object.freeze(axis) };
        for (const k of ["yaw", "pitch", "roll"]) Object.defineProperty(o, k, { enumerable: true,
          get() { const m = EXT12.boneAxes.angle(name, k, ci); return read(m.id, m.component); },
          set(v) { const m = EXT12.boneAxes.angle(name, k, ci); write(m.id, m.component, v, `$${name}.${k}`); } });
        Object.defineProperty(o, "world", { enumerable: true, get: () => worldPoint(pose().pos[index]), set: readOnly(`$${name}.world`) });
        bones.set(name, Object.freeze(o));
        return o;
      };
      const primNamed = key => prims.find(q => q.name === key) || prims.find(q => identifier(q.name) === key) || prims.find(q => q.id === key) || null;
      const primView = prim => {
        let o = views.get(prim.id);
        if (o) return o;
        const value = () => primValue(g, prim, f, env.drafts), range = rangeOf(prim), input = `$prim.${identifier(prim.name)}`;
        o = {};
        const define = (k, get) => Object.defineProperty(o, k, { enumerable: true, get, set: readOnly(`${input}.${k} (a primitive is an input: drag it or key it)`) });
        define("name", () => prim.name); define("type", () => prim.type);
        define("value", value);
        define("u", () => { const v = value(); return Array.isArray(v) ? v[0] : v; });
        define("v", () => { const v = value(); return Array.isArray(v) ? v[1] : 0; });
        define("min", () => (prim.type === "plane" ? [range[0][0], range[1][0]] : range[0]));
        define("max", () => (prim.type === "plane" ? [range[0][1], range[1][1]] : range[1]));
        define("world", () => worldPoint(handleWorld(prim)));
        Object.freeze(o);
        views.set(prim.id, o); primOfView.set(o, prim);
        return o;
      };
      const primApi = new Proxy({}, {
        get(t, key) {
          if (typeof key === "symbol") return undefined;
          const q = primNamed(key);
          if (!q) throw new ReferenceError(`$prim.${key}: this group has no primitive named "${key}" (primitives: ${prims.map(x => x.name).join(", ") || "none"})`);
          return primView(q);
        },
        set: readOnly("$prim"),
        has: (t, key) => typeof key === "string" && !!primNamed(key),
        ownKeys: () => [...new Set(prims.map(q => q.name))],
        getOwnPropertyDescriptor(t, key) { const q = typeof key === "string" ? primNamed(key) : null; return q ? { value: primView(q), enumerable: true, configurable: true } : undefined; },
      });
      const pointOf = target => {
        if (vec3(target)) return [target[0], target[1], target[2]];
        if (isObj(target) && primOfView.has(target)) return handleWorld(primOfView.get(target));
        if (isObj(target) && typeof target.name === "string" && bones.get(target.name) === target) return pose().pos[boneOf(target.name)].slice();
        if (isObj(target) && finite(target.x) && finite(target.y) && finite(target.z)) return [target.x, target.y, target.z];
        if (typeof target === "string") {
          const key = target.replace(/^\$(prim\.)?/, ""), q = primNamed(key);
          if (q) return handleWorld(q);
          if (names.includes(key)) return pose().pos[names.indexOf(key)].slice();
          throw new ReferenceError(`lookAt: "${target}" is neither a primitive of this group nor a bone`);
        }
        throw new TypeError('lookAt(bone, target): the target is [x, y, z], a primitive ($prim.Name or "$Name") or a bone');
      };
      lookAt = (boneRef, target, opts) => {
        const name = typeof boneRef === "string" ? boneRef.replace(/^\$/, "") : isObj(boneRef) && bones.get(boneRef.name) === boneRef ? boneRef.name : null;
        if (name === null) throw new TypeError('lookAt(bone, target): the bone is a name such as "head", or $head');
        return aim(name, pointOf(target), isObj(opts) ? opts : {});
      };
      boneFn = name => boneApi(String(name));
      const line = level => (...args) => { if (res.log.length >= LOG_LIMIT) res.dropped++; else res.log.push({ level, frame: f, text: args.map(formatLogValue).join(" ") }); };
      consoleApi = Object.freeze({ log: line("log"), info: line("info"), debug: line("debug"), warn: line("warn"), error: line("error"), clear() { res.log.length = 0; res.dropped = 0; } });
      storage = groupStorage(g.id, env.sandbox || false);
      // Names that are not declared in the script resolve here. Everything else of the page (window,
      // document, fetch, ...) is not reachable by name; this keeps a script from touching the editor
      // by accident. It is not a security boundary: that is what the trust setting is for. Names a
      // script assigns without declaring them live in `vars` for the rest of the pass.
      const vars = Object.create(null);
      const scope = new Proxy(Object.create(null), {
        has: () => true,
        get(t, key) {
          if (typeof key === "symbol") return undefined;
          if (key in vars) return vars[key];
          if (key === "$prim") return primApi;
          if (key[0] === "$") return boneApi(key.slice(1));
          if (GLOBALS.has(key)) return globalThis[key];
          throw new ReferenceError(`${key} is not defined`);
        },
        set(t, key, value) {
          if (typeof key === "string" && key[0] === "$") throw new TypeError(`${key} cannot be assigned; set one of its properties, for example ${key === "$prim" ? "a bone such as $head.yaw" : key + ".yaw"}`);
          vars[key] = value;
          return true;
        },
      });
      call = c.make(scope);
    }

    // ---- the pass ----
    const fps = env.fps, length = env.length;
    let spent = 0, ticks = 0, t0 = 0, s0 = 0;
    // Called by every iteration of a guarded loop; checks the clock every 256 iterations.
    const guard = () => {
      if ((++ticks & 255) === 0 && spent + (now() - t0) - (solveMs - s0) > env.budget) throw new BudgetError(env.budget);
      return true;
    };
    const guardIter = function* (list) {
      if (list === null || list === undefined || typeof list[Symbol.iterator] !== "function") throw new TypeError("the value after `of` cannot be iterated");
      for (const x of list) { guard(); yield x; }
    };
    for (const frame of env.frames) {
      f = frame; written = new Map();
      try {
        applyAssignments();
        if (call) {
          t0 = now(); s0 = solveMs;
          try { call(f, f / fps, fps, length, 1 / fps, lookAt, SCRIPT_MATH.clamp, SCRIPT_MATH.lerp, SCRIPT_MATH.deg, SCRIPT_MATH.rad, boneFn, storage, consoleApi, guard, guardIter); }
          finally { spent += now() - t0 - (solveMs - s0); }
          if (spent > env.budget) throw new BudgetError(env.budget);
        }
      } catch (err) {
        res.error = { ...errorInfo(err), frame: f, budget: err instanceof BudgetError };
        break;
      }
      for (const [id, v] of written) { let list = out.get(id); if (!list) out.set(id, list = []); list[f] = v; }
      res.frames++;
    }
    res.ms = spent; res.solveMs = solveMs; res.notes = [...notes];
    if (res.error) { out.clear(); res.components.clear(); }
    return res;
  }

  // ---- "previous solve": poses of the animation before a group ------------------------------------
  // $bone.world, lookAt and primitives anchored to a bone need solved positions. They come from a
  // solve, on the UI thread, of the project as it is before the group is applied (base, tracks and
  // the groups before it), so they do not depend on what the viewport shows. Poses are kept per
  // signature of that project: dragging or keying a primitive does not solve them again. When the
  // project before a group changes (a commit), the poses of the last solve before that group are
  // taken over on every frame that the change cannot reach (reuseSolve), so a key edit solves only
  // the frames around the changed keys, not the whole clip.
  const worldCache = new Map();                    // signature -> Map(frame -> [{ pos, D }])
  const lastSolve = new Map();                     // group id -> { shape, texts: Map("ci|id" -> text), kept }
  const stats = { solved: 0 };                     // frames solved for the previous solve (for the tests)
  const builtRigs = () => app.rigs.map(r => r.rig);
  // (Channels are edited in place, so the text is taken anew each time.)
  function channelTexts(project) {
    const texts = new Map();
    project.chars.forEach((c, ci) => { for (const id of Object.keys(c.channels || {})) texts.set(`${ci}|${id}`, JSON.stringify(c.channels[id])); });
    return texts;
  }
  // Frames [lo, hi] on which channel `b` can differ from channel `a`. A value between two keys
  // depends on the two keys on each side of the segment (the core's channel evaluation), and the
  // value before the first key and after the last is held.
  function changedSpan(a, b) {
    const ka = a && Array.isArray(a.keys) ? a.keys : [], kb = b && Array.isArray(b.keys) ? b.keys : [];
    if (!ka.length || !kb.length || (a.interp || "") !== (b.interp || "")) return [-Infinity, Infinity];
    const same = (x, y) => x === y || JSON.stringify(x) === JSON.stringify(y);
    let i0 = 0;
    while (i0 < ka.length && i0 < kb.length && same(ka[i0], kb[i0])) i0++;
    let ea = ka.length - 1, eb = kb.length - 1;
    while (ea >= i0 && eb >= i0 && same(ka[ea], kb[eb])) { ea--; eb--; }
    if (ea < i0 && eb < i0) return [-Infinity, Infinity];                 // the same keys: another field changed
    const lo = i0 === 0 ? -Infinity : ka[Math.max(0, i0 - 2)].f;
    const hiOf = (keys, e) => (e >= keys.length - 1 ? Infinity : keys[Math.min(keys.length - 1, e + 2)].f);
    return [lo, Math.max(hiOf(ka, ea), hiOf(kb, eb))];
  }
  // Seeds `kept` with the poses of the last solve before group `reuse.id` on the frames that the
  // changes since then cannot reach. Body Follow reads channels up to about 2 s before and after a
  // frame, so with a follow driver set every changed span is widened by that much.
  function reuseSolve(kept, project, reuse, texts) {
    const prev = lastSolve.get(reuse.id), shape = reuse.shape();
    if (prev && prev.shape === shape && prev.kept !== kept && prev.kept.size) {
      const fps = finite(project.fps) ? project.fps : 60;
      const wide = project.chars.some(c => c.follow && c.follow.driver && c.follow.driver !== "none") ? Math.ceil(2 * fps) + 2 : 0;
      const spans = [];
      let all = false;
      for (const k of new Set([...prev.texts.keys(), ...texts.keys()])) {
        const was = prev.texts.get(k), is = texts.get(k);
        if (was === is) continue;
        const cut = k.indexOf("|"), c = project.chars[+k.slice(0, cut)];
        const [lo, hi] = changedSpan(was === undefined ? null : JSON.parse(was), is === undefined ? null : c && c.channels[k.slice(cut + 1)]);
        if (lo === -Infinity && hi === Infinity) { all = true; break; }
        spans.push([lo - wide, hi + wide]);
      }
      if (!all) for (const [f, pose] of prev.kept) if (!kept.has(f) && !spans.some(([lo, hi]) => f >= lo && f <= hi)) kept.set(f, pose);
    }
    lastSolve.set(reuse.id, { shape, texts, kept });
  }
  function poseSource(project, signature, reuse = null) {
    let state = null, kept = null;
    const local = new Map();
    const source = f => {
      let p = local.get(f);
      if (p) return p;
      if (!kept && signature) {
        const key = signature();
        kept = worldCache.get(key);
        if (kept) worldCache.delete(key); else kept = new Map();
        worldCache.set(key, kept);                                     // most recently used last
        while (worldCache.size > 4) worldCache.delete(worldCache.keys().next().value);
        if (reuse) {
          try { reuseSolve(kept, project, reuse, channelTexts(project)); }
          catch (err) { report("the previous solve could not be reused", err); }
        }
      }
      p = kept && kept.get(f);
      if (!p) {
        // "__compiled" keeps EXT12.compile from compiling this project again (it is compiled data).
        state = state || makeState({ ...project, tracks: [], __compiled: true }, builtRigs());
        p = solveState(state, f, { quality: "full", diag: false }).poses.map(q => ({ pos: q.pos, D: q.D }));
        stats.solved++;
        if (kept) kept.set(f, p);
      }
      local.set(f, p);
      return p;
    };
    source.poses = local;
    return source;
  }

  // ---- compile stage (design 2.3 and 5) ---------------------------------------------------------------
  // Status of every group after its last pass, for the panel and the script windows:
  //   group id -> { state: "ok" | "error", error, log, dropped, notes, ms, solveMs, frames, guarded,
  //                 passes, cached, script, driven: [channel ids], poses, toasted }
  const runtime = new Map();
  // Results of scripted groups by the signature of everything they depend on, the stored keys of the
  // group included. A pass reads the stored keys and does not change them (groupStorage, sandbox), so
  // the motion depends only on the project and what is stored: an edit elsewhere, an undo, a bake or
  // an export gives the motion that is shown. The stored keys change only by the explicit actions:
  // Run (script window, Ctrl+Enter, api.drivers.run), a script set in this page (Ctrl+S,
  // api.drivers.setScript), a preset, and ticking the trust box. Their pass starts from what is
  // stored, writes what it stored at its end, and the motion shown is then the pass from that new
  // state, which every later compile repeats. Clear storage empties the keys without a pass storing.
  const memo = new Map();
  let persistAll = false;                          // the next stage stores the end state of every script (Run)
  let stageOut = new Map();                        // "ci|id" -> values per frame that the last stage set (driven channels)
  const persistGroups = new Set();                 // ... of these groups (a script set here, a preset)
  let pre = null;                                  // what the last stage run started from (for previews)
  let statusTimer = 0;
  const rigIds = new WeakMap();
  let rigSeq = 0;
  const rigId = rig => { if (!rig) return 0; if (!rigIds.has(rig)) rigIds.set(rig, ++rigSeq); return rigIds.get(rig); };

  function noteStatus() {
    if (statusTimer) return;
    statusTimer = setTimeout(() => { statusTimer = 0; EXT12.emit("drivers", "status"); }, 0);
  }
  function record(g, plan, res, fresh) {
    const old = runtime.get(g.id) || { passes: 0 };
    const rt = { state: res.error ? "error" : "ok", error: res.error, log: res.log, dropped: res.dropped, notes: res.notes, ms: res.ms, solveMs: res.solveMs,
      frames: res.frames, guarded: res.guarded, passes: old.passes + (fresh && plan.script ? 1 : 0), cached: !fresh, script: plan.script,
      driven: [...res.outputs.keys()], components: res.components || new Map(), poses: res.poses || old.poses || null, toasted: old.toasted || "", at: Date.now() };
    runtime.set(g.id, rt);
    if (res.error) {
      const sign = `${plan.script.length}:${res.error.message}:${res.error.line}`;
      if (rt.toasted !== sign) {
        rt.toasted = sign;
        const where = res.error.line ? ` at line ${res.error.line}` : "";
        toast(`The script of driver group “${g.name}” ${res.error.budget ? "was stopped" : "failed"}${where}: ${res.error.message}. The group is skipped until the script is corrected.`, "error");
      }
    } else rt.toasted = "";
    noteStatus();
  }

  // Groups in the order of evaluation: wrestler by wrestler (in the order of the wrestlers), in list
  // order within a wrestler. The order of the list across wrestlers does not matter, so a project and
  // its FBX round trip (which lists the groups of each wrestler together) give the same motion.
  function evalOrder(p) {
    const index = new Map(((p && p.chars) || []).map((c, i) => [c.id, i]));
    return driversOf(p).filter(isObj).map((g, i) => ({ g, i, c: index.has(g.char) ? index.get(g.char) : Infinity }))
      .sort((a, b) => a.c - b.c || a.i - b.i).map(x => x.g);
  }

  // An isolated compile (EXT12.compileIsolated: the residual fit of an import) evaluates the groups
  // the same way but keeps nothing: no status, no preview state, no memo, no stored keys.
  function stage(copy, ctx) {
    const source = ctx.source, length = Math.max(0, Math.round(ctx.length)), frames = [], isolated = !!ctx.isolated;
    for (let f = 0; f <= length; f++) frames.push(f);
    if (!isolated) pre = { project: source, chars: copy.chars.map(c => ({ ...c, channels: { ...c.channels }, base: { ...c.base } })), fps: ctx.fps, length };
    let sig = null, shapeText = null;
    const signature = () => (sig === null ? (sig = hash53(JSON.stringify([ctx.fps, length, copy.chars.map(c => [c.id, c.base, c.channels, c.follow, c.priority]),
      source.contacts || null, app.rigs.map(r => rigId(r.rig))]))) : sig);
    // Everything of the signature but the channels: a solve of an earlier project with the same shape
    // can be reused on the frames that the changed channels cannot reach (poseSource).
    const shape = () => (shapeText === null ? (shapeText = JSON.stringify([ctx.fps, length, copy.chars.map(c => [c.id, c.base, c.follow, c.priority]),
      source.contacts || null, app.rigs.map(r => rigId(r.rig))])) : shapeText);
    const persisting = !isolated && persistAll;
    if (!isolated) persistAll = false;
    const seen = new Set(), out = new Map();
    for (const g of evalOrder(source)) {
      seen.add(g.id);
      const plan = planOf(g, source);
      if (!plan.active) { if (!isolated) { runtime.delete(g.id); persistGroups.delete(g.id); } continue; }
      let res = null, fresh = true, key = null;
      try {
        const keyOf = () => `${signature()}|${hash53(JSON.stringify(g))}|${hash53(storageText(g.id))}`;
        // A group with frame ranges (set by Insert) acts on those frames only.
        const own = Array.isArray(g.frames) ? frames.filter(f => EXT12.groupActive(g, f)) : frames;
        let poses = null;
        const env = sandbox => {
          poses = poses || poseSource(copy, isolated ? null : signature, isolated ? null : { id: g.id, shape });
          return { project: source, fps: ctx.fps, length, frames: own, drafts: null, sandbox, budget: PASS_BUDGET_MS, sample: (ci, id, f) => ctx.sample(ci, id, f), pose: poses };
        };
        if (plan.script && !isolated && (persisting || persistGroups.has(g.id))) {
          // An explicit run: the pass from the stored keys stores its end state.
          persistGroups.delete(g.id);
          const box = {}, first = runGroup(g, plan, env(box));
          if (first.error) { res = first; res.poses = poses.poses; }
          else {
            try { box.commit(); }
            catch (err) { toast(`The script of driver group “${g.name}”: ${err.message}.`, "error"); }
          }
        }
        if (!res && plan.script && !isolated) { key = keyOf(); res = memo.get(key) || null; fresh = !res; }
        if (!res) {
          res = runGroup(g, plan, env(true));
          res.poses = poses.poses;
          if (key) { memo.set(key, res); while (memo.size > 8) memo.delete(memo.keys().next().value); }
        }
      } catch (err) {
        report(`the driver group "${g.name}" could not be evaluated`, err);
        res = { outputs: new Map(), error: { message: `${err.name || "Error"}: ${err.message}`, line: null, col: null, frame: null }, log: [], dropped: 0, notes: [], ms: 0, solveMs: 0, frames: 0, guarded: true };
      }
      if (!isolated) record(g, plan, res, fresh);
      // The outputs become ordinary channels with one value per frame; frames the group did not
      // write keep the value the channel had before the group.
      const applied = [];
      for (const [id, list] of res.outputs) {
        const values = frames.map(f => (f in list ? list[f] : ctx.sample(plan.ci, id, f)));
        applied.push([plan.ci, id, values]);
      }
      for (const [ci, id, values] of applied) { ctx.setSamples(ci, id, values, 0); out.set(`${ci}|${id}`, values); }
      if (applied.length && sig !== null) sig = hash53(`${sig}|${JSON.stringify(applied)}`);
    }
    if (isolated) return;
    for (const gid of [...lastSolve.keys()]) if (!seen.has(gid)) lastSolve.delete(gid);
    stageOut = out;
  }

  // The stage is registered only while the current project has a group that drives something. A
  // project without such a group is handed to the solver untouched, exactly as without this
  // extension. The state is brought up to date whenever a project is handed to the solver.
  let registered = false, removeStage = null;
  const wanted = p => driversOf(p).some(g => isObj(g) && planOf(g, p).active);
  function syncStage(project) {
    const want = wanted(project);
    if (want === registered) return false;
    registered = want;
    // addCompileStage and its remover discard the compiled project and hand the current one to
    // the solver again; `registered` is already set, so that inner hand-over does not come back here.
    if (want) removeStage = EXT12.addCompileStage("drivers", stage);
    else { const remove = removeStage; removeStage = null; if (remove) remove(); pre = null; runtime.clear(); noteStatus(); }
    return true;
  }
  const solverSetProject0 = Solver.prototype.setProject;
  Solver.prototype.setProject = function (project, rigs) {
    if (isObj(project) && !project.__compiled && this === app.solver) {
      try {
        // A change of registration has already handed the current project to the solver.
        if (syncStage(project) && project === app.project) return undefined;
      } catch (err) { report("the driver stage could not be registered", err); }
    }
    return solverSetProject0.call(this, project, rigs);
  };
  // Compiles the current project again (after a change of trust, of the storage, or Run). With
  // `rerun` the kept results are dropped, so every script makes a new pass.
  // A rerun is an explicit run: its passes store the end state of every script (see memo).
  function recompile({ rerun = false } = {}) {
    if (rerun) { memo.clear(); persistAll = true; }
    try {
      if (!app.project || !app.solver) return;
      if (!syncStage(app.project) && registered) EXT12.invalidate();
    } finally { persistAll = false; }
    noteStatus();
  }

  // ---- preview while something is dragged -----------------------------------------------------------
  // Uncommitted edits do not change the compiled project: they reach the solver as overrides of the
  // frame on screen. For those solves the groups are evaluated again on that frame, with the dragged
  // primitive values (drafts) and the overrides of the request as the values "before the drivers",
  // and their outputs are appended as further overrides (the solver applies them in order, so they
  // win on channels that a group drives). Assignments are evaluated on the frame alone. A script is
  // replayed from frame 0 to the frame, against a copy of its storage, within LIVE_BUDGET_MS; when
  // that fails the frame keeps the compiled output of the group until the edit is committed.
  function liveOutputs(frame, overrides) {
    const p = app.project;
    if (!pre || pre.project !== p) return [];
    const whole = Number.isInteger(frame) && frame >= 0 && frame <= pre.length;
    const over = new Map(), baseOver = new Map();            // "ci|id" -> value on `frame` / default on every frame
    for (const o of overrides) if (isObj(o) && !o.driver) (o.mode === "base" ? baseOver : over).set(`${o.ci}|${o.id}`, o.v);
    const chars = pre.chars.map((c, ci) => {
      let base = c.base;
      for (const [k, v] of baseOver) { const cut = k.indexOf("|"); if (+k.slice(0, cut) === ci) { if (base === c.base) base = { ...c.base }; base[k.slice(cut + 1)] = v; } }
      return base === c.base ? c : { ...c, base };
    });
    const sample = (ci, id, f) => {
      if (f === frame) { const k = `${ci}|${id}`; if (over.has(k)) return over.get(k); }
      return evalAt(chars[ci], id, f);
    };
    let others = null;                                       // solves of the other frames when none is kept
    const out = [];
    for (const g of evalOrder(p)) {
      if (!isObj(g)) continue;
      const plan = planOf(g, p);
      if (!plan.active || (plan.script && !whole) || !EXT12.groupActive(g, frame)) continue;
      const frames = [];
      if (plan.script) { for (let f = 0; f <= frame; f++) if (EXT12.groupActive(g, f)) frames.push(f); } else frames.push(frame);
      const rt = runtime.get(g.id);
      let state = null;
      const pose = f => {
        const kept = f !== frame && rt && rt.poses ? rt.poses.get(f) : null;
        if (kept) return kept;
        if (f !== frame) { others = others || poseSource({ ...p, chars }, null); return others(f); }
        if (!state) {
          // The frame on screen, with the overrides known so far set as keys on it.
          const edited = chars.map((c, ci) => {
            const cc = { ...c, channels: { ...c.channels } };
            for (const [k, v] of over) {
              const cut = k.indexOf("|"), id = k.slice(cut + 1);
              if (+k.slice(0, cut) !== ci) continue;
              const ch = cc.channels[id];
              cc.channels[id] = { ...(ch || {}), keys: ch ? ch.keys.map(key => ({ ...key })) : [] };
              setKey(cc, id, frame, v);
            }
            return cc;
          });
          state = solveState(makeState({ ...p, chars: edited, tracks: [], __compiled: true }, builtRigs()), frame, { quality: "full", diag: false }).poses.map(q => ({ pos: q.pos, D: q.D }));
        }
        return state;
      };
      let res = null;
      try { res = runGroup(g, plan, { project: p, fps: pre.fps, length: pre.length, frames, drafts, sandbox: true, budget: LIVE_BUDGET_MS, sample, pose }); }
      catch (err) { report(`the preview of driver group "${g.name}" failed`, err); continue; }
      if (res.error) continue;
      for (const [id, list] of res.outputs) {
        if (!(frame in list)) continue;
        over.set(`${plan.ci}|${id}`, list[frame]);
        out.push({ ci: plan.ci, id, v: cloneVal(list[frame]), mode: "key", driver: true });
      }
    }
    return out;
  }
  const solverPost0 = Solver.prototype._post;
  Solver.prototype._post = function (msg) {
    if (registered && isObj(msg) && msg.t === "solve" && this === app.solver && (drafts.size || placeDraft || (msg.overrides && msg.overrides.length))) {
      try {
        const extra = liveOutputs(msg.frame, msg.overrides || []);
        if (extra.length) msg = { ...msg, overrides: (msg.overrides || []).concat(extra) };
      } catch (err) { report("the preview of the drivers failed", err); }
    }
    return solverPost0.call(this, msg);
  };

  // ---- user interface state (not project data, not in the history) ----------------------------------
  //   gid, pid     selected group and primitive
  //   place        Place mode is on for the selected primitive; placeMode "translate" | "rotate"
  //   show         primitives are drawn in the viewport (remembered per browser)
  //   scripts      unsaved text of the script windows: group id -> text
  //   win          group id of the open script window, or null; winRect its position and size
  const ui = { gid: null, pid: null, place: false, placeMode: "translate", show: true, scripts: new Map(), win: null, winRect: null, ref: false };
  function loadUi() {
    try {
      const v = JSON.parse(localStorage.getItem(UI_KEY) || "null");
      if (isObj(v)) { if (typeof v.show === "boolean") ui.show = v.show; if (isObj(v.winRect)) ui.winRect = v.winRect; if (typeof v.ref === "boolean") ui.ref = v.ref; }
    } catch { /* a convenience only: the defaults apply */ }
  }
  function saveUi() {
    try { localStorage.setItem(UI_KEY, JSON.stringify({ show: ui.show, winRect: ui.winRect, ref: ui.ref })); } catch { /* a convenience only */ }
  }
  const selectedGroup = () => (ui.gid ? findGroup(ui.gid) : null);
  const selectedPrim = () => { const g = selectedGroup(); return g && ui.pid ? findPrim(g, ui.pid) : null; };
  // Selects a group and a primitive (either may be null) and tells the panel, viewport and timeline.
  function select(gid, pid = null) {
    const g = gid ? findGroup(gid) : null;
    const prim = g && pid ? findPrim(g, pid) : null;
    const changed = ui.gid !== (g ? g.id : null) || ui.pid !== (prim ? prim.id : null);
    ui.gid = g ? g.id : null; ui.pid = prim ? prim.id : null;
    if (ui.place && !prim) stopPlace();
    if (changed) EXT12.emit("drivers", "select");
    return changed;
  }
  // Keeps the selection valid after undo, redo, Open or a deletion: a group that vanished is
  // replaced by the first group of the selected wrestler, a primitive by nothing.
  function resolveSelection() {
    let g = selectedGroup();
    if (!g) {
      const groups = driversOf(app.project).filter(isObj), mine = groups.filter(x => charIndex(app.project, x.char) === app.sel.ci);
      g = mine[0] || groups[0] || null;
      ui.gid = g ? g.id : null; ui.pid = null;
    }
    if (ui.pid && !findPrim(g, ui.pid)) ui.pid = null;
    if (ui.place && !selectedPrim()) stopPlace();
  }

  // ---- editing (every operation is one undo step) ------------------------------------------------------
  // Runs fn, which changes T.project.drivers, and commits the project with the reason "drivers".
  // A failure is reported to the user; nothing is committed then.
  function edit(fn) {
    let result;
    try { result = fn(); }
    catch (err) { report("an edit failed", err); toast(`The drivers could not be changed: ${err.message}`, "error"); return undefined; }
    if (result !== false) commit("drivers");
    return result;
  }
  const uniqueName = (taken, base) => { const set = new Set(taken); if (!set.has(base)) return base; for (let i = 2; ; i++) if (!set.has(`${base} ${i}`)) return `${base} ${i}`; };
  const numbered = (taken, base) => { const set = new Set(taken); for (let i = 1; ; i++) if (!set.has(`${base} ${i}`)) return `${base} ${i}`; };

  function makeGroup(ci, fields = {}) {
    const c = app.project.chars[ci];
    if (!c) throw new Error(`there is no wrestler ${ci + 1}`);
    const names = driversOf(app.project).filter(g => isObj(g) && g.char === c.id).map(g => g.name);
    return { id: newId("drv"), name: uniqueName(names, fields.name || "Driver group"), enabled: true, char: c.id, script: "", scriptEnabled: true, trusted: false,
      primitives: [], channels: {}, ...fields, ...(fields.name ? { name: uniqueName(names, fields.name) } : {}) };
  }
  // A script given in `fields` is not trusted by this: it is data like a script of an opened file
  // (setScript, the script window, the presets and the trust box are the ways a script becomes trusted).
  function addGroup(ci = app.sel.ci, fields = {}) {
    return edit(() => { const g = makeGroup(ci, fields); groupList().push(g); ui.gid = g.id; ui.pid = null; return g.id; });
  }
  function removeGroup(gid) {
    const g = findGroup(gid);
    if (!g) return false;
    if (ui.win === gid) closeScriptWindow();
    return edit(() => { const list = groupList(); list.splice(list.indexOf(g), 1); if (ui.gid === gid) { ui.gid = null; ui.pid = null; } return true; });
  }
  // A copy with new ids; the keys of its primitives move to the new channel ids. Its storage is not copied.
  // Trust is not changed: it belongs to the text, so the copy runs exactly when the original does.
  function duplicateGroup(gid) {
    const g = findGroup(gid);
    if (!g) return null;
    return edit(() => {
      const copy = clone(g), map = new Map();
      copy.id = newId("drv");
      copy.name = uniqueName(driversOf(app.project).map(x => x.name), `${g.name} copy`);
      copy.primitives = (copy.primitives || []).map(q => { const id = newId("prm"); map.set(q.id, id); return { ...q, id }; });
      copy.channels = Object.fromEntries(Object.entries(copy.channels || {}).map(([id, ch]) => [map.has(id.slice(5)) ? channelId(map.get(id.slice(5))) : id, ch]));
      const list = groupList();
      list.splice(list.indexOf(g) + 1, 0, copy);
      ui.gid = copy.id; ui.pid = null;
      return copy.id;
    });
  }
  // Groups are evaluated in list order; a later group sees the outputs of the earlier ones.
  function moveGroup(gid, dir) {
    const list = groupList(), i = list.findIndex(g => isObj(g) && g.id === gid), j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return false;
    return edit(() => { [list[i], list[j]] = [list[j], list[i]]; return true; });
  }
  // A script set here was written in this page (script window, setScript) and is trusted, unless
  // `trust` is false.
  function setGroup(gid, patch, { trust = true } = {}) {
    const g = findGroup(gid);
    if (!g) return false;
    return edit(() => {
      if (patch.char !== undefined && charIndex(app.project, patch.char) < 0) throw new Error("unknown wrestler");
      Object.assign(g, patch);
      if (patch.script !== undefined && trust) { trustText(g.script); persistGroups.add(g.id); }
      return true;
    });
  }

  // ---- primitives -------------------------------------------------------------------------------------
  // World position and facing of a wrestler on the frame on screen: chest, head and pelvis
  // positions, the horizontal forward direction and its yaw in degrees.
  function bodyFrame(ci) {
    const rig = rigOf(ci), c = app.project.chars[ci];
    if (!rig) throw new Error("the character is not loaded yet");
    const m = rig.map, chest = rig.chest >= 0 ? rig.chest : m.pelvis;
    const posed = !!(app.pose && vp && ci < vp.views.length && app.pose.buf && app.pose.buf.length >= vp.offset(ci) + rig.skel.names.length * 7);
    const at = i => (posed ? vp.bonePos(ci, i) : add(rig.skel.pos[i], evalAt(c, "root.pos", frameNow())));
    const D = posed ? vp.boneD(ci, m.pelvis) : eulerQ([0, evalAt(c, "root.yaw", frameNow()), 0]);
    const f = qrot(D, [0, 0, 1]), h = Math.hypot(f[0], f[2]);
    const fwd = h > 1e-6 ? [f[0] / h, 0, f[2] / h] : [0, 0, 1];
    return { chest: at(chest), head: at(m.head >= 0 ? m.head : chest), pelvis: at(m.pelvis), fwd, yaw: round(Math.atan2(fwd[0], fwd[2]) / DEG, 3), scale: rig.scale || 1 };
  }
  // A new primitive in front of the chest of the group's wrestler, facing it.
  function makePrimitive(g, type, fields = {}) {
    const ci = charIndex(app.project, g.char), b = bodyFrame(ci), t = TYPES[type];
    if (!t) throw new Error(`unknown primitive type "${type}"`);
    const offset = { rotator: 0, slider: 12, plane: -12 }[type];
    const pos = add(add(b.chest, mulS(b.fwd, 45 * b.scale)), [0, offset * b.scale, 0]).map(v => round(v, 2));
    return { id: newId("prm"), name: numbered((g.primitives || []).map(q => q.name), t.label), type, anchor: { pos }, orient: [0, b.yaw, 0],
      size: type === "rotator" ? round(18 * b.scale, 1) : 20, axis: type === "rotator" ? "y" : type === "slider" ? "x" : "z",
      range: clone(t.range), value: type === "plane" ? [0, 0] : 0, assign: [], ...fields };
  }
  function addPrimitive(gid, type, fields = {}) {
    const g = findGroup(gid);
    if (!g) return null;
    return edit(() => { const q = makePrimitive(g, type, fields); g.primitives = g.primitives || []; g.primitives.push(q); ui.gid = g.id; ui.pid = q.id; return q.id; });
  }
  function removePrimitive(gid, pid) {
    const g = findGroup(gid), q = findPrim(g, pid);
    if (!q) return false;
    return edit(() => {
      g.primitives.splice(g.primitives.indexOf(q), 1);
      if (g.channels) delete g.channels[channelId(pid)];
      if (ui.pid === pid) ui.pid = null;
      return true;
    });
  }
  function setPrim(gid, pid, patch) {
    const q = findPrim(findGroup(gid), pid);
    if (!q) return false;
    return edit(() => {
      Object.assign(q, clone(patch));
      if (patch.range !== undefined) q.value = clampValue(q, q.value);
      return true;
    });
  }
  // Current world frame of a primitive as the viewport shows it (bone anchors follow the pose on screen).
  function displayFrame(g, prim) {
    const ci = charIndex(app.project, g.char), rig = rigOf(ci), bi = boneIndex(rig, prim.anchor && prim.anchor.bone);
    const posed = bi >= 0 && app.pose && vp && ci < vp.views.length && app.pose.buf && app.pose.buf.length >= vp.offset(ci) + (bi + 1) * 7;
    return { ...primFrame(g, prim, posed ? vp.bonePos(ci, bi) : null, posed ? vp.boneD(ci, bi) : null), bp: posed ? vp.bonePos(ci, bi) : null, bd: posed ? vp.boneD(ci, bi) : null };
  }
  // Anchor offset and orientation that put a primitive at world position P with world rotation Q,
  // for an anchor on `bone` (or the world). Uses the pose on screen.
  function anchorFor(g, bone, P, Q) {
    const ci = charIndex(app.project, g.char), rig = rigOf(ci), bi = boneIndex(rig, bone);
    const posed = bi >= 0 && app.pose && vp && ci < vp.views.length;
    if (!posed) return { pos: P.map(v => round(v, 3)), orient: quatEuler(Q).map(v => round(v, 3)) };
    const bp = vp.bonePos(ci, bi), bd = vp.boneD(ci, bi), inv = qinv(bd);
    return { pos: qrot(inv, sub(P, bp)).map(v => round(v, 3)), orient: quatEuler(qmul(inv, Q)).map(v => round(v, 3)) };
  }
  // Changes the anchor bone and keeps the primitive where it is on the frame on screen.
  function setAnchorBone(gid, pid, bone) {
    const g = findGroup(gid), q = findPrim(g, pid);
    if (!q) return false;
    const { P, Q } = displayFrame(g, q), a = anchorFor(g, bone, P, Q);
    return edit(() => { q.anchor = { ...(bone ? { bone } : {}), pos: a.pos }; q.orient = a.orient; return true; });
  }

  // ---- values and keys (Auto Key rules of the base editor) ------------------------------------------
  // "key" when Auto Key is on or the frame has a key, "base" (the rest value) when the primitive has
  // no keys at all, null when it is animated and the frame has no key (the edit is refused).
  function keyMode(g, prim) {
    const ch = g.channels && g.channels[channelId(prim.id)];
    return app.autoKey || keyAt(ch, frameNow()) ? "key" : hasKeys(ch) ? null : "base";
  }
  const REFUSED = "This primitive is animated but has no key on this frame. Turn on Auto Key or press K (Drivers tab) to add one.";
  function writeValue(g, prim, v, mode) {
    v = clampValue(prim, v);
    if (mode === "key") { if (!isObj(g.channels)) g.channels = {}; setKey({ channels: g.channels }, channelId(prim.id), frameNow(), v); }
    else prim.value = cloneVal(v);
  }
  // Sets the value of a primitive on the frame on screen, as a drag or the value field does.
  function setPrimValue(gid, pid, v) {
    const g = findGroup(gid), q = findPrim(g, pid);
    if (!q) return false;
    const mode = keyMode(g, q);
    if (!mode) { toast(REFUSED, "warn"); return false; }
    return edit(() => { writeValue(g, q, v, mode); return true; });
  }
  // Adds a key with the current value, or removes the key of this frame (the key button, K).
  function toggleKey(gid, pid) {
    const g = findGroup(gid), q = findPrim(g, pid);
    if (!q) return false;
    const id = channelId(pid), f = frameNow();
    return edit(() => {
      const ch = g.channels && g.channels[id];
      if (keyAt(ch, f)) { ch.keys = ch.keys.filter(k => Math.abs(k.f - f) >= 1e-6); if (!ch.keys.length) delete g.channels[id]; }
      else writeValue(g, q, primValue(g, q, f), "key");
      return true;
    });
  }
  // Keys every primitive of a group on the frame on screen (Shift+K on the Drivers tab).
  function keyGroup(gid) {
    const g = findGroup(gid);
    if (!g || !(g.primitives || []).length) return false;
    return edit(() => { for (const q of g.primitives) writeValue(g, q, primValue(g, q, frameNow()), "key"); return true; });
  }
  // Moves the keys of a group on frame `from` to frame `to` (timeline lane); a key there is replaced.
  function moveGroupKeys(gid, from, to) {
    const g = findGroup(gid);
    if (!g || from === to) return false;
    return edit(() => {
      for (const ch of Object.values(g.channels || {})) {
        const key = ch.keys.find(k => k.f === from);
        if (!key) continue;
        ch.keys = ch.keys.filter(k => k !== key && k.f !== to);
        key.f = to;
        ch.keys.push(key);
        ch.keys.sort((a, b) => a.f - b.f);
      }
      return true;
    });
  }

  // ---- assignments --------------------------------------------------------------------------------------
  function addAssignment(gid, pid, a = {}) {
    const g = findGroup(gid), q = findPrim(g, pid);
    if (!q) return false;
    const ci = charIndex(app.project, g.char), rig = rigOf(ci), head = rig && rig.map.head >= 0 ? rig.skel.names[rig.map.head] : "head";
    const fallback = EXT12.boneAxes.angle(head, "yaw", ci) || { id: "head.rot", component: 1 };
    return edit(() => {
      q.assign = q.assign || [];
      q.assign.push({ target: fallback.id, component: fallback.component, scale: 1, offset: 0, from: q.type === "plane" ? "u" : "value", ...a });
      return true;
    });
  }
  function setAssignment(gid, pid, i, patch) {
    const q = findPrim(findGroup(gid), pid);
    if (!q || !q.assign || !q.assign[i]) return false;
    return edit(() => { Object.assign(q.assign[i], patch); return true; });
  }
  function removeAssignment(gid, pid, i) {
    const q = findPrim(findGroup(gid), pid);
    if (!q || !q.assign || !q.assign[i]) return false;
    return edit(() => { q.assign.splice(i, 1); return true; });
  }
  // A LookAt assignment: `bone` is aimed (yaw and pitch) at the handle of the primitive. It is
  // stored with the rotation channel of the bone as its target, so the sanitiser and the mirror
  // treat it like any other assignment.
  function lookAtAssignment(ci, bone, weight = 1) {
    const m = EXT12.boneAxes.angle(bone, "yaw", ci), def = m && EXT12.control(m.id);
    if (!def || def.type !== "vec3" || def.kind !== "rot" || m.component !== 1 || /\.wrist$/.test(m.id)) throw new Error(`${bone} cannot be aimed: its rotation is not a three-angle channel`);
    return { target: m.id, component: null, scale: weight, offset: 0, from: "value", kind: "lookAt", bone };
  }
  function addLookAt(gid, pid, bone) {
    const g = findGroup(gid), q = findPrim(g, pid);
    if (!q) return false;
    return edit(() => { q.assign = q.assign || []; q.assign.push(lookAtAssignment(charIndex(app.project, g.char), bone)); return true; });
  }
  // Bones the LookAt picker offers: those whose yaw is a three-angle rotation channel and whose aim
  // is exact (aimIsExact).
  function aimableBones(ci) {
    const rig = rigOf(ci), b = EXT12.bones(ci);
    if (!rig) return [];
    return rig.skel.names.filter(n => { try { lookAtAssignment(ci, n); return aimIsExact(ci, n, b); } catch { return false; } });
  }

  // ---- presets ---------------------------------------------------------------------------------------
  // The axis component of fk.<bone>.rot that turns the bone about the world vertical in the rest
  // pose (the twist of a spine bone), with its sign.
  function twistComponent(rig, bi) {
    const u = qrot(qinv(rig.skel.quat[bi]), [0, 1, 0]);
    let c = 0;
    for (let k = 1; k < 3; k++) if (Math.abs(u[k]) > Math.abs(u[c])) c = k;
    return { component: c, sign: Math.sign(u[c]) || 1 };
  }
  const SCRIPT_EXAMPLE = `// Lagged head turn: the head follows the rotator "Turn" with inertia.
// The smoothed angle is cached in localStorage from one frame to the next.
let currentRot = JSON.parse(localStorage['currentRot']);
if (frame === 0 || currentRot === null) currentRot = $prim.Turn.value;   // every pass starts at rest

const follow = clamp(6 * dt, 0, 1);         // share of the remaining angle taken per frame
currentRot = lerp(currentRot, $prim.Turn.value, follow);
$head.yaw = clamp(currentRot, -80, 80);

localStorage['currentRot'] = JSON.stringify(currentRot) || '0';
if (frame % 30 === 0) console.log('frame', frame, 'head yaw', currentRot.toFixed(1));
`;
  const PRESETS = [
    {
      id: "lookat", label: "LookAt (head follows plane puck)",
      note: "A plane in front of the head; the head (and with it the neck) turns and nods towards the puck. Drag the puck, or key it.",
      build(ci) {
        const rig = rigOf(ci), b = bodyFrame(ci), head = rig.skel.names[rig.map.head];
        const g = makeGroup(ci, { name: "LookAt" });
        const target = add(b.head, mulS(b.fwd, 70 * b.scale)).map(v => round(v, 2));
        g.primitives.push({ id: newId("prm"), name: "Look target", type: "plane", anchor: { pos: target }, orient: [0, b.yaw, 0], size: 20, axis: "z",
          range: [[-60, 60], [-45, 45]], value: [0, 0], assign: [lookAtAssignment(ci, head)] });
        return g;
      },
    },
    {
      id: "spine-twist", label: "Coordinated spine twist (rotator drives spine_01..03 yaw with falloff)",
      note: "A rotator around the waist; its angle twists the spine bones, 50 % at the top falling off to 20 % at the bottom, so the chest turns the full angle.",
      build(ci) {
        const rig = rigOf(ci), names = rig.skel.names, spine = rig.map.spine.filter(i => i >= 0);
        if (!spine.length) throw new Error("the character has no spine bones");
        const weights = { 1: [1], 2: [0.4, 0.6], 3: [0.2, 0.3, 0.5] }[spine.length] || spine.map(() => 1 / spine.length);
        const assign = spine.map((bi, k) => { const t = twistComponent(rig, bi); return { target: `fk.${names[bi]}.rot`, component: t.component, scale: round(t.sign * weights[k], 4), offset: 0, from: "value" }; });
        const g = makeGroup(ci, { name: "Spine twist" });
        g.primitives.push({ id: newId("prm"), name: "Twist", type: "rotator", anchor: { bone: names[rig.map.pelvis], pos: [0, round(14 * rig.scale, 2), 0] }, orient: [0, 0, 0],
          size: round(34 * rig.scale, 1), axis: "y", range: [-60, 60], value: 0, assign });
        return g;
      },
    },
    {
      id: "cached-turn", label: "Scripted: lagged head turn (localStorage cache)",
      note: "A rotator around the chest sets where the head should look; the script makes the head follow with inertia and caches the smoothed angle in localStorage.",
      build(ci) {
        const rig = rigOf(ci), names = rig.skel.names, L = Math.max(3, Math.round(app.project.length));
        const g = makeGroup(ci, { name: "Lagged head turn", script: SCRIPT_EXAMPLE });
        const id = newId("prm");
        g.primitives.push({ id, name: "Turn", type: "rotator", anchor: { bone: names[rig.chest >= 0 ? rig.chest : rig.map.pelvis], pos: [0, 0, 0] }, orient: [0, 0, 0],
          size: round(30 * rig.scale, 1), axis: "y", range: [-90, 90], value: 0, assign: [] });
        g.channels[channelId(id)] = { keys: [{ f: 0, v: 0 }, { f: Math.round(L / 3), v: 60 }, { f: Math.round(2 * L / 3), v: -45 }, { f: L, v: 0 }] };
        return g;
      },
    },
  ];
  // Adds a preset group to wrestler ci (one undo step); its script is trusted, it was written here.
  function applyPreset(id, ci = app.sel.ci) {
    const preset = PRESETS.find(x => x.id === id || x.label === id);
    if (!preset) { toast(`There is no driver preset “${id}”.`, "error"); return null; }
    return edit(() => {
      const g = preset.build(ci);
      groupList().push(g);
      trustText(g.script);
      persistGroups.add(g.id);
      ui.gid = g.id; ui.pid = g.primitives.length ? g.primitives[0].id : null;
      toast(`Added the driver group “${g.name}” to ${charName(ci)}.`);
      return g.id;
    });
  }

  // ---- viewport layer -------------------------------------------------------------------------------
  // All primitives live in one THREE.Group directly under vp.scene (the overlay, path and handle
  // groups of the viewport are rebuilt by the core and are no place for them). Every primitive is a
  // small group of meshes in its local frame [a1, a2, axis], placed per pose; fat invisible pick
  // meshes make thin rings and rods easy to grab. Materials ignore depth and tone mapping, so the
  // primitives draw on top of the characters in their true colours.
  let vp = null, tl = null;
  const layer = { group: null, items: new Map(), hover: null, label: null };
  const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
  const Q4 = q => new THREE.Quaternion(q[0], q[1], q[2], q[3]);
  const arr3 = v => [v.x, v.y, v.z];
  function material(color, opacity, order) {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    m.userData.base = opacity; m.userData.order = order;
    return m;
  }
  const PICK = new THREE.MeshBasicMaterial({ visible: false });
  const handleSize = prim => clampNum((prim.size || 20) * 0.12, 1.6, 5);
  // Matrix that maps the x, y, z of a geometry onto the given axes of the primitive frame.
  const basis = (x, y, z) => new THREE.Matrix4().makeBasis(V3(x), V3(y), V3(z));

  // Builds the meshes of one primitive. Returns { root, gid, pid, sig, mats, picks, dial?, knob?, puck? }.
  function buildItem(g, prim, sig) {
    const root = new THREE.Group(), t = TYPES[prim.type], [a1, a2, ax] = FRAMES[prim.axis] || FRAMES.y, hs = handleSize(prim);
    const item = { root, gid: g.id, pid: prim.id, sig, mats: [], picks: [], type: prim.type };
    const mesh = (geo, mat, order, parent = root) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; parent.add(m); if (mat !== PICK) item.mats.push(mat); return m; };
    const pick = (geo, parent = root) => { const m = mesh(geo, PICK, 0, parent); m.userData.drv = item; item.picks.push(m); return m; };
    const color = t.color;
    if (prim.type === "rotator") {
      const r = prim.size || 20, [lo, hi] = rangeOf(prim), B = basis(a1, a2, ax);
      mesh(new THREE.TorusGeometry(r, 0.35, 6, 96).applyMatrix4(B), material(color, 0.55, 31), 31);
      // The range as a thicker arc (from the smaller to the larger end, counter-clockwise about the axis).
      const from = Math.min(lo, hi) * DEG, span = Math.min(2 * Math.PI, Math.abs(hi - lo) * DEG);
      mesh(new THREE.TorusGeometry(r, 0.75, 6, 96, span).applyMatrix4(new THREE.Matrix4().makeRotationZ(from)).applyMatrix4(B), material(color, 0.9, 32), 32);
      mesh(new THREE.BoxGeometry(hs * 0.5, hs * 0.5, hs * 1.6).applyMatrix4(new THREE.Matrix4().makeTranslation(r, 0, 0)).applyMatrix4(B), material(0xffffff, 0.7, 32), 32);   // zero mark
      mesh(new THREE.OctahedronGeometry(hs * 0.55), material(color, 0.9, 33), 33);                                  // centre
      const dial = new THREE.Group();
      root.add(dial);
      mesh(new THREE.CylinderGeometry(0.3, 0.3, r, 6).applyMatrix4(new THREE.Matrix4().makeTranslation(0, r / 2, 0)).applyMatrix4(basis(a2, a1, ax)), material(color, 0.8, 32), 32, dial);
      item.knob = mesh(new THREE.SphereGeometry(hs, 18, 12), material(color, 1, 34), 34, dial);
      item.knob.position.copy(V3(mulS(a1, r)));
      pick(new THREE.TorusGeometry(r, Math.max(3, hs * 1.5), 6, 48).applyMatrix4(B));
      pick(new THREE.SphereGeometry(hs * 2.2, 10, 8), dial).position.copy(V3(mulS(a1, r)));
      item.dial = dial; item.axis = V3(ax);
    } else if (prim.type === "slider") {
      const [lo, hi] = rangeOf(prim), B = basis(a1, ax, a2), mid = (lo + hi) / 2, L = Math.max(0.1, Math.abs(hi - lo));
      mesh(new THREE.CylinderGeometry(0.45, 0.45, L, 8).applyMatrix4(new THREE.Matrix4().makeTranslation(0, mid, 0)).applyMatrix4(B), material(color, 0.85, 31), 31);
      for (const end of [lo, hi]) mesh(new THREE.BoxGeometry(hs * 1.2, hs * 0.35, hs * 1.2).applyMatrix4(new THREE.Matrix4().makeTranslation(0, end, 0)).applyMatrix4(B), material(color, 0.9, 32), 32);
      mesh(new THREE.TorusGeometry(hs * 0.8, 0.25, 6, 24).applyMatrix4(basis(a1, a2, ax)), material(0xffffff, 0.6, 32), 32);   // zero mark
      item.knob = mesh(new THREE.SphereGeometry(hs, 18, 12), material(color, 1, 34), 34);
      pick(new THREE.CylinderGeometry(hs * 1.3, hs * 1.3, L, 8).applyMatrix4(new THREE.Matrix4().makeTranslation(0, mid, 0)).applyMatrix4(B));
      item.knobPick = pick(new THREE.SphereGeometry(hs * 2.2, 10, 8));
      item.axis = V3(ax);
    } else {
      const [[u0, u1], [v0, v1]] = rangeOf(prim), B = basis(a1, a2, ax);
      const quad = new THREE.PlaneGeometry(Math.max(0.1, u1 - u0), Math.max(0.1, v1 - v0)).applyMatrix4(new THREE.Matrix4().makeTranslation((u0 + u1) / 2, (v0 + v1) / 2, 0)).applyMatrix4(B);
      mesh(quad, material(color, 0.1, 30), 30);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(quad), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, toneMapped: false }));
      edges.material.userData.base = 0.85; edges.renderOrder = 31; root.add(edges); item.mats.push(edges.material);
      const cross = new THREE.BufferGeometry().setFromPoints([V3(mulS(a1, u0)), V3(mulS(a1, u1)), V3(mulS(a2, v0)), V3(mulS(a2, v1))]);
      const axes = new THREE.LineSegments(cross, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4, depthTest: false, depthWrite: false, toneMapped: false }));
      axes.material.userData.base = 0.4; axes.renderOrder = 31; root.add(axes); item.mats.push(axes.material);
      item.puck = mesh(new THREE.CylinderGeometry(hs * 1.25, hs * 1.25, 0.9, 24).applyMatrix4(basis(a1, ax, a2)), material(color, 1, 34), 34);
      mesh(new THREE.TorusGeometry(hs * 1.25, 0.3, 6, 24).applyMatrix4(B), material(0xffffff, 0.9, 35), 35, item.puck);
      item.knobPick = pick(new THREE.SphereGeometry(hs * 2.4, 10, 8));
    }
    root.userData.drv = item;
    return item;
  }
  function disposeItem(item) {
    item.root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    for (const m of item.mats) m.dispose();
    item.root.removeFromParent();
  }
  const structureOf = (g, prim) => JSON.stringify([g.id, prim.type, prim.axis, prim.size, rangeOf(prim)]);
  // Brings the meshes in line with the project: new primitives are built, removed ones disposed,
  // changed ones rebuilt; then every primitive is placed (update).
  function syncLayer() {
    if (!layer.group) return;
    const seen = new Set();
    for (const g of driversOf(app.project)) {
      if (!isObj(g)) continue;
      for (const prim of g.primitives || []) {
        if (!isObj(prim) || !TYPES[prim.type]) continue;
        const key = primKey(g.id, prim.id), sig = structureOf(g, prim), old = layer.items.get(key);
        if (seen.has(key)) continue;                     // a repeated id in one group: the first one is used, as findPrim does
        seen.add(key);
        if (old && old.sig === sig) continue;
        if (old) disposeItem(old);
        const item = buildItem(g, prim, sig);
        layer.items.set(key, item);
        layer.group.add(item.root);
      }
    }
    for (const [key, item] of layer.items) if (!seen.has(key)) { disposeItem(item); layer.items.delete(key); if (layer.hover === item) layer.hover = null; }
    updateLayer();
  }
  // Places every primitive for the frame and pose on screen and sets its handle from its value.
  function updateLayer() {
    if (!layer.group) return;
    layer.group.visible = ui.show;
    const f = app.frame, selGroup = ui.gid;
    for (const item of layer.items.values()) {
      const g = findGroup(item.gid), prim = g && findPrim(g, item.pid);
      const ci = g ? charIndex(app.project, g.char) : -1;
      const visible = !!prim && g.enabled !== false && ci >= 0 && !!rigOf(ci);
      item.root.visible = visible;
      if (!visible) continue;
      const fr = displayFrame(g, prim);
      item.root.position.set(fr.P[0], fr.P[1], fr.P[2]);
      item.root.quaternion.copy(Q4(fr.Q));
      const v = primValue(g, prim, f, drafts);
      if (item.dial) item.dial.quaternion.setFromAxisAngle(item.axis, v * DEG);
      else if (item.type === "slider") { item.knob.position.copy(item.axis).multiplyScalar(v); item.knobPick.position.copy(item.knob.position); }
      else { const p = V3(handleLocal(prim, v)); item.puck.position.copy(p); item.knobPick.position.copy(p); }
      // Selected primitive: full colour and a white handle; other groups are dimmed.
      const sel = g.id === ui.gid && prim.id === ui.pid, hover = layer.hover === item || (drag && drag.item === item), dim = selGroup && g.id !== selGroup ? 0.45 : 1;
      for (const m of item.mats) m.opacity = Math.min(1, m.userData.base * dim * (sel || hover ? 1.25 : 1));
      const handle = item.knob || item.puck;
      handle.material.color.set(sel ? 0xffffff : TYPES[item.type].color);
    }
    if (ui.place && placeObj && tc2 && !tc2.dragging) {
      const g = selectedGroup(), prim = selectedPrim();
      if (g && prim) { const fr = displayFrame(g, prim); placeObj.position.set(fr.P[0], fr.P[1], fr.P[2]); placeObj.quaternion.copy(Q4(fr.Q)); placeObj.updateMatrixWorld(true); }
    }
    vp.dirty = true;
  }
  // World position of the handle of a primitive as drawn (for the label, the tests and the drag).
  function handleWorldShown(g, prim, value = primValue(g, prim, app.frame, drafts)) {
    const fr = displayFrame(g, prim);
    return add(fr.P, qrot(fr.Q, handleLocal(prim, value)));
  }
  // Label of the selected, hovered or dragged primitive: its name and value, above its handle.
  function positionLabel() {
    const lab = layer.label;
    if (!lab) return;
    const item = (drag && drag.item) || layer.hover || layer.items.get(primKey(ui.gid, ui.pid));
    const g = item && findGroup(item.gid), prim = g && findPrim(g, item.pid);
    if (!prim || !ui.show || !item.root.visible) { lab.style.display = "none"; return; }
    const p = V3(handleWorldShown(g, prim)).project(vp.activeCam);
    if (p.z >= 1) { lab.style.display = "none"; return; }
    const v = primValue(g, prim, app.frame, drafts), t = TYPES[prim.type];
    lab.textContent = `${prim.name}  ${Array.isArray(v) ? `u ${v[0].toFixed(1)}  v ${v[1].toFixed(1)} cm` : `${v.toFixed(1)}${t.unit === "°" ? "°" : " cm"}`}`;
    lab.style.borderColor = t.css;
    lab.style.display = "block";
    lab.style.left = `${(p.x + 1) / 2 * vp.host.clientWidth}px`;
    lab.style.top = `${(1 - p.y) / 2 * vp.host.clientHeight}px`;
  }

  // ---- picking and dragging ----------------------------------------------------------------------------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function setRay(e) {
    const r = vp.renderer.domElement.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, vp.activeCam);
    return ray.ray;
  }
  function pickItem(e) {
    if (!ui.show || !layer.group) return null;
    setRay(e);
    const picks = [];
    for (const item of layer.items.values()) if (item.root.visible) picks.push(...item.picks);
    const hit = ray.intersectObjects(picks, false)[0];
    return hit ? hit.object.userData.drv : null;
  }
  // Screen position (CSS px, canvas-relative) of a world point.
  function toScreen(p) {
    const v = V3(p).project(vp.activeCam), r = vp.renderer.domElement.getBoundingClientRect();
    return [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height];
  }
  // World length of one screen pixel at a world point.
  function worldPerPixel(p) {
    const cam = vp.activeCam, h = vp.renderer.domElement.getBoundingClientRect().height || 1;
    if (cam.isOrthographicCamera) return (cam.top - cam.bottom) / (cam.zoom || 1) / h;
    const d = cam.position.distanceTo(V3(p));
    return 2 * d * Math.tan(cam.fov * DEG / 2) / h;
  }
  let drag = null;           // { item, g, prim, mode, v0, start, frame, e0, ... }

  // Value of the dragged primitive for pointer event e. The primary method intersects the mouse ray
  // with the plane of the ring or puck, or finds the closest point on the slider axis. When that is
  // ill-conditioned (the ring or plane is seen edge-on, the slider points at the camera) the value
  // follows the mouse movement in screen space along the projected direction of the handle.
  function dragValue(e) {
    const d = drag, prim = d.prim, r = setRay(e), [a1, a2, ax] = (FRAMES[prim.axis] || FRAMES.y).map(a => qrot(d.Q, a));
    const P = V3(d.P), n = V3(ax), dir = r.direction;
    const mouse = [e.clientX - d.e0[0], e.clientY - d.e0[1]];
    const screenAlong = (worldDir, at) => {                   // px per world unit along worldDir at a point
      const s0 = toScreen(at), s1 = toScreen(add(at, worldDir));
      return [s1[0] - s0[0], s1[1] - s0[1]];
    };
    const project = (s, k) => { const l2 = s[0] * s[0] + s[1] * s[1]; return l2 > 1e-6 ? (mouse[0] * s[0] + mouse[1] * s[1]) / l2 * k : -mouse[1] * worldPerPixel(d.P) * k; };
    const fine = e.shiftKey ? 0.25 : 1;
    let v;
    if (prim.type === "rotator") {
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, P), hit = new THREE.Vector3();
      if (Math.abs(dir.dot(n)) > 0.12 && r.intersectPlane(plane, hit)) {
        const q = sub(arr3(hit), d.P), a = Math.atan2(dot(q, a2), dot(q, a1)) / DEG;
        if (d.lastAngle === null) d.lastAngle = a;
        d.turn += wrap180(a - d.lastAngle) * fine; d.lastAngle = a;
        d.screen = false;
      } else {
        // Edge-on: the tangent of the ring at the handle, in screen space (px per degree).
        const ang = d.v0 * DEG, rad = prim.size || 20, tangent = add(mulS(a1, -Math.sin(ang) * rad * DEG), mulS(a2, Math.cos(ang) * rad * DEG));
        if (!d.screen) { d.screen = true; d.screenBase = d.turn; d.e0 = [e.clientX, e.clientY]; mouse[0] = mouse[1] = 0; }
        d.turn = d.screenBase + project(screenAlong(tangent, d.handle), fine);
        d.lastAngle = null;
      }
      v = d.v0 + d.turn;
    } else if (prim.type === "slider") {
      const w = sub(arr3(r.origin), d.P), b = dot(ax, arr3(dir)), den = 1 - b * b;
      if (den > 0.0016) {
        const s = (dot(ax, w) - b * dot(arr3(dir), w)) / den;
        if (d.s0 === null) d.s0 = s;
        v = d.v0 + (s - d.s0) * fine;
      } else {
        if (d.s0 !== "screen") { d.s0 = "screen"; d.e0 = [e.clientX, e.clientY]; d.v0 = d.last !== undefined ? d.last : d.v0; mouse[0] = mouse[1] = 0; }
        v = d.v0 - mouse[1] * worldPerPixel(d.P) * fine;
      }
    } else {
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, P), hit = new THREE.Vector3();
      if (Math.abs(dir.dot(n)) > 0.12 && r.intersectPlane(plane, hit)) {
        const q = sub(arr3(hit), d.P), uv = [dot(q, a1), dot(q, a2)];
        if (!d.uv0) d.uv0 = uv;
        v = [d.v0[0] + (uv[0] - d.uv0[0]) * fine, d.v0[1] + (uv[1] - d.uv0[1]) * fine];
      } else {
        // Edge-on: solve the mouse movement for du, dv from the projected axes (least squares).
        if (d.uv0 !== "screen") { d.uv0 = "screen"; d.e0 = [e.clientX, e.clientY]; d.v0 = d.last || d.v0; mouse[0] = mouse[1] = 0; }
        const s1 = screenAlong(a1, d.handle), s2 = screenAlong(a2, d.handle);
        const A = s1[0] * s1[0] + s1[1] * s1[1], B = s1[0] * s2[0] + s1[1] * s2[1], C = s2[0] * s2[0] + s2[1] * s2[1], det = A * C - B * B;
        const m1 = mouse[0] * s1[0] + mouse[1] * s1[1], m2 = mouse[0] * s2[0] + mouse[1] * s2[1];
        v = det > 1e-6 ? [d.v0[0] + (C * m1 - B * m2) / det * fine, d.v0[1] + (A * m2 - B * m1) / det * fine] : [d.v0[0] + project(s1, fine), d.v0[1] + project(s2, fine)];
      }
    }
    if (e.ctrlKey || e.metaKey) {                                 // Ctrl: snap to the step of the type
      const s = TYPES[prim.type].snap;
      v = Array.isArray(v) ? v.map(x => Math.round(x / s) * s) : Math.round(v / s) * s;
    }
    return clampValue(prim, v);
  }
  function beginDrag(e, item) {
    const g = findGroup(item.gid), prim = g && findPrim(g, item.pid);
    if (!prim) return false;
    select(g.id, prim.id);
    const mode = keyMode(g, prim);
    if (!mode) { toast(REFUSED, "warn"); return true; }               // the press is taken (no orbit), nothing is edited
    const fr = displayFrame(g, prim), v0 = primValue(g, prim, frameNow());
    drag = { item, g, prim, mode, v0: cloneVal(v0), start: cloneVal(v0), frame: frameNow(), P: fr.P, Q: fr.Q, handle: handleWorldShown(g, prim, v0),
      e0: [e.clientX, e.clientY], lastAngle: null, turn: 0, s0: null, uv0: null, screen: false, moved: false, pointer: e.pointerId };
    dragValue(e);                                                      // the press is the reference of the movement
    try { vp.renderer.domElement.setPointerCapture(e.pointerId); } catch { /* the pointer may be gone */ }
    vp.renderer.domElement.style.cursor = "grabbing";
    updateLayer();
    return true;
  }
  function moveDrag(e) {
    const v = dragValue(e);
    drag.last = v;
    if (!drag.moved && JSON.stringify(v) === JSON.stringify(drag.start)) return;
    drag.moved = true;
    drafts.set(primKey(drag.g.id, drag.prim.id), { v, f: drag.frame, mode: drag.mode });
    updateLayer();
    requestPose("draft");
  }
  // Release: one undo step with the key (or the rest value) of the dragged primitive.
  function endDrag(cancel = false) {
    const d = drag;
    drag = null;
    if (!d) return;
    try { vp.renderer.domElement.releasePointerCapture(d.pointer); } catch { /* already released */ }
    vp.renderer.domElement.style.cursor = "";
    const draft = drafts.get(primKey(d.g.id, d.prim.id));
    drafts.delete(primKey(d.g.id, d.prim.id));
    const g = findGroup(d.g.id), prim = g && findPrim(g, d.prim.id);
    if (!cancel && draft && prim && JSON.stringify(draft.v) !== JSON.stringify(d.start)) edit(() => { writeValue(g, prim, draft.v, d.mode); return true; });
    else { updateLayer(); requestPose("full"); }
  }

  function bindViewport() {
    const cv = vp.renderer.domElement;
    // Capture phase: runs before OrbitControls, the gizmo and the click-to-select detector of the
    // viewport, which therefore never see a press on a primitive.
    cv.addEventListener("pointerdown", e => {
      if (e.button !== 0 || drag) return;
      if (vp.tc.enabled !== false && vp.tc.object && vp.tc.axis !== null) return;     // the control gizmo has priority
      if (tc2 && ui.place && tc2.axis !== null) { placePress = true; return; }      // and so has the place gizmo
      const item = pickItem(e);
      if (!item) return;
      e.stopImmediatePropagation(); e.preventDefault();
      if (ui.place) {                                                                // Place mode: a click picks the primitive to place
        const g = findGroup(item.gid);
        if (g) { select(g.id, item.pid); startPlace(); }
        return;
      }
      try { beginDrag(e, item); }
      catch (err) { drag = null; report("a primitive drag could not start", err); toast(`The primitive could not be dragged: ${err.message}`, "error"); }
    }, true);
    cv.addEventListener("pointermove", e => {
      if (drag) {
        e.stopImmediatePropagation();
        try { moveDrag(e); } catch (err) { report("a primitive drag failed", err); endDrag(true); toast(`The drag was cancelled: ${err.message}`, "error"); }
        return;
      }
      if (e.buttons) return;
      const item = pickItem(e);
      if (item !== layer.hover) { layer.hover = item; updateLayer(); }
      if (item) cv.style.cursor = ui.place ? "pointer" : "grab";
      else if (cv.style.cursor === "grab" || cv.style.cursor === "pointer") cv.style.cursor = "";
    }, true);
    const up = e => { if (!drag) return; e.stopImmediatePropagation(); endDrag(e.type === "pointercancel"); };
    cv.addEventListener("pointerup", up, true);
    cv.addEventListener("pointercancel", up, true);
    cv.addEventListener("pointerleave", () => { if (layer.hover && !drag) { layer.hover = null; updateLayer(); } });
  }

  // ---- Place mode: a second TransformControls moves and turns the selected primitive ----------------------
  // The control gizmo of the viewport is switched off while Place mode is on, so the two never
  // compete for a press. The place gizmo follows the camera of the viewport (setView is wrapped).
  // One gizmo drag is one undo step; Esc during the drag puts the primitive back.
  let tc2 = null, tc2Helper = null, placeObj = null, placeCancel = false;
  let placePress = false;              // a press on the place gizmo: the click-to-select of the viewport ignores it
  function ensurePlaceGizmo() {
    if (tc2) return tc2;
    const TransformControls = vp.tc.constructor;
    tc2 = new TransformControls(vp.activeCam, vp.renderer.domElement);
    tc2.setSize(0.8);
    placeObj = new THREE.Object3D();
    placeObj.name = "drivers-place-target";
    vp.scene.add(placeObj);
    tc2Helper = typeof tc2.getHelper === "function" ? tc2.getHelper() : tc2;
    tc2Helper.name = "drivers-place-gizmo";
    vp.scene.add(tc2Helper);
    tc2.addEventListener("change", () => { vp.dirty = true; });
    tc2.addEventListener("dragging-changed", e => {
      vp.orbit.enabled = !e.value;
      if (e.value) placeCancel = false;
      else placeEnd();
    });
    tc2.addEventListener("objectChange", placeMove);
    return tc2;
  }
  function placeMove() {
    const g = selectedGroup(), prim = selectedPrim();
    if (!g || !prim || placeCancel) return;
    placeObj.updateMatrixWorld(true);
    const a = anchorFor(g, prim.anchor && prim.anchor.bone, arr3(placeObj.position), [placeObj.quaternion.x, placeObj.quaternion.y, placeObj.quaternion.z, placeObj.quaternion.w]);
    placeDraft = { gid: g.id, pid: prim.id, pos: a.pos, orient: a.orient };
    updateLayer();
    refreshPlaceFields();
    if (registered) requestPose("draft");
  }
  function placeEnd() {
    const d = placeDraft, g = d && findGroup(d.gid), prim = g && findPrim(g, d.pid);
    placeDraft = null;
    if (!placeCancel && prim && (JSON.stringify(d.pos) !== JSON.stringify(prim.anchor.pos) || JSON.stringify(d.orient) !== JSON.stringify(prim.orient)))
      edit(() => { prim.anchor = { ...prim.anchor, pos: d.pos }; prim.orient = d.orient; return true; });
    else { updateLayer(); requestPose("full"); }
    placeCancel = false;
  }
  function setPlaceMode(mode) {
    ui.placeMode = mode === "rotate" ? "rotate" : "translate";
    if (tc2) { tc2.setMode(ui.placeMode); tc2.setSpace(ui.placeMode === "rotate" ? "local" : "world"); }
    EXT12.emit("drivers", "place");
  }
  function startPlace() {
    const prim = selectedPrim();
    if (!prim) { toast("Select a primitive to place it.", "warn"); return false; }
    ensurePlaceGizmo();
    ui.place = true;
    tc2.camera = vp.activeCam;
    setPlaceMode(ui.placeMode);
    vp.tc.enabled = false;
    vp.tcHelper.visible = false;
    tc2.attach(placeObj);
    updateLayer();
    EXT12.emit("drivers", "place");
    return true;
  }
  function stopPlace() {
    if (!ui.place) return;
    ui.place = false;
    if (tc2) { if (tc2.dragging) placeCancel = true; tc2.detach(); }
    placeDraft = null;
    vp.tc.enabled = true;
    vp.attachGizmo();
    updateLayer();
    EXT12.emit("drivers", "place");
  }
  const togglePlace = () => (ui.place ? (stopPlace(), false) : startPlace());
  // Esc while the place gizmo is dragged: the primitive goes back, the rest of the drag is ignored.
  function cancelPlaceDrag() {
    if (!tc2 || !tc2.dragging) return false;
    placeCancel = true;
    placeDraft = null;
    updateLayer();
    requestPose("full");
    return true;
  }

  // ---- timeline lane "drivers" --------------------------------------------------------------------
  // One row per driver group that has keys, plus the selected group, after the rows of its wrestler
  // (hidden while the wrestler is collapsed and on the Contacts tab). A diamond marks every frame
  // with a key of a primitive of the group; it is filled where the selected primitive has a key.
  //   click a diamond      go to its frame and select the group
  //   drag a diamond       move the keys of that frame (one undo step; a key on the target is replaced)
  //   double-click a row   key every primitive of the group on that frame
  //   click the label      select the group and show the Drivers tab
  const groupKeyFrames = g => {
    const set = new Set();
    for (const ch of Object.values(isObj(g.channels) ? g.channels : {})) if (hasKeys(ch)) for (const k of ch.keys) set.add(k.f);
    return [...set].sort((a, b) => a - b);
  };
  const primKeyFrames = (g, pid) => { const ch = g.channels && g.channels[channelId(pid)]; return new Set(hasKeys(ch) ? ch.keys.map(k => k.f) : []); };
  let laneDrag = null;                                    // { gid, f, x0, df }
  const laneHit = h => { let best = null, d = 7; for (const f of h.row.frames) { const dx = Math.abs(h.tl.x(f) - h.x); if (dx < d) { d = dx; best = f; } } return best; };
  // The lane is registered only while the project has driver groups, so a project without drivers
  // shows the timeline (and the lane list of EXT12.timelineLanes) exactly as without this extension.
  let laneOn = false;
  function syncLane() {
    const want = driversOf(app.project).some(isObj);
    if (want === laneOn) return;
    laneOn = want;
    if (want) EXT12.timelineLanes.add(LANE); else { laneDrag = null; EXT12.timelineLanes.remove(LANE.id); }
  }
  const LANE = {
    id: "drivers", order: 10,
    rows(t) {
      const rows = [];
      if (app.tab === "contacts") return rows;
      for (const g of driversOf(app.project)) {
        if (!isObj(g)) continue;
        const ci = charIndex(app.project, g.char), c = app.project.chars[ci];
        if (!c || t.collapsed.has(c.id)) continue;
        const frames = groupKeyFrames(g);
        if (!frames.length && g.id !== ui.gid) continue;
        rows.push({ at: ci, key: `drivers:${g.id}`, label: `Drivers: ${g.name}`, icon: "curve", ci, gid: g.id, frames, selected: g.id === ui.gid });
      }
      return rows;
    },
    draw(g, row, geom) {
      const grp = findGroup(row.gid);
      if (!grp) return;
      const color = TYPES.rotator.css, fr = row.frames, sel = ui.pid && grp.id === ui.gid ? primKeyFrames(grp, ui.pid) : null;
      if (grp.enabled === false) g.globalAlpha = 0.45;
      if (fr.length > 1) { g.fillStyle = color + "40"; g.fillRect(geom.x(fr[0]), geom.mid - 3, geom.x(fr[fr.length - 1]) - geom.x(fr[0]), 6); }
      for (const f of fr) {
        const moving = laneDrag && laneDrag.gid === row.gid && laneDrag.f === f, x = geom.x(moving ? f + laneDrag.df : f);
        g.beginPath(); g.moveTo(x, geom.mid - 5.5); g.lineTo(x + 5.5, geom.mid); g.lineTo(x, geom.mid + 5.5); g.lineTo(x - 5.5, geom.mid); g.closePath();
        g.fillStyle = moving ? "#ffffff" : sel && sel.has(f) ? color : "#14171c"; g.fill();
        g.strokeStyle = moving ? "#22d3ee" : color; g.lineWidth = 1.5; g.stroke();
      }
      g.globalAlpha = 1;
    },
    cursor: (e, h) => (h.inLabel ? "pointer" : laneHit(h) !== null ? "pointer" : null),
    down(e, h) {
      if (e.button !== 0) return false;
      if (h.inLabel) { select(h.row.gid, ui.gid === h.row.gid ? ui.pid : null); if (app.tab !== "drivers") core.ku("drivers"); h.tl.draw(); return true; }
      const f = laneHit(h);
      if (f === null) return false;                       // the base timeline scrubs
      laneDrag = { gid: h.row.gid, f, x0: h.x, df: 0 };
      return true;
    },
    move(e, h) {
      const df = Math.round((h.x - laneDrag.x0) / h.tl.ppf);
      if (df !== laneDrag.df) { laneDrag.df = df; h.tl.draw(); }
    },
    up(e, h) {
      const d = laneDrag;
      laneDrag = null;
      if (!d) return;
      const to = Math.max(0, Math.min(app.project.length, d.f + d.df));
      select(d.gid, ui.gid === d.gid ? ui.pid : null);
      if (to !== d.f) moveGroupKeys(d.gid, d.f, to); else { setFrame(d.f); h.tl.draw(); }
    },
    cancel(e, h) { laneDrag = null; h.tl.draw(); },
    dblclick(e, h) {
      if (h.inLabel) return false;
      const f = Math.max(0, Math.min(app.project.length, h.frame));
      select(h.row.gid, ui.gid === h.row.gid ? ui.pid : null);
      setFrame(f);
      keyGroup(h.row.gid);
      return true;
    },
  };

  // ---- panel (tab 9 "Drivers") ------------------------------------------------------------------------
  // Rebuilt after every change of the drivers, of the selection and of the script status. A rebuild
  // waits while a text field of the panel has the focus (it would take the field away mid-typing)
  // and while the tab is hidden. Values that change with the frame are refreshed in place.
  let panelEl = null, bodyEl = null, headHint = null, eyeBtn = null, panelDirty = false, renderTimer = 0;
  const refreshers = [];
  let placeFields = null;                                  // { pos, orient } fields of the primitive on screen
  const typingIn = node => !!node && /^(INPUT|TEXTAREA)$/.test(node.tagName) && node.type !== "checkbox";
  const editingInPanel = () => { const a = document.activeElement; return !!panelEl && panelEl.contains(a) && typingIn(a); };
  function schedulePanel() {
    if (renderTimer) return;
    renderTimer = setTimeout(() => { renderTimer = 0; renderPanel(); }, 0);
  }
  function refreshValues() {
    for (const fn of refreshers) { try { fn(); } catch (err) { report("a panel value could not be refreshed", err); } }
  }
  function refreshPlaceFields() {
    const g = selectedGroup(), q = selectedPrim();
    if (!placeFields || !g || !q) return;
    const geo = primGeom(g, q);
    placeFields.pos.forEach((f, k) => f.set(geo.pos[k]));
    placeFields.orient.forEach((f, k) => f.set(geo.orient[k]));
  }
  const formatValue = (q, v) => (q.type === "plane" ? `u ${(+v[0]).toFixed(1)} · v ${(+v[1]).toFixed(1)}` : `${(+v).toFixed(1)}${q.type === "rotator" ? "°" : " cm"}`);

  function buildPanel(panel) {
    panelEl = panel;
    panel.classList.add("drv-panel");
    eyeBtn = btn("", () => setShow(!ui.show), { icon: "eye", cls: "icononly", title: "Show the primitives in the viewport" });
    headHint = el("span.hint.drv-head-hint");
    panel.append(el("div.insp-head", null, icon("rotate", 15), el("b", null, "Drivers"), headHint, el("span.drv-grow"), eyeBtn));
    bodyEl = el("div.insp-body.drv-body");
    panel.append(bodyEl);
    panel.addEventListener("focusout", () => setTimeout(() => { if (panelDirty && !editingInPanel()) renderPanel(); }, 0));
    renderPanel(true);
  }
  function renderPanel(force = false) {
    if (!bodyEl) return;
    if (!force && (app.tab !== "drivers" || editingInPanel())) { panelDirty = true; return; }
    panelDirty = false;
    const keepScroll = bodyEl.scrollTop;
    refreshers.length = 0; placeFields = null;
    clearEl(bodyEl);
    eyeBtn.classList.toggle("on", ui.show);
    try {
      resolveSelection();
      const groups = driversOf(app.project).filter(isObj), scripted = groups.filter(g => hasCode(g.script));
      headHint.textContent = groups.length ? plural(groups.length, "group") : "";
      if (scripted.length) bodyEl.append(trustBox(scripted));
      bodyEl.append(groupsSection(groups));
      const g = selectedGroup(), q = selectedPrim();
      if (g) {
        bodyEl.append(groupSection(g));
        if (q) bodyEl.append(primSection(g, q), assignSection(g, q));
        bodyEl.append(scriptSection(g));
      } else bodyEl.append(el("div.note", null, "A driver group belongs to one wrestler. It holds primitives that are dragged in the viewport (rotator, slider, plane), assignments that let them drive bones, and an optional script. Add a group, or start from a preset."));
    } catch (err) {
      report("the Drivers panel could not be built", err);
      bodyEl.append(el("div.note.warn", null, `The Drivers panel could not be built: ${err.message}`));
    }
    refreshValues();
    bodyEl.scrollTop = keepScroll;
  }

  // "Trust scripts in this project": ticked when every script of the project may run.
  function trustBox(scripted) {
    const untrusted = scripted.filter(g => !isTrusted(g.script));
    const box = el("input", { type: "checkbox", checked: untrusted.length === 0, onchange: () => setProjectTrust(box.checked) });
    return el("div.drv-trust" + (untrusted.length ? ".warn" : ""), null,
      el("label.check", { title: "Trust is kept for this tab, also across a reload; it is not saved with the project" }, box, el("span", null, "Trust scripts in this project")),
      el("div.note" + (untrusted.length ? ".warn" : ""), null, untrusted.length
        ? `${plural(untrusted.length, "script")} came with the project, a clip or another tab and ${untrusted.length === 1 ? "does" : "do"} not run. Read ${untrusted.length === 1 ? "it" : "them"} (Edit script…), then tick the box.`
        : `${scripted.length === 1 ? "The script of this project runs" : `All ${scripted.length} scripts of this project run`}. Trust is not saved with the project.`));
  }
  // Ticking trusts the scripts of the project and the other texts of them that the undo history holds.
  function setProjectTrust(on) {
    const groups = driversOf(app.project).filter(g => isObj(g) && hasCode(g.script));
    for (const g of groups) { const fp = fingerprint(g.script); if (on) trusted.add(fp); else trusted.delete(fp); }
    if (on) for (const text of historyScripts()) trusted.add(fingerprint(text));
    if (!on) trustAll = false;
    saveTrust();
    recompile({ rerun: on });
    EXT12.emit("drivers", "trust");
    toast(on ? (groups.length === 1 ? "The script of this project now runs." : `The ${groups.length} scripts of this project now run.`) : groups.length === 1 ? "The script of this project no longer runs." : "The scripts of this project no longer run.");
  }

  // GROUPS: the groups of every wrestler, with Add group and the presets.
  function groupsSection(groups) {
    const rows = [];
    app.project.chars.forEach((c, ci) => {
      const mine = groups.filter(g => g.char === c.id);
      rows.push(el("div.lib-title.drv-char", null, el("span.dot", { style: { background: c.color } }), el("span", null, charName(ci)),
        el("span.drv-count", null, mine.length ? plural(mine.length, "group") : "no groups")));
      if (mine.length) rows.push(el("div.drv-list", null, mine.map(groupItem)));
      const presets = selectBox([["", "Add preset…"], ...PRESETS.map(x => [x.id, x.label])], "", v => { if (v) applyPreset(v, ci); presets.value = ""; },
        { title: `Adds a ready-made driver group to ${charName(ci)} (one undo step)` });
      presets.classList.add("drv-presets");
      presets.dataset.ci = String(ci);
      rows.push(el("div.btnrow.drv-addrow", null, btn("Group", () => addGroup(ci), { icon: "plus", cls: "mini", title: `Add an empty driver group to ${charName(ci)}` }), el("div.grow", null, presets)));
      if (!rigOf(ci)) rows.push(el("div.note.warn", null, "The character of this wrestler is not loaded yet; its groups do not run."));
    });
    const lost = groups.filter(g => charIndex(app.project, g.char) < 0);
    if (lost.length) rows.push(el("div.note.warn", null, `${plural(lost.length, "group")} belong${lost.length === 1 ? "s" : ""} to no wrestler of this project and ${lost.length === 1 ? "does" : "do"} not run:`), el("div.drv-list", null, lost.map(groupItem)));
    return section("GROUPS", rows);
  }
  const scriptBadge = g => {
    const st = scriptStatus(g);
    return el(`span.tag.drv-js.${st.state}`, { title: st.text }, "JS");
  };
  function groupItem(g) {
    const n = (g.primitives || []).length;
    return el("div.drv-item.drv-gitem" + (g.id === ui.gid ? ".sel" : "") + (g.enabled === false ? ".off" : ""), {
      "data-gid": g.id, title: g.name,
      onclick: e => { if (!e.target.closest("button,input,select")) select(g.id, g.id === ui.gid ? ui.pid : null); },
    },
    toggleBox(g.enabled !== false, v => setGroup(g.id, { enabled: v }), "Switch the group on or off"),
    el("span.drv-name", null, g.name),
    el("span.tag", { title: plural(n, "primitive") }, String(n)),
    hasCode(g.script) ? scriptBadge(g) : null,
    el("button.btn.icononly.drv-mv", { title: "Move up (groups run in list order)", onclick: () => moveGroup(g.id, -1) }, "↑"),
    el("button.btn.icononly.drv-mv", { title: "Move down", onclick: () => moveGroup(g.id, 1) }, "↓"),
    btn("", () => duplicateGroup(g.id), { icon: "copy", cls: "icononly", title: "Duplicate the group" }),
    btn("", () => removeGroup(g.id), { icon: "trash", cls: "icononly", title: "Delete the group (Ctrl+Z restores it)" }));
  }

  // A row with a label and controls.
  const row = (label, ...controls) => el("div.row", null, el("label", { title: label }, label), ...controls);
  // Three number fields; `get` reads the current value when one of them is committed.
  function vecRow(label, get, opts, set) {
    const fields = [0, 1, 2].map(k => numField({ value: get()[k], step: opts.step, unit: opts.unit, axis: opts.axes ? opts.axes[k] : "XYZ"[k], axisCls: "a" + k,
      onCommit: v => { const out = get().slice(); out[k] = v; set(out); } }));
    return { row: el("div.row.vec", null, el("label", { title: label }, label), el("div.vecf", null, fields)), fields };
  }
  const textField = (value, commitFn, title) => {
    const f = el("input.text.drv-text", { value, title, spellcheck: false, onchange: () => { const v = f.value.trim(); if (v && v !== value) commitFn(v); else f.value = value; } });
    f.addEventListener("keydown", e => { if (e.key === "Enter") f.blur(); else if (e.key === "Escape") { f.value = value; f.blur(); } });
    return f;
  };

  // GROUP: name, wrestler, primitives.
  function groupSection(g) {
    const rows = [
      row("Name", textField(g.name, v => setGroup(g.id, { name: v }), "Name of the group")),
      row("Wrestler", selectBox(app.project.chars.map((c, ci) => [c.id, charName(ci)]), g.char, v => setGroup(g.id, { char: v }), { title: "The wrestler this group drives" })),
    ];
    // Frame ranges (set by Insert: the groups of an inserted clip act on its frames, the groups of
    // the timeline not on them).
    if (Array.isArray(g.frames)) rows.push(el("div.row", null, el("label", null, "Frames"),
      el("span.grow.hint", { title: "Set by Insert: the group acts on these frames only" }, g.frames.length ? g.frames.map(([a, b]) => (b === null ? `${a}–end` : a === b ? `${a}` : `${a}–${b}`)).join(", ") : "none"),
      btn("All", () => setGroup(g.id, { frames: undefined }, { trust: false }), { cls: "mini", title: "Let the group act on every frame" })));
    rows.push(el("div.lib-title", null, "PRIMITIVES"));
    const prims = (g.primitives || []).filter(isObj);
    if (prims.length) rows.push(el("div.drv-list", null, prims.map(q => primItem(g, q))));
    else rows.push(el("div.note", null, "No primitives yet. A primitive is a handle in the viewport whose value can be keyed and drives bones."));
    rows.push(el("div.btnrow", null, ["rotator", "slider", "plane"].map(type => btn(TYPES[type].label, () => addPrimitive(g.id, type), { icon: "plus", cls: "mini", title: `Add a ${type} in front of the chest of ${charName(charIndex(app.project, g.char))}` })),
      el("span.grow"), btn("Key all", () => keyGroup(g.id), { icon: "key", cls: "mini", title: "Key every primitive of the group on this frame (Shift+K)" })));
    rows.push(el("div.hint.drv-hint", { title: "Drag a primitive in the viewport · K keys it · Shift+K keys the group · P places it · Ctrl snaps · Shift is fine" },
      "Drag in the viewport · K key · Shift+K key all · P place · Ctrl snap"));
    return section(`GROUP · ${g.name}`, rows);
  }
  function keyButton(g, q) {
    const kb = el("button.keybtn.drv-key", { title: "Key this primitive on this frame, or remove its key (K)", onclick: e => { e.stopPropagation(); select(g.id, q.id); toggleKey(g.id, q.id); } }, icon("key", 14));
    refreshers.push(() => {
      const ch = g.channels && g.channels[channelId(q.id)], on = !!keyAt(ch, frameNow());
      kb.classList.toggle("on", on); kb.classList.toggle("anim", !on && hasKeys(ch));
    });
    return kb;
  }
  function primItem(g, q) {
    const t = TYPES[q.type] || TYPES.rotator, val = el("span.drv-val");
    refreshers.push(() => { val.textContent = formatValue(q, primValue(g, q, app.frame, drafts)); });
    return el("div.drv-item.drv-pitem" + (q.id === ui.pid ? ".sel" : ""), { "data-pid": q.id, onclick: e => { if (!e.target.closest("button,input,select")) select(g.id, q.id); } },
      el("span.drv-type", { style: { background: t.css } }, t.tag),
      el("span.drv-name", { title: q.name }, q.name),
      val, keyButton(g, q),
      btn("", () => removePrimitive(g.id, q.id), { icon: "trash", cls: "icononly", title: "Delete the primitive and its keys" }));
  }

  // PRIMITIVE: value, range, axis, anchor, placement.
  function primSection(g, q) {
    const t = TYPES[q.type], ci = charIndex(app.project, g.char), rig = rigOf(ci), unit = t.unit === "°" ? "°" : "cm";
    const vstep = q.type === "rotator" ? 0.5 : t.step;          // value fields show tenths
    const rows = [row("Name", textField(q.name, v => setPrim(g.id, q.id, { name: v }), "Name; a script reads it as $prim.<name>"))];
    // value on this frame (keyed by the Auto Key rules)
    if (q.type === "plane") {
      const cur = () => primValue(g, q, frameNow());
      const fu = numField({ value: cur()[0], step: t.step, unit, axis: "u", axisCls: "a0", onCommit: v => setPrimValue(g.id, q.id, [v, cur()[1]]) });
      const fv = numField({ value: cur()[1], step: t.step, unit, axis: "v", axisCls: "a1", onCommit: v => setPrimValue(g.id, q.id, [cur()[0], v]) });
      refreshers.push(() => { const v = primValue(g, q, app.frame, drafts); fu.set(v[0]); fv.set(v[1]); });
      rows.push(el("div.row.vec", null, el("label", null, "Value"), el("div.vecf.drv-vec2", null, fu, fv), keyButton(g, q)));
    } else {
      const [lo, hi] = rangeOf(q), f = numField({ value: primValue(g, q, frameNow()), step: vstep, unit, min: Math.min(lo, hi), max: Math.max(lo, hi), width: 86, onCommit: v => setPrimValue(g.id, q.id, v) });
      refreshers.push(() => f.set(primValue(g, q, app.frame, drafts)));
      rows.push(row("Value", f, el("span.grow"), keyButton(g, q)));
    }
    // rest value (used when the primitive has no keys)
    if (q.type === "plane") {
      const rest = () => (pair(q.value) ? q.value : [0, 0]);
      rows.push(el("div.row.vec", null, el("label", { title: "Value without keys" }, "Rest value"), el("div.vecf.drv-vec2", null,
        numField({ value: rest()[0], step: t.step, unit, axis: "u", axisCls: "a0", onCommit: v => setPrim(g.id, q.id, { value: clampValue(q, [v, rest()[1]]) }) }),
        numField({ value: rest()[1], step: t.step, unit, axis: "v", axisCls: "a1", onCommit: v => setPrim(g.id, q.id, { value: clampValue(q, [rest()[0], v]) }) }))));
      const r = rangeOf(q), rng = () => clone(rangeOf(q));
      rows.push(el("div.row.vec", null, el("label", null, "Range u"), el("div.vecf.drv-vec2", null,
        numField({ value: r[0][0], step: t.step, unit, axis: "min", axisCls: "n", onCommit: v => { const x = rng(); x[0][0] = v; setPrim(g.id, q.id, { range: x }); } }),
        numField({ value: r[0][1], step: t.step, unit, axis: "max", axisCls: "n", onCommit: v => { const x = rng(); x[0][1] = v; setPrim(g.id, q.id, { range: x }); } }))));
      rows.push(el("div.row.vec", null, el("label", null, "Range v"), el("div.vecf.drv-vec2", null,
        numField({ value: r[1][0], step: t.step, unit, axis: "min", axisCls: "n", onCommit: v => { const x = rng(); x[1][0] = v; setPrim(g.id, q.id, { range: x }); } }),
        numField({ value: r[1][1], step: t.step, unit, axis: "max", axisCls: "n", onCommit: v => { const x = rng(); x[1][1] = v; setPrim(g.id, q.id, { range: x }); } }))));
    } else {
      rows.push(row("Rest value", numField({ value: finite(q.value) ? q.value : 0, step: vstep, unit, width: 86, onCommit: v => setPrim(g.id, q.id, { value: clampValue(q, v) }) }),
        el("span.hint", null, "without keys")));
      const r = rangeOf(q);
      rows.push(el("div.row.vec", null, el("label", null, "Range"), el("div.vecf.drv-vec2", null,
        numField({ value: r[0], step: t.step, unit, axis: "min", axisCls: "n", onCommit: v => setPrim(g.id, q.id, { range: [v, rangeOf(q)[1]] }) }),
        numField({ value: r[1], step: t.step, unit, axis: "max", axisCls: "n", onCommit: v => setPrim(g.id, q.id, { range: [rangeOf(q)[0], v] }) }))));
    }
    if (q.type === "rotator") rows.push(row("Radius", numField({ value: q.size || 20, step: 0.5, unit: "cm", min: 2, max: 200, width: 86, onCommit: v => setPrim(g.id, q.id, { size: v }) })));
    const axisSeg = el("span.seg.drv-axis", null, ["x", "y", "z"].map(a => el("button" + ((q.axis || "y") === a ? ".on" : ""), { title: `${q.type === "slider" ? "Slide along" : q.type === "plane" ? "Normal along" : "Turn about"} the ${a.toUpperCase()} axis of the primitive`, onclick: () => setPrim(g.id, q.id, { axis: a }) }, a.toUpperCase())));
    rows.push(row(q.type === "plane" ? "Normal" : "Axis", axisSeg));
    // anchor and placement
    const bone = q.anchor && q.anchor.bone && rig && boneIndex(rig, q.anchor.bone) >= 0 ? q.anchor.bone : "";
    const anchorSel = selectBox([["", "World"], ...(rig ? rig.skel.names.map(n => [n, n]) : [])], bone, v => setAnchorBone(g.id, q.id, v),
      { title: "Bone the primitive moves with (its position stays where it is now)" });
    rows.push(row("Anchor", anchorSel));
    if (q.anchor && q.anchor.bone && !bone) rows.push(el("div.note.warn", null, `The anchor bone “${q.anchor.bone}” is not on this character; the primitive is placed in the world.`));
    const pos = vecRow(bone ? "Offset" : "Position", () => primGeom(g, q).pos, { step: 0.5, unit: "cm" }, v => setPrim(g.id, q.id, { anchor: { ...(q.anchor || {}), pos: v } }));
    const orient = vecRow("Rotation", () => primGeom(g, q).orient, { step: 1, unit: "°" }, v => setPrim(g.id, q.id, { orient: v }));
    orient.row.querySelector("label").title = "Orientation of the primitive in degrees (applied in the order Y, X, Z)";
    placeFields = { pos: pos.fields, orient: orient.fields };
    rows.push(pos.row, orient.row);
    const placeBtn = btn(ui.place ? "Placing… (P)" : "Place (P)", () => togglePlace(), { icon: "move", cls: "mini" + (ui.place ? ".on" : ""), title: "Move and turn the primitive with a gizmo in the viewport (P); Esc ends" });
    placeBtn.classList.add("drv-place");
    const modes = el("span.seg.drv-place-mode", null,
      el("button" + (ui.placeMode === "translate" ? ".on" : ""), { title: "Move (W)", onclick: () => setPlaceMode("translate") }, "Move"),
      el("button" + (ui.placeMode === "rotate" ? ".on" : ""), { title: "Rotate (E)", onclick: () => setPlaceMode("rotate") }, "Rotate"));
    rows.push(el("div.btnrow", null, placeBtn, ui.place ? modes : null));
    if (ui.place) rows.push(el("div.note", null, `Drag the gizmo; one drag is one undo step. W moves, E rotates, Esc during a drag puts it back, Esc or P ends Place mode.${bone ? ` The position is kept relative to ${bone}.` : ""}`));
    return section(`PRIMITIVE · ${t.label}`, rows);
  }

  // ASSIGNMENTS: channel = offset + scale * value, and LookAt.
  const GROUP_LABELS = { root: "Root", pelvis: "Pelvis", torso: "Torso", head: "Head", hand_l: "Left hand", hand_r: "Right hand", foot_l: "Left foot", foot_r: "Right foot", fk: "FK bones", follow: "Follow" };
  function targetSelect(ci, value, onChange) {
    const groups = new Map();
    for (const id of EXT12.allChannelIds(ci)) {
      const def = EXT12.control(id);
      if (!def || def.type === "enum" || id === "track.weight") continue;
      const key = def.group || "other";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push([id, def.label || id]);
    }
    const s = el("select.select.drv-target", { title: "The channel this assignment drives", onchange: () => onChange(s.value) },
      [...groups].map(([key, list]) => el("optgroup", { label: GROUP_LABELS[key] || key }, list.map(([id, label]) => el("option", { value: id, selected: id === value }, label)))));
    if (value && !EXT12.control(value)) s.prepend(el("option", { value, selected: true }, `${value} (unknown)`));
    return s;
  }
  function assignSection(g, q) {
    const ci = charIndex(app.project, g.char), rig = rigOf(ci), list = Array.isArray(q.assign) ? q.assign : [], rows = [];
    list.forEach((a, i) => { if (isObj(a)) rows.push(a.kind === "lookAt" ? lookAtCard(g, q, a, i, ci) : assignCard(g, q, a, i, ci)); });
    if (!list.length) rows.push(el("div.note", null, "An assignment drives a channel from the value: channel = offset + scale × value. Several assignments on one primitive move bones together; LookAt aims a bone at the handle."));
    const head = rig && rig.map.head >= 0 ? rig.skel.names[rig.map.head] : "head";
    rows.push(el("div.btnrow", null,
      btn("Assignment", () => addAssignment(g.id, q.id), { icon: "plus", cls: "mini", title: "Drive a channel from this primitive" }),
      btn("LookAt", () => addLookAt(g.id, q.id, head), { icon: "plus", cls: "mini", title: "Aim a bone (the head) at the handle of this primitive" })));
    return section(`ASSIGNMENTS · ${q.name}`, rows);
  }
  function assignCard(g, q, a, i, ci) {
    const def = EXT12.control(a.target), set = patch => setAssignment(g.id, q.id, i, patch);
    const target = targetSelect(ci, a.target, v => { const d = EXT12.control(v); set({ target: v, component: d && d.type === "vec3" ? (a.component === 0 || a.component === 1 || a.component === 2 ? a.component : 0) : null }); });
    const parts = [el("div.row", null, target, btn("", () => removeAssignment(g.id, q.id, i), { icon: "trash", cls: "icononly", title: "Remove the assignment" }))];
    const second = [];
    if (def && def.type === "vec3") second.push(selectBox((def.labels || ["X", "Y", "Z"]).map((l, k) => [k, l]), a.component, v => set({ component: +v }), { title: "Component of the channel" }));
    if (q.type === "plane") second.push(selectBox([["u", "from u"], ["v", "from v"]], a.from === "v" ? "v" : "u", v => set({ from: v }), { title: "Coordinate of the puck" }));
    const unit = def && def.unit === "°" ? "°" : def ? def.unit || "" : "";
    second.push(numField({ value: finite(a.scale) ? a.scale : 1, step: 0.05, axis: "×", axisCls: "n", width: 74, onCommit: v => set({ scale: v }) }),
      numField({ value: finite(a.offset) ? a.offset : 0, step: def && def.step ? def.step : 0.5, unit, axis: "+", axisCls: "n", width: 74, onCommit: v => set({ offset: v }) }));
    parts.push(el("div.row.drv-arow", null, ...second));
    const out = el("div.hint.drv-readout");
    refreshers.push(() => {
      const v = primValue(g, q, app.frame, drafts), x = Array.isArray(v) ? (a.from === "v" ? v[1] : v[0]) : v, y = (finite(a.offset) ? a.offset : 0) + (finite(a.scale) ? a.scale : 1) * x;
      out.textContent = def ? `${def.label}${def.type === "vec3" && def.labels ? " " + def.labels[a.component] : ""} = ${round(y, 2)}${unit === "°" ? "°" : unit ? " " + unit : ""}` : "This channel does not exist; the assignment does nothing.";
    });
    parts.push(out);
    return el("div.drv-card", { "data-assign": i }, parts);
  }
  function lookAtCard(g, q, a, i, ci) {
    const bones = aimableBones(ci), bone = lookBone(a), set = patch => setAssignment(g.id, q.id, i, patch);
    // A bone that is not offered (an approximate aim, from a file or a script of an earlier version) stays selectable.
    const options = bones.map(n => [n, n]);
    if (!bones.includes(bone)) options.unshift([bone, `${bone} (approximate)`]);
    const pick = selectBox(options, bone, v => { try { set(lookAtAssignment(ci, v, finite(a.scale) ? a.scale : 1)); } catch (err) { toast(err.message, "error"); } }, { title: "The bone that is aimed" });
    return el("div.drv-card.drv-look", { "data-assign": i },
      el("div.row", null, el("span.drv-type", { style: { background: TYPES.plane.css } }, "LOOK"), el("span.drv-grow", null, pick),
        btn("", () => removeAssignment(g.id, q.id, i), { icon: "trash", cls: "icononly", title: "Remove the LookAt" })),
      el("div.row", null, el("label", null, "Weight"), numField({ value: finite(a.scale) ? a.scale : 1, step: 0.05, min: 0, max: 1, width: 74, onCommit: v => set({ scale: v }) })),
      el("div.hint.drv-readout", { title: "Yaw and pitch of the bone are chosen so that its forward axis points at the handle; limits ±90° yaw, ±70° pitch" }, `${bone} yaw and pitch aim at the ${q.type === "plane" ? "puck" : "handle"}${aimIsExact(ci, bone) ? "" : " (approximate: the solver moves this bone after the aim)"}`));
  }

  // SCRIPT: status, switch, Edit, Run, storage.
  function scriptStatus(g) {
    const plan = planOf(g, app.project), rt = runtime.get(g.id);
    if (plan.scriptState === "empty") return { state: "empty", text: "No script." };
    if (plan.scriptState === "off") return { state: "off", text: "The script is switched off." };
    if (plan.scriptState === "untrusted") return { state: "untrusted", text: "Not run: this script came with the project, a clip or another tab. Read it, then tick “Trust scripts in this project”." };
    if (plan.state === "disabled") return { state: "off", text: "The group is switched off." };
    if (plan.state === "nochar") return { state: "off", text: "The wrestler of this group is not loaded." };
    if (!rt || rt.script !== g.script) return { state: "pending", text: "Waiting for the next pass…" };
    if (rt.error) {
      const at = `${rt.error.line ? ` at line ${rt.error.line}` : ""}${finite(rt.error.frame) ? `, frame ${rt.error.frame}` : ""}`;
      return { state: "error", text: `${rt.error.budget ? "Stopped" : rt.error.syntax ? "Syntax error" : "Error"}${at}: ${rt.error.message}. The group is skipped.`, line: rt.error.line };
    }
    return { state: "ok", text: `Ran on ${plural(rt.frames, "frame")} in ${rt.ms.toFixed(1)} ms${rt.cached ? " (result kept: nothing it reads has changed)" : ""}${rt.guarded ? "" : "; loops are not guarded"}.` };
  }
  function scriptSection(g) {
    const st = scriptStatus(g), store = storageSnapshot(g.id), keys = Object.keys(store), unsaved = ui.scripts.has(g.id);
    const lines = hasCode(g.script) ? g.script.split("\n").length : 0;
    const rows = [
      el(`div.drv-status.${st.state}`, null, st.text),
      el("div.row", null, el("label", null, "Script"), toggleBox(g.scriptEnabled !== false, v => setGroup(g.id, { scriptEnabled: v }), "Run the script of this group"),
        el("span.hint", null, lines ? `${plural(lines, "line")}${unsaved ? " · unsaved changes" : ""}` : unsaved ? "unsaved changes" : "empty")),
      el("div.btnrow", null,
        btn("Edit script…", () => openScriptWindow(g.id), { icon: "curve", cls: "mini.accent-o", title: "Open the script window of this group" }),
        btn("Run", () => runScript(g.id), { icon: "play", cls: "mini", title: "Run the script on every frame now (Ctrl+Enter in the script window)" })),
      el("div.lib-title", null, "STORAGE"),
    ];
    if (keys.length) {
      rows.push(el("div.drv-store", null, keys.slice(0, 12).map(k => el("div.kvline", null, el("span", null, k), el("b", { title: store[k] }, store[k].length > 40 ? store[k].slice(0, 39) + "…" : store[k])))));
      if (keys.length > 12) rows.push(el("div.hint", null, `and ${keys.length - 12} more`));
    } else rows.push(el("div.hint", null, "localStorage of this group is empty."));
    rows.push(el("div.btnrow", null, btn("Clear storage", () => clearStorage(g.id), { icon: "trash", cls: "mini", title: "Remove every key this group stored, then run its script again", disabled: !keys.length })));
    return section("SCRIPT", rows);
  }
  function clearStorage(gid) {
    const g = findGroup(gid);
    if (!g) return false;
    try { groupStorage(gid).clear(); }
    catch (err) { toast(`The storage could not be cleared: ${err.message}`, "error"); return false; }
    recompile({ rerun: true });
    toast(`Cleared the storage of “${g.name}”.`);
    schedulePanel();
    return true;
  }
  // Run: keeps the text of the script window (one undo step when it changed) and runs every script again.
  function runScript(gid) {
    const g = findGroup(gid);
    if (!g) return false;
    const text = ui.scripts.has(gid) ? ui.scripts.get(gid) : g.script;
    if (text !== g.script) {
      // An edit of a script that is not trusted is kept, but it stays untrusted: a few changed
      // characters (or Ctrl+S pressed out of habit) must not make the rest of that text run.
      const inherited = hasCode(g.script) && !isTrusted(g.script);
      if (!setGroup(gid, { script: text }, { trust: !inherited })) return false;
      ui.scripts.delete(gid);
      if (inherited && hasCode(text)) {
        toast("The text is kept. It is an edit of a script that is not trusted, so it runs only after “Trust scripts in this project”.", "warn");
        refreshScriptWindow();
        return false;
      }
    } else if (hasCode(text) && !isTrusted(text)) {
      toast("This script is not trusted yet: tick “Trust scripts in this project” to run it.", "warn");
      return false;
    }
    if (g.scriptEnabled === false && hasCode(text)) toast("The script is switched off; switch it on to run it.", "warn");
    recompile({ rerun: true });
    refreshScriptWindow();
    return true;
  }

  // ---- script window -------------------------------------------------------------------------------
  const SCRIPT_REFERENCE = [
    ["frame · time · fps · length · dt", "frame being evaluated (0 … length, in order), its time in s, frames per second, last frame, 1 / fps"],
    ["$prim.Name.value", "value of a primitive of this group: degrees (rotator), cm (slider), [u, v] cm (plane); also .u .v .min .max .world"],
    ["$head.yaw · .pitch · .roll", "rotation of a bone in degrees; read and write (the channel the inspector shows for that bone)"],
    ["$pelvis.axis.x · .y · .z", "offset of a bone in cm; read and write"],
    ["$head.world", "world position [x, y, z] of a bone in the previous solve (read-only)"],
    ["bone(\"spine_02\")", "the same object for any bone name"],
    ["lookAt(bone, target, opts)", "aims a bone at [x, y, z], a primitive or a bone; opts { weight, up, limit: { yaw, pitch } | false, axis }. Exact for the head, the neck and limb bones; pelvis, spine and clavicles are moved by the solver afterwards (approximate)"],
    ["clamp · lerp · deg · rad", "clamp(v, lo, hi), lerp(a, b, t), deg(radians), rad(degrees); Math and JSON as usual"],
    ["localStorage", "storage of this group, kept between page loads; a key never stored reads null. Read a cached value before you use it (let v = JSON.parse(localStorage['v']); at the top, localStorage['v'] = JSON.stringify(v); at the end). A pass reads the stored keys and does not change them; Run stores what its pass stored"],
    ["console.log · warn · error", "lines of the last pass, with their frame (at most 200)"],
  ];
  const LH = 18, PAD = 6;                                  // line height and top padding of the editor, px
  const win = { root: null };
  let syntaxTimer = 0;
  function openScriptWindow(gid) {
    const g = findGroup(gid);
    if (!g) return false;
    if (win.root && ui.win === gid) { win.area.focus(); return true; }
    if (win.root) closeScriptWindow();
    ui.win = gid;
    const area = el("textarea.drv-code", { spellcheck: false, wrap: "off", autocapitalize: "off", autocomplete: "off" });
    area.value = ui.scripts.has(gid) ? ui.scripts.get(gid) : g.script || "";
    const gutter = el("div.drv-gutter"), errLine = el("div.drv-errline"), banner = el("div.drv-banner"), consoleEl = el("div.drv-console");
    const title = el("b.drv-win-title"), unsaved = el("span.drv-unsaved", { title: "Unsaved changes: Run keeps them" }, "●");
    const enabled = toggleBox(g.scriptEnabled !== false, v => setGroup(gid, { scriptEnabled: v }), "Run the script of this group");
    const refBox = el("div.drv-ref", null, SCRIPT_REFERENCE.map(([name, text]) => el("div.drv-ref-item", null, el("code", null, name), el("div", null, text))),
      el("div.drv-ref-note", null, `A script runs on the page with a budget of ${PASS_BUDGET_MS} ms per pass; a loop that runs longer is stopped. Bone values are those of the frame being evaluated; what a script writes is solved, baked and exported like keys.`));
    const refBtn = btn("Reference", () => { ui.ref = !ui.ref; saveUi(); refBox.style.display = ui.ref ? "" : "none"; refBtn.classList.toggle("on", ui.ref); }, { cls: "mini", title: "Show the names a script can use" });
    const head = el("div.drv-win-head", null, icon("curve", 15), title, unsaved, el("span.drv-grow"),
      el("label.check.drv-win-on", { title: "Run the script of this group" }, enabled, el("span", null, "Enabled")),
      btn("Run", () => runScript(gid), { icon: "play", cls: "mini.accent", title: "Run on every frame (Ctrl+Enter)" }),
      btn("Revert", () => { const cur = findGroup(gid); area.value = cur ? cur.script || "" : ""; ui.scripts.delete(gid); onText(); }, { cls: "mini", title: "Discard the unsaved changes" }),
      refBtn,
      el("button.btn.icononly.drv-win-close", { title: "Close (unsaved text is kept until the page is closed)", onclick: () => closeScriptWindow() }, "✕"));
    const root = el("div.drv-win", { "data-gid": gid, "data-own-keys": "" },
      head, banner,
      el("div.drv-win-main", null, el("div.drv-editor", null, gutter, el("div.drv-code-wrap", null, errLine, area)), refBox),
      el("div.drv-console-head", null, el("span", null, "Console · last pass"), el("span.drv-grow"), el("span.hint.drv-console-count")),
      consoleEl,
      el("div.drv-win-foot.hint", null, "Ctrl+Enter or Ctrl+S runs · Tab indents · runs on frames 0 … length in order"));
    refBox.style.display = ui.ref ? "" : "none"; refBtn.classList.toggle("on", ui.ref);
    Object.assign(win, { root, area, gutter, errLine, banner, consoleEl, title, unsaved, enabled, gid, lines: -1, errAt: null, syntax: null });
    document.body.append(root);
    placeWindow();
    // typing
    const onText = () => {
      const cur = findGroup(gid);
      if (cur && area.value === (cur.script || "")) ui.scripts.delete(gid); else ui.scripts.set(gid, area.value);
      win.syntax = null;
      clearTimeout(syntaxTimer);
      syntaxTimer = setTimeout(() => { if (win.root && win.gid === gid) { checkSyntax(); paintEditor(); } }, 350);
      paintEditor();
    };
    win.onText = onText;
    area.addEventListener("input", onText);
    area.addEventListener("scroll", () => { gutter.scrollTop = area.scrollTop; paintErrLine(); });
    area.addEventListener("keydown", e => editorKey(e, gid));
    area.addEventListener("blur", () => schedulePanel());
    // dragging the window by its head
    head.addEventListener("pointerdown", e => {
      if (e.button !== 0 || e.target.closest("button,input,select,label")) return;
      e.preventDefault();
      const r = root.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      head.setPointerCapture(e.pointerId);
      const move = ev => { root.style.left = `${clampNum(ev.clientX - dx, 0, innerWidth - 120)}px`; root.style.top = `${clampNum(ev.clientY - dy, 0, innerHeight - 40)}px`; };
      const up = () => { head.removeEventListener("pointermove", move); head.removeEventListener("pointerup", up); head.removeEventListener("pointercancel", up); keepRect(); };
      head.addEventListener("pointermove", move); head.addEventListener("pointerup", up); head.addEventListener("pointercancel", up);
    });
    if (typeof ResizeObserver === "function") { win.resize = new ResizeObserver(() => { keepRect(); paintErrLine(); }); win.resize.observe(root); }
    root.addEventListener("keydown", e => e.stopPropagation());   // keys typed here are not shortcuts of the editor
    refreshScriptWindow();
    area.focus();
    EXT12.emit("drivers", "window");
    return true;
  }
  function placeWindow() {
    const r = ui.winRect, W = innerWidth, H = innerHeight;
    const w = clampNum(r && finite(r.width) ? r.width : 660, 420, Math.max(420, W - 20)), h = clampNum(r && finite(r.height) ? r.height : 560, 300, Math.max(300, H - 20));
    const left = clampNum(r && finite(r.left) ? r.left : Math.round(W / 2 - w / 2 - 120), 0, Math.max(0, W - w)), top = clampNum(r && finite(r.top) ? r.top : 70, 0, Math.max(0, H - h));
    Object.assign(win.root.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` });
  }
  let rectTimer = 0;
  function keepRect() {
    if (!win.root) return;
    clearTimeout(rectTimer);
    rectTimer = setTimeout(() => {
      if (!win.root) return;
      const r = win.root.getBoundingClientRect();
      ui.winRect = { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
      saveUi();
    }, 200);
  }
  function closeScriptWindow() {
    if (!win.root) { ui.win = null; return; }
    clearTimeout(syntaxTimer);
    if (win.resize) win.resize.disconnect();
    win.root.remove();
    Object.keys(win).forEach(k => { delete win[k]; });
    win.root = null;
    ui.win = null;
    schedulePanel();
    EXT12.emit("drivers", "window");
  }
  // Keys of the editor: Tab / Shift+Tab indent, Enter keeps the indentation, Ctrl+Enter and Ctrl+S
  // run, Esc leaves the editor. Edits go through insertText so that Ctrl+Z of the browser undoes them.
  function editorKey(e, gid) {
    const a = win.area, mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === "Enter" || e.key === "s" || e.key === "S")) { e.preventDefault(); runScript(gid); return; }
    if (e.key === "Escape") { e.preventDefault(); a.blur(); return; }
    const insert = text => { if (!document.execCommand || !document.execCommand("insertText", false, text)) { a.setRangeText(text, a.selectionStart, a.selectionEnd, "end"); win.onText(); } };
    if (e.key === "Tab" && !mod && !e.altKey) {
      e.preventDefault();
      const s = a.selectionStart, t = a.selectionEnd, v = a.value;
      if (s === t && !e.shiftKey) { insert("  "); return; }
      const from = v.lastIndexOf("\n", s - 1) + 1, to = t > s && v[t - 1] === "\n" ? t - 1 : t;
      const block = v.slice(from, to), out = e.shiftKey ? block.replace(/^ {1,2}/gm, "") : block.replace(/^/gm, "  ");
      a.setSelectionRange(from, to);
      insert(out);
      a.setSelectionRange(from, from + out.length);
      return;
    }
    if (e.key === "Enter" && !mod && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const v = a.value, s = a.selectionStart, line = v.slice(v.lastIndexOf("\n", s - 1) + 1, s);
      const indent = (/^[ \t]*/.exec(line) || [""])[0] + (/[{([]\s*$/.test(line) ? "  " : "");
      insert("\n" + indent);
    }
  }
  function checkSyntax() {
    const text = win.area.value;
    if (!hasCode(text)) { win.syntax = null; return; }
    const c = compileScript(text);
    win.syntax = c.error ? c.error : null;
  }
  // The line with an error: from the syntax check of the text on screen, or from the last pass
  // when the text on screen is the one that ran.
  function errorOnScreen() {
    const g = findGroup(win.gid), rt = g && runtime.get(g.id);
    if (win.syntax) return win.syntax;
    if (g && rt && rt.error && rt.script === win.area.value) return rt.error;
    return null;
  }
  function paintEditor() {
    if (!win.root) return;
    const n = win.area.value.split("\n").length, err = errorOnScreen(), at = err && err.line ? err.line : null;
    if (n !== win.lines || at !== win.errAt) {
      win.lines = n; win.errAt = at;
      let html = "";
      for (let i = 1; i <= n; i++) html += i === at ? `<div class="err">${i}</div>` : `<div>${i}</div>`;
      win.gutter.innerHTML = html;
      win.gutter.scrollTop = win.area.scrollTop;
    }
    const g = findGroup(win.gid);
    win.unsaved.style.visibility = ui.scripts.has(win.gid) ? "visible" : "hidden";
    if (g) win.title.textContent = `Script · ${g.name} · ${charName(charIndex(app.project, g.char))}`;
    paintErrLine();
    paintBanner(err);
  }
  function paintErrLine() {
    if (!win.root) return;
    const at = win.errAt;
    win.errLine.style.display = at ? "block" : "none";
    if (at) win.errLine.style.top = `${PAD + (at - 1) * LH - win.area.scrollTop}px`;
  }
  function paintBanner(err) {
    const g = findGroup(win.gid), b = win.banner;
    clearEl(b);
    b.className = "drv-banner";
    if (!g) return;
    const text = win.area.value;
    if (hasCode(text) && text === g.script && !isTrusted(text)) {
      b.classList.add("untrusted");
      b.append(el("span", null, "This script is not run: it came with the project, a clip or another tab. Read it first."),
        btn("Trust scripts in this project", () => setProjectTrust(true), { cls: "mini", title: "Every script of this project runs from now on, until the page is closed" }));
    } else if (err) {
      b.classList.add("error");
      b.append(el("span", null, `${err.budget ? "Stopped" : err.syntax ? "Syntax error" : "Error"}${err.line ? ` at line ${err.line}${err.col ? `:${err.col}` : ""}` : ""}${finite(err.frame) ? ` on frame ${err.frame}` : ""}: ${err.message}`));
      if (err.line) b.append(btn("Go to line", () => gotoLine(err.line), { cls: "mini" }));
    } else if (ui.scripts.has(win.gid)) {
      b.classList.add("info");
      b.append(el("span", null, "Unsaved changes: Run (Ctrl+Enter) keeps them and runs the script; Revert discards them."));
    }
  }
  function gotoLine(n) {
    const a = win.area, lines = a.value.split("\n");
    let pos = 0;
    for (let i = 0; i < n - 1 && i < lines.length; i++) pos += lines[i].length + 1;
    a.focus();
    a.setSelectionRange(pos, pos + (lines[n - 1] || "").length);
    a.scrollTop = Math.max(0, (n - 4) * LH);
  }
  // Brings the window in line with the group: its text when nothing is unsaved, status, console.
  function refreshScriptWindow() {
    if (!win.root) return;
    const g = findGroup(win.gid);
    if (!g) { closeScriptWindow(); return; }
    if (!ui.scripts.has(g.id) && win.area.value !== (g.script || "")) win.area.value = g.script || "";
    win.enabled.set(g.scriptEnabled !== false);
    const rt = runtime.get(g.id), c = win.consoleEl;
    clearEl(c);
    const st = scriptStatus(g);
    const lines = [];
    if (rt && rt.script === g.script) {
      for (const n of rt.notes || []) lines.push(el("div.drv-log.warn", null, el("i", null, "note"), el("span", null, n)));
      for (const l of rt.log || []) lines.push(el(`div.drv-log.${l.level}`, null, el("i", null, `f${l.frame}`), el("span", null, l.text)));
      if (rt.dropped) lines.push(el("div.drv-log.info", null, el("i", null, "…"), el("span", null, `${rt.dropped} more lines were not kept`)));
      if (rt.error) lines.push(el("div.drv-log.error", null, el("i", null, finite(rt.error.frame) ? `f${rt.error.frame}` : "!"), el("span", null, st.text)));
    }
    if (!lines.length) lines.push(el("div.drv-log.info", null, el("i", null, ""), el("span", null, st.state === "ok" ? "The last pass wrote nothing to the console." : st.text)));
    c.append(...lines);
    win.root.querySelector(".drv-console-count").textContent = st.state === "ok" ? st.text.replace(/\.$/, "") : st.state === "error" ? "error" : st.state === "untrusted" ? "not trusted" : st.state;
    paintEditor();
  }

  // ---- style sheet ----------------------------------------------------------------------------------
  const CSS = `
.drv-grow { flex: 1 1 auto; min-width: 0; }
.drv-panel .insp-head .hint { margin-left: 2px; }
.drv-panel .insp-head .btn.icononly.on { color: var(--accent); }
.drv-list { display: flex; flex-direction: column; gap: 4px; }
.drv-item { display: flex; align-items: center; gap: 6px; min-height: 30px; padding: 2px 4px 2px 6px; border: 1px solid var(--line); border-radius: 5px; background: #1b2027; cursor: pointer; }
.drv-item:hover { border-color: var(--line2); background: #20262e; }
.drv-item.sel { border-color: var(--accent); background: #142a32; }
.drv-item.off { opacity: .55; }
.drv-item .btn.icononly { width: 22px; height: 22px; }
.drv-item .drv-mv { font-size: 13px; }
.drv-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.drv-val { color: var(--dim); font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.drv-type { flex: none; font-size: 9.5px; font-weight: 700; letter-spacing: .5px; color: #10151a; border-radius: 3px; padding: 1px 4px; }
.drv-char { display: flex; align-items: center; gap: 6px; }
.drv-char .drv-count { margin-left: auto; text-transform: none; letter-spacing: 0; color: var(--mute); }
.drv-addrow .grow { min-width: 0; }
.drv-presets { height: 24px; font-size: 12px; }
.drv-js.ok { color: var(--good); border-color: currentColor; }
.drv-js.error { color: var(--bad); border-color: currentColor; }
.drv-js.untrusted { color: var(--warn); border-color: currentColor; }
.drv-js.pending { color: var(--dim); }
.drv-hint { white-space: normal; }
.drv-text { flex: 1 1 auto; }
.drv-vec2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.drv-axis > button { padding: 0 11px; }
.drv-card { display: flex; flex-direction: column; gap: 5px; padding: 6px; border: 1px solid var(--line); border-radius: 6px; background: #1a1f26; }
.drv-card .row > .select { flex: 1 1 auto; min-width: 0; }
.drv-card .row.drv-arow { flex-wrap: wrap; gap: 6px; }
.drv-card .row.drv-arow > .select { flex: 1 1 90px; width: auto; }
.drv-card .row > label { flex-basis: 62px; }
.drv-readout { white-space: normal; }
.drv-status { font-size: 12px; line-height: 1.45; padding: 6px 8px; border-radius: 5px; border: 1px solid var(--line); background: #161a20; color: var(--dim); user-select: text; overflow-wrap: anywhere; }
.drv-status.ok { border-color: #1f5a3a; color: #a7f3d0; }
.drv-status.error { border-color: #7f1d1d; color: #fecaca; background: #221416; }
.drv-status.untrusted { border-color: #92400e; color: #fde68a; background: #231c12; }
.drv-trust { display: flex; flex-direction: column; gap: 4px; padding: 6px 8px; border: 1px solid var(--line); border-radius: 6px; background: #1a1f26; }
.drv-trust.warn { border-color: #92400e; background: #231c12; }
.drv-store .kvline b { max-width: 60%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; }
.drv-vp-label { position: absolute; display: none; transform: translate(16px, -50%); pointer-events: none; z-index: 4; padding: 2px 7px; border: 1px solid #fbbf24; border-radius: 4px; background: rgba(16, 19, 24, .86); color: #e6eaf0; font: 12px Inter, system-ui, sans-serif; white-space: pre; }
.drv-win { position: fixed; z-index: 60; display: flex; flex-direction: column; min-width: 420px; min-height: 300px; resize: both; overflow: hidden; border: 1px solid var(--line2); border-radius: 8px; background: var(--panel, #171b21); box-shadow: 0 18px 48px rgba(0, 0, 0, .55); }
.drv-win-head { display: flex; align-items: center; gap: 6px; padding: 6px 6px 6px 10px; border-bottom: 1px solid var(--line); cursor: move; user-select: none; flex: none; }
.drv-win-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
.drv-unsaved { color: var(--warn); font-size: 11px; visibility: hidden; }
.drv-win-on { font-size: 12px; margin-right: 4px; }
.drv-win-close { font-size: 13px; }
.drv-banner { display: none; align-items: center; gap: 8px; padding: 5px 10px; font-size: 12px; border-bottom: 1px solid var(--line); flex: none; }
.drv-banner > span { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
.drv-banner.error { display: flex; background: #2a1517; color: #fecaca; }
.drv-banner.untrusted { display: flex; background: #2a2113; color: #fde68a; }
.drv-banner.info { display: flex; color: var(--dim); }
.drv-win-main { display: flex; flex: 1 1 auto; min-height: 0; }
.drv-editor { display: flex; flex: 1 1 auto; min-width: 0; background: #0f1216; }
.drv-gutter { flex: none; width: 44px; overflow: hidden; padding: ${PAD}px 8px 40px 0; text-align: right; color: #4b5563; background: #12151a; border-right: 1px solid var(--line); font: 12px/${LH}px ui-monospace, Consolas, monospace; user-select: none; }
.drv-gutter .err { color: #fecaca; background: #5b1a1f; }
.drv-code-wrap { position: relative; flex: 1 1 auto; min-width: 0; }
.drv-errline { position: absolute; left: 0; right: 0; height: ${LH}px; display: none; background: rgba(248, 113, 113, .14); border-top: 1px solid rgba(248, 113, 113, .35); border-bottom: 1px solid rgba(248, 113, 113, .35); pointer-events: none; }
.drv-code { position: absolute; inset: 0; width: 100%; height: 100%; padding: ${PAD}px 8px; border: 0; outline: 0; resize: none; background: transparent; color: #dbe3ec; font: 12px/${LH}px ui-monospace, Consolas, monospace; white-space: pre; overflow: auto; tab-size: 2; user-select: text; caret-color: var(--accent); }
.drv-ref { flex: none; width: 250px; overflow: auto; padding: 8px 10px; border-left: 1px solid var(--line); font-size: 11.5px; line-height: 1.4; color: var(--dim); }
.drv-ref-item { margin-bottom: 7px; }
.drv-ref-item code { display: block; color: #e6eaf0; font: 11.5px ui-monospace, Consolas, monospace; margin-bottom: 1px; }
.drv-ref-note { margin-top: 6px; color: var(--mute); }
.drv-console-head { display: flex; align-items: center; gap: 6px; padding: 4px 10px; border-top: 1px solid var(--line); font-size: 11.5px; letter-spacing: .3px; color: var(--dim); flex: none; }
.drv-console { flex: 0 0 118px; overflow: auto; padding: 4px 10px; background: #0f1216; font: 11.5px/1.45 ui-monospace, Consolas, monospace; color: #cbd5e1; user-select: text; }
.drv-log { display: flex; gap: 8px; }
.drv-log i { flex: 0 0 34px; color: var(--mute); font-style: normal; text-align: right; }
.drv-log span { white-space: pre-wrap; overflow-wrap: anywhere; }
.drv-log.warn span { color: #fde68a; }
.drv-log.error span { color: #fca5a5; }
.drv-log.info span { color: var(--dim); }
.drv-win-foot { padding: 4px 10px 6px; flex: none; }
`;

  // ---- keyboard ---------------------------------------------------------------------------------------
  // Registered on the window in the capture phase, so that W, E, K and Esc reach the drivers before
  // the shortcuts of the base editor when they mean something here. Nothing is taken while the user
  // types in a field (EXT12.isTypingTarget) or holds Ctrl, Cmd or Alt.
  //   P            Place mode on / off for the selected primitive (Drivers tab, or while placing)
  //   W / E        move / rotate in Place mode
  //   Esc          cancels a primitive drag or a place drag; else ends Place mode
  //   K            key the selected primitive on this frame, or remove its key (Drivers tab)
  //   Shift+K      key every primitive of the selected group (Drivers tab)
  function onKey(e) {
    if (EXT12.isTypingTarget(e)) return;
    const k = e.key, take = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    try {
      if (k === "Escape") {
        if (drag) { endDrag(true); take(); return; }
        if (cancelPlaceDrag()) { take(); return; }
        if (ui.place) { stopPlace(); take(); }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if ((k === "p" || k === "P") && !e.shiftKey && (app.tab === "drivers" || ui.place)) {
        take();
        if (ui.place) stopPlace(); else startPlace();
        return;
      }
      if (ui.place && (k === "w" || k === "W" || k === "e" || k === "E")) { take(); setPlaceMode(k.toLowerCase() === "w" ? "translate" : "rotate"); return; }
      if ((k === "k" || k === "K") && app.tab === "drivers") {
        const g = selectedGroup(), q = selectedPrim();
        if (e.shiftKey && g) { take(); keyGroup(g.id); return; }
        if (!e.shiftKey && g && q) { take(); toggleKey(g.id, q.id); }
      }
    } catch (err) { report("a shortcut failed", err); toast(`The shortcut failed: ${err.message}`, "error"); }
  }

  // ---- visibility ---------------------------------------------------------------------------------------
  let toolbarBtn = null;
  function setShow(on) {
    ui.show = !!on;
    saveUi();
    if (!ui.show) { if (drag) endDrag(true); stopPlace(); layer.hover = null; }
    if (toolbarBtn) toolbarBtn.classList.toggle("on", ui.show);
    if (eyeBtn) eyeBtn.classList.toggle("on", ui.show);
    updateLayer();
  }

  // A script that has arrived with a project and is not trusted is announced once per text.
  const warned = new Set();
  function warnUntrusted() {
    if (!trustLoaded) return;
    const list = untrustedGroups().filter(g => g.scriptEnabled !== false && g.enabled !== false && !warned.has(fingerprint(g.script)));
    if (!list.length) return;
    for (const g of list) warned.add(fingerprint(g.script));
    toast(`${list.length === 1 ? `The script of driver group “${list[0].name}” is` : `${list.length} driver scripts are`} not run until you trust ${list.length === 1 ? "it" : "them"}: Drivers tab (9), “Trust scripts in this project”.`, "warn");
  }

  // ---- edits of driven channels ------------------------------------------------------------------------
  // A channel component that a group writes takes the output of the group on the frames it writes.
  // An edit of it (a key, a value, a track key) then does not show unless a script adds to the value
  // it reads. The inspector lists the driven components of the selected wrestler, and a commit that
  // changes a driven component while the compiled output of that component stays the same warns.
  const AXES = ["X", "Y", "Z"];
  function drivenOf(ci) {                          // channel id -> { comps: Set, groups: [names] }
    const out = new Map(), p = app.project;
    for (const g of evalOrder(p)) {
      const rt = runtime.get(g.id);
      if (!rt || rt.state !== "ok" || !rt.components || charIndex(p, g.char) !== ci) continue;
      for (const [id, comps] of rt.components) {
        let e = out.get(id);
        if (!e) out.set(id, e = { comps: new Set(), groups: [] });
        for (const k of comps) e.comps.add(k);
        if (!e.groups.includes(g.name)) e.groups.push(g.name);
      }
    }
    return out;
  }
  const componentLabel = (id, comps) => {
    const def = EXT12.control(id), name = def && def.label ? `${def.label} (${id})` : id;
    return def && def.type === "vec3" ? `${name} ${[...comps].sort().map(k => AXES[k]).join(", ")}` : name;
  };
  // Text of what the user edits for one component: base value, base keys and track keys.
  function editText(ci, id, k) {
    const p = app.project, c = p && p.chars[ci];
    if (!c) return "";
    const pick = v => (Array.isArray(v) ? v[k] : v);
    const chText = ch => (ch && Array.isArray(ch.keys) ? [ch.interp || "", ch.keys.map(q => [q.f, pick(q.v), q.e === undefined ? null : q.e])] : null);
    const parts = [pick(c.base && c.base[id]), chText(c.channels && c.channels[id])];
    for (const t of p.tracks || []) if (isObj(t) && t.char === c.id && isObj(t.channels)) parts.push(chText(t.channels[id]));
    return JSON.stringify(parts);
  }
  let drivenSnap = null, drivenWarnAt = 0;
  function drivenTexts() {
    const texts = new Map();
    (app.project ? app.project.chars : []).forEach((c, ci) => {
      for (const [id, e] of drivenOf(ci)) for (const k of e.comps) texts.set(`${ci}|${id}|${k}`, editText(ci, id, k));
    });
    return texts;
  }
  function checkDrivenEdits(type) {
    const texts = drivenTexts(), hits = [];
    if (type === "commit" && drivenSnap) {
      for (const [key, text] of texts) {
        const was = drivenSnap.texts.get(key);
        if (was === undefined || was === text) continue;
        const [ci, id, k] = key.split("|"), a = drivenSnap.out.get(`${ci}|${id}`), b = stageOut.get(`${ci}|${id}`);
        if (!a || !b || a.length !== b.length) continue;
        const at = v => (Array.isArray(v) ? v[+k] : v);
        if (a.every((v, i) => Math.abs(at(v) - at(b[i])) < 1e-9)) hits.push({ ci: +ci, id, k: +k });
      }
    }
    drivenSnap = { texts, out: stageOut };
    if (!hits.length || now() - drivenWarnAt < 2500) return hits;
    drivenWarnAt = now();
    const h = hits[0], e = drivenOf(h.ci).get(h.id), groups = e ? e.groups : [];
    toast(`The edit of ${componentLabel(h.id, [h.k])} of ${charName(h.ci)} does not show: driver group ${groups.map(n => `“${n}”`).join(", ")} sets it${hits.length > 1 ? ` (and ${plural(hits.length - 1, "other component")})` : ""}. Change the group, or switch it off, to change this channel.`, "warn");
    return hits;
  }
  let drivenBox = null;                            // { ci, body } of the inspector section on screen
  function fillDriven(body, ci) {
    clearEl(body);
    const list = [...drivenOf(ci)];
    if (!list.length) { body.append(el("div.hint", null, "No channel of this wrestler is driven at the moment.")); return; }
    for (const [id, e] of list) body.append(el("div.row.drv-driven", null, el("span.grow", null, componentLabel(id, e.comps)), el("span.hint", null, e.groups.join(", "))));
    body.append(el("div.note.warn", null, "These channel components take the output of the driver groups. Unless a script adds to the value it reads, an edit of them (keys, values, track keys) does not show while the group is on."));
  }
  function drivenSection(ci) {
    const p = app.project, c = p && p.chars[ci];
    if (!c || !driversOf(p).some(g => isObj(g) && g.char === c.id)) return null;
    const body = el("div.drv-driven-list");
    fillDriven(body, ci);
    drivenBox = { ci, body };
    return section("DRIVEN CHANNELS", [body], { open: drivenOf(ci).size > 0 });
  }
  function refreshDriven() { if (drivenBox && drivenBox.body.isConnected) fillDriven(drivenBox.body, drivenBox.ci); }

  // A bake or an export without the scripts that are not trusted lacks their motion: it says so.
  const untrustedActive = () => untrustedGroups().filter(g => g.enabled !== false && g.scriptEnabled !== false && charIndex(app.project, g.char) >= 0);
  let exportWarnAt = 0;
  function warnExportUntrusted() {
    const list = untrustedActive();
    if (!list.length || now() - exportWarnAt < 3000) return list;
    exportWarnAt = now();
    const one = list.length === 1;
    toast(`Baked without ${one ? `the script of driver group “${list[0].name}”` : `${list.length} driver scripts (${list.map(g => `“${g.name}”`).join(", ")})`}: ${one ? "it is" : "they are"} not trusted in this tab, so the bake and the export lack ${one ? "its" : "their"} motion. Read ${one ? "it" : "them"}, tick “Trust scripts in this project” (Drivers tab, 9), then bake or export again.`, "warn");
    return list;
  }

  // ---- automation API and test hooks -----------------------------------------------------------------
  function statusOf(g) {
    const st = scriptStatus(g), rt = runtime.get(g.id), plan = planOf(g, app.project);
    return { id: g.id, name: g.name, char: g.char, active: plan.active, script: st.state, text: st.text, trusted: isTrusted(g.script),
      error: rt && rt.error ? { ...rt.error } : null, frames: rt ? rt.frames : 0, ms: rt ? round(rt.ms, 2) : 0, passes: rt ? rt.passes : 0,
      driven: rt ? rt.driven.slice() : [], notes: rt ? rt.notes.slice() : [], log: rt ? rt.log.map(l => ({ ...l })) : [] };
  }
  function screenOf(world) {
    const r = vp.renderer.domElement.getBoundingClientRect(), s = toScreen(world);
    return [r.left + s[0], r.top + s[1]];
  }
  function installApi() {
    const api = window.__editor.api;
    // Trusts every script of this page (headless automation) or withdraws all trust of the tab.
    api.trustScripts = (on = true) => {
      trustAll = !!on;
      if (!on) { trusted.clear(); saveTrust(); }
      recompile({ rerun: !!on });
      EXT12.emit("drivers", "trust");
      schedulePanel();
      return { all: trustAll, untrusted: untrustedGroups().length };
    };
    api.drivers = {
      groups: () => clone(driversOf(app.project)),
      status: gid => (gid ? (findGroup(gid) ? statusOf(findGroup(gid)) : null) : driversOf(app.project).filter(isObj).map(statusOf)),
      storage: gid => storageSnapshot(gid),
      clearStorage,
      presets: () => PRESETS.map(x => ({ id: x.id, label: x.label, note: x.note })),
      addPreset: (id, ci = app.sel.ci) => applyPreset(id, ci),
      addGroup: (ci = app.sel.ci, fields = {}) => addGroup(ci, fields),
      addPrimitive: (gid, type, fields = {}) => addPrimitive(gid, type, fields),
      setScript: (gid, text) => setGroup(gid, { script: String(text) }),
      setValue: (gid, pid, v) => setPrimValue(gid, pid, v),
      value: (gid, pid, f = app.frame) => { const g = findGroup(gid), q = findPrim(g, pid); return q ? primValue(g, q, f) : null; },
      run: () => { recompile({ rerun: true }); return driversOf(app.project).filter(isObj).map(statusOf); },
      trusted: () => untrustedGroups().length === 0,
      select: (gid, pid = null) => { select(gid, pid); return { gid: ui.gid, pid: ui.pid }; },
      openScript: gid => openScriptWindow(gid),
      closeScript: () => closeScriptWindow(),
    };
    // api.exportClip names the scripts that did not run (meta.untrustedDriverScripts) and warns.
    const exportClip0 = api.exportClip;
    if (typeof exportClip0 === "function") {
      api.exportClip = async function (...args) {
        const out = await exportClip0.apply(this, args), list = warnExportUntrusted();
        if (list.length && out && isObj(out.meta)) out.meta.untrustedDriverScripts = list.map(g => g.name);
        return out;
      };
    }
    // Hides the primitives and the place gizmo in contact sheets (they are editing aids).
    const sheet0 = api.sheet;
    if (typeof sheet0 === "function") {
      api.sheet = function (...args) {
        const keep = { g: layer.group && layer.group.visible, h: tc2Helper && tc2Helper.visible, l: layer.label && layer.label.style.display };
        if (layer.group) layer.group.visible = false;
        if (tc2Helper) tc2Helper.visible = false;
        if (layer.label) layer.label.style.display = "none";
        try { return sheet0.apply(this, args); }
        finally { if (layer.group) layer.group.visible = keep.g; if (tc2Helper) tc2Helper.visible = keep.h; if (layer.label) layer.label.style.display = keep.l; vp.dirty = true; }
      };
    }
    window.__editor.drivers = {
      ui, layer, runtime, win, drafts, select, startPlace, stopPlace, togglePlace, setPlaceMode, recompile, renderPanel, openScriptWindow, closeScriptWindow,
      aimableBones, syntaxLine, primKey, drivenOf, checkDrivenEdits,
      get solvedFrames() { return stats.solved; },
      // api.sheet without the wrapper that hides the primitives (for the check that the wrapper matters).
      sheetUnwrapped: typeof sheet0 === "function" ? (...args) => sheet0.apply(api, args) : null,
      get tc2() { return tc2; }, get placeObj() { return placeObj; }, get registered() { return registered; }, get dragging() { return !!drag; },
      // World position of the handle of a primitive as drawn, and the same in page coordinates.
      primWorld: (gid, pid) => { const g = findGroup(gid), q = findPrim(g, pid); return q ? handleWorldShown(g, q) : null; },
      primScreen: (gid, pid, value) => { const g = findGroup(gid), q = findPrim(g, pid); return q ? screenOf(handleWorldShown(g, q, value === undefined ? primValue(g, q, app.frame, drafts) : value)) : null; },
      centreScreen: (gid, pid) => { const g = findGroup(gid), q = findPrim(g, pid); return q ? screenOf(displayFrame(g, q).P) : null; },
      // World frame { P, Q, axes: [a1, a2, axis] } of a primitive as drawn.
      frameOf: (gid, pid) => { const g = findGroup(gid), q = findPrim(g, pid); if (!q) return null; const f = displayFrame(g, q); return { P: f.P, Q: f.Q, axes: (FRAMES[q.axis] || FRAMES.y).map(a => qrot(f.Q, a)) }; },
      screenOf,
    };
  }

  // ---- start-up -------------------------------------------------------------------------------------
  function init() {
    vp = window.__editor.vp; tl = window.__editor.tl;
    if (!vp || !tl) throw new Error("the viewport or the timeline is missing");
    loadUi();
    document.head.append(el("style", { id: "drivers-css" }, CSS));
    layer.group = new THREE.Group();
    layer.group.name = "drivers";
    vp.scene.add(layer.group);
    layer.label = el("div.drv-vp-label");
    vp.host.append(layer.label);
    bindViewport();
    // The place gizmo follows camera changes; the label follows every rendered frame.
    const setView0 = vp.setView;
    vp.setView = function (...args) {
      const out = setView0.apply(this, args);
      if (tc2) tc2.camera = this.activeCam;
      this.dirty = true;
      return out;
    };
    const rendered0 = vp.onRendered;
    vp.onRendered = function (...args) {
      try { positionLabel(); } catch (err) { report("the primitive label failed", err); }
      return typeof rendered0 === "function" ? rendered0.apply(this, args) : undefined;
    };
    const pick0 = vp.pick;
    vp.pick = function (...args) { if (placePress) return undefined; return pick0.apply(this, args); };
    vp.renderer.domElement.addEventListener("pointerup", () => setTimeout(() => { placePress = false; }, 0));
    const bar = document.querySelector(".viewport .vp-bar") || document.querySelector(".vp-bar");
    if (bar) {
      toolbarBtn = btn("Drivers", () => setShow(!ui.show), { cls: "mini", title: "Show the driver primitives (rotators, sliders, planes)" });
      toolbarBtn.classList.add("drv-show");
      toolbarBtn.classList.toggle("on", ui.show);
      bar.append(toolbarBtn);
    }
    window.addEventListener("keydown", onKey, true);

    listen("project", () => {
      syncLane();
      resolveSelection();
      syncLayer();
      schedulePanel();
      refreshScriptWindow();
      warnUntrusted();
    });
    listen("models", () => { syncLayer(); schedulePanel(); });
    listen("baked", () => warnExportUntrusted());
    listen("frame", () => { updateLayer(); refreshValues(); });
    listen("pose", () => { updateLayer(); refreshValues(); });
    // The viewport attaches its gizmo again on every selection and gizmo-mode change; in Place mode it stays off.
    const keepGizmoOff = () => { if (ui.place) { vp.tc.enabled = false; vp.tcHelper.visible = false; vp.dirty = true; } };
    listen("selection", keepGizmoOff);
    listen("gizmo", keepGizmoOff);
    // On the Drivers tab the DRIVERS rows are scrolled into view (they sit below the rows of the wrestlers).
    listen("tab", () => { if (app.tab === "drivers" && panelDirty) renderPanel(); EXT12.timelineLanes.redraw(); if (app.tab === "drivers") setTimeout(() => EXT12.timelineLanes.reveal("drivers"), 0); });
    EXT12.addInspectorSection("drivers", drivenSection);
    EXT12.driverScriptTrusted = text => isTrusted(text);        // for the FBX restore (editor/ext/fbx-roundtrip.js)
    EXT12.on("history", ev => { try { checkDrivenEdits(ev && ev.type); } catch (err) { report("the check of driven edits failed", err); } });
    EXT12.on("drivers", what => {
      if (what === "status") { schedulePanel(); refreshScriptWindow(); EXT12.timelineLanes.redraw(); refreshDriven(); return; }
      if (what === "select" || what === "place" || what === "trust") { updateLayer(); schedulePanel(); refreshScriptWindow(); EXT12.timelineLanes.redraw(); }
    });

    EXT12.addTab("drivers", "Drivers", buildPanel, { keepOnContactSelect: true });
    syncLane();
    installApi();
    resolveSelection();
    syncLayer();
    // Trust of this tab from before a reload; it is read once the history has settled the tab id (a
    // copy of an open tab takes a new id and so starts without trust). Untrusted scripts are announced
    // after that. A tab that turns out to be a copy later drops what it had.
    const settled = EXT12.tabSettled && typeof EXT12.tabSettled.then === "function" ? EXT12.tabSettled : Promise.resolve(false);
    settled.catch(() => false).then(copy => {
      trustLoaded = true;
      if (!copy && loadTrust()) { recompile(); EXT12.emit("drivers", "trust"); }
      warnUntrusted();
    });
    EXT12.on("tab-id", () => { if (!trusted.size) return; trusted.clear(); saveTrust(); recompile(); EXT12.emit("drivers", "trust"); warnUntrusted(); });
    recompile();
    checkDrivenEdits("start");
  }

  MotionEditor.register("drivers: viewport primitives, assignments and scripts (tab 9)", init);
})();
