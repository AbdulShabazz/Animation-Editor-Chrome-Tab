// Headless checks of the Motion Editor 1.2 foundation (editor/ext/core-1.2.js, editor/solver-ext.js):
//   node tools/tests/editor_checks_12.mjs
//
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9412)
//   MOTION_WORK      folder for the browser profile (default <repository>/_work)
//
// Prints one PASS or FAIL line per check; the exit code is 1 when a check fails or a section stops early.
// The checks run on Characters/SK_Male.fbx with the sample projects of tools/tests/fixtures.
import { Browser, WORK, ANIM } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const PORT = +(process.env.MOTION_PORT || 9412);
// FNV-1a hash of the baked pose buffer (every frame, both wrestlers) produced by Motion Editor 1.1
// (commit 0d02ed8) for these projects on SK_Male. A project without FK data and tracks must still give it.
const BASELINE = { T_KneeTap_R_S: 4208495819, T_ArmDrag_R_S: 556539924 };
// FNV-1a hash of the text JSON.stringify(issues) of the same bakes in Motion Editor 1.1 (every frame, UI thread).
const BASELINE_ISSUES = { T_KneeTap_R_S: 3253687867, T_ArmDrag_R_S: 2183099724 };
const CLIPBOARD = 'motion-editor.clipboard.v1';

const readProject = name => JSON.parse(fs.readFileSync(path.join(ANIM, 'tools', 'tests', 'fixtures', name + '.motion.json'), 'utf8'));
const fileUrl = (...parts) => pathToFileURL(path.join(ANIM, ...parts)).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
// A section that throws is reported as one failed check; the following sections still run.
async function section(name, fn) {
  try { await fn(); } catch (err) { failed++; console.log(`FAIL ${name}: the section stopped  ${err.message.split('\n')[0]}`); }
}
const fmt = (v, d = 4) => (typeof v === 'number' ? v.toFixed(d) : String(v));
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

// ---- helpers that run in the page (window.__t) -------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, core = MotionEditor.internals, X = EXT12, S = e.io.store;
  const t = window.__t = { e, T, core, X, S, api: e.api, toasts: [] };
  t.t = t;
  S.on('toast', (msg, kind) => t.toasts.push(`${kind || 'info'}: ${msg}`));
  t.hash = f => { const u = new Uint8Array(f.buffer, f.byteOffset, f.byteLength); let h = 2166136261; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
  t.hashText = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  t.dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  t.commit = () => S.commit('test');
  // Full solve of one frame on the UI thread: world position and rotation of every bone of every wrestler.
  t.solve = frame => {
    let out = null;
    core.Lo(T.solver.initMsg, () => {});
    core.Lo({ t: 'solve', id: -1, rev: T.solver.rev, frame, quality: 'full', overrides: null }, m => { out = m; });
    const chars = [];
    let o = 0;
    for (const R of T.rigs) {
      const pos = {}, quat = {};
      R.skel.names.forEach((n, i) => { pos[n] = Array.from(out.buf.subarray(o + i * 7, o + i * 7 + 3)); quat[n] = Array.from(out.buf.subarray(o + i * 7 + 3, o + i * 7 + 7)); });
      o += R.skel.names.length * 7;
      chars.push({ pos, quat });
    }
    return { chars, diag: out.diag, hash: t.hash(out.buf) };
  };
  // Bake of every frame by the solver worker and by the UI-thread copy of the solver. `issues` hashes the issues of
  // the solver (the types of 1.1); the mat check (editor/ext/matcheck.js, type "mat") adds its issues after them on the
  // UI thread and is left out of the hash. `sameIssues` compares the whole lists, mat issues included.
  t.bakes = async () => {
    e.io.exp.exportOptions.step = 1;
    const w = await e.io.exp.bake(), wb = w.buf.slice(), issues = JSON.stringify(w.issues);
    e.api.validate({ step: 1 });
    const u = T.baked;
    let diff = wb.length === u.buf.length ? 0 : Infinity;
    for (let i = 0; i < wb.length && diff !== Infinity; i++) diff = Math.max(diff, Math.abs(wb[i] - u.buf[i]));
    return { worker: t.hash(wb), ui: t.hash(u.buf), diff, frames: u.count, sameIssues: issues === JSON.stringify(u.issues),
      issues: t.hashText(JSON.stringify(u.issues.filter(x => x.type !== 'mat'))), threaded: T.solver.stats.threaded };
  };
  // Largest difference between two pose buffers, in cm for positions (Infinity when their sizes differ).
  t.bufDiff = (a, b) => { let d = a.length === b.length ? 0 : Infinity; for (let i = 0; i < a.length && d !== Infinity; i++) d = Math.max(d, Math.abs(a[i] - b[i])); return d; };
  t.track = (char, mode, weight, channels, more = {}) => ({ id: core.Na('trk'), name: mode, char: char.id, enabled: true, mute: false, solo: false, locked: false, mode, weight, targets: Object.keys(channels), channels, color: '#fff', ...more });
  t.keys = (ci, id, keys) => { const c = T.project.chars[ci]; if (keys) c.channels[id] = { keys }; else delete c.channels[id]; };
  // Removes every 1.2 item from the project (not committed).
  t.strip = () => {
    const p = T.project;
    for (const c of p.chars) for (const o of [c.channels, c.base]) for (const id of Object.keys(o)) if (X.isExtId(id)) delete o[id];
    p.tracks = []; p.notifies = []; p.drivers = { groups: [] };
  };
  // The 1.2 data of a project without the ids that are renewed when a clip is loaded; wrestlers by index.
  t.extras = (p = T.project) => {
    const ci = id => p.chars.findIndex(c => c.id === id), noId = ({ id, ...rest }) => rest;
    const ext = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => X.isExtId(k)).sort());
    return JSON.parse(JSON.stringify({
      fk: p.chars.map(c => ({ channels: ext(c.channels), base: ext(c.base) })),
      tracks: (p.tracks || []).map(tr => ({ ...noId(tr), char: ci(tr.char) })),
      notifies: (p.notifies || []).map(n => ({ ...noId(n), ...(n.char !== undefined ? { char: ci(n.char) } : {}) })),
      drivers: ((p.drivers || {}).groups || []).map(g => ({ ...noId(g), char: ci(g.char) })),
    }));
  };
  // Adds FK channels, two tracks, two notifies and a driver group to the current project and commits.
  t.decorate = () => {
    const p = T.project, A = p.chars[0], B = p.chars[1];
    t.strip();
    A.channels['fk.spine_02.rot'] = { keys: [{ f: 10, v: [0, 0, 0] }, { f: 30, v: [20, 10, 5] }] };
    A.channels['fk.upperarm_r.rot'] = { keys: [{ f: 10, v: [0, 0, 0] }, { f: 30, v: [0, 15, 30] }] };
    A.base['ikfk.arm_l'] = 40;
    B.channels['fk.pelvis.pos'] = { keys: [{ f: 0, v: [0, 0, 0] }, { f: 20, v: [2, 0, 0] }] };
    p.tracks = [
      { id: 'tA', name: 'Left reach', char: A.id, enabled: true, mute: false, solo: false, locked: false, mode: 'override', weight: 0.5,
        targets: ['hand_r.pos', 'fk.calf_l.rot'], color: '#38bdf8',
        channels: { 'hand_r.pos': { keys: [{ f: 10, v: [10, 100, 20] }, { f: 30, v: [12, 90, 25] }] }, 'fk.calf_l.rot': { keys: [{ f: 10, v: [5, 0, 0] }] },
          'track.weight': { keys: [{ f: 10, v: 100 }, { f: 30, v: 50 }] } } },
      { id: 'tB', name: 'Turn', char: B.id, enabled: true, mute: false, solo: false, locked: false, mode: 'additive', weight: 1,
        targets: ['root.yaw'], color: '#f472b6', channels: { 'root.yaw': { keys: [{ f: 0, v: 0 }, { f: 40, v: 10 }] } } },
    ];
    p.notifies = [
      { id: 'n1', f: 15, dur: 4, name: 'Left foot plant', track: 'Notifies', class: '', payload: { k: 1 }, color: '#f59e0b', char: A.id },
      { id: 'n2', f: 30, dur: 0, name: 'Impact', track: 'Notifies', class: '/Game/Notifies/BP_AN_Impact.BP_AN_Impact_C', payload: {}, color: '#f59e0b' },
    ];
    p.drivers = { groups: [{ id: 'g1', name: 'Right arm rig', enabled: true, char: A.id, script: '', scriptEnabled: true, trusted: false,
      primitives: [{ id: 'p1', name: 'Elbow L', type: 'rotator', anchor: { bone: 'hand_l', pos: [1, 2, 3] }, orient: [0, 10, 20], size: 20, axis: 'y', range: [-90, 90], value: 0,
        assign: [{ target: 'fk.lowerarm_l.rot', component: 1, scale: 1, offset: 0, from: 'value' }] }],
      channels: { 'prim.p1': { keys: [{ f: 10, v: 0 }, { f: 30, v: 45 }] } } }] };
    t.commit();
  };
  t.fkSection = () => [...document.querySelectorAll('.p-inspector .sec')].find(s => s.querySelector('.sec-head span') && s.querySelector('.sec-head span').textContent === 'FK BONES');
  // Types a value into a number field of the inspector, as focus, typing and Enter do.
  t.type = (input, text) => { input.dispatchEvent(new Event('focus')); input.value = text; input.dispatchEvent(new Event('blur')); };
  t.key = (key, opts = {}, target = document.body) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...opts }));
}

async function openEditor(browser, url = fileUrl('MotionEditor.html')) {
  const page = await browser.newPage(url);
  await page.waitFor('window.__editor && window.__editor.api && window.__editor.ext12');
  await page.call(installHelpers);
  return page;
}
// A real mouse event at page coordinates; `held` tells whether the left button is down during a move.
const mouse = (page, type, x, y, held = type === 'mousePressed') =>
  page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !held ? 'none' : 'left', buttons: held ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 });

fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
const b = await Browser.launch({ port: PORT });
const kneeTap = readProject('T_KneeTap_R_S'), armDrag = readProject('T_ArmDrag_R_S');
let p = null, p2 = null;
try {
  p = await openEditor(b);

  // ---- start-up -----------------------------------------------------------------------------
  await section('start-up', async () => {
    const boot = await p.call(() => ({
      version: MotionEditor.version, api: window.__editor.api.version, ext: MotionEditor.extensions(), title: document.title,
      file: window.__editor.app.project.version, foundation: EXT12.VERSION,
      scripts: [...document.scripts].map(s => s.getAttribute('src')), inline: [...document.scripts].filter(s => !s.src).length,
      tabs: [...document.querySelectorAll('nav.tabs button')].map(n => `${n.dataset.tab}:${n.textContent}`),
    }));
    ok('versions', boot.version === '1.2.0' && boot.api === '1.2.0' && boot.foundation === '1.2.0' && boot.file === 2 && boot.title === 'Motion Editor 1.2',
      `editor ${boot.version}, api ${boot.api}, new project file version ${boot.file}, title "${boot.title}"`);
    ok('extensions started', boot.ext.length >= 2 && boot.ext.every(x => x.ok), boot.ext.map(x => `${x.name.split(':')[0].split(' ').slice(0, 2).join(' ')}: ${x.ok ? 'ok' : x.error}`).join('; '));
    ok('all JavaScript is in linked files', boot.inline === 0 && boot.scripts.includes('editor/solver-ext.js') && boot.scripts.includes('editor/ext/core-1.2.js'), `${boot.scripts.length} script files, ${boot.inline} inline scripts`);
    const want = ['pose:Pose', 'animate:Animate', 'curves:Curves', 'contacts:Contacts', 'rig:Rig', 'bake:Bake & Export', 'markers:Markers & Notifies', 'tracks:Tracks', 'drivers:Drivers'];
    ok('tabs 1 to 9', boot.tabs.join('|') === want.join('|'), boot.tabs.map(x => x.split(':')[1]).join(', '));

    const rig = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
    ok('load character', rig.bones.length === 23, `${rig.source} scale ${rig.scale.toFixed(4)}`);
  });

  // ---- tabs and keyboard ----------------------------------------------------------------------
  await section('tabs', async () => {
    const r = await p.call(() => {
      const { T, t } = window.__t, out = {};
      const shown = id => getComputedStyle(document.querySelector('.p-' + id)).display;
      t.key('8'); out.eight = [T.tab, shown('tracks'), document.querySelector('.p-tracks b').textContent, document.querySelector('nav.tabs [data-tab="tracks"]').classList.contains('on')];
      t.key('9'); out.nine = [T.tab, shown('drivers'), shown('tracks'), document.querySelector('.p-drivers b').textContent];
      t.key('7'); out.seven = T.tab;
      const input = document.body.appendChild(document.createElement('input'));
      t.key('8', {}, input); out.fromInput = T.tab; input.remove();
      const rich = document.body.appendChild(Object.assign(document.createElement('div'), { contentEditable: 'true' }));
      const inner = rich.appendChild(document.createElement('span'));
      t.key('8', {}, inner); out.fromEditable = T.tab;
      out.typing = [window.EXT12.isTypingTarget({ target: inner }), window.EXT12.isTypingTarget({ target: document.querySelector('canvas') }),
        window.EXT12.isTypingTarget({ target: document.createElement('textarea') }), window.EXT12.isTypingTarget({ target: document.createElement('select') }), window.EXT12.isTypingTarget({})];
      rich.remove();
      // Replacing a placeholder tab keeps its position and shortcut.
      window.EXT12.addTab('tracks', 'Tracks', panel => { panel.textContent = 'replaced panel'; }, { keepOnContactSelect: true });
      out.replaced = [document.querySelector('.p-tracks').textContent, document.querySelectorAll('nav.tabs [data-tab="tracks"]').length, document.querySelectorAll('.p-tracks').length, window.EXT12.keepsTab('tracks'), window.EXT12.keepsTab('rig')];
      t.key('2'); out.two = T.tab;
      return out;
    });
    ok('digits 8 and 9 open the Tracks and Drivers panels', r.eight.join() === 'tracks,flex,Tracks,true' && r.nine.join() === 'drivers,flex,none,Drivers' && r.seven === 'markers' && r.two === 'animate', `8 -> ${r.eight[0]}, 9 -> ${r.nine[0]}, 7 -> ${r.seven}`);
    ok('shortcuts ignore text fields and editable text', r.fromInput === 'markers' && r.fromEditable === 'markers' && r.typing.join() === 'true,false,true,true,false', `tab stays "${r.fromEditable}"; isTypingTarget ${r.typing.join('/')}`);
    ok('addTab replaces a placeholder panel', r.replaced.join() === 'replaced panel,1,1,true,false', r.replaced.join(' / '));
  });

  // ---- keyboard: one action per press, Alt left alone, the copy message ----------------------
  // Regression checks of BUGS.md 1, 3 and 4: Ctrl+C / Ctrl+V on the focused timeline ran the copy and
  // the paste twice (the canvas and the window both handled them); Alt+digit and Alt+arrow acted as the
  // plain keys; a copy refused by the storage still said "(all tabs)" and Ctrl+V then pasted an older copy.
  await section('keyboard: one action per press', async () => {
    const r = await p.call(async knee => {
      const { T, t, core, api, X } = window.__t, out = {};
      await api.setProject(knee);
      t.key('2');
      t.key('3', { altKey: true }); out.altDigit = T.tab;
      t.key('3'); out.digit = T.tab; t.key('2');
      window.__goto(10); t.key('ArrowRight', { altKey: true }); out.altArrow = Math.round(T.frame);
      t.key('ArrowRight'); out.arrow = Math.round(T.frame);
      const keysOf = ci => T.project.chars[ci].channels['pelvis.pos'].keys;
      const f = keysOf(0).map(k => k.f).find(x => x > 0 && x < T.project.length - 20);
      const cv = document.querySelector('canvas.tl-canvas');
      const calls = { pc: 0, mc: 0 }, pc0 = core.pc, mc0 = core.mc;
      core.pc = function (...a) { calls.pc++; return pc0.apply(this, a); };
      core.mc = function (...a) { calls.mc++; return mc0.apply(this, a); };
      try {
        X.claimSelection('base'); T.selKeys = [{ ci: 0, g: 'pelvis', f }];
        cv.focus(); t.toasts.length = 0;
        t.key('c', { ctrlKey: true }, cv);
        out.copy = { pc: calls.pc, toasts: t.toasts.filter(x => /key values copied/.test(x)) };
        const h0 = T.hIndex; T.selKeys = []; window.__goto(f + 12); cv.focus();
        t.key('v', { ctrlKey: true }, cv);
        out.paste = { mc: calls.mc, steps: T.hIndex - h0, keyed: keysOf(0).some(k => k.f === f + 12) };
        // A storage that refuses the copy: the message says so, and Ctrl+V uses this copy, not the older shared one.
        const set0 = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) { if (k === 'motion-editor.clipboard.v1') throw new DOMException('full', 'QuotaExceededError'); return set0.call(this, k, v); };
        try {
          const g = keysOf(0).map(k => k.f).find(x => x > f + 14 && x < T.project.length - 8);
          X.claimSelection('base'); T.selKeys = [{ ci: 0, g: 'pelvis', f: g }]; t.toasts.length = 0;
          t.key('c', { ctrlKey: true }, cv);
          out.full = { toasts: t.toasts.slice(), g };
          const want = JSON.stringify(keysOf(0).find(k => k.f === g).v);
          T.selKeys = []; window.__goto(f + 6); t.key('v', { ctrlKey: true }, cv);
          const got = keysOf(0).find(k => k.f === f + 6);
          out.full.pasted = !!got && JSON.stringify(got.v) === want;
        } finally { Storage.prototype.setItem = set0; }
      } finally { core.pc = pc0; core.mc = mc0; }
      return out;
    }, kneeTap);
    ok('Alt+digit and Alt+arrow do nothing; the plain keys still act', r.altDigit === 'animate' && r.digit === 'curves' && r.altArrow === 10 && r.arrow === 11,
      `Alt+3 -> ${r.altDigit}, 3 -> ${r.digit}; Alt+ArrowRight on 10 -> ${r.altArrow}, ArrowRight -> ${r.arrow}`);
    ok('Ctrl+C / Ctrl+V on the focused timeline copy and paste once', r.copy.pc === 1 && r.copy.toasts.length === 1 && r.paste.mc === 1 && r.paste.steps === 1 && r.paste.keyed,
      `copy ran ${r.copy.pc}x (${r.copy.toasts.length} messages), paste ran ${r.paste.mc}x, ${r.paste.steps} history steps, key pasted ${r.paste.keyed}`);
    ok('a copy refused by the storage says "(this tab only)" and Ctrl+V pastes it', r.full.toasts.some(x => /^warn: The shared clipboard is full/.test(x)) && r.full.toasts.some(x => /key values copied \(this tab only\)/.test(x))
      && !r.full.toasts.some(x => /\(all tabs\)/.test(x)) && r.full.pasted, `${r.full.toasts.join(' | ')}; pasted the refused copy ${r.full.pasted}`);
  });

  // ---- top bar ---------------------------------------------------------------------------------
  await section('top bar', async () => {
    // The bar must hold all of its items at every common window width, whichever tab is selected (its label is bold).
    const measure = () => {
      const bar = document.querySelector('header.topbar'), shown = [...bar.children].filter(c => c.getBoundingClientRect().width > 0);
      const last = shown[shown.length - 1], tabs = [...bar.querySelectorAll('nav.tabs button')].map(b => b.getBoundingClientRect());
      return { w: innerWidth, last: last.textContent.trim(), over: Math.round(last.getBoundingClientRect().right + parseFloat(getComputedStyle(bar).paddingRight) - innerWidth),
        icons: [...bar.querySelectorAll('.btn.icononly')].map(b => Math.round(b.getBoundingClientRect().width)).join(), tabs: tabs.length,
        overlap: tabs.some((r, i) => i > 0 && r.left < tabs[i - 1].right - 0.5), step: +bar.dataset.fit, pad: getComputedStyle(bar).getPropertyValue('--tab-pad').trim() };
    };
    const rows = [];
    for (const w of [1280, 1366, 1440, 1500, 1501, 1536, 1600, 1680, 1920]) {
      await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: 1000, deviceScaleFactor: 1, mobile: false });
      await p.waitFor(`innerWidth === ${w}`);
      for (const tab of ['markers', 'pose']) {
        await p.call(id => document.querySelector(`nav.tabs [data-tab="${id}"]`).click(), tab);
        await sleep(80);
        rows.push({ tab, ...(await p.call(measure)) });
      }
    }
    await p.send('Emulation.setDeviceMetricsOverride', { width: 1680, height: 1000, deviceScaleFactor: 1, mobile: false });
    await p.waitFor('innerWidth === 1680');
    const bad = rows.filter(r => r.over > 0 || r.last !== 'Export FBX' || r.icons !== '28,28' || r.tabs !== 9 || r.overlap);
    const at = w => rows.find(r => r.w === w && r.tab === 'markers');
    ok('top bar: Export FBX stays inside the window at widths 1280 to 1920', rows.length === 18 && bad.length === 0,
      bad.length ? bad.map(r => `${r.w} px (${r.tab}): ${r.over > 0 ? `cut off by ${r.over} px` : `icons ${r.icons}, tabs ${r.tabs}, overlap ${r.overlap}`}`).join('; ')
        : `tab padding ${[1280, 1536, 1680, 1920].map(w => `${at(w).pad} at ${w}`).join(', ')}`);
    ok('top bar: the tabs use the room there is', at(1920).step === 0 && at(1280).step > at(1536).step && at(1536).step > at(1920).step, `fit step ${[1280, 1536, 1680, 1920].map(w => `${at(w).step} at ${w}`).join(', ')}`);
  });

  // ---- version 1 files and the 1.1 baseline ---------------------------------------------------
  await section('baseline', async () => {
    const r = await p.call(async (knee, arm) => {
      const { T, t, api } = window.__t, out = {};
      for (const [name, src] of [['arm', arm], ['knee', knee]]) {
        await api.setProject(src);
        out[name] = await t.bakes();
        out[name].compiled = window.EXT12.compile(T.project) === T.project;
      }
      const q = T.project;
      out.loaded = { version: q.version, tracks: q.tracks, notifies: q.notifies, drivers: q.drivers,
        chars: q.chars.map(c => ({ channels: c.channels, base: c.base, follow: c.follow })), contacts: q.contacts, markers: q.markers, fps: q.fps, length: q.length, name: q.name };
      return out;
    }, kneeTap, armDrag);
    for (const [key, name] of [['knee', 'T_KneeTap_R_S'], ['arm', 'T_ArmDrag_R_S']]) {
      const x = r[key];
      ok(`no FK data: bake of ${name} is bit-identical to 1.1`, x.worker === BASELINE[name] && x.ui === BASELINE[name] && x.threaded && x.compiled,
        `worker ${x.worker}, UI thread ${x.ui}, 1.1 ${BASELINE[name]}, ${x.frames} frames`);
      ok(`no FK data: bake issues of ${name} are those of 1.1`, x.issues === BASELINE_ISSUES[name] && x.sameIssues, `issue list ${x.issues}, 1.1 ${BASELINE_ISSUES[name]}; worker and UI thread agree: ${x.sameIssues}`);
    }
    const L = r.loaded, src = kneeTap;
    const sameChannels = src.chars.every((c, i) => !differs(c.channels, L.chars[i].channels, 0));
    const sameBase = src.chars.every((c, i) => Object.keys(c.base).every(id => !differs(c.base[id], L.chars[i].base[id], 0)));
    const same = sameChannels && sameBase && !differs(src.contacts, L.contacts, 0) && !differs(src.markers, L.markers, 0) && L.fps === src.fps && L.length === src.length && L.name === src.name;
    ok('a version 1 file loads unchanged', src.version === 1 && same && L.version === 2 && L.tracks.length === 0 && L.notifies.length === 0 && L.drivers.groups.length === 0,
      `channels ${sameChannels}, defaults ${sameBase}, contacts ${!differs(src.contacts, L.contacts, 0)}, markers ${!differs(src.markers, L.markers, 0)}; version 1 -> ${L.version}, empty tracks, notifies and drivers`);
  });

  // ---- extended control table -------------------------------------------------------------------
  await section('control table', async () => {
    const r = await p.call(() => {
      const { T, core, X } = window.__t, Lt = core.Lt, b = X.bones(0);
      return {
        rot: Lt['fk.spine_02.rot'], pos: Lt['fk.pelvis.pos'], blend: Lt['ikfk.arm_l'], weight: Lt['track.weight'],
        unknown: [Lt['fk.spine_02.scale'], Lt['ikfk.tail'], Lt['nope'], Lt['fk..rot']].map(v => v === undefined), has: ['fk.head.rot' in Lt, 'hand_r.pos' in Lt, 'nope' in Lt],
        stock: core.Gn.length, all: X.allChannelIds(0).length, used: X.allChannelIds(0, { used: true }).length, bones: b.names.length, translate: b.translate.filter(Boolean).length,
        limbs: X.LIMBS.filter(l => b.limb.includes(l)).length, parse: [X.parseId('fk.hand_l.rot'), X.parseId('ikfk.leg_r'), X.parseId('track.weight'), X.parseId('hand_l.pos')],
        ext: [X.isExtId('fk.hand_l.rot'), X.isExtId('track.weight'), X.isExtId('hand_l.pos')], evalDefault: core.an(T.project.chars[0], 'fk.head.rot', 5), evalBlend: core.an(T.project.chars[0], 'ikfk.arm_l', 5),
      };
    });
    ok('control table defines fk.<bone>.rot, fk.<bone>.pos, ikfk.<limb> and track.weight',
      r.rot.type === 'vec3' && r.rot.kind === 'rot' && r.rot.def.join() === '0,0,0' && r.rot.min === -180 && r.rot.max === 180 && r.rot.bone === 'spine_02'
      && r.pos.type === 'vec3' && r.pos.kind === 'pos' && r.blend.type === 'num' && r.blend.min === 0 && r.blend.max === 100 && r.blend.def === 0 && r.blend.limb === 'arm_l'
      && r.weight.type === 'num' && r.weight.def === 100 && r.unknown.every(Boolean) && r.has.join() === 'true,true,false' && r.evalDefault.join() === '0,0,0' && r.evalBlend === 0,
      `rot ±${r.rot.max}${r.rot.unit}, blend ${r.blend.min}..${r.blend.max}, weight default ${r.weight.def}; unknown ids undefined`);
    ok('allChannelIds lists the stock, FK and blend ids', r.stock === 45 && r.all === 45 + 2 * r.bones + r.limbs && r.used === 45 && r.limbs === 4
      && r.parse[0].kind === 'rot' && r.parse[0].bone === 'hand_l' && r.parse[1].kind === 'ikfk' && r.parse[1].limb === 'leg_r' && r.parse[2].kind === 'weight' && r.parse[3] === null && r.ext.join() === 'true,false,false',
      `${r.stock} stock + ${r.bones} rotations + ${r.bones} offsets + ${r.limbs} blends = ${r.all}; in use ${r.used}`);
  });

  // ---- FK and IK/FK blend in the solver -----------------------------------------------------------
  await section('FK', async () => {
    const r = await p.call(async () => {
      const { T, t, core, X } = window.__t, out = {}, A = T.project.chars[0], f = 20;
      const J = ['hand_l', 'hand_r', 'foot_l', 'foot_r'];
      const moved = (a, b, names) => Math.max(...names.map(n => t.dist(a.chars[0].pos[n], b.chars[0].pos[n])));
      const p0 = t.solve(f);

      // Trunk bone, applied before the limbs are solved.
      t.keys(0, 'fk.spine_02.rot', [{ f: 0, v: [0, 0, 0] }, { f, v: [25, 10, 0] }]); t.commit();
      const p1 = t.solve(f);
      out.trunk = { ends: moved(p0, p1, J), head: moved(p0, p1, ['head']), chest: moved(p0, p1, ['spine_03']), other: Math.max(...Object.keys(p0.chars[1].pos).map(n => t.dist(p0.chars[1].pos[n], p1.chars[1].pos[n]))) };
      t.keys(0, 'fk.spine_02.rot', null);

      // Limb bone, applied to the solved pose.
      t.keys(0, 'fk.upperarm_r.rot', [{ f, v: [0, 0, 30] }]); t.commit();
      const p2 = t.solve(f);
      out.limb = { hand: moved(p0, p2, ['hand_r']), elbow: moved(p0, p2, ['lowerarm_r']), shoulder: moved(p0, p2, ['upperarm_r']), rest: moved(p0, p2, ['hand_l', 'foot_l', 'foot_r', 'head', 'pelvis']) };
      t.keys(0, 'fk.upperarm_r.rot', null);

      // Offset of the pelvis in the axes of its parent.
      A.base['fk.pelvis.pos'] = [3, 0, 0]; t.commit();
      const p3 = t.solve(f);
      out.pelvis = { pelvis: moved(p0, p3, ['pelvis']), feet: moved(p0, p3, ['foot_l', 'foot_r']) };
      delete A.base['fk.pelvis.pos'];

      // IK/FK blend of the right arm.
      const offsets = { upperarm_r: [10, 20, 30], lowerarm_r: [0, 40, 0], hand_r: [5, 0, 0] }, b = X.bones(0), rest = b.rest.quat;
      for (const n in offsets) A.base[`fk.${n}.rot`] = offsets[n];
      const local = (pose, n) => core.ft(core.Tn(pose.chars[0].quat[b.names[b.parents[b.index[n]]]]), pose.chars[0].quat[n]);
      const expected = n => core.ft(core.ft(core.Tn(rest[b.parents[b.index[n]]]), rest[b.index[n]]), core.Ar(offsets[n]));
      const qerr = (q, w) => Math.min(Math.max(...q.map((x, i) => Math.abs(x - w[i]))), Math.max(...q.map((x, i) => Math.abs(x + w[i]))));
      const angle = (q, w) => 2 * Math.acos(Math.min(1, Math.abs(q[0] * w[0] + q[1] * w[1] + q[2] * w[2] + q[3] * w[3])));
      const blend = v => { A.base['ikfk.arm_r'] = v; t.commit(); return t.solve(f); };
      const ik = blend(0), half = blend(50), fk = blend(100);
      out.fk100 = Math.max(...Object.keys(offsets).map(n => qerr(local(fk, n), expected(n))));
      out.ik0 = Math.max(...Object.keys(offsets).map(n => qerr(local(ik, n), expected(n))));
      const U = 'upperarm_r', total = angle(ik.chars[0].quat[U], fk.chars[0].quat[U]);
      out.half = { total, a: angle(ik.chars[0].quat[U], half.chars[0].quat[U]), b: angle(half.chars[0].quat[U], fk.chars[0].quat[U]) };
      // At 100 % the arm no longer follows its IK target.
      const target = A.channels['hand_r.pos'], original = JSON.stringify(target.keys);
      for (const k of target.keys) k.v = [k.v[0] + 12, k.v[1] + 9, k.v[2]];
      t.commit();
      out.fkIgnoresTarget = Math.max(...Object.keys(offsets).map(n => qerr(local(t.solve(f), n), expected(n))));
      target.keys = JSON.parse(original);
      out.reach = { ik: ik.diag.filter(d => d.type === 'reach' && d.ci === 0 && d.eff === 'hand_r').length, fk: fk.diag.filter(d => d.type === 'reach' && d.ci === 0 && d.eff === 'hand_r').length };

      // Animated FK and blend: the worker and the UI thread must agree bit for bit.
      A.channels['ikfk.arm_r'] = { keys: [{ f: 0, v: 0 }, { f: T.project.length, v: 100 }] }; delete A.base['ikfk.arm_r'];
      t.keys(0, 'fk.spine_02.rot', [{ f: 0, v: [0, 0, 0] }, { f: 30, v: [25, 10, -5] }]);
      t.keys(0, 'fk.thigh_l.rot', [{ f: 5, v: [0, 0, 0] }, { f: 40, v: [0, 20, 0] }]);
      t.keys(1, 'fk.pelvis.pos', [{ f: 0, v: [0, 0, 0] }, { f: 20, v: [2, 1, 0] }]);
      t.keys(1, 'fk.root.rot', [{ f: 0, v: [0, 0, 0] }, { f: 48, v: [0, 15, 0] }]);
      t.commit();
      out.parity = await t.bakes();
      t.strip(); t.commit();
      out.cleared = await t.bakes();
      return out;
    });
    ok('FK on spine_02 (before IK) keeps hands and feet on their targets', r.trunk.ends < 1e-3 && r.trunk.head > 5 && r.trunk.chest > 0.5,
      `hands and feet moved ${fmt(r.trunk.ends, 6)} cm, head ${fmt(r.trunk.head, 1)} cm`);
    ok('FK on upperarm_r (after IK) moves the hand', r.limb.hand > 5 && r.limb.elbow > 2 && r.limb.shoulder < 1e-6 && r.limb.rest < 1e-6,
      `hand ${fmt(r.limb.hand, 1)} cm, elbow ${fmt(r.limb.elbow, 1)} cm, shoulder and other limbs ${fmt(Math.max(r.limb.shoulder, r.limb.rest), 6)} cm`);
    ok('fk.pelvis.pos offsets the pelvis, feet stay planted', Math.abs(r.pelvis.pelvis - 3) < 0.01 && r.pelvis.feet < 1e-3, `pelvis ${fmt(r.pelvis.pelvis, 3)} cm, feet ${fmt(r.pelvis.feet, 6)} cm`);
    ok('ikfk 100: the limb follows FK (local rotation = rest * offset)', r.fk100 < 1e-5 && r.fkIgnoresTarget < 1e-5 && r.ik0 > 1e-3 && r.reach.fk === 0,
      `max quaternion error ${r.fk100.toExponential(1)}, after moving the IK target ${r.fkIgnoresTarget.toExponential(1)}; at 0 % the IK pose differs by ${fmt(r.ik0, 3)}`);
    ok('ikfk 50: half way between the IK pose and the FK pose', r.half.total > 0.05 && Math.abs(r.half.a - r.half.total / 2) < 1e-3 && Math.abs(r.half.b - r.half.total / 2) < 1e-3,
      `upper arm: IK to FK ${fmt(r.half.total, 4)} rad, IK to 50 % ${fmt(r.half.a, 4)}, 50 % to FK ${fmt(r.half.b, 4)}`);
    ok('worker bake equals UI-thread bake with FK and blend', r.parity.threaded && r.parity.diff === 0 && r.parity.worker === r.parity.ui && r.parity.sameIssues && r.parity.worker !== BASELINE.T_KneeTap_R_S,
      `hash ${r.parity.worker} / ${r.parity.ui}, max difference ${r.parity.diff}, ${r.parity.frames} frames`);
    ok('removing the FK data restores the 1.1 bake', r.cleared.worker === BASELINE.T_KneeTap_R_S && r.cleared.ui === BASELINE.T_KneeTap_R_S, `hash ${r.cleared.worker}`);
  });

  // ---- contacts that FK breaks are reported ----------------------------------------------------------
  await section('FK diagnostics', async () => {
    const r = await p.call(async knee => {
      const { T, t, core, api } = window.__t, out = {}, f = 2;           // frame 2: wrestler A holds "Right hand on neck 01"
      await api.setProject(knee);
      const A = T.project.chars[0], grip = T.project.contacts.find(c => c.char === A.id && c.name === 'Right hand on neck 01');
      const found = (pose, eff) => pose.diag.filter(d => d.ci === 0 && d.eff === eff && d.type === 'contact');
      // The grip point on wrestler B in a solved pose: the offset of the contact, carried by the bone it is attached to.
      const gripPoint = pose => { const rig = T.rigs[1].rig, i = rig.attach[grip.tBone], n = rig.skel.names[i]; return core.It(pose.chars[1].pos[n], core.ct(core.ft(pose.chars[1].quat[n], core.Tn(rig.skel.quat[i])), grip.off)); };
      // The reported issue of a joint and the distance it should state (`gap`).
      const probe = (pose, eff, gap) => { const d = found(pose, eff)[0]; return { n: found(pose, eff).length, value: d ? d.value : 0, msg: d ? d.msg : '', gap }; };
      const ik = t.solve(f);
      out.ik = found(ik, 'hand_r').length + found(ik, 'hand_l').length;
      out.held = t.dist(ik.chars[0].pos.hand_r, gripPoint(ik));
      // The IK/FK blend at 100 % and an offset after IK take the right hand off its grip.
      A.base['ikfk.arm_r'] = 100; t.commit();
      const blend = t.solve(f);
      out.blend = probe(blend, 'hand_r', t.dist(blend.chars[0].pos.hand_r, gripPoint(blend)));
      out.blendBake = await t.bakes();
      out.blendIssues = T.baked.issues.filter(d => d.ci === 0 && d.eff === 'hand_r' && d.type === 'contact').length;
      delete A.base['ikfk.arm_r'];
      A.base['fk.upperarm_r.rot'] = [0, 0, 25]; t.commit();
      const offset = t.solve(f);
      out.offset = probe(offset, 'hand_r', t.dist(offset.chars[0].pos.hand_r, gripPoint(offset)));
      // An offset before IK moves the trunk; the hand is solved onto its grip again.
      delete A.base['fk.upperarm_r.rot']; A.base['fk.spine_02.rot'] = [10, 0, 0]; t.commit();
      out.trunk = found(t.solve(f), 'hand_r').length;
      delete A.base['fk.spine_02.rot'];
      // An elbow pin on the solved elbow is held by IK and missed after an offset on the upper arm.
      T.project.contacts.push({ id: 'pin12', type: 'pin', name: 'Right elbow pin', char: A.id, eff: 'elbow_r', pos: ik.chars[0].pos.lowerarm_r.slice(), start: 0, end: T.project.length, blendIn: 0, blendOut: 0, enabled: true, orient: false });
      t.commit();
      const pinned = t.solve(f);
      out.pinHeld = found(pinned, 'elbow_r').length;
      A.base['fk.upperarm_r.rot'] = [0, 0, 25]; t.commit();
      const missed = t.solve(f);
      out.pin = probe(missed, 'elbow_r', t.dist(missed.chars[0].pos.lowerarm_r, T.project.contacts.find(c => c.id === 'pin12').pos));
      out.pinBake = await t.bakes();
      return out;
    }, kneeTap);
    const exact = x => x.n === 1 && x.gap > 5 && Math.abs(x.value - x.gap) < 0.01;
    ok('FK diagnostics: a grip broken by the IK/FK blend or by an offset after IK is reported', r.ik === 0 && r.held < 0.01 && exact(r.blend) && /^Right hand on neck 01 cannot be held: [\d.]+ cm short$/.test(r.blend.msg) && exact(r.offset) && r.blendIssues > 0 && r.trunk === 0,
      `IK pose: ${r.ik} contact issues; blend 100 %: "${r.blend.msg}" (hand ${fmt(r.blend.gap, 1)} cm from the grip point); offset: ${fmt(r.offset.value, 1)} cm short (${fmt(r.offset.gap, 1)} cm); offset before IK: ${r.trunk} issues`);
    ok('FK diagnostics: a missed elbow pin is reported', r.pinHeld === 0 && exact(r.pin) && /^elbow pin missed by [\d.]+ cm$/.test(r.pin.msg), `"${r.pin.msg}" (elbow ${fmt(r.pin.gap, 1)} cm from the pin); held without the offset`);
    ok('FK diagnostics: the worker and the UI thread report the same issues', r.blendBake.sameIssues && r.blendBake.diff === 0 && r.pinBake.sameIssues && r.pinBake.diff === 0 && r.blendBake.threaded, `blend: ${r.blendIssues} frames with the broken grip; pose difference ${r.blendBake.diff}`);
  });

  // ---- whole-pose operations and the inspector ----------------------------------------------------
  await section('pose operations', async () => {
    const r = await p.call(async knee => {
      const { T, t, S, core, e, api } = window.__t, out = {};
      await api.setProject(knee);
      t.keys(0, 'fk.spine_02.rot', [{ f: 10, v: [0, 0, 0] }, { f: 20, v: [10, 0, 0] }]); t.commit();
      const frames = () => T.project.chars[0].channels['fk.spine_02.rot'].keys.map(k => k.f).join();
      const others = () => T.project.chars.map(c => Object.keys(c.channels).filter(window.EXT12.isExtId).length).join();
      e.ext.markBoundary(30); out.boundary = frames();
      window.__goto(40); S.keyAll(0); out.keyAll = frames();
      window.__goto(20); e.ext.copyFrame(true);
      const items = core.Ao;
      out.copied = { fk: items.filter(k => window.EXT12.isExtId(k.id)).map(k => `${k.ci}:${k.id}:${k.v.join(' ')}`), a: items.filter(k => k.ci === 0).length, b: items.filter(k => k.ci === 1).length };
      out.channels = others();
      return out;
    }, kneeTap);
    ok('boundary, Key pose and frame copy include the FK channels in use', r.boundary === '10,20,30' && r.keyAll === '10,20,30,40' && r.copied.fk.join() === '0:fk.spine_02.rot:10 0 0' && r.copied.a === r.copied.b + 1 && r.channels === '1,0',
      `keys at ${r.keyAll}; copied ${r.copied.a} + ${r.copied.b} values, FK: ${r.copied.fk.join()}`);
  });

  await section('inspector', async () => {
    const r = await p.call(async knee => {
      const { T, t, S, api, X } = window.__t, out = {}, A = () => T.project.chars[0];
      await api.setProject(knee);
      document.querySelector('[data-tab="animate"]').click();
      window.__goto(12);
      T.autoKey = true;
      const before = t.solve(12);
      X.selectFkBone(0, 'spine_03');
      let sec = t.fkSection();
      out.section = !!sec && sec.querySelectorAll('.row.vec').length === 1;
      t.type(sec.querySelectorAll('.row.vec input')[0], '15');
      out.keyed = JSON.stringify(A().channels['fk.spine_03.rot']);
      out.head = t.dist(before.chars[0].pos.head, t.solve(12).chars[0].pos.head);
      out.marked = [...t.fkSection().querySelectorAll('select option')].filter(o => o.textContent.includes('•')).map(o => o.value).join();
      S.undo(); out.undone = A().channels['fk.spine_03.rot'] === undefined;
      S.redo(); out.redone = JSON.stringify(A().channels['fk.spine_03.rot']);
      S.undo();
      // Without Auto Key the value becomes the default of the channel.
      T.autoKey = false;
      X.selectFkBone(0, 'upperarm_l');
      sec = t.fkSection();
      out.limbRows = [...sec.querySelectorAll('.row > label')].map(l => l.textContent).join();
      t.type(sec.querySelectorAll('.row.vec input')[0], '7');
      t.type([...t.fkSection().querySelectorAll('.row')].find(n => n.querySelector('.slider')).querySelector('.num input'), '100');
      out.base = [JSON.stringify(A().base['fk.upperarm_l.rot']), A().base['ikfk.arm_l'], Object.keys(A().channels).filter(X.isExtId).length];
      S.undo(); S.undo();
      out.baseUndone = A().base['fk.upperarm_l.rot'] === undefined && A().base['ikfk.arm_l'] === undefined;
      X.selectFkBone(0, 'root');
      out.rootRows = [...t.fkSection().querySelectorAll('.row > label')].map(l => l.textContent).join();
      X.selectFkBone(0, '');
      T.autoKey = true;
      return out;
    }, kneeTap);
    ok('inspector FK section: edit with Auto Key, undo and redo', r.section && r.keyed === '{"keys":[{"f":12,"v":[15,0,0]}]}' && r.head > 1 && r.marked === 'spine_03' && r.undone && r.redone === r.keyed,
      `key ${r.keyed}; head moved ${fmt(r.head, 1)} cm; undo removes it, redo restores it`);
    ok('inspector FK section: IK/FK blend of a limb, offset of the root', r.limbRows === 'Bone,Rotation,IK ↔ FK' && r.base.join('|') === '[7,0,0]|100|0' && r.baseUndone && r.rootRows === 'Bone,Rotation,Offset',
      `upperarm_l rows: ${r.limbRows}; values ${r.base.slice(0, 2).join(', ')}; root rows: ${r.rootRows}`);
  });

  // ---- tracks: compositing math ---------------------------------------------------------------------
  await section('tracks', async () => {
    const r = await p.call(async knee => {
      const { T, t, core, X, api } = window.__t, out = {}, f = 20, ID = 'hand_r.pos';
      await api.setProject(knee);
      const p = T.project, A = p.chars[0], B = p.chars[1];
      const base = core.an(A, ID, f), yaw = core.an(A, 'root.yaw', f), tv = [10, 100, 20], add = [1, 2, 3];
      const track = (mode, weight, channels, more = {}) => ({ id: core.Na('trk'), name: mode, char: A.id, enabled: true, mute: false, solo: false, locked: false, mode, weight, targets: Object.keys(channels), channels, color: '#fff', ...more });
      const flat = v => ({ keys: [{ f: 0, v }, { f: p.length, v }] });
      const both = id => { t.commit(); return [X.compositeAt(0, id, f), core.an(X.compile(T.project).chars[0], id, f)]; };
      const err = (got, want) => Math.max(...got.map(v => Math.max(...[].concat(v).map((x, i) => Math.abs(x - [].concat(want)[i])))));
      const lerp = (a, c, w) => a.map((x, i) => x + (c[i] - x) * w);
      const plain = t.solve(f);

      out.override = [];
      for (const w of [0, 0.5, 1]) {
        p.tracks = [track('override', w, { [ID]: flat(tv), 'root.yaw': flat(90) })];
        out.override.push(Math.max(err(both(ID), lerp(base, tv, w)), err(both('root.yaw'), yaw + (90 - yaw) * w)));
        if (w === 0) out.zeroPose = t.solve(f).hash === plain.hash;
        if (w === 1) out.fullPose = t.dist(t.solve(f).chars[0].pos.hand_r, plain.chars[0].pos.hand_r);
      }
      // Animated weight channel.
      p.tracks = [track('override', 1, { [ID]: flat(tv), 'track.weight': { keys: [{ f: 0, v: 0 }, { f: 40, v: 100 }] } })];
      const w = X.trackWeight(p.tracks[0], f);
      out.weight = { w, err: err(both(ID), lerp(base, tv, w)), half: X.trackWeight({ ...p.tracks[0], weight: 0.5 }, 40) };

      p.tracks = [track('additive', 0.5, { [ID]: flat(add), 'root.yaw': flat(30) })];
      out.additive = Math.max(err(both(ID), base.map((x, i) => x + 0.5 * add[i])), err(both('root.yaw'), yaw + 15));

      const over = () => track('override', 1, { [ID]: flat(tv) }), plus = (more = {}) => track('additive', 1, { [ID]: flat(add) }, more);
      const sum = tv.map((x, i) => x + add[i]), basePlus = base.map((x, i) => x + add[i]);
      p.tracks = [over(), plus()]; out.order1 = err(both(ID), sum);
      p.tracks = [plus(), over()]; out.order2 = err(both(ID), tv);
      p.tracks = [over(), plus({ mute: true })]; out.mute = err(both(ID), tv);
      p.tracks = [over(), plus({ solo: true })]; out.solo = err(both(ID), basePlus);
      p.tracks = [over(), plus({ solo: true, enabled: false })]; out.soloDisabled = err(both(ID), tv);
      p.tracks = [track('override', 1, { [ID]: flat(tv) }, { enabled: false })]; t.commit();
      out.disabled = [err([X.compositeAt(0, ID, f)], base), X.compile(T.project) === T.project];
      p.tracks = [track('override', 1, { [ID]: flat(tv) }, { char: B.id })]; out.otherChar = [err(both(ID), base), err([X.compositeAt(1, ID, f)], tv)];
      out.without = (() => { p.tracks = [over(), plus()]; t.commit(); return [err([X.compositeAt(0, ID, f, { without: p.tracks[1].id })], tv), err([X.compositeAt(0, ID, f, { base: [0, 0, 0] })], sum)]; })();

      // Enum channel: override takes the track value from weight 0.5, additive does not apply.
      const shape = core.an(A, 'hand_l.shape', f), other = (shape + 2) % 5;
      const pick = (mode, weight) => { p.tracks = [track(mode, weight, { 'hand_l.shape': flat(other) })]; return both('hand_l.shape'); };
      out.enum = [pick('override', 0.49), pick('override', 0.5), pick('additive', 1)].map(v => v.join()).join('|');
      out.enumWant = [`${shape},${shape}`, `${other},${other}`, `${shape},${shape}`].join('|');
      p.tracks = []; t.commit();
      return out;
    }, kneeTap);
    ok('tracks: override at weight 0, 0.5 and 1', r.override.every(x => x < 1e-9) && r.zeroPose && r.fullPose > 1, `max error ${r.override.map(x => x.toExponential(1)).join(', ')}; weight 0 leaves the pose bit-identical, weight 1 moves the hand ${fmt(r.fullPose, 1)} cm`);
    ok('tracks: animated weight channel', r.weight.w > 0 && r.weight.w < 1 && r.weight.err < 1e-9 && Math.abs(r.weight.half - 0.5) < 1e-12, `weight ${fmt(r.weight.w, 3)} on frame 20, error ${r.weight.err.toExponential(1)}`);
    ok('tracks: additive adds weight * value', r.additive < 1e-9, `max error ${r.additive.toExponential(1)}`);
    ok('tracks: order, mute, solo, disabled, other wrestler', [r.order1, r.order2, r.mute, r.solo, r.soloDisabled, r.disabled[0], ...r.otherChar, ...r.without].every(x => x < 1e-9) && r.disabled[1] === true,
      `max error ${Math.max(r.order1, r.order2, r.mute, r.solo, r.soloDisabled, r.disabled[0], ...r.otherChar, ...r.without).toExponential(1)}`);
    ok('tracks: enum channels switch at weight 0.5', r.enum === r.enumWant, `[composite,compiled] at 0.49 | 0.5 | additive: ${r.enum}`);
  });

  // ---- compile pipeline -------------------------------------------------------------------------------
  await section('compile', async () => {
    const r = await p.call(async knee => {
      const { T, t, core, X, S, api } = window.__t, out = {}, ID = 'hand_r.pos', f = 20;
      await api.setProject(knee);
      const p = T.project, A = p.chars[0], tv = [10, 100, 20];
      p.tracks = [{ id: 'c1', name: 'Layer', char: A.id, enabled: true, mute: false, solo: false, locked: false, mode: 'override', weight: 0.5, targets: [ID], color: '#fff',
        channels: { [ID]: { keys: [{ f: 5, v: tv, e: [0.3, 0, 0.2, 1] }, { f: 33, v: [0, 80, 40] }] } } }];
      t.commit();
      const before = JSON.stringify(T.project);
      const c1 = X.compile(T.project), c2 = X.compile(T.project), ch = c1.chars[0].channels[ID];
      let worst = 0;
      for (let k = 0; k <= p.length; k++) worst = Math.max(worst, ...core.an(c1.chars[0], ID, k).map((x, i) => Math.abs(x - X.compositeOf(T.project, 0, ID, k)[i])));
      out.shape = { copy: c1 !== T.project, cached: c1.chars === c2.chars, idempotent: X.compile(c1) === c1, untouched: before === JSON.stringify(T.project),
        byReference: c1.chars[0].channels['pelvis.pos'] === A.channels['pelvis.pos'],
        otherChar: Object.keys(c1.chars[1].channels).every(id => c1.chars[1].channels[id] === T.project.chars[1].channels[id]),
        everyFrame: ch.keys.every((k, i) => i === 0 || k.f === ch.keys[i - 1].f + 1) && ch.keys.every(k => k.e === undefined) && ch.interp === 'linear',
        span: [ch.keys[0].f, ch.keys[ch.keys.length - 1].f], sourceSpan: [Math.min(5, A.channels[ID].keys[0].f), Math.max(33, A.channels[ID].keys[A.channels[ID].keys.length - 1].f)],
        tracks: [c1.tracks.length, T.project.tracks.length], worst };
      const state = core.To(T.project, T.rigs.map(x => x.rig));
      out.state = Math.max(...core.an(state.chars[0].c, ID, f).map((x, i) => Math.abs(x - X.compositeAt(0, ID, f)[i])));
      // An edit is seen after the commit (cache per revision).
      T.project.tracks[0].weight = 1; t.commit();
      out.afterEdit = Math.max(...core.an(X.compile(T.project).chars[0], ID, 5).map((x, i) => Math.abs(x - tv[i])));
      out.active = await t.bakes();
      T.project.tracks[0].mute = true; t.commit();
      out.muted = await t.bakes();
      T.project.tracks[0].mute = false; T.project.tracks[0].weight = 0.5; t.commit();

      // Live edit of a base channel under a track: the solver receives the composite of the edited value.
      await new Promise(res => { const wait = () => (T.solver.busy ? setTimeout(wait, 20) : res()); wait(); });
      const sent = [];
      T.solver._post = function (m) { sent.push(JSON.parse(JSON.stringify({ t: m.t, overrides: m.overrides }))); return Object.getPrototypeOf(this)._post.call(this, m); };
      window.__goto(f);
      await new Promise(res => { const wait = () => (T.solver.busy ? setTimeout(wait, 20) : res()); wait(); });
      sent.length = 0;
      S.liveSet(0, ID, [1, 2, 3]); S.liveSet(0, 'head.rot', [4, 5, 6]);
      await new Promise(res => setTimeout(res, 150));
      delete T.solver._post;
      const last = sent.filter(m => m.overrides && m.overrides.length === 2).pop();
      const trackValue = core.UM(T.project.tracks[0].channels[ID], [0, 0, 0], f, 'vec3');
      out.live = last ? { v: last.overrides[0].v, want: [1, 2, 3].map((x, i) => x + (trackValue[i] - x) * 0.5), mode: last.overrides[0].mode, plain: JSON.stringify(last.overrides[1].v), stored: JSON.stringify(T.live.map(o => o.v)) } : null;
      S.cancelLive();

      // Compile stages: before the tracks, after the tracks, failure.
      const seen = {}, calls = [], source = JSON.stringify(T.project);
      const yawBase = core.an(A, 'root.yaw', 11);
      const offAfter = X.addCompileStage('probe-after', (copy, ctx) => { calls.push('after'); seen.after = ctx.sample(0, ID, f); seen.when = ctx.when; seen.frames = [ctx.fps, ctx.length]; ctx.setSamples(0, 'root.yaw', [5, 6, 7], 10); ctx.setValue(0, 'hand_l.swivel', 33); });
      X.addCompileStage('probe-before', (copy, ctx) => { calls.push('before'); seen.before = ctx.sample(0, ID, f); }, { when: 'before-tracks' });
      calls.length = 0; X.invalidate();
      out.stage = { yaw: X.compositeAt(0, 'root.yaw', 11), swivel: X.compositeAt(0, 'hand_l.swivel', 3), raw: X.compositeAt(0, 'root.yaw', 11, { stages: false }) === yawBase,
        before: Math.max(...seen.before.map((x, i) => Math.abs(x - core.an(A, ID, f)[i]))), after: Math.max(...seen.after.map((x, i) => Math.abs(x - X.compositeOf(T.project, 0, ID, f)[i]))),
        order: calls.join(), when: seen.when, frames: seen.frames.join(), projectUntouched: source === JSON.stringify(T.project),
        solver: core.an(core.To(T.project, T.rigs.map(x => x.rig)).chars[0].c, 'root.yaw', 11) };
      offAfter(); X.removeCompileStage('probe-before');
      out.stage.removed = X.compositeAt(0, 'root.yaw', 11) === yawBase;
      const toasts = t.toasts.length;
      X.addCompileStage('boom', () => { throw new Error('boom'); });
      out.failure = { fallback: X.compile(T.project) === T.project, toast: t.toasts.slice(toasts).some(x => /could not be applied/.test(x) && /boom/.test(x)), solves: !!t.solve(f).chars.length };
      X.removeCompileStage('boom');
      out.failure.recovered = X.compile(T.project) !== T.project;

      // The function returned by a registration removes that registration only, however often it is called.
      const ran = [], item = { ci: 0, id: 'head.rot', v: [1, 2, 3] };
      const offFirst = X.addOverrideFilter(() => { ran.push('first'); }), offSecond = X.addOverrideFilter(() => { ran.push('second'); });
      const request = () => { ran.length = 0; T.solver.request(f, { overrides: [item] }); return ran.join(); };
      out.removers = { both: request() };
      offFirst(); offFirst();
      out.removers.afterFirst = request();
      offSecond(); offSecond();
      out.removers.afterBoth = request();
      const offOld = X.addCompileStage('twice', () => { ran.push('old'); });
      X.addCompileStage('twice', () => { ran.push('new'); });               // replaces the stage of the same name
      offOld(); ran.length = 0; X.invalidate(); X.compile(T.project);
      out.removers.stage = [...new Set(ran)].join();
      X.removeCompileStage('twice');
      T.project.tracks = []; t.commit();
      return out;
    }, kneeTap);
    const s = r.shape;
    ok('compile: tracks become ordinary channels sampled on every frame', s.copy && s.everyFrame && s.tracks.join() === '0,1' && s.worst < 1e-9 && s.span[0] <= s.sourceSpan[0] && s.span[1] >= s.sourceSpan[1] && r.state < 1e-9,
      `keys on frames ${s.span.join('..')}, linear; max error against the composite ${s.worst.toExponential(1)}`);
    ok('compile: idempotent, cached per revision, input untouched', s.cached && s.idempotent && s.untouched && s.byReference && s.otherChar && r.afterEdit < 1e-9, `cached ${s.cached}, idempotent ${s.idempotent}, project unchanged ${s.untouched}, other channels passed by reference ${s.otherChar}`);
    ok('compile: the worker and the UI thread solve the composite', r.active.threaded && r.active.diff === 0 && r.active.worker === r.active.ui && r.active.worker !== BASELINE.T_KneeTap_R_S && r.muted.worker === BASELINE.T_KneeTap_R_S && r.muted.ui === BASELINE.T_KneeTap_R_S,
      `with track ${r.active.worker} / ${r.active.ui} (difference ${r.active.diff}); muted ${r.muted.worker} = 1.1`);
    ok('compile: a live edit under a track is sent as its composite', !!r.live && r.live.mode === 'key' && Math.max(...r.live.v.map((x, i) => Math.abs(x - r.live.want[i]))) < 1e-9 && r.live.plain === '[4,5,6]' && r.live.stored === '[[1,2,3],[4,5,6]]',
      r.live ? `edited [1,2,3] -> sent [${r.live.v.map(x => fmt(x, 2)).join(', ')}]; channel without track sent as ${r.live.plain}` : 'no solve request seen');
    const g = r.stage;
    ok('compile stages run before and after the tracks', g.yaw === 6 && g.swivel === 33 && g.raw && g.before < 1e-9 && g.after < 1e-9 && g.order === 'before,after' && g.when === 'after-tracks' && g.frames === '30,48' && g.projectUntouched && g.solver === 6 && g.removed,
      `stage output root.yaw ${g.yaw}, hand_l.swivel ${g.swivel}; before-tracks sees the base, after-tracks sees the composite; removed ${g.removed}`);
    ok('compile: a failing stage falls back to the base animation with a message', r.failure.fallback && r.failure.toast && r.failure.solves && r.failure.recovered, `fallback ${r.failure.fallback}, message ${r.failure.toast}, recovered ${r.failure.recovered}`);
    const rm = r.removers;
    ok('override filters and compile stages: a remover called twice removes only its own registration', rm.both === 'first,second' && rm.afterFirst === 'second' && rm.afterBoth === '' && rm.stage === 'new',
      `filters run: ${rm.both} -> ${rm.afterFirst} -> ${rm.afterBoth || 'none'}; stage after the old remover: ${rm.stage}`);
  });

  // ---- compile: Body Follow reads channels between the integer frames -------------------------------------
  await section('compile: Body Follow', async () => {
    const r = await p.call(async arm => {
      const { T, t, core, X, api } = window.__t, out = [], ID = 'hand_r.pos';
      for (const [label, lag, smooth] of [['Follow Lag 0.05 s', 0.05, 0], ['Follow Lag 0.05 s with Path Smoothness 40 %', 0.05, 40], ['Follow Lag 0.1 s', 0.1, 0]]) {
        const src = JSON.parse(JSON.stringify(arm)), o = { label };
        src.chars[0].follow = { driver: 'hand_r', allowH: true, allowV: true, allowR: true };
        Object.assign(src.chars[0].base, { 'follow.body': 60, 'follow.torso': 50, 'follow.reach': 60, 'follow.lag': lag, 'follow.smooth': smooth });
        await api.setProject(src);
        const A = T.project.chars[0], flat = { keys: [{ f: 0, v: [0, 0, 0] }] };
        const bake = async tracks => { T.project.tracks = tracks; t.commit(); return t.bakes(); };
        const plain = await bake([]), plainBuf = T.baked.buf.slice();
        o.plain = plain.ui; o.lagFrames = lag * T.project.fps;
        // Tracks whose weight is zero on every frame: by its value, and by its weight channel.
        const zero = await bake([t.track(A, 'override', 0, { [ID]: flat, 'pelvis.pos': flat }), t.track(A, 'override', 1, { [ID]: flat, 'track.weight': { keys: [{ f: 0, v: 0 }, { f: 20, v: 0 }] } })]);
        o.zero = [zero.worker, zero.ui]; o.zeroPassed = X.compile(T.project) === T.project;
        // A half-weight override that repeats the keys of the base: the composite is the base animation.
        const same = Object.fromEntries([ID, 'pelvis.pos', 'torso.rot'].map(id => [id, JSON.parse(JSON.stringify(A.channels[id]))]));
        const half = await bake([t.track(A, 'override', 0.5, same)]), halfBuf = T.baked.buf.slice();
        const keys = X.compile(T.project).chars[0].channels[ID].keys;
        o.half = [half.worker, half.ui]; o.between = keys.filter(k => !Number.isInteger(k.f)).length; o.whole = keys.filter(k => Number.isInteger(k.f)).length;
        o.closest = Math.min(...keys.slice(1).map((k, i) => k.f - keys[i].f));
        // A live edit is written as a key on its frame (jn, as the solver does for an override): it must replace
        // the sample of that frame, so that the solver reads the edited value there.
        const edited = { base: {}, channels: { [ID]: { interp: 'linear', keys: keys.map(k => ({ ...k })) } } };
        core.jn(edited, ID, 20, [7, 8, 9]);
        o.override = core.an(edited, ID, 20).join();
        // A full-weight override with other keys, against the project whose base channel holds those keys.
        const other = JSON.parse(JSON.stringify(A.channels[ID]));
        other.keys.forEach((k, i) => { k.v = [k.v[0] + 6 * Math.sin(i), k.v[1] + 5, k.v[2] - 4 * Math.cos(i)]; });
        const full = await bake([t.track(A, 'override', 1, { [ID]: other })]), fullBuf = T.baked.buf.slice();
        const span = [other.keys[0].f, other.keys[other.keys.length - 1].f], samples = [];
        for (let f = span[0]; f <= span[1]; f++) samples.push({ f, v: X.compositeOf(T.project, 0, ID, f) });
        const base = A.channels[ID];
        A.channels[ID] = other;
        const ref = await bake([]), refBuf = T.baked.buf.slice();
        // Control: the same composite sampled on the integer frames only is not what the solver needs.
        A.channels[ID] = { keys: samples, interp: 'linear' };
        await bake([]);
        o.coarse = t.bufDiff(refBuf, T.baked.buf);
        A.channels[ID] = base;
        o.full = [full.worker, full.ui]; o.ref = ref.ui; o.parity = [zero, half, full].every(x => x.diff === 0 && x.sameIssues && x.threaded);
        o.halfDiff = t.bufDiff(plainBuf, halfBuf); o.fullDiff = t.bufDiff(refBuf, fullBuf);
        out.push(o);
      }
      return out;
    }, armDrag);
    for (const o of r.slice(0, 2)) {
      ok(`compile: tracks of weight zero do not change the bake (${o.label})`, o.zeroPassed && o.zero.every(h => h === o.plain) && o.plain !== BASELINE.T_ArmDrag_R_S, `bake ${o.zero.join(' / ')}, without tracks ${o.plain}; the project is passed on as it is`);
      ok(`compile: Body Follow sees the composite on the frames it reads (${o.label})`, o.parity && o.between > 0 && o.half.every(h => h === o.plain) && o.full.every(h => h === o.ref) && o.ref !== o.plain && o.coarse > 0.1 && o.override === '7,8,9',
        `track equal to the base ${o.half[0]} = ${o.plain}; track with other keys ${o.full[0]} = ${o.ref} (those keys as base); ${o.whole} + ${o.between} samples; integer frames alone would be off by ${fmt(o.coarse, 2)} cm`);
    }
    // 0.1 s at 30 fps is 3.0000000000000004 frames: no sample may sit next to the key of an integer frame.
    const n = r[2];
    ok(`compile: samples keep their distance from the integer frames (${n.label})`, n.parity && n.closest > 1e-6 && n.override === '7,8,9' && n.halfDiff < 1e-4 && n.fullDiff < 1e-4 && n.zero.every(h => h === n.plain),
      `lag ${n.lagFrames} frames; closest samples ${n.closest} frames apart; a live edit on a frame is read back as ${n.override}; bake difference ${n.halfDiff} and ${n.fullDiff} cm`);
  });

  // ---- revision counter and bake freshness -----------------------------------------------------------
  await section('revision', async () => {
    const r = await p.call(async (knee, arm) => {
      const { T, t, S, X, e, api } = window.__t, out = {}, exp = e.io.exp, revs = [X.rev];
      const fresh = () => exp.bakeIsCurrent(), edit = v => { T.project.chars[0].base['hand_l.swivel'] = v; t.commit(); revs.push(X.rev); };
      await api.setProject(knee); revs.push(X.rev);
      exp.exportOptions.step = 1;
      await exp.bake(); out.baked = fresh();
      edit(11); out.afterEdit = fresh();
      await exp.bake(); out.rebaked = fresh();
      S.undo(); revs.push(X.rev); out.afterUndo = fresh();
      await exp.bake();
      S.redo(); revs.push(X.rev); out.afterRedo = fresh();
      // 1.1 compared the undo index, which repeats: bake, undo, another edit.
      await exp.bake(); const index = T.hIndex;
      S.undo(); revs.push(X.rev); edit(22);
      out.sameIndex = { index: T.hIndex === index, fresh: fresh() };
      // ... and a project opened after the bake starts at index 0 again.
      await api.setProject(knee); revs.push(X.rev); await exp.bake(); const zero = T.hIndex;
      await api.setProject(arm); revs.push(X.rev);
      out.opened = { index: T.hIndex === zero, fresh: fresh() };
      // An edit made while the bake runs.
      const running = exp.bake(); edit(33); await running;
      out.during = fresh();
      api.validate({ step: 1 }); out.validate = fresh();
      exp.exportOptions.step = 2; out.otherStep = fresh(); exp.exportOptions.step = 1;
      out.monotonic = revs.every((v, i) => i === 0 || v > revs[i - 1]);
      out.revs = revs.length;
      return out;
    }, kneeTap, armDrag);
    ok('revision counter grows on commit, undo, redo and project replacement', r.monotonic, `${r.revs} revisions`);
    ok('bake freshness: stale after edit, undo and redo', r.baked && !r.afterEdit && r.rebaked && !r.afterUndo && !r.afterRedo && r.validate && !r.otherStep, `bake ${r.baked}, edit ${r.afterEdit}, rebake ${r.rebaked}, undo ${r.afterUndo}, redo ${r.afterRedo}`);
    ok('stale bake fixed: same undo index, opened project, edit during the bake', r.sameIndex.index && !r.sameIndex.fresh && r.opened.index && !r.opened.fresh && !r.during,
      `undo + edit (same index ${r.sameIndex.index}) current ${r.sameIndex.fresh}; opened project (same index ${r.opened.index}) current ${r.opened.fresh}; edit during bake current ${r.during}`);
  });

  // ---- sanitising -------------------------------------------------------------------------------------
  await section('sanitise', async () => {
    const src = JSON.parse(JSON.stringify(kneeTap)), A = src.chars[0].id;
    src.version = 2;
    src.chars[0].channels['fk.spine_02.rot'] = { keys: [{ f: 1, v: [1, 2, 3] }, { f: 2, v: [1, 2] }] };
    src.chars[0].channels['ikfk.arm_l'] = { keys: [{ f: 0, v: 'x' }] };
    src.chars[0].base['fk.head.rot'] = [1, 2, 3];
    src.chars[0].base['fk.neck_01.rot'] = 'bad';
    src.tracks = [
      { id: 'ok', name: 'Kept', char: A, mode: 'additive', weight: 0.25, targets: ['hand_r.pos', 'nope'], channels: { 'hand_r.pos': { keys: [{ f: 3, v: [1, 2, 3] }, { f: 1, v: [0, 0, 0] }] } }, note: 'kept note' },
      { id: 'x', char: 'nobody', channels: {} }, null, 7,
      { char: A, weight: 7, custom: 42, channels: { 'nope.zz': { keys: [{ f: 1, v: 1 }] }, 'hand_r.pos': { keys: [{ f: 1, v: [1, 2, 3] }, { f: 2, v: 'x' }, { f: 'a', v: [0, 0, 0] }] }, 'root.yaw': { keys: [] } } },
    ];
    src.notifies = [{ id: 'n1', f: 12, dur: 3, name: 'Hit', track: 'Notifies', class: '', payload: { a: 1 }, color: '#fff', extra: 'keep', char: 'nobody' }, { f: 'bad' }, { f: 5.4, dur: -2 }];
    src.drivers = { groups: [
      { id: 'g1', name: 'G', enabled: true, char: A, script: 'x = 1', scriptEnabled: true, trusted: true,
        primitives: [{ id: 'p1', name: 'R', type: 'rotator', anchor: { bone: 'hand_l', pos: [1, 2, 3] }, orient: [0, 0, 0], size: 20, axis: 'y', range: [-90, 90], value: 0,
          assign: [{ target: 'fk.spine_02.rot', component: 1, scale: 1, offset: 0, from: 'value' }, { target: 'nope', component: 0 }] }, { type: 'cube' }],
        channels: { 'prim.p1': { keys: [{ f: 0, v: 0 }, { f: 10, v: 45 }] }, 'prim.zz': { keys: [{ f: 0, v: 1 }] } } },
      { char: 'nobody' }] };
    const r = await p.call(async project => {
      const { T, t, api } = window.__t, n = t.toasts.length;
      await api.setProject(project);
      const q = JSON.parse(JSON.stringify(T.project));
      return { tracks: q.tracks, notifies: q.notifies, drivers: q.drivers, version: q.version, fk: q.chars[0].channels['fk.spine_02.rot'], blend: q.chars[0].channels['ikfk.arm_l'] === undefined,
        base: [q.chars[0].base['fk.head.rot'], q.chars[0].base['fk.neck_01.rot'] === undefined], warned: t.toasts.slice(n).some(x => /Invalid layer data was removed/.test(x)) };
    }, src);
    const [t1, t2] = r.tracks, g = r.drivers.groups[0] || {};
    ok('sanitise: tracks', r.tracks.length === 2 && t1.id === 'ok' && t1.mode === 'additive' && t1.weight === 0.25 && t1.note === 'kept note' && t1.targets.join() === 'hand_r.pos' && t1.channels['hand_r.pos'].keys.map(k => k.f).join() === '1,3'
      && t2.custom === 42 && t2.weight === 1 && t2.mode === 'override' && t2.enabled === true && typeof t2.id === 'string' && Object.keys(t2.channels).join() === 'hand_r.pos' && t2.channels['hand_r.pos'].keys.length === 1,
      `${r.tracks.length} of 5 kept; keys sorted; invalid channels and keys dropped; unknown fields kept`);
    ok('sanitise: notifies, drivers, FK channels', r.notifies.length === 2 && r.notifies[0].f === 5 && r.notifies[0].dur === 0 && r.notifies[0].name === 'Notify' && r.notifies[1].extra === 'keep' && r.notifies[1].char === undefined && r.notifies[1].payload.a === 1
      && r.drivers.groups.length === 1 && g.trusted === false && g.script === 'x = 1' && g.primitives.length === 1 && g.primitives[0].assign.length === 1 && Object.keys(g.channels).join() === 'prim.p1'
      && r.fk.keys.length === 1 && r.blend && r.base[0].join() === '1,2,3' && r.base[1] && r.version === 2 && r.warned,
      `${r.notifies.length} of 3 notifies, ${r.drivers.groups.length} of 2 driver groups (trusted ${g.trusted}), FK keys ${r.fk.keys.length} of 2; the user is told`);
  });

  // ---- carrying the 1.2 data --------------------------------------------------------------------------
  let decorated = null;
  await section('carry: library', async () => {
    const r = await p.call(async knee => {
      const { T, t, e, api } = window.__t, out = {}, lib = e.io.clips.library;
      await api.setProject(knee);
      t.decorate();
      out.project = api.project();
      out.snap = t.extras();
      api.saveToLibrary('X12 clip');
      const saved = () => lib.user.find(c => c.name === 'X12 clip');
      out.clip = { tracks: saved().tracks.map(x => x.char), notifies: saved().notifies.map(x => x.char), groups: saved().drivers.groups.map(x => x.char) };
      // Quick Load of a clip without 1.2 data must leave nothing behind.
      e.io.clips.quickLoad(lib.builtin[0]);
      out.stale = t.extras();
      e.io.clips.quickLoad(saved());
      out.back = t.extras(); out.ids = T.project.tracks.map(x => x.id).join(); out.chars = T.project.tracks.map(x => x.char).join();
      e.io.clips.quickLoad(lib.builtin[0]);
      e.io.clips.quickLoad(saved(), { asCopy: true });
      out.copy = t.extras(); out.copyName = T.project.name;
      // The same clip on a 60 fps timeline, then the timeline rescaled back to 30 fps.
      e.io.clips.quickLoad(lib.builtin[0]);
      T.project.fps = 60; t.commit();
      e.io.clips.quickLoad(saved());
      out.at60 = t.extras(); out.length60 = T.project.length;
      api.setTiming({ fps: 30, keep: 'duration' });            // Clip timing: Keep duration (rescale key times)
      out.at30 = t.extras(); out.fps = T.project.fps;
      // A project file imported as a clip, made on this character and on one of twice the size.
      const scale = T.rigs[0].rig.scale, file = k => new File([JSON.stringify({ ...out.project, scale: scale * k })], 'X12 file.motion.json', { type: 'application/json' });
      const clips = await e.io.clipIo.clipsFromFile(file(1), 0);
      e.io.clips.quickLoad(lib.builtin[0]);
      e.io.clips.quickLoad(clips[0]);
      out.fromFile = t.extras(); out.fileClips = clips.length;
      e.io.clips.quickLoad((await e.io.clipIo.clipsFromFile(file(2), 0))[0]);
      out.halved = t.extras();
      // A wrestler that receives a character of another size (called by the character import).
      await api.setProject(out.project);
      window.EXT12.rescaleChar(T.project.chars[0], 2);
      out.rescaled = t.extras();
      await api.setProject(out.project);
      return out;
    }, kneeTap);
    decorated = r.project;
    const empty = x => x.tracks.length === 0 && x.notifies.length === 0 && x.drivers.length === 0 && x.fk.every(c => Object.keys(c.channels).length === 0 && Object.keys(c.base).length === 0);
    ok('carry: saved in a library clip and restored by Quick Load', r.clip.tracks.join() === '0,1' && r.clip.notifies[0] === 0 && r.clip.groups.join() === '0' && !differs(r.snap, r.back) && r.ids !== 'tA,tB' && r.chars === 'A,B',
      differs(r.snap, r.back) || `${r.back.tracks.length} tracks, ${r.back.notifies.length} notifies, ${r.back.drivers.length} driver group, FK on ${r.back.fk.filter(c => Object.keys(c.channels).length).length} wrestlers`);
    ok('carry: Quick Load leaves no data of the previous clip', empty(r.stale), `tracks ${r.stale.tracks.length}, notifies ${r.stale.notifies.length}, driver groups ${r.stale.drivers.length}, FK ids ${r.stale.fk.map(c => Object.keys(c.channels).length + Object.keys(c.base).length).join('+')}`);
    ok('carry: Open Copy', !differs(r.snap, r.copy) && r.copyName === 'X12 clip copy', differs(r.snap, r.copy) || r.copyName);
    const frames = x => [x.fk[0].channels['fk.spine_02.rot'].keys.map(k => k.f), x.tracks[0].channels['hand_r.pos'].keys.map(k => k.f), x.tracks[0].channels['track.weight'].keys.map(k => k.f),
      x.notifies.map(n => [n.f, n.dur]), x.drivers[0].channels['prim.p1'].keys.map(k => k.f)].map(v => v.join()).join(' | ');
    ok('carry: retimed from 30 to 60 fps', frames(r.at60) === '20,60 | 20,60 | 20,60 | 30,8,60,0 | 20,60' && r.length60 === 96, frames(r.at60));
    ok('carry: timeline frame rate rescale', r.fps === 30 && !differs(r.snap, r.at30), differs(r.snap, r.at30) || frames(r.at30));
    ok('carry: project file imported as a clip', r.fileClips === 1 && !differs(r.snap, r.fromFile), differs(r.snap, r.fromFile) || 'tracks, notifies, drivers and FK channels restored');
    const h = r.halved, prim = h.drivers[0].primitives[0];
    ok('carry: distances follow the size of the character', h.tracks[0].channels['hand_r.pos'].keys[0].v.join() === '5,50,10' && h.fk[1].channels['fk.pelvis.pos'].keys[1].v.join() === '1,0,0'
      && h.fk[0].channels['fk.spine_02.rot'].keys[1].v.join() === '20,10,5' && h.tracks[0].channels['fk.calf_l.rot'].keys[0].v.join() === '5,0,0' && prim.anchor.pos.join() === '0.5,1,1.5' && prim.size === 10,
      `clip of a character twice as large: hand target ${h.tracks[0].channels['hand_r.pos'].keys[0].v.join(' ')}, pelvis offset ${h.fk[1].channels['fk.pelvis.pos'].keys[1].v.join(' ')}, rotations unchanged`);
    const z = r.rescaled;
    ok('carry: a new character of another size rescales the tracks of its wrestler', z.tracks[0].channels['hand_r.pos'].keys[0].v.join() === '20,200,40' && z.tracks[0].channels['fk.calf_l.rot'].keys[0].v.join() === '5,0,0'
      && z.tracks[0].channels['track.weight'].keys[0].v === 100 && !differs(r.snap.tracks[1], z.tracks[1]), `hand target ${z.tracks[0].channels['hand_r.pos'].keys[0].v.join(' ')}; rotations, weights and the other wrestler unchanged`);
  });

  await section('carry: insert', async () => {
    const r = await p.call(async project => {
      const { T, t, X, e, api } = window.__t, out = {}, lib = e.io.clips.library;
      await api.setProject(project);
      // A notify state that spans the insert frame.
      T.project.notifies[0].f = 18; T.project.notifies[0].dur = 6; t.commit();
      const before = api.project(), n = 20, clip = lib.user.find(c => c.name === 'X12 clip'), len = Math.round(clip.length);
      window.__goto(n);
      e.io.clips.insertClip(clip);
      const q = T.project, A = q.chars[0];
      const v = k => `${k.f}:${[].concat(k.v).map(x => +x.toFixed(3)).join(' ')}`;
      out.len = [len, q.length, before.length];
      out.spine = A.channels['fk.spine_02.rot'].keys.map(v).join(',');
      out.own = [q.tracks[0].channels['hand_r.pos'].keys.map(k => k.f).join(), q.tracks[0].channels['track.weight'].keys.map(k => k.f).join()];
      out.count = [q.tracks.length, q.notifies.length, q.drivers.groups.length];
      const ins = q.tracks[2];
      out.inserted = { name: ins.name, char: ins.char, keys: ins.channels['hand_r.pos'].keys.map(k => k.f).join(), id: ins.id !== 'tA',
        weights: [n - 1, n, n + 10, n + 30, n + len, n + len + 1].map(f => +X.trackWeight(ins, f).toFixed(4)).join() };
      out.notifies = q.notifies.map(m => `${m.name}@${m.f}+${m.dur}`).join(',');
      out.groups = q.drivers.groups.map(g => g.channels['prim.p1'].keys.map(k => k.f).join()).join(' | ');
      out.frames = q.drivers.groups.map(g => JSON.stringify(g.frames === undefined ? null : g.frames)).join(' | ');
      // Outside the inserted frames the composite is the one of the timeline before the insert.
      const old = { ...q, tracks: q.tracks.slice(0, 2) };
      let outside = 0;
      for (let f = 0; f <= q.length; f++) if (f < n || f > n + len) outside = Math.max(outside, ...X.compositeOf(q, 0, 'hand_r.pos', f).map((x, i) => Math.abs(x - X.compositeOf(old, 0, 'hand_r.pos', f)[i])));
      out.outside = outside;
      out.inside = Math.max(...X.compositeOf(q, 0, 'hand_r.pos', n + 10).map((x, i) => Math.abs(x - X.compositeOf(old, 0, 'hand_r.pos', n + 10)[i])));
      out.ikfk = [A.channels['ikfk.arm_l'] ? A.channels['ikfk.arm_l'].keys.map(v).join(',') : 'base ' + A.base['ikfk.arm_l']];
      return out;
    }, decorated);
    const [len] = r.len, s = len + 1;
    // The layers of the timeline hold their values on both sides of the inserted frames 20 .. 20 + len:
    // keys on 19 and (the old 20) on 20 + s; the track is off there (weight keys 19, 20, 20 + s) and the
    // group acts outside them, the group of the clip on them only.
    ok('carry: Insert shifts the timeline data and adds the data of the clip', r.len[1] === r.len[2] + s && r.own.join('|') === `10,19,${20 + s},${30 + s}|10,19,20,${20 + s},${30 + s}` && r.count.join() === '4,4,2'
      && r.spine.includes(`${30 + s}:20 10 5`) && r.spine.includes('50:20 10 5') && r.spine.startsWith('10:0 0 0') && r.notifies === `Left foot plant@18+${6 + s},Left foot plant@35+4,Impact@50+0,Impact@${30 + s}+0`
      && r.groups === `10,19,${20 + s},${30 + s} | 30,50` && r.frames === `[[0,19],[${20 + s},null]] | [[20,${20 + len}]]`,
      `length ${r.len[2]} -> ${r.len[1]}; spine keys ${r.spine}; track keys ${r.own.join(' / ')}; notifies ${r.notifies}; driver keys ${r.groups}; group frames ${r.frames}`);
    ok('carry: tracks of an inserted clip act only on the inserted frames', r.inserted.name === 'Left reach' && r.inserted.char === 'A' && r.inserted.id && r.inserted.keys === '30,50' && r.inserted.weights === '0,0.5,0.5,0.25,0.25,0' && r.outside < 1e-9 && r.inside > 0.1,
      `weight on frames 19, 20, 30, 50, ${20 + len}, ${21 + len}: ${r.inserted.weights}; composite outside changed by ${r.outside.toExponential(1)}`);
  });

  await section('carry: clip for one wrestler', async () => {
    const r = await p.call(async knee => {
      const { T, t, X, e, api } = window.__t, out = {}, lib = e.io.clips.library;
      await api.setProject(knee);
      const q = T.project, A = q.chars[0], B = q.chars[1];
      B.channels['fk.spine_02.rot'] = { keys: [{ f: 30, v: [0, 0, 0] }, { f: 40, v: [5, 0, 0] }] };
      const layer = (id, c) => ({ id, name: id, char: c.id, enabled: true, mute: false, solo: false, locked: false, mode: 'override', weight: 1, targets: ['hand_l.pos'], color: '#fff',
        channels: { 'hand_l.pos': { keys: [{ f: 30, v: [10, 100, 20] }, { f: 40, v: [12, 90, 25] }] } } });
      const group = (id, c) => ({ id, name: id, enabled: true, char: c.id, script: '', scriptEnabled: true, trusted: false,
        primitives: [{ id: 'p' + id, name: 'R', type: 'rotator', anchor: { pos: [0, 0, 0] }, orient: [0, 0, 0], size: 20, axis: 'y', range: [-90, 90], value: 0, assign: [] }], channels: { ['prim.p' + id]: { keys: [{ f: 30, v: 0 }, { f: 40, v: 45 }] } } });
      q.tracks = [layer('ta', A), layer('tb', B)];
      q.drivers = { groups: [group('ga', A), group('gb', B)] };
      q.notifies = [{ id: 'nb', f: 30, dur: 0, name: 'B event', track: 'Notifies', class: '', payload: {}, color: '#f59e0b', char: B.id }];
      t.commit();
      const project = api.project();
      // A clip with data for wrestler A only, as the animation import makes for a single character.
      api.saveToLibrary('X12 both');
      const full = JSON.parse(JSON.stringify(lib.user.find(c => c.name === 'X12 both')));
      const one = { ...full, name: 'X12 one', length: 10, chars: [full.chars[0], null], contacts: [], markers: [], tracks: [], notifies: [], drivers: { groups: [] } };
      for (const id of Object.keys(one.chars[0].channels)) one.chars[0].channels[id].keys = one.chars[0].channels[id].keys.filter(k => k.f <= 10);
      const frames = keys => keys.map(k => k.f).join();
      const state = () => { const p2 = T.project, b = p2.chars[1], tr = id => p2.tracks.find(x => x.id === id), gr = id => p2.drivers.groups.find(x => x.id === id);
        return { length: p2.length, aBase: frames(p2.chars[0].channels['hand_r.pos'].keys), bBase: frames(b.channels['hand_r.pos'].keys), bFk: frames(b.channels['fk.spine_02.rot'].keys),
          ta: tr('ta') ? frames(tr('ta').channels['hand_l.pos'].keys) : 'gone', tb: tr('tb') ? frames(tr('tb').channels['hand_l.pos'].keys) : 'gone',
          ga: gr('ga') ? frames(gr('ga').channels['prim.pga'].keys) : 'gone', gb: gr('gb') ? frames(gr('gb').channels['prim.pgb'].keys) : 'gone', notifies: p2.notifies.map(n => `${n.name}@${n.f}`).join(),
          bComposite: [30, 35, 40].map(f => X.compositeOf(p2, 1, 'hand_l.pos', f).map(x => +x.toFixed(4)).join(' ')).join(' | ') }; };
      out.before = state();
      window.__goto(10);
      e.io.clips.insertClip(one);
      out.inserted = state();
      await api.setProject(project);
      e.io.clips.quickLoad(one);
      out.loaded = state();
      for (const name of ['X12 both']) { const i = lib.user.findIndex(c => c.name === name); if (i >= 0) lib.user.splice(i, 1); }
      return out;
    }, kneeTap);
    const b = r.before, i = r.inserted, l = r.loaded;
    ok('carry: Insert of a clip for one wrestler shifts the layers of that wrestler only', i.length === b.length + 11 && i.aBase !== b.aBase && i.ta === '41,51' && i.ga === '41,51' && i.bBase === b.bBase && i.bFk === '30,40' && i.tb === '30,40' && i.gb === '30,40'
      && i.bComposite === b.bComposite && i.notifies === 'B event@41',
      `wrestler A: track keys ${b.ta} -> ${i.ta}, driver keys ${b.ga} -> ${i.ga}; wrestler B: FK keys ${i.bFk}, track keys ${i.tb}, driver keys ${i.gb}, composite unchanged ${i.bComposite === b.bComposite}; notify ${i.notifies}`);
    ok('carry: Quick Load of a clip for one wrestler keeps the layers of the other wrestler', l.length === 10 && l.ta === 'gone' && l.ga === 'gone' && l.bBase === b.bBase && l.bFk === '30,40' && l.tb === '30,40' && l.gb === '30,40' && l.bComposite === b.bComposite && l.notifies === 'B event@30',
      `wrestler A: track ${l.ta}, driver group ${l.ga}; wrestler B: track keys ${l.tb}, driver keys ${l.gb}, composite unchanged ${l.bComposite === b.bComposite}; notifies ${l.notifies || 'none'} (the notify of wrestler B stays)`);
  });

  await section('carry: mirror', async () => {
    const r = await p.call(async project => {
      const { T, t, X, api, e } = window.__t, out = {};
      await api.setProject(project);
      // Values with more than four decimals, as the conversion between characters of different size leaves them.
      const long = [1.234567, -2.345678, 3.456789];
      T.project.chars[0].channels['fk.pelvis.pos'] = { keys: [{ f: 0, v: long }, { f: 20, v: [0.000001, 0, -7.654321] }] };
      T.project.chars[0].base['fk.root.pos'] = [0.111111, 0, 0.999999];
      T.project.chars[1].channels['fk.thigh_l.rot'] = { keys: [{ f: 5, v: long }] };
      T.project.tracks[1].channels['fk.pelvis.pos'] = { keys: [{ f: 0, v: long }] };
      t.commit();
      const once = api.mirrorProject(api.project()), twice = api.mirrorProject(once, { rename: true });
      out.long = [once.chars[0].channels['fk.pelvis.pos'].keys[0].v, once.chars[0].base['fk.root.pos'], once.chars[1].channels['fk.thigh_r.rot'].keys[0].v, once.tracks[1].channels['fk.pelvis.pos'].keys[0].v].map(v => v.join(' ')).join(' | ');
      out.once = { fk: once.chars.map(c => Object.keys(c.channels).filter(X.isExtId).sort().join()), base: once.chars[0].base['ikfk.arm_r'], stale: once.chars[0].base['ikfk.arm_l'] === undefined,
        track: [once.tracks[0].name, once.tracks[0].targets.join(), Object.keys(once.tracks[0].channels).sort().join(), once.tracks[1].channels['root.yaw'].keys.map(k => k.v).join()],
        notifies: once.notifies.map(n => n.name).join(), group: once.drivers.groups[0].name, prim: once.drivers.groups[0].primitives[0] };
      out.twice = twice; out.original = api.project();
      // The solved pose of the mirrored clip is the reflection of the original pose.
      const J = Object.keys(t.solve(0).chars[0].pos), frames = [0, 12, 20, 30, 44];
      const a = frames.map(f => t.solve(f));
      e.ext.mirrorCurrent();
      const m = frames.map(f => t.solve(f));
      let flip = 0, worst = 'every joint';
      frames.forEach((f, k) => { for (const ci of [0, 1]) for (const j of J) { const o = a[k].chars[ci].pos[j], q = m[k].chars[ci].pos[X.mirrorBone(j, ci)]; const d = Math.hypot(o[0] + q[0], o[1] - q[1], o[2] - q[2]); if (d > flip) { flip = d; worst = `${j} of wrestler ${ci} on frame ${f}`; } } });
      out.flip = flip; out.worst = worst;
      e.ext.mirrorCurrent();
      const back = frames.map(f => t.solve(f));
      out.back = Math.max(...frames.map((f, k) => Math.max(...[0, 1].map(ci => Math.max(...J.map(j => t.dist(a[k].chars[ci].pos[j], back[k].chars[ci].pos[j])))))));
      out.motion = Math.max(...J.map(j => t.dist(a[2].chars[0].pos[j], a[0].chars[0].pos[j])));
      return out;
    }, decorated);
    const o = r.once, prim = o.prim;
    ok('carry: mirror swaps the sides of FK channels, tracks, notifies and drivers',
      o.fk[0] === 'fk.pelvis.pos,fk.spine_02.rot,fk.upperarm_l.rot' && o.fk[1] === 'fk.pelvis.pos,fk.thigh_r.rot' && o.base === 40 && o.stale && o.track.join('|') === 'Right reach|hand_l.pos,fk.calf_r.rot|fk.calf_r.rot,hand_l.pos,track.weight|0,-10'
      && o.notifies === 'Right foot plant,Impact' && o.group === 'Left arm rig' && prim.name === 'Elbow R' && prim.anchor.bone === 'hand_r' && prim.anchor.pos.join() === '-1,2,3' && prim.assign[0].target === 'fk.lowerarm_r.rot',
      `wrestler A: ${o.fk[0]}; track "${o.track[0]}" targets ${o.track[1]}; notifies ${o.notifies}; primitive "${prim.name}" on ${prim.anchor.bone}`);
    const d = differs(r.original, r.twice, 0);
    ok('carry: mirror twice restores the project exactly', !d && r.long === '-1.234567 -2.345678 3.456789 | -0.111111 0 0.999999 | 1.234567 2.345678 -3.456789 | -1.234567 -2.345678 3.456789', d || `identical; values of six decimals mirrored without rounding: ${r.long}`);
    ok('carry: the mirrored clip solves to the reflected pose', r.flip < 0.01 && r.back < 1e-3 && r.motion > 1, `max deviation ${fmt(r.flip, 5)} cm (${r.worst}); mirrored back ${fmt(r.back, 6)} cm`);
  });

  // ---- second tab: clone, shared clipboard, shared store ---------------------------------------------------
  await section('second tab', async () => {
    const url = await p.call(async project => {
      const { e, api } = window.__t;
      await api.setProject(project);
      const open0 = window.open;
      let opened = null;
      window.open = u => { opened = u; return {}; };
      const name = e.ext.cloneToTab('Clone 12');
      window.open = open0;
      return name === 'Clone 12' ? opened : null;
    }, decorated);
    p2 = await openEditor(b, url);
    const c = await p2.call(() => ({ name: window.__t.T.project.name, extras: window.__t.extras(), trusted: window.__t.T.project.drivers.groups.map(g => g.trusted).join(), ids: window.__t.T.project.tracks.map(x => x.id).join(), tab: window.__t.api.tab }));
    const want = await p.call(() => window.__t.extras());
    ok('carry: clone to a new tab', c.name === 'Clone 12' && !differs(want, c.extras) && c.trusted === 'false' && c.ids === 'tA,tB', differs(want, c.extras) || `"${c.name}" opened with ${c.extras.tracks.length} tracks, ${c.extras.notifies.length} notifies, ${c.extras.drivers.length} driver group`);

    const stamp = await p.call(key => { window.__goto(30); window.__t.e.ext.copyFrame(true); return JSON.parse(localStorage.getItem(key)).keys.at; }, CLIPBOARD);
    await p2.waitFor(`(()=>{try{return JSON.parse(localStorage.getItem(${JSON.stringify(CLIPBOARD)})).keys.at===${stamp}}catch{return false}})()`, { timeout: 20000 });
    const pasted = await p2.call(() => {
      const { T, t, S } = window.__t, A = T.project.chars[0];
      delete A.channels['fk.spine_02.rot']; delete A.base['ikfk.arm_l']; t.commit();
      window.__goto(40); S.pasteKeys(false);
      const ch = A.channels['fk.spine_02.rot'], blend = A.channels['ikfk.arm_l'];
      return { spine: ch ? ch.keys.map(k => `${k.f}:${k.v.join(' ')}`).join() : 'missing', blend: blend ? blend.keys.map(k => `${k.f}:${k.v}`).join() : 'missing' };
    });
    ok('carry: shared clipboard pastes FK keys in another tab', pasted.spine === '40:20 10 5' && pasted.blend === '40:40', `fk.spine_02.rot ${pasted.spine}; ikfk.arm_l ${pasted.blend}`);

    await p2.call(() => { window.__got = []; window.EXT12.sharedStore('motion-editor.test12', { label: 'test data' }).on((value, info) => window.__got.push({ value, remote: info.remote })); });
    const local = await p.call(() => {
      const s = window.EXT12.sharedStore('motion-editor.test12', { label: 'test data' }), got = [];
      const off = s.on((value, info) => got.push({ value, remote: info.remote }));
      const stored = s.set({ a: 1, list: [1, 2] });
      off(); s.set({ a: 2 });
      return { stored, value: s.get(), got, same: window.EXT12.sharedStore('motion-editor.test12') === s };
    });
    await p2.waitFor('window.__got.some(x => x.value && x.value.a === 2)', { timeout: 20000 });
    const remote = await p2.call(() => ({ got: window.__got, value: window.EXT12.sharedStore('motion-editor.test12').get() }));
    ok('sharedStore: a value set in one tab reaches the other', local.stored && local.value.a === 2 && local.got.length === 1 && local.got[0].remote === false && local.got[0].value.a === 1 && local.same
      && remote.value.a === 2 && remote.got.every(x => x.remote === true), `local listener ${JSON.stringify(local.got)}; other tab received ${remote.got.length} change${remote.got.length === 1 ? '' : 's'}, reads ${JSON.stringify(remote.value)}`);
    const quota = await p.call(() => {
      const { t } = window.__t, s = window.EXT12.sharedStore('motion-editor.test12'), n = t.toasts.length, set0 = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); };
      let stored;
      try { stored = s.set({ a: 3 }); } finally { Storage.prototype.setItem = set0; }
      const told = t.toasts.slice(n).filter(x => /storage is full/.test(x) && /test data/.test(x)).length;
      s.remove();
      return { stored, told, value: s.get() };
    });
    ok('sharedStore: a full storage is reported, not ignored', quota.stored === false && quota.told === 1 && quota.value === null, `set() returned ${quota.stored}; messages shown ${quota.told}`);
  });

  // ---- events, bones, sides ---------------------------------------------------------------------------------
  await section('helpers', async () => {
    const r = await p.call(async knee => {
      const { X, api, t } = window.__t, out = {}, seen = [];
      await api.setProject(knee);
      const error0 = console.error; let errors = 0; console.error = () => { errors++; };
      const off = X.on('test-event', (a, b2) => seen.push(`first ${a} ${b2}`));
      X.on('test-event', () => { throw new Error('listener failed'); });
      X.on('test-event', a => seen.push(`third ${a}`));
      X.emit('test-event', 1, 2); off(); X.emit('test-event', 3);
      console.error = error0;
      out.events = seen.join('; '); out.errors = errors;
      let revSeen = 0; const offRev = X.on('rev', () => revSeen++); t.commit(); offRev(); out.rev = revSeen;
      const b = X.bones(0);
      out.bones = { n: b.names.length, root: b.parents[b.index.root], hand: b.names[b.parents[b.index.hand_r]], rest: b.rest.pos.length === b.names.length && b.rest.quat[0].length === 4,
        kind: ['root', 'spine_02', 'clavicle_l', 'calf_r', 'head'].map(n => b.kind[b.index[n]]).join(), limb: ['upperarm_l', 'hand_r', 'thigh_l', 'ball_r', 'head'].map(n => String(b.limb[b.index[n]])).join(),
        translate: b.names.filter((n, i) => b.translate[i]).join(), none: X.bones(7) };
      out.owner = ['hand_r', 'lowerarm_l', 'calf_r', 'spine_02', 'head', 'pelvis', 'root', 'clavicle_l', 'nope'].map(n => String(X.boneControl(n, 0))).join();
      out.sides = [X.swapSide('fk.upperarm_l.rot'), X.swapSide('hand_r'), X.swapSide('head'), X.mirrorBone('calf_l', 0), X.mirrorBone('head', 0), X.mirrorId('fk.foot_r.rot', 0), X.mirrorId('ikfk.leg_l', 0), X.mirrorId('hand_l.pos', 0), X.mirrorId('track.weight', 0)].join();
      out.values = [X.mirrorValue('root.yaw', 10, 0), X.mirrorValue('ikfk.arm_l', 70, 0), X.mirrorValue('hand_l.pos', [1, 2, 3], 0).join(' ')].join();
      const ax = X.boneAxes;
      out.axes = [ax.order, ax.rotFrame, ax.posFrame, JSON.stringify(ax.angle('spine_02', 'yaw', 0)), JSON.stringify(ax.angle('pelvis', 'pitch', 0)), JSON.stringify(ax.angle('root', 'yaw', 0)),
        JSON.stringify(ax.axis('hand_r', 'x', 0)), JSON.stringify(ax.axis('spine_01', 'z', 0)), String(ax.angle('head', 'spin', 0))].join(' ');
      return out;
    }, kneeTap);
    ok('events: on, emit, unsubscribe; a failing listener does not stop the others', r.events === 'first 1 2; third 1; third 3' && r.errors === 2 && r.rev >= 1, `${r.events}; ${r.errors} errors reported on the console`);
    const bn = r.bones;
    ok('bones(ci): names, parents, rest pose, classes', bn.n === 23 && bn.root === -1 && bn.hand === 'lowerarm_r' && bn.rest && bn.kind === 'root,trunk,trunk,limb,trunk' && bn.limb === 'arm_l,arm_r,leg_l,leg_r,null' && bn.translate === 'root,pelvis' && bn.none === null,
      `${bn.n} bones; kinds ${bn.kind}; limbs ${bn.limb}; offsets on ${bn.translate}`);
    ok('boneControl, swapSide, mirror helpers', r.owner === 'hand_r.pos,hand_l.pos,foot_r.pos,torso.rot,head.rot,pelvis.pos,root.pos,hand_l.shrug,null'
      && r.sides === 'fk.upperarm_r.rot,hand_l,head,calf_r,head,fk.foot_l.rot,ikfk.leg_r,hand_r.pos,track.weight' && r.values === '-10,70,-1 2 3', `owners ${r.owner}; mirrored ${r.sides}`);
    ok('boneAxes documents the FK convention', r.axes === 'YXZ bone parent {"id":"fk.spine_02.rot","component":1} {"id":"pelvis.rot","component":0} {"id":"root.yaw","component":null} {"id":"hand_r.pos","component":0} {"id":"fk.spine_01.pos","component":2} null', r.axes);
  });

  // ---- timeline lanes -----------------------------------------------------------------------------------------
  await section('timeline', async () => {
    const setup = await p.call(async knee => {
      const { T, t, X, e, api, core } = window.__t, tl = e.tl;
      await api.setProject(knee);
      document.querySelector('[data-tab="animate"]').click();
      t.keys(0, 'fk.spine_02.rot', [{ f: 10, v: [0, 0, 0] }, { f: 30, v: [20, 10, 5] }]);
      t.keys(0, 'ikfk.arm_r', [{ f: 30, v: 100 }]);
      t.commit();
      const log = window.__lane = { draws: [], events: [] };
      X.timelineLanes.add({ id: 'probe', order: 3, rows: () => [{ at: 'top', label: 'Probe lane', tag: 7 }, { at: 1, label: 'After B' }, { at: 'contacts', label: 'Above contacts' }, { at: 'bottom', label: 'Last' }],
        draw(g, row, geom) { log.draws.push({ label: row.label, tag: row.tag, y: geom.y, h: geom.h, x10: geom.x(10), left: geom.left }); },
        down(ev, hit) { log.events.push(`down ${hit.row.label} ${hit.frame} ${hit.inLabel}`); return hit.row.label === 'Probe lane'; },
        move(ev, hit) { if (!log.events[log.events.length - 1].startsWith('move')) log.events.push(`move ${hit.frame}`); },
        up(ev, hit) { log.events.push(`up ${hit.frame}`); } });
      window.__goto(5); tl.vscroll = 0; tl.draw();
      const rows = tl.rows.map(x => `${x.type}:${x.label}`), rect = tl.cv.getBoundingClientRect();
      const fkRow = tl.rows.findIndex(x => x.lane && x.lane.id === 'fk');
      return { rows, rect: [rect.left, rect.top], top: tl.rowY(0), x10: tl.x(10), x20: tl.x(20), draws: log.draws.slice(-4), frames: tl.rows[fkRow].frames, fkRow, rowH: core.Hi, ruler: core.dn, label: core.Rn, hIndex: T.hIndex,
        listed: X.timelineLanes.list().map(l => l.id).filter(id => id === 'fk' || id === 'probe').join(), frame: T.frame };
    }, kneeTap);
    const names = setup.rows, at = n => names.indexOf(n);
    ok('timeline lanes: rows at the top, after a wrestler, above the contacts and at the bottom',
      at('lane:Probe lane') === 0 && at('lane:FK Bones') === at('char:WRESTLER B') - 1 && at('lane:After B') > at('char:WRESTLER B') && at('lane:After B') < at('lane:Above contacts')
      && at('lane:Above contacts') === at('chead:CONTACTS') - 1 && at('lane:Last') === names.length - 1 && setup.listed === 'fk,probe' && setup.frames.join() === '10,30'
      && setup.draws.some(d => d.label === 'Probe lane' && d.tag === 7 && d.y === setup.ruler && d.h === setup.rowH && d.x10 === setup.x10 && d.left === setup.label),
      `${names.filter(n => n.startsWith('lane:')).map(n => n.slice(5)).join(', ')}; FK keys on frames ${setup.frames.join()}`);

    // A press on a lane row goes to the lane; the base timeline does not scrub.
    const [left, top] = setup.rect, y = top + setup.top + setup.rowH / 2;
    await mouse(p, 'mouseMoved', left + setup.x10, y);
    await mouse(p, 'mousePressed', left + setup.x10, y);
    await mouse(p, 'mouseMoved', left + setup.x20, y, true);
    await mouse(p, 'mouseReleased', left + setup.x20, y);
    await sleep(100);
    const routed = await p.call(() => ({ events: window.__lane.events.join('; '), frame: window.__t.T.frame }));
    ok('timeline lanes: pointer events are routed to the lane', routed.events === 'down Probe lane 10 false; move 20; up 20' && routed.frame === setup.frame, `${routed.events}; playhead stays on frame ${routed.frame}`);

    // Drag of an FK key diamond from frame 30 to frame 36.
    const fk = await p.call((row, rowH) => { const { e } = window.__t, tl = e.tl; tl.vscroll = Math.max(0, row * rowH - 60); tl.draw(); return { y: tl.rowY(row) + rowH / 2, x30: tl.x(30), x36: tl.x(36), x10: tl.x(10) }; }, setup.fkRow, setup.rowH);
    await mouse(p, 'mouseMoved', left + fk.x30, top + fk.y);
    await mouse(p, 'mousePressed', left + fk.x30, top + fk.y);
    await mouse(p, 'mouseMoved', left + (fk.x30 + fk.x36) / 2, top + fk.y, true);
    await mouse(p, 'mouseMoved', left + fk.x36, top + fk.y, true);
    await mouse(p, 'mouseReleased', left + fk.x36, top + fk.y);
    await sleep(100);
    const dragged = await p.call(() => { const { T, S } = window.__t, A = () => T.project.chars[0], f = () => [A().channels['fk.spine_02.rot'].keys.map(k => k.f).join(), A().channels['ikfk.arm_r'].keys.map(k => k.f).join()].join(' | ');
      const out = { after: f(), hIndex: T.hIndex }; S.undo(); out.undone = f(); return out; });
    await mouse(p, 'mouseMoved', left + fk.x10, top + fk.y);
    await mouse(p, 'mousePressed', left + fk.x10, top + fk.y);
    await mouse(p, 'mouseReleased', left + fk.x10, top + fk.y);
    await sleep(100);
    const clicked = await p.call(() => window.__t.T.frame);
    ok('timeline: FK keys can be moved on the FK Bones row (one undo step)', dragged.after === '10,36 | 36' && dragged.hIndex === setup.hIndex + 1 && dragged.undone === '10,30 | 30' && clicked === 10, `keys ${dragged.after}; after undo ${dragged.undone}; a click goes to frame ${clicked}`);

    // A box selection of the base timeline that passes over a key of the FK Bones row keeps following the pointer;
    // the row changes the cursor only while the pointer hovers.
    const spot = await p.call((row, rowH) => { const { e } = window.__t, tl = e.tl, group = tl.rows.findIndex((x, i) => x.type === 'group' && i < row && i >= row - 3);
      return { fkY: tl.rowY(row) + rowH / 2, groupY: tl.rowY(group) + rowH / 2, x20: tl.x(20), x30: tl.x(30), x40: tl.x(40) }; }, setup.fkRow, setup.rowH);
    const look = () => p.call(() => { const tl = window.__t.e.tl; return { mode: tl.mode, x1: tl.box ? tl.box.x1 : null, y1: tl.box ? tl.box.y1 : null, cursor: tl.cv.style.cursor }; });
    await mouse(p, 'mouseMoved', left + spot.x30, top + spot.fkY);
    const hover = await look();
    await mouse(p, 'mouseMoved', left + spot.x20, top + spot.fkY);
    const away = await look();
    await mouse(p, 'mouseMoved', left + spot.x20, top + spot.groupY);
    await mouse(p, 'mousePressed', left + spot.x20, top + spot.groupY);
    await mouse(p, 'mouseMoved', left + spot.x20 + 20, top + spot.groupY + 3, true);
    await mouse(p, 'mouseMoved', left + spot.x30, top + spot.fkY, true);
    const over = await look();
    await mouse(p, 'mouseMoved', left + spot.x40, top + spot.fkY, true);
    await mouse(p, 'mouseReleased', left + spot.x40, top + spot.fkY);
    await sleep(100);
    const done = await p.call(() => ({ mode: window.__t.e.tl.mode, selected: window.__t.T.selKeys.length, lane: window.__lane.events.length }));
    ok('timeline lanes: a drag of the base timeline is not interrupted by a lane', hover.cursor === 'pointer' && away.cursor !== 'pointer' && over.mode === 'box' && Math.abs(over.x1 - spot.x30) < 1 && Math.abs(over.y1 - spot.fkY) < 1 && over.cursor !== 'pointer'
      && done.mode === null && done.selected > 0, `hover over an FK key: cursor ${hover.cursor}; box select over it: corner follows to x ${fmt(over.x1, 0)} (pointer ${fmt(spot.x30, 0)}), ${done.selected} keys selected`);

    // The ruler must look the same whatever the vertical scroll position (audit defect B8).
    const ruler = await p.call(() => {
      const { e, core, X } = window.__t, tl = e.tl, g = tl.ctx, band = () => g.getImageData(core.Rn, 0, tl.w - core.Rn, core.dn).data;
      X.timelineLanes.remove('probe');
      tl.vscroll = 0; tl.draw(); const a = band();
      tl.vscroll = 33; tl.draw(); const scrolled = tl.vscroll, c = band();
      let changed = 0;
      for (let i = 0; i < a.length; i += 4) if (a[i] !== c[i] || a[i + 1] !== c[i + 1] || a[i + 2] !== c[i + 2]) changed++;
      tl.vscroll = 0; tl.draw();
      return { changed, scrolled, pixels: a.length / 4, lanes: X.timelineLanes.list().map(l => l.id).filter(id => id === 'fk' || id === 'probe').join() };
    });
    ok('timeline: rows are clipped below the ruler', ruler.scrolled === 33 && ruler.changed === 0 && ruler.lanes === 'fk', `${ruler.changed} of ${ruler.pixels} ruler pixels change when the rows are scrolled by ${ruler.scrolled} px`);
  });

  // ---- marker shortcuts and export ------------------------------------------------------------------------------
  await section('shortcuts and export', async () => {
    const r = await p.call(async knee => {
      const { T, t, api } = window.__t, out = {};
      await api.setProject(knee);
      const count = kind => T.project.markers.filter(m => m.kind === kind).length, m0 = count('marker'), b0 = count('branch');
      window.__goto(22); t.key('M');                                   // Caps Lock: upper-case letter without Shift
      out.caps = [count('marker') - m0, count('branch') - b0].join();
      window.__goto(26); t.key('m', { shiftKey: true });
      out.shift = [count('marker') - m0, count('branch') - b0].join();
      const ex = await api.exportClip({ step: 2 });
      out.creator = (/Creator: "([^"]*)"/.exec(ex.files['A.fbx']) || [])[1];
      out.files = Object.keys(ex.files).filter(k => k.endsWith('.fbx')).join();
      return out;
    }, kneeTap);
    ok('M adds a marker and Shift+M a boundary whatever the letter case', r.caps === '1,0' && r.shift === '1,1', `"M" without Shift -> ${r.caps}; "m" with Shift -> ${r.shift} (markers, boundaries)`);
    ok('FBX creator string', r.creator === 'Motion Editor 1.2' && r.files === 'A.fbx,B.fbx', `Creator: "${r.creator}"`);
  });

  // ---- console ------------------------------------------------------------------------------------------------------
  const expected = /FBXLoader|a listener of "test-event" failed|the layers of the project could not be compiled|Invalid layer data was removed/;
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
