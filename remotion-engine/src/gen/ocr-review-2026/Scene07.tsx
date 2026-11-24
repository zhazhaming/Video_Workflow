// Scene07 · 教程第 1 步：npm 全局安装，命令叫 ocr
import React from "react";
import type { GenSceneProps } from "../types";
import { Card, Mono, Paper, RED, Rule, StepBadge, Tag, Terminal, win } from "./ui";

const Scene07: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const cmd = "npm i -g @alibaba-group/open-code-review";
  const typeT = win(p, 0.08, 0.46);
  const doneT = win(p, 0.5, 0.64);
  const readyT = win(p, 0.68, 0.86);
  const shown = cmd.slice(0, Math.floor(cmd.length * typeT));

  return (
    <Paper c1={c1} c2={c2} grid={64} gridOpacity={0.065}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        STEP 01 / INSTALL
      </Mono>
      <StepBadge n="01" label="INSTALL" t={win(p, 0.02, 0.16)} x={842} y={298} />

      <Terminal x={84} y={420} w={912} h={470} t={win(p, 0.04, 0.2)} title="terminal — npm">
        <div style={{ fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 23, lineHeight: 1.8 }}>
          <div style={{ color: "#8FD3B2" }}>$ <span style={{ color: "#FFFDF7" }}>{shown}</span><span style={{ color: RED }}>▋</span></div>
          {doneT > 0 ? (
            <div style={{ opacity: doneT, color: "rgba(255,253,247,0.66)", marginTop: 10 }}>
              <span style={{ color: "#8FD3B2" }}>✓</span> added 1 package in 2s
            </div>
          ) : null}
          {readyT > 0 ? (
            <div style={{ opacity: readyT, marginTop: 22 }}>
              <div style={{ color: "#8FD3B2" }}>$ <span style={{ color: "#FFFDF7" }}>ocr</span></div>
              <div style={{ color: "#F1C75B", marginTop: 8, fontSize: 30, fontWeight: 800 }}>OCR ready — code review CLI</div>
              <div style={{ color: "rgba(255,253,247,0.5)", marginTop: 6 }}>review / scan / delegate</div>
            </div>
          ) : null}
        </div>
      </Terminal>

      {/* 安装结果 */}
      <Card x={84} y={938} w={560} h={180} t={win(p, 0.56, 0.7)} fill="#FFFDF7">
        <div style={{ padding: "22px 24px" }}>
          <Mono size={18} color="rgba(23,20,16,0.44)">GLOBAL BIN</Mono>
          <div style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 62, fontWeight: 900, color: RED, lineHeight: 1.05, marginTop: 2 }}>ocr</div>
          <div style={{ fontSize: 20, color: "rgba(23,20,16,0.5)", marginTop: 4 }}>一条命令装完，终端直接可用</div>
        </div>
      </Card>

      <Card x={664} y={938} w={332} h={180} t={win(p, 0.64, 0.78)} fill="rgba(255,253,247,0.7)" shadow={false}>
        <div style={{ padding: "22px 22px" }}>
          <Mono size={18} color="rgba(23,20,16,0.44)">REQUIREMENT</Mono>
          <div style={{ fontSize: 29, fontWeight: 800, marginTop: 8 }}>Git ≥ 2.41</div>
          <div style={{ fontSize: 19, color: "rgba(23,20,16,0.5)", marginTop: 6 }}>diff / 搜索 / 仓库操作都靠它</div>
        </div>
      </Card>

      <div style={{ position: "absolute", left: 88, top: 1150, width: 540, height: 2, background: "rgba(23,20,16,0.13)" }} />
      <div style={{ position: "absolute", left: 88, top: 1166, fontFamily: '"Cascadia Mono", monospace', fontSize: 21, color: "rgba(23,20,16,0.5)" }}>
        @alibaba-group/open-code-review
      </div>
      <Tag x={716} y={1148} t={readyT} color={RED} rotate={3}>装完即用</Tag>
      <Rule x={90} y={1220} w={300} t={win(p, 0.82, 0.94)} color={accent} />
    </Paper>
  );
};

export default Scene07;
