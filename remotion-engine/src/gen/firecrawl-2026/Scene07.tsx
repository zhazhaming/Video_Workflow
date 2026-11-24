// Scene07 · 代价：免费 1000 页，超了 16 美元起，自建还要养浏览器和数据库
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { Chip, INK, Label, Paper, Rule, Stage, clamp01, eo, seg } from "./ui";

const LIGHT = "#F3EEE4";
const SUB = "#B9B3A7";

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const enter = eo(seg(p, 0, 0.08));
  const fill = eo(seg(p, 0.04, 0.42));
  const coin = eo(seg(p, 0.3, 0.44));
  const receipt = eo(seg(p, 0.42, 0.58));
  const upkeep = eo(seg(p, 0.55, 0.7));

  const pages = Math.round(1000 * fill);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} dots={false} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: `repeating-linear-gradient(0deg, #FFFFFF08 0 1px, transparent 1px 34px)`, opacity: 0.7 }} />
      <Stage>
        <Label text="THE BILL" x={140} y={286} color={SUB} opacity={enter} spacing={5} />
        <Label text="FREE TIER, THEN A COIN" x={940} y={286} align="right" color={SUB} opacity={enter} spacing={4} />
        <Rule x={140} y={318} w={240} color={accent} progress={enter} opacity={0.8} />

        <div style={{ position: "absolute", left: 150, top: 400, opacity: enter }}>
          <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 26, fontWeight: 800, color: LIGHT, letterSpacing: 2 }}>每月免费额度</div>
          <div style={{ marginTop: 8, fontFamily: '"JetBrains Mono",monospace', fontSize: 13, color: SUB, letterSpacing: 3 }}>FREE PLAN · 1000 PAGES</div>
        </div>

        {/* 额度条 */}
        <div style={{ position: "absolute", left: 150, top: 490, width: 580, height: 96, borderRadius: 10, background: "#FFFFFF0A", border: `1.5px solid #FFFFFF24`, overflow: "hidden", opacity: enter }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: `linear-gradient(90deg, ${accent}CC, ${accent}88)` }} />
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} style={{ position: "absolute", left: `${(i / 10) * 100}%`, top: 0, width: 1, height: "100%", background: "#FFFFFF22", opacity: i === 0 ? 0 : 1 }} />
          ))}
          <div style={{ position: "absolute", left: 18, top: 16, fontFamily: '"JetBrains Mono",monospace', fontSize: 34, fontWeight: 700, color: fill > 0.35 ? "#1B1B22" : LIGHT, fontVariantNumeric: "tabular-nums", letterSpacing: -1 }}>
            {pages}
            <span style={{ fontSize: 15, marginLeft: 8, letterSpacing: 2, opacity: 0.75 }}>页 / 月</span>
          </div>
          <div style={{ position: "absolute", right: 16, bottom: 14, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 13, color: fill > 0.8 ? "#1B1B2288" : SUB, letterSpacing: 1 }}>额度用完</div>
        </div>

        {/* 投币口 */}
        <div style={{ position: "absolute", left: 780, top: 470, width: 150, height: 190, opacity: enter }}>
          <div style={{ position: "absolute", left: 10, top: 24, width: 118, height: 132, borderRadius: 10, background: "#FFFFFF0C", border: `2px solid #FFFFFF26` }} />
          <div style={{ position: "absolute", left: 34, top: 58, width: 70, height: 8, borderRadius: 4, background: "#0B0E14", border: `1px solid #FFFFFF33` }} />
          <div style={{ position: "absolute", left: 20, top: 150, fontFamily: '"JetBrains Mono",monospace', fontSize: 12, color: SUB, letterSpacing: 2 }}>PAY AS YOU GO</div>
          <div
            style={{
              position: "absolute",
              left: 46,
              top: 92 - coin * 36,
              width: 46,
              height: 46,
              borderRadius: 50,
              background: accent,
              border: `3px solid #F3EEE4`,
              color: "#1B1B22",
              fontFamily: '"JetBrains Mono",monospace',
              fontSize: 14,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: coin,
              transform: `rotate(${coin * 180}deg) scale(${0.8 + coin * 0.2})`,
              boxShadow: `0 10px 26px ${accent}44`,
            }}
          >
            16
          </div>
        </div>

        {/* 小票 */}
        <div
          style={{
            position: "absolute",
            left: 760,
            top: 700,
            width: 190,
            height: 168,
            background: "#F7F2E8",
            borderRadius: 4,
            boxShadow: "0 18px 38px #00000055",
            opacity: receipt,
            transform: `translateY(${(1 - receipt) * 30}px) rotate(-2deg)`,
            padding: "16px 16px",
            boxSizing: "border-box",
          }}
        >
          <div style={{ fontFamily: '"JetBrains Mono",monospace', fontSize: 11, color: "#8A8578", letterSpacing: 2 }}>RECEIPT</div>
          <div style={{ marginTop: 12, fontFamily: '"JetBrains Mono",monospace', fontSize: 26, fontWeight: 800, color: INK }}>$16<span style={{ fontSize: 12, marginLeft: 4, color: "#8A8578" }}>/mo</span></div>
          <div style={{ marginTop: 10, height: 1, background: `${INK}22` }} />
          <div style={{ marginTop: 10, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 14, color: "#4A4A52", lineHeight: 1.5 }}>约等于一顿火锅<br />还得自己养服务</div>
        </div>

        {/* 自建成本 */}
        <div style={{ position: "absolute", left: 150, top: 700, opacity: upkeep }}>
          <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 17, color: SUB, letterSpacing: 2, marginBottom: 14 }}>想自己搭？</div>
          <div style={{ display: "flex", gap: 10 }}>
            <Chip text="浏览器" x={0} y={32} size={14} color={LIGHT} bg="#FFFFFF10" border="#FFFFFF22" t={1} />
            <Chip text="数据库" x={100} y={32} size={14} color={LIGHT} bg="#FFFFFF10" border="#FFFFFF22" t={1} />
            <Chip text="运维" x={200} y={32} size={14} color="#1B1B22" bg={accent} t={1} />
          </div>
          <div style={{ position: "absolute", left: 0, top: 92, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 15, color: SUB, letterSpacing: 1, opacity: 0.8, whiteSpace: "nowrap" }}>开源不等于零成本</div>
        </div>

        <div style={{ position: "absolute", left: 150, top: 930, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 17, color: SUB, letterSpacing: 1, opacity: clamp01(receipt) }}>
          免费额度适合试水，长期跑批要算账
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene07;
