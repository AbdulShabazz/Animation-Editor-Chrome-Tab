#!/usr/bin/env node
// Folkstyle review of the clips that TODO.md 2.2 marks to check (NCAA Rule 5.6): measures on the exported clips what
// the contacts do not show, for the conditions of tools/clip_meta.mjs.
//
//   node tools/legality_review.mjs [--only <technique,technique>] [--sex Male|Female|both] [--json <file>]
//
// It loads the project of each clip (Branch/.../<clip>.motion.json) into the headless editor, reads the joints of both
// wrestlers on every frame (api.probe) and reports, per clip:
//   noCutBack      the frames on which the attacker has neither a foot nor a knee on the mat while he holds the leg
//                  (a cut back leaves both feet and kicks back; App. A 42)
//   noBackTrip     how close the attacker's lower legs come to the defender's standing leg while he holds the other
//                  one, and, where the defender goes down, whether he falls backward with the attacker on the side
//                  of his buttocks (5.6.11)
//   noHandsLocked  the smallest distance between the attacker's hands while both are behind the defender's back
//                  (the hands must not lock in the middle of the back; 5.6.8)
//   noChoke        the smallest distance between the forearm of the arm that holds the head and the defender's
//                  throat, and the time it stays within 6 cm (5.6.1)
//   headlockWithArm, handsOffFace   the grips on the head, the neck and the arms, by name and bone
// Nothing is written but the JSON file (default _work/legality_review.json). The rulings go into REVIEWED of
// tools/clip_meta.mjs by hand, and `node tools/branch.mjs index` carries them into the manifest. Lengths are in cm on
// the male rig and are scaled for the female rig. The authored clips are measured; a mirror image is the same motion.
import fs from 'node:fs';
import path from 'node:path';
import { ANIM, WORK } from './cdp.mjs';
import { Session } from './session.mjs';
import { SEX } from './dsl.mjs';
import { holdsOf, landingOf, landingControlled } from './clip_meta.mjs';

const argv = process.argv.slice(2), opt = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); opt[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; }
const OUT = path.join(ANIM, 'Branch'), manifest = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'));
const sexes = !opt.sex || opt.sex === 'both' ? ['Male', 'Female'] : [opt.sex], only = opt.only && opt.only !== true ? String(opt.only).split(',') : null;
const GEOMETRY = ['noCutBack', 'noBackTrip', 'noHandsLocked', 'noChoke'], LISTED = [...GEOMETRY, 'headlockWithArm', 'handsOffFace', 'noSlam', 'controlledTrip'];
const jobs = manifest.clips.filter(c => !c.mirrored && sexes.includes(c.sex) && c.legal && c.legal.conditions.some(k => LISTED.includes(k)) && (!only || only.includes(c.technique)));

// ---- vectors (editor axes: x left of A, y up, z forward from A to B)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), dist = (a, b) => len(sub(a, b));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => mul(a, 1 / (len(a) || 1));
// closest point of the segment p-q to the point x
const onSegment = (x, p, q) => { const d = sub(q, p), t = Math.max(0, Math.min(1, dot(sub(x, p), d) / (dot(d, d) || 1))); return add(p, mul(d, t)); };
// the direction the chest faces: the line of the shoulders (right to left) crossed with the spine
const front = j => unit(cross(sub(j.upperarm_l, j.upperarm_r), sub(j.neck_01, j.spine_01)));
const flat = v => [v[0], 0, v[2]];
const runs = flags => { let best = 0, cur = 0, n = 0; for (const x of flags) { if (x) { cur++; n++; best = Math.max(best, cur); } else cur = 0; } return { frames: n, longest: best }; };
const r1 = v => +v.toFixed(1);

const PAGE_PROBE = `(async project => {
  const api = window.__editor.api;
  await api.setProject(project, { frame: 0 });
  const L = window.__editor.app.project.length, out = [];
  for (let f = 0; f <= L; f++) { const p = api.probe(f), o = {}; for (const c of p.chars) o[c.id] = c.joints; out.push(o); }
  return { fps: window.__editor.app.project.fps, frames: out };
})`;

