// Opens exported .motion.json projects in headless editor tabs as the editor's Open does (api.setProject), plays them
// for two seconds of wall time and reports what the editor shows: name, fps, length, characters, notifies, the frame
// reached while playing, and page errors.   node _work/parterre/openplay.mjs <file.motion.json>...
import fs from 'node:fs'; import path from 'node:path';
import { Session } from '../../tools/session.mjs';
const files = process.argv.slice(2);
const s = await Session.start();
try {
  for (const f of files) {
    const sex = /Female/.test(f) ? 'Female' : 'Male', page = await s.tab(sex);
    const api = ''; await page.send('Page.bringToFront').catch(() => {});
    const r0 = await page.eval(`(() => { const r = window.__editor.api.setProject(${fs.readFileSync(f, 'utf8')}, { frame: 0 }); const p = window.__editor.app.project;
      return { ok: r && r.ok !== false, name: p.name, fps: p.fps, length: p.length, chars: p.chars.map(c => c.name), notifies: window.__editor.api.notifies().length }; })()`);
    const play = await page.eval(`(async () => { const e = window.__editor, a = e.api, app = e.app; const f0 = app.frame ?? app.time ?? 0;
      app.loop = false; const btn = document.querySelector('[data-icon="play"]'); if (btn) btn.click(); const hidden = document.hidden; const t0 = performance.now(); await new Promise(r => setTimeout(r, 2000)); const f1 = app.frame, sec = (performance.now() - t0) / 1000, was = app.playing;
      const b2 = document.querySelector('[data-icon="pause"]'); if (b2) b2.click(); return { button: !!btn, hidden, f0, f1, wall: +sec.toFixed(2), playingAfter2s: was }; })()`);
    if (play.f1 > 0) await page.screenshot(path.join(path.dirname(new URL(import.meta.url).pathname.slice(1)), 'play_' + path.basename(f, '.motion.json') + '.png'));
    const errs = page.console.filter(l => /^\[(error|exception)\]/.test(l));
    console.log(`${path.basename(f)} (${sex}): opened ${JSON.stringify(r0)}; play ${JSON.stringify(play)}; page errors ${errs.length}`);
  }
} finally { await s.close(); }
