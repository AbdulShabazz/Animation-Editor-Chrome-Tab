// Motion Script: the speed and acceleration limits of the kinematic checks, measured against the library.
//
//   node tools/mscript_limits.mjs [--root Branch] [--sex Male|Female] [--top 20] [--by family|series|from|kind]
//                                 [--json out.json] [--md]
//
// For every project (<root>/**/{Male,Female}/*.motion.json) it takes the peak speed and the peak acceleration of the
// targets the solver follows (hand, foot, pelvis, root) from plausibility.peaks() of editor/ext/mscript-core.js, the
// arithmetic of the Script panel's kinematic check, and the kind of the clip from plausibility.kindOf() (`general` or
// `throw`: a pelvis target that comes down by LIMITS.drop of the rest pelvis height). It prints
//   - how many projects are above a limit: before (the one set of limits used until 2026-12-04, acceleration from
//     one frame to the next) and now (what plausibility() reports with the limits of each project's kind);
//   - per kind and part the distribution of the per-clip peaks (median, p90, p95, p99, max), the limits and the
//     flagged shares;
//   - the same per group of what the library records in entry.json (--by family, the default; series, from, kind);
//   - what the measure sees (one frame against a window, the own frame against the pelvis, held frames, keys);
//   - the worst clips (--top) with part, value, frame and the pair of keys around the peak.
// --md prints the tables of Animations/README.md ("Kinematic limits"); --json writes every measurement.
// The limits are the constant LIMITS of the core; change them there and run this again. A project that cannot be
// read (a library export may be writing it) is tried once more, then skipped and counted.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ANIM = path.dirname(HERE);
const require = createRequire(import.meta.url);
export const MScript = require(path.join(ANIM, 'editor', 'ext', 'mscript-core.js'));
const PL = MScript.plausibility;

export const PARTS = ['hand', 'foot', 'pelvis', 'root'];
export const CHANNELS = ['pelvis.pos', 'hand_l.pos', 'hand_r.pos', 'foot_l.pos', 'foot_r.pos', 'root.pos'];
export const partOf = chId => chId.split('.')[0].replace(/_[lr]$/, '');

/** The limits until 2026-12-04: one set for every clip, the acceleration from one frame to the next. */
export const OLD_LIMITS = { speed: { hand: 600, foot: 500, pelvis: 300, root: 300 }, accel: { hand: 15000, foot: 15000, pelvis: 6000, root: 6000 } };

/** The rig of a sex as plausibility() takes it ({ A, B } with restPelvis): the height that the kind is derived from. */
const rigCache = {};
export function rigsFor(sex) {
  if (!(sex in rigCache)) {
    try { const r = JSON.parse(fs.readFileSync(path.join(HERE, 'rigs', `rig_${String(sex).toLowerCase()}.json`), 'utf8')); rigCache[sex] = { A: { restPelvis: r.restPelvis }, B: { restPelvis: r.restPelvis } }; }
    catch { rigCache[sex] = {}; }
  }
  return rigCache[sex];
}

/** Every project under root: [{ file, rel, sex, entryFile }], sorted by path. */
export function walk(root, sex = null) {
  const out = [];
  const rec = dir => {
    let list;
    try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) rec(p);
      else if (e.name.endsWith('.motion.json')) {
        const s = path.basename(dir);
        if (s !== 'Male' && s !== 'Female') continue;
        if (sex && s !== sex) continue;
        out.push({ file: p, rel: path.relative(root, p).split(path.sep).join('/'), sex: s, entryFile: path.join(path.dirname(dir), 'entry.json') });
      }
    }
  };
  rec(root);
  return out.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
}

/** Reads a JSON file; a file that is being written is tried once more. Returns null when it cannot be read. */
export function readJson(file) {
  for (let i = 0; i < 2; i++) {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { if (i === 0) { const t = Date.now(); while (Date.now() - t < 400) { /* wait */ } } }
  }
  return null;
}

/**
 * The other ways to measure a project, for the questions about the measure itself. Per character and position channel
 *   { char, ch, part, a1, a1f, a1key, vw, vrel, vheld }
 * a1: the acceleration from one frame to the next (the measure until 2026-12-04; a1key: its peak is on a key frame);
 * vw: the speed over a window of `window` frames; vrel: the one-frame speed of a hand or foot target relative to the
 * pelvis target (the limb's own motion); vheld: the one-frame speed with the held frames included.
 */
