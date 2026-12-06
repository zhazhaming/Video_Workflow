// Scene01 · 开场：标题 + 5 张真实截图墙 + 5 个 Skill 速览。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../types";
import { FONT_STACK, MONO_STACK } from "../../dv/atmosphere";
import { Bg, MUTED, Shot, Source, WHITE, YELLOW, easeOut, win } from "./ui-dark";

const ROWS = [
  ["01", "find-skills", "466 万", "sk-find.png"],
  ["02", "HyperFrames", "170 万", "sk-hyper.png"],
  ["03", "frontend-design", "120 万", "sk-frontend.png"],
  ["04", "文档四件套", "4 个", "sk-docx.png"],
  ["05", "Caveman", "65.9 万", "sk-caveman.png"],
];

const Scene01: React.FC<GenSceneProps> = ({ p, c1, c2 }) => {
  const t = win(p, 0, 0.08);
  return (
    <AbsoluteFill style={{ fontFamily: FONT_STACK }}>
      <Bg c1={c1} c2={c2} />
      <div style={{ position: "absolute", left: 72, top: 250, opacity: t }}>
        <div style={{ fontSize: 30, letterSpacing: 6, color: MUTED }}>SKILL 榜 · 2026-12</div>
        <div style={{ fontSize: 78, fontWeight: 900, color: WHITE, lineHeight: 1.1, marginTop: 18 }}>
          市面上最火的
          <br />
          <span style={{ color: YELLOW }}>5 个 Skill</span>
        </div>
        <div style={{ fontFamily: MONO_STACK, fontSize: 24, color: "rgba(245,241,232,0.4)", marginTop: 18 }}>
          skills.sh 安装量 · GitHub 星数
        </div>
      </div>

      {/* 五张真实网页缩略图 */}
      {ROWS.map(([no, , , img], i) => (
        <React.Fragment key={no}>
          <Shot
            src={`pic/projects/dsh-skill-report-2026/${img}`}
            t={win(p, 0.04 + i * 0.045, 0.16 + i * 0.045)}
            x={72 + i * 188}
            y={596}
            w={176}
            h={150}
            radius={10}
            bar={false}
            zoom={0.04}
            pos="50% 8%"
          />
        </React.Fragment>
      ))}

      {ROWS.map(([no, name, num], i) => {
        const k = win(p, 0.1 + i * 0.05, 0.22 + i * 0.05);
        return (
          <div key={name} style={{ position: "absolute", left: 72, top: 790 + i * 74, width: 936, opacity: easeOut(k), transform: `translateX(${(1 - easeOut(k)) * 30}px)` }}>
            <div style={{ fontFamily: MONO_STACK, fontSize: 34, color: YELLOW, fontWeight: 900, width: 78, display: "inline-block" }}>{no}</div>
            <div style={{ fontFamily: FONT_STACK, fontSize: 36, fontWeight: 800, color: WHITE, display: "inline-block" }}>{name}</div>
            <div style={{ fontFamily: MONO_STACK, fontSize: 34, color: MUTED, float: "right", marginTop: 2 }}>{num}</div>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: -12, height: 2, background: "rgba(245,241,232,0.12)" }} />
          </div>
        );
      })}
      <Source text="来源：skills.sh / GitHub / OneClickSkills · 采集 2026-12-05" t={p} y={1190} />
    </AbsoluteFill>
  );
};

export default Scene01;
