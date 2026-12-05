/* =====================================================================================
   Motion Editor 1.2: joints and the transform gizmo
   -------------------------------------------------------------------------------------
   1. Every joint of both wrestlers can be selected, in the viewport (a small handle on
      each joint) and in the SCENE tree, and moved with the gizmo:

        trunk   each spine bone, the neck, the clavicles     (besides Root, Pelvis, Chest, Head)
        arms    shoulder (upper arm), elbow (forearm)        (besides the hand: the wrist)
        legs    hip (thigh), knee (calf), toes (ball)        (besides the foot: the ankle)

      The joint handles of the selected wrestler are shown, and those of the other
      wrestler while the pointer is over it; the Controls switch of the viewport bar
      shows or hides them with the other handles. A joint selection keeps the control
      that owns the joint as the selected control (the arm, the leg, the Chest or the
      Head), so the inspector shows that control and the FK BONES section shows the
      joint's bone.

   2. What a drag of a joint writes. A limb is in FK when its IK <-> FK blend is 100 on
      the frame, in IK otherwise. A hand or foot is "held" when an enabled grip or mat
      pin of it acts on the frame.

        Rotate
          spine, neck, clavicle   fk.<bone>.rot (trunk: applied before the limbs are
                                  solved, so hands and feet stay on their targets)
          toes (ball)             fk.<ball>.rot
          shoulder / hip, IK      the whole limb turns about the joint: the hand / foot
                                  target and the elbow / knee swivel are set so that
                                  elbow and hand (knee and ankle) are the start pose
                                  turned about the joint. The foot is carried by the
                                  shin: its yaw takes the turn about the vertical and
                                  fk.<foot>.rot the rest (pitch and roll). Held: only
                                  the swivel changes (the turn about the shoulder-wrist
                                  / hip-ankle line).
          elbow / knee, IK        bends: the target turns about the elbow / knee and the
                                  swivel keeps the elbow / knee where it is (the upper
                                  arm / thigh does not move); the foot is carried as for
                                  the hip. Held: refused.
          Foot, IK                all three axes: the foot yaw and the heel lift follow
                                  the turn as far as they can, and fk.<foot>.rot takes
                                  the rest, so the foot bone turns by the drag. Held (a
                                  contact keeps its yaw): fk.<foot>.rot alone, about the
                                  ankle, which stays.
          any limb bone, FK       fk.<bone>.rot (Hand and Foot too). Held: refused for
                                  the shoulder, elbow, hip and knee.
          Root, Pelvis, Chest, Head, and the Hand in IK: the stock controls.
        Move (translate)
          shoulder                the clavicle turns (fk.<clavicle>.rot) so that the
                                  shoulder moves toward the pointer at the clavicle's
                                  length; in IK the hand stays on its target
          hip                     the pelvis moves (pelvis.pos): both hips, the feet stay
          elbow / knee, IK        the shoulder / hip stays; the elbow / knee goes toward
                                  the pointer at the upper-arm / thigh length and the
                                  limb turns about the shoulder / hip with it (target and
                                  swivel). Held: the swivel only (the elbow / knee moves
                                  round the shoulder-wrist / hip-ankle line).
          elbow / knee, FK        fk.<upper arm / thigh>.rot turns the same way. Held:
                                  refused.
          spine, neck, clavicle, toes: rotate only (as Chest and Head).
          Root, Pelvis, Hand, Foot: the stock controls (the IK target).
        A refused drag writes nothing and says why. Every drag keys by the Auto Key rules
        of the editor (a channel that is animated and has no key on the frame refuses the
        drag; the foot yaw, the heel lift and the fk.<foot>.rot of a leg turn are left as
        they are instead) and is one undo step ("Joint").

        The foot. The solver gives the foot of a leg in IK the orientation Ry(yaw) Rx(heel
        lift), whatever the shin does, and turns the heel lift about the ball. The third
        axis and everything else those two cannot hold is stored in fk.<foot>.rot, the
        three-axis FK rotation that the solver applies to the solved foot (about the
        ankle; the toes are carried). No new channel and no change of the solver: a clip
        without it solves as before. The value is measured: the frame is solved with the
        other values of the drag and e(v') = e(v) * W1^-1 q W0 (W0 the foot at the press,
        W1 the foot solved now, q the turn wanted), which is exact in IK, in FK and in a
        blend, under a pin and beyond the range of the heel lift.

   3. The gizmo. Two toggles in the lower-left corner of the viewport: Translate (arrows)
      and Rotate (rings). Both on shows both around the same centre, like the combined
      widget of Unreal: the arrows inside the rings. Turning off the only one that is on
      switches to the other, so one is always on. W = translate only, E = rotate only,
      Shift+W / Shift+E add or remove the mode. The choice is kept in localStorage
      (motion-editor.gizmo.v1). An element without a mode (Chest, Head, spine, neck,
      clavicles, toes cannot move) shows the mode it has.

      The interactive gizmo is the editor's own TransformControls (vp.tc). In combined
      mode a second instance draws the other mode (it never takes the pointer), and the
      pointer decides which mode vp.tc is in: a handle of the translate gizmo under the
      pointer takes precedence, otherwise a ring. So every check of the other
      extensions on vp.tc (axis, enabled, dragging) stays valid.

   Automation: window.__editor.api.joints (see the README, Automation API).
   Core patches: editor-src/patches/26-jointgizmo.mjs (the SCENE tree, the inspector
   title, K for a joint).
   ===================================================================================== */
