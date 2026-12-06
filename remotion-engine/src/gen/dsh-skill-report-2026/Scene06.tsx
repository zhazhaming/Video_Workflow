// Scene06 · No.5 Caveman：长回答 → 压缩 → 短回答，再给作者口径 vs 实测双尺对照。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { Bg, CARD, CARD_INK, CARD_SUB, Hud, Shot, Source, Take, WHITE, YELLOW, clamp01, easeOut, lineT, win } from "./ui-dark";
import { MONO_STACK } from "../../dv/atmosphere";

const LONG = ["这个问题可以从三个角度看：", "第一，先确认数据口径；", "第二，再对齐统计周期；", "第三，最后做一个交叉验证。", "如果还有疑问，我们可以再展开。"];

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2, lines }) => {
  const T = lineT(p, lines);
  const longT = T(0);
  const bodyT = T(2);
  const shortT = T(4);
  const squeezeT = T(3);
  const authorT = T(5);
  const testT = T(6);
  const longProgress = easeOut(clamp01((longT - 0.08) * 1.8));
  const shortProgress = easeOut(clamp01((shortT - 0.08) * 2.2));
  const authorProgress = easeOut(clamp01((authorT - 0.08) * 1.8));
  const testProgress = easeOut(clamp01((testT - 0.08) * 2.2));
  return (
    <AbsoluteFill style={{ fontFamily: "inherit" }}>
      <Bg c1={c1} c2={c2} />
      <Hud no={5} total={5} name="Caveman" t={win(p, 0, 0.08)} />
      <div style={{ position: "absolute", left: 72, top: 220, fontFamily: MONO_STACK, fontSize: 94, fontWeight: 900, color: YELLOW, transform: `translateY(${(1 - easeOut(win(p, 0, 0.06))) * 18}px)`, opacity: easeOut(win(p, 0, 0.08)) }}>659,000</div>
      <div style={{ position: "absolute", left: 76, top: 326, fontSize: 24, color: "rgba(21,18,14,0.55)", opacity: easeOut(T(0)) }}>次安装 · GitHub 12.4 万星</div>

      {/* 真实页面条带：填右上空区 */}
      <Shot src="pic/projects/dsh-skill-report-2026/sk-caveman.png" t={T(0)} x={492} y={212} w={516} h={158} radius={12} url="skills.sh / juliusbrussee / caveman" pos="50% 0%" zoom={0.03} />

      {/* 长回答：逐行堆起，显出冗长 */}
      <div style={{ position: "absolute", left: 72, top: 430, width: 570, minHeight: 220, background: CARD, border: "1.5px solid rgba(21,18,14,0.14)", borderRadius: 12, padding: "16px 18px", opacity: easeOut(longT) * (1 - 0.62 * easeOut(squeezeT)), transform: `translateX(${(1 - easeOut(longT)) * -26}px) scale(${1 - 0.16 * easeOut(squeezeT)})`, transformOrigin: "left top", boxShadow: "0 22px 60px rgba(21,18,14,0.14)" }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 14, fontWeight: 900, letterSpacing: 2, color: CARD_SUB }}>长回答</div>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={"sk" + i} style={{ position: "absolute", left: 18, top: 54 + i * 28, height: 12, width: [420, 360, 396, 330, 280][i], borderRadius: 4, background: "rgba(21,18,14,0.10)", opacity: 1 - easeOut(bodyT) }} />
        ))}
        {LONG.map((l, i) => {
          const k = easeOut(clamp01((bodyT - 0.08 - i * 0.1) * 2.4));
          return <div key={i} style={{ marginTop: 8, fontSize: 20, lineHeight: 1.3, color: CARD_INK, fontWeight: 600, opacity: k, transform: `translateY(${(1 - k) * 8}px)` }}>{l}</div>;
        })}
        <div style={{ position: "absolute", right: 18, bottom: 14, fontFamily: MONO_STACK, fontSize: 14, color: "#C8452D", opacity: longProgress }}>5 段 · 72 字</div>
      </div>

      {/* 压缩到核心：轮廓线向中间收 */}
      <div style={{ position: "absolute", left: 660, top: 520, width: 40 + 250 * easeOut(squeezeT), height: 3, background: YELLOW, transformOrigin: "left", opacity: easeOut(squeezeT) }} />
      <div style={{ position: "absolute", left: 680 + 250 * easeOut(squeezeT), top: 503, opacity: easeOut(squeezeT), fontSize: 30, color: YELLOW, transform: `scale(${0.8 + 0.2 * easeOut(squeezeT)})` }}>▶</div>

      {/* 一句话短答 */}
      <div style={{ position: "absolute", right: 72, top: 470, width: 300, minHeight: 150, background: CARD, border: "2px solid rgba(200,69,45,0.55)", borderRadius: 12, padding: "20px 20px", opacity: shortProgress, transform: `translateY(${(1 - shortProgress) * 24}px) scale(${0.92 + 0.08 * shortProgress})`, boxShadow: "0 22px 60px rgba(21,18,14,0.14)" }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 13, fontWeight: 900, letterSpacing: 2, color: "#C8452D" }}>CAVEMAN</div>
        <div style={{ marginTop: 10, fontSize: 28, fontWeight: 900, color: CARD_INK, lineHeight: 1.35 }}>口径对齐，<br />再交叉验证。</div>
        <div style={{ position: "absolute", right: 16, bottom: 12, fontFamily: MONO_STACK, fontSize: 14, color: CARD_SUB, opacity: shortProgress }}>1 句 · 12 字</div>
      </div>

      {/* 两个测量卡，跟两句数值依次揭示 */}
      <div style={{ position: "absolute", left: 72, top: 730, width: 936, display: "flex", gap: 20 }}>
        {[
          { label: "作者口径", value: "65%", frac: 0.65, color: YELLOW, t: authorProgress },
          { label: "JetBrains 实测", value: "8.5%", frac: 0.085, color: "#607D6D", t: testProgress },
        ].map((x) => (
          <div key={x.label} style={{ flex: 1, padding: "16px 18px", background: "rgba(255,255,255,0.8)", border: "1.5px solid rgba(21,18,14,0.12)", borderRadius: 12, opacity: x.t, transform: `translateY(${(1 - x.t) * 18}px)` }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
              <span style={{ fontSize: 21, fontWeight: 800, color: "rgba(21,18,14,0.65)" }}>{x.label}</span>
              <span style={{ fontFamily: MONO_STACK, fontSize: 38, fontWeight: 900, color: x.color }}>{x.value}</span>
            </div>
            <div style={{ marginTop: 12, height: 14, background: "rgba(21,18,14,0.08)", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ width: `${x.frac * 100 * easeOut(x.t)}%`, height: "100%", background: x.color, borderRadius: 8 }} />
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 72, top: 1000, fontSize: 24, fontWeight: 800, color: "rgba(21,18,14,0.62)", opacity: easeOut(testProgress) }}>火是真的，效果别按广告信。</div>
      <Take text="它不教 AI 做事，它让 AI 少说话" t={T(7)} y={1080} />
      <Source text="来源：skills.sh / github.com/JuliusBrussee/caveman · 2026-12" t={p} />
    </AbsoluteFill>
  );
};

export default Scene06;
