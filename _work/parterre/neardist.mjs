// The source's distance from a joint of one wrestler to the leg segments of the other, per frame (cm): node neardist.mjs <file> <B|A> <joint> <f0> <f1>
import fs from 'node:fs'; import path from 'node:path';
import { Session } from '../../tools/session.mjs';
const [f, who, jn, f0, f1] = process.argv.slice(2), s = await Session.start();
const seg = (p, a, b) => { const ab = b.map((x, i) => x - a[i]), ap = p.map((x, i) => x - a[i]); const t = Math.max(0, Math.min(1, ab.reduce((s, x, i) => s + x * ap[i], 0) / ab.reduce((s, x) => s + x * x, 0))); return Math.hypot(...p.map((x, i) => x - (a[i] + t * ab[i]))); };
try {
  const sex = /Female/.test(f) ? 'Female' : 'Male', page = await s.tab(sex);
  await page.eval(`window.__editor.api.setProject(${fs.readFileSync(f, 'utf8')}, { frame: 0 })`);
  const F = await page.eval(`(() => { const e = window.__editor, api = e.api, out = []; for (let f = ${+f0}; f <= ${+f1}; f++) out.push(api.probe(f).chars.map(c => c.joints)); return out; })()`);
  const me = who === 'B' ? 1 : 0, ot = 1 - me;
  F.forEach((C, i) => {
    const p = C[me][jn], O = C[ot], r = [];
    for (const [a, b] of [['thigh_r', 'calf_r'], ['calf_r', 'foot_r'], ['foot_r', 'ball_r'], ['thigh_l', 'calf_l'], ['calf_l', 'foot_l'], ['foot_l', 'ball_l']]) r.push(`${b}:${seg(p, O[a], O[b]).toFixed(1)}`);
    console.log(+f0 + i, who, jn, p.map(x => x.toFixed(1)).join(','), '|', r.join(' '));
  });
} finally { await s.close(); }