export function otherMeasures(project, { window = 3 } = {}) {
  const out = [], fps = project.fps || 60, dt = 1 / fps, ev = MScript.evalChannel;
  for (const c of project.chars || []) {
    const pel = c.channels && c.channels['pelvis.pos'];
    for (const chId of CHANNELS) {
      const ch = c.channels && c.channels[chId];
      if (!ch || !ch.keys || ch.keys.length < 2) continue;
      const eff = chId.split('.')[0], part = partOf(chId);
      const held = f => (project.contacts || []).some(k => k.char === c.id && k.eff === eff && k.enabled !== false && f >= k.start - (k.blendIn || 0) && f <= k.end + (k.blendOut || 0));
      const k0 = ch.keys[0].f, k1 = ch.keys[ch.keys.length - 1].f;
      const P = f => ev(ch, null, f, 'vec3');
      const Q = f => (pel ? ev(pel, [0, 0, 0], f, 'vec3') : [0, 0, 0]);
      const r = { char: c.id, ch: chId, part, a1: 0, a1f: -1, a1key: false, vw: 0, vrel: 0, vheld: 0 };
      let prevV = null;
      for (let f = Math.ceil(k0); f + 1 <= k1; f++) {
        const a = P(f), b = P(f + 1), v = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / dt;
        const vel = [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt, (b[2] - a[2]) / dt];
        if (v > r.vheld) r.vheld = v;
        if (held(f) || held(f + 1)) { prevV = null; continue; }
        if (prevV) { const acc = Math.hypot(...vel.map((x, i) => x - prevV[i])) / dt; if (acc > r.a1) { r.a1 = acc; r.a1f = f; } }
        prevV = vel;
        if (part === 'hand' || part === 'foot') {
          const qa = Q(f), qb = Q(f + 1), vr = Math.hypot(b[0] - a[0] - qb[0] + qa[0], b[1] - a[1] - qb[1] + qa[1], b[2] - a[2] - qb[2] + qa[2]) / dt;
          if (vr > r.vrel) r.vrel = vr;
        }
        if (f + window <= k1) {
          let free = true;
          for (let g = f; g <= f + window && free; g++) if (held(g)) free = false;
          if (free) { const e = P(f + window), vw = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]) / (window * dt); if (vw > r.vw) r.vw = vw; }
        }
      }
      r.a1key = ch.keys.some(k => k.f === r.a1f);
      out.push(r);
    }
  }
  return out;
}

/** What the segment around frame f of a channel looks like: its two keys, the distance between them, its timing. */
export function segmentAt(project, char, chId, f) {
  const c = (project.chars || []).find(x => x.id === char), ch = c && c.channels[chId];
  if (!ch) return null;
  const j = ch.keys.findIndex(k => k.f > f), i = Math.max(0, (j < 0 ? ch.keys.length - 1 : j) - 1), a = ch.keys[i], b = ch.keys[i + 1] || a;
  const d = Math.hypot(b.v[0] - a.v[0], b.v[1] - a.v[1], b.v[2] - a.v[2]);
  const ease = a.e === undefined ? 'linear' : typeof a.e === 'string' ? a.e : (Object.entries(MScript.EASES).find(([, v]) => Array.isArray(v) && v.every((x, n) => x === a.e[n])) || ['[' + a.e.join(',') + ']'])[0];
  return { from: a.f, to: b.f, frames: b.f - a.f, cm: d, mean: b.f > a.f ? d / ((b.f - a.f) / (project.fps || 60)) : 0, ease };
}

/**
 * Measures one project: { name, fps, length, kind, kindFrom, drop, list, parts, findings }.
 * list: per channel the peaks of the core (v, vf, a, af) with the other measures; parts: the largest of each per part
 * ({ n, v, a, a1, vw, vrel, vheld }); findings: the speed and acceleration findings of plausibility() itself.
 */
export function measure(project, { sex = MScript.rigOfProject(project), window = 3 } = {}) {
  const rigs = rigsFor(sex), K = PL.kindOf(project, null, { rigs });
  const other = otherMeasures(project, { window });
  const list = PL.peaks(project).map(r => ({ ...r, ...(other.find(o => o.char === r.char && o.ch === r.ch) || {}) }));
  const parts = {};
  for (const p of PARTS) parts[p] = { n: 0, v: 0, a: 0, a1: 0, vw: 0, vrel: 0, vheld: 0 };
  for (const r of list) { const o = parts[r.part]; o.n++; for (const m of ['v', 'a', 'a1', 'vw', 'vrel', 'vheld']) if (r[m] > o[m]) o[m] = r[m]; }
  const findings = PL(project, null, { rigs }).filter(x => x.type === 'speed' || x.type === 'accel').map(x => ({ type: x.type, char: x.char, ch: x.ch, part: partOf(x.ch), f: x.f, value: x.value, limit: x.limit }));
  return { name: project.name, fps: project.fps, length: project.length, kind: K.kind, kindFrom: K.from, drop: K.drop ? { char: K.drop.char, cm: +K.drop.cm.toFixed(1), part: +K.drop.part.toFixed(3) } : null, list, parts, findings };
}

