#!/usr/bin/env node
// Branch library: one paired clip per entry of the animation branch (tools/branch_tree.mjs), exported at 60 fps
// with Anim Notifies into Branch/<Series>/<Move>/<Sex>/.
//
//   node tools/branch.mjs list [--missing]                       the tree and the clip of every entry
//   node tools/branch.mjs export [--only <text>] [--series <text>] [--spec <id,id>] [--sex Male|Female|both] [--tabs 4]
//                                [--out Branch] [--no-sheets] [--new]     bake and write the library
//   node tools/branch.mjs index [--out Branch]                   rewrite INDEX.md and manifest.json from what is on disk
//   node tools/branch.mjs bake <file.motion.json> --to "<Series>/<Move>" [--sex Male]
//                                                                export a project saved from the editor into its folder
//   node tools/branch.mjs game [--from Existing] [--only <text>]   re-export the game's own clips at 60 fps into the library
//   node tools/branch.mjs mirror-idles [--only <POS>] [--sex Male|Female|both]
//                                                                the mirror images of the game's position idles (Left clips start and end there)
//   node tools/branch.mjs stamp [--only <text>] [--dry-run]      write the notify classes into the clips on disk, without baking
//
// --only keeps entries whose path contains the text (case-insensitive); --series keeps series by name; --new keeps
// entries whose folder has no entry.json yet; --existing keeps the clips of the older set, --branch those written for the
// branch. Every clip keeps its duration and is baked at 60 fps (key times are rescaled, nothing is retimed).
// Every notify names its Blueprint class and carries its payload as payload.properties (tools/notify_classes.mjs):
// --outcome-class <path> sets the class of the Outcome notifies, --notify-classes <file.json> other classes, and
// --notify-classes none exports without classes (export, game, mirror-idles and stamp).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ANIM } from './cdp.mjs';
import { Session, applyClip } from './session.mjs';
import { buildMove, clipNames, SEX, statesOf } from './dsl.mjs';
import { TREE, flatten, folderOf } from './branch_tree.mjs';
import { classMap, stampNotify, stampList } from './notify_classes.mjs';
import { clipMeta } from './clip_meta.mjs';

const argv = process.argv.slice(2), cmd = argv.shift(), opt = {};
const files = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) { const k = argv[i].slice(2); opt[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; }
  else files.push(argv[i]);
}
const OUT = path.join(ANIM, opt.out || 'Branch');
// Blueprint class of each kind of notify (tools/notify_classes.mjs): every exported notify names its class and carries
// its payload as payload.properties. --outcome-class <path> replaces the class of the Outcome notifies,
// --notify-classes <file.json> other entries, --notify-classes none exports without classes (null).
const CLASSES = classMap(opt, f => JSON.parse(fs.readFileSync(path.resolve(f), 'utf8')));
export const FPS = 60, MIN_SECONDS = 0;      // MIN_SECONDS above 0 would retime shorter clips to that length; durations stay as authored
// Techniques of which the game already had a short clip under another name (Existing/<sex>/<name>_A.fbx).
const GAME_CLIP = { SingleLegShot: 'T_SingleLeg', DoubleLegShot: 'T_DoubleLeg', CollarTieUp: 'T_CollarTie', FrontHeadlockGoBehind: 'T_GoBehind',
  BodyLockInsideTrip: 'T_BodyLock', NeckBridge: 'T_BridgeTurn', Pinfall: 'T_PinPressure', SnapdownDouble: 'T_Snapdown', WinnerSuccess: 'L_Celebrate',
  WinnerFail: 'L_Dejected', NeutralIdleMovement: 'L_Idle' };

// ---------------------------------------------------------------- specs
async function loadSpecs() {
  const root = path.join(ANIM, 'moves'), specs = new Map(), errors = [];
  for (const fam of fs.readdirSync(root).sort()) {
    const dir = path.join(root, fam);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).sort()) {
      if (!f.endsWith('.mjs') || f === 'poses.mjs' || f.startsWith('_')) continue;
      const file = path.join(dir, f);
      try {
        const m = await import(pathToFileURL(file).href);
        const list = m.default ? (Array.isArray(m.default) ? m.default : [m.default]) : Object.values(m).filter(v => v && v.kind);
        for (const spec of list) {
          if (specs.has(spec.id)) errors.push(`duplicate id ${spec.id}: ${file} and ${specs.get(spec.id).file}`);
          else specs.set(spec.id, { spec, file: path.relative(ANIM, file).replace(/\\/g, '/'), family: fam });
        }
      } catch (err) { errors.push(`${fam}/${f}: ${err.message.split('\n')[0]}`); }
    }
  }
  return { specs, errors };
}

// Entries of the tree plus one series for the clips that the branch does not name: whole techniques, and the other
// side of a sided technique that the PNG lists without a side.
function allEntries(specs) {
  const entries = flatten(TREE), used = new Set();
  const isMirrored = (sp, side) => (side ? (sp.side ? side !== sp.side : side === 'L') : false);
  for (const en of entries) { const hit = specs.get(en.spec); if (hit) used.add(`${en.spec}|${hit.spec.kind === 'single' ? 'C' : en.tag}|${isMirrored(hit.spec, en.side)}`); }
  for (const [id, { spec }] of specs) {
    const title = spec.name || id, tags = spec.kind === 'single' ? [['C', '']] : [['S', ' Success'], ['F', ' Fail']];
    for (const side of spec.side ? ['L', 'R'] : ['']) for (const [tag, word] of tags) {
      if (used.has(`${id}|${tag}|${isMirrored(spec, side)}`)) continue;
      const label = `${title}${side ? (side === 'L' ? ' Left' : ' Right') : ''}${word}`, leaf = folderOf(label), top = folderOf(title);
      entries.push({ label, next: '', spec: id, tag, side, extra: true, series: 'Not in the branch', path: leaf === top ? ['Not in the branch', top] : ['Not in the branch', top, leaf] });
    }
  }
  // A technique without a side also has a mirror image (the older set exported it as <clip>_Mirror).
  for (const [id, { spec }] of specs) {
    if (spec.side || spec.solo) continue;      // the solo neutral cues have their mirror images among themselves (left / right lead)
    const title = spec.name || id, tags = spec.kind === 'single' ? [['C', '']] : [['S', ' Success'], ['F', ' Fail']];
    for (const [tag, word] of tags) {
      const label = `${title} (mirror image)${word}`;
      entries.push({ label, next: '', spec: id, tag, side: '', mirror: true, extra: true, series: 'Mirror images', path: ['Mirror images', folderOf(title), folderOf(label)] });
    }
  }
  return entries;
}

function resolve(en, specs) {
  const hit = specs.get(en.spec);
  if (!hit) return null;
  const sp = hit.spec, tag = sp.kind === 'single' ? 'C' : en.tag;
  if (sp.kind !== 'single' && tag !== 'S' && tag !== 'F') return null;
  const mirrored = en.mirror ? true : en.side ? (sp.side ? en.side !== sp.side : en.side === 'L') : false;
  return { ...hit, tag, mirrored, clip: clipNames(sp, mirrored)[tag], isNew: hit.family.startsWith('br_'),
    endsOn: tag === 'F' ? (sp.failTo || null) : (sp.to || null), from: sp.from || null };
}

const resultOf = en => {
  const t = en.label;
  if (/Scrap (Success|Succeed)/i.test(t)) return 'ScrapSuccess';
  if (/Scrap Fail/i.test(t)) return 'ScrapFail';
  if (/Scrap Stalemate/i.test(t)) return 'ScrapStalemate';
  if (/Scrap$/i.test(t)) return 'Scrap';
  if (/Succe/i.test(t)) return 'Success';
  if (/Fail/i.test(t)) return 'Fail';
  return 'Done';
};
// Who is on top on the last frame, from the end position of the spec: 'A', 'B' or null (standing, or unknown).
const onTopOf = r => {
  const t = String(r.endsOn || '').toUpperCase();
  if (!/^(TOP|BROKEN|NEARFALL|PARTERRE|GUT|LACE|FRONTHEAD|TD_STAND)|HOLD|RIDE|ARMBAR|CHANCERY|FIREMANS/.test(t)) return null;
  return /\bA (BOTTOM|HELD|UNDER|UNDERNEATH|ON THE BACK|ON HIS BACK|FLAT)\b|\(A[^)]*(BOTTOM|HELD|UNDER|BACK)/.test(t) ? 'B' : 'A';
};
// Who wins the hold. A performs the named technique: Success is A's, Fail is B's. A clip with one outcome, and the
// two outcomes of a stalemate, go to the wrestler who ends on top; a clip that ends on the feet has no winner then.
const winnerOf = (en, r) => {
  const res = resultOf(en);
  if (/Stalemate/i.test(en.label) || res === 'Scrap') return onTopOf(r) || 'none';
  if (res === 'Success' || res === 'ScrapSuccess') return 'A';
  if (res === 'Fail' || res === 'ScrapFail') return 'B';
  return 'none';
};
// Entries whose Fail and Success lead to the same place: there the label alone says who wins, so the winner must end on top.
const pairKey = en => en.path.slice(0, -1).join('/') + '|' + en.label.replace(/\s*(Success|Succeed|Succes|Fail)$/i, '');
function sameNextPairs(entries) {
  const groups = new Map(), out = new Set();
  for (const en of entries) { if (!/(Success|Succeed|Succes|Fail)$/i.test(en.label)) continue; const k = pairKey(en); groups.set(k, [...(groups.get(k) || []), en]); }
  for (const list of groups.values()) if (list.length === 2 && list[0].next && list[0].next === list[1].next) for (const en of list) out.add(en.path.join('/'));
  return out;
}
// Count states of a spec: `count: { criteria: [[f0, f1], ...], down: [[f0, f1], ...] | 'auto', bottom: 'A' | 'B' }` for every
// clip of the spec, or `count: { S: {...}, F: {...}, bottom, down }` per branch of a move. Frames are the spec's (30 per second);
// bottom is the wrestler on his back (B unless given). down: 'auto' measures the flat shoulders on the baked clip (PAGE_PREPARE).
// next of an entry that leads into a near-fall ladder
const LADDER_NEXT = next => next === 'Near-Pin' || /Near Fall 2 Points$/.test(next || '');
// the holds with a wrestler on his back (a clip that starts in one gets measured count states when it has none)
const HOLD_POS = /^(NEARFALL|PETERSON_HOLD|HIPOVER_HOLD|CRADLE_HOLD|CRADLE_PIN|TILT_HOLD|TILT_PIN|ARMBAR_|SPLADLE)/;
const DOWN_HEIGHT = 18;      // cm on the male rig: a shoulder joint at most this high is on the mat (15.9 cm in NEARFALL)
const countOf = (spec, tag) => {
  const c = spec.count;
  if (!c) return null;
  if (c[tag]) return { bottom: c.bottom, down: c.down, ...c[tag] };
  return c.criteria || c.down ? c : null;
};
const pascal = s => s.replace(/[^A-Za-z0-9]+/g, ' ').trim().split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join('');
const swapLR = s => s.replace(/\b(left|right)\b/gi, m => { const o = m.toLowerCase() === 'left' ? 'right' : 'left'; return m[0] === m[0].toUpperCase() ? o[0].toUpperCase() + o.slice(1) : o; });

