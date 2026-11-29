// Feature module "tracks" (DESIGN-1.2 section 3): editor/ext/tracks.js.
//
// The extension needs no string patch of the bundle. It wraps functions of the write path of the
// store that the foundation already lists as writable (l_ write mode, Cm value write, Fn value read,
// Lm key values, Dm key toggle) and two more published here:
//
//   Qw   key button of an inspector row; wrapped so that the button shows the key state of the
//        active track for the channels that the track targets
//   Dr   apply a pose of the pose library; wrapped so that the channels the active track targets
//        are blended from the layer value and keyed in the track (the rest goes to the base, and
//        the stock function makes the single commit)
//   sc   slider widget, es toggle widget (read only; used by the Tracks panel)
//
// `needs` guards the signatures of every function the extension wraps or relies on: when the bundle
// changes, the build stops instead of producing an editor whose edits go to the wrong layer.
export default {
  extensions: ['editor/ext/tracks.js'],
  internals: ['Qw', 'sc', 'es', 'Dr'],
  writable: ['Qw', 'Dr'],
  needs: [
    'function Qw(r,e){let t=I("button.keybtn"',
    'function sc(r){let e=I("div.fill")',
    'function es(r,e,t=""){',
    'function l_(r,e){let t=dt(r).channels[e];return T.autoKey||t&&Ca(t,T.frame)?"key":t?null:"base"}',
    'function Vn(r,e,t){let n=l_(r,e);',
    'function Cm(r,e,t){let n=l_(r,e);',
    'function Lm(r,e,t=T.frame){let n=dt(r);for(let i of e)jn(n,i,t,an(n,i,t))}',
    'function Dm(r,e){let t=dt(r);',
    'Fn=(r,e,t=T.frame)=>an(T.project.chars[r],e,t)',
    'function ms(r,e){let t=T.live.find(n=>n.ci===r&&n.id===e);return t?t.v:Fn(r,e)}',
    'function Dr(r,e,t=1,{normalized:n=!0,doCommit:i=!0}={}){',
    'i&&$e("pose")}',
    // the gizmo takes its start value from Fn; live edits are committed through Cm
    'i.v0=Fn(e,i.id).slice()',
    'function Im(){let r=T.live;T.live=[];for(let e of r)Cm(e.ci,e.id,e.v);$e("value")}',
    'function Lr(r,e,t){Co();let n=Cm(r,e,t);return $e("value"),n}',
    'function rn(r,e,t={}){let n=Lt[e],i=Qw(r,e)',
    'function tf(r,e){Lm(r,e.flatMap(t=>bo(t).map(n=>n.id))),$e("key")}',
  ],
};