/** Measures every project of a folder (or of `files` from walk()): the rows of measure() with rel, sex and the entry. */
export function measureAll(root, { sex = null, window = 3, files = null, onSkip = null } = {}) {
  const rows = [];
  for (const it of files || walk(root, sex)) {
    const p = readJson(it.file);
    if (!p || !Array.isArray(p.chars)) { if (onSkip) onSkip(it); continue; }
    const e = readJson(it.entryFile) || {};
    rows.push({ rel: it.rel, sex: it.sex, entry: { series: e.series, family: e.family, kind: e.kind, from: e.from, endsOn: e.endsOn, technique: e.technique, origin: e.origin, result: e.result }, ...measure(p, { sex: it.sex, window }) });
  }
  return rows;
}

const quant = (sorted, q) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1))] : 0);
export function dist(values) {
  const s = values.slice().sort((a, b) => a - b);
  return { n: s.length, median: quant(s, 0.5), p90: quant(s, 0.9), p95: quant(s, 0.95), p99: quant(s, 0.99), max: s.length ? s[s.length - 1] : 0 };
}
/** Is a project above the old limits (one-frame speed and one-frame acceleration, one set)? */
export const oldOver = (r, part, m) => r.parts[part].n > 0 && (m === 'v' ? r.parts[part].v > OLD_LIMITS.speed[part] * 1.0001 : r.parts[part].a1 > OLD_LIMITS.accel[part]);
/** Does plausibility() report the part of a project (type 'speed' or 'accel')? */
export const nowOver = (r, part, type) => r.findings.some(x => x.part === part && x.type === type);

/** Distribution and flagged counts of a set of rows: { n, parts: { hand: { n, v, a, a1, oldV, oldA, newV, newA } }, old..., now... }. */
export function block(set) {
  const o = { n: set.length, parts: {} };
  for (const part of PARTS) {
    const have = set.filter(r => r.parts[part].n > 0);
    o.parts[part] = {
      n: have.length, v: dist(have.map(r => r.parts[part].v)), a: dist(have.map(r => r.parts[part].a)), a1: dist(have.map(r => r.parts[part].a1)),
      oldV: have.filter(r => oldOver(r, part, 'v')).length, oldA: have.filter(r => oldOver(r, part, 'a')).length,
      newV: have.filter(r => nowOver(r, part, 'speed')).length, newA: have.filter(r => nowOver(r, part, 'accel')).length,
    };
  }
  o.oldSpeed = set.filter(r => PARTS.some(p => oldOver(r, p, 'v'))).length;
  o.oldAccel = set.filter(r => PARTS.some(p => oldOver(r, p, 'a'))).length;
  o.oldAny = set.filter(r => PARTS.some(p => oldOver(r, p, 'v') || oldOver(r, p, 'a'))).length;
  o.nowSpeed = set.filter(r => r.findings.some(x => x.type === 'speed')).length;
  o.nowAccel = set.filter(r => r.findings.some(x => x.type === 'accel')).length;
  o.nowAny = set.filter(r => r.findings.length > 0).length;
  return o;
}
/** The summary of a measurement: all projects, and per kind. */
export function summary(rows) {
  const out = { n: rows.length, all: block(rows), kinds: {} };
  for (const k of Object.keys(MScript.LIMITS.kinds)) out.kinds[k] = block(rows.filter(r => r.kind === k));
  return out;
}

/** The worst clips: the largest ratio of a peak to the limit of the clip's kind (one line per clip). */
export function worst(rows, top = 20, m = 'v') {
  const list = [];
  for (const r of rows) for (const x of r.list) {
    const lim = PL.limitsOf(r.kind)[m === 'v' ? 'speed' : 'accel'][x.part];
    list.push({ rel: r.rel, kind: r.kind, char: x.char, ch: x.ch, part: x.part, value: x[m], f: m === 'v' ? x.vf : x.af, limit: lim, ratio: x[m] / lim, vw: x.vw, vrel: x.vrel, a1: x.a1 });
  }
  list.sort((a, b) => b.ratio - a.ratio);
  const seen = new Set(), out = [];
  for (const x of list) { if (seen.has(x.rel)) continue; seen.add(x.rel); out.push(x); if (out.length >= top) break; }
  return out;
}

