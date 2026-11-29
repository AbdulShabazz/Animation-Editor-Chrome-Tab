// Headless checks of the history extension of Motion Editor 1.2 (editor/ext/history.js):
//   node tools/tests/checks_history.mjs
//
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9831)
//   MOTION_WORK      folder for the browser profile and screenshots (default <repository>/_work)
//
// Prints one PASS or FAIL line per check; the exit code is 1 when a check fails or a section stops early.
// The editor is opened from the file system (file://), as a user opens it, on Characters/SK_Male.fbx and
// Characters/SK_Female.fbx with Wrestling/Projects/Male/T_KneeTap_R_S.motion.json.
import { Browser, WORK, ANIM, EDITOR_URL } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const PORT = +(process.env.MOTION_PORT || 9831);
const DB = 'motion-editor.history';
const PROJECT_KEY = 'motion-editor.project.v1';
const readProject = name => JSON.parse(fs.readFileSync(path.join(ANIM, 'Wrestling', 'Projects', 'Male', name + '.motion.json'), 'utf8'));
const fileUrl = (...parts) => pathToFileURL(path.join(ANIM, ...parts)).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = name => path.join(WORK, 'shots', name);
// A tab in the background is not painted by headless Chrome, so a screenshot of it would wait forever.
async function capture(page, file) {
  await page.send('Page.bringToFront');
  await sleep(150);
  await Promise.race([page.screenshot(file), sleep(20000).then(() => { throw new Error('screenshot timed out: ' + path.basename(file)); })]);
}

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
// A section that throws is reported as one failed check; the following sections still run.
// CHECKS_ONLY=<regular expression> runs only the matching sections (and always "start-up"), for development.
const ONLY = process.env.CHECKS_ONLY ? new RegExp(process.env.CHECKS_ONLY, 'i') : null;
async function section(name, fn) {
  if (ONLY && name !== 'start-up' && !ONLY.test(name)) return;
  try { await fn(); } catch (err) { failed++; console.log(`FAIL ${name}: the section stopped  ${String(err.message).split('\n')[0]}`); }
}

// ---- helpers that run in the page (window.__h) ---------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, core = MotionEditor.internals, S = e.io.store, H = EXT12.history;
  const h = window.__h = { e, T, core, S, H, api: e.api, toasts: [], events: [], replaced: [] };
  S.on('toast', (msg, kind) => h.toasts.push(`${kind || 'info'}: ${msg}`));
  EXT12.on('history', info => h.events.push(info));
  EXT12.on('project-replaced', info => h.replaced.push(info));
  h.json = () => JSON.stringify(T.project);
  h.same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // One committed edit of a default value: the cheapest history step.
  h.edit = (v, reason = 'value') => { T.project.chars[0].base['hand_l.swivel'] = v; S.commit(reason); };
  h.reasons = () => e.api.history().entries.map(x => x.reason).join();
  h.track = (char, mode, channels) => ({ id: core.Na('trk'), name: mode + ' layer', char: char.id, enabled: true, mute: false, solo: false, locked: false, mode, weight: 1,
    targets: Object.keys(channels), channels, color: '#38bdf8' });
  // Reads a record of the history database (the same one the editor uses).
  h.db = () => new Promise((res, rej) => { const r = indexedDB.open('motion-editor.history'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  h.record = async (store, key) => { const db = await h.db(); try { return await new Promise((res, rej) => { const r = db.transaction(store).objectStore(store).get(key); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); } finally { db.close(); } };
  // The project text held by a snapshot record.
  h.snapshotText = async id => {
    const rec = await h.record('autosave', id);
    if (!rec) return null;
    return rec.enc === 'gzip' ? new Response(new Blob([rec.data]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : String(rec.data);
  };
  h.wait = async (test, ms = 8000) => { const t0 = performance.now(); while (!(await test())) { if (performance.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 40)); } return true; };
  // Waits until the stored history record of this tab holds the current position and number of steps.
  h.persisted = () => h.wait(async () => { const r = await h.record('history', e.api.tab); return !!r && r.sid && r.steps.length === T.history.length && r.index === T.hIndex && r.t >= h.mark; });
  h.mark = 0;
  h.topButton = text => [...document.querySelectorAll('header.topbar button.btn')].find(b => b.textContent.trim() === text);
  h.undoButton = () => [...document.querySelectorAll('header.topbar button.btn')].find(b => /^Undo/.test(b.title));
  h.redoButton = () => [...document.querySelectorAll('header.topbar button.btn')].find(b => /^Redo/.test(b.title));
  h.steps = () => [...document.querySelectorAll('.hist-pop .hist-step')];
  // Every download is captured instead of being handed to the browser.
  h.downloads = [];
  HTMLAnchorElement.prototype.click = function () { if (this.download) h.downloads.push({ name: this.download, href: this.href }); };
  // The next file dialog answers with this file (Open button).
  h.nextFile = null;
  const click0 = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () {
    if (this.type !== 'file' || !h.nextFile) return click0.call(this);
    const dt = new DataTransfer(); dt.items.add(h.nextFile); h.nextFile = null;
    this.files = dt.files; this.onchange();
  };
  h.confirms = [];
  window.confirm = msg => { h.confirms.push(String(msg)); return true; };
}

async function ready(page) {
  await page.waitFor('window.__editor && window.__editor.api && window.EXT12 && EXT12.history && window.__editor.ext12');
  await page.eval('EXT12.history.ready');
  await page.call(installHelpers);
}
async function openEditor(browser, opts) {
  const page = await browser.newPage(EDITOR_URL, opts);
  await ready(page);
  return page;
}
async function reload(page) {
  await page.goto(EDITOR_URL);
  await ready(page);
}
// A real key press with modifiers (1 Alt, 2 Ctrl, 4 Meta, 8 Shift).
async function press(page, key, modifiers = 0) {
  const code = key.length === 1 ? 'Key' + key.toUpperCase() : key, vk = key.length === 1 ? key.toUpperCase().charCodeAt(0) : key === 'Escape' ? 27 : 0;
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, modifiers });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers });
}

fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
const b = await Browser.launch({ port: PORT });
const kneeTap = readProject('T_KneeTap_R_S');
let p = null, p2 = null;
try {
  p = await openEditor(b);

  // ---- start-up ---------------------------------------------------------------------------------
  await section('start-up', async () => {
    const r = await p.call(async () => {
      const { api, H } = window.__h;
      return {
        protocol: location.protocol, ext: MotionEditor.extensions(), storage: H.storage(), dbs: indexedDB.databases ? (await indexedDB.databases()).map(d => d.name) : null,
        api: ['history', 'undo', 'redo', 'autosaves', 'restoreAutosave', 'historyGoto', 'checkpoint'].filter(n => typeof api[n] !== 'function'),
        hooks: [typeof EXT12.checkpoint, typeof EXT12.autosaves, typeof EXT12.restoreAutosave, typeof EXT12.history.list].join(),
        hist: api.history(), settings: H.settings,
      };
    });
    const mine = r.ext.find(x => /history/.test(x.name));
    ok('the history extension started', !!mine && mine.ok && r.ext.every(x => x.ok), r.ext.map(x => `${x.name.split(':')[0]}: ${x.ok ? 'ok' : x.error}`).join('; '));
    ok('IndexedDB works on a page opened from the file system', r.protocol === 'file:' && r.storage.mode === 'indexeddb' && r.storage.database === DB && (!r.dbs || r.dbs.includes(DB)) && r.storage.stores.join() === 'history,autosave',
      `${r.protocol} storage ${r.storage.mode}, database "${r.storage.database}", stores ${r.storage.stores.join(' + ')}, gzip ${r.storage.compressed}`);
    ok('automation API: history, undo, redo, autosaves, restoreAutosave', r.api.length === 0 && r.hooks === 'function,function,function,function', r.api.length ? `missing ${r.api.join()}` : 'window.__editor.api and EXT12.checkpoint / EXT12.history');
    ok('a new session has one step and the default settings', r.hist.length === 1 && r.hist.index === 0 && !r.hist.canUndo && !r.hist.canRedo && r.hist.entries[0].reason === 'start' && r.hist.cap === 200
      && r.settings.snapshots === true && r.settings.interval === 2 && r.settings.keep === 30, `steps ${r.hist.length}, cap ${r.hist.cap}, snapshots every ${r.settings.interval} min, keep ${r.settings.keep}`);
    const rig = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
    ok('load character', rig.bones.length === 23, `${rig.source} scale ${rig.scale.toFixed(4)}`);
  });

  // ---- undo and redo cover the 1.2 data -----------------------------------------------------------
  await section('undo / redo of tracks, notifies, drivers and FK', async () => {
    const r = await p.call(async knee => {
      const { T, S, api, h = window.__h } = window.__h, out = {};
      await api.setProject(knee);
      out.reset = [T.history.length, T.hIndex, api.history().entries[0].reason];
      const t0 = Date.now();
      const A = () => T.project.chars[0], B = () => T.project.chars[1];
      const states = [h.json()];
      B().channels['fk.spine_02.rot'] = { keys: [{ f: 10, v: [0, 0, 0] }, { f: 30, v: [20, 10, 5] }] }; A().base['ikfk.arm_l'] = 40; S.commit('fk'); states.push(h.json());
      T.project.tracks.push(h.track(A(), 'override', { 'hand_r.pos': { keys: [{ f: 10, v: [10, 100, 20] }, { f: 30, v: [12, 90, 25] }] } }),
        h.track(B(), 'additive', { 'root.yaw': { keys: [{ f: 0, v: 0 }, { f: 40, v: 10 }] } })); S.commit('tracks'); states.push(h.json());
      T.project.notifies.push({ id: 'n1', f: 15, dur: 4, name: 'Foot plant', track: 'Notifies', class: '', payload: { k: 1 }, color: '#f59e0b', char: A().id }); S.commit('notifies'); states.push(h.json());
      T.project.drivers.groups.push({ id: 'g1', name: 'Arm rig', enabled: true, char: B().id, script: 'let a = 1;', scriptEnabled: true, trusted: false,
        primitives: [{ id: 'p1', name: 'Elbow', type: 'rotator', anchor: { bone: 'hand_l', pos: [1, 2, 3] }, orient: [0, 0, 0], size: 20, axis: 'y', range: [-90, 90], value: 0, assign: [] }],
        channels: { 'prim.p1': { keys: [{ f: 10, v: 0 }, { f: 30, v: 45 }] } } }); S.commit('drivers'); states.push(h.json());
      const hist = api.history({ details: true });
      out.reasons = hist.entries.map(x => x.reason).join();
      out.details = hist.entries.map(x => x.detail);
      out.times = hist.entries.every(x => x.time >= t0 - 5000 && x.time <= Date.now()) && hist.entries.every((x, i) => i === 0 || x.n > hist.entries[i - 1].n);
      // back, one step at a time
      out.back = [];
      for (let i = states.length - 2; i >= 0; i--) { const moved = api.undo(); out.back.push(moved && h.json() === states[i]); }
      out.atStart = { undo: api.undo(), fk: B().channels['fk.spine_02.rot'] === undefined && A().base['ikfk.arm_l'] === undefined, tracks: T.project.tracks.length, notifies: T.project.notifies.length, groups: T.project.drivers.groups.length, index: T.hIndex };
      out.forward = [];
      for (let i = 1; i < states.length; i++) { const moved = api.redo(); out.forward.push(moved && h.json() === states[i]); }
      out.atEnd = { redo: api.redo(), tracks: T.project.tracks.map(t => t.mode).join(), notify: T.project.notifies[0].name, script: T.project.drivers.groups[0].script, prim: T.project.drivers.groups[0].channels['prim.p1'].keys.length, index: T.hIndex };
      // a jump over several steps, and back
      out.jump = [api.historyGoto(1), h.json() === states[1], api.historyGoto(4), h.json() === states[4], api.historyGoto(4), api.historyGoto(99)];
      return out;
    }, kneeTap);
    ok('api.setProject starts a new history (as in 1.1)', r.reset.join() === '1,0,set', `steps ${r.reset[0]}, reason "${r.reset[2]}"`);
    ok('every step has its reason, a time and a running number', r.reasons === 'set,fk,tracks,notifies,drivers' && r.times, r.reasons);
    ok('steps are described in words', /spine_02/.test(r.details[1]) && /tracks 0 → 2/.test(r.details[2]) && /notifies 0 → 1/.test(r.details[3]) && !/notifys/.test(r.details[3]) && /driver groups 0 → 1/.test(r.details[4]), r.details.slice(1).join(' | '));
    ok('undo removes drivers, notifies, tracks and FK channels in turn', r.back.every(Boolean) && r.back.length === 4 && r.atStart.undo === false && r.atStart.fk && r.atStart.tracks === 0 && r.atStart.notifies === 0 && r.atStart.groups === 0 && r.atStart.index === 0,
      `4 undo steps exact: ${r.back.join()}; a fifth returns ${r.atStart.undo}`);
    ok('redo restores them exactly', r.forward.every(Boolean) && r.atEnd.redo === false && r.atEnd.tracks === 'override,additive' && r.atEnd.notify === 'Foot plant' && r.atEnd.script === 'let a = 1;' && r.atEnd.prim === 2 && r.atEnd.index === 4,
      `4 redo steps exact: ${r.forward.join()}; tracks ${r.atEnd.tracks}, notify "${r.atEnd.notify}", driver script kept`);
    ok('api.historyGoto jumps to any step', r.jump.join() === 'true,true,true,true,false,false', r.jump.join());
  });

  // ---- keyboard --------------------------------------------------------------------------------------
  await section('keyboard', async () => {
    const at = () => p.eval('window.__editor.app.hIndex');
    const seq = [await at()];
    await press(p, 'z', 2); seq.push(await at());
    await press(p, 'z', 2); seq.push(await at());
    await press(p, 'y', 2); seq.push(await at());
    await press(p, 'z', 10); seq.push(await at());
    await press(p, 'Z', 2); seq.push(await at());            // Caps Lock
    await press(p, 'y', 2); seq.push(await at());
    ok('Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z step through the history', seq.join() === '4,3,2,3,4,3,4', `position ${seq.join(' → ')}`);
    const typing = await p.call(() => {
      const { T } = window.__h, input = document.body.appendChild(document.createElement('input'));
      input.focus();
      const before = T.hIndex;
      const ev = new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true });
      input.dispatchEvent(ev);
      const h1 = new KeyboardEvent('keydown', { key: 'h', bubbles: true, cancelable: true });
      input.dispatchEvent(h1);
      const out = { same: T.hIndex === before, prevented: ev.defaultPrevented, panel: EXT12.history.panel.isOpen() };
      input.remove();
      return out;
    });
    ok('the shortcuts leave text fields alone', typing.same && !typing.prevented && !typing.panel, `Ctrl+Z in an input: history unchanged ${typing.same}, default kept ${!typing.prevented}; H does not open the panel`);
  });

  // ---- drafts and selections ---------------------------------------------------------------------------
  await section('drafts and selections', async () => {
    const r = await p.call(() => {
      const { T, S, api, h = window.__h } = window.__h, out = {};
      // a draft (uncommitted edit) must not survive undo
      window.__goto(20);
      h.edit(5); h.edit(6);
      S.liveSet(0, 'hand_r.pos', [1, 2, 3]);
      out.draft = T.live.length;
      api.undo();
      out.afterUndo = { live: T.live.length, swivel: T.project.chars[0].base['hand_l.swivel'], canRedo: api.history().canRedo };
      S.commitLive();                                   // 1.1 wrote the old draft here and cut off the redo steps
      out.afterCommitLive = { canRedo: api.history().canRedo, hand: JSON.stringify(S.val(0, 'hand_r.pos', 20)) !== '[1,2,3]' };
      S.liveSet(0, 'hand_r.pos', [1, 2, 3]); api.redo(); out.afterRedo = T.live.length;
      // a draft at the oldest step: undo gives it up
      api.historyGoto(0);
      S.liveSet(0, 'hand_r.pos', [4, 5, 6]);
      out.oldest = { moved: api.undo(), live: T.live.length, index: T.hIndex };
      api.historyGoto(api.history().length - 1);
      // a selected contact that undo removes
      const before = T.project.contacts.length;
      T.project.contacts.push({ id: 'pin_test', type: 'pin', name: 'Test pin', char: T.project.chars[0].id, eff: 'foot_l', start: 5, end: 15, blendIn: 0, blendOut: 0, enabled: true, orient: false, pos: [0, 0, 0] });
      S.commit('contacts');
      T.selContact = 'pin_test';
      let selects = 0; S.on('contact-select', () => selects++);
      h.replaced.length = 0;
      api.undo();
      out.contact = { count: T.project.contacts.length === before, sel: T.selContact, selects, replaced: h.replaced.map(x => x.type).join() };
      // a selected contact that still exists is kept
      api.redo(); T.selContact = 'pin_test'; h.edit(7); api.undo();
      out.kept = T.selContact;
      api.undo(); api.undo();
      return out;
    });
    ok('undo cancels a draft', r.draft === 1 && r.afterUndo.live === 0 && r.afterUndo.swivel === 5 && r.afterUndo.canRedo, `drafts ${r.draft} → ${r.afterUndo.live}`);
    ok('a cancelled draft is not written later and the redo steps stay', r.afterCommitLive.canRedo && r.afterCommitLive.hand && r.afterRedo === 0, `redo available ${r.afterCommitLive.canRedo}; redo cancels a draft too: ${r.afterRedo === 0}`);
    ok('undo at the oldest step gives up a draft', r.oldest.moved === true && r.oldest.live === 0 && r.oldest.index === 0, JSON.stringify(r.oldest));
    ok('a selected contact that undo removes is deselected', r.contact.count && r.contact.sel === null && r.contact.selects === 1 && r.contact.replaced === 'restore', `selContact ${r.contact.sel}, contact-select events ${r.contact.selects}, EXT12 "project-replaced" ${r.contact.replaced}`);
    ok('a selected contact that still exists stays selected', r.kept === 'pin_test', String(r.kept));
  });

  // ---- buttons ---------------------------------------------------------------------------------------------
  await section('Undo and Redo buttons', async () => {
    const r = await p.call(() => {
      const { api, h = window.__h } = window.__h, U = h.undoButton(), R = h.redoButton(), out = {};
      const state = () => `${U.disabled ? 'off' : 'on'}/${R.disabled ? 'off' : 'on'}`;
      api.historyGoto(0); out.oldest = state(); out.titleOldest = U.title;
      api.redo(); out.middle = state(); out.titles = [U.title, R.title];
      api.historyGoto(api.history().length - 1); out.newest = state();
      const i = api.history().index; U.click(); out.clickUndo = api.history().index === i - 1; R.click(); out.clickRedo = api.history().index === i;
      out.status = document.querySelector('.statusbar .hist-status').textContent.trim();
      out.expect = `History ${i + 1}/${api.history().length}`;
      return out;
    });
    ok('the buttons are disabled at the ends of the history', r.oldest === 'off/on' && r.middle === 'on/on' && r.newest === 'on/off', `oldest ${r.oldest}, middle ${r.middle}, newest ${r.newest}`);
    ok('the buttons name the step and work', r.clickUndo && r.clickRedo && /^Undo: .+\(Ctrl\+Z\)$/.test(r.titles[0]) && /^Redo: .+\(Ctrl\+Y\)$/.test(r.titles[1]) && r.status === r.expect, `"${r.titles[0]}", "${r.titles[1]}", status bar "${r.status}"`);
  });

  // ---- number of steps ----------------------------------------------------------------------------------------
  await section('history length', async () => {
    const r = await p.call(() => {
      const { T, api, H, h = window.__h } = window.__h, out = {};
      H.configure({ cap: 12 });
      for (let i = 0; i < 20; i++) h.edit(100 + i);
      const a = api.history();
      out.small = [a.length, a.index, a.cap, T.project.chars[0].base['hand_l.swivel'], a.entries.every((x, i) => i === 0 || x.n === a.entries[i - 1].n + 1)];
      for (let i = 0; i < 11; i++) api.undo();
      out.oldest = [api.undo(), T.project.chars[0].base['hand_l.swivel']];
      api.historyGoto(5); H.configure({ cap: 10 });
      const c = api.history();
      out.lowered = [c.length, c.index, T.project.chars[0].base['hand_l.swivel']];
      H.configure({ cap: 260 });
      api.historyGoto(c.length - 1);
      for (let i = 0; i < 230; i++) h.edit(200 + i);
      out.large = [api.history().length, T.hIndex];
      out.limits = [H.configure({ cap: 5 }).cap, api.history().length, api.history().index, H.configure({ cap: 99999 }).cap, H.configure({ cap: 'x' }).cap];
      H.configure({ cap: 200 });
      out.back = [api.history().length, api.history().index, T.project.chars[0].base['hand_l.swivel']];
      // the memory budget: room for about 6 steps of this timeline
      const size = T.history[T.hIndex].length, budget0 = H.memoryBudget;
      h.toasts.length = 0;
      H.memoryBudget = size * 6.5;
      for (let i = 0; i < 4; i++) h.edit(500 + i);
      out.memory = { n: T.history.length, index: T.hIndex, value: T.project.chars[0].base['hand_l.swivel'], total: T.history.reduce((a, x) => a + x.length, 0) <= size * 6.5 + 100,
        toasts: h.toasts.filter(x => /MB of memory/.test(x)).length, undo: api.undo() && T.project.chars[0].base['hand_l.swivel'] === 502 };
      H.memoryBudget = budget0;
      return out;
    });
    ok('the number of undo steps is a setting (12)', r.small.join() === '12,11,12,119,true' && r.oldest.join() === 'false,108', `after 20 edits: ${r.small[0]} steps; the oldest reachable value is ${r.oldest[1]}`);
    ok('lowering the setting keeps the current step', r.lowered[0] === 10 && r.lowered[2] === 113, `steps ${r.lowered[0]}, position ${r.lowered[1]}, value ${r.lowered[2]}`);
    ok('more than the 200 steps of 1.1 are possible', r.large[0] === 240 && r.large[1] === 239, `260 allowed: ${r.large[0]} steps after 240 edits`);
    ok('the setting is clamped to 10 .. 1000 and lowering it trims the oldest steps', r.limits.join() === '10,10,9,1000,200' && r.back.join() === '10,9,429',
      `5 → ${r.limits[0]} (history trimmed to ${r.limits[1]} steps, current value ${r.back[2]} kept), 99999 → ${r.limits[3]}, "x" → ${r.limits[4]}`);
    ok('a memory budget limits the text held by the history, with one message', r.memory.n === 6 && r.memory.index === 5 && r.memory.value === 503 && r.memory.total && r.memory.toasts === 1 && r.memory.undo,
      `budget of 6.5 steps: ${r.memory.n} steps kept, current value ${r.memory.value}, ${r.memory.toasts} message`);
  });

  // ---- New and Open ---------------------------------------------------------------------------------------------
  await section('New and Open', async () => {
    const before = await p.call(async knee => {
      const { T, api, h = window.__h } = window.__h;
      await api.setProject(knee); h.edit(31); h.edit(32);
      h.confirms.length = 0; h.toasts.length = 0;
      h.kept = h.json();
      const out = { name: T.project.name, len: T.history.length, index: T.hIndex };
      h.topButton('New').click();
      return out;
    }, kneeTap);
    await p.waitFor('window.__h.T.rigs.length === 2 && !window.__h.T.playing');
    await sleep(500);
    const r = await p.call(async () => {
      const { T, api, h = window.__h } = window.__h, out = {};
      out.afterNew = { name: T.project.name, len: T.history.length, index: T.hIndex, reason: api.history().entries[T.hIndex].reason, keys: Object.keys(T.project.chars[0].channels).length, frame: T.frame };
      out.confirm = h.confirms[0] || '';
      out.undo = api.undo(); out.back = h.json() === h.kept;
      out.redo = api.redo(); out.again = T.project.name;
      api.undo();
      return out;
    });
    ok('New is one undo step', before.name === kneeTap.name && r.afterNew.name === 'Untitled' && r.afterNew.len === before.len + 1 && r.afterNew.index === before.index + 1 && r.afterNew.reason === 'new' && r.afterNew.keys === 0 && r.undo && r.back && r.redo && r.again === 'Untitled',
      `“${before.name}” → “${r.afterNew.name}” (step ${r.afterNew.index + 1} of ${r.afterNew.len}, reason "${r.afterNew.reason}"); undo restores the timeline exactly: ${r.back}`);
    ok('the New dialog no longer claims the timeline is lost', /Undo \(Ctrl\+Z\) brings it back/.test(r.confirm) && !/only if you save it first/.test(r.confirm), r.confirm);

    const opened = await p.call(async arm => {
      const { T, api, h = window.__h } = window.__h, out = {};
      out.before = { len: T.history.length, index: T.hIndex };
      h.toasts.length = 0;
      h.nextFile = new File([JSON.stringify(arm)], 'T_ArmDrag_R_S.motion.json', { type: 'application/json' });
      h.topButton('Open').click();
      await h.wait(() => T.project.name === arm.name);
      await new Promise(res => setTimeout(res, 600));
      out.after = { name: T.project.name, len: T.history.length, index: T.hIndex, reason: api.history().entries[T.hIndex].reason, toast: h.toasts.find(x => /Opened/.test(x)) || '' };
      out.undo = api.undo(); out.back = h.json() === h.kept;
      out.redo = api.redo(); out.again = T.project.name;
      // a file that is no project changes nothing
      const i = T.hIndex, n = T.history.length, text = h.json();
      h.nextFile = new File(['{"app":"Other"}'], 'other.json');
      h.topButton('Open').click();
      await h.wait(() => h.toasts.some(x => /Could not open/.test(x)));
      out.bad = { same: T.hIndex === i && T.history.length === n && h.json() === text, toast: h.toasts.find(x => /Could not open/.test(x)) || '' };
      api.undo();
      return out;
    }, readProject('T_ArmDrag_R_S'));
    ok('Open is one undo step', opened.after.name === 'T_ArmDrag_R_S' && opened.after.len === opened.before.len && opened.after.index === opened.before.index + 1 && opened.after.reason === 'open' && /Opened/.test(opened.after.toast) && opened.undo && opened.back && opened.redo && opened.again === 'T_ArmDrag_R_S',
      `opened “${opened.after.name}” as step ${opened.after.index + 1} (it replaces the redo step "new"); undo restores the timeline exactly: ${opened.back}`);
    ok('a file that is no project leaves the timeline and the history alone', opened.bad.same && /error/.test(opened.bad.toast), opened.bad.toast);
  });

  // ---- History panel ----------------------------------------------------------------------------------------------
  await section('History panel', async () => {
    await p.call(async knee => { const { api, h = window.__h } = window.__h; await api.setProject(knee); window.__goto(12); window.__h.S.setValue(0, 'hand_r.pos', [10, 100, 20]); window.__h.e.ext.addMarker(20, 'Grip'); h.edit(41); h.edit(42); api.undo(); }, kneeTap);
    await press(p, 'h');
    await sleep(400);
    const r = await p.call(() => {
      const { T, api, h = window.__h } = window.__h, out = {}, pop = document.querySelector('.hist-pop'), rows = h.steps();
      const box = pop.getBoundingClientRect();
      out.open = EXT12.history.panel.isOpen() && getComputedStyle(pop).display === 'flex';
      out.inside = box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight;
      out.rows = rows.map(x => `${x.className.replace('hist-step', '').trim() || 'past'}:${x.querySelector('.what b').textContent}`);
      out.texts = rows.map(x => x.querySelector('.what').textContent);
      out.times = rows.every(x => /^\d\d:\d\d:\d\d$/.test(x.querySelector('.when').textContent));
      out.hint = pop.querySelector('.btnrow .hint').textContent;
      return out;
    });
    ok('the H key opens the History panel', r.open && r.inside, `inside the window: ${r.inside}`);
    ok('the panel lists the steps, newest first, with reason and time', r.rows.join() === 'redo:Value,cur:Value,past:Markers,past:Value,past:Project replaced' && r.times && /step 4 of 5/.test(r.hint), `${r.rows.join(' | ')}; ${r.hint}`);
    await sleep(300);
    const detail = await p.call(() => window.__h.steps().map(x => x.querySelector('.what').textContent));
    ok('the panel says what each step changed', /Right Hand Target at frame 12/.test(detail[3]) && /markers \d+ → \d+/.test(detail[2]) && /T_KneeTap_R_S/.test(detail[4]), detail.join(' | '));
    await capture(p, shot('history_steps_1680.png'));
    const jump = await p.call(() => {
      const { T, api, h = window.__h } = window.__h, out = {};
      h.steps()[3].click();                           // the oldest edit
      out.index = T.hIndex; out.markers = T.project.markers.length; out.rows = h.steps().map(x => x.className.replace('hist-step', '').trim() || 'past').join();
      h.steps()[0].click();
      out.newest = [T.hIndex, T.project.chars[0].base['hand_l.swivel']];
      return out;
    });
    ok('a click on a step returns to it', jump.index === 1 && jump.rows === 'redo,redo,redo,cur,past' && jump.newest.join() === '4,42', `position ${jump.index + 1}, rows ${jump.rows}; click on the newest step: value ${jump.newest[1]}`);
    await press(p, 'Escape');
    const closed = await p.eval('!EXT12.history.panel.isOpen()');
    await p.call(() => document.querySelector('header.topbar .saved').click());
    const viaChip = await p.eval('EXT12.history.panel.isOpen()');
    await p.call(() => document.querySelector('.statusbar .hist-status').click());
    const viaStatus = await p.eval('!EXT12.history.panel.isOpen()');
    ok('Esc closes the panel; the Saved indicator and the status bar button toggle it', closed && viaChip && viaStatus, `Esc ${closed}, Saved indicator opens ${viaChip}, status bar closes ${viaStatus}`);
    // a draft and the open panel: one Esc must not do both
    await p.call(() => { window.__goto(10); EXT12.history.panel.open('steps'); window.__h.S.liveSet(0, 'hand_r.pos', [1, 2, 3]); });
    const esc = [await p.call(() => [window.__h.T.live.length, EXT12.history.panel.isOpen()])];
    await press(p, 'Escape'); esc.push(await p.call(() => [window.__h.T.live.length, EXT12.history.panel.isOpen()]));
    await press(p, 'Escape'); esc.push(await p.call(() => [window.__h.T.live.length, EXT12.history.panel.isOpen()]));
    ok('with a draft, the first Esc cancels the draft and the second closes the panel', esc.map(x => x.join(':')).join() === '1:true,0:true,0:false', `drafts:panel open ${esc.map(x => x.join(':')).join(' → ')}`);
  });

  // ---- the history survives a reload ----------------------------------------------------------------------------------
  await section('history after a reload', async () => {
    const before = await p.call(async knee => {
      const { T, api, S, h = window.__h } = window.__h;
      await api.setProject(knee);
      h.mark = Date.now();
      window.__goto(12); S.setValue(1, 'hand_l.pos', [5, 90, 10]); window.__h.e.ext.addMarker(20, 'Grip');
      T.project.tracks.push(h.track(T.project.chars[1], 'additive', { 'root.yaw': { keys: [{ f: 0, v: 0 }, { f: 40, v: 10 }] } })); S.commit('tracks');
      api.tracks.setActive(1, T.project.tracks.at(-1).id);           // the active layer of B (kept per tab)
      h.edit(51); h.edit(52);
      api.undo(); api.undo();
      const stored = await h.persisted();
      const rec = await h.record('history', api.tab);
      const hist = api.history({ details: true });
      return { stored, hist, json: h.json(), texts: T.history.slice(), active: api.tracks.active(1), rec: { index: rec.index, steps: rec.steps.length, base: rec.base.length, deltas: rec.steps.slice(1).map(s => s.d[2].length), full: T.history.reduce((a, s) => a + s.length, 0) } };
    }, kneeTap);
    const size = before.rec.base + before.rec.deltas.reduce((a, n) => a + n, 0);
    ok('the history is stored in IndexedDB as one full step and differences', before.stored && before.rec.steps === 6 && before.rec.index === 3 && size < before.rec.full / 3,
      `6 steps: ${size} characters stored (first step ${before.rec.base}, differences ${before.rec.deltas.join(', ')}) instead of ${before.rec.full}`);
    await reload(p);
    const after = await p.call(() => {
      const { T, api, h = window.__h } = window.__h;
      return { hist: api.history({ details: true }), json: h.json(), texts: T.history.slice(), storage: EXT12.history.storage(), active: api.tracks.active(1) };
    });
    ok('after a reload the active track of a wrestler is active again', !!before.active && after.active === before.active, `${before.active} -> ${after.active}`);
    const sameSteps = after.hist.entries.map(x => `${x.n}:${x.reason}:${x.time}:${x.detail}`).join('|') === before.hist.entries.map(x => `${x.n}:${x.reason}:${x.time}:${x.detail}`).join('|');
    ok('after a reload the steps, their reasons, times and the position are back', after.hist.restored && after.hist.length === 6 && after.hist.index === 3 && after.hist.canUndo && after.hist.canRedo && sameSteps && after.json === before.json,
      `${after.hist.length} steps, position ${after.hist.index + 1}, reasons ${after.hist.entries.map(x => x.reason).join()}`);
    ok('the restored steps hold the same project texts', after.texts.length === before.texts.length && after.texts.every((s, i) => i === 3 || s === before.texts[i]), `${after.texts.filter((s, i) => s === before.texts[i]).length} of ${before.texts.length} identical`);
    const seq = [];
    await press(p, 'z', 2); seq.push(await p.call(() => window.__h.T.project.tracks.length));
    await press(p, 'y', 2); seq.push(await p.call(() => window.__h.T.project.tracks.length));
    await press(p, 'y', 2); seq.push(await p.call(() => window.__h.T.project.chars[0].base['hand_l.swivel']));
    await press(p, 'y', 2); seq.push(await p.call(() => window.__h.T.project.chars[0].base['hand_l.swivel']));
    ok('Ctrl+Z and Ctrl+Y work on the restored history', seq.join() === '0,1,51,52', `tracks after undo ${seq[0]}, after redo ${seq[1]}; redo steps ${seq[2]}, ${seq[3]}`);

    // an edit made right before the page is left: nothing may wait for a timer
    const last = await p.call(() => {
      const { T, api, h = window.__h } = window.__h;
      const n = T.history.length;
      h.edit(77, 'value');
      const out = { n, index: T.hIndex };
      location.reload();
      return out;
    });
    await sleep(300);
    await ready(p);
    const kept = await p.call(key => {
      const { T, api } = window.__h, hist = api.history();
      return { value: T.project.chars[0].base['hand_l.swivel'], seed: JSON.parse(localStorage.getItem(key)).chars[0].base['hand_l.swivel'], len: hist.length, index: hist.index, restored: hist.restored,
        last: hist.entries[hist.index].reason, undone: (api.undo(), T.project.chars[0].base['hand_l.swivel']) };
    }, PROJECT_KEY);
    ok('unload keeps the last edit (per-tab copy and the seed in localStorage)', kept.value === 77 && kept.seed === 77, `value after the reload ${kept.value}, seed ${kept.seed}`);
    ok('the history of an edit made right before the reload is kept too', kept.restored && kept.len === last.n + 1 && kept.index === last.index && kept.undone === 52, `${kept.len} steps, the last one "${kept.last}"; undo gives ${kept.undone}`);

    // the browser drops the database write that starts while the page unloads: the journal in sessionStorage stands in
    const lost = await p.call(() => {
      const { T, api, h = window.__h } = window.__h;
      api.redo(); h.edit(78); h.edit(79); api.undo();
      const put0 = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function () { if (this.name === 'history') throw new DOMException('dropped for the test', 'AbortError'); return put0.apply(this, arguments); };
      const out = { n: T.history.length, index: T.hIndex, texts: T.history.join('\u0001') };
      location.reload();
      return out;
    });
    await sleep(300);
    await ready(p);
    const viaJournal = await p.call(async () => {
      const { T, api, h = window.__h } = window.__h, KEY = 'motion-editor.history.journal.v1';
      const out = { n: T.history.length, index: T.hIndex, texts: T.history.join('\u0001'), value: T.project.chars[0].base['hand_l.swivel'], restored: api.history().restored };
      out.gone = await h.wait(() => !sessionStorage.getItem(KEY));
      const rec = await h.record('history', api.tab);
      out.db = rec.steps.length === T.history.length && rec.index === T.hIndex;
      return out;
    });
    ok('a history write lost while the page unloads is taken from the sessionStorage journal', viaJournal.restored && viaJournal.n === lost.n && viaJournal.index === lost.index && viaJournal.texts === lost.texts && viaJournal.value === 78 && viaJournal.gone && viaJournal.db,
      `${viaJournal.n} steps, position ${viaJournal.index + 1} (before the reload ${lost.n}, ${lost.index + 1}), value ${viaJournal.value}; journal removed once IndexedDB caught up: ${viaJournal.gone && viaJournal.db}`);
  });

  // ---- a large timeline (history record above 2 MB) ------------------------------------------------------------------
  // Steps: the project, edits 1, 2, 3, two undos (stored), then edit 99 (the redo steps 2 and 3 are discarded) and an
  // immediate reload whose database write is dropped. Round 1 also loses the autosave head, so only the journal can
  // place the steps; round 2 loses the journal, so only the head can. Round 2 starts on the value 99, so the oldest
  // step has the same text as the newest one.
  await section('large timeline after a reload', async () => {
    const page = await openEditor(b);
    try {
      // about 2.2 MB of JSON: 1000 frames, 40 channels per wrestler keyed on every frame
      const big = knee => {
        const p = JSON.parse(JSON.stringify(knee));
        p.length = 1000;
        for (const c of p.chars) for (const id of Object.keys(c.base).filter(id => typeof c.base[id] !== 'string').slice(0, 40)) {
          const def = c.base[id];
          c.channels[id] = { keys: Array.from({ length: 1001 }, (_, f) => ({ f, v: Array.isArray(def) ? def.map((x, k) => +(x + 3 * Math.sin(f / 9 + k)).toFixed(5)) : +(def + Math.sin(f / 7)).toFixed(5) })) };
        }
        return p;
      };
      // The next page of this tab can start with every history write dropped (flag in sessionStorage).
      await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (sessionStorage.getItem('test.blockHistory')) {
        const put0 = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function () { if (this.name === 'history') throw new DOMException('dropped for the test', 'AbortError'); return put0.apply(this, arguments); };
      }` });
      let size = 0;
      // first: the value of the first step, or null to go on from the restored history with one edit (77)
      // lose: 'head' or 'journal' is lost when the page is left; block: the next page stores no history
      const round = async (first, lose, block = false) => {
        const before = await page.call(async (first, lose, block, knee, makeBig) => {
          const { T, api, h = window.__h } = window.__h;
          if (first === null) h.edit(77);
          else {
            const p = (0, eval)(makeBig)(knee);
            p.chars[0].base['hand_l.swivel'] = first;
            await api.setProject(p);
            h.edit(1); h.edit(2); h.edit(3); api.undo(); api.undo();
            h.mark = Date.now();
            if (!(await h.persisted())) throw new Error('the history record was not stored');
            h.edit(99);
          }
          const put0 = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function () { if (this.name === 'history') throw new DOMException('dropped for the test', 'AbortError'); return put0.apply(this, arguments); };
          const JOURNAL = 'motion-editor.history.journal.v1', HEAD = 'motion-editor.history.head.v1';
          if (lose === 'journal') {
            const set0 = Storage.prototype.setItem;
            Storage.prototype.setItem = function (k, v) { if (this === sessionStorage && k === JOURNAL) throw new DOMException('full for the test', 'QuotaExceededError'); return set0.call(this, k, v); };
          }
          // runs after the handlers of the editor: notes the journal and drops the head when asked to
          window.addEventListener('pagehide', () => {
            sessionStorage.setItem('test.journal', String((sessionStorage.getItem(JOURNAL) || '').length));
            if (lose === 'head') sessionStorage.removeItem(HEAD);
            if (block) sessionStorage.setItem('test.blockHistory', '1'); else sessionStorage.removeItem('test.blockHistory');
          });
          return { size: T.history[0].length, values: T.history.map(s => JSON.parse(s).chars[0].base['hand_l.swivel']).join(), index: T.hIndex };
        }, first, lose, block, kneeTap, '(' + big.toString() + ')');
        size = Math.max(size, before.size);
        await page.eval('setTimeout(() => location.reload(), 0), 1');       // the writes that are due now are dropped as well
        // the unload of a large timeline takes a moment: wait for the new page, then for the editor
        for (let t0 = Date.now(); Date.now() - t0 < 30000; await sleep(100)) if (await page.eval('!window.__h').catch(() => false)) break;
        await ready(page);
        const after = await page.call(() => {
          const { T, api } = window.__h, hist = api.history();
          return { values: T.history.map(s => JSON.parse(s).chars[0].base['hand_l.swivel']).join(), index: T.hIndex, reasons: hist.entries.map(x => x.reason).join(), restored: hist.restored, journal: +sessionStorage.getItem('test.journal') };
        });
        return { before, after };
      };
      const r1 = await round(8, 'head');
      ok('a large timeline: the journal holds the history of an edit made right before the reload', size > 2e6 && r1.before.values === '8,1,99' && r1.after.values === '8,1,99' && r1.after.index === 2 && r1.after.reasons === 'set,value,value' && r1.after.restored && r1.after.journal > 0 && r1.after.journal < 10000,
        `${(size / 1e6).toFixed(1)} MB per step; journal ${r1.after.journal} characters; values ${r1.after.values} at step ${r1.after.index + 1} (before the reload ${r1.before.values} at step ${r1.before.index + 1})`);
      const r2 = await round(99, 'journal', true);
      ok('without the journal and the last database write, the autosave head places the reloaded state', r2.before.values === '99,1,99' && r2.after.values === '99,1,99' && r2.after.index === 2 && r2.after.reasons === 'set,value,value' && r2.after.restored && r2.after.journal === 0,
        `values ${r2.after.values} at step ${r2.after.index + 1} (before ${r2.before.values} at step ${r2.before.index + 1}), reasons ${r2.after.reasons}, journal ${r2.after.journal}; the discarded redo steps 2 and 3 did not come back`);
      // the restored history was never stored by this page load: its journal names the steps of the older record
      const r3 = await round(null, 'head');
      ok('an edit right after a restore: the journal names the steps of the record it was restored from', r3.before.values === '99,1,99,77' && r3.after.values === '99,1,99,77' && r3.after.index === 3 && r3.after.restored && r3.after.journal > 0 && r3.after.journal < 10000,
        `journal ${r3.after.journal} characters; values ${r3.after.values} at step ${r3.after.index + 1}`);
      // a small seed again for the tabs opened later
      await page.call(async (knee, key) => {
        const { T, api, h = window.__h } = window.__h;
        await api.setProject(knee); h.edit(4);
        await h.wait(async () => JSON.parse(localStorage.getItem(key)).name === knee.name && !(await h.record('autosave', 'seed')));
      }, kneeTap, PROJECT_KEY);
    } finally { await page.close(); }
  });

  // ---- tab identity: "Clone to new tab" and a duplicated tab -------------------------------------------------------
  await section('Clone to new tab', async () => {
    const opened = async open => {
      const known = new Set((await b.pages()).map(x => x.id));
      const result = await p.eval(open);
      let target = null;
      for (let i = 0; i < 100 && !target; i++) { await sleep(200); target = (await b.pages()).find(x => !known.has(x.id)); }
      if (!target) throw new Error('no tab was opened by ' + open);
      const page = await b.attachPage(target.id);
      await page.send('Page.enable');
      await ready(page);
      return { page, result };
    };
    const state = () => {
      const { T, api } = window.__h, hist = api.history();
      return { tab: api.tab, ext: window.__editor.ext.TAB, session: sessionStorage.getItem('motion-editor.tab'), name: T.project.name, len: hist.length, index: hist.index, restored: hist.restored,
        copiedFrom: EXT12.history.storage().copiedFrom, names: T.history.map(s => JSON.parse(s).name).join('|'), values: T.history.map(s => JSON.parse(s).chars[0].base['hand_l.swivel']).join() };
    };
    const a0 = await p.call(async knee => {
      const { T, api, h = window.__h } = window.__h;
      await api.setProject(knee);
      for (let i = 1; i <= 4; i++) h.edit(60 + i);
      api.undo();
      h.mark = Date.now();
      await h.persisted();
      return api.tab;
    }, kneeTap);
    const { page: c, result: cloneName } = await opened('window.__editor.ext.cloneToTab()');
    const c0 = await c.call(state);
    await c.call(async () => { const { h = window.__h } = window.__h; h.edit(99); h.mark = Date.now(); await h.persisted(); });
    // both tabs edit after the clone; then the original is reloaded
    await p.call(async () => { const { h = window.__h } = window.__h; h.edit(65); h.mark = Date.now(); await h.persisted(); });
    const a1 = await p.call(state);
    await c.call(async () => { const { h = window.__h } = window.__h; h.edit(98); h.mark = Date.now(); await h.persisted(); });
    await p.send('Page.bringToFront');
    await reload(p);
    const a2 = await p.call(state);
    ok('"Clone to new tab" opens a tab with its own id and a history of its own', c0.tab !== a0 && c0.ext === c0.tab && c0.session === c0.tab && c0.copiedFrom === a0 && c0.name === cloneName && c0.len === 1 && !c0.restored,
      `original ${a0}, clone ${c0.tab} (copied from ${c0.copiedFrom}); clone starts with ${c0.len} step on “${c0.name}”`);
    ok('the original keeps its history when both tabs edit and it is reloaded', a2.tab === a0 && a2.restored && a2.len === a1.len && a2.index === a1.index && a2.values === a1.values && !/copy/.test(a2.names),
      `${a2.len} steps (${a2.values}) at step ${a2.index + 1}, the same as before the reload; no step of the clone`);
    await reload(c);
    const c1 = await c.call(state);
    ok('the clone keeps its new id and its own history after a reload', c1.tab === c0.tab && c1.restored && c1.len === 3 && c1.values.split(',').slice(1).join() === '99,98' && !c1.copiedFrom,
      `tab ${c1.tab}: ${c1.len} steps (${c1.values})`);
    // a page that ends without pagehide (a crash) leaves the marker behind; the lock is free, so the id stays
    await c.call(() => window.addEventListener('pagehide', () => sessionStorage.setItem('motion-editor.history.page.v1', '{"sid":"crashed"}')));
    await reload(c);
    const c2 = await c.call(state);
    ok('after a crash (no pagehide) the tab keeps its id and history', c2.tab === c0.tab && c2.restored && c2.len === 3 && !c2.copiedFrom, `tab ${c2.tab}, ${c2.len} steps, restored ${c2.restored}`);
    await c.close();
    await p.send('Page.bringToFront');
    // the browser's Duplicate tab copies sessionStorage as window.open does (no hand-off)
    const { page: d } = await opened('!!window.open(location.href, "_blank")');
    const d0 = await d.call(state);
    ok('a duplicated tab takes a new id and leaves the history of the original alone', d0.tab !== a0 && d0.copiedFrom === a0 && d0.len === 1 && !d0.restored && d0.name === a2.name,
      `duplicate ${d0.tab} on “${d0.name}”, ${d0.len} step`);
    await d.close();
    await p.send('Page.bringToFront');
  });

  // ---- autosave --------------------------------------------------------------------------------------------------------
  await section('autosave', async () => {
    p2 = await openEditor(b);
    // hidden page: the pending write happens at once
    const hidden = await p.call(key => {
      const { T, h = window.__h } = window.__h;
      h.edit(81);
      const pending = JSON.parse(localStorage.getItem(key)).chars[0].base['hand_l.swivel'];
      Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.visibilityState;
      const flushed = JSON.parse(localStorage.getItem(key)).chars[0].base['hand_l.swivel'], session = JSON.parse(sessionStorage.getItem(key)).chars[0].base['hand_l.swivel'];
      h.edit(82);
      window.dispatchEvent(new Event('pagehide'));
      return { pending, flushed, session, pagehide: JSON.parse(localStorage.getItem(key)).chars[0].base['hand_l.swivel'], saved: T.saved };
    }, PROJECT_KEY);
    ok('the autosave is written at once when the page is hidden or left', hidden.pending !== 81 && hidden.flushed === 81 && hidden.session === 81 && hidden.pagehide === 82 && hidden.saved === true,
      `before ${hidden.pending}; after visibilitychange ${hidden.flushed}; after pagehide ${hidden.pagehide}`);

    // a reload without edits leaves the seed of another tab alone
    await p2.call(async key => {
      const { T, S, h = window.__h } = window.__h;
      T.project.name = 'Tab Two'; S.commit('settings');
      await h.wait(() => JSON.parse(localStorage.getItem(key)).name === 'Tab Two');
    }, PROJECT_KEY);
    await reload(p);
    await sleep(1200);
    const seed = await p.call(key => ({ seed: JSON.parse(localStorage.getItem(key)).name, mine: window.__h.T.project.name, session: JSON.parse(sessionStorage.getItem(key)).name, saved: window.__h.T.saved }), PROJECT_KEY);
    ok('a reload without edits does not overwrite the seed of the other tabs', seed.seed === 'Tab Two' && seed.mine === kneeTap.name && seed.session === kneeTap.name && seed.saved === true, `seed “${seed.seed}”, this tab “${seed.mine}”`);
    const mineNow = await p.call(async key => {
      const { h = window.__h } = window.__h;
      h.edit(83);
      await h.wait(() => JSON.parse(localStorage.getItem(key)).name !== 'Tab Two');
      return JSON.parse(localStorage.getItem(key)).chars[0].base['hand_l.swivel'];
    }, PROJECT_KEY);
    ok('the first edit after the reload writes the seed again', mineNow === 83, `seed value ${mineNow}`);

    // closing a tab inside the debounce: a new tab starts from that edit
    const p3 = await openEditor(b);
    const pending3 = await p3.call(key => {
      const { T, S } = window.__h;
      // The 400 ms autosave timer is switched off in this tab, so only the unload path can write the edit.
      const st = window.setTimeout;
      window.setTimeout = (fn, ms, ...rest) => (ms === 400 ? 0 : st(fn, ms, ...rest));
      T.project.name = 'Closed in a hurry'; S.commit('settings');
      // diagnostics for the message of the check: what the seed holds when the page is left
      for (const type of ['beforeunload', 'pagehide']) window.addEventListener(type, () => console.log(`unload: ${type}, seed “${JSON.parse(localStorage.getItem(key)).name}”`));
      return JSON.parse(localStorage.getItem(key)).name;
    }, PROJECT_KEY);
    const closed3 = await p3.send('Page.close').then(() => 'Page.close', e => 'Page.close failed: ' + e.message);
    // Page.close returns before the page has run its unload handlers.
    for (let t0 = Date.now(); Date.now() - t0 < 5000; await sleep(100)) if (await p.eval(`JSON.parse(localStorage.getItem(${JSON.stringify(PROJECT_KEY)})).name === 'Closed in a hurry'`)) break;
    const seedNow = await p.eval(`JSON.parse(localStorage.getItem(${JSON.stringify(PROJECT_KEY)})).name`), unload3 = p3.console.filter(l => /unload: /.test(l)).join('; ');

    const p4 = await openEditor(b);
    const hurry = await p4.eval('window.__h.T.project.name');
    ok('a tab closed right after an edit still seeds new tabs', pending3 !== 'Closed in a hurry' && hurry === 'Closed in a hurry', `the edit was still pending when the tab closed: ${pending3 !== 'Closed in a hurry'}; a new tab starts on “${hurry}”` + (hurry === 'Closed in a hurry' ? '' : ` (${closed3}; ${unload3 || 'no unload event seen'}; seed after the close “${seedNow}”)`));
    await p4.close();
  });

  // ---- storage full ----------------------------------------------------------------------------------------------------
  await section('browser storage full', async () => {
    const r = await p.call(async key => {
      const { T, S, api, h = window.__h } = window.__h, out = {};
      // fill localStorage to the last few characters
      let n = 0;
      for (const size of [1 << 20, 1 << 16, 1 << 12, 1 << 8, 1 << 4]) { const s = 'x'.repeat(size); try { for (;;) localStorage.setItem('junk.' + (n++), s); } catch { n--; } }
      h.junk = n;
      h.toasts.length = 0;
      T.project.memo = 'm'.repeat(4000);              // the new text is longer than the old one plus what is left
      T.project.name = 'Storage full A'; S.commit('settings');
      await h.wait(() => T.saved === true, 5000);
      out.first = { saved: T.saved, toasts: h.toasts.filter(x => /browser storage is full/.test(x)).length, seed: JSON.parse(localStorage.getItem(key)).name, session: JSON.parse(sessionStorage.getItem(key)).name };
      await h.wait(async () => { const rec = await h.record('autosave', 'seed'); return !!rec && rec.name === 'Storage full A'; });
      T.project.name = 'Storage full B'; S.commit('settings');
      await h.wait(async () => { const rec = await h.record('autosave', 'seed'); return !!rec && rec.name === 'Storage full B'; });
      const rec = await h.record('autosave', 'seed');
      if (!rec) throw new Error('no autosave record "seed" in IndexedDB; toasts: ' + h.toasts.join(' / '));
      out.second = { saved: T.saved, toasts: h.toasts.filter(x => /browser storage is full/.test(x)).length, kind: rec.kind, name: rec.name, text: JSON.parse(rec.data).name, indicator: document.querySelector('header.topbar .saved').textContent.trim() };
      out.listed = (await api.autosaves()).filter(x => x.kind === 'seed').map(x => x.reason).join();
      return out;
    }, PROJECT_KEY);
    ok('a full storage is reported once and the autosave goes to IndexedDB', r.first.saved === true && r.first.toasts === 1 && r.second.toasts === 1 && r.first.seed !== 'Storage full A' && r.first.session === 'Storage full A'
      && r.second.kind === 'seed' && r.second.text === 'Storage full B' && r.second.indicator === 'Saved', `one message for two saves; localStorage still holds “${r.first.seed}”, IndexedDB holds “${r.second.text}”; indicator "${r.second.indicator}"`);
    const p5 = await openEditor(b);
    await sleep(300);
    const fresh = await p5.call(() => ({ name: window.__h.T.project.name, toast: [...document.querySelectorAll('.toast')].map(x => x.textContent).find(x => /Restored the autosave/.test(x)) || '', steps: window.__h.T.history.length }));
    ok('a new tab starts from the autosave in IndexedDB', fresh.name === 'Storage full B' && /Restored the autosave/.test(fresh.toast) && fresh.steps === 1, `new tab: “${fresh.name}”; ${fresh.toast}`);
    await p5.close();
    const freed = await p.call(async key => {
      const { T, S, h = window.__h } = window.__h;
      for (let i = 0; i <= h.junk; i++) localStorage.removeItem('junk.' + i);
      delete T.project.memo;
      T.project.name = 'Storage free again'; S.commit('settings');
      await h.wait(() => JSON.parse(localStorage.getItem(key)).name === 'Storage free again');
      const gone = await h.wait(async () => !(await h.record('autosave', 'seed')));
      return { seed: JSON.parse(localStorage.getItem(key)).name, gone, saved: T.saved };
    }, PROJECT_KEY);
    ok('with room again the seed returns to localStorage and the stand-in is removed', freed.seed === 'Storage free again' && freed.gone && freed.saved, `seed “${freed.seed}”, IndexedDB record removed ${freed.gone}`);

    // the per-tab copy refused: the working copy of this tab comes back from IndexedDB
    const tab = await p.call(async key => {
      const { T, S, api, h = window.__h } = window.__h;
      const set0 = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (this === sessionStorage && k === key) throw new DOMException('full for the test', 'QuotaExceededError'); return set0.call(this, k, v); };
      T.project.name = 'Only in the database'; S.commit('settings');
      await h.wait(async () => { const rec = await h.record('autosave', 'live:' + api.tab); return !!rec && rec.name === 'Only in the database'; });
      Storage.prototype.setItem = set0;
      return { session: sessionStorage.getItem(key), saved: T.saved, tab: api.tab };
    }, PROJECT_KEY);
    await p2.call(async key => { const { T, S, h = window.__h } = window.__h; T.project.name = 'Seed of tab two'; S.commit('settings'); await h.wait(() => JSON.parse(localStorage.getItem(key)).name === 'Seed of tab two'); }, PROJECT_KEY);
    await reload(p);
    await sleep(900);
    const back = await p.call(async key => {
      const { T, api, h = window.__h } = window.__h;
      await h.wait(() => !!sessionStorage.getItem(key));
      const gone = await h.wait(async () => !(await h.record('autosave', 'live:' + api.tab)));
      await new Promise(res => setTimeout(res, 900));             // any autosave of the restored copy has happened
      return { name: T.project.name, session: JSON.parse(sessionStorage.getItem(key) || '{}').name, gone, tab: api.tab, seed: JSON.parse(localStorage.getItem(key)).name };
    }, PROJECT_KEY);
    ok('a refused per-tab copy is restored from IndexedDB after a reload', tab.session === null && tab.saved === true && back.tab === tab.tab && back.name === 'Only in the database' && back.session === 'Only in the database' && back.gone,
      `sessionStorage emptied ${tab.session === null}; after the reload “${back.name}” (the seed held “Seed of tab two”); stand-in removed ${back.gone}`);
    ok('restoring that copy is no edit: the seed of the other tab stays', back.seed === 'Seed of tab two', `seed after the reload “${back.seed}”`);
  });

  // ---- recovery snapshots ------------------------------------------------------------------------------------------------
  await section('recovery snapshots', async () => {
    const r = await p.call(async knee => {
      const { T, S, api, H, e, h = window.__h } = window.__h, out = {};
      await api.setProject(knee);
      const mine = async () => (await api.autosaves()).filter(x => x.thisTab && x.kind === 'snapshot');
      await EXT12.deleteAutosave('none');
      for (const s of await mine()) await EXT12.deleteAutosave(s.id);
      h.edit(91);
      const text1 = h.json();
      const id = await api.checkpoint('Checked by the test');
      const list = await mine();
      out.first = { id: typeof id, n: list.length, item: list[0], text: (await h.snapshotText(id)) === text1 };
      out.again = await api.checkpoint('Same state');
      // operations that replace much of the project keep the state before them
      const labels = async () => (await mine()).map(x => x.reason);
      const state = [];
      h.edit(92); state.push(h.json()); e.io.clips.quickLoad(JSON.parse(JSON.stringify(e.io.clips.library.builtin[1])));
      await h.wait(async () => (await labels()).length === 2);
      h.edit(93); state.push(h.json()); api.mirror();
      await h.wait(async () => (await labels()).length === 3);
      window.__goto(10); h.edit(94); state.push(h.json()); e.io.clips.insertClip(JSON.parse(JSON.stringify(e.io.clips.library.builtin[2])));
      await h.wait(async () => (await labels()).length === 4);
      T.project.tracks.push(h.track(T.project.chars[0], 'override', { 'hand_r.pos': { keys: [{ f: 10, v: [10, 100, 20] }] } })); S.commit('tracks');
      state.push(h.json()); T.project.tracks = []; S.commit('tracks');
      await h.wait(async () => (await labels()).length === 5);
      const all = await mine();
      out.auto = all.map(x => x.reason);
      out.autoTexts = [];
      for (let i = 0; i < 4; i++) out.autoTexts.push((await h.snapshotText(all[3 - i].id)) === state[i]);
      // the timer
      h.edit(95);
      out.notDue = await H.tick(Date.now() + 60000);
      const timed = await H.tick(Date.now() + 3 * 60000);
      out.timed = { id: typeof timed, reason: (await mine())[0].reason, unchanged: await H.tick(Date.now() + 9 * 60000) };
      return out;
    }, kneeTap);
    const it = r.first.item;
    ok('EXT12.checkpoint stores a snapshot of the timeline', r.first.id === 'string' && r.first.n === 1 && r.first.text && it.reason === 'Checked by the test' && it.name === kneeTap.name && it.size > 10000 && it.stored < it.size / 3 && it.compressed,
      `“${it.name}”, ${it.size} characters stored in ${it.stored} bytes (gzip)`);
    ok('a state that is stored already is not stored twice', r.again === null, String(r.again));
    ok('Quick Load, mirror, Insert and a deleted track keep the state before them', r.auto.join('|') === 'Before a track was deleted|Before Quick Load, Insert or mirror|Before Quick Load, Insert or mirror|Before Quick Load, Insert or mirror|Checked by the test' && r.autoTexts.every(Boolean),
      `${r.auto.length} snapshots; each holds the timeline before the operation: ${r.autoTexts.join()}`);
    ok('the timer stores a snapshot when the interval has passed and the timeline changed', r.notDue === null && r.timed.id === 'string' && r.timed.reason === 'Timed snapshot' && r.timed.unchanged === null, `after 1 min ${r.notDue}, after 3 min "${r.timed.reason}", unchanged ${r.timed.unchanged}`);

    // New and Open
    const no = await p.call(async arm => {
      const { T, api, h = window.__h } = window.__h, out = {};
      const mine = async () => (await api.autosaves()).filter(x => x.thisTab && x.kind === 'snapshot');
      h.edit(96); const beforeNew = h.json(), n = (await mine()).length;
      h.topButton('New').click();
      await h.wait(async () => (await mine()).length === n + 1);
      out.new = { reason: (await mine())[0].reason, text: (await h.snapshotText((await mine())[0].id)) === beforeNew };
      await new Promise(res => setTimeout(res, 500));
      const beforeOpen = h.json();
      h.nextFile = new File([JSON.stringify(arm)], 'arm.motion.json');
      h.topButton('Open').click();
      await h.wait(async () => (await mine()).length === n + 2);
      out.open = { reason: (await mine())[0].reason, text: (await h.snapshotText((await mine())[0].id)) === beforeOpen };
      await new Promise(res => setTimeout(res, 600));
      return out;
    }, readProject('T_ArmDrag_R_S'));
    ok('New and Open keep the timeline they replace', no.new.reason === 'Before New' && no.new.text && no.open.reason === 'Before Open' && no.open.text, `"${no.new.reason}" exact ${no.new.text}; "${no.open.reason}" exact ${no.open.text}`);

    // restore and download
    const rs = await p.call(async () => {
      const { T, api, h = window.__h } = window.__h, out = {};
      const list = (await api.autosaves()).filter(x => x.thisTab && x.kind === 'snapshot'), snap = list.find(x => x.reason === 'Checked by the test');
      const want = await h.snapshotText(snap.id), wantName = JSON.parse(want).name;
      const before = h.json(), n = T.history.length, i = T.hIndex;
      const name = await api.restoreAutosave(snap.id);
      await h.wait(() => T.project.name === wantName && T.rigs.length === 2);
      await new Promise(res => setTimeout(res, 500));
      const now = T.project, was = JSON.parse(want);
      out.restore = { name, equal: h.same(now.chars.map(c => [c.channels, c.base]), was.chars.map(c => [c.channels, c.base])) && h.same(now.contacts, was.contacts) && now.length === was.length && now.name === was.name,
        step: T.history.length === n + 1 && T.hIndex === i + 1, reason: api.history().entries[T.hIndex].reason };
      out.undo = api.undo() && h.json() === before;
      out.redo = api.redo() && T.project.name === wantName;
      out.missing = await api.restoreAutosave('snap:none').then(() => 'resolved', err => err.message);
      h.downloads.length = 0;
      const file = await EXT12.downloadAutosave(snap.id);
      const d = h.downloads[0], body = d ? await (await fetch(d.href)).text() : '';
      out.download = { file, name: d && d.name, project: body ? JSON.parse(body).name : null, pretty: /\n {2}"/.test(body), same: body ? JSON.stringify(JSON.parse(body)) === want : false };
      return out;
    });
    ok('a snapshot is restored as one undo step', rs.restore.name === kneeTap.name && rs.restore.equal && rs.restore.step && rs.restore.reason === 'recover' && rs.undo && rs.redo, `“${rs.restore.name}” restored, reason "${rs.restore.reason}"; undo returns to the timeline before: ${rs.undo}`);
    ok('a snapshot that no longer exists is refused with a message', /no longer exists/.test(rs.missing), rs.missing);
    ok('a snapshot can be downloaded as a project file', rs.download.same && rs.download.pretty && /^T_KneeTap_R_S_.*_snapshot_\d{8}-\d{6}\.motion\.json$/.test(rs.download.name) && rs.download.file === rs.download.name, rs.download.name);

    // number kept, switch
    const keep = await p.call(async () => {
      const { api, H, h = window.__h } = window.__h, out = {};
      const mine = async () => (await api.autosaves()).filter(x => x.thisTab && x.kind === 'snapshot');
      out.before = (await mine()).length;
      H.configure({ keep: 3 });
      await h.wait(async () => (await mine()).length === 3);
      const newest = (await mine()).map(x => x.time);
      for (let i = 0; i < 3; i++) { h.edit(300 + i); await api.checkpoint('Kept ' + i); }
      const list = await mine();
      out.kept = { n: list.length, reasons: list.map(x => x.reason).join(), newestFirst: list.every((x, i) => i === 0 || x.time <= list[i - 1].time), old: list.some(x => newest.includes(x.time)) };
      H.configure({ snapshots: false });
      h.edit(310);
      out.off = [await api.checkpoint('Off'), await H.tick(Date.now() + 10 * 60000), (await mine()).length];
      out.manual = typeof (await EXT12.checkpoint('Asked for', { manual: true }));
      H.configure({ snapshots: true, keep: 30, interval: 5 });
      out.settings = JSON.parse(localStorage.getItem('motion-editor.history.settings.v1'));
      return out;
    });
    ok('only the newest snapshots of a tab are kept (setting: 3)', keep.before > 3 && keep.kept.n === 3 && keep.kept.reasons === 'Kept 2,Kept 1,Kept 0' && keep.kept.newestFirst && !keep.kept.old, `${keep.before} → ${keep.kept.n}: ${keep.kept.reasons}`);
    ok('automatic snapshots can be switched off; "Snapshot now" still works', keep.off[0] === null && keep.off[1] === null && keep.off[2] === 3 && keep.manual === 'string', `checkpoint ${keep.off[0]}, timer ${keep.off[1]}, manual ${keep.manual}`);
    await p2.waitFor('EXT12.history.settings.interval === 5', { timeout: 15000 });
    const other = await p2.call(async tab => {
      const { api } = window.__h, list = await api.autosaves();
      return { settings: EXT12.history.settings, foreign: list.filter(x => x.tab === tab && !x.thisTab).length, own: list.filter(x => x.thisTab).length };
    }, await p.eval('window.__editor.api.tab'));
    ok('settings and snapshots are shared by all tabs', keep.settings.interval === 5 && other.settings.interval === 5 && other.settings.keep === 30 && other.foreign >= 3, `tab two: interval ${other.settings.interval} min, sees ${other.foreign} snapshots of tab one`);
    await p.call(() => EXT12.history.configure({ interval: 2 }));

    // the Recover list
    await p.call(() => EXT12.history.panel.open('recover'));
    await p.waitFor('document.querySelectorAll(".hist-pop .snap").length > 0');
    await sleep(300);
    await capture(p, shot('history_recover_1680.png'));
    const ui = await p.call(async () => {
      const { T, api, h = window.__h } = window.__h, out = {};
      const cards = [...document.querySelectorAll('.hist-pop .snap')], list = await api.autosaves();
      out.cards = cards.length; out.list = list.length;
      const card = cards.find(c => /Kept 1/.test(c.textContent));
      out.text = card.textContent;
      out.buttons = [...card.querySelectorAll('button')].map(x => x.textContent.trim() || x.title).join();
      const n = T.history.length;
      h.toasts.length = 0;
      card.querySelector('button').click();                            // Restore
      await h.wait(() => T.history.length === n + 1 && h.toasts.some(x => /Restored the snapshot/.test(x)));
      await new Promise(res => setTimeout(res, 400));
      out.restored = { value: T.project.chars[0].base['hand_l.swivel'], reason: api.history().entries[T.hIndex].reason, toast: h.toasts.find(x => /Restored the snapshot/.test(x)) || '' };
      h.downloads.length = 0;
      [...card.querySelectorAll('button')].find(x => /Download/.test(x.textContent)).click();
      await h.wait(() => h.downloads.length === 1);
      out.downloaded = h.downloads.length;
      const count = document.querySelectorAll('.hist-pop .snap').length;
      const trash = [...document.querySelectorAll('.hist-pop .snap')].find(c => /Kept 1/.test(c.textContent)).querySelector('button[title="Delete this snapshot"]');
      trash.click();
      await h.wait(() => document.querySelectorAll('.hist-pop .snap').length === count - 1);
      out.deleted = document.querySelectorAll('.hist-pop .snap').length === count - 1 && !(await api.autosaves()).some(x => x.reason === 'Kept 1');
      [...document.querySelectorAll('.hist-pop .btnrow button')].find(x => /Snapshot now/.test(x.textContent)).click();
      await h.wait(async () => (await api.autosaves()).some(x => x.reason === 'Manual snapshot'));
      out.manual = (await api.autosaves()).some(x => x.reason === 'Manual snapshot');
      return out;
    });
    ok('the Recover list shows time, clip name and size with Restore and Download', ui.cards === ui.list && ui.cards >= 3 && /Kept 1/.test(ui.text) && /“T_KneeTap_R_S”/.test(ui.text) && /KB/.test(ui.text) && /this tab/i.test(ui.text) && /^Restore,Download,Delete this snapshot$/.test(ui.buttons),
      `${ui.cards} cards; "${ui.text.replace(/\s+/g, ' ').slice(0, 110)}"`);
    ok('Restore, Download, Delete and Snapshot now work from the list', ui.restored.value === 301 && ui.restored.reason === 'recover' && /Undo \(Ctrl\+Z\)/.test(ui.restored.toast) && ui.downloaded === 1 && ui.deleted && ui.manual, ui.restored.toast);
    await p.call(() => EXT12.history.panel.open('settings'));
    await sleep(300);
    await capture(p, shot('history_settings_1680.png'));
    const st = await p.call(async () => {
      const { H, h = window.__h } = window.__h, pop = document.querySelector('.hist-pop'), out = {};
      out.labels = [...pop.querySelectorAll('.row > label')].map(x => x.textContent).join();
      const input = pop.querySelector('.row .num input');
      input.dispatchEvent(new Event('focus')); input.value = '150'; input.dispatchEvent(new Event('blur'));
      out.cap = H.settings.cap;
      document.querySelector('.hist-pop .toggle').click();
      out.off = H.settings.snapshots;
      document.querySelector('.hist-pop .toggle').click();
      out.on = H.settings.snapshots;
      out.stored = [...pop.querySelectorAll('.kvline b')].map(x => x.textContent).join(' | ');
      H.configure({ cap: 200 });
      return out;
    });
    ok('the Settings tab edits steps, interval, count and the switch', st.labels === 'Undo steps,Automatic snapshots,Snapshot every,Snapshots kept' && st.cap === 150 && st.off === false && st.on === true && /motion-editor\.history/.test(st.stored), `${st.labels}; ${st.stored}`);
    await p.call(() => EXT12.history.panel.close());

    // the RECOVERY section of the Bake & Export tab
    await p.call(() => window.__editor.api.tab && document.querySelector('.tabs button') && [...document.querySelectorAll('.tabs button')].find(b => /Bake/.test(b.textContent)).click());
    await p.waitFor('document.querySelector(".rpanel.p-bake .hist-bake") && !/Reading/.test(document.querySelector(".rpanel.p-bake .hist-bake .note").textContent)');
    const bake = await p.call(async () => {
      const { e } = window.__h, out = {};
      const sec = () => document.querySelector('.rpanel.p-bake .hist-bake');
      out.text = sec().textContent;
      e.io.exp.exportOptions.step = 2; await e.io.exp.bake(); window.__h.S.emit('baked');      // the tab is rebuilt
      await new Promise(res => setTimeout(res, 100));
      out.again = !!sec() && document.querySelectorAll('.rpanel.p-bake .hist-bake').length === 1;
      [...sec().querySelectorAll('button')].find(b => /Recover/.test(b.textContent)).click();
      out.recover = EXT12.history.panel.isOpen() && document.querySelector('.hist-pop .subtabs .on').textContent;
      return out;
    });
    await capture(p, shot('history_bake_section_1680.png'));
    await p.call(() => { EXT12.history.panel.close(); [...document.querySelectorAll('.tabs button')].find(b => /Animate/.test(b.textContent)).click(); });
    ok('the Bake & Export tab has a RECOVERY section that opens the Recover list', /RECOVERY/.test(bake.text) && /snapshots? of this tab/.test(bake.text) && bake.again && bake.recover === 'Recover', bake.text.replace(/\s+/g, ' ').slice(0, 140));

    // snapshots outlive the page
    const ids = await p.call(async () => (await window.__h.api.autosaves()).filter(x => x.thisTab).map(x => x.id).sort().join());
    await reload(p);
    const ids2 = await p.call(async () => (await window.__h.api.autosaves()).filter(x => x.thisTab).map(x => x.id).sort().join());
    ok('snapshots are still there after a reload', ids.length > 0 && ids === ids2, `${ids.split(',').length} snapshots`);
  });

  // ---- pose operations and a deleted driver group keep the state before them ------------------------------------------
  await section('snapshots before merge, bake, delete, cut and a deleted driver group', async () => {
    const r = await p.call(async knee => {
      const { T, S, api, h = window.__h } = window.__h, tr = api.tracks, out = [];
      await api.setProject(knee);
      const mine = async () => (await api.autosaves()).filter(x => x.thisTab && x.kind === 'snapshot');
      for (const s of await mine()) await EXT12.deleteAutosave(s.id);
      const step = async (label, fn) => {
        const n = (await mine()).length, text = h.json(), res = fn();
        await h.wait(async () => (await mine()).length > n, 4000);
        const list = await mine(), made = list.length > n;
        out.push({ label, error: res && res.error, made, reason: made ? list[0].reason : null, same: made ? (await h.snapshotText(list[0].id)) === text : false });
      };
      tr.select({ ci: 0, source: 'base', from: 10, to: 26, cursor: 14 });
      tr.copy();
      await step('merge', () => tr.merge({ ci: 1, cursor: 30 }));
      await step('bake', () => tr.overlay({ ci: 1, cursor: 20, weight: 0.5, output: 'bake', sample: true }));
      await step('delete', () => tr.delete({ ci: 0, source: 'base', from: 30, to: 36, cursor: 30 }));
      await step('cut', () => tr.cut({ ci: 0, source: 'base', from: 12, to: 20, cursor: 12 }));
      api.drivers.addGroup(0, { name: 'Probe' });
      await step('group', () => { T.project.drivers.groups = T.project.drivers.groups.filter(g => g.name !== 'Probe'); S.commit('drivers'); });
      return out;
    }, kneeTap);
    const want = { merge: 'Before a merge', bake: 'Before an overlay bake', delete: 'Before a range was cut or deleted', cut: 'Before a range was cut or deleted', group: 'Before a driver group was deleted' };
    ok('merge, overlay bake, range delete and cut, and a deleted driver group store the state before them', r.length === 5 && r.every(x => !x.error && x.made && x.reason === want[x.label] && x.same),
      r.map(x => `${x.label}: ${x.made ? `“${x.reason}”${x.same ? '' : ' (other text)'}` : `none${x.error ? ' (' + x.error + ')' : ''}`}`).join('; '));
  });

  // ---- a deleted snapshot no longer blocks a new one; the New dialog promises only what happens ------------------------
  await section('snapshots after a deletion', async () => {
    const r = await p.call(async () => {
      const { T, api, H, h = window.__h } = window.__h, out = {};
      const mine = async () => (await api.autosaves()).filter(x => x.thisTab && x.kind === 'snapshot');
      h.edit(701);
      const id = await api.checkpoint('Newest');
      out.same = await api.checkpoint('Same state');
      await EXT12.deleteAutosave(id);
      out.again = typeof (await EXT12.checkpoint('Stored again', { manual: true }));
      // the "Snapshot now" button, after its snapshot was deleted from the Recover list
      await EXT12.deleteAutosave((await mine())[0].id);
      EXT12.history.panel.open('recover');
      h.toasts.length = 0;
      [...document.querySelectorAll('.hist-pop .btnrow button')].find(x => /Snapshot now/.test(x.textContent)).click();
      await h.wait(() => h.toasts.some(x => /Recovery snapshot stored|already in the list/.test(x)));
      out.button = h.toasts.find(x => /Recovery snapshot stored|already in the list/.test(x));
      EXT12.history.panel.close();
      // New after the newest snapshot (which holds this state) was deleted: "Before New" is stored
      await EXT12.deleteAutosave((await mine())[0].id);
      const text = h.json(), n = (await mine()).length;
      h.confirms.length = 0;
      h.topButton('New').click();
      out.stored = await h.wait(async () => (await mine()).length === n + 1);
      const newest = (await mine())[0];
      out.beforeNew = { reason: newest && newest.reason, text: !!newest && (await h.snapshotText(newest.id)) === text, dialog: h.confirms[0] || '' };
      await h.wait(() => T.rigs.length === 2);
      api.undo();
      // automatic snapshots off: New keeps no snapshot, and the dialog says so
      H.configure({ snapshots: false });
      h.edit(702);
      const m = (await mine()).length;
      h.confirms.length = 0;
      h.topButton('New').click();
      await new Promise(res => setTimeout(res, 800));
      out.off = { dialog: h.confirms[0] || '', count: (await mine()).length - m };
      await h.wait(() => T.rigs.length === 2);
      api.undo();
      H.configure({ snapshots: true });
      return out;
    });
    ok('deleting the newest snapshot lets the same state be stored again', r.same === null && r.again === 'string' && /Recovery snapshot stored/.test(r.button), `same state before the delete: ${r.same}; after it: ${r.again}; the button says “${r.button}”`);
    ok('New stores "Before New" after the newest snapshot was deleted, as its dialog says', r.beforeNew.reason === 'Before New' && r.beforeNew.text && /a recovery snapshot of it is kept/.test(r.beforeNew.dialog), `“${r.beforeNew.reason}”, exact ${r.beforeNew.text}`);
    ok('with automatic snapshots off the New dialog promises no snapshot', r.off.count === 0 && /Undo \(Ctrl\+Z\) brings it back/.test(r.off.dialog) && !/a recovery snapshot of it is kept/.test(r.off.dialog) && /switched off/.test(r.off.dialog), r.off.dialog);
    // another tab deletes the newest snapshot of this tab
    const other = p2 || await openEditor(b);
    try {
      const id = await p.call(async () => { const { api, h = window.__h } = window.__h; h.edit(703); return api.checkpoint('Deleted by another tab'); });
      await other.call(id => EXT12.deleteAutosave(id), id);
      await sleep(600);
      const again = await p.call(() => window.__h.api.checkpoint('After the delete in another tab'));
      ok('a snapshot deleted by another tab no longer blocks this tab', typeof id === 'string' && typeof again === 'string', `${id} deleted in the other tab; new snapshot ${again}`);
    } finally { if (other !== p2) await other.close(); await p.send('Page.bringToFront'); }
  });

  // ---- layout at the two reference window sizes ------------------------------------------------------------------------
  await section('layout', async () => {
    await p.call(async knee => { const { api, S, h = window.__h } = window.__h; await api.setProject(knee); window.__goto(12); S.setValue(0, 'hand_r.pos', [10, 100, 20]); window.__h.e.ext.addMarker(20, 'Grip'); for (let i = 0; i < 30; i++) h.edit(400 + i); api.historyGoto(26); }, kneeTap);
    const rows = [];
    for (const [w, hgt] of [[1440, 900], [1680, 1000], [1280, 800]]) {
      await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: hgt, deviceScaleFactor: 1, mobile: false });
      await p.waitFor(`innerWidth === ${w}`);
      for (const tab of ['steps', 'recover', 'settings']) {
        await p.call(t => EXT12.history.panel.open(t), tab);
        await sleep(350);
        if (w !== 1280) await capture(p, shot(`history_${tab}_${w}.png`));
        rows.push(await p.call((w, tab) => {
          const pop = document.querySelector('.hist-pop').getBoundingClientRect(), bar = document.querySelector('header.topbar');
          const shown = [...bar.children].filter(c => c.getBoundingClientRect().width > 0), last = shown[shown.length - 1];
          const list = document.querySelector('.hist-pop .hist-list'), cur = document.querySelector('.hist-pop .hist-step.cur');
          return { w, tab, inside: pop.left >= 0 && pop.right <= innerWidth && pop.top >= 46 && pop.bottom <= innerHeight - 26, last: last.textContent.trim(), over: Math.round(last.getBoundingClientRect().right - innerWidth),
            icons: [...bar.querySelectorAll('.btn.icononly')].length, scrollX: document.querySelector('.hist-pop .hist-body').scrollWidth > document.querySelector('.hist-pop .hist-body').clientWidth + 1,
            current: tab !== 'steps' || (cur.getBoundingClientRect().top >= list.getBoundingClientRect().top - 1 && cur.getBoundingClientRect().bottom <= list.getBoundingClientRect().bottom + 1) };
        }, w, tab));
      }
    }
    await p.send('Emulation.setDeviceMetricsOverride', { width: 1680, height: 1000, deviceScaleFactor: 1, mobile: false });
    await p.waitFor('innerWidth === 1680');
    await p.call(() => EXT12.history.panel.close());
    const bad = rows.filter(x => !x.inside || x.over > 0 || x.last !== 'Export FBX' || x.icons !== 2 || x.scrollX || !x.current);
    ok('the panel fits the window at 1280, 1440 and 1680 px and the top bar keeps its width', rows.length === 9 && bad.length === 0, bad.length ? JSON.stringify(bad) : 'panel inside the window, the current step in view, Export FBX not cut off');
  });

  // ---- both wrestlers and the second character -------------------------------------------------------------------------
  await section('SK_Female and wrestler B', async () => {
    const r = await p.call(async (knee, url) => {
      const { T, S, api, h = window.__h } = window.__h, out = {};
      await api.setProject(knee);
      const male = api.rigInfo(1).bones.length;
      await api.loadCharacter(url, 'both');
      out.loaded = { reason: api.history().entries[T.hIndex].reason, models: T.project.chars.map(c => c.model && c.model.asset).join(), steps: T.history.length };
      const bone = api.rigInfo(1).bones.find(n => /spine/.test(n));
      for (const ci of [0, 1]) { T.project.chars[ci].channels[`fk.${bone}.rot`] = { keys: [{ f: 0, v: [0, 0, 0] }, { f: 20, v: [ci ? 15 : -15, 0, 0] }] }; S.commit('fk'); }
      const withFk = h.json(), probe = api.probe(20).chars[1].joints.head;
      api.undo(); out.undoB = T.project.chars[1].channels[`fk.${bone}.rot`] === undefined && !!T.project.chars[0].channels[`fk.${bone}.rot`];
      api.undo(); out.undoA = T.project.chars[0].channels[`fk.${bone}.rot`] === undefined;
      api.undo();                                         // back to SK_Male: the characters are rebuilt
      await h.wait(() => T.project.chars.every(c => c.model && c.model.asset === 'SK_Male.fbx') && T.rigs.every(R => R.source !== 'builtin' && /Male/.test(R.source) && !/Female/.test(R.source)));
      await new Promise(res => setTimeout(res, 500));
      out.male = T.rigs.map(R => R.source).join();
      api.redo();
      await h.wait(() => T.rigs.every(R => /Female/.test(R.source)));
      await new Promise(res => setTimeout(res, 500));
      api.redo(); api.redo();
      out.female = T.rigs.map(R => R.source).join();
      out.redo = h.json() === withFk;
      const again = api.probe(20).chars[1].joints.head;
      out.pose = Math.hypot(again[0] - probe[0], again[1] - probe[1], again[2] - probe[2]);
      out.bones = [male, api.rigInfo(1).bones.length, bone];
      return out;
    }, kneeTap, fileUrl('Characters', 'SK_Female.fbx'));
    ok('a character import is an undo step; FK keys of both wrestlers undo and redo on SK_Female', r.loaded.reason === 'models' && r.loaded.models === 'SK_Female.fbx,SK_Female.fbx' && r.undoB && r.undoA && r.redo && r.pose < 0.05,
      `fk.${r.bones[2]}.rot on A and B; pose of wrestler B after undo and redo differs by ${r.pose.toFixed(3)} cm`);
    ok('undo and redo switch between SK_Male and SK_Female', /SK_Male/.test(r.male) && !/Female/.test(r.male) && /SK_Female/.test(r.female), `${r.male} ↔ ${r.female}`);
  });

  // ---- bake freshness ----------------------------------------------------------------------------------------------------
  await section('stale bake', async () => {
    const r = await p.call(async knee => {
      const { api, e, h = window.__h } = window.__h, exp = e.io.exp, out = {};
      await api.setProject(knee);
      exp.exportOptions.step = 2;
      h.edit(1); h.edit(2);
      await exp.bake(); out.baked = exp.bakeIsCurrent();
      api.undo(); out.undo = exp.bakeIsCurrent();
      await exp.bake(); api.historyGoto(2); out.jump = exp.bakeIsCurrent();
      await exp.bake(); const list = await api.autosaves(); await api.restoreAutosave(list[0].id);
      await new Promise(res => setTimeout(res, 600));
      out.restore = exp.bakeIsCurrent();
      return out;
    }, kneeTap);
    ok('the bake is stale after undo, a jump in the history and a restored snapshot', r.baked && !r.undo && !r.jump && !r.restore, `bake ${r.baked}; undo ${r.undo}, jump ${r.jump}, restore ${r.restore}`);
  });

  // ---- without IndexedDB -------------------------------------------------------------------------------------------------
  await section('without IndexedDB', async () => {
    const page = await b.newPage(null);
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `
      (() => {
        const open = IDBFactory.prototype.open;
        IDBFactory.prototype.open = function (name) { if (name === ${JSON.stringify(DB)}) throw new DOMException('blocked for the test', 'SecurityError'); return open.apply(this, arguments); };
        window.__toasts = [];
        new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.classList && n.classList.contains('toast')) window.__toasts.push(n.textContent); }).observe(document, { subtree: true, childList: true });
      })();` });
    await page.goto(EDITOR_URL);
    await ready(page);
    const r = await page.call(async () => {
      const { T, api, H, h = window.__h } = window.__h, out = {};
      out.storage = H.storage();
      h.edit(1); h.edit(2);
      out.undo = [api.undo(), T.project.chars[0].base['hand_l.swivel'], api.redo(), api.history().storage];
      const id = await api.checkpoint('In memory');
      const list = await api.autosaves();
      out.snap = { id: typeof id, n: list.length, reason: list[0] && list[0].reason };
      h.edit(3);
      out.restored = await api.restoreAutosave(id).then(() => T.project.chars[0].base['hand_l.swivel']);
      await new Promise(res => setTimeout(res, 900));
      out.saved = T.saved;
      out.toasts = window.__toasts.filter(x => /IndexedDB/.test(x));
      EXT12.history.panel.open('steps');
      out.note = document.querySelector('.hist-pop .insp-head .hint').textContent + ' / ' + [...document.querySelectorAll('.hist-pop .note')].pop().textContent;
      return out;
    });
    ok('without IndexedDB the editor says so once and works in memory', r.storage.mode === 'memory' && r.toasts.length === 1 && r.undo.join() === 'true,1,true,memory' && r.snap.id === 'string' && r.snap.n === 1 && r.restored === 2 && r.saved === true && /memory only/.test(r.note),
      `${r.toasts.length} message: "${(r.toasts[0] || '').slice(0, 70)}…"; undo, redo, snapshot and restore work; panel: "${r.note.slice(0, 40)}…"`);
    const errors = page.console.filter(l => /^\[(error|exception)\]/.test(l) && !/IndexedDB is not available/.test(l) && !/FBXLoader/.test(l));
    ok('no unexpected errors without IndexedDB', errors.length === 0, errors.slice(0, 3).join(' | '));
    await page.close();
  });

  // ---- console -------------------------------------------------------------------------------------------------------------
  const noise = /FBXLoader|blocked for the test|full for the test|dropped for the test/;
  const errors = [...p.console, ...(p2 ? p2.console : [])].filter(l => /^\[(error|exception)\]/.test(l) && !noise.test(l));
  ok('no unexpected errors on the console', errors.length === 0, errors.slice(0, 4).join(' | '));
} catch (err) { failed++; console.error('ERROR', err.message); } finally { await b.close(); }
console.log(failed ? `${failed} check${failed === 1 ? '' : 's'} failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
