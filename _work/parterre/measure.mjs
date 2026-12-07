// Measurements of the par terre starts on the baked 60 fps clips, in headless editor tabs (tools/session.mjs):
//   a. the largest distance any joint moves between two consecutive frames (limit 7 cm)
//   b. the last frame against frame 0 of S_PARTERRE (S_PARTERRE_Mirror for the mirror images; the two characters
//      exchanged, turned 180 degrees about the pair origin, for the A-bottom clips) (limit 0.5 cm)
//   c. from the Set mark to the Whistle mark, the largest distance of any joint from its place on the Set frame (under 1 cm)
//   node _work/parterre/measure.mjs --specs      the clips built from the specs as the export builds them (mirror, 60 fps)
//   node _work/parterre/measure.mjs --exported   the .motion.json projects in Branch/ (the default)
//   [--sex Male|Female|both] [--only BBottom] [--json out.json]
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { ANIM, WORK } from '../../tools/cdp.mjs';
import { Session, applyClip } from '../../tools/session.mjs';
import { buildMove } from '../../tools/dsl.mjs';
const argv = process.argv.slice(2), opt = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); opt[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; }
const sexes = !opt.sex || opt.sex === 'both' ? ['Male', 'Female'] : [opt.sex];
const ROOT = path.join(ANIM, 'Branch', 'Match Flow', 'To_The_Starting_Line (Par Terre) (whistle)'), MIR = path.join(ANIM, 'Branch', 'Mirror images');
const IDLE = sex => path.join(ANIM, 'Branch', 'Match Flow', 'Position idles', 'PARTERRE', sex, 'S_PARTERRE.motion.json');
const IDLE_M = sex => path.join(MIR, 'Par terre position idle (loop)', 'Par terre position idle (loop) (mirror image)', sex, 'S_PARTERRE_Mirror.motion.json');
const VARIANTS = [
  { id: 'StartParTerre_BBottom_TopFromLeft', clip: 'T_StartParTerre_BBottom_TopFromLeft', what: 'B bottom, top from the left', dir: [ROOT], swap: false, mirror: false },
  { id: 'StartParTerre_ABottom_TopFromLeft', clip: 'T_StartParTerre_ABottom_TopFromLeft', what: 'A bottom, top from the left', dir: [ROOT, 'A bottom, top from the left'], swap: true, mirror: false },
  { id: 'StartParTerre_ABottom_TopFromRight', clip: 'T_StartParTerre_ABottom_TopFromRight', what: 'A bottom, top from the right', dir: [ROOT, 'A bottom, top from the right'], swap: true, mirror: true, spec: true },
  { id: 'StartParTerre_BBottom_TopFromRight', clip: 'T_StartParTerre_BBottom_TopFromRight', what: 'B bottom, top from the right', dir: [ROOT, 'B bottom, top from the right'], swap: false, mirror: true, spec: true },
].filter(v => !opt.only || v.clip.includes(opt.only));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), turn = v => [-v[0], v[1], -v[2]];
const PROBE = `(() => { const e = window.__editor, api = e.api, p = e.app.project, out = []; for (let f = 0; f <= p.length; f++) out.push(api.probe(f).chars.map(c => c.joints));
  return { name: p.name, fps: p.fps, length: p.length, chars: p.chars.length, markers: p.markers || [], notifies: api.notifies().map(n => ({ name: n.name, f: n.f, dur: n.dur || 0, track: n.track })), frames: out }; })()`;
const load = async (page, file) => { await page.eval(`window.__editor.api.setProject(${fs.readFileSync(file, 'utf8')}, { frame: 0 })`); return page.eval(PROBE); };
const s = await Session.start(), results = [];
try {
  for (const sex of sexes) {
    const page = await s.tab(sex), idle = {};
    for (const [k, f] of [['plain', IDLE(sex)], ['mirror', IDLE_M(sex)]]) idle[k] = (await load(page, f)).frames[0];
    for (const v of VARIANTS) {
      let d;
      if (opt.specs) {
        const m = await import(pathToFileURL(path.join(ANIM, 'moves', 'starts', v.id + '.mjs')).href);
        await applyClip(page, buildMove(m.default, sex).C);
        if (v.mirror && !v.spec) await page.eval('window.__editor.api.mirror()');      // the right-side specs are mirrored in the spec
        const t = await page.eval('window.__editor.api.setTiming({ fps: 60, keep: "duration" })');
        if (!t.ok) throw new Error('timing: ' + t.error);
        d = await page.eval(PROBE);
      } else d = await load(page, path.join(...v.dir, sex, v.clip + '.motion.json'));
      const F = d.frames, n = F.length, at = name => { const k = d.notifies.find(x => x.name === name) || d.markers.find(x => x.name === name); return k ? k.f : null; };
      // a
      let a = [0];
      for (let k = 1; k < n; k++) for (const ci of [0, 1]) for (const j in F[k][ci]) { const x = dist(F[k][ci][j], F[k - 1][ci][j]); if (x > a[0]) a = [x, k, 'AB'[ci], j]; }
      // b
      const ref = idle[v.mirror ? 'mirror' : 'plain'];
      let b = [0], cnt = 0;
      for (const ci of [0, 1]) for (const j in F[n - 1][ci]) { const w = v.swap ? ref[1 - ci][j] : ref[ci][j]; if (!w) continue; cnt++; const x = dist(F[n - 1][ci][j], v.swap ? turn(w) : w); if (x > b[0]) b = [x, 'AB'[ci], j]; }
      // c
      const S = at('Set'), Wh = at('Whistle');
      let c = [0];
      if (S != null && Wh != null) for (let k = S; k <= Wh; k++) for (const ci of [0, 1]) for (const j in F[k][ci]) { const x = dist(F[k][ci][j], F[S][ci][j]); if (x > c[0]) c = [x, k, 'AB'[ci], j]; }
      // first frames
      let f01 = 0; for (const ci of [0, 1]) for (const j in F[1][ci]) f01 = Math.max(f01, dist(F[1][ci][j], F[0][ci][j]));
      const r = { variant: v.what, clip: d.name, sex, fps: d.fps, frames: n, seconds: +(d.length / d.fps).toFixed(4), chars: d.chars, set: S, whistle: Wh,
        a: { cm: +a[0].toFixed(2), frame: a[1], who: a[2], joint: a[3] }, b: { cm: +b[0].toFixed(3), who: b[1], joint: b[2], joints: cnt }, c: { cm: +c[0].toFixed(3), frame: c[1], who: c[2], joint: c[3] }, first: +f01.toFixed(2),
        notifies: d.notifies.map(x => `${x.name}@${x.f}`).join(' ') };
      results.push(r);
      console.log(`${r.clip} ${sex}: ${r.frames} frames at ${r.fps} fps (${r.seconds} s), ${r.chars} characters`);
      console.log(`   a. largest move per frame ${r.a.cm} cm (frame ${r.a.frame}, ${r.a.who} ${r.a.joint})   b. last frame vs ${v.mirror ? 'S_PARTERRE_Mirror' : 'S_PARTERRE'}${v.swap ? ' (characters exchanged)' : ''} ${r.b.cm} cm (${r.b.who} ${r.b.joint}; ${cnt} joints)   c. set f${S}-${Wh}: ${r.c.cm} cm (frame ${r.c.frame}, ${r.c.who} ${r.c.joint})   frames 0-1: ${r.first} cm`);
      if (opt.notifies) console.log('   ' + r.notifies);
    }
  }
} finally { await s.close(); }
if (opt.json) fs.writeFileSync(path.resolve(opt.json), JSON.stringify(results, null, 1));