const ms = v => (v / 100).toFixed(1);
const ms2 = v => (v / 100).toFixed(0);
const pct = (n, d) => (d ? (100 * n / d).toFixed(1) + ' %' : '-');
const cnt = (n, d) => `${n} (${pct(n, d)})`;

/** What the measure sees: numbers for the questions "one frame or a window", "own frame or the pelvis", "held frames". */
export function measureFacts(rows) {
  const ch = rows.flatMap(r => r.list.map(x => ({ ...x, kind: r.kind })));
  const overA1 = ch.filter(x => x.a1 > OLD_LIMITS.accel[x.part]);
  const fastV = ch.filter(x => x.v > OLD_LIMITS.speed[x.part]);
  const limb = fastV.filter(x => x.part === 'hand' || x.part === 'foot');
  const med = a => quant(a.slice().sort((x, y) => x - y), 0.5);
  return {
    channels: ch.length,
    accelOverOld: overA1.length, accelAtKey: overA1.filter(x => x.a1key).length,
    accelWindowRatio: med(overA1.filter(x => x.a1 > 0).map(x => x.a / x.a1)),
    speedOverOld: fastV.length, speedWindowRatio: med(fastV.filter(x => x.v > 0).map(x => x.vw / x.v)),
    oneFrameJumps: ch.filter(x => x.v > 300 && x.vw > 0 && x.v > 2 * x.vw).length,
    limbToPelvisRatio: med(limb.filter(x => x.v > 0).map(x => x.vrel / x.v)),
    heldFaster: ch.filter(x => x.vheld > x.v * 1.05 && x.vheld > OLD_LIMITS.speed[x.part]).length,
    rootChannels: ch.filter(x => x.part === 'root').length, rootMax: Math.max(0, ...ch.filter(x => x.part === 'root').map(x => x.v)),
  };
}

