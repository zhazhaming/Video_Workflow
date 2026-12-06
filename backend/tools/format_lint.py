# -*- coding: utf-8 -*-
"""Format v1《90 秒干完一件事》闸门（只警告，不阻断）。

用法（在仓库根执行）:
  python -X utf8 backend/tools/format_lint.py --stage script backend/storage/projects/<pid>/script.json
  python -X utf8 backend/tools/format_lint.py --stage props  backend/storage/renders/<pid>/props.json
  python -X utf8 backend/tools/format_lint.py <file> [--strict]

规则与阈值以 .agents/skills/video-script/references/format-v1.md 为准，本文件只实现。
"""
import argparse
import json
import math
import re
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

CJK = re.compile(r'[\u4e00-\u9fff]')
LETTERS = re.compile(r'[A-Za-z]{3,}')
DIGIT = re.compile(r'\d+(?:\.\d+)?')
CN_NUM = re.compile(r'[零一二三四五六七八九十百千万亿两]+(?=[个条页步分钟秒套岁块年天倍人台次件斤杯元行])')
WHITELIST = {'ppt','pdf','ai','api','ui','ux','pc','app','bgm','srt','gpu','cpu','tts','gpt','llm','url','html','css','js','md','excel','word','github','python','token'}

MIN_SEC, MAX_SEC = 85, 110
MIN_DIGITS = 3
MIN_REAL_ASSETS = 4
MAX_GAP_SEC = 30


def chars(s):
    return len(CJK.findall(s)) + len(re.findall(r'[A-Za-z0-9]', s))


def lines_of(shot):
    out = []
    for ln in shot.get('lines') or []:
        out.append(ln.get('text', '') if isinstance(ln, dict) else str(ln))
    return [x for x in out if x]


def detect(data):
    shots = data.get('shots') or []
    if not shots:
        return 'unknown'
    s0 = shots[0]
    if 'durationSec' in s0 or 'camera' in s0 or 'duration' in s0:
        return 'props'
    for ln in (s0.get('lines') or []):
        if isinstance(ln, dict) and 'durationSec' in ln:
            return 'props'
    return 'script'


def lint_script(d):
    p0, p1 = [], []
    shots = d.get('shots') or []
    all_lines = [t for s in shots for t in lines_of(s)]
    all_text = '\n'.join(all_lines)
    digits = DIGIT.findall(all_text) + CN_NUM.findall(all_text)

    if not (3 <= len(shots) <= 12):
        p1.append(f'幕数 {len(shots)}，建议 3–12')
    if len(digits) < MIN_DIGITS:
        p0.append(f'全片只有 {len(digits)} 个数字，至少 {MIN_DIGITS} 个')

    head = ' '.join(all_lines[:2])
    for bad in ('大家好', '本期', '今天给', '我是'):
        if bad in head:
            p0.append(f'前 5 秒出现自我介绍类表达：「{bad}」')
            break

    if all_lines:
        first = all_lines[0]
        letters = [w for w in LETTERS.findall(first) if w.lower() not in WHITELIST]
        if letters:
            p1.append(f'首句出现英文专名：{letters[:2]}')
        if chars(first) > 20:
            p1.append(f'首句 {chars(first)} 字，Format v1 要求 ≤20')
        if not DIGIT.search(first) and not CN_NUM.search(first) and not re.search(r'但|却|居然|反而|其实|不是|别再|为什么|没|零|白|免费', first):
            p1.append('首句既无数字也无反差点')

    long_lines = [t for t in all_lines if chars(t) > 28]
    if long_lines:
        p0.append(f'{len(long_lines)} 句超过 28 字（最长 {max(chars(t) for t in long_lines)} 字）')

    windows = [i for i in range(0, len(all_lines), 3)
               if all_lines[i:i + 3] and not any(DIGIT.search(t) or CN_NUM.search(t) for t in all_lines[i:i + 3])]
    if windows:
        total_w = math.ceil(len(all_lines) / 3)
        p1.append(f'{len(windows)}/{total_w} 个三句窗口没有数字（首个在第 {windows[0] + 1} 句）')

    tail = ' '.join(all_lines[-2:])
    if not re.search(r'下一条|下期|明天|接下来|下一个', tail):
        p1.append('结尾没有「下一条/下期/明天」钩子')

    title = str(d.get('title') or '')
    if chars(title) > 24:
        p1.append(f'标题 {chars(title)} 字，口播标题建议 ≤24')
    tlw = [w for w in LETTERS.findall(title) if w.lower() not in WHITELIST]
    if tlw:
        p1.append(f'标题含英文专名：{tlw[:2]}')

    return p0, p1, f'幕 {len(shots)} ｜ 句 {len(all_lines)} ｜ 数字 {len(digits)}'


