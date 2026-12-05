// Toes on the mat (L10, 2026-12-04). A foot pitched toes-down (fp -65 to -85) with the ankle at u 11 or 12 puts the ball
// of the foot 5 to 7 cm into the mat on the male rig (tools/AUTHORING.md, "Behaviour worth knowing"; the editor's mat
// check). liftToes(spec) raises the ankle of such a foot to the height at which the ball sits 2.5 cm into the mat on the
// male rig (on the female rig, whose foot is shorter, it then just touches the mat): u = 1.95 + the drop of the ball below
// the ankle at that pitch. The pitch, the yaw and the place of the foot on the mat stay; nothing else of the pose changes.
// Only feet pitched toes-down (fp -20 or less) and more than 3 cm into the mat (male rig) are raised.
//
// A kneeling foot (the knee less than 15 cm above the mat) is turned up about the knee instead, so that the knee stays where
// it is: the ankle moves up and about a centimetre toward the knee.
//
// What stays as written:
// - every foot that is planted where it is on the first or the last key of a clip: a clip starts and ends exactly on its
//   position, and the game's idles BROKEN, FRONTHEAD, NEARFALL, SINGLE and TOP have the toes 6 to 6.6 cm in themselves.
//   A run of keys in which a foot stays within 4.5 cm of its place (a plant, or a shift too small to be a step) is raised
//   as a whole or not at all, and a run that holds the first or the last key of a clip (of either branch, for the shared
//   setup) stays;
// - keys taken from another spec, and the runs that hold one: liftToes(spec, { keep: [Base] });
// - the feet named in liftToes(spec, { except: ['B', 'A.L'] }) (a wrestler, or one foot of a wrestler);
// - a run whose raise would move the knee more than 2.5 cm (the leg's IK can flip the knee) or lower a knee near the mat;
// - a run whose raise would change, in any clip of the spec and on either rig, the frames on which the spec builder keeps
//   keys (CALM and the shared key after the boundary, tools/dsl.mjs) or the number of steps of a wrestler (the count of
//   tools/steps.mjs, copied below). Such runs are left out one at a time until nothing of the kind changes.
//
// MOTION_TOES=off leaves every spec unchanged (to compare the clips before and after).
import { loadRig, util, buildMove } from '../tools/dsl.mjs';

const RAD = Math.PI / 180, { chanAt } = util;
const male = loadRig('Male'), RIGS = [male, loadRig('Female')];
const BO = male.ballOff, BALL_R = Math.min(6 * male.scale, Math.max(2 * male.scale, male.ankleH + BO[1]));
/** Height of the ball joint below the ankle (cm, male rig) at a foot pitch fp (negative: toes down). */
export const drop = fp => { const a = -fp * RAD; return -(BO[1] * Math.cos(a) - BO[2] * Math.sin(a)); };
/** Depth of the ball of the foot in the mat (cm, male rig) for an ankle at height u with pitch fp. */
export const ballDepth = (u, fp) => BALL_R - (u - drop(fp));
export const TOES = { pitch: -20, over: 3.0, aim: 2.5, run: 4.5, runU: 3, knee: 2.5, kneel: 15 };
const LOG = [], SKIPPED = [];
/** The feet raised so far: { id, key, frame, who, foot, fp, u, to }. */
export const toesLog = () => LOG.slice();
/** The runs left as written by the checks above: { id, who, foot, frames, reason }. */
export const toesSkipped = () => SKIPPED.slice();

const world = (p, S) => {
  const f = p['f' + S], c = Math.cos(p.yaw * RAD), s = Math.sin(p.yaw * RAD);
  return [p.base[0] + f[0] * c - f[1] * s, p.base[1] + f[0] * s + f[1] * c, f[2]];
};

