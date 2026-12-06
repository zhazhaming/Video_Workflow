# -*- coding: utf-8 -*-
"""build_props 分镜点（端到端）：plan.shots[i].lines 决定渲染镜，句 id/配音不变、镜内时间连续。"""
from __future__ import annotations

import json
import sys

from tools import build_props


def _write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


def _project(tmp_path, monkeypatch, spans):
    """在 tmp 下造一个 3 幕最小项目；spans 是每个 plan 镜头覆盖的台词 id。"""
    monkeypatch.setattr(build_props, "BACKEND", tmp_path)
    proj = tmp_path / "storage" / "projects" / "p"
    proj.mkdir(parents=True)

    paper = ["#FAF6EE", "#EDE4D3"]
    script = {
        "title": "测试",
        "shots": [
            {"year": "", "label": n, "colors": paper, "lines": [{"text": f"{n}句。"}]}
            for n in ("一", "二", "三")
        ],
    }
    plan = {
        "look": {"mode": "light", "bg": "paper", "accent": "#B2382A", "palette": paper, "ink": "#16181D"},
        "shots": [{"lines": list(lines), "plan": {"camera": "push"}} for lines in spans],
    }
    cfg = {"pid": "p", "bpm": 120.0, "title_card": False}

    _write(proj / "script.json", script)
    _write(proj / "plan.json", plan)
    _write(proj / "build_config.json", cfg)
    _write(proj / "durations.json", {"s01_0": 2.0, "s02_0": 2.0, "s03_0": 2.0})
    return proj


def _run(project: str, capsys) -> tuple[dict, dict]:
    sys.argv = ["build_props.py", "--project", project]
    assert build_props.main() == 0
    result = json.loads(capsys.readouterr().out)
    props = json.loads(
        (build_props.BACKEND / "storage" / "renders" / project / "props.json").read_text(encoding="utf-8")
    )
    return props, result


def test_merged_span_joins_beat_into_previous_shot(tmp_path, monkeypatch, capsys):
    _project(tmp_path, monkeypatch, spans=[["s01_0"], ["s02_0", "s03_0"]])
    props, result = _run("p", capsys)

    assert len(props["shots"]) == 2
    merged = props["shots"][1]
    # 幕号仍是原幕号：配音文件不用重跑
    assert [l["id"] for l in merged["lines"]] == ["s02_0", "s03_0"]
    assert [l["audio"] for l in merged["lines"]] == [
        "voice/projects/p/s02_0.wav",
        "voice/projects/p/s03_0.wav",
    ]
    # 并镜后没有「上一镜 tail 0.4 + 下一镜 lead 0.45」的空档：
    # 0.45 lead + 2.0 + (0.38+0.12) pause + 2.0 + 0.4 tail = 5.35s
    assert result["scenes"][1]["dur"] == 5.35
    assert len(props["sceneStarts"]) == 2


def test_merged_span_keeps_anchor_scene_and_label(tmp_path, monkeypatch, capsys):
    proj = _project(tmp_path, monkeypatch, spans=[["s01_0"], ["s02_0", "s03_0"]])
    # 给锚点幕和并入幕不同视觉身份：合并镜必须跟随锚点（span 的第一句所属幕）
    plan = json.loads((proj / "plan.json").read_text(encoding="utf-8"))
    plan["shots"][1]["plan"].update({"scene": {"kind": "gen:p:01"}, "visual": {"kind": "stat", "value": 9}})
    _write(proj / "plan.json", plan)

    props, _ = _run("p", capsys)
    merged = props["shots"][1]
    assert merged["scene"]["kind"] == "gen:p:01"
    assert merged["visual"]["kind"] == "stat"
    assert merged["label"] == "二"


def test_one_shot_per_beat_when_spans_are_single(tmp_path, monkeypatch, capsys):
    _project(tmp_path, monkeypatch, spans=[["s01_0"], ["s02_0"], ["s03_0"]])
    props, result = _run("p", capsys)
    assert len(props["shots"]) == 3
    assert [s["lines"][0]["id"] for s in props["shots"]] == ["s01_0", "s02_0", "s03_0"]
    assert len(result["scenes"]) == 3


def test_missing_lines_fails_fast(tmp_path, monkeypatch, capsys):
    proj = _project(tmp_path, monkeypatch, spans=[["s01_0"], ["s02_0"], ["s03_0"]])
    plan = json.loads((proj / "plan.json").read_text(encoding="utf-8"))
    plan["shots"][1].pop("lines")
    _write(proj / "plan.json", plan)

    sys.argv = ["build_props.py", "--project", "p"]
    assert build_props.main() == 2
    assert "缺 lines" in capsys.readouterr().out
