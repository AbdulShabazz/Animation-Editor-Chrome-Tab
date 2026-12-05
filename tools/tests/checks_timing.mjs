// Headless checks of clip timing: frame rate, frames and duration (editor/ext/timing.js):
//   node tools/tests/checks_timing.mjs
//
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9705)
//   MOTION_WORK      folder for the browser profile, the exported files, the logs of the mocked Unreal
//                    runs and the screenshots (default <repository>/_work); files go to <MOTION_WORK>/timing
//   PYTHON           Python 3 interpreter for the sidecar and Unreal script checks (default python3)
//
// Prints one PASS or FAIL line per check; the exit code is 1 when a check fails or a section stops early.
// The checks run on the built-in clip Arm Drag (60 fps, frames 0-240) with FK and IK/FK channels, a track
// with a weight curve, notifies, driver groups with frame ranges and markers added by the checks. The
// Unreal import scripts run against tools/tests/unreal_mock.py. The UI checks use real mouse and key
// events (CDP Input) and save screenshots at 1680x1000 and 1440x900.
import { Browser, WORK, ANIM, sleep } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const PORT = +(process.env.MOTION_PORT || 9705);
const PY = process.env.PYTHON || 'python3';
const OUT = path.join(WORK, 'timing');
const TESTS = path.dirname(fileURLToPath(import.meta.url));
const KT = 46186158000n;

const fileUrl = (...parts) => pathToFileURL(path.join(ANIM, ...parts)).href;
const write = (rel, data) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); return f; };
const run = (cmd, args, env = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', env: { ...process.env, ...env }, timeout: 120000 }); return { code: r.status, out: r.stdout || '', err: (r.stderr || '') + (r.error ? String(r.error) : '') }; };
const lastLine = s => s.trim().split('\n').pop();

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
// A section that throws is reported as one failed check; the following sections still run.
// MOTION_ONLY=<regular expression> runs only the sections whose names match (and start-up).
const ONLY = process.env.MOTION_ONLY ? new RegExp(process.env.MOTION_ONLY) : null;
async function section(name, fn) {
  if (ONLY && name !== 'start-up' && !ONLY.test(name)) return;
  try { await fn(); } catch (err) { failed++; console.log(`FAIL ${name}: the section stopped  ${err.message.split('\n')[0]}`); if (process.env.MOTION_STACK) console.log(err.stack); }
}

// ---- in the page ------------------------------------------------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, core = MotionEditor.internals, X = EXT12, S = e.io.store;
  const t = window.__t = { e, T, core, X, S, api: e.api, toasts: [] };
  t.t = t;
  S.on('toast', (msg, kind) => t.toasts.push(`${kind || 'info'}: ${msg}`));
  t.commit = () => S.commit('test');
  t.json = () => JSON.stringify(T.project);
  t.steps = () => { const h = e.api.history(); return { index: h.index, length: h.length, reason: h.entries[h.index] ? h.entries[h.index].reason : null }; };
  // Every key of every layer: "char0|id", "track:<id>|id", "driver:<id>|id" -> [[frame, the key without its frame]].
  t.keys = (p = T.project) => {
    const out = {}, plain = k => JSON.stringify({ ...k, f: 0 });
    const add = (layer, map) => { for (const id of Object.keys(map || {}).sort()) { const ch = map[id]; if (ch && Array.isArray(ch.keys)) out[`${layer}|${id}`] = ch.keys.map(k => [k.f, plain(k)]); } };
    p.chars.forEach((c, i) => add('char' + i, c.channels));
    (p.tracks || []).forEach(tr => add('track:' + tr.id, tr.channels));
    ((p.drivers || {}).groups || []).forEach(g => add('driver:' + g.id, g.channels));
    return out;
  };
  // Everything else that holds frames.
  t.timed = (p = T.project) => JSON.parse(JSON.stringify({
    fps: p.fps, length: p.length,
    contacts: p.contacts.map(c => ({ id: c.id, start: c.start, end: c.end, blendIn: c.blendIn || 0, blendOut: c.blendOut || 0 })),
    markers: (p.markers || []).map(m => ({ id: m.id, f: m.f, kind: m.kind, name: m.name })),
    notifies: (p.notifies || []).map(n => ({ id: n.id, f: n.f, dur: n.dur, name: n.name })),
    ranges: ((p.drivers || {}).groups || []).map(g => ({ id: g.id, frames: g.frames || null })),
    phases: e.api.phases(),
  }));
  const keys = (...fv) => ({ keys: fv.map(([f, v]) => ({ f, v })) });
  // The built-in Arm Drag with FK and IK/FK channels, a track with a weight curve, notifies (instant and
  // states), two driver groups with keys and frame ranges, markers and branch boundaries. Committed.
  t.decorate = () => {
    const p = T.project, A = p.chars[0], B = p.chars[1];
    for (const c of p.chars) for (const o of [c.channels, c.base]) for (const id of Object.keys(o)) if (X.isExtId(id)) delete o[id];
    // Collisions at 60 -> 30 fps (x0.5): 41 and 42 meet on 21 (42 is exact); 43 and 44 on 22 (43 is on a
    // branch boundary); 1 and 2 on 1 (1 is the first key of the channel); 5 and 6 on 3 (6 is exact).
    // At x0.4 (retime 240 -> 96): 5 and 6 meet on 2 (5 is exact); 52 and 53 on 21 (a tie: the later key).
    A.channels['fk.spine_02.rot'] = keys([0, [0, 0, 0]], [41, [41, 0, 0]], [42, [42, 0, 0]], [240, [240, 0, 0]]);
    A.channels['fk.upperarm_r.rot'] = keys([0, [0, 0, 0]], [43, [0, 43, 0]], [44, [0, 44, 0]], [240, [0, 240, 0]]);
    B.channels['fk.pelvis.pos'] = keys([1, [1, 0, 0]], [2, [2, 0, 0]], [100, [100, 0, 0]]);
    A.channels['fk.neck_01.rot'] = keys([0, [0, 0, 0]], [5, [5, 0, 0]], [6, [6, 0, 0]], [7, [7, 0, 0]], [240, [240, 0, 0]]);
    B.channels['fk.spine_03.rot'] = keys([0, [0, 0, 0]], [52, [52, 0, 0]], [53, [53, 0, 0]], [240, [240, 0, 0]]);
    A.channels['ikfk.arm_l'] = keys([0, 0], [60, 100], [240, 0]);
    A.base['ikfk.arm_l'] = 40;
    p.tracks = [{ id: 'tA', name: 'Reach', char: A.id, enabled: true, mute: false, solo: false, locked: false, mode: 'override', weight: 0.5,
      targets: ['hand_r.pos'], color: '#38bdf8',
      channels: { 'hand_r.pos': keys([10, [10, 100, 20]], [30, [12, 90, 25]]), 'track.weight': keys([10, 100], [41, 60], [42, 50], [200, 0]) } }];
    const n = (id, f, dur, name) => ({ id, f, dur, name, track: 'Notifies', class: '', payload: {}, color: '#f59e0b' });
    p.notifies = [n('n1', 31, 0, 'Impact'), n('n2', 20, 8, 'Window'), n('n3', 230, 10, 'EndWindow')];
    const prim = id => ({ id, name: 'Elbow ' + id, type: 'rotator', anchor: { bone: 'hand_l', pos: [1, 2, 3] }, orient: [0, 10, 20], size: 20, axis: 'y', range: [-90, 90], value: 0,
      assign: [{ target: 'fk.lowerarm_l.rot', component: 1, scale: 1, offset: 0, from: 'value' }] });
    const group = (id, frames, pid, ch) => ({ id, name: 'Rig ' + id, enabled: true, char: A.id, script: '', scriptEnabled: true, trusted: false, frames, primitives: [prim(pid)], channels: { ['prim.' + pid]: ch } });
    p.drivers = { groups: [group('g1', [[0, 119]], 'p1', keys([10, 0], [30, 45], [240, 10])), group('g2', [[120, 240]], 'p2', keys([120, 0], [180, 30]))] };
    p.markers = [{ id: 'm1', f: 43, name: 'Follow-through', kind: 'branch' }, { id: 'm2', f: 60, name: 'Grip', kind: 'marker' }, { id: 'm3', f: 150, name: 'Turn', kind: 'branch' }];
    t.commit();
    return t.json();
  };
  // The centre of an element in page coordinates.
  t.at = el => { if (typeof el === 'string') el = document.querySelector(el); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height }; };
  t.panel = () => {
    const pop = X.timing.panel, q = s => pop && pop.querySelector(s);
    if (!pop) return { open: false };
    return { open: X.timing.isOpen(), fps: q('.tm-fps').value, frames: q('.tm-frames').value, duration: q('.tm-duration').value, range: q('.tm-range').textContent, snap: q('.tm-snap').textContent,
      result: q('.tm-result').textContent, resultLines: [...q('.tm-result').children].map(x => x.textContent), keepOff: q('.tm-keep').classList.contains('off'), fitOff: q('.tm-fit').classList.contains('off'),
      keep: (pop.querySelector('input[name="tm-keep"]:checked') || {}).value, fit: (pop.querySelector('input[name="tm-fit"]:checked') || {}).value,
      bad: ['.tm-fps', '.tm-frames', '.tm-duration'].filter(s => q(s).classList.contains('bad')).join(), apply: !q('.tm-apply').disabled,
      focus: document.activeElement && document.activeElement.className, selection: document.activeElement && document.activeElement.selectionStart !== undefined ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null };
  };
  t.label = text => [...X.timing.panel.querySelectorAll('label')].find(l => l.textContent === text);
  t.button = text => [...X.timing.panel.querySelectorAll('button')].find(b => b.textContent === text);
}

