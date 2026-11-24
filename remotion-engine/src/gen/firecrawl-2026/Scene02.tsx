// Scene02 · 复制一整页：正文被导航/广告/弹窗挤到最下面
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  Arrow,
  BLUE,
  Browser,
  Chip,
  FAINT,
  INK,
  INK_SOFT,
  Label,
  Paper,
  Rule,
  Stage,
  TextLine,
  clamp01,
  eo,
  seg,
} from "./ui";

const JUNK = [
  { t: "导航", c: "#2F4B66" },
  { t: "广告", c: "#C8452D" },
  { t: "弹窗", c: "#8A6A2F" },
  { t: "推荐位", c: "#3F6B57" },
];

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const enter = eo(seg(p, 0, 0.1));
  const sel = eo(seg(p, 0.04, 0.18));
  const arrow = eo(seg(p, 0.16, 0.3));
  const body = eo(seg(p, 0.12, 0.26));
  const cover = eo(seg(p, 0.62, 0.8));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Label text="COPY → PASTE" x={140} y={286} color={INK_SOFT} opacity={enter} />
        <Label text="WHAT THE MODEL ACTUALLY SEES" x={940} y={286} align="right" color={FAINT} opacity={enter} />
        <Rule x={140} y={318} w={250} color={accent} progress={enter} opacity={0.7} />

        {/* 左侧网页 */}
        <Browser x={130} y={380} w={368} h={574} url="article/42" t={enter} accent={accent}>
          <div style={{ position: "absolute", left: 16, top: 14, display: "flex", gap: 12, opacity: 0.7 }}>
            {["首页", "文档", "价格"].map((t, i) => (
              <div key={t} style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 14, color: i === 0 ? INK : FAINT, fontWeight: i === 0 ? 700 : 500 }}>
                {t}
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 16, top: 44, width: 336, height: 76, borderRadius: 5, background: `repeating-linear-gradient(135deg, ${accent}18 0 12px, ${accent}06 12px 24px)`, border: `1px solid ${INK}16` }}>
            <div style={{ position: "absolute", right: 10, top: 8, fontFamily: '"JetBrains Mono",monospace', fontSize: 11, color: `${accent}BB` }}>AD</div>
          </div>
          {Array.from({ length: 9 }, (_, i) => (
            <TextLine key={i} x={16} y={142 + i * 22} w={[300, 336, 310, 336, 280, 336, 322, 300, 336][i]} h={8} color={INK} opacity={i % 4 === 0 ? 0.3 : 0.14} />
          ))}
          <div style={{ position: "absolute", left: 16, top: 356, width: 336, height: 78, borderRadius: 5, background: "#FFFFFFB8", border: `1.4px solid ${accent}88`, opacity: body }}>
            <div style={{ position: "absolute", left: 10, top: 8, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 13, fontWeight: 700, color: accent, letterSpacing: 2 }}>正文</div>
            <TextLine x={10} y={34} w={270} h={8} color={INK} opacity={0.5} />
            <TextLine x={10} y={52} w={300} h={7} color={INK} opacity={0.3} />
          </div>
          <div style={{ position: "absolute", left: 16, top: 452, width: 336, height: 44, borderRadius: 5, border: `1px dashed ${INK}33`, opacity: 0.7 }}>
            <div style={{ position: "absolute", left: 10, top: 12, fontFamily: '"JetBrains Mono",monospace', fontSize: 12, color: FAINT }}>评论区 / 推荐 / 页脚</div>
          </div>

          {/* 全选框 */}
          <div
            style={{
              position: "absolute",
              left: 8,
              top: 6,
              width: 352,
              height: 532,
              border: `2px dashed ${accent}`,
              borderRadius: 6,
              opacity: sel * (1 - cover * 0.4),
              boxShadow: `inset 0 0 0 999px ${accent}08`,
            }}
          />
          {[
            [8, 6],
            [360, 6],
            [8, 538],
            [360, 538],
          ].map(([x, y], i) => (
            <div key={i} style={{ position: "absolute", left: x - 4, top: y - 4, width: 8, height: 8, background: "#FFFDF8", border: `1.6px solid ${accent}`, opacity: sel }} />
          ))}
          <Chip text="已全选 1 页" x={236} y={470} size={12} color="#FFFDF8" bg={`${accent}E6`} mono={false} t={sel} />
        </Browser>

        {/* 复制箭头 */}
        <Arrow x1={512} y1={680} x2={584} y2={680} progress={arrow} color={accent} width={2.8} />
        <div style={{ position: "absolute", left: 508, top: 640, width: 76, textAlign: "center", fontFamily: '"Noto Sans SC",sans-serif', fontSize: 15, fontWeight: 700, color: accent, opacity: arrow }}>
          粘贴
        </div>

        {/* 右侧 AI 对话 */}
        <div
          style={{
            position: "absolute",
            left: 600,
            top: 366,
            width: 338,
            height: 620,
            borderRadius: 16,
            background: "#FFFDF8",
            border: `1.5px solid ${BLUE}44`,
            boxShadow: `0 24px 54px ${INK}20`,
            opacity: enter,
            transform: `translateY(${(1 - enter) * 18}px)`,
            overflow: "hidden",
          }}
        >
          <div style={{ height: 52, borderBottom: `1px solid ${INK}12`, display: "flex", alignItems: "center", padding: "0 18px", gap: 10 }}>
            <div style={{ width: 10, height: 10, borderRadius: 50, background: "#3F6B57" }} />
            <div style={{ fontFamily: '"JetBrains Mono",monospace', fontSize: 14, letterSpacing: 2, color: INK_SOFT }}>AI · READY</div>
          </div>
          <div style={{ position: "absolute", left: 18, top: 70, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 15, color: FAINT }}>已粘贴 1 页</div>

          {JUNK.map((j, i) => {
            const t = eo(seg(p, 0.28 + i * 0.075, 0.48 + i * 0.075));
            return (
              <div
                key={j.t}
                style={{
                  position: "absolute",
                  left: 18,
                  top: 100 + i * 86,
                  width: 302,
                  height: 72,
                  borderRadius: 9,
                  background: `${j.c}12`,
                  border: `1px solid ${j.c}44`,
                  borderLeft: `5px solid ${j.c}`,
                  opacity: clamp01(t * 1.5),
                  transform: `translateX(${(1 - t) * 24}px)`,
                  display: "flex",
                  alignItems: "center",
                  padding: "0 14px",
                  boxSizing: "border-box",
                }}
              >
                <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 18, fontWeight: 700, color: j.c, letterSpacing: 2 }}>{j.t}</div>
                <div style={{ marginLeft: 12, flex: 1 }}>
                  <TextLine x={0} y={0} w={140} h={7} color={j.c} opacity={0.3} />
                  <TextLine x={0} y={16} w={190} h={6} color={j.c} opacity={0.18} />
                </div>
              </div>
            );
          })}

          {/* 正文被挤到最下面，只剩一条 */}
          <div
            style={{
              position: "absolute",
              left: 18,
              top: 458 + cover * 30,
              width: 302,
              height: 46,
              borderRadius: 8,
              background: "#FFFFFF",
              border: `1.4px solid ${accent}`,
              opacity: body * (1 - cover * 0.55),
              display: "flex",
              alignItems: "center",
              padding: "0 12px",
              gap: 10,
              boxSizing: "border-box",
            }}
          >
            <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 15, fontWeight: 800, color: accent }}>正文</div>
            <div style={{ flex: 1, height: 8, borderRadius: 4, background: `${INK}55` }} />
          </div>
          <div style={{ position: "absolute", left: 18, top: 512, width: 302, height: 8, borderRadius: 4, background: `${INK}16` }} />

          <div style={{ position: "absolute", left: 18, right: 18, bottom: 18, height: 48, borderRadius: 10, border: `1.5px solid ${INK}18`, background: `${INK}04`, display: "flex", alignItems: "center", padding: "0 14px", boxSizing: "border-box" }}>
            <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 14, color: FAINT }}>问问这篇讲了什么</div>
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene02;
