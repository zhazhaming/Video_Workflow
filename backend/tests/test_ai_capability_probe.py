# -*- coding: utf-8 -*-
"""AI 能力实测探针的确定性部分（不联网）。"""
from tools.ai_capability_probe import CJK, COUNT_TEXT, NEEDLES, build_memory_text


def test_count_text_has_100_chinese_chars():
    assert len(CJK.findall(COUNT_TEXT)) == 100


def test_memory_inserts_three_needles_at_10_50_90():
    text, marks = build_memory_text("甲" * 1000, 1000)
    assert len(marks) == 3
    assert [m["ratio"] for m in marks] == [0.1, 0.5, 0.9]
    for m in marks:
        assert m["needle"] in text
    assert len(text) == 1000 + sum(len(m["needle"]) for m in marks)


def test_needles_have_question_and_pattern():
    assert len(NEEDLES) == 3
    for _key, _needle, question, pattern in NEEDLES:
        assert question
        assert pattern
