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
      api.addMarker(12, 'A plain marker', 'marker');
      return { project: api.project(), pins: fl.added ? fl.added.length : 0 };
    })()`);
    const p = made.project;
    const c = MScript.compile(MScript.decompile(p, { poses }).text, { poses });
    const cr = MScript.compile(MScript.decompile(p, { poses, relative: true }).text, { poses });
    const d = c.ok ? MScript.diff(p, c.project) : c.errors.map(e => e.msg), dr = cr.ok ? MScript.diff(p, cr.project) : cr.errors.map(e => e.msg);
    ok('round trip of a project with tracks, foot-lock pins, a driver group and a plain marker', !d.length && !dr.length && p.tracks.length === 2 && made.pins > 0,
      `${p.tracks.length} tracks, ${p.contacts.filter(x => x.type === 'pin').length} pins, ${(p.drivers.groups || []).length} driver groups; ${d.concat(dr).slice(0, 3).join('; ') || 'identical in both views'}`);
    fs.writeFileSync(path.join(WORK, 'tracks_and_pins.motion.json'), JSON.stringify(p));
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
      // a decompiled library clip validates as the clip itself does; a written example has no unreachable target or broken contact
      const lib = /^T_/.test(name) ? files.find(f => rel(f).endsWith(`/Male/${name.replace(/(\.relative)?\.ms$/, '')}.motion.json`)) : null;
      let good;
      if (lib) {
        const v0 = await page.eval(`(async () => { const api = window.__editor.api; await api.setProject(${JSON.stringify(read(lib))}); return api.validate(); })()`);
        good = JSON.stringify(v0.byType) === JSON.stringify(r.v.byType) && MScript.canon(c.project) === MScript.canon(read(lib));
      } else good = r.v.ranges.filter(x => x.type === 'reach' || x.type === 'contact').length === 0;
      ok(`example ${name}: compiles, loads and validates${lib ? ' as the library clip does' : ''}`, errorsOf(page).length === before && good, `${n + 1} frames, ${c.project.contacts.length} contacts, validation ${JSON.stringify(r.v.byType)}, ${plaus.length} plausibility notes, ${c.warnings.length} warnings; sheet ${rel(out)}`);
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
} finally { await b.close(); }
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
