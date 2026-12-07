// First and last frames of exported projects against the first frame of other projects (all joints, cm): node ends.mjs <clip> <startRef> <endRef> ...
import fs from 'node:fs'; import path from 'node:path';
import { Session } from '../../tools/session.mjs';
const a = process.argv.slice(2), s = await Session.start();
const load = async (page, f) => { await page.eval(`window.__editor.api.setProject(${fs.readFileSync(f, 'utf8')}, { frame: 0 })`);
  return page.eval(`(() => { const e = window.__editor, api = e.api, p = e.app.project; return [api.probe(0).chars.map(c => c.joints), api.probe(p.length).chars.map(c => c.joints)]; })()`); };
const diff = (X, Y) => { let m = [0]; X.forEach((J, ci) => { for (const j in J) { const q = Y[ci][j]; if (!q) continue; const d = Math.hypot(J[j][0] - q[0], J[j][1] - q[1], J[j][2] - q[2]); if (d > m[0]) m = [d, 'AB'[ci], j]; } }); return m; };
try {
  for (let i = 0; i < a.length; i += 3) {
    const sex = /Female/.test(a[i]) ? 'Female' : 'Male', page = await s.tab(sex);
    const [c0, c1] = await load(page, a[i]), [s0] = await load(page, a[i + 1]), [e0] = await load(page, a[i + 2]);
    const d0 = diff(c0, s0), d1 = diff(c1, e0);
    console.log(`${path.basename(a[i])} ${sex}: first frame vs ${path.basename(a[i + 1])} ${d0[0].toFixed(3)} cm (${d0[1]} ${d0[2]}); last frame vs ${path.basename(a[i + 2])} ${d1[0].toFixed(3)} cm (${d1[1]} ${d1[2]})`);
  }
} finally { await s.close(); }
