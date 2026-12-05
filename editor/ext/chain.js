/* =====================================================================================
   Motion Editor 1.2: the chain drawer (a preview of animations played one after another)
   -------------------------------------------------------------------------------------
   The game plays clips one after another: a clip ends on a position on which the next
   one begins. The chain drawer, docked above the timeline, holds cards of animations of
   the clip list in an order and plays them back to back in the viewport, without loading
   any of them into the timeline.

     The drawer     sits at the bottom of the viewport column, directly above the timeline.
                    Collapsed it is a handle bar ("Chain", the number of cards, Play and
                    Loop). Dragging the handle up opens it and sets its height (remembered
                    in localStorage, motion-editor.chain.drawer.v1); dragging it down or a
                    double-click collapses it; a click toggles it. The viewport gives up
                    the space of the drawer: nothing of the viewport or of the timeline is
                    covered.
     Cards          An entry of the clip list dragged onto the drawer becomes a card at the
                    drop position (dropped on the handle: at the end, and the drawer opens).
                    Ctrl+click (Cmd+click) on an entry appends a card. A card is dragged
                    to another place; its × removes it; Clear empties the drawer. One entry
                    may give several cards.
     A card         keeps its own copy of what it plays, taken when it is added: the clip
                    data, or for a file of a connected folder what identifies the file
                    (the name of the folder, the file name, the wrestler it is read for).
                    Removing the entry from the clip list leaves the card, and removing
                    the card leaves the entry.
     Stored         The cards are part of the project (project.chain; a project without
                    cards has no such field):
                      { cards: [{ name, kind, clip: "<key>" },                  clip data
                                { name, kind: "folder", file, folder, wrestler }],  a folder file
                        clips: { "<key>": <clip data> } }
                    Every distinct clip is stored once, under a hash of its JSON text, and
                    the cards refer to it (one entry may give several cards). The cards
                    are therefore saved and opened with the project, autosaved, restored
                    after a reload, kept in the recovery snapshots and copied by a clone.
                    Their clip data counts toward the size of the project: in every undo
                    step in memory, the autosave, every snapshot and the saved file. A
                    card of a folder file costs a few bytes: after a reload its file is
                    found again in the connected folder of that name. Until then the card
                    is shown as missing (greyed) and the preview skips it.
     Undo           Adding, moving and removing a card, Clear and Return to Quick Load are
                    each ONE undo step ("Chain: add card", "Chain: move card", "Chain:
                    remove card", "Chain: clear", "Chain: return to Quick Load"), made
                    with the commit of the core, so Ctrl+Z / Ctrl+Y, the History panel,
                    the autosave and the persistent history carry them.
     Loading        Quick Load, Open Copy and Insert change the timeline and leave the
                    cards. An opened project (Open, a dropped project file, Quick Load of
                    a project entry) brings its own cards; when it has none, the cards of
                    the drawer stay, so a chain can be built across loads. New, a restored
                    snapshot, undo, redo and api.setProject show exactly the cards of the
                    project they bring.
     Context menu   (right-click on a card): Play from here, Return to Quick Load (the
                    card's clip goes back into the clip list as an imported entry, stored
                    by editor/ext/cliplist.js; a folder card returns with the clip read
                    from its file; the card then holds the data of that entry, so it no
                    longer needs the folder; an entry that is still listed is selected
                    instead of added twice), Remove from chain. Esc or a click elsewhere
                    closes it.
     A step         is what Quick Load of the card makes, built on a copy of the project
                    (the patched Quick Load of the core with the option dry). A card with
                    both wrestlers replaces everything and plays at its own frame rate and
                    length. A card with one wrestler (an imported FBX) replaces that
                    wrestler; the other one plays what the timeline holds, at the frame
                    rate of the timeline, as after a Quick Load. Neighbouring cards of one
                    wrestler each that belong to one clip (T_X_A, T_X_B, or two restored
                    FBX files of one clip) form one step and are shown as one card.
     Folder files   are read from disk when the preview starts. An FBX or GLB whose name
                    ends on a wrestler (…_A, …_B) is read for that wrestler, any other one
                    for the wrestler selected when the card was added. A file that cannot
                    be read is skipped with a message, and so is a card whose folder is
                    not connected.
     The preview    solves the steps on the UI thread (To / Eo of the core, with the
                    tracks and drivers folded in by EXT12.compileIsolated) and writes the
                    poses straight into the character views. Step k lasts (frames - 1) /
                    frame rate; its last frame is the first frame of step k + 1 in time.
     Seams          are not blended. Where a clip does not begin on the pose the previous
                    one ended on, the preview cuts; the card after a cut is marked.
     Seam hints     (switch "Seam hints" of the drawer, localStorage motion-editor.chain.hints.v1)
                    are suggestions only: they change no clip, card, entry, project or
                    history. Every seam between neighbouring cards is measured when the
                    cards change (the steps are built as for a preview). A cut gets an
                    amber badge with its largest gap between the two cards; a click on it
                    opens a panel that names the largest differences per wrestler (Root
                    Travel, pelvis, body parts, with direction in the wrestler's own frame)
                    and one suggestion. "Show in viewport" opens the seam view: the last
                    frame of the earlier card with an outline of the first pose of the
                    later one and lines from each joint to its place in it, coloured by
                    size. A preview shows the same outline during the last 0.4 s before
                    a cut.

   The preview and the seam hints change nothing of the tab: T.project, the playhead, the
   selection, the undo history, the autosave, the recovery snapshots and the clip library
   stay as they are. Only a change of the cards changes the project (Stored, Undo above).
   While the preview runs the viewport is covered by a layer of its own: the camera can
   be turned, moved and zoomed there, and nothing can be selected or dragged. Handles,
   paths, contact marks and driver primitives are hidden. A change of the timeline (a
   moved playhead, an edit, undo, Quick Load, playback) stops the preview.

   Keys while the preview runs: Esc stops, Space pauses and continues, Left / Right step
   one frame (Shift: ten). Esc during a drag of a card or an entry cancels the drag.

   Automation: window.__editor.api.chain. Core patches: editor-src/patches/18-chain.mjs.
   ===================================================================================== */