async function openEditor(browser, size) {
  const page = await browser.newPage(fileUrl('MotionEditor.html'), size);
  await page.waitFor('window.__editor && window.__editor.api && window.__editor.api.setTiming && window.EXT12 && window.EXT12.timing && document.querySelector(".transport .tm-btn")');
  await page.call(installHelpers);
  return page;
}

// Real input events (CDP Input) at page coordinates or at the focused element.
const mouse = (page, type, x, y) => page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 });
async function click(page, x, y) { await mouse(page, 'mouseMoved', x, y); await mouse(page, 'mousePressed', x, y); await mouse(page, 'mouseReleased', x, y); await sleep(100); }
async function clickOn(page, selectorOrFn) {
  const at = typeof selectorOrFn === 'string' ? await page.eval(`window.__t.at(${JSON.stringify(selectorOrFn)})`) : await page.call(selectorOrFn);
  if (!at) throw new Error(`nothing to click: ${selectorOrFn}`);
  await click(page, at.x, at.y);
  return at;
}
const KEYS = { Escape: [27, 'Escape'], Enter: [13, 'Enter'], Backspace: [8, 'Backspace'], ArrowUp: [38, 'ArrowUp'], ArrowDown: [40, 'ArrowDown'], End: [35, 'End'], Tab: [9, 'Tab'] };
async function press(page, key, modifiers = 0) {
  const [vk, code] = KEYS[key] || [key.toUpperCase().charCodeAt(0), 'Key' + key.toUpperCase()];
  const text = key === 'Enter' ? '\r' : undefined;
  await page.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text, unmodifiedText: text } : {}) });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers });
  await sleep(60);
}
async function type(page, text) {
  for (const ch of text) {
    const code = /[a-z]/i.test(ch) ? 'Key' + ch.toUpperCase() : /\d/.test(ch) ? 'Digit' + ch : ch === '.' ? 'Period' : ch === ' ' ? 'Space' : '';
    const vk = /[a-z]/i.test(ch) ? ch.toUpperCase().charCodeAt(0) : /\d/.test(ch) ? ch.charCodeAt(0) : ch === '.' ? 190 : ch === ' ' ? 32 : 0;
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, code, windowsVirtualKeyCode: vk, text: ch, unmodifiedText: ch });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code, windowsVirtualKeyCode: vk });
  }
  await sleep(80);
}
async function clear(page, n = 12) { await press(page, 'End'); for (let i = 0; i < n; i++) await press(page, 'Backspace'); }

