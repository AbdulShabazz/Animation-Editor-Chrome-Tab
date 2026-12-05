// Checks of editor/ext/mscript-merge.js (Motion Script: the user's text survives a change made elsewhere), in Node:
//   node tools/tests/mscript_merge.mjs [--all [--every <n>]] [--verbose]
// A decompiled library clip gets comments, blank lines, a re-ordered statement and its own layout; then the project
// is changed as the editor would change it (a key moved, added on an old and on a new frame, deleted; a marker
// added, renamed and moved; a notify; a grip that ends later; the fps with the frames kept and with the duration
// kept; the length; the chain cards; a named position broken; a whole key frame deleted) and merge() must give a
// script that compiles to the new project exactly, keeps every comment of the user (but the one after a statement
// that the change deletes) and changes only the lines of the change. Texts in the user's own words (a move with a
// duration, a relative move typed into the absolute script) fall back to whole time blocks, and a text that cannot
// be kept at all to the decompiled script. The command line (`node tools/mscript.mjs decompile --keep`) is run once.
// --all runs the edits over every clip of Branch/ (about twelve minutes; --every 10 takes each tenth clip). Prints
// one PASS or FAIL line per check. MOTION_WORK: folder for the two files of the command-line check (default: the
// system's temporary folder).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ANIM = path.resolve(HERE, '..', '..');
const require = createRequire(import.meta.url);
const MScript = require(path.join(ANIM, 'editor', 'ext', 'mscript-core.js'));
const Merge = require(path.join(ANIM, 'editor', 'ext', 'mscript-merge.js'));
const poses = require(path.join(ANIM, 'editor', 'ext', 'mscript-poses.js'));
const ALL = process.argv.includes('--all'), VERBOSE = process.argv.includes('--verbose');
const EVERY = process.argv.includes('--every') ? Math.max(1, +process.argv[process.argv.indexOf('--every') + 1] || 1) : 1;
const CLIP = 'Branch/Single Leg Series/Knee Tap Left Success/Male/T_KneeTap_L_S.motion.json';
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ANIM, rel), 'utf8'));
const clone = v => JSON.parse(JSON.stringify(v));
const rigOf = sex => { const r = readJson(`tools/rigs/rig_${sex.toLowerCase()}.json`); return { restPelvis: r.restPelvis, shoulder: r.rest.upperarm_l, hip: r.rest.thigh_l, arm: r.arm[0] + r.arm[1], leg: r.leg[0] + r.leg[1], ankle: r.ankleH || 14 }; };
const RIGS = { Male: rigOf('Male'), Female: rigOf('Female') };
const optsFor = p => { const r = RIGS[MScript.rigOfProject(p)]; return { poses, rigs: { A: r, B: r } }; };

let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };

// ---- the user's text: the decompiled clip with comments, blank lines, a re-ordered statement, a statement split in two
function decorate(text) {
  // a re-ordered pair: the statements of A and of B of one time block change places
  const sc = Merge.scan(text);
  const plain = S => S && !sc.atoms[S.atoms[0]].time && /^[AB]\.(?!\w+\.(snapTo|release)$)/.test(sc.atoms[S.atoms[0]].head) && S.alone;
  let swapped = false;
  for (let i = Math.floor(sc.stmts.length / 3); i + 1 < sc.stmts.length && !swapped; i++) {
    const a = sc.stmts[i], b = sc.stmts[i + 1];
    if (!plain(a) || !plain(b) || sc.atoms[a.atoms[0]].blk !== sc.atoms[b.atoms[0]].blk || sc.atoms[a.atoms[0]].head[0] === sc.atoms[b.atoms[0]].head[0]) continue;
    if (a.atoms.concat(b.atoms).some(j => /snapTo|release/.test(sc.atoms[j].head))) continue;
    text = text.slice(0, a.ls) + text.slice(b.ls, b.le) + '   // (mine) B first\n' + text.slice(a.ls, a.le) + text.slice(b.le);
    swapped = true;
  }
  const lines = text.split('\n');
  const out = ['// NOTES (mine): keep the hips low through the tap', ''];
  let blocks = 0, split = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^(delay|atFrame)\(/.test(l)) {
      blocks++;
      if (blocks % 3 === 1) { out.push(''); out.push(`// (mine) block ${blocks}: what happens here`); }
      out.push(l);
      continue;
    }
    if (!split && /^[AB]\.\w+\.\w+\([^)]*\) \+ /.test(l) && blocks > 2 && !l.includes('(mine)')) {
      // the first term on its own line, with a comment
      const k = l.indexOf(' + ');
      out.push(l.slice(0, k) + '   // (mine) the first move'); out.push('  + ' + l.slice(k + 3)); split = true; continue;
    }
    if (/^[AB]\.pelvis\.to\(/.test(l) && blocks % 4 === 2 && !l.includes('(mine)')) { out.push(l + '   // (mine) hips'); continue; }
    out.push(l);
  }
  return { text: out.join('\n'), swapped, split };
}
const myComments = text => (text.match(/\/\/ (?:NOTES )?\(mine\)[^\n]*/g) || []);
// the lines of b that are not in a, and of a not in b (a multiset difference: moved lines do not count)
function lineDiff(a, b) {
  const count = new Map();
  for (const l of a.split('\n')) count.set(l, (count.get(l) || 0) + 1);
  const added = [];
  for (const l of b.split('\n')) { const n = count.get(l) || 0; if (n) count.set(l, n - 1); else added.push(l); }
  const removed = [];
  for (const [l, n] of count) for (let i = 0; i < n; i++) removed.push(l);
  return { added, removed };
}