def dur_of(shot):
    for k in ('duration_sec', 'durationSec', 'min_duration', 'duration', 'sec'):
        v = shot.get(k)
        if isinstance(v, (int, float)) and v > 0:
            return float(v)
    total = 0.0
    for ln in shot.get('lines') or []:
        if isinstance(ln, dict):
            total += float(ln.get('duration_sec') or ln.get('durationSec') or 0)
            total += float(ln.get('pause_after') or ln.get('pauseAfter') or 0)
    return total + float(shot.get('tail') or 0)


def has_real_asset(shot):
    if shot.get('image'):
        return True
    for key in ('visual', 'overlay'):
        v = shot.get(key) or {}
        if v.get('image') or v.get('images'):
            return True
        if v.get('kind') in ('cutaway', 'quote', 'compare'):
            return True
    return False


def kind_of(shot, key):
    return ((shot.get(key) or {}).get('kind') or '')


def _lint_editorial(shots, total):
    """EditorialVideo：资产式合成，不适用运镜/转场/visual.kind 检查。

    Format v1 仍生效：85–110s、≥4 个带图素材镜、≥1 个 compare 镜（editorial.json 标 compare:true）。
    """
    p0, p1 = [], []
    if total and not (85 <= total <= 110):
        p1.append(f'总时长 {total:.0f}s，Format v1 要求 85–110s')
    if not (6 <= len(shots) <= 30):
        p1.append(f'镜数 {len(shots)}，Editorial 建议 6–30')
    with_img = [s for s in shots if s.get('image')]
    if len(with_img) < 4:
        p0.append(f'带图素材镜 {len(with_img)} 个，至少 4 个')
    if not any(s.get('compare') for s in shots):
        p0.append('没有 before/after（editorial.json 里给对比镜标 compare:true）')
    return p0, p1, f'Editorial ｜ 镜 {len(shots)} ｜ 总时长 {total:.0f}s ｜ 带图 {len(with_img)}'


