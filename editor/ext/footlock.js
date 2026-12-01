/* =====================================================================================
   Motion Editor 1.2: foot lock (planted limbs are found and pinned to the mat)
   -------------------------------------------------------------------------------------
   Sliding feet are the flaw that comes up most often in the authored clips. Foot lock
   solves every frame of the clip, finds the frame ranges in which a foot (and, when asked
   for, a knee or a hand) is planted, shows them as proposals, and turns the checked ones
   into mat pins, the contact type of the base build that holds a limb on the mat.

   Planted means, on each frame of the range, from the solved pose (the final pose, with
   tracks, drivers, contacts and FK):
     height   the contact point is at most `height` cm above the mat (any depth below the
              mat counts as on it);
     speed    the contact point moves slower than `speed` cm/s (central difference over the
              neighbouring frames, so the limit does not depend on the frame rate);
     hold     the range lasts at least `hold` seconds (6 frames at 60 fps, 3 at 30 fps);
              gaps of up to 1/30 s (2 frames at 60 fps, 1 at 30 fps) inside a range are kept.
   The contact point and its height above the mat:
     foot     the ball joint (the ankle when the rig has no ball bone), minus its rest height
              above the mat. A foot pin holds the target of the ankle at zero roll and the
              yaw; the ball, about which the foot rolls, is then still whatever the roll does.
     knee     the knee joint (calf bone) minus the radius of the shin segment.
     hand     the wrist joint (hand bone) minus the radius of the hand segment.

   A proposal is the range, the wrestler and the limb, how much the limb slides in it now
   (the largest distance between two of its positions) and what Apply would create:
     a mat pin at the average position of the limb over the range, flat on the mat: a foot
     with the ankle at its rest height (the sole on the mat), a knee with the joint one
     shin radius above the mat. A foot or knee that lies deeper than `height` below that
     (a rolled foot of a wrestler lying down) keeps its average height. A hand keeps its
     average height, but not lower than one hand radius, as the height of the wrist
     depends on how the hand is placed. Feet keep their average yaw and hands their
     average orientation ("Hold orientation"); knees have no orientation. Blends in and
     out of `blend` seconds (3 frames at 60 fps, 2 at 30 fps) lie outside the range, so
     the pin holds at full weight on every frame of it.
   Proposals are checked unless the limb slides more than `maxSlide` cm or turns more than
   20 degrees in the range (probably a step or a pivot); they can still be checked by hand.

   Existing contacts are never duplicated or fought: a range is cut where a contact of the
   same wrestler and limb (a pin, or a grip of that hand; enabled or not) acts, with room for
   both blends, so that no frame is under two of them. Pieces shorter than `hold` are
   dropped. A range with no piece left is listed as held by that contact and cannot be
   checked. Apply checks this again against the contacts of that moment.

   Apply creates the pins of the checked proposals as one undo step ("Foot lock"). Each pin
   is named "Foot lock: <limb>" and carries footLock: true. "Remove foot-lock pins" deletes
   every pin with that flag or that name prefix, as one undo step ("Foot lock removed").
   After either the proposals are detected again, so the list shows what now holds them.

   User interface: the section FOOT LOCK of the Contacts tab (a core patch puts it between
   SOLVE PRIORITY and GRIPS AND MAT PINS), and the timeline rows "Lock: <limb>" under each
   wrestler while proposals are listed (a click on a bar checks or unchecks it).
   Automation: window.__editor.api.footLock (detect, proposals, check, apply, remove, pins,
   settings, clear); EXT12.footLock for extensions.
   Storage: localStorage "motion-editor.footlock.v1" (the settings, shared by all tabs).

   Core patch: editor-src/patches/19-footlock.mjs.
   ===================================================================================== */
