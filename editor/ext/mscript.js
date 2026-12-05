/* =====================================================================================
   Motion Editor 1.2: the Script panel (Motion Script, editor/ext/mscript-core.js)
   -------------------------------------------------------------------------------------
   A panel docked at the right edge of the viewport column (key S, or the Script button of
   the viewport bar) that shows the clip as a script and applies edits of the script to the
   timeline:

     - the text follows every change made elsewhere (edits, undo, redo, Quick Load, timing): the change is
       merged into the text (editor/ext/mscript-merge.js), so the user's comments, blank lines, the order and the
       layout of the statements stay and only the statements of the change are rewritten; the merged text is
       checked (it compiles to the project exactly) and whole time blocks, or the whole script, are rewritten
       when a narrower change does not pass;
     - typing recompiles after 300 ms; a script without errors is applied as one undo step "Script" per burst
       of typing; while the script has an error the project is left alone;
     - every state of the project keeps the text it had (in memory, by the canonical form of the project), so
       undo and redo, from the panel or from anywhere else, show the text exactly as it was;
     - Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z in the panel: first the typing that is not applied yet is taken back,
       then the edits of comments and layout of this state one by one, then the editor's history steps;
     - Absolute / Relative switches between to() and push() (rot / rotBy, ...);
     - the block at the playhead is highlighted; a click on a line number moves the playhead
       to that line's time;
     - completions, parameter hints and tooltips come from the schema of the language
       (MScript.SCHEMA); errors, warnings, kinematic findings and the problems of the editor's
       validation are marked on their lines (gutter dot, wavy underline, message on hover).

   The code editor is a textarea over a highlighted copy of the text (no external code).
   Core patches: none (editor-src/patches/24-mscript.mjs lists the files and internals).
   ===================================================================================== */
