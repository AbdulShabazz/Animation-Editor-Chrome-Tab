#!/usr/bin/env node
// Tie cues (TODO.md 2.6, "Entries from the tie position"): what each wrestler shows in the tie, as notify states named like
// gameplay tags, on the tie loops and the tie clips of the tie series. The game reads the active states of the clips each
// wrestler plays (as for the neutral cues) and picks the entry from the tie with the TIE tables of 2.6.
//
//   node tools/tie_cues.mjs [--spec <id,id>] [--dry]
//
// Writes tools/tie_states.mjs (tools/dsl.mjs adds the states to the specs; the export writes them into the clips) and
// _work/tie_cues.md (the table). --spec prints the measured ranges of those specs and writes nothing; --dry writes only
// the table.
//
// The tags (both wrestlers, each on his own sequence; one track per kind):
//   Cue.Tie.Weight.Push / .Still / .Pull   track Cues_TieWeight   measured: the hips toward the opponent faster than
//                                          0.15 m/s (Push) or away from him (Pull), else Still; dead band 0.05 m/s
//   Cue.Tie.Arm.CollarHead                 track Cues_TieArm      authored: head up, a hand on the opponent's collar (TIE)
//   Cue.Tie.Arm.Underhook                                         an arm under the opponent's arm (OVER_UNDER, UNDERHOOK)
//   Cue.Tie.Arm.Extended                                          an arm extended high, overreaching
//   Cue.Tie.Arm.Posting                                           an arm extended, the hand posted on the opponent's
//                                                                 shoulder or head
//   Cue.Tie.Arm.ElbowOut                                          the elbows flared out over the top (DOUBLE_UNDERHOOK's
//                                                                 B, INSIDE_TIE's B, OUTSIDE_TIE's A)
//   Cue.Tie.Arm.WristFree                                         a wrist free to be taken (no grip of either wrestler
//                                                                 on it, the hand not on the opponent)
//   Cue.Level.Upright / .Low               track Cues_Level       measured: Low when the trunk leans 35 degrees or more
//                                                                 and the head is at the opponent's chest or lower;
//                                                                 dead band 5 degrees
//   Cue.Stance.Lead.Left / .Lead.Right / Cue.Stance.Square        track Cues_Stance (measured: the lead foot is the one
//                                                                 nearer the opponent; Square when the ankles are level
//                                                                 within 15 cm along the line to him; dead band 5 cm)
// The arm cues are authored per clip below (from the position the clip is in on those frames); weight, level and stance are
// measured on the baked 60 fps clip of each rig on the frames of the tie (`span`). Runs shorter than 0.1 s are merged into
// the run before them. A mirror image exchanges Left and Right in the names (tools/branch.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ANIM } from './cdp.mjs';
import { Session, applyClip } from './session.mjs';
import { buildMove } from './dsl.mjs';

const argv = process.argv.slice(2), opt = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); opt[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; }

