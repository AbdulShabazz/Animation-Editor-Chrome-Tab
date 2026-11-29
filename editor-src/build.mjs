// Builds the Motion Editor (version 1.2) from editor-src/MotionEditor.base.html (the 1.0 bundle).
//
//   node editor-src/build.mjs            write MotionEditor.html and editor/core/*.js
//   node editor-src/build.mjs --single   also write MotionEditor.single.html (everything inlined)
//
// Output (all JavaScript lives in linked files; MotionEditor.html only holds the page shell):
//
//   MotionEditor.html                    GENERATED page shell with one <script src> per file
//   editor/runtime.js                    source: MotionEditor global, extension registry, start-up
//   editor/solver-ext.js                 source: MotionEditorSolverExt, the solver extension (FK,
//                                        IK/FK blend, extended control table). The same function
//                                        text runs on the UI thread and inside the Web Worker.
//   editor/core/solver.worker.js         GENERATED: the solver Web Worker (WORKER_PATCHES applied)
//   editor/core/motion-editor.core.js    GENERATED: the 1.0 bundle with PATCHES applied; it
//                                        publishes the INTERNALS below as MotionEditor.internals
//   editor/ext/*.js                      source: extensions, loaded in the order of EXTENSIONS
//   editor/boot.js                       source: starts the editor
//
// Edit editor/runtime.js, editor/solver-ext.js, editor/ext/*.js and editor/boot.js directly; a
// browser reload picks them up without a build. The two files in editor/core/ are generated:
// change them through the patch lists below and run the build again. Every patch must match
// exactly once (or `count` times); the build stops otherwise.
//
// The solver exists twice, minified separately: in the core bundle (UI thread) and in the
// worker source. A patch in PATCHES reaches only the UI copy and a patch in WORKER_PATCHES
// only the worker copy. Solver changes therefore live in editor/solver-ext.js, which both
// copies call with their own identifiers (UI: editor/ext/core-1.2.js; worker: the call
// appended by WORKER_PATCHES). NEEDS and WORKER_NEEDS guard those identifiers.
//
// The files are classic scripts, not ES modules, because browsers refuse ES modules and
// worker URLs on pages opened from the file system (double-click). The worker is therefore
// created from a Blob holding the source text of MotionEditorSolverExt followed by a call of
// the function MotionEditorSolverWorker.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const VERSION = '1.2';
const SINGLE = process.argv.includes('--single');

// Scripts loaded before the core bundle (paths relative to the Animations folder).
const PRELUDE = [
  'editor/runtime.js',
  'editor/solver-ext.js',
];

// Extensions, in load and start-up order.
const EXTENSIONS = [
  'editor/ext/ext-1.1.js',
  'editor/ext/core-1.2.js',
];

// Internals of the core bundle published to extensions as MotionEditor.internals. Each name
// is exposed through a getter (a live view); names listed in WRITABLE also get a setter.
const INTERNALS = ['T', 'Ue', 'Ze', '$e', 'at', 'I', 'Ie', 'Ut', 'zt', 'Sn', 'tn', 'on', 'xi', 'Gn', 'Lt', 'an', 'jn', 'By', 'zy',
  'Yn', 'Lm', 'Dt', 'Gt', 'Na', 'Qu', 'Pr', 'Fu', 'La', 'To', 'Eo', 'cc', 'Lo', 'Ou', 'yn', 'Xx', 'uo', '$n', 'am', 'om', 'nc',
  'Ji', 'Bx', 'ya', 'Jp', 'dn', 'Rn', 'ku', 'r_', 'Ao', 'pc', 'mc', 'ct', 'Tn',
  // 1.2: solver (bm, Jy and the helpers handed to MotionEditorSolverExt), history, bake, UI
  'bm', 'Jy', 'UM', 'lc', 'ft', 'It', 'Ke', 'Ar', '$u', 'Ii', 'nf', 'a_', 'ef', 'uc', 'im', 'sm', 'fc', 'mm', 'dt', 'Fn', 'ms', 'Vn',
  'Lr', 'Kn', 'Ro', 'My', 'rn', 'Aa', 'bo', 'Hi', 'Zp',
  // 1.2: the write path of the store (value, live edit, keys) and the autosave, for the
  // extensions that redirect edits (tracks) or replace the history (history)
  'Cm', 'l_', 'Im', 'Pm', 'Nm', 'Dm', 'Co', 'gc', 'dc', 'Fm', 'Om', 'Am', 'Rm'];
