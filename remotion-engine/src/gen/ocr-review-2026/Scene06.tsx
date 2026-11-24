// Scene06 · 三个使用场景：合并前 / 老仓库 / CI
import React from "react";
import type { GenSceneProps } from "../types";
import { Card, Check, Mono, Paper, RED, Rule, easeOut, win } from "./ui";

const SCENES = [
  {
    n: "01",
    title: "合并前",
    sub: "审这次改动",
    cmd: "ocr review",
    color: RED,
  },
  {
    n: "02",
    title: "老仓库",
    sub: "全量扫一遍",
    cmd: "ocr scan",
    color: "#245C5A",
  },
  {
    n: "03",
    title: "CI",
    sub: "自动卡 PR",
    cmd: "ocr review --format json",
    color: "#A66A1E",
  },
];

const Scene06: React.FC<GenSceneProps> = ({ p, c1, c2 }) => {
  const headT = win(p, 0.02, 0.16);

  return (
    <Paper c1={c1} c2={c2} grid={64} gridOpacity={0.06}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        THREE PLACES IT EARNS ITS KEEP
      </Mono>

      {SCENES.map((s, i) => {
        const t = win(p, 0.04 + i * 0.14, 0.2 + i * 0.14);
        const active = p > 0.08 + i * 0.14;
        return (
          <Card key={s.n} x={84} y={366 + i * 266} w={912} h={232} t={t} bar accent={s.color}>
            <div style={{ position: "absolute", left: 28, top: 24, display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 22, fontWeight: 900, color: s.color }}>{s.n}</div>
              <div style={{ fontSize: 40, fontWeight: 900 }}>{s.title}</div>
              <div style={{ fontSize: 26, color: "rgba(23,20,16,0.5)", marginTop: 8 }}>{s.sub}</div>
            </div>
            <div style={{ position: "absolute", left: 28, top: 112, display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ color: "rgba(23,20,16,0.32)", fontFamily: '"Cascadia Mono", monospace', fontSize: 25 }}>$</span>
              <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 25, fontWeight: 700 }}>{s.cmd}</span>
            </div>
            <div style={{ position: "absolute", left: 28, top: 168, display: "flex", gap: 8 }}>
              {i === 0 ? (
                <>
                  <span style={{ background: "#E7F0E9", color: "#2E6B53", fontFamily: '"Cascadia Mono", monospace', fontSize: 18, padding: "3px 9px", borderRadius: 5 }}>+ 12</span>
                  <span style={{ background: "#F3E2DC", color: RED, fontFamily: '"Cascadia Mono", monospace', fontSize: 18, padding: "3px 9px", borderRadius: 5 }}>- 3</span>
                  <span style={{ fontSize: 18, color: "rgba(23,20,16,0.45)", paddingTop: 3 }}>只看本次变更</span>
                </>
              ) : i === 1 ? (
                <>
                  <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 18, color: "#245C5A" }}>src/</span>
                  <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 18, color: "rgba(23,20,16,0.42)" }}>internal/</span>
                  <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 18, color: "rgba(23,20,16,0.42)" }}>pkg/</span>
                  <span style={{ fontSize: 18, color: "rgba(23,20,16,0.45)", paddingTop: 1 }}>没 diff 也能审</span>
                </>
              ) : (
                <>
                  <span style={{ border: "1.5px solid rgba(23,20,16,0.2)", borderRadius: 6, padding: "2px 9px", fontFamily: '"Cascadia Mono", monospace', fontSize: 18 }}>PR #128</span>
                  <span style={{ color: "#2E6B53", fontSize: 18, paddingTop: 2 }}>✓ review required</span>
                </>
              )}
            </div>

            {/* 右侧小示意 */}
            <div style={{ position: "absolute", right: 28, top: 50, width: 292, height: 132, opacity: 0.4 + t * 0.6 }}>
              {i === 0 ? (
                <div style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 17, lineHeight: 1.7, color: "rgba(23,20,16,0.6)" }}>
                  <div><span style={{ color: "#2E6B53" }}>+</span> if (user != null) {"{"}</div>
                  <div style={{ background: "rgba(200,69,45,0.1)", borderLeft: `3px solid ${RED}`, paddingLeft: 8 }}><span style={{ color: RED }}>!</span> +  checkRole(user)</div>
                  <div><span style={{ color: "#2E6B53" }}>+</span> {"}"}</div>
                  <div style={{ marginTop: 8, color: RED }}>L41 · 1 comment</div>
                </div>
              ) : i === 1 ? (
                <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 120 }}>
                  {[54, 92, 70, 112, 86, 126, 96].map((h, k) => (
                    <div key={k} style={{ width: 26, height: h * easeOut(t), background: k === 5 ? "#245C5A" : "rgba(23,20,16,0.18)", borderRadius: 3 }} />
                  ))}
                  <div style={{ marginLeft: 10, fontFamily: '"Cascadia Mono", monospace', fontSize: 17, color: "rgba(23,20,16,0.48)" }}>whole repo</div>
                </div>
              ) : (
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 99, background: "#E7F0E9", display: "flex", alignItems: "center", justifyContent: "center", color: "#2E6B53", fontSize: 26 }}>✓</div>
                    <div>
                      <div style={{ fontSize: 22, fontWeight: 800 }}>检查通过</div>
                      <div style={{ fontSize: 17, color: "rgba(23,20,16,0.45)" }}>阻断高风险合并</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 12, height: 8, background: "rgba(23,20,16,0.08)", borderRadius: 9 }}>
                    <div style={{ width: `${80 * easeOut(t)}%`, height: "100%", background: "#A66A1E", borderRadius: 9 }} />
                  </div>
                </div>
              )}
            </div>
            <Check x={842} y={26} size={34} t={active ? 1 : 0} color={s.color} />
          </Card>
        );
      })}

      <div style={{ position: "absolute", left: 88, top: 1192, display: "flex", alignItems: "center", gap: 16, opacity: headT }}>
        <div style={{ width: 46, height: 3, background: RED }} />
        <Mono size={21} color="rgba(23,20,16,0.52)">个人 / 接老项目 / 团队流水线，三档都能用</Mono>
      </div>
      <Rule x={90} y={1180} w={420} t={win(p, 0.75, 0.9)} color={RED} />
    </Paper>
  );
};

export default Scene06;
