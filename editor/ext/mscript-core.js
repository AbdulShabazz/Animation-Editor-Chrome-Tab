/* =====================================================================================
   Motion Script (mscript) 1.1: the language core
   -------------------------------------------------------------------------------------
   A readable script for the clips of the Motion Editor, both ways:

     decompile(project)  -> script text: one time block per key frame (ms at the clip's fps),
                            simultaneous moves joined by "+", values in each wrestler's own frame;
                            tracks and driver groups as statements, stepTo and the movements as calls
     compile(text)       -> project (file version 2); compile(decompile(p)) equals p after
                            canonicalisation (canon(), the order of object keys)

   The same file runs in the editor (a classic script loaded by MotionEditor.html, global
   MScript, no DOM access here) and in Node (tools/mscript.mjs and the tests require it).
   The script API is defined once, in SCHEMA below: the compiler validates against it, the
   Script panel (editor/ext/mscript.js) takes completions, parameter hints and tooltips from it,
   and tools/MSCRIPT.md is generated from it (MScript.docs()).

   Named positions (pose(NEUTRAL) ...) come from the table MScriptPoses
   (editor/ext/mscript-poses.js, generated from tools/poses_base.mjs by
   `node tools/mscript.mjs poses`).
   ===================================================================================== */
var MScript = (() => {
  "use strict";
  const VERSION = "1.1";

  // ================================================================== helpers
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const RAD = Math.PI / 180, DEG = 180 / Math.PI;
  const r3 = x => +(+x).toFixed(3);
  const fmt = x => (Object.is(x, -0) ? "0" : String(x));
  /** Number of decimals of the shortest representation of x (20 when it has none that is short). */
  function decOf(x) {
    const s = String(x);
    if (/e/i.test(s)) { const m = s.match(/^-?(\d+)(?:\.(\d+))?e([+-]\d+)$/i); if (!m) return 20; return Math.max(0, (m[2] || "").length - (+m[3])); }
    const i = s.indexOf(".");
    return i < 0 ? 0 : s.length - i - 1;
  }
  /** Decimal addition: the sum of two short decimals is that decimal (0.1 + 0.2 = 0.3). */
  function dadd(a, b) { const k = Math.max(decOf(a), decOf(b)), s = a + b; return k <= 12 ? +s.toFixed(k) : s; }
  const dsub = (a, b) => dadd(a, -b);
  const vadd = (a, b) => (Array.isArray(a) ? a.map((x, i) => dadd(x, b[i])) : dadd(a, b));
  const vsub = (a, b) => (Array.isArray(a) ? a.map((x, i) => dsub(x, b[i])) : dsub(a, b));
  const sameNum = (a, b) => (Array.isArray(a) ? Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]) : a === b);
  const levenshtein = (a, b) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  const suggest = (name, list) => {
    const best = list.map(n => [n, levenshtein(name.toLowerCase(), n.toLowerCase())]).sort((x, y) => x[1] - y[1])[0];
    return best && best[1] <= Math.max(2, name.length / 3) ? ` Did you mean ${best[0]}?` : "";
  };

  // ================================================================== editor channel evaluation (port of the core)
  // The same arithmetic as the editor's evaluation of a channel (UM, Hy and dm of the 1.0 bundle): a cubic
  // through the keys with tangents from the neighbouring keys (limited, monotone), or straight lines with
  // interp "linear"; the timing (ease) of a segment is stored on its first key.
  function easeT(e, t) {
    if (!e) return t;
    if (e === "step") return 0;
    const [x1, y1, x2, y2] = e, cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    let u = t;
    for (let i = 0; i < 6; i++) { const p = ((ax * u + bx) * u + cx) * u - t, d = (3 * ax * u + 2 * bx) * u + cx; if (Math.abs(p) < 1e-6 || Math.abs(d) < 1e-6) break; u -= p / d; }
    if (!(u >= 0 && u <= 1)) { let lo = 0, hi = 1; u = t; for (let i = 0; i < 24; i++) { (((ax * u + bx) * u + cx) * u < t) ? lo = u : hi = u; u = (lo + hi) / 2; } }
    return ((ay * u + by) * u + cy) * u;
  }
  function hermite(pm, p0, p1, pp, fm, f0, f1, fp, u) {
    const c = f1 - f0;
    let h = 0, m = 0;
    if (pm !== null && (p0 - pm) * (p1 - p0) > 0) h = (p1 - pm) / (f1 - fm) * c; else if (pm === null) h = p1 - p0;
    if (pp !== null && (p1 - p0) * (pp - p1) > 0) m = (pp - p0) / (fp - f0) * c; else if (pp === null) m = p1 - p0;
    const d = p1 - p0, lim = 3 * Math.abs(d);
    if (Math.abs(h) > lim) h = Math.sign(h) * lim;
    if (Math.abs(m) > lim) m = Math.sign(m) * lim;
    const p2 = u * u, x = p2 * u;
    return (2 * x - 3 * p2 + 1) * p0 + (x - 2 * p2 + u) * h + (-2 * x + 3 * p2) * p1 + (x - p2) * m;
  }
  function evalChannel(ch, def, t, type) {
    const k = ch && ch.keys;
    if (!k || !k.length) return def;
    const n = k.length;
    if (t <= k[0].f || n === 1) return k[0].v;
    if (t >= k[n - 1].f) return k[n - 1].v;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (k[mid].f <= t) lo = mid; else hi = mid; }
    const a = k[lo], b = k[lo + 1];
    if (type === "enum" || a.e === "step") return a.v;
    const h = easeT(a.e, (t - a.f) / (b.f - a.f)), lin = ch.interp === "linear", pv = lo > 0 ? k[lo - 1] : null, nx = lo + 2 < n ? k[lo + 2] : null;
    if (Array.isArray(a.v)) return a.v.map((x, i) => (lin ? x + (b.v[i] - x) * h : hermite(pv ? pv.v[i] : null, x, b.v[i], nx ? nx.v[i] : null, pv ? pv.f : 0, a.f, b.f, nx ? nx.f : 0, h)));
    return lin ? a.v + (b.v - a.v) * h : hermite(pv ? pv.v : null, a.v, b.v, nx ? nx.v : null, pv ? pv.f : 0, a.f, b.f, nx ? nx.f : 0, h);
  }

  // ================================================================== the editor's controls
  // id -> [type, default of a new clip of this library]; vec3 "pos" channels are positions (cm), "rot" angles.
  const CONTROLS = {
    "root.pos": ["pos", [0, 0, 0]], "root.yaw": ["num", 0], "pelvis.pos": ["pos", [0, 0, 0]], "pelvis.rot": ["rot", [0, 0, 0]],
    "torso.rot": ["rot", [0, 0, 0]], "head.rot": ["rot", [0, 0, 0]],
    "follow.body": ["num", 0], "follow.torso": ["num", 0], "follow.reach": ["num", 85], "follow.smooth": ["num", 0], "follow.lag": ["num", 0],
  };
  for (const s of ["l", "r"]) {
    Object.assign(CONTROLS, {
      [`hand_${s}.pos`]: ["pos", [0, 0, 0]], [`hand_${s}.wrist`]: ["rot", [0, 0, 0]], [`hand_${s}.swivel`]: ["num", 0], [`hand_${s}.shrug`]: ["num", 0],
      [`hand_${s}.open`]: ["num", 70], [`hand_${s}.shape`]: ["enum", 3], [`hand_${s}.spread`]: ["num", 20], [`hand_${s}.thumb`]: ["num", 30],
      [`hand_${s}.curl0`]: ["num", 0], [`hand_${s}.curl1`]: ["num", 0], [`hand_${s}.curl2`]: ["num", 0], [`hand_${s}.curl3`]: ["num", 0], [`hand_${s}.curl4`]: ["num", 0],
      [`foot_${s}.pos`]: ["pos", [0, 0, 0]], [`foot_${s}.yaw`]: ["num", 0], [`foot_${s}.roll`]: ["num", 0], [`foot_${s}.swivel`]: ["num", 0],
    });
  }
  // Limits of the scalar controls (the editor's inspector) and of the rotations (the rig profile), used when
  // push, impulse and the *By moves are clamped.
  const SCALAR_LIMITS = { swivel: [-180, 180], shrug: [-30, 45], open: [0, 100], spread: [0, 100], thumb: [0, 100], curl: [-100, 100], "foot.yaw": [-180, 180], "foot.roll": [-30, 90], "foot.swivel": [-120, 120], follow: [0, 100], lag: [0, 1] };
  const ROT_LIMITS = { "torso.rot": [[-35, 85], [-65, 65], [-40, 40]], "head.rot": [[-60, 60], [-80, 80], [-45, 45]], wrist: [[-80, 80], [-35, 35], [-95, 95]] };
  function limitsOf(id) {
    const m = id.match(/^(hand|foot)_([lr])\.(\w+)$/);
    if (id === "torso.rot" || id === "head.rot") return { rot: ROT_LIMITS[id] };
    if (m && m[3] === "wrist") return { rot: ROT_LIMITS.wrist };
    if (m) {
      const p = m[3];
      if (m[1] === "foot") return SCALAR_LIMITS["foot." + p] ? { num: SCALAR_LIMITS["foot." + p] } : null;
      if (/^curl\d$/.test(p)) return { num: SCALAR_LIMITS.curl };
      return SCALAR_LIMITS[p] ? { num: SCALAR_LIMITS[p] } : null;
    }
    if (/^follow\.(body|torso|reach|smooth)$/.test(id)) return { num: SCALAR_LIMITS.follow };
    if (id === "follow.lag") return { num: SCALAR_LIMITS.lag };
    return null;
  }
  function withinLimits(id, v) {
    const lim = limitsOf(id);
    if (!lim) return true;
    if (lim.num) return typeof v === "number" && v >= lim.num[0] && v <= lim.num[1];
    return Array.isArray(v) && v.every((x, i) => x >= lim.rot[i][0] && x <= lim.rot[i][1]);
  }
  const isPosId = id => /^(root|pelvis|hand_[lr]|foot_[lr])\.pos$/.test(id);
  const typeOf = id => (CONTROLS[id] ? CONTROLS[id][0] : /^fk\..+\.(rot|pos)$/.test(id) ? "vec" : "num");
  // script vector (forward, left, up) <-> editor value [x = left, y = up, z = forward]
  const toEditor = v => [v[1], v[2], v[0]];
  const fromEditor = v => [v[2], v[0], v[1]];

  const ROOT = { A: { pos: [0, 0, -70], yaw: 0 }, B: { pos: [0, 0, 70], yaw: 180 } };
  const CHAR_META = {
    A: { id: "A", name: "Wrestler A", color: "#2f66d6", follow: { driver: "none", allowH: true, allowV: true, allowR: true }, priority: 0 },
    B: { id: "B", name: "Wrestler B", color: "#d23c3c", follow: { driver: "none", allowH: true, allowV: true, allowR: true }, priority: 1 },
  };
  // The male rig of the library (tools/rigs/rig_male.json); compile(..., { rigs }) replaces it.
  const RIG = { restPelvis: [0, 91.648, -0.485], shoulder: [20.025, 137.505, -2.018], hip: [8.9, 89, -0.436], arm: 49.46, leg: 75.79, ankle: 14 };

  // ================================================================== the schema
  // Every name of the language, with its parameters (type, unit, default), options, a one-line description
  // and an example. The compiler checks calls against it; the panel and MSCRIPT.md are made from it.
  const STD = {
    snapMs: [200, "ms", "Blend into a grip or mat pin (snapTo)."],
    releaseMs: [100, "ms", "Blend out of a grip or mat pin (release)."],
    stepMs: [300, "ms", "Lift, travel and plant of stepTo."],
    shiftMs: [150, "ms", "Weight shift over the stance foot before a step, and back after it."],
    forceMs: [300, "ms", "Duration of an eased push of the first proposal's dialect (invoke_force_vector)."],
    impulseMs: [300, "ms", "Settle time of impulse: rise, overshoot and back to rest."],
    liftFoot: [8, "cm", "Lift of a foot in a step."],
    liftKnee: [4, "cm", "Lift of a knee in a step."],
    liftHand: [6, "cm", "Lift of a hand in a step."],
    dashSpeed: [280, "cm/s", "Speed of dashTo."],
    dashStep: [60, "cm", "Step length of dashTo."],
    hopMs: [350, "ms", "Take-off to landing of hopTo."],
    hopClear: [10, "cm", "Foot clearance of hopTo."],
    duckDepth: [20, "cm", "How far duck drops the hips."],
    duckMs: [250, "ms", "Duration of duck."],
    faceMs: [300, "ms", "Time of face for a turn of 90 degrees."],
    retreatStep: [30, "cm", "Step length of retreat."],
    retreatMs: [300, "ms", "Time of one step of retreat."],
    sidestepStep: [30, "cm", "Step length of sidestep and shuffle."],
    sidestepMs: [250, "ms", "Time of one step of sidestep and shuffle."],
    circleStep: [15, "°", "Arc of one pair of steps of circle."],
    circleMs: [500, "ms", "Time of one pair of steps of circle."],
    stanceMs: [300, "ms", "Duration of stance."],
    penDistance: [50, "cm", "Length of the penetration step."],
    penDepth: [26, "cm", "How far below the mid stance (72 cm) the hips go in the penetration step."],
    penMs: [350, "ms", "Duration of the penetration step."],
    sprawlMs: [350, "ms", "Duration of sprawl."],
    sprawlBack: [55, "cm", "How far sprawl kicks the feet back."],
    standUpMs: [700, "ms", "Duration of standUp."],
    lungeMs: [300, "ms", "Duration of lunge."],
    lungeDrop: [15, "cm", "How far lunge drops the hips."],
  };
  const MIN_MS = { push: 33, to: 33, impulse: 120, snapTo: 50, release: 33, stepTo: 150, dashTo: 80, hopTo: 200, duck: 120, face: 100, retreat: 150, sidestep: 120, shuffle: 120, circle: 200, stance: 150, penetrationStep: 200, sprawl: 150, standUp: 250, lunge: 150 };
  // Human limits of the plausibility check, per kind of clip: speed in cm/s (from one frame to the next) and
  // acceleration in cm/s² (over accelMs) of the targets the solver follows. speed / accel are those of the kind
  // "general"; a clip in which a pelvis target comes down by `drop` of the rest pelvis height or more is a "throw"
  // unless the script says limits('...'). Set on 2026-12-04 against the library (node tools/mscript_limits.mjs; the
  // table is in README.md, "Kinematic limits"): the designer judges the values.
  const LIMITS = {
    speed: { hand: 1000, foot: 1000, pelvis: 400, root: 400 },
    accel: { hand: 15000, foot: 15000, pelvis: 6000, root: 6000 },
    accelMs: 50,
    drop: 0.25,
    kinds: {
      general: { doc: "Ordinary wrestling, standing and on the mat: ties, hand fighting, steps, rides, turns, escapes, holds." },
      throw: { speed: { hand: 1500, foot: 1500, pelvis: 700, root: 700 }, accel: { hand: 30000, foot: 30000, pelvis: 15000, root: 15000 },
        doc: "A wrestler is thrown, lifted and returned, taken down, or drops to the mat (a shot, a sprawl, a sit-out)." },
    },
  };
  LIMITS.kinds.general.speed = LIMITS.speed; LIMITS.kinds.general.accel = LIMITS.accel;
  const EASES = { linear: null, in: [0.42, 0, 1, 1], out: [0, 0, 0.58, 1], inOut: [0.42, 0, 0.58, 1], snap: [0.1, 0.9, 0.2, 1], anticipate: [0.5, -0.35, 0.7, 1], hold: "step" };
  const EASE_ALIASES = { inout: "inOut", "in-out": "inOut", easeInOut: "inOut", EaseInOut: "inOut", EaseIn: "in", EaseOut: "out", easeIn: "in", easeOut: "out", step: "hold", Linear: "linear" };
  const POSITIONS = ["NEUTRAL", "TIE", "SINGLE", "FRONTHEAD", "TOP", "BROKEN", "NEARFALL", "REAR"];
  const POSITION_DOC = {
    NEUTRAL: "Facing stances, 140 cm apart.", TIE: "Collar ties: right hand on the neck, left on the forearm.",
    SINGLE: "A on a knee with B's left leg, B leaning on A's back.", FRONTHEAD: "A has the front headlock over B, who is on hands and knees.",
    TOP: "Referee's position: B on hands and knees, A on B's left side.", BROKEN: "B flat on the stomach, A riding on top.",
    NEARFALL: "B on the back, A chest to chest across B.", REAR: "Standing, A behind B with a body lock.",
  };

  const P = (name, type, doc, extra = {}) => ({ name, type, doc, ...extra });
  const VEC = [P("forward", "number", "Forward, in the wrestler's own frame.", { unit: "cm" }), P("left", "number", "To the wrestler's left.", { unit: "cm" }), P("up", "number", "Up.", { unit: "cm" })];
  const ROT = [P("pitch", "number", "Lean forward (+) or back (-), about the left axis.", { unit: "°" }), P("yaw", "number", "Turn to the left (+), about the up axis.", { unit: "°" }), P("roll", "number", "Side tilt, about the forward axis.", { unit: "°" })];
  const OPTIONS = {
    ease: { type: "ease", doc: "Timing of the motion that arrives at this key (stored on the key before it): linear, in, out, inOut, snap, anticipate, hold, or a cubic Bézier [x1, y1, x2, y2].", def: "linear", values: Object.keys(EASES), example: "{ ease: 'out' }" },
    leave: { type: "ease", doc: "Timing stored on this key itself, for the motion that leaves it. Needed only on the last key of a channel.", values: Object.keys(EASES), example: "{ leave: 'inOut' }" },
    ms: { type: "number", unit: "ms", doc: "Duration of the call. A move with ms starts at the cursor (a key holds the value there) and arrives ms later; the line then lasts that long.", example: "{ ms: 800 }" },
    raw: { type: "object", doc: "Fields written as they are. The decompiler uses it for data that the other options do not cover.", example: "{ raw: { footLock: true } }" },
    drop: { type: "array", doc: "Fields that the compiler writes by default and that this item does not have.", example: "{ drop: ['auto'] }" },
    settle: { type: "number", unit: "ms", doc: "Time from the start of the impulse until the effector is back at rest.", std: "impulseMs", example: "{ settle: 300 }" },
    rise: { type: "number", unit: "ms", doc: "Time to the peak of the impulse.", def: "a third of settle", example: "{ rise: 80 }" },
    damping: { type: "number", doc: "Amplitude kept from one swing of the spring to the next (0 to 0.9).", def: 0.35, example: "{ damping: 0.3 }" },
    name: { type: "string", doc: "Name of the grip, mat pin or track item.", example: "{ name: 'Collar tie' }" },
    offset: { type: "vec", unit: "cm", doc: "Where the hand holds, from the target joint (forward, left, up) in the gripping wrestler's frame.", def: "[0, 0, 0]", example: "{ offset: [2, 0, 4] }" },
    wOff: { type: "vec", unit: "cm", doc: "The same offset in the editor's world axes [x = A's left, y = up, z = A's forward] (written when the wrestler's root yaw is not a multiple of 90).", example: "{ wOff: [0, 3, 2] }" },
    ref: { type: "string", doc: "Joint of the target the offset is measured from (default: the joint named by the target).", example: "{ ref: 'neck_01' }" },
    at: { type: "vec", unit: "cm", doc: "A point (forward, left, up) in the wrestler's own frame: where a mat pin holds the limb (default: where the limb is), or where a primitive without a bone sits.", example: "{ at: [20, 18, 14] }" },
    pos: { type: "vec", unit: "cm", doc: "The same point in the editor's world axes (written when the wrestler's frame cannot express it exactly); for a primitive anchored to a bone, its offset in the axes of that bone.", example: "{ pos: [17, 13.9, -84] }" },
    blend: { type: "array", unit: "ms", doc: "[in, out]: keyframe form of snapTo, as the decompiler writes it. The contact is fully on at the cursor; it blends in over the 'in' ms before and out over the 'out' ms after its release. The line takes no time.", example: "{ blend: [67, 133] }" },
    orient: { type: "boolean", doc: "Hold the orientation of the limb too.", example: "{ orient: true }" },
    enabled: { type: "boolean", doc: "false keeps the contact, track or driver group but switches it off.", def: true, example: "{ enabled: false }" },
    auto: { type: "boolean", doc: "The editor captures the offset and orientation from the solved pose on the first frame (resolveContacts).", def: true, example: "{ auto: false }" },
    endFrame: { type: "number", unit: "frame", doc: "Absolute last frame of the contact, for a contact that ends before it starts or without release().", example: "{ endFrame: 40 }" },
    lift: { type: "number", unit: "cm", doc: "Height of the limb at the middle of the step.", def: "8 (foot), 4 (knee), 6 (hand)", std: "liftFoot", example: "{ lift: 10 }" },
    shift: { type: "boolean", doc: "Shift the weight over the stance foot before the step and back after it.", def: "true for a foot", example: "{ shift: false }" },
    shiftMs: { type: "number", unit: "ms", doc: "Duration of the weight shift.", std: "shiftMs", example: "{ shiftMs: 120 }" },
    part: { type: "string", doc: "Which wrestler's part of the position: 'A' or 'B' (default: the wrestler's own).", values: ["A", "B"], example: "{ part: 'B' }" },
    mirror: { type: "boolean", doc: "The mirror image of the position (left and right exchanged), as the Left clips use it.", def: false, example: "{ mirror: true }" },
    kind: { type: "string", doc: "Kind of marker: event, marker or branch (a branch boundary).", def: "event", values: ["event", "marker", "branch"], example: "{ kind: 'branch' }" },
    track: { type: "string", doc: "Notify track (Phases, Windows, Flow, Events, Count, ...).", def: "Notifies", example: "{ track: 'Events' }" },
    frames: { type: "number", unit: "frames", doc: "Duration in frames (instead of ms).", example: "{ frames: 12 }" },
    char: { type: "string", doc: "Limit the notify to one wrestler ('A' or 'B').", values: ["A", "B"], example: "{ char: 'A' }" },
    payload: { type: "object", doc: "The notify's payload, written as it is.", example: "{ payload: { label: 'Grip' } }" },
    color: { type: "string", doc: "Colour on the timeline.", example: "{ color: '#4db6e6' }" },
    class: { type: "string", doc: "Unreal notify class path.", def: "''", example: "{ class: '' }" },
    fps: { type: "number", unit: "fps", doc: "Frame rate of the clip.", def: 60, example: "{ fps: 60 }" },
    rig: { type: "string", doc: "Character set of the named positions: Male or Female.", def: "Male", values: ["Male", "Female"], example: "{ rig: 'Female' }" },
    take: { type: "string", doc: "Take name of the export.", def: "''", example: "{ take: '' }" },
    start: { type: "position", doc: "Position a wrestler starts on when the script moves it before keying it.", def: "NEUTRAL", example: "{ start: 'TIE' }" },
    interp: { type: "string", doc: "Path type of the channel: 'linear' (straight lines between keys) or absent (Spline).", values: ["linear"], example: "{ interp: 'linear' }" },
    steps: { type: "number", doc: "Number of steps (pairs of steps for a shuffle); default from the distance.", example: "{ steps: 3 }" },
    stepMs: { type: "number", unit: "ms", doc: "Time of one step.", example: "{ stepMs: 250 }" },
    stepLen: { type: "number", unit: "cm", doc: "Length of one step.", example: "{ stepLen: 30 }" },
    lead: { type: "string", doc: "Which foot steps first: 'l' or 'r' (default: the one on the side of the motion).", values: ["l", "r"], example: "{ lead: 'r' }" },
    clearance: { type: "number", unit: "cm", doc: "How high the feet leave the mat.", std: "hopClear", example: "{ clearance: 12 }" },
    lean: { type: "number", unit: "°", doc: "Forward lean of the torso during the motion.", example: "{ lean: 12 }" },
    speed: { type: "number", unit: "cm/s", doc: "Travel speed.", std: "dashSpeed", example: "{ speed: 280 }" },
    distance: { type: "number", unit: "cm", doc: "Distance of the step.", std: "penDistance", example: "{ distance: 55 }" },
    depth: { type: "number", unit: "cm", doc: "How far the hips drop.", example: "{ depth: 30 }" },
    back: { type: "number", unit: "cm", doc: "How far the feet go back.", std: "sprawlBack", example: "{ back: 60 }" },
    sink: { type: "number", unit: "cm", doc: "How far the hips drop.", std: "lungeDrop", example: "{ sink: 12 }" },
    level: { type: "string", doc: "Stance level to stand up into.", values: ["high", "mid", "low"], def: "mid", example: "{ level: 'high' }" },
    id: { type: "string", doc: "Id of the marker, notify, contact, track, driver group or primitive. The decompiler writes it only where the name alone would not tell two of them apart; the other ids are in extras.ids, by name.", example: "{ id: 'ntfmx90fk24r' }" },
    mode: { type: "string", doc: "How a track acts on the layers below it: 'override' (its value replaces them, by its weight) or 'additive' (its value is added, times its weight).", def: "override", values: ["override", "additive"], example: "{ mode: 'additive' }" },
    weight: { type: "number", unit: "%", doc: "Weight of a track or of a LookAt, 0 to 100.", def: 100, example: "{ weight: 80 }" },
    targets: { type: "array", doc: "Channel ids a track receives edits for in the editor (default: the channels the script keys in it).", example: "{ targets: ['pelvis.pos', 'hand_r.pos'] }" },
    mute: { type: "boolean", doc: "A muted track does not act.", def: false, example: "{ mute: true }" },
    solo: { type: "boolean", doc: "While a track of a wrestler is soloed, only its soloed tracks act.", def: false, example: "{ solo: true }" },
    locked: { type: "boolean", doc: "The editor refuses edits of a locked track.", def: false, example: "{ locked: true }" },
    note: { type: "string", doc: "A note kept with the track.", example: "{ note: 'for the left clip only' }" },
    scriptEnabled: { type: "boolean", doc: "false keeps the script of a driver group but does not run it.", def: true, example: "{ scriptEnabled: false }" },
    ranges: { type: "array", unit: "frames", doc: "Frame ranges on which a driver group acts, [[from, to], ...] (to null: to the end). Default: every frame.", example: "{ ranges: [[0, 19], [69, null]] }" },
    bone: { type: "string", doc: "Bone a primitive is anchored to and follows (default: none, it sits in the world).", example: "{ bone: 'spine_03' }" },
    rot: { type: "vec", unit: "°", doc: "Orientation of a primitive (pitch, yaw, roll), in the world or in the axes of its bone.", def: "[0, 0, 0]", example: "{ rot: [0, 180, 0] }" },
    size: { type: "number", unit: "cm", doc: "Size of a primitive in the viewport.", def: 20, example: "{ size: 30 }" },
    axis: { type: "string", doc: "Axis of a primitive: the axis a rotator turns about, a slider moves along, or the normal of a plane.", def: "y (rotator), x (slider), z (plane)", values: ["x", "y", "z"], example: "{ axis: 'y' }" },
    range: { type: "array", doc: "Range of a primitive's value: [min, max] (degrees for a rotator, cm for a slider), [[min, max], [min, max]] for the u and v of a plane.", def: "±180 (rotator), ±50 (slider, plane)", example: "{ range: [-90, 90] }" },
    value: { type: "number", doc: "Rest value of a primitive (what it has without keys); [u, v] for a plane.", def: 0, example: "{ value: 15 }" },
    scale: { type: "number", doc: "Factor of an assignment: channel = add + scale × value.", def: 1, example: "{ scale: 0.5 }" },
    add: { type: "number", doc: "Offset of an assignment: channel = add + scale × value.", def: 0, example: "{ add: 10 }" },
    from: { type: "string", doc: "Which value of the primitive an assignment reads: 'value', or 'u' or 'v' of a plane.", def: "value", values: ["value", "u", "v"], example: "{ from: 'u' }" },
    target: { type: "string", doc: "Rotation channel a LookAt writes (default: the channel of the bone: head.rot, torso.rot for spine_03, pelvis.rot, else fk.<bone>.rot).", example: "{ target: 'fk.neck_01.rot' }" },
  };
  const KEY_OPTS = ["ease", "leave", "ms", "raw"];
  const P_STD = (std, extra = {}) => ({ std, ...extra });
  // Methods of effectors. kind: set (absolute key), add (relative key), impulse, snap, release, step.
  const METHODS = {
    to: { params: VEC, options: KEY_OPTS, kind: "set", doc: "Key the effector's position (cm, the wrestler's own frame). Without values: hold (key the value the channel has).", example: "A.hand_r.to(42, -16, 92)" },
    push: { params: VEC, options: KEY_OPTS, kind: "add", doc: "Key a displacement from the channel's previous key (cm, the wrestler's own frame). With ms: an eased push that starts at the cursor.", example: "A.hand_r.push(-12, -8, 8, { ease: 'inOut', ms: 800 })" },
    impulse: { params: VEC, options: ["settle", "rise", "damping", "ease"], kind: "impulse", doc: "A damped spring: the effector is displaced by the vector, overshoots back and settles at rest. Clamped to the joint limits.", example: "B.elbow_l.impulse(10, 9.5, -7.8, { settle: 300 })" },
    rot: { params: ROT, options: KEY_OPTS, kind: "set", doc: "Key the rotation (degrees: pitch, yaw, roll).", example: "A.torso.rot(25, 0, 0)" },
    rotBy: { params: ROT, options: KEY_OPTS, kind: "add", doc: "Key a rotation change from the previous key (degrees). Clamped to the joint limits.", example: "A.head.rotBy(-10, 0, 0)" },
    snapTo: { params: [P("target", "target", "B.elbow_r (a joint of the opponent) or Mat (a mat pin).")], options: ["ms", "name", "offset", "ref", "at", "blend", "orient", "enabled", "auto", "endFrame", "wOff", "pos", "id", "raw", "drop"], kind: "snap", std: "snapMs",
      doc: "Grip a joint of the opponent, or pin the limb to the mat. Blends in from the cursor over ms (standard 200 ms); the line lasts that long. With blend: [in, out] it is a keyframe (fully on at the cursor).", example: "A.hand_r.snapTo(B.elbow_r)" },
    release: { params: [P("target", "target", "Optional: which open contact of this effector to end (its target).", { optional: true })], options: ["ms"], kind: "release", std: "releaseMs",
      doc: "End the latest open grip or mat pin of the effector at the cursor; it blends out over ms (standard 100 ms) and the line lasts that long.", example: "A.hand_r.release()" },
    stepTo: { params: [P("forward", "number", "Where the limb is planted, forward (own frame).", { unit: "cm" }), P("left", "number", "To the left (own frame).", { unit: "cm" })], options: ["ms", "lift", "shift", "shiftMs", "ease"], kind: "step", std: "stepMs",
      doc: "Lift, travel and plant in the standard 300 ms, ending in a mat pin so the planted limb does not slide. A foot first shifts the weight over the stance foot and returns it after the plant.", example: "A.foot_l.stepTo(30, 18)" },
  };
  const lc1 = s => s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, "");
  const SCALAR = (doc, unit, example) => ({ params: [P("value", "number", doc, { unit })], options: KEY_OPTS, kind: "set", doc: `Key ${lc1(doc)}. Without a value: hold.`, example });
  const SCALAR_BY = (doc, unit, example) => ({ params: [P("delta", "number", doc, { unit })], options: KEY_OPTS, kind: "add", doc: `Key a change of ${lc1(doc)} from the previous key, clamped to the joint limits where the channel has them.`, example });
  const scalarPair = (name, doc, unit, ex, exBy) => ({ [name]: SCALAR(doc, unit, ex), [name + "By"]: SCALAR_BY(doc, unit, exBy) });
  Object.assign(METHODS,
    scalarPair("swivel", "The swivel of the elbow or knee about the line from shoulder to wrist (hip to ankle).", "°", "A.elbow_r.swivel(30)", "A.elbow_r.swivelBy(-15)"),
    scalarPair("shrug", "The shoulder raise.", "°", "A.shoulder_r.shrug(8)", "A.shoulder_r.shrugBy(5)"),
    scalarPair("yaw", "The yaw (turn) of the foot or of the root.", "°", "A.foot_l.yaw(12)", "A.foot_l.yawBy(-20)"),
    scalarPair("roll", "The heel lift of the foot.", "°", "A.foot_r.roll(60)", "A.foot_r.rollBy(20)"),
    scalarPair("open", "The openness of the hand.", "%", "A.hand_r.open(70)", "A.hand_r.openBy(-30)"),
    scalarPair("spread", "The spread of the fingers.", "%", "A.hand_r.spread(20)", "A.hand_r.spreadBy(10)"),
    scalarPair("thumb", "The thumb opposition.", "%", "A.hand_r.thumb(30)", "A.hand_r.thumbBy(10)"),
    scalarPair("curl0", "The thumb curl.", "%", "A.hand_r.curl0(20)", "A.hand_r.curl0By(10)"),
    scalarPair("curl1", "The index curl.", "%", "A.hand_r.curl1(20)", "A.hand_r.curl1By(10)"),
    scalarPair("curl2", "The middle finger curl.", "%", "A.hand_r.curl2(20)", "A.hand_r.curl2By(10)"),
    scalarPair("curl3", "The ring finger curl.", "%", "A.hand_r.curl3(20)", "A.hand_r.curl3By(10)"),
    scalarPair("curl4", "The little finger curl.", "%", "A.hand_r.curl4(20)", "A.hand_r.curl4By(10)"),
    scalarPair("body", "The Body Follow amount.", "%", "A.follow.body(40)", "A.follow.bodyBy(10)"),
    scalarPair("torsoFollow", "The Torso Follow amount.", "%", "A.follow.torsoFollow(40)", "A.follow.torsoFollowBy(10)"),
    scalarPair("reach", "The reach threshold of Body Follow.", "%", "A.follow.reach(85)", "A.follow.reachBy(5)"),
    scalarPair("smooth", "The path smoothness of Body Follow.", "%", "A.follow.smooth(20)", "A.follow.smoothBy(5)"),
    scalarPair("lag", "The follow lag.", "s", "A.follow.lag(0.1)", "A.follow.lagBy(0.05)"),
    scalarPair("blend", "The IK/FK blend of the limb (0 IK, 1 FK).", "", "A.ikfk.arm_r.blend(1)", "A.ikfk.arm_r.blendBy(0.5)"),
    scalarPair("set", "The value of the channel.", "", "A.ch('hand_r.open').set(70)", "A.ch('hand_r.open').setBy(5)"),
  );
  METHODS.set.variadic = true; METHODS.setBy.variadic = true;
  METHODS.shape = { params: [P("value", "number", "Grip shape: 0 fist, 1 hook, 2 cupped, 3 relaxed, 4 spread.")], options: KEY_OPTS, kind: "set", doc: "Key the grip shape of the hand (an enum: the value holds until the next key).", example: "A.hand_r.shape(1)" };
  METHODS.pos = { params: [P("x", "number", "x of the parent bone.", { unit: "cm" }), P("y", "number", "y of the parent bone.", { unit: "cm" }), P("z", "number", "z of the parent bone.", { unit: "cm" })], options: KEY_OPTS, kind: "set", doc: "Key an FK translation offset (cm, in the axes of the parent bone).", example: "A.fk.spine_02.pos(0, 1, 0)" };
  METHODS.posBy = { params: METHODS.pos.params, options: KEY_OPTS, kind: "add", doc: "Key a change of the FK translation offset from the previous key.", example: "A.fk.spine_02.posBy(0, 1, 0)" };

  const side = (s, word) => (s === "l" ? word.replace(/_r$/, "_l") : word);
  const EFFECTORS = {};
  const eff = (name, def) => { EFFECTORS[name] = def; };
  eff("root", { doc: "The actor root: where the wrestler stands and faces. Positions in the pair frame (A's forward, A's left, up); the root is static in the library.", methods: { to: "root.pos", push: "root.pos", yaw: "root.yaw", yawBy: "root.yaw" }, frame: "pair" });
  eff("pelvis", { doc: "The pelvis: its offset from the rig's rest pelvis (0 = standing height) and its rotation.", methods: { to: "pelvis.pos", push: "pelvis.pos", impulse: "pelvis.pos", rot: "pelvis.rot", rotBy: "pelvis.rot" } });
  eff("torso", { aliases: ["chest", "spine"], doc: "The spine: lean, turn and side bend relative to the pelvis.", methods: { rot: "torso.rot", rotBy: "torso.rot" } });
  eff("head", { doc: "The head: nod (negative looks up), turn and tilt relative to the chest.", methods: { rot: "head.rot", rotBy: "head.rot" } });
  for (const s of ["l", "r"]) {
    const W = s === "l" ? "left" : "right", Wc = s === "l" ? "Left" : "Right";
    eff(`hand_${s}`, { aliases: [`${W}_hand`], side: s, contact: `hand_${s}`, doc: `${Wc} hand: the wrist target of the arm (IK), grips, and the fingers.`,
      methods: { to: `hand_${s}.pos`, push: `hand_${s}.pos`, impulse: `hand_${s}.pos`, snapTo: 1, release: 1, stepTo: `hand_${s}.pos`, open: `hand_${s}.open`, openBy: `hand_${s}.open`, shape: `hand_${s}.shape`,
        spread: `hand_${s}.spread`, spreadBy: `hand_${s}.spread`, thumb: `hand_${s}.thumb`, thumbBy: `hand_${s}.thumb`,
        curl0: `hand_${s}.curl0`, curl0By: `hand_${s}.curl0`, curl1: `hand_${s}.curl1`, curl1By: `hand_${s}.curl1`, curl2: `hand_${s}.curl2`, curl2By: `hand_${s}.curl2`,
        curl3: `hand_${s}.curl3`, curl3By: `hand_${s}.curl3`, curl4: `hand_${s}.curl4`, curl4By: `hand_${s}.curl4` } });
    eff(`wrist_${s}`, { aliases: [`${W}_wrist`], side: s, doc: `${Wc} wrist: flex, deviation and twist (degrees).`, methods: { rot: `hand_${s}.wrist`, rotBy: `hand_${s}.wrist` } });
    eff(`elbow_${s}`, { aliases: [`${W}_elbow`], side: s, doc: `${Wc} elbow: its swivel about the shoulder-wrist line. push and impulse move the forearm (the hand target); the elbow follows by IK.`,
      methods: { swivel: `hand_${s}.swivel`, swivelBy: `hand_${s}.swivel`, push: `hand_${s}.pos`, impulse: `hand_${s}.pos` } });
    eff(`shoulder_${s}`, { aliases: [`${W}_shoulder`], side: s, doc: `${Wc} shoulder: the shoulder raise. push and impulse move the shoulder point: forward turns the torso (20 cm lever), left bends it (45 cm lever), up raises the shoulder (15 cm lever).`,
      methods: { shrug: `hand_${s}.shrug`, shrugBy: `hand_${s}.shrug`, push: "shoulder", impulse: "shoulder" } });
    eff(`foot_${s}`, { aliases: [`${W}_foot`, `ankle_${s}`], side: s, contact: `foot_${s}`, doc: `${Wc} foot: the ankle target of the leg (IK), the foot's yaw and heel lift, mat pins and steps.`,
      methods: { to: `foot_${s}.pos`, push: `foot_${s}.pos`, impulse: `foot_${s}.pos`, yaw: `foot_${s}.yaw`, yawBy: `foot_${s}.yaw`, roll: `foot_${s}.roll`, rollBy: `foot_${s}.roll`, snapTo: 1, release: 1, stepTo: `foot_${s}.pos` } });
    eff(`knee_${s}`, { aliases: [`${W}_knee`], side: s, contact: `knee_${s}`, doc: `${Wc} knee: its swivel, and knee pins on the mat. push, impulse and stepTo move the shin (the foot target); the knee follows by IK.`,
      methods: { swivel: `foot_${s}.swivel`, swivelBy: `foot_${s}.swivel`, push: `foot_${s}.pos`, impulse: `foot_${s}.pos`, snapTo: 1, release: 1, stepTo: `foot_${s}.pos` } });
  }
  eff("follow", { doc: "Body Follow: the trunk follows the limbs.", methods: { body: "follow.body", bodyBy: "follow.body", torsoFollow: "follow.torso", torsoFollowBy: "follow.torso", reach: "follow.reach", reachBy: "follow.reach", smooth: "follow.smooth", smoothBy: "follow.smooth", lag: "follow.lag", lagBy: "follow.lag" } });
  const EFF_ALIAS = {};
  for (const [n, d] of Object.entries(EFFECTORS)) { EFF_ALIAS[n] = n; for (const a of d.aliases || []) EFF_ALIAS[a] = n; }
  // channel id -> [effector, method] for the decompiler
  const CH_WRITE = {};
  for (const [n, d] of Object.entries(EFFECTORS)) for (const [m, ch] of Object.entries(d.methods)) if (typeof ch === "string" && ch.includes(".") && METHODS[m].kind === "set" && !CH_WRITE[ch]) CH_WRITE[ch] = [n, m];
  CH_WRITE["hand_l.pos"] = ["hand_l", "to"]; CH_WRITE["hand_r.pos"] = ["hand_r", "to"]; CH_WRITE["foot_l.pos"] = ["foot_l", "to"]; CH_WRITE["foot_r.pos"] = ["foot_r", "to"];
  const relOf = m => (m === "to" ? "push" : m + "By");

  // Joints of the opponent that a grip can hold: name -> [contact bone (tBone), reference joint (ref)].
  const JOINTS = { pelvis: ["pelvis", "pelvis"], spine_01: ["pelvis", "spine_01"], spine_02: ["chest", "spine_02"], chest: ["chest", "spine_03"], neck: ["neck", "neck_01"], head: ["head", "head"] };
  for (const s of ["l", "r"]) Object.assign(JOINTS, { [`shoulder_${s}`]: [`upperarm_${s}`, `upperarm_${s}`], [`elbow_${s}`]: [`lowerarm_${s}`, `lowerarm_${s}`], [`hand_${s}`]: [`hand_${s}`, `hand_${s}`],
    [`hip_${s}`]: [`thigh_${s}`, `thigh_${s}`], [`knee_${s}`]: [`calf_${s}`, `calf_${s}`], [`foot_${s}`]: [`foot_${s}`, `foot_${s}`] });
  const JOINT_ALIAS = { spine_03: "chest", neck_01: "neck" };
  for (const s of ["l", "r"]) Object.assign(JOINT_ALIAS, { [`upperarm_${s}`]: `shoulder_${s}`, [`lowerarm_${s}`]: `elbow_${s}`, [`thigh_${s}`]: `hip_${s}`, [`calf_${s}`]: `knee_${s}`,
    [`${s === "l" ? "left" : "right"}_elbow`]: `elbow_${s}`, [`${s === "l" ? "left" : "right"}_hand`]: `hand_${s}`, [`${s === "l" ? "left" : "right"}_knee`]: `knee_${s}`,
    [`${s === "l" ? "left" : "right"}_shoulder`]: `shoulder_${s}`, [`${s === "l" ? "left" : "right"}_foot`]: `foot_${s}`, [`wrist_${s}`]: `hand_${s}`, [`ankle_${s}`]: `foot_${s}` });
  const BONE_JOINTS = { pelvis: "pelvis", chest: "chest", neck: "neck", head: "head" };
  for (const s of ["l", "r"]) Object.assign(BONE_JOINTS, { [`upperarm_${s}`]: `shoulder_${s}`, [`lowerarm_${s}`]: `elbow_${s}`, [`hand_${s}`]: `hand_${s}`, [`thigh_${s}`]: `hip_${s}`, [`calf_${s}`]: `knee_${s}`, [`foot_${s}`]: `foot_${s}` });
  const JOINT_DOC = j => `Joint ${j} of the opponent (contact bone ${JOINTS[j][0]}, measured from ${JOINTS[j][1]}).`;

  const MACRO_OPTS = ["ms", "ease"];
  // Methods of a wrestler (A.pose(...), A.dashTo(...)).
  const WMETHODS = {
    pose: { params: [P("position", "position", "A named position: NEUTRAL, TIE, SINGLE, FRONTHEAD, TOP, BROKEN, NEARFALL or REAR.")], options: ["part", "mirror", "ease", "leave"], kind: "pose",
      doc: "Key the whole pose of a named position (20 channels, the character set of clip({ rig })). Moves on the same line after it override single channels.", example: "A.pose(NEUTRAL) + B.pose(NEUTRAL)" },
    hold: { params: [P("moves", "channels", "Moves whose channels hold, for example torso.rot, hand_l.to, elbow_r.swivel.")], options: ["ease", "leave"], kind: "hold", variadic: true,
      doc: "Key each named channel with the value it has (a hold). The decompiler gathers the channels whose key repeats the key before.", example: "A.hold(torso.rot, head.rot, foot_l.to)" },
    channel: { params: [P("id", "string", "Channel id, for example 'fk.pelvis.rot'."), P("props", "object", "Channel properties: { interp: 'linear' }.")], options: [], kind: "channel",
      doc: "Set properties of a channel (the path type: interp 'linear').", example: "A.channel('pelvis.pos', { interp: 'linear' })" },
    dashTo: { params: [P("forward", "number", "Where the pelvis goes, forward (own frame).", { unit: "cm" }), P("left", "number", "To the left (own frame).", { unit: "cm" })], options: ["speed", "stepLen", "lean", "ease"], kind: "macro",
      doc: "A short burst of steps (about 3 m/s, 60 cm steps) leaning forward; the feet keep the stance and are pinned when planted.", example: "A.dashTo(60, 0)", std: ["dashSpeed", "dashStep"] },
    hopTo: { params: [P("forward", "number", "Where the pelvis lands, forward (own frame).", { unit: "cm" }), P("left", "number", "To the left (own frame).", { unit: "cm" })], options: ["ms", "clearance"], kind: "macro",
      doc: "Both feet leave and land together; the hips dip on the take-off and the knees absorb the landing.", example: "A.hopTo(20, 0)", std: ["hopMs", "hopClear"] },
    duck: { params: [P("depth", "number", "How far the hips drop.", { unit: "cm", optional: true, std: "duckDepth" })], options: MACRO_OPTS, kind: "macro",
      doc: "A level change: the hips drop with the back straight and the head up; planted feet stay pinned.", example: "A.duck(20)", std: ["duckDepth", "duckMs"] },
    face: { params: [P("target", "facing", "B (the opponent) or a yaw in degrees in the wrestler's own frame (0 = the root's forward).")], options: ["ms"], kind: "macro",
      doc: "Pivot on the feet to face the opponent or a yaw (faceMs per 90 degrees); a turn of more than 45 degrees steps around.", example: "A.face(B)", std: ["faceMs"] },
    retreat: { params: [P("distance", "number", "How far back.", { unit: "cm", optional: true })], options: ["stepMs", "stepLen", "steps"], kind: "macro",
      doc: "Back steps keeping the stance, the rear foot first.", example: "A.retreat(60)", std: ["retreatStep", "retreatMs"] },
    sidestep: { params: [P("distance", "number", "How far.", { unit: "cm", optional: true }), P("side", "side", "'left' or 'right'.", { optional: true })], options: ["stepMs", "stepLen", "steps"], kind: "macro",
      doc: "A shuffle to the side: the lead foot, then the trail foot, keeping the stance.", example: "A.sidestep(40, 'left')", std: ["sidestepStep", "sidestepMs"] },
    shuffle: { params: [P("distance", "number", "How far.", { unit: "cm", optional: true }), P("side", "side", "'left' or 'right'.", { optional: true })], options: ["stepMs", "stepLen", "steps"], kind: "macro",
      doc: "The same as sidestep.", example: "A.shuffle(30, 'right')", std: ["sidestepStep", "sidestepMs"] },
    circle: { params: [P("degrees", "number", "Arc around the opponent; positive circles to the wrestler's left.", { unit: "°" })], options: ["stepMs"], kind: "macro",
      doc: "Circle around the opponent keeping the distance and facing him, in pairs of steps (lead foot first).", example: "A.circle(30)", std: ["circleStep", "circleMs"] },
    stance: { params: [P("level", "level", "'high', 'mid' or 'low'.")], options: MACRO_OPTS, kind: "macro",
      doc: "Take a stance: pelvis height 84, 72 or 60 cm (at 178 cm) with the matching hip and spine angles.", example: "A.stance('low')", std: ["stanceMs"] },
    penetrationStep: { params: [], options: ["ms", "lead", "distance", "depth"], kind: "macro",
      doc: "The shot step: the lead foot steps deep, the hips drop and drive forward with the back straight and the head up; the trail foot comes up on the toes.", example: "A.penetrationStep()", std: ["penDistance", "penDepth", "penMs"] },
    sprawl: { params: [], options: ["ms", "back"], kind: "macro",
      doc: "Hips to the mat and the legs kicked back, hands posted; the feet are pinned where they land.", example: "B.sprawl()", std: ["sprawlBack", "sprawlMs"] },
    standUp: { params: [], options: ["ms", "level"], kind: "macro",
      doc: "Back up into a stance (mid by default): the feet step under the hips one after the other, then the hips rise.", example: "A.standUp()", std: ["standUpMs"] },
    lunge: { params: [P("forward", "number", "Where the lead foot is planted, forward (own frame).", { unit: "cm" }), P("left", "number", "To the left (own frame).", { unit: "cm" })], options: ["ms", "sink", "lead"], kind: "macro",
      doc: "One big step with the lead foot; the hips follow 60 % of the way and drop.", example: "A.lunge(40, 0)", std: ["lungeMs", "lungeDrop"] },
  };
  // A track (a layer of one wrestler) and a driver group are named by A.track('...') and A.driver('...'); what follows
  // the call writes into them.
  WMETHODS.track = { params: [P("name", "string", "Name of the track (its id, where two tracks of the wrestler have one name).")], options: ["mode", "weight", "targets", "color", "enabled", "mute", "solo", "locked", "note", "id", "raw", "drop"], kind: "track",
    doc: "A track of the wrestler: a layer over the base keys (project.tracks), made by its first statement. Alone it sets the track's settings; followed by a part and a move it keys the track at the cursor.", example: "A.track('Lift the hips', { mode: 'additive', weight: 80 })" };
  WMETHODS.driver = { params: [P("name", "string", "Name of the driver group (its id, where two groups of the wrestler have one name).")], options: ["enabled", "scriptEnabled", "ranges", "id", "raw", "drop"], kind: "driver",
    doc: "A driver group of the wrestler (project.drivers.groups), made by its first statement: primitives dragged in the viewport, assignments from their values to channels, and a script. Alone it sets the group's settings; followed by rotator, slider, plane, assign, lookAt, script or key it writes into the group.", example: "A.driver('Spine twist', { enabled: false })" };
  // What a track takes besides the parts of its wrestler (A.track('Lift').pelvis.to(...)).
  const TMETHODS = {
    weight: { params: [P("value", "number", "The weight curve of the track.", { unit: "%" })], options: KEY_OPTS, kind: "set", doc: "Key the weight curve of the track (0 to 100; it multiplies the track's weight). Without a value: hold.", example: "A.track('Lift the hips').weight(0)" },
    weightBy: { params: [P("delta", "number", "The weight curve of the track.", { unit: "%" })], options: KEY_OPTS, kind: "add", doc: "Key a change of the weight curve of the track from its previous key.", example: "A.track('Lift the hips').weightBy(50)" },
    hold: { ...WMETHODS.hold, doc: "Key each named channel of the track with the value it has (a hold).", example: "A.track('Lift the hips').hold(pelvis.to, hand_r.to)" },
    channel: { ...WMETHODS.channel, doc: "Set properties of a channel of the track (the path type: interp 'linear').", example: "A.track('Lift the hips').channel('pelvis.pos', { interp: 'linear' })" },
  };
  const PRIM = (what, example) => ({ params: [P("name", "string", "Name of the primitive (its id, where two primitives of the group have one name).")], options: ["bone", "at", "pos", "rot", "size", "axis", "range", "value", "id", "raw", "drop"], kind: "prim",
    doc: `A primitive of the group: ${what}. It sits in the world (at) or on a bone (bone, pos); key() keys its value.`, example });
  const PRIM_NAME = P("primitive", "string", "Name of the primitive.");
  // Statements of a driver group (A.driver('Spine twist').rotator(...)).
  const DMETHODS = {
    rotator: PRIM("a ring with a handle, whose value is an angle about its axis in degrees", "A.driver('Spine twist').rotator('Twist', { bone: 'pelvis', pos: [0, 14, 0], range: [-60, 60] })"),
    slider: PRIM("a rail with a knob, whose value is a distance along its axis in cm", "A.driver('Reach').slider('Lift', { at: [45, 0, 140], range: [0, 30] })"),
    plane: PRIM("a square with a puck, whose value is two coordinates u and v in cm", "A.driver('LookAt').plane('Look target', { at: [70, 0, 160], range: [[-60, 60], [-45, 45]] })"),
    assign: { params: [PRIM_NAME, P("channel", "channelId", "Channel that is driven, for example 'head.rot' or 'fk.spine_01.rot'."), P("component", "component", "Which number of the channel: forward, left, up (a position), pitch, yaw, roll (a rotation), x, y, z (an FK channel); none for a channel of one number.", { optional: true })],
      options: ["scale", "add", "from", "raw", "drop"], kind: "assign", doc: "Drive a channel from the value of a primitive: channel = add + scale × value. Several assignments on one primitive move bones together.", example: "A.driver('Spine twist').assign('Twist', 'fk.spine_01.rot', 'y', { scale: 0.2 })" },
    lookAt: { params: [PRIM_NAME, P("bone", "string", "Bone whose forward axis is aimed at the handle: the head, the neck or a limb bone.")], options: ["weight", "target", "raw", "drop"], kind: "lookAt",
      doc: "Aim a bone at the handle of a primitive (yaw within 90 degrees, pitch within 70).", example: "A.driver('LookAt').lookAt('Look target', 'head')" },
    script: { params: [P("text", "string", "JavaScript that runs once per frame (README, Drivers). A string between backticks may span lines.")], options: [], kind: "script",
      doc: "The script of the group. The editor runs it only when its text is trusted in the tab (Drivers tab, Trust scripts in this project).", example: "A.driver('Lag').script(`$head.yaw = clamp($prim.Turn.value, -80, 80);`)" },
    key: { params: [PRIM_NAME, P("value", "number", "Its value at the cursor: degrees, cm, or u and v of a plane.")], options: KEY_OPTS, kind: "set", variadic: true,
      doc: "Key the value of a primitive at the cursor. Without a value: hold.", example: "A.driver('Lag').key('Turn', 60, { ease: 'inOut' })" },
    keyBy: { params: [PRIM_NAME, P("delta", "number", "The change of its value: degrees, cm, or u and v of a plane.")], options: KEY_OPTS, kind: "add", variadic: true,
      doc: "Key a change of the value of a primitive from its previous key.", example: "A.driver('Lag').keyBy('Turn', -15)" },
    channel: { params: [PRIM_NAME, P("props", "object", "Channel properties: { interp: 'linear' }.")], options: [], kind: "channel", doc: "Set properties of the key channel of a primitive (the path type: interp 'linear').", example: "A.driver('Lag').channel('Turn', { interp: 'linear' })" },
  };
  const TRACK_COLORS = ["#38bdf8", "#f472b6", "#a3e635", "#fbbf24", "#c084fc", "#fb923c", "#2dd4bf", "#f87171"];      // the editor's (core-1.2.js)
  const PRIM_RANGE = { rotator: [-180, 180], slider: [-50, 50], plane: [[-50, 50], [-50, 50]] }, PRIM_AXIS = { rotator: "y", slider: "x", plane: "z" };
  // names of the three numbers of a channel, in the order the editor stores them
  const COMPONENTS = { pos: ["left", "up", "forward"], rot: ["pitch", "yaw", "roll"], vec: ["x", "y", "z"] };
  const lookTarget = bone => ({ head: "head.rot", spine_03: "torso.rot", pelvis: "pelvis.rot" }[bone] || `fk.${bone}.rot`);
  const knownChannel = chId => !!CONTROLS[chId] || /^fk\..+\.(rot|pos)$/.test(chId) || /^ikfk\./.test(chId);
  // Global functions.
  const GLOBALS = {
    clip: { params: [P("name", "string", "Name of the clip.")], options: ["fps", "rig", "take", "start"], doc: "The clip's name, frame rate, character set and take. Write it first.", example: "clip('T_ArmDrag_R_S', { fps: 60, rig: 'Male' })" },
    defaults: { params: [P("values", "object", "Standard durations and sizes, for example { snapMs: 250 }.")], options: Object.keys(STD), doc: "Change the standard durations and sizes for the rest of the script.", example: "defaults({ snapMs: 200, releaseMs: 100, stepMs: 300 })" },
    limits: { params: [P("kind", "string", "Kind of clip: 'general' or 'throw'.")], options: [], doc: "The limits of the kinematic checks for this clip: 'general' (ordinary wrestling) or 'throw' (a wrestler is thrown, lifted, taken down or drops to the mat). Without it the kind follows from the motion (see Kinematic limits).", example: "limits('throw')" },
    delay: { params: [P("ms", "number", "How long.", { unit: "ms" })], options: [], doc: "Advance the time cursor. Each key falls on the frame nearest to the cursor (frame = round(ms × fps / 1000)).", example: "delay(500)" },
    wait: { params: [P("ms", "number", "How long.", { unit: "ms" })], options: [], doc: "The same as delay.", example: "wait(250)" },
    at: { params: [P("ms", "number", "Time from the start of the clip.", { unit: "ms" })], options: [], doc: "Set the time cursor.", example: "at(1200)" },
    atFrame: { params: [P("frame", "number", "Frame number.", { unit: "frame" })], options: [], doc: "Set the time cursor to an exact frame (used for fractional frames).", example: "atFrame(48)" },
    end: { params: [], options: [], doc: "The clip ends at the cursor (its last frame).", example: "end()" },
    mark: { params: [P("name", "string", "Name of the marker.")], options: ["kind", "id", "raw", "drop"], doc: "A frame marker at the cursor (an event by default; kind 'branch' is a branch boundary).", example: "mark('Bridge')" },
    notify: { params: [P("name", "string", "Name of the Anim Notify.")], options: ["track", "ms", "frames", "char", "payload", "color", "class", "id", "raw", "drop"], doc: "An Anim Notify at the cursor; with ms (or frames) a notify state of that length.", example: "notify('Grip', { track: 'Events', payload: { label: 'Grip' } })" },
    extras: { params: [P("data", "object", "Data that the statements do not show.")], options: [], doc: "Data of the clip that the statements do not show (ids, solved grip offsets, wrestler settings, the body measures of the movements, fields the editor does not know). The decompiler writes it last; keep it to keep the clip exact.", example: "extras({ ... })" },
  };
  const GLOBAL_ALIAS = { Delay: "delay", Wait: "wait", Mark: "mark", End: "end" };
  const WRESTLER_ALIAS = { A: "A", B: "B", Player_A: "A", Player_B: "B", PlayerA: "A", PlayerB: "B" };
  const CONSTANTS = {
    A: "Wrestler A: performs the technique (left in the profile view). Its root is at forward -70 facing +forward.",
    B: "Wrestler B: the opponent. Its root is at forward +70, facing A (yaw 180).",
    Mat: "The mat: snapTo(Mat) pins a foot, knee or hand where it is (or at { at: [f, l, u] }).",
  };
  for (const n of POSITIONS) CONSTANTS[n] = `Position ${n}: ${POSITION_DOC[n]}`;
  const SCHEMA = { version: VERSION, STD, MIN_MS, LIMITS, EASES, POSITIONS, OPTIONS, METHODS, EFFECTORS, WMETHODS, TMETHODS, DMETHODS, GLOBALS, JOINTS, CONSTANTS };

  // ================================================================== tokenizer and parser
  const PUNCT = "()[]{}.,:;+-*/=";
  function tokenize(src) {
    const toks = [], n = src.length;
    let i = 0;
    while (i < n) {
      const c = src[i], s = i;
      if (c === "\n") { toks.push({ t: "nl", s, e: i + 1 }); i++; continue; }
      if (c === " " || c === "\t" || c === "\r" || c === "\f" || c === "\v" || c === " ") { i++; continue; }
      if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; toks.push({ t: "comment", s, e: i }); continue; }
      if (c === "/" && src[i + 1] === "*") { const j = src.indexOf("*/", i + 2); i = j < 0 ? n : j + 2; toks.push({ t: "comment", s, e: i }); continue; }
      if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] || ""))) {
        const m = src.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
        i += m[0].length; toks.push({ t: "num", s, e: i, v: +m[0], raw: m[0] }); continue;
      }
      if (c === "'" || c === '"' || c === "`") {
        let j = i + 1, out = "", ok = false;
        while (j < n) {
          const d = src[j];
          if (d === c) { ok = true; j++; break; }
          if (d === "\n" && c !== "`") break;
          if (d === "\\") { const x = src[j + 1]; const map = { n: "\n", t: "\t", r: "\r", "\\": "\\", "'": "'", '"': '"', "`": "`", 0: "\0" };
            if (x === "u") { out += String.fromCharCode(parseInt(src.slice(j + 2, j + 6), 16)); j += 6; continue; }
            out += map[x] !== undefined ? map[x] : x; j += 2; continue; }
          out += d; j++;
        }
        i = j; toks.push({ t: "str", s, e: i, v: out, bad: !ok }); continue;
      }
      if (/[A-Za-z_$]/.test(c)) { const m = src.slice(i).match(/^[A-Za-z_$][\w$]*/); i += m[0].length; toks.push({ t: "id", s, e: i, v: m[0] }); continue; }
      if (PUNCT.includes(c)) { toks.push({ t: "p", s, e: i + 1, v: c }); i++; continue; }
      toks.push({ t: "bad", s, e: i + 1, v: c }); i++;
    }
    toks.push({ t: "eof", s: n, e: n });
    return toks;
  }
  class ParseError extends Error { constructor(msg, s, e) { super(msg); this.s = s; this.e = e; } }

  function parse(src) {
    const all = tokenize(src), toks = all.filter(t => t.t !== "comment"), errors = [];
    let p = 0;
    const peek = (k = 0) => toks[Math.min(p + k, toks.length - 1)];
    const next = () => toks[p++];
    const isP = (t, v) => t.t === "p" && t.v === v;
    const fail = (msg, t = peek()) => { throw new ParseError(msg, t.s, Math.max(t.e, t.s + 1)); };
    const expectP = v => { const t = peek(); if (!isP(t, v)) fail(`Expected "${v}" but found ${desc(t)}.`); return next(); };
    const desc = t => (t.t === "eof" ? "the end of the script" : t.t === "nl" ? "the end of the line" : t.t === "str" ? "a string" : `"${src.slice(t.s, t.e)}"`);
    const skipNl = () => { while (peek().t === "nl") p++; };

    function primary() {
      const t = peek();
      if (t.t === "num") { next(); return { type: "num", value: t.v, raw: t.raw, s: t.s, e: t.e }; }
      if (t.t === "str") { next(); if (t.bad) throw new ParseError("The string is not closed.", t.s, t.e); return { type: "str", value: t.v, s: t.s, e: t.e }; }
      if (t.t === "id") {
        next();
        if (t.v === "true" || t.v === "false") return { type: "lit", value: t.v === "true", s: t.s, e: t.e };
        if (t.v === "null") return { type: "lit", value: null, s: t.s, e: t.e };
        if (t.v === "undefined") return { type: "lit", value: undefined, s: t.s, e: t.e };
        return { type: "id", name: t.v, s: t.s, e: t.e };
      }
      if (isP(t, "(")) { next(); skipNl(); const x = expr(); skipNl(); const c = expectP(")"); return { ...x, s: t.s, e: c.e, paren: true }; }
      if (isP(t, "[")) {
        next(); const items = []; skipNl();
        while (!isP(peek(), "]")) { items.push(expr()); skipNl(); if (isP(peek(), ",")) { next(); skipNl(); } else break; }
        skipNl(); const c = expectP("]");
        return { type: "arr", items, s: t.s, e: c.e };
      }
      if (isP(t, "{")) {
        next(); const props = []; skipNl();
        while (!isP(peek(), "}")) {
          const k = peek();
          if (k.t !== "id" && k.t !== "str" && k.t !== "num") fail(`Expected an option name but found ${desc(k)}.`);
          next(); skipNl();
          let value;
          if (isP(peek(), ":")) { next(); skipNl(); value = expr(); }
          else if (k.t === "id") value = { type: "id", name: k.v, s: k.s, e: k.e };
          else fail(`Expected ":" after the option name.`);
          props.push({ key: String(k.v), ks: k.s, ke: k.e, value });
          skipNl(); if (isP(peek(), ",")) { next(); skipNl(); } else break;
        }
        skipNl(); const c = expectP("}");
        return { type: "obj", props, s: t.s, e: c.e };
      }
      fail(`Unexpected ${desc(t)}.`);
    }
    function postfix(x) {
      for (;;) {
        const t = peek();
        if (isP(t, ".")) {
          next(); const n = peek();
          if (n.t !== "id") fail(`Expected a name after "." but found ${desc(n)}.`);
          next(); x = { type: "member", obj: x, prop: n.v, ps: n.s, pe: n.e, s: x.s, e: n.e };
        } else if (isP(t, "(")) {
          next(); const args = [];
          // a line that starts a new statement ends an unclosed call (so one missing ")" is one error)
          const newStatement = () => { const u = peek(), n2 = peek(1); return toks[p - 1] && toks[p - 1].t === "nl" && u.t === "id" && (WRESTLER_ALIAS[u.v] || GLOBALS[u.v] || GLOBAL_ALIAS[u.v] || /^(let|const|var)$/.test(u.v)) && n2.t === "p" && (n2.v === "." || n2.v === "(" || /^(let|const|var)$/.test(u.v)); };
          const unclosed = () => { throw new ParseError(`The parenthesis of this call is not closed.`, t.s, t.e); };
          skipNl(); if (newStatement()) unclosed();
          while (!isP(peek(), ")")) { args.push(expr()); skipNl(); if (newStatement()) unclosed(); if (isP(peek(), ",")) { next(); skipNl(); if (newStatement()) unclosed(); } else break; }
          skipNl(); if (newStatement()) unclosed(); const c = expectP(")");
          x = { type: "call", callee: x, args, s: x.s, e: c.e, open: t.s };
        } else if (isP(t, "[") && (x.type === "id" || x.type === "member" || x.type === "call")) {
          next(); skipNl(); const k = expr(); skipNl(); const c = expectP("]");
          x = { type: "index", obj: x, key: k, s: x.s, e: c.e };
        } else return x;
      }
    }
    function unary() {
      const t = peek();
      if (isP(t, "-")) { next(); const a = unary(); return { type: "neg", a, s: t.s, e: a.e }; }
      if (isP(t, "+")) { next(); return unary(); }
      return postfix(primary());
    }
    function mul() { let a = unary(); while (isP(peek(), "*") || isP(peek(), "/")) { const op = next().v; const b = unary(); a = { type: "bin", op, a, b, s: a.s, e: b.e }; } return a; }
    function expr() { let a = mul(); while (isP(peek(), "+") || isP(peek(), "-")) { const op = next().v; skipNl(); const b = mul(); a = { type: "bin", op, a, b, s: a.s, e: b.e }; } return a; }
    function statement() {
      const t = peek();
      if (t.t === "id" && (t.v === "let" || t.v === "const" || t.v === "var")) {
        next(); const n = peek(); if (n.t !== "id") fail("Expected a name after " + t.v + ".");
        next(); expectP("="); skipNl(); const value = expr();
        return { type: "let", name: n.v, ns: n.s, ne: n.e, value, s: t.s, e: value.e };
      }
      const terms = [postfix(primary())];
      for (;;) {
        if (isP(peek(), "+")) { next(); skipNl(); terms.push(postfix(primary())); continue; }
        if (peek().t === "nl") { let k = 0; while (peek(k).t === "nl") k++; if (isP(peek(k), "+")) { p += k + 1; skipNl(); terms.push(postfix(primary())); continue; } }
        break;
      }
      return { type: "group", terms, s: terms[0].s, e: terms[terms.length - 1].e };
    }
    const stmts = [];
    for (;;) {
      while (peek().t === "nl" || isP(peek(), ";")) p++;
      if (peek().t === "eof") break;
      const start = p;
      try {
        const st = statement();
        const t = peek();
        if (!(t.t === "nl" || t.t === "eof" || isP(t, ";"))) fail(`Expected the end of the statement but found ${desc(t)}.` + (isP(t, "(") ? "" : " Join simultaneous moves with +."));
        stmts.push(st);
      } catch (err) {
        if (!(err instanceof ParseError)) throw err;
        errors.push({ s: err.s, e: err.e, msg: err.message });
        if (p === start) p++;
        const atLineStart = toks[p - 1] && toks[p - 1].t === "nl" && p > start;
        if (!atLineStart) while (peek().t !== "nl" && peek().t !== "eof") p++;
      }
    }
    return { stmts, errors, tokens: all };
  }

  // ================================================================== source positions
  function lineIndex(src) { const starts = [0]; for (let i = 0; i < src.length; i++) if (src[i] === "\n") starts.push(i + 1); return starts; }
  function posOf(starts, off) { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= off) lo = m; else hi = m - 1; } return { line: lo + 1, col: off - starts[lo] + 1 }; }

  // ================================================================== chains of a statement
  // A term such as A.hand_r.to(1, 2, 3) becomes the segments [A] [.hand_r] [.to] [(args)].
  function chainOf(node) {
    const segs = [];
    (function walk(x) {
      if (x.type === "member") { walk(x.obj); segs.push({ k: "name", v: x.prop, s: x.ps, e: x.pe }); }
      else if (x.type === "call") { walk(x.callee); segs.push({ k: "call", args: x.args, s: x.open, e: x.e, node: x }); }
      else if (x.type === "index") { walk(x.obj); segs.push({ k: "index", key: x.key, s: x.key.s, e: x.e }); }
      else if (x.type === "id") segs.push({ k: "name", v: x.name, s: x.s, e: x.e });
      else segs.push({ k: "expr", node: x, s: x.s, e: x.e });
    })(node);
    return segs;
  }

  // ================================================================== compile
  class CompileError extends Error { constructor(msg, node, extra = {}) { super(msg); this.node = node; Object.assign(this, extra); } }
  const msToFrames = (ms, fps) => Math.round(ms * fps / 1000);
  const framesToMs = (f, fps) => Math.round(f * 1000 / fps);
  const easeValue = (v, node) => {
    if (v === undefined || v === null) return undefined;
    if (typeof v === "string") {
      const n = EASE_ALIASES[v] || v;
      if (!(n in EASES)) throw new CompileError(`Unknown ease "${v}". Use ${Object.keys(EASES).join(", ")} or [x1, y1, x2, y2].` + suggest(v, Object.keys(EASES)), node);
      return n === "linear" ? null : clone(EASES[n]);
    }
    if (Array.isArray(v) && v.length === 4 && v.every(x => typeof x === "number")) return v.slice();
    if (isObj(v) && v.raw !== undefined) return clone(v.raw);
    throw new CompileError("An ease is a name or [x1, y1, x2, y2].", node);
  };
  const easeName = e => {
    if (e === undefined) return undefined;
    if (e === "step") return "hold";
    for (const [n, v] of Object.entries(EASES)) if (Array.isArray(v) && same(v, e)) return n;
    if (Array.isArray(e) && e.length === 4 && e.every(x => typeof x === "number")) return e;
    return { raw: e };
  };

  /**
   * Compiles a script into a project.
   *   opts.base     a project whose wrestler settings (names, colours, models, rigs) are used when the script has no
   *                 extras (the editor's current project)
   *   opts.poses    the table of named positions (default: the global MScriptPoses)
   *   opts.rigs     { A: rig, B: rig } with restPelvis, arm, leg ... for the macros and checks (default: the male rig)
   * Returns { ok, project, errors, warnings, map, blocks }; errors and warnings carry line, col, endLine, endCol, msg.
   */
  function compile(src, opts = {}) {
    const parsed = parse(src), starts = lineIndex(src), errors = [], warnings = [];
    const where = (s, e) => { const a = posOf(starts, s), b = posOf(starts, Math.max(s, e)); return { s, e, line: a.line, col: a.col, endLine: b.line, endCol: b.col }; };
    for (const er of parsed.errors) errors.push({ ...where(er.s, er.e), msg: er.msg, kind: "syntax" });
    const poses = opts.poses || (typeof MScriptPoses !== "undefined" ? MScriptPoses : null);
    const base = opts.base || null;
    const S = {
      name: base ? base.name : "Untitled", fps: base && base.fps ? base.fps : 60, take: base ? base.take || "" : "", rig: rigOfProject(base), start: "NEUTRAL", length: null,
      cursor: 0, exact: null, std: Object.fromEntries(Object.entries(STD).map(([k, v]) => [k, v[0]])),
      chars: {}, order: [], contacts: [], open: [], markers: [], notifies: [], tracks: [], groups: [], decls: 0, extras: null, vars: {},
      map: [], blocks: [], seeded: new Set(), sawClip: false, curStmt: null, rigs: opts.rigs || {},
    };
    const charIds = () => S.order;
    const ensureChar = id => {
      if (!S.chars[id]) { S.chars[id] = { id, ch: {}, props: {} }; if (!S.order.includes(id)) S.order.push(id); }
      return S.chars[id];
    };
    const frameNow = () => (S.exact !== null ? S.exact : msToFrames(S.cursor, S.fps));
    const rigOf = id => ({ ...RIG, ...(S.rigs[id] || {}) });
    // keys: per channel a Map frame -> { f, v, arrive, leave, src, rawKey }
    const chanOf = (id, chId) => { const c = ensureChar(id); return c.ch[chId] || (c.ch[chId] = { keys: new Map(), props: null }); };
    function putKey(id, chId, f, v, { arrive, leave, src, raw } = {}) {
      const ch = chanOf(id, chId), k = { f, v: clone(v), src: src || S.curStmt };
      if (arrive !== undefined) k.arrive = arrive;
      if (leave !== undefined) k.leave = leave;
      if (raw) k.raw = clone(raw);
      ch.keys.set(f, k);
      const lay = S.chars[id].layer;
      S.map.push(lay ? { kind: "layerKey", char: lay.char, layer: lay.name, ch: chId, f, src: k.src } : { kind: "key", char: id, ch: chId, f, src: k.src });
      return k;
    }
    // the keys of a channel as the editor would store them (eases moved onto the earlier key)
    function keysOf(ch) {
      const ks = [...ch.keys.values()].sort((a, b) => a.f - b.f);
      return ks.map((k, i) => {
        const o = { f: k.f, v: k.v };
        const nx = ks[i + 1];
        let e = k.leave !== undefined ? k.leave : undefined;
        if (nx && nx.arrive !== undefined && nx.arrive !== null) e = nx.arrive;
        if (nx && nx.arrive === null && k.leave === undefined) e = undefined;
        if (e !== undefined && e !== null) o.e = e;
        if (k.raw) Object.assign(o, k.raw);
        return o;
      });
    }
    function valueAt(id, chId, f, without) {
      const c = S.chars[id], ch = c && c.ch[chId];
      if (!ch || !ch.keys.size) return null;
      let keys = keysOf(ch);
      if (without) { keys = keys.filter(k => k.f !== f); if (!keys.length) return null; }
      return evalChannel({ keys, interp: ch.props && ch.props.interp }, null, f, CONTROLS[chId] && CONTROLS[chId][0] === "enum" ? "enum" : "num");
    }
    const prevKey = (id, chId, f) => { const c = S.chars[id], ch = c && c.ch[chId]; if (!ch) return null; let best = null; for (const k of ch.keys.values()) if (k.f < f && (!best || k.f > best.f)) best = k; return best; };
    const hasAnyKey = id => S.chars[id] && Object.values(S.chars[id].ch).some(c => c.keys.size);

    // ---- named positions
    function positionValues(name, part, mirror, node) {
      if (!poses) throw new CompileError("The table of named positions (editor/ext/mscript-poses.js) is not loaded.", node);
      const table = poses.sexes && (poses.sexes[S.rig] || poses.sexes.Male);
      if (!table || !table[name]) throw new CompileError(`Unknown position ${name}.` + suggest(name, POSITIONS), node);
      const vals = table[name][part === "B" ? 1 : 0];
      return mirror ? mirrorValues(vals) : vals;
    }
    function keyPose(id, name, o, node) {
      const vals = positionValues(name, o.part || id, !!o.mirror, node), f = frameNow();
      const arrive = easeValue(o.ease, node), leave = o.leave !== undefined ? easeValue(o.leave, node) : undefined;
      for (const [chId, v] of Object.entries(vals)) putKey(id, chId, f, v, { arrive: o.ease === undefined ? null : arrive, leave });
    }
    function seed(id, node) {
      if (hasAnyKey(id) || S.seeded.has(id)) return;
      S.seeded.add(id);
      if (!poses) throw new CompileError(`${id} has no keys yet. Start with ${id}.pose(NEUTRAL) or key its channels first.`, node);
      const vals = positionValues(S.start, id, false, node);
      for (const [chId, v] of Object.entries(vals)) putKey(id, chId, 0, v, { arrive: null, src: S.curStmt });
      warn(node, `${id} had no keys: it starts on ${S.start} at 0 ms (clip({ start }) names another position).`);
    }
    // the value of a channel at the cursor, for a hold or a relative move (seeds the wrestler when nothing is keyed)
    function current(id, chId, f, node, without) {
      let v = valueAt(id, chId, f, without);
      const lay = S.chars[id] && S.chars[id].layer;        // a track or a driver group: its neutral value, never a position
      if (lay) return v !== null ? v : lay.rest(chId);
      if (v === null) { seed(id, node); v = valueAt(id, chId, f); }
      if (v === null) v = clone(CONTROLS[chId] ? CONTROLS[chId][1] : 0);
      return v;
    }
    const warn = (node, msg, kind = "warning") => warnings.push({ ...where(node ? node.s : 0, node ? node.e : 0), msg, kind });

    // ---- evaluation of argument expressions
    function evalArg(x) {
      switch (x.type) {
        case "num": return x.value;
        case "str": return x.value;
        case "lit": return x.value;
        case "neg": { const a = evalArg(x.a); if (typeof a !== "number") throw new CompileError("Only a number can be negated.", x); return -a; }
        case "bin": {
          const a = evalArg(x.a), b = evalArg(x.b);
          if (typeof a !== "number" || typeof b !== "number") { if (x.op === "+" && typeof a === "string") return a + b; throw new CompileError(`"${x.op}" needs two numbers.`, x); }
          return x.op === "+" ? dadd(a, b) : x.op === "-" ? dsub(a, b) : x.op === "*" ? a * b : a / b;
        }
        case "arr": return x.items.map(evalArg);
        case "obj": { const o = {}; for (const pr of x.props) o[pr.key] = evalArg(pr.value); return o; }
        case "id": {
          if (x.name in S.vars) return clone(S.vars[x.name]);
          if (WRESTLER_ALIAS[x.name]) return { $wrestler: WRESTLER_ALIAS[x.name] };
          if (x.name === "Mat") return { $mat: true };
          if (POSITIONS.includes(x.name)) return { $position: x.name };
          if (EASE_ALIASES[x.name] || x.name in EASES) return EASE_ALIASES[x.name] || x.name;
          throw new CompileError(`Unknown name ${x.name}.` + suggest(x.name, [...Object.keys(S.vars), ...POSITIONS, "A", "B", "Mat"]), x);
        }
        case "member": {
          const o = evalArg(x.obj);
          if (o && o.$wrestler) {
            const j = JOINT_ALIAS[x.prop] || x.prop;
            if (!JOINTS[j]) throw new CompileError(`${o.$wrestler} has no joint ${x.prop} to hold.` + suggest(x.prop, Object.keys(JOINTS)), x);
            return { $target: o.$wrestler, joint: j };
          }
          if (o && o.$position && (x.prop === "A" || x.prop === "B")) return { $position: o.$position, part: x.prop };
          if (isObj(o) && x.prop in o) return o[x.prop];
          throw new CompileError(`Cannot read ${x.prop} here.`, x);
        }
        case "call": {
          const segs = chainOf(x);
          if (segs.length === 3 && segs[0].k === "name" && WRESTLER_ALIAS[segs[0].v] && segs[1].v === "bone" && segs[2].k === "call") {
            const b = evalArg(segs[2].args[0]);
            return { $target: WRESTLER_ALIAS[segs[0].v], bone: b };
          }
          throw new CompileError("A call cannot be used as a value here.", x);
        }
        default: throw new CompileError("This expression cannot be used here.", x);
      }
    }
    const num = (x, what, node) => { if (typeof x !== "number" || !Number.isFinite(x)) throw new CompileError(`${what} must be a number.`, node); return x; };
    function argsOf(seg, def, nameForMsg) {
      const params = def.params || [], args = seg.args.map(evalArg);
      let options = {};
      const hasOpts = (def.options || []).length > 0;
      const last = args[args.length - 1];
      const plain = isObj(last) && !last.$target && !last.$mat && !last.$position && !last.$wrestler;
      if (hasOpts && plain && (args.length > params.length || !params.length || params[params.length - 1].type !== "object")) options = args.pop();
      if (args.length > params.length && !def.variadic) throw new CompileError(`${nameForMsg} takes ${params.length} value${params.length === 1 ? "" : "s"}${hasOpts ? " and { options }" : ""}; found ${args.length}.`, seg.args[params.length] || seg);
      // option names against the schema
      const optNode = seg.args.find(a => a.type === "obj");
      for (const k of Object.keys(options)) if (!(def.options || []).includes(k)) {
        const pr = optNode && optNode.props.find(q => q.key === k);
        throw new CompileError(`${nameForMsg} has no option ${k}. Options: ${(def.options || []).join(", ") || "none"}.` + suggest(k, def.options || []), pr ? { s: pr.ks, e: pr.ke } : seg);
      }
      return { args, options, optNode };
    }
    const optNodeOf = (optNode, k, fallback) => { const pr = optNode && optNode.props.find(q => q.key === k); return pr ? pr.value : fallback; };
    const durationOf = (ms, what, node, minKey) => {
      if (typeof ms !== "number" || !(ms >= 0)) throw new CompileError(`${what} must be a duration in ms (a number of 0 or more).`, node);
      if (minKey && MIN_MS[minKey] && ms < MIN_MS[minKey]) warn(node, `${ms} ms is shorter than the minimum of ${MIN_MS[minKey]} ms for ${minKey}: the motion is not humanly possible.`, "kinematic");
      return msToFrames(ms, S.fps);
    };

    // ---- keys of a move
    const known = chId => !!CONTROLS[chId] || /^fk\..+\.(rot|pos)$/.test(chId) || /^ikfk\./.test(chId);
    function vecArg(args, n, node, what, chId) {
      if (args.length === 0) return null;
      if (chId && !known(chId)) return args;                // a channel of another kind: values as they are
      if (args.length !== n) throw new CompileError(`${what} takes ${n} value${n === 1 ? "" : "s"}; found ${args.length}.`, node);
      args.forEach((a, i) => num(a, `Value ${i + 1}`, node));
      return args;
    }
    function toValue(chId, vals) {
      if (!known(chId)) return vals.length === 1 ? clone(vals[0]) : clone(vals);
      const t = typeOf(chId);
      if (t === "pos") return toEditor(vals);
      if (t === "rot" || t === "vec") return vals.slice();
      return vals[0];
    }
    const fromValue = (chId, v) => (typeOf(chId) === "pos" ? fromEditor(v) : Array.isArray(v) ? v.slice() : [v]);
    function clampTo(chId, v, node) {
      const lim = limitsOf(chId);
      if (!lim) return v;
      if (lim.num) { const c = Math.min(lim.num[1], Math.max(lim.num[0], v)); if (c !== v) warn(node, `Clamped to the joint limit of ${chId}: ${fmt(r3(v))} -> ${fmt(c)} (${lim.num[0]} to ${lim.num[1]}).`, "kinematic"); return c; }
      if (lim.rot && Array.isArray(v)) {
        const c = v.map((x, i) => Math.min(lim.rot[i][1], Math.max(lim.rot[i][0], x)));
        if (c.some((x, i) => x !== v[i])) warn(node, `Clamped to the joint limits of ${chId}: [${v.map(x => fmt(r3(x))).join(", ")}] -> [${c.map(fmt).join(", ")}].`, "kinematic");
        return c;
      }
      return v;
    }
    function keyMove(id, chId, kind, args, options, node, optNode) {
      const f0 = frameNow(), t = typeOf(chId), n = t === "num" || t === "enum" ? 1 : 3;
      const vals = vecArg(args, n, node, "This move", chId);
      if (kind === "add" && vals && !vals.every(x => typeof x === "number")) throw new CompileError("A relative move needs numbers.", node);
      let durF = 0;
      if (options.ms !== undefined) durF = durationOf(options.ms, "ms", optNodeOf(optNode, "ms", node), kind === "add" ? "push" : "to");
      const fKey = f0 + durF;
      const arrive = options.ease !== undefined ? easeValue(options.ease, optNodeOf(optNode, "ease", node)) : null;
      const leave = options.leave !== undefined ? easeValue(options.leave, optNodeOf(optNode, "leave", node)) : undefined;
      let v;
      if (!vals) {                                      // hold: the value the channel has at the cursor (without a key there)
        v = current(id, chId, fKey, node, true);
      } else if (kind === "set") v = toValue(chId, vals);
      else {
        const pk = durF ? null : prevKey(id, chId, fKey);
        const from = durF ? current(id, chId, f0, node) : pk ? pk.v : current(id, chId, fKey, node);
        const d = toValue(chId, vals);
        v = Array.isArray(from) ? from.map((x, i) => dadd(x, d[i])) : dadd(from, d);
        if (!S.chars[id].layer) v = clampTo(chId, v, node);
      }
      if (durF > 0) {
        const c = S.chars[id] && S.chars[id].ch[chId];
        if (!c || !c.keys.has(f0)) putKey(id, chId, f0, current(id, chId, f0, node), {});
      }
      putKey(id, chId, fKey, v, { arrive, leave, raw: options.raw });
      return durF;
    }
    // shoulder push: the shoulder point moves; the torso turns and bends and the shoulder rises (levers 20, 45, 15 cm)
    function shoulderMove(id, sd, vec, node, timing) {
      const sign = sd === "r" ? 1 : -1;
      const dyaw = r3(Math.atan2(vec[0], 20) * DEG * sign), droll = r3(-Math.atan2(vec[1], 45) * DEG), dshrug = r3(Math.atan2(vec[2], 15) * DEG);
      return [["torso.rot", [0, dyaw, droll]], [`hand_${sd}.shrug`, dshrug]];
    }

    // ---- contacts
    function frameOfRoot(id) {
      const c = S.chars[id], yaw = c && c.base && c.base["root.yaw"] !== undefined ? c.base["root.yaw"] : (ROOT[id] || ROOT.A).yaw;
      const pos = c && c.base && c.base["root.pos"] ? c.base["root.pos"] : (ROOT[id] || ROOT.A).pos;
      return { yaw, pos };
    }
    // world editor axes <-> the wrestler's own frame (forward, left, up), exact for yaw 0, 90, 180, 270
    function worldDirToOwn(id, w) {
      const { yaw } = frameOfRoot(id), q = ((Math.round(yaw / 90) % 4) + 4) % 4;
      if (Math.abs(yaw - Math.round(yaw / 90) * 90) > 1e-9) return null;
      const [x, y, z] = w;                                   // x = pair left, y = up, z = pair forward
      const pf = z, pl = x;                                  // pair forward, pair left
      const r = [[pf, pl], [pl, -pf], [-pf, -pl], [-pl, pf]][q];
      return [r[0] + 0, r[1] + 0, y];
    }
    function ownDirToWorld(id, v) {
      const { yaw } = frameOfRoot(id), q = ((Math.round(yaw / 90) % 4) + 4) % 4;
      if (Math.abs(yaw - Math.round(yaw / 90) * 90) > 1e-9) return null;
      const [f, l, u] = v;
      const r = [[f, l], [-l, f], [-f, -l], [l, -f]][q];        // pair forward, pair left
      return [r[1] + 0, u, r[0] + 0];
    }
    const ownPointToWorld = (id, v) => { const d = ownDirToWorld(id, v); if (!d) return null; const { pos } = frameOfRoot(id); return d.map((x, i) => dadd(x, pos[i])); };
    function snap(id, effName, tgt, options, node, optNode) {
      const ed = EFFECTORS[effName], effId = ed.contact, f0 = frameNow();
      if (!tgt || !(tgt.$target || tgt.$mat)) throw new CompileError("snapTo needs a target: a joint of the opponent (B.elbow_r) or Mat.", node);
      const keyframe = options.blend !== undefined;
      let blendIn, blendOut, start, dur = 0;
      if (keyframe) {
        const b = options.blend;
        if (!Array.isArray(b) || b.length !== 2 || !b.every(x => typeof x === "number" && x >= 0)) throw new CompileError("blend is [in, out] in ms.", optNodeOf(optNode, "blend", node));
        blendIn = msToFrames(b[0], S.fps); blendOut = msToFrames(b[1], S.fps); start = f0;
      } else {
        const ms = options.ms !== undefined ? options.ms : S.std.snapMs;
        blendIn = durationOf(ms, "ms", optNodeOf(optNode, "ms", node), "snapTo"); blendOut = msToFrames(S.std.releaseMs, S.fps); start = f0 + blendIn; dur = blendIn;
      }
      let c;
      if (tgt.$mat) {
        if (!/^(foot|knee|hand)_[lr]$/.test(effId)) throw new CompileError("Only a foot, knee or hand can be pinned to the mat.", node);
        c = { type: "pin", name: options.name !== undefined ? options.name : contactName(effName, tgt), char: id, eff: effId, start, end: start, blendIn, blendOut, enabled: true, orient: true };
        if (options.pos !== undefined) c.pos = options.pos.slice();
        else if (options.at !== undefined) { const w = ownPointToWorld(id, options.at); if (!w) throw new CompileError("This wrestler's root yaw is not a multiple of 90 degrees: give the mat point as pos (world axes).", node); c.pos = w; }
        else { c.pos = limbWorld(id, effId, start, node); c.auto = true; }
      } else {
        const t = tgt.$target, j = tgt.joint ? JOINTS[tgt.joint] : [tgt.bone, tgt.bone];
        if (t === id) throw new CompileError(`${id} cannot grip itself.`, node);
        c = { type: "grip", name: options.name !== undefined ? options.name : contactName(effName, tgt), char: id, eff: effId, tChar: t, tBone: j[0], ref: options.ref !== undefined ? options.ref : j[1] };
        if (options.wOff !== undefined) c.wOff = options.wOff.slice();
        else { const o = options.offset || [0, 0, 0]; const w = ownDirToWorld(id, o); if (!w) throw new CompileError("This wrestler's root yaw is not a multiple of 90 degrees: give the offset as wOff (world axes).", node); c.wOff = w; }
        Object.assign(c, { off: [0, 0, 0], rot: [0, 0, 0, 1], start, end: start, blendIn, blendOut, enabled: true, orient: false, auto: true });
      }
      for (const k of ["orient", "enabled", "auto"]) if (options[k] !== undefined) c[k] = options[k];
      if (options.raw) Object.assign(c, clone(options.raw));
      for (const k of options.drop || []) delete c[k];
      const rec = { c, id, eff: effId, effName, target: tgt, keyframe, src: S.curStmt, closed: false, inlineId: options.id, noId: (options.drop || []).includes("id") };
      if (options.endFrame !== undefined) { c.end = num(options.endFrame, "endFrame", node); rec.closed = true; }
      else S.open.push(rec);
      S.contacts.push(rec);
      S.map.push({ kind: "contact", char: id, eff: effId, f: start, rec, src: S.curStmt });
      return dur;
    }
    function release(id, effName, tgt, options, node, optNode) {
      const effId = EFFECTORS[effName].contact, f0 = frameNow();
      let i = S.open.length - 1;
      for (; i >= 0; i--) {
        const r = S.open[i];
        if (r.id !== id || r.eff !== effId) continue;
        if (tgt && (tgt.$mat ? r.c.type !== "pin" : !(r.target.$target === tgt.$target && (r.target.joint === tgt.joint)))) continue;
        break;
      }
      if (i < 0) throw new CompileError(`${id}.${effName} has no open grip or mat pin to release.`, node);
      const r = S.open.splice(i, 1)[0];
      r.closed = true; r.relSrc = r.closeSrc = S.curStmt;
      if (r.keyframe && options.ms === undefined) { r.c.end = f0; return 0; }
      const ms = options.ms !== undefined ? options.ms : S.std.releaseMs, bf = durationOf(ms, "ms", optNodeOf(optNode, "ms", node), "release");
      r.c.end = f0; r.c.blendOut = bf;
      return bf;
    }
    // close a pin of a limb that is about to move (stepTo and the macros)
    function unpin(id, effId, f) {
      for (let i = S.open.length - 1; i >= 0; i--) {
        const r = S.open[i];
        if (r.id === id && r.eff === effId && r.c.type === "pin") { r.c.end = Math.max(r.c.start, f); r.closed = true; r.closeSrc = S.curStmt; S.open.splice(i, 1); }
      }
    }
    const pinned = (id, effId) => S.open.some(r => r.id === id && r.eff === effId && r.c.type === "pin");
    function pinAt(id, effId, f, blendIn = 2) {
      if (pinned(id, effId)) return;
      const W = effId.endsWith("_l") ? "Left" : "Right", part = effId.split("_")[0];
      const c = { type: "pin", name: `Step: ${W} ${part}`, char: id, eff: effId, start: f, end: f, blendIn, blendOut: 3, enabled: true, orient: true, pos: limbWorld(id, effId, f), auto: true };
      const rec = { c, id, eff: effId, effName: effId, target: { $mat: true }, keyframe: true, src: S.curStmt, closed: false, auto: true };
      S.open.push(rec); S.contacts.push(rec);
      S.map.push({ kind: "contact", char: id, eff: effId, f, rec, src: S.curStmt });
    }
    // world position (editor axes) of a limb target on frame f; a knee is estimated halfway between hip and ankle
    function limbWorld(id, effId, f, node) {
      const [part, sd] = effId.split("_"), chId = part === "knee" ? `foot_${sd}.pos` : `${part}_${sd}.pos`;
      const v = current(id, chId, f, node), own = fromEditor(v);
      if (part === "knee") { const pel = pelvisAbs(id, f, node); own[0] = r3((own[0] + pel[0]) / 2); own[1] = r3((own[1] + pel[1]) / 2); own[2] = 6; }
      const w = ownPointToWorld(id, own.map(r3));
      return w ? w.map(r3) : toEditor(own);
    }

    // ---- body state for the macros (the wrestler's own frame, cm and degrees)
    function pelvisAbs(id, f, node) {
      const off = fromEditor(current(id, "pelvis.pos", f, node)), rp = fromEditor(rigOf(id).restPelvis);
      return [off[0] + rp[0], off[1] + rp[1], off[2] + rp[2]];
    }
    function bodyAt(id, f, node) {
      seed(id, node);
      const g = chId => current(id, chId, f, node);
      return {
        f, pel: fromEditor(g("pelvis.pos")), pelAbs: pelvisAbs(id, f, node), rot: g("pelvis.rot").slice(), torso: g("torso.rot").slice(), head: g("head.rot").slice(),
        foot: { l: fromEditor(g("foot_l.pos")), r: fromEditor(g("foot_r.pos")) }, fyaw: { l: g("foot_l.yaw"), r: g("foot_r.yaw") }, froll: { l: g("foot_l.roll"), r: g("foot_r.roll") },
        hand: { l: fromEditor(g("hand_l.pos")), r: fromEditor(g("hand_r.pos")) },
      };
    }
    const rotAbout = (p, c, deg) => { const a = deg * RAD, dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a), p[2]]; };
    // keys of the movements: by default without a timing, so the editor's spline runs smoothly through them (a segment
    // between two held keys then starts and ends at rest)
    const KEYMAC = (id, chId, f, v, arrive = null) => putKey(id, chId, f, typeOf(chId) === "pos" ? toEditor(v.map(r3)) : Array.isArray(v) ? v.map(r3) : r3(v), { arrive: arrive === null ? null : clone(EASES[arrive] || null) });
    function holdAt(id, ids, f, node) { for (const chId of ids) { const c = S.chars[id].ch[chId]; if (!c || !c.keys.has(f)) putKey(id, chId, f, current(id, chId, f, node), {}); } }
    const BODY_IDS = ["pelvis.pos", "pelvis.rot", "torso.rot", "head.rot", "foot_l.pos", "foot_r.pos", "foot_l.yaw", "foot_r.yaw", "foot_l.roll", "foot_r.roll", "hand_l.pos", "hand_r.pos"];
    const gripping = (id, sd, f) => S.contacts.some(r => r.id === id && r.eff === `hand_${sd}` && r.c.type === "grip" && r.c.start - r.c.blendIn <= f && (!r.closed || r.c.end >= f));
    const onMat = (b, sd) => b.foot[sd][2] <= RIG.ankle + 6;
    // the support check: a limb that lifts while it is the only support
    function supportCheck(id, liftEff, f, node) {
      const b = bodyAt(id, f, node), sup = [];
      for (const sd of ["l", "r"]) if (`foot_${sd}` !== liftEff && onMat(b, sd)) sup.push(`foot_${sd}`);
      for (const sd of ["l", "r"]) if (`hand_${sd}` !== liftEff && b.hand[sd][2] <= 16) sup.push(`hand_${sd}`);
      for (const r of S.contacts) if (r.id === id && r.eff !== liftEff && r.c.start <= f && (!r.closed || r.c.end >= f)) sup.push(r.eff);
      for (const r of S.contacts) if (r.c.type === "grip" && r.c.tChar === id && r.c.start <= f && (!r.closed || r.c.end >= f)) sup.push("held by " + r.id);
      if (!sup.length) warn(node, `${id}.${liftEff} lifts while it is the only support (no other foot, knee or hand on the mat, and no contact holds ${id}).`, "kinematic");
    }
    // one step of a limb: lift, travel, plant (keys at f1, mid and f2), pins before and after
    function stepLimb(id, sd, part, from, to, f1, f2, lift, node, { pin = true } = {}) {
      const chId = `${part === "hand" ? "hand" : "foot"}_${sd}.pos`, effId = `${part}_${sd}`;
      unpin(id, effId, f1);
      if (part === "foot") unpin(id, `knee_${sd}`, f1);
      const fm = Math.round((f1 + f2) / 2);
      KEYMAC(id, chId, f1, from);
      if (fm > f1 && fm < f2) KEYMAC(id, chId, fm, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, Math.max(from[2], to[2]) + lift]);
      KEYMAC(id, chId, f2, to);
      if (pin) pinAt(id, effId, f2, 2);
    }
    // hands that hold no grip move rigidly with the body: turned about `center` by dYaw, then moved by dPel
    function carryHands(id, b, f, dPel, dYaw, center, arrive = null) {
      for (const sd of ["l", "r"]) {
        if (gripping(id, sd, f)) continue;
        let h = b.hand[sd].slice();
        if (dYaw) h = rotAbout(h, center || [b.pelAbs[0], b.pelAbs[1]], dYaw);
        KEYMAC(id, `hand_${sd}.pos`, f, [h[0] + dPel[0], h[1] + dPel[1], h[2] + (dPel[2] || 0)], arrive);
      }
    }
    // reach and leg-length checks of the macros (a sound bound: farther than this nobody reaches)
    function reachCheck(id, f, node) {
      const b = bodyAt(id, f, node), rig = rigOf(id), rp = fromEditor(rig.restPelvis);
      const sh = Math.hypot(...[0, 1, 2].map(i => fromEditor(rig.shoulder)[i] - rp[i])), hp = Math.hypot(...[0, 1, 2].map(i => fromEditor(rig.hip)[i] - rp[i]));
      for (const sd of ["l", "r"]) {
        const d = Math.hypot(...[0, 1, 2].map(i => b.foot[sd][i] - b.pelAbs[i]));
        if (d > hp + rig.leg + 2) warn(node, `${id}.foot_${sd} is ${(d - hp - rig.leg).toFixed(0)} cm beyond the reach of the leg on frame ${f}.`, "kinematic");
        if (!gripping(id, sd, f)) { const e = Math.hypot(...[0, 1, 2].map(i => b.hand[sd][i] - b.pelAbs[i])); if (e > sh + rig.arm + 2) warn(node, `${id}.hand_${sd} is ${(e - sh - rig.arm).toFixed(0)} cm beyond the reach of the arm on frame ${f}.`, "kinematic"); }
      }
    }
    // walking: pairs of steps (lead, then trail) that move the pelvis by d and turn the body by yawDeg about `center`
    function walk(id, node, { d = [0, 0], yawDeg = 0, center = null, pairs, stepF, lift, lead, lean = 0, bob = 0 }) {
      const f0 = frameNow(), b0 = bodyAt(id, f0, node);
      holdAt(id, BODY_IDS, f0, node);
      for (const sd of ["l", "r"]) if (onMat(b0, sd)) pinAt(id, `foot_${sd}`, f0, 0);
      const c = center || [b0.pelAbs[0], b0.pelAbs[1]];
      const trail = lead === "l" ? "r" : "l";
      let f = f0;
      for (let k = 1; k <= pairs; k++) {
        const t = k / pairs, rot = yawDeg * t, dk = [d[0] * t, d[1] * t];
        const pelK = rotAbout([b0.pel[0] + dk[0], b0.pel[1] + dk[1], b0.pel[2]], [c[0] - (b0.pelAbs[0] - b0.pel[0]), c[1] - (b0.pelAbs[1] - b0.pel[1])], rot);
        for (const [i, sd] of [[0, lead], [1, trail]]) {
          const fa = f, fb = f + stepF, footTo = rotAbout([b0.foot[sd][0] + dk[0], b0.foot[sd][1] + dk[1], b0.foot[sd][2]], c, rot);
          const cur = bodyAt(id, fa, node);
          supportCheck(id, `foot_${sd}`, fa, node);
          stepLimb(id, sd, "foot", cur.foot[sd], footTo, fa, fb, lift, node);
          KEYMAC(id, `foot_${sd}.yaw`, fb, b0.fyaw[sd] + rot);
          const share = i === 0 ? 0.6 : 1, tPrev = (k - 1) / pairs, tt = tPrev + (t - tPrev) * share, rr = yawDeg * tt;
          const pel = rotAbout([b0.pel[0] + d[0] * tt, b0.pel[1] + d[1] * tt, b0.pel[2] - (i === 0 ? bob : 0)], [c[0] - (b0.pelAbs[0] - b0.pel[0]), c[1] - (b0.pelAbs[1] - b0.pel[1])], rr);
          KEYMAC(id, "pelvis.pos", fb, i === 1 ? pelK : pel);
          const rollSide = sd === "l" ? -1 : 1;                // weight over the other foot while this one steps
          KEYMAC(id, "pelvis.rot", fb, [b0.rot[0] + (lean ? lean * 0.4 : 0), b0.rot[1] + rr, b0.rot[2] + (i === 0 ? 2 * rollSide : 0)]);
          if (lean) KEYMAC(id, "torso.rot", fb, [b0.torso[0] + lean, b0.torso[1], b0.torso[2]]);
          carryHands(id, b0, fb, [d[0] * tt, d[1] * tt, 0], rr, c);
          f = fb;
        }
      }
      if (lean) { const fe = f + Math.max(2, Math.round(stepF / 2)); KEYMAC(id, "torso.rot", fe, b0.torso); KEYMAC(id, "pelvis.rot", fe, [b0.rot[0], b0.rot[1] + yawDeg, b0.rot[2]]); f = fe; }
      reachCheck(id, f, node);
      return f - f0;
    }
    const sideSign = s => (s === "l" || s === "left" ? 1 : -1);
    function opponentOwn(id, f, node) {
      const other = S.order.find(o => o !== id) || (id === "A" ? "B" : "A");
      const op = pelvisAbs(other, f, node);
      const w = ownPointToWorld(other, op.map(r3));
      const mine = frameOfRoot(id), dw = w.map((x, i) => x - mine.pos[i]);
      return worldDirToOwn(id, dw) || [0, 0, 0];
    }
    function macro(id, name, args, o, node, optNode) {
      const std = S.std, fps = S.fps, F = ms => msToFrames(ms, fps), f0 = frameNow();
      const ms = (key, minKey) => { const v = o.ms !== undefined ? o.ms : std[key]; return durationOf(v, "ms", optNodeOf(optNode, "ms", node), minKey || name); };
      const b0 = bodyAt(id, f0, node);
      const fwd = [Math.cos(b0.rot[1] * RAD), Math.sin(b0.rot[1] * RAD)], lft = [-fwd[1], fwd[0]];
      const leadOf = dir => { const dl = sd => (b0.foot[sd][0] - b0.pelAbs[0]) * dir[0] + (b0.foot[sd][1] - b0.pelAbs[1]) * dir[1]; return dl("l") >= dl("r") ? "l" : "r"; };
      switch (name) {
        case "dashTo": {
          const [tf, tl] = args.map((a, i) => num(a, ["forward", "left"][i], node));
          const d = [tf - b0.pelAbs[0], tl - b0.pelAbs[1]], dist = Math.hypot(d[0], d[1]);
          const stepLen = o.stepLen || std.dashStep, speed = o.speed || std.dashSpeed;
          const pairs = Math.max(1, Math.ceil(dist / (2 * stepLen))), stepF = Math.max(2, F(stepLen / speed * 1000));
          if (stepLen / speed * 1000 < MIN_MS.dashTo) warn(node, `A step of ${Math.round(stepLen / speed * 1000)} ms is shorter than the minimum of ${MIN_MS.dashTo} ms.`, "kinematic");
          return walk(id, node, { d, pairs, stepF, lift: 10, lead: o.lead || leadOf(d), lean: o.lean !== undefined ? o.lean : 12, bob: 2 });
        }
        case "retreat": case "sidestep": case "shuffle": {
          const back = name === "retreat", dist = num(args[0] !== undefined ? args[0] : (back ? 60 : 40), "distance", node);
          const dir = back ? [-fwd[0], -fwd[1]] : (() => { const s = sideSign(args[1] || "left"); return [lft[0] * s, lft[1] * s]; })();
          if (!back && args[1] !== undefined && !["l", "r", "left", "right"].includes(args[1])) throw new CompileError("side is 'left' or 'right'.", node);
          const stepLen = o.stepLen || (back ? std.retreatStep : std.sidestepStep), stepMs = o.stepMs !== undefined ? o.stepMs : (back ? std.retreatMs : std.sidestepMs);
          const stepF = durationOf(stepMs, "stepMs", optNodeOf(optNode, "stepMs", node), name);
          const pairs = o.steps || Math.max(1, Math.ceil(dist / stepLen));
          return walk(id, node, { d: [dir[0] * dist, dir[1] * dist], pairs, stepF, lift: back ? 6 : 4, lead: o.lead || leadOf(dir) });
        }
        case "circle": {
          const deg = num(args[0], "degrees", node), op = opponentOwn(id, f0, node);
          const pairs = Math.max(1, Math.ceil(Math.abs(deg) / std.circleStep)), stepF = durationOf((o.stepMs !== undefined ? o.stepMs : std.circleMs) / 2, "stepMs", node, "circle");
          const lead = deg >= 0 ? "l" : "r";
          return walk(id, node, { yawDeg: -deg, center: [op[0], op[1]], pairs, stepF, lift: 4, lead });
        }
        case "face": {
          const tgt = args[0];
          let yaw;
          if (tgt && tgt.$wrestler) { const op = opponentOwn(id, f0, node); yaw = Math.atan2(op[1] - b0.pelAbs[1], op[0] - b0.pelAbs[0]) * DEG; }
          else yaw = num(tgt, "target", node);
          let dy = yaw - b0.rot[1]; dy -= 360 * Math.round(dy / 360);
          const total = o.ms !== undefined ? o.ms : Math.max(MIN_MS.face, Math.abs(dy) / 90 * std.faceMs);
          const T = durationOf(total, "ms", optNodeOf(optNode, "ms", node), "face");
          if (Math.abs(dy) < 0.5) return 0;
          if (Math.abs(dy) > 45) {
            const pairs = Math.max(1, Math.ceil(Math.abs(dy) / 90));
            return walk(id, node, { yawDeg: dy, pairs, stepF: Math.max(2, Math.round(T / (2 * pairs))), lift: 3, lead: dy > 0 ? "l" : "r" });
          }
          holdAt(id, BODY_IDS, f0, node);
          for (const sd of ["l", "r"]) unpin(id, `foot_${sd}`, f0);
          const f1 = f0 + T;
          KEYMAC(id, "pelvis.rot", f1, [b0.rot[0], b0.rot[1] + dy, b0.rot[2]]);
          for (const sd of ["l", "r"]) { KEYMAC(id, `foot_${sd}.yaw`, f1, b0.fyaw[sd] + dy); KEYMAC(id, `foot_${sd}.pos`, f1, b0.foot[sd]); if (onMat(b0, sd)) pinAt(id, `foot_${sd}`, f1, 2); }
          carryHands(id, b0, f1, [0, 0, 0], dy, [b0.pelAbs[0], b0.pelAbs[1]]);
          return T;
        }
        case "hopTo": {
          const [tf, tl] = args.map((a, i) => num(a, ["forward", "left"][i], node));
          const T = ms("hopMs"), clear = o.clearance !== undefined ? o.clearance : std.hopClear, d = [tf - b0.pelAbs[0], tl - b0.pelAbs[1]];
          holdAt(id, BODY_IDS, f0, node);
          const fc = f0 + Math.round(T * 0.25), ft = f0 + Math.round(T * 0.35), fp = f0 + Math.round(T * 0.65), fl = f0 + T, fa = fl + F(110), fr = fl + F(260);
          KEYMAC(id, "pelvis.pos", fc, [b0.pel[0], b0.pel[1], b0.pel[2] - 4]); KEYMAC(id, "pelvis.rot", fc, [b0.rot[0] + 5, b0.rot[1], b0.rot[2]]);
          KEYMAC(id, "pelvis.pos", fp, [b0.pel[0] + d[0] / 2, b0.pel[1] + d[1] / 2, b0.pel[2] + clear * 0.8]); KEYMAC(id, "pelvis.rot", fp, b0.rot);
          KEYMAC(id, "pelvis.pos", fl, [b0.pel[0] + d[0], b0.pel[1] + d[1], b0.pel[2] - 1]); KEYMAC(id, "pelvis.rot", fl, [b0.rot[0] + 3, b0.rot[1], b0.rot[2]]);
          KEYMAC(id, "pelvis.pos", fa, [b0.pel[0] + d[0], b0.pel[1] + d[1], b0.pel[2] - 4]); KEYMAC(id, "pelvis.rot", fa, [b0.rot[0] + 6, b0.rot[1], b0.rot[2]]);
          KEYMAC(id, "pelvis.pos", fr, [b0.pel[0] + d[0], b0.pel[1] + d[1], b0.pel[2]]); KEYMAC(id, "pelvis.rot", fr, b0.rot);
          for (const sd of ["l", "r"]) {
            unpin(id, `foot_${sd}`, ft);
            const a = b0.foot[sd];
            KEYMAC(id, `foot_${sd}.pos`, ft, a);
            KEYMAC(id, `foot_${sd}.pos`, fp, [a[0] + d[0] / 2, a[1] + d[1] / 2, a[2] + clear]);
            KEYMAC(id, `foot_${sd}.pos`, fl, [a[0] + d[0], a[1] + d[1], a[2]]);
            pinAt(id, `foot_${sd}`, fl, 1);
          }
          for (const [fx, dd] of [[fp, 0.5], [fl, 1]]) carryHands(id, b0, fx, [d[0] * dd, d[1] * dd, 0], 0, null);
          reachCheck(id, fl, node);
          return fr - f0;
        }
        case "duck": {
          const depth = num(args[0] !== undefined ? args[0] : std.duckDepth, "depth", node), T = ms("duckMs");
          holdAt(id, BODY_IDS, f0, node);
          for (const sd of ["l", "r"]) if (onMat(b0, sd)) pinAt(id, `foot_${sd}`, f0, 0);
          const f1 = f0 + T, e = o.ease || null;
          KEYMAC(id, "pelvis.pos", f1, [b0.pel[0] - 3, b0.pel[1], b0.pel[2] - depth], e);
          KEYMAC(id, "pelvis.rot", f1, [b0.rot[0] + 8, b0.rot[1], b0.rot[2]], e);
          KEYMAC(id, "torso.rot", f1, [b0.torso[0] - 4, b0.torso[1], b0.torso[2]], e);
          KEYMAC(id, "head.rot", f1, [Math.min(b0.head[0], -38), b0.head[1], b0.head[2]], e);
          carryHands(id, b0, f1, [-2, 0, -depth * 0.8], 0, null, e);
          reachCheck(id, f1, node);
          return T;
        }
        case "stance": {
          const lv = args[0] === undefined ? "mid" : args[0];
          const L = { high: [84, 20, 22], mid: [72, 30, 25], low: [60, 40, 20] }[lv];
          if (!L) throw new CompileError("level is 'high', 'mid' or 'low'.", node);
          const T = ms("stanceMs"), f1 = f0 + T, rp = fromEditor(rigOf(id).restPelvis), k = rp[2] / RIG.restPelvis[1];
          holdAt(id, BODY_IDS, f0, node);
          for (const sd of ["l", "r"]) if (onMat(b0, sd)) pinAt(id, `foot_${sd}`, f0, 0);
          const dz = L[0] * k - rp[2] - b0.pel[2];
          KEYMAC(id, "pelvis.pos", f1, [b0.pel[0], b0.pel[1], L[0] * k - rp[2]]);
          KEYMAC(id, "pelvis.rot", f1, [L[1], b0.rot[1], 0]);
          KEYMAC(id, "torso.rot", f1, [L[2], 0, 0]);
          KEYMAC(id, "head.rot", f1, [-35, 0, 0]);
          carryHands(id, b0, f1, [0, 0, dz * 0.8], 0, null);
          reachCheck(id, f1, node);
          return T;
        }
        case "penetrationStep": case "lunge": {
          const pen = name === "penetrationStep";
          const T = ms(pen ? "penMs" : "lungeMs"), f1 = f0 + T;
          const lead = o.lead || (pen ? leadOf(fwd) : null);
          let to, sd;
          if (pen) { sd = lead; const dist = o.distance !== undefined ? o.distance : std.penDistance; to = [b0.foot[sd][0] + fwd[0] * dist, b0.foot[sd][1] + fwd[1] * dist, b0.foot[sd][2]]; }
          else { const [tf, tl] = args.map((a, i) => num(a, ["forward", "left"][i], node)); const dir = [tf - b0.pelAbs[0], tl - b0.pelAbs[1]]; sd = o.lead || leadOf(dir); to = [tf, tl, b0.foot[sd][2]]; }
          const other = sd === "l" ? "r" : "l";
          // the hips: a lunge drops them by `drop`; the penetration step takes them to the stance height minus `depth`
          // (72 cm at 178 cm), so a step from a low stance does not drop them twice
          const rp = fromEditor(rigOf(id).restPelvis), kk = rp[2] / RIG.restPelvis[1];
          const drop = pen ? Math.max(0, b0.pel[2] - ((72 - (o.depth !== undefined ? o.depth : std.penDepth)) * kk - rp[2])) : (o.sink !== undefined ? o.sink : std.lungeDrop);
          holdAt(id, BODY_IDS, f0, node);
          if (onMat(b0, other)) pinAt(id, `foot_${other}`, f0, 0);
          supportCheck(id, `foot_${sd}`, f0, node);
          stepLimb(id, sd, "foot", b0.foot[sd], to, f0, f0 + Math.round(T * 0.6), pen ? 4 : 6, node);
          const move = [(to[0] - b0.foot[sd][0]) * (pen ? 0.75 : 0.6), (to[1] - b0.foot[sd][1]) * (pen ? 0.75 : 0.6)];
          KEYMAC(id, "pelvis.pos", f1, [b0.pel[0] + move[0], b0.pel[1] + move[1], b0.pel[2] - drop]);
          KEYMAC(id, "pelvis.rot", f1, [b0.rot[0] + (pen ? 8 : 5), b0.rot[1], b0.rot[2]]);
          KEYMAC(id, "torso.rot", f1, [b0.torso[0] + (pen ? -8 : 15), b0.torso[1], b0.torso[2]]);
          KEYMAC(id, "head.rot", f1, [Math.min(b0.head[0], -40), b0.head[1], b0.head[2]]);
          if (pen) {
            // the trail foot rises onto the toes and is dragged a little after the hips, so its knee stays off the mat
            unpin(id, `foot_${other}`, f0 + Math.round(T * 0.3));
            const tf = b0.foot[other];
            KEYMAC(id, `foot_${other}.pos`, f0 + Math.round(T * 0.3), tf);
            KEYMAC(id, `foot_${other}.roll`, f0 + Math.round(T * 0.3), b0.froll[other]);
            KEYMAC(id, `foot_${other}.pos`, f1, [tf[0] + fwd[0] * 12, tf[1] + fwd[1] * 12, tf[2] + 6]);
            KEYMAC(id, `foot_${other}.roll`, f1, Math.max(b0.froll[other], 60));
            pinAt(id, `foot_${other}`, f1, 2);
          }
          carryHands(id, b0, f1, [move[0], move[1], -drop * 0.7], 0, null);
          reachCheck(id, f1, node);
          return T;
        }
        case "sprawl": {
          const T = ms("sprawlMs"), f1 = f0 + T, back = o.back !== undefined ? o.back : std.sprawlBack, rp = fromEditor(rigOf(id).restPelvis);
          holdAt(id, BODY_IDS, f0, node);
          for (const sd of ["l", "r"]) unpin(id, `foot_${sd}`, f0);
          const kk = rp[2] / RIG.restPelvis[1];
          const pel = [b0.pel[0] - fwd[0] * back * 0.45, b0.pel[1] - fwd[1] * back * 0.45, 34 * kk - rp[2]];
          KEYMAC(id, "pelvis.pos", f1, pel); KEYMAC(id, "pelvis.rot", f1, [78, b0.rot[1], 0]);
          KEYMAC(id, "torso.rot", f1, [6, 0, 0]); KEYMAC(id, "head.rot", f1, [-45, 0, 0]);
          const pa = [pel[0] + rp[0], pel[1] + rp[1]];
          for (const sd of ["l", "r"]) {
            const s = sd === "l" ? 1 : -1;
            const ft = [pa[0] - fwd[0] * 70 * kk + lft[0] * 22 * s, pa[1] - fwd[1] * 70 * kk + lft[1] * 22 * s, 16];
            KEYMAC(id, `foot_${sd}.pos`, f1, ft); KEYMAC(id, `foot_${sd}.roll`, f1, 80);
            pinAt(id, `foot_${sd}`, f1, 2);
            if (!gripping(id, sd, f1)) KEYMAC(id, `hand_${sd}.pos`, f1, [pa[0] + fwd[0] * 42 * kk + lft[0] * 24 * s, pa[1] + fwd[1] * 42 * kk + lft[1] * 24 * s, 10]);
          }
          reachCheck(id, f1, node);
          return T;
        }
        case "standUp": {
          const T = ms("standUpMs"), lv = o.level || "mid", L = { high: [84, 20, 22], mid: [72, 30, 25], low: [60, 40, 20] }[lv], rp = fromEditor(rigOf(id).restPelvis), k = rp[2] / RIG.restPelvis[1];
          if (!L) throw new CompileError("level is 'high', 'mid' or 'low'.", node);
          holdAt(id, BODY_IDS, f0, node);
          const f1 = f0 + T, pa = [b0.pelAbs[0], b0.pelAbs[1]], yaw = b0.rot[1];
          const at = (f, l) => [pa[0] + f * Math.cos(yaw * RAD) - l * Math.sin(yaw * RAD), pa[1] + f * Math.sin(yaw * RAD) + l * Math.cos(yaw * RAD)];
          // the feet step under the hips first (one after the other, the hips rising a little), then the hips rise
          const stanceFoot = { l: [...at(16 * k, 17 * k), 14], r: [...at(-14 * k, -17 * k), 14] };
          const fA = f0 + Math.round(T * 0.35), fB = f0 + Math.round(T * 0.7);
          for (const sd of ["l", "r"]) unpin(id, `foot_${sd}`, f0);
          for (const [sd, fa, fb] of [["l", f0, fA], ["r", fA, fB]]) { stepLimb(id, sd, "foot", bodyAt(id, fa, node).foot[sd], stanceFoot[sd], fa, fb, 6, node); KEYMAC(id, `foot_${sd}.roll`, fb, 0); KEYMAC(id, `foot_${sd}.yaw`, fb, yaw + (sd === "l" ? 12 : -12)); }
          const hEnd = L[0] * k - rp[2];
          KEYMAC(id, "pelvis.pos", fA, [b0.pel[0], b0.pel[1], b0.pel[2] + (hEnd - b0.pel[2]) * 0.15]);
          KEYMAC(id, "pelvis.pos", fB, [b0.pel[0], b0.pel[1], b0.pel[2] + (hEnd - b0.pel[2]) * 0.45]);
          KEYMAC(id, "pelvis.pos", f1, [b0.pel[0], b0.pel[1], hEnd]);
          KEYMAC(id, "pelvis.rot", f1, [L[1], yaw, 0]); KEYMAC(id, "torso.rot", f1, [L[2], 0, 0]); KEYMAC(id, "head.rot", f1, [-35, 0, 0]);
          for (const sd of ["l", "r"]) if (!gripping(id, sd, f1)) { const s = sd === "l" ? 1 : -1; KEYMAC(id, `hand_${sd}.pos`, f1, [...at(42, 16 * s), 92 * k]); }
          reachCheck(id, f1, node);
          return T;
        }
        default: throw new CompileError(`Unknown movement ${name}.`, node);
      }
    }
    // stepTo of a foot, knee or hand
    function stepTo(id, effName, args, o, node, optNode) {
      const ed = EFFECTORS[effName], sd = ed.side, part = effName.split("_")[0];
      const [tf, tl] = args.map((a, i) => num(a, ["forward", "left"][i], node));
      if (args.length !== 2) throw new CompileError("stepTo takes forward and left (cm, the wrestler's own frame).", node);
      const f0 = frameNow(), b0 = bodyAt(id, f0, node), T = durationOf(o.ms !== undefined ? o.ms : S.std.stepMs, "ms", optNodeOf(optNode, "ms", node), "stepTo");
      const lift = o.lift !== undefined ? o.lift : part === "hand" ? S.std.liftHand : part === "knee" ? S.std.liftKnee : S.std.liftFoot;
      const shift = o.shift !== undefined ? !!o.shift : part === "foot";
      const shF = shift ? durationOf(o.shiftMs !== undefined ? o.shiftMs : S.std.shiftMs, "shiftMs", optNodeOf(optNode, "shiftMs", node)) : 0;
      const other = sd === "l" ? "r" : "l";
      holdAt(id, shift ? BODY_IDS : [part === "hand" ? `hand_${sd}.pos` : `foot_${sd}.pos`], f0, node);
      if (part !== "hand" && onMat(b0, other)) pinAt(id, `foot_${other}`, f0, 0);
      const f1 = f0 + shF, f2 = f1 + T, f3 = f2 + shF;
      if (shift) {
        const st = b0.foot[other], pa = b0.pelAbs, yaw = b0.rot[1] * RAD, lat = [-Math.sin(yaw), Math.cos(yaw)];
        const toSt = [st[0] - pa[0], st[1] - pa[1]], k = (toSt[0] * lat[0] + toSt[1] * lat[1]) * 0.6;
        KEYMAC(id, "pelvis.pos", f1, [b0.pel[0] + lat[0] * k, b0.pel[1] + lat[1] * k, b0.pel[2] - 0.5]);
        KEYMAC(id, "pelvis.rot", f1, [b0.rot[0], b0.rot[1], b0.rot[2] + (other === "l" ? 3 : -3)]);
        KEYMAC(id, `foot_${sd}.roll`, f1, Math.max(b0.froll[sd], 10));
      }
      supportCheck(id, effName.startsWith("knee") ? `knee_${sd}` : effName, f1, node);
      const chFrom = part === "hand" ? b0.hand[sd] : b0.foot[sd];
      let to = [tf, tl, part === "hand" ? Math.min(chFrom[2], 10) : chFrom[2]];
      if (part === "knee") { const kn = [(b0.foot[sd][0] + b0.pelAbs[0]) / 2, (b0.foot[sd][1] + b0.pelAbs[1]) / 2]; to = [b0.foot[sd][0] + tf - kn[0], b0.foot[sd][1] + tl - kn[1], chFrom[2]]; }
      stepLimb(id, sd, part === "hand" ? "hand" : "foot", chFrom, to, f1, f2, lift, node, { pin: part === "foot" });
      if (part === "knee") pinAt(id, `knee_${sd}`, f2, 2);
      if (part === "hand") pinAt(id, `hand_${sd}`, f2, 2);
      if (shift) {
        KEYMAC(id, `foot_${sd}.roll`, f2, b0.froll[sd]);
        const mid = [(to[0] - chFrom[0]) / 2, (to[1] - chFrom[1]) / 2];
        KEYMAC(id, "pelvis.pos", f3, [b0.pel[0] + mid[0], b0.pel[1] + mid[1], b0.pel[2]]);
        KEYMAC(id, "pelvis.rot", f3, b0.rot);
      }
      reachCheck(id, f3, node);
      return f3 - f0;
    }

    // ---- statements
    function runGlobal(name, seg, node) {
      const def = GLOBALS[name];
      if (name === "extras") { if (seg.args.length !== 1) throw new CompileError("extras takes one object.", seg); S.extras = evalArg(seg.args[0]); return 0; }
      const { args, options, optNode } = argsOf(seg, def, name + "()");
      switch (name) {
        case "clip": {
          if (S.sawClip) throw new CompileError("clip() is given twice.", node);
          S.sawClip = true;
          if (typeof args[0] !== "string") throw new CompileError("clip() needs the name of the clip.", node);
          S.name = args[0];
          if (options.fps !== undefined) { if (!(options.fps > 0)) throw new CompileError("fps must be a positive number.", optNodeOf(optNode, "fps", node)); S.fps = options.fps; }
          if (options.rig !== undefined) { if (!["Male", "Female"].includes(options.rig)) throw new CompileError("rig is 'Male' or 'Female'.", optNodeOf(optNode, "rig", node)); S.rig = options.rig; }
          if (options.take !== undefined) S.take = options.take;
          if (options.start !== undefined) { const st = options.start.$position || options.start; if (!POSITIONS.includes(st)) throw new CompileError(`Unknown position ${st}.`, optNodeOf(optNode, "start", node)); S.start = st; }
          return 0;
        }
        case "defaults": {
          const vals = args[0] || {};
          for (const [k, v] of Object.entries(vals)) { if (!(k in STD)) throw new CompileError(`defaults() has no value ${k}.` + suggest(k, Object.keys(STD)), node); S.std[k] = num(v, k, node); }
          return 0;
        }
        case "limits": {
          if (!knownKind(args[0])) throw new CompileError(`limits() takes the kind of clip: ${Object.keys(LIMITS.kinds).map(k => "'" + k + "'").join(" or ")}.`, node);
          S.limits = args[0];
          S.map.push({ kind: "limits", name: args[0], src: S.curStmt });
          return 0;
        }
        case "delay": case "wait": { const ms = num(args[0], "delay", node); if (ms < 0) throw new CompileError("A delay cannot be negative; use at() to go back.", node); if (S.exact !== null) { S.cursor = framesToMs(S.exact, S.fps); S.exact = null; } S.cursor = dadd(S.cursor, ms); return 0; }
        case "at": { const ms = num(args[0], "at", node); if (ms < 0) throw new CompileError("Time cannot be negative.", node); S.cursor = ms; S.exact = null; return 0; }
        case "atFrame": { const f = num(args[0], "atFrame", node); if (f < 0) throw new CompileError("A frame cannot be negative.", node); S.exact = f; S.cursor = framesToMs(f, S.fps); return 0; }
        case "end": { S.length = frameNow(); S.endSrc = S.curStmt; return 0; }
        case "mark": {
          if (typeof args[0] !== "string") throw new CompileError("mark() needs a name.", node);
          const m = { f: frameNow(), name: args[0], kind: options.kind !== undefined ? options.kind : "event" };
          if (!["event", "marker", "branch"].includes(m.kind)) warn(optNodeOf(optNode, "kind", node), `Unknown marker kind ${m.kind}.`);
          if (options.raw) Object.assign(m, clone(options.raw));
          for (const k of options.drop || []) delete m[k];
          S.markers.push({ m, src: S.curStmt, id: options.id, noId: (options.drop || []).includes("id") });
          S.map.push({ kind: "marker", f: m.f, src: S.curStmt });
          return 0;
        }
        case "notify": {
          if (typeof args[0] !== "string") throw new CompileError("notify() needs a name.", node);
          const track = options.track !== undefined ? options.track : "Notifies";
          const dur = options.frames !== undefined ? num(options.frames, "frames", node) : options.ms !== undefined ? msToFrames(num(options.ms, "ms", node), S.fps) : 0;
          const n = { f: frameNow(), dur, name: args[0], track, class: options.class !== undefined ? options.class : "", payload: options.payload !== undefined ? clone(options.payload) : {}, color: options.color !== undefined ? options.color : (NOTIFY_COLORS[track] || "#f59e0b") };
          if (options.char !== undefined) n.char = options.char;
          if (options.raw) Object.assign(n, clone(options.raw));
          for (const k of options.drop || []) delete n[k];
          S.notifies.push({ n, src: S.curStmt, id: options.id, noId: (options.drop || []).includes("id") });
          S.map.push({ kind: "notify", f: n.f, src: S.curStmt });
          return 0;
        }
        default: throw new CompileError(`Unknown function ${name}.`, node);
      }
    }
    // ---- tracks and driver groups
    // A track or a group keeps its keys as a wrestler does, under a name of its own that no wrestler has, so putKey,
    // keyMove and the eases work on it unchanged; its channels start from a neutral value.
    const optType = (v, type, name, node) => {
      const n = x => typeof x === "number" && Number.isFinite(x);
      const ok = type === "array" ? Array.isArray(v) : type === "vec3" ? Array.isArray(v) && v.length === 3 && v.every(n) : type === "number" ? n(v) : typeof v === type;
      if (!ok) throw new CompileError(`${name} must be ${type === "vec3" ? "three numbers" : type === "array" ? "a list" : "a " + type}.`, node);
      return v;
    };
    function declare(rec, options, types, node, optNode) {
      for (const [k, v] of Object.entries(options)) {
        const at = optNodeOf(optNode, k, node);
        if (k === "id") { if (typeof v !== "string" && typeof v !== "number") throw new CompileError("id must be a string.", at); rec.id = v; }
        else if (k === "raw") { if (!isObj(v)) throw new CompileError("raw must be an object.", at); rec.raw = { ...(rec.raw || {}), ...clone(v) }; }
        else if (k === "drop") { optType(v, "array", "drop", at); rec.drop = [...new Set([...(rec.drop || []), ...v])]; }
        else { if (types[k]) optType(v, types[k], k, at); rec.opts[k] = clone(v); }
      }
    }
    // the record of `list` that a statement names: by its id, else by its name ({ id } of another one: a second with that name)
    function named(list, key, options) {
      let r = list.find(x => x.id !== undefined && x.id === key);
      if (!r && options.id !== undefined) r = list.find(x => x.name === key && x.id === options.id) || list.find(x => x.name === key && x.id === undefined);
      else if (!r) r = list.find(x => x.name === key);
      return r || null;
    }
    const TRACK_TYPES = { mode: "string", weight: "number", targets: "array", color: "string", enabled: "boolean", mute: "boolean", solo: "boolean", locked: "boolean", note: "string" };
    function trackOf(id, key, options, node, optNode) {
      let t = named(S.tracks.filter(x => x.char === id), key, options);
      if (options.mode !== undefined && !["override", "additive"].includes(options.mode)) throw new CompileError("mode is 'override' or 'additive'.", optNodeOf(optNode, "mode", node));
      if (!t) {
        t = { char: id, name: key, opts: {}, store: `${id}/track/${S.tracks.length}`, src: S.curStmt };
        t.rest = chId => (chId === "track.weight" ? 100 : t.opts.mode !== "additive" && CONTROLS[chId] ? clone(CONTROLS[chId][1]) : ["num", "enum"].includes(typeOf(chId)) ? 0 : [0, 0, 0]);
        S.chars[t.store] = { id: t.store, ch: {}, props: {}, layer: t };
        S.tracks.push(t);
        S.map.push({ kind: "track", char: id, name: key, src: S.curStmt });
      }
      declare(t, options, TRACK_TYPES, node, optNode);
      return t;
    }
    const GROUP_TYPES = { enabled: "boolean", scriptEnabled: "boolean", ranges: "array" };
    function groupOf(id, key, options, node, optNode) {
      let g = named(S.groups.filter(x => x.char === id), key, options);
      if (!g) {
        g = { char: id, name: key, opts: {}, prims: [], store: `${id}/driver/${S.groups.length}`, src: S.curStmt };
        g.rest = chId => { const q = g.prims[+chId.slice(1)]; return q && q.opts.value !== undefined ? clone(q.opts.value) : q && q.type === "plane" ? [0, 0] : 0; };
        S.chars[g.store] = { id: g.store, ch: {}, props: {}, layer: g };
        S.groups.push(g);
        S.map.push({ kind: "driver", char: id, name: key, src: S.curStmt });
      }
      declare(g, options, GROUP_TYPES, node, optNode);
      return g;
    }
    const PRIM_TYPES = { bone: "string", at: "vec3", pos: "vec3", rot: "vec3", size: "number", axis: "string", range: "array" };
    // what follows A.driver('name'): rotator, slider, plane, assign, lookAt, script, key, keyBy, channel
    function runDriver(id, g, rest, term) {
      if (!rest.length) { S.decls++; return 0; }
      const m = rest[0], call = rest[1];
      if (m.k !== "name" || !DMETHODS[m.v]) throw new CompileError(`A driver group has no ${m.k === "name" ? m.v : "such statement"}. Its statements: ${Object.keys(DMETHODS).join(", ")}.` + (m.k === "name" ? suggest(m.v, Object.keys(DMETHODS)) : ""), m);
      if (!call || call.k !== "call" || rest.length !== 2) throw new CompileError(`${m.v} is a statement of a driver group: write ${m.v}(...).`, m);
      const def = DMETHODS[m.v], { args, options, optNode } = argsOf(call, def, `driver.${m.v}()`);
      const isNum = x => typeof x === "number" && Number.isFinite(x);
      if (m.v === "script") {
        if (typeof args[0] !== "string") throw new CompileError("script() needs the text of the script.", call);
        g.script = args[0]; S.decls++;
        return 0;
      }
      if (typeof args[0] !== "string" || !args[0]) throw new CompileError(`${m.v}() needs the name of the primitive.`, call);
      if (def.kind === "prim") {
        let q = named(g.prims, args[0], options);
        if (q && q.type !== m.v) throw new CompileError(`${args[0]} is a ${q.type} of this group already.`, call);
        if (!q) { q = { name: args[0], type: m.v, opts: {}, assign: [], src: S.curStmt }; g.prims.push(q); }
        if (options.axis !== undefined && !["x", "y", "z"].includes(options.axis)) throw new CompileError("axis is 'x', 'y' or 'z'.", optNodeOf(optNode, "axis", term));
        if (options.value !== undefined && !(m.v === "plane" ? Array.isArray(options.value) && options.value.length === 2 && options.value.every(isNum) : isNum(options.value)))
          throw new CompileError(m.v === "plane" ? "The value of a plane is [u, v]." : `The value of a ${m.v} is a number.`, optNodeOf(optNode, "value", term));
        declare(q, options, PRIM_TYPES, term, optNode);
        if (q.opts.at !== undefined) {
          if (q.opts.bone !== undefined) throw new CompileError("A primitive on a bone takes pos (its offset in the axes of the bone), not at.", optNodeOf(optNode, "at", term));
          const w = ownPointToWorld(id, q.opts.at);
          if (!w) throw new CompileError("This wrestler's root yaw is not a multiple of 90 degrees: give the place as pos (world axes).", optNodeOf(optNode, "at", term));
          q.opts.pos = w; delete q.opts.at;
        }
        S.decls++;
        return 0;
      }
      const q = named(g.prims, args[0], {});
      if (!q) throw new CompileError(`This group has no primitive ${args[0]}: make it first with rotator, slider or plane.` + suggest(args[0], g.prims.map(x => x.name)), call.args[0] || call);
      const qi = g.prims.indexOf(q), rawDrop = a => { if (options.raw) Object.assign(a, clone(options.raw)); for (const d of options.drop || []) delete a[d]; return a; };
      switch (m.v) {
        case "assign": {
          const target = args[1];
          if (typeof target !== "string" || !target) throw new CompileError("assign() needs the channel that is driven, for example 'head.rot'.", call.args[1] || call);
          let comp = args[2] === undefined ? null : args[2];
          if (typeof comp === "string") {
            const names = COMPONENTS[typeOf(target)] || [], i = names.indexOf(comp);
            if (i < 0) throw new CompileError(names.length ? `${target} has no ${comp}: its numbers are ${names.join(", ")}.` + suggest(comp, names) : `${target} is one number: leave the component out.`, call.args[2] || call);
            comp = i;
          } else if (comp !== null && !isNum(comp)) throw new CompileError("The component is a name (forward, left, up, pitch, yaw, roll, x, y, z) or a number.", call.args[2] || call);
          const a = { target, component: comp, scale: options.scale !== undefined ? num(options.scale, "scale", term) : 1, offset: options.add !== undefined ? num(options.add, "add", term) : 0, from: options.from !== undefined ? options.from : "value" };
          if (!["value", "u", "v"].includes(a.from)) throw new CompileError("from is 'value', 'u' or 'v'.", optNodeOf(optNode, "from", term));
          q.assign.push(rawDrop(a)); S.decls++;
          return 0;
        }
        case "lookAt": {
          const bone = args[1];
          if (typeof bone !== "string" || !bone) throw new CompileError("lookAt() needs the bone that is aimed, for example 'head'.", call.args[1] || call);
          const w = options.weight !== undefined ? num(options.weight, "weight", term) : 100;
          q.assign.push(rawDrop({ target: options.target !== undefined ? options.target : lookTarget(bone), component: null, scale: w / 100, offset: 0, from: "value", kind: "lookAt", bone })); S.decls++;
          return 0;
        }
        case "key": case "keyBy": {
          const vals = args.slice(1), n = q.type === "plane" ? 2 : 1;
          if (vals.length && (vals.length !== n || !vals.every(isNum))) throw new CompileError(q.type === "plane" ? "A plane is keyed with u and v." : `A ${q.type} is keyed with one number.`, call);
          return keyMove(g.store, "#" + qi, def.kind, vals, options, term, optNode);
        }
        default: {                                     // channel
          const ch = chanOf(g.store, "#" + qi); ch.props = { ...(ch.props || {}), ...(isObj(args[1]) ? args[1] : {}) }; S.decls++;
          return 0;
        }
      }
    }
    function runTerm(term) {
      let segs = chainOf(term);
      if (!segs.length || segs[0].k !== "name") throw new CompileError("A statement starts with a wrestler (A, B) or a function (delay, mark, ...).", term);
      const head = segs[0].v;
      // global functions
      const g = GLOBAL_ALIAS[head] || head;
      if (GLOBALS[g]) {
        if (segs.length !== 2 || segs[1].k !== "call") throw new CompileError(`${head} is a function: write ${head}(...).`, term);
        return runGlobal(g, segs[1], term);
      }
      const id = WRESTLER_ALIAS[head];
      if (!id) {
        if (head in S.vars) throw new CompileError(`${head} is a value, not a statement.`, segs[0]);
        throw new CompileError(`Unknown name ${head}. A statement starts with A, B or a function (${Object.keys(GLOBALS).join(", ")}).` + suggest(head, ["A", "B", ...Object.keys(GLOBALS)]), segs[0]);
      }
      if (S.order.length && !S.order.includes(id) && S.extras0 && S.extras0.chars && !S.extras0.chars[id]) throw new CompileError(`This clip has no wrestler ${id}.`, segs[0]);
      ensureChar(id);
      if (segs.length < 2) throw new CompileError(`${head} alone does nothing: write ${head}.<part>.<move>(...) or ${head}.pose(...).`, term);
      // a track or a driver group of the wrestler: sid is where the keys go (the wrestler itself, or the track)
      let sid = id, layer = null;
      if (segs[1].k === "name" && (segs[1].v === "track" || segs[1].v === "driver") && segs[2] && segs[2].k === "call") {
        const what = segs[1].v, { args, options, optNode } = argsOf(segs[2], WMETHODS[what], `${id}.${what}()`);
        if (typeof args[0] !== "string" || !args[0]) throw new CompileError(`${what}() needs the name of the ${what === "track" ? "track" : "driver group"}.`, segs[2]);
        if (what === "driver") return runDriver(id, groupOf(id, args[0], options, segs[2], optNode), segs.slice(3), term);
        layer = trackOf(id, args[0], options, segs[2], optNode); sid = layer.store;
        if (segs.length === 3) { S.decls++; return 0; }
        segs = [segs[0], ...segs.slice(3)];
        const m = segs[1];
        if (m.k === "name" && (m.v === "weight" || m.v === "weightBy")) {
          if (!segs[2] || segs[2].k !== "call" || segs.length !== 3) throw new CompileError(`${m.v} is a move: write ${m.v}(...).`, m);
          const def = TMETHODS[m.v], r = argsOf(segs[2], def, `track.${m.v}()`);
          if (r.args.length && typeof r.args[0] !== "number") throw new CompileError("The weight curve is keyed with a number (0 to 100).", segs[2]);
          return keyMove(sid, "track.weight", def.kind, r.args, r.options, term, r.optNode);
        }
      }
      const s1 = segs[1];
      // wrestler methods
      if (s1.k === "name" && s1.v === "hold" && segs[2] && segs[2].k === "call" && segs.length === 3) {
        let nodes = segs[2].args, options = {}, optNode = null;
        if (nodes.length && nodes[nodes.length - 1].type === "obj") {
          optNode = nodes[nodes.length - 1]; options = evalArg(optNode); nodes = nodes.slice(0, -1);
          for (const k of Object.keys(options)) if (!WMETHODS.hold.options.includes(k)) { const pr = optNode.props.find(q => q.key === k); throw new CompileError(`hold() has no option ${k}. Options: ease, leave.`, pr ? { s: pr.ks, e: pr.ke } : optNode); }
        }
        if (!nodes.length) throw new CompileError("hold() names the moves that hold, for example A.hold(torso.rot, hand_l.to).", segs[2]);
        for (const n of nodes) {
          const ch = chainOf(n);
          const effName = ch.length === 2 && ch.every(x => x.k === "name") ? EFF_ALIAS[ch[0].v] : null;
          const chId = effName ? EFFECTORS[effName].methods[ch[1].v] : null;
          if (!effName || typeof chId !== "string" || !chId.includes(".") || METHODS[ch[1].v].kind !== "set")
            throw new CompileError("hold() takes moves such as torso.rot, hand_l.to or elbow_r.swivel." + (ch[0] && ch[0].k === "name" && !EFF_ALIAS[ch[0].v] ? suggest(ch[0].v, Object.keys(EFFECTORS)) : ""), n);
          keyMove(sid, chId, "set", [], options, n, optNode);
        }
        return 0;
      }
      if (s1.k === "name" && WMETHODS[s1.v] && segs[2] && segs[2].k === "call" && segs.length === 3) {
        if (layer && s1.v !== "channel") throw new CompileError(`Only keys go into a track: ${s1.v}() belongs to the wrestler itself.`, s1);
        const def = WMETHODS[s1.v], { args, options, optNode } = argsOf(segs[2], def, `${id}.${s1.v}()`);
        if (s1.v === "pose") {
          const p = args[0];
          const pos = p && p.$position ? p.$position : typeof p === "string" ? p : null;
          if (!pos) throw new CompileError("pose() needs a named position: " + POSITIONS.join(", ") + ".", segs[2]);
          if (!POSITIONS.includes(pos)) throw new CompileError(`Unknown position ${pos}.` + suggest(pos, POSITIONS), segs[2]);
          keyPose(id, pos, { ...options, part: options.part || (p && p.part) || undefined }, segs[2]);
          return 0;
        }
        if (s1.v === "channel") {
          if (typeof args[0] !== "string") throw new CompileError("channel() needs a channel id.", segs[2]);
          const ch = chanOf(sid, args[0]); ch.props = { ...(ch.props || {}), ...(args[1] || {}) }; if (layer) S.decls++; return 0;
        }
        return macro(id, s1.v, args, options, term, optNode);
      }
      // the dialect of the first proposal: A.right_hand.snap_to.B.right_elbow / .invoke_force_vector.EaseInOut(x, y, z)
      if (s1.k !== "name") throw new CompileError("Expected a part of the wrestler after " + head + ".", s1);
      let effName = null, chOverride = null, k = 2;
      if (s1.v === "fk" || s1.v === "ikfk") {
        const b = segs[2];
        if (!b || b.k !== "name") throw new CompileError(`${s1.v} needs a ${s1.v === "fk" ? "bone" : "limb"} name: ${id}.${s1.v}.${s1.v === "fk" ? "spine_02" : "arm_r"}.`, s1);
        chOverride = s1.v === "fk" ? { rot: `fk.${b.v}.rot`, rotBy: `fk.${b.v}.rot`, pos: `fk.${b.v}.pos`, posBy: `fk.${b.v}.pos` } : { blend: `ikfk.${b.v}`, blendBy: `ikfk.${b.v}` };
        k = 3;
      } else if (s1.v === "ch" || s1.v === "channelOf") {
        const c = segs[2];
        if (!c || c.k !== "call" || c.args.length !== 1) throw new CompileError("ch() takes a channel id: A.ch('hand_r.open').set(70).", s1);
        const chId = evalArg(c.args[0]);
        chOverride = { set: chId, setBy: chId };
        k = 3;
      } else {
        effName = EFF_ALIAS[s1.v];
        if (!effName) throw new CompileError(`${id} has no part ${s1.v}.` + suggest(s1.v, Object.keys(EFFECTORS)), s1);
      }
      const ms = segs[k];
      if (!ms || ms.k !== "name") throw new CompileError(`Expected a move after ${head}.${s1.v}: ${effName ? Object.keys(EFFECTORS[effName].methods).join(", ") : Object.keys(chOverride).join(", ")}.`, segs[k - 1]);
      if (layer && (ms.v === "snap_to" || ms.v === "invoke_force_vector")) throw new CompileError("Only keys go into a track (to, push, rot, ...).", ms);
      // dialect
      if (effName && (ms.v === "snap_to" || ms.v === "snapTo") && segs.length > k + 1 && segs[segs.length - 1].k === "name") {
        const w = segs[k + 1], j = segs[k + 2];
        if (!w || !WRESTLER_ALIAS[w.v] || !j) throw new CompileError("Write snap_to.<wrestler>.<joint>, for example snap_to.Player_B.right_elbow.", ms);
        const joint = JOINT_ALIAS[j.v] || j.v;
        if (!JOINTS[joint]) throw new CompileError(`No joint ${j.v}.` + suggest(j.v, Object.keys(JOINTS)), j);
        return snap(id, effName, { $target: WRESTLER_ALIAS[w.v], joint }, {}, term, null);
      }
      if (effName && ms.v === "invoke_force_vector" && segs[k + 1] && segs[k + 2] && segs[k + 2].k === "call") {
        const how = segs[k + 1].v, args = segs[k + 2].args.map(evalArg);
        if (/^impulse$/i.test(how)) return impulse(id, effName, args, {}, term, null);
        const ease = EASE_ALIASES[how] || (how in EASES ? how : null);
        if (!ease) throw new CompileError(`Unknown force ${how}: use EaseInOut, EaseIn, EaseOut, Linear or Impulse.`, segs[k + 1]);
        return pushMove(id, effName, "push", args, { ease, ms: S.std.forceMs }, term, null);
      }
      const call = segs[k + 1];
      if (!call || call.k !== "call" || segs.length !== k + 2) throw new CompileError(`${ms.v} is a move: write ${ms.v}(...).`, ms);
      const method = ms.v;
      if (chOverride) {
        const chId = chOverride[method];
        if (!chId) throw new CompileError(`No move ${method} here. Moves: ${Object.keys(chOverride).join(", ")}.`, ms);
        const def = METHODS[method], { args, options, optNode } = argsOf(call, def, method + "()");
        return keyMove(sid, chId, def.kind, args, options, term, optNode);
      }
      const ed = EFFECTORS[effName];
      if (!(method in ed.methods)) throw new CompileError(`${effName} has no move ${method}. Moves: ${Object.keys(ed.methods).join(", ")}.` + suggest(method, Object.keys(ed.methods)), ms);
      const def = METHODS[method], { args, options, optNode } = argsOf(call, def, `${effName}.${method}()`);
      if (layer && def.kind !== "set" && def.kind !== "add") throw new CompileError(`Only keys go into a track (to, push, rot, ...): ${method} belongs to the wrestler itself.`, ms);
      switch (def.kind) {
        case "snap": return snap(id, effName, args[0], options, term, optNode);
        case "release": return release(id, effName, args[0], options, term, optNode);
        case "step": return stepTo(id, effName, args, options, term, optNode);
        case "impulse": return impulse(id, effName, args, options, term, optNode);
        default: return pushMove(sid, effName, method, args, options, term, optNode);
      }
    }
    function pushMove(id, effName, method, args, options, node, optNode) {
      const target = EFFECTORS[effName].methods[method];
      if (target === "shoulder") {
        const vec = vecArg(args, 3, node, "push");
        if (!vec) throw new CompileError("push takes forward, left and up (cm).", node);
        const sd = EFFECTORS[effName].side;
        let dur = 0;
        for (const [chId, d] of shoulderMove(id, sd, vec, node)) dur = Math.max(dur, keyMove(id, chId, "add", Array.isArray(d) ? d : [d], options, node, optNode));
        return dur;
      }
      return keyMove(id, target, METHODS[method].kind, args, options, node, optNode);
    }
    function impulse(id, effName, args, options, node, optNode) {
      const target = EFFECTORS[effName].methods.impulse;
      const vec = vecArg(args, 3, node, "impulse");
      if (!vec) throw new CompileError("impulse takes forward, left and up (cm).", node);
      const settle = options.settle !== undefined ? options.settle : S.std.impulseMs;
      const T = durationOf(settle, "settle", optNodeOf(optNode, "settle", node), "impulse"), f0 = frameNow();
      const rise = msToFrames(options.rise !== undefined ? options.rise : settle / 3, S.fps), damp = options.damping !== undefined ? Math.min(0.9, Math.max(0, options.damping)) : 0.35;
      const chans = target === "shoulder" ? shoulderMove(id, EFFECTORS[effName].side, vec, node).map(([c, d]) => [c, d]) : [[target, toEditor(vec)]];
      for (const [chId, d] of chans) {
        const restV = current(id, chId, f0, node);
        const c = S.chars[id].ch[chId];
        if (!c || !c.keys.has(f0)) putKey(id, chId, f0, restV, {});
        const swings = [];
        let a = 1, fr = Math.max(1, rise);
        swings.push([f0 + fr, a]);
        const rest = Math.max(fr + 1, T);
        const n = Math.max(1, Math.min(4, Math.floor(Math.log(0.06) / Math.log(Math.max(0.05, damp)))));
        for (let i = 1; i <= n; i++) { a *= -damp; const fi = f0 + Math.round(fr + (rest - fr) * i / (n + 1)); if (fi > swings[swings.length - 1][0] && fi < f0 + rest) swings.push([fi, a]); }
        swings.forEach(([f, amp], i) => {
          let v = Array.isArray(restV) ? restV.map((x, j) => r3(x + d[j] * amp)) : r3(restV + d * amp);
          v = clampTo(chId, v, node);
          putKey(id, chId, f, v, { arrive: i === 0 && options.ease !== undefined ? easeValue(options.ease, node) : null });
        });
        putKey(id, chId, f0 + rest, restV, { arrive: null });
      }
      return T;
    }

    // ---- extras are read first: they name the wrestlers and give ids and solved offsets
    for (const st of parsed.stmts) {
      if (st.type !== "group") continue;
      for (const term of st.terms) {
        const segs = chainOf(term);
        if (segs[0] && segs[0].v === "extras" && segs[1] && segs[1].k === "call") {
          try { S.extras0 = evalArg(segs[1].args[0]); } catch (err) { /* reported in the main pass */ }
        }
      }
    }
    if (S.extras0 && isObj(S.extras0.chars)) for (const cid of Object.keys(S.extras0.chars)) ensureChar(cid);
    else if (base && Array.isArray(base.chars)) for (const c of base.chars) ensureChar(c.id);
    else { ensureChar("A"); ensureChar("B"); }
    if (S.extras0 && isObj(S.extras0.base)) for (const [cid, b] of Object.entries(S.extras0.base)) if (S.chars[cid]) S.chars[cid].base = b;
    // the body measures the movements of a decompiled script were made with (extras.rigs) come before opts.rigs, so
    // its stepTo, duck, ... give the same keys whatever character the compiler is told about
    if (S.extras0 && isObj(S.extras0.rigs)) S.rigs = S.extras0.rigs;

    // ---- the main pass
    for (const st of parsed.stmts) {
      const src = where(st.s, st.e);
      S.curStmt = src;
      try {
        if (st.type === "let") {
          if (GLOBALS[st.name] || WRESTLER_ALIAS[st.name] || POSITIONS.includes(st.name) || st.name === "Mat") throw new CompileError(`${st.name} is a name of the language.`, { s: st.ns, e: st.ne });
          S.vars[st.name] = evalArg(st.value);
          continue;
        }
        const f0 = frameNow(), decls0 = S.decls;
        let dur = 0;
        for (const term of st.terms) {
          S.curStmt = { ...src, term: where(term.s, term.e) };
          dur = Math.max(dur, runTerm(term) || 0);
        }
        const head0 = st.terms.length === 1 ? (chainOf(st.terms[0])[0] || {}).v : null;
        // statements that are not part of a time block: the cursor, the clip's settings, and what only makes or
        // sets a track, a driver group, a primitive, an assignment or a script
        const isTime = ["delay", "wait", "Delay", "Wait", "at", "atFrame", "clip", "defaults", "limits", "extras", "end"].includes(head0) || S.decls - decls0 === st.terms.length;
        if (!isTime) S.blocks.push({ f: f0, line: src.line, endLine: src.endLine });
        else if (["delay", "wait", "Delay", "Wait", "at", "atFrame"].includes(head0)) S.blocks.push({ f: frameNow(), line: src.line, endLine: src.endLine, time: true });
        if (dur > 0) { if (S.exact !== null) { S.cursor = framesToMs(S.exact, S.fps); S.exact = null; } S.cursor = dadd(S.cursor, framesToMs(dur, S.fps)); }
      } catch (err) {
        if (!(err instanceof CompileError)) { errors.push({ ...src, msg: "Internal error: " + err.message, kind: "error" }); continue; }
        const n = err.node && typeof err.node.s === "number" ? err.node : st;
        errors.push({ ...where(n.s, n.e), msg: err.message, kind: "error" });
      }
    }
    if (errors.length) return { ok: false, errors, warnings, project: null, map: S.map, blocks: S.blocks };
    // ---- the project
    const ex = S.extras || {};
    const { project, fresh } = finish(S, ex, keysOf, base, warnings, where);
    return { ok: true, errors, warnings, project, fresh, map: S.map, blocks: S.blocks, fps: S.fps, ...(opts._state ? { state: S } : {}) };
  }
  function contactName(effName, tgt) {
    const W = effName.endsWith("_l") ? "Left" : "Right", part = effName.split("_")[0];
    return tgt.$mat ? `${W} ${part} on the mat` : `${W} ${part} on ${(tgt.joint || tgt.bone || "").replace(/_/g, " ")}`;
  }
  const NOTIFY_COLORS = { Phases: "#5fb878", Windows: "#e06c9f", Flow: "#f59e0b", Events: "#4db6e6", Count: "#a78bfa", Notifies: "#f59e0b" };

  function rigOfProject(p) {
    const a = p && p.chars && p.chars[0] && p.chars[0].model && p.chars[0].model.asset;
    return a && /female/i.test(a) ? "Female" : "Male";
  }
  function mirrorValues(vals) {
    const out = {};
    for (const [id, v] of Object.entries(vals)) {
      const mid = id.replace(/^(hand|foot)_([lr])/, (m, a, s) => `${a}_${s === "l" ? "r" : "l"}`);
      const t = typeOf(id);
      out[mid] = t === "pos" ? [-v[0] + 0, v[1], v[2]] : t === "rot" ? (/\.wrist$/.test(id) ? v.slice() : [v[0], -v[1] + 0, -v[2] + 0]) : /^foot_.\.yaw$/.test(id) ? -v + 0 : v;
    }
    return out;
  }

  // the project from the compiled state (wrestlers, base values, contacts, markers, notifies, extras)
  function finish(S, ex, keysOf, base, warnings, where) {
    const exChars = isObj(ex.chars) ? ex.chars : null;
    const chars = S.order.map(id => {
      const st = S.chars[id];
      const metaBase = base && Array.isArray(base.chars) ? base.chars.find(c => c.id === id) : null;
      let meta;
      if (exChars && exChars[id]) meta = clone(exChars[id]);
      else if (metaBase) { const { base: _b, channels: _c, ...m } = clone(metaBase); meta = m; }
      else meta = { ...clone(CHAR_META[id] || { ...CHAR_META.A, id, name: "Wrestler " + id }), model: { asset: `SK_${S.rig}.fbx` } };
      const channels = {};
      for (const [chId, ch] of Object.entries(st.ch)) {
        if (!ch.keys.size && !ch.props) continue;
        channels[chId] = { keys: keysOf(ch) };
        if (ch.props) Object.assign(channels[chId], clone(ch.props));
      }
      // base: the standard values, the first key of every keyed channel, and what extras say
      const b = {};
      const root = ROOT[id] || ROOT.A;
      for (const [cid, [, def]] of Object.entries(CONTROLS)) b[cid] = clone(def);
      b["root.pos"] = root.pos.slice(); b["root.yaw"] = root.yaw;
      for (const [chId, ch] of Object.entries(channels)) if (ch.keys.length) b[chId] = clone(ch.keys[0].v);
      const eb = isObj(ex.base) && isObj(ex.base[id]) ? ex.base[id] : null;
      if (eb) for (const [k, v] of Object.entries(eb)) { if (v === null) delete b[k]; else b[k] = clone(v); }
      const { id: _i, ...rest } = meta;
      const out = { id, ...rest, base: b, channels };
      if (!("follow" in out)) out.follow = clone(CHAR_META.A.follow);
      return out;
    });
    // ---- ids. No id depends on the position of a statement: an item takes the id written on its own statement
    //      ({ id }), else the id extras.ids keeps under its name, else an id made from the clip's name and its own
    //      name. (A script written by mscript 1.0 lists the ids of markers and notifies by position; that still reads.)
    const ids = isObj(ex.ids) ? ex.ids : {};
    // list: [{ name, id, noId, src, table, tag }] in the order of the statements; an item's own table (the names of
    // one wrestler or one group) and tag stand in for the common ones
    const idsFor = (list, table, prefix, tag, what) => {
      const out = new Array(list.length), seen = new Set(), claimed = new Set(), count = new Map();
      const tableOf = x => (x.table !== undefined ? x.table : table), keyOf = x => (x.tag !== undefined ? x.tag : tag) + "/" + x.name;
      list.forEach((x, i) => {
        if (x.noId || x.id === undefined) return;
        if (seen.has(x.id) && x.src) warnings.push({ ...x.src, msg: `Two ${what} have the id ${JSON.stringify(x.id)}: change or remove one of them.`, kind: "warning" });
        seen.add(x.id); out[i] = x.id;
      });
      list.forEach((x, i) => {
        if (x.noId || out[i] !== undefined) return;
        const t = tableOf(x);
        if (Array.isArray(t)) { if (t[i] !== undefined) out[i] = t[i]; }
        else if (ownKey(t, x.name) && !claimed.has(keyOf(x))) { claimed.add(keyOf(x)); out[i] = t[x.name]; }
        if (out[i] !== undefined) seen.add(out[i]);
      });
      list.forEach((x, i) => {
        if (x.noId || out[i] !== undefined) return;
        let k = count.get(keyOf(x)) || 0, id;
        do { id = prefix + hashId(S.name + "/" + keyOf(x) + (k ? "#" + k : "")); k++; } while (seen.has(id));
        count.set(keyOf(x), k); seen.add(id); out[i] = id;
      });
      return out;
    };
    // contacts: the solved offsets and the id of extras.contacts go to the contact with the same signature; of several
    // with one signature, to the one whose statement names the id; a pin made by a movement or stepTo takes the entry
    // that was captured at the same place (`at`), so an edited step is captured anew
    const solved = Array.isArray(ex.contacts) ? ex.contacts.map(x => ({ ...x, used: false })) : [];
    const freshSet = new Set(), entryOf = new Map(), named = new Set(), seenC = new Set();
    for (const e of solved) if (e.id !== undefined && !entryOf.has(e.id)) entryOf.set(e.id, e);
    for (const r of S.contacts) if (r.inlineId !== undefined && entryOf.has(r.inlineId)) named.add(entryOf.get(r.inlineId));
    const sigs = S.contacts.map(r => contactSig(r.c));
    const free = (x, sig) => !!x && !x.used && !named.has(x) && x.sig === sig;
    const contacts = S.contacts.map((r, i) => {
      const c = r.c, sig = sigs[i];
      let hit = null, keep = true;
      if (r.inlineId !== undefined) {
        const e = entryOf.get(r.inlineId);
        if (e) { if (!e.used) { hit = e; keep = e.sig === sig; } }
        else if (!seenC.has(r.inlineId) && !r.noId) c.id = r.inlineId;
      } else if (r.auto) hit = solved.find(x => free(x, sig) && x.at !== undefined && same(x.at, c.pos)) || null;
      else hit = (free(solved[i], sig) && solved[i].at === undefined ? solved[i] : solved.find(x => free(x, sig) && x.at === undefined)) || null;
      if (hit) {
        hit.used = true;
        if (hit.id !== undefined && !r.noId) c.id = hit.id;
        if (keep) {
          if (hit.off !== undefined) c.off = clone(hit.off);
          if (hit.rot !== undefined) c.rot = clone(hit.rot);
          if (hit.pos !== undefined && c.type === "pin" && c.auto) c.pos = clone(hit.pos);
          if (hit.yaw !== undefined) c.yaw = hit.yaw;
        }
      }
      if (!hit || !keep) freshSet.add(c);
      if (c.id !== undefined) seenC.add(c.id);
      return c;
    });
    const made = new Map();
    S.contacts.forEach((r, i) => {
      const c = r.c;
      if (c.id !== undefined || r.noId) return;
      const key = sigs[i] + (r.auto ? JSON.stringify(c.pos) : "");
      let k = made.get(key) || 0, id;
      do { id = (c.type === "pin" ? "pin" : "grip") + "ms" + hashId(S.name + "/" + key + (k ? "#" + k : "")); k++; } while (seenC.has(id));
      made.set(key, k); seenC.add(id); c.id = id;
    });
    const order = isObj(ex.order) ? ex.order : {};
    const reorder = (list, perm) => (Array.isArray(perm) && perm.length === list.length ? perm.map(i => list[i]) : list);
    const mIds = idsFor(S.markers.map(x => ({ name: String(x.m.name), id: x.id, noId: x.noId, src: x.src })), ids.markers, "mms", "m", "markers");
    const markers = S.markers.map((x, i) => (x.noId ? { ...x.m } : { id: mIds[i], ...x.m }));
    const nIds = idsFor(S.notifies.map(x => ({ name: String(x.n.name), id: x.id, noId: x.noId, src: x.src })), ids.notifies, "ntfms", "n", "notifies");
    const notifies = S.notifies.map((x, i) => (x.noId ? { ...x.n } : { id: nIds[i], ...x.n }));
    // ---- tracks and driver groups that statements made; those extras holds as data come first (order: see reorder)
    const noId = rec => (rec.drop || []).includes("id"), sub = (o, k) => (ownKey(o, k) && isObj(o[k]) ? o[k] : null);
    const pick = (o, k, d) => (o[k] !== undefined ? clone(o[k]) : d);
    const rawDrop = (out, rec) => { if (rec.raw) Object.assign(out, clone(rec.raw)); for (const k of rec.drop || []) delete out[k]; return out; };
    const channelsOf = store => {
      const out = {};
      for (const [chId, ch] of Object.entries(S.chars[store].ch)) { if (!ch.keys.size && !ch.props) continue; out[chId] = { keys: keysOf(ch) }; if (ch.props) Object.assign(out[chId], clone(ch.props)); }
      return out;
    };
    const exTracks = Array.isArray(ex.tracks) ? clone(ex.tracks) : [];
    const tIds = idsFor(S.tracks.map(t => ({ name: t.name, id: t.id, noId: noId(t), src: t.src, table: sub(ids.tracks, t.char) || {}, tag: "trk/" + t.char })), null, "trkms", "trk", "tracks");
    const tracksMade = S.tracks.map((t, i) => {
      const o = t.opts, channels = channelsOf(t.store);
      const out = { id: tIds[i], name: t.name, char: t.char, enabled: pick(o, "enabled", true), mute: pick(o, "mute", false), solo: pick(o, "solo", false), locked: pick(o, "locked", false),
        mode: o.mode === "additive" ? "additive" : "override", weight: o.weight !== undefined ? o.weight / 100 : 1,
        targets: o.targets !== undefined ? clone(o.targets) : Object.keys(channels).filter(c => c !== "track.weight").sort(targetOrder), channels,
        color: o.color !== undefined ? o.color : TRACK_COLORS[(exTracks.length + i) % TRACK_COLORS.length] };
      if (o.note !== undefined) out.note = o.note;
      if (noId(t)) delete out.id;
      return rawDrop(out, t);
    });
    const tracks = reorder(exTracks.concat(tracksMade), order.tracks);
    const gIds = idsFor(S.groups.map(g => ({ name: g.name, id: g.id, noId: noId(g), src: g.src, table: sub(ids.drivers, g.char) || {}, tag: "drv/" + g.char })), null, "drvms", "drv", "driver groups");
    const groupsMade = S.groups.map((g, i) => {
      const o = g.opts, names = g.id === undefined ? sub(sub(ids.prims, g.char), g.name) || {} : {};
      const pIds = idsFor(g.prims.map(q => ({ name: q.name, id: q.id, noId: noId(q), src: q.src })), names, "prmms", `prm/${g.char}/${g.name}`, "primitives");
      const primitives = g.prims.map((q, k) => {
        const po = q.opts, anchor = { pos: po.pos !== undefined ? clone(po.pos) : [0, 0, 0] };
        const out = { id: pIds[k], name: q.name, type: q.type, anchor: po.bone !== undefined ? { bone: po.bone, ...anchor } : anchor, orient: pick(po, "rot", [0, 0, 0]), size: pick(po, "size", 20),
          axis: pick(po, "axis", PRIM_AXIS[q.type]), range: pick(po, "range", clone(PRIM_RANGE[q.type])), value: pick(po, "value", q.type === "plane" ? [0, 0] : 0), assign: q.assign.map(a => ({ ...a })) };
        if (noId(q)) delete out.id;
        return rawDrop(out, q);
      });
      const channels = {};
      for (const [chId, ch] of Object.entries(channelsOf(g.store))) channels["prim." + pIds[+chId.slice(1)]] = ch;
      const out = { id: gIds[i], name: g.name, enabled: pick(o, "enabled", true), char: g.char, script: g.script !== undefined ? g.script : "", scriptEnabled: pick(o, "scriptEnabled", true), trusted: false, primitives, channels };
      if (o.ranges !== undefined) out.frames = clone(o.ranges);
      if (noId(g)) delete out.id;
      return rawDrop(out, g);
    });
    let drivers;
    if (ex.drivers !== undefined && !isObj(ex.drivers)) drivers = clone(ex.drivers);
    else {
      drivers = isObj(ex.drivers) ? clone(ex.drivers) : { groups: [] };
      if (groupsMade.length) drivers.groups = reorder((Array.isArray(drivers.groups) ? drivers.groups : []).concat(groupsMade), order.groups);
    }
    let length = S.length;
    if (length === null) {
      length = 0;
      for (const c of chars) for (const ch of Object.values(c.channels)) for (const k of ch.keys) length = Math.max(length, Math.ceil(k.f));
      for (const c of contacts) length = Math.max(length, c.end);
      for (const n of notifies) length = Math.max(length, n.f + n.dur);
      for (const m of markers) length = Math.max(length, m.f);
      length = Math.max(length, 1);
    }
    const project = {
      app: ex.app !== undefined ? ex.app : "MotionEditor", version: ex.version !== undefined ? ex.version : 2, name: S.name, take: S.take, fps: S.fps, length,
      chars, contacts: reorder(contacts, order.contacts), markers: reorder(markers, order.markers),
      tracks, notifies: reorder(notifies, order.notifies), drivers,
    };
    if (S.limits) project.limits = S.limits;
    if (isObj(ex.top)) for (const [k, v] of Object.entries(ex.top)) { if (v === null) delete project[k]; else project[k] = clone(v); }
    if (Array.isArray(ex.drop)) for (const k of ex.drop) delete project[k];
    // contacts of a kind the statements do not write go back to their places
    if (Array.isArray(ex.unsupported)) {
      project.contacts = project.contacts.slice();
      for (const u of ex.unsupported.filter(u => isObj(u) && Number.isInteger(u.at) && u.at >= 0 && "contact" in u).sort((a, b) => a.at - b.at)) project.contacts.splice(Math.min(u.at, project.contacts.length), 0, clone(u.contact));
    }
    const fresh = [];
    project.contacts.forEach((c, i) => { if (freshSet.has(c)) fresh.push(i); });
    project.contacts = project.contacts.map(c => (isObj(c) ? { ...c } : c));
    return { project, fresh };
  }
  const ownKey = (o, k) => isObj(o) && Object.prototype.hasOwnProperty.call(o, k);
  // the order of a track's targets when the script does not list them: the editor's order of controls, then by name
  const targetOrder = (a, b) => chanRank(a) - chanRank(b) || (a < b ? -1 : a > b ? 1 : 0);
  const contactSig = c => (c.type === "grip" ? `${c.char}.${c.eff}>${c.tChar}.${c.tBone}|${c.ref}|${JSON.stringify(c.wOff)}` : `${c.char}.${c.eff}>Mat|${c.auto ? "auto" : JSON.stringify(c.pos)}`);
  function hashId(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

  // ================================================================== decompile
  const POSE_IDS = ["pelvis.pos", "pelvis.rot", "torso.rot", "head.rot", "hand_l.pos", "hand_l.swivel", "hand_l.shrug", "hand_l.wrist", "hand_r.pos", "hand_r.swivel", "hand_r.shrug", "hand_r.wrist",
    "foot_l.pos", "foot_l.yaw", "foot_l.roll", "foot_l.swivel", "foot_r.pos", "foot_r.yaw", "foot_r.roll", "foot_r.swivel"];
  const vfmt = v => (Array.isArray(v) ? v.map(fmt).join(", ") : fmt(v));
  const sfmt = s => "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n") + "'";
  // a text of several lines between backticks (the script of a driver group): the line breaks stay line breaks
  const tfmt = s => (/[\n\r\u0000-\u0008\u000b\u000c\u000e-\u001f\u2028\u2029]/.test(s)
    ? "`" + String(s).replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/[\r\u0000-\u0008\u000b\u000c\u000e-\u001f\u2028\u2029]/g, c => (c === "\r" ? "\\r" : "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"))) + "`" : sfmt(s));
  function jfmt(v, ind = "") {                     // a value as a script literal (single-quoted strings, bare keys)
    // undefined is written as JSON writes it: null inside an array, left out inside an object (built-in presets
    // and projects made in this tab can hold it; a saved file never does)
    if (v === null || v === undefined) return "null";
    if (typeof v === "string") return sfmt(v);
    if (typeof v === "number") return fmt(v);
    if (typeof v === "boolean") return String(v);
    if (Array.isArray(v)) return "[" + Array.from(v, x => jfmt(x, ind)).join(", ") + "]";
    const ks = Object.keys(v).filter(k => v[k] !== undefined);
    if (!ks.length) return "{}";
    return "{ " + ks.map(k => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : sfmt(k)) + ": " + jfmt(v[k], ind)).join(", ") + " }";
  }
  function poseMatch(vals, table, rig, own = "A") {
    if (!table || !table.sexes) return null;
    const t = table.sexes[rig] || table.sexes.Male;
    let best = null;
    const parts = own === "B" ? ["B", "A"] : ["A", "B"];
    for (const name of POSITIONS) {
      if (!t[name]) continue;
      for (const mirror of [false, true]) for (const part of parts) {
        const ref = mirror ? mirrorValues(t[name][part === "A" ? 0 : 1]) : t[name][part === "A" ? 0 : 1];
        let ok = true, worst = 0;
        const diff = [];
        for (const id of Object.keys(ref)) {
          const a = vals[id], b = ref[id];
          if (a === undefined) { ok = false; break; }
          const d = Array.isArray(a) ? Math.hypot(...a.map((x, i) => x - b[i])) : Math.abs(a - b);
          if (!(d <= 0.05)) { ok = false; break; }
          worst = Math.max(worst, d);
          if (!sameNum(a, b)) diff.push(id);
        }
        if (ok && (!best || diff.length < best.diff.length)) best = { name, part, mirror, diff, worst };
      }
    }
    return best;
  }
  // ================================================================== recognising stepTo and the movements
  // decompile() writes a call where the clip has the keys and mat pins of one. A candidate comes from the pattern (the
  // pins named "Step: ...", the key frames of the pelvis and the pose that follows: movementFinder). It is then compiled
  // in the state the script has at that point and kept only when every key it writes and every pin it makes or ends is
  // in the clip exactly (macroBlock in decompileOnce). The finished script is compiled once more and compared with the
  // clip, so a call that is written gives the clip's keys; whatever fails any of this is written as plain keys.
  const BODY_CH = ["pelvis.pos", "pelvis.rot", "torso.rot", "head.rot", "foot_l.pos", "foot_r.pos", "foot_l.yaw", "foot_r.yaw", "foot_l.roll", "foot_r.roll", "hand_l.pos", "hand_r.pos"];
  const LEVELS = { high: [84, 20, 22], mid: [72, 30, 25], low: [60, 40, 20] };
  const isStepPin = c => isObj(c) && c.type === "pin" && c.auto === true && c.blendOut === 3 && typeof c.start === "number" && typeof c.eff === "string"
    && c.name === `Step: ${c.eff.endsWith("_l") ? "Left" : "Right"} ${c.eff.split("_")[0]}`;
  /** The roundest duration in ms that is `fr` frames at fps: one of `prefer` (the standard), else a multiple of 100, 50, 20, 10, 5 or 1. */
  function niceMs(fr, fps, prefer = []) {
    for (const x of prefer) if (msToFrames(x, fps) === fr) return x;
    const exact = fr * 1000 / fps;
    for (const step of [100, 50, 20, 10, 5, 1]) {
      let best = null;
      for (let x = Math.max(0, Math.floor((fr - 0.5) * 1000 / fps / step) * step); x <= (fr + 0.5) * 1000 / fps + step; x += step)
        if (msToFrames(x, fps) === fr && (best === null || Math.abs(x - exact) < Math.abs(best - exact))) best = x;
      if (best !== null) return best;
    }
    return null;
  }
  /** The roundest duration in ms in [lo, hi] for which ok() holds (the one nearest the middle), else null. */
  function niceMsIn(lo, hi, ok) {
    const mid = (lo + hi) / 2;
    for (const step of [100, 50, 20, 10, 5, 1]) {
      let best = null;
      for (let x = Math.max(0, Math.floor(lo / step) * step); x <= hi + step; x += step) if (ok(x) && (best === null || Math.abs(x - mid) < Math.abs(best - mid))) best = x;
      if (best !== null) return best;
    }
    return null;
  }
  /** A round number in [lo, hi] for which ok() holds, else null. */
  function niceIn(lo, hi, ok) {
    for (const step of [100, 50, 10, 5, 1, 0.5, 0.1])
      for (let x = Math.ceil(lo / step) * step, n = 0; x <= hi && n < 400; x += step, n++) { const y = +x.toFixed(1); if (y >= lo && y <= hi && ok(y)) return y; }
    return null;
  }
  // whether a value is the standard in force (durations: the same frames)
  const stdSame = (sk, v, std, fps) => (sk === "circleMs" ? msToFrames(v / 2, fps) === msToFrames(std[sk] / 2, fps) : STD[sk][1] === "ms" ? msToFrames(v, fps) === msToFrames(std[sk], fps) : v === std[sk]);
  // a call as text: an option that is the standard in force is left out, and so is a last argument that is
  function renderCall(c, std, fps) {
    const args = c.args.map(a => (Array.isArray(a) ? a : [a]));
    while (args.length && args[args.length - 1][1] && stdSame(args[args.length - 1][1], args[args.length - 1][0], std, fps)) args.pop();
    const parts = args.map(([v]) => (isObj(v) ? v.ref : typeof v === "string" ? sfmt(v) : fmt(v))), o = {};
    for (const [k, v, sk] of c.opts) if (!sk || !stdSame(sk, v, std, fps)) o[k] = v;
    if (Object.keys(o).length) parts.push(jfmt(o));
    return `${c.subject}.${c.name}(${parts.join(", ")})`;
  }
  // The clip cannot tell defaults({ stepMs: 320 }) from { ms: 320 } on the calls. defaults() is written where it makes
  // the script shorter: for a value that so many calls share that naming it once saves options (two more calls than use
  // the standard that is in force); otherwise each call names its own.
  function hoistStandards(calls, std, fps) {
    const votes = new Map(), out = { ...std };
    calls.forEach(c => { for (const [, v, sk] of c.opts) { if (!sk) continue; if (!votes.has(sk)) votes.set(sk, new Map()); votes.get(sk).set(v, (votes.get(sk).get(v) || 0) + 1); } });
    for (const [sk, m] of votes) {
      let best = null, same = 0;
      for (const [v, count] of m) { if (stdSame(sk, v, std, fps)) same += count; else if (!best || count > best.count) best = { v, count }; }
      if (best && best.count > same + 1) out[sk] = best.v;
    }
    return out;
  }
  function movementFinder(p, rigs) {
    const fps = p.fps, F = ms => msToFrames(ms, fps), chars = (p.chars || []).filter(c => isObj(c) && WRESTLER_ALIAS[c.id] === c.id), idx = {};
    for (const c of chars) { idx[c.id] = {}; for (const [ch, d] of Object.entries(c.channels || {})) { const keys = (d && Array.isArray(d.keys) && d.keys) || []; idx[c.id][ch] = { keys, at: new Map(keys.map((k, i) => [k.f, i])) }; } }
    const keyAt = (id, ch, f) => { const d = idx[id][ch], i = d ? d.at.get(f) : undefined; return i === undefined ? null : d.keys[i]; };
    // the number of keys of a channel on or before a frame (the keys are in the order of time)
    const upTo = (keys, f) => { let lo = 0, hi = keys.length; while (lo < hi) { const m = (lo + hi) >> 1; if (keys[m].f <= f) lo = m + 1; else hi = m; } return lo; };
    const valAt = (id, ch, f) => { const d = idx[id][ch], n = d ? upTo(d.keys, f) : 0; return n ? d.keys[n - 1].v : null; };
    const nextF = (id, ch, f) => { const d = idx[id][ch], n = d ? upTo(d.keys, f) : 0; return d && n < d.keys.length ? d.keys[n].f : null; };
    const num = x => typeof x === "number" && Number.isFinite(x), vec3 = v => Array.isArray(v) && v.length === 3 && v.every(num);
    const near = (a, b) => Math.abs(a - b) <= 0.0011, nearV = (a, b) => a.every((x, i) => near(x, b[i]));
    const own = fromEditor;
    // the body as the compiler reads it on a frame (bodyAt): the last key of each channel, in the wrestler's own frame
    function body(id, f) {
      const v = {};
      for (const ch of BODY_CH) { v[ch] = valAt(id, ch, f); if (!(/\.(pos|rot)$/.test(ch) ? vec3(v[ch]) : num(v[ch]))) return null; }
      const rig = { ...RIG, ...((rigs || {})[id] || {}) }, rp = own(rig.restPelvis), pel = own(v["pelvis.pos"]);
      return { rp, kk: rp[2] / RIG.restPelvis[1], pel, pelAbs: [pel[0] + rp[0], pel[1] + rp[1], pel[2] + rp[2]], rot: v["pelvis.rot"], torso: v["torso.rot"], head: v["head.rot"],
        foot: { l: own(v["foot_l.pos"]), r: own(v["foot_r.pos"]) }, fyaw: { l: v["foot_l.yaw"], r: v["foot_r.yaw"] }, hand: { l: own(v["hand_l.pos"]), r: own(v["hand_r.pos"]) } };
    }
    const onMat = (b, sd) => b.foot[sd][2] <= RIG.ankle + 6;
    /**
     * The calls that the keys and pins of wrestler `id` from frame f0 on could be, the likeliest first.
     *   env.pins      the step pins of the wrestler that no call has made yet: [{ i, c }]
     *   env.pinned    eff => a mat pin holds that limb when the call starts
     *   env.force     standards the script sets already (circleStep, which no option names)
     * Each is { char, subject, name, args, opts, hold, force }: an arg is a value, { ref } or [value, standard] (left
     * out when it is the standard); opts are [name, value, standard]; hold names the channels keyed where it starts.
     */
    function propose(id, f0, env) {
      const out = [], b = idx[id] ? body(id, f0) : null;
      if (!b) return out;
      const other = (chars.find(c => c.id !== id) || {}).id, pins = env.pins.filter(x => x.c.start >= f0);
      const pin = (eff, f, blendIn) => pins.find(x => x.c.eff === eff && x.c.start === f && x.c.blendIn === blendIn) || null;
      const hasBody = BODY_CH.every(ch => keyAt(id, ch, f0));
      const call = (name, args, opts, extra = {}) => {
        const os = opts.filter(Boolean);
        if (os.some(o => o[1] === null || o[1] === undefined || (typeof o[1] === "number" && !Number.isFinite(o[1]))) || args.some(a => typeof a === "number" && !Number.isFinite(a))) return;
        out.push({ char: id, subject: id, name, args, opts: os, hold: "body", ...extra });
      };
      const T_ = (fr, sk) => niceMs(fr, fps, [STD[sk][0]]);
      const fwd = [Math.cos(b.rot[1] * RAD), Math.sin(b.rot[1] * RAD)], lft = [-fwd[1], fwd[0]];
      const leadOf = dir => { const dl = sd => (b.foot[sd][0] - b.pelAbs[0]) * dir[0] + (b.foot[sd][1] - b.pelAbs[1]) * dir[1]; return dl("l") >= dl("r") ? "l" : "r"; };
      const planted = sd => !onMat(b, sd) || env.pinned(`foot_${sd}`) || !!pin(`foot_${sd}`, f0, 0);
      const faces = (dy, opts) => { if (other) call("face", [{ ref: other }], opts); call("face", [r3(b.rot[1] + dy)], opts); };
      // ---- the pose on the next key of the pelvis rotation: sprawl, standUp, stance, duck, penetrationStep, lunge, face
      const f1 = hasBody ? nextF(id, "pelvis.rot", f0) : null;
      const k1 = f1 === null ? null : { r: keyAt(id, "pelvis.rot", f1), t: keyAt(id, "torso.rot", f1), h: keyAt(id, "head.rot", f1), p: keyAt(id, "pelvis.pos", f1) };
      if (k1 && k1.t && k1.h && k1.p && vec3(k1.r.v) && vec3(k1.t.v) && vec3(k1.h.v) && vec3(k1.p.v)) {
        const T = f1 - f0, r1 = k1.r.v, t1 = k1.t.v, h1 = k1.h.v, p1 = own(k1.p.v), dr = r1.map((x, i) => x - b.rot[i]), dt = t1.map((x, i) => x - b.torso[i]);
        const moved = Math.hypot(p1[0] - b.pel[0], p1[1] - b.pel[1]);
        if (nearV(r1, [78, b.rot[1], 0]) && nearV(t1, [6, 0, 0]) && nearV(h1, [-45, 0, 0]) && pin("foot_l", f1, 2) && pin("foot_r", f1, 2))
          call("sprawl", [], [["ms", T_(T, "sprawlMs"), "sprawlMs"], ["back", r3(moved / 0.45), "sprawlBack"]]);
        for (const [lv, L] of Object.entries(LEVELS)) {
          if (!(nearV(r1, [L[1], b.rot[1], 0]) && nearV(t1, [L[2], 0, 0]) && nearV(h1, [-35, 0, 0]) && near(p1[2], L[0] * b.kk - b.rp[2]))) continue;
          if (pin("foot_l", f0 + Math.round(T * 0.35), 2) && pin("foot_r", f0 + Math.round(T * 0.7), 2)) call("standUp", [], [["ms", T_(T, "standUpMs"), "standUpMs"], lv === "mid" ? null : ["level", lv]]);
          else if (planted("l") && planted("r") && near(moved, 0)) call("stance", [lv], [["ms", T_(T, "stanceMs"), "stanceMs"]]);
        }
        if (nearV(dr, [8, 0, 0]) && nearV(dt, [-4, 0, 0]) && near(p1[0] - b.pel[0], -3) && near(p1[1], b.pel[1]) && planted("l") && planted("r")) {
          const d = idx[id]["pelvis.pos"], e = d.keys[d.at.get(f1) - 1].e, en = e === undefined ? null : easeName(e);
          if (en === null || typeof en === "string") call("duck", [[r3(b.pel[2] - p1[2]), "duckDepth"]], [["ms", T_(T, "duckMs"), "duckMs"], en ? ["ease", en] : null]);
        }
        const fs = f0 + Math.round(T * 0.6), sd = ["l", "r"].find(s => pin(`foot_${s}`, fs, 2) && keyAt(id, `foot_${s}.pos`, fs) && vec3(keyAt(id, `foot_${s}.pos`, fs).v));
        const to = sd ? own(keyAt(id, `foot_${sd}.pos`, fs).v) : null;
        if (to && nearV(dr, [8, 0, 0]) && nearV(dt, [-8, 0, 0]))
          call("penetrationStep", [], [["ms", T_(T, "penMs"), "penMs"], ["distance", r3(Math.hypot(to[0] - b.foot[sd][0], to[1] - b.foot[sd][1])), "penDistance"],
            b.pel[2] - p1[2] > 0.0005 ? ["depth", r3(72 - (p1[2] + b.rp[2]) / b.kk), "penDepth"] : null, sd === leadOf(fwd) ? null : ["lead", sd]]);
        if (to && nearV(dr, [5, 0, 0]) && nearV(dt, [15, 0, 0]))
          call("lunge", [to[0], to[1]], [["ms", T_(T, "lungeMs"), "lungeMs"], ["sink", r3(b.pel[2] - p1[2]), "lungeDrop"], sd === leadOf([to[0] - b.pelAbs[0], to[1] - b.pelAbs[1]]) ? null : ["lead", sd]]);
      }
      // ---- face, a pivot on the feet: the pelvis and both feet turn by one angle
      const kr1 = f1 === null ? null : keyAt(id, "pelvis.rot", f1), dy1 = kr1 && vec3(kr1.v) ? kr1.v[1] - b.rot[1] : 0;
      if (Math.abs(dy1) >= 0.5 && Math.abs(dy1) <= 45.001 && near(kr1.v[0], b.rot[0]) && near(kr1.v[2], b.rot[2])) {
        const yl = keyAt(id, "foot_l.yaw", f1), yr = keyAt(id, "foot_r.yaw", f1);
        if (yl && yr && near(yl.v - b.fyaw.l, dy1) && near(yr.v - b.fyaw.r, dy1) && ["l", "r"].every(s => !onMat(b, s) || pin(`foot_${s}`, f1, 2)))
          faces(dy1, F(Math.max(MIN_MS.face, Math.abs(dy1) / 90 * STD.faceMs[0])) === f1 - f0 ? [] : [["ms", niceMs(f1 - f0, fps)]]);
      }
      if (hasBody) {
        // ---- hopTo: both feet land on one frame, their pins blend in over one frame
        const hl = pins.find(x => x.c.eff === "foot_l" && x.c.blendIn === 1 && x.c.start > f0), fl = hl ? hl.c.start : 0, T = fl - f0, kl = hl ? keyAt(id, "pelvis.pos", fl) : null;
        if (hl && pin("foot_r", fl, 1) && kl && vec3(kl.v) && nextF(id, "pelvis.pos", f0) === f0 + Math.round(T * 0.25)) {
          const e = own(kl.v), kf = keyAt(id, "foot_l.pos", f0 + Math.round(T * 0.65));
          call("hopTo", [r3(e[0] + b.rp[0]), r3(e[1] + b.rp[1])], [["ms", T_(T, "hopMs"), "hopMs"], kf && vec3(kf.v) ? ["clearance", r3(own(kf.v)[2] - b.foot.l[2]), "hopClear"] : null]);
        }
        // ---- steps in pairs, the lead foot and then the other, each pinned where it lands: dashTo, retreat, sidestep, circle, face
        const first = pins.find(x => /^foot_[lr]$/.test(x.c.eff) && x.c.blendIn === 2 && x.c.start > f0), stepF = first ? first.c.start - f0 : 0;
        const lead = first ? first.c.eff.slice(-1) : "l", trail = lead === "l" ? "r" : "l", at = j => f0 + j * stepF, mid = Math.round((2 * f0 + stepF) / 2);
        if (first && nextF(id, "pelvis.pos", f0) === at(1) && nextF(id, `foot_${lead}.pos`, f0) === (mid > f0 && mid < at(1) ? mid : at(1))) {
          let n = 0;
          while (pin(`foot_${n % 2 ? trail : lead}`, at(n + 1), 2) && keyAt(id, "pelvis.pos", at(n + 1))) n++;
          // where every body channel is keyed after a pair of steps another call may begin: this one ends there
          const tries = [];
          for (let k = 1; 2 * k <= n; k++) if (BODY_CH.every(ch => keyAt(id, ch, at(2 * k)))) { tries.push(k); break; }
          for (let k = n >> 1; k >= 1; k--) if (!tries.includes(k)) tries.push(k);
          const kf = keyAt(id, `foot_${lead}.pos`, at(1)), km = mid > f0 && mid < at(1) ? keyAt(id, `foot_${lead}.pos`, mid) : null, kt = keyAt(id, "torso.rot", at(1));
          const lift = kf && km && vec3(kf.v) && vec3(km.v) ? own(km.v)[2] - Math.max(b.foot[lead][2], own(kf.v)[2]) : NaN;
          const lean = kt && vec3(kt.v) ? r3(kt.v[0] - b.torso[0]) : 0;
          for (const pairs of tries) {
            const kr = keyAt(id, "pelvis.rot", at(2 * pairs)), kp = keyAt(id, "pelvis.pos", at(2 * pairs));
            if (!kr || !kp || !vec3(kr.v) || !vec3(kp.v)) continue;
            const dy = kr.v[1] - b.rot[1], e = own(kp.v), d = [e[0] - b.pel[0], e[1] - b.pel[1]], dist = Math.hypot(d[0], d[1]);
            if (Math.abs(dy) > 1e-9 && dist < 0.002) {                      // a turn on the spot
              if (pairs !== Math.max(1, Math.ceil(Math.abs(dy) / 90)) || lead !== (dy > 0 ? "l" : "r")) continue;
              const Td = F(Math.max(MIN_MS.face, Math.abs(dy) / 90 * STD.faceMs[0]));
              const fits = x => Math.max(2, Math.round(F(x) / (2 * pairs))) === stepF;         // the turn's time is shared out over its steps
              faces(dy, Math.max(2, Math.round(Td / (2 * pairs))) === stepF ? [] : [["ms", niceMsIn((stepF - 1) * 2 * pairs * 1000 / fps, (stepF + 1) * 2 * pairs * 1000 / fps, fits)]]);
            } else if (Math.abs(dy) > 1e-9) {                                // around the opponent
              const deg = r3(-dy), cs = env.force.circleStep !== undefined ? env.force.circleStep : STD.circleStep[0], need = x => Math.max(1, Math.ceil(Math.abs(deg) / x)) === pairs;
              const half = niceMs(stepF, fps, [STD.circleMs[0] / 2]);
              let ok = need(cs), force = null;
              if (!ok && env.force.circleStep === undefined) { const x = niceIn(Math.abs(deg) / pairs, pairs > 1 ? Math.abs(deg) / (pairs - 1) - 0.05 : 360, need); if (x !== null) { force = { circleStep: x }; ok = true; } }
              if (ok && half !== null && other && lead === (deg >= 0 ? "l" : "r")) call("circle", [deg], [["stepMs", 2 * half, "circleMs"]], force ? { force } : {});
            } else if (dist > 0.002 && near(lift, 10)) {                     // a dash
              const tf = r3(e[0] + b.rp[0]), tl = r3(e[1] + b.rp[1]), dir = [tf - b.pelAbs[0], tl - b.pelAbs[1]], dc = Math.hypot(dir[0], dir[1]);
              if (lead !== leadOf(dir)) continue;
              // the number of steps follows from the step length, their time from the length and the speed: the
              // standards when they give these steps, else another length, else another speed, else both
              const p0 = x => Math.max(1, Math.ceil(dc / (2 * x))) === pairs, s0 = (len, x) => Math.max(2, F(len / x * 1000)) === stepF, L0 = STD.dashStep[0], V0 = STD.dashSpeed[0];
              const lenLo = dc / (2 * pairs), lenHi = pairs > 1 ? dc / (2 * (pairs - 1)) - 0.05 : 400, speedFor = len => niceIn(len * fps / (stepF + 0.5) + 0.05, len * fps / Math.max(0.5, stepF - 0.5), x => s0(len, x));
              let len = null, speed = null;
              if (p0(L0) && s0(L0, V0)) { len = L0; speed = V0; }
              else if ((len = niceIn(lenLo, lenHi, x => p0(x) && s0(x, V0))) !== null) speed = V0;
              else if (p0(L0) && (speed = speedFor(L0)) !== null) len = L0;
              else if ((len = niceIn(lenLo, lenHi, p0)) !== null) speed = speedFor(len);
              call("dashTo", [tf, tl], [["speed", speed, "dashSpeed"], ["stepLen", len, "dashStep"], lean === 12 ? null : ["lean", lean]]);
            } else if (dist > 0.002 && (near(lift, 6) || near(lift, 4))) {   // back, or to the side
              const back = near(lift, 6), along = back ? -(d[0] * fwd[0] + d[1] * fwd[1]) : d[0] * lft[0] + d[1] * lft[1], s = along >= 0 ? 1 : -1, dd = r3(dist);
              if ((back && along <= 0) || lead !== leadOf(back ? [-fwd[0], -fwd[1]] : [lft[0] * s, lft[1] * s])) continue;
              const sk = back ? "retreat" : "sidestep";
              call(sk, back ? [dd] : [dd, s > 0 ? "left" : "right"], [["stepMs", T_(stepF, sk + "Ms"), sk + "Ms"], Math.max(1, Math.ceil(dd / STD[sk + "Step"][0])) === pairs ? null : ["steps", pairs]]);
            }
          }
        }
      }
      // ---- stepTo: a pin that blends in over two frames where the limb, keyed here, is planted
      for (const P of pins) {
        if (P.c.blendIn !== 2 || P.c.start <= f0) continue;
        const [part, s] = P.c.eff.split("_"), chId = part === "hand" ? `hand_${s}.pos` : `foot_${s}.pos`, f2 = P.c.start, k2 = keyAt(id, chId, f2);
        if (!["foot", "knee", "hand"].includes(part) || !k2 || !vec3(k2.v) || !keyAt(id, chId, f0)) continue;
        const from = part === "hand" ? b.hand[s] : b.foot[s], to = own(k2.v), stdLift = part === "hand" ? "liftHand" : part === "knee" ? "liftKnee" : "liftFoot";
        const args = part === "knee" ? [r3(to[0] - b.foot[s][0] + (b.foot[s][0] + b.pelAbs[0]) / 2), r3(to[1] - b.foot[s][1] + (b.foot[s][1] + b.pelAbs[1]) / 2)] : [to[0], to[1]];
        const mk = (fa, shF) => {
          const fm = Math.round((fa + f2) / 2), km = fm > fa && fm < f2 ? keyAt(id, chId, fm) : null;
          const opts = [["ms", T_(f2 - fa, "stepMs"), "stepMs"], km && vec3(km.v) ? ["lift", r3(own(km.v)[2] - Math.max(from[2], to[2])), stdLift] : null];
          if (shF) opts.push(part === "foot" ? null : ["shift", true], ["shiftMs", T_(shF, "shiftMs"), "shiftMs"]); else if (part === "foot") opts.push(["shift", false]);
          call("stepTo", args, opts, { subject: `${id}.${P.c.eff}`, hold: shF ? "body" : [chId] });
        };
        const nf = nextF(id, chId, f0), fa = hasBody ? nextF(id, "pelvis.pos", f0) : null, fm0 = Math.round((f0 + f2) / 2);
        // with the weight shift: the pelvis and the limb are keyed when the weight is over the other foot, the pelvis again when it is back
        if (fa !== null && fa < f2 && nf === fa && keyAt(id, "pelvis.pos", f2 + (fa - f0)) && keyAt(id, `foot_${s}.roll`, fa)) mk(fa, fa - f0);
        if (nf === (fm0 > f0 && fm0 < f2 ? fm0 : f2)) mk(f0, 0);
      }
      return out;
    }
    return { propose, idx, chars };
  }
  // whether the clip has anything a movement could have made (cheap: no script is compiled)
  function mayHaveMovements(p, finder) {
    const contacts = Array.isArray(p.contacts) ? p.contacts : [];
    for (const c of finder.chars) {
      const pins = contacts.map((x, i) => ({ c: x, i })).filter(x => isStepPin(x.c) && x.c.char === c.id), frames = new Set();
      for (const ch of BODY_CH) for (const k of finder.idx[c.id][ch] ? finder.idx[c.id][ch].keys : []) frames.add(k.f);
      for (const f of frames) {
        const env = { pins, force: {}, pinned: eff => contacts.some(x => isObj(x) && x.type === "pin" && x.char === c.id && x.eff === eff && x.start <= f) };
        if (finder.propose(c.id, f, env).length) return true;
      }
    }
    return false;
  }
  /**
   * The script with stepTo and the movements written as calls, or null when the clip has none that compiles back to
   * exactly its keys and pins. The body measures the calls were checked with (opts.rigs, else the male rig) are
   * written into extras.rigs, and compile() takes them from there.
   */
  function decompileCalls(p, opts) {
    const poses = opts.poses === false ? null : opts.poses || (typeof MScriptPoses !== "undefined" ? MScriptPoses : null);
    const given = isObj(opts.rigs) && Object.keys(opts.rigs).length ? [opts.rigs, {}] : [{}], want = canon(p);
    for (const g of given) {
      const rigs = {};
      for (const c of p.chars || []) if (isObj(c)) rigs[c.id] = { ...RIG, ...(isObj(g[c.id]) ? g[c.id] : {}) };
      const finder = movementFinder(p, rigs);
      if (!mayHaveMovements(p, finder)) continue;
      const M = { rigs, finder, poses, consumed: new Set(), madePins: new Set(), relDone: new Set(), calls: [], callLines: new Map(), force: {}, trials: 0 };
      const r = decompileOnce(p, opts, M);
      if (!M.calls.length) continue;
      for (const v of r.versions) {                       // the standards gathered in defaults(), then every call with its own options
        const c = compile(v.text, { poses });
        if (c.ok && canon(c.project) === want) return { text: v.text, blocks: v.blocks, calls: M.calls.length, trials: M.trials };
      }
    }
    return null;
  }
  /**
   * Decompiles a project into a script.
   *   opts.relative   push()/rotBy()/... deltas from the previous key instead of absolute values
   *   opts.poses      the table of named positions (default MScriptPoses); false: no pose()
   *   opts.source     a line naming where the project came from (a comment)
   *   opts.calls      false: stepTo and the movements stay plain keys and pins (they are recognised by default)
   *   opts.rigs       { A: rig, B: rig } as for compile(): the body measures the movements are checked with first
   * Returns { text, blocks: [{ f, line, endLine }], calls } (calls: the number of movements written as calls).
   */
  function decompile(p, opts = {}) {
    let failed;
    if (opts.calls !== false) { try { const r = decompileCalls(p, opts); if (r) return r; } catch (err) { failed = err; } }
    const r = decompileOnce(p, opts, null).versions[0];
    return failed ? { ...r, calls: 0, callsError: String(failed && failed.message) } : { ...r, calls: 0 };
  }
  // One pass of the decompiler. M is null (plain keys and pins), or the state of the movements pass (decompileCalls).
  function decompileOnce(p, opts, M) {
    const poses = opts.poses === false ? null : opts.poses || (typeof MScriptPoses !== "undefined" ? MScriptPoses : null);
    const fps = p.fps, rig = rigOfProject(p), L = [], blocks = [];
    const line = s => { L.push(s); return L.length; };
    const ms = f => framesToMs(f, fps);
    const name = p.name || "Untitled";
    line(`// ${name} · ${fmt(fps)} fps · ${p.length + 1} frames (${(p.length / fps).toFixed(3)} s)` + (opts.source ? ` · from ${opts.source}` : ""));
    line(`// Decompiled by mscript ${VERSION}${opts.relative ? " (relative view: push and *By are deltas from the channel's previous key)" : ""}. Vectors (forward, left, up) in cm in each wrestler's own frame;`);
    line(`// angles (pitch, yaw, roll) in degrees; time in ms (a block per key frame). The language: tools/MSCRIPT.md.`);
    const clipOpts = { fps };
    if (rig !== "Male" || true) clipOpts.rig = rig;
    if (p.take) clipOpts.take = p.take;
    line(`clip(${sfmt(name)}, ${jfmt(clipOpts)})`);
    if (knownKind(p.limits)) line(`limits(${sfmt(p.limits)})`);
    if (M) { M.defIdx = L.length; L.push(null); }          // the place of defaults({ ... }), filled when the calls need it
    const ex = {};
    // wrestlers
    const chars = p.chars || [];
    const exChars = {};
    let metaDiff = chars.length !== 2 || chars[0].id !== "A" || chars[1].id !== "B";
    for (const c of chars) {
      const { base, channels, ...meta } = c;
      exChars[c.id] = meta;
      const def = { ...clone(CHAR_META[c.id] || {}), model: { asset: `SK_${rig}.fbx` } };
      if (!same(Object.keys(meta).sort(), Object.keys(def).sort()) || Object.keys(def).some(k => !same(meta[k], def[k]))) metaDiff = true;
    }
    if (metaDiff) ex.chars = exChars;
    // base values that the compiler would not infer
    const exBase = {};
    for (const c of chars) {
      const want = {};
      const root = ROOT[c.id] || ROOT.A;
      for (const [cid, [, def]] of Object.entries(CONTROLS)) want[cid] = def;
      want["root.pos"] = root.pos; want["root.yaw"] = root.yaw;
      for (const [chId, ch] of Object.entries(c.channels || {})) if (ch.keys && ch.keys.length) want[chId] = ch.keys[0].v;
      const d = {};
      for (const k of Object.keys(c.base || {})) if (!(k in want) || !same(want[k], c.base[k])) d[k] = c.base[k];
      for (const k of Object.keys(want)) if (!(k in (c.base || {}))) d[k] = null;
      if (Object.keys(d).length) exBase[c.id] = d;
    }
    if (Object.keys(exBase).length) ex.base = exBase;
    // channel properties (the path type)
    for (const c of chars) for (const [chId, ch] of Object.entries(c.channels || {})) {
      const { keys, ...props } = ch;
      if (Object.keys(props).length || !(keys && keys.length)) line(`${c.id}.channel(${sfmt(chId)}, ${jfmt(props)})`);
    }
    // events by frame
    const at = new Map();
    const slot = f => { if (!at.has(f)) at.set(f, { keys: {}, rel: [], snaps: [], marks: [], notes: [], layers: new Map(), prims: [], end: false }); return at.get(f); };
    // ---- tracks and driver groups: statements where they can say everything; else the data stays in extras
    const isNum = x => typeof x === "number" && Number.isFinite(x), isVec = (v, n) => Array.isArray(v) && v.length === n && v.every(isNum);
    const countOf = (list, key) => { const n = new Map(); for (const x of list) { const k = key(x); n.set(k, (n.get(k) || 0) + 1); } return n; };
    const wrestler = id => WRESTLER_ALIAS[id] === id && chars.some(c => c.id === id);
    // keys a statement can write: frames that rise from 0, values of the channel's kind
    const keyable = (ch, okValue) => isObj(ch) && Array.isArray(ch.keys) && ch.keys.every((k, i) => isObj(k) && isNum(k.f) && k.f >= 0 && (i === 0 || k.f > ch.keys[i - 1].f) && okValue(k.v));
    const valueOf = chId => (chId === "track.weight" ? isNum : knownChannel(chId) ? (["num", "enum"].includes(typeOf(chId)) ? isNum : v => isVec(v, 3)) : v => isNum(v) || (Array.isArray(v) && v.length > 1 && v.every(isNum)));
    const pctOf = w => { if (!isNum(w)) return null; const q = +(w * 100).toPrecision(15); return q / 100 === w ? q : null; };
    // how statements name the records of a list: by name, or by id where two have one name (null: neither tells them apart)
    const handlesOf = list => {
      const names = countOf(list, x => x.name), idsN = countOf(list.filter(x => x.id !== undefined), x => x.id);
      return list.map(x => {
        if (names.get(x.name) === 1 && !idsN.has(x.name)) return x.id === undefined ? { ref: x.name } : x.name === "__proto__" ? { ref: x.name, inline: true } : { ref: x.name, map: true };
        return typeof x.id === "string" && x.id !== "" && idsN.get(x.id) === 1 && !names.has(x.id) ? { ref: x.id, inline: true } : null;
      });
    };
    // what the options do not cover: fields written as they are (raw) and fields the compiler would add (drop)
    const restOf = (o, actual, built, skip, hasId = true) => {
      const raw = {}, drop = [];
      for (const k of Object.keys(actual)) if (!skip.includes(k) && actual[k] !== undefined && canon(actual[k]) !== canon(built[k])) raw[k] = actual[k];
      for (const k of Object.keys(built)) if (actual[k] === undefined) drop.push(k);
      if (hasId && actual.id === undefined) drop.push("id");
      if (Object.keys(raw).length) o.raw = raw;
      if (drop.length) o.drop = drop;
      return Object.keys(o).length ? ", " + jfmt(o) : "";
    };
    const idTo = (h, o, id, table, name) => { if (h.inline) o.id = id; else if (h.map) table[name] = id; };
    const idMaps = { markers: {}, notifies: {}, tracks: {}, drivers: {}, prims: {} };
    const pTracks = Array.isArray(p.tracks) ? p.tracks : [], pGroups = isObj(p.drivers) && Array.isArray(p.drivers.groups) ? p.drivers.groups : [];
    const layers = [], groups = [];              // those written as statements: { t, index, h, subject } and { g, index, h, subject, hs }
    {
      const okT = pTracks.map(t => isObj(t) && typeof t.name === "string" && t.name !== "" && wrestler(t.char) && isObj(t.channels) && Object.entries(t.channels).every(([id, ch]) => keyable(ch, valueOf(id))));
      const okQ = q => isObj(q) && typeof q.name === "string" && q.name !== "" && ownKey(PRIM_RANGE, q.type) && Array.isArray(q.assign)
        && q.assign.every(a => isObj(a) && (a.kind === "lookAt" ? typeof a.bone === "string" && a.bone !== "" : typeof a.target === "string" && a.target !== ""));
      const planOf = g => {                     // the handles of the primitives; null when statements cannot say the group
        if (!isObj(g) || typeof g.name !== "string" || g.name === "" || !wrestler(g.char) || !Array.isArray(g.primitives) || !g.primitives.every(okQ) || !isObj(g.channels)) return null;
        const hs = handlesOf(g.primitives), byCh = new Map();
        if (hs.some(h => !h)) return null;
        g.primitives.forEach((q, k) => { if (typeof q.id === "string") byCh.set("prim." + q.id, byCh.has("prim." + q.id) ? -1 : k); });
        for (const [id, ch] of Object.entries(g.channels)) {
          const k = byCh.get(id);
          if (k === undefined || k < 0 || !keyable(ch, g.primitives[k].type === "plane" ? v => isVec(v, 2) : isNum)) return null;
        }
        return { hs, byCh };
      };
      const plans = pGroups.map(planOf);
      for (const c of chars) {
        const mine = pTracks.map((t, i) => ({ t, i })).filter(x => okT[x.i] && x.t.char === c.id), hs = handlesOf(mine.map(x => x.t));
        mine.forEach((x, k) => { if (hs[k]) layers.push({ t: x.t, index: x.i, h: hs[k], subject: `${c.id}.track(${sfmt(hs[k].ref)})` }); });
        const mineG = pGroups.map((g, i) => ({ g, i })).filter(x => plans[x.i] && x.g.char === c.id), hg = handlesOf(mineG.map(x => x.g));
        mineG.forEach((x, k) => { if (hg[k]) groups.push({ g: x.g, index: x.i, h: hg[k], subject: `${c.id}.driver(${sfmt(hg[k].ref)})`, ...plans[x.i] }); });
      }
      layers.sort((a, b) => a.index - b.index); groups.sort((a, b) => a.index - b.index);
    }
    const trackStmt = ({ t, h }, j) => {
      const o = {}, flags = { enabled: true, mute: false, solo: false, locked: false };
      if (t.mode === "additive") o.mode = "additive";
      const pct = pctOf(t.weight), natural = Object.keys(t.channels).filter(c => c !== "track.weight").sort(targetOrder);
      if (pct !== null && pct !== 100) o.weight = pct;
      if (Array.isArray(t.targets) && !same(t.targets, natural)) o.targets = t.targets;
      for (const [k, d] of Object.entries(flags)) if (typeof t[k] === "boolean" && t[k] !== d) o[k] = t[k];
      const defColor = TRACK_COLORS[(pTracks.length - layers.length + j) % TRACK_COLORS.length];
      if (typeof t.color === "string" && t.color !== defColor) o.color = t.color;
      if (typeof t.note === "string") o.note = t.note;
      idTo(h, o, t.id, idMaps.tracks[t.char] = idMaps.tracks[t.char] || {}, t.name);
      const built = { name: t.name, char: t.char, mode: o.mode || "override", weight: o.weight !== undefined ? o.weight / 100 : 1, targets: o.targets || natural, color: o.color !== undefined ? o.color : defColor };
      for (const [k, d] of Object.entries(flags)) built[k] = o[k] !== undefined ? o[k] : d;
      if (o.note !== undefined) built.note = o.note;
      return `${t.char}.track(${sfmt(t.name)}${restOf(o, t, built, ["id", "channels"])})`;
    };
    const channelStmts = (subject, ref, ch) => { const { keys, ...props } = ch; return Object.keys(props).length || !keys.length ? [`${subject}.channel(${ref}, ${jfmt(props)})`] : []; };
    const groupStmts = ({ g, h, subject, hs, byCh }) => {
      const out = [], o = {};
      if (g.enabled === false) o.enabled = false;
      if (g.scriptEnabled === false) o.scriptEnabled = false;
      if (Array.isArray(g.frames)) o.ranges = g.frames;
      idTo(h, o, g.id, idMaps.drivers[g.char] = idMaps.drivers[g.char] || {}, g.name);
      const built = { name: g.name, enabled: o.enabled !== false, char: g.char, script: typeof g.script === "string" ? g.script : "", scriptEnabled: o.scriptEnabled !== false, trusted: false };
      if (o.ranges) built.frames = o.ranges;
      const more = restOf(o, g, built, ["id", "primitives", "channels"]), script = typeof g.script === "string" && g.script !== "";
      if (more || (!g.primitives.length && !script)) out.push(`${g.char}.driver(${sfmt(g.name)}${more})`);
      g.primitives.forEach((q, k) => {
        const hq = hs[k], po = {}, a = isObj(q.anchor) ? q.anchor : {}, plane = q.type === "plane", ref = sfmt(hq.ref);
        let anchor = { pos: [0, 0, 0] };
        if (isVec(a.pos, 3) && Object.keys(a).every(x => x === "pos" || (x === "bone" && typeof a.bone === "string"))) {
          anchor = { ...a };
          const own = a.bone === undefined ? worldPointToOwnExact(g.char, a.pos) : null;
          if (a.bone !== undefined) po.bone = a.bone;
          if (!same(a.pos, [0, 0, 0])) { if (own) po.at = own; else po.pos = a.pos; }
        }
        if (isVec(q.orient, 3) && !same(q.orient, [0, 0, 0])) po.rot = q.orient;
        if (isNum(q.size) && q.size !== 20) po.size = q.size;
        if (["x", "y", "z"].includes(q.axis) && q.axis !== PRIM_AXIS[q.type]) po.axis = q.axis;
        if (Array.isArray(q.range) && !same(q.range, PRIM_RANGE[q.type])) po.range = q.range;
        if ((plane ? isVec(q.value, 2) : isNum(q.value)) && !same(q.value, plane ? [0, 0] : 0)) po.value = q.value;
        // extras.ids.prims lists the primitives of a group under the group's name, so only for a group without an id of its own
        const table = h.inline || g.name === "__proto__" ? null : ((idMaps.prims[g.char] = idMaps.prims[g.char] || {})[g.name] = idMaps.prims[g.char][g.name] || {});
        if (hq.inline || (hq.map && !table)) po.id = q.id; else if (hq.map) table[q.name] = q.id;
        const builtQ = { name: q.name, type: q.type, anchor, orient: po.rot || [0, 0, 0], size: po.size !== undefined ? po.size : 20, axis: po.axis || PRIM_AXIS[q.type], range: po.range || PRIM_RANGE[q.type], value: po.value !== undefined ? po.value : plane ? [0, 0] : 0 };
        out.push(`${subject}.${q.type}(${sfmt(q.name)}${restOf(po, q, builtQ, ["id", "assign"])})`);
        for (const as of q.assign) {
          const oa = {};
          if (as.kind === "lookAt") {
            const w = pctOf(as.scale);
            if (w !== null && w !== 100) oa.weight = w;
            if (typeof as.target === "string" && as.target !== lookTarget(as.bone)) oa.target = as.target;
            const b = { target: oa.target || lookTarget(as.bone), component: null, scale: oa.weight !== undefined ? oa.weight / 100 : 1, offset: 0, from: "value", kind: "lookAt", bone: as.bone };
            out.push(`${subject}.lookAt(${ref}, ${sfmt(as.bone)}${restOf(oa, as, b, [], false)})`);
          } else {
            const names = COMPONENTS[typeOf(as.target)] || [], c = as.component;
            const comp = Number.isInteger(c) && names[c] ? sfmt(names[c]) : isNum(c) ? fmt(c) : null;
            if (isNum(as.scale) && as.scale !== 1) oa.scale = as.scale;
            if (isNum(as.offset) && as.offset !== 0) oa.add = as.offset;
            if (["u", "v"].includes(as.from)) oa.from = as.from;
            const b = { target: as.target, component: comp === null ? null : c, scale: oa.scale !== undefined ? oa.scale : 1, offset: oa.add !== undefined ? oa.add : 0, from: oa.from || "value" };
            out.push(`${subject}.assign(${ref}, ${sfmt(as.target)}${comp === null ? "" : ", " + comp}${restOf(oa, as, b, [], false)})`);
          }
        }
        const ch = typeof q.id === "string" && byCh.get("prim." + q.id) === k ? g.channels["prim." + q.id] : null;
        if (ch) {
          out.push(...channelStmts(subject, ref, ch));
          ch.keys.forEach((key, i) => slot(key.f).prims.push({ subject, ref, k: key, i, keys: ch.keys }));
        }
      });
      if (script) out.push(`${subject}.script(${tfmt(g.script)})`);
      return out;
    };
    layers.forEach((lay, j) => {
      line(trackStmt(lay, j));
      for (const [chId, ch] of Object.entries(lay.t.channels)) {
        for (const l of channelStmts(lay.subject, sfmt(chId), ch)) line(l);
        ch.keys.forEach((k, i) => { const m = slot(k.f).layers; if (!m.has(j)) m.set(j, []); m.get(j).push({ chId, k, i, keys: ch.keys }); });
      }
    });
    for (const gr of groups) for (const l of groupStmts(gr)) line(l);
    // a key of a primitive of a driver group
    const primStmt = ({ subject, ref, k, i, keys }) => {
      const o = {};
      if (i > 0 && keys[i - 1].e !== undefined) o.ease = easeName(keys[i - 1].e);
      if (i === keys.length - 1 && k.e !== undefined) o.leave = easeName(k.e);
      const raw = {};
      for (const f of Object.keys(k)) if (!["f", "v", "e"].includes(f)) raw[f] = k[f];
      if (Object.keys(raw).length) o.raw = raw;
      const optS = Object.keys(o).length ? ", " + jfmt(o) : "", prev = i > 0 ? keys[i - 1].v : undefined;
      if (i > 0 && same(prev, k.v) && sameNum(prev, k.v)) return `${subject}.key(${ref}${optS})`;
      if (opts.relative && i > 0 && Array.isArray(k.v) === Array.isArray(prev)) { const d = vsub(k.v, prev); if (sameNum(vadd(prev, d), k.v)) return `${subject}.keyBy(${ref}, ${vfmt(d)}${optS})`; }
      return `${subject}.key(${ref}, ${vfmt(k.v)}${optS})`;
    };
    for (const c of chars) for (const [chId, ch] of Object.entries(c.channels || {})) (ch.keys || []).forEach((k, i) => { const s = slot(k.f); (s.keys[c.id] = s.keys[c.id] || []).push({ chId, k, i, keys: ch.keys }); });
    (p.markers || []).forEach((m, i) => slot(m.f).marks.push({ m, i }));
    (p.notifies || []).forEach((n, i) => slot(n.f).notes.push({ n, i }));
    const contacts = p.contacts || [];
    const exContacts = [], rawContacts = [];
    contacts.forEach((c, i) => {
      if (!isObj(c) || !(c.type === "grip" || c.type === "pin") || typeof c.start !== "number" || typeof c.end !== "number") { rawContacts.push(i); return; }
      slot(c.start).snaps.push({ c, i });
      if (c.end >= c.start) slot(c.end).rel.push({ c, i });
    });
    slot(p.length).end = true;
    const frames = [...at.keys()].sort((a, b) => a - b);
    // what tells two items apart: the names of markers and notifies, the signatures and ids of contacts
    const markNames = countOf(p.markers || [], m => String(m.name)), noteNames = countOf(p.notifies || [], n => String(n.name));
    const supported = contacts.filter((c, i) => !rawContacts.includes(i));
    const sigCount = countOf(supported, contactSig), idCount = countOf(supported.filter(c => c.id !== undefined), c => c.id);
    // simulation of the open contacts for release()
    const open = [], endFramed = new Set();
    let cursorMs = 0, first = true;
    const prevByCh = {};
    const contactOrder = [], markerOrder = [], notifyOrder = [];
    const STD0 = Object.fromEntries(Object.entries(STD).map(([k, v]) => [k, v[0]]));
    const stdNow = dec => ({ ...STD0, ...(M ? M.force : {}), ...(dec && dec.force ? dec.force : {}) });
    const defaultsLine = std => { const d = Object.fromEntries(Object.entries(std).filter(([k, v]) => v !== STD0[k])); return Object.keys(d).length ? `defaults(${jfmt(d)})` : null; };
    if (M) {
      // what a trial script needs besides the statements: the wrestlers, their roots and the body measures
      M.trialExtras = `extras(${jfmt({ chars: ex.chars, base: ex.base, rigs: M.rigs })})`;
      M.stepPins = id => contacts.map((c, i) => ({ c, i })).filter(x => isStepPin(x.c) && x.c.char === id && !rawContacts.includes(x.i) && !M.madePins.has(x.i));
    }
    for (const f of frames) { if (M) macroBlock(f, at.get(f)); else emitBlock(f, at.get(f), null); }
    // One time block. In the movements pass `dec` names the calls of the block and what they take over: the holds
    // where they start (holds), the step pins that begin here (skipSnap) and the releases that are due here (skipRel).
    function emitBlock(f, s, dec) {
      const lists = chars.map(c => { const list = s.keys[c.id]; return list && M ? list.filter(it => !M.consumed.has(`${c.id}|${it.chId}|${f}`) && !(dec && dec.holds.has(`${c.id}|${it.chId}`))) : list; });
      const snaps = M ? s.snaps.filter(x => !M.madePins.has(x.i) && !(dec && dec.skipSnap.has(x.i))) : s.snaps;
      const rel = M ? s.rel.filter(x => !M.relDone.has(x.i) && !(dec && dec.skipRel.has(x.i))) : s.rel;
      const calls = dec ? dec.calls : [];
      if (M) L[M.defIdx] = defaultsLine(stdNow(dec));
      // a frame of which the calls said everything has no block
      if (M && !calls.length && !s.end && !s.marks.length && !s.notes.length && !snaps.length && !s.layers.size && !s.prims.length && !lists.some(l => l && l.length) && !rel.some(x => x.c.start < x.c.end && open.some(o => o.i === x.i))) return;
      const head = `${fmt(ms(f))} ms · f${fmt(f)}`, whole = Number.isInteger(f) && Math.round(ms(f) * fps / 1000) === f;
      if (whole && (first || ms(f) >= cursorMs)) {
        const d = ms(f) - cursorMs;
        if (d === 0 && (first || M)) line(`// ---- ${head}`);          // (after a call the cursor may be on the frame already)
        else line(`delay(${fmt(d)}) // ---- ${head}`);
      } else line(`${M && whole ? `at(${fmt(ms(f))})` : `atFrame(${fmt(f)})`} // ---- ${head}`);      // a call has taken the cursor past this frame
      cursorMs = ms(f);
      first = false;
      const startLine = L.length + 1;
      // releases of contacts that began earlier
      for (const { c, i } of rel) if (c.start < c.end) emitRelease(c, i);
      for (const { m, i } of s.marks) { line(markStmt(m)); markerOrder.push(i); }
      for (const { n, i } of s.notes) { line(notifyStmt(n)); notifyOrder.push(i); }
      chars.forEach((c, ci) => { if (lists[ci] && lists[ci].length) emitGroup(movesOf(c, lists[ci])); });
      // the keys of the tracks and of the primitives of the driver groups on this frame
      for (const j of [...s.layers.keys()].sort((a, b) => a - b)) emitGroup(movesOf({ id: layers[j].subject }, s.layers.get(j), true));
      if (s.prims.length) emitGroup(s.prims.map(primStmt));
      for (const { c, i } of snaps) { line(snapStmt(c, i)); if (!endFramed.has(i)) open.push({ c, i }); contactOrder.push(i); }
      // A contact that ends on the frame it begins is released at once. In the movements pass it stays open, as a grip
      // or a pin without release() does, so that a later duck() or stepTo() finds the foot pinned and the hand holding.
      if (!M) for (const { c, i } of rel) if (c.start === c.end) emitRelease(c, i);
      if (s.end) line("end()");
      if (calls.length) line(calls.map(c => renderCall(c, stdNow(dec), fps)).join(" + "));
      blocks.push({ f, line: startLine, endLine: L.length });
    }
    // ---- the movements pass: the calls that begin on a frame
    function macroBlock(f, s) {
      const z = { L: L.length, open: open.slice(), endFramed: new Set(endFramed), co: contactOrder.length, mo: markerOrder.length, no: notifyOrder.length, cursorMs, first, blocks: blocks.length };
      const restore = () => {
        L.length = z.L; open.length = 0; open.push(...z.open); endFramed.clear(); for (const x of z.endFramed) endFramed.add(x);
        contactOrder.length = z.co; markerOrder.length = z.mo; notifyOrder.length = z.no; cursorMs = z.cursorMs; first = z.first; blocks.length = z.blocks;
        L[M.defIdx] = defaultsLine(stdNow(null));
      };
      let dec = { calls: [], holds: new Set(), skipSnap: new Set(), skipRel: new Set(), made: [], closed: [], keys: [], force: {}, cursor: null };
      // a key the call's own hold gives: the value of the key before it, arriving and leaving without a timing
      const isHold = it => it.i > 0 && same(it.keys[it.i - 1].v, it.k.v) && sameNum(it.keys[it.i - 1].v, it.k.v) && it.keys[it.i - 1].e === undefined
        && Object.keys(it.k).every(x => x === "f" || x === "v" || x === "e") && !(it.i === it.keys.length - 1 && it.k.e !== undefined);
      // Compiles the script as it stands with the candidate as its last call, and compares what that call did with the clip.
      const verify = (cand, d2, skipSnap, skipRel) => {
        const text = L.filter(x => x !== null).join("\n"), start = text.length - renderCall(cand, stdNow(d2), fps).length;
        M.trials++;
        const r = compile(text + "\n" + M.trialExtras, { poses: M.poses, _state: true });
        if (!r.ok) return { ok: false };
        const S = r.state, mine = src => !!src && !!src.term && src.term.s === start, keys = new Set();
        for (const m of S.map) if (m.kind === "key" && mine(m.src)) keys.add(`${m.char}|${m.ch}|${m.f}`);
        if (!keys.size) return { ok: false };
        // Every key it wrote is a key of the clip: the value, the timing that arrives at it, nothing else on it. A key
        // after its first frame may differ (a later statement keyed that channel on that frame again): it stays a
        // statement of its block, which follows the call; of the keys after the first frame at most a third may.
        let later = 0, differ = 0;
        for (const id of [...keys]) {
          const [char, ch, fr] = id.split("|"), k = S.chars[char].ch[ch].keys.get(+fr), d = M.finder.idx[char] && M.finder.idx[char][ch], i = d ? d.at.get(+fr) : undefined;
          if (i === undefined) return { ok: false };
          const pk = d.keys[i], arrive = k.arrive === undefined ? null : k.arrive;
          if (+fr > f) later++;
          if (same(pk.v, k.v) && !Object.keys(pk).some(x => x !== "f" && x !== "v" && x !== "e") && !(i > 0 && !same(d.keys[i - 1].e === undefined ? null : d.keys[i - 1].e, arrive)) && !(i === d.keys.length - 1 && pk.e !== undefined)) continue;
          if (+fr <= f) return { ok: false };
          differ++; keys.delete(id);
        }
        if (differ * 3 > later) return { ok: false };
        // the pins it made: each is a pin of the clip that no statement has made yet
        const idxOf = contactOrder.concat(d2.made.map(m => m.i)), created = S.contacts.filter(rec => mine(rec.src)), n0 = S.contacts.length - created.length;
        if (n0 !== idxOf.length) return { ok: false };
        const used = new Set(idxOf), made = [];
        for (const rec of created) {
          const c = rec.c, i = contacts.findIndex((pc, j) => !used.has(j) && !rawContacts.includes(j) && pc.type === "pin" && pc.char === c.char && pc.eff === c.eff && pc.start === c.start
            && Object.keys(c).every(x => x === "end" || x === "pos" || x === "id" || same(pc[x], c[x])) && Object.keys(pc).every(x => x === "id" || x === "yaw" || x in c) && Array.isArray(pc.pos)
            && (rec.closed ? pc.end === c.end : pc.end >= pc.start));
          if (i < 0) return { ok: false };
          used.add(i); made.push({ i, at: c.pos, closed: !!rec.closed });
        }
        // the pins it ended: each on the frame the clip ends it
        const closed = [];
        for (let j = 0; j < n0; j++) {
          const rec = S.contacts[j];
          if (!mine(rec.closeSrc)) continue;
          const i = idxOf[j], earlier = d2.made.find(m => m.i === i);
          if (contacts[i].end !== rec.c.end || !(earlier || open.some(o => o.i === i))) return { ok: false };
          closed.push(i);
        }
        // what was left to it and it did not do is said by statements before it: try once more with those
        const snapOK = new Set([...skipSnap].filter(i => made.some(m => m.i === i))), relOK = new Set([...skipRel].filter(i => closed.includes(i)));
        if (snapOK.size !== skipSnap.size || relOK.size !== skipRel.size) return { ok: false, retry: true, snapOK, relOK };
        return { ok: true, keys: [...keys], made, closed, cursor: S.cursor };
      };
      const tryCall = cand => {
        const mine = x => x.c.char === cand.char && x.c.type === "pin";
        let skipSnap = new Set(s.snaps.filter(x => mine(x) && isStepPin(x.c) && !M.madePins.has(x.i) && !dec.skipSnap.has(x.i) && !dec.made.some(m => m.i === x.i)).map(x => x.i));
        let skipRel = new Set(s.rel.filter(x => mine(x) && x.c.start < x.c.end && !M.relDone.has(x.i) && !dec.skipRel.has(x.i) && open.some(o => o.i === x.i)).map(x => x.i));
        const held = new Set(dec.holds), H = cand.hold === "body" ? BODY_CH : cand.hold;
        for (const it of s.keys[cand.char] || []) if (H.includes(it.chId) && isHold(it)) held.add(`${cand.char}|${it.chId}`);
        for (let round = 0; round < 2; round++) {
          const d2 = { ...dec, calls: dec.calls.concat([cand]), holds: held, skipSnap: new Set([...dec.skipSnap, ...skipSnap]), skipRel: new Set([...dec.skipRel, ...skipRel]), force: { ...dec.force, ...(cand.force || {}) } };
          restore(); emitBlock(f, s, d2);
          const v = verify(cand, d2, skipSnap, skipRel);
          restore();
          if (v.ok) return { ...d2, made: dec.made.concat(v.made), closed: dec.closed.concat(v.closed), keys: dec.keys.concat(v.keys), cursor: v.cursor };
          if (!v.retry) return null;
          skipSnap = v.snapOK; skipRel = v.relOK;
        }
        return null;
      };
      for (const c of M.finder.chars) {
        const env = { pins: M.stepPins(c.id).filter(x => !dec.made.some(m => m.i === x.i)), force: { ...M.force, ...dec.force },
          pinned: eff => open.some(o => o.c.char === c.id && o.c.eff === eff && o.c.type === "pin") || s.snaps.some(x => x.c.type === "pin" && x.c.char === c.id && x.c.eff === eff && !isStepPin(x.c)) };
        for (const cand of M.finder.propose(c.id, f, env)) { const got = tryCall(cand); if (got) { dec = got; break; } }
      }
      restore();
      emitBlock(f, s, dec);
      if (!dec.calls.length) return;
      // the calls are in the script: what they made is no statement's any more
      M.callLines.set(L.length - 1, dec.calls);
      M.calls.push(...dec.calls);
      Object.assign(M.force, dec.force);
      for (const k of dec.keys) M.consumed.add(k);
      for (const m of dec.made) {
        const pc = contacts[m.i], sx = { sig: contactSig(pc), at: m.at };
        if (pc.id !== undefined) sx.id = pc.id;
        if (!same(pc.pos, m.at)) sx.pos = pc.pos;
        if (pc.yaw !== undefined) sx.yaw = pc.yaw;
        exContacts[m.i] = sx; contactOrder.push(m.i); M.madePins.add(m.i);
        if (m.closed) M.relDone.add(m.i); else open.push({ c: pc, i: m.i });
      }
      for (const i of dec.closed) { M.relDone.add(i); const k = open.findIndex(o => o.i === i); if (k >= 0) open.splice(k, 1); }
      cursorMs = dec.cursor;
    }
    function emitRelease(c, i) {
      if (endFramed.has(i)) return;
      const k = open.findIndex(o => o.i === i);
      if (k < 0) return;
      // the simple release() ends the latest open contact of the effector; name the target when that is another one
      let mine = -1;
      for (let j = open.length - 1; j >= 0; j--) if (open[j].c.char === c.char && open[j].c.eff === c.eff) { mine = j; break; }
      let arg = "";
      if (mine !== k) {
        const tgt = targetOf(c);
        let m2 = -1;
        for (let j = open.length - 1; j >= 0; j--) if (open[j].c.char === c.char && open[j].c.eff === c.eff && targetOf(open[j].c) === tgt) { m2 = j; break; }
        arg = m2 === k ? tgt : null;
      }
      open.splice(k, 1);
      if (arg === null) return;            // ambiguous: the contact carries endFrame instead (see snapStmt)
      line(`${c.char}.${effectorOfContact(c.eff)}.release(${arg})`);
    }
    function targetOf(c) { if (c.type === "pin") return "Mat"; const j = jointOf(c); return `${c.tChar}.${j}`; }
    function jointOf(c) { const j = BONE_JOINTS[c.tBone]; if (j && JOINTS[j] && JOINTS[j][1] === c.ref) return j; for (const [n, v] of Object.entries(JOINTS)) if (v[0] === c.tBone && v[1] === c.ref) return n; return j || null; }
    function effectorOfContact(e) { return e; }
    function needsEndFrame(c, i) {
      if (c.end < c.start) return true;
      // would release() find it? simulate the contacts of this effector
      const same_ = contacts.map((x, j) => ({ x, j })).filter(o => o.x.char === c.char && o.x.eff === c.eff && (o.x.type === "grip" || o.x.type === "pin"));
      const overl = same_.filter(o => o.j !== i && o.x.start <= c.end && o.x.end >= c.start && (o.x.start > c.start || (o.x.start === c.start && o.j > i)));
      return overl.some(o => targetOf(o.x) === targetOf(c));
    }
    function snapStmt(c, i) {
      const o = {};
      let tgt;
      if (c.type === "pin") tgt = "Mat";
      else { const j = jointOf(c); tgt = j ? `${c.tChar}.${j}` : `${c.tChar}.bone(${sfmt(c.tBone)})`; }
      // what the compiler makes of the options, to find the rest
      const fake = { type: c.type, name: undefined };
      const defName = c.type === "pin" ? contactName(c.eff, { $mat: true }) : contactName(c.eff, jointOf(c) ? { joint: jointOf(c) } : { bone: c.tBone });
      if (c.name !== defName) o.name = c.name;
      if (c.type === "grip") {
        const j = jointOf(c);
        if (!j || JOINTS[j][1] !== c.ref) o.ref = c.ref;
        const own = Array.isArray(c.wOff) ? worldToOwnExact(c.char, c.wOff) : null;
        if (own) { if (own.some(x => x !== 0)) o.offset = own; } else if (c.wOff !== undefined && q4(c.char) === null) o.wOff = c.wOff;
      } else if (Array.isArray(c.pos)) {
        const own = worldPointToOwnExact(c.char, c.pos);
        if (own && !c.auto) o.at = own; else if (!c.auto) o.pos = c.pos;
      }
      o.blend = [ms(c.blendIn || 0), ms(c.blendOut || 0)];
      if (needsEndFrame(c, i)) { o.endFrame = c.end; endFramed.add(i); }
      // two contacts with one signature (the same grip taken twice): each statement names its id
      if (c.id !== undefined && sigCount.get(contactSig(c)) > 1 && idCount.get(c.id) === 1) o.id = c.id;
      // the contact the compiler would make from these options; the differences go into raw and drop
      const built = buildContactLike(c, o);
      const raw = {}, drop = [];
      for (const k of Object.keys(c)) { if (k === "id" || k === "off" || k === "rot" || (k === "pos" && c.auto) || (k === "yaw" && c.type === "pin" && c.auto)) continue; if (!same(c[k], built[k])) raw[k] = c[k]; }
      for (const k of Object.keys(built)) if (!(k in c)) drop.push(k);
      if (c.id === undefined) drop.push("id");
      if (Object.keys(raw).length) o.raw = raw;
      if (drop.length) o.drop = drop;
      const sx = { sig: contactSig(c) };
      if (c.id !== undefined) sx.id = c.id;
      if (c.off !== undefined) sx.off = c.off;
      if (c.rot !== undefined) sx.rot = c.rot;
      if (c.type === "pin" && c.auto && c.pos !== undefined) sx.pos = c.pos;
      if (c.type === "pin" && c.auto && c.yaw !== undefined) sx.yaw = c.yaw;
      exContacts[i] = sx;
      return `${c.char}.${effectorOfContact(c.eff)}.snapTo(${tgt}, ${jfmt(o)})`;
    }
    function buildContactLike(c, o) {
      const bi = Math.round((o.blend[0]) * fps / 1000), bo = Math.round((o.blend[1]) * fps / 1000);
      let b;
      if (c.type === "pin") {
        b = { type: "pin", name: o.name !== undefined ? o.name : contactName(c.eff, { $mat: true }), char: c.char, eff: c.eff, start: c.start, end: o.endFrame !== undefined ? o.endFrame : c.end, blendIn: bi, blendOut: bo, enabled: true, orient: true };
        if (o.pos) b.pos = o.pos; else if (o.at) b.pos = c.pos; else { b.pos = c.pos; b.auto = true; }
      } else {
        const j = jointOf(c);
        b = { type: "grip", name: o.name !== undefined ? o.name : contactName(c.eff, j ? { joint: j } : { bone: c.tBone }), char: c.char, eff: c.eff, tChar: c.tChar, tBone: c.tBone, ref: o.ref !== undefined ? o.ref : (j ? JOINTS[j][1] : c.tBone) };
        b.wOff = o.wOff !== undefined ? o.wOff : ownToWorldDir(c.char, o.offset || [0, 0, 0]);
        Object.assign(b, { off: c.off, rot: c.rot, start: c.start, end: o.endFrame !== undefined ? o.endFrame : c.end, blendIn: bi, blendOut: bo, enabled: true, orient: false, auto: true });
      }
      return b;
    }
    // own frame <-> world (editor axes), exact for the root yaws 0, 90, 180, 270
    function rootOf(id) { const c = chars.find(x => x.id === id); const b = c && c.base || {}; return { yaw: b["root.yaw"] !== undefined ? b["root.yaw"] : (ROOT[id] || ROOT.A).yaw, pos: b["root.pos"] || (ROOT[id] || ROOT.A).pos }; }
    function q4(id) { const { yaw } = rootOf(id); if (typeof yaw !== "number" || Math.abs(yaw - Math.round(yaw / 90) * 90) > 1e-9) return null; return ((Math.round(yaw / 90) % 4) + 4) % 4; }
    function worldToOwnExact(id, w) {
      const q = q4(id); if (q === null || !Array.isArray(w) || w.length !== 3) return null;
      const pf = w[2], pl = w[0], r = [[pf, pl], [pl, -pf], [-pf, -pl], [-pl, pf]][q], own = [r[0] + 0, r[1] + 0, w[1]];
      const back = ownToWorldDir(id, own);
      return back && back.every((x, i) => Object.is(x + 0, w[i] + 0) || x === w[i]) ? own : null;
    }
    function ownToWorldDir(id, v) { const q = q4(id); if (q === null) return null; const [f, l, u] = v, r = [[f, l], [-l, f], [-f, -l], [l, -f]][q]; return [r[1] + 0, u, r[0] + 0]; }
    function worldPointToOwnExact(id, w) {
      const { pos } = rootOf(id), d = w.map((x, i) => dsub(x, pos[i])), own = worldToOwnExact(id, d);
      if (!own) return null;
      const back = ownToWorldDir(id, own).map((x, i) => dadd(x, pos[i]));
      return back.every((x, i) => x === w[i]) ? own : null;
    }
    // the id of a marker or notify: under its name in extras.ids; on the statement when the name is not enough
    function idOf(x, names, table, o, drop) {
      const n = String(x.name);
      if (x.id === undefined) drop.push("id");
      else if (names.get(n) === 1 && n !== "__proto__") table[n] = x.id;
      else o.id = x.id;
    }
    function markStmt(m) {
      const o = {};
      if (m.kind !== "event") o.kind = m.kind;
      const built = { f: m.f, name: String(m.name), kind: m.kind !== undefined ? m.kind : "event" };
      const raw = {}, drop = [];
      idOf(m, markNames, idMaps.markers, o, drop);
      for (const k of Object.keys(m)) if (k !== "id" && !same(m[k], built[k])) raw[k] = m[k];
      for (const k of Object.keys(built)) if (!(k in m)) drop.push(k);
      if (Object.keys(raw).length) o.raw = raw;
      if (drop.length) o.drop = drop;
      return `mark(${sfmt(m.name)}${Object.keys(o).length ? ", " + jfmt(o) : ""})`;
    }
    function notifyStmt(n) {
      const o = {};
      if (n.track !== "Notifies") o.track = n.track;
      if (n.dur) { const m = ms(n.dur); if (Math.round(m * fps / 1000) === n.dur) o.ms = m; else o.frames = n.dur; }
      if (n.char !== undefined) o.char = n.char;
      if (n.payload !== undefined && !(isObj(n.payload) && !Object.keys(n.payload).length)) o.payload = n.payload;
      const defColor = NOTIFY_COLORS[n.track] || "#f59e0b";
      if (n.color !== defColor) o.color = n.color;
      if (n.class !== "") o.class = n.class;
      const built = { f: n.f, dur: o.frames !== undefined ? o.frames : o.ms !== undefined ? Math.round(o.ms * fps / 1000) : 0, name: n.name, track: o.track !== undefined ? o.track : "Notifies", class: o.class !== undefined ? o.class : "", payload: o.payload !== undefined ? o.payload : {}, color: o.color !== undefined ? o.color : defColor };
      if (o.char !== undefined) built.char = o.char;
      const raw = {}, drop = [];
      built.name = String(n.name);
      idOf(n, noteNames, idMaps.notifies, o, drop);
      for (const k of Object.keys(n)) if (k !== "id" && !same(n[k], built[k])) raw[k] = n[k];
      for (const k of Object.keys(built)) if (!(k in n)) drop.push(k);
      if (Object.keys(raw).length) o.raw = raw;
      if (drop.length) o.drop = drop;
      return `notify(${sfmt(n.name)}${Object.keys(o).length ? ", " + jfmt(o) : ""})`;
    }
    // the moves of one wrestler on one frame
    function movesOf(c, list, lay = false) {          // lay: the keys of a track (c.id is then A.track('name'))
      const out = [];
      const byId = {};
      for (const it of list) byId[it.chId] = it;
      // a named position?
      let pose = null;
      if (poses && !lay && POSE_IDS.every(id => byId[id])) {
        const vals = {};
        for (const id of POSE_IDS) vals[id] = byId[id].k.v;
        const m = poseMatch(vals, poses, rig, c.id);
        if (m) {
          // one arrival ease for the whole pose (else the channels that differ are written)
          const arr = id => { const it = byId[id]; return it.i > 0 ? it.keys[it.i - 1].e : undefined; };
          const lv = id => { const it = byId[id]; return it.i === it.keys.length - 1 ? it.k.e : undefined; };
          const extraKeyFields = id => Object.keys(byId[id].k).some(k => !["f", "v", "e"].includes(k));
          const a0 = arr(POSE_IDS[0]), l0 = lv(POSE_IDS[0]);
          const differs = POSE_IDS.filter(id => !same(arr(id), a0) || !same(lv(id), l0) || extraKeyFields(id));
          if (differs.length <= 6) {
            const o = {};
            if (m.part !== c.id) o.part = m.part;
            if (m.mirror) o.mirror = true;
            if (a0 !== undefined && byId[POSE_IDS[0]].i > 0) o.ease = easeOut(a0);
            if (l0 !== undefined) o.leave = easeOut(l0);
            out.push(`${c.id}.pose(${m.name}${Object.keys(o).length ? ", " + jfmt(o) : ""})`);
            pose = new Set(POSE_IDS.filter(id => !m.diff.includes(id) && !differs.includes(id)));
          }
        }
      }
      const ids = list.map(x => x.chId).sort((a, b) => chanRank(a) - chanRank(b));
      const holds = new Map();                 // the holds, grouped by their options, go last in one hold(...)
      for (const chId of ids) {
        if (pose && pose.has(chId)) continue;
        const st = moveStmt(c, byId[chId], lay);
        if (st.hold) { const k = st.opt; if (!holds.has(k)) holds.set(k, []); holds.get(k).push(st.ref); }
        else out.push(st.text);
      }
      for (const [k, refs] of holds) out.push(`${c.id}.hold(${refs.join(", ")}${k ? ", " + k : ""})`);
      return out;
    }
    function easeOut(e) { return easeName(e); }
    function moveStmt(c, it, lay = false) {
      const { chId, k, i, keys } = it;
      const o = {};
      if (i > 0 && keys[i - 1].e !== undefined) o.ease = easeOut(keys[i - 1].e);
      if (i === keys.length - 1 && k.e !== undefined) o.leave = easeOut(k.e);
      const raw = {};
      for (const f of Object.keys(k)) if (!["f", "v", "e"].includes(f)) raw[f] = k[f];
      if (Object.keys(raw).length) o.raw = raw;
      const optS = Object.keys(o).length ? ", " + jfmt(o) : "";
      const optOnly = Object.keys(o).length ? jfmt(o) : "";
      const [subject, method] = lay && chId === "track.weight" ? [c.id, "weight"] : subjectOf(c.id, chId);
      const prev = i > 0 ? keys[i - 1].v : undefined;
      const T = text => ({ text });
      // a hold: the same value as the key before (the value the channel has)
      if (i > 0 && same(prev, k.v) && sameNum(prev, k.v)) {
        const ref = holdRef(chId);
        if (ref && !o.raw) return { hold: true, ref, opt: optOnly };
        return T(`${subject}.${method}(${optOnly})`);
      }
      if (opts.relative && i > 0 && typeof k.v === typeof prev && Array.isArray(k.v) === Array.isArray(prev) && (!Array.isArray(k.v) || k.v.length === prev.length) && typeOf(chId) !== "enum") {
        const d = vsub(k.v, prev), back = vadd(prev, d);
        if (sameNum(back, k.v) && (lay || withinLimits(chId, k.v))) {
          const dv = typeOf(chId) === "pos" ? fromEditor(d) : d;
          return T(`${subject}.${relOf(method)}(${vfmt(dv)}${optS})`);
        }
      }
      const vv = typeOf(chId) === "pos" ? fromEditor(k.v) : k.v;
      if (typeof k.v !== "number" && !Array.isArray(k.v)) return T(`${subject}.${method}(${jfmt(k.v)}${optS})`);
      return T(`${subject}.${method}(${vfmt(vv)}${optS})`);
    }
    function holdRef(chId) { if (!CH_WRITE[chId]) return null; const [e, m] = CH_WRITE[chId]; return `${e}.${m}`; }
    function subjectOf(id, chId) {
      if (CH_WRITE[chId]) { const [e, m] = CH_WRITE[chId]; return [`${id}.${e}`, m]; }
      let m = chId.match(/^fk\.(.+)\.(rot|pos)$/);
      if (m && /^[A-Za-z_$][\w$]*$/.test(m[1])) return [`${id}.fk.${m[1]}`, m[2]];
      m = chId.match(/^ikfk\.([A-Za-z_$][\w$]*)$/);
      if (m) return [`${id}.ikfk.${m[1]}`, "blend"];
      return [`${id}.ch(${sfmt(chId)})`, "set"];
    }
    function emitGroup(parts) {
      if (!parts.length) return;
      let cur = parts[0];
      const lines = [];
      for (const pt of parts.slice(1)) {
        if (cur.length + 3 + pt.length > 110) { lines.push(cur); cur = "  + " + pt; } else cur += " + " + pt;
      }
      lines.push(cur);
      for (const l of lines) line(l);
    }
    // the tracks and driver groups that stay data (the others are statements), ids and solved offsets
    const isPerm = (order, n) => order.length === n && order.some((x, i) => x !== i);
    const ord = {};
    // extras holds the data ones first; `made` are the places of those the statements make
    const placed = (n, made) => { const data = [...Array(n).keys()].filter(i => !made.includes(i)), created = data.concat(made); return { data, perm: created.some((x, i) => x !== i) ? [...Array(n).keys()].map(k => created.indexOf(k)) : null }; };
    const pt = placed(pTracks.length, layers.map(x => x.index));
    if (pt.data.length) ex.tracks = pt.data.map(i => pTracks[i]);
    if (pt.perm) ord.tracks = pt.perm;
    if (p.drivers !== undefined) {
      const pg = placed(pGroups.length, groups.map(x => x.index));
      if (!groups.length) { if (!same(p.drivers, { groups: [] })) ex.drivers = p.drivers; }
      else {
        if (pg.data.length || Object.keys(p.drivers).some(k => k !== "groups")) ex.drivers = { ...p.drivers, groups: pg.data.map(i => pGroups[i]) };
        if (pg.perm) ord.groups = pg.perm;
      }
    }
    if (p.app !== "MotionEditor") ex.app = p.app;
    if (p.version !== 2) ex.version = p.version;
    const ids = {};
    const filled = o => (isObj(o) ? Object.keys(o).some(k => filled(o[k])) : o !== undefined);
    for (const k of Object.keys(idMaps)) if (filled(idMaps[k])) { const prune = o => (isObj(o) ? Object.fromEntries(Object.entries(o).filter(([, v]) => filled(v)).map(([n, v]) => [n, prune(v)])) : o); ids[k] = prune(idMaps[k]); }
    if (Object.keys(ids).length) ex.ids = ids;
    if (contactOrder.length) ex.contacts = contactOrder.map(i => exContacts[i]);
    if (M && M.calls.length) ex.rigs = M.rigs;       // the body measures the calls were checked with
    // the order of the contacts among those the statements make (the others go back to their places, see unsupported)
    const madeOrder = contactOrder.slice().sort((a, b) => a - b).map(orig => contactOrder.indexOf(orig));
    if (madeOrder.some((x, i) => x !== i)) ord.contacts = madeOrder;
    if (isPerm(markerOrder, (p.markers || []).length)) ord.markers = invPerm(markerOrder);
    if (isPerm(notifyOrder, (p.notifies || []).length)) ord.notifies = invPerm(notifyOrder);
    if (Object.keys(ord).length) ex.order = ord;
    const std = new Set(["app", "version", "name", "take", "fps", "length", "chars", "contacts", "markers", "tracks", "notifies", "drivers"]);
    if (knownKind(p.limits)) std.add("limits");
    const top = {};
    for (const k of Object.keys(p)) if (!std.has(k)) top[k] = p[k];
    if (Object.keys(top).length) ex.top = top;
    const dropTop = ["tracks", "notifies", "drivers", "markers", "contacts", "take"].filter(k => !(k in p));
    if (dropTop.length) ex.drop = dropTop;
    if (rawContacts.length) ex.unsupported = rawContacts.map(i => ({ at: i, contact: contacts[i] }));
    if (Object.keys(ex).length) {
      line("");
      line("// ---- data the statements above do not show (ids, solved grip offsets, settings); keep it to keep the clip exact");
      line("extras({");
      // fields of the project that the editor does not know (extras.top) go last, on one line
      const rank = k => { const i = ["chars", "base", "rigs", "ids", "contacts", "order", "tracks", "drivers", "app", "version", "drop", "unsupported"].indexOf(k); return k === "top" ? 99 : i < 0 ? 50 : i; };
      for (const [k, v] of Object.entries(ex).sort((a, b) => rank(a[0]) - rank(b[0]))) {
        if (Array.isArray(v) && v.length > 1) { line(`  ${k}: [`); for (const x of v) line(`    ${jfmt(x)},`); line("  ],"); }
        else if (isObj(v) && Object.keys(v).length > 1 && k !== "top") { line(`  ${k}: {`); for (const [kk, vv] of Object.entries(v)) line(`    ${/^[A-Za-z_$][\w$]*$/.test(kk) ? kk : sfmt(kk)}: ${jfmt(vv)},`); line("  },"); }
        else line(`  ${k}: ${jfmt(v)},`);
      }
      line("})");
    }
    // the text and its blocks (the line of defaults() is there only when it says something)
    const version = () => { const gone = M && L[M.defIdx] === null ? M.defIdx + 1 : 0, ln = n => (gone && n > gone ? n - 1 : n); return { text: L.filter(x => x !== null).join("\n") + "\n", blocks: blocks.map(b => ({ ...b, line: ln(b.line), endLine: ln(b.endLine) })) }; };
    if (!M || !M.calls.length) return { versions: [version()] };
    // the calls once more: with the standards gathered in defaults(), and (should that not compile to the clip) as they
    // were checked, every call with its own options
    const write = std => { for (const [li, calls] of M.callLines) L[li] = calls.map(c => renderCall(c, std, fps)).join(" + "); L[M.defIdx] = defaultsLine(std); return version(); };
    const checked = write(stdNow(null)), gathered = write(hoistStandards(M.calls, stdNow(null), fps));
    return { versions: gathered.text === checked.text ? [checked] : [gathered, checked] };
  }
  const invPerm = order => { const inv = []; order.forEach((orig, created) => { inv[orig] = created; }); return inv; };
  const CH_RANK = ["root.pos", "root.yaw", "pelvis.pos", "pelvis.rot", "torso.rot", "head.rot", "hand_l.pos", "hand_l.swivel", "hand_l.shrug", "hand_l.wrist", "hand_r.pos", "hand_r.swivel", "hand_r.shrug", "hand_r.wrist",
    "foot_l.pos", "foot_l.yaw", "foot_l.roll", "foot_l.swivel", "foot_r.pos", "foot_r.yaw", "foot_r.roll", "foot_r.swivel"];
  const chanRank = id => { const i = CH_RANK.indexOf(id); return i >= 0 ? i : 100 + (id < "" ? 0 : 1); };

  // ================================================================== canonical form and differences
  function canon(v) {
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    if (isObj(v)) return "{" + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
    if (typeof v === "number") return Object.is(v, -0) ? "0" : JSON.stringify(v);
    return JSON.stringify(v === undefined ? null : v);
  }
  function diff(a, b, path = "", out = [], max = 20) {
    if (out.length >= max) return out;
    if (canon(a) === canon(b)) return out;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) out.push(`${path}: length ${a.length} != ${b.length}`);
      for (let i = 0; i < Math.min(a.length, b.length); i++) diff(a[i], b[i], `${path}[${i}]`, out, max);
      return out;
    }
    if (isObj(a) && isObj(b)) {
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (!(k in a)) out.push(`${path}.${k}: only in the second`);
        else if (!(k in b)) out.push(`${path}.${k}: only in the first`);
        else diff(a[k], b[k], `${path}.${k}`, out, max);
      }
      return out;
    }
    out.push(`${path}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
    return out;
  }

  // ================================================================== plausibility checks
  const knownKind = k => typeof k === "string" && Object.prototype.hasOwnProperty.call(LIMITS.kinds, k);
  /** The limits of a kind of clip, { speed, accel } in cm/s and cm/s² per part; those of "general" for any other name. */
  const kindLimits = kind => { const k = LIMITS.kinds[knownKind(kind) ? kind : "general"]; return { speed: k.speed, accel: k.accel }; };
  /** The largest fall of a pelvis target during the clip: { char, cm, part (of the rest pelvis height), f }. */
  function pelvisDrop(project, opts = {}) {
    let best = { char: null, cm: 0, part: 0, f: 0 };
    for (const c of (project && project.chars) || []) {
      const ch = c.channels && c.channels["pelvis.pos"];
      if (!ch || !ch.keys || ch.keys.length < 2) continue;
      const rest = ({ ...RIG, ...((opts.rigs || {})[c.id] || {}) }).restPelvis[1];
      if (!(rest > 0)) continue;
      let top = -Infinity;
      for (let f = Math.ceil(ch.keys[0].f); f <= ch.keys[ch.keys.length - 1].f; f++) {
        const y = evalChannel(ch, null, f, "vec3")[1];
        if (y > top) top = y;
        else if ((top - y) / rest > best.part) best = { char: c.id, cm: top - y, part: (top - y) / rest, f };
      }
    }
    return best;
  }
  /**
   * The kind of clip whose limits apply, { kind, from, drop }. In this order: opts.kind ("option"); the script's
   * limits('...') in the map from compile() ("script"); the project's `limits` ("project"); else it follows from the
   * motion ("motion"): "throw" when a pelvis target comes down by LIMITS.drop of the rest pelvis height or more (a
   * throw, a lift and return, a takedown, a drop to the mat), else "general".
   */
  function limitKind(project, map, opts = {}) {
    if (opts.kind !== undefined && opts.kind !== null && opts.kind !== "auto") {
      if (!knownKind(opts.kind)) throw new Error(`plausibility: unknown kind ${JSON.stringify(opts.kind)} (the kinds are ${Object.keys(LIMITS.kinds).join(", ")}).`);
      return { kind: opts.kind, from: "option" };
    }
    let said = null;
    for (const m of map || []) if (m.kind === "limits" && knownKind(m.name)) said = m.name;
    if (said) return { kind: said, from: "script" };
    if (project && knownKind(project.limits)) return { kind: project.limits, from: "project" };
    const drop = pelvisDrop(project, opts);
    return { kind: drop.part >= LIMITS.drop ? "throw" : "general", from: "motion", drop };
  }
  /**
   * The peaks of one position target, { char, ch, part, v, vf, a, af, ms }: v is the largest speed from one frame to the
   * next (cm/s, at frame vf), a the largest acceleration over LIMITS.accelMs before and after a frame (cm/s², at
   * frame af; ms is that time in whole frames, at least one). Frames on which a contact holds the part are left out.
   */
  function peakOf(project, c, chId) {
    const ch = c.channels && c.channels[chId];
    if (!ch || !ch.keys || ch.keys.length < 2) return null;
    const eff = chId.split(".")[0], fps = project.fps || 60, dt = 1 / fps, w = Math.max(1, Math.round(LIMITS.accelMs * fps / 1000));
    const holds = (project.contacts || []).filter(k => k.char === c.id && k.eff === eff && k.enabled !== false);
    const f0 = Math.ceil(ch.keys[0].f), f1 = Math.floor(ch.keys[ch.keys.length - 1].f), P = [], H = [];
    for (let f = f0; f <= f1; f++) { P.push(evalChannel(ch, null, f, "vec3")); H.push(holds.some(k => f >= k.start - (k.blendIn || 0) && f <= k.end + (k.blendOut || 0))); }
    const r = { char: c.id, ch: chId, part: eff.replace(/_[lr]$/, ""), v: 0, vf: f0, a: 0, af: f0, ms: w * 1000 / fps };
    for (let i = 0, free = 0; i < P.length; i++) {
      free = H[i] ? 0 : free + 1;                     // the frames without a hold that end at i
      if (free >= 2) { const a = P[i - 1], b = P[i], v = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / dt; if (v > r.v) { r.v = v; r.vf = f0 + i - 1; } }
      if (free >= 2 * w + 1) { const a = P[i - 2 * w], m = P[i - w], b = P[i], acc = Math.hypot(b[0] - 2 * m[0] + a[0], b[1] - 2 * m[1] + a[1], b[2] - 2 * m[2] + a[2]) / (w * dt * w * dt); if (acc > r.a) { r.a = acc; r.af = f0 + i - w; } }
    }
    return r;
  }
  const POS_TARGETS = ["pelvis.pos", "hand_l.pos", "hand_r.pos", "foot_l.pos", "foot_r.pos", "root.pos"];
  /** The peaks of every position target of a project (see peakOf). */
  function kinematics(project) {
    const out = [];
    for (const c of (project && project.chars) || []) for (const chId of POS_TARGETS) { const r = peakOf(project, c, chId); if (r) out.push(r); }
    return out;
  }
  /**
   * Speed and acceleration of the targets the solver follows (hands, feet, pelvis, root), in the wrestler's own
   * frame, against the limits of the clip's kind (LIMITS.kinds; see limitKind). A hand held by a grip is left out
   * while the grip is on. Each finding names its limit and the kind, and the key that ends the segment, so it can be
   * shown on the line that wrote it (map from compile()). opts: { rigs, kind }. The result also carries .kind and
   * .kindFrom; plausibility.kindOf, .limitsOf, .peaks and .drop are the helpers above.
   */
  function plausibility(project, map, opts = {}) {
    const out = [], K = limitKind(project, map, opts), lim = kindLimits(K.kind);
    const why = `${K.kind} limits` + (K.from === "motion" && K.kind === "throw" ? `: ${K.drop.char}'s hips come down ${K.drop.cm.toFixed(0)} cm` : "");
    for (const c of project.chars || []) {
      for (const chId of POS_TARGETS) {
        const ch = c.channels && c.channels[chId];
        if (!ch || !ch.keys || ch.keys.length < 2) continue;
        const part = chId.split(".")[0].replace(/_[lr]$/, ""), vmax = lim.speed[part], amax = lim.accel[part];
        const held = f => (project.contacts || []).some(k => k.char === c.id && k.eff === chId.split(".")[0] && k.enabled !== false && f >= k.start - (k.blendIn || 0) && f <= k.end + (k.blendOut || 0));
        const pk = peakOf(project, c, chId);
        const keyAfter = f => { const k = ch.keys.find(x => x.f > f) || ch.keys[ch.keys.length - 1]; return k.f; };
        // reach: a hand or foot target farther from the pelvis than the limb and its root offset can reach (a sound
        // bound: the editor's validation measures the exact reach from the solved shoulder or hip)
        if (part === "hand" || part === "foot") {
          const rig = { ...RIG, ...((opts.rigs || {})[c.id] || {}) }, rp = fromEditor(rig.restPelvis);
          const root = fromEditor(part === "hand" ? rig.shoulder : rig.hip), lever = Math.hypot(root[0] - rp[0], root[1] - rp[1], root[2] - rp[2]) + (part === "hand" ? rig.arm : rig.leg);
          const pel = c.channels["pelvis.pos"];
          let worst = null;
          for (const k of ch.keys) {
            if (held(k.f)) continue;
            const po = fromEditor(evalChannel(pel, [0, 0, 0], k.f, "vec3")), t = fromEditor(k.v);
            const d = Math.hypot(t[0] - po[0] - rp[0], t[1] - po[1] - rp[1], t[2] - po[2] - rp[2]) - lever;
            if (d > 2 && (!worst || d > worst.d)) worst = { d, f: k.f };
          }
          if (worst) out.push({ char: c.id, ch: chId, f: worst.f, keyF: worst.f, type: "reach", msg: `${c.id}.${chId.split(".")[0]} is ${worst.d.toFixed(0)} cm beyond the reach of the ${part === "hand" ? "arm" : "leg"} on frame ${worst.f}.` });
        }
        if (pk.v > vmax * 1.0001) out.push({ char: c.id, ch: chId, f: pk.vf, keyF: keyAfter(pk.vf), type: "speed", value: pk.v, limit: vmax, kind: K.kind, msg: `${c.id}.${chId.split(".")[0]} moves at ${(pk.v / 100).toFixed(1)} m/s around frame ${pk.vf}, above the ${part} speed limit of ${(vmax / 100).toFixed(1)} m/s (${why}).` });
        if (pk.a > amax) out.push({ char: c.id, ch: chId, f: pk.af, keyF: keyAfter(pk.af), type: "accel", value: pk.a, limit: amax, kind: K.kind, msg: `${c.id}.${chId.split(".")[0]} accelerates at ${(pk.a / 100).toFixed(0)} m/s² around frame ${pk.af}, above the ${part} acceleration limit of ${(amax / 100).toFixed(0)} m/s² over ${Math.round(pk.ms)} ms (${why}).` });
      }
    }
    const res = map ? out.map(x => ({ ...x, src: lineOfKey(map, x.char, x.ch, x.keyF) })) : out;
    res.kind = K.kind; res.kindFrom = K.from;
    return res;
  }
  Object.assign(plausibility, { kindOf: limitKind, limitsOf: kindLimits, peaks: kinematics, drop: pelvisDrop });
  function lineOfKey(map, char, chId, f) {
    let best = null;
    for (const m of map) if (m.kind === "key" && m.char === char && m.ch === chId && m.f >= f && (!best || m.f < best.f)) best = m;
    return best ? best.src : null;
  }
  /**
   * The statement behind a problem of the editor's validation ({ char, type, eff, start, end, peak, msg }): the key
   * of a channel of that part that ends the segment of the peak frame, else the contact of that part, else the
   * block of that frame.
   */
  function sourceOfProblem(map, blocks, pr) {
    const f = pr.peak !== undefined ? pr.peak : pr.start, eff = String(pr.eff || "");
    const part = eff.replace(/^lowerarm_/, "hand_").replace(/^upperarm_/, "hand_").replace(/^calf_/, "foot_").replace(/^thigh_/, "foot_").replace(/^knee_/, "foot_").replace(/^elbow_/, "hand_");
    if (pr.type === "contact") {
      let best = null;
      for (const m of map) if (m.kind === "contact" && m.char === pr.char && (m.eff === eff || m.eff === part) && m.f <= f + 1 && (!best || m.f > best.f)) best = m;
      if (best) return best.src;
    }
    let best = null;
    for (const m of map) if (m.kind === "key" && m.char === pr.char && m.ch.startsWith(part + ".") && m.f >= f && (!best || m.f < best.f)) best = m;
    if (!best) for (const m of map) if (m.kind === "key" && m.char === pr.char && m.f >= f && (!best || m.f < best.f)) best = m;
    if (best) return best.src;
    const b = [...blocks].reverse().find(x => x.f <= f) || blocks[0];
    return b ? { line: b.line, col: 1, endLine: b.line, endCol: 200 } : null;
  }

  // ================================================================== editor support: completion, signature help, hover
  // The chain of names before an offset: [{ v, k }] where k is "name" or "call" (a call's parentheses).
  function chainBefore(toks, idx) {
    const out = [];
    let i = idx;
    for (;;) {
      const t = toks[i];
      if (!t) break;
      if (t.t === "id") { out.unshift({ k: "name", v: t.v, s: t.s, e: t.e }); i--; }
      else if (t.t === "p" && t.v === ")") {
        let d = 0, j = i;
        for (; j >= 0; j--) { const u = toks[j]; if (u.t === "p" && u.v === ")") d++; else if (u.t === "p" && u.v === "(") { d--; if (d === 0) break; } }
        out.unshift({ k: "call", s: toks[j] ? toks[j].s : 0, e: t.e, from: j, to: i }); i = j - 1;
      } else break;
      const dot = toks[i];
      if (dot && dot.t === "p" && dot.v === ".") { i--; continue; }
      if (out.length && out[0].k === "call") continue;
      break;
    }
    return out;
  }
  // What a chain of names resolves to: { kind, ... } for completion and hover.
  function resolveChain(chain) {
    if (!chain.length) return { kind: "start" };
    const [h, ...rest] = chain;
    if (h.k !== "name") return { kind: "unknown" };
    const id = WRESTLER_ALIAS[h.v];
    if (!id) {
      const g = GLOBAL_ALIAS[h.v] || h.v;
      if (GLOBALS[g] && rest.length <= 1) return { kind: "global", name: g, def: GLOBALS[g] };
      if (POSITIONS.includes(h.v)) return rest.length ? { kind: "positionPart", name: h.v } : { kind: "constant", name: h.v };
      if (h.v === "Mat") return { kind: "constant", name: "Mat" };
      return { kind: "unknown" };
    }
    if (!rest.length) return { kind: "wrestler", id };
    const s1 = rest[0];
    if (s1.k !== "name") return { kind: "unknown" };
    // what follows A.track('name') or A.driver('name'): the track's own moves and the wrestler's parts, or the group's statements
    if ((s1.v === "track" || s1.v === "driver") && rest[1] && rest[1].k === "call") {
      const r2 = rest.slice(2);
      if (!r2.length) return { kind: s1.v === "track" ? "layer" : "group", id };
      const m = r2[0];
      if (m.k !== "name") return { kind: "unknown" };
      if (s1.v === "driver") return ownKey(DMETHODS, m.v) && r2.length <= 2 ? { kind: "dmethod", id, name: m.v, def: DMETHODS[m.v] } : { kind: "unknown" };
      if (ownKey(TMETHODS, m.v)) return r2.length <= 2 ? { kind: "tmethod", id, name: m.v, def: TMETHODS[m.v] } : { kind: "unknown" };
      const r = resolveChain([h, ...r2]);
      return r.kind === "wmethod" ? { kind: "unknown" } : { ...r, layer: true };
    }
    if (WMETHODS[s1.v]) return { kind: "wmethod", id, name: s1.v, def: WMETHODS[s1.v] };
    if (s1.v === "fk") { if (rest.length === 1) return { kind: "fk", id }; if (rest.length === 2) return { kind: "fkbone", id, bone: rest[1].v }; const m = rest[2]; return m && METHODS[m.v] ? { kind: "method", id, eff: "fk", name: m.v, def: METHODS[m.v] } : { kind: "unknown" }; }
    if (s1.v === "ikfk") { if (rest.length === 1) return { kind: "ikfk", id }; if (rest.length === 2) return { kind: "ikfklimb", id, limb: rest[1].v }; const m = rest[2]; return m && METHODS[m.v] ? { kind: "method", id, eff: "ikfk", name: m.v, def: METHODS[m.v] } : { kind: "unknown" }; }
    const effName = EFF_ALIAS[s1.v];
    if (!effName) return { kind: "target", id, joint: JOINT_ALIAS[s1.v] || s1.v };
    if (rest.length === 1) return { kind: "effector", id, eff: effName };
    const m = rest[1];
    if (m.k === "name" && EFFECTORS[effName].methods[m.v]) return { kind: "method", id, eff: effName, name: m.v, def: METHODS[m.v] };
    return { kind: "unknown" };
  }
  const sigLabel = (name, def) => {
    const params = def.params || [], objParam = params.length && params[params.length - 1].type === "object";
    const ps = params.filter((p, i) => !(objParam && i === params.length - 1 && (def.options || []).length)).map(p => p.name + (p.unit && p.unit !== p.name ? ` ${p.unit}` : "") + (p.optional ? "?" : "") + (def.variadic && p === params[params.length - 1] ? ", …" : ""));
    if ((def.options || []).length) ps.push("{ " + def.options.slice(0, 6).join(", ") + (def.options.length > 6 ? ", …" : "") + " }");
    return `${name}(${ps.join(", ")})`;
  };
  const stdText = def => {
    const keys = def.std ? (Array.isArray(def.std) ? def.std : [def.std]) : [];
    return keys.map(k => `${k} = ${STD[k][0]} ${STD[k][1]}`).join(", ");
  };
  function itemsFor(res, ctx) {
    const items = [];
    const add = (label, kind, detail, doc, insert) => items.push({ label, kind, detail, doc, insert: insert || label });
    switch (res.kind) {
      case "wrestler":
        for (const [n, d] of Object.entries(EFFECTORS)) add(n, "effector", `${res.id}.${n}`, d.doc);
        add("fk", "effector", `${res.id}.fk.<bone>`, "FK offsets of any bone: rot(pitch, yaw, roll) and pos(x, y, z).");
        add("ikfk", "effector", `${res.id}.ikfk.<limb>`, "The IK/FK blend of a limb: arm_l, arm_r, leg_l, leg_r.");
        add("ch", "effector", `${res.id}.ch('<channel id>')`, "Any channel by its id: set(value), setBy(delta).", "ch('')");
        for (const [n, d] of Object.entries(WMETHODS)) add(n, "method", sigLabel(n, d), d.doc + (d.std ? ` Standard: ${stdText(d)}.` : ""), n + "(");
        break;
      case "effector":
        for (const n of Object.keys(EFFECTORS[res.eff].methods)) { const d = METHODS[n]; if (res.layer && d.kind !== "set" && d.kind !== "add") continue; add(n, "method", sigLabel(n, d), d.doc + (d.std ? ` Standard: ${stdText(d)}.` : ""), n + "("); }
        break;
      case "layer":                              // after A.track('name').
        for (const [n, d] of Object.entries(TMETHODS)) add(n, "method", sigLabel(n, d), d.doc, n + "(");
        for (const [n, d] of Object.entries(EFFECTORS)) if (Object.keys(d.methods).some(m => METHODS[m].kind === "set" || METHODS[m].kind === "add")) add(n, "effector", `track: ${n}`, d.doc);
        add("fk", "effector", "track: fk.<bone>", "FK offsets of any bone: rot(pitch, yaw, roll) and pos(x, y, z).");
        add("ikfk", "effector", "track: ikfk.<limb>", "The IK/FK blend of a limb: arm_l, arm_r, leg_l, leg_r.");
        add("ch", "effector", "track: ch('<channel id>')", "Any channel by its id: set(value), setBy(delta).", "ch('')");
        break;
      case "group":                              // after A.driver('name').
        for (const [n, d] of Object.entries(DMETHODS)) add(n, "method", sigLabel(n, d), d.doc, n + "(");
        break;
      case "fk": for (const b of ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "hand_l", "hand_r", "thigh_l", "thigh_r", "calf_l", "calf_r", "foot_l", "foot_r", "ball_l", "ball_r"]) add(b, "effector", `fk.${b}`, `FK offsets of the bone ${b}.`); break;
      case "fkbone": for (const n of ["rot", "rotBy", "pos", "posBy"]) add(n, "method", sigLabel(n, METHODS[n]), METHODS[n].doc, n + "("); break;
      case "ikfk": for (const l of ["arm_l", "arm_r", "leg_l", "leg_r"]) add(l, "effector", `ikfk.${l}`, `The IK/FK blend of ${l}.`); break;
      case "ikfklimb": for (const n of ["blend", "blendBy"]) add(n, "method", sigLabel(n, METHODS[n]), METHODS[n].doc, n + "("); break;
      case "targets":
        for (const w of ["B", "A"]) for (const j of Object.keys(JOINTS)) add(`${w}.${j}`, "value", "grip target", JOINT_DOC(j));
        add("Mat", "value", "mat pin", CONSTANTS.Mat);
        break;
      case "joints": for (const j of Object.keys(JOINTS)) add(j, "value", "grip target", JOINT_DOC(j)); break;
      case "positions": for (const n of POSITIONS) add(n, "value", "position", POSITION_DOC[n]); break;
      case "eases": for (const n of Object.keys(EASES)) add(`'${n}'`, "value", "ease", n === "linear" ? "Even speed (no timing on the key)." : n === "hold" ? "Hold the value, then jump (step)." : `Cubic Bézier ${JSON.stringify(EASES[n])}.`); break;
      case "values": for (const v of ctx.values) add(`'${v}'`, "value", "value", ""); break;
      case "options": for (const n of ctx.options) { const d = OPTIONS[n] || { doc: STD[n] ? `${STD[n][2]} Standard: ${STD[n][0]} ${STD[n][1]}.` : "" }; add(n, "option", d.unit ? `${n}: ${d.unit}` : n, (d.doc || "") + (d.std ? ` Standard: ${STD[d.std][0]} ${STD[d.std][1]}.` : d.def !== undefined ? ` Default: ${d.def}.` : ""), n + ": "); } break;
      case "start":
        add("A", "object", "wrestler A", CONSTANTS.A, "A."); add("B", "object", "wrestler B", CONSTANTS.B, "B.");
        for (const [n, d] of Object.entries(GLOBALS)) add(n, "function", sigLabel(n, d), d.doc, n + "(");
        for (const v of ctx.vars || []) add(v, "value", "variable", "A value defined with let.");
        add("let", "keyword", "let name = value", "Define a value to use in the script.", "let ");
        break;
    }
    return items;
  }
  // The innermost open call around an offset: { callTok index, argIndex, inObject, objKeyPos, key }
  function callContext(toks, idx) {
    let depth = 0, arg = 0, objDepth = 0, inObj = false, objKey = null, afterColon = false, objOpen = -1;
    for (let i = idx; i >= 0; i--) {
      const t = toks[i];
      if (t.t === "nl" && depth === 0 && objDepth === 0) {
        // a statement may continue over lines only inside brackets
      }
      if (t.t !== "p") continue;
      if (t.v === ")" || t.v === "]") depth++;
      else if (t.v === "}") depth++;
      else if (t.v === "(" || t.v === "[" || t.v === "{") {
        if (depth > 0) { depth--; continue; }
        if (t.v === "{") { if (!inObj) { inObj = true; objOpen = i; } continue; }
        if (t.v === "[") { if (!inObj) return null; continue; }
        if (t.v === "(") {
          // count the arguments between ( and idx at depth 0
          let a = 0, d = 0;
          for (let j = i + 1; j <= idx; j++) { const u = toks[j]; if (u.t !== "p") continue; if ("([{".includes(u.v)) d++; else if (")]}".includes(u.v)) d--; else if (u.v === "," && d === 0) a++; }
          return { open: i, arg: a, inObj, objOpen };
        }
      } else if (t.v === "," && depth === 0 && !inObj) { /* counted above */ }
    }
    return null;
  }
  function tokIndexAt(toks, off) { let i = 0; while (i < toks.length && toks[i].e <= off && toks[i].t !== "eof") i++; return i; }
  function complete(src, off) {
    const toks = tokenize(src).filter(t => t.t !== "comment");
    let i = tokIndexAt(toks, off);           // first token ending after off
    let word = "", from = off;
    const t = toks[i];
    if (t && t.t === "id" && t.s < off && off <= t.e) { word = src.slice(t.s, off); from = t.s; i--; }
    else if (toks[i - 1] && toks[i - 1].t === "id" && toks[i - 1].e === off) { word = toks[i - 1].v; from = toks[i - 1].s; i -= 2; }
    else i--;
    // inside a string: no completion
    const inStr = tokenize(src).find(x => x.t === "str" && x.s < off && off < x.e);
    if (inStr) return { from: off, to: off, items: [] };
    const prev = toks[i];
    const vars = []; for (let j = 0; j < toks.length - 3; j++) if (toks[j].t === "id" && /^(let|const|var)$/.test(toks[j].v) && toks[j + 1].t === "id") vars.push(toks[j + 1].v);
    let res, ctx = { vars };
    if (prev && prev.t === "p" && prev.v === ".") {
      const chain = chainBefore(toks, i - 1);
      res = resolveChain(chain);
      const cc = callContext(toks, i - 1);
      if (res.kind === "wrestler" && cc) { const callee = resolveCallee(toks, cc.open); if (callee && callee.def && (callee.def.params || [])[cc.arg] && /target|facing/.test(callee.def.params[cc.arg].type)) res = { kind: "joints" }; }
      if (res.kind === "unknown" && cc && chain.length === 1) {
        const callee = resolveCallee(toks, cc.open), e = EFF_ALIAS[chain[0].v];
        if (callee && callee.name === "hold" && e) {
          const items = Object.entries(EFFECTORS[e].methods).filter(([m, ch]) => typeof ch === "string" && ch.includes(".") && METHODS[m].kind === "set").map(([m, ch]) => ({ label: m, kind: "method", detail: ch, doc: `Hold ${ch}.`, insert: m }));
          return { from, to: off, items: items.filter(x => x.label.toLowerCase().startsWith(word.toLowerCase())) };
        }
      }
      if (res.kind === "positionPart") { res = { kind: "values", }; ctx.values = ["A", "B"]; return { from, to: off, items: [{ label: "A", kind: "value", detail: "part", doc: "A's part of the position.", insert: "A" }, { label: "B", kind: "value", detail: "part", doc: "B's part of the position.", insert: "B" }].filter(x => x.label.toLowerCase().startsWith(word.toLowerCase())) }; }
    } else {
      const cc = callContext(toks, i);
      if (cc) {
        const callee = resolveCallee(toks, cc.open);
        if (cc.inObj && callee && callee.def) {
          // key or value position inside { }
          const lastSig = (() => { for (let j = i; j > cc.objOpen; j--) { const u = toks[j]; if (u.t === "p" && (u.v === "," || u.v === "{")) return "key"; if (u.t === "p" && u.v === ":") { const k = toks[j - 1]; return { key: k && k.v }; } } return "key"; })();
          if (lastSig === "key") res = { kind: "options" }, ctx.options = callee.def.options || [];
          else if (lastSig && lastSig.key) {
            const od = OPTIONS[lastSig.key];
            if (od && od.type === "ease") res = { kind: "eases" };
            else if (od && od.values) { res = { kind: "values" }; ctx.values = od.values; }
            else if (od && od.type === "position") res = { kind: "positions" };
            else res = { kind: "none" };
          }
        } else if (callee && callee.def) {
          const p = (callee.def.params || [])[cc.arg];
          const pv = p || (callee.def.variadic ? callee.def.params[callee.def.params.length - 1] : null);
          if (pv && pv.type === "channels") {
            const all = [];
            for (const [n, d] of Object.entries(EFFECTORS)) for (const [m, ch] of Object.entries(d.methods)) if (typeof ch === "string" && ch.includes(".") && METHODS[m].kind === "set") all.push({ label: `${n}.${m}`, kind: "value", detail: ch, doc: `Hold ${ch}.`, insert: `${n}.${m}` });
            return { from, to: off, items: all.filter(x => x.label.toLowerCase().startsWith(word.toLowerCase())) };
          }
          if (p && p.type === "position") res = { kind: "positions" };
          else if (p && p.type === "target") res = { kind: "targets" };
          else if (p && p.type === "facing") { res = { kind: "values" }; ctx.values = []; return { from, to: off, items: [{ label: "B", kind: "value", detail: "the opponent", doc: "Face the opponent.", insert: "B" }, { label: "A", kind: "value", detail: "the opponent", doc: "Face the opponent.", insert: "A" }].filter(x => x.label.startsWith(word)) }; }
          else if (p && p.type === "level") { res = { kind: "values" }; ctx.values = ["high", "mid", "low"]; }
          else if (p && p.type === "side") { res = { kind: "values" }; ctx.values = ["left", "right"]; }
          else if (p && p.type === "channelId") { res = { kind: "values" }; ctx.values = Object.keys(CONTROLS).concat(["fk.spine_01.rot", "fk.spine_02.rot", "fk.spine_03.rot", "fk.neck_01.rot"]); }
          else if (p && p.type === "component") { res = { kind: "values" }; ctx.values = [...COMPONENTS.pos, ...COMPONENTS.rot, ...COMPONENTS.vec]; }
          else if (!p && (callee.def.options || []).length) { res = { kind: "none" }; }
          else res = { kind: "none" };
        } else res = { kind: "none" };
      } else {
        const atStart = !prev || prev.t === "nl" || (prev.t === "p" && (prev.v === ";" || prev.v === "+"));
        res = atStart ? { kind: "start" } : { kind: "none" };
      }
    }
    const all = itemsFor(res, ctx);
    const w = word.toLowerCase();
    const items = all.filter(x => x.label.toLowerCase().replace(/^'/, "").startsWith(w.replace(/^'/, ""))).concat(w ? all.filter(x => !x.label.toLowerCase().startsWith(w) && x.label.toLowerCase().includes(w)) : []);
    return { from, to: off, items };
  }
  function resolveCallee(toks, openIdx) {
    const chain = chainBefore(toks, openIdx - 1);
    const res = resolveChain(chain);
    if (res.def) return res;
    return null;
  }
  function signature(src, off) {
    const toks = tokenize(src).filter(t => t.t !== "comment");
    const i = tokIndexAt(toks, off) - 1;
    const cc = callContext(toks, i);
    if (!cc) return null;
    const res = resolveCallee(toks, cc.open);
    if (!res || !res.def) return null;
    const def = res.def, nameOf = res.name;
    const params = (def.params || []).map(p => ({ label: p.name, type: p.type, unit: p.unit || "", doc: p.doc + (p.std ? ` Standard: ${STD[p.std][0]} ${STD[p.std][1]}.` : ""), optional: !!p.optional }));
    const objParam = (def.params || []).length && def.params[def.params.length - 1].type === "object";
    const hasOpts = (def.options || []).length > 0 && !objParam;
    if (hasOpts) params.push({ label: "{ " + def.options.join(", ") + " }", type: "options", unit: "", doc: "Options: " + def.options.map(o => o + (OPTIONS[o] && OPTIONS[o].unit ? ` (${OPTIONS[o].unit})` : "")).join(", ") + "." });
    else if (objParam && (def.options || []).length) params[params.length - 1].doc += " Keys: " + def.options.join(", ") + ".";
    let active = Math.min(cc.arg, params.length - 1);
    if (cc.inObj && (hasOpts || objParam)) active = params.length - 1;
    // the option under the cursor
    let option = null;
    if (cc.inObj) {
      for (let j = i; j > cc.objOpen; j--) { const u = toks[j]; if (u.t === "p" && u.v === ":") { const k = toks[j - 1]; if (k && k.t === "id") option = k.v; break; } if (u.t === "p" && (u.v === "," || u.v === "{")) break; }
      if (!option && toks[i] && toks[i].t === "id") option = toks[i].v;
    }
    const od = option && OPTIONS[option];
    return { name: nameOf, label: sigLabel(nameOf, def), params, active, doc: def.doc, std: def.std ? stdText(def) : "", example: def.example,
      option: od ? { name: option, doc: od.doc, unit: od.unit || "", def: od.std ? `${STD[od.std][0]} ${STD[od.std][1]}` : od.def !== undefined ? String(od.def) : "" } : null };
  }
  function hover(src, off) {
    const toks = tokenize(src).filter(t => t.t !== "comment");
    const idx = toks.findIndex(t => t.t === "id" && t.s <= off && off < t.e);
    if (idx < 0) return null;
    const t = toks[idx];
    const chain = chainBefore(toks, idx);
    let res = resolveChain(chain);
    const out = (title, doc, example) => ({ from: t.s, to: t.e, title, doc, example: example || "" });
    // a joint of the opponent inside snapTo(...) / release(...)
    if (chain.length === 2 && WRESTLER_ALIAS[chain[0].v]) {
      const cc = callContext(toks, idx - 2);
      const callee = cc && resolveCallee(toks, cc.open);
      const p = callee && callee.def && (callee.def.params || [])[cc.arg];
      const j = JOINT_ALIAS[t.v] || t.v;
      if (p && p.type === "target" && JOINTS[j]) return out(`${WRESTLER_ALIAS[chain[0].v]}.${j}`, JOINT_DOC(j), `A.hand_r.snapTo(B.${j})`);
    }
    // an option name inside { }
    const nx = toks[idx + 1];
    if (nx && nx.t === "p" && nx.v === ":" && OPTIONS[t.v]) { const d = OPTIONS[t.v]; return out(`option ${t.v}${d.unit ? " (" + d.unit + ")" : ""}`, d.doc + (d.std ? ` Standard: ${STD[d.std][0]} ${STD[d.std][1]}.` : d.def !== undefined ? ` Default: ${d.def}.` : ""), d.example); }
    if (nx && nx.t === "p" && nx.v === ":" && STD[t.v]) return out(`standard ${t.v}`, `${STD[t.v][2]} Standard: ${STD[t.v][0]} ${STD[t.v][1]}.`, `defaults({ ${t.v}: ${STD[t.v][0]} })`);
    switch (res.kind) {
      case "wrestler": return out(`wrestler ${res.id}`, CONSTANTS[res.id], `${res.id}.hand_r.to(42, -16, 92)`);
      case "effector": return out(`${res.id}.${res.eff}`, EFFECTORS[res.eff].doc, `${res.id}.${res.eff}.${Object.keys(EFFECTORS[res.eff].methods)[0]}(...)`);
      case "layer": return out(`${res.id}.track(...)`, WMETHODS.track.doc, WMETHODS.track.example);
      case "group": return out(`${res.id}.driver(...)`, WMETHODS.driver.doc, WMETHODS.driver.example);
      case "method": case "wmethod": case "global": case "tmethod": case "dmethod": {
        const d = res.def, ch = res.eff && EFFECTORS[res.eff] ? EFFECTORS[res.eff].methods[res.name] : null;
        return out(sigLabel(res.name, d), d.doc + (typeof ch === "string" && ch.includes(".") ? ` Channel: ${ch}.` : "") + (d.std ? ` Standard: ${stdText(d)}.` : "") + (MIN_MS[res.name] ? ` Shortest: ${MIN_MS[res.name]} ms.` : ""), d.example);
      }
      case "target": return JOINTS[res.joint] ? out(`${res.id}.${res.joint}`, JOINT_DOC(res.joint), `A.hand_r.snapTo(${res.id}.${res.joint})`) : null;
      case "constant": return out(t.v, CONSTANTS[t.v], t.v === "Mat" ? "A.foot_l.snapTo(Mat)" : `A.pose(${t.v})`);
      case "fk": return out("fk", "FK offsets of any bone: rot(pitch, yaw, roll) in its own axes, pos(x, y, z) in the axes of its parent.", "A.fk.spine_02.rot(0, 10, 0)");
      case "ikfk": return out("ikfk", "The IK/FK blend of a limb (0 IK, 1 FK).", "A.ikfk.arm_r.blend(1)");
      default: break;
    }
    if (EASES[t.v] !== undefined || EASE_ALIASES[t.v]) return out(`ease ${t.v}`, "A timing of the motion that arrives at a key.", "{ ease: 'inOut' }");
    return null;
  }
  /** Tokens for highlighting: [{ s, e, cls }] with cls keyword, wrestler, effector, method, number, string, comment, punct. */
  function highlight(src) {
    const toks = tokenize(src), out = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.t === "comment") out.push({ s: t.s, e: t.e, cls: "comment" });
      else if (t.t === "num") out.push({ s: t.s, e: t.e, cls: "number" });
      else if (t.t === "str") out.push({ s: t.s, e: t.e, cls: "string" });
      else if (t.t === "id") {
        const pv = toks[i - 1], nx = toks[i + 1];
        const afterDot = pv && pv.t === "p" && pv.v === ".";
        let cls = "ident";
        if (!afterDot && WRESTLER_ALIAS[t.v]) cls = "wrestler";
        else if (!afterDot && (GLOBALS[t.v] || GLOBAL_ALIAS[t.v])) cls = "function";
        else if (!afterDot && (POSITIONS.includes(t.v) || t.v === "Mat")) cls = "constant";
        else if (!afterDot && /^(let|const|var|true|false|null)$/.test(t.v)) cls = "keyword";
        else if (afterDot && nx && nx.t === "p" && nx.v === "(") cls = "method";
        else if (afterDot) cls = "effector";
        else if (nx && nx.t === "p" && nx.v === ":") cls = "option";
        out.push({ s: t.s, e: t.e, cls });
      }
    }
    return out;
  }

  // ================================================================== documentation (tools/MSCRIPT.md)
  function docs() {
    const L = [];
    const l = s => L.push(s);
    const esc = s => String(s).replace(/\|/g, "\\|");
    l("# Motion Script (mscript) " + VERSION);
    l("");
    l("<!-- Generated from the schema of editor/ext/mscript-core.js by `node tools/mscript.mjs docs`. Do not edit by hand. -->");
    l("");
    for (const [title, text] of DOC_SECTIONS) { l("## " + title); l(""); l(text.trim()); l(""); }
    l("## Global functions");
    l("");
    l("| Call | What it does | Example |");
    l("| --- | --- | --- |");
    for (const [n, d] of Object.entries(GLOBALS)) l(`| \`${sigLabel(n, d)}\` | ${esc(d.doc)} | \`${esc(d.example)}\` |`);
    l("");
    l("Also accepted: " + Object.entries(GLOBAL_ALIAS).map(([a, b]) => `\`${a}\` (${b})`).join(", ") + ".");
    l("");
    l("## Wrestlers and constants");
    l("");
    l("| Name | Meaning |");
    l("| --- | --- |");
    for (const [n, d] of Object.entries(CONSTANTS)) l(`| \`${n}\` | ${esc(d)} |`);
    l("");
    l("`Player_A` and `Player_B` are accepted for `A` and `B`.");
    l("");
    l("## Effectors and their channels");
    l("");
    l("| Effector | Also | What it is | Moves (editor channel) |");
    l("| --- | --- | --- | --- |");
    for (const [n, d] of Object.entries(EFFECTORS)) {
      const ms = Object.entries(d.methods).map(([m, ch]) => `\`${m}\`` + (typeof ch === "string" && ch.includes(".") ? ` (${ch})` : ch === "shoulder" ? " (torso.rot, shrug)" : " (contact)")).join(", ");
      l(`| \`${n}\` | ${(d.aliases || []).map(a => "`" + a + "`").join(", ")} | ${esc(d.doc)} | ${ms} |`);
    }
    l("| `fk.<bone>` | | FK offset of any bone of the rig. | `rot`, `rotBy` (fk.<bone>.rot), `pos`, `posBy` (fk.<bone>.pos) |");
    l("| `ikfk.<limb>` | | IK/FK blend of `arm_l`, `arm_r`, `leg_l`, `leg_r`. | `blend`, `blendBy` (ikfk.<limb>) |");
    l("| `ch('<id>')` | | Any channel by its id. | `set`, `setBy` |");
    l("");
    l("## Moves of an effector");
    l("");
    l("| Move | Parameters | Options | What it does | Example |");
    l("| --- | --- | --- | --- | --- |");
    for (const [n, d] of Object.entries(METHODS)) l(`| \`${n}\` | ${(d.params || []).map(p => `${p.name}${p.unit ? " (" + p.unit + ")" : ""}${p.optional ? ", optional" : ""}`).join(", ") || "none"} | ${(d.options || []).map(o => "`" + o + "`").join(", ")} | ${esc(d.doc)}${d.std ? " Standard: " + stdText(d) + "." : ""}${MIN_MS[n] ? " Shortest: " + MIN_MS[n] + " ms." : ""} | \`${esc(d.example)}\` |`);
    l("");
    l("## Moves of a wrestler: positions and the movement library");
    l("");
    l("| Move | Parameters | Options | What it does | Example |");
    l("| --- | --- | --- | --- | --- |");
    for (const [n, d] of Object.entries(WMETHODS)) l(`| \`${n}\` | ${(d.params || []).map(p => `${p.name}${p.unit ? " (" + p.unit + ")" : ""}${p.optional ? ", optional" : ""}`).join(", ") || "none"} | ${(d.options || []).map(o => "`" + o + "`").join(", ")} | ${esc(d.doc)}${d.std ? " Standard: " + stdText(d) + "." : ""}${MIN_MS[n] ? " Shortest: " + MIN_MS[n] + " ms." : ""} | \`${esc(d.example)}\` |`);
    l("");
    const rows = table => { for (const [n, d] of Object.entries(table)) l(`| \`${n}\` | ${(d.params || []).map(p => `${p.name}${p.unit ? " (" + p.unit + ")" : ""}${p.optional ? ", optional" : ""}${d.variadic && p === d.params[d.params.length - 1] ? ", ..." : ""}`).join(", ") || "none"} | ${(d.options || []).map(o => "`" + o + "`").join(", ")} | ${esc(d.doc)} | \`${esc(d.example)}\` |`); };
    l("## Moves of a track");
    l("");
    l("After `A.track('name')` come the parts of the wrestler with their key moves (`to`, `push`, `rot`, `rotBy`, `swivel`, ..., `fk.<bone>`, `ikfk.<limb>`, `ch('<id>')`), and:");
    l("");
    l("| Move | Parameters | Options | What it does | Example |");
    l("| --- | --- | --- | --- | --- |");
    rows(TMETHODS);
    l("");
    l("## Statements of a driver group");
    l("");
    l("After `A.driver('name')`:");
    l("");
    l("| Statement | Parameters | Options | What it does | Example |");
    l("| --- | --- | --- | --- | --- |");
    rows(DMETHODS);
    l("");
    l("## Options");
    l("");
    l("| Option | Type | Unit | Default | What it does | Example |");
    l("| --- | --- | --- | --- | --- | --- |");
    for (const [n, d] of Object.entries(OPTIONS)) l(`| \`${n}\` | ${d.type} | ${d.unit || ""} | ${d.std ? STD[d.std][0] + " " + STD[d.std][1] : d.def !== undefined ? esc(String(d.def)) : ""} | ${esc(d.doc)}${d.values ? " Values: " + d.values.map(v => "`" + v + "`").join(", ") + "." : ""} | \`${esc(d.example)}\` |`);
    l("");
    l("## Standard durations and sizes (`defaults()`)");
    l("");
    l("| Name | Standard | Unit | What it sets |");
    l("| --- | --- | --- | --- |");
    for (const [n, [v, u, d]] of Object.entries(STD)) l(`| \`${n}\` | ${v} | ${u} | ${esc(d)} |`);
    l("");
    l("## Grip targets");
    l("");
    l("| Joint | Contact bone (`tBone`) | Measured from (`ref`) |");
    l("| --- | --- | --- |");
    for (const [n, [b, r]] of Object.entries(JOINTS)) l(`| \`B.${n}\` | ${b} | ${r} |`);
    l("");
    l("Bone names are accepted too (`B.lowerarm_r` is `B.elbow_r`), and `B.bone('<tBone>')` names any contact bone.");
    l("");
    l("## Kinematic checks");
    l("");
    l("| Check | Limit |");
    l("| --- | --- |");
    const perKind = f => Object.entries(LIMITS.kinds).map(([k, d]) => `${f(d)} (\`${k}\`)`).join(", ");
    for (const p of Object.keys(LIMITS.speed)) l(`| Speed of the ${p} target | ${perKind(d => (d.speed[p] / 100).toFixed(1) + " m/s")}; see Kinematic limits |`);
    for (const p of Object.keys(LIMITS.accel)) l(`| Acceleration of the ${p} target | ${perKind(d => (d.accel[p] / 100).toFixed(0) + " m/s²")} |`);
    for (const [n, v] of Object.entries(MIN_MS)) l(`| Shortest \`${n}\` | ${v} ms |`);
    l("| Reach (every hand and foot key, and the movements) | a hand target farther from the pelvis than its shoulder offset + arm length (99.5 cm male), a foot farther than its hip offset + leg length (85 cm); the editor's validation measures the exact reach |");
    l("| Joint limits (push, impulse, *By) | swivel ±180°, knee swivel ±120°, shrug -30 to 45°, heel lift -30 to 90°, foot yaw ±180°, fingers 0 to 100 %, torso lean -35 to 85°, turn ±65°, side ±40°, head nod ±60°, turn ±80°, tilt ±45°, wrist flex ±80°, deviation ±35°, twist ±95° |");
    l("");
    l("## Kinematic limits");
    l("");
    l(`The speed of a target is measured from one frame to the next, its acceleration over ${LIMITS.accelMs} ms before and after a frame (a step of the velocity at a key counts over that time). Both are taken on the targets the solver follows, in the wrestler's own frame; the root, which the library keeps static, has its own limit. Frames on which a grip or a mat pin holds the part are left out. The limits depend on the kind of clip:`);
    l("");
    l("| Kind | Clips | Speed of the hand, foot, pelvis, root | Acceleration of the hand, foot, pelvis, root |");
    l("| --- | --- | --- | --- |");
    for (const [k, d] of Object.entries(LIMITS.kinds)) l(`| \`${k}\` | ${esc(d.doc)} | ${Object.keys(LIMITS.speed).map(p => (d.speed[p] / 100).toFixed(1)).join(", ")} m/s | ${Object.keys(LIMITS.accel).map(p => (d.accel[p] / 100).toFixed(0)).join(", ")} m/s² |`);
    l("");
    l("The kind of a clip is, in this order:");
    l("");
    l("1. the option `kind` of `plausibility(project, map, { kind: 'throw' })`;");
    l("2. the script's `limits('throw')` or `limits('general')`, which the project keeps as its field `limits` and the decompiler writes back;");
    l(`3. else it follows from the motion: \`throw\` when a pelvis target comes down by ${Math.round(LIMITS.drop * 100)} % of the rest pelvis height or more during the clip (${(LIMITS.drop * RIG.restPelvis[1]).toFixed(0)} cm for the male rig), else \`general\`.`);
    l("");
    l("Each finding names its limit and the kind: `B.pelvis moves at 8.1 m/s around frame 51, above the pelvis speed limit of 7.0 m/s (throw limits: B's hips come down 83 cm).`");
    l("");
    l("The values are human figures: for `general` a hand as fast as a punch, a foot as fast as a sprinter's and hips as fast as a hard shot, with the acceleration of a punch and of a sprint start; for `throw` the whipping limbs of a thrown body, hips that fall from a lift with the thrower's drive, and a stop on the mat within " + LIMITS.accelMs + " ms. They were set on 2026-12-04 and checked against the library (`node tools/mscript_limits.mjs`; the measurement is in `README.md`, \"Kinematic limits\"). The designer judges them: change the constant `LIMITS` of `editor/ext/mscript-core.js` (`speed`, `accel`, `kinds`, `accelMs`, `drop`), run the tool again and regenerate this file.");
    l("");
    return L.join("\n") + "\n";
  }
  const DOC_SECTIONS = [
    ["What it is", `
A Motion Script is a readable text form of a clip of the Motion Editor. \`node tools/mscript.mjs decompile <clip>.motion.json\`
writes it from a project, \`node tools/mscript.mjs compile <script>\` makes the project again, and the editor's **Script** panel
(key S) shows the clip as a script while you work and applies every edit of the script to the timeline. One file,
\`editor/ext/mscript-core.js\`, does both in the editor and in Node.

\`\`\`js
clip('Example', { fps: 60, rig: 'Male' })
A.pose(TIE) + B.pose(TIE)
A.hand_r.snapTo(B.elbow_r)
A.hand_r.push(-12, -8, 8, { ease: 'inOut', ms: 800 }) + A.shoulder_r.push(-1, -1, 0.8, { ease: 'inOut', ms: 800 }) + A.pelvis.push(0, -0.08, 0.08, { ease: 'inOut', ms: 800 })
delay(500)
B.elbow_l.impulse(10, 9.5, -7.8, { settle: 300 })
B.foot_l.snapTo(Mat)
end()
\`\`\`
`],
    ["Time", `
A script runs from the top with a **time cursor** in ms (0 at the first frame).

- Moves on one line, joined by \`+\`, start together at the cursor. A line may continue on the next line when that line starts
  with \`+\`. \`;\` ends a statement like a line break.
- A line lasts as long as its longest timed call; the next line starts when it ends. Timed calls are a move with \`ms\`, \`impulse\`,
  \`snapTo\` and \`release\` without \`blend\`, \`stepTo\` and the movements (\`dashTo\`, \`duck\`, ...). A key written without \`ms\`
  (\`to\`, \`rot\`, \`pose\`, ...) falls on the cursor and takes no time, as do \`mark\` and \`notify\`.
- \`delay(ms)\` advances the cursor, \`at(ms)\` sets it, \`atFrame(f)\` sets it to an exact frame, \`end()\` makes the cursor the
  clip's last frame.
- A key falls on frame round(ms × fps / 1000) (half up): at 60 fps a frame is 16.67 ms, so \`delay(133)\` is 8 frames. Durations
  (\`ms\`, \`settle\`, \`blend\`, the standards) convert the same way, each on its own.
- The decompiler writes one block per key frame: \`delay(<ms since the previous block>) // ---- <ms> · f<frame>\`. Inserting a
  \`delay\` anywhere moves everything after it, with the end of the clip.
`],
    ["Frames of reference", `
- **Vectors are (forward, left, up) in cm in each wrestler's own frame**: the frame of the wrestler's root (actor origin), with
  forward where the root faces. In the library A's root is at (-70, 0, 0) of the pair facing +forward (yaw 0), B's at (+70, 0, 0)
  facing A (yaw 180); both are static. So \`B.hand_r.to(42, -16, 92)\` is 42 cm in front of B. The editor stores these channels
  relative to the root as \`[x = left, y = up, z = forward]\`; the script only reorders the three numbers, so values are exact.
- \`pelvis.to(...)\` is the pelvis' **offset from the rig's rest pelvis** (up 0 is standing height; the stance of the library is
  about -19.6). \`root.to(...)\` is in the pair frame (A's forward, A's left, up).
- Rotations are (pitch, yaw, roll) in degrees as the editor keys them: pelvis and torso (lean, turn, side bend), head (nod, turn,
  tilt), wrist (flex, deviation, twist). Swivels, shrug, heel lift and foot yaw are degrees, the fingers percent.
- **Mirroring.** A mirror image (the Left clips) is left-right exchanged in each wrestler's own frame: its script is the
  right-handed one with \`_l\` and \`_r\` exchanged and the left values negated; the roots do not move.
- Grip offsets (\`offset\`) are in the gripping wrestler's frame from the target joint; mat points (\`at\`) are points in the
  wrestler's frame. Both convert exactly when the root yaw is a multiple of 90 degrees; otherwise the decompiler writes the
  editor's world axes (\`wOff\`, \`pos\`).
`],
    ["Keys and eases", `
- \`to\`, \`rot\`, \`swivel\`, ... key the channel at the cursor; called without values they hold (key the value the channel has).
- \`push\`, \`rotBy\`, \`swivelBy\`, ... key a change from the channel's previous key (\`--relative\` and the **Relative** view of the
  panel write them). Decimals add exactly (0.1 + 0.2 is 0.3), so a relative script compiles to the same numbers.
- \`ease\` is the timing of the motion that **arrives** at the key; the editor stores it on the key before. \`leave\` is the
  timing stored on a key itself (needed only on the last key of a channel). Names: linear, in, out, inOut, snap, anticipate,
  hold; or a cubic Bézier \`[x1, y1, x2, y2]\`.
- \`A.hold(torso.rot, hand_l.to, ...)\` keys each named channel with the value it has; the decompiler gathers there the channels
  whose key repeats the key before, so the lines show what moves.
- \`A.pose(NEARFALL)\` keys the 20 pose channels of a named position for the character set of \`clip({ rig })\`
  (\`{ part: 'B' }\`: the other wrestler's part; \`{ mirror: true }\`: its mirror image). The decompiler writes it for a key that
  equals a position within 0.05 cm (and 0.05 degrees); channels that are not bit-identical follow on the same line, so the
  numbers stay exact. The positions come from \`tools/poses_base.mjs\` through \`editor/ext/mscript-poses.js\`
  (\`node tools/mscript.mjs poses\` rewrites it).
`],
    ["Contacts", `
- \`A.hand_r.snapTo(B.elbow_r)\` grips a joint of the opponent; \`B.foot_l.snapTo(Mat)\` pins a foot, knee or hand to the mat.
  Hand-written, a snap blends in from the cursor over the standard 200 ms (\`snapMs\`) and the line lasts that long;
  \`release()\` ends the latest open contact of that effector at the cursor and blends out over 100 ms (\`releaseMs\`).
- The decompiler writes the **keyframe form** \`snapTo(target, { blend: [in, out] })\`: the contact is fully on at the cursor,
  blends in over \`in\` ms before it and out over \`out\` ms after its \`release()\`; such lines take no time.
- A new grip is captured by the editor (\`auto\`: the offset and orientation of the hand on its first frame). The solved
  offsets of the grips of a decompiled clip are kept in \`extras.contacts\` and reused while the grip is unchanged.
`],
    ["Standard movements", `
\`stepTo\` and the wrestler movements (\`dashTo\`, \`hopTo\`, \`duck\`, \`face\`, \`retreat\`, \`sidestep\`/\`shuffle\`, \`circle\`, \`stance\`,
\`penetrationStep\`, \`sprawl\`, \`standUp\`, \`lunge\`) compile into ordinary keys and mat pins, starting from the pose the wrestler
has at the cursor:

- planted feet get mat pins (as foot lock makes them) so they do not slide; a foot that lifts loses its pin and gets a new one
  where it lands;
- \`stepTo\` of a foot first shifts the weight over the stance foot (the pelvis moves 60 % of the way across and rolls 3 degrees
  toward it, the heel of the stepping foot peels) and returns it after the plant, unless \`{ shift: false }\`;
- hands that do not hold a grip are carried with the body;
- durations and sizes are the standards (\`defaults()\`), each overridable per call.

**The decompiler writes these calls back.** It takes a candidate from the pattern of the clip (the mat pins named
\`Step: ...\`, the key frames of the pelvis and the pose that follows), compiles it in the state the script has at that point,
and keeps it only when every key the call writes and every pin it makes or ends is in the clip exactly. The finished script
is compiled once more and compared with the clip. Whatever fails is written as plain keys and pins
(\`decompile --no-calls\` and \`decompile(p, { calls: false })\` write everything so).

- A call is found by the keys it made. When a later statement keyed one of its channels again on a frame of the call, that
  key stays a statement after the call; a call most of whose keys were changed, or one written before a key of an earlier
  time (\`at()\` back), comes back as plain keys. A call that does nothing (\`face(B)\` by a wrestler who faces B) leaves
  nothing to find.
- The clip cannot tell \`defaults({ stepMs: 320 })\` from \`{ ms: 320 }\` on a call. \`defaults()\` is written where it makes
  the script shorter (a value that several calls share); otherwise each call names its own. A duration comes back as the
  roundest ms that gives the same frames (at 60 fps, 309 to 324 ms are 19 frames: 320 is written).
- \`shuffle\` comes back as \`sidestep\`. An option that changes nothing (\`ease\` of \`stepTo\`, \`dashTo\` and \`stance\`) is
  not written, and of several option sets that give the same steps (\`speed\` and \`stepLen\` of \`dashTo\`) the one nearest
  the standards is.
- The movements depend on the body measures (rest pelvis, limb lengths) that \`compile(text, { rigs })\` is given. The
  decompiler writes the measures it checked the calls with into \`extras.rigs\`, and \`compile\` takes them from there, so
  the script gives the same keys in the panel, on the command line and in a test.
- In a script with such calls, a grip or mat pin that ends on the frame it begins is written without \`release()\`: it
  stays open, as after a \`snapTo\` that is never released, so a following \`duck()\` or \`stepTo()\` finds the hand holding
  and the foot pinned.
`],
    ["Tracks and driver groups", `
**Tracks.** \`A.track('Lift the hips', { mode: 'additive', weight: 80 })\` makes a track of A or sets its settings
(\`project.tracks\`, in the order of their first statements). After \`A.track('name')\` come the wrestler's parts with their
key moves, in the wrestler's own frame as for the base keys, and \`weight()\` for the weight curve:

\`\`\`js
A.track('Lift the hips', { mode: 'additive', weight: 80 })
delay(167)
A.track('Lift the hips').pelvis.to(0, 0, 0) + A.track('Lift the hips').weight(0)
delay(333)
A.track('Lift the hips').pelvis.to(1.25, 0, 4.5, { ease: 'inOut' }) + A.track('Lift the hips').weight(100)
\`\`\`

- The keys stand in the time blocks, so an inserted \`delay\` moves them with the rest of the clip. \`push\`, \`rotBy\`, ... are
  changes from the track's own previous key and are not clamped (an additive track holds offsets, not joint values).
- The option \`weight\` (0 to 100) is the track's weight, the move \`weight()\` its weight curve; \`mode\`, \`targets\`,
  \`color\`, \`enabled\`, \`mute\`, \`solo\`, \`locked\` and \`note\` are its other settings. Without \`targets\` the track targets
  the channels the script keys in it.
- \`snapTo\`, \`stepTo\`, \`impulse\`, \`pose\` and the movements belong to the wrestler, not to a track.

**Driver groups.** \`A.driver('Spine twist')\` names a driver group of A (\`project.drivers.groups\`, in the order of their
first statements); what follows the call writes into the group:

\`\`\`js
A.driver('Spine twist').rotator('Twist', { bone: 'pelvis', pos: [0, 14, 0], range: [-60, 60] })
A.driver('Spine twist').assign('Twist', 'fk.spine_01.rot', 'y', { scale: 0.2 })
B.driver('LookAt').plane('Look target', { at: [70, 0, 160], range: [[-60, 60], [-45, 45]] })
B.driver('LookAt').lookAt('Look target', 'head')
A.driver('Lag').rotator('Turn', { bone: 'spine_03', range: [-90, 90] })
A.driver('Lag').script(\`$head.yaw = clamp($prim.Turn.value, -80, 80);\`)
delay(500)
A.driver('Lag').key('Turn', 60, { ease: 'inOut' })
\`\`\`

- \`rotator\`, \`slider\` and \`plane\` make the primitives. A primitive sits at a point of the wrestler's frame (\`at\`) or on
  a bone (\`bone\`, with \`pos\` in the axes of that bone).
- \`assign(primitive, channel, component, { scale, add })\` is \`channel = add + scale × value\`. The component of a position
  is \`forward\`, \`left\` or \`up\`, of a rotation \`pitch\`, \`yaw\` or \`roll\`, of an FK channel \`x\`, \`y\` or \`z\`.
  \`lookAt(primitive, bone)\` aims a bone at the handle.
- \`script(text)\` holds the group's JavaScript; a string between backticks spans lines. A script that arrives this way is
  data: the editor runs it only when its text is trusted in the tab (Drivers tab, **Trust scripts in this project**).
- \`key(primitive, value)\` keys the primitive at the cursor (\`key('Look target', 10, -5)\` for the u and v of a plane),
  \`keyBy\` a change from its previous key.

A track, a group or a primitive is named by its name. Where two of one wrestler (two primitives of one group) have the same
name, the decompiler writes \`{ id }\` on the statement that makes each and names it by that id afterwards. A field that no
option covers is written in \`raw\`. A track or group whose data no statement can write (a key without a frame, the keys of
a primitive that does not exist) stays as data in \`extras.tracks\` or \`extras.drivers\`.
`],
    ["The Script panel", `
**S** (or the **Script** button of the viewport bar) opens a panel docked at the right edge of the viewport column; the viewport
gives up its width (drag the left edge of the panel to resize it, 360 to 1100 px; width, view and open state are remembered in
this browser).

- It shows the clip decompiled, and writes it anew whenever the project changes elsewhere (keys, undo and redo, Quick Load,
  timing), keeping the scroll position and the caret line.
- Typing recompiles 300 ms after the last key (Ctrl+Enter at once). A script without errors is applied to the timeline as one
  undo step "Script" per burst of typing, and the text stays as typed; while the script has an error the project is left as it
  is. New or changed grips and pins are captured from the solved pose (as \`api.resolveContacts()\` does); the others keep their
  solved offsets.
- **Absolute** / **Relative** switches between \`to()\` and \`push()\` (\`rot\` and \`rotBy\`, ...).
- The block at the playhead is highlighted; a click on a line number moves the playhead to that line's time.
- Completion lists open while typing (after \`A.\` the parts and the movements, after \`A.hand_r.\` the moves, inside \`{\` the
  options, in \`pose(\` the positions, in \`snapTo(\` the grip targets, in \`hold(\` the moves), filtered as you type: Up and Down
  move, Tab or Enter accepts, Esc closes, Ctrl+Space opens. Parameter hints show the call with the current parameter in bold,
  its unit, default and description; Esc hides them. Hovering a name shows its description and an example.
- Marks on the lines: errors (red), warnings (amber), kinematic findings (orange) and the editor's validation (violet), as a dot
  in the gutter and a wavy underline with the message on hover; the list under the code goes to the line on a click. The
  status line counts them.
- \`window.__editor.api.script\`: \`open(on)\`, \`close()\`, \`isOpen()\`, \`text()\`, \`setText(text, { apply })\`, \`render()\`,
  \`view(mode)\`, \`markers()\`, \`validate()\`, \`state()\`.
`],
    ["Command line", `
\`\`\`
node tools/mscript.mjs decompile <clip>.motion.json [--relative] [--out <file>.ms] [--no-poses] [--no-calls]
node tools/mscript.mjs compile <script>.ms [--out <file>.motion.json] [--base <project>] [--check [--sex Male|Female]]
node tools/mscript.mjs roundtrip <clip>.motion.json [...] [--relative] [--no-calls]
node tools/mscript.mjs poses        rewrite editor/ext/mscript-poses.js from tools/poses_base.mjs
node tools/mscript.mjs docs         rewrite this file from the schema
\`\`\`

\`compile\` prints errors, warnings and kinematic findings as \`<file>:<line>:<col>: <kind>: <message>\`; \`--check\` loads the
project into a headless editor, captures new grips and pins, validates and prints each problem on its line. New grips of a
script compiled in Node keep \`off: [0, 0, 0]\` and \`auto: true\` until the editor captures them (the Script panel and \`--check\`
do; so does \`api.resolveContacts()\`). Examples: \`tools/mscript_examples/\`. Tests: \`tools/tests/mscript_roundtrip.mjs\` (the
library) and \`tools/tests/checks_mscript.mjs\` (the panel).
`],
    ["Checks", `
- Errors (syntax, unknown names with a suggestion, wrong values) stop the compile; the panel then leaves the project as it is.
- Kinematic warnings: speed and acceleration of the hand, foot, pelvis and root targets above the human limits below, a call
  shorter than its shortest duration, a reach beyond the limb (movements), a limb that lifts while it is the only support,
  and \`push\`, \`impulse\` and the \`*By\` moves clamped to the joint limits.
- After each compile the Script panel runs the editor's validation (unreachable targets, contacts that cannot be held, joint
  limits, body intersections, parts below the mat) and shows each problem on the line that keyed the part at that frame.
  \`node tools/mscript.mjs compile <script> --check\` prints the same list from a headless editor.
`],
    ["The round trip", `
\`compile(decompile(p))\` equals \`p\` after canonicalisation (the order of object keys; numbers as JSON writes them): every key with
its value and ease, the channel properties, the base values, every contact, marker, notify, track and driver group, fps,
length and name. What the statements do not show goes into the closing \`extras({...})\`: wrestler settings (when they differ
from the library's), base values that differ from the inferred ones (the first key of each channel, the standard root
placement), the ids (by name), the solved grip offsets, the body measures of the movements (\`rigs\`), the order of lists
that is not the order of the statements, and on its last line the fields of the project that the editor does not know
(\`top\`). Fields of a contact, marker, notify, track, group or primitive that the options do not cover are written on its
statement (\`raw\`, \`drop\`).

**Ids.** No id depends on the position of a statement, so deleting, inserting or moving a statement changes no other id.

- A marker, notify, track, driver group or primitive takes the id written on its own statement (\`{ id: '...' }\`), else
  the id that \`extras.ids\` keeps under its name, else an id made from the clip's name and its own name. The decompiler
  writes \`{ id }\` only where two items have one name.
- A contact takes the id and the solved offsets of the entry of \`extras.contacts\` with its signature (who holds what,
  where). Two contacts with one signature (the same grip taken twice) each name their id. A pin that \`stepTo\` or a
  movement made takes the entry that was captured at the same place (\`at\`), so a step that the script moves is captured
  anew by the editor.
- A statement with a new name gets a new id, and so does a renamed one. Of two statements with one name and no \`id\`, the
  first in the script keeps the stored id: write a new one after the old one, or give it its own \`id\`.
- A script written by mscript 1.0 (the ids of markers and notifies listed by position, tracks and drivers as data in
  \`extras\`) compiles to the same project as it did.

Limits:

- \`pose(NAME)\` depends on \`tools/poses_base.mjs\` (through the generated table) when the script is compiled: a script that
  names a position follows a later change of that position. The movements depend on the standards of the language in the
  same way;
- comments and the layout of a script are not kept in the project: the panel writes the script anew after a change made
  elsewhere (timeline, undo).
`],
  ];

  return {
    VERSION, SCHEMA, STD, LIMITS, MIN_MS, EASES, POSITIONS, CONTROLS,
    tokenize, parse, compile, decompile, canon, diff, evalChannel, plausibility, sourceOfProblem,
    complete, signature, hover, highlight, docs, mirrorValues, msToFrames, framesToMs, dadd, dsub, poseMatch, rigOfProject,
    POSE_IDS,
  };
})();
if (typeof module === "object" && module && module.exports) module.exports = MScript;
