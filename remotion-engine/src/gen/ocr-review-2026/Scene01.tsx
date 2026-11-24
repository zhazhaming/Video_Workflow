// Scene01 · 钩子：51,188 星 vs 它不是写代码的；代码进模型的代价
import React from "react";
import type { GenSceneProps } from "../types";
import { Arrow, Card, Dot, INK, Mono, Paper, RED, Rule, Tag, easeOut, win } from "./ui";

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2, accent, seed }) => {
  const contrastT = win(p, 0.16, 0.36);
  const modelT = win(p, 0.58, 0.76);
  const counter = "51,188";
  const tick = Math.round(51188 * easeOut(win(p, 0.02, 0.22)));

  return (
    <Paper c1={c1} c2={c2} grid={72} gridOpacity={0.08}>
      <Mono size={22} color="rgba(23,20,16,0.52)" style={{ position: "absolute", left: 108, top: 312, letterSpacing: 5 }}>
        GITHUB / OPEN SOURCE
      </Mono>

      {/* 首帧事件：大星数 */}
      <div style={{ position: "absolute", left: 100, top: 356, width: 650 }}>
        <div style={{ fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 150, fontWeight: 900, color: "#171410", letterSpacing: -7, lineHeight: 0.92 }}>
          {counter}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10 }}>
          <div style={{ width: 16, height: 16, background: RED, transform: "rotate(45deg)" }} />
          <Mono size={25} color="rgba(23,20,16,0.62)" style={{ letterSpacing: 2 }}>GitHub stars · 2026.11</Mono>
        </div>
        <Rule x={0} y={196} w={520} t={win(p, 0.05, 0.28)} color={RED} />
      </div>

      {/* 仓库卡 */}
      <Card x={714} y={340} w={274} h={330} rotate={1.4} t={win(p, 0.02, 0.2)} fill="#FFFDF7">
        <div style={{ padding: "22px 22px 0" }}>
          <Mono size={19} color="rgba(23,20,16,0.48)">alibaba /</Mono>
          <div style={{ fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 29, fontWeight: 800, lineHeight: 1.18, marginTop: 8 }}>
            open-code-<br />review
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 18, flexWrap: "wrap" }}>
            <span style={{ fontSize: 19, padding: "4px 10px", border: "1.5px solid rgba(23,20,16,0.22)", borderRadius: 99 }}>Apache 2.0</span>
            <span style={{ fontSize: 19, padding: "4px 10px", border: "1.5px solid rgba(23,20,16,0.22)", borderRadius: 99 }}>Go</span>
          </div>
        </div>
        <div style={{ position: "absolute", right: 18, bottom: 8, fontSize: 82, color: RED, lineHeight: 1 }}>★</div>
      </Card>

      {/* 反差：写代码被划掉，审代码亮起 */}
      <div style={{ position: "absolute", left: 100, top: 774, width: 912, display: "flex", alignItems: "center", gap: 20, opacity: contrastT }}>
        <div style={{ width: 360, height: 168, background: "rgba(255,253,247,0.55)", border: "1.5px dashed rgba(23,20,16,0.26)", borderRadius: 16, padding: "22px 24px", position: "relative" }}>
          <Mono size={21} color="rgba(23,20,16,0.42)">WRITE CODE</Mono>
          <div style={{ fontSize: 34, fontWeight: 800, marginTop: 12, color: "rgba(23,20,16,0.38)" }}>写代码</div>
          <div style={{ position: "absolute", left: 20, right: 20, top: 80, height: 4, background: RED, transform: "rotate(-7deg)", opacity: 0.85 }} />
          <div style={{ position: "absolute", right: 22, top: 20, fontFamily: '"Cascadia Mono", monospace', fontSize: 38, color: RED, fontWeight: 900 }}>×</div>
        </div>
        <Arrow x={392} y={82} len={62} t={win(p, 0.3, 0.44)} color={RED} />
        <div style={{ width: 400, height: 168, background: "#FFFDF7", border: `2px solid ${RED}`, borderRadius: 16, padding: "22px 24px", boxShadow: "0 16px 34px rgba(200,69,45,0.14)" }}>
          <Mono size={21} color={RED}>REVIEW CODE</Mono>
          <div style={{ fontSize: 34, fontWeight: 900, marginTop: 12 }}>审代码</div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <span style={{ background: "#E7F0E9", color: "#2E6B53", fontFamily: '"Cascadia Mono", monospace', fontSize: 19, padding: "3px 9px", borderRadius: 6 }}>+ 12</span>
            <span style={{ background: "#F3E2DC", color: RED, fontFamily: '"Cascadia Mono", monospace', fontSize: 19, padding: "3px 9px", borderRadius: 6 }}>- 3</span>
            <span style={{ fontSize: 19, color: "rgba(23,20,16,0.52)", paddingTop: 3 }}>line-level</span>
          </div>
        </div>
      </div>

      {/* 代价：代码行流向模型 */}
      <div style={{ position: "absolute", left: 100, top: 1004, width: 912, height: 214, opacity: 0.28 + modelT * 0.72 }}>
        <Card x={0} y={0} w={440} h={162} t={modelT} fill="rgba(255,253,247,0.72)" shadow={false}>
          <div style={{ padding: "18px 22px" }}>
            <Mono size={18} color="rgba(23,20,16,0.46)">YOUR DIFF</Mono>
            {["if (user.getRole()", "    .equals(\"admin\")) {", "  audit.log(user.getId());"].map((s, i) => (
              <div key={i} style={{ display: "flex", gap: 9, marginTop: 4, fontFamily: '"Cascadia Mono", monospace', fontSize: 17, color: i === 0 ? INK : "rgba(23,20,16,0.56)" }}>
                <span style={{ color: "rgba(23,20,16,0.25)", width: 18 }}>{40 + i}</span>
                <span style={{ color: i === 0 ? RED : "rgba(23,20,16,0.5)" }}>{i === 0 ? "!" : " "}</span>
                <span>{s}</span>
              </div>
            ))}
          </div>
        </Card>
        <Arrow x={470} y={78} len={100} t={win(p, 0.64, 0.76)} color={RED} />
        <div style={{ position: "absolute", left: 612, top: 2, width: 280, height: 158, borderRadius: 18, border: "2px solid #171410", background: "#F1E8D8", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <Mono size={46} color={INK} style={{ fontWeight: 900 }}>LLM</Mono>
          <div style={{ fontSize: 21, color: "rgba(23,20,16,0.56)", marginTop: 4 }}>model endpoint</div>
          <Dot x={246} y={18} size={14} color={RED} opacity={0.55 + 0.45 * Math.sin(p * 18)} />
        </div>
      </div>

      <Tag x={548} y={1180} t={win(p, 0.7, 0.84)} color={RED} rotate={3}>CODE IN → REVIEW OUT</Tag>
    </Paper>
  );
};

export default Scene01;
