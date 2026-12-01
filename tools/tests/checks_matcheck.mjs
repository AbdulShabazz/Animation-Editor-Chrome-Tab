// Headless checks of the mat check and Push apart (editor-src/patches/21-matcheck.mjs, editor/ext/matcheck.js):
//   node tools/tests/checks_matcheck.mjs
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9485)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work); the
//                    screenshots go to <MOTION_WORK>/matcheck
//   MOTION_ONLY      regular expression: run only the sections whose names match
// The checks run on Characters/SK_Male.fbx with tools/tests/fixtures/T_KneeTap_R_S.motion.json, in which wrestler B
// drives both knees and the left elbow into the mat and the shins of the two wrestlers overlap on frames 41-47.
// The mat depths are compared with depths worked out here from api.probe and api.rigInfo (joint height and the
// body radius of the rig). Push apart and Lift are checked through api.pushApart and with real mouse clicks on the
// buttons of the VALIDATION REPORT. Prints one PASS or FAIL line per check.
import { Browser, WORK, ANIM, sleep } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const PORT = +(process.env.MOTION_PORT || 9485);
const OUT = path.join(WORK, 'matcheck');
const fileUrl = (...parts) => pathToFileURL(path.join(ANIM, ...parts)).href;
const kneeTap = JSON.parse(fs.readFileSync(path.join(ANIM, 'tools', 'tests', 'fixtures', 'T_KneeTap_R_S.motion.json'), 'utf8'));

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
const ONLY = process.env.MOTION_ONLY ? new RegExp(process.env.MOTION_ONLY) : null;
async function section(name, fn) {
  if (ONLY && !ONLY.test(name)) return;
  try { await fn(); } catch (err) { failed++; console.log(`FAIL ${name}: the section stopped  ${err.message.split('\n')[0]}`); if (process.env.MOTION_STACK) console.log(err.stack); }
}

// ---- in the page --------------------------------------------------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, core = MotionEditor.internals, X = EXT12;
  const t = window.__t = { e, T, core, X, api: e.api, toasts: [] };
  t.t = t;
  e.io.store.on('toast', (msg, kind) => t.toasts.push(`${kind || 'info'}: ${msg}`));
  t.json = () => JSON.stringify(T.project);
  t.steps = () => { const h = e.api.history(); return { index: h.index, length: h.length, reason: h.entries[h.index] ? h.entries[h.index].reason : null }; };
  // The ranges of api.validate with their index.
  t.ranges = () => e.api.validate({ step: 1 }).ranges.map((r, i) => ({ i, ...r }));
  t.find = (type, char, eff, from, to) => t.ranges().find(r => r.type === type && r.char === char && r.eff === eff && r.start <= to && r.end >= from);
  // The centre of an element in page coordinates.
  t.at = el => { if (!el) return null; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  t.rows = () => [...document.querySelectorAll('.p-bake .issue')].map(r => ({ type: r.classList[1], text: r.querySelector('span').textContent, button: (r.querySelector('.me-fix') || {}).textContent || null }));
  t.row = re => [...document.querySelectorAll('.p-bake .issue')].find(r => new RegExp(re).test(r.textContent));
  t.reportRect = () => {
    const s = [...document.querySelectorAll('.p-bake .sec')].find(x => x.textContent.startsWith('VALIDATION REPORT'));
    s.scrollIntoView(); const r = s.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: Math.min(r.height, window.innerHeight - r.top) };
  };
  t.viewRect = () => { const r = e.vp.renderer.domElement.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; };
  t.toasts0 = (on) => { const x = document.querySelector('.toasts'); if (x) x.style.visibility = on ? '' : 'hidden'; };
}
// A contact sheet of one frame (perspective, profile and top view, with the marks), saved as PNG.
async function sheetOf(page, frame, file, title) {
  const data = await page.eval(`window.__editor.api.sheet(${JSON.stringify({ frames: [frame], views: ['persp', 'profile', 'top'], cellW: 560, cols: 1, title })})`);
  fs.writeFileSync(path.join(OUT, file), Buffer.from(data.split(',')[1], 'base64'));
}
async function shotReport(page, file) {
  await page.eval('window.__t.toasts0(false)');
  await page.screenshot(path.join(OUT, file), await page.eval('window.__t.reportRect()'));
  await page.eval('window.__t.toasts0(true)');
}

