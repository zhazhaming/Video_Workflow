# -*- coding: utf-8 -*-
"""facts_audit v2 增量行为：k/w 后缀、中文数字、evidence 句级溯源、锚定词收紧。"""
import json
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from tools.facts_audit import audit, extract_numbers, numeric_value  # noqa: E402
from tools.check_explain import ANCHOR_WORDS, _has_any, check  # noqa: E402


def _lines(texts, evidences=None):
    shots, idx = [], 0
    sizes = [max(1, len(texts) // 2), len(texts) - max(1, len(texts) // 2)]
    for si, size in enumerate(sizes, start=1):
        lines = []
        for _ in range(size):
            if idx >= len(texts):
                break
            line = {"text": texts[idx]}
            if evidences and evidences[idx]:
                line["evidence"] = evidences[idx]
            lines.append(line)
            idx += 1
        shots.append({"lines": lines})
    return {"title": "t", "shots": shots}


def test_k_w_suffix_extraction():
    assert "16.5k" in extract_numbers("星标 16.5k")
    assert "204,710" in extract_numbers("星标 204,710")
    assert extract_numbers("K70 Pro 和 5G，A18 芯片") == []  # 型号不误报


def test_chinese_numerals():
    assert "二十万" in extract_numbers("员工二十万人")
    assert "三点五亿" in extract_numbers("营收三点五亿")
    assert extract_numbers("千万别买，万万没想到，亿万富豪") == []  # 习语不误报
    assert numeric_value("三点五亿") == 3.5e8
    assert numeric_value("两点五万") == 25_000


def test_evidence_scoped_match(tmp_path):
    research = {"topic": "t", "as_of": "2026-11-22", "nodes": [
        {"id": "n1", "kind": "number", "title": "规模",
         "what": "2026 年市场规模 4500 亿美元，同比增长 1.08%",
         "sources": [{"title": "s", "url": "https://a"}]},
        {"id": "n2", "kind": "number", "title": "用户",
         "what": "用户突破 3 亿",
         "sources": [{"title": "s", "url": "https://b"}]},
    ]}
    script = _lines(
        ["市场规模 4500 亿美元。", "用户突破 5 亿。"],
        ["n1", "n1"],  # 第二句的数字只在 n2 里有 → evidence_mismatch
    )
    sp = tmp_path / "script.json"
    rp = tmp_path / "research.json"
    sp.write_text(json.dumps(script, ensure_ascii=False), encoding="utf-8")
    rp.write_text(json.dumps(research, ensure_ascii=False), encoding="utf-8")
    result = audit(sp, rp)
    by_line = {it["line_id"]: it for it in result["items"]}
    assert by_line["s01_0"]["status"] == "verified"        # 数字在引用节点里
    assert by_line["s01_0"]["evidence"] == "n1"
    assert by_line["s02_0"]["status"] == "evidence_mismatch"  # 引错节点
    assert result["summary"]["evidence_mismatch"] == 1


def test_evidence_broken_ref(tmp_path):
    research = {"topic": "t", "nodes": [
        {"id": "n1", "kind": "number", "title": "a", "what": "收入 100 亿",
         "sources": [{"title": "s", "url": "https://a"}]}]}
    script = _lines(["收入 100 亿。"], ["n9"])  # n9 不存在
    sp, rp = tmp_path / "s.json", tmp_path / "r.json"
    sp.write_text(json.dumps(script, ensure_ascii=False), encoding="utf-8")
    rp.write_text(json.dumps(research, ensure_ascii=False), encoding="utf-8")
    result = audit(sp, rp)
    assert result["summary"]["evidence_broken"] == ["n9"]


def test_non_numeric_evidence_content_match(tmp_path):
    research = {"topic": "t", "nodes": [
        {"id": "n1", "kind": "case", "title": "案例",
         "what": "某公司用流水线把交付周期从两周压到一天",
         "sources": [{"title": "s", "url": "https://a"}]}]}
    script = _lines(["交付周期从两周压到一天。"], ["n1"])
    sp, rp = tmp_path / "s.json", tmp_path / "r.json"
    sp.write_text(json.dumps(script, ensure_ascii=False), encoding="utf-8")
    rp.write_text(json.dumps(research, ensure_ascii=False), encoding="utf-8")
    result = audit(sp, rp)
    assert result["items"][0]["status"] == "verified"


# ---- check_explain 锚定词收紧（M5） ----

def test_anchor_words_no_false_positive_from_common_words():
    # 「第一反应」「才能」不再当锚定词
    assert not _has_any("这是好多人的第一反应", ANCHOR_WORDS)
    assert not _has_any("这样我们才能理解", ANCHOR_WORDS)
    assert _has_any("平均每天 28 亿", ANCHOR_WORDS)
    assert _has_any("只有 3 家能做", ANCHOR_WORDS)
