#!/usr/bin/env node
// Steps and bounces of every wrestler in the clips of one or more specs, as the built clip plays (after CALM).
//   node tools/steps.mjs <spec.mjs>... [--sex Male] [--all] [--bounces]   (--all: every spec under moves/; with
//   --all only the clips over the limit are printed, and with --bounces also the clips with a bounce)
// A step: a foot leaves a plant on the mat and is planted again more than 4 cm away, or lifts more than 4 cm and comes
// back down (a step in place). Plants are periods of at least 1 frame (30 fps) in which the foot target moves less
// than 1 cm per frame and is at most 16.5 cm above the mat (14 standing, 7 on the toes or the instep, 18 to 26 lifted). Feet in the air (a wrestler lifted or thrown)
// leave no plant and count nothing. Both feet moving together (more than half of the shorter move overlaps) are one
// distinct step: the heels walked in together, a hop, a sprawl. The ranges of a spec's footLock count as plants (the
// export pins them). Limit (Mr Shabazz, 2026-12-03): no wrestler takes more than three distinct steps in a clip.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import { buildMove, util } from './dsl.mjs';
const ANIM = path.dirname(path.dirname(fileURLToPath(import.meta.url))), { chanAt } = util;
const args = process.argv.slice(2), sex = args.includes('--sex') ? args[args.indexOf('--sex') + 1] : 'Male';
let files = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--sex');
if (args.includes('--all')) { files = []; for (const fam of fs.readdirSync(ANIM + '/moves')) { const d = ANIM + '/moves/' + fam; if (!fs.statSync(d).isDirectory()) continue;
  for (const f of fs.readdirSync(d)) if (f.endsWith('.mjs') && f !== 'poses.mjs' && !f.startsWith('_')) files.push(d + '/' + f); } }