// Functions and tables that extensions replace or wrap. An extension that keeps an alias of
// one of these must call it through MotionEditor.internals at call time (see ext-1.1.js).
const WRITABLE = ['Ao', 'bm', 'Jy', 'Lt', 'To', '$e', 'a_', 'La', 'im', 'sm', 'fc',
  'Cm', 'l_', 'Vn', 'Lr', 'Im', 'Pm', 'Fn', 'ms', 'Nm', 'Dm', 'Lm', 'jn', 'gc', 'dc', 'Fm', 'Om', 'pc', 'mc', 'ef', 'uc', 'Am', 'Rm'];

// Feature modules: editor-src/patches/*.mjs, applied in file-name order. Each module default-exports
// { extensions, internals, writable, patches, workerPatches, needs, workerNeeds } (all optional arrays,
// same formats as the lists in this file). Extensions are loaded after the ones above; core patches
// are applied after the patches in this file and before the start-up patch. A feature therefore
// lives in its own files (editor/ext/<feature>.js, editor-src/patches/<nn>-<feature>.mjs,
// tools/tests/checks_<feature>.mjs) and does not edit the shared lists.
const MODULE_DIR = path.join(here, 'patches');
const MODULES = [];
if (fs.existsSync(MODULE_DIR)) {
  for (const f of fs.readdirSync(MODULE_DIR).filter(f => f.endsWith('.mjs')).sort()) {
    const m = (await import(pathToFileURL(path.join(MODULE_DIR, f)).href)).default || {};
    MODULES.push({ file: f, ...m });
    for (const e of m.extensions || []) EXTENSIONS.push(e);
    for (const n of m.internals || []) if (!INTERNALS.includes(n)) INTERNALS.push(n);
    for (const n of m.writable || []) if (!WRITABLE.includes(n)) WRITABLE.push(n);
  }
}
const MODULE_PATCHES = MODULES.flatMap(m => (m.patches || []).map(([l, ...r]) => [`${m.file}: ${l}`, ...r]));
const MODULE_WORKER_PATCHES = MODULES.flatMap(m => (m.workerPatches || []).map(([l, ...r]) => [`${m.file}: ${l}`, ...r]));

const baseHtml = fs.readFileSync(path.join(here, 'MotionEditor.base.html'), 'utf8');

// ---- split the base page: shell / bundle --------------------------------------------------
const OPEN = '<script>', CLOSE = '</script>';
const sOpen = baseHtml.indexOf(OPEN), sClose = baseHtml.lastIndexOf(CLOSE);
if (sOpen < 0 || sClose < sOpen || baseHtml.indexOf(OPEN, sOpen + 1) >= 0) { console.error('base page: expected exactly one inline <script>'); process.exit(1); }
const shellHead = baseHtml.slice(0, sOpen), shellTail = baseHtml.slice(sClose + CLOSE.length);
const base = baseHtml.slice(sOpen + OPEN.length, sClose);

// ---- the worker source: a single-quoted string literal `var c_='...'` in the bundle -----------
const W_START = "var c_='";
const wAt = base.indexOf(W_START);
if (wAt < 0 || base.indexOf(W_START, wAt + 1) >= 0) { console.error('worker source literal: expected exactly one match'); process.exit(1); }
let wEnd = wAt + W_START.length;
for (; wEnd < base.length; wEnd++) { if (base[wEnd] === '\\') { wEnd++; continue; } if (base[wEnd] === "'") break; }
const workerLiteral = base.slice(wAt + W_START.length - 1, wEnd + 1);
let worker = new Function('return ' + workerLiteral)();   // the bundle's own string literal, decoded

