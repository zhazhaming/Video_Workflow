# -*- coding: utf-8 -*-
"""每周计划：选题库 → 5 条周计划（4 常青 + 1 缓冲）。

存储：
  backend/storage/topics/topic_bank.json     选题库（30 条起）
  backend/storage/weekly/plans/<YYYY-Www>.json 周计划

设计：周计划只排「拍什么」，不触发生成；每日流水线读 /api/weekly/today 取当天选题。
"""
from __future__ import annotations

import json
import uuid
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

from ..config import STORAGE_DIR

TOPICS_DIR = STORAGE_DIR / 'topics'
TOPIC_BANK_PATH = TOPICS_DIR / 'topic_bank.json'
# 仓库内置种子：远程部署时 storage 可能为空，用种子兜底
SEED_BANK_PATH = Path(__file__).resolve().parents[1] / 'data' / 'topic_bank.json'
WEEKLY_DIR = STORAGE_DIR / 'weekly'
PLANS_DIR = WEEKLY_DIR / 'plans'

# 5 条/周的槽位：周一至周五；4 常青 + 1 缓冲（热点或备用常青）
SLOTS = [
    {'day': 1, 'key': 'mon', 'kind': 'evergreen', 'pillar': 'tool'},
    {'day': 2, 'key': 'tue', 'kind': 'evergreen', 'pillar': 'tool'},
    {'day': 3, 'key': 'wed', 'kind': 'evergreen', 'pillar': 'tool'},
    {'day': 4, 'key': 'thu', 'kind': 'evergreen', 'pillar': 'business'},
    {'day': 5, 'key': 'fri', 'kind': 'buffer', 'pillar': 'any'},
]

RECIPE_BY_PILLAR = {'tool': 'demo-steps', 'line': 'flow-explain', 'business': 'event-hot'}

# 配方中文名/用途/节拍：单一事实源是 video-style 的 motion-recipes.json，
# 这里只做只读投影给前端展示，不复制一份自己的文案。
REPO_ROOT = Path(__file__).resolve().parents[3]
RECIPES_PATH = REPO_ROOT / '.agents' / 'skills' / 'video-style' / 'references' / 'motion-recipes.json'
RECIPE_FALLBACK = {
    'demo-steps': '工具实测 3 步',
    'compare-proof': '前后对比',
    'flow-explain': '机制/流程讲解',
    'listicle-fast': '清单/合集',
    'event-hot': '热点/事件',
}


def load_recipes() -> list[dict[str, Any]]:
    """读取配方定义（中文名 + 用途 + 节拍），供周计划页展示；读取失败回退到内置中文名。"""
    try:
        data = json.loads(RECIPES_PATH.read_text(encoding='utf-8'))
        out = []
        for rid, r in (data.get('recipes') or {}).items():
            out.append({
                'id': rid,
                'name': r.get('name') or RECIPE_FALLBACK.get(rid, rid),
                'use': r.get('use') or '',
                'beats': [
                    {'sec': b.get('sec') or '', 'role': b.get('role') or ''}
                    for b in (r.get('beats') or [])
                ],
            })
        return out
    except (OSError, ValueError):
        return [{'id': k, 'name': v, 'use': '', 'beats': []} for k, v in RECIPE_FALLBACK.items()]



def ensure_dirs() -> None:
    TOPICS_DIR.mkdir(parents=True, exist_ok=True)
    PLANS_DIR.mkdir(parents=True, exist_ok=True)


def load_bank() -> dict[str, Any]:
    if not TOPIC_BANK_PATH.exists():
        if SEED_BANK_PATH.exists():
            TOPICS_DIR.mkdir(parents=True, exist_ok=True)
            TOPIC_BANK_PATH.write_bytes(SEED_BANK_PATH.read_bytes())
        else:
            return {'version': '0', 'topics': []}
    return json.loads(TOPIC_BANK_PATH.read_text(encoding='utf-8'))


def template() -> dict[str, Any]:
    return {
        'weekly_count': 5,
        'slots': SLOTS,
        'pillars': {'tool': 'AI 工具交付结果', 'business': '商业/公司', 'line': '生产线', 'any': '任意'},
        'recipes': load_recipes(),
        'rules': [
            '4 常青 + 1 缓冲；缓冲位优先放热点，没有热点用备用常青补',
            '同一选题 4 周内不重复',
            '每条必须指定 motion_recipe（默认按 pillar 映射）',
            '每天只出 preview 草稿，人工验收后发布',
        ],
    }


def week_key(d: date | None = None) -> str:
    d = d or date.today()
    iso = d.isocalendar()
    return f'{iso.year}-W{iso.week:02d}'


def week_start(d: date | None = None) -> date:
    d = d or date.today()
    return d - timedelta(days=d.weekday())


def plan_path(week: str) -> Path:
    return PLANS_DIR / f'{week}.json'


def list_plans() -> list[dict[str, Any]]:
    ensure_dirs()
    out = []
    for p in sorted(PLANS_DIR.glob('*.json')):
        try:
            d = json.loads(p.read_text(encoding='utf-8'))
        except Exception:
            continue
        out.append({
            'week': d.get('week'), 'start': d.get('start'), 'generated_at': d.get('generated_at'),
            'count': len(d.get('slots') or []),
            'confirmed': sum(1 for s in d.get('slots') or [] if s.get('status') == 'confirmed'),
        })
    return out


def used_titles(weeks: int = 4) -> set[str]:
    used = set()
    for p in sorted(PLANS_DIR.glob('*.json'))[-weeks:]:
        try:
            d = json.loads(p.read_text(encoding='utf-8'))
        except Exception:
            continue
        for s in d.get('slots') or []:
            t = (s.get('topic') or {}).get('title')
            if t:
                used.add(t)
    return used


