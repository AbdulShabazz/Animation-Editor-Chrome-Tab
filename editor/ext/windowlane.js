/* =====================================================================================
   Motion Editor 1.2: the WINDOWS lane (response windows and their sweet spots)
   -------------------------------------------------------------------------------------
   A clip of the branch library carries a response window for each wrestler: an Anim
   Notify State on the notify track "Windows", limited to one wrestler (char "A" or "B"),
   named BranchWindow_A / BranchWindow_B (tools/branch.mjs). While it is open, that
   wrestler's player (or the NPC) can respond; the game compares the two timed responses.
   The ideal frame of a window may be marked with an instant notify SweetSpot_A /
   SweetSpot_B on the same track.

   This file adds one timeline row per wrestler (label "Wrestler A" with the tag WINDOW,
   under the NOTIFIES rows), drawn in the wrestler's colour:
     - every notify state of track "Windows" with that char is a bar, every instant notify
       of the track with that char is a diamond (the sweet spot);
     - drag a bar to move it (its sweet spots move with it), drag either end to change its
       length, drag a diamond to move the sweet spot; a sweet spot stays on a frame on
       which its window is open (from the first frame of the window to the frame before
       it closes). A sweet spot belongs to the window of the same wrestler that holds it,
       else to the nearest one; one outside every window is drawn with an amber outline;
     - a double-click on an empty part of a row adds a window of 0.35 s (BranchWindow_<id>)
       with a sweet spot in its middle; a double-click on a bar puts the sweet spot of that
       window on that frame (and adds it when the window has none);
     - a click selects (the notify card of tab 7 shows the same selection) and moves the
       playhead to the item; Delete removes the selected item (a window together with its
       sweet spots), Esc clears the selection, Esc during a drag cancels it.
   Every change is one undo step (reason "windows").

   The items stay ordinary notifies of project.notifies, edited through EXT12.notifies
   (editor/ext/notifies.js): the card, the clipboard, the sidecar, the metadata, the FBX
   block and the GLB carry them unchanged. The lane replaces the NOTIFIES row of the track
   "Windows" (the rows() of the notifies lane is wrapped at start-up); that row comes back
   while the track holds a notify that belongs to no wrestler, which the lane cannot show.

   Automation: window.__editor.api.windows (list, add, addSpot, update, remove, select,
   selected, rows) and EXT12.windows.

   This file is loaded before notifies.js (editor-src/patches/23-windowlane.mjs); it reads
   EXT12.notifies at call time and the core through MotionEditor.internals at call time.
   ===================================================================================== */