(() => {
  const core = MotionEditor.internals, X = EXT12;
  const app = core.T;
  const live = name => (...a) => core[name](...a);
  const commit = live("$e"), toast = live("at"), listen = live("Ue"), setFrame = live("Gt");
  const makeState = live("To"), solveState = live("Eo"), captureContact = live("cc"), quatRot = live("ct"), quatInv = live("Tn");
  const report = (what, err) => console.error(`Motion Editor 1.2 script: ${what}`, err);
  const M = () => window.MScript;
  const Mg = () => window.MScriptMerge;
  const UI_KEY = "motion-editor.script.ui.v1";
  const LH = 18, PAD = 6;                         // line height and padding of the code area, px

  const st = {
    open: false, width: 600, view: "absolute", text: "", stale: true, applying: false, lastCanon: null,
    compiled: null, markers: [], timer: 0, vtimer: 0, steps: 0, sigHidden: null, completion: null, hoverTimer: 0, frameBlock: null,
    lastApply: null, validated: null, plaus: [],
    syncText: null,                               // the text that says the project of lastCanon (null: nothing shown yet)
    burst: null,                                  // { sel } the selection before the first key of the typing that is not recorded yet
    redoTyping: null,                             // the unapplied typing that Ctrl+Z took back
    nav: null,                                    // "undo" / "redo" while the panel itself steps through the editor's history
    merged: null, syncCost: 0, syncTimer: 0,        // what the last merge did; ms of the last sync; a sync is queued
  };
  try { Object.assign(st, (({ open, width, view }) => ({ open: !!open, width: +width || 600, view: view === "relative" ? "relative" : "absolute" }))(JSON.parse(localStorage.getItem(UI_KEY) || "{}"))); } catch {}
  const saveUi = () => { try { localStorage.setItem(UI_KEY, JSON.stringify({ open: st.open, width: st.width, view: st.view })); } catch {} };

  // ---- dom ---------------------------------------------------------------------------------
  let dock, ta, hl, hlCode, layer, gutter, gutterIn, status, problems, viewBtns, pop, sig, tip, btn, charW = 7.2;
  const h = (tag, attrs = {}, ...kids) => {
    const [name, ...cls] = tag.split(".");
    const n = document.createElement(name);
    if (cls.length) n.className = cls.join(" ");
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k === "style") n.style.cssText = v;
      else n.setAttribute(k, v);
    }
    for (const k of kids) if (k != null) n.append(k);
    return n;
  };
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  function css() {
    const s = document.createElement("style");
    s.textContent = `
.ms-dock { position: absolute; top: 0; right: 0; bottom: 0; display: none; flex-direction: column; background: var(--panel, #161a20);
  border-left: 1px solid var(--line, #2a3038); z-index: 6; min-width: 0; }
body.ms-open .ms-dock { display: flex; }
.ms-resize { position: absolute; left: -3px; top: 0; bottom: 0; width: 6px; cursor: col-resize; z-index: 2; }
.ms-head { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-bottom: 1px solid var(--line, #2a3038); flex: none; }
.ms-head b { font-size: 13px; }
.ms-seg { display: inline-flex; border: 1px solid var(--line2, #39414c); border-radius: 6px; overflow: hidden; }
.ms-seg button { background: transparent; border: 0; padding: 2px 9px; font-size: 12px; cursor: pointer; color: inherit; }
.ms-seg button.on { background: #2b6cb0; color: #fff; }
.ms-status { flex: 1 1 auto; font-size: 11.5px; color: #aab4c0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: right; }
.ms-status .e { color: #f87171; } .ms-status .w { color: #fbbf24; } .ms-status .k { color: #fb923c; } .ms-status .p { color: #e879f9; } .ms-status .ok { color: #4ade80; }
.ms-x { background: transparent; border: 0; color: inherit; cursor: pointer; font-size: 16px; line-height: 1; padding: 0 4px; }
.ms-body { position: relative; flex: 1 1 auto; min-height: 0; display: flex; overflow: hidden; background: #0f1216; }
.ms-gutter { position: relative; flex: none; width: 50px; overflow: hidden; background: #12161b; border-right: 1px solid #222831; cursor: pointer; }
.ms-gutter-in { position: absolute; left: 0; right: 0; top: 0; }
.ms-ln { height: ${LH}px; line-height: ${LH}px; font: 11px/${LH}px ui-monospace, Consolas, "Cascadia Mono", monospace; color: #5b6673; text-align: right; padding-right: 6px; position: relative; }
.ms-ln.cur { color: #c9d1db; } .ms-ln.blk { color: #9ecbff; }
.ms-ln i { position: absolute; left: 4px; top: 5px; width: 8px; height: 8px; border-radius: 50%; }
.ms-ln i.error { background: #ef4444; } .ms-ln i.warning { background: #f59e0b; } .ms-ln i.kinematic { background: #fb923c; } .ms-ln i.problem { background: #d946ef; }
.ms-area { position: relative; flex: 1 1 auto; min-width: 0; overflow: hidden; }
.ms-hl, .ms-ta { margin: 0; border: 0; padding: ${PAD}px 10px ${PAD + 40}px; font: 12px/${LH}px ui-monospace, Consolas, "Cascadia Mono", monospace; letter-spacing: 0;
  white-space: pre; tab-size: 2; word-wrap: normal; overflow-wrap: normal; box-sizing: border-box; }
.ms-hl { position: absolute; left: 0; top: 0; min-width: 100%; color: #cdd6e0; pointer-events: none; will-change: transform; }
.ms-layer { position: absolute; left: 0; top: 0; pointer-events: none; will-change: transform; }
.ms-band { position: absolute; left: 0; right: -4000px; background: rgba(56, 132, 255, .13); border-left: 2px solid #3b82f6; }
.ms-sq { position: absolute; height: 4px; background-repeat: repeat-x; background-size: 6px 4px; }
.ms-sq.error { background-image: linear-gradient(135deg, transparent 45%, #ef4444 45%, #ef4444 60%, transparent 60%), linear-gradient(45deg, transparent 45%, #ef4444 45%, #ef4444 60%, transparent 60%); }
.ms-sq.warning { background-image: linear-gradient(135deg, transparent 45%, #f59e0b 45%, #f59e0b 60%, transparent 60%), linear-gradient(45deg, transparent 45%, #f59e0b 45%, #f59e0b 60%, transparent 60%); }
.ms-sq.kinematic { background-image: linear-gradient(135deg, transparent 45%, #fb923c 45%, #fb923c 60%, transparent 60%), linear-gradient(45deg, transparent 45%, #fb923c 45%, #fb923c 60%, transparent 60%); }
.ms-sq.problem { background-image: linear-gradient(135deg, transparent 45%, #d946ef 45%, #d946ef 60%, transparent 60%), linear-gradient(45deg, transparent 45%, #d946ef 45%, #d946ef 60%, transparent 60%); }
.ms-ta { position: absolute; inset: 0; width: 100%; height: 100%; resize: none; outline: none; background: transparent; color: transparent; caret-color: #f8fafc;
  overflow: auto; user-select: text; -webkit-user-select: text; }
.ms-ta::selection { background: rgba(120, 160, 255, .35); color: transparent; }
.ms-hl .comment { color: #6b7785; font-style: italic; } .ms-hl .number { color: #f5a97f; } .ms-hl .string { color: #a6da95; }
.ms-hl .wrestler { color: #8aadf4; font-weight: 600; } .ms-hl .function { color: #c6a0f6; } .ms-hl .method { color: #7dc4e4; }
.ms-hl .effector { color: #eed49f; } .ms-hl .constant { color: #f5bde6; } .ms-hl .option { color: #91d7e3; } .ms-hl .keyword { color: #ed8796; }
.ms-problems { flex: none; max-height: 132px; overflow: auto; border-top: 1px solid var(--line, #2a3038); font-size: 11.5px; }
.ms-problems:empty { display: none; }
.ms-pr { padding: 2px 8px; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-pr:hover { background: #1d2430; }
.ms-pr b { display: inline-block; min-width: 46px; color: #9aa5b1; font-weight: 500; }
.ms-pr .error { color: #f87171; } .ms-pr .warning { color: #fbbf24; } .ms-pr .kinematic { color: #fb923c; } .ms-pr .problem { color: #e879f9; }
.ms-pop, .ms-sig, .ms-tip { position: fixed; z-index: 10000; background: #1b2028; border: 1px solid #3a4452; border-radius: 6px; box-shadow: 0 10px 28px rgba(0,0,0,.5);
  color: #dfe5ec; font: 12px/1.45 Inter, system-ui, sans-serif; display: none; }
.ms-pop { max-height: 260px; min-width: 300px; max-width: 560px; overflow: auto; padding: 3px 0; }
.ms-it { display: flex; gap: 8px; align-items: baseline; padding: 2px 10px; cursor: pointer; white-space: nowrap; }
.ms-it.on { background: #2b6cb0; }
.ms-it .lbl { font-family: ui-monospace, Consolas, monospace; } .ms-it .k { font-size: 10px; color: #8b97a5; width: 52px; flex: none; text-transform: uppercase; }
.ms-it .d { color: #9aa5b1; overflow: hidden; text-overflow: ellipsis; font-size: 11px; }
.ms-it.on .d, .ms-it.on .k { color: #e6eefb; }
.ms-pop .doc { border-top: 1px solid #3a4452; padding: 4px 10px 3px; color: #b8c2cd; white-space: normal; font-size: 11.5px; }
.ms-sig { padding: 5px 10px; max-width: 620px; }
.ms-sig code, .ms-tip code { font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; }
.ms-sig .p-on { font-weight: 700; color: #fff; text-decoration: underline; }
.ms-sig .sd, .ms-tip .sd { color: #b8c2cd; margin-top: 2px; }
.ms-tip { padding: 6px 10px; max-width: 520px; }
.ms-tip .t { font-family: ui-monospace, Consolas, monospace; color: #9ecbff; } .ms-tip .ex { color: #a6da95; font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; margin-top: 3px; }
.ms-tip .m-error { color: #f87171; } .ms-tip .m-warning { color: #fbbf24; } .ms-tip .m-kinematic { color: #fb923c; } .ms-tip .m-problem { color: #e879f9; }
.ms-btn.on { background: #2b6cb0 !important; color: #fff !important; }
`;
    document.head.append(s);
  }

  function build() {
    const center = document.querySelector("section.center");
    if (!center) return false;
    css();
    status = h("span.ms-status");
    viewBtns = { absolute: h("button", { title: "Absolute values: to(), rot(), swivel() ..." }, "Absolute"), relative: h("button", { title: "Changes from the previous key: push(), rotBy(), swivelBy() ..." }, "Relative") };
    for (const [k, b] of Object.entries(viewBtns)) b.addEventListener("click", () => setView(k));
    const close = h("button.ms-x", { title: "Close the Script panel (S)" }, "×");
    close.addEventListener("click", () => toggle(false));
    const resize = h("div.ms-resize", { title: "Drag to resize" });
    resize.addEventListener("pointerdown", startResize);
    gutterIn = h("div.ms-gutter-in");
    gutter = h("div.ms-gutter", { title: "Click a line number to move the playhead to that line's time" }, gutterIn);
    gutter.addEventListener("click", onGutterClick);
    hlCode = h("code");
    hl = h("pre.ms-hl", {}, hlCode);
    layer = h("div.ms-layer");
    ta = h("textarea.ms-ta", { spellcheck: "false", autocomplete: "off", autocapitalize: "off", wrap: "off", "aria-label": "Motion Script" });
    const area = h("div.ms-area", {}, hl, layer, ta);
    problems = h("div.ms-problems");
    dock = h("div.ms-dock", { "data-own-keys": "" }, resize,
      h("div.ms-head", {}, h("b", {}, "Script"), h("span.ms-seg", {}, viewBtns.absolute, viewBtns.relative), status, close),
      h("div.ms-body", {}, gutter, area), problems);
    center.append(dock);
    pop = h("div.ms-pop", { "data-own-keys": "" }); sig = h("div.ms-sig"); tip = h("div.ms-tip");
    document.body.append(pop, sig, tip);
    // the char width of the code font
    const probe = h("span", { style: "position:absolute;visibility:hidden;white-space:pre;font:12px/18px ui-monospace, Consolas, 'Cascadia Mono', monospace" }, "x".repeat(200));
    document.body.append(probe); charW = probe.getBoundingClientRect().width / 200 || 7.2; probe.remove();
    ta.addEventListener("input", onInput);
    // the browser's own undo of the field (its menu) is the panel's undo; any other change starts a burst of typing
    ta.addEventListener("beforeinput", e => {
      if (e.inputType === "historyUndo") { e.preventDefault(); undoKey(); }
      else if (e.inputType === "historyRedo") { e.preventDefault(); redoKey(); }
      else beginBurst();
    });
    ta.addEventListener("keydown", onKey);
    ta.addEventListener("scroll", () => { syncScroll(); tip.style.display = "none"; });
    ta.addEventListener("click", () => { closePop(); updateSig(); markCaret(); });
    ta.addEventListener("keyup", e => { if (!/^(Shift|Control|Alt|Meta)$/.test(e.key)) { markCaret(); if (!["ArrowUp", "ArrowDown", "Escape", "Tab", "Enter"].includes(e.key) || !pop.style.display || pop.style.display === "none") updateSig(); } });
    ta.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== ta) { closePop(); sig.style.display = "none"; } }, 150));
    ta.addEventListener("mousemove", onHover);
    ta.addEventListener("mouseleave", () => { clearTimeout(st.hoverTimer); tip.style.display = "none"; });
    // the toggle button in the viewport bar
    const bar = document.querySelector(".vp-bar");
    if (bar) {
      btn = h("button.btn.ms-btn", { title: "Script panel (S)" }, "Script");
      btn.addEventListener("click", () => toggle());
      bar.append(btn);
    }
    return true;
  }

  // ---- open, close, resize -----------------------------------------------------------------------
  function layout(resize = true) {
    const vp = document.querySelector("section.center .viewport");
    const w = Math.round(Math.max(360, Math.min(st.width, (document.querySelector("section.center") || { clientWidth: 1200 }).clientWidth - 260)));
    if (dock) dock.style.width = w + "px";
    if (vp) vp.style.right = st.open ? w + "px" : "";
    document.body.classList.toggle("ms-open", st.open);
    if (btn) btn.classList.toggle("on", st.open);
    if (resize) window.dispatchEvent(new Event("resize"));
  }
  function toggle(open = !st.open) {
    if (!dock) return st.open;
    st.open = !!open;
    saveUi();
    layout();
    if (st.open) { if (st.stale || st.syncText === null) sync(); setTimeout(() => ta.focus(), 0); updateBand(); }
    else { closePop(); sig.style.display = "none"; tip.style.display = "none"; }
    return st.open;
  }
  function startResize(e) {
    e.preventDefault();
    const x0 = e.clientX, w0 = st.width;
    const move = ev => { st.width = Math.max(360, Math.min(1100, w0 + (x0 - ev.clientX))); layout(); };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); saveUi(); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  }

  // ---- text, highlight, markers ------------------------------------------------------------------------
  function paint() {
    const text = ta.value, toks = M().highlight(text);
    let out = "", at = 0;
    for (const t of toks) { if (t.s > at) out += esc(text.slice(at, t.s)); out += `<span class="${t.cls}">${esc(text.slice(t.s, t.e))}</span>`; at = t.e; }
    out += esc(text.slice(at)) + "\n";
    hlCode.innerHTML = out;
    const lines = text.split("\n").length;
    if (gutterIn.childElementCount !== lines) {
      const frag = document.createDocumentFragment();
      for (let i = 1; i <= lines; i++) { const d = document.createElement("div"); d.className = "ms-ln"; d.textContent = i; frag.append(d); }
      gutterIn.replaceChildren(frag);
      gutterIn.style.paddingTop = PAD + "px";
    }
    paintMarkers();
    syncScroll();
  }
  function lineCol(text, off) { let line = 1, last = -1; for (let i = 0; i < off; i++) if (text.charCodeAt(i) === 10) { line++; last = i; } return { line, col: off - last }; }
  function offsetOf(text, line, col) { let l = 1, i = 0; while (l < line && i < text.length) { if (text.charCodeAt(i) === 10) l++; i++; } return Math.min(text.length, i + Math.max(0, col - 1)); }
  function paintMarkers() {
    layer.replaceChildren();
    for (const d of gutterIn.children) { const i = d.querySelector("i"); if (i) i.remove(); }
    const lines = ta.value.split("\n");
    const rank = { error: 4, problem: 3, kinematic: 2, warning: 1 };
    const dot = new Map();
    for (const m of st.markers) {
      if (!m.line) continue;
      const k = rank[m.kind] || 1;
      if (!dot.has(m.line) || rank[dot.get(m.line).kind] < k) dot.set(m.line, m);
      const endLine = m.endLine && m.endLine >= m.line ? m.endLine : m.line;
      for (let L = m.line; L <= Math.min(endLine, m.line + 30); L++) {
        const text = lines[L - 1] || "";
        const c0 = L === m.line ? (m.col || 1) - 1 : text.search(/\S|$/);
        const c1 = L === endLine && m.endCol ? m.endCol - 1 : text.length;
        const w = Math.max(1, c1 - c0);
        const sq = document.createElement("div");
        sq.className = "ms-sq " + m.kind;
        sq.style.cssText = `top:${PAD + L * LH - 4}px;left:${10 + c0 * charW}px;width:${Math.max(6, w * charW)}px`;
        layer.append(sq);
      }
    }
    for (const [L, m] of dot) { const d = gutterIn.children[L - 1]; if (d) { const i = document.createElement("i"); i.className = m.kind; d.append(i); } }
    if (st.frameBlock) {
      const b = st.frameBlock, band = document.createElement("div");
      band.className = "ms-band";
      band.style.cssText = `top:${PAD + (b.line - 1) * LH}px;height:${(b.endLine - b.line + 1) * LH}px`;
      layer.prepend(band);
    }
    for (const d of gutterIn.children) d.classList.remove("blk");
    if (st.frameBlock) for (let L = st.frameBlock.line; L <= st.frameBlock.endLine; L++) if (gutterIn.children[L - 1]) gutterIn.children[L - 1].classList.add("blk");
    // status and the list
    const n = k => st.markers.filter(m => m.kind === k).length;
    const parts = [];
    if (n("error")) parts.push(`<span class="e">${n("error")} error${n("error") === 1 ? "" : "s"}</span>`);
    if (n("warning")) parts.push(`<span class="w">${n("warning")} warning${n("warning") === 1 ? "" : "s"}</span>`);
    if (n("kinematic")) parts.push(`<span class="k">${n("kinematic")} kinematic</span>`);
    if (n("problem")) parts.push(`<span class="p">${n("problem")} validation</span>`);
    if (!parts.length) parts.push(`<span class="ok">${st.lastApply ? "applied" : "in sync"}</span>`);
    if (st.merged && (st.merged.level === "block" || st.merged.level === "header")) parts.push(`<span class="w" title="The last change made elsewhere could not be merged into single statements: ${st.merged.level === "block" ? "the time blocks of its frames were" : "the script was"} written anew. Ctrl+Z gives the text before back.">${st.merged.level === "block" ? "blocks rewritten" : "script rewritten"}</span>`);
    status.innerHTML = parts.join(" · ") + (st.lastApply ? ` · <span title="Undo steps made by the script">${st.steps} step${st.steps === 1 ? "" : "s"}</span>` : "");
    status.dataset.errors = n("error"); status.dataset.warnings = n("warning"); status.dataset.kinematic = n("kinematic"); status.dataset.problems = n("problem");
    problems.replaceChildren(...st.markers.slice(0, 200).map(m => {
      const r = h("div.ms-pr", {}, h("b", {}, `L${m.line}`), h("span." + m.kind, {}, m.kind === "problem" ? "validation" : m.kind), " ", m.msg);
      r.addEventListener("click", () => goLine(m.line, m.col));
      return r;
    }));
  }
  function syncScroll() {
    const x = ta.scrollLeft, y = ta.scrollTop;
    hl.style.transform = `translate(${-x}px, ${-y}px)`;
    layer.style.transform = `translate(${-x}px, ${-y}px)`;
    gutterIn.style.transform = `translateY(${-y}px)`;
  }
  function markCaret() {
    const { line } = lineCol(ta.value, ta.selectionStart);
    for (const d of gutterIn.querySelectorAll(".cur")) d.classList.remove("cur");
    if (gutterIn.children[line - 1]) gutterIn.children[line - 1].classList.add("cur");
  }
  function goLine(line, col = 1) {
    const off = offsetOf(ta.value, line, col);
    ta.focus(); ta.setSelectionRange(off, off);
    const top = (line - 1) * LH;
    if (top < ta.scrollTop || top > ta.scrollTop + ta.clientHeight - 3 * LH) ta.scrollTop = Math.max(0, top - ta.clientHeight / 3);
    markCaret(); syncScroll();
  }

  // ---- the project and the script ------------------------------------------------------------------
  function rigsNow() {
    const out = {};
    try {
      const api = window.__editor.api;
      app.project.chars.forEach((c, ci) => {
        const r = api.rigInfo(ci);
        if (!r || !r.rest) return;
        const up = r.rest.upperarm_l, th = r.rest.thigh_l;
        out[c.id] = { restPelvis: r.restPelvis, arm: r.arm[0] + r.arm[1], leg: r.leg[0] + r.leg[1], ankle: r.ankleH || 14, ...(up ? { shoulder: up } : {}), ...(th ? { hip: th } : {}) };
      });
    } catch (err) { report("the rigs could not be read", err); }
    return out;
  }
  const canonNow = () => M().canon(app.project);

  // ---- the text of every state of the project ------------------------------------------------------
  // texts: canonical form of a project -> { list, at }. list holds the versions of the text that said this
  // project, oldest first ({ text, view, before, after }: the selection before and after the typing that
  // made the version); at is the one shown. A new history step starts a new list; an edit of comments
  // or layout adds a version to the list of the state. In memory only (a reload starts from the clip): the
  // last TEXTS_MAX states, VERSIONS_MAX versions of each, TEXTS_CHARS characters in all. The key is a hash of
  // the canonical form, so a stored text is compiled and compared with the project before it is shown.
  const texts = new Map();
  const TEXTS_MAX = 240, VERSIONS_MAX = 60, TEXTS_CHARS = 16e6;
  function keyOf(canon) {
    let a = 2166136261, b = 5381;
    for (let i = 0; i < canon.length; i++) { const ch = canon.charCodeAt(i); a = Math.imul(a ^ ch, 16777619); b = (Math.imul(b, 33) + ch) | 0; }
    return (a >>> 0).toString(36) + "." + (b >>> 0).toString(36) + "." + canon.length;
  }
  const peek = canon => (typeof canon === "string" ? texts.get(keyOf(canon)) : null) || null;
  function textsOf(canon, make) {
    const key = keyOf(canon);
    let e = texts.get(key);
    if (e) { texts.delete(key); texts.set(key, e); }                          // most recently used last
    else if (make) {
      e = { list: [], at: -1 }; texts.set(key, e);
      let chars = 0;
      for (const x of texts.values()) for (const v of x.list) chars += v.text.length;
      while (texts.size > 1 && (texts.size > TEXTS_MAX || chars > TEXTS_CHARS)) {
        const [k, x] = texts.entries().next().value;
        for (const v of x.list) chars -= v.text.length;
        texts.delete(k);
      }
    }
    return e || null;
  }
  const selNow = () => [ta.selectionStart, ta.selectionEnd];
  const isDirty = () => st.syncText !== null && ta.value !== st.syncText;       // typing that is not applied
  const beginBurst = () => { if (!st.burst) st.burst = { sel: selNow() }; };
  const mergeOpts = () => ({ relative: st.view === "relative", rigs: rigsNow(), base: app.project });
  function decompileNow() {
    try { return M().decompile(app.project, { relative: st.view === "relative", rigs: rigsNow() }).text; }
    catch (err) { report("the clip could not be decompiled", err); return `// The clip could not be decompiled: ${err.message}\n`; }
  }
  // The span in which two texts differ: [start, end in a, end in b].
  function changeOf(a, b) {
    const n = Math.min(a.length, b.length);
    let p = 0, q = 0;
    while (p < n && a.charCodeAt(p) === b.charCodeAt(p)) p++;
    while (q < n - p && a.charCodeAt(a.length - 1 - q) === b.charCodeAt(b.length - 1 - q)) q++;
    return [p, a.length - q, b.length - q];
  }
  function revealCaret() {
    const top = (lineCol(ta.value, ta.selectionStart).line - 1) * LH;
    if (top < ta.scrollTop || top > ta.scrollTop + ta.clientHeight - 3 * LH) ta.scrollTop = Math.max(0, top - ta.clientHeight / 3);
  }
  /**
   * Puts a text into the panel and keeps the scroll position. The caret: `sel` when given; else it follows the
   * text through the edits of a merge; else it stays before or after the span that differs (`near`), or on its
   * line (a text that is new as a whole). reveal scrolls the caret into view.
   */
  function show(text, { sel = null, edits = null, near = false, reveal = false } = {}) {
    const old = ta.value, top = ta.scrollTop, left = ta.scrollLeft, cur = selNow();
    let a, b;
    if (sel) [a, b] = sel;
    else if (edits) [a, b] = cur.map(o => Mg().mapOffset(edits, o));
    else if (near) { const [p, ea, eb] = changeOf(old, text); [a, b] = cur.map(o => (o <= p ? o : o >= ea ? o + eb - ea : p)); }
    else { const c = lineCol(old, cur[0]); a = b = offsetOf(text, c.line, c.col); }
    ta.value = text; st.text = text;
    ta.setSelectionRange(Math.max(0, Math.min(a, text.length)), Math.max(0, Math.min(b, text.length)));
    ta.scrollTop = top; ta.scrollLeft = left;
    if (reveal) revealCaret();
  }
  // After show(): the markers, the highlight, the band of the playhead, the buttons of the view.
  function refresh(compiled) {
    st.markers = [];
    analyse(false, compiled);
    paint(); markCaret(); updateBand();
    for (const b of Object.values(viewBtns)) b.classList.remove("on");
    viewBtns[st.view].classList.add("on");
  }
  // The typing that is not applied (text against the applied text `base`), put into the merged text when the
  // merge did not touch its place. Returns { text, map } with map(offset of the typed text) or null.
  function carryTyping(base, typed, edits, merged) {
    const [s, e, eTyped] = changeOf(base, typed), ins = typed.slice(s, eTyped);
    if (edits.some(ed => ed.s <= e && ed.e >= s)) return null;
    const ms = Mg().mapOffset(edits, s), me = Mg().mapOffset(edits, e);
    return { text: merged.slice(0, ms) + ins + merged.slice(me), map: o => (o <= s ? Mg().mapOffset(edits, o) : o <= eTyped ? ms + (o - s) : ms + ins.length + (Mg().mapOffset(edits, o - eTyped + e) - me)) };
  }
  /**
   * Brings the text in line with the project after a change made elsewhere (keys, undo and redo, Quick Load,
   * timing, the view): the text this state of the project had when there is one, else the text of now with the
   * change merged into it (comments and layout stay; MScriptMerge.merge), else the decompiled clip. Typing that
   * is not applied yet stays when the change did not touch its place and the text was merged.
   *   force   merge again although the project is the one of the text (the rigs changed)
   *   fresh   write the script anew from the clip (drops the comments and the layout)
   *   view    the view the text is in, when it is another than st.view (a switch of the view)
   */
  function sync({ force = false, fresh = false, view = null } = {}) {
    if (!dock) return;
    const t0 = performance.now(), nav = st.nav, c = canonNow(), first = st.syncText === null;
    st.nav = null; st.stale = false;
    if (!force && !fresh && !view && !first && c === st.lastCanon) return;
    closePop(); clearTimeout(st.timer); st.timer = 0;
    const typed = isDirty() ? { text: ta.value, base: st.syncText, sel: selNow() } : null;
    const was = st.lastCanon === c ? textsOf(c) : null;                        // a version of this state is replaced, not a new state
    let entry = force || fresh || view ? null : textsOf(c), text, opts = {}, compiled, merged = null, stored = null;
    if (entry && entry.at >= 0) {
      // the text this state had (a redo from the panel: its first version); it must still compile to the project
      const at = nav === "redo" ? 0 : entry.list.length - 1;
      try { const rc = M().compile(entry.list[at].text, { base: app.project, rigs: rigsNow() }); if (rc.ok && M().canon(rc.project) === c) stored = { at, rc }; }
      catch (err) { report("a stored text could not be compiled", err); }
    }
    if (stored) {
      const le = peek(st.lastCanon), left = le && le.at >= 0 ? le.list[le.at] : null;         // the version that is left
      entry.at = stored.at; compiled = stored.rc;
      const v = entry.list[entry.at];
      text = v.text;
      if (v.view !== st.view) { st.view = v.view; saveUi(); }
      const [p, , eb] = changeOf(st.syncText || "", text);
      if (nav === "undo") opts = { sel: (left && left.before) || [p, p], reveal: true };
      else if (nav === "redo") opts = { sel: v.after || [eb, eb], reveal: true };
      else opts = { near: true };
    } else {
      let r = null;
      if (!first && !fresh && Mg()) {
        try { r = Mg().merge(st.syncText, app.project, { ...mergeOpts(), ...(view ? { oldRelative: view === "relative" } : {}) }); }
        catch (err) { report("the change could not be merged into the script", err); }
      }
      text = r ? r.text : decompileNow();
      if (r) { compiled = r.compiled; merged = { level: r.level, hunks: r.hunks, conflicts: r.conflicts, verified: r.verified }; if (r.edits) opts = { edits: r.edits }; }
      const ver = { text, view: st.view, before: view || fresh ? selNow() : null, after: null };
      if (r && r.level === "same" && was && was.at >= 0) entry = was;                                              // the text says the project already
      else if (was && was.at >= 0 && (view || fresh)) { was.list.length = was.at + 1; was.list.push(ver); was.at = was.list.length - 1; }      // Ctrl+Z gives the text before back
      else { entry = textsOf(c, true); entry.list = [ver]; entry.at = 0; }
      if (nav && r && r.edits && r.edits.length) { const o = Mg().mapOffset(r.edits, r.edits[0].s) + (nav === "redo" ? r.edits[0].text.length : 0); opts = { sel: [o, o], reveal: true }; }
      // typing that is not applied is carried into the merged text
      if (typed && r && r.edits) {
        const k = carryTyping(typed.base, typed.text, r.edits, text);
        if (k) {
          st.syncText = text; st.lastCanon = c; st.merged = merged; st.redoTyping = null;
          if (st.burst) st.burst = { sel: st.burst.sel.map(o => Mg().mapOffset(r.edits, o)) };
          show(k.text, { sel: typed.sel.map(k.map) });
          refresh();
          st.timer = setTimeout(settle, 300);
          st.syncCost = performance.now() - t0;
          return;
        }
      }
    }
    st.syncText = text; st.lastCanon = c; st.merged = merged; st.burst = null; st.redoTyping = null;
    show(text, opts);
    refresh(compiled);
    st.syncCost = performance.now() - t0;
  }
  // A change of the project. One operation of the editor can announce several changes in a row (Quick Load: the
  // clip, its contacts, the commit): the text follows once, when the operation has returned. The panel's own
  // undo and redo follow at once (they place the caret).
  function projectChanged() {
    if (st.nav) { sync(); return; }
    if (st.syncTimer) return;
    st.syncTimer = 1;
    queueMicrotask(() => { st.syncTimer = 0; if (st.applying) return; if (st.open) sync(); else st.stale = true; });
  }
  // After a burst of typing (300 ms after the last key, Ctrl+Enter): compile, apply, and record the text as a version
  // of the state it says.
  function settle() {
    clearTimeout(st.timer); st.timer = 0;
    const was = st.lastCanon;
    let r = analyse(true);
    if (r.ok && r.applied && Mg() && r.said !== st.lastCanon) {
      // the editor added what the script does not say (the solved offsets of a new grip): the text follows
      let m = null;
      try { m = Mg().merge(ta.value, app.project, { ...mergeOpts(), maxLevel: "statement" }); } catch (err) { report("the applied script could not be completed", err); }
      if (m && m.level === "statement" && m.text !== ta.value) { show(m.text, { edits: m.edits }); st.markers = []; r = { ...analyse(false, m.compiled), applied: true }; paint(); markCaret(); }
    }
    if (r.ok && !r.refused) record(was);
    paintMarkers(); updateBand();
    return r;
  }
  function record(was) {
    const text = ta.value, c = st.lastCanon, before = st.burst ? st.burst.sel : null;
    st.burst = null; st.redoTyping = null; st.merged = null;
    if (st.syncText === null) st.syncText = text;
    if (text === st.syncText && c === was) return;
    const ver = { text, view: st.view, before, after: selNow() };
    if (c === was) {                                      // comments or layout: a version of the same state
      const e = textsOf(c, true);
      if (e.at < 0) { e.list = [{ text: st.syncText, view: st.view, before: null, after: null }]; e.at = 0; }
      e.list.length = e.at + 1; e.list.push(ver);
      if (e.list.length > VERSIONS_MAX) e.list.shift();
      e.at = e.list.length - 1;
    } else {                                              // a new history step: what could be redone from the old state is gone
      const old = peek(was);
      if (old && old.at >= 0) old.list.length = old.at + 1;
      const e = textsOf(c, true);
      e.list = [ver]; e.at = 0;
    }
    st.syncText = text;
  }
  // Shows another version of the text of this state (comments, layout, the view): the project stays as it is.
  function showVersion(v, sel) {
    if (v.view !== st.view) { st.view = v.view; saveUi(); }
    st.syncText = v.text; st.burst = null; st.merged = null;
    show(v.text, { sel, reveal: true });
    refresh();
  }
  /**
   * Ctrl+Z in the panel. Typing that is not applied yet (a script with an error, or the 300 ms before the compile) is
   * taken back first, to the applied text; then the edits of comments and layout of this state, one by one; then the
   * editor's history steps (api.undo()), each with the text it had.
   */
  function undoKey() {
    if (!dock || st.syncText === null) return false;
    clearTimeout(st.timer); closePop(); sig.style.display = "none";
    if (isDirty()) {
      const [p] = changeOf(ta.value, st.syncText), sel = st.burst ? st.burst.sel : [p, p];
      st.redoTyping = { text: ta.value, sel: selNow(), base: st.syncText, canon: st.lastCanon, burst: st.burst };
      showVersion({ text: st.syncText, view: st.view }, sel);
      return true;
    }
    const e = peek(st.lastCanon);
    if (e && e.at > 0) {
      const left = e.list[e.at], v = e.list[--e.at], [p] = changeOf(left.text, v.text);
      showVersion(v, left.before || [p, p]);
      return true;
    }
    st.nav = "undo";
    try { return !!window.__editor.api.undo(); } catch (err) { report("undo failed", err); return false; } finally { st.nav = null; }
  }
  // Ctrl+Y / Ctrl+Shift+Z in the panel: the mirror of undoKey().
  function redoKey() {
    if (!dock || st.syncText === null) return false;
    clearTimeout(st.timer); closePop(); sig.style.display = "none";
    if (isDirty()) { st.timer = setTimeout(settle, 300); return false; }      // new typing: nothing to redo before it is applied
    const rt = st.redoTyping;
    if (rt && rt.base === st.syncText && rt.canon === st.lastCanon) {
      st.redoTyping = null; st.burst = rt.burst;
      show(rt.text, { sel: rt.sel, reveal: true });
      paint(); markCaret();
      st.timer = setTimeout(settle, 300);
      return true;
    }
    const e = peek(st.lastCanon);
    if (e && e.at < e.list.length - 1) {
      const left = e.list[e.at], v = e.list[++e.at], eb = changeOf(left.text, v.text)[2];
      showVersion(v, v.after || [eb, eb]);
      return true;
    }
    st.nav = "redo";
    try { return !!window.__editor.api.redo(); } catch (err) { report("redo failed", err); return false; } finally { st.nav = null; }
  }
  // Compiles the text; applies it when it has no errors and differs from the project.
  function analyse(apply, compiled) {
    let r = compiled || null;
    if (!r) {
      try { r = M().compile(ta.value, { base: app.project, rigs: rigsNow() }); }
      catch (err) { report("the script could not be compiled", err); r = { ok: false, errors: [{ line: 1, col: 1, msg: "Internal error: " + err.message }], warnings: [] }; }
    }
    st.compiled = r;
    const marks = r.errors.map(e => ({ ...e, kind: "error" })).concat(r.warnings.map(w => ({ ...w, kind: w.kind === "kinematic" ? "kinematic" : "warning" })));
    if (!r.ok) { st.markers = marks; return r; }
    let changed = false, refused = false;
    if (apply) {
      // (said: what the text says, taken before the apply: the project then shares the objects of r.project, and the
      // editor completes them, with the solved offsets of a new grip for example)
      const q = r.project, said = M().canon(q);
      r.said = said;
      if (said !== st.lastCanon) { changed = applyProject(q, r.fresh || []); refused = !changed; }
    }
    try { st.plaus = M().plausibility(app.project, r.map, { rigs: rigsNow() }).map(x => ({ ...(x.src || { line: 0 }), msg: x.msg, kind: "kinematic" })); } catch (err) { st.plaus = []; report("the plausibility check failed", err); }
    st.markers = marks.concat(st.plaus).concat(st.validated && st.validated.canon === st.lastCanon ? st.validated.marks : []);
    scheduleValidate(changed ? 60 : 250);
    r.applied = changed; r.refused = refused;
    return r;
  }
  function applyProject(q, fresh) {
    const p = app.project;
    if (q.chars.length !== p.chars.length || q.chars.some((c, i) => c.id !== p.chars[i].id)) {
      st.markers.push({ line: 1, col: 1, msg: "The Script panel keeps the wrestlers of the timeline; this script names others.", kind: "error" });
      return false;
    }
    st.applying = true;
    try {
      for (const k of ["name", "take", "fps", "length", "contacts", "markers", "notifies", "tracks", "drivers"]) p[k] = q[k];
      q.chars.forEach((c, i) => {
        const t = p.chars[i];
        t.base = c.base; t.channels = c.channels;
        for (const k of ["name", "follow", "priority"]) if (c[k] !== undefined) t[k] = c[k];
      });
      for (const k of Object.keys(q)) if (!["chars"].includes(k) && !(k in p)) p[k] = q[k];
      if (app.frame > p.length) app.frame = p.length;
      resolveFresh(fresh);
      commit("Script");
      st.steps++;
      st.lastApply = Date.now();
    } catch (err) { report("the script could not be applied", err); toast(`The script could not be applied: ${err.message}`, "error"); }
    finally { st.applying = false; }
    st.lastCanon = canonNow();
    return true;
  }
  // Captures the offsets of the new grips and mat pins (what api.resolveContacts does for every `auto` contact), for the
  // contacts the script made or changed only, so the solved offsets of the others stay as they are.
  function resolveFresh(fresh) {
    if (!fresh.length) return;
    const p = app.project, rigs = app.rigs.map(r => r.rig), todo = new Set(fresh.map(i => p.contacts[i]).filter(Boolean)), done = new Set();
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    for (const c of [...todo].sort((a, b) => a.start - b.start)) {
      if (!c.auto) continue;
      try {
        const others = p.contacts.filter(k => k !== c && (!todo.has(k) || done.has(k)));
        const S = makeState({ ...p, contacts: others }, rigs);
        const poses = solveState(S, c.captureAt ?? c.start, { diag: false }).poses;
        if (c.type === "grip" && c.wOff) {
          const ti = p.chars.findIndex(ch => ch.id === c.tChar), rig = rigs[ti], pose = poses[ti], L = rig.attach[c.tBone];
          const ri = c.ref ? rig.skel.names.indexOf(c.ref) : L;
          if (L !== undefined && ri >= 0) {
            const anchor = [pose.pos[ri][0] + c.wOff[0], pose.pos[ri][1] + c.wOff[1], pose.pos[ri][2] + c.wOff[2]];
            c.off = quatRot(quatInv(pose.D[L]), sub(anchor, pose.pos[L])).map(v => +v.toFixed(3));
            c.rot = c.rot || [0, 0, 0, 1];
          }
        } else {
          const cap = captureContact(S, poses, c);
          if (c.type === "grip") { c.rot = cap.rot; c.off = cap.off; }
          else { const pos = c.pos; Object.assign(c, cap); if (!c.auto && pos) c.pos = pos; }
        }
      } catch (err) { report("a contact could not be captured", err); }
      done.add(c);
    }
  }
  function scheduleValidate(ms) { clearTimeout(st.vtimer); st.vtimer = setTimeout(validateNow, ms); }
  // The editor's validation, each problem on the line of the script that keyed the part at that frame.
  function validateNow() {
    if (!st.open || !st.compiled || !st.compiled.ok) return;
    try {
      const v = window.__editor.api.validate();
      const r = st.compiled;
      const marks = v.ranges.map(pr => {
        const src = M().sourceOfProblem(r.map || [], r.blocks || [], pr) || { line: 1, col: 1 };
        return { line: src.line, col: src.col, endLine: src.endLine, endCol: src.endCol, kind: "problem", msg: `${pr.char} ${pr.type}: ${pr.msg} (frames ${pr.start}-${pr.end})`, range: pr };
      });
      st.validated = { canon: st.lastCanon, marks, ranges: v.ranges };
      st.markers = st.markers.filter(m => m.kind !== "problem").concat(marks);
      paintMarkers();
      X.emit("script-validated", marks.length);
    } catch (err) { report("the validation failed", err); }
  }
  function onInput(e) {
    st.text = ta.value; st.redoTyping = null;
    clearTimeout(st.hoverTimer); tip.style.display = "none";
    paint();
    clearTimeout(st.timer);
    st.timer = setTimeout(settle, 300);
    const ch = e && e.data;
    const before = ta.value.slice(0, ta.selectionStart).replace(/[ \t]+$/, "");
    if (ch && /[.({,'\w]/.test(ch) && !/\d/.test(ch)) openCompletion(false);
    else if (ch === " " && /[{,(]$/.test(before)) openCompletion(false);
    else if (!ch || ch === " " || ch === ")") closePop();
    else if (st.completion) openCompletion(false);
    updateSig();
  }
  // The other view: the statements are rewritten (to() <-> push() ...), comments and layout stay; a version of the
  // same state, so Ctrl+Z gives the view before back.
  function setView(v) {
    if (st.view === v || (v !== "absolute" && v !== "relative")) return;
    const old = st.view;
    st.view = v; saveUi();
    if (st.open) sync({ view: old }); else st.stale = true;
  }

  // ---- the playhead ------------------------------------------------------------------------------------
  function blockAt(frame) {
    const blocks = (st.compiled && st.compiled.blocks) || [];
    let f = -Infinity;
    for (const b of blocks) if (b.f <= frame + 1e-6 && b.f > f) f = b.f;
    if (f === -Infinity) return null;
    const lines = blocks.filter(b => b.f === f);
    return { f, line: Math.min(...lines.map(b => b.line)), endLine: Math.max(...lines.map(b => b.endLine)) };
  }
  function updateBand() {
    if (!dock || !st.open) return;
    const b = blockAt(app.frame);
    if (b && st.frameBlock && b.line === st.frameBlock.line && b.endLine === st.frameBlock.endLine) return;
    st.frameBlock = b;
    paintMarkers();
  }
  function onGutterClick(e) {
    const r = gutter.getBoundingClientRect(), line = Math.floor((e.clientY - r.top + ta.scrollTop - PAD) / LH) + 1;
    const blocks = (st.compiled && st.compiled.blocks) || [];
    const b = blocks.find(x => x.line <= line && line <= x.endLine) || [...blocks].reverse().find(x => x.line <= line);
    if (b) { setFrame(b.f); updateBand(); }
  }

  // ---- completion, parameter hints, tooltips -------------------------------------------------------------
  function caretXY(off) {
    const { line, col } = lineCol(ta.value, off), r = ta.getBoundingClientRect();
    return { x: r.left + 10 + (col - 1) * charW - ta.scrollLeft, y: r.top + PAD + (line - 1) * LH - ta.scrollTop };
  }
  // True when the offset is inside a comment (a line comment includes its end: typing goes on there).
  function inComment(off) {
    try { return M().tokenize(ta.value).some(t => t.t === "comment" && t.s < off && (off < t.e || (off === t.e && ta.value.startsWith("//", t.s)))); }
    catch (err) { return false; }
  }
  function openCompletion(force) {
    const off = ta.selectionStart;
    if (inComment(off)) { closePop(); return; }           // a comment is free text: Enter and Tab stay keys there
    let res;
    try { res = M().complete(ta.value, off); } catch (err) { report("completion failed", err); return; }
    const word = ta.value.slice(res.from, off);
    if (!res.items.length || (!force && !word && !/[.({,']$/.test(ta.value.slice(0, off).replace(/\s+$/, "")))) { closePop(); return; }
    st.completion = { from: res.from, items: res.items.slice(0, 80), sel: 0 };
    drawPop();
  }
  function drawPop() {
    const c = st.completion;
    if (!c) return;
    pop.replaceChildren(...c.items.map((it, i) => {
      const row = h("div.ms-it" + (i === c.sel ? ".on" : ""), {}, h("span.k", {}, it.kind), h("span.lbl", {}, it.label), h("span.d", {}, it.detail || ""));
      row.addEventListener("mousedown", e => { e.preventDefault(); c.sel = i; accept(); });
      return row;
    }), h("div.doc", {}, (c.items[c.sel] && c.items[c.sel].doc) || ""));
    const p = caretXY(c.from);
    pop.style.display = "block";
    pop.style.left = Math.min(p.x, innerWidth - 320) + "px";
    pop.style.top = (p.y + LH + 2) + "px";
    const on = pop.children[c.sel];
    if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
  }
  function closePop() { st.completion = null; if (pop) pop.style.display = "none"; }
  function accept() {
    const c = st.completion, it = c && c.items[c.sel];
    if (!it) return closePop();
    const off = ta.selectionStart;
    beginBurst();
    ta.setRangeText(it.insert, c.from, off, "end");
    closePop();
    onInput({ data: it.insert.slice(-1) === "." ? "." : it.insert.slice(-1) === "(" ? "(" : null });
    if (/[.(]$/.test(it.insert)) openCompletion(false);
  }
  function updateSig() {
    if (!dock) return;
    let s = null;
    try { s = M().signature(ta.value, ta.selectionStart); } catch (err) { report("parameter hints failed", err); }
    if (!s || st.sigHidden === s.label + ":" + ta.value.length) { sig.style.display = "none"; return; }
    const parts = s.params.map((p, i) => `<span class="${i === s.active ? "p-on" : ""}">${esc(p.label)}${p.unit ? " " + esc(p.unit) : ""}${p.optional ? "?" : ""}</span>`).join(", ");
    const ap = s.params[s.active];
    let more = ap ? `<div class="sd"><b>${esc(ap.label.length > 40 ? "options" : ap.label)}</b>${ap.unit ? " (" + esc(ap.unit) + ")" : ""}: ${esc(ap.doc)}</div>` : "";
    if (s.option) more += `<div class="sd"><b>${esc(s.option.name)}</b>${s.option.unit ? " (" + esc(s.option.unit) + ")" : ""}${s.option.def ? ", default " + esc(s.option.def) : ""}: ${esc(s.option.doc)}</div>`;
    sig.innerHTML = `<code>${esc(s.name)}(${parts})</code>${more}<div class="sd">${esc(s.doc)}${s.std ? " <i>Standard: " + esc(s.std) + ".</i>" : ""}</div>`;
    const p = caretXY(ta.selectionStart);
    sig.style.display = "block";
    sig.style.left = Math.max(4, Math.min(p.x - 20, innerWidth - 640)) + "px";
    const hgt = sig.getBoundingClientRect().height;
    sig.style.top = Math.max(4, p.y - hgt - 4) + "px";
    sig.dataset.active = String(s.active);
    sig.dataset.name = s.name;
  }
  function onKey(e) {
    const c = st.completion;
    clearTimeout(st.hoverTimer); tip.style.display = "none";
    if (c && pop.style.display !== "none") {
      if (e.key === "ArrowDown") { e.preventDefault(); c.sel = (c.sel + 1) % c.items.length; drawPop(); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); c.sel = (c.sel - 1 + c.items.length) % c.items.length; drawPop(); return; }
      if (e.key === "Tab" || e.key === "Enter") { e.preventDefault(); accept(); return; }
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePop(); return; }
    }
    if (e.key === "Escape") {
      e.stopPropagation();
      if (sig.style.display !== "none") { const s = M().signature(ta.value, ta.selectionStart); if (s) st.sigHidden = s.label + ":" + ta.value.length; sig.style.display = "none"; }
      return;
    }
    const mod = (e.ctrlKey || e.metaKey) && !e.altKey;
    if (mod && (e.key === "z" || e.key === "Z")) { e.preventDefault(); e.stopPropagation(); if (e.shiftKey) redoKey(); else undoKey(); return; }
    if (mod && !e.shiftKey && (e.key === "y" || e.key === "Y")) { e.preventDefault(); e.stopPropagation(); redoKey(); return; }
    if (e.key === " " && (e.ctrlKey || e.metaKey)) { e.preventDefault(); openCompletion(true); return; }
    if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey) { e.preventDefault(); beginBurst(); ta.setRangeText("  ", ta.selectionStart, ta.selectionEnd, "end"); onInput({ data: " " }); return; }
    if (e.key === "Enter" && !e.ctrlKey) {
      // keep the indentation of a continuation line
      const before = ta.value.slice(0, ta.selectionStart), lineStart = before.lastIndexOf("\n") + 1, ind = before.slice(lineStart).match(/^\s*/)[0];
      if (ind) { e.preventDefault(); beginBurst(); ta.setRangeText("\n" + ind, ta.selectionStart, ta.selectionEnd, "end"); onInput({ data: null }); }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); settle(); }
  }
  function offsetAtPoint(ev) {
    const r = ta.getBoundingClientRect();
    const line = Math.floor((ev.clientY - r.top + ta.scrollTop - PAD) / LH) + 1, col = Math.floor((ev.clientX - r.left + ta.scrollLeft - 10) / charW) + 1;
    const lines = ta.value.split("\n");
    if (line < 1 || line > lines.length || col < 1 || col > lines[line - 1].length) return null;
    return { off: offsetOf(ta.value, line, col), line, col };
  }
  function onHover(ev) {
    clearTimeout(st.hoverTimer);
    tip.style.display = "none";
    st.hoverTimer = setTimeout(() => {
      const at = offsetAtPoint(ev);
      if (!at) return;
      const ms = st.markers.filter(m => m.line && (m.line < at.line || (m.line === at.line && (m.col || 1) <= at.col)) && ((m.endLine || m.line) > at.line || ((m.endLine || m.line) === at.line && (!m.endCol || at.col <= m.endCol))));
      let html = ms.slice(0, 4).map(m => `<div class="m-${m.kind}">${esc(m.kind === "problem" ? "validation" : m.kind)}: ${esc(m.msg)}</div>`).join("");
      let hv = null;
      try { hv = M().hover(ta.value, at.off); } catch (err) { report("the tooltip failed", err); }
      if (hv) html += `<div class="t">${esc(hv.title)}</div><div class="sd">${esc(hv.doc)}</div>${hv.example ? `<div class="ex">${esc(hv.example)}</div>` : ""}`;
      if (!html) return;
      tip.innerHTML = html;
      tip.style.display = "block";
      tip.style.left = Math.min(ev.clientX + 12, innerWidth - 530) + "px";
      tip.style.top = (ev.clientY + 16) + "px";
      tip.dataset.title = hv ? hv.title : "";
    }, 350);
  }

  // ---- start-up -----------------------------------------------------------------------------------------
  function init() {
    if (!M()) { report("editor/ext/mscript-core.js is not loaded", new Error("MScript missing")); return; }
    if (!build()) return;
    layout(st.open);
    listen("project", () => {
      if (st.applying) return;
      if (st.open) projectChanged(); else st.stale = true;
    });
    // other rigs: a movement call compiles to other keys, so the texts of the other states are forgotten and this one is checked again
    listen("rebuild-models", () => { st.stale = true; texts.clear(); if (st.open) setTimeout(() => sync({ force: true }), 0); });
    listen("frame", updateBand);
    window.addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey || X.isTypingTarget(e)) return;
      if ((e.key === "s" || e.key === "S") && !e.shiftKey) { if (e.repeat) return; e.preventDefault(); toggle(); }
    });
    window.addEventListener("resize", () => { if (st.open && dock) { const vp = document.querySelector("section.center .viewport"); if (vp && vp.style.right !== dock.style.width) layout(false); } });
    if (st.open) setTimeout(() => { sync(); }, 0);
    const api = window.__editor.api;
    api.script = {
      open: on => toggle(on === undefined ? true : on),
      close: () => toggle(false),
      isOpen: () => st.open,
      text: () => ta.value,
      // the text as typed: applied and recorded like a burst of typing ({ apply: false }: left as unapplied typing)
      setText(text, { apply = true } = {}) {
        beginBurst(); ta.value = text; st.text = text; st.redoTyping = null; paint(); clearTimeout(st.timer);
        const r = apply ? settle() : analyse(false);
        paintMarkers(); updateBand();
        return { ok: r.ok, errors: r.errors, warnings: r.warnings };
      },
      // brings the text in line with the project (the user's text with the change merged in); returns the text
      render: () => { sync({ force: true }); return ta.value; },
      // writes the script anew from the clip: comments and layout are dropped (Ctrl+Z gives them back)
      // ({ forget: true } also forgets the texts of every other state)
      reset: ({ forget = false } = {}) => { if (forget) texts.clear(); sync({ fresh: true }); return ta.value; },
      undo: () => undoKey(), redo: () => redoKey(),
      view: v => { if (v) setView(v); return st.view; },
      markers: () => st.markers.map(m => ({ line: m.line, col: m.col, kind: m.kind, msg: m.msg })),
      validate: () => { validateNow(); return st.markers.filter(m => m.kind === "problem").map(m => ({ line: m.line, msg: m.msg })); },
      // captures the contacts at these indices of project.contacts (compile(...).fresh), as the panel does after an edit
      resolve: (indices = []) => { resolveFresh(indices); return indices.length; },
      state: () => ({ open: st.open, view: st.view, steps: st.steps, lines: ta.value.split("\n").length, block: st.frameBlock, ok: !!(st.compiled && st.compiled.ok),
        dirty: isDirty(), merged: st.merged, versions: (e => (e ? { at: e.at, count: e.list.length } : null))(peek(st.lastCanon)), states: texts.size, caret: selNow(), completion: st.completion ? st.completion.items.map(i => i.label) : null, signature: sig.style.display === "block" ? { name: sig.dataset.name, active: +sig.dataset.active } : null, tip: tip.style.display === "block" ? tip.textContent : null }),
      elements: () => ({ dock, ta, pop, sig, tip, gutter, status }),
      charWidth: () => charW,
    };
    X.script = { toggle, render: () => sync({ force: true }), sync, undo: undoKey, redo: redoKey, analyse: a => analyse(a), state: () => st, texts: () => texts, LH, PAD };
  }
  MotionEditor.register("1.2 script: the Motion Script panel", init);
})();
