import json, os, runpy, sys
sys.path.insert(0, "D:\\crc_wav\\NCWChampionships\\Animations\\tools\\tests")
import unreal_mock
sys.modules["unreal"] = unreal_mock
script, log1, log2 = sys.argv[1:4]
runpy.run_path(script, run_name="__main__")
first = len(unreal_mock.CALLS)
os.environ["MOCK_LOG"] = log1
unreal_mock._dump()
os.environ["MOCK_LOG"] = log2
runpy.run_path(script, run_name="__main__")
print(json.dumps({"first": first}))