// ---- changes made elsewhere
const keyed = (p, ci, ch) => p.chars[ci].channels[ch] && p.chars[ci].channels[ch].keys;
const midKey = (p, ci, ch) => { const k = keyed(p, ci, ch); return k && k.length > 2 ? k[Math.floor(k.length / 2)] : null; };
const framesOf = p => { const s = new Set(); for (const c of p.chars) for (const ch of Object.values(c.channels)) for (const k of ch.keys || []) s.add(k.f); return [...s].sort((a, b) => a - b); };
const EDITS = {
  'a key moved': p => { const k = midKey(p, 0, 'hand_r.pos'); if (!k) return false; k.v = [k.v[0] + 5, k.v[1], k.v[2] - 3]; },
  'a key added on a key frame': p => {
    const fr = framesOf(p), ch = keyed(p, 1, 'head.rot'); if (!ch) return false;
    const f = fr.find(x => x > 0 && !ch.some(k => k.f === x)); if (f === undefined) return false;
    ch.push({ f, v: [11, -7, 3] }); ch.sort((a, b) => a.f - b.f);
  },
  'a key added on a new frame': p => {
    const fr = framesOf(p), ch = keyed(p, 0, 'torso.rot'); if (!ch) return false;
    let f = -1; for (let i = 1; i < fr.length; i++) if (fr[i] - fr[i - 1] >= 2 && Number.isInteger(fr[i - 1])) { f = fr[i - 1] + 1; if (i > fr.length / 2) break; }
    if (f < 0) return false;
    ch.push({ f, v: [9, 4, -2] }); ch.sort((a, b) => a.f - b.f);
  },
  'a key deleted': p => { const ch = keyed(p, 1, 'pelvis.rot'); if (!ch || ch.length < 3) return false; ch.splice(Math.floor(ch.length / 2), 1); },
  'a whole key frame deleted': p => {
    const fr = framesOf(p); if (fr.length < 4) return false;
    const f = fr[Math.floor(fr.length / 2)];
    for (const c of p.chars) for (const ch of Object.values(c.channels)) if (ch.keys) ch.keys = ch.keys.filter(k => k.f !== f);
  },
  'a marker added': p => { (p.markers = p.markers || []).push({ id: 'm_test_1', f: framesOf(p)[2], name: 'Mark from the timeline', kind: 'event' }); },
  'a marker renamed': p => { if (!(p.markers || []).length) return false; p.markers[0].name += ' (renamed)'; },
  'a marker moved': p => { if (!(p.markers || []).length) return false; const m = p.markers[p.markers.length - 1]; m.f = m.f > 3 ? m.f - 3 : m.f + 3; },
  'a notify added': p => { (p.notifies = p.notifies || []).push({ id: 'n_test_1', f: Math.min(12, p.length), dur: 0, name: 'Whistle', track: 'Events', class: '', payload: { label: 'Whistle' }, color: '#4db6e6' }); },
  'a grip ends later': p => { const c = (p.contacts || []).find(x => x.type === 'grip' && x.end > x.start && x.end + 2 <= p.length); if (!c) return false; c.end += 2; },
  'the fps, the frames kept': p => { p.fps = p.fps === 60 ? 30 : 60; },
  'the fps, the duration kept': p => {
    p.fps *= 2; p.length *= 2;
    for (const c of p.chars) for (const ch of Object.values(c.channels)) for (const k of ch.keys || []) k.f *= 2;
    for (const c of p.contacts || []) for (const k of ['start', 'end', 'blendIn', 'blendOut', 'captureAt']) if (typeof c[k] === 'number') c[k] *= 2;
    for (const m of p.markers || []) m.f *= 2;
    for (const n of p.notifies || []) { n.f *= 2; n.dur *= 2; }
  },
  'the clip is longer': p => { p.length += 12; },
  'the chain cards': p => { p.chain = [{ id: 'card1', clip: 'T_Next', at: p.length }]; },
  'a named position broken': p => { const k = keyed(p, 0, 'hand_l.pos'); if (!k) return false; k[0].v = [k[0].v[0] + 4, k[0].v[1], k[0].v[2]]; },
  'the clip renamed': p => { p.name += '_v2'; },
  'solved offsets of a grip': p => { const c = (p.contacts || []).find(x => x.type === 'grip' && x.off); if (!c) return false; c.off = c.off.map(v => +(v + 0.25).toFixed(3)); },
};
// the lines a change may touch at most (without the lines of extras, which the statements do not show)
const BUDGET = { 'the fps, the frames kept': Infinity, 'the fps, the duration kept': Infinity, 'a whole key frame deleted': 60, 'a named position broken': 16 };

function runEdit(name, base, T, opts, { quiet = false, relative = false } = {}) {
  const p = clone(base);
  if (EDITS[name](p) === false) return null;
  const t0 = performance.now();
  const r = Merge.merge(T, p, { ...opts, relative });
  const ms = performance.now() - t0;
  const c = MScript.compile(r.text, { ...opts, base: p });
  const exact = c.ok && MScript.canon(c.project) === MScript.canon(p);
  const before = myComments(T), after = myComments(r.text);
  const kept = before.filter(x => after.includes(x)).length;
  // a comment after a statement goes with the statement when the change deletes it; a comment line never goes
  const tLines = new Set(T.split(/\n/).map(l => l.trim()));
  const lostLines = before.filter(x => !after.includes(x) && tLines.has(x)).length;
  const d = lineDiff(T, r.text);
  const code = l => !/^\s*(\/\/|$)/.test(l) && !/^(extras\(|\s|\}\)|\]|clip\()/.test(l);
  const touched = d.added.filter(code).length + d.removed.filter(code).length;
  return { name, r, exact, kept, lostLines, comments: before.length, touched, d, ms, p };
}

