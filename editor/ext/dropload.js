/* =====================================================================================
   Motion Editor 1.2: drop animation files anywhere on the editor to Quick Load them
   -------------------------------------------------------------------------------------
   Drag FBX, GLB, glTF or Motion Editor JSON files from the file explorer onto any part
   of the editor (viewport, timeline, panels). While files are dragged over the window,
   an outline says what a drop does. On the drop:

     1. The files are imported exactly as Animations > Import imports them (the panel's
        own import, patched by editor-src/patches/27-dropload.mjs): a file whose name
        ends on a wrestler (S_NEUTRAL_A.fbx, S_NEUTRAL_B.fbx) is read for that wrestler,
        any other file for the selected wrestler; the entries join the clip list (and
        are kept for the next reload, editor/ext/cliplist.js).
     2. The first animation of each file is Quick Loaded, one file per wrestler: a pair
        S_X_A.fbx + S_X_B.fbx loads A and B together; a Motion Editor clip JSON loads
        every wrestler it holds. A file for a wrestler that an earlier file of the same
        drop has taken already, and the further animations of a file with several takes,
        are only added to the list.

   A Motion Editor project file (S_X.motion.json, as Save writes it: "app": "MotionEditor"
   with its wrestlers) is opened as the top bar's Open opens it (patched to take the file):
   the whole project with its frame rate, length, layers and characters, unscaled, as one
   undo step. It joins the clip list as a project entry (tag "project"; the entry keeps the
   project in entry.project, stored with the list): Quick Load of that entry (play button,
   + Quick Load, double-click) opens the project again in the same way. Open Copy, Insert
   and the chain drawer use it as a clip, as before. The other files of that drop are only
   added to the list.
     3. Everything that one drop loads is ONE undo step. The files of one wrestler go
        through the same Quick Load as the play button of their rows (placement of a
        clip made for the other wrestler, contacts and notifies of the other wrestler
        kept: editor/ext/fbx-roundtrip.js). When a pair is loaded, the timeline takes
        the common name of the files (S_X_A + S_X_B -> S_X), so exports are named
        S_X_..._A.fbx and S_X_..._B.fbx again.

   Other files are refused with a message, and so is a folder (connect a folder with the
   folder button of the Animations panel instead). An FBX or GLB without animation, such
   as a character mesh, is not a clip: the message points to Rig > Import character….
   Drags that do not carry files (the cards of the chain drawer, text) are left alone.

   For tests and other extensions: window.MotionEditorDrop
     open(files)       Promise<{ loaded, listed, failed, refused }>: what a drop of these
                       File objects does (the files that were Quick Loaded; the files, or
                       the further takes of a file, only added to the list; the files that
                       could not be read; the files refused by their type).
     accepts(name)     true for a file name a drop opens.
     busy              true while a drop is being opened.
   ===================================================================================== */
