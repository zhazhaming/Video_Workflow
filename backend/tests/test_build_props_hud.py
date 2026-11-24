# -*- coding: utf-8 -*-
"""HUD/章节配色：plan.chapters → 镜号归属与 surface 轮换；header 归一化。"""
from __future__ import annotations

from tools.build_props import chapter_map, darken_colors, header_spec


def test_chapter_map_assigns_surfaces_and_fills_gaps():
    plan = {
        "chapters": [
            {"name": "A", "shots": [1, 2], "surface": "light"},
            {"name": "B", "shots": [3, 4, 5]},
        ],
        "surfaceSequence": ["dark", "light"],
    }
    chapters, mapping = chapter_map(plan, {}, 5)
    assert len(chapters) == 2
    assert mapping[1] == 0 and mapping[5] == 1
    # 第二章没写 surface → 按 surfaceSequence[1] 取 light
    assert chapters[1]["surface"] == "light"


def test_chapter_map_from_to_range_and_uncovered_shots():
    plan = {"chapters": [{"name": "A", "from": 1, "to": 2, "surface": "light"}]}
    chapters, mapping = chapter_map(plan, {}, 4)
    assert mapping[3] == 0 and mapping[4] == 0  # 未覆盖补到前一章
    assert chapters[0]["surface"] == "light"


def test_header_spec_filters_empty_fields():
    assert header_spec({"header": {"series": "AI 干活", "episode": "", "tag": "#X"}}, {}) == {
        "series": "AI 干活",
        "tag": "#X",
    }
    assert header_spec({}, {}) is None


def test_darken_colors_only_touches_light_pairs():
    out = darken_colors(["#F4EFE6", "#0B0E14"])
    assert out[0] != "#F4EFE6"
    assert out[1] == "#0B0E14"