// ================================================================== the checks on one clip
{
  const base = readJson(CLIP), opts = optsFor(base);
  const D = MScript.decompile(base, { poses }).text;
  const dec = decorate(D), T = dec.text;
  const cT = MScript.compile(T, { ...opts, base });
  ok('the decorated text (comments, blank lines, a moved statement, a split statement) still compiles to the clip', cT.ok && MScript.canon(cT.project) === MScript.canon(base) && dec.swapped && dec.split,
    `${T.split('\n').length} lines, ${myComments(T).length} comments of the user`);
  {
    const r = Merge.merge(T, base, opts);
    ok('nothing changed: the text is returned as it is', r.level === 'same' && r.text === T && r.verified);
  }
  for (const name of Object.keys(EDITS)) {
    const x = runEdit(name, base, T, opts);
    if (!x) { ok(`${name}: applies to this clip`, false); continue; }
    const budget = BUDGET[name] === undefined ? 8 : BUDGET[name];
    ok(`${name}: the merged text compiles to the new project, keeps the comments and changes only what changed`,
      x.exact && x.r.verified && x.r.level === 'statement' && x.kept === x.comments && x.touched <= budget,
      `level ${x.r.level}, ${x.kept}/${x.comments} comments, ${x.touched} code lines touched (+${x.d.added.length} -${x.d.removed.length} lines), ${x.ms.toFixed(0)} ms`);
    if (VERBOSE) { for (const l of x.d.removed.slice(0, 6)) console.log('    - ' + l.slice(0, 150)); for (const l of x.d.added.slice(0, 6)) console.log('    + ' + l.slice(0, 150)); }
  }
  // the exact lines of one change
  {
    const x = runEdit('a key moved', base, T, opts);
    const k = midKey(x.p, 0, 'hand_r.pos');
    const line = x.d.added.find(l => /A\.hand_r\.to\(/.test(l)) || '';
    ok('a key moved: one line differs, and it has the new values', x.d.added.length === 1 && x.d.removed.length === 1 && line.includes(`A.hand_r.to(${[k.v[2], k.v[0], k.v[1]].join(', ')}`), `${x.d.removed[0].slice(0, 70)} ... -> ${line.slice(0, 70)} ...`);
    const y = runEdit('a marker added', base, T, opts);
    ok('a marker added on a key frame: one new line with mark(), the ids of extras follow', y.d.added.some(l => l.startsWith("mark('Mark from the timeline')")) && y.d.added.filter(l => !/^\s/.test(l) && !/^mark\(/.test(l)).length === 0 && y.d.removed.every(l => /^\s/.test(l)), y.d.added.map(l => l.trim().slice(0, 60)).join(' | '));
    const z = runEdit('the chain cards', base, T, opts);
    ok('the chain cards: only lines of extras differ', z.d.added.every(l => /^\s|^extras|^\}\)/.test(l)) && z.d.removed.every(l => /^\s|^extras|^\}\)/.test(l)) && z.r.text.slice(0, z.r.text.indexOf('extras(')) === T.slice(0, T.indexOf('extras(')), `+${z.d.added.length} -${z.d.removed.length} lines`);
    const w = runEdit('the fps, the duration kept', base, T, opts);
    ok('the fps with the duration kept: clip() and the comments of the block headers follow, the statements stay', w.d.added.filter(l => !/^(clip\(|delay\(|\/\/)/.test(l)).length === 0 && /clip\('T_KneeTap_L_S', \{ fps: 120/.test(w.r.text) && /\/\/ ---- 1600 ms · f192/.test(w.r.text),
      `+${w.d.added.length} lines: ${w.d.added.slice(0, 2).map(l => l.slice(0, 50)).join(' | ')}`);
  }
  // the caret follows the text
  {
    const x = runEdit('a key added on a new frame', base, T, opts);
    const at = T.indexOf('end()'), to = Merge.mapOffset(x.r.edits, at);
    ok('the edits of a merge map an offset of the old text to the new text', x.r.text.slice(to, to + 5) === 'end()' && to > at, `end() at ${at} -> ${to}`);
  }
  // twice in a row, then back: undo of the change gives a text that says the first project again
  {
    const a = runEdit('a key moved', base, T, opts), b = Merge.merge(a.r.text, base, opts);
    ok('the change taken back: the text returns to the user\'s text', b.verified && b.level === 'statement' && b.text === T, `level ${b.level}, ${lineDiff(T, b.text).added.length} lines differ`);
  }
  // the Relative view
  {
    const Dr = MScript.decompile(base, { poses, relative: true }).text, Tr = decorate(Dr).text;
    const x = runEdit('a key moved', base, Tr, opts, { relative: true });
    ok('the Relative view: a key moved changes its push() and the one after it', x.exact && x.r.level === 'statement' && x.kept === x.comments && x.touched <= 4 && /\.push\(/.test(x.d.added.join('\n')), `level ${x.r.level}, ${x.touched} code lines touched`);
    const v = Merge.merge(T, base, { ...opts, relative: true, oldRelative: false });
    const cv = MScript.compile(v.text, { ...opts, base });
    ok('a switch of the view keeps the comments and the layout', v.verified && v.level === 'statement' && cv.ok && MScript.canon(cv.project) === MScript.canon(base) && myComments(v.text).length === myComments(T).length && /\.push\(/.test(v.text) && /\.rotBy\(/.test(v.text),
      `level ${v.level}, ${myComments(v.text).length} comments, ${(v.text.match(/\.push\(/g) || []).length} push`);
    const back = Merge.merge(v.text, base, { ...opts, relative: false, oldRelative: true });
    ok('and back to Absolute gives the text again', back.verified && back.text === T, `level ${back.level}`);
  }

  // ---- the user's own words
  // a duration on a move: the statement keys two frames; a change of the later key cannot be patched into it
  {
    const lines = T.split('\n');
    const i = lines.findIndex(l => /^delay\(/.test(l) && / f14\b/.test(l));
    // the statement runs on frame 10 and advances the cursor by 50 ms: the next block is set with at()
    lines[i] = 'at(233)   // (mine) 233 ms';
    const T2 = [...lines.slice(0, i), '// (mine) the look, in my words', "B.head.rot(-20, 12, 0, { ms: 50, ease: 'inOut' })   // (mine) look", ...lines.slice(i)].join('\n');
    const c2 = MScript.compile(T2, { ...opts, base });
    ok('a text with a move that takes 50 ms compiles', c2.ok, c2.ok ? '' : c2.errors.map(e => `L${e.line} ${e.msg}`).join('; '));
    if (c2.ok) {
      const P2 = c2.project;
      // elsewhere: far from the statement
      const far = clone(P2); { const k = keyed(far, 0, 'hand_r.pos'); const kk = k[k.length - 2]; kk.v = [kk.v[0] + 2, kk.v[1], kk.v[2]]; }
      const a = Merge.merge(T2, far, opts), ca = MScript.compile(a.text, { ...opts, base: far });
      ok('a change far from it leaves the user\'s statement alone', a.verified && a.level === 'statement' && ca.ok && MScript.canon(ca.project) === MScript.canon(far) && a.text.includes("B.head.rot(-20, 12, 0, { ms: 50, ease: 'inOut' })   // (mine) look") && a.text.includes('at(233)   // (mine) 233 ms'),
        `level ${a.level}, ${lineDiff(T2, a.text).added.length} lines new`);
      // the key that the statement made is moved
      const near = clone(P2); { const k = keyed(near, 1, 'head.rot').find(x => x.v[0] === -20 && x.v[1] === 12); k.v = [-25, 12, 0]; }
      const b = Merge.merge(T2, near, opts), cb = MScript.compile(b.text, { ...opts, base: near });
      const keptB = myComments(T2).filter(x => myComments(b.text).includes(x)).length;
      ok('a change of the key it made: the time blocks around it are rewritten, the rest of the text stays', b.verified && b.level === 'block' && cb.ok && MScript.canon(cb.project) === MScript.canon(near) && keptB >= myComments(T2).length - 4 && b.text.includes('// NOTES (mine)'),
        `level ${b.level}, ${keptB}/${myComments(T2).length} comments kept, ${lineDiff(T2, b.text).added.length} lines new`);
    }
  }
  // a relative move typed into the absolute script depends on the key before it
  {
    const k = keyed(base, 0, 'hand_r.pos'), i = Math.floor(k.length / 2), prev = k[i - 1], cur = k[i + 1];
    const own = v => [v[2], v[0], v[1]];
    const curLine = `A.hand_r.to(${own(cur.v).join(', ')}`;
    const at = T.indexOf(curLine), end = T.indexOf(')', at);
    const d = own(cur.v).map((x, n) => MScript.dsub(x, own(k[i].v)[n]));
    const optsText = T.slice(at + curLine.length, end);
    const T3 = T.slice(0, at) + `A.hand_r.push(${d.join(', ')}${optsText}` + T.slice(end);
    const c3 = MScript.compile(T3, { ...opts, base });
    ok('a text with a push() typed into the absolute script says the same clip', at > 0 && c3.ok && MScript.canon(c3.project) === MScript.canon(base), `A.hand_r.push(${d.join(', ')}) on frame ${cur.f}`);
    const x = runEdit('a key moved', base, T3, opts);           // moves the key before the push
    ok('the key before the push() is moved: the block of the push is rewritten, the result is exact', x.exact && x.r.verified && (x.r.level === 'block' || x.r.level === 'statement') && x.kept >= x.comments - 3, `level ${x.r.level}, ${x.kept}/${x.comments} comments`);
    void prev;
  }
  // nothing to keep
  {
    const other = readJson('Branch/Collar Tie Series/Collar Tie Left Fail/Male/T_CollarTieUp_L_F.motion.json');
    const r = Merge.merge(T, other, optsFor(other));
    ok('another clip: the script is written anew', r.level === 'full' && r.verified && r.text === MScript.decompile(other, { poses }).text, `level ${r.level}`);
    const broken = Merge.merge(T + '\nA.hand_r.to(', base, opts);
    ok('a text with an error cannot be merged: the script is written anew', broken.level === 'full' && broken.verified && broken.text === D);
    const none = Merge.merge(T, (() => { const p = clone(base); EDITS['a key moved'](p); return p; })(), { ...opts, maxLevel: 'statement' });
    ok('maxLevel "statement" returns the patch or nothing', none && none.level === 'statement');
    // the header fallback: a text whose blocks cannot be told apart (time runs back) and whose change cannot be patched
    const lines = T.split('\n'), e = lines.findIndex(l => l.startsWith('end()'));
    const ch = ['head.rot', 'torso.rot', 'pelvis.rot'].find(id => (keyed(base, 0, id) || []).some((k, i, ks) => i > 0 && i < ks.length - 1 && ks[i - 1].e === undefined && k.e === undefined));
    const ks = keyed(base, 0, ch), ki = ks.findIndex((k, i) => i > 0 && i < ks.length - 1 && ks[i - 1].e === undefined && k.e === undefined), k0 = ks[ki];
    const T4 = [...lines.slice(0, e), `atFrame(${k0.f})`, `A.${ch}(${k0.v.join(', ')})   // (mine) again, later in the text`, `atFrame(${base.length})`, ...lines.slice(e)].join('\n');
    const c4 = MScript.compile(T4, { ...opts, base });
    const p4 = clone(base); keyed(p4, 0, ch)[ki].v = [k0.v[0] + 6, k0.v[1], k0.v[2]];
    const r4 = Merge.merge(T4, p4, opts), c5 = MScript.compile(r4.text, { ...opts, base: p4 });
    ok('a change that neither the patch nor the blocks can take: the whole script is new and the user\'s first comment lines stay', c4.ok && MScript.canon(c4.project) === MScript.canon(base) && r4.verified && r4.level === 'header' && c5.ok && MScript.canon(c5.project) === MScript.canon(p4) && r4.text.startsWith('// NOTES (mine)'),
      `level ${r4.level}; first line "${r4.text.split('\n')[0]}"; the key of ${ch} on frame ${k0.f} twice in the text`);
  }
}

// ================================================================== the command line
{
  const dir = fs.mkdtempSync(path.join(process.env.MOTION_WORK && fs.existsSync(process.env.MOTION_WORK) ? process.env.MOTION_WORK : os.tmpdir(), 'mscript-merge-'));
  try {
    const base = readJson(CLIP), p = clone(base);
    const T = decorate(MScript.decompile(base, { poses, source: 'clip.motion.json' }).text).text;
    EDITS['a key moved'](p); EDITS['a marker added'](p);
    fs.writeFileSync(path.join(dir, 'old.ms'), T);
    fs.writeFileSync(path.join(dir, 'clip.motion.json'), JSON.stringify(p));
    const run = spawnSync(process.execPath, [path.join(ANIM, 'tools', 'mscript.mjs'), 'decompile', path.join(dir, 'clip.motion.json'), '--keep', path.join(dir, 'old.ms'), '--out', path.join(dir, 'new.ms')], { encoding: 'utf8' });
    const out = fs.existsSync(path.join(dir, 'new.ms')) ? fs.readFileSync(path.join(dir, 'new.ms'), 'utf8') : '';
    const c = MScript.compile(out, { ...optsFor(p), base: p }), d = lineDiff(T, out);
    ok('node tools/mscript.mjs decompile <clip> --keep <old>.ms: the script file keeps its comments and compiles to the clip', run.status === 0 && /the changed statements were rewritten/.test(run.stderr) && c.ok && MScript.canon(c.project) === MScript.canon(p) && myComments(out).length === myComments(T).length && d.added.length <= 5 && d.added.some(l => l.startsWith("mark('Mark from the timeline')")) && d.added.some(l => l.includes('A.hand_r.to(')),
      `exit ${run.status}; ${run.stderr.trim().split(': ').pop()}; ${d.added.length} lines new`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// ================================================================== every clip of the library
if (ALL) {
  const files = [];
  (function walk(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) walk(f); else if (e.name.endsWith('.motion.json')) files.push(f); } })(path.join(ANIM, 'Branch'));
  const levels = {}, bad = [];
  let runs = 0, lost = 0, slow = 0, clips = 0;
  for (const [n, f] of files.entries()) {
    if (n % EVERY) continue;
    clips++;
    const base = JSON.parse(fs.readFileSync(f, 'utf8')), opts = optsFor(base);
    const T = decorate(MScript.decompile(base, { poses }).text).text;
    const cT = MScript.compile(T, { ...opts, base });
    if (!cT.ok || MScript.canon(cT.project) !== MScript.canon(base)) { bad.push(`${path.basename(f)}: the decorated text differs`); continue; }
    for (const name of Object.keys(EDITS)) {
      const x = runEdit(name, base, T, opts, { quiet: true });
      if (!x) continue;
      runs++;
      levels[x.r.level] = (levels[x.r.level] || 0) + 1;
      if (!x.exact || !x.r.verified) bad.push(`${path.basename(f)}: ${name}: not exact (level ${x.r.level})`);
      else if (x.r.level !== 'statement' && x.r.level !== 'same') bad.push(`${path.basename(f)}: ${name}: level ${x.r.level}`);
      else if (x.lostLines || x.comments - x.kept > (/deleted/.test(name) ? 2 : 0)) { lost++; bad.push(`${path.basename(f)}: ${name}: ${x.comments - x.kept} comments lost (${x.lostLines} comment lines)`); }
      if (x.ms > 400) slow++;
    }
  }
  ok(`${clips} of the ${files.length} clips of Branch/: every change merges exactly, at the statement level, with the comments kept (but those after a deleted statement)`, bad.length === 0 && runs > 0, `${runs} merges, levels ${JSON.stringify(levels)}, ${slow} slower than 400 ms${bad.length ? '\n  ' + bad.slice(0, 20).join('\n  ') : ''}`);
}

console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
