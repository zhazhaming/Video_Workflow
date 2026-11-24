// 画面事件卡（A 路线）：把「每 5 秒必须变一次」落到可渲染组件上。
// 与 backend/tools/check_visual_density.py 的 visual.kind 一一对应：
//   stat | compare | chart | keyword | quote | cutaway
// 位置固定在安全区上半部（y 360~760），不压底部字幕，不撞顶部镜标签。
// 批次二（2026-11-22）：quote/cutaway 升级为「真实素材卡」——
//   quote   = 逐字引语 + 说话人 + 来源角标（素材管线的真实引用出口）
//   cutaway = 照片/截图框 + 出处角标（asset.json 的 file/page_url 落屏）
import React from "react";
import { Img, staticFile } from "remotion";
import { clamp } from "./atmosphere";
import type { VisualSpec } from "./types";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,-apple-system,sans-serif';

type Item = { label: string; value: number | null };

function parseItems(items?: string[] | null): Item[] {
  return (items ?? []).slice(0, 4).map((raw) => {
    const text = String(raw);
    const idx = text.lastIndexOf("|");
    if (idx < 0) return { label: text, value: null };
    const tail = text.slice(idx + 1);
    // 不是数值就保持 null（对比卡只画等长条，不显示 0）
    if (!/\d/.test(tail)) return { label: text.slice(0, idx), value: null };
    const num = Number(tail.replace(/[^\d.\-]/g, ""));
    return { label: text.slice(0, idx), value: Number.isFinite(num) ? num : null };
  });
}

