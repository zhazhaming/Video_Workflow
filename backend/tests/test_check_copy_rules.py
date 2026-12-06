# -*- coding: utf-8 -*-
"""文案留存闸门测试：开场承诺 / 术语解释（含「星」语境）/ 结尾可带走 / CLI 退出码。

按 test_facts_audit.py 的写法用 importlib 按路径加载 tools 脚本。
本模块不用 dataclass，所以不需要额外 sys.modules 注册；helper 里仍注册一次，保持通用。
"""
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]


def _load(name, filename):
    spec = importlib.util.spec_from_file_location(name, BACKEND / "tools" / filename)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


spec = _load("check_copy_rules", "check_copy_rules.py")


def _script(*texts):
    """一句话一行的最小 script。"""
    return {"title": "t", "shots": [{"lines": [{"text": t} for t in texts]}]}


def _by_rule(result, rule):
    return [f for f in result["findings"] if f["rule"] == rule]


def _write(tmp_path, script, name="script.json"):
    p = tmp_path / name
    p.write_text(json.dumps(script, ensure_ascii=False), encoding="utf-8")
    return p


GOOD = _script(
    "这能帮你省下 3 小时，看完你就能自己上手。",
    "我们打开 T3 Code，第一步装服务端，第二步连手机。",
    "token 就是词块，也就是模型的最小单位。",
    "最后，打开 T3 Code 试一下，要自由就自己搭，要省心就用现成的。",
)


def test_sentences_keep_ids_and_end_mark():
    sents = spec.sentences_of(_script("第一句？第二句。"))
    assert [s["id"] for s in sents] == ["s01_0", "s01_0.2"]
    assert sents[0]["end"] == "？" and sents[1]["end"] == "。"


def test_good_script_passes_all_rules():
    result = spec.analyze(GOOD)
    assert result["summary"]["P0"] == 0
    assert result["summary"]["P1"] == 0
    assert result["findings"] == []


def test_legacy_string_lines_are_checked():
    script = {"title": "t", "shots": [{"lines": [
        "9 个月，6 万多人给它点了星。",
        "它到底是个啥？",
        "所以它很火。",
    ]}]}
    result = spec.analyze(script)
    assert result["sentences"] == 3
    assert _by_rule(result, "R1")


def test_opening_promise_in_second_sentence_passes():
    result = spec.analyze(_script("先说个事。", "看完你就能自己搭。", "就这么简单。"))
    assert not _by_rule(result, "R1")


def test_opening_numbers_only_is_p0():
    # 数字 + 反差，但没有「你能得到什么」
    result = spec.analyze(_script(
        "9 个月，6 万多人给它点了星。",
        "但它到底是个啥？",
        "所以它很火。",
        "打开 T3 Code 试一下。",
    ))
    r1 = _by_rule(result, "R1")
    assert len(r1) == 1 and r1[0]["level"] == "P0"
    assert r1[0]["sentence_ids"] == ["s01_0", "s01_1", "s01_2"]
    assert r1[0]["text"] and "建议" not in r1[0]  # 原文与建议分字段
    assert "看完你就能" in r1[0]["suggest"]


def test_term_explained_same_or_neighbor_sentence():
    result = spec.analyze(_script(
        "token 也就是词块。",
        "先看 GMV。",
        "简单说，GMV 就是成交总额。",
        "打开 T3 Code 试一下。",
    ))
    assert not _by_rule(result, "R2")
    # 明细里保留解释来源，便于人判「解释信号是否串台」
    assert all(t["explained_by"] for t in result["terms"] if t["term"] in ("token", "GMV"))


def test_single_unexplained_term_is_p1():
    result = spec.analyze(_script(
        "这套私域打法很成熟。",
        "打开 T3 Code 试一下。",
        "用完就知道。",
    ))
    r2 = _by_rule(result, "R2")
    assert len(r2) == 1 and r2[0]["level"] == "P1"
    assert r2[0]["term"] == "私域" and r2[0]["sentence_ids"] == ["s01_0"]


def test_three_unexplained_terms_is_p0():
    result = spec.analyze(_script(
        "先赋能中台，再做闭环。",
        "数据落盘，再看水位。",
        "打开 T3 Code 试一下。",
    ))
    r2 = _by_rule(result, "R2")
    assert len(r2) >= 3
    assert all(f["level"] == "P0" for f in r2)  # 密度过高整体升级
    assert "密度过高" in r2[0]["msg"]


def test_star_only_counts_in_high_star_context():
    hit = spec.analyze(_script("这一年它涨到 16.5k 星。", "打开 T3 Code 试一下。"))
    assert [f["term"] for f in _by_rule(hit, "R2")] == ["星"]

    sky = spec.analyze(_script("夜里星星很亮。", "打开 T3 Code 试一下。"))
    assert not _by_rule(sky, "R2")


def test_ending_takeaway_variants_pass():
    for ending in (
        "打开 T3 Code 试一下。",
        "要省心就用现成的，要自由就自己搭。",
        "先装服务端，再连手机。",
        "第一步装服务端，第二步连手机。",
    ):
        result = spec.analyze(_script("这能帮你省下 3 小时。", "先看 total。", ending))
        assert not _by_rule(result, "R3"), ending


def test_ending_only_cta_is_p0():
    result = spec.analyze(_script(
        "这能帮你省下 3 小时。",
        "今天讲完了。",
        "觉得有用就点赞关注收藏。",
    ))
    r3 = _by_rule(result, "R3")
    assert len(r3) == 1 and r3[0]["level"] == "P0"
    assert "只有点赞/关注/收藏" in r3[0]["msg"]


def test_ending_empty_question_is_p0():
    result = spec.analyze(_script(
        "这能帮你省下 3 小时。",
        "今天讲完了。",
        "你觉得呢？",
    ))
    r3 = _by_rule(result, "R3")
    assert len(r3) == 1 and "空提问" in r3[0]["msg"]


def test_cli_strict_exit_and_json(tmp_path):
    bad = _write(tmp_path, _script(
        "9 个月，6 万多人给它点了星。",
        "它到底是个啥。",
        "所以它很火。",
        "先赋能中台。",
        "数据落盘。",
        "大家觉得呢？",
    ))
    out = tmp_path / "copy.json"
    p = subprocess.run(
        [sys.executable, "-X", "utf8", str(BACKEND / "tools" / "check_copy_rules.py"),
         "--script", str(bad), "--strict", "--json", str(out)],
        capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert p.returncode == 1, p.stdout + p.stderr
    data = json.loads(out.read_text(encoding="utf-8"))
    assert data["summary"]["P0"] >= 2
    assert {f["rule"] for f in data["findings"]} >= {"R1", "R3"}

    good = _write(tmp_path, GOOD, "good.json")
    p2 = subprocess.run(
        [sys.executable, "-X", "utf8", str(BACKEND / "tools" / "check_copy_rules.py"),
         "--script", str(good), "--strict"],
        capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert p2.returncode == 0, p2.stdout + p2.stderr


def test_cli_missing_input_reports_error(tmp_path):
    p = subprocess.run(
        [sys.executable, "-X", "utf8", str(BACKEND / "tools" / "check_copy_rules.py"),
         "--script", str(tmp_path / "nope.json")],
        capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert p.returncode == 2 and "输入错误" in p.stdout
