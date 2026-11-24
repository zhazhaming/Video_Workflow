# -*- coding: utf-8 -*-
"""自有声音复刻 CLI（阿里云百炼 CosyVoice 声音复刻，复刻免费）。

用法:
    python tools/clone_voice.py --check storage/voice_clone/my.wav        # 校验录音
    python tools/clone_voice.py --audio-url <公网直链> --prefix azha       # 复刻（要求公网可下载直链）
    python tools/clone_voice.py --list                                    # 已复刻音色
    python tools/clone_voice.py --try <voice_id> [--try-text "句子"]       # 单句试听

录音要求（官方）: WAV/MP3/M4A；10~20 秒最佳（最长 60s）；采样率 ≥16kHz；≤10MB；
≥5 秒连续清晰朗读；停顿 ≤2 秒；无噪声/音乐/他人声音。

输出 stdout JSON: {"voice_id": ...} / {"voices": [...]} / {"audio": ...}
"""
import argparse
import json
import sys
import time
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(BACKEND_DIR / ".env")

from app.config import (  # noqa: E402
    DASHSCOPE_API_KEY,
    DASHSCOPE_WORKSPACE_ID,
    STORAGE_DIR,
    TTS_CLONE_MODEL,
)
from app.services.voice import trim_and_normalize, _voice_file_duration  # noqa: E402
from app.services.voice_clone import (  # noqa: E402
    _rate_multiplier,
    _synth_line_with_retry,
)

MAX_BYTES = 10 * 1024 * 1024
MIN_SECONDS, MAX_SECONDS, BEST_MIN, BEST_MAX = 5.0, 60.0, 10.0, 20.0
MIN_SR = 16000
OK_STATES = {"OK", "READY", "AVAILABLE", "DEPLOYED", "SUCCEEDED"}


def _audio_info(path: Path) -> dict:
    """读格式/时长/采样率（wav 直读，mp3/m4a 走 mutagen）。"""
    suffix = path.suffix.lower()
    if suffix == ".wav":
        import wave

        with wave.open(str(path), "rb") as w:
            return {
                "format": "wav",
                "seconds": round(w.getnframes() / float(w.getframerate()), 2),
                "sample_rate": w.getframerate(),
                "channels": w.getnchannels(),
            }
    from mutagen import File as MutagenFile

    m = MutagenFile(str(path))
    if m is None or m.info is None:
        raise ValueError(f"无法解析音频: {path.name}")
    return {
        "format": suffix.lstrip("."),
        "seconds": round(float(m.info.length), 2),
        "sample_rate": int(m.info.sample_rate),
        "channels": getattr(m.info, "channels", 0),
    }


def cmd_check(path: Path) -> int:
    if not path.exists():
        print(json.dumps({"error": f"文件不存在: {path}"}, ensure_ascii=False))
        return 1
    problems: list[str] = []
    try:
        info = _audio_info(path)
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"error": f"音频无法解析: {e}"}, ensure_ascii=False))
        return 1
    size = path.stat().st_size
    if path.suffix.lower() not in (".wav", ".mp3", ".m4a"):
        problems.append(f"格式 {path.suffix} 不支持（WAV/MP3/M4A）")
    if size > MAX_BYTES:
        problems.append(f"大小 {size / 1048576:.1f}MB 超过 10MB")
    sec = info["seconds"]
    if sec < MIN_SECONDS:
        problems.append(f"时长 {sec}s 不足 {MIN_SECONDS:.0f}s")
    if sec > MAX_SECONDS:
        problems.append(f"时长 {sec}s 超过 {MAX_SECONDS:.0f}s（截一段 10~20 秒即可）")
    elif sec < BEST_MIN or sec > BEST_MAX:
        problems.append(f"时长 {sec}s 不在推荐区间 {BEST_MIN:.0f}~{BEST_MAX:.0f}s（可接受但不理想）")
    if info["sample_rate"] < MIN_SR:
        problems.append(f"采样率 {info['sample_rate']}Hz 低于 16kHz")
    result = {"file": str(path), **info, "size_mb": round(size / 1048576, 2), "problems": problems}
    print(json.dumps(result, ensure_ascii=False))
    return 0 if not problems else 1


def _require_key() -> tuple[str, str]:
    if not DASHSCOPE_API_KEY:
        raise RuntimeError("缺少 DASHSCOPE_API_KEY：请在 backend/.env 配置百炼 API Key")
    return DASHSCOPE_API_KEY, DASHSCOPE_WORKSPACE_ID or None


