// Headless feature checks of Motion Editor 1.1 (regression set):  node tools/tests/editor_checks.mjs
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      DevTools port (default 9404)
//   MOTION_WORK      folder for the browser profile and screenshots (default <repository>/_work)
// Prints one PASS or FAIL line per check; the exit code is 1 when a check fails or the run stops early.
import { Browser, WORK, ANIM } from '../cdp.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const PORT = +(process.env.MOTION_PORT || 9404);
fs.rmSync(path.join(WORK, 'profiles', 'p' + PORT), { recursive: true, force: true });
const b = await Browser.launch({ port: PORT });
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
try {
  const p = await b.newPage();
  await p.waitFor('window.__editor && window.__editor.api');
  const url = pathToFileURL(path.join(ANIM, 'Characters', 'SK_Male.fbx')).href;
  const rig = await p.eval(`window.__editor.api.loadCharacter(${JSON.stringify(url)})`);
  ok('load character', rig.bones.length === 23, `${rig.source} scale ${rig.scale.toFixed(4)}`);

  // markers + boundary
  const m = await p.eval(`(()=>{const e=window.__editor,x=e.ext;window.__goto(48);x.addMarker(48,"Grip");window.__goto(120);x.markBoundary(120,"Follow-through");
    const pr=e.app.project;return {markers:pr.markers,phases:x.phases(),keysA:Object.values(pr.chars[0].channels).filter(c=>c.keys.some(k=>k.f===120)).length,keysB:Object.values(pr.chars[1].channels).filter(c=>c.keys.some(k=>k.f===120)).length}})()`);
  ok('markers', m.markers.length === 2 && m.phases.length === 2, JSON.stringify(m.phases));
  ok('boundary keys both wrestlers', m.keysA >= 30 && m.keysB >= 30, `${m.keysA}/${m.keysB} channels keyed at 120`);

  // mirror twice = identity; mirror once flips x
  const mir = await p.eval(`(()=>{const e=window.__editor,api=e.api;const a=api.project();const p0=api.probe(60);api.mirror();const p1=api.probe(60);const nm=e.app.project.name;api.mirror();const b=api.project();const p2=api.probe(60);
    const J=["pelvis","head","hand_l","hand_r","foot_l","foot_r","lowerarm_l","calf_r"];let flip=0,back=0;
    for(const ci of [0,1])for(const j of J){const o=p0.chars[ci].joints[j];const mj=j.replace(/_(l|r)$/,(s,a)=>"_"+(a==="l"?"r":"l"));const q=p1.chars[ci].joints[mj];const r=p2.chars[ci].joints[j];
      flip=Math.max(flip,Math.hypot(o[0]+q[0],o[1]-q[1],o[2]-q[2]));back=Math.max(back,Math.hypot(o[0]-r[0],o[1]-r[1],o[2]-r[2]));}
    const strip=x=>JSON.stringify({c:x.chars.map(c=>[c.base,c.channels,c.follow]),k:x.contacts,m:x.markers.map(m=>[m.f,m.name,m.kind])});
    return {flip,back,same:strip(a)===strip(b),nm,diag1:p1.diag.length,diag0:p0.diag.length}})()`);
  ok('mirror reflects joints', mir.flip < 1.0, `max deviation ${mir.flip.toFixed(3)} cm, name "${mir.nm}", problems ${mir.diag0}->${mir.diag1}`);
  ok('mirror twice restores project', mir.same && mir.back < 0.01, `back ${mir.back.toFixed(4)} cm`);

  // validate + export + metadata markers
  const v = await p.eval(`window.__editor.api.validate({step:2})`);
  ok('validate', v.frames === 121, JSON.stringify(v.byType));
  const ex = await p.eval(`window.__editor.api.exportClip({step:2})`);
  ok('export', Object.keys(ex.files).filter(k => k.endsWith('.fbx')).length === 2 && ex.files['A.fbx'].length > 1000 && ex.meta.markers.length === 2 && ex.meta.phases.length === 2, `fbx ${ex.files['A.fbx'].length} bytes; markers ${JSON.stringify(ex.meta.markers)}`);

  // clipboard across two tabs
  const p2 = await b.newPage();
  await p2.waitFor('window.__editor && window.__editor.api');
  const tabs = [await p.eval('window.__editor.api.tab'), await p2.eval('window.__editor.api.tab')];
  ok('distinct tab ids', tabs[0] !== tabs[1], tabs.join(' / '));
  const copied = await p.eval(`(()=>{const e=window.__editor;window.__goto(48);e.ext.copyFrame(true);e.ext.copyMarkers();e.ext.copyContacts(false);
    const c=JSON.parse(localStorage.getItem("motion-editor.clipboard.v1"));return {keys:c.keys.at,markers:c.markers.at,contacts:c.contacts.at}})()`);
  // localStorage reaches another tab asynchronously: wait until tab 2 sees all three writes of tab 1.
  await p2.waitFor(`(()=>{try{const c=JSON.parse(localStorage.getItem("motion-editor.clipboard.v1")||"{}"),w=${JSON.stringify(copied)};
    return ["keys","markers","contacts"].every(k=>c[k]&&c[k].at===w[k])}catch{return false}})()`, { timeout: 20000 });
  const paste = await p2.eval(`(()=>{const e=window.__editor,s=e.io.store,T=e.app;const before=s.val(0,"hand_r.pos",200).slice();window.__goto(200);s.pasteKeys(false);e.ext.pasteMarkers();const nC=T.project.contacts.length;e.ext.pasteContacts();
    return {before,after:s.val(0,"hand_r.pos",200),markers:T.project.markers.map(m=>m.name+"@"+m.f),contacts:[nC,T.project.contacts.length],scale:T.rigs[0].rig.scale}})()`);
  const src = await p.eval(`window.__editor.io.store.val(0,"hand_r.pos",48)`);
  const k = paste.scale / rig.scale;
  ok('cross-tab key paste (rescaled)', Math.hypot(...paste.after.map((x, i) => x - src[i] * k)) < 0.05, `src ${src.map(x => x.toFixed(1))} -> ${paste.after.map(x => x.toFixed(1))} (scale ${k.toFixed(3)})`);
  ok('cross-tab markers', paste.markers.length === 2, paste.markers.join(', '));
  ok('cross-tab contacts', paste.contacts[1] === paste.contacts[0] + 8, paste.contacts.join(' -> '));

  // per-tab autosave: reload tab 2 keeps its own project; tab 1 unaffected
  await p2.eval(`(()=>{const T=window.__editor.app;T.project.name="Tab Two Clip";window.__editor.io.store.commit("settings")})()`);
  await new Promise(r => setTimeout(r, 700));
  await p2.goto(p2Url());
  await p2.waitFor('window.__editor && window.__editor.api');
  const names = [await p.eval('window.__editor.app.project.name'), await p2.eval('window.__editor.app.project.name')];
  ok('per-tab autosave survives reload', names[1] === 'Tab Two Clip' && names[0] !== 'Tab Two Clip', names.join(' / '));

  // clone + library
  const cl = await p.eval(`(()=>{const e=window.__editor;const n=e.ext.cloneCurrent("Arm Drag clone");return {n,lib:e.io.clips.library.user.map(c=>c.name+":"+(c.markers||[]).length)}})()`);
  ok('clone', cl.n === 'Arm Drag clone' && cl.lib.length === 2, cl.lib.join(', '));

  // UI: markers tab screenshot + contact sheet
  await p.eval(`(()=>{document.querySelector('[data-tab="markers"]').click();window.__goto(120)})()`);
  await new Promise(r => setTimeout(r, 900));
  await p.screenshot(path.join(WORK, 'shot_markers_tab.png'));
  const data = await p.eval(`window.__editor.api.sheet({frames:[0,48,120,190],views:["profile","top","persp"],cellW:420,title:"Arm Drag on SK_Male"})`);
  fs.writeFileSync(path.join(WORK, 'sheet_test.png'), Buffer.from(data.split(',')[1], 'base64'));
  console.log([...p.console, ...p2.console].filter(l => !/FBXLoader/.test(l)).slice(0, 12).join('\n'));
  function p2Url() { return pathToFileURL(path.join(ANIM, 'MotionEditor.html')).href; }
} catch (e) { failed++; console.error('ERROR', e.message); } finally { await b.close(); }
if (failed) console.log(`${failed} check${failed === 1 ? '' : 's'} failed`);
process.exit(failed ? 1 : 0);
