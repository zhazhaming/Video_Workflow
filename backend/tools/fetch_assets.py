# -*- coding: utf-8 -*-
"""素材管线（批次二 M6）：从调研证据底座产出 asset.json（真实素材登记表）。

为什么存在：科普口播的「高真实性」靠真实素材（截图/照片/逐字引语），而调研阶段
本来就抓到了这些材料的来源。asset.json 把「证据 → 可渲染素材」接起来，并把
license/creator/来源页 一路带到屏上出处角标（出处闭环 M8 的起点）。

asset.json 结构（backend/storage/projects/<pid>/asset.json）：
{
  "pid": "...", "generated_at": "...",
  "assets": [
    {
      "id": "a1",
      "type": "photo|screenshot|quote",       // clip 预留
      "evidence": "n11",                       // research.v2 节点 id（溯源链）
      "title": "官网定价页",
      "status": "ready|pending",               // pending=截图待抓（agent/浏览器补）
      "file": "pic/projects/<pid>/a1-xxx.png", // 相对 remotion-engine/public/；quote 可为空
      "source_url": "https://…",               // 素材直链（photo）
      "page_url": "https://…",                 // 来源页（出处角标用它）
      "license": "CC BY-SA 4.0 / 公开资料截图",
      "creator": "…",
      "captured_at": "2026-11-22",
      "query": "…", "quote": "…", "who": "…"   // photo 记检索词；quote 记原话与说话人
    }
  ]
}

三种来源：
  1. research.v2.json 的 quote 节点   → type=quote, status=ready（引用卡直接可用）
  2. 节点的 assets 线索（screenshot:/photo: 前缀）→ 登记；screenshot 落 pending，
     photo 可选 --auto-search 自动走 pic_search（Openverse/Wikimedia，只取可再分发许可）
  3. CLI 手动：--search "query" / --screenshot <url>

用法：
    cd backend && python -X utf8 tools/fetch_assets.py --project <pid>
    python -X utf8 tools/fetch_assets.py --project <pid> --auto-search --max-photo 2
    python -X utf8 tools/fetch_assets.py --project <pid> \\
        --screenshot https://www.firecrawl.dev/pricing --title 官网定价页 --evidence n6
    python -X utf8 tools/fetch_assets.py --project <pid> --check   # 只校验不生成

退出码：0 通过 ｜ 1 校验不通过 ｜ 2 输入错误
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent
sys.path.insert(0, str(BACKEND))

from app.services import pic_search  # noqa: E402

PUBLIC_DIR = ROOT / "remotion-engine" / "public"
TYPES = ("photo", "screenshot", "quote", "clip")


def _now() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _today() -> str:
    return datetime.now().strftime("%Y-%m-%d")


def load_research(pid: str) -> dict:
    for name in ("research.v2.json", "research.json"):
        p = BACKEND / "storage" / "projects" / pid / name
        if p.exists():
            return json.loads(p.read_text(encoding="utf-8-sig"))
    raise FileNotFoundError(f"{pid} 没有 research.json / research.v2.json")


def node_url(node: dict) -> str:
    srcs = [s for s in (node.get("sources") or []) if isinstance(s, dict)]
    return str(srcs[0].get("url") or "") if srcs else ""


def assets_from_research(research: dict) -> list[dict]:
    """quote 节点 → 引用卡素材；assets 线索 → 截图/照片登记。"""
    out: list[dict] = []
    n = 0
    for node in research.get("nodes") or []:
        if not isinstance(node, dict):
            continue
        nid = str(node.get("id") or "")
        url = node_url(node)
        if str(node.get("kind")) == "quote" and str(node.get("quote") or "").strip():
            n += 1
            out.append({
                "id": f"a{n}", "type": "quote", "evidence": nid,
                "title": str(node.get("title") or "")[:40],
                "status": "ready", "file": "", "source_url": url,
                "page_url": url, "license": "公开资料引用",
                "creator": str(node.get("who") or ""),
                "captured_at": _today(),
                "quote": str(node.get("quote") or ""), "who": str(node.get("who") or ""),
            })
            continue
        for hint in node.get("assets") or []:
            raw = str(hint or "").strip()
            if not raw:
                continue
            kind, _, title = raw.partition(":")
            kind = kind.strip().lower()
            if kind not in ("screenshot", "photo", "clip"):
                continue
            n += 1
            out.append({
                "id": f"a{n}", "type": kind, "evidence": nid,
                "title": (title.strip() or str(node.get("title") or ""))[:40],
                "status": "pending",  # photo/screenshot 都要等素材真正落盘才置 ready
                "file": "", "source_url": url, "page_url": url,
                "license": "公开资料截图" if kind == "screenshot" else "",
                "creator": "", "captured_at": _today(),
                "query": title.strip(),
            })
    return out


def search_photo(pid: str, asset: dict, dest_dir: Path) -> bool:
    """用 pic_search（Openverse/Wikimedia，只取可再分发许可）找一张真实照片并下载。"""
    query = asset.get("query") or asset.get("title") or ""
    if not query.strip():
        return False
    try:
        results = pic_search.search_images(query, per_provider=4)
    except Exception as e:  # noqa: BLE001
        print(f"  ! 检索失败（{query}）：{type(e).__name__}: {e}")
        return False
    for item in results:
        url = str(item.get("url") or "")
        if not url:
            continue
        slug = pic_search._sanitize_slug(f"{asset['id']}-{query[:24]}")  # noqa: SLF001
        try:
            path = pic_search.download_image(url, dest_dir, slug)
        except Exception:  # noqa: BLE001
            continue
        rel = path.relative_to(PUBLIC_DIR).as_posix()
        asset["file"] = rel
        asset["source_url"] = url
        asset["page_url"] = str(item.get("page_url") or asset.get("page_url") or "")
        asset["license"] = str(item.get("license") or "")
        asset["creator"] = str(item.get("creator") or "")
        asset["status"] = "ready"
        return True
    return False


def validate(data: dict, research: dict | None) -> tuple[list[str], list[str]]:
    issues: list[str] = []
    warns: list[str] = []
    assets = data.get("assets") or []
    node_ids = {str(n.get("id")) for n in (research or {}).get("nodes") or [] if isinstance(n, dict)}
    ids = [str(a.get("id") or "") for a in assets]
    dup = {x for x in ids if x and ids.count(x) > 1}
    if dup:
        issues.append(f"asset id 重复：{'、'.join(sorted(dup))}")
    for a in assets:
        aid = a.get("id")
        if str(a.get("type") or "") not in TYPES:
            issues.append(f"{aid} type 不合法：{a.get('type')}")
        if not str(a.get("evidence") or ""):
            issues.append(f"{aid} 缺 evidence（溯源链断头）")
        elif node_ids and str(a["evidence"]) not in node_ids:
            issues.append(f"{aid} evidence 指向不存在的调研节点 {a['evidence']}")
        if not str(a.get("page_url") or a.get("source_url") or ""):
            issues.append(f"{aid} 缺来源页（出处角标没有内容可写）")
        if a.get("status") == "ready":
            if a.get("type") == "quote":
                if not str(a.get("quote") or ""):
                    issues.append(f"{aid} quote 素材缺原话")
            elif not str(a.get("file") or ""):
                issues.append(f"{aid} 标记 ready 但没有 file")
            if not str(a.get("license") or ""):
                warns.append(f"{aid} 缺 license（上屏出处角标至少要写来源页）")
        for key in ("page_url", "source_url", "file", "license", "creator", "query", "quote", "who"):
            v = a.get(key)
            if v is not None and not isinstance(v, str):
                issues.append(f"{aid} 字段 {key} 必须是字符串")
            elif isinstance(v, str) and len(v) > 600:
                issues.append(f"{aid} 字段 {key} 超长（>600）")
        title = str(a.get("title") or "")
        if re.search(r"[\u4e00-\u9fff]", title) and len(title) > 40:
            issues.append(f"{aid} title 超长（>40 字）")
    return issues, warns


def _safe_pid(pid: str) -> bool:
    """pid 只允许 slug 字符集，防路径穿越（写入 storage/projects/<pid>/ 与 public/pic/<pid>/）。"""
    return bool(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", pid or ""))


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass
    ap = argparse.ArgumentParser(description="素材管线：调研证据 → asset.json")
    ap.add_argument("--project", required=True, help="项目 pid")
    ap.add_argument("--auto-search", action="store_true", help="photo 线索自动走 pic_search 检索下载")
    ap.add_argument("--max-photo", type=int, default=2, help="自动检索的照片上限（默认 2）")
    ap.add_argument("--screenshot", default=None, help="登记一条待抓截图（URL）")
    ap.add_argument("--title", default="", help="截图/照片标题")
    ap.add_argument("--evidence", default="", help="关联的调研节点 id")
    ap.add_argument("--check", action="store_true", help="只校验现有 asset.json")
    args = ap.parse_args()

    pid = args.project
    if not _safe_pid(pid):
        print(f"[fetch_assets] 非法 pid：{pid!r}（只允许字母/数字/下划线/连字符）")
        return 2
    proj = BACKEND / "storage" / "projects" / pid
    out_path = proj / "asset.json"
    try:
        research = load_research(pid)
    except FileNotFoundError as e:
        print(f"[fetch_assets] {e}")
        return 2

    if args.check:
        if not out_path.exists():
            print(f"[fetch_assets] 找不到 {out_path}")
            return 2
        data = json.loads(out_path.read_text(encoding="utf-8-sig"))
        issues, warns = validate(data, research)
        for x in issues:
            print(f"  ✗ {x}")
        for x in warns:
            print(f"  ! {x}")
        n_ready = sum(1 for a in data.get("assets") or [] if a.get("status") == "ready")
        print(f"  素材 {len(data.get('assets') or [])} 条（ready {n_ready}）→ 结果：" + ("通过" if not issues else "不通过"))
        return 0 if not issues else 1

    if out_path.exists():
        data = json.loads(out_path.read_text(encoding="utf-8-sig"))
    else:
        data = {"pid": pid, "generated_at": _now(), "assets": []}
    assets = data.get("assets") or []

    if args.screenshot:
        assets.append({
            "id": f"a{len(assets) + 1}", "type": "screenshot",
            "evidence": args.evidence, "title": (args.title or args.screenshot)[:40],
            "status": "pending", "file": "", "source_url": args.screenshot,
            "page_url": args.screenshot, "license": "公开资料截图", "creator": "",
            "captured_at": _today(), "query": "",
        })
    else:
        existing_hints = {(a.get("evidence"), a.get("title")) for a in assets}
        for a in assets_from_research(research):
            if (a.get("evidence"), a.get("title")) in existing_hints:
                continue
            a["id"] = f"a{len(assets) + 1}"
            assets.append(a)

    dest_dir = PUBLIC_DIR / "pic" / "projects" / pid
    dest_dir.mkdir(parents=True, exist_ok=True)
    photo_budget = args.max_photo
    for a in assets:
        if a.get("type") == "photo" and a.get("status") != "ready" and photo_budget > 0 and args.auto_search:
            if search_photo(pid, a, dest_dir):
                photo_budget -= 1
                print(f"  ✓ {a['id']} 照片落盘：{a['file']}（{a.get('license') or '无许可信息'}）")

    data = {"pid": pid, "generated_at": _now(), "assets": assets}
    out_path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    issues, warns = validate(data, research)
    for x in issues:
        print(f"  ✗ {x}")
    for x in warns:
        print(f"  ! {x}")
    n_ready = sum(1 for a in assets if a.get("status") == "ready")
    print(f"[fetch_assets] {pid}: 素材 {len(assets)} 条（ready {n_ready} / pending {len(assets) - n_ready}）→ {out_path}")
    print("  结果：" + ("通过" if not issues else "不通过"))
    return 0 if not issues else 1


if __name__ == "__main__":
    raise SystemExit(main())
