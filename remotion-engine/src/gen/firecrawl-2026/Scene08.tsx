// Scene08 · 落点：脏活交给爬虫，你只读那一页
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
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

const Scene08: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const enter = eo(seg(p, 0, 0.09));
  const pile = eo(seg(p, 0.04, 0.2));
  const bug = eo(seg(p, 0.14, 0.66));
  const clean = eo(seg(p, 0.08, 0.45));
  const mark = eo(seg(p, 0.6, 0.85));
  const end = eo(seg(p, 0.84, 0.93));

  const bx = 206 + 460 * bug;
  const by = 856 + Math.sin(bug * Math.PI * 4) * 7;
  const carried = bug > 0.45;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Label text="SO WHAT" x={140} y={286} color={INK_SOFT} opacity={enter} />
        <Label text="CLEAN FIRST, THEN FEED" x={940} y={286} align="right" color={FAINT} opacity={enter} />
        <Rule x={140} y={318} w={220} color={accent} progress={enter} opacity={0.7} />

        {/* 左侧脏网页堆 */}
        <div style={{ position: "absolute", left: 130, top: 420, width: 230, height: 400, opacity: pile }}>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 8 + i * 7,
                top: 26 + i * 18,
                width: 200,
                height: 300,
                borderRadius: 6,
                background: "#FFFDF8",
                border: `1.4px solid ${INK}22`,
                boxShadow: `0 14px 28px ${INK}14`,
                transform: `rotate(${(i - 1.5) * 3.4}deg)`,
              }}
            >
              <div style={{ position: "absolute", left: 12, top: 12, width: 176, height: 26, background: `${INK}0C` }} />
              <div style={{ position: "absolute", left: 12, top: 50, width: 176, height: 46, background: `repeating-linear-gradient(135deg, ${accent}14 0 10px, ${accent}04 10px 20px)` }} />
              {Array.from({ length: 8 }, (_, k) => (
                <TextLine key={k} x={12} y={112 + k * 18} w={[176, 150, 170, 138, 176, 160, 120, 170][k]} h={6} color={INK} opacity={0.14} />
              ))}
              <div style={{ position: "absolute", left: 12, bottom: 18, width: 176, height: 30, border: `1px dashed ${accent}77` }} />
            </div>
          ))}
          <Chip text="整页 + 噪声" x={40} y={368} size={13} color={INK_SOFT} bg="#FFFDF8" border={`${INK}22`} t={pile} />
        </div>

        {/* 中间清洗篮 */}
        <svg width={210} height={250} style={{ position: "absolute", left: 404, top: 486, opacity: enter }}>
          <path d="M 20 16 L 190 16 L 158 196 L 52 196 Z" fill={`${INK}06`} stroke={`${INK}55`} strokeWidth={2.5} strokeLinejoin="round" />
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1={24 + i * 4} y1={20 + i * 32} x2={186 - i * 4} y2={20 + i * 32} stroke={`${INK}22`} strokeWidth={1} />
          ))}
          <rect x={58} y={208} width={94} height={11} rx={5.5} fill={accent} />
          <text x={105} y={242} textAnchor="middle" fontFamily='"Noto Sans SC",sans-serif' fontSize={15} fontWeight={700} fill={INK} opacity={0.5} letterSpacing={3}>
            洗一遍
          </text>
        </svg>

        {/* 右侧干净页 */}
        <div
          style={{
            position: "absolute",
            left: 700,
            top: 396,
            width: 246,
            height: 480,
            borderRadius: 8,
            background: "#FFFDF8",
            border: `1.5px solid ${GREEN}66`,
            boxShadow: `0 22px 48px ${INK}1C`,
            opacity: enter,
            overflow: "hidden",
          }}
        >
          <div style={{ height: 38, background: `${GREEN}10`, borderBottom: `1px solid ${GREEN}22`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px", boxSizing: "border-box" }}>
            <div style={{ fontFamily: '"JetBrains Mono",monospace', fontSize: 11, color: GREEN, letterSpacing: 1 }}>one-page.md</div>
            <Check x={220} y={19} size={9} t={mark} />
          </div>
          <div style={{ position: "absolute", left: 18, top: 60, right: 18 }}>
            <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 22, fontWeight: 800, color: INK, opacity: clean }}>你要读的那一页</div>
            <div style={{ marginTop: 18, height: 9, width: `${100 * clean}%`, borderRadius: 4, background: `${INK}44` }} />
            <div style={{ marginTop: 12, height: 8, width: `${92 * clean}%`, borderRadius: 4, background: `${INK}24` }} />
            <div style={{ marginTop: 10, height: 8, width: `${70 * clean}%`, borderRadius: 4, background: `${INK}1C` }} />
          </div>
          <div style={{ position: "absolute", left: 18, top: 196, right: 18, height: 70, borderRadius: 5, background: `${accent}0C`, border: `1px solid ${accent}33`, opacity: clean }}>
            <div style={{ position: "absolute", left: 10, top: 12, width: 120, height: 7, borderRadius: 3, background: `${INK}33` }} />
            <div style={{ position: "absolute", left: 10, top: 30, width: 180, height: 6, borderRadius: 3, background: `${INK}22` }} />
            <div style={{ position: "absolute", left: 10, top: 46, width: 150, height: 6, borderRadius: 3, background: `${INK}18` }} />
          </div>
          {/* 朱红划线 */}
          <div style={{ position: "absolute", left: 18, top: 128, width: 140 * mark, height: 3, background: accent, borderRadius: 2, transform: "rotate(-0.6deg)" }} />
          <div style={{ position: "absolute", left: 18, top: 286, right: 18, fontFamily: '"JetBrains Mono",monospace', fontSize: 14, color: INK_SOFT, lineHeight: 1.9, opacity: clean * 0.7 }}>
            <div>- 要点一</div>
            <div>- 要点二</div>
          </div>
          <div style={{ position: "absolute", left: 18, top: 348, right: 18, height: 76, borderRadius: 4, background: `${INK}06`, border: `1px solid ${INK}12`, opacity: clean * 0.8 }}>
            <div style={{ position: "absolute", left: 10, top: 12, width: 130, height: 6, borderRadius: 3, background: `${INK}22` }} />
            <div style={{ position: "absolute", left: 10, top: 28, width: 168, height: 6, borderRadius: 3, background: `${INK}16` }} />
            <div style={{ position: "absolute", left: 10, top: 44, width: 110, height: 6, borderRadius: 3, background: `${INK}12` }} />
          </div>
          <div style={{ position: "absolute", left: 18, bottom: 12, fontFamily: '"JetBrains Mono",monospace', fontSize: 10, color: FAINT, letterSpacing: 1, opacity: clean * 0.7 }}>source: example.com</div>
          <div style={{ position: "absolute", left: 18, bottom: 34, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 13, color: FAINT, letterSpacing: 2, opacity: mark }}>只留这一页</div>
        </div>

        {/* 爬虫小人 */}
        <div style={{ position: "absolute", left: bx, top: by, opacity: 1 - mark * 0.15 }}>
          <svg width={52} height={48} style={{ position: "absolute", left: -26, top: -24 }}>
            <ellipse cx={26} cy={30} rx={15} ry={10} fill={carried ? GREEN : accent} opacity={0.92} />
            <circle cx={26} cy={18} r={7} fill={carried ? GREEN : accent} opacity={0.92} />
            {[
              [14, 24, 6, 12],
              [38, 24, 46, 12],
              [12, 32, 2, 36],
              [40, 32, 50, 36],
              [14, 38, 6, 46],
              [38, 38, 46, 46],
            ].map(([x1, y1, x2, y2], i) => (
              <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={carried ? GREEN : accent} strokeWidth={2} strokeLinecap="round" opacity={0.8} />
            ))}
            <line x1={21} y1={12} x2={17} y2={4} stroke={carried ? GREEN : accent} strokeWidth={2} strokeLinecap="round" />
            <line x1={31} y1={12} x2={35} y2={4} stroke={carried ? GREEN : accent} strokeWidth={2} strokeLinecap="round" />
            <circle cx={20} cy={17} r={1.8} fill="#FFFDF8" />
            <circle cx={32} cy={17} r={1.8} fill="#FFFDF8" />
          </svg>
          {/* 手里那张纸 */}
          <div
            style={{
              position: "absolute",
              left: -12,
              top: -44,
              width: 24,
              height: 30,
              borderRadius: 2,
              background: carried ? "#FFFDF8" : "#FFFDF8",
              border: `1.2px solid ${carried ? GREEN : accent}`,
              transform: `rotate(${Math.sin(bug * 18) * 8}deg)`,
              boxShadow: `0 4px 10px ${INK}22`,
            }}
          >
            <div style={{ position: "absolute", left: 4, top: 6, width: 16, height: 2, background: carried ? `${GREEN}88` : `${accent}88` }} />
            <div style={{ position: "absolute", left: 4, top: 12, width: 12, height: 2, background: `${INK}33` }} />
            <div style={{ position: "absolute", left: 4, top: 18, width: 15, height: 2, background: `${INK}22` }} />
          </div>
        </div>

        <div style={{ position: "absolute", left: 140, top: 930, display: "flex", gap: 10, opacity: mark }}>
          <Chip text="脏活：爬虫" x={0} y={0} size={13} color={INK_SOFT} bg={`${INK}08`} t={1} />
          <Chip text="判断：留给你" x={112} y={0} size={13} color="#FFFDF8" bg={accent} t={1} />
        </div>

        {/* 结尾屏：发散提问（不配音） */}
        <div style={{ position: "absolute", left: 140, right: 140, top: 1004, opacity: end, transform: `translateY(${(1 - end) * 18}px)` }}>
          <div style={{ background: "#FFFDF8", border: `1.5px solid ${INK}22`, borderLeft: `8px solid ${accent}`, borderRadius: 16, padding: "22px 26px", boxShadow: `0 18px 40px ${INK}1C` }}>
            <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 28, fontWeight: 800, color: INK, letterSpacing: 1 }}>你会先拿它，洗哪个网站？</div>
            <div style={{ marginTop: 8, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 18, color: INK_SOFT, letterSpacing: 1 }}>产品文档，还是竞品资料？</div>
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene08;
