/* =====================================================================================
   Motion Editor solver extension 1.2 (loaded before the core)
   -------------------------------------------------------------------------------------
   One function, MotionEditorSolverExt, that extends a copy of the solver. The editor has
   two separately minified copies of the solver: one in the core bundle (UI thread:
   automation API, contact capture, fallback) and one in the Web Worker (viewport, Bake,
   Export). The same source text of this function is applied to both:

     UI thread   editor/ext/core-1.2.js calls MotionEditorSolverExt with the identifiers
                 of the core bundle (bm, Jy, UM, ...).
     Worker      the core prepends MotionEditorSolverExt.toString() to the worker source,
                 and the worker calls it with its own identifiers (xt, Nt, Ut, ...); see
                 WORKER_PATCHES in editor-src/build.mjs.

   The function must therefore be self-contained: it may use only its argument H and
   standard JavaScript (no editor globals, no DOM, no closures over this file).

   What it adds
   ------------
   1. Extended control table. The table of controls becomes a Proxy that also defines

        fk.<bone>.rot   vec3, degrees, default [0,0,0]   local rotation offset of a bone
        fk.<bone>.pos   vec3, cm,      default [0,0,0]   local translation offset of a bone
        ikfk.<limb>     number 0..100, default 0         IK/FK blend of a limb
                        (limb: arm_l, arm_r, leg_l, leg_r; 0 = IK, 100 = FK)
        track.weight    number 0..100, default 100       weight channel of an animation track

      so evaluation, keying, live overrides, sanitising, undo and the clip library accept
      these ids like the stock controls. They are not part of the stock control list.

   2. FK offsets and the IK/FK blend in the solve of one character.

   Axis and Euler convention (also published as EXT12.boneAxes)
   ------------------------------------------------------------
   fk.<bone>.rot = [x, y, z] in degrees is a rotation about the bone's OWN axes, as they
   are in the rest pose of the skeleton: world orientation' = world orientation * q, with
   q = Ry(y) * Rx(x) * Rz(z). This is the Euler order of every other rotation control of
   the editor (intrinsic Y, then X, then Z). [0, 0, 0] leaves the bone unchanged. Children
   of the bone are carried along.

   fk.<bone>.pos = [x, y, z] in cm is added to the bone's local translation, so it is
   expressed in the axes of the PARENT bone (for a bone without a parent: world axes). It
   acts on every bone (design 6b); the bone and its children move, the parent does not.
   The viewport shows the translation of every bone that has such data, and the FBX, GLB
   and baked JSON writers add a translation curve for every bone whose baked local
   translation leaves its rest value (editor/ext/fbx-roundtrip.js). The inspector offers
   the offset for the root and the pelvis (classify().translate below); other bones receive
   it from tracks, drivers, the API or an FBX import (residual fit).

   Order of application
   --------------------
   Trunk bones (pelvis, spine, neck, head, clavicles) are ROTATED before the limbs are
   solved, so hands and feet stay on their IK targets and contacts. The translation of the
   pelvis (fk.pelvis.pos) is applied at the same stage.
   All other bones (root, arms, hands, fingers, legs, feet, toes, unmapped bones) are
   offset AFTER the solve; the bone turns and carries its children, so an effector leaves
   its target. An offset on the root moves the whole solved character rigidly. The
   translation of a trunk bone other than the pelvis (fk.spine_02.pos, fk.head.pos, ...) is
   also applied after the solve: the trunk state of the stock solver has no place for it,
   so the bone and everything below it shift by the offset.

   ikfk.<limb> = 0 keeps the IK result (plus the offsets above). 100 gives pure FK: the
   local rotation of every bone of the limb (upper arm, forearm, hand; thigh, calf, foot,
   toe) is its rest rotation times its fk offset, and the IK target is ignored. Values in
   between interpolate each bone's local rotation spherically between the two poses.

   Diagnostics
   -----------
   The stock solver tests contacts on its IK pose. After the offsets and the blend, every
   hand, foot, elbow and knee that they moved is tested again on the final pose, so a grip
   or pin that FK breaks is reported ("... cannot be held: N cm short"). "Out of reach"
   is dropped for a limb in pure FK. Joint-limit entries still describe the IK pose.

   Without any fk or ikfk data the functions below return the result of the stock solver
   untouched, so bakes and their issue lists are identical to version 1.1.
   ===================================================================================== */
