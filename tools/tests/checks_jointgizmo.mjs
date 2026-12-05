// Headless checks of the joints and the transform gizmo (editor-src/patches/26-jointgizmo.mjs, editor/ext/jointgizmo.js):
//   node tools/tests/checks_jointgizmo.mjs
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 10600)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work);
//                    the screenshots go to <MOTION_WORK>/jointgizmo
//   MOTION_ONLY      regular expression: run only the groups whose name matches
// Every joint of both wrestlers is selected with a real click (CDP Input) in the viewport and in the SCENE tree;
// shoulder and hip turned in IK (the hand / foot orbits the joint, the bone lengths stay exact), elbow and knee
// bent, the elbow moved with a pinned hand, shoulder and hip moved, FK writes fk.<bone>.rot, trunk bones (each
// spine bone, the neck, the clavicles) turn with the hands and feet on their targets, contacts refuse or limit a
// drag; the Translate / Rotate toggles (combined gizmo, never both off, kept after a reload), W / E and Shift+W /
// Shift+E, undo and redo exact, and the stock controls as before. The foot: ring drags about each of its three axes
// (the foot bone turns by the turn of the pointer; yaw, heel lift and fk.<foot>.rot), a hip turn and a knee bend that
// carry the foot with the shin, a pinned foot, the Auto Key rules, K, the inspector, and a clip without foot FK data
// that solves and exports as before. Prints one PASS or FAIL line per check.
import { Browser, WORK } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
const PORT = +(process.env.MOTION_PORT || 10600);
const ONLY = process.env.MOTION_ONLY ? new RegExp(process.env.MOTION_ONLY, 'i') : null;
const OUT = path.join(WORK, 'jointgizmo');
fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const b = await Browser.launch({ port: PORT });
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const r2 = v => Array.isArray(v) ? v.map(r2) : typeof v === 'number' ? Math.round(v * 100) / 100 : v;
const dist = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
const sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
const add = (a, c) => [a[0] + c[0], a[1] + c[1], a[2] + c[2]];
// q * v * q^-1
const qrot = (q, v) => {
  const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
};
const qmul = (a, c) => [a[3] * c[0] + a[0] * c[3] + a[1] * c[2] - a[2] * c[1], a[3] * c[1] - a[0] * c[2] + a[1] * c[3] + a[2] * c[0], a[3] * c[2] + a[0] * c[1] - a[1] * c[0] + a[2] * c[3], a[3] * c[3] - a[0] * c[0] - a[1] * c[1] - a[2] * c[2]];
const qangle = (a, c) => { const d = Math.abs(a[0] * c[0] + a[1] * c[1] + a[2] * c[2] + a[3] * c[3]); return 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI; };
const turnDeg = q => 2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 180 / Math.PI;
const qconj = q => [-q[0], -q[1], -q[2], q[3]];
// the angle between two rotations in degrees, from the vector part of their difference: exact for small angles
// (qangle has the 0.05 degree resolution of float32 quaternions)
const qdiff = (a, c) => { const r = qmul(qconj(a), c); return 2 * Math.atan2(Math.hypot(r[0], r[1], r[2]), Math.abs(r[3])) * 180 / Math.PI; };
const dot3 = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
const cross3 = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Helpers in the page (window.__j).
function installHelpers() {
  const e = window.__editor, core = MotionEditor.internals, t = window.__j = {};
  t.settle = () => new Promise(res => {
    const t0 = performance.now();
    (function wait() {
      const s = e.app.solver, p = e.app.pose;
      if ((!s.busy && !s.pending && p && p.rev === s.rev && p.frame === e.app.frame) || performance.now() - t0 > 8000) setTimeout(res, 60); else setTimeout(wait, 15);
    })();
  });
  // world positions and rotations of the bones of a wrestler in the pose on screen
  const at = (ci, f) => { const buf = e.app.pose.buf, out = {}; let o = 0; for (let i = 0; i < ci; i++) o += e.app.rigs[i].skel.names.length * 7; e.app.rigs[ci].skel.names.forEach((n, i) => { out[n] = f(buf, o + i * 7); }); return out; };
  t.joints = ci => at(ci, (b, o) => [b[o], b[o + 1], b[o + 2]]);
  t.quats = ci => at(ci, (b, o) => [b[o + 3], b[o + 4], b[o + 5], b[o + 6]]);
  t.rig = ci => { const r = e.app.rigs[ci].rig; return { armL1: r.sides.l.armL1, armL2: r.sides.l.armL2, legL1: r.sides.l.legL1, legL2: r.sides.l.legL2, scale: r.scale }; };
  t.eff = ci => { const x = e.app.pose.extra[ci].eff, o = {}; for (const k of Object.keys(x)) o[k] = x[k].T.slice(); return o; };
  t.text = () => JSON.stringify(e.app.project);
  t.steps = () => { const h = e.api.history(), c = h.entries[h.index]; return { index: h.index, length: h.entries.length, reason: c && c.reason, label: c && c.label }; };
  t.toasts = () => [...document.querySelectorAll('.toasts .toast')].map(x => x.textContent);
  t.clearToasts = () => { for (const x of document.querySelectorAll('.toasts .toast')) x.remove(); };
  t.channel = (ci, id) => { const c = e.app.project.chars[ci]; return { keys: c.channels[id] ? c.channels[id].keys.map(k => [k.f, k.v]) : null, base: c.base[id] }; };
  t.chans = ci => Object.keys(e.app.project.chars[ci].channels).sort();
  // both wrestlers in the rest stance of the first project, without keys, contacts or Body Follow; Auto Key on
  const first = e.api.project();
  t.rest = async () => {
    const p = e.api.project();
    p.name = 'Joint test'; p.chars.forEach((c, i) => { c.channels = {}; c.base = JSON.parse(JSON.stringify(first.chars[i].base)); c.follow = { driver: 'none', allowH: true, allowV: true, allowR: true }; });
    p.contacts = []; p.markers = []; p.tracks = []; p.notifies = [];
    core.T.autoKey = true;
    await e.api.setProject(p, { frame: 0 });
    core.Kn(0, 'pelvis');
    await t.settle();
  };
  t.pin = async (ci, eff) => { core.Ze('pin-toggle', { ci, eff, on: true }); await t.settle(); return e.app.project.contacts.length; };
  // the camera on wrestler ci from an offset (cm)
  t.view = (ci, off = [-150, 40, 120]) => {
    const j = t.joints(ci), p = j.pelvis, v = e.vp;
    v.setView('perspective');
    v.orbit.target.set(p[0], p[1] + 5, p[2]);
    v.camera.position.set(p[0] + off[0], p[1] + off[1], p[2] + off[2]);
    v.orbit.update(); v.dirty = true;
  };
  t.viewport = () => { const r = document.querySelector('.viewport').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; };
  // a screen direction in which a drag of the gizmo handle (mode, axis) moves or turns: the axis on screen
  // (translate), or the screen direction of axis x eye (rotate; the TransformControls measure the turn along it)
  t.dragDir = (mode, axis) => {
    const v = e.vp, T3 = MotionEditor.internals.ya, c = v.proxy.position.clone(), A = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] }[axis];
    let dir = new T3.Vector3(...A);
    if (mode === 'rotate') { dir.applyQuaternion(v.proxy.quaternion); const eye = v.activeCam.position.clone().sub(c).normalize(); dir = dir.cross(eye).normalize(); }
    const cv = v.renderer.domElement.getBoundingClientRect(), s = p => { const q = p.clone().project(v.activeCam); return [cv.left + (q.x + 1) / 2 * cv.width, cv.top + (1 - q.y) / 2 * cv.height]; };
    const a = s(c), b2 = s(c.clone().add(dir.multiplyScalar(10))), d = [b2[0] - a[0], b2[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1;
    return [d[0] / l, d[1] / l];
  };
  // the page point of a joint handle (or of a stock handle)
  t.screen = (ci, joint) => { const j = e.api.joints.list(ci).find(x => x.joint === joint); return j ? j.screen : null; };
  t.treeNode = (ci, joint) => {
    const nodes = [...document.querySelectorAll('.tree .node')];
    let wrestler = -1;
    for (const n of nodes) {
      if (n.classList.contains('char')) { wrestler++; continue; }
      if (wrestler === ci && n.classList.contains('jg-leaf') && n.title.includes(`(${joint})`)) { n.scrollIntoView({ block: 'center' }); const r = n.getBoundingClientRect(); return [r.left + 40, r.top + r.height / 2]; }
    }
    return null;
  };
  t.fkSelect = () => { const s = [...document.querySelectorAll('.insp-body select')].find(x => [...x.options].some(o => o.value === 'pelvis')); return s ? s.value : null; };
  t.title = () => { const b = document.querySelector('.insp-head b'); return b ? b.textContent : ''; };
  // the inspector: the titles of its sections, and the row with a label (its number fields and its text)
  t.sections = () => [...document.querySelectorAll('.insp-body .sec .sec-head')].map(x => x.textContent.trim());
  t.row = label => { const r = [...document.querySelectorAll('.insp-body .row')].find(x => { const l = x.querySelector('label'); return l && l.textContent === label; }); return r ? { inputs: [...r.querySelectorAll('input[type=text]')].map(i => i.value), text: r.textContent } : null; };
  // FNV-1a over the FBX text of both wrestlers of an export of the project on screen (without the time stamp of the header)
  t.exportHash = async () => {
    const ex = await e.api.exportClip({ step: 1 }), names = Object.keys(ex.files).filter(n => /\.fbx$/i.test(n)).sort();
    let h = 0x811c9dc5, n = 0;
    for (const name of names) { const text = String(ex.files[name]).replace(/(\t(?:Year|Month|Day|Hour|Minute|Second|Millisecond): )\d+/g, '$1#'); n += text.length; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); } }
    return { hash: (h >>> 0).toString(16), files: names, chars: n };
  };
}

const H = 'window.__j', J = 'window.__editor.api.joints';
const settle = p => p.eval(`${H}.settle()`);
const shot = async (p, name) => { const file = path.join(OUT, name + '.png'); await p.screenshot(file, await p.eval(`${H}.viewport()`)); return file; };
// Real pointer events (CDP Input).
const mouse = (p, type, [x, y], modifiers = 0) => p.send('Input.dispatchMouseEvent', { type, x, y, modifiers, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : type === 'mousePressed' ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 });
const held = (p, [x, y]) => p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 });
async function click(p, at) { await mouse(p, 'mouseMoved', at); await sleep(80); await mouse(p, 'mousePressed', at); await sleep(20); await mouse(p, 'mouseReleased', at); await sleep(80); }
async function dragPath(p, from, to, { steps = 10 } = {}) {
  await mouse(p, 'mouseMoved', [from[0] - 3, from[1] - 3]); await sleep(40);
  await mouse(p, 'mouseMoved', from); await sleep(80);
  await mouse(p, 'mousePressed', from);
  for (let i = 1; i <= steps; i++) { await held(p, [from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps]); await sleep(25); }
  await mouse(p, 'mouseReleased', to); await sleep(80);
}
// A real drag of the gizmo handle (mode, axis) of the selection by px pixels.
async function dragGizmo(p, mode, axis, px = 40) {
  const at = await p.eval(`${J}.gizmoPoint(${JSON.stringify(mode)}, ${JSON.stringify(axis)})`);
  if (!at) return { ok: false, error: `no screen point on ${mode} ${axis}` };
  const dir = await p.eval(`${H}.dragDir(${JSON.stringify(mode)}, ${JSON.stringify(axis)})`);
  await dragPath(p, at, [at[0] + dir[0] * px, at[1] + dir[1] * px]);
  await settle(p);
  return { ok: true, at, dir };
}
const keyEvt = async (p, k, { shift = false } = {}) => {
  const up = k.toUpperCase(), vk = up.charCodeAt(0), modifiers = shift ? 8 : 0, key = shift ? up : k;
  await p.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code: 'Key' + up, windowsVirtualKeyCode: vk, modifiers });
  await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: 'Key' + up, windowsVirtualKeyCode: vk, modifiers });
  await sleep(80);
};
const group = async (name, fn) => {
  if (ONLY && !ONLY.test(name)) return;
  console.log(`# ${name}`);
  try { await fn(); } catch (e) { failed++; console.log(`FAIL ${name}: stopped: ` + (e.stack || e)); }
};
const KINDS = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'thigh_l', 'calf_l', 'ball_l', 'thigh_r', 'calf_r', 'ball_r'];

