// Headless checks of the clip list of the Animations panel (editor-src/patches/16-cliplist.mjs, editor/ext/cliplist.js):
//   node tools/tests/checks_cliplist.mjs
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9465)
//   MOTION_WORK      folder for the browser profile (default <repository>/_work)
// Every entry of the list has a remove button: a saved clip leaves the library, an imported file leaves the list, a
// built-in preset is hidden in this browser until "Show hidden presets". Imported files and the connected folder
// survive a reload; a folder whose access the browser asks for again is offered as Reconnect. The folder checks use
// the origin private file system of the browser, because a headless browser cannot show the folder picker.
// Prints one PASS or FAIL line per check.
import { Browser, WORK } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
const PORT = +(process.env.MOTION_PORT || 9465);
fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
const b = await Browser.launch({ port: PORT });
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// the list as the panel draws it: name, tag, remove button, selected
const LIST = `[...document.querySelectorAll(".cliplist .clip")].map(r=>({name:r.querySelector(".clip-name").textContent,tag:(r.querySelector(".tag")||{}).textContent,
  x:!!r.querySelector(".clip-x"),title:(r.querySelector(".clip-x")||{}).title||"",sel:r.classList.contains("sel")}))`;
const ROW = name => `[...document.querySelectorAll(".cliplist .clip")].find(r=>r.querySelector(".clip-name").textContent===${JSON.stringify(name)})`;
const clickX = name => `(()=>{const r=${ROW(name)};if(!r)return false;r.querySelector(".clip-x").click();return true})()`;
const STATE = `(()=>{const L=window.__editor.io.clips.library;return {user:L.user.map(c=>c.name),folder:L.folder.map(c=>c.name),
  stored:JSON.parse(localStorage.getItem("motion-editor.clips.v1")||"[]").map(c=>c.name),hidden:JSON.parse(localStorage.getItem("motion-editor.clips.hidden.v1")||"[]"),
  buttons:[...document.querySelectorAll("button")].map(x=>x.textContent).filter(t=>/hidden preset|Reconnect|^Forget$/.test(t)),
  bridge:(MotionEditor.internals.T.bridgeDir||{}).name||null,name:window.__editor.app.project.name,list:${LIST}}})()`;
