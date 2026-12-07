# -*- coding: utf-8 -*-
"""基线审计 + 流水线薄骨架的单元测试（改进计划 P0-D1 / P0-C1）。

只测纯函数与阶段表，不跑渲染、不调网络。
"""
import importlib.util
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]


def _load(name: str, rel: str):
    spec = importlib.util.spec_from_file_location(name, BACKEND / rel)
    mod = importlib.util.module_from_spec(spec)
    # dataclass 需要模块已注册进 sys.modules 才能解析 __module__
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


ba = _load("baseline_audit", "tools/baseline_audit.py")
pr = _load("pipeline_run", "tools/pipeline_run.py")


# ---------------------------------------------------------------- 文案指标

def test_text_metrics_basic():
    lines = [
        "OpenMausBot 拿了 16.5k 星，一天涨 217 颗。",
        "它到底是个什么东西。",
        "你可以把它当成一个管家。",
    ]
    m = ba.text_metrics(lines)
    assert m["sentences"] == 3
    # 平均句长应落在 10~20 字之间
    assert 10 <= m["len_mean"] <= 20
    # 带单位数字的句子至少 1 条（16.5k 星 / 217 颗）
    assert m["digit_sentence_ratio"] > 0
    # "你"出现 1 次 → 每句 0.33
    assert m["pronoun_per_sentence"] > 0


def test_text_metrics_empty():
    assert ba.text_metrics([]) == {}


def test_pronoun_ratio_detects_broadcast_style():
    broadcast = ["该公司本季度营收同比增长。", "行业整体呈现上升态势。", "市场预计将继续扩大。"]
    talk = ["你可能想不到。", "我们算了一笔账。", "你猜它赚了多少。"]
    assert ba.text_metrics(broadcast)["pronoun_per_sentence"] == 0
    assert ba.text_metrics(talk)["pronoun_per_sentence"] > 0.5


# ---------------------------------------------------------------- 动效指标

def test_visual_metrics_nested_plan():
    """plan.json 的镜头是 {"plan": {...}} 包一层，必须能正确读到。"""
    plan = {
        "shots": [
            {"plan": {"scene": {"kind": "gen:x:01"}, "visual": {"kind": "stat"}}},
            {"plan": {"scene": {"kind": "gen:x:02"}}},
        ]
    }
    m = ba.visual_metrics(plan, None)
    assert m["shots"] == 2
    assert m["elements_per_shot_mean"] == 1.5
    assert m["single_layer_shot_ratio"] == 0.5


def test_visual_metrics_flat_props():
    props = {
        "shots": [
            {"scene": {"kind": "gen:y:01"}, "visual": {"kind": "chart"}, "overlay": {"kind": "counter"}},
        ]
    }
    m = ba.visual_metrics(None, props)
    assert m["elements_per_shot_mean"] == 3.0
    assert m["single_layer_shot_ratio"] == 0.0
    assert m["visual_grammar_kinds"] == 3


def test_visual_metrics_blank_shot_counted():
    props = {"shots": [{"colors": ["#fff", "#eee"], "lines": []}]}
    m = ba.visual_metrics(None, props)
    assert m["blank_shots"] == 1
    assert m["single_layer_shot_ratio"] == 1.0


# ---------------------------------------------------------------- 阶段表

def test_stage_table_shape():
    stages = pr.build_stages("demo")
    names = [s.name for s in stages]
    assert names == ["research", "script", "plan", "gate_plan", "tts", "gate_script",
                     "gate_copy", "score_copy", "timeline", "props", "premix", "render"]
    # 两个闸门阶段必须在渲染之前（gate_plan 在 tts 前，gate_script 用真实时长在 tts 后）
    assert names.index("gate_plan") < names.index("tts")
    assert names.index("gate_script") < names.index("props")
    assert names.index("gate_copy") < names.index("timeline")
    assert names.index("score_copy") < names.index("props")
    assert names.index("timeline") < names.index("props")
    kinds = {s.name: s.kind for s in stages}
    assert kinds["research"] == "agent" and kinds["render"] == "cli"
    # 每个 cli 阶段必须有命令，每个 agent 阶段必须说明找谁
    for s in stages:
        if s.kind == "cli":
            assert s.cmd or s.cmd_fn  # 有的阶段命令在运行期才决定（如 props 是否带 --timeline）
            # 闸门阶段没有产物文件（退出码就是结果），其余 CLI 阶段必须有产物
            # 闸门/评分阶段的"产物"就是退出码或外部记录，没有项目内产物文件
            assert s.outputs or s.name.startswith(("gate_", "score_"))
        else:
            assert s.needs
    # props 阶段必须显式给 --out，避免与 build_config.json 里的 pid 串项目
    props = next(s for s in stages if s.name == "props")
    assert "--out" in (props.cmd_fn() if props.cmd_fn else props.cmd)
    deps = {s.name: s.deps for s in stages}
    assert deps["script"] == ["research"]
    assert deps["timeline"] == ["script", "plan", "tts", "gate_plan", "gate_script", "gate_copy"]
    assert deps["render"] == ["premix", "props"]