(() => {
  "use strict";
  const core = MotionEditor.internals, X = EXT12;
  const app = core.T;
  // Functions of the bundle, looked up on every call: another extension may have wrapped them.
  const live = name => (...a) => core[name](...a);
  const commit = live("$e"), toast = live("at"), el = live("I"), btn = live("Ie"), section = live("zt"), numField = live("Sn"),
    selectBox = live("tn"), setFrame = live("Gt"), newId = live("Na"), makeState = live("To"), solveState = live("Eo"), listen = live("Ue");
  const finite = Number.isFinite;
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const report = (what, err) => console.error(`Motion Editor 1.2 foot lock: ${what}`, err);
  const copy = v => JSON.parse(JSON.stringify(v));

  // ---- limbs, names and settings -----------------------------------------------------------------------
  const EFFS = ["foot_l", "foot_r", "knee_l", "knee_r", "hand_l", "hand_r"];
  const NAME = { foot_l: "Left foot", foot_r: "Right foot", knee_l: "Left knee", knee_r: "Right knee", hand_l: "Left hand", hand_r: "Right hand" };
  const SHORT = { foot_l: "L foot", foot_r: "R foot", knee_l: "L knee", knee_r: "R knee", hand_l: "L hand", hand_r: "R hand" };
  const GROUP = { foot: "feet", knee: "knees", hand: "hands" };
  const PREFIX = "Foot lock: ";
  const TURN_MAX = 20;                                  // degrees; a range that turns more is left unchecked
  const STORE = "motion-editor.footlock.v1";
  const DEFAULTS = Object.freeze({ feet: true, knees: false, hands: false, who: "both", height: 3, speed: 25, hold: 0.1, maxSlide: 10, blend: 0.05 });
  const LIMITS = Object.freeze({ height: [0, 50], speed: [1, 500], hold: [0.01, 5], maxSlide: [0.5, 500], blend: [0, 1] });
  const within = (v, [lo, hi], d) => (v !== null && v !== "" && finite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
  function cleanSettings(s, base = DEFAULTS) {
    s = isObj(s) ? s : {};
    const out = {};
    for (const k of ["feet", "knees", "hands"]) out[k] = s[k] === undefined ? base[k] : !!s[k];
    out.who = typeof s.who === "string" && s.who ? s.who : base.who;
    for (const k of Object.keys(LIMITS)) out[k] = within(s[k], LIMITS[k], base[k]);
    return out;
  }
  let settings = cleanSettings((() => { try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch { return null; } })());
  const saveSettings = () => { try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch (err) { report("the settings could not be stored", err); } };

  // Frame counts of the settings at a frame rate.
  const framesOf = (st, fps) => ({
    hold: Math.max(2, Math.round(st.hold * fps)),     // the shortest range, in frames (both ends counted)
    blend: Math.max(0, Math.round(st.blend * fps)),   // blend in and out, in frames
    gap: Math.max(1, Math.round(fps / 30)),           // frames that may break a range without ending it
  });

  // ---- vectors ----------------------------------------------------------------------------------------------
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const mean3 = list => { const m = [0, 0, 0]; for (const v of list) { m[0] += v[0]; m[1] += v[1]; m[2] += v[2]; } return m.map(x => x / list.length); };
  const r3 = x => Math.round(x * 1000) / 1000 + 0;
  const wrap180 = a => a - 360 * Math.round(a / 360);
  // Average of angles in degrees (unwrapped from the first) and their spread.
  function meanAngle(list) {
    const a0 = list[0], un = list.map(a => a0 + wrap180(a - a0));
    return { mean: un.reduce((s, a) => s + a, 0) / un.length, spread: Math.max(...un) - Math.min(...un) };
  }
  // Average orientation of unit quaternions and the largest angle (degrees) between one of them and it.
  function meanQuat(list) {
    const q0 = list[0], m = [0, 0, 0, 0];
    for (const q of list) { const s = q[0] * q0[0] + q[1] * q0[1] + q[2] * q0[2] + q[3] * q0[3] < 0 ? -1 : 1; for (let i = 0; i < 4; i++) m[i] += s * q[i]; }
    const n = Math.hypot(...m) || 1, mean = m.map(x => x / n);
    let spread = 0;
    for (const q of list) spread = Math.max(spread, 2 * Math.acos(Math.min(1, Math.abs(q[0] * mean[0] + q[1] * mean[1] + q[2] * mean[2] + q[3] * mean[3]))) * 180 / Math.PI);
    return { mean, spread };
  }

  // ---- the contact point of a limb ------------------------------------------------------------------------
  // joint: bone whose world position is measured; rest: its height above the mat when the limb lies on it;
  // flat: the height of the pin anchor that puts the limb on the mat (feet: the ankle target at zero roll).
  function limbOf(rig, eff) {
    const kind = eff.split("_")[0], s = eff.slice(-1), sd = rig && rig.sides && rig.sides[s];
    if (!sd) return null;
    const radius = (tag, def) => { const g = (rig.segments || []).find(x => x.tag === tag); return g && finite(g.r) ? g.r : def * (rig.scale || 1); };
    if (kind === "foot") {
      if (!(sd.foot >= 0) || !sd.legL1 || !finite(sd.ankleH)) return null;
      const ball = sd.ball >= 0 && Array.isArray(sd.ballOff);
      return { kind, joint: ball ? sd.ball : sd.foot, rest: ball ? sd.ankleH + sd.ballOff[1] : sd.ankleH, flat: sd.ankleH };
    }
    if (kind === "knee") {
      if (!(sd.calf >= 0) || !sd.legL1) return null;
      const r = radius("calf_" + s, 5.5);
      return { kind, joint: sd.calf, rest: r, flat: r };
    }
    if (kind === "hand") {
      if (!(sd.hand >= 0) || !sd.armL1) return null;
      const r = radius("hand_" + s, 3.5);
      return { kind, joint: sd.hand, rest: r, flat: r };
    }
    return null;
  }

  // Solves frames from..to of the current project (UI thread, as the automation API does) and returns
  // for every wanted (wrestler, limb) the samples { P, h, T, yaw, q } of each frame.
  function sample(wanted, from, to) {
    const p = app.project, rigs = app.rigs.map(R => R && R.rig);
    if (rigs.length < p.chars.length || rigs.some(r => !r)) throw new Error("the characters are not loaded yet");
    const S = makeState(p, rigs), out = new Map();
    for (const w of wanted) out.set(w.key, []);
    for (let f = from; f <= to; f++) {
      const poses = solveState(S, f, { diag: false, quality: "full" }).poses;
      for (const w of wanted) {
        const P = poses[w.ci], L = w.limb, pos = P.pos[L.joint], e = P.eff && P.eff[w.eff];
        const s = { f, P: pos.slice(), h: pos[1] - L.rest };
        if (L.kind === "foot") { s.T = e && e.T ? e.T.slice() : pos.slice(); s.yaw = e && finite(e.yawW) ? e.yawW : 0; }
        if (L.kind === "hand") s.q = P.D[L.joint].slice();
        out.get(w.key).push(s);
      }
    }
    return out;
  }

  // What a pin over the samples of a range holds, and how much the limb slides and turns there.
  function measure(limb, list, st) {
    let slide = 0;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) slide = Math.max(slide, dist(list[i].P, list[j].P));
    const height = list.reduce((s, x) => s + x.h, 0) / list.length;
    const anchor = mean3(list.map(x => (limb.kind === "foot" ? x.T : x.P))), y0 = anchor[1];
    // Feet and knees are put flat on the mat unless they lie deeper than the height limit (a rolled foot of a
    // wrestler lying down, for example). A hand keeps its average height, as the height of the wrist depends on
    // how the hand is placed, but never below one hand radius.
    const snap = limb.kind === "hand" ? true : height >= -st.height;
    if (limb.kind === "hand") anchor[1] = Math.max(y0, limb.flat);
    else if (snap) anchor[1] = limb.flat;
    const pin = { pos: anchor.map(r3), orient: limb.kind !== "knee" };
    let turn = 0;
    if (limb.kind === "foot") { const a = meanAngle(list.map(x => x.yaw)); pin.yaw = r3(a.mean); turn = a.spread; }
    if (limb.kind === "hand") { const q = meanQuat(list.map(x => x.q)); pin.rot = q.mean.map(v => Math.round(v * 1e6) / 1e6 + 0); turn = q.spread; }
    return { slide, height, turn, snapped: snap, lift: anchor[1] - y0, pin };
  }

  // The interval on which a contact acts (blends included).
  const actsOn = c => [c.start - (c.blendIn || 0), c.end + (c.blendOut || 0)];
  const contactLabel = c => `${c.type === "grip" ? "grip " : ""}“${c.name || NAME[c.eff] || c.eff}” (frames ${c.start}–${c.end}${c.enabled === false ? ", disabled" : ""})`;
  const contactsOf = (p, charId, eff) => (p.contacts || []).filter(c => isObj(c) && c.char === charId && c.eff === eff);

  // Cuts [s, e] where the contacts act, with `margin` frames on each side; returns the pieces.
  function cut(s, e, blockers, margin) {
    let pieces = [[s, e]];
    for (const c of blockers) {
      const [a0, b0] = actsOn(c), a = a0 - margin, b = b0 + margin, next = [];
      for (const [x, y] of pieces) {
        if (b < x || a > y) { next.push([x, y]); continue; }
        if (a > x) next.push([x, a - 1]);
        if (b < y) next.push([b + 1, y]);
      }
      pieces = next;
    }
    return pieces;
  }

  // ---- detection --------------------------------------------------------------------------------------------
  let proposals = null;          // the list on screen, or null
  let detectedOn = null;         // JSON of the project the proposals were detected on
  let info = null;               // { fps, frames, ms, settings } of the last detection
  let staleMemo = { rev: -1, value: false };

  const wantedEffs = st => EFFS.filter(e => st[GROUP[e.split("_")[0]]]);
  function wantedLimbs(st, p = app.project) {
    const out = [], who = p.chars.some(c => c.id === st.who) ? st.who : "both";
    p.chars.forEach((c, ci) => {
      if (who !== "both" && c.id !== who) return;
      const rig = app.rigs[ci] && app.rigs[ci].rig;
      for (const eff of wantedEffs(st)) { const limb = limbOf(rig, eff); if (limb) out.push({ key: `${c.id}:${eff}`, ci, charId: c.id, eff, limb }); }
    });
    return out;
  }

  // Planted runs of one limb: maximal ranges of frames that pass the height and speed test, with short
  // breaks bridged, at least `hold` frames long.
  function runsOf(list, fps, st, fr) {
    const n = list.length, ok = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dt = (b - a) / fps;
      list[i].v = dt > 0 ? dist(list[a].P, list[b].P) / dt : 0;
      ok[i] = list[i].h <= st.height && list[i].v <= st.speed;
    }
    const runs = [];
    for (let i = 0; i < n; i++) {
      if (!ok[i]) continue;
      let j = i;
      while (j + 1 < n && ok[j + 1]) j++;
      const last = runs[runs.length - 1];
      if (last && i - last[1] - 1 <= fr.gap) last[1] = j; else runs.push([i, j]);
      i = j;
    }
    return runs.filter(([s, e]) => e - s + 1 >= fr.hold);
  }

  function detect(opts) {
    if (opts !== undefined && opts !== null) {
      if (!isObj(opts)) throw new TypeError("footLock.detect expects an object of settings");
      settings = cleanSettings({ ...settings, ...opts }, settings);
      saveSettings();
    }
    const t0 = performance.now(), p = app.project, fps = p.fps, st = settings, fr = framesOf(st, fps);
    const wanted = wantedLimbs(st), samples = wanted.length ? sample(wanted, 0, p.length) : new Map();
    const list = [];
    for (const w of wanted) {
      const all = samples.get(w.key), blockers = contactsOf(p, w.charId, w.eff), mine = [];
      for (const [s, e] of runsOf(all, fps, st, fr)) {
        const touching = blockers.filter(c => { const [a, b] = actsOn(c); return !(b + fr.blend < s || a - fr.blend > e); });
        const pieces = cut(s, e, touching, fr.blend).filter(([x, y]) => y - x + 1 >= fr.hold);
        const base = { ci: w.ci, char: w.charId, eff: w.eff, limb: NAME[w.eff], run: [s, e] };
        if (!pieces.length) {
          const m = measure(w.limb, all.slice(s, e + 1), st);
          mine.push({ ...base, start: s, end: e, status: "held", by: touching.map(c => ({ id: c.id, name: c.name, start: c.start, end: c.end })),
            note: `Held by ${touching.map(contactLabel).join(" and ")}.`, ...pick(m) });
          continue;
        }
        for (const [x, y] of pieces) {
          const m = measure(w.limb, all.slice(x, y + 1), st);
          const trimmed = x !== s || y !== e;
          mine.push({ ...base, start: x, end: y, status: trimmed ? "trimmed" : "new",
            by: trimmed ? touching.map(c => ({ id: c.id, name: c.name, start: c.start, end: c.end })) : [],
            note: trimmed ? `Planted on frames ${s}–${e}; ${touching.map(contactLabel).join(" and ")} already ${touching.length > 1 ? "hold" : "holds"} the rest.` : "",
            ...pick(m), pin: m.pin });
        }
      }
      // Blends of neighbouring pins of the same limb must not overlap.
      const free = mine.filter(x => x.status !== "held").sort((a, b) => a.start - b.start);
      free.forEach(x => { x.blendIn = Math.min(fr.blend, x.start); x.blendOut = Math.min(fr.blend, p.length - x.end); });
      for (let i = 1; i < free.length; i++) {
        const a = free[i - 1], b = free[i], gap = b.start - a.end - 1;
        if (a.blendOut + b.blendIn > gap) { a.blendOut = Math.min(a.blendOut, Math.floor(gap / 2)); b.blendIn = Math.min(b.blendIn, Math.floor(gap / 2)); }
      }
      list.push(...mine);
    }
    for (const x of list) {
      x.id = `${x.char}:${x.eff}:${x.start}-${x.end}`;
      x.frames = x.end - x.start + 1;
      x.selectable = x.status !== "held";
      x.checked = x.selectable && x.slide <= st.maxSlide && x.turn <= TURN_MAX;
      const notes = x.note ? [x.note] : [];
      if (x.selectable && x.slide > st.maxSlide) notes.push(`Slides more than ${fmt(st.maxSlide)} cm, probably a step: left unchecked.`);
      if (x.selectable && x.turn > TURN_MAX) notes.push(`Turns ${Math.round(x.turn)}°, probably a pivot: left unchecked (the pin would hold the direction).`);
      if (x.selectable && !x.snapped) notes.push(`Lies ${fmt(-x.height)} cm below the ${x.eff.startsWith("foot") ? "flat height" : "mat"}; the pin keeps its average height.`);
      x.note = notes.join(" ");
    }
    list.sort((a, b) => a.ci - b.ci || a.start - b.start || EFFS.indexOf(a.eff) - EFFS.indexOf(b.eff));
    proposals = list;
    detectedOn = JSON.stringify(p);
    staleMemo = { rev: X.rev, value: false };
    info = { fps, frames: p.length + 1, ms: Math.round(performance.now() - t0), settings: { ...st }, hold: fr.hold, blend: fr.blend, limbs: wanted.length };
    refresh();
    return result();
  }
  const pick = m => ({ slide: +m.slide.toFixed(2), height: +m.height.toFixed(2), turn: +m.turn.toFixed(1), snapped: m.snapped, lift: +m.lift.toFixed(2) });
  const publicItem = x => copy(x);
  const result = () => ({ ...copy(info), stale: isStale(), ranges: (proposals || []).map(publicItem) });

  // The proposals were detected on another state of the timeline.
  function isStale() {
    if (!proposals) return false;
    if (staleMemo.rev !== X.rev) staleMemo = { rev: X.rev, value: JSON.stringify(app.project) !== detectedOn };
    return staleMemo.value;
  }

  // ---- apply and remove ----------------------------------------------------------------------------------
  const isFootLock = c => isObj(c) && c.type === "pin" && (c.footLock === true || (typeof c.name === "string" && c.name.startsWith(PREFIX)));

  // ranges: undefined (the checked proposals), or an array of proposal ids, proposals, or { char | ci, eff, start, end,
  // blendIn?, blendOut? }. Every range is measured again on the timeline as it is now; one undo step for all pins.
  function apply(ranges) {
    const p = app.project, st = settings, fr = framesOf(st, p.fps), skipped = [], items = [];
    let list;
    if (ranges === undefined || ranges === null) list = (proposals || []).filter(x => x.checked && x.selectable);
    else if (!Array.isArray(ranges)) return { ok: false, error: "footLock.apply expects an array of ranges or proposal ids", added: [], skipped: [] };
    else list = ranges;
    for (const r0 of list) {
      let r = r0;
      if (typeof r === "string") {
        r = (proposals || []).find(x => x.id === r0);
        if (!r) { skipped.push({ id: r0, reason: "no proposal with this id" }); continue; }
      }
      if (!isObj(r)) { skipped.push({ range: r0, reason: "not a range" }); continue; }
      const ci = Number.isInteger(r.ci) && p.chars[r.ci] ? r.ci : p.chars.findIndex(c => c.id === r.char);
      const where = { char: ci >= 0 ? p.chars[ci].id : r.char, eff: r.eff, start: r.start, end: r.end };
      if (ci < 0) { skipped.push({ ...where, reason: "no such wrestler" }); continue; }
      if (!EFFS.includes(r.eff)) { skipped.push({ ...where, reason: `the limb must be one of ${EFFS.join(", ")}` }); continue; }
      if (!Number.isInteger(r.start) || !Number.isInteger(r.end) || r.start < 0 || r.end > p.length || r.end < r.start) {
        skipped.push({ ...where, reason: `the frames must be whole numbers with 0 ≤ start ≤ end ≤ ${p.length}` }); continue;
      }
      if (r.selectable === false) { skipped.push({ ...where, reason: r.note || "held by a contact" }); continue; }
      const limb = limbOf(app.rigs[ci] && app.rigs[ci].rig, r.eff);
      if (!limb) { skipped.push({ ...where, reason: "the rig has no bones for this limb" }); continue; }
      const bi = Number.isInteger(r.blendIn) && r.blendIn >= 0 ? r.blendIn : Math.min(fr.blend, r.start);
      const bo = Number.isInteger(r.blendOut) && r.blendOut >= 0 ? r.blendOut : Math.min(fr.blend, p.length - r.end);
      items.push({ ci, charId: p.chars[ci].id, eff: r.eff, start: r.start, end: r.end, blendIn: bi, blendOut: bo, limb, where });
    }
    // contacts of the same limb already there, and the pins of this call: no two may act on one frame
    const accepted = [];
    for (const it of items) {
      const span = [it.start - it.blendIn, it.end + it.blendOut];
      const hit = [...contactsOf(p, it.charId, it.eff), ...accepted.filter(a => a.charId === it.charId && a.eff === it.eff).map(a => a.pinPreview)]
        .find(c => { const [a, b] = actsOn(c); return !(b < span[0] || a > span[1]); });
      if (hit) { skipped.push({ ...it.where, reason: `overlaps ${hit.preview ? "another range of this call" : contactLabel(hit)}` }); continue; }
      it.pinPreview = { start: it.start, end: it.end, blendIn: it.blendIn, blendOut: it.blendOut, name: PREFIX + NAME[it.eff], preview: true };
      accepted.push(it);
    }
    const added = [];
    if (accepted.length) {
      const from = Math.min(...accepted.map(a => a.start)), to = Math.max(...accepted.map(a => a.end));
      const wanted = [...new Map(accepted.map(a => [`${a.charId}:${a.eff}`, { key: `${a.charId}:${a.eff}`, ci: a.ci, eff: a.eff, limb: a.limb }])).values()];
      const samples = sample(wanted, from, to);
      for (const a of accepted) {
        const m = measure(a.limb, samples.get(`${a.charId}:${a.eff}`).slice(a.start - from, a.end - from + 1), st);
        const pin = { id: newId("pin"), type: "pin", name: PREFIX + NAME[a.eff], char: a.charId, eff: a.eff, start: a.start, end: a.end,
          blendIn: a.blendIn, blendOut: a.blendOut, enabled: true, orient: m.pin.orient, pos: m.pin.pos, footLock: true };
        if (m.pin.yaw !== undefined) pin.yaw = m.pin.yaw;
        if (m.pin.rot) pin.rot = m.pin.rot;
        p.contacts.push(pin);
        added.push(copy(pin));
      }
      commit("foot lock");
    }
    if (proposals) detect();
    return { ok: true, added, skipped, step: added.length > 0 };
  }

  function remove() {
    const p = app.project, gone = p.contacts.filter(isFootLock);
    if (!gone.length) return { removed: 0, step: false };
    for (const c of gone) p.contacts.splice(p.contacts.indexOf(c), 1);
    if (app.selContact && gone.some(c => c.id === app.selContact)) app.selContact = null;
    commit("foot lock removed");
    if (proposals) detect();
    return { removed: gone.length, step: true };
  }

  function clear() { proposals = null; detectedOn = null; info = null; refresh(); }

  function check(id, on) {
    const x = (proposals || []).find(y => y.id === id);
    if (!x || !x.selectable) return false;
    x.checked = on === undefined ? !x.checked : !!on;
    refresh();
    return true;
  }

  function setSettings(patch) {
    settings = cleanSettings({ ...settings, ...(isObj(patch) ? patch : {}) }, settings);
    saveSettings();
    if (proposals) detect(); else refresh();
    return { ...settings };
  }

  // ---- user actions (messages) ---------------------------------------------------------------------------
  const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
  const fmt = v => (Math.abs(v) < 10 ? (+v).toFixed(1) : String(Math.round(v))).replace(/^-0(\.0)?$/, "0");
  function run(what, fn) {
    try { return fn(); } catch (err) { report(`${what} failed`, err); toast(`Foot lock: ${what} failed: ${err.message}`, "error"); return null; }
  }
  function detectNow() {
    const r = run("the detection", () => detect());
    if (!r) return;
    const n = r.ranges.length, held = r.ranges.filter(x => !x.selectable).length;
    if (!r.limbs) toast("Foot lock: choose feet, knees or hands first.", "warn");
    else toast(n ? `Foot lock: ${plural(n, "planted range")} found${held ? `, ${held} already held by contacts` : ""} (${r.ms} ms).` : "Foot lock: no planted range found with these limits.");
    const listEl = view && view.dyn.querySelector(".fl-list");
    if (listEl && listEl.isConnected) listEl.scrollIntoView({ block: "nearest" });
  }
  function applyNow() {
    if (isStale()) { toast("The timeline changed after the detection. Detect again before Apply.", "warn"); return; }
    const r = run("Apply", () => apply());
    if (!r) return;
    const where = x => `${x.char} ${NAME[x.eff] ? NAME[x.eff].toLowerCase() : x.eff} ${x.start}–${x.end}`;
    if (!r.added.length) toast(r.skipped.length ? `Foot lock: nothing added; ${r.skipped.map(x => `${where(x)}: ${x.reason}`).join("; ")}` : "Foot lock: no range is checked.", "warn");
    else toast(`Foot lock: ${plural(r.added.length, "mat pin")} added (one undo step)${r.skipped.length ? `; skipped ${r.skipped.map(x => `${where(x)}: ${x.reason}`).join("; ")}` : ""}.`);
  }
  function removeNow() {
    const r = run("the removal", () => remove());
    if (r) toast(r.removed ? `Foot lock: ${plural(r.removed, "foot-lock pin")} removed (one undo step).` : "There are no foot-lock pins.", r.removed ? "" : "warn");
  }

  // ---- the FOOT LOCK section of the Contacts tab ---------------------------------------------------------
  const CSS = `.fl-sec .chiprow { gap: 12px; }
.fl-sec .kvrow .num { width: 100% !important; }
.fl-list { display: flex; flex-direction: column; gap: 3px; max-height: 300px; overflow-y: auto; }
.fl-item { display: grid; grid-template-columns: minmax(0, 1fr) auto auto auto; align-items: center; column-gap: 8px; padding: 3px 4px 3px 6px; border-radius: 4px; background: #171b21; border: 1px solid transparent; }
.fl-item.held { opacity: .62; }
.fl-item.off .fl-name { color: var(--dim); }
.fl-item .check { min-width: 0; overflow: hidden; }
.fl-item .check input { margin: 0; flex: none; }
.fl-dot { width: 9px; height: 9px; border-radius: 2px; flex: none; }
.fl-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fl-frames, .fl-slide { font-variant-numeric: tabular-nums; font-size: 12px; color: #c9d1db; white-space: nowrap; }
.fl-slide.warn { color: var(--warn); }
.fl-note { grid-column: 1 / -1; color: var(--dim); font-size: 11.5px; line-height: 1.35; padding: 1px 0 2px 21px; }
.fl-count { color: var(--mute); font-weight: 400; font-size: 11.5px; }
`;
  let view = null;               // { sec, extra, dyn, sync } of the section on screen
  let open = true;               // the section is open (kept while the panel is rebuilt)

  // Called by the Contacts panel of the core every time it is built. The setting controls are made here once;
  // fill() updates their values and rebuilds the rest, so a field keeps the focus while the list follows it.
  function sectionNode() {
    const st = settings, p = app.project, boxes = {}, fields = {};
    const setting = (key, v) => run("the setting", () => setSettings({ [key]: v }));
    const checkbox = (key, label, title) => {
      const input = el("input", { type: "checkbox", checked: !!st[key], onchange: () => setting(key, input.checked) });
      boxes[key] = input;
      return el("label.check", { title }, input, label);
    };
    const field = (label, key, step, title) => {
      const f = numField({ value: st[key], min: LIMITS[key][0], max: LIMITS[key][1], step, onCommit: v => setting(key, v) });
      fields[key] = f;
      return el("div.kv", { title }, el("label", null, label), f);
    };
    const who = selectBox([["both", "Both wrestlers"], ...p.chars.map(c => [c.id, c.name])], p.chars.some(c => c.id === st.who) ? st.who : "both",
      v => setting("who", v), { title: "The wrestlers whose limbs are examined" });
    const dyn = el("div.fl-dyn", { style: { display: "flex", flexDirection: "column", gap: "6px" } }), extra = el("span.fl-count");
    const body = el("div.fl-body", { style: { display: "flex", flexDirection: "column", gap: "6px" } },
      el("div.row", null, el("div.chiprow.grow", null,
        checkbox("feet", "Feet", "Find planted feet (the ball of the foot on the mat)"),
        checkbox("knees", "Knees", "Also find knees on the mat"),
        checkbox("hands", "Hands", "Also find hands on the mat")),
        el("div", { style: { width: "132px", flex: "none" } }, who)),
      el("div.kvrow", null,
        field("Max height (cm)", "height", 0.5, "A limb is on the mat when its contact point is at most this far above the mat"),
        field("Max speed (cm/s)", "speed", 1, "A planted limb moves slower than this"),
        field("Min hold (s)", "hold", 0.01, "The shortest planted range")),
      el("div.kvrow", null,
        field("Max slide (cm)", "maxSlide", 0.5, "Ranges that slide more than this are listed unchecked (probably a step)"),
        field("Blend (s)", "blend", 0.01, "Blend in and out of each pin, outside the range"),
        el("div.kv")),
      dyn);
    const sec = section("FOOT LOCK", [body], { open, extra });
    sec.classList.add("fl-sec");
    const head = sec.querySelector(".sec-head");
    if (head) head.addEventListener("click", () => { open = !sec.classList.contains("closed"); });
    const sync = () => {
      for (const k of Object.keys(boxes)) boxes[k].checked = !!settings[k];
      for (const k of Object.keys(fields)) fields[k].set(settings[k]);           // a focused field keeps what is typed
      who.value = app.project.chars.some(c => c.id === settings.who) ? settings.who : "both";
    };
    view = { sec, extra, dyn, sync };
    fill();
    return sec;
  }

  function fill() {
    if (!view) return;
    const { dyn: body, extra } = view, p = app.project, st = settings, fr = framesOf(st, p.fps);
    view.sync();
    while (body.firstChild) body.removeChild(body.firstChild);
    const stale = isStale(), list = proposals || [], on = list.filter(x => x.checked && x.selectable).length;
    const pins = p.contacts.filter(isFootLock).length;
    extra.textContent = proposals ? `${list.length} found` : pins ? plural(pins, "pin") : "";
    body.append(
      el("div.note.fl-rule", null, `At ${p.fps} fps: planted means within ${fmt(st.height)} cm of the mat and slower than ${fmt(st.speed)} cm/s `
        + `for at least ${fr.hold} frames. Pins are placed flat on the mat at the average position, with blends of ${plural(fr.blend, "frame")}.`),
      el("div.btnrow", null,
        btn("Detect", detectNow, { icon: "eye", cls: "grow fl-detect", title: "Solve every frame and list the planted ranges" }),
        btn(on ? `Apply ${on}` : "Apply", applyNow, { icon: "pin", cls: "accent-o grow fl-apply", disabled: !on || stale,
          title: stale ? "The timeline changed after the detection: detect again" : "Create a mat pin for every checked range (one undo step)" }),
        btn("Clear", () => clear(), { cls: "mini fl-clear", disabled: !proposals, title: "Remove the list and its timeline marks" })));
    if (proposals) {
      if (!list.length) body.append(el("div.note", null, "No planted range found with these limits."));
      else body.append(el("div.fl-list", null, list.map(row)));
      if (stale) body.append(el("div.note.warn.fl-stale", null, "The timeline changed after the detection. Detect again before Apply."));
      else if (list.length) {
        const held = list.filter(x => !x.selectable).length, unchecked = list.filter(x => x.selectable && !x.checked).length;
        body.append(el("div.note", null, `${plural(list.length, "range")}: ${on} checked${unchecked ? `, ${unchecked} unchecked` : ""}${held ? `, ${held} held by existing contacts` : ""}. `
          + "The slide is the largest distance between two positions of the limb in the range."));
      }
    }
    body.append(el("div.btnrow", null,
      btn(pins ? `Remove foot-lock pins (${pins})` : "Remove foot-lock pins", removeNow, { icon: "trash", cls: "grow fl-remove", disabled: !pins,
        title: "Delete every pin made by foot lock (one undo step)" })));
  }

  function row(x) {
    const c = app.project.chars[x.ci], color = c ? c.color : "#888";
    const box = el("input", { type: "checkbox", checked: x.checked, disabled: !x.selectable, onchange: () => check(x.id, box.checked) });
    const title = `${c ? c.name : x.char} · ${x.limb} · frames ${x.start}–${x.end} (${x.frames} frames) · slides ${fmt(x.slide)} cm · ${fmt(x.height)} cm above the mat on average`;
    return el("div.fl-item" + (x.selectable ? "" : ".held") + (x.checked ? "" : ".off"), { "data-id": x.id, title },
      el("label.check", null, box, el("span.fl-dot", { style: { background: color } }), el("span.fl-name", null, `${x.char} · ${x.limb}`)),
      el("span.fl-frames", null, `${x.start}–${x.end}`),
      el("span.fl-slide" + (x.selectable && x.slide > settings.maxSlide ? ".warn" : ""), null, `${fmt(x.slide)} cm`),
      btn("", () => setFrame(x.start), { icon: "right", cls: "icononly", title: "Go to the first frame of the range" }),
      x.note ? el("div.fl-note", null, x.note) : null);
  }

  function refresh() {
    try { fill(); } catch (err) { report("the section could not be drawn", err); }
    X.timelineLanes.redraw();
  }

  // ---- timeline rows ---------------------------------------------------------------------------------------
  const BAR = "#f59e0b", HELD = "#6b7280";
  let pressed = null;
  const hitItem = h => (h.row && h.row.items ? h.row.items.find(x => h.f >= x.start - .5 && h.f <= x.end + .5) || null : null);
  X.timelineLanes.add({
    id: "footlock", order: 5,
    rows(tl) {
      const rows = [];
      if (!proposals || !proposals.length) return rows;
      app.project.chars.forEach((c, ci) => {
        if (tl.collapsed.has(c.id)) return;
        for (const eff of EFFS) {
          const items = proposals.filter(x => x.ci === ci && x.eff === eff);
          if (items.length) rows.push({ at: ci, key: `footlock:${c.id}:${eff}`, label: `Lock: ${SHORT[eff]}`, ci, eff, items });
        }
      });
      return rows;
    },
    draw(g, row, geom) {
      const stale = isStale();
      g.font = "11px Inter, system-ui, sans-serif"; g.textBaseline = "middle";
      for (const x of row.items) {
        const x0 = geom.x(x.start), x1 = geom.x(x.end), w = Math.max(3, x1 - x0), top = geom.mid - 6.5, col = x.selectable ? BAR : HELD;
        g.globalAlpha = stale ? .45 : 1;
        if (x.selectable && x.checked) {
          g.fillStyle = col + "40";
          if (x.blendIn) { g.beginPath(); g.moveTo(geom.x(x.start - x.blendIn), geom.mid + 6); g.lineTo(x0, geom.mid - 6); g.lineTo(x0, geom.mid + 6); g.fill(); }
          if (x.blendOut) { g.beginPath(); g.moveTo(geom.x(x.end + x.blendOut), geom.mid + 6); g.lineTo(x1, geom.mid - 6); g.lineTo(x1, geom.mid + 6); g.fill(); }
        }
        g.beginPath(); g.roundRect(x0, top, w, 13, 3);
        if (!x.selectable) { g.fillStyle = col + "55"; g.fill(); g.strokeStyle = col; g.lineWidth = 1; g.stroke(); }
        else if (x.checked) { g.fillStyle = col + "b0"; g.fill(); g.strokeStyle = col; g.lineWidth = 1.5; g.stroke(); }
        else { g.setLineDash([4, 3]); g.strokeStyle = col; g.lineWidth = 1.5; g.stroke(); g.setLineDash([]); }
        // the check box of the range
        let tx = x0 + 4;
        if (w >= 18) {
          g.strokeStyle = x.selectable ? "#fff7e6" : "#c9d1db"; g.lineWidth = 1.2; g.strokeRect(x0 + 4.5, geom.mid - 4, 8, 8);
          if (x.checked) { g.beginPath(); g.moveTo(x0 + 6, geom.mid); g.lineTo(x0 + 8, geom.mid + 2.5); g.lineTo(x0 + 11.5, geom.mid - 2.5); g.stroke(); }
          tx = x0 + 16;
        }
        const label = x.selectable ? `${fmt(x.slide)} cm` : "held";
        if (x1 - tx > g.measureText(label).width + 4) { g.fillStyle = x.selectable && x.checked ? "#1a1205" : "#e6eaf0"; g.fillText(label, tx, geom.mid + 1); }
      }
      g.globalAlpha = 1;
    },
    cursor: (e, h) => (!h.inLabel && hitItem(h) ? "pointer" : null),
    down(e, h) {
      if (h.inLabel || e.button !== 0) return false;
      pressed = hitItem(h);
      return !!pressed;
    },
    move() {},
    up(e, h) {
      const x = pressed;
      pressed = null;
      if (!x || hitItem({ ...h, row: h.row }) !== x) return;
      if (x.selectable) check(x.id); else setFrame(x.start);
    },
    cancel() { pressed = null; },
  });

  // ---- start-up ------------------------------------------------------------------------------------------
  const API = {
    detect: opts => detect(opts),
    proposals: () => (proposals || []).map(publicItem),
    check: (id, on) => check(id, on),
    apply: ranges => apply(ranges),
    remove: () => remove(),
    pins: () => app.project.contacts.filter(isFootLock).map(c => copy(c)),
    settings: patch => (patch === undefined ? { ...settings } : setSettings(patch)),
    clear: () => { clear(); return true; },
    stale: () => isStale(),
    isFootLock: c => isFootLock(c),
    DEFAULTS, PREFIX,
  };
  X.footLock = { section: sectionNode, ...API, get info() { return info ? copy(info) : null; }, framesOf };

  function init() {
    document.head.append(el("style", null, CSS));
    listen("project", () => { if (proposals) X.timelineLanes.redraw(); });
    window.__editor.api.footLock = API;
  }
  MotionEditor.register("1.2 foot lock: planted limbs found and pinned to the mat", init);
})();
