// Scene05 · 代价：像门卫一样先挡噪音；精度优先，接受多一点漏报
import React from "react";
import type { GenSceneProps } from "../types";
import { Card, Dot, Mono, Paper, RED, Rule, Tag, clamp01, easeOut, win } from "./ui";

const Scene05: React.FC<GenSceneProps> = ({ p, c1, c2 }) => {
  const gateT = win(p, 0.04, 0.22);
  const noiseT = win(p, 0.18, 0.46);
  const passT = win(p, 0.5, 0.68);
  const stampT = win(p, 0.72, 0.88);

  return (
    <Paper c1={c1} c2={c2} grid={64} gridOpacity={0.06}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        TRADE-OFF / PRECISION OVER NOISE
      </Mono>

      {/* 左：噪音进 */}
      <Card x={84} y={386} w={382} h={560} t={gateT} fill="rgba(255,253,247,0.7)">
        <div style={{ padding: "24px 24px 0" }}>
          <Mono size={19} color="rgba(23,20,16,0.46)">INCOMING</Mono>
          <div style={{ fontSize: 34, fontWeight: 900, marginTop: 2 }}>一堆可疑点</div>
        </div>
        <div style={{ position: "absolute", left: 24, right: 24, top: 126 }}>
          {Array.from({ length: 9 }, (_, i) => {
            const y = i * 44;
            const blocked = noiseT > 0.55;
            return (
              <div key={i} style={{ position: "relative", height: 40, borderBottom: "1px solid rgba(23,20,16,0.09)", display: "flex", alignItems: "center", gap: 10, opacity: 0.25 + noiseT * 0.75 }}>
                <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 17, color: "rgba(23,20,16,0.4)", width: 42 }}>L{41 + i}</span>
                <div style={{ flex: 1, height: 9, borderRadius: 99, background: "rgba(23,20,16,0.12)" }} />
                <Dot x={0} y={0} size={13} color={blocked ? "rgba(200,69,45,0.32)" : RED} opacity={blocked ? 0.4 : 1} />
                {blocked ? <span style={{ color: RED, fontSize: 24, fontWeight: 900 }}>×</span> : null}
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 24, bottom: 18, fontFamily: '"Cascadia Mono", monospace', fontSize: 18, color: "rgba(23,20,16,0.46)" }}>
          低置信 / 重复 / 风格噪音
        </div>
      </Card>

      {/* 中：门 */}
      <div style={{ position: "absolute", left: 500, top: 352, width: 184, height: 620, opacity: gateT }}>
        <div style={{ position: "absolute", left: 0, top: 32, width: 14, height: 560, background: "#171410", borderRadius: 4 }} />
        <div style={{ position: "absolute", right: 0, top: 32, width: 14, height: 560, background: "#171410", borderRadius: 4 }} />
        <div style={{ position: "absolute", left: -14, top: 12, width: 212, height: 24, background: RED, borderRadius: 4 }} />
        <div style={{ position: "absolute", left: 18, right: 18, top: 58, bottom: 40, border: "2px dashed rgba(23,20,16,0.26)", borderRadius: 6 }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 248, textAlign: "center", fontFamily: '"Cascadia Mono", monospace', fontSize: 24, fontWeight: 900, letterSpacing: 6, color: RED, transform: "rotate(-90deg)" }}>
          REVIEW GATE
        </div>
        <div style={{ position: "absolute", left: 50, top: 210 }}>
          <svg width={84} height={96} viewBox="0 0 84 96">
            <path d="M42 5 L77 19 L77 47 C77 70 62 85 42 92 C22 85 7 70 7 47 L7 19 Z" fill="#FFFDF7" stroke="#171410" strokeWidth={4} />
            <path d="M26 48 L38 60 L61 34" fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp01(passT)} />
          </svg>
        </div>
      </div>

      {/* 右：真问题出 */}
      <Card x={710} y={386} w={286} h={560} t={passT} fill="#FFFDF7">
        <div style={{ padding: "24px 22px 0" }}>
          <Mono size={19} color="rgba(23,20,16,0.46)">OUTPUT</Mono>
          <div style={{ fontSize: 34, fontWeight: 900, marginTop: 2 }}>少量真问题</div>
        </div>
        <div style={{ position: "absolute", left: 22, right: 22, top: 126, display: "flex", flexDirection: "column", gap: 16 }}>
          {["空指针", "并发风险", "SQL 注入"].map((s, i) => (
            <div key={s} style={{ border: `1.5px solid ${i === 2 ? "rgba(23,20,16,0.18)" : RED}`, borderRadius: 12, padding: "14px 14px", opacity: passT > 0.25 + i * 0.12 ? 1 : 0.25 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Dot x={0} y={0} size={9} color={i === 2 ? "rgba(23,20,16,0.3)" : RED} />
                <Mono size={17} color="rgba(23,20,16,0.45)">L{41 + i * 8}</Mono>
              </div>
              <div style={{ fontSize: 23, fontWeight: 800, marginTop: 5 }}>{s}</div>
              <div style={{ fontSize: 17, color: "rgba(23,20,16,0.45)", marginTop: 2 }}>{i === 2 ? "低置信，先不报" : "高置信，贴到行"}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* 天平 */}
      <Card x={84} y={1004} w={912} h={214} t={win(p, 0.58, 0.76)} fill="rgba(255,253,247,0.72)" shadow={false}>
        <div style={{ position: "absolute", left: 28, top: 26, display: "flex", alignItems: "center", gap: 16 }}>
          <Mono size={19} color="rgba(23,20,16,0.46)">TUNING</Mono>
          <div style={{ fontSize: 27, fontWeight: 800 }}>宁可少报，不制造噪音</div>
        </div>
        <div style={{ position: "absolute", left: 430, top: 62, width: 400, height: 3, background: "#171410", transform: `rotate(${-7 * easeOut(stampT)}deg)`, transformOrigin: "center" }} />
        <div style={{ position: "absolute", left: 590, top: 30, width: 2, height: 60, background: "#171410" }} />
        <div style={{ position: "absolute", left: 512, top: 88, fontFamily: '"Cascadia Mono", monospace', fontSize: 21, color: RED, fontWeight: 800 }}>精度</div>
        <div style={{ position: "absolute", left: 768, top: 88, fontFamily: '"Cascadia Mono", monospace', fontSize: 21, color: "rgba(23,20,16,0.52)" }}>召回</div>
        <div style={{ position: "absolute", left: 28, bottom: 22, fontFamily: '"Cascadia Mono", monospace', fontSize: 19, color: "rgba(23,20,16,0.44)" }}>
          代价：漏报会多一点 · 适合怕被噪音淹没的团队
        </div>
      </Card>

      <Tag x={612} y={934} t={stampT} color={RED} rotate={-4}>精度优先</Tag>
      <Rule x={90} y={978} w={360} t={win(p, 0.82, 0.96)} color={RED} />
    </Paper>
  );
};

export default Scene05;
