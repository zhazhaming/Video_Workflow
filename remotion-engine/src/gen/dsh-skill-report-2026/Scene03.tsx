// Scene03 · No.2 HyperFrames：真实页面 + 一句话 → HTML → mp4 流水线。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { Bg, Big, CARD, CARD_INK, CARD_SUB, Hud, Shot, Source, Sticker, Take, WHITE, YELLOW, clamp01, easeOut, lineT, win } from "./ui-dark";
import { MONO_STACK } from "../../dv/atmosphere";

const CODE = ["<section class=\"hero\">", "  <h1>30 秒产品介绍</h1>", "</section>"];

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, lines }) => {
  const T = lineT(p, lines);
  const shotT = win(p, 0.015, 0.1);
  const codeT = T(3);
  const videoT = T(4);
  const compT = T(5);
  return (
    <AbsoluteFill style={{ fontFamily: "inherit" }}>
      <Bg c1={c1} c2={c2} />
      <Hud no={2} total={5} name="HyperFrames" t={win(p, 0, 0.08)} />
      <Big value={1700000} label="次安装" p={p} size={96} y={228} />

      <div style={{ position: "absolute", left: 72, top: 402, opacity: easeOut(T(1)), transform: `translateX(${(1 - easeOut(T(1))) * -14}px)`, fontSize: 30, fontWeight: 900, color: "#15120E" }}>
        视频 = 网页
      </div>

      <Shot src="pic/projects/dsh-skill-report-2026/sk-hyper.png" t={shotT} y={452} h={462} w={936} url="skills.sh / heygen-com / hyperframes" pos="50% 0%" />

      <Sticker text="扛把子" t={shotT + 0.25} x={760} y={700} rotate={-4} size={32} />

      {/* 流水线：一句话 → HTML → mp4 */}
      <div style={{ position: "absolute", left: 72, top: 946, width: 936, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ padding: "12px 18px", background: CARD, border: "1.5px solid rgba(21,18,14,0.14)", borderRadius: 12, fontSize: 24, fontWeight: 800, color: CARD_INK, opacity: easeOut(T(2)), transform: `translateY(${(1 - easeOut(T(2))) * 14}px)`, boxShadow: "0 14px 34px rgba(21,18,14,0.12)" }}>
          一句话需求
        </div>
        <div style={{ fontSize: 26, color: YELLOW, fontWeight: 900, opacity: easeOut(T(2)) }}>→</div>
        <div style={{ opacity: easeOut(codeT), transform: `translateY(${(1 - easeOut(codeT)) * 14}px)`, background: "#111017", border: "1.5px solid rgba(245,241,232,0.16)", borderRadius: 12, padding: "10px 16px" }}>
          {CODE.map((l, i) => (
            <div key={i} style={{ fontFamily: MONO_STACK, fontSize: 15, lineHeight: 1.5, color: i === 1 ? "#F5C24B" : "rgba(245,241,232,0.72)" }}>{l}</div>
          ))}
        </div>
        <div style={{ fontSize: 26, color: YELLOW, fontWeight: 900, opacity: easeOut(videoT) }}>→</div>
        <div style={{ position: "relative", width: 190, height: 92, borderRadius: 12, background: "#0B0B0F", border: "1.5px solid rgba(21,18,14,0.2)", overflow: "hidden", opacity: easeOut(videoT), transform: `scale(${0.94 + 0.06 * easeOut(videoT)})` }}>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, #233 0%, #0a0a12 70%)" }} />
          <div style={{ position: "absolute", left: 14, top: 16, fontSize: 20, fontWeight: 900, color: "#F5F1E8", lineHeight: 1.15 }}>30 秒<br />产品介绍</div>
          <div style={{ position: "absolute", left: 14, bottom: 14, right: 14, height: 5, borderRadius: 3, background: "rgba(245,241,232,0.2)" }}>
            <div style={{ width: `${clamp01((videoT - 0.2) * 1.6) * 100}%`, height: "100%", background: YELLOW, borderRadius: 3 }} />
          </div>
          <div style={{ position: "absolute", right: 10, top: 8, fontFamily: MONO_STACK, fontSize: 12, color: "rgba(245,241,232,0.7)" }}>mp4</div>
        </div>
      </div>

      {/* 组件 + 两个不用 */}
      <div style={{ position: "absolute", left: 72, top: 1064, display: "flex", alignItems: "center", gap: 14, opacity: easeOut(compT), transform: `translateY(${(1 - easeOut(compT)) * 16}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 50, fontWeight: 900, color: YELLOW, lineHeight: 1 }}>450</div>
        <div style={{ fontSize: 24, color: WHITE, fontWeight: 800 }}>个组件</div>
        <div style={{ display: "flex", gap: 8 }}>
          {["转场", "字幕", "图表"].map((s, i) => {
            const k = easeOut(clamp01((compT - i * 0.15) * 2.4));
            return <div key={s} style={{ padding: "6px 12px", border: `1.5px solid ${YELLOW}`, borderRadius: 8, color: YELLOW, fontSize: 19, fontWeight: 800, opacity: k }}>{s}</div>;
          })}
        </div>
        <div style={{ marginLeft: "auto", fontSize: 21, color: "rgba(21,18,14,0.55)", fontWeight: 700 }}>不用学剪辑 · 不用拖时间轴</div>
      </div>

      <Take text="视频这件事，被它变成了写网页" t={T(4)} y={1140} />
      <Source text="来源：hyperframes.heygen.com / skills.sh · 2026-12" t={p} />
    </AbsoluteFill>
  );
};

export default Scene03;
