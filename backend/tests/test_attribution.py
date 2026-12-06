# -*- coding: utf-8 -*-
"""attribution 契约：样本充足/不足两条路都要如实说话，不许编结论。"""
import json

from tools import attribution as at


def _entry(pid, points, title=""):
    """points: [(at, plays, likes)]；plays 传 None 表示该点没有 plays 字段。"""
    stats = []
    for at_, plays, likes in points:
        item = {"at": at_, "likes": likes}
        if plays is not None:
            item["plays"] = plays
        stats.append(item)
    return {"id": pid, "pid": pid, "title": title or pid, "stats": stats}


def _write_log(tmp_path, entries, name="publish_log.json"):
    path = tmp_path / name
    path.write_text(json.dumps({"entries": entries}, ensure_ascii=False), encoding="utf-8")
    return path


def _write_features(tmp_path, features):
    path = tmp_path / "features.json"
    path.write_text(json.dumps(features, ensure_ascii=False), encoding="utf-8")
    return path


def _pair(plays0, plays1, likes0, likes1):
    return [("2026-12-01", plays0, likes0), ("2026-12-02", plays1, likes1)]


def test_fewer_than_three_entries_says_insufficient(tmp_path, capsys):
    log = _write_log(tmp_path, [_entry("p1", _pair(100, 500, 10, 20)), _entry("p2", [])])
    doc = tmp_path / "out" / "attr.md"

    assert at.main(["--log", str(log), "--doc", str(doc), "--json"]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert payload["conclusion"] == "样本不足，无法归因"
    assert payload["sample"]["entries_with_stats"] == 1
    assert len(payload["rows"]) == 1
    assert "带 stats 的条目只有 1 条" in payload["reason"]
    text = doc.read_text(encoding="utf-8")
    assert "样本不足，无法归因" in text


def test_missing_log_is_insufficient_but_success(tmp_path, capsys):
    doc = tmp_path / "attr.md"
    assert at.main(["--log", str(tmp_path / "nope.json"), "--doc", str(doc), "--json"]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert payload["conclusion"] == "样本不足，无法归因"
    assert payload["sample"] == {"entries": 0, "entries_with_stats": 0, "pids": 0}
    assert doc.exists()


def test_normal_comparison_groups_and_features(tmp_path, capsys):
    likes = [150, 120, 90, 60, 30, 10]  # Δ播放都是 1000 → 150‰ … 10‰
    entries = [
        _entry(f"p{i + 1}", _pair(1000, 2000, 100, 100 + likes[i])) for i in range(6)
    ]
    log = _write_log(tmp_path, entries)
    features = _write_features(
        tmp_path,
        {
            "p1": {"具体度": 8.0, "句长std": 1.0, "人称比": 0.5, "元素数": 4, "语法数": 3},
            "p2": {"具体度": 7.0, "句长std": 1.4, "人称比": 0.4, "元素数": 3, "语法数": 3},
            "p3": {"具体度": 6.0, "句长std": 1.6, "人称比": 0.3, "元素数": 3, "语法数": 2},
            "p4": {"具体度": 5.0, "句长std": 1.8, "人称比": 0.3, "元素数": 2, "语法数": 2},
            "p5": {"具体度": 4.0, "句长std": 2.0, "人称比": 0.2, "元素数": 2, "语法数": 1},
            "p6": {"具体度": 3.0, "句长std": 2.2, "人称比": 0.1, "元素数": 1, "语法数": 1},
        },
    )
    doc = tmp_path / "attr.md"

    assert at.main(["--log", str(log), "--features", str(features), "--doc", str(doc), "--json"]) == 0
    payload = json.loads(capsys.readouterr().out)

    assert payload["sample"] == {"entries": 6, "entries_with_stats": 6, "pids": 6}
    assert payload["groups"]["best"]["pids"] == ["p1", "p2"]
    assert payload["groups"]["worst"]["pids"] == ["p5", "p6"]
    assert payload["rows"][0]["pid"] == "p1" and payload["rows"][0]["value"] == 150.0

    table = {item["feature"]: item for item in payload["features"]["table"]}
    assert table["specific_per_100"]["label"] == "具体度"
    assert table["specific_per_100"]["best_mean"] > table["specific_per_100"]["worst_mean"]
    assert table["specific_per_100"]["delta"] > 0
    assert payload["features"]["comparable"] == 5
    assert payload["conclusion"].startswith("方向性结论")
    assert "只当假设" in payload["conclusion"]

    text = doc.read_text(encoding="utf-8")
    assert "| 具体度 |" in text
    assert "p1、p2" in text


def test_missing_plays_degrades_but_does_not_crash(tmp_path, capsys):
    # 只有 likes：退化为「点赞增量」，跨片不可比，但仍要如实标注
    entries = [
        _entry("p1", [("2026-12-01", None, 10), ("2026-12-02", None, 20)]),
        _entry("p2", [("2026-12-01", None, 20), ("2026-12-02", None, 30)]),
        _entry("p3", [("2026-12-01", None, 5), ("2026-12-02", None, 9)]),
        _entry("p4", []),
    ]
    log = _write_log(tmp_path, entries)
    doc = tmp_path / "attr.md"

    assert at.main(["--log", str(log), "--doc", str(doc), "--json"]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert payload["sample"]["entries_with_stats"] == 3
    assert payload["metric"]["kinds"] == [at.KIND_LIKES]
    assert [row["pid"] for row in payload["rows"]] == ["p1", "p2", "p3"]
    # 没有特征表：排名可以，归因不行
    assert payload["features"] is None
    assert "未提供特征表" in payload["conclusion"]


def test_single_pid_cannot_split_thirds(tmp_path, capsys):
    entries = [_entry("p1", _pair(1000, 2000, 10, 100)) for _ in range(4)]
    log = _write_log(tmp_path, entries)
    doc = tmp_path / "attr.md"

    assert at.main(["--log", str(log), "--doc", str(doc), "--json"]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert payload["conclusion"] == "样本不足，无法归因"
    assert "只覆盖 1 个 pid" in payload["reason"]


def test_baseline_audit_rows_shape_is_accepted(tmp_path, capsys):
    entries = [_entry(f"p{i}", _pair(1000, 2000, 100, 200)) for i in range(1, 4)]
    log = _write_log(tmp_path, entries)
    rows = {
        "rows": [
            {"pid": "p1", "specific_per_100": 9.0, "len_std": 1.1, "has_script": True},
            {"pid": "p2", "specific_per_100": 6.0, "len_std": 1.5, "has_script": True},
            {"pid": "p3", "specific_per_100": 3.0, "len_std": 2.0, "has_script": True},
        ]
    }
    features = _write_features(tmp_path, rows)
    doc = tmp_path / "attr.md"

    assert at.main(["--log", str(log), "--features", str(features), "--doc", str(doc), "--json"]) == 0
    payload = json.loads(capsys.readouterr().out)
    labels = {item["feature"] for item in payload["features"]["table"]}
    assert "specific_per_100" in labels
    assert payload["features"]["comparable"] == 2  # has_script 是 bool，不算数值特征


def test_json_flag_vs_human_output(tmp_path, capsys):
    log = _write_log(tmp_path, [_entry("p1", _pair(100, 500, 10, 20))])
    doc = tmp_path / "attr.md"

    assert at.main(["--log", str(log), "--doc", str(doc)]) == 0
    human = capsys.readouterr().out
    assert human.startswith(f"已写 {doc}")
    assert "样本不足，无法归因" in human

    assert at.main(["--log", str(log), "--doc", str(doc), "--json"]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert payload["conclusion"] == "样本不足，无法归因"


def test_bad_inputs_exit_2(tmp_path, capsys):
    good_log = _write_log(tmp_path, [])
    broken = tmp_path / "broken.json"
    broken.write_text("{not json", encoding="utf-8")

    assert at.main(["--log", str(broken), "--doc", str(tmp_path / "a.md")]) == 2
    assert "不是合法 JSON" in json.loads(capsys.readouterr().out)["error"]

    assert at.main(["--log", str(good_log), "--features", str(tmp_path / "no.json")]) == 2
    assert "特征表不存在" in json.loads(capsys.readouterr().out)["error"]

    bad_shape = tmp_path / "shape.json"
    bad_shape.write_text("[1, 2]", encoding="utf-8")
    assert at.main(["--log", str(good_log), "--features", str(bad_shape)]) == 2

    no_numbers = tmp_path / "nonum.json"
    no_numbers.write_text(json.dumps({"p1": {"x": "y"}}), encoding="utf-8")
    assert at.main(["--log", str(good_log), "--features", str(no_numbers)]) == 2

    assert at.main(["--log", str(good_log), "--doc", str(tmp_path / "a.txt")]) == 2