export const DVVisual: React.FC<{
  spec: VisualSpec;
  accent: string;
  paper: boolean;
  /** 卡片出现后的帧数（负数=还没出现） */
  age: number;
  /** 位置：upper=字幕上方（A 路线）；lower=人物下方/字幕上方（B 路线口播） */
  placement?: "upper" | "lower";
}> = ({ spec, accent, paper, age, placement = "upper" }) => {
  const kind = String(spec.kind || "");
  if (!kind || kind === "none") return null;
  const enter = clamp(age / 10, 0, 1);
  const ease = enter * enter * (3 - 2 * enter);
  const items = parseItems(spec.items);
  const ink = paper ? "#1B1B22" : "#FFFFFF";
  const sub = paper ? "rgba(27,24,21,0.62)" : "rgba(255,255,255,0.66)";
  const bg = paper ? "rgba(246,241,231,0.94)" : "rgba(12,12,18,0.78)";
  const border = paper ? "rgba(27,24,21,0.16)" : "rgba(255,255,255,0.16)";

  const label = spec.title || spec.label || "";
  const unit = spec.unit || "";
  const shotValue = (() => {
    if (spec.value != null) return Number(spec.value);
    if (spec.from != null && spec.to != null) {
      return Number(spec.from) + (Number(spec.to) - Number(spec.from)) * clamp(age / 42, 0, 1);
    }
    return null;
  })();
  const valueText =
    shotValue == null
      ? ""
      : Math.abs(shotValue - Math.round(shotValue)) < 0.01
        ? String(Math.round(shotValue))
        : shotValue.toFixed(1);

  const body = (() => {
    if (kind === "stat" || (kind === "chart" && items.length === 0)) {
      return (
        <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
          <span style={{ fontSize: 104, fontWeight: 900, color: accent, lineHeight: 1.05, letterSpacing: -2 }}>
            {valueText || "—"}
          </span>
          {unit ? <span style={{ fontSize: 42, fontWeight: 800, color: sub }}>{unit}</span> : null}
        </div>
      );
    }
    if (kind === "compare" || kind === "chart") {
      const numeric = items.some((it) => it.value != null);
      // 没有数值的对比：用「A → B」双标签，而不是两条等长条（等长条没有信息量）
      if (!numeric) {
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            {items.map((it, i) => (
              <React.Fragment key={i}>
                <span
                  style={{
                    background: i === 0 ? accent : paper ? "rgba(27,24,21,0.08)" : "rgba(255,255,255,0.12)",
                    color: i === 0 ? "#14141c" : ink,
                    fontSize: 30,
                    fontWeight: 800,
                    padding: "8px 18px",
                    borderRadius: 8,
                  }}
                >
                  {it.label}
                </span>
                {i < items.length - 1 ? (
                  <span style={{ fontSize: 28, fontWeight: 900, color: sub }}>→</span>
                ) : null}
              </React.Fragment>
            ))}
          </div>
        );
      }
      const max = Math.max(1, ...items.map((it) => Math.abs(it.value ?? 0)));
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {items.map((it, i) => {
            const ratio = it.value == null ? 0.5 : Math.abs(it.value) / max;
            const grow = clamp((age - 6 - i * 3) / 16, 0, 1);
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ width: 132, fontSize: 26, fontWeight: 700, color: sub, textAlign: "right" }}>
                  {it.label}
                </span>
                <div
                  style={{
                    flex: 1,
                    height: kind === "chart" ? 34 : 30,
                    borderRadius: 8,
                    background: paper ? "rgba(27,24,21,0.08)" : "rgba(255,255,255,0.10)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(2, ratio * 100 * grow)}%`,
                      height: "100%",
                      background: i === 0 ? accent : paper ? "#4A5568" : "#8FA1C7",
                      borderRadius: 8,
                    }}
                  />
                </div>
                {it.value != null ? (
                  <span style={{ width: 92, fontSize: 28, fontWeight: 800, color: ink, fontVariantNumeric: "tabular-nums" }}>
                    {Math.round(it.value * 10) / 10}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      );
    }
    if (kind === "keyword") {
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {(spec.items?.length ? spec.items : [label]).slice(0, 3).map((raw, i) => {
            const [head, tail] = String(raw).split("|");
            return (
              <span
                key={i}
                style={{
                  background: i === 0 ? accent : paper ? "rgba(27,24,21,0.08)" : "rgba(255,255,255,0.10)",
                  color: i === 0 ? "#14141c" : ink,
                  fontSize: 30,
                  fontWeight: 800,
                  padding: "10px 20px",
                  borderRadius: 10,
                }}
              >
                {head}
                {tail ? <span style={{ opacity: 0.7, marginLeft: 8 }}>{tail}</span> : null}
              </span>
            );
          })}
        </div>
      );
    }
    if (kind === "quote") {
      // 引语正文只认 label（title 是卡题，不能当引语渲染）；双空直接不渲染，
      // 避免 B 路线把章名当引语（V301 在 plan 侧拦截，这里是渲染端兜底）。
      const text = String(spec.label || "");
      if (!text.trim()) return null;
      return (
        <div style={{ position: "relative" }}>
          <div style={{ fontSize: 72, fontWeight: 900, color: accent, lineHeight: 0.6, height: 34 }}>“</div>
          <div style={{ fontSize: 33, fontWeight: 800, color: ink, lineHeight: 1.5, letterSpacing: 0.5 }}>
            {text}
          </div>
          {spec.author ? (
            <div style={{ marginTop: 12, fontSize: 24, fontWeight: 700, color: sub, textAlign: "right" }}>
              —— {String(spec.author)}
            </div>
          ) : null}
          {spec.source ? (
            <div style={{ marginTop: 6, fontSize: 18, fontWeight: 600, color: sub, textAlign: "right", opacity: 0.85 }}>
              {String(spec.source)}
            </div>
          ) : null}
        </div>
      );
    }
    if (kind === "cutaway" && spec.image) {
      // lower 位（与 gen 场景同镜时）用紧凑变体：图缩高，避免压到底部字幕
      const imgH = placement === "lower" ? 240 : 380;
      return (
        <div style={{ position: "relative", width: placement === "lower" ? 560 : 660 }}>
          <div
            style={{
              border: `1.5px solid ${border}`,
              borderRadius: 14,
              overflow: "hidden",
              background: paper ? "#FFFDF8" : "#0B0E14",
              boxShadow: paper ? "0 10px 26px rgba(27,24,21,0.16)" : "0 10px 26px rgba(0,0,0,0.4)",
            }}
          >
            <Img
              src={staticFile(String(spec.image))}
              style={{ width: "100%", height: imgH, objectFit: "cover", display: "block" }}
            />
          </div>
          {spec.title ? (
            <div style={{ marginTop: 6, fontSize: 20, fontWeight: 700, color: sub }}>
              {String(spec.title)}
            </div>
          ) : null}
          {spec.source ? (
            <div style={{ marginTop: 2, fontSize: 16, fontWeight: 600, color: sub, opacity: 0.85, textAlign: "right" }}>
              {String(spec.source)}
            </div>
          ) : null}
        </div>
      );
    }
    return <div style={{ fontSize: 32, fontWeight: 700, color: ink, lineHeight: 1.35 }}>{label}</div>;
  })();

  return (
    <div
      style={{
        position: "absolute",
        left: placement === "lower" ? 150 : 150,
        right: placement === "lower" ? 260 : 150,
        top: placement === "lower" ? 1056 : 372,
        display: "flex",
        justifyContent: "center",
        opacity: ease,
        transform: `translateY(${(1 - ease) * 26}px) scale(${0.94 + 0.06 * ease})`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          minWidth: 460,
          maxWidth: 780,
          background: bg,
          border: `1.5px solid ${border}`,
          borderLeft: `8px solid ${accent}`,
          borderRadius: 18,
          padding: "22px 30px",
          boxShadow: paper ? "0 16px 40px rgba(27,24,21,0.18)" : "0 16px 40px rgba(0,0,0,0.45)",
          fontFamily: FONT,
        }}
      >
        {label && kind !== "quote" ? (
          <div style={{ fontSize: 24, fontWeight: 700, color: sub, marginBottom: 8, letterSpacing: 1 }}>
            {label}
          </div>
        ) : null}
        {body}
      </div>
    </div>
  );
};
