# -*- coding: utf-8 -*-
"""版面闸门：卡内文字竖排 / 卡片出安全区。"""
from tools.check_layout import check, text_width


def test_text_width_counts_cjk_wider():
    assert text_width("中文") > text_width("ab")


def test_vertical_label_flagged():
    props = {
        "shots": [
            {
                "visual": {
                    "kind": "chart",
                    "title": "很长很长的标签超过卡宽",
                    "items": [],
                    "style": {"width": 300},
                }
            }
        ]
    }
    r = check(props)
    assert r["p0"] > 0


def test_short_label_and_safe_card_ok():
    props = {
        "shots": [
            {
                "visual": {
                    "kind": "chart",
                    "title": "中文",
                    "items": ["英文|3"],
                    "style": {"width": 710, "x": 185, "y": 430},
                }
            }
        ]
    }
    r = check(props)
    assert r["p0"] == 0
