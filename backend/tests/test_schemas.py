# -*- coding: utf-8 -*-
"""schemas 校验测试。"""
import pytest
from pydantic import ValidationError

from app.schemas import Line, ProjectSettings, RenderProps, RenderShot, ScriptDraft, Shot, TimedLine, VisualSpec


def test_script_requires_shots():
    with pytest.raises(ValidationError):
        ScriptDraft(title="x", shots=[])


def test_shot_requires_lines():
    with pytest.raises(ValidationError):
        Shot(lines=[])


def test_line_text_nonempty():
    with pytest.raises(ValidationError):
        Line(text="")


def test_colors_default():
    s = Shot(lines=[Line(text="你好")])
    assert len(s.colors) == 2
    assert s.colors[0].startswith("#")


def test_lines_accepts_bare_strings():
    """LLM 常把 lines 返回成字符串数组，应自动包装。"""
    s = Shot.model_validate({"lines": ["第一句", {"text": "第二句"}]})
    assert [l.text for l in s.lines] == ["第一句", "第二句"]


def test_script_from_llm_style_payload():
    payload = {
        "title": "测试",
        "shots": [{"year": "2026", "label": "开场", "lines": ["台词甲", "台词乙"]}],
    }
    s = ScriptDraft.model_validate(payload)
    assert s.shots[0].lines[1].text == "台词乙"


def test_project_settings_defaults():
    st = ProjectSettings()
    assert st.target_seconds == 60  # P0 统一口径：默认 60 秒（常规 45~75，硬上限 90）
    assert st.model_id is None
    assert st.prompt == ""


def test_p2_visual_style_and_motion_pulse_serialize():
    visual = VisualSpec(
        kind="stat",
        render="gen:demo:card01",
        layout="poster",
        style={"placement": "free", "x": 120, "fontScale": 1.2, "align": "center"},
    )
    assert visual.style is not None and visual.style.font_scale == 1.2
    shot = RenderShot(
        colors=["#F2EDE4", "#E6DCCB"],
        lines=[TimedLine(id="s01_0", text="一句话", duration_sec=1.0)],
        tail=0.4,
        visual=visual,
    )
    props = RenderProps(title="t", shots=[shot], motion_pulse=False)
    js = props.to_props_json()
    assert '"motionPulse": false' in js
    assert '"render": "gen:demo:card01"' in js
    assert '"fontScale": 1.2' in js
