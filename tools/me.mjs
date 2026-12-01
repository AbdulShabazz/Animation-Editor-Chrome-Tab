#!/usr/bin/env node
// Motion Editor command line: drives MotionEditor.html in headless Chrome / Edge tabs.
//
//   node tools/me.mjs rigs                              write tools/rigs/rig_<sex>.json from the characters
//   node tools/me.mjs check <spec.mjs>... [options]     build, validate and render contact sheets
//       --sex Male|Female|both   (default Male)         --branch S|F|both (default both)
//       --frames 0,8,14,...      (default: key frames)  --views profile,top (also: end, endB, profileR, persp)
//       --cell 330               cell width in px       --max 10 most frames per sheet   --cols 5 frames per row
//       --probe 12               print joint positions on a frame
//   node tools/me.mjs review [--family legs] [--rows 6]                     montage sheets (_work/review) and a problem table
//   node tools/me.mjs export [spec.mjs...] [--sex both] [--out Wrestling] [--tabs 3] [--verify 24]
//                                                   bake every clip, authored and mirrored: FBX, projects, manifest.json, clips.csv
//
// Sheets are written to _work/sheets/<clip>_<sex>.png.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ANIM, WORK } from './cdp.mjs';
import { Session, applyClip, sheet } from './session.mjs';
import { buildMove, clipNames } from './dsl.mjs';

const argv = process.argv.slice(2), cmd = argv.shift();
const opt = {}, files = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) { const k = argv[i].slice(2); opt[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; }
  else files.push(argv[i]);
}
const sexes = o => (o === 'both' ? ['Male', 'Female'] : [o || 'Male']);
const loadSpec = async f => {
  const m = await import(pathToFileURL(path.resolve(f)).href + `?t=${Date.now()}`);
  const list = m.default ? (Array.isArray(m.default) ? m.default : [m.default]) : Object.values(m).filter(v => v && v.kind);
  if (!list.length) throw new Error(`${f}: no move or single clip exported`);
  return list.map(s => ({ ...s, file: f }));
};
const short = r => `${r.type} ${r.char || ''} ${r.eff || ''} f${r.start}${r.end !== r.start ? '-' + r.end : ''}: ${r.msg}`;

async function rigs() {
  const s = await Session.start();
  try {
    fs.mkdirSync(path.join(ANIM, 'tools', 'rigs'), { recursive: true });
    for (const sex of ['Male', 'Female']) {
      const page = await s.tab(sex);
      fs.writeFileSync(path.join(ANIM, 'tools', 'rigs', `rig_${sex.toLowerCase()}.json`), JSON.stringify(page.rig, null, 1));
      console.log(sex, 'bones', page.rig.bones.length, 'scale', page.rig.scale.toFixed(4), 'arm', page.rig.arm.map(v => v.toFixed(1)), 'leg', page.rig.leg.map(v => v.toFixed(1)));
    }
  } finally { await s.close(); }
}

