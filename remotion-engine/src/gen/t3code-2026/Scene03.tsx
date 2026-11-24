// Scene03 · 控制平面：代码留在电脑，手机只走 RPC 审批
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  Card,
  Check,
  FAINT,
  HArrow,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  Stage,
  eo,
  seg,
} from "./ui";

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const monitor = eo(seg(p, 0.01, 0.12));
  const phone = eo(seg(p, 0.05, 0.18));
  const link = eo(seg(p, 0.14, 0.3));
  const files = eo(seg(p, 0.08, 0.22));
  const check = seg(p, 0.36, 0.5);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
      <Cap text="CONTROL PLANE" x={150} y={272} color={INK_SOFT} />
      <Cap text="LOCAL FIRST" x={930} y={272} align="right" color={RED} />

      {/* 电脑：执行端 */}
      <Card x={370} y={600} w={410} h={320} opacity={monitor} scale={0.95 + 0.05 * monitor} accent={BLUE} stripe={false}>
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 36, borderBottom: `1px solid ${BLUE}22`, display: "flex", alignItems: "center", gap: 7, paddingLeft: 14 }}>
          {[RED, "#B58A3A", "#5B7F6A"].map((c) => (
            <div key={c} style={{ width: 9, height: 9, borderRadius: 5, background: c, opacity: 0.7 }} />
          ))}
          <div style={{ marginLeft: 10, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>t3code://local</div>
        </div>
        <div style={{ position: "absolute", left: 16, top: 54, width: 96, fontFamily: MONO_STACK, fontSize: 13, lineHeight: 1.9, color: INK_SOFT }}>
          <div>src/</div>
          <div style={{ paddingLeft: 10, color: FAINT }}>apps/</div>
          <div style={{ paddingLeft: 10, color: FAINT }}>packages/</div>
          <div style={{ paddingLeft: 10, color: FAINT }}>docs/</div>
          <div style={{ marginTop: 8, color: RED }}>thread-42/</div>
        </div>
        <div style={{ position: "absolute", left: 124, top: 54, width: 268, fontFamily: MONO_STACK, fontSize: 12, lineHeight: 2, color: `${INK}66` }}>
          {[132, 196, 164, 222, 148, 186].map((w, i) => (
            <div key={i} style={{ marginBottom: 6, display: "flex", gap: 6 }}>
              <span style={{ color: `${INK}33` }}>{String(i + 1).padStart(2, "0")}</span>
              <span style={{ width: w, height: 8, marginTop: 6, background: i === 4 ? `${RED}66` : `${BLUE}33`, borderRadius: 2 }} />
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 16, bottom: 12, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 3, color: FAINT }}>
          PROVIDER + TERMINAL + GIT
        </div>
      </Card>
      <div style={{ position: "absolute", left: 370, top: 792, transform: "translateX(-50%)", fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 3, color: INK_SOFT, opacity: monitor }}>
        YOUR MACHINE
      </div>

      {/* 手机：遥控端 */}
      <div style={{ opacity: phone, transform: `translateY(${(1 - phone) * 44}px)` }}>
        <Card x={770} y={620} w={190} h={370} accent={RED} stripe={false} bg="rgba(253,250,244,0.98)">
          <div style={{ position: "absolute", left: "50%", top: 10, width: 62, height: 7, marginLeft: -31, borderRadius: 4, background: `${INK}22` }} />
          <div style={{ position: "absolute", left: 14, top: 30, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 2, color: FAINT }}>THREAD 42</div>
          <div style={{ position: "absolute", left: 14, top: 58, width: 132, padding: "9px 11px", borderRadius: "12px 12px 12px 3px", background: `${BLUE}12`, fontFamily: MONO_STACK, fontSize: 12, lineHeight: 1.5, color: INK_SOFT }}>
            Claude wants to run
            <div style={{ color: RED, marginTop: 3 }}>npm test</div>
          </div>
          <div style={{ position: "absolute", left: 52, top: 140, width: 124, padding: "9px 11px", borderRadius: "12px 12px 3px 12px", background: `${RED}12`, fontFamily: MONO_STACK, fontSize: 12, color: RED }}>
            approve?
          </div>
          <div
            style={{
              position: "absolute",
              left: 18,
              right: 18,
              top: 214,
              height: 52,
              borderRadius: 12,
              background: RED,
              color: "#FBF6EC",
              fontFamily: MONO_STACK,
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: 3,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `scale(${1 + 0.04 * Math.sin(p * 18) * (check > 0 && check < 1 ? 1 : 0)})`,
            }}
          >
            APPROVE
          </div>
          <div style={{ position: "absolute", left: 18, right: 18, top: 278, height: 44, borderRadius: 12, border: `1.5px solid ${INK}33`, color: INK_SOFT, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 3, display: "flex", alignItems: "center", justifyContent: "center" }}>
            DENY
          </div>
          <div style={{ position: "absolute", left: 14, bottom: 8, fontFamily: MONO_STACK, fontSize: 10, letterSpacing: 2, color: FAINT }}>NO FILES ON DEVICE</div>
        </Card>
      </div>
      <div style={{ position: "absolute", left: 770, top: 830, transform: "translateX(-50%)", fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 3, color: INK_SOFT, opacity: phone }}>
        ANY DEVICE
      </div>

      <HArrow x1={582} x2={668} y={610} progress={link} color={RED} opacity={0.8} />
      <div style={{ position: "absolute", left: 625, top: 566, transform: "translateX(-50%)", fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 3, color: RED, opacity: link }}>
        RPC
      </div>
      <Check x={668} y={632} r={14} t={check} color={RED} />

      {/* 文件留在本机 */}
      <div style={{ opacity: files, transform: `translateY(${(1 - files) * 20}px)` }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 300 + i * 14,
              top: 900 - i * 12,
              width: 138,
              height: 96,
              background: "rgba(253,250,244,0.92)",
              border: `1px solid ${BLUE}33`,
              borderRadius: 4,
              boxShadow: `0 8px 18px ${INK}10`,
            }}
          >
            <div style={{ position: "absolute", left: 12, top: 14, width: 62, height: 7, background: `${INK}22` }} />
            <div style={{ position: "absolute", left: 12, top: 30, width: 96, height: 4, background: `${INK}12` }} />
            <div style={{ position: "absolute", left: 12, top: 42, width: 84, height: 4, background: `${INK}12` }} />
          </div>
        ))}
        <div style={{ position: "absolute", left: 300, top: 1012, fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 3, color: INK_SOFT }}>
          FILES STAY HERE
        </div>
      </div>

      <div style={{ position: "absolute", left: 150, top: 1160, width: 780, fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 2, color: FAINT, opacity: eo(seg(p, 0.5, 0.7)) }}>
        SERVER OWNS FILES · GIT · AGENT PROCESSES
      </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene03;
