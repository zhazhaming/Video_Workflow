// Scene10 · 说明书里写什么：写周报 / 做视频 两张岗位卡依次入场（v2 新增，减少切镜用）
// 设计：纸卡 + 手绘描边；每张卡三行「写什么」，行序错峰入场，最后打一个对勾。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK } from "../../dv/atmosphere";
import { Card, INK, MUTED, easeOut, win } from "./ui";

const Row: React.FC<{ t: number; label: string; value: string; accent: string }> = ({ t, label, value, accent }) => {
  const e = easeOut(win(t, 0, 0.55));
  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        gap: 14,
        marginTop: 16,
        opacity: e,
        transform: `translateX(${(1 - e) * 18}px)`,
      }}
    >
      <span style={{ width: 8, height: 8, borderRadius: 99, background: accent, display: "inline-block" }} />
      <span style={{ fontSize: 26, fontWeight: 800, color: MUTED, width: 96 }}>{label}</span>
      <span style={{ fontSize: 28, fontWeight: 700, color: INK }}>{value}</span>
    </div>
  );
};

const Scene10: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const cardA = win(p, 0.03, 0.2);
  const cardB = win(p, 0.24, 0.4);
  const checkA = win(p, 0.3, 0.38);
  const checkB = win(p, 0.64, 0.72);
  const titleT = win(p, 0.0, 0.14);

  const rowsA = [
    ["格式", "三段，结论先说"],
    ["字数", "300 字以内"],
    ["数据", "从上周报表里取"],
  ];
  const rowsB = [
    ["选题", "先定一个数字"],
    ["写稿", "一句一个意思"],
    ["配音", "每句先试读"],
  ];

  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`, fontFamily: FONT_STACK, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 185, top: 372, fontSize: 26, fontWeight: 900, letterSpacing: 6, color: `${INK}73`, opacity: titleT }}>
        说明书里写什么
      </div>
      <div style={{ position: "absolute", left: 185, top: 414, fontSize: 42, fontWeight: 900, color: INK, opacity: titleT }}>
        写清楚，它才照着做
      </div>

      <Card x={190} y={540} w={700} h={300} rotate={-1.2} t={cardA} seed={37}>
        <div style={{ position: "absolute", left: 34, top: 26, fontSize: 36, fontWeight: 900, color: accent }}>写周报</div>
        <div style={{ position: "absolute", left: 34, top: 34, width: 100, height: 4, background: accent, opacity: 0 }} />
        <div style={{ position: "absolute", left: 34, top: 90 }}>
          {rowsA.map(([k, v], i) => (
            <Row key={k} t={win(p, 0.16 + i * 0.07, 0.36 + i * 0.07)} label={k} value={v} accent={accent} />
          ))}
        </div>
        <div
          style={{
            position: "absolute", right: 30, bottom: 22,
            fontSize: 34, fontWeight: 900, color: accent,
            opacity: checkA, transform: `scale(${0.85 + 0.15 * easeOut(checkA)})`,
          }}
        >
          ✓ 照做
        </div>
      </Card>

      <Card x={190} y={880} w={700} h={300} rotate={1.1} t={cardB} seed={71}>
        <div style={{ position: "absolute", left: 34, top: 26, fontSize: 36, fontWeight: 900, color: accent }}>做视频</div>
        <div style={{ position: "absolute", left: 34, top: 90 }}>
          {rowsB.map(([k, v], i) => (
            <Row key={k} t={win(p, 0.32 + i * 0.06, 0.5 + i * 0.06)} label={k} value={v} accent={accent} />
          ))}
        </div>
        <div
          style={{
            position: "absolute", right: 30, bottom: 22,
            fontSize: 34, fontWeight: 900, color: accent,
            opacity: checkB, transform: `scale(${0.85 + 0.15 * easeOut(checkB)})`,
          }}
        >
          ✓ 照做
        </div>
      </Card>
    </AbsoluteFill>
  );
};

export default Scene10;