// Per spec: `span` (the frames in the tie, spec frames: all = every clip of the spec, S / F / C per clip) and `arms`
// ([first, last, tag, wrestler]). Tags are written without the prefix Cue.Tie.Arm.
const CH = 'CollarHead', UH = 'Underhook', EO = 'ElbowOut', PO = 'Posting';
export const TIE_TABLE = {
  // NEUTRAL -> TIE: A's grip on the collar, then B's answer; the Fail is a block in neutral
  CollarTieUp: { span: { S: [[23, 67]] }, arms: { S: [[23, 67, CH, 'A'], [30, 67, CH, 'B']] } },
  // TIE -> ELBOW_TIE: A's right hand leaves the collar for B's elbow, the left hand keeps the collar
  ElbowTie: { span: { all: [[0, 12]], S: [[12, 38]], F: [[12, 22]] }, arms: { all: [[0, 8, CH, 'A'], [0, 12, CH, 'B']], S: [[8, 38, CH, 'A']], F: [[8, 15, CH, 'A']] } },
  // NEUTRAL -> INSIDE_TIE (Fail: OUTSIDE_TIE): the arms of the wrestler outside are pushed open, the elbows flared
  InsideTie: { span: { S: [[22, 38]], F: [[23, 36]] }, arms: { S: [[22, 38, EO, 'B']], F: [[23, 36, EO, 'A']] } },
  OutsideToInsideTie: { span: { all: [[7, 14]], S: [[14, 37]], F: [[14, 37]] }, arms: { all: [[7, 14, EO, 'A']], S: [[14, 17, EO, 'A'], [22, 37, EO, 'B']], F: [[14, 37, EO, 'A']] } },
  // TIE -> TWO_ON_ONE (Fail: TIE again)
  TwoOnOne: { span: { all: [[0, 12]], S: [[12, 37]], F: [[12, 38]] }, arms: { all: [[0, 8, CH, 'A'], [0, 12, CH, 'B']], F: [[24, 38, CH, 'A'], [24, 38, CH, 'B']] } },
  // from TWO_ON_ONE: the setup is in the two-on-one; the duck-under's Fail ends in TIE
  TwoOnOneHiDive: { span: { all: [[0, 10]] }, arms: {} },
  TwoOnOneDuckUnder: { span: { all: [[0, 12]], F: [[25, 39]] }, arms: { F: [[25, 39, CH, 'A'], [25, 39, CH, 'B']] } },
  // TIE -> DOUBLE_UNDERHOOK: both of A's arms under, B's elbows flared over the top (Fail: TIE again)
  DoubleUnderhook: { span: { all: [[0, 13]], S: [[13, 25]], F: [[13, 41]] }, arms: { all: [[0, 6, CH, 'A'], [0, 10, CH, 'B']], S: [[16, 38, UH, 'A'], [16, 38, EO, 'B']], F: [[30, 41, CH, 'A'], [30, 41, CH, 'B']] } },
  // OVER_UNDER, loop: each wrestler has one underhook all through (the swims exchange the arms)
  PummelHold: { span: { all: [[0, 72]] }, arms: { all: [[0, 72, UH, 'A'], [0, 72, UH, 'B']] } },
  // TIE -> OVER_UNDER -> UNDERHOOK (Fail: UNDERHOOKED)
  Pummeling: { span: { all: [[0, 15]], S: [[15, 40]], F: [[15, 40]] }, arms: { all: [[0, 8, CH, 'A'], [0, 8, CH, 'B'], [8, 15, UH, 'A'], [8, 15, UH, 'B']], S: [[15, 40, UH, 'A']], F: [[15, 40, UH, 'B']] } },
  // TIE -> UNDERHOOK (Fail: NEUTRAL)
  Underhook: { span: { all: [[0, 12]], S: [[12, 38]], F: [[12, 16]] }, arms: { all: [[0, 8, CH, 'A'], [0, 12, CH, 'B']], S: [[12, 38, UH, 'A']] } },
  // WRIST_TIE, loop: B rips twice; between the rips he posts the free hand on A's head
  WristTieHold: { span: { all: [[0, 74]] }, arms: { all: [[41, 55, PO, 'B']] } },
  // NEUTRAL -> WRIST_TIE: the baseball grip from frame 10
  WristTieBaseball: { span: { all: [[10, 13]], S: [[13, 38]], F: [[13, 16]] }, arms: {} },
};
export const TIE_TAGS = ['Cue.Tie.Weight.Push', 'Cue.Tie.Weight.Still', 'Cue.Tie.Weight.Pull', 'Cue.Tie.Arm.CollarHead', 'Cue.Tie.Arm.Underhook',
  'Cue.Tie.Arm.Extended', 'Cue.Tie.Arm.Posting', 'Cue.Tie.Arm.ElbowOut', 'Cue.Tie.Arm.WristFree', 'Cue.Level.Upright', 'Cue.Level.Low',
  'Cue.Stance.Lead.Left', 'Cue.Stance.Lead.Right', 'Cue.Stance.Square'];
