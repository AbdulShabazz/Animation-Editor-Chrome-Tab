// Headless checks of Anim Notifies and the FBX round trip (DESIGN-1.2.md sections 6 and 6b):
//   node tools/tests/checks_notifies.mjs
//
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9893)
//   MOTION_WORK      folder for the browser profile, the exported files, the logs of the mocked Unreal
//                    runs and the screenshots (default <repository>/_work); files go to <MOTION_WORK>/notifies
//   PYTHON           Python 3 interpreter for the Unreal script checks (default python3)
//
// Prints one PASS or FAIL line per check; the exit code is 1 when a check fails or a section stops early.
// The checks run on Characters/SK_Male.fbx (and SK_Female.fbx for the second skeleton) with the sample
// project T_KneeTap_R_S of tools/tests/fixtures. Unreal itself cannot run here: the import scripts
// run against tools/tests/unreal_mock.py, which records every call.
import { Browser, WORK, ANIM } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const PORT = +(process.env.MOTION_PORT || 9893);
const PY = process.env.PYTHON || 'python3';
const OUT = path.join(WORK, 'notifies');
const TESTS = path.dirname(fileURLToPath(import.meta.url));
const CLIPBOARD = 'motion-editor.clipboard.v1';

const readProject = name => JSON.parse(fs.readFileSync(path.join(ANIM, 'tools', 'tests', 'fixtures', name + '.motion.json'), 'utf8'));
const fileUrl = (...parts) => pathToFileURL(path.join(ANIM, ...parts)).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = (v, d = 4) => (typeof v === 'number' ? v.toFixed(d) : String(v));
const write = (rel, data) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); return f; };
const run = (cmd, args, env = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', env: { ...process.env, ...env }, timeout: 120000 }); return { code: r.status, out: r.stdout || '', err: (r.stderr || '') + (r.error ? String(r.error) : '') }; };

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
// A section that throws is reported as one failed check; the following sections still run.
// MOTION_ONLY=<regular expression> runs only the sections whose names match (and start-up and carry,
// which build the project of the later sections).
const ONLY = process.env.MOTION_ONLY ? new RegExp(process.env.MOTION_ONLY) : null;
async function section(name, fn) {
  if (ONLY && name !== 'start-up' && name !== 'carry' && !ONLY.test(name)) return;
  try { await fn(); } catch (err) { failed++; console.log(`FAIL ${name}: the section stopped  ${err.message.split('\n')[0]}`); if (process.env.MOTION_STACK) console.log(err.stack); }
}
// Deep comparison of JSON values with a tolerance on numbers; returns the path of the first difference or null.
function differs(a, b, tol = 1e-9, where = '$') {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= tol ? null : `${where}: ${a} / ${b}`;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return a === b ? null : `${where}: ${JSON.stringify(a)} / ${JSON.stringify(b)}`;
  if (Array.isArray(a) !== Array.isArray(b)) return `${where}: array / object`;
  const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
  if (ka.join() !== kb.join()) return `${where}: keys ${ka.join()} / ${kb.join()}`;
  for (const k of ka) { const d = differs(a[k], b[k], tol, `${where}.${k}`); if (d) return d; }
  return null;
}

// ---- strict ASCII FBX 7.4 validator (independent of the editor's writer) ----------------------------------------
// Grammar: comment lines start with ';' and may only stand before the first node; a node line is
// `Name: values` or `Name: values {`; `}` closes a node; an array node is `Name: *N {` followed by one line
// `a: v1,...,vN` and `}`. Values are "strings" (no escapes), numbers, bare words (Y, N, T) and *N counts.
const TOKEN = /\s*(?:"([^"]*)"|\*(\d+)|([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)|([A-Za-z_][A-Za-z0-9_]*))\s*(,|$)/y;
const NUMBER = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
function tokens(text, ln, errors) {
  const out = [];
  if (!text) return out;
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const at = TOKEN.lastIndex, m = TOKEN.exec(text);
    if (!m || m.index !== at) { errors.push(`line ${ln}: bad value list "${text.slice(at, at + 40)}"`); break; }
    out.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? { count: +m[2] } : m[3] !== undefined ? +m[3] : { word: m[4] });
    if (!m[5]) break;
  }
  return out;
}
function parseFbx(text) {
  const errors = [], root = { name: '', props: [], children: [] }, stack = [root];
  let seenNode = false, comments = 0;
  text.replace(/\r\n/g, '\n').split('\n').forEach((raw, i) => {
    const ln = i + 1, s = raw.trim();
    if (!s) return;
    if (s.startsWith(';')) { if (seenNode) errors.push(`line ${ln}: comment after the first node`); comments++; return; }
    if (s === '}') {
      if (stack.length === 1) { errors.push(`line ${ln}: unmatched }`); return; }
      const n = stack.pop();
      if (n.array !== undefined && !n.values) errors.push(`line ${ln}: array node ${n.name} has no values`);
      return;
    }
    const m = /^([A-Za-z_][A-Za-z0-9_|]*):\s*(.*?)\s*(\{)?$/.exec(s);
    if (!m) { errors.push(`line ${ln}: not an FBX node line: ${s.slice(0, 60)}`); return; }
    const parent = stack[stack.length - 1];
    if (parent.array !== undefined) {
      if (m[1] !== 'a' || m[3] || parent.values) { errors.push(`line ${ln}: array ${parent.name} must hold one line "a: ..."`); return; }
      const v = m[2] === '' ? [] : m[2].split(',');
      if (v.some(x => !NUMBER.test(x.trim()))) errors.push(`line ${ln}: array ${parent.name} holds a value that is not a number`);
      parent.values = v.map(Number);
      if (parent.values.length !== parent.array) errors.push(`line ${ln}: array ${parent.name} declares ${parent.array} values and holds ${parent.values.length}`);
      return;
    }
    const props = tokens(m[2], ln, errors), node = { name: m[1], props, children: [], line: ln };
    if (props.length === 1 && props[0] && props[0].count !== undefined) { node.array = props[0].count; if (!m[3]) errors.push(`line ${ln}: array ${m[1]} without a body`); }
    parent.children.push(node);
    seenNode = true;
    if (m[3]) stack.push(node);
  });
  if (stack.length !== 1) errors.push(`${stack.length - 1} node(s) not closed`);
  return { root, errors, comments };
}
function validateFbx(text) {
  const { root, errors, comments } = parseFbx(text);
  const child = (n, name) => n && n.children.find(c => c.name === name);
  const kids = (n, name) => (n ? n.children.filter(c => c.name === name) : []);
  const P = (n, key) => { const p = child(n, 'Properties70'); const e = p && p.children.find(c => c.name === 'P' && c.props[0] === key); return e ? e.props.slice(4) : null; };
  const want = ['FBXHeaderExtension', 'GlobalSettings', 'Documents', 'References', 'Definitions', 'Objects', 'Connections', 'Takes'];
  const top = root.children.map(n => n.name).join();
  if (top !== want.join()) errors.push(`top-level sections ${top}`);
  if (!/^; FBX 7\.4\.0 project file\n/.test(text)) errors.push('the first line is not "; FBX 7.4.0 project file"');
  const objects = child(root, 'Objects'), conns = kids(child(root, 'Connections'), 'C');
  const byId = new Map();
  for (const o of objects ? objects.children : []) {
    const [id, name, sub] = o.props;
    if (!Number.isInteger(id) || id <= 0) { errors.push(`line ${o.line}: ${o.name} without a positive integer id`); continue; }
    if (typeof name !== 'string' || !name.includes('::') || typeof sub !== 'string') errors.push(`line ${o.line}: ${o.name} ${id} has no "Class::Name" and subclass`);
    if (byId.has(id)) errors.push(`line ${o.line}: id ${id} used twice`);
    byId.set(id, o);
  }
  // Definitions: the total is the sum of the type counts; each type count is the number of objects of the type.
  const defs = child(root, 'Definitions'), total = child(defs, 'Count'), types = kids(defs, 'ObjectType');
  const sum = types.reduce((a, t) => a + ((child(t, 'Count') || { props: [0] }).props[0]), 0);
  if (!total || total.props[0] !== sum) errors.push(`Definitions Count ${total && total.props[0]} differs from the sum of the object types ${sum}`);
  const counted = {};
  for (const o of byId.values()) counted[o.name] = (counted[o.name] || 0) + 1;
  counted.GlobalSettings = child(root, 'GlobalSettings') ? 1 : 0;
  for (const t of types) { const n = (child(t, 'Count') || { props: [NaN] }).props[0]; if (n !== (counted[t.props[0]] || 0)) errors.push(`Definitions ${t.props[0]}: Count ${n}, ${counted[t.props[0]] || 0} objects`); }
  for (const k of Object.keys(counted)) if (counted[k] && !types.some(t => t.props[0] === k)) errors.push(`object type ${k} is missing from Definitions`);
  // Connections: known ids, OO without and OP with a property name.
  const parents = new Map(), into = new Map();
  for (const c of conns) {
    const [kind, a, b, prop] = c.props;
    if (kind !== 'OO' && kind !== 'OP') { errors.push(`line ${c.line}: connection kind ${kind}`); continue; }
    if (!byId.has(a)) errors.push(`line ${c.line}: connection from unknown id ${a}`);
    if (b !== 0 && !byId.has(b)) errors.push(`line ${c.line}: connection to unknown id ${b}`);
    if (kind === 'OP' && typeof prop !== 'string') errors.push(`line ${c.line}: OP connection without a property`);
    if (kind === 'OO' && c.props.length !== 3) errors.push(`line ${c.line}: OO connection with a property`);
    if (!parents.has(a)) parents.set(a, []);
    parents.get(a).push({ kind, to: b, prop });
    if (!into.has(b)) into.set(b, []);
    into.get(b).push({ kind, from: a, prop });
  }
  const ofType = name => [...byId.values()].filter(o => o.name === name);
  for (const m of ofType('Model')) {
    const up = (parents.get(m.props[0]) || []).filter(x => x.kind === 'OO');
    if (up.length !== 1 || !(up[0].to === 0 || (byId.get(up[0].to) || {}).name === 'Model')) errors.push(`${m.props[1]}: needs exactly one parent model or the scene root`);
    if (!(into.get(m.props[0]) || []).some(x => x.kind === 'OO' && (byId.get(x.from) || {}).name === 'NodeAttribute')) errors.push(`${m.props[1]}: no NodeAttribute`);
  }
  for (const a of ofType('NodeAttribute')) if ((parents.get(a.props[0]) || []).length !== 1) errors.push(`${a.props[1]}: not attached to one model`);
  const stacks = ofType('AnimationStack'), layers = ofType('AnimationLayer');
  if (stacks.length !== 1 || layers.length !== 1 || layers[0].props[1] !== 'AnimLayer::BaseLayer') errors.push(`${stacks.length} animation stacks and ${layers.length} layers (one stack with BaseLayer expected)`);
  else if (!(parents.get(layers[0].props[0]) || []).some(x => x.kind === 'OO' && x.to === stacks[0].props[0])) errors.push('BaseLayer is not connected to the animation stack');
  // Curves: key counts, monotonic KeyTime, attribute arrays.
  const glob = child(root, 'GlobalSettings'), start = (P(glob, 'TimeSpanStart') || [NaN])[0], stop = (P(glob, 'TimeSpanStop') || [NaN])[0];
  if (stacks[0] && (P(stacks[0], 'LocalStop') || [NaN])[0] !== stop) errors.push('LocalStop of the animation stack differs from TimeSpanStop');
  const take = child(child(root, 'Takes'), 'Take'), local = take && child(take, 'LocalTime');
  if (!local || local.props[0] !== start || local.props[1] !== stop) errors.push('Takes LocalTime differs from TimeSpanStart / TimeSpanStop');
  let keys = null;
  for (const c of ofType('AnimationCurve')) {
    const id = c.props[0], kt = child(c, 'KeyTime'), kv = child(c, 'KeyValueFloat'), flags = child(c, 'KeyAttrFlags'), data = child(c, 'KeyAttrDataFloat'), refs = child(c, 'KeyAttrRefCount');
    if (!kt || !kv || !flags || !data || !refs || !kt.values || !kv.values) { errors.push(`curve ${id}: KeyTime, KeyValueFloat or a KeyAttr array is missing`); continue; }
    const n = kt.values.length;
    if (kv.values.length !== n) errors.push(`curve ${id}: ${n} key times and ${kv.values.length} values`);
    for (let i = 1; i < n; i++) if (!(kt.values[i] > kt.values[i - 1])) { errors.push(`curve ${id}: KeyTime not increasing at key ${i}`); break; }
    if (kt.values.some(x => !Number.isInteger(x))) errors.push(`curve ${id}: KeyTime holds a value that is not an integer`);
    if (kt.values[0] !== start || kt.values[n - 1] !== stop) errors.push(`curve ${id}: keys from ${kt.values[0]} to ${kt.values[n - 1]}, the file spans ${start} to ${stop}`);
    if (refs.values.reduce((a, x) => a + x, 0) !== n) errors.push(`curve ${id}: KeyAttrRefCount does not add up to ${n} keys`);
    if (flags.values.length !== refs.values.length || data.values.length !== 4 * flags.values.length) errors.push(`curve ${id}: KeyAttr arrays of inconsistent size`);
    keys = keys === null ? n : keys;
    if (n !== keys) errors.push(`curve ${id}: ${n} keys, other curves have ${keys}`);
    const up = (parents.get(id) || []);
    if (up.length !== 1 || up[0].kind !== 'OP' || !/^d\|[XYZ]$/.test(up[0].prop || '') || (byId.get(up[0].to) || {}).name !== 'AnimationCurveNode') errors.push(`curve ${id}: must feed one channel d|X, d|Y or d|Z of a curve node`);
  }
  // Curve nodes: one model property, the layer, three curves.
  const translated = [], rotated = [];
  for (const cn of ofType('AnimationCurveNode')) {
    const id = cn.props[0], up = parents.get(id) || [];
    const model = up.filter(x => x.kind === 'OP' && (byId.get(x.to) || {}).name === 'Model');
    if (model.length !== 1 || !['Lcl Translation', 'Lcl Rotation', 'Lcl Scaling'].includes(model[0].prop)) { errors.push(`curve node ${id}: not attached to one model property`); continue; }
    if (!up.some(x => x.kind === 'OO' && layers[0] && x.to === layers[0].props[0])) errors.push(`curve node ${id}: not in BaseLayer`);
    const chans = (into.get(id) || []).map(x => x.prop).sort().join();
    if (chans !== 'd|X,d|Y,d|Z') errors.push(`curve node ${id}: channels ${chans}`);
    const bone = byId.get(model[0].to).props[1].replace(/^Model::/, '');
    if (model[0].prop === 'Lcl Translation') translated.push(bone); else if (model[0].prop === 'Lcl Rotation') rotated.push(bone);
  }
  return { errors, comments, objects: byId.size, models: ofType('Model').length, curves: ofType('AnimationCurve').length, keys, translated, rotated, stop };
}
// The model property curves of one bone in an FBX text: { 'Lcl Rotation': { X: curve object id, ... } }.
function curveIds(text, bone) {
  const id = (new RegExp(`Model: (\\d+), "Model::${bone}"`).exec(text) || [])[1];
  const out = {};
  for (const m of text.matchAll(/C: "OP",(\d+),(\d+), "(Lcl [A-Za-z]+)"/g)) if (m[2] === id) out[m[3]] = { node: m[1] };
  for (const prop of Object.keys(out)) for (const m of text.matchAll(/C: "OP",(\d+),(\d+), "d\|([XYZ])"/g)) if (m[2] === out[prop].node) out[prop][m[3]] = m[1];
  return out;
}
// Adds `delta` to every key value of one AnimationCurve (an edit of the curves by another program).
function shiftCurve(text, curveId, delta) {
  const at = text.indexOf(`AnimationCurve: ${curveId},`), kv = text.indexOf('KeyValueFloat:', at), a = text.indexOf('a: ', kv) + 3, end = text.indexOf('\n', a);
  const values = text.slice(a, end).split(',').map(v => +(+v + delta).toFixed(6));
  return text.slice(0, a) + values.join(',') + text.slice(end);
}

// ---- helpers that run in the page (window.__t) ---------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, core = MotionEditor.internals, X = EXT12, S = e.io.store;
  const t = window.__t = { e, T, core, X, S, api: e.api, toasts: [] };
  t.t = t;
  S.on('toast', (msg, kind) => t.toasts.push(`${kind || 'info'}: ${msg}`));
  t.commit = () => S.commit('test');
  t.key = (key, opts = {}, target = document.body) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...opts }));
  // Types a value into a number field of a panel, as focus, typing and leaving the field do.
  t.type = (input, text) => { input.dispatchEvent(new Event('focus')); input.value = text; input.dispatchEvent(new Event('blur')); };
  t.change = (input, value) => { input.value = value; input.dispatchEvent(new Event('change', { bubbles: true })); };
  t.list = () => T.project.notifies.slice().sort((a, b) => a.f - b.f || (a.id < b.id ? -1 : 1)).map(n => `${n.name}@${n.f}+${n.dur}`).join(',');
  t.strip = () => {
    const p = T.project;
    for (const c of p.chars) for (const o of [c.channels, c.base]) for (const id of Object.keys(o)) if (X.isExtId(id)) delete o[id];
    p.tracks = []; p.notifies = []; p.drivers = { groups: [] };
  };
  t.card = id => document.querySelector(`.p-markers [data-notify="${id}"]`);
  // Page coordinates of a notify row of the timeline and of the given frames on it.
  t.row = (track, frames) => {
    const tl = e.tl;
    tl.vscroll = 0; tl.draw();
    const i = tl.rows.findIndex(r => r.lane && r.lane.id === 'notifies' && r.track === track), rect = tl.cv.getBoundingClientRect();
    if (i < 0) return null;
    return { y: rect.top + tl.rowY(i) + core.Hi / 2, x: Object.fromEntries(frames.map(f => [f, rect.left + tl.x(f)])), canvasY: tl.rowY(i) + core.Hi / 2, canvasX: Object.fromEntries(frames.map(f => [f, tl.x(f)])) };
  };
  // Notifies without their ids (ids are renewed when a clip is loaded).
  t.plain = (list = T.project.notifies) => JSON.parse(JSON.stringify(list.slice().sort((a, b) => a.f - b.f || (a.name < b.name ? -1 : 1)).map(({ id, ...rest }) => rest)));
  // The data of wrestler ci that the FBX block carries, in a form that can be compared.
  t.dataOf = ci => {
    const p = T.project, c = p.chars[ci], id = c.id, noId = ({ id: _, ...rest }) => rest;
    return JSON.parse(JSON.stringify({
      channels: c.channels, base: c.base, follow: c.follow || null,
      tracks: (p.tracks || []).filter(x => x.char === id).map(noId),
      notifies: (p.notifies || []).filter(n => n.char === undefined || n.char === id).map(noId),
      drivers: ((p.drivers || {}).groups || []).filter(g => g.char === id).map(noId),
      contacts: (p.contacts || []).filter(k => k.char === id).map(noId),
    }));
  };
  // The whole project in a form that can be compared: ids removed (a clip load renews them), the
  // wrestler-owned lists grouped by wrestler (each keeps its order), notifies and markers by frame.
  t.whole = () => {
    const p = T.project, noId = ({ id: _, ...rest }) => rest, ids = p.chars.map(c => c.id);
    const byChar = list => ids.flatMap(id => (list || []).filter(x => x.char === id)).map(noId);
    return JSON.parse(JSON.stringify({
      fps: p.fps, length: p.length, chars: p.chars.map(c => ({ id: c.id, channels: c.channels, base: c.base, follow: c.follow || null })),
      tracks: byChar(p.tracks), drivers: byChar((p.drivers || {}).groups), contacts: byChar(p.contacts), notifies: t.plain(),
      markers: (p.markers || []).map(noId).sort((a, b) => a.f - b.f),
    }));
  };
  // Adds the 1.2 data of design 6b to the current project and commits: tracks (override and additive),
  // FK before the solve (trunk) and after it (arm), translation (pelvis, head, hand), IK/FK blends,
  // notifies and a driver group.
  t.decorate = () => {
    const p = T.project, A = p.chars[0], B = p.chars[1];
    t.strip();
    A.channels['fk.spine_02.rot'] = { keys: [{ f: 10, v: [0, 0, 0] }, { f: 30, v: [20, 10, 5] }] };
    A.channels['fk.upperarm_r.rot'] = { keys: [{ f: 10, v: [0, 0, 0] }, { f: 30, v: [0, 15, 30] }] };
    A.channels['fk.pelvis.pos'] = { keys: [{ f: 0, v: [0, 0, 0] }, { f: 25, v: [0, 0, 2] }] };
    A.channels['fk.head.pos'] = { keys: [{ f: 0, v: [0, 0, 0] }, { f: 20, v: [3, 1, 0] }] };
    A.base['ikfk.arm_l'] = 40;
    A.channels['ikfk.leg_r'] = { keys: [{ f: 5, v: 0 }, { f: 25, v: 60 }] };
    B.channels['fk.spine_03.rot'] = { keys: [{ f: 0, v: [0, 0, 0] }, { f: 35, v: [-12, 6, 0] }] };
    B.channels['fk.hand_l.pos'] = { keys: [{ f: 5, v: [0, 0, 0] }, { f: 30, v: [0, 2.5, -1] }] };
    p.tracks = [
      { id: 'tA', name: 'Left reach', char: A.id, enabled: true, mute: false, solo: false, locked: false, mode: 'override', weight: 0.5,
        targets: ['hand_r.pos'], color: '#38bdf8',
        channels: { 'hand_r.pos': { keys: [{ f: 10, v: [10, 100, 20] }, { f: 30, v: [12, 90, 25] }] }, 'track.weight': { keys: [{ f: 10, v: 100 }, { f: 30, v: 50 }] } } },
      { id: 'tB', name: 'Knee bend', char: A.id, enabled: true, mute: false, solo: false, locked: false, mode: 'additive', weight: 1,
        targets: ['fk.calf_l.rot'], color: '#f472b6', channels: { 'fk.calf_l.rot': { keys: [{ f: 0, v: [0, 0, 0] }, { f: 40, v: [10, 0, 0] }] } } },
      { id: 'tC', name: 'Turn', char: B.id, enabled: true, mute: false, solo: false, locked: false, mode: 'additive', weight: 1,
        targets: ['root.yaw'], color: '#a3e635', channels: { 'root.yaw': { keys: [{ f: 0, v: 0 }, { f: 40, v: 10 }] } } },
    ];
    p.notifies = [
      { id: 'n1', f: 15, dur: 4, name: 'FootPlant_L', track: 'Left foot', class: '', payload: { properties: { volume: 0.5 } }, color: '#22c55e', char: A.id },
      { id: 'n2', f: 31, dur: 0, name: 'Impact', track: 'Notifies', class: '/Game/Notifies/BP_AN_Impact.BP_AN_Impact_C', payload: { strength: 2 }, color: '#f59e0b' },
      { id: 'n3', f: 8, dur: 12, name: 'GripWindow', track: 'Hands', class: '/Game/Notifies/BP_ANS_Window.BP_ANS_Window_C', payload: {}, color: '#38bdf8', char: B.id },
      { id: 'n4', f: p.length - 2, dur: 6, name: 'Recover', track: 'Notifies', class: '/Script/Nowhere.NoSuchNotify', payload: {}, color: '#f59e0b' },
    ];
    p.drivers = { groups: [{ id: 'g1', name: 'Left arm rig', enabled: true, char: A.id, script: '', scriptEnabled: true, trusted: false,
      primitives: [{ id: 'p1', name: 'Elbow L', type: 'rotator', anchor: { bone: 'hand_l', pos: [1, 2, 3] }, orient: [0, 10, 20], size: 20, axis: 'y', range: [-90, 90], value: 0,
        assign: [{ target: 'fk.lowerarm_l.rot', component: 1, scale: 1, offset: 0, from: 'value' }] }],
      channels: { 'prim.p1': { keys: [{ f: 10, v: 0 }, { f: 30, v: 25 }] } } }] };
    t.commit();
  };
  // Solve of every frame of a project on the UI thread: per frame, per wrestler { D, pos } (D: world
  // rotation relative to the rest rotation, pos: world position in cm).
  t.solveAll = (proj = T.project) => {
    const state = core.To(proj, T.rigs.map(r => r.rig)), out = [];
    for (let f = 0; f <= proj.length; f++) out.push(core.Eo(state, f, { diag: false }).poses.map(q => ({ D: q.D.map(x => Array.from(x)), pos: q.pos.map(x => Array.from(x)) })));
    return out;
  };
  // The pose of every bone of an FBX text on frames 0..length, read with the editor's own FBX loader and a
  // fresh instance of the character of wrestler ci (the reference of design 6b).
  t.filePoses = async (text, ci, length, fps) => {
    const loaded = await core.Nu('probe.fbx', new TextEncoder().encode(text).buffer), anim = loaded.animations[0];
    const inst = await core.kx(ci), restQ = T.rigs[ci].rig.skel.quat, mixer = new core.Il(inst.model), out = [];
    mixer.clipAction(anim).play();
    for (let f = 0; f <= length; f++) {
      mixer.setTime(Math.min(f / fps, Math.max(0, anim.duration - 1e-4)));
      inst.wrapper.updateMatrixWorld(true);
      const g = core.Ux(inst.bones);
      out.push({ D: g.quat.map((q, b) => core.ft(q, core.Tn(restQ[b]))), pos: g.pos.map(x => Array.from(x)) });
    }
    mixer.stopAllAction();
    return out;
  };
  t.qAngle = (a, b) => {
    const d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]) / ((Math.hypot(a[0], a[1], a[2], a[3]) * Math.hypot(b[0], b[1], b[2], b[3])) || 1);
    return 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI;
  };
  // Largest joint position (cm) and bone rotation (degrees) difference over every bone and frame.
  t.poseDiff = (a, b, ci, names = T.rigs[ci].rig.skel.names) => {
    let pos = 0, rot = 0, posAt = '', rotAt = '';
    const frames = Math.min(a.length, b.length);
    for (let f = 0; f < frames; f++) {
      const x = a[f][ci] || a[f], y = b[f][ci] || b[f];
      for (let k = 0; k < names.length; k++) {
        const d = Math.hypot(x.pos[k][0] - y.pos[k][0], x.pos[k][1] - y.pos[k][1], x.pos[k][2] - y.pos[k][2]), r = t.qAngle(x.D[k], y.D[k]);
        if (d > pos) { pos = d; posAt = `${names[k]}@${f}`; }
        if (r > rot) { rot = r; rotAt = `${names[k]}@${f}`; }
      }
    }
    return { pos, rot, posAt, rotAt, frames, bones: names.length };
  };
  // Records file downloads (the editor saves files through a temporary <a download> element).
  t.downloads = [];
  const click0 = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && this.href.startsWith('blob:')) { const entry = { name: this.download, text: null }; t.downloads.push(entry); fetch(this.href).then(r => r.text()).then(x => { entry.text = x; }); return; }
    return click0.call(this);
  };
}