(() => {
  "use strict";
  const core = MotionEditor.internals, X = EXT12;
  const { T, ya } = core;
  const app = T, THREE = ya;
  const live = name => (...a) => core[name](...a);
  const listen = live("Ue"), emitCore = live("Ze"), commit = live("$e"), toast = live("at"), el = live("I"), icon = live("Ut"),
    selectControl = live("Kn"), writeLive = live("Vn"), writeValue = live("Cm"), editMode = live("l_"), liveValue = live("ms"),
    markEdit = live("Co"), requestPose = live("Ro"), weightOf = live("lc"), makeState = live("To"), solveState = live("Eo"),
    withOverrides = live("h_"), qmul = live("ft"), qinv = live("Tn"), qrot = live("ct"), eulerToQuat = live("Ar"), quatToEuler = live("Ii"),
    keyChannels = live("Lm");
  const report = (what, err) => console.error(`Motion Editor 1.2 joints: ${what}`, err);

  // ---- constants --------------------------------------------------------------------------------
  const UI_KEY = "motion-editor.gizmo.v1";
  const R_JOINT = 2;                        // cm: radius of a joint handle (times the rig scale)
  const PICK_PX = 10;                       // px: a click this close to a joint handle selects it
  const HOVER_PX = 28;                      // px: margin around the other wrestler that shows its joints
  const SIZE = 0.85;                        // size of the gizmo (as the editor's own)
  const RING = 1.45;                        // the rings of the combined gizmo are this much larger, so they lie outside the arrows
  const RING_R = 0.5, ARROW = [0.3, 0.6];   // radius of a ring and extent of an arrow picker in units of the handle scale (TransformControls)
  const COLOR_SEL = 0x22d3ee;               // the selection colour of the editor (Cu)
  const DEG = Math.PI / 180;
  const MODES = ["translate", "rotate"];
  const other = m => (m === "translate" ? "rotate" : "translate");
  const STOCK = ["root", "pelvis", "torso", "head", "hand_l", "hand_r", "foot_l", "foot_r"];
  const SIDE = { l: "Left", r: "Right" };
  const FK_EPS = 0.002;                     // degrees: fk.<foot>.rot is not written while the other channels of a drag hold the turn this closely
  const KNEE_MISS = 0.5;                    // degrees: a knee further than this from its side has not reached it (the swivel is at its limit)
  const POLE = 0.1;                         // cosine of the pitch below which the yaw of a foot is not defined (toes within 5.7 degrees of straight up or down)

  // ---- small maths ------------------------------------------------------------------------------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mulS = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const norm = a => { const l = len(a); return l > 1e-12 ? mulS(a, 1 / l) : [0, 0, 0]; };
  const perp = (v, axis) => sub(v, mulS(axis, dot(v, axis)));
  const wrap180 = a => ((a % 360) + 540) % 360 - 180;
  const cloneVal = v => (Array.isArray(v) ? v.slice() : v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v);
  // signed angle in degrees from a to b about axis (a and b perpendicular to it)
  const angleAbout = (a, b, axis) => (len(a) < 1e-9 || len(b) < 1e-9 ? 0 : Math.atan2(dot(cross(a, b), axis), dot(a, b)) / DEG);
  const qAxis = (axis, deg) => { const h = deg * DEG / 2, s = Math.sin(h); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(h)]; };
  // the shortest rotation that takes unit vector a to unit vector b
  function qBetween(a, b) {
    const d = dot(a, b);
    if (d < -0.999999) { let ax = cross([1, 0, 0], a); if (len(ax) < 1e-6) ax = cross([0, 1, 0], a); return qAxis(norm(ax), 180); }
    const c = cross(a, b), q = [c[0], c[1], c[2], 1 + d], l = Math.hypot(q[0], q[1], q[2], q[3]);
    return q.map(x => x / l);
  }
  // the turn of q about a unit axis (swing-twist decomposition), degrees in (-180, 180]
  const twistAbout = (q, axis) => wrap180(2 * Math.atan2(dot([q[0], q[1], q[2]], axis), q[3]) / DEG);
  const qNorm = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return q.map(x => x / l); };
  // the angle of a rotation in degrees, exact for small turns
  const qAngle = q => 2 * Math.atan2(Math.hypot(q[0], q[1], q[2]), Math.abs(q[3])) / DEG;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // Euler angles [x, y, z] of the editor (q = Ry(y) Rx(x) Rz(z)): the second triple of the same rotation, and
  // the one of the two that is nearer to ref.
  const eulerAlt = e => [wrap180(180 - e[0]), wrap180(e[1] + 180), wrap180(e[2] + 180)];
  const eulerGap = (a, b) => Math.abs(wrap180(a[0] - b[0])) + Math.abs(wrap180(a[1] - b[1])) + Math.abs(wrap180(a[2] - b[2]));
  const eulerNear = (e, ref) => { const alt = eulerAlt(e); return eulerGap(alt, ref) < eulerGap(e, ref) - 1e-9 ? alt : e; };

  // ---- interface state (not project data) --------------------------------------------------------
  const ui = { translate: true, rotate: false };
  function loadUi() {
    try {
      const v = JSON.parse(localStorage.getItem(UI_KEY) || "null");
      if (v && typeof v.translate === "boolean" && typeof v.rotate === "boolean" && (v.translate || v.rotate)) { ui.translate = v.translate; ui.rotate = v.rotate; }
    } catch { /* a convenience only */ }
  }
  function saveUi() { try { localStorage.setItem(UI_KEY, JSON.stringify({ translate: ui.translate, rotate: ui.rotate })); } catch { /* a convenience only */ } }

  let vp = null, twin = null, group = null, panel = null, started = false;
  let cur = "translate";               // the mode vp.tc is in now
  let forced = null;                   // a mode an API drag asks for
  let hoverCi = null, hoverJoint = null, lastDrag = null;
  const fkNow = {};                    // wrestler id -> bone of the FK BONES section (from the "fk-bone" event)
  let footShown = "";                  // the selected Foot (wrestler id and control) that the FK BONES section has followed

  // ---- joints of a rig ------------------------------------------------------------------------------
  // kind: spine, neck, clavicle, upperarm, lowerarm, thigh, calf, ball. owner: the stock control the joint
  // belongs to (its inspector sections are shown). limb: the IK/FK limb of a limb bone.
  const jointCache = new WeakMap();
  const rigOf = ci => (app.rigs && app.rigs[ci] && app.rigs[ci].rig) || null;
  const LABEL = { spine: "Spine", neck: "Neck", clavicle: "Clavicle", upperarm: "Shoulder", lowerarm: "Elbow", thigh: "Hip", calf: "Knee", ball: "Toes" };
  function jointsOf(ci) {
    const rig = rigOf(ci);
    if (!rig || !rig.skel) return [];
    let list = jointCache.get(rig);
    if (list) return list;
    list = [];
    const names = rig.skel.names, m = rig.map || {};
    const push = (bone, kind, side, label) => {
      if (typeof bone !== "number" || bone < 0 || bone >= names.length) return;
      const owner = kind === "spine" ? "torso" : kind === "neck" ? "head" : ["clavicle", "upperarm", "lowerarm"].includes(kind) ? `hand_${side}` : `foot_${side}`;
      const limb = kind === "upperarm" || kind === "lowerarm" ? `arm_${side}` : kind === "thigh" || kind === "calf" || kind === "ball" ? `leg_${side}` : null;
      list.push({ joint: names[bone], bone, kind, side, label, owner, limb });
    };
    const spine = Array.isArray(m.spine) ? m.spine : [];
    spine.forEach((b, i) => push(b, "spine", null, spine.length > 1 ? `Spine ${i + 1}` : "Spine"));
    push(m.neck, "neck", null, "Neck");
    for (const s of ["l", "r"]) {
      const d = rig.sides && rig.sides[s];
      if (!d) continue;
      for (const k of ["clavicle", "upperarm", "lowerarm", "thigh", "calf", "ball"]) push(d[k], k, s, `${SIDE[s]} ${LABEL[k]}`);
    }
    jointCache.set(rig, list);
    return list;
  }
  const jointOf = (ci, name) => jointsOf(ci).find(j => j.joint === name) || null;
  // the limb of a stock hand or foot control
  const limbOfControl = c => (/^hand_[lr]$/.test(c) ? `arm_${c.slice(-1)}` : /^foot_[lr]$/.test(c) ? `leg_${c.slice(-1)}` : null);

  // ---- IK / FK and contacts on the frame ----------------------------------------------------------------
  function limbFK(ci, limb) {
    if (!limb) return false;
    try { const v = X.compositeAt(ci, `ikfk.${limb}`); return typeof v === "number" && v >= 100; } catch { return false; }
  }
  // An enabled grip or mat pin of effector eff of wrestler ci that acts on the frame, or null.
  function heldBy(ci, eff, frame = app.frame) {
    const c = app.project && app.project.chars[ci];
    if (!c) return null;
    return (app.project.contacts || []).find(k => k && k.char === c.id && k.enabled !== false && k.eff === eff && weightOf(k, frame) > 0) || null;
  }
  const contactName = k => `“${k.name || "contact"}”`;
  // the stock hand or foot control of a limb in pure FK
  const fkEnd = (ci, control) => !!limbOfControl(control) && limbFK(ci, limbOfControl(control));
  // The foot of a stock Foot control: its bone and its channels. fkId is the three-axis FK rotation of the foot
  // bone, which holds what the foot yaw and the heel lift cannot.
  function footOf(ci, control) {
    if (!/^foot_[lr]$/.test(control || "")) return null;
    const rig = rigOf(ci), s = control.slice(-1), d = rig && rig.sides && rig.sides[s];
    if (!d || !d.legL1 || !(d.foot >= 0)) return null;
    const name = rig.skel.names[d.foot];
    return { s, eff: control, bone: d.foot, name, yawId: `${control}.yaw`, rollId: `${control}.roll`, fkId: `fk.${name}.rot` };
  }
  // An enabled contact that holds the yaw of foot eff on the frame (a mat pin does, a grip that stores a yaw), or null.
  function yawHolder(ci, eff, frame = app.frame) {
    const c = app.project && app.project.chars[ci];
    if (!c) return null;
    return (app.project.contacts || []).find(k => k && k.char === c.id && k.enabled !== false && k.eff === eff && k.orient !== false && k.yaw !== undefined && weightOf(k, frame) > 0) || null;
  }
  // true when channel id of wrestler ci holds data (keys or a rest value)
  function holdsData(ci, id) {
    const c = app.project && app.project.chars[ci];
    return !!(c && ((c.channels && c.channels[id]) || (c.base && c.base[id] !== undefined)));
  }

  // ---- what a drag does -----------------------------------------------------------------------------------
  // The modes an element of the scene can be moved in.
  function allowedModes(sel) {
    if (!sel) return [];
    if (sel.joint) {
      const j = jointOf(sel.ci, sel.joint);
      if (!j) return [];
      if (j.kind === "upperarm") { const rig = rigOf(sel.ci), d = rig && rig.sides[j.side]; return d && d.clavicle >= 0 ? ["translate", "rotate"] : ["rotate"]; }
      return ["lowerarm", "thigh", "calf"].includes(j.kind) ? ["translate", "rotate"] : ["rotate"];
    }
    return sel.control === "torso" || sel.control === "head" ? ["rotate"] : ["translate", "rotate"];
  }
  // The modes the gizmo shows for the selection: the toggles, limited to what the element has; an element
  // without the chosen mode shows the mode it has (as the Chest and the Head always did).
  function modesFor(sel = app.sel) {
    const allowed = allowedModes(sel);
    if (forced && allowed.includes(forced)) return [forced];
    const want = MODES.filter(m => ui[m] && allowed.includes(m));
    return want.length ? want : allowed.slice(0, 1);
  }

  // The rule of a drag: { kind, writes, refused, note, optional, brief }.
  //   kind      stock | fk | foot | orbit | twist | bend | swing | swivel | swing-fk | shoulder | hip
  //   optional  the channels of `writes` that are left as they are when the Auto Key rules do not let the
  //             drag write them (the others refuse the drag)
  //   brief     the note in a few words, for the label of the gizmo during the drag (the note when there is none)
  function ruleOf(sel, mode) {
    const ci = sel.ci, rig = rigOf(ci);
    const out = (kind, writes, note, refused = null, optional = [], brief = note) => ({ kind, writes, note, refused, optional, brief });
    if (!rig) return out("none", [], "", "There is no character to move.");
    if (!sel.joint) {
      if (mode === "rotate" && fkEnd(ci, sel.control)) {
        const s = sel.control.slice(-1), bone = rig.skel.names[sel.control.startsWith("hand") ? rig.sides[s].hand : rig.sides[s].foot];
        return out("fk", [`fk.${bone}.rot`], `${limbLabel(limbOfControl(sel.control))} is in FK: the rotation is the FK rotation of ${bone}`, null);
      }
      const F = mode === "rotate" ? footOf(ci, sel.control) : null;
      if (F) {
        // A contact that holds the yaw of the foot (a mat pin): the yaw channel does not act under it, and the
        // heel lift would move the ankle about the ball. The foot turns in place: the FK rotation alone, about
        // the ankle, which stays on the contact.
        const pin = yawHolder(ci, F.eff);
        if (pin) return out("foot", [F.fkId], `${SIDE[F.s]} Foot is held by ${contactName(pin)}, which keeps its place and its yaw: the foot turns about the ankle by the FK rotation of ${F.name} (the Heel Lift of the inspector still raises the heel about the ball)`,
          null, [], `held by ${contactName(pin)}: turns about the ankle (FK rotation)`);
        return out("foot", [F.yawId, F.rollId, F.fkId], `turns the foot about all three axes: the turn about the vertical is the Foot Yaw, the pitch the Heel Lift (about the ball), the rest the FK rotation of ${F.name}`,
          null, [F.yawId, F.rollId], "three axes: yaw, heel lift and FK rotation");
      }
      return out("stock", [], "");
    }
    const j = jointOf(ci, sel.joint);
    if (!j) return out("none", [], "", "This joint is not on the character.");
    const bone = j.joint;
    if (["spine", "neck", "clavicle"].includes(j.kind)) {
      if (mode !== "rotate") return out("none", [], "", `${j.label} can only be rotated.`);
      return out("fk", [`fk.${bone}.rot`], "turns the bone; the limbs are solved after it, so hands and feet stay on their targets");
    }
    if (j.kind === "ball") {
      if (mode !== "rotate") return out("none", [], "", `${j.label} can only be rotated.`);
      return out("fk", [`fk.${bone}.rot`], "turns the toes");
    }
    const arm = j.kind === "upperarm" || j.kind === "lowerarm", s = j.side, d = rig.sides[s];
    const eff = arm ? `hand_${s}` : `foot_${s}`, pinEff = arm ? `elbow_${s}` : `knee_${s}`;
    const fk = limbFK(ci, j.limb), held = heldBy(ci, eff), pinned = heldBy(ci, pinEff);
    const endName = arm ? `${SIDE[s]} Hand` : `${SIDE[s]} Foot`, midName = arm ? `${SIDE[s].toLowerCase()} elbow` : `${SIDE[s].toLowerCase()} knee`;
    const upper = j.kind === "upperarm" || j.kind === "thigh";
    const posId = `${eff}.pos`, swId = `${eff}.swivel`, yawId = arm ? null : `${eff}.yaw`;
    // a leg that turns carries its foot: the foot yaw and the FK rotation of the foot bone (both optional)
    const foot = arm ? null : footOf(ci, eff), carried = arm ? [] : [yawId].concat(foot ? [foot.fkId] : []);
    const ik = (kind, note, brief = note) => (kind === "twist" || kind === "swivel" ? out(kind, [swId], note) : out(kind, [posId, swId].concat(carried), note, null, carried, brief));
    if (mode === "translate") {
      if (j.kind === "upperarm") return out("shoulder", [`fk.${rig.skel.names[d.clavicle]}.rot`], fk ? "the clavicle turns and the arm (FK) goes with it" : "the clavicle turns; the hand stays on its target");
      if (j.kind === "thigh") return out("hip", ["pelvis.pos"], "moves the pelvis: both hips; the feet stay on their targets");
      if (pinned) return out("none", [], "", `The ${midName} is held by ${contactName(pinned)} on this frame and cannot be moved.`);
      if (fk) {
        if (held) return out("none", [], "", `${endName} is held by ${contactName(held)} on this frame. In FK (IK ↔ FK 100 %) moving the ${midName} would pull it off; lower IK ↔ FK or release the contact.`);
        const root = rig.skel.names[arm ? d.upperarm : d.thigh];
        return out("swing-fk", [`fk.${root}.rot`], `FK: turns ${root} so that the ${midName} goes toward the pointer`);
      }
      if (held) return ik("swivel", `${endName} is held by ${contactName(held)}: the ${midName} swivels about the ${arm ? "shoulder–wrist" : "hip–ankle"} line`);
      return ik("swing", `the ${midName} goes toward the pointer; the ${arm ? "arm" : "leg"} turns about the ${arm ? "shoulder" : "hip"}${arm ? "" : " and carries the foot"}`);
    }
    // rotate
    if (pinned) return out("none", [], "", `The ${midName} is held by ${contactName(pinned)} on this frame; ${upper ? "the limb" : "the joint"} cannot turn.`);
    if (fk) {
      if (held) return out("none", [], "", `${endName} is held by ${contactName(held)} on this frame. In FK (IK ↔ FK 100 %) the rotation would pull it off; lower IK ↔ FK or release the contact.`);
      return out("fk", [`fk.${bone}.rot`], `FK: the rotation of ${bone}`);
    }
    if (upper) {
      if (held) return ik("twist", `${endName} is held by ${contactName(held)}: only the ${arm ? "elbow" : "knee"} swivels (the turn about the ${arm ? "shoulder–wrist" : "hip–ankle"} line)`);
      return arm ? ik("orbit", "turns the whole arm about the shoulder (target and swivel)")
        : ik("orbit", "turns the whole leg about the hip (target and swivel); the shin carries the foot (foot yaw and FK rotation of the foot)", "turns the whole leg about the hip; the shin carries the foot");
    }
    if (held) return out("none", [], "", `${endName} is held by ${contactName(held)} on this frame, so the ${midName} cannot bend without letting go. Rotate the ${arm ? "shoulder" : "hip"} instead (it swivels the ${midName}) or release the contact.`);
    return arm ? ik("bend", `bends the ${midName}; the upper arm stays`)
      : ik("bend", `bends the ${midName}; the thigh stays and the shin carries the foot (foot yaw and FK rotation of the foot)`, `bends the ${midName}; the shin carries the foot`);
  }
  const limbLabel = limb => ({ arm_l: "Left Arm", arm_r: "Right Arm", leg_l: "Left Leg", leg_r: "Right Leg" })[limb] || limb;

  // ---- the solve of a drag on the UI thread (as the floor anchor does) ------------------------------------
  function sentOverrides(list, frame) {
    if (!list || !list.length) return null;
    const stub = { busy: true, pending: null, seq: 0, rev: 0, stats: { coalesced: 0 } };
    try { core.nf.prototype.request.call(stub, frame, { quality: "full", overrides: list }); }
    catch (err) { report("the overrides of the drag could not be prepared", err); return list; }
    return stub.pending && Array.isArray(stub.pending.overrides) ? stub.pending.overrides : list;
  }
  // The pose of wrestler d.ci on the frame of the drag: the committed project, the other uncommitted edits
  // and the values `extra` ([[id, value], ...]) of the drag.
  function solvePose(d, extra) {
    const mine = new Set(extra.map(x => x[0]));
    const list = app.live.filter(o => !(o.ci === d.ci && mine.has(o.id)))
      .concat(extra.map(([id, v]) => ({ ci: d.ci, id, v: cloneVal(v), mode: d.modes[id] || "key" })));
    const p = withOverrides(d.compiled, sentOverrides(list, d.frame), d.frame);
    return solveState(makeState(p, d.rigs), d.frame, { quality: "full", diag: false }).poses[d.ci];
  }
  const worldQuat = (rig, P, b) => qmul(P.D[b], rig.skel.quat[b]);
  // fk.<bone>.rot that turns the bone by the world rotation q: e(v') = e(v) * W^-1 q W, W the world rotation of
  // the bone at the start (exact for trunk bones and for limb bones in IK or in pure FK, see editor/solver-ext.js).
  const fkRot = (v0, W0, q) => quatToEuler(qmul(eulerToQuat(v0), qmul(qinv(W0), qmul(q, W0))));

  // ---- a joint drag: begin, update, end -------------------------------------------------------------------
  function refuse(d, message) {
    d.refused = message;
    toast(message, "warn");
    return d;
  }
  function beginJointDrag(sel, mode) {
    const ci = sel.ci, rig = rigOf(ci);
    const d = { jg: true, ci, sel: { ...sel }, mode, frame: app.frame, rig, rigs: app.rigs.map(r => r.rig), compiled: X.compile(app.project), modes: {}, L0: {},
      p0: vp.proxy.position.toArray(), q0: vp.proxy.quaternion.toArray(), writes: [], refused: null, status: "" };
    d.rule = ruleOf(sel, mode);
    d.status = d.rule.note || "";
    if (d.rule.refused) return refuse(d, d.rule.refused);
    if (d.rule.kind === "none") return refuse(d, "This element cannot be moved that way.");
    // the Auto Key rules of the editor, for every channel before anything is written
    d.skip = new Set();
    const optional = d.rule.optional || [];
    for (const id of d.rule.writes) {
      const m = editMode(ci, id);
      if (!m) {
        if (optional.includes(id)) { d.skip.add(id); continue; }                  // left as it is: the foot keeps this value
        const def = X.control(id);
        return refuse(d, `${def ? def.label : id} is animated but has no key on this frame. Turn on Auto Key or key the control (K) first.`);
      }
      d.modes[id] = m;
      d.L0[id] = cloneVal(liveValue(ci, id));
    }
    // a channel of the rule that this drag writes (not one that the Auto Key rules leave as it is), or null
    const written = id => (d.rule.writes.includes(id) && !d.skip.has(id) ? id : null);
    const P = d.P0 = solvePose(d, []);
    d.Rroot = qAxis([0, 1, 0], P.rootYaw || 0);
    const j = sel.joint ? jointOf(ci, sel.joint) : null;
    d.joint = j;
    const kind = d.rule.kind;
    if (kind === "fk") {
      const bone = rig.skel.names.indexOf(d.rule.writes[0].slice(3, -4));
      d.W0 = worldQuat(rig, P, bone);
    } else if (kind === "swing-fk") {
      const arm = j.kind === "lowerarm", sd = rig.sides[j.side], root = arm ? sd.upperarm : sd.thigh;
      d.W0 = worldQuat(rig, P, root); d.S0 = P.pos[root]; d.M0 = P.pos[arm ? sd.lowerarm : sd.calf];
    } else if (kind === "shoulder") {
      const sd = rig.sides[j.side];
      d.W0 = worldQuat(rig, P, sd.clavicle); d.C0 = P.pos[sd.clavicle]; d.U0 = P.pos[sd.upperarm];
    } else if (kind === "foot") {
      // the Foot of a leg in IK: B0 is the orientation the solver gives it from the yaw and the heel lift
      // (Ry(yaw) Rx(heel lift), relative to the rest pose), W0 the world rotation of the foot bone
      const F = footOf(ci, sel.control), e = P.eff && P.eff[F.eff], def = X.control(F.rollId);
      const B0 = e && e.Rf ? e.Rf.slice() : P.D[F.bone].slice(), e0 = quatToEuler(B0);
      d.foot = { bone: F.bone, fkId: F.fkId, yawId: written(F.yawId), rollId: written(F.rollId), B0, e0, prev: e0.slice(), dy: 0, dx: 0,
        min: def && typeof def.min === "number" ? def.min : -30, max: def && typeof def.max === "number" ? def.max : 90 };
      d.W0 = worldQuat(rig, P, F.bone);
    } else if (kind !== "hip" && kind !== "stock") {
      // IK limb: shoulder / hip S, elbow / knee M, wrist / ankle E, the world target T of the position channel
      const arm = j.kind === "upperarm" || j.kind === "lowerarm", sd = rig.sides[j.side], eff = arm ? `hand_${j.side}` : `foot_${j.side}`, e = P.eff && P.eff[eff];
      const F = arm ? null : footOf(ci, eff);
      d.limb = { arm, root: arm ? sd.upperarm : sd.thigh, mid: arm ? sd.lowerarm : sd.calf, end: arm ? sd.hand : sd.foot, k: arm ? sd.sign : -sd.sign,
        posId: `${eff}.pos`, swId: `${eff}.swivel`, yawId: arm ? null : written(`${eff}.yaw`), fkId: F ? written(F.fkId) : null };
      // the foot is carried by the shin: their world rotations at the press
      if (d.limb.fkId) { d.Wend0 = worldQuat(rig, P, d.limb.end); d.Wmid0 = worldQuat(rig, P, d.limb.mid); }
      d.S0 = P.pos[d.limb.root]; d.M0 = P.pos[d.limb.mid]; d.E0 = P.pos[d.limb.end];
      d.T0 = e ? e.T.slice() : d.E0.slice();
      const goal = e ? (arm ? e.T : e.ankle || e.T) : d.E0;
      d.reach = len(sub(goal, d.E0)) < 0.05;          // the end was on its target: the new target is corrected until it is again
      d.yawW0 = e && typeof e.yawW === "number" ? e.yawW : 0;
    }
    return d;
  }

  // The swivel (and, with want.end, the target) that put the mid joint on the side of want.mid and the end
  // at want.end. Each pass solves the frame on the UI thread and corrects by what it measures. miss: how far
  // (degrees about the root-end line) the mid joint was from its side in the last pass, which stays large when
  // the swivel is at its limit.
  function solveLimb(d, want) {
    const L = d.limb;
    let pos = want.pos ? want.pos.slice() : null, sw = (d.L0[L.swId] || 0) + 0, P = null, miss = 0, settled = false;
    const yaw = L.yawId && want.yaw !== undefined ? want.yaw : undefined;
    const solve = () => {
      const extra = [[L.swId, sw]];
      if (pos) extra.push([L.posId, pos]);
      if (yaw !== undefined) extra.push([L.yawId, yaw]);
      if (L.fkId) extra.push([L.fkId, d.L0[L.fkId]]);          // the foot's FK rotation of the press: carryFk measures against it
      return solvePose(d, extra);
    };
    for (let it = 0; it < 6 && !settled; it++) {
      P = solve();
      const S = P.pos[L.root], M = P.pos[L.mid], E = P.pos[L.end], axis = norm(sub(E, S));
      const phi = angleAbout(norm(perp(sub(M, S), axis)), norm(perp(sub(want.mid, S), axis)), axis);
      let err = 0;
      if (pos && want.end && d.reach) { const e = sub(want.end, E); err = len(e); if (err > 1e-4) pos = add(pos, qrot(qinv(d.Rroot), e)); }
      miss = Math.abs(phi);
      settled = miss < 1e-4 && err < 1e-4;
      if (!settled) sw = clampSwivel(L, sw + phi / L.k);
    }
    // The passes ran out (a knee at the limit of its swivel, an IK/FK blend that follows the targets in part): the
    // pose that carryFk measures the foot on is solved once more with the values that are returned.
    if (!settled && L.fkId) P = solve();
    return { pos, sw, yaw, P, miss };
  }
  // fk.<bone>.rot (channel id) that takes a bone to the world rotation q W0, W0 being its world rotation at the
  // press. W1 is its world rotation in a solve with the other values of the drag and the FK rotation of the
  // press, v0. The FK rotation of a bone is applied last and about the bone's own axes (W = B e(v), B what the
  // solve gives the bone without it), so e(v') = e(v0) W1^-1 q W0: exact in IK, in FK and in a blend. Of the
  // two Euler triples of the result the one nearer to v0 is taken. null while the drag has not needed the
  // channel (the other channels hold the turn within FK_EPS degrees), so that it is not keyed for nothing.
  function carryFk(d, id, W0, W1, q) {
    const n = qNorm(qmul(qinv(W1), qmul(q, W0)));
    if (!d.fkUsed && qAngle(n) < FK_EPS) return null;
    d.fkUsed = true;
    const v0 = d.L0[id];
    return eulerNear(quatToEuler(qNorm(qmul(eulerToQuat(v0), n))), v0);
  }
  function clampSwivel(L, v) {
    if (L.arm) return wrap180(v);
    const def = X.control(L.swId);
    return Math.max(def ? def.min : -120, Math.min(def ? def.max : 120, v));
  }
  // The changes of the foot yaw (degrees) to try when the leg turns by q; the first with which the knee reaches
  // its side is taken, and the last otherwise.
  //   1. The part of the turn about the vertical (the twist of q about Y). The rest of the turn, the pitch and
  //      the roll of the foot with the shin, goes to fk.<foot>.rot (carryFk). This split stays steady when the
  //      leg passes the vertical or the knee bends beyond a right angle.
  //   2. The turn of the foot's forward direction about the vertical (0 when it would point nearly straight up
  //      or down), the rule before the foot had its third axis. The knee pole of the solver follows the foot yaw,
  //      so this one can keep the knee swivel within its range where the first does not. It is the only one
  //      without the FK channel (the Auto Key rules leave it), when the foot only turns about the vertical.
  function footYaws(d, q) {
    const f0 = [Math.sin(d.yawW0 * DEG), 0, Math.cos(d.yawW0 * DEG)], f1 = qrot(q, f0);
    const heading = Math.hypot(f1[0], f1[2]) < 0.2 ? 0 : wrap180(Math.atan2(f1[0], f1[2]) / DEG - d.yawW0);
    return d.limb.fkId ? [twistAbout(q, [0, 1, 0]), heading] : [heading];
  }
  // The whole limb turned by q about pivot (orbit, bend, swing).
  function turnLimb(d, q, pivot, mid) {
    const L = d.limb, end = add(pivot, qrot(q, sub(d.E0, pivot))), tgt = add(pivot, qrot(q, sub(d.T0, pivot)));
    const pos = add(d.L0[L.posId], qrot(qinv(d.Rroot), sub(tgt, d.T0)));
    let r = null;
    for (const turn of L.yawId ? footYaws(d, q) : [0]) {
      r = solveLimb(d, { pos, mid, end, yaw: L.yawId ? wrap180(d.L0[L.yawId] + turn) : undefined });
      if (r.miss < KNEE_MISS) break;
    }
    const w = [[L.posId, r.pos], [L.swId, r.sw]];
    if (L.yawId) w.push([L.yawId, r.yaw]);
    if (L.fkId) {
      // the foot is carried by the shin: it keeps the rotation it had relative to the shin at the press. The
      // turn is the one the shin made in the solve (q, but for a knee at the limit of its swivel).
      const turned = qNorm(qmul(worldQuat(d.rig, r.P, L.mid), qinv(d.Wmid0)));
      const fk = carryFk(d, L.fkId, d.Wend0, worldQuat(d.rig, r.P, L.end), turned);
      if (fk) w.push([L.fkId, fk]);
    }
    return w;
  }
  // The Foot of a leg in IK turned by q. The solver gives the foot the orientation B = Ry(yaw) Rx(heel lift), so
  // the yaw and the heel lift take the Euler angles y and x of the turned orientation q B0 (as changes from the
  // press, on the branch of the two Euler triples that continues the drag; the heel lift within its range; the
  // yaw is kept while the toes point within 5.7 degrees of straight up or down, where it is not defined). What
  // they cannot hold (the third axis, a pitch beyond the range of the heel lift, all of the turn of a foot that
  // a contact holds or whose yaw and heel lift the Auto Key rules leave) is measured on the solved frame and
  // stored in fk.<foot>.rot, so the foot bone ends at q times its rotation at the press. The heel lift turns
  // about the ball and the FK rotation about the ankle.
  function turnFoot(d, q) {
    const F = d.foot, w = [];
    let E = quatToEuler(qNorm(qmul(q, F.B0)));
    const alt = eulerAlt(E), gap = c => Math.abs(wrap180(c[1] - F.prev[1])) + Math.abs(wrap180(c[2] - F.prev[2]));
    if (gap(alt) < gap(E)) E = alt;
    if (Math.abs(Math.cos(E[0] * DEG)) > POLE) { F.prev = E; F.dy = wrap180(E[1] - F.e0[1]); }
    F.dx += wrap180(E[0] - F.e0[0] - F.dx);                    // continuous beyond half a turn
    if (F.yawId) w.push([F.yawId, wrap180(d.L0[F.yawId] + F.dy)]);
    if (F.rollId) w.push([F.rollId, clamp(d.L0[F.rollId] + F.dx, F.min, F.max)]);
    const P = solvePose(d, w.concat([[F.fkId, d.L0[F.fkId]]]));
    const fk = carryFk(d, F.fkId, d.W0, worldQuat(d.rig, P, F.bone), q);
    return fk ? w.concat([[F.fkId, fk]]) : w;
  }
  // The values of a drag for a rotation q (world) or a translation v (world, cm) from the start.
  function writesFor(d, { q, v }) {
    const k = d.rule.kind, L = d.limb;
    switch (k) {
      case "fk": return [[d.rule.writes[0], fkRot(d.L0[d.rule.writes[0]], d.W0, q)]];
      case "foot": return turnFoot(d, q);
      case "orbit": return turnLimb(d, q, d.S0, add(d.S0, qrot(q, sub(d.M0, d.S0))));
      case "bend": return turnLimb(d, q, d.M0, d.M0);
      case "twist": {
        const axis = norm(sub(d.E0, d.S0)), mid = add(d.S0, qrot(qAxis(axis, twistAbout(q, axis)), sub(d.M0, d.S0)));
        return [[L.swId, solveLimb(d, { mid }).sw]];
      }
      case "swivel": {
        const axis = norm(sub(d.E0, d.S0)), to = add(d.M0, v), a = perp(sub(d.M0, d.S0), axis), b = perp(sub(to, d.S0), axis);
        const mid = add(d.S0, qrot(qAxis(axis, len(b) > 0.5 ? angleAbout(norm(a), norm(b), axis) : 0), sub(d.M0, d.S0)));
        return [[L.swId, solveLimb(d, { mid }).sw]];
      }
      case "swing": {
        const a = norm(sub(d.M0, d.S0)), b = norm(sub(add(d.M0, v), d.S0)), r = qBetween(a, b);
        return turnLimb(d, r, d.S0, add(d.S0, qrot(r, sub(d.M0, d.S0))));
      }
      case "swing-fk": {
        const r = qBetween(norm(sub(d.M0, d.S0)), norm(sub(add(d.M0, v), d.S0)));
        return [[d.rule.writes[0], fkRot(d.L0[d.rule.writes[0]], d.W0, r)]];
      }
      case "shoulder": {
        const r = qBetween(norm(sub(d.U0, d.C0)), norm(sub(add(d.U0, v), d.C0)));
        return [[d.rule.writes[0], fkRot(d.L0[d.rule.writes[0]], d.W0, r)]];
      }
      case "hip": return [["pelvis.pos", add(d.L0["pelvis.pos"], qrot(qinv(d.Rroot), v))]];
      default: return [];
    }
  }
  function updateJointDrag(d, input) {
    if (d.refused) return;
    d.input = input;
    const w = writesFor(d, input);
    d.writes = w;
    for (const [id, val] of w) writeLive(d.ci, id, val);
  }
  // Release: one undo step ("Joint"). cancel: the values of the drag are dropped.
  function endJointDrag(d, cancel = false) {
    const mine = o => o.ci === d.ci && d.rule && d.rule.writes.includes(o.id);
    const out = { ok: !d.refused, refused: d.refused, ci: d.ci, joint: d.sel.joint || d.sel.control, mode: d.mode, kind: d.rule ? d.rule.kind : null, note: d.status,
      writes: Object.fromEntries((d.writes || []).map(([id, v]) => [id, cloneVal(v)])), input: d.input ? { q: d.input.q || null, v: d.input.v || null } : null, committed: false };
    lastDrag = out;
    if (cancel || d.refused || !d.writes.length || !app.live.some(mine)) {
      if (app.live.some(mine)) { app.live = app.live.filter(o => !mine(o)); requestPose("full"); }
      return out;
    }
    const list = app.live;
    app.live = [];
    for (const o of list) writeValue(o.ci, o.id, o.v);
    commit("joint");
    out.committed = true;
    return out;
  }

  // ---- the viewport: gizmo ---------------------------------------------------------------------------------
  function configure(inst, mode, sel, both = false) {
    inst.setMode(mode);
    inst.setSpace(mode === "rotate" ? "local" : "world");
    inst.setSize(both && mode === "rotate" ? SIZE * RING : SIZE);
    const yawOnly = mode === "rotate" && !sel.joint && sel.control === "root";
    inst.showX = !yawOnly; inst.showZ = !yawOnly; inst.showY = true;
  }
  const combined = () => !!(twin && twin.object);
  // vp.tc takes mode m; the twin shows the other one.
  function swapTo(m) {
    if (m === cur || !vp.tc.object) return;
    cur = m;
    vp.gizmoMode = m;
    configure(vp.tc, m, app.sel, combined());
    if (combined()) configure(twin, other(m), app.sel, true);
    vp.tcHelper.updateMatrixWorld(true);
    vp.dirty = true;
  }
  // The world frame of the selection: { pos, quat } (the proxy of the gizmo is placed there).
  function bufAt(ci, bone, buf = app.pose && app.pose.buf) {
    if (!buf || !vp || !vp.views[ci]) return null;
    const o = vp.offset(ci) + bone * 7;
    return o + 6 < buf.length ? { pos: [buf[o], buf[o + 1], buf[o + 2]], quat: [buf[o + 3], buf[o + 4], buf[o + 5], buf[o + 6]] } : null;
  }
  // rotating: the frame of the rotate gizmo (the arrows of a control are on the world axes).
  function frameOf(sel, rotating = cur === "rotate" || combined()) {
    const ci = sel.ci, rig = rigOf(ci);
    if (!rig) return null;
    if (sel.joint) { const j = jointOf(ci, sel.joint); return j ? bufAt(ci, j.bone) : null; }
    const c = sel.control;
    if (fkEnd(ci, c)) { const s = c.slice(-1); return bufAt(ci, c.startsWith("hand") ? rig.sides[s].hand : rig.sides[s].foot); }
    const pos = vp.controlPos(ci, c);
    return { pos, quat: rotating ? vp.rotState(ci, c).D : [0, 0, 0, 1] };
  }

  function installGizmo() {
    const TC = vp.tc.constructor;
    twin = new TC(vp.activeCam, vp.renderer.domElement);
    twin.enabled = false;                                  // drawn only: vp.tc takes the pointer in both modes
    twin.setSize(SIZE);
    const helper = typeof twin.getHelper === "function" ? twin.getHelper() : twin;
    helper.name = "joint-gizmo-twin";
    vp.tcHelper.add(helper);                               // hidden with the gizmo (contact sheets, Place mode, chain preview)

    const attach0 = vp.attachGizmo;
    vp.effectiveMode = function () { return cur; };
    vp.attachGizmo = function () {
      const sel = app.sel;
      if (!app.pose || !this.views.length || (!sel.joint && sel.control === "root" && !app.rootTravel) || !modesFor(sel).length) {
        this.tc.detach(); twin.detach(); this.label.style.display = "none"; this.dirty = true;
        return;
      }
      const ms = modesFor(sel);
      if (!ms.includes(cur)) cur = ms[0];
      this.gizmoMode = cur;
      twin.camera = this.tc.camera;
      const both = ms.length > 1;
      configure(this.tc, cur, sel, both);
      if (both) { configure(twin, other(cur), sel, true); twin.attach(this.proxy); } else twin.detach();
      this.placeProxy();
      this.tc.attach(this.proxy);
      this.dirty = true;
    };
    vp.attachGizmo.original = attach0;
    vp.setGizmoMode = function (m) { setModes({ translate: m === "translate", rotate: m === "rotate" }); };
    vp.placeProxy = function () {
      if (!app.pose) return;
      const sel = app.sel;
      if (sel.ci >= this.views.length) return;
      const f = frameOf(sel);
      if (!f) return;
      this.proxy.position.set(f.pos[0], f.pos[1], f.pos[2]);
      this.proxy.quaternion.set(f.quat[0], f.quat[1], f.quat[2], f.quat[3]);
      this.proxy.updateMatrixWorld();
    };
    const setView0 = vp.setView;
    vp.setView = function (...args) { const r = setView0.apply(this, args); twin.camera = this.activeCam; return r; };

    // A hand of a limb in pure FK is where the hand is (its IK target is not used).
    const controlPos0 = vp.controlPos;
    vp.controlPos = function (ci, control) {
      if (/^hand_[lr]$/.test(control) && fkEnd(ci, control)) { const rig = rigOf(ci); return this.bonePos(ci, rig.sides[control.slice(-1)].hand); }
      return controlPos0.call(this, ci, control);
    };

    // Drags of joints, of a Hand or Foot in FK and the rotation of a Foot (three axes) are done here; the
    // others by the editor (and tracks.js).
    const start0 = vp.dragStart, move0 = vp.dragMove, end0 = vp.dragEnd;
    vp.dragStart = function () {
      const sel = app.sel;
      if (sel.joint || (cur === "rotate" && (fkEnd(sel.ci, sel.control) || !!footOf(sel.ci, sel.control)))) {
        this.dragging = true;
        try { this.drag = beginJointDrag(sel, cur); }
        catch (err) { report("a joint drag could not start", err); this.drag = { jg: true, refused: `The drag could not start: ${err.message}`, rule: null, writes: [], sel, ci: sel.ci, mode: cur }; }
        markEdit();
        syncLabel();
        return;
      }
      return start0.apply(this, arguments);
    };
    vp.dragMove = function () {
      const d = this.drag;
      if (!d || !d.jg) return move0.apply(this, arguments);
      if (d.refused) {
        this.proxy.position.fromArray(d.p0); this.proxy.quaternion.fromArray(d.q0); this.proxy.updateMatrixWorld();
        return;
      }
      try {
        if (d.mode === "rotate") { const q = this.proxy.quaternion.toArray(); updateJointDrag(d, { q: qNorm(qmul(q, qinv(d.q0))) }); }
        else updateJointDrag(d, { v: sub(this.proxy.position.toArray(), d.p0) });
      } catch (err) { report("a joint drag failed", err); d.refused = `The drag failed: ${err.message}`; toast(d.refused, "error"); }
    };
    vp.dragEnd = function () {
      const d = this.drag;
      if (!d || !d.jg) return end0.apply(this, arguments);
      this.dragging = false; this.drag = null;
      try { endJointDrag(d); } catch (err) { report("a joint drag could not be stored", err); toast(`The drag could not be stored: ${err.message}`, "error"); }
      this.label.style.borderColor = "";
      this.placeProxy();
      refresh();
    };
  }

  // ---- toggles --------------------------------------------------------------------------------------------
  function setModes(next) {
    const t = !!(next && next.translate), r = !!(next && next.rotate);
    ui.translate = t || !r;              // never both off
    ui.rotate = r;
    saveUi();
    syncPanel();
    if (vp) { vp.attachGizmo(); }
    emitCore("gizmo");
    return { ...ui };
  }
  // Turning off the only mode that is on switches to the other one.
  function toggle(mode) {
    const next = { ...ui, [mode]: !ui[mode] };
    if (!next.translate && !next.rotate) next[other(mode)] = true;
    return setModes(next);
  }
  const SVG_T = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<path d="M9.5 14.5H20.5" stroke="#f05252"/><path d="M17.5 11.5l3 3-3 3" stroke="#f05252"/>