const reload = async p => {
  await p.eval('location.reload()');
  await sleep(500);
  await p.waitFor('window.__editor && window.__editor.api && window.MotionEditorClipList && window.MotionEditorClipList.ready && document.querySelector(".cliplist")');
  return p.eval('window.MotionEditorClipList.ready');
};
try {
  const p = await b.newPage();
  // the stored list is put back on start (MotionEditorClipList.ready); entries added before that would be replaced
  await p.waitFor('window.__editor && window.__editor.api && window.MotionEditorClipList && window.MotionEditorClipList.ready');
  await p.eval('window.MotionEditorClipList.ready');

  // ---- remove buttons
  // a saved clip and two imported clips (the Import button puts files into the same list as these)
  await p.eval(`(()=>{const e=window.__editor,c=e.io.clips;c.saveCurrentAsClip("Saved clip");
    const L=c.library;L.folder.push(c.clipFromProject("Imported one"),c.clipFromProject("Imported two"));L.folder.forEach(x=>x.imported=true);
    MotionEditor.internals.Ze("clips")})()`);
  let s = await p.eval(STATE);
  const presets = s.list.filter(r => r.tag === 'preset').map(r => r.name);
  ok('every entry has a remove button', s.list.length >= 6 && s.list.every(r => r.x), s.list.map(r => `${r.name} (${r.tag})`).join(', '));
  ok('the button says what it does', s.list.filter(r => r.tag === 'preset').every(r => /Hide this preset/.test(r.title))
    && s.list.find(r => r.name === 'Saved clip').title === 'Remove from the library'
    && s.list.filter(r => r.tag === 'imported').every(r => /file itself is not deleted/.test(r.title)));

  // imported file: leaves the list, the library and the stored clips are untouched
  await p.eval(`${ROW('Imported one')}.click()`);
  ok('a clicked entry is selected', (await p.eval(STATE)).list.find(r => r.name === 'Imported one').sel);
  await p.eval(clickX('Imported one'));
  s = await p.eval(STATE);
  ok('imported entry removed from the list', !s.list.some(r => r.name === 'Imported one') && s.folder.join() === 'Imported two', s.folder.join(', '));
  ok('removing it clears the selection', !s.list.some(r => r.sel));
  ok('the saved clips are untouched', s.user.join() === 'Saved clip' && s.stored.join() === 'Saved clip');

  // saved clip: leaves the library and the browser storage
  await p.eval(clickX('Saved clip'));
  s = await p.eval(STATE);
  ok('saved clip removed from the library', !s.list.some(r => r.name === 'Saved clip') && s.user.length === 0 && s.stored.length === 0);
  await p.eval(clickX('Imported two'));

  // built-in preset: hidden, kept hidden after a reload, brought back by "Show hidden presets"
  const hide = presets[1] || presets[0];
  await p.eval(clickX(hide));
  s = await p.eval(STATE);
  ok('preset hidden', !s.list.some(r => r.name === hide) && s.hidden.join() === hide, `hidden: ${s.hidden.join(', ')}`);
  ok('"Show hidden presets" appears', s.buttons.length === 1 && /Show 1 hidden preset$/.test(s.buttons[0]), s.buttons.join());
  await reload(p);
  s = await p.eval(STATE);
  ok('the preset stays hidden after a reload', !s.list.some(r => r.name === hide) && s.buttons.length === 1, s.list.map(r => r.name).join(', '));
  await p.eval(`[...document.querySelectorAll("button")].find(x=>/hidden preset/.test(x.textContent)).click()`);
  s = await p.eval(STATE);
  ok('"Show hidden presets" brings it back', s.list.some(r => r.name === hide) && s.hidden.length === 0 && !s.buttons.length);

  // Quick Load still works on what is left
  const left = presets[presets.length - 1];      // not the clip the editor starts with
  await p.eval(`${ROW(left)}.querySelector(".clip-play").click()`);
  await sleep(300);
  ok('Quick Load of a remaining entry', (await p.eval(STATE)).name === left, `timeline "${left}"`);

  // ---- imported files survive a reload
  // two FBX files of the timeline (one per wrestler), imported with the Import button of the panel for A and for B
  const files = await p.eval(`(async()=>{const e=window.__editor;e.app.project.name="T_Test";e.io.store.commit("settings");
    const ex=await e.api.exportClip({step:1});return [{name:"T_Test_A.fbx",text:ex.files["A.fbx"]},{name:"T_Test_B.fbx",text:ex.files["B.fbx"]}]})()`);
  for (const [ci, f] of files.entries()) {
    await p.eval(`(()=>{MotionEditor.internals.T.sel.ci=${ci};const f=${JSON.stringify(f)},click=HTMLInputElement.prototype.click;
      HTMLInputElement.prototype.click=function(){if(this.type!=="file")return click.call(this);HTMLInputElement.prototype.click=click;
        const dt=new DataTransfer();dt.items.add(new File([f.text],f.name));this.files=dt.files;this.dispatchEvent(new Event("change"))};
      [...document.querySelectorAll("button")].find(x=>(x.title||"").startsWith("Import animations")).click()})()`);
    await p.waitFor(`window.__editor.io.clips.library.folder.length===${ci + 1}`, { timeout: 20000 });
  }
  await p.eval('window.MotionEditorClipList.save()');
  s = await p.eval(STATE);
  ok('Import puts both files into the list', s.list.filter(r => r.name === 'T_Test' && r.tag === 'imported').length === 2, s.list.map(r => `${r.name} (${r.tag})`).join(', '));
  let r = await reload(p);
  s = await p.eval(STATE);
  ok('imported files are still listed after a reload', r.imported === 2 && s.list.filter(x => x.name === 'T_Test' && x.tag === 'imported').length === 2, JSON.stringify(r));
  await p.eval(`${ROW(left)}.querySelector(".clip-play").click()`);      // first load something else
  await sleep(300);
  await p.eval(`MotionEditor.internals.T.sel.ci=0;${ROW('T_Test')}.querySelector(".clip-play").click()`);
  await sleep(500);
  ok('a restored entry Quick Loads', (await p.eval(STATE)).name === 'T_Test');
  await p.eval(clickX('T_Test'));
  await p.eval('window.MotionEditorClipList.save()');
  r = await reload(p);
  s = await p.eval(STATE);
  ok('an entry removed with × stays removed after a reload', r.imported === 1 && s.list.filter(x => x.name === 'T_Test').length === 1, JSON.stringify(r));

  // ---- the connected folder survives a reload
  await p.eval(`(async()=>{const root=await navigator.storage.getDirectory(),dir=await root.getDirectoryHandle("cliptest",{create:true});
    const w=await (await dir.getFileHandle("Probe.motion.json",{create:true})).createWritable();await w.write(JSON.stringify(window.__editor.api.project()));await w.close();
    await MotionEditorClipList.keepFolder(dir);await MotionEditorClipList.list(dir)})()`);
  s = await p.eval(STATE);
  ok('a connected folder lists its files', s.list.some(x => x.name === 'Probe' && x.tag === 'folder') && s.bridge === 'cliptest', `folder ${s.bridge}`);
  r = await reload(p);
  s = await p.eval(STATE);
  ok('the folder is listed again after a reload', r.folder === 'cliptest' && !r.pending && s.bridge === 'cliptest' && s.list.some(x => x.name === 'Probe' && x.tag === 'folder'), JSON.stringify(r));

  // the browser asks for access again: Reconnect, then Forget
  r = await p.eval(`(async()=>{const L=window.__editor.io.clips.library;L.folder=L.folder.filter(c=>!c.lazy);MotionEditor.internals.T.bridgeDir=null;
    FileSystemHandle.prototype.queryPermission=async()=>"prompt";FileSystemHandle.prototype.requestPermission=async()=>"granted";
    return MotionEditorClipList.restore()})()`);
  s = await p.eval(STATE);
  ok('without access the panel offers Reconnect', r.pending && s.buttons.some(t => t === 'Reconnect “cliptest”') && s.buttons.includes('Forget') && !s.list.some(x => x.tag === 'folder'), s.buttons.join(', '));
  await p.eval(`[...document.querySelectorAll("button")].find(x=>x.textContent.startsWith("Reconnect")).click()`);
  await p.waitFor(`window.__editor.io.clips.library.folder.some(c=>c.lazy)`, { timeout: 10000 });
  s = await p.eval(STATE);
  ok('Reconnect lists the folder again', s.bridge === 'cliptest' && s.list.some(x => x.name === 'Probe' && x.tag === 'folder') && !s.buttons.some(t => t.startsWith('Reconnect')));
  await p.eval(`(async()=>{const L=window.__editor.io.clips.library;L.folder=L.folder.filter(c=>!c.lazy);return MotionEditorClipList.restore()})()`);
  await p.eval(`[...document.querySelectorAll("button")].find(x=>x.textContent==="Forget").click()`);
  await sleep(200);
  r = await p.eval('MotionEditorClipList.restore()');
  s = await p.eval(STATE);
  ok('Forget drops the stored folder', !r.folder && !r.pending && !s.buttons.length, JSON.stringify(r));
} catch (e) {
  failed++;
  console.log('FAIL run stopped: ' + (e.stack || e));
} finally {
  await b.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
