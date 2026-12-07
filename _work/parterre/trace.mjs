// prints joints from a probe dump (look.mjs --dump) in pair space [fwd, left, up]: node trace.mjs <dump.json> A calf_r,foot_r 362 380 [step]
import fs from 'node:fs';
const [file, who, names, a, b, step = 1] = process.argv.slice(2), d = JSON.parse(fs.readFileSync(file, 'utf8')), ci = 'AB'.indexOf(who);
for (let k = +a; k <= +b; k += +step) console.log(`f${k} (${(k / 2).toFixed(1)}) ` + names.split(',').map(n => `${n}[${[d.frames[k][ci][n][2], d.frames[k][ci][n][0], d.frames[k][ci][n][1]].map(v => v.toFixed(1)).join(',')}]`).join(' '));
