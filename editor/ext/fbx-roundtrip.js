/* =====================================================================================
   Motion Editor 1.2: FBX round trip of projects with tracks (design section 6b)
   -------------------------------------------------------------------------------------
   The FBX stays a standard file with one animation stack and one BaseLayer that holds the
   baked composite (base channels + tracks + FK + drivers). Three things are added so that
   such a file can be imported again without losing motion:

   1. Translation of every bone. fk.<bone>.pos acts on every bone (editor/solver-ext.js).
      The character view shows the translation of each bone that has fk.<bone>.pos data,
      and the FBX, GLB and baked JSON writers write a translation track for every bone whose
      baked local translation leaves its rest value (stock: only the root, the pelvis and
      bones without a parent). Projects without such data are written exactly as before.

   2. The block "MotionEditor-Project" (design 6b), written after the three header comment
      lines of the ASCII FBX when "Embed editor data in FBX" is on (default):

        ; MotionEditor-Project-Begin v1 utf8-json-base64
        ; <base64 of UTF-8 JSON, 76 characters per line>
        ; MotionEditor-Project-End

      The JSON (format "motion-editor.fbx-project", version 1) holds the data of the one
      wrestler of that FBX: its channels and defaults (stock, fk.* and ikfk.*), body follow,
      tracks, notifies, driver groups, its contacts, the markers, the clip name, frame rate
      and length, and the hash of the curves. The hash is FNV-1a 64 of the UTF-8 text from
      the line "Objects:" to the end of the file with LF line ends; any change to a curve,
      a bone or a connection changes it. The block consists of comment lines only: no FBX
      object or property is added, so other programs read the file as before.

   3. Import of an FBX through the Animations panel (Import) or io.clipIo.clipsFromFile:
        - block present and hash equal: the editor data is restored exactly (no fit);
        - otherwise (no block, block damaged, or curves changed elsewhere): the stock fit
          to the 45 controls runs, then the remaining difference of every bone is put into
          fk.<bone>.rot and fk.<bone>.pos keys, so the imported clip reproduces the pose of
          the FBX on every frame (residual fit; design target 0.5 cm and 0.5 degree).

   4. Quick Load of such a clip (it holds one wrestler) replaces only what that wrestler owns and the
      data shared by all; the contacts and notifies of the other wrestler stay, as its channels,
      tracks and driver groups do. Importing A.fbx and then B.fbx therefore restores the project.

   5. A block of the other wrestler of the pair (an FBX of B read for A: a file whose name does not
      end on _A or _B is read for the selected wrestler) is turned into the place of the wrestler
      that receives it, by a turn of 180° about the centre of the pair, so the two wrestlers never
      stand inside each other (restored or fitted; an entry imported by an earlier version is turned
      when it is loaded). A file without a block keeps the place of the receiving wrestler.

   Residual fit. Let D[b] be the world rotation of bone b relative to its rest rotation and
   Q[b] the offset of fk.<bone>.rot in world form (Q = R q R^-1, R = rest rotation of b,
   q = Euler YXZ of the key). The solver gives D[b] = X[b] * Q[b], where X[b] carries the
   parent. For a target pose Dt the update that makes the rotation of b relative to its
   parent equal to the target is
        Q'[b] = Q[b] * D[b]^-1 * D[p] * Dt[p]^-1 * Dt[b]          (p = parent of b)
   This is exact where the parent carries the child (FK chains) and is repeated a few times
   because a changed trunk also changes what the IK solve does with the limbs. Translations
   are matched the same way with fk.<bone>.pos (in the axes of the parent). Residual keys
   are written on every frame with linear interpolation, then thinned where a straight line
   between the remaining keys stays within a small tolerance.

   The short names read from `core` are minified identifiers of the 1.0 bundle (INTERNALS
   and WRITABLE in editor-src/build.mjs and editor-src/patches/50-notifies.mjs).
   ===================================================================================== */
