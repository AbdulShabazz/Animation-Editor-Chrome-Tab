/* =====================================================================================
   Motion Script (mscript) 1.0: the language core
   -------------------------------------------------------------------------------------
   A readable script for the clips of the Motion Editor, both ways:

     decompile(project)  -> script text: one time block per key frame (ms at the clip's fps),
                            simultaneous moves joined by "+", values in each wrestler's own frame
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
  const VERSION = "1.0";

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
  // Human limits of the plausibility check: speed in cm/s, acceleration in cm/s² (of the targets the solver follows).
  const LIMITS = {
    speed: { hand: 600, foot: 500, pelvis: 300, root: 300 },
    accel: { hand: 15000, foot: 15000, pelvis: 6000, root: 6000 },
  };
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
    at: { type: "vec", unit: "cm", doc: "Point on the mat (forward, left, up) in the wrestler's own frame. Default: where the limb is.", example: "{ at: [20, 18, 14] }" },
    pos: { type: "vec", unit: "cm", doc: "Mat point in the editor's world axes (written when the wrestler's frame cannot express it exactly).", example: "{ pos: [17, 13.9, -84] }" },
    blend: { type: "array", unit: "ms", doc: "[in, out]: keyframe form of snapTo, as the decompiler writes it. The contact is fully on at the cursor; it blends in over the 'in' ms before and out over the 'out' ms after its release. The line takes no time.", example: "{ blend: [67, 133] }" },
    orient: { type: "boolean", doc: "Hold the orientation of the limb too.", example: "{ orient: true }" },
    enabled: { type: "boolean", doc: "false keeps the contact but switches it off.", def: true, example: "{ enabled: false }" },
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
    snapTo: { params: [P("target", "target", "B.elbow_r (a joint of the opponent) or Mat (a mat pin).")], options: ["ms", "name", "offset", "ref", "at", "blend", "orient", "enabled", "auto", "endFrame", "wOff", "pos", "raw", "drop"], kind: "snap", std: "snapMs",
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
  // Global functions.
  const GLOBALS = {
    clip: { params: [P("name", "string", "Name of the clip.")], options: ["fps", "rig", "take", "start"], doc: "The clip's name, frame rate, character set and take. Write it first.", example: "clip('T_ArmDrag_R_S', { fps: 60, rig: 'Male' })" },
    defaults: { params: [P("values", "object", "Standard durations and sizes, for example { snapMs: 250 }.")], options: Object.keys(STD), doc: "Change the standard durations and sizes for the rest of the script.", example: "defaults({ snapMs: 200, releaseMs: 100, stepMs: 300 })" },
    delay: { params: [P("ms", "number", "How long.", { unit: "ms" })], options: [], doc: "Advance the time cursor. Each key falls on the frame nearest to the cursor (frame = round(ms × fps / 1000)).", example: "delay(500)" },
    wait: { params: [P("ms", "number", "How long.", { unit: "ms" })], options: [], doc: "The same as delay.", example: "wait(250)" },
    at: { params: [P("ms", "number", "Time from the start of the clip.", { unit: "ms" })], options: [], doc: "Set the time cursor.", example: "at(1200)" },
    atFrame: { params: [P("frame", "number", "Frame number.", { unit: "frame" })], options: [], doc: "Set the time cursor to an exact frame (used for fractional frames).", example: "atFrame(48)" },
    end: { params: [], options: [], doc: "The clip ends at the cursor (its last frame).", example: "end()" },
    mark: { params: [P("name", "string", "Name of the marker.")], options: ["kind", "raw", "drop"], doc: "A frame marker at the cursor (an event by default; kind 'branch' is a branch boundary).", example: "mark('Bridge')" },
    notify: { params: [P("name", "string", "Name of the Anim Notify.")], options: ["track", "ms", "frames", "char", "payload", "color", "class", "raw", "drop"], doc: "An Anim Notify at the cursor; with ms (or frames) a notify state of that length.", example: "notify('Grip', { track: 'Events', payload: { label: 'Grip' } })" },
    extras: { params: [P("data", "object", "Data that the statements do not show.")], options: [], doc: "Data of the clip that the statements do not show (ids, solved grip offsets, tracks, drivers, wrestler settings). The decompiler writes it last; keep it to keep the clip exact.", example: "extras({ ... })" },
  };
  const GLOBAL_ALIAS = { Delay: "delay", Wait: "wait", Mark: "mark", End: "end" };
  const WRESTLER_ALIAS = { A: "A", B: "B", Player_A: "A", Player_B: "B", PlayerA: "A", PlayerB: "B" };
  const CONSTANTS = {
    A: "Wrestler A: performs the technique (left in the profile view). Its root is at forward -70 facing +forward.",
    B: "Wrestler B: the opponent. Its root is at forward +70, facing A (yaw 180).",
    Mat: "The mat: snapTo(Mat) pins a foot, knee or hand where it is (or at { at: [f, l, u] }).",
  };
  for (const n of POSITIONS) CONSTANTS[n] = `Position ${n}: ${POSITION_DOC[n]}`;
  const SCHEMA = { version: VERSION, STD, MIN_MS, LIMITS, EASES, POSITIONS, OPTIONS, METHODS, EFFECTORS, WMETHODS, GLOBALS, JOINTS, CONSTANTS };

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
      chars: {}, order: [], contacts: [], open: [], markers: [], notifies: [], extras: null, vars: {},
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
      S.map.push({ kind: "key", char: id, ch: chId, f, src: k.src });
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
        v = clampTo(chId, v, node);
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
      const rec = { c, id, eff: effId, effName, target: tgt, keyframe, src: S.curStmt, closed: false };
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
      r.closed = true; r.relSrc = S.curStmt;
      if (r.keyframe && options.ms === undefined) { r.c.end = f0; return 0; }
      const ms = options.ms !== undefined ? options.ms : S.std.releaseMs, bf = durationOf(ms, "ms", optNodeOf(optNode, "ms", node), "release");
      r.c.end = f0; r.c.blendOut = bf;
      return bf;
    }
    // close a pin of a limb that is about to move (stepTo and the macros)
    function unpin(id, effId, f) {
      for (let i = S.open.length - 1; i >= 0; i--) {
        const r = S.open[i];
        if (r.id === id && r.eff === effId && r.c.type === "pin") { r.c.end = Math.max(r.c.start, f); r.closed = true; S.open.splice(i, 1); }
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
          S.markers.push({ m, src: S.curStmt });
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
          S.notifies.push({ n, src: S.curStmt });
          S.map.push({ kind: "notify", f: n.f, src: S.curStmt });
          return 0;
        }
        default: throw new CompileError(`Unknown function ${name}.`, node);
      }
    }
    function runTerm(term) {
      const segs = chainOf(term);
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
          keyMove(id, chId, "set", [], options, n, optNode);
        }
        return 0;
      }
      if (s1.k === "name" && WMETHODS[s1.v] && segs[2] && segs[2].k === "call" && segs.length === 3) {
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
          const ch = chanOf(id, args[0]); ch.props = { ...(ch.props || {}), ...(args[1] || {}) }; return 0;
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
        return keyMove(id, chId, def.kind, args, options, term, optNode);
      }
      const ed = EFFECTORS[effName];
      if (!(method in ed.methods)) throw new CompileError(`${effName} has no move ${method}. Moves: ${Object.keys(ed.methods).join(", ")}.` + suggest(method, Object.keys(ed.methods)), ms);
      const def = METHODS[method], { args, options, optNode } = argsOf(call, def, `${effName}.${method}()`);
      switch (def.kind) {
        case "snap": return snap(id, effName, args[0], options, term, optNode);
        case "release": return release(id, effName, args[0], options, term, optNode);
        case "step": return stepTo(id, effName, args, options, term, optNode);
        case "impulse": return impulse(id, effName, args, options, term, optNode);
        default: return pushMove(id, effName, method, args, options, term, optNode);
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
        const f0 = frameNow();
        let dur = 0;
        for (const term of st.terms) {
          S.curStmt = { ...src, term: where(term.s, term.e) };
          dur = Math.max(dur, runTerm(term) || 0);
        }
        const head0 = st.terms.length === 1 ? (chainOf(st.terms[0])[0] || {}).v : null;
        const isTime = ["delay", "wait", "Delay", "Wait", "at", "atFrame", "clip", "defaults", "extras", "end"].includes(head0);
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
    return { ok: true, errors, warnings, project, fresh, map: S.map, blocks: S.blocks, fps: S.fps };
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
    // contacts
    const ids = isObj(ex.ids) ? ex.ids : {};
    const solved = Array.isArray(ex.contacts) ? ex.contacts.map(x => ({ ...x, used: false })) : [];
    const freshSet = new Set();
    const contacts = S.contacts.map((r, i) => {
      const c = r.c;
      const sig = contactSig(c);
      let hit = solved[i] && !solved[i].used && solved[i].sig === sig ? solved[i] : solved.find(x => !x.used && x.sig === sig);
      if (!hit) freshSet.add(c);
      if (hit) {
        hit.used = true;
        if (hit.id !== undefined) c.id = hit.id;
        if (hit.off !== undefined) c.off = clone(hit.off);
        if (hit.rot !== undefined) c.rot = clone(hit.rot);
        if (hit.pos !== undefined && c.type === "pin" && c.auto) c.pos = clone(hit.pos);
        if (hit.yaw !== undefined) c.yaw = hit.yaw;
      }
      if (c.id === undefined) c.id = (c.type === "pin" ? "pin" : "grip") + "ms" + hashId(S.name + i + sig);
      return c;
    });
    const order = isObj(ex.order) ? ex.order : {};
    const reorder = (list, perm) => (Array.isArray(perm) && perm.length === list.length ? perm.map(i => list[i]) : list);
    const markers = S.markers.map((x, i) => { const m = x.m; const id = Array.isArray(ids.markers) ? ids.markers[i] : undefined; return id !== undefined ? { id, ...m } : { id: "mms" + hashId(S.name + "m" + i + m.name), ...m }; });
    const notifies = S.notifies.map((x, i) => { const n = x.n; const id = Array.isArray(ids.notifies) ? ids.notifies[i] : undefined; return id !== undefined ? { id, ...n } : { id: "ntfms" + hashId(S.name + "n" + i + n.name), ...n }; });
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
      tracks: Array.isArray(ex.tracks) ? clone(ex.tracks) : [], notifies: reorder(notifies, order.notifies),
      drivers: ex.drivers !== undefined ? clone(ex.drivers) : { groups: [] },
    };
    if (isObj(ex.top)) for (const [k, v] of Object.entries(ex.top)) { if (v === null) delete project[k]; else project[k] = clone(v); }
    if (Array.isArray(ex.drop)) for (const k of ex.drop) delete project[k];
    const fresh = [];
    project.contacts.forEach((c, i) => { if (freshSet.has(c)) fresh.push(i); });
    project.contacts = project.contacts.map(c => ({ ...c }));
    return { project, fresh };
  }
  const contactSig = c => (c.type === "grip" ? `${c.char}.${c.eff}>${c.tChar}.${c.tBone}|${c.ref}|${JSON.stringify(c.wOff)}` : `${c.char}.${c.eff}>Mat|${c.auto ? "auto" : JSON.stringify(c.pos)}`);
  function hashId(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

  // ================================================================== decompile
  const POSE_IDS = ["pelvis.pos", "pelvis.rot", "torso.rot", "head.rot", "hand_l.pos", "hand_l.swivel", "hand_l.shrug", "hand_l.wrist", "hand_r.pos", "hand_r.swivel", "hand_r.shrug", "hand_r.wrist",
    "foot_l.pos", "foot_l.yaw", "foot_l.roll", "foot_l.swivel", "foot_r.pos", "foot_r.yaw", "foot_r.roll", "foot_r.swivel"];
  const vfmt = v => (Array.isArray(v) ? v.map(fmt).join(", ") : fmt(v));
  const sfmt = s => "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n") + "'";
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
  /**
   * Decompiles a project into a script.
   *   opts.relative   push()/rotBy()/... deltas from the previous key instead of absolute values
   *   opts.poses      the table of named positions (default MScriptPoses); false: no pose()
   *   opts.source     a line naming where the project came from (a comment)
   * Returns { text, blocks: [{ f, line, endLine }] }.
   */
  function decompile(p, opts = {}) {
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
    const slot = f => { if (!at.has(f)) at.set(f, { keys: {}, rel: [], snaps: [], marks: [], notes: [], end: false }); return at.get(f); };
    for (const c of chars) for (const [chId, ch] of Object.entries(c.channels || {})) (ch.keys || []).forEach((k, i) => { const s = slot(k.f); (s.keys[c.id] = s.keys[c.id] || []).push({ chId, k, i, keys: ch.keys }); });
    (p.markers || []).forEach((m, i) => slot(m.f).marks.push({ m, i }));
    (p.notifies || []).forEach((n, i) => slot(n.f).notes.push({ n, i }));
    const contacts = p.contacts || [];
    const exContacts = [], rawContacts = [];
    contacts.forEach((c, i) => {
      if (!(c.type === "grip" || c.type === "pin") || typeof c.start !== "number" || typeof c.end !== "number") { rawContacts.push(i); return; }
      slot(c.start).snaps.push({ c, i });
      if (c.end >= c.start) slot(c.end).rel.push({ c, i });
    });
    slot(p.length).end = true;
    const frames = [...at.keys()].sort((a, b) => a - b);
    // simulation of the open contacts for release()
    const open = [], endFramed = new Set();
    let cursorMs = 0, first = true;
    const prevByCh = {};
    const contactOrder = [], markerOrder = [], notifyOrder = [];
    for (const f of frames) {
      const s = at.get(f);
      const head = `${fmt(ms(f))} ms · f${fmt(f)}`;
      if (Number.isInteger(f) && Math.round(ms(f) * fps / 1000) === f && (first || ms(f) >= cursorMs)) {
        const d = ms(f) - cursorMs;
        if (first && d === 0) line(`// ---- ${head}`);
        else line(`delay(${fmt(d)}) // ---- ${head}`);
        cursorMs = ms(f);
      } else { line(`atFrame(${fmt(f)}) // ---- ${head}`); cursorMs = ms(f); }
      first = false;
      const startLine = L.length + 1;
      // releases of contacts that began earlier
      for (const { c, i } of s.rel) if (c.start < c.end || (c.start === c.end && false)) emitRelease(c, i);
      for (const { m, i } of s.marks) { line(markStmt(m)); markerOrder.push(i); }
      for (const { n, i } of s.notes) { line(notifyStmt(n)); notifyOrder.push(i); }
      for (const c of chars) {
        const list = s.keys[c.id];
        if (!list) continue;
        const parts = movesOf(c, list);
        emitGroup(parts);
      }
      for (const { c, i } of s.snaps) { line(snapStmt(c, i)); if (!endFramed.has(i)) open.push({ c, i }); contactOrder.push(i); }
      for (const { c, i } of s.rel) if (c.start === c.end) emitRelease(c, i);
      if (s.end) line("end()");
      blocks.push({ f, line: startLine, endLine: L.length });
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
      // the contact the compiler would make from these options; the differences go into raw and drop
      const built = buildContactLike(c, o);
      const raw = {}, drop = [];
      for (const k of Object.keys(c)) { if (k === "id" || k === "off" || k === "rot" || (k === "pos" && c.auto) || (k === "yaw" && c.type === "pin" && c.auto)) continue; if (!same(c[k], built[k])) raw[k] = c[k]; }
      for (const k of Object.keys(built)) if (!(k in c)) drop.push(k);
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
    function markStmt(m) {
      const o = {};
      if (m.kind !== "event") o.kind = m.kind;
      const built = { f: m.f, name: m.name, kind: m.kind !== undefined ? m.kind : "event" };
      const raw = {}, drop = [];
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
      for (const k of Object.keys(n)) if (k !== "id" && !same(n[k], built[k])) raw[k] = n[k];
      for (const k of Object.keys(built)) if (!(k in n)) drop.push(k);
      if (Object.keys(raw).length) o.raw = raw;
      if (drop.length) o.drop = drop;
      return `notify(${sfmt(n.name)}${Object.keys(o).length ? ", " + jfmt(o) : ""})`;
    }
    // the moves of one wrestler on one frame
    function movesOf(c, list) {
      const out = [];
      const byId = {};
      for (const it of list) byId[it.chId] = it;
      // a named position?
      let pose = null;
      if (poses && POSE_IDS.every(id => byId[id])) {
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
        const st = moveStmt(c, byId[chId]);
        if (st.hold) { const k = st.opt; if (!holds.has(k)) holds.set(k, []); holds.get(k).push(st.ref); }
        else out.push(st.text);
      }
      for (const [k, refs] of holds) out.push(`${c.id}.hold(${refs.join(", ")}${k ? ", " + k : ""})`);
      return out;
    }
    function easeOut(e) { return easeName(e); }
    function moveStmt(c, it) {
      const { chId, k, i, keys } = it;
      const o = {};
      if (i > 0 && keys[i - 1].e !== undefined) o.ease = easeOut(keys[i - 1].e);
      if (i === keys.length - 1 && k.e !== undefined) o.leave = easeOut(k.e);
      const raw = {};
      for (const f of Object.keys(k)) if (!["f", "v", "e"].includes(f)) raw[f] = k[f];
      if (Object.keys(raw).length) o.raw = raw;
      const optS = Object.keys(o).length ? ", " + jfmt(o) : "";
      const optOnly = Object.keys(o).length ? jfmt(o) : "";
      const [subject, method] = subjectOf(c.id, chId);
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
        if (sameNum(back, k.v) && withinLimits(chId, k.v)) {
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
    // tracks, drivers, ids and solved offsets
    if (Array.isArray(p.tracks) && p.tracks.length) ex.tracks = p.tracks;
    if (p.drivers !== undefined && !same(p.drivers, { groups: [] })) ex.drivers = p.drivers;
    if (p.app !== "MotionEditor") ex.app = p.app;
    if (p.version !== 2) ex.version = p.version;
    const ids = {};
    if ((p.markers || []).length) ids.markers = markerOrder.map(i => p.markers[i].id);
    if ((p.notifies || []).length) ids.notifies = notifyOrder.map(i => p.notifies[i].id);
    if (Object.keys(ids).length) ex.ids = ids;
    if (contactOrder.length) ex.contacts = contactOrder.map(i => exContacts[i]);
    const isPerm = (order, n) => order.length === n && order.some((x, i) => x !== i);
    const ord = {};
    if (isPerm(contactOrder, contacts.length)) ord.contacts = invPerm(contactOrder);
    if (isPerm(markerOrder, (p.markers || []).length)) ord.markers = invPerm(markerOrder);
    if (isPerm(notifyOrder, (p.notifies || []).length)) ord.notifies = invPerm(notifyOrder);
    if (Object.keys(ord).length) ex.order = ord;
    const std = new Set(["app", "version", "name", "take", "fps", "length", "chars", "contacts", "markers", "tracks", "notifies", "drivers"]);
    const top = {};
    for (const k of Object.keys(p)) if (!std.has(k)) top[k] = p[k];
    if (Object.keys(top).length) ex.top = top;
    const dropTop = ["tracks", "notifies", "drivers", "markers", "contacts", "take"].filter(k => !(k in p));
    if (dropTop.length) ex.drop = dropTop;
    if (rawContacts.length) ex.unsupported = rawContacts.map(i => contacts[i]);
    if (Object.keys(ex).length) {
      line("");
      line("// ---- data the statements above do not show (ids, solved grip offsets, settings); keep it to keep the clip exact");
      line("extras({");
      for (const [k, v] of Object.entries(ex)) {
        if (Array.isArray(v) && v.length > 1) { line(`  ${k}: [`); for (const x of v) line(`    ${jfmt(x)},`); line("  ],"); }
        else if (isObj(v) && Object.keys(v).length > 1 && k !== "top") { line(`  ${k}: {`); for (const [kk, vv] of Object.entries(v)) line(`    ${/^[A-Za-z_$][\w$]*$/.test(kk) ? kk : sfmt(kk)}: ${jfmt(vv)},`); line("  },"); }
        else line(`  ${k}: ${jfmt(v)},`);
      }
      line("})");
    }
    return { text: L.join("\n") + "\n", blocks };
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
  /**
   * Speed and acceleration of the targets the solver follows (hands, feet, pelvis, root) on every frame, against
   * LIMITS. A hand held by a grip is left out while the grip is on. Each finding names the key that ends the
   * segment, so it can be shown on the line that wrote it (map from compile()).
   */
  function plausibility(project, map, opts = {}) {
    const out = [], fps = project.fps, dt = 1 / fps;
    for (const c of project.chars || []) {
      for (const chId of ["pelvis.pos", "hand_l.pos", "hand_r.pos", "foot_l.pos", "foot_r.pos", "root.pos"]) {
        const ch = c.channels && c.channels[chId];
        if (!ch || !ch.keys || ch.keys.length < 2) continue;
        const part = chId.split(".")[0].replace(/_[lr]$/, ""), vmax = LIMITS.speed[part], amax = LIMITS.accel[part];
        const held = f => (project.contacts || []).some(k => k.char === c.id && k.eff === chId.split(".")[0] && k.enabled !== false && f >= k.start - (k.blendIn || 0) && f <= k.end + (k.blendOut || 0));
        const k0 = ch.keys[0].f, k1 = ch.keys[ch.keys.length - 1].f;
        const P = f => evalChannel(ch, null, f, "vec3");
        let prevV = null, worstV = null, worstA = null;
        for (let f = Math.ceil(k0); f + 1 <= k1; f++) {
          const a = P(f), b = P(f + 1), v = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / dt;
          const vel = [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt, (b[2] - a[2]) / dt];
          if (held(f) || held(f + 1)) { prevV = null; continue; }
          if (v > vmax * 1.0001 && (!worstV || v > worstV.v)) worstV = { v, f };
          if (prevV) { const acc = Math.hypot(...vel.map((x, i) => x - prevV[i])) / dt; if (acc > amax && (!worstA || acc > worstA.a)) worstA = { a: acc, f }; }
          prevV = vel;
        }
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
        if (worstV) out.push({ char: c.id, ch: chId, f: worstV.f, keyF: keyAfter(worstV.f), type: "speed", msg: `${c.id}.${chId.split(".")[0]} moves at ${(worstV.v / 100).toFixed(1)} m/s around frame ${worstV.f}, above the human limit of ${(vmax / 100).toFixed(1)} m/s.` });
        if (worstA) out.push({ char: c.id, ch: chId, f: worstA.f, keyF: keyAfter(worstA.f), type: "accel", msg: `${c.id}.${chId.split(".")[0]} accelerates at ${(worstA.a / 100).toFixed(0)} m/s² around frame ${worstA.f}, above the limit of ${(amax / 100).toFixed(0)} m/s².` });
      }
    }
    return map ? out.map(x => ({ ...x, src: lineOfKey(map, x.char, x.ch, x.keyF) })) : out;
  }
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
        for (const n of Object.keys(EFFECTORS[res.eff].methods)) { const d = METHODS[n]; add(n, "method", sigLabel(n, d), d.doc + (d.std ? ` Standard: ${stdText(d)}.` : ""), n + "("); }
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
      case "method": case "wmethod": case "global": {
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
    for (const [p, v] of Object.entries(LIMITS.speed)) l(`| Speed of the ${p} target | ${(v / 100).toFixed(1)} m/s |`);
    for (const [p, v] of Object.entries(LIMITS.accel)) l(`| Acceleration of the ${p} target | ${(v / 100).toFixed(0)} m/s² |`);
    for (const [n, v] of Object.entries(MIN_MS)) l(`| Shortest \`${n}\` | ${v} ms |`);
    l("| Reach (every hand and foot key, and the movements) | a hand target farther from the pelvis than its shoulder offset + arm length (99.5 cm male), a foot farther than its hip offset + leg length (85 cm); the editor's validation measures the exact reach |");
    l("| Joint limits (push, impulse, *By) | swivel ±180°, knee swivel ±120°, shrug -30 to 45°, heel lift -30 to 90°, foot yaw ±180°, fingers 0 to 100 %, torso lean -35 to 85°, turn ±65°, side ±40°, head nod ±60°, turn ±80°, tilt ±45°, wrist flex ±80°, deviation ±35°, twist ±95° |");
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

The decompiler writes movements as the plain keys they made: it does not recognise them, because their keys share channels
with whatever else moves at the same time.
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
node tools/mscript.mjs decompile <clip>.motion.json [--relative] [--out <file>.ms] [--no-poses]
node tools/mscript.mjs compile <script>.ms [--out <file>.motion.json] [--base <project>] [--check [--sex Male|Female]]
node tools/mscript.mjs roundtrip <clip>.motion.json [...] [--relative]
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
its value and ease, the channel properties, the base values, every contact, marker, notify, track and driver, fps, length and
name. What the statements do not show goes into the closing \`extras({...})\`: wrestler settings (when they differ from the
library's), base values that differ from the inferred ones (the first key of each channel, the standard root placement), ids,
the solved grip offsets, tracks and drivers (as data), the order of lists that is not the order of time, and fields of
contacts, markers and notifies that the options do not cover (\`raw\`, \`drop\`). Limits:

- tracks and drivers are kept as data in \`extras\`, not as statements;
- \`pose(NAME)\` and the movements depend on \`tools/poses_base.mjs\` (through the generated table) and on the standards when
  the script is compiled: a script that names a position follows a later change of that position;
- an edit that removes a contact or a notify shifts the ids that \`extras\` gives the later ones (ids are only names);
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
