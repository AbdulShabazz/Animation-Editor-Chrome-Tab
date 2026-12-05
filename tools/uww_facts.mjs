#!/usr/bin/env node
// UWW scoring facts of every throw, lift and turn (TODO.md 2.2, the UWW points table), measured on the clips as the
// export bakes them (60 fps), for male and female.
//
//   node tools/uww_facts.mjs [--spec <id,id>] [--dry]
//
// Writes tools/uww_states.mjs (the notify states per spec and branch, measured on the male rig, with a Female entry where
// the female rig gives other states; tools/dsl.mjs adds them to the specs and the export writes them into the clips) and _work/uww_facts.md (the table for the designer). --spec prints the measurement of
// those specs and writes nothing; --dry measures everything and writes only the table.
//
// Who is measured: the wrestler the technique is done to. In a Success clip that is B, in a Fail clip A (only when the
// clip ends with A underneath or held, or A is lifted), in a single clip the wrestler who ends underneath (B unless the
// end position says "(A bottom)" or "(A held)").
//
// What is measured (cm on the male rig; the female rig is scaled by 168 / 178), frame by frame on that wrestler:
//   contact     a joint is on the mat when it is less than 6 cm above its height at rest on the mat (ankle 14, ball of the
//               foot 4.6, knee 6, hand 8, elbow 8, hips 15, head 18, shoulder 16, chest 17)
//   lift        Full: no joint on the mat for 8 frames or more (0.13 s), at some frame every joint 15 cm or more clear, and
//               the hips carried up (5 cm or more above where they were before, or the clip starts with him carried) to
//               55 cm or more. Partial: the same for 6 frames or more without the 15 cm, or the hips carried 25 cm or more
//               above the mat rest with both knees and both shoulders off the mat and the hips above the shoulders, for 10
//               frames or more (the par terre lift hold). None: anything else (a trip, a sweep, a turn on the mat).
//   amplitude   Grand: a full lift whose hips reach 105 cm or more, travel 150 cm or more through the air and pass above
//               the head (the body turns over in the air): "loses all contact with the ground ... describes a broad
//               sweeping curve in the air" (UWW Art. 37). Short: anything else.
//   start       Standing: both wrestlers on their feet only (no knee, hand or hip on the mat) at some frame of the 0.33 s
//               before the lift or the fall. ParTerre: otherwise. A clip that starts with the wrestler already carried
//               takes it from its start position (FIREMANS: Standing, LIFT_HOLD: ParTerre).
//   landing     the first frame on which the trunk is on the mat (hips at 26 cm or less, or a shoulder or the chest at 22
//               or less), or the hands and knees after a lift. Danger: within 0.5 s the back is at less than 80 degrees to
//               the mat for 0.1 s or more (the chest faces the ceiling at less than 80 degrees; UWW Art. 35: less than 90
//               degrees, with a margin). Otherwise by the chest over the first 0.1 s: Prone at 125 degrees or more from the
//               ceiling (on the stomach, or the hands and knees), Chest the same after a full lift when the chest or the
//               hands come down before the hips, Flank in between (on the side or the hip). No landing when the clip ends
//               with him carried, or when he is put down on his feet.
//   turn        from par terre, without a lift: he lies or kneels chest down (110 degrees or more) and is turned until the
//               back is at less than 85 degrees for 0.1 s or more: Landing.Danger from that frame.
//   skipped     a clip whose measured wrestler starts on the back (the chest under 90 degrees from the ceiling with the
//               trunk on the mat on frame 0: a bridge, an escape from a pin), since its exposure is not new in that clip.
// The states go on the measured wrestler's own sequence: Throw.Start.*, Throw.Lift.* and Throw.Amplitude.* from the lift
// (or the start of the fall or the turn) to the landing, Throw.Lift.Full / .Partial on the frames he is off the mat, and
// Landing.* from the landing while it holds (Danger while the back stays under 90 degrees; the others for 0.5 s at most).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ANIM } from './cdp.mjs';
import { Session, applyClip } from './session.mjs';
import { buildMove, SEX } from './dsl.mjs';

const argv = process.argv.slice(2), opt = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); opt[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; }

