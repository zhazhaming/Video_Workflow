// Scene08 · 教程第 2 步：选 provider、填 Key、测连通
import React from "react";
import type { GenSceneProps } from "../types";
import { Card, Check, Mono, Paper, RED, Rule, StepBadge, Tag, win } from "./ui";

const PROVIDERS = [
  { name: "OpenAI", sub: "兼容接口", x: 112 },
  { name: "Anthropic", sub: "Claude 系", x: 390 },
  { name: "自定义", sub: "私有端点", x: 668 },
];

const Scene08: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const selectT = win(p, 0.16, 0.32);
  const keyT = win(p, 0.4, 0.57);
  const testT = win(p, 0.62, 0.78);
  const okT = win(p, 0.8, 0.92);

  return (
    <Paper c1={c1} c2={c2} grid={64} gridOpacity={0.06}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        STEP 02 / CONFIGURE MODEL
      </Mono>
      <StepBadge n="02" label="CONFIG" t={win(p, 0.02, 0.16)} x={842} y={298} />

      <Card x={84} y={378} w={912} h={696} t={win(p, 0.02, 0.16)} fill="#FFFDF7">
        <div style={{ padding: "26px 28px 0" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div>
              <Mono size={18} color="rgba(23,20,16,0.44)">ocr config provider</Mono>
              <div style={{ fontSize: 40, fontWeight: 900, marginTop: 4 }}>先给评审员配个脑子</div>
            </div>
            <div style={{ marginLeft: "auto", fontFamily: '"Cascadia Mono", monospace', fontSize: 19, color: "rgba(23,20,16,0.45)", border: "1.5px solid rgba(23,20,16,0.18)", borderRadius: 99, padding: "7px 14px" }}>
              OpenAI / Anthropic compatible
            </div>
          </div>
        </div>

        {/* provider 卡 */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 156, height: 176 }}>
          {PROVIDERS.map((pr, i) => {
            const selected = p > 0.26 + i * 0.02 && i === 0;
            return (
              <div key={pr.name} style={{
                position: "absolute", left: pr.x, top: 0, width: 244, height: 148,
                border: selected ? `2.5px solid ${RED}` : "1.5px solid rgba(23,20,16,0.18)",
                borderRadius: 16, background: selected ? "#FBF2E9" : "rgba(255,253,247,0.6)",
                padding: "20px 18px", opacity: selectT > 0 ? 0.85 + 0.15 * selectT : 0.85,
                boxShadow: selected ? "0 12px 26px rgba(200,69,45,0.12)" : "none",
              }}>
                <Mono size={17} color={selected ? RED : "rgba(23,20,16,0.4)"}>{selected ? "SELECTED" : "PROVIDER"}</Mono>
                <div style={{ fontSize: 31, fontWeight: 900, marginTop: 14 }}>{pr.name}</div>
                <div style={{ fontSize: 19, color: "rgba(23,20,16,0.46)", marginTop: 2 }}>{pr.sub}</div>
                {selected ? <Check x={198} y={18} size={28} t={1} color={RED} /> : null}
              </div>
            );
          })}
        </div>

        {/* Key 输入 */}
        <div style={{ position: "absolute", left: 112, right: 112, top: 372 }}>
          <Mono size={18} color="rgba(23,20,16,0.44)">API KEY</Mono>
          <div style={{ height: 68, marginTop: 8, border: `1.5px solid ${keyT > 0.9 ? RED : "rgba(23,20,16,0.2)"}`, borderRadius: 12, display: "flex", alignItems: "center", padding: "0 18px", background: "#FBF7EE" }}>
            <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 26, letterSpacing: 7, color: "rgba(23,20,16,0.55)" }}>
              {"•".repeat(Math.floor(28 * keyT))}
            </span>
            <span style={{ marginLeft: 8, width: 2, height: 28, background: RED, opacity: keyT > 0 && keyT < 0.95 ? 1 : 0 }} />
          </div>
        </div>

        {/* 测试按钮 */}
        <div style={{ position: "absolute", left: 112, right: 112, top: 500, display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ background: testT > 0.4 ? RED : "#171410", color: "#FFFDF7", borderRadius: 10, padding: "14px 28px", fontSize: 24, fontWeight: 800, opacity: 0.55 + testT * 0.45 }}>
            {testT > 0.55 ? "测试连接中…" : "测试连接"}
          </div>
          <div style={{ flex: 1, height: 8, borderRadius: 9, background: "rgba(23,20,16,0.08)", overflow: "hidden" }}>
            <div style={{ width: `${Math.min(100, testT * 100)}%`, height: "100%", background: testT > 0.6 ? "#2E6B53" : RED }} />
          </div>
          {okT > 0.2 ? <span style={{ color: "#2E6B53", fontSize: 24, fontWeight: 800, opacity: okT }}>✓ 已连通</span> : null}
        </div>

        <div style={{ position: "absolute", left: 112, right: 112, bottom: 22, display: "flex", alignItems: "center" }}>
          <Mono size={18} color="rgba(23,20,16,0.44)">OCR 调用模型时，改动文件会发给该端点</Mono>
          <div style={{ marginLeft: "auto", fontFamily: '"Cascadia Mono", monospace', fontSize: 18, color: RED }}>敏感代码用私有端点 / 先脱敏</div>
        </div>
      </Card>

      <Tag x={676} y={1088} t={okT} color="#2E6B53" rotate={2}>model ready</Tag>
      <Rule x={90} y={1112} w={360} t={win(p, 0.84, 0.96)} color={accent} />
    </Paper>
  );
};

export default Scene08;
