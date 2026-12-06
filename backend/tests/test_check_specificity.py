# -*- coding: utf-8 -*-
"""具体性闸门测试：具体名词启发式、切句、15 秒窗口、连续无动作、人称计数、CLI 退出码。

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


spec = _load("check_specificity", "check_specificity.py")


def _write(tmp_path, script, name="script.json"):
    p = tmp_path / name
    p.write_text(json.dumps(script, ensure_ascii=False), encoding="utf-8")
    return p


def _rules(result, rule):
    return [f for f in result["findings"] if f["rule"] == rule]


# 三句都有具体名词 + 动作动词 + 人称 → 各窗口都达标
GOOD = {"title": "t", "shots": [{"lines": [
    {"text": "我买了 3 台 GPU，花了 2 万块。"},
    {"text": "你拆开机器，换了 2 个风扇。"},
    {"text": "我们停掉旧服务，省下 8000 元。"},
]}]}

# 首句有具体名词，其余 5 句全是空话；3 幕 → 人称 2 次 < 幕数
BAD = {"title": "t", "shots": [
    {"lines": [
        {"text": "AI 是这一轮最大的趋势，很多人都这么说。"},
        {"text": "它正在改变每一个行业的工作方式，没有人例外。"},
    ]},
    {"lines": [
        {"text": "我们也要跟着一起变化，不然就会掉队。"},
        {"text": "这些东西听起来很厉害，但说不清细节。"},
    ]},
    {"lines": [
        {"text": "大家都在讨论它，好像明天就到来了。"},
        {"text": "未来还会更快，快到我们来不及准备。"},
    ]},
]}


def test_split_sentences():
    assert spec.split_sentences("第一句。第二句！第三句？；") == ["第一句", "第二句", "第三句"]
    assert spec.split_sentences("") == []


def test_concrete_noun_heuristics():
    # 带单位数字 / 拉丁专名 / 「」引用 / 机构后缀 四条启发式都命中
    got = spec.concrete_nouns("Llama 3 读过 15.6 万亿个 token，《幻觉》和「套模式」是术语，一家公司赔了 812 加元。")
    kinds = {n["kind"] for n in got}
    tokens = [n["token"] for n in got]
    assert {"unit-number", "latin-name", "quoted", "org"} <= kinds
    assert "Llama 3" in tokens and "812 加元" in tokens
    # 纯抽象句抓不到
    assert spec.concrete_nouns("它给所有候选打分，选概率最高的。") == []


def test_action_verb_and_pronoun_count():
    assert spec.has_action_verb("我拆了它") is True
    assert spec.has_action_verb("它像懂，其实在套模式。") is False
    # 「我们」只算一次，不会因为含「我」被重复计数
    assert spec.count_pronouns("我们你") == 2
    assert spec.count_pronouns("我们") == 1
    assert spec.count_pronouns("它很好") == 0


def test_good_script_passes():
    result = spec.analyze(GOOD)
    assert result["summary"]["P0"] == 0
    assert result["summary"]["P1"] == 0
    assert all(w["ok"] for w in result["windows"])
    assert result["counts"]["concrete_nouns"] >= 4


def test_thin_script_hits_window_rule_with_sentence_ids(tmp_path):
    result = spec.analyze(BAD)
    a = _rules(result, "a")
    assert a and all(f["level"] == "P0" for f in a)
    assert all(f["sentence_ids"] for f in a)  # 逐条带句 id
    # 第二个 15 秒窗口全是空话
    assert any(w["start"] >= 15 and not w["ok"] for w in result["windows"])


def test_three_sentences_without_action_verb():
    thin = {"title": "t", "shots": [{"lines": [
        {"text": "它存在。"},
        {"text": "它变化。"},
        {"text": "它继续。"},
    ]}]}
    assert _rules(spec.analyze(thin), "b")  # 连续 3 句无动作 → P0

    with_verb = {"title": "t", "shots": [{"lines": [
        {"text": "它存在。"},
        {"text": "我拆开看。"},
        {"text": "它继续。"},
    ]}]}
    assert not _rules(spec.analyze(with_verb), "b")


def test_few_pronouns_is_p1_not_p0():
    result = spec.analyze(BAD)
    c = _rules(result, "c")
    assert len(c) == 1 and c[0]["level"] == "P1"
    assert result["counts"]["pronouns"] < result["acts"]


def test_min_per_15s_param_changes_verdict():
    base = spec.analyze(GOOD, min_per_15s=1)
    assert base["summary"]["P0"] == 0
    need = base["windows"][0]["count"] + 1
    strict = spec.analyze(GOOD, min_per_15s=need)
    assert strict["summary"]["P0"] >= 1


def test_cli_strict_exit_and_json(tmp_path):
    bad = _write(tmp_path, BAD)
    out = tmp_path / "spec.json"
    p = subprocess.run(
        [sys.executable, "-X", "utf8", str(BACKEND / "tools" / "check_specificity.py"),
         "--script", str(bad), "--strict", "--json", str(out)],
        capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert p.returncode == 1
    data = json.loads(out.read_text(encoding="utf-8"))
    assert data["summary"]["P0"] >= 1
    assert any(f["rule"] == "a" for f in data["findings"])

    good = _write(tmp_path, GOOD)
    p2 = subprocess.run(
        [sys.executable, "-X", "utf8", str(BACKEND / "tools" / "check_specificity.py"),
         "--script", str(good), "--strict"],
        capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert p2.returncode == 0, p2.stdout + p2.stderr


def test_cli_missing_input_reports_error(tmp_path):
    p = subprocess.run(
        [sys.executable, "-X", "utf8", str(BACKEND / "tools" / "check_specificity.py"),
         "--script", str(tmp_path / "nope.json")],
        capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert p.returncode == 2 and "输入错误" in p.stdout