const PY_MARKERS = `def add_markers(seq, meta):
    """Markers become sync markers on a "Markers" track (branch boundaries are prefixed
    with Branch_); every phase becomes a float curve that is 1 while the phase plays."""
    lib = unreal.AnimationLibrary
    track = "Markers"
    length = seq.get_play_length()
    clean = lambda s: "".join(ch if ch.isalnum() else "_" for ch in s).strip("_") or "Marker"
    try:
        if track not in [str(n) for n in lib.get_animation_notify_track_names(seq)]:
            lib.add_animation_notify_track(seq, track)
        for m in meta.get("markers", []):
            name = clean(m["name"])
            if m.get("kind") == "branch":
                name = "Branch_" + name
            lib.add_animation_sync_marker(seq, name, min(length, m["time"]), track)
    except Exception as exc:  # noqa: BLE001
        unreal.log_warning("Motion Editor: markers failed: {}".format(exc))
    phases = meta.get("phases", [])
    if len(phases) < 2:
        return
    eps = 1.0 / float(meta["fps"])
    for ph in phases:
        curve = "Phase_{}".format(clean(ph["name"]))
        try:
            if not lib.does_curve_exist(seq, curve, unreal.RawCurveTrackTypes.RCT_FLOAT):
                lib.add_curve(seq, curve, unreal.RawCurveTrackTypes.RCT_FLOAT, False)
            t0, t1 = min(length, ph["startTime"]), min(length, ph["endTime"])
            lib.add_float_curve_keys(seq, curve, [max(0.0, t0 - eps), t0, t1, min(length, t1 + eps)], [0.0, 1.0, 1.0, 0.0])
        except Exception as exc:  # noqa: BLE001
            unreal.log_warning("Motion Editor: phase curve '{}' failed: {}".format(curve, exc))


`;

