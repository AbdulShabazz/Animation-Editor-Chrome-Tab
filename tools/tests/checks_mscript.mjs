// Headless checks of the Script panel (editor/ext/mscript.js, editor/ext/mscript-core.js, editor-src/patches/24-mscript.mjs):
//   node tools/tests/checks_mscript.mjs
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9495)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work); the
//                    screenshots go to <MOTION_WORK>/mscript
// The checks open the library clip Knee Tap Left Success (male) at 1680x1000 and use real keys and mouse (CDP Input):
// S opens the panel on the decompiled clip; the block at the playhead and a click on a line number; typing applies one
// undo step "Script" per burst and undo shows the clip again; an error is marked on its line (status, squiggle, tooltip)
// and leaves the project alone; completion (Tab accepts), parameter hints that follow the parameter, a hover tooltip;
// the Relative view; live updates after edits made elsewhere, undo, timing and Quick Load; comments, an empty line and
// two statements that changed places survive a key moved elsewhere, a marker, a timing change, a change of data the
// statements do not show, and undo and redo (only the line of the change differs, and the merged text compiles to the
// project exactly); the fallbacks (a move in the user's own words: its time blocks are written anew; another clip: the
// whole script); Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z in the panel (an applied edit with its caret, edits of comments
// only, typing that is not applied, a script with an error while the clip changes elsewhere, the view); the kinematic
// checks (an unreachable push, a push too fast, a step with and without the weight shift, a lift of the only support,
// an impulse clamped at a joint limit), each on its own line. Prints one PASS or FAIL line per check.
// The merge itself is checked in Node by tools/tests/mscript_merge.mjs.
import { Browser, WORK, ANIM, sleep } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const MScript = require(path.join(ANIM, 'editor', 'ext', 'mscript-core.js'));
const PORT = +(process.env.MOTION_PORT || 9495);
const OUT = path.join(WORK, 'mscript');
const CLIP = 'Branch/Single Leg Series/Knee Tap Left Success/Male/T_KneeTap_L_S.motion.json';
const OTHER = 'Branch/Collar Tie Series/Collar Tie Left Fail/Male/T_CollarTieUp_L_F.motion.json';
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ANIM, rel), 'utf8'));
fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };

// ---- real input ------------------------------------------------------------------------------------------------
const mouse = (page, type, x, y, buttons = 0, clickCount = type === 'mouseMoved' ? 0 : 1) =>
  page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount });
async function click(page, at) { await mouse(page, 'mouseMoved', at.x, at.y); await mouse(page, 'mousePressed', at.x, at.y, 1); await mouse(page, 'mouseReleased', at.x, at.y); await sleep(100); }
const SPECIAL = { Tab: [9, 'Tab', '\t'], Enter: [13, 'Enter', '\r'], Escape: [27, 'Escape'], Backspace: [8, 'Backspace'], ArrowDown: [40, 'ArrowDown'], ArrowUp: [38, 'ArrowUp'], End: [35, 'End'], Home: [36, 'Home'] };
async function press(page, key, modifiers = 0) {
  const [vk, code] = SPECIAL[key] || [key.toUpperCase().charCodeAt(0), 'Key' + key.toUpperCase()];
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, modifiers });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers });
  await sleep(60);
}
// Types text with one key event per character (keyDown with text, which the browser turns into input events).
async function type(page, text) {
  for (const ch of text) {
    if (ch === '\n') { await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' }); await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); continue; }
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, text: ch, unmodifiedText: ch });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch });
    await sleep(12);
  }
  await sleep(60);
}
const shot = async (page, name, clip) => { await page.eval('document.querySelectorAll(".toast").forEach(t=>t.remove())'); await page.screenshot(path.join(OUT, name + '.png'), clip); };
const dockClip = page => page.eval(`(() => { const r = window.__editor.api.script.elements().dock.getBoundingClientRect(); return { x: Math.max(0, r.left - 4), y: 0, width: r.width + 8, height: 1000 }; })()`);

