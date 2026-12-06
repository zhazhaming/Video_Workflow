# -*- coding: utf-8 -*-
"""组件动效闸门：少动作 / 未知动作 / 连续同类。"""
from tools.check_motion_variety import check, load_catalog


def _plan(shots):
    return {"shots": [{"motion": m, "plan": {"visual": {"kind": "chart"}}} for m in shots]}


def test_too_few_motions():
    r = check(_plan([["pop-in"]]), load_catalog())
    assert any(i["code"] == "too_few_motions" for i in r["issues"])


def test_unknown_motion():
    r = check(_plan([["pop-in", "not-a-real-motion"]] * 6), load_catalog())
    assert any(i["code"] == "unknown_motion" for i in r["issues"])


def test_valid_plan_passes():
    shots = [
        ["row-stagger", "count-up", "bar-grow"],
        ["pop-in", "count-up", "highlight-sweep"],
        ["playhead-sweep", "line-draw"],
        ["pop-in", "count-up", "highlight-sweep"],
        ["row-stagger", "split-merge", "count-up"],
        ["pop-in", "highlight-sweep", "count-up"],
        ["orbit", "pop-in", "line-draw"],
    ]
    r = check(_plan(shots), load_catalog())
    assert r["p0"] == 0
    assert r["distinct_motions"] >= 6


def test_same_category_streak_is_p1():
    shots = [["pop-in", "highlight-sweep"]] * 3 + [["count-up", "bar-grow"]] * 3
    r = check(_plan(shots), load_catalog())
    assert any(i["code"] == "same_category_streak" for i in r["issues"])
