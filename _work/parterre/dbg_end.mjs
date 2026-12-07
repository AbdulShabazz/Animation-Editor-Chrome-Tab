import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { ANIM } from '../../tools/cdp.mjs';
import { Session, applyClip } from '../../tools/session.mjs';
import { buildMove } from '../../tools/dsl.mjs';
const s = await Session.start();
try {
  const page = await s.tab('Male');
  const idleFile = path.join(ANIM, 'Branch', 'Match Flow', 'Position idles', 'PARTERRE', 'Male', 'S_PARTERRE.motion.json');
  await page.eval(`window.__editor.api.setProject(${fs.readFileSync(idleFile, 'utf8')}, { frame: 0 })`);
  const ref = await page.eval(`window.__editor.api.probe(0).chars.map(c => c.joints)`);
  const m = await import(pathToFileURL(path.join(ANIM, 'moves', 'starts', 'StartParTerre_BBottom_TopFromLeft.mjs')).href);
  await applyClip(page, buildMove(m.default, 'Male').C);
  await page.eval('window.__editor.api.setTiming({ fps: 60, keep: "duration" })');
  const L = await page.eval('window.__editor.app.project.length');
  for (const f of [L, L - 1, L - 4, L - 6, L - 10]) {
    const got = await page.eval(`window.__editor.api.probe(${f}).chars.map(c => c.joints)`);
    let worst = [-1];
    for (const ci of [0, 1]) for (const j in got[ci]) { const a = got[ci][j], b = ref[ci][j]; const x = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (x > worst[0]) worst = [x, 'AB'[ci], j, a.map(v => v.toFixed(4)), b.map(v => v.toFixed(4))]; }
    console.log('frame', f, JSON.stringify(worst));
  }
} finally { await s.close(); }
