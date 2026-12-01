// Clip list of the Animations panel.
//
// 1. Every entry can be removed on its own with its × button:
//      saved clip                                     removed from the library (as before)
//      imported file, or a file of a connected folder  removed from the list; the file itself is not touched
//      built-in preset                                hidden in this browser (localStorage motion-editor.clips.hidden.v1);
//                                                     "Show N hidden presets" under the list brings them back
// 2. Imported files and the connected folder survive a reload (editor/ext/cliplist.js): the core calls the extension
//    after Import, after connecting a folder and after the × of an imported entry; the panel shows
//    Reconnect “<folder>” when the browser asks for access to the stored folder again.
// 3. A file of one wrestler (FBX, GLB, glTF) whose name ends on a wrestler (S_NEUTRAL_B.fbx) is read for that wrestler
//    by Import and by Quick Load, Open Copy and Insert of a folder file, whichever wrestler is selected
//    (MotionEditorClipList.wrestlerOf, the rule of the chain drawer). The panel read every file for the selected
//    wrestler, so S_NEUTRAL_B.fbx loaded with Wrestler A selected put B's animation, with B's placement, onto A.
export default {
  extensions: ['editor/ext/cliplist.js'],
  patches: [
    ['clip list: hidden presets are left out of the list',
      'var Wx=()=>[...yn.builtin,...yn.user,...yn.folder],',
      'var MEhp={key:"motion-editor.clips.hidden.v1",set:new Set((()=>{try{return JSON.parse(localStorage.getItem("motion-editor.clips.hidden.v1")||"[]")}catch{return[]}})()),save(){try{localStorage.setItem(this.key,JSON.stringify([...this.set]))}catch{}}},Wx=()=>[...yn.builtin.filter(c=>!MEhp.set.has(c.name)),...yn.user,...yn.folder],'],
    ['clip list: a remove button on every entry',
      String.raw`yn.user.includes(g)?I("button.clip-x",{title:"Remove from the library",onclick:y=>{y.stopPropagation(),i===g&&(i=null),$x(g)}},"\xD7"):null`,
      String.raw`I("button.clip-x",{title:g.builtin?"Hide this preset (Show hidden presets brings it back)":yn.user.includes(g)?"Remove from the library":"Remove from this list (the file itself is not deleted)",onclick:y=>{y.stopPropagation(),i===g&&(i=null),g.builtin?(MEhp.set.add(g.name),MEhp.save(),m()):yn.user.includes(g)?$x(g):(yn.folder=yn.folder.filter(c=>c!==g),m(),window.MotionEditorClipList&&MotionEditorClipList.save())}},"\xD7")`],
    // The two rows are arguments of Element.append, which writes the text "null" for null: without a row the
    // argument is an empty string.
    ['clip list: Show hidden presets, Reconnect the folder of the last session',
      'I("div.cliplist",null,Wx().map(p)),',
      'I("div.cliplist",null,Wx().map(p)),MEhp.set.size?I("div.btnrow",null,Ie(`Show ${MEhp.set.size} hidden preset${MEhp.set.size>1?"s":""}`,()=>{MEhp.set.clear(),MEhp.save(),m()},{cls:"mini grow",title:"Bring back the built-in presets hidden in this browser"})):"",'
        + 'window.MotionEditorClipList&&MotionEditorClipList.pending?I("div.btnrow",null,Ie(`Reconnect \\u201C${MotionEditorClipList.pending.name}\\u201D`,()=>MotionEditorClipList.reconnect(),{icon:"folder",cls:"grow",title:"Give access again to the folder connected before the reload and list its animation files"}),Ie("Forget",()=>MotionEditorClipList.forget(),{cls:"mini",title:"Stop offering this folder"})):"",'],
    ['clip list: imported files are kept for the next reload',
      'm()}async function d(){if(!window.showDirectoryPicker)',
      'm(),window.MotionEditorClipList&&MotionEditorClipList.save()}async function d(){if(!window.showDirectoryPicker)'],
    ['clip list: the connected folder is kept for the next reload',
      'T.bridgeDir=g,yn.folder=yn.folder.filter(_=>!_.lazy);',
      'T.bridgeDir=g,window.MotionEditorClipList&&MotionEditorClipList.keepFolder(g),yn.folder=yn.folder.filter(_=>!_.lazy);'],
    // The two readers of the panel: h (a folder file for Quick Load, Open Copy and Insert) and f (Import).
    ['clip list: a file named after a wrestler is read for that wrestler (Import; Quick Load, Open Copy, Insert of a folder file)',
      'Yp(_,T.sel.ci,o)',
      'Yp(_,window.MotionEditorClipList?MotionEditorClipList.wrestlerOf(_.name,T.sel.ci):T.sel.ci,o)', 2],
    ['clip list: the Import button says which wrestler a file is read for',
      'title:"Import animations (FBX, GLB or Motion Editor JSON) for the selected wrestler"',
      'title:"Import animations (FBX, GLB or Motion Editor JSON) for the selected wrestler; a file whose name ends on a wrestler (S_X_A.fbx, S_X_B.fbx) is read for that wrestler"'],
  ],
};
