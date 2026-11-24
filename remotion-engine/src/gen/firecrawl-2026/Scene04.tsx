// Scene04 · 第二步：像洗菜一样，把导航/广告/脚本冲掉，只留正文转 Markdown
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  Arrow,
  BLUE,
  Check,
  Chip,
  FAINT,
  GREEN,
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

const NOISE = [
  { t: "导航", x: 506, d: 0 },
  { t: "广告", x: 582, d: 0.06 },
  { t: "脚本", x: 530, d: 0.12 },
  { t: "弹窗", x: 596, d: 0.18 },
];

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const enter = eo(seg(p, 0, 0.1));
  const shake = Math.sin(p * 40) * 1.8 * (1 - eo(seg(p, 0.2, 0.4)));
  const drop = eo(seg(p, 0.16, 0.68));
  const clean = eo(seg(p, 0.32, 0.7));
  const mark = eo(seg(p, 0.68, 0.88));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Label text="STEP 02 · CLEAN" x={140} y={286} color={INK_SOFT} opacity={enter} />
        <Label text="WASH IT BEFORE YOU FEED IT" x={940} y={286} align="right" color={FAINT} opacity={enter} />
        <Rule x={140} y={318} w={290} color={accent} progress={enter} opacity={0.7} />

        {/* 脏网页 */}
        <div
          style={{
            position: "absolute",
            left: 118,
            top: 388,
            width: 300,
            height: 512,
            borderRadius: 10,
            background: "#FFFDF8",
            border: `1.5px solid ${INK}33`,
            boxShadow: `0 20px 44px ${INK}1A`,
            transform: `rotate(-2.4deg) translateX(${shake}px)`,
            opacity: enter,
            overflow: "hidden",
          }}
        >
          <div style={{ height: 34, background: `${INK}0A`, borderBottom: `1px solid ${INK}14`, display: "flex", alignItems: "center", padding: "0 12px", gap: 6 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 7, height: 7, borderRadius: 50, background: i === 0 ? accent : `${INK}22` }} />
            ))}
            <div style={{ marginLeft: 8, fontFamily: '"JetBrains Mono",monospace', fontSize: 10, color: FAINT }}>dirty.html</div>
          </div>
          <div style={{ position: "absolute", left: 14, top: 48, display: "flex", gap: 8 }}>
            {["首页", "产品", "文档"].map((t) => (
              <div key={t} style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 11, color: FAINT }}>{t}</div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 14, top: 74, width: 272, height: 62, background: `repeating-linear-gradient(135deg, ${accent}1C 0 10px, ${accent}06 10px 20px)`, border: `1px solid ${INK}14` }} />
          {Array.from({ length: 9 }, (_, i) => (
            <TextLine key={i} x={14} y={156 + i * 24} w={[272, 240, 262, 220, 272, 250, 200, 264, 236][i]} h={7} color={INK} opacity={0.16} />
          ))}
          <div style={{ position: "absolute", left: 14, top: 388, width: 272, height: 82, borderRadius: 5, border: `1.5px solid ${accent}AA`, background: "#FFFFFF" }}>
            <div style={{ position: "absolute", left: 10, top: 8, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 12, fontWeight: 800, color: accent, letterSpacing: 2 }}>正文</div>
            <TextLine x={10} y={34} w={220} h={7} color={INK} opacity={0.48} />
            <TextLine x={10} y={52} w={244} h={6} color={INK} opacity={0.28} />
          </div>
        </div>

        {/* 沥水篮 / 筛子 */}
        <svg width={220} height={300} style={{ position: "absolute", left: 444, top: 402, opacity: enter }}>
          <defs>
            <pattern id="mesh" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
              <path d="M 0 0 L 0 12" stroke={INK} strokeOpacity={0.22} strokeWidth={1} />
              <path d="M 0 0 L 12 0" stroke={INK} strokeOpacity={0.18} strokeWidth={1} />
            </pattern>
            <clipPath id="sieveWater">
              <path d="M 22 18 L 198 18 L 166 214 L 54 214 Z" />
            </clipPath>
          </defs>
          <path d="M 22 18 L 198 18 L 166 214 L 54 214 Z" fill="url(#mesh)" stroke={INK} strokeOpacity={0.55} strokeWidth={3} strokeLinejoin="round" />
          <g clipPath="url(#sieveWater)">
            <rect x={20} y={120 - drop * 40} width={180} height={110} fill={BLUE} opacity={0.16 * clamp01(drop * 1.4)} />
            <ellipse cx={110} cy={120 - drop * 40} rx={88} ry={6} fill={BLUE} opacity={0.22 * clamp01(drop * 1.4)} />
          </g>
          <path d="M 22 18 L 198 18" stroke={accent} strokeWidth={5} strokeLinecap="round" />
          <rect x={62} y={226} width={96} height={12} rx={6} fill={accent} opacity={0.9} />
          <text x={110} y={262} textAnchor="middle" fontFamily='"Noto Sans SC",sans-serif' fontSize={17} fontWeight={700} fill={INK} opacity={0.55} letterSpacing={3}>
            洗一遍
          </text>
        </svg>

        {/* 水滴 */}
        {[0, 1, 2, 3].map((i) => {
          const t = clamp01(drop * 1.3 - i * 0.12);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 486 + i * 34,
                top: 318 + 300 * t,
                width: 9,
                height: 16,
                borderRadius: "50% 50% 55% 55%",
                background: BLUE,
                opacity: (1 - t * 0.6) * clamp01(drop * 2) * 0.6,
                transform: `rotate(12deg) scaleY(${1 + t * 0.4})`,
              }}
            />
          );
        })}

        {/* 掉进垃圾桶的噪声 */}
        {NOISE.map((n, i) => {
          const t = eo(seg(p, 0.22 + n.d, 0.55 + n.d));
          const y = 470 + 430 * t;
          return (
            <div
              key={n.t}
              style={{
                position: "absolute",
                left: n.x + Math.sin(t * 5 + i) * 18,
                top: y,
                opacity: clamp01(t * 2) * (1 - t * 0.15),
                transform: `rotate(${t * (i % 2 ? 24 : -28)}deg)`,
              }}
            >
              <Chip text={n.t} x={0} y={0} size={14} color={INK_SOFT} bg="#FFFDF8" border={`${INK}33`} t={1} />
            </div>
          );
        })}

        {/* 垃圾桶 */}
        <div style={{ position: "absolute", left: 444, top: 882, width: 240, height: 148, borderRadius: 10, border: `2px solid ${INK}33`, background: `${INK}06`, opacity: enter }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 240, height: 14, background: `${INK}22`, borderRadius: "8px 8px 0 0" }} />
          <div style={{ position: "absolute", left: 12, top: 28, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 15, fontWeight: 700, color: FAINT, letterSpacing: 3 }}>扔掉</div>
        </div>

        {/* Markdown 成品 */}
        <div
          style={{
            position: "absolute",
            left: 736,
            top: 388,
            width: 244,
            height: 540,
            borderRadius: 10,
            background: "#FFFDF8",
            border: `1.5px solid ${GREEN}55`,
            boxShadow: `0 20px 44px ${INK}1A`,
            opacity: enter,
            overflow: "hidden",
          }}
        >
          <div style={{ height: 36, background: `${GREEN}0F`, borderBottom: `1px solid ${GREEN}22`, display: "flex", alignItems: "center", padding: "0 12px", justifyContent: "space-between" }}>
            <div style={{ fontFamily: '"JetBrains Mono",monospace', fontSize: 11, letterSpacing: 1, color: GREEN }}>note.md</div>
            <Check x={214} y={18} size={9} t={mark} />
          </div>
          <div style={{ padding: "18px 16px", fontFamily: '"JetBrains Mono",monospace', fontSize: 16, lineHeight: 1.95, color: INK_SOFT }}>
            <div style={{ color: accent, fontWeight: 700, opacity: clean }}># 标题</div>
            <div style={{ opacity: clean * 0.7 }}>正文第一段，干净的。</div>
            <div style={{ height: 8 }} />
            <div style={{ opacity: clean * 0.55 }}>- 列表项一</div>
            <div style={{ opacity: clean * 0.55 }}>- 列表项二</div>
            <div style={{ height: 8 }} />
            <div style={{ opacity: clean * 0.45, color: BLUE }}>```code```</div>
            <div style={{ height: 8 }} />
            <div style={{ opacity: clean * 0.4 }}>![](image)</div>
          </div>
          <div style={{ position: "absolute", left: 16, right: 16, bottom: 18, height: 1, background: `${INK}18` }} />
          <div style={{ position: "absolute", left: 16, bottom: 26, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 12, color: FAINT, letterSpacing: 1 }}>没有导航 / 广告 / 脚本</div>
        </div>

        <Arrow x1={420} y1={654} x2={444} y2={654} progress={enter} color={accent} width={2.2} />
        <Arrow x1={668} y1={650} x2={728} y2={650} progress={clean} color={GREEN} width={2.4} />
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene04;
