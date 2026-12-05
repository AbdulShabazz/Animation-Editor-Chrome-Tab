// Headless checks of Quick Load of the files of one wrestler (editor-src/patches/16-cliplist.mjs, editor/ext/cliplist.js,
// editor/ext/fbx-roundtrip.js, editor/ext/chain.js):
//   node tools/tests/checks_quickload.mjs
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9467)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work); the screenshots go
//                    to <MOTION_WORK>/quickload
// The checks use the game idles of the library on Characters/SK_Male.fbx: Branch/Game originals/Position idles/<NEUTRAL,
// TOP>/Male, both the 60 fps editor files (S_<P>_A.fbx and S_<P>_B.fbx, ASCII FBX with the embedded editor data) and the
// Unreal files in "original 30 fps" (binary FBX, fitted on import). Every FBX is in the wrestler's own space; the pair
// project S_<P>.motion.json places A at root.pos [0, 0, -70] with yaw 0 and B at [0, 0, 70] with yaw 180.
//   - A file whose name ends on _A or _B goes to that wrestler, whichever wrestler is selected: the files are Quick
//     Loaded _B then _A and _A then _B, with A and with B selected, from Import and from a connected folder (the origin
//     private file system of the browser, as a headless browser cannot show the folder picker), with the play button of
//     the row and with the "Quick Load" button. Both wrestlers must then stand and move as in the pair project.
//   - A clip of one wrestler loaded onto the other one is turned into that wrestler's place (180° about the centre of
//     the pair); a file without editor data keeps the place of the receiving wrestler.
//   - One undo step per Quick Load, the message of Quick Load, the chain drawer reads the files for the same wrestler.
// Prints one PASS or FAIL line per check.
import { Browser, WORK, ANIM, sleep } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const PORT = +(process.env.MOTION_PORT || 9467);
const OUT = path.join(WORK, 'quickload');
const IDLES = path.join(ANIM, 'Branch', 'Game originals', 'Position idles');
const SOURCES = [{ key: '60', label: '60 fps editor files', dir: '', tol: 0.5 }, { key: '30', label: 'original 30 fps files', dir: 'original 30 fps', tol: 3 }];
const POSITIONS = ['NEUTRAL', 'TOP'];
const FRAMES = [0, 43, 86];
const NAMES = ['A', 'B'];

fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
async function section(name, fn) {
  try { await fn(); } catch (err) { failed++; console.log(`FAIL ${name}: the section stopped  ${String(err.message || err).split('\n')[0]}`); if (process.env.MOTION_STACK) console.log(err.stack); }
}
const f1 = x => (Number.isFinite(x) ? x.toFixed(1) : String(x));
const v1 = v => `[${v.map(f1).join(', ')}]`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const turn = v => [-v[0], v[1], -v[2]];
// Largest distance of any joint of wrestler `ci` of `got` from wrestler `si` of `want` (turned when `turned`), over the frames.
// A comparison of fewer than 20 joints per frame counts as a failure (m = Infinity).
function poseDiff(got, want, ci, si = ci, turned = false) {
  let m = 0, at = '', n = 0;
  got.forEach((fr, k) => {
    for (const [name, v] of Object.entries(fr[ci])) {
      const w = want[k][si][name];
      if (!w) continue;
      n++;
      const d = dist(v, turned ? turn(w) : w);
      if (d > m) { m = d; at = `${name}@f${FRAMES[k]}`; }
    }
  });
  if (n < 20 * got.length) return { m: Infinity, at: `only ${n} joints compared` };
  return { m, at: at || `${n / got.length} joints` };
}
const near0 = y => { const m = ((y % 360) + 360) % 360; return Math.min(m, 360 - m); };   // distance of an angle from 0 (mod 360)
const yaw180 = y => near0(y - 180);