function measure(clip, probe) {
  const k = SEX[clip.sex].k, fps = probe.fps, F = probe.frames, b0 = clip.boundaryFrame || 0, res = {};
  const holds = holdsOf(clip), active = (f, test) => holds.some(h => h.bones.some(test) && h.t0 <= f / fps && f / fps <= h.t1);
  const LEG = x => /^(thigh|calf|foot|ball)_/.test(x || ''), HEADB = x => /^(head|neck)/.test(x || '');
  const cond = clip.legal.conditions;
  if (cond.includes('noCutBack') || cond.includes('noBackTrip')) {
    // a foot is on the mat when its ball or its ankle is near the standing height, a knee when the joint is low
    const footOn = (j, s) => j['ball_' + s][1] <= 10.5 * k || j['foot_' + s][1] <= 19 * k, kneeOn = (j, s) => j['calf_' + s][1] <= 12 * k;
    const held = F.map((x, f) => f >= b0 && active(f, LEG));
    const air = F.map((x, f) => held[f] && !['l', 'r'].some(s => footOn(x.A, s) || kneeOn(x.A, s)));
    const one = F.map((x, f) => held[f] && ['l', 'r'].filter(s => footOn(x.A, s) || kneeOn(x.A, s)).length === 1);
    res.noCutBack = { legHeldFrames: held.filter(Boolean).length, airborne: runs(air), onOneSupport: runs(one) };
    // the longest stretch off the mat: when it is, whether the defender is already down (his hips under 35 cm), and how
    // far the attacker's feet travel backward against his hips in it (a cut back kicks the legs back)
    let at = -1, n = 0, best = null;
    air.forEach((a, f) => { if (a) { if (!n) at = f; n++; if (!best || n > best.n) best = { from: at, n }; } else n = 0; });
    if (best) {
      const f0 = Math.max(0, best.from - 1), f1 = Math.min(F.length - 1, best.from + best.n), mid = j => mul(add(j.foot_l, j.foot_r), 0.5), fw = unit(flat(front(F[f0].A)));
      const rel = f => dot(flat(sub(mid(F[f].A), F[f].A.pelvis)), fw);
      res.noCutBack.longest = { fromFrame: best.from, frames: best.n, defenderHipsCm: r1(F[best.from].B.pelvis[1] / k), defenderDown: F[best.from].B.pelvis[1] < 35 * k, feetBackCm: r1((rel(f0) - rel(f1)) / k) };
    }
  }
  if (cond.includes('noBackTrip')) {
    // the defender's standing leg: the one whose foot is lower while the other is at least 15 cm higher
    let near = { d: Infinity }, fall = null;
    F.forEach((x, f) => {
      if (f < b0) return;
      const yl = x.B.foot_l[1], yr = x.B.foot_r[1];
      if (active(f, LEG) && Math.abs(yl - yr) >= 15 * k) {
        const s = yl < yr ? 'l' : 'r', P = [x.B['calf_' + s], x.B['foot_' + s], x.B['ball_' + s]];
        for (const a of ['l', 'r']) for (const jn of ['calf_', 'foot_', 'ball_']) {
          const pt = x.A[jn + a], q = [onSegment(pt, P[0], P[1]), onSegment(pt, P[1], P[2])].sort((u, v) => dist(pt, u) - dist(pt, v))[0], d = dist(pt, q);
          // behind: the attacker's leg is on the heel side of the standing leg, seen from the way the defender faces
          if (d < near.d) near = { d, frame: f, leg: a, behind: dot(flat(sub(pt, q)), flat(front(x.B))) < 0 };
        }
      }
      if (!fall && x.B.pelvis[1] < 30 * k && F[b0].B.pelvis[1] > 45 * k) {
        const before = F[Math.max(b0, f - 12)].B, fw = unit(flat(front(before)));
        fall = { frame: f, backward: r1(dot(flat(sub(x.B.pelvis, before.pelvis)), fw)), attackerBehind: r1(dot(flat(sub(x.A.pelvis, x.B.pelvis)), fw)) };
      }
    });
    res.noBackTrip = { nearestToStandingLeg: near.d === Infinity ? null : { cm: r1(near.d / k), frame: near.frame, attackerLeg: near.leg, behindTheLeg: near.behind }, fall };
  }
  if (cond.includes('noHandsLocked')) {
    // both hands behind the back: on the far side of the chest plane and within 30 cm of the spine
    let best = { d: Infinity }, min = { d: Infinity };
    const behind = (x, h) => { const sp = onSegment(x.A[h], x.B.spine_01, x.B.neck_01); return dot(sub(x.A[h], sp), front(x.B)) < 0 && dist(x.A[h], sp) <= 30 * k; };
    const flags = F.map((x, f) => {
      const d = dist(x.A.hand_l, x.A.hand_r), both = behind(x, 'hand_l') && behind(x, 'hand_r');
      if (d < min.d) min = { d, frame: f };
      if (both && d < best.d) best = { d, frame: f };
      return both && d <= 12 * k;
    });
    res.noHandsLocked = { handsApartMin: { cm: r1(min.d / k), frame: min.frame }, bothBehindTheBack: best.d === Infinity ? null : { cm: r1(best.d / k), frame: best.frame }, lockedFrames: runs(flags) };
  }
  if (cond.includes('noChoke')) {
    let best = { d: Infinity };
    const flags = F.map((x, f) => {
      let hit = false;
      for (const h of holds) {
        if (!h.bones.some(HEADB) || h.t0 > f / fps || f / fps > h.t1) continue;
        const s = h.effector.slice(-1), fw = front(x.B), mid = add(x.B.neck_01, mul(sub(x.B.head, x.B.neck_01), 0.35)), throat = add(mid, mul(fw, 5 * k));
        const q = onSegment(throat, x.A['lowerarm_' + s], x.A['hand_' + s]), d = dist(throat, q), inFront = dot(sub(q, mid), fw) > 0;
        if (d < best.d) best = { d, frame: f, arm: s, inFront };
        if (d <= 6 * k && inFront) hit = true;
      }
      return hit;
    });
    res.noChoke = { forearmToThroatMin: best.d === Infinity ? null : { cm: r1(best.d / k), frame: best.frame, arm: best.arm, onTheThroatSide: best.inFront }, within6cm: runs(flags) };
  }
  return res;
}