function report(rows, { root, by = 'family' }) {
  const L = [], l = s => L.push(s), s = summary(rows), LIM = MScript.LIMITS;
  const kinds = Object.keys(LIM.kinds);
  l(`Kinematic limits against ${root}: ${rows.length} projects (${rows.filter(r => r.sex === 'Male').length} male, ${rows.filter(r => r.sex === 'Female').length} female).`);
  l(`Speed from one frame to the next, acceleration over ${LIM.accelMs} ms, frames held by a contact left out (plausibility.peaks of the core).`);
  l(`Kinds: ${kinds.map(k => `${k} ${s.kinds[k].n}`).join(', ')}; a clip is a throw when a pelvis target comes down by ${Math.round(LIM.drop * 100)} % of the rest pelvis height or more.`);
  l('');
  l(`Projects above a limit, before (hand ${ms(OLD_LIMITS.speed.hand)}, foot ${ms(OLD_LIMITS.speed.foot)}, pelvis and root ${ms(OLD_LIMITS.speed.pelvis)} m/s; ${ms2(OLD_LIMITS.accel.hand)} and ${ms2(OLD_LIMITS.accel.pelvis)} m/s² from one frame to the next):`);
  l(`  speed ${cnt(s.all.oldSpeed, s.all.n)}, acceleration ${cnt(s.all.oldAccel, s.all.n)}, either ${cnt(s.all.oldAny, s.all.n)}`);
  l(`now (${kinds.map(k => `${k}: ${PARTS.map(p => ms(LIM.kinds[k].speed[p])).join(' / ')} m/s, ${PARTS.map(p => ms2(LIM.kinds[k].accel[p])).join(' / ')} m/s²`).join('; ')}):`);
  l(`  speed ${cnt(s.all.nowSpeed, s.all.n)}, acceleration ${cnt(s.all.nowAccel, s.all.n)}, either ${cnt(s.all.nowAny, s.all.n)}`);
  for (const k of kinds) l(`  ${k.padEnd(8)} ${String(s.kinds[k].n).padStart(5)} projects: before ${cnt(s.kinds[k].oldAny, s.kinds[k].n)}, now ${cnt(s.kinds[k].nowAny, s.kinds[k].n)} (speed ${s.kinds[k].nowSpeed}, acceleration ${s.kinds[k].nowAccel})`);
  l('');
  const P = (x, n) => String(x).padStart(n);
  for (const [m, title, f, lk, oldK, newK] of [['v', 'Speed, m/s (one frame)', ms, 'speed', 'oldV', 'newV'], ['a', `Acceleration, m/s² (over ${LIM.accelMs} ms; "before" counts the one-frame acceleration)`, ms2, 'accel', 'oldA', 'newA']]) {
    l(title);
    l(`${'kind'.padEnd(9)}${'part'.padEnd(8)}${P('n', 6)}${P('median', 8)}${P('p90', 8)}${P('p95', 8)}${P('p99', 8)}${P('max', 8)}${P('old', 8)}${P('flagged before', 17)}${P('new', 8)}${P('flagged now', 16)}`);
    for (const [k, b] of [['all', s.all], ...kinds.map(k => [k, s.kinds[k]])]) for (const part of PARTS) {
      const o = b.parts[part];
      if (!o.n) continue;
      const d = o[m];
      l(`${k.padEnd(9)}${part.padEnd(8)}${P(o.n, 6)}${P(f(d.median), 8)}${P(f(d.p90), 8)}${P(f(d.p95), 8)}${P(f(d.p99), 8)}${P(f(d.max), 8)}${P(f(OLD_LIMITS[lk][part]), 8)}${P(cnt(o[oldK], o.n), 17)}${P(k === 'all' ? '' : f(LIM.kinds[k][lk][part]), 8)}${P(cnt(o[newK], o.n), 16)}`);
    }
    l('');
  }
  // what the library records
  const field = { family: r => r.entry.family, series: r => r.entry.series, from: r => r.entry.from, kind: r => r.entry.kind }[by] || (r => r.entry.family);
  const groups = new Map();
  for (const r of rows) { const g = String(field(r)); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); }
  l(`By ${by} of entry.json: projects, of them throw, p95 of the peak speed of hand / foot / pelvis (m/s), flagged before and now`);
  for (const [g, set] of [...groups.entries()].sort((a, b) => quant(b[1].map(r => r.parts.pelvis.v).sort((x, y) => x - y), 0.95) - quant(a[1].map(r => r.parts.pelvis.v).sort((x, y) => x - y), 0.95))) {
    const b = block(set), th = set.filter(r => r.kind === 'throw').length;
    l(`  ${g.padEnd(30).slice(0, 30)} ${P(set.length, 4)} ${P(th, 4)} throw   ${P(ms(b.parts.hand.v.p95), 5)} / ${P(ms(b.parts.foot.v.p95), 5)} / ${P(ms(b.parts.pelvis.v.p95), 5)}   before ${P(cnt(b.oldAny, b.n), 14)}   now ${P(cnt(b.nowAny, b.n), 13)}`);
  }
  l('');
  const mf = measureFacts(rows);
  l('The measure:');
  l(`  speed: of the ${mf.speedOverOld} channels above the old speed limits the speed over 3 frames is ${mf.speedWindowRatio.toFixed(2)} of the one-frame speed (median): the fast clips are fast over several frames;`);
  l(`         ${mf.oneFrameJumps} of ${mf.channels} channels have a one-frame speed above 3 m/s that is more than twice the 3-frame speed (a jump of one or two frames);`);
  l(`         a fast hand or foot moves at ${mf.limbToPelvisRatio.toFixed(2)} of that speed relative to the pelvis (median): the limb moves, it is not carried;`);
  l(`         on ${mf.heldFaster} channels the fastest frame is one that a contact holds (left out: the target is not followed there);`);
  l(`         root: ${mf.rootChannels} channels with keys, at most ${ms(mf.rootMax)} m/s (the library keeps the root static, so the own frame is the world).`);
  l(`  acceleration: of the ${mf.accelOverOld} channels above the old limits from one frame to the next, ${cnt(mf.accelAtKey, mf.accelOverOld)} peak on a key frame (a step of the velocity where the timing changes);`);
  l(`         over ${LIM.accelMs} ms the same peaks are ${mf.accelWindowRatio.toFixed(2)} of the one-frame value (median).`);
  l('');
  return { text: L.join('\n'), summary: s, facts: mf };
}