let p, FIRST = null;
async function open() {
  p = await b.newPage();
  await p.waitFor('window.__editor && window.__editor.api && window.__editor.api.joints && window.__editor.api.history && window.__editor.api.anchor');
  await p.call(installHelpers);
  await settle(p);
  if (!FIRST) FIRST = await p.eval(`JSON.stringify(window.__editor.api.project())`);          // the project of a fresh editor (the preset Arm Drag)
  await p.eval(`window.__editor.api.anchor.show(false)`);
}
const setModes = (t, r) => p.eval(`${J}.setModes({translate:${t},rotate:${r}})`);
const select = (ci, j) => p.eval(`${J}.select(${ci}, ${JSON.stringify(j)})`);

try {
  await open();

  // ---------------------------------------------------------------------------------------------------------------
  await group('joints are listed', async () => {
    await p.eval(`${H}.rest()`);
    for (const ci of [0, 1]) {
      const list = await p.eval(`${J}.list(${ci})`), names = list.map(j => j.joint);
      ok(`wrestler ${ci ? 'B' : 'A'}: every joint is selectable (16 joints of the trunk and the limbs, and the 8 stock controls)`,
        KINDS.every(k => names.includes(k)) && ['root', 'pelvis', 'torso', 'head', 'hand_l', 'hand_r', 'foot_l', 'foot_r'].every(k => names.includes(k)) && list.length === 24, names.join(' '));
    }
    const tree = await p.eval(`[...document.querySelectorAll('.tree .node')].map(n=>(n.classList.contains('jg-leaf')?'*':'')+n.textContent)`);
    const leaves = tree.filter(t => t.startsWith('*'));
    ok('the SCENE tree lists them for both wrestlers: spine bones before the Chest, the neck before the Head, arm and leg joints in the Arms and Legs groups',
      leaves.length === 32 && tree.indexOf('*Spine 1spine_01') < tree.indexOf('Chest') && tree.indexOf('*Neckneck_01') < tree.indexOf('Head')
      && tree.indexOf('*Left Elbowlowerarm_l') < tree.indexOf('Left Hand') && tree.indexOf('*Left Kneecalf_l') < tree.indexOf('Left Foot') && tree.indexOf('Left Foot') < tree.indexOf('*Left Toesball_l'),
      `${leaves.length} joint leaves`);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('select with the mouse', async () => {
    await p.eval(`${H}.rest()`);
    await setModes(true, false);
    for (const ci of [0, 1]) {
      await p.eval(`MotionEditor.internals.Kn(${1 - ci}, 'pelvis')`);          // the other wrestler is selected first
      const bad = [], done = [];
      for (const joint of KINDS) {
        // a view in which the joint is not covered by another handle
        let at = null;
        for (const off of [[-150, 40, 120], [150, 40, 120], [-150, 60, -120], [150, 60, -120], [-60, 160, 160], [60, 160, -160]]) {
          await p.eval(`${H}.view(${ci}, ${JSON.stringify(off)})`); await sleep(60);
          const s = await p.eval(`${H}.screen(${ci}, ${JSON.stringify(joint)})`);
          if (!s) continue;
          const vr = await p.eval(`${H}.viewport()`);
          if (s[0] < vr.x + 20 || s[0] > vr.x + vr.width - 20 || s[1] < vr.y + 50 || s[1] > vr.y + vr.height - 50) continue;
          const what = await p.eval(`${J}.pick(${s[0]}, ${s[1]})`);
          if (what && what.joint === joint && what.ci === ci) { at = s; break; }
        }
        if (!at) { bad.push(`${joint}: no clear view`); continue; }
        await click(p, at);
        const s = await p.eval(`${J}.selected()`);
        if (s.ci === ci && s.joint === joint) done.push(joint); else bad.push(`${joint} -> ${JSON.stringify(s)}`);
        await p.eval(`MotionEditor.internals.Kn(${1 - ci}, 'pelvis')`);
      }
      ok(`wrestler ${ci ? 'B' : 'A'}: a click on each joint handle selects that joint (spine 1 to 3, neck, clavicles, shoulders, elbows, hips, knees, toes), also while the other wrestler is selected`,
        bad.length === 0 && done.length === KINDS.length, bad.join('; '));
    }
    // the hover of the other wrestler shows its joints; leaving hides them
    await p.eval(`MotionEditor.internals.Kn(0, 'pelvis')`);
    await p.eval(`${H}.view(0, [-150, 60, 260])`); await sleep(80);
    const bJoint = await p.eval(`${H}.screen(1, 'spine_02')`);
    await mouse(p, 'mouseMoved', [bJoint[0], bJoint[1]]); await sleep(150);
    const shownOver = await p.eval(`${J}.shown()`);
    const vr = await p.eval(`${H}.viewport()`);
    await mouse(p, 'mouseMoved', [vr.x + 30, vr.y + vr.height - 70]); await sleep(150);
    const shownAway = await p.eval(`${J}.shown()`);
    ok('the joints of the selected wrestler are shown; those of the other wrestler only while the pointer is over it',
      shownOver.some(s => s.ci === 1) && shownOver.some(s => s.ci === 0) && !shownAway.some(s => s.ci === 1) && shownAway.filter(s => s.ci === 0).length === 16,
      `over B: ${shownOver.filter(s => s.ci === 1).length} of B; away: ${shownAway.filter(s => s.ci === 1).length} of B, ${shownAway.filter(s => s.ci === 0).length} of A`);
    await shot(p, '01_joint_handles');
    // the Controls switch of the viewport bar hides and shows them with the other handles
    const controls = `[...document.querySelectorAll('.vp-bar button')].find(x=>x.textContent==='Controls')`;
    const cb = await p.eval(`(()=>{const r=${controls}.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);
    await click(p, cb);
    const off = await p.eval(`${J}.shown().length`);
    await click(p, cb);
    const on = await p.eval(`${J}.shown().length`);
    ok('the Controls switch hides the joint handles and shows them again', off === 0 && on === 16, `${off} then ${on}`);
    // the SCENE tree: a click on a joint selects it; the inspector names it and its FK BONES section shows the bone
    const node = await p.eval(`${H}.treeNode(1, 'calf_r')`);
    await click(p, node);
    const s = await p.eval(`${J}.selected()`), title = await p.eval(`${H}.title()`), fk = await p.eval(`${H}.fkSelect()`);
    const leaf = await p.eval(`(()=>{const n=[...document.querySelectorAll('.tree .node.sel')];return n.map(x=>x.textContent)})()`);
    ok('a click on a joint of the SCENE tree selects it; the inspector title names the joint and FK BONES follows its bone; only that leaf is marked',
      s.ci === 1 && s.joint === 'calf_r' && s.control === 'foot_r' && /^Right Knee · /.test(title) && fk === 'calf_r' && leaf.length === 1 && leaf[0].startsWith('Right Knee'),
      `${JSON.stringify(s)} "${title}" fk=${fk} marked=${JSON.stringify(leaf)}`);
    const handleSel = await p.eval(`(()=>{const v=window.__editor.vp,h=v.handles.find(x=>x.ci===1&&x.control==='foot_r');return h.mesh.material.color.getHex()===0x22d3ee})()`);
    ok('the handle of the control that owns the joint (Right Foot) is not drawn as selected', !handleSel);
    // a stock control is selected as before, and drops the joint
    await p.eval(`${H}.view(1, [-150, 40, 120])`); await sleep(80);
    const hand = await p.eval(`${H}.screen(1, 'hand_l')`);
    await click(p, hand);
    const s2 = await p.eval(`${J}.selected()`);
    ok('a click on a stock handle (Left Hand) selects that control as before and drops the joint', s2.ci === 1 && s2.control === 'hand_l' && s2.joint === null, JSON.stringify(s2));
  });

  // ---------------------------------------------------------------------------------------------------------------
  const orbitCheck = async (ci, joint, root, mid, end, l1, l2, label) => {
    await p.eval(`${H}.rest()`);
    await setModes(false, true);
    await p.eval(`${H}.view(${ci}, [-150, 40, 120])`);
    await select(ci, joint); await settle(p);
    const j0 = await p.eval(`${H}.joints(${ci})`), s0 = await p.eval(`${H}.steps()`), rig = await p.eval(`${H}.rig(${ci})`);
    let res = null;
    for (const axis of ['X', 'Z', 'Y']) { res = await dragGizmo(p, 'rotate', axis, 36); if (res.ok) break; }
    const d = await p.eval(`${J}.lastDrag()`), j1 = await p.eval(`${H}.joints(${ci})`), s1 = await p.eval(`${H}.steps()`), eff = await p.eval(`${H}.eff(${ci})`);
    const q = d && d.input && d.input.q;
    const S = j0[root], want = n => add(S, qrot(q, sub(j0[n], S)));
    ok(`${label}: a real drag of a ring turns the whole limb (kind orbit; target and swivel written)`, res.ok && d && d.kind === 'orbit' && d.committed && q && turnDeg(q) > 5,
      `${res.error || ''} kind ${d && d.kind}, turn ${q ? r2(turnDeg(q)) : '-'}°, writes ${d ? Object.keys(d.writes).join(', ') : ''}`);
    ok(`${label}: the ${end} orbits the ${root}: it is the start position turned about the joint (within 0.05 cm), the ${mid} too, the ${root} does not move`,
      q && dist(j1[end], want(end)) < 0.05 && dist(j1[mid], want(mid)) < 0.05 && dist(j1[root], S) < 1e-3,
      q ? `${end} ${r2(dist(j1[end], want(end)))} cm, ${mid} ${r2(dist(j1[mid], want(mid)))} cm, moved ${r2(dist(j0[end], j1[end]))} cm` : '');
    ok(`${label}: the bone lengths stay exact and the ${end} is on its target`,
      Math.abs(dist(j1[root], j1[mid]) - l1(rig)) < 1e-3 && Math.abs(dist(j1[mid], j1[end]) - l2(rig)) < 1e-3 && Math.abs(dist(j1[root], j1[end]) - dist(j0[root], j0[end])) < 0.01,
      `${r2(dist(j1[root], j1[mid]))} / ${r2(l1(rig))}, ${r2(dist(j1[mid], j1[end]))} / ${r2(l2(rig))}`);
    ok(`${label}: one undo step "Joint"`, s1.index === s0.index + 1 && s1.reason === 'joint' && s1.label === 'Joint', JSON.stringify(s1));
    return { q, j0, j1, eff };
  };
  await group('rotate the shoulder in IK', async () => {
    await orbitCheck(0, 'upperarm_l', 'upperarm_l', 'lowerarm_l', 'hand_l', r => r.armL1, r => r.armL2, 'A left shoulder');
    await shot(p, '02_shoulder_rotated');
    await orbitCheck(1, 'upperarm_r', 'upperarm_r', 'lowerarm_r', 'hand_r', r => r.armL1, r => r.armL2, 'B right shoulder');
  });
  await group('rotate the hip in IK', async () => {
    const r = await orbitCheck(0, 'thigh_r', 'thigh_r', 'calf_r', 'foot_r', x => x.legL1, x => x.legL2, 'A right hip');
    const d = await p.eval(`${J}.lastDrag()`);
    ok('A right hip: the foot target, the knee swivel, the foot yaw and the FK rotation of the foot are written (the foot turns with the leg about all three axes)',
      d && ['foot_r.pos', 'foot_r.swivel', 'foot_r.yaw', 'fk.foot_r.rot'].every(k => k in d.writes) && Object.keys(d.writes).length === 4, d ? Object.keys(d.writes).join(', ') : '');
    await orbitCheck(1, 'thigh_l', 'thigh_l', 'calf_l', 'foot_l', x => x.legL1, x => x.legL2, 'B left hip');
  });

  // ---------------------------------------------------------------------------------------------------------------
  const bendCheck = async (ci, joint, root, mid, end, label) => {
    await p.eval(`${H}.rest()`);
    await setModes(false, true);
    await p.eval(`${H}.view(${ci}, [-150, 40, 120])`);
    await select(ci, joint); await settle(p);
    const j0 = await p.eval(`${H}.joints(${ci})`);
    let res = null;
    for (const axis of ['X', 'Z', 'Y']) { res = await dragGizmo(p, 'rotate', axis, 30); if (res.ok) break; }
    const d = await p.eval(`${J}.lastDrag()`), j1 = await p.eval(`${H}.joints(${ci})`), q = d && d.input && d.input.q;
    const want = q ? add(j0[mid], qrot(q, sub(j0[end], j0[mid]))) : null;
    ok(`${label}: a ring drag bends the joint: the ${end} turns about the ${mid}, which stays (as do the ${root} and the upper bone)`,
      res.ok && d && d.kind === 'bend' && q && turnDeg(q) > 5 && dist(j1[end], want) < 0.05 && dist(j1[mid], j0[mid]) < 0.05 && dist(j1[root], j0[root]) < 1e-3,
      q ? `turn ${r2(turnDeg(q))}°, ${end} off by ${r2(dist(j1[end], want))} cm, ${mid} moved ${r2(dist(j1[mid], j0[mid]))} cm, ${end} moved ${r2(dist(j1[end], j0[end]))} cm` : (res.error || JSON.stringify(d)));
  };
  await group('bend the elbow and the knee', async () => {
    await bendCheck(0, 'lowerarm_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'A right elbow');
    await bendCheck(1, 'calf_r', 'thigh_r', 'calf_r', 'foot_r', 'B right knee');
    await shot(p, '03_knee_bent');
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('move the elbow with a pinned hand', async () => {
    await p.eval(`${H}.rest()`);
    await p.eval(`${H}.pin(0, 'hand_l')`);
    await setModes(true, false);
    await p.eval(`${H}.view(0, [-150, 40, 120])`);
    await select(0, 'lowerarm_l'); await settle(p);
    const rule = await p.eval(`${J}.rule(0, 'lowerarm_l', 'translate')`);
    const j0 = await p.eval(`${H}.joints(0)`);
    let best = null;
    for (const axis of ['X', 'Y', 'Z']) {
      const before = await p.eval(`${H}.joints(0)`);
      const res = await dragGizmo(p, 'translate', axis, 45);
      const j = await p.eval(`${H}.joints(0)`), d = await p.eval(`${J}.lastDrag()`);
      if (res.ok && d && dist(j.lowerarm_l, before.lowerarm_l) > 1) { best = { j, d }; break; }
    }
    const j1 = best && best.j, d = best && best.d;
    ok('the rule says: the elbow swivels about the shoulder–wrist line, only the swivel is written', rule.kind === 'swivel' && JSON.stringify(rule.writes) === '["hand_l.swivel"]', JSON.stringify(rule));
    ok('a real drag of an arrow moves the elbow (more than 1 cm); the pinned hand stays within 0.5 cm; only hand_l.swivel changed',
      !!best && d.kind === 'swivel' && Object.keys(d.writes).join() === 'hand_l.swivel' && dist(j1.hand_l, j0.hand_l) < 0.5 && dist(j1.lowerarm_l, j0.lowerarm_l) > 1,
      best ? `elbow moved ${r2(dist(j1.lowerarm_l, j0.lowerarm_l))} cm, hand ${r2(dist(j1.hand_l, j0.hand_l))} cm` : 'no drag moved the elbow');
    ok('the shoulder stays and the lengths are exact', !!best && dist(j1.upperarm_l, j0.upperarm_l) < 1e-3 && Math.abs(dist(j1.upperarm_l, j1.lowerarm_l) - dist(j0.upperarm_l, j0.lowerarm_l)) < 1e-3);
    // rotating the elbow while the hand is held is refused; rotating the shoulder only swivels
    await setModes(false, true);
    await p.eval(`${H}.clearToasts()`);
    const t0 = await p.eval(`${H}.text()`), s0 = await p.eval(`${H}.steps()`);
    const r = await p.eval(`${J}.rotate(0, 'lowerarm_l', {axis:[1,0,0], deg:25})`);
    const t1 = await p.eval(`${H}.text()`), s1 = await p.eval(`${H}.steps()`), toasts = await p.eval(`${H}.toasts()`);
    ok('a turn of the elbow while the hand is held is refused with a message; nothing changes and no undo step is added',
      r.ok === false && /held by “Left hand pin”|held by/.test(r.refused || '') && t1 === t0 && s1.index === s0.index && toasts.some(x => /cannot bend/.test(x)), `${r.refused} | ${toasts.join(' / ')}`);
    await select(0, 'upperarm_l'); await settle(p);
    const j2 = await p.eval(`${H}.joints(0)`);
    let res = null;
    for (const axis of ['X', 'Z', 'Y']) { res = await dragGizmo(p, 'rotate', axis, 36); if (res.ok) break; }
    const d2 = await p.eval(`${J}.lastDrag()`), j3 = await p.eval(`${H}.joints(0)`);
    ok('a ring drag of the shoulder while the hand is held only swivels the elbow: the hand stays within 0.5 cm',
      res.ok && d2.kind === 'twist' && Object.keys(d2.writes).join() === 'hand_l.swivel' && dist(j3.hand_l, j2.hand_l) < 0.5,
      `kind ${d2.kind}, hand ${r2(dist(j3.hand_l, j2.hand_l))} cm, elbow ${r2(dist(j3.lowerarm_l, j2.lowerarm_l))} cm`);
    await shot(p, '04_elbow_pinned_hand');
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('move the elbow, shoulder and hip', async () => {
    await p.eval(`${H}.rest()`);
    await p.eval(`${H}.view(0, [-150, 40, 120])`);
    let j0 = await p.eval(`${H}.joints(0)`);
    let r = await p.eval(`${J}.translate(0, 'lowerarm_r', [0, 8, -6])`); await settle(p);
    let j1 = await p.eval(`${H}.joints(0)`);
    const want = add(j0.upperarm_r, (v => { const l = Math.hypot(...v); return v.map(x => x / l * dist(j0.upperarm_r, j0.lowerarm_r)); })(sub(add(j0.lowerarm_r, [0, 8, -6]), j0.upperarm_r)));
    ok('elbow (free hand): it goes toward the point at the upper-arm length; the shoulder stays, the forearm turns with it (target and swivel)',
      r.ok && r.kind === 'swing' && dist(j1.lowerarm_r, want) < 0.05 && dist(j1.upperarm_r, j0.upperarm_r) < 1e-3 && Math.abs(dist(j1.lowerarm_r, j1.hand_r) - dist(j0.lowerarm_r, j0.hand_r)) < 1e-3
      && Math.abs(dist(j1.upperarm_r, j1.hand_r) - dist(j0.upperarm_r, j0.hand_r)) < 0.01, `elbow off ${r2(dist(j1.lowerarm_r, want))} cm, hand moved ${r2(dist(j1.hand_r, j0.hand_r))} cm`);
    j0 = j1;
    r = await p.eval(`${J}.translate(0, 'upperarm_l', [0, 6, 0])`); await settle(p);
    j1 = await p.eval(`${H}.joints(0)`);
    const eff = await p.eval(`${H}.eff(0)`);
    ok('shoulder: the clavicle turns (fk.clavicle_l.rot); the shoulder rises at the clavicle length, the hand stays on its target',
      r.ok && r.kind === 'shoulder' && Object.keys(r.writes).join() === 'fk.clavicle_l.rot' && j1.upperarm_l[1] - j0.upperarm_l[1] > 2
      && Math.abs(dist(j1.clavicle_l, j1.upperarm_l) - dist(j0.clavicle_l, j0.upperarm_l)) < 1e-3 && dist(j1.clavicle_l, j0.clavicle_l) < 1e-3 && dist(j1.hand_l, eff.hand_l) < 0.05,
      `shoulder up ${r2(j1.upperarm_l[1] - j0.upperarm_l[1])} cm, hand to target ${r2(dist(j1.hand_l, eff.hand_l))} cm`);
    j0 = j1;
    r = await p.eval(`${J}.translate(0, 'thigh_l', [3, -4, 2])`); await settle(p);
    j1 = await p.eval(`${H}.joints(0)`);
    ok('hip: the pelvis moves by the drag (both hips); the feet stay where they are',
      r.ok && r.kind === 'hip' && Object.keys(r.writes).join() === 'pelvis.pos' && dist(sub(j1.thigh_l, j0.thigh_l), [3, -4, 2]) < 1e-3 && dist(sub(j1.thigh_r, j0.thigh_r), [3, -4, 2]) < 1e-3
      && dist(j1.foot_l, j0.foot_l) < 0.05 && dist(j1.foot_r, j0.foot_r) < 0.05, `hip moved ${r2(sub(j1.thigh_l, j0.thigh_l))}, feet ${r2(dist(j1.foot_l, j0.foot_l))} / ${r2(dist(j1.foot_r, j0.foot_r))} cm`);
    // a knee moved with a real drag of an arrow
    await setModes(true, false);
    await select(1, 'calf_l'); await p.eval(`${H}.view(1, [-150, 40, 120])`); await settle(p);
    j0 = await p.eval(`${H}.joints(1)`);
    let res = null;
    for (const axis of ['Z', 'X']) { res = await dragGizmo(p, 'translate', axis, 35); if (res.ok) break; }
    const d = await p.eval(`${J}.lastDrag()`); j1 = await p.eval(`${H}.joints(1)`);
    ok('knee (B): a real drag of an arrow moves the knee at the thigh length; the hip stays, the shin keeps its length',
      res.ok && d.kind === 'swing' && dist(j1.calf_l, j0.calf_l) > 1 && dist(j1.thigh_l, j0.thigh_l) < 1e-3 && Math.abs(dist(j1.thigh_l, j1.calf_l) - dist(j0.thigh_l, j0.calf_l)) < 1e-3
      && Math.abs(dist(j1.calf_l, j1.foot_l) - dist(j0.calf_l, j0.foot_l)) < 1e-3, `knee moved ${r2(dist(j1.calf_l, j0.calf_l))} cm`);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('FK writes fk.<bone>.rot', async () => {
    await p.eval(`${H}.rest()`);
    await p.eval(`(()=>{const c=window.__editor.app.project.chars[0];c.base['ikfk.arm_l']=100;c.base['ikfk.leg_r']=100;MotionEditor.internals.$e('test')})()`);
    await settle(p);
    await setModes(false, true);
    await p.eval(`${H}.view(0, [-150, 40, 120])`);
    for (const [joint, label] of [['upperarm_l', 'shoulder'], ['lowerarm_l', 'elbow'], ['thigh_r', 'hip'], ['calf_r', 'knee']]) {
      await select(0, joint); await settle(p);
      const w0 = (await p.eval(`${H}.quats(0)`))[joint], j0 = await p.eval(`${H}.joints(0)`);
      let res = null;
      for (const axis of ['X', 'Z', 'Y']) { res = await dragGizmo(p, 'rotate', axis, 30); if (res.ok) break; }
      const d = await p.eval(`${J}.lastDrag()`), w1 = (await p.eval(`${H}.quats(0)`))[joint], j1 = await p.eval(`${H}.joints(0)`), ch = await p.eval(`${H}.channel(0, 'fk.${joint}.rot')`);
      const q = d && d.input && d.input.q;
      ok(`FK ${label}: a ring drag writes fk.${joint}.rot (keyed on the frame); the bone turns by the drag`,
        res.ok && d.kind === 'fk' && Object.keys(d.writes).join() === `fk.${joint}.rot` && ch.keys && ch.keys.length === 1 && ch.keys[0][0] === 0 && q && turnDeg(q) > 5 && qangle(w1, qmul(q, w0)) < 0.05
        && dist(j1[joint], j0[joint]) < 1e-3, `turn ${q ? r2(turnDeg(q)) : '-'}°, off by ${q ? r2(qangle(w1, qmul(q, w0))) : '-'}°, key ${JSON.stringify(r2(ch.keys))}`);
    }
    const fk = await p.eval(`${H}.fkSelect()`);
    ok('the FK BONES section shows the bone of the selected joint', fk === 'calf_r', fk);
    // the stock Hand control of a limb in FK: its rotation is the FK rotation of the hand bone
    await select(0, 'hand_l'); await settle(p);
    const r = await p.eval(`${J}.rotate(0, 'hand_l', {axis:[0,1,0], deg:20})`);
    ok('the Left Hand of an arm in FK: a rotation writes fk.hand_l.rot (the wrist channel does not act in FK)', r.ok && r.kind === 'fk' && Object.keys(r.writes).join() === 'fk.hand_l.rot', JSON.stringify(r.writes));
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('trunk joints', async () => {
    await p.eval(`${H}.rest()`);
    await setModes(true, false);
    await p.eval(`${H}.view(0, [-150, 40, 120])`);
    for (const joint of ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'clavicle_l', 'clavicle_r']) {
      await select(0, joint); await settle(p);
      const w0 = await p.eval(`${H}.quats(0)`), j0 = await p.eval(`${H}.joints(0)`), g = await p.eval(`${J}.gizmo()`);
      const par = await p.eval(`(()=>{const r=window.__editor.app.rigs[0].rig;return r.skel.names[r.skel.parent[r.skel.names.indexOf(${JSON.stringify(joint)})]]})()`);
      let res = null;
      for (const axis of ['X', 'Z', 'Y']) { res = await dragGizmo(p, 'rotate', axis, 26); if (res.ok) break; }
      const d = await p.eval(`${J}.lastDrag()`), w1 = await p.eval(`${H}.quats(0)`), j1 = await p.eval(`${H}.joints(0)`), eff = await p.eval(`${H}.eff(0)`);
      const q = d && d.input && d.input.q;
      ok(`${joint}: translate-only shows the rotate gizmo (it can only turn); a ring drag writes fk.${joint}.rot; the bone turns by the drag, its parent ${par} not at all`,
        g.mode === 'rotate' && !g.combined && res.ok && d.kind === 'fk' && Object.keys(d.writes).join() === `fk.${joint}.rot` && q && turnDeg(q) > 4 && qangle(w1[joint], qmul(q, w0[joint])) < 0.06 && qangle(w1[par], w0[par]) < 0.06,
        `turn ${q ? r2(turnDeg(q)) : '-'}°, off ${q ? r2(qangle(w1[joint], qmul(q, w0[joint]))) : '-'}°, parent ${r2(qangle(w1[par], w0[par]))}° (the pose buffer is float32: 0.05° is its resolution)`);
      ok(`${joint}: trunk bone, applied before the limbs are solved: hands and feet stay on their targets`,
        ['hand_l', 'hand_r', 'foot_l', 'foot_r'].every(n => dist(j1[n], eff[n]) < 0.06 || n.startsWith('foot')) && dist(j1.hand_l, j0.hand_l) < 0.06 && dist(j1.hand_r, j0.hand_r) < 0.06 && dist(j1.foot_l, j0.foot_l) < 0.06,
        `hands moved ${r2(dist(j1.hand_l, j0.hand_l))} / ${r2(dist(j1.hand_r, j0.hand_r))} cm`);
    }
    // pelvis, Chest and Head: the stock controls
    for (const [c, id] of [['pelvis', 'pelvis.rot'], ['torso', 'torso.rot'], ['head', 'head.rot']]) {
      await select(0, c); await settle(p);
      const r = await p.eval(`${J}.rotate(0, ${JSON.stringify(c)}, {axis:[1,0,0], deg:12})`);
      await settle(p);
      const ch = await p.eval(`${H}.channel(0, ${JSON.stringify(id)})`);
      ok(`${c}: the stock control turns (${id} keyed); no FK channel is written`, r.ok && r.kind === 'stock' && ch.keys && ch.keys.length === 1 && !(await p.eval(`${H}.chans(0)`)).some(x => x.startsWith(`fk.${c}`)), JSON.stringify(r2(ch.keys)));
    }
    // K keys a joint: the control that owns it and its FK rotation
    await p.eval(`${H}.rest()`);
    await p.eval(`(()=>{const c=window.__editor.app.project.chars[0];c.base['fk.spine_02.rot']=[5,0,0];MotionEditor.internals.$e('test')})()`);
    await select(0, 'spine_02'); await settle(p);
    await p.eval(`document.activeElement&&document.activeElement.blur()`);
    const vr = await p.eval(`${H}.viewport()`);
    await mouse(p, 'mouseMoved', [vr.x + vr.width - 30, vr.y + vr.height - 60]);
    const k0 = await p.eval(`${H}.steps()`);
    await keyEvt(p, 'k');
    await settle(p);
    const ks = await p.eval(`${H}.steps()`), kch = await p.eval(`${H}.chans(0)`);
    ok('K with a spine joint selected keys the control that owns it (the Chest: torso.rot) and fk.spine_02.rot, in one step "Key"',
      ks.index === k0.index + 1 && ks.reason === 'key' && kch.includes('torso.rot') && kch.includes('fk.spine_02.rot') && !kch.some(x => /^hand_|^foot_/.test(x)), `${JSON.stringify(ks)} ${kch.join(', ')}`);
    await shot(p, '05_spine_rotated');
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('toggles and the combined gizmo', async () => {
    await p.eval(`${H}.rest()`);
    await setModes(true, false);
    await p.eval(`${H}.view(0, [-150, 40, 120])`);
    await select(0, 'calf_l'); await settle(p);
    const g0 = await p.eval(`${J}.gizmo()`);
    const btn = m => g0.panel.buttons.find(x => x.mode === m);
    const vh = await p.eval(`(()=>{const r=document.querySelector('.viewport').getBoundingClientRect();return [r.left,r.bottom]})()`);
    ok('two icon toggles in the lower-left corner of the viewport (Translate on, Rotate off at first)',
      g0.panel && g0.panel.left <= 14 && g0.panel.bottom <= 14 && g0.panel.buttons.length === 2 && btn('translate').on && !btn('rotate').on && btn('translate').x - vh[0] < 80 && vh[1] - btn('translate').y < 40,
      JSON.stringify({ left: g0.panel.left, bottom: g0.panel.bottom }));
    await shot(p, '06_translate_only');
    await click(p, [btn('rotate').x, btn('rotate').y]);
    const g1 = await p.eval(`${J}.gizmo()`), m1 = await p.eval(`${J}.modes()`);
    ok('Rotate on as well: both on, the combined gizmo shows arrows and rings around the same centre', m1.translate && m1.rotate && g1.combined && g1.shown && g1.twinShown && new Set([g1.mode, g1.twin]).size === 2 && g1.bar.translate && g1.bar.rotate, JSON.stringify({ mode: g1.mode, twin: g1.twin }));
    await shot(p, '07_both_on');
    const zoom = path.join(OUT, '07_both_on_zoom.png');
    await p.screenshot(zoom, { x: g1.center[0] - 150, y: g1.center[1] - 150, width: 300, height: 300 });
    // the pointer decides the mode: over a ring rotate, over an arrow translate; a real drag of each
    const ring = await p.eval(`${J}.gizmoPoint('rotate','X')`) || await p.eval(`${J}.gizmoPoint('rotate','Z')`);
    await mouse(p, 'mouseMoved', ring); await sleep(120);
    const overRing = await p.eval(`${J}.gizmo()`);
    const arrow = await p.eval(`${J}.gizmoPoint('translate','Y')`) || await p.eval(`${J}.gizmoPoint('translate','X')`);
    await mouse(p, 'mouseMoved', arrow); await sleep(120);
    const overArrow = await p.eval(`${J}.gizmo()`);
    ok('the pointer over a ring takes the rotate gizmo, over an arrow the translate gizmo (an arrow wins where both are)',
      overRing.mode === 'rotate' && /^[XYZ]$/.test(overRing.axis || '') && overArrow.mode === 'translate' && /^[XYZ]$/.test(overArrow.axis || ''), `${overRing.mode} ${overRing.axis} / ${overArrow.mode} ${overArrow.axis}`);
    let res = await dragGizmo(p, 'rotate', 'X', 30); if (!res.ok) res = await dragGizmo(p, 'rotate', 'Z', 30);
    const dr = await p.eval(`${J}.lastDrag()`);
    res = await dragGizmo(p, 'translate', 'Y', 30); if (!res.ok) res = await dragGizmo(p, 'translate', 'X', 30);
    const dt = await p.eval(`${J}.lastDrag()`);
    ok('with both on, a real drag of a ring rotates (bend) and a drag of an arrow translates (swing)', dr && dr.mode === 'rotate' && dr.kind === 'bend' && dr.committed && dt && dt.mode === 'translate' && dt.kind === 'swing' && dt.committed,
      `${dr && dr.kind} / ${dt && dt.kind}`);
    // both on for a stock control: the hand
    await select(0, 'hand_r'); await settle(p);
    const gh = await p.eval(`${J}.gizmo()`);
    ok('the combined gizmo for a stock control (Right Hand) too', gh.combined && gh.shown);
    await shot(p, '08_both_on_hand');
    // Translate off: rotate only; then Rotate off (the last one): it switches to Translate, never both off
    const g2 = await p.eval(`${J}.gizmo()`);
    await click(p, [g2.panel.buttons[0].x, g2.panel.buttons[0].y]);
    const m2 = await p.eval(`${J}.modes()`), g3 = await p.eval(`${J}.gizmo()`);
    ok('Translate off: rotate only', !m2.translate && m2.rotate && g3.mode === 'rotate' && !g3.combined && !g3.bar.translate && g3.bar.rotate);
    await shot(p, '09_rotate_only');
    await click(p, [g2.panel.buttons[1].x, g2.panel.buttons[1].y]);
    const m3 = await p.eval(`${J}.modes()`), g4 = await p.eval(`${J}.gizmo()`);
    ok('turning off the only mode that is on switches to the other one: never both off', m3.translate && !m3.rotate && g4.mode === 'translate' && g4.panel.buttons[0].on && !g4.panel.buttons[1].on, JSON.stringify(m3));
    await click(p, [g2.panel.buttons[0].x, g2.panel.buttons[0].y]);
    const m4 = await p.eval(`${J}.modes()`);
    ok('the same from the other side: Translate off when it is the only one gives Rotate', !m4.translate && m4.rotate, JSON.stringify(m4));
    const st = await p.eval(`localStorage.getItem('motion-editor.gizmo.v1')`);
    ok('the choice is kept in localStorage (motion-editor.gizmo.v1)', JSON.stringify(JSON.parse(st)) === JSON.stringify({ translate: false, rotate: true }), st);
    // kept after a reload
    await setModes(true, true);
    await p.close();
    await open();
    const m5 = await p.eval(`${J}.modes()`), g5 = await p.eval(`${J}.gizmo()`);
    ok('after a reload both are still on, and the panel says so', m5.translate && m5.rotate && g5.panel.buttons.every(x => x.on), JSON.stringify(m5));
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('W, E, Shift+W, Shift+E', async () => {
    await p.eval(`${H}.rest()`);
    await select(0, 'upperarm_l'); await settle(p);
    await p.eval(`document.activeElement&&document.activeElement.blur()`);
    const vr = await p.eval(`${H}.viewport()`);
    await mouse(p, 'mouseMoved', [vr.x + vr.width - 30, vr.y + vr.height - 60]);
    const seq = [];
    await keyEvt(p, 'w'); seq.push(['W', await p.eval(`${J}.modes()`), await p.eval(`${J}.gizmo()`)]);
    await keyEvt(p, 'e'); seq.push(['E', await p.eval(`${J}.modes()`), await p.eval(`${J}.gizmo()`)]);
    await keyEvt(p, 'w', { shift: true }); seq.push(['Shift+W', await p.eval(`${J}.modes()`), await p.eval(`${J}.gizmo()`)]);
    await keyEvt(p, 'e', { shift: true }); seq.push(['Shift+E', await p.eval(`${J}.modes()`), await p.eval(`${J}.gizmo()`)]);
    await keyEvt(p, 'w', { shift: true }); seq.push(['Shift+W', await p.eval(`${J}.modes()`), await p.eval(`${J}.gizmo()`)]);
    await keyEvt(p, 'e', { shift: true }); seq.push(['Shift+E', await p.eval(`${J}.modes()`), await p.eval(`${J}.gizmo()`)]);
    const want = [[true, false], [false, true], [true, true], [true, false], [false, true], [true, false]];
    const got = seq.map(([k, m]) => [m.translate, m.rotate]);
    ok('W translate only, E rotate only, Shift+W / Shift+E add or remove a mode, and removing the last one switches to the other',
      JSON.stringify(got) === JSON.stringify(want), seq.map(([k, m]) => `${k}:${m.translate ? 'T' : ''}${m.rotate ? 'R' : ''}`).join(' '));
    ok('the gizmo follows each key (combined when both are on) and the move / rotate buttons of the viewport bar show the modes',
      seq.every(([k, m, g]) => g.combined === (m.translate && m.rotate) && g.bar.translate === m.translate && g.bar.rotate === m.rotate));
    // the stock W / E of the Chest: rotate only, as before
    await select(0, 'torso'); await settle(p);
    await keyEvt(p, 'w');
    const gt = await p.eval(`${J}.gizmo()`);
    ok('W on the Chest still shows the rotate gizmo (the Chest cannot move), as before', gt.mode === 'rotate' && !gt.combined);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('undo and redo', async () => {
    await p.eval(`${H}.rest()`);
    await setModes(false, true);
    await p.eval(`${H}.view(0, [-150, 40, 120])`);
    for (const [joint, mode] of [['upperarm_r', 'rotate'], ['calf_l', 'rotate'], ['spine_02', 'rotate'], ['thigh_r', 'rotate'], ['foot_l', 'rotate']]) {
      await select(0, joint); await settle(p);
      const before = await p.eval(`${H}.text()`), j0 = await p.eval(`${H}.joints(0)`);
      let res = null;
      for (const axis of ['X', 'Z', 'Y']) { res = await dragGizmo(p, mode, axis, 30); if (res.ok) break; }
      const after = await p.eval(`${H}.text()`), j1 = await p.eval(`${H}.joints(0)`);
      await p.eval('window.__editor.api.undo()'); await settle(p);
      const undone = await p.eval(`${H}.text()`), ju = await p.eval(`${H}.joints(0)`);
      await p.eval('window.__editor.api.redo()'); await settle(p);
      const redone = await p.eval(`${H}.text()`), jr = await p.eval(`${H}.joints(0)`);
      const same = (a, c) => Object.keys(a).every(n => dist(a[n], c[n]) < 1e-6);
      ok(`${joint}: one drag is one undo step; undo restores the project and the pose exactly, redo the result`,
        res.ok && after !== before && undone === before && redone === after && same(ju, j0) && same(jr, j1), res.ok ? '' : res.error);
    }
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('stock controls as before', async () => {
    await p.eval(`${H}.rest()`);
    await setModes(true, false);
    await p.eval(`${H}.view(0, [-150, 40, 120])`);
    await select(0, 'hand_l'); await settle(p);
    const j0 = await p.eval(`${H}.joints(0)`), c0 = await p.eval(`${H}.channel(0, 'hand_l.pos')`);
    let res = await dragGizmo(p, 'translate', 'Y', 30);
    const j1 = await p.eval(`${H}.joints(0)`), c1 = await p.eval(`${H}.channel(0, 'hand_l.pos')`), s1 = await p.eval(`${H}.steps()`), chans = await p.eval(`${H}.chans(0)`);
    const moved = sub(j1.hand_l, j0.hand_l), dv = c1.keys ? sub(c1.keys[0][1], c0.base) : null;
    ok('Left Hand: a real drag of the Y arrow moves the hand target up by the drag (hand_l.pos keyed, only Y changed), one step "Value"',
      res.ok && dv && Math.abs(dv[0]) < 1e-9 && Math.abs(dv[2]) < 1e-9 && dv[1] > 1 && dist(moved, dv) < 0.05 && s1.reason === 'value' && chans.join() === 'hand_l.pos', `${JSON.stringify(r2(dv))} ${JSON.stringify(r2(moved))} ${s1.reason} ${chans.join()}`);
    await select(0, 'pelvis'); await settle(p);
    const p0 = await p.eval(`${H}.joints(0)`), pb = await p.eval(`${H}.channel(0, 'pelvis.pos')`);
    let axis = null;
    for (const a of ['X', 'Z', 'Y']) { res = await dragGizmo(p, 'translate', a, 30); if (res.ok) { axis = a; break; } }
    const p1 = await p.eval(`${H}.joints(0)`), pc = await p.eval(`${H}.channel(0, 'pelvis.pos')`), k = { X: 0, Y: 1, Z: 2 }[axis];
    const pm = sub(p1.pelvis, p0.pelvis), pv = pc.keys ? sub(pc.keys[0][1], pb.base) : null;
    ok(`Pelvis: a drag of the ${axis} arrow moves pelvis.pos along that axis by the move of the pelvis, as before`,
      res.ok && pv && dist(pm, pv) < 0.05 && Math.abs(pm[k]) > 1 && [0, 1, 2].every(i => i === k || Math.abs(pm[i]) < 1e-3), `${JSON.stringify(r2(pv))} ${JSON.stringify(r2(pm))}`);
    await setModes(false, true);
    await select(0, 'head'); await settle(p);
    res = await dragGizmo(p, 'rotate', 'X', 25); if (!res.ok) res = await dragGizmo(p, 'rotate', 'Z', 25);
    const hc = await p.eval(`${H}.channel(0, 'head.rot')`), d = await p.eval(`${J}.lastDrag()`), chans2 = await p.eval(`${H}.chans(0)`);
    ok('Head: a ring drag keys head.rot as before (the editor\'s own drag, no FK channel)', res.ok && hc.keys && hc.keys.length === 1 && !chans2.some(x => x.startsWith('fk.')), JSON.stringify(r2(hc.keys)));
    await select(0, 'foot_r'); await settle(p);
    const fw0 = (await p.eval(`${H}.quats(0)`)).foot_r;
    res = await dragGizmo(p, 'rotate', 'Y', 25); if (!res.ok) res = await dragGizmo(p, 'rotate', 'X', 25);
    const fy = await p.eval(`${H}.channel(0, 'foot_r.yaw')`), fr = await p.eval(`${H}.channel(0, 'foot_r.roll')`), chans3 = await p.eval(`${H}.chans(0)`);
    const fd = await p.eval(`${J}.lastDrag()`), fw1 = (await p.eval(`${H}.quats(0)`)).foot_r, fq = fd && fd.input && fd.input.q;
    // The heel of this foot is lifted 12°, so its rings are tilted and a ring drag is not a pure yaw or heel lift.
    // Before the foot had its third axis the rest of the turn was dropped; now fk.foot_r.rot holds it.
    ok('Right Foot (IK): a ring drag keys the foot yaw and the heel lift as before; what they cannot hold of the turn is in fk.foot_r.rot, and no other FK channel is written',
      res.ok && fy.keys && fr.keys && fd.kind === 'foot' && chans3.filter(x => x.startsWith('fk.')).every(x => x === 'fk.foot_r.rot') && !!fq && qdiff(fw1, qmul(fq, fw0)) < 0.01,
      `${chans3.join(', ')}; the foot bone is off the drag by ${fq ? qdiff(fw1, qmul(fq, fw0)).toFixed(4) : '-'}°`);
    // the root: only when Root Travel is shown, and it turns about Y only
    await p.eval(`MotionEditor.internals.T.rootTravel=true;MotionEditor.internals.Kn(0,'root')`); await settle(p);
    await setModes(true, true);
    const gr = await p.eval(`(()=>{const v=window.__editor.vp,tw=window.__editor.joints.twin,r=v.tc.mode==='rotate'?v.tc:tw;return {combined:${J}.gizmo().combined,x:r.showX,y:r.showY,z:r.showZ}})()`);
    ok('Root with both modes on: arrows on every axis and the ring about Y only', gr.combined && !gr.x && gr.y && !gr.z, JSON.stringify(gr));
    await p.eval(`MotionEditor.internals.T.rootTravel=false;MotionEditor.internals.Kn(0,'pelvis')`);
    await setModes(true, false);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('Auto Key rules', async () => {
    await p.eval(`${H}.rest()`);
    // hand_l.swivel animated (keys on 10 and 20), Auto Key off, the playhead on 0 without a key: the orbit is refused
    await p.eval(`(()=>{const c=window.__editor.app.project.chars[0];c.channels['hand_l.swivel']={keys:[{f:10,v:0},{f:20,v:30}]};MotionEditor.internals.T.autoKey=false;MotionEditor.internals.$e('test')})()`);
    await settle(p);
    const t0 = await p.eval(`${H}.text()`), s0 = await p.eval(`${H}.steps()`);
    const r = await p.eval(`${J}.rotate(0, 'upperarm_l', {axis:[0,0,1], deg:20})`);
    const t1 = await p.eval(`${H}.text()`), s1 = await p.eval(`${H}.steps()`);
    ok('Auto Key off and a channel of the drag animated without a key on the frame: the drag is refused with a message and nothing changes',
      r.ok === false && /no key on this frame/.test(r.refused || '') && t1 === t0 && s1.index === s0.index, r.refused);
    // without keys the rest value changes (Auto Key off)
    const r2x = await p.eval(`${J}.rotate(0, 'spine_01', {axis:[1,0,0], deg:10})`);
    const ch = await p.eval(`${H}.channel(0, 'fk.spine_01.rot')`);
    ok('Auto Key off and no keys: the rest value of fk.spine_01.rot changes (no key)', r2x.ok && !ch.keys && Array.isArray(ch.base) && Math.abs(ch.base[0]) > 1, JSON.stringify(r2(ch)));
    await p.eval(`MotionEditor.internals.T.autoKey=true`);
  });

  // ---------------------------------------------------------------------------------------------------------------
  // The foot. Its yaw and heel lift are stock channels (foot_<s>.yaw, foot_<s>.roll); the third axis and whatever
  // those two cannot hold is in fk.foot_<s>.rot. Wrestler A stands with the left foot flat (yaw 10°, heel lift 0°)
  // and the right heel lifted (yaw -14°, heel lift 12°); B the same.
  const AXES = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] };
  const axisTurn = (axis, deg) => { const h = deg * Math.PI / 360, s = Math.sin(h); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(h)]; };
  const wrap = a => ((a % 360) + 540) % 360 - 180;
  // the angle of the rotation that Euler angles of the editor (an FK rotation) stand for
  const eulerAngle = v => p.eval(`(()=>{const q=MotionEditor.internals.Ar(${JSON.stringify(v)});return 2*Math.atan2(Math.hypot(q[0],q[1],q[2]),Math.abs(q[3]))*180/Math.PI})()`);
  // a view in which the ring of the axis can be taken, then a real drag of it
  const ringDrag = async (ci, axis, px = 30) => {
    for (const off of [[-150, 40, 120], [150, 40, 120], [-150, 120, 120], [150, 120, -120], [-60, 160, 160]]) {
      await p.eval(`${H}.view(${ci}, ${JSON.stringify(off)})`); await sleep(60);
      const res = await dragGizmo(p, 'rotate', axis, px);
      if (res.ok) return res;
    }
    return { ok: false, error: `no screen point on the ${axis} ring` };
  };
  await group('rotate the foot about its three axes', async () => {
    for (const [ci, foot, name] of [[0, 'foot_l', 'A left foot'], [1, 'foot_r', 'B right foot']]) {
      for (const axis of ['X', 'Y', 'Z']) {
        await p.eval(`${H}.rest()`);
        await setModes(false, true);
        await select(ci, foot); await settle(p);
        const w0 = (await p.eval(`${H}.quats(${ci})`))[foot], s0 = await p.eval(`${H}.steps()`), g0 = await p.eval(`${J}.gizmo()`);
        const res = await ringDrag(ci, axis, 30);
        const d = await p.eval(`${J}.lastDrag()`), w1 = (await p.eval(`${H}.quats(${ci})`))[foot], s1 = await p.eval(`${H}.steps()`);
        const q = res.ok && d && d.input && d.input.q, keys = d ? Object.keys(d.writes) : [];
        const about = q ? Math.abs(dot3(unit(q.slice(0, 3)), qrot(g0.quat, AXES[axis]))) : 0, off = q ? qdiff(w1, qmul(q, w0)) : NaN;
        ok(`${name}, ${axis} ring: a real drag turns the foot bone by the turn the pointer asks for (within 0.01°), about the axis of that ring; kind "foot", one undo step "Joint"`,
          !!q && d.kind === 'foot' && d.committed && turnDeg(q) > 5 && off < 0.01 && about > 0.9999 && s1.index === s0.index + 1 && s1.reason === 'joint' && s1.label === 'Joint'
          && keys.length > 0 && keys.every(k => [`${foot}.yaw`, `${foot}.roll`, `fk.${foot}.rot`].includes(k)),
          q ? `turn ${r2(turnDeg(q))}°, off by ${off.toFixed(4)}°, writes ${keys.join(', ')}` : (res.error || JSON.stringify(d)));
        if (ci === 0 && axis === 'Z') await shot(p, '10_foot_rolled');
      }
    }
    // how the turn is stored: the flat left foot of A (yaw 10°, heel lift 0°, no FK rotation), turned about its own axes
    await p.eval(`${H}.rest()`);
    await p.eval(`${H}.view(0, [-150, 40, 120])`);
    await select(0, 'foot_l'); await settle(p);
    const turn = async spec => {
      const j0 = await p.eval(`${H}.joints(0)`), w0 = (await p.eval(`${H}.quats(0)`)).foot_l;
      const r = await p.eval(`${J}.rotate(0, 'foot_l', ${spec})`); await settle(p);
      const j1 = await p.eval(`${H}.joints(0)`), w1 = (await p.eval(`${H}.quats(0)`)).foot_l, q = r.input && r.input.q;
      return { r, q, j0, j1, off: q ? qdiff(w1, qmul(q, w0)) : NaN, yaw: r.writes && r.writes['foot_l.yaw'], roll: r.writes && r.writes['foot_l.roll'], fk: r.writes && r.writes['fk.foot_l.rot'] };
    };
    let t = await turn(`{axis:[0,1,0], deg:25, space:'local'}`);
    ok('a turn of a flat foot about the vertical is the Foot Yaw alone (10° to 35°): the heel lift keeps its value, no FK channel is written and the ankle stays',
      t.r.ok && t.r.kind === 'foot' && Math.abs(t.yaw - 35) < 1e-6 && Math.abs(t.roll) < 1e-6 && t.fk === undefined && (await p.eval(`${H}.chans(0)`)).join() === 'foot_l.roll,foot_l.yaw' && t.off < 0.01 && dist(t.j1.foot_l, t.j0.foot_l) < 1e-3,
      `yaw ${r2(t.yaw)}, heel lift ${r2(t.roll)}, off by ${t.off.toFixed(4)}°, channels ${(await p.eval(`${H}.chans(0)`)).join(', ')}`);
    t = await turn(`{axis:[1,0,0], deg:20, space:'local'}`);
    ok('a pitch is the Heel Lift (0° to 20°), which turns about the ball: the ball of the foot stays (within 0.01 cm) and the ankle rises; the yaw keeps its value, no FK channel',
      t.r.ok && Math.abs(t.roll - 20) < 1e-6 && Math.abs(t.yaw - 35) < 1e-6 && t.fk === undefined && dist(t.j1.ball_l, t.j0.ball_l) < 0.01 && t.j1.foot_l[1] - t.j0.foot_l[1] > 2 && t.off < 0.01,
      `heel lift ${r2(t.roll)}, ball moved ${r2(dist(t.j1.ball_l, t.j0.ball_l))} cm, ankle up ${r2(t.j1.foot_l[1] - t.j0.foot_l[1])} cm, off by ${t.off.toFixed(4)}°`);
    t = await turn(`{axis:[0,0,1], deg:20, space:'local'}`);
    const rolled = t.fk ? await eulerAngle(t.fk) : 0, toes = t.q ? add(t.j0.foot_l, qrot(t.q, sub(t.j0.ball_l, t.j0.foot_l))) : null;
    ok('a roll about the length of the foot, the third axis, is fk.foot_l.rot alone (a turn of 20°): yaw and heel lift keep their values; the foot turns about the ankle, which stays, and carries the toes',
      t.r.ok && Math.abs(rolled - 20) < 1e-6 && Math.abs(t.yaw - 35) < 1e-6 && Math.abs(t.roll - 20) < 1e-6 && dist(t.j1.foot_l, t.j0.foot_l) < 1e-3 && dist(t.j1.ball_l, toes) < 0.01 && t.off < 0.01,
      `fk.foot_l.rot ${JSON.stringify(r2(t.fk))} (${r2(rolled)}°), ankle moved ${r2(dist(t.j1.foot_l, t.j0.foot_l))} cm, toes off ${toes ? r2(dist(t.j1.ball_l, toes)) : '-'} cm, off by ${t.off.toFixed(4)}°`);
    // the inspector follows: the FOOT section, the bone of FK BONES and the JOINT section
    const yawRow = await p.eval(`${H}.row('Foot Yaw')`), rollRow = await p.eval(`${H}.row('Foot Roll / Heel Lift')`), rotRow = await p.eval(`${H}.row('Rotation')`), rotateRow = await p.eval(`${H}.row('Rotate')`);
    const secs = await p.eval(`${H}.sections()`), fkBone = await p.eval(`${H}.fkSelect()`), shown = rotRow ? rotRow.inputs.map(parseFloat) : [];
    ok('the inspector follows: FOOT shows Foot Yaw 35° and Heel Lift 20°, FK BONES shows foot_l with the rotation the drag wrote, and JOINT says what Rotate writes',
      !!yawRow && parseFloat(yawRow.inputs[0]) === 35 && !!rollRow && parseFloat(rollRow.inputs[0]) === 20 && fkBone === 'foot_l' && shown.length === 3 && t.fk && shown.every((x, i) => Math.abs(x - t.fk[i]) < 0.51)
      && secs.includes('FOOT') && secs.includes('FK BONES') && secs.includes('JOINT') && !!rotateRow && /Foot Yaw/.test(rotateRow.text) && /foot_l\.yaw, foot_l\.roll, fk\.foot_l\.rot/.test(rotateRow.text),
      `yaw ${yawRow && yawRow.inputs[0]}, heel lift ${rollRow && rollRow.inputs[0]}, FK BONES ${fkBone} ${JSON.stringify(shown)}, sections ${secs.slice(0, 3).join(' / ')}`);
    // another bone can be chosen in FK BONES while the Foot stays selected; selecting the Foot again follows it again
    await p.eval(`EXT12.selectFkBone(0, 'spine_02')`); await sleep(120);
    const kept = await p.eval(`${H}.fkSelect()`);
    await select(0, 'hand_l'); await sleep(120); await select(0, 'foot_l'); await sleep(120);
    const again = await p.eval(`${H}.fkSelect()`);
    ok('another bone can be chosen in FK BONES while the Foot stays selected; selecting the Foot again shows its bone again', kept === 'spine_02' && again === 'foot_l', `${kept} then ${again}`);
    // beyond the range of the heel lift
    await p.eval(`${H}.rest()`);
    await select(0, 'foot_l'); await settle(p);
    t = await turn(`{axis:[1,0,0], deg:-50, space:'local'}`);
    const over = t.fk ? await eulerAngle(t.fk) : 0;
    ok('a pitch beyond the range of the heel lift (toes up by 50°): the heel lift stops at its limit of -30° and fk.foot_l.rot holds the other 20°; the foot bone turns by the 50° asked',
      t.r.ok && Math.abs(t.roll + 30) < 1e-6 && Math.abs(over - 20) < 1e-6 && Math.abs(t.yaw - 10) < 1e-6 && t.off < 0.01, `heel lift ${r2(t.roll)}, fk.foot_l.rot ${JSON.stringify(r2(t.fk))} (${r2(over)}°), off by ${t.off.toFixed(4)}°`);
    // an IK <-> FK blend of the leg: the FK rotation of a bone is applied last, so the foot still ends where the turn asks
    await p.eval(`${H}.rest()`);
    await p.eval(`(()=>{const c=window.__editor.app.project.chars[0];c.base['ikfk.leg_l']=50;MotionEditor.internals.$e('test')})()`);
    await settle(p);
    await select(0, 'foot_l'); await settle(p);
    t = await turn(`{axis:[0.3,0.5,0.8], deg:30}`);
    ok('with IK ↔ FK of the leg at 50 % a turn of the foot is still the rule "foot", and the foot bone turns by the turn asked (within 0.01°)',
      t.r.ok && t.r.kind === 'foot' && t.r.committed && t.off < 0.01 && t.fk !== undefined, `off by ${t.off.toFixed(4)}°, writes ${Object.keys(t.r.writes || {}).join(', ')}`);
    // the automation API names the rule
    await p.eval(`${H}.rest()`);
    const rule = await p.eval(`${J}.rule(0, 'foot_l', 'rotate')`), ruleT = await p.eval(`${J}.rule(0, 'foot_l', 'translate')`);
    ok('api.joints.rule: a Foot in IK rotates by the rule "foot" (foot_l.yaw, foot_l.roll, fk.foot_l.rot; the first two optional) and moves as before (stock)',
      rule.kind === 'foot' && JSON.stringify(rule.writes) === '["foot_l.yaw","foot_l.roll","fk.foot_l.rot"]' && JSON.stringify(rule.optional) === '["foot_l.yaw","foot_l.roll"]' && rule.refused === null && ruleT.kind === 'stock',
      JSON.stringify(rule));
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('the hip and the knee carry the foot', async () => {
    // one drag of a joint of a leg: the rotations and positions before and after it
    const carry = async (ci, joint, turn, prepare) => {
      await p.eval(`${H}.rest()`);
      if (prepare) { await p.eval(`(()=>{const c=window.__editor.app.project.chars[${ci}];${prepare};MotionEditor.internals.$e('test')})()`); await settle(p); }
      await setModes(false, true);
      await p.eval(`${H}.view(${ci}, [-150, 40, 120])`);
      await select(ci, joint); await settle(p);
      const s = joint.slice(-1), foot = `foot_${s}`, calf = `calf_${s}`, thigh = `thigh_${s}`, ball = `ball_${s}`;
      const w0 = await p.eval(`${H}.quats(${ci})`), j0 = await p.eval(`${H}.joints(${ci})`);
      let d = null, err = '';
      if (turn) { d = await p.eval(`${J}.${turn.move ? 'translate' : 'rotate'}(${ci}, ${JSON.stringify(joint)}, ${JSON.stringify(turn.move || turn(j0))})`); await settle(p); }
      else { let res = null; for (const axis of ['X', 'Z', 'Y']) { res = await dragGizmo(p, 'rotate', axis, 36); if (res.ok) break; } err = res.error || ''; d = await p.eval(`${J}.lastDrag()`); }
      const w1 = await p.eval(`${H}.quats(${ci})`), j1 = await p.eval(`${H}.joints(${ci})`), q = d && d.input && d.input.q;
      const pivot = joint.startsWith('thigh') ? j0[thigh] : j0[calf];
      return { d, q, err, w0, w1, j0, j1, foot, calf, thigh, ball, writes: d && d.writes ? Object.keys(d.writes) : [],
        rel: qdiff(qmul(qconj(w1[calf]), w1[foot]), qmul(qconj(w0[calf]), w0[foot])),          // how far the foot turned against the shin
        footOff: q ? qdiff(w1[foot], qmul(q, w0[foot])) : NaN, shinOff: q ? qdiff(w1[calf], qmul(q, w0[calf])) : NaN,
        want: n => add(pivot, qrot(q, sub(j0[n], pivot))), fk: d && d.writes ? d.writes[`fk.${foot}.rot`] : undefined };
    };
    let c = await carry(0, 'thigh_r');
    ok('A right hip, a real ring drag: the foot is carried by the shin (it keeps its rotation to the shin within 0.02°) and turns by the drag with the whole leg (within 0.02°); the ankle and the toes are their start places turned about the hip (within 0.05 cm)',
      !!c.q && c.d.kind === 'orbit' && c.d.committed && turnDeg(c.q) > 5 && c.rel < 0.02 && c.footOff < 0.02 && dist(c.j1[c.foot], c.want(c.foot)) < 0.05 && dist(c.j1[c.ball], c.want(c.ball)) < 0.05,
      c.q ? `turn ${r2(turnDeg(c.q))}°, foot to shin ${c.rel.toFixed(4)}°, foot off the drag ${c.footOff.toFixed(4)}°, ankle ${r2(dist(c.j1[c.foot], c.want(c.foot)))} cm, toes ${r2(dist(c.j1[c.ball], c.want(c.ball)))} cm` : c.err);
    const twistY = c.q ? 2 * Math.atan2(c.q[1], c.q[3]) * 180 / Math.PI : NaN;
    ok('A right hip: the yaw takes the part of the turn about the vertical and fk.foot_r.rot the pitch and the roll (foot_r.pos, foot_r.swivel, foot_r.yaw, fk.foot_r.rot written)',
      c.writes.join() === 'foot_r.pos,foot_r.swivel,foot_r.yaw,fk.foot_r.rot' && Math.abs(wrap(c.d.writes['foot_r.yaw'] + 14 - twistY)) < 1e-6 && (await eulerAngle(c.fk)) > 1,
      `${c.writes.join(', ')}; yaw ${r2(c.d.writes && c.d.writes['foot_r.yaw'])} (twist about the vertical ${r2(twistY)}°), fk ${JSON.stringify(r2(c.fk))}`);
    await shot(p, '11_hip_carries_foot');
    c = await carry(0, 'thigh_l', () => ({ axis: [0, 1, 0], deg: 30 }));
    ok('a hip turn about the vertical is held by the foot yaw alone (10° to 40°): no FK channel is written, and the foot keeps its rotation to the shin (within 0.02°)',
      c.d.ok && c.d.kind === 'orbit' && Math.abs(c.d.writes['foot_l.yaw'] - 40) < 1e-6 && c.fk === undefined && !(await p.eval(`${H}.chans(0)`)).some(x => x.startsWith('fk.')) && c.rel < 0.02 && c.footOff < 0.02,
      `${c.writes.join(', ')}; foot to shin ${c.rel.toFixed(4)}°`);
    c = await carry(0, 'thigh_r', () => ({ axis: [1, 0, 0], deg: -40 }));
    const lifted = c.fk ? await eulerAngle(c.fk) : 0;
    ok('a hip turn of 40° about the side axis (the leg lifted forward): the foot pitches with the shin (within 0.02°), the ankle is on its place (within 0.05 cm); the yaw keeps its value and fk.foot_r.rot holds the 40°',
      c.d.ok && c.d.kind === 'orbit' && c.rel < 0.02 && c.footOff < 0.02 && dist(c.j1[c.foot], c.want(c.foot)) < 0.05 && Math.abs(c.d.writes['foot_r.yaw'] + 14) < 1e-6 && Math.abs(lifted - 40) < 0.01,
      `foot to shin ${c.rel.toFixed(4)}°, ankle ${r2(dist(c.j1[c.foot], c.want(c.foot)))} cm, yaw ${r2(c.d.writes && c.d.writes['foot_r.yaw'])}, fk ${JSON.stringify(r2(c.fk))} (${r2(lifted)}°)`);
    c = await carry(1, 'calf_l');
    ok('B left knee, a real ring drag (a bend): the foot is carried by the shin (it keeps its rotation to the shin within 0.02°); the ankle is its start place turned about the knee (within 0.05 cm) and the knee stays; fk.foot_l.rot is written',
      !!c.q && c.d.kind === 'bend' && turnDeg(c.q) > 5 && c.rel < 0.02 && dist(c.j1[c.foot], c.want(c.foot)) < 0.05 && dist(c.j1[c.calf], c.j0[c.calf]) < 0.05 && c.writes.includes('fk.foot_l.rot'),
      c.q ? `turn ${r2(turnDeg(c.q))}°, foot to shin ${c.rel.toFixed(4)}°, ankle ${r2(dist(c.j1[c.foot], c.want(c.foot)))} cm, writes ${c.writes.join(', ')}` : c.err);
    // a bend about the hinge of the knee (the normal of the plane of the leg), toward the thigh
    c = await carry(0, 'calf_r', j => {
      const axis = unit(cross3(sub(j.calf_r, j.thigh_r), sub(j.foot_r, j.calf_r)));
      const closer = deg => dist(add(j.calf_r, qrot(axisTurn(axis, deg), sub(j.foot_r, j.calf_r))), j.thigh_r);
      return { axis, deg: closer(60) < closer(-60) ? 60 : -60 };
    });
    ok('a knee bend of 60° about its hinge: the shin and the foot turn by the bend (each within 0.02°), so the foot keeps its rotation to the shin; the ankle and the toes are their start places turned about the knee (within 0.05 cm)',
      c.d.ok && c.d.kind === 'bend' && c.rel < 0.02 && c.shinOff < 0.02 && c.footOff < 0.02 && dist(c.j1[c.foot], c.want(c.foot)) < 0.05 && dist(c.j1[c.ball], c.want(c.ball)) < 0.05 && dist(c.j1[c.calf], c.j0[c.calf]) < 0.05,
      `foot to shin ${c.rel.toFixed(4)}°, shin off the bend ${c.shinOff.toFixed(4)}°, ankle ${r2(dist(c.j1[c.foot], c.want(c.foot)))} cm, toes ${r2(dist(c.j1[c.ball], c.want(c.ball)))} cm`);
    await shot(p, '12_knee_carries_foot');
    // an IK <-> FK blend: the leg follows the drag only in part, and the foot goes with the shin as it turned
    c = await carry(0, 'thigh_l', () => ({ axis: [1, 0, 0], deg: -30 }), `c.base['ikfk.leg_l']=50`);
    ok('with IK ↔ FK of the leg at 50 % the shin follows a hip turn only in part (it is off the drag by more than 1°), and the foot still keeps its rotation to the shin (within 0.02°)',
      c.d.ok && c.d.kind === 'orbit' && c.rel < 0.02 && c.shinOff > 1 && c.writes.includes('fk.foot_l.rot'), `foot to shin ${c.rel.toFixed(4)}°, shin off the drag ${c.shinOff.toFixed(2)}°`);
    // the knee moved (translate): the leg turns about the hip and carries the foot the same way
    const move = () => null; move.move = [0, 10, -8];
    c = await carry(0, 'calf_l', move);
    ok('the knee moved with the arrows (the leg turns about the hip): the foot is carried by the shin as well (within 0.02°)',
      c.d.ok && c.d.kind === 'swing' && c.rel < 0.02 && c.writes.includes('fk.foot_l.rot') && dist(c.j1[c.calf], c.j0[c.calf]) > 1, `foot to shin ${c.rel.toFixed(4)}°, writes ${c.writes.join(', ')}`);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('a pinned foot', async () => {
    await p.eval(`${H}.rest()`);
    await p.eval(`${H}.pin(0, 'foot_l')`);
    await setModes(false, true);
    await select(0, 'foot_l'); await settle(p);
    const rule = await p.eval(`${J}.rule(0, 'foot_l', 'rotate')`);
    ok('the rule of a pinned foot: the pin keeps its place and its yaw, so a rotation writes fk.foot_l.rot alone (not the yaw, not the heel lift)',
      rule.kind === 'foot' && JSON.stringify(rule.writes) === '["fk.foot_l.rot"]' && /held by “Left foot pin”/.test(rule.note) && rule.refused === null, JSON.stringify(rule));
    for (const axis of ['X', 'Y', 'Z']) {
      const w0 = (await p.eval(`${H}.quats(0)`)).foot_l, j0 = await p.eval(`${H}.joints(0)`), e0 = await p.eval(`${H}.eff(0)`);
      const res = await ringDrag(0, axis, 30);
      const d = await p.eval(`${J}.lastDrag()`), w1 = (await p.eval(`${H}.quats(0)`)).foot_l, j1 = await p.eval(`${H}.joints(0)`), e1 = await p.eval(`${H}.eff(0)`);
      const q = res.ok && d && d.input && d.input.q, off = q ? qdiff(w1, qmul(q, w0)) : NaN, chans = await p.eval(`${H}.chans(0)`);
      ok(`pinned foot, ${axis} ring: a real drag turns the foot bone by the drag (within 0.01°) about the ankle, which stays on its pin (within 0.01 cm); only fk.foot_l.rot is written`,
        !!q && d.kind === 'foot' && d.committed && turnDeg(q) > 5 && off < 0.01 && dist(j1.foot_l, j0.foot_l) < 0.01 && dist(e1.foot_l, e0.foot_l) < 1e-6 && Object.keys(d.writes).join() === 'fk.foot_l.rot' && chans.join() === 'fk.foot_l.rot',
        q ? `turn ${r2(turnDeg(q))}°, off by ${off.toFixed(4)}°, ankle moved ${r2(dist(j1.foot_l, j0.foot_l))} cm, channels ${chans.join(', ')}` : (res.error || JSON.stringify(d)));
    }
    await shot(p, '13_pinned_foot_turned');
    // a pin that has ended (the frame after its interval and its blend out): the foot is free again
    const end = await p.eval(`(()=>{const k=window.__editor.app.project.contacts[0];k.end=10;k.blendOut=0;MotionEditor.internals.$e('test');return k.end})()`);
    await p.eval(`window.__goto(${end + 1})`); await settle(p);
    const free = await p.eval(`${J}.rule(0, 'foot_l', 'rotate')`);
    await p.eval(`window.__goto(0)`); await settle(p);
    ok('after the end of the pin the foot is free again: the rule writes yaw, heel lift and fk.foot_l.rot', free.kind === 'foot' && JSON.stringify(free.writes) === '["foot_l.yaw","foot_l.roll","fk.foot_l.rot"]', JSON.stringify(free.writes));
    await p.eval(`${H}.rest()`);
    await p.eval(`${H}.pin(0, 'foot_l')`);
    // the held-foot rules of the hip and the knee are as before: swivel only, and refused
    await setModes(false, true);
    await p.eval(`${H}.view(0, [-150, 40, 120])`);
    await select(0, 'thigh_l'); await settle(p);
    const j2 = await p.eval(`${H}.joints(0)`), w2 = (await p.eval(`${H}.quats(0)`)).foot_l;
    let res = null, d2 = null, j3 = j2, w3 = w2;
    for (const axis of ['X', 'Z', 'Y']) {                   // the ring whose turn has a part about the hip–ankle line
      res = await dragGizmo(p, 'rotate', axis, 36);
      d2 = await p.eval(`${J}.lastDrag()`); j3 = await p.eval(`${H}.joints(0)`); w3 = (await p.eval(`${H}.quats(0)`)).foot_l;
      if (res.ok && dist(j3.calf_l, j2.calf_l) > 0.5) break;
    }
    ok('a ring drag of the hip while the foot is pinned only swivels the knee (kind twist, foot_l.swivel alone), as before: the foot stays on its pin (ankle within 0.5 cm) and does not turn (within 0.05°)',
      res.ok && d2.kind === 'twist' && Object.keys(d2.writes).join() === 'foot_l.swivel' && dist(j3.foot_l, j2.foot_l) < 0.5 && qdiff(w3, w2) < 0.05 && dist(j3.calf_l, j2.calf_l) > 0.5,
      `kind ${d2.kind}, writes ${Object.keys(d2.writes).join(', ')}, ankle ${r2(dist(j3.foot_l, j2.foot_l))} cm, foot turned ${qdiff(w3, w2).toFixed(4)}°, knee moved ${r2(dist(j3.calf_l, j2.calf_l))} cm`);
    await p.eval(`${H}.clearToasts()`);
    const t0 = await p.eval(`${H}.text()`), s0 = await p.eval(`${H}.steps()`);
    const rk = await p.eval(`${J}.rotate(0, 'calf_l', {axis:[1,0,0], deg:25})`);
    const t1 = await p.eval(`${H}.text()`), s1 = await p.eval(`${H}.steps()`), toasts = await p.eval(`${H}.toasts()`);
    ok('a turn of the knee while the foot is pinned is refused with a message, as before; nothing changes and no undo step is added',
      rk.ok === false && /held by “Left foot pin”/.test(rk.refused || '') && t1 === t0 && s1.index === s0.index && toasts.some(x => /cannot bend/.test(x)), `${rk.refused} | ${toasts.join(' / ')}`);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('Auto Key rules of the foot', async () => {
    const edit = code => p.eval(`(()=>{const c=window.__editor.app.project.chars[0];${code};MotionEditor.internals.$e('test')})()`);
    // Auto Key on (the default of these checks), the playhead on frame 12: the channels of the drag are keyed there
    await p.eval(`${H}.rest()`);
    await p.eval(`window.__goto(12)`); await settle(p);
    await select(0, 'foot_l'); await settle(p);
    let r = await p.eval(`${J}.rotate(0, 'foot_l', {axis:[0.3,0.5,0.8], deg:30})`); await settle(p);
    let ch = { yaw: await p.eval(`${H}.channel(0, 'foot_l.yaw')`), roll: await p.eval(`${H}.channel(0, 'foot_l.roll')`), fk: await p.eval(`${H}.channel(0, 'fk.foot_l.rot')`) };
    const keyed = c => !!c.keys && c.keys.length === 1 && c.keys[0][0] === 12;
    ok('Auto Key on: a turn of the foot keys foot_l.yaw, foot_l.roll and fk.foot_l.rot on the frame (12); the rest values stay',
      r.ok && r.committed && keyed(ch.yaw) && keyed(ch.roll) && keyed(ch.fk) && ch.yaw.base === 10 && ch.roll.base === 0 && ch.fk.base === undefined, JSON.stringify(r2(ch)));
    // Auto Key off and no keys: the rest values change
    await p.eval(`${H}.rest()`);
    await p.eval(`MotionEditor.internals.T.autoKey=false`);
    r = await p.eval(`${J}.rotate(0, 'foot_l', {axis:[0.3,0.5,0.8], deg:30})`); await settle(p);
    ch = { yaw: await p.eval(`${H}.channel(0, 'foot_l.yaw')`), roll: await p.eval(`${H}.channel(0, 'foot_l.roll')`), fk: await p.eval(`${H}.channel(0, 'fk.foot_l.rot')`) };
    ok('Auto Key off and no keys: the rest values of foot_l.yaw, foot_l.roll and fk.foot_l.rot change (no keys)',
      r.ok && r.committed && !ch.yaw.keys && !ch.roll.keys && !ch.fk.keys && Math.abs(ch.yaw.base - 10) > 1 && Math.abs(ch.roll.base) > 1 && Array.isArray(ch.fk.base) && (await eulerAngle(ch.fk.base)) > 1, JSON.stringify(r2(ch)));
    // fk.foot_l.rot animated (keys on 10 and 20), Auto Key off, the playhead on 0: the foot cannot follow the pointer, so the drag is refused
    await p.eval(`${H}.rest()`);
    await edit(`c.channels['fk.foot_l.rot']={keys:[{f:10,v:[0,0,0]},{f:20,v:[0,0,10]}]};MotionEditor.internals.T.autoKey=false`);
    await settle(p);
    let t0 = await p.eval(`${H}.text()`), s0 = await p.eval(`${H}.steps()`);
    r = await p.eval(`${J}.rotate(0, 'foot_l', {axis:[0,0,1], deg:15, space:'local'})`);
    let t1 = await p.eval(`${H}.text()`), s1 = await p.eval(`${H}.steps()`);
    ok('Auto Key off and fk.foot_l.rot animated without a key on the frame: a turn of the foot is refused with a message that names the channel; nothing changes',
      r.ok === false && /FK foot_l is animated but has no key on this frame/.test(r.refused || '') && t1 === t0 && s1.index === s0.index, r.refused);
    // the hip in the same state: the leg turns, the FK rotation of the foot is left as it is (as the foot yaw is)
    const fk0 = await p.eval(`${H}.channel(0, 'fk.foot_l.rot')`);
    r = await p.eval(`${J}.rotate(0, 'thigh_l', {axis:[1,0,0], deg:-30})`); await settle(p);
    const fk1 = await p.eval(`${H}.channel(0, 'fk.foot_l.rot')`);
    ok('the hip in the same state is not refused: the leg turns (target, swivel, yaw) and fk.foot_l.rot is left as it is',
      r.ok && r.kind === 'orbit' && r.committed && Object.keys(r.writes).join() === 'foot_l.pos,foot_l.swivel,foot_l.yaw' && JSON.stringify(fk1) === JSON.stringify(fk0), `${Object.keys(r.writes || {}).join(', ')} ${r.refused || ''}`);
    // foot_r.yaw animated without a key on the frame, Auto Key off: the yaw is left and the FK rotation takes the turn
    await p.eval(`${H}.rest()`);
    await edit(`c.channels['foot_r.yaw']={keys:[{f:10,v:-14},{f:20,v:20}]};MotionEditor.internals.T.autoKey=false`);
    await settle(p);
    await select(0, 'foot_r'); await settle(p);
    const y0 = await p.eval(`${H}.channel(0, 'foot_r.yaw')`), w0 = (await p.eval(`${H}.quats(0)`)).foot_r;
    r = await p.eval(`${J}.rotate(0, 'foot_r', {axis:[0,1,0], deg:20})`); await settle(p);
    const y1 = await p.eval(`${H}.channel(0, 'foot_r.yaw')`), w1 = (await p.eval(`${H}.quats(0)`)).foot_r, fkr = await p.eval(`${H}.channel(0, 'fk.foot_r.rot')`);
    ok('Auto Key off and foot_r.yaw animated without a key on the frame: the drag is not refused; the yaw is left as it is and fk.foot_r.rot (its rest value) takes the turn, so the foot bone still turns by the drag (within 0.01°)',
      r.ok && r.committed && !('foot_r.yaw' in r.writes) && JSON.stringify(y1) === JSON.stringify(y0) && !fkr.keys && Array.isArray(fkr.base) && Math.abs((await eulerAngle(fkr.base)) - 20) < 1e-6 && qdiff(w1, qmul(r.input.q, w0)) < 0.01,
      `writes ${Object.keys(r.writes || {}).join(', ')}, fk.foot_r.rot ${JSON.stringify(r2(fkr))}, off by ${r.input ? qdiff(w1, qmul(r.input.q, w0)).toFixed(4) : '-'}°`);
    await p.eval(`MotionEditor.internals.T.autoKey=true`);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('K and the foot', async () => {
    const pressK = async () => {
      await p.eval(`document.activeElement&&document.activeElement.blur()`);
      const vr = await p.eval(`${H}.viewport()`);
      await mouse(p, 'mouseMoved', [vr.x + vr.width - 30, vr.y + vr.height - 60]);
      await keyEvt(p, 'k');
      await settle(p);
    };
    const keysAt = async f => p.eval(`(()=>{const c=window.__editor.app.project.chars[0];return Object.keys(c.channels).filter(id=>c.channels[id].keys.some(k=>k.f===${f})).sort()})()`);
    // a Foot without FK data: K keys the control as before
    await p.eval(`${H}.rest()`);
    await select(0, 'foot_r'); await settle(p);
    let s0 = await p.eval(`${H}.steps()`);
    await pressK();
    let s1 = await p.eval(`${H}.steps()`), k = await keysAt(0);
    ok('K with a Foot selected whose FK rotation holds no data keys the control as before (target, yaw, heel lift, knee swivel) and no FK channel, in one step "Key"',
      s1.index === s0.index + 1 && s1.reason === 'key' && k.join() === 'foot_r.pos,foot_r.roll,foot_r.swivel,foot_r.yaw', `${JSON.stringify(s1)} ${k.join(', ')}`);
    // a Foot rolled with the gizmo on frame 0: K on frame 10 keys the control and its FK rotation
    await p.eval(`${H}.rest()`);
    await select(0, 'foot_l'); await settle(p);
    await p.eval(`${J}.rotate(0, 'foot_l', {axis:[0,0,1], deg:20, space:'local'})`); await settle(p);
    await p.eval(`window.__goto(10)`); await settle(p);
    s0 = await p.eval(`${H}.steps()`);
    await pressK();
    s1 = await p.eval(`${H}.steps()`); k = await keysAt(10);
    const fk = await p.eval(`${H}.channel(0, 'fk.foot_l.rot')`);
    ok('K with a Foot selected whose FK rotation holds data keys the control and fk.foot_l.rot (the value of the frame), in one step "Key"',
      s1.index === s0.index + 1 && s1.reason === 'key' && k.join() === 'fk.foot_l.rot,foot_l.pos,foot_l.roll,foot_l.swivel,foot_l.yaw' && fk.keys.length === 2 && dist(fk.keys[1][1], fk.keys[0][1]) < 1e-9,
      `${JSON.stringify(s1)} ${k.join(', ')}`);
    // the Knee of that leg on frame 20: the control that owns it and the FK rotation of the foot, which the knee writes
    await select(0, 'calf_l'); await settle(p);
    await p.eval(`window.__goto(20)`); await settle(p);
    s0 = await p.eval(`${H}.steps()`);
    await pressK();
    s1 = await p.eval(`${H}.steps()`); k = await keysAt(20);
    ok('K with the Knee of that leg selected keys the Foot control and fk.foot_l.rot as well (a turn of the knee writes it), in one step "Key"',
      s1.index === s0.index + 1 && s1.reason === 'key' && k.join() === 'fk.foot_l.rot,foot_l.pos,foot_l.roll,foot_l.swivel,foot_l.yaw', `${JSON.stringify(s1)} ${k.join(', ')}`);
    await p.eval(`window.__goto(0)`); await settle(p);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('a clip without foot FK data', async () => {
    // The third axis is stored in a channel that the solver already has (fk.<foot>.rot); nothing else is kept. The
    // preset of a fresh editor (Arm Drag: 240 frames, eight contacts, a pinned left foot of A) has no such channel.
    const load = async extra => { await p.eval(`(async()=>{const q=${FIRST};${extra || ''};MotionEditor.internals.T.autoKey=true;await window.__editor.api.setProject(q,{frame:0});MotionEditor.internals.Kn(0,'pelvis');await ${H}.settle()})()`); };
    const poses = async () => { const out = []; for (const f of [0, 37, 120, 239]) { await p.eval(`window.__goto(${f})`); await settle(p); out.push(await p.eval(`JSON.stringify([${H}.joints(0),${H}.quats(0),${H}.joints(1),${H}.quats(1)])`)); } return out.join('|'); };
    await load();
    const none = await p.eval(`window.__editor.app.project.chars.every(c=>!Object.keys(c.channels).concat(Object.keys(c.base)).some(id=>id.startsWith('fk.')))`);
    const h0 = await p.eval(`${H}.exportHash()`), pose0 = await poses();
    // gizmo turns on it (both feet of A and a foot and a hip of B, all pinned on frame 0), then the same project again
    await setModes(false, true);
    await p.eval(`window.__goto(0)`); await settle(p);
    const did = [];
    for (const [ci, joint, spec] of [[0, 'foot_r', `{axis:[0,0,1], deg:25, space:'local'}`], [0, 'foot_l', `{axis:[0,0,1], deg:25, space:'local'}`], [1, 'foot_l', `{axis:[0.3,0.5,0.8], deg:30}`], [1, 'thigh_r', `{axis:[0,1,0], deg:-30}`]]) {
      const r = await p.eval(`${J}.rotate(${ci}, ${JSON.stringify(joint)}, ${spec})`); await settle(p);
      did.push(`${ci ? 'B' : 'A'} ${joint}: ${r.kind}${r.ok ? '' : ' refused'}`);
    }
    const wrote = (await p.eval(`${H}.chans(0)`)).concat(await p.eval(`${H}.chans(1)`));
    const hMid = await p.eval(`${H}.exportHash()`);
    await load();
    const h1 = await p.eval(`${H}.exportHash()`), pose1 = await poses();
    ok('the preset has no FK data; after gizmo turns of three feet and a hip, which write fk.foot_<s>.rot and change the export, the same project loaded again exports the same FBX text as before and shows the same pose on frames 0, 37, 120 and 239, bit for bit',
      none && h0.files.join() === 'A.fbx,B.fbx' && h0.chars > 10000 && wrote.includes('fk.foot_r.rot') && wrote.includes('fk.foot_l.rot') && hMid.hash !== h0.hash && h1.hash === h0.hash && h1.chars === h0.chars && pose1 === pose0,
      `${h0.hash} (${h0.chars} characters) / with the turns ${hMid.hash} / again ${h1.hash}; ${did.join(', ')}`);
    // a channel that holds zeros is as good as none
    await load(`q.chars.forEach(c=>{c.base['fk.foot_l.rot']=[0,0,0];c.channels['fk.foot_r.rot']={keys:[{f:0,v:[0,0,0]},{f:120,v:[0,0,0]}]}})`);
    const poseZero = await poses();
    ok('fk.foot_<s>.rot at [0, 0, 0] (a rest value, or keys) changes nothing: the pose on those frames is the same bit for bit', poseZero === pose0);
    await p.eval(`${H}.rest()`);
  });

  const errs = p.console.filter(l => /\[(error|exception)\]/.test(l));
  ok('no errors in the console', errs.length === 0, errs.slice(0, 5).join(' | '));
} catch (e) {
  failed++;
  console.log('FAIL stopped: ' + (e.stack || e));
} finally {
  await b.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
