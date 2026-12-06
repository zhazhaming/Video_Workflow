# -*- coding: utf-8 -*-
"""开场主题词闸门：前 3 句必须出现 meta.key_terms。"""
from tools.check_opening import check


def test_no_subject_when_key_term_missing():
    r = check(
        [
            "15 个汉字，AI 只切成 7 块。",
            "因为常见的组合，早被压成了一块。",
            "所以它看到的不是字。",
        ],
        key_terms=["token"],
    )
    assert any(i["code"] == "no_subject" for i in r["issues"])


def test_subject_present_passes_subject_rule():
    r = check(
        [
            "AI 读你的话，不是按字，是按 token。",
            "同样 15 个字，中文 7 块，英文 3 块。",
            "但它按块收费，块越多越贵。",
        ],
        key_terms=["token"],
    )
    assert not any(i["code"] == "no_subject" for i in r["issues"])
