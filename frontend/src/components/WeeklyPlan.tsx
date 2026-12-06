import { useCallback, useEffect, useMemo, useState } from "react";
import {
  weeklyCreatePlan,
  weeklyPatchSlot,
  weeklyPlan,
  weeklyPlans,
  weeklyTemplate,
  weeklyTopicCard,
  weeklyTopics,
} from "../api";
import type {
  WeeklyCard,
  WeeklyPlan as Plan,
  WeeklyPlanSummary,
  WeeklyRecipe,
  WeeklyTemplate,
  WeeklyTopic,
} from "../types";

const DAY_LABEL = ["", "周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const STATUS: Record<string, { label: string; cls: string }> = {
  planned: { label: "待确认", cls: "planned" },
  confirmed: { label: "已确认", cls: "confirmed" },
  done: { label: "已完成", cls: "done" },
  dropped: { label: "已跳过", cls: "dropped" },
};

export const WeeklyPlan = () => {
  const [template, setTemplate] = useState<WeeklyTemplate | null>(null);
  const [plans, setPlans] = useState<WeeklyPlanSummary[]>([]);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [topics, setTopics] = useState<WeeklyTopic[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [cards, setCards] = useState<Record<string, WeeklyCard>>({});

  const loadCards = useCallback(async (p: Plan | null) => {
    if (!p) {
      setCards({});
      return;
    }
    const ids = Array.from(new Set(p.slots.map((s) => s.topic.id)));
    const entries = await Promise.all(
      ids.map(async (id) => {
        try {
          return [id, await weeklyTopicCard(id)] as const;
        } catch {
          return null;
        }
      }),
    );
    const next: Record<string, WeeklyCard> = {};
    for (const e of entries) if (e) next[e[0]] = e[1];
    setCards(next);
  }, []);

  const loadPlan = useCallback(async (week?: string) => {
    const latest = week || (await weeklyPlans()).plans[0]?.week;
    const p = latest ? await weeklyPlan(latest) : null;
    setPlan(p);
    await loadCards(p);
  }, [loadCards]);

  const refresh = useCallback(async () => {
    const [t, ps, ts] = await Promise.all([weeklyTemplate(), weeklyPlans(), weeklyTopics()]);
    setTemplate(t);
    setPlans(ps.plans);
    setTopics(ts.topics);
    const p = ps.plans[0] ? await weeklyPlan(ps.plans[0].week) : null;
    setPlan(p);
    await loadCards(p);
  }, [loadCards]);

  useEffect(() => {
    refresh().catch((e: Error) => setMsg("加载失败：" + e.message));
  }, [refresh]);

  const generate = async () => {
    setBusy(true);
    setMsg("");
    try {
      const p = await weeklyCreatePlan();
      setPlan(p);
      await loadCards(p);
      const ps = await weeklyPlans();
      setPlans(ps.plans);
      setMsg("已生成 " + p.week + "：" + p.count + " 条");
    } catch (e) {
      setMsg("生成失败：" + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const patch = async (index: number, body: { status?: string; topic_id?: string }) => {
    if (!plan) return;
    setBusy(true);
    try {
      const p = await weeklyPatchSlot(plan.week, index, body);
      setPlan(p);
      await loadCards(p);
    } catch (e) {
      setMsg("更新失败：" + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const byPillar = useMemo(() => {
    const m: Record<string, WeeklyTopic[]> = {};
    for (const t of topics) (m[t.pillar] ||= []).push(t);
    return m;
  }, [topics]);

  const status = (key: string) => STATUS[key] || { label: key, cls: "dropped" };

  const recipeById = useMemo(() => {
    const m: Record<string, WeeklyRecipe> = {};
    for (const r of template?.recipes || []) m[r.id] = r;
    return m;
  }, [template]);
  const recipeName = (id: string) => recipeById[id]?.name || id;
  const recipeUse = (id: string) => recipeById[id]?.use || "";
  const recipeBeats = (id: string) =>
    (recipeById[id]?.beats || []).map((b) => b.sec + " " + b.role).join(" → ");

  return (
    <div className="weekly">
      <div className="weekly-head">
        <h2>🗓 每周计划</h2>
        <span className="muted">Format v1 · 5 条/周 · 4 常青 + 1 缓冲</span>
        <button className="btn primary" disabled={busy} onClick={generate}>
          {busy ? "处理中..." : "生成本周计划"}
        </button>
        <select
          className="weekly-select"
          value={plan ? plan.week : ""}
          onChange={(e) => { if (e.target.value) loadPlan(e.target.value); }}
        >
          <option value="">选择周...</option>
          {plans.map((p) => (
            <option key={p.week} value={p.week}>
              {p.week + "（" + p.count + " 条 / 已确认 " + p.confirmed + "）"}
            </option>
          ))}
        </select>
      </div>
      {msg && (
        <div className={msg.includes("失败") ? "error" : "ok"}>
          {msg}
        </div>
      )}
      {template && (
        <div className="weekly-rules">
          {template.rules.map((r) => <div key={r}>{"· " + r}</div>)}
        </div>
      )}
      {plan ? (
        <div className="weekly-body">
          <div className="weekly-meta">
            {plan.week + " · 周一开始 " + plan.start + " · 生成于 " + plan.generated_at}
          </div>
          <table className="weekly-table">
            <thead>
              <tr>
                <th>时间</th>
                <th>选题（任务名）</th>
                <th>栏目</th>
                <th>动效配方</th>
                <th>钩子</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {plan.slots.map((s, i) => {
                const st = status(s.status);
                return (
                  <tr key={s.key}>
                    <td>
                      <div className="weekly-day">{DAY_LABEL[s.day]}</div>
                      <div className="muted">{s.kind === "buffer" ? "缓冲位" : "常青"}</div>
                    </td>
                    <td>
                      <div className="weekly-title">{s.topic.title}</div>
                      <div className="muted">
                        {s.topic.audience + " · " + s.topic.priority + " · 供给" + s.topic.supply}
                      </div>
                      {(() => {
                        const c = cards[s.topic.id];
                        if (!c) return null;
                        return (
                          <details className="weekly-card">
                            <summary className={c.ready ? "ok" : "error"}>
                              {c.ready ? "✅ 选题卡就绪" : "⚠️ 选题卡未通过：" + c.issues.join("；")}
                            </summary>
                            <div className="weekly-card-body">
                              <div><b>对象：</b>{c.object || "—"}</div>
                              <div><b>背景：</b>{c.background || "—"}</div>
                              <div><b>AI 关系：</b>{c.ai_role || "—"}</div>
                              {c.card.story && <div><b>讲什么：</b>{c.card.story.join(" ／ ")}</div>}
                              {c.card.claim && <div><b>主张：</b>{c.card.claim}</div>}
                              {c.card.steps && (
                                <ol>
                                  {c.card.steps.map((x, k) => (
                                    <li key={k}>
                                      {x.title}
                                      {x.evidence ? "｜证据：" + x.evidence : ""}
                                      {x.shot ? "｜画面：" + x.shot : ""}
                                    </li>
                                  ))}
                                </ol>
                              )}
                              {c.card.evidence && (
                                <ul>
                                  {c.card.evidence.map((e, k) => (
                                    <li key={k}>
                                      {e.kind}：{e.text}{e.status ? "〔" + e.status + "〕" : ""}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {c.card.deliverable && <div><b>交付物：</b>{c.card.deliverable.join("；")}</div>}
                              {c.card.cta && <div><b>结尾：</b>{c.card.cta}</div>}
                              {c.card.risks && <div><b>风险：</b>{c.card.risks.join("；")}</div>}
                              {c.card.acceptance && <div><b>验收：</b>{c.card.acceptance.join("；")}</div>}
                            </div>
                          </details>
                        );
                      })()}
                    </td>
                    <td>{s.pillar}</td>
                    <td><span className="weekly-code" title={recipeUse(s.recipe)}>{recipeName(s.recipe)}</span></td>
                    <td className="weekly-hook">{s.topic.hook}</td>
                    <td><span className={"weekly-pill " + st.cls}>{st.label}</span></td>
                    <td>
                      <div className="weekly-actions">
                        <button
                          className="btn small"
                          disabled={busy || s.status === "confirmed" || (!!cards[s.topic.id] && !cards[s.topic.id].ready)}
                          title={
                            cards[s.topic.id] && !cards[s.topic.id].ready
                              ? "选题卡未通过，先补卡：" + cards[s.topic.id].issues.join("；")
                              : ""
                          }
                          onClick={() => patch(i, { status: "confirmed" })}
                        >
                          确认
                        </button>
                        <select
                          className="weekly-select small"
                          defaultValue=""
                          disabled={busy}
                          onChange={(e) => { if (e.target.value) patch(i, { topic_id: e.target.value }); }}
                        >
                          <option value="">换题...</option>
                          {(byPillar[s.pillar] || topics).map((t) => (
                            <option key={t.id} value={t.id}>{t.title}</option>
                          ))}
                        </select>
                        <button className="btn small" disabled={busy} onClick={() => patch(i, { status: "dropped" })}>
                          跳过
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="panel"><div className="muted">还没有周计划，点「生成本周计划」。</div></div>
      )}

      <details className="weekly-topics">
        <summary>{"动效配方说明（" + (template?.recipes?.length || 0) + " 个）"}</summary>
        <table className="weekly-table">
          <thead>
            <tr>
              <th>配方</th>
              <th>用途</th>
              <th>节拍（角色顺序）</th>
            </tr>
          </thead>
          <tbody>
            {(template?.recipes || []).map((r) => (
              <tr key={r.id}>
                <td>
                  {r.name}
                  <div className="muted">{r.id}</div>
                </td>
                <td>{r.use}</td>
                <td className="muted">{recipeBeats(r.id)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <details className="weekly-topics">
        <summary>{"选题库（" + topics.length + " 条）"}</summary>
        <table className="weekly-table">
          <thead>
            <tr>
              <th>栏目</th>
              <th>选题</th>
              <th>人群</th>
              <th>优先级</th>
              <th>配方</th>
            </tr>
          </thead>
          <tbody>
            {topics.map((t) => (
              <tr key={t.id}>
                <td>{t.pillar}</td>
                <td>{t.title}</td>
                <td>{t.audience}</td>
                <td>{t.priority}</td>
                <td><span className="weekly-code" title={recipeUse(t.recipe)}>{recipeName(t.recipe)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
};
