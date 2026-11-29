/* =====================================================================================
   Motion Editor 1.2: clip timing (frame rate, frames and duration)
   -------------------------------------------------------------------------------------
   The Timing control of the timeline bar replaces the frame-rate select and the Length
   field of the base build. Closed, it shows "30 fps · 61 frames · 2.000 s"; open, it
   is a small panel with three linked fields (duration = (frames - 1) / fps), the frame-
   rate presets and two explicit choices instead of the confirm() of the base build:

     frame rate change      Keep duration (rescale key times)      every frame f -> f * new / old
                            Keep frame numbers                      nothing moves
     frames or duration     Extend or cut the timeline              nothing moves
                            Retime motion to fit                    every frame f -> f * newLast / oldLast

   Both changes together are one linear map f -> round(f * m) of every time-bearing item:
   the keys of every channel of both wrestlers (stock controls, fk.*, ikfk.*), contacts
   (start, end, blendIn, blendOut), markers and branch boundaries (the phases follow from
   them), the channels of tracks (track.weight included), notifies (frame and duration,
   with the state rule of editor/ext/notifies.js) and driver groups (prim.* keys and their
   frame ranges). Every Apply is one undo step with the reason "timing".

   Rounding can put two keys of a channel on one frame. One key per frame is kept: the
   first or the last key of the channel, then a key on a branch boundary, then the key
   nearest to its exact time (on a tie the later key). The count is reported.

   Shortening without "Retime" keeps what lies after the new last frame, as the Length
   field of the base build did: it is not played, it returns when the clip is lengthened,
   and a message counts it. motion_metadata.json leaves out markers and contacts that lie
   after the exported clip and limits those that end after it (phases follow the markers).

   Also here: the export line of Bake & Export (frame count, duration and rate of the
   export), the duration of motion_metadata.json ((frameCount - 1) / fps, the length of
   the exported curves), exact FBX key times (EXT12.timing.ktime, called by the patched
   FBX writer) and the automation calls api.timing(), api.setTiming() and
   api.setFps(fps, { rescale: true }).

   Core patches: editor-src/patches/60-timing.mjs.
   ===================================================================================== */