export function stepsOf(C, locks = []) {
  const out = [];
  for (let ci = 0; ci < 2; ci++) {
    const list = [];
    for (const sd of ['l', 'r']) {
      const keys = C.chars[ci].channels[`foot_${sd}.pos`].keys, root = C.chars[ci].base['root.pos'];
      const S = []; for (let f = 0; f <= C.length + 1e-9; f += 0.5) S.push({ f, p: chanAt(keys, f) });
      const still = S.map((s, i) => { const a = S[Math.max(0, i - 1)].p, b = S[Math.min(S.length - 1, i + 1)].p;
        if (locks.some(([w, ft, f0, f1]) => w === 'AB'[ci] && ft === `foot_${sd}` && s.f >= f0 && s.f <= f1)) return true;   // footLock: pinned at export
        return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 1.0 && s.p[1] <= 16.5 * (C.scale || 1); });
      // a clip starts and ends on a position idle: a foot on the mat on the first and the last frame is planted there
      for (const i of [0, S.length - 1]) if (S[i].p[1] <= 16.5 * (C.scale || 1)) still[i] = true;
      const plants = []; let st = null;
      still.forEach((v, i) => { if (v && st == null) st = i; if ((!v || i === S.length - 1) && st != null) { const e = v ? i : i - 1; if (S[e].f - S[st].f >= 1 || st === 0 || e === S.length - 1) plants.push([st, e]); st = null; } });
      // a foot that never stops (a walk keyed without held plants) still touches down: a low point of the foot on the
      // mat with a lift of more than 2 cm before and after it is a plant of one sample
      for (let k = plants.length - 1; k > 0; k--) {
        const i0 = plants[k - 1][1], i1 = plants[k][0], touch = [];
        for (let i = i0 + 1; i < i1; i++) {
          const y = S[i].p[1];
          if (y > 16.5 * (C.scale || 1) || y > S[i - 1].p[1] || y > S[i + 1].p[1]) continue;
          let up0 = 0, up1 = 0; for (let j = i0; j < i; j++) up0 = Math.max(up0, S[j].p[1] - y); for (let j = i + 1; j <= i1; j++) up1 = Math.max(up1, S[j].p[1] - y);
          if (up0 > 2 && up1 > 2) touch.push([i, i]);
        }
        plants.splice(k, 0, ...touch);
      }
      for (let k = 0; k + 1 < plants.length; k++) {
        const a = S[plants[k][1]], b = S[plants[k + 1][0]], d = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]);
        let lift = 0; for (let i = plants[k][1]; i <= plants[k + 1][0]; i++) lift = Math.max(lift, S[i].p[1] - Math.max(a.p[1], b.p[1]));
        if (d > 4 || lift > 4) list.push({ foot: sd, from: a.f, to: b.f, d: +d.toFixed(0), lift: +lift.toFixed(0) });
      }
    }
    list.sort((x, y) => x.from - y.from);
    // both feet moving together (heels walked in together, a hop, a sprawl) make one distinct step
    const moves = [];
    for (const st of list) {
      const m = moves.find(g => g.length === 1 && g[0].foot !== st.foot && Math.min(g[0].to, st.to) - Math.max(g[0].from, st.from) > 0.5 * Math.min(g[0].to - g[0].from, st.to - st.from));
      if (m) m.push(st); else moves.push([st]);
    }
    out.push(moves);
  }
  return out;
}
// Bounces: after a fall of the hips (more than 15 cm down), the hips rise again more than 3 cm and come back down.
// Each is listed with its frame and its height (cm). Mr Shabazz, 2026-12-03: "dramatically reduce the defensive player
// bounces from throws".
export function bouncesOf(C) {
  return C.chars.map(ch => {
    const k = ch.channels['pelvis.pos'].keys, ys = [];
    for (let f = 0; f <= C.length + 1e-9; f += 0.5) ys.push({ f, y: chanAt(k, f)[1] });
    const ext = []; let dir = 0, hi = ys[0], lo = ys[0], e = ys[0];
    for (const s of ys) {
      if (dir === 0) { if (s.y > hi.y) hi = s; if (s.y < lo.y) lo = s;
        if (s.y < hi.y - 1) { ext.push({ ...hi, hi: true }); dir = -1; e = s; } else if (s.y > lo.y + 1) { ext.push({ ...lo, hi: false }); dir = 1; e = s; } }
      else if (dir > 0) { if (s.y > e.y) e = s; else if (s.y < e.y - 1) { ext.push({ ...e, hi: true }); dir = -1; e = s; } }
      else { if (s.y < e.y) e = s; else if (s.y > e.y + 1) { ext.push({ ...e, hi: false }); dir = 1; e = s; } }
    }
    ext.push({ ...e, hi: dir > 0 });
    const out = [];
    for (let i = 2; i + 1 < ext.length; i++) {
      const top0 = ext[i - 2], low = ext[i - 1], top = ext[i], low2 = ext[i + 1];
      if (!top0.hi || low.hi || !top.hi || low2.hi) continue;
      const fall = top0.y - low.y, up = top.y - low.y, down = top.y - low2.y;
      if (fall > 15 && up > 3 && down > 3) out.push({ f: top.f, h: +Math.min(up, down).toFixed(0) });
    }
    return out;
  });
}
let over = 0, n = 0, bounced = 0;
for (const file of files) {
  const m = await import(pathToFileURL(path.resolve(file)).href);
  const specs = m.default ? (Array.isArray(m.default) ? m.default : [m.default]) : Object.values(m).filter(v => v && v.kind);
  for (const spec of specs) {
    let b; try { b = buildMove(spec, sex); } catch (e) { console.log(spec.id, 'ERROR', e.message); continue; }
    for (const tag of Object.keys(b)) {
      const fl = spec.footLock || {}, st = stepsOf(b[tag], [...(fl.all || []), ...(fl[tag] || [])]); n++;
      const bad = st.some(l => l.length > 3); if (bad) over++;
      const bo = bouncesOf(b[tag]), bb = bo.map(l => l.length ? ` bounces ${l.map(x => 'f' + x.f + ':' + x.h + 'cm').join(' ')}` : '');
      if (bo.some(l => l.length)) bounced++;
      if (!args.includes('--all') || bad || (args.includes('--bounces') && bo.some(l => l.length))) console.log((bb[0] ? 'A' + bb[0] + '  ' : '') + (bb[1] ? 'B' + bb[1] + '  ' : '') + `${bad ? 'OVER ' : ''}${b[tag].name}: A ${st[0].length} steps, B ${st[1].length} steps   ` + st.map((l, ci) => 'AB'[ci] + '[' + l.map(g => g.map(s => `${s.foot}${s.from}-${s.to}:${s.d}cm`).join('+')).join(' ') + ']').join(' '));
    }
  }
}
if (args.includes('--all')) console.log(`${over} of ${n} clips have a wrestler with more than three steps; ${bounced} clips have bounces (--bounces lists them)`);
