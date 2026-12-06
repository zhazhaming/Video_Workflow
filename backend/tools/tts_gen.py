# -*- coding: utf-8 -*-
"""按 script.json 生成逐句配音（包装 services/voice.py，供 skill 流程直调，不依赖 FastAPI）。

用法:
    python tools/tts_gen.py --pid <pid> --script storage/projects/<pid>/script.json \
        [--rate "+8%"]
    # 默认音色 = TTS_CLONE_VOICE（Bella 新闻播报 loongbella_v2），无需 --voice
    # 显式指定其他音色:
    python tools/tts_gen.py --pid <pid> --script ... --voice clone:<voice_id> [--clone-model ...]
    python tools/tts_gen.py --pid <pid> --script ... --voice zh-CN-YunjianNeural   # 回退 edge-tts

输出（stdout JSON）: {"pid", "voice_dir", "durations": {"s01_0": 2.31, ...}}
逐句 wav 落在 remotion-engine/public/voice/projects/<pid>/，line id 约定 s{镜2位}_{句序}。
"""
import argparse
import json
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(BACKEND_DIR / ".env")

from app.config import TTS_CLONE_VOICE  # noqa: E402
from app.schemas import ScriptDraft  # noqa: E402
from app.services.voice import generate_script_voices  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser(description="script.json -> 逐句配音 wav")
    ap.add_argument("--pid", required=True)
    ap.add_argument("--script", required=True, type=Path, help="script.json 路径")
    ap.add_argument("--voice", default=None, help="edge-tts 音色，或 clone:<voice_id>（克隆音色），缺省用 TTS_VOICE 环境变量")
    ap.add_argument("--rate", default=None, help='语速，形如 "+6%%"，缺省用 TTS_RATE 环境变量')
    ap.add_argument("--clone-model", default=None, help="克隆音色的合成模型，缺省用 TTS_CLONE_MODEL 环境变量")
    args = ap.parse_args()

    if not args.script.exists():
        print(json.dumps({"error": f"script.json 不存在: {args.script}"}, ensure_ascii=False))
        return 1

    draft = ScriptDraft.model_validate(json.loads(args.script.read_text(encoding="utf-8")))

    # 克隆音色（CosyVoice）优先；失败/欠费自动回退 edge-tts，不让整条流水线卡死。
    # 2026-12-02：阿里云百炼欠费，克隆链路 17/17 全失败 —— 默认回退在用户明确充值前生效。
    EDGE_FALLBACK = os.getenv("TTS_EDGE_FALLBACK_VOICE") or "zh-CN-YunjianNeural"

    def _edge(fallback_from: str = "") -> dict:
        if fallback_from:
            print(f"[voice] 克隆音色不可用（{fallback_from}），回退 edge-tts：{EDGE_FALLBACK}", file=sys.stderr)
        kwargs = {"voice": EDGE_FALLBACK}
        if args.rate:
            kwargs["rate"] = args.rate
        return generate_script_voices(args.pid, draft.shots, **kwargs)

    def _clone(voice_id: str) -> dict:
        from app.services.voice_clone import generate_script_voices_clone

        return generate_script_voices_clone(
            args.pid,
            draft.shots,
            voice_id=voice_id,
            model=args.clone_model,
            rate=args.rate,
        )

    try:
        default_clone_voice = os.getenv("TTS_CLONE_VOICE", TTS_CLONE_VOICE)
        if args.voice is None and default_clone_voice:
            # 默认音色：不传 --voice 时自动走克隆链路
            durations = _clone(default_clone_voice)
        elif args.voice and args.voice.startswith("clone:"):
            durations = _clone(args.voice.split(":", 1)[1].strip())
        else:
            kwargs = {}
            if args.voice:
                kwargs["voice"] = args.voice
            if args.rate:
                kwargs["rate"] = args.rate
            durations = generate_script_voices(args.pid, draft.shots, **kwargs)
    except Exception as exc:  # 欠费/限流/无网络都走这里
        if args.voice and not args.voice.startswith("clone:"):
            raise  # 用户显式指定了 edge 音色还失败，就是真失败，交给上层报错
        durations = _edge(f"{type(exc).__name__}: {str(exc)[:120]}")

    from app.config import REMOTION_PUBLIC, VOICE_PUBLIC_SUBDIR

    result = {
        "pid": args.pid,
        "voice_dir": str(REMOTION_PUBLIC / VOICE_PUBLIC_SUBDIR / args.pid),
        "durations": durations,
    }
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
