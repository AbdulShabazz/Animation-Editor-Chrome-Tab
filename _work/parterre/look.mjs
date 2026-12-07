// Design aid: builds a spec, loads it into a headless editor tab, prints the validation report, renders sheets of
// chosen frame groups into _work/parterre/sheets/, then bakes at 60 fps and measures (largest joint move per frame,
// stillness of the set, drift of the planted feet).
//   node _work/parterre/look.mjs <spec.mjs> [--sex Male] [--groups "0,6,10;12,17,22"] [--views profile,top] [--cell 300] [--cols 6] [--no60]
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { ANIM, WORK } from '../../tools/cdp.mjs';
import { Session, applyClip, sheet } from '../../tools/session.mjs';
import { buildMove } from '../../tools/dsl.mjs';
const argv = process.argv.slice(2), opt = {}, files = [];
for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) { const k = argv[i].slice(2); opt[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; } else files.push(argv[i]); }
const sex = opt.sex || 'Male', OUT = path.join(WORK, 'parterre', 'sheets');
const short = r => `${r.type} ${r.char || ''} ${r.eff || ''} f${r.start}${r.end !== r.start ? '-' + r.end : ''}: ${r.msg}`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const s = await Session.start();
try {
  const page = await s.tab(sex);
  for (const f of files) {
    const m = await import(pathToFileURL(path.resolve(f)).href), spec = m.default, clip = buildMove(spec, sex).C;
    const info = await applyClip(page, clip);
    const v = await page.eval(`window.__editor.api.validate({step:1})`);
    console.log(`${clip.name} ${sex}: ${clip.length} f, ${info.contacts} contacts, problems ${v.problems} ${JSON.stringify(v.byType)}`);
    for (const w of clip.warnings) console.log('   build: ' + w);
    for (const r of v.ranges.slice(0, +(opt.list || 40))) console.log('   ' + short(r));
    const groups = opt.groups ? String(opt.groups).split(';').map(g => g.split(',').map(Number)) : [];
    for (const [i, frames] of groups.entries()) {
      const out = path.join(OUT, `${clip.name}_${sex}_${i + 1}.png`);
      await sheet(page, out, { frames, views: String(opt.views || 'profile,top').split(','), cellW: +(opt.cell || 300), cols: +(opt.cols || 6), title: `${clip.name} ${sex} part ${i + 1}` });
      console.log('   sheet ' + out.split(path.sep).join('/'));
    }
    if (opt.no60) continue;
    const t = await page.eval(`window.__editor.api.setTiming({ fps: 60, keep: "duration" })`);
    if (!t.ok) throw new Error('timing ' + t.error);
    const data = await page.eval(`(() => { const api = window.__editor.api, L = window.__editor.app.project.length, out = []; for (let f = 0; f <= L; f++) out.push(api.probe(f).chars.map(c => c.joints)); return { L, marks: window.__editor.app.project.markers, frames: out }; })()`);
    const F = data.frames, mark = n => (data.marks.find(k => k.name === n) || {}).f;
    console.log(`   60 fps: ${F.length} frames; joints per wrestler ${Object.keys(F[0][0]).length}; marks ${data.marks.map(k => k.name + '@' + k.f).join(', ')}`);
    // a. largest move of a joint between consecutive frames
    const top = [];
    for (let k = 1; k < F.length; k++) for (const ci of [0, 1]) for (const n in F[k][ci]) top.push([dist(F[k][ci][n], F[k - 1][ci][n]), k, 'AB'[ci], n]);
    top.sort((x, y) => y[0] - x[0]);
    const seen = new Set(), list = [];
    for (const x of top) { const key = x[2] + x[3] + Math.round(x[1] / 12); if (seen.has(key)) continue; seen.add(key); list.push(x); if (list.length >= +(opt.top || 12)) break; }
    console.log('   largest moves per frame (cm, frame, wrestler, joint): ' + list.map(x => `${x[0].toFixed(2)} f${x[1]} ${x[2]} ${x[3]}`).join(' | '));
    // c. the set
    const S = mark('Set'), Wh = mark('Whistle');
    if (S != null && Wh != null) { let worst = [0]; for (let k = S; k <= Wh; k++) for (const ci of [0, 1]) for (const n in F[k][ci]) { const d = dist(F[k][ci][n], F[S][ci][n]); if (d > worst[0]) worst = [d, k, 'AB'[ci], n]; } console.log(`   set f${S}-${Wh}: farthest from the Set frame ${worst[0].toFixed(3)} cm (f${worst[1]} ${worst[2]} ${worst[3]})`); }
    // planted feet: how far the ankles and the balls move in the given spans (spec frames) --spans "A:foot_l:54:120;..."
    for (const sp of String(opt.spans || '').split(';').filter(Boolean)) {
      const [w, j, a, b] = sp.split(':'), ci = 'AB'.indexOf(w), f0 = 2 * +a, f1 = 2 * +b;
      let far = 0, at = f0; for (let k = f0; k <= f1; k++) { const d = dist(F[k][ci][j], F[f0][ci][j]); if (d > far) { far = d; at = k; } }
      console.log(`   span ${sp}: ${j} moves at most ${far.toFixed(2)} cm from its place (60 fps frame ${at})`);
    }
    if (opt.dump) fs.writeFileSync(path.join(WORK, 'parterre', `${clip.name}_${sex}_probe.json`), JSON.stringify(data));
  }
  for (const t of Object.values(s.tabs)) { const errs = t.console.filter(l => /^\[(error|exception)\]/.test(l)); if (errs.length) console.log('page errors:\n' + errs.slice(0, 5).join('\n')); }
} finally { await s.close(); }
