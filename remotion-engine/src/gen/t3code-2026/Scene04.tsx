// Scene04 · 地铁上点同意：命令在桌面排队，审批在手机发生
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  BLUE,
  Cap,
  Card,
  Check,
  FAINT,
  FONT_STACK,
  GREEN,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper,
  RED,
  Stage,
  eo,
  seg,
} from "./ui";

const PATH = "M 170 1160 C 300 1120 380 980 480 930 S 620 850 710 800 S 820 740 890 690";
const STATIONS: [number, number, string][] = [
  [170, 1160, "DESK"],
  [480, 930, "TRAIN"],
  [710, 800, ""],
  [890, 690, "PHONE"],
];

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const route = eo(seg(p, 0.01, 0.3));
  const phone = eo(seg(p, 0.06, 0.2));
  const approve = seg(p, 0.42, 0.58);

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
      <Cap text="REMOTE APPROVAL" x={150} y={272} color={INK_SOFT} />
      <Cap text="DESK → PHONE" x={930} y={272} align="right" color={RED} />

      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <path d={PATH} fill="none" stroke={`${BLUE}22`} strokeWidth={10} strokeLinecap="round" />
        <path
          d={PATH}
          fill="none"
          stroke={BLUE}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={1400}
          strokeDashoffset={1400 * (1 - route)}
          opacity={0.6}
        />
        {STATIONS.map(([x, y, label]) => (
          <g key={`${x}-${y}`} opacity={route > 0.12 ? 1 : 0}>
            <circle cx={x} cy={y} r={13} fill={c1} stroke={BLUE} strokeWidth={4} />
            {label ? (
              <text x={x} y={y + (label === "DESK" ? 46 : label === "PHONE" ? -30 : 44)} textAnchor="middle" fontFamily={MONO_STACK} fontSize={16} letterSpacing={3} fill={INK_SOFT}>
                {label}
              </text>
            ) : null}
          </g>
        ))}
      </svg>

      {/* 手机审批卡 */}
      <div style={{ opacity: phone, transform: `translateY(${(1 - phone) * 52}px)` }}>
        <Card x={650} y={600} w={340} h={430} accent={RED} stripe={false} bg="rgba(253,250,244,0.98)">
          <div style={{ position: "absolute", left: 24, top: 22, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 3, color: FAINT }}>
            T3 CODE · THREAD 42
          </div>
          <div style={{ position: "absolute", left: 24, top: 52, fontFamily: FONT_STACK, fontSize: 23, fontWeight: 700, color: INK }}>
            Claude 请求执行
          </div>
          <div style={{ position: "absolute", left: 24, top: 96, width: 292, padding: "14px 16px", borderRadius: 10, background: `${BLUE}0E`, fontFamily: MONO_STACK, fontSize: 17, color: INK_SOFT, lineHeight: 1.6 }}>
            npm test
            <div style={{ fontSize: 12, letterSpacing: 1, color: FAINT, marginTop: 4 }}>12 files changed · 2 checks</div>
          </div>
          <div style={{ position: "absolute", left: 24, right: 24, top: 214, height: 62, borderRadius: 13, background: RED, color: "#FBF6EC", fontFamily: MONO_STACK, fontSize: 20, fontWeight: 700, letterSpacing: 3, display: "flex", alignItems: "center", justifyContent: "center" }}>
            APPROVE
          </div>
          <div style={{ position: "absolute", left: 24, right: 24, top: 292, height: 54, borderRadius: 13, border: `1.5px solid ${INK}33`, color: INK_SOFT, fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 3, display: "flex", alignItems: "center", justifyContent: "center" }}>
            DENY
          </div>
          <div style={{ position: "absolute", left: 24, bottom: 16, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 2, color: FAINT }}>
            HOST MACHINE DOES THE WORK
          </div>
        </Card>
      </div>

      <Check x={788} y={630} r={18} t={approve} color={GREEN} />
      <div style={{ position: "absolute", left: 150, top: 1210, fontFamily: MONO_STACK, fontSize: 17, letterSpacing: 3, color: FAINT, opacity: eo(seg(p, 0.5, 0.7)) }}>
        QUEUE A COMMAND · WALK AWAY · APPROVE
      </div>
      </Stage>
    </AbsoluteFill>
  );
};

export default Scene04;
