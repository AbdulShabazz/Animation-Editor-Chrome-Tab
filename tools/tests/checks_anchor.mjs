// Headless checks of the floor anchor (editor-src/patches/17-anchor.mjs, editor/ext/anchor.js):
//   node tools/tests/checks_anchor.mjs
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9470)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work);
//                    the screenshots go to <MOTION_WORK>/anchor
//   MOTION_ONLY      regular expression: run only the groups whose name matches
// The anchor is a handle on the mat behind each wrestler that moves and turns the whole wrestler. The checks
// cover its placement, the Auto Key rules, contact pins that are held, pins that are released and stored at the
// new place, grips, the whole-clip move (Alt), Esc, undo and redo, real pointer and key events (CDP Input), and
// that nothing of the anchor reaches a project file or an export. Prints one PASS or FAIL line per check.
import { Browser, WORK } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
const PORT = +(process.env.MOTION_PORT || 9470);
const ONLY = process.env.MOTION_ONLY ? new RegExp(process.env.MOTION_ONLY, 'i') : null;
const OUT = path.join(WORK, 'anchor');
fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const b = await Browser.launch({ port: PORT });
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const near = (a, b, tol) => Array.isArray(a) ? a.length === b.length && a.every((v, i) => near(v, b[i], tol)) : Math.abs(a - b) <= tol;
const r1 = v => Array.isArray(v) ? v.map(r1) : Math.round(v * 10) / 10;
const DEG = Math.PI / 180;
// the turn of the editor about the vertical axis: a point [x, z] about a pivot [x, z]
const turned = (p, pivot, deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), x = p[0] - pivot[0], z = p[1] - pivot[1]; return [pivot[0] + x * c + z * s, pivot[1] - x * s + z * c]; };

// Helpers in the page (window.__a).
function installHelpers() {
  const e = window.__editor, core = MotionEditor.internals, t = window.__a = {};
  // the pose on screen belongs to the project and the frame of now
  t.settle = () => new Promise(res => {
    const t0 = performance.now();
    (function wait() {
      const s = e.app.solver, p = e.app.pose;
      if ((!s.busy && !s.pending && p && p.rev === s.rev && p.frame === e.app.frame) || performance.now() - t0 > 8000) setTimeout(res, 40); else setTimeout(wait, 15);
    })();
  });
  // joints of a wrestler in the pose on screen
  t.joints = ci => {
    const buf = e.app.pose.buf, out = {};
    let o = 0;
    for (let i = 0; i < ci; i++) o += e.app.rigs[i].skel.names.length * 7;
    e.app.rigs[ci].skel.names.forEach((n, i) => { out[n] = [buf[o + i * 7], buf[o + i * 7 + 1], buf[o + i * 7 + 2]]; });
    return out;
  };
  t.diag = () => e.app.pose.diag.filter(d => d.type !== 'info').map(d => ({ type: d.type, ci: d.ci, eff: d.eff, msg: d.msg }));
  t.text = () => JSON.stringify(e.app.project);
  t.steps = () => { const h = e.api.history(), c = h.entries[h.index]; return { index: h.index, length: h.entries.length, reason: c && c.reason, label: c && c.label }; };
  t.pins = id => e.app.project.contacts.filter(c => c.char === id).map(c => JSON.parse(JSON.stringify(c)));
  t.root = ci => { const c = e.app.project.chars[ci]; return { base: [c.base['root.pos'], c.base['root.yaw']], pos: c.channels['root.pos'] ? c.channels['root.pos'].keys.map(k => [k.f, k.v]) : null, yaw: c.channels['root.yaw'] ? c.channels['root.yaw'].keys.map(k => [k.f, k.v]) : null }; };
  // both wrestlers in their rest stance (the rest values of the first project) without keys, contacts or Body
  // Follow; then mat pins on the given limbs of A. The clip name holds no "anchor", so that the export checks can
  // look for the word.
  const first = e.api.project();
  t.rest = async (pins = []) => {
    const p = e.api.project();
    p.name = 'Mat test'; p.chars.forEach((c, i) => { c.channels = {}; c.base = JSON.parse(JSON.stringify(first.chars[i].base)); c.follow = { driver: 'none', allowH: true, allowV: true, allowR: true }; });
    p.contacts = []; p.markers = []; p.tracks = []; p.notifies = [];
    core.T.autoKey = true;
    await e.api.setProject(p, { frame: 0 });
    core.Kn(0, 'pelvis');
    for (const eff of pins) core.Ze('pin-toggle', { ci: 0, eff, on: true });
    await t.settle();
  };
  t.armDrag = async frame => {
    core.T.autoKey = true;
    e.api.applyClip(e.io.clips.library.builtin.find(c => c.name === 'Arm Drag'));
    window.__goto(frame);
    core.Kn(0, 'pelvis');
    await t.settle();
  };
  t.viewport = () => { const r = document.querySelector('.viewport').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; };
  t.camera = () => e.vp.camera.position.toArray().concat(e.vp.orbit.target.toArray());
  // the page position of a point [x, z] of the mat, and whether it lies on the canvas of the viewport
  t.screenOf = ([x, z]) => {
    const cv = e.vp.renderer.domElement, r = cv.getBoundingClientRect(), v = new MotionEditor.internals.ya.Vector3(x, 0, z).project(e.vp.activeCam);
    const at = [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
    const top = document.elementFromPoint(at[0], at[1]);
    return { at, onCanvas: top === cv, top: top ? top.tagName + (top.className ? '.' + String(top.className).replace(/ /g, '.') : '') : null };
  };
  t.toasts = () => [...document.querySelectorAll('.toasts .toast')].map(x => x.textContent);
  const fnv = u => { let h = 2166136261; for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); return h >>> 0; };
  // The time stamps that every export writes (FBX creation time, ISO dates), made equal for a comparison.
  t.stamp = s => s.replace(/(\t(?:Year|Month|Day|Hour|Minute|Second|Millisecond): )\d+/g, '$1#').replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z?/g, '#');
  // Content of a file without its time stamps, as a hash: a text file decoded and stamped, a GLB as its bytes.
  const content = (name, u) => /\.glb$/.test(name) ? `${u.length} ${fnv(u)}` : String(fnv(new TextEncoder().encode(t.stamp(new TextDecoder().decode(u)))));
  // The entries of the bundle ZIP (stored, not compressed) as [name, content]; `end` tells that the central
  // directory and its end record follow the entries.
  t.zip = async blob => {
    const u = new Uint8Array(await blob.arrayBuffer()), dv = new DataView(u.buffer), entries = [];
    let o = 0, central = 0;
    while (o + 30 <= u.length && dv.getUint32(o, true) === 0x04034b50) {
      const n = dv.getUint16(o + 26, true), x = dv.getUint16(o + 28, true), size = dv.getUint32(o + 18, true), name = new TextDecoder().decode(u.subarray(o + 30, o + 30 + n));
      entries.push([name, content(name, u.subarray(o + 30 + n + x, o + 30 + n + x + size))]);
      o += 30 + n + x + size;
    }
    while (o + 46 <= u.length && dv.getUint32(o, true) === 0x02014b50) { central++; o += 46 + dv.getUint16(o + 28, true) + dv.getUint16(o + 30, true) + dv.getUint16(o + 32, true); }
    return { entries, bytes: u.length, end: central === entries.length && o + 22 === u.length && dv.getUint32(o, true) === 0x06054b50 };
  };
  // the files of the export bundle as text (a GLB as its length, a hash of its bytes and its JSON chunk), and the ZIP
  t.bundle = async () => {
    const out = {}, r = await e.io.exp.buildBundle(() => {}, { fbx: true, glb: true, json: true });
    const zip = await t.zip(await r.zip());
    zip.same = JSON.stringify(zip.entries) === JSON.stringify(r.files.map(f => [f.name, content(f.name, typeof f.data === 'string' ? new TextEncoder().encode(f.data) : new Uint8Array(f.data))]));
    out['(zip)'] = JSON.stringify(zip);
    for (const f of r.files) {
      if (typeof f.data === 'string') { out[f.name] = f.data; continue; }
      const u = new Uint8Array(f.data), dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
      out[f.name] = `glb ${u.length} ${fnv(u)} ` + new TextDecoder().decode(u.subarray(20, 20 + dv.getUint32(12, true)));
    }
    return out;
  };
}

