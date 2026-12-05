// Motion Script: the limits of the kinematic checks (LIMITS and plausibility() of editor/ext/mscript-core.js, the
// tool tools/mscript_limits.mjs). Node only, no browser.
//
//   node tools/tests/mscript_limits.mjs
//
//   1. The limits table: LIMITS.speed / LIMITS.accel as old callers read them, the kinds beside them, the helpers.
//   2. The measure: a known constant speed and a known constant acceleration; held frames are left out.
//   3. Synthetic clips just under and just over each limit of each kind (hand, foot, pelvis, root; speed and
//      acceleration), and the text of the findings.
//   4. The kind: the option, the statement limits('...') (compile, map, project, decompile, round trip, errors), the
//      project's field, the default derived from the motion (a pelvis that comes down), and their order.
//   5. A script: a push too fast is found on its line under the general limits and not under limits('throw').
//   6. The documentation (docs() and tools/MSCRIPT.md) states the limits of the constant.
//   7. Regression number: of a fixed sample of the library (every project whose path hashes to 0 mod 5) the share
//      that plausibility() flags stays at or below 15 % (9.2 % of the whole library on 2026-12-04; 62 % before).
//
// Output: PASS / FAIL lines; exit code 1 when anything fails.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { MScript, PARTS, OLD_LIMITS, walk, measureAll, summary, markdown, measure, oldOver } from '../mscript_limits.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ANIM = path.resolve(here, '..', '..');
const require = createRequire(import.meta.url);
const poses = (() => { try { return require(path.join(ANIM, 'editor', 'ext', 'mscript-poses.js')); } catch { return null; } })();
const PL = MScript.plausibility, LIM = MScript.LIMITS;
let failed = 0, passed = 0;
const ok = (name, cond, detail = '') => { if (cond) passed++; else failed++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ': ' + detail : ''}`); };
const kinds = Object.keys(LIM.kinds || {});
const CH = { hand: 'hand_l.pos', foot: 'foot_r.pos', pelvis: 'pelvis.pos', root: 'root.pos' };
const ms = v => (v / 100).toFixed(1), ms2 = v => (v / 100).toFixed(0);

// A project with one wrestler and one channel: a key on every frame, straight lines between them.
const clipOf = (chId, pos, n = 48, extra = {}) => ({
  app: 'MotionEditor', version: 2, name: 'Synthetic', take: '', fps: 60, length: n, contacts: [], markers: [], tracks: [], notifies: [], drivers: { groups: [] },
  chars: [{ id: 'A', channels: { [chId]: { interp: 'linear', keys: Array.from({ length: n + 1 }, (_, f) => ({ f, v: pos(f) })) } } }], ...extra,
});
const kin = list => list.filter(x => x.type === 'speed' || x.type === 'accel');

// ---- 1. the limits table ----------------------------------------------------------------------------------------
{
  const num = v => typeof v === 'number' && v > 0;
  ok('LIMITS.speed and LIMITS.accel are read as before (cm/s and cm/s² per part)', PARTS.every(p => num(LIM.speed[p]) && num(LIM.accel[p])) && MScript.SCHEMA.LIMITS === LIM,
    `speed ${PARTS.map(p => `${p} ${ms(LIM.speed[p])}`).join(', ')} m/s; acceleration ${PARTS.map(p => `${p} ${ms2(LIM.accel[p])}`).join(', ')} m/s²`);
  ok('the kinds are beside them: general is LIMITS.speed / LIMITS.accel, throw is higher on every part',
    kinds.includes('general') && kinds.includes('throw') && LIM.kinds.general.speed === LIM.speed && LIM.kinds.general.accel === LIM.accel
    && PARTS.every(p => num(LIM.kinds.throw.speed[p]) && num(LIM.kinds.throw.accel[p]) && LIM.kinds.throw.speed[p] > LIM.speed[p] && LIM.kinds.throw.accel[p] > LIM.accel[p])
    && kinds.every(k => typeof LIM.kinds[k].doc === 'string' && LIM.kinds[k].doc.length > 10),
    kinds.map(k => `${k}: ${PARTS.map(p => ms(LIM.kinds[k].speed[p])).join(' / ')} m/s, ${PARTS.map(p => ms2(LIM.kinds[k].accel[p])).join(' / ')} m/s²`).join('; '));
  ok('the window of the acceleration and the drop that makes a throw are constants', typeof LIM.accelMs === 'number' && LIM.accelMs >= 0 && LIM.drop > 0 && LIM.drop < 1, `accelMs ${LIM.accelMs}, drop ${LIM.drop}`);
  const t = PL.limitsOf('throw'), g = PL.limitsOf('general'), u = PL.limitsOf('no such kind'), c = PL.limitsOf('constructor');
  ok('plausibility.limitsOf(kind) gives the limits of a kind, those of general for any other name', t.speed === LIM.kinds.throw.speed && t.accel === LIM.kinds.throw.accel && g.speed === LIM.speed && u.speed === LIM.speed && u.accel === LIM.accel && c.speed === LIM.speed);
  ok('the limits before 2026-12-04 are kept by the tool for the comparison', OLD_LIMITS.speed.hand === 600 && OLD_LIMITS.speed.foot === 500 && OLD_LIMITS.speed.pelvis === 300 && OLD_LIMITS.accel.hand === 15000 && OLD_LIMITS.accel.pelvis === 6000);
}

// ---- 2. the measure -----------------------------------------------------------------------------------------------
{
  // 3 m/s along one axis
  const p = clipOf('hand_l.pos', f => [300 * f / 60, 100, 20]);
  const [r] = PL.peaks(p);
  ok('a target at a constant 3 m/s measures 3 m/s and no acceleration', Math.abs(r.v - 300) < 1e-6 && r.a < 1e-6 && r.part === 'hand' && r.char === 'A', `v ${r.v.toFixed(3)} cm/s, a ${r.a.toFixed(3)} cm/s², over ${r.ms.toFixed(0)} ms`);
  // 40 m/s² from rest: x = a t² / 2
  const q = clipOf('pelvis.pos', f => [0.5 * 4000 * (f / 60) ** 2, 0, 0], 12);
  const [s] = PL.peaks(q);
  ok(`a constant acceleration of 40 m/s² measures 40 m/s² over ${LIM.accelMs} ms`, Math.abs(s.a - 4000) < 1e-6 && Math.abs(s.ms - Math.max(1, Math.round(LIM.accelMs * 60 / 1000)) * 1000 / 60) < 1e-9, `a ${s.a.toFixed(3)} cm/s² at frame ${s.af}`);
  // one jump of 30 cm in one frame: the speed sees it as 18 m/s
  const j = clipOf('hand_l.pos', f => [f < 20 ? 0 : 30, 100, 20]);
  const [jr] = PL.peaks(j);
  ok('a jump of 30 cm in one frame is a speed of 18 m/s on that frame (found under either kind)', Math.abs(jr.v - 1800) < 1e-6 && jr.vf === 19 && kin(PL(j)).some(x => x.type === 'speed') && kin(PL(j, null, { kind: 'throw' })).some(x => x.type === 'speed'), `v ${ms(jr.v)} m/s at frame ${jr.vf}`);
  // a hand held by a grip is left out while the grip is on (with its blends)
  const held = { ...j, contacts: [{ type: 'grip', char: 'A', eff: 'hand_l', tChar: 'B', tBone: 'neck', start: 12, end: 26, blendIn: 2, blendOut: 2, enabled: true }] };
  const off = { ...j, contacts: [{ ...held.contacts[0], enabled: false }] };
  ok('frames on which a contact holds the part are left out; a disabled contact holds nothing', PL.peaks(held)[0].v < 1e-6 && kin(PL(held)).length === 0 && Math.abs(PL.peaks(off)[0].v - 1800) < 1e-6);
  // 30 fps: the window is two frames
  const [h] = PL.peaks({ ...q, fps: 30 });
  ok('at 30 fps the acceleration is taken over two frames (67 ms)', Math.abs(h.ms - 2000 / 30) < 1e-9, `${h.ms.toFixed(1)} ms`);
}

// ---- 3. just under and just over each limit of each kind ----------------------------------------------------------
{
  // an oscillation with a period of 12 frames reaches its acceleration limit well below its speed limit
  const wave = (chId, amp) => clipOf(chId, f => [amp * Math.sin(2 * Math.PI * f / 12), 100, 20], 60);
  for (const kind of kinds) {
    const lim = PL.limitsOf(kind), opts = kind === 'general' ? {} : { kind };
    for (const part of PARTS) {
      const chId = CH[part], bad = [], seen = [];
      for (const [f, want] of [[0.99, false], [1.01, true]]) {
        const v = lim.speed[part] * f, r = kin(PL(clipOf(chId, x => [v * x / 60, 100, 20]), null, opts));
        const hit = r.filter(x => x.type === 'speed' && x.ch === chId);
        if ((hit.length === 1) !== want || r.some(x => x.type === 'accel')) bad.push(`speed x ${f}: ${JSON.stringify(r.map(x => x.msg))}`);
        if (want && hit[0]) { seen.push(hit[0].msg); if (hit[0].kind !== kind || hit[0].limit !== lim.speed[part] || Math.abs(hit[0].value - v) > 1e-6) bad.push('speed finding fields'); }
      }
      const unit = PL.peaks(wave(chId, 1))[0];
      for (const [f, want] of [[0.99, false], [1.01, true]]) {
        const amp = lim.accel[part] * f / unit.a, r = kin(PL(wave(chId, amp), null, opts));
        const hit = r.filter(x => x.type === 'accel' && x.ch === chId);
        if (amp * unit.v >= lim.speed[part]) bad.push('the oscillation is not below the speed limit');
        if ((hit.length === 1) !== want || r.some(x => x.type === 'speed')) bad.push(`acceleration x ${f}: ${JSON.stringify(r.map(x => x.msg))}`);
        if (want && hit[0]) { seen.push(hit[0].msg); if (hit[0].kind !== kind || hit[0].limit !== lim.accel[part]) bad.push('acceleration finding fields'); }
      }
      const eff = chId.split('.')[0];
      const reV = new RegExp(`^A\\.${eff} moves at \\d+\\.\\d m/s around frame \\d+, above the ${part} speed limit of ${ms(lim.speed[part]).replace('.', '\\.')} m/s \\(${kind} limits\\)\\.$`);
      const reA = new RegExp(`^A\\.${eff} accelerates at \\d+ m/s² around frame \\d+, above the ${part} acceleration limit of ${ms2(lim.accel[part])} m/s² over \\d+ ms \\(${kind} limits\\)\\.$`);
      if (!reV.test(seen[0] || '') || !reA.test(seen[1] || '')) bad.push(`message text: ${seen.join(' | ')}`);
      ok(`${kind}, ${part}: 1 % under the speed and the acceleration limit passes, 1 % over is found, and the finding names the limit and the kind`, bad.length === 0, bad.length ? bad.join('; ') : seen.join(' | '));
    }
  }
}

// ---- 4. the kind ----------------------------------------------------------------------------------------------------
{
  const rest = 91.648;                                                       // rest pelvis height of the male rig (cm)
  const fall = (cm, extra = {}) => clipOf('pelvis.pos', f => [0, -cm * Math.min(1, f / 40), 0], 48, extra);
  const under = fall(rest * (LIM.drop - 0.01)), over = fall(rest * (LIM.drop + 0.01));
  const ku = PL.kindOf(under), ko = PL.kindOf(over);
  ok(`derived from the motion: a pelvis that comes down by less than ${Math.round(LIM.drop * 100)} % of its rest height is general, by more a throw`,
    ku.kind === 'general' && ku.from === 'motion' && ko.kind === 'throw' && ko.from === 'motion' && ko.drop.char === 'A' && Math.abs(ko.drop.cm - rest * (LIM.drop + 0.01)) < 1e-6 && PL(under).kind === 'general' && PL(over).kind === 'throw' && PL(over).kindFrom === 'motion',
    `${ku.drop.cm.toFixed(1)} cm -> ${ku.kind}, ${ko.drop.cm.toFixed(1)} cm -> ${ko.kind}`);
  const rise = clipOf('pelvis.pos', f => [0, 40 * Math.min(1, f / 40) - 60, 0]);
  const upDown = clipOf('pelvis.pos', f => [0, f <= 24 ? 30 * f / 24 : 30 - 30 * (f - 24) / 24, 0]);
  ok('a pelvis that rises is general; one that is lifted 30 cm and comes down again is a throw; a clip without a pelvis channel is general',
    PL.kindOf(rise).kind === 'general' && PL.kindOf(upDown).kind === 'throw' && PL.kindOf(clipOf('hand_l.pos', f => [f, 100, 20])).kind === 'general' && PL.kindOf({ fps: 60, chars: [] }).kind === 'general');
  const between = fall(22.2);                                                // 24.2 % of the male rest height, 25.7 % of the female
  const female = { A: { restPelvis: [0, 86.5, -2.3] } };
  ok('the drop is a share of the rest pelvis height of the rig that is passed (opts.rigs)', PL.kindOf(between).kind === 'general' && PL.kindOf(between, null, { rigs: female }).kind === 'throw' && PL(between, null, { rigs: female }).kind === 'throw');
  // the option
  let threw = '';
  try { PL(under, null, { kind: 'trow' }); } catch (err) { threw = err.message; }
  ok("the option: plausibility(project, map, { kind }) selects the kind; 'auto' and null derive it; an unknown kind is an error",
    PL(under, null, { kind: 'throw' }).kind === 'throw' && PL(under, null, { kind: 'throw' }).kindFrom === 'option' && PL(over, null, { kind: 'general' }).kind === 'general'
    && PL(over, null, { kind: 'auto' }).kind === 'throw' && PL(over, null, { kind: null }).kindFrom === 'motion' && /unknown kind "trow"/.test(threw) && /general, throw/.test(threw), threw);
  // the project's field
  ok("the project's field `limits` selects the kind; a value that is no kind is ignored", PL(fall(5, { limits: 'throw' })).kind === 'throw' && PL(fall(5, { limits: 'throw' })).kindFrom === 'project' && PL(over, null, {}).kind === 'throw' && PL(fall(60, { limits: 'general' })).kind === 'general' && PL(fall(5, { limits: 'fast' })).kind === 'general' && PL(fall(5, { limits: { a: 1 } })).kindFrom === 'motion');
  // the statement
  const head = "clip('LimitsStatement', { fps: 60, rig: 'Male' })\n", body = "A.pose(NEUTRAL) + B.pose(NEUTRAL)\ndelay(100)\nA.hand_r.push(10, 0, 0, { ms: 300 })\ndelay(100)\nend()\n";
  const plain = MScript.compile(head + body, { poses }), said = MScript.compile(head + "limits('throw')\n" + body, { poses });
  ok("the statement limits('throw') compiles: the project keeps it as `limits`, the map names it, nothing else changes",
    plain.ok && said.ok && plain.project.limits === undefined && said.project.limits === 'throw' && said.map.filter(m => m.kind === 'limits').length === 1 && said.map.find(m => m.kind === 'limits').name === 'throw' && said.map.find(m => m.kind === 'limits').src.line === 2
    && MScript.diff({ ...plain.project, limits: 'throw' }, said.project).length === 0 && said.blocks.length === plain.blocks.length && said.warnings.length === plain.warnings.length,
    said.ok ? `line ${said.map.find(m => m.kind === 'limits').src.line}` : JSON.stringify(said.errors));
  const text = said.ok ? MScript.decompile(said.project, { poses }).text : '', again = MScript.compile(text, { poses });
  const textPlain = plain.ok ? MScript.decompile(plain.project, { poses }).text : '', textRel = said.ok ? MScript.decompile(said.project, { poses, relative: true }).text : '';
  ok("the decompiler writes limits('throw') after clip(); a project without the kind has no such line; compile(decompile(p)) is p in both views",
    /^clip\(.*\)\nlimits\('throw'\)$/m.test(text) && !/top:/.test(text) && !/^limits\(/m.test(textPlain) && again.ok && MScript.diff(said.project, again.project).length === 0
    && MScript.canon(MScript.compile(textPlain, { poses }).project) === MScript.canon(plain.project) && MScript.canon(MScript.compile(textRel, { poses }).project) === MScript.canon(said.project));
  const odd = { ...plain.project, limits: { custom: 1 } }, oddText = MScript.decompile(odd, { poses }).text;
  ok('a `limits` field that is no kind stays data of extras and still round-trips', /top:/.test(oddText) && !/^limits\(/m.test(oddText) && MScript.diff(odd, MScript.compile(oddText, { poses }).project).length === 0);
  const wrong = MScript.compile(head + "limits('trow')\n" + body, { poses }), none = MScript.compile(head + 'limits()\n' + body, { poses }), twice = MScript.compile(head + "limits('throw')\nlimits('general')\n" + body, { poses });
  ok("limits('trow') and limits() are errors on their line that name the kinds; the last of two statements counts",
    !wrong.ok && wrong.errors[0].line === 2 && /'general' or 'throw'/.test(wrong.errors[0].msg) && !none.ok && none.errors[0].line === 2 && twice.ok && twice.project.limits === 'general' && PL(twice.project, twice.map).kind === 'general',
    wrong.errors[0] ? wrong.errors[0].msg : '');
  ok('limits is a global function of the schema (completion, hover and the reference table come from it)', !!MScript.SCHEMA.GLOBALS.limits && MScript.SCHEMA.GLOBALS.limits.example === "limits('throw')" && MScript.complete('lim', 3).items.some(i => i.label === 'limits') && /kinematic/.test(MScript.hover("limits('throw')", 3).doc));
  // the order: option, script (map), project, motion
  const p0 = plain.ok ? plain.project : fall(5);
  ok('the order is option, script, project, motion',
    PL(p0, said.map).kindFrom === 'script' && PL(p0, said.map).kind === 'throw'                                   // the panel: the project of the timeline and the map of the script
    && PL({ ...p0, limits: 'general' }, said.map).kind === 'throw' && PL({ ...p0, limits: 'throw' }, plain.map).kindFrom === 'project'
    && PL({ ...p0, limits: 'throw' }, said.map, { kind: 'general' }).kind === 'general' && PL(p0, plain.map).kindFrom === 'motion' && PL(p0).kind === 'general');
}

// ---- 5. a script: too fast under the general limits, within those of a throw -----------------------------------------
{
  const script = kind => "clip('TooFast', { fps: 60, rig: 'Male' })\n" + (kind ? `limits('${kind}')\n` : '') + "A.pose(NEUTRAL) + B.pose(NEUTRAL)\ndelay(100)\nA.hand_r.push(60, 0, 0, { ms: 60 })\ndelay(100)\nend()\n";
  const g = MScript.compile(script(null), { poses }), t = MScript.compile(script('throw'), { poses });
  const fg = g.ok ? kin(PL(g.project, g.map)) : [], ft = t.ok ? kin(PL(t.project, t.map)) : [];
  const line = script(null).split('\n').findIndex(l => /push\(60/.test(l)) + 1;
  const hit = fg.find(x => x.type === 'speed' && x.ch === 'hand_r.pos');
  ok('a push of 60 cm in 60 ms is found on its line under the general limits (old callers: plausibility(project, map))', !!hit && hit.src && hit.src.line === line && /general limits/.test(hit.msg) && Array.isArray(fg.map(x => x.msg)), hit ? `line ${hit.src.line}: ${hit.msg}` : JSON.stringify(fg.map(x => x.msg)));
  ok("the same push after limits('throw') is within the limits of a throw", t.ok && ft.filter(x => x.ch === 'hand_r.pos').length === 0 && PL(t.project, t.map).kind === 'throw', JSON.stringify(ft.map(x => x.msg)));
  const snap = MScript.compile(script('throw').replace('ms: 60', 'ms: 33'), { poses });
  const fs2 = snap.ok ? kin(PL(snap.project, snap.map)) : [];
  ok("an impossible snap (60 cm in 33 ms) is still found under limits('throw')", fs2.some(x => x.type === 'speed' && x.ch === 'hand_r.pos' && /throw limits/.test(x.msg)), fs2.map(x => x.msg).join(' | '));
}

// ---- 6. the documentation ---------------------------------------------------------------------------------------------
{
  const d = MScript.docs(), i = d.indexOf('## Kinematic limits'), sec = i >= 0 ? d.slice(i) : '';
  const rows = kinds.map(k => `| \`${k}\` | ${LIM.kinds[k].doc} | ${PARTS.map(p => ms(LIM.kinds[k].speed[p])).join(', ')} m/s | ${PARTS.map(p => ms2(LIM.kinds[k].accel[p])).join(', ')} m/s² |`);
  ok('docs() has the section "Kinematic limits" with the limits of every kind, how the kind is chosen and where the values are changed',
    i > 0 && rows.every(r => sec.includes(r)) && /limits\('throw'\)/.test(sec) && sec.includes(`${Math.round(LIM.drop * 100)} % of the rest pelvis height`) && /tools\/mscript_limits\.mjs/.test(sec) && /designer/.test(sec) && d.includes("| `limits(kind)` |"));
  let file = '';
  try { file = fs.readFileSync(path.join(ANIM, 'tools', 'MSCRIPT.md'), 'utf8'); } catch { /* reported below */ }
  const j = file.indexOf('## Kinematic limits');
  ok('tools/MSCRIPT.md states the limits of the constant (regenerate it with `node tools/mscript.mjs docs` after a change)', j > 0 && rows.every(r => file.slice(j).includes(r)));
}