async function check() {
  const s = await Session.start();
  let bad = 0;
  try {
    for (const f of files) {
      for (const spec of await loadSpec(f)) {
        for (const sex of sexes(opt.sex)) {
          const page = await s.tab(sex);
          let clips;
          try { clips = buildMove(spec, sex); } catch (e) { console.log(`BUILD ERROR ${spec.id}: ${e.message}`); bad++; continue; }
          for (const [tag, clip] of Object.entries(clips)) {
            if (opt.branch && opt.branch !== 'both' && tag !== 'C' && tag !== opt.branch) continue;
            const info = await applyClip(page, clip);
            const v = await page.eval(`window.__editor.api.validate({step:1})`);
            const keyFrames = [...new Set(clip.chars.flatMap(c => c.channels['pelvis.pos'].keys.map(k => k.f)).concat(clip.markers.map(m => m.f)))].sort((a, b) => a - b);
            let frames = opt.frames ? String(opt.frames).split(',').map(Number) : keyFrames;
            const max = +(opt.max || 10);
            if (frames.length > max) { const keep = new Set(clip.markers.map(m => m.f).concat([0, clip.length])); const step = (frames.length - 1) / (max - 1); frames = frames.filter((fr, i) => keep.has(fr) || Math.abs(i - Math.round(Math.round(i / step) * step)) < 1e-9).slice(0, max + 3); }
            const out = path.join(WORK, 'sheets', `${clip.name}_${sex}.png`);
            await sheet(page, out, { frames, views: String(opt.views || 'profile,top').split(','), cellW: +(opt.cell || 330), cols: +(opt.cols || 5), title: `${clip.name}  ${sex}  ${clip.length + 1} frames  ${(clip.length / 30).toFixed(2)} s  ${spec.name || ''}` });
            // Hard problems set the exit code: reach, contact and intersect. Joint limits and parts below the mat
            // (type "mat") are listed but do not count.
            const hard = v.ranges.filter(r => r.type !== 'limit' && r.type !== 'mat');
            console.log(`${clip.name} ${sex}: ${clip.length} f, ${info.contacts} contacts, problems ${v.problems} ${JSON.stringify(v.byType)}  sheet ${path.relative(ANIM, out).replace(/\\/g, '/')}`);
            for (const w of clip.warnings) console.log('   build: ' + w);
            for (const r of v.ranges.slice(0, +(opt.list || 14))) console.log('   ' + short(r));
            if (v.ranges.length > +(opt.list || 14)) console.log(`   ... ${v.ranges.length - +(opt.list || 14)} more`);
            if (hard.length) bad++;
            if (opt.probe !== undefined) {
              const pr = await page.eval(`window.__editor.api.probe(${+opt.probe})`);
              for (const c of pr.chars) console.log(`   probe f${pr.frame} ${c.id}: ` + ['pelvis', 'spine_03', 'head', 'upperarm_l', 'upperarm_r', 'hand_l', 'hand_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'].map(n => `${n}[${c.joints[n].map(x => x.toFixed(0)).join(',')}]`).join(' '));
              console.log('   (probe axes: x = left of A, y = up, z = forward from A to B; pair space is fwd = z, left = x, up = y)');
            }
          }
        }
      }
    }
    for (const t of Object.values(s.tabs)) { const errs = t.console.filter(l => /^\[(error|exception)\]/.test(l)); if (errs.length) console.log('page errors:\n' + errs.slice(0, 5).join('\n')); }
  } finally { await s.close(); }
  process.exitCode = bad ? 2 : 0;
}

// Every spec file under moves/<family>/ (poses.mjs and the pilot folder are skipped).
function specFiles() {
  const root = path.join(ANIM, "moves"), out = [];
  for (const fam of fs.readdirSync(root).sort()) {
    const dir = path.join(root, fam);
    if (fam === "pilot" || !fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).sort()) if (f.endsWith(".mjs") && f !== "poses.mjs" && !f.startsWith("_")) out.push(path.join(dir, f));
  }
  return out;
}

