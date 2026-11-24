// Scene09 · 主机离线：电脑关机，手机只剩一块屏
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  FAINT,
  FONT_STACK,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  Stage,
  eo,
  seg,
} from "./ui";

const Scene09: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const inn = eo(seg(p, 0.01, 0.14));
  const broken = eo(seg(p, 0.12, 0.3));
  const offline = eo(seg(p, 0.18, 0.34));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Cap text="HOST MACHINE / REMOTE" x={150} y={522} color={INK_SOFT} />
        <Cap text="T3 CONNECT" x={930} y={522} align="right" color={FAINT} />

        {/* 主机 */}
        <div style={{ opacity: inn, transform: `translateY(${(1 - inn) * 24}px)` }}>
          <div
            style={{
              position: "absolute",
              left: 280,
              top: 600,
              width: 260,
              height: 400,
              background: "rgba(252,249,243,0.96)",
              border: `2px solid ${BLUE}66`,
              borderRadius: 10,
              boxShadow: `0 16px 34px ${INK}16`,
            }}
          >
            <div style={{ position: "absolute", left: 18, top: 18, right: 18, height: 74, border: `1px solid ${BLUE}33`, borderRadius: 5, background: `${BLUE}08` }}>
              <div style={{ margin: "14px 12px", height: 5, width: 120, background: `${INK}22` }} />
              <div style={{ margin: "0 12px", height: 4, width: 150, background: `${INK}12` }} />
              <div style={{ margin: "8px 12px", height: 4, width: 96, background: `${INK}12` }} />
            </div>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} style={{ position: "absolute", left: 18, right: 18, top: 112 + i * 34, height: 10, border: `1px solid ${BLUE}22`, borderRadius: 3 }} />
            ))}
            <div style={{ position: "absolute", left: 18, bottom: 14, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>t3 serve</div>
          </div>
          <div style={{ position: "absolute", left: 280, top: 1024, fontFamily: MONO_STACK, fontSize: 18, letterSpacing: 3, color: INK_SOFT }}>HOST</div>
        </div>

        {/* 断开的线 */}
        <div style={{ position: "absolute", left: 556, top: 790, width: 126, height: 2, opacity: 0.7 }}>
          <div style={{ position: "absolute", inset: 0, backgroundImage: `repeating-linear-gradient(90deg, ${BLUE} 0 7px, transparent 7px 14px)` }} />
        </div>
        <div style={{ position: "absolute", left: 620, top: 790, transform: "translate(-50%,-50%)", opacity: broken }}>
          <div style={{ width: 54, height: 54, borderRadius: 27, background: RED, color: "#FBF6EC", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO_STACK, fontSize: 30, fontWeight: 700 }}>×</div>
        </div>
        <div style={{ position: "absolute", left: 620, top: 722, transform: "translateX(-50%)", fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: RED, opacity: broken }}>
          CONNECTION LOST
        </div>

        {/* 手机 */}
        <div style={{ opacity: inn, transform: `translateY(${(1 - inn) * 44}px)` }}>
          <div
            style={{
              position: "absolute",
              left: 680,
              top: 620,
              width: 230,
              height: 430,
              background: offline ? "#2A1512" : "rgba(252,249,243,0.98)",
              border: `3px solid ${offline ? RED : BLUE}88`,
              borderRadius: 26,
              boxShadow: `0 18px 40px ${INK}22`,
            }}
          >
            <div style={{ position: "absolute", left: "50%", top: 10, width: 70, height: 6, marginLeft: -35, borderRadius: 3, background: offline ? "#ffffff33" : `${INK}22` }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontFamily: MONO_STACK, fontSize: 22, letterSpacing: 4, color: offline ? "#E9B4A9" : INK_SOFT }}>
              {offline ? "OFFLINE" : "CONNECTED"}
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 192, textAlign: "center", fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: offline ? "#C98A7E" : FAINT }}>
              {offline ? "no host · no agent" : "waiting for host"}
            </div>
          </div>
          <div style={{ position: "absolute", left: 795, top: 1070, transform: "translateX(-50%)", fontFamily: MONO_STACK, fontSize: 18, letterSpacing: 3, color: INK_SOFT }}>PHONE</div>
        </div>

        <div style={{ position: "absolute", left: 150, top: 1140, fontFamily: FONT_STACK, fontSize: 26, color: INK, opacity: eo(seg(p, 0.28, 0.48)) }}>
          电脑一关，手机就只剩一块屏
        </div>
        <div style={{ position: "absolute", left: 150, top: 1200, fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 3, color: RED, opacity: eo(seg(p, 0.32, 0.5)) }}>
          REMOTE ≠ CLOUD
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene09;
