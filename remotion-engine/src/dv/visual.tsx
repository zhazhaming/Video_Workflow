// 画面事件卡（A 路线）：把「每 5 秒必须变一次」落到可渲染组件上。
// 与 backend/tools/check_visual_density.py 的 visual.kind 一一对应：
//   stat | compare | chart | keyword | quote | cutaway
//   tasks | pipeline | waveform | timeline | beforeafter | outputs（解释型证据卡，A/B 通用）
// C3 扩容：progress | steps | versus | kpi | stack | ring（dv/cards2.tsx，
//   同一套 body 也供 gen/_lib/templates.tsx 复用，避免两套实现漂移）
// 位置固定在安全区上半部（y 360~760），不压底部字幕，不撞顶部镜标签。
// 批次二（2026-11-22）：quote/cutaway 升级为「真实素材卡」——
//   quote   = 逐字引语 + 说话人 + 来源角标（素材管线的真实引用出口）
//   cutaway = 照片/截图框 + 出处角标（asset.json 的 file/page_url 落屏）
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig } from "remotion";
import { clamp } from "./atmosphere";
import type { VisualSpec } from "./types";
import { GEN_CARDS } from "../gen/registry";
import { CARD2_KINDS, Cards2Body } from "./cards2";
import type { Card2Kind } from "./cards2";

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

const EVIDENCE_KINDS = new Set([
  "tasks",
  "pipeline",
  "waveform",
  "timeline",
  "beforeafter",
  "outputs",
]);

const splitItem = (raw: string) => String(raw).split("|").map((s) => s.trim());