<path d="M9.5 14.5V3.5" stroke="#34d058"/><path d="M6.5 6.5l3-3 3 3" stroke="#34d058"/>
<path d="M9.5 14.5L3.5 20.5" stroke="#4f8dff"/><path d="M3.5 16.3v4.2h4.2" stroke="#4f8dff"/></svg>`;
  const SVG_R = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-width="1.8" aria-hidden="true">
<ellipse cx="12" cy="12" rx="9" ry="9" stroke="#4f8dff"/><ellipse cx="12" cy="12" rx="9" ry="3.4" stroke="#34d058"/><ellipse cx="12" cy="12" rx="3.4" ry="9" stroke="#f05252"/></svg>`;
  function buildPanel() {
    panel = el("div.jg-modes", { title: "" });
    const make = (mode, svg, title) => {
      const b = el("button.jg-mode", { type: "button", title, onclick: e => { e.stopPropagation(); toggle(mode); } });
      b.dataset.mode = mode;
      b.innerHTML = svg;
      b.addEventListener("pointerdown", e => e.stopPropagation());
      return b;
    };
    panel.append(
      make("translate", SVG_T, "Translate: arrows on the X (red), Y (green) and Z (blue) axes. W: translate only; Shift+W adds or removes it. With Rotate on as well, both show around the same centre."),
      make("rotate", SVG_R, "Rotate: rings about the X (red), Y (green) and Z (blue) axes. E: rotate only; Shift+E adds or removes it. With Translate on as well, both show around the same centre."));
    vp.host.append(panel);
    syncPanel();
  }
  function syncPanel() {
    if (panel) for (const b of panel.querySelectorAll("button.jg-mode")) { const on = !!ui[b.dataset.mode]; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); }
    // the move / rotate buttons of the viewport bar show the modes that are on
    const seg = document.querySelector(".viewport .vp-bar .seg");
    if (seg) { const [t, r] = seg.querySelectorAll("button"); if (t) t.classList.toggle("on", ui.translate); if (r) r.classList.toggle("on", ui.rotate); if (t) t.title = "Translate only (W); Shift+W adds or removes it"; if (r) r.title = "Rotate only (E); Shift+E adds or removes it"; }
  }

  // ---- joint handles ----------------------------------------------------------------------------------------
  const sphere = new THREE.SphereGeometry(1, 14, 10);
  let meshes = [], meshKey = "";
  function syncMeshes() {
    const key = app.rigs ? app.rigs.map((r, ci) => `${ci}:${r && r.rig ? r.rig.skel.names.length : 0}:${app.project.chars[ci] ? app.project.chars[ci].color : ""}`).join("|") : "";
    if (key === meshKey && meshes.length && group.parent) return;
    for (const m of meshes) { group.remove(m.mesh); m.mesh.material.dispose(); }
    meshes = [];
    (app.project ? app.project.chars : []).forEach((c, ci) => {
      const rig = rigOf(ci), s = (rig && rig.scale) || 1, base = new THREE.Color(c.color || "#8b96a5").lerp(new THREE.Color(0xffffff), 0.6);
      for (const j of jointsOf(ci)) {
        const mesh = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color: base.clone(), transparent: true, opacity: 0.9, depthTest: false, depthWrite: false }));
        mesh.renderOrder = 21; mesh.scale.setScalar(R_JOINT * s); mesh.visible = false;
        mesh.userData = { ci, joint: j.joint, base: base.clone(), jointHandle: true };
        group.add(mesh);
        meshes.push({ ci, j, mesh });
      }
    });
    meshKey = key;
  }
  const shownFor = ci => !!vp && vp.showHandles && (ci === app.sel.ci || ci === hoverCi);
  function placeMeshes(buf) {
    if (!vp) return;
    for (const m of meshes) {
      const f = bufAt(m.ci, m.j.bone, buf);
      if (f) m.mesh.position.set(f.pos[0], f.pos[1], f.pos[2]);
    }
  }
  function styleMeshes() {
    const sel = app.sel;
    for (const m of meshes) {
      const on = m.ci === sel.ci && sel.joint === m.j.joint, hot = hoverJoint && hoverJoint.ci === m.ci && hoverJoint.joint === m.j.joint;
      m.mesh.visible = shownFor(m.ci) && !!app.pose;
      m.mesh.material.color.copy(on ? new THREE.Color(COLOR_SEL) : hot ? new THREE.Color(0xffffff) : m.mesh.userData.base);
      m.mesh.material.opacity = on ? 1 : m.ci === sel.ci ? (hot ? 1 : 0.85) : (hot ? 0.9 : 0.5);
      const s = ((rigOf(m.ci) && rigOf(m.ci).scale) || 1) * R_JOINT * (on ? 1.3 : hot ? 1.25 : 1);
      m.mesh.scale.setScalar(s);
    }
  }
  function refresh() {
    if (!vp || !group) return;
    try {
      if (!group.parent || group.parent !== vp.handleGroup) vp.handleGroup.add(group);
      syncMeshes();
      if (app.pose) placeMeshes(app.pose.buf);
      styleMeshes();
      // the handle of the control that owns a selected joint is not drawn as selected
      if (app.sel.joint) for (const h of vp.handles) if (h.ci === app.sel.ci && h.control === app.sel.control) { h.mesh.material.color.copy(h.mesh.userData.base); h.mesh.material.opacity = 0.85; }
      syncLabel();
    } catch (err) { report("the joint handles could not be drawn", err); }
    vp.dirty = true;
  }

  // ---- screen positions, picking, hover ----------------------------------------------------------------------
  const ndc = new THREE.Vector3();
  function toScreen(p) {
    const cv = vp.renderer.domElement, r = cv.getBoundingClientRect();
    ndc.set(p[0], p[1], p[2]).project(vp.activeCam);
    return { x: r.left + (ndc.x + 1) / 2 * r.width, y: r.top + (1 - ndc.y) / 2 * r.height, front: ndc.z < 1 };
  }
  // The visible joint handle nearest to the page point (x, y) within PICK_PX, the selected wrestler first.
  function jointAt(x, y, cis) {
    let best = null;
    for (const m of meshes) {
      if (!cis.includes(m.ci)) continue;
      const f = bufAt(m.ci, m.j.bone);
      if (!f) continue;
      const s = toScreen(f.pos);
      if (!s.front) continue;
      const dpx = Math.hypot(s.x - x, s.y - y);
      if (dpx > PICK_PX) continue;
      const rank = dpx - (m.ci === app.sel.ci ? 3 : 0);
      if (!best || rank < best.rank) best = { ci: m.ci, joint: m.j.joint, dpx, rank };
    }
    return best;
  }
  // The wrestler (other than the selected one) under the page point: inside the screen box of its bones.
  function wrestlerAt(x, y) {
    if (!app.pose || !vp) return null;
    let found = null;
    app.project.chars.forEach((c, ci) => {
      if (ci === app.sel.ci || found !== null || !vp.views[ci]) return;
      const rig = rigOf(ci);
      if (!rig) return;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, any = false;
      for (let b = 0; b < rig.skel.names.length; b++) {
        const f = bufAt(ci, b);
        if (!f) continue;
        const s = toScreen(f.pos);
        if (!s.front) continue;
        any = true; x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y);
      }
      if (any && x >= x0 - HOVER_PX && x <= x1 + HOVER_PX && y >= y0 - HOVER_PX && y <= y1 + HOVER_PX) found = ci;
    });
    return found;
  }
  function visibleCis(x, y) {
    const out = [app.sel.ci];
    if (!vp.showHandles) return [];
    const h = x === undefined ? hoverCi : wrestlerAt(x, y);
    if (h !== null && h !== undefined && h !== app.sel.ci) out.push(h);
    return out;
  }
  const rayc = new THREE.Raycaster();
  function rayAt(x, y) {
    const r = vp.renderer.domElement.getBoundingClientRect();
    rayc.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1), vp.activeCam);
    return rayc;
  }
  // What a click at the page point selects: { ci, joint } (a joint), { ci, control } (a stock handle, which the
  // editor picks), { pathKey: true } or null. Handles on screen first (the nearer centre wins), then the body
  // under the pointer: its nearest joint or control handle.
  function pickAt(x, y) {
    if (!vp || !app.pose) return null;
    const ray = rayAt(x, y);
    if (vp.pathKeys && vp.pathKeys.length && ray.intersectObjects(vp.pathKeys, false).length) return { pathKey: true };
    const j = jointAt(x, y, visibleCis(x, y));
    const hits = ray.intersectObjects(vp.handles.filter(h => h.mesh.visible).map(h => h.mesh), false);
    if (hits.length) {
      const h = hits.find(i => i.object.userData.ci === app.sel.ci) || hits[0], s = toScreen(h.object.position.toArray());
      if (!j || Math.hypot(s.x - x, s.y - y) <= j.dpx) return { ci: h.object.userData.ci, control: h.object.userData.control };
    }
    if (j) return { ci: j.ci, joint: j.joint };
    let body = null;
    vp.views.forEach((view, ci) => { const c = ray.intersectObject(view.group, true)[0]; if (c && (!body || c.distance < body.hit.distance)) body = { hit: c, ci }; });
    if (!body) return null;
    const p = body.hit.point.toArray();
    let best = null;
    for (const h of vp.handles) {
      if (h.ci !== body.ci || h.control === "root") continue;
      const dd = len(sub(h.mesh.position.toArray(), p));
      if (!best || dd < best.d) best = { d: dd, ci: h.ci, control: h.control };
    }
    for (const jj of jointsOf(body.ci)) {
      const f = bufAt(body.ci, jj.bone);
      if (!f) continue;
      const dd = len(sub(f.pos, p));
      if (!best || dd < best.d) best = { d: dd, ci: body.ci, joint: jj.joint };
    }
    return best ? (best.joint ? { ci: best.ci, joint: best.joint } : { ci: best.ci, control: best.control }) : null;
  }

  function selectJoint(ci, name) {
    if (!app.project || !app.project.chars[ci]) return false;
    if (STOCK.includes(name)) { selectControl(ci, name); return true; }
    const j = jointOf(ci, name);
    if (!j) return false;
    app.sel = { ci, control: j.owner, joint: j.joint };
    X.selectFkBone(ci, j.joint);                     // the FK BONES section follows; emits "selection"
    return true;
  }

  // The gizmo handle under a page point: { mode, axis } or null. The translate gizmo comes first.
  function hitTest(x, y) {
    if (!vp || !vp.tc.object) return null;
    vp.tcHelper.updateMatrixWorld(true);
    const r = vp.renderer.domElement.getBoundingClientRect(), ray = rayc;
    ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1), vp.tc.camera);
    for (const m of MODES) {
      const inst = vp.tc.mode === m ? vp.tc : combined() && twin.mode === m ? twin : null;
      if (!inst) continue;
      const hit = ray.intersectObject(inst._gizmo.picker[m], true).find(i => i.object.visible);
      if (hit) return { mode: m, axis: hit.object.name };
    }
    return null;
  }
  function arbitrate(e) {
    if (!combined() || !vp.tc.object || vp.tc.dragging || vp.tc.enabled === false) return;
    const h = hitTest(e.clientX, e.clientY);
    if (h && h.mode !== cur) swapTo(h.mode);
  }
  let hoverFrame = 0, hoverAt = null, ownCursor = false;
  function hoverNow() {
    hoverFrame = 0;
    if (!hoverAt || !vp) return;
    const { x, y } = hoverAt;
    const h = vp.showHandles ? wrestlerAt(x, y) : null;
    const j = vp.tc.axis === null ? jointAt(x, y, visibleCis(x, y)) : null;
    const nj = j ? { ci: j.ci, joint: j.joint } : null;
    const changed = h !== hoverCi || JSON.stringify(nj) !== JSON.stringify(hoverJoint);
    hoverCi = h; hoverJoint = nj;
    const cv = vp.renderer.domElement;
    if (nj && !cv.style.cursor) { cv.style.cursor = "pointer"; ownCursor = true; }
    else if (!nj && ownCursor) { if (cv.style.cursor === "pointer") cv.style.cursor = ""; ownCursor = false; }
    if (changed) refresh();
  }
  function bindViewport() {
    const cv = vp.renderer.domElement;
    cv.addEventListener("pointermove", e => {
      try { arbitrate(e); } catch (err) { report("the gizmo could not follow the pointer", err); }
      if (e.buttons || vp.dragging) return;
      hoverAt = { x: e.clientX, y: e.clientY };
      if (!hoverFrame) hoverFrame = requestAnimationFrame(hoverNow);
    }, true);
    cv.addEventListener("pointerdown", e => { try { arbitrate(e); } catch (err) { report("the gizmo could not take the press", err); } }, true);
    cv.addEventListener("pointerleave", () => { hoverAt = null; if (hoverCi !== null || hoverJoint) { hoverCi = null; hoverJoint = null; refresh(); } });
    const pick0 = vp.pick;
    vp.pick = function (e) {
      let hit = null;
      try { hit = pickAt(e.clientX, e.clientY); } catch (err) { report("a joint could not be picked", err); }
      if (hit && hit.joint) { selectJoint(hit.ci, hit.joint); return undefined; }
      // a stock handle, or the body nearest to a control: the editor selects it as before
      if (hit && hit.control) { selectControl(hit.ci, hit.control); return undefined; }
      return pick0.apply(this, arguments);              // a key of the path, or nothing
    };
  }

  // ---- label -------------------------------------------------------------------------------------------------
  let dragLabel = null;
  function syncLabel() {
    if (!vp) return;
    const sel = app.sel, d = vp.drag && vp.drag.jg ? vp.drag : null;
    dragLabel = d;
    if (!sel.joint && !d) return;                    // the editor labels its own controls
    const f = sel.joint ? frameOf(sel) : null, j = sel.joint ? jointOf(sel.ci, sel.joint) : null;
    const anchorPos = d ? d.p0 : f && f.pos;
    if (!anchorPos || (sel.joint && !vp.showHandles)) { vp.label.style.display = "none"; return; }
    const s = toScreen(anchorPos), r = vp.renderer.domElement.getBoundingClientRect();
    const name = j ? j.label : ({ hand_l: "Left Hand", hand_r: "Right Hand", foot_l: "Left Foot", foot_r: "Right Foot" })[sel.control] || sel.control;
    vp.label.textContent = d ? `${name}  ·  ${d.refused ? "refused" : (d.rule && d.rule.brief) || d.status}` : name;
    vp.label.style.display = s.front ? "block" : "none";
    vp.label.style.left = s.x - r.left + "px";
    vp.label.style.top = s.y - r.top - 34 + "px";
    vp.label.style.borderColor = d && d.refused ? "#ff4d6d" : "";
  }

  // ---- the inspector: what the gizmo does for the selected joint -----------------------------------------------
  function jointSection(ci) {
    const sel = app.sel;
    if (sel.ci !== ci) return null;
    const j = sel.joint ? jointOf(ci, sel.joint) : null;
    if (!j && !fkEnd(ci, sel.control) && !footOf(ci, sel.control)) return null;
    const rows = [];
    const line = (label, text, bad) => rows.push(el("div.row", null, el("label", null, label), el("div.grow" + (bad ? ".jg-bad" : ".jg-rule"), null, text)));
    if (j) line("Joint", `${j.label} (${j.joint})${j.limb ? ` · ${limbLabel(j.limb)} in ${limbFK(ci, j.limb) ? "FK" : "IK"}` : ""}`);
    for (const m of allowedModes(sel)) {
      const r = ruleOf(sel, m);
      const text = r.refused ? r.refused : r.kind === "stock" ? `moves the IK target (${sel.control}.pos)` : `${r.note}${r.writes.length ? ` (${r.writes.join(", ")})` : ""}`;
      line(m === "rotate" ? "Rotate" : "Move", text, !!r.refused);
    }
    return core.zt("JOINT", rows);
  }

  // ---- automation --------------------------------------------------------------------------------------------
  function entries(ci = app.sel.ci) {
    const rig = rigOf(ci);
    if (!rig || !app.pose) return [];
    const out = [];
    const stockBone = c => ({ root: rig.map.root, pelvis: rig.map.pelvis, torso: rig.chest >= 0 ? rig.chest : rig.map.pelvis, head: rig.map.head,
      hand_l: rig.sides.l.hand, hand_r: rig.sides.r.hand, foot_l: rig.sides.l.foot, foot_r: rig.sides.r.foot })[c];
    for (const c of STOCK) {
      const h = vp.handles.find(x => x.ci === ci && x.control === c), p = h ? h.mesh.position.toArray() : null;
      out.push({ joint: c, stock: true, bone: rig.skel.names[stockBone(c)], label: ({ root: "Root", pelvis: "Pelvis", torso: "Chest", head: "Head", hand_l: "Left Hand", hand_r: "Right Hand", foot_l: "Left Foot", foot_r: "Right Foot" })[c],
        owner: c, modes: allowedModes({ ci, control: c }), world: p, screen: p ? (s => [s.x, s.y])(toScreen(p)) : null, shown: !!(h && h.mesh.visible) });
    }
    for (const j of jointsOf(ci)) {
      const f = bufAt(ci, j.bone), m = meshes.find(x => x.ci === ci && x.j.joint === j.joint);
      out.push({ joint: j.joint, stock: false, bone: j.joint, kind: j.kind, side: j.side, label: j.label, owner: j.owner, limb: j.limb, modes: allowedModes({ ci, joint: j.joint }),
        world: f ? f.pos : null, screen: f ? (s => [s.x, s.y])(toScreen(f.pos)) : null, shown: !!(m && m.mesh.visible) });
    }
    return out;
  }
  // A drag without the pointer: the same code as a drag of the gizmo (begin, one move, end).
  function apiDrag(ci, name, mode, input) {
    if (vp.dragging) return { ok: false, error: "A drag is running." };
    if (!selectJoint(ci, name)) return { ok: false, error: `There is no joint “${name}” on wrestler ${ci}.` };
    if (!allowedModes(app.sel).includes(mode)) return { ok: false, error: `${name} cannot be ${mode === "rotate" ? "rotated" : "moved"}.` };
    forced = mode;
    try {
      vp.attachGizmo();
      if (!vp.tc.object) return { ok: false, error: "The gizmo is not attached (no pose yet)." };
      vp.placeProxy();
      const q0 = vp.proxy.quaternion.toArray(), p0 = vp.proxy.position.toArray();
      vp.dragging = true;
      vp.dragStart();
      const d = vp.drag;
      if (mode === "rotate") { const q = qNorm(qmul(input, q0)); vp.proxy.quaternion.set(q[0], q[1], q[2], q[3]); }
      else vp.proxy.position.set(p0[0] + input[0], p0[1] + input[1], p0[2] + input[2]);
      vp.proxy.updateMatrixWorld();
      vp.dragMove();
      vp.dragEnd();
      if (d && d.jg) return { ...lastDrag };
      return { ok: true, ci, joint: name, mode, kind: "stock", committed: true };
    } finally {
      forced = null;
      vp.attachGizmo();
    }
  }
  function rotation(o = {}) {
    if (Array.isArray(o.quat)) return qNorm(o.quat);
    const axis = norm(o.axis || [0, 1, 0]);
    let q = qAxis(axis, +o.deg || 0);
    if (o.space === "local") { const f = frameOf(app.sel, true); if (f) q = qmul(qmul(f.quat, q), qinv(f.quat)); }
    return q;
  }
  // A page point on a handle of the gizmo: on an arrow (translate) or a ring (rotate) of axis "X", "Y" or "Z",
  // that a press would take (checked with the same test as the pointer).
  function gizmoPoint(mode, axis) {
    if (!vp.tc.object) return null;
    vp.tcHelper.updateMatrixWorld(true);
    const inst = vp.tc.mode === mode ? vp.tc : combined() && twin.mode === mode ? twin : null;
    if (!inst) return null;
    const handle = inst._gizmo.gizmo[mode].children.find(h => h.name === axis);
    if (!handle) return null;
    const s = handle.scale.x, c = vp.proxy.position.toArray(), q = mode === "rotate" ? vp.proxy.quaternion.toArray() : [0, 0, 0, 1];
    const A = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] }[axis];
    if (!A) return null;
    const cands = [];
    if (mode === "translate") { for (const t of [0.75, 0.6, 0.9, 0.45]) cands.push(add(c, mulS(A, ARROW[1] * t * s))); }
    else {
      const ax = qrot(q, A), u = norm(perp(Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], ax)), w = cross(ax, u), r = RING_R * s;
      for (let k = 0; k < 36; k++) { const a = k * 10 * DEG; cands.push(add(c, add(mulS(u, Math.cos(a) * r), mulS(w, Math.sin(a) * r)))); }
    }
    const cen = toScreen(c), cv = vp.renderer.domElement;
    const scored = cands.map(p => toScreen(p)).filter(p => p.front).map(p => ({ p, d: Math.hypot(p.x - cen.x, p.y - cen.y) }));
    if (mode === "rotate") scored.sort((a, b) => b.d - a.d);
    // a point on the canvas (not under a panel) whose neighbours 2 px away take the same handle, so a press
    // there is not on the edge between two handles
    const same = (x, y) => { const h = hitTest(x, y); return !!h && h.mode === mode && h.axis === axis; };
    for (const { p } of scored) {
      if (document.elementFromPoint(p.x, p.y) !== cv) continue;
      if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([dx, dy]) => same(p.x + dx, p.y + dy))) return [p.x, p.y];
    }
    return null;
  }
  function gizmoInfo() {
    const c = vp.tc.object ? toScreen(vp.proxy.position.toArray()) : null;
    return { attached: !!vp.tc.object, mode: vp.tc.object ? vp.tc.mode : null, twin: combined() ? twin.mode : null, combined: combined(), space: vp.tc.space,
      shown: !!vp.tc.object && vp.tcHelper.visible, twinShown: combined() && vp.tcHelper.visible, size: vp.tc.size, twinSize: twin.size,
      center: c ? [c.x, c.y] : null, world: vp.tc.object ? vp.proxy.position.toArray() : null, quat: vp.tc.object ? vp.proxy.quaternion.toArray() : null,
      axis: vp.tc.axis, enabled: vp.tc.enabled !== false, gizmoMode: vp.gizmoMode, effective: vp.effectiveMode(),
      bar: (() => { const seg = document.querySelector(".viewport .vp-bar .seg"), b = seg ? [...seg.querySelectorAll("button")] : []; return { translate: !!(b[0] && b[0].classList.contains("on")), rotate: !!(b[1] && b[1].classList.contains("on")) }; })(),
      panel: panel ? (() => { const r = panel.getBoundingClientRect(), h = vp.host.getBoundingClientRect(); return { left: r.left - h.left, bottom: h.bottom - r.bottom, width: r.width, height: r.height,
        buttons: [...panel.querySelectorAll("button.jg-mode")].map(b => { const q = b.getBoundingClientRect(); return { mode: b.dataset.mode, on: b.classList.contains("on"), x: q.left + q.width / 2, y: q.top + q.height / 2 }; }) }; })() : null };
  }
  function installApi() {
    const api = window.__editor.api;
    api.joints = {
      list: ci => entries(ci === undefined ? app.sel.ci : ci),
      select: (ci, joint) => selectJoint(ci, joint),
      selected: () => { const s = app.sel, j = s.joint ? jointOf(s.ci, s.joint) : null; return { ci: s.ci, joint: s.joint || null, control: s.control, label: j ? j.label : null }; },
      rule: (ci, joint, mode = "rotate") => { const sel = STOCK.includes(joint) ? { ci, control: joint } : { ci, control: (jointOf(ci, joint) || {}).owner, joint }; const r = ruleOf(sel, mode); return { ...r, writes: r.writes.slice() }; },
      rotate: (ci, joint, o = {}) => { if (!selectJoint(ci, joint)) return { ok: false, error: `There is no joint “${joint}”.` }; return apiDrag(ci, joint, "rotate", rotation(o)); },
      translate: (ci, joint, v = [0, 0, 0]) => apiDrag(ci, joint, "translate", [+v[0] || 0, +v[1] || 0, +v[2] || 0]),
      modes: () => ({ ...ui }), setModes, toggle,
      gizmo: gizmoInfo, gizmoPoint, hit: (x, y) => hitTest(x, y), pick: (x, y) => pickAt(x, y),
      lastDrag: () => (lastDrag ? JSON.parse(JSON.stringify(lastDrag)) : null),
      shown: () => meshes.filter(m => m.mesh.visible).map(m => ({ ci: m.ci, joint: m.j.joint })),
      hover: () => ({ ci: hoverCi, joint: hoverJoint }),
    };
    window.__editor.joints = { ui, get twin() { return twin; }, get group() { return group; }, get meshes() { return meshes; }, jointsOf, ruleOf, modesFor, allowedModes, constants: { UI_KEY, R_JOINT, PICK_PX, HOVER_PX, SIZE } };
  }

  // ---- the SCENE tree and the inspector title (editor-src/patches/26-jointgizmo.mjs) ------------------------
  window.MotionEditorJoints = {
    isJoint: key => typeof key === "string" && key.startsWith("joint:"),
    // The groups of the SCENE tree of wrestler ci with the joints: spine bones before the Chest, the neck
    // before the Head, clavicle, shoulder and elbow before each hand, hip and knee before each foot, toes after it.
    tree(ci, list) {
      const js = jointsOf(ci);
      if (!js.length) return list;
      const key = j => "joint:" + j.joint, of = (kind, side) => js.filter(j => j.kind === kind && (side === undefined || j.side === side)).map(key);
      const out = [];
      for (const g of list) {
        const [h, x, kids] = g;
        if (h === "torso") { out.push(...of("spine").map(k => [k, 0]), g); continue; }
        if (h === "head") { out.push(...of("neck").map(k => [k, 0]), g); continue; }
        if (Array.isArray(kids) && (h === "Arms" || h === "Legs")) {
          const next = [];
          for (const c of kids) {
            const s = c.slice(-1);
            if (h === "Arms") next.push(...of("clavicle", s), ...of("upperarm", s), ...of("lowerarm", s), c);
            else next.push(...of("thigh", s), ...of("calf", s), c, ...of("ball", s));
          }
          out.push([h, x, next]);
          continue;
        }
        out.push(g);
      }
      return out;
    },
    leaf(ci, key, depth, search) {
      try {
        const j = jointOf(ci, key.slice(6));
        if (!j) return null;
        if (search && !`${j.label} ${j.joint}`.toLowerCase().includes(search)) return null;
        const on = ci === app.sel.ci && app.sel.joint === j.joint;
        return el("div.node.leaf.jg-leaf" + (on ? ".sel" : ""), { style: { paddingLeft: 30 + depth * 16 + "px" }, title: `${j.label} (${j.joint})`, onclick: () => selectJoint(ci, j.joint) },
          icon("bone", 13), el("span", null, j.label), el("span.jg-bone", null, j.joint));
      } catch (err) { report("a joint of the SCENE tree could not be drawn", err); return null; }
    },
    title() { const s = app.sel, j = s && s.joint ? jointOf(s.ci, s.joint) : null; return j ? j.label : null; },
    // K: the control that owns the joint, and the FK rotation of the joint's bone when the gizmo writes it or it holds data.
    keyIds() {
      const s = app.sel, j = s && s.joint ? jointOf(s.ci, s.joint) : null;
      const groups = /^hand_[lr]$/.test(s.control) ? [s.control, "fingers_" + s.control.slice(-1)] : [s.control];
      const ids = core.Gn.filter(c => groups.includes(c.group)).map(c => c.id);
      const fkBone = j ? j.joint : fkEnd(s.ci, s.control) ? ruleOf(s, "rotate").writes[0].slice(3, -4) : null;
      if (fkBone) {
        const id = `fk.${fkBone}.rot`, c = app.project.chars[s.ci], has = !!(c && ((c.channels && c.channels[id]) || (c.base && c.base[id] !== undefined)));
        const writes = j ? MODES.some(m => allowedModes(s).includes(m) && ruleOf(s, m).writes.includes(id)) : true;
        if (has || writes) ids.push(id);
      }
      // the FK rotation of the foot of a leg (the Foot, the Hip, the Knee or the Toes selected), which holds the
      // part of the foot's turn that the yaw and the heel lift cannot: keyed when it holds data
      const F = footOf(s.ci, s.control);
      if (F && !ids.includes(F.fkId) && holdsData(s.ci, F.fkId)) ids.push(F.fkId);
      return ids;
    },
  };

  // ---- keyboard ------------------------------------------------------------------------------------------------
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !e.shiftKey) return;
    const k = (e.key || "").toLowerCase();
    if (k !== "w" && k !== "e") return;
    const t = e.target, tag = t && t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable) || X.isTypingTarget(e)) return;
    const D = window.__editor.drivers;
    if (D && D.ui && D.ui.place) return;                    // Place mode of the Drivers tab has its own W / E
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) toggle(k === "w" ? "translate" : "rotate");
  }

  const CSS = `
.jg-modes { position: absolute; left: 10px; bottom: 10px; display: flex; z-index: 3; border: 1px solid var(--line2, #343b46); border-radius: 7px; overflow: hidden;
  background: rgba(23, 27, 33, .92); box-shadow: 0 2px 10px rgba(0, 0, 0, .35); }
.jg-modes button.jg-mode { width: 36px; height: 32px; padding: 0; border: 0; border-radius: 0; background: transparent; display: grid; place-items: center; cursor: pointer; }
.jg-modes button.jg-mode + button.jg-mode { border-left: 1px solid var(--line2, #343b46); }
.jg-modes button.jg-mode svg { opacity: .38; transition: opacity .12s; }
.jg-modes button.jg-mode:hover svg { opacity: .75; }
.jg-modes button.jg-mode.on { background: #16303a; box-shadow: inset 0 -2px 0 var(--accent, #22d3ee); }
.jg-modes button.jg-mode.on svg { opacity: 1; }
.tree .jg-leaf .jg-bone { margin-left: 6px; color: var(--dim, #8f99a6); font-size: 11px; opacity: .75; }
.jg-rule { color: var(--dim, #8f99a6); font-size: 12px; line-height: 1.35; }
.jg-bad { color: #fca5a5; font-size: 12px; line-height: 1.35; }
`;

  // ---- start-up --------------------------------------------------------------------------------------------------
  function init() {
    vp = window.__editor.vp;
    if (!vp || !vp.tc) throw new Error("the viewport is missing");
    loadUi();
    document.head.append(el("style", { id: "jointgizmo-css" }, CSS));
    group = new THREE.Group();
    group.name = "joint-handles";
    vp.handleGroup.add(group);
    installGizmo();
    // the handles: rebuilt with the characters, moved with every pose, shown with the Controls switch
    const build0 = vp.buildHandles, refresh0 = vp.refreshHandles, apply0 = vp.applyPose;
    vp.buildHandles = function (...args) { const r = build0.apply(this, args); if (group) this.handleGroup.add(group); meshKey = ""; refresh(); return r; };
    vp.refreshHandles = function (...args) { const r = refresh0.apply(this, args); refresh(); return r; };
    vp.applyPose = function (e, ...rest) { const r = apply0.call(this, e, ...rest); try { if (e && e.buf) { placeMeshes(e.buf); styleMeshes(); } } catch (err) { report("the joint handles could not follow the pose", err); } return r; };
    const rendered0 = vp.onRendered;
    vp.onRendered = function (...args) {
      try { if (app.sel.joint || dragLabel || (vp.drag && vp.drag.jg)) syncLabel(); } catch (err) { report("the joint label failed", err); }
      return typeof rendered0 === "function" ? rendered0.apply(this, args) : undefined;
    };
    bindViewport();
    buildPanel();
    // K keys the joint as well (see keyIds)
    const key0 = core.Io;
    core.Io = function (...args) {
      const foot = app.sel.joint ? null : footOf(app.sel.ci, app.sel.control);       // a Foot whose FK rotation holds data
      if (!app.sel.joint && !fkEnd(app.sel.ci, app.sel.control) && !(foot && holdsData(app.sel.ci, foot.fkId))) return key0.apply(this, args);
      keyChannels(app.sel.ci, window.MotionEditorJoints.keyIds());
      commit("key");
    };
    window.addEventListener("keydown", onKey, true);
    X.on("fk-bone", (ci, bone) => { const c = app.project.chars[ci]; if (c) fkNow[c.id] = bone; });
    X.addInspectorSection("joint", jointSection);
    listen("selection", () => {
      // a joint that is no longer on the character (another rig) is dropped
      if (app.sel.joint && !jointOf(app.sel.ci, app.sel.joint)) { const owner = app.sel.control; app.sel = { ci: app.sel.ci, control: owner }; }
      // the FK BONES section follows a Hand or Foot in FK, whose rotation is its FK rotation
      const s = app.sel, c = app.project.chars[s.ci];
      if (c && !s.joint && fkEnd(s.ci, s.control)) {
        const bone = ruleOf(s, "rotate").writes[0].slice(3, -4);
        if (fkNow[c.id] !== bone) queueMicrotask(() => { if (app.sel.ci === s.ci && app.sel.control === s.control && !app.sel.joint) X.selectFkBone(s.ci, bone); });
      }
      // and a Foot in IK, whose gizmo writes the FK rotation of the foot bone as well: once when it is selected,
      // so that another bone can be chosen in the section while the Foot stays selected
      const F = c && !s.joint && !fkEnd(s.ci, s.control) ? footOf(s.ci, s.control) : null, key = F ? `${c.id}:${s.control}` : "";
      if (F && key !== footShown && fkNow[c.id] !== F.name) queueMicrotask(() => { if (app.sel.ci === s.ci && app.sel.control === s.control && !app.sel.joint) X.selectFkBone(s.ci, F.name); });
      footShown = key;
      syncPanel();
      refresh();
    });
    listen("gizmo", syncPanel);
    listen("models", () => { meshKey = ""; refresh(); });
    listen("project", () => refresh());
    listen("frame", () => refresh());
    installApi();
    started = true;
    vp.attachGizmo();
    refresh();
    emitCore("selection");                                   // the SCENE tree gains the joints
  }

  MotionEditor.register("joints: every joint selectable, translate / rotate / combined gizmo", init);
})();