// Steps of each wrestler in a built clip: a copy of stepsOf() of tools/steps.mjs (that file runs its command line when it
// is imported), kept to the count it makes.
function stepsOf(C, locks = []) {
  const out = [];
  for (let ci = 0; ci < 2; ci++) {
    const list = [];
    for (const sd of ['l', 'r']) {
      const keys = C.chars[ci].channels[`foot_${sd}.pos`].keys;
      const S = []; for (let f = 0; f <= C.length + 1e-9; f += 0.5) S.push({ f, p: chanAt(keys, f) });
      const still = S.map((s, i) => { const a = S[Math.max(0, i - 1)].p, b = S[Math.min(S.length - 1, i + 1)].p;
        if (locks.some(([w, ft, f0, f1]) => w === 'AB'[ci] && ft === `foot_${sd}` && s.f >= f0 && s.f <= f1)) return true;
        return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 1.0 && s.p[1] <= 16.5 * (C.scale || 1); });
      for (const i of [0, S.length - 1]) if (S[i].p[1] <= 16.5 * (C.scale || 1)) still[i] = true;
      const plants = []; let st = null;
      still.forEach((v, i) => { if (v && st == null) st = i; if ((!v || i === S.length - 1) && st != null) { const e = v ? i : i - 1; if (S[e].f - S[st].f >= 1 || st === 0 || e === S.length - 1) plants.push([st, e]); st = null; } });
      for (let k = plants.length - 1; k > 0; k--) {
        const i0 = plants[k - 1][1], i1 = plants[k][0], touch = [];
        for (let i = i0 + 1; i < i1; i++) {
          const y = S[i].p[1];
          if (y > 16.5 * (C.scale || 1) || y > S[i - 1].p[1] || y > S[i + 1].p[1]) continue;
          let up0 = 0, up1 = 0; for (let j = i0; j < i; j++) up0 = Math.max(up0, S[j].p[1] - y); for (let j = i + 1; j <= i1; j++) up1 = Math.max(up1, S[j].p[1] - y);
          if (up0 > 2 && up1 > 2) touch.push([i, i]);
        }
        plants.splice(k, 0, ...touch);
      }
      for (let k = 0; k + 1 < plants.length; k++) {
        const a = S[plants[k][1]], b = S[plants[k + 1][0]], d = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]);
        let lift = 0; for (let i = plants[k][1]; i <= plants[k + 1][0]; i++) lift = Math.max(lift, S[i].p[1] - Math.max(a.p[1], b.p[1]));
        if (d > 4 || lift > 4) list.push({ foot: sd, from: a.f, to: b.f });
      }
    }
    list.sort((x, y) => x.from - y.from);
    const moves = [];
    for (const st of list) {
      const m = moves.find(g => g.length === 1 && g[0].foot !== st.foot && Math.min(g[0].to, st.to) - Math.max(g[0].from, st.from) > 0.5 * Math.min(g[0].to - g[0].from, st.to - st.from));
      if (m) m.push(st); else moves.push([st]);
    }
    out.push(moves.length);
  }
  return out;
}

