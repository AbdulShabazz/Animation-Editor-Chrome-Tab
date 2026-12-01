// Feature module "anchor" for editor-src/build.mjs: the floor anchor of each wrestler, a handle on the mat
// behind the pelvis that moves and turns the whole wrestler (editor/ext/anchor.js).
//
// The anchor is an editing aid only. It keeps no data in the project and draws into a group of its own in
// the viewport, so nothing of it reaches a saved project or an export; a drag only changes Root Travel
// (root.pos, root.yaw) and the contact pins that had to move with the wrestler.
//
// The extension does its work through MotionEditor.internals (the write path of the store, the UI-thread
// solver) and on the viewport instance (capture-phase pointer handling, a wrapper of onRendered). One string
// patch is needed, in both copies of the solver:
//
//   - while a drag carries the contact pins along ("suspended" pins), the pose on screen is solved from the
//     committed project, the uncommitted Root Travel (the overrides of the request) and the carried pins.
//     A solve request has no field for contacts, and the handler of the request builds its solver state
//     inline, so the handler reads `cpatch` from the request: { <index in project.contacts>: fields }. A
//     request without `cpatch` (every request outside such a drag) is handled exactly as before.
const PATCHED = (project, msg) => `(p=>${msg}.cpatch?{...p,contacts:(p.contacts||[]).map((c,i)=>${msg}.cpatch[i]?{...c,...${msg}.cpatch[i]}:c)}:p)(${project})`;

export default {
  extensions: ['editor/ext/anchor.js'],
  // h_: channel overrides of one frame; l_ / Cm: write mode and value write (the Auto Key rules); Fn: layer value;
  // To / Eo: solver state and solve of one frame on the UI thread; lc: weight of a contact on a frame.
  internals: ['T', 'ya', 'nf', 'h_', 'To', 'Eo', 'lc', 'l_', 'Cm', 'Fn', 'Im', 'Pm', 'Ro', 'Co', '$e', 'Ze', 'Ue', 'at', 'I', 'Ie', 'Kn', 'ft', 'Tn', 'ct'],
  writable: [],

  patches: [
    ['anchor: a solve request may carry moved contact pins (UI-thread copy of the solver)',
      'n=r.overrides&&r.overrides.length?To(h_(Bm,r.overrides,r.frame),zm):Fa,',
      `n=r.overrides&&r.overrides.length||r.cpatch?To(${PATCHED('h_(Bm,r.overrides,r.frame)', 'r')},zm):Fa,`],
  ],
  workerPatches: [
    ['anchor: a solve request may carry moved contact pins (worker copy of the solver)',
      'c=t.overrides&&t.overrides.length?vt(Yt(yt,t.overrides,t.frame),Mt):et,',
      `c=t.overrides&&t.overrides.length||t.cpatch?vt(${PATCHED('Yt(yt,t.overrides,t.frame)', 't')},Mt):et,`],
  ],

  // Code shapes of the base bundle that editor/ext/anchor.js relies on.
  needs: [
    'function h_(r,e,t){if(!e||!e.length)return r;',                       // no overrides: the project itself
    'function l_(r,e){let t=dt(r).channels[e];return T.autoKey||t&&Ca(t,T.frame)?"key":t?null:"base"}',
    'function Vn(r,e,t){let n=l_(r,e);if(Co(),!n)return!1;',                 // the live write that the anchor repeats with one solve request
    'function Im(){let r=T.live;T.live=[];for(let e of r)Cm(e.ci,e.id,e.v);$e("value")}',
    'function Pm(){T.live=[],Ro(),Ze("project","cancel")}',
    'function Ro(r="full"){T.solver&&T.solver.request(T.frame,{quality:r,overrides:T.live.length?T.live:null})}',
    'if(this.busy){this.pending&&this.stats.coalesced++,this.pending=n;return}',   // request(): read back to get the overrides as the solver receives them
    'return{pos:h.pos,D:h.D,diag:f,eff:d,follow:c,pinShift:m,rootPos:h.rootPos,rootYaw:h.rootYaw}',   // result of the per-wrestler solve
    'msg:`${b.contact.name||"contact"} cannot be held: ${w.toFixed(1)} cm short`',
    'M=y.pos,y.orient&&y.rot&&(w=y.rot)',                                    // a mat pin: world position and world orientation
    'M=It(E.pos[L],ct(E.D[L],y.off||zM)),y.orient!==!1&&y.rot&&(w=ft(E.D[L],y.rot))',   // a grip: offset and orientation in the space of the held bone
    'y.eff.startsWith("foot")&&y.yaw!==void 0&&y.orient!==!1&&(S.yawW=VM(S.yawW,y.yaw,b))',   // a foot pin holds a world yaw
    'vp-bar',
  ],
  workerNeeds: ['c=t.overrides&&t.overrides.length?vt(Yt(yt,t.overrides,t.frame),Mt):et,'],
};
