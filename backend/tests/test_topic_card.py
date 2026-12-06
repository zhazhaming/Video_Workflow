# -*- coding: utf-8 -*-
"""topic_card 入口契约：一句话 → 选题卡（离线、纯 stdlib）。

覆盖任务要求的 5 条核心行为，另加禁区优先级、--file 模式、词表防漂移：
好 brief 出土卡 / 空 brief 退出码 2 / 无数字无实体判 false / 有数字判 true / --out 落盘。
"""
import ast
import json
from pathlib import Path

from tools import topic_card

HOTSPOT = Path(__file__).resolve().parents[1] / "app" / "services" / "hotspot.py"

GOOD = "今天 OpenAI 发布 GPT-5.2，训练成本 5 亿美元，比上代便宜 30%"
VAGUE = "最近感觉大家都在聊那件事"


def test_good_brief_yields_full_card():
    card = topic_card.build_card(GOOD)
    assert list(card) == list(topic_card.CARD_KEYS), "字段名/顺序要和任务契约一致"
    assert card["worth_doing"] is True
    assert card["who"] == "OpenAI"
    assert card["opening_number"] == "5亿美元", "金额档应优先于百分比"
    assert card["what_happened"] == "OpenAI 发布 GPT-5.2"
    assert "今天" in card["why_now"]
    assert "钱包账" in card["why_audience_cares"]
    assert card["pid_suggest"] and card["pid_suggest"].isascii()
    assert card["reason"].startswith("可做")


def test_empty_brief_exit_code_2(capsys):
    assert topic_card.main(["--brief", "   "]) == 2
    payload = json.loads(capsys.readouterr().out)
    assert "error" in payload


def test_no_args_exit_code_2(capsys):
    assert topic_card.main([]) == 2
    assert "error" in json.loads(capsys.readouterr().out)


def test_no_number_no_entity_is_rejected(capsys):
    card = topic_card.build_card(VAGUE)
    assert card["worth_doing"] is False
    assert card["reason"] == "既无数字也无实体，做不出开场数字"

    # 退出码 0：判 false 也是成功产出，不是输入错误
    assert topic_card.main(["--brief", VAGUE, "--json"]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert payload["worth_doing"] is False


def test_number_only_brief_is_doable_and_lists_gaps():
    card = topic_card.build_card("一家公司把 100 万条数据压缩到 3 天")
    assert card["worth_doing"] is True
    assert card["opening_number"] == "100万"
    assert "缺「谁」，需要 research 阶段补" in card["reason"]
    assert "待补" in card["reason"]


def test_banned_word_beats_number_and_entity():
    card = topic_card.build_card("今天 A股 大涨，某公司市值到 5000 亿美元")
    assert card["worth_doing"] is False
    assert "命中禁区词" in card["reason"]
    assert "大涨" in card["reason"]


def test_banned_medical_diagnosis_is_rejected():
    card = topic_card.build_card("AI 医疗诊断准确率到了 95%")
    assert card["worth_doing"] is False
    assert "诊断" in card["reason"]


def test_out_writes_card_json(tmp_path, capsys):
    out = tmp_path / "nested" / "card.json"
    assert topic_card.main(["--brief", GOOD, "--out", str(out)]) == 0
    assert capsys.readouterr().out == "", "只给 --out 时应当安静落盘"
    data = json.loads(out.read_text(encoding="utf-8"))
    assert list(data) == list(topic_card.CARD_KEYS)
    assert data["worth_doing"] is True
    assert data["opening_number"] == "5亿美元"


def test_file_mode_reads_first_meaningful_line(tmp_path, capsys):
    brief_md = tmp_path / "brief.md"
    brief_md.write_text(
        "# 选题候选\n\n- 本周 DeepSeek 把 API 价格降到 1 折，100 万 token 只要 2 元\n",
        encoding="utf-8",
    )
    assert topic_card.main(["--file", str(brief_md), "--json"]) == 0
    card = json.loads(capsys.readouterr().out)
    assert card["brief"].startswith("本周 DeepSeek")
    assert card["who"] == "DeepSeek"
    assert card["worth_doing"] is True


def test_missing_file_exit_code_2(tmp_path, capsys):
    missing = tmp_path / "nope.md"
    assert topic_card.main(["--file", str(missing)]) == 2
    assert "文件不存在" in json.loads(capsys.readouterr().out)["error"]


def _hotspot_block_rules():
    tree = ast.parse(HOTSPOT.read_text(encoding="utf-8"))
    for node in tree.body:
        if isinstance(node, ast.Assign) and len(node.targets) == 1:
            target, value = node.targets[0], node.value
        elif isinstance(node, ast.AnnAssign):
            target, value = node.target, node.value
        else:
            continue
        if isinstance(target, ast.Name) and target.id == "BLOCK_RULES" and value is not None:
            return [tuple(ast.literal_eval(elt) for elt in item.elts) for item in value.elts]
    return None


def test_ban_rules_mirror_hotspot():
    """淘汰词表与 hotspot 共用一份数据；这里用 ast 读源文件，不 import backend/app。"""
    rules = _hotspot_block_rules()
    assert rules, "hotspot.py 里找不到 BLOCK_RULES"
    assert list(topic_card.BAN_RULES) == rules, "BAN_RULES 与 hotspot.BLOCK_RULES 漂移了"


def test_extra_ban_rules_do_not_duplicate_base_words():
    base = {w for pattern, _cat in topic_card.BAN_RULES for w in pattern.split("|")}
    extra = {w for pattern, _cat in topic_card.EXTRA_BAN_RULES for w in pattern.split("|")}
    assert not (base & extra), f"同一禁用词重复登记，命中报词会不确定：{base & extra}"
