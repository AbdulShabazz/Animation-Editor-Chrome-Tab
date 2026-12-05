/* =====================================================================================
   Motion Editor 1.2: history, autosave and recovery (design contract, section 4)
   -------------------------------------------------------------------------------------
   Undo and redo remain whole-project snapshots: T.history is an array of JSON texts and
   T.hIndex the position in it. Everything inside T.project is therefore covered: keys,
   contacts, markers, tracks, notifies, drivers and FK channels. This file adds:

     History      a reason and a time for every step; the number of steps is a setting;
                  New, Open and Restore are undo steps instead of resetting the history;
                  undo and redo cancel drafts (T.live) and drop selections whose ids are
                  gone; the Undo and Redo buttons are disabled at the ends; a History
                  panel lists the steps (click a step to return to it).
     Persistence  the history of a tab is stored in IndexedDB and restored after a
                  reload. Stored form: the oldest step in full, every later step as the
                  difference from its predecessor (common prefix and suffix removed).
                  When the page is hidden or left, the history also goes to
                  sessionStorage (the journal), because the browser may drop a database
                  write that starts during unload. The journal names the steps that the
                  database holds already, so it stays small for a large timeline too.
     Identity     everything is kept per tab id. A tab that the browser copied from an
                  open tab ("Clone to new tab", or Duplicate in the browser) takes a new
                  id, so it neither takes over nor overwrites the history of the original.
     Autosave     the per-tab sessionStorage copy and the localStorage seed of 1.1, with
                  the 1.1 defects removed: the page writes both when it is hidden or
                  unloaded; a full storage is reported and the autosave goes to IndexedDB
                  instead; a reload without edits leaves the seed of the other tabs alone.
     Recovery     rolling snapshots in IndexedDB: on a timer and before operations that
                  replace much of the project. The Recover list restores one (as an undo
                  step) or downloads it.

   User interface: the History panel (key H, the "Saved" indicator of the top bar, the
   History button of the status bar, or the RECOVERY section of the Bake & Export tab) with
   the tabs Steps, Recover and Settings.
   Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z are the shortcuts of the base build, unchanged.

   For other extensions (all on the global EXT12):
     EXT12.checkpoint(reason)        Promise<id | null>. Stores a recovery snapshot of the
                                     project as it is now; call it BEFORE an operation
                                     that destroys data (track delete, overlay bake ...).
                                     null: snapshots are off or this state is stored already.
     EXT12.history.destructive       Map: commit reason -> label. A commit with one of these
                                     reasons stores the state before it ("clip" covers
                                     Quick Load, Open Copy, Insert and mirror).
     EXT12.on("history", fn)         fn({ type, reason, index, length }) after every change
                                     of the history. type: commit | undo | redo | jump |
                                     set | restore | clear | settings.
     EXT12.on("project-replaced", fn)
                                     fn({ type, reason }) after undo, redo, a jump, New,
                                     Open or Restore: T.project is another object graph, so
                                     a selection that holds ids or objects of the project
                                     must be dropped or resolved again.
     EXT12.on("autosaves", fn)       the list of recovery snapshots changed.
     EXT12.on("tab-id", fn)          fn({ tab, previous }): this page was a copy of an open tab and
                                     took a new tab id (EXT.TAB and api.tab follow it).
     EXT12.tabSettled                Promise<boolean>: resolves once the tab id is settled, with
                                     true when this page is a copy that took a new id.
     core.La(project, { reason })    replaces the project as ONE undo step (reason: a short
                                     word shown in the History panel). Without a reason La
                                     resets the history, as in the base build.
     EXT12.history                   list, undo, redo, goto, clear, describe, settings,
                                     configure, storage, ready, flush, tick, panel,
                                     newProjectQuestion (the text of the New dialog).
     EXT12.autosaves(), EXT12.restoreAutosave(id), EXT12.downloadAutosave(id),
     EXT12.deleteAutosave(id)
   Automation (window.__editor.api): history(), undo(), redo(), historyGoto(index),
   autosaves(), restoreAutosave(id), checkpoint(reason).

   Storage: IndexedDB database "motion-editor.history" with the stores "history" (key: tab
   id) and "autosave" (snapshots and the autosave fallback). The database "motion-editor"
   of the base build is not used: it is opened by the 1.0 code with a fixed version number,
   so adding stores to it would break the character cache of every other copy of the
   editor on the same origin. Without IndexedDB everything works in memory (one message).
   sessionStorage: "motion-editor.history.head.v1" (page load and history step of the
   autosave), "motion-editor.history.journal.v1" (see Persistence) and
   "motion-editor.history.page.v1" (a page of this tab is open; see Identity). localStorage:
   the shared settings "motion-editor.history.settings.v1". Web Lock "motion-editor.tab.<id>":
   held by the open page of a tab.

   Loaded as a classic script after editor/ext/core-1.2.js. The short names read from
   `core` are the minified identifiers of the 1.0 bundle (editor-src/build.mjs).
   ===================================================================================== */