// ---------------------------------------------------------------- list
function statusOf(en, r, dir) {
  if (!r) return 'MISSING';
  const done = fs.existsSync(path.join(dir, 'entry.json'));
  return (r.isNew ? 'new' : 'existing') + (done ? '' : ', not exported');
}
async function list() {
  const { specs, errors } = await loadSpecs(), entries = allEntries(specs);
  let missing = 0;
  for (const en of entries) {
    const r = resolve(en, specs), dir = path.join(OUT, ...en.path);
    if (!r) missing++;
    if (opt.missing && r) continue;
    console.log(`${en.path.join(' / ')}\t(${en.next || '-'})\t${r ? r.clip : en.spec + ' ' + en.tag + ' ' + (en.side || '')}\t${statusOf(en, r, dir)}`);
  }
  for (const e of errors) console.log('SPEC ERROR ' + e);
  console.log(`${entries.length} entries, ${missing} without a clip source, ${specs.size} specs`);
}

// ---------------------------------------------------------------- export
// Runs inside the editor page: timing, notifies. Returns what it did.
const PAGE_PREPARE = `(job => {
  const e = window.__editor, api = e.api, p = e.app.project;
  for (const n of api.notifies()) api.removeNotify(n.id);
  p.name = job.clip; p.take = ""; e.io.store.commit("settings");
  const seconds = p.length / p.fps, short = job.minSeconds > 0 && seconds < job.minSeconds - 1e-6;
  const t = api.setTiming(short ? { fps: job.fps, frames: Math.round(job.minSeconds * job.fps) + 1, fit: "retime" } : { fps: job.fps, keep: "duration" });
  if (!t.ok) throw new Error("timing: " + t.error);
  const q = e.app.project, L = q.length, marks = (q.markers || []).slice().sort((a, b) => a.f - b.f), br = marks.find(m => m.kind === "branch");
  // every notify names its Blueprint class and carries its payload as payload.properties (job.stamp: stampNotify of
  // tools/notify_classes.mjs; job.classes null: no classes)
  const add = n => { const r = api.addNotify(job.stamp && job.classes ? job.stamp(n, job.classes) : n); if (!r) throw new Error("notify refused: " + n.name); };
  if (br && br.f > 0 && br.f < L) {
    add({ name: "Phase_Setup", f: 0, dur: br.f, track: "Phases", color: "#5fb878", payload: { phase: "Setup" } });
    add({ name: "Phase_" + job.phase, f: br.f, dur: L - br.f, track: "Phases", color: "#5fb878", payload: { phase: job.phase } });
    add({ name: "Branch", f: br.f, track: "Flow", payload: { technique: job.technique, label: br.name } });
    // Response windows: the frames in which each wrestler's player (or the NPC) can still decide the branch. Both close on
    // the boundary. The performer's opens with the clip, the opponent's once the attack can be read (40 % of the setup),
    // unless the spec gives its own frames in "window".
    const win = { A: job.window && job.window.A || [0, br.f], B: job.window && job.window.B || [Math.round(br.f * 0.4), br.f] };
    for (const id of ["A", "B"]) {
      const f0 = Math.max(0, Math.min(win[id][0], br.f - 1)), f1 = Math.max(f0 + 1, Math.min(win[id][1], br.f));
      add({ name: "BranchWindow_" + id, f: f0, dur: f1 - f0, track: "Windows", char: id, color: "#e06c9f",
        payload: { window: "branch", wrestler: id, role: id === "A" ? "performer" : "opponent", closes: "Branch", technique: job.technique } });
    }
  } else if (job.window && (job.window.A || job.window.B)) {
    // A continuation clip (one clip, no branch; the rungs of the near-fall ladder): the spec's "window" gives the frames.
    // Each window closes on its last frame, where the clip goes on to "next" unless a response came first; "closes" names
    // the mark on that frame (for example Settle).
    for (const id of ["A", "B"]) {
      const w = job.window[id];
      if (!w) continue;
      const f0 = Math.max(0, Math.min(w[0], L - 1)), f1 = Math.max(f0 + 1, Math.min(w[1], L)), at = marks.find(m => m.f === f1 && m.kind !== "branch");
      add({ name: "BranchWindow_" + id, f: f0, dur: f1 - f0, track: "Windows", char: id, color: "#e06c9f",
        payload: { window: "continuation", wrestler: id, role: id === "A" ? "performer" : "opponent", closes: at ? at.name : "Window end", next: job.next, technique: job.technique } });
    }
  }
  // Count states (track Count, both wrestlers): NearFall_Criteria where the wrestler on the bottom is inside the near-fall
  // criteria, Shoulders_Down where both of his shoulders are on the mat. The game converts them to points and falls.
  // "auto" measures the baked clip frame by frame on the bottom wrestler (h = job.downHeight: 18 cm on the male rig, scaled
  // for the female rig; the chest angle is that of the line of the shoulders and the spine against the vertical):
  //   down      both shoulder joints (upperarm_l, upperarm_r) at most h above the mat, the chest facing up (60 degrees or less)
  //   criteria  not facing the mat (chest under 110 degrees from the ceiling) and: both shoulders within 1.4 h of the mat
  //             (within about four inches of lying flat), or the lower shoulder on the mat (h) with the line of the shoulders
  //             at 45 degrees or less to the mat, or the chest at 45 degrees or less with the head on the mat (a bridge), or
  //             the back flat to the mat (the chest at 30 degrees or less from the ceiling) with the lower shoulder within
  //             1.4 h (2026-12-04: a wrestler rocking on his back no longer drops out of the criteria for a few frames)
  // A clip that leads into a ladder gets both measured (exportAll) and its criteria carry scored: false: the points of a
  // near fall start with the first rung.
  const measure = (id, h) => {
    const flags = [];
    for (let f = 0; f <= L; f++) {
      const j = api.probe(f).chars.find(x => x.id === id).joints, sL = j.upperarm_l, sR = j.upperarm_r;
      const s = [sL[0] - sR[0], sL[1] - sR[1], sL[2] - sR[2]], u = [j.neck_01[0] - j.spine_01[0], j.neck_01[1] - j.spine_01[1], j.neck_01[2] - j.spine_01[2]];
      const fr = [s[1] * u[2] - s[2] * u[1], s[2] * u[0] - s[0] * u[2], s[0] * u[1] - s[1] * u[0]], n = Math.hypot(fr[0], fr[1], fr[2]) || 1;
      const chest = Math.acos(Math.max(-1, Math.min(1, fr[1] / n))) * 180 / Math.PI, low = Math.min(sL[1], sR[1]), high = Math.max(sL[1], sR[1]);
      const tilt = Math.atan2(Math.abs(s[1]), Math.hypot(s[0], s[2])) * 180 / Math.PI;
      const criteria = chest < 110 && (high <= 1.4 * h || (low <= h && tilt <= 45) || (chest <= 45 && j.head[1] <= 1.4 * h) || (chest <= 30 && low <= 1.4 * h));
      flags.push({ down: sL[1] <= h && sR[1] <= h && chest <= 60, criteria });
    }
    const ranges = key => { const out = []; let a = -1; flags.forEach((x, f) => { if (x[key] && a < 0) a = f; if (!x[key] && a >= 0) { out.push([a, f]); a = -1; } }); if (a >= 0) out.push([a, L]); return out; };
    return { down: ranges("down"), criteria: ranges("criteria") };
  };
  const auto = job.count && (job.count.down === "auto" || job.count.criteria === "auto") ? measure(job.count.bottom || "B", job.downHeight) : null;
  for (const [kind, name] of [["criteria", "NearFall_Criteria"], ["down", "Shoulders_Down"]]) {
    const list = !job.count ? [] : job.count[kind] === "auto" ? auto[kind] : Array.isArray(job.count[kind]) ? job.count[kind] : [];
    for (const r of list) {
      const f0 = Math.max(0, Math.min(r[0], L - 1)), f1 = Math.min(r[1], L);
      const payload = { count: kind, bottom: job.count.bottom || "B" };
      if (kind === "criteria" && job.count.scored === false) payload.scored = false;
      if (f1 > f0) add({ name, f: f0, dur: f1 - f0, track: "Count", color: kind === "down" ? "#e05252" : "#f0a030", payload });
    }
  }
  // spec.states: gameplay-tag style notify states (tracks Cues_<kind>); Left / Right are exchanged in a mirror image
  // the track of a state: Cue.Stance.* on Cues_Stance, Cue.Tie.Weight.* on Cues_TieWeight, Throw.Lift.* on Cues_ThrowLift,
  // Landing.* on Cues_Landing (2026-12-04: one track per kind, so that the values of one kind never overlap)
  const cueTrack = name => { const p = name.split("."); return p[0] === "Cue" ? (p[1] === "Tie" ? "Tie" + (p[2] || "") : p[1] || "Other") : p.length > 2 ? p[0] + p[1] : p[0] || "Other"; };
  for (const st of job.states || []) {
    const f0 = Math.max(0, Math.min(st.f0, L - 1)), f1 = Math.max(f0 + 1, Math.min(st.f1, L)), name = job.mirrored ? job.swapLR(st.name) : st.name;
    // one track for each kind of cue (Cue.Stance... on Cues_Stance), so that states of different kinds may overlap
    add({ name, f: f0, dur: f1 - f0, track: "Cues_" + cueTrack(name), color: "#9b7fe0", ...(st.char ? { char: st.char } : {}), payload: { tag: name, ...st.payload } });
  }
  const used = new Set();
  for (const m of marks) {
    if (m.kind === "branch") continue;
    let name = job.pascal(job.mirrored ? job.swapLR(m.name) : m.name) || "Event";
    for (let i = 2, b = name; used.has(name); i++) name = b + i;
    used.add(name);
    add({ name, f: m.f, track: "Events", color: "#4db6e6", payload: { label: m.name } });
  }
  add({ name: "Outcome_" + job.result, f: Math.max(0, L - job.outcomeLead), track: "Flow",
    payload: { series: job.series, entry: job.entry, result: job.result, winner: job.winner, winnerRole: job.winner === "A" ? "performer" : job.winner === "B" ? "opponent" : "none",
      next: job.next, endsOn: job.endsOn, technique: job.technique } });
  // A clip that ends on a position turned 180 degrees about the pair origin (an end position named <POS>_TURNED, built
  // with rot180, for example BROKEN_TURNED) tells the game on its last frame to turn the pair 180 degrees about the pair
  // origin (what RotOnSuccess does to PairYaw), so that the next clip, which starts on the base position, joins (2026-12-04)
  if (/_TURNED$/i.test(job.endsOn || ""))
    add({ name: "TurnPair180", f: L, track: "Flow", color: "#e0c050", payload: { yaw: 180, pivot: "pair", endsOn: job.endsOn.replace(/_TURNED$/i, "") } });
  return { timing: t, retimed: short, sourceSeconds: seconds, notifies: api.notifies().length };
})`;

