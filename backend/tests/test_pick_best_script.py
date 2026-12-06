# -*- coding: utf-8 -*-
"""pick_best_script 入口契约：多版 script.json → 离线打分 → select.json（纯 stdlib）。

覆盖任务要求的 6 条核心行为，另加"更具体的稿必须赢"、近似分差要提示人工盲评、
坏 JSON 退出码 2、--dir 目录模式：3 版能选 / 2 版能选 / 单版退出码 2 / 文件不存在退出码 2 /
维度齐全 / --out 落盘。
"""
import json
from pathlib import Path

from tools import pick_best_script as pbs

# 一版"好稿"：开场给承诺 + 数字密集 + 长短句交错 + 有对谈人称
STRONG = [
    "这能帮你省下 3 个小时，因为我把它拆成了 5 个步骤。",
    "先看数字：20 万星的 Firecrawl，1000 个页面大概 4 分钟。",
    "你给它一个网址，它就把整站扒成 Markdown。",
    "省事。",
    "但你得注意 2 个坑，第一个是 GB 级的 PDF 会超时。",
]

# 一版"糊稿"：全句同长、无具体名词、无数字、无承诺
WEAK = [
    "很多人最近都在聊这个东西。",
    "其实它本身没有那么神秘。",
    "我觉得还是要看具体的情况。",
    "毕竟每个人的需求都不一样。",
    "所以大家自己判断就好。",
]

MEDIUM = [
    "T3 Code 上线 9 个月，6 万多人给它点了星。",
    "你在手机上说一句，电脑就开始写代码。",
    "它把 3 个工具串成一条链，中间不用你切窗口。",
]