const b = await Browser.launch({ port: PORT });
try {
  const page = await b.newPage();
  await page.waitFor('window.__editor && window.__editor.api && window.__editor.api.script');
  await page.eval(`window.__editor.api.loadCharacter(${JSON.stringify(pathToFileURL(path.join(ANIM, 'Characters', 'SK_Male.fbx')).href)})`);
  const clip = readJson(CLIP);
  await page.eval(`window.__editor.api.setProject(${JSON.stringify(clip)})`);
  await page.eval(`(() => { const t = window.__t = { toasts: [] }; window.__editor.io.store.on('toast', (m, k) => t.toasts.push((k || 'info') + ': ' + m)); })()`);
  const S = () => page.eval('window.__editor.api.script.state()');
  const hist = () => page.eval(`(() => { const h = window.__editor.api.history(); return { index: h.index, length: h.length, reason: h.entries[h.index] ? h.entries[h.index].reason : null }; })()`);
  const canon = () => page.eval('MScript.canon(window.__editor.app.project)');
  const text = () => page.eval('window.__editor.api.script.text()');
  const caretTo = (off, end = off) => page.eval(`(() => { const ta = window.__editor.api.script.elements().ta; ta.focus(); ta.setSelectionRange(${off}, ${end}); ta.dispatchEvent(new Event('scroll')); return true; })()`);
  // page point of the character at offset `off` of the script
  const pointOf = off => page.eval(`(() => { const { ta } = window.__editor.api.script.elements(), cw = window.__editor.api.script.charWidth(), v = ta.value.slice(0, ${off});
    const line = v.split('\\n').length - 1, col = ${off} - (v.lastIndexOf('\\n') + 1), r = ta.getBoundingClientRect();
    const top = line * 18 - ta.clientHeight / 3; if (line * 18 < ta.scrollTop || line * 18 > ta.scrollTop + ta.clientHeight - 40) { ta.scrollTop = Math.max(0, top); ta.dispatchEvent(new Event('scroll')); }
    return { x: r.left + 10 + (col + 0.5) * cw - ta.scrollLeft, y: r.top + 6 + line * 18 + 9 - ta.scrollTop }; })()`);

  // ---- 1. S opens the panel on the decompiled clip
  await page.eval('document.body.focus(); document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  await press(page, 's');
  await sleep(300);
  {
    const s = await S(), t = await text();
    const want = MScript.decompile(await page.eval('window.__editor.api.project()'), { poses: await page.eval('MScriptPoses') }).text;
    const lay = await page.eval(`(() => { const d = window.__editor.api.script.elements().dock.getBoundingClientRect(), v = document.querySelector('section.center .viewport').getBoundingClientRect(); return { dw: Math.round(d.width), vr: Math.round(v.right), dl: Math.round(d.left), shown: getComputedStyle(window.__editor.api.script.elements().dock).display }; })()`);
    ok('S opens the Script panel; it shows the clip decompiled', s.open && t === want && lay.shown === 'flex', `${s.lines} lines; first block ${s.block ? `lines ${s.block.line}-${s.block.endLine}` : 'none'}`);
    ok('the viewport gives the panel its width', Math.abs(lay.vr - lay.dl) <= 1, `viewport right ${lay.vr}, panel left ${lay.dl}, panel ${lay.dw} px`);
    await shot(page, 'panel_clip');
  }

  // ---- 2. the block at the playhead; a click on a line number moves the playhead
  {
    const blocks = await page.eval('window.EXT12.script.state().compiled.blocks');
    const fr = [...new Set(blocks.map(x => x.f))].sort((a, c) => a - c);
    const f1 = fr[3];
    await page.eval(`window.__editor.api.script.elements(); MotionEditor.internals.Gt(${f1})`);
    await sleep(100);
    const s1 = await S(), want = blocks.filter(x => x.f === f1);
    ok('the block at the playhead is highlighted', s1.block && s1.block.line === Math.min(...want.map(x => x.line)) && s1.block.f === f1, `frame ${f1}: lines ${s1.block && s1.block.line}-${s1.block && s1.block.endLine}`);
    const target = blocks.filter(x => x.f === fr[6] && !x.time)[0];
    const g = await page.eval(`(() => { const { gutter, ta } = window.__editor.api.script.elements(); ta.scrollTop = Math.max(0, (${target.line} - 6) * 18); ta.dispatchEvent(new Event('scroll')); const r = gutter.getBoundingClientRect(); return { x: r.left + 25, y: r.top + 6 + (${target.line} - 1) * 18 + 9 - ta.scrollTop }; })()`);
    await sleep(50);
    await click(page, g);
    const fr2 = await page.eval('window.__editor.app.frame');
    ok('a click on a line number moves the playhead to that line\'s time', fr2 === fr[6], `line ${target.line} -> frame ${fr2} (want ${fr[6]})`);
  }

  // ---- 3. typing applies one undo step "Script"; undo shows the clip again
  {
    const t0 = await text(), c0 = await canon(), h0 = await hist();
    const m = /A\.pelvis\.to\(([-\d.]+)/.exec(t0.slice(t0.indexOf('delay(')));
    const at = t0.indexOf('delay(') + m.index + 'A.pelvis.to('.length;
    await caretTo(at, at + m[1].length);
    await type(page, '30');
    await sleep(700);
    const h1 = await hist(), c1 = await canon(), t1 = await text();
    const p1 = await page.eval('window.__editor.api.project()');
    const k = p1.chars[0].channels['pelvis.pos'].keys.find(x => x.v[2] === 30);
    ok('typing applies after a pause as one undo step "Script"', h1.index === h0.index + 1 && h1.reason === 'Script' && c1 !== c0 && !!k && t1 === t0.slice(0, at) + '30' + t0.slice(at + m[1].length),
      `history ${h0.index} -> ${h1.index} (${h1.reason}); pelvis key forward 30 on frame ${k && k.f}; the text kept as typed`);
    await shot(page, 'panel_edit');
    await page.eval('window.__editor.api.undo()');
    await sleep(200);
    ok('undo restores the clip and the panel shows it again', (await canon()) === c0 && (await text()) === t0, `history at ${(await hist()).index}`);
  }

  // ---- 4. an error: marked on its line, project untouched; the tooltip of the squiggle
  {
    const t0 = await text(), c0 = await canon(), h0 = await hist();
    const at = t0.indexOf('A.pelvis.to(', t0.indexOf('delay(')) + 'A.pelvis'.length;
    await caretTo(at);
    await type(page, 'x');
    await sleep(700);
    const s = await page.eval(`(() => { const st = window.__editor.api.script.elements().status; return { errors: +st.dataset.errors, squiggles: document.querySelectorAll('.ms-sq.error').length, markers: window.__editor.api.script.markers().filter(m => m.kind === 'error') }; })()`);
    const line = t0.slice(0, at).split('\n').length;
    ok('an error is marked on its line and the project is left as it is', s.errors === 1 && s.squiggles >= 1 && s.markers[0].line === line && /pelvisx/.test(s.markers[0].msg) && /Did you mean pelvis/.test(s.markers[0].msg) && (await canon()) === c0 && (await hist()).index === h0.index,
      `line ${s.markers[0] && s.markers[0].line}: ${s.markers[0] && s.markers[0].msg}`);
    const pt = await pointOf(at - 2);
    await mouse(page, 'mouseMoved', pt.x, pt.y); await sleep(600);
    const tip = (await S()).tip || '';
    ok('hovering the marked name shows the error', /error: .*no part pelvisx/.test(tip), tip.slice(0, 120));
    await shot(page, 'panel_error');
    await caretTo(at + 1);
    await press(page, 'Backspace');
    await sleep(700);
    ok('the corrected script equals the clip: nothing is applied', (await canon()) === c0 && (await hist()).index === h0.index && +(await page.eval('window.__editor.api.script.elements().status.dataset.errors')) === 0);
  }

  // ---- 5. completion with Tab; parameter hints that follow the parameter; hover tooltip
  {
    const t0 = await text();
    const endAt = t0.indexOf('\nend()');
    await caretTo(endAt);
    await type(page, '\nA.hand_r.sn');
    await sleep(150);
    const s1 = await S();
    await shot(page, 'completion');
    await press(page, 'Tab');
    await sleep(150);
    const t1 = await text(), s2 = await S();
    ok('completion lists the moves of A.hand_r filtered as typed; Tab accepts', s1.completion && s1.completion[0] === 'snapTo' && t1.slice(0, endAt + 17) === t0.slice(0, endAt) + '\nA.hand_r.snapTo(',
      `list after "sn": ${s1.completion && s1.completion.join(', ')}; inserted "${t1.slice(endAt + 1, endAt + 17)}"`);
    ok('after the parenthesis the grip targets are offered and the hint names the target', s2.completion && s2.completion.includes('B.elbow_r') && s2.signature && s2.signature.name === 'snapTo' && s2.signature.active === 0,
      `${s2.completion && s2.completion.length} targets; hint ${JSON.stringify(s2.signature)}`);
    await press(page, 'Escape');
    ok('Esc closes the completion list', !(await S()).completion);
    await type(page, 'B.elbow_r, { offset: [2, 0, 3] })');
    await press(page, 'Escape');
    // parameter hints of to(): the active parameter follows the commas
    await type(page, '\nA.hand_r.to(');
    const a0 = (await S()).signature;
    await type(page, '42, ');
    const a1 = (await S()).signature;
    await type(page, '-16, ');
    const a2 = (await S()).signature;
    const sigHtml = await page.eval(`window.__editor.api.script.elements().sig.innerHTML`);
    await shot(page, 'signature');
    await type(page, '96, { ');
    const a3 = (await S()).signature, comp = (await S()).completion;
    await press(page, 'Escape');
    await type(page, 'ease: \'out\' })');
    ok('parameter hints follow the parameter index', a0 && a0.name === 'to' && a0.active === 0 && a1.active === 1 && a2.active === 2 && a3.active === 3 && comp && comp.includes('ease') && comp.includes('ms'),
      `to( -> ${a0 && a0.active}, "42, " -> ${a1 && a1.active}, "-16, " -> ${a2 && a2.active}, "96, { " -> ${a3 && a3.active} with options ${comp && comp.join(', ')}`);
    await sleep(800);
    ok('the hint shows the current parameter in bold with its unit and description', /<span class="p-on">up cm<\/span>/.test(sigHtml) && /<b>up<\/b> \(cm\): Up\./.test(sigHtml), sigHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160));
    const t2 = await text();
    const off = t2.lastIndexOf('snapTo') + 2;
    const pt = await pointOf(off);
    await mouse(page, 'mouseMoved', pt.x, pt.y); await sleep(600);
    const tip = (await S()).tip || '';
    await shot(page, 'hover');
    ok('hovering a move shows its description and an example', /snapTo\(target/.test(tip) && /Grip a joint of the opponent/.test(tip) && /Standard: snapMs = 200 ms/.test(tip), tip.slice(0, 140));
    const p = await page.eval('window.__editor.api.project()');
    const g = p.contacts.find(c => c.char === 'A' && c.eff === 'hand_r' && c.tBone === 'lowerarm_r');
    ok('the typed lines are applied: a grip on B\'s right elbow blending in over 200 ms, its offset captured', !!g && g.blendIn === 12 && g.off.some(x => x !== 0) && g.wOff.join() === '0,3,2', g ? `start ${g.start}, blendIn ${g.blendIn}, wOff [${g.wOff.join(', ')}], bone-space offset captured [${g.off.join(', ')}]` : 'no grip');
    // the editor solved the offset of the new grip: the text is completed with it, so that it says the project exactly
    const t3 = await text(), said = MScript.compile(t3, { poses: await page.eval('MScriptPoses'), base: p });
    ok('the text is completed with what the editor solved (the offset of the new grip, in extras): it compiles to the project exactly', !!g && t3.slice(t3.lastIndexOf('extras(')).includes(`off: [${g.off.join(', ')}]`) && said.ok && MScript.canon(said.project) === MScript.canon(p) && !(await S()).dirty,
      said.ok ? MScript.diff(said.project, p).slice(0, 3).join('; ') || 'no difference' : said.errors.map(e => `L${e.line} ${e.msg}`).slice(0, 2).join('; '));
    await page.eval('window.__editor.api.setProject(' + JSON.stringify(clip) + ')');
    await sleep(200);
  }

  // ---- 6. Relative view
  {
    const c0 = await canon();
    const btn = await page.eval(`(() => { const r = [...document.querySelectorAll('.ms-seg button')].find(x => x.textContent === 'Relative').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await click(page, btn);
    const t = await text(), r = MScript.compile(t, { poses: await page.eval('MScriptPoses') });
    ok('Relative shows push() and rotBy(); it compiles to the same clip', (await S()).view === 'relative' && /\.push\(/.test(t) && /\.rotBy\(/.test(t) && r.ok && MScript.canon(r.project) === c0 && (await canon()) === c0,
      `${(t.match(/\.push\(/g) || []).length} push, ${(t.match(/\.rotBy\(/g) || []).length} rotBy`);
    await shot(page, 'panel_relative');
    const abs = await page.eval(`(() => { const r = [...document.querySelectorAll('.ms-seg button')].find(x => x.textContent === 'Absolute').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await click(page, abs);
  }

  // ---- 7. live updates after changes made elsewhere
  {
    await page.eval(`window.__editor.api.addMarker(5, 'Mark from the timeline', 'event')`); await sleep(150);
    const a = (await text()).includes("mark('Mark from the timeline')");
    await page.eval('window.__editor.api.undo()'); await sleep(150);
    const bnd = !(await text()).includes('Mark from the timeline');
    await page.eval(`window.__editor.api.setTiming({ fps: 30, keep: 'duration' })`); await sleep(150);
    const c = /fps: 30/.test(await text());
    await page.eval('window.__editor.api.undo()'); await sleep(150);
    const d = /fps: 60/.test(await text());
    await page.eval(`window.__editor.api.applyClip(${JSON.stringify(readJson(OTHER))}, { fps: 60 })`); await sleep(200);
    const e = (await text()).includes("clip('T_CollarTieUp_L_F'");
    ok('the panel follows edits made elsewhere, undo, timing and Quick Load', a && bnd && c && d && e, `marker ${a}, undo ${bnd}, timing ${c}, undo ${d}, Quick Load ${e}`);
    await page.eval('window.__editor.api.setProject(' + JSON.stringify(clip) + ')'); await sleep(200);
  }

  // ---- 8. the user's comments and layout survive changes made elsewhere (editor/ext/mscript-merge.js)
  const lineStart = (t, line) => t.split('\n').slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0);
  const timeLines = async () => (await page.eval('window.EXT12.script.state().compiled.blocks')).filter(x => x.time).map(x => x.line);
  const exact = () => page.eval('(() => { const s = window.EXT12.script.state(); return !!(s.compiled && s.compiled.ok) && s.text === window.__editor.api.script.text() && MScript.canon(s.compiled.project) === MScript.canon(window.__editor.app.project); })()');
  const editElsewhere = body => page.eval(`(() => { const I = MotionEditor.internals, p = I.T.project; const out = (${body})(p); I.$e('key'); return out; })()`);
  const isCode = l => !/^\s*(\/\/|$)/.test(l) && !/^(extras\(|\s|\}\)|\])/.test(l);
  const MINE = ['// my note: the level change', '   // hips first', '// (both let go)'];
  const hasMine = t => MINE.every(c => t.includes(c));
  // the lines of b that a does not have, and of a that b does not have (lines that only moved do not count)
  function lineDiff(a, b) {
    const count = new Map();
    for (const l of a.split('\n')) count.set(l, (count.get(l) || 0) + 1);
    const added = [];
    for (const l of b.split('\n')) { const n = count.get(l) || 0; if (n) count.set(l, n - 1); else added.push(l); }
    const removed = [];
    for (const [l, n] of count) for (let i = 0; i < n; i++) removed.push(l);
    return { added, removed };
  }
  let mine = null;              // the text with the comments, for the checks below
  {
    await page.eval(`window.__editor.api.script.reset({ forget: true })`); await sleep(200);
    const t0 = await text(), h0 = await hist(), c0 = await canon();
    // a comment line above the fourth time block: a click puts the caret at the start of its line
    let tl = await timeLines();
    await click(page, await pointOf(lineStart(t0, tl[3])));
    await press(page, 'Home');
    await type(page, MINE[0] + '\n');
    // a comment after the first line of the statement under it
    let t = await text();
    await caretTo(lineStart(t, tl[3] + 2)); await press(page, 'End');
    await type(page, MINE[1]);
    await sleep(500);
    // an empty line above the sixth time block
    t = await text(); tl = await timeLines();
    await caretTo(lineStart(t, tl[5])); await type(page, '\n');
    // two statements of one line change places: the second is deleted and typed again above the first, with a comment line
    t = await text();
    const ls = t.split('\n'), i = ls.findIndex((l, k) => /^[AB]\.[a-z_]+\.release\(\)$/.test(l) && /^[AB]\.[a-z_]+\.release\(\)$/.test(ls[k + 1] || '') && l !== ls[k + 1]);
    const first = ls[i], second = ls[i + 1];
    // (typed first: with the statement twice the script has an error, so no state in between is applied)
    await caretTo(lineStart(t, i + 1));
    await type(page, MINE[2] + '\n' + second + '\n');
    await press(page, 'ArrowDown'); await press(page, 'ArrowDown', 8); await press(page, 'Backspace');
    await sleep(700);
    const t1 = await text(), h1 = await hist(), s1 = await S();
    const k = t1.split('\n').indexOf(MINE[2]);
    ok('comments, an empty line and two statements that change places are typed: nothing is applied, the history stays', i >= 0 && h1.index === h0.index && h1.length === h0.length && (await canon()) === c0 && !s1.dirty && s1.ok && (await exact())
      && t1.includes('\n' + MINE[0] + '\n') && t1.includes(MINE[1] + '\n') && t1.split('\n')[k + 1] === second && t1.split('\n')[k + 2] === first && t1.split('\n').length === t0.split('\n').length + 3 && s1.versions.count >= 2,
      `${t1.split('\n').length - t0.split('\n').length} lines more; ${second} now above ${first}; ${s1.versions && s1.versions.count} versions of the text of this state`);
    mine = t1;
    await shot(page, 'panel_comments', await dockClip(page));

    // a key moved elsewhere (the value of a key of A's right hand, one undo step)
    const key = await editElsewhere(`p => { const ks = p.chars[0].channels['hand_r.pos'].keys, k = ks[Math.floor(ks.length / 2)]; k.v = [k.v[0] + 5, k.v[1], k.v[2] - 3]; return { f: k.f, v: k.v }; }`);
    await sleep(300);
    const t2 = await text(), s2 = await S(), d12 = lineDiff(t1, t2);
    ok('a key moved elsewhere: one line of the script changes and it has the new values; comments, empty line and order stay', d12.added.length === 1 && d12.removed.length === 1 && d12.added[0].includes(`A.hand_r.to(${[key.v[2], key.v[0], key.v[1]].join(', ')}`) && hasMine(t2) && s2.merged && s2.merged.level === 'statement' && !s2.dirty,
      `frame ${key.f}: ${d12.added.length} line new (${(d12.added[0] || '').trim().slice(0, 60)} ...), merge level ${s2.merged && s2.merged.level}`);
    ok('the merged text compiles to the project exactly', await exact());
    // undo and redo from elsewhere
    await page.eval('window.__editor.api.undo()'); await sleep(250);
    const u1 = await text();
    await page.eval('window.__editor.api.redo()'); await sleep(250);
    const r1 = await text();
    ok('undo and redo made elsewhere show the text each state had, to the character', u1 === t1 && r1 === t2, `undo ${u1 === t1}, redo ${r1 === t2}`);
    // a marker on a key frame that has none
    const mf = await page.eval(`(() => { const p = window.__editor.app.project, has = new Set(p.markers.map(m => m.f)); return p.chars[0].channels['hand_r.pos'].keys.map(k => k.f).find(f => f > ${key.f} && !has.has(f)); })()`);
    await page.eval(`window.__editor.api.addMarker(${mf}, 'Mark from the timeline', 'event')`); await sleep(300);
    const t3 = await text(), d23 = lineDiff(t2, t3);
    ok('a marker added elsewhere: one mark() line is new, the rest of the statements and the comments stay', t3.includes("mark('Mark from the timeline')") && d23.added.filter(isCode).length === 1 && d23.removed.filter(isCode).length === 0 && hasMine(t3) && (await exact()) && (await S()).merged.level === 'statement',
      `frame ${mf}: +${d23.added.length} -${d23.removed.length} lines (extras included)`);
    // a timing change
    await page.eval(`window.__editor.api.setTiming({ fps: 30, keep: 'duration' })`); await sleep(350);
    const t4 = await text(), s4 = await S();
    ok('a timing change elsewhere: the script follows, the comments stay', /fps: 30/.test(t4) && hasMine(t4) && (await exact()) && s4.merged && (s4.merged.level === 'statement' || s4.merged.level === 'block'), `merge level ${s4.merged && s4.merged.level}, ${lineDiff(t3, t4).added.length} lines new`);
    await page.eval('window.__editor.api.undo()'); await sleep(250);
    const u4 = await text();
    // data the statements do not show (a field of the project, as the chain cards are): only extras() changes
    await editElsewhere(`p => { p.scriptCheckCards = [{ id: 'card-1', clip: 'T_Next' }]; }`); await sleep(300);
    const t5 = await text(), above = x => x.slice(0, x.lastIndexOf('extras('));
    ok('undo of the timing change gives the text before; a change of data the statements do not show leaves every line above extras() alone', u4 === t3 && above(t5) === above(t3) && t5 !== t3 && /scriptCheckCards/.test(t5.slice(t5.lastIndexOf('extras('))) && (await exact()),
      `undo ${u4 === t3}; lines above extras() equal ${above(t5) === above(t3)}`);
    await page.eval('window.__editor.api.undo()'); await sleep(250);
  }

  // ---- 9. the fallbacks: time blocks, then the whole script
  {
    // the user's own words: a move with a duration keys a later frame; a change of that key cannot be put into the statement
    let t = await text(), tl = await timeLines();
    const h0 = await hist();
    await caretTo(lineStart(t, tl[6]));
    await type(page, 'B.head.rot(-20, 12, 0, { ms: 50 })');
    await press(page, 'Escape');
    await type(page, '\n');
    await sleep(700);
    const h1 = await hist(), tA = await text();
    const made = await page.eval(`(() => { const k = window.__editor.app.project.chars[1].channels['head.rot'].keys.find(k => k.v[0] === -20 && k.v[1] === 12); return k ? k.f : null; })()`);
    ok('a move with a duration is typed and applied (one step "Script")', h1.index === h0.index + 1 && h1.reason === 'Script' && made !== null && (await exact()), `the key it made is on frame ${made}`);
    await editElsewhere(`p => { const k = p.chars[1].channels['head.rot'].keys.find(k => k.v[0] === -20 && k.v[1] === 12); k.v = [-25, 12, 0]; }`); await sleep(300);
    const tB = await text(), sB = await S(), dAB = lineDiff(tA, tB);
    const label = await page.eval(`window.__editor.api.script.elements().status.textContent`);
    ok('the key it made is changed elsewhere: its time blocks are written anew, the rest of the text and its comments stay, the result is exact', sB.merged && sB.merged.level === 'block' && (await exact()) && hasMine(tB) && /B\.head\.rot\(-25, 12, 0/.test(tB) && !tB.includes('{ ms: 50 }') && dAB.added.length <= 8 && /blocks rewritten/.test(label),
      `merge level ${sB.merged && sB.merged.level}; ${dAB.added.length} lines new, ${dAB.removed.length} gone; status "${label}"`);
    await shot(page, 'panel_blocks', await dockClip(page));
    // nothing of the text applies to another clip: the script is written anew; the step before shows the text again
    const hB = await hist();
    await page.eval(`window.__editor.api.applyClip(${JSON.stringify(readJson(OTHER))}, { fps: 60 })`); await sleep(350);
    const tC = await text();
    const want = MScript.decompile(await page.eval('window.__editor.api.project()'), { poses: await page.eval('MScriptPoses') }).text;
    ok('a change that cannot be merged (Quick Load of another clip): the whole script is written anew and is exact', tC === want && !MINE.some(c => tC.includes(c)) && (await exact()), `${tC.split('\n').length} lines, none of the old text`);
    await page.eval(`window.__editor.api.historyGoto(${hB.index})`); await sleep(300);
    ok('back on the step before the Quick Load the text with its comments is shown again', (await text()) === tB && (await exact()));
  }

  // ---- 10. Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z in the panel
  {
    await page.eval('window.__editor.api.setProject(' + JSON.stringify(clip) + ')'); await sleep(250);
    await page.eval(`window.__editor.api.script.reset({ forget: true })`); await sleep(200);
    const t0 = await text(), c0 = await canon(), h0 = await hist();
    const CTRL = 2, SHIFT = 8;
    const sel = async () => (await S()).caret;
    // an applied edit
    const m = /A\.pelvis\.to\(([-\d.]+)/.exec(t0.slice(t0.indexOf('delay(')));
    const at = t0.indexOf('delay(') + m.index + 'A.pelvis.to('.length;
    await caretTo(at, at + m[1].length);
    await type(page, '30');
    await sleep(700);
    const tA = await text(), cA = await canon(), hA = await hist();
    await press(page, 'z', CTRL); await sleep(250);
    const hU = await hist(), tU = await text(), selU = await sel();
    ok('Ctrl+Z in the panel takes back the applied edit: the editor steps back and the text is as before, the caret where the typing began', hA.index === h0.index + 1 && hU.index === h0.index && tU === t0 && (await canon()) === c0 && selU[0] === at && selU[1] === at + m[1].length,
      `history ${hA.index} -> ${hU.index}; selection ${selU.join('-')} (the number, ${at}-${at + m[1].length})`);
    await press(page, 'y', CTRL); await sleep(250);
    const hR = await hist(), tR = await text(), selR = await sel();
    ok('Ctrl+Y brings the edit back: the same text, the caret after the typed text', hR.index === hA.index && tR === tA && (await canon()) === cA && selR[0] === at + 2 && selR[1] === at + 2, `history ${hR.index}; caret ${selR[0]} (want ${at + 2})`);
    await press(page, 'z', CTRL); await sleep(200);
    await press(page, 'z', CTRL | SHIFT); await sleep(250);
    ok('Ctrl+Shift+Z is redo as well', (await hist()).index === hA.index && (await text()) === tA);

    // edits of comments only: no history step, yet Ctrl+Z takes them back one by one and no undo loses them
    let tl = await timeLines();
    await caretTo(lineStart(tA, tl[2])); await type(page, '// note one\n'); await sleep(600);
    const tN1 = await text();
    tl = await timeLines();
    await caretTo(lineStart(tN1, tl[4])); await type(page, '// note two\n'); await sleep(600);
    const tN2 = await text(), hN = await hist(), sN = await S();
    await press(page, 'z', CTRL); await sleep(200);
    const z1 = await text(), hz1 = await hist(), selZ = await sel();
    await press(page, 'z', CTRL); await sleep(200);
    const z2 = await text(), hz2 = await hist();
    await press(page, 'z', CTRL); await sleep(250);
    const z3 = await text(), hz3 = await hist();
    ok('comments only: no history step; Ctrl+Z takes back the second note, the first note, then the applied edit', hN.index === hA.index && hN.length === hA.length && sN.versions.count === 3 && z1 === tN1 && hz1.index === hA.index && z2 === tA && hz2.index === hA.index && z3 === t0 && hz3.index === h0.index && selZ[0] === lineStart(tN1, tl[4]),
      `versions ${sN.versions.count}; history ${hN.index}, ${hz1.index}, ${hz2.index}, ${hz3.index}; the caret returns to the line of the note (${selZ[0]})`);
    await press(page, 'y', CTRL); await sleep(250);
    const y1 = await text();
    await press(page, 'y', CTRL); await sleep(200);
    const y2 = await text();
    await press(page, 'y', CTRL); await sleep(200);
    const y3 = await text(), hy3 = await hist();
    ok('Ctrl+Y three times: the edit, the first note, the second note, each text to the character', y1 === tA && y2 === tN1 && y3 === tN2 && hy3.index === hA.index && (await canon()) === cA, `${y1 === tA}, ${y2 === tN1}, ${y3 === tN2}`);
    await page.eval('window.__editor.api.undo()'); await sleep(250);
    const e1 = await text();
    await page.eval('window.__editor.api.redo()'); await sleep(250);
    ok('undo and redo made elsewhere keep the notes: the state shows its newest text again', e1 === t0 && (await text()) === tN2);

    // typing that is not applied: a script with an error
    const tE = await text(), hE = await hist(), cE = await canon();
    const bad = tE.indexOf('A.pelvis.to(', tE.indexOf('delay(')) + 'A.pelvis'.length;
    await click(page, await pointOf(bad - 1)); await caretTo(bad);
    await type(page, 'x');
    await sleep(600);
    const sErr = await S(), errs = +(await page.eval('window.__editor.api.script.elements().status.dataset.errors'));
    await press(page, 'z', CTRL); await sleep(200);
    const tZ = await text(), sZ = await S(), errsZ = +(await page.eval('window.__editor.api.script.elements().status.dataset.errors'));
    ok('a script with an error: Ctrl+Z first takes back the typing that is not applied; the history stays', sErr.dirty && errs === 1 && tZ === tE && !sZ.dirty && errsZ === 0 && (await hist()).index === hE.index && (await canon()) === cE && sZ.caret[0] === bad,
      `errors ${errs} -> ${errsZ}; history ${(await hist()).index}; caret ${sZ.caret[0]} (want ${bad})`);
    await press(page, 'y', CTRL); await sleep(600);
    const tY = await text(), sY = await S();
    ok('Ctrl+Y brings the unapplied typing back (with its error)', tY === tE.slice(0, bad) + 'x' + tE.slice(bad) && sY.dirty && +(await page.eval('window.__editor.api.script.elements().status.dataset.errors')) === 1 && (await hist()).index === hE.index);
    // a change made elsewhere while the script has an error: the typing stays, the change is merged in
    const key = await editElsewhere(`p => { const ks = p.chars[1].channels['hand_l.pos'].keys, k = ks[ks.length - 2]; k.v = [k.v[0] + 2, k.v[1], k.v[2]]; return { f: k.f, v: k.v }; }`);
    await sleep(700);
    const tM = await text(), sM = await S(), hM = await hist();
    ok('a change made elsewhere while the script has an error: it is merged into the text and the typing stays as it is', hM.index === hE.index + 1 && tM.includes('A.pelvisx.to(') && tM.includes(`B.hand_l.to(${[key.v[2], key.v[0], key.v[1]].join(', ')}`) && tM.includes('// note one') && sM.dirty && !sM.ok,
      `history ${hE.index} -> ${hM.index}; the error is still marked: ${!sM.ok}`);
    await caretTo(tM.indexOf('A.pelvisx.to(') + 'A.pelvisx'.length); await press(page, 'Backspace'); await sleep(700);
    ok('the error corrected: the text says the project, nothing is applied', (await exact()) && !(await S()).dirty && (await hist()).index === hM.index && (await text()).includes('// note two'));

    // typing taken back inside the 300 ms before the compile is never applied
    const tQ = await text(), hQ = await hist(), cQ = await canon();
    const q = /B\.pelvis\.rot\(([-\d.]+)/.exec(tQ), qa = q.index + 'B.pelvis.rot('.length;
    await caretTo(qa, qa + q[1].length);
    await type(page, '77');
    await press(page, 'z', CTRL);
    await sleep(700);
    ok('Ctrl+Z within the 300 ms before the compile: the typing is gone and was never applied', (await text()) === tQ && (await hist()).index === hQ.index && (await hist()).length === hQ.length && (await canon()) === cQ && !(await S()).dirty);

    // the view: comments stay; Ctrl+Z gives the view before back
    const rel = await page.eval(`(() => { const r = [...document.querySelectorAll('.ms-seg button')].find(x => x.textContent === 'Relative').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await click(page, rel); await sleep(250);
    const tV = await text(), sV = await S();
    await click(page, await pointOf(10));
    await press(page, 'z', CTRL); await sleep(250);
    const sW = await S();
    ok('the Relative view keeps the comments; Ctrl+Z gives the Absolute text back', sV.view === 'relative' && /\.push\(/.test(tV) && tV.includes('// note one') && tV.includes('// note two') && sW.view === 'absolute' && (await text()) === tQ && (await hist()).index === hQ.index,
      `${(tV.match(/\.push\(/g) || []).length} push; view after Ctrl+Z: ${sW.view}`);
    await page.eval('window.__editor.api.setProject(' + JSON.stringify(clip) + ')'); await sleep(200);
    await page.eval(`window.__editor.api.script.reset({ forget: true })`); await sleep(200);
  }

  // ---- 11. kinematic checks, each on its own line
  {
    const head = "clip('KinematicChecks', { fps: 60, rig: 'Male' })\nA.pose(NEUTRAL) + B.pose(NEUTRAL)\ndelay(100)\n";
    const run = async (body) => {
      const t = head + body + '\ndelay(100)\nend()\n';
      const r = await page.eval(`window.__editor.api.script.setText(${JSON.stringify(t)})`);
      await page.eval('window.__editor.api.script.validate()');
      const marks = await page.eval('window.__editor.api.script.markers()');
      return { r, marks, lines: t.split('\n'), p: await page.eval('window.__editor.api.project()') };
    };
    const lineOf = (lines, re) => lines.findIndex(l => re.test(l)) + 1;
    // unreachable push
    let k = await run('A.hand_r.push(90, 0, 0)');
    let L = lineOf(k.lines, /push\(90/);
    let m = k.marks.find(x => x.kind === 'problem' && /reach/.test(x.msg));
    ok('an unreachable push: the validation marks it on its line', k.r.ok && !!m && m.line === L, m ? `line ${m.line}: ${m.msg}` : JSON.stringify(k.marks.slice(0, 3)));
    // too fast
    k = await run('A.hand_r.push(60, 0, 0, { ms: 60 })');
    L = lineOf(k.lines, /push\(60/);
    m = k.marks.find(x => x.kind === 'kinematic' && /m\/s/.test(x.msg) && /hand_r/.test(x.msg));
    ok('a push too fast for a human: a kinematic warning on its line', !!m && m.line === L, m ? `line ${m.line}: ${m.msg}` : JSON.stringify(k.marks.slice(0, 3)));
    await shot(page, 'kinematic', await dockClip(page));
    // step with and without the weight shift
    k = await run('A.foot_l.stepTo(36, 18)');
    const pel = k.p.chars[0].channels['pelvis.pos'].keys, roll = k.p.chars[0].channels['pelvis.rot'].keys;
    const shifted = pel.length >= 3 && Math.min(...pel.map(x => x.v[0])) < pel[0].v[0] - 5 && roll.some(x => x.v[2] < 0);
    const pins1 = k.p.contacts.filter(c => c.type === 'pin').map(c => c.eff);
    const k2 = await run('A.foot_l.stepTo(36, 18, { shift: false })');
    const pel2 = k2.p.chars[0].channels['pelvis.pos'].keys;
    ok('stepTo shifts the weight over the stance foot first; { shift: false } does not', shifted && pel2.length === 1 && pins1.includes('foot_l') && pins1.includes('foot_r') && !k.marks.some(x => /only support/.test(x.msg)),
      `pelvis keys ${pel.length} (left ${pel.map(x => x.v[0]).join(' -> ')} cm, roll ${roll.map(x => x.v[2]).join('/')}) vs ${pel2.length}; pins ${pins1.join(', ')}`);
    // the only support lifts
    k = await run('A.foot_l.to(10, 18, 40)\nA.foot_r.stepTo(-10, -18)');
    L = lineOf(k.lines, /foot_r\.stepTo/);
    m = k.marks.find(x => /only support/.test(x.msg));
    ok('a step that lifts the only support is marked on its line', !!m && m.line === L, m ? `line ${m.line}: ${m.msg}` : JSON.stringify(k.marks.slice(0, 3)));
    // impulse clamped at a joint limit
    k = await run('A.shoulder_r.impulse(0, 0, 30)');
    L = lineOf(k.lines, /impulse/);
    m = k.marks.find(x => /Clamped to the joint limit of hand_r\.shrug/.test(x.msg));
    const shrug = k.p.chars[0].channels['hand_r.shrug'].keys.map(x => x.v);
    ok('an impulse is clamped at the joint limit, with a warning on its line', !!m && m.line === L && Math.max(...shrug) === 45, m ? `line ${m.line}: ${m.msg}; shrug keys ${shrug.join(', ')}` : JSON.stringify(k.marks.slice(0, 3)));
  }

  // ---- 12. S closes the panel; no console errors
  {
    await page.eval('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
    await press(page, 's');
    const s = await S();
    const vr = await page.eval(`document.querySelector('section.center .viewport').style.right`);
    const errs = page.console.filter(l => /^\[(error|exception)\]/.test(l) && !/favicon/.test(l));
    ok('S closes the panel and the viewport takes its width back', !s.open && vr === '', `viewport right "${vr}"`);
    ok('no errors in the console', errs.length === 0, errs.slice(0, 3).join(' | '));
  }
} finally { await b.close(); }
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