const REST = { foot: 14, ball: 4.6, calf: 6, hand: 8, lowerarm: 8, pelvis: 15, head: 18, upperarm: 16, spine_03: 17 };
const PARTS = Object.keys(REST).flatMap(p => (['pelvis', 'head', 'spine_03'].includes(p) ? [p] : [p + '_l', p + '_r']));
const STANDING_POS = /^(NEUTRAL|NEUTRAL_WIDE|TIE|SINGLE|HIGH_SINGLE|REAR|OVER_UNDER|UNDERHOOK|UNDERHOOKED|DOUBLE_UNDERHOOK|INSIDE_TIE|OUTSIDE_TIE|ELBOW_TIE|WRIST_TIE|TWO_ON_ONE|HEAD_CHANCERY|FIREMANS|FIREMANS_SCRAP|STAND_OUT|CENTER)\b/;
export const RULES = { clear: 6, fullFrames: 8, fullClear: 15, partFrames: 6, rise: 5, hips: 55, grandApex: 105, grandPath: 150, danger: 80, dangerFrames: 6, turn: 85, prone: 125 };

const ranges = arr => { const out = []; let a = -1; arr.forEach((x, f) => { if (x && a < 0) a = f; if (!x && a >= 0) { out.push([a, f - 1]); a = -1; } }); if (a >= 0) out.push([a, arr.length - 1]); return out; };