// Bakes every clip for every character set, as authored and mirrored, in several editor tabs at once.
async function exportAll() {
  const outDir = path.join(ANIM, opt.out || "Wrestling"), list = files.length ? files : specFiles(), specs = [];
  for (const f of list) { try { specs.push(...await loadSpec(f)); } catch (e) { console.log("LOAD ERROR " + f + ": " + e.message); process.exitCode = 2; } }
  const ids = new Map();
  for (const sp of specs) { if (ids.has(sp.id)) throw new Error("duplicate id " + sp.id + ": " + sp.file + " and " + ids.get(sp.id)); ids.set(sp.id, sp.file); }
  const sexList = sexes(opt.sex || "both"), nTabs = +(opt.tabs || 3), entries = [], failed = [], verify = [], every = +(opt.verify || 0);
  let counter = 0;
  const s = await Session.start();
  const t0 = Date.now();
  try {
    await Promise.all(sexList.flatMap(sex => {
      const queue = specs.flatMap(spec => [false, true].map(mirrored => ({ spec, mirrored })));
      return Array.from({ length: nTabs }, async (_, i) => {
        const page = await s.tab(sex, sex + i);
        for (let job; (job = queue.shift());) {
          const { spec, mirrored } = job;
          let clips;
          try { clips = buildMove(spec, sex); } catch (e) { failed.push({ id: spec.id, sex, error: e.message }); continue; }
          const names = clipNames(spec, mirrored), base = clipNames(spec, false);
          for (const tag of Object.keys(clips)) {
            try {
              await applyClip(page, clips[tag]);
              if (mirrored) await page.eval("window.__editor.api.mirror()");
              await page.eval("(()=>{const e=window.__editor;e.app.project.name=" + JSON.stringify(names[tag]) + ";e.app.project.take=\"\";e.io.store.commit(\"settings\")})()");
              const ex = await page.eval("window.__editor.api.exportClip({step:1})");
              const dir = path.join(outDir, sex), pdir = path.join(outDir, "Projects", sex);
              fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(pdir, { recursive: true });
              const fileOf = id => names[tag] + "_" + id + ".fbx";
              for (const id of ["A", "B"]) fs.writeFileSync(path.join(dir, fileOf(id)), ex.files[id + ".fbx"]);
              // Anim Notifies: the sidecar <clip>.notifies.json next to the FBX (read by tools/unreal_import_wrestling.py).
              // Same rule as the editor's exports: a sidecar only for a clip with notifies.
              const sidecar = Object.keys(ex.files).find(k => k.endsWith(".notifies.json")), notifies = ex.meta.notifies || [];
              const notifiesFile = sidecar && notifies.length ? names[tag] + ".notifies.json" : null;
              if (notifiesFile) fs.writeFileSync(path.join(dir, notifiesFile), ex.files[sidecar]);
              fs.writeFileSync(path.join(pdir, names[tag] + ".motion.json"), JSON.stringify(ex.project));
              if (every && counter++ % every === 0) {
                // expected joint positions in each actor's own space, Unreal component axes (x, z, y of the editor)
                const fr = [0, Math.round(ex.meta.frameCount / 2), ex.meta.frameCount - 1], exp = {};
                for (const f of fr) {
                  const pr = await page.eval("window.__editor.api.probe(" + f + ")");
                  exp[f] = Object.fromEntries(pr.chars.map(c => [c.id, Object.fromEntries(Object.entries(c.joints).map(([n, p]) => { const o = c.id === "A" ? [p[0], p[1], p[2] + 70] : [-p[0], p[1], -(p[2] - 70)]; return [n, [o[0], o[2], o[1]]]; }))]));
                }
                verify.push({ clip: names[tag], sex, files: { A: sex + "/" + fileOf("A"), B: sex + "/" + fileOf("B") }, expected: exp });
              }
              const meta = ex.meta, branch = meta.markers.find(k => k.kind === "branch"), byType = {};
              for (const v of meta.validation) byType[v.type] = (byType[v.type] || 0) + 1;
              entries.push({
                clip: names[tag], technique: spec.id, title: spec.name || spec.id, family: path.basename(path.dirname(spec.file)), sex,
                side: spec.side ? (mirrored ? (spec.side === "L" ? "R" : "L") : spec.side) : null, mirrored, mirrorOf: mirrored ? base[tag] : null,
                kind: tag === "S" ? "success" : tag === "F" ? "defense" : "single", actor: spec.actor || "A",
                from: spec.from || null, to: tag === "F" ? (spec.failTo || null) : (spec.to || null),
                files: { A: sex + "/" + fileOf("A"), B: sex + "/" + fileOf("B"), project: "Projects/" + sex + "/" + names[tag] + ".motion.json", ...(notifiesFile ? { notifies: sex + "/" + notifiesFile } : {}) },
                fps: meta.fps, frames: meta.frameCount, duration: meta.duration,
                boundaryFrame: branch ? branch.frame : null, boundaryTime: branch ? branch.time : null,
                phases: meta.phases, markers: meta.markers, contacts: meta.contacts, notifies,
                start: Object.fromEntries(meta.characters.map(c => [c.id, c.startOffset.unreal])), validation: byType,
              });
            } catch (e) { failed.push({ clip: names[tag], sex, error: e.message }); }
          }
        }
      });
    }));
  } finally { await s.close(); }
  entries.sort((a, b) => (a.sex + a.clip < b.sex + b.clip ? -1 : 1));
  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify({ generator: "Motion Editor 1.2 / tools/me.mjs export", fps: 30, rootMotion: false,
    convention: "Actor roots are static: A at X=-70 facing +X, B at X=+70 facing -X (Unreal axes, cm). S = setup + follow-through, F = setup + defense; both share frames 0..boundaryFrame.", clips: entries, failed }, null, 1));
  if (every) fs.writeFileSync(path.join(outDir, "verify.json"), JSON.stringify(verify));
  const csv = [["clip", "sex", "technique", "title", "family", "side", "kind", "mirrored", "frames", "seconds", "boundaryFrame", "from", "to", "fileA", "fileB", "problems"]];
  for (const e of entries) csv.push([e.clip, e.sex, e.technique, e.title, e.family, e.side || "", e.kind, e.mirrored, e.frames, e.duration, e.boundaryFrame ?? "", e.from || "", e.to || "", e.files.A, e.files.B, Object.entries(e.validation).map(([k, v]) => k + ":" + v).join(" ")]);
  fs.writeFileSync(path.join(outDir, "clips.csv"), csv.map(r => r.map(v => (/[",]/.test(String(v)) ? JSON.stringify(String(v)) : v)).join(",")).join("\n") + "\n");
  console.log("exported " + entries.length + " clips (" + entries.length * 2 + " FBX) from " + specs.length + " specs in " + ((Date.now() - t0) / 1000).toFixed(0) + " s; failed " + failed.length);
  for (const f of failed.slice(0, 20)) console.log("   FAILED " + JSON.stringify(f));
}

// Review montage: one row of evenly spaced profile frames per clip, several clips per image, plus a problem table.
async function review() {
  const list = (files.length ? files : specFiles()).filter(f => !opt.family || path.basename(path.dirname(f)) === opt.family);
  const s = await Session.start(), sex = opt.sex || "Male", rows = [], table = [];
  try {
    const page = await s.tab(sex);
    for (const f of list) {
      let specs; try { specs = await loadSpec(f); } catch (e) { console.log("LOAD ERROR " + f + ": " + e.message); continue; }
      for (const spec of specs) {
        let clips; try { clips = buildMove(spec, sex); } catch (e) { console.log("BUILD ERROR " + spec.id + ": " + e.message); continue; }
        for (const [tag, clip] of Object.entries(clips)) {
          await applyClip(page, clip);
          const v = await page.eval("window.__editor.api.validate({step:1})");
          const n = +(opt.frames || 8), b = clip.markers.find(k => k.kind === "branch");
          let fr = Array.from({ length: n }, (_, i) => Math.round(i * clip.length / (n - 1)));
          if (b && !fr.includes(b.f)) { let k = 0; fr.forEach((x, i) => { if (Math.abs(x - b.f) < Math.abs(fr[k] - b.f)) k = i; }); if (k > 0 && k < n - 1) fr[k] = b.f; }
          const data = await page.eval("window.__editor.api.sheet(" + JSON.stringify({ frames: fr, views: String(opt.views || "profile").split(","), cellW: +(opt.cell || 205), cols: n, overlay: false,
            title: clip.name + "   " + (spec.name || "") + "   " + clip.length + " f   boundary " + (b ? b.f : "-") + "   " + JSON.stringify(v.byType) }) + ")");
          rows.push({ fam: path.basename(path.dirname(f)), data });
          table.push([path.basename(path.dirname(f)), clip.name, clip.length, b ? b.f : "", v.byType.reach || 0, v.byType.contact || 0, v.byType.intersect || 0, v.byType.limit || 0, v.byType.mat || 0].join("\t"));
        }
      }
    }
    const per = +(opt.rows || 6), out = path.join(WORK, "review");
    fs.mkdirSync(out, { recursive: true });
    const fams = [...new Set(rows.map(r => r.fam))];
    for (const fam of fams) {
      const mine = rows.filter(r => r.fam === fam);
      for (let i = 0; i < mine.length; i += per) {
        const urls = mine.slice(i, i + per).map(r => r.data);
        const png = await page.eval("(async u=>{const im=await Promise.all(u.map(x=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=x})));const c=document.createElement(\"canvas\");c.width=Math.max(...im.map(i=>i.width));c.height=im.reduce((a,i)=>a+i.height,0);const g=c.getContext(\"2d\");let y=0;for(const i of im){g.drawImage(i,0,y);y+=i.height}return c.toDataURL(\"image/png\")})(" + JSON.stringify(urls) + ")");
        const file = path.join(out, fam + "_" + String(i / per + 1).padStart(2, "0") + "_" + sex + ".png");
        fs.writeFileSync(file, Buffer.from(png.split(",")[1], "base64"));
        console.log("review sheet " + path.relative(ANIM, file).split(path.sep).join("/"));
      }
    }
    console.log(["family","clip","frames","boundary","reach","contact","intersect","limit","mat"].join("\t"));
    console.log(table.join("\n"));
  } finally { await s.close(); }
}

const run = { rigs, check, export: exportAll, review }[cmd];
if (!run) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 14).join('\n')); process.exit(1); }
run().catch(e => { console.error(e.stack || e); process.exit(1); });
