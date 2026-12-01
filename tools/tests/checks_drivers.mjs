// Headless checks of the drivers extension (editor/ext/drivers.js, DESIGN-1.2 section 5):
//   node tools/tests/checks_drivers.mjs
//
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9441)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work)
//
// Prints one PASS or FAIL line per check; the exit code is 1 when a check fails or a section stops early.
// Primitives are dragged with real mouse events (Input.dispatchMouseEvent) and shortcuts are typed with
// real key events. The checks run on Characters/SK_Male.fbx and Characters/SK_Female.fbx.
import { Browser, WORK, ANIM } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const PORT = +(process.env.MOTION_PORT || 9441);
const SHOTS = path.join(WORK, 'drivers-shots');
const fileUrl = (...parts) => pathToFileURL(path.join(ANIM, ...parts)).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
// A section that throws is reported as one failed check; the following sections still run.
// MOTION_ONLY=<regular expression> runs only the sections whose names match (and start-up).
const ONLY = process.env.MOTION_ONLY ? new RegExp(process.env.MOTION_ONLY) : null;
async function section(name, fn) {
  if (ONLY && name !== 'start-up' && !ONLY.test(name)) return;
  try { await fn(); } catch (err) { failed++; console.log(`FAIL ${name}: the section stopped  ${err.message.split('\n')[0]}`); }
}
const fmt = (v, d = 2) => (typeof v === 'number' ? v.toFixed(d) : JSON.stringify(v));

// ---- helpers that run in the page (window.__t) -------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, core = MotionEditor.internals, X = EXT12, S = e.io.store;
  const t = window.__t = { e, T, core, X, S, api: e.api, D: e.drivers, vp: e.vp, tl: e.tl, toasts: [] };
  t.t = t;
  S.on('toast', (msg, kind) => t.toasts.push(`${kind || 'info'}: ${msg}`));
  const DEG = 180 / Math.PI;
  t.hash = f => { const u = new Uint8Array(f.buffer, f.byteOffset, f.byteLength); let h = 2166136261; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
  t.dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  t.angle = (a, b) => { const la = Math.hypot(...a), lb = Math.hypot(...b); return Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb)))) * DEG; };
  t.qangle = q => 2 * Math.acos(Math.min(1, Math.abs(q[3]))) * DEG;
  // Removes every driver group, the stored values of driver scripts and all trust; Auto Key on; frame 60.
  t.reset = () => {
    T.project.drivers = { groups: [] };
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('motion-editor.driver.')) localStorage.removeItem(k); }
    t.api.trustScripts(false);
    t.D.stopPlace(); t.D.closeScriptWindow();
    T.autoKey = true; T.frame = 60;
    core.Kn(0, 'root');
    S.commit('test');
    t.toasts.length = 0;
  };
  // Full solve of one frame on the UI thread from the data the solver holds (the compiled project).
  t.solve = frame => {
    let out = null;
    core.Lo(T.solver.initMsg, () => {});
    core.Lo({ t: 'solve', id: -1, rev: T.solver.rev, frame, quality: 'full', overrides: null }, m => { out = m; });
    const chars = [];
    let o = 0;
    T.rigs.forEach((R, ci) => {
      const pos = {}, D = {};
      R.skel.names.forEach((n, i) => {
        pos[n] = Array.from(out.buf.subarray(o + i * 7, o + i * 7 + 3));
        D[n] = core.ft(Array.from(out.buf.subarray(o + i * 7 + 3, o + i * 7 + 7)), core.Tn(R.skel.quat[i]));
      });
      o += R.skel.names.length * 7;
      chars.push({ pos, D });
    });
    return { chars, hash: t.hash(out.buf) };
  };
  // Value of a channel in the compiled project (what the solver, Bake and Export receive).
  t.compiled = (ci, id, f) => core.an(X.compile(T.project).chars[ci], id, f);
  // World yaw (degrees) of the forward axis of a bone in the pose on screen.
  // Rotation of the head against the chest in the pose on screen (what head.rot sets, unaffected by follow).
  t.headOnScreen = ci => { const R = T.rigs[ci].rig, ch = R.chest >= 0 ? R.chest : R.map.pelvis; return core.ft(core.Tn(e.vp.boneD(ci, ch)), e.vp.boneD(ci, R.map.head)); };
  t.turnFrom = (q0, q1) => t.qangle(core.ft(q1, core.Tn(q0)));
  t.markPose = () => { t.lastPose = T.pose; };
  t.freshPose = () => T.pose !== t.lastPose && !T.solver.busy && !T.solver.pending && T.pose.id === T.solver.seq;
  // Points the perspective camera at a world point from the side of wrestler ci.
  t.look = (p, dist = 170, side = 1) => {
    const vp = e.vp;
    vp.setView('perspective');
    vp.orbit.target.set(p[0], p[1], p[2]);
    vp.camera.position.set(p[0] - dist * 0.82 * side, p[1] + dist * 0.42, p[2] + dist * 0.38 * side);
    vp.camera.lookAt(p[0], p[1], p[2]);
    vp.orbit.update(); vp.dirty = true;
  };
  t.bakes = async () => {
    e.io.exp.exportOptions.step = 1;
    const w = await e.io.exp.bake(), wb = w.buf.slice();
    e.api.validate({ step: 1 });
    const u = T.baked;
    let diff = wb.length === u.buf.length ? 0 : Infinity;
    for (let i = 0; i < wb.length && diff !== Infinity; i++) diff = Math.max(diff, Math.abs(wb[i] - u.buf[i]));
    return { worker: t.hash(wb), ui: t.hash(u.buf), diff, frames: u.count, threaded: T.solver.stats.threaded };
  };
  t.group = gid => T.project.drivers.groups.find(g => g.id === gid);
  // Mirror checks: a LookAt group on wrestler A with its puck keyed off-centre, and on wrestler B one
  // primitive of every kind whose value changes in the mirror (rotator about y and z, slider along x,
  // plane with normal y, a slider anchored to hand_r), each driving a channel.
  t.mirrorSetup = () => {
    const { api, S } = t;
    t.reset();
    const la = api.drivers.addPreset('lookat', 0), lq = t.group(la).primitives[0].id;
    api.drivers.setValue(la, lq, [30, -10]);
    const g = api.drivers.addGroup(1, { name: 'Left side rig' });
    const add = (type, fields, assign) => { const pid = api.drivers.addPrimitive(g, type, fields); t.prim(g, pid).assign = [assign]; return pid; };
    add('rotator', { name: 'Dial Y', axis: 'y', value: 50, range: [-90, 90] }, { target: 'torso.rot', component: 1, scale: 0.5, offset: 0, from: 'value' });
    const rz = add('rotator', { name: 'Dial Z', axis: 'z', value: 30, range: [-60, 75] }, { target: 'fk.upperarm_l.rot', component: 0, scale: 0.4, offset: 5, from: 'value' });
    add('slider', { name: 'Slide X', axis: 'x', value: 12, range: [-20, 30] }, { target: 'pelvis.rot', component: 2, scale: 1, offset: 0, from: 'value' });
    add('plane', { name: 'Pad Y', axis: 'y', value: [10, -8], range: [[-30, 30], [-20, 25]] }, { target: 'head.rot', component: 0, scale: 1, offset: 0, from: 'v' });
    add('slider', { name: 'Hand slide', axis: 'x', value: 6, range: [-15, 15], anchor: { bone: 'hand_r', pos: [4, 3, -2] } }, { target: 'fk.lowerarm_r.rot', component: 1, scale: 1, offset: 0, from: 'value' });
    t.group(g).channels['prim.' + rz] = { keys: [{ f: 0, v: 10 }, { f: 60, v: 40.3 }, { f: 100, v: -20 }] };
    S.commit('test');
    return { la, lq, g };
  };
  // World positions of every primitive handle (as drawn, frame on screen) and the values of every
  // driven channel on frames 0, 60 and the last frame (compiled project).
  t.mirrorProbe = () => {
    const out = { handles: [], driven: [], groups: t.api.drivers.groups() }, L = T.project.length;
    for (const g of T.project.drivers.groups) {
      const ci = T.project.chars.findIndex(c => c.id === g.char);
      for (const q of g.primitives) out.handles.push({ name: q.name, w: t.D.primWorld(g.id, q.id) });
      for (const id of t.api.drivers.status(g.id).driven) out.driven.push({ ci, id, v: [0, 60, L].map(f => t.compiled(ci, id, f)) });
    }
    return out;
  };
  // Largest difference between two JSON values of the same shape (Infinity when the shapes differ).
  t.deepDiff = (a, b) => {
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b);
    if (Array.isArray(a) && Array.isArray(b)) return a.length !== b.length ? Infinity : Math.max(0, ...a.map((x, i) => t.deepDiff(x, b[i])));
    if (a && b && typeof a === 'object' && typeof b === 'object') { const k = Object.keys(a).sort(); return k.join() !== Object.keys(b).sort().join() ? Infinity : Math.max(0, ...k.map(x => t.deepDiff(a[x], b[x]))); }
    return a === b ? 0 : Infinity;
  };
  t.prim = (gid, pid) => t.group(gid).primitives.find(q => q.id === pid);
  t.key = (key, opts = {}, target = document.body) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...opts }));
  t.button = (text, root = document.querySelector('.p-drivers')) => [...root.querySelectorAll('button')].find(b => b.textContent.trim() === text) || null;
}

async function openEditor(browser, url = fileUrl('MotionEditor.html'), size) {
  const page = await browser.newPage(url, size);
  await page.waitFor('window.__editor && window.__editor.api && window.__editor.ext12 && window.__editor.drivers');
  await page.call(installHelpers);
  return page;
}
// A real mouse event at page coordinates; `held` tells whether the left button is down during a move.
const mouse = (page, type, x, y, held = type === 'mousePressed', modifiers = 0) =>
  page.send('Input.dispatchMouseEvent', { type, x, y, modifiers, button: type === 'mouseMoved' && !held ? 'none' : 'left', buttons: held ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 });
// A real key press (keyDown with text where the key types a character, then keyUp).
const KEYS = { Enter: [13, 'Enter'], Escape: [27, 'Escape'], Tab: [9, 'Tab'] };
async function press(page, key, { ctrl = false, shift = false } = {}) {
  const modifiers = (ctrl ? 2 : 0) | (shift ? 8 : 0), named = KEYS[key];
  const vk = named ? named[0] : key.toUpperCase().charCodeAt(0), code = named ? named[1] : 'Key' + key.toUpperCase();
  const text = !named && !ctrl ? (shift ? key.toUpperCase() : key) : undefined;
  await page.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key: shift && !named ? key.toUpperCase() : key, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: shift && !named ? key.toUpperCase() : key, code, windowsVirtualKeyCode: vk, modifiers });
}
// Drags the handle of a primitive with the mouse from its value now to `to`, along the points the
// handle takes in between. `release: false` keeps the button down (preview checks).
async function dragPrim(page, gid, pid, to, { steps = 10, release = true, modifiers = 0 } = {}) {
  const pts = await page.call((g, q, to, n) => {
    const t = window.__t, v0 = t.api.drivers.value(g, q), out = [t.D.primScreen(g, q)];
    for (let i = 1; i <= n; i++) out.push(t.D.primScreen(g, q, Array.isArray(v0) ? v0.map((x, k) => x + (to[k] - x) * i / n) : v0 + (to - v0) * i / n));
    return out;
  }, gid, pid, to, steps);
  const [x0, y0] = pts[0];
  if (process.env.MOTION_DEBUG) console.log('     drag', JSON.stringify(pts.map(q => q.map(Math.round))), await page.call((x, y) => { const n = document.elementFromPoint(x, y); return n ? n.tagName + '.' + n.className : 'none'; }, x0, y0));
  await mouse(page, 'mouseMoved', x0 - 3, y0, false);
  await mouse(page, 'mouseMoved', x0, y0, false);
  await mouse(page, 'mousePressed', x0, y0, true, modifiers);
  for (const [x, y] of pts.slice(1)) await mouse(page, 'mouseMoved', x, y, true, modifiers);
  const last = pts[pts.length - 1];
  if (release) await mouse(page, 'mouseReleased', last[0], last[1], false, modifiers);
  return pts;
}