// ---- in the page --------------------------------------------------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, core = MotionEditor.internals, L = () => e.io.clips.library;
  const t = window.__ql = { toasts: [], start: {}, pair: {} };
  e.io.store.on('toast', (msg, kind) => t.toasts.push(`${kind || 'info'}: ${msg}`));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  t.dir = async name => (await (await navigator.storage.getDirectory()).getDirectoryHandle('ql', { create: true })).getDirectoryHandle(name, { create: true });
  t.put = async (dirName, name, b64) => {
    const d = await t.dir(dirName), w = await (await d.getFileHandle(name, { create: true })).createWritable();
    await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close();
  };
  t.file = async (dirName, name) => (await (await t.dir(dirName)).getFileHandle(name)).getFile();
  t.rows = () => [...document.querySelectorAll('.cliplist .clip')];
  // The row of an entry of yn.folder: the panel lists the presets, the saved clips and then yn.folder.
  t.rowOf = entry => { const rs = t.rows(), f = L().folder, i = f.indexOf(entry); return i < 0 ? null : rs[rs.length - f.length + i]; };
  t.entry = file => L().folder.find(x => x.file === file);
  t.clear = () => { L().folder = []; T.bridgeDir = null; core.Ze('clips'); };
  t.places = () => T.project.chars.map(c => ({ pos: core.an(c, 'root.pos', 0).map(v => +(+v).toFixed(2)), yaw: +(+core.an(c, 'root.yaw', 0)).toFixed(2) }));
  t.joints = frames => frames.map(f => e.api.probe(Math.min(f, T.project.length)).chars.map(c => c.joints));
  t.steps = () => e.api.history().index;
  t.chars = () => JSON.stringify(T.project.chars);
  // Import with the Import button of the panel, wrestler `sel` selected; resolves to the new entries (in file order).
  t.importFiles = async (dirName, names, sel) => {
    const files = [];
    for (const n of names) files.push(await t.file(dirName, n));
    const before = L().folder.length, click = HTMLInputElement.prototype.click;
    T.sel.ci = sel;
    HTMLInputElement.prototype.click = function () {
      if (this.type !== 'file') return click.call(this);
      HTMLInputElement.prototype.click = click;
      const dt = new DataTransfer();
      for (const f of files) dt.items.add(f);
      this.files = dt.files; this.dispatchEvent(new Event('change'));
    };
    [...document.querySelectorAll('button')].find(x => (x.title || '').startsWith('Import animations')).click();
    const t0 = Date.now();
    while (L().folder.length < before + files.length) {
      if (Date.now() - t0 > 180000) throw new Error(`the import of ${names.join(', ')} did not finish`);
      await wait(100);
    }
    return L().folder.slice(before);
  };
  // Quick Load of an entry with wrestler `sel` selected: with the play button of its row, or by selecting the row and
  // pressing the Quick Load button (how = "button"). Waits for the message of Quick Load.
  t.quickLoad = async (entry, how, sel) => {
    T.sel.ci = sel;
    const n = t.toasts.length, row = t.rowOf(entry);
    if (!row) throw new Error(`no row for ${entry && entry.name}`);
    row.scrollIntoView({ block: 'nearest' });
    if (how === 'button') {
      row.click();
      [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Quick Load').click();
    } else row.querySelector('.clip-play').click();
    const t0 = Date.now();
    for (;;) {
      const done = t.toasts.slice(n).find(x => /^(info: Quick-loaded|error:)/.test(x));
      if (done) { if (done.startsWith('error:')) throw new Error(done); break; }
      if (Date.now() - t0 > 180000) throw new Error(`the Quick Load of ${entry.name} did not finish`);
      await wait(50);
    }
    return t.toasts.slice(n);
  };
}