// [label, find, replace]
const PATCHES = [
  ['per-tab autosave: read',
    `let e=JSON.parse(localStorage.getItem(r_)||"null");`,
    `let e=JSON.parse(sessionStorage.getItem(r_)||localStorage.getItem(r_)||"null");`],
  ['per-tab autosave: write',
    `try{localStorage.setItem(r_,JSON.stringify(T.project)),T.saved=!0}catch{T.saved=!1}`,
    `try{let e=JSON.stringify(T.project);try{sessionStorage.setItem(r_,e)}catch{}localStorage.setItem(r_,e),T.saved=!0}catch{T.saved=!1}`],
  ['per-tab autosave: unload',
    `localStorage.setItem("motion-editor.project.v1",JSON.stringify(T.project))`,
    `sessionStorage.setItem(r_,JSON.stringify(T.project))`],
  ['markers: sanitise project',
    `r.contacts=r.contacts||[];for(let e of r.chars)`,
    `r.contacts=r.contacts||[];r.markers=EXT.cleanMarkers(r);for(let e of r.chars)`],
  ['clipboard: copy to all tabs',
    'at(`${Ao.length} key values copied`)',
    'EXT.putKeys(Ao),at(`${Ao.length} key values copied (all tabs)`)'],
  ['clipboard: paste from any tab',
    `function mc(r=!1){if(!Ao||!Ao.length)return;`,
    `function mc(r=!1){Ao=EXT.takeKeys(Ao);if(!Ao||!Ao.length)return;`],
  ['markers: saved in library clips',
    `indexContacts:!0}}`,
    `indexContacts:!0,markers:Gx(e.markers||[])}}`],
  ['markers: restored by Quick Load',
    `n.contacts=t.contacts,n.length=t.length,`,
    `n.contacts=t.contacts,n.markers=t.markers,n.length=t.length,`],
  ['markers: retimed with the clip',
    `return{chars:n,contacts:s,length:Math.max(1,Math.round(r.length*t))}`,
    `return{chars:n,contacts:s,markers:(r.markers||[]).map(o=>({...o,id:Na("m"),f:Math.round(o.f*t)})),length:Math.max(1,Math.round(r.length*t))}`],
  ['markers: shifted by Insert',
    `for(let s of e.contacts)s.start+=n,s.end+=n,t.contacts.push(s);`,
    `for(let s of t.markers||[])s.f>=n&&(s.f+=i+1);for(let s of e.markers||[])s.f+=n,(t.markers=t.markers||[]).push(s);for(let s of e.contacts)s.start+=n,s.end+=n,t.contacts.push(s);`],
  ['markers: read from project files imported as clips',
    `contacts:o.contacts||[]}];`,
    `contacts:o.contacts||[],markers:o.markers||[]}];`],
  ['markers: rescaled with the frame rate',
    `T.project.length=Math.round(T.project.length*v)}`,
    `for(let y of T.project.markers||[])y.f=Math.round(y.f*v);T.project.length=Math.round(T.project.length*v)}`],
  ['markers: written to motion_metadata.json',
    `validation:r?Ou(r.issues,r.step).map(l=>({character:e.chars[l.ci]?e.chars[l.ci].id:null,type:l.type,startFrame:l.start,endFrame:l.end,message:l.msg})):[]}`,
    `validation:r?Ou(r.issues,r.step).map(l=>({character:e.chars[l.ci]?e.chars[l.ci].id:null,type:l.type,startFrame:l.start,endFrame:l.end,message:l.msg})):[],markers:EXT.metaMarkers(r),phases:EXT.metaPhases(r)}`],
  ['Markers tab: tab list',
    `["rig","Rig"],["bake","Bake & Export"]]`,
    `["rig","Rig"],["bake","Bake & Export"],["markers","Markers & Notifies"]]`],
  ['Tabs: shortcuts 1 to 9 (tabs 8 and above are added by EXT12.addTab)',
    `/^[1-6]$/.test(s)&&ku(My[+s-1][0])`,
    `/^[1-9]$/.test(s)&&My[+s-1]&&ku(My[+s-1][0])`],
  ['Markers tab: panel',
    `o.append(f,d,p,x);`,
    `o.append(f,d,p,x,I("div.rpanel.p-markers"));`],
  ['Markers tab: styles',
    `body[data-tab="contacts"] .p-contacts, body[data-tab="rig"] .p-rig, body[data-tab="bake"] .p-bake { display: flex; }`,
    `body[data-tab="contacts"] .p-contacts, body[data-tab="rig"] .p-rig, body[data-tab="bake"] .p-bake, body[data-tab="markers"] .p-markers { display: flex; }
.p-markers .contact-head .select { width: 124px; flex: none; } .p-markers .contact-head .dot { width: 10px; height: 10px; border-radius: 2px; flex: none; }
.p-markers .contact.sel { border-color: var(--accent2); }`],
  ['Unreal import script: marker function',
    `def main():\n    meta_path`,
    PY_MARKERS + `def main():\n    meta_path`],
  ['Unreal import script: marker call',
    `add_contacts(seq, mine, fps)`,
    `add_contacts(seq, mine, fps)\n        add_markers(seq, meta)`],
  ['FBX creator string',
    `Creator: "Motion Editor 1.0"`,
    `Creator: "Motion Editor 1.2"`],

  // ---- 1.2 foundation: calls into editor/ext/core-1.2.js (global EXT12) ------------------------
  ['1.2 data: sanitise tracks, notifies, drivers and FK channels',
    `r.markers=EXT.cleanMarkers(r);for(let e of r.chars)`,
    `r.markers=EXT.cleanMarkers(r);EXT12.sanitize(r);for(let e of r.chars)`],
  ['1.2 data: new projects are version 2',
    `app:"MotionEditor",version:1,name:"Untitled"`,
    `app:"MotionEditor",version:2,name:"Untitled"`],
  ['1.2 data: saved in library clips',
    `indexContacts:!0,markers:Gx(e.markers||[])}}`,
    `indexContacts:!0,markers:Gx(e.markers||[]),...EXT12.clipExtras(e)}}`],
  ['1.2 data: retimed and rescaled with the clip',
    `length:Math.max(1,Math.round(r.length*t))}}function uo(`,
    `length:Math.max(1,Math.round(r.length*t)),...EXT12.convertExtras(r,t,n)}}function uo(`],
  ['1.2 data: replaced by Quick Load and Open Copy',
    `n.contacts=t.contacts,n.markers=t.markers,n.length=t.length,`,
    `n.contacts=t.contacts,n.markers=t.markers,EXT12.applyExtras(n,t),n.length=t.length,`],
  ['1.2 data: Quick Load drops the FK defaults of the previous clip',
    `o&&(i.channels=o.channels,Object.assign(i.base,o.base),`,
    `o&&(i.channels=o.channels,EXT12.dropExtBase(i.base),Object.assign(i.base,o.base),`],
  ['1.2 data: Insert carries FK channels (values before the insert point)',
    `let l={};for(let c of Gn)l[c.id]=Yn(an(s,c.id,Math.max(0,n-1)));`,
    `let ext12c=EXT12.insertControls(s,a),l={};for(let c of ext12c)l[c.id]=Yn(an(s,c.id,Math.max(0,n-1)));`],
  ['1.2 data: Insert carries FK channels (keys of the inserted clip)',
    `for(let c of Gn){if(c.group==="follow")continue;let h=a.channels[c.id],u=!!s.channels[c.id];`,
    `for(let c of ext12c){if(c.group==="follow")continue;let h=a.channels[c.id],u=!!s.channels[c.id];`],
  ['1.2 data: shifted by Insert',
    `for(let s of e.contacts)s.start+=n,s.end+=n,t.contacts.push(s);`,
    `EXT12.insertExtras(t,e,n,i);for(let s of e.contacts)s.start+=n,s.end+=n,t.contacts.push(s);`],
  ['1.2 data: read from project files imported as clips',
    `contacts:o.contacts||[],markers:o.markers||[]}];`,
    `contacts:o.contacts||[],markers:o.markers||[],...EXT12.fileExtras(o)}];`],
  ['1.2 data: rescaled with the frame rate',
    `T.project.length=Math.round(T.project.length*v)}T.project.fps=+_`,
    `EXT12.scaleTime(T.project,v);T.project.length=Math.round(T.project.length*v)}T.project.fps=+_`],
  ['1.2 data: rescaled with a character of another size',
    `for(let d in l.channels)for(let p of l.channels[d].keys)p.v=f(d,p.v)}`,
    `for(let d in l.channels)for(let p of l.channels[d].keys)p.v=f(d,p.v);EXT12.rescaleChar(l,u)}`],
  ['1.2 tabs: selecting a contact on the timeline does not leave tabs that show contacts',
    `T.tab!=="pose"&&ku("contacts")`,
    `T.tab!=="pose"&&!EXT12.keepsTab(T.tab)&&ku("contacts")`],
  ['1.2 inspector: sections of extensions (FK bones)',
    `h.push(kC(a),BC(a),HC(a))`,
    `h.push(...EXT12.inspectorSections(a),kC(a),BC(a),HC(a))`],
  ['1.2 timeline: row bodies are clipped below the ruler (start)',
    'let h=new Set(T.selKeys.map(f=>`${f.ci}|${f.g}|${f.f}`));if(this.rows.forEach(',
    'let h=new Set(T.selKeys.map(f=>`${f.ci}|${f.g}|${f.f}`));if(e.save(),e.beginPath(),e.rect(Rn,dn,t-Rn,n-dn),e.clip(),this.rows.forEach('],
  ['1.2 timeline: row bodies are clipped below the ruler (end)',
    `e.globalAlpha=1}}}),this.box){`,
    `e.globalAlpha=1}}}),e.restore(),this.box){`],
  // The base handler defines no Alt shortcut, so an Alt-modified key is left alone: Alt+digit and
  // Alt+arrow do nothing, and Alt+V / Alt+Shift+V stay with the extensions that define them. It uses
  // the typing-target rule of EXT12 (text fields, editable text, windows marked data-own-keys).
  ['1.2 keyboard: shortcuts ignore editable text and Alt-modified keys',
    `if(n==="INPUT"||n==="TEXTAREA"||n==="SELECT")return;let i=e.ctrlKey||e.metaKey,s=e.key;`,
    `if(n==="INPUT"||n==="TEXTAREA"||n==="SELECT"||t&&t.isContentEditable||window.EXT12&&EXT12.isTypingTarget(e)||e.altKey)return;let i=e.ctrlKey||e.metaKey,s=e.key;`],
  // The timeline canvas bound Ctrl+C / Ctrl+V as well, and the key then bubbled to the window handler,
  // so one press copied or pasted twice. The window handler alone acts now; the canvas only keeps the
  // browser's default action away.
  ['1.2 keyboard: Ctrl+C / Ctrl+V on the focused timeline act once',
    `e.addEventListener("keydown",s=>{(s.ctrlKey||s.metaKey)&&s.key==="c"&&(pc(),s.preventDefault()),(s.ctrlKey||s.metaKey)&&s.key==="v"&&(mc(s.shiftKey),s.preventDefault())})`,
    `e.addEventListener("keydown",s=>{(s.ctrlKey||s.metaKey)&&!s.altKey&&(s.key==="c"||s.key==="v")&&s.preventDefault()})`],
  // putKeys returns whether the shared clipboard took the copy; the message says where it went.
  ['1.2 clipboard: the copy message names where the keys went',
    'EXT.putKeys(Ao),at(`${Ao.length} key values copied (all tabs)`)',
    'at(`${Ao.length} key values copied ${EXT.putKeys(Ao)?"(all tabs)":"(this tab only)"}`)'],

  ...MODULE_PATCHES,

  ['expose internals and defer start-up to editor/boot.js',
    `mI().catch(`,
    `MotionEditor.__bindCore({${INTERNALS.map(n => `get ${n}(){return ${n}}` + (WRITABLE.includes(n) ? `,set ${n}(v){${n}=v}` : '')).join(',')}});\nMotionEditor.__startCore=()=>mI().then(()=>MotionEditor.__initExtensions()).catch(`],
  ['worker created from editor/solver-ext.js and editor/core/solver.worker.js',
    base.slice(wAt, wEnd + 1),
    `var c_=MotionEditorSolverExt.toString()+";("+MotionEditorSolverWorker.toString()+")();"`],
];

