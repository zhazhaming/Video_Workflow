// Scene02 · No.1 find-skills：真实 skills.sh 页面 + 提问浮层 + 安装动作。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { Bg, Big, CARD, CARD_INK, CARD_SUB, Hud, Shot, Source, Take, WHITE, YELLOW, clamp01, easeOut, lineT, win } from "./ui-dark";
import { MONO_STACK } from "../../dv/atmosphere";

const QUERY = "有没有能把表格变成 PPT 的 Skill。";

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2, lines }) => {
  const T = lineT(p, lines);
  const shotT = win(p, 0.015, 0.1);
  const qT = T(3);
  const typed = QUERY.slice(0, Math.floor(QUERY.length * clamp01(qT * 1.3)));
  const installT = T(6);
  const cardT = T(1);
  return (
    <AbsoluteFill style={{ fontFamily: "inherit" }}>
      <Bg c1={c1} c2={c2} />
      <Hud no={1} total={5} name="find-skills" t={win(p, 0, 0.08)} />
      <Big value={4664397} label="次安装 · 全站第一" p={p} size={96} y={228} />

      <div style={{ position: "absolute", left: 72, top: 402, opacity: easeOut(T(1)), transform: `translateX(${(1 - easeOut(T(1))) * -14}px)`, fontSize: 30, fontWeight: 900, color: "#15120E" }}>
        找 Skill 的 Skill
      </div>

      <Shot src="pic/projects/dsh-skill-report-2026/sk-find.png" t={shotT} y={452} h={520} w={936} url="skills.sh / vercel-labs / skills / find-skills" pos="50% 0%" />

      {/* 提问浮层：压在截图下沿 */}
      <div style={{ position: "absolute", left: 96, top: 878, width: 640, backgroundColor: CARD, borderRadius: 14, padding: "16px 20px", opacity: easeOut(cardT), transform: `translateY(${(1 - easeOut(cardT)) * 22}px) rotate(-1.1deg)`, boxShadow: "0 26px 70px rgba(21,18,14,0.30)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, paddingBottom: 10, borderBottom: "1.5px solid rgba(20,17,15,0.10)" }}>
          <span style={{ width: 10, height: 10, borderRadius: 99, background: "#C8452D" }} />
          <span style={{ fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 3, color: CARD_SUB, fontWeight: 800 }}>你说一句</span>
        </div>
        <div style={{ marginTop: 10, fontFamily: "inherit", fontSize: 30, fontWeight: 800, color: CARD_INK, lineHeight: 1.3 }}>
          {typed}
          <span style={{ color: "#C8452D", opacity: qT < 1 && Math.floor(p * 30) % 2 === 0 ? 1 : 0 }}>▌</span>
        </div>
      </div>

      {/* 安装动作 */}
      <div style={{ position: "absolute", left: 760, top: 940, display: "flex", alignItems: "center", gap: 12, opacity: easeOut(installT), transform: `scale(${0.9 + 0.1 * easeOut(installT)})` }}>
        <div style={{ padding: "12px 22px", background: YELLOW, color: "#FFF9F2", borderRadius: 10, fontSize: 27, fontWeight: 900, boxShadow: "0 18px 40px rgba(200,69,45,0.3)" }}>安装</div>
        <div style={{ fontSize: 24, color: WHITE, fontWeight: 800, opacity: installT > 0.6 ? 1 : 0 }}>✓ 已装</div>
      </div>

      {/* 三个“不用” */}
      <div style={{ position: "absolute", left: 72, top: 1030, display: "flex", gap: 12 }}>
        {["翻榜单", "复制命令", "猜哪个能跑"].map((s, i) => {
          const k = easeOut(T(7 + i));
          return (
            <div key={s} style={{ position: "relative", padding: "8px 16px", border: `1.5px solid rgba(245,241,232,${0.2 + 0.2 * k})`, borderRadius: 8, color: `rgba(245,241,232,${0.4 + 0.4 * k})`, fontSize: 22, fontWeight: 700 }}>
              {s}
              <div style={{ position: "absolute", left: 8, right: 8, top: "52%", height: 2, background: "#C8452D", transform: `scaleX(${k})`, transformOrigin: "left" }} />
            </div>
          );
        })}
      </div>

      <Take text="它替你筛，省下的是翻榜单的时间" t={T(8)} y={1112} />
      <Source text="来源：skills.sh · 2026-12-06 / vercel-labs/skills" t={p} />
    </AbsoluteFill>
  );
};

export default Scene02;