(() => {
  const core = MotionEditor.internals;
  const { T, Rn, Hi } = core;
  const app = T, LABEL_W = Rn, ROW_H = Hi;
  const live = name => (...a) => core[name](...a);
  const listen = live("Ue"), commit = live("$e"), toast = live("at"), setFrame = live("Gt");

  const TRACK = "Windows", DEFAULT_TRACK = "Notifies", WINDOW_SECONDS = 0.35, COLOR = "#e06c9f", REASON = "windows";
  const GRIP_OUT = 6, GRIP_IN = 4, SPOT_HIT = 6.5;    // px: end grips outside / inside a bar, half width of a sweet spot
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const report = (what, err) => console.error(`Motion Editor windows: ${what}`, err);
  const N = () => EXT12.notifies || null;

  // ---- data ------------------------------------------------------------------------------------
  const project = () => app.project;
  const all = () => (N() ? N().list() : []);
  const byFrame = (a, b) => a.f - b.f || (a.id < b.id ? -1 : 1);
  const onTrack = n => !!n && (n.track || DEFAULT_TRACK) === TRACK;
  const isState = n => n.dur > 0;
  const charIndex = id => project().chars.findIndex(c => c.id === id);
  // A notify the lane shows: on the track "Windows" and limited to a wrestler of the project.
  const isItem = n => onTrack(n) && n.char !== undefined && charIndex(n.char) >= 0;
  const itemsOf = id => all().filter(n => onTrack(n) && n.char === id);
  const windowsOf = id => itemsOf(id).filter(isState).sort(byFrame);
  const spotsOf = id => itemsOf(id).filter(n => !isState(n)).sort(byFrame);
  const byId = id => all().find(n => n.id === id) || null;
  // The last frame on which a window is open: Unreal ends the state at f + dur.
  const lastOpen = w => w.f + Math.max(1, Math.round(w.dur)) - 1;
  const opens = (s, w) => !!w && s.f >= w.f && s.f <= lastOpen(w);
  // The window of a sweet spot: the first window of its wrestler that is open on its frame, else the nearest.
  function ownerOf(s, wins = windowsOf(s.char)) {
    let best = null, d = Infinity;
    for (const w of wins) {
      const dist = s.f < w.f ? w.f - s.f : s.f > lastOpen(w) ? s.f - lastOpen(w) : 0;
      if (dist < d) { d = dist; best = w; }
    }
    return best;
  }
  const spotsIn = w => spotsOf(w.char).filter(s => ownerOf(s) === w);
  const sortAll = () => { all().sort(byFrame); };
  // One undo step for everything the lane changed since the last one.
  function done() { sortAll(); commit(REASON); EXT12.emit("notifies"); }

  // An item as the automation API reports it.
  function entry(n) {
    const e = { id: n.id, kind: isState(n) ? "window" : "spot", char: n.char, ci: charIndex(n.char), name: n.name, f: n.f, dur: n.dur || 0, end: n.f + (n.dur || 0), track: n.track || DEFAULT_TRACK };
    if (!isState(n)) { const w = ownerOf(n); e.window = w ? w.id : null; e.inside = opens(n, w); }
    return e;
  }
  const entries = () => project().chars.flatMap(c => [...windowsOf(c.id), ...spotsOf(c.id)].sort(byFrame)).map(entry);

  // ---- edits (each one undo step) -------------------------------------------------------------------
  const resolveCi = ci => (typeof ci === "string" ? charIndex(ci) : Number.isInteger(ci) ? ci : app.sel.ci);
  // Adds a window of `frames` frames (default 0.35 s) for wrestler ci at `frame`, moved back so that it ends on
  // the last frame at the latest, with a sweet spot in its middle unless spot is false.
  function addWindow(ci, frame = app.frame, frames, { spot = true, select = true } = {}) {
    const p = project(), i = resolveCi(ci), c = p.chars[i];
    if (!c || !N()) return null;
    const want = Number.isFinite(frames) && frames > 0 ? frames : WINDOW_SECONDS * (p.fps || 60);
    const dur = clamp(Math.round(want), 1, Math.max(1, p.length));
    const f = clamp(Math.round(Number.isFinite(frame) ? frame : app.frame), 0, Math.max(0, p.length - dur));
    const w = N().add({ name: `BranchWindow_${c.id}`, f, dur, track: TRACK, char: c.id, color: COLOR, payload: { window: "branch", wrestler: c.id } }, { doCommit: false, select: false });
    if (!w) return null;
    const s = spot ? N().add({ name: `SweetSpot_${c.id}`, f: f + Math.floor(dur / 2), dur: 0, track: TRACK, char: c.id, color: COLOR, payload: { sweetSpot: true, wrestler: c.id } }, { doCommit: false, select: false }) : null;
    done();
    if (select) N().select(w.id);
    toast(`${w.name} added: frames ${w.f}–${w.f + w.dur}${s ? `, sweet spot on frame ${s.f}` : ""}`);
    return { window: w, spot: s };
  }
  // Puts the sweet spot of window w on `frame` (inside the window); adds one when w has none.
  function placeSpot(w, frame, { select = true } = {}) {
    if (!w || !isState(w) || !N()) return null;
    const f = clamp(Math.round(frame), w.f, lastOpen(w));
    let s = spotsIn(w)[0] || null;
    if (s && s.f === f) { if (select) N().select(s.id); return s; }
    if (s) s.f = f;
    else s = N().add({ name: `SweetSpot_${w.char}`, f, dur: 0, track: TRACK, char: w.char, color: w.color || COLOR, payload: { sweetSpot: true, wrestler: w.char } }, { doCommit: false, select: false });
    if (!s) return null;
    done();
    if (select) N().select(s.id);
    return s;
  }
  // Sets the frame and length of a window (its sweet spots move by the same frames when it moves and stay inside
  // it), or the frame of a sweet spot (kept inside its window). Returns the item or null.
  function updateItem(id, { f, dur } = {}) {
    const n = byId(id), p = project();
    if (!n || !isItem(n)) return null;
    if (isState(n)) {
      const spots = spotsIn(n).map(s => [s, s.f]), f0 = n.f;
      const d = clamp(Math.round(Number.isFinite(dur) && dur > 0 ? dur : n.dur), 1, Math.max(1, p.length));
      const g = clamp(Math.round(Number.isFinite(f) ? f : n.f), 0, Math.max(0, p.length - d));
      n.f = g; n.dur = d;
      for (const [s, sf] of spots) s.f = clamp(sf + (g - f0), g, lastOpen(n));
    } else {
      const w = ownerOf(n);
      n.f = w ? clamp(Math.round(Number.isFinite(f) ? f : n.f), w.f, lastOpen(w)) : clamp(Math.round(Number.isFinite(f) ? f : n.f), 0, p.length);
    }
    done();
    return n;
  }
  // Removes an item; a window takes its sweet spots with it.
  function removeItem(id) {
    const n = byId(id);
    if (!n || !isItem(n) || !N()) return false;
    const spots = isState(n) ? spotsIn(n) : [];
    for (const s of spots) N().remove(s.id, { doCommit: false });
    N().remove(n.id, { doCommit: false });
    done();
    toast(`${n.name} deleted${spots.length ? ` with ${spots.length === 1 ? "its sweet spot" : plural(spots.length, "sweet spot")}` : ""}`);
    return true;
  }
  const selectedId = () => (drag ? drag.id : N() ? N().selected : null);
  function select(id) {
    if (!N()) return false;
    const n = id ? byId(id) : null;
    N().select(n && isItem(n) ? n.id : null);
    return !!(n && isItem(n));
  }

  // ---- the lane ---------------------------------------------------------------------------------------
  let drag = null;          // { id, part: "body" | "start" | "end" | "spot", f0, dur0, x0, lo, hi, spots: [[n, f0]], moved, project }
  let focus = false;        // the last press on the timeline took an item of this lane
  const redraw = () => EXT12.timelineLanes.redraw();
  const FONT = "600 10.5px Inter, system-ui, sans-serif";
  // "#rgb" / "#rrggbb" with an alpha
  function rgba(hex, a) {
    let h = String(hex || "").replace("#", "");
    if (h.length === 3) h = h.split("").map(ch => ch + ch).join("");
    if (!/^[0-9a-f]{6}$/i.test(h)) return `rgba(160,160,160,${a})`;
    return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
  }
  const short = (g, text, room) => {
    if (room < 14) return "";
    if (g.measureText(text).width <= room) return text;
    let s = text;
    while (s.length > 1 && g.measureText(s + "…").width > room) s = s.slice(0, -1);
    return s.length > 1 ? s + "…" : "";
  };
  // The rows are shown while the project has a notify on the track "Windows" and on the Markers & Notifies tab.
  const hasTrack = () => all().some(onTrack);
  const shown = () => !!N() && !!project() && (hasTrack() || app.tab === "markers");

  // The item under the pointer. A sweet spot lies on top of its bar, except just outside the ends of a bar,
  // where the grips of the bar are.
  function hitItem(h) {
    const c = project().chars[h.row.ci];
    if (!c) return null;
    const tl = h.tl, x = h.x;
    let win = null;
    const wins = windowsOf(c.id);
    for (let i = wins.length - 1; i >= 0 && !win; i--) {
      const w = wins[i], x0 = tl.x(w.f), x1 = tl.x(w.f + w.dur), mid = (x0 + x1) / 2;
      if (x < x0 - GRIP_OUT || x > x1 + GRIP_OUT) continue;
      const narrow = x1 - x0 < 2 * GRIP_IN + 4;
      const part = x > x1 || (!narrow && x >= x1 - GRIP_IN && x > mid) ? "end" : x < x0 || (!narrow && x <= x0 + GRIP_IN) ? "start" : "body";
      win = { n: w, part, outside: x < x0 || x > x1 };
    }
    let spot = null, d = SPOT_HIT;
    for (const s of spotsOf(c.id)) { const dx = Math.abs(tl.x(s.f) - x); if (dx <= d) { d = dx; spot = s; } }
    if (spot && !(win && win.outside)) return { n: spot, part: "spot" };
    return win;
  }

  // `spotXs`: x of the sweet spots of the window; the name goes into the widest part of the bar that no sweet
  // spot covers (the first one on a tie).
  function drawWindow(g, n, geom, color, sel, spotXs = []) {
    const x0 = geom.x(n.f), x1 = geom.x(n.f + n.dur), w = Math.max(3, x1 - x0), mid = geom.mid;
    g.fillStyle = rgba(color, sel ? .62 : .36); g.fillRect(x0, mid - 7, w, 14);
    g.strokeStyle = sel ? "#ffffff" : color; g.lineWidth = sel ? 1.5 : 1; g.strokeRect(x0 + .5, mid - 6.5, w - 1, 13);
    g.fillStyle = sel ? "#ffffff" : color;                                 // the two grips
    g.fillRect(x0, mid - 7, 3, 14); g.fillRect(x0 + w - 3, mid - 7, 3, 14);
    g.font = FONT; g.textBaseline = "middle";
    const gaps = [];
    let a = x0 + 7;
    for (const sx of spotXs.slice().sort((p, q) => p - q)) { gaps.push([a, sx - 9]); a = Math.max(a, sx + 9); }
    gaps.push([a, x0 + w - 7]);
    const [tx, te] = gaps.reduce((m, gp) => (gp[1] - gp[0] > m[1] - m[0] ? gp : m));
    const range = `${n.f}–${n.f + n.dur}`, room = te - tx, name = short(g, n.name, room);
    if (name) {
      g.fillStyle = "#f3f5f8"; g.fillText(name, tx, mid + .5);
      const nw = g.measureText(name + "  ").width;
      if (name === n.name && nw + g.measureText(range).width <= room) { g.fillStyle = "rgba(243,245,248,.62)"; g.fillText(range, tx + nw, mid + .5); }
    }
  }
  function drawSpot(g, s, geom, color, sel, inside) {
    const x = geom.x(s.f), mid = geom.mid, r = 6;
    g.beginPath(); g.moveTo(x, mid - r); g.lineTo(x + r, mid); g.lineTo(x, mid + r); g.lineTo(x - r, mid); g.closePath();
    g.fillStyle = sel ? "#ffffff" : "#f3f5f8"; g.fill();
    g.strokeStyle = sel ? "#22d3ee" : inside ? color : "#fbbf24"; g.lineWidth = 2;
    if (!inside && !sel) g.setLineDash([2, 1.5]);
    g.stroke(); g.setLineDash([]);
    if (drag && drag.id === s.id) {                                        // the frame while it is dragged
      g.font = FONT; g.textBaseline = "middle"; g.fillStyle = "#f3f5f8"; g.fillText(`f ${s.f}`, x + r + 4, mid + .5);
    }
  }

  const lane = {
    id: "windows", order: -19,                 // under the NOTIFIES rows (order -20), above the wrestlers
    rows() {
      if (!shown()) return [];
      return project().chars.map((c, ci) => ({ at: "top", key: `windows:${c.id}`, label: c.name, ci, char: c.id }));
    },
    draw(g, row, geom) {
      const c = project().chars[row.ci];
      if (!c) return;
      const color = c.color || "#a0a0a0", sel = selectedId();
      g.fillStyle = rgba(color, .07); g.fillRect(geom.left, geom.y, geom.right - geom.left, geom.h);
      const wins = windowsOf(c.id), spots = spotsOf(c.id);
      const owner = new Map(spots.map(s => [s, ownerOf(s, wins)]));
      for (const w of wins) drawWindow(g, w, geom, color, w.id === sel, spots.filter(s => owner.get(s) === w).map(s => geom.x(s.f)));
      for (const s of spots) drawSpot(g, s, geom, color, s.id === sel, opens(s, owner.get(s)));
      if (!wins.length && !spots.length) {
        g.font = "11px Inter, system-ui, sans-serif"; g.textBaseline = "middle"; g.fillStyle = "#6b7582";
        g.fillText(`No response window of ${c.name} · double-click to add one`, geom.left + 18, geom.mid + 1);
      }
    },
    drawLabel(g, row, geom) {
      const c = project().chars[row.ci];
      if (!c) return;
      const color = c.color || "#a0a0a0", mid = geom.mid;
      g.fillStyle = "#1a1e25"; g.fillRect(0, geom.y, LABEL_W, geom.h);
      g.fillStyle = rgba(color, .45); g.fillRect(41, mid - 4.5, 15, 9);        // a small window bar
      g.fillStyle = color; g.fillRect(41, mid - 4.5, 3, 9); g.fillRect(53, mid - 4.5, 3, 9);
      g.font = "12px Inter, system-ui, sans-serif"; g.textBaseline = "middle"; g.fillStyle = "#dfe5ec";
      g.fillText(short(g, c.name, 90), 62, mid + 1);
      g.font = "10px Inter, system-ui, sans-serif"; g.fillStyle = "#7d8794";
      const tag = "WINDOW"; g.fillText(tag, LABEL_W - g.measureText(tag).width - 8, mid + 1);
    },
    cursor(e, h) {
      if (h.inLabel) return null;
      const hit = hitItem(h);
      return !hit ? null : hit.part === "start" || hit.part === "end" ? "ew-resize" : hit.part === "spot" ? "pointer" : "grab";
    },
    down(e, h) {
      if (e.button !== 0 || !N()) return false;
      const hit = h.inLabel ? null : hitItem(h);
      focus = !!hit;
      if (!hit) {                                                             // the base timeline scrubs
        const s = N().selected;
        if (s && !h.inLabel && isItem(byId(s))) N().select(null);
        return false;
      }
      const n = hit.n, p = project();
      drag = { id: n.id, part: hit.part, f0: n.f, dur0: n.dur || 0, x0: h.x, moved: false, spots: [], project: p };
      if (hit.part === "spot") {
        const w = ownerOf(n);
        drag.lo = w ? w.f : 0; drag.hi = w ? lastOpen(w) : p.length;
      } else drag.spots = spotsIn(n).map(s => [s, s.f]);
      redraw();
      return true;
    },
    move(e, h) {
      const d = drag, n = d && byId(d.id);
      if (!n) return;
      const df = Math.round((h.x - d.x0) / h.tl.ppf), L = project().length;
      if (d.part === "spot") n.f = clamp(d.f0 + df, d.lo, d.hi);
      else {
        let f = d.f0, dur = d.dur0;
        if (d.part === "body") f = clamp(d.f0 + df, 0, Math.max(0, L - d.dur0));
        else if (d.part === "start") { const end = d.f0 + d.dur0; f = clamp(d.f0 + df, 0, end - 1); dur = end - f; }
        else dur = clamp(d.dur0 + df, 1, Math.max(1, L - d.f0));
        n.f = f; n.dur = dur;
        for (const [s, sf] of d.spots) s.f = clamp(sf + (d.part === "body" ? f - d.f0 : 0), f, lastOpen(n));
      }
      d.moved = n.f !== d.f0 || (n.dur || 0) !== d.dur0 || d.spots.some(([s, sf]) => s.f !== sf);
      redraw();
    },
    up() {
      const d = drag;
      drag = null;
      if (!d || !byId(d.id)) { redraw(); return; }
      if (d.moved) done();                                                   // one undo step per drag
      else setFrame(d.part === "end" ? d.f0 + d.dur0 : d.f0);
      select(d.id);
    },
    cancel() {
      const d = drag, n = d && byId(d.id);
      drag = null;
      if (n) { n.f = d.f0; if (d.part !== "spot") n.dur = d.dur0; for (const [s, sf] of d.spots) s.f = sf; }   // the list order never changed
      redraw();
    },
    dblclick(e, h) {
      if (h.inLabel || !N()) return false;
      const hit = hitItem(h), frame = clamp(h.frame, 0, project().length);
      if (!hit) { if (addWindow(h.row.ci, frame)) focus = true; }
      else if (isState(hit.n)) { if (placeSpot(hit.n, frame)) focus = true; }
      return true;
    },
  };
  EXT12.timelineLanes.add(lane);

  // ---- keyboard ----------------------------------------------------------------------------------------
  // With the WINDOWS rows in focus (the last press on the timeline took one of their items): Delete or
  // Backspace removes the selected item, Esc clears the selection. Registered on window in the capture phase
  // before the key handler of notifies.js; Esc during a drag is taken earlier by the lanes of core-1.2.js.
  function onKey(e) {
    if (!focus || EXT12.isTypingTarget(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const id = N() && N().selected, n = id && byId(id);
    if (!n || !isItem(n)) return;
    if ((e.key === "Delete" || e.key === "Backspace") && !app.selKeys.length) {
      e.preventDefault(); e.stopImmediatePropagation();                     // the base would delete the selected keys
      if (!e.repeat) removeItem(n.id);
    } else if (e.key === "Escape") select(null);
  }

  // ---- start-up -------------------------------------------------------------------------------------------
  function init() {
    if (!N()) { report("EXT12.notifies is missing (editor/ext/notifies.js); the WINDOWS lane is off", new Error("no notifies")); return; }
    // The lane replaces the NOTIFIES row of the track "Windows" while it can show every notify of that track.
    const notifiesLane = EXT12.timelineLanes.get("notifies");
    if (notifiesLane && !notifiesLane.windowsLane) {
      const rows0 = notifiesLane.rows;
      notifiesLane.rows = function (tl) {
        const rows = rows0.call(this, tl) || [];
        const covered = shown() && all().filter(onTrack).every(isItem);
        return covered ? rows.filter(r => r.track !== TRACK) : rows;
      };
      notifiesLane.windowsLane = true;
    }
    window.addEventListener("keydown", onKey, true);
    // Any press outside the WINDOWS rows ends their keyboard focus (the lane sets it again on its own rows).
    window.addEventListener("pointerdown", () => { focus = false; }, true);
    // A drag ends without a change when the project is replaced under it (undo, redo, another clip) or its item
    // leaves; the rest of the gesture then does nothing.
    listen("project", () => { if (drag && (app.project !== drag.project || !byId(drag.id))) { drag = null; redraw(); } });

    const api = window.__editor.api;
    api.windows = {
      list: () => entries(),
      add: (ci, frame, frames, opts) => { const r = addWindow(ci, frame, frames, opts); return r ? { window: entry(r.window), spot: r.spot ? entry(r.spot) : null } : null; },
      addSpot: (windowId, frame) => { const w = byId(windowId); const s = w && isItem(w) ? placeSpot(w, Number.isFinite(frame) ? frame : app.frame) : null; return s ? entry(s) : null; },
      update: (id, fields) => { const n = updateItem(id, fields || {}); return n ? entry(n) : null; },
      remove: id => removeItem(id),
      select: id => select(id),
      selected: () => { const id = N().selected, n = id && byId(id); return n && isItem(n) ? n.id : null; },
      // The rows on screen: index in the timeline rows, top and middle in canvas pixels.
      rows: () => {
        const tl = window.__editor.tl;
        tl.buildRows();
        return tl.rows.map((r, i) => (r.lane === lane ? { ci: r.ci, char: r.char, label: r.label, index: i, y: tl.rowY(i), mid: tl.rowY(i) + ROW_H / 2 } : null)).filter(Boolean);
      },
    };
    redraw();
  }

  EXT12.windows = {
    TRACK, WINDOW_SECONDS, lane,
    list: entries, add: addWindow, placeSpot, update: updateItem, remove: removeItem, select, ownerOf, lastOpen,
    get focus() { return focus; },
  };

  MotionEditor.register("1.2 windows: response windows and sweet spots on the timeline", init);
})();
