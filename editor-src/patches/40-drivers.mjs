// Feature module "drivers" (DESIGN-1.2 section 5): viewport primitives (rotator, slider, plane),
// assignments, and the per-group JavaScript window. All of the feature lives in
// editor/ext/drivers.js; the core bundle needs no text patch for it:
//
//   - the compile stage, the tab and the timeline lane are registered through EXT12;
//   - the solver class (nf) is wrapped on its prototype (setProject, _post);
//   - the viewport is extended on its instance (setView, pick, onRendered) and with listeners.
//
// The entries below only guard the code shapes that the extension relies on, so the build stops
// when the base bundle changes under it. No identifier is published beyond those of the 1.2
// foundation.
export default {
  extensions: ['editor/ext/drivers.js'],
  internals: [],
  writable: [],
  patches: [],
  workerPatches: [],
  needs: [
    'Dp=class{constructor(e){this.host=e',                      // the viewport class (scene, activeCam, orbit, tc, pick, setView)
    'setView(e){let t=this.orbit.target',                       // wrapped per instance: the placement gizmo follows the camera
    '_post(e){this.worker?this.worker.postMessage(e)',          // wrapped: live driver outputs travel with a solve request
    'function Eo(r,e,t={}){',                                   // solve of one frame on the UI thread ($bone.world, lookAt)
    'function h_(r,e,t){if(!e||!e.length)return r;',            // overrides are applied in order, so a later entry wins
    'Pp=class extends eo{constructor(e,t=null){super(void 0,t);let n=new X0(this)',   // TransformControls (vp.tc.constructor)
  ],
  workerNeeds: [],
};
