// Scene01 · 20 万星的爬虫：一页网页，正文被噪声压在最底下
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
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

const NAV = ["首页", "产品", "文档", "价格", "博客"];
const TAGS = ["</div>", "class=", "<script>", "style=", "<a href>", "</span>"];

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const enter = 1;
  const nav = 1;
  const ad = 1;
  const body = 1;
  const junk = eo(seg(p, 0.32, 0.62));
  const tags = eo(seg(p, 0.38, 0.72));
  const scan = eo(seg(p, 0.06, 0.32));
  const pulse = 1 + Math.sin(p * 26) * 0.012;

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Label text="FIRECRAWL · WEB DATA" x={140} y={286} color={INK_SOFT} opacity={enter} />
        <Label text="ONE PAGE / A LOT OF NOISE" x={940} y={286} align="right" color={FAINT} opacity={enter} />
        <Rule x={140} y={318} w={240} color={accent} progress={enter} opacity={0.7} />

        <Browser x={130} y={360} w={820} h={820} url="example.com/article/42" t={enter} accent={accent}>
          {/* 导航 */}
          <div style={{ position: "absolute", left: 22, top: 18, display: "flex", gap: 18, opacity: nav }}>
            {NAV.map((t, i) => (
              <div key={t} style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 17, color: i === 0 ? INK : FAINT, fontWeight: i === 0 ? 700 : 500, letterSpacing: 1 }}>
                {t}
              </div>
            ))}
            <div style={{ position: "absolute", left: 0, top: 27, width: 34, height: 2, background: accent, opacity: 0.7 }} />
          </div>
          <Chip text="登录" x={706} y={12} size={14} color={INK_SOFT} bg={`${INK}08`} t={nav} />

          {/* 横幅广告 */}
          <div
            style={{
              position: "absolute",
              left: 22,
              top: 62,
              width: 776,
              height: 112,
              borderRadius: 6,
              overflow: "hidden",
              border: `1px solid ${INK}18`,
              background: `repeating-linear-gradient(135deg, ${accent}16 0 16px, ${accent}06 16px 32px)`,
              opacity: ad,
              transform: `translateY(${(1 - ad) * -12}px)`,
            }}
          >
            <div style={{ position: "absolute", right: 16, top: 12, fontFamily: '"JetBrains Mono",monospace', fontSize: 13, letterSpacing: 3, color: `${accent}CC` }}>AD</div>
            <div style={{ position: "absolute", left: 22, top: 26, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 30, fontWeight: 800, color: `${INK}66`, letterSpacing: 2 }}>限时优惠 · 立即领取</div>
            <div style={{ position: "absolute", left: 22, top: 70, width: 300, height: 8, borderRadius: 4, background: `${INK}22` }} />
          </div>

          {/* 三栏正文骨架 */}
          {[0, 1, 2].map((col) => (
            <div key={col} style={{ position: "absolute", left: 22 + col * 260, top: 198, width: 236, opacity: 0.9 }}>
              <TextLine x={0} y={0} w={col === 0 ? 150 : 110} h={12} color={INK} opacity={0.42} t={1} />
              {Array.from({ length: 7 }, (_, i) => (
                <TextLine
                  key={i}
                  x={0}
                  y={30 + i * 18}
                  w={[236, 218, 228, 190, 236, 205, 170][(i + col) % 7]}
                  h={8}
                  color={INK}
                  opacity={0.16}
                  t={1}
                />
              ))}
            </div>
          ))}

          {/* 弹窗 */}
          <div
            style={{
              position: "absolute",
              left: 470,
              top: 318,
              width: 306,
              height: 148,
              borderRadius: 10,
              background: "#FFFDF8",
              border: `1.5px solid ${BLUE}44`,
              boxShadow: `0 18px 36px ${INK}22`,
              opacity: ad * 0.96,
              transform: `translateY(${(1 - junk) * 40}px)`,
            }}
          >
            <div style={{ position: "absolute", right: 12, top: 8, fontFamily: '"JetBrains Mono",monospace', fontSize: 16, color: FAINT }}>×</div>
            <div style={{ position: "absolute", left: 20, top: 24, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 21, fontWeight: 800, color: INK }}>订阅我们的周报</div>
            <div style={{ position: "absolute", left: 20, top: 60, width: 190, height: 9, borderRadius: 4, background: `${INK}18` }} />
            <div style={{ position: "absolute", left: 20, top: 82, width: 120, height: 9, borderRadius: 4, background: `${INK}12` }} />
            <div style={{ position: "absolute", left: 20, top: 108, width: 98, height: 26, borderRadius: 5, background: accent, opacity: 0.85 }} />
          </div>

          {/* 被压住的正文 */}
          <div
            style={{
              position: "absolute",
              left: 22,
              top: 475,
              width: 776,
              height: 104,
              borderRadius: 8,
              background: "#FFFFFFB8",
              border: `1.6px solid ${accent}88`,
              opacity: body,
              transform: `scale(${pulse})`,
              transformOrigin: "50% 50%",
            }}
          >
            <div style={{ position: "absolute", left: 18, top: 14, fontFamily: '"Noto Sans SC",sans-serif', fontSize: 16, fontWeight: 700, color: accent, letterSpacing: 3 }}>正文</div>
            <TextLine x={18} y={48} w={520} h={11} color={INK} opacity={0.6} />
            <TextLine x={18} y={72} w={660} h={9} color={INK} opacity={0.32} />
            <TextLine x={18} y={88} w={610} h={9} color={INK} opacity={0.28} />
          </div>

          {/* 机器看到的标签，越堆越多 */}
          {TAGS.map((t, i) => {
            const arr = eo(seg(p, 0.38 + i * 0.035, 0.6 + i * 0.035));
            return (
              <div
                key={t}
                style={{
                  position: "absolute",
                  left: 40 + (i % 3) * 250 + (i > 2 ? 60 : 0),
                  top: 392 + Math.floor(i / 3) * 150 + (i % 2) * 22,
                  fontFamily: '"JetBrains Mono",monospace',
                  fontSize: 19,
                  color: `${BLUE}`,
                  background: "#F4EFE6DD",
                  border: `1px solid ${BLUE}33`,
                  borderRadius: 4,
                  padding: "5px 10px",
                  opacity: arr * tags,
                  transform: `translateY(${(1 - arr) * -24}px) rotate(${(i % 2 ? 1 : -1) * 2}deg)`,
                }}
              >
                {t}
              </div>
            );
          })}

          {/* 扫描线 */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 62 + 700 * scan,
              width: 820,
              height: 3,
              background: `linear-gradient(90deg, transparent, ${accent}AA, transparent)`,
              opacity: scan > 0 && scan < 1 ? 0.8 : 0,
              boxShadow: `0 0 18px ${accent}55`,
            }}
          />
        </Browser>

      </Stage>
    </AbsoluteFill>
  );
};

export default Scene01;
