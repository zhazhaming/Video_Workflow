# -*- coding: utf-8 -*-
"""每周计划路由：模板 / 选题库 / 周计划生成与调整 / 今日选题。"""
from datetime import date

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from ..services import weekly

router = APIRouter(prefix='/api/weekly', tags=['weekly'])


class PlanCreate(BaseModel):
    start: str | None = Field(default=None, description='周一日期 YYYY-MM-DD；缺省本周')


class SlotUpdate(BaseModel):
    topic_id: str | None = Field(default=None, max_length=32)
    status: str | None = Field(default=None, pattern='^(planned|confirmed|done|dropped)$')
    note: str | None = Field(default=None, max_length=300)


class TopicCreate(BaseModel):
    title: str = Field(min_length=1, max_length=60)
    series: str = Field(default='AI 实测', max_length=20)
    audience: str = Field(default='', max_length=40)
    pain: str = Field(default='', max_length=40)
    hook: str = Field(default='', max_length=120)
    numbers: str = Field(default='', max_length=80)
    shot: str = Field(default='', max_length=80)
    supply: str = Field(default='中', max_length=4)
    priority: str = Field(default='P1', pattern='^P[0-2]$')
    pillar: str = Field(default='tool', pattern='^(tool|line|business)$')
    recipe: str | None = Field(default=None, max_length=24)


@router.get('/health')
def health():
    """部署自检：能返回就说明后端已加载 weekly 路由。"""
    bank = weekly.load_bank()
    plans = weekly.list_plans()
    return {
        'ok': True,
        'version': bank.get('version') or '0',
        'topics': len(bank.get('topics') or []),
        'plans': len(plans),
        'current_week': weekly.week_key(),
    }


@router.get('/template')
def get_template():
    return weekly.template()


@router.get('/topics')
def list_topics(pillar: str | None = None):
    bank = weekly.load_bank()
    topics = bank.get('topics') or []
    if pillar:
        topics = [t for t in topics if t.get('pillar') == pillar]
    return {'version': bank.get('version'), 'updated': bank.get('updated'), 'count': len(topics), 'topics': topics}


@router.get('/topics/{tid}/card')
def get_topic_card(tid: str):
    bank = weekly.load_bank()
    t = next((x for x in bank.get('topics') or [] if x.get('id') == tid), None)
    if not t:
        raise HTTPException(status_code=404, detail=f'未知选题 {tid}')
    return weekly.topic_card(t)


@router.post('/topics')
def create_topic(payload: TopicCreate):
    t = weekly.add_topic(payload.model_dump(exclude_none=True))
    return {'ok': True, 'topic': t}


@router.get('/plans')
def list_plans():
    return {'plans': weekly.list_plans()}


@router.get('/plans/{week}')
def get_plan(week: str):
    plan = weekly.get_plan(week)
    if not plan:
        raise HTTPException(status_code=404, detail=f'没有 {week} 的计划')
    return plan


@router.post('/plans')
def create_plan(payload: PlanCreate):
    try:
        start = date.fromisoformat(payload.start) if payload.start else None
        plan = weekly.generate(start)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    return plan


@router.patch('/plans/{week}/slots/{index}')
def patch_slot(week: str, index: int, payload: SlotUpdate):
    try:
        plan = weekly.update_slot(week, index, payload.topic_id, payload.status, payload.note)
    except KeyError as e:
        raise HTTPException(status_code=404, detail=f'没有 {week} 的计划') from e
    except IndexError as e:
        raise HTTPException(status_code=400, detail='槽位越界') from e
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    return plan


@router.get('/today')
def get_today():
    slot = weekly.today_slot()
    return {'slot': slot, 'date': date.today().isoformat()}