function MotionEditorSolverExt(H) {
  var mul = H.mul, inv = H.inv, rot = H.rot, add = H.add, sub = H.sub, euler = H.euler, slerp = H.slerp, ev = H.ev;
  var LIMBS = ["arm_l", "arm_r", "leg_l", "leg_r"];
  var LIMB_LABELS = { arm_l: "Left Arm", arm_r: "Right Arm", leg_l: "Left Leg", leg_r: "Right Leg" };
  var EFFECTORS = ["hand_l", "hand_r", "foot_l", "foot_r"];        // effector of LIMBS[i]

  // ---- check of the bindings ---------------------------------------------------------------
  // The helpers are passed by their minified names, which differ between the two solver
  // copies. A wrong name would compute nonsense without an error, so each one is tested.
  (function () {
    var s = Math.SQRT1_2, qx = [s, 0, 0, s], qy = [0, s, 0, s];
    var near = function (a, b) {
      if (typeof b === "number") return Math.abs(a - b) < 1e-9;
      if (!a || a.length !== b.length) return false;
      for (var i = 0; i < b.length; i++) if (!(Math.abs(a[i] - b[i]) < 1e-9)) return false;
      return true;
    };
    var line = { keys: [{ f: 0, v: 0 }, { f: 10, v: 10 }], interp: "linear" };
    var checks = [
      ["mul", function () { return near(mul(qx, qy), [0.5, 0.5, 0.5, 0.5]); }],
      ["inv", function () { return near(inv(qx), [-s, 0, 0, s]); }],
      ["rot", function () { return near(rot(qx, [0, 1, 0]), [0, 0, 1]); }],
      ["add", function () { return near(add([1, 2, 3], [4, 5, 6]), [5, 7, 9]); }],
      ["sub", function () { return near(sub([1, 2, 3], [4, 5, 6]), [-3, -3, -3]); }],
      ["euler", function () { return near(euler([90, 0, 0]), qx) && near(euler([0, 0, 90]), [0, 0, s, s]) && near(euler([90, 90, 0]), [0.5, 0.5, -0.5, 0.5]); }],
      ["slerp", function () { return near(slerp([0, 0, 0, 1], qx, 0.5), [Math.sin(Math.PI / 8), 0, 0, Math.cos(Math.PI / 8)]); }],
      ["ev", function () { return near(ev(line, 0, 5, "num"), 5) && near(ev(null, 7, 5, "num"), 7); }],
      ["weight", function () { var c = { start: 2, end: 6, blendIn: 2 }; return near(H.weight(c, 4), 1) && near(H.weight(c, 1), 0.5) && near(H.weight(c, 9), 0); }],
      ["table", function () { return H.table["root.pos"].type === "vec3" && H.table["root.yaw"].type === "num"; }],
      ["bm", function () { return typeof H.bm === "function" && H.bm.length === 5; }],
      ["Jy", function () { return typeof H.Jy === "function" && H.Jy.length === 3; }],
    ];
    for (var i = 0; i < checks.length; i++) {
      var ok = false;
      try { ok = checks[i][1](); } catch (err) { ok = false; }
      if (!ok) throw new Error("Motion Editor solver extension: the binding \"" + checks[i][0] + "\" does not behave as expected. The identifier map in editor-src/build.mjs or editor/ext/core-1.2.js is out of date.");
    }
  })();

  // ---- extended control table ----------------------------------------------------------------
  // Returns what an id of the extension addresses, or null for any other id.
  function parse(id) {
    if (typeof id !== "string") return null;
    if (id === "track.weight") return { kind: "weight" };
    if (id.lastIndexOf("ikfk.", 0) === 0) {
      var limb = id.slice(5);
      return LIMBS.indexOf(limb) >= 0 ? { kind: "ikfk", limb: limb } : null;
    }
    if (id.lastIndexOf("fk.", 0) === 0 && id.length > 7) {
      var tail = id.slice(-4);
      if (tail === ".rot" || tail === ".pos") return { kind: tail.slice(1), bone: id.slice(3, -4) };
    }
    return null;
  }
  var defs = Object.create(null);
  function define(id) {
    var d = defs[id];
    if (d) return d;
    var p = parse(id);
    if (!p) return undefined;
    if (p.kind === "weight") d = { id: id, label: "Track Weight", group: "track", type: "num", def: 100, min: 0, max: 100, step: 1, unit: "%" };
    else if (p.kind === "ikfk") d = { id: id, label: LIMB_LABELS[p.limb] + " IK / FK", group: "fk", type: "num", def: 0, min: 0, max: 100, step: 1, unit: "%", limb: p.limb };
    else if (p.kind === "rot") d = { id: id, label: "FK " + p.bone, group: "fk", type: "vec3", def: [0, 0, 0], min: -180, max: 180, step: 1, unit: "°", labels: ["X", "Y", "Z"], kind: "rot", bone: p.bone };
    else d = { id: id, label: "FK " + p.bone + " offset", group: "fk", type: "vec3", def: [0, 0, 0], step: 0.5, unit: "cm", labels: ["X", "Y", "Z"], kind: "pos", bone: p.bone };
    return (defs[id] = d);
  }
  var stock = H.table;
  H.setTable(new Proxy(stock, {
    get: function (t, k) { var d = t[k]; return d !== undefined || typeof k !== "string" ? d : define(k); },
    has: function (t, k) { return k in t || parse(k) !== null; },
  }));

  // ---- bone classes of a rig (cached per rig object) -------------------------------------
  var rigs = new WeakMap();
  function classify(rig) {
    var r = rigs.get(rig);
    if (r) return r;
    var names = rig.skel.names, par = rig.skel.parent, n = names.length, map = rig.map, i;
    r = {
      index: Object.create(null),          // bone name -> index
      trunk: new Uint8Array(n),            // 1: offset before the limbs are solved
      limbOf: new Int8Array(n),            // index into LIMBS, or -1
      // 1: the bones whose fk.<bone>.pos the inspector offers (root, pelvis, bones without a parent;
      // the stock `translate` flags of the character view). The solver applies fk.<bone>.pos to every
      // bone; the viewport and the exporters follow (editor/ext/fbx-roundtrip.js).
      translate: new Uint8Array(n),
      pelvis: -1,                          // the one bone whose translation is applied before the solve
      limbs: [[], [], [], []],             // bone indices of LIMBS[i], root of the limb first
    };
    var valid = function (b) { return typeof b === "number" && b >= 0; };
    var trunk = function (b) { if (valid(b)) r.trunk[b] = 1; };
    for (i = 0; i < n; i++) { r.index[names[i]] = i; r.limbOf[i] = -1; if (par[i] < 0) r.translate[i] = 1; }
    trunk(map.pelvis); trunk(map.neck); trunk(map.head);
    for (i = 0; i < (map.spine || []).length; i++) trunk(map.spine[i]);
    if (valid(map.root)) r.translate[map.root] = 1;
    if (valid(map.pelvis)) { r.translate[map.pelvis] = 1; r.pelvis = map.pelvis; }
    var chains = [["upperarm", "lowerarm", "hand"], ["thigh", "calf", "foot", "ball"]], sides = ["l", "r"];
    for (var k = 0; k < 2; k++) {
      var side = rig.sides && rig.sides[sides[k]];
      if (!side) continue;
      trunk(side.clavicle);
      for (var j = 0; j < 2; j++) for (i = 0; i < chains[j].length; i++) {
        var b = side[chains[j][i]];
        if (valid(b)) { r.limbOf[b] = j * 2 + k; r.limbs[j * 2 + k].push(b); }
      }
    }
    rigs.set(rig, r);
    return r;
  }

  // ---- FK data of one character on one frame -------------------------------------------------
  // pre = true: rotation offsets of trunk bones and the translation of the pelvis.
  // pre = false: every other offset and the IK/FK blends. Returns null when there is nothing to apply.
  function gather(ch, f, pre) {
    var c = ch.c, rig = ch.rig, chans = c.channels || {}, base = c.base, info = null, out = null, id, k;
    var take = function (id) {
      var p = parse(id);
      if (!p || p.kind === "weight") return;
      var def = define(id), v = ev(chans[id], base && base[id] !== undefined ? base[id] : def.def, f, def.type);
      if (p.kind === "ikfk") {
        if (pre || !(v > 0)) return;
        out = out || { rot: [], pos: [], blend: [0, 0, 0, 0] };
        out.blend[LIMBS.indexOf(p.limb)] = v >= 100 ? 1 : v / 100;
        return;
      }
      info = info || classify(rig);
      var i = info.index[p.bone];
      // Before the solve: rotations of trunk bones and the translation of the pelvis.
      if (i === undefined || (p.kind === "pos" ? i === info.pelvis : info.trunk[i] === 1) !== pre) return;
      if (!v || !(v[0] || v[1] || v[2])) return;
      var sum = v[0] + v[1] + v[2];
      if (sum - sum !== 0) return;                                  // NaN or Infinity: ignored
      out = out || { rot: [], pos: [], blend: [0, 0, 0, 0] };
      if (p.kind === "rot") { var R = rig.skel.quat[i]; out.rot[i] = mul(mul(R, euler(v)), inv(R)); }
      else out.pos[i] = v;
    };
    // "fk." and "ikfk." both have "k" as their second character; no stock control id has.
    for (id in chans) { k = id.charCodeAt(0); if ((k === 102 || k === 105) && id.charCodeAt(1) === 107) take(id); }
    if (base) for (id in base) { k = id.charCodeAt(0); if ((k === 102 || k === 105) && id.charCodeAt(1) === 107 && !chans[id]) take(id); }
    return out;
  }

  // World-space translation of a bone for a local offset v (axes of the parent bone).
  function worldOffset(rig, D, c, v) {
    var p = rig.skel.parent[c];
    return p >= 0 ? rot(D[p], rot(rig.skel.quat[p], v)) : v;
  }

  // The solver stores a pose as D[bone] = world rotation relative to the rest pose. For a bone
  // c with parent p, offset q (about the bone's own axes) and Q = R q R^-1 (R = rest world
  // rotation of c):   D'[c] = E[p] * D[c] * Q,   E[c] = D'[c] * D[c]^-1   (E carries children).
  var Jy0 = H.Jy, bm0 = H.bm;

  // Trunk state (root, pelvis, spine, neck, head, clavicles), evaluated before the limbs.
  H.setJy(function (ch, f, follow) {
    var h = Jy0(ch, f, follow), fk = gather(ch, f, true);
    if (!fk) return h;
    var rig = ch.rig, n = rig.n, par = rig.skel.parent, A = h.A, D0 = new Array(n), D1 = new Array(n), E = new Array(n), c, p, d, q;
    for (c = 0; c < n; c++) {
      p = par[c];
      D0[c] = A[c] || (p >= 0 ? D0[p] : h.Rroot);
      d = p >= 0 && E[p] ? mul(E[p], D0[c]) : D0[c];
      q = fk.rot[c];
      if (q) d = mul(d, q);
      D1[c] = d;
      E[c] = d !== D0[c] ? mul(d, inv(D0[c])) : null;
      if (A[c] || q) A[c] = d;                                     // bones without an entry keep inheriting
    }
    var pel = rig.map.pelvis, head = rig.map.head;
    if (pel >= 0) {
      h.Dpel = A[pel];
      if (fk.pos[pel]) h.pelvisPos = add(h.pelvisPos, worldOffset(rig, D1, pel, fk.pos[pel]));
    }
    if (rig.chest >= 0) h.Dchest = A[rig.chest]; else if (pel >= 0) h.Dchest = A[pel];
    if (head >= 0) h.Dhead = A[head];
    return h;
  });

  // ---- contacts on the final pose -----------------------------------------------------------
  // The stock solver tests every contact on its IK pose, before the offsets and the blend move
  // the limb. For each hand, foot, elbow and knee that they moved (P1[bone] is a new vector),
  // the test is repeated here with the rule of the stock solver: a "contact" entry when the
  // joint ends more than 1 cm from its contact. P is the IK pose, P1 the final one.
  function recheckContacts(S, ci, f, poses, out, P, P1) {
    var rig = S.chars[ci].rig, eff = out.eff || {}, tested = {}, found = [], pins = {};
    var name, e, side, hand, bone, target, gap, i, c, w, other, at;
    var test = function (name, gap, pos, msg) {
      tested[name] = true;
      if (gap > 1) found.push({ type: "contact", eff: name, value: gap, pos: pos, msg: msg, ci: ci });
    };
    var distance = function (a, b) { var d = sub(a, b); return Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); };
    // Hands and feet: the effector against the target that its contacts gave it.
    for (name in eff) {
      e = eff[name]; side = rig.sides[e.s];
      if (!(e.w > 0) || !e.anchor || !side) continue;
      hand = name.lastIndexOf("hand", 0) === 0;
      bone = hand ? side.hand : side.foot;
      target = hand ? e.T : e.ankle;
      if (!(bone >= 0) || !target || P1[bone] === P[bone]) continue;
      gap = distance(P1[bone], target);
      test(name, gap, e.anchor, ((e.contact && e.contact.name) || "contact") + " cannot be held: " + gap.toFixed(1) + " cm short");
    }
    // Elbow and knee pins, collected as the stock solver does: the last active contact of a joint counts.
    for (i = 0; i < S.contacts.length; i++) {
      c = S.contacts[i];
      if (S.byId[c.char] !== ci || !/^(elbow|knee)_[lr]$/.test(c.eff)) continue;
      w = H.weight(c, f);
      if (!(w > 0)) continue;
      if (c.type === "grip") {
        other = poses && poses[S.byId[c.tChar]];
        at = other ? S.chars[S.byId[c.tChar]].rig.attach[c.tBone] : undefined;
        if (at === undefined) continue;
        pins[c.eff] = { pos: add(other.pos[at], rot(other.D[at], c.off || [0, 0, 0])), w: w };
      } else pins[c.eff] = { pos: c.pos, w: w };
    }
    for (name in pins) {
      side = rig.sides[name.slice(-1)];
      bone = !side ? -1 : name.lastIndexOf("elbow", 0) === 0 ? side.lowerarm : side.calf;
      if (!(bone >= 0) || P1[bone] === P[bone]) continue;
      gap = distance(P1[bone], pins[name].pos) * pins[name].w;
      test(name, gap, pins[name].pos, name.slice(0, -2) + " pin missed by " + gap.toFixed(1) + " cm");
    }
    out.diag = (out.diag || []).filter(function (m) { return !(m.type === "contact" && tested[m.eff] === true); }).concat(found);
  }

  // Solve of one character: offsets of the remaining bones and the IK/FK blend on the result.
  H.setBm(function (S, ci, f, poses, opt) {
    var out = bm0(S, ci, f, poses, opt), ch = S.chars[ci], fk = gather(ch, f, false);
    if (!fk) return out;
    var rig = ch.rig, info = classify(rig), n = rig.n, par = rig.skel.parent, D = out.D, P = out.pos;
    var D1 = new Array(n), P1 = new Array(n), E = new Array(n), c, p, e, d, q, g, w, v;
    for (c = 0; c < n; c++) {
      p = par[c];
      e = p >= 0 ? E[p] : null;
      d = e ? mul(e, D[c]) : D[c];                                 // IK result, carried by the parent
      q = fk.rot[c];
      if (q) d = mul(d, q);
      w = info.limbOf[c] >= 0 ? fk.blend[info.limbOf[c]] : 0;
      if (w > 0 && p >= 0) {
        g = q ? mul(D1[p], q) : D1[p];                             // FK pose: rest rotation in the parent, times the offset
        d = w >= 1 ? g : slerp(d, g, w);
      }
      D1[c] = d;
      E[c] = d !== D[c] ? mul(d, inv(D[c])) : null;
      if (p < 0) P1[c] = P[c];
      else if (e) P1[c] = add(P1[p], rot(e, sub(P[c], P[p])));
      else P1[c] = P1[p] !== P[p] ? add(P1[p], sub(P[c], P[p])) : P[c];
      v = fk.pos[c];
      if (v) P1[c] = add(P1[c], worldOffset(rig, D1, c, v));
    }
    var fol = rig.followers || [];
    for (c = 0; c < fol.length; c++) {
      D1[fol[c].bone] = D1[fol[c].target];
      P1[fol[c].bone] = add(P1[fol[c].target], rot(D1[fol[c].target], fol[c].off));
    }
    // A limb in pure FK ignores its IK target, so "target out of reach" does not apply to it.
    if (out.diag && out.diag.length) {
      out.diag = out.diag.filter(function (m) { return !(m.type === "reach" && fk.blend[EFFECTORS.indexOf(m.eff)] >= 1); });
    }
    recheckContacts(S, ci, f, poses, out, P, P1);
    out.D = D1;
    out.pos = P1;
    return out;
  });

  return { LIMBS: LIMBS, EFFECTORS: EFFECTORS, parse: parse, define: define, classify: classify };
}
