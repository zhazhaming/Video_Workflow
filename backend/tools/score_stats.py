# -*- coding: utf-8 -*-
"""文案及格线的统计口径工具：给一批稿子打分，算出"平均分 − 容错"作为及格线。

为什么需要它（用户 2026-12-02 的要求）：
及格线不能拍脑袋。做法是——拿 10 条真实素材各写一版稿，用同一把尺子（copy_score）打分，
看平均分和离散度，及格线 = 平均分 − 容错（默认 1 个标准差，可用 --k 调），
这样"过线"的意思是"不低于这批真实水平的正常波动下限"。

用法：
  python -X utf8 backend/tools/score_stats.py --scripts a.json b.json … --k 1.0
  python -X utf8 backend/tools/score_stats.py --dir backend/storage/projects --glob script.new.json
  python -X utf8 backend/tools/score_stats.py --dir <dir> --save docs/copy-score-stats.json
退出码：0 成功｜2 输入错误（没有可打分的文件）
"""
from __future__ import annotations

import argparse
import json
import statistics
import subprocess
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

BACKEND = Path(__file__).resolve().parents[1]
COPY_SCORE = BACKEND / "tools" / "copy_score.py"


def score_one(path: Path) -> dict | None:
    proc = subprocess.run(
        [sys.executable, "-X", "utf8", str(COPY_SCORE), "--script", str(path), "--json"],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    if proc.returncode != 0:
        print(f"[skip] {path.name}：打分失败（退出码 {proc.returncode}）", file=sys.stderr)
        return None
    try:
        return json.loads(proc.stdout)
    except Exception:
        # copy_score --json 可能打印多段；取最后一个 JSON 对象
        txt = proc.stdout.strip()
        i = txt.find("{")
        if i < 0:
            return None
        try:
            return json.loads(txt[i:])
        except Exception:
            return None


def main() -> int:
    ap = argparse.ArgumentParser(description="用 copy_score 给一批稿子打分，算平均分与建议及格线")
    ap.add_argument("--scripts", nargs="+", default=[], help="若干 script.json 路径")
    ap.add_argument("--dir", default=None, help="从这里递归找稿子")
    ap.add_argument("--glob", default="script*.json", help="--dir 时的文件名模式，默认 script*.json")
    ap.add_argument("--k", type=float, default=1.0, help="容错倍数（标准差），默认 1.0")
    ap.add_argument("--min-line", type=float, default=55.0, help="建议线不低于这个值，默认 55（C 级下限）")
    ap.add_argument("--save", default=None, help="把统计结果写到 json")
    args = ap.parse_args()

    files: list[Path] = [Path(p) for p in args.scripts]
    if args.dir:
        files += sorted(Path(args.dir).rglob(args.glob))
    files = [f for f in files if f.is_file()]
    if not files:
        print("[exit 2] 没有可打分的文件", file=sys.stderr)
        return 2

    rows = []
    for f in files:
        res = score_one(f)
        if not res:
            continue
        total = res.get("total")
        if not isinstance(total, (int, float)):
            continue
        rows.append({"file": str(f), "name": str(f), "total": round(float(total), 2),
                     "grade": res.get("grade")})
    if not rows:
        print("[exit 2] 全部打分失败", file=sys.stderr)
        return 2

    scores = [r["total"] for r in rows]
    n = len(scores)
    mean = statistics.fmean(scores)
    sd = statistics.pstdev(scores) if n >= 2 else 0.0
    ordered = sorted(scores)

    def pct(p: float) -> float:
        if n == 1:
            return ordered[0]
        idx = min(n - 1, max(0, int(round((n - 1) * p))))
        return ordered[idx]

    line = mean - args.k * sd
    line = max(args.min_line, round(line, 1)) if args.min_line else round(line, 1)

    print(f"样本 {n} 条")
    print(f"平均 {mean:.1f} ｜ 标准差 {sd:.1f} ｜ 最低 {ordered[0]:.1f} ｜ 最高 {ordered[-1]:.1f}")
    print(f"分位 P25 {pct(0.25):.1f} ｜ P50 {pct(0.5):.1f} ｜ P75 {pct(0.75):.1f}")
    print("")
    print(f"{'文件':<58}{'分数':>7}  等级")
    for r in sorted(rows, key=lambda x: -x["total"]):
        name = r["file"].replace(str(BACKEND), "").lstrip("\\/")
        print(f"{name:<58}{r['total']:>7.1f}  {r.get('grade', '')}")

    print("")
    print(f"→ 建议及格线 = 平均 {mean:.1f} − {args.k}×标准差 {sd:.1f} = {line:.1f}"
          + (f"（被 --min-line {args.min_line} 抬高）" if args.min_line and max(args.min_line, round(mean - args.k * sd, 1)) == args.min_line else ""))
    if n < 8:
        print(f"⚠ 样本只有 {n} 条，标准差不可靠；先凑到 ≥10 条再定线。")

    payload = {
        "n": n, "mean": round(mean, 2), "sd": round(sd, 2),
        "min": ordered[0], "max": ordered[-1],
        "p25": pct(0.25), "p50": pct(0.5), "p75": pct(0.75),
        "k": args.k, "suggested_line": line,
        "rows": rows,
    }
    if args.save:
        out = Path(args.save)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"已写入 {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
