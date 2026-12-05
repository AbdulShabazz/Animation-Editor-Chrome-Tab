// Headless checks of the chain drawer above the timeline (editor-src/patches/18-chain.mjs, editor/ext/chain.js):
//   node tools/tests/checks_chain.mjs
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9475)
//   MOTION_WORK      folder for the browser profile and the screenshots (default <repository>/_work; screenshots in <MOTION_WORK>/chain)
// The drawer is opened, resized and collapsed with real mouse input; entries of the clip list are dragged onto it,
// cards are reordered and removed with the mouse, Ctrl+click appends, Esc cancels a drag and stops a preview. The
// chain holds presets, a pair of FBX files imported for A and for B (one card), files of a connected folder (the
// origin private file system stands in for the folder picker) and a file that cannot be read. The preview is
// compared with Quick Load of the same entries in the timeline frame by frame, checked in time, at the end, with
// loop, and the tab is checked to be exactly as before (project, frame, selection, tab, undo history, autosave,
// clip library). Cards and entries of the clip list are independent in both directions.
// The cards are part of the project (project.chain): every change of them (a drop, Ctrl+click, a move, ×, Clear, the
// context menu, Return to Quick Load) is one undo step that Ctrl+Z, Ctrl+Y, the History list and api.undo() take back
// and bring back exactly. They are kept by a reload, by Save and Open (the buttons of the top bar), a dropped project
// file, api.setProject, a recovery snapshot, a clone, mirror and a timing change. A card of a folder file is missing
// while its folder is not connected and plays again after Reconnect. Exports do not carry the cards.
// Prints one PASS or FAIL line per check.
import { Browser, WORK } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
const PORT = +(process.env.MOTION_PORT || 9475);
const SHOTS = path.join(WORK, 'chain');
fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });
const b = await Browser.launch({ port: PORT });
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + String(extra).replace(/\s*\n\s*/g, ' ') : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// ---- real input -----------------------------------------------------------------------------------------------------
let p;
const mouse = (type, x, y, { buttons = 0, modifiers = 0, clickCount = 1 } = {}) => p.send('Input.dispatchMouseEvent',
  { type, x, y, modifiers, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : clickCount });
async function click(pt, modifiers = 0) {
  await mouse('mouseMoved', pt.x, pt.y, { modifiers });
  await mouse('mousePressed', pt.x, pt.y, { buttons: 1, modifiers });
  await mouse('mouseReleased', pt.x, pt.y, { modifiers });
  await sleep(120);
}
async function dblclick(pt) {
  await mouse('mouseMoved', pt.x, pt.y);
  for (const clickCount of [1, 2]) { await mouse('mousePressed', pt.x, pt.y, { buttons: 1, clickCount }); await mouse('mouseReleased', pt.x, pt.y, { clickCount }); }
  await sleep(150);
}
// Press at a, move in steps to z, then `during` (with the button still held), release at z.
async function drag(a, z, { steps = 10, during = null } = {}) {
  await mouse('mouseMoved', a.x, a.y);
  await mouse('mousePressed', a.x, a.y, { buttons: 1 });
  for (let i = 1; i <= steps; i++) { await mouse('mouseMoved', a.x + (z.x - a.x) * i / steps, a.y + (z.y - a.y) * i / steps, { buttons: 1 }); await sleep(12); }
  if (during) await during();
  await mouse('mouseReleased', z.x, z.y);
  await sleep(150);
}
async function rightClick(pt) {
  await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y, button: 'none', buttons: 0 });
  await p.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'right', buttons: 2, clickCount: 1 });
  await p.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'right', buttons: 0, clickCount: 1 });
  await sleep(150);
}
const KEYS = { Escape: [27, 'Escape'], ' ': [32, 'Space'], ArrowLeft: [37, 'ArrowLeft'], ArrowRight: [39, 'ArrowRight'] };
async function press(key) {
  const [vk, code] = KEYS[key];
  const text = key === ' ' ? ' ' : undefined;
  await p.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, ...(text ? { text, unmodifiedText: text } : {}) });
  await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
  await sleep(120);
}
// Ctrl+Z, Ctrl+Y
async function ctrl(key) {
  const code = 'Key' + key.toUpperCase(), vk = key.toUpperCase().charCodeAt(0);
  await p.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, modifiers: 2 });
  await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers: 2 });
  await sleep(200);
}

// ---- the page -------------------------------------------------------------------------------------------------------
const box = sel => p.eval(`(()=>{const e=${sel};if(!e)return null;const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,top:b.top,bottom:b.bottom,left:b.left,right:b.right,w:b.width,h:b.height}})()`);
const ROW = (name, nth = 0) => `[...document.querySelectorAll(".cliplist .clip")].filter(r=>r.querySelector(".clip-name").textContent===${JSON.stringify(name)})[${nth}]`;
// The middle of the name of a row, scrolled into view; the row must be what is under that point.
const row = async (name, nth = 0) => {
  const pt = await p.eval(`(()=>{const r=${ROW(name, nth)};if(!r)return null;r.scrollIntoView({block:"nearest"});const b=r.querySelector(".clip-name").getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
    return r.contains(document.elementFromPoint(x,y))?{x,y}:null})()`);
  if (!pt) throw new Error(`the row "${name}" (${nth}) cannot be reached with the mouse`);
  return pt;
};
const HANDLE = 'document.querySelector(".chain-handle")';
const CARD = k => `document.querySelectorAll(".chain-drawer .chain-card")[${k - 1}]`;
const handleSpot = async () => { const h = await box(HANDLE); return { x: h.left + h.w * 0.3, y: h.y }; };    // a spot of the handle without a button
// A click on the handle toggles the drawer once the double-click time (230 ms) has passed.
const clickHandle = async () => { await click(await handleSpot()); await sleep(320); };
const ST = () => p.eval('window.__editor.api.chain.state()');
const CARDS = `[...document.querySelectorAll(".chain-drawer .chain-card")].map(c=>({no:c.querySelector(".chain-card-no").textContent,name:c.querySelector(".chain-card-name").textContent,
  dur:c.querySelector(".chain-card-dur").textContent,tag:(c.querySelector(".chain-card-tag")||{}).textContent||"",x:!!c.querySelector(".chain-card-x"),now:c.classList.contains("now"),cut:c.classList.contains("cut")}))`;
const BADGES = `Object.fromEntries([...document.querySelectorAll(".cliplist .clip")].map((r,i)=>[r.querySelector(".clip-name").textContent+"#"+i,(r.querySelector(".chain-no")||{}).textContent||""]))`;
const LIST = `[...document.querySelectorAll(".cliplist .clip")].map(r=>r.querySelector(".clip-name").textContent+" ("+r.querySelector(".tag").textContent+")")`;
// Everything of the tab that the chain must leave alone.
const TAB = `(()=>{const e=window.__editor,T=e.app,L=e.io.clips.library;return {project:JSON.stringify(T.project),frame:T.frame,sel:JSON.stringify(T.sel),selKeys:JSON.stringify(T.selKeys),
  selContact:T.selContact,tab:T.tab,row:[...document.querySelectorAll(".cliplist .clip.sel")].map(r=>r.querySelector(".clip-name").textContent).join(),
  history:JSON.stringify(e.api.history()),rev:EXT12.rev,saved:T.saved,user:JSON.stringify(L.user),folder:L.folder.map(c=>c.name+"|"+(c.file||"")).join(),
  stored:localStorage.getItem("motion-editor.clips.v1"),autosave:sessionStorage.getItem("motion-editor.project.v1")}})()`;
const sameTab = (a, b) => Object.keys(a).filter(k => a[k] !== b[k]);
// The project of the tab as JSON, the cards it stores, the names of the cards, the undo history.
const PROJ = () => p.eval('JSON.stringify(window.__editor.api.project())');
const CHAIN = () => p.eval('JSON.stringify(window.__editor.api.project().chain||null)');
const NAMES = async () => (await ST()).cards.map(c => c.name).join();
const HIST = () => p.eval('(()=>{const h=window.__editor.api.history();return {index:h.index,length:h.length,label:h.entries[h.index].label,labels:h.entries.map(e=>e.label)}})()');
// The seams are measured, and the autosave and the stored history have caught up with the last change.
const settle = async () => { await p.waitFor('!window.__editor.api.chain.seams().measuring && window.__editor.app.saved', { timeout: 30000 }); await sleep(700); };
// What api.exportClip gives (FBX and GLB of both wrestlers, metadata, project), without the time stamp of the FBX header.
const EXPORT = `window.__editor.api.exportClip({step:1,glb:true}).then(x=>JSON.stringify({files:Object.fromEntries(Object.entries(x.files).map(([k,v])=>[k,String(v).replace(/CreationTimeStamp:\\s*\\{[^}]*\\}/,"")])),meta:x.meta,project:x.project}))`;
const PLAYING = 'window.__editor.api.chain.state().phase==="playing"';
const poseAt = async (card, frame) => { await p.eval(`window.__editor.api.chain.seek({step:${card},frame:${frame}})`); return p.eval('window.__editor.api.chain.shown()'); };
const TOASTS = `[...document.querySelectorAll(".toast")].map(t=>t.textContent).join(" | ")`;
// Storage writes of the page from now on (localStorage, sessionStorage, IndexedDB).
const WATCH = `(()=>{if(window.__writes)return window.__writes.length=0;window.__writes=[];const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){window.__writes.push((this===localStorage?"local:":"session:")+k);return set.call(this,k,v)};
  for(const m of ["put","add","delete","clear"]){const f=IDBObjectStore.prototype[m];IDBObjectStore.prototype[m]=function(...a){window.__writes.push("idb."+m+":"+this.name);return f.apply(this,a)}}})()`;
// The pose the timeline shows on frame f once the solver delivered it.
async function timelinePose(f) {
  await p.eval(`window.__goto(${f})`);
  await p.waitFor(`(()=>{const T=window.__editor.app;return T.pose&&T.pose.frame===${f}&&T.pose.rev===T.solver.rev&&T.pose.quality==="full"})()`, { timeout: 20000 });
  await sleep(60);
  return p.eval('window.__editor.api.chain.shown()');
}
const poseDiff = (a, b) => { let m = 0; a.chars.forEach((c, ci) => { for (const k in c.joints) { const x = c.joints[k], y = b.chars[ci].joints[k]; m = Math.max(m, y ? Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) : Infinity); } }); return m; };
const quickLoad = async (name, nth = 0) => { await p.eval(`(()=>{const r=${ROW(name, nth)};r.scrollIntoView({block:"nearest"});r.querySelector(".clip-play").click()})()`); await sleep(400); };

