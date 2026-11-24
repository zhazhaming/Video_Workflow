// Scene10 · 结果：JSON 输出接 CI；Apache 2.0 开源
import React from "react";
import type { GenSceneProps } from "../types";
import { Card, Check, Mono, Paper, RED, Rule, Tag, easeOut, win } from "./ui";

const JSON_LINES = [
  ["{", "rgba(255,253,247,0.8)"],
  ["  \"comments\": [", "#F1C75B"],
  ["    {", "rgba(255,253,247,0.6)"],
  ["      \"file\": \"UserService.java\",", "rgba(255,253,247,0.78)"],
  ["      \"line\": 41,", "#8FD3B2"],
  ["      \"rule\": \"NPE\",", "#F1C75B"],
  ["      \"message\": \"possible null\"", "rgba(255,253,247,0.78)"],
  ["    }", "rgba(255,253,247,0.6)"],
  ["  ]", "rgba(255,253,247,0.6)"],
  ["}", "rgba(255,253,247,0.8)"],
];

const Scene10: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const jsonT = win(p, 0.04, 0.22);
  const arrowT = win(p, 0.18, 0.32);
  const ciT = win(p, 0.26, 0.46);
  const licT = win(p, 0.42, 0.6);

  return (
    <Paper c1={c1} c2={c2} grid={64} gridOpacity={0.06}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        OUTPUT / CI / LICENSE
      </Mono>

      {/* JSON */}
      <Card x={84} y={370} w={470} h={548} t={jsonT} fill="#1B1C1A" border="rgba(255,253,247,0.2)">
        <div style={{ height: 58, borderBottom: "1px solid rgba(255,253,247,0.12)", display: "flex", alignItems: "center", padding: "0 20px", gap: 10 }}>
          <span style={{ width: 12, height: 12, borderRadius: 99, background: RED }} />
          <Mono size={19} color="rgba(255,253,247,0.55)">result.json</Mono>
          <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 15, color: "rgba(255,253,247,0.38)", border: "1px solid rgba(255,253,247,0.2)", borderRadius: 5, padding: "1px 6px" }}>sample</span>
          <span style={{ marginLeft: "auto", fontFamily: '"Cascadia Mono", monospace', fontSize: 16, color: "#8FD3B2" }}>--format json</span>
        </div>
        <div style={{ padding: "18px 20px", fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 19, lineHeight: 1.62 }}>
          {JSON_LINES.map(([line, color], i) => (
            <div key={i} style={{ color, opacity: jsonT > i / JSON_LINES.length ? 1 : 0.16 }}>{line}</div>
          ))}
        </div>
      </Card>

      {/* 虚线连接 */}
      <svg width={96} height={60} style={{ position: "absolute", left: 552, top: 570, overflow: "visible", opacity: arrowT }}>
        <path d="M0 30 L82 30" fill="none" stroke={RED} strokeWidth={3} strokeDasharray="8 8" strokeDashoffset={80 * (1 - arrowT)} />
        <path d="M72 20 L86 30 L72 40" fill="none" stroke={RED} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={arrowT} />
      </svg>

      {/* CI */}
      <Card x={646} y={370} w={350} h={310} t={ciT} fill="#FFFDF7">
        <div style={{ padding: "22px 22px 0" }}>
          <Mono size={18} color="rgba(23,20,16,0.44)">PULL REQUEST</Mono>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
            <span style={{ fontSize: 32, fontWeight: 900 }}>PR #128</span>
            <span style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 17, color: "#2E6B53", border: "1px solid rgba(46,107,83,0.4)", borderRadius: 99, padding: "3px 9px" }}>OPEN</span>
          </div>
        </div>
        <div style={{ position: "absolute", left: 22, right: 22, top: 116, borderTop: "1px solid rgba(23,20,16,0.12)", paddingTop: 16 }}>
          {[
            ["OCR code review", "passed", "#2E6B53"],
            ["unit tests", "passed", "#2E6B53"],
            ["merge gate", "blocked until review", "#A66A1E"],
          ].map(([name, status, color], i) => (
            <div key={name} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 13, opacity: ciT > 0.3 + i * 0.12 ? 1 : 0.3 }}>
              <span style={{ width: 22, height: 22, borderRadius: 99, background: i === 2 ? "rgba(166,106,30,0.12)" : "rgba(46,107,83,0.12)", color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>{i === 2 ? "!" : "✓"}</span>
              <div style={{ fontSize: 19, fontWeight: 700 }}>{name}</div>
            </div>
          ))}
        </div>
        <Check x={8} y={260} size={30} t={ciT} color="#2E6B53" />
        <div style={{ position: "absolute", left: 46, bottom: 16, fontSize: 18, color: "rgba(23,20,16,0.52)", opacity: ciT }}>required check</div>
      </Card>

      {/* License */}
      <Card x={646} y={716} w={350} h={202} t={licT} fill="#FBF2E7">
        <div style={{ padding: "22px 22px" }}>
          <Mono size={18} color="rgba(23,20,16,0.44)">LICENSE</Mono>
          <div style={{ fontSize: 38, fontWeight: 900, color: RED, marginTop: 2 }}>Apache 2.0</div>
          <div style={{ fontSize: 20, color: "rgba(23,20,16,0.56)", marginTop: 6 }}>商用、修改、分发都友好</div>
          <div style={{ marginTop: 14, fontFamily: '"Cascadia Mono", monospace', fontSize: 16, color: "rgba(23,20,16,0.48)", lineHeight: 1.4 }}>
            github.com/<br />alibaba/open-code-review
          </div>
        </div>
      </Card>

      <Tag x={92} y={952} t={jsonT} color={RED} rotate={-2}>结构化输出</Tag>
      <div style={{ position: "absolute", left: 92, top: 1012, width: 440, height: 3, background: "rgba(23,20,16,0.16)" }}>
        <div style={{ width: `${100 * easeOut(arrowT)}%`, height: "100%", background: RED }} />
      </div>
      <div style={{ position: "absolute", left: 92, top: 1030, fontFamily: '"Cascadia Mono", monospace', fontSize: 19, color: "rgba(23,20,16,0.48)" }}>
        machine-readable · agent-friendly
      </div>

      <div style={{ position: "absolute", left: 90, top: 1204, opacity: licT }}>
        <Mono size={21} color="rgba(23,20,16,0.5)">GitHub Actions · GitLab CI · Gerrit · Session Viewer</Mono>
      </div>
      <Rule x={90} y={1250} w={430} t={win(p, 0.88, 0.98)} color={accent} />
    </Paper>
  );
};

export default Scene10;