def _write(path: Path, lines: list[str], title: str = "同一道题") -> Path:
    """按真实 script.json 结构落一版稿：{title, shots:[{lines:[{text}]}]}。"""
    half = max(1, len(lines) // 2)
    script = {
        "title": title,
        "shots": [
            {"lines": [{"text": t} for t in lines[:half]]},
            {"lines": [{"text": t} for t in lines[half:]]},
        ],
    }
    path.write_text(json.dumps(script, ensure_ascii=False, indent=2), encoding="utf-8")
    return path


def _run(capsys, argv: list[str]) -> tuple[int, dict]:
    code = pbs.main(argv)
    out = json.loads(capsys.readouterr().out)
    return code, out


def test_three_versions_pick_one(tmp_path, capsys):
    a = _write(tmp_path / "script_a.json", WEAK)
    b = _write(tmp_path / "script_b.json", STRONG)
    c = _write(tmp_path / "script_c.json", MEDIUM)

    code, payload = _run(capsys, ["--scripts", str(a), str(b), str(c), "--json"])
    assert code == 0
    assert list(payload) == ["picked", "scores", "reasons", "versions"], "select.json 顶层字段要对"
    assert payload["picked"] == "script_b.json", "更具体、有承诺的那版必须赢"
    assert sorted(payload["scores"]) == ["script_a.json", "script_b.json", "script_c.json"]
    assert sorted(v["rank"] for v in payload["scores"].values()) == [1, 2, 3]
    assert payload["scores"]["script_b.json"]["rank"] == 1
    assert len(payload["versions"]) == 3


def test_two_versions_ok(tmp_path, capsys):
    a = _write(tmp_path / "a.json", WEAK)
    b = _write(tmp_path / "b.json", STRONG)

    code, payload = _run(capsys, ["--scripts", str(a), str(b)])
    assert code == 0
    assert payload["picked"] == "b.json"
    assert len(payload["scores"]) == 2
    assert payload["scores"]["b.json"]["total"] > payload["scores"]["a.json"]["total"]


def test_single_version_exit_code_2(tmp_path, capsys):
    only = _write(tmp_path / "only.json", STRONG)
    code, payload = _run(capsys, ["--scripts", str(only)])
    assert code == 2
    assert "error" in payload
    assert "2 版" in payload["error"]


def test_missing_file_exit_code_2(tmp_path, capsys):
    a = _write(tmp_path / "a.json", STRONG)
    missing = tmp_path / "nope.json"
    code, payload = _run(capsys, ["--scripts", str(a), str(missing)])
    assert code == 2
    assert "文件不存在" in payload["error"]


def test_bad_json_exit_code_2(tmp_path, capsys):
    a = _write(tmp_path / "a.json", STRONG)
    broken = tmp_path / "b.json"
    broken.write_text("{not json", encoding="utf-8")
    code, payload = _run(capsys, ["--scripts", str(a), str(broken)])
    assert code == 2
    assert "JSON 解析失败" in payload["error"]


def test_no_args_exit_code_2(capsys):
    code, payload = _run(capsys, [])
    assert code == 2
    assert "error" in payload


def test_score_dimensions_complete(tmp_path, capsys):
    """5 个维度都要在，每个维度都得有数值 + 一句人话理由。"""
    a = _write(tmp_path / "a.json", STRONG)
    b = _write(tmp_path / "b.json", WEAK)
    code, payload = _run(capsys, ["--scripts", str(a), str(b), "--json"])
    assert code == 0

    assert set(pbs.DIMENSIONS) == {"specificity", "rhythm", "dialogue", "opening", "evidence"}
    assert abs(sum(pbs.WEIGHTS.values()) - 1.0) < 1e-9, "权重必须归一，否则总分不可比"
    for name, rec in payload["scores"].items():
        assert list(rec["dimensions"]) == list(pbs.DIMENSIONS), f"{name} 维度缺失或顺序漂移"
        for dim, d in rec["dimensions"].items():
            assert isinstance(d["score"], (int, float)) and 0 <= d["score"] <= 100, f"{name}/{dim} 分数越界"
            assert isinstance(d["value"], (int, float)), f"{name}/{dim} 缺原始测量值"
            assert isinstance(d["note"], str) and len(d["note"]) >= 10, f"{name}/{dim} 缺人话理由"
        # 加权总分要对得上
        expect = round(sum(rec["dimensions"][k]["score"] * pbs.WEIGHTS[k] for k in pbs.DIMENSIONS), 1)
        assert rec["total"] == expect

    # reasons 里逐版逐维度都要有一句
    reasons = "\n".join(payload["reasons"])
    for name in payload["scores"]:
        for label in pbs.LABELS.values():
            assert f"【{name}】{label}" in reasons, f"reasons 缺 {name} 的「{label}」说明"


def test_versions_carry_required_fields(tmp_path, capsys):
    a = _write(tmp_path / "a.json", STRONG, title="标题甲")
    b = _write(tmp_path / "b.json", WEAK, title="标题乙")
    code, payload = _run(capsys, ["--scripts", str(a), str(b)])
    assert code == 0
    for v in payload["versions"]:
        assert list(v) == ["file", "title", "sentence_count"]
    counts = {Path(v["file"]).name: v["sentence_count"] for v in payload["versions"]}
    assert counts == {"a.json": len(STRONG), "b.json": len(WEAK)}
    titles = {v["title"] for v in payload["versions"]}
    assert titles == {"标题甲", "标题乙"}
    assert any("不是同题盲评" in r for r in payload["reasons"])


def test_out_writes_select_json(tmp_path, capsys):
    a = _write(tmp_path / "a.json", STRONG)
    b = _write(tmp_path / "b.json", MEDIUM)
    out = tmp_path / "nested" / "select.json"

    code = pbs.main(["--scripts", str(a), str(b), "--out", str(out)])
    assert code == 0
    assert capsys.readouterr().out == "", "只给 --out 时应当安静落盘"
    data = json.loads(out.read_text(encoding="utf-8"))
    assert list(data) == ["picked", "scores", "reasons", "versions"]
    assert data["picked"] == "a.json"
    assert data["versions"][0]["sentence_count"] == len(STRONG)


def test_dir_mode_globs_script_files(tmp_path, capsys):
    _write(tmp_path / "script.v1.json", WEAK)
    _write(tmp_path / "script.v2.json", STRONG)
    _write(tmp_path / "script.v3.json", MEDIUM)
    (tmp_path / "plan.json").write_text("{}", encoding="utf-8")  # 不匹配 script*.json，必须忽略

    code, payload = _run(capsys, ["--dir", str(tmp_path), "--json"])
    assert code == 0
    assert len(payload["versions"]) == 3
    assert payload["picked"] == "script.v2.json"


def test_dir_mode_too_few_exit_code_2(tmp_path, capsys):
    _write(tmp_path / "script.only.json", STRONG)
    code, payload = _run(capsys, ["--dir", str(tmp_path)])
    assert code == 2
    assert "不足 2 个" in payload["error"]


def test_near_tie_suggests_human_blind_review(tmp_path, capsys):
    """三版一模一样 → 分差 0，必须明说"建议人工盲评"，不许假装分出了胜负。"""
    a = _write(tmp_path / "a.json", STRONG)
    b = _write(tmp_path / "b.json", STRONG)
    code, payload = _run(capsys, ["--scripts", str(a), str(b), "--json"])
    assert code == 0
    assert payload["scores"]["a.json"]["total"] == payload["scores"]["b.json"]["total"]
    assert any("人工盲评" in r for r in payload["reasons"])


def test_empty_lines_version_scores_zero_without_crash(tmp_path, capsys):
    a = _write(tmp_path / "a.json", STRONG)
    empty = tmp_path / "b.json"
    empty.write_text(json.dumps({"title": "空稿", "shots": []}, ensure_ascii=False), encoding="utf-8")
    code, payload = _run(capsys, ["--scripts", str(a), str(empty), "--json"])
    assert code == 0
    assert payload["scores"]["b.json"]["total"] == 0.0
    assert payload["picked"] == "a.json"
    assert any("没有读到台词" in r for r in payload["reasons"])
