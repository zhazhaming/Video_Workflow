// Scene03 · 机制：确定性流水线 + Agent；结果必须落到具体行
import React from "react";
import type { GenSceneProps } from "../types";
import { Arrow, Card, Check, Dot, Mono, Paper, RED, Rule, Tag, easeOut, win } from "./ui";

const STEPS = [
  ["01", "选文件", "只审该审的"],
  ["02", "按关联打包", "同组文件同上下文"],
  ["03", "细粒度配规则", "NPE / 并发 / XSS"],
  ["04", "定位 + 反思", "评论贴到行"],
];

const Scene03: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const leftT = win(p, 0.02, 0.18);
  const agentT = win(p, 0.28, 0.46);
  const resultT = win(p, 0.56, 0.74);

  return (
    <Paper c1={c1} c2={c2} grid={64} gridOpacity={0.065}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        HYBRID ARCHITECTURE / WHY IT LANDS ON A LINE
      </Mono>

      {/* 左：确定性流水线 */}
      <Card x={84} y={370} w={402} h={520} t={leftT} bar accent={accent}>
        <div style={{ padding: "26px 26px 0 30px" }}>
          <Mono size={19} color="rgba(23,20,16,0.46)">DETERMINISTIC</Mono>
          <div style={{ fontSize: 38, fontWeight: 900, marginTop: 4 }}>确定性流水线</div>
        </div>
        <div style={{ position: "absolute", left: 57, top: 148, bottom: 34, width: 3, background: "rgba(23,20,16,0.12)" }} />
        {STEPS.map(([n, label, sub], i) => {
          const on = p > 0.04 + i * 0.1;
          return (
            <div key={n} style={{ position: "absolute", left: 30, right: 18, top: 140 + i * 88, display: "flex", gap: 16, alignItems: "flex-start", opacity: on ? 1 : 0.35 }}>
              <div style={{ width: 44, height: 44, borderRadius: 99, background: on ? RED : "rgba(23,20,16,0.14)", color: on ? "#FFFDF7" : "rgba(23,20,16,0.56)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: '"Cascadia Mono", monospace', fontSize: 18, fontWeight: 800, flex: "0 0 auto" }}>
                {n}
              </div>
              <div>
                <div style={{ fontSize: 27, fontWeight: 800, lineHeight: 1.1 }}>{label}</div>
                <div style={{ fontSize: 19, color: "rgba(23,20,16,0.5)", marginTop: 4 }}>{sub}</div>
              </div>
              {on ? <Check x={300} y={8} size={26} t={1} color={accent} /> : null}
            </div>
          );
        })}
      </Card>

      <Arrow x={488} y={560} len={24} t={win(p, 0.32, 0.42)} color={RED} />

      {/* 右：Agent */}
      <Card x={522} y={370} w={470} h={402} t={agentT} fill="#FBF5E9">
        <div style={{ padding: "26px 26px 0" }}>
          <Mono size={19} color="rgba(23,20,16,0.46)">TOOL-USING AGENT</Mono>
          <div style={{ fontSize: 46, fontWeight: 900, marginTop: 4 }}>Agent</div>
          <div style={{ fontSize: 21, color: "rgba(23,20,16,0.56)", marginTop: 4 }}>动态决定看什么、查多深</div>
        </div>
        <div style={{ position: "absolute", left: 26, right: 26, top: 166, display: "flex", flexWrap: "wrap", gap: 10 }}>
          {["读完整文件", "搜代码库", "看关联改动", "跨文件推断"].map((s, i) => (
            <div key={s} style={{ border: "1.5px solid rgba(23,20,16,0.2)", borderRadius: 99, padding: "9px 15px", fontSize: 21, background: "#FFFDF7", opacity: p > 0.34 + i * 0.04 ? 1 : 0.3 }}>
              {s}
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 26, right: 26, bottom: 22, display: "flex", alignItems: "center", gap: 10 }}>
          <Dot x={0} y={10} size={10} color={RED} opacity={0.55 + 0.45 * Math.sin(p * 20)} />
          <Mono size={19} color="rgba(23,20,16,0.48)">context retrieval · bounded</Mono>
        </div>
      </Card>

      {/* 下：行级评论 */}
      <Card x={84} y={930} w={912} h={344} t={resultT} fill="#1B1C1A" border="rgba(255,253,247,0.2)">
        <div style={{ padding: "22px 26px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Mono size={19} color="rgba(255,253,247,0.5)">src/main/java/UserService.java</Mono>
            <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 18, color: "#F1C75B", border: "1px solid rgba(241,199,91,0.5)", padding: "2px 8px", borderRadius: 6 }}>DIFF</span>
            <span style={{ marginLeft: "auto", fontFamily: '"Cascadia Mono", monospace', fontSize: 18, color: "#8FD3B2" }}>review complete</span>
          </div>
          <Rule x={0} y={56} w={850} t={win(p, 0.62, 0.78)} color="rgba(255,253,247,0.16)" />
          <div style={{ marginTop: 22, fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 23, lineHeight: 1.9, color: "rgba(255,253,247,0.78)" }}>
            <div style={{ display: "flex", gap: 16 }}><span style={{ width: 28, color: "rgba(255,253,247,0.3)" }}>40</span><span>public void audit(User user) {"{"}</span></div>
            <div style={{ display: "flex", gap: 16, background: "rgba(200,69,45,0.18)", borderLeft: `4px solid ${RED}`, marginLeft: -8, paddingLeft: 8 }}>
              <span style={{ width: 28, color: "rgba(255,253,247,0.45)" }}>41</span>
              <span><span style={{ color: RED }}>-</span> if (user.getRole().equals("admin")) {"{"}</span>
            </div>
            <div style={{ display: "flex", gap: 16 }}><span style={{ width: 28, color: "rgba(255,253,247,0.3)" }}>42</span><span style={{ color: "rgba(255,253,247,0.42)" }}>　　audit.log(user.getId());</span></div>
          </div>
        </div>
        <div style={{ position: "absolute", right: 24, top: 92, width: 368, background: "#FFFDF7", border: `2px solid ${RED}`, borderRadius: 14, padding: "16px 18px", transform: `translateY(${(1 - easeOut(win(p, 0.68, 0.84))) * 20}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 19, color: RED, fontWeight: 800 }}>L41 · NPE</span>
            <span style={{ fontSize: 18, color: "rgba(23,20,16,0.46)" }}>高置信</span>
          </div>
          <div style={{ fontSize: 22, lineHeight: 1.45, marginTop: 8 }}>user.getRole() 可能为空，先判空再比较。</div>
        </div>
      </Card>

      <Tag x={688} y={858} t={win(p, 0.76, 0.9)} color={RED} rotate={2}>精确到行</Tag>
      <div style={{ position: "absolute", left: 90, top: 1292, opacity: win(p, 0.8, 0.92) }}>
        <Mono size={21} color="rgba(23,20,16,0.5)">file selection × rule matching × line locating</Mono>
      </div>
    </Paper>
  );
};

export default Scene03;
