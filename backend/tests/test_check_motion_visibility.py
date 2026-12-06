# -*- coding: utf-8 -*-
"""动效可见性：像素差分与镜头分段。"""
from pathlib import Path

from PIL import Image, ImageDraw

from tools.check_motion_visibility import compare_images, shot_spans


def _img(path: Path, box=None):
    im = Image.new("RGB", (100, 100), "white")
    if box:
        ImageDraw.Draw(im).rectangle(box, fill="black")
    im.save(path)


def test_compare_images_detects_change(tmp_path):
    a = tmp_path / "a.png"; b = tmp_path / "b.png"
    _img(a); _img(b, (20, 20, 60, 60))
    changed, mean = compare_images(a, b)
    assert changed > 0.1
    assert mean > 2


def test_compare_images_same_is_zero(tmp_path):
    a = tmp_path / "a.png"; b = tmp_path / "b.png"
    _img(a, (20, 20, 60, 60)); _img(b, (20, 20, 60, 60))
    changed, mean = compare_images(a, b)
    assert changed == 0
    assert mean == 0


def test_shot_spans_from_scene_starts():
    props = {"sceneStarts": [0, 10, 20]}
    spans = shot_spans(props, 30)
    assert spans == [(0.0, 10.0), (10.0, 10.0), (20.0, 10.0)]
