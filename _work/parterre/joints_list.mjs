import fs from 'node:fs'; import path from 'node:path';
import { ANIM } from '../../tools/cdp.mjs';
import { Session } from '../../tools/session.mjs';
const f = path.join(ANIM, 'Branch', 'Match Flow', 'To_The_Starting_Line (Par Terre) (whistle)', 'Male', 'T_StartParTerre_BBottom_TopFromLeft.motion.json');
const s = await Session.start();
try {
  const page = await s.tab('Male');
  await page.eval(`window.__editor.api.setProject(${fs.readFileSync(f, 'utf8')}, { frame: 0 })`);
  const r = await page.eval(`(() => { const e = window.__editor, api = e.api, p = e.app.project; const pr = api.probe(p.length); return { len: p.length, fps: p.fps, keys: Object.keys(pr.chars[0].joints), j: pr.chars[0].joints, j1: pr.chars[1].joints }; })()`);
  console.log(r.len, r.fps, r.keys.join(' '));
  for (const k of ['pelvis','spine_01','spine_03','neck_01','head','hand_l','hand_r','thigh_l','calf_l','foot_l']) console.log(k, JSON.stringify(r.j[k]), JSON.stringify(r.j1[k]));
} finally { await s.close(); }
