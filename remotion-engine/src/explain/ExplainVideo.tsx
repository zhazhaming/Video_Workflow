// ExplainVideo：10 镜“工作流证据”样片。屏幕/文件/波形/时间线/成品网格 + 全句字幕。
import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  getInputProps,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const MONO = '"Consolas","SFMono-Regular","Menlo",monospace';
const SANS = '"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif';
const BG = "#07090D";
const PANEL = "#0E141C";
const PANEL2 = "#121A24";
const LINE = "rgba(255,255,255,0.10)";
const TEXT = "#F2F5F9";
const SUB = "#8A96A8";
const GREEN = "#7CFFB2";
const PURPLE = "#A78BFA";
const RED = "#E23A2E";
const AMBER = "#FFC857";

type Caption = { text: string; start: number; dur: number };
type Shot = {
  id: string;
  kind: string;
  kicker: string;
  title: string;
  durationSec: number;
  captions: Caption[];
};
type Props = {
  title: string;
  accent: string;
  composition: string;
  voice?: { src: string; volume: number } | null;
  bgm?: { src: string; volume: number } | null;
  wave?: number[] | null;
  totalSec?: number | null;
  shots: Shot[];
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const seg = (t: number, a: number, b: number) => clamp((t - a) / Math.max(0.0001, b - a));

export const SAMPLE_EXPLAIN: Props = {
  title: "我一天做 5 条口播的流水线",
  accent: GREEN,
  composition: "ExplainVideo",
  wave: Array.from({ length: 240 }, (_, i) => 0.2 + 0.6 * Math.abs(Math.sin(i * 0.7))),
  totalSec: 56,
  shots: [
    { id: "x01", kind: "tasks", kicker: "结果", title: "一下午，5 条", durationSec: 5.2, captions: [{ text: "一下午，5 条口播全部出完。", start: 0.45, dur: 2.4 }] },
  ],
};

const GridBg: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <AbsoluteFill
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.028) 1px, transparent 1px)",
        backgroundSize: "72px 72px",
        opacity: 0.8,
      }}
    />
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(70% 45% at 50% 18%, rgba(124,255,178,0.08) 0%, transparent 70%), radial-gradient(50% 40% at 90% 90%, rgba(167,139,250,0.07) 0%, transparent 70%)",
      }}
    />
  </AbsoluteFill>
);

const Window: React.FC<{
  title: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
  accent?: string;
}> = ({ title, children, style, accent = GREEN }) => (
  <div
    style={{
      position: "absolute",
      background: "linear-gradient(180deg, rgba(18,26,36,0.96) 0%, rgba(10,15,22,0.98) 100%)",
      border: `1px solid ${LINE}`,
      borderRadius: 10,
      boxShadow: "0 30px 80px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.05)",
      overflow: "hidden",
      ...style,
    }}
  >
    <div
      style={{
        height: 42,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 16px",
        borderBottom: `1px solid ${LINE}`,
        background: "rgba(255,255,255,0.02)",
      }}
    >
      <div style={{ display: "flex", gap: 7 }}>
        {[RED, AMBER, GREEN].map((c) => (
          <span key={c} style={{ width: 8, height: 8, borderRadius: 99, background: c, opacity: 0.8 }} />
        ))}
      </div>
      <div style={{ fontFamily: MONO, fontSize: 13, letterSpacing: "0.12em", color: SUB }}>{title}</div>
      <div style={{ width: 32, height: 2, background: accent, opacity: 0.8 }} />
    </div>
    {children}
  </div>
);

const Kicker: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = SUB }) => (
  <div style={{ fontFamily: MONO, fontSize: 17, letterSpacing: "0.24em", textTransform: "uppercase", color }}>
    {children}
  </div>
);

