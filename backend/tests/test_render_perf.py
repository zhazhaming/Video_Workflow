# -*- coding: utf-8 -*-
"""提速改动的质量护栏：最小注册表、批量抽帧回退、wav 直读、TTS 缓存。

这些测试不联网、不起 Chrome：
- 注册表逻辑用 tmp 目录；
- 预混解码用真实 wav 对照精确样本；
- TTS 缓存用假合成器统计调用次数；
- 批量抽帧用假 render_still 验证回退路径。
"""
import json
import wave
from pathlib import Path

import numpy as np
import pytest

from app.schemas import ScriptDraft
from app.services import renderer, scene_registry, voice, voice_clone


def _wav(path: Path, samples: list[int], sr: int = 44100) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(np.asarray(samples, dtype=np.int16).tobytes())
    return path


# ---------- 最小注册表 ----------

def test_registry_only_active_pid(tmp_path):
    gen = tmp_path / "gen"
    (gen / "p1").mkdir(parents=True)
    (gen / "p2").mkdir(parents=True)
    (gen / "p1" / "Scene01.tsx").write_text("export default () => null;", encoding="utf-8")
    (gen / "p1" / "Scene02.tsx").write_text("export default () => null;", encoding="utf-8")
    (gen / "p2" / "Scene01.tsx").write_text("export default () => null;", encoding="utf-8")

    props = {
        "shots": [
            {"scene": {"kind": "gen:p1:02"}},
            {"scene": None},
        ]
    }
    props_path = tmp_path / "props.json"
    props_path.write_text(json.dumps(props), encoding="utf-8")

    slugs = scene_registry.ensure_for_props(props_path, gen)
    assert sorted(slugs) == ["gen:p1:01", "gen:p1:02"]  # 同项目场景保留，供连续抽帧复用缓存
    text = (gen / "registry.ts").read_text(encoding="utf-8")
    assert "gen:p1:02" in text and "gen:p2:01" not in text
    assert scene_registry.active_pids(gen) == {"p1"}


def test_registry_unreadable_props_keeps_existing(tmp_path):
    gen = tmp_path / "gen"
    (gen / "p1").mkdir(parents=True)
    (gen / "p1" / "Scene01.tsx").write_text("export default () => null;", encoding="utf-8")
    scene_registry.write_registry_ts(gen, ["gen:p1:01"], force=True)
    before = (gen / "registry.ts").read_text(encoding="utf-8")

    # props 路径写错/还没生成时，绝不能把注册表清空（否则画面回退渐变底）
    assert scene_registry.ensure_for_props(tmp_path / "missing.json", gen) == []
    assert (gen / "registry.ts").read_text(encoding="utf-8") == before


def test_registry_comp_name_sanitizes_pid(tmp_path):
    text = scene_registry.registry_ts(["gen:t3code-2026:03"])
    assert "Scene_t3code_2026_03" in text
    assert "from \"./t3code-2026/Scene03\"" in text


def test_active_tsconfig_scopes_pid(tmp_path):
    cfg = scene_registry.write_active_tsconfig({"p1"}, tmp_path)
    data = json.loads(cfg.read_text(encoding="utf-8"))
    assert "src/gen/p1/**/*" in data["include"]
    assert data["extends"] == "./tsconfig.json"


# ---------- 预混：wav 直读必须与 ffmpeg 解码逐样本一致 ----------

def test_track_decode_wav_matches_ffmpeg(tmp_path, monkeypatch):
    samples = [0, 1000, -1000, 32767, -32768, 42]
    path = _wav(tmp_path / "a.wav", samples)

    def boom(*a, **k):
        raise AssertionError("44.1k/mono/s16 wav 不应再起 ffmpeg 进程")

    monkeypatch.setattr(voice.subprocess, "run", boom)
    got = voice._track_decode(path)
    want = np.asarray(samples, dtype=np.int16).astype(np.float64) / 32768.0
    assert np.array_equal(got, want)


# ---------- TTS 内容缓存 ----------

class _ShotLine:
    def __init__(self, text):
        self.text = text


class _Shot:
    def __init__(self, *texts):
        self.lines = [_ShotLine(t) for t in texts]


def test_tts_cache_reuses_unchanged_lines(tmp_path, monkeypatch):
    monkeypatch.setattr(voice_clone, "STORAGE_DIR", tmp_path / "storage")
    monkeypatch.setattr(voice_clone, "PROJECTS_DIR", tmp_path / "projects")
    monkeypatch.setattr(voice_clone, "_voice_dir", lambda pid: tmp_path / "voice" / pid)
    monkeypatch.setattr(voice_clone, "DASHSCOPE_API_KEY", "test-key")
    monkeypatch.setattr(voice_clone, "TTS_CONCURRENCY", 1)
    monkeypatch.setattr(voice_clone, "trim_and_normalize", lambda p: 0.0)
    monkeypatch.setattr(voice_clone, "_load_directions", lambda pid: {})

    calls: list[str] = []

    def fake_synth(text, out_path, *a, **k):
        calls.append(text)
        _wav(out_path, [0, 100] * 5512)  # 0.25s

    monkeypatch.setattr(voice_clone, "_synth_line_with_retry", fake_synth)

    shots = [_Shot("第一句", "第二句"), _Shot("第三句")]
    first = voice_clone.generate_script_voices_clone("p1", shots, "voice-1")
    assert len(calls) == 3 and len(first) == 3

    # 第二次：全命中缓存，不再调用合成
    second = voice_clone.generate_script_voices_clone("p1", shots, "voice-1")
    assert len(calls) == 3
    assert second == first

    # 只改一句：只重录这一句
    shots[0].lines[1].text = "第二句改过"
    third = voice_clone.generate_script_voices_clone("p1", shots, "voice-1")
    assert len(calls) == 4 and calls[-1] == "第二句改过"
    assert set(third) == {"s01_0", "s01_1", "s02_0"}


def test_tts_cache_key_changes_with_params():
    base = voice_clone._cache_key("a", "v", "m", 1.0, 1.0, None)
    assert base != voice_clone._cache_key("b", "v", "m", 1.0, 1.0, None)
    assert base != voice_clone._cache_key("a", "v", "m", 1.06, 1.0, None)
    assert base != voice_clone._cache_key("a", "v", "m", 1.0, 1.02, None)
    assert base != voice_clone._cache_key("a", "v", "m", 1.0, 1.0, "兴奋")
    assert base == voice_clone._cache_key("a", "v", "m", 1.0, 1.0, None)


# ---------- 批量抽帧回退 ----------

def test_render_stills_batch_falls_back_to_cli(tmp_path, monkeypatch):
    monkeypatch.setattr(renderer, "_batch_available", lambda: False)
    monkeypatch.setattr(renderer, "_ensure_registry", lambda *_: None)
    calls: list[int] = []

    def fake_still(props, frame, out, log=None, composition=None):
        calls.append(frame)
        return 0

    monkeypatch.setattr(renderer, "render_still", fake_still)
    items = [{
        "props": tmp_path / "p.json",
        "frames": [(1, tmp_path / "a.png"), (2, tmp_path / "b.png")],
        "composition": "DataVideo",
    }]
    rc = renderer.render_stills_batch(items, tmp_path / "l.log")
    assert rc == 0 and calls == [1, 2]
