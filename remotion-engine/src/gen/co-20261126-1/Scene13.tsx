// Scene13 · 收尾判断：把四件压成一个「锁」，落到一句判断
// 单句镜（约 3.7s）：印章落章 + 判断句，收得干脆
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { BLUE, Bracket, Cap, FAINT, FONT_STACK, Hair, INK, INK_SOFT, MONO_STACK, Paper, RED, Stamp, eo, seg } from "./ui";

const Scene13: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const headOn = eo(seg(p, 0.0, 0.06));
  const lockOn = eo(seg(p, 0.04, 0.3));
  const judgeOn = eo(seg(p, 0.22, 0.5));
  const stampOn = seg(p, 0.42, 0.6);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Cap text="CONCLUSION" x={188} y={296} />
      <Cap text="DJI · 2006—2026" x={892} y={296} align="right" size={14} />
      <Hair x={188} y={328} w={704} color={RED} thickness={2} progress={headOn} opacity={0.65} />

      {/* 锁扣：四个小块锁成一个整体 */}
      <div style={{ position: "absolute", left: 340, top: 420, width: 400, height: 200 }}>
        {[
          { x: 0, y: 0 },
          { x: 210, y: 0 },
          { x: 0, y: 110 },
          { x: 210, y: 110 },
        ].map((c, i) => {
          const on = eo(seg(p, 0.03 + i * 0.05, 0.2 + i * 0.05));
          return (
            <div
              key={i}
              style={{
                position: "absolute", left: c.x, top: c.y, width: 190, height: 90, borderRadius: 8,
                border: `2px solid ${RED}${on > 0.9 ? "" : "44"}`,
                background: `rgba(178,56,42,${0.04 + on * 0.05})`,
                opacity: 0.3 + on * 0.7, transform: `scale(${0.9 + on * 0.1})`,
              }}
            />
          );
        })}
        <Bracket x={-14} y={-14} w={414} h={228} t={lockOn} color={RED} corner={26} />
        <div
          style={{
            position: "absolute", left: 0, right: 0, top: 208, textAlign: "center",
            fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: RED, opacity: lockOn,
          }}
        >
          四件锁成一整套
        </div>
      </div>

      {/* 判断句 */}
      <div style={{ position: "absolute", left: 188, top: 736, width: 704, opacity: judgeOn, transform: `translateY(${(1 - judgeOn) * 16}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: FAINT }}>判断</div>
        <div style={{ marginTop: 14, fontFamily: FONT_STACK, fontSize: 42, fontWeight: 900, color: INK, lineHeight: 1.4 }}>
          它卖的不是爆款，
          <br />
          是<span style={{ color: RED }}>四件全自研、一起调</span>的本事。
        </div>
      </div>
      <Hair x={188} y={932} w={704} color={BLUE} thickness={1.4} progress={judgeOn} opacity={0.26} />
      <div style={{ position: "absolute", left: 190, top: 952, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT, opacity: judgeOn }}>
        这像自己种菜、掌勺、开店
      </div>
      <div style={{ position: "absolute", left: 190, top: 1010, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT, opacity: judgeOn }}>
        DAILY COMPANY · 每日一家公司
      </div>

      <Stamp text="凑齐" x={806} y={1046} size={44} rotate={-8} t={stampOn} color={RED} filled />
    </AbsoluteFill>
  );
};

export default Scene13;