const A = 'window.__editor.api.anchor', H = 'window.__a';
// the JSON chunks of the GLB files of a bundle (see bundle in the page helpers)
const glbJson = files => Object.keys(files).filter(n => /\.glb$/.test(n)).map(n => files[n].replace(/^glb \d+ \d+ /, ''));
const settle = p => p.eval(`${H}.settle()`);
const shot = async (p, name) => { const file = path.join(OUT, name + '.png'); await p.screenshot(file, await p.eval(`${H}.viewport()`)); return file; };
// Real pointer events (CDP Input). modifiers: 1 Alt, 2 Ctrl.
const mouse = (p, type, [x, y], modifiers = 0) => p.send('Input.dispatchMouseEvent', { type, x, y, modifiers, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : type === 'mousePressed' ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 });
const held = (p, [x, y], modifiers = 0) => p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, modifiers, button: 'left', buttons: 1 });
async function dragPath(p, from, to, { steps = 8, modifiers = 0, release = true, during = null } = {}) {
  await mouse(p, 'mouseMoved', from, modifiers);
  await sleep(60);
  await mouse(p, 'mousePressed', from, modifiers);
  for (let i = 1; i <= steps; i++) { await held(p, [from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps], modifiers); await sleep(25); }
  if (during) await during();
  if (release) { await mouse(p, 'mouseReleased', to, modifiers); await sleep(60); }
}
const key = async (p, k, vk, code = k) => {
  await p.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk });
  await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
  await sleep(60);
};
const group = async (name, fn) => {
  if (ONLY && !ONLY.test(name)) return;
  console.log(`# ${name}`);
  try { await fn(); } catch (e) { failed++; console.log(`FAIL ${name}: stopped: ` + (e.stack || e)); }
};

