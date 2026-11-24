// Scene03 · 第一步：开真浏览器，把 JS 跑完，空壳才长成页面
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Browser,
  Check,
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

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const enter = eo(seg(p, 0, 0.1));
  const run = eo(seg(p, 0.06, 0.62));
  const skeleton = 1 - eo(seg(p, 0.2, 0.38));
  const content = eo(seg(p, 0.25, 0.58));
  const done = eo(seg(p, 0.72, 0.86));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Label text="STEP 01 · RENDER" x={140} y={286} color={INK_SOFT} opacity={enter} />
        <Label text="A REAL BROWSER, NOT A FETCH" x={940} y={286} align="right" color={FAINT} opacity={enter} />
        <Rule x={140} y={318} w={270} color={accent} progress={enter} opacity={0.7} />

        {/* 左侧源码 */}
        <div
          style={{
            position: "absolute",
            left: 130,
            top: 388,
            width: 322,
            height: 548,
            borderRadius: 12,
            background: "#1E232B",
            border: `1.5px solid ${INK}33`,
            boxShadow: `0 22px 48px ${INK}26`,
            opacity: enter,
            transform: `translateY(${(1 - enter) * 16}px)`,
            overflow: "hidden",
          }}
        >
          <div style={{ height: 44, borderBottom: "1px solid #FFFFFF14", display: "flex", alignItems: "center", padding: "0 16px", justifyContent: "space-between" }}>
            <div style={{ fontFamily: '"JetBrains Mono",monospace', fontSize: 12, letterSpacing: 2, color: "#FFFFFF99" }}>VIEW-SOURCE</div>
            <div style={{ fontFamily: '"JetBrains Mono",monospace', fontSize: 11, color: "#FFFFFF55" }}>html</div>
          </div>
          <div style={{ padding: "26px 20px", fontFamily: '"JetBrains Mono",monospace', fontSize: 15, lineHeight: 1.9, color: "#FFFFFFB8", letterSpacing: 0.4 }}>
            <div style={{ color: "#FFFFFF66" }}>&lt;!doctype html&gt;</div>
            <div style={{ color: "#FFFFFF66" }}>&lt;html&gt;</div>
            <div>&lt;body&gt;</div>
            <div style={{ paddingLeft: 16, color: accent }}>&lt;div id="app"&gt;</div>
            <div style={{ paddingLeft: 32, color: "#FFFFFF44" }}>&lt;/div&gt;</div>
            <div style={{ color: "#FFFFFF66" }}>&lt;/body&gt;</div>
          </div>
          <div style={{ position: "absolute", left: 20, bottom: 26, right: 20 }}>
            <div style={{ height: 1, background: "#FFFFFF18", marginBottom: 18 }} />
            <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 16, color: "#FFFFFF88", letterSpacing: 1 }}>
              不跑 JS，这里永远是空的
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              left: 20,
              top: 178,
              width: 176,
              height: 30,
              border: `1.5px dashed ${accent}CC`,
              opacity: 0.75 * clamp01(1 - content * 0.4),
            }}
          />
        </div>

        {/* JS 徽章 */}
        <div style={{ position: "absolute", left: 470, top: 606, width: 64, height: 64, opacity: enter }}>
          <svg width={64} height={64} style={{ position: "absolute", inset: 0, transform: `rotate(${p * 540}deg)` }}>
            <circle cx={32} cy={32} r={27} fill="none" stroke={`${INK}18`} strokeWidth={3} strokeDasharray="5 7" />
            <circle
              cx={32}
              cy={32}
              r={27}
              fill="none"
              stroke={accent}
              strokeWidth={3.5}
              strokeDasharray={170}
              strokeDashoffset={170 * (1 - run)}
              strokeLinecap="round"
              transform="rotate(-90 32 32)"
            />
          </svg>
          <div
            style={{
              position: "absolute",
              left: 12,
              top: 12,
              width: 40,
              height: 40,
              borderRadius: 9,
              background: accent,
              color: "#FFFDF8",
              fontFamily: '"JetBrains Mono",monospace',
              fontSize: 15,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: `0 8px 18px ${accent}44`,
            }}
          >
            JS
          </div>
        </div>

        {/* 右侧浏览器 */}
        <Browser x={540} y={380} w={404} h={604} url="app.example.com" t={enter} accent={accent}>
          {/* 骨架 */}
          <div style={{ position: "absolute", inset: 0, opacity: skeleton }}>
            <div style={{ position: "absolute", left: 18, top: 20, width: 140, height: 14, borderRadius: 4, background: `${INK}18`, border: `1px dashed ${INK}30` }} />
            <div style={{ position: "absolute", left: 18, top: 48, width: 368, height: 118, borderRadius: 6, background: `${INK}0C`, border: `1px dashed ${INK}30` }} />
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} style={{ position: "absolute", left: 18, top: 188 + i * 26, width: [368, 330, 356, 300, 368, 340, 260][i], height: 9, borderRadius: 4, background: `${INK}10`, border: `1px dashed ${INK}22` }} />
            ))}
          </div>

          {/* 渲染后内容 */}
          <div style={{ position: "absolute", inset: 0, opacity: content }}>
            <div style={{ position: "absolute", left: 18, top: 18, width: 160, height: 20, borderRadius: 3, background: accent }} />
            <div style={{ position: "absolute", left: 18, top: 50, width: 368, height: 120, borderRadius: 6, background: `linear-gradient(135deg, ${accent}22, ${INK}0A)`, border: `1px solid ${INK}12` }}>
              <div style={{ position: "absolute", left: 16, top: 18, width: 200, height: 12, borderRadius: 3, background: `${INK}55` }} />
              <div style={{ position: "absolute", left: 16, top: 42, width: 300, height: 8, borderRadius: 3, background: `${INK}26` }} />
              <div style={{ position: "absolute", left: 16, top: 60, width: 260, height: 8, borderRadius: 3, background: `${INK}1C` }} />
            </div>
            {Array.from({ length: 7 }, (_, i) => (
              <TextLine key={i} x={18} y={188 + i * 26} w={[368, 330, 356, 300, 368, 340, 260][i]} h={9} color={INK} opacity={i % 2 ? 0.18 : 0.28} t={eo(seg(p, 0.42 + i * 0.025, 0.62 + i * 0.025))} />
            ))}
            <div style={{ position: "absolute", left: 18, top: 372, width: 368, height: 74, borderRadius: 6, background: `${BLUE}0A`, border: `1px solid ${BLUE}22` }} />
          </div>

          <Check x={386} y={536} size={20} t={done} />
        </Browser>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene03;
