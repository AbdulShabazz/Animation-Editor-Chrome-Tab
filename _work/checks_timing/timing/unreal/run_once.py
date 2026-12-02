import runpy, sys
sys.path.insert(0, "D:\\crc_wav\\NCWChampionships\\Animations\\tools\\tests")
import unreal_mock
sys.modules["unreal"] = unreal_mock
runpy.run_path(sys.argv[1], run_name="__main__")
