# -*- coding: utf-8 -*-
"""文案分数尺 copy_score 的确定性测试（纯离线，不联网、不写产物）。

覆盖：权重合计、空稿不崩、满分/零分样例、维度分数不越界、grade 边界、
--compare delta、--save 追加、>28 字硬违规、开场承诺分档、CLI 输入错误与批量目录。
"""
import json
from datetime import date
from pathlib import Path

import pytest

from tools import copy_score as cs

# 满分样例：刻意满足 7 个维度（前 3 句两个承诺信号、数字密度 ≥6、
# 结尾近 2 句含操作/步骤/二选一、token 当场解释、句长标准差 5~9、
# 每句几乎都有「你」、≥35% 句子带数字+单位）。只用于测试，不代表真实稿件。
PERFECT_LINES = [
    "看完你就能看懂这张账。",
    "我教你 3 步，15 分钟算清。",
    "10 万台机器，每台 2 万块。",
    "第二步，你把 1307 亿这个数除以 12 个月，算完再乘 3。",
    "它先给你 1 张表，你点头它才动手，你不点头它就一直停。",
    "你以前贴 1 页要 30 秒，100 页文档你贴到半夜，手都酸。",
    "现在你 1 条命令，30 秒抓完 50 页，还能转成 Markdown。",
    "你资料乱，换 10 个模型，答案还是乱，钱也白花了。",
    "第三步，你拿它跟去年 8 月比。",
    "这就是 token 花在哪，也就是你钱花在哪。",
    "你每问 1 次，它就把上文重读 1 遍。",
    "所以 10 页文档，你要分 5 段喂。",
    "分 5 段，你能省下 40% 的钱。",
    "就差一步。",
    "钱就这么省。",
    "真的，别急。",
    "跑通了，你回来告诉我卡在哪。",
    "要自由你就自己搭，要省心你就用现成的。",
    "你照着这张表做，今晚就能跑通。",
]

# 零分样例：无数字、无专名、无人称、句长等齐、结尾无工具/操作/步骤/二选一，
# 且行话「闭环」四周没有任何人话解释。
ZERO_LINES = [
    "事情就摆在那里了。",
    "大家都还在等着看。",
    "结果其实早已注定。",
    "方向本来就不清楚。",
    "没有人愿意先开口。",
    "事情就这样结束了。",
    "闭环始终没有形成。",
    "时间早晚会证明的。",
]


def make_script(lines):
    return {"title": "t", "shots": [{"lines": [{"id": f"L{i}", "text": t} for i, t in enumerate(lines)]}]}


def write_script(path: Path, lines) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(make_script(lines), ensure_ascii=False), encoding="utf-8")
    return path


def run_json(capsys, argv):
    assert cs.main(argv) == 0
    return json.loads(capsys.readouterr().out)


# --------------------------------------------------------------------------- #
# 基础：权重 / 空稿 / 维度边界
# --------------------------------------------------------------------------- #
def test_weights_sum_to_100():
    assert sum(cs.WEIGHTS.values()) == 100
    assert set(cs.WEIGHTS) == set(cs.SCORERS) == set(cs.DIM_LABELS)


def test_empty_script_does_not_crash():
    result = cs.score_script({"shots": []})
    assert result["total"] == 0.0
    assert result["grade"] == "D"
    assert set(result["dimensions"]) == set(cs.WEIGHTS)
    assert all(d["score"] == 0 for d in result["dimensions"].values())
    assert len(result["top3_fixes"]) == 3


def test_missing_shots_key_is_empty_not_error():
    result = cs.score_script({})
    assert result["total"] == 0.0 and result["stats"]["lines"] == 0


def test_perfect_sample_scores_100():
    result = cs.score_script(make_script(PERFECT_LINES))
    assert result["total"] == 100.0
    assert result["grade"] == "A"
    for name, weight in cs.WEIGHTS.items():
        assert result["dimensions"][name]["score"] == float(weight), name


def test_zero_sample_scores_zero():
    result = cs.score_script(make_script(ZERO_LINES))
    assert result["total"] == 0.0
    assert result["grade"] == "D"
    assert len(result["top3_fixes"]) == 3


def test_every_dimension_score_within_weight():
    for lines in (PERFECT_LINES, ZERO_LINES):
        result = cs.score_script(make_script(lines))
        for name, weight in cs.WEIGHTS.items():
            score = result["dimensions"][name]["score"]
            assert 0.0 <= score <= float(weight), f"{name}={score}"


# --------------------------------------------------------------------------- #
# 分维口径
# --------------------------------------------------------------------------- #
@pytest.mark.parametrize(
    "lines,expected",
    [
        (["这件事就这样了。", "它在那里。", "看下去。"], 0.0),                    # 0 个信号
        (["我能让你省时间。", "它在那里。", "看下去。"], 15.0),                    # 1 个信号
        (["看完你就能省下时间。", "它在那里。", "看下去。"], 20.0),                # 2 个信号
    ],
)
def test_opening_promise_tiers(lines, expected):
    assert cs.score_opening(cs.load_lines(make_script(lines)))[0] == expected