const EvidenceBody: React.FC<{
  kind: string;
  items: string[];
  label: string;
  accent: string;
  ink: string;
  sub: string;
  fs: (n: number) => number;
  paper: boolean;
}> = ({ kind, items, accent, ink, sub, fs, paper }) => {
  const line = paper ? "rgba(27,24,21,0.14)" : "rgba(255,255,255,0.13)";
  const panel = paper ? "rgba(27,24,21,0.035)" : "rgba(255,255,255,0.035)";

  if (kind === "tasks") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.slice(0, 6).map((raw, i) => {
          const [name, status, time] = splitItem(raw);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 10px", borderBottom: `1px solid ${line}` }}>
              <span style={{ fontFamily: "Consolas,monospace", fontSize: fs(15), color: sub, width: 30 }}>{String(i + 1).padStart(2, "0")}</span>
              <span style={{ fontSize: fs(21), fontWeight: 800, color: ink, flex: 1 }}>{name}</span>
              {time ? <span style={{ fontFamily: "Consolas,monospace", fontSize: fs(13), color: sub }}>{time}</span> : null}
              {status ? <span style={{ fontFamily: "Consolas,monospace", fontSize: fs(12), color: accent, border: `1px solid ${accent}66`, padding: "2px 7px", borderRadius: 3 }}>{status}</span> : null}
            </div>
          );
        })}
      </div>
    );
  }

  if (kind === "pipeline") {
    return (
      <div style={{ display: "flex", gap: 10 }}>
        {items.slice(0, 4).map((raw, i) => {
          const [code, name, text] = splitItem(raw);
          return (
            <div key={i} style={{ flex: 1, background: panel, border: `1px solid ${line}`, borderRadius: 8, padding: "12px 10px" }}>
              <div style={{ fontFamily: "Consolas,monospace", fontSize: fs(12), color: sub }}>{code || `0${i + 1}`}</div>
              <div style={{ marginTop: 6, fontSize: fs(22), fontWeight: 800, color: i === 0 ? accent : ink }}>{name}</div>
              {text ? <div style={{ marginTop: 6, fontSize: fs(13), color: sub, lineHeight: 1.4 }}>{text}</div> : null}
            </div>
          );
        })}
      </div>
    );
  }

  if (kind === "waveform") {
    const [stat = "", stat2 = "", stat3 = ""] = splitItem(items[0] || "");
    const bars = 48;
    return (
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 2, height: 100, padding: "0 2px" }}>
          {Array.from({ length: bars }).map((_, i) => {
            const h = 0.25 + 0.7 * Math.abs(Math.sin(i * 1.7 + 0.4));
            return <div key={i} style={{ flex: 1, height: `${h * 100}%`, background: i < bars * 0.62 ? accent : line, borderRadius: 2, opacity: i < bars * 0.62 ? 0.9 : 0.55 }} />;
          })}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
          {[stat, stat2, stat3].filter(Boolean).map((t, i) => (
            <div key={i} style={{ flex: 1, background: panel, border: `1px solid ${line}`, borderRadius: 6, padding: "8px 10px", fontFamily: "Consolas,monospace", fontSize: fs(13), color: i === 2 ? accent : sub }}>
              {t}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (kind === "timeline") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.slice(0, 5).map((raw, i) => {
          const [name, width] = splitItem(raw);
          const w = Math.max(0.08, Math.min(1, Number(width) || 0.6));
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontFamily: "Consolas,monospace", fontSize: fs(12), color: sub, width: 44 }}>{name}</span>
              <div style={{ flex: 1, height: 14, background: panel, borderRadius: 4, overflow: "hidden" }}>
                <div style={{ width: `${w * 100}%`, height: "100%", background: i === 0 ? accent : i === 1 ? "#A78BFA" : i === 2 ? "#FFC857" : "#5B8DEF", opacity: 0.8 }} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (kind === "beforeafter") {
    return (
      <div style={{ display: "flex", gap: 10 }}>
        {items.slice(0, 2).map((raw, i) => {
          const [name, text] = splitItem(raw);
          const color = i === 0 ? "#E23A2E" : accent;
          return (
            <div key={i} style={{ flex: 1, background: panel, border: `1px solid ${color}55`, borderRadius: 8, padding: "12px 12px" }}>
              <div style={{ fontFamily: "Consolas,monospace", fontSize: fs(12), color, letterSpacing: "0.12em" }}>{name}</div>
              <div style={{ marginTop: 8, fontSize: fs(16), color: ink, lineHeight: 1.5 }}>{text}</div>
            </div>
          );
        })}
      </div>
    );
  }

  // outputs
  return (
    <div style={{ display: "flex", gap: 8 }}>
      {items.slice(0, 5).map((raw, i) => {
        const [name, status] = splitItem(raw);
        return (
          <div key={i} style={{ flex: 1, background: panel, border: `1px solid ${line}`, borderRadius: 6, padding: "10px 8px" }}>
            <div style={{ height: 46, borderRadius: 4, background: `linear-gradient(150deg, ${i % 2 ? "#1B2A3B" : "#23362A"}, transparent)`, border: `1px solid ${line}`, display: "flex", alignItems: "center", justifyContent: "center", color: accent, fontSize: fs(16) }}>▶</div>
            <div style={{ marginTop: 6, fontFamily: "Consolas,monospace", fontSize: fs(10), color: sub }}>{name}</div>
            {status ? <div style={{ marginTop: 3, fontFamily: "Consolas,monospace", fontSize: fs(10), color: accent }}>{status}</div> : null}
          </div>
        );
      })}
    </div>
  );
};

// 整屏证据的窗口/相机/标注都拆到 evidence.tsx（动效层唯一实现）
import { ScreenPanel, FullEvidence } from "./evidence";
export { FullEvidence };

// 紧凑卡片里的录屏：面板 + 最多 3 个说明块
const ScreenBody: React.FC<{
  spec: VisualSpec;
  accent: string;
  paper: boolean;
  ink: string;
  sub: string;
  fs: (n: number) => number;
}> = ({ spec, accent, paper, sub, fs }) => {
  const items = (spec.items ?? []).map((x) => String(x));
  return (
    <div>
      <ScreenPanel spec={spec} accent={accent} paper={paper} />
      {items.length > 0 ? (
        <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
          {items.slice(0, 3).map((t, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                background: paper ? "rgba(27,24,21,0.04)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${paper ? "rgba(27,24,21,0.12)" : "rgba(255,255,255,0.12)"}`,
                borderRadius: 6,
                padding: "8px 10px",
                fontFamily: "Consolas,monospace",
                fontSize: fs(13),
                color: i === 0 ? accent : sub,
              }}
            >
              {t}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export const DVVisual: React.FC<{
  spec: VisualSpec;
  accent: string;
  paper: boolean;
  /** 卡片出现后的帧数（负数=还没出现） */
  age: number;
  /** 位置：upper=字幕上方（A 路线）；lower=人物下方/字幕上方（B 路线口播） */
  placement?: "upper" | "lower";
  /** look.typography.body：卡片正文/标签字体 */
  font?: string;
  /** look.ink：paper 模式的墨色（缺省内置） */
  inkColor?: string;
}> = ({ spec, accent, paper, age, placement = "upper", font, inkColor }) => {
  const kind = String(spec.kind || "");
  if (!kind || kind === "none") return null;
  const style = spec.style ?? {};
  const enter = (style as { enter?: string }).enter === "none" ? 1 : clamp(age / 10, 0, 1);
  const ease = enter * enter * (3 - 2 * enter);
  const maxItems = Math.max(1, Math.min(8, Number(style.maxItems ?? (spec.kind === "keyword" ? 3 : 4))));
  const items = parseItems((spec.items ?? []).slice(0, maxItems));
  const ink = style.ink || inkColor || (paper ? "#1B1B22" : "#FFFFFF");
  const sub = style.sub || (paper ? "rgba(27,24,21,0.62)" : "rgba(255,255,255,0.66)");
  const bg = style.bg || (paper ? "rgba(246,241,231,0.94)" : "rgba(12,12,18,0.78)");
  const border = style.border || (paper ? "rgba(27,24,21,0.16)" : "rgba(255,255,255,0.16)");
  const align = style.align || "left";
  const scale = clamp(Number(style.fontScale ?? 1), 0.6, 1.8);
  const fs = (n: number) => Math.round(n * scale);
  const layout = spec.layout || "card";
  const enterKind = style.enter || "fade-up";
  const placed = style.placement || placement;
  const isFree = placed === "free";
  const posX = isFree ? Number(style.x ?? 150) : Number(style.x ?? (placed === "lower" ? 150 : 150));
  const posY = isFree ? Number(style.y ?? 640) : Number(style.y ?? (placed === "lower" ? 1056 : 372));
  const rightInset = isFree ? undefined : placed === "lower" && style.x == null ? 260 : posX;
  const width = style.width != null ? Number(style.width) : null;
  const maxWidth = style.maxWidth != null ? Number(style.maxWidth) : 780;
  const justify = style.align
    ? style.align === "center"
      ? "center"
      : style.align === "right"
        ? "flex-end"
        : "flex-start"
    : "center";
  const contentJustify = style.align === "center" ? "center" : style.align === "right" ? "flex-end" : "flex-start";
  const transform =
    enterKind === "fade"
      ? "none"
      : enterKind === "slide-left"
        ? `translateX(${(1 - ease) * -60}px)`
        : enterKind === "pop"
          ? `scale(${0.82 + 0.18 * ease})`
          : `translateY(${(1 - ease) * 26}px) scale(${0.94 + 0.06 * ease})`;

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

  if (layout === "full") {
    // 整屏证据与 DataVideo 的场景层共用同一个渲染器，避免两套实现漂移
    return (
      <AbsoluteFill style={{ opacity: ease, transform, zIndex: 100 }}>
        <FullEvidence spec={spec} accent={accent} paper={paper} font={font} />
      </AbsoluteFill>
    );
  }

  const body = (() => {
    if (kind === "screen") {
      return <ScreenBody spec={spec} accent={accent} paper={paper} ink={ink} sub={sub} fs={fs} />;
    }
    // C3：六张新卡（progress/steps/versus/kpi/stack/ring）共用一套 body
    if (CARD2_KINDS.has(kind)) {
      return (
        <Cards2Body
          kind={kind as Card2Kind}
          spec={spec}
          // 生长进度给 72 帧（2.4s）慢一档；age 另传一份给「持续流动」的元素用
          p={clamp(age / 72, 0, 1)}
          age={Math.max(0, age)}
          accent={accent}
          ink={ink}
          sub={sub}
          paper={paper}
          fs={fs}
        />
      );
    }
    if (EVIDENCE_KINDS.has(kind)) {
      return (
        <EvidenceBody
          kind={kind}
          items={(spec.items ?? []).map((x) => String(x))}
          label={label}
          accent={accent}
          ink={ink}
          sub={sub}
          fs={fs}
          paper={paper}
        />
      );
    }
    // P2：AI 自定义卡组件（src/gen/<pid>/CardNN.tsx）优先；外壳仍由 style 控制
    const CustomCard = spec.render ? GEN_CARDS[String(spec.render)] : null;
    if (CustomCard) {
      return (
        <CustomCard
          spec={spec}
          p={ease}
          accent={accent}
          paper={paper}
          ink={ink}
          sub={sub}
          font={font || FONT}
          width={width ?? maxWidth}
          height={layout === "poster" ? 520 : 360}
        />
      );
    }
    if (spec.render) {
      return (
        <div
          style={{
            padding: "24px 28px",
            border: `2px solid ${accent}`,
            borderRadius: 12,
            color: ink,
            background: bg,
            fontFamily: font || FONT,
            fontSize: fs(24),
            fontWeight: 800,
          }}
        >
          动效卡未注册：{String(spec.render)}
        </div>
      );
    }
    if (layout === "poster") {
      // poster：无卡片壳，大字号居中，适合片头/结论/单个数字
      if (kind === "quote") {
        return (
          <div style={{ textAlign: "center", maxWidth: 820 }}>
            <div style={{ fontSize: fs(54), fontWeight: 900, color: ink, lineHeight: 1.35 }}>
              {String(spec.label || "")}
            </div>
            <div style={{ marginTop: 18, fontSize: fs(26), fontWeight: 700, color: sub }}>
              {spec.author ? `—— ${String(spec.author)}` : String(spec.title || "")}
            </div>
          </div>
        );
      }
      if (kind === "stat" || (kind === "chart" && items.length === 0)) {
        return (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: fs(150), fontWeight: 900, color: accent, lineHeight: 1, letterSpacing: -4 }}>
              {valueText || "—"}
            </div>
            <div style={{ marginTop: 10, fontSize: fs(44), fontWeight: 800, color: ink }}>
              {unit || label}
            </div>
            {label && unit ? (
              <div style={{ marginTop: 8, fontSize: fs(28), fontWeight: 600, color: sub }}>{label}</div>
            ) : null}
          </div>
        );
      }
      return (
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: fs(48), fontWeight: 900, color: ink, lineHeight: 1.25 }}>{label}</div>
          <div style={{ marginTop: 18, display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
            {items.map((it, i) => (
              <span
                key={i}
                style={{
                  background: i === 0 ? accent : paper ? "rgba(27,24,21,0.08)" : "rgba(255,255,255,0.12)",
                  color: i === 0 ? "#14141c" : ink,
                  fontSize: fs(34),
                  fontWeight: 800,
                  padding: "10px 22px",
                  borderRadius: 12,
                }}
              >
                {it.label}
              </span>
            ))}
          </div>
        </div>
      );
    }
    if (kind === "stat" || (kind === "chart" && items.length === 0)) {
      return (
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, justifyContent: contentJustify }}>
          <span style={{ fontSize: fs(104), fontWeight: 900, color: accent, lineHeight: 1.05, letterSpacing: -2 }}>
            {valueText || "—"}
          </span>
          {unit ? <span style={{ fontSize: fs(42), fontWeight: 800, color: sub }}>{unit}</span> : null}
        </div>
      );
    }
    if (kind === "compare" || kind === "chart") {
      const numeric = items.some((it) => it.value != null);
      if (layout === "stack") {
        // stack：纵向清单，适合 3~6 条对比/步骤；不画条，读起来更快
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {items.map((it, i) => (
              <div key={i} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16 }}>
                <span style={{ fontSize: fs(28), fontWeight: 800, color: i === 0 ? accent : ink }}>
                  {it.label}
                </span>
                {it.value != null ? (
                  <span style={{ fontSize: fs(26), fontWeight: 700, color: sub, fontVariantNumeric: "tabular-nums" }}>
                    {Math.round(it.value * 10) / 10}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        );
      }
      // 没有数值的对比：用「A → B」双标签，而不是两条等长条（等长条没有信息量）
      if (!numeric) {
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", justifyContent: contentJustify }}>
            {items.map((it, i) => (
              <React.Fragment key={i}>
                <span
                  style={{
                    background: i === 0 ? accent : paper ? "rgba(27,24,21,0.08)" : "rgba(255,255,255,0.12)",
                    color: i === 0 ? "#14141c" : ink,
                    fontSize: fs(30),
                    fontWeight: 800,
                    padding: "8px 18px",
                    borderRadius: 8,
                  }}
                >
                  {it.label}
                </span>
                {i < items.length - 1 ? (
                  <span style={{ fontSize: fs(28), fontWeight: 900, color: sub }}>→</span>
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
                <span style={{ width: 132, fontSize: fs(26), fontWeight: 700, color: sub, textAlign: "right" }}>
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
                  <span style={{ width: 92, fontSize: fs(28), fontWeight: 800, color: ink, fontVariantNumeric: "tabular-nums" }}>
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
      if (layout === "stack") {
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {(spec.items?.length ? spec.items : [label]).slice(0, maxItems).map((raw, i) => {
              const [head, tail] = String(raw).split("|");
              return (
                <div key={i} style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <span style={{ fontSize: fs(22), fontWeight: 900, color: accent }}>{String(i + 1).padStart(2, "0")}</span>
                  <span style={{ fontSize: fs(30), fontWeight: 800, color: ink }}>{head}</span>
                  {tail ? <span style={{ fontSize: fs(24), fontWeight: 600, color: sub }}>{tail}</span> : null}
                </div>
              );
            })}
          </div>
        );
      }
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: contentJustify }}>
          {(spec.items?.length ? spec.items : [label]).slice(0, maxItems).map((raw, i) => {
            const [head, tail] = String(raw).split("|");
            return (
              <span
                key={i}
                style={{
                  background: i === 0 ? accent : paper ? "rgba(27,24,21,0.08)" : "rgba(255,255,255,0.10)",
                  color: i === 0 ? "#14141c" : ink,
                  fontSize: fs(30),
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
        <div style={{ position: "relative", textAlign: align }}>
          <div style={{ fontSize: fs(72), fontWeight: 900, color: accent, lineHeight: 0.6, height: 34 }}>“</div>
          <div style={{ fontSize: fs(33), fontWeight: 800, color: ink, lineHeight: 1.5, letterSpacing: 0.5 }}>
            {text}
          </div>
          {spec.author ? (
            <div style={{ marginTop: 12, fontSize: fs(24), fontWeight: 700, color: sub, textAlign: "right" }}>
              —— {String(spec.author)}
            </div>
          ) : null}
          {spec.source ? (
            <div style={{ marginTop: 6, fontSize: fs(18), fontWeight: 600, color: sub, textAlign: "right", opacity: 0.85 }}>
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
        <div style={{ position: "relative", width: width ?? (placement === "lower" ? 560 : 660) }}>
          <div
            style={{
              border: `1.5px solid ${border}`,
              borderRadius: style.radius ?? 14,
              overflow: "hidden",
              background: paper ? "#FFFDF8" : "#0B0E14",
              boxShadow: paper ? "0 10px 26px rgba(27,24,21,0.16)" : "0 10px 26px rgba(0,0,0,0.4)",
            }}
          >
            <Img
              src={staticFile(String(spec.image))}
              style={{ width: "100%", height: imgH, objectFit: "contain", background: "#0B0E14", display: "block" }}
            />
          </div>
          {spec.title ? (
            <div style={{ marginTop: 6, fontSize: fs(20), fontWeight: 700, color: sub }}>
              {String(spec.title)}
            </div>
          ) : null}
          {spec.source ? (
            <div style={{ marginTop: 2, fontSize: fs(16), fontWeight: 600, color: sub, opacity: 0.85, textAlign: "right" }}>
              {String(spec.source)}
            </div>
          ) : null}
        </div>
      );
    }
    return <div style={{ fontSize: fs(32), fontWeight: 700, color: ink, lineHeight: 1.35 }}>{label}</div>;
  })();

  return (
    <div
      style={{
        position: "absolute",
        left: posX,
        top: posY,
        width: isFree && width != null ? width : undefined,
        right: rightInset,
        display: "flex",
        justifyContent: justify,
        opacity: ease,
        transform,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: width ?? undefined,
          minWidth: layout === "poster" ? 0 : style.minWidth ?? 460,
          maxWidth: width ?? maxWidth,
          background: layout === "poster" ? "transparent" : bg,
          border: layout === "poster" ? "none" : `1.5px solid ${border}`,
          borderLeft: layout === "poster" ? "none" : `${style.borderLeft ?? 8}px solid ${accent}`,
          borderRadius: style.radius ?? 18,
          padding: layout === "poster" ? 0 : `${style.padding ?? 22}px ${style.padding ?? 30}px`,
          boxShadow: layout === "poster" ? "none" : paper ? "0 16px 40px rgba(27,24,21,0.18)" : "0 16px 40px rgba(0,0,0,0.45)",
          fontFamily: font || FONT,
          textAlign: align,
        }}
      >
        {label && kind !== "quote" && !CARD2_KINDS.has(kind) && layout !== "poster" ? (
          <div style={{ fontSize: fs(24), fontWeight: 700, color: sub, marginBottom: 8, letterSpacing: 1 }}>
            {label}
          </div>
        ) : null}
        {body}
      </div>
    </div>
  );
};