const Big: React.FC<{ children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties }> = ({
  children,
  size = 96,
  color = TEXT,
  style,
}) => (
  <div
    style={{
      fontFamily: SANS,
      fontWeight: 800,
      fontSize: size,
      lineHeight: 0.96,
      letterSpacing: "-0.04em",
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

const Tag: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = GREEN }) => (
  <span
    style={{
      display: "inline-block",
      fontFamily: MONO,
      fontSize: 12,
      letterSpacing: "0.14em",
      color: BG,
      background: color,
      padding: "3px 8px",
      borderRadius: 3,
      fontWeight: 700,
    }}
  >
    {children}
  </span>
);

const CaptionBar: React.FC<{ shot: Shot; accent: string }> = ({ shot, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const active = shot.captions.find((c) => t >= c.start - 0.12 && t < c.start + c.dur + 0.35);
  if (!active) return null;
  const inP = easeOut(seg(t, active.start - 0.12, active.start + 0.18));
  const parts = active.text.split(/(\d+(?:\.\d+)?%?)/g);
  return (
    <div
      style={{
        position: "absolute",
        left: 90,
        right: 90,
        bottom: 118,
        opacity: inP,
        transform: `translateY(${(1 - inP) * 14}px)`,
        zIndex: 20,
      }}
    >
      <div
        style={{
          background: "rgba(5,7,11,0.82)",
          borderLeft: `4px solid ${accent}`,
          border: `1px solid ${LINE}`,
          borderLeftWidth: 4,
          borderRadius: 6,
          padding: "18px 24px",
          fontFamily: SANS,
          fontSize: 42,
          lineHeight: 1.45,
          fontWeight: 700,
          color: TEXT,
          textShadow: "0 2px 12px rgba(0,0,0,0.6)",
        }}
      >
        {parts.map((p, i) =>
          /^\d/.test(p) ? (
            <span key={i} style={{ color: accent }}>
              {p}
            </span>
          ) : (
            <span key={i}>{p}</span>
          ),
        )}
      </div>
    </div>
  );
};

const TopBar: React.FC = () => (
  <>
    <div style={{ position: "absolute", left: 72, top: 54, display: "flex", alignItems: "center", gap: 14 }}>
      <span style={{ width: 10, height: 10, background: GREEN }} />
      <Kicker color={TEXT}>WK48 / PRODUCTION LOG</Kicker>
    </div>
    <div style={{ position: "absolute", right: 72, top: 58, fontFamily: MONO, fontSize: 15, letterSpacing: "0.16em", color: SUB }}>
      TAKE 10 · 56s
    </div>
    <div style={{ position: "absolute", left: 72, right: 72, top: 92, height: 1, background: LINE }} />
  </>
);

const Page: React.FC<{ n: number }> = ({ n }) => (
  <div style={{ position: "absolute", right: 72, bottom: 56, fontFamily: MONO, fontSize: 14, letterSpacing: "0.18em", color: SUB }}>
    {String(n).padStart(2, "0")} / 10
  </div>
);

/* ---------------- scenes ---------------- */

const Tasks: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = clamp((frame / fps) / shot.durationSec);
  const rows = [
    ["01", "选题锁稿", "DONE", "08:10"],
    ["02", "文案确认", "DONE", "08:42"],
    ["03", "配音生成", "DONE", "09:18"],
    ["04", "剪辑画面", "DONE", "10:05"],
    ["05", "导出成片", "DONE", "10:41"],
  ];
  return (
    <>
      <div style={{ position: "absolute", left: 72, top: 170 }}>
        <Kicker>{shot.kicker} / BATCH 05</Kicker>
        <Big size={104} style={{ marginTop: 12 }}>
          一下午，5 条
        </Big>
        <div style={{ marginTop: 14, fontFamily: SANS, fontSize: 30, color: SUB }}>不是手快，是顺序对。</div>
      </div>
      <div style={{ position: "absolute", right: 72, top: 172, textAlign: "right" }}>
        <Kicker color={GREEN}>ALL CLEAR</Kicker>
        <div style={{ fontFamily: MONO, fontSize: 44, color: TEXT, marginTop: 8 }}>04:12:36</div>
      </div>

      <Window title="TASKS / 2026-11-30" style={{ left: 72, top: 420, width: 936, height: 760 }}>
        <div style={{ padding: "22px 26px" }}>
          {rows.map((r, i) => {
            const e = easeOut(seg(p, 0.02 + i * 0.025, 0.14 + i * 0.025));
            return (
              <div
                key={r[0]}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  height: 106,
                  borderBottom: `1px solid ${LINE}`,
                  opacity: e,
                  transform: `translateX(${(1 - e) * 24}px)`,
                }}
              >
                <span style={{ fontFamily: MONO, fontSize: 22, color: SUB, width: 40 }}>{r[0]}</span>
                <span style={{ fontFamily: SANS, fontSize: 30, fontWeight: 700, color: TEXT, flex: 1 }}>{r[1]}</span>
                <span style={{ fontFamily: MONO, fontSize: 15, color: SUB }}>{r[3]}</span>
                <span style={{ fontFamily: MONO, fontSize: 14, color: GREEN, border: `1px solid ${GREEN}55`, padding: "4px 8px", borderRadius: 3 }}>
                  {r[2]}
                </span>
              </div>
            );
          })}
          <div style={{ marginTop: 24, display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ flex: 1, height: 8, background: "rgba(255,255,255,0.08)", borderRadius: 4, overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${easeOut(seg(p, 0.1, 0.7)) * 100}%`,
                  background: `linear-gradient(90deg, ${GREEN}, ${PURPLE})`,
                }}
              />
            </div>
            <span style={{ fontFamily: MONO, fontSize: 18, color: GREEN }}>100%</span>
          </div>
        </div>
      </Window>
      <div style={{ position: "absolute", left: 72, top: 1230, width: 936, display: "flex", gap: 16 }}>
        {[["5 / 5", "DONE"], ["0", "REWRITES"], ["04:12", "BATCH"]].map(([v, l]) => (
          <div key={l} style={{ flex: 1, borderTop: `1px solid ${LINE}`, paddingTop: 14 }}>
            <div style={{ fontFamily: SANS, fontSize: 38, fontWeight: 800, color: TEXT }}>{v}</div>
            <div style={{ fontFamily: MONO, fontSize: 12, color: SUB, letterSpacing: "0.14em" }}>{l}</div>
          </div>
        ))}
      </div>
    </>
  );
};

const Pipeline: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = clamp((frame / fps) / shot.durationSec);
  const steps = [
    ["01", "锁稿", "5 个题目先写死", GREEN],
    ["02", "配音", "12 句，2 分 13 秒", PURPLE],
    ["03", "剪辑", "画面跟着配音走", AMBER],
  ];
  return (
    <>
      <div style={{ position: "absolute", left: 72, top: 180 }}>
        <Kicker>{shot.kicker} / PIPELINE</Kicker>
        <Big size={92} style={{ marginTop: 12 }}>
          三步，每步只做一次
        </Big>
      </div>
      {steps.map((s, i) => {
        const e = easeOut(seg(p, 0.08 + i * 0.14, 0.24 + i * 0.14));
        const x = 72 + i * 312;
        return (
          <React.Fragment key={s[0]}>
            <div
              style={{
                position: "absolute",
                left: x,
                top: 560,
                width: 280,
                height: 330,
                background: PANEL,
                border: `1px solid ${LINE}`,
                borderRadius: 10,
                padding: "26px 24px",
                opacity: e,
                transform: `translateY(${(1 - e) * 28}px)`,
                boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontFamily: MONO, fontSize: 20, color: SUB }}>{s[0]}</span>
                <span style={{ width: 9, height: 9, borderRadius: 99, background: s[3] as string }} />
              </div>
              <div style={{ fontFamily: SANS, fontSize: 44, fontWeight: 800, color: TEXT, marginTop: 20 }}>{s[1]}</div>
              <div style={{ fontFamily: SANS, fontSize: 22, color: SUB, marginTop: 12, lineHeight: 1.5 }}>{s[2]}</div>
              <div style={{ marginTop: 26, height: 3, width: `${e * 100}%`, background: s[3] as string }} />
            </div>
            {i < 2 && (
              <div style={{ position: "absolute", left: x + 282, top: 700, width: 28, height: 2, background: LINE }}>
                <div style={{ position: "absolute", right: -2, top: -3, width: 8, height: 8, borderTop: `2px solid ${SUB}`, borderRight: `2px solid ${SUB}`, transform: "rotate(45deg)" }} />
              </div>
            )}
          </React.Fragment>
        );
      })}
      <div style={{ position: "absolute", left: 72, top: 980, fontFamily: MONO, fontSize: 18, color: SUB, letterSpacing: "0.12em" }}>
        ONE PASS / NO REWORK
      </div>
      <div style={{ position: "absolute", left: 72, top: 1060, width: 936, background: PANEL, border: `1px solid ${LINE}`, borderRadius: 8, padding: "22px 24px", display: "flex", justifyContent: "space-between" }}>
        {["内容变", "工序不变", "0 返工"].map((t, i) => (
          <div key={t} style={{ fontFamily: SANS, fontSize: 26, color: i === 2 ? GREEN : TEXT }}>
            <span style={{ fontFamily: MONO, fontSize: 13, color: SUB, marginRight: 12 }}>0{i + 1}</span>{t}
          </div>
        ))}
      </div>
    </>
  );
};

const Lock: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = clamp((frame / fps) / shot.durationSec);
  const files = ["script.json", "plan.json", "voice/", "renders/", "editorial.json"];
  const lines = ["一下午，5 条口播全部出完。", "不是手快，是顺序对。", "三步：锁稿、配音、剪辑。"];
  return (
    <>
      <div style={{ position: "absolute", left: 72, top: 170 }}>
        <Kicker>{shot.kicker} / LOCK SCRIPT</Kicker>
        <Big size={92} style={{ marginTop: 12 }}>
          锁稿：5 个题目先写死
        </Big>
      </div>
      <Window title="PROJECT / wk48" style={{ left: 72, top: 420, width: 360, height: 700 }}>
        <div style={{ padding: "20px 18px" }}>
          <div style={{ fontFamily: MONO, fontSize: 14, color: SUB, marginBottom: 12 }}>backend/storage/projects/</div>
          {files.map((f, i) => {
            const e = easeOut(seg(p, 0.08 + i * 0.06, 0.2 + i * 0.06));
            return (
              <div key={f} style={{ display: "flex", alignItems: "center", gap: 10, height: 60, opacity: e, fontFamily: MONO, fontSize: 17, color: i === 0 ? GREEN : TEXT }}>
                <span style={{ color: i === 0 ? GREEN : SUB }}>{i === 0 ? "●" : "○"}</span>
                {f}
              </div>
            );
          })}
        </div>
      </Window>
      <Window title="script.json / LOCKED" style={{ left: 470, top: 420, width: 538, height: 700 }} accent={RED}>
        <div style={{ padding: "22px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <Tag color={RED}>LOCKED</Tag>
            <span style={{ fontFamily: MONO, fontSize: 13, color: SUB }}>NO EDIT AFTER THIS</span>
          </div>
          {lines.map((l, i) => {
            const e = easeOut(seg(p, 0.15 + i * 0.12, 0.3 + i * 0.12));
            return (
              <div key={i} style={{ display: "flex", gap: 12, marginBottom: 18, opacity: e, fontFamily: MONO, fontSize: 17, color: TEXT, lineHeight: 1.6 }}>
                <span style={{ color: SUB }}>{String(i + 1).padStart(2, "0")}</span>
                <span>{l}</span>
                <span style={{ marginLeft: "auto", color: GREEN }}>✓</span>
              </div>
            );
          })}
          <div style={{ marginTop: 30, borderTop: `1px solid ${LINE}`, paddingTop: 16, fontFamily: MONO, fontSize: 13, color: SUB }}>
            status: sealed · 0 rewrites
          </div>
        </div>
      </Window>
    </>
  );
};

const Voice: React.FC<{ shot: Shot; wave: number[]; shotStart: number; totalSec: number }> = ({ shot, wave, shotStart, totalSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = clamp((frame / fps) / shot.durationSec);
  const play = clamp((shotStart + frame / fps) / Math.max(0.1, totalSec));
  return (
    <>
      <div style={{ position: "absolute", left: 72, top: 170, width: 936 }}>
        <Kicker>{shot.kicker} / VOICE TRACK</Kicker>
        <Big size={70} style={{ marginTop: 12 }}>
          配音：机器念完，<br />时长就定了
        </Big>
      </div>
      <Window title="WAVEFORM / track.wav" style={{ left: 72, top: 420, width: 936, height: 430 }}>
        <div style={{ position: "relative", height: 340, padding: "26px 24px", display: "flex", alignItems: "center", gap: 2 }}>
          {wave.map((v, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                height: `${Math.max(6, v * 100)}%`,
                background: i / wave.length <= play ? `linear-gradient(180deg, ${GREEN}, ${GREEN}66)` : "rgba(255,255,255,0.14)",
                borderRadius: 2,
                opacity: i / wave.length <= play ? 0.95 : 0.55,
              }}
            />
          ))}
          <div style={{ position: "absolute", left: `${play * 100}%`, top: 20, bottom: 20, width: 2, background: RED, boxShadow: `0 0 18px ${RED}` }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "0 24px 18px", fontFamily: MONO, fontSize: 14, color: SUB }}>
          <span>00:00</span>
          <span style={{ color: GREEN }}>12 句 / 2:13</span>
          <span>{Math.floor(totalSec / 60)}:{String(Math.round(totalSec % 60)).padStart(2, "0")}</span>
        </div>
      </Window>
      <div style={{ position: "absolute", left: 72, top: 900, width: 936, display: "flex", gap: 16 }}>
        {["12 句", "2:13", "0 次重录"].map((t, i) => (
          <div key={t} style={{ flex: 1, background: PANEL, border: `1px solid ${LINE}`, borderRadius: 8, padding: "18px 20px" }}>
            <div style={{ fontFamily: MONO, fontSize: 13, color: SUB, letterSpacing: "0.14em" }}>{["SENTENCES", "DURATION", "REWRITES"][i]}</div>
            <div style={{ fontFamily: SANS, fontSize: 40, fontWeight: 800, color: i === 2 ? GREEN : TEXT, marginTop: 8 }}>{t}</div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 72, top: 1060, width: 936, background: PANEL, border: `1px solid ${LINE}`, borderRadius: 8, padding: "22px 24px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 28px" }}>
        <div style={{ gridColumn: "1/-1" }}><Kicker>SCRIPT / SEALED</Kicker></div>
        {["一下午，5 条口播全部出完。", "不是手快，是顺序对。", "三步：锁稿、配音、剪辑。", "每步只做一次，后面不返工。"].map((l, i) => (
          <div key={i} style={{ display: "flex", gap: 10, fontFamily: MONO, fontSize: 16, color: i === 0 ? GREEN : SUB, lineHeight: 1.6 }}>
            <span>{String(i + 1).padStart(2, "0")}</span><span>{l}</span>
          </div>
        ))}
      </div>
    </>
  );
};

const Timeline: React.FC<{ shot: Shot; wave: number[]; shotStart: number; totalSec: number }> = ({ shot, wave, shotStart, totalSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = clamp((frame / fps) / shot.durationSec);
  const play = clamp((shotStart + frame / fps) / Math.max(0.1, totalSec));
  const tracks = [
    ["画面", GREEN, [[0, 0.35], [0.4, 0.25], [0.7, 0.3]]],
    ["字幕", PURPLE, [[0.05, 0.9]]],
    ["配音", AMBER, [[0.02, 0.96]]],
    ["BGM", "#5B8DEF", [[0, 1]]],
  ] as const;
  return (
    <>
      <div style={{ position: "absolute", left: 72, top: 170 }}>
        <Kicker>{shot.kicker} / TIMELINE</Kicker>
        <Big size={92} style={{ marginTop: 12 }}>
          剪辑：画面跟着配音走
        </Big>
      </div>
      <Window title="TIMELINE / auto-cut" style={{ left: 72, top: 420, width: 936, height: 800 }}>
        <div style={{ padding: "24px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 13, color: SUB, marginBottom: 14 }}>
            <span>00:00</span><span>00:30</span><span>01:00</span>
          </div>
          {tracks.map((tr, i) => (
            <div key={tr[0]} style={{ display: "flex", alignItems: "center", gap: 16, height: 116, borderTop: i ? `1px solid ${LINE}` : "none" }}>
              <div style={{ width: 72, fontFamily: MONO, fontSize: 15, color: SUB }}>{tr[0]}</div>
              <div style={{ flex: 1, position: "relative", height: 56, background: "rgba(255,255,255,0.035)", borderRadius: 6 }}>
                {tr[2].map((c, j) => (
                  <div
                    key={j}
                    style={{
                      position: "absolute",
                      left: `${c[0] * 100}%`,
                      width: `${c[1] * 100}%`,
                      top: 6,
                      bottom: 6,
                      background: `${tr[1]}33`,
                      border: `1px solid ${tr[1]}88`,
                      borderRadius: 4,
                      opacity: easeOut(seg(p, 0.08 + i * 0.08 + j * 0.03, 0.22 + i * 0.08)),
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
          <div style={{ position: "absolute", left: `calc(72px + 88px + ${play * 100}% * 0.0)`, top: 0 }} />
          <div style={{ position: "absolute", left: `${16 + play * 80}%`, top: 24, bottom: 24, width: 2, background: RED, opacity: 0.9 }} />
          <div style={{ position: "absolute", right: 24, bottom: 18, display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontFamily: MONO, fontSize: 14, color: SUB }}>RENDER</span>
            <span style={{ fontFamily: MONO, fontSize: 26, color: GREEN }}>100%</span>
          </div>
        </div>
      </Window>
      <div style={{ position: "absolute", left: 72, top: 1080, fontFamily: MONO, fontSize: 18, color: SUB, letterSpacing: "0.12em" }}>
        SUBTITLES ARE TIMED TO THE VOICE · NO MANUAL SYNC
      </div>
    </>
  );
};

const Rework: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = clamp((frame / fps) / shot.durationSec);
  const left = ["改稿", "重录", "重剪", "再改"];
  const right = ["锁稿", "配音", "剪辑", "出片"];
  return (
    <>
      <div style={{ position: "absolute", left: 72, top: 170 }}>
        <Kicker>{shot.kicker} / REWORK COST</Kicker>
        <Big size={92} style={{ marginTop: 12 }}>
          老办法最贵的是返工
        </Big>
      </div>
      <div style={{ position: "absolute", left: 72, top: 430, width: 448, height: 640, background: "rgba(226,58,46,0.06)", border: `1px solid ${RED}55`, borderRadius: 10, padding: "24px 24px" }}>
        <Tag color={RED}>OLD / LOOP</Tag>
        <div style={{ marginTop: 28 }}>
          {left.map((t, i) => (
            <div key={t} style={{ display: "flex", alignItems: "center", gap: 14, height: 92, opacity: easeOut(seg(p, 0.08 + i * 0.08, 0.2 + i * 0.08)) }}>
              <span style={{ fontFamily: MONO, fontSize: 18, color: RED }}>↻</span>
              <span style={{ fontFamily: SANS, fontSize: 30, color: TEXT }}>{t}</span>
              {i < left.length - 1 && <span style={{ marginLeft: "auto", color: RED, fontFamily: MONO }}>→</span>}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 20, fontFamily: MONO, fontSize: 14, color: RED }}>TIME LOST / NO END</div>
      </div>
      <div style={{ position: "absolute", left: 560, top: 430, width: 448, height: 640, background: "rgba(124,255,178,0.06)", border: `1px solid ${GREEN}55`, borderRadius: 10, padding: "24px 24px" }}>
        <Tag>NEW / ONE PASS</Tag>
        <div style={{ marginTop: 28 }}>
          {right.map((t, i) => (
            <div key={t} style={{ display: "flex", alignItems: "center", gap: 14, height: 92, opacity: easeOut(seg(p, 0.16 + i * 0.08, 0.28 + i * 0.08)) }}>
              <span style={{ fontFamily: MONO, fontSize: 18, color: GREEN }}>✓</span>
              <span style={{ fontFamily: SANS, fontSize: 30, color: TEXT }}>{t}</span>
              {i < right.length - 1 && <span style={{ marginLeft: "auto", color: GREEN, fontFamily: MONO }}>→</span>}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 20, fontFamily: MONO, fontSize: 14, color: GREEN }}>0 REWORK / SHIP</div>
      </div>
      <div style={{ position: "absolute", left: 512, top: 700, width: 56, height: 56, borderRadius: 99, background: BG, border: `1px solid ${LINE}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 18, color: AMBER }}>
        VS
      </div>
    </>
  );
};

