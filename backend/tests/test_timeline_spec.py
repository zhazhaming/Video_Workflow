# -*- coding: utf-8 -*-
"""跨语言常量与词表一致性测试（P0 单一事实源）。"""
import re
from pathlib import Path

from app.lexicon import get_lexicon
from app import timeline_spec as T

REPO = Path(__file__).resolve().parents[2]
TS = (REPO / "remotion-engine" / "src" / "dv" / "timeline.ts").read_text(encoding="utf-8")


def _ts_num(name: str) -> float:
    m = re.search(rf"export const {name} = ([0-9.]+);", TS)
    assert m, f"timeline.ts 缺少常量 {name}"
    return float(m.group(1))


def test_python_timeline_matches_ts():
    assert T.FPS == _ts_num("FPS")
    assert T.INTRO_FRAMES == _ts_num("INTRO_FRAMES")
    assert T.TRACK_LEAD == _ts_num("TRACK_LEAD")
    assert T.TRACK_TAIL == _ts_num("TRACK_TAIL")
    assert T.TRACK_GAP == _ts_num("TRACK_GAP")
    assert T.TRACK_PAUSE_BONUS == _ts_num("TRACK_PAUSE_BONUS")

    block = re.search(r"TRACK_OVERLAP[^{]*\{([^}]+)\}", TS)
    assert block, "timeline.ts 缺少 TRACK_OVERLAP"
    ts_overlap = {k: int(v) for k, v in re.findall(r"(\w+):\s*(\d+)", block.group(1))}
    assert ts_overlap == T.OVERLAP


def test_lexicon_sections_and_no_duplicates():
    lex = get_lexicon()
    for key in ("shared", "opening", "tone", "explain", "flow"):
        assert key in lex, f"词表缺 section：{key}"

    shared = lex["shared"]
    assert shared["contrast_words"] and shared["cost_words"]

    # 同一词表内重复会让阈值/命中统计失真
    for name, words in (
        ("shared.contrast_words", shared["contrast_words"]),
        ("shared.cost_words", shared["cost_words"]),
        ("opening.banned_meta", lex["opening"]["banned_meta"]),
        ("tone.big_words", lex["tone"]["big_words"]),
        ("tone.filler_words", lex["tone"]["filler_words"]),
        ("explain.causal_words", lex["explain"]["causal_words"]),
        ("explain.anchor_words", lex["explain"]["anchor_words"]),
    ):
        assert len(words) == len(set(words)), f"{name} 有重复词"


def test_check_explain_uses_shared_contrast_cost():
    """开场与讲清必须共用同一套反差/代价词，避免两套词表漂移。"""
    from tools import check_explain, check_opening

    lex = get_lexicon()
    assert check_opening.CONTRAST_WORDS == lex["shared"]["contrast_words"]
    assert check_explain.CONTRAST_WORDS == lex["shared"]["contrast_words"]
    assert check_opening.COST_WORDS == lex["shared"]["cost_words"]
    assert check_explain.COST_WORDS == lex["shared"]["cost_words"]