async function openEditor(browser, url = fileUrl('MotionEditor.html'), size) {
  const page = await browser.newPage(url, size);
  await page.waitFor('window.__editor && window.__editor.api && window.__editor.ext12 && window.EXT12 && window.EXT12.notifies && window.EXT12.fbxRoundTrip');
  await page.call(installHelpers);
  return page;
}
// A real mouse event at page coordinates; `held` tells whether the left button is down during a move.
const mouse = (page, type, x, y, held = type === 'mousePressed', clickCount = type === 'mouseMoved' ? 0 : 1) =>
  page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !held ? 'none' : 'left', buttons: held ? 1 : 0, clickCount });
async function drag(page, x0, y0, x1, y1) {
  await mouse(page, 'mouseMoved', x0, y0);
  await mouse(page, 'mousePressed', x0, y0);
  await mouse(page, 'mouseMoved', (x0 + x1) / 2, (y0 + y1) / 2, true);
  await mouse(page, 'mouseMoved', x1, y1, true);
  await mouse(page, 'mouseReleased', x1, y1);
  await sleep(80);
}
// A real key press (keyDown, keyUp) at the focused page; modifiers 2 = Ctrl.
async function press(page, key, modifiers = 0) {
  const code = key.length === 1 ? 'Key' + key.toUpperCase() : key, vk = key.length === 1 ? key.toUpperCase().charCodeAt(0) : { Delete: 46, Escape: 27 }[key];
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, modifiers });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers });
  await sleep(80);
}
async function click(page, x, y) {
  await mouse(page, 'mouseMoved', x, y); await mouse(page, 'mousePressed', x, y); await mouse(page, 'mouseReleased', x, y);
  await sleep(80);
}
async function dblclick(page, x, y) {
  await mouse(page, 'mouseMoved', x, y);
  for (const n of [1, 2]) { await mouse(page, 'mousePressed', x, y, true, n); await mouse(page, 'mouseReleased', x, y, false, n); }
  await sleep(120);
}

fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const b = await Browser.launch({ port: PORT });
const knee = readProject('T_KneeTap_R_S');
let p = null, p2 = null, p3 = null;
try {
  p = await openEditor(b);

  // ---- start-up -------------------------------------------------------------------------------------
  await section('start-up', async () => {
    const boot = await p.call(() => ({
      ext: MotionEditor.extensions().map(x => ({ name: x.name.split(':')[0], ok: x.ok, error: x.error || '' })),
      tab: document.querySelector('nav.tabs [data-tab="markers"]').textContent,
      api: ['notifies', 'addNotify', 'updateNotify', 'removeNotify', 'copyNotifies', 'pasteNotifies', 'notifiesDoc', 'fbxRoundTrip'].filter(k => typeof window.__editor.api[k] !== 'function'),
      lane: EXT12.timelineLanes.list().map(l => l.id).join(),
    }));
    const mine = boot.ext.filter(x => /^1\.2 (notifies|FBX round trip)$/.test(x.name));
    ok('extensions "1.2 notifies" and "1.2 FBX round trip" started', mine.length === 2 && boot.ext.every(x => x.ok), boot.ext.map(x => `${x.name}: ${x.ok ? 'ok' : x.error}`).join('; '));
    ok('tab 7 "Markers & Notifies", NOTIFIES lane registered, API complete', boot.tab === 'Markers & Notifies' && boot.lane.split(',').includes('notifies') && boot.api.length === 0,
      `tab "${boot.tab}"; lanes ${boot.lane}; missing API ${boot.api.join(',') || 'none'}`);
    const rig = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
    ok('load character SK_Male', rig.bones.length === 23, `${rig.source}, ${rig.bones.length} bones`);
  });

  // ---- notifies: keyboard, undo, panel ---------------------------------------------------------------------
  await section('notifies: keyboard', async () => {
    const r = await p.call(async knee => {
      const { T, t, S, api } = window.__t, out = {};
      await api.setProject(knee);
      t.strip(); t.commit();
      document.querySelector('nav.tabs [data-tab="markers"]').click();
      window.__goto(12);
      let h = T.hIndex;
      t.key('n');
      out.n = [t.list(), T.hIndex - h, T.project.notifies[0].track, T.project.notifies[0].color];
      window.__goto(20); h = T.hIndex;
      t.key('N', { shiftKey: true });
      out.shiftN = [t.list(), T.hIndex - h];
      // Caps Lock: "N" without Shift is an instant notify; "n" with Shift is a state.
      window.__goto(26); t.key('N');
      window.__goto(28); t.key('n', { shiftKey: true });
      out.caps = t.list();
      // Typing in a field of the panel, Ctrl+N and Alt+N do not add notifies.
      const before = T.project.notifies.length, field = document.querySelector('.p-markers .ntf input.text, .p-markers input');
      out.field = !!field;
      if (field) t.key('n', {}, field);
      t.key('n', { ctrlKey: true }); t.key('n', { altKey: true });
      const area = document.createElement('textarea'); document.body.append(area); t.key('N', { shiftKey: true }, area); area.remove();
      out.guard = T.project.notifies.length - before;
      // One undo step per added notify.
      S.undo(); out.undo1 = t.list(); S.undo(); out.undo2 = t.list(); S.redo(); out.redo = t.list();
      out.toast = t.toasts.filter(x => /Notify (state )?added/.test(x)).length;
      // A held N (auto-repeat) adds no further notify; N on a button of a window that keeps its own keys
      // (data-own-keys, the script window of the drivers) adds none.
      const held = T.project.notifies.length;
      t.key('n', { repeat: true }); t.key('N', { shiftKey: true, repeat: true });
      out.repeat = T.project.notifies.length - held;
      const own = document.createElement('div'), button = document.createElement('button');
      own.setAttribute('data-own-keys', ''); own.append(button); document.body.append(own);
      t.key('n', {}, button); own.remove();
      let win = null;
      if (api.drivers) {
        const g = api.drivers.addGroup(0, { name: 'Keys' }), gid = typeof g === 'string' ? g : g && (g.id || g.gid);
        api.drivers.openScript(gid || api.drivers.groups().at(-1).id);
        win = document.querySelector('.drv-win button');
        if (win) t.key('n', {}, win);
        api.drivers.closeScript();
        T.project.drivers.groups = []; t.commit();
      }
      out.own = { n: T.project.notifies.length - held, win: !!win };
      return out;
    }, knee);
    ok('N adds an instant notify at the playhead (one undo step)', r.n[0] === 'Notify@12+0' && r.n[1] === 1 && r.n[2] === 'Notifies', `${r.n[0]}, history +${r.n[1]}, track ${r.n[2]}`);
    ok('Shift+N adds a notify state of 10 frames (one undo step)', r.shiftN[0] === 'Notify@12+0,NotifyState@20+10' && r.shiftN[1] === 1, r.shiftN[0]);
    ok('N and Shift+N do not depend on the letter case', r.caps === 'Notify@12+0,NotifyState@20+10,Notify 2@26+0,NotifyState 2@28+10', r.caps);
    ok('no notify while typing in a field or with Ctrl / Alt', r.field && r.guard === 0, `${r.guard} notifies added by typing`);
    ok('a held N or Shift+N adds no notify on auto-repeat', r.repeat === 0, `${r.repeat} notifies added by auto-repeat`);
    ok('N on a button of the script window (data-own-keys) adds no notify', r.own.n === 0 && r.own.win, `${r.own.n} added; script window button found ${r.own.win}`);
    ok('undo and redo of added notifies', r.undo1 === 'Notify@12+0,NotifyState@20+10,Notify 2@26+0' && r.undo2 === 'Notify@12+0,NotifyState@20+10' && r.redo === r.undo1 && r.toast >= 4, `undo ${r.undo1} | ${r.undo2}; redo ${r.redo}`);
  });

  await section('notifies: names end before the next notify', async () => {
    const r = await p.call(async knee => {
      const { T, t, api } = window.__t, tl = window.__editor.tl, long = 'A_very_long_notify_name_that_runs_on';
      await api.setProject(knee);
      t.strip();
      T.project.notifies = [
        { id: 'a', f: 10, dur: 0, name: long, track: 'Notifies', class: '', payload: {}, color: '#f59e0b' },
        { id: 'b', f: 13, dur: 0, name: long + '_2', track: 'Notifies', class: '', payload: {}, color: '#f59e0b' },
        { id: 's', f: 16, dur: 6, name: 'State', track: 'Notifies', class: '', payload: {}, color: '#38bdf8' },
      ];
      t.commit();
      document.querySelector('nav.tabs [data-tab="markers"]').click();
      await new Promise(r => setTimeout(r, 50));
      // the names as the lane draws them: text, x and width
      const g = tl.cv.getContext('2d'), fill0 = CanvasRenderingContext2D.prototype.fillText, drawn = [];
      g.fillText = function (text, x, y, ...rest) { drawn.push({ text: String(text), x, w: this.measureText(String(text)).width }); return fill0.call(this, text, x, y, ...rest); };
      try { tl.draw(); } finally { delete g.fillText; }
      const label = f => drawn.find(d => Math.abs(d.x - (tl.x(f) + 9)) < 0.5 && d.text.startsWith('A_'));
      const a = label(10), b = label(13);
      return { a: a ? a.x + a.w : null, b: b ? b.x + b.w : null, ta: a && a.text, x10: tl.x(10), x13: tl.x(13), x16: tl.x(16) };
    }, knee);
    ok('the name of an instant notify ends before the next notify of its row', r.x13 - r.x10 < 124 && r.a !== null && r.a <= r.x13 && r.b !== null && r.b <= r.x16,
      `“${r.ta}” ends at ${r.a && r.a.toFixed(1)} (next notify at ${r.x13.toFixed(1)}); the second ends at ${r.b && r.b.toFixed(1)} (state at ${r.x16.toFixed(1)})`);
  });

  await section('notifies: timeline rows', async () => {
    const setup = await p.call(async knee => {
      const { T, t, S, api } = window.__t;
      await api.setProject(knee);
      t.strip();
      // Frames inside the clip (48 frames).
      T.project.notifies = [
        { id: 'i1', f: 10, dur: 0, name: 'Hit', track: 'Notifies', class: '', payload: {}, color: '#f59e0b' },
        { id: 's1', f: 24, dur: 8, name: 'Window', track: 'Notifies', class: '', payload: {}, color: '#38bdf8' },
        { id: 'f1', f: 40, dur: 0, name: 'Step', track: 'Feet', class: '', payload: {}, color: '#22c55e', char: 'A' },
      ];
      t.commit();
      document.querySelector('nav.tabs [data-tab="markers"]').click();
      window.prompt = () => 'Hit_Renamed';
      const rows = window.__editor.tl.rows.filter(r => r.lane && r.lane.id === 'notifies').map(r => r.label);
      return { rows, row: t.row('Notifies', [10, 18, 32, 37, 44]), feet: t.row('Feet', [40]), h: T.hIndex, length: T.project.length };
    }, knee);
    ok('one notify row per track at the top of the timeline', setup.rows.join() === 'Notifies,Feet' && setup.row && setup.feet && setup.row.y < setup.feet.y, `rows ${setup.rows.join(', ')}`);
    const { y, x } = setup.row;
    // Drag an instant notify from frame 10 to frame 18, then the end of the state from frame 32 to 37.
    await drag(p, x[10], y, x[18], y);
    const moved = await p.call(() => { const { T, t } = window.__t; return { list: t.list(), h: T.hIndex, sel: window.EXT12.notifies.selected, frame: T.frame }; });
    await drag(p, x[32], y, x[37], y);
    const ended = await p.call(() => { const { T, t } = window.__t; return { list: t.list(), h: T.hIndex }; });
    ok('drag moves an instant notify (one undo step)', moved.list === 'Hit@18+0,Window@24+8,Step@40+0' && moved.h === setup.h + 1 && moved.sel === 'i1', `${moved.list}; history +${moved.h - setup.h}`);
    ok('drag of the end of a state changes its duration (one undo step)', ended.list === 'Hit@18+0,Window@24+13,Step@40+0' && ended.h === moved.h + 1, ended.list);
    const undone = await p.call(() => { const { S, t } = window.__t; S.undo(); const a = t.list(); S.undo(); const b = t.list(); S.redo(); S.redo(); return [a, b, t.list()]; });
    ok('undo of the two drags', undone[0] === 'Hit@18+0,Window@24+8,Step@40+0' && undone[1] === 'Hit@10+0,Window@24+8,Step@40+0' && undone[2] === ended.list, undone.join(' | '));
    // A click on a notify selects it and moves the playhead to it.
    await mouse(p, 'mouseMoved', x[18], y); await mouse(p, 'mousePressed', x[18], y); await mouse(p, 'mouseReleased', x[18], y); await sleep(80);
    const clicked = await p.call(() => ({ frame: window.__t.T.frame, sel: window.EXT12.notifies.selected, card: !!document.querySelector('.p-markers .ntf.sel[data-notify="i1"]') }));
    ok('click selects a notify, shows its card and moves the playhead', clicked.frame === 18 && clicked.sel === 'i1' && clicked.card, `frame ${clicked.frame}, selected ${clicked.sel}`);
    // Double-click: rename (prompt) on a notify, add on an empty spot of the row.
    await dblclick(p, x[18], y);
    await dblclick(p, x[44], y);
    const dbl = await p.call(() => { const n = window.__t.T.project.notifies.find(m => m.f === 44); return { list: window.__t.t.list(), track: n ? n.track : null }; });
    ok('double-click renames a notify and adds one on an empty spot', dbl.list === 'Hit_Renamed@18+0,Window@24+13,Step@40+0,Notify@44+0' && dbl.track === 'Notifies', dbl.list);
    // Ctrl+C / Ctrl+V while the rows have the focus, Delete and Escape.
    await mouse(p, 'mouseMoved', setup.feet.x[40], setup.feet.y); await mouse(p, 'mousePressed', setup.feet.x[40], setup.feet.y); await mouse(p, 'mouseReleased', setup.feet.x[40], setup.feet.y); await sleep(80);
    const keys = await p.call(() => {
      const { T, t, S } = window.__t, out = {};
      const h = T.hIndex;
      t.key('c', { ctrlKey: true });
      window.__goto(46);
      t.key('v', { ctrlKey: true });
      const pasted = T.project.notifies.find(n => n.f === 46) || {};
      out.paste = [t.list(), T.hIndex - h, pasted.track, pasted.char];
      out.sel = window.EXT12.notifies.selected === pasted.id;
      t.key('Delete');
      out.del = t.list();
      S.undo(); out.undo = t.list();
      window.EXT12.notifies.select(T.project.notifies[0].id);
      t.key('Escape');
      out.esc = window.EXT12.notifies.selected;
      return out;
    });
    ok('Ctrl+C / Ctrl+V on the notify rows copy the selected notify and paste it at the playhead', keys.paste[0] === 'Hit_Renamed@18+0,Window@24+13,Step@40+0,Notify@44+0,Step@46+0' && keys.paste[1] === 1 && keys.paste[2] === 'Feet' && keys.paste[3] === 'A' && keys.sel, keys.paste.join(' / '));
    ok('Delete removes the selected notify (undo restores it); Escape clears the selection', keys.del === 'Hit_Renamed@18+0,Window@24+13,Step@40+0,Notify@44+0' && keys.undo === keys.paste[0] && keys.esc === null, `${keys.del} | ${keys.undo}`);
    // The rows draw the notifies: the diamond of "Step" on frame 40 has its colour.
    const px = await p.call(row => { const g = window.__editor.tl.ctx, r = window.devicePixelRatio || 1; window.__editor.tl.draw(); return Array.from(g.getImageData(Math.round((row.canvasX[40] + 4) * r), Math.round(row.canvasY * r), 1, 1).data); }, setup.feet);
    ok('the NOTIFIES rows are painted', Math.abs(px[0] - 0x22) < 40 && Math.abs(px[1] - 0xc5) < 40 && Math.abs(px[2] - 0x5e) < 40, `pixel of the diamond rgb(${px.slice(0, 3).join(',')})`);
  });

  await section('notifies: panel', async () => {
    const r = await p.call(async () => {
      const { T, t, S, X } = window.__t, out = {}, N = X.notifies, wait = () => new Promise(res => setTimeout(res, 30));
      const id = T.project.notifies.find(n => n.name === 'Window').id;
      N.select(id); await wait();
      out.fields = !!t.card(id) && ['.contact-head input.text', 'textarea.code', 'select'].every(s => t.card(id).querySelector(s));
      let h = T.hIndex;
      t.change(t.card(id).querySelector('.contact-head input.text'), 'GripWindow'); await wait();
      t.type(t.card(id).querySelectorAll('.contact-head .num input')[0], '30'); await wait();
      t.type(t.card(id).querySelectorAll('.contact-head .num input')[1], '6'); await wait();
      const kv = [...t.card(id).querySelectorAll('.contact-body .kv')];
      t.change(kv.find(k => k.textContent.startsWith('Notify track')).querySelector('input'), 'Hands'); await wait();
      t.change(t.card(id).querySelector('.contact-body select'), 'B'); await wait();
      t.change([...t.card(id).querySelectorAll('.contact-body .kv')].find(k => /class path/.test(k.textContent)).querySelector('input'), '/Game/Notifies/BP_ANS_Window.BP_ANS_Window_C'); await wait();
      t.change(t.card(id).querySelector('textarea.code'), '{ "properties": { "grip": "left" }, "note": "ü" }'); await wait();
      const n = () => T.project.notifies.find(x => x.id === id);
      out.edited = JSON.parse(JSON.stringify(n()));
      out.steps = T.hIndex - h;
      // Invalid input: a payload that is not JSON or not an object, and a class path of the wrong form.
      h = T.hIndex; t.toasts.length = 0;
      t.change(t.card(id).querySelector('textarea.code'), '{ "grip": '); await wait();
      t.change(t.card(id).querySelector('textarea.code'), '[1, 2]'); await wait();
      out.badJson = { payload: JSON.stringify(n().payload), steps: T.hIndex - h, toasts: t.toasts.filter(x => x.startsWith('error:')).length, marked: t.card(id).querySelector('textarea.code').classList.contains('bad') };
      t.change([...t.card(id).querySelectorAll('.contact-body .kv')].find(k => /class path/.test(k.textContent)).querySelector('input'), 'BP_Thing'); await wait();
      out.badClass = { cls: n().class, warn: t.toasts.some(x => x.startsWith('warn:') && /class path/.test(x)) };
      S.undo(); out.undoClass = n().class;
      // Add / delete buttons of the section.
      h = T.hIndex; window.__goto(36);
      const sec = document.querySelector('.p-markers .ntf-sec'), btn = label => [...sec.querySelectorAll('button')].find(x => x.textContent.trim() === label);
      btn('Notify').click(); btn('Notify state').click();
      out.added = [t.list(), T.hIndex - h];
      t.card(T.project.notifies.find(x => x.f === 36 && x.dur === 0).id).querySelector('button[title="Delete notify"]').click();
      out.afterDelete = t.list();
      out.head = document.querySelector('.p-markers .insp-head b').textContent;
      return out;
    });
    const e = r.edited;
    ok('panel edits name, frame, duration, track, wrestler, class path and payload (one undo step each)', r.fields && e.name === 'GripWindow' && e.f === 30 && e.dur === 6 && e.track === 'Hands' && e.char === 'B'
      && e.class === '/Game/Notifies/BP_ANS_Window.BP_ANS_Window_C' && JSON.stringify(e.payload) === '{"properties":{"grip":"left"},"note":"ü"}' && r.steps === 7, `${JSON.stringify(e)}; ${r.steps} undo steps`);
    ok('invalid payload JSON: error toast, field marked, data and history unchanged', r.badJson.payload === '{"properties":{"grip":"left"},"note":"ü"}' && r.badJson.steps === 0 && r.badJson.toasts === 2 && r.badJson.marked, JSON.stringify(r.badJson));
    ok('class path of the wrong form: warning toast, text kept, undoable', r.badClass.cls === 'BP_Thing' && r.badClass.warn && r.undoClass === '/Game/Notifies/BP_ANS_Window.BP_ANS_Window_C', JSON.stringify(r.badClass));
    ok('Notify / Notify state buttons and the delete button of a card', /(^|,)Notify( \d+)?@36\+0/.test(r.added[0]) && /NotifyState( \d+)?@36\+10/.test(r.added[0]) && r.added[1] === 2 && !/(^|,)Notify( \d+)?@36\+0/.test(r.afterDelete) && /NotifyState( \d+)?@36\+10/.test(r.afterDelete) && r.head === 'Markers & Notifies',
      `${r.added[0]} -> ${r.afterDelete}; panel title "${r.head}"`);
  });

  // Review finding: a press on a NOTIFIES row that does not take a notify (a scrub of the base timeline,
  // the label) must not make Ctrl+V paste notifies instead of the copied keys.
  await section('notifies: Ctrl+V after a scrub on the notify rows (real input)', async () => {
    const geo = await p.call(async knee => {
      const { T, t, api, e, core } = window.__t;
      await api.setProject(knee);
      t.strip();
      T.project.notifies = [{ id: 'k1', f: 5, dur: 0, name: 'Hit', track: 'Notifies', class: '', payload: {}, color: '#f59e0b' }];
      t.commit();
      document.querySelector('nav.tabs [data-tab="animate"]').click();
      await new Promise(r => setTimeout(r, 100));
      api.copyNotifies();                                          // the shared clipboard also holds notifies (older)
      const tl = e.tl; tl.vscroll = 0; tl.draw();
      const rect = tl.cv.getBoundingClientRect(), pi = tl.rows.findIndex(r => r.g === 'pelvis' && r.ci === 0), ni = tl.rows.findIndex(r => r.lane && r.lane.id === 'notifies');
      const keyed = ['pelvis.pos', 'pelvis.rot'].every(id => T.project.chars[0].channels[id].keys.some(k => k.f === 10));
      return { pelvisY: rect.top + tl.rowY(pi) + core.Hi / 2, rowY: rect.top + tl.rowY(ni) + core.Hi / 2, label: rect.left + 30, x: Object.fromEntries([5, 10, 30].map(f => [f, rect.left + tl.x(f)])), keyed, tab: T.tab };
    }, knee);
    // Values of the two pelvis channels of wrestler A at frame f, and the list of notifies.
    const state = f => p.call(f => { const { T, t } = window.__t, c = T.project.chars[0].channels;
      return { at: ['pelvis.pos', 'pelvis.rot'].map(id => { const k = c[id].keys.find(x => x.f === f); return k ? JSON.stringify(k.v) : null; }), frame: T.frame, list: t.list(), sel: window.EXT12.notifies.selected,
        warn: window.__t.toasts.filter(x => x.startsWith('warn:')).join(' | ') }; }, f);
    const reset = () => p.call(knee => { const { T, t, api } = window.__t; T.project.chars[0].channels['pelvis.pos'].keys = T.project.chars[0].channels['pelvis.pos'].keys.filter(k => k.f !== 30 && k.f !== 20 && k.f !== 5);
      T.project.chars[0].channels['pelvis.rot'].keys = T.project.chars[0].channels['pelvis.rot'].keys.filter(k => k.f !== 30 && k.f !== 20 && k.f !== 5); t.commit(); window.__t.toasts.length = 0; });
    await reset();
    const src = (await state(10)).at;
    // 1. key of the Pelvis row, Ctrl+C, press on the empty part of the Notifies row (scrub to 30), Ctrl+V.
    await click(p, geo.x[10], geo.pelvisY); await press(p, 'c', 2);
    await click(p, geo.x[30], geo.rowY);
    const scrub = await state(30);
    await press(p, 'v', 2);
    const row = await state(30);
    ok('Ctrl+V after a scrub on an empty part of the notify row pastes the copied keys', geo.keyed && geo.tab === 'animate' && scrub.frame === 30 && row.at.every((v, i) => v !== null && v === src[i]) && row.list === 'Hit@5+0' && !row.warn,
      `keys at 30: ${row.at.join(' / ')} (copied ${src.join(' / ')}); notifies ${row.list}; warnings ${row.warn || 'none'}`);
    // 2. the same after a press on the label of the row.
    await reset();
    await click(p, geo.x[10], geo.pelvisY); await press(p, 'c', 2);
    await p.call(() => window.__goto(20));
    await click(p, geo.label, geo.rowY); await press(p, 'v', 2);
    const label = await state(20);
    ok('Ctrl+V after a press on the label of the notify row pastes the copied keys', label.at.every((v, i) => v !== null && v === src[i]) && label.list === 'Hit@5+0' && !label.warn, `keys at 20: ${label.at.join(' / ')}; notifies ${label.list}`);
    // 3. a click on a notify gives the rows the focus: Ctrl+C copies it, Ctrl+V pastes it at the playhead (keys untouched).
    await reset();
    await click(p, geo.x[5], geo.rowY); await press(p, 'c', 2);
    await p.call(() => window.__goto(30));
    await press(p, 'v', 2);
    const own = await state(30);
    ok('Ctrl+C / Ctrl+V after a click on a notify copy and paste the notify (real input)', own.list === 'Hit@5+0,Hit@30+0' && own.at.every(v => v === null), `notifies ${own.list}; keys at 30: ${own.at.join(' / ')}`);
    // 4. keys copied after the notifies win, even with the focus on the notify rows.
    await p.call(knee => { const { T, t } = window.__t; T.project.notifies = T.project.notifies.filter(n => n.f === 5); t.commit(); });
    await reset();
    await click(p, geo.x[10], geo.pelvisY); await press(p, 'c', 2);
    await click(p, geo.x[5], geo.rowY);                         // selects "Hit" and moves the playhead to 5
    await press(p, 'v', 2);
    const newer = await state(5);
    ok('Ctrl+V on the notify rows pastes keys when they were copied after the notifies', newer.sel === 'k1' && newer.frame === 5 && newer.at.every((v, i) => v !== null && v === src[i]) && newer.list === 'Hit@5+0', `selected ${newer.sel}; keys at 5: ${newer.at.join(' / ')}; notifies ${newer.list}`);
  });

  // Review finding: a notify state on the last frame was exported as a state of duration 0.
  await section('notifies: states stay inside the clip', async () => {
    const r = await p.call(async knee => {
      const { T, t, S, api } = window.__t, out = {}, L = () => T.project.length;
      await api.setProject(knee);
      t.strip(); t.commit();
      out.length = L();
      // Shift+N on the last frame: no room for a state, nothing added, a warning; three frames before the end: a 3-frame state.
      window.__goto(L()); let h = T.hIndex; t.toasts.length = 0;
      t.key('N', { shiftKey: true });
      out.last = { list: t.list(), steps: T.hIndex - h, warn: t.toasts.some(x => x.startsWith('warn:') && /needs at least one frame/.test(x)) };
      window.__goto(L() - 3); h = T.hIndex; t.toasts.length = 0;
      t.key('N', { shiftKey: true });
      out.near = { list: t.list(), steps: T.hIndex - h, toast: t.toasts.find(x => /Notify state added/.test(x)) || '' };
      window.__goto(L()); t.key('n');                            // an instant notify on the last frame is fine
      out.instant = t.list();
      // API and panel paths: add shortens, update keeps the state inside the clip.
      const a = api.addNotify({ f: L() - 2, dur: 10, name: 'Late' }), none = api.addNotify({ f: L(), dur: 4, name: 'NoRoom' });
      const m = api.addNotify({ f: 30, dur: 4, name: 'Mid' }), u1 = api.updateNotify(m.id, { dur: 30 });
      api.updateNotify(m.id, { dur: 5 });
      const u2 = api.updateNotify(m.id, { f: L() });
      out.api = { add: `${a.f}+${a.dur}`, none, u1: `${u1.f}+${u1.dur}`, u2: `${u2.f}+${u2.dur}` };
      // Export of states that lie after the end (the clip was shortened after they were placed).
      T.project.notifies = [
        { id: 'e1', f: L(), dur: 6, name: 'AtEnd', track: 'Notifies', class: '', payload: {}, color: '#f59e0b' },
        { id: 'e2', f: L() - 1, dur: 6, name: 'Over', track: 'Notifies', class: '', payload: {}, color: '#f59e0b' },
        { id: 'e3', f: L() - 10, dur: 4, name: 'Inside', track: 'Notifies', class: '', payload: {}, color: '#f59e0b' },
      ];
      t.commit();
      out.exports = [];
      for (const step of [1, 2]) {
        const ex = await api.exportClip({ step });
        out.exports.push({ step, frames: ex.meta.frameCount, sidecar: ex.files[ex.meta.notifiesFile],
          entries: Object.fromEntries(ex.meta.notifies.map(n => [n.name, `${n.type} ${n.duration > 0 ? '>0' : '0'} f${n.frame}+${n.durationFrames}${n.clamped ? ' clamped' : ''} src+${n.sourceDurationFrames}`])) });
      }
      // The panel and Bake & Export name the notifies that end after the clip.
      document.querySelector('nav.tabs [data-tab="markers"]').click();
      await new Promise(res => setTimeout(res, 150));
      out.cards = document.querySelectorAll('.p-markers .ntf .ntf-warn').length;
      document.querySelector('nav.tabs [data-tab="bake"]').click();
      await new Promise(res => setTimeout(res, 250));
      out.bake = [...document.querySelectorAll('.p-bake .ntf-warn')].map(x => x.textContent).join(' ');
      return out;
    }, knee);
    const L = r.length;
    ok('Shift+N on the last frame adds no state (warning, no undo step); near the end the state ends on the last frame', r.last.list === '' && r.last.steps === 0 && r.last.warn && r.near.list === `NotifyState@${L - 3}+3` && r.near.steps === 1 && /3 frames, up to the last frame/.test(r.near.toast)
      && r.instant === `NotifyState@${L - 3}+3,Notify@${L}+0`, `last frame: "${r.last.list}", warning ${r.last.warn}; ${r.near.list} "${r.near.toast}"; ${r.instant}`);
    ok('API: a state is shortened to the clip, refused on the last frame; a new start or duration keeps it inside', r.api.add === `${L - 2}+2` && r.api.none === null && r.api.u1 === `30+${L - 30}` && r.api.u2 === `${L - 5}+5`, JSON.stringify(r.api));
    const [e1, e2] = r.exports;
    ok('export: a state that starts at the end is an instant notify; one that ends after it is limited to the last frame', e1.entries.AtEnd === `notify 0 f${L}+0 clamped src+6` && e1.entries.Over === `state >0 f${L - 1}+1 clamped src+6` && e1.entries.Inside === `state >0 f${L - 10}+4 src+4`
      && e2.entries.AtEnd === `notify 0 f${(e2.frames - 1)}+0 clamped src+6` && /^state >0 f\d+\+\d+ clamped src\+6$/.test(e2.entries.Over) && e2.entries.Inside === `state >0 f${(L - 10) / 2}+2 src+4`,
      `step 1: ${Object.values(e1.entries).join('; ')} | step 2: ${Object.values(e2.entries).join('; ')}`);
    const decoded = r.exports.map(x => run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), write(`export/end_step${x.step}.notifies.json`, x.sidecar)]));
    const late = JSON.parse(e1.sidecar); late.notifies.find(n => n.name === 'Over').durationFrames = 6;
    const lateRun = run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), write('export/end_late.notifies.json', JSON.stringify(late))]);
    ok('tools/notifies_decode.py accepts both sidecars and refuses durationFrames after the last frame', decoded.every(d => d.code === 0) && lateRun.code === 1 && /durationFrames" 6 from frame \d+ ends after the last frame/.test(lateRun.err),
      decoded.map(d => d.code === 0 ? d.out.trim().split('\n').pop() : d.err.trim().split('\n').pop()).join(' | ') + ` | edited: exit ${lateRun.code}`);
    ok('the panel and Bake & Export name the notifies that end after the clip', r.cards === 2 && /2 notifies end after the last frame/.test(r.bake), `${r.cards} card notes; "${r.bake}"`);
    // The import scripts: a state without time left in the sequence (a hand-edited file) becomes an instant notify with a warning.
    const py = write('unreal/zero_state.py', [
      'import json, os, sys',
      `sys.path.insert(0, ${JSON.stringify(TESTS)})`,
      'import unreal_mock as unreal',
      `src = open(${JSON.stringify(path.join(ANIM, 'tools', 'unreal_import_wrestling.py'))}, encoding="utf-8").read()`,
      'a, b = src.index("# ---- Motion Editor notifies: begin"), src.index("# ---- Motion Editor notifies: end")',
      'ns = {"json": json, "os": os, "unreal": unreal}',
      'exec(compile(src[a:b], "notify-block", "exec"), ns)',
      'seq = unreal.AnimSequence("/Game/T_Zero", 1.6)',
      'made = ns["add_notifies"](seq, [{"name": "AtEnd", "type": "state", "time": 1.6, "duration": 0.2, "track": "Notifies"}, {"name": "Window", "type": "state", "time": 1.0, "duration": 0.3, "track": "Notifies"}], "A")',
      'print(json.dumps({"made": made, "events": [[e["kind"], e["time"], e["duration"], e["class"]] for e in seq.tracks.get("ME_Notifies", [])], "warnings": unreal.WARNINGS}))',
    ].join('\n') + '\n');
    const z = run(PY, ['-B', py]), zr = z.code === 0 ? JSON.parse(z.out.trim().split('\n').pop()) : null;
    ok('Unreal notify block: a state with no time left in the sequence is added as an instant notify (warning)', zr && zr.made === 2 && JSON.stringify(zr.events) === '[["state",1,0.3,"AnimNotify_PlayMontageNotifyWindow"],["notify",1.6,0,"AnimNotify_PlayMontageNotify"]]'
      && zr.warnings.some(w => /AtEnd has no duration inside the sequence/.test(w)), zr ? JSON.stringify(zr.events) : z.err.trim().split('\n').pop());
  });

  // ---- carried through the clip operations ------------------------------------------------------------------
  let decorated = null;
  await section('carry', async () => {
    const r = await p.call(async knee => {
      const { T, t, e, api } = window.__t, out = {}, lib = e.io.clips.library;
      await api.setProject(knee);
      t.decorate();
      out.project = api.project();
      const want = out.want = t.plain();
      api.saveToLibrary('NTF clip');
      const saved = () => lib.user.find(c => c.name === 'NTF clip');
      out.lib = JSON.stringify(saved().notifies.map(n => [n.name, n.char]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
      e.io.clips.quickLoad(lib.builtin[0]);
      out.stale = T.project.notifies.length;
      e.io.clips.quickLoad(saved());
      out.quick = t.plain();
      out.ids = new Set(T.project.notifies.map(n => n.id)).size === T.project.notifies.length && !T.project.notifies.some(n => ['n1', 'n2', 'n3', 'n4'].includes(n.id));
      e.io.clips.quickLoad(lib.builtin[0]);
      e.io.clips.quickLoad(saved(), { asCopy: true });
      out.copy = t.plain();
      // Insert at frame 20: the timeline's notifies after 20 move, the clip's arrive with every field.
      await api.setProject(out.project);
      const len = Math.round(saved().length);
      window.__goto(20);
      e.io.clips.insertClip(saved());
      out.insert = { len, list: t.list(), fields: t.plain().filter(n => n.name === 'FootPlant_L').map(n => [n.f, n.track, n.class, JSON.stringify(n.payload), n.color, n.char].join('|')),
        unique: new Set(T.project.notifies.map(n => n.id)).size === T.project.notifies.length };
      // Retime: the clip on a 60 fps timeline.
      e.io.clips.quickLoad(lib.builtin[0]);
      T.project.fps = 60; t.commit();
      e.io.clips.quickLoad(saved());
      out.at60 = t.list();
      // Mirror: left/right words of names and track names are swapped; class, payload and wrestler stay.
      await api.setProject(out.project);
      const m = api.mirrorProject(api.project());
      out.mirror = m.notifies.map(n => `${n.name}/${n.track}/${n.char || '-'}/${n.class.split('.').pop()}`).join(',');
      const h = T.hIndex;
      e.ext.mirrorCurrent();
      out.mirrorUi = [t.list(), T.project.notifies.map(n => n.track).join(), T.hIndex - h];
      e.ext.mirrorCurrent();
      out.back = t.plain();
      return out;
    }, knee);
    decorated = r.project;
    const dq = differs(r.want, r.quick), dc = differs(r.want, r.copy), db = differs(r.want, r.back);
    ok('carry: library clip and Quick Load keep every field; ids renewed; nothing stale', r.lib === '[["FootPlant_L",0],["GripWindow",1],["Impact",null],["Recover",null]]' && r.stale === 0 && !dq && r.ids && !dc,
      dq || dc || `library entries ${r.lib}; Quick Load and Open Copy restore ${r.want.length} notifies with every field`);
    const s = r.insert.len + 1;
    ok('carry: Insert shifts later notifies and adds the clip\'s notifies with all fields', r.insert.unique && r.insert.list.includes(`FootPlant_L@${15 + 20}+4`) && r.insert.list.includes(`Impact@${31 + s}+0`) && r.insert.list.includes('Impact@51+0')
      && r.insert.fields.includes(`35|Left foot||{"properties":{"volume":0.5}}|#22c55e|A`), `${r.insert.list}`);
    ok('carry: retimed from 30 to 60 fps', r.at60.startsWith('GripWindow@16+24,FootPlant_L@30+8,Impact@62+0'), r.at60);
    ok('carry: mirror swaps left/right in notify names and tracks', r.mirror === 'GripWindow/Hands/B/BP_ANS_Window_C,FootPlant_R/Right foot/A/,Impact/Notifies/-/BP_AN_Impact_C,Recover/Notifies/-/NoSuchNotify'
      && r.mirrorUi[1].split(',').includes('Right foot') && r.mirrorUi[2] === 1 && !db, db || `${r.mirror}; editor mirror: ${r.mirrorUi[2]} undo step, twice restores the notifies`);
  });

  // Review finding: lowering the frame rate turned short notify states into instant notifies.
  await section('carry: notify states and the frame rate', async () => {
    const r = await p.call(async knee => {
      const { T, t, e, api } = window.__t, out = {}, lib = e.io.clips.library;
      await api.setProject(knee);
      t.strip();
      T.project.fps = 60; T.project.length = 96;
      const n = (id, f, dur, name) => ({ id, f, dur, name, track: 'Notifies', class: '', payload: {}, color: '#f59e0b' });
      // A 1-frame state, a 1-frame state that ends on the last frame, a long state, an instant notify and
      // a state that already ended after the clip (it is not pulled in).
      T.project.notifies = [n('w1', 20, 1, 'HitWindow'), n('w2', 95, 1, 'EndWindow'), n('w3', 40, 10, 'Long'), n('w4', 50, 0, 'Ping'), n('w5', 90, 20, 'Over')];
      t.commit();
      api.saveToLibrary('NTF 60 fps');
      const clip = lib.user.find(c => c.name === 'NTF 60 fps');
      // A frame-rate change with "Keep duration (rescale key times)" (Clip timing, editor/ext/timing.js): 60 -> 24.
      const setFps = v => { const res = api.setTiming({ fps: v, keep: 'duration' }); if (!res.ok) throw new Error(res.error); };
      setFps(24);
      out.retime = { fps: T.project.fps, length: T.project.length, list: t.list() };
      // Quick Load and Insert of the 60 fps clip into the 24 fps timeline.
      e.io.clips.quickLoad(clip);
      out.quick = { fps: T.project.fps, length: T.project.length, list: t.list() };
      window.__goto(10);
      e.io.clips.insertClip(clip);
      out.insert = { length: T.project.length, list: t.list(), marks: T.project.notifies.filter(x => Object.keys(x).some(k => k.startsWith('__'))).length };
      // Up again: 24 -> 60 keeps every state (no rounding to 0 possible, the end stays inside).
      await api.setProject(knee); t.strip(); T.project.fps = 24; T.project.length = 38; T.project.notifies = [n('u1', 37, 1, 'EndWindow')]; t.commit();
      setFps(60);
      out.up = { length: T.project.length, list: t.list() };
      lib.user.splice(lib.user.indexOf(clip), 1);
      return out;
    }, knee);
    const want = 'HitWindow@8+1,Long@16+4,Ping@20+0,Over@36+8,EndWindow@37+1';
    ok('carry: 60 -> 24 fps keeps 1-frame notify states (Clip timing, Keep duration)', r.retime.fps === 24 && r.retime.length === 38 && r.retime.list === want, `${r.retime.list} (length ${r.retime.length})`);
    ok('carry: Quick Load of a 60 fps clip into a 24 fps timeline keeps 1-frame notify states', r.quick.fps === 24 && r.quick.length === 38 && r.quick.list === want, r.quick.list);
    ok('carry: Insert of a 60 fps clip into a 24 fps timeline keeps 1-frame notify states inside the inserted frames', r.insert.list.includes('HitWindow@18+1') && r.insert.list.includes('EndWindow@47+1') && r.insert.list.includes('Long@26+4')
      && r.insert.list.includes('HitWindow@8+1') && !/(HitWindow|EndWindow|Long|Over)@\d+\+0/.test(r.insert.list) && r.insert.marks === 0, `${r.insert.list} (length ${r.insert.length})`);
    ok('carry: 24 -> 60 fps keeps a state that ends on the last frame inside the clip', r.up.length === 95 && r.up.list === 'EndWindow@92+3', `${r.up.list} (length ${r.up.length})`);
  });

  await section('second tab: clone and shared clipboard', async () => {
    const url = await p.call(async project => {
      const { e, api } = window.__t;
      await api.setProject(project);
      const open0 = window.open;
      let opened = null;
      window.open = u => { opened = u; return {}; };
      e.ext.cloneToTab('NTF clone');
      window.open = open0;
      return opened;
    }, decorated);
    p2 = await openEditor(b, url);
    const want = await p.call(() => window.__t.t.plain());
    const got = await p2.call(() => ({ name: window.__t.T.project.name, notifies: window.__t.t.plain() }));
    ok('carry: cloneToTab hands the notifies to the new tab', got.name === 'NTF clone' && !differs(want, got.notifies), differs(want, got.notifies) || `${got.notifies.length} notifies in "${got.name}"`);
    const stamp = await p.call(key => { const n = window.__t.api.copyNotifies(); return { n, at: JSON.parse(localStorage.getItem(key)).notifies.at }; }, CLIPBOARD);
    await p2.waitFor(`(()=>{try{return JSON.parse(localStorage.getItem(${JSON.stringify(CLIPBOARD)})).notifies.at===${stamp.at}}catch{return false}})()`, { timeout: 20000 });
    const pasted = await p2.call(() => {
      const { T, t, api } = window.__t, out = {};
      T.project.notifies = []; T.project.fps = 60; t.commit();
      out.count = api.pasteNotifies();
      out.list = t.list();
      window.__goto(100);
      out.at = api.pasteNotifies({ atPlayhead: true });
      out.atList = t.list();
      out.fields = t.plain().filter(n => n.name === 'FootPlant_L').map(n => [n.track, JSON.stringify(n.payload), n.char].join('|'));
      out.panel = document.querySelector('.p-markers') ? true : false;
      return out;
    });
    ok('shared clipboard: Copy notifies in one tab, Paste in a 60 fps tab doubles frames and durations', stamp.n === 4 && pasted.count === 4 && pasted.list.startsWith('GripWindow@16+24,FootPlant_L@30+8,Impact@62+0'), `${stamp.n} copied; ${pasted.list}`);
    ok('shared clipboard: Paste at playhead puts the first copied notify on the playhead', pasted.at === 4 && pasted.atList.includes('GripWindow@100+24') && pasted.atList.includes('FootPlant_L@114+8') && pasted.fields.every(f => f === 'Left foot|{"properties":{"volume":0.5}}|A'),
      pasted.atList);
    // The same notifies at 60 fps give the same times in seconds.
    const t60 = await p2.call(async () => { const ex = await window.__t.api.exportClip({ step: 2 }); return ex.meta.notifies.slice(0, 3).map(n => `${n.name}:${n.time}`).join(); });
    const t30 = await p.call(async () => { const ex = await window.__t.api.exportClip({ step: 1 }); return ex.meta.notifies.slice(0, 3).map(n => `${n.name}:${n.time}`).join(); });
    ok('times in seconds do not depend on the frame rate of the timeline', t60 === t30, `30 fps: ${t30}; 60 fps: ${t60}`);
  });

  // ---- export: metadata, sidecar, bundle, GLB, decoder ---------------------------------------------------------
  let exp = null;
  await section('export', async () => {
    exp = await p.call(async project => {
      const { T, t, e, api, core } = window.__t, out = {};
      await api.setProject(project);
      e.io.exp.exportOptions.step = 2;
      const ex = await api.exportClip({ step: 2 });
      out.length = T.project.length; out.fps = T.project.fps;
      out.files = Object.keys(ex.files);
      out.meta = { notifies: ex.meta.notifies, file: ex.meta.notifiesFile, frameCount: ex.meta.frameCount, fps: ex.meta.fps };
      out.metaText = JSON.stringify(ex.meta, null, 2);
      out.sidecar = ex.files[ex.meta.notifiesFile];
      out.fbxA = ex.files['A.fbx']; out.fbxB = ex.files['B.fbx'];
      const bundle = await core.Uu(() => {});
      out.bundle = bundle.files.map(f => f.name);
      out.bundleSidecar = (bundle.files.find(f => f.name === ex.meta.notifiesFile) || {}).data;
      const fbxZip = await core.Uu(() => {}, { fbx: true, glb: false, json: false });
      out.fbxZip = fbxZip.files.map(f => f.name);
      // GLB: animations[0].extras of each wrestler.
      const baked = await core.mo(() => {});
      out.glb = [];
      for (const ci of [0, 1]) {
        const buf = await core.om(baked, ci), u8 = new Uint8Array(buf), dv = new DataView(buf);
        const json = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + dv.getUint32(12, true))));
        const x = json.animations[0].extras && json.animations[0].extras.motionEditorNotifies;
        out.glb.push({ magic: dv.getUint32(0, true) === 0x46546c67, notifies: x ? x.notifies.map(n => n.name).join() : null, format: x && x.format,
          translation: json.animations[0].channels.filter(c => c.target.path === 'translation').map(c => json.nodes[c.target.node].name).join() });
      }
      // The single-file button "Notifies JSON" of Bake & Export.
      document.querySelector('nav.tabs [data-tab="bake"]').click();
      await new Promise(r => setTimeout(r, 200));
      const row = [...document.querySelectorAll('.p-bake .btnrow')].find(rw => [...rw.children].some(x => x.textContent === 'Project file'));
      const button = row && [...row.querySelectorAll('button')].find(x => x.textContent.includes('Notifies JSON'));
      out.button = !!button;
      t.downloads.length = 0;
      if (button) button.click();
      for (let i = 0; i < 100 && !(t.downloads[0] && t.downloads[0].text); i++) await new Promise(r => setTimeout(r, 50));
      out.download = t.downloads[0] || null;
      out.sections = [...document.querySelectorAll('.p-bake .sec-head span')].map(s => s.textContent);
      out.doc = api.notifiesDoc(2);
      // A clip without notifies: no sidecar anywhere (same rule as tools/me.mjs), and the button only warns.
      T.project.notifies = []; t.commit();
      const ex0 = await api.exportClip({ step: 2 }), b0 = await core.Uu(() => {}), z0 = await core.Uu(() => {}, { fbx: true, glb: false, json: false });
      t.downloads.length = 0; t.toasts.length = 0;
      if (button) button.click();
      await new Promise(r => setTimeout(r, 300));
      out.empty = { files: Object.keys(ex0.files).join(), file: ex0.meta.notifiesFile, notifies: Array.isArray(ex0.meta.notifies) && ex0.meta.notifies.length,
        bundle: b0.files.some(f => f.name.endsWith('.notifies.json')), zip: z0.files.some(f => f.name.endsWith('.notifies.json')),
        downloads: t.downloads.length, toast: t.toasts.find(x => /^warn: .*no notifies/.test(x)) || null };
      return out;
    }, decorated);
    const m = exp.meta.notifies, byName = Object.fromEntries(m.map(n => [n.name, n])), fps = exp.fps, end = (exp.meta.frameCount - 1) * 2 / fps;
    const fp = byName.FootPlant_L, im = byName.Impact, rc = byName.Recover;
    ok('motion_metadata.json: notifies with times in seconds from source frames and frames at the export step',
      m.length === 4 && fp.time === +(15 / fps).toFixed(6) && fp.duration === +(4 / fps).toFixed(6) && fp.frame === 8 && fp.durationFrames === 2 && fp.sourceFrame === 15 && fp.type === 'state' && fp.track === 'Left foot' && fp.char === 'A'
      && im.frame === 16 && im.sourceFrame === 31 && im.type === 'notify' && im.duration === 0 && im.class === '/Game/Notifies/BP_AN_Impact.BP_AN_Impact_C' && JSON.stringify(im.payload) === '{"strength":2}' && im.char === null
      && exp.meta.file === 'T_KneeTap_R_S.notifies.json', m.map(n => `${n.name} ${n.time}s f${n.frame} (src ${n.sourceFrame})`).join('; '));
    ok('a notify that ends after the clip is clamped to it and marked', rc.clamped === true && rc.sourceFrame === exp.length - 2 && rc.time <= end + 1e-9 && Math.abs(rc.time + rc.duration - end) < 1e-6 && rc.frame <= exp.meta.frameCount - 1,
      `Recover ${rc.time} s + ${rc.duration} s (source frames ${rc.sourceFrame} + ${rc.sourceDurationFrames}), clip ${fmt(end, 6)} s`);
    const sc = JSON.parse(exp.sidecar);
    ok('sidecar <clip>.notifies.json: schema of design 6', sc.format === 'motion-editor.notifies' && sc.version === 1 && sc.clip === 'T_KneeTap_R_S' && sc.fps === fps / 2 && sc.frames === exp.meta.frameCount && Math.abs(sc.length - (sc.frames - 1) / sc.fps) < 1e-6
      && /SK_Male/.test(sc.skeleton) && sc.notifies.length === 4 && sc.notifies.every(n => ['name', 'type', 'time', 'duration', 'frame', 'durationFrames', 'track', 'class', 'payload', 'char'].every(k => k in n)) && !differs(sc.notifies, m),
      `${sc.fps} fps, ${sc.frames} frames, ${sc.length} s, skeleton ${sc.skeleton}, tracks ${sc.tracks.join('/')}`);
    ok('sidecar in api.exportClip().files, in the bundle after contacts.csv and in the FBX ZIP', exp.files.join() === 'A.fbx,B.fbx,T_KneeTap_R_S.notifies.json' && exp.bundle[exp.bundle.indexOf('contacts.csv') + 1] === 'T_KneeTap_R_S.notifies.json'
      && exp.bundleSidecar === exp.sidecar && exp.fbxZip.includes('T_KneeTap_R_S.notifies.json') && !exp.fbxZip.some(n => n.endsWith('.glb')), `bundle: ${exp.bundle.join(', ')}`);
    ok('single-file button "Notifies JSON" downloads the sidecar', exp.button && exp.download && exp.download.name === 'T_KneeTap_R_S.notifies.json' && exp.download.text === exp.sidecar && exp.sections.includes('ANIM NOTIFIES') && exp.sections.includes('FBX ROUND TRIP'),
      `${exp.download ? exp.download.name : 'no download'}; sections ${exp.sections.join(', ')}`);
    const em = exp.empty;
    ok('a clip without notifies writes no sidecar (exportClip, bundle, FBX ZIP, button), as tools/me.mjs', em.files === 'A.fbx,B.fbx' && em.file === null && em.notifies === 0 && !em.bundle && !em.zip && em.downloads === 0 && !!em.toast,
      `files ${em.files}; notifiesFile ${em.file}; bundle ${em.bundle}; zip ${em.zip}; downloads ${em.downloads}; toast ${JSON.stringify(em.toast)}`);
    ok('api.notifiesDoc matches the sidecar of the bake', !differs(exp.doc.notifies, sc.notifies) && exp.doc.fps === sc.fps, `${exp.doc.notifies.length} notifies`);
    const [ga, gb] = exp.glb;
    ok('GLB: animations[0].extras holds the notifies of that wrestler', ga.magic && gb.magic && ga.format === 'motion-editor.notifies' && ga.notifies === 'FootPlant_L,Impact,Recover' && gb.notifies === 'GripWindow,Impact,Recover',
      `A: ${ga.notifies}; B: ${gb.notifies}`);
    ok('GLB: translation channels for the bones with fk.<bone>.pos', ga.translation === 'root,pelvis,head' && gb.translation === 'root,pelvis,hand_l', `A: ${ga.translation}; B: ${gb.translation}`);

    // The decoder reads the sidecar, the metadata and the FBX block.
    const side = write('export/T_KneeTap_R_S.notifies.json', exp.sidecar), meta = write('export/motion_metadata.json', exp.metaText), fbxA = write('export/T_KneeTap_R_S_A.fbx', exp.fbxA);
    const dec = run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), side]);
    const decJson = run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), side, '--json', '--char', 'B']);
    const decMeta = run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), meta, '--quiet']);
    const decFbx = run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), fbxA, '--json']);
    const bad = JSON.parse(exp.sidecar);
    bad.notifies[0].frame = 9999; bad.notifies[1].type = 'state'; bad.notifies[1].duration = 0; bad.notifies[2].payload = [1];
    const decBad = run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), write('export/broken.notifies.json', JSON.stringify(bad))]);
    const edited = shiftCurve(exp.fbxA, curveIds(exp.fbxA, 'lowerarm_l')['Lcl Rotation'].X, 1);
    const decEdited = run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), write('export/edited_A.fbx', edited)]);
    const bnames = decJson.code === 0 ? JSON.parse(decJson.out).notifies.map(n => n.name).join() : decJson.err;
    const fnames = decFbx.code === 0 ? JSON.parse(decFbx.out) : null;
    ok('tools/notifies_decode.py: sidecar, metadata and FBX block are valid (exit 0)', dec.code === 0 && /4 notifies, 0 errors/.test(dec.out) && decMeta.code === 0 && bnames === 'GripWindow,Impact,Recover'
      && fnames && fnames.source.hashMatches === true && fnames.notifies.map(n => n.name).join() === 'FootPlant_L,Impact,Recover', `${dec.out.trim().split('\n').pop()}; --char B: ${bnames}; FBX block: ${fnames ? fnames.notifies.length + ' notifies, hash ' + fnames.source.hashMatches : decFbx.err}`);
    ok('tools/notifies_decode.py: a broken sidecar fails (exit 1); edited FBX curves are reported', decBad.code === 1 && (decBad.err.match(/^error:/gm) || []).length === 3 && decEdited.code === 0 && /changed after the export/.test(decEdited.err),
      `broken: exit ${decBad.code}, ${(decBad.err.match(/^error:/gm) || []).length} errors; edited FBX: ${(decEdited.err.trim().split('\n').find(l => /changed/.test(l)) || decEdited.err.trim()).slice(0, 90)}`);
  });

  // ---- Unreal: both import scripts against a recording mock of the unreal module ---------------------------------
  await section('unreal', async () => {
    const r = await p.call(async project => {
      const { e, api, core } = window.__t;
      await api.setProject(project);
      e.io.exp.exportOptions.step = 1;
      const ex = await api.exportClip({ step: 1 });
      const bundle = await core.Uu(() => {}, { fbx: true, glb: false, json: false });
      return { files: bundle.files.map(f => ({ name: f.name, data: typeof f.data === 'string' ? f.data : null })), meta: ex.meta, sidecar: ex.files[ex.meta.notifiesFile], fbx: { A: ex.files['A.fbx'], B: ex.files['B.fbx'] },
        scripts: Object.keys(core.tc) };
    }, decorated);
    const dir = path.join(OUT, 'unreal');
    for (const f of r.files) if (f.data !== null) write(path.join('unreal', 'bundle', f.name), f.data);
    const embedded = r.files.find(f => f.name === 'unreal_import_animations.py').data;
    const tool = fs.readFileSync(path.join(ANIM, 'tools', 'unreal_import_wrestling.py'), 'utf8');
    // Text: the notify calls are present, the abstract base classes are never passed.
    const texts = { embedded, tool };
    const text = Object.fromEntries(Object.entries(texts).map(([k, s]) => [k, {
      calls: ['add_animation_notify_event', 'add_animation_notify_state_event', 'remove_animation_notify_events_by_track', 'remove_animation_notify_track', 'unreal.load_class', 'load_blueprint_class', 'AnimNotify_PlayMontageNotify', 'AnimNotify_PlayMontageNotifyWindow', 'notify_name', 'ME_'].every(c => s.includes(c)),
      abstract: /add_animation_notify(_state)?_event\([^)]*unreal\.AnimNotify(State)?\)/.test(s), tryCount: (s.match(/except Exception as exc/g) || []).length }]));
    ok('Unreal scripts: notify calls, class loading, ME_ tracks; unreal.AnimNotify is never passed', text.embedded.calls && text.tool.calls && !text.embedded.abstract && !text.tool.abstract && r.scripts.includes('unreal_import_animations.py'),
      `embedded ${text.embedded.tryCount} / tools ${text.tool.tryCount} try blocks`);
    const comp = ['embedded', 'tool'].map(k => { const src = k === 'tool' ? path.join(ANIM, 'tools', 'unreal_import_wrestling.py') : write('unreal/unreal_import_animations.py', embedded);
      return run(PY, ['-B', '-c', 'import py_compile,sys; py_compile.compile(sys.argv[1], cfile=sys.argv[2], doraise=True)', src, path.join(dir, `${k}.pyc`)]); });
    ok('py_compile of both Unreal scripts', comp.every(c => c.code === 0), comp.map(c => c.code === 0 ? 'ok' : c.err.trim().split('\n').pop()).join('; '));

    // The driver runs a script twice in one process (a re-import) and dumps the mock state after each run.
    const driver = write('unreal/run_mock.py', [
      'import json, os, runpy, sys',
      `sys.path.insert(0, ${JSON.stringify(TESTS)})`,
      'import unreal_mock',
      'sys.modules["unreal"] = unreal_mock',
      'script, log1, log2 = sys.argv[1:4]',
      'runpy.run_path(script, run_name="__main__")',
      'first = len(unreal_mock.CALLS)',
      'os.environ["MOCK_LOG"] = log1',
      'unreal_mock._dump()',
      'os.environ["MOCK_LOG"] = log2',
      'runpy.run_path(script, run_name="__main__")',
      'print(json.dumps({"first": first}))',
    ].join('\n') + '\n');
    const sideDoc = JSON.parse(r.sidecar);
    // What a sequence of wrestler `id` must hold: the notifies for it or for all, on ME_<track>.
    const expected = (id, length) => {
      const out = {};
      for (const n of sideDoc.notifies.filter(x => !x.char || x.char === id)) {
        const state = n.type === 'state', start = Math.max(0, Math.min(length, n.time)), track = 'ME_' + n.track;
        const cls = n.class === '/Game/Notifies/BP_AN_Impact.BP_AN_Impact_C' ? 'BP_AN_Impact_C' : n.class === '/Game/Notifies/BP_ANS_Window.BP_ANS_Window_C' ? 'BP_ANS_Window_C' : state ? 'AnimNotify_PlayMontageNotifyWindow' : 'AnimNotify_PlayMontageNotify';
        const props = { ...((n.payload || {}).properties || {}) };
        // The name goes into notify_name where the class has it (the default classes and BP_AN_Impact_C of the mock).
        if (cls.startsWith('AnimNotify_PlayMontage') || cls === 'BP_AN_Impact_C') props.notify_name = n.name;
        (out[track] = out[track] || []).push({ kind: state ? 'state' : 'notify', time: +start.toFixed(6), duration: state ? +Math.max(0, Math.min(length - start, n.duration)).toFixed(6) : 0, class: cls, props });
      }
      return out;
    };
    const tracksOf = seq => Object.fromEntries(Object.entries(seq.tracks).filter(([k]) => k.startsWith('ME_')).map(([k, ev]) => [k, ev.map(x => ({ kind: x.kind, time: x.time, duration: x.duration, class: x.class, props: x.props }))]));
    // Call order: an event only on a track that exists, ME_ tracks cleared before they are filled again.
    const orderErrors = calls => {
      const state = {}, errs = [];
      for (const c of calls) {
        const [kind, track] = c;
        if (typeof track !== 'string') continue;
        if (kind === 'add_track') state[track] = 'added';
        else if (kind === 'remove_events_by_track') state[track] = 'cleared';
        else if (kind === 'remove_track') state[track] = 'removed';
        else if ((kind === 'notify' || kind === 'state') && state[track] !== 'added' && state[track] !== 'cleared') errs.push(`${kind} on ${track} while ${state[track] || 'missing'}`);
        else if ((kind === 'notify' || kind === 'state') && track.startsWith('ME_') && state[track] === 'cleared') errs.push(`${kind} on ${track} that was only cleared`);
      }
      return errs;
    };
    const runScript = (name, script, env) => {
      const l1 = path.join(dir, `${name}.run1.json`), l2 = path.join(dir, `${name}.run2.json`);
      const res = run(PY, ['-B', driver, script, l1, l2], { MOCK_LOG: l2, ...env });
      const first = res.code === 0 ? JSON.parse(res.out.trim().split('\n').pop()).first : null;
      return { res, first, one: fs.existsSync(l1) ? JSON.parse(fs.readFileSync(l1, 'utf8')) : null, two: fs.existsSync(l2) ? JSON.parse(fs.readFileSync(l2, 'utf8')) : null };
    };
    const verify = (label, m, seqOf, sequences) => {
      if (!m.one || !m.two) { ok(`${label}: the mocked run completed`, false, m.res.err.trim().split('\n').slice(-3).join(' | ')); return; }
      const abstract = m.two.calls.filter(c => c[0] === 'abstract' || c[0] === 'refused_no_track');
      const results = ['A', 'B'].map(id => {
        const path1 = seqOf(m.one, id), s1 = m.one.assets[path1], s2 = m.two.assets[path1];
        if (!s1 || !s2) return { id, ok: false, note: `no sequence for ${id}` };
        const want = expected(id, s1.length), got1 = tracksOf(s1), got2 = tracksOf(s2);
        const d1 = differs(want, got1, 2e-6), d2 = differs(got1, got2, 0);
        const contacts = (s1.tracks.Contacts || []).length, contacts2 = (s2.tracks.Contacts || []).length;
        return { id, ok: !d1 && !d2 && contacts === contacts2, d1, d2, contacts, contacts2, tracks: Object.keys(got1).join('/'), events: Object.values(got1).reduce((a, x) => a + x.length, 0) };
      });
      const second = m.two.calls.slice(m.first), order = orderErrors(m.two.calls);
      const removed = second.filter(c => c[0] === 'remove_events_by_track' && String(c[1]).startsWith('ME_')).length, removedTracks = second.filter(c => c[0] === 'remove_track').length;
      const warned = m.two.warnings.filter(w => /NoSuchNotify was not found; the default class is used/.test(w)).length;
      const unnamed = m.two.warnings.filter(w => /class BP_ANS_Window_C has no property notify_name/.test(w)).length;
      ok(`${label}: notifies and states with class, times, durations and properties per wrestler`, results.every(x => x.ok) && abstract.length === 0,
        results.map(x => x.ok ? `${x.id}: ${x.events} events on ${x.tracks}, ${x.contacts} contact notifies` : `${x.id}: ${x.note || x.d1 || x.d2 || `contacts ${x.contacts} -> ${x.contacts2}`}`).join('; ') + `; abstract/refused ${abstract.length}`);
      ok(`${label}: a custom class gets notify_name when it has the property; a class without it is warned once per run`, unnamed === 2,
        `BP_AN_Impact_C named by notify_name (in the expected properties); BP_ANS_Window_C warned ${unnamed}x in 2 runs`);
      ok(`${label}: re-import removes its own ME_ tracks first (idempotent), call order valid`, removed > 0 && removedTracks === removed && order.length === 0 && warned === 2 * sequences,
        `second run cleared ${removed} ME_ tracks; order problems ${order.length ? order.slice(0, 2).join('; ') : 'none'}; unknown class path warned ${warned}x (each sequence, each run), the default class used`);
    };
    // 1. The script of the export bundle, with EXPORT_DIR set to the unpacked bundle.
    const bundleDir = path.join(dir, 'bundle').replace(/\\/g, '/');
    const embeddedRun = write('unreal/embedded_run.py', embedded.replace(/^EXPORT_DIR = r".*"/m, `EXPORT_DIR = r"${bundleDir}"`));
    const m1 = runScript('embedded', embeddedRun, {});
    verify('embedded unreal_import_animations.py', m1, (log, id) => Object.keys(log.assets).find(k => k.endsWith(`_${id}`) || k.includes(`_${id}.`)), 2);
    // 2. tools/unreal_import_wrestling.py with a manifest as tools/me.mjs writes it (one clip with a sidecar,
    //    one without: the manifest list is used).
    const wd = path.join(dir, 'wrestling'), clip = 'T_KneeTap_R_S', meta = r.meta;
    fs.mkdirSync(path.join(wd, 'Male'), { recursive: true });
    for (const id of ['A', 'B']) fs.writeFileSync(path.join(wd, 'Male', `${clip}_${id}.fbx`), r.fbx[id]);
    fs.writeFileSync(path.join(wd, 'Male', `${clip}.notifies.json`), r.sidecar);
    const entry = (name, sidecar) => ({ clip: name, sex: 'Male', files: { A: `Male/${clip}_A.fbx`, B: `Male/${clip}_B.fbx`, ...(sidecar ? { notifies: `Male/${clip}.notifies.json` } : {}) },
      fps: meta.fps, frames: meta.frameCount, duration: meta.duration, phases: meta.phases, markers: meta.markers, contacts: meta.contacts, notifies: meta.notifies });
    fs.writeFileSync(path.join(wd, 'manifest.json'), JSON.stringify({ clips: [entry(clip, true), entry('T_Manifest_Only', false)] }));
    // (saved runs: a dry run discards what it created, and the second run of this check is a re-import over the first)
    const m2 = runScript('tool', path.join(ANIM, 'tools', 'unreal_import_wrestling.py'), { WRESTLING_DIR: wd, WRESTLING_SAVE: '1' });
    const done = m2.two ? m2.two.warnings.filter(w => /WIMPORT DONE/.test(w)) : [];
    ok('tools/unreal_import_wrestling.py: both clips imported in both runs', done.length === 2 && done.every(w => /DONE 4 sequences from 2 clips; 0 failed/.test(w)), done.join(' | ') || (m2.two ? m2.two.warnings.slice(-2).join(' | ') : m2.res.err.trim().split('\n').pop()));
    verify('tools/unreal_import_wrestling.py (sidecar)', m2, (log, id) => Object.keys(log.assets).find(k => k.endsWith(`${clip}_${id}`) || k.includes(`/${clip}_${id}.`)), 4);
    const manifestOnly = m2.two && ['A', 'B'].every(id => { const k = Object.keys(m2.two.assets).find(x => x.includes(`T_Manifest_Only_${id}.`)); return k && !differs(expected(id, m2.two.assets[k].length), tracksOf(m2.two.assets[k]), 2e-6); });
    ok('tools/unreal_import_wrestling.py: without a sidecar the manifest list is used', !!manifestOnly);

    // ---- the library importer as a tool (2026-12-04): script guard, manifest lists, one-wrestler records, skip-existing,
    //      skeleton overrides, idempotent markers and curves, and a dry run that deletes only what it created.
    // The driver runs the script several times in one process (one mocked project), each step with its own WRESTLING_
    // variables, and dumps the mock after each step. A step with "cut" executes the source as the game's asset pipeline
    // does (Tools/50_branch_assets.py): the text above the last "try: main()" block, under another module name.
    const toolPath = path.join(ANIM, 'tools', 'unreal_import_wrestling.py');
    const stepDriver = write('unreal/run_steps.py', [
      'import json, os, runpy, sys',
      `sys.path.insert(0, ${JSON.stringify(TESTS)})`,
      'import unreal_mock',
      'sys.modules["unreal"] = unreal_mock',
      'script = sys.argv[1]',
      'plan = json.load(open(sys.argv[2], encoding="utf-8"))',
      'marks = []',
      'for step in plan:',
      '    for k in [k for k in os.environ if k.startswith("WRESTLING_")]:',
      '        del os.environ[k]',
      '    os.environ.update(step.get("env") or {})',
      '    before = [len(unreal_mock.CALLS), len(unreal_mock.WARNINGS)]',
      '    if step.get("cut"):',
      '        src = open(script, "r", encoding="utf-8").read()',
      '        ns = {"__file__": script, "__name__": "wimport"}',
      '        exec(compile(src[:src.rindex("\\ntry:\\n    main()")], script, "exec"), ns)',
      '        rest = src[src.rindex("\\ntry:\\n    main()"):]',
      '    else:',
      '        ns = runpy.run_path(script, run_name=step.get("name", "__main__"))',
      '        rest = ""',
      '    os.environ["MOCK_LOG"] = step["log"]',
      '    unreal_mock._dump()',
      '    del os.environ["MOCK_LOG"]',
      '    marks.append({"calls": before[0], "warnings": before[1], "rest": rest, "defined": sorted(k for k, v in ns.items() if callable(v) and not k.startswith("_"))})',
      'print(json.dumps(marks))',
    ].join('\n') + '\n');
    const steps = (name, plan) => {
      const list = plan.map((st, i) => ({ ...st, log: path.join(dir, `${name}.step${i + 1}.json`) }));
      for (const st of list) fs.rmSync(st.log, { force: true });
      const res = run(PY, ['-B', stepDriver, toolPath, write(`unreal/${name}.plan.json`, JSON.stringify(list))]);
      const marks = res.code === 0 ? JSON.parse(res.out.trim().split('\n').pop()) : null;
      return list.map((st, i) => {
        const log = fs.existsSync(st.log) ? JSON.parse(fs.readFileSync(st.log, 'utf8')) : null, mark = marks ? marks[i] : null;
        // what this step added to the shared mock: its calls and its WIMPORT lines
        return { log, mark, err: res.err, calls: log && mark ? log.calls.slice(mark.calls) : [], lines: log && mark ? log.warnings.slice(mark.warnings).filter(w => /WIMPORT/.test(w)) : [],
          warnings: log && mark ? log.warnings.slice(mark.warnings) : [], names: log ? Object.keys(log.assets).map(k => k.split('.').pop()).sort() : [] };
      });
    };
    const same = (a, b) => !differs(a, b, 0);
    const doneOf = st => st.lines.find(x => /WIMPORT DONE/.test(x)) || (st.err || '').trim().split('\n').pop() || 'no DONE line';
    const importsOf = st => st.calls.filter(c => c[0] === 'import').length;
    // A library with the three lists: a pair in "clips" (with a sidecar), a pair in "gameOriginals", and a record of
    // "solo" with one wrestler: no B file and no "solo" flag, as tools/branch.mjs writes that list.
    const wl = path.join(dir, 'lists');
    fs.mkdirSync(path.join(wl, 'Male'), { recursive: true });
    for (const [n, id] of [['T_Lib_A', 'A'], ['T_Lib_B', 'B'], ['T_Game_A', 'A'], ['T_Game_B', 'B'], ['L_Solo', 'A']]) fs.writeFileSync(path.join(wl, 'Male', n + '.fbx'), r.fbx[id]);
    fs.writeFileSync(path.join(wl, 'Male', 'T_Lib.notifies.json'), r.sidecar);
    const record = (name, files) => ({ clip: name, sex: 'Male', files, fps: meta.fps, frames: meta.frameCount, duration: meta.duration, phases: meta.phases, markers: meta.markers, contacts: meta.contacts, notifies: meta.notifies });
    fs.writeFileSync(path.join(wl, 'manifest.json'), JSON.stringify({
      clips: [record('T_Lib', { A: 'Male/T_Lib_A.fbx', B: 'Male/T_Lib_B.fbx', notifies: 'Male/T_Lib.notifies.json' })],
      gameOriginals: [record('T_Game', { A: 'Male/T_Game_A.fbx', B: 'Male/T_Game_B.fbx' })],
      solo: [record('L_Solo', { A: 'Male/L_Solo.fbx' })] }));
    const base = { WRESTLING_DIR: wl }, DESTDIR = '/Game/Characters/Male/Anims/Wrestling';
    const g = steps('lists', [
      { name: 'wimport_as_module', env: base },                                                             // 1 not a script run
      { cut: true, env: base },                                                                             // 2 the game's way of loading the functions
      { env: { ...base, WRESTLING_SAVE: '1' } },                                                            // 3 every list, saved
      { env: { ...base, WRESTLING_SAVE: '1', WRESTLING_SKIP_EXISTING: '1' } },                              // 4 nothing left to do
      { env: { ...base, WRESTLING_SAVE: '1' } },                                                            // 5 a second import over the first
      { env: base },                                                                                        // 6 a dry run over saved sequences
      { env: { ...base, WRESTLING_LISTS: 'solo,entries', WRESTLING_DEST: '/Game/Fresh/{sex}' } },           // 7 one list, dry run into a new folder
      { env: { ...base, WRESTLING_LISTS: 'solo', WRESTLING_SAVE: '1', WRESTLING_DEST: '/Game/Sk1/{sex}', WRESTLING_SKELETON: '/Game/Rigs/{sex}/SK_{sex}_Skeleton' } },     // 8
      { env: { ...base, WRESTLING_LISTS: 'solo', WRESTLING_SAVE: '1', WRESTLING_DEST: '/Game/Sk2/{sex}', WRESTLING_SKELETON: '/Game/Rigs/{sex}/SK_{sex}_Skeleton', WRESTLING_SKELETON_MALE: '/Game/MH/SKM_Male_Body' } },   // 9
      { env: { ...base, WRESTLING_LISTS: 'solo', WRESTLING_SAVE: '1', WRESTLING_DEST: '/Game/Sk3/{sex}', WRESTLING_SKELETON_MALE: '/Game/Missing/Nothing' } },             // 10
      { name: 'launcher', env: { ...base, WRESTLING_RUN: '1', WRESTLING_LISTS: 'solo', WRESTLING_DEST: '/Game/Run1/{sex}' } },                                             // 11 another module name, asked to run
      { env: { ...base, WRESTLING_RUN: '0', WRESTLING_LISTS: 'solo', WRESTLING_DEST: '/Game/Run0/{sex}' } },                                                               // 12 a script run, forbidden
    ]);
    if (!g[0].log) ok('tools/unreal_import_wrestling.py: the stepped mock run completed', false, (g[0].err || '').trim().split('\n').slice(-3).join(' | '));
    else {
      const API = ['add_notifies', 'annotate', 'clean', 'clip_notifies', 'curve', 'import_fbx', 'log', 'main', 'me_notify_class', 'me_read_notifies', 'me_remove_own_tracks', 'me_sample_rate'];
      ok('tools/unreal_import_wrestling.py: run under another module name it imports nothing and defines its functions (the __main__ guard); WRESTLING_RUN=1 runs it there, WRESTLING_RUN=0 never',
        g[0].calls.length === 0 && g[0].lines.length === 0 && API.every(n => g[0].mark.defined.includes(n)) && /DONE 1 sequences from 1 clips; 0 failed/.test(doneOf(g[10])) && importsOf(g[10]) === 1
        && g[11].calls.length === 0 && g[11].lines.length === 0, `${g[0].calls.length} calls; ${g[0].mark.defined.length} functions; WRESTLING_RUN=1 under another name: ${importsOf(g[10])} import; WRESTLING_RUN=0 as a script: ${g[11].calls.length} calls`);
      ok('tools/unreal_import_wrestling.py: the text above the last "try: main()" block loads the same functions (Tools/50_branch_assets.py); only the entry block follows it',
        g[1].calls.length === 0 && API.every(n => g[1].mark.defined.includes(n)) && /^\ntry:\n    main\(\) if run_as_script\(\) else None\nexcept Exception:\n    import traceback\n    log\("ERROR", traceback\.format_exc\(\)\)\n$/.test(g[1].mark.rest),
        JSON.stringify(g[1].mark.rest.slice(0, 60)));
      const all = ['L_Solo', 'T_Game_A', 'T_Game_B', 'T_Lib_A', 'T_Lib_B'];
      ok('tools/unreal_import_wrestling.py: clips, gameOriginals and solo are imported by default; a record without a B file is one sequence named like the clip',
        /DONE 5 sequences from 3 clips; 0 failed; 0 skipped \(existing\); lists clips,gameOriginals,solo; saved/.test(doneOf(g[2])) && same(g[2].names, all) && importsOf(g[2]) === 5
        && g[2].calls.filter(c => c[0] === 'import_skeleton').every(c => c[2] === '/Game/Characters/Male/SK_Male_Skeleton'), `${doneOf(g[2])}; ${g[2].names.join(' ')}`);
      ok('tools/unreal_import_wrestling.py: WRESTLING_SKIP_EXISTING leaves the sequences that exist untouched', /DONE 0 sequences from 3 clips; 0 failed; 5 skipped \(existing\)/.test(doneOf(g[3])) && importsOf(g[3]) === 0 && g[3].calls.every(c => c[0] === 'console' || c[0] === 'log_warning'),
        `${doneOf(g[3])}; calls ${g[3].calls.map(c => c[0]).join(' ')}`);
      // a second import: the same sync markers, curve keys and ME_ tracks as after the first, none doubled
      const shape = log => Object.fromEntries(Object.entries(log.assets).map(([k, a]) => [k, { sync: a.sync, keys: a.curve_keys, tracks: tracksOf(a) }]));
      const first = shape(g[2].log), second = shape(g[4].log), d5 = differs(first, second, 0);
      const marks = Object.values(first).reduce((n, a) => n + a.sync.length, 0), keys = Object.values(first).reduce((n, a) => n + Object.values(a.keys).reduce((x, y) => x + y, 0), 0);
      const cleared = g[4].calls.filter(c => c[0] === 'remove_sync_markers_by_track' && c[1] === 'Markers'), removedCurves = g[4].calls.filter(c => c[0] === 'remove_curve').length;
      ok('tools/unreal_import_wrestling.py: a second import is idempotent: sync markers, Phase_ and Contact_ curve keys and ME_ tracks are not doubled',
        /DONE 5 sequences from 3 clips; 0 failed; 0 skipped/.test(doneOf(g[4])) && !d5 && marks > 0 && keys > 0 && cleared.length === 5 && cleared.reduce((n, c) => n + c[2], 0) === marks && removedCurves > 0,
        d5 || `${marks} sync markers and ${keys} curve keys on 5 sequences, the same after the second import (${cleared.length} Markers tracks cleared, ${removedCurves} curves replaced)`);
      const deletes = st => st.calls.filter(c => c[0] === 'delete_directory' || c[0] === 'delete_asset').map(c => `${c[0]} ${c[1]}`);
      ok('tools/unreal_import_wrestling.py: a dry run over saved sequences deletes nothing', /DONE 5 sequences from 3 clips; 0 failed; 0 skipped \(existing\); lists clips,gameOriginals,solo; dry run, nothing saved/.test(doneOf(g[5])) && deletes(g[5]).length === 0
        && same(g[5].names, all) && !g[5].calls.some(c => c[0] === 'save'), `${doneOf(g[5])}; deleted: ${deletes(g[5]).join(', ') || 'nothing'}`);
      ok('tools/unreal_import_wrestling.py: WRESTLING_LISTS picks the lists (a name that is no clip list is reported); a dry run into a new folder discards that folder only',
        /DONE 1 sequences from 1 clips; 0 failed; 0 skipped \(existing\); lists solo,entries; dry run/.test(doneOf(g[6])) && g[6].lines.some(x => /entries is not a clip list/.test(x)) && same(deletes(g[6]), ['delete_directory /Game/Fresh/Male'])
        && g[6].calls.filter(c => c[0] === 'import').map(c => c[2]).join() === '/Game/Fresh/Male/L_Solo.L_Solo' && same(g[6].names, all), `${doneOf(g[6])}; ${deletes(g[6]).join(', ')}; left: ${g[6].names.join(' ')}`);
      const skel = st => st.calls.filter(c => c[0] === 'import_skeleton').map(c => c[2]).join();
      const noSkel = g[9].lines.filter(x => /FAILED/.test(x));
      ok('tools/unreal_import_wrestling.py: WRESTLING_SKELETON ({sex}) and WRESTLING_SKELETON_MALE set the skeleton; a Skeletal Mesh gives its skeleton; a missing one fails the clip before any import',
        skel(g[7]) === '/Game/Rigs/Male/SK_Male_Skeleton' && skel(g[8]) === '/Game/MH/SKM_Male_Body_Skeleton' && importsOf(g[9]) === 0 && noSkel.length === 1
        && /FAILED L_Solo Male the skeleton \/Game\/Missing\/Nothing was not found/.test(noSkel[0]) && /DONE 0 sequences from 1 clips; 1 failed/.test(doneOf(g[9])), `${skel(g[7])} | ${skel(g[8])} | ${noSkel[0] || doneOf(g[9])}`);
    }

    // ---- notify classes of the library (tools/notify_classes.mjs, 2026-12-04): every notify that tools/branch.mjs
    //      exports names the Blueprint class of its kind (/Game/Anim/Notifies/<Asset>.<Asset>_C) and carries its payload
    //      as payload.properties, which the importer copies onto the instance.
    const NC = await import(pathToFileURL(path.join(ANIM, 'tools', 'notify_classes.mjs')).href);
    const cmap = NC.classMap({});
    const bad = (() => { try { NC.classMap({ 'outcome-class': 'BP_AN_Outcome' }); return 'accepted'; } catch (err) { return err.message; } })();
    ok('notify classes: seven kinds, each /Game/Anim/Notifies/<Asset>.<Asset>_C; --outcome-class replaces the Outcome class, --notify-classes none switches the classes off, a path of another form is refused',
      Object.keys(cmap).join() === 'outcome,turn,event,window,count,cue,phase' && Object.entries(cmap).every(([k, v]) => v === `/Game/Anim/Notifies/${NC.NOTIFY_CLASSES[k].asset}.${NC.NOTIFY_CLASSES[k].asset}_C`)
      && NC.classMap({ 'outcome-class': '/Game/Mine/BP_Out.BP_Out_C' }).outcome === '/Game/Mine/BP_Out.BP_Out_C' && NC.classMap({ 'outcome-class': true }).outcome === cmap.outcome
      && NC.classMap({ 'notify-classes': 'none' }) === null && /not of the form/.test(bad), `${cmap.outcome}; refused: ${bad.slice(0, 60)}`);
    const sample = [
      { name: 'Outcome_Success', f: 94, track: 'Flow', payload: { series: 'Reversal Series', entry: 'Escape Success', result: 'Success', winner: 'A', winnerRole: 'performer', next: 'Neutral', endsOn: 'NEUTRAL', technique: 'StandupEscape' } },
      { name: 'TurnPair180', f: 100, track: 'Flow', payload: { yaw: 180, pivot: 'pair', endsOn: 'BROKEN' } },
      { name: 'Branch', f: 26, track: 'Flow', payload: { technique: 'StandupEscape', label: 'Follow-through' } },
      { name: 'GripBroken', type: 'notify', duration: 0, track: 'Events', class: '', payload: { label: 'Grip broken' } },
      { name: 'BranchWindow_B', f: 10, dur: 16, track: 'Windows', char: 'B', payload: { window: 'continuation', wrestler: 'B', role: 'opponent', closes: 'Settle', next: 'T_NearFall3', technique: 'NearFall2' } },
      { name: 'NearFall_Criteria', type: 'state', duration: 0.5, track: 'Count', class: '', payload: { count: 'criteria', bottom: 'A', scored: false } },
      { name: 'Shoulders_Down', f: 0, dur: 3, track: 'Count', payload: { count: 'down', bottom: 'B' } },
      { name: 'Cue.Stance.Lead.Left', f: 0, dur: 60, track: 'Cues_Stance', char: 'A', payload: { tag: 'Cue.Stance.Lead.Left' } },
      { name: 'Phase_FollowThrough', f: 26, dur: 74, track: 'Phases', payload: { phase: 'FollowThrough' } },
      { name: 'Hold', f: 5, dur: 9, track: 'Notifies', payload: { grip: 'wrist' } },                                             // a state of no kind: no class
      { name: 'Impact', f: 30, track: 'Events', class: '/Game/Notifies/BP_AN_Impact.BP_AN_Impact_C', payload: { properties: { strength: 2 } } },   // a class set by hand stays
    ];
    const stamped = sample.map(n => NC.stampNotify(n, cmap)), again = stamped.map(n => NC.stampNotify(n, cmap));
    const asset = n => (n.class || '').split('.').pop(), propsOf = n => JSON.stringify((n.payload || {}).properties || null);
    ok('notify classes: stampNotify gives each notify the class of its kind and its payload as properties; other fields and the payload stay',
      stamped.map(asset).join() === 'BP_AN_Outcome_C,BP_AN_TurnPair_C,BP_AN_Event_C,BP_AN_Event_C,BP_ANS_Window_C,BP_ANS_Count_C,BP_ANS_Count_C,BP_ANS_Cue_C,BP_ANS_Phase_C,,BP_AN_Impact_C'
      && propsOf(stamped[0]) === '{"Series":"Reversal Series","Entry":"Escape Success","Result":"Success","Winner":"A","WinnerRole":"performer","Next":"Neutral","EndsOn":"NEUTRAL","Technique":"StandupEscape","NotifyName":"Outcome_Success"}'
      && propsOf(stamped[1]) === '{"Yaw":180,"Pivot":"pair","EndsOn":"BROKEN"}' && propsOf(stamped[2]) === '{"Label":"Follow-through"}' && propsOf(stamped[3]) === '{"Label":"Grip broken"}'
      && propsOf(stamped[4]) === '{"Wrestler":"B","Kind":"continuation","Closes":"Settle","Next":"T_NearFall3","Technique":"NearFall2"}' && propsOf(stamped[5]) === '{"Count":"criteria","Bottom":"A","Scored":false}'
      && propsOf(stamped[6]) === '{"Count":"down","Bottom":"B","Scored":true}' && propsOf(stamped[7]) === '{"TagName":"Cue.Stance.Lead.Left"}' && propsOf(stamped[8]) === '{"Phase":"FollowThrough"}'
      && stamped[9] === sample[9] && stamped[10] === sample[10] && stamped[0].payload.series === 'Reversal Series' && stamped[4].char === 'B' && stamped[4].f === 10 && sample[0].class === undefined,
      stamped.map(asset).join(' '));
    ok('notify classes: a second stamp changes nothing; a stale class of the table is replaced', again.every((n, i) => n === stamped[i])
      && asset(NC.stampNotify({ ...stamped[0], name: 'Branch' }, cmap)) === 'BP_AN_Event_C' && NC.stampList(sample.map(n => ({ ...n })), cmap) === 9 && NC.stampList(stamped.slice(), cmap) === 0);
    // The importer against a project that has the classes, and against one that does not (the class folder is another).
    const libDir = path.join(ANIM, 'Branch', 'Single Leg Series', 'Knee Tap Left Success'), libClip = 'T_KneeTap_L_S';
    const libEntry = JSON.parse(fs.readFileSync(path.join(libDir, 'entry.json'), 'utf8')).sexes.Male;
    const libSide = JSON.parse(fs.readFileSync(path.join(libDir, 'Male', `${libClip}.notifies.json`), 'utf8'));
    const libraries = {};
    for (const [tag, map] of [['with', cmap], ['without', NC.classMap({ 'notify-classes': 'dir.json' }, () => ({ dir: '/Game/NotThere' }))]]) {
      const wk = path.join(dir, 'classes_' + tag), doc = JSON.parse(JSON.stringify(libSide));
      for (const n of doc.notifies) { n.class = ''; if (n.payload) delete n.payload.properties; }      // as exported before the classes existed
      NC.stampList(doc.notifies, map);
      fs.mkdirSync(path.join(wk, 'Male'), { recursive: true });
      for (const id of ['A', 'B']) fs.copyFileSync(path.join(libDir, 'Male', `${libClip}_${id}.fbx`), path.join(wk, 'Male', `${libClip}_${id}.fbx`));
      fs.writeFileSync(path.join(wk, 'Male', `${libClip}.notifies.json`), JSON.stringify(doc, null, 1));
      fs.writeFileSync(path.join(wk, 'manifest.json'), JSON.stringify({ fps: 60, clips: [{ clip: libClip, sex: 'Male', files: { A: `Male/${libClip}_A.fbx`, B: `Male/${libClip}_B.fbx`, notifies: `Male/${libClip}.notifies.json` },
        fps: libEntry.fps, frames: libEntry.frames, duration: libEntry.duration, phases: libEntry.phases, markers: libEntry.markers, contacts: libEntry.contacts, notifies: [] }] }));
      libraries[tag] = { wk, doc };
    }
    const decode = run(PY, ['-B', path.join(ANIM, 'tools', 'notifies_decode.py'), path.join(libraries.with.wk, 'Male', `${libClip}.notifies.json`), '--quiet']);
    const c = steps('classes', [
      { env: { WRESTLING_DIR: libraries.with.wk, WRESTLING_SAVE: '1', WRESTLING_DEST: '/Game/WithClasses/{sex}' } },
      { env: { WRESTLING_DIR: libraries.without.wk, WRESTLING_SAVE: '1', WRESTLING_DEST: '/Game/WithoutClasses/{sex}' } },
    ]);
    if (!c[0].log || !c[1].log) ok('notify classes: the mocked imports completed', false, (c[0].err || '').trim().split('\n').slice(-3).join(' | '));
    else {
      const wanted = (doc, id) => { const out = {}; for (const n of doc.notifies.filter(x => !x.char || x.char === id)) (out['ME_' + n.track] = out['ME_' + n.track] || []).push({ kind: n.type, class: n.class.split('.').pop(), props: n.payload.properties }); return out; };
      const got = (st, dest, id) => { const a = st.log.assets[`${dest}/${libClip}_${id}.${libClip}_${id}`]; return a ? Object.fromEntries(Object.entries(a.tracks).filter(([k]) => k.startsWith('ME_')).map(([k, ev]) => [k, ev.map(x => ({ kind: x.kind, class: x.class, props: x.props }))])) : null; };
      const dA = differs(wanted(libraries.with.doc, 'A'), got(c[0], '/Game/WithClasses/Male', 'A'), 0), dB = differs(wanted(libraries.with.doc, 'B'), got(c[0], '/Game/WithClasses/Male', 'B'), 0);
      const kinds = [...new Set(libraries.with.doc.notifies.map(n => n.class.split('.').pop()))].sort();
      ok('notify classes: the importer creates each library notify with its Blueprint class and sets payload.properties on it (the sidecar passes tools/notifies_decode.py)',
        decode.code === 0 && !dA && !dB && kinds.length >= 4 && libraries.with.doc.notifies.every(n => /^\/Game\/Anim\/Notifies\/BP_ANS?_[A-Za-z]+\.BP_ANS?_[A-Za-z]+_C$/.test(n.class))
        && !c[0].warnings.some(w => /was not found|was not set|is not a/.test(w)) && /DONE 2 sequences from 1 clips; 0 failed/.test(doneOf(c[0])), dA || dB || `${libraries.with.doc.notifies.length} notifies of ${libClip}: ${kinds.join(' ')}`);
      const tracks = got(c[1], '/Game/WithoutClasses/Male', 'A') || {}, events = Object.values(tracks).flat();
      ok('notify classes: without the classes in the project the import still completes: default classes, the notify name kept, a warning for each class path',
        /DONE 2 sequences from 1 clips; 0 failed/.test(doneOf(c[1])) && events.length === libraries.without.doc.notifies.filter(n => !n.char || n.char === 'A').length
        && events.every(x => /^AnimNotify_PlayMontageNotify(Window)?$/.test(x.class) && typeof x.props.notify_name === 'string') && c[1].warnings.some(w => /\/Game\/NotThere\/BP_AN_Outcome\.BP_AN_Outcome_C was not found; the default class is used/.test(w)),
        `${events.length} notifies on ${Object.keys(tracks).join(' ')}; ${doneOf(c[1])}`);
    }

    // ---- ruleset legality and response data (tools/clip_meta.mjs, 2026-12-04): merged into entry.json and manifest.json
    //      by `node tools/branch.mjs index`, from tables keyed by spec id.
    const CM = await import(pathToFileURL(path.join(ANIM, 'tools', 'clip_meta.mjs')).href);
    const grip = (who, eff, bone, f0, f1, extra = {}) => ({ type: 'grip', character: who, effector: eff, targetCharacter: who === 'A' ? 'B' : 'A', targetBone: bone, startFrame: f0, endFrame: f1,
      startTime: f0 / 60, endTime: f1 / 60, easeInFrames: 10, easeOutFrames: 8, ...extra });
    const ev = (name, f) => ({ name, track: 'Events', type: 'notify', time: f / 60 });
    const entryOf = (technique, family, kind, from, endsOn, v, more = {}) => ({ technique, family, kind, from, endsOn, mirrored: false, sexes: { Male: { fps: 60, frames: 91, boundaryTime: 0.4, contacts: [], notifies: [], ...v } }, ...more });
    // a throw whose hand stays on the arm across three keys, and one that lets go 12 frames before the landing
    const keeps = entryOf('HipToss', 'throws', 'success', 'TIE', 'NEARFALL', { contacts: [grip('A', 'hand_l', 'upperarm_r', 46, 48), grip('A', 'hand_l', 'upperarm_r', 54, 56), grip('A', 'hand_l', 'lowerarm_r', 62, 64)], notifies: [ev('Impact', 60)] });
    const letsGo = entryOf('Backstep', 'trips', 'success', 'TIE', 'NEARFALL', { contacts: [grip('A', 'hand_r', 'neck', 24, 26), grip('A', 'hand_l', 'hand_r', 16, 32), grip('A', 'hand_r', 'neck', 38, 40), grip('A', 'hand_l', 'neck', 70, 72)], notifies: [ev('Landed', 52)] });
    const letsGoFail = entryOf('Backstep', 'trips', 'defense', 'TIE', 'TIE', {});
    const shot = entryOf('LowSingle', 'legs', 'success', 'NEUTRAL', 'TOP', {}), gut = entryOf('GutWrench', 'parterre', 'success', 'PARTERRE', 'GUT', {}), lace = entryOf('LegLace', 'br_parterre', 'success', 'PARTERRE', 'LACE', {});
    const tie = entryOf('CollarTieUp', 'br_shots', 'success', 'NEUTRAL', 'TIE', {}), rung = entryOf('TiltNearFall3', 'br_holdfall', 'single', 'TILT_PIN', 'TILT_PIN', {}), fresh = entryOf('SomethingNew', 'br_new', 'single', 'NEUTRAL', 'NEUTRAL', {});
    const all = [keeps, letsGo, letsGoFail, shot, gut, lace, tie, rung, fresh], cmA = CM.clipMeta(all);
    for (const r of all) cmA.apply(r);
    const L = r => r.sexes.Male.legal, flags = r => `${+L(r).folk}${+L(r).free}${+L(r).greco}`;
    ok('clip data: legal is { folk, free, greco } with conditions, checks and the reason; par terre is off in folkstyle, leg attacks and holds on the legs in Greco-Roman, a new spec is legal everywhere',
      all.every(r => ['folk', 'free', 'greco'].every(k => typeof L(r)[k] === 'boolean') && Array.isArray(L(r).conditions) && typeof L(r).why === 'string')
      && flags(shot) === '110' && flags(gut) === '011' && flags(lace) === '010' && flags(tie) === '111' && flags(rung) === '110' && flags(fresh) === '111' && L(fresh).why === '' && /par terre/.test(L(gut).why) && /leg attack/.test(L(shot).why),
      all.map(r => `${r.technique} ${flags(r)}`).join(', '));
    ok('clip data: a throw is judged on its Success clip: a hand that holds across the keys is control at the landing; a hold that ends before the landing takes the technique, Success and Fail, out of folkstyle',
      L(keeps).checks.noSlam === true && L(keeps).folk && L(letsGo).checks.noSlam === false && !L(letsGo).folk && !L(letsGoFail).folk && L(letsGoFail).checks.noSlam === false && L(letsGo).checks.headlockWithArm === true
      && L(letsGo).checks.noChoke === true && /no grip on the opponent at the landing/.test(L(letsGo).why) && L(letsGo).free && L(letsGo).greco,
      `holds: ${CM.holdsOf(keeps.sexes.Male).map(h => `${h.effector} ${h.t0.toFixed(2)}-${h.t1.toFixed(2)}`).join(', ')} | ${CM.holdsOf(letsGo.sexes.Male).map(h => `${h.effector} ${h.t0.toFixed(2)}-${h.t1.toFixed(2)}`).join(', ')}; landing 0.87`);
    // a response clip, authored and mirrored: names exchanged, the end grips taken from the clips that start on the end position
    const ride = [grip('B', 'hand_l', 'upperarm_l', 0, 2, { easeInFrames: 0 }), grip('B', 'hand_r', 'pelvis', 0, 8, { easeInFrames: 0 })];
    const standS = entryOf('StandupEscape', 'escapes', 'success', 'TOP (A bottom)', 'NEUTRAL', { contacts: ride }), standF = entryOf('StandupEscape', 'escapes', 'defense', 'TOP (A bottom)', 'TOP (A bottom)', { contacts: ride });
    const standM = { ...entryOf('StandupEscape', 'escapes', 'defense', 'TOP (A bottom)', 'TOP (A bottom)', { contacts: [grip('B', 'hand_r', 'upperarm_r', 0, 2, { easeInFrames: 0 }), grip('B', 'hand_l', 'pelvis', 0, 8, { easeInFrames: 0 })] }), mirrored: true };
    const start = entryOf('StartNeutral', 'starts', 'single', 'NEUTRAL', 'NEUTRAL', {}), unknown = entryOf('NewEscape', 'escapes', 'success', 'TOP (A bottom)', 'NEUTRAL', {});
    const resp = [standS, standF, standM, start, unknown], cmB = CM.clipMeta(resp);
    for (const r of resp) cmB.apply(r);
    const Rs = standS.sexes.Male.response, Rf = standF.sexes.Male.response, Rm = standM.sexes.Male.response, inVocab = x => [].concat(x.posture).every(q => CM.POSTURE.includes(q)) && x.supports.every(q => CM.SUPPORT.includes(q))
      && x.free.every(q => CM.LIMB.includes(q)) && CM.SIDE.includes(x.side) && CM.RESPONSE_CLASS.includes(x.class) && x.hold.compatible.every(q => CM.HOLD.includes(q)) && x.hold.clears.every(q => CM.HOLD.includes(q));
    ok('clip data: response gives the class, posture, supports, free limbs, side, hold and end of an escape in the names of the game; Success clears the hold, Fail does not',
      !!Rs && !!Rf && inVocab(Rs) && Rs.class === 'escape' && Rs.posture === 'Base' && Rs.side === 'Out' && Rs.opponentSide === 'L' && same(Rs.hold.compatible, ['Waist']) && same(Rs.hold.clears, ['Waist'])
      && Rs.end.position === 'NEUTRAL' && Rs.end.posture === 'Standing' && Rs.end.onTop === null && Rs.end.holdCleared === true && Rs.end.contacts.length === 0
      && Rf.end.posture === 'Base' && Rf.end.onTop === 'B' && Rf.end.holdCleared === false && Rs.start.contacts.length === 2 && !start.sexes.Male.response && !!start.sexes.Male.legal,
      Rs ? `${Rs.class} ${Rs.posture} ${Rs.side}; supports ${Rs.supports.join(' ')}; free ${Rs.free.join(' ')}` : 'no response');
    ok('clip data: a mirror image exchanges left and right; the grips at the end are those of the position the clip ends on; a response spec without data is reported',
      !!Rm && same(Rm.supports, Rs.supports.map(x => x.replace(/[LR]$/, q => (q === 'L' ? 'R' : 'L'))).sort((a, b) => CM.SUPPORT.indexOf(a) - CM.SUPPORT.indexOf(b))) && Rm.opponentSide === 'R' && Rm.side === Rs.side
      && Rf.end.contactsFrom === 'position' && same(Rf.end.contacts.map(x => `${x.by} ${x.effector} ${x.bone}`), ['B hand_l upperarm_l', 'B hand_r pelvis'])
      && same(Rm.end.contacts.map(x => `${x.by} ${x.effector} ${x.bone}`), ['B hand_r upperarm_r', 'B hand_l pelvis']) && same([...cmB.missing], ['NewEscape']) && !unknown.sexes.Male.response,
      Rm ? `mirror image: supports ${Rm.supports.join(' ')}, opponent on ${Rm.opponentSide}; missing: ${[...cmB.missing].join()}` : 'no response');
    const againText = JSON.stringify(resp);
    for (const r of resp) cmB.apply(r);
    // the library on disk: every clip of the manifest carries the data (node tools/branch.mjs index)
    const man = JSON.parse(fs.readFileSync(path.join(ANIM, 'Branch', 'manifest.json'), 'utf8')), noLegal = man.clips.filter(x => !x.legal || ['folk', 'free', 'greco'].some(k => typeof x.legal[k] !== 'boolean'));
    const withResp = man.clips.filter(x => x.response), badResp = withResp.filter(x => !inVocab(x.response) || !x.response.end.posture), byTech = new Map();
    for (const x of man.clips) { const k = `${x.technique}|${x.mirrored}|${x.sex}`, v = JSON.stringify([x.legal.folk, x.legal.free, x.legal.greco]); byTech.set(k, (byTech.get(k) || new Set()).add(v)); }
    ok('clip data: a second merge changes nothing; in manifest.json every clip has legal (the same for the Success and the Fail of a technique) and every response uses the names of the game',
      JSON.stringify(resp) === againText && man.clips.length > 0 && noLegal.length === 0 && withResp.length > 100 && badResp.length === 0 && [...byTech.values()].every(v => v.size === 1),
      `${man.clips.length} clips, ${withResp.length} with response; without legal ${noLegal.length}, response names not understood ${badResp.length}${badResp[0] ? ' (' + badResp[0].clip + ')' : ''}`);
    const check = run(process.execPath, ['--check', path.join(ANIM, 'tools', 'me.mjs')]);
    ok('tools/me.mjs parses (manifest writes notifies and files.notifies)', check.code === 0 && /files\.notifies|notifies: sex/.test(fs.readFileSync(path.join(ANIM, 'tools', 'me.mjs'), 'utf8')), check.err.trim().split('\n')[0] || 'node --check ok');
  });

  // ---- FBX round trip (design 6b) -------------------------------------------------------------------------------
  // Exports wrestler ci of the decorated project (no contacts, so a single wrestler's clip reproduces the
  // timeline exactly), validates the FBX, re-imports it with and without the editor data and compares the
  // joints at every frame with the timeline and with the file.
  async function roundTrip(page, label, ci, project = decorated) {
    const exported = await page.call(async (project, ci) => {
      const { T, t, e, api, X } = window.__t;
      await api.setProject(project);
      e.io.exp.exportOptions.step = 1;
      const id = T.project.chars[ci].id;
      // With the contacts of the timeline (data check), then without them (joint checks: a clip of one
      // wrestler does not carry the contacts of the other one).
      const full = { fbx: (await api.exportClip({ step: 1, space: 'shared' })).files[`${id}.fbx`], data: t.dataOf(ci), project: api.project() };
      T.project.contacts = []; t.commit();
      const withBlock = (await api.exportClip({ step: 1, space: 'shared' })).files[`${id}.fbx`];
      const extra = X.fbxRoundTrip.extraTranslated(T.baked, ci);
      const plain = (await api.exportClip({ step: 1, space: 'shared', embed: false })).files[`${id}.fbx`];
      const view = T.rigs[ci].view;
      return { full, withBlock, plain, extra, id, data: t.dataOf(ci), project: api.project(), length: T.project.length, fps: T.project.fps, setting: api.fbxRoundTrip().embed,
        stock: view.bones.filter((b, i) => view.parentIdx[i] < 0 || b.name === 'pelvis').map(b => b.name), skeleton: T.rigs[ci].source };
    }, project, ci);
    const v = validateFbx(exported.withBlock), v0 = validateFbx(exported.plain);
    const expectTr = [...new Set([...exported.stock, ...exported.extra])].sort().join();
    ok(`${label}: strict ASCII FBX validator`, v.errors.length === 0 && v0.errors.length === 0 && v.keys === exported.length + 1 && v.models === v.rotated.length,
      v.errors.concat(v0.errors).slice(0, 3).join('; ') || `${v.objects} objects, ${v.models} models, ${v.curves} curves of ${v.keys} keys, ${v.comments} comment lines`);
    ok(`${label}: translation curves for every bone whose translation varies`, v.translated.slice().sort().join() === expectTr && exported.extra.length > 0 && v0.translated.slice().sort().join() === expectTr, `translated: ${v.translated.join(', ')}`);
    const blockLines = exported.withBlock.split('\n').filter(l => l.startsWith('; ')).length - 3;
    const sameBody = exported.withBlock.slice(exported.withBlock.indexOf('\nObjects:')) === exported.plain.slice(exported.plain.indexOf('\nObjects:'));
    ok(`${label}: MotionEditor-Project block after the header, comment lines only, toggled per export`, /^; FBX 7\.4\.0 project file\n; Created by Motion Editor[^\n]*\n; -+\n; MotionEditor-Project-Begin v1 utf8-json-base64\n/.test(exported.withBlock)
      && exported.withBlock.includes('\n; MotionEditor-Project-End\n') && !exported.plain.includes('MotionEditor-Project') && sameBody && v.comments === v0.comments + blockLines && exported.setting === true,
      `${exported.skeleton}: ${blockLines - 2} base64 lines; curves identical with and without the block: ${sameBody}`);
    // three.js FBXLoader (the loader the editor bundles) parses the file on its own.
    const loader = await page.call(text => {
      const { core } = window.__t;
      const group = new core.zp().parse(new TextEncoder().encode(text).buffer, '');
      const clip = group.animations[0];
      return { clips: group.animations.length, tracks: clip ? clip.tracks.length : 0, duration: clip ? clip.duration : 0, positions: clip ? clip.tracks.filter(x => x.name.endsWith('.position')).map(x => x.name.split('.')[0]).sort().join() : '' };
    }, exported.withBlock);
    ok(`${label}: three.js FBXLoader parses the file`, loader.clips === 1 && loader.tracks > 20 && Math.abs(loader.duration - exported.length / exported.fps) < 1e-3 && loader.positions === expectTr, `${loader.tracks} tracks, ${fmt(loader.duration, 3)} s, positions ${loader.positions}`);

    // Re-import (1): with the block and matching curves the data is restored exactly.
    const edited = shiftCurve(exported.withBlock, curveIds(exported.withBlock, ci === 0 ? 'lowerarm_l' : 'lowerarm_r')['Lcl Rotation'].Y, 4);
    const r = await page.call(async (ex, ci, edited) => {
      const { T, t, e, api, X } = window.__t, out = {};
      const reference = async text => t.filePoses(text, ci, ex.length, ex.fps);
      // (0) restore of the wrestler's data with its contacts
      await api.setProject(ex.full.project);
      let clips = await e.io.clipIo.clipsFromFile(new File([ex.full.fbx], `RT_${ex.id}_contacts.fbx`), ci);
      e.io.clips.quickLoad(clips[0]);
      out.full = { restored: !!clips[0].restored, data: t.dataOf(ci) };
      await api.setProject(ex.project);
      const timeline = t.solveAll();
      const file = await reference(ex.withBlock);
      out.exportVsFile = t.poseDiff(timeline, file, ci);
      t.toasts.length = 0;
      const id = ex.id, name = n => new File([n === 'edited' ? edited : n === 'plain' ? ex.plain : ex.withBlock], `RT_${id}_${n}.fbx`);
      // (1) restore
      clips = await e.io.clipIo.clipsFromFile(name('block'), ci);
      out.restored = { n: clips.length, restored: !!clips[0].restored, fit: !!clips[0].fit, toast: t.toasts.filter(x => /editor data restored/.test(x)).length };
      e.io.clips.quickLoad(clips[0]);
      out.data = t.dataOf(ci);
      out.restoreVsTimeline = t.poseDiff(t.solveAll(), timeline, ci);
      out.panel = X.fbxRoundTrip.lastImport;
      // (2) no block: stock fit plus residual
      await api.setProject(ex.project);
      t.toasts.length = 0;
      const t0 = performance.now();
      clips = await e.io.clipIo.clipsFromFile(name('plain'), ci);
      out.fitMs = Math.round(performance.now() - t0);
      out.fit = clips[0].fit || null; out.fitRestored = !!clips[0].restored;
      e.io.clips.quickLoad(clips[0]);
      const fitted = t.solveAll();
      out.fitVsFile = t.poseDiff(fitted, file, ci);
      out.fitVsTimeline = t.poseDiff(fitted, timeline, ci);
      out.fitChannels = Object.keys(T.project.chars[ci].channels).filter(k => X.isExtId(k)).length;
      out.otherKept = JSON.stringify(t.dataOf(1 - ci).channels) === JSON.stringify(JSON.parse(JSON.stringify(ex.project.chars[1 - ci].channels)));
      // (3) block present, curves edited by another program: the hash differs, the file is fitted.
      await api.setProject(ex.project);
      t.toasts.length = 0;
      clips = await e.io.clipIo.clipsFromFile(name('edited'), ci);
      out.edited = { restored: !!clips[0].restored, fit: !!clips[0].fit, warn: t.toasts.some(x => x.startsWith('warn:') && /curves were changed/.test(x)) };
      e.io.clips.quickLoad(clips[0]);
      out.editedVsFile = t.poseDiff(t.solveAll(), await reference(edited), ci);
      out.editedMoved = t.poseDiff(t.solveAll(), timeline, ci);
      // (4) residual fit off: only the stock fit (the setting of the panel).
      await api.setProject(ex.project);
      X.fbxRoundTrip.setResidual(false);
      clips = await e.io.clipIo.clipsFromFile(name('plain'), ci);
      X.fbxRoundTrip.setResidual(true);
      e.io.clips.quickLoad(clips[0]);
      out.stockOnly = t.poseDiff(t.solveAll(), file, ci);
      return out;
    }, exported, ci, edited);
    const f = x => `${fmt(x.pos, 3)} cm (${x.posAt}), ${fmt(x.rot, 3)}° (${x.rotAt})`;
    ok(`${label}: the exported FBX reproduces the timeline (every bone, every frame)`, r.exportVsFile.pos < 0.05 && r.exportVsFile.rot < 0.05, `${f(r.exportVsFile)} over ${r.exportVsFile.frames} frames x ${r.exportVsFile.bones} bones`);
    const dd = differs(exported.data, r.data, 0), df = differs(exported.full.data, r.full.data, 0), d = exported.full.data;
    ok(`${label}: re-import with the block restores channels, tracks, notifies, drivers and contacts exactly`, r.restored.n === 1 && r.restored.restored && !r.restored.fit && r.restored.toast === 1 && !dd && r.full.restored && !df && d.contacts.length > 0 && r.panel && r.panel.mode === 'restored',
      dd || df || `restored without a fit: ${Object.keys(d.channels).length} channels, ${d.tracks.length} tracks, ${d.notifies.length} notifies, ${d.drivers.length} driver groups, ${d.contacts.length} contacts`);
    ok(`${label}: restored clip solves to the timeline's pose`, r.restoreVsTimeline.pos < 1e-3 && r.restoreVsTimeline.rot < 1e-3, f(r.restoreVsTimeline));
    ok(`${label}: re-import without the block: stock fit + FK residual < 0.5 cm / 0.5° at every frame`, r.fit && !r.fitRestored && r.fitVsFile.pos < 0.5 && r.fitVsFile.rot < 0.5 && r.fitVsTimeline.pos < 0.5 && r.fitVsTimeline.rot < 0.5 && r.fitChannels > 0 && r.otherKept,
      `vs file ${f(r.fitVsFile)}; vs timeline ${f(r.fitVsTimeline)}; ${r.fit ? `${r.fit.channels.length} residual channels, ${r.fit.keys} keys, ${r.fit.passes} passes, thinned ${r.fit.thinned}` : 'no fit'}; ${r.fitMs} ms`);
    ok(`${label}: edited curves (hash mismatch): warning, fitted to the edited file`, !r.edited.restored && r.edited.fit && r.edited.warn && r.editedVsFile.pos < 0.5 && r.editedVsFile.rot < 0.5 && r.editedMoved.rot > 2,
      `vs edited file ${f(r.editedVsFile)}; the edit moved the pose by ${fmt(r.editedMoved.rot, 2)}°`);
    ok(`${label}: residual fit off: only the stock fit (larger error, as before 1.2)`, r.stockOnly.pos > r.fitVsFile.pos, `stock fit alone ${f(r.stockOnly)}`);
  }

  await section('FBX round trip: wrestler A', async () => { await roundTrip(p, 'FBX A', 0); });
  await section('FBX round trip: wrestler B', async () => { await roundTrip(p, 'FBX B', 1); });

  // Review finding: restoring the FBX of one wrestler deleted the notifies and contacts of the other one,
  // so a project of two wrestlers did not survive A.fbx + B.fbx. The decorated project has notifies for
  // A, for B and for both, tracks and FK on both wrestlers and the 13 contacts of T_KneeTap_R_S.
  await section('FBX round trip: both wrestlers', async () => {
    const r = await p.call(async project => {
      const { T, t, e, api } = window.__t, out = {};
      await api.setProject(project);
      e.io.exp.exportOptions.step = 1;
      const ex = await api.exportClip({ step: 1, space: 'shared' }), plain = await api.exportClip({ step: 1, space: 'shared', embed: false });
      const fbx = (id, embed = true) => new File([(embed ? ex : plain).files[`${id}.fbx`]], `RT2_${id}${embed ? '' : '_plain'}.fbx`);
      const load = async (id, ci, embed) => { const clips = await e.io.clipIo.clipsFromFile(fbx(id, embed), ci); e.io.clips.quickLoad(clips[0]); return !!clips[0].restored; };
      const ref = t.solveAll(), pose = () => { const s = t.solveAll(); return [0, 1].map(ci => t.poseDiff(s, ref, ci)); };
      out.want = t.whole();
      out.owned = T.project.contacts.map(c => c.char).join('');
      // (a) A.fbx back into the project it came from
      out.a = { restored: await load('A', 0, true), whole: t.whole(), pose: pose() };
      // (b) A.fbx and then B.fbx, (c) B.fbx and then A.fbx
      await api.setProject(project);
      out.b = { restored: (await load('A', 0, true)) && (await load('B', 1, true)), whole: t.whole(), pose: pose() };
      await api.setProject(project);
      out.c = { restored: (await load('B', 1, true)) && (await load('A', 0, true)), whole: t.whole(), pose: pose() };
      // (d) A.fbx without the block (stock fit + residual): what wrestler B owns stays, so B keeps its motion.
      await api.setProject(project);
      const markers = JSON.stringify((T.project.markers || []).map(m => [m.f, m.name]));
      out.d = { restored: await load('A', 0, false), owned: T.project.contacts.map(c => c.char).join(''), notifies: t.list(), pose: pose(), markers: JSON.stringify((T.project.markers || []).map(m => [m.f, m.name])) === markers && markers !== '[]' };
      return out;
    }, decorated);
    const sortChars = s => s.split('').sort().join('');
    const f = x => `A ${fmt(x[0].pos, 4)} cm / ${fmt(x[0].rot, 4)}°, B ${fmt(x[1].pos, 4)} cm / ${fmt(x[1].rot, 4)}°`;
    const exact = x => x.every(d => d.pos < 1e-6 && d.rot < 1e-4);
    const da = differs(r.want, r.a.whole, 0), db = differs(r.want, r.b.whole, 0), dc = differs(r.want, r.c.whole, 0);
    ok('FBX of one wrestler restored into its project leaves the whole project unchanged (notifies and contacts of the other wrestler stay)', r.a.restored && !da && exact(r.a.pose) && r.want.contacts.length === 13 && r.want.notifies.length === 4,
      da || `${r.want.contacts.length} contacts (${sortChars(r.owned)}), ${r.want.notifies.length} notifies; solve: ${f(r.a.pose)}`);
    ok('A.fbx then B.fbx (and B then A) restore the whole project and the solved poses of both wrestlers', r.b.restored && r.c.restored && !db && !dc && exact(r.b.pose) && exact(r.c.pose),
      db || dc || `A then B: ${f(r.b.pose)}; B then A: ${f(r.c.pose)}`);
    ok('fitted A.fbx (no block) keeps the contacts and notifies of wrestler B, so B keeps its motion', !r.d.restored && sortChars(r.d.owned).replace(/A/g, '') === sortChars(r.owned).replace(/A/g, '') && !/A/.test(r.d.owned)
      && /GripWindow@8\+12/.test(r.d.notifies) && !/FootPlant/.test(r.d.notifies) && r.d.pose[1].pos < 1 && r.d.pose[0].pos < 0.5, `contacts after: ${r.d.owned || 'none'}; notifies ${r.d.notifies}; ${f(r.d.pose)}`);
    ok('fitted A.fbx (no block) keeps the markers and the notifies shared by both wrestlers', r.d.markers && /Impact@/.test(r.d.notifies) && /Recover@/.test(r.d.notifies), `notifies ${r.d.notifies}; markers kept ${r.d.markers}`);
  });

  // Integration review findings of the FBX round trip.
  await section('FBX round trip: name, order, edited curves, own space, toggles, isolated fit, view flags', async () => {
    const files = await p.call(async project => {
      const { T, e, api } = window.__t;
      await api.setProject(project);
      // Groups on both wrestlers, listed A, B, A.
      for (const [ci, name] of [[0, 'A one'], [1, 'B one'], [0, 'A two']]) api.drivers.addGroup(ci, { name });
      e.io.exp.exportOptions.step = 1;
      const ex = await api.exportClip({ step: 1, space: 'shared' }), own = await api.exportClip({ step: 1, space: 'own', embed: false });
      return { shared: ex.files['A.fbx'], own: own.files['A.fbx'] };
    }, decorated);
    files.edited = shiftCurve(files.shared, curveIds(files.shared, 'lowerarm_l')['Lcl Rotation'].Y, 4);
    const r = await p.call(async (project, files) => {
      const { T, t, e, api, X, S } = window.__t, out = {};
      const order = () => T.project.drivers.groups.map(g => g.name).join();
      out.orderBefore = order(); out.name = T.project.name;
      const fileOf = (text, name) => new File([text], name);
      const ref = t.solveAll();
      // (1) restore keeps the clip name and the order of the groups
      let clips = await e.io.clipIo.clipsFromFile(fileOf(files.shared, 'Renamed_file_A.fbx'), 0);
      e.io.clips.quickLoad(clips[0]);
      out.restoredName = T.project.name; out.orderAfter = order();
      // (2) edited curves: the fitted clip keeps the notifies and markers of the block
      const saved = api.project();
      T.project.notifies = []; T.project.markers = []; S.commit('emptied');
      t.toasts.length = 0;
      clips = await e.io.clipIo.clipsFromFile(fileOf(files.edited, 'Edited_A.fbx'), 0);
      e.io.clips.quickLoad(clips[0]);
      out.edited = { fit: !!clips[0].fit, notifies: t.list(), markers: (T.project.markers || []).length, wantMarkers: (saved.markers || []).length };
      // (3) own space, no block: the fitted wrestler stays where it was
      await api.setProject(project);
      const before = X.compile(T.project).chars;
      t.toasts.length = 0;
      clips = await e.io.clipIo.clipsFromFile(fileOf(files.own, 'Own_A.fbx'), 0);
      out.isolated = X.compile(T.project).chars === before;          // the fit did not replace the compiled project
      e.io.clips.quickLoad(clips[0]);
      out.own = t.poseDiff(t.solveAll(), ref, 0);
      out.ownToast = t.toasts.filter(x => /own space/.test(x)).length;
      // (4) the toggles of the FBX ROUND TRIP section switch both ways
      document.querySelector('nav.tabs button[data-tab="bake"]').click();
      await new Promise(r => setTimeout(r, 120));
      const row = [...document.querySelectorAll('.p-bake .row.pinrow')].find(x => /Embed editor data in FBX/.test(x.textContent));
      const sw = row && row.querySelector('button.toggle'), states = [];
      if (sw) for (let i = 0; i < 3; i++) { sw.click(); states.push(api.fbxRoundTrip().embed); }
      if (api.fbxRoundTrip().embed !== true && sw) sw.click();
      out.toggle = states.join();
      const rmRow = [...document.querySelectorAll('.p-bake .row.pinrow')].find(x => /Root motion/.test(x.textContent));
      const rm = rmRow && rmRow.querySelector('button.toggle'), rmStates = [];
      if (rm) for (let i = 0; i < 2; i++) { rm.click(); rmStates.push(e.io.exp.exportOptions.rootMotion); }
      out.rootMotion = rmStates.map(v => typeof v + ':' + v).join();
      document.querySelector('nav.tabs button[data-tab="animate"]') && document.querySelector('nav.tabs button[data-tab="animate"]').click();
      // (5) the translation flags follow trust (no project event)
      await api.setProject(project);
      const g = api.drivers.addGroup(0, { name: 'Forearm offset' });
      api.drivers.setScript(g, '$lowerarm_l.axis.x = 3;\n');
      const p2 = api.project();
      api.trustScripts(false); await api.setProject(p2);
      const view = T.rigs[0].view, bi = view.bones.findIndex(b => b.name === 'lowerarm_l');
      await new Promise(r => setTimeout(r, 30));
      const off = view.translate[bi];
      api.trustScripts(true);
      await new Promise(r => setTimeout(r, 60));
      out.flags = [off, view.translate[bi]].join();
      return out;
    }, decorated, files);
    ok('FBX restore keeps the name of the exported clip and the order of the driver groups', r.restoredName === r.name && r.orderAfter === r.orderBefore, `${r.restoredName} / ${r.name}; ${r.orderAfter} / ${r.orderBefore}`);
    ok('FBX with edited curves: the fitted clip keeps the notifies and markers of its block', r.edited.fit && /FootPlant_L@/.test(r.edited.notifies) && /Impact@/.test(r.edited.notifies) && r.edited.markers === r.edited.wantMarkers && r.edited.markers > 0, `${r.edited.notifies}; markers ${r.edited.markers}/${r.edited.wantMarkers}`);
    ok('FBX in own space without the block: the fitted wrestler keeps its place in the project', r.own.pos < 0.5 && r.own.rot < 0.5 && r.ownToast === 1, `${fmt(r.own.pos, 3)} cm (${r.own.posAt}), ${fmt(r.own.rot, 3)}° (${r.own.rotAt}); toast ${r.ownToast}`);
    ok('the residual fit leaves the compiled project of the timeline alone', r.isolated);
    ok('the toggles of the FBX ROUND TRIP section and Root motion switch both ways with a boolean', r.toggle === 'false,true,false' && r.rootMotion === 'boolean:false,boolean:true', `${r.toggle} | ${r.rootMotion}`);
    ok('the translation flags of the view follow a change of trust', r.flags === '0,1', r.flags);
  });

  await section('FBX: projects without 1.2 data, Definitions, baked JSON, viewport', async () => {
    const r = await p.call(async (knee, project) => {
      const { T, t, e, api, core, X, S } = window.__t, out = {};
      await api.setProject(knee); t.strip(); t.commit();
      out.now = (await api.exportClip({ step: 1, embed: false })).files['A.fbx'];
      out.stock = core._y(core.bM(T.baked, 0));                   // the 1.1 writer on the same bake
      out.extra = X.fbxRoundTrip.extraTranslated(T.baked, 0);
      // Baked JSON: the local translation of the head follows fk.head.pos.
      await api.setProject(project);
      const json = JSON.parse(core.lm(await core.mo(() => {}))), A = json.characters[0], head = A.bones.findIndex(x => x.name === 'head'), spine = A.bones.findIndex(x => x.name === 'spine_01');
      const span = k => { const v = A.frames.map(fr => fr.slice(k * 7, k * 7 + 3)); return Math.max(...[0, 1, 2].map(i => Math.max(...v.map(x => x[i])) - Math.min(...v.map(x => x[i])))); };
      out.json = { head: span(head), spine: span(spine) };
      // Viewport: the head of A is translated while fk.head.pos has data, back at rest without it.
      const view = T.rigs[0].view, hi = view.bones.findIndex(x => x.name === 'head');
      out.view = [view.translate[hi]];
      delete T.project.chars[0].channels['fk.head.pos']; t.commit();
      out.view.push(view.translate[hi], view.bones[hi].position.distanceTo(view.restLocal[hi].p) < 1e-9);
      S.undo();
      out.view.push(view.translate[hi]);
      return out;
    }, knee, decorated);
    const vs = validateFbx(r.stock), vn = validateFbx(r.now);
    const body = s => s.slice(s.indexOf('\nObjects:'));
    ok('FBX of a project without fk.<bone>.pos: curves identical to the stock writer', body(r.stock) === body(r.now) && r.extra.length === 0 && vn.translated.sort().join() === 'pelvis,root', `translated ${vn.translated.join(', ')}`);
    ok('FBX Definitions counts (stock writer patched: total = sum of the types)', vs.errors.length === 0 && vn.errors.length === 0, vs.errors.concat(vn.errors).slice(0, 2).join('; ') || `${vn.objects} objects`);
    ok('baked JSON carries the translation of bones with fk.<bone>.pos', r.json.head > 2 && r.json.spine < 1e-6, `head moves ${fmt(r.json.head, 2)}, spine_01 ${fmt(r.json.spine, 6)} (skeleton units)`);
    ok('viewport translates a bone while it has fk.<bone>.pos data and resets it afterwards', r.view.join() === '1,0,true,1', r.view.join());
  });

  // ---- the second skeleton -------------------------------------------------------------------------------------
  await section('SK_Female', async () => {
    const rig = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Female.fbx'))})`);
    const sources = await p.call(() => window.__t.T.rigs.map(r => r.source).join());
    ok('load character SK_Female', /SK_Female/.test(rig.source) && /SK_Female/.test(sources), `${rig.source}; wrestlers ${sources}`);
    // The decorated project on the second skeleton (setProject of the SK_Male project would bring SK_Male back).
    const r = await p.call(async () => {
      const { t, api } = window.__t;
      t.decorate();
      const ex = await api.exportClip({ step: 2 });
      const sc = JSON.parse(ex.files[ex.meta.notifiesFile]);
      return { project: api.project(), skeleton: sc.skeleton, chars: sc.characters.map(c => c.skeleton).join(), n: sc.notifies.length };
    });
    ok('SK_Female: sidecar names the skeleton of each wrestler', /SK_Female/.test(r.skeleton) && r.chars.split(',').every(x => /SK_Female/.test(x)) && r.n === 4, `${r.skeleton}; ${r.n} notifies`);
    await roundTrip(p, 'FBX SK_Female A', 0, r.project);
    await roundTrip(p, 'FBX SK_Female B', 1, r.project);
  });

  // ---- screenshots and layout ----------------------------------------------------------------------------------
  await section('screenshots', async () => {
    await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
    for (const w of [1680, 1440]) {
      // A background tab may not paint, so each page is brought to the front before it is captured.
      let page = p;
      if (w === 1440) {
        p3 = page = await openEditor(b, fileUrl('MotionEditor.html'), { width: 1440, height: 900 });
        await p3.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
      }
      await page.send('Page.bringToFront');
      const lay = await page.call(async project => {
        const { T, api, X, e } = window.__t, wait = ms => new Promise(r => setTimeout(r, ms));
        await api.setProject(project);
        document.querySelector('nav.tabs [data-tab="markers"]').click();
        window.__goto(15);
        X.notifies.select(T.project.notifies.find(n => n.name === 'FootPlant_L').id);
        await wait(300);
        const sec = document.querySelector('.p-markers .ntf-sec'), panel = document.querySelector('.p-markers');
        const card = sec.querySelector('.ntf.sel');
        card.scrollIntoView({ block: 'center' });
        await wait(200);
        const over = [...sec.querySelectorAll('input, textarea, select, button')].filter(x => { const r = x.getBoundingClientRect(), pr = panel.getBoundingClientRect(); return r.width > 0 && (r.right > pr.right + 1 || r.left < pr.left - 1); }).length;
        return { w: innerWidth, h: innerHeight, over, scroll: document.documentElement.scrollWidth - innerWidth, rows: e.tl.rows.filter(r => r.lane && r.lane.id === 'notifies').length };
      }, decorated);
      await page.screenshot(path.join(OUT, 'shots', `markers_${w}.png`));
      const bake = await page.call(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), { e } = window.__t;
        document.querySelector('nav.tabs [data-tab="bake"]').click();
        await e.io.exp.bake(); MotionEditor.internals.Ze('baked');
        await wait(400);
        const body = document.querySelector('.p-bake .insp-body'), sec = [...body.querySelectorAll('.sec')].find(s => /FBX ROUND TRIP/.test(s.textContent));
        body.scrollTop = sec ? sec.offsetTop - 260 : 0;
        await wait(300);
        const pr = document.querySelector('.p-bake').getBoundingClientRect();
        return { found: !!sec, over: sec ? [...sec.querySelectorAll('*')].filter(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.right > pr.right + 1; }).length : -1 };
      });
      await page.screenshot(path.join(OUT, 'shots', `bake_${w}.png`));
      ok(`layout at ${w} px: Markers & Notifies and Bake & Export sections fit the panel`, lay.w === w && lay.over === 0 && lay.scroll <= 0 && lay.rows === 3 && bake.found && bake.over === 0,
        `${lay.w}x${lay.h}; ${lay.rows} notify rows; controls outside the panel: ${lay.over} / ${bake.over}; screenshots in ${path.join(OUT, 'shots')}`);
    }
  });

  // ---- console --------------------------------------------------------------------------------------------------
  const expected = /FBXLoader|Motion Editor notifies: test/;
  const lines = [p, p2, p3].filter(Boolean).flatMap(x => x.console).filter(l => /^\[(error|exception|warning)\]/.test(l) && !expected.test(l));
  ok('no unexpected errors on the console', lines.length === 0, lines.slice(0, 5).join(' || '));
} catch (err) {
  failed++;
  console.error('ERROR', err.message);
} finally {
  await b.close();
}
console.log(failed ? `${failed} check${failed === 1 ? '' : 's'} failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
