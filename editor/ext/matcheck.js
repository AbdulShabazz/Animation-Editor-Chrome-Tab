/* =====================================================================================
   Motion Editor 1.2: mat check and Push apart
   -------------------------------------------------------------------------------------
   Mat check
     The validation gains the problem type "mat": a body part whose volume goes into the
     mat (the plane y = 0) by more than TOLERANCE cm (times the rig scale). The parts and
     their volumes (spheres on the solved bones; radii from the rig's body radii, the same
     radii the intersection check uses, so a change of the radii in the Rig tab applies):

       head            head sphere: head radius, centred 9 cm above the head joint
       chest, pelvis   0.8 x the torso radius, on the chest bone and the pelvis
       shoulders       upper-arm radius, on the upper-arm joint
       elbows          forearm radius, on the forearm joint
       hands           hand radius on the wrist, and 0.75 x it on the knuckles
                       (8 cm along the hand)
       knees           shin radius, on the knee
       feet            the heel (0.8 x the foot radius, below and behind the ankle, on the
                       sole in the rest pose) and the ball of the foot (radius: the rest
                       height of the ball joint above the sole, 2 to 6 cm)

     depth = radius - height of the centre; for a part with two spheres the deeper one
     counts. In the rest pose every volume of the feet touches the mat with depth 0.

     The check runs on the UI thread on every solved pose and bake that reaches it, from
     the solved joint positions (the solver itself is unchanged): the pose of the viewport
     and the bake from the Web Worker (Solver.prototype._onMsg and .bake) and every solve
     of the UI-thread copy (MotionEditor.internals.Lo: the automation API, the fallback).
     A pose gets diagnostics { type: "mat", ci, eff: <part>, value: <depth>, pos, msg,
     ring } (the visible errors, the status bar and the viewport show them); a bake gets
     issues { f, type: "mat", ci, eff, msg, value }, so the VALIDATION REPORT, the ruler
     marks, api.validate and motion_metadata.json list them as frame ranges.
     The viewport marks each part below the mat with an orange ring on the mat (where its
     volume crosses the mat) and a line down to it, on the frames where it occurs.

   Push apart
     Every "intersect" and "mat" range of the VALIDATION REPORT has a button (Push apart,
     Lift). It adds one additive track to the wrestler that moves, as one undo step
     (reason "push-apart"), and bakes again:
       name     "Push apart: <limb> <first>-<last>" or "Lift: <part> <first>-<last>"
       target   one channel: the hand or foot target of the limb (hand_l.pos, foot_r.pos),
                its elbow or knee direction (hand_l.swivel, foot_r.swivel), or the pelvis
                offset (pelvis.pos)
       keys     the offset on as few frames of the range as reproduce the needed offset
                on every frame (spline of the editor)
       weight   track.weight 0 outside the range and its ease, an ease in and out (ease
                in-out keys) of EASE_S seconds, longer for a large move (the part moves at
                most about SPEED, the ease is at most EASE_MAX_S), 100 % on the range
     The offset of each frame is found with the UI-thread solver: the channel is moved
     along the direction that separates the two segments (mat: straight up) until the
     overlap is AIM x the report threshold (mat: the volume touches the mat); the result is
     solved with the track in place, and frames still above ACCEPT x the threshold (mat:
     MAT_ACCEPT x TOLERANCE) get keys of their own.
     Candidates, in order of preference. Intersections: a limb before the torso or the
     head; a limb whose hand or foot no contact holds before one that is held; then the
     smaller, more distal segment (hand, forearm, foot, shin, upper arm, thigh); then the
     wrestler who is not the solve-priority driver; the limb channels of both wrestlers
     come before the pelvis. A part below the mat: its own limb channels, then the pelvis.
     The first candidate that clears the range without a new problem on the frames of the
     track is used, else the one that clears it with the fewest such frames, else the one
     that leaves the least overlap.

   Automation: api.pushApart(rangeIndex, { mover, channel, dryRun }) and
   api.matCheck(frame); the global MotionEditorMatCheck. Short names read from `core` are
   minified identifiers of the 1.0 bundle (editor-src/build.mjs and
   editor-src/patches/21-matcheck.mjs).
   ===================================================================================== */