try {
  const p = await b.newPage();
  await p.waitFor('window.__editor && window.__editor.api && window.__editor.api.anchor && window.__editor.api.history && window.__editor.api.tracks');
  await p.call(installHelpers);
  await settle(p);
  const K = await p.eval('window.__editor.anchor.constants');

  // ---------------------------------------------------------------------------------------------------------------
  await group('placement', async () => {
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    const a = await p.eval(`${A}.info(0)`), bb = await p.eval(`${A}.info(1)`), ja = await p.eval(`${H}.joints(0)`), jb = await p.eval(`${H}.joints(1)`);
    await shot(p, '01_before');
    ok('the anchor of the selected wrestler is shown on the mat, 50 cm behind the pelvis against the facing',
      a.shown && a.selected && a.yaw === 0 && near(a.pelvis, [ja.pelvis[0], ja.pelvis[2]], 1e-4) && near(a.anchor, [ja.pelvis[0], 0, ja.pelvis[2] - 50], 1e-4) && near(a.behind, 50, 1e-9),
      `pelvis ${r1(a.pelvis)}, anchor ${r1(a.anchor)}`);
    ok('the other wrestler has one too, behind its own facing (180 degrees), and it is dimmed',
      bb.shown && !bb.selected && bb.yaw === 180 && near(bb.anchor, [jb.pelvis[0], 0, jb.pelvis[2] + 50], 1e-4) && bb.opacity < a.opacity * .6, `anchor ${r1(bb.anchor)}, opacity ${r1(bb.opacity)} against ${r1(a.opacity)}`);
    const scene = await p.eval(`(()=>{const e=window.__editor,a=e.anchor,g=a.items[0].group;return {inScene:e.vp.scene.children.includes(a.root),y:g.position.y,parts:Object.keys(a.items[0].parts),
      visible:g.visible,parent:g.parent===a.root,handles:e.vp.handleGroup.children.includes(g),character:e.vp.views.some(v=>{let f=false;v.group.traverse(o=>{if(o===g)f=true});return f})}})()`);
    ok('it is drawn in a group of its own: not a control handle, not part of a character', scene.inScene && scene.visible && scene.parent && !scene.handles && !scene.character && scene.y > 0 && scene.y < 2
      && ['disc', 'glyph', 'arrows', 'band', 'tether'].every(n => scene.parts.includes(n)), scene.parts.join(', '));
    await p.eval(`MotionEditor.internals.Kn(1,"pelvis")`);
    const a2 = await p.eval(`${A}.info(0)`), b2 = await p.eval(`${A}.info(1)`);
    ok('selecting the other wrestler makes its anchor the bright one', b2.selected && !a2.selected && b2.opacity > a2.opacity * 1.5);
    await p.eval(`MotionEditor.internals.Kn(0,"pelvis")`);

    // the Anchor button of the viewport toolbar
    const before = await p.eval(`${H}.text()`);
    const click = `[...document.querySelectorAll(".vp-bar button")].find(x=>x.textContent==="Anchor").click()`;
    await p.eval(click);
    let s = await p.eval(`({shown:${A}.info(0).shown,on:document.querySelector(".vp-bar .anchor-show").classList.contains("on"),ui:localStorage.getItem("${K.UI_KEY}"),same:${H}.text()===${JSON.stringify(before)}})`);
    ok('the Anchor button of the viewport toolbar hides it; the choice is kept in localStorage and the project is untouched',
      !s.shown && !s.on && JSON.parse(s.ui).show === false && s.same, s.ui);
    const hidden = await p.eval(`window.__editor.api.sheet({frames:[0],views:["top"],cellW:420,overlay:false})`);
    await p.eval(click);
    s = await p.eval(`({shown:${A}.info(0).shown,on:document.querySelector(".vp-bar .anchor-show").classList.contains("on"),ui:localStorage.getItem("${K.UI_KEY}")})`);
    ok('the button shows it again', s.shown && s.on && JSON.parse(s.ui).show === true);
    const sheet = await p.eval(`window.__editor.api.sheet({frames:[0],views:["top"],cellW:420,overlay:false})`);
    const raw = await p.eval(`window.__editor.anchor.sheetUnwrapped({frames:[0],views:["top"],cellW:420,overlay:false})`);
    ok('contact sheets never show the anchor', sheet === hidden && raw !== sheet && sheet.length > 2000, `${sheet.length} characters; with the anchor drawn the picture differs: ${raw !== sheet}`);
    await settle(p);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('Auto Key rules', async () => {
    await p.eval(`${H}.rest([])`);
    const j0 = await p.eval(`${H}.joints(1)`), s0 = await p.eval(`${H}.steps()`), base = (await p.eval(`${H}.root(1)`)).base;
    let r = await p.eval(`${A}.move(1,{dx:30,dz:-12})`);
    await settle(p);
    let root = await p.eval(`${H}.root(1)`), j = await p.eval(`${H}.joints(1)`), s = await p.eval(`${H}.steps()`);
    ok('Auto Key on: a move keys root.pos on the frame (exactly the move added); the rest value and root.yaw are untouched',
      r.ok && !r.cancelled && r.mode === 'frame' && JSON.stringify(root.pos) === JSON.stringify([[0, [base[0][0] + 30, base[0][1], base[0][2] - 12]]]) && root.yaw === null && JSON.stringify(root.base) === JSON.stringify(base),
      JSON.stringify(root.pos));
    ok('the whole wrestler moved by that amount', Object.keys(j0).every(n => near(j[n], [j0[n][0] + 30, j0[n][1], j0[n][2] - 12], 1e-3)));
    ok('one drag is one undo step named "Anchor"', s.index === s0.index + 1 && s.reason === 'anchor' && s.label === 'Anchor', JSON.stringify(s));

    await p.eval(`${H}.rest([])`);
    await p.eval(`MotionEditor.internals.T.autoKey=false`);
    r = await p.eval(`${A}.move(1,{dx:-20,dz:8})`);
    root = await p.eval(`${H}.root(1)`);
    ok('Auto Key off, no keys: the move changes the rest value', r.ok && root.pos === null && JSON.stringify(root.base[0]) === JSON.stringify([base[0][0] - 20, base[0][1], base[0][2] + 8]), JSON.stringify(root.base));

    // root.pos animated (keys on 0 and 60)
    await p.eval(`(async()=>{const e=window.__editor,pr=e.api.project();pr.chars[1].channels["root.pos"]={keys:[{f:0,v:[0,0,62]},{f:60,v:[40,0,62]}]};await e.api.setProject(pr,{frame:30});MotionEditor.internals.Kn(1,"pelvis");await ${H}.settle()})()`);
    const text = await p.eval(`${H}.text()`), st = await p.eval(`${H}.steps()`);
    r = await p.eval(`${A}.move(1,{dx:25})`);
    let now = await p.eval(`({same:${H}.text()===${JSON.stringify(text)},steps:${H}.steps(),toast:${H}.toasts().slice(-1)[0],state:${A}.state()})`);
    ok('Auto Key off, animated, no key on the frame: the move is refused with a message and nothing changes',
      r.ok === false && /no key on this frame/.test(r.error) && now.same && now.steps.index === st.index && /no key on this frame/.test(now.toast) && !now.state.dragging, r.error);
    await p.eval(`window.__goto(60)`);
    r = await p.eval(`${A}.move(1,{dx:25})`);
    root = await p.eval(`${H}.root(1)`);
    ok('on a frame with a key the move changes that key and adds none', r.ok && JSON.stringify(root.pos) === JSON.stringify([[0, [0, 0, 62]], [60, [65, 0, 62]]]), JSON.stringify(root.pos));
    await p.eval(`MotionEditor.internals.T.autoKey=true;window.__goto(30)`);
    r = await p.eval(`${A}.move(1,{dx:0,dz:10})`);
    root = await p.eval(`${H}.root(1)`);
    ok('with Auto Key on, the same frame takes a new key', r.ok && root.pos.length === 3 && root.pos[1][0] === 30 && near(root.pos[1][1][2], 72, 1e-9), JSON.stringify(root.pos));

    // a turn: about the pelvis
    await p.eval(`${H}.rest([])`);
    const jb = await p.eval(`${H}.joints(1)`);
    r = await p.eval(`${A}.move(1,{dyaw:40})`);
    await settle(p);
    root = await p.eval(`${H}.root(1)`); j = await p.eval(`${H}.joints(1)`);
    const pivot = [jb.pelvis[0], jb.pelvis[2]], rootXZ = turned([base[0][0], base[0][2]], pivot, 40), i = await p.eval(`${A}.info(1)`);
    ok('a turn keys root.yaw and root.pos: the wrestler turns about the vertical axis through the pelvis',
      r.ok && near(r.pivot, pivot, 1e-4) && JSON.stringify(root.yaw) === '[[0,220]]' && near([root.pos[0][1][0], root.pos[0][1][2]], rootXZ, 1e-9) && near(j.pelvis, jb.pelvis, 1e-3) && i.yaw === 220,
      `pelvis ${r1(jb.pelvis)} -> ${r1(j.pelvis)}, yaw ${i.yaw}`);
    ok('every joint went through that turn (the pose is unchanged)', Object.keys(jb).every(n => { const q = turned([jb[n][0], jb[n][2]], pivot, 40); return near(j[n], [q[0], jb[n][1], q[1]], 2e-3); }));
    const h = turned([jb.pelvis[0], jb.pelvis[2] + 50], pivot, 40);
    ok('the anchor swings round with the wrestler and stays behind it', near(i.anchor, [h[0], 0, h[1]], 1e-3), `anchor ${r1(i.anchor)}`);

    // no change, no step
    const s1 = await p.eval(`${H}.steps()`);
    r = await p.eval(`${A}.move(1,{dx:0,dz:0,dyaw:0})`);
    ok('a move by nothing is no undo step', r.ok && r.cancelled && (await p.eval(`${H}.steps()`)).index === s1.index);
    r = await p.eval(`${A}.move(7,{dx:5})`);
    ok('an unknown wrestler is refused', r.ok === false && /no wrestler/.test(r.error), r.error);
    r = await p.eval(`${A}.move(1,{dx:10,dy:-4})`);
    root = await p.eval(`${H}.root(1)`);
    ok('dy is read as dz, the second axis of the mat (the anchor never changes the height)', r.ok && r.dz === -4 && near(root.pos[0][1][1], base[0][1], 0), JSON.stringify(root.pos));
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('pins that are held', async () => {
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    const j0 = await p.eval(`${H}.joints(0)`), pins0 = JSON.stringify(await p.eval(`${H}.pins("A")`));
    await p.eval(`${A}.begin(0,{kind:"move"})`);
    let st = await p.eval(`${A}.drag({dx:20,dz:10})`);
    await settle(p);
    const during = await p.eval(`${H}.joints(0)`);
    await shot(p, '02_drag_pins_held');
    ok('during the drag the pins are held: the label says so, no pin is marked', st.dragging && !st.suspended && st.pins === 2 && st.carried === 0 && st.marks === 0 && /2 pins held/.test(st.label), st.label);
    ok('the feet stay planted while the body moves', near(during.foot_l, j0.foot_l, .05) && near(during.foot_r, j0.foot_r, .05) && near(during.pelvis, [j0.pelvis[0] + 20, j0.pelvis[1], j0.pelvis[2] + 10], .5),
      `pelvis ${r1(j0.pelvis)} -> ${r1(during.pelvis)}, left foot ${r1(during.foot_l)}`);
    const r = await p.eval(`${A}.end()`);
    await settle(p);
    const j = await p.eval(`${H}.joints(0)`), root = await p.eval(`${H}.root(0)`);
    ok('on release the pins are exactly as they were, and Root Travel has the move', r.ok && !r.suspended && r.pins.length === 2 && r.pins.every(k => !k.repinned) && JSON.stringify(await p.eval(`${H}.pins("A")`)) === pins0
      && JSON.stringify(root.pos) === '[[0,[20,0,-52.000000000000014]]]' && near(j.foot_l, j0.foot_l, .05) && near(j.pelvis, during.pelvis, .01), JSON.stringify(root.pos));
    ok('no problem is reported on the frame', (await p.eval(`${H}.diag()`)).length === 0);

    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    const pinsT = JSON.stringify(await p.eval(`${H}.pins("A")`));
    const rt = await p.eval(`${A}.move(0,{dyaw:30})`);
    await settle(p);
    const jt = await p.eval(`${H}.joints(0)`);
    ok('a turn of 30 degrees is held as well: feet planted, pelvis in place, facing turned',
      rt.ok && !rt.suspended && JSON.stringify(await p.eval(`${H}.pins("A")`)) === pinsT && near(jt.foot_l, j0.foot_l, .05) && near(jt.foot_r, j0.foot_r, .05) && near(jt.pelvis, j0.pelvis, .5) && (await p.eval(`${A}.info(0)`)).yaw === 30,
      `pelvis ${r1(jt.pelvis)}`);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('pins that are released', async () => {
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    const j0 = await p.eval(`${H}.joints(0)`), jb0 = await p.eval(`${H}.joints(1)`), pins0 = await p.eval(`${H}.pins("A")`), text0 = await p.eval(`${H}.text()`), s0 = await p.eval(`${H}.steps()`);
    await p.eval(`${A}.begin(0,{kind:"move"})`);
    let st = await p.eval(`${A}.drag({dx:30})`);
    ok('30 cm are still within reach of the planted feet', !st.suspended && st.why === null);
    st = await p.eval(`${A}.drag({dx:120,dz:-30})`);
    await settle(p);
    const during = await p.eval(`${H}.joints(0)`), look = await p.eval(`(()=>{const a=window.__editor.anchor,it=a.items[0];return {rim:it.parts.rim.material.color.getHex(),label:document.querySelector(".anchor-label").className,
      marks:a.root.children.find(c=>c.name==="anchor-marks").children.map(m=>[m.material.color.getHex(),m.position.toArray()]),same:${H}.text()===${JSON.stringify(text0)},steps:${H}.steps().index,toast:${H}.toasts().slice(-1)[0]}})()`);
    await shot(p, '03_drag_pins_released');
    ok('a move beyond reach releases the pins for the rest of the drag, with the reason',
      st.suspended && st.carried === 2 && /out of reach|cannot be held/.test(st.why) && /2 pins released: they snap here on release/.test(st.label), `${st.why} | ${st.label}`);
    ok('feedback: the anchor and the label turn red, each pin shows a red ring at the limb and a grey ring where it was, a message explains it',
      look.rim === 0xff4d6d && /susp/.test(look.label) && look.marks.length === 4 && look.marks.filter(m => m[0] === 0xff4d6d).length === 2 && look.marks.filter(m => m[0] === 0x94a3b8).length === 2
      && /travel with the wrestler and snap to the new place on release/.test(look.toast), look.toast);
    const ghost = look.marks.filter(m => m[0] === 0x94a3b8).map(m => [m[1][0], m[1][2]]), red = look.marks.filter(m => m[0] === 0xff4d6d).map(m => [m[1][0], m[1][2]]);
    ok('the grey rings are at the old places of the pins, the red rings at the feet', pins0.every(k => ghost.some(g => near(g, [k.pos[0], k.pos[2]], 1e-3)))
      && [during.foot_l, during.foot_r].every(f => red.some(g => near(g, [f[0], f[2]], 1e-3))));
    ok('while released the whole wrestler travels as one rigid body (the pose of the start of the drag)',
      Object.keys(j0).every(n => near(during[n], [j0[n][0] + 120, j0[n][1], j0[n][2] - 30], 2e-3)), `left foot ${r1(j0.foot_l)} -> ${r1(during.foot_l)}`);
    ok('nothing is stored before the release', look.same && look.steps === s0.index);
    st = await p.eval(`${A}.drag({dx:10})`);
    ok('the pins stay released when the drag comes back within reach', st.suspended && st.carried === 2);
    await p.eval(`${A}.drag({dx:120,dz:-30})`);
    const r = await p.eval(`${A}.end()`);
    await settle(p);
    const pins = await p.eval(`${H}.pins("A")`), j = await p.eval(`${H}.joints(0)`), jb = await p.eval(`${H}.joints(1)`), text1 = await p.eval(`${H}.text()`), s1 = await p.eval(`${H}.steps()`);
    await shot(p, '04_after_release');
    ok('on release every pin is stored at its new place on the mat: exactly the move added, same height, yaw and interval',
      r.ok && r.suspended && r.pins.every(k => k.repinned) && pins.length === 2 && pins.every((k, i) => JSON.stringify(k) === JSON.stringify({ ...pins0[i], pos: [pins0[i].pos[0] + 120, pins0[i].pos[1], pins0[i].pos[2] - 30] })),
      pins.map(k => `${k.name} ${JSON.stringify(r1(k.pos))}`).join(', '));
    ok('the pose is the pose of before, at the new place, and the opponent did not move',
      Object.keys(j0).every(n => near(j[n], [j0[n][0] + 120, j0[n][1], j0[n][2] - 30], 2e-3)) && Object.keys(jb0).every(n => near(jb[n], jb0[n], 1e-4)));
    ok('the pins hold there: no problem on the frame, the marks are gone', (await p.eval(`${H}.diag()`)).length === 0 && (await p.eval(`${A}.state()`)).marks === 0);
    ok('it is one undo step', s1.index === s0.index + 1 && s1.reason === 'anchor');
    await p.eval(`window.__editor.api.undo()`);
    const undone = await p.eval(`${H}.text()`);
    await p.eval(`window.__editor.api.redo()`);
    ok('undo restores Root Travel and the pins exactly, redo brings the move back exactly', undone === text0 && (await p.eval(`${H}.text()`)) === text1 && text0 !== text1);

    // the next frames of the interval
    await p.eval(`window.__goto(120)`);
    await settle(p);
    const later = await p.eval(`({j:${H}.joints(0),diag:${H}.diag().length})`);
    ok('the pins are at the new place on all their frames (frame 120: same pose, no problem)', later.diag === 0 && near(later.j.foot_l, j.foot_l, 1e-3) && near(later.j.pelvis, j.pelvis, 1e-3));

    // a turn beyond what a planted foot allows
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    const rt = await p.eval(`${A}.move(0,{dyaw:120})`);
    await settle(p);
    const pt = await p.eval(`${H}.pins("A")`), jt = await p.eval(`${H}.joints(0)`), pivot = [j0.pelvis[0], j0.pelvis[2]];
    ok('a turn of 120 degrees releases the pins (a planted foot would be twisted) and stores them turned about the pelvis',
      rt.ok && rt.suspended && /twisted/.test(rt.why) && pt.every((k, i) => near([k.pos[0], k.pos[2]], turned([pins0[i].pos[0], pins0[i].pos[2]], pivot, 120), 1e-9) && k.pos[1] === pins0[i].pos[1] && k.yaw === pins0[i].yaw + 120),
      `${rt.why}; yaw ${pt.map(k => k.yaw)}`);
    ok('the pose is unchanged, turned about the pelvis', Object.keys(j0).every(n => { const q = turned([j0[n][0], j0[n][2]], pivot, 120); return near(jt[n], [q[0], j0[n][1], q[1]], 3e-3); }) && (await p.eval(`${H}.diag()`)).length === 0);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('Esc and interruptions', async () => {
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    const j0 = await p.eval(`${H}.joints(0)`), text0 = await p.eval(`${H}.text()`), s0 = await p.eval(`${H}.steps()`);
    await p.eval(`${A}.begin(0,{})`);
    await p.eval(`${A}.drag({dx:150,dyaw:50})`);
    await settle(p);
    const moved = await p.eval(`${H}.joints(0)`);
    await key(p, 'Escape', 27);
    await settle(p);
    const st = await p.eval(`${A}.state()`), j = await p.eval(`${H}.joints(0)`);
    ok('Esc during a drag with released pins cancels it: project, history and pose are as before',
      !near(moved.pelvis, j0.pelvis, 50) && !st.dragging && st.marks === 0 && (await p.eval(`${H}.text()`)) === text0 && (await p.eval(`${H}.steps()`)).index === s0.index && Object.keys(j0).every(n => near(j[n], j0[n], 1e-4))
      && (await p.eval(`MotionEditor.internals.T.live.length`)) === 0);
    await p.eval(`${A}.begin(0,{})`);
    await p.eval(`${A}.drag({dx:150})`);
    const c = await p.eval(`${A}.cancel()`);
    ok('api.anchor.cancel() does the same', c.cancelled && (await p.eval(`${H}.text()`)) === text0 && (await p.eval(`${H}.steps()`)).index === s0.index);
    await p.eval(`${A}.begin(0,{})`);
    await p.eval(`${A}.drag({dx:150})`);
    await p.eval(`window.__goto(12)`);
    await settle(p);
    ok('a change of frame ends the drag without a step', !(await p.eval(`${A}.state()`)).dragging && (await p.eval(`${H}.text()`)) === text0 && (await p.eval(`${H}.steps()`)).index === s0.index && (await p.eval(`${H}.diag()`)).length === 0);
    await p.eval(`window.__goto(0)`);
    await p.eval(`${A}.begin(0,{})`);
    await p.eval(`${A}.drag({dx:150})`);
    await p.eval(`MotionEditor.internals.Lr(1,"head.rot",[5,0,0])`);
    await settle(p);
    const after = await p.eval(`({dragging:${A}.state().dragging,pins:JSON.stringify(${H}.pins("A")),root:${H}.root(0),steps:${H}.steps()})`);
    ok('an edit made elsewhere during the drag ends the drag and keeps only that edit', !after.dragging && after.root.pos === null && after.pins === JSON.stringify(JSON.parse(text0).contacts) && after.steps.index === s0.index + 1 && after.steps.reason === 'value');
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('grips', async () => {
    await p.eval(`${H}.armDrag(100)`);
    const j0 = await p.eval(`${H}.joints(0)`), jb0 = await p.eval(`${H}.joints(1)`), c0 = await p.eval(`window.__editor.api.project().contacts`), d0 = (await p.eval(`${H}.diag()`)).filter(d => d.type === 'contact').length;
    const active = c0.filter(c => c.char === 'A' && c.start <= 100 && c.end >= 100);
    const r = await p.eval(`${A}.move(0,{dx:-70,dz:-45})`);
    await settle(p);
    const j = await p.eval(`${H}.joints(0)`), jb = await p.eval(`${H}.joints(1)`), c1 = await p.eval(`window.__editor.api.project().contacts`), diag = await p.eval(`${H}.diag()`);
    const grip0 = c0.find(c => c.type === 'grip'), grip1 = c1.find(c => c.type === 'grip');
    ok('on frame 100 of Arm Drag wrestler A has two foot pins and a grip; a move away releases all three',
      active.length === 3 && d0 === 0 && r.ok && r.suspended && r.pins.length === 3 && r.pins.every(k => k.repinned) && r.pins.some(k => k.type === 'grip'), r.why);
    ok('the grip keeps its bone and its interval and takes a new offset; the mat pins took the move; the other contacts are untouched',
      grip1.tBone === grip0.tBone && grip1.start === grip0.start && grip1.end === grip0.end && !near(grip1.off, grip0.off, 20)
      && c1.every((k, i) => active.some(q => q.id === k.id) ? (k.type === 'grip' || near(k.pos, [c0[i].pos[0] - 70, c0[i].pos[1], c0[i].pos[2] - 45], 1e-9)) : JSON.stringify(k) === JSON.stringify(c0[i])),
      `offset ${JSON.stringify(r1(grip0.off))} -> ${JSON.stringify(r1(grip1.off))}`);
    ok('the pinned limbs of A (both feet, the gripping hand) are where the move puts them, and the grip holds there (no contact problem)',
      ['foot_l', 'foot_r', 'hand_r'].every(n => near(j[n], [j0[n][0] - 70, j0[n][1], j0[n][2] - 45], .02)) && diag.filter(d => d.type === 'contact').length === 0, `right hand ${r1(j0.hand_r)} -> ${r1(j.hand_r)}`);
    ok('the opponent did not move', Object.keys(jb0).every(n => near(jb[n], jb0[n], .02)));
    // Body Follow of Arm Drag (driver: right hand) smooths over the Root Travel of the neighbouring frames, which the
    // key on frame 100 does not move; without that smoothing the whole wrestler is the pose of before at the new place.
    await p.eval(`(async()=>{const e=window.__editor,pr=e.api.project();Object.assign(pr.chars[0].base,{"follow.smooth":0,"follow.lag":0});await e.api.setProject(pr,{frame:100});MotionEditor.internals.Kn(0,"pelvis");await ${H}.settle()})()`);
    const k0 = await p.eval(`${H}.joints(0)`), rk = await p.eval(`${A}.move(0,{dx:-70,dz:-45})`);
    await settle(p);
    const k1 = await p.eval(`${H}.joints(0)`), worst = Math.max(...Object.keys(k0).map(n => Math.hypot(k1[n][0] - k0[n][0] + 70, k1[n][1] - k0[n][1], k1[n][2] - k0[n][2] + 45)));
    ok('with the smoothing of Body Follow off, wrestler A is exactly the pose of before at the new place, hand included',
      rk.ok && rk.suspended && rk.pins.length === 3 && worst < .02 && (await p.eval(`${H}.diag()`)).filter(d => d.type === 'contact').length === 0, `largest joint difference ${worst.toFixed(4)} cm`);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('whole clip (Alt)', async () => {
    await p.eval(`${H}.armDrag(60)`);
    const p0 = await p.eval(`window.__editor.api.project()`), s0 = await p.eval(`${H}.steps()`);
    const at = async f => { await p.eval(`window.__goto(${f})`); await settle(p); return p.eval(`({a:${H}.joints(0),b:${H}.joints(1)})`); };
    const before = { 0: await at(0), 20: await at(20), 236: await at(236) };
    await at(60);
    const r = await p.eval(`${A}.move(0,{dx:30,dz:-20,clip:true})`);
    const p1 = await p.eval(`window.__editor.api.project()`), s1 = await p.eval(`${H}.steps()`);
    const keys = c => c.channels['root.pos'].keys;
    ok('Alt moves every Root Travel key of the wrestler by the move and adds none',
      r.ok && r.mode === 'clip' && r.keys === 4 + p0.chars[0].channels['root.yaw'].keys.length && keys(p1.chars[0]).length === 4 && keys(p1.chars[0]).every((k, i) => k.f === keys(p0.chars[0])[i].f
        && JSON.stringify(k.v) === JSON.stringify([keys(p0.chars[0])[i].v[0] + 30, keys(p0.chars[0])[i].v[1], keys(p0.chars[0])[i].v[2] - 20])), keys(p1.chars[0]).map(k => `${k.f}: ${JSON.stringify(r1(k.v))}`).join(', '));
    ok('every mat pin of the wrestler moves with it on all its intervals; the grip, the opponent and its pins are untouched',
      r.matPins === 4 && p1.contacts.every((k, i) => k.char === 'A' && k.type === 'pin' ? JSON.stringify(k) === JSON.stringify({ ...p0.contacts[i], pos: [p0.contacts[i].pos[0] + 30, p0.contacts[i].pos[1], p0.contacts[i].pos[2] - 20] })
        : JSON.stringify(k) === JSON.stringify(p0.contacts[i])) && JSON.stringify(p1.chars[1]) === JSON.stringify(p0.chars[1]));
    ok('it is one undo step', s1.index === s0.index + 1 && s1.reason === 'anchor');
    let same = true, note = '';
    for (const f of [0, 20, 236]) {
      const now = await at(f);
      const okA = Object.keys(now.a).every(n => near(now.a[n], [before[f].a[n][0] + 30, before[f].a[n][1], before[f].a[n][2] - 20], .02)), okB = Object.keys(now.b).every(n => near(now.b[n], before[f].b[n], .02));
      if (!okA || !okB) { same = false; note += ` frame ${f}: A ${okA}, B ${okB}`; }
    }
    ok('the motion is the same at the new place (frames 0, 20 and 236: every joint of A moved by the move, B unchanged)', same, note);

    // a turn of the whole clip, with Auto Key off on a frame without a key
    await p.eval(`${H}.armDrag(60)`);
    const q0 = await p.eval(`window.__editor.api.project()`);
    await p.eval(`MotionEditor.internals.T.autoKey=false`);
    const refused = await p.eval(`${A}.move(0,{dyaw:90})`);
    const j60 = await p.eval(`${H}.joints(0)`);
    const rt = await p.eval(`${A}.move(0,{dyaw:90,clip:true})`);
    const p2 = await p.eval(`window.__editor.api.project()`), pivot = [j60.pelvis[0], j60.pelvis[2]];
    ok('the whole-clip move does not depend on Auto Key (the same turn on the frame alone is refused there)', refused.ok === false && rt.ok && rt.mode === 'clip' && near(rt.pivot, pivot, 1e-3));
    ok('a turn of the whole clip turns every root.pos key about the pelvis of the frame on screen and adds the angle to every root.yaw key, mat pin yaw included',
      keys(p2.chars[0]).every((k, i) => near([k.v[0], k.v[2]], turned([keys(q0.chars[0])[i].v[0], keys(q0.chars[0])[i].v[2]], rt.pivot, 90), 1e-9) && k.v[1] === keys(q0.chars[0])[i].v[1])
      && p2.chars[0].channels['root.yaw'].keys.every((k, i) => k.v === q0.chars[0].channels['root.yaw'].keys[i].v + 90)
      && p2.contacts.every((k, i) => k.char === 'A' && k.type === 'pin' ? k.yaw === q0.contacts[i].yaw + 90 && near([k.pos[0], k.pos[2]], turned([q0.contacts[i].pos[0], q0.contacts[i].pos[2]], rt.pivot, 90), 1e-9) : JSON.stringify(k) === JSON.stringify(q0.contacts[i])),
      p2.chars[0].channels['root.yaw'].keys.map(k => `${k.f}: ${k.v}`).join(', '));
    await at(0);
    const j0 = await p.eval(`${H}.joints(0)`), d = await p.eval(`${H}.diag()`);
    ok('on frame 0 the wrestler is the pose of before, turned about that pivot, feet pinned without a problem',
      Object.keys(j0).every(n => { const q = turned([before[0].a[n][0], before[0].a[n][2]], rt.pivot, 90); return near(j0[n], [q[0], before[0].a[n][1], q[1]], .02); }) && d.filter(x => x.ci === 0).length === 0);
    await p.eval(`MotionEditor.internals.T.autoKey=true`);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('tracks', async () => {
    await p.eval(`${H}.rest([])`);
    const base = (await p.eval(`${H}.root(0)`)).base;
    const id = await p.eval(`(()=>{const t=window.__editor.api.tracks.add({ci:0,mode:"override",targets:["root.pos","root.yaw"],name:"Travel"});return t&&t.id||window.__editor.api.tracks.active(0)})()`);
    const r = await p.eval(`${A}.move(0,{dx:15,dz:5})`);
    await settle(p);
    const t = await p.eval(`window.__editor.api.project().tracks.find(t=>t.id===${JSON.stringify(id)})`), root = await p.eval(`${H}.root(0)`), j = await p.eval(`${H}.joints(0)`);
    ok('with an active track that targets Root Travel the move is keyed in the track, as for the root control; the base layer is untouched',
      r.ok && !!t && t.channels['root.pos'] && t.channels['root.pos'].keys.length === 1 && near(t.channels['root.pos'].keys[0].v, [base[0][0] + 15, base[0][1], base[0][2] + 5], 1e-9) && root.pos === null && JSON.stringify(root.base) === JSON.stringify(base)
      && near(j.root, [base[0][0] + 15, base[0][1], base[0][2] + 5], 1e-3), t ? JSON.stringify(t.channels['root.pos']) : 'no track');
    const rc = await p.eval(`${A}.move(0,{dx:-40,clip:true})`);
    const t2 = await p.eval(`window.__editor.api.project().tracks.find(t=>t.id===${JSON.stringify(id)})`), root2 = await p.eval(`${H}.root(0)`);
    ok('the whole-clip move shifts the keys of the track and the rest value of the base layer alike',
      rc.ok && near(t2.channels['root.pos'].keys[0].v, [base[0][0] - 25, base[0][1], base[0][2] + 5], 1e-9) && near(root2.base[0], [base[0][0] - 40, base[0][1], base[0][2]], 1e-9));
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('pointer', async () => {
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    let i = await p.eval(`${A}.info(0)`);
    const cam0 = await p.eval(`${H}.camera()`), s0 = await p.eval(`${H}.steps()`), base = (await p.eval(`${H}.root(0)`)).base;
    const top = await p.eval(`(()=>{const c=window.__editor.vp.renderer.domElement;return ${JSON.stringify([i.screen.move, i.screen.turn])}.map(([x,y])=>document.elementFromPoint(x,y)===c)})()`);
    ok('the disc and the ring of the anchor lie on the canvas of the viewport, where the real pointer events below reach them', top.every(Boolean), JSON.stringify(r1(i.screen)));
    await mouse(p, 'mouseMoved', i.screen.move);
    await sleep(80);
    let st = await p.eval(`({s:${A}.state(),cursor:window.__editor.vp.renderer.domElement.style.cursor})`);
    ok('the pointer over the disc shows what a press does', st.s.hover && st.s.hover.ci === 0 && st.s.hover.part === 'move' && /^Move Wrestler A/.test(st.s.label) && st.cursor === 'grab', st.s.label);
    await mouse(p, 'mouseMoved', i.screen.turn);
    await sleep(80);
    st = await p.eval(`({s:${A}.state()})`);
    ok('over the ring it offers the turn', st.s.hover && st.s.hover.part === 'turn' && /^Turn Wrestler A/.test(st.s.label), st.s.label);

    // a click does nothing
    await mouse(p, 'mousePressed', i.screen.move); await mouse(p, 'mouseReleased', i.screen.move);
    await sleep(80);
    ok('a click on the disc without a movement is no undo step', (await p.eval(`${H}.steps()`)).index === s0.index && !(await p.eval(`${A}.state()`)).dragging);

    // a short drag: the pins are held
    let to = [i.screen.move[0] + 55, i.screen.move[1] + 6], mid = null;
    await dragPath(p, i.screen.move, to, { during: async () => { mid = await p.eval(`${A}.state()`); } });
    await settle(p);
    let i2 = await p.eval(`${A}.info(0)`), root = await p.eval(`${H}.root(0)`), s1 = await p.eval(`${H}.steps()`);
    const by = [root.pos[0][1][0] - base[0][0], root.pos[0][1][2] - base[0][2]];
    ok('a real pointer drag of the disc moves the wrestler on the mat: the anchor stays under the pointer',
      mid.dragging && mid.kind === 'move' && !mid.suspended && Math.hypot(by[0], by[1]) > 5 && near(i2.screen.move, to, 6) && near([i2.anchor[0] - i.anchor[0], i2.anchor[2] - i.anchor[2]], by, 1.2) && root.pos[0][1][1] === base[0][1],
      `moved ${r1(by)} cm; anchor on screen ${r1(i2.screen.move)}, pointer ${r1(to)}`);
    ok('it is one undo step, and the camera did not orbit', s1.index === s0.index + 1 && s1.reason === 'anchor' && near(await p.eval(`${H}.camera()`), cam0, 1e-6));

    // a long drag away from the opponent, in two stages: within reach of the planted feet the pins are held; further
    // on they are released, and on release they are stored at the new place
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    i = await p.eval(`${A}.info(0)`);
    const pins0 = await p.eval(`${H}.pins("A")`), j0 = await p.eval(`${H}.joints(0)`);
    const near1 = await p.eval(`${H}.screenOf(${JSON.stringify([i.anchor[0] + 8, i.anchor[2] - 20])})`), far1 = await p.eval(`${H}.screenOf(${JSON.stringify([i.anchor[0] + 45, i.anchor[2] - 55])})`);
    const glide = async (from, to, steps) => { for (let k = 1; k <= steps; k++) { await held(p, [from[0] + (to[0] - from[0]) * k / steps, from[1] + (to[1] - from[1]) * k / steps]); await sleep(25); } };
    await mouse(p, 'mouseMoved', i.screen.move); await sleep(60);
    await mouse(p, 'mousePressed', i.screen.move);
    await glide(i.screen.move, near1.at, 6);
    await settle(p);
    const stage1 = await p.eval(`({s:${A}.state(),j:${H}.joints(0)})`);
    await shot(p, '05_pointer_drag_held');
    await glide(near1.at, far1.at, 10);
    await settle(p);
    mid = await p.eval(`${A}.state()`);
    const labelInside = await p.eval(`(()=>{const l=document.querySelector(".anchor-label").getBoundingClientRect(),h=window.__editor.vp.host.getBoundingClientRect();return l.width>0&&l.left>=h.left&&l.right<=h.right})()`);
    await shot(p, '06_pointer_drag_released');
    await mouse(p, 'mouseReleased', far1.at); await sleep(60);
    await settle(p);
    await shot(p, '07_pointer_after');
    let pins = await p.eval(`${H}.pins("A")`), j = await p.eval(`${H}.joints(0)`);
    root = await p.eval(`${H}.root(0)`);
    const d = [root.pos[0][1][0] - base[0][0], root.pos[0][1][2] - base[0][2]];
    ok('a pointer drag within reach of the planted feet holds the pins: the feet stay, the body moves over them',
      near1.onCanvas && stage1.s.dragging && !stage1.s.suspended && stage1.s.pins === 2 && Math.hypot(stage1.s.dx, stage1.s.dz) > 15 && near(stage1.j.foot_l, j0.foot_l, .05) && near(stage1.j.foot_r, j0.foot_r, .05)
      && near([stage1.j.pelvis[0], stage1.j.pelvis[2]], [j0.pelvis[0] + stage1.s.dx, j0.pelvis[2] + stage1.s.dz], .5), stage1.s.label);
    const c2 = { onCanvas: far1.onCanvas, released: mid.suspended && mid.carried === 2 && Math.hypot(d[0], d[1]) > 60,
      pins: pins.every((k, n) => near(k.pos, [pins0[n].pos[0] + d[0], pins0[n].pos[1], pins0[n].pos[2] + d[1]], 1e-9)),
      rigid: Object.keys(j0).every(n => near(j[n], [j0[n][0] + d[0], j0[n][1], j0[n][2] + d[1]], 3e-3)), held: (await p.eval(`${H}.diag()`)).filter(x => x.type === 'contact').length === 0,
      underPointer: near((await p.eval(`${A}.info(0)`)).screen.move, far1.at, 3), labelInside };
    ok('dragged further, the pins are released on the way and stored at the new place on release; the anchor ends under the pointer, its label inside the viewport',
      Object.values(c2).every(Boolean), `moved ${r1(d)} cm; ${mid.label}` + (Object.values(c2).every(Boolean) ? '' : `; ${JSON.stringify(c2)}; end of the drag ${r1(far1.at)} over ${far1.top}`));

    // the ring
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    i = await p.eval(`${A}.info(0)`);
    const flat = `(xy=>{const e=window.__editor,v=e.vp,r=v.renderer.domElement.getBoundingClientRect(),T=MotionEditor.internals.ya,ray=new T.Raycaster();
      ray.setFromCamera(new T.Vector2((xy[0]-r.left)/r.width*2-1,-((xy[1]-r.top)/r.height)*2+1),v.activeCam);const o=ray.ray.origin,d=ray.ray.direction,t=-o.y/d.y;return [o.x+d.x*t,o.z+d.z*t]})`;
    to = [i.screen.turn[0] + 40, i.screen.turn[1] - 60];
    const w0 = await p.eval(`${flat}(${JSON.stringify(i.screen.turn)})`), w1 = await p.eval(`${flat}(${JSON.stringify(to)})`);
    const ang = v => Math.atan2(v[0] - i.pelvis[0], v[1] - i.pelvis[1]) / DEG, want = ((ang(w1) - ang(w0)) % 360 + 540) % 360 - 180;
    await dragPath(p, i.screen.turn, to, { steps: 10, during: async () => { mid = await p.eval(`${A}.state()`); } });
    await settle(p);
    root = await p.eval(`${H}.root(0)`); j = await p.eval(`${H}.joints(0)`);
    ok('a real pointer drag of the ring turns the wrestler about the pelvis by the angle the pointer went round it',
      mid.dragging && mid.kind === 'turn' && Math.abs(want) > 8 && root.yaw && near(root.yaw[0][1], want, .5) && near(j.pelvis, j0.pelvis, .6), `turned ${r1(root.yaw ? root.yaw[0][1] : NaN)} degrees, the pointer went ${r1(want)}`);

    // Esc with a real key
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    i = await p.eval(`${A}.info(0)`);
    const text0 = await p.eval(`${H}.text()`), st0 = await p.eval(`${H}.steps()`);
    to = [i.screen.move[0] + 240, i.screen.move[1]];
    await dragPath(p, i.screen.move, to, { release: false });
    const dragging = (await p.eval(`${A}.state()`)).dragging;
    await key(p, 'Escape', 27);
    const afterEsc = await p.eval(`${A}.state()`);
    await mouse(p, 'mouseReleased', to);
    await settle(p);
    ok('Esc during a pointer drag cancels it; the release that follows changes nothing', dragging && !afterEsc.dragging && (await p.eval(`${H}.text()`)) === text0 && (await p.eval(`${H}.steps()`)).index === st0.index);

    // Ctrl
    i = await p.eval(`${A}.info(0)`);
    await dragPath(p, i.screen.move, [i.screen.move[0] + 47, i.screen.move[1] + 13], { modifiers: 2 });
    root = await p.eval(`${H}.root(0)`);
    const sn = [root.pos[0][1][0] - base[0][0], root.pos[0][1][2] - base[0][2]];
    ok('Ctrl moves in steps of 5 cm', Math.hypot(sn[0], sn[1]) >= 5 && sn.every(v => Math.abs(v / 5 - Math.round(v / 5)) < 1e-9), JSON.stringify(sn));

    // the anchor of the other wrestler
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    const ib = await p.eval(`${A}.info(1)`), baseB = (await p.eval(`${H}.root(1)`)).base;
    await dragPath(p, ib.screen.move, [ib.screen.move[0] - 50, ib.screen.move[1] + 10]);
    await settle(p);
    const rb = await p.eval(`${H}.root(1)`), sel = await p.eval(`window.__editor.app.sel.ci`);
    ok('a press on the anchor of the other wrestler selects that wrestler and moves it', sel === 1 && rb.pos && Math.hypot(rb.pos[0][1][0] - baseB[0][0], rb.pos[0][1][2] - baseB[0][2]) > 5 && (await p.eval(`${H}.root(0)`)).pos === null, JSON.stringify(r1(rb.pos)));

    // Alt
    await p.eval(`${H}.armDrag(60)`);
    i = await p.eval(`${A}.info(0)`);
    const k0 = await p.eval(`${H}.root(0)`);
    await dragPath(p, i.screen.move, [i.screen.move[0] - 60, i.screen.move[1] + 20], { modifiers: 1, during: async () => { mid = await p.eval(`({s:${A}.state(),label:document.querySelector(".anchor-label").className})`); await settle(p); await shot(p, '08_alt_drag_whole_clip'); } });
    const k1 = await p.eval(`${H}.root(0)`), dk = [k1.pos[0][1][0] - k0.pos[0][1][0], k1.pos[0][1][2] - k0.pos[0][1][2]];
    ok('Alt-drag moves the whole clip: every root.pos key by the same amount, none added', mid.s.clip && /every frame/.test(mid.s.label) && /clip/.test(mid.label) && k1.pos.length === k0.pos.length && Math.hypot(dk[0], dk[1]) > 5
      && k1.pos.every((k, n) => k[0] === k0.pos[n][0] && near([k[1][0] - k0.pos[n][1][0], k[1][2] - k0.pos[n][1][2]], dk, 1e-9)), `moved ${r1(dk)} cm`);

    // a drag beside the anchors still orbits the camera
    await p.eval(`${H}.rest([])`);
    const cam1 = await p.eval(`${H}.camera()`), vpr = await p.eval(`${H}.viewport()`), free = [vpr.x + vpr.width * .5, vpr.y + 90];
    await dragPath(p, free, [free[0] + 80, free[1] + 10]);
    ok('a drag on the empty viewport still orbits the camera', !near(await p.eval(`${H}.camera()`), cam1, 1e-3) && (await p.eval(`${H}.root(0)`)).pos === null);
  });

  // ---------------------------------------------------------------------------------------------------------------
  await group('nothing of the anchor is saved or exported', async () => {
    // The same motion twice. With the anchor: on frame 0 a move that the planted feet hold, then a move with a turn
    // that releases the pins and re-pins them at the new place. Without the anchor (hidden): Root Travel written as
    // the root control writes it and the fields of the pins that the anchor wrote (pos, yaw, rot) set as data, in a
    // copy of the project of before. Everything that leaves the editor is then compared.
    const stamp = s => s.replace(/(\t(?:Year|Month|Day|Hour|Minute|Second|Millisecond): )\d+/g, '$1#').replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z?/g, '#');
    const capture = async () => ({ saved: JSON.stringify(await p.eval(`window.__editor.api.project()`)), text: await p.eval(`${H}.text()`), files: await p.eval(`${H}.bundle()`),
      clip: await p.eval(`window.__editor.api.exportClip({step:1,glb:true})`) });
    await p.eval(`${H}.rest(["foot_l","foot_r"])`);
    await p.eval(`window.__editor.api.addNotify({f:30,dur:10,name:"Plant"})`);
    await settle(p);
    const p0 = await p.eval(`window.__editor.api.project()`);
    const r1 = await p.eval(`${A}.move(0,{dx:20,dz:10})`);
    await settle(p);
    const held = await p.eval(`${H}.pins("A")`);
    const r2 = await p.eval(`${A}.move(0,{dx:110,dz:-40,dyaw:35})`);
    await settle(p);
    const made = await capture(), mp = JSON.parse(made.saved);
    ok('with the anchor: the first move is held (the pins are unchanged), the second releases the pins and re-pins them turned at the new place',
      r1.ok && !r1.suspended && JSON.stringify(held) === JSON.stringify(p0.contacts) && r2.ok && r2.suspended && r2.pins.length === 2 && r2.pins.every(k => k.repinned)
      && mp.contacts.every((k, n) => k.yaw === p0.contacts[n].yaw + 35 && !near(k.pos, p0.contacts[n].pos, 50)) && mp.chars[0].channels['root.yaw'].keys.length === 1, r2.why);

    await p.eval(`${A}.show(false)`);
    await p.eval(`window.__editor.api.setProject(${JSON.stringify(p0)},{frame:0})`);
    await p.eval(`(()=>{const e=window.__editor,pos=${JSON.stringify(mp.chars[0].channels['root.pos'].keys[0].v)},yaw=${JSON.stringify(mp.chars[0].channels['root.yaw'].keys[0].v)},pins=${JSON.stringify(mp.contacts)};
      MotionEditor.internals.T.autoKey=true;e.io.store.setValue(0,"root.pos",pos);e.io.store.setValue(0,"root.yaw",yaw);
      e.app.project.contacts.forEach((k,i)=>{for(const f of ["pos","yaw","rot"])if(pins[i][f]!==undefined)k[f]=JSON.parse(JSON.stringify(pins[i][f]));});e.io.store.commit("contacts")})()`);
    await settle(p);
    const plain = await capture();
    await p.eval(`${A}.show(true)`);
    await settle(p);

    ok('the saved project (api.project(), the project file, the autosave text) is identical to the one of the same motion made without the anchor',
      made.saved === plain.saved && made.text === plain.text && made.saved !== JSON.stringify(p0));
    const names = Object.keys(made.files).filter(n => n !== '(zip)'), differing = names.filter(n => stamp(made.files[n]) !== stamp(plain.files[n]));
    ok('every file of the export bundle is identical: FBX (with the MotionEditor-Project block), GLB, metadata, contacts.csv, notifies sidecar, project file, baked JSON, scripts',
      names.length >= 12 && JSON.stringify(names) === JSON.stringify(Object.keys(plain.files).filter(n => n !== '(zip)')) && differing.length === 0 && names.filter(n => /\.fbx$/.test(n)).length === 2 && names.filter(n => /\.glb$/.test(n)).length === 2
      && ['motion_metadata.json', 'contacts.csv'].every(n => names.includes(n)) && [/\.notifies\.json$/, /\.motion\.json$/, /_baked\.json$/].every(r => names.some(n => r.test(n)))
      && names.filter(n => /\.fbx$/.test(n)).every(n => /MotionEditor-Project/.test(made.files[n])),
      differing.length ? `differing: ${differing.join(', ')}` : `${names.length} files, ${names.map(n => made.files[n].length).reduce((a, x) => a + x, 0)} characters compared`);
    const zm = JSON.parse(made.files['(zip)']), zp = JSON.parse(plain.files['(zip)']);
    ok('the bundle ZIP holds exactly the files of the bundle, and the same in both cases (apart from the time stamps)',
      zm.end && zm.same && zp.same && zm.entries.length === names.length && JSON.stringify(zm.entries) === JSON.stringify(zp.entries), `${zm.entries.length} entries, ${zm.bytes} bytes`);
    const clipNames = Object.keys(made.clip.files);
    ok('api.exportClip gives the same files (FBX, GLB, notifies sidecar), metadata and project in both cases',
      clipNames.length === 5 && clipNames.some(n => /\.glb\.b64$/.test(n)) && clipNames.some(n => /\.notifies\.json$/.test(n)) && JSON.stringify(clipNames) === JSON.stringify(Object.keys(plain.clip.files))
      && clipNames.every(n => stamp(made.clip.files[n]) === stamp(plain.clip.files[n])) && JSON.stringify(made.clip.meta) === JSON.stringify(plain.clip.meta) && JSON.stringify(made.clip.project) === JSON.stringify(plain.clip.project), clipNames.join(', '));
    const texts = [made.saved, ...names.filter(n => !/\.glb$/.test(n)).map(n => made.files[n]), ...glbJson(made.files), made.files['(zip)'], ...clipNames.filter(n => !/\.b64$/.test(n)).map(n => made.clip.files[n]), JSON.stringify(made.clip.meta)];
    const hits = texts.filter(t => /anchor/i.test(t)).map(t => t.match(/.{0,40}anchor.{0,40}/i)[0]);
    ok('no exported file, no ZIP entry and no project text contains the word "anchor" (no bone, node, field or key of that name)', hits.length === 0, hits.join(' | '));
    const fields = o => { const out = new Set(); (function walk(v, at) { if (Array.isArray(v)) v.forEach(x => walk(x, at + '[]')); else if (v && typeof v === 'object') for (const k of Object.keys(v)) { out.add(at + '.' + k); walk(v[k], at + '.' + k); } })(o, ''); return out; };
    const f0 = fields(p0), f1 = fields(mp), added = [...f1].filter(k => !f0.has(k));
    ok('the moves add no field to the project except the Root Travel keys they made (chars.channels.root.pos, root.yaw)',
      added.length > 0 && added.every(k => /^\.chars\[\]\.channels\.root\.(pos|yaw)(\.keys(\[\]\.(f|v))?)?$/.test(k)) && JSON.stringify([...f1].sort()) === JSON.stringify([...fields(JSON.parse(plain.saved))].sort()), added.join(', '));
    // the scene objects of the anchor are not part of any exported skeleton or mesh
    const glb = glbJson(made.files).map(t => JSON.parse(t));
    const models = t => (t.match(/Model: \d+, "Model::[^"]*"/g) || []).map(m => m.replace(/^Model: \d+, /, ''));
    const fbx = names.filter(n => /\.fbx$/.test(n));
    ok('the GLB and FBX files hold the skeleton of the wrestler and nothing else: no anchor node or model',
      glb.length === 2 && glb.every(g => g.nodes.every(n => !/anchor/i.test(n.name || '')) && g.nodes.filter(n => /^(root|pelvis|hand_l|foot_r)$/.test(n.name || '')).length === 4)
      && fbx.every(n => models(made.files[n]).length > 20 && JSON.stringify(models(made.files[n])) === JSON.stringify(models(plain.files[n])) && models(made.files[n]).every(m => !/anchor/i.test(m))),
      glb.map(g => `${g.nodes.length} nodes`).join(', ') + '; ' + fbx.map(n => `${models(made.files[n]).length} models`).join(', '));
    // and the state of a drag is nowhere in the project while it runs
    const before = await p.eval(`${H}.text()`);
    await p.eval(`${A}.begin(0,{})`);
    await p.eval(`${A}.drag({dx:-200,dyaw:45})`);
    const mid = await p.eval(`({same:${H}.text()===${JSON.stringify(before)},live:MotionEditor.internals.T.live.length,suspended:${A}.state().suspended,keys:Object.keys(localStorage).concat(Object.keys(sessionStorage)).filter(k=>/anchor/i.test(k))})`);
    await p.eval(`${A}.cancel()`);
    ok('during a drag the project (and so the autosave) holds nothing of the drag; the only stored key of the anchor is its visibility',
      mid.same && mid.live > 0 && mid.suspended && (await p.eval(`${H}.text()`)) === before && JSON.stringify(mid.keys) === JSON.stringify([K.UI_KEY]), mid.keys.join(', '));
  });
} catch (e) {
  failed++;
  console.log('FAIL run stopped: ' + (e.stack || e));
} finally {
  await b.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