// Planted feet (2026-12-03, the reverse lift): a spec's `footLock: { all, S, F, C }` lists [wrestler, foot, first, last]
// ranges (spec frames, 30 per second; `all` for every clip of the spec, the others per branch) that the editor's foot
// lock holds with mat pins (api.footLock.apply: the pin sits where the foot is on average over the range, flat on the
// mat). It runs on the clip as built, after the mirror; in a mirrored clip the feet are exchanged. Specs without it
// are not touched.
const PAGE_FOOTLOCK = `(job => {
  const fl = window.__editor.api.footLock, spec = job.spec || {};
  const list = Array.isArray(spec) ? spec : [...(spec.all || []), ...(spec[job.tag] || [])];
  const swap = e => (job.mirrored ? e.replace(/_(l|r)$/, (m, s) => "_" + (s === "l" ? "r" : "l")) : e);
  const r = fl.apply(list.map(([char, eff, start, end]) => ({ char, eff: swap(eff), start, end })));
  return { ok: !!r.ok, added: (r.added || []).length, skipped: r.skipped || [], error: r.error || null };
})`;

// Deletes the files that this tool wrote into a sex folder of an entry: those that the entry.json of the last export
// names for that sex, and the given file names of this clip. Anything else in the folder (files put there by hand, an
// unzipped export of the editor) is left alone.
function removeOwn(entryDir, sex, names) {
  const dir = path.join(entryDir, sex), own = new Set(names.map(n => path.join(dir, n)));
  try {
    const prev = JSON.parse(fs.readFileSync(path.join(entryDir, 'entry.json'), 'utf8'));
    for (const f of Object.values(((prev.sexes || {})[sex] || {}).files || {})) own.add(path.join(OUT, f));
  } catch {}
  for (const f of own) if (path.dirname(f) === dir && fs.existsSync(f)) fs.rmSync(f, { force: true });
}

