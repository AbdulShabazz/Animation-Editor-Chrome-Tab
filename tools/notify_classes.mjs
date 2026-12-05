// Blueprint notify classes of the game for the Anim Notifies of the branch library, and the payload of each notify as
// the instance properties of its class (TODO.md section 3, "Create Blueprint notify classes"; 2026-12-04).
//
// The game creates the classes in /Game/Anim/Notifies (one Blueprint per kind of notify, variables named as below).
// tools/branch.mjs writes the class path and the properties into every notify it exports, and `node tools/branch.mjs
// stamp` writes them into the clips that are already on disk, without baking:
//
//   "class":   "/Game/Anim/Notifies/BP_AN_Outcome.BP_AN_Outcome_C"      the generated class of the Blueprint (the _C form
//                                                                       that unreal.load_class takes)
//   "payload": { ...the payload as before..., "properties": { "Series": "...", "Result": "Success", ... } }
//
// tools/unreal_import_wrestling.py creates each notify with that class and copies payload.properties onto the instance
// (set_editor_property per key). Without the class in the project it falls back to its default classes and warns.
//
//   kind      notifies                                             class            properties (Blueprint variables)
//   outcome   Outcome_<Result> (track Flow)                        BP_AN_Outcome    Series Entry Result Winner WinnerRole Next EndsOn Technique NotifyName
//   turn      TurnPair180 (track Flow)                             BP_AN_TurnPair   Yaw (number) Pivot EndsOn
//   event     every other instant notify (Branch, the marks)       BP_AN_Event      Label
//   window    BranchWindow_A / _B (states, track Windows)          BP_ANS_Window    Wrestler Kind Closes Next Technique
//   count     NearFall_Criteria, Shoulders_Down (states, Count)    BP_ANS_Count     Count Bottom Scored (true / false)
//   cue       states named like gameplay tags (tracks Cues_<kind>) BP_ANS_Cue       TagName
//   phase     Phase_<Name> (states, track Phases)                  BP_ANS_Phase     Phase
//
// Every property is a string unless noted (Yaw a float, Scored a bool, TagName a name in the Blueprints); a payload
// field that is missing gives "". A state of another kind (made by hand) gets no class. A notify that already names a
// class outside this table keeps it, and its properties.
// The classes and their variables are those of the game (Tools/src_notify.py), and the game's asset pipeline maps the
// same notifies to the same properties when it annotates its own sequences (map_notify in Tools/50_branch_assets.py):
// keep the three in step.
export const NOTIFY_DIR = '/Game/Anim/Notifies';
export const NOTIFY_CLASSES = {
  outcome: { asset: 'BP_AN_Outcome', state: false, props: ['Series', 'Entry', 'Result', 'Winner', 'WinnerRole', 'Next', 'EndsOn', 'Technique', 'NotifyName'] },
  turn: { asset: 'BP_AN_TurnPair', state: false, props: ['Yaw', 'Pivot', 'EndsOn'] },
  event: { asset: 'BP_AN_Event', state: false, props: ['Label'] },
  window: { asset: 'BP_ANS_Window', state: true, props: ['Wrestler', 'Kind', 'Closes', 'Next', 'Technique'] },
  count: { asset: 'BP_ANS_Count', state: true, props: ['Count', 'Bottom', 'Scored'] },
  cue: { asset: 'BP_ANS_Cue', state: true, props: ['TagName'] },
  phase: { asset: 'BP_ANS_Phase', state: true, props: ['Phase'] },
};
// "/Game/Anim/Notifies/BP_AN_Outcome.BP_AN_Outcome_C": the class that Unreal generates for the Blueprint asset
export const classPath = (asset, dir = NOTIFY_DIR) => `${dir}/${asset}.${asset}_C`;
const CLASS_PATH = /^\/(Script\/[A-Za-z0-9_]+\.[A-Za-z0-9_]+|Game\/[^\s.]+\.[A-Za-z0-9_]+_C)$/;      // as tools/notifies_decode.py

