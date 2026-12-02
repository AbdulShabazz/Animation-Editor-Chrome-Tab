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
// the Relative view; live updates after edits made elsewhere, undo, timing and Quick Load; the kinematic checks (an
// unreachable push, a push too fast, a step with and without the weight shift, a lift of the only support, an impulse
// clamped at a joint limit), each on its own line. Prints one PASS or FAIL line per check.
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
const SPECIAL = { Tab: [9, 'Tab', '\t'], Enter: [13, 'Enter', '\r'], Escape: [27, 'Escape'], Backspace: [8, 'Backspace'], ArrowDown: [40, 'ArrowDown'], ArrowUp: [38, 'ArrowUp'], End: [35, 'End'] };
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

  // ---- 8. kinematic checks, each on its own line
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

  // ---- 9. S closes the panel; no console errors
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
