# -*- coding: utf-8 -*-
"""切镜语义闸门测试：切在句中必须 P0；镜间断链只提示；长镜无节拍提示。"""
import importlib.util
import json
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]

_spec = importlib.util.spec_from_file_location("check_shot_boundary", BACKEND / "tools" / "check_shot_boundary.py")
sb = importlib.util.module_from_spec(_spec)
sys.modules["check_shot_boundary"] = sb
_spec.loader.exec_module(sb)

SCRIPT = {"title": "t", "shots": [{"lines": [
    {"text": "AI 写一百个字，其实猜了上百次。"},
    {"text": "先看它怎么接龙：给它前半句。"},
    {"text": "它给所有候选打分，选概率最高的。"},
]}]}


def _plan(parts):
    """parts: [[台词id...], ...] → plan.json 结构"""
    return {"shots": [{"plan": {"camera": "push"}, "lines": ids} for ids in parts]}


def _analyze(parts, durations=None, props=None):
    return sb.analyze(_plan(parts), SCRIPT, durations, props)


def test_clean_split_passes():
    res = _analyze([["s01_0", "s01_1"], ["s01_2"]])
    assert res["p0"] == []


def test_cut_mid_sentence_is_p0():
    # 第三句没有句末标点 → 模拟"被拦腰截断"
    script = {"title": "t", "shots": [{"lines": [
        {"text": "先看它怎么接龙：给它前半句"},
        {"text": "它给所有候选打分。"},
    ]}]}
    plan = _plan([["s01_0"], ["s01_1"]])
    res = sb.analyze(plan, script, {}, None)
    codes = [f["code"] for f in res["p0"]]
    assert "B1" in codes


def test_disconnected_shots_are_only_p1():
    res = _analyze([["s01_0"], ["s01_1"]])
    codes = [f["code"] for f in res["p0"]]
    assert "B2" not in codes          # 词面不重合不硬判死
    assert any(f["code"] == "B2" for f in res["p1"])


def test_connected_shots_no_b2():
    # 下一镜以连接词开头 → 不算断链
    script = {"title": "t", "shots": [{"lines": [
        {"text": "它给所有候选打分。"},
        {"text": "所以概率最高的那个就被选中。"},
    ]}]}
    res = sb.analyze(_plan([["s01_0"], ["s01_1"]]), script, {}, None)
    assert not [f for f in res["p1"] if f["code"] == "B2"]


def test_long_shot_without_beats_is_p1():
    res = _analyze([["s01_0"], ["s01_1"], ["s01_2"]], durations={"s01_0": 8.0})
    assert any(f["code"] == "B3" for f in res["p1"])


def test_elements_from_props_suppress_b3():
    props = {"shots": [
        {"timeline": [{"el": "count", "at": 0.5}, {"el": "mask", "at": 2.0}]},
        {"timeline": [{"el": "count", "at": 0.5}]},
        {"timeline": [{"el": "count", "at": 0.5}]},
    ]}
    res = _analyze([["s01_0"], ["s01_1"], ["s01_2"]], durations={"s01_0": 8.0}, props=props)
    assert not [f for f in res["p1"] if f["code"] == "B3" and f["shot"] == 1]


def test_fragmentation_run_detected():
    res = _analyze([["s01_0"], ["s01_1"], ["s01_2"]])
    b4 = [f for f in res["p1"] if f["code"] == "B4"]
    assert len(b4) == 1