// Waits for a pose that the solver delivered after t.markPose().
async function waitPose(page, timeout = 15000) {
  try { await page.waitFor('window.__t.freshPose()', { timeout }); }
  catch (err) {
    const st = await page.call(() => { const T = window.__t.T, s = T.solver; return { dragging: window.__t.D.dragging, busy: s.busy, pending: !!s.pending, rev: s.rev, solves: s.stats.solves, stale: s.stats.stale, same: T.pose === window.__t.lastPose, live: T.live.length, drafts: window.__t.D.drafts.size }; });
    throw new Error(`no new pose: ${JSON.stringify(st)}`);
  }
}

fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });
const b = await Browser.launch({ port: PORT });
let p = null;
try {
  p = await openEditor(b);

  // ---- start-up and tab 9 -------------------------------------------------------------------------
  await section('start-up', async () => {
    const boot = await p.call(() => ({
      ext: MotionEditor.extensions(), tabs: [...document.querySelectorAll('nav.tabs button')].map(n => `${n.dataset.tab}:${n.textContent}`),
      api: typeof window.__editor.api.trustScripts === 'function' && !!window.__editor.api.drivers,
    }));
    const mine = boot.ext.find(x => x.name.startsWith('drivers'));
    ok('drivers extension started after the foundation', !!mine && mine.ok && boot.ext.every(x => x.ok) && boot.ext.indexOf(mine) > boot.ext.findIndex(x => x.name.startsWith('1.2 foundation')),
      boot.ext.map(x => `${x.name.split(':')[0]}: ${x.ok ? 'ok' : x.error}`).join('; '));
    ok('tab 9 is Drivers', boot.tabs[8] === 'drivers:Drivers', boot.tabs[8]);
    ok('API: trustScripts and drivers', boot.api);
    const rig = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
    ok('load SK_Male', rig.bones.length === 23, `${rig.source}`);
    const r = await p.call(() => {
      const { T, t } = window.__t;
      t.reset();
      t.key('9');
      const panel = document.querySelector('.p-drivers');
      return { tab: T.tab, shown: getComputedStyle(panel).display, title: panel.querySelector('b').textContent, placeholder: panel.textContent.includes('not installed'),
        sections: [...panel.querySelectorAll('.sec-head span')].map(s => s.textContent), presets: [...panel.querySelectorAll('select.drv-presets option')].map(o => o.textContent),
        toolbar: !!document.querySelector('.vp-bar .drv-show.on') };
    });
    ok('digit 9 shows the Drivers panel', r.tab === 'drivers' && r.shown === 'flex' && r.title === 'Drivers' && !r.placeholder, `${r.tab} ${r.shown} "${r.title}"`);
    ok('panel lists the groups of both wrestlers', r.sections[0] === 'GROUPS', r.sections.join(', '));
    ok('presets menu', ['LookAt (head follows plane puck)', 'Coordinated spine twist (rotator drives spine_01..03 yaw with falloff)'].every(x => r.presets.includes(x)) && r.presets.some(x => /localStorage/.test(x)), r.presets.slice(1).join(' | '));
    ok('viewport toolbar has a Drivers toggle', r.toolbar);
  });

  // ---- a rotator dragged with the mouse: keys, one undo step, Auto Key refusal ------------------------------
  let rot = null;
  await section('rotator drag', async () => {
    rot = await p.call(() => {
      const { t, api, T } = window.__t;
      const gid = api.drivers.addGroup(0, { name: 'Test A' }), pid = api.drivers.addPrimitive(gid, 'rotator', { name: 'Dial' });
      const q = t.prim(gid, pid);
      t.look(q.anchor.pos, 150);
      return { gid, pid, h: T.hIndex, items: t.D.layer.items.size, layer: t.D.layer.group.parent === t.vp.scene, name: t.D.layer.group.name };
    });
    ok('primitives live in an own THREE.Group under the scene', rot.layer && rot.name === 'drivers' && rot.items === 1);
    await sleep(150);
    await dragPrim(p, rot.gid, rot.pid, 50);
    await sleep(100);
    const r = await p.call((gid, pid) => {
      const { t, T } = window.__t, g = t.group(gid), ch = g.channels['prim.' + pid];
      return { keys: ch ? ch.keys : null, h: T.hIndex, drafts: t.D.drafts.size, dragging: t.D.dragging, sel: t.D.ui.pid === pid };
    }, rot.gid, rot.pid);
    const key = r.keys && r.keys.find(k => k.f === 60);
    ok('drag keys prim.<id> on the frame (Auto Key on)', !!key && Math.abs(key.v - 50) < 1.2 && r.keys.length === 1, `key ${key ? fmt(key.v) : 'none'} (expected 50)`);
    ok('one drag is one undo step', r.h === rot.h + 1 && r.drafts === 0 && !r.dragging && r.sel, `history +${r.h - rot.h}`);
    // Ctrl snaps to 5 degrees
    await dragPrim(p, rot.gid, rot.pid, 21, { modifiers: 2 });
    const snapped = await p.call((gid, pid) => window.__t.api.drivers.value(gid, pid, 60), rot.gid, rot.pid);
    ok('Ctrl snaps the angle to 5°', Math.abs(snapped - 20) < 1e-6, fmt(snapped));
    const u = await p.call((gid, pid) => { const { core, api } = window.__t; core.ef(); return api.drivers.value(gid, pid, 60); }, rot.gid, rot.pid);
    ok('undo restores the value of the previous drag', Math.abs(u - 50) < 1.2, fmt(u));
    // Auto Key off, keys on other frames only: the drag is refused with a message and changes nothing.
    const before = await p.call((gid, pid) => {
      const { t, T, S } = window.__t, g = t.group(gid);
      g.channels['prim.' + pid] = { keys: [{ f: 10, v: 0 }, { f: 100, v: 30 }] };
      S.commit('test'); T.autoKey = false; t.toasts.length = 0;
      return { h: T.hIndex, v: t.api.drivers.value(gid, pid, 60) };
    }, rot.gid, rot.pid);
    await dragPrim(p, rot.gid, rot.pid, before.v + 40);
    const after = await p.call((gid, pid) => { const { t, T } = window.__t; const out = { h: T.hIndex, v: t.api.drivers.value(gid, pid, 60), toasts: t.toasts.slice() }; T.autoKey = true; return out; }, rot.gid, rot.pid);
    ok('Auto Key rule: animated without a key here -> refused with a message', after.h === before.h && Math.abs(after.v - before.v) < 1e-9 && after.toasts.some(x => /no key on this frame/.test(x)), after.toasts.join(' | '));
  });

  // ---- assignments drive channels; the preview while dragging; Bake parity ----------------------------------
  await section('assignments', async () => {
    const s = await p.call((gid, pid) => {
      const { t, S, T } = window.__t, g = t.group(gid), q = t.prim(gid, pid);
      g.channels = {};
      q.value = 30;
      q.assign = [{ target: 'head.rot', component: 1, scale: 0.5, offset: 2, from: 'value' }, { target: 'torso.rot', component: 1, scale: -0.25, offset: 0, from: 'value' }];
      S.commit('test');
      return { head: [0, 60, T.project.length].map(f => t.compiled(0, 'head.rot', f)[1]), torso: t.compiled(0, 'torso.rot', 60)[1], reg: t.D.registered, status: t.api.drivers.status(gid) };
    }, rot.gid, rot.pid);
    ok('target = offset + scale * value on every frame', s.head.every(v => Math.abs(v - 17) < 1e-6) && Math.abs(s.torso + 7.5) < 1e-6, `head turn ${s.head.map(v => fmt(v)).join(', ')}; torso turn ${fmt(s.torso)}`);
    ok('the compile stage is registered and lists the driven channels', s.reg && s.status.driven.join() === 'head.rot,torso.rot', s.status.driven.join());
    // Preview: while the button is held the pose on screen already shows the driven head.
    await p.call(() => { window.__t.markPose(); window.__t.S.requestPose('full'); });
    await waitPose(p);
    const head0 = await p.call(() => window.__t.headOnScreen(0));
    await p.call(() => window.__t.markPose());
    await dragPrim(p, rot.gid, rot.pid, 70, { release: false });
    await waitPose(p);
    await sleep(250);
    const mid = await p.call(q0 => ({ turn: window.__t.turnFrom(q0, window.__t.headOnScreen(0)), drafts: window.__t.D.drafts.size, h: window.__t.T.hIndex }), head0);
    const end = await p.call(() => { const D = window.__t.D; return D.primScreen(D.ui.gid, D.ui.pid); });
    await p.call(() => window.__t.markPose());
    await mouse(p, 'mouseReleased', end[0], end[1], false);
    await waitPose(p);
    await sleep(200);
    const fin = await p.call(q0 => ({ turn: window.__t.turnFrom(q0, window.__t.headOnScreen(0)), drafts: window.__t.D.drafts.size, h: window.__t.T.hIndex }), head0);
    ok('live preview: the head turns while the primitive is dragged', mid.drafts === 1 && mid.h === fin.h - 1 && Math.abs(mid.turn - 20) < 0.3 && Math.abs(fin.turn - 20) < 0.3 && fin.drafts === 0,
      `head against chest: ${fmt(mid.turn)}° mid-drag, ${fmt(fin.turn)}° after release (0.5 × 40° = 20°)`);
    const bk = await p.call(async () => { const t = window.__t, a = await t.bakes(), b2 = await t.bakes(); return { a, b2 }; });
    ok('Bake: worker and UI thread give the same poses', bk.a.diff === 0 && bk.a.worker === bk.a.ui && bk.a.threaded, `diff ${bk.a.diff}, ${bk.a.frames} frames`);
    ok('deterministic: a second bake gives the same hash', bk.a.worker === bk.b2.worker);
  });

  // ---- slider and plane ---------------------------------------------------------------------------------
  await section('slider and plane', async () => {
    const s = await p.call(gid => {
      const { t, api } = window.__t;
      const sl = api.drivers.addPrimitive(gid, 'slider', { name: 'Lift', range: [-20, 20] }), pl = api.drivers.addPrimitive(gid, 'plane', { name: 'Pad', range: [[-30, 30], [-20, 20]] });
      t.look(t.prim(gid, sl).anchor.pos, 160);
      return { sl, pl };
    }, rot.gid);
    await sleep(150);
    await dragPrim(p, rot.gid, s.sl, 12.5);
    const v1 = await p.call((gid, pid) => window.__t.api.drivers.value(gid, pid, 60), rot.gid, s.sl);
    ok('slider: dragged along its axis', Math.abs(v1 - 12.5) < 0.6, fmt(v1));
    await dragPrim(p, rot.gid, s.sl, 40);
    const v2 = await p.call((gid, pid) => window.__t.api.drivers.value(gid, pid, 60), rot.gid, s.sl);
    ok('slider: limited to its range', Math.abs(v2 - 20) < 1e-9, fmt(v2));
    await p.call((gid, pid) => { const t = window.__t; t.look(t.prim(gid, pid).anchor.pos, 160); }, rot.gid, s.pl);
    await sleep(150);
    await dragPrim(p, rot.gid, s.pl, [15, -8]);
    const v3 = await p.call((gid, pid) => window.__t.api.drivers.value(gid, pid, 60), rot.gid, s.pl);
    ok('plane: the puck moves in u and v', Math.abs(v3[0] - 15) < 0.8 && Math.abs(v3[1] + 8) < 0.8, fmt(v3));
    const k = await p.call((gid, pid) => window.__t.group(gid).channels['prim.' + pid].keys, rot.gid, s.pl);
    ok('plane: keyed as [u, v]', k.length === 1 && Array.isArray(k[0].v) && k[0].v.length === 2, JSON.stringify(k));
  });

  // ---- a ring seen edge-on: the drag follows the mouse in screen space ----------------------------------------
  await section('edge-on ring', async () => {
    const s = await p.call((gid, pid) => {
      const { t, vp, D, api } = window.__t, f = D.frameOf(gid, pid), [a1, a2, ax] = f.axes;
      // camera in the plane of the ring, looking along a1 (the ring is a line on screen)
      const P = f.P, d = 170;
      vp.setView('perspective');
      vp.orbit.target.set(P[0], P[1], P[2]);
      vp.camera.position.set(P[0] - a1[0] * d, P[1] - a1[1] * d, P[2] - a1[2] * d);
      vp.camera.lookAt(P[0], P[1], P[2]); vp.orbit.update(); vp.dirty = true;
      const v0 = api.drivers.value(gid, pid, 60), h = D.primWorld(gid, pid), rad = t.prim(gid, pid).size * Math.PI / 180, ang = v0 * Math.PI / 180;
      const tan = [0, 1, 2].map(k => (-Math.sin(ang) * a1[k] + Math.cos(ang) * a2[k]) * rad), s0 = D.screenOf(h), s1 = D.screenOf([h[0] + tan[0], h[1] + tan[1], h[2] + tan[2]]);
      const ray = [h[0] - vp.camera.position.x, h[1] - vp.camera.position.y, h[2] - vp.camera.position.z], cos = Math.abs(ray[0] * ax[0] + ray[1] * ax[1] + ray[2] * ax[2]) / Math.hypot(...ray);
      return { v0, s0, perDeg: [s1[0] - s0[0], s1[1] - s0[1]], cos };
    }, rot.gid, rot.pid);
    await sleep(150);
    const L = Math.hypot(...s.perDeg), u = [s.perDeg[0] / L, s.perDeg[1] / L], px = 60;
    await mouse(p, 'mouseMoved', s.s0[0] + 2, s.s0[1], false);
    await mouse(p, 'mouseMoved', s.s0[0], s.s0[1], false);
    await mouse(p, 'mousePressed', s.s0[0], s.s0[1], true);
    for (let i = 1; i <= 6; i++) await mouse(p, 'mouseMoved', s.s0[0] + u[0] * px * i / 6, s.s0[1] + u[1] * px * i / 6, true);
    await mouse(p, 'mouseReleased', s.s0[0] + u[0] * px, s.s0[1] + u[1] * px, false);
    const v = await p.call((gid, pid) => window.__t.api.drivers.value(gid, pid, 60), rot.gid, rot.pid);
    const want = s.v0 + px / L;
    ok('edge-on ring: the angle follows the mouse along the ring on screen', s.cos < 0.12 && Math.abs(v - want) < Math.max(1.5, 0.1 * (px / L)), `${fmt(s.v0)}° -> ${fmt(v)}° (expected ${fmt(want)}°; view at ${fmt(Math.asin(s.cos) * 180 / Math.PI, 1)}° to the ring plane)`);
  });

  // ---- LookAt preset and spine twist preset ---------------------------------------------------------------
  const lookCheck = async (ci, label) => {
    const r = await p.call(ci => {
      const { t, api, T } = window.__t;
      const gid = api.drivers.addPreset('lookat', ci), g = t.group(gid), q = g.primitives[0];
      api.drivers.setValue(gid, q.id, [18, -12]);
      const s = t.solve(60), R = T.rigs[ci].rig, head = R.skel.names[R.map.head];
      const puck = t.D.primWorld(gid, q.id), eye = s.chars[ci].pos[head], fwd = t.core.ct(s.chars[ci].D[head], [0, 0, 1]);
      const err = t.angle(fwd, [puck[0] - eye[0], puck[1] - eye[1], puck[2] - eye[2]]);
      const a = g.primitives[0].assign[0];
      return { err, a, head: t.compiled(ci, 'head.rot', 60), gid };
    }, ci);
    ok(`LookAt ${label}: the head aims at the puck`, r.err < 1.0 && r.a.kind === 'lookAt' && r.a.target === 'head.rot', `error ${fmt(r.err, 3)}°, head ${fmt(r.head)}`);
    return r.gid;
  };
  let lookA = null;
  await section('LookAt', async () => {
    await p.call(() => window.__t.reset());
    lookA = await lookCheck(0, 'wrestler A');
    await lookCheck(1, 'wrestler B (facing the other way)');
  });

  // ---- LookAt: the bones it aims exactly; approximate aims are reported ----------------------------------
  await section('LookAt bones', async () => {
    const r = await p.call(() => {
      const { t, api, T, core } = window.__t;
      t.reset();
      const out = { offered: t.D.aimableBones(0), err: {}, notes: {} };
      for (const bone of ['neck_01', 'upperarm_l']) {
        T.project.drivers.groups = []; t.S.commit('test');
        const gid = api.drivers.addPreset('lookat', 0), q = t.group(gid).primitives[0], m = t.X.boneAxes.angle(bone, 'yaw', 0);
        q.assign = [{ target: m.id, component: null, scale: 1, offset: 0, from: 'value', kind: 'lookAt', bone }];
        t.S.commit('test');
        api.drivers.setValue(gid, q.id, [15, -5]);
        const s = t.solve(60).chars[0], puck = t.D.primWorld(gid, q.id), fwd = core.ct(s.D[bone], [0, 0, 1]), at = s.pos[bone];
        out.err[bone] = t.angle(fwd, [puck[0] - at[0], puck[1] - at[1], puck[2] - at[2]]);
        out.notes[bone] = api.drivers.status(gid).notes;
      }
      // A script may still aim a trunk bone that the solver moves afterwards: it runs and says so.
      T.project.drivers.groups = []; t.S.commit('test');
      const sg = api.drivers.addGroup(0, { name: 'Trunk aim' });
      api.drivers.addPrimitive(sg, 'plane', { name: 'T' });
      api.drivers.setScript(sg, 'lookAt("spine_03", $prim.T);\n');
      out.script = api.drivers.status(sg);
      // A LookAt assignment on such a bone (a file of an earlier version) keeps its bone in the card.
      const lg = api.drivers.addPreset('lookat', 0), lp = t.group(lg).primitives[0];
      lp.assign = [{ target: 'torso.rot', component: null, scale: 1, offset: 0, from: 'value', kind: 'lookAt', bone: 'spine_03' }];
      t.S.commit('test');
      api.drivers.select(lg, lp.id); t.key('9'); t.D.renderPanel(true);
      const card = document.querySelector('.p-drivers .drv-look');
      out.card = card ? { value: card.querySelector('select').value, label: card.querySelector('select').selectedOptions[0].textContent, hint: card.querySelector('.drv-readout').textContent } : null;
      out.cardNotes = api.drivers.status(lg).notes;
      return out;
    });
    ok('LookAt picker offers the bones it aims exactly (head, neck, limbs; not pelvis, spine, clavicles)',
      ['head', 'neck_01', 'upperarm_l', 'lowerarm_r', 'thigh_l', 'calf_r'].every(b => r.offered.includes(b)) && ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r'].every(b => !r.offered.includes(b)), r.offered.join(', '));
    ok('LookAt on neck_01 (trunk) and upperarm_l (limb) aims exactly', r.err.neck_01 < 1 && r.err.upperarm_l < 1 && !r.notes.neck_01.length && !r.notes.upperarm_l.length,
      `neck_01 ${fmt(r.err.neck_01, 3)}°, upperarm_l ${fmt(r.err.upperarm_l, 3)}°`);
    ok('lookAt() of a script on spine_03 runs and is reported as approximate', r.script.script === 'ok' && r.script.driven.includes('torso.rot') && r.script.notes.some(n => /approximate/.test(n)), r.script.notes.join(' | '));
    ok('a LookAt card on a bone that is not offered keeps it, marked approximate', !!r.card && r.card.value === 'spine_03' && /approximate/.test(r.card.label) && /approximate/.test(r.card.hint) && r.cardNotes.some(n => /approximate/.test(n)),
      JSON.stringify(r.card));
  });

  // ---- mirror: handles, keys, ranges and assignments are reflected ---------------------------------------
  const mirrorCheck = async label => {
    const s = await p.call(() => { const t = window.__t; const s = t.mirrorSetup(); t.markPose(); t.S.requestPose('full'); return s; });
    await waitPose(p);
    await sleep(100);
    // Aim error of the LookAt head of wrestler A (the grips of the sample clip let wrestler B's driven
    // trunk move A a little after the aim, so it is compared before and after the mirror).
    const aimError = () => {
      const { t, T, core } = window.__t, g = T.project.drivers.groups.find(x => x.name === 'LookAt'), q = g.primitives[0];
      const sol = t.solve(60).chars[0], R = T.rigs[0].rig, head = R.skel.names[R.map.head], puck = t.D.primWorld(g.id, q.id), eye = sol.pos[head];
      return t.angle(core.ct(sol.D[head], [0, 0, 1]), [puck[0] - eye[0], puck[1] - eye[1], puck[2] - eye[2]]);
    };
    await p.eval(`window.__t.aimError = ${aimError.toString()}`);
    const before = await p.call(() => ({ ...window.__t.mirrorProbe(), aim: window.__t.aimError() }));
    await p.call(() => { const t = window.__t; t.markPose(); t.api.mirror(); });
    await waitPose(p);
    await sleep(100);
    const r = await p.call((b0, s) => {
      const { t, X, T, core } = window.__t, a = t.mirrorProbe();
      const handles = b0.handles.map((h, i) => ({ name: h.name, err: t.dist(a.handles[i].w, [-h.w[0], h.w[1], h.w[2]]) }));
      const driven = b0.driven.map(d => ({ id: d.id, ci: d.ci, err: Math.max(...d.v.map((v, k) => t.deepDiff(X.mirrorValue(d.id, v, d.ci), t.compiled(d.ci, X.mirrorId(d.id, d.ci), [0, 60, T.project.length][k])))) }));
      const aim = t.aimError();
      const rz = a.groups[1].primitives.find(q => q.name === 'Dial Z'), sx = a.groups[1].primitives.find(q => q.name === 'Slide X');
      t.api.mirror();
      return { handles, driven, aim, rz: { value: rz.value, range: rz.range, keys: rz && a.groups[1].channels['prim.' + rz.id].keys.map(k => k.v), assign: rz.assign[0] }, sx: { value: sx.value, range: sx.range, assign: sx.assign[0] },
        names: a.groups.map(g => g.name), twice: t.deepDiff(b0.groups, t.api.drivers.groups()) };
    }, before, s);
    const worstHandle = r.handles.reduce((m, h) => (h.err > m.err ? h : m), { err: 0 }), worstValue = r.driven.reduce((m, d) => (d.err > m.err ? d : m), { err: 0 });
    ok(`mirror ${label}: every handle lands on the mirror image of its old position`, r.handles.length === 6 && r.handles.every(h => h.err < (h.name === 'Hand slide' ? 0.05 : 1e-6)),
      r.handles.map(h => `${h.name} ${fmt(h.err, 4)}`).join(', '));
    ok(`mirror ${label}: every driven channel is the mirror image of its old value (frames 0, 60, last)`, r.driven.length >= 6 && worstValue.err < 0.05 && r.driven.filter(d => d.id !== 'head.rot' || d.ci !== 0).every(d => d.err < 1e-6),
      `worst ${worstValue.id || ''} ${fmt(worstValue.err, 6)} (LookAt head ${fmt((r.driven.find(d => d.id === 'head.rot' && d.ci === 0) || {}).err, 6)}°)`);
    ok(`mirror ${label}: the LookAt head aims at the mirrored puck as well as before`, Math.abs(r.aim - before.aim) < 0.05 && r.aim < 3, `${fmt(before.aim, 3)}° before, ${fmt(r.aim, 3)}° after`);
    ok(`mirror ${label}: values, keys, ranges and assignments of the primitives are mapped`, r.rz.value === 150 && r.rz.range.join() === '105,240' && r.rz.keys.map(v => +v.toFixed(9)).join() === '170,139.7,200'
      && r.rz.assign.target === 'fk.upperarm_r.rot' && r.sx.value === -12 && r.sx.range.join() === '-30,20', `Dial Z ${r.rz.value} [${r.rz.range}] keys ${r.rz.keys.join(', ')} -> ${r.rz.assign.target} ${fmt(r.rz.assign.scale, 3)} × v + ${fmt(r.rz.assign.offset, 3)}; Slide X ${r.sx.value} [${r.sx.range}]`);
    ok(`mirror ${label}: mirroring twice restores the driver groups`, r.twice < 1e-9, `largest difference ${r.twice}`);
  };
  await section('mirror', async () => { await mirrorCheck('(SK_Male)'); });
  await section('spine twist', async () => {
    const r = await p.call(() => {
      const { t, api, T, core } = window.__t;
      t.reset();
      const gid = api.drivers.addPreset('spine-twist', 0), g = t.group(gid), q = g.primitives[0];
      // measured without the contacts and the follow (reach) of the sample clip, with which the solver
      // turns the trunk back towards the hand targets
      const contacts = T.project.contacts, base = { ...T.project.chars[0].base };
      T.project.contacts = [];
      for (const k of ['follow.body', 'follow.torso', 'follow.reach']) T.project.chars[0].base[k] = 0;
      const rel = () => { const s = t.solve(60).chars[0]; return core.ft(core.Tn(s.D.pelvis), s.D.spine_03); };
      api.drivers.setValue(gid, q.id, 0);
      const r0 = rel();
      api.drivers.setValue(gid, q.id, 40);
      const r1 = rel(), turn = t.qangle(core.ft(r1, core.Tn(r0)));
      const comps = q.assign.map(a => t.compiled(0, a.target, 60)[a.component]);
      T.project.contacts = contacts; T.project.chars[0].base = base; t.S.commit('test');
      return { turn, comps, targets: q.assign.map(a => a.target), weights: q.assign.map(a => a.scale), anchor: q.anchor };
    });
    ok('spine twist: rotator drives spine_01..03', r.targets.join() === 'fk.spine_01.rot,fk.spine_02.rot,fk.spine_03.rot', r.targets.join());
    ok('spine twist: falloff 20 / 30 / 50 %', r.comps.map(Math.abs).map(v => v.toFixed(3)).join() === '8.000,12.000,20.000', r.comps.map(v => fmt(v)).join(', '));
    ok('spine twist: the chest turns the full angle against the pelvis (follow off)', Math.abs(r.turn - 40) < 0.5, `${fmt(r.turn)}° for 40°`);
  });

  // ---- scripts: the localStorage example, errors, isolation, budget, trust ------------------------------------
  let cachedGid = null;
  await section('scripted preset (localStorage)', async () => {
    const r = await p.call(() => {
      const { t, api } = window.__t;
      t.reset();
      const gid = api.drivers.addPreset('cached-turn', 1), st = api.drivers.status(gid), store = api.drivers.storage(gid);
      return { gid, st, store, script: t.group(gid).script, head: [20, 80, 120].map(f => t.compiled(1, 'head.rot', f)[1]) };
    });
    cachedGid = r.gid;
    ok('the example uses the localStorage lines verbatim', r.script.includes("localStorage['currentRot'] = JSON.stringify(currentRot) || '0';") && r.script.includes("let currentRot = JSON.parse(localStorage['currentRot']);"));
    ok('preset script runs (written here, so trusted)', r.st.script === 'ok' && r.st.frames > 100 && r.st.driven.includes('head.rot'), r.st.text);
    ok('the value is cached in localStorage', r.store.currentRot !== undefined && Number.isFinite(JSON.parse(r.store.currentRot)), JSON.stringify(r.store));
    ok('the script drives the head (lagged)', r.head.some(v => Math.abs(v) > 5), r.head.map(v => fmt(v)).join(', '));
    ok('console capture with frames', r.st.log.length >= 3 && r.st.log[0].frame === 0 && /head yaw/.test(r.st.log[0].text), r.st.log.slice(0, 2).map(l => `f${l.frame} ${l.text}`).join(' | '));
    const again = await p.call(gid => { const { t, api } = window.__t; const a = t.compiled(1, 'head.rot', 80)[1]; api.drivers.run(); const b2 = t.compiled(1, 'head.rot', 80)[1]; return { a, b2, passes: api.drivers.status(gid).passes }; }, r.gid);
    ok('deterministic: a new pass gives the same result (the script restarts at frame 0)', Math.abs(again.a - again.b2) < 1e-9 && again.passes >= 2, `${fmt(again.a, 6)} / ${fmt(again.b2, 6)}`);
  });

  await section('script errors and isolation', async () => {
    const r = await p.call(() => {
      const { t, api, S } = window.__t;
      t.reset();
      const g1 = api.drivers.addGroup(0, { name: 'Syntax' }), g2 = api.drivers.addGroup(0, { name: 'Throws' }), g3 = api.drivers.addGroup(0, { name: 'Works' });
      api.drivers.setScript(g1, 'let a = 1;\nlet b = 2;\nlet c = ;\n');
      api.drivers.setScript(g2, 'const x = 1;\nif (frame === 7) null.foo;\n');
      api.drivers.setScript(g3, '$head.yaw = 10;\n$head.pitch = $head.yaw / 2;\nif (frame === 0) console.log(typeof $head.world.x, $head.world.length);\n');
      const s = [g1, g2, g3].map(g => api.drivers.status(g));
      const n1 = t.toasts.filter(x => /failed|stopped/.test(x)).length;
      api.drivers.run(); S.commit('test');
      const n2 = t.toasts.filter(x => /failed|stopped/.test(x)).length;
      return { s, head: t.compiled(0, 'head.rot', 30), n1, n2 };
    });
    const [s1, s2, s3] = r.s;
    ok('syntax error: reported with its line', s1.script === 'error' && s1.error.syntax && s1.error.line === 3, `${s1.error && s1.error.message} @${s1.error && s1.error.line}`);
    ok('runtime error: reported with line and frame', s2.script === 'error' && s2.error.line === 2 && s2.error.frame === 7 && /TypeError/.test(s2.error.message), `${s2.error && s2.error.message} @${s2.error && s2.error.line} f${s2.error && s2.error.frame}`);
    ok('a failing group contributes nothing; the other groups run', s3.script === 'ok' && Math.abs(r.head[1] - 10) < 1e-9 && Math.abs(r.head[0] - 5) < 1e-9, `head ${fmt(r.head)}`);
    ok('$bone.world is a point of the previous solve', s3.log.length === 1 && s3.log[0].text === 'number 3', s3.log.map(l => l.text).join());
    ok('one message per error (no repeat on the next pass)', r.n1 === 2 && r.n2 === 2, `${r.n1} then ${r.n2}`);
  });

  await section('time budget', async () => {
    const r = await p.call(() => {
      const { t, api } = window.__t;
      t.reset();
      const g1 = api.drivers.addGroup(0, { name: 'Loop' }), g2 = api.drivers.addGroup(0, { name: 'Of loop' }), g3 = api.drivers.addGroup(1, { name: 'Fine' });
      const t0 = performance.now();
      api.drivers.setScript(g1, 'let n = 0;\nwhile (true) { n++; }\n');
      api.drivers.setScript(g2, 'for (const x of [1, 2, 3]) {\n  for (;;) {}\n}\n');
      api.drivers.setScript(g3, '$head.roll = 4;\n');
      const ms = performance.now() - t0;
      return { ms, s: [g1, g2, g3].map(g => api.drivers.status(g)), roll: t.compiled(1, 'head.rot', 10)[2] };
    });
    ok('a runaway loop is stopped by the time budget', r.s[0].script === 'error' && r.s[0].error.budget && r.s[1].error && r.s[1].error.budget, `${r.s[0].error && r.s[0].error.message}`);
    ok('the editor stays responsive and other groups run', r.ms < 3000 && r.s[2].script === 'ok' && Math.abs(r.roll - 4) < 1e-9, `${fmt(r.ms, 0)} ms for both runaway groups`);
  });

  await section('trust', async () => {
    const r = await p.call(() => {
      const { t, api, T } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Imported' });
      api.drivers.setScript(gid, '$head.yaw = 33;\n');
      const ran = t.compiled(0, 'head.rot', 5)[1];
      // the same project opened as a file: the script is shown but not run
      const proj = JSON.parse(JSON.stringify(T.project));
      api.trustScripts(false);
      t.toasts.length = 0;
      api.setProject(proj);
      const g = T.project.drivers.groups[0];
      const st = api.drivers.status(g.id), blocked = t.compiled(0, 'head.rot', 5)[1], toasts = t.toasts.slice(), flag = g.trusted;
      // the box "Trust scripts in this project" on the Drivers tab
      t.key('9');
      return new Promise(res => setTimeout(() => {
        const box = document.querySelector('.p-drivers .drv-trust input[type=checkbox]');
        const unchecked = box && !box.checked;
        box.click();
        setTimeout(() => res({ ran, st, blocked, toasts, flag, unchecked, after: api.drivers.status(g.id), now: t.compiled(0, 'head.rot', 5)[1],
          saved: JSON.stringify(T.project).includes('"trusted":true') }), 50);
      }, 50));
    });
    ok('a script written here runs', Math.abs(r.ran - 33) < 1e-9);
    ok('a script that came with an opened project does not run', r.st.script === 'untrusted' && Math.abs(r.blocked - 33) > 1e-6 && r.flag === false, `${r.st.text}`);
    ok('the user is told once', r.toasts.filter(x => /not run until you trust/.test(x)).length === 1, r.toasts.join(' | '));
    ok('"Trust scripts in this project" runs it', r.unchecked && r.after.script === 'ok' && Math.abs(r.now - 33) < 1e-9, r.after.text);
    ok('trust is not stored in the project', !r.saved);

    // Duplicate of an untrusted group: trust belongs to the text, so neither copy runs (also after undo).
    const d = await p.call(async () => {
      const { t, api, T } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Imported' });
      api.drivers.setScript(gid, '$head.yaw = 33;\n');
      const proj = JSON.parse(JSON.stringify(T.project));
      api.trustScripts(false);
      api.setProject(proj);
      const g = T.project.drivers.groups[0];
      t.key('9'); t.D.renderPanel(true);
      const item = document.querySelector(`.p-drivers .drv-gitem[data-gid="${g.id}"]`);
      [...item.querySelectorAll('button')].find(b => /Duplicate/.test(b.title)).click();
      await new Promise(res => setTimeout(res, 50));
      t.D.renderPanel(true);
      const out = { count: T.project.drivers.groups.length, after: T.project.drivers.groups.map(x => api.drivers.status(x.id).script), head: t.compiled(0, 'head.rot', 5)[1],
        box: document.querySelector('.p-drivers .drv-trust input').checked };
      t.core.ef();
      out.undone = T.project.drivers.groups.map(x => api.drivers.status(x.id).script);
      out.headUndone = t.compiled(0, 'head.rot', 5)[1];
      // a script handed to addGroup is data, like one from a file
      out.viaApi = api.drivers.status(api.drivers.addGroup(1, { name: 'API', script: '$head.pitch = 12;\n' })).script;
      return out;
    });
    ok('Duplicate of an untrusted group: both stay untrusted (and after undo)', d.count === 2 && d.after.join() === 'untrusted,untrusted' && Math.abs(d.head - 33) > 1e-6 && !d.box
      && d.undone.join() === 'untrusted' && Math.abs(d.headUndone - 33) > 1e-6, JSON.stringify(d));
    ok('a script given to api.drivers.addGroup is not trusted by it', d.viaApi === 'untrusted', d.viaApi);
  });

  // ---- the script window parses untrusted text but never runs it ------------------------------------------
  await section('trust: script window', async () => {
    // The text closes the wrapper the script is compiled in and continues outside it.
    const PAYLOAD = "// reads like a harmless script\n$head.yaw = 0;\n}}}});window.__pwned=(window.__pwned||0)+1;document.title='PWNED';(function(){{{{\n";
    const s = await p.call(payload => {
      const { t, api, T } = window.__t;
      t.reset(); delete window.__pwned;
      const gid = api.drivers.addGroup(0, { name: 'Payload' });
      const proj = JSON.parse(JSON.stringify(T.project));
      proj.drivers.groups.find(g => g.id === gid).script = payload;
      api.setProject(proj);
      const g = T.project.drivers.groups[0];
      t.key('9'); t.D.openScriptWindow(g.id);
      return { gid: g.id, title: document.title, status: api.drivers.status(g.id).script };
    }, PAYLOAD);
    await sleep(500);
    // the user reads it, puts the caret at the end and types a space (real input events)
    await p.call(() => { const a = document.querySelector('.drv-code'); a.focus(); a.setSelectionRange(a.value.length, a.value.length); });
    await p.send('Input.insertText', { text: ' ' });
    await p.waitFor('!!(window.__t.D.win.syntax)', { timeout: 8000 }).catch(() => {});
    const typed = await p.call(() => ({ pwned: window.__pwned || 0, syntax: window.__t.D.win.syntax, gutter: [...document.querySelectorAll('.drv-gutter .err')].map(x => x.textContent) }));
    await p.call(() => window.__t.button('Revert', document.querySelector('.drv-win')).click());
    await sleep(700);
    const r = await p.call((gid, title) => ({ pwned: window.__pwned || 0, title: document.title === title, status: window.__t.api.drivers.status(gid).script, trusted: window.__t.api.drivers.trusted(),
      banner: document.querySelector('.drv-banner').textContent, gutter: [...document.querySelectorAll('.drv-gutter .err')].map(x => x.textContent) }), s.gid, s.title);
    ok('untrusted text in the script window is parsed, never run (typing, then Revert)', s.status === 'untrusted' && typed.pwned === 0 && r.pwned === 0 && r.title && r.status === 'untrusted' && !r.trusted && /not run/.test(r.banner),
      `run ${r.pwned} times; status ${r.status}`);
    ok('its syntax error is located without running it (line 3)', !!typed.syntax && typed.syntax.line === 3 && typed.gutter.join() === '3' && r.gutter.join() === '3' && /closes more blocks/.test(typed.syntax.message),
      typed.syntax ? `${typed.syntax.message} @${typed.syntax.line}` : 'no syntax error');
    // The same text set by the automation API (trusted, so it is compiled for a pass) reports the error and runs nothing either.
    const run = await p.call((gid, payload) => { const { api } = window.__t; api.drivers.setScript(gid, payload); return { pwned: window.__pwned || 0, st: api.drivers.status(gid) }; }, s.gid, PAYLOAD);
    ok('a trusted text that escapes the wrapper is a syntax error and runs nothing', run.pwned === 0 && run.st.script === 'error' && run.st.error.syntax && run.st.error.line === 3, `${run.st.error && run.st.error.message} @${run.st.error && run.st.error.line}`);
    // An edit of an untrusted script, saved with Ctrl+S, is kept but stays untrusted.
    const e = await p.call(() => {
      const { t, api, T } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Imported' });
      api.drivers.setScript(gid, '$head.yaw = 33;\n');
      const proj = JSON.parse(JSON.stringify(T.project));
      api.trustScripts(false); api.setProject(proj);
      const g = T.project.drivers.groups[0];
      t.D.openScriptWindow(g.id);
      const a = document.querySelector('.drv-code'); a.focus(); a.setSelectionRange(0, 0);
      t.toasts.length = 0;
      return g.id;
    });
    await p.send('Input.insertText', { text: '// checked\n' });
    await press(p, 's', { ctrl: true });
    await sleep(150);
    const k = await p.call(gid => { const { t, api } = window.__t; return { script: t.group(gid).script, st: api.drivers.status(gid).script, head: t.compiled(0, 'head.rot', 5)[1], toasts: t.toasts.slice(), banner: document.querySelector('.drv-banner').textContent }; }, e);
    ok('Ctrl+S on an edit of an untrusted script keeps the text and does not trust it', k.script.startsWith('// checked\n$head.yaw = 33;') && k.st === 'untrusted' && Math.abs(k.head - 33) > 1e-6 && k.toasts.some(x => /not trusted/.test(x)) && /not run/.test(k.banner),
      `${k.st}; ${k.toasts.join(' | ')}`);
    await p.call(() => window.__t.D.closeScriptWindow());
  });

  await section('reload (autosave) and localStorage', async () => {
    await p.call(() => { const { t, api } = window.__t; t.reset(); window.__t.cached = api.drivers.addPreset('cached-turn', 1); });
    await sleep(900);                                       // autosave
    const before = await p.call(() => window.__t.api.drivers.storage(window.__t.cached));
    const p2 = await openEditor(b);
    try {
      await p2.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
      await sleep(300);
      const r = await p2.call(() => {
        const { t, api, T } = window.__t, g = T.project.drivers.groups[0];
        const st = api.drivers.status(g.id), store = api.drivers.storage(g.id), driven = st.driven.length;
        api.trustScripts(true);
        const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
        return { st, store, driven, after: api.drivers.status(g.id), head: t.compiled(1, 'head.rot', 80)[1], gid: g.id, keys: keys.join() };
      });
      ok('after a reload the script is not run until trusted', r.st.script === 'untrusted' && r.driven === 0, r.st.text);
      ok('the cache survives the reload', r.store.currentRot === before.currentRot && r.store.currentRot !== undefined, `${r.store.currentRot} / ${before.currentRot} ${r.gid} ${r.keys}`);
      ok('api.trustScripts(true) runs it', r.after.script === 'ok' && Math.abs(r.head) > 1, `${r.after.text}; head ${fmt(r.head)}`);
    } finally { await p2.close(); }
  });

  // ---- integration fixes: trust per tab, deterministic storage, reuse of the previous solve, order, driven edits ----
  await section('trust survives a reload of the tab and covers the undo history', async () => {
    const p2 = await openEditor(b);
    try {
      await p2.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
      await sleep(300);
      const gid = await p2.call(() => { const { t, api } = window.__t; t.reset(); const g = api.drivers.addGroup(0, { name: 'Kept' }); api.drivers.setScript(g, '$head.yaw = 21;\n'); return g; });
      await sleep(900);                                       // autosave
      await p2.goto(fileUrl('MotionEditor.html'));
      await p2.waitFor('window.__editor && window.__editor.api && window.__editor.ext12 && window.__editor.drivers');
      await p2.call(installHelpers);
      await p2.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
      await sleep(600);
      const r = await p2.call(gid => { const { t, api } = window.__t; return { st: api.drivers.status(gid), head: t.compiled(0, 'head.rot', 5)[1] }; }, gid);
      ok('a script trusted in this tab still runs after a reload of the tab', r.st && r.st.script === 'ok' && Math.abs(r.head - 21) < 1e-9, r.st ? r.st.text : 'no group');
    } finally { await p2.close(); }
    const h = await p.call(async () => {
      const { t, api, T, S } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Edited' });
      api.drivers.setScript(gid, '$head.yaw = 11;\n');
      const proj = JSON.parse(JSON.stringify(T.project));
      api.trustScripts(false);
      api.setProject(proj);                                    // "opened": the script 11 is not trusted
      t.group(gid).script = '$head.yaw = 12;\n'; S.commit('edit');   // an edit of it, not trusted either
      t.key('9');
      await new Promise(r => setTimeout(r, 60));
      const box = document.querySelector('.p-drivers .drv-trust input[type=checkbox]');
      if (box && !box.checked) box.click();
      api.undo();                                              // back to the opened text
      await new Promise(r => setTimeout(r, 60));
      return { st: api.drivers.status(gid), head: t.compiled(0, 'head.rot', 5)[1], script: t.group(gid).script };
    });
    ok('ticking "Trust scripts in this project" also trusts the earlier texts in the undo history', h.script.includes('11') && h.st.script === 'ok' && Math.abs(h.head - 11) < 1e-9, `${h.st.script}: ${h.st.text}`);
  });

  await section('localStorage passes are deterministic', async () => {
    const r = await p.call(() => {
      const { t, api, T, S } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Counter' });
      api.drivers.setScript(gid, "const n = JSON.parse(localStorage['n']) || 0;\n$head.yaw = 5 * n;\nif (frame === length) localStorage['n'] = JSON.stringify(n + 1);\n");
      const a = t.compiled(0, 'head.rot', 10)[1], storeA = api.drivers.storage(gid).n;
      T.project.chars[1].base['hand_l.swivel'] = (T.project.chars[1].base['hand_l.swivel'] || 0) + 3; S.commit('unrelated');
      const b2 = t.compiled(0, 'head.rot', 10)[1], storeB = api.drivers.storage(gid).n;
      api.undo();
      const c = t.compiled(0, 'head.rot', 10)[1];
      api.drivers.run();
      const d = t.compiled(0, 'head.rot', 10)[1], storeD = api.drivers.storage(gid).n;
      T.project.chars[1].base['hand_l.swivel'] += 3; S.commit('unrelated 2');
      const e2 = t.compiled(0, 'head.rot', 10)[1];
      return { a, b2, c, d, e2, storeA, storeB, storeD };
    });
    ok('an unrelated edit and an undo give the same motion and leave the stored keys alone', Math.abs(r.a - r.b2) < 1e-9 && Math.abs(r.a - r.c) < 1e-9 && r.storeA === r.storeB, `yaw ${fmt(r.a)} / ${fmt(r.b2)} / ${fmt(r.c)}; stored ${r.storeA} / ${r.storeB}`);
    ok('Run stores the end state once and shows the pass from it; later compiles repeat it', Math.abs(r.d - r.a - 5) < 1e-9 && +r.storeD === +r.storeA + 1 && Math.abs(r.e2 - r.d) < 1e-9, `yaw ${fmt(r.a)} -> ${fmt(r.d)} -> ${fmt(r.e2)}; stored ${r.storeA} -> ${r.storeD}`);
  });

  await section('a key edit re-solves only the frames it reaches', async () => {
    const r = await p.call(() => {
      const { t, api, T, S, D } = window.__t;
      t.reset();
      const L = T.project.length, follow = T.project.chars.map(c => c.follow);
      T.project.chars.forEach(c => { c.follow = { ...c.follow, driver: 'none' }; });   // Body Follow widens every change by 2 s
      api.drivers.addPreset('lookat', 0);
      const c = T.project.chars[0];
      c.channels['torso.rot'] = { keys: [0, 0.2, 0.4, 0.6, 0.8, 1].map((x, i) => ({ f: Math.round(x * L), v: [0, i % 2 ? 8 : -8, 0] })) };
      S.commit('keys');
      const head = () => { const out = []; for (let f = 0; f <= L; f += 3) out.push(t.compiled(0, 'head.rot', f)); return out; };
      head();
      const n0 = D.solvedFrames;
      c.channels['torso.rot'].keys[5].v = [0, 14, 0]; S.commit('key edit');
      const warm = head(), solved = D.solvedFrames - n0;
      const fps = T.project.fps; T.project.fps = fps + 1; S.commit('fps'); T.project.fps = fps; S.commit('fps back');   // a cold solve
      const cold = head();
      let worst = 0; warm.forEach((v, i) => v.forEach((x, j) => { worst = Math.max(worst, Math.abs(x - cold[i][j])); }));
      T.project.chars.forEach((ch, i) => { ch.follow = follow[i]; }); S.commit('follow back');
      return { L, solved, worst, follow: follow.map(f => f && f.driver).join() };
    });
    ok('an edit of the last key solves the frames after the third key from the end, not the whole clip', r.solved > 0 && r.solved < r.L * 0.75, `${r.solved} of ${r.L + 1} frames solved (follow ${r.follow})`);
    ok('the reused poses give the result of a full solve', r.worst < 1e-9, `worst ${r.worst}`);
  });

  await section('groups are evaluated wrestler by wrestler', async () => {
    const r = await p.call(async () => {
      const { t, api, T, S } = window.__t;
      t.reset();
      const L = T.project.length, contacts = T.project.contacts;
      // A's right hand grips B's head, so the previous solve of A's group depends on B's group.
      T.project.contacts = [...contacts, { id: 'grip-order', type: 'grip', name: 'order', char: T.project.chars[0].id, eff: 'hand_r', tChar: T.project.chars[1].id, tBone: 'head',
        off: [0, 0, 0], rot: [0, 0, 0, 1], start: 0, end: L, blendIn: 0, blendOut: 0, enabled: true, orient: false, auto: false }];
      S.commit('grip');
      const gb = api.drivers.addGroup(1, { name: 'B turns' });
      api.drivers.setScript(gb, '$head.yaw = 50; $head.pitch = 25;\n');
      const ga = api.drivers.addGroup(0, { name: 'A reads' });
      api.drivers.setScript(ga, '$head.yaw = clamp($hand_r.world.x, -80, 80);\n');
      const sample = () => [20, 60, 100].map(f => t.compiled(0, 'head.rot', f)[1]);
      const a = sample(), order = T.project.drivers.groups.map(g => g.char).join();
      T.project.drivers.groups.reverse(); S.commit('reorder');
      const b2 = sample(), order2 = T.project.drivers.groups.map(g => g.char).join();
      T.project.contacts = contacts; S.commit('grip off');
      return { a, b2, order, order2 };
    });
    ok('the order of the group list across wrestlers does not change the motion', r.a.every((v, i) => Math.abs(v - r.b2[i]) < 1e-9), `${r.order}: ${r.a.map(v => fmt(v)).join(', ')}  ${r.order2}: ${r.b2.map(v => fmt(v)).join(', ')}`);
  });

  await section('edits of driven channels', async () => {
    const r = await p.call(async () => {
      const { t, api, T, S, D, core } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Fixed yaw' });
      api.drivers.setScript(gid, '$head.yaw = 25;\n');
      core.Kn(0, 'head'); S.emit('selection');
      await new Promise(r => setTimeout(r, 60));
      const section = [...document.querySelectorAll('.sec')].map(x => x.textContent).find(x => /DRIVEN CHANNELS/i.test(x)) || '';
      t.toasts.length = 0;
      const c = T.project.chars[0], ch = c.channels['head.rot'] || (c.channels['head.rot'] = { keys: [] });
      ch.keys = [{ f: 60, v: [0, 40, 0] }]; S.commit('key');
      const ineffective = t.toasts.filter(x => /does not show/.test(x));
      await new Promise(r => setTimeout(r, 2600));
      t.toasts.length = 0;
      ch.keys = [{ f: 60, v: [7, 40, 0] }]; S.commit('key');                      // pitch is not driven
      const pitch = t.toasts.filter(x => /does not show/.test(x));
      await new Promise(r => setTimeout(r, 2600));
      api.drivers.setScript(gid, '$head.yaw += 10;\n');                           // relative: edits show
      t.toasts.length = 0;
      ch.keys = [{ f: 60, v: [7, 30, 0] }]; S.commit('key');
      const relative = t.toasts.filter(x => /does not show/.test(x));
      return { section, ineffective, pitch, relative, driven: [...(D.drivenOf(0).get('head.rot') || { comps: [] }).comps] };
    });
    ok('the inspector lists the driven components of the wrestler', /DRIVEN CHANNELS/i.test(r.section) && /head\.rot/.test(r.section) && r.driven.join() === '1', `${r.section.slice(0, 160)} | ${r.driven}`);
    ok('an edit of a driven component that does not show is reported', r.ineffective.length === 1 && /Fixed yaw/.test(r.ineffective[0]), r.ineffective.join(' | '));
    ok('an edit of a component the group does not drive, or one a relative script adds to, is not reported', r.pitch.length === 0 && r.relative.length === 0, [...r.pitch, ...r.relative].join(' | '));
  });

  await section('script notes, hints and export warning', async () => {
    const r = await p.call(async () => {
      const { t, api, T, S } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Literal' });
      api.drivers.setScript(gid, "localStorage['currentRot'] = JSON.stringify(currentRot) || '0';\nlet currentRot = JSON.parse(localStorage['currentRot']);\n$head.yaw = currentRot;\n");
      const tdz = api.drivers.status(gid);
      t.reset();
      const la = api.drivers.addPreset('lookat', 0);
      T.project.chars[0].channels['fk.neck_01.rot'] = { keys: [{ f: 0, v: [6, 6, 6] }, { f: T.project.length, v: [6, 6, 6] }] }; S.commit('neck');
      const neck = api.drivers.status(la).notes;
      delete T.project.chars[0].channels['fk.neck_01.rot'];          // the later sections expect no neck offset
      t.reset();
      const g2 = api.drivers.addGroup(0, { name: 'From file' });
      api.drivers.setScript(g2, '$head.yaw = 9;\n');
      const proj = JSON.parse(JSON.stringify(T.project));
      api.trustScripts(false); api.setProject(proj);
      t.toasts.length = 0;
      const out = await api.exportClip({ fbx: false });
      return { tdz, neck, meta: out.meta.untrustedDriverScripts || null, toasts: t.toasts.filter(x => /Baked without/.test(x)) };
    });
    ok('a let read before its declaration gets a hint in the error', r.tdz.script === 'error' && /cannot be read before its declaration/.test(r.tdz.error && r.tdz.error.message), r.tdz.error && r.tdz.error.message);
    ok('lookAt of the head with an FK offset on the neck is reported as approximate', r.neck.some(x => /fk\.neck_01\.rot has an offset/.test(x)), r.neck.join(' | '));
    ok('an export without an untrusted script names it and warns', JSON.stringify(r.meta) === '["From file"]' && r.toasts.length === 1, `${JSON.stringify(r.meta)} | ${r.toasts.join(' | ')}`);
  });

  // ---- contact sheets hide the primitives -------------------------------------------------------------
  await section('sheet', async () => {
    const r = await p.call(async () => {
      const { t, api, vp } = window.__t;
      t.reset();
      api.drivers.addPreset('lookat', 0); api.drivers.addPreset('spine-twist', 1);
      await new Promise(res => setTimeout(res, 300));
      const grp = t.D.layer.group, opts = { frames: [60], views: ['profile'], cellW: 360 };
      // A first sheet is not compared: depending on what the viewport drew before, its picture can differ from
      // the sheets that follow (seen in about half of the full runs, with and without the floor anchor).
      api.sheet(opts);
      // what the renderer is asked to draw: is the layer in the scene and visible?
      const R = vp.renderer, render0 = R.render, seen = [];
      R.render = function (scene, cam) { seen.push(grp.parent === scene && grp.visible); return render0.apply(this, arguments); };
      let sheet, raw, n = 0;
      try { sheet = api.sheet(opts); n = seen.length; raw = t.D.sheetUnwrapped(opts); } finally { R.render = render0; }
      const during = seen.slice(0, n), rawSeen = seen.slice(n), visibleAfter = grp.visible;
      // reference: the same sheet with the layer taken out of the scene
      const parent = grp.parent;
      parent.remove(grp);
      let ref;
      try { ref = api.sheet(opts); } finally { parent.add(grp); }
      return { same: sheet === ref, differs: raw !== ref, during, rawSeen, visibleAfter, len: sheet.length, items: t.D.layer.items.size };
    });
    ok('api.sheet hides the primitives (same PNG as with the layer out of the scene)', r.same && r.during.length > 0 && r.during.every(v => !v) && r.visibleAfter && r.len > 1000 && r.items === 2,
      `${r.len} bytes; layer drawn in ${r.during.filter(Boolean).length} of ${r.during.length} renders`);
    ok('without the wrapper the same sheet shows them (the check above can fail)', r.differs && r.rawSeen.length > 0 && r.rawSeen.every(v => v));
  });

  // ---- Insert of a clip with driver groups: groups that share primitive ids ------------------------------------
  await section('Insert', async () => {
    const s = await p.call(() => {
      const { t, api, T, e } = window.__t;
      t.reset();
      api.drivers.addPreset('lookat', 0);
      api.saveToLibrary('Drivers insert');
      const clip = e.io.clips.library.user.find(c => c.name === 'Drivers insert');
      window.__goto(100);
      e.io.clips.insertClip(clip);
      const groups = T.project.drivers.groups;
      // the inserted copy starts where the original is; move it up to tell the two apart on screen
      const q2 = groups[1].primitives[0];
      q2.anchor.pos = [q2.anchor.pos[0], q2.anchor.pos[1] + 40, q2.anchor.pos[2]];
      t.S.commit('test');
      window.__goto(60);
      const pids = groups.map(g => g.primitives[0].id);
      t.look(t.D.primWorld(groups[0].id, pids[0]), 240);
      return { n: groups.length, gids: groups.map(g => g.id), pids, items: t.D.layer.items.size, prims: groups.reduce((a, g) => a + g.primitives.length, 0),
        visible: [...t.D.layer.items.values()].filter(i => i.root.visible).map(i => i.gid), w2: t.D.primWorld(groups[1].id, pids[1]) };
    });
    ok('Insert: every primitive of both groups is drawn (the copies keep their primitive ids)', s.n === 2 && s.pids[0] === s.pids[1] && s.items === s.prims && s.items === 2 && s.visible.length === 2 && s.visible[0] !== s.visible[1],
      `${s.n} groups, ${s.prims} primitives, ${s.items} drawn`);
    await sleep(150);
    await dragPrim(p, s.gids[0], s.pids[0], [20, 10], { release: false });
    await sleep(100);
    const mid = await p.call((g2, q2) => ({ w2: window.__t.D.primWorld(g2, q2), drafts: [...window.__t.D.drafts.keys()] }), s.gids[1], s.pids[1]);
    const end = await p.call((g, q) => window.__t.D.primScreen(g, q), s.gids[0], s.pids[0]);
    await mouse(p, 'mouseReleased', end[0], end[1], false);
    await sleep(100);
    const r = await p.call((gids, pid) => gids.map(gid => { const ch = window.__t.group(gid).channels['prim.' + pid]; return ch ? ch.keys.map(k => `${k.f}:${k.v.map(x => x.toFixed(0)).join(' ')}`).join() : 'none'; }), s.gids, s.pids[0]);
    ok('Insert: a drag previews and keys the dragged group only', mid.drafts.length === 1 && mid.drafts[0] === `${s.gids[0]}|${s.pids[0]}` && Math.hypot(...mid.w2.map((v, i) => v - s.w2[i])) < 1e-6 && /^60:/.test(r[0]) && r[1] === 'none',
      `drafts ${mid.drafts.join()}; keys ${r.join(' / ')}`);
  });

  await section('Insert: frame ranges and the layers of the timeline', async () => {
    const r = await p.call(() => {
      const { t, api, T, e, S, X, core } = window.__t;
      t.reset();
      T.project.tracks = [];
      const cg = api.drivers.addGroup(0, { name: 'Clip head' });
      const cp = api.drivers.addPrimitive(cg, 'rotator', { name: 'Dial', value: 40, range: [-90, 90] });
      t.group(cg).primitives.find(q => q.id === cp).assign = [{ target: 'head.rot', component: 1, scale: 0.5, offset: 0, from: 'value' }];
      S.commit('clip group');
      api.saveToLibrary('Drivers insert ranges');
      const clip = e.io.clips.library.user.find(c => c.name === 'Drivers insert ranges');
      t.reset();
      const L = T.project.length, A = T.project.chars[0].id;
      T.project.tracks = [{ id: 'trk-tl', name: 'TL torso', char: A, mode: 'additive', weight: 1, enabled: true, mute: false, solo: false, locked: false, color: '#38bdf8',
        targets: ['torso.rot'], channels: { 'torso.rot': { keys: [{ f: 0, v: [0, 0, 0] }, { f: L, v: [0, -40, 0] }], interp: 'linear' } } }];
      const tg = api.drivers.addGroup(0, { name: 'TL pitch' });
      const tp = api.drivers.addPrimitive(tg, 'rotator', { name: 'Tilt', value: 30, range: [-90, 90] });
      t.group(tg).primitives.find(q => q.id === tp).assign = [{ target: 'head.rot', component: 0, scale: 0.5, offset: 0, from: 'value' }];
      S.commit('timeline layers');
      // What the layers add on a frame (the stock Insert moves the base keys itself): the track's
      // part of torso.rot, and head.rot of the compiled project against its base value.
      const layers = f => { const c = T.project.chars[0], tb = core.an(c, 'torso.rot', f), hb = core.an(c, 'head.rot', f), tc = X.compositeOf(T.project, 0, 'torso.rot', f), hc = t.compiled(0, 'head.rot', f);
        return [...tc.map((v, i) => v - tb[i]), hc[0], hc[1] - hb[1], hc[2] - hb[2]]; };
      const n = 30, before = [];
      for (let f = 0; f < n; f++) before.push(layers(f));
      window.__goto(n);
      e.io.clips.insertClip(clip);
      const len = Math.round(clip.length);
      let worst = 0;
      for (let f = 0; f < n; f++) layers(f).forEach((x, j) => { worst = Math.max(worst, Math.abs(x - before[f][j])); });
      const groups = T.project.drivers.groups, mid = n + Math.round(len / 2);
      const tl = groups.find(g => g.name === 'TL pitch'), ins = groups.find(g => g.name === 'Clip head');
      const c = T.project.chars[0];
      return { n, len, worst, tlFrames: tl && tl.frames, insFrames: ins && ins.frames,
        headMid: t.compiled(0, 'head.rot', mid), headAfter: t.compiled(0, 'head.rot', n + len + 5),
        torsoMid: X.compositeOf(T.project, 0, 'torso.rot', mid)[1], torsoBase: core.an(c, 'torso.rot', mid)[1] };
    });
    ok('Insert: frames before the insert point keep the motion of the timeline (tracks and driver groups)', r.worst < 1e-6, `worst ${r.worst}`);
    ok('Insert: the inserted group acts on the inserted frames only, the timeline group not on them', JSON.stringify(r.insFrames) === JSON.stringify([[r.n, r.n + r.len]]) && JSON.stringify(r.tlFrames) === JSON.stringify([[0, r.n - 1], [r.n + r.len + 1, null]]),
      `${JSON.stringify(r.insFrames)} / ${JSON.stringify(r.tlFrames)}`);
    ok('Insert: inside the inserted frames the clip group drives and the timeline layers do not act', Math.abs(r.headMid[1] - 20) < 1e-6 && Math.abs(r.headMid[0] - 15) > 1e-3 && Math.abs(r.headAfter[0] - 15) < 1e-6 && Math.abs(r.torsoMid - r.torsoBase) < 1e-9,
      `head mid ${r.headMid.map(v => fmt(v)).join(' ')}, after ${r.headAfter.map(v => fmt(v)).join(' ')}; torso composite ${fmt(r.torsoMid)} base ${fmt(r.torsoBase)}`);
  });

  // ---- SK_Female -----------------------------------------------------------------------------------------
  await section('SK_Female', async () => {
    const rig = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Female.fbx'))})`);
    await sleep(300);
    ok('load SK_Female', rig.bones.length > 20, `${rig.bones.length} bones, scale ${fmt(rig.scale, 3)}`);
    await p.call(() => window.__t.reset());
    await lookCheck(0, 'SK_Female A');
    await lookCheck(1, 'SK_Female B');
    const r = await p.call(() => {
      const { t, api } = window.__t;
      const gid = api.drivers.addPreset('spine-twist', 1), q = t.group(gid).primitives[0];
      api.drivers.setValue(gid, q.id, -30);
      return q.assign.map(a => t.compiled(1, a.target, 60)[a.component]);
    });
    ok('spine twist on SK_Female B', r.map(Math.abs).map(v => v.toFixed(2)).join() === '6.00,9.00,15.00', r.map(v => fmt(v)).join(', '));
    await mirrorCheck('(SK_Female)');
    await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
    await sleep(300);
  });

  // ---- Place mode -----------------------------------------------------------------------------------------
  await section('Place mode', async () => {
    const s = await p.call(() => {
      const { t, api, T } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(1, { name: 'Place' }), pid = api.drivers.addPrimitive(gid, 'slider', { name: 'Knob' });
      api.drivers.select(gid, pid);
      t.key('9');
      t.look(t.prim(gid, pid).anchor.pos, 170, -1);
      return { gid, pid, pos: t.prim(gid, pid).anchor.pos.slice(), h: T.hIndex };
    });
    await sleep(200);
    await p.eval('document.activeElement && document.activeElement.blur()');
    await press(p, 'p');
    const on = await p.call(() => { const { D, vp } = window.__t; return { place: D.ui.place, attached: !!D.tc2 && D.tc2.object === D.placeObj, main: vp.tc.enabled, helper: vp.tcHelper.visible, mode: D.tc2 && D.tc2.mode }; });
    ok('P starts Place mode with a second gizmo', on.place && on.attached && on.main === false && on.helper === false && on.mode === 'translate', JSON.stringify(on));
    await press(p, 'e');
    const rotMode = await p.call(() => window.__t.D.tc2.mode);
    await press(p, 'w');
    const moveMode = await p.call(() => window.__t.D.tc2.mode);
    ok('W / E switch the place gizmo between move and rotate', rotMode === 'rotate' && moveMode === 'translate');
    // find the X arrow of the place gizmo by hovering outwards from its centre
    const c = await p.call(() => { const { D } = window.__t, o = D.placeObj.position; return { c: D.screenOf([o.x, o.y, o.z]), x: D.screenOf([o.x + 10, o.y, o.z]) }; });
    const dir = [c.x[0] - c.c[0], c.x[1] - c.c[1]], L = Math.hypot(...dir), u = [dir[0] / L, dir[1] / L];
    let hit = null;
    for (let d = 12; d < 160 && !hit; d += 4) {
      const x = c.c[0] + u[0] * d, y = c.c[1] + u[1] * d;
      await mouse(p, 'mouseMoved', x, y, false);
      if (await p.eval('window.__t.D.tc2.axis === "X"')) hit = [x, y];
    }
    ok('the X arrow of the place gizmo is found', !!hit);
    if (hit) {
      await mouse(p, 'mousePressed', hit[0], hit[1], true);
      for (let i = 1; i <= 6; i++) await mouse(p, 'mouseMoved', hit[0] + u[0] * 8 * i, hit[1] + u[1] * 8 * i, true);
      const mid = await p.call((gid, pid) => window.__t.D.primWorld(gid, pid), s.gid, s.pid);
      await mouse(p, 'mouseReleased', hit[0] + u[0] * 48, hit[1] + u[1] * 48, false);
      await sleep(100);
      const r = await p.call((gid, pid) => { const { t, T } = window.__t; return { pos: t.prim(gid, pid).anchor.pos, h: T.hIndex, world: t.D.primWorld(gid, pid) }; }, s.gid, s.pid);
      ok('a gizmo drag moves the primitive in X', r.pos[0] - s.pos[0] > 3 && Math.abs(r.pos[1] - s.pos[1]) < 0.01 && Math.abs(r.pos[2] - s.pos[2]) < 0.01, `${fmt(s.pos)} -> ${fmt(r.pos)}`);
      ok('one gizmo drag is one undo step', r.h === s.h + 1, `history +${r.h - s.h}`);
      ok('the primitive follows the gizmo during the drag', Math.abs(mid[0] - r.world[0]) < 2, `${fmt(mid[0])} / ${fmt(r.world[0])}`);
    }
    const v = await p.call(() => { const { vp, D } = window.__t; vp.setView('front'); const a = D.tc2.camera === vp.activeCam && vp.activeCam.isOrthographicCamera; vp.setView('perspective'); return a && D.tc2.camera === vp.activeCam; });
    ok('the place gizmo follows setView', v);
    await press(p, 'Escape');
    const off = await p.call(() => { const { D, vp } = window.__t; return { place: D.ui.place, main: vp.tc.enabled, attached: !!D.tc2.object }; });
    ok('Esc ends Place mode and gives the gizmo back', !off.place && off.main && !off.attached, JSON.stringify(off));
  });

  // ---- anchors follow bones ------------------------------------------------------------------------------
  await section('bone anchors', async () => {
    const r = await p.call(() => {
      const { t, api, S } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Anchored' }), pid = api.drivers.addPrimitive(gid, 'rotator', { name: 'Hand dial' });
      const w0 = t.D.primWorld(gid, pid);
      // anchoring keeps the primitive where it is
      const q = t.prim(gid, pid);
      return { gid, pid, w0 };
    });
    const a = await p.call((gid, pid) => {
      const { t } = window.__t;
      const sel = document.querySelector('.p-drivers .sec select');
      t.api.drivers.select(gid, pid); t.D.renderPanel(true);
      const anchor = [...document.querySelectorAll('.p-drivers .row')].find(r => r.querySelector('label') && r.querySelector('label').textContent === 'Anchor').querySelector('select');
      anchor.value = 'hand_r'; anchor.dispatchEvent(new Event('change'));
      return { anchor: t.prim(gid, pid).anchor, w1: t.D.primWorld(gid, pid), sel: !!sel };
    }, r.gid, r.pid);
    ok('anchoring to a bone keeps the primitive in place', a.anchor.bone === 'hand_r' && Math.hypot(a.w1[0] - r.w0[0], a.w1[1] - r.w0[1], a.w1[2] - r.w0[2]) < 0.05, `${fmt(a.anchor.pos)}`);
    await p.call(() => { const t = window.__t; t.markPose(); t.core.Gt(20); });
    await waitPose(p);
    await sleep(100);
    const m = await p.call((gid, pid) => { const t = window.__t, R = t.T.rigs[0].rig, i = R.skel.names.indexOf('hand_r'); return { w: t.D.primWorld(gid, pid), hand: t.vp.bonePos(0, i) }; }, r.gid, r.pid);
    const d0 = Math.hypot(r.w0[0] - m.w[0], r.w0[1] - m.w[1], r.w0[2] - m.w[2]);
    ok('a bone-anchored primitive moves with the bone', d0 > 0.5, `moved ${fmt(d0)} cm with hand_r`);
    await p.call(() => window.__t.core.Gt(60));
  });

  // ---- timeline lane ---------------------------------------------------------------------------------------
  await section('timeline lane', async () => {
    const s = await p.call(() => {
      const { t, api, T, S, tl } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Lane' }), pid = api.drivers.addPrimitive(gid, 'rotator', { name: 'R' });
      t.group(gid).channels['prim.' + pid] = { keys: [{ f: 10, v: 5 }, { f: 30, v: 25 }] };
      S.commit('test');
      tl.collapsed.clear();
      tl.draw();
      let i = tl.rows.findIndex(r => r.lane && r.lane.id === 'drivers' && r.gid === gid);
      tl.vscroll = Math.max(0, (i - 3) * 21); tl.draw();
      i = tl.rows.findIndex(r => r.lane && r.lane.id === 'drivers' && r.gid === gid);
      const rc = tl.cv.getBoundingClientRect(), y = rc.top + tl.rowY(i) + 10.5;
      return { gid, pid, i, label: tl.rows[i] && tl.rows[i].label, x10: rc.left + tl.x(10), x18: rc.left + tl.x(18), y, h: T.hIndex, top: rc.top, bottom: rc.bottom };
    });
    ok('a row per group with keys, after its wrestler', s.i > 0 && s.label === 'Drivers: Lane' && s.y > s.top && s.y < s.bottom, `${s.label} at row ${s.i}`);
    await mouse(p, 'mouseMoved', s.x10, s.y, false);
    await mouse(p, 'mousePressed', s.x10, s.y, true);
    for (let i = 1; i <= 4; i++) await mouse(p, 'mouseMoved', s.x10 + (s.x18 - s.x10) * i / 4, s.y, true);
    await mouse(p, 'mouseReleased', s.x18, s.y, false);
    await sleep(100);
    const r = await p.call((gid, pid) => { const { t, T } = window.__t; return { keys: t.group(gid).channels['prim.' + pid].keys.map(k => k.f), h: T.hIndex, sel: t.D.ui.gid === gid }; }, s.gid, s.pid);
    ok('dragging a diamond moves the keys of that frame (one undo step)', r.keys.join() === '18,30' && r.h === s.h + 1 && r.sel, `keys ${r.keys.join(', ')}, history +${r.h - s.h}`);
  });

  // ---- shortcuts ------------------------------------------------------------------------------------------
  await section('shortcuts', async () => {
    const s = await p.call(() => {
      const { t, api } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Keys' }), p1 = api.drivers.addPrimitive(gid, 'rotator', { name: 'One' }), p2 = api.drivers.addPrimitive(gid, 'slider', { name: 'Two' });
      api.drivers.select(gid, p1); t.key('9'); t.D.renderPanel(true);
      return { gid, p1, p2 };
    });
    await p.eval('document.activeElement && document.activeElement.blur()');
    await press(p, 'k');
    const k1 = await p.call((gid, pid) => !!(window.__t.group(gid).channels['prim.' + pid] || { keys: [] }).keys.find(k => k.f === 60), s.gid, s.p1);
    await press(p, 'k', { shift: true });
    const k2 = await p.call((gid, a, b2) => [a, b2].every(pid => !!(window.__t.group(gid).channels['prim.' + pid] || { keys: [] }).keys.find(k => k.f === 60)), s.gid, s.p1, s.p2);
    ok('K keys the selected primitive, Shift+K the whole group (Drivers tab)', k1 && k2);
    // typing in a field of the panel is not a shortcut
    await p.call(() => { const f = document.querySelector('.p-drivers input.drv-text'); f.focus(); f.select(); });
    await press(p, 'p');
    await press(p, 'k');
    const g = await p.call((gid, pid) => ({ place: window.__t.D.ui.place, value: document.activeElement.value, keys: window.__t.group(gid).channels['prim.' + pid].keys.length }), s.gid, s.p1);
    ok('P and K typed into a text field stay text', !g.place && g.value === 'pk' && g.keys === 1, JSON.stringify(g));
    await p.eval('document.activeElement.blur()');
    // the switch of a group in the panel turns it off and on again (a boolean, one undo step each)
    const sw = [];
    for (let i = 0; i < 2; i++) {
      sw.push(await p.call(gid => {
        const { t, T } = window.__t;
        t.D.renderPanel(true);
        const h = T.hIndex;
        document.querySelector('.p-drivers .drv-gitem.sel .toggle').click();
        return { enabled: t.group(gid).enabled, dh: T.hIndex - h };
      }, s.gid));
    }
    ok('the group switch turns the group off and on again (one undo step each)', sw[0].enabled === false && sw[1].enabled === true && sw.every(x => x.dh === 1), JSON.stringify(sw));
  });

  // ---- script window --------------------------------------------------------------------------------------
  await section('script window', async () => {
    const s = await p.call(() => {
      const { t, api } = window.__t;
      t.reset();
      const gid = api.drivers.addGroup(0, { name: 'Window' }), pid = api.drivers.addPrimitive(gid, 'rotator', { name: 'Turn' });
      api.drivers.select(gid, pid); t.key('9'); t.D.renderPanel(true);
      t.button('Edit script…').click();
      return { gid, open: !!document.querySelector('.drv-win'), focus: document.activeElement && document.activeElement.classList.contains('drv-code') };
    });
    ok('Edit script… opens the script window', s.open && s.focus);
    await p.send('Input.insertText', { text: 'const v = $prim.Turn.value;' });
    await press(p, 'Enter');
    await p.send('Input.insertText', { text: '$head.yaw = v * 0.5;' });
    await press(p, 'Enter');
    await p.send('Input.insertText', { text: "if (frame % 60 === 0) console.log('f', frame, v);" });
    const w = await p.call(gid => ({ text: document.querySelector('.drv-code').value, lines: document.querySelectorAll('.drv-gutter div').length, unsaved: getComputedStyle(document.querySelector('.drv-unsaved')).visibility, script: window.__t.group(gid).script }), s.gid);
    ok('line numbers follow the text', w.lines === 3, `${w.lines} lines`);
    ok('unsaved changes are marked and not yet in the project', w.unsaved === 'visible' && w.script === '', w.text.split('\n')[1]);
    await press(p, 'Enter', { ctrl: true });
    await sleep(150);
    const r = await p.call(gid => {
      const { t, api } = window.__t;
      return { script: t.group(gid).script, st: api.drivers.status(gid), log: [...document.querySelectorAll('.drv-console .drv-log span')].map(x => x.textContent), unsaved: getComputedStyle(document.querySelector('.drv-unsaved')).visibility };
    }, s.gid);
    ok('Ctrl+Enter keeps the text (one undo step) and runs it', r.script.split('\n').length === 3 && r.st.script === 'ok' && r.unsaved === 'hidden', r.st.text);
    ok('the console shows the lines of the last pass', r.log.length >= 2 && r.log[0] === 'f 0 0', r.log.slice(0, 3).join(' | '));
    // an error on line 2: the line is marked in the gutter and in the text
    await p.call(() => { const a = document.querySelector('.drv-code'); a.focus(); a.setSelectionRange(0, a.value.length); });
    await p.send('Input.insertText', { text: 'let a = 1;\nundefinedName.x = 2;\nlet b = 3;' });
    await press(p, 's', { ctrl: true });
    await sleep(150);
    const e = await p.call(() => ({ err: [...document.querySelectorAll('.drv-gutter .err')].map(x => x.textContent), line: getComputedStyle(document.querySelector('.drv-errline')).display,
      banner: document.querySelector('.drv-banner').textContent, top: parseFloat(document.querySelector('.drv-errline').style.top) }));
    ok('an error marks its line (gutter, highlight, banner)', e.err.join() === '2' && e.line === 'block' && /line 2/.test(e.banner) && /undefinedName/.test(e.banner) && Math.abs(e.top - 24) < 0.5, `${e.banner}`);
    // a syntax error is found while typing, before Run
    await p.send('Input.insertText', { text: '\nlet = ;' });
    await p.waitFor("document.querySelector('.drv-gutter .err') && document.querySelector('.drv-gutter .err').textContent === '4'", { timeout: 8000 }).catch(() => {});
    const sx = await p.call(() => ({ err: [...document.querySelectorAll('.drv-gutter .err')].map(x => x.textContent), banner: document.querySelector('.drv-banner').textContent }));
    ok('syntax errors show while typing', sx.err.join() === '4' && /Syntax error at line 4/.test(sx.banner), sx.banner);
    await p.call(() => window.__t.D.closeScriptWindow());
  });

  // ---- layout at two window sizes ------------------------------------------------------------------------
  await section('layout', async () => {
    const shoot = async (page, w, h) => {
      await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await sleep(400);
      const r = await page.call(() => {
        const { t, api } = window.__t;
        t.reset();
        const gid = api.drivers.addPreset('cached-turn', 0);
        api.drivers.addPreset('lookat', 0);
        api.drivers.addPreset('spine-twist', 1);
        const g = t.group(gid);
        g.primitives[0].assign = [{ target: 'torso.rot', component: 1, scale: 0.3, offset: 0, from: 'value' }];
        t.S.commit('test');
        api.drivers.select(gid, g.primitives[0].id);
        t.key('9'); t.D.renderPanel(true);
        t.look(window.__t.D.primWorld(gid, g.primitives[0].id), 260);
        return gid;
      });
      await sleep(500);
      const file1 = path.join(SHOTS, `drivers-panel-${w}x${h}.png`);
      await page.screenshot(file1);
      // the lower part of the panel: primitive, assignments, script
      await page.call(() => { const g = window.__t.group(window.__t.D.ui.gid); window.__t.api.drivers.select(g.id, g.primitives[0].id); });
      await page.call(gid => { const { t, api } = window.__t, q = t.group(gid).primitives[0]; t.D.renderPanel(true); const b = document.querySelector('.p-drivers .insp-body'); const sec = [...b.querySelectorAll('.sec')].find(x => /^PRIMITIVE/.test(x.querySelector('.sec-head span').textContent)); b.scrollTop = sec ? sec.offsetTop - b.offsetTop - 4 : b.scrollHeight; }, r);
      await sleep(200);
      const file3 = path.join(SHOTS, `drivers-panel-lower-${w}x${h}.png`);
      await page.screenshot(file3);
      await page.call(gid => window.__t.D.openScriptWindow(gid), r);
      await sleep(300);
      const file2 = path.join(SHOTS, `drivers-script-${w}x${h}.png`);
      await page.screenshot(file2);
      const m = await page.call(() => {
        const panel = document.querySelector('.p-drivers .insp-body'), win = document.querySelector('.drv-win').getBoundingClientRect();
        const wide = [...document.querySelectorAll('.p-drivers .insp-body *')].filter(n => n.getBoundingClientRect().right > panel.getBoundingClientRect().right + 1 && n.getClientRects().length);
        return { overflow: panel.scrollWidth - panel.clientWidth, wide: wide.slice(0, 3).map(n => n.className || n.tagName), win: [win.left, win.top, win.right, win.bottom], W: innerWidth, H: innerHeight };
      });
      await page.call(() => window.__t.D.closeScriptWindow());
      ok(`layout ${w}x${h}: the panel has no horizontal overflow`, m.overflow <= 0 && !m.wide.length, `overflow ${m.overflow}px ${m.wide.join(', ')}`);
      ok(`layout ${w}x${h}: the script window fits the window`, m.win[0] >= 0 && m.win[1] >= 0 && m.win[2] <= m.W && m.win[3] <= m.H, m.win.map(v => Math.round(v)).join(', '));
      console.log(`     screenshots: ${file1}, ${file3}, ${file2}`);
    };
    await shoot(p, 1680, 1000);
    await shoot(p, 1440, 900);
    await p.send('Emulation.setDeviceMetricsOverride', { width: 1680, height: 1000, deviceScaleFactor: 1, mobile: false });
  });

  // ---- no errors in the console -----------------------------------------------------------------------
  const bad = p.console.filter(l => /^\[(error|exception)\]/.test(l) && !/Motion Editor drivers: (a primitive drag|the preview)/.test(l));
  ok('no uncaught errors in the page console', bad.length === 0, bad.slice(0, 3).join(' | '));
} finally {
  await b.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
