# -*- coding: utf-8 -*-
"""连贯性闸门：查「短句连发 + 句间无承接」。

为什么存在：规则写了「20 字软目标、28 硬上限、长短交错」，但 agent 仍会写成
8–12 字的电报句；check_flow 依赖 LLM，且只在科普/讲解类跑。本闸门是确定性兜底：
只测三件可量化的事——短句连发、平均句长、相邻句是否有共享词/承接词。

用法：
  python -X utf8 backend/tools/check_cohesion.py --script <script.json> [--strict] [--json out.json]
退出码：0 通过｜1 P0>0（--strict 时）｜2 输入错误
"""
import argparse
import json
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

CJK = re.compile(r'[\u4e00-\u9fff]')
CONNECT = re.compile(
    r'^(这|那|它|其|此|该|所以|因此|因为|但|但是|可|却|而|于是|接着|结果|也就是|换句话说|更|反而|然后|如果|当|为了|比如|同时|不过|其实|最后|总之|现在|以前|之后|下一步|接下来|反过来)')
CONNECT_ANY = re.compile(r'所以|因此|因为|但是|但|却|而|于是|结果|也就是|换句话说|反而|同时|不过|其实|最后|总之|接着|然后|如果|当|为了|比如|现在|以前|之后|下一步|接下来|反过来|第[一二三四五六七八九十]步|改前|改后|也|还|就|再|今天|明天')


def chars(s):
    return len(CJK.findall(s))


def load_lines(path):
    d = json.loads(Path(path).read_text(encoding='utf-8'))
    out = []
    for shot in d.get('shots') or []:
        for ln in shot.get('lines') or []:
            t = ln.get('text', '') if isinstance(ln, dict) else str(ln)
            t = re.sub(r'[，。！？、；：,.!?;:]', '', t)
            if t:
                out.append(t)
    return out


def bigrams(s):
    return {s[i:i + 2] for i in range(len(s) - 1)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--script', required=True)
    ap.add_argument('--strict', action='store_true')
    ap.add_argument('--json')
    a = ap.parse_args()

    try:
        lines = load_lines(a.script)
    except Exception as e:  # noqa: BLE001
        print(f'输入错误：{e}')
        sys.exit(2)
    if len(lines) < 3:
        print('句数 <3，无法评估')
        sys.exit(2)

    lens = [chars(x) for x in lines]
    n = len(lines)
    mean = sum(lens) / n
    short = [i for i, L in enumerate(lens) if L <= 12]
    short_ratio = len(short) / n
    run = best = 0
    for L in lens:
        if L <= 12:
            run += 1
            best = max(best, run)
        else:
            run = 0

    weak = []
    connect_hits = 0
    for i in range(n - 1):
        a1, b1 = lines[i], lines[i + 1]
        shared = bigrams(a1) & bigrams(b1)
        has_connect = bool(CONNECT.match(b1)) or bool(CONNECT_ANY.search(b1))
        if CONNECT_ANY.search(b1):
            connect_hits += 1
        common_chars = {c for c in a1 if c in b1 and CJK.match(c)}
        if not shared and not has_connect and len(common_chars) < 2:
            weak.append((i + 1, a1, b1))
    weak_ratio = len(weak) / (n - 1)
    connect_density = connect_hits / (n - 1)

    p0, p1 = [], []
    if best >= 4:
        p0.append(f'连续 {best} 句 ≤12 字（电报句），句子被切碎')
    if short_ratio > 0.55 and mean < 13:
        p0.append(f'{short_ratio * 100:.0f}% 的句子 ≤12 字，平均 {mean:.1f} 字，整体过碎')
    if weak_ratio > 0.30:
        p0.append(f'{weak_ratio * 100:.0f}% 的相邻句无共享词也无承接词（上下文断）')
    if connect_density < 0.25:
        p1.append(f'承接词密度 {connect_density * 100:.0f}%，建议 ≥25%')
    if mean < 14:
        p1.append(f'平均句长 {mean:.1f} 字，讲解类建议 16–22 字')

    print(f'== {a.script}')
    print(f'== 句数 {n} ｜ 平均 {mean:.1f} 字 ｜ ≤12 字 {len(short)} 句 ｜ 最长连发 {best} ｜ 弱衔接 {weak_ratio * 100:.0f}%')
    for w in weak[:5]:
        print(f'  [弱衔接] 第{w[0]}→{w[0] + 1}句：{w[1]} ／ {w[2]}')
    if not p0 and not p1:
        print('✅ 连贯性通过')
    for m in p0:
        print(f'[P0] {m}')
    for m in p1:
        print(f'[P1] {m}')
    print(f'== 结论：P0 {len(p0)} 条，P1 {len(p1)} 条 → ' + ('重写句间承接' if p0 else ('建议改写' if p1 else '可拍')))

    if a.json:
        Path(a.json).write_text(json.dumps({
            'sentences': n, 'mean_chars': round(mean, 2), 'short_ratio': round(short_ratio, 3),
            'longest_short_run': best, 'weak_ratio': round(weak_ratio, 3),
            'connect_density': round(connect_density, 3),
            'weak_pairs': [{'from': w[0], 'to': w[0] + 1, 'a': w[1], 'b': w[2]} for w in weak],
            'p0': p0, 'p1': p1}, ensure_ascii=False, indent=1), encoding='utf-8')

    sys.exit(1 if (a.strict and p0) else 0)


if __name__ == '__main__':
    main()