async function exportAll() {
  const { specs, errors } = await loadSpecs();
  for (const e of errors) console.log('SPEC ERROR ' + e);
  const only = opt.only ? String(opt.only).toLowerCase() : null, ser = opt.series ? String(opt.series).toLowerCase() : null;
  const sexList = opt.sex === 'both' || !opt.sex ? ['Male', 'Female'] : [opt.sex], nTabs = +(opt.tabs || 4), sheets = !opt['no-sheets'];
  const jobs = [], skipped = [];
  for (const en of allEntries(specs)) {
    const full = en.path.join(' / ').toLowerCase();
    if (only && !full.includes(only)) continue;
    if (ser && !en.path[0].toLowerCase().includes(ser)) continue;
    if (opt.spec && !String(opt.spec).split(',').includes(en.spec)) continue;      // --spec A,B: entries served by these spec ids
    if (opt.new && fs.existsSync(path.join(OUT, ...en.path, 'entry.json'))) continue;
    const r = resolve(en, specs);
    if (!r) { skipped.push(en); continue; }
    if ((opt.existing && r.isNew) || (opt.branch && !r.isNew)) continue;      // --existing: the old set only; --branch: the br_ families only
    jobs.push({ en, r });
  }
  console.log(`${jobs.length} entries to export for ${sexList.join(' and ')}; ${skipped.length} have no clip source yet`);
  // Lead-ins (2026-12-05). A clip leads into a near-fall ladder when its entry's next says so. The other side of such a
  // clip, its mirror image and its "Not in the branch" copy are entries without a next of their own, and a clip that the
  // tree does not send to Near-Pin can still end on a hold with a ladder: they are lead-ins all the same (their criteria
  // carried scored: true, unlike their own originals). leadKeys: spec and tag of every entry whose next leads into a ladder.
  const leadKeys = new Set();
  for (const en of allEntries(specs)) { if (!LADDER_NEXT(en.next)) continue; const r = resolve(en, specs); if (r) leadKeys.add(`${en.spec}|${r.tag}`); }
  const results = new Map(), failed = [], t0 = Date.now(), verify = [], every = +(opt.verify || 0);
  let counter = 0;
  const s = await Session.start();
  try {
    await Promise.all(sexList.flatMap(sex => {
      const queue = jobs.slice();
      return Array.from({ length: Math.min(nTabs, Math.max(1, queue.length)) }, async (_, i) => {
        const page = await s.tab(sex, sex + i);
        for (let job; (job = queue.shift());) {
          const { en, r } = job, key = en.path.join('/');
          try {
            const clip = buildMove(r.spec, sex)[r.tag];
            await applyClip(page, clip);
            if (r.mirrored) await page.eval('window.__editor.api.mirror()');
            if (r.spec.footLock) {
              const fl = await page.eval(`${PAGE_FOOTLOCK}(${JSON.stringify({ spec: r.spec.footLock, tag: r.tag, mirrored: r.mirrored })})`);
              if (!fl.ok || fl.skipped.length) throw new Error('foot lock: ' + JSON.stringify(fl.error || fl.skipped));
            }
            // the part after the boundary: a single clip takes it from its label (a Fail written as a single is a defense)
            const res = resultOf(en), phase = r.tag === 'S' ? 'FollowThrough' : r.tag === 'F' ? 'Defense' : res === 'Fail' ? 'Defense' : res === 'Success' ? 'FollowThrough' : 'Scrap';
            // spec frames are 30 per second; window and count frames are scaled like every key
            // a clip that leads into a ladder (next Near-Pin or a hold's "Near Fall 2 Points") and has no count of its own
            // gets measured count states; its criteria are marked scored: false (the points start with the first rung)
            // A clip with back exposure outside the ladders (2026-12-04, TODO.md section 3, "Count states for the remaining
            // clips"): a throw, trip or turn with a landing (its UWW states, tools/uww_states.mjs) or a clip that starts in a
            // hold with a wrestler held on his back gets measured count states, scored, for the wrestler underneath; when the
            // measurement finds nothing, the clip gets none
            const exposed = () => {
              const land = statesOf(r.spec, r.tag, sex).find(x => /^Landing\./.test(x[2]));
              if (land) return land[4] || 'B';
              if (HOLD_POS.test(r.from || '')) return /\(A (bottom|held|under)/i.test(r.from) ? 'A' : 'B';
              return null;
            };
            // a lead-in: the entry's next leads into a ladder, or (for a clip that does not start in a hold) another entry of
            // the same clip of the spec does, or the clip ends on a hold with a ladder (leadKeys above)
            const leadIn = LADDER_NEXT(en.next) || (!HOLD_POS.test(r.from || '') && (leadKeys.has(`${en.spec}|${r.tag}`) || HOLD_POS.test(r.endsOn || '')));
            const at60 = f => Math.round(f * FPS / 30), bot = exposed(), cnt = countOf(r.spec, r.tag) || (leadIn
              ? { bottom: /\(A (bottom|held|under)/i.test(r.endsOn || '') ? 'A' : 'B', down: 'auto', criteria: 'auto', scored: false }
              : bot ? { bottom: bot, down: 'auto', criteria: 'auto' } : null);
            const arg = { clip: r.clip, fps: FPS, minSeconds: MIN_SECONDS, phase, technique: r.spec.id, mirrored: r.mirrored, result: res,
              series: en.series, entry: en.png || en.label, next: en.next || '', endsOn: r.endsOn || '', outcomeLead: 6, winner: winnerOf(en, r),
              window: r.spec.window ? { A: r.spec.window.A ? r.spec.window.A.map(at60) : null, B: r.spec.window.B ? r.spec.window.B.map(at60) : null } : null,
              count: cnt ? { criteria: cnt.criteria === 'auto' ? 'auto' : (cnt.criteria || []).map(v => v.map(at60)), down: cnt.down === 'auto' ? 'auto' : (cnt.down || []).map(v => v.map(at60)), bottom: cnt.bottom || 'B', scored: cnt.scored !== false } : null,
              downHeight: +(DOWN_HEIGHT * SEX[sex].k).toFixed(2),
              // spec.states (2026-12-04): notify states named like gameplay tags that tell the game what a clip shows
              // (the neutral cues of TODO.md 2.6): [[first, last, name, payload?, wrestler?], ...] in spec frames
              states: statesOf(r.spec, r.tag, sex).map(([a, b, name, payload, char]) => ({ f0: at60(a), f1: at60(b), name, payload: payload || {}, char: char || null })) };
            const prep = await page.eval(`${PAGE_PREPARE}({ ...${JSON.stringify({ ...arg, classes: CLASSES })}, pascal: ${pascal.toString()}, swapLR: ${swapLR.toString()}, stamp: ${stampNotify.toString()} })`);
            const ex = await page.eval('window.__editor.api.exportClip({ step: 1 })');
            const dir = path.join(OUT, ...en.path, sex);
            removeOwn(path.join(OUT, ...en.path), sex, [`${r.clip}.fbx`, `${r.clip}_A.fbx`, `${r.clip}_B.fbx`, `${r.clip}.notifies.json`, `${r.clip}.motion.json`]);
            fs.mkdirSync(dir, { recursive: true });
            const files = {};
            // spec.solo (the neutral cues, 2026-12-03): one wrestler, written as <clip>.fbx like the game's L_ clips (A only)
            if (r.spec.solo) { files.A = `${r.clip}.fbx`; fs.writeFileSync(path.join(dir, files.A), ex.files['A.fbx']); }
            else for (const id of ['A', 'B']) { files[id] = `${r.clip}_${id}.fbx`; fs.writeFileSync(path.join(dir, files[id]), ex.files[id + '.fbx']); }
            const sidecar = Object.keys(ex.files).find(k => k.endsWith('.notifies.json'));
            if (sidecar) {
              // the sidecar names the FBX files as they are written here
              const doc = JSON.parse(ex.files[sidecar]);
              doc.file = `${r.clip}.notifies.json`;
              doc.characters = (doc.characters || []).filter(c => files[c.id]);
              for (const c of doc.characters || []) if (files[c.id]) c.fbx = files[c.id];
              files.notifies = doc.file;
              fs.writeFileSync(path.join(dir, files.notifies), JSON.stringify(doc, null, 1));
            }
            files.project = `${r.clip}.motion.json`;
            fs.writeFileSync(path.join(dir, files.project), JSON.stringify(ex.project));
            if (sheets && sex === 'Male') {
              const n = 8, L = ex.meta.frameCount - 1, b = ex.meta.markers.find(k => k.kind === 'branch');
              const fr = Array.from({ length: n }, (_, k) => Math.round(k * L / (n - 1)));
              if (b) { let k = 0; fr.forEach((x, j) => { if (Math.abs(x - b.frame) < Math.abs(fr[k] - b.frame)) k = j; }); if (k > 0 && k < n - 1) fr[k] = b.frame; }
              const data = await page.eval('window.__editor.api.sheet(' + JSON.stringify({ frames: fr, views: [/A bottom|A held/.test(r.from || '') ? 'profileR' : 'profile'], cellW: 300, cols: n, overlay: false,
                title: `${en.path.join(' / ')}   ${r.clip}   ${ex.meta.frameCount} frames at ${ex.meta.fps} fps   ${ex.meta.duration.toFixed(2)} s` }) + ')');
              fs.writeFileSync(path.join(OUT, ...en.path, 'sheet.png'), Buffer.from(data.split(',')[1], 'base64'));
            }
            const meta = ex.meta, branch = meta.markers.find(k => k.kind === 'branch'), byType = {};
            for (const v of meta.validation) byType[v.type] = (byType[v.type] || 0) + 1;
            const rel = [...en.path, sex].join('/');
            if (every && counter++ % every === 0) {
              // expected joint positions in each actor's own space, Unreal component axes (x, z, y of the editor)
              const fr = [0, Math.round(meta.frameCount / 2), meta.frameCount - 1], exp = {};
              for (const f of fr) {
                const pr = await page.eval('window.__editor.api.probe(' + f + ')');
                exp[f] = Object.fromEntries(pr.chars.map(c => [c.id, Object.fromEntries(Object.entries(c.joints).map(([n, p]) => { const o = c.id === 'A' ? [p[0], p[1], p[2] + 70] : [-p[0], p[1], -(p[2] - 70)]; return [n, [o[0], o[2], o[1]]]; }))]));
              }
              verify.push({ clip: r.clip, sex, files: { A: rel + '/' + files.A, ...(files.B ? { B: rel + '/' + files.B } : {}) }, expected: exp });
            }
            const rec = results.get(key) || { en, r, sexes: {} };
            rec.sexes[sex] = {
              files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, rel + '/' + v])), fps: meta.fps, frames: meta.frameCount, duration: meta.duration,
              boundaryFrame: branch ? branch.frame : null, boundaryTime: branch ? branch.time : null, phases: meta.phases, markers: meta.markers, contacts: meta.contacts,
              notifies: meta.notifies || [], start: Object.fromEntries(meta.characters.map(c => [c.id, c.startOffset.unreal])), validation: byType,
              retimed: prep.retimed, sourceSeconds: +prep.sourceSeconds.toFixed(4),
            };
            results.set(key, rec);
          } catch (err) { failed.push({ entry: key, sex, error: String(err.message || err).split('\n')[0] }); }
        }
      });
    }));
  } finally { await s.close(); }
  for (const { en, r, sexes } of results.values()) {
    const first = Object.values(sexes)[0];
    fs.writeFileSync(path.join(OUT, ...en.path, 'entry.json'), JSON.stringify({
      series: en.series, entry: en.label, png: en.png || en.label, inPng: !en.extra, next: en.next || null, path: en.path.join('/'),
      clip: r.clip, technique: r.spec.id, title: r.spec.name || r.spec.id, source: r.file, family: r.family, kind: r.tag === 'S' ? 'success' : r.tag === 'F' ? 'defense' : 'single',
      side: en.side || r.spec.side || null, mirrored: r.mirrored, actor: r.spec.actor || 'A', from: r.from, endsOn: r.endsOn, result: resultOf(en), winner: winnerOf(en, r), onTop: onTopOf(r),
      ...(r.spec.solo ? { solo: true } : {}),
      origin: r.isNew ? 'new' : 'existing set',
      gameClip: GAME_CLIP[r.spec.id] || null, fps: first.fps, frames: first.frames, duration: first.duration, retimed: first.retimed, sourceSeconds: first.sourceSeconds,
      notifies: first.notifies.map(n => ({ name: n.name, type: n.type, time: n.time, duration: n.duration, track: n.track })), sexes,
    }, null, 1));
  }
  console.log(`exported ${results.size} entries (${[...results.values()].reduce((a, v) => a + Object.keys(v.sexes).length * 2, 0)} FBX) in ${((Date.now() - t0) / 1000).toFixed(0)} s; failed ${failed.length}; without source ${skipped.length}`);
  for (const f of failed.slice(0, 40)) console.log('   FAILED ' + JSON.stringify(f));
  if (failed.length) process.exitCode = 2;
  if (every) { fs.writeFileSync(path.join(OUT, 'verify.json'), JSON.stringify(verify)); console.log(`verify.json: ${verify.length} sampled clips`); }
  await index(specs);
}

// ---------------------------------------------------------------- index: INDEX.md, manifest.json, clips.csv
// (Near-Pin includes the ladders of the holds since 2026-12-01: a clip that ends in such a hold leads back to its ladder;
// the pins of the cradles and the tilt, and the arm-bar holds and the spladle hold since 2026-12-04)
const NEXT_POS = { 'Neutral': ['NEUTRAL'], 'Top / Down': ['TOP', 'BROKEN'], 'Top / Bottom': ['TOP', 'BROKEN'], 'Near-Pin': ['NEARFALL', 'PETERSON_HOLD', 'HIPOVER_HOLD', 'CRADLE_PIN', 'TILT_PIN', 'ARMBAR_NEAR', 'ARMBAR_DOUBLE', 'SPLADLE'], 'Pin Series': ['BROKEN'], 'Reversal Series': ['TOP'],
  'Mat Return Series': ['REAR'], 'Stalemate': ['OVER_UNDER', 'FRONTHEAD'] };
