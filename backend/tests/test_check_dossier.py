# -*- coding: utf-8 -*-
"""调研证据闸门 check_dossier：v2 结构校验、kind 数量硬线、机制卡数字溯源。"""
import json
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from tools.check_dossier import audit, check_mechanism_sources  # noqa: E402


def _node(nid, kind, title="节点", what="内容", why="原因", url="https://example.com", **extra):
    d = {"id": nid, "kind": kind, "year": "2026", "title": title, "what": what,
         "why": why, "sources": [{"title": "来源", "url": url}]}
    d.update(extra)
    return d


def _research(nodes, topic="测试选题", as_of="2026-11-22"):
    return {"topic": topic, "as_of": as_of, "nodes": nodes}


def _full_nodes():
    return [
        _node("n1", "number", "市场规模", "2026 年市场规模 4500 亿美元"),
        _node("n2", "number", "增速", "同比增长 1.08%"),
        _node("n3", "number", "用户量", "用户突破 3 亿"),
        _node("n4", "case", "案例", "某厂用它一天处理 10 万页文档，人力省 80%"),
        _node("n5", "quote", "创始人访谈", "逐字引语",
              quote="我们头一年差点发不出工资", who="创始人张某"),
        _node("n6", "anchor", "反差", "号称全自动，实际一半流程要人盯"),
        _node("n7", "number", "成本", "单价 0.5 美元一页"),
        _node("n8", "anchor", "对比", "同类工具贵 3 倍"),
    ]


def test_valid_v2_passes(tmp_path):
    p = tmp_path / "research.json"
    p.write_text(json.dumps(_research(_full_nodes()), ensure_ascii=False), encoding="utf-8")
    result = audit(p)
    assert result["pass"], [i["msg"] for i in result["issues"]]
    assert result["stats"]["by_kind"] == {"number": 4, "case": 1, "quote": 1, "anchor": 2}


def test_missing_v2_fields_fail(tmp_path):
    p = tmp_path / "research.json"
    # 旧 v1 格式：没有 as_of/id/kind
    v1 = {"topic": "旧格式", "nodes": [
        {"year": "2026", "title": "t", "what": "w", "sources": [{"title": "s", "url": "u"}]}
    ] * 8}
    p.write_text(json.dumps(v1, ensure_ascii=False), encoding="utf-8")
    result = audit(p)
    codes = {i["code"] for i in result["issues"]}
    assert not result["pass"]
    assert "as_of_missing" in codes
    assert "node_id_missing" in codes
    assert "node_kind_missing" in codes
    assert "kind_number_few" in codes
    assert "kind_quote_few" in codes


def test_quote_node_requires_verbatim(tmp_path):
    nodes = _full_nodes()
    nodes[4].pop("who")
    p = tmp_path / "research.json"
    p.write_text(json.dumps(_research(nodes), ensure_ascii=False), encoding="utf-8")
    result = audit(p)
    assert any(i["code"] == "quote_incomplete" for i in result["issues"])


def test_mechanism_number_traced_to_research(tmp_path):
    mech = {"phenomenon": "市场规模 4500 亿美元", "steps": [{"name": "a", "what": "增速 1.08%"}]}
    research = _research(_full_nodes())
    assert check_mechanism_sources(mech, research) == []

    mech_bad = {"phenomenon": "收入 9999 亿", "steps": []}
    issues = check_mechanism_sources(mech_bad, research)
    assert any(i["code"] == "mechanism_fact_unverified" for i in issues)


def test_mechanism_absent_is_warning_not_issue(tmp_path):
    p = tmp_path / "research.json"
    p.write_text(json.dumps(_research(_full_nodes()), ensure_ascii=False), encoding="utf-8")
    result = audit(p, tmp_path / "mechanism.json")
    assert result["pass"]
    assert any(w["code"] == "mechanism_absent" for w in result["warnings"])
