# -*- coding: utf-8 -*-
"""B站评论采集：把一条/多条视频的评论拉成"需求候选"（JSONL）。

为什么先做 B 站：评论接口公开、无需登录，是自己视频和竞品视频里
"用户已经问出口的需求"最稳的来源。抖音评论需要创作者中心登录态，后置。

用法（项目根目录）：
  python -X utf8 backend/tools/bili_comments.py --bvid BV1xx411c7mD --pages 3 -o backend/storage/demand/comments.jsonl
  python -X utf8 backend/tools/bili_comments.py --url https://www.bilibili.com/video/BV1xx411c7mD --top 80

输出每行一个 JSON：{platform, bvid, title, rpid, author, text, like, ctime, is_question}
只做采集，不做判断；是否入库仍走候选池闸门（栏目/观众/交付物/证据）。
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

UA = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    ),
    # 不要加 Referer/Accept：B站风控对这两个头敏感，带上会 412
}

# 需求信号：问句/求助/具体为什么
QUESTION_HINTS = (
    "?", "？", "怎么", "为什么", "为啥", "如何", "能不能", "可以吗", "有没有",
    "求", "教程", "教", "吗", "呢", "哪个", "推荐", "多少钱", "免费",
)


def _get(url: str, timeout: int = 20) -> dict:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", errors="replace"))


def parse_target(url_or_id: str) -> dict:
    """支持 BV 号、av 号或视频链接。"""
    m = re.search(r"(BV[0-9A-Za-z]{10})", url_or_id)
    if m:
        return {"bvid": m.group(1)}
    m = re.search(r"av(\d+)", url_or_id, re.I)
    if m:
        return {"aid": int(m.group(1))}
    raise SystemExit(f"无法从 {url_or_id!r} 解析 BV/av 号")


def video_info(target: dict) -> dict:
    q = f"bvid={target['bvid']}" if "bvid" in target else f"aid={target['aid']}"
    d = _get(f"https://api.bilibili.com/x/web-interface/view?{q}")
    if d.get("code") != 0:
        raise SystemExit(f"取视频信息失败：{d.get('message')}")
    data = d["data"]
    return {
        "aid": data["aid"],
        "bvid": data.get("bvid", target.get("bvid", "")),
        "title": data.get("title", ""),
        "owner": (data.get("owner") or {}).get("name", ""),
    }


def quote(s: str) -> str:
    return urllib.parse.quote(s)


def fetch_replies(aid: int, pages: int, sort: str = "2") -> list[dict]:
    """走 reply/main 游标分页：mode=3 热门、mode=2 时间；翻页到没有或到页数上限。"""
    out: list[dict] = []
    nxt = 0
    mode = "3" if sort == "2" else "2"
    for pn in range(1, pages + 1):
        url = (
            "https://api.bilibili.com/x/v2/reply/main"
            f"?type=1&oid={aid}&mode={mode}&next={nxt}"
        )
        try:
            d = _get(url)
        except Exception as e:  # noqa: BLE001 — 单页失败不拖垮整体
            print(f"[warn] 第 {pn} 页失败：{e}", file=sys.stderr)
            break
        if d.get("code") != 0:
            print(f"[warn] 第 {pn} 页 code={d.get('code')} {d.get('message')}", file=sys.stderr)
            break
        data = d.get("data") or {}
        replies = data.get("replies") or []
        if not replies:
            break
        out.extend(replies)
        cursor = data.get("cursor") or {}
        if cursor.get("is_end"):
            break
        nxt = cursor.get("next") or 0
        if not nxt:
            break
        time.sleep(0.4)  # 轻限速，别把公开接口打疼
    return out


def to_row(r: dict, bvid: str, title: str) -> dict:
    content = (r.get("content") or {}).get("message") or ""
    text = re.sub(r"\s+", " ", content).strip()
    return {
        "platform": "bilibili",
        "bvid": bvid,
        "title": title,
        "rpid": str(r.get("rpid") or ""),
        "author": (r.get("member") or {}).get("uname", ""),
        "text": text,
        "like": int(r.get("like") or 0),
        "ctime": int(r.get("ctime") or 0),
        "is_question": any(h in text for h in QUESTION_HINTS),
    }


def main() -> None:
    ap = argparse.ArgumentParser(description="B站评论 → 需求候选 JSONL")
    ap.add_argument("--bvid", help="BV 号")
    ap.add_argument("--url", help="视频链接（与 --bvid 二选一）")
    ap.add_argument("--pages", type=int, default=3, help="抓取页数，默认 3（每页 20 条）")
    ap.add_argument("--sort", choices=["hot", "time"], default="hot")
    ap.add_argument("--top", type=int, default=0, help="只保留点赞最高的 N 条，0=全留")
    ap.add_argument("-o", "--out", default="backend/storage/demand/comments.jsonl")
    a = ap.parse_args()

    target = parse_target(a.bvid or a.url or "")
    info = video_info(target)
    raw = fetch_replies(info["aid"], a.pages, "2" if a.sort == "hot" else "0")
    rows = [to_row(r, info["bvid"], info["title"]) for r in raw]
    # 去重 + 过滤空评论
    seen, uniq = set(), []
    for r in rows:
        if not r["text"] or r["rpid"] in seen:
            continue
        seen.add(r["rpid"])
        uniq.append(r)
    if a.top:
        uniq.sort(key=lambda r: -r["like"])
        uniq = uniq[: a.top]

    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("a", encoding="utf-8") as f:
        for r in uniq:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    q = sum(1 for r in uniq if r["is_question"])
    print(f"{info['title'][:40]} | 评论 {len(uniq)} 条（问句 {q} 条）→ {out}")


if __name__ == "__main__":
    main()
