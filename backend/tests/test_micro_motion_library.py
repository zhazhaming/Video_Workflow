# -*- coding: utf-8 -*-
"""小组件动效目录的完整性（不联网）。"""
from tools.micro_motion_library import CATALOG, load


def test_catalog_loads_and_ids_unique():
    data = load()
    motions = data.get("motions") or []
    assert len(motions) >= 30
    ids = [m["id"] for m in motions]
    assert len(ids) == len(set(ids))


def test_every_motion_has_required_fields_and_category():
    data = load()
    cats = set((data.get("categories") or {}).keys())
    for m in data["motions"]:
        assert m["category"] in cats, m["id"]
        for key in ("id", "name", "use", "duration", "implementation", "props", "avoid"):
            assert m.get(key), f"{m['id']} missing {key}"


def test_catalog_path_exists():
    assert CATALOG.exists()