/** Facts of one probed clip: d = { names, A, B (joints per frame, editor axes: y up), L }, meta = { tag, from, to, sex }. */
export function analyse(d, meta) {
  const k = SEX[meta.sex].k, N = d.L + 1, ix = Object.fromEntries(d.names.map((n, i) => [n, i]));
  const X = meta.tag === 'S' ? 'B' : meta.tag === 'F' ? 'A' : /\(A (bottom|held)/i.test(meta.to || '') ? 'A' : 'B', Y = X === 'A' ? 'B' : 'A';
  const J = (id, f, n) => d[id][f][ix[n]];
  const frame = (id, f) => {
    const cl = {}; let min = 1e9;
    for (const p of PARTS) { const c = J(id, f, p)[1] / k - REST[p.replace(/_[lr]$/, '')]; cl[p] = c; if (c < min) min = c; }
    const feet = Math.min(cl.foot_l, cl.foot_r, cl.ball_l, cl.ball_r), pel = J(id, f, 'pelvis')[1] / k;
    const sL = J(id, f, 'upperarm_l'), sR = J(id, f, 'upperarm_r'), n1 = J(id, f, 'neck_01'), s1 = J(id, f, 'spine_01');
    const s = [sL[0] - sR[0], sL[1] - sR[1], sL[2] - sR[2]], u = [n1[0] - s1[0], n1[1] - s1[1], n1[2] - s1[2]];
    const fr = [s[1] * u[2] - s[2] * u[1], s[2] * u[0] - s[0] * u[2], s[0] * u[1] - s[1] * u[0]], n = Math.hypot(...fr) || 1;
    const chest = Math.acos(Math.max(-1, Math.min(1, fr[1] / n))) * 180 / Math.PI, shLow = Math.min(sL[1], sR[1]) / k, s3 = J(id, f, 'spine_03')[1] / k;
    const knees = Math.min(cl.calf_l, cl.calf_r), hands = Math.min(cl.hand_l, cl.hand_r, cl.lowerarm_l, cl.lowerarm_r);
    return { clear: min, air: min >= RULES.clear, feet, knees, hands, pel, chest, shLow, s3, head: J(id, f, 'head')[1] / k, pos: J(id, f, 'pelvis'),
      grounded: pel <= 26 || shLow <= 22 || s3 <= 22, fours: (hands < RULES.clear || knees < RULES.clear) && pel < 62,
      feetOnly: feet < RULES.clear && knees > 14 && hands > 12 && pel > 45,
      carried: knees >= 8 && Math.min(cl.upperarm_l, cl.upperarm_r) >= RULES.clear && pel >= 40 && pel >= (sL[1] + sR[1]) / 2 / k + 10 };
  };
  const fr = [], fy = [];
  for (let f = 0; f < N; f++) { fr.push(frame(X, f)); fy.push(frame(Y, f)); }
  const out = { X, Y, N, sex: meta.sex };
  // a wrestler who starts on the back is not thrown or turned in this clip (a bridge, an escape from a pin)
  if (fr[0].chest < 90 && fr[0].grounded) { out.skip = 'starts on the back'; out.any = false; out.amplitude = 'Short'; out.start = ''; out.t0 = out.t1 = -1; return out; }
  const before = a => Math.min(...fr.slice(Math.max(0, a - 12), a + 1).map(x => x.pel));
  // ---- lift
  let lift = null;
  for (const [a, e] of ranges(fr.map(x => x.air))) {
    const seg = fr.slice(a, e + 1), r = { a, e, n: e - a + 1, clear: Math.max(...seg.map(x => x.clear)), apex: Math.max(...seg.map(x => x.pel)) };
    r.rise = r.apex - before(a);
    if (r.n >= RULES.partFrames && (r.rise >= RULES.rise || a === 0) && r.apex >= RULES.hips && (!lift || r.n > lift.n)) lift = r;
  }
  if (lift) lift.kind = lift.n >= RULES.fullFrames && lift.clear >= RULES.fullClear ? 'Full' : 'Partial';
  else {
    const rest = Math.min(...fr.map(x => x.pel));
    for (const [a, e] of ranges(fr.map(x => x.carried && !x.feetOnly && x.pel >= rest + 25))) {
      if (e - a + 1 >= 10 && (!lift || e - a > lift.e - lift.a)) lift = { a, e, n: e - a + 1, kind: 'Partial', clear: 0, apex: Math.max(...fr.slice(a, e + 1).map(x => x.pel)), rise: 0, hold: true };
    }
  }
  out.lift = lift;
  // ---- landing
  let t0 = -1, t1 = -1, turn = false, onFeet = false;
  if (lift) {
    t0 = lift.a;
    if (lift.e < N - 1) {
      const td = lift.e + 1;
      if (!lift.hold && fr.slice(td, td + 10).length === 10 && fr.slice(td, td + 10).every(x => x.feetOnly)) onFeet = true;
      else for (let f = td; f < Math.min(N, td + 45); f++) if (fr[f].grounded || (fr[f].fours && !lift.hold)) { t1 = f; break; }
    }
  } else if (meta.tag !== 'F' || /\(A (bottom|held)/i.test(meta.to || '')) {
    let lastFeet = -1;
    for (let f = 0; f < N; f++) {
      if (fr[f].feetOnly) lastFeet = f;
      const down = fr[f].grounded || (fr[f].fours && fr.slice(f, f + 10).every(x => x.fours || x.grounded));
      if (down && lastFeet >= 0 && f - lastFeet < 60) { t1 = f; break; }
      if (down) lastFeet = -1;
    }
    if (t1 >= 0) { t0 = t1; let hi = fr[t1].pel; for (let f = t1 - 1; f >= Math.max(0, t1 - 60); f--) { if (fr[f].pel >= hi - 0.05) { hi = fr[f].pel; t0 = f; } else if (fr[f].pel < hi - 2) break; } }
    else {
      let belly = -1;
      for (let f = 0; f < N; f++) {
        const low = fr[f].pel <= 55;
        if (low && fr[f].chest >= 110) belly = f;
        if (belly >= 0 && low && fr[f].chest < RULES.turn && fr.slice(f, f + RULES.dangerFrames).length === RULES.dangerFrames && fr.slice(f, f + RULES.dangerFrames).every(x => x.chest < RULES.turn)) { t1 = f; t0 = belly; turn = true; break; }
      }
    }
  }
  Object.assign(out, { t0, t1, turn, onFeet });
  if (t1 >= 0) {
    let dz = -1;
    if (turn) dz = t1;
    else for (let f = t1; f < Math.min(N, t1 + 31); f++) if (fr.slice(f, f + RULES.dangerFrames).length === RULES.dangerFrames && fr.slice(f, f + RULES.dangerFrames).every(x => x.chest < RULES.danger)) { dz = f; break; }
    const c3 = [0, 3, 6].map(i => fr[Math.min(N - 1, t1 + i)].chest), mean = (c3[0] + c3[1] + c3[2]) / 3;
    const chestFirst = fr[t1].s3 < fr[t1].pel - 8 || fr.slice(Math.max(0, t1 - 6), t1).some(x => x.hands < 3);
    out.landing = dz >= 0 ? 'Danger' : mean >= RULES.prone ? (lift && lift.kind === 'Full' && chestFirst ? 'Chest' : 'Prone') : 'Flank';
    out.chestAt = c3.map(v => Math.round(v)); out.minChest = Math.round(Math.min(...fr.slice(t1, Math.min(N, t1 + 31)).map(x => x.chest)));
    let a = t1, e;
    if (out.landing === 'Danger') { a = dz; e = dz; while (e + 1 < N && fr[e + 1].chest < 90) e++; }
    else { e = Math.min(N - 1, t1 + 6); const ok = x => (out.landing === 'Flank' ? x.chest >= 75 && x.chest < 130 : x.chest >= 120); while (e + 1 < N && e + 1 <= t1 + 30 && ok(fr[e + 1])) e++; }
    out.land = [a, e];
  }
  // ---- start
  const ref = Math.max(0, lift ? lift.a : t0);
  let touched = false, standing = false;
  for (let f = ref; f >= Math.max(0, ref - 20); f--) { if (fr[f].clear < RULES.clear) touched = true; if (fr[f].feetOnly && fy[f].feetOnly) standing = true; }
  out.start = touched ? (standing ? 'Standing' : 'ParTerre') : (STANDING_POS.test(meta.from || '') ? 'Standing' : 'ParTerre');
  out.startBy = touched ? 'measured' : 'position';
  // ---- amplitude
  if (lift && lift.kind === 'Full') {
    const seg = fr.slice(lift.a, lift.e + 1);
    let p = 0; for (let i = 1; i < seg.length; i++) p += Math.hypot(seg[i].pos[0] - seg[i - 1].pos[0], seg[i].pos[1] - seg[i - 1].pos[1], seg[i].pos[2] - seg[i - 1].pos[2]) / k;
    out.path = p; out.inverted = seg.some(x => x.pel > x.head + 5);
    out.amplitude = lift.apex >= RULES.grandApex && p >= RULES.grandPath && out.inverted ? 'Grand' : 'Short';
  } else out.amplitude = 'Short';
  out.any = !!lift || t1 >= 0;
  return out;
}

/** The notify states of a measured clip, in spec frames (30 per second; halves are frames of the 60 fps clip). */
export function statesFor(r) {
  if (!r.any) return [];
  const h = f => f / 2, X = r.X, out = [], lift = r.lift;
  const end = r.t1 >= 0 ? r.t1 : lift ? lift.e + 1 : r.t0, a = lift ? lift.a : r.t0, b = Math.max(end, a + 2);
  out.push([h(a), h(b), `Throw.Start.${r.start}`, {}, X]);
  if (lift) out.push([h(lift.a), h(lift.e + 1), `Throw.Lift.${lift.kind}`, {}, X]); else out.push([h(a), h(b), 'Throw.Lift.None', {}, X]);
  out.push([h(a), h(b), `Throw.Amplitude.${r.amplitude}`, {}, X]);
  if (r.landing) out.push([h(r.land[0]), h(Math.min(r.N - 1, r.land[1] + 1)), `Landing.${r.landing}`, {}, X]);
  return out;
}

// The points the facts point to (UWW Art. 38, TODO.md 2.2), as a proposal for the ruleset table; control and the mat
// boundary are judged by the game.
export function reading(r) {
  const full = r.lift && r.lift.kind === 'Full', danger = r.landing === 'Danger';
  if (!r.landing) return r.lift ? 'no landing in this clip (the next clip lands)' : '';
  if (r.amplitude === 'Grand' && danger) return r.start === 'Standing' ? '5: grand amplitude from standing into danger' : '5: lifted from par terre, high amplitude, into danger';
  if (r.amplitude === 'Grand') return '4: grand amplitude without danger';
  if (danger && r.start === 'Standing') return '4: from standing into danger';
  if (danger && full) return '4: lifted from the ground into danger, short amplitude';
  if (full && r.landing === 'Chest') return '4: lifted completely, lands on the chest or the arms';
  if (danger) return '2: turned into danger';
  return r.start === 'Standing' ? `2: brought to the ${r.landing === 'Flank' ? 'side' : 'stomach'} (throw or takedown, with control)` : '';
}

async function loadSpecs() {
  const root = path.join(ANIM, 'moves'), list = [];
  for (const fam of fs.readdirSync(root).sort()) {
    const dir = path.join(root, fam);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).sort()) {
      if (!f.endsWith('.mjs') || f === 'poses.mjs' || f.startsWith('_')) continue;
      const m = await import(pathToFileURL(path.join(dir, f)).href);
      for (const s of m.default ? (Array.isArray(m.default) ? m.default : [m.default]) : Object.values(m).filter(v => v && v.kind)) list.push({ spec: s, family: fam });
    }
  }
  return list;
}
const PAGE = `(() => { const e = window.__editor, api = e.api;
  for (const n of api.notifies()) api.removeNotify(n.id);
  const t = api.setTiming({ fps: 60, keep: "duration" }); if (!t.ok) throw new Error("timing: " + t.error);
  const L = e.app.project.length, out = { L, names: null, A: [], B: [] };
  for (let f = 0; f <= L; f++) for (const c of api.probe(f).chars) { if (!out.names) out.names = Object.keys(c.joints); out[c.id].push(out.names.map(n => c.joints[n].map(v => Math.round(v * 100) / 100))); }
  return out; })()`;
