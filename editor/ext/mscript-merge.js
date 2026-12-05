/* =====================================================================================
   Motion Script: keeping the user's text when the clip changes elsewhere
   -------------------------------------------------------------------------------------
   merge(text, project) returns a script that compiles to `project` exactly and keeps as much
   of `text` as it can: its comments, blank lines, the order and the layout of its statements.

   How. `text` compiles to a project P (what the text says). decompile(P) is the script the
   decompiler writes for it (the base) and decompile(project) the one it writes for the new
   state (theirs). The difference between those two, statement by statement and term by term
   (the terms joined by "+"), is the change that was made elsewhere; it is applied to `text`
   as a patch:

     - a term that changed is replaced in place, a term that is gone is removed, a new term
       joins the statement of its neighbours, a new statement goes after the statement before
       it and a new time block before the next block that the text has;
     - a comment at the end of a line or above a statement that the decompiler wrote itself
       (the block headers, the first lines) follows the new text; any other comment is the
       user's and stays.

   Then the result is checked: it must compile, and its project must equal `project` after
   MScript.canon(). When it does not (the text says the changed part in its own words, with a
   movement call or a duration, for example), the replacement is widened:

     statement   the patch above
     block       the time blocks of the frames that differ are taken whole from the new script
     header      the whole script is new; the comment lines at the top of the text are kept
     full        the whole script is new

   so the result is always correct. Nothing here depends on the words the decompiler prints:
   the module uses the tokens and statements of MScript.parse(), the blocks of
   MScript.compile() (the frame of every statement) and MScript.canon().

   The same file runs in the editor (a classic script, global MScriptMerge, loaded after
   mscript-core.js; no DOM access) and in Node (tools/mscript.mjs decompile --keep and the tests).
   ===================================================================================== */
