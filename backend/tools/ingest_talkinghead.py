# -*- coding: utf-8 -*-
"""B 路线素材 ingest：真人素材 → 竖屏归一化 → 静音收紧 → 逐句时间轴 → talkinghead.json。

B 路线（真人口播）和 A 路线最大的区别：时间轴不是 TTS 给的，是真实音频给的。
所以第一步必须把「一段随手录的素材」变成渲染端可直接消费的确定性产物：

1. 归一化：任意分辨率/横竖屏 → 1080×1920 / 30fps；横屏默认上下模糊补边（不裁脸）。
2. 静音收紧（--tighten，默认关闭）：ffmpeg silencedetect 找停顿，按保留段重编码，
   视频与音频同刀口，不会音画不同步。
3. 逐句时间轴：优先用 --transcript（Whisper/WhisperX 的 segments）对齐；
   没有转写时用「语音区间 + 字数占比」估算（可用，但不如 ASR 准）。
4. 音轨抽取：loudnorm 到 -14 LUFS，作为整轨旁白（渲染端只播这一条，保证对齐）。
5. 落盘 talkinghead.json：build_talk_props.py 的唯一输入。

用法:
    # 素材放 <project>/source/ 下可省略 --video
    python -X utf8 backend/tools/ingest_talkinghead.py --project my-pid --video D:\\clips\\talk.mp4
    # 收紧停顿 + 用 Whisper 转写对齐
    python -X utf8 backend/tools/ingest_talkinghead.py --project my-pid --video ... --tighten --transcript asr.json
    # 只看会怎么处理，不动文件
    python -X utf8 backend/tools/ingest_talkinghead.py --project my-pid --video ... --dry-run

转写 JSON 支持：{"segments":[{"start":1.2,"end":3.4,"text":"..."}]}（whisper / whisperX / faster-whisper 通用）。

退出码：0 成功 ｜ 1 处理失败 ｜ 2 输入错误
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from difflib import SequenceMatcher
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from app.services import routes  # noqa: E402

WIDTH, HEIGHT, FPS = 1080, 1920, 30
SILENCE_RE = re.compile(r"silence_(start|end):\s*(-?[\d.]+)")
PUNCT_RE = re.compile(r"[，。！？；：、,.!?:;…—\s]")


class IngestError(RuntimeError):
    pass


def _now() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def _core(text: str) -> int:
    return len(PUNCT_RE.sub("", text or ""))


def sh(cmd: list[str], timeout: int = 1800) -> str:
    """跑外部命令（ffmpeg/ffprobe），失败时带上 stderr 尾部。"""
    proc = subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
    )
    if proc.returncode != 0:
        tail = "\n".join((proc.stderr or "").strip().splitlines()[-12:])
        raise IngestError(f"命令失败（{proc.returncode}）：{' '.join(cmd[:4])} ...\n{tail}")
    return proc.stderr or ""


def ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if not exe:
        raise IngestError("找不到 ffmpeg（B 路线需要 ffmpeg/ffprobe 在 PATH 里）")
    return exe


def ffprobe() -> str:
    exe = shutil.which("ffprobe")
    if not exe:
        raise IngestError("找不到 ffprobe（B 路线需要 ffmpeg/ffprobe 在 PATH 里）")
    return exe


def probe(path: Path) -> dict:
    proc = subprocess.run(
        [
            ffprobe(),
            "-v",
            "error",
            "-print_format",
            "json",
            "-show_format",
            "-show_streams",
            str(path),
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=120,
    )
    if proc.returncode != 0:
        tail = "\n".join((proc.stderr or "").strip().splitlines()[-8:])
        raise IngestError(f"ffprobe 失败：{tail}")
    data = json.loads(proc.stdout or "{}")
    streams = data.get("streams") or []
    video = next((s for s in streams if s.get("codec_type") == "video"), None)
    audio = next((s for s in streams if s.get("codec_type") == "audio"), None)
    if not video:
        raise IngestError(f"素材没有视频流：{path}")
    if not audio:
        raise IngestError(f"素材没有音频流：{path}（口播必须带声音）")
    duration = float(data.get("format", {}).get("duration") or video.get("duration") or 0)
    if duration <= 0.5:
        raise IngestError(f"素材时长异常：{duration}s")
    return {
        "duration": duration,
        "width": int(video.get("width") or 0),
        "height": int(video.get("height") or 0),
        "fps": video.get("r_frame_rate"),
        "has_audio": True,
    }


def detect_silences(path: Path, noise_db: float, min_silence: float) -> list[tuple[float, float]]:
    stderr = sh(
        [
            ffmpeg(),
            "-hide_banner",
            "-nostats",
            "-i",
            str(path),
            "-af",
            f"silencedetect=noise={noise_db:g}dB:d={min_silence:g}",
            "-f",
            "null",
            "-",
        ],
        timeout=900,
    )
    silences: list[tuple[float, float]] = []
    start = None
    for line in stderr.splitlines():
        m = SILENCE_RE.search(line)
        if not m:
            continue
        value = float(m.group(2))
        if m.group(1) == "start":
            start = value
        elif start is not None:
            silences.append((start, value))
            start = None
    return silences


def speech_regions(duration: float, silences: list[tuple[float, float]], pad: float = 0.10) -> list[tuple[float, float]]:
    """静音取反 → 语音区间；相邻区间间隔 < 0.18s 合并，避免字幕被切碎。"""
    if not silences:
        return [(0.0, duration)]
    regions: list[tuple[float, float]] = []
    cursor = 0.0
    for s, e in sorted(silences):
        s = max(0.0, s - pad)
        e = min(duration, e + pad)
        if s - cursor > 0.12:
            regions.append((cursor, s))
        cursor = max(cursor, e)
    if duration - cursor > 0.12:
        regions.append((cursor, duration))
    merged: list[tuple[float, float]] = []
    for s, e in regions:
        if merged and s - merged[-1][1] < 0.18:
            merged[-1] = (merged[-1][0], e)
        else:
            merged.append((s, e))
    return merged or [(0.0, duration)]


def keep_segments(duration: float, silences: list[tuple[float, float]], pad: float = 0.10) -> list[tuple[float, float]]:
    """收紧用：静音前后各留 pad，其余整段保留；过短碎片合并。"""
    keep: list[tuple[float, float]] = []
    cursor = 0.0
    for s, e in sorted(silences):
        cut_s, cut_e = max(0.0, s + pad), min(duration, e - pad)
        if cut_s > cursor + 0.05:
            keep.append((cursor, cut_s))
        cursor = max(cursor, cut_e)
    if duration > cursor + 0.05:
        keep.append((cursor, duration))
    out: list[tuple[float, float]] = []
    for s, e in keep:
        if e - s < 0.20:
            continue
        if out and s - out[-1][1] < 0.05:
            out[-1] = (out[-1][0], e)
        else:
            out.append((s, e))
    return out


def normalize(src: Path, dst: Path, fit: str) -> None:
    """1080×1920 / 30fps 归一化；fit=cover 满屏裁切，blur 上下模糊补边。"""
    dst.parent.mkdir(parents=True, exist_ok=True)
    if fit == "blur":
        vf = (
            "split=2[bg][fg];"
            f"[bg]scale={WIDTH}:{HEIGHT}:force_original_aspect_ratio=increase,"
            f"crop={WIDTH}:{HEIGHT},boxblur=32:2,eq=brightness=-0.06[bg2];"
            f"[fg]scale={WIDTH}:-2[fg2];"
            "[bg2][fg2]overlay=(W-w)/2:(H-h)/2,setsar=1"
        )
    else:
        vf = (
            f"scale={WIDTH}:{HEIGHT}:force_original_aspect_ratio=increase,"
            f"crop={WIDTH}:{HEIGHT},setsar=1"
        )
    sh(
        [
            ffmpeg(), "-y", "-hide_banner", "-i", str(src),
            "-vf", vf, "-r", str(FPS), "-fps_mode", "cfr",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
            str(dst),
        ],
        timeout=3600,
    )


def tighten(src: Path, dst: Path, keeps: list[tuple[float, float]], work: Path) -> None:
    """按保留段重编码（视频+音频同刀口），失败不产出半成品。"""
    if len(keeps) <= 1:
        shutil.copy2(src, dst)
        return
    parts_v, parts_a, chains = [], [], []
    for i, (s, e) in enumerate(keeps):
        chains.append(f"[0:v]trim=start={s:.3f}:end={e:.3f},setpts=PTS-STARTPTS[v{i}]")
        chains.append(f"[0:a]atrim=start={s:.3f}:end={e:.3f},asetpts=PTS-STARTPTS[a{i}]")
        parts_v.append(f"[v{i}]")
        parts_a.append(f"[a{i}]")
    chains.append(
        "".join(f"{v}{a}" for v, a in zip(parts_v, parts_a))
        + f"concat=n={len(keeps)}:v=1:a=1[v][a]"
    )
    work.parent.mkdir(parents=True, exist_ok=True)
    script = work
    script.write_text(";\n".join(chains), encoding="utf-8")
    sh(
        [
            ffmpeg(), "-y", "-hide_banner", "-i", str(src),
            "-filter_complex_script", str(script),
            "-map", "[v]", "-map", "[a]",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
            str(dst),
        ],
        timeout=3600,
    )


def extract_audio(video: Path, wav: Path) -> None:
    wav.parent.mkdir(parents=True, exist_ok=True)
    sh(
        [
            ffmpeg(), "-y", "-hide_banner", "-i", str(video),
            "-vn", "-ac", "1", "-ar", "48000",
            "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
            "-c:a", "pcm_s16le", str(wav),
        ],
        timeout=1200,
    )


def _speech_mapper(regions: list[tuple[float, float]]):
    total = sum(e - s for s, e in regions)
    bounds: list[tuple[float, float, float]] = []
    acc = 0.0
    for s, e in regions:
        bounds.append((acc, acc + (e - s), s))
        acc += e - s

    def to_real(offset: float) -> float:
        offset = min(max(0.0, offset), max(0.0, total - 1e-6))
        for begin, end, real in bounds:
            if offset <= end:
                return real + (offset - begin)
        return regions[-1][1]

    return to_real, total


def align_by_proportion(script: dict, regions: list[tuple[float, float]]) -> list[dict]:
    to_real, total_speech = _speech_mapper(regions)
    flat: list[dict] = []
    for si, shot in enumerate(script.get("shots") or [], start=1):
        for li, line in enumerate(shot.get("lines") or []):
            text = str(line.get("text") if isinstance(line, dict) else line or "").strip()
            if text:
                flat.append({"id": f"s{si:02d}_{li}", "shot": si, "text": text})
    weights = [max(2, _core(item["text"])) for item in flat]
    total_w = sum(weights) or 1
    acc = 0.0
    out: list[dict] = []
    for item, w in zip(flat, weights):
        start = to_real(acc / total_w * total_speech)
        acc += w
        end = to_real(acc / total_w * total_speech)
        out.append({**item, "start": round(start, 3), "dur": round(max(0.6, end - start), 3)})
    return out


def align_by_transcript(script: dict, transcript: dict) -> list[dict]:
    """把每句台词匹配到转写 segment；匹配不上的句子按相邻 segment 插值。"""
    segments = [
        s
        for s in (transcript.get("segments") or [])
        if isinstance(s, dict) and s.get("start") is not None and s.get("text")
    ]
    if not segments:
        raise IngestError("transcript 里没有 segments[{start,end,text}]")
    segs = sorted(segments, key=lambda s: float(s["start"]))
    flat: list[dict] = []
    for si, shot in enumerate(script.get("shots") or [], start=1):
        for li, line in enumerate(shot.get("lines") or []):
            text = str(line.get("text") if isinstance(line, dict) else line or "").strip()
            if text:
                flat.append({"id": f"s{si:02d}_{li}", "shot": si, "text": text})

    used = 0
    out: list[dict] = []
    for li, item in enumerate(flat):
        best, best_score = used, 0.0
        for j in range(used, min(len(segs), used + 4)):
            score = SequenceMatcher(None, _core(item["text"]), _core(str(segs[j].get("text") or ""))).ratio()
            if score > best_score:
                best, best_score = j, score
        seg = segs[min(best, len(segs) - 1)]
        start = float(seg.get("start") or 0.0)
        end = float(seg.get("end") or start + 1.0)
        nxt = segs[min(best + 1, len(segs) - 1)]
        if end <= start:
            end = start + 1.0
        # 一句跨多个 segment（解说词比转写长）时，向后吃掉相邻 segment
        while best + 1 < len(segs) and str(segs[best + 1].get("text") or "").strip() and \
                _core(item["text"]) > _core(str(seg.get("text") or "")) * 1.6 and best < used + 6:
            best += 1
            end = float(segs[best].get("end") or end)
        used = min(best + 1, len(segs) - 1)
        out.append({**item, "start": round(start, 3), "dur": round(max(0.6, end - start), 3)})
    return out


def map_after_cuts(lines: list[dict], keeps: list[tuple[float, float]]) -> list[dict]:
    """把原始时间轴映射到收紧后的时间轴（被删区间内的点吸附到切口后）。"""
    if not keeps:
        return lines
    removed_before = [(s, e) for s, e in _removed(keeps)]

    def shift(t: float) -> float:
        delta = 0.0
        for s, e in removed_before:
            if t >= e:
                delta += e - s
            elif t > s:
                delta += t - s
        return max(0.0, t - delta)

    return [{**item, "start": round(shift(float(item["start"])), 3)} for item in lines]


def _removed(keeps: list[tuple[float, float]]) -> list[tuple[float, float]]:
    out: list[tuple[float, float]] = []
    cursor = 0.0
    for s, e in keeps:
        if s - cursor > 0.001:
            out.append((cursor, s))
        cursor = e
    return out


def ingest(
    project: Path,
    video: Path,
    fit: str = "auto",
    tighten_flag: bool = False,
    silence_db: float = -35.0,
    min_silence: float = 0.35,
    transcript_path: Path | None = None,
    force: bool = False,
    dry_run: bool = False,
) -> dict:
    project = Path(project)
    if not (project / "script.json").exists():
        raise IngestError(f"{project} 缺 script.json：先写文案，再用真实素材对齐")
    video = Path(video)
    if not video.exists():
        raise IngestError(f"素材不存在：{video}")
    pid = project.name
    info = probe(video)
    if fit == "auto":
        fit = "cover" if info["height"] >= info["width"] else "blur"

    out_dir = routes.public_dir() / "video" / "projects" / pid
    voice_dir = routes.public_dir() / "voice" / "projects" / pid
    final_video = out_dir / "talk.mp4"
    final_audio = voice_dir / "talk.wav"
    if final_video.exists() and not force and not dry_run:
        raise IngestError(f"{final_video} 已存在；加 --force 覆盖（会重建时间轴）")

    if dry_run:
        return {
            "ok": True,
            "dryRun": True,
            "pid": pid,
            "source": str(video),
            "probe": info,
            "fit": fit,
            "plannedVideo": str(final_video),
            "plannedAudio": str(final_audio),
        }

    tmp_dir = project / ".tmp_ingest"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    try:
        normalized = tmp_dir / "normalized.mp4"
        normalize(video, normalized, fit)
        norm_info = probe(normalized)

        silences = detect_silences(normalized, silence_db, min_silence)
        cut_report = {"applied": False, "removedSec": 0.0, "cuts": []}
        keeps = keep_segments(norm_info["duration"], silences)
        working = normalized
        if tighten_flag and len(keeps) > 1:
            tightened = tmp_dir / "tightened.mp4"
            tighten(normalized, tightened, keeps, tmp_dir / "tighten.filter")
            removed = [(s, e) for s, e in _removed(keeps)]
            cut_report = {
                "applied": True,
                "removedSec": round(sum(e - s for s, e in removed), 2),
                "cuts": [[round(s, 2), round(e, 2)] for s, e in removed],
            }
            working = tightened

        out_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(working, final_video)
        extract_audio(final_video, final_audio)

        script = json.loads((project / "script.json").read_text(encoding="utf-8-sig"))
        if transcript_path:
            transcript = json.loads(Path(transcript_path).read_text(encoding="utf-8-sig"))
            lines = align_by_transcript(script, transcript)
            asr = "transcript"
        else:
            lines = align_by_proportion(script, speech_regions(norm_info["duration"], silences))
            asr = "proportion"
        if cut_report["applied"]:
            lines = map_after_cuts(lines, keeps)

        final_duration = max(0.6, norm_info["duration"] - cut_report["removedSec"])
        manifest = {
            "pid": pid,
            "route": "b",
            "source": str(video.resolve()),
            "video": final_video.relative_to(routes.public_dir()).as_posix(),
            "audio": final_audio.relative_to(routes.public_dir()).as_posix(),
            "duration": round(final_duration, 3),
            "width": WIDTH,
            "height": HEIGHT,
            "fps": FPS,
            "fit": fit,
            "asr": asr,
            "tighten": cut_report,
            "silences": [[round(s, 2), round(e, 2)] for s, e in silences][:200],
            "lines": lines,
            "createdAt": _now(),
        }
        (project / "talkinghead.json").write_text(
            json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
        )
        return manifest
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def main() -> int:
    ap = argparse.ArgumentParser(description="B 路线：真人口播素材 ingest")
    ap.add_argument("--project", required=True, help="项目 id")
    ap.add_argument("--video", type=Path, default=None, help="口播素材；缺省取 <project>/source/ 最新视频")
    ap.add_argument("--fit", default="auto", choices=["auto", "cover", "blur"])
    ap.add_argument("--tighten", action="store_true", help="自动删停顿/长静音（视频+音频同刀口）")
    ap.add_argument("--silence-db", type=float, default=-35.0)
    ap.add_argument("--min-silence", type=float, default=0.35)
    ap.add_argument("--transcript", type=Path, default=None, help="Whisper/WhisperX JSON（有则精确对齐）")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    project = routes.project_dir(args.project)
    if not project.exists():
        print(json.dumps({"error": f"项目不存在：{project}"}, ensure_ascii=False))
        return 2
    video = args.video or routes.find_source_video(project)
    if not video:
        print(
            json.dumps(
                {"error": "没有素材：把视频放到 <project>/source/ 或传 --video", "project": str(project)},
                ensure_ascii=False,
            )
        )
        return 2

    try:
        manifest = ingest(
            project,
            video,
            fit=args.fit,
            tighten_flag=args.tighten,
            silence_db=args.silence_db,
            min_silence=args.min_silence,
            transcript_path=args.transcript,
            force=args.force,
            dry_run=args.dry_run,
        )
    except (IngestError, OSError, subprocess.SubprocessError, json.JSONDecodeError) as e:
        print(json.dumps({"error": str(e)}, ensure_ascii=False))
        return 1 if isinstance(e, IngestError) else 2

    if manifest.get("dryRun"):
        print(json.dumps(manifest, ensure_ascii=False, indent=1))
        return 0

    print(
        json.dumps(
            {
                "ok": True,
                "video": manifest["video"],
                "audio": manifest["audio"],
                "duration": manifest["duration"],
                "fit": manifest["fit"],
                "asr": manifest["asr"],
                "tighten": manifest["tighten"],
                "lines": len(manifest["lines"]),
                "next": [
                    f"python -X utf8 backend/tools/build_talk_props.py --project {args.project}",
                ],
            },
            ensure_ascii=False,
            indent=1,
        )
    )
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    sys.exit(main())
