// Headless checks of drag and drop of animation files onto the editor (editor/ext/dropload.js,
// editor-src/patches/27-dropload.mjs):
//   node tools/tests/checks_dropload.mjs
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9469)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work); the screenshots go
//                    to <MOTION_WORK>/dropload
// The checks use the game idles of the library on Characters/SK_Male.fbx (Branch/Game originals/Position idles/<NEUTRAL,
// TOP>/Male: S_<P>_A.fbx, S_<P>_B.fbx, S_<P>.motion.json and the Unreal files in "original 30 fps"), as
// tools/tests/checks_quickload.mjs does.
//   - A real drag through Chrome (DevTools Input.dispatchDragEvent with the files on disk): the outline while the files
//     are over the window; the drop of a pair S_X_A.fbx + S_X_B.fbx loads both wrestlers as in the pair project, as ONE
//     undo step; the files join the clip list (stored for the next reload) and the last one is selected.
//   - Drops at points all over the window (top bar, panels, viewport, chain drawer, timeline, status bar).
//   - The fitted 30 fps pair takes the name of the pair; a project file (.motion.json) opens as Open opens it, alone or
//     with other files (only listed), and joins the list as a project entry whose Quick Load opens it; a clip JSON is
//     Quick Loaded; a second file for a
//     wrestler is only listed; other files are refused; a JSON that is not a clip and an FBX without animation (a
//     character) give their messages and change nothing; drags without files are left alone; a drop while another
//     drop is opened is refused; the Import button still opens the file picker.
// Prints one PASS or FAIL line per check.
import { Browser, WORK, ANIM, sleep } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const PORT = +(process.env.MOTION_PORT || 9469);
const OUT = path.join(WORK, 'dropload');
const IDLES = path.join(ANIM, 'Branch', 'Game originals', 'Position idles');
const FRAMES = [0, 43, 86];

fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
async function section(name, fn) {
  try { await fn(); } catch (err) { failed++; console.log(`FAIL ${name}: the section stopped  ${String(err.message || err).split('\n')[0]}`); if (process.env.MOTION_STACK) console.log(err.stack); }
}
const f1 = x => (Number.isFinite(x) ? x.toFixed(1) : String(x));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// Largest distance of any joint of wrestler `ci` of `got` from the same wrestler of `want`, over the frames (Infinity
// when fewer than 20 joints per frame were compared).
function poseDiff(got, want, ci) {
  let m = 0, n = 0;
  got.forEach((fr, k) => {
    for (const [name, v] of Object.entries(fr[ci])) {
      const w = want[k][ci][name];
      if (!w) continue;
      n++; m = Math.max(m, dist(v, w));
    }
  });
  return n < 20 * got.length ? Infinity : m;
}

