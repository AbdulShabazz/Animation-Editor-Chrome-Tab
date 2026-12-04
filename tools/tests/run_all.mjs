// Runs every headless check suite of the Motion Editor, one after the other:
//   node tools/tests/run_all.mjs [name ...]
//
//   MOTION_BROWSER   Chrome or Edge executable (see tools/cdp.mjs)
//   MOTION_PORT      first DevTools port; suite n uses MOTION_PORT + n (default 9500)
//   MOTION_WORK      folder for browser profiles, screenshots and logs (default <repository>/_work);
//                    each suite works in its own subfolder <MOTION_WORK>/<suite>
//
// Names select suites (for example `node tools/tests/run_all.mjs tracks history`). The output is one
// summary line per suite; the full output of each suite is in <MOTION_WORK>/<suite>.log. The exit code is
// 1 when any suite fails.
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ANIM = path.resolve(here, '..', '..');
const WORK = process.env.MOTION_WORK || path.join(ANIM, '_work');
const PORT = +(process.env.MOTION_PORT || 9500);
const SUITES = ['editor_checks', 'editor_checks_12', 'checks_tracks', 'checks_history', 'checks_drivers', 'checks_notifies', 'checks_timing', 'checks_cliplist', 'checks_quickload', 'checks_dropload', 'checks_anchor', 'checks_chain', 'checks_footlock', 'checks_matcheck', 'checks_windowlane', 'checks_mscript', 'checks_jointgizmo'];

const wanted = process.argv.slice(2);
const list = wanted.length ? SUITES.filter(s => wanted.some(w => s === w || s === 'checks_' + w || s.endsWith(w))) : SUITES;
if (!list.length) { console.error(`No suite matches ${wanted.join(' ')}. Suites: ${SUITES.join(', ')}`); process.exit(2); }
fs.mkdirSync(WORK, { recursive: true });

let failedSuites = 0;
for (const [i, name] of list.entries()) {
  const log = path.join(WORK, name + '.log'), out = fs.createWriteStream(log);
  const started = Date.now();
  const env = { ...process.env, MOTION_PORT: String(PORT + i + 1), MOTION_WORK: path.join(WORK, name) };
  const code = await new Promise(resolve => {
    const child = spawn(process.execPath, [path.join(here, name + '.mjs')], { cwd: ANIM, env });
    child.stdout.pipe(out, { end: false }); child.stderr.pipe(out, { end: false });
    child.on('close', c => resolve(c === null ? 1 : c));
  });
  out.end();
  const text = fs.readFileSync(log, 'utf8');
  const pass = (text.match(/^PASS /gm) || []).length, fail = (text.match(/^FAIL /gm) || []).length;
  if (code !== 0) failedSuites++;
  console.log(`${code === 0 ? 'PASS' : 'FAIL'} ${name.padEnd(17)} ${String(pass).padStart(3)} passed, ${fail} failed, exit ${code}, ${Math.round((Date.now() - started) / 1000)} s   ${log}`);
}
console.log(failedSuites ? `${failedSuites} of ${list.length} suites failed` : `all ${list.length} suites passed`);
process.exit(failedSuites ? 1 : 0);
