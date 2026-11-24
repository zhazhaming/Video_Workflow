# -*- coding: utf-8 -*-
"""路线判定：A/B 自动切换、风格校验、pending 中间态、落盘可复读。"""
from __future__ import annotations

import json

import pytest

from app.services import routes


def _script(proj):
    proj.mkdir(parents=True, exist_ok=True)
    (proj / "script.json").write_text(
        json.dumps(
            {"title": "t", "shots": [{"label": "a", "colors": ["#111111", "#222222"],
                                      "lines": [{"text": "一句话。"}]}]},
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )


def _talkinghead(proj, public, fit="cover"):
    vid = public / "video/projects/p1/talk.mp4"
    aud = public / "voice/projects/p1/talk.wav"
    vid.parent.mkdir(parents=True, exist_ok=True)
    aud.parent.mkdir(parents=True, exist_ok=True)
    vid.write_bytes(b"x")
    aud.write_bytes(b"x")
    (proj / "talkinghead.json").write_text(
        json.dumps(
            {
                "video": "video/projects/p1/talk.mp4",
                "audio": "voice/projects/p1/talk.wav",
                "duration": 12.0,
                "fit": fit,
                "lines": [{"id": "s01_0", "shot": 1, "text": "一句话。", "start": 0.2, "dur": 2.0}],
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )


@pytest.fixture()
def env(tmp_path, monkeypatch):
    public = tmp_path / "public"
    public.mkdir()
    monkeypatch.setattr(routes, "public_dir", lambda: public)
    proj = tmp_path / "projects" / "p1"
    _script(proj)
    return proj, public


def test_auto_picks_a_without_footage(env):
    proj, _ = env
    data = routes.resolve_route(proj)
    assert data["route"] == "a"
    assert data["composition"] == "DataVideo"
    assert data["style"] == "paper-clean"


def test_auto_picks_b_when_talkinghead_ready(env):
    proj, public = env
    _talkinghead(proj, public)
    data = routes.resolve_route(proj)
    assert data["route"] == "b"
    assert data["composition"] == "TalkVideo"
    assert data["style"] == "studio"
    assert data["source"] == "video/projects/p1/talk.mp4"
    assert data["reason"]


def test_explicit_b_without_footage_errors_with_next_command(env):
    proj, _ = env
    with pytest.raises(routes.RouteError) as exc:
        routes.resolve_route(proj, override="b")
    assert "ingest_talkinghead" in str(exc.value)


def test_pending_b_records_intent(env, tmp_path):
    proj, _ = env
    clip = tmp_path / "clip.mp4"
    clip.write_bytes(b"x")
    data = routes.resolve_route(proj, override="b", source=clip, allow_pending=True)
    assert data["route"] == "b"
    assert data["pending"] == "ingest"
    assert "ingest_talkinghead" in data["next"]


def test_auto_pending_when_source_dir_has_clip(env):
    proj, _ = env
    (proj / "source").mkdir()
    (proj / "source" / "talk.mov").write_bytes(b"x")
    data = routes.resolve_route(proj, allow_pending=True)
    assert data["route"] == "b"
    assert data["pending"] == "ingest"
    assert "ingest_talkinghead" in data["next"]
    with pytest.raises(routes.RouteError) as exc:
        routes.resolve_route(proj)  # 不给 pending 时必须明确报错，不能静默走 A
    assert "ingest_talkinghead" in str(exc.value)


def test_unknown_style_lists_choices(env):
    proj, _ = env
    with pytest.raises(routes.RouteError) as exc:
        routes.resolve_route(proj, override="a", style="nope")
    assert "paper-clean" in str(exc.value)


def test_route_roundtrip(env):
    proj, _ = env
    data, path = routes.select_route(proj, override="a", style="dark-data")
    assert path.exists()
    assert routes.read_route(proj)["style"] == "dark-data"
    assert data["style"] == "dark-data"


def test_route_of_props_prefers_stamp(tmp_path):
    proj = tmp_path / "p"
    proj.mkdir()
    (proj / "route.json").write_text(json.dumps({"route": "a", "composition": "DataVideo"}), encoding="utf-8")
    assert routes.route_of_props({"composition": "TalkVideo"}, proj) == ("b", "TalkVideo")
    assert routes.route_of_props({}, proj) == ("a", "DataVideo")
