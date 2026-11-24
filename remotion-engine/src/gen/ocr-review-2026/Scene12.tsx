// Scene12 · 问题：通用 Agent 审大改动会漏文件、偷懒、评论位置漂移
import React from "react";
import type { GenSceneProps } from "../types";
import { Card, Mono, Paper, RED, Rule, win } from "./ui";

const FILES = ["UserService.java", "OrderMapper.xml", "AuthFilter.java", "PayHandler.java", "RoleCache.java", "AuditLog.java"];

const Scene12: React.FC<GenSceneProps> = ({ p, c1, c2 }) => {
  const leftT = win(p, 0.04, 0.2);
  const rightT = win(p, 0.3, 0.48);
  const footT = win(p, 0.62, 0.8);

  return (
    <Paper c1={c1} c2={c2} grid={64} gridOpacity={0.06}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        WHY GENERAL AGENTS DRIFT
      </Mono>

      {/* 左：47 个文件只审 3 个 */}
      <Card x={84} y={368} w={500} h={500} t={leftT} fill="#FFFDF7">
        <div style={{ padding: "22px 24px 0" }}>
          <Mono size={18} color="rgba(23,20,16,0.44)">CHANGED FILES</Mono>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 12, marginTop: 2 }}>
            <div style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 78, fontWeight: 900, lineHeight: 1 }}>47</div>
            <div style={{ fontSize: 23, color: "rgba(23,20,16,0.52)", paddingBottom: 8 }}>个文件</div>
          </div>
        </div>
        <div style={{ position: "absolute", left: 24, right: 24, top: 150 }}>
          {FILES.map((f, i) => {
            const open = i < 3;
            return (
              <div key={f} style={{ display: "flex", alignItems: "center", gap: 10, height: 38, borderBottom: "1px solid rgba(23,20,16,0.08)", opacity: open ? 1 : 0.35 }}>
                <span style={{ width: 20, fontFamily: '"Cascadia Mono", monospace', fontSize: 16, color: open ? "#2E6B53" : "rgba(23,20,16,0.4)" }}>{open ? "✓" : "—"}</span>
                <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 17, color: "rgba(23,20,16,0.72)" }}>{f}</span>
                {open ? <span style={{ marginLeft: "auto", fontSize: 15, color: "#2E6B53" }}>已读</span> : null}
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 24, bottom: 20, display: "flex", alignItems: "center", gap: 10, opacity: win(p, 0.18, 0.3) }}>
          <span style={{ width: 12, height: 12, borderRadius: 99, background: RED }} />
          <span style={{ fontSize: 20, color: RED, fontWeight: 800 }}>只展开 3 个，剩下 44 个直接跳过</span>
        </div>
      </Card>

      {/* 右：评论位置漂移 */}
      <Card x={612} y={368} w={384} h={500} t={rightT} fill="#FBF4E9">
        <div style={{ padding: "22px 22px 0" }}>
          <Mono size={18} color="rgba(23,20,16,0.44)">COMMENT POSITION</Mono>
          <div style={{ fontSize: 28, fontWeight: 900, marginTop: 2 }}>报告说在 L12</div>
        </div>
        <div style={{ position: "absolute", left: 22, right: 22, top: 110, background: "#1B1C1A", borderRadius: 12, padding: "12px 14px", fontFamily: '"Cascadia Mono", monospace', fontSize: 15, lineHeight: 1.7, color: "rgba(255,253,247,0.72)" }}>
          <div><span style={{ color: "rgba(255,253,247,0.28)" }}>10</span> public void audit(User user) {"{"}</div>
          <div><span style={{ color: "rgba(255,253,247,0.28)" }}>11</span>   if (user.getRole()...</div>
          <div style={{ color: "rgba(255,253,247,0.3)" }}>…</div>
          <div><span style={{ color: "rgba(255,253,247,0.28)" }}>86</span>   // 真正要审的是这里</div>
          <div style={{ background: "rgba(200,69,45,0.24)", borderLeft: `3px solid ${RED}`, marginLeft: -6, paddingLeft: 6 }}>
            <span style={{ color: "rgba(255,253,247,0.45)" }}>87</span>   user.getRole().equals("admin")
          </div>
        </div>

        {/* 漂移箭头 */}
        <div style={{ position: "absolute", left: 210, top: 74, width: 90, height: 230, opacity: rightT }}>
          <svg width={90} height={230} style={{ overflow: "visible" }}>
            <path d="M44 12 C 10 80, 10 170, 48 218" fill="none" stroke={RED} strokeWidth={2.5} strokeDasharray="7 7" />
            <path d="M36 206 L48 220 L60 206" fill="none" stroke={RED} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ position: "absolute", left: -52, top: 0, fontFamily: '"Cascadia Mono", monospace', fontSize: 16, color: RED, background: "#FFFDF7", border: `1.5px solid ${RED}`, borderRadius: 6, padding: "2px 6px" }}>L12</div>
          <div style={{ position: "absolute", left: 2, top: 194, fontFamily: '"Cascadia Mono", monospace', fontSize: 16, color: RED, background: "#FFFDF7", border: `1.5px solid ${RED}`, borderRadius: 6, padding: "2px 6px" }}>L87</div>
        </div>

        <div style={{ position: "absolute", left: 22, right: 22, bottom: 20, display: "flex", alignItems: "flex-end", gap: 12 }}>
          <div style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 58, fontWeight: 900, color: RED, lineHeight: 1 }}>75</div>
          <div style={{ fontSize: 21, color: "rgba(23,20,16,0.56)", paddingBottom: 6 }}>行偏差<br />够你把注释贴错函数</div>
        </div>
      </Card>

      {/* 底部三宗罪 */}
      <Card x={84} y={918} w={912} h={250} t={footT} fill="rgba(255,253,247,0.72)" shadow={false}>
        <div style={{ position: "absolute", left: 24, top: 22 }}>
          <Mono size={18} color="rgba(23,20,16,0.44)">GENERAL AGENT / THREE FAILURES</Mono>
        </div>
        <div style={{ position: "absolute", left: 24, right: 24, top: 72, display: "flex", gap: 16 }}>
          {["漏文件", "审到一半偷懒", "评论位置飘"].map((s, i) => (
            <div key={s} style={{ flex: 1, height: 120, border: "1.5px solid rgba(23,20,16,0.16)", borderRadius: 12, background: i === 2 ? "#FBF0E5" : "#FFFDF7", padding: "16px 16px", opacity: footT > 0.1 + i * 0.12 ? 1 : 0.25 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <span style={{ width: 24, height: 24, borderRadius: 99, background: "rgba(200,69,45,0.12)", color: RED, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 900 }}>×</span>
                <Mono size={15} color="rgba(23,20,16,0.42)">0{i + 1}</Mono>
              </div>
              <div style={{ fontSize: 25, fontWeight: 800, marginTop: 10 }}>{s}</div>
            </div>
          ))}
        </div>
      </Card>

      <Rule x={90} y={1194} w={420} t={win(p, 0.86, 0.96)} color={RED} />
    </Paper>
  );
};

export default Scene12;
