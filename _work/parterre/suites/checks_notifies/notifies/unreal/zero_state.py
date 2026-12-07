import json, os, sys
sys.path.insert(0, "D:\\crc_wav\\NCWChampionships\\Animations\\tools\\tests")
import unreal_mock as unreal
src = open("D:\\crc_wav\\NCWChampionships\\Animations\\tools\\unreal_import_wrestling.py", encoding="utf-8").read()
a, b = src.index("# ---- Motion Editor notifies: begin"), src.index("# ---- Motion Editor notifies: end")
ns = {"json": json, "os": os, "unreal": unreal}
exec(compile(src[a:b], "notify-block", "exec"), ns)
seq = unreal.AnimSequence("/Game/T_Zero", 1.6)
made = ns["add_notifies"](seq, [{"name": "AtEnd", "type": "state", "time": 1.6, "duration": 0.2, "track": "Notifies"}, {"name": "Window", "type": "state", "time": 1.0, "duration": 0.3, "track": "Notifies"}], "A")
print(json.dumps({"made": made, "events": [[e["kind"], e["time"], e["duration"], e["class"]] for e in seq.tracks.get("ME_Notifies", [])], "warnings": unreal.WARNINGS}))
