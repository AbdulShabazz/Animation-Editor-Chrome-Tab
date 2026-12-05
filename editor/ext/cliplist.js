/* =====================================================================================
   Motion Editor 1.2: the clip list keeps its imported files and its connected folder
   -------------------------------------------------------------------------------------
   The Animations panel lists the built-in presets, the clips saved in this browser, the
   files added with Import and the animation files of a connected folder. The last two
   lived only in the memory of the page, so a reload emptied them from the list (the
   files on disk were never touched; the timeline itself is restored by the autosave).

   Now both survive a reload:
     imported files     are stored in IndexedDB (database motion-editor.cliplist, store
                        kv, key "imported") whenever the list changes: after Import, and
                        after the × of an imported entry. They are put back on start.
     connected folder   its handle is stored under the key "folder" when it is connected.
                        On start the folder is listed again when the browser still grants
                        access. Otherwise the panel shows Reconnect “<folder>”, which asks
                        for access once (the browser requires a click for that), and
                        Forget, which drops the stored folder.

   The stored list belongs to the browser profile and is shared by its tabs: the tab
   that changes the list last writes it. A file of a connected folder that is removed
   with × comes back when the folder is listed again, as the folder still holds it.

   The wrestler of a file. An FBX, GLB or glTF file holds one wrestler. When its name
   ends on a wrestler of the timeline (S_NEUTRAL_A.fbx, T_X_Wrestler_B.glb: the id or
   the name after "_", "-", "." or a space), Import, Quick Load, Open Copy and Insert
   read it for that wrestler, whichever wrestler is selected; any other file is read
   for the selected wrestler. The chain drawer (editor/ext/chain.js) uses the same rule
   (nameTail, wrestlerOf below), so a card and a Quick Load of one file agree.

   The rig scale of a project file. Quick Load, Open Copy, Insert and the chain drawer
   convert the distances of a clip by (scale of the receiving rig) / (scale the clip was
   made at). A clip saved with Save timeline as clip states its scale (field `scale`); a
   project file (.motion.json) does not, but names the model of each wrestler
   (chars[i].model: "builtin" or { asset: "SK_Male.fbx" }). The core read such a file
   as made on the mannequin (scale 1), so a library project Quick Loaded onto SK_Male
   (scale 0.991) stood about 0.6 cm closer to the centre than the same file opened. Now
   the reader keeps the model of each wrestler (modelsOf: the clip's `models`) and the
   conversion asks sourceScale for the scale of that model: 1 for the mannequin, the
   scale of the rig when that model is loaded for a wrestler of the timeline, the scale
   remembered from an earlier load of it in this browser (localStorage
   motion-editor.rigscales.v1), else 1 as before.
   ===================================================================================== */
