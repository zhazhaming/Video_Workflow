# -*- coding: utf-8 -*-
"""CosyVoice 克隆音色配音（阿里云百炼声音复刻）。

与 edge-tts 链路（voice.py）的分工：
- edge：整场合成 + WordBoundary 切句，句间语调带上下文；
- 克隆：API 没有 WordBoundary，逐句直接合成（每句 ≤20 字是配音技术上限，不是写稿字数规则；
  克隆音色是固定 timbre，短句稳定性足够），问句/感叹句靠 pitch 微调保留表情。

裁剪静音、响度归一、实测时长全部复用 voice.py，逐句 wav 契约不变，
下游 props / 预混 / 时间轴零改动。

命令行入口：tools/tts_gen.py --voice clone:<voice_id>；复刻管理见 tools/clone_voice.py。
"""
import hashlib
import json
import os
import re
import shutil
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import httpx

from ..config import (
    DASHSCOPE_API_KEY,
    DASHSCOPE_WORKSPACE_ID,
    PROJECTS_DIR,
    STORAGE_DIR,
    TTS_CLONE_MODEL,
    TTS_RATE,
)
from .pipeline import line_id
from .voice import (
    TTS_RETRIES,
    TTS_RETRY_DELAY,
    TTS_TIMEOUT_SECONDS,
    _scene_pitch,
    _voice_dir,
    _voice_file_duration,
    trim_and_normalize,
)


def _rate_multiplier(rate: str | None) -> float:
    """edge 风格 "+6%" → CosyVoice 倍数 1.06（官方范围 0.5~2.0，超出钳制）。"""
    if not rate:
        return 1.0
    m = re.match(r"^([+-]?\d+(?:\.\d+)?)\s*%$", rate.strip())
    if not m:
        return 1.0
    v = 1.0 + float(m.group(1)) / 100.0
    return round(max(0.5, min(v, 2.0)), 3)


def _pitch_multiplier(pitch: str | None) -> float:
    """edge 风格 "+2Hz" → CosyVoice 倍数 1.02（问句/感叹句微提音高）。"""
    if not pitch:
        return 1.0
    m = re.match(r"^([+-]?\d+(?:\.\d+)?)\s*Hz$", pitch.strip())
    if not m:
        return 1.0
    v = 1.0 + float(m.group(1)) / 100.0
    return round(max(0.5, min(v, 2.0)), 3)


_SPOKEN_SUBS = {
    # 长得像缩写、实际按单词读的专有名词：TTS 输入替换，字幕保持原文
    "JSON": "杰森",
    "diff": "迪夫",
    # openmausbot-vibe：德语词 Maus（老鼠梗）按社区音译读「毛斯」；长名先替换避免子串二次命中
    "OpenMausBot": "Open毛斯Bot",
    "Maus": "毛斯",
}


def _apply_pronunciation(text: str) -> str:
    """专有名词读音修正（仅影响合成读音，不影响字幕/时长契约）。"""
    for wrong, right in _SPOKEN_SUBS.items():
        text = re.sub(re.escape(wrong), right, text, flags=re.IGNORECASE)
    return text


def _load_directions(project_id: str) -> dict[str, str]:
    """可选的逐镜情绪指令：storage/projects/<pid>/voice_direction.json，形如 {"1": "兴奋..."}。

    qwen-audio-3.1-tts 系列支持 free-style 指令（情绪/语速/重音），指令注入 input.instruction。
    """
    path = PROJECTS_DIR / project_id / "voice_direction.json"
    if not path.exists():
        return {}
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
        return {str(k): str(v).strip() for k, v in raw.items() if str(v).strip()}
    except Exception:  # noqa: BLE001 — 指令文件坏了不阻塞配音
        return {}


