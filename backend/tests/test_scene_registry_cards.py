# -*- coding: utf-8 -*-
"""P2：自定义卡注册表与 props 识别。"""
from pathlib import Path

from app.services import scene_registry


def _gen_dir(tmp_path: Path) -> Path:
    gen = tmp_path / "gen"
    (gen / "demo").mkdir(parents=True)
    (gen / "demo" / "Scene01.tsx").write_text("export default () => null;\n", encoding="utf-8")
    (gen / "demo" / "Card01.tsx").write_text("export default () => null;\n", encoding="utf-8")
    return gen


def test_registry_contains_scenes_and_cards(tmp_path):
    gen = _gen_dir(tmp_path)
    scene_registry.write_registry_ts(
        gen,
        scene_registry.slugs_for_pids({"demo"}, gen),
        scene_registry.card_slugs_for_pids({"demo"}, gen),
    )
    text = (gen / "registry.ts").read_text(encoding="utf-8")
    assert 'from "./demo/Scene01"' in text
    assert 'from "./demo/Card01"' in text
    assert "GEN_SCENES" in text and "GEN_CARDS" in text
    assert '"gen:demo:card01"' in text


def test_pids_from_props_reads_scene_and_visual_render():
    props = {
        "shots": [
            {"scene": {"kind": "gen:alpha:01"}},
            {"visual": {"kind": "stat", "render": "gen:beta:card02"}},
        ]
    }
    assert scene_registry.pids_from_props(props) == {"alpha", "beta"}


def test_parse_card_slug():
    assert scene_registry.parse_card_slug("gen:demo:card03") == ("demo", 3)
    assert scene_registry.parse_card_slug("gen:demo:03") is None