export function liftToes(spec, opt = {}) {
  if (!spec || (typeof process !== 'undefined' && process.env && process.env.MOTION_TOES === 'off')) return spec;
  if (Array.isArray(spec)) return spec.map(s => liftToes(s, opt));
  const o = { ...TOES, ...(opt.toes || {}) };
  const lists = spec.kind === 'move' ? { setup: spec.setup, success: spec.success, defense: spec.defense } : { keys: spec.keys };
  const clips = spec.kind === 'move' ? { S: ['setup', 'success'], F: ['setup', 'defense'] } : { C: ['keys'] };
  // poses that come from another spec stay as that spec has them
  const kept = new Set();
  for (const b of opt.keep || []) for (const n of ['setup', 'success', 'defense', 'keys']) for (const k of (b && b[n]) || []) { if (k[1]) kept.add(k[1]); if (k[2]) kept.add(k[2]); }
  const id = (e, who, S) => `${e.list}:${e.i}:${who}:${S}`;
  const seqs = [];
  for (const [tag, names] of Object.entries(clips)) for (const who of [1, 2]) for (const S of ['L', 'R']) {
    const seq = [];
    for (const n of names) (lists[n] || []).forEach((k, i) => { if (k[who]) seq.push({ list: n, i, f: k[0], p: k[who], w: world(k[who], S) }); });
    const runs = [];
    seq.forEach((e, j) => {
      const prev = seq[j - 1];
      if (prev && Math.hypot(e.w[0] - prev.w[0], e.w[1] - prev.w[1]) <= o.run && Math.abs(e.w[2] - prev.w[2]) <= o.runU) runs[runs.length - 1].push(e);
      else runs.push([e]);
    });
    seqs.push({ tag, who, S, seq, runs });
  }
  const deep = (e, S) => { const fp = e.p['fp' + S] || 0; return fp <= o.pitch && ballDepth(e.p['f' + S][2], fp) > o.over; };
  // the new ankle [f, l, u] (body frame of the pose): raised straight up, or, for a knee near the mat (kneeling), turned
  // up about the knee so that the knee stays where it is (the shin keeps its length)
  const tmemo = new Map();
  const target = (e, who, S) => {
    const key = id(e, who, S);
    if (tmemo.has(key)) return tmemo.get(key);
    const p = e.p, A = p['f' + S], U = +(BALL_R - o.aim + drop(p['fp' + S] || 0)).toFixed(1);
    let out = [A[0], A[1], U];
    const j = util.body(male, who - 1, p).j['calf_' + S.toLowerCase()], c = Math.cos(p.yaw * RAD), sn = Math.sin(p.yaw * RAD);
    const dx = j[2] - p.base[0], dy = j[0] - p.base[1], K = [dx * c + dy * sn, -dx * sn + dy * c, j[1]];
    const d = [A[0] - K[0], A[1] - K[1], A[2] - K[2]], h = Math.hypot(d[0], d[1]), L = Math.hypot(h, d[2]), dz = U - K[2];
    if (K[2] < o.kneel && h > 1e-6 && Math.abs(dz) < L) { const h1 = Math.sqrt(L * L - dz * dz); out = [+(K[0] + d[0] / h * h1).toFixed(1), +(K[1] + d[1] / h * h1).toFixed(1), U]; }
    tmemo.set(key, out);
    return out;
  };
  const kneeMoves = (e, who, S) => {
    const p1 = { ...e.p, ['f' + S]: target(e, who, S) }, c = 'calf_' + S.toLowerCase();
    return RIGS.some(rig => {
      const k0 = util.body(rig, who - 1, e.p).j[c], k1 = util.body(rig, who - 1, p1).j[c];
      return Math.hypot(k1[0] - k0[0], k1[1] - k0[1], k1[2] - k0[2]) > o.knee * rig.k || (k1[1] < k0[1] - 1 * rig.k && k1[1] < 6 * rig.k);
    });
  };
  // frozen: `${list}:${index}:${who}:${foot}` of the keys that stay; a run with a frozen key stays as a whole (spread)
  const frozen = new Set();
  const spread = () => {
    for (let changed = true; changed;) {
      changed = false;
      for (const q of seqs) for (const r of q.runs) if (r.some(e => frozen.has(id(e, q.who, q.S)))) for (const e of r) {
        const k = id(e, q.who, q.S);
        if (!frozen.has(k)) { frozen.add(k); changed = true; }
      }
    }
  };
  const skipRun = (q, r, reason) => {
    const ks = r.filter(e => !frozen.has(id(e, q.who, q.S)) && deep(e, q.S));
    for (const e of r) frozen.add(id(e, q.who, q.S));
    if (ks.length) SKIPPED.push({ id: spec.id, who: 'AB'[q.who - 1], foot: q.S, frames: ks.map(e => e.f), reason });
  };
  for (const q of seqs) {
    if (q.seq.length) { frozen.add(id(q.seq[0], q.who, q.S)); frozen.add(id(q.seq[q.seq.length - 1], q.who, q.S)); }
    for (const e of q.seq) if (kept.has(e.p)) frozen.add(id(e, q.who, q.S));
    // opt.except: wrestlers or feet left as written ('B', 'B.L'), where the editor showed a deeper knee or a new overlap
    if ((opt.except || []).some(x => x === 'AB'[q.who - 1] || x === 'AB'[q.who - 1] + '.' + q.S)) for (const e of q.seq) frozen.add(id(e, q.who, q.S));
  }
  spread();
  for (const q of seqs) for (const r of q.runs)
    if (r.some(e => !frozen.has(id(e, q.who, q.S)) && deep(e, q.S) && kneeMoves(e, q.who, q.S))) skipRun(q, r, 'the knee would move');
  spread();
  // the raised spec for the current frozen set
  const memo = new Map();
  const raised = (p, m) => {
    const key = JSON.stringify(m);
    let byPose = memo.get(p); if (!byPose) memo.set(p, (byPose = new Map()));
    if (!byPose.has(key)) { const q = { ...p }; for (const [S, v] of Object.entries(m)) q['f' + S] = v.slice(); byPose.set(key, q); }
    return byPose.get(key);
  };
  // units: the keys of a foot that are raised together (the runs, joined across the clips of the shared setup)
  const parent = new Map(), find = k => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
  for (const q of seqs) for (const e of q.seq) { const k = id(e, q.who, q.S); if (!parent.has(k)) parent.set(k, k); }
  for (const q of seqs) for (const r of q.runs) for (const e of r.slice(1)) parent.set(find(id(e, q.who, q.S)), find(id(r[0], q.who, q.S)));
  const entries = new Map();                                                      // id -> { e, who, S }
  for (const q of seqs) for (const e of q.seq) entries.set(id(e, q.who, q.S), { e, who: q.who, S: q.S });
  const lifts = units => {
    const lift = new Map();                                                       // `${list}:${index}:${who}` -> { L: [f, l, u], R: ... }
    for (const [k, { e, who, S }] of entries) if (units.has(find(k)) && !frozen.has(k) && deep(e, S)) {
      const kk = `${e.list}:${e.i}:${who}`, m = lift.get(kk) || {};
      m[S] = target(e, who, S); lift.set(kk, m);
    }
    return lift;
  };
  const apply = (lift, log) => {
    const out = { ...spec };
    for (const [n, list] of Object.entries(lists)) {
      out[n] = list.map((k, i) => {
        let a = k[1], b = k[2], touched = false;
        for (const who of [1, 2]) {
          const m = lift.get(`${n}:${i}:${who}`);
          if (!m) continue;
          const p1 = raised(k[who], m);
          if (log) for (const [S, v] of Object.entries(m)) LOG.push({ id: spec.id, key: n, frame: k[0], who: 'AB'[who - 1], foot: S, fp: k[who]['fp' + S], from: k[who]['f' + S], to: v });
          if (who === 1) a = p1; else b = p1;
          touched = true;
        }
        return touched ? [k[0], a, b, ...k.slice(3)] : k;
      });
    }
    return out;
  };
  // the checks on the built clips: the frames of the keys of every channel but the feet, and the steps of each wrestler
  const fl = spec.footLock || {};
  const sig = (built, tag) => {
    const C = built[tag], st = stepsOf(C, Array.isArray(fl) ? fl : [...(fl.all || []), ...(fl[tag] || [])]);
    return C.chars.map((ch, ci) => st[ci] + '#' + Object.entries(ch.channels).filter(([n]) => !/^foot_/.test(n)).map(([n, c]) => n + ':' + c.keys.map(k => k.f).join(',')).join('|'));
  };
  const before = RIGS.map(rig => { const b = buildMove(spec, rig.sex); return Object.fromEntries(Object.keys(b).map(t => [t, sig(b, t)])); });
  const failing = out => {
    const bad = new Set();
    const why = [];
    RIGS.forEach((rig, ri) => { const b = buildMove(out, rig.sex); for (const t of Object.keys(b)) sig(b, t).forEach((s, ci) => { if (s !== before[ri][t][ci]) { bad.add(ci + 1); why.push(s.split('#')[0] !== before[ri][t][ci].split('#')[0] ? 'steps' : 'keys'); } }); });
    bad.why = [...new Set(why)].join('+');
    return bad;
  };
  // all units at once when the clips pass with them; otherwise one at a time, in the order of their first key (a unit is
  // kept when the clips pass with it and the units kept so far), and once more for the units left out
  const cand = [...new Set([...entries].filter(([k, { e, S }]) => !frozen.has(k) && deep(e, S)).map(([k]) => find(k)))]
    .map(u => ({ u, f: Math.min(...[...entries].filter(([k]) => find(k) === u).map(([, { e }]) => e.f)) })).sort((a, b) => a.f - b.f).map(c => c.u);
  const passes = units => failing(apply(lifts(units), false));
  let ok = new Set(cand), left = [];
  if (passes(ok).size) {
    ok = new Set();
    left = cand;
    for (let pass = 0; pass < 2 && left.length; pass++) {
      const next = [];
      for (const u of left) { const trial = new Set([...ok, u]), fails = passes(trial); if (!fails.size) ok.add(u); else next.push({ u, why: fails.why }); }
      left = next.map(x => x.u);
      if (pass === 1 || !next.length) for (const { u, why } of next) {
        const ks = [...entries].filter(([k, { e, S }]) => find(k) === u && !frozen.has(k) && deep(e, S)).map(([, v]) => v);
        SKIPPED.push({ id: spec.id, who: 'AB'[ks[0].who - 1], foot: ks[0].S, frames: ks.map(v => v.e.f), reason: why === 'steps' ? 'the steps would change' : why === 'keys' ? 'the key thinning would change' : 'the steps and the key thinning would change' });
      }
    }
  }
  if (!ok.size) return spec;
  return apply(lifts(ok), true);
}