const mouse = (page, type, x, y) => page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 });
async function click(page, at) {
  if (!at) throw new Error('nothing to click');
  await mouse(page, 'mouseMoved', at.x, at.y); await mouse(page, 'mousePressed', at.x, at.y); await mouse(page, 'mouseReleased', at.x, at.y);
  await sleep(120);
}
const loadKneeTap = page => page.eval(`window.__editor.api.setProject(${JSON.stringify(kneeTap)})`);

const b = await Browser.launch({ port: PORT });
let p = null;
try {
  fs.mkdirSync(OUT, { recursive: true });
  p = await b.newPage();
  await p.waitFor('window.__editor && window.__editor.api && window.__editor.api.pushApart && window.MotionEditorMatCheck');
  await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
  await p.call(installHelpers);
  await loadKneeTap(p);

  // ---- the check against depths worked out from the probe ------------------------------------------------------
  await section('mat check: knees and elbow', async () => {
    const r = await p.call(() => {
      const { api, T } = window.__t, v = api.validate({ step: 1 });
      const info = [0, 1].map(ci => api.rigInfo(ci)), frames = [];
      for (let f = 0; f <= T.project.length; f++) frames.push(api.probe(f).chars.map(c => c.joints));
      return { ranges: v.ranges, byType: v.byType, info, frames, tolerance: window.MotionEditorMatCheck.TOLERANCE, chars: T.project.chars.map(c => c.id) };
    });
    // knee = the knee joint (calf bone) with the shin radius; elbow = the forearm joint with the forearm radius
    const parts = { knee_l: ['calf_l', 'calf_l'], knee_r: ['calf_r', 'calf_r'], elbow_l: ['lowerarm_l', 'lowerarm_l'], elbow_r: ['lowerarm_r', 'lowerarm_r'] };
    const problems = [], seen = [];
    r.chars.forEach((id, ci) => {
      const segR = tag => r.info[ci].segments.find(s => s.tag === tag).r, tol = r.tolerance * r.info[ci].scale;
      for (const [eff, [joint, tag]] of Object.entries(parts)) {
        const depth = r.frames.map(f => segR(tag) - f[ci][joint][1]);
        const sure = new Set(depth.flatMap((d, f) => (d > tol + 0.1 ? [f] : []))), maybe = new Set(depth.flatMap((d, f) => (d > tol - 0.1 ? [f] : [])));
        const got = r.ranges.filter(x => x.type === 'mat' && x.char === id && x.eff === eff);
        const frames = new Set(got.flatMap(x => Array.from({ length: x.end - x.start + 1 }, (_, k) => x.start + k)));
        for (const f of sure) if (!frames.has(f)) problems.push(`${id} ${eff}: frame ${f} (${depth[f].toFixed(1)} cm) not reported`);
        for (const f of frames) if (!maybe.has(f)) problems.push(`${id} ${eff}: frame ${f} reported (${depth[f].toFixed(1)} cm)`);
        for (const x of got) {
          const peak = Math.max(...depth.slice(x.start, x.end + 1));
          if (Math.abs(peak - x.value) > 0.16) problems.push(`${id} ${eff} ${x.start}-${x.end}: depth ${x.value}, probe ${peak.toFixed(2)}`);
          if (x.msg !== `${eff.endsWith('_l') ? 'left' : 'right'} ${eff.split('_')[0]} ${x.value.toFixed(1)} cm below the mat`) problems.push(`message "${x.msg}"`);
          seen.push(`${id} ${eff} ${x.start}-${x.end} ${x.value} cm`);
        }
      }
    });
    const has = (id, eff) => seen.some(s => s.startsWith(`${id} ${eff} `));
    ok('a clip with knees and an elbow under the mat: the ranges of type "mat" name them', r.byType.mat > 0 && has('B', 'knee_l') && has('B', 'knee_r') && has('B', 'elbow_l'), seen.join('; '));
    ok('their frames and depths are those of the joint height and the body radius (probe)', problems.length === 0, problems.slice(0, 4).join('; ') || `${seen.length} ranges, tolerance ${r.tolerance} cm x rig scale`);
    const meta = await p.eval(`window.__editor.api.exportClip({ step: 1 }).then(x => x.meta.validation.filter(v => v.type === 'mat').length)`);
    ok('motion_metadata.json lists them under validation', meta === r.ranges.filter(x => x.type === 'mat').length, `${meta} entries of type mat`);
  });

  // ---- the viewport -------------------------------------------------------------------------------------------
  await section('mat check: viewport', async () => {
    const knee = await p.eval(`window.__t.find('mat', 'B', 'knee_l', 37, 44)`);
    const show = async f => {
      await p.eval(`(()=>{const {core,T}=window.__t;core.ku('animate');T.sel.ci=1;T.sel.control='hand_l';core.Gt(${f});core.Ze('selection')})()`);
      await p.waitFor(`window.__t.T.pose && window.__t.T.pose.frame === ${f}`);
      await sleep(250);
      return p.eval(`(()=>{const {T,e}=window.__t;return {diag:T.pose.diag.filter(d=>d.type==='mat').map(d=>({ci:d.ci,eff:d.eff,msg:d.msg,ring:!!d.ring})),
        marks:e.vp.overlay.children.filter(o=>o.userData.mat).map(o=>o.userData.mat.ci+' '+o.userData.mat.eff),
        visible:[...document.querySelectorAll('.issues .issue')].map(x=>x.textContent),status:(document.querySelector('.st-issue')||{}).textContent||''}})()`);
    };
    const at = await show(knee.peak);
    ok('the solved pose of a reported frame carries the mat problem', at.diag.some(d => d.ci === 1 && d.eff === 'knee_l' && d.ring), at.diag.map(d => d.msg).join('; '));
    ok('the viewport marks it on the mat (ring, disc and line)', at.marks.filter(m => m === '1 knee_l').length === 3, `${at.marks.length} mat marks on frame ${knee.peak}`);
    ok('the visible errors of wrestler B and the status bar name it', at.visible.some(x => /left knee [\d.]+ cm below the mat/.test(x)) && /below the mat/.test(at.status), at.status);
    await p.screenshot(path.join(OUT, 'viewport_mat_marks.png'), await p.eval('window.__t.viewRect()'));
    const clean = await show(0);
    ok('a frame without such a pose has no mat mark', clean.diag.length === 0 && clean.marks.length === 0, `frame 0: ${clean.marks.length} marks`);
  });

  // ---- a clip without such poses ----------------------------------------------------------------------------------
  await section('mat check: clean clip', async () => {
    // the stance of the fixture's first frame, held, with the wrestlers a step further apart
    const clean = JSON.parse(JSON.stringify(kneeTap));
    clean.name = 'Standing';
    for (const c of clean.chars) c.channels = {};
    clean.chars[1].base['root.pos'] = [0, 0, 170];
    clean.contacts = [];
    const r = await p.call(async proj => {
      const { api } = window.__t;
      await api.setProject(proj);
      const v = api.validate({ step: 1 }), m = api.matCheck(0);
      return { byType: v.byType, mat: v.ranges.filter(x => x.type === 'mat').length, parts: m.parts };
    }, clean);
    const feet = r.parts.filter(x => /^foot_/.test(x.eff));
    ok('a clip without parts below the mat reports none', r.mat === 0 && !r.byType.mat, JSON.stringify(r.byType));
    ok('standing: every part is above the mat and the feet touch it (heel and ball, within 0.5 cm)', r.parts.every(x => x.depth <= 0.5) && feet.length === 4 && feet.every(x => x.depth > -0.5),
      feet.map(x => `${x.char} ${x.eff} ${x.depth}`).join(', '));
    // the report says so
    await p.eval(`window.__t.core.ku('bake')`);
    await sleep(200);
    await click(p, await p.eval(`window.__t.at([...document.querySelectorAll('.p-bake button')].find(b => b.textContent === 'Validate and bake'))`));
    await p.waitFor(`window.__t.T.baked && window.__t.T.baked.projectRev === window.__t.X.rev && document.querySelector('.p-bake .ok')`);
    const okText = await p.eval(`[...document.querySelectorAll('.p-bake .ok')].map(x => x.textContent).join()`);
    ok('the report says that it found no mat problems', /intersection or mat problems/.test(okText), okText);
  });

  // ---- Push apart through the API ---------------------------------------------------------------------------------
  await section('Push apart: intersection', async () => {
    await loadKneeTap(p);
    const r = await p.call(() => {
      const { api, T, X, t } = window.__t, out = {};
      const range = t.find('intersect', 'A', 'calf_r', 41, 47);
      out.range = range;
      out.json0 = t.json(); out.steps0 = t.steps(); out.tracks0 = T.project.tracks.length;
      out.res = api.pushApart(range.i);
      out.json1 = t.json(); out.steps1 = t.steps();
      const tr = T.project.tracks.find(x => x.id === out.res.track);
      out.track = tr && JSON.parse(JSON.stringify(tr));
      if (tr) {
        out.weights = {}; for (let f = range.start - 15; f <= range.end + 15; f++) out.weights[f] = X.trackWeight(tr, f);
      }
      out.after = api.validate({ step: 1 }).ranges.filter(x => x.type === 'intersect' && /calf r passes .* calf l|calf l passes .* calf r/.test(x.msg) && x.start <= range.end && x.end >= range.start);
      api.undo(); out.undo = t.json(); out.stepsU = t.steps();
      api.redo(); out.redo = t.json();
      return out;
    });
    const { res, track, range } = r;
    ok('Push apart on "calf r passes into the opponent\'s calf l": the range is no longer reported', res.ok && res.clear && r.after.length === 0,
      `${range.start}-${range.end}: overlap ${res.before} -> ${res.after} cm (threshold ${res.threshold}), moved ${res.char}'s ${res.part} with ${res.channel}`);
    ok('one additive track of the wrestler that moves, named for the limb and the frames', !!track && track.mode === 'additive' && track.char === res.char
      && track.name === res.name && /^Push apart: (left|right) \w[\w ]* 41–47$/.test(track.name) && track.targets.length === 1 && track.targets[0] === res.channel, track && track.name);
    const keyFrames = track ? track.channels[res.channel].keys.map(k => k.f) : [];
    const w = r.weights || {}, E0 = res.ease[0], E1 = res.ease[1];
    const gateOk = track && Object.entries(w).every(([f, v]) => (+f <= E0 || +f >= E1 ? v === 0 : +f >= range.start && +f <= range.end ? v === 1 : v > 0 && v < 1));
    ok('keys only on frames of the range, weight 0 outside the range and its ease, 100 % on the range', keyFrames.length >= 1 && keyFrames.length <= range.end - range.start + 1
      && keyFrames.every(f => f >= range.start && f <= range.end) && gateOk, `keys ${keyFrames.join(',')}, ease ${E0}..${E1}`);
    ok('one undo step "push-apart"', r.steps1.length === r.steps0.length + 1 && r.steps1.reason === 'push-apart' && r.tracks0 === 0, `${r.steps0.length} -> ${r.steps1.length} steps, reason ${r.steps1.reason}`);
    ok('undo and redo are exact', r.undo === r.json0 && r.redo === r.json1 && r.stepsU.index === r.steps0.index);
  });

  await section('Lift: mat range', async () => {
    await loadKneeTap(p);
    const r = await p.call(() => {
      const { api, T, t } = window.__t, out = {};
      const range = t.find('mat', 'B', 'knee_l', 37, 44);
      out.range = range;
      out.y0 = api.probe(range.peak).chars[1].joints.calf_l[1];
      out.json0 = t.json(); out.steps0 = t.steps();
      out.res = api.pushApart(range.i);
      out.json1 = t.json(); out.steps1 = t.steps();
      out.y1 = api.probe(range.peak).chars[1].joints.calf_l[1];
      out.depth = api.matCheck(range.peak).parts.find(x => x.char === 'B' && x.eff === 'knee_l');
      out.after = api.validate({ step: 1 }).ranges.filter(x => x.type === 'mat' && x.char === 'B' && x.eff === 'knee_l' && x.start <= range.end && x.end >= range.start);
      out.track = JSON.parse(JSON.stringify(T.project.tracks.find(x => x.id === out.res.track) || null));
      api.undo(); out.undo = t.json();
      api.redo(); out.redo = t.json();
      return out;
    });
    const { res, range } = r;
    ok('Lift on "left knee below the mat" raises the knee and clears the range', res.ok && res.clear && r.after.length === 0 && r.y1 > r.y0 && r.depth.depth <= r.depth.tolerance,
      `${range.start}-${range.end}: knee ${r.y0} -> ${r.y1} cm, depth ${res.before} -> ${res.after} cm on the range, ${r.depth.depth} on frame ${range.peak}; ${res.channel}`);
    ok('the track: additive, "Lift: left knee 37–44", one undo step, undo and redo exact', r.track && r.track.mode === 'additive' && r.track.name === 'Lift: left knee 37–44' && r.track.char === 'B'
      && r.steps1.length === r.steps0.length + 1 && r.undo === r.json0 && r.redo === r.json1, r.track && r.track.name);
    const bad = await p.eval(`window.__editor.api.pushApart(${r.after.length ? r.after[0].i : 0} + 1000)`);
    ok('api.pushApart with an unknown range index answers with an error', bad.ok === false && /no range/.test(bad.error), bad.error);
  });

  // ---- the buttons, with real clicks ------------------------------------------------------------------------------
  await section('report buttons', async () => {
    await loadKneeTap(p);
    await p.eval(`window.__t.core.ku('bake')`);
    await sleep(200);
    await click(p, await p.eval(`window.__t.at([...document.querySelectorAll('.p-bake button')].find(b => b.textContent === 'Validate and bake'))`));
    await p.waitFor(`window.__t.T.baked && window.__t.T.baked.projectRev === window.__t.X.rev && document.querySelectorAll('.p-bake .issue').length > 3`);
    await sleep(200);
    let rows = await p.eval('window.__t.rows()');
    const right = rows.every(x => (x.type === 'intersect' ? x.button === 'Push apart' : x.type === 'mat' ? x.button === 'Lift' : x.button === null));
    ok('every intersection range has a Push apart button, every mat range a Lift button, other ranges none', right && rows.some(x => x.type === 'mat') && rows.some(x => x.type === 'limit'),
      `${rows.filter(x => x.button === 'Push apart').length} Push apart, ${rows.filter(x => x.button === 'Lift').length} Lift, ${rows.filter(x => !x.button).length} without`);
    await shotReport(p, 'report_before.png');
    const steps0 = await p.eval('window.__t.steps()');
    // Push apart on the shin range
    const target = 'frames 41–47calf r passes';
    await click(p, await p.eval(`window.__t.at(window.__t.row(${JSON.stringify(target)}).querySelector('.me-fix'))`));
    await p.waitFor(`window.__t.T.project.tracks.length === 1 && window.__t.T.baked && window.__t.T.baked.projectRev === window.__t.X.rev`, { timeout: 30000 });
    await sleep(300);
    rows = await p.eval('window.__t.rows()');
    const s1 = await p.eval('window.__t.steps()'), toast = await p.eval('window.__t.toasts.slice(-3).join(" | ")');
    ok('a click on Push apart adds the track, bakes again and the range leaves the report', !rows.some(x => /frames 41–47/.test(x.text) && /calf r passes/.test(x.text)) && s1.length === steps0.length + 1,
      toast.slice(0, 220));
    // Lift on the knee range (the first fix moved B's left leg, so the range may have changed: the row from frame 37)
    const kneeRow = 'Wrestler B · frames 37–\\d+left knee';
    const knee = await p.eval(`window.__t.row(${JSON.stringify(kneeRow)}).querySelector('span').textContent`);
    await click(p, await p.eval(`window.__t.at(window.__t.row(${JSON.stringify(kneeRow)}).querySelector('.me-fix'))`));
    await p.waitFor(`window.__t.T.project.tracks.length === 2 && window.__t.T.baked && window.__t.T.baked.projectRev === window.__t.X.rev`, { timeout: 30000 });
    await sleep(300);
    rows = await p.eval('window.__t.rows()');
    const s2 = await p.eval('window.__t.steps()'), names = await p.eval('window.__t.T.project.tracks.map(x => x.char + ": " + x.name)');
    ok('a click on Lift adds the second track and the knee range leaves the report', !rows.some(x => new RegExp(kneeRow).test(x.text)) && s2.length === steps0.length + 2,
      `${knee}: ${names.join('; ')}`);
    await shotReport(p, 'report_after.png');
    await p.eval('window.__t.api.undo(); window.__t.api.undo()');
    ok('two undo steps remove both tracks', (await p.eval('window.__t.T.project.tracks.length')) === 0);
  });

  // ---- the viewport before and after a Push apart --------------------------------------------------------------
  await section('viewport before and after', async () => {
    await loadKneeTap(p);
    const range = await p.eval(`window.__t.find('intersect', 'A', 'calf_r', 41, 47)`);
    const show = async (f, file) => {
      await p.eval(`(()=>{const {core}=window.__t;core.ku('animate');core.Gt(${f})})()`);
      await p.waitFor(`window.__t.T.pose && window.__t.T.pose.frame === ${f} && window.__t.T.pose.rev === window.__t.T.solver.rev`);
      await sleep(300);
      await p.screenshot(path.join(OUT, file), await p.eval('window.__t.viewRect()'));
      return p.eval(`window.__t.T.pose.diag.filter(d => d.type === 'intersect').map(d => d.msg)`);
    };
    const before = await show(range.peak, 'viewport_before_push.png');
    await sheetOf(p, range.peak, 'push_before_sheet.png', `Before Push apart: frame ${range.peak}, ${range.msg}`);
    const res = await p.eval(`window.__t.api.pushApart(${range.i})`);
    const after = await show(range.peak, 'viewport_after_push.png');
    await sheetOf(p, range.peak, 'push_after_sheet.png', `After Push apart: frame ${range.peak}, "${res.name}" on ${res.char} (${res.channel})`);
    ok('the viewport shows the shin overlap before and not after', before.some(m => /calf/.test(m)) && !after.some(m => /calf r passes .* calf l/.test(m)) && res.ok,
      `before: ${before.join('; ') || 'none'}; after: ${after.join('; ') || 'none'}`);
    // the same for a part below the mat
    const knee = await p.eval(`window.__t.find('mat', 'B', 'knee_l', 37, 44)`);
    await sheetOf(p, knee.peak, 'lift_before_sheet.png', `Before Lift: frame ${knee.peak}, B ${knee.msg}`);
    const lift = await p.eval(`window.__t.api.pushApart(${knee.i})`);
    await sheetOf(p, knee.peak, 'lift_after_sheet.png', `After Lift: frame ${knee.peak}, "${lift.name}" (${lift.channel})`);
    const marks = await show(knee.peak, 'viewport_after_lift.png');
    ok('after Lift the knee has no mat mark on its frames', lift.ok && (await p.eval(`window.__t.T.pose.diag.filter(d => d.type === 'mat' && d.ci === 1 && d.eff === 'knee_l').length`)) === 0, `${lift.name}; ${marks.length} intersections on the frame`);
  });
} catch (e) {
  failed++;
  console.log('FAIL run stopped: ' + (e.stack || e));
} finally {
  if (p) { const errs = p.console.filter(l => /^\[(error|exception)\]/.test(l)); if (errs.length) console.log('page errors:\n' + errs.slice(0, 5).join('\n')); }
  await b.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