const endMatches = (next, endsOn) => { const want = NEXT_POS[next]; return !want || !endsOn ? null : want.some(w => endsOn.toUpperCase().startsWith(w)); };

const csvRow = (rec, sex, v) => [rec.series, rec.entry, rec.next || '', rec.clip, sex, rec.origin, rec.source, v.fps, v.frames, v.duration, v.boundaryFrame ?? '', rec.from || '', rec.endsOn || '',
  v.notifies.map(n => n.name).join(' '), v.files.A, v.files.B || '', Object.entries(v.validation).map(([k, n]) => k + ':' + n).join(' ')];

async function index(specsIn) {
  const specs = specsIn || (await loadSpecs()).specs, entries = allEntries(specs);
  const md = ['# Branch library', '', 'One folder per series of `Animation_Branch.png`, one folder per move, `Male/` and `Female/` inside it.',
    'Each sex folder holds `<clip>_A.fbx` (the wrestler who performs the technique), `<clip>_B.fbx` (the opponent), `<clip>.notifies.json` and `<clip>.motion.json` (the editable project).',
    '`sheet.png` shows eight frames of the male clip. `entry.json` records the source, timing and notifies.', '',
    'Status: **existing** = the clip was in the set and was re-exported; **new** = written for the branch; **MISSING** = no clip yet.',
    '"Ends on" is the position of the last frame. It is bold where it differs from the position that the parenthesis of the PNG asks for.',
    '"Winner" is who wins the hold: A performs the named technique, so Success is A and Fail is B. Where Fail and Success of a move lead to the same place, the winner must end on top; **not on top** marks the clips that break this.', ''];
  // manifest.json: `clips` names every clip once (the import list of tools/unreal_import_wrestling.py), `entries` every folder
  const clips = [], solo = [], gameOriginals = [], entriesOut = [], seenClip = new Set(), csv = [['series', 'entry', 'next', 'clip', 'sex', 'status', 'source', 'fps', 'frames', 'seconds', 'boundaryFrame', 'from', 'endsOn', 'notifies', 'fileA', 'fileB', 'problems']];
  const counts = { total: 0, png: 0, existing: 0, new: 0, missing: 0, exported: 0, mismatch: 0, winnerNotOnTop: 0 }, samePairs = sameNextPairs(entries);
  let lastSeries = null, lastParent = null;
  const seriesMeta = new Map();
  const collect = (list, p) => { for (const s of list) { const q = [...p, folderOf(s.series)]; seriesMeta.set(q.join('/'), s); if (s.children) collect(s.children, q); } };
  collect(TREE, []);
  // Ruleset legality and response data (tools/clip_meta.mjs; TODO.md 2.2 and 2.7) are merged into the record of every
  // entry here and written back to its entry.json when they changed: the index alone carries a change of that table
  // into entry.json and manifest.json, without a bake. (legal judges a technique on its Success clip, hence all
  // records are read first.)
  const recText = new Map(), recs = new Map();
  for (const en of entries) {
    const ej = path.join(OUT, ...en.path, 'entry.json');
    if (fs.existsSync(ej)) { recText.set(ej, fs.readFileSync(ej, 'utf8')); recs.set(ej, JSON.parse(recText.get(ej))); }
  }
  const meta = clipMeta([...recs.values()]);
  let metaWritten = 0;
  for (const en of entries) {
    const r = resolve(en, specs), dir = path.join(OUT, ...en.path), ej = path.join(dir, 'entry.json');
    const rec = recs.get(ej) || null;
    if (rec && r) {
      meta.apply(rec);
      const text = JSON.stringify(rec, null, 1);
      if (text !== recText.get(ej)) { fs.writeFileSync(ej, text); metaWritten++; }
    }
    // the series folder is the longest prefix of the path that names a series
    let sp = en.path.slice(0, 1);
    for (let i = en.path.length - 1; i >= 1; i--) if (seriesMeta.has(en.path.slice(0, i).join('/'))) { sp = en.path.slice(0, i); break; }
    const sKey = sp.join('/');
    if (sKey !== lastSeries) {
      const sm = seriesMeta.get(sKey);
      md.push('', `${'#'.repeat(Math.min(4, 1 + sp.length))} ${sp.join(' / ')}`, '');
      if (sm && sm.note) md.push(sm.note, '');
      if (sm && sm.links && sm.links.length) md.push(`Leads to: ${sm.links.join(', ')}.`, '');
      md.push('| Entry | Next | Clip | Status | Seconds | Ends on | Winner |', '| --- | --- | --- | --- | --- | --- | --- |');
      lastSeries = sKey;
    }
    counts.total++; if (!en.extra) counts.png++;
    const depth = en.path.length - sp.length - 1, name = `${'↳ '.repeat(Math.max(0, depth))}${en.label}${en.extra ? ' *(not in the PNG)*' : ''}${en.png ? ` *(PNG: "${en.png}")*` : ''}`;
    let status = 'MISSING', secs = '', ends = '', win = '';
    if (r) {
      status = r.isNew ? 'new' : 'existing'; counts[status]++;
      if (GAME_CLIP[r.spec.id]) status += ` (the game had ${GAME_CLIP[r.spec.id]})`;
      const ok = endMatches(en.next, r.endsOn);
      ends = r.endsOn ? (ok === false ? `**${r.endsOn}**` : r.endsOn) : '';
      if (ok === false) counts.mismatch++;
      const w = winnerOf(en, r), top = onTopOf(r);
      win = w === 'none' ? '' : w;
      if (samePairs.has(en.path.join('/')) && top && w !== 'none' && top !== w) { win += ' **not on top**'; counts.winnerNotOnTop++; }
      if (rec) { counts.exported++; secs = rec.duration.toFixed(2) + (rec.retimed ? ` (was ${rec.sourceSeconds.toFixed(2)})` : ''); } else status += ', not exported';
    } else if (rec) { status = 'made in the editor'; counts.exported++; counts.manual = (counts.manual || 0) + 1; secs = rec.duration.toFixed(2); }
    else counts.missing++;
    md.push(`| ${name} | ${en.next || ''} | ${r ? '`' + r.clip + '`' : ''} | ${status} | ${secs} | ${ends} | ${win} |`);
    if (rec) for (const [sex, v] of Object.entries(rec.sexes)) {
      entriesOut.push({ series: rec.series, entry: rec.entry, next: rec.next, path: rec.path, clip: rec.clip, sex, inPng: rec.inPng, origin: rec.origin, files: v.files });
      if (seenClip.has(rec.clip + '|' + sex)) { csv.push(csvRow(rec, sex, v)); continue; }
      seenClip.add(rec.clip + '|' + sex);
      clips.push({ clip: rec.clip, technique: rec.technique, title: rec.title, family: rec.family, sex, side: rec.side, mirrored: rec.mirrored, kind: rec.kind, actor: rec.actor,
        from: rec.from, to: rec.endsOn, series: rec.series, entry: rec.entry, next: rec.next, path: rec.path, origin: rec.origin, files: v.files, fps: v.fps, frames: v.frames, duration: v.duration,
        boundaryFrame: v.boundaryFrame, boundaryTime: v.boundaryTime, phases: v.phases, markers: v.markers, contacts: v.contacts, notifies: v.notifies, start: v.start, validation: v.validation,
        ...(v.legal ? { legal: v.legal } : {}), ...(v.response ? { response: v.response } : {}),
        ...(rec.solo ? { solo: true } : {}) });
      csv.push(csvRow(rec, sex, v));
    }
  }
  // clips baked by hand into folders that the tree does not name (node tools/branch.mjs bake)
  const known = new Set(entries.map(en => en.path.join('/'))), manual = [];
  const scan = (dir, parts) => {
    for (const d of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) {
      if (!d.isDirectory() || d.name === 'Male' || d.name === 'Female' || d.name === 'original 30 fps') continue;
      const p = [...parts, d.name], ej = path.join(dir, d.name, 'entry.json');
      if (fs.existsSync(ej) && !known.has(p.join('/'))) manual.push({ p, rec: JSON.parse(fs.readFileSync(ej, 'utf8')) });
      scan(path.join(dir, d.name), p);
    }
  };
  scan(OUT, []);
  for (const [title, pick, key] of [['Game originals', m => m.rec.origin === 'game original', 'game'], ['Made in the editor, in folders that the branch does not name', m => m.rec.origin !== 'game original', 'manual']]) {
    const rows = manual.filter(pick);
    if (!rows.length) continue;
    md.push('', `## ${title}`, '');
    if (key === 'game') md.push('The clips that were in the game, imported from `Existing/` and baked at 60 fps with their duration unchanged. `original 30 fps/` in each sex folder holds the files as Unreal exported them. A clip marked solo has one wrestler. The folders `Position idles / <POS> (mirror image)` hold the mirror images of the eight position idles, made from them with the editor\'s whole-clip mirror (`node tools/branch.mjs mirror-idles`), on which the Left and mirror-image clips start and end; the game has no such clips, so they have no `original 30 fps/`.', '');
    md.push('| Folder | Clip | Seconds |', '| --- | --- | --- |');
    for (const { p, rec } of rows) {
      md.push(`| ${p.join(' / ')}${rec.solo ? ' *(solo)*' : ''} | \`${rec.clip}\` | ${rec.duration.toFixed(2)} |`);
      counts[key] = (counts[key] || 0) + 1;
      for (const [sex, v] of Object.entries(rec.sexes)) csv.push(csvRow(rec, sex, v));
      for (const [sex, v] of Object.entries(rec.sexes)) (rec.solo ? solo : key === 'game' ? gameOriginals : clips).push({ clip: rec.clip, technique: rec.technique, title: rec.title, family: rec.family, sex, side: null, mirrored: !!rec.mirrored, ...(rec.mirrorOf ? { mirrorOf: rec.mirrorOf } : {}), kind: rec.kind,
        actor: 'A', from: null, to: null, series: rec.series, entry: rec.entry, next: null, path: rec.path, origin: rec.origin, files: v.files, fps: v.fps, frames: v.frames, duration: v.duration,
        boundaryFrame: v.boundaryFrame, boundaryTime: v.boundaryTime, phases: v.phases, markers: v.markers, contacts: v.contacts, notifies: v.notifies, start: v.start, validation: v.validation });
    }
  }
  md.splice(8, 0, '', `Entries: ${counts.total} (${counts.png} of the PNG, ${counts.total - counts.png} further clips of the set). Existing: ${counts.existing}. New: ${counts.new}. Missing: ${counts.missing}. Exported: ${counts.exported}. End position differs from the PNG: ${counts.mismatch}. Winner not on top: ${counts.winnerNotOnTop}.`);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'INDEX.md'), md.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ generator: 'Motion Editor 1.2 / tools/branch.mjs export', fps: FPS, rootMotion: false,
    convention: 'Actor roots are static: A at X=-70 facing +X, B at X=+70 facing -X (Unreal axes, cm). A performs the technique. Files are relative to this folder. "clips" names every clip once; "entries" names every folder of the branch, and the same clip can serve several entries. "gameOriginals" are the clips that were in the game, "solo" those of them with one wrestler. A clip of "clips" with solo: true (the neutral cues) has one wrestler too: files.A is <clip>.fbx and there is no B.',
    counts, clips, entries: entriesOut, gameOriginals, solo }, null, 1));
  fs.writeFileSync(path.join(OUT, 'clips.csv'), csv.map(row => row.map(v => (/[",]/.test(String(v)) ? JSON.stringify(String(v)) : v)).join(',')).join('\n') + '\n');
  console.log(`index: ${JSON.stringify(counts)}`);
  const lg = clips.filter(c => c.legal), off = k => lg.filter(c => !c.legal[k]).length;
  console.log(`clip data: ${metaWritten} entry.json updated; legal on ${lg.length} clips (not in folkstyle ${off('folk')}, freestyle ${off('free')}, Greco-Roman ${off('greco')}); response data on ${clips.filter(c => c.response).length} clips`
    + (meta.missing.size ? `; NO response data yet for ${[...meta.missing].join(', ')} (tools/clip_meta.mjs, RESPONSE_ID)` : ''));
}

// ---------------------------------------------------------------- bake: a project saved from the editor
// Loads <file.motion.json> (top bar Save), bakes it at 60 fps and writes the FBX pair, the notifies sidecar and the
// project into Branch/<Series>/<Move>/<Sex>/. The project must have been made on the character of --sex.
async function bake() {
  const file = files[0], to = opt.to, sex = opt.sex || 'Male';
  if (!file || !to || to === true) throw new Error('usage: node tools/branch.mjs bake <file.motion.json> --to "<Series>/<Move>" [--sex Male|Female]');
  const project = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8')), parts = String(to).split(/[\\/]+/).map(folderOf).filter(Boolean);
  const s = await Session.start();
  try {
    const page = await s.tab(sex);
    await page.eval(`window.__editor.api.setProject(${JSON.stringify(project)}, { frame: 0 })`);
    const t = await page.eval(`(() => { const api = window.__editor.api, now = api.timing(); return now.fps === ${FPS} ? { ok: true, ...now } : api.setTiming({ fps: ${FPS}, keep: "duration" }); })()`);
    if (!t.ok) throw new Error('timing: ' + t.error);
    const name = await page.eval('window.__editor.app.project.name'), clip = folderOf(name).replace(/ /g, '_');
    const ex = await page.eval('window.__editor.api.exportClip({ step: 1 })'), dir = path.join(OUT, ...parts, sex), out = {};
    fs.mkdirSync(dir, { recursive: true });
    for (const id of ['A', 'B']) { out[id] = `${clip}_${id}.fbx`; fs.writeFileSync(path.join(dir, out[id]), ex.files[id + '.fbx']); }
    const sidecar = Object.keys(ex.files).find(k => k.endsWith('.notifies.json'));
    if (sidecar) {
      const doc = JSON.parse(ex.files[sidecar]);
      doc.file = `${clip}.notifies.json`;
      for (const c of doc.characters || []) if (out[c.id]) c.fbx = out[c.id];
      out.notifies = doc.file; fs.writeFileSync(path.join(dir, out.notifies), JSON.stringify(doc, null, 1));
    }
    out.project = `${clip}.motion.json`; fs.writeFileSync(path.join(dir, out.project), JSON.stringify(ex.project));
    const meta = ex.meta, branch = meta.markers.find(k => k.kind === 'branch'), byType = {}, rel = [...parts, sex].join('/');
    for (const v of meta.validation) byType[v.type] = (byType[v.type] || 0) + 1;
    const ej = path.join(OUT, ...parts, 'entry.json'), prev = fs.existsSync(ej) ? JSON.parse(fs.readFileSync(ej, 'utf8')) : null;
    const rec = prev && prev.origin === 'made in the editor' ? prev : { series: parts[0], entry: parts[parts.length - 1], png: parts[parts.length - 1], inPng: true, next: null, path: parts.join('/'),
      clip, technique: clip, title: name, source: path.relative(ANIM, path.resolve(file)).replace(/\\/g, '/'), family: 'manual', kind: branch ? 'branch' : 'single', side: null, mirrored: false,
      actor: 'A', from: null, endsOn: null, origin: 'made in the editor', gameClip: null, sexes: {} };
    Object.assign(rec, { fps: meta.fps, frames: meta.frameCount, duration: meta.duration, retimed: false, sourceSeconds: meta.duration,
      notifies: (meta.notifies || []).map(n => ({ name: n.name, type: n.type, time: n.time, duration: n.duration, track: n.track })) });
    rec.sexes[sex] = { files: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, rel + '/' + v])), fps: meta.fps, frames: meta.frameCount, duration: meta.duration,
      boundaryFrame: branch ? branch.frame : null, boundaryTime: branch ? branch.time : null, phases: meta.phases, markers: meta.markers, contacts: meta.contacts,
      notifies: meta.notifies || [], start: Object.fromEntries(meta.characters.map(c => [c.id, c.startOffset.unreal])), validation: byType, retimed: false, sourceSeconds: meta.duration };
    fs.writeFileSync(ej, JSON.stringify(rec, null, 1));
    console.log(`${clip}: ${meta.frameCount} frames at ${meta.fps} fps, ${meta.duration.toFixed(3)} s, ${(meta.notifies || []).length} notifies, problems ${JSON.stringify(byType)}`);
    console.log('written to ' + path.relative(ANIM, dir).replace(/\\/g, '/'));
    if (!(meta.notifies || []).length) console.log('NOTE: the project has no Anim Notifies (Markers & Notifies tab, N).');
    if (meta.duration < 2 - 1e-6 || meta.duration > 3 + 1e-6) console.log('NOTE: the clip is not 2 to 3 s long.');
  } finally { await s.close(); }
  await index();
}

// ---------------------------------------------------------------- game: the clips that were in the game (Existing/)
// The game's own clips are binary FBX exported from Unreal, one file per wrestler at 30 fps. Each pair is imported
// into the editor (exact fit: stock controls plus FK residuals), keeps its duration, and is baked at 60 fps with an
// Outcome notify. The files as Unreal exported them are copied next to the result ("original 30 fps").
const GAME_GROUP = { L: 'Locomotion', S: 'Position idles', T: 'Techniques' };
const words = s => s.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
function gameEntry(stem) {
  const m = /^T_(.+)_([SF])$/.exec(stem);
  if (m) return { group: GAME_GROUP.T, label: `${words(m[1])} ${m[2] === 'S' ? 'Success' : 'Fail'}`, result: m[2] === 'S' ? 'Success' : 'Fail' };
  return { group: GAME_GROUP[stem[0]] || 'Other', label: words(stem.slice(2)), result: 'Done' };
}
const PAGE_IMPORT = `(async job => {
  const e = window.__editor, api = e.api, out = { fit: [] };
  for (const [ci, url] of job.urls.entries()) {
    const buf = await (await fetch(url)).arrayBuffer();
    const clips = await e.io.clipIo.clipsFromFile(new File([buf], url.split("/").pop()), ci);
    if (!clips.length) throw new Error("no animation in " + url);
    e.io.clips.quickLoad(clips[0]);
    const li = api.fbxRoundTrip().lastImport || {}, res = li.residual || {};
    out.fit.push({ maxPos: res.maxPos ?? null, maxRot: res.maxRot ?? null, clipFps: clips[0].fps, clipLength: clips[0].length });
  }
  for (const n of api.notifies()) api.removeNotify(n.id);
  const p = e.app.project;
  p.name = job.clip; p.take = ""; e.io.store.commit("settings");
  out.source = { fps: p.fps, length: p.length };
  const t = api.setTiming({ fps: job.fps, keep: "duration" });
  if (!t.ok) throw new Error("timing: " + t.error);
  const L = e.app.project.length;
  const outcome = { name: "Outcome_" + job.result, f: Math.max(0, L - 6), track: "Flow", payload: { series: "Game originals", entry: job.entry, result: job.result, winner: job.result === "Success" ? "A" : job.result === "Fail" ? "B" : "none", winnerRole: job.result === "Success" ? "performer" : job.result === "Fail" ? "opponent" : "none", technique: job.clip } };
  if (!api.addNotify(job.stamp && job.classes ? job.stamp(outcome, job.classes) : outcome)) throw new Error("notify refused");
  out.timing = t;
  return out;
})`;

async function game() {
  const src = path.join(ANIM, opt.from || 'Existing'), sexList = opt.sex && opt.sex !== 'both' ? [opt.sex] : ['Male', 'Female'], root = 'Game originals';
  const { buildClip } = await import('./dsl.mjs'), { NA, NB } = await import('./poses_base.mjs');
  const only = opt.only ? String(opt.only).toLowerCase() : null, failed = [], results = new Map(), t0 = Date.now();
  const s = await Session.start();
  try {
    await Promise.all(sexList.map(async sex => {
      const dir = path.join(src, sex);
      if (!fs.existsSync(dir)) return;
      const page = await s.tab(sex), stems = new Map();
      for (const f of fs.readdirSync(dir).sort()) {
        if (!f.toLowerCase().endsWith('.fbx')) continue;
        const stem = f.replace(/\.fbx$/i, '').replace(/_[AB]$/, ''), it = stems.get(stem) || {};
        it[/_A\.fbx$/i.test(f) ? 'A' : /_B\.fbx$/i.test(f) ? 'B' : 'solo'] = f;
        stems.set(stem, it);
      }
      // a clean pair on the neutral position, so that every import starts from the actor roots at x = -70 and +70
      const reset = buildClip({ name: 'reset', keys: [[0, NA, NB], [30, NA, NB]], sex });
      for (const [stem, it] of stems) {
        if (only && !stem.toLowerCase().includes(only)) continue;
        const g = gameEntry(stem), parts = [root, g.group, folderOf(g.label)], key = parts.join('/');
        try {
          const pairFiles = it.A && it.B ? [it.A, it.B] : [it.solo || it.A || it.B], solo = pairFiles.length === 1;
          await applyClip(page, reset);
          const urls = pairFiles.map(f => pathToFileURL(path.join(dir, f)).href);
          const prep = await page.eval(`${PAGE_IMPORT}({ ...${JSON.stringify({ urls, clip: stem, fps: FPS, result: g.result, entry: g.label, classes: CLASSES })}, stamp: ${stampNotify.toString()} })`);
          const ex = await page.eval('window.__editor.api.exportClip({ step: 1 })');
          const out = path.join(OUT, ...parts, sex), files = {};
          removeOwn(path.join(OUT, ...parts), sex, [`${stem}.fbx`, `${stem}_A.fbx`, `${stem}_B.fbx`, `${stem}.notifies.json`, `${stem}.motion.json`]);
          fs.mkdirSync(path.join(out, 'original 30 fps'), { recursive: true });
          for (const f of pairFiles) fs.copyFileSync(path.join(dir, f), path.join(out, 'original 30 fps', f));
          if (solo) { files.A = `${stem}.fbx`; fs.writeFileSync(path.join(out, files.A), ex.files['A.fbx']); }
          else for (const id of ['A', 'B']) { files[id] = `${stem}_${id}.fbx`; fs.writeFileSync(path.join(out, files[id]), ex.files[id + '.fbx']); }
          const sidecar = Object.keys(ex.files).find(k => k.endsWith('.notifies.json'));
          if (sidecar) {
            const doc = JSON.parse(ex.files[sidecar]);
            doc.file = `${stem}.notifies.json`;
            doc.characters = (doc.characters || []).filter(c => files[c.id]);
            for (const c of doc.characters) c.fbx = files[c.id];
            files.notifies = doc.file; fs.writeFileSync(path.join(out, files.notifies), JSON.stringify(doc, null, 1));
          }
          files.project = `${stem}.motion.json`; fs.writeFileSync(path.join(out, files.project), JSON.stringify(ex.project));
          if (sex === 'Male' && !opt['no-sheets']) {
            const n = 8, L = ex.meta.frameCount - 1, fr = Array.from({ length: n }, (_, k) => Math.round(k * L / (n - 1)));
            const data = await page.eval('window.__editor.api.sheet(' + JSON.stringify({ frames: fr, views: ['profile'], cellW: 300, cols: n, overlay: false,
              title: `${parts.join(' / ')}   ${stem}   ${ex.meta.frameCount} frames at ${ex.meta.fps} fps   ${ex.meta.duration.toFixed(2)} s` }) + ')');
            fs.writeFileSync(path.join(OUT, ...parts, 'sheet.png'), Buffer.from(data.split(',')[1], 'base64'));
          }
          const meta = ex.meta, byType = {}, rel = [...parts, sex].join('/');
          for (const v of meta.validation) byType[v.type] = (byType[v.type] || 0) + 1;
          const rec = results.get(key) || { parts, stem, g, solo, sexes: {} };
          rec.sexes[sex] = { files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, rel + '/' + v])), originals: pairFiles.map(f => rel + '/original 30 fps/' + f),
            fps: meta.fps, frames: meta.frameCount, duration: meta.duration, boundaryFrame: null, boundaryTime: null, phases: meta.phases, markers: meta.markers, contacts: meta.contacts,
            notifies: meta.notifies || [], start: Object.fromEntries(meta.characters.map(c => [c.id, c.startOffset.unreal])), validation: byType, retimed: false,
            sourceSeconds: +(prep.source.length / prep.source.fps).toFixed(4), sourceFps: prep.source.fps, fit: prep.fit };
          results.set(key, rec);
        } catch (err) { failed.push({ clip: stem, sex, error: String(err.message || err).split('\n')[0] }); }
      }
    }));
  } finally { await s.close(); }
  let worst = 0;
  for (const { parts, stem, g, solo, sexes } of results.values()) {
    const first = Object.values(sexes)[0];
    for (const v of Object.values(sexes)) for (const f of v.fit) worst = Math.max(worst, f.maxPos || 0);
    fs.writeFileSync(path.join(OUT, ...parts, 'entry.json'), JSON.stringify({ series: root, entry: g.label, png: g.label, inPng: false, next: null, path: parts.join('/'), clip: stem, technique: stem,
      title: g.label, source: `Existing/<sex>/${stem}${solo ? '' : '_A|_B'}.fbx`, family: 'game', kind: g.result === 'Success' ? 'success' : g.result === 'Fail' ? 'defense' : 'single', side: null, mirrored: false,
      actor: 'A', from: null, endsOn: null, origin: 'game original', solo, gameClip: stem, fps: first.fps, frames: first.frames, duration: first.duration, retimed: false, sourceSeconds: first.sourceSeconds,
      notifies: first.notifies.map(n => ({ name: n.name, type: n.type, time: n.time, duration: n.duration, track: n.track })), sexes }, null, 1));
  }
  console.log(`game originals: ${results.size} clips re-exported at ${FPS} fps in ${((Date.now() - t0) / 1000).toFixed(0)} s; failed ${failed.length}; largest fit error ${worst.toFixed(4)} cm`);
  for (const f of failed.slice(0, 40)) console.log('   FAILED ' + JSON.stringify(f));
  if (failed.length) process.exitCode = 2;
  const man = path.join(src, 'unreal_export_manifest.json');
  if (fs.existsSync(man)) { fs.mkdirSync(path.join(OUT, root), { recursive: true }); fs.copyFileSync(man, path.join(OUT, root, 'unreal_export_manifest.json')); }
  await index();
}