// [label, find, replace(, count)] applied to the worker source (the solver that runs in the Web Worker).
// The worker has its own minified identifiers: xt = per-character solve (UI: bm), Nt = trunk state (Jy),
// Ut = channel evaluation (UM), oo = weight of a contact on a frame (lc),
// S / ht / E = quaternion multiply / conjugate / rotate a vector (ft / Tn / ct),
// P / R = vector add / subtract (It / Ke), it = Euler degrees to quaternion (Ar), lt = slerp ($u),
// Ot = control table (Lt).
const WORKER_PATCHES = [
  ['1.2 solver extension: FK, IK/FK blend and extended control table',
    `(self.onmessage=t=>fo(t.data,(o,e)=>self.postMessage(o,e||[])));`,
    `(self.onmessage=t=>fo(t.data,(o,e)=>self.postMessage(o,e||[])));MotionEditorSolverExt({bm:xt,setBm:t=>{xt=t},Jy:Nt,setJy:t=>{Nt=t},ev:Ut,weight:oo,mul:S,inv:ht,rot:E,add:P,sub:R,euler:it,slerp:lt,table:Ot,setTable:t=>{Ot=t}});`],
  ...MODULE_WORKER_PATCHES,
];

// identifiers of the base bundle that the patches and INTERNALS rely on
const NEEDS = ['function Lm(', 'function Fu(', 'function Pr(', 'function ku(', 'function Xx(', 'function uo(', 'function Gt(', 'function La(',
  'function Qu(', 'function To(', 'function Eo(', 'function cc(', 'function Lo(', 'async function Ji(', 'async function Bx(', 'function Ou(',
  'var am=', 'async function om(', 'function nc(', 'function jn(', 'function an(', 'By=r=>', 'function zy(', 'var Yn=', 'Na=(r=', 'var ya={',
  'var Ao=null', 'function pc(', 'function mc(', 'Jp=class', 'Rn=208,dn=24', 'r_="motion-editor.project.v1"', 'yn={', '$n={', 'function zt(', 'function Sn(', 'function tn(',
  'function mI(',
  // 1.2: the UI-thread solver functions and helpers that editor/ext/core-1.2.js hands to MotionEditorSolverExt
  'function bm(r,e,t,n,i){', 'function Jy(r,e,t){', 'function UM(r,e,t,n){', 'function lc(r,e){if(e<r.start-(r.blendIn||0)', 'ft=(r,e)=>[r[3]*e[0]+r[0]*e[3]+r[1]*e[2]-r[2]*e[1]',
  'Tn=r=>[-r[0],-r[1],-r[2],r[3]]', 'ct=(r,e)=>{let t=e[0],n=e[1],i=e[2],s=r[0]', 'It=(r,e)=>[r[0]+e[0],r[1]+e[1],r[2]+e[2]]',
  'Ke=(r,e)=>[r[0]-e[0],r[1]-e[1],r[2]-e[2]]', 'Ar=r=>ft(ft(bi(r[1]*Ct),Xu(r[0]*Ct)),ym(r[2]*Ct))',
  '$u=(r,e,t)=>{let n=r[0]*e[0]+r[1]*e[1]+r[2]*e[2]+r[3]*e[3]', 'Ii=r=>{', 'var nf=class', 'setProject(e,t){this.rev++', 'request(e,t={}){',
  // 1.2: history, bake freshness, Key pose, tabs, inspector rows, timeline metrics
  'function $e(r="project"){', 'function a_(r){', 'function La(r,{resetHistory:e=!0}={}){', 'async function im(r){', 'var sm=()=>',
  'function fc(r=T.sel.ci){', 'function mm(r,e,t){', 'var My=[[', 'function rn(r,e,t={}){', 'Hi=21,Zp=10'];

