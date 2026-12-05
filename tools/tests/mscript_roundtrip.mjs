// Motion Script round trip (tools/MSCRIPT.md): decompile -> compile reproduces the clip exactly.
//
//   node tools/tests/mscript_roundtrip.mjs [--all] [--no-editor]
//
//   1. Library: at least 60 projects of Branch/ spread over the series, both sexes, authored and mirrored (Left, Mirror
//      images), the near-fall ladder rungs (count notifies, continuation windows), game originals (FK channels, path
//      type, root keys), all with grips; --all takes every project. Each in the absolute and the relative view:
//      canon(compile(decompile(p))) === canon(p).
//   2. Projects made in the headless editor with tracks, foot-lock mat pins and a driver group, round-tripped the same way.
//   3. Solved poses: 10 of the library projects and their round trip loaded into the editor, api.probe on 5 frames,
//      every joint of both wrestlers compared (0.000 cm).
//   4. Edits: one number changed, a delay inserted, a relative move changed; each compiles, loads in the editor without
//      errors and validates; the change is where it should be.
//   5. The examples of tools/mscript_examples/ compile, load, validate, and get a contact sheet (MOTION_WORK/mscript/).
//   6. The movement library on SK_Male and on the mannequin (no unreachable target, no foot slide, speeds in the limits).
//   7. Movements in the editor: the pins of two examples captured from the solved pose, the project read back and
//      decompiled with the calls, compiled again with other body measures.
//
//   Without the editor (they also run with --no-editor), after the library:
//   A. Scripts written by mscript 1.0 (tools/mscript_examples/legacy/: ids by position, tracks and drivers as data in
//      extras) compile to the project they stood for.
//   B. Tracks and driver groups as statements: the example, edits through the statements (a key, a weight, an option,
//      an assignment, a new primitive with a key, the script, a delay), 240 made-up projects with plain and odd tracks
//      and groups, and fields of the project that the editor does not know (a large `chain`, a field of a wrestler).
//   C. stepTo and the movements come back as calls: each with its standard arguments and with other options, the
//      standards of defaults(), joined calls, grips and pins before them, body measures other than the built-in ones,
//      a call rekeyed by a later statement, and 150 made-up scripts; the library is not touched by that pass.
//   D. Ids: deleting, inserting, moving and reordering mark, notify, snapTo, track and driver statements changes no
//      other id (also of two with one name and of two contacts with one signature); new statements get the same id
//      wherever they stand.
//
// Output: PASS / FAIL lines; exit code 1 when anything fails. MOTION_PORT (default 10320) and MOTION_WORK as the suites.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Browser } from '../cdp.mjs';
import { MScript, loadPoses, compileText } from '../mscript.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ANIM = path.resolve(here, '..', '..');
const WORK = path.join(process.env.MOTION_WORK || path.join(ANIM, '_work'), 'mscript');
const PORT = +(process.env.MOTION_PORT || 10320);
const ALL = process.argv.includes('--all'), NO_EDITOR = process.argv.includes('--no-editor');
fs.mkdirSync(WORK, { recursive: true });
let failed = 0, passed = 0;
const ok = (name, cond, detail = '') => { if (cond) passed++; else failed++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ': ' + detail : ''}`); };
const poses = loadPoses();
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const rel = f => path.relative(ANIM, f).replace(/\\/g, '/');

// ---- 1. the library -------------------------------------------------------------------------------------------
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.motion.json')) files.push(p); } })(path.join(ANIM, 'Branch'));
function pick() {
  if (ALL) return files;
  const bySeries = new Map();
  for (const f of files) { const s = rel(f).split('/')[1]; if (!bySeries.has(s)) bySeries.set(s, []); bySeries.get(s).push(f); }
  const out = new Set();
  // two clips (one male, one female) of every series
  for (const list of bySeries.values()) {
    const m = list.find(f => /\/Male\//.test(rel(f))), fe = list.slice().reverse().find(f => /\/Female\//.test(rel(f)));
    if (m) out.add(m); if (fe) out.add(fe);
  }
  // categories that must be there
  const want = [/_L_[SF]\.motion\.json$/, /Mirror images\//, /NearFall[234]/, /Peterson Near Fall/, /Game originals\/Techniques/, /Game originals\/Locomotion/, /Position idles\/[A-Z]+ \(mirror image\)/, /Tie Loop/, /StartTopDown/];
  for (const re of want) for (const sex of ['Male', 'Female']) { const f = files.find(x => re.test(rel(x)) && rel(x).includes(`/${sex}/`) && !out.has(x)); if (f) out.add(f); }
  return [...out];
}
const sample = pick();
const stats = { files: 0, same: 0, sameRel: 0, mirrored: 0, female: 0, male: 0, rungs: 0, contacts: 0, notifies: 0, originals: 0, poseCalls: 0, lines: 0 };
const fails = [];
for (const f of sample) {
  const p = read(f), r = rel(f);
  stats.files++;
  if (/_L_|Mirror|mirror image/.test(r)) stats.mirrored++;
  if (r.includes('/Female/')) stats.female++; else stats.male++;
  if (/Near Fall|NearFall/.test(r)) stats.rungs++;
  if (/Game originals/.test(r)) stats.originals++;
  if ((p.contacts || []).length) stats.contacts++;
  if ((p.notifies || []).some(n => n.track === 'Count' || (n.payload && n.payload.window === 'continuation'))) stats.notifies++;
  for (const relative of [false, true]) {
    const { text } = MScript.decompile(p, { poses, relative });
    if (!relative) { stats.lines += text.split('\n').length; stats.poseCalls += (text.match(/\.pose\(/g) || []).length; }
    const c = MScript.compile(text, { poses });
    const d = c.ok ? MScript.diff(p, c.project, '', [], 4) : c.errors.slice(0, 2).map(e => `line ${e.line}: ${e.msg}`);
    if (!d.length) relative ? stats.sameRel++ : stats.same++;
    else fails.push(`${r} (${relative ? 'relative' : 'absolute'}): ${d.join('; ')}`);
  }
}
ok(`library round trip, absolute view (${stats.files} projects)`, stats.same === stats.files && stats.files >= 60, `${stats.same} identical; ${stats.male} male, ${stats.female} female, ${stats.mirrored} mirrored, ${stats.rungs} ladder rungs, ${stats.originals} game originals, ${stats.contacts} with grips, ${stats.notifies} with count or continuation notifies; ${stats.poseCalls} pose() calls in ${stats.lines} lines${fails.length ? '; ' + fails.slice(0, 3).join(' | ') : ''}`);
ok(`library round trip, relative view (${stats.files} projects)`, stats.sameRel === stats.files, `${stats.sameRel} identical`);

// ---- helpers of the parts without the editor -----------------------------------------------------------------------
const EX = path.join(ANIM, 'tools', 'mscript_examples');
const compile = (text, o = {}) => MScript.compile(text, { poses, ...o });
const mustCompile = (text, o = {}) => { const c = compile(text, o); if (!c.ok) throw new Error(c.errors.map(e => `line ${e.line}: ${e.msg}`).join('; ')); return c; };
// the differences between a project and what a script compiles to (none: the same project)
const diffOf = (p, text, o = {}, max = 4) => { const c = compile(text, o); return c.ok ? MScript.diff(p, c.project, '', [], max) : c.errors.slice(0, 2).map(e => `line ${e.line}: ${e.msg}`); };
const bothViews = (p, o = {}) => [false, true].flatMap(relative => diffOf(p, MScript.decompile(p, { poses, relative, ...o }).text));
const rigOf = sex => { const r = read(path.join(ANIM, 'tools', 'rigs', `rig_${sex.toLowerCase()}.json`)), x = { restPelvis: r.restPelvis, shoulder: r.rest.upperarm_l, hip: r.rest.thigh_l, arm: r.arm[0] + r.arm[1], leg: r.leg[0] + r.leg[1], ankle: r.ankleH || 14 }; return { A: x, B: x }; };
// a small generator of made-up data, the same on every run
const rng = seed => { let s = seed >>> 0; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; return { r, pick: a => a[Math.floor(r() * a.length)], chance: q => r() < q, int: (a, b) => a + Math.floor(r() * (b - a + 1)), num: () => Math.round((r() * 200 - 100) * 100) / 100 }; };
// the calls of a script (stepTo and the movements, defaults), one per entry, without comments
const CALL = /^(?:[AB]\.(?:foot|knee|hand)_[lr]\.stepTo|[AB]\.(?:dashTo|hopTo|duck|face|retreat|sidestep|shuffle|circle|stance|penetrationStep|sprawl|standUp|lunge)|defaults)\(/;
const callsOf = text => text.split('\n').flatMap(l => l.replace(/ +\/\/.*$/, '').split(/ \+ | ; /)).map(l => l.trim()).filter(l => CALL.test(l));

// ---- A. scripts written by mscript 1.0 ---------------------------------------------------------------------------
{
  const dir = path.join(EX, 'legacy'), want = read(path.join(dir, 'Legacy_1_0.motion.json'));
  const d = ['Legacy_1_0.ms', 'Legacy_1_0.relative.ms'].map(n => diffOf(want, fs.readFileSync(path.join(dir, n), 'utf8')));
  const old = fs.readFileSync(path.join(dir, 'Legacy_1_0.ms'), 'utf8');
  ok('scripts written by mscript 1.0 (ids by position, tracks and drivers as data in extras) compile to the same project', d.every(x => !x.length) && /ids: \{\n    markers: \[/.test(old) && /\n  tracks: \[/.test(old) && /\n  drivers: \{ groups: \[/.test(old),
    `${want.markers.length} markers, ${want.notifies.length} notifies, ${want.contacts.length} contacts (two with one signature), ${want.tracks.length} tracks, ${want.drivers.groups.length} driver groups; ${d.flat().slice(0, 3).join('; ') || 'both views identical'}`);
  const now = MScript.decompile(want, { poses }).text;
  ok('the same project written by 1.1: statements for tracks and drivers, ids by name, the same project in both views', !bothViews(want).length && !/\n  (tracks|drivers): /.test(now) && /markers: \{ Draw: 'mmx90b02' \}/.test(now) && /mark\('Beat', \{ id: 'mmx90b01' \}\)/.test(now),
    `${now.split('\n').filter(l => /^[AB]\.(track|driver)\(/.test(l)).length} track and driver lines; ${(now.match(/id: '/g) || []).length} ids on statements (two marks, two notifies and two grips share a name or a signature)`);
}

// ---- B. tracks and driver groups as statements -------------------------------------------------------------------------
{
  const p = mustCompile(fs.readFileSync(path.join(EX, 'tracks_and_drivers.ms'), 'utf8')).project, text = MScript.decompile(p, { poses }).text;
  const lines = text.split('\n').filter(l => /^( {2}\+ )?[AB]\.(track|driver)\(/.test(l)).length;
  ok('tracks and driver groups decompile to statements and compile back (both views)', !bothViews(p).length && !/\n  (tracks|drivers): /.test(text) && lines >= 20 && p.tracks.length === 2 && p.drivers.groups.length === 2,
    `${p.tracks.length} tracks, ${p.drivers.groups.length} groups with ${p.drivers.groups.reduce((n, g) => n + g.primitives.length, 0)} primitives, ${p.drivers.groups.reduce((n, g) => n + g.primitives.reduce((m, q) => m + q.assign.length, 0), 0)} assignments and a script: ${lines} statement lines, nothing of them in extras`);
  // edits through the statements: [what, find, replace, the only differences expected (paths)]
  const edits = [
    ['a key of a track', "A.track('Lift the hips').pelvis.to(1.25, 0, 4.5", "A.track('Lift the hips').pelvis.to(1.25, 0, 9", [/^\.tracks\[0\]\.channels\.pelvis\.pos\.keys\[1\]\.v\[1\]: 4\.5 != 9$/]],
    ['the weight of a track', 'weight: 80', 'weight: 55', [/^\.tracks\[0\]\.weight: 0\.8 != 0\.55$/]],
    ['a key of the weight curve', ".weight(100, { ease: 'inOut' })", ".weight(60, { ease: 'inOut' })", [/^\.tracks\[0\]\.channels\.track\.weight\.keys\[1\]\.v: 100 != 60$/]],
    ['a setting of a track', "B.track('Reach', { mode: 'additive' })", "B.track('Reach', { mode: 'additive', mute: true, note: 'left hand' })", [/^\.tracks\[1\]\.mute: false != true$/, /^\.tracks\[1\]\.note: only in the second$/]],
    ['the scale of an assignment', "'torso.rot', 'yaw', { scale: 0.6 }", "'torso.rot', 'yaw', { scale: 0.75, add: 2 }", [/assign\[0\]\.scale: 0\.6 != 0\.75$/, /assign\[0\]\.offset: 0 != 2$/]],
    ['the range of a primitive', 'size: 34, range: [-60, 60]', 'size: 34, range: [-45, 45], value: 5', [/primitives\[0\]\.range\[0\]: -60 != -45$/, /primitives\[0\]\.range\[1\]: 60 != 45$/, /primitives\[0\]\.value: 0 != 5$/]],
    ['a key of a primitive', "A.driver('Twist').key('Twist', 40, { ease: 'inOut' })", "A.driver('Twist').key('Twist', 55, { ease: 'out' })", [/^\.drivers\.groups\[0\]\.channels\.prim\.\w+\.keys\[0\]\.e/, /^\.drivers\.groups\[0\]\.channels\.prim\.\w+\.keys\[1\]\.v: 40 != 55$/]],
    ['the script of a group', '$head.pitch - 6 *', '$head.pitch - 9 *', [/^\.drivers\.groups\[0\]\.script: /]],
    ['a LookAt weight', "B.driver('LookAt').lookAt('Look target', 'head')", "B.driver('LookAt').lookAt('Look target', 'head', { weight: 50 })", [/^\.drivers\.groups\[1\]\.primitives\[0\]\.assign\[0\]\.scale: 1 != 0\.5$/]],
  ];
  const bad = [];
  for (const [what, find, to, want] of edits) {
    if (text.split(find).length !== 2) { bad.push(`${what}: the statement is not in the script`); continue; }
    const d = diffOf(p, text.replace(find, () => to), {}, 12);
    if (d.length !== want.length || !want.every(re => d.some(x => re.test(x)))) bad.push(`${what}: ${d.join(' | ') || 'no change'}`);
  }
  ok(`edits through the statements change that field and nothing else (${edits.length} edits)`, !bad.length, bad.join('; ') || edits.map(e => e[0]).join(', '));
  // new statements: a second primitive with keys and an assignment, a new track with keys, a delay before the keys
  const L = text.split('\n'), at = L.findIndex(l => l.startsWith("B.driver('LookAt').plane(")), blk = L.findIndex(l => /^delay\(333\) \/\/ ---- 500 ms/.test(l));
  const added = L.slice();
  added.splice(blk + 1, 0, "A.driver('Twist').key('Lift', 12) + A.track('Nod').head.rot(6, 0, 0) + A.track('Nod').weight(50)");
  added.splice(blk, 0, 'delay(100) // inserted');
  added.splice(at, 0, "A.driver('Twist').slider('Lift', { bone: 'head', range: [0, 20] })", "A.driver('Twist').assign('Lift', 'pelvis.pos', 'up', { scale: 0.5 })", "A.track('Nod', { mode: 'additive', weight: 50 })");
  const c = compile(added.join('\n')), q = c.ok ? c.project : null, g0 = q && q.drivers.groups[0], sl = g0 && g0.primitives[1], nod = q && q.tracks[2];
  ok('new statements: a primitive with an assignment and a key, a track with keys, a delay before the keys', !!q && g0.primitives.length === 2 && sl.type === 'slider' && sl.anchor.bone === 'head' && MScript.canon(sl.assign) === MScript.canon([{ target: 'pelvis.pos', component: 1, scale: 0.5, offset: 0, from: 'value' }])
    && MScript.canon(g0.channels['prim.' + sl.id]) === MScript.canon({ keys: [{ f: 36, v: 12 }] }) && nod.mode === 'additive' && nod.weight === 0.5 && MScript.canon(nod.targets) === '["head.rot"]' && MScript.canon(nod.channels) === MScript.canon({ 'head.rot': { keys: [{ f: 36, v: [6, 0, 0] }] }, 'track.weight': { keys: [{ f: 36, v: 50 }] } })
    && q.tracks[0].channels['pelvis.pos'].keys.map(k => k.f).join() === '10,36,56' && g0.channels['prim.' + g0.primitives[0].id].keys.map(k => k.f).join() === '0,36,56,78' && q.length === p.length + 6 && q.tracks[0].id === p.tracks[0].id && g0.primitives[0].id === p.drivers.groups[0].primitives[0].id,
    q ? `the slider ${sl.id} on ${sl.anchor.bone} drives pelvis.pos up, keyed on frame 36; track ${nod.name} (${nod.mode}, ${nod.weight * 100} %) keyed on frame 36; the keys after the delay moved by 6 frames (${q.tracks[0].channels['pelvis.pos'].keys.map(k => k.f).join(', ')}); the ids of the others unchanged` : c.errors.map(e => `line ${e.line}: ${e.msg}`).join('; '));
  const errs = [["A.track('Nod').foot_l.snapTo(Mat)", /Only keys go into a track/], ["A.track('Nod').pose(NEUTRAL)", /Only keys go into a track/], ["A.driver('Twist').key('Nobody', 3)", /has no primitive Nobody/], ["A.driver('Twist').assign('Twist', 'head.rot', 'forward')", /head\.rot has no forward/], ["A.track('Nod', { mode: 'both' })", /mode is 'override' or 'additive'/], ["A.driver('Twist').slide('X')", /Did you mean slider/]]
    .map(([stmt, re]) => { const r = compile(text.replace('// ---- 0 ms', stmt + '\n// ---- 0 ms')); return !r.ok && r.errors.length === 1 && re.test(r.errors[0].msg) ? null : `${stmt}: ${r.ok ? 'compiled' : r.errors.map(e => e.msg).join(' | ')}`; }).filter(Boolean);
  ok('what a track or a group cannot take is an error on its line', !errs.length, errs.join('; ') || '6 statements, each with one error that names the cause');

  // made-up projects: plain tracks and groups, and odd ones (two with one name, no id, unknown fields, keys that no statement can write)
  const base = read(path.join(EX, 'legacy', 'Legacy_1_0.motion.json')), R = rng(20261204), CH = ['pelvis.pos', 'pelvis.rot', 'head.rot', 'hand_r.pos', 'hand_l.swivel', 'foot_l.yaw', 'hand_r.open', 'hand_r.shape', 'fk.spine_02.rot', 'fk.neck_01.pos', 'ikfk.arm_r', 'root.yaw', 'custom.thing', 'fk.weird bone.rot'];
  const valFor = id => (id === 'custom.thing' ? (R.chance(0.5) ? R.num() : [R.num(), R.num()]) : /\.pos$|\.rot$/.test(id) ? [R.num(), R.num(), R.num()] : R.num());
  const keys = (mk, n = R.int(0, 5)) => { const out = []; let f = R.int(0, 20); for (let i = 0; i < n; i++) { const k = { f, v: mk() }, e = R.pick([undefined, undefined, [0.42, 0, 0.58, 1], [0, 0, 0.58, 1], 'step', [0.1, 0.2, 0.3, 0.4]]); if (e !== undefined) k.e = e; if (R.chance(0.05)) k.note = 'x'; if (R.chance(0.1) && i) k.v = JSON.parse(JSON.stringify(out[i - 1].v)); out.push(k); f += R.chance(0.1) ? 0.5 : R.int(1, 30); } return out; };
  const track = i => {
    const t = { id: R.chance(0.9) ? 'trk' + i + (R.chance(0.1) ? '' : 'x' + R.int(0, 99)) : undefined, name: R.pick(['Lift the hips', 'Look', 'Overlay: base (clip)', "It's", 'Override 1', 'trk-dup', '__proto__', 'constructor', 'a/b', 'Clone of base 3–9']), char: R.pick(['A', 'B']), enabled: !R.chance(0.2), mute: R.chance(0.2), solo: R.chance(0.1), locked: R.chance(0.1),
      mode: R.pick(['override', 'additive']), weight: R.pick([1, 0.8, 0.35, 0, 0.123456789, 1 / 3]), targets: [], channels: {}, color: R.pick(['#38bdf8', '#f472b6', '#a3e635', '#123456']) };
    for (let n = R.int(0, 4); n > 0; n--) { const id = R.pick(CH); t.channels[id] = { keys: keys(() => valFor(id)) }; if (R.chance(0.15)) t.channels[id].interp = 'linear'; }
    if (R.chance(0.5)) t.channels['track.weight'] = { keys: keys(() => R.int(0, 100)) };
    t.targets = R.chance(0.5) ? Object.keys(t.channels).filter(c => c !== 'track.weight') : [R.pick(CH), R.pick(CH)];
    if (R.chance(0.2)) t.note = 'a note';
    if (R.chance(0.1)) t.future = { a: [1, { b: null }] };
    if (R.chance(0.05)) delete t.color;
    if (R.chance(0.05)) t.char = 'C';
    if (R.chance(0.05)) t.channels['pelvis.pos'] = { keys: [{ f: 3, v: 'bad' }] };
    if (R.chance(0.05)) t.channels['head.rot'] = { keys: [{ f: 5, v: [1, 2, 3] }, { f: 5, v: [1, 2, 3] }] };
    return R.chance(0.03) ? null : t;
  };
  const prim = i => {
    const type = R.pick(['rotator', 'slider', 'plane']);
    const q = { id: R.chance(0.92) ? 'prm' + i + 'y' + R.int(0, 5) : undefined, name: R.pick(['Turn', 'Twist', 'Look target', 'Lift', 'Plane 1']), type, anchor: R.chance(0.5) ? { bone: R.pick(['pelvis', 'spine_03', 'head']), pos: [R.num(), R.num(), R.num()] } : { pos: R.pick([[0, 0, 0], [R.num(), R.num(), R.num()], [0, 160, 0], [10, 0, -70.5]]) },
      orient: R.pick([[0, 0, 0], [0, 180, 0], [R.num(), R.num(), R.num()]]), size: R.pick([20, 18, 34.5]), axis: R.pick(['x', 'y', 'z']), range: type === 'plane' ? R.pick([[[-50, 50], [-50, 50]], [[-60, 60], [-45, 45]]]) : R.pick([[-180, 180], [-50, 50], [-60, 60]]), value: type === 'plane' ? R.pick([[0, 0], [3, -4]]) : R.pick([0, 12]), assign: [] };
    for (let n = R.int(0, 3); n > 0; n--) {
      if (R.chance(0.3)) { const bone = R.pick(['head', 'neck_01', 'spine_03', 'pelvis']); q.assign.push({ target: R.chance(0.9) ? ({ head: 'head.rot', spine_03: 'torso.rot', pelvis: 'pelvis.rot' }[bone] || `fk.${bone}.rot`) : 'head.rot', component: null, scale: R.pick([1, 0.5, 0.35, 1 / 3]), offset: 0, from: 'value', kind: 'lookAt', bone }); }
      else q.assign.push({ target: R.pick(CH), component: R.pick([0, 1, 2, null, null, 5]), scale: R.pick([1, 0.2, -1.5]), offset: R.pick([0, 0, 3]), from: type === 'plane' ? R.pick(['u', 'v']) : 'value', ...(R.chance(0.1) ? { extra: true } : {}) });
    }
    if (R.chance(0.05)) q.anchor = { pos: [1, 2] };
    if (R.chance(0.05)) delete q.orient;
    if (R.chance(0.03)) q.type = 'knob';
    return q;
  };
  const group = i => {
    const g = { id: R.chance(0.92) ? 'drv' + i + 'z' + R.int(0, 3) : undefined, name: R.pick(['Breath', 'LookAt', 'Spine twist', 'Lagged head turn', 'drv-dup']), enabled: !R.chance(0.2), char: R.pick(['A', 'B']), script: R.pick(['', '', '$head.yaw = 3;', '// two lines\nlet a = `x${1}`; // \\ back\r\n$head.yaw = a;\n', 'tab\there']), scriptEnabled: !R.chance(0.2), trusted: false, primitives: [], channels: {} };
    for (let n = R.int(0, 3); n > 0; n--) g.primitives.push(prim(n));
    for (const q of g.primitives) if (q.id !== undefined && R.chance(0.6)) { const plane = q.type === 'plane', ch = { keys: keys(() => (plane ? [R.num(), R.num()] : R.num())) }; if (ch.keys.length || R.chance(0.5)) g.channels['prim.' + q.id] = ch; }
    if (R.chance(0.15)) g.frames = [[0, 19], [69, null]];
    if (R.chance(0.05)) g.channels['prim.nobody'] = { keys: [{ f: 1, v: 2 }] };
    if (R.chance(0.05)) g.trusted = true;
    if (R.chance(0.05)) g.future = 'x';
    return g;
  };
  const N = 240, fz = { bad: [], tracks: 0, trackStmts: 0, groups: 0, groupStmts: 0 };
  for (let it = 0; it < N; it++) {
    const q = JSON.parse(JSON.stringify(base));
    q.tracks = Array.from({ length: R.int(0, 5) }, (_, i) => track(i));
    q.drivers = { groups: Array.from({ length: R.int(0, 4) }, (_, i) => group(i)) };
    if (R.chance(0.1)) q.drivers.future = 1;
    const t = MScript.decompile(q, { poses }).text, d = bothViews(q);
    if (d.length && fz.bad.length < 3) fz.bad.push(`project ${it}: ${d.slice(0, 2).join('; ')}`);
    fz.tracks += q.tracks.length; fz.trackStmts += (t.match(/^[AB]\.track\((?:'(?:[^'\\]|\\.)*')(?:, \{.*\})?\)$/gm) || []).length;
    fz.groups += q.drivers.groups.length; fz.groupStmts += new Set(t.match(/^[AB]\.driver\('(?:[^'\\]|\\.)*'\)/gm) || []).size;
  }
  ok(`made-up tracks and driver groups, plain and odd, round trip in both views (${N} projects)`, !fz.bad.length && fz.trackStmts > fz.tracks * 0.6 && fz.groupStmts > fz.groups * 0.6,
    `${fz.trackStmts} of ${fz.tracks} tracks and ${fz.groupStmts} of ${fz.groups} groups are statements; the others (a wrestler that is not there, a key without a value of its kind, two keys on one frame, an unknown primitive type, the keys of no primitive) stay data in extras${fz.bad.length ? '; ' + fz.bad.join(' | ') : ''}`);

  // fields the editor does not know: a large chain of the chain drawer, a rig scale on the project and on a wrestler
  const big = { ...JSON.parse(JSON.stringify(p)), chain: { cards: Array.from({ length: 400 }, (_, i) => ({ id: 'card' + i, clip: 'T_Clip_' + i, file: `Branch/Series ${i % 7}/Clip ${i}/Male/T_Clip_${i}.motion.json`, frames: [0, 60 + i], char: i % 2 ? 'A' : 'B' })), loop: true, open: 3 }, rigScale: 0.9909 };
  big.chars[1].rigScale = 0.95;
  const bt = MScript.decompile(big, { poses }).text.split('\n'), close = bt.lastIndexOf('})'), top = bt[close - 1];
  ok('fields the editor does not know (a chain of 400 cards, a rig scale on the project and on a wrestler) round trip, on one last line of extras', !bothViews(big).length && /^  top: \{ chain: \{ cards: \[/.test(top) && /rigScale: 0\.9909 \},$/.test(top) && bt.filter(l => l.includes('card17')).length === 1 && bt.some(l => /^    B: \{.*rigScale: 0\.95 \},$/.test(l)) && bt.length <= text.split('\n').length + 8,
    `the script has ${bt.length} lines (${text.split('\n').length} without them); the chain is line ${close} of ${bt.length}, ${top.length} characters`);
}

// ---- C. stepTo and the movements come back as calls -----------------------------------------------------------------
{
  const head = "clip('movement', { fps: 60, rig: 'Male' })\nA.pose(NEUTRAL) + B.pose(NEUTRAL)\ndelay(100)\n", tail = '\ndelay(100)\nend()\n';
  // [the calls of the script, what comes back when that is not the same text]
  const CASES = [
    ['A.foot_l.stepTo(40, 18)'], ['A.foot_l.stepTo(40, 18, { shift: false })'], ['A.foot_r.stepTo(-40, -20, { ms: 400, lift: 12 })\nA.foot_l.stepTo(30, 18)'], ['A.knee_l.stepTo(20, 10)'], ['A.knee_r.stepTo(10, -12, { shift: true })'],
    ['A.hand_r.stepTo(40, -20)'], ['A.hand_l.stepTo(45, 20, { ms: 200, lift: 9 })'],
    ['B.retreat(90)\nA.dashTo(50, 0)'], ['B.retreat(90)\nA.dashTo(50, 0, { lean: 0 })'], ['B.retreat(90)\nA.dashTo(50, 10, { stepLen: 45, lean: 8 })'],
    ['A.hopTo(10, 0)'], ['A.hopTo(-20, 6, { ms: 400, clearance: 14 })'],
    ['A.duck()'], ['A.duck(16)'], ["A.duck(24, { ms: 300, ease: 'out' })"], ['A.duck()\nA.duck(10)'],
    ['A.face(40)'], ['A.face(40)\nA.face(B)'], ['A.face(120)'], ['A.face(-170, { ms: 900 })'], ['A.face(20, { ms: 400 })'],
    ['A.retreat(60)'], ['A.retreat(45, { stepMs: 250 })'], ['A.retreat(60, { steps: 3 })'], ['A.retreat(30)\nA.retreat(30)'],
    ["A.sidestep(40, 'left')"], ["A.shuffle(30, 'right')", "A.sidestep(30, 'right')"], ["A.sidestep(40, 'right', { stepMs: 200, steps: 1 })"],
    ['A.circle(30)'], ['A.circle(-45)'], ['A.circle(20, { stepMs: 400 })'], ['defaults({ circleStep: 10 })\nA.circle(30)'],
    ["A.stance('low')"], ["A.stance('low')\nA.stance('high')"], ["A.stance('mid', { ms: 500 })"],
    ['A.penetrationStep()'], ["A.penetrationStep({ ms: 400, distance: 40, depth: 30, lead: 'r' })"], ["A.stance('low')\nA.penetrationStep()"],
    ['B.sprawl()'], ['B.sprawl({ ms: 500, back: 40 })'], ['B.sprawl()\nB.standUp()'], ["B.sprawl()\nB.standUp({ ms: 900, level: 'high' })"],
    ['A.lunge(-30, 0)'], ["A.lunge(-20, 10, { ms: 400, sink: 10, lead: 'l' })"],
    ['A.penetrationStep() + B.sprawl()'], ["A.stance('mid') ; A.circle(30) ; B.face(A) ; A.duck(16) ; A.penetrationStep() + B.sprawl()"],
    // the standards: defaults() comes back for a value that several calls share; a value of one call is that call's option
    ['defaults({ duckMs: 400 })\nA.duck()\nA.duck(12)'], ["defaults({ stepMs: 320, liftFoot: 10 })\nA.foot_l.stepTo(36, 18)\nB.foot_r.stepTo(-30, -18)\nA.foot_r.stepTo(-20, -18, { ms: 250 })"],
    ['defaults({ stepMs: 320, shiftMs: 140 })\nA.foot_l.stepTo(36, 18)\nB.foot_r.stepTo(-30, -18, { shift: false, ms: 250 })', 'A.foot_l.stepTo(36, 18, { ms: 320, shiftMs: 140 })\nB.foot_r.stepTo(-30, -18, { ms: 250, shift: false })'],
    ["defaults({ duckMs: 400, stanceMs: 200 })\nA.duck()\nA.stance('mid')\nA.duck(12)", "defaults({ duckMs: 400 })\nA.duck()\nA.stance('mid', { ms: 200 })\nA.duck(12)"],
    // after grips and pins that are never released: the feet are pinned and the hand holds, so the calls make no pins and leave the hand
    ['A.foot_l.snapTo(Mat)\nA.foot_r.snapTo(Mat)\ndelay(100)\nA.duck()', 'A.duck()'], ["A.hand_r.snapTo(B.elbow_r)\ndelay(100)\nA.duck()\nA.stance('mid')", "A.duck()\nA.stance('mid')"],
    // a statement keys a channel of the call again on one of its frames: the call stays, that key is a statement after it
    ["A.duck()\nA.head.rot(-20, 5, 0, { ease: 'out' })", 'A.duck()'], ['A.duck() + A.hand_r.push(5, 0, 5, { ms: 100 })', 'A.duck()'],
  ];
  const miss = [];
  let exact = 0, n = 0, trials = 0;
  for (const [body, back] of CASES) {
    const src = head + body.replace(/ ; /g, '\n') + tail, p = mustCompile(src).project, want = callsOf((back === undefined ? body : back).replace(/ ; /g, '\n'));
    for (const relative of [false, true]) {
      n++;
      const d = MScript.decompile(p, { poses, relative }), same = !diffOf(p, d.text).length, got = callsOf(d.text);
      trials += d.trials || 0;
      if (same && !d.callsError && JSON.stringify(got) === JSON.stringify(want)) exact++; else miss.push(`${body.replace(/\n/g, ' ; ')} (${relative ? 'relative' : 'absolute'}): ${same ? '' : 'NOT THE SAME PROJECT, '}${got.join(' ; ') || 'no calls'}${d.callsError ? ' ' + d.callsError : ''}`);
    }
  }
  ok(`stepTo and every movement come back as the calls they were, with their arguments and options (${CASES.length} scripts, both views)`, exact === n && n === 2 * CASES.length, `${exact} of ${n} decompiled scripts have the expected calls and compile to the same project; ${trials} candidates were compiled to check them${miss.length ? '; ' + miss.slice(0, 4).join(' | ') : ''}`);

  // the examples written with calls
  const exs = [['movement_combo.ms', 6, ["A.stance('mid')", 'A.circle(30)', 'B.face(A)', 'A.duck(16)', 'A.penetrationStep()', 'B.sprawl()']], ['steps_and_pins.ms', 4, ['A.foot_l.stepTo(36, 18, { ms: 320, shiftMs: 140 })', 'B.foot_r.stepTo(-30, -18, { ms: 250, shift: false })', 'B.retreat(30)', "A.sidestep(24, 'right')"]]];
  const exr = exs.map(([name, count, want]) => {
    const p = mustCompile(fs.readFileSync(path.join(EX, name), 'utf8')).project, d = MScript.decompile(p, { poses }), plain = MScript.decompile(p, { poses, calls: false });
    return { name, ok: d.calls === count && JSON.stringify(callsOf(d.text)) === JSON.stringify(want) && !bothViews(p).length && plain.calls === 0 && !callsOf(plain.text).length && !diffOf(p, plain.text).length, lines: d.text.split('\n').length, plain: plain.text.split('\n').length, got: callsOf(d.text) };
  });
  ok('the examples written with calls come back with them; { calls: false } writes the plain keys and pins', exr.every(x => x.ok), exr.map(x => `${x.name}: ${x.got.length} calls in ${x.lines} lines (${x.plain} lines as plain keys)${x.ok ? '' : ' ' + x.got.join(' ; ')}`).join('; '));

  // body measures: a clip compiled for a rig is decompiled with that rig; the script then carries the measures (extras.rigs)
  const female = rigOf('Female'), male = rigOf('Male'), body = head.replace("'Male'", "'Female'") + "A.stance('mid')\nA.foot_l.stepTo(40, 18)\nB.sprawl()\nB.standUp()\nA.hopTo(0, 0)" + tail;
  const pf = mustCompile(body, { rigs: female }).project, df = MScript.decompile(pf, { poses, rigs: female }), dn = MScript.decompile(pf, { poses });
  ok('movements made with other body measures: decompiled with them the calls come back, and the script compiles to the clip whatever rig the compiler is given', df.calls === 5 && /\n  rigs: \{\n    A: \{ restPelvis: \[/.test(df.text) && !diffOf(pf, df.text).length && !diffOf(pf, df.text, { rigs: male }).length && !diffOf(pf, df.text, { rigs: female }).length && !diffOf(pf, dn.text).length && !diffOf(pf, dn.text, { rigs: male }).length,
    `the female rig: ${df.calls} of 5 calls with its measures, ${dn.calls} with the built-in (male) ones; both scripts compile to the clip with no rig, the male rig and the female rig`);

  // an edited step is captured anew: its pin has no solved place any more; the pins of the other calls keep id and place
  const sp = mustCompile(fs.readFileSync(path.join(EX, 'steps_and_pins.ms'), 'utf8')).project, cap = JSON.parse(JSON.stringify(sp));
  cap.contacts.forEach((k, i) => { k.pos = k.pos.map((x, j) => +(x + 0.1 * (j + 1) + i * 0.01).toFixed(3)); k.yaw = 10 + i; k.id = 'pin_editor_' + i; });       // as the editor captures them
  const dc = MScript.decompile(cap, { poses }), byId = Object.fromEntries(cap.contacts.map(k => [k.id, k]));
  const moved = compile(dc.text.replace('A.foot_l.stepTo(36, 18', 'A.foot_l.stepTo(50, 22')), cut = compile(dc.text.split('\n').filter(l => !l.startsWith('B.foot_r.stepTo')).join('\n'));
  const kept = c => c.project.contacts.filter(k => byId[k.id] && MScript.canon(byId[k.id].pos) === MScript.canon(k.pos)).length;
  ok('pins captured by the editor: the calls still come back; a step that the script moves is captured anew, the other pins keep id and solved place', dc.calls === 4 && !bothViews(cap).length && moved.ok && cut.ok && moved.project.contacts.length === 8 && kept(moved) === 6 && moved.fresh.length === 2 && moved.fresh.every(i => !byId[moved.project.contacts[i].id]) && kept(cut) === 6 && cut.fresh.length === 2,
    `${dc.calls} calls from pins with solved places and editor ids; after stepTo(36, 18) -> stepTo(50, 22): ${moved.ok ? `${kept(moved)} of ${moved.project.contacts.length} pins as they were, ${moved.fresh.length} to capture (${moved.fresh.map(i => `${moved.project.contacts[i].name} on frame ${moved.project.contacts[i].start}`).join(', ')})` : 'error'}; after deleting B's step: ${cut.ok ? `${kept(cut)} as they were, ${cut.fresh.length} to capture` : 'error'}`);

  // made-up scripts of calls with options, joined calls, plain keys between them, grips, defaults, three frame rates, two rigs
  const R = rng(4711), o = pairs => { const e = pairs.filter(() => R.chance(0.35)).map(([k, v]) => `${k}: ${typeof v === 'function' ? v() : v}`); return e.length ? `{ ${e.join(', ')} }` : ''; }, j = (...a) => a.filter(x => x !== '').join(', ');
  const call = w => {
    const s = R.pick(['l', 'r']);
    switch (R.pick(['step', 'step', 'knee', 'hand', 'dash', 'hop', 'duck', 'duck', 'face', 'retreat', 'side', 'circle', 'stance', 'pen', 'sprawl', 'stand', 'lunge'])) {
      case 'step': return `${w}.foot_${s}.stepTo(${j(R.int(-40, 60), R.int(-30, 30), o([['ms', () => R.pick([200, 250, 320, 400])], ['lift', () => R.pick([6, 10, 12])], ['shift', () => R.pick([true, false])], ['shiftMs', () => R.pick([100, 120, 200])]]))})`;
      case 'knee': return `${w}.knee_${s}.stepTo(${j(R.int(0, 30), R.int(-20, 20), o([['ms', () => R.pick([200, 400])], ['lift', 6]]))})`;
      case 'hand': return `${w}.hand_${s}.stepTo(${j(R.int(20, 50), R.int(-25, 25), o([['ms', () => R.pick([200, 400])], ['lift', 9]]))})`;
      case 'dash': return `${w}.dashTo(${j(R.int(-20, 60), R.int(-20, 20), o([['speed', () => R.pick([240, 300])], ['stepLen', () => R.pick([40, 50])], ['lean', () => R.pick([0, 8, 15])]]))})`;
      case 'hop': return `${w}.hopTo(${j(R.int(-20, 30), R.int(-10, 10), o([['ms', () => R.pick([300, 400])], ['clearance', () => R.pick([8, 14])]]))})`;
      case 'duck': return `${w}.duck(${j(R.chance(0.5) ? R.pick([10, 16, 24]) : '', o([['ms', () => R.pick([200, 300])], ['ease', () => R.pick(["'out'", "'inOut'", "'in'"])]]))})`;
      case 'face': return `${w}.face(${j(R.pick([-170, -95, -40, 25, 60, 130]), o([['ms', () => R.pick([300, 600, 900])]]))})`;
      case 'retreat': return `${w}.retreat(${j(R.pick([30, 45, 60, 90]), o([['stepMs', () => R.pick([250, 350])], ['steps', () => R.pick([1, 2, 3])]]))})`;
      case 'side': return `${w}.sidestep(${j(R.pick([24, 30, 40, 55]), R.pick(["'left'", "'right'"]), o([['stepMs', () => R.pick([200, 300])], ['steps', () => R.pick([1, 2])]]))})`;
      case 'circle': return `${w}.circle(${j(R.pick([15, 30, -30, 45, -60, 20]), o([['stepMs', () => R.pick([400, 600])]]))})`;
      case 'stance': return `${w}.stance(${j(R.pick(["'high'", "'mid'", "'low'"]), o([['ms', () => R.pick([200, 400])]]))})`;
      case 'pen': return `${w}.penetrationStep(${o([['ms', () => R.pick([300, 400])], ['lead', () => R.pick(["'l'", "'r'"])], ['distance', () => R.pick([40, 60])], ['depth', () => R.pick([20, 30])]])})`;
      case 'sprawl': return `${w}.sprawl(${o([['ms', () => R.pick([300, 500])], ['back', () => R.pick([40, 60])]])})`;
      case 'stand': return `${w}.standUp(${o([['ms', () => R.pick([600, 900])], ['level', () => R.pick(["'high'", "'low'"])]])})`;
      default: return `${w}.lunge(${j(R.int(-40, 40), R.int(-15, 15), o([['ms', () => R.pick([250, 400])], ['sink', () => R.pick([10, 20])], ['lead', () => R.pick(["'l'", "'r'"])]]))})`;
    }
  };
  const fz = { n: 0, bad: [], in: 0, out: 0, whole: 0, trials: 0 }, SCRIPTS = 150;
  for (let it = 0; it < SCRIPTS; it++) {
    const sex = R.pick(['Male', 'Male', 'Female']), L = [`clip('Made up ${it}', { fps: ${R.pick([60, 60, 60, 30, 50])}, rig: '${sex}' })`];
    if (R.chance(0.3)) L.push(`defaults({ ${R.pick(['stepMs: 320', 'duckMs: 400, shiftMs: 140', 'retreatMs: 250, liftFoot: 10', 'circleStep: 10'])} })`);
    L.push(`A.pose(${R.pick(['NEUTRAL', 'TIE', 'NEUTRAL'])}) + B.pose(${R.pick(['NEUTRAL', 'TIE', 'NEUTRAL'])})`, 'delay(100)');
    if (R.chance(0.3)) L.push('A.hand_r.snapTo(B.elbow_r)');
    if (R.chance(0.2)) L.push('B.foot_l.snapTo(Mat)');
    let k = 0;
    for (let m = R.int(1, 7); m > 0; m--) {
      const a = call(R.pick(['A', 'B'])); k++;
      if (R.chance(0.15)) { L.push(a + ' + ' + call(a[0] === 'A' ? 'B' : 'A')); k++; } else L.push(a);
      if (R.chance(0.3)) L.push(`delay(${R.pick([33, 100, 250])})`);
      if (R.chance(0.15)) L.push(`${R.pick(['A', 'B'])}.head.rot(${R.int(-30, 10)}, ${R.int(-20, 20)}, 0${R.chance(0.5) ? ", { ease: 'out' }" : ''})`);
      if (R.chance(0.1)) L.push(`${R.pick(['A', 'B'])}.hand_l.push(${R.int(-5, 5)}, 0, ${R.int(-5, 5)}, { ms: 200, ease: 'inOut' })`);
      if (R.chance(0.08)) L.push("mark('Here')", "notify('Step', { track: 'Events' })");
    }
    L.push('delay(100)', 'end()');
    const rigs = R.pick([undefined, undefined, rigOf(sex)]), c = compile(L.join('\n') + '\n', { rigs });
    if (!c.ok) { fz.bad.push(`script ${it} does not compile: ${c.errors[0].msg}`); continue; }
    for (const relative of [false, true]) {
      fz.n++;
      const d = MScript.decompile(c.project, { poses, relative, rigs }), diff = diffOf(c.project, d.text, { rigs: R.pick([undefined, rigOf('Female')]) });       // the script's own measures count
      if ((diff.length || d.callsError) && fz.bad.length < 3) fz.bad.push(`script ${it} (${relative ? 'relative' : 'absolute'}): ${d.callsError || diff.slice(0, 2).join('; ')}`);
      if (!relative) { fz.in += k; fz.out += d.calls; fz.trials += d.trials || 0; if (d.calls === k) fz.whole++; }
    }
  }
  ok(`made-up scripts of movements round trip in both views, and nearly all calls come back (${SCRIPTS} scripts)`, !fz.bad.length && fz.n === 2 * SCRIPTS && fz.out >= fz.in * 0.9,
    `${fz.n} decompiled scripts compile to their clip; ${fz.out} of ${fz.in} calls came back (${fz.whole} scripts with every call; the others are plain keys), ${fz.trials} candidates compiled${fz.bad.length ? '; ' + fz.bad.join(' | ') : ''}`);

  // the library has no movements: the pass finds none and the script is that of the plain pass
  let touched = 0, differ = 0, t1 = 0, t0 = 0;
  for (const f of sample.slice(0, ALL ? sample.length : 60)) {
    const p = read(f);
    let t = process.hrtime.bigint(); const a = MScript.decompile(p, { poses }); t1 += Number(process.hrtime.bigint() - t);
    t = process.hrtime.bigint(); const b = MScript.decompile(p, { poses, calls: false }); t0 += Number(process.hrtime.bigint() - t);
    if (a.calls || a.callsError) touched++;
    if (a.text !== b.text) differ++;
  }
  ok(`the library clips have no movements: no call is found and the script is that of the plain pass (${ALL ? sample.length : Math.min(60, sample.length)} projects)`, touched === 0 && differ === 0, `${touched} with calls, ${differ} scripts differ; ${(t1 / 1e6).toFixed(0)} ms with the pass, ${(t0 / 1e6).toFixed(0)} ms without`);
}

// ---- D. ids do not depend on the position of a statement ---------------------------------------------------------------
{
  const p = read(path.join(EX, 'legacy', 'Legacy_1_0.motion.json')), text = MScript.decompile(p, { poses }).text, L = text.split('\n');
  // id -> what it names, for every kind of item
  const idsOf = q => ({ markers: Object.fromEntries(q.markers.map(m => [m.id, `${m.name}/${m.kind}`])), notifies: Object.fromEntries(q.notifies.map(n => [n.id, `${n.name}/${n.char}`])), contacts: Object.fromEntries(q.contacts.map(c => [c.id, `${c.name}/${JSON.stringify(c.off || c.pos)}`])),
    tracks: Object.fromEntries(q.tracks.map(t => [t.id, t.name])), groups: Object.fromEntries(q.drivers.groups.map(g => [g.id, g.name])), prims: Object.fromEntries(q.drivers.groups.flatMap(g => g.primitives.map(x => [x.id, `${g.name}/${x.name}`]))) });
  const before = idsOf(mustCompile(text).project), total = Object.values(before).reduce((n, o) => n + Object.keys(o).length, 0);
  // after an edit: the ids in `gone` are gone, every other id names what it named, and `added` ids are new
  const check = (t, gone = [], added = 0) => {
    const c = compile(t); if (!c.ok) return [c.errors.map(e => `line ${e.line}: ${e.msg}`).join('; ')];
    const after = idsOf(c.project), out = []; let fresh = 0;
    for (const kind of Object.keys(before)) {
      for (const [id, what] of Object.entries(before[kind])) { if (gone.includes(id)) { if (id in after[kind]) out.push(`${id} is still there`); } else if (after[kind][id] !== what) out.push(`${kind} ${id}: ${what} -> ${after[kind][id]}`); }
      fresh += Object.keys(after[kind]).filter(id => !(id in before[kind])).length;
    }
    if (fresh !== added) out.push(`${fresh} new ids, expected ${added}`);
    return out;
  };
  const line = re => { const i = L.findIndex(l => re.test(l)); if (i < 0) throw new Error(`no line ${re}`); return i; };
  const without = (...idx) => L.filter((_, i) => !idx.includes(i)).join('\n');
  const grip1 = line(/snapTo\(B\.elbow_r, .*id: 'gripmx90a01'/), rel1 = L.findIndex((l, i) => i > grip1 && l === 'A.hand_r.release()');
  const cases = [
    ['delete the first of two markers with one name', check(without(line(/^mark\('Beat', \{ id: 'mmx90b01' \}\)/)), ['mmx90b01'])],
    ['delete the marker whose id extras keeps by name', check(without(line(/^mark\('Draw'/)), ['mmx90b02'])],
    ['delete the first notify', check(without(line(/^notify\('Phase_Setup'/)), ['ntfmx90c01'])],
    ['delete the first of two notifies with one name', check(without(line(/^notify\('Step', .*id: 'ntfmx90c02'/)), ['ntfmx90c02'])],
    ['delete the first of two grips with one signature (and its release)', check(without(grip1, rel1), ['gripmx90a01'])],
    ['delete the mat pin', check(without(line(/^B\.foot_l\.snapTo\(Mat/), line(/^B\.foot_l\.release\(\)/)), ['pinmx90a03'])],
    ['delete the first track', check(L.filter(l => !l.includes("A.track('Lift the hips'")).join('\n'), ['trkmx90d01'])],
    ['delete the first driver group', check(L.filter(l => !l.includes("A.driver('Spine twist')")).join('\n'), ['drvmx90e01', 'prmmx90f01'])],
  ];
  const fails = cases.filter(c => c[1].length).map(c => `${c[0]}: ${c[1].join('; ')}`);
  ok(`deleting a statement changes no other id (${cases.length} deletions among ${total} ids)`, !fails.length && rel1 > grip1, fails.join(' | ') || cases.map(c => c[0].replace(/^delete /, '')).join('; '));
  // inserting: new names, and a second statement with a name that is taken (written after the old one)
  const first = line(/^\/\/ ---- 0 ms/), draw = line(/^mark\('Draw'/);
  const ins = L.slice(); ins.splice(draw + 1, 0, "mark('Draw')"); ins.splice(first + 1, 0, "mark('Opening')", "notify('Fresh', { track: 'Events' })", "A.hand_l.snapTo(B.elbow_l, { blend: [0, 0] })", "B.track('New layer').head.rot(1, 2, 3)", "B.driver('New group').rotator('Dial')");
  const insAt = k => { const x = L.slice(); x.splice(k, 0, "mark('Opening')", "notify('Fresh', { track: 'Events' })"); return x.join('\n'); };
  const newIds = t => { const q = mustCompile(t).project; return [q.markers.find(m => m.name === 'Opening').id, q.notifies.find(n => n.name === 'Fresh').id].join(); };
  const lastBlock = line(/^delay\(\d+\) \/\/ ---- 2300 ms/);
  ok('inserting statements changes no other id, and a new statement has the same id wherever it stands', !check(ins.join('\n'), [], 7).length && newIds(insAt(first + 1)) === newIds(insAt(lastBlock + 1)) && newIds(insAt(first + 1)) === newIds(ins.join('\n')),
    check(ins.join('\n'), [], 7).join('; ') || `a marker, a notify, a grip, a track, a group with a primitive and a second mark('Draw') after the first: 7 new ids, ${total} unchanged; mark('Opening') and notify('Fresh') get ${newIds(insAt(first + 1))} in the first block and in the last`);
  // moving and reordering: the ids go with their statements
  const mv = L.slice(), a = line(/^notify\('Phase_Setup'/), s1 = line(/^notify\('Step', .*id: 'ntfmx90c02'/), s2 = line(/^notify\('Step', .*id: 'ntfmx90c04'/), b1 = line(/^mark\('Beat', \{ id: 'mmx90b01' \}\)/), b3 = line(/^mark\('Beat', \{ id: 'mmx90b03' \}\)/);
  [mv[s1], mv[s2]] = [mv[s2], mv[s1]]; [mv[b1], mv[b3]] = [mv[b3], mv[b1]];
  const [ph] = mv.splice(a, 1); mv.splice(lastBlock, 0, ph);
  const q = compile(mv.join('\n')), moved = q.ok ? { step: q.project.notifies.filter(n => n.name === 'Step').map(n => `${n.id}@${n.f}`).join(' '), beat: q.project.markers.filter(m => m.name === 'Beat').map(m => `${m.id}@${m.f}`).join(' '), phase: q.project.notifies.find(n => n.name === 'Phase_Setup') } : null;
  ok('moving and reordering statements: each id goes with its statement', !!moved && !check(mv.join('\n')).length && moved.step === 'ntfmx90c04@12 ntfmx90c02@96' && moved.beat === 'mmx90b03@12 mmx90b01@96' && moved.phase.id === 'ntfmx90c01' && moved.phase.f === 138,
    moved ? `the two notifies named Step exchanged (${moved.step}), the two marks named Beat exchanged (${moved.beat}), Phase_Setup moved to frame ${moved.phase.f} with its id` : q.errors.map(e => e.msg).join('; '));
}

if (NO_EDITOR) { console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0); }

// ---- the editor ------------------------------------------------------------------------------------------------
const b = await Browser.launch({ port: PORT, profile: path.join(WORK, 'profile') });
const tabs = {};
async function tab(sex) {
  if (tabs[sex]) return tabs[sex];
  const page = await b.newPage();
  await page.waitFor('window.__editor && window.__editor.api');
  await page.eval(`window.__editor.api.loadCharacter(${JSON.stringify(pathToFileURL(path.join(ANIM, 'Characters', `SK_${sex}.fbx`)).href)})`);
  return (tabs[sex] = page);
}
const errorsOf = page => page.console.filter(l => /^\[(error|exception)\]/.test(l) && !/favicon|THREE\.FBXLoader/.test(l));
try {
  // ---- 2. tracks, foot-lock pins and a driver group made in the editor
  {
    const page = await tab('Male');
    const src = sample.find(f => /\/Male\//.test(rel(f)) && /Collar Tie|Arm Drag|Knee Tap|Single/.test(rel(f))) || sample[0];
    const made = await page.eval(`(async () => {
      const api = window.__editor.api, app = window.__editor.app;
      await api.setProject(${JSON.stringify(read(src))});
      const t = api.tracks.add({ ci: 0, mode: 'additive', targets: ['pelvis.pos', 'hand_r.pos'], name: 'Lift the hips' });
      const tr = app.project.tracks.find(x => x.id === t.id);
      tr.channels['pelvis.pos'] = { keys: [{ f: 10, v: [0, 0, 0] }, { f: 30, v: [0, 4.5, 1.25], e: [0.42, 0, 0.58, 1] }, { f: 50, v: [0, 0, 0] }] };
      api.tracks.keyWeight(t.id, 30, 80);
      const o = api.tracks.add({ ci: 1, mode: 'override', targets: ['head.rot'], name: 'Look' });
      app.project.tracks.find(x => x.id === o.id).channels['head.rot'] = { keys: [{ f: 0, v: [-30, 10, 0] }, { f: 40, v: [-20, -10, 5] }] };
      api.footLock.detect({}); const fl = api.footLock.apply();
      try { api.drivers.addGroup(0, { name: 'Breath' }); } catch (e) {}
      // the three presets of the Drivers tab: a LookAt plane, a rotator with three assignments, a keyed rotator with a script
      const presets = [];
      for (const [id, ci] of [['lookat', 1], ['spine-twist', 0], ['cached-turn', 0]]) { try { if (api.drivers.addPreset(id, ci)) presets.push(id); } catch (e) { presets.push('failed: ' + id + ' ' + e.message); } }
      api.addMarker(12, 'A plain marker', 'marker');
      return { project: api.project(), pins: fl.added ? fl.added.length : 0, presets };
    })()`);
    const p = made.project;
    const c = MScript.compile(MScript.decompile(p, { poses }).text, { poses });
    const cr = MScript.compile(MScript.decompile(p, { poses, relative: true }).text, { poses });
    const d = c.ok ? MScript.diff(p, c.project) : c.errors.map(e => e.msg), dr = cr.ok ? MScript.diff(p, cr.project) : cr.errors.map(e => e.msg);
    ok('round trip of a project with tracks, foot-lock pins, a driver group and a plain marker', !d.length && !dr.length && p.tracks.length === 2 && made.pins > 0,
      `${p.tracks.length} tracks, ${p.contacts.filter(x => x.type === 'pin').length} pins, ${(p.drivers.groups || []).length} driver groups; ${d.concat(dr).slice(0, 3).join('; ') || 'identical in both views'}`);
    fs.writeFileSync(path.join(WORK, 'tracks_and_pins.motion.json'), JSON.stringify(p));
    // they are statements, and a project made by statements is one the editor takes as it is
    const text = MScript.decompile(p, { poses }).text, groups = p.drivers.groups || [], count = re => (text.match(re) || []).length;
    fs.writeFileSync(path.join(WORK, 'tracks_and_pins.ms'), text);
    ok('the tracks and the driver groups of the editor (its three presets) are written as statements', made.presets.join() === 'lookat,spine-twist,cached-turn' && groups.length === 4 && !/\n  (tracks|drivers): /.test(text)
      && count(/^[AB]\.track\('/gm) >= 2 && count(/\.(rotator|plane)\('/g) === 3 && count(/\.assign\('/g) >= 1 && count(/\.lookAt\('/g) === 1 && count(/\.script\(`/g) === 1 && count(/\.key\('Turn', /g) === 4,
      `${p.tracks.length} tracks, ${groups.length} groups (${groups.map(g => g.name).join(', ')}): ${count(/^[AB]\.track\('/gm)} track lines, ${count(/\.(rotator|slider|plane)\('/g)} primitives, ${count(/\.assign\('/g)} assignments, ${count(/\.lookAt\('/g)} LookAt, ${count(/\.script\(/g)} script, ${count(/\.key\('/g)} keys of primitives; nothing of them in extras`);
    const find = "A.track('Lift the hips').pelvis.to(1.25, 0, 4.5", edited = MScript.compile(text.replace(find, "A.track('Lift the hips').pelvis.to(1.25, 0, 9").replace("B.track('Look').head.rot(-30, 10, 0)", "B.track('Look').head.rot(-30, 10, 0) + B.track('Look').weight(50)"), { poses });
    const example = MScript.compile(fs.readFileSync(path.join(EX, 'tracks_and_drivers.ms'), 'utf8'), { poses });
    const before = errorsOf(page).length;
    const back = edited.ok && example.ok ? await page.eval(`(async () => { const api = window.__editor.api, out = [];
      for (const q of ${JSON.stringify([edited.project, example.project])}) { await api.setProject(q); const v = api.validate(); out.push({ project: api.project(), problems: v.ranges.filter(x => x.type === 'reach' || x.type === 'contact').length, f30: api.probe(30).chars[0].joints.pelvis }); }
      await api.setProject(${JSON.stringify(p)}); out.push({ f30: api.probe(30).chars[0].joints.pelvis });
      return out; })()`) : null;
    const lift = back ? back[0].f30[1] - back[2].f30[1] : 0;
    ok('a script edited in its track statements, and the example of tracks and drivers, load in the editor as compiled', text.includes(find) && !!back && MScript.canon(back[0].project) === MScript.canon(edited.project) && MScript.canon(back[1].project) === MScript.canon(example.project)
      && back[1].problems === 0 && errorsOf(page).length === before && Math.abs(lift - 0.8 * 4.5) < 0.5,
      back ? `the editor's project equals the compiled one for both; the additive key 4.5 -> 9 cm under a weight curve of 80 % lifts the pelvis by ${lift.toFixed(2)} cm more on frame 30 (3.6 cm asked for); ${back[1].problems} reach or contact problems in the example; ${errorsOf(page).length - before} console errors` : [edited, example].filter(c => !c.ok).map(c => c.errors.map(e => `line ${e.line}: ${e.msg}`).join('; ')).join(' | '));
  }

  // ---- 3. solved poses of 10 projects
  {
    const ten = [];
    for (const sex of ['Male', 'Female']) for (const f of sample.filter(x => rel(x).includes(`/${sex}/`) && !/Locomotion/.test(rel(x)))) { if (ten.filter(t => t.sex === sex).length < 5 && ten.length < 10) ten.push({ f, sex }); }
    let worst = 0, n = 0;
    const lines = [];
    for (const { f, sex } of ten) {
      const page = await tab(sex), p = read(f);
      const c = MScript.compile(MScript.decompile(p, { poses }).text, { poses });
      const frames = [0, Math.round(p.length / 4), Math.round(p.length / 2), Math.round(p.length * 3 / 4), p.length];
      const probe = q => page.eval(`(async () => { const api = window.__editor.api; await api.setProject(${JSON.stringify(q)}); return ${JSON.stringify(frames)}.map(f => api.probe(f)); })()`);
      const a = await probe(p), bb = await probe(c.project);
      let d = 0;
      a.forEach((pa, i) => pa.chars.forEach((ch, ci) => { for (const [j, v] of Object.entries(ch.joints)) { const w = bb[i].chars[ci].joints[j]; d = Math.max(d, Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2])); } }));
      worst = Math.max(worst, d); n++;
      lines.push(`${path.basename(f, '.motion.json')} ${sex[0]} ${d.toFixed(3)}`);
    }
    ok(`solved poses equal after the round trip (${n} projects, 5 frames each, every joint of both wrestlers)`, n === 10 && worst === 0, `largest difference ${worst.toFixed(3)} cm; ${lines.join(', ')}`);
  }

  // ---- 4. edits
  {
    const page = await tab('Male');
    const f = sample.find(x => /\/Male\//.test(rel(x)) && /Collar Tie|Knee Tap|Arm Drag/.test(rel(x))) || sample.find(x => /\/Male\//.test(rel(x)));
    const p = read(f);
    const text = MScript.decompile(p, { poses }).text, textRel = MScript.decompile(p, { poses, relative: true }).text;
    const L = text.split('\n');
    // (a) one number: the first hand_r.to(...) of A gets 5 cm more forward
    const ia = L.findIndex(l => /A\.hand_r\.to\(/.test(l));
    const editA = L.slice(); editA[ia] = editA[ia].replace(/A\.hand_r\.to\(([-\d.]+)/, (m, x) => `A.hand_r.to(${+x + 5}`);
    // (b) a delay of 200 ms inserted before the 6th block
    const blocks = L.map((l, i) => (/^delay\(/.test(l) ? i : -1)).filter(i => i >= 0);
    const editB = L.slice(); editB.splice(blocks[5], 0, 'delay(200) // inserted');
    // (c) relative view: the first push of the pelvis doubled
    const R = textRel.split('\n'), ic = R.findIndex(l => /\.pelvis\.push\(/.test(l));
    const editC = R.slice(); editC[ic] = editC[ic].replace(/\.pelvis\.push\(([-\d.]+), ([-\d.]+), ([-\d.]+)/, (m, x, y, z) => `.pelvis.push(${+x * 2}, ${y}, ${z}`);
    const results = [];
    for (const [name, t] of [['one number changed', editA.join('\n')], ['delay(200) inserted', editB.join('\n')], ['relative push changed', editC.join('\n')]]) {
      const c = compileText(t, { sex: 'Male' });
      if (!c.ok) { results.push({ name, ok: false, detail: c.errors.map(e => e.msg).join('; ') }); continue; }
      const before = errorsOf(page).length;
      const v = await page.eval(`(async () => { const api = window.__editor.api; await api.setProject(${JSON.stringify(c.project)}); return api.validate(); })()`);
      const errs = errorsOf(page).slice(before);
      const d = MScript.diff(p, c.project, '', [], 50);
      results.push({ name, ok: errs.length === 0 && typeof v.problems === 'number', v, d, c, errs });
    }
    const [ra, rb, rc] = results;
    const fps = p.fps, shift = MScript.msToFrames(200, fps);
    ok('edit: one number changed compiles, loads and validates; only that key changes', ra.ok && ra.d.length === 1 && /hand_r\.pos\.keys\[\d+\]\.v\[2\]/.test(ra.d[0]), `${ra.d.join('; ')}; validation ${ra.v && ra.v.problems} problems ${JSON.stringify(ra.v && ra.v.byType)}`);
    ok('edit: an inserted delay(200) moves the rest of the clip by 12 frames, with its end', rb.ok && rb.c.project.length === p.length + shift && rb.c.project.markers.every((m, i) => m.f === p.markers[i].f || m.f === p.markers[i].f + shift) && rb.c.project.notifies.some((n, i) => n.f === p.notifies[i].f + shift),
      `length ${p.length} -> ${rb.c && rb.c.project.length}; validation ${rb.v && rb.v.problems} problems; ${rb.errs ? rb.errs.length : '?'} console errors`);
    ok('edit: a relative push doubled compiles to the doubled step', rc.ok && rc.d.length >= 1 && rc.d.every(x => /pelvis\.pos\.keys/.test(x)), `${rc.d.slice(0, 2).join('; ')}; validation ${rc.v && rc.v.problems} problems`);
    fs.writeFileSync(path.join(WORK, 'edit_delay.ms'), editB.join('\n'));
  }

  // ---- 5. the examples: compile, load, validate, sheet
  {
    const dir = path.join(ANIM, 'tools', 'mscript_examples');
    for (const name of fs.readdirSync(dir).filter(n => n.endsWith('.ms')).sort()) {
      const text = fs.readFileSync(path.join(dir, name), 'utf8');
      const c = compileText(text, { sex: 'Male' });
      if (!c.ok) { ok(`example ${name} compiles`, false, c.errors.map(e => `${e.line}: ${e.msg}`).join('; ')); continue; }
      const page = await tab('Male');
      const n = c.project.length, frames = [...new Set([0, 1, 2, 3, 4, 5, 6, 7].map(i => Math.round(i * n / 7)))];
      const before = errorsOf(page).length;
      const r = await page.eval(`(async () => { const api = window.__editor.api; await api.setProject(${JSON.stringify(c.project)}); api.script.resolve(${JSON.stringify(c.fresh)});
        const v = api.validate(); return { v, sheet: api.sheet(${JSON.stringify({ frames, views: ['profile', 'top', 'persp'], cellW: 300, cols: 8, title: name })}) }; })()`);
      const out = path.join(WORK, name.replace(/\.ms$/, '.png'));
      fs.writeFileSync(out, Buffer.from(r.sheet.split(',')[1], 'base64'));
      const plaus = MScript.plausibility(c.project, c.map);
      // A written example has no unreachable target or broken contact. A decompiled library clip (T_*.ms) is the text
      // the decompiler writes for its project (all of it but the first line, which names the file), and validates as
      // the library clip does while that clip is the one it was taken from: the library is exported anew now and
      // then, and the example then waits for `node tools/mscript.mjs decompile <clip> [--relative] --out <example>`.
      const taken = /^T_/.test(name), lib = taken ? files.find(f => rel(f).endsWith(`/Male/${name.replace(/(\.relative)?\.ms$/, '')}.motion.json`)) : null;
      let good, note = '';
      if (taken) {
        const body = t => t.split('\n').slice(1).join('\n'), current = lib && MScript.canon(c.project) === MScript.canon(read(lib));
        good = body(MScript.decompile(c.project, { poses, relative: /\.relative\.ms$/.test(name) }).text) === body(text);
        if (current) {
          const v0 = await page.eval(`(async () => { const api = window.__editor.api; await api.setProject(${JSON.stringify(read(lib))}); return api.validate(); })()`);
          good = good && JSON.stringify(v0.byType) === JSON.stringify(r.v.byType);
          note = '; the library clip compiles from it and validates the same';
        } else note = lib ? `; the library clip was exported again since: node tools/mscript.mjs decompile "${rel(lib)}"${/\.relative\.ms$/.test(name) ? ' --relative' : ''} --out tools/mscript_examples/${name}` : '; the library has no clip of this name';
      } else good = r.v.ranges.filter(x => x.type === 'reach' || x.type === 'contact').length === 0;
      ok(`example ${name}: compiles, loads and validates${taken ? '; it is the script the decompiler writes for its clip' : ''}`, errorsOf(page).length === before && good, `${n + 1} frames, ${c.project.contacts.length} contacts, validation ${JSON.stringify(r.v.byType)}, ${plaus.length} plausibility notes, ${c.warnings.length} warnings${note}; sheet ${rel(out)}`);
    }
  }
  // ---- 6. the movement library: one compile per movement on SK_Male and on the built-in mannequin; no unreachable
  //         target, no slide of a planted (pinned) foot, speeds and accelerations within the limits of the schema
  {
    const head = "clip('movement', { fps: 60, rig: 'Male' })\nA.pose(NEUTRAL) + B.pose(NEUTRAL)\ndelay(100)\n";
    const CASES = {
      'stepTo': 'A.foot_l.stepTo(40, 18)', 'stepTo { shift: false }': 'A.foot_l.stepTo(40, 18, { shift: false })',
      dashTo: 'B.retreat(90)\nA.dashTo(50, 0)', hopTo: 'A.hopTo(10, 0)', duck: 'A.duck()', face: 'A.face(40)\nA.face(B)',
      retreat: 'A.retreat(60)', sidestep: "A.sidestep(40, 'left')", shuffle: "A.shuffle(30, 'right')", circle: 'A.circle(30)',
      stance: "A.stance('low')\nA.stance('high')", penetrationStep: 'A.penetrationStep()', sprawl: 'B.sprawl()', standUp: 'B.sprawl()\nB.standUp()',
      lunge: 'A.lunge(-30, 0)',
    };
    const mannequin = await b.newPage();
    await mannequin.waitFor('window.__editor && window.__editor.api && window.__editor.api.script');
    for (const [rig, page] of [['SK_Male', await tab('Male')], ['mannequin', mannequin]]) {
      const info = await page.eval('window.__editor.api.rigInfo(0)');
      const r0 = { restPelvis: info.restPelvis, arm: info.arm[0] + info.arm[1], leg: info.leg[0] + info.leg[1], ankle: info.ankleH, ...(info.rest.upperarm_l ? { shoulder: info.rest.upperarm_l, hip: info.rest.thigh_l } : {}) };
      const rows = [];
      for (const [name, body] of Object.entries(CASES)) {
        const c = MScript.compile(head + body + '\ndelay(100)\nend()\n', { poses, rigs: { A: r0, B: r0 } });
        if (!c.ok) { rows.push({ name, bad: c.errors.map(e => e.msg).join('; ') }); continue; }
        const plaus = MScript.plausibility(c.project, c.map, { rigs: { A: r0, B: r0 } });
        const cur = await page.eval('window.__editor.api.project()');
        const proj = { ...c.project, chars: c.project.chars.map((ch, i) => ({ ...ch, model: cur.chars[i].model, color: cur.chars[i].color, name: cur.chars[i].name })) };
        const res = await page.eval(`(async () => {
          const api = window.__editor.api; await api.setProject(${JSON.stringify(proj)}); api.script.resolve(${JSON.stringify(c.fresh)});
          const v = api.validate(), p = api.project(), slide = [];
          for (const k of p.contacts) if (k.type === 'pin' && /^foot_/.test(k.eff)) {
            const ci = p.chars.findIndex(x => x.id === k.char); let p0 = null, worst = 0;
            for (let f = k.start; f <= Math.min(k.end, p.length); f++) { const j = api.probe(f).chars[ci].joints[k.eff]; if (!j) break; if (!p0) p0 = j; worst = Math.max(worst, Math.hypot(j[0] - p0[0], j[1] - p0[1], j[2] - p0[2])); }
            slide.push(worst);
          }
          return { reach: v.ranges.filter(x => x.type === 'reach' || x.type === 'contact').map(x => x.msg), byType: v.byType, pins: slide.length, slide: Math.max(0, ...slide) };
        })()`);
        rows.push({ name, reach: res.reach, plaus: plaus.map(x => x.msg), warnings: c.warnings.filter(w => w.kind === 'kinematic').map(w => w.msg), pins: res.pins, slide: res.slide, frames: c.project.length + 1 });
      }
      const bad = rows.filter(r => r.bad || r.reach.length || r.plaus.length || r.warnings.length || r.slide > 0.1);
      ok(`movements on ${rig}: no unreachable target, no foot slide, speeds within the limits (${rows.length} cases)`, bad.length === 0,
        bad.length ? bad.map(r => `${r.name}: ${r.bad || [...r.reach, ...r.plaus, ...r.warnings].join(' | ') || `slide ${r.slide.toFixed(2)} cm`}`).join('; ')
          : rows.map(r => `${r.name} ${r.frames}f ${r.pins} pins ${r.slide.toFixed(2)} cm`).join(', '));
    }
    await mannequin.close();
  }
  // ---- 7. movements in the editor: the pins captured from the solved pose, the project read back, the calls found again
  {
    const page = await tab('Male'), info = await page.eval('window.__editor.api.rigInfo(0)');
    const r0 = { restPelvis: info.restPelvis, arm: info.arm[0] + info.arm[1], leg: info.leg[0] + info.leg[1], ankle: info.ankleH, ...(info.rest.upperarm_l ? { shoulder: info.rest.upperarm_l, hip: info.rest.thigh_l } : {}) }, rigs = { A: r0, B: r0 };
    const rows = [];
    for (const [name, count] of [['movement_combo.ms', 6], ['steps_and_pins.ms', 4]]) {
      const c = MScript.compile(fs.readFileSync(path.join(EX, name), 'utf8'), { poses, rigs });
      if (!c.ok) { rows.push({ name, bad: c.errors.map(e => e.msg).join('; ') }); continue; }
      const q = await page.eval(`(async () => { const api = window.__editor.api; await api.setProject(${JSON.stringify(c.project)}); api.script.resolve(${JSON.stringify(c.fresh)}); return api.project(); })()`);
      const captured = q.contacts.filter((k, i) => MScript.canon(k.pos) !== MScript.canon(c.project.contacts[i].pos) || k.yaw !== undefined).length;
      const d = MScript.decompile(q, { poses, rigs }), dr = MScript.decompile(q, { poses, rigs, relative: true }), dn = MScript.decompile(q, { poses });
      fs.writeFileSync(path.join(WORK, name.replace(/\.ms$/, '.decompiled.ms')), d.text);
      rows.push({ name, count, calls: d.calls, plainRig: dn.calls, captured, pins: q.contacts.length, lines: d.text.split('\n').length,
        same: !diffOf(q, d.text).length && !diffOf(q, d.text, { rigs: rigOf('Female') }).length && !diffOf(q, dr.text, { rigs }).length && !diffOf(q, dn.text).length && !diffOf(q, dn.text, { rigs }).length, measures: /\n  rigs: \{\n    A: \{ restPelvis: \[/.test(d.text) });
    }
    ok('movements in the editor: with the pins captured from the solved pose the calls come back, and the script compiles to the editor\'s project with any rig', rows.every(r => !r.bad && r.calls === r.count && r.same && r.measures && r.captured > 0),
      rows.map(r => r.bad ? `${r.name}: ${r.bad}` : `${r.name}: ${r.calls} of ${r.count} calls with the measures of SK_Male (${r.plainRig} with the built-in ones), ${r.captured} of ${r.pins} pins captured, ${r.lines} lines${r.same ? '' : ', NOT the same project'}`).join('; '));
  }
} finally { await b.close(); }
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
