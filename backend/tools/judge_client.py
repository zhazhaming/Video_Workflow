# -*- coding: utf-8 -*-
"""共享 LLM judge 客户端：从 backend/models.json 取默认模型发 chat 请求。

check_explain / check_flow / critic_script / eval_copy_compare 共用，
避免每个闸门各写一套 httpx 调用。API 失败抛 JudgeError，由调用方决定
降级策略（复述测试这类硬闸门不降级，评分类工具降级为跳过）。
"""
from __future__ import annotations

import json
import re
from pathlib import Path


class JudgeError(RuntimeError):
    """模型调用或 JSON 解析失败。"""


def models_path() -> Path:
    here = Path(__file__).resolve().parent  # backend/tools
    repo_root = here.parents[1]  # D:\Work\video-workflow
    for cand in (repo_root / "backend" / "models.json",
                 Path.cwd() / "backend" / "models.json",
                 Path.cwd() / "models.json"):
        if cand.exists():
            return cand
    return repo_root / "backend" / "models.json"


def pick_model() -> dict | None:
    """从 backend/models.json 取默认模型（跳过未配置项）。"""
    path = models_path()
    if not path.exists():
        return None
    try:
        models = json.loads(path.read_text(encoding="utf-8-sig")).get("models") or []
    except Exception:  # noqa: BLE001
        return None
    ready = [m for m in models if m.get("base_url") and m.get("api_key") and m.get("model")]
    default = [m for m in ready if m.get("default")]
    return default[0] if default else (ready[0] if ready else None)


def chat(prompt: str, *, temperature: float = 0.2, max_tokens: int = 4000,
         timeout: float = 90.0, model: dict | None = None) -> str:
    """发一条 user 消息，返回模型文本。失败抛 JudgeError。

    推理模型（deepseek 系）会先输出 reasoning_content：max_tokens 太小会被
    思考耗尽导致 content 为空——这里默认 4000，且内容为空时自动加倍重试一次。
    """
    model = model or pick_model()
    if not model:
        raise JudgeError("未找到 backend/models.json 里配置完整的模型")
    try:
        import httpx

        content = ""
        for attempt in range(2):
            resp = httpx.post(
                model["base_url"].rstrip("/") + "/chat/completions",
                headers={
                    "Authorization": f"Bearer {model['api_key']}",
                    **(model.get("extra_headers") or {}),
                },
                json={
                    "model": model["model"],
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": temperature,
                    "max_tokens": max_tokens * (attempt + 1),
                },
                timeout=timeout,
            )
            resp.raise_for_status()
            content = (resp.json().get("choices") or [{}])[0].get("message", {}).get("content") or ""
            if content.strip():
                return content.strip()
    except JudgeError:
        raise
    except Exception as e:  # noqa: BLE001
        raise JudgeError(f"{type(e).__name__}: {e}") from e
    raise JudgeError("模型返回空内容（reasoning 耗尽 max_tokens 或端点异常）")


def chat_json(prompt: str, *, temperature: float = 0.2, max_tokens: int = 800,
              timeout: float = 90.0, model: dict | None = None) -> dict:
    """chat 并解析 JSON（容忍 ```json 代码块包裹）。失败抛 JudgeError。"""
    content = chat(prompt, temperature=temperature, max_tokens=max_tokens,
                   timeout=timeout, model=model)
    content = re.sub(r"^```(?:json)?|```$", "", content.strip(), flags=re.M).strip()
    try:
        return json.loads(content)
    except json.JSONDecodeError as e:
        raise JudgeError(f"模型输出不是合法 JSON：{e}；前 200 字：{content[:200]}") from e
