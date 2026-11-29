/* =====================================================================================
   Motion Editor runtime (loaded first)
   -------------------------------------------------------------------------------------
   Defines the global `MotionEditor` object that connects the separately linked script
   files of the editor:

     editor/runtime.js              this file: extension registry and start-up
     editor/solver-ext.js           solver extension shared by the UI thread and the worker
     editor/core/solver.worker.js   GENERATED: solver Web Worker source (function form)
     editor/core/motion-editor.core.js
                                    GENERATED: the 1.0 bundle with the patches of
                                    editor-src/build.mjs; publishes its internals here
     editor/ext/*.js                extensions, in the order listed in build.mjs
     editor/boot.js                 starts the editor

   All files are classic scripts (not ES modules), so the editor still opens by
   double-click from the file system; browsers refuse ES modules and worker URLs on
   file:// pages. The solver worker is therefore created from a Blob that holds the
   source text of MotionEditorSolverWorker (see solver.worker.js).
   ===================================================================================== */
var MotionEditor = (() => {
  const extensions = [];
  let internals = null, starting = null;

  const ME = {
    version: "1.2.0",

    // Internals of the core bundle (minified names), available once core.js has run.
    // Reading one is a live view: `MotionEditor.internals.Ao` always returns the current value.
    get internals() {
      if (!internals) throw new Error("Motion Editor core has not been loaded (editor/core/motion-editor.core.js)");
      return internals;
    },

    // Called by the core bundle at the end of its scope (build.mjs patch "expose internals").
    __bindCore(o) { internals = o; },

    // Registers an extension. `init` runs after the editor has started, in registration
    // order (the order of the <script> tags). A failing extension is reported and skipped;
    // it does not stop the editor or the other extensions.
    register(name, init) {
      if (extensions.some(e => e.name === name)) throw new Error(`Motion Editor extension "${name}" is registered twice`);
      extensions.push({ name, init, ok: null, error: null });
    },
    extensions: () => extensions.map(e => ({ name: e.name, ok: e.ok, error: e.error })),

    async __initExtensions() {
      for (const e of extensions) {
        try { if (e.init) await e.init(internals); e.ok = true; }
        catch (err) {
          e.ok = false; e.error = String(err && err.message || err);
          console.error(`Motion Editor extension "${e.name}" failed to start`, err);
          try { internals.at(`Extension “${e.name}” failed to start: ${e.error}`, "error"); } catch {}
        }
      }
    },

    // Starts the editor (called once by editor/boot.js). Returns a promise.
    start() {
      if (starting) return starting;
      if (typeof ME.__startCore !== "function") throw new Error("Motion Editor core has not been loaded");
      starting = ME.__startCore();
      return starting;
    },
  };
  return ME;
})();