(() => {
  const core = MotionEditor.internals, X = EXT12;
  const app = core.T;
  const live = name => (...a) => core[name](...a);
  const commit = live("$e"), toast = live("at"), el = live("I"), listen = live("Ue"), emitCore = live("Ze");
  const finite = Number.isFinite;
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const report = (what, err) => console.error(`Motion Editor 1.2 timing: ${what}`, err);

  const KT = 46186158000;                          // FBX KTime ticks per second
  const FPS_MIN = 1, FPS_MAX = 240, FRAMES_MIN = 2, LAST_MAX = 100000;    // LAST_MAX: the limit of the old Length field
  const PRESETS = [24, 25, 30, 48, 50, 60, 120];
  const BEFORE = "Before a timing change";         // label of the recovery snapshot (editor/ext/history.js)

  // ---- numbers and words ------------------------------------------------------------------------
  const fpsText = v => (Number.isInteger(v) ? String(v) : String(+(+v).toFixed(3)));
  const sec = v => (+v).toFixed(3);
  const factor = v => String(+(+v).toFixed(4));
  const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
  const list = parts => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`);
  const groupsOf = p => (isObj(p.drivers) && Array.isArray(p.drivers.groups) ? p.drivers.groups : []);

  // The clip timing of a project. project.length is the last frame index.
  function timingOf(p = app.project) {
    return { fps: p.fps, frames: p.length + 1, lastFrame: p.length, duration: p.length / p.fps };
  }

  // FBX key time of frame b at t frames per second, rounded half up from the exact value b * KT / t.
  // BigInt arithmetic is exact for every rate with at most three decimals (the editor's rates are whole
  // numbers, halved when every second frame is exported); other rates use floating point. A string, so
  // that a value above 2^53 keeps every digit.
  function ktime(b, t) {
    const d = Math.round(t * 1000);
    if (Number.isInteger(b) && b >= 0 && d > 0 && Math.abs(t * 1000 - d) < 1e-6) {
      const num = BigInt(b) * BigInt(KT) * 1000n, den = BigInt(d);
      return String((2n * num + den) / (2n * den));
    }
    return String(Math.round(b * KT / t));
  }

  // ---- the plan of a change --------------------------------------------------------------------------
  // req: { fps?, frames?, duration?, keep: "duration" | "frames", fit: "extend" | "retime" } on project p.
  // The frame-rate change comes first: with keep "duration" the last frame becomes round(L0 * fps1 / fps0)
  // (L1), with "frames" it stays. frames or duration then set the last frame L2 (a duration snaps to the
  // nearest whole frame); without them L2 = L1. The keys move by one factor m:
  //   retime (fit "retime" and L2 != L1)   m = L2 / L0, so frame 0 stays and the old last frame lands on L2
  //   otherwise                            m = fps1 / fps0 with keep "duration", else 1
  const fail = error => ({ ok: false, error });
  const validFps = v => Number.isInteger(v) && v >= FPS_MIN && v <= FPS_MAX;
  function plan(req = {}, p = app.project) {
    if (!isObj(req)) return fail("setTiming expects an object { fps, frames, duration, keep, fit }.");
    const keep = req.keep === undefined || req.keep === null ? "duration" : req.keep;
    const fit = req.fit === undefined || req.fit === null ? "extend" : req.fit;
    if (keep !== "duration" && keep !== "frames") return fail(`keep must be "duration" or "frames", not ${JSON.stringify(keep)}.`);
    if (fit !== "extend" && fit !== "retime") return fail(`fit must be "extend" or "retime", not ${JSON.stringify(fit)}.`);
    const fps0 = p.fps, L0 = p.length, given = v => v !== undefined && v !== null && v !== "";
    let fps1 = fps0;
    if (given(req.fps)) {
      fps1 = +req.fps;
      // A rate the project already has is accepted as it is (a file may hold 29.97).
      if (fps1 !== fps0 && !validFps(fps1)) return fail(`The frame rate must be a whole number from ${FPS_MIN} to ${FPS_MAX} fps.`);
    }
    const rescale = fps1 !== fps0 && keep === "duration";
    const k = rescale ? fps1 / fps0 : 1;
    const L1 = rescale ? Math.max(1, Math.round(L0 * k)) : L0;
    let L2 = L1, held = null, snapped = false, requested = null;
    if (given(req.frames)) {
      const n = +req.frames;
      if (!Number.isInteger(n) || n < FRAMES_MIN || n > LAST_MAX + 1) return fail(`Frames must be a whole number from ${FRAMES_MIN} to ${LAST_MAX + 1}.`);
      L2 = n - 1; held = "frames";
    }
    if (given(req.duration)) {
      const d = +req.duration;
      if (!finite(d) || d <= 0) return fail("The duration must be a positive number of seconds.");
      const last = Math.round(d * fps1);
      if (last < 1) return fail(`The duration is shorter than one frame at ${fpsText(fps1)} fps (${sec(1 / fps1)} s); a clip has at least ${FRAMES_MIN} frames.`);
      if (last > LAST_MAX) return fail(`The duration is longer than ${LAST_MAX + 1} frames at ${fpsText(fps1)} fps.`);
      if (held === "frames" && last !== L2) return fail(`frames (${L2 + 1}) and duration (${d} s = ${last + 1} frames at ${fpsText(fps1)} fps) disagree; give one of them.`);
      L2 = last; held = held || "duration"; requested = d;
      snapped = Math.abs(last / fps1 - d) > 1e-9;
    }
    const retime = fit === "retime" && L2 !== L1;
    const m = retime ? L2 / L0 : k;
    return { ok: true, fps0, fps1, L0, L1, L2, k, m, keep, fit, rescale, retime, held, snapped, requested, changed: fps1 !== fps0 || L2 !== L0 };
  }

  // ---- moving every time-bearing item ------------------------------------------------------------------
  // Keys of one channel to round(f * m). Of keys that land on one frame one is kept: the first or the last
  // key of the channel, then a key on a branch boundary (`boundary`, frames before the change), then the key
  // nearest to its exact time; on a tie the later key. Returns the number of keys dropped.
  function retimeKeys(ch, m, boundary) {
    if (!isObj(ch) || !Array.isArray(ch.keys) || !ch.keys.length) return 0;
    const keys = ch.keys.slice().sort((a, b) => a.f - b.f), n = keys.length, at = new Map();
    keys.forEach((key, i) => {
      const x = key.f * m, f = Math.round(x);
      const c = { key, f, rank: i === 0 || i === n - 1 ? 2 : boundary.has(key.f) ? 1 : 0, d: Math.abs(x - f) };
      const o = at.get(f);
      if (!o || c.rank > o.rank || (c.rank === o.rank && c.d <= o.d + 1e-9)) at.set(f, c);
    });
    const kept = [...at.values()].sort((a, b) => a.f - b.f);
    for (const c of kept) c.key.f = c.f;
    ch.keys = kept.map(c => c.key);
    return n - kept.length;
  }
  // A frame range [a, b] of a driver group holds the frames a..b, that is the time from a to b + 1. Both
  // ends are mapped as times, so ranges that meet stay meeting (the ranges Insert gives to the groups of
  // the timeline and of an inserted clip divide the frames between them). A range keeps at least one frame,
  // and an end on or after the old last frame maps like that frame.
  function retimeRanges(frames, m, L0) {
    if (!Array.isArray(frames)) return frames;
    const out = frames.map(([a, b]) => {
      const a1 = Math.round(a * m);
      if (b === null) return [a1, null];
      return [a1, Math.max(a1, b >= L0 ? Math.round(b * m) : Math.round((b + 1) * m) - 1)];
    });
    return X.cleanRanges(out) || [];
  }

  // Applies plan P to project p (in place). Returns { merged, mergedIn, outside }.
  function remap(p, P) {
    const m = P.m, merged = { base: 0, tracks: 0, drivers: 0 };
    if (m !== 1) {
      const frame = f => Math.round(f * m);
      const boundary = new Set((p.markers || []).filter(x => isObj(x) && x.kind === "branch").map(x => x.f));
      const channels = (map, where) => { for (const id of Object.keys(map || {})) merged[where] += retimeKeys(map[id], m, boundary); };
      for (const c of p.chars || []) channels(c.channels, "base");
      for (const t of p.tracks || []) channels(t.channels, "tracks");
      for (const g of groupsOf(p)) {
        channels(g.channels, "drivers");
        if (Array.isArray(g.frames)) g.frames = retimeRanges(g.frames, m, P.L0);
      }
      for (const c of p.contacts || []) {
        c.start = frame(c.start); c.end = Math.max(c.start, frame(c.end));
        c.blendIn = frame(c.blendIn || 0); c.blendOut = frame(c.blendOut || 0);
      }
      for (const x of p.markers || []) x.f = frame(x.f);
      if (Array.isArray(p.markers)) p.markers.sort((a, b) => a.f - b.f);
      // Notifies: the rule of the frame-rate rescale (EXT12.scaleTime, wrapped by editor/ext/notifies.js):
      // frame and duration scale, a state stays a state of at least one frame, and a state that ended inside
      // the clip still ends inside it. Only the notifies are handed over; everything else is done above.
      if (Array.isArray(p.notifies) && p.notifies.length) X.scaleTime({ notifies: p.notifies, length: P.L0, tracks: [], drivers: { groups: [] } }, m);
    }
    p.fps = P.fps1;
    p.length = P.L2;
    return { merged: merged.base + merged.tracks + merged.drivers, mergedIn: merged, outside: outside(p, P.L2) };
  }

  // What lies after the last frame L: keys of every layer, contacts and notifies that end after it, markers.
  function outside(p, L = p.length) {
    let keys = 0;
    const scan = map => { for (const id of Object.keys(map || {})) for (const k of (map[id] && map[id].keys) || []) if (k.f > L) keys++; };
    for (const c of p.chars || []) scan(c.channels);
    for (const t of p.tracks || []) scan(t.channels);
    for (const g of groupsOf(p)) scan(g.channels);
    const contacts = (p.contacts || []).filter(c => isObj(c) && c.end > L).length;
    const notifies = (p.notifies || []).filter(n => isObj(n) && n.f + (n.dur || 0) > L).length;
    const markers = (p.markers || []).filter(x => isObj(x) && x.f > L).length;
    return { keys, contacts, notifies, markers, total: keys + contacts + notifies + markers };
  }
  const outsideText = o => list([o.keys && plural(o.keys, "key"), o.contacts && plural(o.contacts, "contact"), o.notifies && plural(o.notifies, "notify", "notifies"), o.markers && plural(o.markers, "marker")].filter(Boolean));

  // The effect of plan P in words: [what, consequences], each a list of sentences.
  function effect(P, stats) {
    const what = [], more = [];
    if (P.fps1 !== P.fps0) {
      if (P.rescale) what.push(`${fpsText(P.fps0)} → ${fpsText(P.fps1)} fps: key times ×${factor(P.k)}, the motion keeps its duration.`);
      else {
        const r = P.fps1 / P.fps0;
        what.push(`${fpsText(P.fps0)} → ${fpsText(P.fps1)} fps: keys stay on their frames, the motion plays ${r > 1 ? `${factor(r)}× faster` : `${factor(1 / r)}× slower`}.`);
      }
    }
    if (P.L2 !== P.L1) {
      if (P.retime) what.push(`Retimed ×${factor(P.m)}: the motion ends on frame ${P.L2}.`);
      else if (P.L2 > P.L1) what.push(`Extended to frame ${P.L2}; keys stay in place.`);
      else what.push(`Cut after frame ${P.L2}; keys stay in place.`);
    }
    if (P.snapped) more.push(`The duration ${P.requested} s snaps to the nearest frame: ${sec(P.L2 / P.fps1)} s.`);
    if (stats && stats.merged) more.push(`${plural(stats.merged, "key")} merged: rounding put ${stats.merged === 1 ? "it" : "them"} on the frame of another key of the channel.`);
    if (stats && stats.outside.total) more.push(`After frame ${P.L2}, kept but not played: ${outsideText(stats.outside)}. Lengthen the clip to bring ${stats.outside.total === 1 ? "it" : "them"} back.`);
    return { what, more };
  }
  // The result of plan P on a copy of the project (the panel shows it before Apply).
  function preview(P, p = app.project) {
    const copy = JSON.parse(JSON.stringify(p));
    return remap(copy, P);
  }

  // ---- apply -----------------------------------------------------------------------------------------
  // Applies req to the timeline as one undo step (reason "timing"). Returns
  //   { ok: true, fps, frames, lastFrame, duration, merged, scale, snapped, changed, outside }
  //   { ok: false, error }
  function apply(req) {
    const P = plan(req);
    if (!P.ok) return P;
    const result = extra => ({ ok: true, ...timingOf(), ...extra });
    if (!P.changed) return result({ merged: 0, scale: 1, snapped: P.snapped, changed: false, outside: outside(app.project) });
    const p = app.project, f0 = app.frame;
    const stats = remap(p, P);
    // The playhead keeps its time where the keys move, and stays on the clip.
    app.frame = Math.max(0, Math.min(p.length, Math.round(f0 * P.m)));
    if (P.m !== 1) {
      // Selections hold frames that moved: the timeline selection (base keys, track keys, notify) is dropped,
      // and the frame range of the Tracks tab follows the keys.
      let range = null;
      try { range = window.__editor.api.tracks && window.__editor.api.tracks.selection(); } catch (err) { range = null; }
      X.claimSelection(null);
      if (range && (range.from !== null || range.to !== null)) {
        const f = v => (v === null || v === undefined ? v : Math.max(0, Math.min(p.length, Math.round(v * P.m))));
        try { window.__editor.api.tracks.select({ from: f(range.from), to: f(range.to), cursor: f(range.cursor) }); } catch (err) { report("the frame range of the Tracks tab could not follow", err); }
      }
      app.issues = [];                 // validation marks of the old frames; the bake is stale anyway
      emitCore("issues");
    }
    commit("timing");
    emitCore("frame");
    const t = timingOf(), e = effect(P, stats);
    toast([`Timing: ${fpsText(t.fps)} fps · ${t.frames} frames · ${sec(t.duration)} s.`, ...e.what, ...e.more].join(" "), stats.merged || stats.outside.total || P.snapped ? "warn" : "");
    return result({ merged: stats.merged, scale: P.m, snapped: P.snapped, changed: true, outside: stats.outside });
  }

  // ---- the control of the timeline bar --------------------------------------------------------------
  const CSS = `
.transport .tm-btn { display: inline-flex; align-items: center; gap: 4px; height: 26px; max-width: 186px; padding: 0 6px 0 7px; border-radius: 5px;
  border: 1px solid var(--line2); background: #12151a; color: var(--text); font: 500 11.5px Inter, "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  white-space: nowrap; overflow: hidden; cursor: pointer; }
.transport .tm-btn:hover, .transport .tm-btn.on { border-color: var(--accent2); }
.transport .tm-btn .tm-sum { overflow: hidden; text-overflow: ellipsis; }
.transport .tm-btn .tm-caret { color: var(--mute); font-size: 9px; flex: none; }
.tm-pop { position: fixed; left: 0; top: 0; z-index: 45; width: 404px; max-width: calc(100vw - 16px); display: none; flex-direction: column; gap: 8px; padding: 9px 12px 12px;
  background: var(--panel); border: 1px solid var(--line2); border-radius: 8px; box-shadow: 0 14px 40px rgba(0, 0, 0, .55); outline: none; }
.tm-pop.open { display: flex; }
.tm-pop .tm-head { display: flex; align-items: center; gap: 8px; }
.tm-pop .tm-head b { font-weight: 600; }
.tm-pop .tm-head .grow { flex: 1 1 auto; }
.tm-pop .clip-x { font-size: 19px; line-height: 1; padding: 0 4px; }
.tm-pop .tm-grid { display: grid; grid-template-columns: 74px minmax(0, 1fr); gap: 6px 8px; align-items: center; }
.tm-pop .tm-grid > label { color: var(--dim); }
.tm-pop .tm-field { display: flex; align-items: center; gap: 6px; min-width: 0; }
.tm-pop .tm-in { width: 66px; height: 24px; flex: none; background: #12151a; border: 1px solid var(--line2); border-radius: 4px; color: var(--text); padding: 0 6px;
  font: inherit; text-align: right; font-variant-numeric: tabular-nums; user-select: text; -webkit-user-select: text; }
.tm-pop .tm-in:focus { outline: none; border-color: var(--accent2); }
.tm-pop .tm-in.bad { border-color: var(--bad); }
.tm-pop .tm-unit { color: var(--mute); font-size: 12px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.tm-pop .tm-snap { color: var(--warn); font-size: 12px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.tm-pop .tm-presets { display: flex; gap: 4px; }
.tm-pop .tm-presets .btn { height: 22px; min-width: 0; flex: 1 1 0; padding: 0 4px; font-size: 11.5px; }
.tm-pop .tm-presets .btn.on { color: var(--accent); background: #16303a; border-color: #1f5563; }
.tm-pop .tm-choice { border: 1px solid var(--line); border-radius: 6px; margin: 0; padding: 3px 9px 7px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.tm-pop .tm-choice legend { padding: 0 4px; color: var(--dim); font-size: 11.5px; }
.tm-pop .tm-choice label { display: flex; align-items: center; gap: 7px; cursor: pointer; line-height: 1.3; }
.tm-pop .tm-choice input { margin: 0; accent-color: var(--accent2); flex: none; }
.tm-pop .tm-choice.off { opacity: .45; }
.tm-pop .tm-choice.off label { cursor: default; }
.tm-pop .tm-result { font-size: 12px; line-height: 1.45; color: #c9d1db; min-height: 34px; user-select: text; -webkit-user-select: text; }
.tm-pop .tm-result .warn { color: var(--warn); }
.tm-pop .tm-result .err { color: var(--bad); }
.tm-pop .tm-result .dim { color: var(--dim); }
.tm-pop .tm-foot { display: flex; gap: 8px; justify-content: flex-end; }
.tm-pop .tm-foot .btn { min-width: 76px; }
.tm-pop .tm-foot .btn:disabled { opacity: .4; cursor: default; }
.p-bake .tm-export.warn { color: var(--warn); }
`;
  let styled = false;
  const style = () => { if (!styled) { document.head.append(el("style", null, CSS)); styled = true; } };

  // The closed state. Its width is held under the two controls it replaces (the frame-rate select, 79 px,
  // the label "Length", 43 px, and its field, 66 px, at the default font): a summary whose text is wider
  // than BUDGET says "f" for frames, and the button never grows past 186 px.
  const BUDGET = 157.5;                            // text width in px at 11.5 px Inter (28 px of padding and caret)
  let button = null, summary = null, measure = null;
  function summaryText() {
    const t = timingOf(), full = `${fpsText(t.fps)} fps · ${t.frames} frames · ${sec(t.duration)} s`;
    if (!measure) { measure = document.createElement("canvas").getContext("2d"); }
    measure.font = `500 11.5px ${getComputedStyle(document.documentElement).fontFamily || "Inter, sans-serif"}`;
    return measure.measureText(full).width <= BUDGET ? full : `${fpsText(t.fps)} fps · ${t.frames} f · ${sec(t.duration)} s`;
  }
  function refreshButton() {
    if (!button || !app.project) return;
    const text = summaryText();
    if (summary.textContent !== text) summary.textContent = text;
    const t = timingOf();
    button.title = `Clip timing: ${fpsText(t.fps)} frames per second, ${t.frames} frames (0–${t.lastFrame}), ${sec(t.duration)} s. Click to change the frame rate, the number of frames or the duration.`;
  }
  // Called by the patched timeline bar of the core (editor-src/patches/60-timing.mjs) in place of the
  // frame-rate select. The bar calls set() on every update.
  function control() {
    style();
    summary = el("span.tm-sum");
    button = el("button.tm-btn", { type: "button", onclick: () => toggle() }, summary, el("span.tm-caret", null, "▼"));
    button.setAttribute("aria-haspopup", "dialog");
    button.set = () => refreshButton();
    refreshButton();
    return button;
  }

  // ---- the panel ---------------------------------------------------------------------------------------
  // Draft: the fields as typed. `held` is the field of the length the user typed last ("frames" or
  // "duration"); it stays when the frame rate changes. Without it the length follows the frame-rate choice.
  let pop = null, ui = null, draft = null;
  const isOpen = () => !!pop && pop.classList.contains("open");
  function field(cls, label) {
    const input = el("input.tm-in" + (cls ? "." + cls : ""), { type: "text", spellcheck: false, autocomplete: "off", inputMode: "decimal" });
    input.setAttribute("aria-label", label);
    return input;
  }
  function buildPanel() {
    style();
    const fps = field("tm-fps", "Frame rate (frames per second)"), frames = field("tm-frames", "Frames"), duration = field("tm-duration", "Duration (seconds)");
    fps.inputMode = "numeric"; frames.inputMode = "numeric";
    const range = el("span.tm-unit.tm-range"), snap = el("span.tm-snap"), result = el("div.tm-result");
    const presets = PRESETS.map(v => el("button.btn.mini", { type: "button", onclick: () => { draft.fps = String(v); fps.value = String(v); update("fps"); }, title: `${v} frames per second` }, String(v)));
    const radio = (name, value, text) => {
      const r = el("input", { type: "radio", name, value });
      r.addEventListener("change", () => { if (r.checked) { draft[name === "tm-keep" ? "keep" : "fit"] = value; update(); } });
      return { r, label: el("label", null, r, el("span", null, text)) };
    };
    const keepD = radio("tm-keep", "duration", "Keep duration (rescale key times)"), keepF = radio("tm-keep", "frames", "Keep frame numbers (motion plays faster or slower)");
    const fitE = radio("tm-fit", "extend", "Extend or cut the timeline"), fitR = radio("tm-fit", "retime", "Retime motion to fit");
    const keepBox = el("fieldset.tm-choice.tm-keep", null, el("legend", null, "Frame rate change"), keepD.label, keepF.label);
    const fitBox = el("fieldset.tm-choice.tm-fit", null, el("legend", null, "Frames or duration change"), fitE.label, fitR.label);
    const cancel = el("button.btn.mini.tm-cancel", { type: "button", onclick: () => close() }, "Cancel");
    const applyBtn = el("button.btn.mini.accent.tm-apply", { type: "button", onclick: () => applyDraft() }, "Apply");
    pop = el("div.tm-pop", { tabIndex: -1 },
      el("div.tm-head", null, el("b", null, "Clip timing"), el("span.grow"), el("button.btn.ghost.clip-x", { type: "button", title: "Close without applying (Esc)", onclick: () => close() }, "×")),
      el("div.tm-grid", null,
        el("label", null, "Frame rate"), el("div.tm-field", null, fps, el("span.tm-unit", null, "fps")),
        el("span"), el("div.tm-presets", null, presets),
        el("label", null, "Frames"), el("div.tm-field", null, frames, range),
        el("label", null, "Duration"), el("div.tm-field", null, duration, el("span.tm-unit", null, "s"), snap)),
      keepBox, fitBox, result,
      el("div.tm-foot", null, cancel, applyBtn));
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Clip timing");
    // Keys typed in the panel are not editor shortcuts (EXT12.isTypingTarget).
    pop.dataset.ownKeys = "";
    fps.addEventListener("input", () => { draft.fps = fps.value; update("fps"); });
    frames.addEventListener("input", () => { draft.frames = frames.value; draft.held = "frames"; update("frames"); });
    duration.addEventListener("input", () => { draft.duration = duration.value; draft.held = "duration"; update("duration"); });
    for (const input of [fps, frames, duration]) input.addEventListener("blur", () => update());
    pop.addEventListener("keydown", onPanelKey);
    document.body.append(pop);
    ui = { fps, frames, duration, range, snap, result, presets, keepD, keepF, fitE, fitR, keepBox, fitBox, applyBtn };
  }
  // Up and Down step a field by one (the duration by one frame); Enter applies.
  function onPanelKey(e) {
    if (e.key === "Enter" && !e.altKey && !e.ctrlKey && !e.metaKey) {
      if (e.target && e.target.tagName === "BUTTON") return;        // a focused button acts by itself
      e.preventDefault(); applyDraft(); return;
    }
    if ((e.key === "ArrowUp" || e.key === "ArrowDown") && e.target && e.target.classList && e.target.classList.contains("tm-in")) {
      e.preventDefault();
      const dir = e.key === "ArrowUp" ? 1 : -1, P = current(), t = e.target;
      if (t === ui.fps) { const v = Math.max(FPS_MIN, Math.min(FPS_MAX, Math.round(+draft.fps || app.project.fps) + dir)); draft.fps = String(v); t.value = draft.fps; update("fps"); }
      else if (t === ui.frames) { const v = Math.max(FRAMES_MIN, (P.ok ? P.L2 + 1 : app.project.length + 1) + dir); draft.frames = String(v); draft.held = "frames"; t.value = draft.frames; update("frames"); }
      else if (t === ui.duration && P.ok) { const v = Math.max(1, P.L2 + dir) / P.fps1; draft.duration = sec(v); draft.held = "duration"; t.value = draft.duration; update("duration"); }
    }
  }
  // The request of the draft.
  function request() {
    const f = draft.fps.trim();
    // The rate as shown (fpsText rounds to three decimals) stands for the rate of the project.
    const r = { fps: f === "" ? NaN : f === fpsText(app.project.fps) ? app.project.fps : Number(f), keep: draft.keep, fit: draft.fit };
    if (draft.held === "frames") r.frames = draft.frames.trim() === "" ? NaN : Number(draft.frames.trim());
    if (draft.held === "duration") r.duration = draft.duration.trim() === "" ? NaN : Number(draft.duration.trim().replace(",", "."));
    return r;
  }
  const current = () => plan(request());
  // Shows the draft: a field keeps what is typed while it has the focus; the others follow it.
  function update() {
    if (!pop || !draft) return;
    const P = current(), focus = document.activeElement;
    const show = (input, text) => { if (focus !== input && input.value !== text) input.value = text; };
    const bad = { fps: false, frames: false, duration: false };
    if (P.ok) {
      show(ui.fps, fpsText(P.fps1));
      show(ui.frames, String(P.L2 + 1));
      show(ui.duration, draft.held === "duration" ? draft.duration.trim() : sec(P.L2 / P.fps1));
      ui.range.textContent = `frames 0–${P.L2}`;
      ui.snap.textContent = P.snapped ? `nearest: ${sec(P.L2 / P.fps1)} s` : "";
    } else {
      const r = request();
      bad.fps = !(validFps(r.fps) || r.fps === app.project.fps);
      bad.frames = draft.held === "frames" && !bad.fps;
      bad.duration = draft.held === "duration" && !bad.fps;
      ui.range.textContent = "";
      ui.snap.textContent = "";
    }
    ui.fps.classList.toggle("bad", bad.fps); ui.frames.classList.toggle("bad", bad.frames); ui.duration.classList.toggle("bad", bad.duration);
    for (const b of ui.presets) b.classList.toggle("on", P.ok && +b.textContent === P.fps1);
    ui.keepD.r.checked = draft.keep === "duration"; ui.keepF.r.checked = draft.keep === "frames";
    ui.fitE.r.checked = draft.fit === "extend"; ui.fitR.r.checked = draft.fit === "retime";
    const fpsChange = P.ok && P.fps1 !== P.fps0, lengthChange = P.ok && P.L2 !== P.L1;
    ui.keepBox.classList.toggle("off", !fpsChange); ui.fitBox.classList.toggle("off", !lengthChange);
    ui.keepBox.title = fpsChange ? "" : "Applies when the frame rate changes";
    ui.fitBox.title = lengthChange ? "" : "Applies when the number of frames or the duration changes";
    // The result of Apply, worked out on a copy of the project.
    const res = ui.result;
    while (res.firstChild) res.removeChild(res.firstChild);
    if (!P.ok) { res.append(el("span.err", null, P.error)); ui.applyBtn.disabled = true; return; }
    ui.applyBtn.disabled = !P.changed;
    if (!P.changed) { res.append(el("span.dim", null, `No change: ${fpsText(P.fps0)} fps, ${P.L0 + 1} frames (0–${P.L0}), ${sec(P.L0 / P.fps0)} s.`)); return; }
    let stats = null;
    try { stats = preview(P); } catch (err) { report("the preview failed", err); }
    const e = effect(P, stats);
    res.append(el("div", null, `Result: ${fpsText(P.fps1)} fps · ${P.L2 + 1} frames · ${sec(P.L2 / P.fps1)} s.`), ...e.what.map(s => el("div", null, s)), ...e.more.map(s => el("div.warn", null, s)));
  }
  function place() {
    if (!isOpen() || !button) return;
    const r = button.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, W = window.innerWidth, H = window.innerHeight;
    const left = Math.max(8, Math.min(W - w - 8, r.left));
    const top = r.top - h - 6 >= 8 ? r.top - h - 6 : Math.max(8, Math.min(H - h - 8, r.bottom + 6));
    pop.style.left = Math.round(left) + "px"; pop.style.top = Math.round(top) + "px";
  }
  function open() {
    if (!pop) buildPanel();
    if (isOpen()) return;
    const p = app.project;
    draft = { fps: fpsText(p.fps), frames: String(p.length + 1), duration: sec(p.length / p.fps), held: null, keep: "duration", fit: "extend" };
    ui.fps.value = draft.fps; ui.frames.value = draft.frames; ui.duration.value = draft.duration;
    // The History panel and the Timing panel are not open together (Esc closes the one on screen).
    try { if (X.history && X.history.panel && X.history.panel.isOpen()) X.history.panel.close(); } catch (err) { report("the History panel could not be closed", err); }
    pop.classList.add("open");
    if (button) button.classList.add("on");
    update();
    place();
    ui.fps.focus(); ui.fps.select();
  }
  function close() {
    if (!isOpen()) return;
    pop.classList.remove("open");
    if (button) button.classList.remove("on");
    draft = null;
    if (pop.contains(document.activeElement) && button && button.isConnected) button.focus();
  }
  function toggle(on = !isOpen()) { if (on) open(); else close(); }
  function applyDraft() {
    if (!draft) return null;
    const P = current();
    if (!P.ok || !P.changed) { if (!P.ok) update(); return P.ok ? { ok: true, changed: false } : P; }
    const out = apply(request());
    if (out.ok) close(); else update();
    return out;
  }

  // Esc closes the panel without applying, wherever the focus is. This listener is registered while the
  // script loads, so it runs before the capture listeners that the other extensions add at start-up (the
  // History panel closes on Esc too), and the key goes no further.
  window.addEventListener("keydown", e => {
    if (e.key !== "Escape" || !isOpen()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    close();
  }, true);
  // A press outside the panel and its button closes it without applying.
  window.addEventListener("pointerdown", e => {
    if (!isOpen() || pop.contains(e.target) || (button && button.contains(e.target))) return;
    close();
  }, true);
  window.addEventListener("resize", () => place());

  // ---- Bake & Export: what the export writes --------------------------------------------------------------
  // Exported frames at the sampling step: frames 0, step, 2 step, ... up to the last frame.
  function exportInfo(step = core.$n.step, p = app.project) {
    const frames = Math.floor(p.length / step) + 1, fps = p.fps / step, last = (frames - 1) * step;
    return { step, fps, frames, duration: (frames - 1) / fps, lastSource: last, dropped: p.length - last };
  }
  function bakeRow(panel) {
    if (app.tab !== "bake") return;
    const row = [...panel.querySelectorAll(".row")].find(r => { const l = r.querySelector(":scope > label"); return l && l.textContent === "Sampling"; });
    if (!row) return;
    const sel = row.querySelector("select"), fps = app.project.fps;
    if (sel) for (const o of sel.options) o.textContent = +o.value === 2 ? `Every 2nd frame (${fpsText(fps / 2)} fps)` : `Every frame (${fpsText(fps)} fps)`;
    const x = exportInfo(), notes = [];
    if (x.dropped) notes.push(`Frame ${app.project.length} is not exported: every 2nd frame ends on frame ${x.lastSource}. An even last frame keeps it.`);
    if (!Number.isInteger(x.fps)) notes.push(`${fpsText(x.fps)} fps is not a whole number; the Unreal import scripts set the sample rate only for whole numbers and otherwise let Unreal choose it.`);
    let info = panel.querySelector(".tm-export");
    if (!info || info.previousElementSibling !== row) { if (info) info.remove(); info = el("div.note.tm-export"); row.after(info); }
    info.classList.toggle("warn", notes.length > 0);
    info.textContent = [`Export: ${x.frames} frames · ${sec(x.duration)} s at ${fpsText(x.fps)} fps.`, ...notes].join(" ");
  }
  function attachBake() {
    const panel = document.querySelector(".p-bake");
    if (!panel) return;
    const run = () => { try { bakeRow(panel); } catch (err) { report("the export line could not be shown", err); } };
    new MutationObserver(run).observe(panel, { childList: true });
    run();
  }

  // ---- motion_metadata.json -------------------------------------------------------------------------------
  // "duration" is the length of the exported curves, (frameCount - 1) / fps: with every second frame and
  // an odd last frame, the last frame is not exported. Markers and contacts after the exported clip are
  // left out (a shortened clip keeps them in the project); those that end after it are limited to it, and
  // the phases follow. Entries that were limited carry "clamped": true.
  const metadata0 = core.nc;
  core.nc = function (baked) {
    const meta = metadata0(baked);
    try {
      const p = app.project, step = baked ? baked.step : 1, frames = meta.frameCount, fps = meta.fps;
      const lastFrame = frames - 1, end = lastFrame * step / p.fps, r4 = v => +(+v).toFixed(4), past = t => t > end + 1e-9;
      meta.duration = r4(lastFrame / fps);
      if (Array.isArray(meta.markers)) meta.markers = meta.markers.filter(x => x.sourceFrame <= p.length).map(x => (past(x.time) || x.frame > lastFrame ? { ...x, frame: lastFrame, time: r4(end), clamped: true } : x));
      if (Array.isArray(meta.phases)) meta.phases = meta.phases.filter(x => !past(x.startTime) && x.startFrame <= lastFrame && x.startTime < x.endTime + 1e-9)
        .map(x => (past(x.endTime) || x.endFrame > lastFrame ? { ...x, endFrame: lastFrame, endTime: r4(end), clamped: true } : x));
      if (Array.isArray(meta.contacts)) meta.contacts = meta.contacts.filter(x => !past(x.startTime) && x.startFrame <= lastFrame)
        .map(x => (past(x.endTime) || x.endFrame > lastFrame ? { ...x, endFrame: lastFrame, endTime: r4(end), clamped: true } : x));
    } catch (err) { report("the metadata could not be limited to the clip", err); }
    return meta;
  };

  // ---- start-up -----------------------------------------------------------------------------------------
  function init() {
    style();
    if (X.history && X.history.destructive instanceof Map) X.history.destructive.set("timing", BEFORE);
    listen("project", refreshButton);
    listen("project", () => { if (isOpen()) update(); });
    listen("tab", () => { if (isOpen()) place(); });
    attachBake();
    refreshButton();
    const api = window.__editor.api, setFps0 = api.setFps;
    Object.assign(api, {
      timing: () => timingOf(),
      setTiming: req => apply(req),
      // Backward compatible: without options the frame rate changes and nothing moves (no undo reason
      // "timing"). { rescale: true } rescales key times as "Keep duration" does; an invalid rate throws.
      setFps(fps, opts) {
        if (!(opts && opts.rescale)) return setFps0.call(api, fps);
        const out = apply({ fps, keep: "duration" });
        if (!out.ok) throw new RangeError(out.error);
        return app.project.fps;
      },
    });
  }

  X.timing = { control, ktime, plan, apply, preview, effect, timing: timingOf, open, close, toggle, isOpen, exportInfo,
    get panel() { return pop; }, get button() { return button; }, PRESETS, FPS_MIN, FPS_MAX, FRAMES_MIN, LAST_MAX };

  MotionEditor.register("1.2 timing: frame rate, frames and duration of the clip", init);
})();
