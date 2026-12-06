# -*- coding: utf-8 -*-
"""动效品质闸门测试：嵌套/平铺两种结构、静止时长两种口径、缓动缺失记 P1、
元素数与语法去重、CLI 退出码与 JSON 落盘。

按 test_facts_audit.py 的写法用 importlib 按路径加载 tools 脚本。
本模块不用 dataclass，所以不需要额外 sys.modules 注册；helper 里仍注册一次，保持通用。
"""
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]


def _load(name, filename):
    spec = importlib.util.spec_from_file_location(name, BACKEND / "tools" / filename)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


spec = _load("check_motion_quality", "check_motion_quality.py")


def _lines(n=2, sec=3.0):
    return [{"durationSec": sec, "pauseAfter": 0.0} for _ in range(n)]


def _dense_timeline(dur=6.0, step=1.2):
    ts, t = [], 0.0
    while t <= dur + 1e-9:
        ts.append({"at": round(t, 3)})
        t += step
    return ts


def _shot(kind="stat", scene="gen:p:01", overlay=None, timeline=None, dur=6.0):
    s = {
        "lines": _lines(),
        "scene": {"kind": scene},
        "visual": {"kind": kind, "dur": dur},
    }
    if overlay:
        s["overlay"] = overlay
    if timeline is not None:
        s["timeline"] = timeline
    return s


def _findings(result, qid=None, level=None):
    return [
        f for f in result["findings"]
        if (qid is None or f["id"] == qid) and (level is None or f["level"] == level)
    ]


def test_nested_plan_and_flat_props_are_equivalent():
    flat = {"shots": [_shot("stat"), _shot("chart", "gen:p:02")]}
    nested = {"shots": [{"plan": p, "lines": []} for p in
                        (_shot("stat"), _shot("chart", "gen:p:02"))]}
    a = spec.analyze(flat, "props")
    b = spec.analyze(nested, "plan")
    assert a["metrics"]["Q1"]["per_shot"] == b["metrics"]["Q1"]["per_shot"]
    assert [x["static_sec"] for x in a["metrics"]["Q2"]["per_shot"]] == \
           [x["static_sec"] for x in b["metrics"]["Q2"]["per_shot"]]
    assert a["metrics"]["Q5"]["kinds"] == b["metrics"]["Q5"]["kinds"]


def test_static_is_whole_shot_without_timeline():
    data = {"shots": [_shot()]}
    result = spec.analyze(data, "props")
    q2 = result["metrics"]["Q2"]["per_shot"][0]
    assert q2["mode"] == "whole-shot"
    assert q2["duration_sec"] == 6.0 and q2["static_sec"] == 6.0
    assert _findings(result, "Q2", "P0")


def test_dense_timeline_clears_static_rule():
    data = {"shots": [_shot(timeline=_dense_timeline())]}
    result = spec.analyze(data, "props")
    q2 = result["metrics"]["Q2"]["per_shot"][0]
    assert q2["mode"] == "timeline"
    assert q2["static_sec"] <= spec.STATIC_MAX_SEC
    assert not _findings(result, "Q2")

    sparse = {"shots": [_shot(timeline=[{"at": 0.0}, {"at": 4.0}])]}
    assert _findings(spec.analyze(sparse, "props"), "Q2", "P0")


def test_single_element_shot_is_p0():
    one = {"shots": [{"lines": _lines(), "scene": {"kind": "gen:p:01"}}]}
    result = spec.analyze(one, "props")
    assert _findings(result, "Q1", "P0")
    assert _findings(result, "Q4", "P1")  # 层级不足只提示，不重复记 P0

    two = {"shots": [_shot()]}
    assert not _findings(spec.analyze(two, "props"), "Q1")


def test_visual_kind_none_does_not_count_as_layer():
    shot = {"lines": _lines(), "scene": {"kind": "gen:p:01"}, "visual": {"kind": "none"}}
    result = spec.analyze({"shots": [shot]}, "props")
    assert result["metrics"]["Q1"]["per_shot"][0]["count"] == 1
    assert _findings(result, "Q1", "P0")


