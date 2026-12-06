# -*- coding: utf-8 -*-
"""立场维（P2-B5）：只报告、不进总分的向后兼容测试（不调 LLM）。"""
import json

import pytest

from tools.review_script import assess_stance, load_stance, verdict

GOOD_STANCE = {
    "thesis": "AI 训练真正的瓶颈不是算力，是数据质量",
    "counterpoint": "大家以为堆卡就能追上，其实垃圾数据喂得越多越偏",
    "why_now": "今年各家都在清数据，现在说这条才有用",
}

CLEAN_REVIEW = {
    "scores": {"hook": 4, "clarity": 4, "logic": 4, "tone": 4, "value": 4},
    "total": 20,
    "findings": [],
}


def test_full_stance_scores_high():
    out = assess_stance(GOOD_STANCE)
    assert out["score"] == 5
    assert out["max"] == 5
    assert out["findings"] == []
    assert out["counted_in_total"] is False


def test_missing_all_fields_scores_zero_with_p1_finding():
    out = assess_stance({})
    assert out["score"] == 0
    p1 = [f for f in out["findings"] if f["priority"] == "P1"]
    assert p1, "三字段全缺必须输出 P1 finding"
    assert "缺立场字段" in p1[0]["issue"]
    # 只报告：绝不能是 high，否则所有老片会被硬闸门一次卡死
    assert all(f["severity"] != "high" for f in out["findings"])


def test_thesis_that_only_restates_fact_caps_at_two():
    out = assess_stance({"thesis": "OpenAI 发布了 GPT-5"})
    assert out["score"] <= 2
    assert any("复述事实" in n for n in out["notes"])


def test_missing_thesis_but_has_counterpoint_scores_one():
    out = assess_stance({"counterpoint": "大家以为 X，其实 Y"})
    assert out["score"] == 1


def test_partial_stance_without_why_now_scores_four():
    out = assess_stance({
        "thesis": "AI 的瓶颈是数据，不是算力",
        "counterpoint": "大家以为堆卡能追上，其实数据脏了越练越偏",
    })
    assert out["score"] == 4


def test_old_script_without_stance_fields_loads_and_still_passes(tmp_path):
    script = tmp_path / "script.json"
    script.write_text(json.dumps(
        {"title": "老片", "shots": [{"lines": [{"text": "华为有台手机。"}]}]},
        ensure_ascii=False,
    ), encoding="utf-8")

    stance = load_stance(script)
    assert stance == {"thesis": "", "counterpoint": "", "why_now": ""}
    assert assess_stance(stance)["score"] == 0

    # 立场维 0 分不影响闸门：五维干净的稿子照旧通过
    ok, reasons = verdict(CLEAN_REVIEW, {"judge_pass": True}, 18)
    assert ok is True
    assert reasons == []


def test_script_draft_new_fields_are_optional_and_length_capped():
    from app.schemas import ScriptDraft

    old = ScriptDraft(title="老片", shots=[{"lines": [{"text": "一句"}]}])
    assert (old.thesis, old.counterpoint, old.why_now) == (None, None, None)

    new = ScriptDraft(
        title="新片",
        shots=[{"lines": [{"text": "一句"}]}],
        thesis="观点",
        counterpoint="大家以为 X，其实 Y",
        why_now="现在",
    )
    assert new.thesis == "观点"

    with pytest.raises(Exception):
        ScriptDraft(title="新片", shots=[{"lines": [{"text": "一句"}]}], thesis="字" * 61)
