// Feature module "history" of Motion Editor 1.2 (design contract, section 4):
// editor-wide undo, redo, autosave and recovery. The code is in editor/ext/history.js; this file
// only lists what the build has to do for it (formats: editor-src/build.mjs).
//
// Almost everything is done by wrapping functions of the core that the foundation already
// publishes as writable ($e commit, a_ restore, ef undo, uc redo, La set project, Am autosave).
// The string patches below reach code that cannot be wrapped: the hard-coded history length
// inside the commit function, the Open and New handlers of the top bar (closures of the function
// that builds it), the text of the New dialog and the unload handler of the start-up function.
export default {
  extensions: ['editor/ext/history.js'],

  // Names read from MotionEditor.internals by editor/ext/history.js (all are published by the
  // foundation already; listing them here keeps the module complete on its own).
  internals: ['T', 'Ue', 'Ze', '$e', 'at', 'I', 'Ie', 'Ut', 'Sn', 'zt', 'on', 'xi', 'Lt', 'Pr', 'Fu', 'La', 'a_', 'ef', 'uc', 'Am', 'Pm', 'r_'],
  writable: ['$e', 'a_', 'La', 'ef', 'uc', 'Am'],

  patches: [
    // T.hCap is set by the extension from the "Undo steps" setting; 200 stays the default.
    ['history: the number of undo steps is a setting',
      `T.history.length>200&&T.history.shift()`,
      `T.history.length>(T.hCap||200)&&T.history.shift()`],
    // A reason makes the wrapped La add the project as an undo step instead of resetting the history.
    ['history: Open is an undo step',
      `Fu(),La(c),T.frame=0,`,
      `Fu(),La(c,{reason:"open"}),T.frame=0,`],
    ['history: New is an undo step',
      `La(l),T.frame=0,Ze("rebuild-models")}`,
      `La(l,{reason:"new"}),T.frame=0,Ze("rebuild-models")}`],
    // The unload handler of 1.1 wrote only sessionStorage, which a closed tab loses (audit
    // data-history, defect 2). editor/ext/history.js writes both areas on pagehide, beforeunload
    // and visibilitychange; this handler now only stands in when that extension is missing.
    ['history: the unload handler of the core leaves the autosave to the history extension',
      `window.addEventListener("beforeunload",()=>{try{sessionStorage.setItem(r_,JSON.stringify(T.project))}catch{}})`,
      `window.addEventListener("beforeunload",()=>{if(!(window.EXT12&&EXT12.history))try{let e=JSON.stringify(T.project);try{sessionStorage.setItem(r_,e)}catch{}localStorage.setItem(r_,e)}catch{}})`],
    // The 1.1 text claimed the timeline "remains in the undo history ... only if you save it first",
    // which was never true (audit data-history, defect 13). The text is asked for when the dialog
    // opens, because a recovery snapshot is kept only while automatic snapshots are switched on.
    // Without the history extension the base La resets the history, and the fallback text says so.
    ['history: the New dialog says what happens to the current timeline',
      `"Start a new project? The current timeline is replaced (it remains in the undo history of this session only if you save it first)."`,
      `(window.EXT12&&EXT12.history&&EXT12.history.newProjectQuestion?EXT12.history.newProjectQuestion():"Start a new project? The current timeline and its undo history are replaced. Save it first to keep a copy.")`],
  ],

  // Identifiers of the base bundle that editor/ext/history.js wraps or relies on.
  needs: ['function ef(){', 'function uc(){', 'function Am(){T.saved=!1', 'function Pm(){T.live=[]',
    'T.history[T.hIndex]!==e&&(T.history.length=T.hIndex+1,T.history.push(e)', 'Ie("",ef,{icon:"undo"', 'I("span.saved")', 'I("span.st-saved")'],
};