(() => {
  "use strict";
  const ACCEPT = /\.(fbx|glb|gltf|json)$/i, MODEL = /\.(fbx|glb|gltf)$/i;
  const core = () => MotionEditor.internals;
  const toast = (msg, kind) => { try { core().at(msg, kind); } catch {} };
  const quote = s => `“${s}”`;
  const list = names => names.length <= 3 ? names.map(quote).join(", ") : `${names.slice(0, 2).map(quote).join(", ")} and ${names.length - 2} more`;
  const hasFiles = dt => !!dt && Array.from(dt.types || []).includes("Files");

  // ---- the outline shown while files are dragged over the window ----------------------------------------------
  let overlay = null, label = null, hideTimer = 0, depth = 0;   // depth: elements entered and not yet left by the drag
  function ensureOverlay() {
    if (overlay) return overlay;
    const css = document.createElement("style");
    css.id = "me-dropload-style";
    css.textContent = `
.me-drop { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; display: none; align-items: center; justify-content: center;
  background: rgba(17, 20, 24, .62); box-shadow: inset 0 0 0 3px var(--accent, #22d3ee); }
.me-drop.on { display: flex; }
.me-drop .me-drop-card { background: var(--panel, #171b21); border: 1px dashed var(--accent, #22d3ee); border-radius: 10px; padding: 18px 26px;
  max-width: min(560px, calc(100vw - 32px)); text-align: center; color: var(--text, #dfe5ec); box-shadow: 0 12px 40px rgba(0,0,0,.5); }
.me-drop .me-drop-title { font-size: 16px; font-weight: 600; color: var(--accent, #22d3ee); margin-bottom: 6px; }
.me-drop .me-drop-note { font-size: 12px; line-height: 1.5; color: var(--mute, #6b7582); }
.me-drop.busy .me-drop-note { display: none; }`;
    document.head.appendChild(css);
    overlay = document.createElement("div");
    overlay.className = "me-drop";
    overlay.setAttribute("aria-hidden", "true");
    const card = document.createElement("div"), note = document.createElement("div");
    card.className = "me-drop-card";
    label = document.createElement("div");
    label.className = "me-drop-title";
    note.className = "me-drop-note";
    note.textContent = "FBX, GLB, glTF or Motion Editor JSON. A file named …_A or …_B goes to that wrestler, any other file to the selected wrestler; "
      + "a pair (S_X_A + S_X_B) loads both wrestlers, and the files are added to the Animations list. A project file (.motion.json) opens as the whole project, as Open does.";
    card.append(label, note);
    overlay.append(card);
    document.body.appendChild(overlay);
    return overlay;
  }
  function show(text, busy = false) {
    ensureOverlay();
    label.textContent = text;
    overlay.classList.toggle("busy", busy);
    overlay.classList.add("on");
  }
  function hide() {
    clearTimeout(hideTimer);
    depth = 0;
    if (overlay && !API.busy) overlay.classList.remove("on", "busy");
  }

  // ---- the drop ---------------------------------------------------------------------------------------------------
  // The wrestlers a clip holds data for (indices of the timeline's wrestlers).
  function wrestlersOf(clip) {
    const n = core().T.project.chars.length;
    if (!clip || !Array.isArray(clip.chars)) return [];
    return clip.chars.map((c, i) => (c && i < n ? i : -1)).filter(i => i >= 0);
  }

  // The name shared by the clips of a pair (S_X_A, S_X_B -> S_X), or null: clips that have one name already (the name
  // restored from the editor data of an FBX) keep it.
  function pairName(clips) {
    if (clips.length < 2 || !window.MotionEditorClipList || clips.every(c => c.name === clips[0].name)) return null;
    const bases = clips.map(c => { const t = MotionEditorClipList.nameTail(c.name); return t ? t.base : null; });
    return bases[0] && bases.every(b => b === bases[0]) ? bases[0] : null;
  }

  // Quick Load of `clips` (each for other wrestlers) as one undo step: every clip but the last is loaded without a
  // commit (the dry Quick Load of the core), the last one with the usual commit, message and undo step. The shortest
  // clip goes first, so the timeline takes the length of the longest.
  function quickLoad(clips, name) {
    const c = core(), T = c.T, before = T.history[T.hIndex];
    const order = clips.map((clip, k) => ({ clip, k })).sort((a, b) => (+a.clip.length || 0) - (+b.clip.length || 0) || a.k - b.k).map(x => x.clip);
    try {
      for (const clip of order.slice(0, -1)) c.uo(clip, { dry: true });
      const last = order[order.length - 1];
      c.uo(name ? { ...last, name } : last);
    } catch (err) {
      // a dry Quick Load changed the timeline without an undo step: return to the state before the drop
      if (order.length > 1 && typeof before === "string") { try { c.a_(before); } catch (e2) { console.error(e2); } }
      throw err;
    }
    return order;
  }

  // The message for a file the import could not read.
  function report(r) {
    const msg = String(r.error && r.error.message || r.error);
    if (MODEL.test(r.file.name) && /contains no animation/.test(msg))
      toast(`${quote(r.file.name)} holds no animation, so it was not opened. To use it as a wrestler's model, open the Rig tab and choose Import character….`, "warn");
    else toast(`${r.file.name}: ${msg}`, "error");
  }

  // The first Motion Editor project file among `files` (what Save writes and Open opens) as { file, data }, or null.
  // A clip JSON or a file that is not JSON is not one.
  async function firstProject(files) {
    for (const f of files) {
      if (!/\.json$/i.test(f.name || "")) continue;
      try { const o = JSON.parse(await f.text()); if (o && o.app === "MotionEditor" && Array.isArray(o.chars)) return { file: f, data: o }; } catch {}
    }
    return null;
  }

  async function open(files) {
    files = Array.from(files || []);
    const out = { loaded: [], listed: [], failed: [], refused: [] };
    const panel = MotionEditor.animationsPanel;
    if (!panel) { toast("The Animations panel is not ready yet; drop the files again in a moment.", "warn"); return out; }
    if (API.busy) { toast("The files dropped before are still being opened; drop these again when they are loaded.", "warn"); return out; }
    const take = files.filter(f => ACCEPT.test(f.name || ""));
    out.refused = files.filter(f => !take.includes(f)).map(f => f.name);
    if (out.refused.length) toast(`Not opened: ${list(out.refused)}. Drop FBX, GLB, glTF or Motion Editor JSON files.`, "warn");
    if (!take.length) return out;

    API.busy = true;
    show(`Opening ${take.length === 1 ? quote(take[0].name) : `${take.length} files`}…`, true);
    try {
      // a project file is opened as Open opens it; the other files of the drop are then only listed
      const found = MotionEditor.openProject ? await firstProject(take) : null, project = found && found.file;
      if (project) {
        const opened = await MotionEditor.openProject(project);
        if (opened) {
          out.loaded.push(project.name);
          // the project joins the list as a project entry, whose Quick Load opens it again
          const [r] = await panel.importFiles([project], true);
          const entry = r && r.clips && r.clips[0];
          if (entry) {
            entry.project = found.data; entry.imported = true;
            panel.select(entry);
            if (window.MotionEditorClipList) MotionEditorClipList.save();
          }
        } else out.failed.push(project.name);
        const rest = take.filter(f => f !== project);
        const read = rest.length ? await panel.importFiles(rest, true) : [];
        for (const r of read) {
          if (r.error) { out.failed.push(r.file.name); report(r); continue; }
          r.clips.forEach(clip => out.listed.push(r.clips.length > 1 ? clip.name : r.file.name));
        }
        if (out.listed.length) toast(`Added to the Animations list without loading: ${list(out.listed)} (the dropped project ${quote(project.name)} replaces the whole timeline).`);
        return out;
      }
      const read = await panel.importFiles(take, true);
      const taken = new Set(), chosen = [], fileOf = new Map();
      for (const r of read) {
        if (r.error) { out.failed.push(r.file.name); report(r); continue; }
        r.clips.forEach((clip, k) => {
          const who = wrestlersOf(clip);
          if (k === 0 && who.length && who.every(ci => !taken.has(ci))) { who.forEach(ci => taken.add(ci)); chosen.push(clip); fileOf.set(clip, r.file.name); }
          else out.listed.push(r.clips.length > 1 ? clip.name : r.file.name);
        });
      }
      if (chosen.length) {
        const name = pairName(chosen);
        quickLoad(chosen, name);
        out.loaded = chosen.map(c => fileOf.get(c));
        panel.select(chosen[chosen.length - 1]);
        if (chosen.length > 1) {
          const chars = core().T.project.chars;
          toast(`Loaded ${chosen.map(c => `${fileOf.get(c)} on ${wrestlersOf(c).map(i => chars[i].name).join(" and ")}`).join(", ")} as one undo step.`);
        }
      }
      if (out.listed.length) toast(`Added to the Animations list without loading: ${list(out.listed)} (a drop Quick Loads one file per wrestler).`);
    } catch (err) {
      console.error(err);
      toast(`The dropped files could not be Quick Loaded: ${err.message}`, "error");
    } finally {
      API.busy = false;
      hide();
    }
    return out;
  }

  // ---- window listeners (capture phase: the drop works over every part of the editor) -----------------------------
  function onOver(e) {
    if (!hasFiles(e.dataTransfer)) return;
    if (e.type === "dragenter") depth++;
    e.preventDefault();                       // without this the browser opens the file instead of dropping it here
    try { e.dataTransfer.dropEffect = "copy"; } catch {}
    if (!API.busy) show("Drop to Quick Load");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 400);        // dragover repeats while the pointer is over the window
  }
  // The drag enters the next element before it leaves the last one, so the count is 0 only when the files have left
  // the window (or when a leave came without its enter).
  function onLeave(e) {
    if (!hasFiles(e.dataTransfer)) return;
    depth = Math.max(0, depth - 1);
    if (!depth) hide();
  }
  function onDrop(e) {
    if (!hasFiles(e.dataTransfer)) return;
    e.preventDefault();
    e.stopPropagation();
    // the files and the folders are read now: the browser empties the DataTransfer when the event is over
    const dt = e.dataTransfer, files = Array.from(dt.files || []), folders = [];
    for (const item of Array.from(dt.items || [])) {
      try { const entry = item.webkitGetAsEntry && item.webkitGetAsEntry(); if (entry && entry.isDirectory) folders.push(entry.name); } catch {}
    }
    hide();
    if (folders.length) toast(`Folders are not opened by a drop (${list(folders)}). Connect a folder with the folder button of the Animations panel to list its animation files.`, "warn");
    open(files.filter(f => !folders.includes(f.name)));
  }

  const API = { open, accepts: name => ACCEPT.test(String(name || "")), busy: false };
  window.MotionEditorDrop = API;

  MotionEditor.register("1.2 drop: animation files dropped anywhere on the editor are Quick Loaded", () => {
    // Quick Load of a project entry of the list opens its project, as its drop did (Open Copy and the dry Quick Load
    // of the chain drawer keep the clip behaviour)
    const core0 = core(), quickLoad0 = core0.uo;
    core0.uo = function (clip, opts, ...rest) {
      if (clip && clip.project && typeof clip.project === "object" && !(opts && (opts.dry || opts.asCopy)) && MotionEditor.openProject) {
        MotionEditor.openProject(new File([JSON.stringify(clip.project)], `${clip.name || "project"}.motion.json`, { type: "application/json" }));
        return;
      }
      return quickLoad0.call(this, clip, opts, ...rest);
    };
    window.addEventListener("dragenter", onOver, true);
    window.addEventListener("dragover", onOver, true);
    window.addEventListener("dragleave", onLeave, true);
    window.addEventListener("drop", onDrop, true);
    // a drop outside the editor's own window (another window, Escape) ends without a drop event on this page
    window.addEventListener("dragend", hide, true);
  });
})();
