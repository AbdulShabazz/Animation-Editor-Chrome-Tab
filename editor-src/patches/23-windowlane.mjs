// Feature module "response-window lane" for editor-src/build.mjs: editor/ext/windowlane.js.
//
// The WINDOWS rows of the timeline: one row per wrestler with the response windows (notify states on the
// notify track "Windows" limited to that wrestler, BranchWindow_A / BranchWindow_B) as bars and their sweet
// spots (instant notifies of the same track, SweetSpot_A / SweetSpot_B) as diamonds, edited by dragging.
//
// The extension needs no string patch of the bundle. It builds on EXT12.timelineLanes and EXT12.notifies
// (editor/ext/notifies.js, read at call time because that file is loaded later) and reads these internals,
// all of which the foundation already publishes:
//   T (editor state), Ue (listen), $e (commit: one undo step), at (toast), Gt (set the frame),
//   Rn / Hi (label width and row height of the timeline)
export default {
  extensions: ['editor/ext/windowlane.js'],
  internals: ['T', 'Ue', '$e', 'at', 'Gt', 'Rn', 'Hi'],
};
