// The largest distance any joint moves from one frame to the next in exported .motion.json projects (cm per frame at the project's fps)
import fs from 'node:fs'; import path from 'node:path';
import { Session } from '../../tools/session.mjs';
const s = await Session.start();
try {
  for (const f of process.argv.slice(2)) {
    const sex = /Female/.test(f) ? 'Female' : 'Male', page = await s.tab(sex);
    await page.eval(`window.__editor.api.setProject(${fs.readFileSync(f, 'utf8')}, { frame: 0 })`);
    const F = await page.eval(`(() => { const e = window.__editor, api = e.api, p = e.app.project, out = []; for (let f = 0; f <= p.length; f++) out.push(api.probe(f).chars.map(c => c.joints)); return out; })()`);
    let w = [0];
    for (let k = 1; k < F.length; k++) F[k].forEach((J, ci) => { for (const j in J) { const a = J[j], b = F[k - 1][ci][j], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d > w[0]) w = [d, k, 'AB'[ci], j]; } });
    console.log(`${path.basename(f)} ${sex}: ${F.length} frames, largest step ${w[0].toFixed(2)} cm (frame ${w[1]}, ${w[2]} ${w[3]})`);
  }
} finally { await s.close(); }
