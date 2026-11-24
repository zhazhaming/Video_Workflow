// Scene04 · 证据：200 个真实 PR；同模型下 F1 更高、token 约 1/9
import React from "react";
import type { GenSceneProps } from "../types";
import { Card, Mono, Paper, RED, Rule, easeOut, win } from "./ui";

const LANGS = ["Java", "Go", "Python", "TS", "C++", "C#", "PHP", "Rust", "Ruby", "JS"];

const Scene04: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const tilesT = win(p, 0.04, 0.46);
  const barsT = win(p, 0.36, 0.64);
  const tokenT = win(p, 0.58, 0.8);

  return (
    <Paper c1={c1} c2={c2} grid={64} gridOpacity={0.06}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        AACR-BENCH / REAL PULL REQUESTS
      </Mono>

      <div style={{ position: "absolute", left: 84, top: 348 }}>
        <div style={{ fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 154, fontWeight: 900, lineHeight: 0.9, letterSpacing: -6 }}>200</div>
        <div style={{ fontSize: 32, fontWeight: 800, marginTop: 2 }}>个真实 PR</div>
        <Mono size={20} color="rgba(23,20,16,0.46)" style={{ marginTop: 4 }}>50 repos · 10 languages</Mono>
      </div>

      {/* 200 个 PR 小方块 */}
      <div style={{ position: "absolute", left: 92, top: 598, width: 404, height: 208 }}>
        {Array.from({ length: 200 }, (_, i) => {
          const row = Math.floor(i / 20);
          const col = i % 20;
          const on = i < Math.round(200 * easeOut(tilesT));
          return (
            <div
              key={i}
              style={{
                position: "absolute", left: col * 20, top: row * 20, width: 16, height: 16,
                borderRadius: 2, background: on ? (i % 11 === 0 ? RED : "rgba(23,20,16,0.7)") : "rgba(23,20,16,0.1)",
                transform: `scale(${on ? 1 : 0.7})`,
              }}
            />
          );
        })}
      </div>

      {/* 语言 chips */}
      <div style={{ position: "absolute", left: 92, top: 844, width: 430, display: "flex", flexWrap: "wrap", gap: 8 }}>
        {LANGS.map((l, i) => (
          <div key={l} style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 19, padding: "6px 10px", border: "1.5px solid rgba(23,20,16,0.2)", borderRadius: 8, opacity: p > 0.12 + i * 0.02 ? 1 : 0.35 }}>
            {l}
          </div>
        ))}
      </div>

      {/* 对比卡 */}
      <Card x={574} y={356} w={418} h={642} t={win(p, 0.1, 0.28)} fill="#FFFDF7">
        <div style={{ padding: "24px 24px 0" }}>
          <Mono size={18} color="rgba(23,20,16,0.44)">SAME MODEL / VS GENERAL AGENT</Mono>
          <div style={{ fontSize: 31, fontWeight: 900, marginTop: 4 }}>官方基准</div>
        </div>

        <div style={{ position: "absolute", left: 24, right: 24, top: 106 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 21, color: "rgba(23,20,16,0.56)" }}>
            <span>F1</span>
            <span style={{ color: RED, fontWeight: 800 }}>更高</span>
          </div>
          <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              ["通用 Agent", 0.64, "rgba(23,20,16,0.26)"],
              ["Open Code Review", 1.0, RED],
            ].map(([name, v, color]) => (
              <div key={String(name)}>
                <div style={{ fontSize: 19, color: "rgba(23,20,16,0.58)", marginBottom: 5 }}>{name}</div>
                <div style={{ height: 24, background: "rgba(23,20,16,0.06)", borderRadius: 4 }}>
                  <div style={{ height: "100%", width: `${Number(v) * 100 * easeOut(barsT)}%`, background: String(color), borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <Rule x={24} y={318} w={368} t={win(p, 0.44, 0.58)} color="rgba(23,20,16,0.16)" />

        <div style={{ position: "absolute", left: 24, right: 24, top: 346 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 21, color: "rgba(23,20,16,0.56)" }}>
            <span>TOKEN 消耗</span>
            <span style={{ color: RED, fontWeight: 800 }}>约 1/9</span>
          </div>
          <div style={{ marginTop: 16, display: "flex", alignItems: "flex-end", gap: 14 }}>
            <div style={{ width: 116 }}>
              <div style={{ height: 150, width: 74, background: "rgba(23,20,16,0.16)", borderRadius: 4, transformOrigin: "bottom", transform: `scaleY(${easeOut(tokenT)})` }} />
              <div style={{ fontSize: 18, color: "rgba(23,20,16,0.5)", marginTop: 8 }}>通用</div>
            </div>
            <div style={{ width: 92 }}>
              <div style={{ height: 34, width: 58, background: RED, borderRadius: 4, transformOrigin: "bottom", transform: `scaleY(${easeOut(tokenT)})` }} />
              <div style={{ fontSize: 18, color: RED, marginTop: 8, fontWeight: 800 }}>OCR</div>
            </div>
          </div>
          <div style={{ position: "absolute", right: 20, top: 106, fontFamily: '"Cascadia Mono", monospace', fontSize: 64, fontWeight: 900, color: RED, opacity: tokenT, lineHeight: 1 }}>1/9</div>
          <div style={{ position: "absolute", right: 24, top: 174, fontSize: 17, color: "rgba(23,20,16,0.45)", opacity: tokenT }}>tokens</div>
        </div>

        <div style={{ position: "absolute", left: 24, right: 24, bottom: 18, fontSize: 18, lineHeight: 1.4, color: "rgba(23,20,16,0.46)" }}>
          1505 个标注问题 · 80+ 工程师交叉复核
        </div>
      </Card>

      <div style={{ position: "absolute", left: 94, top: 1160, opacity: win(p, 0.8, 0.94) }}>
        <Mono size={20} color="rgba(23,20,16,0.5)">50 repos · 200 PRs · 10 languages · 1505 annotated issues</Mono>
      </div>
      <div style={{ position: "absolute", left: 94, top: 1202, width: 360, height: 8, background: RED, opacity: 0.8 * win(p, 0.86, 0.96) }} />
    </Paper>
  );
};

export default Scene04;
