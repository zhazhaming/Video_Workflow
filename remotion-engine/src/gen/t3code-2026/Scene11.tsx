// Scene11 · 遥控：手机只发指令，电脑在本机执行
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

const Scene11: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const phone = eo(seg(p, 0.02, 0.14));
  const laptop = eo(seg(p, 0.06, 0.2));
  const link = eo(seg(p, 0.16, 0.32));
  const sent = seg(p, 0.2, 0.34);
  const run = seg(p, 0.34, 0.62);
  const done = seg(p, 0.66, 0.82);
  const lock = eo(seg(p, 0.72, 0.9));

  const lines = ["$ npm test", "> t3code · unit", "PASS  src/thread.test.ts", "PASS  src/rpc.test.ts"];
  const passed = Math.round(run * 12);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Cap text="REMOTE CONTROL" x={150} y={272} color={INK_SOFT} />
        <Cap text="LOCAL EXECUTION" x={930} y={272} align="right" color={RED} />

        {/* 手机：只发指令 */}
        <div style={{ opacity: phone, transform: `translateY(${(1 - phone) * 40}px)` }}>
          <Card x={320} y={742} w={210} h={366} accent={RED} stripe={false} bg="rgba(253,250,244,0.98)">
            <div style={{ position: "absolute", left: "50%", top: 10, width: 64, height: 7, marginLeft: -32, borderRadius: 4, background: `${INK}22` }} />
            <div style={{ position: "absolute", left: 16, top: 30, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 2, color: FAINT }}>THREAD 07</div>
            <div style={{ position: "absolute", left: 16, top: 58, width: 130, padding: "9px 11px", borderRadius: "12px 12px 12px 3px", background: `${BLUE}12`, fontFamily: MONO_STACK, fontSize: 13, lineHeight: 1.5, color: INK_SOFT }}>
              run tests?
              <div style={{ color: RED, marginTop: 3 }}>npm test</div>
            </div>
            <div
              style={{
                position: "absolute",
                left: 60,
                top: 150,
                width: 122,
                padding: "9px 11px",
                borderRadius: "12px 12px 3px 12px",
                background: `${RED}14`,
                fontFamily: MONO_STACK,
                fontSize: 13,
                color: RED,
                opacity: 0.35 + 0.65 * sent,
                transform: `translateX(${(1 - sent) * 26}px)`,
              }}
            >
              run
            </div>
            <div
              style={{
                position: "absolute",
                left: 18,
                right: 18,
                top: 226,
                height: 50,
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
                opacity: 0.55 + 0.45 * sent,
              }}
            >
              SEND
            </div>
            <div style={{ position: "absolute", left: 14, bottom: 10, fontFamily: MONO_STACK, fontSize: 10, letterSpacing: 2, color: FAINT }}>NO CODE ON PHONE</div>
          </Card>
        </div>
        <div style={{ position: "absolute", left: 320, top: 952, transform: "translateX(-50%)", fontFamily: MONO_STACK, fontSize: 16, letterSpacing: 3, color: INK_SOFT, opacity: phone }}>
          PHONE
        </div>

        {/* 电脑：真正执行 */}
        <div style={{ opacity: laptop, transform: `translateY(${(1 - laptop) * 34}px)` }}>
          <Card x={742} y={730} w={400} h={360} accent={BLUE} stripe={false}>
            <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 34, borderBottom: `1px solid ${BLUE}22`, display: "flex", alignItems: "center", gap: 7, paddingLeft: 14 }}>
              {[RED, "#B58A3A", "#5B7F6A"].map((c) => (
                <div key={c} style={{ width: 9, height: 9, borderRadius: 5, background: c, opacity: 0.7 }} />
              ))}
              <div style={{ marginLeft: 10, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>your-machine — zsh</div>
            </div>
            <div style={{ position: "absolute", left: 18, top: 52, fontFamily: MONO_STACK, fontSize: 14, lineHeight: 1.9, color: INK_SOFT }}>
              {lines.map((t, i) => (
                <div key={t} style={{ opacity: eo(seg(p, 0.3 + i * 0.1, 0.42 + i * 0.1)), color: i === 0 ? INK : t.startsWith("PASS") ? "#3F6B57" : INK_SOFT }}>
                  {t}
                </div>
              ))}
              <div style={{ marginTop: 8, color: FAINT, opacity: eo(seg(p, 0.5, 0.66)) }}>
                {passed} passed · {Math.max(0, 12 - passed)} running
              </div>
            </div>
            <div style={{ position: "absolute", left: 18, bottom: 14, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 2, color: FAINT }}>FILES · GIT · AGENT PROCESS</div>
          </Card>
          <Card x={742} y={948} w={400} h={120} accent={RED} stripe={false} dashed opacity={lock}>
            <div style={{ position: "absolute", left: 20, top: 22, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: RED }}>CODE STAYS HERE</div>
            <div style={{ position: "absolute", left: 20, top: 50, width: 240, height: 7, background: `${INK}18`, borderRadius: 3 }} />
            <div style={{ position: "absolute", left: 20, top: 66, width: 180, height: 7, background: `${INK}10`, borderRadius: 3 }} />
            <div style={{ position: "absolute", right: 22, top: 34, width: 44, height: 44, borderRadius: 10, border: `2.5px solid ${RED}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: 16, height: 13, border: `3px solid ${RED}`, borderTop: "none", borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }} />
            </div>
          </Card>
        </div>
        <div style={{ position: "absolute", left: 742, top: 976, transform: "translateX(-50%)", fontFamily: MONO_STACK, fontSize: 16, letterSpacing: 3, color: INK_SOFT, opacity: laptop }}>
          YOUR MACHINE
        </div>

        <HArrow x1={452} x2={606} y={792} progress={link} color={RED} opacity={0.85} />
        <div style={{ position: "absolute", left: 528, top: 752, transform: "translateX(-50%)", fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 3, color: RED, opacity: link }}>
          RPC
        </div>
        <Check x={606} y={800} r={13} t={sent} color={RED} />

        <div style={{ position: "absolute", left: 150, top: 1152, fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 2, color: FAINT, opacity: eo(seg(p, 0.55, 0.72)) }}>
          COMMAND TRAVELS · CODE DOES NOT
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene11;