// ---- in the page --------------------------------------------------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, core = MotionEditor.internals, L = () => e.io.clips.library;
  const t = window.__dl = { toasts: [], files: {}, pair: {}, start: {} };
  e.io.store.on('toast', (msg, kind) => t.toasts.push(`${kind || 'info'}: ${msg}`));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  t.add = (name, b64) => { t.files[name] = new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], name); };
  t.clear = () => { L().folder = []; core.Ze('clips'); };
  t.steps = () => e.api.history().index;
  t.chars = () => JSON.stringify(T.project.chars);
  t.joints = frames => frames.map(f => e.api.probe(Math.min(f, T.project.length)).chars.map(c => c.joints));
  t.overlay = () => { const o = document.querySelector('.me-drop'); return o && o.classList.contains('on') ? o.querySelector('.me-drop-title').textContent : ''; };
  t.selected = () => { const r = document.querySelector('.cliplist .clip.sel .clip-name'); return r ? r.textContent : null; };
  t.subtab = () => { const b = document.querySelector('.subtabs button.on'); return b ? b.textContent : null; };
  t.held = x => x.chars.map((c, i) => (c ? 'AB'[i] : '')).join('');
  t.list = () => L().folder.map(x => `${x.name}:${t.held(x)}`);
  t.describe = el => { if (!el) return 'nothing'; const c = el.closest('[class]'); return `${el.tagName.toLowerCase()}${c && c.className && typeof c.className === 'string' ? '.' + c.className.trim().split(/\s+/)[0] : ''}`; };
  // A drag of the files `names` (or of text when names is null) over the element at (x, y), then a drop on it, as the
  // events of the browser: { target, enter, over, overlay, drop } with the defaultPrevented of each event.
  t.dragDrop = (x, y, names, { drop = true } = {}) => {
    const target = document.elementFromPoint(x, y) || document.body, dt = new DataTransfer();
    if (names) for (const n of names) dt.items.add(t.files[n] || new File(['x'], n));
    else dt.setData('text/plain', 'not a file');
    const fire = type => { const ev = new DragEvent(type, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, dataTransfer: dt }); target.dispatchEvent(ev); return ev.defaultPrevented; };
    const out = { target: t.describe(target), enter: fire('dragenter'), over: fire('dragover') };
    out.overlay = t.overlay();
    if (drop) out.drop = fire('drop');
    return out;
  };
  // Waits until the drop in progress is opened; returns the messages it gave.
  t.settle = async n => {
    const t0 = Date.now();
    await wait(30);
    while (MotionEditorDrop.busy) { if (Date.now() - t0 > 180000) throw new Error('the drop was not opened'); await wait(50); }
    await wait(30);
    return t.toasts.slice(n);
  };
  t.storedFull = async () => new Promise(res => {
    const r = indexedDB.open('motion-editor.cliplist', 1);
    r.onsuccess = () => { const g = r.result.transaction('kv').objectStore('kv').get('imported'); g.onsuccess = () => res(g.result || []); g.onerror = () => res(null); };
    r.onerror = () => res(null);
  });
  t.stored = async () => new Promise(res => {
    const r = indexedDB.open('motion-editor.cliplist', 1);
    r.onsuccess = () => { const g = r.result.transaction('kv').objectStore('kv').get('imported'); g.onsuccess = () => res((g.result || []).map(x => x.name)); g.onerror = () => res(null); };
    r.onerror = () => res(null);
  });
}

