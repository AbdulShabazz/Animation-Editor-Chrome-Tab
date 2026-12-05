// Headless checks of the WINDOWS lane of the timeline (editor-src/patches/23-windowlane.mjs, editor/ext/windowlane.js):
//   node tools/tests/checks_windowlane.mjs
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9490)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work); the
//                    screenshots go to <MOTION_WORK>/windowlane
// The checks open the library clip Knee Tap Left Success (male) and edit its response windows with real mouse and
// key events (CDP Input) at 1680x1000: the rows and their pixels, moving and resizing a window, adding one with a
// double-click, the sweet spot kept inside its window, Esc during a drag, Delete, undo and redo, and the agreement of
// the lane with the notifies (list, card, sidecar, export). The Fail clip of the same move is checked as well.
// Prints one PASS or FAIL line per check.
import { Browser, WORK, ANIM, sleep } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';

const PORT = +(process.env.MOTION_PORT || 9490);
const OUT = path.join(WORK, 'windowlane');
const CLIP = 'Branch/Single Leg Series/Knee Tap Left Success/Male/T_KneeTap_L_S';
const FAIL = 'Branch/Single Leg Series/Knee Tap Left Fail/Male/T_KneeTap_L_F';
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ANIM, rel), 'utf8'));
fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- in the page ------------------------------------------------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, tl = e.tl, api = e.api;
  const t = window.__t = { toasts: [] };
  e.io.store.on('toast', (msg, kind) => t.toasts.push(`${kind || 'info'}: ${msg}`));
  t.json = () => JSON.stringify(T.project);
  t.steps = () => { const h = api.history(); return { index: h.index, length: h.length, reason: h.entries[h.index] ? h.entries[h.index].reason : null }; };
  t.list = () => api.windows.list();
  t.win = (char, i = 0) => t.list().filter(x => x.kind === 'window' && x.char === char)[i] || null;
  t.spot = (char, i = 0) => t.list().filter(x => x.kind === 'spot' && x.char === char)[i] || null;
  t.rowLabels = () => { tl.buildRows(); return tl.rows.map(r => `${r.lane ? r.lane.id : r.type}:${r.label}`); };
  // The page point of frame f on the WINDOWS row of wrestler ci (dx, dy: pixels from there).
  t.pt = (ci, f, dx = 0, dy = 0) => {
    const r = tl.cv.getBoundingClientRect(), row = api.windows.rows().find(x => x.ci === ci);
    if (!row) return null;
    const x = r.left + tl.x(f) + dx, y = r.top + row.mid + dy;
    return { x, y, hits: document.elementFromPoint(x, y) === tl.cv };
  };
  // The colour drawn at frame f on the WINDOWS row of wrestler ci, by default 5.5 px above the middle of the row:
  // inside a bar, above the letters of its name.
  t.px = (ci, f, dy = -5.5) => {
    tl.draw();
    const row = api.windows.rows().find(x => x.ci === ci), k = window.devicePixelRatio || 1;
    const d = tl.ctx.getImageData(Math.round(tl.x(f) * k), Math.round((row.mid + dy) * k), 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  t.cursor = () => tl.cv.style.cursor;
  t.baseKeys = () => T.project.chars.reduce((a, c) => a + Object.values(c.channels).reduce((b, ch) => b + ((ch && ch.keys) || []).length, 0), 0);
  // The notify cards of the Markers & Notifies tab: frame and duration fields.
  t.cards = () => [...document.querySelectorAll('.p-markers .ntf[data-notify]')].map(c => {
    const nums = c.querySelectorAll('.contact-head .num input');
    return { id: c.dataset.notify, sel: c.classList.contains('sel'), f: nums[0] ? +nums[0].value : null, dur: nums[1] ? +nums[1].value : null };
  });
  // Types a value into the frame field of a notify card and leaves the field (the card commits on blur).
  t.cardFrame = (id, v) => {
    const input = document.querySelector(`.p-markers .ntf[data-notify="${id}"] .contact-head .num input`);
    if (!input) return false;
    input.focus(); input.value = String(v); input.blur();
    return true;
  };
  t.state = () => ({ json: t.json(), steps: t.steps(), list: t.list(), sel: api.windows.selected() });
}

// Real input events (CDP Input) at page coordinates.
const mouse = (page, type, x, y, buttons = 0, clickCount = type === 'mouseMoved' ? 0 : 1) =>
  page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount });
async function hover(page, at) { await mouse(page, 'mouseMoved', at.x, at.y); await sleep(40); }
async function click(page, at) { await mouse(page, 'mouseMoved', at.x, at.y); await mouse(page, 'mousePressed', at.x, at.y, 1); await mouse(page, 'mouseReleased', at.x, at.y); await sleep(80); }
async function dblclick(page, at) {
  await mouse(page, 'mouseMoved', at.x, at.y);
  await mouse(page, 'mousePressed', at.x, at.y, 1, 1); await mouse(page, 'mouseReleased', at.x, at.y, 0, 1);
  await mouse(page, 'mousePressed', at.x, at.y, 1, 2); await mouse(page, 'mouseReleased', at.x, at.y, 0, 2);
  await sleep(120);
}
// Press at `from`, move in steps to `to`; release unless release is false.
async function drag(page, from, to, { steps = 8, release = true } = {}) {
  await mouse(page, 'mouseMoved', from.x, from.y);
  await mouse(page, 'mousePressed', from.x, from.y, 1);
  for (let i = 1; i <= steps; i++) await mouse(page, 'mouseMoved', from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps, 1);
  if (release) await mouse(page, 'mouseReleased', to.x, to.y);
  await sleep(80);
}
const KEYS = { Delete: [46, 'Delete'], Escape: [27, 'Escape'], Backspace: [8, 'Backspace'] };
// modifiers: 2 = Ctrl
async function press(page, key, modifiers = 0) {
  const [vk, code] = KEYS[key] || [key.toUpperCase().charCodeAt(0), 'Key' + key.toUpperCase()];
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, modifiers });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers });
  await sleep(80);
}
const pt = (page, ci, f, dx = 0, dy = 0) => page.eval(`window.__t.pt(${ci},${f},${dx},${dy})`);
const st = page => page.eval('window.__t.state()');
const shot = async (page, name) => {
  const r = await page.eval(`(()=>{const c=window.__editor.tl.cv.getBoundingClientRect();return {x:c.left,y:c.top,w:c.width,h:c.height}})()`);
  await page.eval('document.querySelectorAll(".toast").forEach(t=>t.remove())');
  await page.screenshot(path.join(OUT, name + '.png'), { x: r.x, y: r.y, width: r.w, height: r.h });
  await page.screenshot(path.join(OUT, name + '_zoom.png'), { x: r.x, y: r.y, width: 1000, height: 150, scale: 2 });
};
// The bar colour of a wrestler: blue for A (#2f66d6), red for B (#d23c3c); the empty row is dark.
const blue = c => c[2] - c[0] > 30, red = c => c[0] - c[2] > 30, dark = c => c[0] + c[1] + c[2] < 150 && !blue(c) && !red(c);

