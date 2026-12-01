// Headless checks of foot lock (editor/ext/footlock.js, editor-src/patches/19-footlock.mjs):
//   node tools/tests/checks_footlock.mjs
//
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9480)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work); the
//                    screenshots go to <MOTION_WORK>/footlock
//   MOTION_ONLY      regular expression: run only the sections whose names match
//
// Prints one PASS or FAIL line per check; the exit code is 1 when a check fails or a section stops early.
// The checks build their clips on the built-in mannequin: wrestler A stands with a left foot that drifts 3.4 cm
// while the pelvis sways (frames 0-66), steps (66-86) and stands again with a drift of 0.7 cm (86-120); the
// right foot and wrestler B stand still. A second clip kneels with a drifting knee and a hand posted on the mat.
// The last section runs the detection on the fixture T_KneeTap_R_S.motion.json with Characters/SK_Male.fbx.
// The UI checks use real mouse and key events (CDP Input) on the FOOT LOCK section of the Contacts tab and on
// the timeline rows, and save screenshots of the panel and the timeline.
import { Browser, WORK, ANIM, sleep } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';

const PORT = +(process.env.MOTION_PORT || 9480);
const OUT = path.join(WORK, 'footlock');
const TESTS = path.dirname(fileURLToPath(import.meta.url));
const fileUrl = (...parts) => pathToFileURL(path.join(ANIM, ...parts)).href;
fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
const ONLY = process.env.MOTION_ONLY ? new RegExp(process.env.MOTION_ONLY) : null;
async function section(name, fn) {
  if (ONLY && name !== 'start-up' && !ONLY.test(name)) return;
  try { await fn(); } catch (err) { failed++; console.log(`FAIL ${name}: the section stopped  ${err.message.split('\n')[0]}`); if (process.env.MOTION_STACK) console.log(err.stack); }
}

