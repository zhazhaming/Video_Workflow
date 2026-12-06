# -*- coding: utf-8 -*-
"""单句时长闸门测试。"""
import importlib.util
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location("check_sentence_length",
                                               BACKEND / "tools" / "check_sentence_length.py")
csl = importlib.util.module_from_spec(_spec)
sys.modules["check_sentence_length"] = csl
_spec.loader.exec_module(csl)


def _script(texts):
    return {"title": "t", "shots": [{"lines": [{"text": t} for t in texts]}]}


def test_short_lines_pass():
    res = csl.analyze(_script(["第一句话。", "第二句话。"]), {"s01_0": 2.0, "s01_1": 2.5}, 4.5, 6.0)
    assert res["p0"] == [] and res["p1"] == []


def test_over_soft_is_p1():
    res = csl.analyze(_script(["这一句话有点长但还可以接受。"]), {"s01_0": 5.0}, 4.5, 6.0)
    assert len(res["p1"]) == 1 and res["p0"] == []


def test_over_hard_is_p0():
    res = csl.analyze(_script(["这一句话实在是太长了。"]), {"s01_0": 6.8}, 4.5, 6.0)
    assert len(res["p0"]) == 1


def test_chars_over_28_is_p0_even_without_durations():
    long_text = "这是一个非常长的句子" * 4  # 40 字
    res = csl.analyze(_script([long_text]), {}, 4.5, 6.0)
    assert len(res["p0"]) == 1
    assert res["p0"][0]["chars"] > 28


def test_estimated_when_no_durations():
    res = csl.analyze(_script(["大约十个字的一句话。"]), {}, 4.5, 6.0)
    assert res["rows"][0]["measured"] is False
    assert res["rows"][0]["secs"] > 0


def test_split_hint_prefers_comma():
    hint = csl._split_hint("前半句写得比较长，后半句也不短。")
    assert "断开" in hint


def test_split_hint_says_no_cut_point():
    hint = csl._split_hint("完全没有任何标点的一个特别长的句子")
    assert "没有明显切点" in hint
