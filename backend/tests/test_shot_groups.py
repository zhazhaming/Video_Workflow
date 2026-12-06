# -*- coding: utf-8 -*-
"""分镜点唯一入口：plan.shots[i].lines 显式声明台词范围（连续、无重叠、全覆盖）。"""
from __future__ import annotations

import pytest

from app.services.shot_groups import plan_spans, script_spans


def _script(n: int) -> dict:
    return {"shots": [{"lines": [{"text": f"第 {i} 句"}]} for i in range(1, n + 1)]}


def _plan(*spans):
    return {"shots": [{"lines": list(lines), "plan": {"camera": "push"}} for lines in spans]}


def test_one_shot_per_beat():
    spans = plan_spans(_script(3), _plan(["s01_0"], ["s02_0"], ["s03_0"]))
    assert [s["lines"][0]["id"] for s in spans] == ["s01_0", "s02_0", "s03_0"]
    assert [s["anchor"] for s in spans] == [0, 1, 2]


def test_merged_span_uses_first_beat_as_anchor():
    spans = plan_spans(_script(3), _plan(["s01_0", "s02_0", "s03_0"]))
    assert len(spans) == 1
    assert [ln["id"] for ln in spans[0]["lines"]] == ["s01_0", "s02_0", "s03_0"]
    assert spans[0]["anchor"] == 0


def test_missing_lines_is_error():
    plan = {"shots": [{"plan": {"camera": "push"}}]}
    with pytest.raises(ValueError, match="缺 lines"):
        plan_spans(_script(1), plan)


def test_uncovered_lines_is_error():
    with pytest.raises(ValueError, match="未覆盖"):
        plan_spans(_script(2), _plan(["s01_0"]))


def test_non_contiguous_lines_is_error():
    with pytest.raises(ValueError, match="连续"):
        plan_spans(_script(2), _plan(["s02_0", "s01_0"]))


def test_unknown_line_id_is_error():
    with pytest.raises(ValueError, match="未知台词"):
        plan_spans(_script(1), _plan(["s01_9"]))


def test_script_spans_fallback_is_one_shot_per_beat():
    spans = script_spans(_script(2))
    assert [ln["id"] for s in spans for ln in s["lines"]] == ["s01_0", "s02_0"]