def test_agent_record_stale_when_input_or_output_changes():
    record = {"status": "done", "inputs": {"script": "a"},
              "output_fingerprints": {"plan": "p1"}}
    assert pr.record_matches_inputs(record, {"script": "a"}, {"plan": "p1"})
    assert not pr.record_matches_inputs(record, {"script": "b"}, {"plan": "p1"})
    assert not pr.record_matches_inputs(record, {"script": "a"}, {"plan": "p2"})
    assert not pr.record_matches_inputs({"status": "failed"}, {"script": "a"}, {})


def test_stage_is_fresh_requires_required_inputs(tmp_path):
    stage = pr.Stage("demo", "cli", "demo", required_inputs=["missing.json"], outputs=[])
    assert not pr.stage_is_fresh(stage, {"status": "done", "inputs": {}, "output_fingerprints": {}})


def test_stage_is_fresh_accepts_matching_record():
    stage = pr.Stage("demo", "cli", "demo", inputs=[], required_inputs=[], outputs=[])
    record = {"status": "done", "inputs": {}, "output_fingerprints": {}}
    assert pr.stage_is_fresh(stage, record)


def test_selection_dependency_errors_reject_unready_partial_run():
    stages = pr.build_stages("demo")
    run = {"stages": {}}
    assert pr.selection_dependency_errors(stages, ["props"], run) == ["script", "plan", "timeline"]


def test_empty_output_directory_is_not_complete(tmp_path, monkeypatch):
    empty = tmp_path / "empty"
    empty.mkdir()
    monkeypatch.setattr(pr, "ROOT", tmp_path)
    assert not pr.exists_all(["empty"])
    (empty / "voice.wav").write_bytes(b"ok")
    assert pr.exists_all(["empty"])


def test_sha1_of_missing_and_file(tmp_path):
    missing = tmp_path / "nope.json"
    assert pr.sha1_of(missing) == "missing"
    f = tmp_path / "a.json"
    f.write_text('{"a":1}', encoding="utf-8")
    h1 = pr.sha1_of(f)
    assert h1.startswith("sha1:")
    # 内容不变 → hash 不变（这是"跳过"的基础）
    assert pr.sha1_of(f) == h1
    f.write_text('{"a":2}', encoding="utf-8")
    assert pr.sha1_of(f) != h1


def test_manifest_directory_fingerprint_ignores_mtime_and_uses_relative_paths(tmp_path):
    left = tmp_path / "left"
    right = tmp_path / "right"
    (left / "nested").mkdir(parents=True)
    (right / "nested").mkdir(parents=True)
    (left / "nested" / "same.txt").write_text("same", encoding="utf-8")
    (right / "nested" / "same.txt").write_text("same", encoding="utf-8")
    assert pr.path_fingerprint(left) == pr.path_fingerprint(right)
    (right / "nested" / "same.txt").write_text("changed", encoding="utf-8")
    assert pr.path_fingerprint(left) != pr.path_fingerprint(right)


def test_required_missing_blocks_before_command(tmp_path):
    required = tmp_path / "required.json"
    stages = pr.build_stages("demo")
    stage = next(s for s in stages if s.name == "gate_script")
    assert stage.required_inputs == ["backend/storage/projects/demo/script.json"]
    assert pr.required_missing([str(required)]) == [str(required)]
    required.write_text("{}", encoding="utf-8")
    assert pr.required_missing([str(required)]) == []


def test_output_fingerprints_are_content_based(tmp_path):
    output = tmp_path / "out.json"
    output.write_text('{"ok": true}', encoding="utf-8")
    first = pr.output_fingerprints([str(output)])
    output.touch()
    assert pr.output_fingerprints([str(output)]) == first
    output.write_text('{"ok": false}', encoding="utf-8")
    assert pr.output_fingerprints([str(output)]) != first
