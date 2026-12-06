# -*- coding: utf-8 -*-
"""review_script 的纯逻辑测试（不调 LLM）。"""
from tools.review_script import measure, normalize, verdict


LINES = [
    {"id": "s01_0", "shot": 1, "text": "华为有台手机，芯片是 7 纳米。"},
    {"id": "s01_1", "shot": 1, "text": "造芯片的机器，叫光刻机。"},
    {"id": "s02_0", "shot": 2, "text": "最先进的那台，华为偏偏买不到。"},
]


def test_normalize_drops_findings_with_fake_quotes():
    raw = {
        "scores": {"hook": 3, "clarity": 2, "logic": 3, "tone": 4, "value": 3},
        "findings": [
            {"line_id": "s01_0", "quote": "芯片是 7 纳米", "severity": "high",
             "issue": "裸数", "fix": "补换算"},
            {"line_id": "s01_0", "quote": "这句台词不存在", "severity": "high",
             "issue": "编的", "fix": "无"},
        ],
    }
    out = normalize(raw, LINES)
    assert out["total"] == 15
    assert len(out["findings"]) == 1
    assert out["invalid_quotes"] == 1
    assert out["findings"][0]["severity"] == "high"


def test_verdict_fails_on_low_dimension_and_high_finding():
    review = {
        "scores": {"hook": 4, "clarity": 2, "logic": 4, "tone": 4, "value": 4},
        "total": 18,
        "findings": [{"severity": "high", "line_id": "s01_0"}],
    }
    ok, reasons = verdict(review, None, 18)
    assert ok is False
    assert any("讲清" in r for r in reasons)
    assert any("high" in r for r in reasons)


def test_verdict_passes_clean_review():
    review = {
        "scores": {"hook": 4, "clarity": 4, "logic": 4, "tone": 4, "value": 4},
        "total": 20,
        "findings": [],
    }
    ok, reasons = verdict(review, {"judge_pass": True}, 18)
    assert ok is True
    assert reasons == []


def test_measure_flags_short_window_and_question_ending():
    m = measure(LINES)
    assert m["lines"] == 3
    assert m["has_number_in_head"] is True
    assert m["ending_question"] is False
    assert m["over_20_chars"] == []


# ---------- 行宽闸门（2026-11-26）：>28 硬拦，20~28 只提示 ----------

_CLEAN = {
    "scores": {"hook": 4, "clarity": 4, "logic": 4, "tone": 4, "value": 4},
    "total": 20,
    "findings": [],
}


def test_verdict_blocks_line_over_hard_limit():
    m = {"over_20_chars": [{"line_id": "s01_0", "chars": 31, "text": "x" * 31}]}
    ok, reasons = verdict(_CLEAN, {"judge_pass": True}, 18, m)
    assert ok is False
    assert any("超过 28 字" in r for r in reasons)


def test_verdict_allows_soft_over20():
    m = {"over_20_chars": [{"line_id": "s01_0", "chars": 24, "text": "x" * 24}]}
    ok, reasons = verdict(_CLEAN, {"judge_pass": True}, 18, m)
    assert ok is True
    assert reasons == []


def test_verdict_offline_still_blocks_hard_line():
    m = {"over_20_chars": [{"line_id": "s01_0", "chars": 30, "text": "x" * 30}]}
    ok, reasons = verdict(None, None, 18, m)
    assert ok is False
    assert any("超过 28 字" in r for r in reasons)
