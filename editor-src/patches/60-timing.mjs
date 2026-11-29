// Feature module "timing" for editor-src/build.mjs: the frame rate, the number of frames and the
// duration of the clip (editor/ext/timing.js).
//
// The extension does most of its work through MotionEditor.internals ($e commit, nc metadata, the
// Bake & Export panel through its DOM). String patches are used only where no function boundary exists:
//
//   - the timeline bar is built inside one function of the core (lM). Its frame-rate select (whose change
//     handler asked confirm() and kept the new rate even when the rescale was declined) and its Length
//     field are replaced by the Timing control of the extension (EXT12.timing.control());
//   - the FBX writer (_y) computes its key times inline; they come from EXT12.timing.ktime, which rounds
//     the exact value b * 46186158000 / fps (the floating-point quotient was one tick off for some rates);
//   - the Unreal import script that the editor bundles (unreal_import_animations.py) is a template string
//     of the core. It receives the sample-rate function of tools/unreal_import_wrestling.py (the text
//     between the two "Motion Editor timing" marker lines, so both scripts run the same code) and the
//     call that uses it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// ---- the shared Python block ------------------------------------------------------------------
const TOOL = 'tools/unreal_import_wrestling.py';
const BEGIN = '# ---- Motion Editor timing: begin', END = '# ---- Motion Editor timing: end';
const tool = fs.readFileSync(path.join(root, TOOL), 'utf8').replace(/\r\n/g, '\n');
const a = tool.indexOf(BEGIN), b = tool.indexOf(END);
if (a < 0 || b < a) throw new Error(`${TOOL}: the marker lines "${BEGIN}" / "${END}" were not found`);
const SHARED_NOTE = '# Shared block: editor-src/patches/60-timing.mjs copies the lines between the two markers into the\n# import script that the editor bundles (unreal_import_animations.py). Edit it here only, and keep\n# it free of backslashes and backticks. It needs the module unreal.\n';
const block = tool.slice(a, tool.indexOf('\n', b) + 1);
if (!block.includes(SHARED_NOTE)) throw new Error(`${TOOL}: the comment of the shared timing block changed; update ${path.basename(fileURLToPath(import.meta.url))}`);
const PY_TIMING = block.replace(SHARED_NOTE, '# Generated from tools/unreal_import_wrestling.py of the Motion Editor repository (the same code runs there).\n');
for (const bad of ['\\', '`', '${']) if (PY_TIMING.includes(bad)) throw new Error(`${TOOL}: the shared timing block must not contain ${JSON.stringify(bad)}`);

// The frame-rate select of the timeline bar as the earlier patches leave it (build.mjs: "markers: rescaled
// with the frame rate" and "1.2 data: rescaled with the frame rate").
const FPS_SELECT = 's=tn([24,30,48,60,120].map(_=>[_,`${_} fps`]),T.project.fps,_=>{let v=+_/T.project.fps;if(v!==1&&confirm(`Rescale all key times from ${T.project.fps} to ${_} fps so that the motion keeps its duration?`)){for(let y of T.project.chars)for(let b in y.channels)for(let M of y.channels[b].keys)M.f=Math.round(M.f*v);for(let y of T.project.contacts)y.start=Math.round(y.start*v),y.end=Math.round(y.end*v),y.blendIn=Math.round((y.blendIn||0)*v),y.blendOut=Math.round((y.blendOut||0)*v);for(let y of T.project.markers||[])y.f=Math.round(y.f*v);EXT12.scaleTime(T.project,v);T.project.length=Math.round(T.project.length*v)}T.project.fps=+_,$e("settings")})';

export default {
  extensions: ['editor/ext/timing.js'],
  // $n: export options (sampling step); nc: metadata (wrapped); Gt: playhead.
  internals: ['T', '$e', 'at', 'I', 'Ue', 'Ze', 'Gt', '$n', 'nc'],
  writable: ['nc'],

  patches: [
    // Without the extension the bar shows an empty placeholder instead of breaking the start-up.
    ['timing: the Timing control replaces the frame-rate select of the timeline bar',
      FPS_SELECT,
      's=window.EXT12&&EXT12.timing?EXT12.timing.control():Object.assign(I("span"),{set(){}})'],
    ['timing: the Length field of the timeline bar is part of the Timing control',
      'd=Sn({value:T.project.length,min:1,max:1e5,step:1,width:66,onCommit:_=>{T.project.length=_,T.frame>_&&Gt(_),$e("settings")}}),',
      ''],
    ['timing: the Length label and field leave the timeline bar',
      'p,I("span.lbl",null,"Length"),d),m)',
      'p),m)'],
    ['timing: the timeline bar refreshes the Timing control',
      's.set(T.project.fps),d.set(T.project.length)}',
      's.set(T.project.fps)}'],

    ['FBX: key times rounded from the exact value',
      'f.push(Math.round(b/t*46186158e3))',
      'f.push(window.EXT12&&EXT12.timing?EXT12.timing.ktime(b,t):Math.round(b/t*46186158e3))'],
    ['FBX: the stop time rounded from the exact value',
      'u=Math.round((n-1)/t*46186158e3)',
      'u=window.EXT12&&EXT12.timing?EXT12.timing.ktime(n-1,t):Math.round((n-1)/t*46186158e3)'],

    ['Unreal import script: sample-rate function',
      '\n\ndef import_animation(fbx_path, skeleton):',
      '\n\n' + PY_TIMING + '\n\ndef import_animation(fbx_path, skeleton, fps=None):'],
    ['Unreal import script: the import samples at the exported frame rate',
      '    data = ui.anim_sequence_import_data\n',
      '    data = ui.anim_sequence_import_data\n    me_sample_rate(data, fps)\n'],
    ['Unreal import script: the exported frame rate is handed to the import',
      'import_animation(fbx, skeleton)',
      'import_animation(fbx, skeleton, meta["fps"])'],
  ],

  needs: ['function lM(r){', 'span.framelbl', 'function _y(r){let{name:e,fps:t,count:n,bones:i}=r', 'function nc(r){let e=T.project',
    'function SM(r,e){', 'I("label",null,"Sampling")', '$n={'],
};
