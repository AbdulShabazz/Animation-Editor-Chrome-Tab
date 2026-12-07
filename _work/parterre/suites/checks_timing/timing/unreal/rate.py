import json, sys
sys.path.insert(0, "D:\\crc_wav\\NCWChampionships\\Animations\\tools\\tests")
import unreal_mock as unreal
src = open("D:\\crc_wav\\NCWChampionships\\Animations\\tools\\unreal_import_wrestling.py", encoding="utf-8").read()
a, b = src.index("# ---- Motion Editor timing: begin"), src.index("# ---- Motion Editor timing: end")
ns = {"unreal": unreal}
exec(compile(src[a:b], "timing-block", "exec"), ns)
out = []
for fps in [25, 30.0, "60", 12.5, None, 0]:
    d = unreal._Props()
    out.append([ns["me_sample_rate"](d, fps), d.props])
print(json.dumps({"out": out, "warnings": unreal.WARNINGS}))
