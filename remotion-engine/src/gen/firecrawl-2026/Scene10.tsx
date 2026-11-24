// Scene10 · 上手：装 Node → 一条初始化命令 → 抓文档站 → 接进 AI
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import {
  Arrow,
  Chip,
  FAINT,
  FileCard,
  GREEN,
  INK,
  INK_SOFT,
  Label,
  Paper,
  Rule,
  Stage,
  eo,
  seg,
} from "./ui";

const CMD1 = "$ npx -y firecrawl-cli@latest init --all --browser";
const CMD2 = "$ npx -y firecrawl-cli@latest crawl https://docs.xxx.com --limit 50";
const TOOLS = ["Claude", "Cursor", "ChatGPT", "NotebookLM"];

const Scene10: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const enter = eo(seg(p, 0, 0.08));
  const t1 = eo(seg(p, 0.04, 0.28));
  const t2 = eo(seg(p, 0.3, 0.58));
  const steps = eo(seg(p, 0.5, 0.72));
  const files = eo(seg(p, 0.28, 0.48));
  const tools = eo(seg(p, 0.4, 0.58));

  return (
    <AbsoluteFill>
      <Paper c1={c1} c2={c2} accent={accent} />
      <Stage>
        <Label text="HOW TO START" x={140} y={286} color={INK_SOFT} opacity={enter} />
        <Label text="NODE → INIT → CRAWL" x={940} y={286} align="right" color={FAINT} opacity={enter} />
        <Rule x={140} y={318} w={260} color={accent} progress={enter} opacity={0.7} />

        {/* 终端 */}
        <div
          style={{
            position: "absolute",
            left: 140,
            top: 392,
            width: 800,
            height: 312,
            borderRadius: 12,
            background: "#1E232B",
            border: `1.5px solid ${INK}33`,
            boxShadow: `0 24px 52px ${INK}26`,
            opacity: enter,
            transform: `translateY(${(1 - enter) * 16}px)`,
            overflow: "hidden",
          }}
        >
          <div style={{ height: 44, borderBottom: "1px solid #FFFFFF14", display: "flex", alignItems: "center", padding: "0 16px", gap: 8 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 8, height: 8, borderRadius: 50, background: i === 0 ? accent : "#FFFFFF2A" }} />
            ))}
            <div style={{ marginLeft: 8, fontFamily: '"JetBrains Mono",monospace', fontSize: 12, letterSpacing: 2, color: "#FFFFFF88" }}>TERMINAL</div>
            <div style={{ marginLeft: "auto", fontFamily: '"JetBrains Mono",monospace', fontSize: 11, color: "#FFFFFF55" }}>Node 22+</div>
          </div>
          <div style={{ padding: "26px 24px", fontFamily: '"JetBrains Mono",monospace', fontSize: 17, lineHeight: 2.1, color: "#FFFFFFCC", whiteSpace: "nowrap" }}>
            <div>
              {CMD1.slice(0, Math.max(1, Math.round(CMD1.length * t1)))}
              <span style={{ opacity: t1 < 1 ? 0.9 : 0, color: accent }}>▍</span>
            </div>
            <div style={{ color: t2 > 0 ? "#FFFFFFAA" : "transparent" }}>
              {CMD2.slice(0, Math.max(0, Math.round(CMD2.length * t2)))}
              <span style={{ opacity: t2 > 0 && t2 < 1 ? 0.9 : 0, color: accent }}>▍</span>
            </div>
            <div style={{ marginTop: 8, fontSize: 13, color: "#FFFFFF66", letterSpacing: 1 }}>运行后按提示登录，免费额度每月 1000 页</div>
          </div>
        </div>

        {/* 文件与 AI 工具 */}
        <div style={{ position: "absolute", left: 140, top: 748, opacity: files }}>
          <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 15, color: INK_SOFT, letterSpacing: 2, marginBottom: 8 }}>抓下来的 pages/*.md</div>
          <FileCard x={0} y={0} i={0} text="guide-01.md" t={files} />
        </div>

        <div style={{ position: "absolute", left: 140, top: 860, display: "flex", alignItems: "center", gap: 8, opacity: tools }}>
          <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 14, color: INK_SOFT, marginRight: 4 }}>接进：</div>
          {TOOLS.map((t, i) => (
            <div
              key={t}
              style={{
                padding: "7px 12px",
                borderRadius: 7,
                background: `${GREEN}0E`,
                border: `1px solid ${GREEN}33`,
                fontFamily: '"JetBrains Mono",monospace',
                fontSize: 13,
                color: INK,
                opacity: clamp01(tools - i * 0.08),
                transform: `translateY(${(1 - clamp01(tools - i * 0.08)) * 8}px)`,
              }}
            >
              {t}
            </div>
          ))}
        </div>

        <div style={{ position: "absolute", left: 700, top: 792, width: 240, opacity: files }}>
          <div style={{ fontFamily: '"Noto Sans SC",sans-serif', fontSize: 14, color: FAINT, lineHeight: 1.6 }}>
            上传给 AI，<br />它就能回答文档里的细节。
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

export default Scene10;