const b = await Browser.launch({ port: PORT });
let p = null;
try {
  fs.mkdirSync(OUT, { recursive: true });
  p = await b.newPage();
  const send0 = p.send.bind(p);
  p.send = (method, params) => Promise.race([send0(method, params),
    sleep(300000).then(() => { throw new Error(`no answer to ${method} ${JSON.stringify(params || {}).slice(0, 160)}`); })]);
  await p.waitFor('window.__editor && window.__editor.api && window.__editor.api.chain && window.MotionEditorClipList && window.MotionEditorClipList.ready && document.querySelector(".cliplist")');
  await p.eval('window.MotionEditorClipList.ready');
  await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(pathToFileURL(path.join(ANIM, 'Characters', 'SK_Male.fbx')).href)})`);
  await p.call(installHelpers);

  // ---- the files: one folder of the origin private file system per idle and source, and one for the rule-2 cases
  const put = async (dirName, name, file) => p.call((d, n, b64) => window.__ql.put(d, n, b64), dirName, name, fs.readFileSync(file).toString('base64'));
  for (const P of POSITIONS) {
    for (const S of SOURCES) for (const w of NAMES) await put(`${P}_${S.key}`, `S_${P}_${w}.fbx`, path.join(IDLES, P, 'Male', S.dir, `S_${P}_${w}.fbx`));
    await put(`${P}_60`, `S_${P}.motion.json`, path.join(IDLES, P, 'Male', `S_${P}.motion.json`));
  }
  const nB = path.join(IDLES, 'NEUTRAL', 'Male', 'S_NEUTRAL_B.fbx'), nA = path.join(IDLES, 'NEUTRAL', 'Male', 'S_NEUTRAL_A.fbx');
  await put('rule2', 'S_NEUTRAL_idle.fbx', nB);                                   // B's file without the wrestler in its name
  await put('rule2', 'S_NEUTRAL_other.fbx', nA);                                  // A's file without the wrestler in its name
  await put('rule2', 'S_NEUTRAL_plain.fbx', path.join(IDLES, 'NEUTRAL', 'Male', 'original 30 fps', 'S_NEUTRAL_B.fbx'));  // no editor data
  // B's file with a changed curve section (a comment line at its end): the hash of the block no longer matches, so the
  // file is fitted with the placement of the block
  const edited = path.join(WORK, 'quickload', 'S_NEUTRAL_edited.fbx');
  fs.writeFileSync(edited, Buffer.concat([fs.readFileSync(nB), Buffer.from('; edited after the export\n')]));
  await put('rule2', 'S_NEUTRAL_edited.fbx', edited);

  // ---- the pair projects: where each wrestler of each idle stands (pelvis, every joint) on frames 0, 43 and 86.
  // The idle itself (the FBX files, made on SK_Male) is the project on SK_Male as it is: the reference loads it with
  // the scale of the rig stated in the file (`base`). `asis` is the plain Quick Load of the file, which states no
  // scale; it is read at the scale of its model, SK_Male (until 2026-12-04 at the scale of the mannequin: A at z -69.4).
  const base = {}, asis = {};
  for (const P of POSITIONS) {
    [base[P], asis[P]] = await p.call(async (P, frames) => {
      const t = window.__ql, e = window.__editor, out = [];
      const text = await (await t.file(`${P}_60`, `S_${P}.motion.json`)).text();
      for (const scale of [e.api.rigInfo(0).scale, null]) {
        const o = JSON.parse(text);
        if (scale) o.scale = scale;
        const clips = await e.io.clipIo.clipsFromFile(new File([JSON.stringify(o)], `S_${P}.motion.json`), 0);
        e.io.clips.quickLoad(clips[0]);
        if (scale) t.pair[P] = e.api.project();
        out.push({ joints: t.joints(frames), places: t.places(), length: e.app.project.length });
      }
      return out;
    }, P, FRAMES);
  }
  // A case of idle P starts on the pair project of the other idle: both wrestlers in their places, in another pose.
  await p.eval(`(()=>{const t=window.__ql;t.start.NEUTRAL=t.pair.TOP;t.start.TOP=t.pair.NEUTRAL})()`);
  const pel = (P, ci) => base[P].joints[0][ci].pelvis;
  ok('setup: the pair projects place A at [0, 0, -70] (yaw 0) and B at [0, 0, 70] (yaw 180); the NEUTRAL pelvises stand 70 cm either side of the centre',
    POSITIONS.every(P => dist(base[P].places[0].pos, [0, 0, -70]) < 0.01 && near0(base[P].places[0].yaw) < 0.01 && dist(base[P].places[1].pos, [0, 0, 70]) < 0.01 && yaw180(base[P].places[1].yaw) < 0.01)
      && pel('NEUTRAL', 0)[2] < -55 && pel('NEUTRAL', 1)[2] > 55,
    POSITIONS.map(P => `${P}: pelvis A ${v1(pel(P, 0))}, B ${v1(pel(P, 1))}`).join('; '));
  {
    const d = POSITIONS.map(P => [poseDiff(asis[P].joints, base[P].joints, 0), poseDiff(asis[P].joints, base[P].joints, 1)]);
    ok('setup: the plain Quick Load of S_<P>.motion.json (no scale in the file, made on SK_Male) is the pair project on SK_Male exactly: A at [0, 0, -70], B at [0, 0, 70], every joint within 0.001 cm',
      POSITIONS.every((P, i) => dist(asis[P].places[0].pos, [0, 0, -70]) < 0.001 && dist(asis[P].places[1].pos, [0, 0, 70]) < 0.001 && d[i][0].m < 0.001 && d[i][1].m < 0.001),
      POSITIONS.map((P, i) => `${P}: A ${v1(asis[P].places[0].pos)}, B ${v1(asis[P].places[1].pos)}, joints ${d[i][0].m.toFixed(4)} / ${d[i][1].m.toFixed(4)} cm`).join('; '));
  }

  // ---- the rule of the file name
  await section('the wrestler of a file name', async () => {
    const r = await p.eval(`(()=>{const w=(n,s)=>MotionEditorClipList.wrestlerOf(n,s);return [w("S_NEUTRAL_A.fbx",1),w("S_NEUTRAL_B.fbx",0),w("S_NEUTRAL_b.GLB",0),
      w("T_X_Wrestler_B.gltf",0),w("clip-A.fbx",1),w("S_TOP.fbx",1),w("S_TOP.fbx",0),w("SAB.fbx",0),w("S_TOP_B.motion.json",0),w("S_TOP_B",0)].join()})()`);
    ok('a file of one wrestler whose name ends on _A, _B (any case, after _ - . or a space, or the name of the wrestler) is read for that wrestler; any other file for the selected one',
      r === '0,1,1,1,0,1,0,0,0,0', r);
  });

  // ---- the files of one wrestler named _A / _B
  let shot = null;
  for (const P of POSITIONS) for (const S of SOURCES) {
    const dirName = `${P}_${S.key}`;
    const check = async (label, got, h0, h1, h2, undo, toasts) => {
      const dA = poseDiff(got.joints, base[P].joints, 0), dB = poseDiff(got.joints, base[P].joints, 1);
      const pA = got.joints[0][0].pelvis, pB = got.joints[0][1].pelvis;
      const sides = P !== 'NEUTRAL' || (pA[2] < -55 && pB[2] > 55);
      const places = dist(got.places[0].pos, base[P].places[0].pos) < 0.05 && near0(got.places[0].yaw - base[P].places[0].yaw) < 0.05
        && dist(got.places[1].pos, base[P].places[1].pos) < 0.05 && near0(got.places[1].yaw - base[P].places[1].yaw) < 0.05;
      ok(`${label}: both wrestlers stand and move as in the pair project`,
        dist(pA, pel(P, 0)) < S.tol && dist(pB, pel(P, 1)) < S.tol && dA.m < S.tol && dB.m < S.tol && sides && places,
        `pelvis A ${v1(pA)} (pair ${v1(pel(P, 0))}), B ${v1(pB)} (pair ${v1(pel(P, 1))}); every joint within A ${f1(dA.m)} cm (${dA.at}), B ${f1(dB.m)} cm (${dB.at}); `
        + `roots A ${v1(got.places[0].pos)} ${f1(got.places[0].yaw)}°, B ${v1(got.places[1].pos)} ${f1(got.places[1].yaw)}°`);
      const last = toasts[toasts.length - 1] || '';
      ok(`${label}: one undo step per Quick Load, the message of Quick Load`, h1 === h0 + 1 && h2 === h1 + 1 && undo && /^info: Quick-loaded “S_[A-Z_]+” \(1\.4 s\)$/.test(last),
        `history ${h0} -> ${h1} -> ${h2}; undo gives the timeline after the first Quick Load: ${undo}; ${last}`);
    };
    // Quick Load of entries[order[0]] (play button of the row) and then entries[order[1]] (Quick Load button), wrestler
    // `sel` selected; entries: { A, B } as { index } in yn.folder or { file } of the connected folder.
    const run = async (label, entries, sel, order) => {
      const r = await p.call(async (P, sel, order, entries) => {
        const t = window.__ql, e = window.__editor, out = {};
        await e.api.setProject(t.start[P]);
        const ent = k => (entries[k].file ? t.entry(entries[k].file) : e.io.clips.library.folder[entries[k].index]);
        out.h0 = t.steps();
        await t.quickLoad(ent(order[0]), 'play', sel);
        out.h1 = t.steps(); t.after1 = t.chars();
        out.toasts = await t.quickLoad(ent(order[1]), 'button', sel);
        out.h2 = t.steps(); t.after2 = t.chars();
        return out;
      }, P, sel, order, entries);
      const got = await p.call(frames => ({ joints: window.__ql.joints(frames), places: window.__ql.places() }), FRAMES);
      // one undo brings back the timeline after the first Quick Load, one redo the timeline after the second
      const undo = await p.eval('(()=>{const t=window.__ql,e=window.__editor;e.api.undo();const back=t.chars()===t.after1;e.api.redo();return back&&t.chars()===t.after2})()');
      await check(label, got, r.h0, r.h1, r.h2, undo, r.toasts);
    };

    await section(`${P}, ${S.label}`, async () => {
      for (const sel of [0, 1]) {
        // Import: both files, wrestler `sel` selected
        await p.call(async P => { const t = window.__ql; await window.__editor.api.setProject(t.start[P]); t.clear(); }, P);
        const imported = await p.call(async (dirName, P, sel) => {
          const t = window.__ql, list = await t.importFiles(dirName, [`S_${P}_A.fbx`, `S_${P}_B.fbx`], sel), L = window.__editor.io.clips.library.folder;
          return list.map(x => ({ index: L.indexOf(x), name: x.name, held: x.chars.map((c, i) => (c ? i : -1)).filter(i => i >= 0) }));
        }, dirName, P, sel);
        ok(`${P}, ${S.label}, Import with ${NAMES[sel]} selected: S_${P}_A.fbx holds wrestler A, S_${P}_B.fbx wrestler B`,
          imported.length === 2 && imported[0].held.join() === '0' && imported[1].held.join() === '1', imported.map(x => `${x.name}: ${x.held.map(i => NAMES[i]).join()}`).join('; '));
        const entries = { A: { index: imported[0].index }, B: { index: imported[1].index } };
        for (const order of [['B', 'A'], ['A', 'B']]) await run(`${P}, ${S.label}, Import, ${NAMES[sel]} selected, Quick Load ${order.join(' then ')}`, entries, sel, order);

        // A connected folder: the files are read when they are Quick Loaded
        await p.call(async dirName => { const t = window.__ql; t.clear(); await MotionEditorClipList.list(await t.dir(dirName)); }, dirName);
        const files = { A: { file: `S_${P}_A.fbx` }, B: { file: `S_${P}_B.fbx` } };
        for (const order of [['B', 'A'], ['A', 'B']]) {
          const label = `${P}, ${S.label}, folder, ${NAMES[sel]} selected, Quick Load ${order.join(' then ')}`;
          await run(label, files, sel, order);
          if (!shot && P === 'NEUTRAL' && S.key === '60' && sel === 0 && order[0] === 'B') {
            await p.eval('window.__goto(0)'); await sleep(800);
            shot = path.join(OUT, 'quickload_NEUTRAL_folder_A_selected_B_then_A.png');
            await p.screenshot(shot);
          }
        }
        if (sel === 1 && S.key === '60') {
          // the chain drawer reads the folder files for the same wrestlers; the pair project still loads both
          const r = await p.call(async (P) => {
            const t = window.__ql, e = window.__editor, out = {};
            out.cover = e.api.chain.entries().filter(x => x.kind === 'folder').map(x => `${x.file}:${x.wrestlers.join('+')}`).sort().join(' ');
            await e.api.setProject(t.start[P]);
            const h0 = t.steps();
            out.toasts = await t.quickLoad(t.entry(`S_${P}.motion.json`), 'play', 1);
            out.steps = t.steps() - h0;
            return out;
          }, P);
          ok(`${P}: the chain drawer reads the folder files for the wrestler of their names (B selected)`,
            r.cover === `S_${P}.motion.json:A+B S_${P}_A.fbx:A S_${P}_B.fbx:B`, r.cover);
          const got = await p.call(frames => window.__ql.joints(frames), FRAMES);
          const dA = poseDiff(got, asis[P].joints, 0), dB = poseDiff(got, asis[P].joints, 1);
          ok(`${P}: Quick Load of the pair project S_${P}.motion.json from the folder loads both wrestlers as before (one undo step)`,
            dA.m < 0.2 && dB.m < 0.2 && r.steps === 1 && /^info: Quick-loaded “S_[A-Z]+” \(1\.4 s\)$/.test(r.toasts[r.toasts.length - 1]), `A ${f1(dA.m)} cm, B ${f1(dB.m)} cm; ${r.toasts.slice(-1)[0]}`);
        }
      }
    });
  }

  // ---- a clip of one wrestler on the other wrestler is turned into the other place
  const bP = base.NEUTRAL.joints;
  const turned = async (label, ci, si, tol, extra = {}) => {
    const got = await p.call(frames => ({ joints: window.__ql.joints(frames), places: window.__ql.places() }), FRAMES);
    const d = poseDiff(got.joints, bP, ci, si, true), keep = poseDiff(got.joints, extra.start, 1 - ci);
    const want = ci === 0 ? { pos: [0, 0, -70], yaw: 0 } : { pos: [0, 0, 70], yaw: 180 };
    const pl = got.places[ci], pc = got.joints[0][ci].pelvis, po = got.joints[0][1 - ci].pelvis;
    ok(label, d.m < tol && dist(pl.pos, want.pos) < 0.05 && near0(pl.yaw - want.yaw) < 0.05 && keep.m < 0.2 && dist(pc, po) > 100,
      `${NAMES[ci]}: root ${v1(pl.pos)} ${f1(pl.yaw)}°, pelvis ${v1(pc)}; every joint within ${f1(d.m)} cm (${d.at}) of ${NAMES[si]}'s idle turned by 180°; `
      + `${NAMES[1 - ci]} unchanged (${f1(keep.m)} cm), pelvis ${v1(po)}; pelvises ${f1(dist(pc, po))} cm apart`);
    return got;
  };
  await section('a clip of one wrestler loaded onto the other wrestler', async () => {
    const startJ = bP;
    // (1) B's file without _B, from the folder with A selected (restored editor data)
    let r = await p.call(async () => {
      const t = window.__ql, e = window.__editor;
      t.clear(); await MotionEditorClipList.list(await t.dir('rule2'));
      await e.api.setProject(t.pair.NEUTRAL);
      const h0 = t.steps(), toasts = await t.quickLoad(t.entry('S_NEUTRAL_idle.fbx'), 'play', 0);
      return { toasts, steps: t.steps() - h0, last: e.api.fbxRoundTrip().lastImport };
    });
    await turned('a file of B without _B in its name, Quick Loaded from the folder with A selected: A plays it in its own place (turned by 180°)', 0, 1, 0.5, { start: startJ });
    ok('… the import says so; one undo step and the message of Quick Load as before', r.steps === 1 && r.last.turned === 'B' && r.toasts.some(x => /S_NEUTRAL_idle\.fbx: editor data restored for Wrestler A .*made for Wrestler B, so it is turned into the place of Wrestler A\./.test(x))
      && /^info: Quick-loaded “S_NEUTRAL” \(1\.4 s\)$/.test(r.toasts[r.toasts.length - 1]), r.toasts.join(' | '));
    await p.eval('window.__goto(0)'); await sleep(800);
    await p.screenshot(path.join(OUT, 'quickload_turned_B_file_on_A.png'));

    // (2) A's file without _A, imported with B selected
    r = await p.call(async () => {
      const t = window.__ql, e = window.__editor;
      await e.api.setProject(t.pair.NEUTRAL);
      const [entry] = await t.importFiles('rule2', ['S_NEUTRAL_other.fbx'], 1);
      await t.quickLoad(entry, 'button', 1);
      return { held: entry.chars.map((c, i) => (c ? i : -1)).filter(i => i >= 0), at: entry.restored && entry.restored.at };
    });
    await turned('a file of A without _A in its name, imported and Quick Loaded with B selected: B plays it in its own place', 1, 0, 0.5, { start: startJ });

    // (3) B's file whose curves changed after the export: fitted, placed by its editor data, turned into A's place
    r = await p.call(async () => {
      const t = window.__ql, e = window.__editor;
      await e.api.setProject(t.pair.NEUTRAL);
      const toasts = await t.quickLoad(t.entry('S_NEUTRAL_edited.fbx'), 'play', 0);
      return { toasts, last: e.api.fbxRoundTrip().lastImport };
    });
    await turned('a fitted file of B (curves changed after the export) Quick Loaded with A selected: turned into A\'s place', 0, 1, 3, { start: startJ });
    ok('… the fit says so', r.last.mode === 'fitted' && r.last.turned === 'B' && r.toasts.some(x => /the file was made for Wrestler B, so the fitted clip is turned into the place of Wrestler A/.test(x)), r.toasts.join(' | '));

    // (4) an entry imported by an earlier version: B's editor data read for A, not turned; Quick Load and Insert turn a copy
    r = await p.call(async () => {
      const t = window.__ql, e = window.__editor, X = EXT12.fbxRoundTrip;
      await e.api.setProject(t.pair.NEUTRAL);
      const doc = X.readBlock(await (await t.file('rule2', 'S_NEUTRAL_idle.fbx')).text()).doc;
      const c = X.restoreClip(doc, 'S_NEUTRAL_B.fbx', 1);
      c.chars = [c.chars[1], null];
      for (const x of [...c.tracks, ...c.contacts, ...c.drivers.groups]) x.char = 0;
      delete c.restored.at;
      c.name = 'S_NEUTRAL (earlier import)';
      e.io.clips.library.folder.push(c); MotionEditor.internals.Ze('clips');
      const before = JSON.stringify(c);
      await t.quickLoad(c, 'play', 1);
      return { same: JSON.stringify(c) === before, stored: c.chars[0].base['root.pos'] };
    });
    await turned('an entry imported by an earlier version (B\'s data read for A, not turned) is turned when it is Quick Loaded', 0, 1, 0.5, { start: startJ });
    ok('… on a copy: the entry of the list is left as it is', r.same && dist(r.stored, [0, 0, 70]) < 0.01, `entry root.pos ${v1(r.stored)}`);
    r = await p.call(async () => {
      const t = window.__ql, e = window.__editor, c = e.io.clips.library.folder.find(x => x.name === 'S_NEUTRAL (earlier import)');
      await e.api.setProject(t.pair.NEUTRAL);
      window.__goto(0);
      const n = t.toasts.length;
      t.rowOf(c).click();
      [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Insert').click();
      for (let i = 0; i < 100 && !t.toasts.slice(n).some(x => /Inserted/.test(x)); i++) await new Promise(res => setTimeout(res, 50));
      return { places: t.places(), toasts: t.toasts.slice(n) };
    });
    ok('… and when it is inserted at frame 0', dist(r.places[0].pos, [0, 0, -70]) < 0.05 && near0(r.places[0].yaw) < 0.05 && r.toasts.some(x => /Inserted “S_NEUTRAL \(earlier import\)” at frame 0/.test(x)),
      `A root ${v1(r.places[0].pos)} ${f1(r.places[0].yaw)}°; ${r.toasts.join(' | ')}`);

    // (5) a file without editor data keeps the place of the receiving wrestler (A moved to z -62 first)
    r = await p.call(async () => {
      const t = window.__ql, e = window.__editor, proj = JSON.parse(JSON.stringify(t.pair.NEUTRAL)), a = proj.chars[0];
      a.base['root.pos'] = [0, 0, -62];
      if (a.channels['root.pos']) for (const k of a.channels['root.pos'].keys) k.v = [k.v[0], k.v[1], -62];
      await e.api.setProject(proj);
      const toasts = await t.quickLoad(t.entry('S_NEUTRAL_plain.fbx'), 'play', 0);
      return { places: t.places(), toasts, last: e.api.fbxRoundTrip().lastImport };
    });
    ok('a file without editor data and without _A / _B is read for the selected wrestler and keeps its place (A at z -62)',
      dist(r.places[0].pos, [0, 0, -62]) < 0.05 && near0(r.places[0].yaw) < 0.05 && r.last.mode === 'fitted' && !r.last.turned,
      `A root ${v1(r.places[0].pos)} ${f1(r.places[0].yaw)}°; ${r.toasts.filter(x => /own space|turned/.test(x)).join(' | ')}`);
  });

  // ---- the rig scale of a project file: read at the scale of the model it names (editor/ext/cliplist.js modelsOf,
  // sourceScale; editor-src/patches/16-cliplist.mjs). The project S_NEUTRAL.motion.json names SK_Male.fbx for both.
  await section('the rig scale of a project file', async () => {
    const k = await p.eval('window.__editor.api.rigInfo(0).scale');
    // Quick Load (or `how`: insert at frame 0, open copy) of S_NEUTRAL.motion.json changed by `edit` (a function body
    // on o), from a file named `name`; the places on frame 0, the joints and what the reader kept.
    const load = (edit, how = 'quick', name = 'S_NEUTRAL.motion.json') => p.call(async (edit, how, name, frames) => {
      const t = window.__ql, e = window.__editor, o = JSON.parse(await (await t.file('NEUTRAL_60', 'S_NEUTRAL.motion.json')).text());
      new Function('o', edit)(o);
      await e.api.setProject(t.pair.TOP);
      window.__goto && window.__goto(0); e.app.frame = 0;
      const n = t.toasts.length, clips = await e.io.clipIo.clipsFromFile(new File([JSON.stringify(o)], name), 0);
      if (how === 'insert') e.io.clips.insertClip(clips[0]); else e.io.clips.quickLoad(clips[0], { asCopy: how === 'copy' });
      return { places: t.places(), joints: t.joints(frames), models: clips[0].models || null, scale: clips[0].scale, errors: t.toasts.slice(n).filter(x => /^(error|warn)/.test(x)) };
    }, edit, how, name, FRAMES);
    const at = (r, za, zb) => Math.abs(r.places[0].pos[2] - za) < 0.006 && Math.abs(r.places[1].pos[2] - zb) < 0.006 && Math.abs(r.places[0].pos[0]) < 0.006 && Math.abs(r.places[1].pos[0]) < 0.006;
    const where = r => `A z ${r.places[0].pos[2]}, B z ${r.places[1].pos[2]}; models ${JSON.stringify(r.models)}, scale ${r.scale}${r.errors.length ? '; ' + r.errors.join(' | ') : ''}`;
    const z = s => +(70 * s).toFixed(2);

    let r = await load('');
    const open = await p.call(async frames => {
      const t = window.__ql, e = window.__editor, o = JSON.parse(await (await t.file('NEUTRAL_60', 'S_NEUTRAL.motion.json')).text());
      await e.api.setProject(o);
      return t.joints(frames);
    }, FRAMES);
    const dO = Math.max(poseDiff(r.joints, open, 0).m, poseDiff(r.joints, open, 1).m);
    ok(`a project of SK_Male Quick Loaded onto SK_Male (scale ${k.toFixed(4)}): its distances are kept (A at z -70, B at z 70), every joint as Open shows the file (within 0.001 cm); the reader keeps the models`,
      at(r, -70, 70) && dO < 0.001 && JSON.stringify(r.models) === '["SK_Male.fbx","SK_Male.fbx"]' && !r.errors.length, `${where(r)}; joints off Open by ${dO.toFixed(4)} cm`);
    r = await load('', 'insert');
    ok('… the same when it is inserted at frame 0 (Insert)', at(r, -70, 70), where(r));
    r = await load('', 'copy');
    ok('… and opened as a copy (Open Copy)', at(r, -70, 70), where(r));
    r = await load('delete o.app;', 'quick', 'S_NEUTRAL_clip.json');
    ok('… and as a clip JSON (the project without "app", as a drop reads it)', at(r, -70, 70) && JSON.stringify(r.models) === '["SK_Male.fbx","SK_Male.fbx"]', where(r));
    r = await load('for (const c of o.chars) c.model = "builtin";');
    ok(`a project made on the mannequin ("builtin") is converted from scale 1 as before: A at z ${-z(k)}, B at z ${z(k)}`, at(r, -z(k), z(k)) && JSON.stringify(r.models) === '["builtin","builtin"]', where(r));
    r = await load('o.chars[1].model = "builtin";');
    ok(`each wrestler at the scale of its own model: A (SK_Male) at z -70, B (mannequin) at z ${z(k)}`, at(r, -70, z(k)), where(r));
    r = await load('o.scale = 1;');
    ok(`a file that states its scale keeps it (scale 1: A at z ${-z(k)}; no models kept)`, at(r, -z(k), z(k)) && r.models === null && r.scale === 1, where(r));
    r = await load(`o.scale = ${2 * k};`);
    ok('… (twice the rig scale: A at z -35)', at(r, -35, 35), where(r));
    r = await load('for (const c of o.chars) c.model = { asset: "SK_Unknown.fbx" };');
    ok(`a model never loaded in this browser is read at scale 1, as before (A at z ${-z(k)}), without a message`, at(r, -z(k), z(k)) && !r.errors.length, where(r));

    // A model that is not loaded now but was loaded before in this browser: its scale was remembered then.
    const female = pathToFileURL(path.join(ANIM, 'Characters', 'SK_Female.fbx')).href, male = pathToFileURL(path.join(ANIM, 'Characters', 'SK_Male.fbx')).href;
    const kF = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(female)}).then(r => r.scale)`);
    const kM = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(male)}).then(r => r.scale)`);
    const stored = await p.eval('JSON.parse(localStorage.getItem("motion-editor.rigscales.v1") || "{}")');
    ok('the scale of every rig loaded is remembered in this browser (localStorage motion-editor.rigscales.v1)',
      Math.abs(stored['SK_Female.fbx'] - kF) < 1e-12 && Math.abs(stored['SK_Male.fbx'] - kM) < 1e-12 && Math.abs(kM - k) < 1e-12 && Math.abs(kF - kM) > 0.01, JSON.stringify(stored));
    r = await load('for (const c of o.chars) c.model = { asset: "SK_Female.fbx" };');
    ok(`a project of SK_Female Quick Loaded onto SK_Male (SK_Female loaded before): converted by ${(kM / kF).toFixed(4)} (A at z ${-z(kM / kF)})`,
      at(r, -z(kM / kF), z(kM / kF)) && JSON.stringify(r.models) === '["SK_Female.fbx","SK_Female.fbx"]', where(r));
  });
  if (shot) console.log(`screenshot ${shot}`);
} catch (e) {
  failed++;
  console.log('FAIL run stopped: ' + (e.stack || e));
} finally {
  await b.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