const b = await Browser.launch({ port: PORT });
try {
  const p = await b.newPage();
  await p.waitFor('window.__editor && window.__editor.api && window.__editor.api.windows && window.EXT12 && EXT12.notifies && EXT12.windows');
  await p.call(installHelpers);

  // ---- no windows: no rows, except on the Markers & Notifies tab
  await p.eval(`(()=>{const api=window.__editor.api;for(const n of api.notifies())api.removeNotify(n.id);MotionEditor.internals.ku("animate")})()`);
  let rows = await p.eval('window.__editor.api.windows.rows()');
  ok('a clip without windows shows no WINDOWS rows', rows.length === 0, JSON.stringify(rows));
  await p.eval('MotionEditor.internals.ku("markers")');
  rows = await p.eval('window.__editor.api.windows.rows()');
  ok('the Markers & Notifies tab shows one WINDOWS row per wrestler', rows.length === 2 && rows[0].char === 'A' && rows[1].char === 'B', JSON.stringify(rows.map(r => r.label)));
  await p.eval('MotionEditor.internals.ku("animate")');

  // ---- the library clip
  const proj = readJson(CLIP + '.motion.json'), side = readJson(CLIP + '.notifies.json');
  const fileWin = proj.notifies.filter(n => n.track === 'Windows');
  await p.eval(`window.__editor.api.setProject(${JSON.stringify(proj)})`);
  await sleep(500);
  const labels = await p.eval('window.__t.rowLabels()');
  // the NOTIFIES rows of the clip's tracks (since 2026-12-04 a throw also has the Cues_* tracks of its UWW states), then WINDOWS
  const tracks = [...new Set(proj.notifies.map(n => n.track))].filter(t => t !== 'Windows').sort().map(t => 'notifies:' + t);
  ok('the WINDOWS rows follow the NOTIFIES rows, and the plain row of the track Windows is replaced',
    same(labels.slice(0, tracks.length + 3), [...tracks, 'windows:Wrestler A', 'windows:Wrestler B', 'char:WRESTLER A']) && !labels.includes('notifies:Windows'), labels.slice(0, tracks.length + 3).join(', '));
  let s = await st(p);
  const lib = s.list.map(x => [x.kind, x.char, x.ci, x.name, x.f, x.dur]);
  ok('the windows of the clip are listed on the row of their wrestler', same(lib, fileWin.map(n => ['window', n.char, n.char === 'A' ? 0 : 1, n.name, n.f, n.dur])) && same(lib.map(x => x[4] + '-' + (x[4] + x[5])), ['0-20', '8-20']), JSON.stringify(lib));
  // (samples avoid the frames that are multiples of 5, where the grid lines of the ruler run)
  const px = {
    a17: await p.eval('window.__t.px(0, 17)'), a42: await p.eval('window.__t.px(0, 42)'),
    b4: await p.eval('window.__t.px(1, 4)'), b17: await p.eval('window.__t.px(1, 17)'), b42: await p.eval('window.__t.px(1, 42)'),
  };
  ok('pixels: A has a blue bar on frame 17 and nothing on frame 42', blue(px.a17) && dark(px.a42), JSON.stringify(px));
  ok('pixels: B has nothing on frame 4, a red bar on frame 17 and nothing on frame 42', dark(px.b4) && red(px.b17) && dark(px.b42));
  const doc = await p.eval('window.__editor.api.notifiesDoc(1)');
  const pick = list => list.filter(n => n.track === 'Windows').map(({ id, name, type, time, duration, frame, durationFrames, sourceFrame, sourceDurationFrames, track, class: c, payload, char, color }) =>
    ({ id, name, type, time, duration, frame, durationFrames, sourceFrame, sourceDurationFrames, track, c, payload, char, color }));
  ok('the sidecar of the loaded clip carries the windows exactly as the library file', same(pick(doc.notifies), pick(side.notifies)) && pick(side.notifies).length === 2);
  await shot(p, 'library');

  // hover: the cursor names what a drag does
  const cur = {};
  for (const [k, ci, f, dx] of [['end', 0, 20, 3], ['start', 1, 8, -3], ['body', 0, 10, 0], ['empty', 0, 50, 0]]) { await hover(p, await pt(p, 0 + ci, f, dx)); cur[k] = await p.eval('window.__t.cursor()'); }
  ok('hover: ends of a bar resize, the body moves, an empty spot does neither', cur.end === 'ew-resize' && cur.start === 'ew-resize' && cur.body === 'grab' && !/resize|grab/.test(cur.empty), JSON.stringify(cur));

  // ---- select with a click
  const states = [];                 // the project after each undo step made below
  const s0 = await st(p);
  states.push(s0.json);
  const idA = s0.list[0].id, idB = s0.list[1].id;
  let at = await pt(p, 1, 15);
  ok('the points of the checks hit the timeline canvas', at.hits && (await pt(p, 0, 70)).hits && (await pt(p, 1, 95)).hits);
  await click(p, at);
  s = await st(p);
  ok('a click selects the window (shared with the notify selection) and moves the playhead to its start',
    s.sel === idB && (await p.eval('EXT12.notifies.selected')) === idB && (await p.eval('window.__editor.app.frame')) === 8 && s.steps.index === s0.steps.index && s.json === s0.json);
  await p.eval('MotionEditor.internals.ku("markers")');
  let cards = await p.eval('window.__t.cards()');
  ok('the notify card of tab 7 shows the same selection', cards.some(c => c.id === idB && c.sel) && cards.filter(c => c.sel).length === 1);

  // ---- move and resize with real drags
  await drag(p, await pt(p, 1, 15), await pt(p, 1, 20));
  s = await st(p);
  ok('drag of a bar moves the window: B 8-20 becomes 13-25, one undo step "windows"', s.list.find(x => x.id === idB).f === 13 && s.list.find(x => x.id === idB).dur === 12
    && s.steps.index === s0.steps.index + 1 && s.steps.reason === 'windows' && s.list.find(x => x.id === idA).f === 0 && s.list.find(x => x.id === idA).dur === 20, JSON.stringify(s.list));
  states.push(s.json);
  await drag(p, await pt(p, 0, 20, 3), await pt(p, 0, 30, 3));
  s = await st(p);
  ok('drag of the end of a bar changes its length: A 0-20 becomes 0-30, one undo step', s.list.find(x => x.id === idA).f === 0 && s.list.find(x => x.id === idA).dur === 30 && s.steps.index === s0.steps.index + 2);
  states.push(s.json);
  await drag(p, await pt(p, 0, 0, -3), await pt(p, 0, 4, -3));
  s = await st(p);
  ok('drag of the start of a bar: A 0-30 becomes 4-30 (the end stays), one undo step', s.list.find(x => x.id === idA).f === 4 && s.list.find(x => x.id === idA).dur === 26 && s.steps.index === s0.steps.index + 3);
  states.push(s.json);
  await drag(p, await pt(p, 0, 10, 3), await pt(p, 0, 0, -100));
  s = await st(p);
  ok('a window cannot leave the clip: dragged far left it starts on frame 0 and keeps its length', s.list.find(x => x.id === idA).f === 0 && s.list.find(x => x.id === idA).dur === 26);
  states.push(s.json);

  // ---- add with a double-click
  const before = s;
  await dblclick(p, await pt(p, 1, 60));
  s = await st(p);
  const nw = s.list.find(x => x.kind === 'window' && x.char === 'B' && x.f === 60), ns = s.list.find(x => x.kind === 'spot' && x.char === 'B');
  const raw = nw && (await p.eval(`window.__editor.api.notifies().filter(n=>n.id===${JSON.stringify(nw.id)}||n.id===${JSON.stringify(ns && ns.id)})`));
  ok('double-click on an empty part of B adds BranchWindow_B for 0.35 s (21 frames) at that frame with a sweet spot in its middle',
    !!nw && nw.dur === 21 && nw.name === 'BranchWindow_B' && !!ns && ns.name === 'SweetSpot_B' && ns.f === 70 && ns.window === nw.id && ns.inside, JSON.stringify(s.list));
  ok('they are ordinary notifies on the track Windows of wrestler B, and the add is one undo step',
    raw && raw.length === 2 && raw.every(n => n.track === 'Windows' && n.char === 'B') && raw.find(n => n.id === nw.id).dur === 21 && raw.find(n => n.id === ns.id).dur === 0
    && s.steps.index === before.steps.index + 1 && s.sel === nw.id, JSON.stringify(raw));
  ok('pixels: the new bar is red on frame 75 of row B', red(await p.eval('window.__t.px(1, 75)')));
  states.push(s.json);

  // ---- the sweet spot stays inside its window
  await drag(p, await pt(p, 1, 70), await pt(p, 1, 95));
  s = await st(p);
  ok('a sweet spot dragged past the end of its window stops on its last open frame (80)', s.list.find(x => x.id === ns.id).f === 80 && s.steps.index === before.steps.index + 2);
  states.push(s.json);
  await drag(p, await pt(p, 1, 80), await pt(p, 1, 40));
  s = await st(p);
  ok('dragged before the start it stops on the first frame (60)', s.list.find(x => x.id === ns.id).f === 60 && s.steps.index === before.steps.index + 3);
  states.push(s.json);
  await drag(p, await pt(p, 1, 70), await pt(p, 1, 50));
  s = await st(p);
  ok('the sweet spot moves with its window: 60-81 becomes 40-61, the spot 60 becomes 40', s.list.find(x => x.id === nw.id).f === 40 && s.list.find(x => x.id === ns.id).f === 40 && s.steps.index === before.steps.index + 4);
  states.push(s.json);
  await drag(p, await pt(p, 1, 40, -3), await pt(p, 1, 45, -3));
  s = await st(p);
  ok('a shorter window takes the sweet spot along: start 40 to 45, the spot 40 becomes 45, one undo step',
    s.list.find(x => x.id === nw.id).f === 45 && s.list.find(x => x.id === nw.id).dur === 16 && s.list.find(x => x.id === ns.id).f === 45 && s.list.find(x => x.id === ns.id).inside && s.steps.index === before.steps.index + 5);
  states.push(s.json);
  await dblclick(p, await pt(p, 0, 12));
  s = await st(p);
  const sa = s.list.find(x => x.kind === 'spot' && x.char === 'A');
  ok('double-click on a bar adds its sweet spot on that frame (A, frame 12), one undo step', !!sa && sa.f === 12 && sa.window === idA && sa.name === 'SweetSpot_A' && s.steps.index === before.steps.index + 6);
  states.push(s.json);
  await dblclick(p, await pt(p, 0, 22));
  s = await st(p);
  ok('a second double-click moves that sweet spot (12 to 22) instead of adding one', s.list.filter(x => x.kind === 'spot' && x.char === 'A').length === 1 && s.list.find(x => x.id === sa.id).f === 22 && s.steps.index === before.steps.index + 7);
  states.push(s.json);
  await shot(p, 'edited');

  // ---- the lane, the notifies and the export agree
  const agreeState = s;
  const ntf = (await p.eval('window.__editor.api.notifies()')).filter(n => n.track === 'Windows').map(n => [n.id, n.char, n.f, n.dur]).sort();
  ok('api.notifies() and the lane list the same items', same(ntf, s.list.map(x => [x.id, x.char, x.f, x.dur]).sort()) && ntf.length === 5, JSON.stringify(ntf));
  await p.eval('MotionEditor.internals.ku("markers")');
  cards = await p.eval('window.__t.cards()');
  ok('the notify cards show the frames and durations of the lane', s.list.every(x => cards.some(c => c.id === x.id && c.f === x.f && c.dur === x.dur)), JSON.stringify(cards));
  const doc2 = await p.eval('window.__editor.api.notifiesDoc(1)');
  const fromDoc = d => d.notifies.filter(n => n.track === 'Windows').map(n => [n.id, n.char, n.sourceFrame, n.sourceDurationFrames, n.type, n.time]).sort();
  const expectDoc = s.list.map(x => [x.id, x.char, x.f, x.dur, x.kind === 'window' ? 'state' : 'notify', +(x.f / 60).toFixed(6)]).sort();
  ok('the sidecar holds the edited windows and sweet spots', same(fromDoc(doc2), expectDoc), JSON.stringify(fromDoc(doc2)));
  const ex = await p.eval(`(async()=>{const r=await window.__editor.api.exportClip({step:1,glb:false});return {meta:r.meta.notifies,side:r.files[r.meta.notifiesFile]?JSON.parse(r.files[r.meta.notifiesFile]):null}})()`);
  ok('the export (metadata and sidecar file) writes them unchanged', same(fromDoc({ notifies: ex.meta }), expectDoc) && ex.side && same(fromDoc(ex.side), expectDoc));
  s = await st(p);
  ok('the export did not change the project', s.json === agreeState.json && s.steps.index === agreeState.steps.index);
  // an edit in the card shows on the lane (one undo step)
  ok('the card commits a new frame', await p.eval(`window.__t.cardFrame(${JSON.stringify(idB)}, 10)`));
  s = await st(p);
  ok('an edit in the notify card shows on the lane (B 13 becomes 10)', s.list.find(x => x.id === idB).f === 10 && s.list.find(x => x.id === idB).dur === 12 && s.steps.index === agreeState.steps.index + 1);
  states.push(s.json);
  await p.eval('MotionEditor.internals.ku("animate")');

  // ---- Esc cancels a drag
  const e0 = await st(p);
  await drag(p, await pt(p, 0, 10, 3), await pt(p, 0, 30, 3), { release: false });
  const mid = await p.eval(`window.__t.list().find(x=>x.id===${JSON.stringify(idA)})`);
  await press(p, 'Escape');
  await mouse(p, 'mouseReleased', (await pt(p, 0, 30, 3)).x, (await pt(p, 0, 30, 3)).y);
  await sleep(80);
  s = await st(p);
  ok('Esc during a drag puts the window and its sweet spot back, without an undo step', mid.f === 20 && s.json === e0.json && s.steps.index === e0.steps.index, `during the drag A started on ${mid.f}`);
  // Ctrl+Z during a drag: the undo replaces the project, and the rest of the drag changes nothing
  await drag(p, await pt(p, 0, 10, 3), await pt(p, 0, 20, 3), { release: false });
  await press(p, 'z', 2);
  const to40 = await pt(p, 0, 40, 3);
  for (let i = 0; i < 4; i++) await mouse(p, 'mouseMoved', to40.x - 30 + i * 10, to40.y, 1);
  await mouse(p, 'mouseReleased', to40.x, to40.y);
  await sleep(80);
  s = await st(p);
  const undone = s;
  await p.eval('window.__editor.api.redo()');
  s = await st(p);
  ok('Ctrl+Z during a drag ends it: the undone state stays as it is and Redo returns to the state before',
    undone.json === states[states.length - 2] && undone.steps.index === e0.steps.index - 1 && s.json === e0.json && s.steps.index === e0.steps.index, `index ${undone.steps.index} / ${e0.steps.index}`);

  // ---- Delete
  const keys0 = await p.eval('window.__t.baseKeys()');
  await click(p, await pt(p, 1, 45));
  s = await st(p);
  ok('a click on a sweet spot selects it', s.sel === ns.id);
  await press(p, 'Delete');
  s = await st(p);
  ok('Delete removes the selected sweet spot and leaves its window, one undo step', !s.list.some(x => x.id === ns.id) && s.list.some(x => x.id === nw.id) && s.steps.index === e0.steps.index + 1);
  states.push(s.json);
  await click(p, await pt(p, 1, 55));
  await press(p, 'Delete');
  s = await st(p);
  ok('Delete removes a selected window, one undo step', !s.list.some(x => x.id === nw.id) && s.steps.index === e0.steps.index + 2);
  states.push(s.json);
  await click(p, await pt(p, 0, 8));
  await press(p, 'Delete');
  s = await st(p);
  ok('Delete of a window takes its sweet spot along (one undo step)', !s.list.some(x => x.char === 'A') && s.steps.index === e0.steps.index + 3 && s.list.length === 1, JSON.stringify(s.list));
  ok('Delete on the lane leaves the keys of the wrestlers alone', (await p.eval('window.__t.baseKeys()')) === keys0);
  states.push(s.json);
  await press(p, 'Delete');
  s = await st(p);
  ok('a second Delete with nothing selected removes nothing', s.json === states[states.length - 1] && s.steps.index === e0.steps.index + 3);
  await shot(p, 'deleted');

  // ---- undo and redo are exact
  const n = states.length - 1;
  let undoOk = true, redoOk = true;
  for (let i = n - 1; i >= 0; i--) { await p.eval('window.__editor.api.undo()'); if ((await p.eval('window.__t.json()')) !== states[i]) { undoOk = false; console.log(`  undo to state ${i} differs`); } }
  s = await st(p);
  ok(`${n} undo steps return the clip exactly as loaded`, undoOk && s.json === states[0] && same(s.list.map(x => [x.id, x.f, x.dur]), s0.list.map(x => [x.id, x.f, x.dur])));
  for (let i = 1; i <= n; i++) { await p.eval('window.__editor.api.redo()'); if ((await p.eval('window.__t.json()')) !== states[i]) { redoOk = false; console.log(`  redo to state ${i} differs`); } }
  ok(`${n} redo steps restore every state exactly`, redoOk && (await p.eval('window.__t.json()')) === states[n]);

  // ---- the plain NOTIFIES row of Windows comes back for a notify that belongs to no wrestler
  const loose = await p.eval(`window.__editor.api.addNotify({name:"Loose",track:"Windows",f:5})`);
  const withLoose = await p.eval('window.__t.rowLabels()');
  await p.eval(`window.__editor.api.removeNotify(${JSON.stringify(loose.id)})`);
  const without = await p.eval('window.__t.rowLabels()');
  ok('a notify of the track Windows without a wrestler brings the plain row back; without it the row is replaced again',
    withLoose.includes('notifies:Windows') && withLoose.includes('windows:Wrestler A') && !without.includes('notifies:Windows'), `${withLoose.join(', ')} / ${without.join(', ')}`);

  // ---- automation
  const r = await p.eval(`(()=>{const w=window.__editor.api.windows,s0=window.__t.steps().index,a=w.add(0,90,30),after=window.__t.steps().index;
    const u=w.update(a.spot.id,{f:2}),m=w.update(a.window.id,{f:10});return {a,after:after-s0,u,m,list:w.list().filter(x=>x.char==="A"),steps:window.__t.steps().index-s0}})()`);
  ok('api.windows.add(ci, frame, frames) keeps the window inside the clip (90 + 30 > 96: 66-96, spot 81), one undo step',
    r.a.window.f === 66 && r.a.window.dur === 30 && r.a.spot.f === 81 && r.after === 1, JSON.stringify(r.a));
  ok('api.windows.update keeps the sweet spot inside its window and moves it with the window', r.u.f === 66 && r.m.f === 10 && r.list.find(x => x.kind === 'spot').f === 10 && r.steps === 3, JSON.stringify(r.list));

  // ---- the Fail clip
  const fail = readJson(FAIL + '.motion.json');
  await p.eval(`window.__editor.api.setProject(${JSON.stringify(fail)})`);
  await sleep(400);
  s = await st(p);
  const fw = fail.notifies.filter(x => x.track === 'Windows').map(x => [x.char, x.f, x.dur]);
  // samples 4 frames before the end of each window and 2 frames before B's (not on a grid line: frames 0-20 and 8-20)
  const af = fw.find(x => x[0] === 'A'), bf = fw.find(x => x[0] === 'B'), near = w => w[1] + w[2] - 4;
  const fpx = { a: await p.eval(`window.__t.px(0, ${near(af)})`), b: await p.eval(`window.__t.px(1, ${near(bf)})`), before: await p.eval(`window.__t.px(1, ${bf[1] - 2})`) };
  ok('the Fail clip shows its two windows on the rows of A and B', same(s.list.map(x => [x.char, x.f, x.dur]), fw) && same(fw, [['A', 0, 20], ['B', 8, 12]])
    && blue(fpx.a) && red(fpx.b) && dark(fpx.before), `${JSON.stringify(fw)} ${JSON.stringify(fpx)}`);
  await shot(p, 'fail_clip');
  const errors = p.console.filter(x => /^\[(error|exception)\]/.test(x) && !/not cached|IndexedDB/i.test(x));
  ok('no errors in the console', !errors.length, errors.slice(0, 3).join(' | '));
} catch (e) {
  failed++;
  console.log('FAIL run stopped: ' + (e.stack || e));
} finally {
  await b.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