// identifiers of the worker source that the WORKER_PATCHES rely on
const WORKER_NEEDS = ['function xt(t,o,e,c,n){let r=t.chars[o]', 'function Nt(t,o,e){let{c,rig:n}=t', 'function Ut(t,o,e,c){let n=t&&t.keys',
  'function oo(t,o){if(o<t.start-(t.blendIn||0)',
  'S=(t,o)=>[t[3]*o[0]+t[0]*o[3]+t[1]*o[2]-t[2]*o[1]', 'ht=t=>[-t[0],-t[1],-t[2],t[3]]', 'E=(t,o)=>{let e=o[0],c=o[1],n=o[2],r=t[0]',
  'P=(t,o)=>[t[0]+o[0],t[1]+o[1],t[2]+o[2]]', 'R=(t,o)=>[t[0]-o[0],t[1]-o[1],t[2]-o[2]]', 'it=t=>S(S(rt(t[1]*H),dt(t[0]*H)),ut(t[2]*H))',
  'lt=(t,o,e)=>{let c=t[0]*o[0]+t[1]*o[1]+t[2]*o[2]+t[3]*o[3]', 'Ot=Object.fromEntries(Zt.map(t=>[t.id,t]))',
  'f=Nt(r,e,d)', 's[f]=xt(t,f,o,null,e)'];