const Outputs: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = clamp((frame / fps) / shot.durationSec);
  return (
    <>
      <div style={{ position: "absolute", left: 72, top: 170 }}>
        <Kicker>{shot.kicker} / OUTPUTS</Kicker>
        <Big size={92} style={{ marginTop: 12 }}>
          5 条，一下午
        </Big>
      </div>
      <div style={{ position: "absolute", left: 72, top: 440, width: 936, display: "flex", gap: 18 }}>
        {[1, 2, 3, 4, 5].map((n, i) => {
          const e = easeOut(seg(p, 0.08 + i * 0.07, 0.22 + i * 0.07));
          return (
            <div key={n} style={{ flex: 1, background: PANEL, border: `1px solid ${LINE}`, borderRadius: 8, padding: 16, opacity: e, transform: `translateY(${(1 - e) * 22}px)` }}>
              <div style={{ height: 180, borderRadius: 5, background: `linear-gradient(150deg, ${i % 2 ? "#1B2A3B" : "#23362A"}, #0B1017)`, border: `1px solid ${LINE}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontFamily: MONO, fontSize: 34, color: i % 2 ? PURPLE : GREEN }}>▶</span>
              </div>
              <div style={{ marginTop: 12, fontFamily: MONO, fontSize: 13, color: SUB }}>final_0{n}.mp4</div>
              <div style={{ marginTop: 4, fontFamily: MONO, fontSize: 12, color: GREEN }}>✓ SHIPPED</div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 72, top: 900, display: "flex", alignItems: "baseline", gap: 18 }}>
        <span style={{ fontFamily: MONO, fontSize: 18, color: SUB }}>BATCH TIME</span>
        <span style={{ fontFamily: SANS, fontSize: 72, fontWeight: 800, color: TEXT }}>04:12:36</span>
        <span style={{ fontFamily: MONO, fontSize: 16, color: GREEN }}>ALL DONE</span>
      </div>
      <div style={{ position: "absolute", left: 72, top: 1100, width: 936, display: "flex", gap: 16 }}>
        {["5 / 5 SHIPPED", "0 REWRITE", "1 BATCH"].map((t, i) => (
          <div key={t} style={{ flex: 1, background: PANEL, border: `1px solid ${LINE}`, borderRadius: 8, padding: "18px 20px", fontFamily: MONO, fontSize: 15, color: i === 1 ? GREEN : SUB }}>
            {t}
          </div>
        ))}
      </div>
    </>
  );
};

const Assembly: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = clamp((frame / fps) / shot.durationSec);
  const stations = ["锁稿", "配音", "剪辑"];
  return (
    <>
      <div style={{ position: "absolute", left: 72, top: 170 }}>
        <Kicker>{shot.kicker} / ASSEMBLY LINE</Kicker>
        <Big size={92} style={{ marginTop: 12 }}>
          像流水线换模：换产品，不换工序
        </Big>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 620, height: 6, background: "rgba(255,255,255,0.10)", borderRadius: 3 }}>
        <div style={{ height: "100%", width: `${easeOut(seg(p, 0.1, 0.7)) * 100}%`, background: `linear-gradient(90deg, ${GREEN}, ${PURPLE}, ${AMBER})`, borderRadius: 3 }} />
      </div>
      {stations.map((s, i) => {
        const e = easeOut(seg(p, 0.1 + i * 0.12, 0.25 + i * 0.12));
        return (
          <div key={s} style={{ position: "absolute", left: 110 + i * 300, top: 480, width: 220, textAlign: "center", opacity: e, transform: `translateY(${(1 - e) * 30}px)` }}>
            <div style={{ margin: "0 auto", width: 110, height: 110, borderRadius: 10, background: PANEL, border: `1px solid ${LINE}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 34, color: [GREEN, PURPLE, AMBER][i] }}>
              0{i + 1}
            </div>
            <div style={{ marginTop: 16, fontFamily: SANS, fontSize: 30, fontWeight: 700, color: TEXT }}>{s}</div>
            <div style={{ marginTop: 8, fontFamily: MONO, fontSize: 13, color: SUB }}>FIXED SLOT</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 72, top: 820, fontFamily: MONO, fontSize: 18, color: SUB, letterSpacing: "0.12em" }}>
        SAME SEQUENCE / NEW CONTENT
      </div>
      <div style={{ position: "absolute", left: 72, top: 960, width: 936, display: "flex", gap: 16 }}>
        {["内容 A", "内容 B", "内容 C"].map((t, i) => (
          <div key={t} style={{ flex: 1, height: 180, background: PANEL, border: `1px solid ${i === 1 ? GREEN + "66" : LINE}`, borderRadius: 8, padding: "18px 20px", opacity: 0.9 }}>
            <div style={{ fontFamily: MONO, fontSize: 12, color: i === 1 ? GREEN : SUB, letterSpacing: "0.14em" }}>SLOT {i + 1}</div>
            <div style={{ marginTop: 10, fontFamily: SANS, fontSize: 30, fontWeight: 700, color: TEXT }}>{t}</div>
            <div style={{ marginTop: 8, fontFamily: MONO, fontSize: 12, color: SUB }}>SAME STATION</div>
          </div>
        ))}
      </div>
    </>
  );
};

const Recap: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = clamp((frame / fps) / shot.durationSec);
  const steps = ["锁稿", "配音", "剪辑"];
  return (
    <>
      <div style={{ position: "absolute", left: 72, top: 170 }}>
        <Kicker>{shot.kicker} / RECAP</Kicker>
        <Big size={92} style={{ marginTop: 12 }}>
          顺序别反
        </Big>
      </div>
      <div style={{ position: "absolute", left: 150, top: 420, width: 720 }}>
        {steps.map((s, i) => {
          const e = easeOut(seg(p, 0.08 + i * 0.12, 0.24 + i * 0.12));
          return (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 24, height: 150, opacity: e, transform: `translateX(${(1 - e) * -20}px)` }}>
              <span style={{ fontFamily: MONO, fontSize: 22, color: SUB, width: 40 }}>0{i + 1}</span>
              <span style={{ fontFamily: SANS, fontSize: 56, fontWeight: 800, color: i === 0 ? GREEN : TEXT }}>{s}</span>
              {i < 2 && <span style={{ marginLeft: "auto", fontFamily: MONO, fontSize: 24, color: SUB }}>↓</span>}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", right: 72, top: 500, textAlign: "right" }}>
        <div style={{ fontFamily: SANS, fontSize: 120, fontWeight: 800, color: GREEN, lineHeight: 0.9 }}>先</div>
        <div style={{ fontFamily: SANS, fontSize: 120, fontWeight: 800, color: GREEN, lineHeight: 0.9 }}>锁稿</div>
        <div style={{ marginTop: 20, fontFamily: MONO, fontSize: 15, color: RED }}>NOT “先剪”</div>
      </div>
      <div style={{ position: "absolute", left: 72, top: 1060, width: 936, display: "flex", gap: 16 }}>
        <div style={{ flex: 1, border: `1px solid ${RED}55`, borderRadius: 8, padding: "18px 20px" }}>
          <div style={{ fontFamily: MONO, fontSize: 12, color: RED, letterSpacing: "0.14em" }}>OLD</div>
          <div style={{ marginTop: 8, fontFamily: SANS, fontSize: 24, color: SUB }}>先剪 → 改稿 → 重录</div>
        </div>
        <div style={{ flex: 1, border: `1px solid ${GREEN}55`, borderRadius: 8, padding: "18px 20px" }}>
          <div style={{ fontFamily: MONO, fontSize: 12, color: GREEN, letterSpacing: "0.14em" }}>NEW</div>
          <div style={{ marginTop: 8, fontFamily: SANS, fontSize: 24, color: TEXT }}>先锁稿 → 配音 → 剪辑</div>
        </div>
      </div>
    </>
  );
};

const End: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = clamp((frame / fps) / shot.durationSec);
  const e = easeOut(seg(p, 0.05, 0.35));
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(70% 50% at 50% 35%, rgba(226,58,46,0.22) 0%, transparent 70%)" }} />
      <div style={{ position: "absolute", left: 72, top: 170 }}>
        <Kicker color={RED}>{shot.kicker} / NEXT</Kicker>
      </div>
      <div style={{ position: "absolute", left: 64, top: 420, opacity: e, transform: `translateY(${(1 - e) * 30}px)` }}>
        <div style={{ fontFamily: '"Times New Roman","SimSun",serif', fontSize: 190, lineHeight: 0.92, fontWeight: 600, color: TEXT, letterSpacing: "-0.04em" }}>
          先锁稿
        </div>
        <div style={{ marginTop: 26, width: 860, fontFamily: SANS, fontSize: 32, color: SUB, lineHeight: 1.5 }}>
          下一条，我把这套流水线的模板和命令发给你。
        </div>
      </div>
      <div style={{ position: "absolute", left: 72, bottom: 220 }}>
        <div style={{ height: 3, width: 120, background: RED }} />
        <div style={{ marginTop: 18, fontFamily: MONO, fontSize: 15, color: SUB, letterSpacing: "0.16em" }}>WK48 / PRODUCTION LOG</div>
      </div>
      {[["left", "top"], ["right", "top"], ["left", "bottom"], ["right", "bottom"]].map(([h, v], i) => (
        <div key={i} style={{ position: "absolute", [h]: 46, [v]: 46, width: 26, height: 26, borderTop: v === "top" ? `1px solid ${SUB}` : "none", borderBottom: v === "bottom" ? `1px solid ${SUB}` : "none", borderLeft: h === "left" ? `1px solid ${SUB}` : "none", borderRight: h === "right" ? `1px solid ${SUB}` : "none" }} />
      ))}
    </>
  );
};

