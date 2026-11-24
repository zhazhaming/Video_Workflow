// Scene02 · 来历：阿里内部两年 → 开源；终端展示内部评审档案
import React from "react";
import type { GenSceneProps } from "../types";
import { Card, Mono, Paper, RED, Rule, Terminal, easeOut, win } from "./ui";

const ROWS = [
  ["years", "2 年"],
  ["developers", "数万"],
  ["defects", "数百万"],
  ["status", "OPEN SOURCE"],
];

const Scene02: React.FC<GenSceneProps> = ({ p, c1, c2 }) => {
  const lineT = win(p, 0.02, 0.28);
  const termT = win(p, 0.12, 0.3);
  const rowsT = win(p, 0.24, 0.66);
  const stampT = win(p, 0.66, 0.82);

  return (
    <Paper c1={c1} c2={c2} grid={72} gridOpacity={0.07}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        ALIBABA INTERNAL → OPEN SOURCE
      </Mono>

      {/* 时间线 */}
      <div style={{ position: "absolute", left: 100, top: 382, width: 860, height: 180 }}>
        <div style={{ position: "absolute", left: 24, right: 24, top: 34, height: 3, background: "rgba(23,20,16,0.16)" }} />
        <div style={{ position: "absolute", left: 24, top: 34, height: 3, width: 812 * easeOut(lineT), background: RED }} />
        <div style={{ position: "absolute", left: 0, top: 20, width: 30, height: 30, borderRadius: 99, background: RED }} />
        <div style={{ position: "absolute", right: 0, top: 20, width: 30, height: 30, borderRadius: 99, background: "#FFFDF7", border: `5px solid ${RED}` }} />
        <div style={{ position: "absolute", left: 0, top: 58 }}>
          <Mono size={18} color="rgba(23,20,16,0.42)">PAST 2 YEARS</Mono>
          <div style={{ fontSize: 74, fontWeight: 900, lineHeight: 1.05, marginTop: 2 }}>内部两年</div>
        </div>
        <div style={{ position: "absolute", right: 0, top: 58, textAlign: "right" }}>
          <Mono size={18} color="rgba(23,20,16,0.42)">NOW</Mono>
          <div style={{ fontSize: 74, fontWeight: 900, lineHeight: 1.05, marginTop: 2 }}>开源</div>
        </div>
      </div>

      {/* 内部档案终端 */}
      <Terminal x={84} y={610} w={912} h={470} t={termT} title="internal review log">
        <div style={{ fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 24, lineHeight: 1.9 }}>
          <div style={{ color: "#8FD3B2" }}>$ <span style={{ color: "#FFFDF7" }}>ocr internal --stats</span></div>
          <div style={{ marginTop: 14 }}>
            {ROWS.map(([k, v], i) => {
              const show = rowsT > i * 0.16;
              return (
                <div key={k} style={{ display: "flex", gap: 20, opacity: show ? 1 : 0.15, color: "rgba(255,253,247,0.72)" }}>
                  <span style={{ width: 180, color: "rgba(255,253,247,0.4)" }}>{k}</span>
                  <span style={{ color: i === 3 ? "#F1C75B" : "#FFFDF7", fontWeight: i === 3 ? 800 : 500 }}>{v}</span>
                </div>
              );
            })}
          </div>
        </div>
      </Terminal>

      {/* 开源印章 */}
      <div style={{
        position: "absolute", right: 70, top: 548, transform: `rotate(-8deg) scale(${1.5 - 0.5 * easeOut(stampT)})`,
        opacity: stampT, border: `5px solid ${RED}`, borderRadius: 12, padding: "8px 18px",
        color: RED, fontFamily: '"Cascadia Mono", monospace', fontSize: 30, fontWeight: 900, letterSpacing: 2,
        background: "rgba(255,253,247,0.88)", boxShadow: "0 12px 24px rgba(200,69,45,0.12)",
      }}>
        OPEN SOURCE
      </div>

      {/* 底部小注 */}
      <Card x={84} y={1118} w={912} h={112} t={win(p, 0.74, 0.9)} fill="rgba(255,253,247,0.62)" shadow={false}>
        <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "0 26px", gap: 34 }}>
          <Mono size={19} color="rgba(23,20,16,0.44)">内部验证</Mono>
          <div style={{ fontSize: 25, fontWeight: 700 }}>数万开发者</div>
          <div style={{ width: 1, height: 30, background: "rgba(23,20,16,0.16)" }} />
          <div style={{ fontSize: 25, fontWeight: 700 }}>数百万缺陷</div>
          <div style={{ marginLeft: "auto", fontFamily: '"Cascadia Mono", monospace', fontSize: 20, color: RED }}>Apache-2.0</div>
        </div>
      </Card>
      <Rule x={90} y={1108} w={420} t={win(p, 0.8, 0.94)} color={RED} />
    </Paper>
  );
};

export default Scene02;