function worstText(rows, top, root) {
  const L = [];
  for (const [m, title, f, unit] of [['v', 'speed', ms, 'm/s'], ['a', 'acceleration', ms2, 'm/s²']]) {
    L.push(`Worst ${top} clips by ${title} (peak over the limit of the clip's kind; then the pair of keys around the peak):`);
    for (const x of worst(rows, top, m)) {
      const p = readJson(path.join(root, x.rel)), seg = p ? segmentAt(p, x.char, x.ch, x.f) : null;
      const extra = m === 'v' ? `3-frame ${ms(x.vw)}${x.part === 'hand' || x.part === 'foot' ? `, to the pelvis ${ms(x.vrel)}` : ''}` : `one-frame ${ms2(x.a1)}`;
      L.push(`  ${f(x.value).padStart(6)} ${unit} = ${x.ratio.toFixed(2)} x ${f(x.limit).padStart(4)}  ${x.kind.padEnd(8)}${(x.char + '.' + x.ch.split('.')[0]).padEnd(10)} f${String(x.f).padEnd(4)} ${extra}${seg ? `; keys f${seg.from}-f${seg.to}, ${seg.cm.toFixed(0)} cm, mean ${ms(seg.mean)} m/s, ${seg.ease}` : ''}  ${x.rel}`);
    }
    L.push('');
  }
  return L.join('\n');
}

/** The tables of Animations/README.md ("Kinematic limits"). */
export function markdown(rows) {
  const s = summary(rows), L = [], LIM = MScript.LIMITS;
  for (const [m, f, lk, oldK, newK, unit] of [['v', ms, 'speed', 'oldV', 'newV', 'Speed, m/s'], ['a', ms2, 'accel', 'oldA', 'newA', 'Acceleration, m/s²']]) {
    L.push(`| ${unit} | Part | Projects | p95 | p99 | max | Old limit | Flagged before | New limit | Flagged now |`);
    L.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
    for (const k of Object.keys(LIM.kinds)) for (const part of PARTS) {
      const o = s.kinds[k].parts[part];
      if (!o.n) continue;
      L.push(`| \`${k}\` | ${part} | ${o.n} | ${f(o[m].p95)} | ${f(o[m].p99)} | ${f(o[m].max)} | ${f(OLD_LIMITS[lk][part])} | ${cnt(o[oldK], o.n)} | ${f(LIM.kinds[k][lk][part])} | ${cnt(o[newK], o.n)} |`);
    }
    L.push('');
    if (m === 'a') {
      L.push(`The acceleration columns p95, p99 and max are over ${LIM.accelMs} ms; "Flagged before" counts the acceleration from one frame to the next, whose p95 is ${Object.keys(LIM.kinds).map(k => `${['hand', 'foot', 'pelvis'].map(p => ms2(s.kinds[k].parts[p].a1.p95)).join(' / ')} m/s² (\`${k}\`: hand / foot / pelvis)`).join(' and ')}.`);
      L.push('');
    }
  }
  L.push('| Projects above a limit | Projects | Before: speed | Before: acceleration | Before: either | Now: speed | Now: acceleration | Now: either |');
  L.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const [k, b] of [...Object.keys(LIM.kinds).map(k => ['`' + k + '`', s.kinds[k]]), ['all', s.all]]) L.push(`| ${k} | ${b.n} | ${cnt(b.oldSpeed, b.n)} | ${cnt(b.oldAccel, b.n)} | ${cnt(b.oldAny, b.n)} | ${cnt(b.nowSpeed, b.n)} | ${cnt(b.nowAccel, b.n)} | ${cnt(b.nowAny, b.n)} |`);
  return L.join('\n');
}

function main(argv) {
  const val = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  if (argv.includes('--help') || argv.includes('-h')) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 19).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); return 0; }
  const root = path.resolve(val('--root') || path.join(ANIM, 'Branch')), sex = val('--sex') || null, top = +(val('--top') || 20);
  const skipped = [];
  const rows = measureAll(root, { sex, onSkip: it => skipped.push(it.rel) });
  if (!rows.length) { console.error(`no projects under ${root}`); return 2; }
  if (argv.includes('--md')) { console.log(markdown(rows)); return 0; }
  const r = report(rows, { root, by: val('--by') || 'family' });
  console.log(r.text);
  console.log(worstText(rows, top, root));
  if (skipped.length) console.log(`${skipped.length} project${skipped.length === 1 ? '' : 's'} could not be read and ${skipped.length === 1 ? 'was' : 'were'} skipped: ${skipped.slice(0, 5).join(', ')}${skipped.length > 5 ? ', ...' : ''}`);
  if (val('--json')) {
    fs.writeFileSync(val('--json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), root, sex, old: OLD_LIMITS, limits: MScript.LIMITS, summary: r.summary, facts: r.facts, skipped, rows }));
    console.log(`${val('--json')} written (${rows.length} projects)`);
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