// ---- 7. regression number: a fixed sample of the library --------------------------------------------------------------
{
  const root = path.join(ANIM, 'Branch');
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const files = walk(root).filter(it => hash(it.rel) % 5 === 0);
  if (files.length < 50) console.log(`SKIP the regression number: ${files.length} projects under ${root}`);
  else {
    const skipped = [], rows = measureAll(root, { files, onSkip: it => skipped.push(it.rel) }), s = summary(rows);
    const share = s.all.nowAny / s.all.n, before = s.all.oldAny / s.all.n;
    const pc = x => (100 * x).toFixed(1) + ' %';
    ok(`regression number: at most 15 % of a fixed sample of the library is above a limit of its kind`, rows.length >= 50 && share <= 0.15,
      `${s.all.nowAny} of ${s.all.n} projects (${pc(share)}); ${kinds.map(k => `${k} ${s.kinds[k].nowAny} of ${s.kinds[k].n}`).join(', ')}; with the limits before 2026-12-04 ${s.all.oldAny} (${pc(before)})${skipped.length ? `; ${skipped.length} unreadable and skipped` : ''}`);
    ok('the sample has both kinds, and the new limits flag fewer projects than the old ones on every part', s.kinds.general.n > 20 && s.kinds.throw.n > 20 && ['hand', 'foot', 'pelvis'].every(p => s.all.parts[p].newV < s.all.parts[p].oldV && s.all.parts[p].newA < s.all.parts[p].oldA),
      ['hand', 'foot', 'pelvis'].map(p => `${p}: speed ${s.all.parts[p].oldV} -> ${s.all.parts[p].newV}, acceleration ${s.all.parts[p].oldA} -> ${s.all.parts[p].newA}`).join('; '));
    // the tool and the check agree: a project is counted when plausibility() reports it
    const one = rows.find(r => r.findings.length) || rows[0], p = JSON.parse(fs.readFileSync(path.join(root, one.rel), 'utf8')), m = measure(p, { sex: one.sex });
    ok('the tool counts what plausibility() reports, and its tables name every kind', m.findings.length === one.findings.length && m.kind === one.kind && typeof oldOver(one, 'hand', 'v') === 'boolean' && kinds.every(k => markdown(rows).includes('| `' + k + '` | hand |')), `${one.rel}: ${one.kind}, ${one.findings.length} findings`);
  }
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
