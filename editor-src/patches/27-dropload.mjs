// Drag and drop of animation files anywhere on the editor (editor/ext/dropload.js).
//
// The extension reads dropped files through the Import path of the Animations panel, so a dropped file is read exactly
// as Import reads it (the wrestler of its name, the key step of the panel, the stored clip list) and is selected in the
// list. The panel keeps that path in its own closure (rM), so this module
//   1. lets the import function f take the files as an argument (the Import button still opens the file picker: its
//      click passes an event, not an array) and return what it read, one { file, clips } or { file, error } per file;
//      with `quiet` it leaves the messages about unreadable files to the caller;
//   2. publishes MotionEditor.animationsPanel = { importFiles(files, quiet), select(entry), keyEvery() } once, when the
//      panel is built.
// A dropped Motion Editor project file (as Save writes it) is opened as Open opens it, so
//   3. the Open handler of the top bar takes the file as an argument (its click still opens the file picker), resolves
//      to true when the project was opened, and is published as MotionEditor.openProject(file);
//   4. the entry the drop adds to the clip list for that project (entry.project holds the project) is tagged "project".
export default {
  extensions: ['editor/ext/dropload.js'],
  patches: [
    ['drop: the import of the Animations panel takes files and returns what it read',
      'async function f(){let g=await _o(".fbx,.glb,.gltf,.json",!0);for(let _ of g||[])try{let v=await Yp(_,window.MotionEditorClipList?MotionEditorClipList.wrestlerOf(_.name,T.sel.ci):T.sel.ci,o);yn.folder.push(...v),i=v[0]}catch(v){console.error(v),at(`${_.name}: ${v.message}`,"error")}m(),window.MotionEditorClipList&&MotionEditorClipList.save()}',
      'async function f(MEfiles,MEquiet){let g=Array.isArray(MEfiles)?MEfiles:await _o(".fbx,.glb,.gltf,.json",!0),MEread=[];for(let _ of g||[])try{let v=await Yp(_,window.MotionEditorClipList?MotionEditorClipList.wrestlerOf(_.name,T.sel.ci):T.sel.ci,o);yn.folder.push(...v),i=v[0],MEread.push({file:_,clips:v})}catch(v){console.error(v),MEquiet||at(`${_.name}: ${v.message}`,"error"),MEread.push({file:_,error:v})}m(),window.MotionEditorClipList&&MotionEditorClipList.save();return MEread}'
        + 'window.MotionEditor&&(MotionEditor.animationsPanel={importFiles:(g,_)=>f(g,_),select:g=>{i=g,n="animations",m()},keyEvery:()=>o});'],
    ['drop: Open takes a dropped project file',
      's=async()=>{let l=await _o(".json");if(l)try{',
      's=async MEfile=>{let l=MEfile instanceof Blob?MEfile:await _o(".json");if(l)try{'],
    ['drop: Open says whether the project was opened',
      String.raw`at(${'`'}Opened \u201C${'$'}{c.name}\u201D${'`'})}catch(c){at(${'`'}Could not open the file: ${'$'}{c.message}${'`'},"error")}}`,
      String.raw`at(${'`'}Opened \u201C${'$'}{c.name}\u201D${'`'});return!0}catch(c){return at(${'`'}Could not open the file: ${'$'}{c.message}${'`'},"error"),!1}return!1}`],
    ['drop: the top bar publishes Open',
      'r.append(I("div.brand",null,"Motion Editor")',
      'window.MotionEditor&&(MotionEditor.openProject=g=>s(g)),r.append(I("div.brand",null,"Motion Editor")'],
    ['drop: an entry made from a dropped project file is tagged "project"',
      'v=g.builtin?"preset":g.lazy?"folder":g.imported?"imported":yn.user.includes(g)?"saved":"file"',
      'v=g.builtin?"preset":g.lazy?"folder":g.project?"project":g.imported?"imported":yn.user.includes(g)?"saved":"file"'],
    ['drop: the Import button mentions drag and drop',
      'a file whose name ends on a wrestler (S_X_A.fbx, S_X_B.fbx) is read for that wrestler"',
      'a file whose name ends on a wrestler (S_X_A.fbx, S_X_B.fbx) is read for that wrestler. Files can also be dropped anywhere on the editor: they are imported and Quick Loaded, and a project file is opened"'],
  ],
};
