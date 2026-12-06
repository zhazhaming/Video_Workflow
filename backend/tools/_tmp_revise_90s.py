import json
from pathlib import Path

p = Path("storage/projects/cli-anything-90s/script.json")
d = json.loads(p.read_text(encoding="utf-8"))
reps = {
    "看完你能学会：用一条命令，让 AI 接管一个专业软件。": "看完你能学会：给一个专业软件补命令行，让 AI 接管它。",
    "因为软件一更新，整套流程就得重做。": "更麻烦的是，软件一更新，整套流程就得重做。",
    "所以它跑 7 个阶段，把界面动作翻译成命令。": "所以它把界面动作翻译成命令，整个过程分 7 步。",
    "旧办法导出后滤镜没了；新办法调真软件，滤镜还在。": "所以旧办法导出后滤镜没了；新办法调真软件，滤镜还在。",
    "同一张图，差别就在导出这一步。": "同一张图，差别在有没有让真软件跑一遍。",
    "所以 2,461 项测试，相当于每个功能都跑过真软件。": "所以 2,461 项测试，相当于把核心功能都跑了一遍。",
    "但前提是，你得有源码，模型也不能太弱。": "但代价是，你得有源码，模型也不能太弱。",
}
count = 0
for shot in d["shots"]:
    for line in shot["lines"]:
        if line["text"] in reps:
            line["text"] = reps[line["text"]]
            count += 1
    if any(line["text"] == "不是重写软件，是给它补一套命令行。" for line in shot["lines"]):
        idx = [i for i, line in enumerate(shot["lines"]) if line["text"] == "不是重写软件，是给它补一套命令行。"][0]
        shot["lines"].insert(idx + 1, {"text": "像给软件配一份标准点菜口令，厨房还是原软件。"})
p.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
print("replaced", count)
