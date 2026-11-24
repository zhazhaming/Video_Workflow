# -*- coding: utf-8 -*-
"""B 路线 props：绝对时间轴字幕、章节切分、visual → 卡片、字幕不重叠。"""
from __future__ import annotations

import json

import pytest

from app.services import routes
from tools import build_talk_props


def _write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


@pytest.fixture()
def project(tmp_path, monkeypatch):
    public = tmp_path / "public"
    (public / "video/projects/p1").mkdir(parents=True)
    (public / "voice/projects/p1").mkdir(parents=True)
    (public / "video/projects/p1/talk.mp4").write_bytes(b"x")
    (public / "voice/projects/p1/talk.wav").write_bytes(b"x")
    monkeypatch.setattr(routes, "public_dir", lambda: public)

    proj = tmp_path / "projects" / "p1"
    _write(
        proj / "script.json",
        {
            "title": "测试",
            "shots": [
                {"label": "开场", "lines": [{"text": "第一句。"}, {"text": "第二句。"}]},
                {"label": "机制", "lines": [{"text": "第三句。"}]},
            ],
        },
    )
    _write(
        proj / "plan.json",
        {
            "look": {"mode": "dark", "bg": "dark", "accent": "#FFD166"},
            "shots": [
                {"plan": {"visual": {"kind": "stat", "value": 90, "unit": "%"}, "emphasis": ["第一"]}},
                {"plan": {"visual": {"kind": "keyword", "items": ["拆", "并行"]}}},
            ],
        },
    )
    _write(
        proj / "talkinghead.json",
        {
            "video": "video/projects/p1/talk.mp4",
            "audio": "voice/projects/p1/talk.wav",
            "duration": 12.0,
            "fit": "cover",
            "lines": [
                {"id": "s01_0", "shot": 1, "text": "第一句。", "start": 0.3, "dur": 2.0},
                {"id": "s01_1", "shot": 1, "text": "第二句。", "start": 2.8, "dur": 2.0},
                {"id": "s02_0", "shot": 2, "text": "第三句。", "start": 5.6, "dur": 2.2},
            ],
        },
    )
    return proj


def test_build_shapes_and_timeline(project):
    props = build_talk_props.build(project)
    assert props["composition"] == "TalkVideo"
    assert props["route"] == "b"
    assert props["durationSec"] == 12.0
    assert len(props["lines"]) == 3
    assert len(props["chapters"]) == 2
    assert props["chapters"][0]["start"] == 0.0
    assert props["chapters"][1]["start"] > props["chapters"][0]["start"]
    assert props["chapters"][-1]["end"] == 12.0
    assert props["look"]["accent"] == "#FFD166"
    assert props["safeScale"] == 0.8


def test_lines_do_not_overlap_and_emphasis_kept(project):
    props = build_talk_props.build(project)
    lines = props["lines"]
    for a, b in zip(lines, lines[1:]):
        assert a["start"] + a["durationSec"] <= b["start"] + 0.001
    assert lines[0]["emphasis"] == ["第一"]


def test_visual_becomes_cards_inside_chapter(project):
    props = build_talk_props.build(project)
    cards = props["cards"]
    assert [c["kind"] for c in cards] == ["stat", "keyword"]
    for card in cards:
        assert card["start"] < card["end"]
        chapter = next(c for c in props["chapters"] if c["start"] <= card["start"] < c["end"] + 0.3)
        assert card["end"] <= chapter["end"] + 0.001


def test_missing_talkinghead_raises(project):
    (project / "talkinghead.json").unlink()
    with pytest.raises(ValueError) as exc:
        build_talk_props.build(project)
    assert "talkinghead.json" in str(exc.value)


def test_route_a_guard(project):
    _write(project / "route.json", {"route": "a", "composition": "DataVideo"})
    with pytest.raises(ValueError) as exc:
        build_talk_props.build(project)
    assert "build_props" in str(exc.value)