def lint_props(d):
    p0, p1 = [], []
    shots = d.get('shots') or []
    total = sum(dur_of(s) for s in shots)

    if d.get('composition') == 'EditorialVideo':
        return _lint_editorial(shots, total)


    if total and not (MIN_SEC <= total <= MAX_SEC):
        p1.append(f'总时长 {total:.0f}s，Format v1 建议 {MIN_SEC}–{MAX_SEC}s（内容讲完优先，不为卡时长砍解释）')
    if not (6 <= len(shots) <= 12):
        p1.append(f'镜数 {len(shots)}，建议 6–12')

    real = [i for i, s in enumerate(shots) if has_real_asset(s)]
    if len(real) < MIN_REAL_ASSETS:
        p0.append(f'真实素材镜 {len(real)} 个，至少 {MIN_REAL_ASSETS} 个')

    gap = 0.0
    for s in shots:
        dur = dur_of(s)
        gap = 0.0 if has_real_asset(s) else gap + dur
        if gap > MAX_GAP_SEC:
            p1.append(f'有 {gap:.0f}s 连续无真实素材（上限 {MAX_GAP_SEC}s）')
            break

    ba = any(kind_of(s, 'visual') == 'compare' or kind_of(s, 'overlay') == 'compare' for s in shots)
    if not ba:
        p0.append('没有 before/after（visual.kind = compare）')

    for i, s in enumerate(shots, 1):
        dur = dur_of(s)
        if dur and (dur < 3 or dur > 18):
            p1.append(f'镜 {i} 时长 {dur:.1f}s，建议 3–18s')
        txt = ''.join(lines_of(s))
        if txt and dur >= 8 and not DIGIT.search(txt):
            p1.append(f'镜 {i}（{dur:.0f}s）0 个数字')

    # 动效下限（P1，配方见 video-style/references/motion-recipes.md）
    cams = {s.get('camera') for s in shots if s.get('camera')}
    if len(cams) < 3:
        p1.append(f'镜头运动只有 {len(cams)} 种，建议 ≥3（避免全片一种推拉）')
    transitions = [s.get('enter_transition') for s in shots]
    nonnull = [t for t in transitions if t]
    if shots and len(nonnull) / len(shots) < 0.5:
        p1.append(f'转场非空 {len(nonnull)}/{len(shots)}（<50%），硬切过多会显得静止')
    if len({t for t in nonnull}) < 2:
        p1.append('转场类型 <2 种，建议 dissolve/cut/zoom 交替')
    kinds = set()
    for s in shots:
        for key in ('visual', 'overlay', 'scene'):
            v = s.get(key) or {}
            if v.get('kind'):
                kinds.add(str(v['kind']))
    if len(kinds) < 3:
        p1.append(f'视觉事件只有 {len(kinds)} 种，建议 ≥3（visual/overlay/scene 交替）')
    gap_v = 0.0
    for s in shots:
        dur_v = dur_of(s)
        has_v = any((s.get(k) or {}).get('kind') for k in ('visual', 'overlay', 'scene'))
        gap_v = 0.0 if has_v else gap_v + dur_v
        if gap_v > 15:
            p1.append(f'有 {gap_v:.0f}s 连续无视觉事件（上限 15s）')
            break
    if shots and not any((shots[0].get(k) or {}).get('kind') for k in ('visual', 'overlay', 'scene')):
        p1.append('首镜没有视觉事件（firstFrameEvent 缺失）')
    if d.get('motion_pulse') is False or d.get('motionPulse') is False:
        p1.append('motion_pulse=false，引擎的节奏脉冲被关掉了')

    return p0, p1, f'镜 {len(shots)} ｜ 总时长 {total:.0f}s ｜ 真实素材 {len(real)}'


def main():
    ap = argparse.ArgumentParser(description='Format v1 闸门')
    ap.add_argument('file')
    ap.add_argument('--stage', choices=['auto', 'script', 'props'], default='auto')
    ap.add_argument('--strict', action='store_true')
    a = ap.parse_args()

    with open(a.file, encoding='utf-8') as f:
        d = json.load(f)
    stage = a.stage if a.stage != 'auto' else detect(d)
    if stage == 'script':
        p0, p1, info = lint_script(d)
    elif stage == 'props':
        p0, p1, info = lint_props(d)
    else:
        print('无法识别 script/props，请用 --stage')
        sys.exit(2)

    print(f'== {a.file}  [{stage}]')
    print(f'== {info}')
    if not p0 and not p1:
        print('✅ Format v1 全部通过')
    for m in p0:
        print(f'[P0] {m}')
    for m in p1:
        print(f'[P1] {m}')
    print(f'== 结论：P0 {len(p0)} 条，P1 {len(p1)} 条 → ' + ('先修 P0 再拍' if p0 else ('建议修 P1' if p1 else '可拍')))
    sys.exit(1 if (a.strict and p0) else 0)


if __name__ == '__main__':
    main()