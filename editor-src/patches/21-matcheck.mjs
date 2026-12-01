// Feature module "mat check and Push apart" for editor-src/build.mjs: editor/ext/matcheck.js.
//
// The mat check runs on the UI thread on every solved pose and bake (the solver itself is unchanged). The
// extension wraps the message entry of the UI-thread solver copy (Lo, made writable here) for the automation API
// and the fallback, and the solver client class (nf: _onMsg and bake) for the Web Worker. It reads the issue
// grouping of the report (Ou), the contact weight (lc), the channel evaluation (an, UM) and the bake (im).
//
// String patches only where no function boundary exists: the rows of the VALIDATION REPORT are built inline in
// the Bake & Export panel (SM), so each row receives the fix button of the extension there (Push apart for an
// intersection, Lift for a part below the mat; nothing for the other types). Two texts of the report name the mat,
// and the ruler of the timeline marks mat problems in orange (the colour of the viewport marks).
export default {
  extensions: ['editor/ext/matcheck.js'],
  internals: ['T', 'nf', 'Lo', 'Ou', 'lc', 'an', 'UM', 'Na', 'Gt', 'Ie', 'at', 'Ze', '$e', 'im', 'ya'],
  writable: ['Lo'],

  patches: [
    ['mat check: a fix button on every intersection and mat range of the VALIDATION REPORT',
      'I("br"),h.msg)))',
      'I("br"),h.msg),window.MotionEditorMatCheck?MotionEditorMatCheck.fixButton(h):null))'],
    ['mat check: the empty report names the mat',
      '"No unreachable targets, joint-limit or intersection problems in the baked range"',
      '"No unreachable targets, joint-limit, intersection or mat problems in the baked range"'],
    ['mat check: the report note names the mat',
      'broken contacts and body intersections.',
      'broken contacts, body intersections and body parts below the mat.'],
    ['mat check: mat problems are orange on the ruler',
      'e.fillStyle=f.type==="limit"?"#fbbf24":"#f87171"',
      'e.fillStyle=f.type==="limit"?"#fbbf24":f.type==="mat"?"#fb923c":"#f87171"'],
  ],

  needs: [
    'function Lo(r,e){if(r.t==="init"){',
    'function Ou(r,e=1){let t=new Map;for(let n of r){let i=`${n.ci}|${n.type}|${n.eff}|${n.msg.replace(/[-\\d.]+/g,"#")}`',
    '_onMsg(e){if(e.t!=="pose")return;',
    'bake(e,t){return new Promise((n,i)=>{',
    'rebuildOverlay(e){let t=this.overlay;',
    'r.append(I("div.insp-head",null,Ut("download",15),I("b",null,"Bake & Export")',
  ],
};