var MScriptMerge = (() => {
  "use strict";
  const inNode = typeof module === "object" && !!module && !!module.exports && typeof require === "function";
  const core = typeof MScript !== "undefined" ? MScript : inNode ? require("./mscript-core.js") : null;
  let nodePoses;
  const defaultPoses = () => {
    if (typeof MScriptPoses !== "undefined") return MScriptPoses;
    if (!inNode) return null;
    if (nodePoses === undefined) { try { nodePoses = require("./mscript-poses.js"); } catch (err) { nodePoses = null; } }
    return nodePoses;
  };
  const TIME = new Set(["delay", "wait", "at", "atFrame"]);
  const lowerFirst = s => (s ? s[0].toLowerCase() + s.slice(1) : s);
  const WRAP = 110;                                // the decompiler starts a continuation line after this column

  // ================================================================== a script as statements and terms
  /**
   * The statements of a script and their terms ("atoms": a statement is one or more terms joined by "+"):
   *   atoms  [{ i, st, k, s, e, norm, head, time, blk }]   st: index of the statement, k: index of the term in it,
   *          s / e: offsets, norm: the tokens without comments and layout, head: the names before the first "(",
   *          time: a time statement (delay, wait, at, atFrame), blk: the atom of the time statement before it (-1: none)
   *   stmts  [{ i, s, e, ls, le, line, endLine, atoms, alone, trail, lead }]   ls / le: start of its first line and
   *          end of its last line, trail: the comment after it on its line, lead: the comment lines above it
   * Returns null when the text has a syntax error.
   */
  function scan(text) {
    const parsed = core.parse(text);
    if (parsed.errors.length) return null;
    const toks = parsed.tokens, starts = [0];
    for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
    const lineOf = off => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= off) lo = m; else hi = m - 1; } return lo; };
    const lineS = off => starts[lineOf(off)];
    const lineE = off => { const l = lineOf(off); return l + 1 < starts.length ? starts[l + 1] - 1 : text.length; };
    const blank = (a, b) => /^[ \t\r]*$/.test(text.slice(a, b));
    const atoms = [], stmts = [];
    let ti = 0, blk = -1;
    for (const st of parsed.stmts) {
      const terms = st.type === "group" ? st.terms : [st];
      const S = { i: stmts.length, s: st.s, e: st.e, ls: lineS(st.s), le: lineE(st.e), line: lineOf(st.s) + 1, endLine: lineOf(st.e) + 1, atoms: [], alone: true, trail: null, lead: [], f: undefined };
      terms.forEach((term, k) => {
        while (ti < toks.length && toks[ti].e <= term.s) ti++;
        const parts = [];
        let head = "", open = false;
        for (let j = ti; j < toks.length && toks[j].s < term.e; j++) {
          const t = toks[j];
          if (t.t === "comment" || t.t === "nl" || t.t === "eof") continue;
          const w = t.t === "num" ? String(t.v) : t.t === "str" ? JSON.stringify(t.v) : text.slice(t.s, t.e);
          parts.push(w);
          if (!open) { if (t.t === "p" && t.v === "(") open = true; else head += w; }
        }
        if (st.type === "let") head = "let " + st.name;
        const a = { i: atoms.length, st: S.i, k, s: term.s, e: term.e, norm: parts.join(" "), head, time: false, blk };
        atoms.push(a); S.atoms.push(a.i);
      });
      if (st.type === "group" && terms.length === 1 && TIME.has(lowerFirst(atoms[S.atoms[0]].head))) { const a = atoms[S.atoms[0]]; a.time = true; blk = a.i; }
      stmts.push(S);
    }
    // comments: the one after a statement on its line, and the lines above it
    let ci = 0;
    const comments = toks.filter(t => t.t === "comment");
    stmts.forEach((S, n) => {
      const prev = stmts[n - 1], next = stmts[n + 1];
      S.alone = (!prev || prev.endLine < S.line) && (!next || next.line > S.endLine);
      while (ci < comments.length && comments[ci].s < S.s) {
        const c = comments[ci++];
        if (prev && c.s < prev.e) continue;                                    // inside the statement before
        if (prev && prev.trail === c) continue;
        if (blank(lineS(c.s), c.s)) S.lead.push({ s: c.s, e: c.e, text: text.slice(c.s, c.e) });
      }
      while (ci < comments.length && comments[ci].s < S.e) ci++;               // comments between the terms
      const c = comments[ci];
      if (c && c.s < S.le && (!next || next.s > S.le) && blank(S.e, c.s)) { S.trail = c; c.text = text.slice(c.s, c.e); ci++; }
    });
    const tail = comments.slice(ci).map(c => ({ s: c.s, e: c.e, text: text.slice(c.s, c.e) }));
    return { text, atoms, stmts, comments, tail, lineS, lineE, lineOf, blank };
  }
  // The frame of every statement, from the blocks of compile(): of a time statement the frame it moves to, of any
  // other the frame it runs on. Statements without a block (clip, extras, end, a value) take the frame before them.
  function assignFrames(sc, blocks) {
    let k = 0;
    for (const b of blocks || []) {
      let j = k;
      while (j < sc.stmts.length && !(sc.stmts[j].line === b.line && sc.stmts[j].endLine === b.endLine)) j++;
      if (j >= sc.stmts.length) continue;
      sc.stmts[j].f = b.f; sc.stmts[j].framed = true; k = j + 1;
    }
    let cur = 0;
    for (const S of sc.stmts) { if (S.f === undefined) S.f = cur; else cur = S.f; }
    // the time blocks: [{ t, f, atoms }] with t the atom of the time statement; first the statements before the first
    // time statement (t -1), last the statements at the end that have no frame of their own (end, extras: t -3)
    let tailFrom = sc.stmts.length;
    while (tailFrom > 0 && !sc.stmts[tailFrom - 1].framed) tailFrom--;
    const firstTail = tailFrom < sc.stmts.length ? sc.stmts[tailFrom].atoms[0] : sc.atoms.length;
    const list = [{ t: -1, f: 0, atoms: [] }], tail = { t: -3, atoms: [] };
    for (const a of sc.atoms) {
      if (a.i >= firstTail) { a.blk = -3; tail.atoms.push(a.i); }
      else if (a.time) list.push({ t: a.i, f: sc.stmts[a.st].f, atoms: [] });
      else list[list.length - 1].atoms.push(a.i);
    }
    list.push(tail);
    sc.blocks = list;
    return sc;
  }
  // Which time block of Y is the time block of X: by the frame they move to, or by their text when that pairs more
  // (a change of the fps moves every frame and leaves the text). Returns { bx, by, pick } with pick[i] = j or -1.
  function matchBlocks(X, Y, sameFrames) {
    const bx = X.blocks.filter(b => b.t >= 0), by = Y.blocks.filter(b => b.t >= 0);
    const forward = l => l.every((b, i) => i === 0 || b.f > l[i - 1].f);
    const count = l => l.reduce((c, v) => c + (v >= 0 ? 1 : 0), 0);
    let byFrame = null;
    if (forward(bx) && forward(by)) { const m = new Map(by.map((b, j) => [b.f, j])); byFrame = bx.map(b => (m.has(b.f) ? m.get(b.f) : -1)); }
    if (byFrame && sameFrames) return { bx, by, pick: byFrame };
    const byText = Array.from(lcs(bx.map(b => X.atoms[b.t].norm), by.map(b => Y.atoms[b.t].norm)));
    return { bx, by, pick: byFrame && count(byFrame) >= count(byText) ? byFrame : byText };
  }
  // The start of the comment lines directly above a statement (no empty line between): text placed there stays above them.
  function leadStart(sc, S) {
    let pos = S.ls;
    for (let i = S.lead.length - 1; i >= 0; i--) { const c = S.lead[i]; if (sc.lineE(c.e) + 1 === pos) pos = sc.lineS(c.s); else break; }
    return pos;
  }

  // ================================================================== longest common subsequence
  // For each element of a the index of its partner in b, or -1.
  function lcs(a, b) {
    const ids = new Map(), id = s => { let v = ids.get(s); if (v === undefined) { v = ids.size; ids.set(s, v); } return v; };
    const A = a.map(id), B = b.map(id), n = A.length, m = B.length, out = new Int32Array(n).fill(-1);
    let p = 0; while (p < n && p < m && A[p] === B[p]) { out[p] = p; p++; }
    let q = 0; while (q < n - p && q < m - p && A[n - 1 - q] === B[m - 1 - q]) { out[n - 1 - q] = m - 1 - q; q++; }
    const N = n - p - q, M = m - p - q;
    if (N > 0 && M > 0 && N * M <= 6e6) {
      const w = M + 1, L = new Uint16Array((N + 1) * w);
      for (let i = N - 1; i >= 0; i--) for (let j = M - 1; j >= 0; j--)
        L[i * w + j] = A[p + i] === B[p + j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
      let i = 0, j = 0;
      while (i < N && j < M) {
        if (A[p + i] === B[p + j]) { out[p + i] = p + j; i++; j++; }
        else if (L[(i + 1) * w + j] >= L[i * w + j + 1]) i++; else j++;
      }
    }
    return out;
  }

  // ================================================================== the change made elsewhere: base -> theirs
  /**
   * The atoms of the base script O and of the new script N, aligned:
   *   nOf    for each atom of O its atom in N, or -1 (a matched term stands under corresponding time statements)
   *   oOf    the reverse
   *   pair   for each time atom of O that changed its text, the time atom of N that moves to the same frame, or -1
   *   corr   the time atom of N that corresponds to a time atom of O (-1: the statements before the first)
   *   hunks  [{ o: [atoms of O], n: [atoms of N] }] what is gone and what is new between two matched atoms
   */
  function difference(O, N) {
    const nOf = new Int32Array(O.atoms.length).fill(-1), pair = new Int32Array(O.atoms.length).fill(-1);
    const within = (ao, an) => { lcs(ao.map(i => O.atoms[i].norm), an.map(j => N.atoms[j].norm)).forEach((k, x) => { if (k >= 0) nOf[ao[x]] = an[k]; }); };
    const { bx, by, pick } = matchBlocks(O, N, false);
    within(O.blocks[0].atoms, N.blocks[0].atoms);
    within(O.blocks[O.blocks.length - 1].atoms, N.blocks[N.blocks.length - 1].atoms);
    pick.forEach((j, i) => {
      if (j < 0) return;
      const to = bx[i].t, tn = by[j].t;
      if (O.atoms[to].norm === N.atoms[tn].norm) nOf[to] = tn; else pair[to] = tn;
      within(bx[i].atoms, by[j].atoms);
    });
    const corr = ob => (ob === -1 || ob === -3 ? ob : nOf[ob] >= 0 ? nOf[ob] : pair[ob] >= 0 ? pair[ob] : -2);
    const oOf = new Int32Array(N.atoms.length).fill(-1);
    nOf.forEach((j, i) => { if (j >= 0) oOf[j] = i; });
    const hunks = [];
    let i = 0, j = 0;
    while (i < O.atoms.length || j < N.atoms.length) {
      if (i < O.atoms.length && nOf[i] === j) { i++; j++; continue; }
      const h = { o: [], n: [] };
      while (i < O.atoms.length && nOf[i] < 0) h.o.push(i++);
      const stop = i < O.atoms.length ? nOf[i] : N.atoms.length;
      while (j < stop) h.n.push(j++);
      hunks.push(h);
    }
    return { nOf, oOf, pair, corr, hunks };
  }

  // ================================================================== where the base's atoms are in the user's text
  /**
   * For each atom of O the atom of the text T that says it: the same tokens in the same order (LCS), else the same
   * tokens anywhere under the corresponding time statement (a statement the user moved), else the only statement of
   * that name (clip, extras, end ...), whatever its text.
   */
  function locate(T, O) {
    const tOf = new Int32Array(O.atoms.length).fill(-1), used = new Uint8Array(T.atoms.length);
    const within = (ao, at) => {
      lcs(ao.map(i => O.atoms[i].norm), at.map(t => T.atoms[t].norm)).forEach((k, x) => { if (k >= 0) { tOf[ao[x]] = at[k]; used[at[k]] = 1; } });
      for (const i of ao) {                              // a statement the user moved inside its block
        if (tOf[i] >= 0) continue;
        const t = at.find(x => !used[x] && T.atoms[x].norm === O.atoms[i].norm);
        if (t !== undefined) { tOf[i] = t; used[t] = 1; }
      }
    };
    const { bx, by, pick } = matchBlocks(O, T, true);
    within(O.blocks[0].atoms, T.blocks[0].atoms);
    within(O.blocks[O.blocks.length - 1].atoms, T.blocks[T.blocks.length - 1].atoms);
    pick.forEach((j, i) => { if (j < 0) return; tOf[bx[i].t] = by[j].t; used[by[j].t] = 1; within(bx[i].atoms, by[j].atoms); });
    // the only statement of its name (clip, extras, end ...), wherever it stands and whatever it says
    const count = (sc, m = new Map()) => { for (const a of sc.atoms) m.set(a.head, (m.get(a.head) || 0) + 1); return m; };
    const cO = count(O), cT = count(T), globals = (core.SCHEMA && core.SCHEMA.GLOBALS) || {};
    O.atoms.forEach((a, i) => {
      if (tOf[i] >= 0 || a.time || !globals[lowerFirst(a.head)] || cO.get(a.head) !== 1 || cT.get(a.head) !== 1) return;
      const t = T.atoms.findIndex(x => x.head === a.head);
      if (!used[t]) { tOf[i] = t; used[t] = 1; }
    });
    return { tOf, used };
  }

  // ================================================================== the patch
  /**
   * The edits that apply the difference between O and N to the text T: [{ s, e, text }] on offsets of T, ascending
   * and not overlapping. conflicts counts the changed atoms of O that T does not have in the decompiler's words.
   */
  function patch(T, O, N) {
    const df = difference(O, N), lo = locate(T, O);
    const edits = [];
    const add = (s, e, text) => { if (s !== e || text) edits.push({ s, e, text, n: edits.length }); };
    const tOfN = new Int32Array(N.atoms.length).fill(-1);
    O.atoms.forEach((a, i) => { if (df.nOf[i] >= 0 && lo.tOf[i] >= 0) tOfN[df.nOf[i]] = lo.tOf[i]; });
    const oOfN = Int32Array.from(df.oOf);                 // the atom of O behind an atom of N: matched or replaced
    const del = new Uint8Array(T.atoms.length), repl = new Map(), whole = new Map();       // whole: statement of T -> statement of N
    let conflicts = 0;
    const tBlkOfN = nb => (nb < 0 ? nb : tOfN[nb] >= 0 ? tOfN[nb] : -2);
    const free = new Map();
    T.atoms.forEach((a, t) => { if (!lo.used[t]) { const k = a.blk + "|" + a.norm; if (!free.has(k)) free.set(k, []); free.get(k).push(t); } });

    const subject = h => { const k = h.lastIndexOf("."); return k > h.indexOf(".") ? h.slice(0, k) : null; };       // A.hand_r of A.hand_r.to
    for (const h of df.hunks) {
      const partner = new Map(), taken = new Set(), inN = new Set(h.n);
      const under = (r, a) => df.corr(O.atoms[r].blk) === N.atoms[a].blk;
      // 1. time statements that move to the same frame; 2. terms of the same name under the same time statement
      for (const r of h.o) if (df.pair[r] >= 0) { partner.set(df.pair[r], r); taken.add(r); }
      const pairUp = same => {
        for (const a of h.n) {
          if (N.atoms[a].time || partner.has(a) || tOfN[a] >= 0) continue;
          const r = h.o.find(x => !taken.has(x) && !O.atoms[x].time && same(O.atoms[x].head, N.atoms[a].head) && under(x, a));
          if (r !== undefined) { partner.set(a, r); taken.add(r); }
        }
      };
      pairUp((x, y) => x === y);
      // 3. a statement of the text that is gone as a whole and a statement that is new as a whole: in its place
      const mine = new Map();
      for (const r of h.o) if (!taken.has(r) && !O.atoms[r].time && lo.tOf[r] >= 0) mine.set(lo.tOf[r], r);
      const newStmts = [];
      for (const a of h.n) {
        const S = N.stmts[N.atoms[a].st];
        if (S.atoms[0] === a && !N.atoms[a].time && S.atoms.every(x => inN.has(x) && !partner.has(x))) newStmts.push(S);
      }
      for (const [t, r] of mine) {
        const TS = T.stmts[T.atoms[t].st];
        if (whole.has(TS.i) || TS.atoms[0] !== t || !TS.atoms.every(x => mine.has(x))) continue;
        const k = newStmts.findIndex(S => under(r, S.atoms[0]));
        if (k < 0) continue;
        const NS = newStmts.splice(k, 1)[0];
        whole.set(TS.i, NS);
        for (const x of TS.atoms) taken.add(mine.get(x));
        for (const x of NS.atoms) tOfN[x] = TS.atoms[0];
        const lastO = mine.get(TS.atoms[TS.atoms.length - 1]);
        oOfN[NS.atoms[NS.atoms.length - 1]] = lastO; oOfN[NS.atoms[0]] = mine.get(TS.atoms[0]);
      }
      // 4. terms of the same part (to() and push(), rot() and rotBy())
      pairUp((x, y) => subject(x) !== null && subject(x) === subject(y));
      for (const a of h.n) {
        const r = partner.get(a);
        if (r === undefined) continue;
        oOfN[a] = r;
        const t = lo.tOf[r];
        if (t >= 0) { repl.set(t, a); tOfN[a] = t; } else conflicts++;
      }
      for (const r of h.o) {
        if (taken.has(r)) continue;
        const t = lo.tOf[r];
        if (t >= 0) del[t] = 1; else conflicts++;
      }
    }
    // a new term that the text already has in these words (both changed alike)
    N.atoms.forEach((a, j) => {
      if (tOfN[j] >= 0 || df.oOf[j] >= 0) return;
      const l = free.get(tBlkOfN(a.blk) + "|" + a.norm);
      if (l && l.length) tOfN[j] = l.shift();
    });

    // ---- in place
    for (const [t, a] of repl) add(T.atoms[t].s, T.atoms[t].e, N.text.slice(N.atoms[a].s, N.atoms[a].e));
    for (const [ts, NS] of whole) add(T.stmts[ts].s, T.stmts[ts].e, N.text.slice(NS.s, NS.e));

    // ---- what is gone
    const oStmtOfT = new Map();                          // statement of T -> statement of O (for the comments it wrote)
    O.atoms.forEach((a, i) => { const t = lo.tOf[i]; if (t >= 0 && !oStmtOfT.has(T.atoms[t].st)) oStmtOfT.set(T.atoms[t].st, O.stmts[a.st]); });
    const cutLine = (a, b) => (b < T.text.length ? add(a, b + 1, "") : add(a > 0 ? a - 1 : 0, b, ""));
    const cut = new Set();                               // the comments that go with their statement
    for (const TS of T.stmts) {
      const gone = TS.atoms.filter(x => del[x]);
      if (!gone.length) continue;
      if (gone.length === TS.atoms.length) {
        if (TS.alone) cutLine(TS.ls, TS.le);
        else {
          const next = T.stmts[TS.i + 1], prev = T.stmts[TS.i - 1];
          if (next && next.line === TS.endLine) add(TS.s, next.s, ""); else if (prev) add(prev.e, TS.trail ? TS.e : TS.le, ""); else add(TS.s, TS.e, "");
        }
        // the comment lines the decompiler wrote above it go with it
        const OS = oStmtOfT.get(TS.i), wrote = new Set(OS ? OS.lead.map(c => c.text) : []);
        for (const c of TS.lead) if (wrote.has(c.text)) { cutLine(T.lineS(c.s), T.lineE(c.e)); cut.add(c.s); }
        continue;
      }
      const first = TS.atoms.findIndex(x => !del[x]);
      if (first > 0) add(T.atoms[TS.atoms[0]].s, T.atoms[TS.atoms[first]].s, "");
      for (let k = first + 1; k < TS.atoms.length; k++) if (del[TS.atoms[k]]) add(T.atoms[TS.atoms[k - 1]].e, T.atoms[TS.atoms[k]].e, "");
    }

    // ---- what is new
    const said = new Set(T.comments.filter(c => !cut.has(c.s)).map(c => T.text.slice(c.s, c.e)));
    const linesOf = S => {
      const lead = S.lead.filter(c => !said.has(c.text) && N.blank(N.lineS(c.s), c.s));
      let out = "";
      if (lead.length) {
        const a = N.lineS(lead[0].s);
        if (a > 1 && N.blank(N.lineS(a - 1), a - 1)) out += "\n";
        out += lead.map(c => N.text.slice(N.lineS(c.s), N.lineE(c.e))).join("\n") + "\n";
      }
      return out + N.text.slice(S.ls, S.le);
    };
    const indentOf = S => (/^[ \t]*/.exec(T.text.slice(S.ls, S.s)) || [""])[0];
    const anchor = [];                                   // per statement of N: where the statements after it go
    const beforeNext = lastAtom => {
      for (let j = lastAtom + 1; j < N.atoms.length; j++) if (tOfN[j] >= 0) return leadStart(T, T.stmts[T.atoms[tOfN[j]].st]);
      return -1;
    };
    N.stmts.forEach((S, n) => {
      // here: the terms the text has; fresh: the new terms; the others the text says in its own words
      const here = S.atoms.filter(j => tOfN[j] >= 0), fresh = S.atoms.filter(j => tOfN[j] < 0 && df.oOf[j] < 0);
      const isTime = S.atoms.length === 1 && N.atoms[S.atoms[0]].time, prev = isTime ? undefined : anchor[n - 1];
      const afterOf = () => ({ off: Math.max(...here.map(j => T.stmts[T.atoms[tOfN[j]].st].le)), before: false });
      if (!fresh.length) { anchor[n] = here.length ? afterOf() : prev; return; }
      if (here.length) {
        // new terms join the statement of the terms the text has
        let last = null, col = 0;
        S.atoms.forEach((j, k) => {
          if (tOfN[j] >= 0) { last = T.atoms[tOfN[j]]; col = last.e - T.lineS(last.e); return; }
          if (df.oOf[j] >= 0) return;
          const text = N.text.slice(N.atoms[j].s, N.atoms[j].e);
          if (last) {
            const wrap = col + 3 + text.length > WRAP;
            add(last.e, last.e, wrap ? "\n" + indentOf(T.stmts[last.st]) + "  + " + text : " + " + text);
            col = wrap ? 4 + text.length : col + 3 + text.length;
          } else {
            const nx = S.atoms.slice(k + 1).find(x => tOfN[x] >= 0);
            add(T.atoms[tOfN[nx]].s, T.atoms[tOfN[nx]].s, text + " + ");
          }
        });
        anchor[n] = afterOf();
        return;
      }
      const lines = fresh.length === S.atoms.length ? linesOf(S) : fresh.map(j => N.text.slice(N.atoms[j].s, N.atoms[j].e)).join(" + ");
      if (prev) {
        add(prev.off, prev.off, prev.before ? lines + "\n" : "\n" + lines);
        anchor[n] = prev;
        return;
      }
      // the text has the time block of this statement in other words: the patch cannot place it (the blocks will)
      if (!isTime && n > 0) { conflicts++; return; }
      // a new time block (or a new first statement): before the next statement that the text has
      const at = beforeNext(S.atoms[S.atoms.length - 1]);
      if (at >= 0) { add(at, at, lines + "\n"); anchor[n] = { off: at, before: true }; }
      else { const end = T.text.length; add(end, end, (end && T.text[end - 1] !== "\n" ? "\n" : "") + lines + "\n"); anchor[n] = { off: end, before: true }; }
    });

    // ---- the comments the decompiler wrote follow the new script
    N.stmts.forEach(S => {
      const jf = S.atoms[0], jl = S.atoms[S.atoms.length - 1];
      if (tOfN[jl] >= 0 && oOfN[jl] >= 0) {
        const OS = O.stmts[O.atoms[oOfN[jl]].st], TS = T.stmts[T.atoms[tOfN[jl]].st];
        const lastT = whole.has(TS.i) || TS.atoms[TS.atoms.length - 1] === tOfN[jl];
        if (lastT && OS.atoms[OS.atoms.length - 1] === oOfN[jl]) {
          const o = OS.trail ? OS.trail.text : "", nw = S.trail ? S.trail.text : "", t = TS.trail ? TS.trail.text : "";
          if (o !== nw && t === o) {
            if (TS.trail) add(nw ? TS.trail.s : TS.e, TS.trail.e, nw);
            else add(TS.e, TS.e, " " + nw);
          }
        }
      }
      if (tOfN[jf] >= 0 && oOfN[jf] >= 0) {
        const OS = O.stmts[O.atoms[oOfN[jf]].st], TS = T.stmts[T.atoms[tOfN[jf]].st];
        if (OS.atoms[0] !== oOfN[jf] || OS.lead.length !== S.lead.length) return;
        OS.lead.forEach((c, k) => {
          if (c.text === S.lead[k].text) return;
          const mine = TS.lead.find(x => x.text === c.text);
          if (mine) add(mine.s, mine.e, S.lead[k].text);
        });
      }
    });
    // the comment lines after the last statement
    if (O.tail.length === N.tail.length) O.tail.forEach((c, k) => { if (c.text !== N.tail[k].text) { const mine = T.tail.find(x => x.text === c.text); if (mine) add(mine.s, mine.e, N.tail[k].text); } });

    edits.sort((a, b) => a.s - b.s || (a.s === a.e ? 0 : 1) - (b.s === b.e ? 0 : 1) || a.n - b.n);
    let clash = false;
    for (let i = 1; i < edits.length; i++) if (edits[i].s < edits[i - 1].e) clash = true;
    const changed = df.hunks.reduce((n, h) => n + h.o.length + h.n.length, 0);
    return { edits, conflicts, clash, df, lo, changed, total: O.atoms.length + N.atoms.length };
  }
  function applyEdits(text, edits) {
    let out = "", at = 0;
    for (const ed of edits) { out += text.slice(at, ed.s) + ed.text; at = ed.e; }
    return out + text.slice(at);
  }
  /** Where the offset `off` of the text before the edits is in the text after them. */
  function mapOffset(edits, off) {
    let d = 0;
    for (const ed of edits || []) {
      if (off <= ed.s) break;
      if (off >= ed.e) { d += ed.text.length - (ed.e - ed.s); continue; }
      return ed.s + d + Math.min(off - ed.s, ed.text.length);
    }
    return off + d;
  }

  // ================================================================== what differs between two projects, by frame
  // The frames of the keys, contacts, markers and notifies in which two projects differ; meta: they differ elsewhere too.
  function badFrames(a, b) {
    const frames = new Set(), canon = core.canon;
    let meta = false;
    const list = (x, y, id, fr) => {
      const X = x || [], Y = y || [], mx = new Map(X.map((v, i) => [id(v, i), v])), my = new Map(Y.map((v, i) => [id(v, i), v]));
      for (const [k, v] of mx) if (!my.has(k) || canon(my.get(k)) !== canon(v)) { fr(v).forEach(f => frames.add(f)); if (my.has(k)) fr(my.get(k)).forEach(f => frames.add(f)); }
      for (const [k, v] of my) if (!mx.has(k)) fr(v).forEach(f => frames.add(f));
      if (X.length === Y.length && X.some((v, i) => id(v, i) !== id(Y[i], i))) meta = true;        // the order
    };
    const byId = (v, i) => (v && v.id !== undefined ? "id:" + v.id : "#" + i);
    const ca = a.chars || [], cb = b.chars || [];
    if (ca.length !== cb.length || ca.some((c, i) => c.id !== cb[i].id)) meta = true;
    for (const c of ca) {
      const d = cb.find(x => x.id === c.id);
      if (!d) continue;
      const { channels: cha = {}, ...ra } = c, { channels: chb = {}, ...rb } = d;
      if (canon(ra) !== canon(rb)) {
        // base values follow the first keys: only what the keys do not explain counts
        const { base: ba, ...ma } = ra, { base: bb, ...mb } = rb;
        if (canon(ma) !== canon(mb)) meta = true;
        else for (const k of new Set([...Object.keys(ba || {}), ...Object.keys(bb || {})])) if (canon((ba || {})[k]) !== canon((bb || {})[k])) { const ch = cha[k] || chb[k]; if (ch && ch.keys && ch.keys.length) frames.add(ch.keys[0].f); else meta = true; }
      }
      for (const id of new Set([...Object.keys(cha), ...Object.keys(chb)])) {
        const x = cha[id], y = chb[id];
        if (!x || !y) { for (const k of ((x || y).keys || [])) frames.add(k.f); if (!((x || y).keys || []).length) meta = true; continue; }
        const { keys: kx = [], ...px } = x, { keys: ky = [], ...py } = y;
        if (canon(px) !== canon(py)) meta = true;
        const sig = keys => new Map(keys.map((k, i) => { const { e, ...rest } = k; return [k.f, canon({ ...rest, arrive: i > 0 ? keys[i - 1].e : undefined, leave: i === keys.length - 1 ? e : undefined })]; }));
        const sx = sig(kx), sy = sig(ky);
        for (const [f, s] of sx) if (sy.get(f) !== s) frames.add(f);
        for (const f of sy.keys()) if (!sx.has(f)) frames.add(f);
      }
    }
    const span = c => (typeof c.start === "number" && typeof c.end === "number" ? [c.start, c.end] : []);
    list(a.contacts, b.contacts, byId, span);
    list(a.markers, b.markers, byId, m => [m.f]);
    list(a.notifies, b.notifies, byId, n => [n.f]);
    const rest = p => { const { chars, contacts, markers, notifies, ...r } = p; return canon(r); };
    if (rest(a) !== rest(b)) meta = true;
    for (const f of frames) if (typeof f !== "number") frames.delete(f);
    return { frames: [...frames].sort((x, y) => x - y), meta };
  }

  // ================================================================== time blocks taken whole from the new script
  // The time blocks of a script: block 0 is everything before the first time statement.
  function blocksOf(sc) {
    const head = sc.stmts.find(S => /^clip$/i.test(sc.atoms[S.atoms[0]].head));
    const last = sc.stmts[sc.stmts.length - 1];
    const tailAt = last && /^extras$/i.test(sc.atoms[last.atoms[0]].head) && sc.stmts.length > 1 ? leadStart(sc, last) : sc.text.length;
    const out = [{ f: 0, stmt: null, start: head ? Math.min(head.le + 1, sc.text.length) : 0, end: tailAt }];
    for (const S of sc.stmts) {
      if (S.atoms.length !== 1 || !sc.atoms[S.atoms[0]].time) continue;
      if (S.ls < out[out.length - 1].start) return null;                    // a time statement before clip()
      out[out.length - 1].end = leadStart(sc, S);
      out.push({ f: S.f, stmt: S, start: S.ls, end: tailAt });
    }
    for (let i = 1; i < out.length; i++) if (!(out[i].f > out[i - 1].f) || out[i].end < out[i].start) return null;      // time runs forward only
    if (out[0].end < out[0].start) return null;
    return out;
  }
  // Replaces the blocks of T that hold the frames `bad` by the blocks of N of the same span of frames; the other
  // edits of the patch are kept outside those blocks.
  function blockEdits(T, N, bad, kept) {
    const tb = blocksOf(T), nb = blocksOf(N);
    if (!tb || !nb || !bad.length) return null;
    const blockAt = f => { let k = 0; for (let i = 0; i < tb.length; i++) if (tb[i].f <= f) k = i; return k; };
    const hit = new Uint8Array(tb.length);
    for (const f of bad) hit[blockAt(f)] = 1;
    const regions = [], fixed = [];
    for (let k = 0; k < tb.length; k++) {
      if (!hit[k]) continue;
      let k2 = k;
      for (;;) {
        while (k2 + 1 < tb.length && hit[k2 + 1]) k2++;
        if (k2 + 1 >= tb.length || nb.some(x => x.stmt && x.f === tb[k2 + 1].f)) break;
        hit[++k2] = 1;                                                      // the next block has no counterpart: it goes too
      }
      const from = tb[k].f, to = k2 + 1 < tb.length ? tb[k2 + 1].f : Infinity;
      const take = nb.filter((x, i) => (i === 0 ? k === 0 : x.f >= from && x.f < to));
      const text = take.length ? N.text.slice(take[0].start, take[take.length - 1].end) : "";
      // the comment lines above the first replaced time statement stay; those above the next block too
      regions.push({ s: tb[k].start, e: tb[k2].end, text });
      if (k2 + 1 < tb.length) {
        const nx = nb.find(x => x.stmt && x.f === tb[k2 + 1].f), mineS = tb[k2 + 1].stmt;
        fixed.push({ s: mineS.s, e: mineS.e, text: N.text.slice(nx.stmt.s, nx.stmt.e) });
      }
      k = k2;
    }
    const inRegion = ed => regions.some(r => !(ed.e <= r.s || (ed.s >= r.e && !(ed.s === ed.e && ed.s === r.e))));
    const onFixed = ed => fixed.some(r => ed.s < r.e && ed.e > r.s);
    const edits = kept.filter(ed => !inRegion(ed) && !onFixed(ed)).concat(regions, fixed.filter(x => !regions.some(r => x.s >= r.s && x.e <= r.e)));
    edits.forEach((ed, i) => { ed.n = i; });
    edits.sort((a, b) => a.s - b.s || (a.s === a.e ? 0 : 1) - (b.s === b.e ? 0 : 1) || a.n - b.n);
    for (let i = 1; i < edits.length; i++) if (edits[i].s < edits[i - 1].e) return null;
    return { edits, blocks: regions.length };
  }

  // ================================================================== merge
  const cache = [];                                    // the last decompiled projects: { key, text, sc }
  function decompiled(project, relative, opts) {
    // own: compiled with the project itself as the base (the new script, whose compile result is returned); the
    // script of the old project is only scanned, so any entry of that project serves it
    const own = opts.copts.base === project;
    const key = (relative ? "r" : "a") + (opts.source || "") + (opts.decompile ? JSON.stringify(opts.decompile) : "") + core.canon(project) + (opts.rigs ? core.canon(opts.rigs) : "");
    let hit = cache.find(c => c.key === key && c.poses === opts.poses && (c.own || !own));
    if (hit) return hit;
    const text = core.decompile(project, { poses: opts.poses, rigs: opts.rigs, relative: !!relative, source: opts.source, ...(opts.decompile || {}) }).text;
    const r = core.compile(text, opts.copts);
    const sc = scan(text);
    hit = { key, own, poses: opts.poses, text, sc: sc && r.ok ? assignFrames(sc, r.blocks) : null, ok: r.ok && core.canon(r.project) === core.canon(project), compiled: r };
    cache.unshift(hit); cache.length = Math.min(cache.length, 4);
    return hit;
  }
  /**
   * A script for `project` that keeps the text `text` (see the top of this file).
   *   opts.relative      write new statements as push() / rotBy() ... (the Relative view)
   *   opts.oldRelative   the view the text was written in, when it is another (a switch of the view)
   *   opts.poses         the table of named positions (default MScriptPoses)
   *   opts.rigs          { A, B } measures of the rigs, as for MScript.compile()
   *   opts.base          the project whose wrestler settings a script without extras takes (default `project`)
   *   opts.source        a note for the first comment line, as for MScript.decompile()
   *   opts.decompile     more options for MScript.decompile() ({ poses: false }: no pose() in new statements)
   *   opts.maxLevel      "statement": return null rather than replace whole blocks or the whole script
   * Returns { text, level, verified, edits, compiled, hunks, conflicts }:
   *   level      "same" (the text already says the project), "statement", "block", "header" or "full"
   *   verified   the text compiles to the project (false only when the decompiled script itself does not)
   *   edits      [{ s, e, text }] on the offsets of `text` (null when the whole script is new): mapOffset() moves a caret
   *   compiled   MScript.compile() of the returned text
   */
  function merge(text, project, opts = {}) {
    const poses = opts.poses !== undefined ? opts.poses : defaultPoses();
    const copts = { ...(opts.compile || {}), poses, rigs: opts.rigs, base: opts.base !== undefined ? opts.base : project };
    const o = { ...opts, poses, copts };
    const target = core.canon(project);
    const check = t => { let r; try { r = core.compile(t, copts); } catch (err) { return null; } return r.ok && core.canon(r.project) === target ? r : null; };
    const fresh = () => decompiled(project, opts.relative, o);
    const full = (level = "full", note) => { const d = fresh(); return opts.maxLevel === "statement" ? null : { text: d.text, level, verified: d.ok, edits: null, compiled: d.compiled, hunks: 0, conflicts: 0, note }; };
    if (typeof text !== "string" || !text.trim()) return full("full", "no text");
    let rT;
    try { rT = core.compile(text, copts); } catch (err) { return full("full", "the text does not compile"); }
    if (!rT.ok) return full("full", "the text does not compile");
    const view = opts.oldRelative !== undefined ? !!opts.oldRelative : !!opts.relative;
    if (core.canon(rT.project) === target && view === !!opts.relative) return { text, level: "same", verified: true, edits: [], compiled: rT, hunks: 0, conflicts: 0 };
    const T = scan(text);
    if (!T) return full("full", "the text does not parse");
    assignFrames(T, rT.blocks);
    const base = opts.oldProject || rT.project;
    let dO, dN;
    try { dO = decompiled(base, view, o); dN = fresh(); } catch (err) { return full("full", "decompile failed: " + err.message); }
    if (!dO.sc || !dN.sc || !dN.ok) return full("full", "the decompiled script does not compile");
    const O = dO.sc, N = dN.sc;
    // ---- the patch
    let p;
    try { p = patch(T, O, N); } catch (err) { p = null; }
    const other = base.name !== project.name && p && p.changed > 0.5 * p.total;       // another clip: nothing of the text applies
    if (other) return full("full", "another clip");
    if (p && !p.clash) {
      const out = applyEdits(text, p.edits), r = check(out);
      if (r) return { text: out, level: "statement", verified: true, edits: p.edits, compiled: r, hunks: p.df.hunks.length, conflicts: p.conflicts };
      if (opts.maxLevel === "statement") return null;
      // ---- the blocks of the frames that differ
      let r1 = null;
      try { r1 = core.compile(out, copts); } catch (err) { r1 = null; }
      // first the frames in which the patched text differs from the project, then also the frames of the patch,
      // then also the frames of everything that changed
      const tries = [], seen = new Set();
      const tryFrames = set => { const l = [...set].sort((x, y) => x - y), k = l.join(","); if (l.length && !seen.has(k)) { seen.add(k); tries.push(l); } };
      const bad = new Set();
      if (r1 && r1.ok) { badFrames(r1.project, project).frames.forEach(f => bad.add(f)); tryFrames(bad); }
      for (const h of p.df.hunks) { for (const i of h.o) bad.add(O.stmts[O.atoms[i].st].f); for (const j of h.n) bad.add(N.stmts[N.atoms[j].st].f); }
      tryFrames(bad);
      badFrames(rT.project, project).frames.forEach(f => bad.add(f));
      tryFrames(bad);
      for (const frames of tries) {
        let be = null;
        try { be = blockEdits(T, N, frames, p.edits.map(ed => ({ ...ed }))); } catch (err) { be = null; }
        if (!be) continue;
        const out2 = applyEdits(text, be.edits), r2 = check(out2);
        if (r2) return { text: out2, level: "block", verified: true, edits: be.edits, compiled: r2, hunks: p.df.hunks.length, conflicts: p.conflicts, blocks: be.blocks };
      }
    }
    if (opts.maxLevel === "statement") return null;
    // ---- the whole script, with the comment lines the user wrote at the top
    const first = T.stmts[0], nFirst = N.stmts[0];
    if (first && nFirst && base.name === project.name) {
      const wrote = new Set((O.stmts[0] ? O.stmts[0].lead : []).map(c => c.text)), nLead = new Set(nFirst.lead.map(c => c.text));
      const mine = first.lead.filter(c => !wrote.has(c.text) && !nLead.has(c.text));
      if (mine.length) {
        const head = mine.map(c => text.slice(T.lineS(c.s), T.lineE(c.e))).join("\n") + "\n";
        const out = head + dN.text, r = check(out);
        if (r) return { text: out, level: "header", verified: true, edits: null, compiled: r, hunks: p ? p.df.hunks.length : 0, conflicts: p ? p.conflicts : 0 };
      }
    }
    return full("full", "nothing of the text could be kept");
  }

  return { merge, mapOffset, applyEdits, scan, patch, difference, locate, badFrames, lcs };
})();
if (typeof module === "object" && module && module.exports) module.exports = MScriptMerge;