def cmd_clone(audio: Path | None, audio_url: str | None, prefix: str, model: str, wait_seconds: int) -> int:
    from dashscope.audio.tts_v2.enrollment import VoiceEnrollmentService

    key, ws = _require_key()
    url = None
    if audio_url:
        url = audio_url.strip()
        import httpx

        # 复刻服务要求公网可下载直链：HEAD 不过再试 GET（部分主机不支持 HEAD）
        probe = httpx.head(url, timeout=30, follow_redirects=True)
        if probe.status_code != 200:
            probe = httpx.get(url, timeout=30, follow_redirects=True)
        if probe.status_code != 200:
            print(json.dumps({
                "error": f"URL 不可直接下载（HTTP {probe.status_code}）：复刻服务会自己拉取该地址，必须公网可访问",
            }, ensure_ascii=False))
            return 1
    elif audio:
        if not audio.exists():
            print(json.dumps({"error": f"音频不存在: {audio}"}, ensure_ascii=False))
            return 1
        print(json.dumps({
            "error": "本地文件不能直接复刻：create_voice 只接受公网可下载的音频直链（http/https）。",
            "建议": [
                "推荐：开通阿里云 OSS（免费额度）→ 建桶（华北2、公共读）→ 控制台上传该文件 → 复制对象 URL → 用 --audio-url 重跑",
                "备选：任意临时公网文件服务（如 tmpfiles.org），注意声音隐私，事后删除",
            ],
        }, ensure_ascii=False))
        return 1
    else:
        print(json.dumps({"error": "需要 --audio-url <公网直链>（本地文件无法直接复刻）"}, ensure_ascii=False))
        return 1

    if not prefix or not prefix.isalnum() or not prefix.isascii() or prefix.isupper():
        print(json.dumps({"error": "prefix 只允许小写字母/数字，<10 字符"}, ensure_ascii=False))
        return 1

    svc = VoiceEnrollmentService(api_key=key, workspace=ws)
    voice_id = svc.create_voice(target_model=model, prefix=prefix, url=url)
    print(f"[clone] voice_id: {voice_id}，等待部署...", flush=True)

    deadline = time.time() + wait_seconds
    while time.time() < deadline:
        time.sleep(5)
        try:
            entries = svc.list_voices(prefix=prefix) or []
        except Exception as e:  # noqa: BLE001 — 查询抖动不中断等待
            print(f"[clone] 状态查询失败（{e}），继续等待...", flush=True)
            continue
        entry = next(
            (v for v in entries if v.get("voice_id") == voice_id), None
        )
        if entry is None:
            continue
        status = ""
        for k in ("status", "voice_status", "state"):
            if k in entry:
                status = str(entry[k]).upper()
                break
        print(f"[clone] 状态: {status or entry}", flush=True)
        if status in OK_STATES:
            print(json.dumps({"voice_id": voice_id, "model": model, "status": status}, ensure_ascii=False))
            return 0
    print(json.dumps({"voice_id": voice_id, "model": model, "status": "pending"}, ensure_ascii=False))
    return 0


def cmd_list(prefix: str | None) -> int:
    from dashscope.audio.tts_v2.enrollment import VoiceEnrollmentService

    key, ws = _require_key()
    svc = VoiceEnrollmentService(api_key=key, workspace=ws)
    entries = svc.list_voices(prefix=prefix) or []
    print(json.dumps({"voices": entries}, ensure_ascii=False, default=str))
    return 0


def cmd_try(voice_id: str, text: str, model: str) -> int:
    from app.config import TTS_RATE
    from app.services.voice_clone import _pitch_multiplier
    from app.services.voice import _scene_pitch

    key, ws = _require_key()
    out_dir = STORAGE_DIR / "voice_clone"
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"try_{voice_id}.wav"
    _synth_line_with_retry(
        text, out, voice_id, model,
        _rate_multiplier(TTS_RATE), _pitch_multiplier(_scene_pitch(text)),
        api_key=key, workspace=ws,
    )
    trim_and_normalize(out)
    print(json.dumps({"audio": str(out), "seconds": round(_voice_file_duration(out), 2)}, ensure_ascii=False))
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="CosyVoice 声音复刻管理")
    ap.add_argument("--check", type=Path, help="校验录音是否满足复刻要求")
    ap.add_argument("--audio", type=Path, help="用于复刻的本地录音（会提示如何提供公网直链）")
    ap.add_argument("--audio-url", help="复刻参考音频的公网直链（http/https，服务会自行下载）")
    ap.add_argument("--prefix", default="myvoice", help="音色名前缀（小写字母/数字，<10 字符）")
    ap.add_argument("--model", default=TTS_CLONE_MODEL, help="目标合成模型（复刻音色与之绑定）")
    ap.add_argument("--wait-seconds", type=int, default=120, help="等待部署完成的秒数")
    ap.add_argument("--list", dest="list_voices", nargs="?", const="", default=None,
                    help="列出已复刻音色（可选 prefix 过滤）")
    ap.add_argument("--try", dest="try_voice", help="用该 voice_id 合成试听")
    ap.add_argument("--try-text", default="每日介绍一家公司，今天这家：蜜雪冰城。你以为它靠卖奶茶赚钱？其实它赚的是加盟商的钱。",
                    help="试听文本")
    args = ap.parse_args()

    if args.check:
        return cmd_check(args.check)
    if args.try_voice:
        return cmd_try(args.try_voice, args.try_text, args.model)
    if args.list_voices is not None:
        return cmd_list(args.list_voices or None)
    if args.audio or args.audio_url:
        return cmd_clone(args.audio, args.audio_url, args.prefix, args.model, args.wait_seconds)
    ap.print_help()
    return 1


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