// what the contacts say (no probe needed)
function fromContacts(clip) {
  const g = clip.contacts.filter(c => c.character === 'A' && c.targetCharacter === 'B' && c.type === 'grip'), names = test => [...new Set(g.filter(c => test(c.targetBone || '')).map(c => `${c.effector} on ${c.targetBone}: ${c.name}`))];
  const out = {};
  if (clip.legal.conditions.some(c => c === 'headlockWithArm' || c === 'noChoke' || c === 'handsOffFace')) { out.headGrips = names(b => /^(head|neck)/.test(b)); out.armGrips = names(b => /^(upperarm|lowerarm|hand)_/.test(b)); }
  if (clip.legal.conditions.some(c => c === 'noSlam' || c === 'controlledTrip')) {
    const hit = landingOf(clip), holds = holdsOf(clip);
    out.landing = hit ? { mark: hit.name, time: hit.time, controlled: landingControlled(clip), holds: holds.map(h => `${h.effector} ${h.t0.toFixed(2)}-${h.t1.toFixed(2)} (${h.bones.join(', ')})`) } : null;
  }
  return out;
}

const results = [];
const s = await Session.start();
try {
  for (const sex of sexes) {
    const page = await s.tab(sex);
    for (const clip of jobs.filter(c => c.sex === sex)) {
      const row = { clip: clip.clip, technique: clip.technique, sex, kind: clip.kind, conditions: clip.legal.conditions, checks: clip.legal.checks, frames: clip.frames, boundaryFrame: clip.boundaryFrame, ...fromContacts(clip) };
      if (clip.legal.conditions.some(c => GEOMETRY.includes(c))) {
        const project = JSON.parse(fs.readFileSync(path.join(OUT, clip.files.project), 'utf8'));
        Object.assign(row, measure(clip, await page.eval(`${PAGE_PROBE}(${JSON.stringify(project)})`)));
      }
      results.push(row);
      console.log(JSON.stringify(row));
    }
  }
} finally { await s.close(); }
const file = path.resolve(opt.json && opt.json !== true ? opt.json : path.join(WORK, 'legality_review.json'));
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify({ generator: 'tools/legality_review.mjs', clips: results }, null, 1));
console.log(`${results.length} clips measured; written to ${file}`);