// ---------------------------------------------------------------- mirror-idles: the mirror images of the game's position idles
// The Left clips and the mirror images of the library are made with the editor's whole-clip mirror (api.mirror(): left and
// right exchanged in each actor's own frame, the FBX X negated; A stays at x = -70 facing +x, B at +70). They start and end on
// the mirror images of the game's positions, which the game does not have. This writes them next to the idles, made with the
// same mirror from the 60 fps projects of Game originals/Position idles/<POS>: Position idles/<POS> (mirror image)/<Sex>/
// S_<POS>_Mirror_A.fbx, _B.fbx, .motion.json, .notifies.json, sheet.png and entry.json. They have no Unreal original
// (no "original 30 fps" folder). (2026-12-01)
async function mirrorIdles() {
  const root = path.join(OUT, 'Game originals', 'Position idles'), sexList = opt.sex && opt.sex !== 'both' ? [opt.sex] : ['Male', 'Female'];
  const only = opt.only ? String(opt.only).toLowerCase() : null, failed = [], results = new Map(), t0 = Date.now();
  const positions = fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory() && !/\(mirror image\)$/.test(d.name)).map(d => d.name).sort();
  const s = await Session.start();
  try {
    await Promise.all(sexList.map(async sex => {
      const page = await s.tab(sex);
      for (const pos of positions) {
        if (only && !pos.toLowerCase().includes(only)) continue;
        const src = path.join(root, pos, sex), pf = fs.existsSync(src) ? fs.readdirSync(src).find(f => f.endsWith('.motion.json')) : null;
        if (!pf) continue;
        const stem0 = pf.replace(/\.motion\.json$/, ''), stem = `${stem0}_Mirror`, label = `${pos} (mirror image)`, parts = ['Game originals', 'Position idles', label];
        try {
          const project = JSON.parse(fs.readFileSync(path.join(src, pf), 'utf8'));
          await page.eval(`window.__editor.api.setProject(${JSON.stringify(project)}, { frame: 0 })`);
          const had = fs.readdirSync(src).some(f => f.endsWith('.notifies.json'));
          const prep = await page.eval(`(job => { const e = window.__editor, api = e.api;
            api.mirror();
            const p = e.app.project; p.name = job.clip; p.take = ""; e.io.store.commit("settings");
            const t = api.timing().fps === job.fps ? { ok: true } : api.setTiming({ fps: job.fps, keep: "duration" });
            if (!t.ok) throw new Error("timing: " + t.error);
            for (const n of api.notifies()) api.removeNotify(n.id);
            const L = e.app.project.length;
            const outcome = { name: "Outcome_Done", f: Math.max(0, L - 6), track: "Flow", payload: { series: "Game originals", entry: job.entry, result: "Done", winner: "none", winnerRole: "none", technique: job.clip } };
            if (job.had && !api.addNotify(job.stamp && job.classes ? job.stamp(outcome, job.classes) : outcome)) throw new Error("notify refused");
            return { length: L, fps: e.app.project.fps };
          })({ ...${JSON.stringify({ clip: stem, entry: label, fps: FPS, had, classes: CLASSES })}, stamp: ${stampNotify.toString()} })`);
          const ex = await page.eval('window.__editor.api.exportClip({ step: 1 })');
          const out = path.join(OUT, ...parts, sex), files = {};
          removeOwn(path.join(OUT, ...parts), sex, [`${stem}_A.fbx`, `${stem}_B.fbx`, `${stem}.notifies.json`, `${stem}.motion.json`]);
          fs.mkdirSync(out, { recursive: true });
          for (const id of ['A', 'B']) { files[id] = `${stem}_${id}.fbx`; fs.writeFileSync(path.join(out, files[id]), ex.files[id + '.fbx']); }
          const sidecar = Object.keys(ex.files).find(k => k.endsWith('.notifies.json'));
          if (sidecar && had) {
            const doc = JSON.parse(ex.files[sidecar]);
            doc.file = `${stem}.notifies.json`;
            for (const c of doc.characters || []) if (files[c.id]) c.fbx = files[c.id];
            files.notifies = doc.file; fs.writeFileSync(path.join(out, files.notifies), JSON.stringify(doc, null, 1));
          }
          files.project = `${stem}.motion.json`; fs.writeFileSync(path.join(out, files.project), JSON.stringify(ex.project));
          if (sex === 'Male' && !opt['no-sheets']) {
            const n = 8, L = ex.meta.frameCount - 1, fr = Array.from({ length: n }, (_, k) => Math.round(k * L / (n - 1)));
            const data = await page.eval('window.__editor.api.sheet(' + JSON.stringify({ frames: fr, views: ['profile'], cellW: 300, cols: n, overlay: false,
              title: `${parts.join(' / ')}   ${stem}   ${ex.meta.frameCount} frames at ${ex.meta.fps} fps   ${ex.meta.duration.toFixed(2)} s` }) + ')');
            fs.writeFileSync(path.join(OUT, ...parts, 'sheet.png'), Buffer.from(data.split(',')[1], 'base64'));
          }
          const meta = ex.meta, byType = {}, rel = [...parts, sex].join('/');
          for (const v of meta.validation) byType[v.type] = (byType[v.type] || 0) + 1;
          const rec = results.get(label) || { parts, stem, stem0, pos, label, sexes: {} };
          rec.sexes[sex] = { files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, rel + '/' + v])), mirrorOf: `Game originals/Position idles/${pos}/${sex}/${pf}`,
            fps: meta.fps, frames: meta.frameCount, duration: meta.duration, boundaryFrame: null, boundaryTime: null, phases: meta.phases, markers: meta.markers, contacts: meta.contacts,
            notifies: meta.notifies || [], start: Object.fromEntries(meta.characters.map(c => [c.id, c.startOffset.unreal])), validation: byType, retimed: false, sourceSeconds: meta.duration };
          results.set(label, rec);
        } catch (err) { failed.push({ clip: stem, sex, error: String(err.message || err).split('\n')[0] }); }
      }
    }));
  } finally { await s.close(); }
  for (const { parts, stem, stem0, pos, label, sexes } of results.values()) {
    const first = Object.values(sexes)[0];
    fs.writeFileSync(path.join(OUT, ...parts, 'entry.json'), JSON.stringify({ series: 'Game originals', entry: label, png: label, inPng: false, next: null, path: parts.join('/'), clip: stem, technique: stem,
      title: label, source: `Game originals/Position idles/${pos}/<sex>/${stem0}.motion.json, mirrored with the editor's whole-clip mirror (api.mirror())`, family: 'game', kind: 'single', side: null,
      mirrored: true, mirrorOf: `Game originals/Position idles/${pos}`, unrealOriginal: false,
      note: 'Mirror image of the game\'s position idle, made for the Left and mirror-image clips of the library; the game has no such clip, so there is no "original 30 fps" folder.',
      actor: 'A', from: null, endsOn: null, origin: 'game original', solo: false, gameClip: null, fps: first.fps, frames: first.frames, duration: first.duration, retimed: false,
      sourceSeconds: first.sourceSeconds, notifies: first.notifies.map(n => ({ name: n.name, type: n.type, time: n.time, duration: n.duration, track: n.track })), sexes }, null, 1));
  }
  console.log(`mirror idles: ${results.size} written in ${((Date.now() - t0) / 1000).toFixed(0)} s; failed ${failed.length}`);
  for (const f of failed) console.log('   FAILED ' + JSON.stringify(f));
  if (failed.length) process.exitCode = 2;
  await index();
}

