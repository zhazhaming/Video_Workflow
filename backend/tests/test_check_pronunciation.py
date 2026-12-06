# -*- coding: utf-8 -*-
"""多音字闸门：塞/重 的易错语境要报，改写后不报。"""
from tools.check_pronunciation import check, load_rules


def _script(text):
    return {"shots": [{"lines": [{"text": text}]}]}


def test_flags_sai_context():
    issues = check(_script("100 页塞进去，开头记得。"), load_rules())
    assert any(i["context"] == "塞进去" for i in issues)


def test_passes_after_rewrite():
    issues = check(_script("100 页放进去，开头记得。"), load_rules())
    assert issues == []


def test_flags_chong_context():
    issues = check(_script("它会重复做同一件事。"), load_rules())
    assert any(i["word"] == "重" for i in issues)
