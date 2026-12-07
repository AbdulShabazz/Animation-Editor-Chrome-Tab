import json, os, runpy, sys
sys.path.insert(0, "D:\\crc_wav\\NCWChampionships\\Animations\\tools\\tests")
import unreal_mock
sys.modules["unreal"] = unreal_mock
script = sys.argv[1]
plan = json.load(open(sys.argv[2], encoding="utf-8"))
marks = []
for step in plan:
    for k in [k for k in os.environ if k.startswith("WRESTLING_")]:
        del os.environ[k]
    os.environ.update(step.get("env") or {})
    before = [len(unreal_mock.CALLS), len(unreal_mock.WARNINGS)]
    if step.get("cut"):
        src = open(script, "r", encoding="utf-8").read()
        ns = {"__file__": script, "__name__": "wimport"}
        exec(compile(src[:src.rindex("\ntry:\n    main()")], script, "exec"), ns)
        rest = src[src.rindex("\ntry:\n    main()"):]
    else:
        ns = runpy.run_path(script, run_name=step.get("name", "__main__"))
        rest = ""
    os.environ["MOCK_LOG"] = step["log"]
    unreal_mock._dump()
    del os.environ["MOCK_LOG"]
    marks.append({"calls": before[0], "warnings": before[1], "rest": rest, "defined": sorted(k for k, v in ns.items() if callable(v) and not k.startswith("_"))})
print(json.dumps(marks))
