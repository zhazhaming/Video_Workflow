// Scene06 · 代价：每个站都不一样，登录、拦截、改版，规则说废就废
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { Chip, Dot, INK, Label, Paper, Rule, Stage, TextLine, clamp01, eo, seg } from "./ui";

const LIGHT = "#F3EEE4";
const SUB = "#B9B3A7";

const Card: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  children?: React.ReactNode;
  accent: string;
  title: string;
  index: string;
}> = ({ x, y, w, h, t, children, accent, title, index }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: 12,
      background: "#FFFFFF10",
      border: `1.5px solid #FFFFFF30`,
      boxShadow: "0 22px 48px #00000044",
      opacity: clamp01(t * 1.6),
      transform: `translateY(${(1 - eo(t)) * 26}px) rotate(${(Number(index) % 2 ? 1 : -1) * 0.9}deg)`,
      overflow: "hidden",
    }}
  >
    <div style={{ height: 42, borderBottom: "1px solid #FFFFFF14", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px", boxSizing: "border-box" }}>
      <div style={{ display: "flex", gap: 6 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: 7, height: 7, borderRadius: 50, background: i === 0 ? accent : "#FFFFFF2A" }} />
        ))}
      </div>
      <div style={{ fontFamily: '"JetBrains Mono",monospace', fontSize: 11, color: SUB, letterSpacing: 2 }}>{title}</div>
    </div>
    {children}
  </div>
);

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const enter = eo(seg(p, 0, 0.08));
  const c1t = eo(seg(p, 0.04, 0.16));
  const c2t = eo(seg(p, 0.16, 0.28));
  const c3t = eo(seg(p, 0.28, 0.4));
  const lock = eo(seg(p, 0.36, 0.48));
  const block = eo(seg(p, 0.46, 0.58));
  const reflow = eo(seg(p, 0.6, 0.74));
  const tear = eo(seg(p, 0.74, 0.9));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} dots={false} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(#FFFFFF14 1px, transparent 1.2px)`, backgroundSize: "30px 30px", opacity: 0.7 }} />
      <Stage>
        <Label text="WHY IT'S HARD" x={140} y={286} color={SUB} opacity={enter} spacing={5} />
        <Label text="EVERY SITE IS DIFFERENT" x={940} y={286} align="right" color={SUB} opacity={enter} spacing={4} />
        <Rule x={140} y={318} w={280} color={accent} progress={enter} opacity={0.8} />

        {/* 登录墙 */}
        <Card x={130} y={386} w={252} h={412} t={c1t} accent={accent} title="SITE A" index="0">
          <div style={{ position: "absolute", left: 0, right: 0, top: 66, textAlign: "center", fontFamily: '"Noto Sans SC",sans-serif', fontSize: 17, color: LIGHT, opacity: 0.82, letterSpacing: 3 }}>登录后可见</div>
          <div style={{ position: "absolute", left: 28, right: 28, top: 100, height: 38, borderRadius: 6, border: `1px solid #FFFFFF2A`, background: "#FFFFFF08" }} />
          <div style={{ position: "absolute", left: 28, right: 28, top: 150, height: 38, borderRadius: 6, border: `1px solid #FFFFFF2A`, background: "#FFFFFF08" }} />
          <div style={{ position: "absolute", left: 28, right: 28, top: 202, height: 40, borderRadius: 6, background: accent, opacity: 0.9 }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 204, textAlign: "center", fontFamily: '"Noto Sans SC",sans-serif', fontSize: 15, fontWeight: 800, color: "#1B1B22", letterSpacing: 4 }}>登录</div>
          {/* 锁 */}
          <div style={{ position: "absolute", left: 96, top: 132, width: 60, height: 76, opacity: lock, transform: `translateY(${(1 - lock) * -30}px) scale(${0.8 + 0.2 * lock})` }}>
            <div style={{ position: "absolute", left: 10, top: 0, width: 28, height: 30, borderRadius: "14px 14px 0 0", border: `4px solid ${accent}`, borderBottom: "none" }} />
            <div style={{ position: "absolute", left: 0, top: 26, width: 48, height: 40, borderRadius: 6, background: accent }} />
            <div style={{ position: "absolute", left: 21, top: 40, width: 6, height: 13, borderRadius: 3, background: "#1B1B22" }} />
          </div>
        </Card>

        {/* 403 拦截 */}
        <Card x={404} y={426} w={244} h={376} t={c2t} accent={accent} title="SITE B" index="1">
          <div style={{ position: "absolute", left: 0, right: 0, top: 54, textAlign: "center", fontFamily: '"JetBrains Mono",monospace', fontSize: 86, fontWeight: 800, color: LIGHT, opacity: 0.9 * block, letterSpacing: -4 }}>403</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 158, textAlign: "center", fontFamily: '"Noto Sans SC",sans-serif', fontSize: 16, color: LIGHT, letterSpacing: 3, opacity: 0.8 * block }}>请求被拒绝</div>
          <div style={{ position: "absolute", left: 22, right: 22, top: 198, height: 96, borderRadius: 8, border: `1.5px dashed #FFFFFF33`, opacity: block }}>
            <div style={{ position: "absolute", left: 16, top: 18, fontFamily: '"JetBrains Mono",monospace', fontSize: 12, color: accent, letterSpacing: 1 }}>rate limit / bot check</div>
            <div style={{ position: "absolute", left: 16, top: 42, right: 16, height: 7, borderRadius: 4, background: "#FFFFFF1A" }} />
            <div style={{ position: "absolute", left: 16, top: 58, right: 48, height: 7, borderRadius: 4, background: "#FFFFFF12" }} />
          </div>
          <div style={{ position: "absolute", left: 88, top: 306, opacity: block }}>
            <Chip text="拦住" x={0} y={0} size={14} color="#1B1B22" bg={accent} t={1} />
          </div>
        </Card>

        {/* 改版 */}
        <Card x={664} y={376} w={272} h={442} t={c3t} accent={accent} title="SITE C" index="2">
          <div style={{ position: "absolute", left: 16, top: 58, width: 240, height: 58, borderRadius: 5, background: "#FFFFFF0C", border: `1px solid #FFFFFF1C`, transform: `translateY(${reflow * -16}px)` }} />
          <div style={{ position: "absolute", left: 16, top: 128, width: 240 * (1 - reflow * 0.28), height: 9, borderRadius: 4, background: "#FFFFFF22" }} />
          <div style={{ position: "absolute", left: 16, top: 148, width: 200 * (1 - reflow * 0.18), height: 9, borderRadius: 4, background: "#FFFFFF16" }} />
          <div style={{ position: "absolute", left: 16, top: 178, width: 108, height: 74, borderRadius: 5, background: "#FFFFFF0C", border: `1px solid #FFFFFF18`, transform: `translateX(${reflow * 26}px)` }} />
          <div style={{ position: "absolute", left: 132, top: 178, width: 108, height: 74, borderRadius: 5, background: "#FFFFFF0C", border: `1px solid #FFFFFF18`, transform: `translateX(${reflow * -18}px)` }} />
          <div style={{ position: "absolute", left: 16, top: 268, width: 240, height: 66, borderRadius: 5, background: `${accent}33`, border: `1.5px solid ${accent}88`, opacity: 0.4 + reflow * 0.6 }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", fontFamily: '"Noto Sans SC",sans-serif', fontSize: 14, color: accent, letterSpacing: 3, opacity: reflow }}>版式变了</div>

          {/* 规则纸撕裂 */}
          <div style={{ position: "absolute", left: 40, top: 116, width: 192, height: 118, opacity: tear, transform: `rotate(${-6 + tear * 2}deg)` }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: 96, height: 118, background: LIGHT, clipPath: "polygon(0 0, 100% 0, 92% 32%, 100% 55%, 88% 74%, 96% 100%, 0 100%)", transform: `translateX(${-tear * 22}px) rotate(${-tear * 6}deg)` }}>
              <div style={{ position: "absolute", left: 14, top: 16, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 13, fontWeight: 800, color: INK, letterSpacing: 2 }}>爬取规则</div>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ position: "absolute", left: 14, top: 46 + i * 18, width: 58, height: 5, background: `${INK}33` }} />
              ))}
            </div>
            <div style={{ position: "absolute", left: 96, top: 0, width: 96, height: 118, background: LIGHT, clipPath: "polygon(0 0, 100% 0, 100% 100%, 4% 100%, 12% 74%, 0 55%, 10% 32%)", transform: `translateX(${tear * 26}px) rotate(${tear * 9}deg)` }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ position: "absolute", left: 18, top: 22 + i * 22, width: 58, height: 5, background: `${INK}22` }} />
              ))}
            </div>
          </div>
          <div style={{ position: "absolute", left: 196, top: 228, transform: `rotate(-12deg) scale(${0.8 + tear * 0.2})`, opacity: tear }}>
            <div style={{ border: `3px solid ${accent}`, color: accent, fontFamily: '"Noto Serif SC",serif', fontSize: 22, fontWeight: 800, padding: "4px 10px", letterSpacing: 3 }}>全废</div>
          </div>
        </Card>

        <div style={{ position: "absolute", left: 140, top: 976, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 18, color: SUB, letterSpacing: 1, opacity: tear }}>
          一改版，昨天写的规则今天就不认路
        </div>

        <Dot x={330} y={340} r={3} color={accent} opacity={0.6 * enter} />
        <Dot x={760} y={340} r={3} color={accent} opacity={0.6 * enter} />
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene06;