var MotionEditorMatCheck = (() => {
  "use strict";
  const core = MotionEditor.internals;
  const X = EXT12;
  const app = core.T, Solver = core.nf;
  const live = name => (...a) => core[name](...a);
  const emitCore = live("Ze"), commit = live("$e"), toast = live("at"), btn = live("Ie"), evalAt = live("an"),
    evalChannel = live("UM"), newId = live("Na"), setFrame = live("Gt"), contactWeight = live("lc"), issueRanges = live("Ou");
  const report = (what, err) => console.error(`Motion Editor 1.2 mat check: ${what}`, err);
  const FLAG = "__matChecked";

  // ---- settings -------------------------------------------------------------------------------------------
  const TOLERANCE = 1.5;                    // cm (x rig scale): a mat depth up to this is not reported
  const EASE_S = 0.1;                       // s: ease of a Push apart track into and out of its range ...
  const SPEED = 150;                        // cm/s: ... longer for a large move, so that the part moves at most this fast ...
  const EASE_MAX_S = 0.4;                   // s: ... and at most this long
  const EASE = [0.42, 0, 0.58, 1];          // "ease in-out" of the core
  const AIM = 0.5;                          // intersections are pushed to this fraction of the report threshold
  const ACCEPT = 0.9;                       // ... and a frame counts as clear at or below this fraction
  const MAT_ACCEPT = 0.5;                   // a lifted part counts as clear at this fraction of TOLERANCE
  const MAX_PUSH = 60;                      // cm: the largest move of a target or the pelvis that is tried
  const MAX_TURN = 90;                      // degrees: the largest turn of an elbow or knee direction that is tried
  const COLOR = "#fb923c";
  const PALETTE = ["#fb923c", "#38bdf8", "#f472b6", "#a3e635", "#fbbf24", "#c084fc", "#2dd4bf", "#f87171"];

  // ---- small vector and quaternion helpers -------------------------------------------------------------
  const finite = Number.isFinite;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const unit = (a, fallback = null) => { const l = len(a); return l > 1e-9 ? mul(a, 1 / l) : fallback; };
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qconj = q => [-q[0], -q[1], -q[2], q[3]];
  const qrot = (q, v) => {
    const x = q[0], y = q[1], z = q[2], w = q[3];
    const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
  };
  // Rotation of a world vector into the space of a root-relative channel (hand / foot targets, pelvis
  // offset): those channels are expressed in the axes of the root, which turns about Y by root.yaw.
  const unyaw = (deg, v) => { const a = -deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]]; };
  const word = side => (side === "l" ? "left" : "right");
  const range = (a, b) => { const out = []; for (let f = a; f <= b; f++) out.push(f); return out; };

  // ---- body volumes of a rig (cached per rig object) -----------------------------------------------------------
  const volumeCache = new WeakMap();
  function volumesOf(rig) {
    let list = volumeCache.get(rig);
    if (list) return list;
    list = [];
    const s = rig.scale || 1, P = rig.skel.pos, segs = rig.segments || [], m = rig.map || {};
    const segR = (tag, a, def) => { const g = segs.find(x => x.tag === tag && (a === undefined || x.a === a)) || segs.find(x => x.tag === tag); return g ? g.r : def * s; };
    const put = (part, label, bone, r, off = null) => { if (bone >= 0 && r > 0) list.push({ part, label, bone, r, off }); };
    put("head", "head", m.head, segR("head", undefined, 10), [0, 9 * s, 0]);
    if (rig.chest >= 0 && rig.chest !== m.pelvis) put("chest", "chest", rig.chest, 0.8 * segR("torso", rig.chest, 12.6));
    put("pelvis", "pelvis", m.pelvis, 0.8 * segR("torso", m.pelvis, 14));
    for (const side of ["l", "r"]) {
      const d = rig.sides && rig.sides[side];
      if (!d) continue;
      const w = word(side);
      put(`shoulder_${side}`, `${w} shoulder`, d.upperarm, segR(`upperarm_${side}`, undefined, 4.8));
      put(`elbow_${side}`, `${w} elbow`, d.lowerarm, segR(`lowerarm_${side}`, undefined, 4));
      const hr = segR(`hand_${side}`, undefined, 3.5);
      put(`hand_${side}`, `${w} hand`, d.hand, hr);
      if (d.hand >= 0 && Array.isArray(d.handDir)) put(`hand_${side}`, `${w} hand`, d.hand, 0.75 * hr, mul(d.handDir, 8 * s));
      put(`knee_${side}`, `${w} knee`, d.calf, segR(`calf_${side}`, undefined, 5.5));
      if (d.foot >= 0) {
        const fr = segR(`foot_${side}`, undefined, 4.5), ankleH = finite(d.ankleH) ? d.ankleH : 8 * s;
        const sole = P[d.foot][1] - ankleH;                                         // the sole in the rest pose
        const toes = d.ball >= 0 ? sub(P[d.ball], P[d.foot]) : (d.ballOff || [0, -0.8 * ankleH, 13 * s]);
        // the heel: on the sole, behind the ankle by a fifth of the length of the foot (away from the toes)
        const heelR = 0.8 * fr, flat = Math.hypot(toes[0], toes[2]), back = 0.2 * Math.max(4 * s, flat);
        const bx = flat > 1e-6 ? -toes[0] / flat * back : 0, bz = flat > 1e-6 ? -toes[2] / flat * back : -back;
        put(`foot_${side}`, `${w} foot`, d.foot, heelR, [bx, heelR - ankleH, bz]);
        const ballY = P[d.foot][1] + toes[1] - sole;
        const ballR = Math.min(6 * s, Math.max(2 * s, ballY));
        if (d.ball >= 0) put(`foot_${side}`, `${w} foot`, d.ball, ballR);
        else put(`foot_${side}`, `${w} foot`, d.foot, ballR, toes);
      }
    }
    volumeCache.set(rig, list);
    return list;
  }

  // The rigs of the wrestlers on screen, or null while one is missing.
  function currentRigs() {
    const R = app.rigs;
    if (!Array.isArray(R) || !app.project || R.length !== app.project.chars.length) return null;
    const rigs = R.map(x => x && x.rig);
    return rigs.every(r => r && r.skel && r.n > 0) ? rigs : null;
  }
  const floatsOf = rigs => rigs.reduce((n, r) => n + r.n * 7, 0);
  const offsetsOf = rigs => { const o = []; let n = 0; for (const r of rigs) { o.push(n); n += r.n * 7; } return o; };

  // Depth of every part of every wrestler in a solved pose (positions and rotations as the solver writes
  // them: 7 floats per bone, position then world rotation). One entry per part: the deeper volume.
  function partsOf(buf, base, rigs) {
    const out = [];
    let o = base;
    rigs.forEach((rig, ci) => {
      const tol = TOLERANCE * (rig.scale || 1), best = new Map();
      for (const v of volumesOf(rig)) {
        const i = o + v.bone * 7;
        let x = buf[i], y = buf[i + 1], z = buf[i + 2];
        if (v.off) {
          const D = qmul([buf[i + 3], buf[i + 4], buf[i + 5], buf[i + 6]], qconj(rig.skel.quat[v.bone])), d = qrot(D, v.off);
          x += d[0]; y += d[1]; z += d[2];
        }
        const depth = v.r - y, b = best.get(v.part);
        if (!b || depth > b.depth) best.set(v.part, { ci, part: v.part, label: v.label, depth, y, r: v.r, pos: [x, y, z], tol });
      }
      out.push(...best.values());
      o += rig.n * 7;
    });
    return out;
  }
  const isReported = p => p.depth > p.tol;
  const messageOf = p => `${p.label} ${p.depth.toFixed(1)} cm below the mat`;
  function diagOf(p) {
    const ring = Math.abs(p.y) < p.r ? Math.sqrt(p.r * p.r - p.y * p.y) : p.r;
    return { type: "mat", ci: p.ci, eff: p.part, value: p.depth, pos: p.pos, msg: messageOf(p), ring: { x: p.pos[0], z: p.pos[2], r: Math.max(1.5, ring) } };
  }

  // Adds the mat problems to a solved pose ("pose": diag) or a bake ("baked": issues), once.
  function addMat(m) {
    if (!m || typeof m !== "object" || m[FLAG]) return m;
    if (m.t !== "pose" && m.t !== "baked") return m;
    try { Object.defineProperty(m, FLAG, { value: true }); } catch (err) { return m; }
    const rigs = currentRigs();
    if (!rigs || !m.buf) return m;
    const per = floatsOf(rigs);
    if (m.t === "pose") {
      if (m.buf.length !== per || !Array.isArray(m.diag)) return m;
      for (const p of partsOf(m.buf, 0, rigs)) if (isReported(p)) m.diag.push(diagOf(p));
    } else {
      if (m.per !== per || !Array.isArray(m.issues) || !(m.count > 0)) return m;
      const step = m.step || 1, from = m.from || 0;
      for (let k = 0; k < m.count; k++) {
        const f = from + k * step;
        for (const p of partsOf(m.buf, k * per, rigs)) if (isReported(p)) m.issues.push({ f, type: "mat", ci: p.ci, eff: p.part, msg: messageOf(p), value: p.depth });
      }
    }
    return m;
  }
  const safeAdd = m => { try { addMat(m); } catch (err) { report("a pose could not be checked against the mat", err); } return m; };

  // ---- the check on every path of the solver (installed while the file loads) ---------------------------------------
  // UI-thread copy: the automation API (solveNow, bakeNow), contact capture and the fallback without a worker.
  const Lo0 = core.Lo;
  core.Lo = function (msg, post) {
    return Lo0(msg, (m, transfer) => { if (m && (m.t === "pose" || m.t === "baked")) safeAdd(m); return post(m, transfer); });
  };
  // The worker: poses of the viewport and the bakes of Bake & Export.
  const onMsg0 = Solver.prototype._onMsg;
  Solver.prototype._onMsg = function (m) { if (m && m.t === "pose") safeAdd(m); return onMsg0.call(this, m); };
  const bake0 = Solver.prototype.bake;
  Solver.prototype.bake = function (...args) { return bake0.apply(this, args).then(safeAdd); };

  // ---- mat check of one frame (automation) ------------------------------------------------------------------
  function solveNow(frame) {
    let out = null;
    core.Lo(app.solver.initMsg, () => {});
    core.Lo({ t: "solve", id: -1, rev: app.solver.rev, frame, quality: "full", overrides: null }, m => { out = m; });
    return out;
  }
  // Depth of every part of both wrestlers on a frame: { frame, tolerance, parts: [{ char, eff, label, depth, y, r, reported }] }.
  function matCheck(frame = Math.round(app.frame)) {
    const rigs = currentRigs();
    if (!rigs) throw new Error("The characters are not loaded yet.");
    const m = solveNow(frame);
    return {
      frame, tolerance: TOLERANCE,
      parts: partsOf(m.buf, 0, rigs).map(p => ({ char: app.project.chars[p.ci].id, eff: p.part, label: p.label, depth: +p.depth.toFixed(2),
        y: +p.y.toFixed(2), r: +p.r.toFixed(2), tolerance: +p.tol.toFixed(2), reported: isReported(p) })),
    };
  }

  // ---- viewport marks ----------------------------------------------------------------------------------
  function drawMarks(vp, pose) {
    if (!pose || !Array.isArray(pose.diag) || !vp.overlay) return;
    const THREE = core.ya, group = vp.overlay;
    for (const d of pose.diag) {
      if (d.type !== "mat" || !d.ring) continue;
      const r = d.ring.r;
      const ring = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.5, r - 0.9), r + 0.3, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: COLOR, transparent: true, opacity: 0.95, depthTest: false, side: THREE.DoubleSide }));
      ring.position.set(d.ring.x, 0.25, d.ring.z);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: COLOR, transparent: true, opacity: 0.28, depthTest: false, side: THREE.DoubleSide }));
      disc.position.set(d.ring.x, 0.2, d.ring.z);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(d.pos[0], d.pos[1], d.pos[2]), new THREE.Vector3(d.pos[0], 0.25, d.pos[2])]),
        new THREE.LineBasicMaterial({ color: COLOR, transparent: true, depthTest: false }));
      for (const o of [ring, disc, line]) { o.renderOrder = 16; o.userData.mat = { ci: d.ci, eff: d.eff }; group.add(o); }
    }
  }
  function wrapViewport() {
    const vp = window.__editor && window.__editor.vp;
    if (!vp || typeof vp.rebuildOverlay !== "function" || vp.__matMarks) return;
    const rebuild0 = vp.rebuildOverlay;
    vp.rebuildOverlay = function (pose) {
      const r = rebuild0.call(this, pose);
      try { drawMarks(this, pose); } catch (err) { report("the mat marks could not be drawn", err); }
      return r;
    };
    vp.__matMarks = true;
    if (app.pose) { try { vp.applyPose(app.pose); } catch (err) { report("the viewport could not be refreshed", err); } }
  }

  // ---- geometry of the intersection check ---------------------------------------------------------------------
  // Closest points of the segments [p0, p1] and [q0, q1] (the arithmetic of the core's check).
  function closest(p0, p1, q0, q1) {
    const d1 = sub(p1, p0), d2 = sub(q1, q0), r = sub(p0, q0), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
    let s, t;
    if (a <= 1e-9 && e <= 1e-9) { s = 0; t = 0; }
    else if (a <= 1e-9) { s = 0; t = Math.min(1, Math.max(0, f / e)); }
    else {
      const c = dot(d1, r);
      if (e <= 1e-9) { t = 0; s = Math.min(1, Math.max(0, -c / a)); }
      else {
        const b = dot(d1, d2), den = a * e - b * b;
        s = den > 1e-9 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); }
        else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
      }
    }
    const P = add(p0, mul(d1, s)), Q = add(q0, mul(d2, t));
    return { P, Q, d: len(sub(P, Q)) };
  }
  const posAt = (buf, o, bone) => [buf[o + bone * 7], buf[o + bone * 7 + 1], buf[o + bone * 7 + 2]];
  // Deepest overlap of the segments tagged ta (wrestler a) and tb (wrestler b): { depth, rsum, pa, pb }.
  function pairOf(buf, rigs, offs, a, ta, b, tb) {
    let best = null;
    for (const sa of rigs[a].segments.filter(g => g.tag === ta)) for (const sb of rigs[b].segments.filter(g => g.tag === tb)) {
      const c = closest(posAt(buf, offs[a], sa.a), posAt(buf, offs[a], sa.b), posAt(buf, offs[b], sb.a), posAt(buf, offs[b], sb.b));
      const depth = sa.r + sb.r - c.d;
      if (!best || depth > best.depth) best = { depth, rsum: sa.r + sb.r, pa: c.P, pb: c.Q,
        lowA: Math.min(posAt(buf, offs[a], sa.a)[1], posAt(buf, offs[a], sa.b)[1]) - sa.r, lowB: Math.min(posAt(buf, offs[b], sb.a)[1], posAt(buf, offs[b], sb.b)[1]) - sb.r };
    }
    return best;
  }

  // ---- what a range of the report is about ----------------------------------------------------------------
  const SEG_RANK = { hand: 0, lowerarm: 1, foot: 2, calf: 3, upperarm: 4, thigh: 5, head: 8, torso: 9 };
  const SEG_WORD = { hand: "hand", lowerarm: "forearm", foot: "foot", calf: "shin", upperarm: "upper arm", thigh: "thigh", head: "head", torso: "torso" };
  const segLabel = tag => { const [k, s] = tag.split("_"); return s ? `${word(s)} ${SEG_WORD[k] || k}` : SEG_WORD[k] || k; };
  const ARM = ["hand", "lowerarm", "upperarm"], LEG = ["foot", "calf", "thigh"];
  const effectorOf = tag => { const [k, s] = tag.split("_"); return ARM.includes(k) ? `hand_${s}` : LEG.includes(k) ? `foot_${s}` : null; };
  // The channels that can move a segment, in order of preference: the upper arm and the thigh turn about the line
  // from the shoulder or hip to the hand or foot first (the elbow or knee direction: the hand or foot stays), the
  // other limb segments move with their hand or foot target first; the trunk moves with the pelvis.
  const segChannels = tag => {
    const [k] = tag.split("_"), e = effectorOf(tag);
    if (!e) return ["pelvis.pos"];
    if (k === "upperarm" || k === "thigh") return [`${e}.swivel`, `${e}.pos`, "pelvis.pos"];
    if (k === "lowerarm" || k === "calf") return [`${e}.pos`, `${e}.swivel`, "pelvis.pos"];
    return [`${e}.pos`, "pelvis.pos"];
  };
  const MAT_CHANNELS = { hand: s => [`hand_${s}.pos`, "pelvis.pos"], elbow: s => [`hand_${s}.pos`, `hand_${s}.swivel`, "pelvis.pos"],
    knee: s => [`foot_${s}.pos`, `foot_${s}.swivel`, "pelvis.pos"], foot: s => [`foot_${s}.pos`, "pelvis.pos"], shoulder: () => ["pelvis.pos"],
    head: () => ["pelvis.pos"], chest: () => ["pelvis.pos"], pelvis: () => ["pelvis.pos"] };
  const channelLabel = id => (id === "pelvis.pos" ? "pelvis offset"
    : `${word(id[5])} ${id.slice(0, 4)} ${id.endsWith(".swivel") ? (id.startsWith("hand") ? "elbow direction" : "knee direction") : "target"}`);
  // Size of a move in cm, for the length of the ease: a swivel in degrees counts about 0.7 cm per degree.
  const moveSize = v => (Array.isArray(v) ? len(v) : Math.abs(v) * 0.7);
  const partLabel = part => { const [k, s] = part.split("_"); return s ? `${word(s)} ${k}` : k; };

  // A contact of wrestler ci on its hand or foot of a limb (or a pin of its elbow or knee) that acts on a frame of [a, b].
  function heldBy(ci, tag, a, b) {
    const e = effectorOf(tag);
    if (!e) return false;
    const side = e.slice(-1), joint = e.startsWith("hand") ? `elbow_${side}` : `knee_${side}`, id = app.project.chars[ci].id;
    return (app.project.contacts || []).some(c => c.enabled !== false && c.char === id && (c.eff === e || c.eff === joint)
      && range(a, b).some(f => contactWeight(c, f) > 0.5));
  }
  // The wrestler solved first (solve priority); -1 when there is only one.
  function driverIndex() {
    const chars = app.project.chars;
    if (chars.length < 2) return -1;
    return chars.map((c, i) => [c.priority ?? i, i]).sort((x, y) => x[0] - y[0])[0][1];
  }
  const charIndexOf = v => {
    const chars = app.project.chars;
    if (finite(v)) return v >= 0 && v < chars.length ? v : -1;
    if (typeof v === "string") return chars.findIndex(c => c.id === v || c.name === v);
    return -1;
  };

  // The ranges of the report: the last bake when it is current, else a validation of every frame.
  function currentRanges() {
    const b = app.baked;
    if (!(b && b.projectRev === X.rev && Array.isArray(b.issues))) window.__editor.api.validate({ step: 1 });
    return issueRanges(app.baked.issues, app.baked.step || 1);
  }

  // ---- Push apart ---------------------------------------------------------------------------------------------
  // A solver on the UI thread for a project of its own (compiled with its tracks and stages). The UI-thread copy
  // of the solver holds one project at a time, so a solver initialises it again when another one was used last.
  let activeSolver = null;
  function solverFor(project, rigsMsg) {
    const S = {
      compiled: X.compileIsolated(project),
      solve(frame, overrides = null) {
        if (activeSolver !== S) { core.Lo({ t: "init", rev: -1, project: S.compiled, rigs: rigsMsg }, () => {}); activeSolver = S; }
        let out = null;
        core.Lo({ t: "solve", id: -1, rev: -1, frame, quality: "full", overrides: overrides && overrides.length ? overrides : null }, m => { out = m; });
        return out;
      },
    };
    return S;
  }
  // Problems of a pose by their key in the report (wrestler, type, part, message without numbers).
  const problemKey = d => `${d.ci}|${d.type}|${d.eff}|${String(d.msg).replace(/[-\d.]+/g, "#")}`;
  const problemsOf = out => new Set(out.diag.filter(d => d.type !== "info").map(problemKey));

  // The fix of one range of the report. Returns { ok, ... }; with { dryRun: true } the track is not added.
  function pushApart(h, opts = {}) {
    const p = app.project, rigs = currentRigs();
    if (!rigs || !app.solver || !app.solver.initMsg) return { ok: false, error: "The characters are not loaded yet." };
    if (!h || (h.type !== "intersect" && h.type !== "mat")) return { ok: false, error: "Push apart fixes body intersections and parts below the mat only." };
    const fps = p.fps || 60, last = Math.round(p.length);
    const start = Math.max(0, Math.round(h.start)), end = Math.min(last, Math.round(h.end));
    if (!(end >= start)) return { ok: false, error: "The range lies outside the clip." };
    // The ease takes EASE_S, longer for a large move (at most EASE_MAX_S): a part does not move faster than SPEED.
    const easeOf = size => Math.min(Math.round(EASE_MAX_S * fps), Math.max(2, Math.round(fps * Math.max(EASE_S, size / SPEED))));
    const offs = offsetsOf(rigs), rigsMsg = app.solver.initMsg.rigs, frames = range(start, end);
    const windowOf = E => range(Math.max(0, start - E), Math.min(last, end + E));
    const widest = windowOf(easeOf(Infinity));
    try {
      const S0 = solverFor(p, rigsMsg);

      // ---- the target: what is measured on a pose
      let target;
      if (h.type === "intersect") {
        const ci = h.ci, m = /into the opponent's (.+)$/.exec(h.msg || "");
        if (!m || !rigs[ci]) return { ok: false, error: "The range does not name the opponent's body part." };
        const ta = h.eff, tb = m[1].replace(" ", "_");
        // the opponent: the other wrestler whose part overlaps most on the peak frame
        const peak = S0.solve(Math.min(end, Math.max(start, Math.round(h.peak ?? start))));
        let cb = -1, deepest = -Infinity;
        rigs.forEach((r, k) => { if (k === ci) return; const q = pairOf(peak.buf, rigs, offs, ci, ta, k, tb); if (q && q.depth > deepest) { deepest = q.depth; cb = k; } });
        if (cb < 0) return { ok: false, error: "The opponent's body part was not found." };
        const tol = rigs[ci].profile && finite(rigs[ci].profile.penetrationTolerance) ? rigs[ci].profile.penetrationTolerance : 0.6;
        target = { kind: "intersect", a: { ci, tag: ta }, b: { ci: cb, tag: tb }, measure: buf => pairOf(buf, rigs, offs, ci, ta, cb, tb), limit: q => tol * q.rsum };
      } else {
        const ci = h.ci, part = h.eff;
        if (!rigs[ci] || !volumesOf(rigs[ci]).some(v => v.part === part)) return { ok: false, error: "The part of the range is not known." };
        target = { kind: "mat", ci, part, measure: buf => partsOf(buf, 0, rigs).find(x => x.ci === ci && x.part === part), limit: q => q.tol };
      }
      const depthOf = buf => { const q = target.measure(buf); return q ? q.depth : -Infinity; };
      const verb = target.kind === "mat" ? "Lift" : "Push apart";

      // ---- the state before: one solve per frame of the widest window
      const before = new Map();
      for (const f of widest) {
        const out = S0.solve(f), q = target.measure(out.buf);
        before.set(f, { q, depth: q ? q.depth : -Infinity, keys: problemsOf(out) });
      }
      const peakF = frames.reduce((a, f) => (before.get(f).depth > before.get(a).depth ? f : a), frames[0]);
      const limit = target.limit(before.get(peakF).q);
      const aim = target.kind === "intersect" ? AIM * limit : 0;
      const accept = (target.kind === "intersect" ? ACCEPT : MAT_ACCEPT) * limit;
      if (!(before.get(peakF).depth > accept)) return { ok: false, error: `Frames ${start}–${end} are already clear.` };

      // ---- candidates: which wrestler moves, through which channel (in order of preference)
      let candidates = [];
      if (target.kind === "intersect") {
        const drv = driverIndex();
        let movers = [target.a, target.b].map((x, i) => ({ ci: x.ci, tag: x.tag, mine: i === 0, other: i === 0 ? target.b : target.a,
          held: heldBy(x.ci, x.tag, start, end) ? 1 : 0, rank: SEG_RANK[x.tag.split("_")[0]] ?? 7, driver: x.ci === drv ? 1 : 0 }));
        if (opts.mover !== undefined && opts.mover !== null) {
          const want = charIndexOf(opts.mover);
          movers = movers.filter(x => x.ci === want);
          if (!movers.length) return { ok: false, error: `The wrestler “${opts.mover}” is not part of this intersection.` };
        }
        movers.sort((x, y) => (x.held - y.held) || (x.rank - y.rank) || (x.driver - y.driver));
        for (const mv of movers) for (const id of segChannels(mv.tag)) candidates.push({ ...mv, id, label: segLabel(mv.tag) });
        candidates.sort((x, y) => (x.id === "pelvis.pos") - (y.id === "pelvis.pos"));          // limb channels first, in mover order
      } else {
        const [k, s] = target.part.split("_");
        candidates = (MAT_CHANNELS[k] || (() => ["pelvis.pos"]))(s).map(id => ({ ci: target.ci, tag: target.part, id, label: partLabel(target.part) }));
      }
      if (opts.channel) {
        candidates = candidates.filter(x => x.id === opts.channel);
        if (!candidates.length) return { ok: false, error: `The channel “${opts.channel}” cannot move this part.` };
      }

      // ---- direction of the push (world): away from the opponent's segment, blended with the mean direction of
      // the range so that the push keeps one side; a mat part goes straight up
      const separation = (cand, q) => (q ? unit(cand.mine ? sub(q.pa, q.pb) : sub(q.pb, q.pa)) : null);
      for (const cand of candidates) {
        if (target.kind !== "intersect") continue;
        let s = [0, 0, 0];
        for (const f of frames) { const n = separation(cand, before.get(f).q); if (n) s = add(s, mul(n, Math.max(0.1, before.get(f).depth))); }
        cand.avg = unit(s, [0, 0, 1]);
        if (cand.avg[1] < 0) cand.avg = unit([cand.avg[0], 0, cand.avg[2]], [0, 0, 1]);
      }
      const dirOf = (cand, f) => {
        if (target.kind === "mat") return [0, 1, 0];
        const q = before.get(f).q, n0 = separation(cand, q);
        let n = unit(n0 ? add(n0, cand.avg) : cand.avg, cand.avg);
        if (n[1] < 0 && q && (cand.mine ? q.lowA : q.lowB) < 25) n = unit([n[0], 0, n[2]], cand.avg);   // not down into the mat
        return n;
      };
      // Channel values are vec3 (targets, pelvis offset: cm in the axes of the root) or numbers (swivel: degrees).
      const isNum = cand => X.control(cand.id).type === "num";
      const zeroOf = cand => (isNum(cand) ? 0 : [0, 0, 0]);
      const vadd = (a, b) => (Array.isArray(a) ? add(a, b) : a + b);
      const vmul = (a, s) => (Array.isArray(a) ? mul(a, s) : a * s);
      const vlen = a => (Array.isArray(a) ? len(a) : Math.abs(a));
      const vdot = (a, b) => (Array.isArray(a) ? dot(a, b) : a * b);
      const vround = a => (Array.isArray(a) ? a.map(x => +x.toFixed(3)) : +a.toFixed(3));
      // Depth on frame f with the channel moved by s along dirC (channel space), on top of the composite of solver S.
      const probe = (S, cand, f, dirC, s) => {
        const v = vadd(evalAt(S.compiled.chars[cand.ci], cand.id, f), vmul(dirC, s));
        return depthOf(S.solve(f, [{ ci: cand.ci, id: cand.id, v, mode: "key" }]).buf);
      };
      // A swivel turns either way: the sign that reduces the depth on the peak frame.
      const signOf = cand => {
        if (cand.sign === undefined) {
          const d0 = before.get(peakF).depth, up = probe(S0, cand, peakF, 1, 10), down = probe(S0, cand, peakF, -1, 10);
          cand.sign = Math.min(up, down) < d0 - 0.05 ? (up <= down ? 1 : -1) : 1;
        }
        return cand.sign;
      };
      // The smallest move along the direction that brings frame f to `aim`: { s, depth, ok, dirC }.
      function search(S, cand, f, d0, guess) {
        const num = isNum(cand), max = num ? MAX_TURN : MAX_PUSH;
        const dirC = num ? signOf(cand) : unyaw(evalAt(S.compiled.chars[cand.ci], "root.yaw", f), dirOf(cand, f));
        if (d0 <= aim) return { s: 0, depth: d0, ok: true, dirC };
        let lo = 0, hi = Math.min(max, Math.max(1, guess || (d0 - aim) * (num ? 2 : 1))), dhi, best = { s: 0, depth: d0 }, prev = d0, flat = 0;
        for (;;) {
          dhi = probe(S, cand, f, dirC, hi);
          if (dhi < best.depth) best = { s: hi, depth: dhi };
          if (dhi <= aim) break;
          flat = Math.abs(prev - dhi) < 0.05 ? flat + 1 : 0;
          if (hi >= max || flat >= 2 || (hi >= 8 && dhi > d0 + 0.5)) return { s: best.s, depth: best.depth, ok: false, dirC };
          lo = hi; prev = dhi; hi = Math.min(max, hi * 1.7);
        }
        for (let k = 0; k < 7 && hi - lo > 0.2; k++) {
          const mid = (lo + hi) / 2, dm = probe(S, cand, f, dirC, mid);
          if (dm <= aim) { hi = mid; dhi = dm; } else lo = mid;
        }
        return { s: hi, depth: dhi, ok: true, dirC };
      }

      // ---- the plan of one candidate: offsets, keys, the track, and the check with the track in place
      const weightChannel = E => ({ interp: "linear", keys: end > start
        ? [{ f: start - E, v: 0, e: EASE.slice() }, { f: start, v: 100 }, { f: end, v: 100, e: EASE.slice() }, { f: end + E, v: 0 }]
        : [{ f: start - E, v: 0, e: EASE.slice() }, { f: start, v: 100, e: EASE.slice() }, { f: start + E, v: 0 }] });
      function plan(cand) {
        const type = isNum(cand) ? "num" : "vec3", need = new Map();
        let guess = null;
        for (const f of frames) {
          const r = search(S0, cand, f, before.get(f).depth, guess);
          need.set(f, vmul(r.dirC, r.s));
          if (r.s > 0) guess = r.s;
        }
        // keys: as few as reproduce the needed offset on every frame of the range
        const keyFrames = new Set([start, end, frames.reduce((a, f) => (vlen(need.get(f)) > vlen(need.get(a)) ? f : a), start)]);
        const channelOf = () => ({ keys: [...keyFrames].sort((a, b) => a - b).map(f => ({ f, v: vround(need.get(f)) })) });
        const shortfall = (ch, f) => {
          const want = need.get(f), w = vlen(want);
          return w < 0.05 ? 0 : w - vdot(evalChannel(ch, zeroOf(cand), f, type), want) / w;
        };
        for (let guard = 0; guard < frames.length; guard++) {
          const ch = channelOf();
          let worst = null, wv = 0;
          for (const f of frames) { const s = shortfall(ch, f); if (s > Math.max(0.25, 0.05 * vlen(need.get(f))) && s > wv) { wv = s; worst = f; } }
          if (worst === null) break;
          keyFrames.add(worst);
        }
        const c = p.chars[cand.ci], mineTracks = (p.tracks || []).filter(t => t && t.char === c.id), used = new Set(mineTracks.map(t => t.color));
        const other = target.kind === "intersect" ? p.chars[cand.other.ci] : null;
        const track = {
          id: newId("trk"), name: `${verb}: ${cand.label} ${start}–${end}`, char: c.id, enabled: true, mute: false, solo: false, locked: false,
          mode: "additive", weight: 1, targets: [cand.id], channels: {}, color: used.has(COLOR) ? PALETTE.find(x => !used.has(x)) || COLOR : COLOR,
          note: target.kind === "mat"
            ? `Made by Lift (validation report): ${c.name}'s ${cand.label} out of the mat on frames ${start}–${end}, through the ${channelLabel(cand.id)}.`
            : `Made by Push apart (validation report): ${c.name}'s ${cand.label} out of ${other ? other.name : "the opponent"}'s ${segLabel(cand.other.tag)} on frames ${start}–${end}, through the ${channelLabel(cand.id)}.`,
        };
        if (mineTracks.some(t => t.enabled !== false && t.solo)) track.solo = true;          // a soloed wrestler plays soloed tracks only
        let E = 2;
        const build = () => {
          E = easeOf(Math.max(...frames.map(f => moveSize(need.get(f)))));
          track.channels = { [cand.id]: channelOf(), "track.weight": weightChannel(E) };
        };
        build();
        // the check; frames still above `accept` get keys of their own with the extra move they need
        let after = null, win = null;
        for (let round = 0; ; round++) {
          const S1 = solverFor({ ...p, tracks: [...(p.tracks || []), track] }, rigsMsg), res = new Map();
          win = windowOf(E);
          for (const f of win) { const out = S1.solve(f); res.set(f, { depth: depthOf(out.buf), keys: problemsOf(out) }); }
          after = res;
          const failing = frames.filter(f => res.get(f).depth > accept);
          if (!failing.length || round >= 4) break;
          for (const f of failing) {
            const r = search(S1, cand, f, res.get(f).depth, null), own = evalChannel(track.channels[cand.id], zeroOf(cand), f, type);
            need.set(f, vadd(own, vmul(r.dirC, r.s * 1.05)));
            keyFrames.add(f);
          }
          build();
        }
        const afterDepth = frames.reduce((a, f) => Math.max(a, after.get(f).depth), -Infinity);
        const still = frames.filter(f => after.get(f).depth > limit);
        // frames of the window on which the validation reports a problem that it did not report there before
        const appeared = win.filter(f => [...after.get(f).keys].some(k => !before.get(f).keys.has(k)));
        return { cand, track, E, keys: [...keyFrames].sort((a, b) => a - b), afterDepth, still, appeared };
      }

      // ---- choose: the first candidate (in the order above) that clears the range without a new problem; else
      // the one that clears it with the fewest frames of new problems; else the one that leaves the least overlap
      const d0 = before.get(peakF).depth;
      let best = null;
      const better = (x, y) => {
        if (!y) return true;
        const cx = x.still.length === 0, cy = y.still.length === 0;
        if (cx !== cy) return cx;
        return cx ? x.appeared.length < y.appeared.length : x.afterDepth < y.afterDepth - 0.25;
      };
      for (const cand of candidates) {
        const r = search(S0, cand, peakF, d0, null);
        if (!r.ok && r.depth >= d0 - 0.5) continue;                       // this channel cannot move the part
        const pl = plan(cand);
        if (!(pl.afterDepth < d0 - 0.25)) continue;
        if (better(pl, best)) best = pl;
        if (best.still.length === 0 && best.appeared.length === 0) break;
      }
      if (!best) {
        return { ok: false, error: target.kind === "mat" ? `The ${partLabel(target.part)} cannot be lifted through its target, its ${target.part.startsWith("knee") ? "knee" : "elbow"} direction or the pelvis (a contact may hold it).`
          : "Neither body part can be moved out through its hand or foot target, its elbow or knee direction or the pelvis (contacts may hold them)." };
      }
      const beforeDepth = frames.reduce((a, f) => Math.max(a, before.get(f).depth), -Infinity);
      const { cand, track } = best;
      const result = {
        ok: true, dryRun: !!opts.dryRun, track: track.id, name: track.name, char: track.char, channel: cand.id, part: cand.tag, kind: target.kind,
        frames: [start, end], ease: [start - best.E, end + best.E], keys: best.keys,
        before: +beforeDepth.toFixed(2), after: +best.afterDepth.toFixed(2), threshold: +limit.toFixed(2), clear: best.still.length === 0, stillReported: best.still,
        newProblems: best.appeared.length, newProblemFrames: best.appeared,
      };
      if (opts.dryRun) return result;
      (p.tracks = p.tracks || []).push(track);
      commit("push-apart");
      return result;
    } finally {
      activeSolver = null;
      try { core.Lo(app.solver.initMsg, () => {}); } catch (err) { report("the UI-thread solver could not be reset", err); }
    }
  }

  // Push apart of range i of the report (api.validate().ranges, the same order as the VALIDATION REPORT).
  function pushApartIndex(i, opts = {}) {
    const list = currentRanges(), h = list[i];
    if (!h) return { ok: false, error: `There is no range ${i} in the validation report (${list.length} ranges).` };
    return pushApart(h, opts);
  }

  // ---- the buttons of the VALIDATION REPORT -------------------------------------------------------------------
  let busy = false;
  async function fixFromReport(h) {
    if (busy) return;
    busy = true;
    let res;
    try { res = pushApart(h); }
    catch (err) { report("Push apart failed", err); res = { ok: false, error: err.message }; }
    finally { busy = false; }
    if (!res.ok) { toast(res.error, "warn"); return res; }
    const c = app.project.chars.find(x => x.id === res.char);
    setFrame(Math.round(h.peak ?? res.frames[0]));
    const tail = res.clear ? `Frames ${res.frames[0]}–${res.frames[1]} are clear` : `${res.stillReported.length} frame${res.stillReported.length === 1 ? " is" : "s are"} still above the report threshold`;
    const more = res.newProblems ? ` Other problems appear on ${res.newProblems} frame${res.newProblems === 1 ? "" : "s"} of frames ${res.ease[0]}–${res.ease[1]} (see the report).` : "";
    toast(`“${res.name}” added to ${c ? c.name : res.char}: an additive track on the ${channelLabel(res.channel)}, ${res.keys.length} key${res.keys.length === 1 ? "" : "s"}, `
      + `${res.kind === "mat" ? "depth" : "overlap"} ${res.before.toFixed(1)} → ${res.after.toFixed(1)} cm. ${tail}; Ctrl+Z removes it.${more}`, res.clear && !res.newProblems ? "" : "warn");
    try { await core.im(); emitCore("baked"); } catch (err) { report("the bake after Push apart failed", err); }
    return res;
  }
  function fixButton(h) {
    if (!h || (h.type !== "intersect" && h.type !== "mat")) return null;
    const mat = h.type === "mat";
    const b = btn(mat ? "Lift" : "Push apart", ev => { if (ev) { ev.stopPropagation(); ev.preventDefault(); } fixFromReport(h); }, {
      cls: "mini me-fix",
      title: mat ? `Add an additive track that lifts the ${partLabel(h.eff)} out of the mat on frames ${h.start}–${h.end}, with a short ease (one undo step)`
        : `Add an additive track that moves the limb out of the opponent on frames ${h.start}–${h.end}, with a short ease (one undo step)`,
    });
    b.dataset.fix = h.type;
    return b;
  }

  // ---- start-up -----------------------------------------------------------------------------------------
  function style() {
    if (document.getElementById("me-matcheck-style")) return;
    const s = document.createElement("style");
    s.id = "me-matcheck-style";
    s.textContent = `.issue.mat { background: #2a1d12; color: #fdba74; }
.issue .me-fix { margin-left: auto; flex: none; align-self: center; }
.issue > span { min-width: 0; }`;
    document.head.appendChild(s);
  }
  function init() {
    style();
    wrapViewport();
    Object.assign(window.__editor.api, {
      pushApart: (i, opts) => pushApartIndex(i, opts),
      matCheck: frame => matCheck(frame),
    });
  }

  MotionEditor.register("1.2 mat check and Push apart", init);
  return { TOLERANCE, EASE_S, AIM, ACCEPT, volumesOf, partsOf, matCheck, addMat, pushApart, pushApartIndex, fixButton, currentRanges,
    volumes: ci => { const r = currentRigs(); return r && r[ci] ? volumesOf(r[ci]).map(v => ({ part: v.part, label: v.label, bone: r[ci].skel.names[v.bone], r: +v.r.toFixed(2), off: v.off })) : null; } };
})();
