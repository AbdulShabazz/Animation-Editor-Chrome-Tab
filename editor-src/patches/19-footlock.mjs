// Feature module "foot lock" for editor-src/build.mjs: planted feet (and, when asked for, knees and hands) are
// found from the solved pose and pinned to the mat with the mat pins of the base build (editor/ext/footlock.js).
//
// The extension reads the solver (To: state of a project, Eo: solve of a frame), the commit ($e) and the UI helpers
// of the core through MotionEditor.internals, and adds its timeline rows through EXT12.timelineLanes. One string
// patch is needed, because the Contacts panel is built by one function of the core (Jw) that lists its sections
// inline: the section FOOT LOCK of the extension goes between SOLVE PRIORITY and GRIPS AND MAT PINS. Without the
// extension the panel is built as before.
export default {
  extensions: ['editor/ext/footlock.js'],
  internals: ['T', '$e', 'at', 'I', 'Ie', 'zt', 'Sn', 'tn', 'Gt', 'Na', 'To', 'Eo', 'Ue', 'Ze'],

  patches: [
    ['foot lock: the FOOT LOCK section of the Contacts tab',
      'zt("GRIPS AND MAT PINS",T.project.contacts.length?',
      'window.EXT12&&EXT12.footLock?EXT12.footLock.section():null,zt("GRIPS AND MAT PINS",T.project.contacts.length?'],
  ],

  needs: ['function Jw(r){', 'zt("SOLVE PRIORITY",', 'function Eo(r,e,t={}){'],
};
