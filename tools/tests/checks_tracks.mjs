// Headless checks of the 1.2 feature "tracks" (editor/ext/tracks.js, DESIGN-1.2 sections 3 and 7):
//   node tools/tests/checks_tracks.mjs
//
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9431)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work)
//
// Prints one PASS or FAIL line per check; the exit code is 1 when a check fails or a section stops early.
// The checks run on Characters/SK_Male.fbx (second tab: SK_Female.fbx at 60 fps) with the sample project
// Wrestling/Projects/Male/T_KneeTap_R_S (30 fps, frames 0 to 48, keys on frames 0 4 7 10 14 18 26 34 41 48).
// Screenshots of the Tracks tab are written to <MOTION_WORK>/shots/tracks-*.png.
import { Browser, WORK, ANIM } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const PORT = +(process.env.MOTION_PORT || 9431);
const CLIP_KEY = 'motion-editor.poseclip.v1';
const SHOTS = path.join(WORK, 'shots');

const readProject = name => JSON.parse(fs.readFileSync(path.join(ANIM, 'Wrestling', 'Projects', 'Male', name + '.motion.json'), 'utf8'));
const fileUrl = (...parts) => pathToFileURL(path.join(ANIM, ...parts)).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
// MOTION_ONLY=<regular expression> runs only the sections whose names match (and start-up), for development.
const ONLY = process.env.MOTION_ONLY ? new RegExp(process.env.MOTION_ONLY) : null;
async function section(name, fn) {
  if (ONLY && name !== 'start-up' && !ONLY.test(name)) return;
  try { await fn(); } catch (err) { failed++; console.log(`FAIL ${name}: the section stopped  ${err.message.split('\n')[0]}`); if (process.env.MOTION_STACK) console.log(err.stack); }
}
const exp = v => (typeof v === 'number' ? v.toExponential(1) : String(v));

// ---- helpers that run in the page (window.__t) -------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, core = MotionEditor.internals, X = EXT12, S = e.io.store;
  const t = window.__t = { e, T, core, X, S, api: e.api, tr: e.api.tracks, toasts: [] };
  t.t = t;
  S.on('toast', (msg, kind) => t.toasts.push(`${kind || 'info'}: ${msg}`));
  t.commit = () => S.commit('test');
  t.key = (key, opts = {}, target = document.body) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...opts }));
  // Largest component difference of two values (numbers or vec3).
  t.vd = (a, b) => (Array.isArray(a) ? Math.max(...a.map((x, i) => Math.abs(x - b[i]))) : Math.abs(a - b));
  t.add = (a, b) => (Array.isArray(a) ? a.map((x, i) => x + b[i]) : a + b);
  t.sub = (a, b) => (Array.isArray(a) ? a.map((x, i) => x - b[i]) : a - b);
  t.mul = (a, w) => (Array.isArray(a) ? a.map(x => x * w) : a * w);
  t.lerp = (a, b, w) => t.add(a, t.mul(t.sub(b, a), w));
  t.comp = (ci, id, f) => X.compositeAt(ci, id, f);
  t.base = (ci, id, f) => core.an(T.project.chars[ci], id, f);
  t.json = v => JSON.stringify(v);
  // Runs fn and returns [its result, the number of history steps it made].
  t.steps = fn => { const h = T.hIndex, n = T.history.length, r = fn(); return [r, T.hIndex - h, T.history.length - n]; };
  // Composite of the given channels of wrestler ci on frames 0..length: { id: [values] }.
  t.series = (ci, ids, from = 0, to = T.project.length) => Object.fromEntries(ids.map(id => [id, Array.from({ length: to - from + 1 }, (_, i) => X.compositeAt(ci, id, from + i))]));
  // Channel ids of wrestler ci that hold keys in the base (without the body follow settings).
  t.keyed = ci => Object.keys(T.project.chars[ci].channels).filter(id => X.control(id) && X.control(id).group !== 'follow' && T.project.chars[ci].channels[id].keys.length);
  // Page point of frame f on the first timeline row that matches `pred`; the timeline is scrolled so
  // that the row is in view.
  t.at = (pred, f) => {
    const tl = e.tl, H = core.Hi;
    tl.draw();
    const i = tl.rows.findIndex(pred);
    if (i < 0) return null;
    let y = tl.rowY(i);
    if (y < core.dn || y + H > tl.hh) { tl.vscroll = Math.max(0, i * H - (tl.hh - core.dn) / 2); tl.draw(); y = tl.rowY(i); }
    const rect = tl.cv.getBoundingClientRect();
    return { x: rect.left + tl.x(f), y: rect.top + y + H / 2 };
  };
  t.keyFrames = ci => [...new Set(Object.values(T.project.chars[ci].channels).flatMap(c => c.keys.map(k => k.f)))].sort((a, b) => a - b);
  t.keyCount = ci => Object.values(T.project.chars[ci].channels).reduce((a, c) => a + c.keys.length, 0);
  t.fresh = async project => { await e.api.setProject(project); T.autoKey = true; t.toasts.length = 0; t.tr.clearClipboard(); for (const c of T.project.chars) t.tr.setActive(T.project.chars.indexOf(c), null); t.tr.select({ from: null, to: null, cursor: null, source: 'base', char: T.project.chars[0].id, targets: null, filter: { position: true, direction: true, other: true } }); t.tr.keys.select([]); };
}

async function openEditor(browser, url = fileUrl('MotionEditor.html')) {
  const page = await browser.newPage(url);
  await page.waitFor('window.__editor && window.__editor.api && window.__editor.ext12 && window.__editor.api.tracks');
  await page.call(installHelpers);
  return page;
}
// A real mouse event at page coordinates. modifiers: 1 Alt, 2 Ctrl, 4 Meta, 8 Shift.
const mouse = (page, type, x, y, { held = type === 'mousePressed', modifiers = 0, clickCount = type === 'mouseMoved' ? 0 : 1 } = {}) =>
  page.send('Input.dispatchMouseEvent', { type, x, y, modifiers, button: type === 'mouseMoved' && !held ? 'none' : 'left', buttons: held ? 1 : 0, clickCount });
async function drag(page, x0, y0, x1, y1, modifiers = 0, steps = 6) {
  await mouse(page, 'mouseMoved', x0, y0, { modifiers });
  await mouse(page, 'mousePressed', x0, y0, { modifiers });
  for (let i = 1; i <= steps; i++) await mouse(page, 'mouseMoved', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, { held: true, modifiers });
  await mouse(page, 'mouseReleased', x1, y1, { modifiers });
  await sleep(60);
}
const click = (page, x, y, modifiers = 0) => drag(page, x, y, x, y, modifiers, 0);
// A real key press (modifiers as above); autoRepeat marks the key events of a held key.
async function press(page, key, modifiers = 0, autoRepeat = false) {
  const code = key.length === 1 ? 'Key' + key.toUpperCase() : key, vk = key.length === 1 ? key.toUpperCase().charCodeAt(0) : ({ Delete: 46, Escape: 27 })[key] || 0;
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, modifiers, autoRepeat });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers });
  await sleep(100);
}

fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
const b = await Browser.launch({ port: PORT });
const knee = readProject('T_KneeTap_R_S');
let p = null, p2 = null;
try {
  p = await openEditor(b);

  // ---- start-up ----------------------------------------------------------------------------------------
  await section('start-up', async () => {
    const r = await p.call(() => {
      const ext = MotionEditor.extensions(), mine = ext.find(x => /tracks/.test(x.name));
      const panel = document.querySelector('.p-tracks');
      return { ok: !!mine && mine.ok, error: mine && mine.error, n: ext.length, all: ext.every(x => x.ok), api: Object.keys(window.__editor.api.tracks).length,
        head: panel.querySelector('.insp-head b') && panel.querySelector('.insp-head b').textContent, placeholder: /not installed/.test(panel.textContent) };
    });
    ok('the tracks extension starts and replaces the placeholder of tab 8', r.ok && r.all && r.head === 'Tracks' && !r.placeholder && r.api > 20, `${r.n} extensions; ${r.api} API functions; ${r.error || ''}`);
    const rig = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
    ok('load SK_Male', rig.bones.length === 23, `scale ${rig.scale.toFixed(4)}`);
  });

  // ---- track management: panel and API --------------------------------------------------------------------
  await section('management', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, X, core } = window.__t, out = {};
      await t.fresh(knee);
      t.key('8');
      const panel = document.querySelector('.p-tracks'), button = text => [...panel.querySelectorAll('button')].find(x => x.textContent.trim() === text);
      out.tab = T.tab;
      out.sections = [...panel.querySelectorAll('.sec-head > span')].map(s => s.textContent.split(' · ')[0]).join('|');
      T.sel = { ci: 0, control: 'hand_r' };
      let [, n] = t.steps(() => button('Override track').click());
      const first = tr.list(0)[0];
      out.add = { n: tr.list(0).length, steps: n, mode: first.mode, active: tr.active(0) === first.id, targets: first.targets.slice().sort().join(), toast: /added/.test(t.toasts.at(-1) || '') };
      const add = t.steps(() => tr.add({ ci: 0, mode: 'additive', name: 'Lean', targets: ['pelvis.pos', 'torso.rot', 'hand_l.shape'] }));
      const lean = add[0].id;
      out.additive = { steps: add[1], targets: tr.list(0).find(x => x.id === lean).targets.join() };
      const ops = [
        ['rename', () => tr.update(lean, { name: 'Lean in' }), () => tr.list(0).find(x => x.id === lean).name === 'Lean in'],
        ['weight', () => tr.update(lean, { weight: 0.25 }), () => tr.list(0).find(x => x.id === lean).weight === 0.25],
        ['mute', () => tr.update(lean, { mute: true }), () => tr.list(0).find(x => x.id === lean).mute && !tr.list(0).find(x => x.id === lean).acting],
        ['solo', () => tr.update(lean, { mute: false, solo: true }), () => !tr.list(0).find(x => x.id === first.id).acting],
        ['lock', () => tr.update(lean, { solo: false, locked: true }), () => tr.list(0).find(x => x.id === lean).locked],
        ['enable', () => tr.update(lean, { enabled: false }), () => !tr.list(0).find(x => x.id === lean).enabled],
        ['colour', () => tr.update(lean, { enabled: true, locked: false, color: '#123456' }), () => T.project.tracks.find(x => x.id === lean).color === '#123456'],
        ['mode', () => tr.update(first.id, { mode: 'additive' }), () => tr.list(0)[0].mode === 'additive'],
        ['duplicate', () => tr.duplicate(lean), () => tr.list(0).length === 3 && tr.list(0)[2].name === 'Lean in copy'],
        ['move', () => tr.move(tr.list(0)[2].id, -1), () => tr.list(0)[1].name === 'Lean in copy'],
        ['weight key', () => tr.keyWeight(lean, 10, 50), () => Math.abs(X.trackWeight(T.project.tracks.find(x => x.id === lean), 10) - 0.125) < 1e-12],
      ];
      out.ops = ops.map(([name, run, test]) => { const [res, steps] = t.steps(run); return `${name}:${res.ok && steps === 1 && test() ? 'ok' : 'FAIL ' + steps + ' ' + JSON.stringify(res)}`; });
      const copyId = tr.list(0)[1].id;
      const [rm, rmSteps] = t.steps(() => tr.remove(copyId));
      out.remove = rm.ok && rmSteps === 1 && !tr.list(0).some(x => x.id === copyId);
      core.ef(); out.undo = tr.list(0).some(x => x.id === copyId) && tr.list(0)[1].id === copyId;
      core.uc(); out.redo = !tr.list(0).some(x => x.id === copyId);
      // Panel: the M flag of the first card, the Targets… picker (a body region), and a new track from the panel.
      t.key('8');
      const card = () => panel.querySelector(`.trk-card[data-track="${first.id}"]`);
      card().querySelector('.f-mute').click();
      out.muteFlag = T.project.tracks.find(x => x.id === first.id).mute === true;
      card().querySelector('.f-mute').click();
      out.unmuteFlag = T.project.tracks.find(x => x.id === first.id).mute === false;
      [...card().querySelectorAll('button')].find(x => x.textContent === 'Targets…').click();
      const group = [...panel.querySelectorAll('.tgt-group')].find(g => g.querySelector('b').textContent === 'Right arm');
      group.querySelector('.tgt-head input').click();
      const tg = T.project.tracks.find(x => x.id === first.id).targets;
      out.region = ['hand_r.pos', 'hand_r.swivel', 'hand_r.wrist', 'fk.upperarm_r.rot', 'fk.hand_r.rot'].every(id => tg.includes(id));
      out.regionNoEnum = !tg.includes('hand_r.shape');                 // the track is additive now
      const filters = [...panel.querySelectorAll('.trk-targets .chiprow input')];
      filters[0].click();                                                // Position off
      out.filterHidesPosition = ![...panel.querySelectorAll('.trk-targets .tgt')].some(l => /k-position/.test(l.className));
      filters[0] && [...panel.querySelectorAll('.trk-targets .chiprow input')][0].click();
      // the active-layer select of the panel
      const sel = panel.querySelector('.sec .kvrow .kv:nth-child(2) select');
      sel.value = ''; sel.dispatchEvent(new Event('change'));
      out.baseActive = tr.active(0) === null;
      sel.value = lean; sel.dispatchEvent(new Event('change'));
      out.trackActive = tr.active(0) === lean;
      out.errors = [tr.update('nope', { name: 'x' }).ok, tr.add({ ci: 7 }).ok, tr.setActive(1, lean)].join();
      return out;
    }, knee);
    ok('tab 8 shows layers, targets, pose selection, clipboard and paste sections', r.tab === 'tracks' && r.sections === 'LAYERS|TARGETS|POSE SELECTION|POSE CLIPBOARD (ALL TABS)|PASTE INTO WRESTLER A', r.sections);
    ok('add a track from the panel (one history step, becomes the active layer)', r.add.n === 1 && r.add.steps === 1 && r.add.mode === 'override' && r.add.active && r.add.targets === 'hand_r.pos,hand_r.shrug,hand_r.swivel,hand_r.wrist' && r.add.toast,
      `targets of the selected control: ${r.add.targets}`);
    ok('additive tracks leave out grip shapes', r.additive.steps === 1 && r.additive.targets === 'pelvis.pos,torso.rot', r.additive.targets);
    ok('rename, weight, mute, solo, lock, enable, colour, mode, duplicate, reorder, weight key: one step each', r.ops.every(x => x.endsWith(':ok')), r.ops.join(' '));
    ok('delete a track; undo and redo', r.remove && r.undo && r.redo);
    ok('panel: mute flag, target picker by body region, Position filter, active layer select', r.muteFlag && r.unmuteFlag && r.region && r.regionNoEnum && r.filterHidesPosition && r.baseActive && r.trackActive,
      `${[r.muteFlag, r.unmuteFlag, r.region, r.regionNoEnum, r.filterHidesPosition, r.baseActive, r.trackActive].join(',')}`);
    ok('invalid requests fail with an error', r.errors === 'false,false,false', r.errors);
  });

  // ---- compositing of edited tracks (design 7: override weight 0 / 0.5 / 1, additive, mute, solo) -----------------
  await section('compositing', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, core } = window.__t, out = {}, ID = 'hand_r.pos', PID = 'pelvis.pos', F = 20;
      await t.fresh(knee);
      window.__goto(F);
      const W = t.comp(0, ID, F), Wp = t.comp(0, PID, F);
      const over = tr.add({ ci: 0, mode: 'override', targets: [ID] }).id;
      const tv = [W[0] + 10, W[1] - 5, W[2] + 7];
      core.Lr(0, ID, tv);
      out.override = [0, 0.5, 1].map(w => { tr.update(over, { weight: w }); return t.vd(t.comp(0, ID, F), t.lerp(W, tv, w)); });
      const add = tr.add({ ci: 0, mode: 'additive', targets: [PID] }).id;
      const vp = [Wp[0] + 3, Wp[1], Wp[2] - 2];
      core.Lr(0, PID, vp);
      const d = T.project.tracks.find(x => x.id === add).channels[PID].keys[0].v;
      out.stored = t.vd(d, [3, 0, -2]);
      out.additive = [0.5, 1].map(w => { tr.update(add, { weight: w }); return t.vd(t.comp(0, PID, F), t.add(Wp, t.mul(d, w))); });
      tr.update(over, { mute: true }); out.mute = t.vd(t.comp(0, ID, F), W);
      tr.update(over, { mute: false }); tr.update(add, { solo: true }); out.solo = [t.vd(t.comp(0, ID, F), W), t.vd(t.comp(0, PID, F), t.add(Wp, d))];
      return out;
    }, knee);
    ok('override track at weight 0, 0.5 and 1', r.override.every(x => x < 1e-9), r.override.map(exp).join(' / '));
    ok('additive track stores value - composite below and adds weight * value', r.stored < 1e-9 && r.additive.every(x => x < 1e-9), `stored error ${exp(r.stored)}; ${r.additive.map(exp).join(' / ')}`);
    ok('mute and solo', r.mute < 1e-12 && r.solo.every(x => x < 1e-9), `${exp(r.mute)}, ${r.solo.map(exp).join(', ')}`);
  });

  // ---- edits in the active layer (store path), both wrestlers ------------------------------------------------------
  await section('edit in track', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, core, X } = window.__t, out = [];
      await t.fresh(knee);
      for (const ci of [0, 1]) {
        const o = {}, ID = 'hand_r.pos', PID = 'pelvis.pos', FK = 'fk.spine_02.rot', F = 20;
        window.__goto(F);
        const base0 = t.json(T.project.chars[ci].channels) + t.json(T.project.chars[ci].base);
        const over = tr.add({ ci, mode: 'override', targets: [ID, FK] }).id, track = () => T.project.tracks.find(x => x.id === over);
        tr.setActive(ci, over);
        const v = t.add(t.comp(ci, ID, F), [4, 5, 6]);
        let [, n] = t.steps(() => core.Lr(ci, ID, v));
        o.override = n === 1 && t.vd(track().channels[ID].keys[0].v, v) < 1e-12 && track().channels[ID].keys[0].f === F && t.vd(t.comp(ci, ID, F), v) < 1e-12 && t.vd(core.Fn(ci, ID), v) < 1e-12;
        // gizmo path: a live value, then the commit at the end of the drag
        const v2 = t.add(v, [1, 0, 0]);
        core.Vn(ci, ID, v2);
        o.live = T.live.length === 1 && T.live[0].mode === 'key' && t.vd(core.ms(ci, ID), v2) < 1e-12;
        [, n] = t.steps(() => core.Im());
        o.gizmo = n === 1 && t.vd(track().channels[ID].keys[0].v, v2) < 1e-12 && T.live.length === 0;
        [, n] = t.steps(() => core.Lr(ci, FK, [10, 5, 0]));
        o.fk = n === 1 && t.vd(track().channels[FK].keys[0].v, [10, 5, 0]) < 1e-12 && !T.project.chars[ci].channels[FK];
        o.baseUntouched = t.json(T.project.chars[ci].channels) + t.json(T.project.chars[ci].base) === base0;
        // a channel the track does not target edits the base
        [, n] = t.steps(() => core.Lr(ci, 'hand_r.swivel', 33));
        o.other = n === 1;
        o.otherInBase = t.base(ci, 'hand_r.swivel', F) === 33 && !track().channels['hand_r.swivel'];
        core.ef();
        o.undo = t.base(ci, 'hand_r.swivel', F) !== 33 && !!track().channels[FK];
        // additive layer
        const add = tr.add({ ci, mode: 'additive', targets: [PID] }).id, at = () => T.project.tracks.find(x => x.id === add);
        tr.setActive(ci, add);
        const below = X.compositeAt(ci, PID, F, { without: add }), vp = t.add(below, [2, -1, 3]);
        [, n] = t.steps(() => core.Lr(ci, PID, vp));
        o.additive = n === 1 && t.vd(at().channels[PID].keys[0].v, [2, -1, 3]) < 1e-9 && t.vd(t.comp(ci, PID, F), vp) < 1e-9;
        // hand_r.pos is not a target of the active (additive) track: its edit goes to the base, where the
        // override track above still wins
        const v3 = t.add(v2, [0, 0, 9]);
        core.Lr(ci, ID, v3);
        o.toBase = t.vd(t.base(ci, ID, F), v3) < 1e-12 && t.vd(t.comp(ci, ID, F), v2) < 1e-12;
        // locked track: refused with a message, nothing changes
        tr.update(add, { locked: true });
        const before = t.json(T.project);
        t.toasts.length = 0;
        const refused = core.Lr(ci, PID, t.add(vp, [5, 5, 5]));
        o.locked = refused === false && t.json(T.project) === before && t.toasts.some(m => /locked/.test(m));
        // no Auto Key and no key of the track on the frame: refused with a message
        tr.update(add, { locked: false });
        T.autoKey = false; window.__goto(F + 2); t.toasts.length = 0;
        const before2 = t.json(T.project.tracks);
        const refused2 = core.Lr(ci, PID, t.add(vp, [5, 5, 5]));
        o.noKey = refused2 === false && t.json(T.project.tracks) === before2 && t.toasts.some(m => /has no key on this frame/.test(m));
        T.autoKey = true;
        // the inspector key buttons of the channels the track receives use the track colour and toggle track keys
        T.sel = { ci, control: 'pelvis' }; core.Ze('selection');
        const keybtn = [...document.querySelectorAll('.p-inspector .keybtn.trk')];
        o.trkButtons = keybtn.length;
        const was = t.comp(ci, PID, F + 2);
        [, n] = t.steps(() => keybtn[0] && keybtn[0].click());
        o.keyButton = n === 1 && at().channels[PID].keys.some(k => k.f === F + 2) && t.vd(t.comp(ci, PID, F + 2), was) < 1e-9 && document.querySelector('.p-inspector .keybtn.trk').classList.contains('on');
        o.section = [...document.querySelectorAll('.p-inspector .sec-head span')].some(s => s.textContent === 'TRACK LAYER');
        out.push(o);
        tr.setActive(ci, null);
      }
      return out;
    }, knee);
    r.forEach((o, ci) => {
      const W = ci ? 'B' : 'A';
      ok(`${W}: inspector edit writes the override track (one step, base untouched, inspector shows the layer value)`, o.override && o.baseUntouched, JSON.stringify(o));
      ok(`${W}: gizmo path (live draft, commit) and FK row write the track`, o.live && o.gizmo && o.fk);
      ok(`${W}: channels the track does not target edit the base; undo`, o.other && o.otherInBase && o.undo && o.toBase);
      ok(`${W}: additive track stores value - composite without it`, o.additive);
      ok(`${W}: locked track and missing key refuse with a message`, o.locked && o.noKey);
      ok(`${W}: inspector key button and TRACK LAYER section`, o.trkButtons >= 1 && o.keyButton && o.section, `${o.trkButtons} track key buttons`);
    });
  });

  // ---- K, Shift+K and the pose library ------------------------------------------------------------------------------
  await section('keying', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, core, X } = window.__t, out = {}, F = 22;
      await t.fresh(knee);
      T.sel = { ci: 0, control: 'hand_r' }; core.Ze('selection');
      const over = tr.add({ ci: 0, mode: 'override', targets: ['hand_r.pos', 'fk.spine_02.rot'] }).id, track = () => T.project.tracks.find(x => x.id === over);
      tr.setActive(0, over);
      window.__goto(F);
      const ids = X.allChannelIds(0).filter(id => X.control(id).group !== 'follow');
      const before = Object.fromEntries(ids.map(id => [id, t.comp(0, id, F)]));
      let [, n] = t.steps(() => t.key('k'));
      out.k = n === 1 && track().channels['hand_r.pos'].keys.some(k => k.f === F) && ['hand_r.swivel', 'hand_r.shrug', 'hand_r.wrist'].every(id => T.project.chars[0].channels[id].keys.some(k => k.f === F))
        && !T.project.chars[0].channels['hand_r.pos'].keys.some(k => k.f === F);
      out.kPose = Math.max(...ids.map(id => t.vd(t.comp(0, id, F), before[id])));
      window.__goto(F + 1);
      const before2 = Object.fromEntries(ids.map(id => [id, t.comp(0, id, F + 1)]));
      [, n] = t.steps(() => t.key('K', { shiftKey: true }));
      out.shiftK = n === 1 && track().channels['hand_r.pos'].keys.some(k => k.f === F + 1) && ['pelvis.pos', 'torso.rot', 'foot_l.pos'].every(id => T.project.chars[0].channels[id].keys.some(k => k.f === F + 1))
        && !T.project.chars[0].channels['hand_r.pos'].keys.some(k => k.f === F + 1);
      out.shiftKPose = Math.max(...ids.map(id => t.vd(t.comp(0, id, F + 1), before2[id])));
      // pose library: the targeted channel goes to the track, the rest to the base, one step
      window.__goto(F + 3);
      [, n] = t.steps(() => core.Dr(0, { 'hand_r.pos': [1, 2, 3], 'hand_r.swivel': 12 }, 1, { normalized: false }));
      out.pose = n === 1 && t.vd(track().channels['hand_r.pos'].keys.find(k => k.f === F + 3).v, [1, 2, 3]) < 1e-12 && t.base(0, 'hand_r.swivel', F + 3) === 12
        && !T.project.chars[0].channels['hand_r.pos'].keys.some(k => k.f === F + 3);
      // strength 0.5 blends from the value the layer shows
      window.__goto(F + 4);
      const v0 = t.comp(0, 'hand_r.pos', F + 4);
      core.Dr(0, { 'hand_r.pos': [9, 9, 9] }, 0.5, { normalized: false });
      out.poseBlend = t.vd(t.comp(0, 'hand_r.pos', F + 4), t.lerp(v0, [9, 9, 9], 0.5));
      return out;
    }, knee);
    ok('K keys the track channels in the track and the rest in the base, pose unchanged', r.k && r.kPose < 1e-9, `largest change ${exp(r.kPose)}`);
    ok('Shift+K keys the whole pose the same way', r.shiftK && r.shiftKPose < 1e-9, `largest change ${exp(r.shiftKPose)}`);
    ok('pose library: targeted channels blend from the layer value into the track', r.pose && r.poseBlend < 1e-9, `blend error ${exp(r.poseBlend)}`);
  });

  // ---- pose selection and Copy -----------------------------------------------------------------------------------------
  await section('copy', async () => {
    const r = await p.call(async (knee, KEY) => {
      const { T, t, tr, core, X } = window.__t, out = {};
      await t.fresh(knee);
      tr.select({ ci: 0, source: 'base', from: 10, to: 26, cursor: 21 });
      const c = tr.copy();
      const clip = JSON.parse(localStorage.getItem(KEY));
      out.res = c;
      out.meta = [clip.kind, clip.fps, clip.from, clip.to, clip.cursor, clip.length, clip.cursorOffset, clip.char, clip.source.layer].join();
      out.scale = Math.abs(clip.scale - core.Dt(0).scale) < 1e-12;
      const ids = Object.keys(clip.channels);
      out.ids = ids.length === t.keyed(0).length;
      // anchor = value at the cursor (frame 21, between keys); keys inside the range relative to from
      out.anchor = Math.max(...ids.map(id => t.vd(clip.channels[id].anchor, t.base(0, id, 21))));
      out.inside = ids.every(id => clip.channels[id].keys.filter(k => !k.ctx).map(k => k.df).join() === '0,4,8,16');
      // context: one key on a side whose range end is a key (10 and 26 are keys), two otherwise
      out.context = ids.every(id => clip.channels[id].keys.filter(k => k.ctx).map(k => k.df).join() === '-3,24');
      const wide = tr.copy({ ci: 0, source: 'base', from: 12, to: 30, cursor: 12 }), wclip = tr.clipboard();
      out.context2 = wide.ok && Object.keys(wclip.channels).every(id => wclip.channels[id].keys.filter(k => k.ctx).map(k => k.df).join() === '-5,-2,22,29');
      tr.select({ ci: 0, source: 'base', from: 10, to: 26, cursor: 21 });
      // channel filter and a cursor outside the keys of the range
      tr.select({ filter: { position: true, direction: false, other: false }, cursor: 12 });
      tr.copy();
      const pos = JSON.parse(localStorage.getItem(KEY));
      out.position = Object.values(pos.channels).every(ch => ch.kind === 'position') && Object.keys(pos.channels).sort().join() === 'foot_l.pos,foot_r.pos,hand_l.pos,hand_r.pos,pelvis.pos';
      out.cursor12 = pos.cursorOffset === 2 && Math.max(...Object.keys(pos.channels).map(id => t.vd(pos.channels[id].anchor, t.base(0, id, 12)))) < 1e-12;
      // a range without keys on its ends gets boundary keys with the values there
      tr.select({ filter: { position: true, direction: true, other: true }, from: 12, to: 30, cursor: null });
      tr.copy();
      const syn = JSON.parse(localStorage.getItem(KEY)).channels['hand_r.pos'];
      out.boundary = syn.keys.filter(k => k.syn).map(k => k.df).join() === '0,18' && t.vd(syn.keys.find(k => k.syn && k.df === 0).v, t.base(0, 'hand_r.pos', 12)) < 1e-12
        && t.vd(syn.anchor, t.base(0, 'hand_r.pos', 12)) < 1e-12;
      // copy from a track layer
      const lay = tr.add({ ci: 1, mode: 'override', targets: ['head.rot'] }).id;
      tr.setActive(1, lay); window.__goto(15); core.Lr(1, 'head.rot', [1, 2, 3]); window.__goto(25); core.Lr(1, 'head.rot', [4, 5, 6]);
      const ct = tr.copy({ ci: 1, source: lay, from: 10, to: 30, cursor: 15 });
      const tclip = tr.clipboard();
      out.track = ct.ok && tclip.source.layer === lay && tclip.source.mode === 'override' && Object.keys(tclip.channels).join() === 'head.rot' && t.vd(tclip.channels['head.rot'].anchor, [1, 2, 3]) < 1e-12;
      out.errors = [tr.copy({ from: null, to: null }).error, tr.copy({ ci: 0, source: 'base', from: 0, to: 48, filter: { position: false, direction: false, other: false } }).error];
      return out;
    }, knee, CLIP_KEY);
    ok('copy writes the shared clipboard: fps, rig scale, range, cursor, keys relative to from', r.res.ok && r.res.shared && r.meta === 'pose,30,10,26,21,16,11,A,base' && r.scale && r.ids && r.inside, r.meta);
    ok('copy from an arbitrary cursor: the anchor is the value on the cursor frame', r.anchor < 1e-12 && r.cursor12, `anchor error ${exp(r.anchor)}`);
    ok('context keys (one beside a range end that is a key, two otherwise) and keys on the range ends', r.context && r.context2 && r.boundary);
    ok('Position / Direction / Other filter', r.position);
    ok('copy from a track layer', r.track);
    ok('copy without a range or channels fails with a message', r.errors.every(Boolean), r.errors.join(' | '));
  });

  // ---- Merge ---------------------------------------------------------------------------------------------------------
  await section('merge', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr } = window.__t, out = {};
      await t.fresh(knee);
      tr.select({ ci: 0, source: 'base', from: 10, to: 26, cursor: 14, filter: { position: false, direction: true, other: false } });
      tr.copy();
      const clip = tr.clipboard(), tc = 30, tc0 = tc - (clip.cursor - clip.from), B = T.project.chars[1];
      // expected overlaps: clipboard keys (without the context keys) that land on a frame where B has a key
      let expected = 0, keys = 0;
      for (const id of Object.keys(clip.channels)) for (const k of clip.channels[id].keys.filter(k => !k.ctx)) { keys++; if (B.channels[id] && B.channels[id].keys.some(x => x.f === tc0 + k.df)) expected++; }
      t.toasts.length = 0;
      const [res, n] = t.steps(() => tr.merge({ ci: 1, cursor: tc, quiet: false }));
      out.res = res; out.expected = expected; out.keys = keys; out.steps = n;
      out.toast = t.toasts.find(m => /Merged/.test(m)) || '';
      out.values = Math.max(...Object.keys(clip.channels).flatMap(id => clip.channels[id].keys.filter(k => !k.ctx).map(k => t.vd(T.project.chars[1].channels[id].keys.find(x => x.f === tc0 + k.df).v, k.v))));
      // cursor too early: refused
      out.early = tr.merge({ ci: 1, cursor: 2 }).error;
      // merging into an empty layer: no overlaps
      const lay = tr.add({ ci: 1, mode: 'override', targets: [] }).id;
      tr.setActive(1, lay);
      const m2 = tr.merge({ ci: 1, cursor: 20 });
      out.track = m2.ok && m2.overlaps === 0 && m2.layer === lay && T.project.tracks.find(x => x.id === lay).targets.length === Object.keys(clip.channels).length;
      return out;
    }, knee);
    ok('merge writes the clipboard keys with its cursor on the target cursor (one step)', r.res.ok && r.steps === 1 && r.res.keys === r.keys && r.values < 1e-12, `${r.res.keys} keys of ${r.res.channels} channels`);
    ok('merge reports the overlap count', r.res.overlaps === r.expected && r.expected > 0 && new RegExp(`${r.expected} keys overlapped`).test(r.toast), `${r.res.overlaps} overlaps (expected ${r.expected}); toast "${r.toast}"`);
    ok('merge before frame 0 is refused; merge into an empty track', !!r.early && r.track, r.early);
  });

  // ---- Overlay / Blend as a new additive track -------------------------------------------------------------------------
  await section('overlay', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, X, core } = window.__t, out = [];
      for (const [target, tc, w] of [[1, 30, 0.6], [0, 40, 0.35]]) {
        await t.fresh(knee);
        const f0 = 10, f1 = 26, fc = 14, L = T.project.length;
        tr.select({ ci: 0, source: 'base', from: f0, to: f1, cursor: fc });
        tr.copy();
        const ids = Object.keys(tr.clipboard().channels);
        const src = Object.fromEntries(ids.map(id => [id, Array.from({ length: f1 - f0 + 1 }, (_, i) => t.base(0, id, f0 + i))]));
        const anchor = Object.fromEntries(ids.map(id => [id, t.base(0, id, fc)]));
        const before = t.series(target, ids);
        const [res, n] = t.steps(() => tr.overlay({ ci: target, cursor: tc, weight: w }));
        const tc0 = tc - (fc - f0), tc1 = tc0 + (f1 - f0), after = t.series(target, ids, 0, Math.max(L, tc1));
        let outside = 0, inside = 0;
        for (const id of ids) for (let F = 0; F <= Math.max(L, tc1); F++) {
          if (F < tc0 || F > tc1) { if (F <= L) outside = Math.max(outside, t.vd(after[id][F], before[id][F])); }
          else inside = Math.max(inside, t.vd(after[id][F], t.add(before[id][Math.min(F, L)], t.mul(t.sub(src[id][F - tc0], anchor[id]), w))));
        }
        // the solver gets the same values (compiled channels)
        const copy = X.compile(T.project);
        let compiled = 0;
        for (const id of ids) for (let F = tc0; F <= tc1; F++) compiled = Math.max(compiled, t.vd(core.an(copy.chars[target], id, F), after[id][F]));
        const track = T.project.tracks.find(x => x.id === res.id);
        out.push({ ok: res.ok, steps: n, outside, inside, compiled, span: res.span.join(), want: [tc0, tc1].join(), mode: track.mode, weight: track.weight, name: track.name, extended: res.extended, length: T.project.length, baseSame: true });
      }
      // anchor "nearest key": the span stays where the target cursor puts it (21 - 4 = 17 .. 33); the
      // zero point of the delta is the target key nearest to the cursor inside the span (keys of A on 18
      // and 26: 18), so the composite there is unchanged and elsewhere target + src(F) - src(key)
      await t.fresh(knee);
      tr.select({ ci: 0, source: 'base', from: 10, to: 26, cursor: 14 });
      tr.copy();
      const kids = Object.keys(tr.clipboard().channels).filter(id => X.control(id).type !== 'enum');
      const kbefore = {};
      for (const id of kids) { kbefore[id] = []; for (let F = 0; F <= 40; F++) kbefore[id][F] = X.compositeAt(0, id, F, { stages: false }); }
      const k = tr.overlay({ ci: 0, cursor: 21, weight: 1, anchor: 'key' });
      let kerr = 0, kzero = 0;
      for (const id of kids) for (let F = 17; F <= 33; F++) {
        const got = X.compositeOf(T.project, 0, id, F), src = kbefore[id][10 + F - 17], at = kbefore[id][10 + 18 - 17];
        kerr = Math.max(kerr, t.vd(got, t.add(kbefore[id][F], t.sub(src, at))));
        if (F === 18) kzero = Math.max(kzero, t.vd(got, kbefore[id][18]));
      }
      out.push({ key: k.anchorKey, cursor: k.cursor, span: k.span.join(), kerr, kzero });
      out.push({ empty: (tr.clearClipboard(), tr.overlay({ ci: 0 }).error) });
      return out;
    }, knee);
    r.slice(0, 2).forEach((o, i) => {
      const what = i ? 'A onto A (cursor 40, blend 0.35, timeline extended)' : 'A onto B (cursor 30, blend 0.6)';
      ok(`overlay ${what}: target untouched outside the span`, o.ok && o.steps === 1 && o.outside === 0, `span ${o.span} (expected ${o.want}); largest change outside ${exp(o.outside)}`);
      ok(`overlay ${what}: composite = target + w * (src - src(cursor)) inside`, o.inside < 1e-6 && o.compiled < 1e-9, `largest error ${exp(o.inside)}; compiled channels differ by ${exp(o.compiled)}`);
      ok(`overlay ${what}: new additive track named after the source with the blend as weight`, o.mode === 'additive' && Math.abs(o.weight - [0.6, 0.35][i]) < 1e-12 && /^Overlay: Base/.test(o.name), `"${o.name}", weight ${o.weight}${o.extended ? `, length now ${o.length}` : ''}`);
    });
    ok('overlay anchor "nearest key": the span stays on the target cursor, the delta is 0 on the nearest key', r[2].key === 18 && r[2].cursor === 21 && r[2].span === '17,33' && r[2].kzero < 1e-9 && r[2].kerr < 1e-6,
      `anchor key ${r[2].key}, cursor ${r[2].cursor}, span ${r[2].span}; error ${exp(r[2].kerr)}, change on the key ${exp(r[2].kzero)}`);
    ok('overlay with an empty clipboard fails with a message', !!r[3].empty, r[3].empty);
  });

  // ---- Overlay baked into the active layer -------------------------------------------------------------------------------
  await section('bake', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, core } = window.__t, out = {}, f0 = 10, f1 = 26, fc = 14, tc = 30, w = 0.6, tc0 = tc - (fc - f0), tc1 = tc0 + (f1 - f0);
      await t.fresh(knee);
      const base1 = JSON.stringify(T.project.chars[1].channels);
      tr.select({ ci: 0, source: 'base', from: f0, to: f1, cursor: fc });
      tr.copy();
      const ids = Object.keys(tr.clipboard().channels);
      tr.overlay({ ci: 1, cursor: tc, weight: w });
      const layer = t.series(1, ids);
      core.ef();
      out.undone = T.project.tracks.length === 0;
      const before = t.series(1, ids), keys0 = Object.fromEntries(ids.map(id => [id, T.project.chars[1].channels[id].keys.map(k => k.f)]));
      // into the base, a key on every frame of the span
      const [res, n] = t.steps(() => tr.overlay({ ci: 1, cursor: tc, weight: w, output: 'bake', sample: true }));
      const after = t.series(1, ids);
      let inside = 0, edges = 0, atKeys = 0, between = 0;
      for (const id of ids) for (let F = 0; F <= T.project.length; F++) {
        const d = t.vd(after[id][F], F >= tc0 && F <= tc1 ? layer[id][F] : before[id][F]);
        if (F >= tc0 && F <= tc1) inside = Math.max(inside, d);
        else if (F === tc0 - 1 || F === tc1 + 1) edges = Math.max(edges, d);
        else if (keys0[id].includes(F)) atKeys = Math.max(atKeys, d);
        else between = Math.max(between, d);
      }
      out.sample = { ok: res.ok, steps: n, inside, edges, atKeys, between, keys: res.keys, tracks: T.project.tracks.length };
      // without sampling: keys on the clipboard and target key frames; exact there
      core.ef();
      const r2 = tr.overlay({ ci: 1, cursor: tc, weight: w, output: 'bake', sample: false });
      const frames = [...new Set(ids.flatMap(id => T.project.chars[1].channels[id].keys.map(k => k.f).filter(f => f >= tc0 && f <= tc1)))].sort((a, b) => a - b);
      let onKeys = 0, off = 0;
      for (const id of ids) for (let F = tc0; F <= tc1; F++) {
        const d = t.vd(t.comp(1, id, F), layer[id][F]);
        if (T.project.chars[1].channels[id].keys.some(k => k.f === F)) onKeys = Math.max(onKeys, d); else off = Math.max(off, d);
      }
      out.keyed = { ok: r2.ok, frames: frames.join(), onKeys, off };
      // into an override track that does not animate the channels yet: refused with a message (the
      // track would hold them on the whole timeline), nothing changes
      core.ef();
      const lay = tr.add({ ci: 1, mode: 'override', targets: [] }).id;
      tr.setActive(1, lay);
      const snap = JSON.stringify(T.project);
      t.toasts.length = 0;
      const r3 = tr.overlay({ ci: 1, cursor: tc, weight: w, output: 'bake', sample: true, quiet: false });
      out.refused = { ok: r3.ok, same: JSON.stringify(T.project) === snap, toast: t.toasts.some(m => /^warn: .*does not animate/.test(m)), error: r3.error };
      // into an override track that animates every clipboard channel (the composite, keyed on every
      // frame): the result equals the overlay inside the span, and no frame outside it changes
      const track = T.project.tracks.find(x => x.id === lay);
      for (const id of ids) track.channels[id] = { interp: 'linear', keys: before[id].map((v, f) => ({ f, v })) };
      track.targets = ids.slice();
      t.commit();
      const r4 = tr.overlay({ ci: 1, cursor: tc, weight: w, output: 'bake', sample: true });
      const after4 = t.series(1, ids);
      let inTrack = 0, outTrack = 0;
      for (const id of ids) for (let F = 0; F <= T.project.length; F++) {
        if (F >= tc0 && F <= tc1) inTrack = Math.max(inTrack, t.vd(after4[id][F], layer[id][F]));
        else outTrack = Math.max(outTrack, t.vd(after4[id][F], before[id][F]));
      }
      out.track = { ok: r4.ok, inTrack, outTrack, baseSame: JSON.stringify(T.project.chars[1].channels) === base1 };
      return out;
    }, knee);
    const s = r.sample;
    ok('bake with "sample every frame" equals the overlay track inside the span (one step)', r.undone && s.ok && s.steps === 1 && s.inside < 1e-6 && s.tracks === 0, `largest difference ${exp(s.inside)}, ${s.keys} keys`);
    ok('bake keeps the frames next to the span and the keys outside it', s.edges < 1e-9 && s.atKeys < 1e-9, `next to the span ${exp(s.edges)}, at keys ${exp(s.atKeys)}; between keys outside the span the spline changes by up to ${s.between.toFixed(3)} (new neighbour keys)`);
    ok('bake on key frames only: exact on the keys', r.keyed.ok && r.keyed.onKeys < 1e-6, `frames ${r.keyed.frames}; between them the spline differs by up to ${r.keyed.off.toFixed(3)}`);
    ok('bake into an override track that does not animate the channels is refused with a message, nothing changes', !r.refused.ok && r.refused.same && r.refused.toast, r.refused.error);
    ok('bake into an override track that animates the channels: overlay result inside, no change outside the span', r.track.ok && r.track.inTrack < 1e-6 && r.track.outTrack === 0 && r.track.baseSame,
      `inside ${exp(r.track.inTrack)}, outside ${exp(r.track.outTrack)}`);
  });

  // ---- bake into a layer whose changes reach the composite scaled (layer weight, override tracks above) ------------
  await section('bake: weighted layers', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, X, core } = window.__t, out = {}, f0 = 10, f1 = 26, fc = 14, tc = 30, w = 0.6, tc0 = tc - (fc - f0), tc1 = tc0 + (f1 - f0);
      // The result of the default output (a new additive track) in the current state, then undone.
      const overlayResult = ids => { const [res] = t.steps(() => tr.overlay({ ci: 1, cursor: tc, weight: w })); const s = t.series(1, ids); tr.remove(res.id); return s; };
      // inside: against the overlay result; outside: every frame (or only the frames next to the span)
      const compare = (got, want, before, ids, edgesOnly = false) => {
        let inside = 0, outside = 0;
        for (const id of ids) for (let F = 0; F <= T.project.length; F++) {
          if (F >= tc0 && F <= tc1) inside = Math.max(inside, t.vd(got[id][F], want[id][F]));
          else if (!edgesOnly || F === tc0 - 1 || F === tc1 + 1) outside = Math.max(outside, t.vd(got[id][F], before[id][F]));
        }
        return { inside, outside };
      };
      // (a) an additive track with the weight 0.5 as the active layer
      await t.fresh(knee);
      tr.copy({ ci: 0, source: 'base', from: f0, to: f1, cursor: fc });
      const ids = Object.keys(tr.clipboard().channels).filter(id => X.control(id).type !== 'enum');
      const before = t.series(1, ids), want = overlayResult(ids);
      const half = tr.add({ ci: 1, mode: 'additive', targets: ids, weight: 0.5 }).id;
      tr.setActive(1, half);
      t.toasts.length = 0;
      const ra = tr.overlay({ ci: 1, cursor: tc, weight: w, output: 'bake', sample: true, quiet: false });
      out.half = { ok: ra.ok, gain: ra.gain, ...compare(t.series(1, ids), want, before, ids), toast: t.toasts.some(m => /divided by the effective weight/.test(m)) };
      // (b) the base, under an override track of weight 0.4 that keys hand_r.pos and torso.rot
      await t.fresh(knee);
      tr.copy({ ci: 0, source: 'base', from: f0, to: f1, cursor: fc });
      const over = tr.add({ ci: 1, mode: 'override', targets: ['hand_r.pos', 'torso.rot'], weight: 0.4, activate: false }).id, ot = T.project.tracks.find(x => x.id === over);
      ot.channels['hand_r.pos'] = { keys: [{ f: 20, v: [10, 40, 90] }, { f: 44, v: [-10, 30, 100] }] };
      ot.channels['torso.rot'] = { keys: [{ f: 28, v: [12, -8, 4] }] };
      t.commit();
      const before2 = t.series(1, ids), want2 = overlayResult(ids);
      const rb = tr.overlay({ ci: 1, cursor: tc, weight: w, output: 'bake', sample: true, layer: 'base' });
      out.under = { ok: rb.ok, gain: rb.gain, ...compare(t.series(1, ids), want2, before2, ids, true) };
      // (c) at full weight that override track hides hand_r.pos: a bake into the base is refused
      core.ef();
      tr.update(over, { weight: 1 });
      const snap = JSON.stringify(T.project);
      const rc = tr.overlay({ ci: 1, cursor: tc, weight: w, output: 'bake', sample: true, layer: 'base' });
      out.masked = { ok: rc.ok, same: JSON.stringify(T.project) === snap, error: rc.error };
      // (d) a muted active track: refused
      tr.update(over, { weight: 0.4, mute: true });
      tr.setActive(1, over);
      const rd = tr.overlay({ ci: 1, cursor: tc, weight: w, output: 'bake', sample: true });
      out.muted = { ok: rd.ok, error: rd.error };
      return out;
    }, knee);
    ok('bake into an additive track of weight 0.5 gives the overlay result (values divided by the weight)', r.half.ok && r.half.inside < 1e-6 && r.half.outside === 0 && Math.abs(r.half.gain - 0.5) < 1e-12 && r.half.toast,
      `inside ${exp(r.half.inside)}, outside ${exp(r.half.outside)}, gain ${r.half.gain}`);
    ok('bake into the base under an override track of weight 0.4 gives the overlay result', r.under.ok && r.under.inside < 1e-6 && r.under.outside < 1e-9 && r.under.gain < 1,
      `inside ${exp(r.under.inside)}, next to the span ${exp(r.under.outside)}, lowest gain ${r.under.gain}`);
    ok('bake into a layer hidden by a full-weight override track, or into a muted track, is refused', !r.masked.ok && r.masked.same && /overridden/.test(r.masked.error || '') && !r.muted.ok && /muted/.test(r.muted.error || ''),
      `${r.masked.error} | ${r.muted.error}`);
  });

  // ---- Delete and Cut ------------------------------------------------------------------------------------------------------
  await section('delete and cut', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, core } = window.__t, out = {}, f0 = 12, f1 = 30;
      await t.fresh(knee);
      const ids = t.keyed(0), before = t.series(0, ids), keys0 = Object.fromEntries(ids.map(id => [id, T.project.chars[0].channels[id].keys.map(k => k.f)]));
      const snap = JSON.stringify(T.project.chars[0]);
      tr.select({ ci: 0, source: 'base', from: f0, to: f1, cursor: f0 });
      const [res, n] = t.steps(() => tr.delete());
      let edges = 0, atKeys = 0, between = 0;
      for (const id of ids) for (let F = 0; F <= T.project.length; F++) {
        if (F >= f0 && F <= f1) continue;
        const d = t.vd(t.comp(0, id, F), before[id][F]);
        if (F === f0 - 1 || F === f1 + 1) edges = Math.max(edges, d); else if (keys0[id].includes(F)) atKeys = Math.max(atKeys, d); else between = Math.max(between, d);
      }
      out.del = { ok: res.ok, steps: n, removed: res.removed, none: ids.every(id => !T.project.chars[0].channels[id].keys.some(k => k.f >= f0 && k.f <= f1)),
        bounds: ids.every(id => T.project.chars[0].channels[id].keys.some(k => k.f === f0 - 1) && T.project.chars[0].channels[id].keys.some(k => k.f === f1 + 1)), edges, atKeys, between };
      core.ef();
      out.undo = JSON.stringify(T.project.chars[0]) === snap;
      // linear channel of a track: exact on every frame outside the range
      const lay = tr.add({ ci: 0, mode: 'additive', targets: ['hand_l.pos'] }).id, track = T.project.tracks.find(x => x.id === lay);
      track.channels['hand_l.pos'] = { interp: 'linear', keys: [{ f: 0, v: [0, 0, 0] }, { f: 6, v: [4, 0, 2] }, { f: 14, v: [-3, 1, 5] }, { f: 22, v: [6, 6, 0] }, { f: 40, v: [0, 2, 1] }] };
      t.commit();
      const lin0 = t.series(0, ['hand_l.pos'])['hand_l.pos'];
      tr.delete({ ci: 0, source: lay, from: 8, to: 20 });
      const lin1 = t.series(0, ['hand_l.pos'])['hand_l.pos'];
      out.linear = Math.max(...lin1.map((v, F) => (F >= 8 && F <= 20 ? 0 : t.vd(v, lin0[F]))));
      // cut = copy + delete in one step
      core.ef();
      tr.select({ ci: 0, source: 'base', from: f0, to: f1, cursor: 20 });
      tr.copy();
      const copied = tr.clipboard();
      const [cres, cn] = t.steps(() => tr.cut());
      const cut = tr.clipboard();
      delete copied.at; delete cut.at;
      out.cut = { ok: cres.ok, steps: cn, same: JSON.stringify(copied) === JSON.stringify(cut), removed: cres.removed === res.removed };
      core.ef();
      out.cutUndo = JSON.stringify(T.project.chars[0]) === snap;
      out.empty = tr.delete({ ci: 0, source: 'base', from: 1, to: 3 }).error;
      tr.update(lay, { locked: true });
      out.locked = tr.delete({ ci: 0, source: lay, from: 0, to: 48 }).error;
      return out;
    }, knee);
    const d = r.del;
    ok('delete removes the keys of the range in one step', d.ok && d.steps === 1 && d.none && d.removed > 0 && r.undo, `${d.removed} keys`);
    ok('delete keeps the animation outside the range: keys on from-1 and to+1, keys outside unchanged', d.bounds && d.edges < 1e-9 && d.atKeys < 1e-9,
      `next to the range ${exp(d.edges)}, at keys ${exp(d.atKeys)}; between keys outside the range the spline changes by up to ${d.between.toFixed(3)} (new neighbour keys)`);
    ok('delete on a linear channel is exact on every frame outside the range', r.linear < 1e-12, exp(r.linear));
    ok('cut = copy + delete, one step, undoable', r.cut.ok && r.cut.steps === 1 && r.cut.same && r.cut.removed && r.cutUndo);
    ok('delete of an empty range or a locked track fails with a message', !!r.empty && /locked/.test(r.locked || ''), `${r.empty} | ${r.locked}`);
  });

  // ---- Clone and Paste as new track -------------------------------------------------------------------------------------
  await section('clone and paste as track', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, core } = window.__t, out = [];
      await t.fresh(knee);
      const f0 = 10, f1 = 26, fc = 18;
      const ids = t.keyed(0), src = Object.fromEntries(ids.map(id => [id, Array.from({ length: f1 - f0 + 1 }, (_, i) => t.base(0, id, f0 + i))]));
      for (const [label, run, target, tc] of [
        ['clone', () => tr.clone({ ci: 0, source: 'base', from: f0, to: f1, cursor: fc }, { ci: 1, cursor: 28 }), 1, 28],
        ['paste', () => { tr.copy({ ci: 0, source: 'base', from: f0, to: f1, cursor: fc }); return tr.pasteTrack({ ci: 0, cursor: 30 }); }, 0, 30],
      ]) {
        const before = t.series(target, ids);
        const [res, n] = t.steps(run);
        const tc0 = tc - (fc - f0), tc1 = tc0 + (f1 - f0), after = t.series(target, ids, 0, Math.max(T.project.length, tc1));
        let inside = 0, outside = 0;
        for (const id of ids) for (let F = 0; F < after[id].length; F++) {
          if (F >= tc0 && F <= tc1) inside = Math.max(inside, t.vd(after[id][F], src[id][F - tc0]));
          else if (F < before[id].length) outside = Math.max(outside, t.vd(after[id][F], before[id][F]));
        }
        const track = T.project.tracks.find(x => x.id === res.id);
        out.push({ label, ok: res.ok, steps: n, inside, outside, mode: track.mode, gate: !!track.channels['track.weight'], span: res.span.join(), want: `${tc0},${tc1}` });
      }
      // a clone of an additive track is additive
      const lay = tr.add({ ci: 0, mode: 'additive', targets: ['torso.rot'] }).id;
      tr.setActive(0, lay); window.__goto(12); core.Lr(0, 'torso.rot', t.add(t.comp(0, 'torso.rot', 12), [5, 0, 0]));
      const c = tr.clone({ ci: 0, source: lay, from: 5, to: 20, cursor: 12 }, { ci: 0, cursor: 40 });
      out.push({ additive: T.project.tracks.find(x => x.id === c.id).mode });
      return out;
    }, knee);
    for (const o of r.slice(0, 2)) {
      ok(`${o.label}: a new override track reproduces the source inside the span`, o.ok && o.steps === 1 && o.mode === 'override' && o.gate && o.span === o.want && o.inside < 1e-6, `span ${o.span}; largest error ${exp(o.inside)}`);
      ok(`${o.label}: the target is untouched outside the span`, o.outside === 0, exp(o.outside));
    }
    ok('clone keeps the mode of an additive source track', r[2].additive === 'additive');
  });

  // ---- tracks made from the clipboard: context keys, span, key moves, ungated paste, 60 -> 30 fps -----------------------
  // Copy of base A, frames 10-26, cursor 10 (keys 10 14 18 26 inside; 7 and 34 are the context keys), pasted
  // on B at frame 20: span 20-36, keys 20 24 28 36, context keys 17 and 44, gate keys 19 20 36 37.
  await section('clipboard-made tracks', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, X } = window.__t, out = {}, f0 = 10, f1 = 26;
      const trk = id => T.project.tracks.find(x => x.id === id);
      const shown = id => [...new Set(Object.entries(trk(id).channels).filter(([c]) => c !== 'track.weight').flatMap(([, ch]) => ch.keys.filter(k => !k.ctx).map(k => k.f)))].sort((a, b) => a - b);
      const ctx = id => [...new Set(Object.entries(trk(id).channels).flatMap(([, ch]) => ch.keys.filter(k => k.ctx).map(k => k.f)))].sort((a, b) => a - b);
      const gate = id => trk(id).channels['track.weight'].keys.map(k => k.f).join();
      await t.fresh(knee);
      tr.copy({ ci: 0, source: 'base', from: f0, to: f1, cursor: f0 });
      const ids = Object.keys(tr.clipboard().channels);
      const before = t.series(1, ids);
      const pt = tr.pasteTrack({ ci: 1, cursor: 20 }), id = pt.id;
      const pasted = t.series(1, ids);
      // context keys are kept as such, outside the span, and the lane does not offer them
      tr.keys.select(ctx(id).map(f => ({ track: id, f })));
      out.hidden = { shown: shown(id).join(), ctx: ctx(id).join(), gate: gate(id), selectable: tr.keys.selected().length, listed: tr.list(1).find(x => x.id === id).keys,
        idle: ctx(id).every(f => X.trackWeight(trk(id), f) === 0) };
      // they survive the sanitiser (Open, autosave reload, clips) and undo / redo
      const saved = X.sanitize(JSON.parse(JSON.stringify(T.project))).tracks.find(x => x.id === id);
      const savedCtx = [...new Set(Object.values(saved.channels).flatMap(ch => ch.keys.filter(k => k.ctx).map(k => k.f)))].sort((a, b) => a - b).join();
      MotionEditor.internals.ef(); MotionEditor.internals.uc();
      out.kept = savedCtx === ctx(id).join() && ctx(id).join() === out.hidden.ctx;
      // the whole track moves by +10 (as a drag of all its diamonds on the lane): the same motion 10 frames later
      tr.keys.select(shown(id).map(f => ({ track: id, f })));
      const [mv, n] = t.steps(() => tr.keys.move(10));
      const moved = t.series(1, ids);
      let err = 0, outside = 0;
      for (const c of ids) for (let F = 0; F <= T.project.length; F++) {
        if (F >= 30 && F <= 46) err = Math.max(err, t.vd(moved[c][F], pasted[c][F - 10]));
        else outside = Math.max(outside, t.vd(moved[c][F], before[c][F]));
      }
      out.whole = { ok: mv.ok, steps: n, replaced: mv.replaced, err, outside, shown: shown(id).join(), ctx: ctx(id).join(), gate: gate(id), sel: tr.keys.selected().map(k => k.f).join() };
      // further than the clip allows: the block stops at the end of the clip, no key is pressed onto another
      const far = tr.keys.move(100);
      out.limited = { ok: far.ok, df: far.df, limited: far.limited, replaced: far.replaced, shown: shown(id).join(), gate: gate(id) };
      MotionEditor.internals.ef(); MotionEditor.internals.ef();
      // one key: the end key 36 moves to 40, the end of the span follows it
      tr.keys.select([{ track: id, f: 36 }]);
      const one = tr.keys.move(4);
      out.edge = { ok: one.ok, shown: shown(id).join(), gate: gate(id), plays: X.trackWeight(trk(id), 40) === 1 && X.trackWeight(trk(id), 41) === 0, idle: one.idle.length };
      // past the context key 44: the span grows to 46 and the context key, which would now act, is dropped
      tr.keys.select([{ track: id, f: 40 }]);
      tr.keys.move(6);
      out.past = { shown: shown(id).join(), ctx: ctx(id).join(), gate: gate(id), clean: ctx(id).every(f => X.trackWeight(trk(id), f) === 0) };
      // deleting every visible key removes the pose channels with their context keys: B is as before the paste
      tr.keys.select(shown(id).map(f => ({ track: id, f })));
      tr.keys.remove();
      const gone = t.series(1, ids);
      out.removed = { channels: Object.keys(trk(id).channels).join(), diff: Math.max(...ids.map(c => Math.max(...gone[c].map((v, F) => t.vd(v, before[c][F]))))) };
      // ungated paste: keys only inside the span; outside it the track holds the first and last value of the selection
      await t.fresh(knee);
      tr.copy({ ci: 0, source: 'base', from: f0, to: f1, cursor: f0, targets: ['hand_r.pos'] });
      const len = T.project.length, ug = tr.pasteTrack({ ci: 1, cursor: 30, gate: false });
      const own = f => tr.ownValue(1, ug.id, 'hand_r.pos', f), src = f => t.base(0, 'hand_r.pos', f);
      const keys = trk(ug.id).channels['hand_r.pos'].keys;
      let held = 0, atKeys = 0, between = 0;
      for (let F = 0; F <= len; F++) {
        if (F < 30) held = Math.max(held, t.vd(own(F), src(f0)));
        else if (F > 46) held = Math.max(held, t.vd(own(F), src(f1)));
        else if (keys.some(k => k.f === F)) atKeys = Math.max(atKeys, t.vd(own(F), src(F - 20)));
        else between = Math.max(between, t.vd(own(F), src(F - 20)));
      }
      out.ungated = { frames: keys.map(k => k.f).join(), ctx: keys.some(k => k.ctx), weight: !!trk(ug.id).channels['track.weight'], length: T.project.length === len, held, atKeys, between };
      // a clone at frame 0: its context keys lie before the clip and stay hidden
      await t.fresh(knee);
      const cl = tr.clone({ ci: 0, source: 'base', from: f0, to: f1, cursor: f0 }, { ci: 0, cursor: 0 });
      out.clone0 = { ok: cl.ok, shown: shown(cl.id).join(), ctx: ctx(cl.id).join(), gate: gate(cl.id) };
      return out;
    }, knee);
    const h = r.hidden;
    ok('a pasted track keeps its context keys hidden: outside the span, at weight 0, not selectable, not counted', h.shown === '20,24,28,36' && h.ctx === '17,44' && h.gate === '19,20,36,37' && h.selectable === 0 && h.listed > 0 && h.idle,
      `keys ${h.shown}; context ${h.ctx}; gate ${h.gate}`);
    ok('context keys survive the sanitiser (Open, autosave) and undo / redo', r.kept);
    const w = r.whole;
    ok('moving all keys of a pasted track moves its span and context keys: the same motion 10 frames later (one step)', w.ok && w.steps === 1 && w.replaced === 0 && w.err === 0 && w.outside < 1e-9 && w.shown === '30,34,38,46' && w.ctx === '27,54' && w.gate === '29,30,46,47' && w.sel === '30,34,38,46',
      `largest error ${exp(w.err)}, outside ${exp(w.outside)}; keys ${w.shown}, context ${w.ctx}, gate ${w.gate}`);
    ok('a move beyond the clip stops at its end as a block (no key collapses onto the last frame)', r.limited.ok && r.limited.df === 2 && r.limited.limited && r.limited.replaced === 0 && r.limited.shown === '32,36,40,48' && r.limited.gate === '31,32,48,49',
      `moved by ${r.limited.df}; keys ${r.limited.shown}; gate ${r.limited.gate}`);
    ok('moving the end key of a pasted track takes the end of its span along', r.edge.ok && r.edge.shown === '20,24,28,40' && r.edge.gate === '19,20,40,41' && r.edge.plays && r.edge.idle === 0, `keys ${r.edge.shown}; gate ${r.edge.gate}`);
    ok('a key moved past a context key: the span grows and the context key is dropped', r.past.shown === '20,24,28,46' && r.past.ctx === '17' && r.past.gate === '19,20,46,47' && r.past.clean, `keys ${r.past.shown}; context ${r.past.ctx}; gate ${r.past.gate}`);
    ok('deleting all keys of a pasted track removes its pose channels with their context keys', r.removed.channels === 'track.weight' && r.removed.diff < 1e-9, `channels left: ${r.removed.channels}; change ${exp(r.removed.diff)}`);
    const u = r.ungated;
    ok('ungated paste: keys only in the span, no context keys; outside it holds the first and last value of the selection', u.frames === '30,34,38,46' && !u.ctx && !u.weight && u.length && u.held === 0 && u.atKeys === 0,
      `keys ${u.frames}; held ${exp(u.held)}, at keys ${exp(u.atKeys)}; between keys the end segments differ from the source by up to ${u.between.toFixed(3)}`);
    ok('clone at frame 0: context keys before the clip stay hidden context keys', r.clone0.ok && r.clone0.shown === '0,4,8,16' && r.clone0.ctx === '-3,24' && r.clone0.gate === '-1,0,16,17', `keys ${r.clone0.shown}; context ${r.clone0.ctx}; gate ${r.clone0.gate}`);
  });

  await section('60 -> 30 fps', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, e } = window.__t, out = {};
      const p60 = JSON.parse(JSON.stringify(knee));
      p60.fps = 60; p60.length = 96;
      // hand_r.pos keyed on every frame, as after a 60 fps import or a bake
      const v60 = f => [20 + 10 * Math.sin(f / 9), 30 + f * 0.2, 90 + 5 * Math.cos(f / 7)];
      p60.chars[0].channels['hand_r.pos'] = { keys: Array.from({ length: 97 }, (_, f) => ({ f, v: v60(f) })) };
      await t.fresh(p60);
      tr.copy({ ci: 0, source: 'base', from: 20, to: 60, cursor: 20, targets: ['hand_r.pos'] });
      await e.api.setProject(JSON.parse(JSON.stringify(knee))); T.autoKey = true;
      for (const [label, run] of [['paste', () => tr.pasteTrack({ ci: 1, cursor: 20 })], ['overlay', () => tr.overlay({ ci: 1, cursor: 20, weight: 1 })]]) {
        const before = t.series(1, ['hand_r.pos'])['hand_r.pos'];
        const res = run(), ks = T.project.tracks.find(x => x.id === res.id).channels['hand_r.pos'].keys;
        const frames = ks.map(k => k.f), dup = frames.filter((f, i) => i && Math.abs(f - frames[i - 1]) < 1e-6);
        // frame 20 + i of this timeline is source frame 20 + 2i (60 fps); the cursor is source frame 20
        let err = 0;
        for (let i = 0; i <= 20; i++) {
          const got = t.comp(1, 'hand_r.pos', 20 + i), src = v60(20 + 2 * i);
          err = Math.max(err, t.vd(got, label === 'paste' ? src : t.add(before[20 + i], t.sub(src, v60(20)))));
        }
        out[label] = { ok: res.ok, dup: dup.join(), first: frames.slice(0, 4).join(), err };
      }
      return out;
    }, knee);
    for (const label of ['paste', 'overlay'])
      ok(`${label} 60 -> 30 fps: one key per frame, the source value on every frame`, r[label].ok && r[label].dup === '' && r[label].err < 1e-9, `first frames ${r[label].first}; duplicates: ${r[label].dup || 'none'}; largest error ${exp(r[label].err)}`);
  });

  // ---- kinds of clipboard values (offsets of an additive track) and the solo rule ---------------------------------------------
  await section('paste kinds and solo', async () => {
    const r = await p.call(async knee => {
      const { T, t, tr, core, X } = window.__t, out = {};
      // an additive track of A holding torso.rot offsets of +5 (frame 12) and +8 (frame 20)
      await t.fresh(knee);
      const add = tr.add({ ci: 0, mode: 'additive', targets: ['torso.rot'] }).id;
      window.__goto(12); core.Lr(0, 'torso.rot', t.add(t.comp(0, 'torso.rot', 12), [5, 0, 0]));
      window.__goto(20); core.Lr(0, 'torso.rot', t.add(t.comp(0, 'torso.rot', 20), [8, 0, 0]));
      tr.setActive(0, null);
      tr.copy({ ci: 0, source: add, from: 10, to: 22, cursor: 12 });
      const before = t.series(1, ['torso.rot'])['torso.rot'];
      t.toasts.length = 0;
      const pt = tr.pasteTrack({ ci: 1, cursor: 30, quiet: false });
      let err = 0;
      for (let F = 28; F <= 40; F++) err = Math.max(err, t.vd(t.comp(1, 'torso.rot', F), t.add(before[F], tr.ownValue(0, add, 'torso.rot', F - 18))));
      out.paste = { ok: pt.ok, mode: T.project.tracks.find(x => x.id === pt.id).mode, err, toast: t.toasts.at(-1) || '' };
      core.ef();
      t.toasts.length = 0;
      const forced = tr.pasteTrack({ ci: 1, cursor: 30, mode: 'override', quiet: false });
      out.forced = { ok: forced.ok, toast: t.toasts.at(-1) || '' };
      core.ef();
      t.toasts.length = 0;
      const m = tr.merge({ ci: 1, cursor: 30, layer: 'base', quiet: false });
      out.merge = { ok: m.ok, mismatch: m.mismatch, toast: t.toasts.at(-1) || '' };
      // a soloed track on B: tracks made by Overlay, Paste and Clone, and new tracks, join the solo and play
      await t.fresh(knee);
      const f0 = 10, f1 = 26, fc = 14, tc = 30, w = 1, tc0 = tc - (fc - f0), tc1 = tc0 + (f1 - f0);
      tr.copy({ ci: 0, source: 'base', from: f0, to: f1, cursor: fc });
      const ids = Object.keys(tr.clipboard().channels).filter(id => X.control(id).type !== 'enum');
      const solo = tr.add({ ci: 1, mode: 'additive', targets: ['head.rot'], activate: false }).id;
      tr.update(solo, { solo: true });
      const b2 = t.series(1, ids);
      t.toasts.length = 0;
      const ov = tr.overlay({ ci: 1, cursor: tc, weight: w, quiet: false });
      const a2 = t.series(1, ids);
      let inside = 0;
      for (const id of ids) for (let F = tc0; F <= tc1; F++) inside = Math.max(inside, t.vd(a2[id][F], t.add(b2[id][F], t.mul(t.sub(t.base(0, id, F - tc0 + f0), t.base(0, id, fc)), w))));
      out.overlay = { ok: ov.ok, soloed: ov.soloed, acting: tr.list(1).find(x => x.id === ov.id).acting, inside, toast: /soloed as well/.test(t.toasts.at(-1) || '') };
      const ps = tr.pasteTrack({ ci: 1, cursor: tc }), cs = tr.clone({ ci: 0, source: 'base', from: f0, to: f1, cursor: fc }, { ci: 1, cursor: tc }), ns = tr.add({ ci: 1, mode: 'override', targets: ['hand_l.pos'] });
      out.others = [ps, cs, ns].map(x => x.ok && x.soloed && tr.list(1).find(y => y.id === x.id).acting).join();
      // merge into a muted track, and into a pasted track outside its span: the toast says the keys do not play
      await t.fresh(knee);
      tr.copy({ ci: 0, source: 'base', from: f0, to: f1, cursor: fc });
      const mt = tr.add({ ci: 1, mode: 'override', targets: [] }).id;
      tr.update(mt, { mute: true });
      t.toasts.length = 0;
      const mm = tr.merge({ ci: 1, cursor: tc, layer: mt, quiet: false });
      out.mutedMerge = { ok: mm.ok, idle: mm.idle, keys: mm.keys, toast: t.toasts.at(-1) || '' };
      const gated = tr.pasteTrack({ ci: 1, cursor: 40 }).id;                 // span 36-52
      t.toasts.length = 0;
      const gm = tr.merge({ ci: 1, cursor: tc, layer: gated, quiet: false });  // frames 26-42
      out.gatedMerge = { ok: gm.ok, idle: gm.idle, toast: t.toasts.at(-1) || '' };
      return out;
    }, knee);
    ok('paste of additive offsets makes an additive track that adds them', r.paste.ok && r.paste.mode === 'additive' && r.paste.err < 1e-9 && /additive because the clipboard holds the offsets/.test(r.paste.toast),
      `error ${exp(r.paste.err)}; toast "${r.paste.toast}"`);
    ok('paste of offsets as an override track, and merge of offsets into the base, warn that the values are offsets',
      r.forced.ok && /^warn: .*offsets/.test(r.forced.toast) && r.merge.ok && r.merge.mismatch === 'offsets-into-absolute' && /^warn: .*offsets, not poses/.test(r.merge.toast), `${r.forced.toast} | ${r.merge.toast}`);
    ok('with a soloed track, a new overlay track joins the solo and plays (and says so)', r.overlay.ok && r.overlay.soloed && r.overlay.acting && r.overlay.inside < 1e-6 && r.overlay.toast, `largest error ${exp(r.overlay.inside)}`);
    ok('with a soloed track, Paste as new track, Clone and a new track join the solo', r.others === 'true,true,true', r.others);
    ok('merge into a muted track, or outside the span of a pasted track, warns that the keys do not play',
      r.mutedMerge.ok && /^warn: .*it is muted/.test(r.mutedMerge.toast) && r.gatedMerge.ok && r.gatedMerge.idle > 0 && /^warn: .*weight curve .* is 0/.test(r.gatedMerge.toast),
      `${r.mutedMerge.toast} | ${r.gatedMerge.toast}`);
  });

  // ---- the TRACKS lane of the timeline (real mouse events) ---------------------------------------------------------------------
  await section('timeline lane', async () => {
    const setup = await p.call(async knee => {
      const { T, t, tr, e } = window.__t, tl = e.tl;
      await t.fresh(knee);
      document.querySelector('[data-tab="tracks"]').click();
      const id = tr.add({ ci: 0, mode: 'override', name: 'Reach', targets: ['hand_r.pos', 'torso.rot'] }).id;
      const track = T.project.tracks.find(x => x.id === id);
      track.channels['hand_r.pos'] = { keys: [10, 20, 30].map(f => ({ f, v: [f, 0, 0] })) };
      track.channels['torso.rot'] = { keys: [20, 40].map(f => ({ f, v: [0, f, 0] })) };
      t.commit();
      tr.setActive(0, null);
      tl.collapsed.add(T.project.chars[1].id);
      // fit the clip to the width and show the rows of the tracks
      tl.draw();
      const rowIndex = tl.rows.findIndex(r => r.lane && r.lane.id === 'tracks' && r.track === id), headIndex = tl.rows.findIndex(r => r.lane && r.lane.id === 'tracks' && r.kind === 'head' && r.ci === 0);
      tl.vscroll = Math.max(0, headIndex * MotionEditor.internals.Hi - 10); tl.draw();
      const rect = tl.cv.getBoundingClientRect(), y = i => rect.top + tl.rowY(i) + MotionEditor.internals.Hi / 2, x = f => rect.left + tl.x(f);
      return { id, rowY: y(rowIndex), headY: y(headIndex), x: Object.fromEntries([2, 10, 12, 17, 20, 23, 28, 30, 33, 36, 40].map(f => [f, x(f)])), left: rect.left, labelX: rect.left + 60, ppf: tl.ppf,
        rows: tl.rows.filter(r => r.lane && r.lane.id === 'tracks').map(r => r.label).join() };
    }, knee);
    const S = () => p.call(() => { const { tr, T } = window.__t; return { keys: tr.keys.selected().map(k => k.f).join(), base: T.selKeys.length, sel: tr.selection(), active: tr.active(0), hist: T.hIndex, frames: T.project.tracks[0] ? [...new Set(Object.entries(T.project.tracks[0].channels).filter(([id]) => id !== 'track.weight').flatMap(([, c]) => c.keys.map(k => k.f)))].sort((a, b) => a - b).join() : '' }; });
    await click(p, setup.x[20], setup.rowY);
    const one = await S();
    await click(p, setup.x[30], setup.rowY, 8);
    const two = await S();
    await drag(p, setup.x[20], setup.rowY, setup.x[23], setup.rowY);
    const moved = await S();
    ok('lane rows per wrestler: TRACKS header and one row per track', setup.rows === 'TRACKS,Reach', setup.rows);
    ok('click and Shift+click select track keys (not the base key selection)', one.keys === '20' && two.keys === '20,30' && one.base === 0 && two.base === 0, `${one.keys} | ${two.keys}`);
    ok('drag moves the selected track keys (one step)', moved.frames === '10,23,33,40' && moved.keys === '23,33' && moved.hist === two.hist + 1, `frames ${moved.frames}`);
    await drag(p, setup.x[2], setup.rowY - 6, setup.x[36], setup.rowY + 6);
    const boxed = await S();
    ok('box selection on the lane', boxed.keys === '10,23,33', boxed.keys);
    await drag(p, setup.x[12], setup.headY, setup.x[28], setup.headY, 1);
    const ranged = await S();
    await click(p, setup.x[17], setup.headY, 1);
    const cursor = await S();
    ok('Alt+drag selects a range of the layer; Alt+click sets the selection cursor', ranged.sel.from === 12 && ranged.sel.to === 28 && ranged.sel.source === 'base' && ranged.sel.char === 'A' && cursor.sel.cursor === 17,
      `range ${ranged.sel.from}-${ranged.sel.to} of ${ranged.sel.source}, cursor ${cursor.sel.cursor}`);
    // keyboard on the focused lane
    const keys = await p.call(KEY => {
      const { T, t, tr, e } = window.__t, cv = e.tl.cv, out = {};
      out.focus = document.activeElement === cv;
      localStorage.removeItem(KEY);
      t.key('c', { ctrlKey: true, code: 'KeyC' }, cv);
      const clip = tr.clipboard();
      out.copy = !!clip && clip.from === 12 && clip.to === 28 && clip.cursor === 17;
      // typing in a text field never reaches the lane
      const input = document.body.appendChild(document.createElement('input'));
      const n0 = T.project.tracks.length;
      t.key('v', { altKey: true, code: 'KeyV' }, input);
      t.key('Delete', {}, input);
      out.guard = T.project.tracks.length === n0 && tr.keys.selected().length === 3;
      input.remove();
      t.key('Delete', {}, cv);
      out.deleteKeys = (tr.keys.selected().length === 0 && !T.project.tracks[0].channels['hand_r.pos'] ? 'hand_r.pos gone, torso.rot ' : '') + T.project.tracks[0].channels['torso.rot'].keys.map(k => k.f).join();
      window.__goto(30);
      t.key('V', { altKey: true, shiftKey: true, code: 'KeyV' }, cv);
      out.pasteTrack = T.project.tracks.length === n0 + 1 && T.project.tracks.at(-1).mode === 'override';
      t.key('v', { altKey: true, code: 'KeyV' }, cv);
      out.overlay = T.project.tracks.length === n0 + 2 && T.project.tracks.at(-1).mode === 'additive';
      const h = T.hIndex;
      t.key('V', { ctrlKey: true, shiftKey: true, code: 'KeyV' }, cv);
      out.merge = T.hIndex === h + 1;
      t.key('x', { ctrlKey: true, code: 'KeyX' }, cv);
      out.cut = T.hIndex === h + 2 && !T.project.chars[0].channels['hand_r.pos'].keys.some(k => k.f >= 12 && k.f <= 28);
      out.baseSel = T.selKeys.length;
      return out;
    }, CLIP_KEY);
    ok('Ctrl+C on the focused lane copies the range', keys.focus && keys.copy);
    ok('shortcuts ignore text fields', keys.guard);
    ok('Delete removes the selected track keys', keys.deleteKeys === 'hand_r.pos gone, torso.rot 40', keys.deleteKeys);
    ok('Alt+Shift+V pastes a new track, Alt+V overlays, Ctrl+Shift+V merges, Ctrl+X cuts', keys.pasteTrack && keys.overlay && keys.merge && keys.cut && keys.baseSel === 0,
      `${keys.pasteTrack}, ${keys.overlay}, ${keys.merge}, ${keys.cut}`);
    // label: click selects the active layer, the M badge mutes, + adds a track
    const lab = await p.call(() => {
      const { tr, e, T } = window.__t, tl = e.tl, rect = tl.cv.getBoundingClientRect();
      const idx = tl.rows.findIndex(r => r.lane && r.lane.id === 'tracks' && r.kind === 'track' && r.ci === 0), head = tl.rows.findIndex(r => r.lane && r.lane.id === 'tracks' && r.kind === 'head' && r.ci === 0);
      tl.vscroll = Math.max(0, head * MotionEditor.internals.Hi - 10); tl.draw();
      const y = i => rect.top + tl.rowY(i) + MotionEditor.internals.Hi / 2;
      return { y: y(tl.rows.findIndex(r => r.lane && r.lane.id === 'tracks' && r.kind === 'track' && r.ci === 0)), head: y(tl.rows.findIndex(r => r.lane && r.lane.id === 'tracks' && r.kind === 'head' && r.ci === 0)), left: rect.left, id: tl.rows[idx].track, n: T.project.tracks.length };
    });
    await click(p, lab.left + 70, lab.y);
    await click(p, lab.left + 158 + 7, lab.y);
    await click(p, lab.left + 194, lab.head);            // the + button at the right end of the TRACKS label
    const after = await p.call(id => ({ active: window.__t.tr.active(0), mute: window.__t.T.project.tracks.find(x => x.id === id).mute, n: window.__t.T.project.tracks.length }), lab.id);
    ok('lane label: click makes the track the active layer, M mutes, + adds a track', after.active !== null && after.mute === true && after.n === lab.n + 1, JSON.stringify(after));
  });

  // ---- the lane: dragging a pasted track (real mouse events) ------------------------------------------------------------------------
  await section('lane: drag a pasted track', async () => {
    const setup = await p.call(async knee => {
      const { T, t, tr, e } = window.__t, tl = e.tl;
      await t.fresh(knee);
      document.querySelector('[data-tab="tracks"]').click();
      tr.copy({ ci: 0, source: 'base', from: 10, to: 26, cursor: 10 });
      const id = tr.pasteTrack({ ci: 0, cursor: 20 }).id;
      window.__t.pasted = t.series(0, Object.keys(tr.clipboard().channels));
      tl.collapsed.add(T.project.chars[1].id);
      tl.draw();
      const row = tl.rows.findIndex(r => r.lane && r.lane.id === 'tracks' && r.track === id);
      tl.vscroll = Math.max(0, row * MotionEditor.internals.Hi - 40); tl.draw();
      const rect = tl.cv.getBoundingClientRect();
      tr.keys.select([20, 24, 28, 36].map(f => ({ track: id, f })));
      return { id, y: rect.top + tl.rowY(tl.rows.findIndex(r => r.lane && r.lane.id === 'tracks' && r.track === id)) + MotionEditor.internals.Hi / 2, x: Object.fromEntries([24, 34, 48].map(f => [f, rect.left + tl.x(f)])) };
    }, knee);
    const state = () => p.call(id => {
      const { T, t, tr, X } = window.__t, track = T.project.tracks.find(x => x.id === id), ids = Object.keys(window.__t.pasted);
      const now = t.series(0, ids), shift = track.channels['track.weight'].keys[0].f + 1 - 20;
      let err = 0;
      for (const c of ids) for (let F = 20; F <= 36; F++) err = Math.max(err, t.vd(now[c][F + shift], window.__t.pasted[c][F]));
      return { keys: tr.keys.selected().map(k => k.f).join(), gate: track.channels['track.weight'].keys.map(k => k.f).join(), shift, err };
    }, setup.id);
    await drag(p, setup.x[24], setup.y, setup.x[34], setup.y);
    const a = await state();
    ok('drag of the selected diamonds of a pasted track moves the whole track (span and motion)', a.keys === '30,34,38,46' && a.gate === '29,30,46,47' && a.err === 0, `keys ${a.keys}; gate ${a.gate}; largest error ${exp(a.err)}`);
    await drag(p, setup.x[34], setup.y, setup.x[48] + 40, setup.y);
    const b2 = await state();
    ok('a drag past the end of the clip stops the track at the end', b2.keys === '32,36,40,48' && b2.gate === '31,32,48,49' && b2.err === 0, `keys ${b2.keys}; gate ${b2.gate}`);
  });

  // ---- integration review: the keyboard of the Tracks tab and the lanes (real input) -------------------------------
  await section('keyboard: Delete, copies and pastes, auto-repeat', async () => {
    const KEYS = 'motion-editor.clipboard.v1';
    const fresh = () => p.call(async (knee, KEYS) => {
      const { t } = window.__t;
      await t.fresh(knee);
      localStorage.removeItem(KEYS);
      document.querySelector('[data-tab="animate"]').click();
      document.querySelector('[data-tab="tracks"]').click();
      await new Promise(r => setTimeout(r, 40));
      return true;
    }, knee, KEYS);
    const blur = () => p.call(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    const plus = (list, f) => [...new Set([...list.split(',').map(Number), f])].sort((a, b) => a - b).join();
    const vd = (a, b) => (Array.isArray(a) ? Math.max(...a.map((x, i) => Math.abs(x - b[i]))) : Math.abs(a - b));

    // Delete after a click on a notify, while a pose range is selected in the Tracks tab
    await fresh();
    const d0 = await p.call(() => {
      const { t, tr, api } = window.__t;
      api.addNotify({ f: 30, name: 'Hit' });
      tr.select({ ci: 0, source: 'base', from: 4, to: 18, cursor: 4 });
      return { pt: t.at(r => r.lane && r.lane.id === 'notifies', 30), keys: t.keyCount(0), n: api.notifies().length };
    });
    await click(p, d0.pt.x, d0.pt.y);
    await press(p, 'Delete');
    const d1 = await p.call(() => { const { t, api } = window.__t; return { keys: t.keyCount(0), n: api.notifies().length }; });
    ok('Tracks tab: Delete after a click on a notify deletes the notify, not the selected pose range', d0.n === 1 && d1.n === 0 && d1.keys === d0.keys,
      `notifies ${d0.n} -> ${d1.n}; keys of A ${d0.keys} -> ${d1.keys}`);

    // Ctrl+Shift+V pastes the newest copy: Ctrl+Shift+C (key clipboard) after a pose range copy
    await fresh();
    const v0 = await p.call(async () => {
      const { T, t, tr, e, core } = window.__t;
      tr.copy({ ci: 0, source: 'base', from: 4, to: 18, cursor: 4 });
      await new Promise(r => setTimeout(r, 5));
      core.Gt(10); e.ext.copyFrame(true);
      T.sel = { ci: 1, control: 'pelvis' }; core.Gt(40);
      return { a: t.keyFrames(0).join(), b: t.keyFrames(1).join() };
    });
    await blur();
    await press(p, 'v', 2 | 8);
    const v1 = await p.call(() => { const { t } = window.__t; return { a: t.keyFrames(0).join(), b: t.keyFrames(1).join() }; });
    ok('Ctrl+Shift+V pastes the newest copy (the frame of Ctrl+Shift+C onto the selected wrestler, not the older pose range)', v1.b === plus(v0.b, 40) && v1.a === v0.a,
      `keyed frames of B ${v1.b}`);

    // Ctrl+C on a TRACKS row, then Ctrl+V on it: the pose copy is pasted (merge), not an older key copy
    await fresh();
    const c0 = await p.call(async () => {
      const { t, tr, e, core } = window.__t;
      core.Kn(0, 'pelvis');                                  // the merge goes to the selected wrestler
      core.Gt(10); e.ext.copyFrame(true);
      await new Promise(r => setTimeout(r, 5));
      tr.select({ ci: 0, source: 'base', from: 20, to: 30, cursor: 20 });
      return t.at(r => r.lane && r.lane.id === 'tracks' && r.kind === 'head' && r.ci === 0, 24);
    });
    await click(p, c0.x, c0.y, 1);
    await press(p, 'c', 2);
    const c1 = await p.call(KEYS => {
      const { t, tr, core } = window.__t, clip = tr.clipboard(), keys = JSON.parse(localStorage.getItem(KEYS)).keys;
      core.Gt(36);
      return { pose: !!clip && clip.at > keys.at, a: t.keyFrames(0).join(), b: t.keyFrames(1).join() };
    }, KEYS);
    await press(p, 'v', 2);
    const c2 = await p.call(() => { const { t } = window.__t; return { a: t.keyFrames(0).join(), b: t.keyFrames(1).join() }; });
    ok('Ctrl+V on a TRACKS row after Ctrl+C there merges the pose copy (not the older key copy)', c1.pose && c2.a !== c1.a && c2.a !== plus(c1.a, 36) && c2.b === c1.b,
      `pose copy newest ${c1.pose}; keyed frames of A ${c2.a}; B unchanged ${c2.b === c1.b}`);

    // Ctrl+C / Ctrl+V of base keys while an override track is the active layer
    await fresh();
    const k0 = await p.call(() => {
      const { T, t, tr } = window.__t;
      const id = tr.add({ ci: 0, mode: 'override', targets: ['pelvis.pos'], name: 'Hold', quiet: true }).id;
      T.project.tracks.find(x => x.id === id).channels['pelvis.pos'] = { keys: [{ f: 0, v: [0, 90, 0] }] }; t.commit();
      tr.setActive(0, id);
      document.querySelector('[data-tab="pose"]').click();
      T.selKeys = [{ ci: 0, g: 'pelvis', f: 26 }];
      return { id, v26: T.project.chars[0].channels['pelvis.pos'].keys.find(k => k.f === 26).v };
    });
    await blur();
    await press(p, 'c', 2);
    await p.call(() => { const { T, core } = window.__t; T.selKeys = []; core.Gt(40); });
    await press(p, 'v', 2);
    const k1 = await p.call(id => {
      const { T, X } = window.__t, tk = T.project.tracks.find(x => x.id === id);
      return { track40: tk.channels['pelvis.pos'].keys.some(k => k.f === 40), base40: T.project.chars[0].channels['pelvis.pos'].keys.some(k => k.f === 40), comp40: X.compositeAt(0, 'pelvis.pos', 40) };
    }, k0.id);
    ok('Ctrl+V of base keys keys the active track, and the pasted value shows', k1.track40 && !k1.base40 && vd(k1.comp40, k0.v26) < 1e-6,
      `key in the track ${k1.track40}, in the base ${k1.base40}; composite on 40 off by ${exp(vd(k1.comp40, k0.v26))}`);

    // Ctrl+C on the lane with selected track keys and no range
    await fresh();
    const s0 = await p.call(() => {
      const { T, t, tr } = window.__t;
      const id = tr.add({ ci: 0, mode: 'override', name: 'Reach', targets: ['hand_r.pos'], quiet: true }).id;
      T.project.tracks.find(x => x.id === id).channels['hand_r.pos'] = { keys: [10, 20, 30].map(f => ({ f, v: [f, 0, 0] })) }; t.commit();
      tr.setActive(0, null);
      const pred = r => r.lane && r.lane.id === 'tracks' && r.track === id;
      return { id, a: t.at(pred, 20), b: t.at(pred, 30) };
    });
    await click(p, s0.a.x, s0.a.y);
    await click(p, s0.b.x, s0.b.y, 8);
    await press(p, 'c', 2);
    const s1 = await p.call(() => { const { tr } = window.__t, c = tr.clipboard(); return { keys: tr.keys.selected().map(k => k.f).join(), clip: c ? `${c.from}-${c.to}` : null }; });
    ok('Ctrl+C on the lane with selected track keys (no range) copies the frames of the keys', s1.keys === '20,30' && s1.clip === '20-30', `keys ${s1.keys}; clipboard ${s1.clip}`);

    // a held key: Alt+V (overlay) makes one track per press, none per auto-repeat
    const r0 = await p.call(() => { const { T, tr } = window.__t; tr.copy({ ci: 0, source: 'base', from: 10, to: 20, cursor: 10 }); return T.project.tracks.length; });
    await press(p, 'v', 1, true);
    const r1 = await p.call(() => window.__t.T.project.tracks.length);
    await press(p, 'v', 1);
    const r2 = await p.call(() => window.__t.T.project.tracks.length);
    ok('a held key does not repeat a command: Alt+V adds no track on auto-repeat, one on a press', r1 === r0 && r2 === r0 + 1, `tracks ${r0} -> ${r1} (auto-repeat) -> ${r2} (press)`);
  });

  await section('lanes: one selection at a time, Escape cancels every drag', async () => {
    const s = await p.call(async knee => {
      const { T, t, tr, api } = window.__t;
      await t.fresh(knee);
      document.querySelector('[data-tab="tracks"]').click();
      await new Promise(r => setTimeout(r, 40));
      const id = tr.add({ ci: 0, mode: 'override', name: 'Reach', targets: ['hand_r.pos'], quiet: true }).id;
      T.project.tracks.find(x => x.id === id).channels['hand_r.pos'] = { keys: [10, 20, 30].map(f => ({ f, v: [f, 0, 0] })) }; t.commit();
      tr.setActive(0, null);
      api.addNotify({ f: 36, name: 'Hit' });
      return { id };
    }, knee);
    const pt = (kind, f) => p.call((kind, f, id) => {
      const preds = { track: r => r.lane && r.lane.id === 'tracks' && r.track === id, notify: r => r.lane && r.lane.id === 'notifies', base: r => !r.lane && r.ci === 0 && r.g === 'pelvis' };
      return window.__t.t.at(preds[kind], f);
    }, kind, f, s.id);
    const state = () => p.call(() => { const { T, tr } = window.__t; return `track ${tr.keys.selected().map(k => k.f).join() || '-'}, base ${T.selKeys.map(k => k.f).join() || '-'}, notify ${window.EXT12.notifies.selected ? 'yes' : '-'}`; });
    const seq = [];
    for (const [kind, f] of [['track', 20], ['base', 26], ['notify', 36], ['track', 20]]) { const q = await pt(kind, f); await click(p, q.x, q.y); seq.push(await state()); }
    ok('a selection on one lane (or the base rows) drops the selections of the others', seq.join(' | ') === 'track 20, base -, notify - | track -, base 26, notify - | track -, base -, notify yes | track 20, base -, notify -', seq.join(' | '));
    const snap = () => p.call(() => { const { T } = window.__t; return JSON.stringify(T.project) + '#' + T.hIndex; });
    const out = [];
    for (const [kind, f0, f1] of [['notify', 36, 42], ['track', 20, 25], ['base', 26, 31]]) {
      const before = await snap(), a = await pt(kind, f0), b = await pt(kind, f1);
      await mouse(p, 'mouseMoved', a.x, a.y); await mouse(p, 'mousePressed', a.x, a.y);
      for (let i = 1; i <= 5; i++) await mouse(p, 'mouseMoved', a.x + (b.x - a.x) * i / 5, a.y, { held: true });
      await press(p, 'Escape');
      await mouse(p, 'mouseReleased', b.x, b.y);
      await sleep(80);
      out.push(`${kind} ${(await snap()) === before ? 'unchanged' : 'moved'}`);
    }
    ok('Escape during a drag cancels it on the notify rows, the TRACKS rows and the base rows', out.join() === 'notify unchanged,track unchanged,base unchanged', out.join(', '));
  });

  // ---- integration review: layers ------------------------------------------------------------------------------------
  await section('layers: gizmo, pruned selection, active track, Curves tab, weight slider, rows in view', async () => {
    const g = await p.call(async knee => {
      const { T, t, tr, core, e } = window.__t, vp = e.vp, out = {};
      const waitPose = async f => { for (let i = 0; i < 200; i++) { await new Promise(r => setTimeout(r, 30)); if (T.pose && !T.solver.busy && Math.abs((T.pose.frame ?? -1) - f) < 1e-9) return true; } return false; };
      const run = async (control, id, keys, deg) => {
        await t.fresh(knee);
        const tid = tr.add({ ci: 0, mode: 'override', targets: [id], name: 'Turn', quiet: true }).id;
        const track = T.project.tracks.find(x => x.id === tid);
        track.weight = 0.5; track.channels[id] = { keys }; t.commit();
        tr.setActive(0, tid);
        T.sel = { ci: 0, control }; vp.setGizmoMode('rotate');
        core.Gt(20); core.Ro('full'); await waitPose(20); vp.placeProxy();
        const L0 = tr.layerValue(0, tid, id, 20);
        vp.dragStart();
        if (deg) vp.proxy.quaternion.premultiply(vp.proxy.quaternion.clone().setFromAxisAngle(vp.proxy.position.clone().set(0, 1, 0), deg * Math.PI / 180));
        vp.proxy.updateMatrixWorld(); vp.dragMove(); vp.dragEnd();
        return t.vd(tr.layerValue(0, tid, id, 20), L0);
      };
      out.head = await run('head', 'head.rot', [{ f: 10, v: [0, 25, 0] }, { f: 30, v: [0, -25, 0] }], 0);
      out.wrist = await run('hand_r', 'hand_r.wrist', [{ f: 10, v: [20, 0, 10] }, { f: 30, v: [-20, 0, 0] }], 0);
      out.turn = await run('head', 'head.rot', [{ f: 10, v: [0, 25, 0] }, { f: 30, v: [0, -25, 0] }], 10);
      return out;
    }, knee);
    ok('rotate gizmo on an override track at weight 0.5: a drag without a turn keeps the layer value (head, wrist)', g.head < 1e-6 && g.wrist < 1e-6 && g.turn > 5,
      `change head ${exp(g.head)}, wrist ${exp(g.wrist)}; a turn of 10° changes it by ${g.turn.toFixed(2)}`);

    // A pose selection on a track that goes away by Undo is dropped, never moved to the base.
    const pr = await p.call(async knee => {
      const { T, t, tr, api } = window.__t;
      await t.fresh(knee);
      document.querySelector('[data-tab="tracks"]').click();
      tr.select({ ci: 0, source: 'base', from: 4, to: 14, cursor: 4 });
      const c = tr.clone({}, { cursor: 30 });
      tr.select({ source: c.id, from: 30, to: 40, cursor: 30 });
      api.undo();
      const sel = tr.selection();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      return { src: sel.source, from: sel.from, keys: t.keyCount(0) };
    }, knee);
    await press(p, 'Delete');
    const prKeys = await p.call(() => window.__t.t.keyCount(0));
    ok('Undo of a track that holds the pose selection drops the selection; Delete then keeps the base keys', pr.from === null && prKeys === pr.keys,
      `selection ${pr.src} ${pr.from}; keys of A ${pr.keys} -> ${prKeys}`);

    // The active track comes back with Undo; the Curves tab warns that it edits the base.
    const ac = await p.call(async knee => {
      const { t, tr, api } = window.__t;
      await t.fresh(knee);
      const id = tr.add({ ci: 0, mode: 'override', targets: ['hand_r.pos'], name: 'Reach', quiet: true }).id;
      tr.setActive(0, id);
      tr.remove(id);
      const gone = tr.active(0);
      api.undo();
      const back = tr.active(0) === id;
      t.toasts.length = 0;
      document.querySelector('[data-tab="curves"]').click();
      const note = t.toasts.some(x => /^warn: The Curves tab shows and edits the base layer/.test(x));
      document.querySelector('[data-tab="tracks"]').click();
      return { gone, back, note };
    }, knee);
    ok('the active track is active again when Undo brings it back', ac.gone === null && ac.back, `after delete ${ac.gone}, after undo ${ac.back}`);
    ok('the Curves tab says that it edits the base layer when a track is active', ac.note);

    // The weight slider: a preview of the frame on screen while it moves, one compile when it is let go.
    const w0 = await p.call(async knee => {
      const { T, X, t, tr } = window.__t;
      await t.fresh(knee);
      const id = tr.add({ ci: 0, mode: 'override', name: 'Reach', targets: ['hand_r.pos'], quiet: true }).id;
      T.project.tracks.find(x => x.id === id).channels['hand_r.pos'] = { keys: [10, 20, 30].map(f => ({ f, v: [f, 0, 0] })) }; t.commit();
      document.querySelector('[data-tab="animate"]').click();
      document.querySelector('[data-tab="tracks"]').click();
      window.__t.core.Gt(20);
      await new Promise(r => setTimeout(r, 150));
      const sl = document.querySelector('.p-tracks .trk-list .slider');
      sl.scrollIntoView({ block: 'center' });
      await new Promise(r => setTimeout(r, 50));
      const r = sl.getBoundingClientRect();
      window.__t.compiles = 0;
      window.__t.offCompile = X.on('compile', () => window.__t.compiles++);
      return { x0: r.left + 6 + (r.width - 12) * T.project.tracks[0].weight, x1: r.left + 6 + (r.width - 12) * 0.3, y: r.top + r.height / 2, h: T.hIndex };
    }, knee);
    await mouse(p, 'mouseMoved', w0.x0, w0.y); await mouse(p, 'mousePressed', w0.x0, w0.y);
    for (let i = 1; i <= 8; i++) await mouse(p, 'mouseMoved', w0.x0 + (w0.x1 - w0.x0) * i / 8, w0.y, { held: true });
    await sleep(80);
    const w1 = await p.call(() => { const { T } = window.__t; return { compiles: window.__t.compiles, live: T.live.filter(o => o.trackWeight).length, h: T.hIndex }; });
    await mouse(p, 'mouseReleased', w0.x1, w0.y);
    await sleep(150);
    const w2 = await p.call(() => { const { T } = window.__t; window.__t.offCompile(); return { compiles: window.__t.compiles, live: T.live.filter(o => o.trackWeight).length, h: T.hIndex, weight: T.project.tracks[0].weight }; });
    ok('dragging the weight slider previews the frame without compiling; the release commits once', w1.compiles === 0 && w1.live > 0 && w1.h === w0.h && w2.compiles === 1 && w2.live === 0 && w2.h === w0.h + 1 && Math.abs(w2.weight - 0.3) < 0.02,
      `compiles during the drag ${w1.compiles} (live overrides ${w1.live}), after the release ${w2.compiles}; history +${w2.h - w0.h}; weight ${w2.weight}`);

    // Tabs 8 and 9 scroll the TRACKS and DRIVERS rows into view.
    const rv = await p.call(async knee => {
      const { t, tr, api, core, e } = window.__t, tl = e.tl, sleep = ms => new Promise(r => setTimeout(r, ms));
      await t.fresh(knee);
      tr.add({ ci: 1, mode: 'override', targets: ['hand_r.pos'], name: 'Low', quiet: true });
      if (api.drivers) api.drivers.addPreset(api.drivers.presets()[0].id, 1);
      document.querySelector('[data-tab="animate"]').click();
      tl.collapsed.clear();
      // true when every content row of the lane (a track, a group: not a head row) is fully in view
      const shown = lane => {
        tl.draw();
        const idx = tl.rows.map((r, i) => (r.lane && r.lane.id === lane && r.kind !== 'head' ? i : -1)).filter(i => i >= 0);
        return idx.length ? idx.every(i => tl.rowY(i) >= core.dn && tl.rowY(i) + core.Hi <= tl.hh) : null;
      };
      const out = {};
      tl.vscroll = 0; out.tracksBefore = shown('tracks'); out.driversBefore = shown('drivers');
      document.querySelector('[data-tab="tracks"]').click(); await sleep(60); out.tracks = shown('tracks');
      document.querySelector('[data-tab="animate"]').click(); tl.vscroll = 0;
      document.querySelector('[data-tab="drivers"]').click(); await sleep(60); out.drivers = shown('drivers');
      document.querySelector('[data-tab="tracks"]').click();
      return out;
    }, knee);
    ok('tabs 8 and 9 scroll the TRACKS and DRIVERS rows into view', rv.tracksBefore === false && rv.tracks === true && (rv.driversBefore === null || (rv.driversBefore === false && rv.drivers === true)),
      `TRACKS ${rv.tracksBefore} -> ${rv.tracks}; DRIVERS ${rv.driversBefore} -> ${rv.drivers}`);
  });

  // ---- second tab: 60 fps, SK_Female, shared clipboard ---------------------------------------------------------------------
  await section('second tab', async () => {
    const src = await p.call(async knee => {
      const { T, t, tr, core } = window.__t;
      await t.fresh(knee);
      const f0 = 10, f1 = 26, fc = 14;
      tr.copy({ ci: 0, source: 'base', from: f0, to: f1, cursor: fc });
      const ids = Object.keys(tr.clipboard().channels);
      // the source at the times of the 60 fps frames: f0 + i / 2
      const half = Object.fromEntries(ids.map(id => [id, Array.from({ length: 2 * (f1 - f0) + 1 }, (_, i) => t.base(0, id, f0 + i / 2))]));
      const anchor = Object.fromEntries(ids.map(id => [id, t.base(0, id, fc)]));
      return { ids, half, anchor, scale: core.Dt(0).scale, at: tr.clipboard().at, kinds: Object.fromEntries(ids.map(id => [id, tr.channelKind(id)])) };
    }, knee);
    p2 = await openEditor(b);
    const r = await p2.call(async (knee, female, src) => {
      const { T, t, tr, core, e } = window.__t, out = {};
      await e.api.setProject({ ...knee, fps: 60, length: 96 });
      await e.api.loadCharacter(female);
      T.autoKey = true;
      const k = core.Dt(0).scale / src.scale;
      out.scales = [src.scale, core.Dt(0).scale];
      const clip = tr.clipboard();
      out.seen = !!clip && clip.at === src.at && clip.fps === 30;
      const want = (id, i) => (src.kinds[id] === 'position' ? src.half[id][i].map(x => x * k) : src.half[id][i]);
      for (const [label, run, target, tc, w] of [['paste', () => tr.pasteTrack({ ci: 0, cursor: 40 }), 0, 40, 1], ['overlay', () => tr.overlay({ ci: 1, cursor: 40, weight: 0.5 }), 1, 40, 0.5]]) {
        const before = t.series(target, src.ids), [res] = t.steps(run), after = t.series(target, src.ids);
        const tc0 = tc - 8, tc1 = tc0 + 32;
        let inside = 0, outside = 0;
        for (const id of src.ids) for (let F = 0; F <= T.project.length; F++) {
          if (F < tc0 || F > tc1) { outside = Math.max(outside, t.vd(after[id][F], before[id][F])); continue; }
          const i = F - tc0, s = want(id, i);
          const expect = label === 'paste' ? s : t.add(before[id][F], t.mul(t.sub(s, src.kinds[id] === 'position' ? src.anchor[id].map(x => x * k) : src.anchor[id]), w));
          inside = Math.max(inside, t.vd(after[id][F], expect));
        }
        out[label] = { ok: res.ok, span: res.span.join(), inside, outside };
      }
      // edit in a track on SK_Female
      const lay = tr.add({ ci: 0, mode: 'override', targets: ['foot_l.pos'] }).id;
      tr.setActive(0, lay); window.__goto(50);
      const v = t.add(t.comp(0, 'foot_l.pos', 50), [3, 3, 3]);
      core.Lr(0, 'foot_l.pos', v);
      out.edit = t.vd(t.comp(0, 'foot_l.pos', 50), v) < 1e-12 && T.project.tracks.find(x => x.id === lay).channels['foot_l.pos'].keys[0].f === 50;
      document.querySelector('[data-tab="tracks"]').click();
      out.panel = /another tab/.test(document.querySelector('.p-tracks').textContent);
      return out;
    }, knee, fileUrl('Characters', 'SK_Female.fbx'), src);
    ok('the clipboard of the first tab is seen by the second tab', r.seen && r.panel);
    ok('paste 30 -> 60 fps onto SK_Female: keys at twice the frames, distances scaled to the rig', r.paste.ok && r.paste.span === '32,64' && r.paste.inside < 1e-6 && r.paste.outside === 0,
      `rig scales ${r.scales.map(x => x.toFixed(4)).join(' -> ')}; span ${r.paste.span}; largest error ${exp(r.paste.inside)}`);
    ok('overlay 30 -> 60 fps onto SK_Female', r.overlay.ok && r.overlay.inside < 1e-6 && r.overlay.outside === 0, `largest error ${exp(r.overlay.inside)}`);
    ok('edit in a track on SK_Female', r.edit);
  });

  // ---- screenshots ------------------------------------------------------------------------------------------------------------
  // A page in a background tab does not render, so the second tab is closed first (its console lines stay in p2.console).
  if (p2) await p2.close();
  await p.send('Page.bringToFront');
  await section('screenshots', async () => {
    for (const [w, h] of [[1680, 1000], [1440, 900]]) {
      await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await sleep(300);
      const r = await p.call(async knee => {
        const { T, t, tr, core, e } = window.__t, tl = e.tl;
        await t.fresh(knee);
        document.querySelector('[data-tab="tracks"]').click();
        T.sel = { ci: 0, control: 'hand_r' }; core.Ze('selection');
        const reach = tr.add({ ci: 0, mode: 'override', name: 'Reach', targets: ['hand_r.pos', 'hand_r.swivel'] }).id;
        window.__goto(16); core.Lr(0, 'hand_r.pos', t.add(t.comp(0, 'hand_r.pos', 16), [0, -12, 8]));
        window.__goto(30); core.Lr(0, 'hand_r.pos', t.add(t.comp(0, 'hand_r.pos', 30), [0, -6, 4]));
        tr.keyWeight(reach, 12, 0); tr.keyWeight(reach, 18, 100);
        tr.add({ ci: 0, mode: 'additive', name: 'Lean', targets: ['pelvis.pos', 'torso.rot'] });
        window.__goto(24); core.Lr(0, 'torso.rot', t.add(t.comp(0, 'torso.rot', 24), [6, 0, 0]));
        tr.add({ ci: 1, mode: 'override', name: 'Head turn', targets: ['head.rot'] });
        tr.setActive(0, reach);
        tr.select({ ci: 0, source: reach, from: 14, to: 32, cursor: 16 });
        tr.copy();
        tr.keys.select([{ track: reach, f: 30 }]);
        window.__goto(30);
        tl.collapsed.add(T.project.chars[1].id);
        const head = tl.rows.findIndex(r => r.lane && r.lane.id === 'tracks');
        tl.draw();
        tl.vscroll = Math.max(0, (tl.rows.findIndex(r => r.lane && r.lane.id === 'tracks') - 4) * core.Hi); tl.draw();
        const body = document.querySelector('.p-tracks .insp-body');
        body.scrollTop = 0;
        return { overflow: body.scrollWidth - body.clientWidth, page: document.documentElement.scrollWidth - innerWidth, head };
      }, knee);
      await sleep(600);
      await p.screenshot(path.join(SHOTS, `tracks-${w}x${h}.png`));
      await p.call(() => { const s = document.querySelector('.p-tracks .trk-targets'); if (s) s.scrollIntoView(); });
      await sleep(200);
      await p.screenshot(path.join(SHOTS, `tracks-${w}x${h}-targets.png`));
      await p.call(() => { const s = [...document.querySelectorAll('.p-tracks .sec')].at(-1); if (s) s.scrollIntoView(); });
      await sleep(200);
      await p.screenshot(path.join(SHOTS, `tracks-${w}x${h}-paste.png`));
      await p.call(() => document.querySelector('[data-tab="animate"]').click());
      await sleep(300);
      await p.screenshot(path.join(SHOTS, `tracks-${w}x${h}-animate.png`));
      ok(`layout at ${w}x${h}: no horizontal overflow of the panel or the page`, r.overflow <= 0 && r.page <= 0, `panel ${r.overflow}px, page ${r.page}px; screenshots in ${SHOTS}`);
    }
    await p.send('Emulation.setDeviceMetricsOverride', { width: 1680, height: 1000, deviceScaleFactor: 1, mobile: false });
  });

  // ---- console ------------------------------------------------------------------------------------------------------------------
  const expected = /FBXLoader/;
  const lines = [...p.console, ...(p2 ? p2.console : [])].filter(l => /^\[(error|exception|warning)\]/.test(l) && !expected.test(l));
  ok('no unexpected errors on the console', lines.length === 0, lines.slice(0, 5).join(' || '));
} catch (err) {
  failed++;
  console.error('ERROR', err.message);
} finally {
  await b.close();
}
console.log(failed ? `${failed} check${failed === 1 ? '' : 's'} failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