def _synth_line(
    text: str,
    out_path: Path,
    voice_id: str,
    model: str,
    rate_mult: float,
    pitch_mult: float,
    api_key: str | None = None,
    workspace: str | None = None,
    instruction: str | None = None,
) -> None:
    """单句合成：非流式 REST 返回 24h 有效音频 URL，下载落 wav。"""
    from dashscope.audio.http_tts import HttpSpeechSynthesizer

    extra = (
        {"instruction": instruction}
        if instruction and model.startswith("qwen-audio")
        else {}
    )  # free-style 指令仅 qwen-audio-3.1-tts 系支持；CosyVoice 不识别该字段
    result = HttpSpeechSynthesizer.call(
        model=model,
        text=text,
        voice=voice_id,
        audio_format="wav",
        sample_rate=24000,
        rate=rate_mult,
        pitch=pitch_mult,
        api_key=api_key or None,
        workspace=workspace or None,
        **extra,
    )
    status = getattr(result, "status_code", None)
    if status is not None and status != 200:
        raise RuntimeError(f"CosyVoice 合成失败（{result.code}）：{result.message}")
    data = getattr(result, "audio_data", None)
    if data:
        out_path.write_bytes(data)
    else:
        url = getattr(result, "audio_url", None)
        if not url:
            raise RuntimeError("CosyVoice 未返回音频（audio_url 为空）")
        with httpx.Client(timeout=60, follow_redirects=True) as http:
            resp = http.get(url)
            resp.raise_for_status()
        out_path.write_bytes(resp.content)
    if not out_path.exists() or out_path.stat().st_size == 0:
        raise RuntimeError("CosyVoice 音频为空")


def _synth_line_with_retry(
    text: str,
    out_path: Path,
    voice_id: str,
    model: str,
    rate_mult: float,
    pitch_mult: float,
    api_key: str | None = None,
    workspace: str | None = None,
    instruction: str | None = None,
) -> None:
    """与 edge 链路同参的重试/超时兜底；超时用 daemon 线程，不挂死流水线。"""
    last: Exception | None = None
    for attempt in range(1, TTS_RETRIES + 1):
        box: dict = {}

        def _run():
            try:
                _synth_line(
                    text, out_path, voice_id, model, rate_mult, pitch_mult,
                    api_key, workspace, instruction,
                )
            except Exception as e:  # noqa: BLE001 — 网络/服务端异常统一重试
                box["err"] = e

        worker = threading.Thread(target=_run, daemon=True)
        worker.start()
        worker.join(TTS_TIMEOUT_SECONDS)
        if worker.is_alive():
            last = RuntimeError(f"CosyVoice 合成超时（{TTS_TIMEOUT_SECONDS}s）")
            out_path.unlink(missing_ok=True)
        elif "err" in box:
            last = box["err"]
            out_path.unlink(missing_ok=True)
        else:
            return
        if attempt < TTS_RETRIES:
            print(
                f"[voice-clone] 第 {attempt} 次失败（{type(last).__name__}: {last}），重试...",
                flush=True,
            )
            time.sleep(TTS_RETRY_DELAY * attempt)
    raise RuntimeError(f"CosyVoice 配音失败（连续 {TTS_RETRIES} 次）：{last}") from last


# 内容寻址缓存：文本/音色/模型/语速/音高/指令任一变化才重录。
# 缓存的是“裁剪 + 响度归一之后”的成品 wav，命中即字节级复用，时长与音质不变。
_TTS_CACHE_VERSION = "v1"
TTS_CONCURRENCY = max(1, int(os.getenv("TTS_CONCURRENCY", "4")))


def _cache_key(
    text: str,
    voice_id: str,
    model: str,
    rate_mult: float,
    pitch_mult: float,
    instruction: str | None,
) -> str:
    raw = "\x1f".join(
        [
            _TTS_CACHE_VERSION,
            text,
            voice_id,
            model,
            f"{rate_mult:.4f}",
            f"{pitch_mult:.4f}",
            instruction or "",
        ]
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:32]