export const RULES = { push: 0.15, weightBand: 0.05, lean: 35, leanBand: 2.5, square: 15, squareBand: 2.5, minFrames: 6 };

/** Ranges [a, b] (inclusive frames) of the runs of equal values in `vals` within [a0, b0]; short runs join the run before. */
function runs(vals, a0, b0) {
  const out = [];
  for (let f = a0; f <= b0; f++) { const v = vals[f], last = out[out.length - 1]; if (last && last.v === v) last.b = f; else out.push({ v, a: f, b: f }); }
  for (let i = 1; i < out.length;) {
    if (out[i].b - out[i].a + 1 < RULES.minFrames) { out[i - 1].b = out[i].b; out.splice(i, 1); }
    else if (out[i].v === out[i - 1].v) { out[i - 1].b = out[i].b; out.splice(i, 1); } else i++;
  }
  if (out.length > 1 && out[0].b - out[0].a + 1 < RULES.minFrames) { out[1].a = out[0].a; out.shift(); }
  return out;
}
/** Hysteresis: the value of each frame from a measure `m`, a classifier with a dead band. */
function band(m, a0, b0, classify) {
  const out = []; let cur = null;
  for (let f = a0; f <= b0; f++) { cur = classify(m[f], cur, f); out[f] = cur; }
  return out;
}

/** The measured cues of one wrestler `X` (opponent `Y`) on the frames [a0, b0] of a probed clip (60 fps). */
export function measure(d, X, Y, a0, b0) {
  const ix = Object.fromEntries(d.names.map((n, i) => [n, i])), J = (id, f, n) => d[id][Math.max(0, Math.min(d.L, f))][ix[n]];
  const fwd = f => { const p = J(X, f, 'pelvis'), q = J(Y, f, 'pelvis'), v = [q[0] - p[0], q[2] - p[2]], n = Math.hypot(...v) || 1; return [v[0] / n, v[1] / n]; };
  const along = (f, p) => { const u = fwd(f); return p[0] * u[0] + p[2] * u[1]; };
  const lead = [], lean = [], low = [], vel = [];
  for (let f = 0; f <= d.L; f++) {
    lead[f] = along(f, J(X, f, 'foot_l')) - along(f, J(X, f, 'foot_r'));
    const pe = J(X, f, 'pelvis'), ne = J(X, f, 'neck_01'), t = [ne[0] - pe[0], ne[1] - pe[1], ne[2] - pe[2]];
    lean[f] = Math.acos(Math.max(-1, Math.min(1, t[1] / (Math.hypot(...t) || 1)))) * 180 / Math.PI;
    low[f] = J(X, f, 'head')[1] <= J(Y, f, 'spine_03')[1];
    // the hips along the line to the opponent, cm per frame at 60 fps over +-3 frames -> m/s
    const u = fwd(f), p1 = J(X, f + 3, 'pelvis'), p0 = J(X, f - 3, 'pelvis');
    vel[f] = ((p1[0] - p0[0]) * u[0] + (p1[2] - p0[2]) * u[1]) / (Math.min(d.L, f + 3) - Math.max(0, f - 3) || 1) * 60 / 100;
  }
  const stance = band(lead, a0, b0, (v, c) => {
    const lim = c === 'Square' ? RULES.square + RULES.squareBand : c ? RULES.square - RULES.squareBand : RULES.square;
    return Math.abs(v) <= lim ? 'Square' : v > 0 ? 'Lead.Left' : 'Lead.Right';
  });
  const level = band(lean, a0, b0, (v, c, f) => {
    const lim = c === 'Low' ? RULES.lean - RULES.leanBand : c ? RULES.lean + RULES.leanBand : RULES.lean;
    return v >= lim && low[f] ? 'Low' : 'Upright';
  });
  const weight = band(vel, a0, b0, (v, c) => {
    const push = c === 'Push' ? RULES.push - RULES.weightBand : RULES.push + (c ? RULES.weightBand : 0);
    const pull = c === 'Pull' ? RULES.push - RULES.weightBand : RULES.push + (c ? RULES.weightBand : 0);
    return v >= push ? 'Push' : v <= -pull ? 'Pull' : 'Still';
  });
  return { stance: runs(stance, a0, b0), level: runs(level, a0, b0), weight: runs(weight, a0, b0) };
}