const PAGE_FOOTLOCK = `(job => { const list = [...(job.spec.all || []), ...(job.spec[job.tag] || [])];
  const r = window.__editor.api.footLock.apply(list.map(([char, eff, start, end]) => ({ char, eff, start, end }))); return { ok: !!r.ok }; })`;

async function main() {
  const want = opt.spec ? new Set(String(opt.spec).split(',')) : null;
  // the clips of the game around the wrestling and the one-wrestler cues carry no throws
  const specs = (await loadSpecs()).filter(({ spec, family }) => !spec.solo && !['br_flow', 'br_idles', 'starts', 'br_neutral', 'br_base'].includes(family) && (!want || want.has(spec.id)));
  const rows = [], s = await Session.start();
  try {
    await Promise.all(['Male', 'Female'].flatMap(sex => {
      const queue = specs.flatMap(x => (x.spec.kind === 'single' ? ['C'] : ['S', 'F']).map(tag => ({ ...x, tag })));
      return Array.from({ length: 3 }, async (_, i) => {
        const page = await s.tab(sex, sex + i);
        for (let job; (job = queue.shift());) {
          const { spec, tag, family } = job, clip = buildMove(spec, sex)[tag];
          await applyClip(page, clip);
          if (spec.footLock) await page.eval(`${PAGE_FOOTLOCK}(${JSON.stringify({ spec: spec.footLock, tag })})`);
          const d = await page.eval(PAGE), to = tag === 'F' ? spec.failTo : spec.to;
          rows.push({ id: spec.id, title: spec.name || spec.id, family, tag, clip: clip.name, sex, from: spec.from || '', to: to || '', r: analyse(d, { tag, from: spec.from, to, sex }) });
        }
      });
    }));
  } finally { await s.close(); }
  const key = x => `${x.id}|${x.tag}`, male = rows.filter(x => x.sex === 'Male' && x.r.any).sort((a, b) => a.family.localeCompare(b.family) || a.id.localeCompare(b.id) || b.tag.localeCompare(a.tag));
  const fem = new Map(rows.filter(x => x.sex === 'Female').map(x => [key(x), x.r]));
  const cls = r => (r.any ? [r.start, r.lift ? r.lift.kind : 'None', r.amplitude, r.landing || '-'].join(' / ') : 'none');
  const sec = f => (f / 60).toFixed(2);
  if (want) {
    for (const x of rows.sort((a, b) => a.clip.localeCompare(b.clip) || a.sex.localeCompare(b.sex))) { const r = x.r;
      console.log(`${x.clip} ${x.sex}: ${r.X} ${cls(r)}` + (r.any ? `  lift ${r.lift ? `${r.lift.a}-${r.lift.e} clear ${r.lift.clear.toFixed(0)} apex ${r.lift.apex.toFixed(0)} rise ${r.lift.rise.toFixed(0)}` : '-'}  path ${r.path ? r.path.toFixed(0) : '-'} inverted ${r.inverted ? 'yes' : 'no'}  t0 ${r.t0} t1 ${r.t1}${r.turn ? ' (turn)' : ''}${r.onFeet ? ' (put down on the feet)' : ''}  chest ${r.chestAt || '-'} min ${r.minChest ?? '-'}  land ${r.land || '-'}  start by ${r.startBy}` : '')); }
    return;
  }
  // ---- the states
  const table = {};
  for (const x of male) (table[x.id] = table[x.id] || {})[x.tag] = statesFor(x.r);
  // the female rig: its own states where they differ from the male ones (also where only the female clip has facts)
  for (const x of rows.filter(v => v.sex === 'Female')) {
    const st = statesFor(x.r), m = table[x.id] && table[x.id][x.tag] || [];
    if (JSON.stringify(st) !== JSON.stringify(m)) { const t = (table[x.id] = table[x.id] || {}); (t.Female = t.Female || {})[x.tag] = st; }
  }
  const js = ['// GENERATED by `node tools/uww_facts.mjs` (' + new Date().toISOString().slice(0, 10) + '). Do not edit by hand: change the clip or the rules of the tool and run it again.',
    '// UWW scoring facts of every throw, lift and turn (TODO.md 2.2), measured on the baked 60 fps clips, as notify states:',
    '// spec id -> branch (S, F or C) -> [[first, last, name, payload, wrestler], ...] in spec frames (30 per second), measured on',
    '// the male rig; Female -> branch -> the same, where the female rig gives other states.',
    '// tools/dsl.mjs adds them to the `states` of the spec with that id (move() and single()).',
    'export const UWW_STATES = {'];
  const list = o => Object.entries(o).map(([tag, st]) => `${tag}: [${st.map(v => JSON.stringify(v)).join(', ')}]`).join(', ');
  for (const id of Object.keys(table).sort()) { const { Female, ...m } = table[id]; js.push(`  ${id}: { ${[list(m), Female ? `Female: { ${list(Female)} }` : ''].filter(Boolean).join(', ')} },`); }
  js.push('};', '');
  // ---- the table for the designer
  const md = ['# UWW scoring facts per throw, lift and turn', '',
    `Measured by \`node tools/uww_facts.mjs\` on ${new Date().toISOString().slice(0, 10)} on the clips as the export bakes them (60 fps), male and female. The rules of the measurement are at the top of \`tools/uww_facts.mjs\`; the UWW points table is in \`TODO.md\` 2.2.`,
    'The classes are in the clips as notify states on the sequence of the wrestler the technique is done to ("Thrown"), one track per kind (`ME_Cues_ThrowStart`, `ME_Cues_ThrowLift`, `ME_Cues_ThrowAmplitude`, `ME_Cues_Landing`): `Throw.Start.*`, `Throw.Lift.*`, `Throw.Amplitude.*`, `Landing.*`. Left clips and mirror images carry the same states. Each rig carries its own measurement (the female clips differ where listed at the end).',
    'Not measured: a clip whose measured wrestler starts on the back (bridges and escapes from pins), the build-to-base clips, the match flow, the idles and the neutral cues.',
    'A proposal to approve: "Reading" is what the facts point to under UWW Art. 38; control, the back angle over time (the `Count` states) and the mat boundary are judged by the game. "Female" lists the classes on the female rig where they differ from the male.', '',
    `Clips with facts: ${male.length} of ${rows.filter(x => x.sex === 'Male').length} measured (male).`, '',
    '| Technique | Clip | Thrown | Start | Lift (s) | Amplitude (hips cm, flight cm, turned over) | Landing (s; chest from the ceiling at contact, +0.05 s, +0.1 s; lowest in 0.5 s) | Reading | Female |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |'];
  let lastFam = '';
  const differ = [];
  for (const x of male) {
    const r = x.r, f = fem.get(key(x)), fd = f && cls(f) !== cls(r) ? cls(f) : '';
    if (fd) differ.push(`${x.clip}: male ${cls(r)}, female ${fd}`);
    if (x.family !== lastFam) { md.push(`| **${x.family}** | | | | | | | | |`); lastFam = x.family; }
    md.push(`| ${x.title}${x.tag === 'S' ? ' Success' : x.tag === 'F' ? ' Fail' : ''} | \`${x.clip}\` | ${r.X} | ${r.start}${r.startBy === 'position' ? ' (from the start position)' : ''} | ${r.lift ? `${r.lift.kind}${r.lift.hold ? ' (hips held up)' : ''} ${sec(r.lift.a)} to ${sec(r.lift.e + 1)}` : 'None'} | ${r.amplitude}${r.lift && r.lift.kind === 'Full' ? ` (${r.lift.apex.toFixed(0)}, ${r.path.toFixed(0)}, ${r.inverted ? 'yes' : 'no'})` : ''} | ${r.landing ? `${r.landing}${r.turn ? ' (turn)' : ''} ${sec(r.land[0])} to ${sec(r.land[1] + 1)}; ${r.chestAt.join(', ')}; ${r.minChest}` : r.onFeet ? 'none: put down on the feet' : 'none in this clip'} | ${reading(r)} | ${fd} |`);
  }
  md.push('', '## Where the female rig differs', '', ...(differ.length ? differ.map(v => '- ' + v) : ['Nowhere: every class is the same on both rigs.']), '');
  fs.mkdirSync(path.join(ANIM, '_work'), { recursive: true });
  fs.writeFileSync(path.join(ANIM, '_work', 'uww_facts.md'), md.join('\n'));
  if (!opt.dry) fs.writeFileSync(path.join(ANIM, 'tools', 'uww_states.mjs'), js.join('\n'));
  console.log(`${male.length} clips with facts in ${Object.keys(table).length} specs; ${differ.length} differ on the female rig; wrote _work/uww_facts.md${opt.dry ? '' : ' and tools/uww_states.mjs'}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) main().catch(e => { console.error(e.stack || e); process.exit(1); });