(() => {
  "use strict";
  const core = MotionEditor.internals, app = core.T;
  const live = name => (...a) => core[name](...a);
  const el = live("I"), btn = live("Ie"), icon = live("Ut"), toast = live("at"), listen = live("Ue");
  const report = (what, err) => console.error(`Motion Editor 1.2 chain: ${what}`, err);
  const clips = () => window.__editor.io.clips;
  const viewport = () => window.__editor.vp;
  const clone = v => JSON.parse(JSON.stringify(v));
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
  const fpsText = v => (Number.isInteger(v) ? String(v) : String(+(+v).toFixed(3)));
  const secText = s => `${s.toFixed(1)} s`;

  const SEAMLESS = { cm: 0.5, deg: 1 };            // two poses this close are one pose: the seam plays without a cut
  const END_HOLD = 0.5;                            // seconds the last pose stays before the viewport returns to the timeline
  const DRAWER = { key: "motion-editor.chain.drawer.v1", handle: 30, min: 96, max: 480, height: 150, view: 160 };
  // Seam hints: the outline shows this many seconds before a cut; the thresholds of the suggestions (cm, degrees).
  const HINTS = { key: "motion-editor.chain.hints.v1", lead: 0.4, small: 15, far: { cm: 60, root: 40, yaw: 45, level: 30 }, offset: 3 };
  const EMPTY = "The chain is empty. Drag animations from the clip list onto the drawer above the timeline, or Ctrl+click them.";

  // ---- the chain -----------------------------------------------------------------------------------------
  // A card (an item of the chain) keeps its own copy of what it plays:
  //   { id, name, kind, file, source, cover, clip, key }  clip: a copy of the clip data of the entry; key: the hash of its JSON text
  //   { id, name, kind, file, source, cover, folder, wrestler, ci, lazy }  a file of a connected folder: the name of the folder, the
  //                    wrestler it is read for (its id; ci: its index) and lazy, the file handle (null while that folder is not
  //                    connected: the card is missing)
  // `source` is the entry of the clip list the card belongs to; it only marks the rows of the clip list.
  // The cards are stored in the project (project.chain, see "the stored chain" below). id, source, cover, ci and lazy belong
  // to the page: they are made again when the cards are read from a project.
  const chain = [];
  let seq = 0;
  let loop = false;
  let panel = null;                    // { refresh(), keyEvery(), select(entry) } of the Animations panel (patched core)
  let run = null;                      // the preview that is loading or playing
  let seams = null;                    // seams of the chain as the last preview measured them: [{ from, to, cm, deg, seamless }]
  let seamsOfTimeline = false;         // a step of that preview showed the timeline for one wrestler: an edit makes the seams stale
  let ended = null;                    // how the last preview ended: { reason, steps, loops, skipped }
  let skippedItems = new WeakSet();    // cards that the last preview could not read
  let hintsOn = true;                  // Seam hints: badges, the hint panel and the outline in the viewport
  try { const h = JSON.parse(localStorage.getItem(HINTS.key) || "null"); if (h && typeof h.on === "boolean") hintsOn = h.on; } catch {}
  const measuring = { token: 0, timer: 0, busy: null, pending: false };

  const kindOf = e => (e.builtin ? "preset" : e.lazy ? "folder" : e.imported ? "imported" : clips().library.user.includes(e) ? "saved" : "file");
  const isSingleFile = file => /\.(fbx|glb|gltf)$/i.test(file || "");

  // ---- wrestlers of a card -------------------------------------------------------------------------------
  const charIds = () => app.project.chars.map(c => c.id);
  // The wrestler a name ends on (T_X_A, T_X_Wrestler_B): { ci, base } or null. The longest ending counts. The rule is
  // the one of Import and Quick Load of the clip list (editor/ext/cliplist.js).
  const tail = name => window.MotionEditorClipList.nameTail(name);
  // The clip that a card of one wrestler belongs to: its name without the wrestler at the end.
  const clipName = it => { const t = tail(String(it.name || "")); return t ? t.base : String(it.name || ""); };
  // Indices of the wrestlers a clip or card has data for; null when it has data for all of them.
  function coverOfClip(clip) {
    const n = app.project.chars.length, own = [];
    for (let i = 0; i < n; i++) if (Array.isArray(clip.chars) && clip.chars[i]) own.push(i);
    return own.length >= n ? null : own;
  }
  const coverOf = it => (it.clip ? coverOfClip(it.clip) : it.ci === undefined || app.project.chars.length < 2 ? null : [it.ci]);
  // A file of a connected folder is read when the chain is previewed. An FBX or GLB holds one wrestler: the one its
  // name ends on, else the wrestler selected now, as Quick Load reads it (MotionEditorClipList.wrestlerOf).
  const folderWrestler = e => (isSingleFile(e.file) ? window.MotionEditorClipList.wrestlerOf(e.file, clamp(app.sel.ci || 0, 0, app.project.chars.length - 1)) : undefined);
  const coverOfEntry = e => (e.lazy ? coverOf({ ci: folderWrestler(e) }) : coverOfClip(e));

  // A card made from an entry of the clip list. `more`: cards made in the same step, not yet in the chain.
  function itemOf(e, more = []) {
    const it = { id: ++seq, name: String(e.name || "Untitled"), kind: kindOf(e), file: e.file || null, source: e };
    if (e.lazy) {
      const ci = folderWrestler(e);
      Object.assign(it, { folder: folderName(), wrestler: ci === undefined ? undefined : charIds()[ci], ci, lazy: e.lazy });
      handles.set(slot(it.folder, it.file), e.lazy);
    } else Object.assign(it, keep(dataOf(e), more));
    it.cover = coverOf(it);
    return it;
  }
  function itemsOf(entries) { const out = []; for (const e of entries) out.push(itemOf(e, out)); return out; }

  // Name of a step: its clip, and the wrestlers when it does not hold all of them.
  function stepName(items) {
    const ids = charIds(), who = c => c.map(i => ids[i]).join(", ");
    if (items.length > 1) return `${clipName(items[0])} (${items.map(it => (it.cover && it.cover.length ? who(it.cover) : "all")).join(" + ")})`;
    const c = items[0].cover;
    return c && c.length ? `${items[0].name} (${who(c)} only)` : items[0].name;
  }

  // The steps (cards as the drawer shows them): { items, at (positions in the chain), cover, name }. Neighbouring
  // cards of one wrestler each, for different wrestlers and of one clip, form one step.
  function layout() {
    const groups = [], stepOf = [], n = app.project.chars.length;
    for (let i = 0; i < chain.length; i++) {
      const first = chain[i].cover, g = { items: [chain[i]], at: [i], cover: first };
      if (first && first.length === 1) {
        const have = new Set(first), key = clipName(chain[i]).toLowerCase();
        for (let j = i + 1; j < chain.length && have.size < n; j++) {
          const c = chain[j].cover;
          if (!c || c.length !== 1 || have.has(c[0]) || clipName(chain[j]).toLowerCase() !== key) break;
          have.add(c[0]); g.items.push(chain[j]); g.at.push(j); i = j;
        }
        g.cover = have.size >= n ? null : [...have].sort((a, b) => a - b);
      }
      g.name = stepName(g.items);
      for (const k of g.at) stepOf[k] = groups.length;
      groups.push(g);
    }
    return { groups, stepOf };
  }

  // Seconds a card plays, as far as known before a preview (a file of a folder: once it has been read).
  function durationOf(it) {
    const c = it.clip || readOf(it);
    return c && Number.isFinite(+c.length) ? Math.max(0, +c.length) / (+c.fps || 60) : null;
  }
  function stepDuration(g) {
    const d = g.items.map(durationOf);
    return d.some(x => x === null) ? null : Math.max(...d);
  }

  // ---- the stored chain: project.chain ------------------------------------------------------------------------
  // The cards are part of the project of the tab, so they are saved and opened with it, autosaved, restored after a
  // reload, kept in the undo history and in the recovery snapshots, and copied by a clone:
  //   project.chain = { cards: [{ name, kind, clip: "<key>" } | { name, kind: "folder", file, folder, wrestler }],
  //                     clips: { "<key>": <clip data> } }
  // A project without cards has no field `chain` (the files of the library exporters stay as they were). Every distinct
  // clip is stored once, under the hash of its JSON text; a card of a folder file stores what identifies the file: the
  // name of its folder, its file name and the id of the wrestler it is read for (none for a file of every wrestler).
  const handles = new Map();           // "<folder>\n<file>" -> the file handle this page saw last for that file
  const reads = new Map();             // "<folder>\n<file>\n<wrestler index>" -> { key, clip }: the last read of that file, shared by its cards
  const entryKeys = new WeakMap();     // entry of the clip list -> { n, key }: the hash of its data (n: its number of fields)
  const slot = (...parts) => parts.join("\n");
  const folderName = () => (app.bridgeDir && typeof app.bridgeDir.name === "string" ? app.bridgeDir.name : "");
  const KEEP_ON = new Set(["open"]);   // reasons of a new project that keeps the cards of the drawer when it brings none
  let storedText = "";                 // JSON of project.chain.cards as last written or read; "" without cards
  let committing = false;              // the commit in progress changes the cards, not the timeline

  // 64 bits of a text as 16 hex digits (two 32-bit hashes of its characters, mixed).
  function hashOf(text) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (b >>> 0).toString(16).padStart(8, "0") + (a >>> 0).toString(16).padStart(8, "0");
  }
  // The clip data a card keeps of an entry: a copy. The project of a project entry comes without cards of its own.
  function dataOf(e) {
    const d = clone(e);
    if (isObj(d.project) && "chain" in d.project) delete d.project.chain;
    return d;
  }
  // { clip, key } of clip data. A card that holds the same data already shares it (one entry may give several cards),
  // and two different clips never share a key.
  function keep(data, more = []) {
    const text = JSON.stringify(data), hash = hashOf(text), cards = chain.concat(more);
    for (let n = 1; ; n++) {
      const key = n === 1 ? hash : `${hash}-${n}`, same = cards.find(x => x.clip && x.key === key);
      if (!same) return { clip: data, key };
      if (JSON.stringify(same.clip) === text) return { clip: same.clip, key };
    }
  }
  const isClip = c => isObj(c) && Array.isArray(c.chars);
  const missing = it => !it.clip && !it.lazy;
  const missingNote = it => `Missing: “${it.file}” of the folder “${it.folder || "?"}” is not connected. Connect the folder “${it.folder || "?"}” again (the folder button of the Animations panel, or Reconnect there) and this card plays again.`;
  // The last read of the file of a folder card, when there was one.
  const readOf = it => { const r = it.loaded || (it.file ? reads.get(slot(it.folder, it.file, it.ci === undefined ? "" : it.ci)) : null); return r ? r.clip : null; };

  // A card as the project stores it, and the cards of the drawer as the project stores them (null without cards).
  const cardOf = it => (it.clip ? { name: it.name, kind: it.kind, ...(it.file ? { file: it.file } : {}), clip: it.key }
    : { name: it.name, kind: it.kind, file: it.file, folder: it.folder || "", ...(it.wrestler === undefined ? {} : { wrestler: it.wrestler }) });
  const cardsText = () => (chain.length ? JSON.stringify(chain.map(cardOf)) : "");
  function toStored() {
    if (!chain.length) return null;
    const out = { cards: chain.map(cardOf) }, data = {};
    for (const it of chain) if (it.clip && !(it.key in data)) data[it.key] = it.clip;
    if (Object.keys(data).length) out.clips = data;
    return out;
  }
  // The cards of a project that can be read: { cards, clips }, or null when it holds none.
  function readStored(p) {
    const c = isObj(p) ? p.chain : null;
    if (!isObj(c) || !Array.isArray(c.cards)) return null;
    const data = isObj(c.clips) ? c.clips : {};
    const cards = c.cards.filter(x => isObj(x) && (typeof x.clip === "string" ? isClip(data[x.clip]) : typeof x.file === "string" && x.file !== ""));
    return cards.length ? { cards, clips: data } : null;
  }
  // A project that is loaded, opened or set: cards that cannot be read and clips that no card refers to are dropped, and
  // a chain without cards is removed, so a project without cards never has the field.
  function tidy(p) {
    if (!isObj(p) || !("chain" in p)) return p;
    const c = readStored(p);
    if (!c) { delete p.chain; return p; }
    const used = new Set(c.cards.map(x => x.clip).filter(k => typeof k === "string"));
    if (c.cards.length !== p.chain.cards.length) p.chain.cards = c.cards;
    if (isObj(p.chain.clips)) {
      for (const k of Object.keys(p.chain.clips)) if (!used.has(k)) delete p.chain.clips[k];
      if (!Object.keys(p.chain.clips).length) delete p.chain.clips;
    } else if ("clips" in p.chain) delete p.chain.clips;
    return p;
  }
  // The file handle of a card of a folder file: the file of that name in the connected folder of that name, else the
  // handle this page saw before for that folder and file. Without one the card is missing.
  function resolveHandle(it) {
    if (it.clip) return null;
    const k = slot(it.folder, it.file);
    const e = folderName() === it.folder ? clips().library.folder.find(x => x.lazy && x.file === it.file) : null;
    if (e) handles.set(k, e.lazy);
    it.lazy = (e && e.lazy) || handles.get(k) || null;
    return it.lazy;
  }
  // A card of the drawer made from a card as the project stores it.
  function itemOfCard(card, data) {
    const it = { id: ++seq, name: String(card.name || "Untitled"), kind: typeof card.kind === "string" && card.kind ? card.kind : card.clip ? "file" : "folder", file: card.file || null, source: null };
    if (typeof card.clip === "string") { it.key = card.clip; it.clip = data[card.clip]; }
    else {
      it.folder = typeof card.folder === "string" ? card.folder : "";
      if (typeof card.wrestler === "string") it.wrestler = card.wrestler;
      const ci = it.wrestler === undefined ? -1 : charIds().indexOf(it.wrestler);
      it.ci = ci >= 0 ? ci : it.wrestler === undefined ? undefined : folderWrestler({ file: it.file });
      resolveHandle(it);
    }
    it.cover = coverOf(it);
    return it;
  }
  function keyOfEntry(e) {
    const n = Object.keys(e).length, hit = entryKeys.get(e);
    if (hit && hit.n === n) return hit.key;
    const key = hashOf(JSON.stringify(dataOf(e)));
    entryKeys.set(e, { n, key });
    return key;
  }
  // After a reload, an undo or a change of the clip list: a missing card finds its file in the connected folder again,
  // and a card finds the entry of the list it belongs to (by its file, or by its data). Returns what was found.
  function relink() {
    const all = clips().allClips(), out = { revived: 0, linked: 0 };
    for (const it of chain) {
      if (missing(it) && resolveHandle(it)) out.revived++;
      if (it.source && all.includes(it.source)) continue;
      const e = it.clip ? all.find(x => !x.lazy && String(x.name) === String(it.clip.name) && keyOfEntry(x) === String(it.key).split("-")[0])
        : all.find(x => x.lazy && x.file === it.file && (x.lazy === it.lazy || folderName() === it.folder));
      if (e) { it.source = e; out.linked++; }
    }
    return out;
  }
  // The project of the tab was replaced or restored (the start, undo, redo, a step of the history, Open, New, a
  // snapshot, api.setProject): the drawer shows the cards that project holds. Returns true when they are other cards.
  function adopt() {
    const c = readStored(app.project), text = c ? JSON.stringify(c.cards) : "";
    if (text === storedText) {
      // the same cards in another copy of the project (the undo of an edit of the timeline): they play that copy's data
      for (const it of chain) { if (it.clip && c && isClip(c.clips[it.key])) it.clip = c.clips[it.key]; it.cover = coverOf(it); }
      return false;
    }
    storedText = text;
    chain.splice(0, chain.length, ...(c ? c.cards.map(card => itemOfCard(card, c.clips)) : []));
    relink();
    seams = null;
    if (run) stop("project"); else redraw();
    scheduleMeasure();
    return true;
  }
  // Writes the cards into the project as ONE undo step, with the commit of the core: the autosave and the persistent
  // history carry it and Ctrl+Z takes it back. Nothing is written when the project holds these cards already.
  function store(label) {
    const text = cardsText();
    if (!app.project || text === storedText) return false;
    const next = toStored();
    if (next) app.project.chain = next; else delete app.project.chain;
    storedText = text;
    committing = true;
    try { core.$e(label); }
    catch (err) { report("the cards could not be stored in the project", err); }
    finally { committing = false; }
    return true;
  }
  // What the project holds of the cards, with the size of every clip in place of its data (for scripts and checks).
  function storedInfo() {
    const c = app.project && app.project.chain;
    if (!isObj(c) || !Array.isArray(c.cards)) return null;
    const data = isObj(c.clips) ? c.clips : {}, out = { cards: clone(c.cards), clips: {}, size: JSON.stringify(c).length };
    for (const key of Object.keys(data)) {
      const d = data[key] || {};
      out.clips[key] = { name: String(d.name || ""), fps: +d.fps || 60, length: +d.length || 0, size: JSON.stringify(d).length, cards: c.cards.filter(x => isObj(x) && x.clip === key).length };
    }
    return out;
  }
  // Every project that is loaded, opened or set passes here first (the wrapper of editor/ext/history.js, loaded later,
  // sees the result). An opened project that brings no cards keeps the cards of the drawer (KEEP_ON); one that brings
  // cards of its own replaces them, with a message.
  const setProject0 = core.La;
  core.La = function (project, opts) {
    let note = "";
    try {
      tidy(project);
      const cur = app.project, mine = isObj(project) && opts && KEEP_ON.has(opts.reason) && cur !== project ? readStored(cur) : null, own = mine ? readStored(project) : null;
      if (mine && !own) project.chain = { cards: mine.cards.map(x => ({ ...x })), ...(Object.keys(mine.clips).length ? { clips: { ...mine.clips } } : {}) };
      else if (mine && JSON.stringify(own.cards) !== JSON.stringify(mine.cards)) note = "The opened project brings a chain of its own, which replaces the cards of the drawer. Undo (Ctrl+Z) brings back the project before, with its cards.";
    } catch (err) { report("the cards of the project could not be read", err); }
    const out = setProject0.call(this, project, opts);
    if (note) toast(note);
    return out;
  };

  // ---- changes of the chain --------------------------------------------------------------------------------
  // The chain that plays is no longer the chain of the drawer: the preview stops. The cards go into the project as one
  // undo step named `label`.
  function changed(label = "chain: cards") {
    seams = null;
    if (run) stop("chain");
    store(label);
    redraw();
    scheduleMeasure();
  }
  function insertItems(items, at = chain.length) { chain.splice(clamp(at, 0, chain.length), 0, ...items); changed(items.length === 1 ? "chain: add card" : "chain: add cards"); }
  function removeAt(positions) { for (const i of [...positions].sort((a, b) => b - a)) chain.splice(i, 1); changed("chain: remove card"); }
  function clear() { chain.length = 0; changed("chain: clear"); }
  // Card gi (index) goes before card `to` (index; the number of cards for the end).
  function moveCard(gi, to) {
    const gs = layout().groups;
    if (!gs[gi] || to === gi || to === gi + 1) return false;
    const g = gs[gi], rest = gs.filter((_, k) => k !== gi);
    rest.splice(to > gi ? to - 1 : to, 0, g);
    chain.splice(0, chain.length, ...rest.flatMap(x => x.items));
    changed("chain: move card");
    return true;
  }
  function setLoop(on) {
    loop = !!on;
    if (run && run.hud && run.hud.loopB) run.hud.loopB.classList.toggle("on", loop);
    renderHandle();
    return loop;
  }
  // The drawer and the rows of the clip list that show card numbers.
  function redraw() {
    renderDrawer();
    if (panel && typeof panel.refresh === "function") { try { panel.refresh(); } catch (err) { report("the Animations panel could not be drawn", err); } }
  }

  // ---- hooks of the clip list (called by the patched core while it draws the list) -------------------------
  let rowDraw = null;                  // the layout of one drawing of the list
  function rows() {
    if (!rowDraw) { rowDraw = layout(); queueMicrotask(() => { rowDraw = null; }); }
    return rowDraw;
  }
  const playingItems = () => (run && run.phase === "playing" ? run.steps[run.k].items : []);
  const cardsOf = e => { const d = rows(), out = []; chain.forEach((it, i) => { if (it.source === e && !out.includes(d.stepOf[i])) out.push(d.stepOf[i]); }); return out; };

  // The Animations panel hands over its redraw, its "Import key every" value and the selection of a row; nothing is
  // drawn here.
  function panelHook(ctx) { panel = ctx; style(); return ""; }
  function rowClass(e) {
    if (!chain.some(it => it.source === e)) return "";
    return ".chained" + (playingItems().some(it => it.source === e) ? ".chain-now" : "");
  }
  // Ctrl+click (Cmd+click) appends a card and opens the drawer.
  function rowClick(e, ev) {
    if (!ev || !(ev.ctrlKey || ev.metaKey)) return false;
    insertItems(itemsOf([e]));
    setOpen(true);
    return true;
  }
  function badge(e) {
    const steps = chain.some(it => it.source === e) ? cardsOf(e) : [];
    if (!steps.length) return null;
    const b = el("span.chain-no", { title: `Card ${steps.map(s => s + 1).join(", ")} of the chain drawer above the timeline` }, steps.map(s => s + 1).join("·"));
    b.__chainEntry = e;
    return b;
  }
  function rowDown(e, ev) { press(ev, { kind: "entry", entry: e, label: `+ ${e.name}` }); }

  // ---- the drawer --------------------------------------------------------------------------------------------
  const drawer = { open: false, height: DRAWER.height, root: null, handle: null, cards: null, center: null };
  try {
    const saved = JSON.parse(localStorage.getItem(DRAWER.key) || "null");
    if (saved && Number.isFinite(+saved.height)) drawer.height = clamp(+saved.height, DRAWER.min, DRAWER.max);
  } catch {}
  const saveDrawer = () => { try { localStorage.setItem(DRAWER.key, JSON.stringify({ height: Math.round(drawer.height) })); } catch {} };
  // The open height that fits: the viewport keeps at least DRAWER.view pixels.
  function fit(h) {
    const room = drawer.center ? drawer.center.clientHeight - DRAWER.view : DRAWER.max;
    return clamp(h, DRAWER.min, Math.max(DRAWER.min, Math.min(DRAWER.max, room)));
  }
  const shownHeight = () => (drawer.open ? fit(drawer.height) : DRAWER.handle);
  // The viewport gives up the height of the drawer (the viewport resizes itself through its ResizeObserver).
  function dock() {
    if (!drawer.center) return;
    drawer.center.style.setProperty("--chain-dock", `${shownHeight()}px`);
    drawer.root.classList.toggle("open", drawer.open);
  }
  function setOpen(on) {
    if (!!on === drawer.open) return drawer.open;
    drawer.open = !!on;
    renderDrawer();
    return drawer.open;
  }

  function renderDrawer() {
    if (!drawer.root) return;
    renderHandle();
    renderCards();
    dock();
  }

  const svg = d => { const s = icon("play", 14); s.firstChild.setAttribute("d", d); return s; };
  const ICON = { stop: "M6 6h12v12H6z", pause: "M7 5h4v14H7zM13 5h4v14h-4z", play: "M7 4l13 8-13 8z" };
  function summary() {
    const gs = layout().groups;
    if (run && run.phase === "playing") { const s = run.steps[run.k]; return `Playing card ${s.group + 1} of ${gs.length}: ${s.name}`; }
    if (run) return "Loading the cards…";
    if (!gs.length) return "Drag animations here, or Ctrl+click them in the clip list";
    const d = gs.map(stepDuration), gone = gs.filter(g => g.items.some(missing)).length;
    return `${plural(gs.length, "card")}${d.every(x => x !== null) ? ` · ${secText(d.reduce((a, b) => a + b, 0))}` : ""}${gone ? ` · ${gone} missing` : ""}`;
  }
  function renderHandle() {
    const h = drawer.handle;
    if (!h) return;
    const n = layout().groups.length, on = !!run;
    const play = btn(on ? "Stop" : "Play", () => (run ? stop("button") : void preview()), {
      icon: on ? null : "play", size: 12, cls: "mini " + (on ? "accent" : "accent-o") + " chain-play",
      title: on ? "Stop the preview and show the timeline again (Esc)"
        : n ? `Play the ${plural(n, "card")} one after another in the viewport. The timeline is not changed.` : EMPTY,
    });
    if (on) play.prepend(svg(ICON.stop));
    const loopB = btn("", () => setLoop(!loop), { icon: "loop", size: 14, cls: "icononly chain-loop" + (loop ? " on" : ""), title: `Loop: start again after the last card (${loop ? "on" : "off"})` });
    const clearB = drawer.open && n ? btn("Clear", () => clear(), { cls: "mini chain-clear", title: "Remove every card (the clip list is not changed). Undo (Ctrl+Z) brings them back." }) : null;
    const hintsB = btn("Seam hints", () => setHints(!hintsOn), { cls: "mini chain-hints" + (hintsOn ? " on" : ""),
      title: `Seam hints (${hintsOn ? "on" : "off"}): mark the seams where two cards do not meet, explain them and suggest a change. Nothing is changed.` });
    h.replaceChildren(...[
      el("span.chain-grip"),
      el("span.chain-chev" + (drawer.open ? ".down" : ""), null, icon("chevron", 12)),
      el("b.chain-title", null, "Chain"),
      el("span.chain-count" + (n ? "" : ".zero"), null, String(n)),
      el("span.chain-sum", null, summary()),
      hintsB, play, loopB, clearB].filter(Boolean));
    h.title = drawer.open ? "Drag down or double-click to collapse; click to collapse" : "Drag up to open the chain drawer; click to open";
  }
  // The seam into card k (index) as the last preview played it; the card before may have been skipped.
  function seamBefore(k) { return k && seams ? seams.find(s => !s.loop && s.to === k) : null; }
  function seamTitle(s, a, b) {
    return s.seamless ? `“${a}” ends on the pose “${b}” begins with: the seam plays without a cut.`
      : `Cut: “${b}” does not begin on the pose “${a}” ends on (largest distance of a joint ${s.cm.toFixed(1)} cm, largest turn of a bone ${s.deg.toFixed(1)}°). The preview does not blend.`;
  }
  // keep: a redraw for new measurements, which leaves an open context menu or hint panel open.
  function renderCards(keep = false) {
    const box = drawer.cards;
    if (!box) return;
    if (!keep) { closeMenu(); closeHint(); }
    box.classList.toggle("hints", hintsOn);
    const gs = layout().groups, now = run && run.phase === "playing" ? run.steps[run.k].group : -1, ids = charIds();
    if (!gs.length) { box.replaceChildren(el("div.chain-empty", null, "Drag animations from the clip list here, or Ctrl+click them. A card keeps its own copy of the animation; the cards are stored with the project.")); return; }
    box.replaceChildren(...gs.map((g, k) => {
      const d = stepDuration(g), s = seamBefore(k);
      const tag = g.items.length > 1 ? g.items.map(it => (it.cover || []).map(i => ids[i]).join("")).join(" + ") : g.cover && g.cover.length ? `${g.cover.map(i => ids[i]).join(", ")} only` : "";
      const label = g.items.length > 1 ? clipName(g.items[0]) : g.items[0].name;
      const kinds = [...new Set(g.items.map(it => it.kind))].join(", ");
      const gone = g.items.filter(missing), failed = !gone.length && g.items.some(it => skippedItems.has(it));
      return el("div.chain-card" + (k === now ? ".now" : "") + (s && !s.seamless ? ".cut" : s ? ".seamless" : "") + (failed ? ".failed" : "") + (gone.length ? ".missing" : ""), {
        "data-card": String(k + 1),
        title: `${gone.length ? gone.map(missingNote).join("\n") + "\n" : failed ? "Could not be read in the last preview, so it was skipped.\n" : ""}Card ${k + 1}: ${g.name} (${kinds}${g.items.some(it => it.file) ? `: ${g.items.map(it => it.file).filter(Boolean).join(", ")}` : ""})`
          + `${g.cover && g.cover.length ? ". The other wrestler plays what the timeline holds, as after a Quick Load." : ""}`
          + `${s ? `\n${seamTitle(s, (gs[s.from] || gs[k - 1]).name, g.name)}` : ""}\nDrag to move it; double-click to play from here; right-click for more.`,
        onpointerdown: ev => press(ev, { kind: "card", card: k, label }),
        ondblclick: ev => { if (!ev.target.closest("button")) preview({ from: k + 1 }); },
        oncontextmenu: ev => { ev.preventDefault(); openMenu(g, ev.clientX, ev.clientY); },
      },
        !k ? null : !hintsOn ? el("span.chain-seam" + (s ? (s.seamless ? ".ok" : ".cut") : ""), null, "›")
          : s && !s.seamless && s.wrestlers ? el("button.chain-seam-badge", { "data-seam": String(k), title: `Cut between card ${(gs[s.from] ? s.from : k - 1) + 1} and card ${k + 1}: largest gap ${gapText(s)}. Click for hints.`,
            onclick: ev => { ev.stopPropagation(); if (hint && hint.k === k) closeHint(); else openHint(k, ev.currentTarget); } }, gapText(s))
          : s ? null : el("span.chain-seam.wait", { title: "Seam not measured yet" }, "…"),
        el("div.chain-card-top", null, el("b.chain-card-no", null, String(k + 1)), el("span.chain-card-name", null, label)),
        el("div.chain-card-meta", null,
          el("span.chain-card-dur", null, gone.length ? "missing" : d === null ? (g.items[0].file || "").split(".").pop().toUpperCase() || "?" : secText(d)),
          tag ? el("span.chain-card-tag", null, tag) : null,
          el("span.grow"),
          el("button.chain-card-x", { title: "Remove this card (the clip list is not changed). Undo (Ctrl+Z) brings it back.", onclick: ev => { ev.stopPropagation(); removeAt(g.at); } }, "×")));
    }));
    if (hint) { const b = box.querySelector(`.chain-seam-badge[data-seam="${hint.k}"]`); if (b) b.classList.add("open"); else closeHint(); }
    reveal();
  }
  // The card that plays is highlighted and scrolled into view; so are the rows of the clip list it comes from.
  function reveal() {
    const card = drawer.cards && drawer.cards.querySelector(".chain-card.now");
    if (!card) return;
    const box = drawer.cards, b = box.getBoundingClientRect(), r = card.getBoundingClientRect();
    if (r.top < b.top) box.scrollTop += r.top - b.top - 6;
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + 6;
    if (r.left < b.left) box.scrollLeft += r.left - b.left - 6;
    else if (r.right > b.right) box.scrollLeft += r.right - b.right + 6;
  }
  function markNow() {
    const k = run && run.phase === "playing" ? run.steps[run.k].group : -1, now = playingItems();
    if (drawer.cards) drawer.cards.querySelectorAll(".chain-card").forEach((c, i) => c.classList.toggle("now", i === k));
    const sum = drawer.handle && drawer.handle.querySelector(".chain-sum");
    if (sum) sum.textContent = summary();
    // Rows of the clip list: the badge of a row knows its entry.
    document.querySelectorAll(".cliplist .clip .chain-no").forEach(b => {
      if (b.parentElement && b.__chainEntry) b.parentElement.classList.toggle("chain-now", now.some(it => it.source === b.__chainEntry));
    });
    reveal();
  }

  // ---- the context menu of a card ---------------------------------------------------------------------------------
  let menu = null;
  function closeMenu() {
    if (!menu) return;
    menu.root.remove();
    window.removeEventListener("pointerdown", menu.outside, true);
    window.removeEventListener("blur", closeMenu);
    menu = null;
  }
  // g: a step of layout(). The menu acts on the cards it held when it opened (found again by identity).
  function openMenu(g, x, y) {
    closeMenu();
    const items = g.items.slice(), at = () => layout().groups.findIndex(x => x.items.length === items.length && x.items.every((it, i) => it === items[i]));
    const act = fn => () => { closeMenu(); const k = at(); if (k >= 0) fn(k); };
    const entry = (label, title, fn, cls = "") => el("button.chain-menu-item" + cls, { title, onclick: act(fn) }, label);
    const root = el("div.chain-menu", { role: "menu", oncontextmenu: ev => ev.preventDefault() },
      el("div.chain-menu-head", null, g.name),
      entry("Play from here", "Preview the chain from this card", k => preview({ from: k + 1 })),
      entry("Return to Quick Load", "Put this card's animation back into the clip list as an imported entry (kept after a reload), where it can be quick-loaded and saved. The card then holds the data of that entry.", k => returnToList(k)),
      el("div.chain-menu-sep"),
      entry("Remove from chain", "Remove this card (the clip list is not changed)", k => removeAt(layout().groups[k].at), ".bad"));
    document.body.append(root);
    const r = root.getBoundingClientRect();
    root.style.left = `${clamp(x, 4, window.innerWidth - r.width - 4)}px`;
    root.style.top = `${y + r.height + 4 > window.innerHeight ? Math.max(4, y - r.height) : y}px`;
    const outside = ev => { if (!root.contains(ev.target)) closeMenu(); };
    menu = { root, outside };
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("blur", closeMenu);
  }

  // Return to Quick Load: every card of the step goes back into the clip list as an imported entry (stored like the
  // other imported entries, so it is kept after a reload), unless the entry it came from is still listed: then that
  // entry is selected instead. A card of a folder file returns with the clip read from the file. The card stays; it
  // belongs to the new entry and holds its data from now on (one undo step), so it no longer needs the folder.
  async function returnToList(k) {
    const g = layout().groups[k];
    if (!g) return { added: [], found: [], failed: [] };
    const L = clips().library, added = [], found = [], failed = [];
    let pick = null;
    for (const it of g.items) {
      if (clips().allClips().includes(it.source)) { found.push(it.name); pick = pick || it.source; continue; }
      try {
        const data = clone(await load(it));
        delete data.builtin; delete data.lazy;
        const e = { ...data, name: it.clip ? it.clip.name || it.name : it.name, imported: true };
        L.folder.push(e);
        added.push(it.name);
        pick = pick || e;
        if (!chain.includes(it)) continue;                  // the card was removed while its file was read
        for (const key of ["lazy", "folder", "wrestler", "ci", "loaded"]) delete it[key];
        Object.assign(it, keep(dataOf(e)), { kind: "imported", file: null, source: e });
        it.cover = coverOf(it);
      } catch (err) {
        report(`“${it.name}” could not be returned to the clip list`, err);
        failed.push(it.name);
      }
    }
    if (added.length && window.MotionEditorClipList) MotionEditorClipList.save();
    if (cardsText() !== storedText) changed("chain: return to Quick Load");
    if (panel && typeof panel.select === "function" && pick) { try { panel.select(pick); } catch (err) { report("the entry could not be selected", err); } }
    else core.Ze("clips");
    const q = list => list.map(n => `“${n}”`).join(" and ");
    const msg = [added.length && `${q(added)} ${added.length === 1 ? "is" : "are"} back in the clip list as imported (kept after a reload): Quick Load it, then save it with Save timeline as clip or Save`,
      found.length && `${q(found)} ${found.length === 1 ? "is" : "are"} in the clip list already${pick && !added.length ? "; selected it" : ""}`,
      failed.length && `${q(failed)} could not be read`].filter(Boolean).join(". ");
    toast(msg + ".", failed.length ? "warn" : "");
    renderCards();
    setTimeout(() => { const r = document.querySelector(".cliplist .clip.sel"); if (r) r.scrollIntoView({ block: "nearest" }); }, 0);
    return { added, found, failed };
  }

  // ---- the handle: open, resize, collapse ----------------------------------------------------------------------
  let resizing = null;
  function handleDown(ev) {
    if (ev.button !== 0 || drag || ev.target.closest("button")) return;
    ev.preventDefault();
    try { drawer.handle.setPointerCapture(ev.pointerId); } catch {}
    resizing = { id: ev.pointerId, y0: ev.clientY, h0: shownHeight(), moved: false, height0: drawer.height };
  }
  function handleMove(ev) {
    const r = resizing;
    if (!r || ev.pointerId !== r.id) return;
    if (!r.moved && Math.abs(ev.clientY - r.y0) < 4) return;
    r.moved = true;
    const h = r.h0 + (r.y0 - ev.clientY);
    // Below the middle between the handle and the smallest open height the drawer is collapsed.
    if (h < (DRAWER.handle + DRAWER.min) / 2) { if (drawer.open) { drawer.open = false; renderDrawer(); } }
    else { drawer.height = fit(h); if (!drawer.open) { drawer.open = true; renderDrawer(); } else dock(); }
    document.body.classList.add("chain-resizing");
  }
  function handleUp(ev) {
    const r = resizing;
    if (!r || ev.pointerId !== r.id) return;
    resizing = null;
    document.body.classList.remove("chain-resizing");
    try { drawer.handle.releasePointerCapture(ev.pointerId); } catch {}
    if (ev.type === "pointercancel") return;
    // A drag that ends collapsed keeps the open height the drawer had before it. The click that follows a drag does nothing.
    if (r.moved) { drawer.draggedAt = performance.now(); if (drawer.open) saveDrawer(); else drawer.height = r.height0; }
  }
  // A click toggles the drawer once the time of a double-click has passed, so a double-click only collapses it.
  function handleClick(ev) {
    if (ev.target.closest("button")) return;
    clearTimeout(drawer.clickTimer);
    if (performance.now() - (drawer.draggedAt || -1e9) < 150 || ev.detail > 1) return;
    drawer.clickTimer = setTimeout(() => setOpen(!drawer.open), 230);
  }
  function handleDblClick(ev) {
    if (ev.target.closest("button")) return;
    clearTimeout(drawer.clickTimer);
    setOpen(false);
  }

  // ---- drag and drop: an entry of the clip list onto the drawer, a card within it ---------------------------------
  let drag = null;
  function press(ev, what) {
    if (ev.button !== 0 || drag || resizing || ev.target.closest("button")) return;
    closeMenu();
    drag = { ...what, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, started: false, target: null, ghost: null };
    window.addEventListener("pointermove", dragMove, true);
    window.addEventListener("pointerup", dragUp, true);
    window.addEventListener("pointercancel", dragUp, true);
  }
  function dragEnd() {
    const d = drag;
    drag = null;
    window.removeEventListener("pointermove", dragMove, true);
    window.removeEventListener("pointerup", dragUp, true);
    window.removeEventListener("pointercancel", dragUp, true);
    if (!d) return null;
    if (d.ghost) d.ghost.remove();
    document.body.classList.remove("chain-dragging");
    unmark();
    if (drawer.root) drawer.root.classList.remove("chain-dropping", "chain-over");
    if (d.rerender) renderCards(true);
    return d;
  }
  function unmark() {
    if (!drawer.root) return;
    drawer.root.querySelectorAll(".drop-before, .drop-after, .dragged").forEach(x => x.classList.remove("drop-before", "drop-after", "dragged"));
    drawer.root.classList.remove("drop-handle", "drop-empty");
  }
  // Where a drop at (x, y) puts the card: { card } (index before which it goes; the number of cards for the end,
  // handle: true when it is the handle), or null outside the drawer.
  function dropAt(x, y) {
    if (!drawer.root) return null;
    const r = drawer.root.getBoundingClientRect(), n = layout().groups.length;
    if (x < r.left || x > r.right || y < r.top - 4 || y > r.bottom) return null;
    if (!drawer.open || y < drawer.handle.getBoundingClientRect().bottom) return { card: n, handle: true };
    const cards = [...drawer.cards.querySelectorAll(".chain-card")];
    let i = cards.findIndex(c => { const b = c.getBoundingClientRect(); return y < b.top || (y <= b.bottom && x < b.left + b.width / 2); });
    return { card: i < 0 ? cards.length : i };
  }
  // Esc: the drag ends without a drop; the release that follows still selects nothing.
  function cancelDrag() {
    const d = drag;
    if (!d) return;
    if (!d.started) { dragEnd(); return; }
    d.cancelled = true; d.target = null;
    if (d.ghost) { d.ghost.remove(); d.ghost = null; }
    document.body.classList.remove("chain-dragging");
    unmark();
    if (drawer.root) drawer.root.classList.remove("chain-dropping", "chain-over");
  }
  function dragMove(ev) {
    const d = drag;
    if (!d || ev.pointerId !== d.id || d.cancelled) return;
    if (!d.started) {
      if (Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) < 5) return;
      d.started = true;
      d.ghost = el("div.chain-ghost", null, d.label);
      document.body.append(d.ghost);
      document.body.classList.add("chain-dragging");
      if (drawer.root) drawer.root.classList.add("chain-dropping");
    }
    ev.preventDefault();
    d.ghost.style.left = `${ev.clientX + 14}px`;
    d.ghost.style.top = `${ev.clientY + 10}px`;
    unmark();
    const t = d.target = dropAt(ev.clientX, ev.clientY);
    drawer.root.classList.toggle("chain-over", !!t);
    const cards = drawer.cards ? [...drawer.cards.querySelectorAll(".chain-card")] : [];
    if (d.kind === "card" && cards[d.card]) cards[d.card].classList.add("dragged");
    if (!t) return;
    if (t.handle) drawer.root.classList.add("drop-handle");
    else if (!cards.length) drawer.root.classList.add("drop-empty");
    else if (t.card < cards.length) cards[t.card].classList.add("drop-before");
    else cards[cards.length - 1].classList.add("drop-after");
    // Near the top or bottom edge of the cards the drawer scrolls.
    if (drawer.open && drawer.cards) {
      const b = drawer.cards.getBoundingClientRect();
      if (ev.clientY < b.top + 18) drawer.cards.scrollTop -= 10; else if (ev.clientY > b.bottom - 18) drawer.cards.scrollTop += 10;
    }
  }
  function dragUp(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = dragEnd();
    if (!d.started || ev.type === "pointercancel") return;
    // The click that follows the release does not select a row or press a button.
    const swallow = e => { e.stopPropagation(); e.preventDefault(); };
    window.addEventListener("click", swallow, true);
    setTimeout(() => window.removeEventListener("click", swallow, true), 0);
    const t = d.target;
    if (!t || d.cancelled) return;
    const gs = layout().groups, pos = t.card < gs.length ? gs[t.card].at[0] : chain.length;
    if (d.kind === "entry") {
      if (!clips().allClips().includes(d.entry)) return;
      insertItems(itemsOf([d.entry]), pos);
      setOpen(true);
    } else if (d.kind === "card") moveCard(d.card, t.card);
  }

  // ---- the steps of a preview ----------------------------------------------------------------------------------
  // The clip of a card: its own copy, or for a file of a connected folder the file read from disk as its Quick Load
  // reads it; the result is kept until the file, the wrestler or what the conversion depends on changes, and shared
  // by the cards of one file. A card whose folder is not connected cannot be read.
  async function load(it) {
    if (it.clip) return it.clip;
    if (!it.lazy && !resolveHandle(it)) throw new Error(`its file “${it.file}” is in the folder “${it.folder || "?"}”, which is not connected`);
    const file = await it.lazy.getFile(), ci = it.ci === undefined ? clamp(app.sel.ci || 0, 0, app.project.chars.length - 1) : it.ci;
    const every = panel && panel.keyEvery ? +panel.keyEvery() || 4 : 4, c = app.project.chars[ci];
    const key = JSON.stringify([file.name, file.size, file.lastModified, ci, every, app.project.fps, c && c.model, c && core.an(c, "root.pos", 0), c && core.an(c, "root.yaw", 0)]);
    const at = slot(it.folder, it.file, it.ci === undefined ? "" : it.ci), hit = it.loaded && it.loaded.key === key ? it.loaded : reads.get(at);
    if (hit && hit.key === key) { it.loaded = hit; return hit.clip; }
    const list = await core.Yp(file, ci, every);
    if (!Array.isArray(list) || !list[0]) throw new Error("the file holds no animation");
    it.loaded = { key, clip: list[0] };
    reads.set(at, it.loaded);
    return list[0];
  }
  // The timeline as the base of a step: the project without its cards.
  const baseOf = () => JSON.stringify({ ...app.project, chain: undefined });

  // Quick Load of `clip` into `project` (a private copy), and nothing else: the patched Quick Load returns
  // before the selection, the playhead, the undo step, the autosave and the message. The core and the
  // extensions that take part in a Quick Load read the project through T.project, so the copy stands in
  // for it during this one synchronous call.
  function quickLoadInto(project, clip) {
    const keep = app.project;
    app.project = project;
    try { core.uo(clip, { dry: true }); } finally { app.project = keep; }
    return project;
  }

  // Bones of every wrestler that the step moves with fk.<bone>.pos (the views write a position only for
  // flagged bones; editor/ext/fbx-roundtrip.js keeps the flags for the timeline).
  function movedBones(compiled) {
    return viewport().views.map((view, ci) => {
      const c = compiled.chars[ci], want = new Set(), out = [];
      if (!c) return out;
      for (const src of [c.channels || {}, c.base || {}]) {
        for (const id of Object.keys(src)) {
          const q = EXT12.parseId(id);
          if (!q || q.kind !== "pos") continue;
          const v = src === c.channels ? null : src[id];
          if (v && !(v[0] || v[1] || v[2])) continue;
          want.add(q.bone);
        }
      }
      view.bones.forEach((b, i) => { if (want.has(b.name)) out.push(i); });
      return out;
    });
  }

  function buildStep(baseText, rigs, items, loaded, group) {
    const p = JSON.parse(baseText), name = stepName(items);
    const all = p.chars.every((c, i) => loaded.some(clip => Array.isArray(clip.chars) && clip.chars[i]));
    // With data for every wrestler nothing of the timeline plays in the step: it takes the frame rate of
    // its clip, so no key time is rounded. Otherwise the clip is converted to the timeline, as Quick Load does.
    if (all) { const fps = +loaded[0].fps || 60; if (Number.isFinite(fps) && fps > 0) p.fps = fps; }
    let length = 1;
    for (const clip of loaded) { quickLoadInto(p, clone(clip)); length = Math.max(length, Math.round(p.length) || 1); }
    p.length = length;
    let compiled = p;
    try { compiled = EXT12.compileIsolated(p); }
    catch (err) {
      report(`the tracks and drivers of “${name}” could not be applied`, err);
      toast(`Chain preview: the tracks and drivers of “${name}” could not be applied (${err.message}); it plays its base animation.`, "warn");
    }
    const S = core.To(compiled, rigs);
    return { name, items, group, fps: p.fps, last: length, partial: !all, S, compiled, per: core.Mm(S), poses: new Array(length + 1), moved: movedBones(compiled) };
  }

  // The pose of a step on a frame, in the buffer format of the viewport (seven numbers per bone).
  function poseOf(step, f) {
    let buf = step.poses[f];
    if (!buf) {
      buf = step.poses[f] = new Float32Array(step.per);
      core.wm(step.S, core.Eo(step.S, f, { quality: "full", diag: false }).poses, buf);
    }
    return buf;
  }
  // The difference between the last pose of step a and the first pose of step b.
  function seamOf(a, b) {
    const A = poseOf(a, a.last), B = poseOf(b, 0), norm = (q, o) => Math.hypot(q[o], q[o + 1], q[o + 2], q[o + 3]);
    let cm = 0, deg = 0;
    for (let o = 0; o + 6 < A.length && o + 6 < B.length; o += 7) {
      cm = Math.max(cm, Math.hypot(A[o] - B[o], A[o + 1] - B[o + 1], A[o + 2] - B[o + 2]));
      const dot = Math.abs(A[o + 3] * B[o + 3] + A[o + 4] * B[o + 4] + A[o + 5] * B[o + 5] + A[o + 6] * B[o + 6]) / ((norm(A, o + 3) * norm(B, o + 3)) || 1);
      deg = Math.max(deg, 2 * Math.acos(Math.min(1, dot)) * 180 / Math.PI);
    }
    return { cm: +cm.toFixed(2), deg: +deg.toFixed(2), seamless: cm <= SEAMLESS.cm && deg <= SEAMLESS.deg, wrestlers: detailOf(a, b, A, B) };
  }

  // ---- seam hints: what differs at a seam, in words ---------------------------------------------------------------
  const D2R = Math.PI / 180, FINGER = /^(thumb|index|middle|ring|pinky)/i;
  const wrap = d => ((d % 360) + 540) % 360 - 180;
  const vec3 = v => (Array.isArray(v) ? [0, 1, 2].map(i => +v[i] || 0) : [0, 0, 0]);
  const quatDeg = (A, B, i) => {
    const dot = Math.abs(A[i] * B[i] + A[i + 1] * B[i + 1] + A[i + 2] * B[i + 2] + A[i + 3] * B[i + 3]) / ((Math.hypot(A[i], A[i + 1], A[i + 2], A[i + 3]) * Math.hypot(B[i], B[i + 1], B[i + 2], B[i + 3])) || 1);
    return 2 * Math.acos(Math.min(1, dot)) / D2R;
  };
  // A body part in plain words from the name of a bone (Unreal names; any other bone keeps its name).
  function partOf(name) {
    const n = String(name), side = /_l$/i.test(n) ? "Left " : /_r$/i.test(n) ? "Right " : "", b = n.replace(/_[lr]$/i, "");
    const word = FINGER.test(b) ? "fingers" : /^root$/i.test(b) ? "root" : /^pelvis$/i.test(b) ? "pelvis" : /^spine_?0*1$/i.test(b) ? "lower back"
      : /^spine_?0*2$/i.test(b) ? "back" : /^spine/i.test(b) ? "chest" : /^neck/i.test(b) ? "neck" : /^head/i.test(b) ? "head"
      : /^clavicle/i.test(b) ? "collarbone" : /^upperarm/i.test(b) ? "shoulder" : /^(lowerarm|forearm)/i.test(b) ? "elbow" : /^hand/i.test(b) ? "hand"
      : /^thigh/i.test(b) ? "hip" : /^(calf|shin)/i.test(b) ? "knee" : /^foot/i.test(b) ? "foot" : /^(ball|toe)/i.test(b) ? "toes" : null;
    if (!word) return n;
    return side ? side + word : word.charAt(0).toUpperCase() + word.slice(1);
  }
  // Per wrestler: Root Travel (root.pos, root.yaw of the compiled steps), the pelvis, every body part (the largest
  // gap of its bones), the pose gap once the Root Travel is moved and turned (rel), and the frame of the wrestler at
  // the end of the earlier card (forward and right, for the directions).
  function detailOf(a, b, A, B) {
    const out = [];
    let o = 0;
    viewport().views.forEach((view, ci) => {
      const ch = app.project.chars[ci] || { id: String(ci), name: `Wrestler ${ci + 1}` }, ca = a.compiled && a.compiled.chars[ci], cb = b.compiled && b.compiled.chars[ci];
      const rootA = vec3(ca && core.an(ca, "root.pos", a.last)), rootB = vec3(cb && core.an(cb, "root.pos", 0));
      const yawA = +(ca && core.an(ca, "root.yaw", a.last)) || 0, yawB = +(cb && core.an(cb, "root.yaw", 0)) || 0, turn = wrap(yawB - yawA);
      const fwd = [Math.sin(yawA * D2R), 0, Math.cos(yawA * D2R)], right = [-fwd[2], 0, fwd[0]];
      const cs = Math.cos(turn * D2R), sn = Math.sin(turn * D2R), parts = new Map();
      let pelvis = null, maxCm = 0, maxDeg = 0, rel = 0;
      for (let s = 0; s < view.n; s++) {
        const i = o + s * 7, d = [B[i] - A[i], B[i + 1] - A[i + 1], B[i + 2] - A[i + 2]], cm = Math.hypot(d[0], d[1], d[2]), deg = quatDeg(A, B, i + 3);
        maxCm = Math.max(maxCm, cm); maxDeg = Math.max(maxDeg, deg);
        // the joint of the earlier pose carried along with the Root Travel (moved and turned about the root)
        const x = A[i] - rootA[0], z = A[i + 2] - rootA[2];
        rel = Math.max(rel, Math.hypot(rootB[0] + x * cs + z * sn - B[i], rootB[1] + A[i + 1] - rootA[1] - B[i + 1], rootB[2] - x * sn + z * cs - B[i + 2]));
        const label = partOf(view.bones[s].name);
        if (label === "Pelvis") pelvis = { cm, deg, d };
        if (label === "Root" || label === "Pelvis") continue;
        const cur = parts.get(label);
        if (!cur || cm > cur.cm) parts.set(label, { label, bone: view.bones[s].name, cm, d });
      }
      const dRoot = [rootB[0] - rootA[0], rootB[1] - rootA[1], rootB[2] - rootA[2]];
      out.push({ ci, id: ch.id, name: ch.name || ch.id, root: { d: dRoot, cm: Math.hypot(...dRoot), yaw: turn }, pelvis, joints: [...parts.values()].sort((x, y) => y.cm - x.cm),
        maxCm, maxDeg, rel, fwd, right });
      o += view.n * 7;
    });
    return out;
  }
  const cmText = v => (v < 10 ? `${v.toFixed(1)} cm` : `${Math.round(v)} cm`);
  const gapText = s => (s.cm > SEAMLESS.cm ? cmText(s.cm) : `${Math.round(s.deg)}°`);
  // The components of a world offset in the wrestler's frame: up, forward, right.
  const axes = (d, w) => ({ up: d[1], forward: d[0] * w.fwd[0] + d[2] * w.fwd[2], right: d[0] * w.right[0] + d[2] * w.right[2] });
  function dirWords(d, w) {
    const c = axes(d, w);
    const parts = [[c.up, "higher", "lower"], [c.forward, "further forward", "further back"], [c.right, "further right", "further left"]]
      .map(([v, pos, neg]) => ({ v: Math.abs(v), w: v >= 0 ? pos : neg })).sort((x, y) => y.v - x.v);
    return parts.filter((p, i) => i === 0 || (p.v >= 1 && p.v >= parts[0].v * 0.35)).slice(0, 2).map(p => `${cmText(p.v)} ${p.w}`).join(" and ");
  }
  // The lines of the hint panel for one wrestler (a, b: card numbers).
  function linesOf(w, a, b) {
    const out = [], over = (cm, deg) => cm > SEAMLESS.cm || deg > SEAMLESS.deg;
    if (over(w.root.cm, Math.abs(w.root.yaw))) {
      const turn = Math.abs(w.root.yaw) > SEAMLESS.deg ? `turned ${Math.round(Math.abs(w.root.yaw))}° to the ${w.root.yaw > 0 ? "left" : "right"}` : "";
      out.push(w.root.cm > SEAMLESS.cm ? `Root Travel: card ${b} starts ${dirWords(w.root.d, w)} than card ${a} ends${turn ? `, ${turn}` : ""}.` : `Root Travel: card ${b} starts ${turn}.`);
    }
    if (w.pelvis && over(w.pelvis.cm, w.pelvis.deg)) {
      const rot = w.pelvis.deg > SEAMLESS.deg ? `rotated ${Math.round(w.pelvis.deg)}°` : "";
      out.push(w.pelvis.cm > SEAMLESS.cm ? `Pelvis: card ${b} starts ${dirWords(w.pelvis.d, w)} than card ${a} ends${rot ? `, ${rot}` : ""}.` : `Pelvis: card ${b} starts ${rot}.`);
    }
    for (const j of w.joints.filter(j => j.cm > SEAMLESS.cm).slice(0, 3)) out.push(`${j.label}: card ${b} starts ${dirWords(j.d, w)} than card ${a} ends.`);
    if (!out.length && w.maxDeg > SEAMLESS.deg) out.push(`Joints in place; bones turned up to ${Math.round(w.maxDeg)}° (hands, fingers or feet).`);
    return out;
  }
  // One suggestion per seam (text only: nothing is changed).
  function suggestionOf(s, a, b, nameA, nameB) {
    if (s.seamless) return "";
    const ws = s.wrestlers || [], far = [];
    for (const w of ws) {
      if (w.root.cm > HINTS.far.root) far.push(`${w.name} starts ${Math.round(w.root.cm)} cm away from where it ends`);
      if (Math.abs(w.root.yaw) > HINTS.far.yaw) far.push(`${w.name} faces ${Math.round(Math.abs(w.root.yaw))}° apart`);
      const level = w.pelvis ? w.pelvis.d[1] : 0;
      if (Math.abs(level) > HINTS.far.level) far.push(`${w.name} changes level (pelvis ${Math.round(Math.abs(level))} cm ${level > 0 ? "higher" : "lower"})`);
    }
    if (far.length || s.cm > HINTS.far.cm) return `Needs a transition clip between card ${a} and card ${b}: ${far.length ? far.join("; ") : `the poses are up to ${Math.round(s.cm)} cm apart`}.`;
    const shifted = ws.find(w => (w.root.cm > 2 || Math.abs(w.root.yaw) > 2) && w.rel <= HINTS.offset);
    if (shifted) {
      const turn = Math.abs(shifted.root.yaw) > 2 ? ` and turned ${Math.round(Math.abs(shifted.root.yaw))}° to the ${shifted.root.yaw > 0 ? "left" : "right"}` : "";
      return `The pose of ${shifted.name} matches, but its Root Travel differs (${shifted.root.cm > 2 ? dirWords(shifted.root.d, shifted) : "in place"}${turn}): change the Root Travel of ${shifted.name} at the end of card ${a} (or at the start of card ${b}).`;
    }
    const top = ws.flatMap(w => w.joints.filter(j => j.cm > SEAMLESS.cm).slice(0, 2).map(j => ({ w, j }))).sort((x, y) => y.j.cm - x.j.cm).slice(0, 2)
      .map(x => `${x.w.name}'s ${x.j.label.toLowerCase()}`);
    const most = top.length ? `, mostly ${top.join(" and ")}` : "";
    if (s.cm <= HINTS.small) return `Small gap: key the last frames of card ${a} (“${nameA}”) to the first pose of card ${b} (“${nameB}”)${most}; or change the start of card ${b} instead.`;
    return `Medium gap: change the end of card ${a} (“${nameA}”) toward the first pose of card ${b} (“${nameB}”)${most}, or put a short transition clip between them.`;
  }
  // Everything the hint panel shows for a seam.
  function hintOf(s) {
    const gs = layout().groups, a = s.from + 1, b = s.to + 1, nameA = gs[s.from] ? gs[s.from].name : `card ${a}`, nameB = gs[s.to] ? gs[s.to].name : `card ${b}`;
    return { a, b, nameA, nameB, gap: gapText(s), wrestlers: (s.wrestlers || []).map(w => ({ name: w.name, lines: linesOf(w, a, b) })), suggestion: suggestionOf(s, a, b, nameA, nameB) };
  }

  // ---- seam hints: measuring the seams of the drawer (in the background, without a preview) --------------------------
  function scheduleMeasure(delay = 120) {
    clearTimeout(measuring.timer);
    measuring.pending = hintsOn;
    if (!hintsOn) return;
    measuring.timer = setTimeout(() => { measure().catch(err => report("the seams could not be measured", err)); }, delay);
  }
  // Builds the steps of every card (as a preview does) and measures the seams between neighbouring cards. A card that
  // cannot be read leaves its two seams unmeasured. Resolves to the seams, or null when a newer measurement took over.
  async function measure() {
    clearTimeout(measuring.timer);
    measuring.pending = false;
    const token = ++measuring.token, gs = layout().groups;
    const job = (async () => {
      if (gs.length < 2) { seams = []; seamsOfTimeline = false; return seams; }
      const rigs = app.rigs.map(R => R.rig);
      if (!viewport().views.length || !rigs.length) return null;
      const baseText = baseOf(), steps = [];
      for (const [gi, g] of gs.entries()) {
        try {
          const loaded = [];
          for (const it of g.items) loaded.push(await load(it));
          if (token !== measuring.token) return null;
          steps[gi] = buildStep(baseText, rigs, g.items, loaded, gi);
        } catch (err) { if (token !== measuring.token) return null; steps[gi] = null; }
      }
      const out = [];
      for (let k = 1; k < gs.length; k++) if (steps[k - 1] && steps[k]) out.push({ from: k - 1, to: k, ...seamOf(steps[k - 1], steps[k]) });
      if (token !== measuring.token) return null;
      seams = out; seamsOfTimeline = steps.some(x => x && x.partial);
      return out;
    })();
    measuring.busy = job;
    let out = null;
    try { out = await job; } finally { if (measuring.busy === job) measuring.busy = null; }
    // a drag in progress keeps its marks: the cards are drawn again when it ends
    if (out) { if (drag) drag.rerender = true; else renderCards(true); }
    return out;
  }
  function setHints(on) {
    hintsOn = !!on;
    try { localStorage.setItem(HINTS.key, JSON.stringify({ on: hintsOn })); } catch {}
    closeHint();
    if (hintsOn) scheduleMeasure(0); else { clearTimeout(measuring.timer); measuring.pending = false; ghostHide(); }
    if (run && run.phase === "playing") show(run);
    renderHandle(); renderCards();
    return hintsOn;
  }

  // ---- seam hints: the panel of a seam -------------------------------------------------------------------------------
  let hint = null;
  function closeHint() {
    if (!hint) return;
    hint.root.remove();
    window.removeEventListener("pointerdown", hint.outside, true);
    document.querySelectorAll(".chain-seam-badge.open").forEach(x => x.classList.remove("open"));
    hint = null;
  }
  // k: index of the later card of the seam; anchor: its badge.
  function openHint(k, anchor) {
    closeHint(); closeMenu();
    const s = seamBefore(k);
    if (!s || !s.wrestlers) return;
    const h = hintOf(s);
    const root = el("div.chain-hint", { role: "dialog", oncontextmenu: ev => ev.preventDefault() },
      el("div.chain-hint-head", null, el("b", null, `Seam ${h.a} → ${h.b}`), el("span.chain-hint-gap", null, s.seamless ? "meets" : `cut · largest gap ${h.gap}`), el("span.grow"),
        el("button.chain-hint-x", { title: "Close (Esc)", onclick: () => closeHint() }, "×")),
      el("div.chain-hint-sub", null, `End of “${h.nameA}” → start of “${h.nameB}”. Directions are each wrestler's own: forward is where it faces at the end of card ${h.a}.`),
      ...h.wrestlers.map(w => el("div.chain-hint-w", null, el("b", null, w.name),
        w.lines.length ? el("ul", null, w.lines.map(l => el("li", null, l))) : el("span.chain-hint-ok", null, " meets (within 0.5 cm and 1°)."))),
      h.suggestion ? el("div.chain-hint-tip", null, el("b", null, "Suggestion: "), h.suggestion) : null,
      el("div.chain-hint-foot", null, el("span.chain-hint-note", null, "Hints only: nothing is changed."), el("span.grow"),
        btn("Show in viewport", () => { closeHint(); seamView(h.b); }, { cls: "mini accent-o chain-hint-view", icon: "eye", size: 13,
          title: `The last frame of card ${h.a} with an outline of the first pose of card ${h.b}` })));
    document.body.append(root);
    const r = anchor.getBoundingClientRect(), pr = root.getBoundingClientRect();
    root.style.left = `${clamp(r.left + r.width / 2 - pr.width / 2, 8, window.innerWidth - pr.width - 8)}px`;
    root.style.top = `${r.top - pr.height - 8 >= 8 ? r.top - pr.height - 8 : Math.min(r.bottom + 8, window.innerHeight - pr.height - 8)}px`;
    anchor.classList.add("open");
    const outside = ev => { if (!root.contains(ev.target) && !(ev.target.closest && ev.target.closest(`.chain-seam-badge[data-seam="${k}"]`))) closeHint(); };
    hint = { root, outside, k };
    window.addEventListener("pointerdown", outside, true);
  }

  // ---- seam hints: the outline in the viewport ----------------------------------------------------------------------
  // A stick figure of the pose a seam leads to (bones without fingers) with a point on every joint, and a line from
  // every joint of the pose shown to its place in it (over 0.5 cm), yellow under 5 cm, orange under 20 cm, red above.
  const ghost = { group: null, bones: null, joints: null, gaps: null, info: null };
  const GAP_COLOURS = [[5, 0xfde047], [20, 0xfb923c], [Infinity, 0xf87171]];
  function ghostHide() {
    if (ghost.group && ghost.group.visible) { ghost.group.visible = false; viewport().dirty = true; }
    ghost.info = null;
  }
  function ghostDispose() {
    if (!ghost.group) return;
    if (ghost.group.parent) ghost.group.parent.remove(ghost.group);
    for (const o of [ghost.bones, ghost.joints, ghost.gaps]) { o.geometry.dispose(); o.material.dispose(); }
    Object.assign(ghost, { group: null, bones: null, joints: null, gaps: null, info: null });
  }
  function ghostShow(from, to, info) {
    const v = viewport(), T3 = core.ya;
    if (!ghost.group) {
      const flat = { transparent: true, depthTest: false, depthWrite: false };
      ghost.group = new T3.Group(); ghost.group.name = "chain-seam-outline";
      ghost.bones = new T3.LineSegments(new T3.BufferGeometry(), new T3.LineBasicMaterial({ ...flat, color: 0x67e8f9, opacity: 0.9 }));
      ghost.joints = new T3.Points(new T3.BufferGeometry(), new T3.PointsMaterial({ ...flat, color: 0xcffafe, size: 6, sizeAttenuation: false, opacity: 0.95 }));
      ghost.gaps = new T3.LineSegments(new T3.BufferGeometry(), new T3.LineBasicMaterial({ ...flat, vertexColors: true, opacity: 1 }));
      for (const o of [ghost.bones, ghost.joints, ghost.gaps]) { o.renderOrder = 999; o.frustumCulled = false; ghost.group.add(o); }
      v.scene.add(ghost.group);
    }
    const seg = [], pts = [], gap = [], col = [], c = new T3.Color();
    let o = 0, gaps = 0, maxGap = 0;
    v.views.forEach((view, ci) => {
      const rig = app.rigs[ci] && app.rigs[ci].rig, rootIdx = rig && rig.map ? rig.map.root : -1;
      for (let s = 0; s < view.n; s++) {
        if (FINGER.test(String(view.bones[s].name))) continue;
        const i = o + s * 7, p = view.parentIdx[s];
        pts.push(to[i], to[i + 1], to[i + 2]);
        if (p >= 0 && p !== rootIdx) { const j = o + p * 7; seg.push(to[i], to[i + 1], to[i + 2], to[j], to[j + 1], to[j + 2]); }
        if (!from) continue;
        const d = Math.hypot(to[i] - from[i], to[i + 1] - from[i + 1], to[i + 2] - from[i + 2]);
        if (d <= SEAMLESS.cm) continue;
        gaps++; maxGap = Math.max(maxGap, d);
        gap.push(from[i], from[i + 1], from[i + 2], to[i], to[i + 1], to[i + 2]);
        c.setHex(GAP_COLOURS.find(([lim]) => d < lim)[1]);
        col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      }
      o += view.n * 7;
    });
    const put = (obj, arr, colours) => {
      obj.geometry.dispose();
      const g = new T3.BufferGeometry();
      g.setAttribute("position", new T3.Float32BufferAttribute(arr, 3));
      if (colours) g.setAttribute("color", new T3.Float32BufferAttribute(colours, 3));
      obj.geometry = g;
    };
    put(ghost.bones, seg); put(ghost.joints, pts); put(ghost.gaps, gap, col);
    ghost.group.visible = true;
    ghost.info = { ...info, segments: seg.length / 6, joints: pts.length / 3, gaps, maxGap: +maxGap.toFixed(2) };
    v.dirty = true;
  }
  // During a preview: the outline of the next card's first pose while the last HINTS.lead seconds before a cut play
  // (in the seam view the preview stands on the last frame, so it shows there).
  function ghostUpdate(me, buf) {
    const n = me.steps.length, k = me.k, next = k + 1 < n ? k + 1 : loop ? 0 : -1;
    const s = !hintsOn || next < 0 ? null : (me.seams || []).find(x => x.from === me.steps[k].group && x.to === me.steps[next].group && !!x.loop === (next <= k));
    if (!s || s.seamless || me.durations[k] - me.t > HINTS.lead + 1e-9) { ghostHide(); return; }
    ghostShow(buf, poseOf(me.steps[next], 0), { from: me.steps[k].group + 1, to: me.steps[next].group + 1, cm: s.cm, seamView: !!me.seamView });
  }
  // The seam view of the seam into card `card` (from 1): the preview, paused on the last frame of the card before it.
  async function seamView(card) {
    const gs = layout().groups, b = Math.round(card) - 1, a = b - 1;
    if (!gs[a] || !gs[b]) return state();
    await preview({ from: a + 1, paused: true, quiet: true });
    const me = run;
    if (!me || me.phase !== "playing") return state();
    const k = me.steps.findIndex(x => x.group === a);
    if (k < 0) { toast(`Card ${a + 1} could not be read, so the seam cannot be shown.`, "warn"); return state(); }
    me.seamView = { from: a + 1, to: b + 1 };
    seek({ step: a + 1, frame: me.steps[k].last });
    return state();
  }

  async function prepare(me, groups) {
    const baseText = baseOf(), rigs = app.rigs.map(R => R.rig);
    for (const [gi, g] of groups.entries()) {
      const items = [], loaded = [];
      for (const it of g.items) {
        me.loading = `${gi + 1} / ${groups.length}: ${it.name}`;
        hudUpdate(me);
        try {
          const clip = await load(it);
          if (run !== me) return;
          items.push(it); loaded.push(clip);
        } catch (err) {
          if (run !== me) return;
          report(`“${it.name}” could not be loaded`, err);
          me.skipped.push(it.name);
          me.failedItems.add(it);
          toast(`Chain preview: “${it.name}” could not be loaded and is skipped (${err && err.message ? err.message : err}).`, "warn");
        }
      }
      if (!items.length) continue;
      try { me.steps.push(buildStep(baseText, rigs, items, loaded, gi)); }
      catch (err) {
        report(`the step “${g.name}” could not be built`, err);
        me.skipped.push(...items.map(it => it.name));
        toast(`Chain preview: “${g.name}” could not be prepared and is skipped (${err && err.message ? err.message : err}).`, "warn");
      }
    }
    const n = me.steps.length;
    me.seams = [];
    for (let k = 1; k < n; k++) me.seams.push({ from: me.steps[k - 1].group, to: me.steps[k].group, ...seamOf(me.steps[k - 1], me.steps[k]) });
    if (n) me.seams.push({ from: me.steps[n - 1].group, to: me.steps[0].group, loop: true, ...seamOf(me.steps[n - 1], me.steps[0]) });
    // Bones that any step moves get their position from the pose in every step.
    me.moved = viewport().views.map((view, ci) => [...new Set(me.steps.flatMap(s => s.moved[ci] || []))]);
    me.durations = me.steps.map(s => s.last / s.fps);
    me.total = me.durations.reduce((a, b) => a + b, 0);
  }

  // ---- the viewport during a preview -----------------------------------------------------------------------------
  // Editing aids of the scene: handles, contact marks and paths of the core, the gizmos, the primitives of
  // the drivers, the floor anchors. They show the timeline, not the preview: they are hidden for each drawing
  // of the scene and shown again right after it, so their own visibility (and the switches that set it) is
  // never changed.
  function aidsOf(v) {
    const list = [v.handleGroup, v.overlay, v.pathGroup, v.tcHelper];
    for (const c of v.scene.children) if (c.isTransformControlsRoot || c.isTransformControls || c.name === "drivers" || c.name === "anchor") list.push(c);
    return [...new Set(list)].filter(Boolean);
  }
  function takeViewport(me) {
    const v = viewport();
    // A pose of the timeline that the solver delivers meanwhile waits in T.pose; stop() applies it.
    me.applyPose = { own: Object.prototype.hasOwnProperty.call(v, "applyPose"), fn: v.applyPose };
    v.applyPose = function () {};
    // A layer over the canvas takes the pointer: nothing of the timeline can be selected or dragged. It has
    // orbit controls of its own on the camera and the target of the viewport, so the view can still be moved.
    me.shield = el("div.chain-shield");
    v.renderer.domElement.after(me.shield);
    try {
      const cam = v.camera, q = cam.quaternion.clone(), Orbit = v.orbit.constructor;
      const o = me.orbit = new Orbit(cam, me.shield);              // made on the perspective camera, as the orbit of the viewport
      cam.quaternion.copy(q);                                      // its first update looked at the origin
      o.target = v.orbit.target;
      o.maxPolarAngle = v.orbit.maxPolarAngle; o.minPolarAngle = v.orbit.minPolarAngle;
      o.addEventListener("change", () => { v.dirty = true; });
    } catch (err) { report("the camera controls of the preview could not be made", err); me.orbit = null; }
    const hidden = [];
    me.render = {
      before: { own: Object.prototype.hasOwnProperty.call(v.scene, "onBeforeRender"), fn: v.scene.onBeforeRender },
      after: { own: Object.prototype.hasOwnProperty.call(v.scene, "onAfterRender"), fn: v.scene.onAfterRender },
    };
    v.scene.onBeforeRender = function (...args) {
      hidden.length = 0;
      for (const a of aidsOf(v)) if (a.visible) { a.visible = false; hidden.push(a); }
      return typeof me.render.before.fn === "function" ? me.render.before.fn.apply(this, args) : undefined;
    };
    v.scene.onAfterRender = function (...args) {
      for (const a of hidden) a.visible = true;
      hidden.length = 0;
      return typeof me.render.after.fn === "function" ? me.render.after.fn.apply(this, args) : undefined;
    };
    v.host.classList.add("chain-on");
    me.viewTaken = true;
  }
  // The camera controls of the preview follow the view of the viewport (Perspective, Profile, End-on, Top).
  function followView(me) {
    const v = viewport();
    if (me.orbit) { me.orbit.object = v.activeCam; me.orbit.enableRotate = v.orbit.enableRotate; }
  }
  function giveViewport(me) {
    const v = viewport(), restore = (obj, key, saved) => { if (saved.own) obj[key] = saved.fn; else delete obj[key]; };
    me.viewTaken = false;
    ghostDispose();
    if (me.orbit) { try { me.orbit.dispose(); } catch (err) { report("the camera controls of the preview could not be removed", err); } }
    if (me.shield) me.shield.remove();
    v.host.classList.remove("chain-on");
    restore(v, "applyPose", me.applyPose);
    restore(v.scene, "onBeforeRender", me.render.before);
    restore(v.scene, "onAfterRender", me.render.after);
    // Bones that only the preview moved go back to their rest position; the pose of the timeline follows.
    v.views.forEach((view, ci) => { for (const b of (me.moved && me.moved[ci]) || []) if (!view.translate[b] && view.bones[b]) view.bones[b].position.copy(view.restLocal[b].p); });
    if (app.pose && v.views.length) v.applyPose(app.pose);
    // A selection made meanwhile (in the Scene panel) attached or removed the gizmo while it was hidden.
    if (me.selectionChanged) { v.attachGizmo(); core.Ze("gizmo"); }
    v.dirty = true;
  }

  // ---- the bar in the viewport -------------------------------------------------------------------------------------
  function hudOpen(me) {
    hudClose(me);
    const v = viewport(), h = me.hud = { text: {} };
    h.stopB = el("button.chain-hud-btn.chain-hud-stop", { title: "Stop the preview and show the timeline again (Esc)", onclick: () => stop("button") }, svg(ICON.stop));
    if (me.phase !== "playing") {
      h.info = el("span.chain-hud-name");
      h.root = el("div.chain-hud.loading", null, el("div.chain-hud-row", null, h.stopB, el("span.chain-hud-no", null, "Chain preview"), h.info));
    } else {
      h.pauseB = el("button.chain-hud-btn.chain-hud-pause", { title: "Pause or continue (Space). Left and Right step one frame.", onclick: () => pause() });
      h.loopB = el("button.chain-hud-btn.chain-hud-loop" + (loop ? ".on" : ""), { title: "Loop: start again after the last card", onclick: () => setLoop(!loop) }, icon("loop", 15));
      h.no = el("span.chain-hud-no"); h.name = el("b.chain-hud-name"); h.info = el("span.chain-hud-info"); h.seam = el("span.chain-hud-seam");
      const cutBefore = k => (me.seams || []).find(s => !s.loop && s.to === me.steps[k].group && s.from === me.steps[k - 1].group && !s.seamless);
      h.segs = me.steps.map((s, k) => {
        const cut = k ? cutBefore(k) : null;
        return el("div.chain-hud-seg" + (cut ? ".cut" : ""), {
          style: { flexGrow: String(Math.max(me.total / 200, me.durations[k])) },
          title: `Card ${s.group + 1}: ${s.name} · ${s.last + 1} frames at ${fpsText(s.fps)} fps (${me.durations[k].toFixed(2)} s)${cut ? ` · cut before it (${cut.cm.toFixed(1)} cm, ${cut.deg.toFixed(1)}°)` : ""}. Click to play from here.`,
          onclick: () => seek({ step: s.group + 1, frame: 0 }),
        }, el("i"));
      });
      h.seamRow = el("div.chain-hud-row.chain-hud-seamrow", { style: { display: "none" } }, h.seam);
      h.root = el("div.chain-hud", null, el("div.chain-hud-row", null, h.stopB, h.pauseB, h.no, h.name, el("span.grow"), h.info, h.loopB), h.seamRow, el("div.chain-hud-bar", null, h.segs));
    }
    v.host.append(h.root);
    hudUpdate(me);
  }
  function hudClose(me) { if (me && me.hud && me.hud.root) me.hud.root.remove(); if (me) me.hud = null; }
  function hudUpdate(me) {
    const h = me.hud;
    if (!h) return;
    const put = (node, key, text) => { if (h.text[key] !== text) { h.text[key] = text; node.textContent = text; } };
    if (me.phase !== "playing") { put(h.info, "info", me.loading ? `loading ${me.loading}` : "preparing"); return; }
    const s = me.steps[me.k], before = me.durations.slice(0, me.k).reduce((a, b) => a + b, 0);
    put(h.no, "no", `${s.group + 1} / ${me.cards}`);
    put(h.name, "name", s.name);
    put(h.info, "info", `frame ${me.f} / ${s.last} · ${fpsText(s.fps)} fps · ${(before + me.t).toFixed(1)} / ${me.total.toFixed(1)} s`);
    const g = ghost.info;
    put(h.seam, "seam", g ? `${me.seamView ? "Seam view" : "Next seam"}: card ${g.from} → card ${g.to}, cut ${cmText(g.cm)}. The outline is the first pose of card ${g.to}; lines run from each joint to its place in it.` : "");
    if (h.seamRow.style.display !== (g ? "" : "none")) h.seamRow.style.display = g ? "" : "none";
    if (h.seam.title !== h.text.seam) h.seam.title = h.text.seam;
    const icon2 = me.paused || me.ended ? "play" : "pause";
    if (h.text.icon !== icon2) { h.text.icon = icon2; h.pauseB.replaceChildren(svg(ICON[icon2])); }
    h.segs.forEach((seg, k) => {
      const w = k < me.k ? "100%" : k > me.k ? "0%" : `${(clamp(me.t / me.durations[k], 0, 1) * 100).toFixed(1)}%`;
      if (seg.firstChild.style.width !== w) seg.firstChild.style.width = w;
      seg.classList.toggle("now", k === me.k);
    });
  }

  // ---- playback ----------------------------------------------------------------------------------------------------
  function show(me) {
    const v = viewport(), step = me.steps[me.k], buf = poseOf(step, me.f);
    let o = 0;
    v.views.forEach((view, ci) => {
      const moved = me.moved[ci] || [], was = moved.map(b => view.translate[b]);
      for (const b of moved) view.translate[b] = 1;
      try { view.applyPose(buf, o); } finally { moved.forEach((b, i) => { view.translate[b] = was[i]; }); }
      o += view.n * 7;
    });
    ghostUpdate(me, buf);
    followView(me);
    v.dirty = true;
    hudUpdate(me);
  }
  // Step k (index among the steps that play), t seconds into it. `frame` names the frame where the time alone does not.
  function place(me, k, t, frame) {
    const stepChanged = k !== me.k, s = me.steps[k];
    if (me.seamView && (stepChanged || frame !== s.last)) me.seamView = null;
    me.k = k; me.t = clamp(t, 0, me.durations[k]);
    me.f = frame === undefined ? Math.min(s.last, Math.floor(me.t * s.fps + 1e-6)) : frame;
    show(me);
    if (stepChanged) markNow();
  }
  function advance(me, dt) {
    let k = me.k, t = me.t + dt;
    // The last frame of a step is the first frame of the next one in time.
    while (t >= me.durations[k] - 1e-9) {
      if (k + 1 < me.steps.length) { t -= me.durations[k]; k++; }
      else if (loop) { t -= me.durations[k]; k = 0; me.loops++; }
      else { place(me, k, me.durations[k], me.steps[k].last); me.ended = true; me.hold = END_HOLD; hudUpdate(me); return; }
    }
    place(me, k, Math.max(0, t));
  }
  function tick(me, now) {
    if (run !== me) return;
    me.raf = requestAnimationFrame(t => tick(me, t));
    const dt = me.clock === null ? 0 : clamp((now - me.clock) / 1000, 0, 0.1);
    me.clock = now;
    try {
      if (viewport().views.reduce((a, view) => a + view.n * 7, 0) !== me.steps[me.k].per) { stop("models"); return; }
      followView(me);
      if (me.ended) { me.hold -= dt; if (me.hold <= 0) stop("end"); }
      else if (!me.paused && dt > 0) advance(me, dt);
    } catch (err) {
      report("the preview failed", err);
      stop("error");
      toast(`The chain preview stopped: ${err.message}`, "error");
    }
  }
  // The index of the step that plays card `n` (counted from 1), or of the next card that plays.
  const indexOfCard = (me, n) => { const i = me.steps.findIndex(s => s.group + 1 >= n); return i < 0 ? me.steps.length - 1 : i; };

  async function preview(options = {}) {
    if (run) stop("restart");
    const groups = layout().groups;
    if (!groups.length) { toast(EMPTY, "warn"); return state(); }
    if (!viewport().views.length || !app.rigs.length) { toast("The chain cannot be previewed before the characters are loaded.", "warn"); return state(); }
    if (options.loop !== undefined) setLoop(options.loop);
    if (app.playing) core.Fu();                                   // the timeline and the preview do not play at once
    const me = run = { phase: "loading", steps: [], skipped: [], failedItems: new WeakSet(), seams: [], cards: groups.length, k: 0, f: 0, t: 0, loops: 0, paused: !!options.paused, ended: false, hold: 0, clock: null, raf: 0, loading: "", hud: null };
    ended = null;
    hudOpen(me);
    renderHandle();
    try { await prepare(me, groups); }
    catch (err) {
      report("the chain could not be prepared", err);
      if (run === me) { stop("error"); toast(`The chain could not be previewed: ${err.message}`, "error"); }
      return state();
    }
    if (run !== me) return state();                               // stopped while the files were read
    if (!me.steps.length) { stop("empty"); toast("None of the chained animations could be loaded.", "error"); return state(); }
    seams = me.seams; seamsOfTimeline = me.steps.some(s => s.partial); skippedItems = me.failedItems;
    me.phase = "playing";
    takeViewport(me);
    hudOpen(me);
    me.k = -1;
    place(me, Number.isFinite(+options.from) ? indexOfCard(me, Math.round(+options.from)) : 0, 0);
    me.raf = requestAnimationFrame(t => tick(me, t));
    redraw();
    const played = me.seams.filter(s => !s.loop || loop), cuts = played.filter(s => !s.seamless);
    const note = !played.length ? "" : !cuts.length ? " Every seam plays without a cut."
      : ` ${plural(cuts.length, "cut")}: ${cuts.map(s => `${s.loop ? "from the last card to the first" : `card ${s.from + 1} to ${s.to + 1}`} (${s.cm < 10 ? s.cm.toFixed(1) : Math.round(s.cm)} cm)`).join(", ")}.`;
    if (!options.quiet) toast(`Chain preview: ${plural(me.steps.length, "card")}, ${me.total.toFixed(2)} s.${note}`);
    return state();
  }

  function stop(reason = "api") {
    const me = run;
    if (!me) return state();
    run = null;
    cancelAnimationFrame(me.raf);
    hudClose(me);
    if (me.viewTaken) { try { giveViewport(me); } catch (err) { report("the viewport could not be given back", err); } }
    ended = { reason, steps: me.steps.length, loops: me.loops, skipped: me.skipped.slice() };
    redraw();
    return state();
  }
  function pause(on) {
    const me = run;
    if (!me || me.phase !== "playing") return state();
    if (me.ended) { me.ended = false; me.paused = false; place(me, 0, 0); return state(); }       // at the end: play again from the start
    me.paused = on === undefined ? !me.paused : !!on;
    me.clock = null;
    hudUpdate(me);
    return state();
  }
  // seek(seconds) or seek({ step, frame }): `step` is the number of a card (from 1).
  function seek(to) {
    const me = run;
    if (!me || me.phase !== "playing") return state();
    let k = me.k, t = 0, frame;
    if (typeof to === "number") {
      t = clamp(to, 0, me.total); k = 0;
      while (k + 1 < me.steps.length && t >= me.durations[k]) { t -= me.durations[k]; k++; }
    } else if (to && typeof to === "object") {
      k = to.step === undefined ? me.k : indexOfCard(me, Math.round(to.step));
      frame = clamp(Math.round(to.frame || 0), 0, me.steps[k].last);
      t = frame / me.steps[k].fps;
    }
    me.ended = false; me.clock = null;
    place(me, k, t, frame);
    return state();
  }
  // One frame on or back, across the seams. Stepping visits the last frame of every step (in playback the
  // first frame of the next step takes its time), so both poses of a seam can be compared.
  function stepBy(d) {
    const me = run;
    if (!me || me.phase !== "playing") return state();
    me.paused = true; me.ended = false; me.clock = null;
    let k = me.k, f = me.f;
    for (let i = Math.abs(Math.round(d)); i > 0; i--) {
      if (d > 0) { if (f < me.steps[k].last) f++; else if (k + 1 < me.steps.length) { k++; f = 0; } else if (loop) { k = 0; f = 0; } else break; }
      else if (f > 0) f--; else if (k > 0) { k--; f = me.steps[k].last; } else if (loop) { k = me.steps.length - 1; f = me.steps[k].last; } else break;
    }
    place(me, k, f / me.steps[k].fps, f);
    return state();
  }

  // ---- state, for the checks and for scripts ---------------------------------------------------------------------
  function state() {
    const d = layout(), me = run, ids = charIds();
    const out = {
      chain: chain.map((it, i) => ({ id: it.id, name: it.name, kind: it.kind, file: it.file, card: d.stepOf[i] + 1, inList: clips().allClips().includes(it.source),
        clip: it.clip ? it.key : null, folder: it.clip ? null : it.folder, missing: missing(it) })),
      cards: d.groups.map((g, k) => ({ card: k + 1, name: g.name, items: g.items.map(it => it.name), wrestlers: g.cover ? g.cover.map(i => ids[i]) : ids.slice(), duration: stepDuration(g), missing: g.items.some(missing) })),
      loop, previewing: !!me, phase: me ? me.phase : "idle", seams: seams ? clone(seams) : null, ended: ended ? clone(ended) : null,
      drawer: { open: drawer.open, height: Math.round(drawer.open ? fit(drawer.height) : DRAWER.handle), openHeight: Math.round(drawer.height) },
    };
    if (me && me.phase === "playing") {
      const s = me.steps[me.k];
      Object.assign(out, {
        card: s.group + 1, cardCount: me.cards, index: me.k + 1, stepCount: me.steps.length, name: s.name, items: s.items.map(it => it.name), partial: s.partial,
        frame: me.f, lastFrame: s.last, fps: s.fps, time: +me.t.toFixed(4), duration: +me.durations[me.k].toFixed(4),
        elapsed: +(me.durations.slice(0, me.k).reduce((a, b) => a + b, 0) + me.t).toFixed(4), total: +me.total.toFixed(4),
        paused: me.paused, atEnd: me.ended, loops: me.loops, skipped: me.skipped.slice(),
        played: me.steps.map((x, k) => ({ card: x.group + 1, name: x.name, items: x.items.map(it => it.name), fps: x.fps, frames: x.last + 1, duration: +me.durations[k].toFixed(4), partial: x.partial })),
      });
    } else if (me) Object.assign(out, { loading: me.loading, skipped: me.skipped.slice() });
    return out;
  }
  // The measured seams between neighbouring cards (card numbers from 1), with the details and the words of the hints.
  function seamsInfo() {
    const r1 = v => Math.round(v * 100) / 100, dir = (d, w) => { const c = axes(d, w); return { up: r1(c.up), forward: r1(c.forward), right: r1(c.right) }; };
    return {
      hints: hintsOn, measuring: !!measuring.busy || measuring.pending,
      seams: (seams || []).filter(x => !x.loop).map(x => {
        const h = x.wrestlers ? hintOf(x) : null;
        return {
          from: x.from + 1, to: x.to + 1, cut: !x.seamless, cm: x.cm, deg: x.deg, badge: x.seamless ? null : gapText(x),
          wrestlers: (x.wrestlers || []).map(w => ({
            id: w.id, name: w.name, maxCm: r1(w.maxCm), maxDeg: r1(w.maxDeg), rel: r1(w.rel),
            root: { cm: r1(w.root.cm), yaw: r1(w.root.yaw), ...dir(w.root.d, w) },
            pelvis: w.pelvis ? { cm: r1(w.pelvis.cm), deg: r1(w.pelvis.deg), ...dir(w.pelvis.d, w) } : null,
            joints: w.joints.map(j => ({ part: j.label, bone: j.bone, cm: r1(j.cm), ...dir(j.d, w) })),
          })),
          lines: h ? h.wrestlers : null, suggestion: h ? h.suggestion : "",
        };
      }),
    };
  }
  // What the viewport shows: the world position of every bone of every wrestler, read from the scene.
  function shown() {
    const v = viewport(), V = new core.ya.Vector3(), out = { previewing: !!(run && run.phase === "playing"), chars: [] };
    if (out.previewing) Object.assign(out, { card: run.steps[run.k].group + 1, name: run.steps[run.k].name, frame: run.f });
    v.views.forEach((view, ci) => {
      const joints = {};
      view.group.updateMatrixWorld(true);
      for (const b of view.bones) { b.getWorldPosition(V); joints[b.name] = [+V.x.toFixed(2), +V.y.toFixed(2), +V.z.toFixed(2)]; }
      out.chars.push({ id: app.project.chars[ci] ? app.project.chars[ci].id : String(ci), joints });
    });
    return out;
  }
  // Entries for api.chain.set / add: a position in the clip list, a name (of several entries with one name the
  // n-th use takes the n-th, then the first again), { name, kind, wrestler } or an entry itself.
  function resolve(list) {
    const all = clips().allClips(), used = new Map(), ids = charIds(), out = [];
    for (const item of Array.isArray(list) ? list : [list]) {
      let e = null;
      if (item && typeof item === "object" && all.includes(item)) e = item;
      else if (Number.isInteger(item)) e = all[item] || null;
      else if (typeof item === "string") {
        const same = all.filter(x => x.name === item);
        if (same.length) { const n = used.get(item) || 0; e = same[n % same.length]; used.set(item, n + 1); }
      } else if (item && typeof item === "object" && typeof item.name === "string") {
        const w = item.wrestler === undefined ? -1 : typeof item.wrestler === "number" ? item.wrestler : ids.indexOf(item.wrestler);
        e = all.find(x => x.name === item.name && (item.kind === undefined || kindOf(x) === item.kind)
          && (item.wrestler === undefined || (coverOfEntry(x) || ids.map((_, i) => i)).includes(w))) || null;
      }
      if (!e) throw new RangeError(`api.chain: no entry of the clip list matches ${JSON.stringify(item)}`);
      out.push(e);
    }
    return out;
  }
  const API = {
    // the clip list as the panel shows it: [{ index, name, kind, file, wrestlers }]
    entries: () => clips().allClips().map((e, index) => ({ index, name: String(e.name), kind: kindOf(e), file: e.file || null, wrestlers: (coverOfEntry(e) || app.project.chars.map((_, i) => i)).map(i => app.project.chars[i].id) })),
    // Every call that changes the cards (set, add, remove, move, clear, returnToList) is one undo step of the editor.
    set(list) { const next = itemsOf(resolve(list || [])); chain.splice(0, chain.length, ...next); changed("chain: set cards"); return state(); },
    // add(entries, at): the cards go before card `at` (from 1), at the end without it
    add(list, at) { const gs = layout().groups, n = Math.round(at); insertItems(itemsOf(resolve(list)), Number.isFinite(n) && n >= 1 && n <= gs.length ? gs[n - 1].at[0] : chain.length); return state(); },
    remove(card) { const g = layout().groups[Math.round(card) - 1]; if (g) removeAt(g.at); return state(); },
    // returnToList(card): Return to Quick Load of the context menu; resolves to { added, found, failed } (names)
    returnToList: card => returnToList(Math.round(card) - 1),
    // move(card, to): card `card` becomes card `to` (both from 1)
    move(card, to) { const n = layout().groups.length, from = Math.round(card) - 1, t = clamp(Math.round(to) - 1, 0, n - 1); moveCard(from, t > from ? t + 1 : t); return state(); },
    clear() { clear(); return state(); },
    loop(on) { return on === undefined ? loop : setLoop(on); },
    // drawer(): { open, height, openHeight }; drawer({ open, height }) opens or collapses it and sets the open height
    drawer(o) {
      if (o && typeof o === "object") {
        if (Number.isFinite(+o.height)) { drawer.height = clamp(+o.height, DRAWER.min, DRAWER.max); saveDrawer(); }
        if (o.open !== undefined) drawer.open = !!o.open;
        renderDrawer();
      }
      return state().drawer;
    },
    preview, stop: () => stop("api"), pause: on => pause(on), seek, step: (frames = 1) => stepBy(frames), state, shown,
    // seam hints: seams() the measured seams; await measure() measures now; hints(on) the switch; await seamView(card) the
    // seam into card `card`; outline() what the viewport draws of the hints
    seams: seamsInfo,
    async measure() { await measure(); return seamsInfo(); },
    hints(on) { return on === undefined ? hintsOn : setHints(on); },
    seamView: card => seamView(card),
    outline: () => ({ visible: !!(ghost.group && ghost.group.visible), ...(ghost.info || {}) }),
    // stored(): the cards as the project holds them (project.chain), each clip with its size (characters of JSON) in
    // place of its data: { cards, clips: { key: { name, fps, length, size, cards } }, size }; null without cards
    stored: storedInfo,
  };

  // ---- styles --------------------------------------------------------------------------------------------------------
  const CSS = `
/* The parts of the Animations panel keep their height and the panel scrolls. Squeezed, a long clip list ran under the
   buttons below it, and a press on a row hit Save timeline as clip instead. */
.lib-body > .btnrow, .lib-body > .cliplist, .cliplist > .clip, .clip .clip-dur { flex: none; }
/* The drawer is docked at the bottom of the viewport column, directly above the timeline: the viewport gives up its height. */
section.center > .viewport { bottom: var(--chain-dock, 0px); }
.chain-drawer { position: absolute; left: 0; right: 0; bottom: 0; height: var(--chain-dock, 30px); z-index: 4; box-sizing: border-box; display: flex; flex-direction: column;
  background: var(--panel); border-top: 1px solid var(--line); }
.chain-handle { position: relative; flex: none; height: 29px; box-sizing: border-box; display: flex; align-items: center; gap: 8px; padding: 0 8px 0 10px; cursor: ns-resize; touch-action: none; }
.chain-handle:hover { background: #1c2128; }
.chain-grip { position: absolute; left: 50%; top: 3px; width: 34px; height: 3px; margin-left: -17px; border-radius: 2px; background: var(--line2); pointer-events: none; }
.chain-handle:hover .chain-grip, body.chain-resizing .chain-grip { background: var(--accent2); }
.chain-chev { display: grid; place-items: center; color: var(--dim); transform: rotate(180deg); }
.chain-chev.down { transform: none; }
.chain-title { font-size: 12.5px; letter-spacing: .3px; }
.chain-count { min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box; border-radius: 9px; background: var(--accent); color: var(--accent-ink); font-size: 11px; font-weight: 700; line-height: 18px; text-align: center; font-variant-numeric: tabular-nums; }
.chain-count.zero { background: #2a3038; color: var(--dim); }
.chain-sum { flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dim); font-size: 12px; }
.chain-handle .btn.mini { height: 22px; }
.chain-handle .btn.icononly { width: 24px; height: 22px; border-radius: 5px; }
.chain-handle .chain-play svg { flex: none; }
.chain-loop.on { color: var(--accent); background: #16303a; }
.chain-cards { flex: 1 1 auto; min-height: 0; overflow: auto; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 8px 18px; padding: 6px 14px 10px; box-sizing: border-box; }
.chain-empty { flex: 1 1 100%; display: grid; place-items: center; min-height: 48px; padding: 4px 10px; border: 1px dashed var(--line2); border-radius: 6px; color: var(--mute); font-size: 12px; text-align: center; }
.chain-card { position: relative; flex: none; width: 152px; height: 50px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; padding: 5px 6px 4px 6px;
  border: 1px solid var(--line2); border-radius: 6px; background: #1b2027; cursor: grab; touch-action: none; }
.chain-card:hover { border-color: #46505d; background: #20262e; }
.chain-card.cut { border-left: 3px solid var(--warn); padding-left: 4px; }
.chain-card.now { border-color: var(--accent); background: #142a32; box-shadow: inset 0 0 0 1px var(--accent); }
.chain-card.now.cut { border-left-color: var(--warn); }
.chain-card.dragged { opacity: .35; }
.chain-card.failed { border-style: dashed; border-color: var(--bad); }
.chain-card.failed .chain-card-dur { color: var(--bad); }
/* A card whose folder is not connected: greyed until the folder is connected again */
.chain-card.missing { border-style: dashed; background: #171b20; color: var(--mute); filter: grayscale(1); opacity: .6; }
.chain-card.missing .chain-card-no { background: #3a424d; color: var(--dim); }
.chain-card.missing .chain-card-dur { font-style: italic; }
.chain-card.drop-before::before, .chain-card.drop-after::after { content: ""; position: absolute; top: 1px; bottom: 1px; width: 3px; border-radius: 2px; background: var(--accent); }
.chain-card.drop-before::before { left: -12px; }
.chain-card.drop-after::after { right: -12px; }
.chain-card-top, .chain-card-meta { display: flex; align-items: center; gap: 5px; min-width: 0; }
.chain-card-no, .clip .chain-no { flex: none; min-width: 16px; height: 16px; padding: 0 4px; box-sizing: border-box; border-radius: 8px; background: var(--accent); color: var(--accent-ink); font-size: 10.5px; font-weight: 700; line-height: 16px; text-align: center; font-variant-numeric: tabular-nums; }
.chain-card-name { flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12.5px; }
.chain-card-meta { color: var(--dim); font-size: 11px; font-variant-numeric: tabular-nums; }
.chain-card-meta .grow { flex: 1 1 0; }
.chain-card-tag { font-size: 9.5px; letter-spacing: .4px; color: var(--mute); border: 1px solid var(--line2); border-radius: 3px; padding: 0 3px; line-height: 13px; }
.chain-card-x { flex: none; width: 18px; height: 16px; padding: 0; border: 0; border-radius: 3px; background: none; color: var(--mute); font-size: 14px; line-height: 1; cursor: pointer; }
.chain-card-x:hover { color: var(--bad); background: #2a2f37; }
.chain-seam { position: absolute; left: -14px; top: 50%; width: 10px; margin-top: -9px; text-align: center; color: var(--mute); font-size: 14px; line-height: 18px; pointer-events: none; }
.chain-seam.ok { color: var(--good); }
.chain-seam.wait { color: var(--mute); }
/* Seam hints: room between the cards for the badge of a cut */
.chain-cards.hints { column-gap: 56px; padding-left: 58px; }
.chain-cards.hints .chain-seam { left: -34px; }
.chain-seam-badge { position: absolute; left: -28px; top: 50%; transform: translate(-50%, -50%); z-index: 1; min-width: 40px; height: 20px; padding: 0 6px; box-sizing: border-box;
  border: 1px solid #8a6a12; border-radius: 10px; background: #33290c; color: var(--warn); font-family: inherit; font-size: 11px; font-weight: 700; line-height: 18px;
  white-space: nowrap; cursor: pointer; font-variant-numeric: tabular-nums; }
.chain-seam-badge:hover, .chain-seam-badge.open { background: #574311; color: #fff3c4; border-color: var(--warn); }
.chain-handle .chain-hints.on { color: var(--warn); border-color: #8a6a12; background: #2c240b; }
.chain-hint { position: fixed; z-index: 1001; width: 440px; max-width: calc(100vw - 16px); max-height: 62vh; overflow: auto; box-sizing: border-box; padding: 9px 11px 10px;
  background: #232a33; border: 1px solid #8a6a12; border-radius: 8px; box-shadow: 0 10px 28px rgba(0, 0, 0, .5); font-size: 12.5px; line-height: 1.45; color: var(--text); }
.chain-hint-head { display: flex; align-items: center; gap: 8px; }
.chain-hint-head .grow, .chain-hint-foot .grow { flex: 1 1 0; }
.chain-hint-gap { color: var(--warn); font-weight: 600; }
.chain-hint-x { width: 22px; height: 20px; padding: 0; border: 0; border-radius: 4px; background: none; color: var(--mute); font-size: 15px; cursor: pointer; }
.chain-hint-x:hover { color: var(--text); background: #2f3640; }
.chain-hint-sub { margin: 2px 0 6px; color: var(--dim); font-size: 11.5px; }
.chain-hint-w { margin-top: 6px; }
.chain-hint-w ul { margin: 2px 0 0; padding-left: 18px; }
.chain-hint-w li { margin: 1px 0; }
.chain-hint-ok { color: var(--good); }
.chain-hint-tip { margin-top: 8px; padding: 6px 8px; border-left: 3px solid var(--accent); border-radius: 4px; background: #16303a; }
.chain-hint-foot { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.chain-hint-note { color: var(--mute); font-size: 11px; }
.chain-hud-seam { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--warn); font-size: 12px; }
.chain-seam.cut { color: var(--warn); }
.chain-drawer.chain-dropping { border-top-color: var(--accent2); }
.chain-drawer.chain-dropping .chain-handle { background: #13252c; }
.chain-drawer.drop-handle .chain-handle { background: #16323c; box-shadow: inset 0 0 0 1px var(--accent); }
.chain-drawer.drop-empty .chain-empty { border-color: var(--accent); color: var(--text); }
.chain-ghost { position: fixed; z-index: 1000; pointer-events: none; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 4px 10px; border: 1px solid var(--accent);
  border-radius: 12px; background: rgba(17, 20, 24, .95); color: var(--text); font-size: 12px; box-shadow: 0 6px 18px rgba(0, 0, 0, .5); }
body.chain-dragging, body.chain-dragging * { cursor: grabbing !important; }
body.chain-resizing, body.chain-resizing * { cursor: ns-resize !important; }
.chain-menu { position: fixed; z-index: 1001; min-width: 190px; padding: 4px; box-sizing: border-box; display: flex; flex-direction: column; background: #232a33;
  border: 1px solid var(--line2); border-radius: 6px; box-shadow: 0 8px 24px rgba(0, 0, 0, .45); font-size: 12.5px; }
.chain-menu-head { padding: 4px 8px 5px; color: var(--dim); font-size: 11.5px; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chain-menu-item { display: block; width: 100%; padding: 6px 8px; border: 0; border-radius: 4px; background: none; color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.chain-menu-item:hover, .chain-menu-item:focus-visible { background: #16303a; color: #fff; outline: none; }
.chain-menu-item.bad:hover { background: #3a1f22; color: var(--bad); }
.chain-menu-sep { height: 1px; margin: 4px 2px; background: var(--line2); }
/* The number of a card sits on the corner of its row in the clip list, so the row keeps its room for the name. */
.clip.chained { position: relative; border-color: #1f5563; }
.clip.chained.sel { border-color: var(--accent); }
.clip .chain-no { position: absolute; left: -6px; top: -6px; z-index: 1; box-shadow: 0 0 0 2px var(--panel); }
.clip.chain-now { border-color: var(--accent); box-shadow: inset 3px 0 0 var(--accent); }
.viewport.chain-on .vp-label, .viewport.chain-on .drv-vp-label { display: none !important; }
.chain-shield { position: absolute; inset: 0; cursor: grab; }
.chain-shield:active { cursor: grabbing; }
.chain-hud { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 6; box-sizing: border-box; width: min(600px, calc(100% - 28px)); display: flex; flex-direction: column; gap: 7px;
  padding: 7px 9px 9px; border: 1px solid var(--accent); border-radius: 8px; background: rgba(17, 20, 24, .93); box-shadow: 0 8px 24px rgba(0, 0, 0, .45); font-size: 12.5px; color: var(--text); }
.chain-hud.loading { width: auto; max-width: calc(100% - 28px); }
.chain-hud-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
.chain-hud-row .grow { flex: 1 1 0; }
.chain-hud-btn { flex: none; display: grid; place-items: center; width: 26px; height: 24px; padding: 0; border: 1px solid var(--line2); border-radius: 5px; background: #232830; color: var(--text); cursor: pointer; }
.chain-hud-btn:hover { background: #2b313a; }
.chain-hud-stop { color: var(--bad); }
.chain-hud-loop.on { color: var(--accent); background: #16303a; border-color: #1f5563; }
.chain-hud-no { flex: none; color: var(--accent); font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.chain-hud-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13.5px; }
.chain-hud-info { flex: none; color: var(--dim); font-variant-numeric: tabular-nums; white-space: nowrap; }
.chain-hud-bar { display: flex; gap: 2px; height: 8px; }
.chain-hud-seg { flex: 1 1 0; min-width: 3px; position: relative; border-radius: 2px; background: #2c333d; cursor: pointer; overflow: hidden; }
.chain-hud-seg:hover { background: #39424e; }
.chain-hud-seg.cut { margin-left: 3px; box-shadow: -3px 0 0 var(--warn); overflow: visible; }
.chain-hud-seg i { position: absolute; left: 0; top: 0; bottom: 0; width: 0; border-radius: 2px; background: var(--accent2); }
.chain-hud-seg.now i { background: var(--accent); }
`;
  let styled = false;
  const style = () => { if (!styled) { document.head.append(el("style", { id: "chain-css" }, CSS)); styled = true; } };

  // ---- start-up --------------------------------------------------------------------------------------------------------
  function init() {
    style();
    const v = viewport();
    drawer.center = (v && v.host && v.host.parentElement) || document.querySelector("section.center");
    drawer.handle = el("div.chain-handle", { onpointerdown: handleDown, onpointermove: handleMove, onpointerup: handleUp, onpointercancel: handleUp,
      onclick: handleClick, ondblclick: handleDblClick });
    drawer.cards = el("div.chain-cards");
    drawer.root = el("div.chain-drawer", null, drawer.handle, drawer.cards);
    if (drawer.center) {
      drawer.center.append(drawer.root);
      new ResizeObserver(() => dock()).observe(drawer.center);
    }
    // The timeline changed or moved: the viewport shows it again.
    listen("frame", () => { if (run) stop("frame"); });
    // The cards of another project, or of another step of the history. (The events of the core stop at a listener that
    // throws, so nothing of the cards may fail the listeners after this one.)
    const adopted = () => { try { return adopt(); } catch (err) { report("the cards of the project could not be shown", err); return false; } };
    EXT12.on("project-replaced", adopted);
    // The list or the connected folder changed: missing cards and the rows of the cards are found again
    const found = () => {
      try { const r = relink(); if (r.revived) { seams = null; scheduleMeasure(); } if (r.revived || r.linked) redraw(); }
      catch (err) { report("the cards could not be matched with the clip list", err); }
    };
    listen("clips", found);
    listen("bridge", found);
    listen("project", () => {
      if (committing || adopted()) return;                          // the cards changed, not the timeline
      const stale = !!seams && seamsOfTimeline;
      if (stale) seams = null;
      if (run) stop("project"); else if (stale) renderCards();
      if (stale) scheduleMeasure(300);
    });
    listen("live", () => { if (run) stop("edit"); });
    listen("transport", () => { if (run && app.playing) stop("playback"); });
    listen("models", () => { const stale = !!seams; seams = null; if (run) stop("models"); else if (stale) renderCards(); scheduleMeasure(300); });
    listen("rebuild-models", () => { if (run) stop("models"); });
    listen("selection", () => { if (run) run.selectionChanged = true; });
    listen("gizmo", () => { if (run) run.selectionChanged = true; });
    window.addEventListener("keydown", e => {
      if ((!run && !drag && !menu && !hint) || (EXT12.isTypingTarget && EXT12.isTypingTarget(e)) || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key;
      if (key === "Escape") { if (hint) closeHint(); else if (menu) closeMenu(); else if (drag) cancelDrag(); else stop("escape"); }
      else if (!run || run.phase !== "playing") return;
      else if (key === " ") pause();
      else if (key === "ArrowLeft") stepBy(e.shiftKey ? -10 : -1);
      else if (key === "ArrowRight") stepBy(e.shiftKey ? 10 : 1);
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
    }, true);
    if (window.__editor.api) window.__editor.api.chain = API;
    if (!adopted()) redraw();                                       // the cards of the project the tab starts with
  }

  window.MotionEditorChain = { panel: panelHook, rowClass, rowClick, rowDown, badge, api: API, SEAMLESS, DRAWER };
  MotionEditor.register("1.2 chain: the chain drawer above the timeline", init);
})();