(() => {
  const core = MotionEditor.internals;
  const { T, $n } = core;
  const app = T, exportOpts = $n;
  const live = name => (...a) => core[name](...a);
  const listen = live("Ue"), toast = live("at"), el = live("I"), btn = live("Ie"), section = live("zt"), toggle = live("es");
  const mul = live("ft"), conj = live("Tn"), rotate = live("ct"), euler = live("Ar"), toEuler = live("Ii");

  const FORMAT = "motion-editor.fbx-project", FORMAT_VERSION = 1;
  const BEGIN = "; MotionEditor-Project-Begin v1 utf8-json-base64", END = "; MotionEditor-Project-End";
  const HEADER = "; FBX 7.4.0 project file\n; Created by Motion Editor (browser animation editor)\n; ----------------------------------------------------\n";
  const TRANSLATE_TOL = 1e-3;          // cm: a local translation this close to the rest value counts as unchanged
  const FIT = {
    passes: 8,                         // most passes of the residual fit
    rotTol: 0.005, posTol: 0.002,      // degrees / cm: the fit stops when every bone of every frame is this close
    keepRot: 0.01, keepPos: 0.005,     // a residual channel is kept when it exceeds this anywhere
    thinRot: 0.002, thinPos: 0.001,    // tolerance of the key thinning (degrees and cm per component)
    thinLimit: { rot: 0.05, pos: 0.05 }, // largest difference to the file that a thinned result may leave
  };
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const finite = Number.isFinite;
  const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const report = (what, err) => console.error(`Motion Editor FBX round trip: ${what}`, err);

  // ---- settings (per browser; also on the export options so api.exportClip sees them) ------------------
  const PREFS = "motion-editor.fbx-roundtrip.v1";
  const prefs = { embed: true, residual: true };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS) || "{}")); } catch { /* defaults */ }
  const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (err) { toast("The FBX settings could not be stored in this browser; they apply until the page is closed.", "warn"); } };
  exportOpts.embedEditorData = prefs.embed !== false;

  // ---- hashing and base64 -----------------------------------------------------------------------------
  // FNV-1a 64 of the UTF-8 bytes of `text`, as 16 hex digits. The 64-bit product is formed from two
  // 32-bit halves: h * (2^40 + 0x1b3) = h * 0x1b3 + (h << 40) (mod 2^64).
  function fnv64(text) {
    const bytes = new TextEncoder().encode(text);
    let hi = 0xcbf29ce4, lo = 0x84222325;
    for (let i = 0; i < bytes.length; i++) {
      lo = (lo ^ bytes[i]) >>> 0;
      const a = lo * 0x1b3, carry = Math.floor(a / 4294967296);
      hi = (Math.imul(hi, 0x1b3) + carry + (lo << 8)) >>> 0;
      lo = a >>> 0;
    }
    return hi.toString(16).padStart(8, "0") + lo.toString(16).padStart(8, "0");
  }
  // The part of an FBX text that the hash covers: from the line "Objects:" to the end, LF line ends.
  function curvesText(text) {
    const s = text.replace(/\r\n?/g, "\n"), at = s.indexOf("\nObjects:");
    return at < 0 ? null : s.slice(at + 1);
  }
  const curvesHash = text => { const body = curvesText(text); return body === null ? null : "fnv1a64:" + fnv64(body); };
  function toBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function fromBase64(b64) {
    const s = atob(b64), bytes = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }

  // ---- 1. translation of every bone ---------------------------------------------------------------------
  // The stock flags of a character view (root, pelvis, bones without a parent), recorded when the
  // view receives its rig. The flags of the view itself also include the bones with fk.<bone>.pos data.
  const stockFlags = new WeakMap();
  const Vp = core.Vp, setRig0 = Vp.prototype.setRig;
  Vp.prototype.setRig = function (rig) {
    setRig0.call(this, rig);
    stockFlags.set(this, this.translate.slice());
  };
  const stockOf = view => stockFlags.get(view) || view.translate.slice();

  // Bones of wrestler ci whose translation the solver changes (fk.<bone>.pos with data, after tracks
  // and drivers are folded in).
  function fkPosBones(ci) {
    const out = new Set();
    let p = app.project;
    try { p = EXT12.compile(app.project) || app.project; } catch (err) { report("the project could not be compiled", err); }
    const c = p.chars[ci];
    if (!c) return out;
    for (const src of [c.channels || {}, c.base || {}]) {
      for (const id of Object.keys(src)) {
        const parsed = EXT12.parseId(id);
        if (!parsed || parsed.kind !== "pos") continue;
        const v = src === c.channels ? null : src[id];
        if (v && !(v[0] || v[1] || v[2])) continue;                        // a zero default does nothing
        out.add(parsed.bone);
      }
    }
    return out;
  }
  // Viewport: the stock flags plus every bone with fk.<bone>.pos data. A bone that loses its flag goes
  // back to its rest position (the view writes positions only for flagged bones).
  function updateViewFlags() {
    (app.rigs || []).forEach((R, ci) => {
      const view = R && R.view;
      if (!view || !view.translate) return;
      const stock = stockOf(view), names = view.bones.map(b => b.name), want = fkPosBones(ci);
      let changed = false;
      for (let b = 0; b < view.n; b++) {
        const flag = stock[b] || want.has(names[b]) ? 1 : 0;
        if (view.translate[b] === flag) continue;
        view.translate[b] = flag; changed = true;
        if (!flag) view.bones[b].position.copy(view.restLocal[b].p);
      }
      if (changed && app.pose && window.__editor.vp) { window.__editor.vp.applyPose(app.pose); window.__editor.vp.dirty = true; }
    });
  }

  // Export: the stock flags plus every bone whose baked local translation differs from its rest value
  // on some frame. Cached per bake.
  const exportCache = new WeakMap();
  function exportFlags(baked, ci) {
    let per = exportCache.get(baked);
    const key = `${ci}|${exportOpts.space}|${exportOpts.rootMotion}`;
    if (per && per[key]) return per[key];
    const view = app.rigs[ci].view, n = view.n, flags = stockOf(view).slice(), saved = view.translate.slice();
    let tr;
    view.translate.fill(1);
    try { tr = core.rm(baked, ci); } finally { view.translate.set(saved); }
    for (let b = 0; b < n; b++) {
      if (flags[b]) continue;
      const r = view.restLocal[b].p, ws = view.ws[b] || 1;
      for (let f = 0; f < tr.count; f++) {
        const o = f * n * 3 + b * 3;
        if (Math.max(Math.abs(tr.p[o] - r.x), Math.abs(tr.p[o + 1] - r.y), Math.abs(tr.p[o + 2] - r.z)) * ws > TRANSLATE_TOL) { flags[b] = 1; break; }
      }
    }
    if (!per) exportCache.set(baked, per = {});
    per[key] = flags;
    return flags;
  }
  // Runs fn with the export flags on the views of the given wrestlers; returns what fn returns. For an
  // async writer, the flags are read before its first await, so they are restored once it returns.
  function withExportFlags(baked, cis, fn) {
    const saved = cis.map(ci => { const v = app.rigs[ci].view; const s = v.translate.slice(); v.translate.set(exportFlags(baked, ci)); return s; });
    try { return fn(); } finally { cis.forEach((ci, i) => app.rigs[ci].view.translate.set(saved[i])); }
  }
  // Names of the bones that receive a translation curve beyond the stock set (for the panel and the checks).
  function extraTranslated(baked, ci) {
    const view = app.rigs[ci].view, stock = stockOf(view), flags = exportFlags(baked, ci);
    return view.bones.filter((b, i) => flags[i] && !stock[i]).map(b => b.name);
  }

  const fbx0 = core.am, glb0 = core.om, bakedJson0 = core.lm;
  // FBX text of one wrestler: extra translation curves, then the editor data block.
  core.am = function (baked, ci) {
    let text = withExportFlags(baked, [ci], () => fbx0(baked, ci));
    if (exportOpts.embedEditorData !== false) {
      try { text = embedBlock(text, baked, ci); } catch (err) { report("the editor data could not be embedded", err); toast(`The editor data could not be added to the FBX of ${app.project.chars[ci].name}: ${err.message}. The FBX is written without it.`, "warn"); }
    }
    return text;
  };
  core.om = function (baked, ci) { return withExportFlags(baked, [ci], () => glb0(baked, ci)); };
  core.lm = function (baked) { return withExportFlags(baked, app.project.chars.map((c, i) => i), () => bakedJson0(baked)); };

  // ---- 2. the MotionEditor-Project block ----------------------------------------------------------------
  // The data of wrestler ci as written into its FBX.
  function projectDoc(baked, ci, hash) {
    const p = app.project, c = p.chars[ci], id = c.id, R = app.rigs[ci];
    const mine = list => clone((list || []).filter(x => isObj(x) && x.char === id));
    return {
      format: FORMAT, version: FORMAT_VERSION, generator: `Motion Editor ${MotionEditor.version}`,
      clip: { name: p.name, take: p.take || "", fps: p.fps, length: p.length, exportFps: baked.fps, step: baked.step || 1, frames: baked.count,
        space: exportOpts.space, rootMotion: !!exportOpts.rootMotion },
      character: { id, name: c.name, index: ci, skeleton: (R && R.source) || "builtin", bones: R && R.view ? R.view.n : null, scale: R && R.rig ? R.rig.scale : 1 },
      channels: clone(c.channels || {}), base: clone(c.base || {}), follow: clone(c.follow || null),
      tracks: mine(p.tracks),
      notifies: clone((p.notifies || []).filter(n => isObj(n) && (n.char === undefined || n.char === id))),
      drivers: { groups: mine(p.drivers && p.drivers.groups).map(g => ({ ...g, trusted: false })) },
      contacts: mine(p.contacts),
      markers: clone(p.markers || []),
      curves: { hash, covers: "UTF-8 text from the line 'Objects:' to the end of the file, LF line ends" },
    };
  }
  function blockLines(doc) {
    const b64 = toBase64(JSON.stringify(doc)), lines = [BEGIN];
    for (let i = 0; i < b64.length; i += 76) lines.push("; " + b64.slice(i, i + 76));
    lines.push(END);
    return lines.join("\n") + "\n";
  }
  function embedBlock(text, baked, ci) {
    if (!text.startsWith(HEADER)) throw new Error("the FBX writer produced an unexpected header");
    const hash = curvesHash(text);
    if (!hash) throw new Error("the FBX text has no Objects section");
    return HEADER + blockLines(projectDoc(baked, ci, hash)) + text.slice(HEADER.length);
  }
  // Reads the block of an FBX text: { doc, hash (of the file), hashOk } | { error } | null (no block).
  function readBlock(text) {
    const s = text.replace(/\r\n?/g, "\n"), a = s.indexOf(BEGIN + "\n");
    if (a < 0) return null;
    const b = s.indexOf("\n" + END, a);
    if (b < 0) return { error: "the block has no end line" };
    const body = s.slice(a + BEGIN.length + 1, b).split("\n");
    if (body.some(l => !/^; [A-Za-z0-9+/=]*$/.test(l))) return { error: "the block contains a line that is not base64" };
    let doc;
    try { doc = JSON.parse(fromBase64(body.map(l => l.slice(2)).join(""))); } catch (err) { return { error: `the block cannot be decoded (${err.message})` }; }
    if (!isObj(doc) || doc.format !== FORMAT || !(doc.version >= 1) || !isObj(doc.clip) || !isObj(doc.channels)) return { error: "the block is not Motion Editor project data" };
    if (doc.version > FORMAT_VERSION) return { error: `the block was written by a newer Motion Editor (version ${doc.version})` };
    const hash = curvesHash(s);
    return { doc, hash, hashOk: !!hash && !!doc.curves && doc.curves.hash === hash };
  }

  // A library clip (the format of nM / Quick Load: wrestlers by index) from a block, for wrestler ci.
  function restoreClip(doc, fileName, ci) {
    const p = app.project, here = p.chars.map(c => c.id), srcId = doc.character && doc.character.id;
    // The other wrestler of a grip: the wrestler of this project with that id, else the other one.
    const other = id => { const i = here.indexOf(id); return i >= 0 && i !== ci ? i : here.length === 2 ? 1 - ci : -1; };
    const contacts = [];
    for (const k of doc.contacts || []) {
      const c = clone(k);
      c.char = ci;
      if (c.type === "grip") { const t = other(c.tChar); if (t < 0) continue; c.tChar = t; }
      contacts.push(c);
    }
    const toIndex = list => clone(list || []).map(x => ({ ...x, char: ci }));
    const clip = {
      // The clip keeps the name it was exported with (the file is named after clip and wrestler).
      name: (typeof doc.clip.name === "string" && doc.clip.name) || fileName.replace(/\.[^.]+$/, ""), fps: doc.clip.fps, length: doc.clip.length, scale: (doc.character && doc.character.scale) || 1,
      chars: p.chars.map((c, i) => (i === ci ? { channels: clone(doc.channels), base: clone(doc.base || {}), follow: clone(doc.follow) || null } : null)),
      contacts, indexContacts: true, markers: clone(doc.markers || []),
      tracks: toIndex(doc.tracks),
      notifies: clone(doc.notifies || []).map(n => { if (n.char !== undefined) n.char = ci; return n; }),
      drivers: { groups: toIndex(doc.drivers && doc.drivers.groups) },
      // at: the wrestler whose place the clip holds (Quick Load checks it, placeForLoad below)
      imported: true, restored: { from: srcId || null, clip: doc.clip.name, hash: doc.curves && doc.curves.hash, at: here[ci] },
    };
    // The block of the other wrestler: its placement is turned into the place of wrestler ci.
    const src = sourceIndex(doc);
    if (crosses(src, ci)) { turnWrestler(clip.chars[ci], ci, clip.tracks, clip.contacts); clip.restored.turned = here[src]; }
    return clip;
  }

  // ---- placement of a clip of one wrestler on the other wrestler ---------------------------------------------
  // The two wrestlers of a pair stand in two places that a turn of 180° about the centre of the pair (the origin of
  // the mat) carries into each other: in the library A at root.pos [0, 0, -70] with yaw 0, B at [0, 0, 70] with yaw
  // 180. A clip of one wrestler that is loaded onto the other one (a file without _A / _B at the end of its name,
  // read for the selected wrestler; an entry imported by an earlier version) is turned into the place of the
  // wrestler that receives it, so the two never stand inside each other. The turn changes the rest value and every
  // key of
  //   root.pos                                   x and z negated (the height stays)
  //   root.yaw                                   + 180 or - 180, whichever keeps the value on frame 0 in -180..180
  //   fk.<bone>.pos of a bone without a parent   x and z negated (world axes)
  // in the base layer and in the tracks of the wrestler (an additive track holds offsets: its position offsets
  // turn, its yaw offsets stay), and the pins of the wrestler (mat anchor, hand orientation, foot yaw). Everything
  // else of a wrestler is relative to its root and turns with it; a grip is relative to the other wrestler.
  const Q_TURN = [0, 1, 0, 0];                                  // 180° about the vertical axis
  const turnVec = v => (Array.isArray(v) && v.length === 3 && v.every(finite) ? [v[0] ? -v[0] : 0, v[1], v[2] ? -v[2] : 0] : v);
  const turnYaw = y => (y + 180 > 180 ? -180 : 180);         // the change of yaw y
  const turnedPlacement = q => ({ pos: turnVec(q.pos), yaw: q.yaw + turnYaw(q.yaw) });
  function turnIds(ci) {
    const R = app.rigs[ci], skel = R && (R.skel || (R.rig && R.rig.skel));
    const free = skel && Array.isArray(skel.names) ? skel.names.filter((n, i) => !(skel.parent[i] >= 0)) : ["root"];
    return { pos: ["root.pos", ...free.map(n => `fk.${n}.pos`)], yaw: ["root.yaw"] };
  }
  // Turns wrestler ci of a clip (library format): own = { channels, base }; tracks and contacts may hold other
  // wrestlers too (by index or id), only those of ci are turned. Returns the change of yaw.
  function turnWrestler(own, ci, tracks = [], contacts = []) {
    const ids = turnIds(ci), all = [...ids.pos, ...ids.yaw], id = app.project.chars[ci].id, mine = x => isObj(x) && (x.char === ci || x.char === id);
    const d = turnYaw(rootPlacement(own.channels || {}, own.base || {}).yaw);
    const value = (cid, v, additive) => (ids.pos.includes(cid) ? turnVec(v) : !additive && finite(v) ? v + d : v);
    const layer = (channels, base, additive) => {
      for (const cid of all) {
        if (base && base[cid] !== undefined) base[cid] = value(cid, base[cid], additive);
        const ch = channels && channels[cid];
        if (ch && Array.isArray(ch.keys)) for (const k of ch.keys) k.v = value(cid, k.v, additive);
      }
    };
    own.channels = own.channels || {}; own.base = own.base || {};
    layer(own.channels, own.base, false);
    for (const t of tracks || []) if (mine(t) && isObj(t.channels)) layer(t.channels, null, t.mode === "additive");
    for (const c of contacts || []) {
      if (!mine(c) || c.type === "grip") continue;
      if (Array.isArray(c.pos)) c.pos = turnVec(c.pos);
      if (Array.isArray(c.rot) && c.rot.length === 4 && c.rot.every(finite)) c.rot = mul(Q_TURN, c.rot);
      if (finite(c.yaw)) c.yaw += d;
    }
    return d;
  }
  // Index in this project of the wrestler a block was written for (by id, else by index); -1 when unknown.
  function sourceIndex(doc) {
    const ch = (doc && doc.character) || {}, here = app.project.chars, byId = here.findIndex(c => c.id === ch.id);
    if (byId >= 0) return byId;
    return Number.isInteger(ch.index) && ch.index >= 0 && ch.index < here.length ? ch.index : -1;
  }
  // A clip of wrestler src read for wrestler ci of a pair goes to the other place.
  const crosses = (src, ci) => app.project.chars.length === 2 && src >= 0 && src !== ci;
  const nameOfId = id => { const c = app.project.chars.find(x => x.id === id); return c ? c.name : String(id); };

  // Quick Load and Insert: a restored clip of one wrestler whose data sits at another wrestler than the one whose
  // place it holds (restored.at; restored.from for an entry imported by an earlier version, which read the file for
  // the selected wrestler without turning it) is turned on a copy. Any other clip is returned as it is.
  function placeForLoad(clip) {
    if (!isObj(clip) || !isObj(clip.restored) || !Array.isArray(clip.chars)) return clip;
    const here = app.project.chars.map(c => c.id), held = clip.chars.map((c, i) => (c ? i : -1)).filter(i => i >= 0 && i < here.length);
    if (here.length !== 2 || held.length !== 1) return clip;
    const k = held[0], placed = clip.restored.at !== undefined ? clip.restored.at : clip.restored.from, src = here.indexOf(placed);
    if (!crosses(src, k)) return clip;
    const copy = clone(clip);
    turnWrestler(copy.chars[k], k, copy.tracks, copy.contacts);
    copy.restored.at = here[k]; copy.restored.turned = placed;
    return copy;
  }

  // ---- 3. import -------------------------------------------------------------------------------------------
  const isAsciiFbx = bytes => {
    const head = new TextDecoder("latin1").decode(bytes.subarray(0, Math.min(bytes.length, 64)));
    return !head.startsWith("Kaydara FBX Binary") && /^\s*(;|FBXHeaderExtension)/.test(head);
  };
  const clipsFromFile0 = core.Yp;
  core.Yp = async function (file, ci, step) {
    if (!file || !/\.fbx$/i.test(file.name || "")) return clipsFromFile0(file, ci, step);
    let found = null;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (isAsciiFbx(bytes)) found = readBlock(new TextDecoder("utf-8").decode(bytes));
    } catch (err) { report("the FBX could not be read as text", err); }
    if (found && found.error) toast(`${file.name}: the Motion Editor data in the FBX is not usable (${found.error}); the animation is fitted instead.`, "warn");
    else if (found && !found.hashOk) toast(`${file.name}: the curves were changed after the export, so the embedded editor data no longer matches; the animation is fitted instead (its notifies and markers are kept).`, "warn");
    else if (found) {
      const clip = restoreClip(found.doc, file.name, ci), d = found.doc;
      const what = [`${Object.keys(d.channels).length} channels`, d.tracks.length && `${d.tracks.length} track${d.tracks.length === 1 ? "" : "s"}`,
        d.notifies.length && `${d.notifies.length} notif${d.notifies.length === 1 ? "y" : "ies"}`, d.drivers.groups.length && `${d.drivers.groups.length} driver group${d.drivers.groups.length === 1 ? "" : "s"}`].filter(Boolean);
      toast(`${file.name}: editor data restored for ${app.project.chars[ci].name} (${what.join(", ")}); the curves match the export.`
        + (clip.restored.turned ? ` It was made for ${nameOfId(clip.restored.turned)}, so it is turned into the place of ${app.project.chars[ci].name}.` : ""));
      // Scripts of the file are not trusted in this tab (unless their text is): until they are, the
      // restored clip lacks their motion, so the user is told which ones.
      const trusted = typeof EXT12.driverScriptTrusted === "function" ? EXT12.driverScriptTrusted : () => false;
      const blocked = (d.drivers.groups || []).filter(g => isObj(g) && g.enabled !== false && g.scriptEnabled !== false && typeof g.script === "string" && g.script.trim() && !trusted(g.script));
      if (blocked.length) toast(`${file.name}: ${blocked.length === 1 ? `the script of driver group “${blocked[0].name}” does` : `${blocked.length} driver scripts (${blocked.map(g => `“${g.name}”`).join(", ")}) do`} not run until you trust ${blocked.length === 1 ? "it" : "them"}, so the motion differs from the FBX until then: Drivers tab (9), “Trust scripts in this project”.`, "warn");
      lastImport = { file: file.name, mode: "restored", hash: found.hash, source: d.character && d.character.id, turned: clip.restored.turned || null, untrustedScripts: blocked.map(g => g.name) };
      return [clip];
    }
    pendingDoc = found && found.doc ? found.doc : null;
    let clips;
    try { clips = await clipsFromFile0(file, ci, step); } finally { pendingDoc = null; }
    // The block of an FBX whose curves were changed still holds the notifies and markers of the clip:
    // they do not depend on the curves, so the fitted clip keeps them.
    if (found && found.doc && Array.isArray(clips)) for (const clip of clips) {
      const d = found.doc, k = finite(clip.fps) && finite(d.clip.fps) && d.clip.fps > 0 ? clip.fps / d.clip.fps : 1, at = f => Math.round(f * k);
      clip.notifies = clone(d.notifies || []).map(n => ({ ...n, f: at(n.f), dur: at(n.dur || 0), ...(n.char !== undefined ? { char: ci } : {}) }));
      clip.markers = clone(d.markers || []).map(m => ({ ...m, f: at(m.f) }));
    }
    return clips;
  };
  let pendingDoc = null;               // the block of an FBX that is fitted because its curves changed

  // The stock fit to the 45 controls, followed by the residual fit (when enabled).
  const fit0 = core.nM;
  let lastImport = null;
  core.nM = async function (anim, ci, step) {
    const doc = pendingDoc;
    const clip = await (step === undefined ? fit0(anim, ci) : fit0(anim, ci, step));
    let anchor = null;
    try { anchor = reanchor(clip, ci, doc); } catch (err) { report("the fitted clip could not be placed", err); }
    if (anchor && anchor.turned) toast(`${clip.name}: the file was made for ${nameOfId(anchor.turned)}, so the fitted clip is turned into the place of ${app.project.chars[ci].name}.`);
    else if (anchor) toast(`${clip.name}: the file is in the wrestler's own space (root at the origin); the fitted clip is placed where ${app.project.chars[ci].name} ${doc ? "was when it was exported" : "starts in this project"}.`);
    if (prefs.residual === false) { lastImport = { file: clip.name, mode: "fitted", residual: null, placed: !!anchor, turned: (anchor && anchor.turned) || null }; return clip; }
    try {
      const res = await residualFit(clip, anim, ci, { anchor });
      clip.fit = res;
      lastImport = { file: clip.name, mode: "fitted", residual: res, placed: !!anchor, turned: (anchor && anchor.turned) || null };
      if (res.channels.length) toast(`${clip.name}: ${res.channels.length} FK channel${res.channels.length === 1 ? "" : "s"} added so the clip follows the file (largest difference ${res.maxPos.toFixed(2)} cm, ${res.maxRot.toFixed(2)}°).`);
      if (res.maxPos > 0.5 || res.maxRot > 0.5) toast(`${clip.name}: the fit leaves up to ${res.maxPos.toFixed(2)} cm and ${res.maxRot.toFixed(2)}° of difference to the file.`, "warn");
    } catch (err) {
      report("the residual fit failed", err);
      toast(`${clip.name}: only the stock fit to the controls was used (${err.message}); motion outside the controls may be missing.`, "warn");
    }
    return clip;
  };

  // An FBX exported in the wrestler's own space (Bake & Export, "Own actor origin") has its root at the
  // origin, facing +Z, on frame 0. Fitted as it is, the wrestler would jump to the origin of the
  // project. The fitted root (root.pos, root.yaw) is therefore moved and turned so that frame 0 is
  // where the wrestler was: the placement of the embedded data when the file has a block (its curves
  // changed), else the placement of the wrestler in this project on frame 0. A file whose root does
  // not start at the origin is left as it is. A block of the other wrestler of the pair is turned into
  // the place of wrestler ci (turnWrestler above): in own space its placement, in the space of the scene
  // the fitted root itself. Returns the transform { R, from, to, turned } (world: x -> to + R (x - from);
  // turned: the id of the wrestler the file was made for, or null) or null.
  const evalAt = live("an"), evalChannel = live("UM");
  function rootPlacement(channels, base, f = 0) {
    const pos = evalChannel(channels["root.pos"], (base && base["root.pos"]) || [0, 0, 0], f, "vec3");
    const yaw = evalChannel(channels["root.yaw"], base && finite(base["root.yaw"]) ? base["root.yaw"] : 0, f, "num");
    return { pos, yaw };
  }
  function reanchor(clip, ci, doc) {
    const own = clip && clip.chars && clip.chars[ci], c = app.project.chars[ci], R = app.rigs[ci] && app.rigs[ci].rig;
    if (!own || !c || !R) return null;
    const src = doc ? sourceIndex(doc) : -1, turn = crosses(src, ci);
    const from = rootPlacement(own.channels || {}, own.base || {});
    let to;
    if (doc && doc.clip && doc.clip.space !== "own") {
      if (!turn) return null;
      to = turnedPlacement(from);
    } else {
      if (Math.hypot(from.pos[0], from.pos[2]) > 1 || Math.abs(((from.yaw % 360) + 540) % 360 - 180) > 1) return null;
      to = doc ? rootPlacement(doc.channels || {}, doc.base || {}) : { pos: evalAt(c, "root.pos", 0), yaw: evalAt(c, "root.yaw", 0) };
      if (turn) to = turnedPlacement(to);
    }
    if (Math.hypot(to.pos[0] - from.pos[0], to.pos[2] - from.pos[2]) < 1e-6 && Math.abs(to.yaw - from.yaw) < 1e-6) return null;
    const dy = to.yaw - from.yaw, q = euler([0, dy, 0]);
    const rest = R.skel.pos[R.skel.parent.indexOf(-1) >= 0 ? R.skel.parent.indexOf(-1) : 0] || [0, 0, 0];
    const wFrom = [rest[0] + from.pos[0], rest[1] + from.pos[1], rest[2] + from.pos[2]], wTo = [rest[0] + to.pos[0], rest[1] + from.pos[1], rest[2] + to.pos[2]];
    // Height stays as fitted (the own space keeps it); x and z and the heading move.
    const map = v => { const w = rotate(q, [rest[0] + v[0] - wFrom[0], rest[1] + v[1] - wFrom[1], rest[2] + v[2] - wFrom[2]]); return [wTo[0] + w[0] - rest[0], wTo[1] + w[1] - rest[1], wTo[2] + w[2] - rest[2]].map(x => +x.toFixed(4)); };
    own.channels = own.channels || {}; own.base = own.base || {};
    const pos = own.channels["root.pos"], yaw = own.channels["root.yaw"];
    if (pos && Array.isArray(pos.keys) && pos.keys.length) for (const k of pos.keys) k.v = map(k.v);
    else own.base["root.pos"] = map(from.pos);
    if (yaw && Array.isArray(yaw.keys) && yaw.keys.length) for (const k of yaw.keys) k.v = +(k.v + dy).toFixed(4);
    else own.base["root.yaw"] = +(from.yaw + dy).toFixed(4);
    return { R: q, from: wFrom, to: wTo, turned: turn ? app.project.chars[src].id : null };
  }

  // World pose of every bone of the file on frames 0..length (D relative to the rest rotation, as the solver).
  async function filePoses(anim, ci, length, fps) {
    const inst = await core.kx(ci), restQ = app.rigs[ci].rig.skel.quat, mixer = new core.Il(inst.model), out = [];
    mixer.clipAction(anim).play();
    try {
      for (let f = 0; f <= length; f++) {
        mixer.setTime(Math.min(f / fps, Math.max(0, anim.duration - 1e-4)));
        inst.wrapper.updateMatrixWorld(true);
        const g = core.Ux(inst.bones);
        out.push({ D: g.quat.map((q, b) => qNorm(mul(q, conj(restQ[b])))), P: g.pos });
      }
    } finally { mixer.stopAllAction(); }
    return out;
  }
  // Quaternions of the solver are not always of unit length (a few 1e-6), so both helpers normalise.
  const qNorm = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
  const qAngle = (a, b) => {
    const d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]) / ((Math.hypot(a[0], a[1], a[2], a[3]) * Math.hypot(b[0], b[1], b[2], b[3])) || 1);
    return 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI;
  };
  const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const vLen = v => Math.hypot(v[0], v[1], v[2]);
  const unwrap = (prev, v) => v.map((x, i) => { while (x - prev[i] > 180) x -= 360; while (x - prev[i] < -180) x += 360; return x; });
  // Drops keys where a straight line between the kept neighbours stays within tol of every frame value.
  function thin(values, tol) {
    const keep = [0];
    let a = 0;
    for (let b = 2; b < values.length; b++) {
      let ok = true;
      for (let i = a + 1; i < b && ok; i++) {
        const t = (i - a) / (b - a);
        for (let k = 0; k < 3; k++) if (Math.abs(values[a][k] + (values[b][k] - values[a][k]) * t - values[i][k]) > tol) { ok = false; break; }
      }
      if (!ok) { keep.push(b - 1); a = b - 1; }
    }
    if (values.length > 1) keep.push(values.length - 1);
    return keep;
  }

  async function residualFit(clip, anim, ci, { trace = null, anchor = null } = {}) {
    const t0 = performance.now(), p = app.project, fps = p.fps, length = clip.length, rigs = app.rigs.map(R => R.rig);
    const rig = rigs[ci], n = rig.skel.names.length, parent = rig.skel.parent, names = rig.skel.names, restQ = rig.skel.quat;
    const followers = new Set((rig.followers || []).map(x => x.bone));
    const target = await filePoses(anim, ci, length, fps);
    // The file placed as the fitted root was (reanchor): every bone moved and turned the same way.
    if (anchor) for (const fr of target) {
      fr.D = fr.D.map(d => qNorm(mul(anchor.R, d)));
      fr.P = fr.P.map(P => { const w = rotate(anchor.R, vSub(P, anchor.from)); return [anchor.to[0] + w[0], anchor.to[1] + w[1], anchor.to[2] + w[2]]; });
    }
    const own = clip.chars[ci], id = p.chars[ci].id;
    // The wrestler as Quick Load would leave it: the clip's channels, the clip's defaults over the
    // stock defaults of this wrestler, no tracks, driver groups or contacts.
    const stockBase = Object.fromEntries(Object.entries(p.chars[ci].base || {}).filter(([k]) => !EXT12.isExtId(k)));
    const order = [...Array(n).keys()].sort((a, b) => depth(a) - depth(b));
    function depth(b) { let d = 0; for (let q = parent[b]; q >= 0; q = parent[q]) d++; return d; }
    const Q = target.map(() => new Array(n).fill(null)), V = target.map(() => new Array(n).fill(null));
    const channelsWith = () => {
      const ch = { ...own.channels };
      for (let b = 0; b < n; b++) {
        if (followers.has(b)) continue;
        if (Q.some(fr => fr[b])) {
          let prev = [0, 0, 0];
          ch[`fk.${names[b]}.rot`] = { interp: "linear", keys: Q.map((fr, f) => { const q = fr[b] || [0, 0, 0, 1], v = unwrap(prev, toEuler(mul(mul(conj(restQ[b]), q), restQ[b]))); prev = v; return { f, v }; }) };
        }
        if (V.some(fr => fr[b])) ch[`fk.${names[b]}.pos`] = { interp: "linear", keys: V.map((fr, f) => ({ f, v: fr[b] ? fr[b].slice() : [0, 0, 0] })) };
      }
      return ch;
    };
    const solveAll = channels => {
      const chars = p.chars.map((c, i) => (i !== ci ? c : { ...c, channels, base: { ...stockBase, ...own.base }, follow: { ...c.follow, ...(own.follow || {}) } }));
      const proj = { ...p, chars, length, contacts: [], tracks: (p.tracks || []).filter(t => t.char !== id),
        drivers: { ...(p.drivers || {}), groups: ((p.drivers && p.drivers.groups) || []).filter(g => g.char !== id) } };
      // An isolated compile: the fit must not replace the compiled project, the status of the driver
      // groups or what they keep for the project on screen.
      const S = core.To(EXT12.compileIsolated ? EXT12.compileIsolated(proj) : proj, rigs), out = [];
      for (let f = 0; f <= length; f++) out.push(core.Eo(S, f, { diag: false }).poses[ci]);
      return out;
    };
    const measure = solved => {
      let maxRot = 0, maxPos = 0, rotAt = null, posAt = null;
      solved.forEach((s, f) => {
        for (let b = 0; b < n; b++) {
          const r = qAngle(s.D[b], target[f].D[b]), d = vLen(vSub(s.pos[b], target[f].P[b]));
          if (r > maxRot) { maxRot = r; rotAt = `${names[b]}@${f}`; }
          if (d > maxPos) { maxPos = d; posAt = `${names[b]}@${f}`; }
        }
      });
      if (trace) trace.push({ maxRot, rotAt, maxPos, posAt });
      return { maxRot, maxPos };
    };
    let passes = 0, err = null;
    for (; passes < FIT.passes; passes++) {
      const solved = solveAll(channelsWith());
      err = measure(solved);
      if (err.maxRot <= FIT.rotTol && err.maxPos <= FIT.posTol) break;
      const posPass = err.maxRot <= 0.05;                         // translations once the rotations agree
      solved.forEach((s, f) => {
        const tg = target[f];
        for (const b of order) {
          if (followers.has(b)) continue;
          const pa = parent[b];
          // Q' = Q * D^-1 * D[p] * Dt[p]^-1 * Dt
          const Db = qNorm(s.D[b]), rel = qNorm(pa >= 0 ? mul(mul(conj(Db), qNorm(s.D[pa])), mul(conj(tg.D[pa]), tg.D[b])) : mul(conj(Db), tg.D[b]));
          if (qAngle(rel, [0, 0, 0, 1]) > 1e-7) Q[f][b] = qNorm(mul(Q[f][b] || [0, 0, 0, 1], rel));
          if (!posPass) continue;
          // The part of the position error that the parent's own correction does not explain, in parent axes.
          const e = vSub(vSub(tg.P[b], s.pos[b]), pa >= 0 ? vSub(tg.P[pa], s.pos[pa]) : [0, 0, 0]);
          if (vLen(e) < 1e-6) continue;
          const local = pa >= 0 ? rotate(conj(restQ[pa]), rotate(conj(s.D[pa]), e)) : e;
          V[f][b] = V[f][b] ? [V[f][b][0] + local[0], V[f][b][1] + local[1], V[f][b][2] + local[2]] : local;
        }
      });
    }
    // Keep the channels that matter. Their keys are thinned where a straight line between the remaining
    // keys stays within FIT.thinRot / FIT.thinPos; when the thinned result misses the file by more than
    // FIT.thinLimit (a small change of a trunk bone moves the shoulders, and the arm IK then turns the
    // whole arm), the keys of every frame are kept instead.
    const full = channelsWith(), exact = {}, thinned = {};
    for (const cid of Object.keys(full)) {
      if (own.channels[cid] === full[cid]) continue;                 // a channel of the stock fit
      const keys = full[cid].keys, isRot = cid.endsWith(".rot");
      const peak = Math.max(...keys.map(k => Math.max(Math.abs(k.v[0]), Math.abs(k.v[1]), Math.abs(k.v[2]))));
      if (peak < (isRot ? FIT.keepRot : FIT.keepPos)) continue;
      const rounded = keys.map(k => ({ f: k.f, v: k.v.map(x => +x.toFixed(4)) }));
      exact[cid] = { interp: "linear", keys: rounded };
      thinned[cid] = { interp: "linear", keys: thin(rounded.map(k => k.v), isRot ? FIT.thinRot : FIT.thinPos).map(i => rounded[i]) };
    }
    let final = measure(solveAll({ ...own.channels, ...thinned })), chosen = thinned, thin_ = true;
    if (final.maxPos > FIT.thinLimit.pos || final.maxRot > FIT.thinLimit.rot) { chosen = exact; thin_ = false; final = measure(solveAll({ ...own.channels, ...exact })); }
    Object.assign(own.channels, chosen);
    const kept = Object.keys(chosen).sort();
    return { passes: passes + 1, channels: kept, keys: kept.reduce((a, cid) => a + chosen[cid].keys.length, 0), thinned: thin_,
      maxPos: +final.maxPos.toFixed(4), maxRot: +final.maxRot.toFixed(4), ms: Math.round(performance.now() - t0) };
  }

  // ---- 4. Quick Load of a clip for some wrestlers ------------------------------------------------------------
  // A restored or fitted FBX is a clip of one wrestler (chars[i] is null for the others). The core then
  // replaces the channels of that wrestler only, and the foundation (EXT12.applyExtras) keeps the
  // tracks and driver groups of the others; the stock Quick Load, however, replaces every contact and
  // the foundation every notify. Restoring A.fbx and then B.fbx would lose what A owns, so a clip of
  // some wrestlers replaces only what belongs to them and the data shared by all (markers, notifies
  // without a wrestler); contacts owned by another wrestler and notifies limited to another wrestler
  // stay. A clip with data for every wrestler replaces everything, as before.
  //   The core assigns the contacts of the clip before it calls EXT12.applyExtras (and commits right
  //   after), so the wrapper of Quick Load (uo) hands the previous contacts to that call.
  //   A fitted clip carries no markers and no notifies (the stock fit makes none): Quick Load of it
  //   keeps those of the project instead of removing them. A clip of some wrestlers puts its tracks
  //   and driver groups where those of its wrestlers were in the lists, so a restore keeps the order.
  //   A restored clip placed for another wrestler than the one it holds data for is turned first
  //   (placeForLoad), by Quick Load, Open Copy, the chain drawer (dry Quick Load) and Insert.
  let previousContacts = null, previousMarkers = null, keepShared = { markers: false, notifies: false };
  const quickLoad0 = core.uo;
  core.uo = function (...args) {
    const clip = args[0] = placeForLoad(args[0]);
    previousContacts = app.project.contacts; previousMarkers = app.project.markers;
    keepShared = { markers: isObj(clip) && clip.imported && !Array.isArray(clip.markers), notifies: isObj(clip) && clip.imported && !Array.isArray(clip.notifies) };
    try { return quickLoad0.apply(this, args); } finally { previousContacts = null; previousMarkers = null; keepShared = { markers: false, notifies: false }; }
  };
  const insert0 = core.qx;
  core.qx = function (clip, ...rest) { return insert0.call(this, placeForLoad(clip), ...rest); };
  // `after` with the entries of the loaded wrestlers in the places of their predecessors in `before`:
  // the k-th new entry of a wrestler takes the place of its k-th old entry, further new entries follow
  // its last old entry (a restore gives back the list it was exported from).
  function inPlace(before, after, loaded) {
    if (!Array.isArray(before) || !Array.isArray(after)) return after;
    const fresh = new Map();
    for (const x of after) if (isObj(x) && loaded.has(x.char) && !before.includes(x)) { if (!fresh.has(x.char)) fresh.set(x.char, []); fresh.get(x.char).push(x); }
    const lastOld = new Map();
    before.forEach((x, i) => { if (isObj(x) && loaded.has(x.char)) lastOld.set(x.char, i); });
    const out = [];
    before.forEach((x, i) => {
      if (!isObj(x)) return;
      if (loaded.has(x.char)) {
        const list = fresh.get(x.char) || [];
        if (list.length) out.push(list.shift());
        if (lastOld.get(x.char) === i) out.push(...list.splice(0));
        return;
      }
      if (after.includes(x)) out.push(x);
    });
    for (const x of after) if (!out.includes(x)) out.push(x);
    return out;
  }
  const applyExtras0 = EXT12.applyExtras;
  EXT12.applyExtras = function (project, conv) {
    const loaded = new Set(project.chars.filter((c, i) => !Array.isArray(conv.chars) || !!conv.chars[i]).map(c => c.id));
    const ownedByOther = x => isObj(x) && typeof x.char === "string" && !loaded.has(x.char) && project.chars.some(c => c.id === x.char);
    const all = project.chars.every(c => loaded.has(c.id));
    // A fitted clip (no notifies of its own) keeps the notifies shared by all wrestlers as well.
    const shared = x => keepShared.notifies && isObj(x) && x.char === undefined;
    const notifies = (project.notifies || []).filter(x => ownedByOther(x) || shared(x));
    const contacts = Array.isArray(previousContacts) && previousContacts !== project.contacts ? previousContacts.filter(ownedByOther) : [];
    const tracks0 = (project.tracks || []).slice(), groups0 = ((project.drivers && project.drivers.groups) || []).slice();
    const out = applyExtras0.call(this, project, conv);
    if (notifies.length) project.notifies = notifies.concat(project.notifies || []).sort((a, b) => a.f - b.f);
    if (contacts.length) project.contacts = contacts.concat(project.contacts || []);
    if (keepShared.markers && Array.isArray(previousMarkers)) project.markers = previousMarkers;
    if (!all) {
      project.tracks = inPlace(tracks0, project.tracks, loaded);
      if (project.drivers) project.drivers.groups = inPlace(groups0, project.drivers.groups, loaded);
    }
    return out;
  };

  // ---- panel: Bake & Export -----------------------------------------------------------------------------------
  function bakeSection() {
    const baked = app.baked && core.sm() ? app.baked : null, p = app.project;
    let extra = null;
    if (baked) { try { extra = p.chars.map((c, ci) => ({ name: c.name, bones: extraTranslated(baked, ci) })); } catch (err) { report("the translated bones could not be listed", err); } }
    const tracks = (p.tracks || []).length, fk = p.chars.reduce((a, c) => a + Object.keys({ ...c.channels, ...c.base }).filter(k => EXT12.isExtId(k)).length, 0);
    return section("FBX ROUND TRIP", [
      el("div.row.pinrow", null, el("label", null, "Embed editor data in FBX"), el("span.grow"),
        toggle(exportOpts.embedEditorData !== false, v => { exportOpts.embedEditorData = prefs.embed = !!v; savePrefs(); },
          "Writes this wrestler's channels, tracks, FK, notifies and drivers as comment lines after the FBX header, so the editor can restore them exactly on import")),
      el("div.row.pinrow", null, el("label", null, "Fit FK residuals on import"), el("span.grow"),
        toggle(prefs.residual !== false, v => { prefs.residual = !!v; savePrefs(); },
          "When an FBX without matching editor data is imported, bone motion outside the 45 controls is kept as fk.<bone> keys")),
      el("div.kvline", null, el("span", null, "Layers in this clip"), el("b", null, `${tracks} track${tracks === 1 ? "" : "s"} · ${fk} FK channel${fk === 1 ? "" : "s"}`)),
      extra ? el("div.kvline", null, el("span", null, "Extra translation curves"), el("b", null, extra.map(x => `${x.name}: ${x.bones.length ? x.bones.join(", ") : "none"}`).join(" · "))) : null,
      lastImport ? el("div.kvline", null, el("span", null, "Last FBX import"), el("b", null, lastImport.mode === "restored" ? `${lastImport.file}: restored from the editor data`
        : lastImport.residual ? `${lastImport.file}: fitted, ${lastImport.residual.channels.length} FK channels, ≤ ${lastImport.residual.maxPos.toFixed(2)} cm / ${lastImport.residual.maxRot.toFixed(2)}°`
        : `${lastImport.file}: fitted to the controls only (residual fit off)`)) : null,
      el("div.note", null, "The FBX holds the baked result of the base keys, tracks, FK and drivers in one layer. With the editor data embedded, Animations > Import restores the layers of the wrestler exactly; without it, or when the curves were edited elsewhere, the motion is fitted to the controls plus FK keys."),
    ], { open: tracks > 0 || fk > 0 });
  }

  function init() {
    listen("project", updateViewFlags);
    listen("models", updateViewFlags);
    // Trust, Run and other recompiles change what the drivers write (fk.<bone>.pos among it) without
    // a project event; the flags follow every compile (once per task).
    let flagsQueued = false;
    EXT12.on("compile", () => { if (flagsQueued) return; flagsQueued = true; setTimeout(() => { flagsQueued = false; try { updateViewFlags(); } catch (err) { report("the translation flags could not be updated", err); } }, 0); });
    updateViewFlags();
    if (EXT12.notifies && EXT12.notifies.addPanelSection) EXT12.notifies.addPanelSection(".p-bake", "fbx-roundtrip", () => (app.tab === "bake" ? bakeSection() : null), { after: "EXPORT FOR UNREAL" });
    // api.exportClip({ embed }) chooses the block for one call; the setting of the panel is restored afterwards.
    const api = window.__editor.api, exportClip0 = api.exportClip;
    api.exportClip = async function (options = {}) {
      const keep = exportOpts.embedEditorData;
      if (options && options.embed !== undefined) exportOpts.embedEditorData = !!options.embed;
      try { return await exportClip0(options); } finally { exportOpts.embedEditorData = keep; }
    };
    api.fbxRoundTrip = () => ({ embed: exportOpts.embedEditorData !== false, residual: prefs.residual !== false, lastImport: clone(lastImport) });
  }

  EXT12.fbxRoundTrip = {
    FORMAT, FORMAT_VERSION, BEGIN, END, FIT,
    fnv64, curvesHash, readBlock, projectDoc, restoreClip, exportFlags, extraTranslated, residualFit,
    get lastImport() { return clone(lastImport); },
    setResidual(v) { prefs.residual = !!v; savePrefs(); },
  };

  MotionEditor.register("1.2 FBX round trip: translation curves, editor data in the FBX, exact restore and residual fit", init);
})();