// The class path of each kind for a run of tools/branch.mjs: { outcome: "/Game/...", ... }, or null for no classes.
//   --outcome-class <path>           the class of the Outcome notifies (default: BP_AN_Outcome of the table)
//   --notify-classes <file.json>     { "<kind>": "<class path>" | null, ..., "dir": "/Game/Other/Folder" } replaces entries
//   --notify-classes none            no classes and no properties (the export as it was before 2026-12-04)
export function classMap(opt = {}, readJson = null) {
  const pick = opt['notify-classes'];
  if (pick === 'none' || pick === 'off') return null;
  let over = {};
  if (pick && pick !== true) {
    if (!readJson) throw new Error('--notify-classes needs a file reader');
    over = readJson(String(pick));
    if (!over || typeof over !== 'object' || Array.isArray(over)) throw new Error(`--notify-classes: ${pick} is not a JSON object`);
  }
  const dir = typeof over.dir === 'string' && over.dir ? over.dir.replace(/\/+$/, '') : NOTIFY_DIR, map = {};
  for (const [kind, def] of Object.entries(NOTIFY_CLASSES)) map[kind] = over[kind] === undefined ? classPath(def.asset, dir) : over[kind] || null;
  const oc = opt['outcome-class'];
  if (oc !== undefined && oc !== true) map.outcome = oc === 'none' || oc === 'off' ? null : String(oc);
  for (const [kind, p] of Object.entries(map)) if (p && !CLASS_PATH.test(p)) throw new Error(`notify class of "${kind}": ${p} is not of the form /Game/Path/Asset.Asset_C or /Script/Module.Class`);
  return map;
}

// The notify with its class path and payload.properties (see the table above). `n` is a notify as the editor takes it
// ({ name, f, dur, track, payload, class }) or as it is exported ({ name, type, duration, track, payload, class });
// `map` is the result of classMap. Returns `n` itself when nothing changes, else a copy; a second call changes
// nothing. The function is self-contained: tools/branch.mjs also runs its source inside the editor page.
export function stampNotify(n, map) {
  if (!n || !map) return n;
  const name = String(n.name || ''), track = String(n.track || ''), pl = n.payload && typeof n.payload === 'object' && !Array.isArray(n.payload) ? n.payload : {};
  const s = k => (pl[k] === undefined || pl[k] === null ? '' : String(pl[k]));
  const state = n.type !== undefined ? n.type === 'state' : (n.dur !== undefined ? n.dur : n.duration || 0) > 0;
  let kind = null, props = null;
  if (/^Outcome_/.test(name) && !state) { kind = 'outcome'; props = { Series: s('series'), Entry: s('entry'), Result: s('result'), Winner: s('winner'), WinnerRole: s('winnerRole'), Next: s('next'), EndsOn: s('endsOn'), Technique: s('technique'), NotifyName: name }; }
  else if (/^TurnPair/.test(name) && !state) { kind = 'turn'; props = { Yaw: +pl.yaw || 180, Pivot: s('pivot'), EndsOn: s('endsOn') }; }
  else if (/^BranchWindow_/.test(name) && state) { kind = 'window'; props = { Wrestler: s('wrestler') || name.slice(-1), Kind: s('window') || 'branch', Closes: s('closes'), Next: s('next'), Technique: s('technique') }; }
  else if (track === 'Count' && state) { kind = 'count'; props = { Count: s('count') || (name === 'Shoulders_Down' ? 'down' : 'criteria'), Bottom: s('bottom'), Scored: pl.scored !== false }; }
  else if ((/^Cues_/.test(track) || /^(Cue|Throw|Landing)\./.test(name)) && state) { kind = 'cue'; props = { TagName: s('tag') || name }; }
  else if (track === 'Phases' && state) { kind = 'phase'; props = { Phase: s('phase') || name.replace(/^Phase_/, '') }; }
  else if (!state) { kind = 'event'; props = { Label: s('label') || name }; }
  const path = kind ? map[kind] : null, had = typeof n.class === 'string' ? n.class.trim() : '';
  if (!path) return n;
  let ours = !had || had === path;
  if (!ours) for (const k in map) if (map[k] === had) ours = true;      // a class of this table that no longer fits (the notify was renamed)
  if (!ours && !/\/BP_ANS?_(Outcome|TurnPair|Event|Window|Count|Cue|Phase)\.BP_ANS?_[A-Za-z]+_C$/.test(had)) return n;      // a class set by hand stays
  const old = pl.properties && typeof pl.properties === 'object' && !Array.isArray(pl.properties) ? pl.properties : {};
  // further properties written by hand stay; those of another class of the table (the notify changed its kind) go
  const next = { ...(!had || had === path ? old : {}), ...props };
  const a = Object.keys(old), b = Object.keys(next);
  let same = had === path && a.length === b.length;
  if (same) for (const k of b) if (old[k] !== next[k]) { same = false; break; }
  if (same) return n;
  return { ...n, class: path, payload: { ...pl, properties: next } };
}

// Stamps a list in place (entries are replaced by their stamped copies). Returns the number that changed.
export function stampList(list, map) {
  let changed = 0;
  if (!Array.isArray(list) || !map) return 0;
  for (let i = 0; i < list.length; i++) {
    const out = stampNotify(list[i], map);
    if (out !== list[i]) { list[i] = out; changed++; }
  }
  return changed;
}