/** The states of one clip: spans and arms of the table (spec frames) and the measured cues (60 fps frames). */
export function statesFor(entry, tag, d) {
  const spans = [...(entry.span.all || []), ...(entry.span[tag] || [])], h = f => f / 2, out = [];
  for (const [s0, s1] of spans) {
    const a0 = Math.max(0, Math.round(s0 * 2)), b0 = Math.min(d.L, Math.round(s1 * 2));
    for (const [X, Y] of [['A', 'B'], ['B', 'A']]) {
      const m = measure(d, X, Y, a0, b0);
      for (const r of m.weight) out.push([h(r.a), h(Math.min(b0, r.b + 1)), `Cue.Tie.Weight.${r.v}`, {}, X]);
      for (const r of m.level) out.push([h(r.a), h(Math.min(b0, r.b + 1)), `Cue.Level.${r.v}`, {}, X]);
      for (const r of m.stance) out.push([h(r.a), h(Math.min(b0, r.b + 1)), `Cue.Stance.${r.v}`, {}, X]);
    }
  }
  for (const [a, b, arm, X] of [...(entry.arms.all || []), ...(entry.arms[tag] || [])]) out.push([a, b, `Cue.Tie.Arm.${arm}`, {}, X]);
  // one state where the spans of the setup and of the branch meet with the same value
  out.sort((p, q) => p[4].localeCompare(q[4]) || p[2].localeCompare(q[2]) || p[0] - q[0]);
  const merged = [];
  for (const x of out) { const l = merged[merged.length - 1]; if (l && l[4] === x[4] && l[2] === x[2] && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else merged.push([...x]); }
  return merged.sort((p, q) => p[0] - q[0] || p[2].localeCompare(q[2]) || p[4].localeCompare(q[4]));
}

async function specOf(id) {
  const root = path.join(ANIM, 'moves');
  for (const fam of fs.readdirSync(root)) {
    const f = path.join(root, fam, id + '.mjs');
    if (fs.existsSync(f)) { const m = await import(pathToFileURL(f).href); const d = m.default; return Array.isArray(d) ? d.find(s => s.id === id) : d; }
  }
  throw new Error('no spec ' + id);
}
const PAGE = `(() => { const e = window.__editor, api = e.api;
  for (const n of api.notifies()) api.removeNotify(n.id);
  const t = api.setTiming({ fps: 60, keep: "duration" }); if (!t.ok) throw new Error("timing: " + t.error);
  const L = e.app.project.length, out = { L, names: null, A: [], B: [] };
  for (let f = 0; f <= L; f++) for (const c of api.probe(f).chars) { if (!out.names) out.names = Object.keys(c.joints); out[c.id].push(out.names.map(n => c.joints[n].map(v => Math.round(v * 100) / 100))); }
  return out; })()`;

async function main() {
  const want = opt.spec ? new Set(String(opt.spec).split(',')) : null;
  const ids = Object.keys(TIE_TABLE).filter(id => !want || want.has(id));
  const jobs = [];
  for (const id of ids) { const spec = await specOf(id); for (const tag of spec.kind === 'single' ? ['C'] : ['S', 'F']) for (const sex of ['Male', 'Female']) jobs.push({ id, spec, tag, sex }); }
  const res = {}, s = await Session.start();
  try {
    await Promise.all(['Male', 'Female'].map(async sex => {
      const page = await s.tab(sex, sex + 'tie');
      for (const j of jobs.filter(x => x.sex === sex)) {
        await applyClip(page, buildMove(j.spec, sex)[j.tag]);
        const d = await page.eval(PAGE);
        (res[j.id] = res[j.id] || {})[`${j.tag}|${sex}`] = statesFor(TIE_TABLE[j.id], j.tag, d);
      }
    }));
  } finally { await s.close(); }
  if (want) { for (const id of ids) for (const [k, st] of Object.entries(res[id])) { console.log(`${id} ${k}`); for (const x of st) console.log('   ' + JSON.stringify(x)); } return; }
  const list = o => Object.entries(o).map(([tag, st]) => `${tag}: [${st.map(v => JSON.stringify(v)).join(', ')}]`).join(', ');
  const js = ['// GENERATED by `node tools/tie_cues.mjs` (' + new Date().toISOString().slice(0, 10) + '). Do not edit by hand: change the table in tools/tie_cues.mjs and run it again.',
    '// Tie cues (TODO.md 2.6): spec id -> branch (S, F or C) -> [[first, last, name, payload, wrestler], ...] in spec frames (30 per',
    '// second), measured on the male rig; Female -> branch -> the same, where the female rig gives other states.',
    '// tools/dsl.mjs adds them to the states of the spec with that id.',
    'export const TIE_STATES = {'];
  const md = ['# Tie cues of the tie loops and the tie clips', '',
    `Written by \`node tools/tie_cues.mjs\` on ${new Date().toISOString().slice(0, 10)} (TODO.md 2.6, "Entries from the tie position"). The rules are at the top of the tool.`,
    'Each wrestler carries his own cues on his own sequence, one track per kind (`ME_Cues_TieWeight`, `ME_Cues_TieArm`, `ME_Cues_Level`, `ME_Cues_Stance`). Frames are seconds of the clip; the mirror images exchange Left and Right.', '',
    '| Clip | Wrestler | Weight | Arms | Level | Stance |', '| --- | --- | --- | --- | --- | --- |'];
  for (const id of ids) {
    const m = {}, f = {};
    for (const [k, st] of Object.entries(res[id])) { const [tag, sex] = k.split('|'); (sex === 'Male' ? m : f)[tag] = st; }
    const fem = Object.fromEntries(Object.entries(f).filter(([tag, st]) => JSON.stringify(st) !== JSON.stringify(m[tag])));
    js.push(`  ${id}: { ${[list(m), Object.keys(fem).length ? `Female: { ${list(fem)} }` : ''].filter(Boolean).join(', ')} },`);
    for (const [tag, st] of Object.entries(m)) for (const X of ['A', 'B']) {
      const of = kind => st.filter(x => x[4] === X && x[2].startsWith(kind)).map(x => `${x[2].split('.').pop()} ${(x[0] / 30).toFixed(2)}-${(x[1] / 30).toFixed(2)}`).join(', ') || '-';
      const lv = st.filter(x => x[4] === X && x[2].startsWith('Cue.Stance.')).map(x => `${x[2].replace('Cue.Stance.', '')} ${(x[0] / 30).toFixed(2)}-${(x[1] / 30).toFixed(2)}`).join(', ') || '-';
      md.push(`| ${id}${tag === 'C' ? '' : tag === 'S' ? ' Success' : ' Fail'} | ${X} | ${of('Cue.Tie.Weight.')} | ${of('Cue.Tie.Arm.')} | ${of('Cue.Level.')} | ${lv} |`);
    }
  }
  js.push('};', '');
  md.push('', 'Tags (register them as gameplay tags): ' + TIE_TAGS.map(t => '`' + t + '`').join(', ') + '.', '');
  fs.writeFileSync(path.join(ANIM, '_work', 'tie_cues.md'), md.join('\n'));
  if (!opt.dry) fs.writeFileSync(path.join(ANIM, 'tools', 'tie_states.mjs'), js.join('\n'));
  console.log(`tie cues of ${ids.length} specs; wrote _work/tie_cues.md${opt.dry ? '' : ' and tools/tie_states.mjs'}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) main().catch(e => { console.error(e.stack || e); process.exit(1); });
