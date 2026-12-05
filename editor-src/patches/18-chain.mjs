// Feature module "chain" for editor-src/build.mjs: the chain drawer above the timeline, whose cards (copies of
// entries of the clip list) are previewed one after another in the viewport without touching the timeline
// (editor/ext/chain.js, global MotionEditorChain).
//
// The extension builds the drawer itself. The string patches hand it what it needs of the Animations panel, and
// give Quick Load a form that only builds the project:
//
//   - a row of the clip list: Ctrl+click (Cmd+click) appends a card instead of selecting the row, a
//     Ctrl+double-click does not Quick Load, a press can start a drag of the entry onto the drawer, the row carries
//     the classes of the chain and the numbers of its cards. These patch the row as editor-src/patches/16-cliplist.mjs
//     leaves it;
//   - the panel hands over its redraw, its "Import key every" value and the selection of a row, for Return to Quick
//     Load of a card (MotionEditorChain.panel returns "", which Element.append writes as no text);
//   - uo (Quick Load) takes the option { dry: true }: it writes the clip into T.project and returns it before the
//     part that belongs to the timeline (selection, playhead, undo step, autosave, message). The extension calls it
//     on a copy of the project, so a step of the chain is exactly what Quick Load makes.
//
// The cards are stored in the project (project.chain) and every change of them is one undo step. That needs no patch:
// the extension writes the cards into T.project and calls the commit of the core ($e), and it wraps the function that
// sets a project (La) to tidy the cards of a project that is loaded and to keep the cards of the drawer when an opened
// project brings none. Both are published by the foundation already (editor-src/build.mjs, INTERNALS and WRITABLE);
// they are listed below to keep the module complete on its own.
//
// Without the extension every patched place behaves as before.
export default {
  extensions: ['editor/ext/chain.js'],

  // To / Eo: solver state of a project and the pose on a frame; Mm / wm: size of a pose buffer and the pose
  // written into it (the format the viewport reads); Yp: reads an animation file (a file of a connected
  // folder); uo: Quick Load; an: value of a channel on a frame; Fu: stop the playback of the timeline; $e: commit (one
  // undo step); La: set the project (wrapped).
  internals: ['T', 'I', 'Ie', 'Ut', 'at', 'Ue', 'Ze', 'To', 'Eo', 'Mm', 'wm', 'Yp', 'uo', 'an', 'Fu', 'ya', '$e', 'La'],
  writable: ['La'],

  patches: [
    ['chain: Ctrl+click on a row of the clip list appends a card; a press can drag the entry onto the drawer',
      'return I("div.clip"+(g===i?".sel":""),{onclick:()=>{i=g,m()},ondblclick:()=>u(y=>uo(y))},',
      'return I("div.clip"+(g===i?".sel":"")+(window.MotionEditorChain?MotionEditorChain.rowClass(g):""),{onclick:y=>{window.MotionEditorChain&&MotionEditorChain.rowClick(g,y)||(i=g,m())},ondblclick:y=>{y.ctrlKey||y.metaKey||u(b=>uo(b))},onpointerdown:y=>{window.MotionEditorChain&&MotionEditorChain.rowDown(g,y)}},'],
    ['chain: a row with cards in the drawer shows their numbers',
      'I("span.clip-name",null,g.name),',
      'I("span.clip-name",null,g.name),window.MotionEditorChain?MotionEditorChain.badge(g):null,'],
    ['chain: the panel hands over its redraw, its key spacing and the selection of a row',
      'I("div.cliplist",null,Wx().map(p)),',
      'window.MotionEditorChain?MotionEditorChain.panel({refresh:m,keyEvery:()=>o,select:g=>{i=g,m()}}):"",I("div.cliplist",null,Wx().map(p)),'],

    ['chain: Quick Load can build the project only (option dry)',
      'function uo(r,{asCopy:e=!1}={}){let t=qw(r),n=T.project;',
      'function uo(r,{asCopy:e=!1,dry:MEdry=!1}={}){let t=qw(r),n=T.project;'],
    ['chain: a dry Quick Load ends before the selection, the playhead, the undo step and the message',
      'e&&(n.take="Take 01"),T.selKeys=[],T.selContact=null,',
      'e&&(n.take="Take 01");if(MEdry)return n;T.selKeys=[],T.selContact=null,'],
  ],

  needs: ['function wm(r,e,t,n=0){', 'Mm=r=>r.chars.reduce((e,t)=>e+t.rig.n*7,0)', 'function Eo(r,e,t={}){', 'async function Yp(r,e,t){',
    'applyPose(e,t,n){let i=this.bones;', 'function qw(r){let e=T.project,', 'T.frame>n.length&&(T.frame=0),$e("clip"),Ze("frame"),',
    'let u=I("div.viewport");s.append(u);'],
};