(() => {
  const core = MotionEditor.internals;
  const { T, r_ } = core;
  const app = T, PROJECT_KEY = r_;
  // Functions of the bundle, looked up on every call: another extension may have wrapped them.
  const live = name => (...a) => core[name](...a);
  const listen = live("Ue"), emitCore = live("Ze"), toast = live("at"), el = live("I"), btn = live("Ie"), icon = live("Ut"),
    numField = live("Sn"), clearEl = live("on"), saveFile = live("xi"), stopPlayback = live("Fu"), syncSolver = live("Pr");

  let TAB = EXT.TAB;                           // id of this tab (sessionStorage); "solo" when the browser gives none; see claimTab
  const SID = Math.random().toString(36).slice(2, 10);       // id of this page load
  const report = (what, err) => console.error(`Motion Editor history: ${what}`, err);
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const stringify = v => { try { return JSON.stringify(v); } catch (err) { report("the project cannot be written as JSON", err); return null; } };
  const fnv = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  // A message that is shown once per episode: again only after forget(key).
  const told = new Set();
  function tellOnce(key, message, kind = "warn") { if (told.has(key)) return; told.add(key); toast(message, kind); }
  const forget = key => told.delete(key);

  // ---- settings (shared by all tabs) -----------------------------------------------------------
  //   cap        number of undo steps kept per tab
  //   snapshots  automatic recovery snapshots on / off
  //   interval   minutes between timed snapshots
  //   keep       snapshots kept per tab
  const DEFAULTS = Object.freeze({ cap: 200, snapshots: true, interval: 2, keep: 30 });
  const LIMITS = Object.freeze({ cap: [10, 1000], interval: [0.25, 120], keep: [1, 200] });
  const within = (v, [lo, hi], d) => (Number.isFinite(+v) && v !== null && v !== "" ? Math.min(hi, Math.max(lo, +v)) : d);
  const cleanSettings = s => {
    s = isObj(s) ? s : {};
    return { cap: Math.round(within(s.cap, LIMITS.cap, DEFAULTS.cap)), snapshots: s.snapshots !== false,
      interval: within(s.interval, LIMITS.interval, DEFAULTS.interval), keep: Math.round(within(s.keep, LIMITS.keep, DEFAULTS.keep)) };
  };
  const settingsStore = EXT12.sharedStore("motion-editor.history.settings.v1", { label: "history settings" });
  let settings = cleanSettings(settingsStore.get());
  app.hCap = settings.cap;                     // read by the patched commit function of the core

  // ---- storage: IndexedDB with a fallback in memory -----------------------------------------
  const DB_NAME = "motion-editor.history", DB_VERSION = 1, STORES = ["history", "autosave"];
  const storage = { mode: "pending", error: "" };         // mode: pending | indexeddb | memory
  const memory = { history: new Map(), autosave: new Map() };
  let db = null, dbPromise = null;

  function useMemory(err) {
    db = null; storage.mode = "memory"; storage.error = String((err && err.message) || err || "unknown error");
    report("IndexedDB is not available", err);
    tellOnce("no-database", "The browser database (IndexedDB) is not available here. The undo history will not survive a reload, and recovery snapshots are kept only until this tab is reloaded or closed.");
  }
  // Opens the database once. Resolves with the connection, or with null after switching to memory.
  function database() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(resolve => {
      let settled = false;
      const done = (result, err) => {
        if (settled) { if (result) result.close(); return; }
        settled = true; clearTimeout(timer);
        if (result) {
          db = result; storage.mode = "indexeddb"; storage.error = "";
          const lost = () => { if (db === result) { db = null; dbPromise = null; } };
          result.onversionchange = () => { result.close(); lost(); };        // a newer editor upgrades the database
          result.onclose = lost;
        } else useMemory(err);
        resolve(db);
      };
      const timer = setTimeout(() => done(null, new Error("the database did not open within 5 seconds")), 5000);
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => { for (const s of STORES) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s); };
        req.onsuccess = () => done(req.result);
        req.onerror = e => { if (e && e.preventDefault) e.preventDefault(); done(null, req.error); };
      } catch (err) { done(null, err); }
    });
    return dbPromise;
  }
  const request = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  // Runs fn(objectStore) in one transaction; resolves with its result when the transaction has
  // completed. fn must issue all of its requests at once (a transaction closes when it is idle).
  function transact(conn, name, mode, fn) {
    return new Promise((resolve, reject) => {
      let out;
      const tx = conn.transaction(name, mode);
      tx.oncomplete = () => resolve(out);
      tx.onabort = () => reject(tx.error || new Error("the database transaction was aborted"));
      const fail = err => { try { tx.abort(); } catch {} reject(err); };
      let pending;
      try { pending = fn(tx.objectStore(name)); } catch (err) { fail(err); return; }
      Promise.resolve(pending).then(v => { out = v; }, fail);
    });
  }
  const store = {
    async get(name, key) { const c = await database(); return c ? transact(c, name, "readonly", os => request(os.get(key))) : memory[name].get(key); },
    async put(name, key, value) { const c = await database(); if (c) await transact(c, name, "readwrite", os => { os.put(value, key); }); else memory[name].set(key, value); },
    async remove(name, keys) { const c = await database(); if (c) await transact(c, name, "readwrite", os => { for (const k of keys) os.delete(k); }); else for (const k of keys) memory[name].delete(k); },
    // Every record of a store as [{ key, value }].
    async all(name) {
      const c = await database();
      if (!c) return [...memory[name]].map(([key, value]) => ({ key, value }));
      return transact(c, name, "readonly", os => Promise.all([request(os.getAllKeys()), request(os.getAll())]).then(([keys, values]) => keys.map((key, i) => ({ key, value: values[i] }))));
    },
    // Starts a write without waiting for anything; used while the page unloads.
    putNow(name, key, value) {
      if (!db) { if (storage.mode === "memory") memory[name].set(key, value); return Promise.resolve(); }
      return transact(db, name, "readwrite", os => { os.put(value, key); });
    },
  };

  // Text <-> stored form. Snapshots are gzip-compressed where the browser can (about one tenth).
  const canGzip = typeof CompressionStream === "function" && typeof DecompressionStream === "function" && typeof Response === "function" && typeof Blob === "function";
  async function pack(text) {
    if (canGzip) {
      try {
        const data = await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
        return { enc: "gzip", data, stored: data.byteLength };
      } catch (err) { report("a snapshot could not be compressed; it is stored as text", err); }
    }
    return { enc: "text", data: text, stored: text.length };
  }
  async function unpack(rec) {
    if (rec.enc !== "gzip") return String(rec.data);
    return new Response(new Blob([rec.data]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
  }

  // Messages between the tabs of the editor (absent on browsers without BroadcastChannel).
  const channel = (() => { try { return new BroadcastChannel("motion-editor.history"); } catch { return null; } })();
  const announce = (type, extra) => { try { if (channel) channel.postMessage({ ...extra, type, tab: TAB }); } catch {} };

  // Web Storage: reading gives null and writing returns the error instead of throwing.
  const area = name => { try { return window[name]; } catch { return null; } };
  const readItem = (name, key) => { try { const a = area(name); return a ? a.getItem(key) : null; } catch { return null; } };
  const writeItem = (name, key, text) => { try { const a = area(name); if (!a) throw new Error("the browser storage is switched off"); a.setItem(key, text); return null; } catch (err) { return err || new Error("unknown error"); } };
  const removeItem = (name, key) => { try { const a = area(name); if (a) a.removeItem(key); } catch {} };

  // ---- the identity of this tab ----------------------------------------------------------------
  // Records are keyed on the tab id of ext-1.1 (EXT.TAB, kept in sessionStorage). The browser copies
  // sessionStorage into a window that the editor opens ("Clone to new tab" in CLIP TOOLS of the
  // Markers & Notifies tab uses window.open) and into a tab that it duplicates. Such a page starts
  // with the id, the autosave head and the journal of a page that is still open, and would take
  // over, and later overwrite, the history record and the snapshots of that tab. While a page is
  // open it therefore holds a Web Lock named after its tab id, and sessionStorage holds a page
  // marker that is removed when the page is left (pagehide). At start-up:
  //   no marker            the page before this one was left normally (a reload, a reopened tab): the id is ours;
  //   marker, lock free    the page before this one ended without pagehide (a crash): the id is ours;
  //   marker, lock held    another open page uses the id: this page is a copy. It takes a new id
  //                        (sessionStorage, EXT.TAB, window.__editor.api.tab), forgets the copied head
  //                        and journal, and starts with an undo history of its own.
  // Without Web Locks a copy is not recognised (as in 1.1).
  const TAB_KEY = "motion-editor.tab", PAGE_KEY = "motion-editor.history.page.v1", LOCK_PREFIX = "motion-editor.tab.";
  const COPY_WAIT = 1500;              // ms: how long a page that finds a marker waits for the lock of its id
  const hadMarker = readItem("sessionStorage", PAGE_KEY) !== null;
  const setMarker = () => writeItem("sessionStorage", PAGE_KEY, JSON.stringify({ sid: SID, tab: TAB }));
  setMarker();
  window.addEventListener("pagehide", () => removeItem("sessionStorage", PAGE_KEY));
  window.addEventListener("pageshow", e => { if (e.persisted) setMarker(); });       // back from the back-forward cache
  let copiedFrom = null;               // the tab id this page was copied from, or null

  // Takes the lock of tab id `id` and holds it while the page is open. Resolves with true once it is
  // held, with false when another page still holds it after `wait` ms (Infinity: no limit).
  function holdTab(id, wait) {
    const locks = navigator.locks;
    if (!locks || typeof locks.request !== "function") return Promise.resolve(true);
    return new Promise(resolve => {
      const limit = Number.isFinite(wait) && typeof AbortController === "function" ? new AbortController() : null;
      const timer = limit ? setTimeout(() => limit.abort(), wait) : 0;
      const failed = err => {
        clearTimeout(timer);
        if (err && err.name === "AbortError") return resolve(false);
        report("the lock of the tab id could not be taken", err);
        resolve(true);
      };
      try {
        locks.request(LOCK_PREFIX + id, limit ? { signal: limit.signal } : {}, () => { clearTimeout(timer); resolve(true); return new Promise(() => {}); }).catch(failed);
      } catch (err) { failed(err); }
    });
  }
  // Gives this page a new tab id (it is a copy of an open tab).
  function adoptTab() {
    const previous = TAB;
    TAB = Math.random().toString(36).slice(2, 8);           // the form of ext-1.1
    const err = writeItem("sessionStorage", TAB_KEY, TAB);
    if (err) report("the new tab id could not be stored", err);
    removeItem("sessionStorage", HEAD_KEY); removeItem("sessionStorage", JOURNAL_KEY);       // they describe the page this one was copied from
    prevHead = {};
    setMarker();
    copiedFrom = previous;
    EXT.TAB = TAB;
    if (EXT.api) EXT.api.tab = TAB;                          // the same object as window.__editor.api
    if (window.__editor && window.__editor.ext) window.__editor.ext.TAB = TAB;
    EXT12.emit("tab-id", { tab: TAB, previous });
  }
  // Settles the tab id before anything is read or written under it (start-up, autosave stand-ins,
  // snapshots). Resolves with true when this page is a copy and took a new id.
  async function claimTab() {
    if (TAB === "solo") return false;
    if (!hadMarker) { holdTab(TAB, Infinity); return false; }
    if (await holdTab(TAB, COPY_WAIT)) return false;
    adoptTab();
    holdTab(TAB, Infinity);
    return true;
  }
  const tabClaim = claimTab().catch(err => { report("the tab id could not be settled", err); return false; });
  EXT12.tabSettled = tabClaim;         // resolves with true when this page is a copy and took a new id (drivers: trust)

  // ---- history: one description per step -------------------------------------------------------
  // meta[i] describes T.history[i]:
  //   s        the snapshot text (the same string object as the history entry)
  //   n        running number of the step, shown in the panel
  //   reason   the reason given to the commit ("key", "clip", "open" ...)
  //   t        time of the step, ms since 1970
  //   detail   what changed, in words; worked out when the panel shows the step
  //   d, dp    difference from the previous snapshot dp, for the stored form
  // Other code may change T.history directly (the cap removes the oldest step, an extension may
  // replace the newest one). sync() therefore re-aligns the descriptions by comparing the texts.
  let meta = [];
  let seq = 0;
  let pendingReason;                   // reason of the commit in progress (listeners of "project" run inside it)
  let started = false;                 // the editor has started: from now on New and Open add steps
  let restored = false;                // the history of an earlier page load was taken over
  const destructive = new Map([["clip", "Before Quick Load, Insert or mirror"]]);

  function sync(reason = pendingReason) {
    const H = app.history;
    if (meta.length && H.length && meta[0].s !== H[0]) {             // steps were removed at the front
      const k = meta.findIndex(m => m.s === H[0]);
      if (k > 0) meta.splice(0, k);
    }
    const now = Date.now();
    for (let i = 0; i < H.length; i++) {
      const m = meta[i];
      if (m && m.s === H[i]) continue;
      const fresh = !m || (i === app.hIndex && reason !== undefined);
      meta[i] = { s: H[i], n: fresh ? ++seq : m.n, reason: i === app.hIndex && reason !== undefined ? reason : m ? m.reason : "edit", t: fresh ? now : m.t };
    }
    meta.length = H.length;
  }
  // Applies the "Undo steps" setting and the memory budget: steps before the current one go
  // first, then the far end of the redo tail. The current step always stays.
  // Every step is the full JSON text of the project (base build), so a large timeline with many
  // steps could hold gigabytes; the budget caps the text kept in memory (one message when it acts).
  let memoryBudget = 150e6;            // characters (about 150 MB: the JSON text is ASCII)
  function trim() {
    const H = app.history;
    let over = H.length - settings.cap;
    if (over > 0) {
      const front = Math.min(over, app.hIndex);
      if (front) { H.splice(0, front); meta.splice(0, front); app.hIndex -= front; over -= front; }
      if (over > 0) { H.length -= over; meta.length = H.length; }
    }
    let total = 0, front = 0, back = 0;
    for (const text of H) total += text.length;
    while (total > memoryBudget && front < app.hIndex) total -= H[front++].length;
    while (total > memoryBudget && H.length - 1 - back > app.hIndex) total -= H[H.length - 1 - back++].length;
    if (!front && !back) return;
    if (back) { H.length -= back; meta.length = H.length; }
    if (front) { H.splice(0, front); meta.splice(0, front); app.hIndex -= front; }
    tellOnce("memory", `The undo history of this tab now keeps ${H.length} steps: older steps were removed because the steps of this large timeline would take more than ${Math.round(memoryBudget / 1e6)} MB of memory.`);
  }

  const LABELS = {
    start: "Session start", project: "Edit", edit: "Edit", value: "Value", key: "Key", keys: "Keys", pose: "Pose", clip: "Clip",
    contacts: "Contacts", follow: "Body follow", models: "Characters", settings: "Settings", markers: "Markers",
    tracks: "Tracks", notifies: "Notifies", drivers: "Drivers", new: "New project", open: "Open file", set: "Project replaced",
    recover: "Snapshot restored", unsaved: "Edit before the reload",
  };
  const BEFORE = { new: "Before New", open: "Before Open", recover: "Before a snapshot was restored" };      // snapshot labels
  const labelOf = reason => LABELS[reason] || (reason ? String(reason)[0].toUpperCase() + String(reason).slice(1).replace(/[-_]+/g, " ") : "Edit");

  // ---- what a step changed, in words -------------------------------------------------------------
  const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  const controlName = id => { const d = core.Lt[id]; return d && d.label ? d.label : id; };
  const listChange = (word, a, b, out) => {
    a = Array.isArray(a) ? a : []; b = Array.isArray(b) ? b : [];
    const many = word === "notify" ? "notifies" : `${word}s`;
    if (a.length !== b.length) { out.push(`${many} ${a.length} → ${b.length}`); return; }
    const changed = b.filter((x, i) => !same(x, a[i]));
    if (changed.length === 1) out.push(`${word} “${changed[0].name || changed[0].id || ""}”`);
    else if (changed.length) out.push(`${changed.length} ${many}`);
  };
  function describeChange(a, b) {
    const out = [];
    if (a.name !== b.name) out.push(`“${b.name}”`);
    if (a.take !== b.take) out.push(`take “${b.take}”`);
    if (a.fps !== b.fps) out.push(`${b.fps} fps`);
    if (a.length !== b.length) out.push(`length ${a.length} → ${b.length}`);
    const ca = a.chars || [], cb = b.chars || [];
    if (ca.length !== cb.length) out.push(`${cb.length} wrestlers`);
    cb.forEach((c, i) => {
      const o = ca[i];
      if (!o) return;
      const who = c.name || c.id;
      if (!same([o.model, o.rigMap, o.profile, o.color, o.name], [c.model, c.rigMap, c.profile, c.color, c.name])) out.push(`${who}: character`);
      const oc = o.channels || {}, cc = c.channels || {}, ob = o.base || {}, bb = c.base || {};
      const chans = [...new Set([...Object.keys(oc), ...Object.keys(cc)])].filter(id => !same(oc[id], cc[id]));
      const bases = [...new Set([...Object.keys(ob), ...Object.keys(bb)])].filter(id => !same(ob[id], bb[id]));
      const ids = [...new Set([...chans, ...bases])];
      if (ids.length) {
        const frames = new Set();
        for (const id of chans) {
          const ka = new Map(((oc[id] || {}).keys || []).map(k => [k.f, k])), kb = new Map(((cc[id] || {}).keys || []).map(k => [k.f, k]));
          for (const f of new Set([...ka.keys(), ...kb.keys()])) if (!same(ka.get(f), kb.get(f))) frames.add(f);
        }
        const where = frames.size === 1 ? ` at frame ${[...frames][0]}` : frames.size > 1 ? ` on ${frames.size} frames` : "";
        out.push(`${who}: ${ids.length <= 2 ? ids.map(controlName).join(", ") : `${ids.length} controls`}${where}`);
      }
      if (!same(o.follow, c.follow)) out.push(`${who}: body follow`);
    });
    listChange("contact", a.contacts, b.contacts, out);
    listChange("marker", a.markers, b.markers, out);
    listChange("track", a.tracks, b.tracks, out);
    listChange("notify", a.notifies, b.notifies, out);
    listChange("driver group", a.drivers && a.drivers.groups, b.drivers && b.drivers.groups, out);
    listChange("chain card", a.chain && a.chain.cards, b.chain && b.chain.cards, out);          // the cards of the chain drawer (editor/ext/chain.js)
    return out.slice(0, 3).join(" · ") + (out.length > 3 ? " …" : "");
  }
  // The detail text of step i (cached).
  function describe(i) {
    sync();
    const m = meta[i];
    if (!m) return "";
    if (m.detail !== undefined) return m.detail;
    try {
      const b = JSON.parse(m.s);
      m.detail = i === 0 ? `“${b.name}”` : describeChange(JSON.parse(meta[i - 1].s), b);
    } catch (err) { m.detail = ""; }
    return m.detail;
  }
  // Works out the missing details in slices of a few milliseconds, newest step first.
  let detailTimer = 0;
  function queueDetails() {
    if (detailTimer || !meta.some(m => m.detail === undefined)) return;
    detailTimer = setTimeout(() => {
      detailTimer = 0;
      const t0 = performance.now();
      let done = 0;
      for (let i = meta.length - 1; i >= 0 && performance.now() - t0 < 10; i--) if (meta[i].detail === undefined) { describe(i); done++; }
      if (done && panelOpen() && popTab === "steps") renderPanel();
      queueDetails();
    }, 30);
  }

  // ---- history: the wrapped core functions -----------------------------------------------------
  // After every change of the history list or of the position in it.
  function changed(type, reason) {
    refreshButtons();
    schedulePersist();
    EXT12.emit("history", { type, reason: reason === undefined ? null : reason, index: app.hIndex, length: app.history.length });
    if (panelOpen() && popTab === "steps") renderPanel();
  }
  // After T.project was replaced by another object graph: selections that name things by id are
  // dropped when the thing is gone. Extensions keep their own selections and hear the event.
  function projectReplaced(type, reason) {
    const p = app.project;
    if (app.selContact && !(p.contacts || []).some(c => c.id === app.selContact)) { app.selContact = null; emitCore("contact-select"); }
    EXT12.emit("project-replaced", { type, reason: reason === undefined ? null : reason });
  }
  const trackIds = p => new Set((Array.isArray(p && p.tracks) ? p.tracks : []).map(t => t && t.id));
  const groupIds = p => new Set((p && p.drivers && Array.isArray(p.drivers.groups) ? p.drivers.groups : []).map(g => g && g.id));
  let knownTracks = new Set();         // track ids of the current history step
  let knownGroups = new Set();         // driver group ids of the current history step
  const known = () => { knownTracks = trackIds(app.project); knownGroups = groupIds(app.project); };

  const commit0 = core.$e;
  core.$e = function (reason = "project") {
    const before = app.history[app.hIndex];
    const lostTrack = started && [...knownTracks].some(id => !trackIds(app.project).has(id));
    const lostGroup = started && !lostTrack && [...knownGroups].some(id => !groupIds(app.project).has(id));
    let result;
    pendingReason = reason;
    try { result = commit0(reason); } finally { pendingReason = undefined; }
    sync(reason); trim();
    if (app.history[app.hIndex] !== before) {
      // The state before an operation that replaces much of the project is kept as a snapshot.
      if (started && typeof before === "string") {
        if (destructive.has(reason)) checkpoint(destructive.get(reason), { text: before });
        else if (lostTrack) checkpoint("Before a track was deleted", { text: before });
        else if (lostGroup) checkpoint("Before a driver group was deleted", { text: before });
      }
      known();
      changed("commit", reason);
    }
    return result;
  };

  const restore0 = core.a_;
  core.a_ = function (snapshot) {
    app.live = [];                      // a draft belongs to the state that is left behind
    const result = restore0(snapshot);
    known();
    projectReplaced("restore");
    return result;
  };

  let endToldAt = 0;
  function atEnd(what) {
    if (performance.now() - endToldAt < 2000) return;
    endToldAt = performance.now();
    toast(what === "undo" ? "Nothing to undo: this is the oldest step of the history." : "Nothing to redo: this is the newest step.");
  }
  const undo0 = core.ef, redo0 = core.uc;
  function undo() {
    sync();
    if (app.hIndex <= 0) {
      if (app.live.length) { core.Pm(); return true; }                // only a draft to give up
      atEnd("undo"); return false;
    }
    undo0();
    changed("undo");
    return true;
  }
  function redo() {
    sync();
    if (app.hIndex >= app.history.length - 1) { atEnd("redo"); return false; }
    redo0();
    changed("redo");
    return true;
  }
  core.ef = undo; core.uc = redo;
  // Returns to step `index` of the history (0 = oldest).
  function jump(index) {
    sync();
    index = Math.round(+index);
    if (!(index >= 0 && index < app.history.length)) return false;
    if (index === app.hIndex && !app.live.length) return false;
    app.hIndex = index;
    core.a_(app.history[index]);
    changed("jump");
    return true;
  }
  // Forgets every step but the current state.
  function clearHistory() {
    const text = stringify(app.project);
    if (text === null) return;
    app.history = [text]; app.hIndex = 0; meta = [];
    sync("start");
    changed("clear");
  }

  // La(project, { reason }) replaces the project. The base build reset the history here, so New
  // and Open could not be undone. With a reason the new project becomes the next history step and
  // the state before it is kept as a recovery snapshot. Without a reason (start-up, automation
  // API) the history is reset as before; { resetHistory: false } leaves it to the caller.
  const setProject0 = core.La;
  core.La = function (project, opts = {}) {
    const reason = opts && opts.reason;
    if (!started || !reason || opts.resetHistory !== undefined) {
      const result = setProject0(project, opts);
      // A reset history starts new descriptions: sync() would otherwise keep the description of an
      // old step whose text equals the new project.
      if (!opts || opts.resetHistory !== false) meta = [];
      sync(reason || (started ? "set" : "start"));
      known();
      if (started) { projectReplaced("set", reason || "set"); changed("set", reason || "set"); }
      return result;
    }
    sync();
    const before = app.history[app.hIndex];
    const result = setProject0(project, { ...opts, resetHistory: false });      // throws on a file that is no project: nothing has changed then
    const text = stringify(app.project), H = app.history;
    if (text !== null && H[app.hIndex] !== text) { H.length = app.hIndex + 1; H.push(text); app.hIndex = H.length - 1; }
    sync(reason); trim();
    if (typeof before === "string" && before !== text) checkpoint(BEFORE[reason] || `Before ${labelOf(reason).toLowerCase()}`, { text: before });
    known();
    projectReplaced("set", reason);
    changed("set", reason);
    return result;
  };

  // Replaces the project and brings the viewport, solver and panels up to date.
  function applyProject(project, reason, { reset = false } = {}) {
    stopPlayback();
    const key = c => JSON.stringify([c.model, c.rigMap, c.profile, c.color]), cur = app.project;
    const sameModels = !!cur && cur.chars.length === project.chars.length && project.chars.every((c, i) => key(c) === key(cur.chars[i]));
    core.La(project, reset ? { resetHistory: true, reason } : { reason });
    if (sameModels) { syncSolver(); emitCore("project", "restore"); emitCore("frame"); }
    else emitCore("rebuild-models");                // the core rebuilds the characters, then emits "project" and "frame"
  }

  // ---- history in IndexedDB --------------------------------------------------------------------
  // One record per tab, key = tab id:
  //   { v: 1, tab, sid, t, index, base, steps: [{ n, r, t, x?, d? }] }
  // base is the full text of the first stored step; steps[j].d = [p, q, mid] rebuilds step j from
  // step j-1: its first p and last q characters with `mid` in between. A single edit changes one
  // place of the JSON text, so a step costs a few hundred characters instead of the whole project.
  const PERSIST_DELAY = 350;
  const PERSIST_BUDGET = 24e6;         // characters per tab; older steps are left out of the record beyond that
  const HISTORY_MAX_AGE = 14 * 864e5;  // records of tabs that were not seen for two weeks are removed
  let persistTimer = 0, persistReady = false, persistDirty = false;
  const canPersist = () => TAB !== "solo";      // without a tab id the record could belong to another window

  function delta(a, b) {
    const n = Math.min(a.length, b.length);
    let p = 0, q = 0;
    while (p < n && a.charCodeAt(p) === b.charCodeAt(p)) p++;
    while (q < n - p && a.charCodeAt(a.length - 1 - q) === b.charCodeAt(b.length - 1 - q)) q++;
    return [p, q, b.slice(p, b.length - q)];
  }
  const applyDelta = (a, [p, q, mid]) => a.slice(0, p) + mid + a.slice(a.length - q);

  const stepInfo = m => ({ n: m.n, r: m.reason, t: m.t, ...(m.detail !== undefined ? { x: m.detail } : {}) });
  const diffed = i => { const m = meta[i], H = app.history; if (m.dp !== H[i - 1]) { m.d = delta(H[i - 1], H[i]); m.dp = H[i - 1]; } return m.d; };
  // The descriptions (meta) of the steps of every record built, for confirmRecord() below.
  const recordSteps = new WeakMap();
  function historyRecord(t = Date.now()) {
    sync();
    const H = app.history, cur = app.hIndex;
    if (!H.length) return null;
    for (let i = 1; i < H.length; i++) diffed(i);
    const cost = i => meta[i].d[2].length + 24;
    let first = 0, last = H.length - 1, total = H[0].length;
    for (let i = 1; i <= last; i++) total += cost(i);
    while (total > PERSIST_BUDGET && first < cur) { total += H[first + 1].length - H[first].length - cost(first + 1); first++; }
    while (total > PERSIST_BUDGET && last > cur) { total -= cost(last); last--; }
    const rec = { v: 1, tab: TAB, sid: SID, t, index: cur - first, base: H[first], steps: meta.slice(first, last + 1).map((m, j) => ({ ...stepInfo(m), ...(j ? { d: m.d } : {}) })) };
    recordSteps.set(rec, meta.slice(first, last + 1));
    return rec;
  }
  // The newest record that IndexedDB confirmed: { t, sid }. Each step in it is marked with the time of
  // that record (m.ct) and its position there (m.cj), so the journal can name it instead of repeating it.
  // A step description never changes its text (sync() makes a new one), so the mark stays true.
  let confirmed = null;
  function confirmRecord(rec) {
    const steps = recordSteps.get(rec);
    if (!steps || (confirmed && rec.t < confirmed.t)) return;
    confirmed = { t: rec.t, sid: rec.sid };
    steps.forEach((m, j) => { m.ct = rec.t; m.cj = j; });
  }
  function schedulePersist(delay = PERSIST_DELAY) {
    persistDirty = true;
    if (!persistReady || !canPersist()) return;
    clearTimeout(persistTimer);
    persistTimer = setTimeout(() => persistHistory(), delay);
  }
  const canStore = () => persistReady && persistDirty && canPersist() && storage.mode === "indexeddb";
  // Writes the record now. `now` starts the write without any wait (page unload); `rec` is a
  // record prepared by the caller.
  function persistHistory(now = false, rec = null) {
    clearTimeout(persistTimer); persistTimer = 0;
    if (!canStore()) return Promise.resolve(false);
    rec = rec || historyRecord();
    if (!rec) return Promise.resolve(false);
    persistDirty = false;
    return (now ? store.putNow("history", TAB, rec) : store.put("history", TAB, rec)).then(() => {
      confirmRecord(rec);
      forget("history-store");
      const j = readJournal();
      if (j && !(j.t > rec.t)) removeItem("sessionStorage", JOURNAL_KEY);       // the database now holds that state or a newer one
      return true;
    }, err => {
      persistDirty = true;
      report("the undo history could not be stored", err);
      tellOnce("history-store", `The undo history could not be stored in the browser database (${err && err.message ? err.message : err}). It stays available until this tab is reloaded.`);
      return false;
    });
  }

  // What the tab held when this page loaded: the autosaved project text and the page load that wrote it.
  // The head: the page load that wrote the per-tab autosave, and which history step the autosave is.
  // It is written together with the sessionStorage copy and removed when that copy is refused.
  //   { sid, t, len, n?, r?, s?, back?, next? }
  //   len       length of the autosaved text
  //   n, r, s   number, reason and time of the current step (only when the autosave is its text, and
  //             only once start-up has settled the history: a restore renumbers the steps)
  //   back      numbers of up to 32 steps before it, nearest first
  //   next      number of the step after it (a redo step); 0 when there is none
  // When the history record of that page load lags behind (its last writes were lost), the head
  // still tells where the autosaved state belongs.
  const HEAD_KEY = "motion-editor.history.head.v1";
  function headInfo(text, t) {
    const head = { sid: SID, t, len: text.length };
    sync();
    const i = app.hIndex, m = meta[i];
    if (persistReady && m && app.history[i] === text) {
      Object.assign(head, { n: m.n, r: m.reason, s: m.t, back: meta.slice(Math.max(0, i - 32), i).map(x => x.n).reverse(), next: meta[i + 1] ? meta[i + 1].n : 0 });
    }
    return head;
  }
  // The journal: the history as it is when the page is hidden or left, written to sessionStorage,
  // because the browser does not always complete a write to IndexedDB that starts while the page
  // unloads, and sessionStorage is written at once and survives the reload of the tab. A step that
  // belongs to the newest record IndexedDB confirmed is named by its position there (k); any other
  // step is the difference from the step before it (d); a first step that is neither is written in
  // full (s). A large timeline therefore costs a few characters per step, not its whole text.
  //   { v: 2, tab, sid, t, on: [t, sid] of the record that k refers to, or null, index, steps: [{ n, r, t, x?, k | d | s }] }
  // Start-up takes the newer of the journal and the database record; the journal is removed once the
  // database caught up.
  const JOURNAL_KEY = "motion-editor.history.journal.v1", JOURNAL_MAX = 2e6;     // characters
  function journalRecord(t) {
    sync();
    const H = app.history, known = m => !!confirmed && m.ct === confirmed.t;
    if (!H.length) return null;
    // Steps before the first confirmed one were left out of the record (its size budget): here too.
    const k = meta.findIndex(known), first = k > 0 && k <= app.hIndex ? k : 0;
    const steps = [];
    for (let i = first; i < H.length; i++) {
      const m = meta[i];
      steps.push({ ...stepInfo(m), ...(known(m) ? { k: m.cj } : i === first ? { s: H[i] } : { d: diffed(i) }) });
    }
    return { v: 2, tab: TAB, sid: SID, t, on: confirmed ? [confirmed.t, confirmed.sid] : null, index: app.hIndex - first, steps };
  }
  const validJournal = j => isObj(j) && j.v === 2 && j.tab === TAB && Array.isArray(j.steps) && j.steps.length > 0 && Number.isFinite(j.t) && Number.isFinite(j.index);
  const readJournal = () => { try { const j = JSON.parse(readItem("sessionStorage", JOURNAL_KEY) || "null"); return validJournal(j) ? j : null; } catch { return null; } };
  function writeJournal(j) {
    const text = j && stringify(j);
    // A journal that cannot be written must not leave an older one behind: that one would win at start-up.
    if (!text || text.length > JOURNAL_MAX || writeItem("sessionStorage", JOURNAL_KEY, text)) { removeItem("sessionStorage", JOURNAL_KEY); return false; }
    return true;
  }
  const rawSession = readItem("sessionStorage", PROJECT_KEY);
  let prevHead = (() => { try { const h = JSON.parse(readItem("sessionStorage", HEAD_KEY) || "null"); return isObj(h) ? h : {}; } catch { return {}; } })();

  const validRecord = rec => isObj(rec) && rec.v === 1 && typeof rec.base === "string" && Array.isArray(rec.steps) && rec.steps.length > 0 && Number.isFinite(rec.t);
  // The texts of the steps of a database record, or null when it is damaged.
  function recordTexts(rec) {
    const texts = [rec.base];
    for (let j = 1; j < rec.steps.length; j++) {
      const d = rec.steps[j] && rec.steps[j].d;
      if (!Array.isArray(d) || d.length !== 3) return null;
      texts.push(applyDelta(texts[j - 1], d));
    }
    return texts;
  }
  // The texts of the steps of a journal, or null when it cannot be read with the database record `rec`.
  function journalTexts(j, rec, recTexts) {
    const texts = [];
    for (const s of j.steps) {
      if (!isObj(s)) return null;
      if (Number.isInteger(s.k)) {
        if (!recTexts || !Array.isArray(j.on) || rec.t !== j.on[0] || rec.sid !== j.on[1] || !(s.k >= 0 && s.k < recTexts.length)) return null;
        texts.push(recTexts[s.k]);
      } else if (typeof s.s === "string") texts.push(s.s);
      else if (Array.isArray(s.d) && s.d.length === 3 && texts.length) texts.push(applyDelta(texts[texts.length - 1], s.d));
      else return null;
    }
    return texts;
  }

  // Takes over the stored history when it leads to the project this tab was reloaded with
  // (`autosaved`, the text of the per-tab autosave). The source is the newer of the database record
  // and the journal. When the page load that wrote the autosave wrote the source as well, its head
  // (see headInfo) places the autosaved state exactly:
  //   - the head step is in the source: the position moves there (an undo, redo or jump was not
  //     stored in time); its redo steps stay only when the head names the same next step;
  //   - it is not: the autosaved state follows the nearest earlier step of the head that is in the
  //     source (a commit was not stored in time); the steps after that one were the redo steps the
  //     commit removed.
  // Otherwise (an older head, another page load) the text decides:
  //   - the current step of the source is that text: restored as it was, redo steps included;
  //   - another step is: the position moves to the nearest such step;
  //   - no step is, and the source comes from the page load that wrote the autosave: all stored steps
  //     are kept as undo steps and the project becomes the next step (their order is not known).
  // A source of unknown origin that does not hold the text is left alone.
  async function restoreHistory(autosaved) {
    if (!canPersist() || typeof autosaved !== "string") return false;
    const stored = await store.get("history", TAB), journal = readJournal();
    const base = validRecord(stored) ? stored : null, baseTexts = base && recordTexts(base);
    let rec = baseTexts ? base : null, texts = baseTexts;
    if (journal && !(rec && rec.t >= journal.t)) {
      const jt = journalTexts(journal, base, baseTexts);
      if (jt) { rec = journal; texts = jt; }
    }
    if (!rec) return false;
    const steps = rec.steps, at = n => steps.findIndex(s => isObj(s) && s.n === n), head = prevHead;
    const sameLoad = !!head.sid && rec.sid === head.sid;
    // The head describes the sessionStorage copy; the autosave may come from a stand-in record instead.
    const headFits = sameLoad && Number.isFinite(head.n) && autosaved === rawSession && head.len === autosaved.length;
    let index = Math.min(texts.length - 1, Math.max(0, rec.index | 0)), append = false, keep = texts.length, redo = true, appended = null;
    if (headFits) {
      const j = at(head.n);
      if (j >= 0) { index = j; redo = !steps[j + 1] || steps[j + 1].n === head.next; }
      else {
        append = true;
        appended = { n: head.n, reason: typeof head.r === "string" ? head.r : "unsaved", t: Number.isFinite(head.s) ? head.s : head.t };
        const p = (Array.isArray(head.back) ? head.back : []).map(at).find(k => k >= 0);
        if (p !== undefined) keep = p + 1;
      }
    } else if (texts[index] !== autosaved) {
      let found = -1;
      texts.forEach((s, j) => { if (s === autosaved && (found < 0 || Math.abs(j - index) < Math.abs(found - index))) found = j; });
      if (found >= 0) index = found;
      else if (sameLoad) append = true;
      else return false;
    }
    if (rec === journal) persistDirty = true;                 // the database gets the journal's state
    sync();
    const H = app.history, edited = H.length > 1;        // the user was faster than the database
    const past = append ? texts.slice(0, keep) : texts.slice(0, index);
    const future = edited || append || !redo ? [] : texts.slice(index + 1);
    const info = j => { const s = steps[j]; return { n: s.n, reason: s.r, t: s.t, ...(typeof s.x === "string" ? { detail: s.x } : {}) }; };
    // Where each source step is in the database record (-1: not there), so that the journal of this
    // page load can name those steps before its own first write is confirmed.
    const origin = rec === base ? texts.map((_, j) => j) : steps.map(s => (isObj(s) && Number.isInteger(s.k) ? s.k : -1));
    const next = [];
    past.forEach((s, j) => next.push({ s, ...info(j), o: origin[j] }));
    // The first step in memory is the state the page started with: it takes the place of the stored
    // step (its text may differ where the loader tidied the data) or follows the stored steps.
    H.forEach((s, j) => next.push(j > 0 ? meta[j] : !append ? { ...info(index), s } : { ...meta[0], reason: "unsaved", ...appended }));
    future.forEach((s, j) => next.push({ s, ...info(index + 1 + j), o: origin[index + 1 + j] }));
    app.history = next.map(m => m.s);
    app.hIndex += past.length;
    meta = next.map(m => ({ s: m.s, n: m.n, reason: m.reason, t: m.t, ...(m.detail !== undefined ? { detail: m.detail } : {}) }));
    if (base && next.some(m => m.o >= 0)) {
      confirmed = { t: base.t, sid: base.sid };
      next.forEach((m, i) => { if (m.o >= 0) { meta[i].ct = base.t; meta[i].cj = m.o; } });
    }
    let n = 0;
    for (const m of meta) { if (!(m.n > n)) m.n = n + 1; n = m.n; }       // numbers stay ascending
    seq = Math.max(seq, n);
    trim();
    return true;
  }
  // Removes the history records of tabs that have not been open for two weeks.
  async function pruneHistoryRecords() {
    const conn = await database();
    if (!conn) return;
    await transact(conn, "history", "readwrite", os => new Promise((resolve, reject) => {
      const walk = os.openCursor();
      walk.onerror = () => reject(walk.error);
      walk.onsuccess = () => {
        const c = walk.result;
        if (!c) return resolve();
        if (c.key !== TAB && !(isObj(c.value) && Date.now() - c.value.t < HISTORY_MAX_AGE)) c.delete();
        c.continue();
      };
    }));
  }

  // ---- autosave ----------------------------------------------------------------------------------
  // Replaces Am of the core. Every change schedules one write, 400 ms after the last change:
  //   sessionStorage   the working copy of this tab, always;
  //   localStorage     the seed for new tabs, once the project differs from what this tab loaded.
  //                    A tab that is only reloaded therefore does not put its old project over the
  //                    newer one of another tab (audit data-history, defect 5).
  // When the browser refuses a write (the storage holds about 5 MB for all tabs, the clip library
  // and the clipboard), the text goes to the IndexedDB store "autosave" instead: record "live:<tab>"
  // stands in for sessionStorage, record "seed" for localStorage; start-up reads them back.
  const SAVE_DELAY = 400;
  const liveId = () => "live:" + TAB, SEED_ID = "seed";
  let saveTimer = 0, baseline, seedDirty = false, lastWritten = null;
  let sessionCopy = null;              // { text, t } of the last per-tab copy that sessionStorage took
  const writeHead = () => { if (sessionCopy && writeItem("sessionStorage", HEAD_KEY, JSON.stringify(headInfo(sessionCopy.text, sessionCopy.t)))) removeItem("sessionStorage", HEAD_KEY); };
  // Stand-in records that may exist. Whether a seed record exists is unknown until this tab has
  // written the seed once, and again after another tab reports that it wrote one.
  const fallback = { live: false, seed: true };

  function autosave() {
    if (baseline === undefined) baseline = stringify(app.project);            // the first call is the load at start-up
    app.saved = false; emitCore("saved");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => writeAutosave(), SAVE_DELAY);
  }
  core.Am = autosave;

  const isQuota = err => !!err && (err.name === "QuotaExceededError" || err.code === 22 || err.name === "NS_ERROR_DOM_QUOTA_REACHED");
  const fallbackRecord = (id, kind, text, t) => ({ id, kind, tab: TAB, t, name: app.project.name, take: app.project.take, fps: app.project.fps, length: app.project.length, size: text.length, enc: "text", data: text, stored: text.length });
  const dropFallback = id => store.remove("autosave", [id]).catch(err => report("an autosave record could not be removed", err));

  function writeAutosave({ unloading = false } = {}) {
    clearTimeout(saveTimer); saveTimer = 0;
    if (!app.project) return;
    const text = stringify(app.project);
    if (text === null) { tellOnce("autosave-json", "This timeline could not be autosaved: it cannot be written as JSON.", "error"); return; }
    if (text !== baseline) seedDirty = true;
    const t = Date.now(), jobs = [];
    const errSession = writeItem("sessionStorage", PROJECT_KEY, text);
    const errSeed = seedDirty ? writeItem("localStorage", PROJECT_KEY, text) : null;
    lastWritten = text;
    // The record id of the per-tab stand-in is known once the tab id is settled (claimTab).
    const put = kind => jobs.push(tabClaim.then(() => { const id = kind === "live" ? liveId() : SEED_ID; return (unloading ? store.putNow : store.put)("autosave", id, fallbackRecord(id, kind, text, t)); }));
    if (!errSession) {
      sessionCopy = { text, t };
      writeHead();                     // a head that cannot be written is removed: one that describes an older autosave would mislead
      if (fallback.live) { fallback.live = false; dropFallback(liveId()); }
    } else {
      removeItem("sessionStorage", PROJECT_KEY); removeItem("sessionStorage", HEAD_KEY); sessionCopy = null;        // an older copy must not win at the next reload
      fallback.live = true; put("live");
    }
    if (errSeed) { fallback.seed = true; put("seed"); announce("seed"); }
    else if (seedDirty && fallback.seed) { fallback.seed = !channel; dropFallback(SEED_ID); }
    if (!jobs.length) { app.saved = true; forget("storage-full"); forget("storage-lost"); emitCore("saved"); return; }
    const err = errSession || errSeed;
    const lost = e => {
      if (e) report("the autosave could not be stored in the browser database", e);
      tellOnce("storage-lost", "This timeline could not be autosaved: the browser storage refused it and the browser database is not available. Use Save to download the project.", "error");
      emitCore("saved");
    };
    Promise.all(jobs).then(() => {
      if (storage.mode !== "indexeddb") return lost();
      app.saved = true;
      tellOnce("storage-full", isQuota(err)
        ? "The browser storage is full (about 5 MB, shared by every Motion Editor tab, the clip library and the clipboard). This timeline is now autosaved in the browser database instead. Delete clips or poses you no longer need to free the storage."
        : `The browser storage refused the autosave (${err.message}). This timeline is now autosaved in the browser database instead.`);
      emitCore("saved");
    }, lost);
  }
  // The page is hidden or unloaded: nothing may wait for a timer (audit data-history, defect 2).
  function flush() {
    if (!started || !app.project) return;
    if (saveTimer || stringify(app.project) !== lastWritten) writeAutosave({ unloading: true });
    if (!canStore()) return;
    const rec = historyRecord();
    if (!rec) return;
    writeJournal(journalRecord(rec.t));          // the same time: when the database write survives, it wins
    persistHistory(true, rec);
  }
  window.addEventListener("pagehide", flush);
  window.addEventListener("beforeunload", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });

  // Start-up: a stand-in record takes the place of a storage area that refused the last write.
  //   live:<tab>   newer than the last per-tab write of this tab
  //   seed         when this tab has no project of its own (a new tab starts from the seed)
  // Returns the project text that was applied, or null.
  async function recoverFallback() {
    const own = await store.get("autosave", liveId());
    let rec = null, text = null;
    if (isObj(own)) {
      // The stand-in counts when sessionStorage is empty or older and holds another text. The
      // unload handler may have written the same project to sessionStorage in the meantime.
      if (!rawSession || !(prevHead.t >= own.t)) { text = await unpack(own); if (text !== rawSession) rec = own; }
      if (rec) fallback.live = true; else dropFallback(liveId());
    }
    if (!rec && !rawSession) { const seed = await store.get("autosave", SEED_ID); if (isObj(seed)) { rec = seed; text = await unpack(seed); } }
    if (!rec) return null;
    if (app.history.length > 1 || text === rawSession) return null;         // the user is already editing, or nothing is newer
    const project = JSON.parse(text);
    if (!isObj(project) || project.app !== "MotionEditor" || !Array.isArray(project.chars) || !project.chars.length) return null;
    applyProject(project, "start", { reset: true });
    // The tab's own copy (or the newest seed) is back; that is no edit, so the seed of the other
    // tabs is left alone until the user changes something (audit data-history, defect 5).
    baseline = stringify(app.project); seedDirty = false;
    toast(`Restored the autosave of “${app.project.name}” from the browser database (the browser storage was full when it was saved).`);
    return text;
  }

  // ---- recovery snapshots --------------------------------------------------------------------------
  // Records of the store "autosave", key = id:
  //   { id: "snap:<tab>:<time>:<n>", kind: "snapshot", tab, t, reason, name, take, fps, length,
  //     size (characters of the project JSON), hash, enc: "gzip" | "text", data, stored (bytes) }
  // A state that equals the newest snapshot of this tab is not stored again. lastSnap describes that
  // snapshot (hash and size of its text; t: when the last snapshot was stored or found unnecessary).
  const SNAPSHOT_MAX_AGE = 14 * 864e5;         // snapshots of other tabs are removed after two weeks
  let lastSnap = { hash: 0, size: -1, t: Date.now() };
  // Snapshot writes and deletions run one after the other, once the tab id is settled; each one sees
  // lastSnap as the jobs before it left it. A failed job does not stop the queue.
  let snapQueue = tabClaim, snapCount = 0;
  const queueSnap = fn => { const job = snapQueue.then(fn); snapQueue = job.catch(() => null); return job; };

  function snapshotsChanged(extra) { EXT12.emit("autosaves"); announce("autosaves", extra); if (panelOpen() && popTab === "recover") renderPanel(); refreshBakeInfo(); }
  const headOf = text => { try { const p = JSON.parse(text); return { name: String(p.name || "Untitled"), take: String(p.take || ""), fps: p.fps, length: p.length }; } catch { return { name: "Untitled", take: "" }; } };

  // Stores a recovery snapshot. Resolves with its id, or with null when nothing was stored.
  //   options.text     the project text to store (default: the project as it is now)
  //   options.manual   asked for by the user: stored even when automatic snapshots are off
  function checkpoint(reason = "Checkpoint", { text, manual = false } = {}) {
    if ((!manual && !settings.snapshots) || !app.project) return Promise.resolve(null);
    const current = text === undefined;
    if (current) text = stringify(app.project);
    if (typeof text !== "string") return Promise.resolve(null);
    const hash = fnv(text), t = Date.now();
    const head = current ? { name: app.project.name, take: app.project.take, fps: app.project.fps, length: app.project.length } : headOf(text);
    let before = null;
    return queueSnap(async () => {
      if (hash === lastSnap.hash && text.length === lastSnap.size) return null;      // the newest snapshot of this tab holds this state
      before = lastSnap;
      lastSnap = { hash, size: text.length, t };
      const id = `snap:${TAB}:${t.toString(36)}:${(snapCount++).toString(36)}`;
      const packed = await pack(text);
      await store.put("autosave", id, { id, kind: "snapshot", tab: TAB, t, reason: String(reason), ...head, size: text.length, hash, ...packed });
      await pruneSnapshots().catch(err => report("old snapshots could not be removed", err));
      forget("snapshot-store");
      snapshotsChanged();
      return id;
    }).catch(err => {
      if (before && lastSnap.hash === hash) lastSnap = { ...before, t };
      report("a recovery snapshot could not be stored", err);
      tellOnce("snapshot-store", `A recovery snapshot could not be stored (${err && err.message ? err.message : err}). Use Save to keep a copy of the project.`);
      return null;
    });
  }
  // The timed snapshot: due when the interval has passed since the last one and the project differs from it.
  function tick(now = Date.now()) {
    if (!started || !settings.snapshots || !app.project || now - lastSnap.t < settings.interval * 60000) return Promise.resolve(null);
    const text = stringify(app.project);
    if (text === null) return Promise.resolve(null);
    if (fnv(text) === lastSnap.hash && text.length === lastSnap.size) { lastSnap.t = Date.now(); return Promise.resolve(null); }
    return checkpoint("Timed snapshot", { text });
  }
  // Keeps the newest `keep` snapshots of this tab; removes what other tabs left behind long ago.
  async function pruneSnapshots() {
    const all = await store.all("autosave"), now = Date.now(), drop = new Set();
    const mine = all.filter(r => isObj(r.value) && r.value.kind === "snapshot" && r.value.tab === TAB).sort((a, b) => b.value.t - a.value.t);
    for (const r of mine.slice(settings.keep)) drop.add(r.key);
    for (const r of all) if (!isObj(r.value) || !Number.isFinite(r.value.t) || (r.value.tab !== TAB && now - r.value.t > SNAPSHOT_MAX_AGE)) drop.add(r.key);
    if (drop.size) await store.remove("autosave", [...drop]);
    return drop.size;
  }
  const FALLBACK_REASON = { live: "Autosave of a tab (the browser storage was full)", seed: "Latest autosave (the browser storage was full)" };
  // The stored snapshots, newest first:
  //   { id, kind, time, tab, thisTab, reason, name, take, fps, length, size, stored, compressed }
  async function listSnapshots() {
    const all = await store.all("autosave");
    return all.map(r => r.value).filter(v => isObj(v) && typeof v.id === "string" && Number.isFinite(v.t)).sort((a, b) => b.t - a.t).map(v => ({
      id: v.id, kind: v.kind || "snapshot", time: v.t, tab: v.tab, thisTab: v.tab === TAB, reason: v.kind === "snapshot" ? v.reason || "Snapshot" : FALLBACK_REASON[v.kind] || "Autosave",
      name: v.name || "Untitled", take: v.take || "", fps: v.fps, length: v.length, size: v.size, stored: Number.isFinite(v.stored) ? v.stored : v.size, compressed: v.enc === "gzip",
    }));
  }
  async function snapshotText(id) {
    const rec = await store.get("autosave", id);
    if (!isObj(rec)) throw new Error("this snapshot no longer exists");
    return { rec, text: await unpack(rec) };
  }
  // Replaces the timeline by a snapshot, as one undo step. Resolves with the clip name.
  async function restoreSnapshot(id) {
    const { text } = await snapshotText(id);
    const project = JSON.parse(text);
    if (!isObj(project) || project.app !== "MotionEditor" || !Array.isArray(project.chars) || !project.chars.length) throw new Error("the snapshot does not hold a Motion Editor project");
    applyProject(project, "recover");
    return app.project.name;
  }
  const fileSafe = s => String(s || "").replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "") || "Untitled";
  async function downloadSnapshot(id) {
    const { rec, text } = await snapshotText(id);
    const d = new Date(rec.t), p2 = n => String(n).padStart(2, "0");
    const stamp = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
    const file = `${fileSafe(rec.name)}_${fileSafe(rec.take || "take")}_snapshot_${stamp}.motion.json`;
    saveFile(file, JSON.stringify(JSON.parse(text), null, 2), "application/json");
    return file;
  }
  // The newest stored snapshot of this tab becomes the one a new snapshot is compared with (none: any
  // state is stored). Runs in the snapshot queue.
  async function primeLastSnap() {
    const own = (await store.all("autosave")).map(r => r.value).filter(v => isObj(v) && v.kind === "snapshot" && v.tab === TAB).sort((a, b) => b.t - a.t)[0];
    lastSnap = own && Number.isFinite(own.hash) && Number.isFinite(own.size) ? { hash: own.hash, size: own.size, t: lastSnap.t } : { hash: 0, size: -1, t: lastSnap.t };
  }
  // Deleting the newest snapshot makes its state storable again ("Snapshot now", before New ...).
  function deleteSnapshots(ids) {
    return queueSnap(async () => {
      await store.remove("autosave", ids);
      await primeLastSnap();
      snapshotsChanged({ deleted: true });
    });
  }
  // After start-up: the newest snapshot of an earlier page load of this tab is the one to compare with.
  async function primeSnapshots() {
    await pruneSnapshots();
    await queueSnap(() => (lastSnap.size < 0 ? primeLastSnap() : null));
  }

  // ---- settings --------------------------------------------------------------------------------
  function applySettings() {
    app.hCap = settings.cap;
    sync();
    const n = app.history.length;
    trim();
    if (started) {
      if (app.history.length !== n) changed("settings"); else if (panelOpen()) renderPanel();
      pruneSnapshots().then(k => { if (k) snapshotsChanged(); }, err => report("old snapshots could not be removed", err));
    }
  }
  function configure(patch) {
    settings = cleanSettings({ ...settings, ...(isObj(patch) ? patch : {}) });
    settingsStore.set(settings);                 // tells the user when the browser refuses; the setting still holds in this tab
    applySettings();
    return { ...settings };
  }
  settingsStore.on((value, { remote }) => { if (remote) { settings = cleanSettings(value); applySettings(); } });

  // ---- user interface ----------------------------------------------------------------------------
  const CSS = `
.topbar .btn:disabled, .hist-pop .btn:disabled { opacity: .32; cursor: default; pointer-events: none; }
.topbar .saved.hist-link, .statusbar .hist-status { cursor: pointer; border-radius: 4px; }
.topbar .saved.hist-link { padding: 3px 5px; margin: 0 1px; }
.topbar .saved.hist-link:hover, .topbar .saved.hist-link.on { background: #262c35; color: var(--text); }
.statusbar .hist-status { display: inline-flex; align-items: center; gap: 5px; height: 20px; padding: 0 6px; border: 0; background: none; color: var(--dim); font-size: 12px; font-variant-numeric: tabular-nums; }
.statusbar .hist-status:hover, .statusbar .hist-status.on { background: #262c35; color: var(--text); }
.hist-pop { position: fixed; top: 52px; right: 10px; width: 392px; max-width: calc(100vw - 20px); max-height: calc(100vh - 96px); z-index: 40; display: none; flex-direction: column;
  background: var(--panel); border: 1px solid var(--line2); border-radius: 8px; box-shadow: 0 14px 40px rgba(0, 0, 0, .55); }
.hist-pop.open { display: flex; }
.hist-pop .insp-head { padding: 9px 10px 4px 12px; }
.hist-pop .clip-x { font-size: 19px; line-height: 1; padding: 0 4px; }
.hist-pop .subtabs button { padding: 6px 12px 6px; }
.hist-body { overflow: auto; padding: 8px; display: flex; flex-direction: column; gap: 8px; min-height: 0; }
.hist-list { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 6px; background: #161a20; overflow: auto; min-height: 66px; max-height: 44vh; flex: none; }
.hist-step { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; gap: 8px; align-items: baseline; padding: 3px 8px 3px 4px; cursor: pointer; color: #c9d1db; flex: none; }
.hist-step:hover { background: #20262e; }
.hist-step.cur { background: #17586a; color: #fff; }
.hist-step.redo { color: var(--mute); }
.hist-step.redo .what b { font-style: italic; }
.hist-step .n { color: var(--mute); font-size: 11px; text-align: right; font-variant-numeric: tabular-nums; }
.hist-step.cur .n, .hist-step.cur .when, .hist-step.cur .what i { color: #b9e6f0; }
.hist-step .what { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hist-step .what b { font-weight: 600; }
.hist-step .what i { font-style: normal; color: var(--dim); }
.hist-step .when { color: var(--mute); font-size: 11.5px; font-variant-numeric: tabular-nums; }
.hist-snaps { display: flex; flex-direction: column; gap: 6px; }
.snap { border: 1px solid var(--line); border-radius: 6px; background: #1a1f26; padding: 6px 8px 7px; display: flex; flex-direction: column; gap: 4px; }
.snap-top { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.snap-top b { font-weight: 600; font-variant-numeric: tabular-nums; flex: none; }
.snap-top span.why { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #c9d1db; }
.snap-sub { color: var(--dim); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.snap .btnrow { flex-wrap: nowrap; }
.hist-pop .row > label { flex-basis: 150px; }
.hist-pop .row .hint { white-space: normal; }
`;
  const HISTORY_ICON = "M4 12a8 8 0 1 0 2.5-5.8M4 4.5V9h4.5M12 8v4.4l2.9 1.7";      // an arrow turning back around clock hands
  const historyIcon = size => { const svg = icon("reset", size); svg.querySelector("path").setAttribute("d", HISTORY_ICON); return svg; };
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const sizeText = n => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB` : n < 1073741824 ? `${(n / 1048576).toFixed(1)} MB` : `${(n / 1073741824).toFixed(1)} GB`);
  const pad2 = n => String(n).padStart(2, "0");
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const clock = t => { const d = new Date(t); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`; };
  const dayClock = t => { const d = new Date(t); return d.toDateString() === new Date().toDateString() ? clock(t) : `${d.getDate()} ${MONTHS[d.getMonth()]} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
  const ago = t => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 90 ? `${Math.round(s)} s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : s < 129600 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} days ago`; };

  let pop = null, popTab = "steps", undoBtn = null, redoBtn = null, statusBtn = null, savedChip = null, lastShown = -1, listScroll = 0;
  const panelOpen = () => !!pop && pop.classList.contains("open");

  function refreshButtons() {
    if (!undoBtn || !redoBtn) return;
    sync();
    const i = app.hIndex, n = app.history.length;
    undoBtn.disabled = i <= 0; redoBtn.disabled = i >= n - 1;
    undoBtn.title = i > 0 ? `Undo: ${labelOf(meta[i].reason)} (Ctrl+Z)` : "Undo (Ctrl+Z): nothing to undo";
    redoBtn.title = i < n - 1 ? `Redo: ${labelOf(meta[i + 1].reason)} (Ctrl+Y)` : "Redo (Ctrl+Y): nothing to redo";
    if (statusBtn) { statusBtn.lastChild.textContent = `History ${i + 1}/${n}`; statusBtn.title = `History, recovery snapshots and autosave settings (H). Step ${i + 1} of ${n}.`; }
  }
  function togglePanel(open = !panelOpen(), tab) {
    if (!pop) return;
    if (tab) popTab = tab;
    pop.classList.toggle("open", !!open);
    for (const b of [statusBtn, savedChip]) if (b) b.classList.toggle("on", !!open);
    lastShown = -1;
    if (open) renderPanel(); else clearEl(pop);
  }
  const storageHint = () => (storage.mode === "indexeddb" ? "kept in this browser" : storage.mode === "memory" ? "memory only" : "opening the database…");

  function renderPanel() {
    if (!panelOpen()) return;
    const old = pop.querySelector(".hist-list");
    if (old) listScroll = old.scrollTop;
    clearEl(pop);
    const tab = (id, label) => el("button" + (popTab === id ? ".on" : ""), { onclick: () => { popTab = id; lastShown = -1; renderPanel(); } }, label);
    const body = el("div.hist-body");
    pop.append(
      el("div.insp-head", null, historyIcon(15), el("b", null, "History"), el("span.grow"),
        el("span.hint", { title: storage.mode === "memory" ? `IndexedDB is not available: ${storage.error}` : `IndexedDB database “${DB_NAME}”, tab ${TAB}` }, storageHint()),
        el("button.clip-x", { title: "Close (Esc or H)", onclick: () => togglePanel(false) }, "×")),
      el("div.subtabs", null, tab("steps", "Steps"), tab("recover", "Recover"), tab("settings", "Settings")),
      body);
    if (popTab === "recover") renderRecover(body); else if (popTab === "settings") renderSettings(body); else renderSteps(body);
  }

  function renderSteps(body) {
    sync();
    const H = app.history, cur = app.hIndex, list = el("div.hist-list");
    let current = null;
    for (let i = H.length - 1; i >= 0; i--) {
      const m = meta[i], label = labelOf(m.reason);
      const row = el("div.hist-step" + (i === cur ? ".cur" : i > cur ? ".redo" : ""), {
        title: `${label}${m.detail ? " · " + m.detail : ""}\n${new Date(m.t).toLocaleString()}${i === cur ? "\nThe current state" : i > cur ? "\nClick to redo up to this step" : "\nClick to return to this step"}`,
        onclick: () => jump(i),
      }, el("span.n", null, m.n), el("span.what", null, el("b", null, label), m.detail ? el("i", null, "  " + m.detail) : null), el("span.when", null, dayClock(m.t)));
      if (i === cur) current = row;
      list.append(row);
    }
    body.append(
      el("div.btnrow", null,
        btn("Undo", undo, { icon: "undo", cls: "mini grow", disabled: cur <= 0, title: "Ctrl+Z" }),
        btn("Redo", redo, { icon: "redo", cls: "mini grow", disabled: cur >= H.length - 1, title: "Ctrl+Y or Ctrl+Shift+Z" }),
        el("span.hint", null, `step ${cur + 1} of ${H.length} · keeps ${settings.cap}`)),
      list,
      el("div.note", null, `Click a step to return to it. Steps above the highlighted one are redone with Redo until a new edit replaces them. ${
        storage.mode === "memory" ? "The history is kept in memory only and ends with a reload." : restored ? "This history was restored after the page was loaded again." : copiedFrom ? `This tab was opened as a copy of tab ${copiedFrom}; its history starts here and is stored separately.` : "The history of each tab is stored in this browser and restored after a reload."}`));
    list.scrollTop = listScroll;
    if (current && lastShown !== cur) { const top = current.offsetTop - list.offsetTop; if (top < list.scrollTop || top + current.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = Math.max(0, top - 40); }
    lastShown = cur;
    queueDetails();
  }

  let recoverToken = 0;
  const failed = what => err => { report(what, err); toast(`${what[0].toUpperCase()}${what.slice(1)}: ${err && err.message ? err.message : err}`, "error"); };
  function snapshotCard(s) {
    const where = s.kind !== "snapshot" ? "autosave" : s.thisTab ? "this tab" : `tab ${s.tab}`;
    return el("div.snap", null,
      el("div.snap-top", null, el("b", { title: new Date(s.time).toLocaleString() }, dayClock(s.time)), el("span.why", { title: s.reason }, s.reason), el("span.tag", null, where)),
      el("div.snap-sub", null, `“${s.name}”${s.take ? ` / ${s.take}` : ""} · ${sizeText(s.size)}${Number.isFinite(s.length) && Number.isFinite(s.fps) ? ` · ${s.length} frames at ${s.fps} fps` : ""} · ${ago(s.time)}`),
      el("div.btnrow", null,
        btn("Restore", () => restoreSnapshot(s.id).then(name => toast(`Restored the snapshot of “${name}” from ${dayClock(s.time)}. Undo (Ctrl+Z) returns to the timeline you had.`), failed("the snapshot could not be restored")),
          { icon: "reset", cls: "mini accent-o grow", title: "Replace the timeline by this snapshot (one undo step)" }),
        btn("Download", () => downloadSnapshot(s.id).then(file => toast(`Downloaded ${file}`), failed("the snapshot could not be downloaded")), { icon: "download", cls: "mini grow", title: "Save this snapshot as a .motion.json project file" }),
        btn("", () => deleteSnapshots([s.id]).catch(failed("the snapshot could not be deleted")), { icon: "trash", cls: "mini", title: "Delete this snapshot" })));
  }
  function renderRecover(body) {
    const list = el("div.hist-snaps", null, el("div.note", null, "Reading the snapshots…"));
    body.append(
      el("div.btnrow", null,
        btn("Snapshot now", () => checkpoint("Manual snapshot", { manual: true }).then(id => toast(id ? "Recovery snapshot stored." : "This state is already in the list.")),
          { icon: "save", cls: "mini accent-o grow", title: "Store the timeline as it is now" }),
        el("span.hint", null, settings.snapshots ? `every ${settings.interval} min · keeps ${settings.keep} per tab` : "automatic snapshots are off")),
      list,
      el("div.note", null, `A snapshot is a copy of the whole timeline, stored ${storage.mode === "memory" ? "in memory until this tab is reloaded" : "in this browser"}: on a timer while you work, and before New, Open, Quick Load, Insert, mirror and other operations that replace much of it. Restore is one undo step. Snapshots of other tabs are listed too, so a closed tab can be recovered here.`));
    const token = ++recoverToken;
    listSnapshots().then(items => {
      if (token !== recoverToken || !list.isConnected) return;
      clearEl(list);
      if (!items.length) list.append(el("div.note", null, "No snapshots yet."));
      for (const s of items) list.append(snapshotCard(s));
    }, err => { report("the snapshots could not be read", err); if (list.isConnected) clearEl(list).append(el("div.note.warn", null, `The snapshots could not be read: ${err && err.message ? err.message : err}`)); });
  }

  function renderSettings(body) {
    const field = (label, key, step, unit, hint) => el("div.row", null, el("label", null, label),
      numField({ value: settings[key], min: LIMITS[key][0], max: LIMITS[key][1], step, width: 76, unit, onCommit: v => configure({ [key]: v }) }), el("span.hint.grow", null, hint));
    const toggle = el("button.toggle" + (settings.snapshots ? ".on" : ""), { title: "Timed snapshots and snapshots before destructive operations", onclick: () => configure({ snapshots: !settings.snapshots }) }, el("i"));
    const usage = el("b", null, "…");
    body.append(
      field("Undo steps", "cap", 10, "", `${LIMITS.cap[0]} to ${LIMITS.cap[1]}, per tab`),
      el("div.row", null, el("label", null, "Automatic snapshots"), toggle, el("span.hint.grow", null, settings.snapshots ? "on" : "off: only “Snapshot now” stores one")),
      field("Snapshot every", "interval", 0.5, " min", "while the timeline changes"),
      field("Snapshots kept", "keep", 5, "", "per tab, oldest removed first"),
      el("div.kvline", null, el("span", null, "Stored in"), el("b", null, storage.mode === "indexeddb" ? `browser database “${DB_NAME}”` : storage.mode === "memory" ? "memory only (IndexedDB is not available)" : "…")),
      el("div.kvline", null, el("span", null, "Space used by this origin"), usage),
      el("div.kvline", null, el("span", null, "Tab"), el("b", null, TAB)),
      el("div.btnrow", null,
        btn("Clear undo history", () => { if (confirm("Forget every undo and redo step of this tab? The timeline itself stays as it is.")) clearHistory(); }, { cls: "mini grow", title: "Keep only the current state" }),
        btn("Delete snapshots of this tab", () => {
          if (!confirm("Delete every recovery snapshot of this tab?")) return;
          listSnapshots().then(items => deleteSnapshots(items.filter(s => s.thisTab && s.kind === "snapshot").map(s => s.id))).then(() => toast("The snapshots of this tab were deleted."), failed("the snapshots could not be deleted"));
        }, { icon: "trash", cls: "mini grow" })),
      el("div.note", null, "These settings apply to every tab of the editor in this browser. Autosave itself needs no setting: each tab keeps its own timeline, and the most recent edit seeds new tabs."));
    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => { usage.textContent = `${sizeText(e.usage || 0)} of ${sizeText(e.quota || 0)}`; }, () => { usage.textContent = "unknown"; });
    else usage.textContent = "unknown";
  }

  // The Bake & Export tab gets a RECOVERY section with the entry points of the History panel. The
  // tab rebuilds its whole content on every change, so an observer adds the section again.
  let bakeInfo = null;
  function refreshBakeInfo() {
    if (!bakeInfo || !bakeInfo.isConnected) return;
    const target = bakeInfo;
    listSnapshots().then(items => {
      const mine = items.filter(x => x.kind === "snapshot" && x.thisTab), all = items.filter(x => x.kind === "snapshot");
      target.textContent = all.length
        ? `${plural(mine.length, "snapshot")} of this tab, ${all.length - mine.length} of other tabs. Newest: ${dayClock(all[0].time)}, “${all[0].name}” (${all[0].reason}).`
        : "No recovery snapshots yet. They are stored every few minutes while you work and before New, Open, Quick Load, Insert and mirror.";
    }, err => { report("the snapshots could not be read", err); target.textContent = `The snapshots could not be read: ${err && err.message ? err.message : err}`; });
  }
  function bakeSection() {
    bakeInfo = el("div.note", null, "Reading the snapshots…");
    const sec = core.zt("RECOVERY", [
      el("div.btnrow", null,
        btn("Recover…", () => togglePanel(true, "recover"), { icon: "reset", cls: "grow", title: "Recovery snapshots: restore (one undo step) or download a saved timeline" }),
        btn("History…", () => togglePanel(true, "steps"), { icon: "undo", cls: "grow", title: "The undo steps of this tab (H)" })),
      bakeInfo]);
    sec.classList.add("hist-bake");
    return sec;
  }
  function attachBakeSection() {
    const panel = document.querySelector(".rpanel.p-bake");
    if (!panel) return;
    const add = () => { const body = panel.querySelector(".insp-body"); if (body && !body.querySelector(".hist-bake")) { body.append(bakeSection()); refreshBakeInfo(); } };
    new MutationObserver(add).observe(panel, { childList: true });
    add();
  }

  function buildUi() {
    document.head.append(el("style", null, CSS));
    const bar = document.querySelector("header.topbar"), buttons = bar ? [...bar.querySelectorAll("button.btn")] : [];
    undoBtn = buttons.find(b => /^Undo\b/.test(b.title)) || null;
    redoBtn = buttons.find(b => /^Redo\b/.test(b.title)) || null;
    // The "Saved" indicator of the top bar opens the panel; the bar has no room for another button.
    savedChip = bar && bar.querySelector(".saved");
    if (savedChip) { savedChip.classList.add("hist-link"); savedChip.title = "Autosave, history and recovery snapshots (H)"; savedChip.addEventListener("click", () => togglePanel()); }
    const status = document.querySelector(".statusbar"), after = status && status.querySelector(".st-saved");
    if (after) {
      statusBtn = el("button.hist-status", { onclick: () => togglePanel() }, historyIcon(13), el("span", null, "History"));
      after.after(el("span.vsep"), statusBtn);
    }
    attachBakeSection();
    pop = el("div.hist-pop");
    document.body.append(pop);
    window.addEventListener("keydown", e => {
      if (EXT12.isTypingTarget(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.toLowerCase() === "h" && !e.shiftKey) { e.preventDefault(); togglePanel(); }
    });
    // Esc closes the panel, but a draft comes first: the base handler (bubble phase on window) cancels
    // it, and only the next Esc closes the panel. This listener runs in the capture phase, before the
    // base handler, so it still sees the draft. In a text field of the panel Esc closes the panel (the
    // base handler ignores text fields); in other text fields it does nothing here.
    window.addEventListener("keydown", e => {
      if (e.key !== "Escape" || !panelOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (EXT12.isTypingTarget(e) ? !pop.contains(e.target) : app.live.length > 0) return;
      togglePanel(false);
    }, true);
    refreshButtons();
  }

  // The question of the New button (patched into the core, editor-src/patches/30-history.mjs). It
  // promises a recovery snapshot only when one will be stored.
  function newProjectQuestion() {
    return "Start a new project? The current timeline is replaced. Undo (Ctrl+Z) brings it back" + (settings.snapshots
      ? ", and a recovery snapshot of it is kept under History, Recover."
      : ". Automatic recovery snapshots are switched off (History, Settings), so no snapshot of it is kept.");
  }

  // ---- automation and extension API ------------------------------------------------------------
  // The history as data. { details: true } works out the description of every step first.
  function historyList({ details = false } = {}) {
    sync();
    const i = app.hIndex, n = app.history.length;
    if (details) for (let k = 0; k < n; k++) describe(k);
    return {
      index: i, length: n, cap: settings.cap, canUndo: i > 0, canRedo: i < n - 1, storage: storage.mode, restored,
      entries: meta.map((m, k) => ({ index: k, n: m.n, reason: m.reason, label: labelOf(m.reason), detail: m.detail === undefined ? null : m.detail, time: m.t, size: m.s.length, current: k === i })),
    };
  }
  let readyDone;
  const ready = new Promise(resolve => { readyDone = resolve; });
  const history = {
    list: historyList, undo, redo, goto: jump, clear: clearHistory, describe, destructive,
    get settings() { return { ...settings }; }, configure, limits: LIMITS, defaults: DEFAULTS,
    // characters of snapshot text kept in memory (see trim); a setter for tests and special cases
    get memoryBudget() { return memoryBudget; }, set memoryBudget(v) { if (v > 0) { memoryBudget = +v; forget("memory"); sync(); trim(); refreshButtons(); } },
    storage: () => ({ mode: storage.mode, error: storage.error, database: DB_NAME, stores: STORES.slice(), tab: TAB, copiedFrom, restored, compressed: canGzip }),
    ready, flush, tick, newProjectQuestion,
    panel: { open: tab => togglePanel(true, tab), close: () => togglePanel(false), toggle: () => togglePanel(), isOpen: panelOpen },
  };
  EXT12.history = history;
  EXT12.checkpoint = (reason, options) => checkpoint(reason, options);
  EXT12.autosaves = listSnapshots;
  EXT12.restoreAutosave = restoreSnapshot;
  EXT12.downloadAutosave = downloadSnapshot;
  EXT12.deleteAutosave = id => deleteSnapshots([id]);
  Object.assign(EXT.api, {
    history: historyList, undo, redo, historyGoto: jump,
    autosaves: listSnapshots, restoreAutosave: restoreSnapshot, checkpoint: (reason, options) => checkpoint(reason, options),
  });

  // ---- start-up ------------------------------------------------------------------------------------
  async function startUp() {
    let autosaved = rawSession;
    await tabClaim;                    // a copy of an open tab takes a new id first (claimTab)
    if (window.__editor && window.__editor.ext) window.__editor.ext.TAB = TAB;       // set by ext-1.1 after an early claim
    try {
      await database();
      const text = await recoverFallback();
      if (text) autosaved = text;
    } catch (err) { report("the autosave fallback could not be read", err); }
    try { restored = await restoreHistory(autosaved); }
    catch (err) { report("the stored undo history could not be read", err); }
    known();
    persistReady = true;
    writeHead();                       // an autosave written during start-up gets the settled step numbers
    if (restored) changed("restore"); else { refreshButtons(); if (persistDirty) schedulePersist(); }
    try { await primeSnapshots(); } catch (err) { report("the recovery snapshots could not be read", err); }
    setTimeout(() => pruneHistoryRecords().catch(err => report("old history records could not be removed", err)), 8000);
    if (panelOpen()) renderPanel();
  }
  function init() {
    started = true;
    if (app.history.length === 1) { meta = []; seq = 0; }           // the numbering starts with the session
    sync("start");
    known();
    buildUi();
    listen("project", refreshButtons);
    // Pose operations of the tracks extension that rewrite many keys at once announce themselves
    // before they change the project: the committed state before them is kept as a snapshot.
    const BEFORE_POSE_OP = { "before-bake": "Before an overlay bake", "before-merge": "Before a merge", "before-delete": "Before a range was cut or deleted" };
    EXT12.on("tracks", ev => {
      const label = ev && BEFORE_POSE_OP[ev.type], text = app.history[app.hIndex];
      if (label && typeof text === "string") checkpoint(label, { text });
    });
    if (channel) channel.onmessage = e => {
      const m = e && e.data;
      if (!isObj(m) || m.tab === TAB) return;
      if (m.type === "seed") fallback.seed = true;
      else if (m.type === "autosaves") {
        // Another tab may have deleted the newest snapshot of this one (the Recover list shows every tab).
        if (m.deleted) queueSnap(primeLastSnap).catch(err => report("the recovery snapshots could not be read", err));
        if (panelOpen() && popTab === "recover") renderPanel();
      }
    };
    setInterval(() => tick(), 15000);
    startUp().catch(err => report("start-up failed", err)).then(readyDone);
  }

  MotionEditor.register("1.2 history: undo steps with reasons, persistent history, autosave fixes, recovery snapshots", init);
})();
