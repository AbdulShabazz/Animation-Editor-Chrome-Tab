// Feature module "joints" for editor-src/build.mjs: every joint of both wrestlers is selectable and moved with
// the gizmo, which shows translate arrows, rotate rings or both (editor/ext/jointgizmo.js, global
// MotionEditorJoints).
//
// The extension works on the viewport instance (attachGizmo, placeProxy, effectiveMode, setGizmoMode,
// controlPos, dragStart / dragMove / dragEnd, pick, applyPose, buildHandles, refreshHandles, onRendered) and
// through MotionEditor.internals (the write path of the store, the UI-thread solver). String patches only where
// no function boundary exists:
//
//   - the SCENE tree is built inline by one function of the core (sM): its list of entries (GC) and its leaf
//     builder receive the joints of each wrestler from the extension, and a stock leaf is not marked as
//     selected while a joint of its control is;
//   - the title of the inspector names the selected joint instead of the control that owns it.
//
// Io (K, and the key button of the inspector) is made writable: with a joint selected it keys the control
// that owns the joint and the joint's FK rotation, and with a Foot or a joint of its leg also the FK rotation of
// the foot bone when it holds data (the third axis of the foot). Without the extension every patched place
// behaves as before.
//
// The rotation of a Foot about three axes needs no core patch: the extension takes the rotate drag of the stock
// Foot control on the viewport instance (dragStart), and stores what the foot yaw and the heel lift cannot hold
// in the existing channel fk.<foot>.rot.
export default {
  extensions: ['editor/ext/jointgizmo.js'],
  // Kn select; Vn / Cm / l_ / ms / Fn live write, value write, write mode, live value; Co / Ro mark an edit,
  // request a pose; To / Eo / h_ solver state, solve, overrides; lc contact weight; ft / Tn / ct / Ar / Ii
  // quaternions and Euler angles; Lm key channels; Gn stock controls; zt inspector section; Io key the control.
  internals: ['T', 'ya', 'nf', 'Ue', 'Ze', '$e', 'at', 'I', 'Ut', 'zt', 'Kn', 'Vn', 'Cm', 'l_', 'ms', 'Fn', 'Co', 'Ro', 'To', 'Eo', 'h_', 'lc',
    'ft', 'Tn', 'ct', 'Ar', 'Ii', 'Lm', 'Gn', 'Io'],
  writable: ['Io'],

  patches: [
    ['joints: the SCENE tree lists the joints of each wrestler',
      'for(let[h,,u]of GC){',
      'for(let[h,,u]of window.MotionEditorJoints?MotionEditorJoints.tree(a,GC):GC){'],
    ['joints: a joint leaf of the SCENE tree',
      'let c=(h,u)=>{let f=Mo[h];',
      'let c=(h,u)=>{if(window.MotionEditorJoints&&MotionEditorJoints.isJoint(h))return MotionEditorJoints.leaf(a,h,u,s);let f=Mo[h];'],
    ['joints: the leaf of a control is not marked while one of its joints is selected',
      'let d=a===T.sel.ci&&h===T.sel.control;return I("div.node.leaf"',
      'let d=a===T.sel.ci&&h===T.sel.control&&!T.sel.joint;return I("div.node.leaf"'],
    ['joints: the inspector title names the selected joint',
      String.raw`I("b",null,` + '`${Mo[l]} \\xB7 ${c.name}`)',
      String.raw`I("b",null,` + '`${window.MotionEditorJoints&&MotionEditorJoints.title()||Mo[l]} \\xB7 ${c.name}`)'],
  ],

  // Code shapes of the base bundle that editor/ext/jointgizmo.js relies on.
  needs: [
    'function Io(){tf(T.sel.ci,wo(T.sel.control))}',
    'function Kn(r,e){T.sel={ci:r,control:e||T.sel.control},Ze("selection")}',
    'var GC=[["root",0],["pelvis",0],["torso",0],["head",0],["Arms",0,["hand_l","hand_r"]],["Legs",0,["foot_l","foot_r"]]]',
    'attachGizmo(){let{control:e}=T.sel;',
    'placeProxy(){if(!T.pose)return;',
    'effectiveMode(){let e=T.sel.control;return e==="torso"||e==="head"?"rotate":this.gizmoMode}',
    'setGizmoMode(e){this.gizmoMode=e,this.attachGizmo(),Ze("gizmo")}',
    'h.addEventListener("dragging-changed",d=>{o.enabled=!d.value,d.value?this.dragStart():this.dragEnd()}),h.addEventListener("objectChange",()=>this.dragMove())',
    'dragEnd(){this.dragging=!1,this.drag=null,T.live.length&&Im(),this.placeProxy()}',
    't.domElement.addEventListener("pointerup",d=>{u&&Math.hypot(d.clientX-u.x,d.clientY-u.y)<4&&!this.dragging&&d.button===0&&this.pick(d),u=null})',
    'buildHandles(){this.handleGroup.clear(),this.handles=[];',
    'Ue("selection",()=>{this.attachGizmo(),this.rebuildPath(),this.refreshHandles()})',
    'function W0(r,e,t){let n=e.intersectObject(r,!0);',
    'attach(e){return this.object=e,this._root.visible=!0,this}detach(){return this.object=void 0,this.axis=null,this._root.visible=!1,this}',
    's==="w"||s==="W"?r.setGizmoMode("translate"):s==="e"||s==="E"?r.setGizmoMode("rotate")',
  ],
};