// ---- checks of the data, in Node --------------------------------------------------------------------------
// Keys before and after a change by the factor m: every kept key comes from a key of the channel at
// round(f * m), the frames of a channel are distinct, the first and the last key of every channel are kept,
// and the keys dropped add up to `merged`. Returns { problems, dropped }.
function checkKeys(before, after, m) {
  const problems = [];
  let dropped = 0;
  for (const id of Object.keys(before)) {
    const a = before[id], b = after[id];
    if (!b) { problems.push(`${id}: channel lost`); continue; }
    dropped += a.length - b.length;
    for (let i = 1; i < b.length; i++) if (!(b[i][0] > b[i - 1][0])) problems.push(`${id}: frames ${b[i - 1][0]}, ${b[i][0]} not increasing`);
    for (const [f, v] of b) if (!a.some(([f0, v0]) => v0 === v && Math.round(f0 * m) === f && Math.abs(f - f0 * m) <= 0.5 + 1e-9)) problems.push(`${id}: key on ${f} has no source key`);
    const s = a.slice().sort((x, y) => x[0] - y[0]);
    for (const [f0, v0] of [s[0], s[s.length - 1]]) if (!b.some(([f, v]) => v === v0 && f === Math.round(f0 * m))) problems.push(`${id}: the key of frame ${f0} was not kept`);
  }
  for (const id of Object.keys(after)) if (!before[id]) problems.push(`${id}: new channel`);
  return { problems, dropped };
}
const frameOf = (keys, id, value) => { const k = (keys[id] || []).find(([, v]) => JSON.parse(v).v !== undefined && JSON.stringify(JSON.parse(v).v) === JSON.stringify(value)); return k ? k[0] : null; };
const framesOf = (keys, id) => (keys[id] || []).map(k => k[0]).join(',');
// The FBX key time of frame i at `fps` frames per second, rounded half up from the exact value.
const exactTicks = (i, fps) => { const d = BigInt(Math.round(fps * 1000)), num = BigInt(i) * KT * 1000n; return String((2n * num + d) / (2n * d)); };
function fbxTiming(text) {
  const g = (re, f = Number) => { const m = re.exec(text); return m ? f(m[1]) : null; };
  const curves = [...text.matchAll(/KeyTime: \*(\d+) \{\s*a: ([0-9,]*)/g)].map(m => ({ n: +m[1], times: m[2].split(',') }));
  return { mode: g(/"TimeMode", "enum", "", "",(\d+)/), rate: g(/"CustomFrameRate", "double", "Number", "",([0-9.]+)/), stop: g(/"TimeSpanStop", "KTime", "Time", "",(\d+)/, String),
    localStop: g(/"LocalStop", "KTime", "Time", "",(\d+)/, String), curves };
}
// Checks the key times of every curve against the exact values: count, monotonic, exact rounding.
function checkFbx(text, fps, frames) {
  const f = fbxTiming(text), want = Array.from({ length: frames }, (_, i) => exactTicks(i, fps)), problems = [];
  if (!f.curves.length) problems.push('no curves');
  for (const c of f.curves) {
    if (c.n !== frames || c.times.length !== frames) { problems.push(`a curve has ${c.n}/${c.times.length} keys`); break; }
    for (let i = 1; i < frames; i++) if (!(BigInt(c.times[i]) > BigInt(c.times[i - 1]))) { problems.push(`key time ${i} not increasing`); break; }
    const bad = c.times.findIndex((v, i) => v !== want[i]);
    if (bad >= 0) { problems.push(`key ${bad}: ${c.times[bad]}, exact ${want[bad]}`); break; }
  }
  if (f.stop !== want[frames - 1] || f.localStop !== want[frames - 1]) problems.push(`stop ${f.stop} / ${f.localStop}, exact ${want[frames - 1]}`);
  return { ...f, problems, curves: f.curves.length };
}

fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const b = await Browser.launch({ port: PORT });
let p = null, start = null, decorated = null;
try {
  p = await openEditor(b);

  // ---- start-up and defaults ------------------------------------------------------------------------------
  await section('start-up', async () => {
    const r = await p.call(() => {
      const { T, api, core } = window.__t, tr = document.querySelector('.transport'), btn = tr.querySelector('.tm-btn');
      return {
        ext: MotionEditor.extensions().map(x => ({ name: x.name.split(':')[0], ok: x.ok, error: x.error || '' })),
        api: ['timing', 'setTiming', 'setFps'].filter(k => typeof api[k] !== 'function'),
        timing: api.timing(), name: T.project.name, text: btn.textContent, title: btn.title,
        fpsSelect: [...tr.querySelectorAll('select')].some(s => [...s.options].some(o => / fps$/.test(o.textContent))),
        length: [...tr.querySelectorAll('.lbl')].some(l => l.textContent === 'Length'),
        builtin: core.yn.builtin.map(c => `${c.name}:${c.fps}:${c.length}`).join(),
        project: JSON.stringify(T.project),
      };
    });
    start = JSON.parse(r.project);
    const mine = r.ext.find(x => x.name === '1.2 timing');
    ok('extension "1.2 timing" started; every extension ok; api.timing, api.setTiming, api.setFps', !!mine && r.ext.every(x => x.ok) && r.api.length === 0,
      r.ext.filter(x => !x.ok || x.name === '1.2 timing').map(x => `${x.name}: ${x.ok ? 'ok' : x.error}`).join('; ') + (r.api.length ? `; missing ${r.api.join()}` : ''));
    ok('the timeline bar has the Timing control and no frame-rate select or Length field', r.text === '60 fps · 241 frames · 4.000 s▼' && !r.fpsSelect && !r.length && /^Clip timing: 60 frames per second, 241 frames \(0–240\), 4\.000 s\./.test(r.title),
      `"${r.text}"; fps select ${r.fpsSelect}; Length ${r.length}`);
    ok('default: Arm Drag at 60 fps, 241 frames (0–240), 4 s; built-in clips at 60 fps', r.name === 'Arm Drag' && JSON.stringify(r.timing) === '{"fps":60,"frames":241,"lastFrame":240,"duration":4}'
      && r.builtin === 'Arm Drag:60:240,Sprawl:60:168,Recovery:60:192', `${r.name} ${JSON.stringify(r.timing)}; ${r.builtin}`);
  });

  await section('defaults: New', async () => {
    const r = await p.call(async () => {
      const { T, api } = window.__t, confirm0 = window.confirm;
      api.setTiming({ fps: 30, keep: 'duration' });
      const before = api.timing();
      window.confirm = () => true;
      try { [...document.querySelectorAll('.topbar button')].find(x => x.textContent === 'New').click(); } finally { window.confirm = confirm0; }
      await new Promise(res => setTimeout(res, 300));
      return { before, timing: api.timing(), name: T.project.name, raw: [T.project.fps, T.project.length], text: document.querySelector('.tm-btn').textContent };
    });
    ok('a new project starts at 60 fps with 241 frames (0–240), 4 s, also after a timing change', r.name === 'Untitled' && r.before.fps === 30 && JSON.stringify(r.timing) === '{"fps":60,"frames":241,"lastFrame":240,"duration":4}'
      && r.raw.join() === '60,240' && r.text === '60 fps · 241 frames · 4.000 s▼', `${r.name}: ${JSON.stringify(r.timing)}; "${r.text}"`);
  });

  // ---- 60 -> 30 fps, keep duration -----------------------------------------------------------------------------
  const setUp = async () => { decorated = await p.call(async start => { const { api, t } = window.__t; await api.setProject(start); return t.decorate(); }, start); };
  await section('rescale: keep duration', async () => {
    await setUp();
    const r = await p.call(async () => {
      const { T, t, api } = window.__t;
      T.frame = 101; t.toasts.length = 0;
      const REASON = 'Before a timing change', mine = list => list.filter(x => x.reason === REASON && x.thisTab);
      const keys0 = t.keys(), timed0 = t.timed(), steps0 = t.steps(), json0 = t.json(), snaps0 = mine(await api.autosaves()).length;
      const res = api.setTiming({ fps: 30, keep: 'duration' });
      const out = { res, keys0, timed0, steps0, keys1: t.keys(), timed1: t.timed(), steps1: t.steps(), json1: t.json(), frame: T.frame, toast: t.toasts.join(' | '), button: document.querySelector('.tm-btn').textContent };
      // The snapshot is written in the background; the list is newest first.
      let snaps = [];
      for (let i = 0; i < 60 && snaps.length <= snaps0; i++) { await new Promise(res => setTimeout(res, 50)); snaps = mine(await api.autosaves()); }
      const snap = snaps[0];
      out.snapshot = { count: snaps.length - snaps0, reason: snap ? snap.reason : null, fps: snap ? snap.fps : null, length: snap ? snap.length : null };
      api.undo(); out.undo = t.json() === json0; out.undoSteps = t.steps();
      api.redo(); out.redo = t.json() === out.json1;
      out.json0 = json0;
      return out;
    });
    const { res } = r, ck = checkKeys(r.keys0, r.keys1, 0.5);
    ok('60 -> 30 fps keep duration: 121 frames (0–120), 4 s; one undo step "timing"', res.ok && res.fps === 30 && res.frames === 121 && res.lastFrame === 120 && res.duration === 4 && res.scale === 0.5
      && r.steps1.index === r.steps0.index + 1 && r.steps1.reason === 'timing' && r.button === '30 fps · 121 frames · 4.000 s▼', `${JSON.stringify({ fps: res.fps, frames: res.frames, duration: res.duration, merged: res.merged })}; step ${r.steps1.reason}`);
    ok('every key of base, FK, IK/FK, track (weight curve included) and driver channels is on round(f x 0.5); first and last keys kept', ck.problems.length === 0 && ck.dropped === res.merged,
      ck.problems.slice(0, 3).join('; ') || `${Object.keys(r.keys0).length} channels, ${ck.dropped} merged`);
    const k = r.keys1;
    ok('collision rule: one key per frame; the first/last key, then a branch boundary key, then the nearest key wins', res.merged === 5
      && framesOf(k, 'char0|fk.spine_02.rot') === '0,21,120' && frameOf(k, 'char0|fk.spine_02.rot', [42, 0, 0]) === 21
      && framesOf(k, 'char0|fk.upperarm_r.rot') === '0,22,120' && frameOf(k, 'char0|fk.upperarm_r.rot', [0, 43, 0]) === 22
      && framesOf(k, 'char1|fk.pelvis.pos') === '1,50' && frameOf(k, 'char1|fk.pelvis.pos', [1, 0, 0]) === 1
      && framesOf(k, 'char0|fk.neck_01.rot') === '0,3,4,120' && frameOf(k, 'char0|fk.neck_01.rot', [6, 0, 0]) === 3
      && framesOf(k, 'track:tA|track.weight') === '5,21,100' && frameOf(k, 'track:tA|track.weight', 50) === 21 && /5 keys merged/.test(r.toast),
      `merged ${res.merged}; spine_02 ${framesOf(k, 'char0|fk.spine_02.rot')}, upperarm_r ${framesOf(k, 'char0|fk.upperarm_r.rot')}, pelvis ${framesOf(k, 'char1|fk.pelvis.pos')}, neck ${framesOf(k, 'char0|fk.neck_01.rot')}, weight ${framesOf(k, 'track:tA|track.weight')}`);
    const t0 = r.timed0, t1 = r.timed1, half = v => Math.round(v * 0.5);
    const contactsOk = t0.contacts.every((c, i) => { const d = t1.contacts[i]; return d.start === half(c.start) && d.end === half(c.end) && d.blendIn === half(c.blendIn) && d.blendOut === half(c.blendOut); });
    ok('contacts (start, end, blend in, blend out), markers and branch boundaries follow; the phases keep their names', contactsOk
      && JSON.stringify(t1.markers.map(m => `${m.name}@${m.f}:${m.kind}`)) === JSON.stringify(t0.markers.map(m => `${m.name}@${half(m.f)}:${m.kind}`))
      && t1.phases.map(x => `${x.name}:${x.start}-${x.end}`).join() === 'Setup:0-22,Follow-through:22-75,Turn:75-120',
      `contacts ${t1.contacts.map(c => `${c.start}-${c.end}/${c.blendIn}/${c.blendOut}`).join(' ')}; phases ${t1.phases.map(x => `${x.name}:${x.start}-${x.end}`).join()}`);
    ok('notifies: frames and durations x0.5, states stay states and inside the clip', t1.notifies.map(n => `${n.name}@${n.f}+${n.dur}`).join() === 'Window@10+4,Impact@16+0,EndWindow@115+5',
      t1.notifies.map(n => `${n.name}@${n.f}+${n.dur}`).join());
    ok('driver groups: prim.* keys follow, the frame ranges still meet ([0,59] and [60,120])', JSON.stringify(t1.ranges.map(x => x.frames)) === '[[[0,59]],[[60,120]]]'
      && framesOf(k, 'driver:g1|prim.p1') === '5,15,120' && framesOf(k, 'driver:g2|prim.p2') === '60,90', `${JSON.stringify(t1.ranges.map(x => x.frames))}; prim.p1 ${framesOf(k, 'driver:g1|prim.p1')}`);
    ok('the playhead keeps its time (101 -> 51); the toast names the change', r.frame === 51 && /^info: Timing: 30 fps · 121 frames · 4\.000 s\. 60 → 30 fps: key times ×0\.5, the motion keeps its duration\./.test(r.toast.replace(/^warn/, 'info')),
      `frame ${r.frame}; ${r.toast.slice(0, 160)}`);
    ok('undo restores the project bit for bit, redo repeats it exactly', r.undo && r.redo && r.undoSteps.index === r.steps0.index, `undo ${r.undo}, redo ${r.redo}`);
    ok('a recovery snapshot "Before a timing change" holds the project before the change (60 fps, last frame 240)', r.snapshot.count >= 1 && r.snapshot.reason === 'Before a timing change' && r.snapshot.fps === 60 && r.snapshot.length === 240, JSON.stringify(r.snapshot));
  });

  // ---- keep frame numbers; the legacy api.setFps ----------------------------------------------------------------
  await section('rescale: keep frame numbers', async () => {
    await setUp();
    const r = await p.call(() => {
      const { T, t, api } = window.__t, json0 = t.json(), steps0 = t.steps(), keys0 = JSON.stringify(t.keys()), timed0 = t.timed();
      t.toasts.length = 0;
      const res = api.setTiming({ fps: 30, keep: 'frames' });
      const out = { res, keys: JSON.stringify(t.keys()) === keys0, timed: JSON.stringify({ ...t.timed(), fps: 60 }) === JSON.stringify(timed0), steps: t.steps().index - steps0.index, reason: t.steps().reason, toast: t.toasts.join(' | ') };
      api.undo();
      out.undo = t.json() === json0;
      // api.setFps: without options as before (nothing moves, undo reason "settings"); { rescale: true } as Keep duration.
      const legacy = api.setFps(24);
      out.legacy = { ret: legacy, fps: T.project.fps, length: T.project.length, keys: JSON.stringify(t.keys()) === keys0, reason: t.steps().reason };
      api.undo();
      const viaApply = (api.setTiming({ fps: 30 }), t.json()); api.undo();
      const ret = api.setFps(30, { rescale: true });
      out.rescale = { ret, same: t.json() === viaApply, reason: t.steps().reason };
      api.undo();
      try { api.setFps(0, { rescale: true }); out.thrown = null; } catch (err) { out.thrown = `${err.name}: ${err.message}`; }
      out.after = t.json() === json0;
      return out;
    });
    ok('60 -> 30 fps keep frame numbers: keys, contacts, markers, notifies and ranges stay; 241 frames, 8 s; one undo step', r.res.ok && r.res.fps === 30 && r.res.frames === 241 && r.res.duration === 8 && r.res.scale === 1 && r.res.merged === 0
      && r.keys && r.timed && r.steps === 1 && r.reason === 'timing' && r.undo, `${JSON.stringify(r.res).slice(0, 120)}; keys same ${r.keys}; others same ${r.timed}`);
    ok('the toast says the motion plays 2× slower', /60 → 30 fps: keys stay on their frames, the motion plays 2× slower\./.test(r.toast), r.toast.slice(0, 160));
    ok('api.setFps(fps) is unchanged: the rate changes, nothing moves, undo reason "settings"', r.legacy.ret === 24 && r.legacy.fps === 24 && r.legacy.length === 240 && r.legacy.keys && r.legacy.reason === 'settings', JSON.stringify(r.legacy));
    ok('api.setFps(fps, { rescale: true }) rescales as Keep duration; an invalid rate throws RangeError and changes nothing', r.rescale.ret === 30 && r.rescale.same && r.rescale.reason === 'timing'
      && /^RangeError: The frame rate must be a whole number from 1 to 240 fps\.$/.test(r.thrown || '') && r.after, `${JSON.stringify(r.rescale)}; ${r.thrown}`);
  });

  // ---- frames: extend and cut ------------------------------------------------------------------------------------
  await section('frames: extend and cut', async () => {
    await setUp();
    const r = await p.call(async () => {
      const { T, t, api } = window.__t, json0 = t.json(), keys0 = JSON.stringify(t.keys()), timed0 = JSON.stringify(t.timed().contacts), out = {};
      t.toasts.length = 0;
      out.extend = api.setTiming({ frames: 301 });
      out.extendKeys = JSON.stringify(t.keys()) === keys0 && JSON.stringify(t.timed().contacts) === timed0;
      out.extendToast = t.toasts.join(' | ');
      api.undo();
      T.frame = 200; t.toasts.length = 0;
      out.cut = api.setTiming({ frames: 101 });
      out.cutKeys = JSON.stringify(t.keys()) === keys0 && JSON.stringify(t.timed().contacts) === timed0;
      out.cutFrame = T.frame; out.cutToast = t.toasts.join(' | ');
      const ex = await api.exportClip({ step: 1 }), m = ex.meta;
      out.meta = { frameCount: m.frameCount, duration: m.duration, fps: m.fps,
        markers: m.markers.map(x => `${x.name}@${x.frame}${x.clamped ? '*' : ''}`).join(), phases: m.phases.map(x => `${x.name}:${x.startFrame}-${x.endFrame}${x.clamped ? '*' : ''}`).join(),
        contacts: m.contacts.length, contactsInside: m.contacts.every(x => x.startFrame <= x.endFrame && x.endFrame <= 100 && x.endTime <= m.duration + 1e-9), contactsClamped: m.contacts.filter(x => x.clamped).length,
        notifies: m.notifies.map(x => `${x.name}@${x.frame}+${x.durationFrames}${x.clamped ? '*' : ''}`).join(), notifiesInside: m.notifies.every(x => x.frame + x.durationFrames <= 100), sidecar: ex.files[m.notifiesFile] };
      out.validate = api.validate().frames;
      // Back to 241 frames: everything that was kept is played again; the project equals the first one.
      out.back = api.setTiming({ frames: 241 });
      out.same = JSON.stringify({ ...JSON.parse(t.json()) }) === JSON.stringify({ ...JSON.parse(json0) });
      return out;
    });
    ok('Frames 301 (Extend): the timeline ends on frame 300; keys and contacts stay', r.extend.ok && r.extend.lastFrame === 300 && r.extend.duration === 5 && r.extend.scale === 1 && r.extendKeys && /Extended to frame 300; keys stay in place\./.test(r.extendToast),
      `${r.extend.frames} frames, ${r.extend.duration} s; ${r.extendToast.slice(0, 120)}`);
    const o = r.cut.outside;
    ok('Frames 101 (Cut): what lies after frame 100 is kept, counted and named in the toast; the playhead moves onto the clip', r.cut.ok && r.cut.lastFrame === 100 && r.cutKeys && r.cutFrame === 100
      && o.keys > 0 && o.contacts > 0 && o.notifies === 1 && o.markers === 1 && new RegExp(`Cut after frame 100; keys stay in place\\. After frame 100, kept but not played: ${o.keys} keys, ${o.contacts} contacts, 1 notify and 1 marker\\. Lengthen the clip to bring them back\\.`).test(r.cutToast)
      && /^warn:/.test(r.cutToast), `${JSON.stringify(o)}; ${r.cutToast.slice(0, 200)}`);
    const mm = r.meta;
    ok('the export of the cut clip is valid: 101 frames, 1.6667 s; markers, phases, contacts and notifies within frame 100', mm.frameCount === 101 && mm.duration === 1.6667 && r.validate === 101
      && mm.markers === 'Follow-through@43,Grip@60' && mm.phases === 'Setup:0-43,Follow-through:43-100*' && mm.contacts > 0 && mm.contactsInside && mm.contactsClamped > 0
      && /^Window@20\+8,Impact@31\+0/.test(mm.notifies) && mm.notifiesInside, `${mm.frameCount} frames, ${mm.duration} s; markers ${mm.markers}; phases ${mm.phases}; ${mm.contacts} contacts (${mm.contactsClamped} limited); notifies ${mm.notifies}`);
    const side = write('export/cut.notifies.json', mm.sidecar), dec = run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), side]);
    const sd = JSON.parse(mm.sidecar);
    ok('the sidecar of the cut clip: frames 101, length = (frames - 1) / fps; tools/notifies_decode.py accepts it', sd.frames === 101 && Math.abs(sd.length - 100 / 60) < 1e-6 && dec.code === 0, `${sd.frames} frames, ${sd.length} s; decode exit ${dec.code} ${lastLine(dec.code ? dec.err : dec.out)}`);
    ok('Frames 241 again: the project equals the one before the cut', r.back.ok && r.back.lastFrame === 240 && r.same);
  });

  // ---- retime longer and shorter --------------------------------------------------------------------------------
  await section('frames: retime', async () => {
    await setUp();
    const r = await p.call(() => {
      const { t, api } = window.__t, json0 = t.json(), keys0 = t.keys(), timed0 = t.timed(), out = { keys0, timed0 };
      t.toasts.length = 0;
      out.long = api.setTiming({ frames: 361, fit: 'retime' }); out.longKeys = t.keys(); out.longTimed = t.timed(); out.longToast = t.toasts.join(' | ');
      api.undo(); out.undo1 = t.json() === json0;
      t.toasts.length = 0;
      out.short = api.setTiming({ frames: 97, fit: 'retime' }); out.shortKeys = t.keys(); out.shortTimed = t.timed(); out.shortToast = t.toasts.join(' | ');
      const json1 = t.json();
      api.undo(); out.undo2 = t.json() === json0;
      api.setTiming({ frames: 97, fit: 'retime' }); out.again = t.json() === json1;
      api.undo();
      out.dur = api.setTiming({ duration: 1.6, fit: 'retime' }); out.durSame = t.json() === json1;
      return out;
    });
    const L = r.long, cl = checkKeys(r.keys0, r.longKeys, 1.5);
    const lastOn = (keys, last) => Object.entries(r.keys0).filter(([, a]) => a.some(([f]) => f === 240)).every(([id]) => keys[id][keys[id].length - 1][0] === last);
    ok('Retime 241 -> 361 frames: x1.5, every key at round(f x 1.5), keys on frame 240 end on frame 360, nothing merged', L.ok && L.lastFrame === 360 && L.duration === 6 && L.scale === 1.5 && L.merged === 0 && cl.problems.length === 0 && lastOn(r.longKeys, 360)
      && /Retimed ×1\.5: the motion ends on frame 360\./.test(r.longToast), cl.problems.slice(0, 3).join('; ') || `${L.frames} frames ${L.duration} s; ${r.longToast.slice(0, 90)}`);
    const S = r.short, cs = checkKeys(r.keys0, r.shortKeys, 0.4), k = r.shortKeys;
    ok('Retime 241 -> 97 frames: x0.4, keys within half a frame of f x 0.4, last keys on frame 96, first and last kept', S.ok && S.lastFrame === 96 && S.scale === 0.4 && cs.problems.length === 0 && lastOn(k, 96) && cs.dropped === S.merged,
      cs.problems.slice(0, 3).join('; ') || `${S.frames} frames, ${S.duration} s, merged ${S.merged}`);
    ok('Retime shorter, collisions: the nearest key wins (5 over 6), on a tie the later key (53 over 52); the count is reported', framesOf(k, 'char0|fk.neck_01.rot') === '0,2,3,96' && frameOf(k, 'char0|fk.neck_01.rot', [5, 0, 0]) === 2
      && framesOf(k, 'char1|fk.spine_03.rot') === '0,21,96' && frameOf(k, 'char1|fk.spine_03.rot', [53, 0, 0]) === 21 && S.merged >= 2 && new RegExp(`${S.merged} keys merged`).test(r.shortToast),
      `neck ${framesOf(k, 'char0|fk.neck_01.rot')}, spine_03 ${framesOf(k, 'char1|fk.spine_03.rot')}; merged ${S.merged}`);
    const t0 = r.timed0, t1 = r.shortTimed, f4 = v => Math.round(v * 0.4);
    ok('Retime shorter: contacts, markers, notifies and driver ranges follow ([0,47] and [48,96]); the states stay inside', t1.contacts.every((c, i) => c.start === f4(t0.contacts[i].start) && c.end === f4(t0.contacts[i].end) && c.blendOut === f4(t0.contacts[i].blendOut))
      && t1.markers.map(m => m.f).join() === t0.markers.map(m => f4(m.f)).join() && JSON.stringify(t1.ranges.map(x => x.frames)) === '[[[0,47]],[[48,96]]]'
      && t1.notifies.every(n => n.f + n.dur <= 96) && t1.notifies.filter(n => n.dur > 0).length === 2, `${JSON.stringify(t1.ranges.map(x => x.frames))}; ${t1.notifies.map(n => `${n.name}@${n.f}+${n.dur}`).join()}`);
    ok('Retime is deterministic, undo restores bit for bit; duration 1.6 s gives the same result as 97 frames', r.undo1 && r.undo2 && r.again && r.dur.ok && r.durSame && !r.dur.snapped);
  });

  // ---- duration entry, combined changes and errors ------------------------------------------------------------------
  await section('duration and errors', async () => {
    await setUp();
    const r = await p.call(() => {
      const { t, api, X } = window.__t, json0 = t.json(), out = {};
      api.setTiming({ fps: 30 });
      t.toasts.length = 0;
      out.snap = api.setTiming({ duration: 2.03 }); out.snapToast = t.toasts.join(' | ');
      api.undo(); api.undo();
      out.exact = api.setTiming({ fps: 24, duration: 2.5, keep: 'duration' }); api.undo();
      // fps and length together: one linear map, so the old last frame lands on the new last frame.
      out.both = api.setTiming({ fps: 30, frames: 61, fit: 'retime' }); out.bothKeys = t.keys(); api.undo();
      out.noop = api.setTiming({ fps: 60, frames: 241 }); out.noopSteps = t.steps();
      const steps = t.steps().index, bad = [{ fps: 0 }, { fps: 24.5 }, { fps: 241 }, { fps: '' + 'x' }, { frames: 1 }, { frames: 2.5 }, { duration: 0.001 }, { duration: -1 }, { frames: 61, duration: 3 }, { keep: 'x' }, { fit: 'stretch' }, 'fast'];
      out.errors = bad.map(q => api.setTiming(q));
      out.unchanged = t.json() === json0 && t.steps().index === steps;
      out.timing = api.timing();
      // A project rate that is not a whole number (a file may hold 29.97) stays usable.
      api.setFps(29.97);
      out.odd = api.setTiming({ fps: 29.97, frames: 101 });
      X.timing.open(); out.oddPanel = t.panel(); X.timing.close();
      out.odd30 = api.setTiming({ fps: 30 });
      return out;
    });
    ok('duration 2.03 s at 30 fps snaps to the nearest frame: 62 frames, 2.033 s (toast)', r.snap.ok && r.snap.lastFrame === 61 && r.snap.snapped && Math.abs(r.snap.duration - 61 / 30) < 1e-12
      && /The duration 2\.03 s snaps to the nearest frame: 2\.033 s\./.test(r.snapToast), `${r.snap.frames} frames, ${r.snap.duration}; ${r.snapToast.slice(0, 160)}`);
    ok('fps 24 and duration 2.5 s in one call: 61 frames, not snapped', r.exact.ok && r.exact.fps === 24 && r.exact.frames === 61 && r.exact.duration === 2.5 && !r.exact.snapped);
    const last = r.bothKeys['char0|fk.spine_02.rot'];
    ok('fps 30 and frames 61 with Retime: one map x0.25, the last keys on frame 60', r.both.ok && r.both.fps === 30 && r.both.lastFrame === 60 && r.both.scale === 0.25 && last[last.length - 1][0] === 60, `scale ${r.both.scale}`);
    ok('a request without a change commits nothing', r.noop.ok && r.noop.changed === false);
    const msgs = r.errors.map(e => e.ok === false && typeof e.error === 'string' && e.error.length > 10);
    ok('invalid requests return { ok: false, error } and change nothing', msgs.every(Boolean) && r.unchanged && r.timing.fps === 60, r.errors.map(e => e.error).slice(0, 4).join(' | '));
    ok('a project at 29.97 fps: frames change without an error, the panel accepts the rate, 30 fps rescales', r.odd.ok && r.odd.fps === 29.97 && r.odd.frames === 101 && r.oddPanel.fps === '29.97' && r.oddPanel.bad === ''
      && /^No change: 29\.97 fps, 101 frames/.test(r.oddPanel.result) && r.odd30.ok && r.odd30.fps === 30 && r.odd30.lastFrame === 100, `${JSON.stringify(r.odd).slice(0, 80)}; panel "${r.oddPanel.result}"; then ${r.odd30.fps} fps, ${r.odd30.frames} frames`);
    ok('the error texts name the limits', /whole number from 1 to 240 fps/.test(r.errors[0].error) && /from 2 to 100001/.test(r.errors[4].error) && /shorter than one frame/.test(r.errors[6].error) && /disagree/.test(r.errors[8].error) && /keep must be/.test(r.errors[9].error),
      r.errors.slice(4, 9).map(e => e.error).join(' | '));
  });

  // ---- export at 25, 30 and 7 fps -----------------------------------------------------------------------------
  let at25 = null;
  await section('export', async () => {
    for (const [fps, mode] of [[25, 14], [30, 6], [7, 14]]) {
      await setUp();
      const r = await p.call(async fps => {
        const { api, core } = window.__t, out = { set: api.setTiming({ fps, keep: 'duration' }) };
        for (const step of [1, 2]) {
          const ex = await api.exportClip({ step });
          out['s' + step] = { fbx: ex.files['A.fbx'], fbxB: ex.files['B.fbx'], meta: ex.meta, sidecar: ex.files[ex.meta.notifiesFile] };
        }
        core.$n.step = 1;
        if (fps === 25) {
          const bundle = await core.Uu(() => {}, { fbx: true, glb: false, json: false });
          out.bundle = bundle.files.map(f => ({ name: f.name, data: typeof f.data === 'string' ? f.data : null }));
        }
        return out;
      }, fps);
      const L = r.set.lastFrame;
      for (const step of [1, 2]) {
        const s = r['s' + step], rate = fps / step, frames = Math.floor(L / step) + 1, m = s.meta;
        const a = checkFbx(s.fbx, rate, frames), bb = checkFbx(s.fbxB, rate, frames);
        const wantMode = step === 1 ? mode : 14;
        ok(`export ${fps} fps, step ${step}: TimeMode ${wantMode}, CustomFrameRate ${rate}, ${frames} key times per curve, monotonic and exact`, a.problems.length === 0 && bb.problems.length === 0 && a.mode === wantMode && a.rate === rate && bb.rate === rate,
          a.problems.concat(bb.problems).slice(0, 2).join('; ') || `${a.curves}+${bb.curves} curves; mode ${a.mode}; stop ${a.stop}`);
        const sd = JSON.parse(s.sidecar);
        ok(`export ${fps} fps, step ${step}: motion_metadata.json fps ${rate}, frameCount ${frames}, duration (frameCount - 1) / fps; sidecar length (frames - 1) / fps`,
          m.fps === rate && sd.sourceFps === fps && m.frameCount === frames && m.duration === +((frames - 1) / rate).toFixed(4) && sd.fps === rate && sd.frames === frames && Math.abs(sd.length - (frames - 1) / rate) < 1e-6,
          `meta ${m.fps} fps ${m.frameCount} frames ${m.duration} s; sidecar ${sd.fps} fps ${sd.frames} frames ${sd.length} s`);
        if (fps === 25 && step === 1) at25 = { ...s, bundle: r.bundle };
      }
      const decoded = [1, 2].map(step => run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), write(`export/${fps}fps_step${step}.notifies.json`, r['s' + step].sidecar)]));
      ok(`export ${fps} fps: tools/notifies_decode.py accepts both sidecars`, decoded.every(d => d.code === 0), decoded.map(d => lastLine(d.code ? d.err : d.out)).join(' | '));
    }
    write('export/A_25fps.fbx', at25.fbx);
  });

  // ---- Bake & Export: Sampling labels and the export line --------------------------------------------------------
  await section('bake panel', async () => {
    await setUp();
    const r = await p.call(async () => {
      const { api, core } = window.__t, wait = ms => new Promise(res => setTimeout(res, ms)), out = [];
      const read = () => { const panel = document.querySelector('.p-bake'), row = [...panel.querySelectorAll('.row')].find(x => x.querySelector('label') && x.querySelector('label').textContent === 'Sampling');
        const sel = row.querySelector('select'), info = panel.querySelector('.tm-export');
        return { options: [...sel.options].map(o => o.textContent).join(' / '), info: info ? info.textContent : null, warn: !!info && info.classList.contains('warn'), after: !!info && info.previousElementSibling === row, sel }; };
      document.querySelector('nav.tabs [data-tab="bake"]').click(); await wait(250);
      const pick = async v => { const s = read().sel; s.value = String(v); s.dispatchEvent(new Event('change', { bubbles: true })); await wait(200); };
      for (const [q, step] of [[{ fps: 25 }, 1], [{ fps: 25 }, 2], [{ fps: 25, frames: 100 }, 2], [{ fps: 30 }, 1], [{ fps: 30 }, 2]]) {
        api.setTiming(q); await wait(150);
        await pick(step);
        const x = read(); delete x.sel; out.push(x);
        while (api.history().canUndo && api.timing().fps !== 60) api.undo();
        await wait(100);
      }
      await pick(1);
      document.querySelector('nav.tabs [data-tab="animate"]').click(); await wait(100);
      return out;
    });
    ok('Sampling labels carry the export rate: "Every frame (25 fps)", "Every 2nd frame (12.5 fps)"', r[0].options === 'Every frame (25 fps) / Every 2nd frame (12.5 fps)' && r[3].options === 'Every frame (30 fps) / Every 2nd frame (15 fps)', `${r[0].options} | ${r[3].options}`);
    ok('the export line under Sampling: frames, duration and rate of the export', r.every(x => x.after) && r[0].info === 'Export: 101 frames · 4.000 s at 25 fps.' && !r[0].warn && r[3].info === 'Export: 121 frames · 4.000 s at 30 fps.' && r[4].info === 'Export: 61 frames · 4.000 s at 15 fps.',
      r.map(x => x.info).join(' | '));
    ok('the export line warns: a rate that is not a whole number, a last frame that every 2nd frame does not reach', r[1].warn && /^Export: 51 frames · 4\.000 s at 12\.5 fps\. 12\.5 fps is not a whole number;/.test(r[1].info)
      && r[2].warn && /^Export: 50 frames · 3\.920 s at 12\.5 fps\. Frame 99 is not exported: every 2nd frame ends on frame 98\. An even last frame keeps it\./.test(r[2].info), `${r[1].info} | ${r[2].info}`);
  });

  // ---- Unreal: the import scripts sample at the exported rate -----------------------------------------------------
  await section('unreal', async () => {
    if (!at25) throw new Error('the export section did not run');
    const dir = path.join(OUT, 'unreal');
    for (const f of at25.bundle) if (f.data !== null) write(path.join('unreal', 'bundle', f.name), f.data);
    const embedded = at25.bundle.find(f => f.name === 'unreal_import_animations.py').data;
    const tool = fs.readFileSync(path.join(ANIM, 'tools', 'unreal_import_wrestling.py'), 'utf8');
    const block = s => s.slice(s.indexOf('def me_sample_rate'), s.indexOf('# ---- Motion Editor timing: end'));
    ok('the bundled script carries the sample-rate block of tools/unreal_import_wrestling.py and passes meta["fps"]', block(embedded).length > 200 && block(embedded) === block(tool)
      && embedded.includes('import_animation(fbx, skeleton, meta["fps"])') && embedded.includes('    me_sample_rate(data, fps)\n'), `${block(embedded).length} characters`);
    const driver = write('unreal/run_once.py', ['import runpy, sys', `sys.path.insert(0, ${JSON.stringify(TESTS)})`, 'import unreal_mock', 'sys.modules["unreal"] = unreal_mock', 'runpy.run_path(sys.argv[1], run_name="__main__")'].join('\n') + '\n');
    const options = log => log.calls.filter(c => c[0] === 'import_options').map(c => `${c[1]}:${JSON.stringify(c[2])}`).join(' ');
    // 1. The script of the export bundle.
    const bundleDir = path.join(dir, 'bundle').replace(/\\/g, '/');
    const script = write('unreal/embedded_run.py', embedded.replace(/^EXPORT_DIR = r".*"/m, `EXPORT_DIR = r"${bundleDir}"`));
    const l1 = path.join(dir, 'embedded.json'), e1 = run(PY, ['-B', driver, script], { MOCK_LOG: l1 });
    const log1 = fs.existsSync(l1) ? JSON.parse(fs.readFileSync(l1, 'utf8')) : null;
    const seqs1 = log1 ? Object.values(log1.assets) : [];
    const opts1 = log1 ? log1.calls.filter(c => c[0] === 'import_options') : [];
    ok('embedded unreal_import_animations.py: both FBX imported with custom_sample_rate 25; sequences of 4 s at 25 fps', opts1.length === 2 && opts1.every(c => JSON.stringify(c[2]) === '{"use_default_sample_rate":false,"custom_sample_rate":25}')
      && seqs1.length === 2 && seqs1.every(s => s.rate === 25 && Math.abs(s.length - 4) < 1e-9), log1 ? `${options(log1)}; ${seqs1.map(s => `${s.rate} fps ${s.length} s`).join(', ')}` : lastLine(e1.err));
    // 2. tools/unreal_import_wrestling.py with a manifest as tools/me.mjs writes it; a second clip whose
    //    manifest frame count does not fit the play length fails with the new check. The list "solo" (as
    //    tools/branch.mjs writes it: one wrestler, no B file) is imported too, as one sequence at the same rate.
    const wd = path.join(dir, 'wrestling'), meta = at25.meta;
    fs.mkdirSync(path.join(wd, 'Male'), { recursive: true });
    for (const id of ['A', 'B']) fs.writeFileSync(path.join(wd, 'Male', `T_Timing_${id}.fbx`), at25[id === 'A' ? 'fbx' : 'fbxB']);
    const entry = (name, frames) => ({ clip: name, sex: 'Male', files: { A: 'Male/T_Timing_A.fbx', B: 'Male/T_Timing_B.fbx' }, fps: meta.fps, frames, duration: meta.duration, phases: meta.phases, markers: meta.markers, contacts: meta.contacts, notifies: meta.notifies });
    fs.writeFileSync(path.join(wd, 'manifest.json'), JSON.stringify({ fps: 30, clips: [entry('T_Timing', meta.frameCount), entry('T_Timing_Long', meta.frameCount + 1)],
      solo: [{ ...entry('L_Timing', meta.frameCount), files: { A: 'Male/T_Timing_A.fbx' } }] }));
    const l2 = path.join(dir, 'tool.json'), e2 = run(PY, ['-B', driver, path.join(ANIM, 'tools', 'unreal_import_wrestling.py')], { MOCK_LOG: l2, WRESTLING_DIR: wd });
    const log2 = fs.existsSync(l2) ? JSON.parse(fs.readFileSync(l2, 'utf8')) : null;
    const lines = log2 ? log2.warnings.filter(w => /WIMPORT/.test(w)) : [];
    const done = lines.find(x => /DONE/.test(x)) || '', fails = lines.filter(x => /FAILED/.test(x));
    const opts2 = log2 ? log2.calls.filter(c => c[0] === 'import_options') : [], solo2 = log2 ? log2.calls.filter(c => c[0] === 'import' && /\/L_Timing\.L_Timing$/.test(c[2])) : [];
    ok('tools/unreal_import_wrestling.py: custom_sample_rate 25 from the manifest; the matching clip and the one-wrestler clip of the list "solo" import', !!log2 && /DONE 3 sequences from 3 clips; 2 failed/.test(done)
      && opts2.length === 5 && opts2.every(c => c[2].custom_sample_rate === 25 && c[2].use_default_sample_rate === false) && solo2.length === 1, `${done || lastLine(e2.err)}; ${log2 ? options(log2).slice(0, 120) : ''}`);
    ok('tools/unreal_import_wrestling.py: a play length that differs from (frames - 1) / fps fails the clip', fails.length === 2 && fails.every(x => /T_Timing_Long_[AB].*play length 4\.0000 s, expected 4\.0400 s/.test(x)), fails.join(' | ').slice(0, 200));
    // 3. The rate rule: whole numbers only.
    const py = write('unreal/rate.py', [
      'import json, sys', `sys.path.insert(0, ${JSON.stringify(TESTS)})`, 'import unreal_mock as unreal',
      `src = open(${JSON.stringify(path.join(ANIM, 'tools', 'unreal_import_wrestling.py'))}, encoding="utf-8").read()`,
      'a, b = src.index("# ---- Motion Editor timing: begin"), src.index("# ---- Motion Editor timing: end")',
      'ns = {"unreal": unreal}', 'exec(compile(src[a:b], "timing-block", "exec"), ns)',
      'out = []',
      'for fps in [25, 30.0, "60", 12.5, None, 0]:',
      '    d = unreal._Props()', '    out.append([ns["me_sample_rate"](d, fps), d.props])',
      'print(json.dumps({"out": out, "warnings": unreal.WARNINGS}))',
    ].join('\n') + '\n');
    const rr = run(PY, ['-B', py]), rv = rr.code === 0 ? JSON.parse(lastLine(rr.out)) : null;
    ok('me_sample_rate: whole rates set custom_sample_rate; 12.5 fps is left to Unreal with a warning', !!rv && JSON.stringify(rv.out.map(x => x[0])) === '[25,30,60,null,null,null]'
      && JSON.stringify(rv.out[0][1]) === '{"use_default_sample_rate":false,"custom_sample_rate":25}' && JSON.stringify(rv.out[3][1]) === '{}' && rv.warnings.some(w => /12\.5 fps is not a whole number/.test(w)),
      rv ? JSON.stringify(rv.out.map(x => x[0])) : lastLine(rr.err));
    const comp = [script, path.join(ANIM, 'tools', 'unreal_import_wrestling.py')].map(s => run(PY, ['-B', '-c', 'import py_compile,sys; py_compile.compile(sys.argv[1], cfile=sys.argv[2], doraise=True)', s, path.join(dir, path.basename(s) + 'c')]));
    ok('py_compile of both Unreal scripts', comp.every(c => c.code === 0), comp.map(c => (c.code === 0 ? 'ok' : lastLine(c.err))).join('; '));
  });

  // ---- the Timing control and panel with real mouse and keyboard -----------------------------------------------
  const ui = async (page, size, tag) => {
    await page.call(async start => { const { api, t } = window.__t; await api.setProject(start); t.decorate(); document.querySelector('nav.tabs [data-tab="animate"]').click(); window.__t.T.frame = 0; }, start);
    // The width of the closed control against the two controls it replaces, built with the core's own
    // builders in the same bar (frame-rate select, the label "Length" and its field, where the base build
    // placed them).
    const w = await page.call(() => {
      const { core } = window.__t, tr = document.querySelector('.transport'), btn = tr.querySelector('.tm-btn');
      const r = btn.getBoundingClientRect(), prev = btn.previousElementSibling.getBoundingClientRect(), next = btn.nextElementSibling.getBoundingClientRect();
      const out = { button: r.width, text: btn.textContent, overflow: tr.scrollWidth - tr.clientWidth, clear: prev.right <= r.left + 0.5 && next.left >= r.right - 0.5,
        inside: r.top >= tr.getBoundingClientRect().top - 0.5 && r.bottom <= tr.getBoundingClientRect().bottom + 0.5 };
      const sel = core.tn([24, 30, 48, 60, 120].map(v => [v, `${v} fps`]), 60, () => {}), lbl = core.I('span.lbl', null, 'Length'), fld = core.Sn({ value: 240, min: 1, max: 1e5, step: 1, width: 66, onCommit() {} });
      btn.style.display = 'none'; btn.after(sel); tr.append(lbl, fld);
      out.old = [sel, lbl, fld].map(x => x.getBoundingClientRect().width);
      out.overflowOld = tr.scrollWidth - tr.clientWidth;
      sel.remove(); lbl.remove(); fld.remove(); btn.style.display = '';
      return out;
    });
    const oldW = w.old.reduce((a, x) => a + x, 0);
    ok(`${tag}: the closed control (${w.button.toFixed(1)} px) is not wider than the select, label and field it replaces (${oldW.toFixed(1)} px); the bar is narrower than before`, w.button <= oldW + 0.01 && w.overflow < w.overflowOld && w.clear && w.inside && w.text === '60 fps · 241 frames · 4.000 s▼',
      `old ${w.old.map(x => x.toFixed(1)).join(' + ')}; bar wider than the window by ${w.overflow} px (base build: ${w.overflowOld} px); "${w.text}"`);
    await page.screenshot(path.join(OUT, `bar_${tag}.png`), await page.call(() => { const r = document.querySelector('.transport').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top - 4), width: window.innerWidth, height: r.height + 8 }; }));

    const json0 = await page.eval('window.__t.json()'), steps0 = await page.eval('window.__t.steps()');
    const state = () => page.call(() => { const { T, t } = window.__t; return { json: t.json(), steps: t.steps(), tab: T.tab, playing: !!T.playing, frame: T.frame, panel: t.panel() }; });
    // 1. A click opens the panel with the frame rate selected; typing 30 updates the other fields.
    await clickOn(page, '.transport .tm-btn');
    const s1 = await page.eval('window.__t.panel()');
    const lines = await page.call(() => [...window.__t.X.timing.panel.querySelectorAll('.tm-choice label')].map(l => { const r = l.getBoundingClientRect(); return { text: l.textContent, h: r.height, right: r.right, max: l.parentElement.getBoundingClientRect().right }; }));
    ok(`${tag}: each choice of the panel is one line inside its box`, lines.length === 4 && lines.every(l => l.h < 22 && l.right <= l.max), lines.map(l => `${l.text}: ${l.h.toFixed(1)} px`).join('; '));
    ok(`${tag}: a click opens the panel; the frame-rate field has the focus with its text selected`, s1.open && /tm-fps/.test(s1.focus) && JSON.stringify(s1.selection) === '[0,2]' && s1.fps === '60' && s1.frames === '241' && s1.duration === '4.000' && s1.range === 'frames 0–240'
      && s1.keepOff && s1.fitOff && !s1.apply && /^No change: 60 fps, 241 frames \(0–240\), 4\.000 s\.$/.test(s1.result), JSON.stringify(s1).slice(0, 220));
    await type(page, '30');
    const s2 = await page.eval('window.__t.panel()');
    ok(`${tag}: typing 30: Frames 121, Duration 4.000, "frames 0–120"; the result before Apply names the rescale and the merged keys`, s2.fps === '30' && s2.frames === '121' && s2.duration === '4.000' && s2.range === 'frames 0–120'
      && !s2.keepOff && s2.fitOff && s2.keep === 'duration' && s2.apply && s2.resultLines[0] === 'Result: 30 fps · 121 frames · 4.000 s.' && s2.resultLines[1] === '60 → 30 fps: key times ×0.5, the motion keeps its duration.'
      && /^5 keys merged/.test(s2.resultLines[2] || ''), s2.resultLines.join(' / '));
    await clickOn(page, () => window.__t.at(window.__t.label('Keep frame numbers (motion plays faster or slower)')));
    const s3 = await page.eval('window.__t.panel()');
    await clickOn(page, () => window.__t.at(window.__t.label('Keep duration (rescale key times)')));
    const s3b = await page.eval('window.__t.panel()');
    ok(`${tag}: "Keep frame numbers" gives 241 frames, 8.000 s, "plays 2× slower"; "Keep duration" gives 121 frames again`, s3.keep === 'frames' && s3.frames === '241' && s3.duration === '8.000' && s3.resultLines[1] === '60 → 30 fps: keys stay on their frames, the motion plays 2× slower.'
      && s3b.keep === 'duration' && s3b.frames === '121', `${s3.frames}/${s3.duration}; ${s3.resultLines[1]}; then ${s3b.frames}`);
    // 2. Editor shortcuts are inert while typing: K, M, N, Space, 1-9, Delete, Ctrl+Z.
    const before = await state();
    await clickOn(page, () => { const r = window.__t.at('.tm-pop .tm-frames'); return { x: r.right - 4, y: r.y }; });
    await type(page, 'kmn 12');
    await press(page, 'z', 2);
    const typed = await state();
    ok(`${tag}: K, M, N, Space, 1, 2 and Ctrl+Z typed into Frames do not reach the editor (no key, marker, notify, playback, tab change or undo)`, typed.json === before.json && typed.steps.index === before.steps.index && typed.tab === before.tab && !typed.playing && typed.frame === before.frame
      && typed.panel.open && /tm-frames/.test(typed.panel.focus), `frames field "${typed.panel.frames}"; tab ${typed.tab}; playing ${typed.playing}`);
    await clear(page); await type(page, '12x');
    const bad = await page.eval('window.__t.panel()');
    ok(`${tag}: an invalid entry marks the field and disables Apply`, bad.bad === '.tm-frames' && !bad.apply && /Frames must be a whole number from 2 to 100001\./.test(bad.result), `${bad.bad}; ${bad.result}`);
    await press(page, 'Backspace'); await clear(page); await type(page, '121');
    // 3. Esc closes without applying.
    await press(page, 'Escape');
    const esc = await state();
    ok(`${tag}: Esc closes the panel without applying`, !esc.panel.open && esc.json === json0 && esc.steps.index === steps0.index, `open ${esc.panel.open}; changed ${esc.json !== json0}`);
    // 4. Cancel and a click outside close without applying (the confirm() of the base build kept the new rate).
    await clickOn(page, '.transport .tm-btn'); await type(page, '24');
    await clickOn(page, () => window.__t.at(window.__t.button('Cancel')));
    const cancel = await state();
    await clickOn(page, '.transport .tm-btn'); await type(page, '48');
    await clickOn(page, '.statusbar');
    const outside = await state();
    ok(`${tag}: Cancel and a click outside close without applying; the frame rate stays 60`, !cancel.panel.open && cancel.json === json0 && !outside.panel.open && outside.json === json0 && outside.steps.index === steps0.index && JSON.parse(outside.json).fps === 60);
    // 5. Up and Down step the frame rate; a preset sets it.
    await clickOn(page, '.transport .tm-btn');
    await press(page, 'ArrowUp'); const up = await page.eval('window.__t.panel().fps');
    await press(page, 'ArrowDown'); await press(page, 'ArrowDown'); const down = await page.eval('window.__t.panel().fps');
    await clickOn(page, () => window.__t.at(window.__t.button('25')));
    const preset = await page.eval('window.__t.panel()');
    ok(`${tag}: Up and Down step the frame rate (61, 59); the preset 25 sets it (101 frames)`, up === '61' && down === '59' && preset.fps === '25' && preset.frames === '101', `${up}, ${down}, ${preset.fps}/${preset.frames}`);
    // 6. Apply with the mouse.
    await page.eval('(() => { const i = window.__t.X.timing.panel.querySelector(".tm-fps"); i.focus(); i.select(); })()');
    await type(page, '30');
    if (tag === '1680x1000') await page.screenshot(path.join(OUT, `panel_${tag}.png`));
    await page.eval('window.__t.toasts.length = 0');
    await clickOn(page, () => window.__t.at(window.__t.button('Apply')));
    const applied = await state(), text1 = await page.eval('document.querySelector(".tm-btn").textContent'), toast1 = await page.eval('window.__t.toasts.join(" | ")');
    const t1 = JSON.parse(applied.json);
    ok(`${tag}: Apply (mouse): 30 fps, 121 frames, one undo step "timing"; the control reads "30 fps · 121 frames · 4.000 s"`, !applied.panel.open && t1.fps === 30 && t1.length === 120 && applied.steps.index === steps0.index + 1 && applied.steps.reason === 'timing'
      && text1 === '30 fps · 121 frames · 4.000 s▼' && /Timing: 30 fps · 121 frames · 4\.000 s\./.test(toast1), `${t1.fps} fps, ${t1.length}; "${text1}"`);
    // 7. Duration with snapping, Retime, Enter.
    await clickOn(page, '.transport .tm-btn');
    await clickOn(page, () => { const r = window.__t.at('.tm-pop .tm-duration'); return { x: r.right - 4, y: r.y }; });
    await clear(page); await type(page, '2.03');
    await clickOn(page, () => window.__t.at(window.__t.label('Retime motion to fit')));
    const snap = await page.eval('window.__t.panel()');
    ok(`${tag}: Duration 2.03 s: "nearest: 2.033 s", Frames 62, "frames 0–61"; Retime is offered and chosen`, snap.snap === 'nearest: 2.033 s' && snap.frames === '62' && snap.range === 'frames 0–61' && snap.duration === '2.03' && !snap.fitOff && snap.keepOff && snap.fit === 'retime'
      && snap.resultLines.includes('Retimed ×0.5083: the motion ends on frame 61.') && snap.resultLines.some(x => /snaps to the nearest frame: 2\.033 s/.test(x)), snap.resultLines.join(' / '));
    if (tag === '1680x1000') await page.screenshot(path.join(OUT, `panel_snap_${tag}.png`));
    else await page.screenshot(path.join(OUT, `panel_${tag}.png`));
    await page.eval('window.__t.X.timing.panel.querySelector(".tm-duration").focus()');
    await press(page, 'Enter');
    const entered = await state(), t2 = JSON.parse(entered.json);
    const lastKey = t2.chars[0].channels['fk.spine_02.rot'].keys.slice(-1)[0].f;
    ok(`${tag}: Enter applies: 62 frames at 30 fps, 2.033 s; the motion ends on frame 61`, !entered.panel.open && t2.fps === 30 && t2.length === 61 && lastKey === 61 && entered.steps.index === steps0.index + 2, `${t2.length}; last key ${lastKey}`);
    // 8. Undo and redo with the keyboard, bit for bit.
    await clickOn(page, '.statusbar');
    await press(page, 'z', 2); const u1 = await state();
    await press(page, 'z', 2); const u2 = await state();
    await press(page, 'y', 2); await press(page, 'y', 2); const r2 = await state();
    ok(`${tag}: Ctrl+Z twice restores the project bit for bit; Ctrl+Y twice repeats both changes`, u1.json === applied.json && u2.json === json0 && r2.json === entered.json, `undo ${u1.json === applied.json}/${u2.json === json0}; redo ${r2.json === entered.json}`);
    const open = await page.call(() => { const { X } = window.__t; X.timing.open(); const r = X.timing.panel.getBoundingClientRect(); const o = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, W: innerWidth, H: innerHeight }; X.timing.close(); return o; });
    ok(`${tag}: the panel lies inside the window`, open.left >= 0 && open.top >= 0 && open.right <= open.W && open.bottom <= open.H, JSON.stringify(open));
  };
  await section('ui 1680x1000', () => ui(p, { width: 1680, height: 1000 }, '1680x1000'));
  await section('ui 1440x900', async () => {
    const p2 = await openEditor(b, { width: 1440, height: 900 });
    try { await ui(p2, { width: 1440, height: 900 }, '1440x900'); } finally { await p2.close(); }
  });

  await section('console', async () => {
    const errors = p.console.filter(x => /^\[(error|exception)\]/.test(x) && !/favicon|ERR_FILE_NOT_FOUND/.test(x));
    ok('no errors in the console', errors.length === 0, errors.slice(0, 3).join(' | '));
  });
} catch (err) {
  failed++;
  console.log(`FAIL the checks stopped  ${err.message.split('\n')[0]}`);
  if (process.env.MOTION_STACK) console.log(err.stack);
} finally {
  await b.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
