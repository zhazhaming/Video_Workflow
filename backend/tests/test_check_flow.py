# -*- coding: utf-8 -*-
"""逻辑链闸门 check_flow：确定性预检 + judge 结果判定（不联网，judge 结果直接喂 evaluate）。"""
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from tools.check_flow import deterministic_checks, evaluate  # noqa: E402


def _lines(*texts):
    return [{"id": f"s{i:02d}_0", "shot": i, "text": t} for i, t in enumerate(texts, start=1)]


def test_duplicate_line_detected():
    lines = _lines("这个工具省一半时间。", "后面一句正常推进。", "这个工具省一半时间。")
    warns = deterministic_checks(lines)
    assert any(w["code"] == "duplicate_line" for w in warns)


def test_weak_link_detected_but_warning_only():
    lines = _lines("芯片是光刻机造的。", "昨天菜市场白菜三块钱一斤。")
    warns = deterministic_checks(lines)
    assert any(w["code"] == "weak_link" for w in warns)


def test_connected_lines_no_weak_link():
    lines = _lines("光刻机用光画电路。", "但光刻机被禁运了。")  # 有转折词接住
    warns = deterministic_checks(lines)
    assert not any(w["code"] == "weak_link" for w in warns)


def test_evaluate_high_jump_fails():
    judge = {"jumps": [{"after": "s03_0", "severity": "high", "reason": "话题突变"}],
             "ungrounded": [], "order_problems": [], "coherence_score": 4}
    issues = evaluate(_lines("a", "b", "c"), judge)
    assert any(i["code"] == "flow_jump_high" for i in issues)


def test_evaluate_two_mid_jumps_fail():
    judge = {"jumps": [{"after": "s02_0", "severity": "mid", "reason": "生硬"},
                       {"after": "s05_0", "severity": "mid", "reason": "生硬"}],
             "ungrounded": [], "order_problems": [], "coherence_score": 3}
    issues = evaluate(_lines(*["x"] * 6), judge)
    assert any(i["code"] == "flow_jumps_many" for i in issues)


def test_evaluate_ungrounded_and_low_score_fail():
    judge = {"jumps": [], "ungrounded": [{"line": "s02_0", "concept": "EUV", "reason": "没铺垫"},
                                         {"line": "s04_0", "concept": "良率", "reason": "没铺垫"}],
             "order_problems": ["第2步在第1步前出现"], "coherence_score": 2}
    issues = evaluate(_lines(*["x"] * 5), judge)
    codes = {i["code"] for i in issues}
    assert "concept_ungrounded" in codes and "flow_order" in codes and "coherence_low" in codes


def test_evaluate_clean_passes():
    judge = {"jumps": [], "ungrounded": [], "order_problems": [], "coherence_score": 4}
    assert evaluate(_lines("a", "b", "c"), judge) == []
    # judge 未执行（None）不产生 issue（offline 由 CLI 控制）
    assert evaluate(_lines("a", "b", "c"), None) == []
