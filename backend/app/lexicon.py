# -*- coding: utf-8 -*-
"""创作词表加载器（单一事实源）。

词表属于创作判断，不再散落在各个 check_*.py 里。权威数据：
`.agents/skills/video-script/references/lexicon.json`（随 skill 一起可迁移）。
可用环境变量 `VIDEO_LEXICON` 指向别的文件（测试/其他 agent 复用）。

代码只读数据、不做“哪个词算反差”的判断；阈值也在这里，方便一处调整。
"""
from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path


def lexicon_path() -> Path:
    """按优先级找词表：env → 仓库 skill → cwd 下的 skill。"""
    env = os.getenv("VIDEO_LEXICON")
    if env:
        p = Path(env).expanduser()
        if p.exists():
            return p
        raise FileNotFoundError(f"VIDEO_LEXICON 指向的文件不存在：{p}")

    here = Path(__file__).resolve()  # backend/app/lexicon.py
    repo_root = here.parents[2]
    candidates = [
        repo_root / ".agents" / "skills" / "video-script" / "references" / "lexicon.json",
        Path.cwd() / ".agents" / "skills" / "video-script" / "references" / "lexicon.json",
        Path.cwd().parent / ".agents" / "skills" / "video-script" / "references" / "lexicon.json",
    ]
    for p in candidates:
        if p.exists():
            return p
    raise FileNotFoundError(
        "找不到创作词表 lexicon.json；请确认 .agents/skills/video-script/references/lexicon.json "
        "存在，或设置 VIDEO_LEXICON"
    )


@lru_cache(maxsize=4)
def _load(path_str: str, mtime_ns: int) -> dict:
    """带 mtime 的缓存：改词表后无需重启进程。"""
    del mtime_ns  # 只用于缓存键
    data = json.loads(Path(path_str).read_text(encoding="utf-8-sig"))
    if not isinstance(data, dict) or "version" not in data:
        raise ValueError(f"词表格式非法：{path_str}")
    return data


def get_lexicon() -> dict:
    p = lexicon_path()
    return _load(str(p), p.stat().st_mtime_ns)


def section(name: str) -> dict:
    return get_lexicon()[name]