def _pick(pool: list[dict[str, Any]], pillar: str, used: set[str]) -> dict[str, Any] | None:
    def score(t: dict[str, Any]) -> tuple:
        pr = {'P0': 0, 'P1': 1, 'P2': 2}.get(t.get('priority'), 3)
        return (pr, 0 if t.get('supply') == '低' else 1, t.get('id', ''))

    cands = [t for t in pool if (pillar == 'any' or t.get('pillar') == pillar) and t.get('title') not in used]
    if not cands and pillar != 'any':
        cands = [t for t in pool if t.get('title') not in used]
    cands.sort(key=score)
    return cands[0] if cands else None


def generate(start: date | None = None) -> dict[str, Any]:
    ensure_dirs()
    bank = load_bank()
    pool = bank.get('topics') or []
    if not pool:
        raise ValueError('选题库为空：请先放 backend/storage/topics/topic_bank.json')
    s = week_start(start)
    used = used_titles()
    slots = []
    for slot in SLOTS:
        t = _pick(pool, slot['pillar'], used)
        if not t and slot['kind'] == 'buffer':
            slot = dict(slot, kind='evergreen')
            t = _pick(pool, 'any', used)
        if not t:
            continue
        used.add(t['title'])
        slots.append({
            'day': slot['day'],
            'key': slot['key'],
            'kind': slot['kind'],
            'pillar': slot['pillar'],
            'topic': t,
            'recipe': t.get('recipe') or RECIPE_BY_PILLAR.get(t.get('pillar'), 'demo-steps'),
            'status': 'planned',
            'note': '',
        })
    plan = {
        'week': week_key(s),
        'start': s.isoformat(),
        'generated_at': datetime.now().isoformat(timespec='seconds'),
        'count': len(slots),
        'slots': slots,
    }
    plan_path(plan['week']).write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding='utf-8')
    return plan


def get_plan(week: str) -> dict[str, Any] | None:
    p = plan_path(week)
    if not p.exists():
        return None
    return json.loads(p.read_text(encoding='utf-8'))


def save_plan(plan: dict[str, Any]) -> dict[str, Any]:
    ensure_dirs()
    plan_path(plan['week']).write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding='utf-8')
    return plan


# 选题卡字段（v2，见 docs/选题供给与选题卡方案.md §3.2）
CARD_REQUIRED = {
    'story': '这条讲什么（3 句：现象/做法/结果）',
    'claim': '一句话主张',
    'steps': '三个论证台阶',
    'evidence': '证据清单',
    'deliverable': '交付物',
    'cta': '结尾动作',
    'acceptance': '验收清单',
    'fit': '搭边自检',
}
AI_ROLES = ('native', 'leverage', 'phenomenon')


def topic_card(t: dict[str, Any]) -> dict[str, Any]:
    """选题卡体检：缺什么、能不能排期。前端展示与确认前置校验共用。"""
    card = t.get('card') or {}
    issues: list[str] = []
    for key, label in CARD_REQUIRED.items():
        v = card.get(key)
        if not v:
            issues.append(f'缺「{label}」')
        elif key == 'story' and len(v) != 3:
            issues.append('story 必须正好 3 句（现象/做法/结果）')
        elif key == 'steps' and len(v) != 3:
            issues.append('steps 必须正好 3 个台阶')
        elif key == 'evidence' and len(v) < 4:
            issues.append('evidence 至少 4 条（number/case/quote/anchor）')
    if not (t.get('object') or '').strip():
        issues.append('缺「对象」（讲哪个工具/产品/事件）')
    if not (t.get('background') or '').strip():
        issues.append('缺「背景」（为什么现在讲、来源）')
    if t.get('ai_role') not in AI_ROLES:
        issues.append('ai_role 必须为 native / leverage / phenomenon')
    return {
        'topic_id': t.get('id'),
        'title': t.get('title'),
        'object': t.get('object') or '',
        'background': t.get('background') or '',
        'ai_role': t.get('ai_role') or '',
        'recipe': t.get('recipe') or '',
        'card': card,
        'issues': issues,
        'ready': not issues,
    }


def update_slot(week: str, index: int, topic_id: str | None = None, status: str | None = None, note: str | None = None) -> dict[str, Any]:
    plan = get_plan(week)
    if not plan:
        raise KeyError(week)
    slots = plan.get('slots') or []
    if index < 0 or index >= len(slots):
        raise IndexError(index)
    slot = slots[index]
    if topic_id:
        bank = load_bank()
        t = next((x for x in bank.get('topics') or [] if x.get('id') == topic_id), None)
        if not t:
            raise ValueError(f'未知选题 {topic_id}')
        slot['topic'] = t
        slot['recipe'] = t.get('recipe') or RECIPE_BY_PILLAR.get(t.get('pillar'), 'demo-steps')
    if status in ('planned', 'confirmed', 'done', 'dropped'):
        if status == 'confirmed':
            check = topic_card(slot['topic'])
            if not check['ready']:
                raise ValueError('选题卡未通过：' + '；'.join(check['issues']))
        slot['status'] = status
    if note is not None:
        slot['note'] = note[:300]
    return save_plan(plan)


def today_slot(d: date | None = None) -> dict[str, Any] | None:
    d = d or date.today()
    plan = get_plan(week_key(d))
    if not plan:
        return None
    for s in plan.get('slots') or []:
        if s.get('day') == d.isoweekday():
            return {'week': plan['week'], 'date': d.isoformat(), **s}