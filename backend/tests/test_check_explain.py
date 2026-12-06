# -*- coding: utf-8 -*-
"""讲清闸门 check_explain 的确定性部分（不联网，复述测试不在此测）。"""
from tools.check_explain import check, check_mechanism_card, target_range_error

MECH = {
    "phenomenon": "华为有台手机，芯片 7 纳米；造它的最先进光刻机买不到",
    "counterintuitive": "没有最先进的光刻机，也能做出 7 纳米级芯片",
    "steps": [
        {"name": "光画线", "what": "线是光刻机用光画的", "keywords": ["光刻机", "画"]},
        {"name": "波长定精度", "what": "波长越短画得越细", "keywords": ["波长", "越短", "越细"]},
        {"name": "多次曝光", "what": "一层图拆多次曝光", "keywords": ["拆", "曝光", "错开"]},
    ],
    "why_hard": "每多曝一次就多对准一次，误差累积",
    "why_hard_keywords": ["对准", "糊"],
    "cost": "良率低、成本高",
    "cost_keywords": ["良率", "成本"],
    "analogy": "像盖章没盖满，挪一点再补一次",
    "analogy_keywords": ["盖章", "补"],
}

GOOD = [
    "华为有台手机，芯片 7 纳米。",
    "造它的机器，最先进那台，偏偏买不到。",
    "7 纳米，是头发丝的万分之一。",
    "芯片上的线，是光刻机用光画出来的。",
    "光是一种波，波长越短，画得越细。",
    "最短的那种光，被出口管制挡住了。",
    "因为手里只有上一代的光。",
    "一层电路图，一次画不出那么细。",
    "那就拆开。",
    "只能分好几次曝光。",
    "第二次，错开一点点，再压一次。",
    "这就像盖章，没盖满，挪一点再补一下。",
    "所以每多曝一次，就要多对准一次。",
    "一旦差一点，线就糊成一片。",
    "所以良率低。",
    "成本就上去了。",
    "拆解机构剖开它，量到 7 纳米级的线。",
    "相当于几十个硅原子排成一行。",
    "华为到今天，也没说谁代工。",
    "这不是一台手机的胜利。",
    "是一条供应链，拿旧机器试新工艺。",
    "走通了，但很贵。",
]

# 每镜 1~3 句：9 镜
SHOT_SIZES = [3, 3, 2, 2, 2, 3, 1, 3, 3]


def _lines(texts: list[str], sizes: list[int] | None = None) -> list[dict]:
    sizes = sizes or [len(texts)]
    out: list[dict] = []
    idx = 0
    for si, size in enumerate(sizes, start=1):
        for li in range(size):
            if idx >= len(texts):
                break
            out.append({"id": f"s{si:02d}_{li}", "shot": si, "text": texts[idx]})
            idx += 1
    return out


class TestMechanismCard:
    def test_full_card_ok(self):
        assert check_mechanism_card(MECH) == []

    def test_missing_field(self):
        bad = {k: v for k, v in MECH.items() if k != "cost"}
        codes = [i["code"] for i in check_mechanism_card(bad)]
        assert "mechanism_field_missing" in codes

    def test_too_few_steps(self):
        bad = dict(MECH, steps=MECH["steps"][:2])
        codes = [i["code"] for i in check_mechanism_card(bad)]
        assert "mechanism_steps_few" in codes


class TestCheck:
    def test_good_script_passes(self):
        result = check(_lines(GOOD, SHOT_SIZES), MECH, 60.0, strict=True)
        assert result["pass"], result["issues"] + result["warnings"]
        assert result["stats"]["causal_rate"] >= 0.30

    def test_low_causal_rate_fails(self):
        plain = ["华为有台手机。"] * 12  # 无因果、无机制关键词
        result = check(_lines(plain), MECH, 60.0, strict=False)
        assert not result["pass"]
        assert any(i["code"] == "causal_rate" for i in result["issues"])

    def test_digit_without_explain_fails(self):
        texts = [
            "华为有台手机，芯片 7 纳米。",
            "这是好多人的第一反应。",
            "大家都很关心这件事。",
            "后面还有更多细节。",
        ]
        result = check(_lines(texts), MECH, 60.0, strict=False)
        assert any(i["code"] == "fact_no_explain" for i in result["issues"])

    def test_shot_count_is_not_a_gate(self):
        # 分镜点/幕数由 agent 按语意定：代码不再按台阶数判 shot_count
        result = check(_lines(GOOD, [11, 11]), MECH, 60.0, strict=False)
        codes = {i["code"] for i in result["issues"]} | {w["code"] for w in result["warnings"]}
        assert "shot_count" not in codes

    def test_uncovered_step_fails(self):
        texts = [t.replace("波长", "频率").replace("越短", "越久").replace("越细", "越粗") for t in GOOD]
        result = check(_lines(texts, SHOT_SIZES), MECH, 60.0, strict=False)
        assert any(i["code"] == "mechanism_step_uncovered" for i in result["issues"])

    def test_slow_hook_fails(self):
        # 前 3 句只有事实，没有反差/代价/问句 → 5 秒内没给回报
        texts = ["华为有台手机，芯片 7 纳米。", "这是好多人的第一反应。", "大家都很关心这件事。"] + GOOD[3:]
        result = check(_lines(texts, SHOT_SIZES), MECH, 60.0, strict=False)
        assert any(i["code"] == "slow_hook" for i in result["issues"])

    def test_ending_question_fails(self):
        texts = GOOD[:-1] + ["走通了，但真的很贵吗？"]
        result = check(_lines(texts, SHOT_SIZES), MECH, 60.0, strict=False)
        assert not result["pass"]
        assert any(i["code"] == "ending_question" for i in result["issues"])

    def test_steps_clamped_3_to_5(self):
        assert check(_lines(GOOD, SHOT_SIZES), MECH, 45.0, False)["stats"]["steps"] == 3
        assert check(_lines(GOOD, SHOT_SIZES), MECH, 75.0, False)["stats"]["steps"] == 5
        assert check(_lines(GOOD, SHOT_SIZES), MECH, 90.0, False)["stats"]["steps"] == 5

    def test_target_range(self):
        assert target_range_error(45.0) is None
        assert target_range_error(60.0) is None
        assert target_range_error(90.0) is None
        assert target_range_error(44.9)
        assert target_range_error(90.1)