def _synth_one_cached(
    *,
    text: str,
    out_path: Path,
    cache_dir: Path,
    voice_id: str,
    model: str,
    rate_mult: float,
    pitch_mult: float,
    instruction: str | None,
) -> tuple[float, bool]:
    """合成单句（命中缓存直接复制）。返回 (时长, 是否命中)。"""
    key = _cache_key(text, voice_id, model, rate_mult, pitch_mult, instruction)
    cached = cache_dir / f"{key}.wav"
    if cached.exists() and cached.stat().st_size > 1024:
        try:
            shutil.copy2(cached, out_path)
            return _voice_file_duration(out_path), True
        except Exception:  # noqa: BLE001 — 缓存损坏就当未命中重录
            cached.unlink(missing_ok=True)
            out_path.unlink(missing_ok=True)

    _synth_line_with_retry(
        text,
        out_path,
        voice_id,
        model,
        rate_mult,
        pitch_mult,
        api_key=DASHSCOPE_API_KEY,
        workspace=DASHSCOPE_WORKSPACE_ID,
        instruction=instruction,
    )
    trim_and_normalize(out_path)
    dur = _voice_file_duration(out_path)
    try:
        shutil.copy2(out_path, cached)
    except OSError:
        pass  # 缓存写失败不影响出片
    return dur, False


def generate_script_voices_clone(
    project_id: str,
    shots,
    voice_id: str,
    model: str | None = None,
    rate: str | None = None,
) -> dict[str, float]:
    """逐句合成克隆音色配音，返回 {line_id: 实测秒数}（与 edge 链路同契约）。

    改一句台词只重录那一句：未命中缓存的句子按 TTS_CONCURRENCY（默认 4）并发合成，
    命中缓存的句子直接复制成品 wav。缓存目录不进 public/，不会被渲染打包。
    """
    if not voice_id:
        raise ValueError("缺少克隆音色 voice_id（--voice clone:<voice_id>）")
    if not DASHSCOPE_API_KEY:
        raise RuntimeError("缺少 DASHSCOPE_API_KEY：请在 backend/.env 配置百炼 API Key")

    model = model or TTS_CLONE_MODEL
    rm = _rate_multiplier(rate if rate is not None else TTS_RATE)
    directions = _load_directions(project_id)
    out_dir = _voice_dir(project_id)
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir = STORAGE_DIR / "tts_cache" / project_id
    cache_dir.mkdir(parents=True, exist_ok=True)

    tasks: list[dict] = []
    expected: set[str] = set()
    for si, shot in enumerate(shots):
        instr = directions.get(str(si + 1))
        for li, line in enumerate(shot.lines):
            text = (line.text or "").strip()
            if not text:
                continue
            lid = line_id(si, li)
            expected.add(f"{lid}.wav")
            tasks.append(
                {
                    "lid": lid,
                    "text": text,
                    "spoken": _apply_pronunciation(text),
                    "pitch": _pitch_multiplier(_scene_pitch(text)),
                    "instruction": instr,
                    "out": out_dir / f"{lid}.wav",
                }
            )

    # 脚本删句/改行号后清掉过期 wav，避免旧句被误当成有效配音
    for stale in out_dir.glob("s*_*.wav"):
        if stale.name not in expected:
            stale.unlink(missing_ok=True)

    if not tasks:
        return {}

    durations: dict[str, float] = {}
    errors: list[Exception] = []
    workers = min(TTS_CONCURRENCY, len(tasks))

    def _run(task: dict) -> tuple[str, float, bool]:
        dur, hit = _synth_one_cached(
            text=task["spoken"],
            out_path=task["out"],
            cache_dir=cache_dir,
            voice_id=voice_id,
            model=model,
            rate_mult=rm,
            pitch_mult=task["pitch"],
            instruction=task["instruction"],
        )
        return task["lid"], dur, hit

    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {pool.submit(_run, t): t for t in tasks}
        for fut in as_completed(futures):
            task = futures[fut]
            try:
                lid, dur, hit = fut.result()
            except Exception as e:  # noqa: BLE001 — 汇总后统一抛，避免半截成品
                errors.append(e)
                continue
            durations[lid] = round(dur, 3)
            mark = "缓存" if hit else "合成"
            print(f"[voice-clone] {lid}: {durations[lid]:.2f}s  [{mark}] {task['text']}", flush=True)

    if errors:
        raise RuntimeError(f"CosyVoice 配音失败（{len(errors)}/{len(tasks)} 句）：{errors[0]}")
    return durations