// ---- in the page ------------------------------------------------------------------------------------------
function installHelpers() {
  const e = window.__editor, T = e.app, core = MotionEditor.internals, X = EXT12, S = e.io.store;
  const t = window.__t = { e, T, core, X, api: e.api, fl: e.api.footLock, toasts: [] };
  S.on('toast', (msg, kind) => t.toasts.push(`${kind || 'info'}: ${msg}`));
  t.json = () => JSON.stringify(T.project);
  t.steps = () => { const h = e.api.history(); return { index: h.index, length: h.length, reason: h.entries[h.index] ? h.entries[h.index].reason : null }; };
  const keys = (...fv) => ({ keys: fv.map(([f, v]) => ({ f, v })) });
  const blank = (name, length) => {
    const P = e.api.project();
    Object.assign(P, { name, length, fps: 60, contacts: [], markers: [], tracks: [], notifies: [], drivers: { groups: [] } });
    for (const c of P.chars) { c.channels = {}; c.follow = { driver: 'none', allowH: true, allowV: true, allowR: true }; }
    return P;
  };
  // Wrestler A: the left foot drifts 3.4 cm on frames 0-60 while the pelvis sways, rests until 66, steps 20 cm
  // (66-86, 12 cm high) and drifts 0.7 cm until 120. Everything else stands still.
  t.sliding = async () => {
    const P = blank('Foot lock test', 120), A = P.chars[0];
    A.channels['pelvis.pos'] = keys([0, [0, -20, -6]], [60, [12, -24, 0]], [120, [0, -20, -6]]);
    A.channels['foot_l.pos'] = keys([0, [21, 8, 14]], [60, [24, 8, 15.5]], [66, [24, 8, 15.5]], [76, [30, 20, 24]], [86, [34, 8, 32]], [120, [34.5, 8, 32.5]]);
    await e.api.setProject(P);
    return t.json();
  };
  // Wrestler A kneels on the left knee (the pelvis drifts 2.7 cm) and posts the left hand on the mat (it drifts 2.5 cm).
  t.kneeling = async () => {
    const P = blank('Foot lock kneel', 60), A = P.chars[0];
    Object.assign(A.base, { 'pelvis.pos': [0, -44.5, 0], 'pelvis.rot': [40, 0, 0], 'torso.rot': [85, 0, 0], 'head.rot': [-40, 0, 0],
      'foot_l.pos': [9.5, 10, -40], 'foot_l.roll': -20, 'foot_l.yaw': 0, 'foot_l.swivel': 0, 'foot_r.pos': [-14, 8, 25], 'foot_r.roll': 0, 'foot_r.yaw': 0,
      'hand_r.pos': [-22, 40, 40] });
    A.channels['pelvis.pos'] = keys([0, [0, -44.5, 0]], [60, [2.5, -44.5, 1]]);
    await e.api.setProject(P);
    const ua = e.api.probe(0).chars[0].joints.upperarm_l, root = P.chars[0].base['root.pos'], h0 = [ua[0] - root[0] + 3, 5, ua[2] - root[2] + 6];
    const Q = e.api.project();
    Q.chars[0].channels['hand_l.pos'] = keys([0, h0], [60, [h0[0] + 2, 5, h0[2] + 1.5]]);
    await e.api.setProject(Q);
    return t.json();
  };
  // The largest distance (cm) between the positions of joints of wrestler ci on frames from..to (api.probe, 0.1 cm).
  t.travel = (ci, joints, from, to) => {
    const out = {};
    for (const j of joints) {
      const pts = [];
      for (let f = from; f <= to; f++) pts.push(e.api.probe(f).chars[ci].joints[j]);
      let m = 0;
      for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) m = Math.max(m, Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1], pts[a][2] - pts[b][2]));
      out[j] = +m.toFixed(2);
    }
    return out;
  };
  t.find = (char, eff, test = () => true) => t.fl.proposals().filter(x => x.char === char && x.eff === eff && test(x));
  t.pins = () => T.project.contacts.filter(c => c.type === 'pin');
  // The centre of an element in page coordinates.
  t.at = el => { if (typeof el === 'string') el = document.querySelector(el); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, top: r.top, bottom: r.bottom }; };
  t.sec = () => document.querySelector('.p-contacts .fl-sec');
  t.q = sel => { const s = t.sec(); return s && s.querySelector(sel); };
  t.labelOf = text => [...t.sec().querySelectorAll('label.check')].find(l => l.textContent.trim() === text);
  t.fieldOf = text => { const kv = [...t.sec().querySelectorAll('.kv')].find(k => k.querySelector('label') && k.querySelector('label').textContent === text); return kv && kv.querySelector('input'); };
  t.item = id => t.sec().querySelector(`.fl-item[data-id="${id}"]`);
  // What the section shows.
  t.panel = () => {
    const s = t.sec();
    if (!s) return null;
    const b = cls => s.querySelector(cls);
    return {
      count: (s.querySelector('.fl-count') || {}).textContent || '',
      items: [...s.querySelectorAll('.fl-item')].map(r => ({ id: r.dataset.id, checked: r.querySelector('input').checked, disabled: r.querySelector('input').disabled,
        name: r.querySelector('.fl-name').textContent, frames: r.querySelector('.fl-frames').textContent, slide: r.querySelector('.fl-slide').textContent,
        note: (r.querySelector('.fl-note') || {}).textContent || '' })),
      apply: b('.fl-apply').textContent, applyOn: !b('.fl-apply').disabled, clearOn: !b('.fl-clear').disabled,
      remove: b('.fl-remove').textContent, removeOn: !b('.fl-remove').disabled,
      stale: !!b('.fl-stale'), rule: (b('.fl-rule') || {}).textContent || '',
      limbs: Object.fromEntries([...s.querySelectorAll('.chiprow label.check')].map(l => [l.textContent.trim(), l.querySelector('input').checked])),
    };
  };
  // Timeline: the rows of the foot-lock lane, and the page point and canvas colour of a range on its row.
  t.laneRows = () => { const tl = e.tl; tl.buildRows(); return tl.rows.filter(r => r.lane && r.lane.id === 'footlock').map(r => ({ key: r.key, label: r.label, n: r.items.length })); };
  t.barAt = (key, frame) => {
    const tl = e.tl; tl.buildRows();
    const i = tl.rows.findIndex(r => r.key === key);
    if (i < 0) return null;
    const rc = tl.cv.getBoundingClientRect(), y = tl.rowY(i) + 10.5, x = tl.x(frame);
    tl.draw();
    const k = tl.cv.width / rc.width, px = tl.ctx.getImageData(Math.round(x * k), Math.round((y + 4) * k), 1, 1).data;
    return { x: rc.left + x, y: rc.top + y, rgb: [px[0], px[1], px[2]], visible: y > 24 && y < rc.height };
  };
}

async function openEditor(browser) {
  const page = await browser.newPage(fileUrl('MotionEditor.html'));
  await page.waitFor('window.__editor && window.__editor.api && window.__editor.api.footLock && window.EXT12 && window.EXT12.footLock');
  await page.call(installHelpers);
  return page;
}

// Real input events (CDP Input) at page coordinates or at the focused element.
const mouse = (page, type, x, y) => page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 });
async function click(page, x, y) { await mouse(page, 'mouseMoved', x, y); await mouse(page, 'mousePressed', x, y); await mouse(page, 'mouseReleased', x, y); await sleep(120); }
// Scrolls the element into view, then clicks its centre. expr: a CSS selector, or (el: true) an expression that gives the element.
async function clickOn(page, expr, { el = /^window\./.test(expr) } = {}) {
  const get = el ? expr : `document.querySelector(${JSON.stringify(expr)})`;
  const at = await page.eval(`(()=>{const el=${get};if(!el)return null;el.scrollIntoView({block:"center"});return window.__t.at(el)})()`);
  if (!at) throw new Error(`nothing to click: ${expr}`);
  await click(page, at.x, at.y);
  return at;
}
const KEYS = { Enter: [13, 'Enter'], Backspace: [8, 'Backspace'], End: [35, 'End'], Tab: [9, 'Tab'] };
async function press(page, key) {
  const [vk, code] = KEYS[key];
  const text = key === 'Enter' ? '\r' : undefined;
  await page.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, ...(text ? { text, unmodifiedText: text } : {}) });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
  await sleep(60);
}
async function type(page, text) {
  for (const ch of text) {
    const code = /\d/.test(ch) ? 'Digit' + ch : ch === '.' ? 'Period' : '';
    const vk = /\d/.test(ch) ? ch.charCodeAt(0) : ch === '.' ? 190 : 0;
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, code, windowsVirtualKeyCode: vk, text: ch, unmodifiedText: ch });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code, windowsVirtualKeyCode: vk });
  }
  await sleep(80);
}
const isAmber = ([r, g, b]) => r > 150 && g > 90 && g < 200 && b < 90;