let failed = false;
const esc = n => n.replace(/\$/g, '\\$');
for (const m of MODULES) { NEEDS.push(...(m.needs || [])); WORKER_NEEDS.push(...(m.workerNeeds || [])); }
for (const n of NEEDS) if (!base.includes(n)) { console.error('missing identifier in base bundle:', n); failed = true; }
for (const n of WORKER_NEEDS) if (worker.split(n).length !== 2) { console.error('worker source: expected exactly one match of', n); failed = true; }
for (const n of WRITABLE) if (!INTERNALS.includes(n)) { console.error('WRITABLE: not listed in INTERNALS:', n); failed = true; }
for (const n of INTERNALS) {
  const decl = new RegExp(`(?:function |class |var |let |const |[,;{}\\s])${esc(n)}\\s*=|function ${esc(n)}\\(|class ${esc(n)}\\b`);
  if (!decl.test(base.slice(0, wAt) + base.slice(wEnd))) { console.error('INTERNALS: no declaration of', n, 'in the base bundle'); failed = true; }
}
function applyAll(src, list, what) {
  for (const [label, find, replace, count = 1] of list) {
    const n = src.split(find).length - 1;
    if (n !== count) { console.error(`${what} patch "${label}": expected ${count} match${count === 1 ? '' : 'es'}, found ${n}`); failed = true; continue; }
    src = src.split(find).join(replace);                     // literal replace: "$" in replacements is not special
  }
  return src;
}
let core = applyAll(base, PATCHES, 'core');
worker = applyAll(worker, WORKER_PATCHES, 'worker');
for (const f of [...PRELUDE, ...EXTENSIONS, 'editor/boot.js']) if (!fs.existsSync(path.join(root, f))) { console.error('missing file', f); failed = true; }
if (!failed && !/^function MotionEditorSolverExt\(H\) \{/m.test(fs.readFileSync(path.join(root, 'editor/solver-ext.js'), 'utf8'))) {
  console.error('editor/solver-ext.js must define the global function MotionEditorSolverExt(H)'); failed = true;
}
if (failed) process.exit(1);

// ---- write -----------------------------------------------------------------------------------
const GEN = src => `/* GENERATED by editor-src/build.mjs from editor-src/MotionEditor.base.html. Do not edit:\n   change the patch lists in build.mjs and run "node editor-src/build.mjs". ${src} */\n`;
const coreJs = GEN('Motion Editor core: the 1.0 bundle (three.js, UI, UI-thread solver, exporters) with the patches of versions 1.1 and 1.2.') + core.replace(/^\s+/, '') + '\n';
const workerJs = GEN('Solver Web Worker. The core hands the source text of this function, preceded by MotionEditorSolverExt, to a Blob worker.') +
  'function MotionEditorSolverWorker() {\n' + worker + '\n}\n';
fs.mkdirSync(path.join(root, 'editor', 'core'), { recursive: true });
fs.writeFileSync(path.join(root, 'editor', 'core', 'motion-editor.core.js'), coreJs);
fs.writeFileSync(path.join(root, 'editor', 'core', 'solver.worker.js'), workerJs);

const SCRIPTS = [...PRELUDE, 'editor/core/solver.worker.js', 'editor/core/motion-editor.core.js', ...EXTENSIONS, 'editor/boot.js'];
const head = shellHead.replace('<title>Motion Editor</title>', `<title>Motion Editor ${VERSION}</title>`);
const html = head + SCRIPTS.map(s => `<script src="${s}"></script>`).join('\n') + shellTail;
fs.writeFileSync(path.join(root, 'MotionEditor.html'), html);
console.log(`MotionEditor.html written: ${html.length} bytes, ${SCRIPTS.length} linked scripts; core ${coreJs.length} bytes (${PATCHES.length} patches), worker ${workerJs.length} bytes (${WORKER_PATCHES.length} patches)`);

if (SINGLE) {
  const inline = f => {
    const src = f === 'editor/core/motion-editor.core.js' ? coreJs : f === 'editor/core/solver.worker.js' ? workerJs : fs.readFileSync(path.join(root, f), 'utf8');
    return `<script>/* ${f} */\n${src.replace(/<\/script/gi, '<\\/script')}</script>`;
  };
  const one = head + SCRIPTS.map(inline).join('\n') + shellTail;
  fs.writeFileSync(path.join(root, 'MotionEditor.single.html'), one);
  console.log(`MotionEditor.single.html written: ${one.length} bytes (all scripts inlined)`);
}