(() => {
  "use strict";
  const DB = "motion-editor.cliplist", STORE = "kv", RX = /\.(fbx|glb|gltf|motion\.json)$/i, SINGLE = /\.(fbx|glb|gltf)$/i;
  const lib = () => window.__editor.io.clips.library;
  const I = () => MotionEditor.internals;
  const toast = (msg, kind) => { try { I().at(msg, kind); } catch {} };
  const escapeRx = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => { dbp = null; rej(r.error); };
  }));
  const tx = async (mode, fn) => {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(STORE, mode), req = fn(t.objectStore(STORE));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  };
  const get = k => tx("readonly", s => s.get(k));
  const put = (k, v) => tx("readwrite", s => s.put(v, k));
  const del = k => tx("readwrite", s => s.delete(k));

  let warned = false, saving = Promise.resolve();

  // The scales of the rigs seen in this browser, by asset name (the file name of the character).
  const SCALE_KEY = "motion-editor.rigscales.v1";
  let scales = null;
  const knownScales = () => {
    if (!scales) { try { scales = JSON.parse(localStorage.getItem(SCALE_KEY) || "{}") || {}; } catch { scales = {}; } }
    return scales;
  };
  const assetOf = m => (m && typeof m === "object" && typeof m.asset === "string" && m.asset ? m.asset : "builtin");

  const API = {
    pending: null,     // the stored folder while the browser asks for access again
    ready: null,       // promise of the restore on start

    // The wrestler a name ends on (T_X_A, T_X_Wrestler_B, "Clip B"): { ci, base } or null; base is the name without
    // that ending. The id or the name of a wrestler of the timeline counts, after "_", "-", "." or a space, in any case;
    // the longest ending wins.
    nameTail(name) {
      name = String(name || "");
      const chars = (I().T.project || {}).chars || [], ends = [];
      chars.forEach((c, ci) => {
        for (const s of [c.name, c.id]) {
          const words = typeof s === "string" ? s.trim().split(/[\s_\-.]+/).filter(Boolean) : [];
          if (words.length) ends.push({ ci, len: words.join(" ").length, rx: new RegExp(`[_\\-. ]${words.map(escapeRx).join("[_\\-. ]")}$`, "i") });
        }
      });
      ends.sort((a, b) => b.len - a.len);
      for (const s of ends) { const m = s.rx.exec(name); if (m && m.index > 0) return { ci: s.ci, base: name.slice(0, m.index) }; }
      return null;
    },

    // The wrestler that Import, Quick Load, Open Copy and Insert read a file for: a file of one wrestler (FBX, GLB,
    // glTF) whose name ends on a wrestler is read for that wrestler; any other file for `fallback` (the selected one).
    wrestlerOf(fileName, fallback) {
      const name = String(fileName || "");
      if (!SINGLE.test(name)) return fallback;
      const t = API.nameTail(name.replace(SINGLE, ""));
      return t ? t.ci : fallback;
    },

    // The model of each wrestler of a Motion Editor JSON (a project file, or a clip JSON with its characters), read by
    // the file reader of the core: { models: ["SK_Male.fbx", "builtin"] }, or {} when the file states its scale (field
    // `scale`, which the core uses as before) or names no model. The clip keeps it as its field `models`.
    modelsOf(o) {
      if (!o || (typeof o.scale === "number" && o.scale > 0) || !Array.isArray(o.chars)) return {};
      if (!o.chars.some(c => c && c.model !== undefined)) return {};
      return { models: o.chars.map(c => assetOf(c && c.model)) };
    },

    // The rig scale at which wrestler `ci` of a clip with `models` was made, for the conversion of its distances:
    // 1 for the mannequin; the scale of the rig of that asset when it is loaded for a wrestler of the timeline; the scale
    // remembered from an earlier load of that asset in this browser; else the clip's `scale`, or 1.
    sourceScale(clip, ci) {
      const asset = clip && clip.models ? clip.models[ci] : null;
      if (!asset) return (clip && clip.scale) || 1;
      if (asset === "builtin") return 1;
      API.rememberRigs();
      const s = knownScales()[asset];
      return s > 0 ? s : (clip.scale || 1);
    },

    // Notes the scale of every rig loaded for a wrestler of the timeline (after every change of the characters).
    rememberRigs() {
      const T = I().T, known = knownScales();
      let changed = false;
      (T.rigs || []).forEach(R => {
        const s = R && R.rig && R.rig.scale;
        if (R && R.source && R.source !== "builtin" && !R.failed && s > 0 && known[R.source] !== s) { known[R.source] = s; changed = true; }
      });
      if (changed) { try { localStorage.setItem(SCALE_KEY, JSON.stringify(known)); } catch {} }
      return known;
    },

    // Stores the imported entries of the list (the files of a folder are listed from the folder).
    save() {
      const items = lib().folder.filter(c => !c.lazy);
      saving = saving.then(() => put("imported", items)).catch(err => {
        if (!warned) toast(`The imported animations could not be kept for the next reload: ${err.message}`, "warn");
        warned = true;
      });
      return saving;
    },

    // Remembers a folder connected with the folder button of the panel.
    async keepFolder(handle) {
      API.pending = null;
      try { await put("folder", handle); }
      catch (err) { toast(`The folder could not be kept for the next reload: ${err.message}`, "warn"); }
    },

    // Lists the animation files of a folder into the clip list, as connecting it does.
    async list(handle) {
      const L = lib(), found = [];
      for await (const [name, h] of handle.entries()) if (h.kind === "file" && RX.test(name)) found.push({ name: name.replace(RX, ""), lazy: h, file: name });
      L.folder = [...L.folder.filter(c => !c.lazy), ...found];
      I().T.bridgeDir = handle;
      I().Ze("bridge"); I().Ze("clips");
      return found.length;
    },

    // Asks the browser for access to the stored folder again (from the Reconnect button: a click is required).
    async reconnect() {
      const h = API.pending;
      if (!h) return false;
      try {
        if ((await h.requestPermission({ mode: "readwrite" })) !== "granted") { toast(`Access to “${h.name}” was not given.`, "warn"); return false; }
        API.pending = null;
        const n = await API.list(h);
        toast(`Connected “${h.name}”: ${n} animation files. Exports can be written to this folder.`);
        return true;
      } catch (err) {
        toast(`“${h.name}” could not be opened: ${err.message}`, "error");
        return false;
      }
    },

    // Drops the stored folder.
    async forget() {
      API.pending = null;
      try { await del("folder"); } catch {}
      I().Ze("clips");
    },

    // Puts the stored list back: the imported entries, then the files of the stored folder.
    async restore() {
      const L = lib();
      let items = [];
      try { items = (await get("imported")) || []; } catch {}
      L.folder = [...items, ...L.folder.filter(c => c.lazy)];
      let h = null;
      try { h = await get("folder"); } catch {}
      if (h && h.kind === "directory") {
        let state = "prompt";
        try { state = await h.queryPermission({ mode: "readwrite" }); } catch {}
        if (state === "granted") {
          try { await API.list(h); }
          catch (err) {
            toast(`The folder “${h.name}” connected before is no longer available: ${err.message}`, "warn");
            await API.forget();
          }
        } else API.pending = h;
      }
      I().Ze("clips");
      return { imported: items.length, folder: h ? h.name : null, pending: !!API.pending };
    },
  };

  window.MotionEditorClipList = API;
  MotionEditor.register("1.2 clip list: imported files and the connected folder survive a reload", () => {
    try { API.rememberRigs(); I().Ue("models", () => API.rememberRigs()); } catch (err) { console.error(err); }
    API.ready = API.restore().catch(err => { console.error(err); return { error: String(err && err.message || err) }; });
  });
})();
