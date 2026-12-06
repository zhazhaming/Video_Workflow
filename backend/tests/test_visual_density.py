# -*- coding: utf-8 -*-
"""画面密度闸门：缺 visual / 连续同类型 / 开场无数字；长镜不再拦（分镜点归 agent）。"""
from __future__ import annotations

from tools.check_visual_density import evaluate


def _shot(lines, plan=None):
    return {"lines": [{"text": t} for t in lines]}, {"plan": plan or {}}


def _script(*shots):
    return {"title": "t", "shots": [s for s, _ in shots]}


def _plan(*shots):
    """plan 镜头显式声明 lines（与 build_props 唯一入口一致）。"""
    out = []
    for i, (script_shot, item) in enumerate(shots):
        out.append(
            {
                **item,
                "lines": [f"s{i + 1:02d}_{li}" for li in range(len(script_shot["lines"]))],
            }
        )
    return {"shots": out}


def test_good_plan_passes():
    a = _shot(["九成市场被三家占了。"], {"visual": {"kind": "stat", "value": 90}})
    b = _shot(["但第四家活下来了。"], {"visual": {"kind": "compare", "items": ["a|1", "b|2"]}})
    c = _shot(["它把工序拆开了。"], {"visual": {"kind": "keyword", "items": ["拆"]}})
    d = _shot(["慢不是问题，贵才是。"], {"visual": {"kind": "chart", "items": ["a|1"]}})
    rep = evaluate(_script(a, b, c, d), _plan(a, b, c, d), target_seconds=20)
    assert rep["ok"], rep["errors"]
    assert rep["distinct_kinds"] == 4
    assert rep["events_per_min"] >= 9


def test_missing_visual_with_three_lines_is_error():
    a = _shot(["第一句。", "第二句。", "第三句。"], {})
    b = _shot(["收尾。"], {"visual": {"kind": "stat"}})
    rep = evaluate(_script(a, b), _plan(a, b))
    assert not rep["ok"]
    assert any(e["code"] == "V106" for e in rep["errors"])


def test_long_shot_is_no_longer_a_cut_gate():
    # 分镜点归 agent：单镜 9s 不再触发 V102/V103，四条不同的画面载体照常通过
    a = _shot(["一句。"], {"visual": {"kind": "stat"}})
    b = _shot(["二句。"], {"visual": {"kind": "compare"}})
    c = _shot(["三句。"], {"visual": {"kind": "chart"}})
    d = _shot(["四句。"], {"visual": {"kind": "keyword"}})
    rep = evaluate(_script(a, b, c, d), _plan(a, b, c, d), durations={"s01_0": 9.0}, strict=True)
    assert rep["ok"], rep["errors"]
    codes = {e["code"] for e in rep["errors"]} | {w["code"] for w in rep["warnings"]}
    assert "V102" not in codes and "V103" not in codes


def test_strict_promotes_missing_visual_to_error():
    a = _shot(["一句。"], {})
    rep = evaluate(_script(a), _plan(a), strict=True)
    assert not rep["ok"]
    assert any(e["code"] == "V101" for e in rep["errors"])


def test_three_same_kind_warns():
    shots = [_shot(["一句。"], {"visual": {"kind": "stat"}}) for _ in range(3)]
    rep = evaluate(_script(*shots), _plan(*shots))
    assert any(w["code"] == "V104" for w in rep["warnings"])


def test_scene_counts_as_visual():
    a = _shot(["一句。"], {"scene": {"kind": "gen:x:01"}})
    b = _shot(["一句。"], {"overlay": {"kind": "counter", "value": 1}})
    c = _shot(["一句。"], {"visual": {"kind": "stat"}})
    d = _shot(["一句。"], {"visual": {"kind": "compare"}})
    rep = evaluate(_script(a, b, c, d), _plan(a, b, c, d))
    assert not any(e["code"] == "V101" for e in rep["errors"] + rep["warnings"])


def test_sentence_coverage_counts_every_line():
    a = _shot(["第一句。", "第二句。"], {"visual": {"kind": "stat", "value": 3}})
    b = _shot(["第三句。"], {})
    rep = evaluate(_script(a, b), _plan(a, b))
    cov = rep["coverage"]
    assert cov["captionCount"] == 3
    assert cov["mappedSentences"] == 2
    assert not cov["allSentencesMapped"]
    assert cov["findings"][0]["id"] == "s02_0"


def test_purpose_control_mismatch_is_error():
    a = _shot(["一家涨了 72%。"], {"visual": {"kind": "stat", "value": 72}, "purpose": "real-comparison"})
    b = _shot(["一句。"], {"visual": {"kind": "compare"}, "purpose": "real-comparison"})
    c = _shot(["一句。"], {"visual": {"kind": "stat"}, "purpose": "provided-evidence"})
    d = _shot(["一句。"], {"visual": {"kind": "chart"}, "purpose": "provided-evidence"})
    rep = evaluate(_script(a, b, c, d), _plan(a, b, c, d))
    assert any(e["code"] == "V204" and e["shot"] == 1 for e in rep["errors"])
    assert not any(e["code"] == "V204" and e["shot"] == 2 for e in rep["errors"])


def test_late_subject_entry_strict_is_error():
    shot = _shot(["这一句讲一个很长的背景。"], {"visual": {"kind": "stat", "at": 0.7, "value": 9}})
    rep = evaluate(_script(shot), _plan(shot), durations={"s01_0": 4.0}, strict=True)
    assert any(e["code"] == "V203" for e in rep["errors"])


def test_repeated_target_is_warning_not_blocker():
    same = {"visual": {"kind": "stat", "title": "同一个", "value": 1}}
    shots = [_shot(["一句。"], same) for _ in range(3)]
    rep = evaluate(_script(*shots), _plan(*shots), strict=True)
    assert any(w["code"] == "V202" for w in rep["warnings"])
    assert not any(e["code"] == "V202" for e in rep["errors"])


def test_plan_lines_merges_render_shots_and_uses_anchor_visual():
    # 分镜点只由 plan.lines 决定：两幕合成一镜，画面跟随锚点镜
    a = _shot(["第一句。"], {"visual": {"kind": "stat", "value": 9}})
    b = _shot(["第二句。"], {"visual": {"kind": "quote"}})
    plan = _plan(a, b)
    plan["shots"][0]["lines"] = ["s01_0", "s02_0"]
    plan["shots"].pop()
    rep = evaluate(_script(a, b), plan)
    assert len(rep["shots"]) == 1
    assert rep["shots"][0]["shot"] == 1
    assert rep["shots"][0]["anchor"] == 1
    assert rep["coverage"]["mappedSentences"] == 2
    # 第二幕的 quote 没有被分到这一镜，不参与渲染，也不该报缺出处
    assert not any(w["code"] in ("V301", "V302") for w in rep["warnings"])