def test_line_over_hard_max_zeroes_rhythm():
    lines = ["这" * 29 + "。", "短句。", "另一句。"]
    score, value, note = cs.score_rhythm(cs.load_lines(make_script(lines)))
    assert score == 0.0
    assert "硬上限" in note
    assert value >= 1


def test_uniform_lines_zero_rhythm():
    lines = ["一二三四五六七。"] * 8
    score, _, note = cs.score_rhythm(cs.load_lines(make_script(lines)))
    assert score == 0.0
    assert "太齐" in note


def test_specificity_counts_unit_numbers_and_latin():
    tokens = cs.count_concrete("Llama 3 读了 15.6 万亿个 token，2024 年花了 812 加元。")
    assert any("万亿" in t for t in tokens)
    assert any("加元" in t for t in tokens)
    assert "Llama 3" in tokens
    # 机构名误吃「这次要介绍的公司」要被过滤
    assert cs.count_concrete("这次要介绍的公司是腾讯。") == []


# --------------------------------------------------------------------------- #
# grade 边界
# --------------------------------------------------------------------------- #
@pytest.mark.parametrize(
    "total,grade",
    [(100.0, "A"), (85.0, "A"), (84.9, "B"), (70.0, "B"),
     (69.9, "C"), (55.0, "C"), (54.9, "D"), (0.0, "D")],
)
def test_grade_boundaries(total, grade):
    assert cs.grade_of(total) == grade


# --------------------------------------------------------------------------- #
# CLI：--compare / --save / 批量 / 输入错误
# --------------------------------------------------------------------------- #
def test_compare_outputs_delta(tmp_path, capsys):
    old = write_script(tmp_path / "old" / "script.json", ZERO_LINES)
    new = write_script(tmp_path / "new" / "script.json", PERFECT_LINES)
    obj = run_json(capsys, ["--compare", str(old), str(new), "--json"])

    assert obj["a"]["total"] == 0.0 and obj["b"]["total"] == 100.0
    assert obj["delta"]["total"] == 100.0
    assert set(obj["delta"]["dimensions"]) == set(cs.WEIGHTS)
    for dim in obj["delta"]["dimensions"].values():
        assert dim["delta"] == dim["b"] - dim["a"]
    # 反向对比必须是负 delta（新版更差）
    back = run_json(capsys, ["--compare", str(new), str(old), "--json"])
    assert back["delta"]["total"] == -100.0


def test_compare_human_output_mentions_delta(tmp_path, capsys):
    old = write_script(tmp_path / "a" / "script.json", ZERO_LINES)
    new = write_script(tmp_path / "b" / "script.json", PERFECT_LINES)
    assert cs.main(["--compare", str(old), str(new)]) == 0
    out = capsys.readouterr().out
    assert "delta +100.0" in out and "总分" in out and "开场承诺" in out


def test_save_appends_one_line_per_run(tmp_path, capsys):
    save = tmp_path / "scores.jsonl"
    a = write_script(tmp_path / "p1" / "script.json", ZERO_LINES)
    b = write_script(tmp_path / "p2" / "script.json", PERFECT_LINES)

    for path in (a, b):
        assert cs.main(["--script", str(path), "--save", "--save-path", str(save), "--json"]) == 0
        capsys.readouterr()

    rows = [json.loads(ln) for ln in save.read_text(encoding="utf-8").splitlines()]
    assert len(rows) == 2
    assert [r["pid"] for r in rows] == ["p1", "p2"]
    assert [r["total"] for r in rows] == [0.0, 100.0]
    for row in rows:
        assert row["date"] == date.today().isoformat()
        assert row["grade"] in {"A", "B", "C", "D"}
        assert set(row["dimensions"]) == set(cs.WEIGHTS)


def test_dir_batch_scores_each_project(tmp_path, capsys):
    write_script(tmp_path / "p1" / "script.json", ZERO_LINES)
    write_script(tmp_path / "p2" / "script.json", PERFECT_LINES)
    rows = run_json(capsys, ["--dir", str(tmp_path), "--json"])
    assert isinstance(rows, list) and len(rows) == 2
    assert {r["pid"] for r in rows} == {"p1", "p2"}
    assert sum(r["total"] for r in rows) == 100.0


def test_input_errors_return_2(tmp_path, capsys):
    assert cs.main(["--script", str(tmp_path / "nope.json")]) == 2

    bad = tmp_path / "bad.json"
    bad.write_text("{not json", encoding="utf-8")
    assert cs.main(["--script", str(bad)]) == 2

    assert cs.main(["--dir", str(tmp_path / "nodir")]) == 2

    with pytest.raises(SystemExit) as exc:
        cs.main([])
    assert exc.value.code == 2


def test_json_single_script_shape(tmp_path, capsys):
    script = write_script(tmp_path / "pid-x" / "script.json", PERFECT_LINES)
    obj = run_json(capsys, ["--script", str(script), "--json"])
    assert obj["pid"] == "pid-x"
    assert obj["total"] == 100.0
    for key in ("total", "grade", "dimensions", "top3_fixes"):
        assert key in obj
    for dim in obj["dimensions"].values():
        assert set(dim) == {"score", "value", "note"}


def test_pid_from_parent_dir():
    assert cs.pid_of(Path("backend/storage/projects/foo/script.json")) == "foo"
    assert cs.pid_of(Path("tmp/bar.json")) == "bar"