const b = await Browser.launch({ port: PORT });
let p = null;
try {
  fs.mkdirSync(OUT, { recursive: true });
  p = await b.newPage();
  await p.waitFor('window.__editor && window.__editor.api && window.MotionEditorDrop && window.MotionEditor.animationsPanel && window.MotionEditorClipList && window.MotionEditorClipList.ready && document.querySelector(".cliplist")');
  await p.eval('window.MotionEditorClipList.ready');
  await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(pathToFileURL(path.join(ANIM, 'Characters', 'SK_Male.fbx')).href)})`);
  await p.call(installHelpers);
  const add = async (name, file) => p.call((n, b64) => window.__dl.add(n, b64), name, fs.readFileSync(file).toString('base64'));
  for (const P of ['NEUTRAL', 'TOP']) {
    const dir = path.join(IDLES, P, 'Male');
    for (const w of ['A', 'B']) { await add(`S_${P}_${w}.fbx`, path.join(dir, `S_${P}_${w}.fbx`)); await add(`30/S_${P}_${w}.fbx`, path.join(dir, 'original 30 fps', `S_${P}_${w}.fbx`)); }
    await add(`S_${P}.motion.json`, path.join(dir, `S_${P}.motion.json`));
  }
  await add('S_NEUTRAL.notifies.json', path.join(IDLES, 'NEUTRAL', 'Male', 'S_NEUTRAL.notifies.json'));
  await add('SK_Female.fbx', path.join(ANIM, 'Characters', 'SK_Female.fbx'));
  // the 30 fps files under their own names (the File objects keep the name they were made with)
  await p.eval(`(()=>{const t=window.__dl;for(const k of Object.keys(t.files))if(k.startsWith('30/'))t.files[k]=new File([t.files[k]],k.slice(3))})()`);

  // ---- references: the pair projects on SK_Male (as checks_quickload), and the plain Quick Load of each .motion.json
  const base = {}, asis = {};
  for (const P of ['NEUTRAL', 'TOP']) {
    [base[P], asis[P]] = await p.call(async (P, frames) => {
      const t = window.__dl, e = window.__editor, out = [];
      const text = await t.files[`S_${P}.motion.json`].text();
      for (const scale of [e.api.rigInfo(0).scale, null]) {
        const o = JSON.parse(text);
        if (scale) o.scale = scale;
        const clips = await e.io.clipIo.clipsFromFile(new File([JSON.stringify(o)], `S_${P}.motion.json`), 0);
        e.io.clips.quickLoad(clips[0]);
        if (scale) t.pair[P] = e.api.project();
        out.push(t.joints(frames));
      }
      return out;
    }, P, FRAMES);
  }
  // every case starts on the pair project of the other idle: both wrestlers in their places, in another pose
  await p.eval(`(()=>{const t=window.__dl;t.start.NEUTRAL=t.pair.TOP;t.start.TOP=t.pair.NEUTRAL})()`);
  const begin = (P, sel) => p.call(async (P, sel) => {
    const t = window.__dl, e = window.__editor;
    await e.api.setProject(t.start[P]); t.clear(); e.app.sel.ci = sel;
    t.before = t.chars();
    return { h0: t.steps(), n: t.toasts.length };
  }, P, sel);
  const joints = () => p.call(frames => window.__dl.joints(frames), FRAMES);
  const startJoints = { NEUTRAL: base.TOP, TOP: base.NEUTRAL };

  // ---- 1. a real drag of two files through Chrome
  await section('a real drag of S_NEUTRAL_A.fbx and S_NEUTRAL_B.fbx', async () => {
    const s = await begin('NEUTRAL', 1);
    await p.eval(`(()=>{const b=[...document.querySelectorAll('.subtabs button')].find(x=>x.textContent==='Poses');b&&b.click()})()`);
    const files = ['A', 'B'].map(w => path.join(IDLES, 'NEUTRAL', 'Male', `S_NEUTRAL_${w}.fbx`));
    const data = { items: [], files, dragOperationsMask: 1 };
    await p.send('Input.dispatchDragEvent', { type: 'dragEnter', x: 800, y: 300, data });
    await p.send('Input.dispatchDragEvent', { type: 'dragOver', x: 820, y: 320, data });
    await sleep(150);
    const over = await p.eval('window.__dl.overlay()');
    await p.screenshot(path.join(OUT, 'drop_outline.png'));
    ok('dragging files over the window shows the outline “Drop to Quick Load”', over === 'Drop to Quick Load', `outline: ${JSON.stringify(over)}`);
    await p.send('Input.dispatchDragEvent', { type: 'drop', x: 900, y: 850, data });
    const r = await p.call(async (n) => {
      const t = window.__dl, out = {};
      out.toasts = await t.settle(n);
      out.h = t.steps(); out.after = t.chars(); out.name = window.__editor.app.project.name;
      out.list = t.list(); out.selected = t.selected(); out.subtab = t.subtab(); out.overlay = t.overlay();
      return out;
    }, s.n);
    const got = await joints();
    const dA = poseDiff(got, base.NEUTRAL, 0), dB = poseDiff(got, base.NEUTRAL, 1);
    ok('the drop of the pair loads both wrestlers as in the pair project (B selected)', dA < 0.5 && dB < 0.5, `every joint within A ${f1(dA)} cm, B ${f1(dB)} cm`);
    const last = r.toasts.filter(x => /Quick-loaded/.test(x)).pop() || '';
    ok('… as one undo step, with the message of Quick Load and the files named per wrestler',
      r.h === s.h0 + 1 && /^info: Quick-loaded “S_NEUTRAL” \(1\.4 s\)$/.test(last) && r.toasts.some(x => /Loaded S_NEUTRAL_A\.fbx on Wrestler A, S_NEUTRAL_B\.fbx on Wrestler B as one undo step\./.test(x)) && !r.toasts.some(x => /^(error|warn):/.test(x)),
      `history ${s.h0} -> ${r.h}; ${r.toasts.join(' | ')}`);
    const undo = await p.eval('(()=>{const t=window.__dl,e=window.__editor;e.api.undo();const back=t.chars()===t.before;e.api.redo();return back})()');
    const redo = await p.eval('window.__dl.chars()') === r.after;
    ok('… one undo gives back the timeline before the drop, one redo the dropped one', undo && redo, `undo ${undo}, redo ${redo}`);
    ok('… the files join the Animations list (A’s file holds A, B’s file holds B), the last one is selected and the Animations list is shown',
      r.list.join() === 'S_NEUTRAL:A,S_NEUTRAL:B' && r.selected === 'S_NEUTRAL' && r.subtab === 'Animations' && r.overlay === '',
      `list ${r.list.join(', ')}; selected ${r.selected}; sub-tab ${r.subtab}; outline ${JSON.stringify(r.overlay)}; timeline “${r.name}”`);
    let stored = null;
    for (let k = 0; k < 50 && !(stored && stored.length === 2); k++) { await sleep(100); stored = await p.eval('window.__dl.stored()'); }
    ok('… and are kept for the next reload (IndexedDB motion-editor.cliplist)', stored && stored.length === 2, JSON.stringify(stored));
  });

  // ---- 2. anywhere on the editor
  await section('drops all over the window', async () => {
    const points = [['top bar', 1000, 22], ['scene tree', 130, 200], ['Animations list', 130, 470], ['viewport', 800, 250], ['chain drawer', 600, 650],
      ['timeline', 900, 850], ['right panel', 1480, 560], ['status bar', 900, 988]];
    const rows = [];
    let all = true;
    for (const [where, x, y] of points) {
      const s = await begin('TOP', 0);
      const r = await p.call(async (x, y, n) => {
        const t = window.__dl, ev = t.dragDrop(x, y, ['S_TOP_B.fbx']);
        const toasts = await t.settle(n);
        return { ...ev, toasts, h: t.steps(), after: t.overlay() };
      }, x, y, s.n);
      const good = r.enter && r.over && r.drop && r.overlay === 'Drop to Quick Load' && r.after === '' && r.h === s.h0 + 1 && r.toasts.some(x => /^info: Quick-loaded “S_TOP” \(/.test(x));
      all = all && good;
      rows.push(`${where} (${r.target}): ${good ? 'loaded' : `NOT loaded [enter ${r.enter}, over ${r.over}, drop ${r.drop}, outline ${JSON.stringify(r.overlay)}, history +${r.h - s.h0}, ${r.toasts.join(' | ')}]`}`);
    }
    ok('a file dropped on any part of the editor is Quick Loaded (the browser is told the drop is accepted on every element)', all, rows.join('; '));
    const got = await joints();
    const dB = poseDiff(got, base.TOP, 1), keepA = poseDiff(got, startJoints.TOP, 0);
    ok('S_TOP_B.fbx dropped with A selected goes to B (the wrestler of its name); A is unchanged', dB < 0.5 && keepA < 0.05, `B within ${f1(dB)} cm of the TOP pair, A ${f1(keepA)} cm from the start`);
  });

  // ---- 3. the fitted 30 fps pair, a .motion.json
  await section('the 30 fps Unreal pair and a .motion.json', async () => {
    let s = await begin('NEUTRAL', 0);
    let r = await p.call(async n => { const t = window.__dl; t.dragDrop(700, 300, ['30/S_NEUTRAL_B.fbx', '30/S_NEUTRAL_A.fbx']); const toasts = await t.settle(n); return { toasts, h: t.steps(), name: window.__editor.app.project.name, list: t.list() }; }, s.n);
    let got = await joints();
    let dA = poseDiff(got, base.NEUTRAL, 0), dB = poseDiff(got, base.NEUTRAL, 1);
    ok('the original 30 fps pair (fitted) loads both wrestlers as in the pair project, as one undo step, and the timeline takes the name of the pair',
      dA < 3 && dB < 3 && r.h === s.h0 + 1 && r.name === 'S_NEUTRAL' && r.list.join() === 'S_NEUTRAL_B:B,S_NEUTRAL_A:A',
      `A ${f1(dA)} cm, B ${f1(dB)} cm; history +${r.h - s.h0}; timeline “${r.name}”; list ${r.list.join(', ')}`);
    // a project file (as Save writes it) opens as Open opens it: its frame rate, length and values, unscaled, on the
    // characters it names; the timeline before the drop runs at 30 fps, the file at 60
    s = await begin('TOP', 1);
    r = await p.call(async n => {
      const t = window.__dl, e = window.__editor, before = e.api.project();
      before.fps = 30; before.length = 43;
      await e.api.setProject(before); t.before = t.chars();
      const h0 = t.steps(), models = new Promise(res => { e.io.store.on('models', res); setTimeout(res, 8000); });
      t.dragDrop(700, 300, ['S_TOP.motion.json']);
      const toasts = await t.settle(n);
      await models; await new Promise(res => setTimeout(res, 300));
      const file = JSON.parse(await t.files['S_TOP.motion.json'].text()), P = e.app.project;
      const same = P.chars.every((c, i) => JSON.stringify(c.channels) === JSON.stringify(file.chars[i].channels) && JSON.stringify(c.base) === JSON.stringify(file.chars[i].base));
      const row = document.querySelector('.cliplist .clip.sel');
      const out = { toasts, h: t.steps() - h0, list: t.list(), fps: P.fps, length: P.length, name: P.name, same, models: P.chars.map(c => c.model && c.model.asset).join(),
        tag: row && row.querySelector('.tag').textContent, selected: t.selected() };
      out.rootA = MotionEditor.internals.an(P.chars[0], 'root.pos', 0);
      e.api.undo(); out.undo = t.chars() === t.before && e.app.project.fps === 30; e.api.redo();
      return out;
    }, s.n);
    got = await joints();
    dA = poseDiff(got, base.TOP, 0); dB = poseDiff(got, base.TOP, 1);
    ok('a dropped project file (S_TOP.motion.json) opens as Open opens it: the frame rate, length and keys unchanged, on SK_Male, unscaled (A at z -70), as one undo step',
      r.fps === 60 && r.length === 86 && r.same && r.models === 'SK_Male.fbx,SK_Male.fbx' && Math.abs(r.rootA[2] + 70) < 1e-6 && dA < 0.05 && dB < 0.05
        && r.h === 1 && r.undo && r.toasts.some(x => /^info: Opened “S_TOP”$/.test(x)) && !r.toasts.some(x => /Quick-loaded/.test(x)),
      `fps ${r.fps}, length ${r.length}, keys as in the file ${r.same}, models ${r.models}, A root ${JSON.stringify(r.rootA)}; every joint within A ${f1(dA)} cm, B ${f1(dB)} cm of the pair; history +${r.h}, undo to the 30 fps timeline ${r.undo}; ${r.toasts.join(' | ')}`);
    ok('… and joins the Animations list as a selected entry tagged “project”, kept for the next reload',
      r.list.join() === 'S_TOP:AB' && r.tag === 'project' && r.selected === 'S_TOP', `list ${r.list.join(', ')}; tag ${r.tag}; selected ${r.selected}`);
    let stored = null;
    for (let k = 0; k < 50 && !(stored && stored.some(x => x.project)); k++) { await sleep(100); stored = await p.eval('window.__dl.storedFull()'); }
    ok('… the stored entry holds the project', !!stored && stored.length === 1 && stored[0].project && stored[0].project.fps === 60, JSON.stringify((stored || []).map(x => ({ name: x.name, project: !!x.project }))));
    // Quick Load of the project entry (play button of its row) opens the project again, over a 30 fps timeline
    r = await p.call(async () => {
      const t = window.__dl, e = window.__editor, before = e.api.project();
      before.fps = 30; before.length = 43;
      await e.api.setProject(before);
      const n = t.toasts.length, h0 = t.steps(), row = document.querySelector('.cliplist .clip.sel');
      row.querySelector('.clip-play').click();
      for (let k = 0; k < 100 && !t.toasts.slice(n).some(x => /Opened|Quick-loaded|error/.test(x)); k++) await new Promise(res => setTimeout(res, 50));
      const P = e.app.project;
      return { toasts: t.toasts.slice(n), h: t.steps() - h0, fps: P.fps, length: P.length, name: P.name };
    });
    ok('Quick Load of the project entry opens the project again (frame rate, length), as one undo step',
      r.fps === 60 && r.length === 86 && r.name === 'S_TOP' && r.h === 1 && r.toasts.some(x => /^info: Opened “S_TOP”$/.test(x)) && !r.toasts.some(x => /Quick-loaded/.test(x)),
      `fps ${r.fps}, length ${r.length}, “${r.name}”; history +${r.h}; ${r.toasts.join(' | ')}`);
    // a project file with other files: the project opens, the other files are only listed
    s = await begin('NEUTRAL', 0);
    r = await p.call(async n => { const t = window.__dl; t.dragDrop(700, 300, ['S_NEUTRAL_B.fbx', 'S_TOP.motion.json']); const toasts = await t.settle(n); return { toasts, h: t.steps(), list: t.list(), name: window.__editor.app.project.name }; }, s.n);
    ok('a project file dropped with other files opens the project; the other files are only listed',
      r.name === 'S_TOP' && r.h === s.h0 + 1 && r.list.join() === 'S_TOP:AB,S_NEUTRAL:B' && r.toasts.some(x => /^info: Added to the Animations list without loading: “S_NEUTRAL_B\.fbx” \(the dropped project “S_TOP\.motion\.json” replaces the whole timeline\)\.$/.test(x)),
      `timeline “${r.name}”; history +${r.h - s.h0}; list ${r.list.join(', ')}; ${r.toasts.join(' | ')}`);
    // a clip JSON (chars and length, no "app") is Quick Loaded as before
    s = await begin('TOP', 1);
    r = await p.call(async n => {
      const t = window.__dl, o = JSON.parse(await t.files['S_TOP.motion.json'].text());
      delete o.app; t.files['S_TOP_clip.json'] = new File([JSON.stringify(o)], 'S_TOP_clip.json');
      t.dragDrop(700, 300, ['S_TOP_clip.json']);
      const toasts = await t.settle(n);
      return { toasts, h: t.steps(), list: t.list() };
    }, s.n);
    got = await joints();
    dA = poseDiff(got, asis.TOP, 0); dB = poseDiff(got, asis.TOP, 1);
    ok('a dropped clip JSON (no "app": a clip, not a project) is Quick Loaded for both wrestlers, as one undo step, and listed',
      dA < 0.2 && dB < 0.2 && r.h === s.h0 + 1 && r.list.join() === 'S_TOP:AB' && r.toasts.some(x => /^info: Quick-loaded “S_TOP” \(1\.4 s\)$/.test(x)),
      `A ${f1(dA)} cm, B ${f1(dB)} cm; history +${r.h - s.h0}; ${r.toasts.join(' | ')}`);
  });

  // ---- 4. a mixed drop
  await section('a drop of several kinds of files', async () => {
    const s = await begin('NEUTRAL', 1);
    const r = await p.call(async n => {
      const t = window.__dl;
      t.dragDrop(400, 400, ['S_NEUTRAL_A.fbx', 'S_TOP_A.fbx', 'notes.txt', 'S_NEUTRAL.notifies.json']);
      const toasts = await t.settle(n);
      return { toasts, h: t.steps(), list: t.list(), selected: t.selected() };
    }, s.n);
    const got = await joints();
    const dA = poseDiff(got, base.NEUTRAL, 0), keepB = poseDiff(got, startJoints.NEUTRAL, 1);
    ok('the first file for A is Quick Loaded (one undo step); B keeps its animation', dA < 0.5 && keepB < 0.05 && r.h === s.h0 + 1, `A ${f1(dA)} cm, B ${f1(keepB)} cm from the start; history +${r.h - s.h0}`);
    ok('the second file for A is only listed, the text file is refused, the notify sidecar is reported',
      r.list.join() === 'S_NEUTRAL:A,S_TOP:A' && r.selected === 'S_NEUTRAL'
        && r.toasts.some(x => /^warn: Not opened: “notes\.txt”\. Drop FBX, GLB, glTF or Motion Editor JSON files\.$/.test(x))
        && r.toasts.some(x => /^error: S_NEUTRAL\.notifies\.json: This JSON file is not a Motion Editor project or clip\.$/.test(x))
        && r.toasts.some(x => /^info: Added to the Animations list without loading: “S_TOP_A\.fbx”/.test(x)),
      `list ${r.list.join(', ')}; selected ${r.selected}; ${r.toasts.join(' | ')}`);
  });

  // ---- 5. what a drop does not open
  await section('files a drop does not open', async () => {
    let s = await begin('NEUTRAL', 0);
    let r = await p.call(async n => { const t = window.__dl; t.dragDrop(800, 300, ['SK_Female.fbx']); const toasts = await t.settle(n); return { toasts, h: t.steps(), same: t.chars() === t.before, list: t.list() }; }, s.n);
    ok('an FBX without animation (a character) points to Rig > Import character… and changes nothing',
      r.same && r.h === s.h0 && !r.list.length && r.toasts.some(x => /^warn: “SK_Female\.fbx” holds no animation, so it was not opened\. To use it as a wrestler's model, open the Rig tab and choose Import character…\.$/.test(x)),
      `history +${r.h - s.h0}; list ${r.list.length}; ${r.toasts.join(' | ')}`);
    s = await begin('NEUTRAL', 0);
    r = await p.call(async n => {
      const t = window.__dl, ev = t.dragDrop(800, 300, ['photo.png', 'notes.txt']);
      const toasts = await t.settle(n);
      return { ev, toasts, h: t.steps(), same: t.chars() === t.before, list: t.list(), overlay: t.overlay() };
    }, s.n);
    ok('other files are refused with a message (and the browser does not open them)',
      r.ev.drop && r.same && r.h === s.h0 && !r.list.length && r.overlay === '' && r.toasts.some(x => /^warn: Not opened: “photo\.png”, “notes\.txt”\./.test(x)),
      `drop accepted ${r.ev.drop}; ${r.toasts.join(' | ')}`);
    r = await p.call(() => {
      const t = window.__dl, n = t.toasts.length, h = t.steps(), ev = t.dragDrop(800, 300, null);
      return { ev, toasts: t.toasts.slice(n), same: t.chars() === t.before, h: t.steps() - h };
    });
    ok('a drag without files (text, the cards of the chain drawer) is left alone: no outline, no drop handling',
      !r.ev.enter && !r.ev.over && !r.ev.drop && r.ev.overlay === '' && r.same && r.h === 0 && !r.toasts.length, JSON.stringify(r.ev));
  });

  // ---- 6. the outline, a drop during a drop, the Import button
  await section('the outline, a second drop, the Import button', async () => {
    let r = await p.call(async () => {
      const t = window.__dl, out = {};
      const ev = t.dragDrop(800, 300, ['S_TOP_A.fbx'], { drop: false });
      out.on = ev.overlay;
      window.dispatchEvent(new DragEvent('dragleave', { bubbles: true, cancelable: true, clientX: 0, clientY: 0, relatedTarget: null, dataTransfer: (() => { const d = new DataTransfer(); d.items.add(t.files['S_TOP_A.fbx']); return d; })() }));
      out.afterLeave = t.overlay();
      // from one element to the next: the browser enters the next element before it leaves the last one
      const dt = new DataTransfer(); dt.items.add(t.files['S_TOP_A.fbx']);
      const a = document.elementFromPoint(800, 300), b = document.elementFromPoint(130, 470);
      const fire = (el, type) => el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: dt }));
      fire(a, 'dragenter'); fire(a, 'dragover'); fire(b, 'dragenter'); fire(a, 'dragleave'); fire(b, 'dragover');
      out.crossing = t.overlay();
      fire(b, 'dragleave');
      out.leftWindow = t.overlay();
      t.dragDrop(800, 300, ['S_TOP_A.fbx'], { drop: false });
      await new Promise(res => setTimeout(res, 700));
      out.afterIdle = t.overlay();
      return out;
    });
    ok('the outline stays while the files move from one element to the next, and goes when they leave the window or when no drag event came for a moment (Escape, a drop elsewhere)',
      r.on === 'Drop to Quick Load' && r.afterLeave === '' && r.crossing === 'Drop to Quick Load' && r.leftWindow === '' && r.afterIdle === '', JSON.stringify(r));
    const s = await begin('TOP', 0);
    r = await p.call(async n => {
      const t = window.__dl;
      t.dragDrop(800, 300, ['S_TOP_A.fbx']);
      const busyText = t.overlay();
      t.dragDrop(800, 300, ['S_TOP_B.fbx']);
      const toasts = await t.settle(n);
      return { busyText, toasts, h: t.steps(), list: t.list() };
    }, s.n);
    ok('while a drop is opened the outline says so, and a second drop is refused with a message',
      /^Opening “S_TOP_A\.fbx”…$/.test(r.busyText) && r.h === s.h0 + 1 && r.list.join() === 'S_TOP:A'
        && r.toasts.some(x => /^warn: The files dropped before are still being opened/.test(x)),
      `outline ${JSON.stringify(r.busyText)}; history +${r.h - s.h0}; list ${r.list.join(', ')}; ${r.toasts.join(' | ')}`);
    r = await p.call(async () => {
      const t = window.__dl, e = window.__editor, n = t.toasts.length, h = t.steps(), click = HTMLInputElement.prototype.click;
      t.clear();
      let picker = false;
      HTMLInputElement.prototype.click = function () {
        if (this.type !== 'file') return click.call(this);
        HTMLInputElement.prototype.click = click; picker = this.accept;
        const dt = new DataTransfer(); dt.items.add(t.files['S_NEUTRAL_B.fbx']);
        this.files = dt.files; this.dispatchEvent(new Event('change'));
      };
      const btn = [...document.querySelectorAll('button')].find(x => (x.title || '').startsWith('Import animations'));
      btn.click();
      for (let k = 0; k < 600 && !e.io.clips.library.folder.length; k++) await new Promise(res => setTimeout(res, 50));
      return { picker, title: btn.title, list: t.list(), h: t.steps() - h, toasts: t.toasts.slice(n) };
    });
    ok('the Import button still opens the file picker and only imports (no Quick Load); its tip mentions the drop',
      r.picker === '.fbx,.glb,.gltf,.json' && r.list.join() === 'S_NEUTRAL:B' && r.h === 0 && / dropped anywhere on the editor/.test(r.title),
      `picker ${r.picker}; list ${r.list.join(', ')}; history +${r.h}; ${r.toasts.join(' | ')}`);
  });

  const errs = p.console.filter(x => /^\[(error|exception)\]/.test(x) && !/This JSON file is not a Motion Editor|contains no animation/.test(x));
  ok('no errors in the console of the page', !errs.length, errs.slice(0, 3).join(' | '));
} catch (err) {
  failed++;
  console.log('FAIL the checks stopped: ' + (err && err.stack || err));
} finally {
  if (p) await p.close();
  await b.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
