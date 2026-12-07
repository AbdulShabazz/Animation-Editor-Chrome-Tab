// The last frames of exported projects: how far each wrestler's joints are from the last frame, k frames before it (cm)
import fs from 'node:fs'; import path from 'node:path';
import { Session } from '../../tools/session.mjs';
const s = await Session.start();
try {
  for (const f of process.argv.slice(2)) {
    const sex = /Female/.test(f) ? 'Female' : 'Male', page = await s.tab(sex);
    await page.eval(`window.__editor.api.setProject(${fs.readFileSync(f, 'utf8')}, { frame: 0 })`);
    const F = await page.eval(`(() => { const e = window.__editor, api = e.api, p = e.app.project, out = []; for (let f = Math.max(0, p.length - 12); f <= p.length; f++) out.push(api.probe(f).chars.map(c => c.joints)); return out; })()`);
    const L = F[F.length - 1], row = [];
    for (let k = 1; k <= 8; k++) {
      const G = F[F.length - 1 - k]; const w = { A: [0, ''], B: [0, ''] };
      G.forEach((J, ci) => { for (const j in J) { const a = J[j], b = L[ci][j], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d > w['AB'[ci]][0]) w['AB'[ci]] = [d, j]; } });
      row.push(`-${k}: A ${w.A[0].toFixed(2)} ${w.A[1]} B ${w.B[0].toFixed(2)} ${w.B[1]}`);
    }
    console.log(`${path.basename(f)} ${sex}:\n  ` + row.join('\n  '));
  }
} finally { await s.close(); }
