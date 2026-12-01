// Feature module "notifies + FBX round trip" (DESIGN-1.2.md sections 6 and 6b) for editor-src/build.mjs.
//
//   editor/ext/notifies.js        Unreal Anim Notifies: timeline rows, panel section, clipboard, sidecar export
//   editor/ext/fbx-roundtrip.js   translation curves for every translated bone, the MotionEditor-Project
//                                 comment block of the FBX, restore and residual fit on re-import
//
// Most of the feature wraps core functions through MotionEditor.internals (the names in `writable`).
// String patches are used only where no function boundary exists:
//   - the GLB writer creates its AnimationClip inside `om`; one statement hands the clip to the
//     notifies extension, which sets animations[0].extras;
//   - the Unreal import script that the editor bundles (unreal_import_animations.py) is a template
//     string of the core. It receives the notify functions of tools/unreal_import_wrestling.py (the text
//     between the two "Motion Editor notifies" marker lines, so both scripts run the same code) and
//     the calls that use them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// ---- the shared Python block ------------------------------------------------------------------
const TOOL = 'tools/unreal_import_wrestling.py';
const BEGIN = '# ---- Motion Editor notifies: begin', END = '# ---- Motion Editor notifies: end';
const tool = fs.readFileSync(path.join(root, TOOL), 'utf8').replace(/\r\n/g, '\n');
const a = tool.indexOf(BEGIN), b = tool.indexOf(END);
if (a < 0 || b < a) throw new Error(`${TOOL}: the marker lines "${BEGIN}" / "${END}" were not found`);
const PY_NOTIFIES = tool.slice(a, tool.indexOf('\n', b) + 1)
  .replace('# Shared block: editor-src/patches/50-notifies.mjs copies the lines between the two markers into the\n# import script that the editor bundles (unreal_import_animations.py). Edit it here only, and keep\n# it free of backslashes and backticks. It needs the modules json, os and unreal.\n',
    '# Generated from tools/unreal_import_wrestling.py of the Motion Editor repository (the same code runs there).\n');
// The block becomes part of a JavaScript template string of the core.
for (const bad of ['\\', '`', '${']) if (PY_NOTIFIES.includes(bad)) throw new Error(`${TOOL}: the shared notify block must not contain ${JSON.stringify(bad)}`);

const PY_DOC_OLD = `  2. enables root motion on the sequence,
  3. adds a "Contacts" notify track with a notify at every grip / pin start and release,
  4. adds one float curve per contact (1 while the contact is held, 0 otherwise), which your
     contact-distance and technique-detection Blueprints can read.
`;
const PY_DOC_NEW = `  2. sets root motion on the sequence as it was exported (rootMotion in the metadata),
  3. adds a "Contacts" notify track with a named notify at every grip / pin start and release
     (Contact_<name>_Start, Contact_<name>_End),
  4. adds one float curve per contact (1 while the contact is held, 0 otherwise), which your
     contact-distance and technique-detection Blueprints can read,
  5. adds the frame markers as sync markers on a "Markers" track and a float curve per phase,
  6. adds the Anim Notifies and Anim Notify States of the clip on notify tracks named ME_<track>.
     They are read from <clip>.notifies.json next to the metadata (or from the metadata itself).
     An instant notify is created with AnimationLibrary.add_animation_notify_event, a state with
     add_animation_notify_state_event. The class is the "class" path of the notify; without one
     a concrete engine class that carries the name is used (AnimNotify_PlayMontageNotify /
     AnimNotify_PlayMontageNotifyWindow, property notify_name). A custom class gets the name
     in notify_name too when it declares that property (a Blueprint variable NotifyName);
     a class without it shows its class name, which is warned once. A notify limited to one
     wrestler is added to the sequence of that wrestler only. Running the script again first
     removes the ME_ tracks of the previous run; notify tracks made by hand are left alone.
`;

