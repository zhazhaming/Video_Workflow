// Scene11 · 收尾：你会先拿它审哪个仓库？
import React from "react";
import type { GenSceneProps } from "../types";
import { Card, Mono, Paper, RED, Rule, Tag, backOut, clamp01, win } from "./ui";

const OPTIONS = [
  { title: "老项目", sub: "先 scan 一遍", n: "01" },
  { title: "新 PR", sub: "合并前 review", n: "02" },
  { title: "团队 CI", sub: "自动卡住高风险", n: "03" },
];

const Scene11: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const qT = win(p, 0.02, 0.2);
  const cardsT = win(p, 0.24, 0.52);
  const ctaT = win(p, 0.66, 0.84);

  return (
    <Paper c1={c1} c2={c2} grid={64} gridOpacity={0.07}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        YOUR TURN / PICK A REPO
      </Mono>

      <div style={{ position: "absolute", left: 84, right: 84, top: 374, opacity: clamp01(qT * 2) }}>
        <div style={{ fontSize: 26, color: RED, fontFamily: '"Cascadia Mono", monospace', letterSpacing: 3, marginBottom: 8 }}>START SMALL. SHIP SAFER.</div>
        <div style={{ fontSize: 84, fontWeight: 900, lineHeight: 1.1, letterSpacing: -2 }}>先审哪个<br />仓库？</div>
        <div style={{ width: 620 * qT, height: 8, background: RED, marginTop: 16 }} />
      </div>

      <div style={{ position: "absolute", left: 84, top: 720, width: 912, display: "flex", gap: 22 }}>
        {OPTIONS.map((o, i) => {
          const t = win(p, 0.24 + i * 0.08, 0.42 + i * 0.08);
          return (
            <div key={o.title} style={{
              width: 289, height: 286, background: "#FFFDF7", border: "1.5px solid rgba(23,20,16,0.18)", borderRadius: 18,
              padding: "22px 20px", position: "relative",
              opacity: clamp01(t * 2.5), transform: `translateY(${(1 - backOut(t)) * 30}px)`,
              boxShadow: "0 16px 34px rgba(23,20,16,0.1)",
            }}>
              <Mono size={18} color="rgba(23,20,16,0.4)">{o.n}</Mono>
              <div style={{ fontSize: 40, fontWeight: 900, marginTop: 20 }}>{o.title}</div>
              <div style={{ fontSize: 22, color: "rgba(23,20,16,0.54)", marginTop: 6 }}>{o.sub}</div>
              <div style={{ position: "absolute", left: 20, right: 20, bottom: 18, height: 7, background: "rgba(23,20,16,0.08)", borderRadius: 8 }}>
                <div style={{ width: `${(55 + i * 18) * clamp01(t)}%`, height: "100%", background: i === 0 ? "#245C5A" : i === 1 ? RED : "#A66A1E", borderRadius: 8 }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* 评论气泡 */}
      <div style={{ position: "absolute", left: 84, top: 1090, width: 540, height: 120, opacity: ctaT, transform: `translateY(${(1 - ctaT) * 18}px)` }}>
        <div style={{ background: "#171410", color: "#FFFDF7", borderRadius: "22px 22px 22px 6px", padding: "18px 24px", display: "inline-flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 38, height: 38, borderRadius: 99, background: RED, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 900 }}>?</div>
          <div style={{ fontSize: 26, fontWeight: 700 }}>评论区告诉我，你选哪个</div>
        </div>
      </div>

      <div style={{ position: "absolute", left: 84, top: 1246, opacity: win(p, 0.8, 0.94) }}>
        <Mono size={19} color="rgba(23,20,16,0.5)">github.com/alibaba/open-code-review</Mono>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <span style={{ fontSize: 18, padding: "4px 10px", border: "1.5px solid rgba(23,20,16,0.18)", borderRadius: 99 }}>Apache 2.0</span>
          <span style={{ fontSize: 18, padding: "4px 10px", border: "1.5px solid rgba(23,20,16,0.18)", borderRadius: 99 }}>免费</span>
        </div>
      </div>

      <Tag x={742} y={1144} t={ctaT} color={RED} rotate={3}>OPEN SOURCE</Tag>
      <Rule x={90} y={1218} w={300} t={win(p, 0.84, 0.96)} color={accent} />
    </Paper>
  );
};

export default Scene11;
