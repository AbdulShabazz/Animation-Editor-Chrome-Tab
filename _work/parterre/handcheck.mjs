// Hands inside a body: in every frame of an exported clip, the wrist joint of each hand against capsules around the
// bones of both wrestlers (its own arm excluded). The radii are inner radii (a wrist inside them is inside the body
// for certain): trunk 10, head 8, upper arm 4.5, forearm 3.5, thigh 7, shin 5 cm (male; female x0.93).
//   node _work/parterre/handcheck.mjs <file.motion.json>... [--sex Male|Female]
import fs from 'node:fs'; import path from 'node:path';
import { Session } from '../../tools/session.mjs';
const args = process.argv.slice(2), files = args.filter(a => a.endsWith('.json'));
const SEG = [['pelvis', 'spine_01', 10, 'trunk'], ['spine_01', 'spine_02', 10, 'trunk'], ['spine_02', 'spine_03', 10, 'trunk'], ['spine_03', 'neck_01', 9, 'trunk'],
  ['neck_01', 'head', 6, 'neck'], ['head', 'head+', 8, 'head'],
  ['upperarm_l', 'lowerarm_l', 4.5, 'upperarm_l'], ['lowerarm_l', 'hand_l', 3.5, 'lowerarm_l'], ['upperarm_r', 'lowerarm_r', 4.5, 'upperarm_r'], ['lowerarm_r', 'hand_r', 3.5, 'lowerarm_r'],
  ['thigh_l', 'calf_l', 7, 'thigh_l'], ['calf_l', 'foot_l', 5, 'calf_l'], ['thigh_r', 'calf_r', 7, 'thigh_r'], ['calf_r', 'foot_r', 5, 'calf_r']];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function segDist(p, a, b) { const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1))); const q = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]; return Math.hypot(...sub(p, q)); }
const s = await Session.start();
try {
  for (const f of files) {
    const sex = /Female/.test(f) ? 'Female' : 'Male', k = sex === 'Female' ? 0.93 : 1;
    const page = await s.tab(sex);
    await page.eval(`window.__editor.api.setProject(${fs.readFileSync(f, 'utf8')}, { frame: 0 })`);
    const F = await page.eval(`(() => { const e = window.__editor, api = e.api, p = e.app.project, out = []; for (let f = 0; f <= p.length; f++) out.push(api.probe(f).chars.map(c => c.joints)); return out; })()`);
    let worst = { d: -1e9 }, frames = 0;
    F.forEach((chars, fi) => {
      let any = false;
      chars.forEach((J, ci) => {
        for (const hand of ['hand_l', 'hand_r']) {
          const side = hand.slice(-1), w = J[hand], fa = sub(w, J['lowerarm_' + side]), fl = Math.hypot(...fa) || 1;
          for (const [pt, p] of [['wrist', w], ['palm', [w[0] + fa[0] / fl * 7 * k, w[1] + fa[1] / fl * 7 * k, w[2] + fa[2] / fl * 7 * k]]]) {
          chars.forEach((K, cj) => {
            const head2 = (() => { const n = K.neck_01, h = K.head, d = sub(h, n), l = Math.hypot(...d) || 1; return [h[0] + d[0] / l * 9, h[1] + d[1] / l * 9, h[2] + d[2] / l * 9]; })();
            for (const [a, b, r, name] of SEG) {
              if (cj === ci && (name === 'upperarm_' + side || name === 'lowerarm_' + side)) continue;
              const pa = K[a], pb = b === 'head+' ? head2 : K[b];
              const pen = r * k - segDist(p, pa, pb);
              if (pen > 0) { any = true; if (process.argv.includes('--list')) (globalThis.L ||= []).push(`${fi}:${'AB'[ci]} ${hand} ${pt} in ${'AB'[cj]} ${name} ${pen.toFixed(1)}`); }
              if (pen > worst.d) worst = { d: pen, f: fi, who: 'AB'[ci], hand: hand + ' ' + pt, in: 'AB'[cj] + ' ' + name };
            }
          });
          }
        }
      });
      if (any) frames++;
    });
    if (globalThis.L) { const g = {}; for (const x of globalThis.L) { const [fr, rest] = x.split(/:(.*)/s); const key = rest.replace(/ [-0-9.]+$/, ''); (g[key] ||= []).push(+fr); } for (const [kk, fr] of Object.entries(g)) { const dd = globalThis.L.filter(x => x.split(/:(.*)/s)[1].replace(/ [-0-9.]+$/, "") === kk).map(x => +x.split(" ").pop()); console.log("   ", kk, Math.min(...fr) + "-" + Math.max(...fr), fr.length, "max " + Math.max(...dd).toFixed(1) + " cm"); } globalThis.L = []; }
    console.log(`${path.basename(f)} ${sex}: ${F.length} frames, frames with a wrist or palm inside a body ${frames}; deepest ${worst.d.toFixed(2)} cm (frame ${worst.f}, ${worst.who} ${worst.hand} in ${worst.in})`);
  }
} finally { await s.close(); }
