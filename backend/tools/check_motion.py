# -*- coding: utf-8 -*-
"""动效闸门：按 motion-recipes.json 校验 plan/director 的镜头编排。

用法：
  python -X utf8 backend/tools/check_motion.py --plan backend/storage/projects/<pid>/plan.json --recipe demo-steps
  python -X utf8 backend/tools/check_motion.py --plan .../director.json --recipe compare-proof
  （recipe 可省略：读文件里的 motion_recipe；仍没有则用 demo-steps）
退出码：0 通过｜1 P0>0（--strict 时）｜2 输入错误
"""
import argparse
import json
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

STRONG = {'whip', 'flash', 'glitch', 'zoom'}


def plans_of(d):
    out = []
    for s in d.get('shots') or []:
        p = s.get('plan') if isinstance(s, dict) and 'plan' in s else s
        if isinstance(p, dict):
            out.append(p)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--plan', required=True)
    ap.add_argument('--recipe')
    ap.add_argument('--recipes', default=str(Path(__file__).resolve().parents[2] / '.agents/skills/video-style/references/motion-recipes.json'))
    ap.add_argument('--strict', action='store_true')
    a = ap.parse_args()

    try:
        d = json.loads(Path(a.plan).read_text(encoding='utf-8'))
        book = json.loads(Path(a.recipes).read_text(encoding='utf-8'))
    except Exception as e:  # noqa: BLE001
        print(f'输入错误：{e}')
        sys.exit(2)
    rid = a.recipe or d.get('motion_recipe') or 'demo-steps'
    if rid not in book['recipes']:
        print(f'未知配方 {rid}，可选：{list(book["recipes"])}')
        sys.exit(2)
    recipe = book['recipes'][rid]
    rules = recipe['rules']
    shots = plans_of(d)
    if len(shots) < 3:
        print('plan 镜头 <3，无法评估')
        sys.exit(2)

    cams = [str(s.get('camera') or 'still') for s in shots]
    ins = [float(s.get('intensity') or 1.0) for s in shots]
    trs = [s.get('transition') or s.get('enter_transition') for s in shots]
    ovs = [(s.get('overlay') or {}).get('kind') if isinstance(s.get('overlay'), dict) else None for s in shots]
    sfx = [s.get('sfxMoment') or s.get('sfx_moment') for s in shots]
    sats = []
    for s in shots:
        g = s.get('grade') or {}
        if isinstance(g, dict) and isinstance(g.get('saturate'), (int, float)):
            sats.append(float(g['saturate']))

    p0, p1 = [], []

    if len(set(cams)) < rules.get('camera_min_distinct', 3):
        p0.append(f'镜头运动只有 {len(set(cams))} 种（下限 {rules["camera_min_distinct"]}）')
    if not rules.get('camera_adjacent_same', False):
        for i in range(len(cams) - 1):
            if cams[i] == cams[i + 1]:
                p0.append(f'第 {i + 1}/{i + 2} 镜主运镜相同（{cams[i]}）')
                break
    first_ok = rules.get('first_camera') or []
    if first_ok and cams[0] not in first_ok:
        p1.append(f'首镜运镜 {cams[0]}，建议 {first_ok}')

    nonnull = [t for t in trs if t]
    if len(nonnull) / len(trs) < rules.get('transition_nonnull_min', 0.5):
        p0.append(f'转场非空 {len(nonnull)}/{len(trs)}，低于下限 {rules["transition_nonnull_min"]:.0%}')
    if len(set(nonnull)) < rules.get('transition_min_distinct', 2):
        p1.append(f'转场类型只有 {len(set(nonnull))} 种，建议 ≥{rules["transition_min_distinct"]}')
    strong = [t for t in nonnull if t in STRONG]
    if len(strong) / max(len(trs), 1) > rules.get('strong_max_ratio', 0.3):
        p1.append(f'强转场占比 {len(strong) / len(trs):.0%}，建议 ≤{rules["strong_max_ratio"]:.0%}')
    for i in range(len(trs) - 1):
        if trs[i] in STRONG and trs[i + 1] in STRONG:
            p1.append(f'第 {i + 1}/{i + 2} 镜连续强转场')
            break
    if rules.get('transition_first') and trs[0] and trs[0] != rules['transition_first']:
        p1.append(f'首镜转场 {trs[0]}，应为 {rules["transition_first"]}')

    lo, hi = rules.get('intensity_range', [0.75, 1.1])
    out = [f'{v:.2f}' for v in ins if v < lo or v > hi]
    if out:
        p0.append(f'{len(out)} 镜 intensity 越界（{lo}–{hi}）：{out[:5]}')
    diff = rules.get('intensity_adjacent_min_diff', 0)
    if diff:
        flat = [i for i in range(len(ins) - 1) if abs(ins[i] - ins[i + 1]) < diff]
        if len(flat) / (len(ins) - 1) > 0.5:
            p1.append(f'{len(flat)}/{len(ins) - 1} 组相邻镜强度几乎不变，节奏平')

    ratio = len([o for o in ovs if o]) / len(ovs)
    rlo, rhi = rules.get('overlay_ratio', [0.2, 0.4])
    if ratio < rlo:
        p1.append(f'视觉事件覆盖 {ratio:.0%}，建议 ≥{rlo:.0%}')
    elif ratio > rhi:
        p1.append(f'视觉事件覆盖 {ratio:.0%}，建议 ≤{rhi:.0%}（避免堆卡）')
    if not rules.get('overlay_adjacent_same', False):
        filled = [i for i, o in enumerate(ovs) if o]
        for k in range(len(filled) - 1):
            if filled[k + 1] == filled[k] + 1 and ovs[filled[k]] == ovs[filled[k + 1]]:
                p1.append(f'第 {filled[k] + 1}/{filled[k] + 2} 镜相邻同类卡（{ovs[filled[k]]}）')
                break

    n_sfx = len([x for x in sfx if x])
    if n_sfx > rules.get('sfx_max', 3):
        p1.append(f'音效 {n_sfx} 次，建议 ≤{rules["sfx_max"]}')

    if sats:
        if 'sat_low_max' in rules and min(sats) > rules['sat_low_max']:
            p1.append(f'低谷段 saturate 最低 {min(sats):.2f}，建议 ≤{rules["sat_low_max"]}')
        if 'sat_high_min' in rules and max(sats) < rules['sat_high_min']:
            p1.append(f'高潮段 saturate 最高 {max(sats):.2f}，建议 ≥{rules["sat_high_min"]}')

    print(f'== {a.plan}  [recipe={rid}]')
    print(f'== 镜 {len(shots)} ｜ 运镜 {len(set(cams))} 种 ｜ 转场非空 {len(nonnull)}/{len(trs)} ｜ 视觉事件 {ratio:.0%} ｜ 音效 {n_sfx}')
    if not p0 and not p1:
        print('✅ 动效编排通过')
    for m in p0:
        print(f'[P0] {m}')
    for m in p1:
        print(f'[P1] {m}')
    print(f'== 结论：P0 {len(p0)} 条，P1 {len(p1)} 条 → ' + ('重排运镜/转场' if p0 else ('建议调整' if p1 else '可渲染')))
    sys.exit(1 if (a.strict and p0) else 0)


if __name__ == '__main__':
    main()
