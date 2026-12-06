# -*- coding: utf-8 -*-
"""token_stats 的确定性部分（真实 tokenizer，不联网）。"""
from tools.token_stats import tokenize


def test_tokens_reconstruct_text():
    text = "人工智能正在改变我们的工作方式"
    result = tokenize(text)
    assert result["token_count"] == len(result["tokens"])
    assert "".join(result["tokens"]) == text
    assert result["token_count"] > 0


def test_cjk_count_and_ratio():
    text = "人工智能正在改变我们的工作方式"
    result = tokenize(text)
    assert result["chars"] == 15
    assert result["cjk_chars"] == 15
    assert result["tokens_per_cjk_char"] is not None
    assert result["tokens_per_cjk_char"] > 0


def test_english_has_tokens():
    result = tokenize("AI is changing the way we work")
    assert result["token_count"] > 0
    assert "".join(result["tokens"]) == "AI is changing the way we work"