const Scene: React.FC<{
  shot: Shot;
  index: number;
  shotStart: number;
  totalSec: number;
  wave: number[];
}> = ({ shot, index, shotStart, totalSec, wave }) => {
  switch (shot.kind) {
    case "tasks": return <Tasks shot={shot} />;
    case "pipeline": return <Pipeline shot={shot} />;
    case "lock": return <Lock shot={shot} />;
    case "voice": return <Voice shot={shot} wave={wave} shotStart={shotStart} totalSec={totalSec} />;
    case "timeline": return <Timeline shot={shot} wave={wave} shotStart={shotStart} totalSec={totalSec} />;
    case "rework": return <Rework shot={shot} />;
    case "outputs": return <Outputs shot={shot} />;
    case "assembly": return <Assembly shot={shot} />;
    case "recap": return <Recap shot={shot} />;
    default: return <End shot={shot} />;
  }
};

export const ExplainVideo: React.FC = () => {
  const raw = getInputProps<Props>();
  const props = raw && Array.isArray(raw.shots) && raw.shots.length > 0 ? raw : SAMPLE_EXPLAIN;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wave = props.wave || [];
  const totalSec = props.totalSec || props.shots.reduce((a, s) => a + s.durationSec, 0);

  const plan = useMemo(() => {
    let cursor = 0;
    return props.shots.map((shot, i) => {
      const duration = Math.max(1, Math.round(shot.durationSec * fps));
      const start = cursor;
      cursor += duration;
      return { shot, i, start, duration, startSec: start / fps };
    });
  }, [props.shots, fps]);

  return (
    <AbsoluteFill style={{ background: BG, fontFamily: SANS }}>
      <GridBg />
      {plan.map(({ shot, i, start, duration, startSec }) => (
        <Sequence key={shot.id} from={start} durationInFrames={duration}>
          <Scene shot={shot} index={i} shotStart={startSec} totalSec={totalSec} wave={wave} />
          <CaptionBar shot={shot} accent={props.accent || GREEN} />
          <Page n={i + 1} />
        </Sequence>
      ))}
      <TopBar />
      {props.voice?.src ? <Audio src={staticFile(props.voice.src)} volume={props.voice.volume} /> : null}
      {props.bgm?.src ? <Audio src={staticFile(props.bgm.src)} volume={props.bgm.volume} loop /> : null}
    </AbsoluteFill>
  );
};