def test_missing_ease_is_p1_not_p0():
    data = {"shots": [_shot(timeline=_dense_timeline())]}
    result = spec.analyze(data, "props")
    q3 = _findings(result, "Q3")
    assert len(q3) == 1 and q3[0]["level"] == "P1"
    assert result["metrics"]["Q3"]["eases"] == []


def test_ease_collection_and_threshold():
    # 有字段但不足 3 种 → P0
    few = {"shots": [_shot(timeline=_dense_timeline())], "easing": {"in": "linear"}}
    assert _findings(spec.analyze(few, "props"), "Q3", "P0")

    # in/out/bounce 三个子项各算一种 → 通过
    many = {
        "shots": [_shot(timeline=_dense_timeline())],
        "easing": {"in": "easeOutCubic", "out": "easeInQuad", "bounce": "spring"},
    }
    result = spec.analyze(many, "props")
    assert len(result["metrics"]["Q3"]["eases"]) == 3
    assert not _findings(result, "Q3")


def test_grammar_kinds_dedup_and_threshold():
    same = {"shots": [_shot("stat", "gen:p:01"), _shot("stat", "gen:p:01")]}
    kinds = spec.analyze(same, "props")["metrics"]["Q5"]["kinds"]
    assert kinds == ["gen:p:01", "stat"]  # 去重
    assert _findings(spec.analyze(same, "props"), "Q5", "P1")

    rich = {"shots": [_shot("stat", "gen:p:01"), _shot("chart", "gen:p:02"),
                      _shot("quote", "gen:p:03"), _shot("keyword", "gen:p:04")]}
    result = spec.analyze(rich, "props")
    assert len(result["metrics"]["Q5"]["kinds"]) >= 4
    assert not _findings(result, "Q5")


GOOD = {
    "shots": [
        _shot("stat", "gen:p:01", overlay={"kind": "badge"}, timeline=_dense_timeline()),
        _shot("chart", "gen:p:02", overlay={"kind": "badge"}, timeline=_dense_timeline()),
        _shot("quote", "gen:p:03", overlay={"kind": "badge"}, timeline=_dense_timeline()),
        _shot("keyword", "gen:p:04", overlay={"kind": "badge"}, timeline=_dense_timeline()),
    ],
    "easing": {"in": "easeOutCubic", "out": "easeInQuad", "bounce": "spring"},
}


def test_cli_strict_exit_json_for_both_structures(tmp_path):
    bad = tmp_path / "plan.json"
    bad.write_text(json.dumps({"shots": [{"plan": _shot(), "lines": []}]}, ensure_ascii=False),
                   encoding="utf-8")
    out = tmp_path / "q.json"
    p = subprocess.run(
        [sys.executable, "-X", "utf8", str(BACKEND / "tools" / "check_motion_quality.py"),
         "--plan", str(bad), "--strict", "--json", str(out)],
        capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert p.returncode == 1
    data = json.loads(out.read_text(encoding="utf-8"))
    assert data["kind"] == "plan" and data["summary"]["P0"] >= 1

    good = tmp_path / "props.json"
    good.write_text(json.dumps(GOOD, ensure_ascii=False), encoding="utf-8")
    p2 = subprocess.run(
        [sys.executable, "-X", "utf8", str(BACKEND / "tools" / "check_motion_quality.py"),
         "--props", str(good), "--strict"],
        capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert p2.returncode == 0, p2.stdout + p2.stderr


def test_cli_missing_input_reports_error(tmp_path):
    p = subprocess.run(
        [sys.executable, "-X", "utf8", str(BACKEND / "tools" / "check_motion_quality.py"),
         "--plan", str(tmp_path / "nope.json")],
        capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert p.returncode == 2 and "输入错误" in p.stdout