try {
  p = await b.newPage();
  // A command the page does not answer within a minute fails the run instead of waiting for ever.
  const send0 = p.send.bind(p);
  p.send = (method, params) => Promise.race([send0(method, params),
    sleep(60000).then(() => { throw new Error(`no answer to ${method} ${JSON.stringify(params || {}).slice(0, 160)}`); })]);
  await p.waitFor('window.__editor && window.__editor.api && window.__editor.api.chain && window.MotionEditorClipList && window.MotionEditorClipList.ready && document.querySelector(".chain-handle")');
  await p.eval('window.MotionEditorClipList.ready');
  await sleep(300);

  // ---- what the chain is made of: a saved clip, a pair of FBX files of one clip (Recovery exported as T_Pair) imported
  //      with the Import button for A and for B, a folder with Probe.motion.json (Sprawl, renamed) and Broken.motion.json
  await quickLoad('Recovery');
  const files = await p.eval(`(async()=>{const e=window.__editor;e.app.project.name="T_Pair";e.io.store.commit("settings");
    const ex=await e.api.exportClip({step:1});return [{name:"T_Pair_A.fbx",text:ex.files["A.fbx"]},{name:"T_Pair_B.fbx",text:ex.files["B.fbx"]}]})()`);
  for (const [ci, f] of files.entries()) {
    await p.eval(`(()=>{MotionEditor.internals.T.sel.ci=${ci};const f=${JSON.stringify(f)},click=HTMLInputElement.prototype.click;
      HTMLInputElement.prototype.click=function(){if(this.type!=="file")return click.call(this);HTMLInputElement.prototype.click=click;
        const dt=new DataTransfer();dt.items.add(new File([f.text],f.name));this.files=dt.files;this.dispatchEvent(new Event("change"))};
      [...document.querySelectorAll("button")].find(x=>(x.title||"").startsWith("Import animations")).click()})()`);
    await p.waitFor(`window.__editor.io.clips.library.folder.length===${ci + 1}`, { timeout: 20000 });
  }
  await quickLoad('Sprawl');
  await p.eval(`(async()=>{const e=window.__editor,proj=JSON.parse(JSON.stringify(e.api.project()));proj.name="Probe";
    const root=await navigator.storage.getDirectory(),dir=await root.getDirectoryHandle("chaintest",{create:true});
    const put=async(n,t)=>{const w=await (await dir.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close()};
    await put("Probe.motion.json",JSON.stringify(proj));await put("Broken.motion.json","{not a project");
    e.io.clips.saveCurrentAsClip("Saved one");await MotionEditorClipList.list(dir)})()`);
  await quickLoad('Arm Drag');
  // Hold: the first keys of Arm Drag held still, without contacts, so it ends on the pose it begins with
  await p.eval(`(()=>{const c=window.__editor.io.clips,h=c.clipFromProject("Hold");for(const ch of h.chars)if(ch)for(const id in ch.channels){const k=ch.channels[id].keys;
    ch.channels[id]={...ch.channels[id],keys:[{...k[0],f:0}]}}h.contacts=[];h.imported=true;c.library.folder.push(h);MotionEditor.internals.Ze("clips")})()`);
  await p.eval('window.__goto(60); MotionEditor.internals.T.sel.ci=0');
  await sleep(300);
  await click(await row('Recovery'));                     // a selected row, which the chain must leave selected
  const list0 = await p.eval(LIST);
  ok('setup: the clip list holds presets, a saved clip, two imported FBX entries, two folder files and a still clip',
    list0.join() === 'Arm Drag (preset),Sprawl (preset),Recovery (preset),Saved one (saved),T_Pair (imported),T_Pair (imported),Probe (folder),Broken (folder),Hold (imported)', list0.join(', '));
  const proj0 = await PROJ();                             // the project of the tab before the first card

  // ---- the drawer: docked above the timeline, opened, resized and collapsed with the mouse -----------------------------
  let lay = await p.eval(`(()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right}};
    return {drawer:r(".chain-drawer"),handle:r(".chain-handle"),vp:r(".viewport"),center:r("section.center"),bottom:r("footer.bottom"),transport:r(".transport-host")}})()`);
  ok('collapsed, the drawer is a handle bar across the viewport column, directly above the timeline',
    near(lay.drawer.bottom, lay.bottom.top, 1) && near(lay.drawer.left, lay.center.left, 1) && near(lay.drawer.right, lay.center.right, 1) && near(lay.handle.bottom - lay.handle.top, 29, 2),
    JSON.stringify(lay.drawer));
  ok('the viewport gives up the height of the handle; the timeline and its controls are not covered',
    near(lay.vp.bottom, lay.drawer.top, 1) && lay.drawer.bottom <= lay.transport.top + 1 && lay.drawer.bottom <= lay.bottom.top + 1, `viewport bottom ${lay.vp.bottom}, drawer top ${lay.drawer.top}`);
  let hs = await p.eval(`document.querySelector(".chain-handle").textContent`);
  ok('the handle reads "Chain" with the number of cards (0)', /Chain\s*0/.test(hs), hs);
  await p.screenshot(path.join(SHOTS, 'chain_collapsed.png'));

  await clickHandle();
  let s = await ST();
  lay = await p.eval(`(()=>{const d=document.querySelector(".chain-drawer").getBoundingClientRect(),v=document.querySelector(".viewport").getBoundingClientRect();return {top:d.top,h:d.height,vp:v.bottom}})()`);
  ok('a click on the handle opens the drawer at its default height (150 px); the viewport shrinks by as much', s.drawer.open && s.drawer.height === 150 && near(lay.h, 150, 1) && near(lay.vp, lay.top, 1), JSON.stringify(s.drawer));
  await clickHandle();
  ok('a second click collapses it', !(await ST()).drawer.open);

  let h = await handleSpot();
  await drag(h, { x: h.x, y: h.y - 200 });
  s = await ST();
  const storedH = await p.eval('localStorage.getItem("motion-editor.chain.drawer.v1")');
  ok('dragging the handle up 200 px opens the drawer at 30 + 200 px', s.drawer.open && near(s.drawer.height, 230, 2), JSON.stringify(s.drawer));
  ok('the height is remembered in localStorage (motion-editor.chain.drawer.v1)', JSON.parse(storedH || '{}').height === s.drawer.height, storedH);
  h = await handleSpot();
  await drag(h, { x: h.x, y: 60 });
  s = await ST();
  const centerH = await p.eval('document.querySelector("section.center").clientHeight');
  ok('dragged far up it stops at its maximum (the viewport keeps 160 px)', s.drawer.open && s.drawer.height === Math.min(480, centerH - 160), `${s.drawer.height} of ${centerH}`);
  h = await handleSpot();
  await drag(h, { x: h.x, y: h.y + 120 });
  s = await ST();
  ok('dragging it down sets a smaller height', s.drawer.open && near(s.drawer.height, Math.min(480, centerH - 160) - 120, 2), JSON.stringify(s.drawer));
  const keepH = s.drawer.height;
  h = await handleSpot();
  await drag(h, { x: h.x, y: h.y + 400 });
  s = await ST();
  ok('dragging it down to the timeline collapses it and keeps the open height', !s.drawer.open && s.drawer.openHeight === keepH && JSON.parse(await p.eval('localStorage.getItem("motion-editor.chain.drawer.v1")')).height === keepH, JSON.stringify(s.drawer));
  await clickHandle();
  s = await ST();
  ok('a click opens it again at that height', s.drawer.open && s.drawer.height === keepH);
  await dblclick(await handleSpot());
  await sleep(300);
  ok('a double-click on the handle collapses it', !(await ST()).drawer.open);
  await p.eval(`(()=>{window.__opened=0;const d=document.querySelector(".chain-drawer");window.__drawerWatch=new MutationObserver(()=>{if(d.classList.contains("open"))window.__opened++}).observe(d,{attributes:true,attributeFilter:["class"]})})()`);
  await dblclick(await handleSpot());
  await sleep(400);
  ok('a double-click on the collapsed handle leaves it collapsed, without opening in between', !(await ST()).drawer.open && (await p.eval('window.__opened')) === 0, `opened ${await p.eval('window.__opened')} times`);
  await p.eval('window.__editor.api.chain.drawer({ height: 150 })');

  // ---- building the chain with the mouse: every change of the cards is stored in the project as one undo step -------------
  const exp0 = await p.eval(EXPORT);                      // api.exportClip of the project without cards
  const hist0 = await HIST(), snaps = [{ project: proj0, cards: '' }];
  const snap = async () => { snaps.push({ project: await PROJ(), cards: await NAMES() }); };
  ok('a project without cards has no field "chain"', !('chain' in JSON.parse(proj0)) && (await p.eval('window.__editor.api.chain.stored()')) === null && JSON.parse(exp0).project.chain === undefined);
  await p.eval(WATCH);
  await drag(await row('Sprawl'), await handleSpot());
  s = await ST();
  ok('an entry dropped on the collapsed handle opens the drawer and becomes card 1', s.drawer.open && s.cards.map(c => c.name).join() === 'Sprawl', JSON.stringify(s.cards));
  let stored = JSON.parse(await CHAIN()), hist = await HIST();
  ok('the card is in the project: project.chain holds the card and, under a hash of its data, its clip',
    !!stored && JSON.stringify(stored.cards.map(c => [c.name, c.kind])) === '[["Sprawl","preset"]]' && /^[0-9a-f]{16}$/.test(stored.cards[0].clip) && Object.keys(stored.clips).join() === stored.cards[0].clip
    && stored.clips[stored.cards[0].clip].name === 'Sprawl' && Array.isArray(stored.clips[stored.cards[0].clip].chars), JSON.stringify(stored && stored.cards));
  ok('adding it is one undo step, named "Chain: add card"', hist.index === hist0.index + 1 && hist.length === hist0.length + 1 && hist.label === 'Chain: add card', `${hist.index} of ${hist.length}: ${hist.label}`);
  await snap();
  await click(await row('Arm Drag'), 2);
  s = await ST();
  ok('Ctrl+click on an entry appends a card', s.cards.map(c => c.name).join() === 'Sprawl,Arm Drag');
  await snap();
  const c1 = await box(CARD(1));
  await drag(await row('Recovery'), { x: c1.left + 12, y: c1.y }, {
    during: async () => {
      const mark = await p.eval(`({ghost:!!document.querySelector(".chain-ghost"),before:document.querySelectorAll(".chain-drawer .chain-card")[0].classList.contains("drop-before")})`);
      ok('while an entry is dragged a ghost follows the pointer and the drop position is marked', mark.ghost && mark.before, JSON.stringify(mark));
    },
  });
  s = await ST();
  ok('an entry dropped on the left half of card 1 goes before it', s.cards.map(c => c.name).join() === 'Recovery,Sprawl,Arm Drag', s.cards.map(c => c.name).join());
  await snap();
  let cards = await p.eval(CARDS);
  ok('each card shows its number, name, length and a × button',
    cards.map(c => `${c.no} ${c.name} ${c.dur}`).join(', ') === '1 Recovery 3.2 s, 2 Sprawl 2.8 s, 3 Arm Drag 4.0 s' && cards.every(c => c.x), cards.map(c => `${c.no} ${c.name} ${c.dur}`).join(', '));
  let badges = await p.eval(BADGES);
  ok('the rows of the clip list show the numbers of their cards', badges['Arm Drag#0'] === '3' && badges['Sprawl#1'] === '2' && badges['Recovery#2'] === '1' && badges['Saved one#3'] === '', JSON.stringify(badges));
  ok('dragging and Ctrl+click leave the selected row of the list alone', (await p.eval(TAB)).row === 'Recovery');
  const last = await box(CARD(3));
  await drag(await box(CARD(1) + '.querySelector(".chain-card-name")'), { x: last.right - 8, y: last.y });
  s = await ST();
  ok('a card dragged onto the right half of the last card moves to the end', s.cards.map(c => c.name).join() === 'Sprawl,Arm Drag,Recovery', s.cards.map(c => c.name).join());
  await snap();
  await drag(await box(CARD(3) + '.querySelector(".chain-card-name")'), await box(CARD(2) + '.querySelector(".chain-card-name")').then(r => ({ x: r.left + 4, y: r.y })));
  s = await ST();
  ok('a card dragged onto the left half of card 2 goes before it', s.cards.map(c => c.name).join() === 'Sprawl,Recovery,Arm Drag', s.cards.map(c => c.name).join());
  await snap();
  await click(await row('Sprawl'), 2);
  s = await ST();
  badges = await p.eval(BADGES);
  ok('one entry can give several cards', s.cards.map(c => c.name).join() === 'Sprawl,Recovery,Arm Drag,Sprawl' && badges['Sprawl#1'] === '1·4', badges['Sprawl#1']);
  stored = JSON.parse(await CHAIN());
  const sizes = await p.eval('window.__editor.api.chain.stored()');
  ok('every distinct clip is stored once: four cards, three clips, cards 1 and 4 refer to one clip', stored.cards.length === 4 && Object.keys(stored.clips).length === 3 && stored.cards[0].clip === stored.cards[3].clip
    && new Set(stored.cards.map(c => c.clip)).size === 3 && sizes.clips[stored.cards[0].clip].cards === 2 && sizes.size < Object.values(sizes.clips).reduce((a, c) => a + c.size, 0) + 600,
    `project.chain ${sizes.size} characters: ${Object.values(sizes.clips).map(c => `${c.name} ${c.size}`).join(', ')}`);
  await snap();
  await drag(await row('Saved one'), await box(CARD(2)), { during: () => press('Escape') });
  s = await ST();
  ok('Esc during a drag cancels it: no card is added, no undo step is made and the row is not selected', s.cards.length === 4 && (await p.eval(TAB)).row === 'Recovery' && !(await p.eval('!!document.querySelector(".chain-ghost")'))
    && (await HIST()).index === hist0.index + 6 && (await PROJ()) === snaps[6].project);
  await click(await box(CARD(4) + '.querySelector(".chain-card-x")'));
  s = await ST();
  ok('× on a card removes only that card; the clip list keeps the entry', s.cards.map(c => c.name).join() === 'Sprawl,Recovery,Arm Drag' && (await p.eval(LIST)).join() === list0.join());
  await snap();
  ok('the clip of the removed card stays for the other card that plays it: the project is what it was before that card', snaps[7].project === snaps[5].project);
  await p.eval(`document.querySelector(".chain-drawer").scrollIntoView()`);
  await p.screenshot(path.join(SHOTS, 'chain_drawer_open.png'));
  await click(await box('[...document.querySelectorAll(".chain-handle button")].find(b=>b.textContent==="Clear")'));
  s = await ST();
  ok('Clear removes every card and leaves the clip list', s.cards.length === 0 && (await p.eval(LIST)).join() === list0.join() && /Chain\s*0/.test(await p.eval(`document.querySelector(".chain-handle").textContent`)));
  await snap();
  ok('without cards the project has no field "chain" again: it is the project from before the first card', snaps[8].project === proj0 && (await p.eval('window.__editor.api.chain.stored()')) === null);
  hist = await HIST();
  const made = hist.labels.slice(hist0.index + 1), want = ['add card', 'add card', 'add card', 'move card', 'move card', 'add card', 'remove card', 'clear'].map(x => 'Chain: ' + x);
  ok('each of the eight changes (cards added by a drop and by Ctrl+click, moved, removed with ×, Clear) is one undo step with its name', hist.index === hist0.index + 8 && made.join() === want.join(), made.join(', '));
  const details = await p.eval(`window.__editor.api.history({details:true}).entries.slice(${hist0.index + 1}).map(e=>e.detail)`);
  ok('the History list says what each step changed', details.join(' | ') === 'chain cards 0 → 1 | chain cards 1 → 2 | chain cards 2 → 3 | 3 chain cards | 2 chain cards | chain cards 3 → 4 | chain cards 4 → 3 | chain cards 3 → 0', details.join(' | '));
  await settle();
  let writes = await p.eval('window.__writes.splice(0)');
  const OWN = ['session:motion-editor.project.v1', 'local:motion-editor.project.v1', 'session:motion-editor.history.head.v1', 'idb.put:history', 'idb.put:autosave', 'local:motion-editor.chain.drawer.v1'];
  ok('the changes are stored by the autosave and the persistent history of the editor, and by nothing else', writes.includes('session:motion-editor.project.v1') && writes.includes('idb.put:history') && writes.every(w => OWN.includes(w)), [...new Set(writes)].join(', '));
  // undo and redo with the keyboard, one change at a time, compared with the project after each change
  const back = [], fwd = [];
  let midway = null;
  for (let i = snaps.length - 2; i >= 0; i--) {
    await ctrl('z');
    back.push((await PROJ()) === snaps[i].project && (await NAMES()) === snaps[i].cards ? '' : `after ${snaps.length - 1 - i} × Ctrl+Z: ${await NAMES()}`);
    if (i === 6) midway = { cards: (await p.eval(CARDS)).map(c => `${c.no} ${c.name}`).join(), badge: (await p.eval(BADGES))['Sprawl#1'], hist: await HIST() };
  }
  ok('Ctrl+Z takes back one change at a time, exactly: Clear, ×, the cards added and moved, down to the project without cards', back.every(x => !x) && (await PROJ()) === proj0, back.filter(Boolean).join('; '));
  ok('the drawer and the rows of the clip list follow the undo (after two steps: four cards, the entry of two cards marked 1·4)', midway.cards === '1 Sprawl,2 Recovery,3 Arm Drag,4 Sprawl' && midway.badge === '1·4' && midway.hist.index === hist0.index + 6 && midway.hist.length === hist.length,
    `${midway.cards} ${midway.badge}`);
  for (let i = 1; i < snaps.length; i++) { await ctrl('y'); fwd.push((await PROJ()) === snaps[i].project && (await NAMES()) === snaps[i].cards ? '' : `after ${i} × Ctrl+Y: ${await NAMES()}`); }
  ok('Ctrl+Y brings each change back, exactly', fwd.every(x => !x) && (await HIST()).index === hist0.index + 8, fwd.filter(Boolean).join('; '));
  // the History list: a click on a step returns to it
  await p.eval('EXT12.history.panel.open("steps")');
  await sleep(250);
  const stepRow = await p.eval(`(()=>{const rows=[...document.querySelectorAll(".hist-step")],r=rows[rows.length-1-${hist0.index + 6}];if(!r)return null;r.scrollIntoView({block:"center"});
    const b=r.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,text:r.textContent}})()`);
  await click(stepRow);
  ok('a click on a step of the History list returns to the cards of that step', /Chain: add card/.test(stepRow.text) && (await PROJ()) === snaps[6].project && (await NAMES()) === snaps[6].cards, stepRow.text);
  await p.eval(`EXT12.history.panel.close(); window.__editor.api.historyGoto(${hist0.index + 8})`);
  const exp1 = await p.eval(EXPORT);
  ok('api.exportClip of the project without cards is what it was before the cards (FBX, GLB, metadata, project)', exp1 === exp0 && (await NAMES()) === '', `${exp0.length} characters`);
  writes = await p.eval('window.__writes.splice(0)');

  // ---- a chain of presets, a pair of FBX entries for A and B, folder files and a file that cannot be read ------------------
  await dblclick(await handleSpot());
  await click(await row('Arm Drag'), 2);
  ok('Ctrl+click opens a collapsed drawer', (await ST()).drawer.open);
  for (const [n, k] of [['T_Pair', 0], ['T_Pair', 1], ['Probe', 0], ['Broken', 0], ['Sprawl', 0]]) await click(await row(n, k), 2);
  await p.waitFor('!window.__editor.api.chain.seams().measuring', { timeout: 30000 });
  s = await ST();
  cards = await p.eval(CARDS);
  ok('the FBX entries of A and B of one clip next to each other form one card, marked A + B',
    s.cards.map(c => `${c.name}[${c.wrestlers.join('')}]`).join(', ') === 'Arm Drag[AB], T_Pair (A + B)[AB], Probe[AB], Broken[AB], Sprawl[AB]'
    && cards[1].name === 'T_Pair' && cards[1].tag === 'A + B' && s.chain.length === 6, cards.map(c => `${c.name} ${c.tag}`).join(', '));
  ok('a folder file shows its type until it has been read (the seam hints read it in the background; the unreadable one keeps its type)', cards[2].dur === '2.8 s' && cards[3].dur === 'JSON', `${cards[2].dur}, ${cards[3].dur}`);
  await p.screenshot(path.join(SHOTS, 'chain_pair_folder.png'));

  await settle();
  const tab0 = await p.eval(TAB);                         // the tab with these cards, before the previews
  await p.eval(WATCH);
  await click(await box('document.querySelector(".chain-handle .chain-play")'));
  await p.waitFor(`window.__editor.api.chain.state().phase==="playing"`, { timeout: 30000 });
  s = await ST();
  const toasts = await p.eval(`[...document.querySelectorAll(".toast")].map(t=>t.textContent).join(" | ")`);
  ok('Play starts the preview of the cards one after another', s.previewing && s.card === 1 && s.name === 'Arm Drag', `${s.card} ${s.name}`);
  ok('the folder files are read from disk; the file that cannot be read is skipped with a message',
    s.played.map(x => x.name).join() === 'Arm Drag,T_Pair (A + B),Probe,Sprawl' && s.skipped.join() === 'Broken' && /“Broken” could not be loaded and is skipped/.test(toasts), s.skipped.join());
  ok('each card plays at its own frame rate and length', JSON.stringify(s.played.map(x => [x.card, x.fps, x.frames, x.duration])) === JSON.stringify([[1, 60, 241, 4], [2, 60, 193, 3.2], [3, 60, 169, 2.8], [5, 60, 169, 2.8]]) && near(s.total, 12.8, 1e-6),
    JSON.stringify(s.played.map(x => [x.card, x.fps, x.frames, x.duration])));
  ok('the pair plays both wrestlers from their own files', s.played[1].items.join() === 'T_Pair,T_Pair' && !s.played[1].partial);
  // the viewport during the preview: what shows on chosen frames of every card, compared below with Quick Load
  await press(' ');
  ok('Space pauses the preview', (await ST()).paused);
  const probes = [[1, 100], [2, 50], [3, 30], [5, 120]], seen = [];
  for (const [card, frame] of probes) { await p.eval(`window.__editor.api.chain.seek({step:${card},frame:${frame}})`); seen.push(await p.eval('window.__editor.api.chain.shown()')); }
  ok('a seek shows the card and frame asked for', seen.map(x => `${x.card}:${x.frame}`).join() === probes.map(([c, f]) => `${c}:${f}`).join(), seen.map(x => `${x.card}:${x.frame}`).join());
  s = await p.eval('window.__editor.api.chain.seek(4 + 3.2 + 1.0)');
  ok('time maps onto the cards: 8.2 s is frame 60 of card 3', s.card === 3 && s.frame === 60, `${s.card}:${s.frame}`);
  s = await p.eval('window.__editor.api.chain.seek(3.9)');
  await p.eval('window.__editor.api.chain.pause(false)');
  await sleep(700);
  s = await ST();
  const hud = await p.eval(`(()=>{const h=document.querySelector(".chain-hud");return h?h.querySelector(".chain-hud-no").textContent+" "+h.querySelector(".chain-hud-name").textContent:""})()`);
  cards = await p.eval(CARDS);
  const nowRows = await p.eval(`[...document.querySelectorAll(".cliplist .clip.chain-now")].map(r=>r.querySelector(".clip-name").textContent).join()`);
  ok('playing on, card 1 ends and card 2 (the pair) follows', s.card === 2 && s.name === 'T_Pair (A + B)' && s.elapsed > 4.2 && s.elapsed < 5.2, `${s.card} ${s.name} ${s.elapsed}`);
  ok('the viewport names the card that plays (number and name)', hud === '2 / 5T_Pair (A + B)' || hud === '2 / 5 T_Pair (A + B)', hud);
  ok('the card that plays is highlighted in the drawer, and its rows in the clip list', cards.filter(c => c.now).map(c => c.no).join() === '2' && nowRows === 'T_Pair,T_Pair', nowRows);
  ok('the cards after a cut are marked (the seam into card 5 comes from card 3, card 4 was skipped)', cards.map(c => c.cut ? 'cut' : '-').join(' ') === '- cut cut - cut'
    && s.seams.filter(x => !x.loop).map(x => `${x.from + 1}>${x.to + 1}:${x.seamless ? 'ok' : 'cut'}`).join() === '1>2:cut,2>3:cut,3>5:cut', cards.map(c => c.cut ? 'cut' : '-').join(' '));
  ok('the card that could not be read is marked', await p.eval(`document.querySelectorAll(".chain-drawer .chain-card")[3].classList.contains("failed")`));
  await p.screenshot(path.join(SHOTS, 'chain_preview.png'));
  // at the end without loop: the last pose holds, then the timeline shows again
  await p.eval(`window.__editor.api.chain.seek(${s.total} - 0.15)`);
  await sleep(350);
  s = await ST();
  ok('at the end of the last card the preview holds its last frame', s.previewing && s.atEnd && s.card === 5 && s.frame === 168, `${s.card}:${s.frame} atEnd ${s.atEnd}`);
  await p.waitFor('!window.__editor.api.chain.state().previewing', { timeout: 5000 });
  s = await ST();
  ok('then it ends by itself and the timeline shows again', s.ended && s.ended.reason === 'end' && !(await p.eval('!!document.querySelector(".chain-hud")')), JSON.stringify(s.ended));
  // loop
  await click(await box('document.querySelector(".chain-handle .chain-loop")'));
  ok('the Loop button switches loop on', (await ST()).loop && await p.eval('document.querySelector(".chain-handle .chain-loop").classList.contains("on")'));
  await click(await box('document.querySelector(".chain-handle .chain-play")'));
  await p.waitFor(`window.__editor.api.chain.state().phase==="playing"`, { timeout: 30000 });
  await p.eval(`window.__editor.api.chain.seek(${s.played ? 12.8 : 12.8} - 0.2)`);
  await sleep(700);
  s = await ST();
  ok('with loop the first card follows the last one', s.previewing && s.card === 1 && s.loops === 1 && s.frame > 5, `${s.card}:${s.frame} loops ${s.loops}`);
  await press('Escape');
  s = await ST();
  ok('Esc stops the preview', !s.previewing && s.ended.reason === 'escape');
  await click(await box('document.querySelector(".chain-handle .chain-loop")'));
  await click(await box('document.querySelector(".chain-handle .chain-play")'));
  await p.waitFor(`window.__editor.api.chain.state().phase==="playing"`, { timeout: 30000 });
  const label = await p.eval('document.querySelector(".chain-handle .chain-play").textContent');
  await click(await box('document.querySelector(".chain-handle .chain-play")'));
  s = await ST();
  ok('while it plays the button reads Stop, and pressing it stops', label === 'Stop' && !s.previewing && s.ended.reason === 'button' && !s.loop, label);
  writes = await p.eval('window.__writes.splice(0)');
  ok('the previews wrote nothing: no autosave, no history, no snapshot', writes.length === 0, writes.join(', '));
  let tab1 = await p.eval(TAB);
  ok('afterwards the tab is exactly as before: project (with its cards), frame, selection, active tab, undo history, autosave, clip library', sameTab(tab0, tab1).length === 0, sameTab(tab0, tab1).join(', '));
  ok('the undo history has no step of its own', JSON.parse(tab1.history).length === JSON.parse(tab0.history).length && JSON.parse(tab1.history).index === JSON.parse(tab0.history).index);

  // ---- the preview against Quick Load of the same entries in the timeline -------------------------------------------------
  const refs = [];
  await quickLoad('Arm Drag'); refs.push(await timelinePose(100));
  await p.eval('MotionEditor.internals.T.sel.ci=0'); await quickLoad('T_Pair', 0); await p.eval('MotionEditor.internals.T.sel.ci=1'); await quickLoad('T_Pair', 1); refs.push(await timelinePose(50));
  await quickLoad('Probe'); refs.push(await timelinePose(30));
  await quickLoad('Sprawl'); refs.push(await timelinePose(120));
  const diffs = refs.map((r, i) => poseDiff(seen[i], r));
  ok('on every probed frame the preview shows what Quick Load of the entry shows in the timeline', diffs.every(d => d < 0.05), diffs.map(d => d.toFixed(3) + ' cm').join(', '));
  ok('the probed frames differ from card to card (the check can fail)', poseDiff(seen[0], seen[3]) > 5 && poseDiff(seen[1], seen[2]) > 5);

  // ---- seam hints: badges, the hint panel, the seam view and the outline; suggestions only ------------------------------------
  await quickLoad('Arm Drag');
  await p.eval('window.__goto(60); MotionEditor.internals.T.sel.ci=0');
  await sleep(300);
  await click(await row('Recovery'));
  await p.eval(`window.__editor.api.chain.clear()`);
  for (const n of ['Hold', 'Hold', 'Arm Drag', 'Sprawl', 'Recovery']) await click(await row(n), 2);
  await settle();
  const tabH = await p.eval(TAB);
  await p.eval(WATCH);
  let sm = await p.eval('window.__editor.api.chain.seams()');
  ok('Seam hints are on by default; every seam between neighbouring cards is measured without a preview',
    sm.hints && !(await ST()).previewing && sm.seams.map(x => `${x.from}>${x.to}:${x.cut ? 'cut' : 'meets'}`).join() === '1>2:meets,2>3:cut,3>4:cut,4>5:cut',
    sm.seams.map(x => `${x.from}>${x.to}:${x.cm} cm ${x.deg}°`).join(', '));
  const badges2 = await p.eval(`[...document.querySelectorAll(".chain-drawer .chain-seam-badge")].map(b=>b.dataset.seam+":"+b.textContent)`);
  ok('a clean seam (a still clip followed by itself) shows nothing between the cards', sm.seams[0].cm <= 0.5 && sm.seams[0].deg <= 1 && !badges2.some(x => x.startsWith('1:'))
    && !(await p.eval(`!!document.querySelectorAll(".chain-drawer .chain-card")[1].querySelector(".chain-seam, .chain-seam-badge")`)));
  ok('every cut has an amber badge with its largest gap', badges2.join() === sm.seams.filter(x => x.cut).map(x => `${x.to - 1}:${x.badge}`).join() && sm.seams[2].badge === '95 cm', badges2.join(', '));
  const badge3 = await box(`document.querySelector('.chain-seam-badge[data-seam="3"]')`);
  await click(badge3);
  const hp = await p.eval(`(()=>{const h=document.querySelector(".chain-hint");return h?{text:h.innerText,head:h.querySelector(".chain-hint-head").innerText,
    tip:(h.querySelector(".chain-hint-tip")||{}).innerText||"",items:[...h.querySelectorAll("li")].map(l=>l.textContent)}:null})()`);
  ok('a click on a badge opens the hint panel of that seam', !!hp && /Seam 3 → 4/.test(hp.head) && /largest gap 95 cm/.test(hp.head), hp && hp.head);
  ok('the panel names the largest differences per wrestler and body part, with their direction',
    /Wrestler A/.test(hp.text) && /Wrestler B/.test(hp.text) && hp.items.some(l => /^Root Travel: card 4 starts \d+ cm further (left|right|forward|back).* than card 3 ends, turned \d+° to the (left|right)\.$/.test(l))
    && hp.items.some(l => /^Right foot: card 4 starts \d+ cm (higher|lower|further \w+)( and \d+(\.\d)? cm (higher|lower|further \w+))? than card 3 ends\.$/.test(l)), hp.items.slice(0, 3).join(' | '));
  ok('and makes one suggestion: a transition clip, for this large gap', /^Suggestion: Needs a transition clip between card 3 and card 4: Wrestler A starts \d+ cm away from where it ends/.test(hp.tip), hp.tip);
  ok('the panel says the same as api.chain.seams()', sm.seams[2].lines.flatMap(w => w.lines).join('|') === hp.items.join('|') && hp.tip === `Suggestion: ${sm.seams[2].suggestion}`);
  await p.screenshot(path.join(SHOTS, 'chain_hint_panel.png'));
  await click(badge3);
  ok('a second click on the badge closes the panel', !(await p.eval('!!document.querySelector(".chain-hint")')));
  await click(await box(`document.querySelector('.chain-seam-badge[data-seam="4"]')`));
  const tip4 = await p.eval(`(document.querySelector(".chain-hint .chain-hint-tip")||{}).innerText||""`);
  ok('a small gap suggests keying the end of the earlier card, or changing the start of the later one',
    /^Suggestion: Small gap: key the last frames of card 4 \(“Sprawl”\) to the first pose of card 5 \(“Recovery”\).*; or change the start of card 5 instead\.$/.test(tip4), tip4);
  await press('Escape');
  ok('Esc closes the panel', !(await p.eval('!!document.querySelector(".chain-hint")')));
  await click(await box(`document.querySelector('.chain-seam-badge[data-seam="2"]')`));
  const cardsArea = await box('document.querySelector(".chain-cards")');
  await click({ x: cardsArea.right - 24, y: cardsArea.bottom - 8 });
  ok('a click elsewhere closes it', !(await p.eval('!!document.querySelector(".chain-hint")')) && !(await ST()).previewing);
  // the seam view
  await click(badge3);
  await click(await box('document.querySelector(".chain-hint .chain-hint-view")'));
  await p.waitFor('window.__editor.api.chain.state().phase==="playing"', { timeout: 30000 });
  await sleep(250);
  s = await ST();
  let ol = await p.eval('window.__editor.api.chain.outline()');
  const hudSeam = await p.eval(`(document.querySelector(".chain-hud-seam")||{}).textContent||""`);
  const listed = Math.max(...sm.seams[2].wrestlers.flatMap(w => w.joints.map(j => j.cm)));
  ok('Show in viewport opens the seam view: the preview, paused on the last frame of card 3', s.previewing && s.paused && s.card === 3 && s.frame === s.lastFrame && !(await p.eval('!!document.querySelector(".chain-hint")')), `${s.card}:${s.frame}`);
  ok('the viewport shows an outline of the first pose of card 4 and a line from every joint that does not meet',
    ol.visible && ol.from === 3 && ol.to === 4 && ol.segments >= 20 && ol.joints >= 20 && ol.gaps >= 10 && ol.maxGap <= sm.seams[2].cm + 0.01 && ol.maxGap >= listed - 0.01, JSON.stringify(ol));
  ok('the bar in the viewport names the seam', /^Seam view: card 3 → card 4, cut 95 cm/.test(hudSeam), hudSeam);
  await p.screenshot(path.join(SHOTS, 'chain_seam_view.png'));
  await press('ArrowLeft');
  ol = await p.eval('window.__editor.api.chain.outline()');
  ok('a frame earlier the outline still shows (the last 0.4 s before a cut)', ol.visible && ol.to === 4 && !ol.seamView);
  await p.eval('window.__editor.api.chain.seek({step:3,frame:120})');
  const mid = (await p.eval('window.__editor.api.chain.outline()')).visible;
  await p.eval('window.__editor.api.chain.seek({step:4,frame:0})');
  const after = (await p.eval('window.__editor.api.chain.outline()')).visible;
  await p.eval('window.__editor.api.chain.seek({step:1,frame:240})');
  const clean = (await p.eval('window.__editor.api.chain.outline()')).visible;
  ok('it is hidden in the middle of a card, after the seam and before a clean seam', !mid && !after && !clean);
  s = await p.eval('window.__editor.api.chain.seek(11.7)');
  ol = await p.eval('window.__editor.api.chain.outline()');
  const ol2 = await p.eval('window.__editor.api.chain.seek(11.4)').then(() => p.eval('window.__editor.api.chain.outline()'));
  ok('in time: 0.3 s before the cut the outline shows, 0.6 s before it does not', s.card === 3 && ol.visible && ol.to === 4 && !ol2.visible);
  await press('Escape');
  ok('Esc closes the seam view, and the outline leaves the scene', !(await ST()).previewing && !(await p.eval('window.__editor.api.chain.outline()')).visible
    && !(await p.eval('!!window.__editor.vp.scene.getObjectByName("chain-seam-outline")')));
  // the switch
  await click(await box('document.querySelector(".chain-handle .chain-hints")'));
  ok('the Seam hints switch turns them off: no badges, stored in localStorage', !(await p.eval('window.__editor.api.chain.hints()')) && !(await p.eval('!!document.querySelector(".chain-seam-badge")'))
    && JSON.parse(await p.eval('localStorage.getItem("motion-editor.chain.hints.v1")')).on === false);
  await p.eval('window.__editor.api.chain.preview({ paused: true })');
  await p.eval('window.__editor.api.chain.seek(11.7)');
  ol = await p.eval('window.__editor.api.chain.outline()');
  await p.eval('window.__editor.api.chain.stop()');
  ok('with the hints off a preview shows no outline before a cut', !ol.visible);
  await click(await box('document.querySelector(".chain-handle .chain-hints")'));
  await p.waitFor('!window.__editor.api.chain.seams().measuring', { timeout: 30000 });
  ok('switched on again, the badges come back', (await p.eval('window.__editor.api.chain.hints()')) && (await p.eval('document.querySelectorAll(".chain-seam-badge").length')) === 3);
  writes = await p.eval('window.__writes.splice(0)');
  ok('the hints stored nothing but their switch', writes.length === 2 && writes.every(w => w === 'local:motion-editor.chain.hints.v1'), writes.join(', '));
  const tabH2 = await p.eval(TAB);
  ok('and changed nothing: project, frame, selection, tab, undo history, autosave, clip library', sameTab(tabH, tabH2).length === 0, sameTab(tabH, tabH2).join(', '));
  ok('the cards are as they were', (await ST()).cards.map(c => c.name).join() === 'Hold,Hold,Arm Drag,Sprawl,Recovery');
  // the measured gaps against Quick Load of the two cards in the timeline
  sm = await p.eval('window.__editor.api.chain.seams()');
  await quickLoad('Arm Drag'); const endA = await timelinePose(240);
  await quickLoad('Sprawl'); const startS = await timelinePose(0);
  const sx = sm.seams[2], gapOf = (ci, bone) => { const x = endA.chars[ci].joints[bone], y = startS.chars[ci].joints[bone]; return [y[0] - x[0], y[1] - x[1], y[2] - x[2]]; };
  const errs = sx.wrestlers.flatMap((w, ci) => w.joints.map(j => { const d = gapOf(ci, j.bone); return Math.max(Math.abs(Math.hypot(...d) - j.cm), Math.abs(d[1] - j.up), Math.abs(Math.hypot(j.up, j.forward, j.right) - j.cm)); }));
  const pel = sx.wrestlers.map((w, ci) => Math.abs(Math.hypot(...gapOf(ci, 'pelvis')) - w.pelvis.cm));
  ok('the measured gaps agree with Quick Load of the two cards: every body part (size and height), the pelvis and the largest gap',
    Math.max(...errs) < 0.05 && Math.max(...pel) < 0.05 && Math.abs(poseDiff(endA, startS) - sx.cm) < 0.05, `largest error ${Math.max(...errs, ...pel).toFixed(3)} cm`);

  // ---- cards and entries of the clip list are independent -------------------------------------------------------------------
  await quickLoad('Arm Drag');
  await p.eval('window.__goto(60)');
  await p.eval(`window.__editor.api.chain.clear()`);
  for (const [n, k] of [['Saved one', 0], ['T_Pair', 0], ['T_Pair', 1], ['Probe', 0], ['Recovery', 0]]) await click(await row(n, k), 2);
  s = await ST();
  ok('cards of a saved clip, the FBX pair, a folder file and a preset', s.cards.map(c => c.name).join() === 'Saved one,T_Pair (A + B),Probe,Recovery', s.cards.map(c => c.name).join());
  for (const [n, k] of [['Saved one', 0], ['T_Pair', 0], ['T_Pair', 0], ['Probe', 0], ['Recovery', 0]]) await click(await box(`(${ROW(n, k)}).querySelector(".clip-x")`));
  const list1 = await p.eval(LIST);
  s = await ST();
  ok('× on the entries removes them from the clip list (the preset is hidden)', !list1.some(x => /Saved one|T_Pair|Probe|Recovery/.test(x)), list1.join(', '));
  ok('their cards stay in the drawer', s.cards.map(c => c.name).join() === 'Saved one,T_Pair (A + B),Probe,Recovery' && s.chain.every(c => !c.inList) && (await p.eval(CARDS)).length === 4);
  await click(await box('document.querySelector(".chain-handle .chain-play")'));
  await p.waitFor(`window.__editor.api.chain.state().phase==="playing"`, { timeout: 30000 });
  s = await p.eval('window.__editor.api.chain.pause(true)');
  ok('and they still play: every card, the folder file read through the handle the card keeps', s.played.map(x => x.name).join() === 'Saved one,T_Pair (A + B),Probe,Recovery' && s.skipped.length === 0, s.played.map(x => x.name).join());
  await p.eval('window.__editor.api.chain.seek({step:3,frame:30})');
  const again = await p.eval('window.__editor.api.chain.shown()');
  ok('the folder card shows the same pose as before its entry was removed', poseDiff(again, seen[2]) < 0.05, poseDiff(again, seen[2]).toFixed(3) + ' cm');
  await p.eval('window.__editor.api.chain.stop()');
  await p.eval(`[...document.querySelectorAll("button")].find(x=>/hidden preset/.test(x.textContent)).click()`);
  await sleep(200);

  // ---- the context menu of a card: Return to Quick Load ---------------------------------------------------------------
  const MENU = `[...document.querySelectorAll(".chain-menu .chain-menu-item")].map(b=>b.textContent)`;
  const menuItem = label => box(`[...document.querySelectorAll(".chain-menu .chain-menu-item")].find(b=>b.textContent===${JSON.stringify(label)})`);
  const cardSpot = async k => { const r = await box(CARD(k) + '.querySelector(".chain-card-name")'); return { x: r.x, y: r.y }; };
  await rightClick(await cardSpot(3));
  ok('a right-click on a card opens its menu: Play from here, Return to Quick Load, Remove from chain',
    (await p.eval(MENU)).join() === 'Play from here,Return to Quick Load,Remove from chain', (await p.eval(MENU)).join());
  await press('Escape');
  ok('Esc closes the menu', !(await p.eval('!!document.querySelector(".chain-menu")')));
  await rightClick(await cardSpot(3));
  const cardsBox = await box('document.querySelector(".chain-cards")');
  await click({ x: cardsBox.right - 30, y: cardsBox.bottom - 12 });
  ok('a click elsewhere closes it', !(await p.eval('!!document.querySelector(".chain-menu")')) && !(await ST()).previewing);
  // a card of a folder file whose entry is gone: it comes back as an imported entry with the clip read from the file
  const count0 = (await p.eval(LIST)).length, histR = await HIST(), folderCard = (await ST()).chain.find(c => c.name === 'Probe');
  await rightClick(await cardSpot(3));
  await click(await menuItem('Return to Quick Load'));
  await p.waitFor(`document.querySelectorAll(".cliplist .clip").length===${count0 + 1}`, { timeout: 20000 });
  let list2 = await p.eval(LIST), tab2 = await p.eval(TAB);
  s = await ST();
  ok('Return to Quick Load puts the folder card back into the clip list as an imported entry and selects it',
    list2.filter(x => x === 'Probe (imported)').length === 1 && tab2.row === 'Probe' && /“Probe” is back in the clip list/.test(await p.eval(`[...document.querySelectorAll(".toast")].map(t=>t.textContent).join(" | ")`)), list2.join(', '));
  ok('the card stays in the drawer and now belongs to that entry', s.cards.length === 4 && s.chain.find(c => c.name === 'Probe').inList && (await p.eval(BADGES))[`Probe#${list2.indexOf('Probe (imported)')}`] === '3');
  hist = await HIST();
  const entryCard = s.chain.find(c => c.name === 'Probe');
  ok('the card holds the data of that entry from now on, in place of the folder file: one undo step, "Chain: return to Quick Load"',
    folderCard.kind === 'folder' && folderCard.clip === null && folderCard.folder === 'chaintest' && entryCard.kind === 'imported' && /^[0-9a-f]{16}$/.test(entryCard.clip) && entryCard.folder === null
    && hist.index === histR.index + 1 && hist.label === 'Chain: return to Quick Load', `${entryCard.kind}, ${hist.label}`);
  await p.eval('window.__editor.api.undo()');
  const undone = (await ST()).chain.find(c => c.name === 'Probe');
  await p.eval('window.__editor.api.redo()');
  const redone = (await ST()).chain.find(c => c.name === 'Probe');
  ok('api.undo() makes it the card of the folder file again (the entry stays in the list), api.redo() the card of the entry', undone.kind === 'folder' && undone.clip === null && undone.folder === 'chaintest' && !undone.missing
    && redone.kind === 'imported' && redone.clip === entryCard.clip && redone.inList && (await p.eval(LIST)).length === count0 + 1, `${undone.kind} then ${redone.kind}`);
  const storedList = await p.eval(`(async()=>{await MotionEditorClipList.save();return new Promise(res=>{const r=indexedDB.open("motion-editor.cliplist");r.onsuccess=()=>{const q=r.result.transaction("kv").objectStore("kv").get("imported");q.onsuccess=()=>res((q.result||[]).map(c=>c.name+(c.lazy?" lazy":"")))}})})()`);
  ok('it is stored with the imported entries (kept after a reload), as clip data, not as a file handle', storedList.includes('Probe') && !storedList.some(x => /lazy/.test(x)), storedList.join(', '));
  await p.eval(`(async()=>{const root=await navigator.storage.getDirectory();await root.removeEntry("chaintest",{recursive:true})})()`);
  await quickLoad('Probe');
  const probeBack = await timelinePose(30);
  ok('it Quick Loads without the folder (the folder was deleted) and shows what the folder card showed', (await p.eval('window.__editor.app.project.name')) === 'Probe' && poseDiff(probeBack, seen[2]) < 0.05, poseDiff(probeBack, seen[2]).toFixed(3) + ' cm');
  // a card of a saved clip that left the library
  await rightClick(await cardSpot(1));
  await click(await menuItem('Return to Quick Load'));
  await p.waitFor(`document.querySelectorAll(".cliplist .clip").length===${count0 + 2}`, { timeout: 20000 });
  list2 = await p.eval(LIST);
  ok('a card of a removed saved clip comes back as an imported entry', list2.includes('Saved one (imported)') && (await p.eval(TAB)).row === 'Saved one', list2.join(', '));
  // a card whose entry is still listed: nothing is added, the entry is selected
  await click(await row('Sprawl'), 2);
  const n0 = (await p.eval(LIST)).length;
  await rightClick(await cardSpot(5));
  await click(await menuItem('Return to Quick Load'));
  await sleep(300);
  const toast2 = await p.eval(`[...document.querySelectorAll(".toast")].map(t=>t.textContent).pop()`);
  ok('a card whose entry is still in the list adds no duplicate: the entry is selected and the message says so',
    (await p.eval(LIST)).length === n0 && (await p.eval(TAB)).row === 'Sprawl' && /“Sprawl” is in the clip list already; selected it/.test(toast2) && (await ST()).cards.length === 5, toast2);
  await rightClick(await cardSpot(3));
  await click(await menuItem('Return to Quick Load'));
  await sleep(300);
  ok('Return to Quick Load of the folder card again adds nothing either', (await p.eval(LIST)).length === n0 && (await p.eval(TAB)).row === 'Probe');
  await rightClick(await cardSpot(5));
  await click(await menuItem('Remove from chain'));
  ok('Remove from chain removes the card and leaves the entry', (await ST()).cards.length === 4 && (await p.eval(LIST)).length === n0);
  hist = await HIST();
  await p.eval('window.__editor.api.undo()');
  const menuUndo = await NAMES();
  await p.eval('window.__editor.api.redo()');
  ok('removing a card with the menu is one undo step, "Chain: remove card": api.undo() brings the card back, api.redo() removes it again',
    hist.label === 'Chain: remove card' && menuUndo === 'Saved one,T_Pair (A + B),Probe,Recovery,Sprawl' && (await NAMES()) === 'Saved one,T_Pair (A + B),Probe,Recovery', menuUndo);
  await p.screenshot(path.join(SHOTS, 'chain_returned.png'));
  await rightClick(await cardSpot(3));
  await p.screenshot(path.join(SHOTS, 'chain_menu.png'));
  await press('Escape');
  // a pair card whose two entries are gone: both come back
  const n1 = (await p.eval(LIST)).length;
  await rightClick(await cardSpot(2));
  await click(await menuItem('Return to Quick Load'));
  await p.waitFor(`document.querySelectorAll(".cliplist .clip").length===${n1 + 2}`, { timeout: 20000 });
  s = await ST();
  ok('Return to Quick Load of a pair card brings back both entries (A and B) as imported entries',
    (await p.eval(LIST)).filter(x => x === 'T_Pair (imported)').length === 2 && s.chain.filter(c => c.name === 'T_Pair').length === 2 && s.chain.filter(c => c.name === 'T_Pair').every(c => c.inList) && s.cards.length === 4);
  await p.eval('MotionEditor.internals.T.sel.ci=0'); await quickLoad('T_Pair', 0);
  await p.eval('MotionEditor.internals.T.sel.ci=1'); await quickLoad('T_Pair', 1);
  const pairBack = await timelinePose(50);
  ok('Quick Load of the two returned entries shows what the pair card showed', poseDiff(pairBack, seen[1]) < 0.05, poseDiff(pairBack, seen[1]).toFixed(3) + ' cm');

  // ---- a reload: the cards are part of the project; a card of a folder file is missing until its folder is connected again ----
  // a folder with a project file and an FBX of wrestler A, kept for the next start as the folder button keeps it
  await p.eval(`(async()=>{const e=window.__editor,proj=JSON.parse(JSON.stringify(e.api.project()));delete proj.chain;proj.name="Probe2";
    const root=await navigator.storage.getDirectory(),dir=await root.getDirectoryHandle("chainlib",{create:true});
    const put=async(n,t)=>{const w=await (await dir.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close()};
    await put("Probe2.motion.json",JSON.stringify(proj));await put("T_Pair_A.fbx",${JSON.stringify(files[0].text)});
    await MotionEditorClipList.keepFolder(dir);await MotionEditorClipList.list(dir)})()`);
  await p.waitFor(`!!(${ROW('Probe2')})`, { timeout: 10000 });
  await p.eval('MotionEditor.internals.T.sel.ci=1');     // B is selected: the FBX is read for the wrestler of its name, A
  await click(await row('Probe2'), 2);
  await click(await row('T_Pair_A'), 2);
  await settle();
  s = await ST();
  stored = JSON.parse(await CHAIN());
  ok('a card of a folder file stores what identifies the file (the folder, the file name, the wrestler) and no clip data',
    JSON.stringify(stored.cards.slice(5)) === JSON.stringify([{ name: 'Probe2', kind: 'folder', file: 'Probe2.motion.json', folder: 'chainlib' }, { name: 'T_Pair_A', kind: 'folder', file: 'T_Pair_A.fbx', folder: 'chainlib', wrestler: 'A' }])
    && Object.keys(stored.clips).length === 5 && s.cards.map(c => c.name).join() === 'Saved one,T_Pair (A + B),Probe,Recovery,Probe2,T_Pair_A (A only)', `${JSON.stringify(stored.cards.slice(5))} ${s.cards.map(c => c.name).join()}`);
  await p.eval('window.__editor.api.chain.preview({ paused: true, quiet: true })');
  await p.waitFor(PLAYING, { timeout: 30000 });
  const before = { names: await NAMES(), chain: await CHAIN(), p3: await poseAt(3, 30), p5: await poseAt(5, 40), p6: await poseAt(6, 40) };
  await p.eval('window.__editor.api.chain.stop()');
  await p.eval('window.__editor.api.chain.drawer({ height: 210, open: true })');
  await settle();
  // after the reload the browser asks for access to the folder again, as it does for a folder on disk
  const { identifier } = await p.send('Page.addScriptToEvaluateOnNewDocument', { source: 'FileSystemHandle.prototype.queryPermission=async()=>"prompt";FileSystemHandle.prototype.requestPermission=async()=>"granted";' });
  await p.eval('location.reload()');
  await sleep(500);
  await p.waitFor('window.__editor && window.__editor.api && window.__editor.api.chain && document.querySelector(".chain-handle")');
  await p.waitFor('window.MotionEditorClipList && window.MotionEditorClipList.ready');
  await p.eval('window.MotionEditorClipList.ready');
  await p.waitFor('window.__editor.vp.views.length===2 && !window.__editor.api.chain.seams().measuring', { timeout: 30000 });
  await sleep(400);
  s = await ST();
  ok('after a reload the drawer starts collapsed, with the cards of the project (the autosave of the tab)', !s.drawer.open && s.cards.map(c => c.name).join() === before.names && (await CHAIN()) === before.chain, s.cards.map(c => c.name).join());
  const hist3 = await p.eval('(()=>{const h=window.__editor.api.history();return {restored:h.restored,label:h.entries[h.index].label}})()');
  await ctrl('z');
  const lessOne = await NAMES();
  await ctrl('y');
  ok('the undo history is restored with the cards: Ctrl+Z after the reload takes the last card back, Ctrl+Y brings it back', hist3.restored && hist3.label === 'Chain: add card' && lessOne === 'Saved one,T_Pair (A + B),Probe,Recovery,Probe2'
    && (await NAMES()) === before.names && (await CHAIN()) === before.chain, `${hist3.label}: ${lessOne}`);
  await p.waitFor('!window.__editor.api.chain.seams().measuring', { timeout: 30000 });
  s = await ST();
  const list3 = await p.eval(LIST);
  ok('the entries returned to Quick Load are still in the clip list after the reload', list3.includes('Probe (imported)') && list3.includes('Saved one (imported)'), list3.join(', '));
  badges = await p.eval(BADGES);
  const badgeOf = name => Object.entries(badges).filter(([k]) => k.startsWith(name + '#')).map(([, v]) => v).join('+');
  ok('the rows of the clip list show the numbers of their cards again: a card finds its entry by its data', badgeOf('Saved one') === '1' && badgeOf('T_Pair') === '2+2' && badgeOf('Probe') === '3' && badgeOf('Recovery') === '4'
    && s.chain.slice(0, 5).every(c => c.inList), JSON.stringify(badges));
  await clickHandle();
  ok('and opens at the remembered height', (await ST()).drawer.height === 210, String((await ST()).drawer.height));
  const shownCards = await p.eval(`[...document.querySelectorAll(".chain-drawer .chain-card")].map(c=>({missing:c.classList.contains("missing"),dur:c.querySelector(".chain-card-dur").textContent,title:c.title,opacity:+getComputedStyle(c).opacity}))`);
  ok('the cards of the folder files are missing while their folder is not connected: greyed, with a tooltip that names the file and the folder to connect',
    s.cards.map(c => c.missing).join() === 'false,false,false,false,true,true' && shownCards.map(c => c.missing).join() === 'false,false,false,false,true,true' && shownCards[4].dur === 'missing' && shownCards[4].opacity < 1 && shownCards[3].opacity === 1
    && /^Missing: “Probe2\.motion\.json” of the folder “chainlib” is not connected\. Connect the folder “chainlib” again/.test(shownCards[4].title) && /“T_Pair_A\.fbx” of the folder “chainlib”/.test(shownCards[5].title)
    && /2 missing/.test(await p.eval('document.querySelector(".chain-handle .chain-sum").textContent')), shownCards[4].title);
  await p.screenshot(path.join(SHOTS, 'chain_missing.png'));
  await click(await box('document.querySelector(".chain-handle .chain-play")'));
  await p.waitFor(PLAYING, { timeout: 30000 });
  const toasts3 = await p.eval(TOASTS);
  s = await p.eval('window.__editor.api.chain.pause(true)');
  ok('the preview skips the missing cards with its message and plays the others',
    s.played.map(x => x.name).join() === 'Saved one,T_Pair (A + B),Probe,Recovery' && s.skipped.join() === 'Probe2,T_Pair_A' && /“Probe2” could not be loaded and is skipped \(its file “Probe2\.motion\.json” is in the folder “chainlib”, which is not connected\)/.test(toasts3), toasts3);
  const p3 = await poseAt(3, 30);
  ok('a card with clip data of its own plays after the reload what it played before', poseDiff(p3, before.p3) < 0.05 && poseDiff(p3, seen[2]) < 0.05, poseDiff(p3, before.p3).toFixed(3) + ' cm');
  await press('Escape');
  // Reconnect in the Animations panel gives access to the folder again
  const reconnect = await box('(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent==="Reconnect “chainlib”");if(b)b.scrollIntoView({block:"center"});return b})()');
  ok('the Animations panel offers Reconnect for the folder of the cards', !!reconnect && !(await p.eval(LIST)).some(x => /\(folder\)/.test(x)));
  await click(reconnect);
  await p.waitFor('!window.__editor.api.chain.state().cards.some(c=>c.missing)', { timeout: 15000 });
  await settle();
  s = await ST();
  badges = await p.eval(BADGES);
  ok('after Reconnect the cards of its files are no longer missing and belong to the files of the folder again', !(await p.eval('!!document.querySelector(".chain-drawer .chain-card.missing")')) && s.chain.slice(-2).every(c => c.inList && !c.missing)
    && badgeOf('Probe2') === '5' && badgeOf('T_Pair_A') === '6' && (await CHAIN()) === before.chain, JSON.stringify(badges));
  await p.eval('window.__editor.api.chain.preview({ paused: true, quiet: true })');
  await p.waitFor(PLAYING, { timeout: 30000 });
  s = await ST();
  const p5 = await poseAt(5, 40), p6 = await poseAt(6, 40);
  ok('and they play again what they played before the reload', s.played.length === 6 && s.skipped.length === 0 && poseDiff(p5, before.p5) < 0.05 && poseDiff(p6, before.p6) < 0.05, `${poseDiff(p5, before.p5).toFixed(3)} cm, ${poseDiff(p6, before.p6).toFixed(3)} cm`);
  await p.eval('window.__editor.api.chain.stop()');
  await p.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });

  // ---- Save and Open with the buttons of the top bar; a dropped project file ------------------------------------------------
  await settle();
  const chain1 = await CHAIN(), names1 = await NAMES();
  await p.eval(`(()=>{window.__saved=[];const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){window.__saved.push({name:this.download,href:this.href});return}return c.call(this)}})()`);
  await click(await box('[...document.querySelectorAll("button")].find(b=>b.textContent==="Save"&&/editable project/.test(b.title))'));
  const savedFile = await p.eval('fetch(window.__saved[0].href).then(r=>r.text()).then(text=>({name:window.__saved[0].name,text}))');
  ok('Save (the button of the top bar) writes the cards into the project file', JSON.stringify(JSON.parse(savedFile.text).chain) === chain1 && /\.motion\.json$/.test(savedFile.name), savedFile.name);
  await click(await box('[...document.querySelectorAll(".chain-handle button")].find(b=>b.textContent==="Clear")'));
  const cleared = { names: await NAMES(), chain: await CHAIN() };
  // the file picker of Open is answered with the saved file
  const answerPicker = file => p.eval(`(()=>{const f=${JSON.stringify(file)},click=HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click=function(){if(this.type!=="file")return click.call(this);HTMLInputElement.prototype.click=click;
      const dt=new DataTransfer();dt.items.add(new File([f.text],f.name,{type:"application/json"}));this.files=dt.files;this.dispatchEvent(new Event("change"))}})()`);
  const opened = async n => { await p.waitFor(`window.__editor.api.chain.state().cards.length===${n} && window.__editor.vp.views.length===2 && window.__editor.app.rigs.length===2`, { timeout: 30000 }); await settle(); };
  await answerPicker(savedFile);
  await click(await box('[...document.querySelectorAll("button")].find(b=>b.textContent==="Open"&&/motion\\.json/.test(b.title))'));
  await opened(6);
  hist = await HIST();
  ok('Open (the button of the top bar) of the saved file brings its cards back, as the undo step of the Open', cleared.names === '' && cleared.chain === 'null' && (await NAMES()) === names1 && (await CHAIN()) === chain1 && hist.label === 'Open file', `${await NAMES()} (${hist.label})`);
  await p.eval('window.__editor.api.chain.preview({ paused: true, quiet: true })');
  await p.waitFor(PLAYING, { timeout: 30000 });
  s = await ST();
  const p3o = await poseAt(3, 30), p5o = await poseAt(5, 40);
  await p.eval('window.__editor.api.chain.stop()');
  ok('and they play: the cards with clip data from the file, the cards of folder files from the connected folder', s.played.length === 6 && s.skipped.length === 0 && poseDiff(p3o, before.p3) < 0.05 && poseDiff(p5o, before.p5) < 0.05);
  // Quick Load changes the timeline and leaves the cards; New starts a project without cards
  await quickLoad('Arm Drag');
  const afterLoad = { name: await p.eval('window.__editor.app.project.name'), names: await NAMES(), chain: await CHAIN(), label: (await HIST()).label };
  await ctrl('z');
  ok('Quick Load of an entry (the play button of its row) replaces the timeline and leaves the cards', afterLoad.name === 'Arm Drag' && afterLoad.names === names1 && afterLoad.chain === chain1 && afterLoad.label === 'Clip'
    && (await NAMES()) === names1 && (await p.eval('window.__editor.app.project.name')) !== 'Arm Drag', `${afterLoad.name}: ${afterLoad.names}`);
  await p.eval('window.confirm=()=>true');
  await click(await box('[...document.querySelectorAll("button.ghost")].find(b=>b.textContent==="New")'));
  await opened(0);
  const afterNew = { names: await NAMES(), chain: await CHAIN(), label: (await HIST()).label };
  await ctrl('z');
  await opened(6);
  ok('New starts a project without cards; Ctrl+Z brings the project before and its cards back', afterNew.names === '' && afterNew.chain === 'null' && afterNew.label === 'New project' && (await NAMES()) === names1 && (await CHAIN()) === chain1, afterNew.label);
  // a project file without cards, dropped on the editor: the timeline is replaced, the cards of the drawer stay
  const fileOf = (name, edit) => { const q = JSON.parse(savedFile.text); q.name = name; edit(q); return { name: name + '.motion.json', text: JSON.stringify(q) }; };
  const dropFile = f => p.eval(`MotionEditorDrop.open([new File([${JSON.stringify(f.text)}],${JSON.stringify(f.name)},{type:"application/json"})]).then(r=>r.loaded.join())`);
  const bareLoaded = await dropFile(fileOf('Bare', q => { delete q.chain; }));
  await opened(6);
  ok('a dropped project file without cards replaces the timeline and keeps the cards of the drawer', bareLoaded === 'Bare.motion.json' && (await p.eval('window.__editor.app.project.name')) === 'Bare' && (await NAMES()) === names1 && (await CHAIN()) === chain1, await NAMES());
  // a project file with cards of its own brings them
  await dropFile(fileOf('Own', q => { const c = q.chain.cards[4]; q.chain = { cards: [c], clips: { [c.clip]: q.chain.clips[c.clip] } }; }));
  await opened(1);
  const ownNames = await NAMES(), ownToasts = await p.eval(TOASTS);
  await p.eval('window.__editor.api.undo()');
  await opened(6);
  ok('a dropped project file with cards of its own brings them, with a message; undo of that Open brings back the project before, with its cards', ownNames === 'Recovery' && /The opened project brings a chain of its own, which replaces the cards of the drawer/.test(ownToasts)
    && (await p.eval('window.__editor.app.project.name')) === 'Bare' && (await NAMES()) === names1 && (await CHAIN()) === chain1, ownNames);

  // ---- api.setProject and api.project(), a recovery snapshot, a clone, mirror, timing, exports ------------------------------------
  const full = await PROJ(), setAndRead = q => p.eval(`window.__editor.api.setProject(${typeof q === 'string' ? q : JSON.stringify(q)}).then(()=>JSON.stringify(window.__editor.api.project()))`);
  const none = JSON.parse(full); delete none.chain;
  const afterNone = JSON.parse(await setAndRead(none)), namesNone = await NAMES();
  const afterFull = await setAndRead(full);
  ok('api.setProject shows exactly the cards of the project it is given (none, then six), and api.project() returns them', !('chain' in afterNone) && namesNone === '' && JSON.stringify(JSON.parse(afterFull).chain) === chain1 && (await NAMES()) === names1
    && afterFull === full, namesNone);
  const odd = JSON.parse(full); odd.chain = { cards: [{ name: 'Lost', kind: 'preset', clip: 'nokey' }, 7, odd.chain.cards[4]], clips: { ...odd.chain.clips } };
  const afterOdd = JSON.parse(await setAndRead(odd)), namesOdd = await NAMES();
  const empty = JSON.parse(full); empty.chain = { cards: [] };
  const afterEmpty = JSON.parse(await setAndRead(empty));
  ok('a project that is set loses cards that cannot be read, clips without a card, and a chain without cards', namesOdd === 'Recovery' && afterOdd.chain.cards.length === 1 && Object.keys(afterOdd.chain.clips).join() === odd.chain.cards[2].clip && !('chain' in afterEmpty),
    `${namesOdd}; clips ${Object.keys(afterOdd.chain.clips).length}`);
  await setAndRead(full);
  const snapId = await p.eval('window.__editor.api.checkpoint("chain test",{manual:true}).then(id=>id||window.__editor.api.autosaves().then(l=>(l.find(x=>x.thisTab&&x.kind==="snapshot")||{}).id))');   // null: the newest snapshot holds this state
  await p.eval('window.__editor.api.chain.clear()');
  await p.eval(`window.__editor.api.restoreAutosave(${JSON.stringify(snapId)})`);
  await opened(6);
  ok('a recovery snapshot holds the cards: restoring it brings them back', !!snapId && (await NAMES()) === names1 && (await CHAIN()) === chain1, String(snapId));
  const handoff = await p.eval(`(()=>{const open=window.open;let url="";window.open=u=>{url=String(u);return {}};try{window.__editor.ext.cloneToTab("Chain copy")}finally{window.open=open}
    const id=(/handoff=([a-z0-9]+)/.exec(url)||[])[1],key="motion-editor.handoff."+id,v=localStorage.getItem(key);localStorage.removeItem(key);return v})()`);
  ok('Clone to new tab hands the project to the new tab with its cards', !!handoff && JSON.stringify(JSON.parse(handoff).chain) === chain1 && JSON.parse(handoff).name === 'Chain copy');
  const cloned = await p.eval(`(()=>{const e=window.__editor,name=e.api.clone("Chain clone");return {name,project:e.app.project.name,saved:e.io.clips.library.user.filter(c=>c.name==="Bare"||c.name==="Chain clone").map(c=>"chain" in c).join()}})()`);
  const cloneState = { names: await NAMES(), chain: await CHAIN() };
  await p.eval('window.__editor.api.undo()');
  ok('Clone (the timeline saved as a clip and continued under a new name) keeps the cards; the saved clips hold none', cloned.project === 'Chain clone' && cloned.saved === 'false,false' && cloneState.names === names1 && cloneState.chain === chain1
    && (await PROJ()) === full, `${cloned.project}: ${cloned.saved}`);
  await p.eval('window.__editor.api.mirror()');
  const mirrored = { names: await NAMES(), chain: await CHAIN(), name: await p.eval('window.__editor.app.project.name') };
  await p.eval('window.__editor.api.undo()');
  const timing = await p.eval('window.__editor.api.setTiming({ fps: 30, keep: "duration" })');
  const timed = { fps: await p.eval('window.__editor.app.project.fps'), names: await NAMES(), chain: await CHAIN() };
  await p.eval('window.__editor.api.undo()');
  ok('mirror and a timing change (60 to 30 fps) change the timeline and leave the cards as they are', mirrored.names === names1 && mirrored.chain === chain1 && /mirrored/.test(mirrored.name) && timing.ok && timed.fps === 30 && timed.names === names1 && timed.chain === chain1
    && (await PROJ()) === full, `${mirrored.name}, ${timed.fps} fps`);
  const expC = JSON.parse(await p.eval(EXPORT));
  await p.eval('window.__editor.api.chain.clear()');
  const expN = JSON.parse(await p.eval(EXPORT));
  await p.eval('window.__editor.api.undo()');
  ok('exports do not carry the cards: FBX (with its editor data), GLB and metadata are the same with and without them; only the project of api.exportClip() has the field',
    JSON.stringify(expC.files) === JSON.stringify(expN.files) && JSON.stringify(expC.meta) === JSON.stringify(expN.meta) && JSON.stringify(expC.project.chain) === chain1 && !('chain' in expN.project)
    && JSON.stringify({ ...expC.project, chain: undefined }) === JSON.stringify(expN.project) && Object.keys(expC.files).join() === 'A.fbx,A.glb.b64,B.fbx,B.glb.b64', Object.keys(expC.files).join());
  ok('at the end the tab holds its six cards', (await NAMES()) === names1 && (await CHAIN()) === chain1);
  await p.eval('window.__editor.api.chain.drawer({ open: false })');
} catch (e) {
  failed++;
  console.log('FAIL run stopped: ' + (e.stack || e));
} finally {
  if (p) console.log(p.console.filter(l => /exception|chain:/i.test(l) && !/“(Broken|Probe2|T_Pair_A)” could not be loaded/.test(l)).slice(-8).map(l => '  console: ' + l.slice(0, 300)).join('\n'));
  await b.close();
}
console.log(`screenshots: ${['chain_collapsed', 'chain_drawer_open', 'chain_pair_folder', 'chain_preview', 'chain_returned', 'chain_menu', 'chain_missing'].map(n => path.join(SHOTS, n + '.png')).join(', ')}`);
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