// ---------------------------------------------------------------- stamp: notify classes on the clips that are on disk
// Writes the Blueprint class path and payload.properties of every notify (tools/notify_classes.mjs) into the clips that
// are already exported, without baking: the notifies of each sex in entry.json, the sidecar <clip>.notifies.json and the
// project <clip>.motion.json (a project loaded into the editor then exports the same sidecar). The FBX files are not
// touched: their curves and their editor block stay as they were baked. Only files that change are written, so a second
// run writes nothing. Then INDEX.md, manifest.json and clips.csv are rewritten. (2026-12-04)
//   --only <text>   entries whose path contains the text      --dry-run   count, write nothing
async function stamp() {
  if (!CLASSES) throw new Error('stamp: with --notify-classes none there is nothing to write');
  const only = opt.only ? String(opt.only).toLowerCase() : null, dry = !!opt['dry-run'];
  const n = { entries: 0, notifies: 0, entryFiles: 0, sidecars: 0, projects: 0, missing: 0 };
  const put = (file, before, text) => { if (text === before) return 0; if (!dry) fs.writeFileSync(file, text); return 1; };
  const one = (dir, rel) => {
    const ej = path.join(dir, 'entry.json'), text = fs.readFileSync(ej, 'utf8'), rec = JSON.parse(text);
    n.entries++;
    for (const v of Object.values(rec.sexes || {})) {
      n.notifies += stampList(v.notifies, CLASSES);
      for (const [key, list] of [['notifies', 'sidecars'], ['project', 'projects']]) {
        const f = v.files && v.files[key] ? path.join(OUT, v.files[key]) : null;
        if (!f) continue;
        if (!fs.existsSync(f)) { n.missing++; console.log(`   MISSING ${v.files[key]} (named by ${rel}/entry.json)`); continue; }
        const before = fs.readFileSync(f, 'utf8'), doc = JSON.parse(before);
        if (!stampList(doc.notifies, CLASSES)) continue;
        // each file keeps the layout its export gave it: the sidecar indented by one space, the project compact
        n[list] += put(f, before, key === 'notifies' ? JSON.stringify(doc, null, 1) : JSON.stringify(doc));
      }
    }
    n.entryFiles += put(ej, text, JSON.stringify(rec, null, 1));
  };
  const walk = (dir, parts) => {
    for (const d of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) {
      if (!d.isDirectory() || d.name === 'Male' || d.name === 'Female' || d.name === 'original 30 fps') continue;
      const sub = path.join(dir, d.name), p = [...parts, d.name], rel = p.join('/');
      if (fs.existsSync(path.join(sub, 'entry.json')) && (!only || rel.toLowerCase().includes(only))) one(sub, rel);
      walk(sub, p);
    }
  };
  walk(OUT, []);
  console.log(`stamp${dry ? ' (dry run, nothing written)' : ''}: ${n.entries} entries; ${n.notifies} notifies changed in ${n.entryFiles} entry.json; ${n.sidecars} sidecars and ${n.projects} projects ${dry ? 'would be ' : ''}rewritten; ${n.missing} files missing`);
  for (const [kind, p] of Object.entries(CLASSES)) console.log(`   ${kind.padEnd(8)} ${p || '(no class)'}`);
  if (!dry) await index();
}

const run = { list, export: exportAll, index: () => index(), bake, game, 'mirror-idles': mirrorIdles, stamp }[cmd];
if (!run) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 21).join('\n')); process.exit(1); }
run().catch(e => { console.error(e.stack || e); process.exit(1); });