const browser = await Browser.launch({ port: PORT });
let p;
try {
  await section('start-up', async () => {
    p = await openEditor(browser);
    const s = await p.eval(`(()=>{const f=window.__t.fl;return {keys:Object.keys(f).sort().join(),settings:f.settings(),lane:!!EXT12.timelineLanes.get("footlock")}})()`);
    ok('api.footLock is installed', /apply/.test(s.keys) && /detect/.test(s.keys) && /remove/.test(s.keys) && /proposals/.test(s.keys) && s.lane, s.keys);
    ok('default settings', s.settings.feet && !s.settings.knees && !s.settings.hands && s.settings.who === 'both' && s.settings.height === 3 && s.settings.speed === 25
      && s.settings.hold === 0.1 && s.settings.maxSlide === 10 && s.settings.blend === 0.05, JSON.stringify(s.settings));
    await clickOn(p, `[...document.querySelectorAll("nav.tabs button")].find(b=>b.textContent==="Contacts")`, { el: true });
    await sleep(200);
    const at = await p.eval(`(()=>{const heads=[...document.querySelectorAll(".p-contacts .sec-head")].map(h=>h.textContent.trim());return {tab:window.__t.T.tab,heads}})()`);
    const i = at.heads.findIndex(h => h.startsWith('FOOT LOCK'));
    ok('FOOT LOCK section in the Contacts tab, between SOLVE PRIORITY and GRIPS AND MAT PINS', at.tab === 'contacts' && i > 0
      && at.heads[i - 1].startsWith('SOLVE PRIORITY') && at.heads[i + 1].startsWith('GRIPS AND MAT PINS'), at.heads.join(' | '));
  });

  let before = null;
  await section('detection', async () => {
    before = await p.eval('window.__t.sliding()');
    const travel = await p.eval('window.__t.travel(0, ["ball_l", "foot_l"], 0, 66)');
    ok('the test clip: the left foot of A slides before foot lock', travel.ball_l > 2.5 && travel.foot_l > 2.5, JSON.stringify(travel));
    const r = await p.eval('window.__t.fl.detect()');
    const L = r.ranges.filter(x => x.char === 'A' && x.eff === 'foot_l'), R = r.ranges.filter(x => x.char === 'A' && x.eff === 'foot_r');
    ok('detection result at 60 fps', r.fps === 60 && r.frames === 121 && r.hold === 6 && r.blend === 3 && !r.stale && r.limbs === 4, `hold ${r.hold}, blend ${r.blend}, ${r.ms} ms`);
    ok('the drifting foot: one range over the planted frames', L.length === 2 && L[0].start <= 2 && L[0].end >= 60 && L[0].end <= 68 && L[0].status === 'new', L.map(x => x.id).join(', '));
    ok('the slide is measured', L[0].slide > 2.8 && L[0].slide < 4.2 && L[1].slide < 1.5, `${L[0].slide} cm, ${L[1] && L[1].slide} cm`);
    ok('the step is not a planted range', L.every(x => x.end < 70 || x.start > 82), L.map(x => `${x.start}-${x.end}`).join(', '));
    ok('the second plant after the step', L[1] && L[1].start >= 83 && L[1].start <= 90 && L[1].end === 120, L[1] && L[1].id);
    ok('the standing foot: the whole clip, no slide', R.length === 1 && R[0].start === 0 && R[0].end === 120 && R[0].slide < 0.1, R.map(x => `${x.id} ${x.slide}`).join());
    ok('wrestler B: both feet', r.ranges.filter(x => x.char === 'B').length === 2);
    ok('proposals are checked when they slide less than the maximum', r.ranges.every(x => x.checked && x.selectable));
    ok('flat on the mat: the anchor of a foot is the ankle at its rest height', L[0].pin.pos[1] === 8 && L[0].pin.yaw === 10 && L[0].pin.orient === true, JSON.stringify(L[0].pin));
    ok('blends outside the range, clipped to the clip', L[0].blendIn === 0 && L[0].blendOut === 3 && L[1].blendIn === 3 && L[1].blendOut === 0);
    const ui = await p.eval('window.__t.panel()');
    ok('the list shows every range with its frames and slide', ui.items.length === r.ranges.length && ui.items.every((it, k) => it.id === r.ranges[k].id && it.checked
      && it.frames === `${r.ranges[k].start}–${r.ranges[k].end}`) && ui.items.find(it => it.id === L[0].id).slide === `${L[0].slide.toFixed(1)} cm`
      && ui.items.find(it => it.id === L[0].id).name === 'A · Left foot', JSON.stringify(ui.items.map(i => `${i.name} ${i.frames} ${i.slide}`)));
    ok('the section counts them and offers Apply', ui.count === `${r.ranges.length} found` && ui.apply === `Apply ${r.ranges.length}` && ui.applyOn && ui.clearOn && !ui.removeOn, `${ui.count}, ${ui.apply}`);
    ok('the rule is stated', /At 60 fps: planted means within 3\.0 cm of the mat and slower than 25 cm\/s for at least 6 frames/.test(ui.rule) && /blends of 3 frames/.test(ui.rule), ui.rule);
    const rows = await p.eval('window.__t.laneRows()');
    ok('timeline: one row per wrestler and limb', rows.map(x => `${x.key}:${x.n}`).join() === 'footlock:A:foot_l:2,footlock:A:foot_r:1,footlock:B:foot_l:1,footlock:B:foot_r:1'
      && rows[0].label === 'Lock: L foot', rows.map(x => `${x.label} ${x.n}`).join(', '));
    const bar = await p.eval(`window.__t.barAt("footlock:A:foot_l", 30)`), gapPx = await p.eval(`window.__t.barAt("footlock:A:foot_l", 76)`);
    ok('timeline: the range is drawn as a bar, the step is not', bar && bar.visible && isAmber(bar.rgb) && !isAmber(gapPx.rgb), `${bar && bar.rgb} / ${gapPx && gapPx.rgb}`);
    await p.screenshot(path.join(OUT, 'footlock_page.png'));
    const panel = await p.eval(`(()=>{const s=window.__t.sec();s.scrollIntoView({block:"start"});const r=s.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:Math.min(r.height,window.innerHeight-r.top)}})()`);
    await p.screenshot(path.join(OUT, 'footlock_panel.png'), panel);
    const tl = await p.eval(`(()=>{const r=window.__editor.tl.cv.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height}})()`);
    await p.screenshot(path.join(OUT, 'footlock_timeline.png'), tl);
    ok('screenshots of the panel and the timeline', ['footlock_panel.png', 'footlock_timeline.png'].every(f => fs.statSync(path.join(OUT, f)).size > 5000), OUT);
  });

  let applied = null;
  await section('apply', async () => {
    const h0 = await p.eval('window.__t.steps()');
    const props = await p.eval('window.__t.fl.proposals()');
    await clickOn(p, '.p-contacts .fl-sec .fl-apply');
    await sleep(200);
    const h1 = await p.eval('window.__t.steps()');
    const pins = await p.eval('window.__t.fl.pins()');
    applied = await p.eval('window.__t.json()');
    ok('Apply (click) is one undo step "foot lock"', h1.length === h0.length + 1 && h1.index === h0.index + 1 && h1.reason === 'foot lock', `${h0.index}/${h0.length} → ${h1.index}/${h1.length} ${h1.reason}`);
    ok('one mat pin per checked range', pins.length === props.length && pins.every(c => c.type === 'pin' && c.enabled && c.footLock === true && c.name.startsWith('Foot lock: ')),
      pins.map(c => `${c.name} ${c.char} ${c.start}-${c.end}`).join(', '));
    const L0 = props.find(x => x.char === 'A' && x.eff === 'foot_l'), pin = pins.find(c => c.char === 'A' && c.eff === 'foot_l' && c.start === L0.start);
    ok('the pin covers the range with short blends, flat on the mat', pin && pin.end === L0.end && pin.blendIn === 0 && pin.blendOut === 3 && pin.pos[1] === 8 && pin.yaw === 10 && pin.orient === true && pin.name === 'Foot lock: Left foot',
      JSON.stringify(pin));
    const travel = await p.eval(`window.__t.travel(0, ["ball_l", "foot_l"], ${L0.start}, ${L0.end})`);
    ok('the foot holds still over the range (within 0.5 cm)', travel.ball_l <= 0.5 && travel.foot_l <= 0.5, JSON.stringify(travel));
    const L1 = props.filter(x => x.char === 'A' && x.eff === 'foot_l')[1];
    const travel2 = await p.eval(`window.__t.travel(0, ["ball_l"], ${L1.start}, ${L1.end})`);
    ok('the second plant holds still as well', travel2.ball_l <= 0.5, JSON.stringify(travel2));
    const ui = await p.eval('window.__t.panel()');
    ok('after Apply the list shows the ranges held by the new pins', ui.items.length > 0 && ui.items.every(i => i.disabled && !i.checked && /Held by “Foot lock: /.test(i.note))
      && !ui.applyOn && ui.removeOn && ui.remove === `Remove foot-lock pins (${pins.length})`, JSON.stringify(ui.items.map(i => i.note)).slice(0, 300));
    const step = await p.eval('window.__t.barAt("footlock:A:foot_l", 30)');
    ok('timeline: held ranges are grey', step && !isAmber(step.rgb), String(step && step.rgb));
  });

  await section('no duplicates', async () => {
    const h0 = await p.eval('window.__t.steps()'), n0 = await p.eval('window.__t.pins().length');
    const r1 = await p.eval('window.__t.fl.apply()');
    ok('Apply with nothing checked adds nothing and no step', r1.ok && r1.added.length === 0 && (await p.eval('window.__t.steps()')).length === h0.length);
    const r2 = await p.eval(`window.__t.fl.apply([{char:"A",eff:"foot_l",start:10,end:40}, {char:"A",eff:"foot_l",start:66,end:70}])`);
    ok('a range over a foot-lock pin is skipped and names it', r2.added.length === 0 && r2.skipped.length === 2 && r2.skipped.every(s => /overlaps “Foot lock: Left foot” \(frames 0–6\d\)/.test(s.reason)),
      r2.skipped.map(s => s.reason).join(' / '));
    const r3 = await p.eval('window.__t.fl.detect()');
    ok('detecting again proposes nothing over the pins', r3.ranges.length > 0 && r3.ranges.every(x => !x.selectable && x.status === 'held')
      && (await p.eval('window.__t.pins().length')) === n0 && (await p.eval('window.__t.steps()')).length === h0.length);
    const r4 = await p.eval(`window.__t.fl.apply([{char:"A",eff:"hand_l",start:10,end:20},{char:"A",eff:"hand_l",start:15,end:30},{char:"C",eff:"foot_l",start:1,end:5},{char:"A",eff:"nose",start:1,end:5},{char:"A",eff:"foot_r",start:5,end:500}])`);
    const why = re => r4.skipped.some(s => re.test(s.reason));
    ok('apply checks its ranges: overlaps within one call, unknown wrestler, limb and frames', r4.added.length === 1 && r4.skipped.length === 4
      && why(/another range of this call/) && why(/no such wrestler/) && why(/limb must be/) && why(/frames must be/),
      r4.skipped.map(s => s.reason).join(' / '));
    ok('a hand pin from apply(ranges) holds the orientation', r4.added[0] && r4.added[0].eff === 'hand_l' && Array.isArray(r4.added[0].rot) && r4.added[0].orient === true && r4.added[0].blendIn === 3);
    await p.eval('window.__t.api.undo()');
  });

  await section('undo and redo', async () => {
    const h = await p.eval('window.__t.steps()');
    ok('back at the state after Apply', (await p.eval('window.__t.json()')) === applied, `${h.index}/${h.length}`);
    await p.eval('window.__t.api.undo()');
    const u = await p.eval('window.__t.json()');
    ok('undo restores the project exactly', u === before && (await p.eval('window.__t.pins().length')) === 0);
    const ui = await p.eval('window.__t.panel()');
    ok('after undo the proposals are marked out of date and Apply waits for a detection', ui.stale && !ui.applyOn && (await p.eval('window.__t.fl.stale()')));
    await p.eval('window.__t.api.redo()');
    ok('redo restores the pins exactly', (await p.eval('window.__t.json()')) === applied);
    await p.eval('window.__t.api.undo()');
  });

  await section('existing pins', async () => {
    // a pin of A's right foot made by hand on frames 30-60 (blends 4 and 6): it acts on frames 26-66
    await p.eval(`(()=>{const T=window.__t.T;T.project.contacts.push({id:"userpin",type:"pin",name:"Right foot pin",char:"A",eff:"foot_r",start:30,end:60,blendIn:4,blendOut:6,enabled:true,orient:true,pos:[-21,8,-78],yaw:-14});window.__t.e.io.store.commit("contacts")})()`);
    const r = await p.eval('window.__t.fl.detect()');
    const R = r.ranges.filter(x => x.char === 'A' && x.eff === 'foot_r');
    ok('a planted range is cut around a pin of the same limb', R.length === 2 && R.every(x => x.status === 'trimmed' && x.selectable && /“Right foot pin” \(frames 30–60\) already holds the rest/.test(x.note)),
      R.map(x => `${x.id} ${x.status} ${x.note}`).join(' / '));
    ok('the pieces leave room for both blends', R[0].start === 0 && R[0].end + R[0].blendOut < 26 && R[1].start - R[1].blendIn > 66 && R[1].end === 120, R.map(x => `${x.start}-${x.end} (${x.blendIn}/${x.blendOut})`).join(', '));
    const ui = await p.eval('window.__t.panel()');
    ok('the list says which pin holds the rest', ui.items.filter(i => i.name === 'A · Right foot').every(i => /Right foot pin/.test(i.note)));
    await p.eval(`window.__t.fl.detect({hold: 1.5})`);
    const held = await p.eval(`window.__t.find("A", "foot_r")`);
    ok('a range with no piece long enough is listed as held and cannot be checked', held.length === 1 && held[0].status === 'held' && !held[0].selectable && !held[0].checked
      && /Held by “Right foot pin” \(frames 30–60\)/.test(held[0].note), held.map(x => `${x.id} ${x.status}`).join());
    ok('check() refuses a held range', (await p.eval(`window.__t.fl.check(${JSON.stringify(held[0].id)}, true)`)) === false);
    await p.eval(`window.__t.fl.detect({hold: 0.1})`);
    const res = await p.eval('window.__t.fl.apply()');
    const pins = await p.eval('window.__t.pins()');
    const user = pins.find(c => c.id === 'userpin'), mine = pins.filter(c => c.footLock && c.char === 'A' && c.eff === 'foot_r');
    const acts = c => [c.start - c.blendIn, c.end + c.blendOut];
    ok('Apply keeps the pin and adds pins that never act on the same frame', user && mine.length === 2 && mine.every(c => { const [a, b] = acts(c); return b < 26 || a > 66; }),
      mine.map(c => acts(c).join('-')).join(', '));
    ok('the result lists what was added', res.added.length === pins.length - 1 && res.skipped.length === 0);
  });

  await section('remove', async () => {
    const h0 = await p.eval('window.__t.steps()'), withPins = await p.eval('window.__t.json()');
    const n = await p.eval('window.__t.fl.pins().length');
    const ui0 = await p.eval('window.__t.panel()');
    ok('the button counts the foot-lock pins', ui0.removeOn && ui0.remove === `Remove foot-lock pins (${n})`, ui0.remove);
    await clickOn(p, '.p-contacts .fl-sec .fl-remove');
    await sleep(200);
    const h1 = await p.eval('window.__t.steps()'), pins = await p.eval('window.__t.pins()');
    ok('Remove foot-lock pins (click) takes them out in one step and keeps the other pin', n >= 5 && pins.length === 1 && pins[0].id === 'userpin'
      && h1.length === h0.length + 1 && h1.reason === 'foot lock removed', `${n} → ${pins.map(c => c.name).join()}, ${h1.reason}`);
    const ui = await p.eval('window.__t.panel()');
    ok('the list is detected again: the ranges can be applied again', !ui.removeOn && ui.items.some(i => !i.disabled && i.checked) && ui.applyOn);
    await p.eval('window.__t.api.undo()');
    ok('undo brings the pins back exactly', (await p.eval('window.__t.json()')) === withPins);
    const r = await p.eval('window.__t.fl.remove()');
    ok('api remove()', r.removed === n && r.step && (await p.eval('window.__t.fl.remove()')).removed === 0);
    // a pin renamed or copied without the flag is still recognised by its name; a user pin is not
    const id = await p.eval(`window.__t.fl.isFootLock({type:"pin",name:"Foot lock: Left knee"}) && !window.__t.fl.isFootLock({type:"pin",name:"Left foot pin"}) && window.__t.fl.isFootLock({type:"pin",name:"Mine",footLock:true}) && !window.__t.fl.isFootLock({type:"grip",name:"Foot lock: x"})`);
    ok('foot-lock pins are known by their flag or their name', id);
  });

  await section('mirror', async () => {
    await p.eval('window.__t.fl.apply()');
    const n = await p.eval('window.__t.fl.pins().length');
    await p.eval('window.__t.api.mirror()');
    const pins = await p.eval('window.__t.fl.pins()');
    ok('mirror keeps the foot-lock pins, with the side words swapped', pins.length === n && pins.some(c => c.name === 'Foot lock: Right foot' && c.char === 'A' && c.eff === 'foot_r' && c.start === 0 && c.end <= 68 && c.end >= 60));
    ok('Remove takes out the mirrored pins', (await p.eval('window.__t.fl.remove()')).removed === n);
  });

  await section('UI controls', async () => {
    await p.eval('window.__t.sliding()');
    await p.eval('window.__t.fl.clear()');
    let ui = await p.eval('window.__t.panel()');
    ok('without proposals: no list, no rows, Apply and Clear are off', ui.items.length === 0 && !ui.applyOn && !ui.clearOn && (await p.eval('window.__t.laneRows().length')) === 0);
    await clickOn(p, '.p-contacts .fl-sec .fl-detect');
    await sleep(150);
    ui = await p.eval('window.__t.panel()');
    ok('Detect (click) lists the ranges', ui.items.length === 5 && ui.applyOn && ui.apply === 'Apply 5', ui.items.map(i => i.id).join());
    // limbs
    await clickOn(p, 'window.__t.labelOf("Knees").querySelector("input")');
    await clickOn(p, 'window.__t.labelOf("Hands").querySelector("input")');
    let st = await p.eval('window.__t.fl.settings()');
    ui = await p.eval('window.__t.panel()');
    ok('the Knees and Hands boxes (click) switch the limbs and detect again', st.knees && st.hands && ui.limbs.Knees && ui.limbs.Hands && (await p.eval('EXT12.footLock.info.limbs')) === 12);
    await clickOn(p, 'window.__t.labelOf("Knees").querySelector("input")');
    await clickOn(p, 'window.__t.labelOf("Hands").querySelector("input")');
    // a number field: click, type, Enter
    await clickOn(p, 'window.__t.fieldOf("Min hold (s)")');
    await type(p, '1.5');
    await press(p, 'Enter');
    await sleep(150);
    st = await p.eval('window.__t.fl.settings()');
    ui = await p.eval('window.__t.panel()');
    ok('Min hold (typed) changes the limit and the list follows', st.hold === 1.5 && /at least 90 frames/.test(ui.rule) && ui.items.length === 3 && !ui.items.some(i => i.name === 'A · Left foot'),
      `${st.hold}: ${ui.items.map(i => i.frames).join(', ')}`);
    await clickOn(p, 'window.__t.fieldOf("Min hold (s)")');
    await type(p, '0.1');
    await press(p, 'Enter');
    await sleep(150);
    // Tab commits a field and moves on: the next field keeps the focus while the list is detected again
    await clickOn(p, 'window.__t.fieldOf("Max height (cm)")');
    await type(p, '2.5');
    await press(p, 'Tab');
    await sleep(150);
    const focus = await p.eval('document.activeElement === window.__t.fieldOf("Max speed (cm/s)")');
    st = await p.eval('window.__t.fl.settings()');
    ok('Tab commits a field and the next one keeps the focus', st.height === 2.5 && focus && /within 2\.5 cm/.test((await p.eval('window.__t.panel()')).rule));
    await type(p, '30');
    await press(p, 'Enter');
    await sleep(150);
    st = await p.eval('window.__t.fl.settings()');
    ok('the second field takes its value too', st.speed === 30, JSON.stringify(st));
    await p.eval('window.__t.fl.settings({height: 3, speed: 25})');
    await clickOn(p, 'window.__t.fieldOf("Max slide (cm)")');
    await type(p, '2');
    await press(p, 'Enter');
    await sleep(150);
    ui = await p.eval('window.__t.panel()');
    const big = ui.items.find(i => i.frames.startsWith('0–6') && i.name === 'A · Left foot');
    ok('Max slide (typed): a range that slides more is listed unchecked with the reason', big && !big.checked && !big.disabled && /Slides more than 2\.0 cm/.test(big.note) && ui.apply === 'Apply 4', big && big.note);
    await clickOn(p, 'window.__t.fieldOf("Max slide (cm)")');
    await type(p, '10');
    await press(p, 'Enter');
    await sleep(150);
    // the wrestler select (set programmatically: headless Chrome draws no select popup)
    await p.eval(`(()=>{const s=window.__t.sec().querySelector(".row select");s.value="A";s.dispatchEvent(new Event("change"))})()`);
    ui = await p.eval('window.__t.panel()');
    ok('the wrestler choice limits the list', ui.items.length === 3 && ui.items.every(i => i.name.startsWith('A ·')), ui.items.map(i => i.name).join(', '));
    // checkboxes of the list and bars of the timeline
    const L0 = ui.items.find(i => i.name === 'A · Left foot');
    await clickOn(p, `window.__t.item(${JSON.stringify(L0.id)}).querySelector("input")`);
    ui = await p.eval('window.__t.panel()');
    ok('a box of the list (click) unchecks its range', !ui.items.find(i => i.id === L0.id).checked && ui.apply === 'Apply 2'
      && !(await p.eval(`window.__t.fl.proposals().find(x=>x.id===${JSON.stringify(L0.id)}).checked`)));
    let bar = await p.eval(`window.__t.barAt("footlock:A:foot_l", 30)`);
    ok('timeline: an unchecked range is drawn as an outline', bar && !isAmber(bar.rgb), String(bar && bar.rgb));
    await click(p, bar.x, bar.y);
    ui = await p.eval('window.__t.panel()');
    bar = await p.eval(`window.__t.barAt("footlock:A:foot_l", 30)`);
    ok('a click on its timeline bar checks it again', ui.items.find(i => i.id === L0.id).checked && ui.apply === 'Apply 3' && isAmber(bar.rgb), String(bar.rgb));
    await clickOn(p, `window.__t.item(${JSON.stringify(ui.items[2].id)}).querySelector("button")`);
    ok('the arrow of a row goes to its first frame', (await p.eval('window.__t.T.frame')) === +ui.items[2].frames.split('–')[0]);
    // stale proposals
    await p.eval(`(()=>{const T=window.__t.T;T.project.chars[0].channels["foot_l.pos"].keys[1].v=[26,8,16];window.__t.e.io.store.commit("keys")})()`);
    ui = await p.eval('window.__t.panel()');
    ok('an edit marks the list out of date: Apply waits for Detect', ui.stale && !ui.applyOn);
    await clickOn(p, '.p-contacts .fl-sec .fl-detect');
    ui = await p.eval('window.__t.panel()');
    ok('Detect again brings Apply back', !ui.stale && ui.applyOn);
    await clickOn(p, '.p-contacts .fl-sec .fl-clear');
    ui = await p.eval('window.__t.panel()');
    ok('Clear (click) removes the list and the timeline rows', ui.items.length === 0 && (await p.eval('window.__t.laneRows().length')) === 0 && !ui.clearOn);
    await p.eval(`window.__t.fl.settings({who: "both"})`);
    // the section can be closed and stays closed while the panel is rebuilt
    await clickOn(p, 'window.__t.sec().querySelector(".sec-head")');
    await p.eval('window.__t.e.io.store.commit("test")');
    ok('the section stays closed when the panel is rebuilt', await p.eval('window.__t.sec().classList.contains("closed")'));
    await clickOn(p, 'window.__t.sec().querySelector(".sec-head")');
  });

  await section('30 fps', async () => {
    await p.eval('window.__t.sliding()');
    const t = await p.eval('window.__t.api.setTiming({fps: 30, keep: "duration"})');
    const r = await p.eval('window.__t.fl.detect()');
    const L = r.ranges.filter(x => x.char === 'A' && x.eff === 'foot_l');
    ok('at 30 fps the limits in frames follow the rate', t.ok && r.fps === 30 && r.frames === 61 && r.hold === 3 && r.blend === 2, `hold ${r.hold}, blend ${r.blend}`);
    ok('the same ranges in time', L.length === 2 && L[0].start <= 1 && L[0].end >= 30 && L[0].end <= 34 && L[1].start >= 41 && L[1].start <= 45 && L[1].end === 60 && Math.abs(L[0].slide - 3.35) < 0.5,
      L.map(x => `${x.start}-${x.end} ${x.slide}`).join(', '));
    const ui = await p.eval('window.__t.panel()');
    ok('the rule names the frames at 30 fps', /At 30 fps: .* at least 3 frames/.test(ui.rule) && /blends of 2 frames/.test(ui.rule), ui.rule);
    await p.eval('window.__t.fl.apply()');
    const travel = await p.eval(`window.__t.travel(0, ["ball_l", "foot_l"], ${L[0].start}, ${L[0].end})`);
    ok('the foot holds still at 30 fps', travel.ball_l <= 0.5 && travel.foot_l <= 0.5, JSON.stringify(travel));
  });

  await section('knees and hands', async () => {
    await p.eval('window.__t.kneeling()');
    const before = await p.eval('window.__t.travel(0, ["calf_l", "hand_l"], 0, 60)');
    const r = await p.eval('window.__t.fl.detect({who: "A", feet: true, knees: true, hands: true})');
    const K = r.ranges.find(x => x.eff === 'knee_l'), H = r.ranges.find(x => x.eff === 'hand_l');
    ok('a knee on the mat is found', K && K.start === 0 && K.end === 60 && K.selectable && K.checked, K && `${K.id} slide ${K.slide} height ${K.height}`);
    ok('a hand on the mat is found', H && H.start === 0 && H.end === 60 && H.checked && H.slide > 2 && H.slide < 3.5, H && `${H.id} slide ${H.slide} (before: ${JSON.stringify(before)})`);
    const radius = await p.eval('(()=>{const rig=window.__t.T.rigs[0].rig,r=t=>rig.segments.find(g=>g.tag===t).r;return {calf:r("calf_l"),hand:r("hand_l")}})()');
    ok('the knee pin: one shin radius above the mat, no orientation', Math.abs(K.pin.pos[1] - radius.calf) < 0.001 && K.pin.orient === false && K.pin.rot === undefined && K.pin.yaw === undefined, JSON.stringify(K.pin));
    ok('the hand pin: its average height (not below one hand radius) and orientation', H.pin.pos[1] >= radius.hand && H.pin.orient === true && H.pin.rot.length === 4, JSON.stringify(H.pin));
    await p.eval('window.__t.fl.apply()');
    const after = await p.eval('window.__t.travel(0, ["calf_l", "hand_l"], 0, 60)');
    ok('knee and hand hold still after Apply', after.calf_l <= 0.5 && after.hand_l <= 0.5, `before ${JSON.stringify(before)}, after ${JSON.stringify(after)}`);
    const rows = await p.eval('window.__t.laneRows()');
    ok('timeline rows for knees and hands', rows.some(x => x.label === 'Lock: L knee') && rows.some(x => x.label === 'Lock: L hand'), rows.map(x => x.label).join(', '));
    await p.eval('window.__t.fl.settings({who: "both", knees: false, hands: false})');
  });

  await section('settings kept', async () => {
    await p.eval('window.__t.fl.settings({height: 2.5, speed: 30})');
    const stored = await p.eval('JSON.parse(localStorage.getItem("motion-editor.footlock.v1"))');
    ok('the settings are stored', stored.height === 2.5 && stored.speed === 30);
    await p.eval('location.reload()');
    await sleep(500);
    await p.waitFor('window.__editor && window.__editor.api && window.__editor.api.footLock');
    await p.call(installHelpers);
    const st = await p.eval('window.__t.fl.settings()');
    ok('and come back after a reload', st.height === 2.5 && st.speed === 30 && st.feet && !st.knees);
    const bad = await p.eval('window.__t.fl.settings({height: -4, speed: "x", hold: 99})');
    ok('values outside the limits are clamped or ignored', bad.height === 0 && bad.speed === 30 && bad.hold === 5, JSON.stringify(bad));
    await p.eval('window.__t.fl.settings({height: 3, speed: 25, hold: 0.1})');
  });

  await section('game character', async () => {
    const rig = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(fileUrl('Characters', 'SK_Male.fbx'))})`);
    ok('load SK_Male', rig.bones.length === 23);
    const clip = JSON.parse(fs.readFileSync(path.join(TESTS, 'fixtures', 'T_KneeTap_R_S.motion.json'), 'utf8'));
    await p.eval(`window.__editor.api.setProject(${JSON.stringify(clip)})`);
    const r = await p.eval('window.__t.fl.detect({who: "both", feet: true, knees: true, hands: true})');
    const starts = ['A', 'B'].map(c => r.ranges.filter(x => x.char === c && x.eff.startsWith('foot') && x.start === 0).length);
    ok('Knee Tap (SK_Male): the standing feet are found on both wrestlers', r.ranges.length >= 4 && starts.every(n => n === 2), `${r.ranges.length} ranges in ${r.ms} ms: ${r.ranges.map(x => x.id).join(', ')}`);
    ok('the planted feet of the clip slide little', r.ranges.filter(x => x.eff.startsWith('foot') && x.snapped).every(x => x.slide < 5));
    const errors = p.console.filter(l => /\[(error|exception)\]/.test(l) && /foot ?lock/i.test(l));
    ok('no errors of foot lock in the console', errors.length === 0, errors.join(' | '));
    await p.eval(`MotionEditor.internals.ku("contacts")`);
    await sleep(300);
    await p.screenshot(path.join(OUT, 'footlock_kneetap.png'));
  });
} catch (err) {
  failed++;
  console.log('FAIL run stopped: ' + (err.stack || err));
} finally {
  await browser.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
