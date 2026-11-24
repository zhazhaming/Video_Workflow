// Scene12 · 收尾：MIT 开源可自部署，自由 vs 省心的二选一
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  Card,
  Check,
  FAINT,
  GREEN,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  Stamp,
  Stage,
  eo,
  seg,
} from "./ui";

const Scene12: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const card = eo(seg(p, 0.02, 0.16));
  const rows = eo(seg(p, 0.14, 0.34));
  const stamp = seg(p, 0.3, 0.46);
  const left = eo(seg(p, 0.42, 0.58));
  const right = eo(seg(p, 0.52, 0.68));
  const pick = eo(seg(p, 0.7, 0.86));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Cap text="OPEN SOURCE · LICENSE" x={150} y={272} color={INK_SOFT} />
        <Cap text="PICK ONE" x={930} y={272} align="right" color={RED} />

        {/* 许可证卡 */}
        <div style={{ opacity: card, transform: `translateY(${(1 - card) * 26}px)` }}>
          <Card x={400} y={636} w={400} h={300} accent={BLUE} stripe={false}>
            <div style={{ position: "absolute", left: 24, top: 24, fontFamily: MONO_STACK, fontSize: 22, letterSpacing: 4, color: INK }}>MIT LICENSE</div>
            <div style={{ position: "absolute", left: 24, top: 58, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>pingdotgg / t3code</div>
            {[
              ["FORK", "fork the whole thing"],
              ["SELF-HOST", "run t3 serve yourself"],
              ["NO VENDOR LOCK", "your machine, your keys"],
            ].map(([k, v], i) => (
              <div key={k} style={{ position: "absolute", left: 24, right: 24, top: 100 + i * 58, opacity: eo(seg(p, 0.14 + i * 0.06, 0.26 + i * 0.06)) }}>
                <Check x={22} y={12} r={10} t={seg(p, 0.14 + i * 0.06, 0.26 + i * 0.06)} color={GREEN} />
                <div style={{ marginLeft: 44, fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 2, color: INK }}>{k}</div>
                <div style={{ marginLeft: 44, marginTop: 3, fontFamily: MONO_STACK, fontSize: 12, color: FAINT }}>{v}</div>
              </div>
            ))}
            <div style={{ position: "absolute", right: 24, bottom: 18, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: RED, opacity: rows }}>¥0</div>
          </Card>
        </div>
        <div style={{ position: "absolute", left: 400, top: 808, transform: "translateX(-50%)", fontFamily: MONO_STACK, fontSize: 16, letterSpacing: 3, color: INK_SOFT, opacity: card }}>
          LICENSE
        </div>

        <div style={{ position: "absolute", left: 782, top: 470 }}>
          <Stamp text="MIT" x={0} y={0} size={54} rotate={-9} t={stamp} color={RED} />
        </div>

        {/* 二选一 */}
        <div style={{ opacity: left, transform: `translateY(${(1 - left) * 30}px)` }}>
          <Card x={330} y={1090} w={290} h={190} accent={RED} dashed>
            <div style={{ position: "absolute", left: 22, top: 22, fontFamily: MONO_STACK, fontSize: 19, letterSpacing: 3, color: RED }}>SELF-HOST</div>
            <div style={{ position: "absolute", left: 22, top: 58, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>自由 · 数据在你手里</div>
            <div style={{ position: "absolute", left: 22, top: 96, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: INK_SOFT }}>要折腾、要可控</div>
            <Check x={22} y={148} r={12} t={seg(p, 0.46, 0.56)} color={RED} />
            <div style={{ position: "absolute", left: 44, top: 136, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: RED }}>PICK IF YOU CODE</div>
          </Card>
        </div>

        <div style={{ opacity: right, transform: `translateY(${(1 - right) * 30}px)` }}>
          <Card x={750} y={1090} w={290} h={190} accent={BLUE} dashed>
            <div style={{ position: "absolute", left: 22, top: 22, fontFamily: MONO_STACK, fontSize: 19, letterSpacing: 3, color: BLUE }}>T3 CONNECT</div>
            <div style={{ position: "absolute", left: 22, top: 58, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>省心 · 手机即连</div>
            <div style={{ position: "absolute", left: 22, top: 96, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: INK_SOFT }}>不想运维、随手用</div>
            <Check x={22} y={148} r={12} t={seg(p, 0.56, 0.66)} color={BLUE} />
            <div style={{ position: "absolute", left: 44, top: 136, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: BLUE }}>PICK IF YOU SHIP</div>
          </Card>
        </div>

        <div style={{ position: "absolute", left: 540, top: 1320, transform: "translateX(-50%)", textAlign: "center", fontFamily: MONO_STACK, fontSize: 15, letterSpacing: 3, color: RED, opacity: pick }}>
          SAME CODE · YOU CHOOSE THE COST
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene12;