export default {
  extensions: ['editor/ext/notifies.js', 'editor/ext/fbx-roundtrip.js'],

  // Gi / po: clip base name and file name of a wrestler; mo: bake when stale; Uu: export bundle; tc: helper scripts;
  // rm: local tracks of a bake; bM / _y: FBX data and text; om: GLB; lm: baked JSON; Vp: character view (setRig,
  // translate flags); nM / Yp: animation import (fit to the controls, file reader); kx: fresh character instance;
  // Il: AnimationMixer; Ux: world pose of a bone list; Nu / zp: model file reader and three.js FBXLoader (checks);
  // es: toggle switch; uo: Quick Load (wrapped so that a clip of one wrestler keeps the other wrestler's contacts);
  // uo and qx (Insert): a restored clip of one wrestler placed for the other wrestler is turned into its place.
  internals: ['Gi', 'po', 'mo', 'Uu', 'tc', 'rm', 'bM', '_y', 'lm', 'Vp', 'nM', 'Yp', 'kx', 'Il', 'Ux', 'Nu', 'zp', 'es', 'qx'],
  writable: ['nc', 'Uu', 'am', 'om', 'lm', 'nM', 'Yp', 'uo', 'qx'],

  patches: [
    // The toggle switch of the bundle kept its state in HTMLButtonElement.value, which the DOM turns
    // into the string "true" or "false": once off it could not be switched on again and it handed a
    // string to its callback (Embed editor data, Fit FK residuals, Root motion). It keeps a boolean.
    ['UI: the toggle switch keeps a boolean state',
      'function es(r,e,t=""){let n=I("button.toggle"+(r?".on":""),{title:t,onclick:()=>{n.set(!n.value),e(n.value)}},I("i"));return n.value=!!r,n.set=i=>{n.value=!!i,n.classList.toggle("on",!!i)},n}',
      'function es(r,e,t=""){let s=!!r,n=I("button.toggle"+(s?".on":""),{title:t,onclick:()=>{n.set(!s),e(s)}},I("i"));return Object.defineProperty(n,"value",{get:()=>s,set:i=>{s=!!i},configurable:!0}),n.set=i=>{s=!!i,n.classList.toggle("on",s)},n}'],
    // The FBX writer wrote a total object count one higher than the sum of its object types, and did not
    // count the Null models of its (unused) extraNodes hook. The checks validate these numbers.
    ['FBX: Definitions total is the sum of the object type counts',
      'Count: ${4+i.length*2+p.length+x.length}',
      'Count: ${3+i.length*2+(r.extraNodes||[]).length+p.length+x.length}'],
    ['FBX: Definitions count of Model includes the extra Null models',
      'ObjectType: "Model" {\n\t\tCount: ${i.length}\n',
      'ObjectType: "Model" {\n\t\tCount: ${i.length+(r.extraNodes||[]).length}\n'],

    ['GLB: notifies in animations[0].extras',
      `let l=new ki(Gi(),(s-1)/r.fps,a);`,
      `let l=new ki(Gi(),(s-1)/r.fps,a);EXT12.notifies&&EXT12.notifies.glbUserData(l,r,e);`],

    ['Unreal import script: description of the steps', PY_DOC_OLD, PY_DOC_NEW],
    ['Unreal import script: notify functions',
      `def add_contacts(seq, contacts, fps):`,
      PY_NOTIFIES + `\n\ndef add_contacts(seq, contacts, fps):`],
    ['Unreal import script: the Contacts track is cleared on a re-import',
      `        if track not in [str(n) for n in lib.get_animation_notify_track_names(seq)]:
            lib.add_animation_notify_track(seq, track)
    except Exception as exc:  # noqa: BLE001
        unreal.log_warning("Motion Editor: could not create the notify track: {}".format(exc))`,
      `        if track in [str(n) for n in lib.get_animation_notify_track_names(seq)]:
            if hasattr(lib, "remove_animation_notify_events_by_track"):
                lib.remove_animation_notify_events_by_track(seq, track)   # a re-import does not duplicate them
        else:
            lib.add_animation_notify_track(seq, track)
    except Exception as exc:  # noqa: BLE001
        unreal.log_warning("Motion Editor: could not create the notify track: {}".format(exc))`],
    ['Unreal import script: contact notifies use a concrete class (unreal.AnimNotify is abstract)',
      `            lib.add_animation_notify_event(seq, track, t0, unreal.AnimNotify)
            lib.add_animation_notify_event(seq, track, t1, unreal.AnimNotify)`,
      `            me_named_notify(seq, track, t0, "Contact_{}_Start".format(c["curveName"]))
            me_named_notify(seq, track, t1, "Contact_{}_End".format(c["curveName"]))`],
    ['Unreal import script: metadata is read as UTF-8',
      `with open(meta_path, "r") as fh:`,
      `with open(meta_path, "r", encoding="utf-8") as fh:`],
    ['Unreal import script: notifies of the clip (sidecar first, then metadata)',
      `    fps = meta["fps"]\n`,
      `    fps = meta["fps"]
    notifies = meta.get("notifies") or []
    if meta.get("notifiesFile") and os.path.exists(os.path.join(EXPORT_DIR, meta["notifiesFile"])):
        found = me_read_notifies(os.path.join(EXPORT_DIR, meta["notifiesFile"]))
        if found is not None:
            notifies = found
`],
    ['Unreal import script: notify call',
      `        add_markers(seq, meta)\n`,
      `        add_markers(seq, meta)\n        add_notifies(seq, notifies, ch["id"])\n`],
  ],

  needs: ['Gi=()=>vy(', 'async function mo(r){return sm()?T.baked:im(r)}', 'async function Uu(r,e={fbx:!0,glb:!0,json:!0})',
    'var tc={"unreal_import_animations.py":mM', 'function rm(r,e){let t=T.rigs[e].view', 'function bM(r,e){let t=T.rigs[e].view',
    'var am=(r,e)=>_y(bM(r,e))', 'function lm(r){let e={generator:"Motion Editor"', 'Vp=class{constructor(e){Object.assign(this,e)',
    'setRig(e){this.translate.fill(0)', 'applyPose(e,t,n){let i=this.bones', 'async function nM(r,e,t=4){', 'async function Yp(r,e,t){',
    'async function kx(r){', 'function Ux(r){', 'function uo(r,{asCopy:e=!1}={}){let t=qw(r),n=T.project;', 'function qx(r){let e=qw(r),t=T.project,', 'function es(r,e,t="")',
    '; FBX 7.4.0 project file\n; Created by Motion Editor (browser animation editor)\n; ----------------------------------------------------\n'],
};
