// 4:3 横屏场景组：八幕数据叙事，统一纸面编辑视觉
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../../types";
import {
  BLUE,
  Cap43,
  Card43,
  FAINT,
  FONT_STACK,
  Hair43,
  HArrow43,
  INK,
  INK_SOFT,
  MONO_STACK,
  Paper43,
  Pill43,
  RED,
  Stamp43,
  eo,
  fmt,
  pop,
  seg,
} from "./ui43";

const DOTS = Array.from({ length: 116 }, (_, i) => ({ col: i % 20, row: Math.floor(i / 20), i }));

type Marks = GenSceneProps["marks"];

/** 按台词时间窗披露：第 i 句开始后的 0.12~0.16 个镜长内完成。 */
const lineReveal = (p: number, marks: Marks, i: number) => {
  const m = marks?.[i];
  const a = m ? m.start : i * 0.28;
  const b = a + Math.min(0.16, (m?.dur ?? 0.3) * 0.55);
  return eo(seg(p, a, Math.max(a + 0.02, b)));
};

/** 数据层的轻微浮动，幅度 2~4px，避免整屏死板。 */
const float = (p: number, phase = 0, amp = 3) => Math.sin(p * Math.PI * 2 + phase) * amp;
const BARS = Array.from({ length: 13 }, (_, i) => i);
const QR = Array.from({ length: 49 }, (_, i) => ({
  x: i % 7,
  y: Math.floor(i / 7),
  on: [0, 1, 2, 5, 6, 7, 8, 12, 14, 16, 18, 21, 23, 27, 28, 30, 32, 34, 36, 40, 42, 44, 46, 48].includes(i),
}));

const SceneShell: React.FC<{ c1: string; c2: string; accent: string; children: React.ReactNode }> = ({
  c1,
  c2,
  accent,
  children,
}) => (
  <AbsoluteFill>
    <Paper43 c1={c1} c2={c2} accent={accent} />
    {children}
  </AbsoluteFill>
);

export const Opening43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const dots = eo(seg(p, 0, 0.1));
  const money = eo(seg(p, 0, 0.08));
  const eq = lineReveal(p, marks, 1);
  const stamp = lineReveal(p, marks, 2);
  const people = Math.round(115849 * dots);
  const cost = Math.round(1307 * money);
  const drift = float(p, 0, 3);
  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="腾讯 2025 · 人力成本" y={56} color={INK_SOFT} />
      <Cap43 text="UNIT 人 / 亿元" x={1358} y={56} align="right" size={15} />
      <Hair43 y={90} w={1276} color={RED} thickness={2} progress={eq} opacity={0.65} />

      <div style={{ position: "absolute", left: 92, top: 240, width: 520, height: 160 }}>
        {DOTS.map((d) => {
          const on = eo(seg(p, d.i * 0.0004, 0.05 + d.i * 0.0004));
          return (
            <div
              key={d.i}
              style={{
                position: "absolute",
                left: d.col * 25,
                top: d.row * 25,
                width: 11,
                height: 11,
                borderRadius: 3,
                background: d.i % 20 === 0 ? RED : BLUE,
                opacity: 0.16 + on * 0.74,
                transform: `scale(${0.65 + on * 0.35})`,
              }}
            />
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 92, top: 412, fontFamily: FONT_STACK, fontSize: 58, fontWeight: 900, color: INK, opacity: dots, transform: `translateY(${float(p, 1.2, 2)}px)` }}>
        {fmt(people)} 人
      </div>
      <div style={{ position: "absolute", left: 94, top: 480, fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT, opacity: dots }}>
        1 点 = 1000 人 · 2025 年末
      </div>

      <div style={{ position: "absolute", left: 760, top: 166, fontFamily: FONT_STACK, fontSize: 24, color: INK_SOFT }}>
        一年人力成本
      </div>
      <div style={{ position: "absolute", left: 752, top: 200, display: "flex", alignItems: "baseline", gap: 12, opacity: money, transform: `translateY(${drift}px)` }}>
        <span style={{ fontFamily: MONO_STACK, fontSize: 96, fontWeight: 900, color: INK, letterSpacing: -3, lineHeight: 1 }}>{fmt(cost)}</span>
        <span style={{ fontFamily: FONT_STACK, fontSize: 30, fontWeight: 900, color: RED }}>亿</span>
      </div>
      <div style={{ position: "absolute", left: 760, top: 312, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.4, color: FAINT }}>
        1 格 = 100 亿
      </div>
      <div style={{ position: "absolute", left: 760, top: 380, width: 480, height: 340 }}>
        {BARS.map((i) => {
          const on = eo(seg(p, 0.01 + i * 0.004, 0.05 + i * 0.004));
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: i * 36,
                top: 340 - 270 * on,
                width: 26,
                height: 270 * on,
                borderRadius: 3,
                background: i % 4 === 0 ? RED : BLUE,
                opacity: 0.3 + on * 0.58,
              }}
            />
          );
        })}
      </div>

      <div style={{ position: "absolute", left: 92, top: 690, opacity: eq }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 21, letterSpacing: 2, color: INK_SOFT }}>
          11.6 万人 × 人均年薪 113 万
        </div>
        <div style={{ marginTop: 4, fontFamily: FONT_STACK, fontSize: 46, fontWeight: 900, color: RED }}>
          ≈ 1307 亿 <span style={{ fontSize: 24, color: INK_SOFT, fontWeight: 700 }}>总人力成本</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 92, top: 792, fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT, opacity: eq }}>
        人均数字来自总成本，不是每个人到手
      </div>
      <Stamp43 text="人均" x={1228} y={734} size={40} rotate={-7} t={stamp} />
    </SceneShell>
  );
};

export const Payroll43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const show = lineReveal(p, marks, 0);
  const card = lineReveal(p, marks, 1);
  const rows = lineReveal(p, marks, 2);
  const stamp = lineReveal(p, marks, 2);
  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="这笔钱怎么构成" y={56} color={INK_SOFT} />
      <Cap43 text="总成本 ≠ 到手工资" x={1358} y={56} align="right" size={15} color={RED} />
      <Hair43 y={90} w={1276} color={BLUE} thickness={2} progress={show} opacity={0.55} />

      <div style={{ position: "absolute", left: 86, top: 180, opacity: show }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 14, letterSpacing: 2, color: FAINT }}>PER PERSON / 2025</div>
        <div style={{ marginTop: 8, fontFamily: FONT_STACK, fontSize: 104, fontWeight: 900, color: INK, lineHeight: 1, transform: `translateY(${float(p, 0.2, 2)}px)` }}>113 万</div>
        <div style={{ marginTop: 8, fontFamily: FONT_STACK, fontSize: 42, fontWeight: 900, color: RED }}>≠ 到手工资</div>
        <div style={{ marginTop: 18, fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT, lineHeight: 1.7 }}>
          公司总成本，包含
          <br />
          工资、奖金、股权和社保
        </div>
      </div>
      {/* 只在 113 万数字上划两道短杠，不再拖出一条横跨画面的斜线 */}
      <svg width={520} height={140} style={{ position: "absolute", left: 78, top: 218, opacity: show * 0.86 }}>
        <path d="M 8 28 C 120 24, 280 30, 494 24" fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" />
        <path d="M 14 38 C 150 34, 320 40, 470 34" fill="none" stroke={RED} strokeWidth={2.2} strokeLinecap="round" opacity={0.45} />
      </svg>
      <Stamp43 text="别误读" x={438} y={690} size={40} rotate={-8} t={stamp} color={BLUE} />

      <Card43 x={1050} y={474} w={560} h={560} opacity={card} scale={0.96 + card * 0.04} accent={RED}>
        <div style={{ position: "absolute", left: 34, top: 24, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>PAYROLL · 2025</div>
        <div style={{ position: "absolute", left: 34, top: 50, fontFamily: FONT_STACK, fontSize: 50, fontWeight: 900, color: INK }}>1307 亿</div>
        <div style={{ position: "absolute", right: 30, top: 58, fontFamily: MONO_STACK, fontSize: 12, color: FAINT, textAlign: "right", lineHeight: 1.7 }}>
          115,849 人
          <br />
          人均 113 万
        </div>
        {[
          { label: "工资 · 奖金", note: "现金", color: RED },
          { label: "股权激励", note: "股份支付", color: BLUE },
          { label: "社保 · 福利", note: "长期保障", color: "#7A6A4F" },
        ].map((r, i) => {
          const base = marks?.[2]?.start ?? 0.32;
          const on = eo(seg(p, base + i * 0.035, base + 0.12 + i * 0.035));
          return (
            <React.Fragment key={r.label}>
              <div style={{ position: "absolute", left: 34, top: 142 + i * 100, width: 10, height: 34, background: r.color, opacity: 0.7 }} />
              <div style={{ position: "absolute", left: 58, top: 138 + i * 100, fontFamily: FONT_STACK, fontSize: 24, fontWeight: 700, color: INK }}>{r.label}</div>
              <div style={{ position: "absolute", left: 58, top: 171 + i * 100, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.2, color: FAINT }}>{r.note}</div>
              <div style={{ position: "absolute", left: 270, top: 155 + i * 100, width: 240, height: 9, background: `${INK}10`, borderRadius: 5, overflow: "hidden" }}>
                <div style={{ width: `${(0.58 + i * 0.12) * 100 * on}%`, height: "100%", background: r.color, opacity: 0.56 }} />
              </div>
            </React.Fragment>
          );
        })}
        <div style={{ position: "absolute", left: 34, top: 486, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 1.2, color: FAINT }}>
          INCLUDES SHARE-BASED COMPENSATION
        </div>
      </Card43>
    </SceneShell>
  );
};

export const Revenue43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const reveal = lineReveal(p, marks, 0);
  const flow = lineReveal(p, marks, 1);
  const count = Math.round(7518 * eo(seg(p, 0, 0.12)));
  const bars = eo(seg(p, 0, 0.16));
  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="2025 · 总收入" y={56} color={INK_SOFT} />
      <Cap43 text="RMB 亿元" x={1358} y={56} align="right" size={15} />
      <Hair43 y={90} w={1276} color={RED} thickness={2} progress={bars} opacity={0.65} />

      <div style={{ position: "absolute", left: 86, top: 160, fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT }}>腾讯一年收入</div>
      <div style={{ position: "absolute", left: 78, top: 188, display: "flex", alignItems: "baseline", gap: 12, opacity: reveal, transform: `translateY(${float(p, 0.6, 2)}px)` }}>
        <span style={{ fontFamily: MONO_STACK, fontSize: 108, fontWeight: 900, color: INK, letterSpacing: -4, lineHeight: 1 }}>{fmt(count)}</span>
        <span style={{ fontFamily: FONT_STACK, fontSize: 30, fontWeight: 900, color: RED }}>亿</span>
      </div>
      <div style={{ position: "absolute", left: 86, top: 322, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>TOTAL REVENUE · +13.9% YOY</div>

      <div style={{ position: "absolute", left: 86, top: 420, opacity: flow, transform: `translateY(${float(p, 1.8, 2)}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT }}>平均每天进账</div>
        <div style={{ marginTop: 4, fontFamily: MONO_STACK, fontSize: 50, fontWeight: 900, color: RED }}>
          {(20.6 * flow).toFixed(1)} 亿
        </div>
      </div>

      <div style={{ position: "absolute", left: 750, top: 170, width: 580, height: 380 }}>
        {Array.from({ length: 52 }, (_, i) => {
          const on = eo(seg(p, 0.01 + i * 0.0025, 0.06 + i * 0.0025));
          const pulse = 1 + 0.015 * Math.sin(p * Math.PI * 2 + i * 0.55);
          const h = (90 + ((i * 37) % 110) + i * 1.6) * pulse;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: i * 11,
                bottom: 0,
                width: 6,
                height: h * on,
                borderRadius: 2,
                background: i % 13 === 0 ? RED : BLUE,
                opacity: 0.28 + on * 0.52,
              }}
            />
          );
        })}
        <div style={{ position: "absolute", left: 0, top: 388, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT }}>365 天 · 52 周</div>
      </div>

      <div style={{ position: "absolute", left: 86, top: 610, width: 420, height: 92, borderRadius: 46, background: "rgba(253,250,244,0.94)", border: `2px solid ${BLUE}44`, opacity: flow, transform: `translateY(${float(p, 0.4, 2)}px)` }}>
        <div style={{ position: "absolute", left: 26, top: 18, fontFamily: FONT_STACK, fontSize: 26, fontWeight: 800, color: INK }}>聊天不收费</div>
        <div style={{ position: "absolute", left: 27, top: 54, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 1.2, color: FAINT }}>FREE CHAT</div>
      </div>
      <HArrow43 x1={516} x2={720} y={656} progress={flow} color={RED} opacity={0.7} thickness={2.4} />
      <div style={{ position: "absolute", left: 740, top: 610, width: 290, height: 92, borderRadius: 8, background: `${RED}10`, border: `2px solid ${RED}66`, opacity: flow, transform: `translateY(${float(p, 1.1, 2)}px)` }}>
        <div style={{ position: "absolute", left: 22, top: 16, fontFamily: FONT_STACK, fontSize: 24, fontWeight: 900, color: RED }}>流量变现</div>
        <div style={{ position: "absolute", left: 23, top: 52, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 1.2, color: INK_SOFT }}>游戏 / 广告 / 支付 / 云</div>
      </div>
      <div style={{ position: "absolute", left: 86, top: 770, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT, opacity: flow }}>
        先有人每天打开，才有后面的生意。
      </div>
    </SceneShell>
  );
};

export const Games43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const show = lineReveal(p, marks, 0);
  const domestic = lineReveal(p, marks, 1);
  const overseas = lineReveal(p, marks, 1);
  const count = Math.round(2415 * show);
  const domesticVal = Math.round(1642 * domestic);
  const overseasVal = Math.round(774 * overseas);
  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="最大收入块 · 游戏" y={56} color={INK_SOFT} />
      <Cap43 text="2025" x={1358} y={56} align="right" size={15} />
      <Hair43 y={90} w={1276} color={RED} thickness={2} progress={show} opacity={0.65} />

      <div style={{ position: "absolute", left: 86, top: 160, fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT }}>一年游戏收入</div>
      <div style={{ position: "absolute", left: 78, top: 188, display: "flex", alignItems: "baseline", gap: 10, opacity: show, transform: `translateY(${float(p, 0.3, 2)}px)` }}>
        <span style={{ fontFamily: MONO_STACK, fontSize: 104, fontWeight: 900, color: INK, letterSpacing: -3, lineHeight: 1 }}>{fmt(count)}</span>
        <span style={{ fontFamily: FONT_STACK, fontSize: 30, fontWeight: 900, color: RED }}>亿</span>
      </div>
      <div style={{ position: "absolute", left: 86, top: 318, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 1.8, color: FAINT }}>GAMES · 32% OF TOTAL REVENUE</div>

      <svg width={400} height={270} viewBox="0 0 370 260" style={{ position: "absolute", left: 110, top: 380, opacity: show }}>
        <path
          d="M 92 54 C 150 20, 220 20, 278 54 C 318 78, 330 128, 322 174 C 316 212, 286 226, 258 206 L 226 180 L 144 180 L 112 206 C 84 226, 54 212, 48 174 C 40 128, 52 78, 92 54 Z"
          fill="rgba(253,250,244,0.9)"
          stroke={INK}
          strokeWidth={4}
        />
        <path d="M 96 66 C 154 38, 216 38, 274 66" fill="none" stroke={BLUE} strokeWidth={2} opacity={0.4} />
        <rect x="92" y="102" width="30" height="64" rx="5" fill={INK} opacity={0.82} />
        <rect x="75" y="119" width="64" height="30" rx="5" fill={INK} opacity={0.82} />
        <circle cx="142" cy="176" r="25" fill={`${BLUE}18`} stroke={BLUE} strokeWidth={3} />
        <circle cx="142" cy="176" r="11" fill={BLUE} opacity={0.72} />
        <circle cx="238" cy="176" r="25" fill={`${RED}10`} stroke={RED} strokeWidth={3} />
        <circle cx="238" cy="176" r="11" fill={RED} opacity={0.72} />
        <circle cx="250" cy="105" r="11" fill={RED} opacity={0.88} />
        <circle cx="274" cy="129" r="11" fill={BLUE} opacity={0.82} />
        <circle cx="226" cy="129" r="11" fill={BLUE} opacity={0.82} />
        <circle cx="250" cy="153" r="11" fill="#C7A24A" opacity={0.88} />
        <circle cx="185" cy="78" r="5" fill={RED} opacity={0.8} />
      </svg>

      <div style={{ position: "absolute", left: 810, top: 250, width: 530 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT }}>
          <span>国内</span>
          <span style={{ fontFamily: MONO_STACK, fontWeight: 900, color: INK }}>{fmt(domesticVal)} 亿</span>
        </div>
        <div style={{ marginTop: 10, width: "100%", height: 28, background: `${INK}0D`, borderRadius: 4, overflow: "hidden" }}>
          <div style={{ width: `${domestic * 100}%`, height: "100%", background: RED, opacity: 0.78 }} />
        </div>
        <div style={{ marginTop: 12, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.4, color: FAINT }}>DOMESTIC · 68%</div>

        <div style={{ marginTop: 58, display: "flex", justifyContent: "space-between", fontFamily: FONT_STACK, fontSize: 23, color: INK_SOFT }}>
          <span>海外</span>
          <span style={{ fontFamily: MONO_STACK, fontWeight: 900, color: INK }}>{fmt(overseasVal)} 亿</span>
        </div>
        <div style={{ marginTop: 10, width: "100%", height: 28, background: `${INK}0D`, borderRadius: 4, overflow: "hidden" }}>
          <div style={{ width: `${overseas * 0.471 * 100}%`, height: "100%", background: BLUE, opacity: 0.78 }} />
        </div>
        <div style={{ marginTop: 12, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 1.4, color: FAINT }}>INTERNATIONAL · 32%</div>
      </div>

      <Stamp43 text="每天 6.6 亿" x={1120} y={760} size={32} rotate={-5} t={domestic} />
      <div style={{ position: "absolute", left: 86, top: 724, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT }}>
        国内是基本盘，海外是这两年的增量。
      </div>
    </SceneShell>
  );
};

export const AdsFintech43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const left = lineReveal(p, marks, 0);
  const wechat = lineReveal(p, marks, 1);
  const right = lineReveal(p, marks, 2);
  const ad = Math.round(1450 * left);
  const fin = Math.round(2294 * right);
  const mau = (14.39 * wechat).toFixed(2);
  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="另外两块收入" y={56} color={INK_SOFT} />
      <Cap43 text="2025 · 2026 Q2" x={1358} y={56} align="right" size={15} />
      <Hair43 y={90} w={1276} color={BLUE} thickness={2} progress={left} opacity={0.55} />

      <Card43 x={366} y={470} w={550} h={590} opacity={left} scale={0.96 + left * 0.04} accent={RED}>
        <div style={{ position: "absolute", left: 30, top: 22, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>MARKETING</div>
        <div style={{ position: "absolute", left: 30, top: 44, fontFamily: FONT_STACK, fontSize: 27, fontWeight: 800, color: INK }}>广告</div>
        <div style={{ position: "absolute", left: 28, top: 82, display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontFamily: MONO_STACK, fontSize: 60, fontWeight: 900, color: INK }}>{fmt(ad)}</span>
          <span style={{ fontFamily: FONT_STACK, fontSize: 24, fontWeight: 800, color: RED }}>亿</span>
        </div>
        <div style={{ position: "absolute", left: 30, top: 162, fontFamily: FONT_STACK, fontSize: 18, color: INK_SOFT }}>商家买的是注意力</div>
        <div style={{ position: "absolute", left: 30, top: 218, width: 80, height: 80, borderRadius: 22, background: `${BLUE}12`, border: `2px solid ${BLUE}55`, opacity: wechat, transform: `scale(${1 + 0.035 * Math.sin(p * Math.PI * 2)})` }}>
          <div style={{ position: "absolute", left: 16, top: 20, width: 38, height: 26, borderRadius: 13, background: BLUE, opacity: 0.8 }} />
          <div style={{ position: "absolute", left: 18, top: 48, width: 6, height: 6, borderRadius: 3, background: BLUE }} />
        </div>
        <div style={{ position: "absolute", left: 128, top: 218, fontFamily: FONT_STACK, fontSize: 19, color: INK_SOFT, opacity: wechat }}>微信月活</div>
        <div style={{ position: "absolute", left: 126, top: 246, fontFamily: MONO_STACK, fontSize: 40, fontWeight: 900, color: RED, opacity: wechat }}>{mau} 亿</div>
        <div style={{ position: "absolute", left: 30, top: 344, width: 300, height: 84 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ position: "absolute", left: i * 12, top: i * 20, width: 170 - i * 18, height: 30, borderRadius: 15, background: i === 0 ? RED : `${BLUE}22`, opacity: left * (0.9 - i * 0.18) }} />
          ))}
        </div>
        <div style={{ position: "absolute", left: 30, top: 500, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 1.2, color: FAINT }}>ATTENTION → AD INVENTORY</div>
      </Card43>

      <Card43 x={1074} y={470} w={550} h={590} opacity={right} scale={0.96 + right * 0.04} accent={BLUE}>
        <div style={{ position: "absolute", left: 30, top: 22, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>FINTECH & BUSINESS</div>
        <div style={{ position: "absolute", left: 30, top: 44, fontFamily: FONT_STACK, fontSize: 23, fontWeight: 800, color: INK }}>支付 · 理财 · 云</div>
        <div style={{ position: "absolute", left: 28, top: 82, display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontFamily: MONO_STACK, fontSize: 60, fontWeight: 900, color: INK }}>{fmt(fin)}</span>
          <span style={{ fontFamily: FONT_STACK, fontSize: 24, fontWeight: 800, color: BLUE }}>亿</span>
        </div>
        <div style={{ position: "absolute", left: 30, top: 162, fontFamily: FONT_STACK, fontSize: 18, color: INK_SOFT }}>交易、理财和算力服务</div>
        <div style={{ position: "absolute", left: 30, top: 218, width: 168, height: 168, background: "rgba(253,250,244,0.9)", border: `2px solid ${INK}25`, padding: 10 }}>
          {QR.map((q, i) => (
            <div key={i} style={{ position: "absolute", left: 10 + q.x * 21, top: 10 + q.y * 21, width: 19, height: 19, background: q.on ? INK : "transparent", opacity: q.on ? 0.78 : 0 }} />
          ))}
        </div>
        <svg width={180} height={130} viewBox="0 0 142 110" style={{ position: "absolute", left: 220, top: 246, opacity: right }}>
          <path d="M 38 78 C 16 78, 8 64, 14 52 C 8 36, 26 24, 40 30 C 48 10, 80 8, 90 30 C 112 26, 128 42, 122 58 C 136 64, 132 84, 112 84 L 38 84 Z" fill={`${BLUE}16`} stroke={BLUE} strokeWidth={3} />
          <path d="M 48 98 L 94 98" stroke={BLUE} strokeWidth={3} strokeLinecap="round" opacity={0.45} />
        </svg>
        <div style={{ position: "absolute", left: 30, top: 500, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 1.2, color: FAINT }}>PAYMENT · WEALTH · CLOUD</div>
      </Card43>
    </SceneShell>
  );
};

export const Cost43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const rise = lineReveal(p, marks, 0);
  const lines = lineReveal(p, marks, 0);
  const revenueLine = lineReveal(p, marks, 1);
  const gap = lineReveal(p, marks, 1);
  const fixed = lineReveal(p, marks, 2);
  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="增速对比 · 2025 vs 2024" y={56} color={INK_SOFT} />
      <Cap43 text="PRESSURE" x={1358} y={56} align="right" size={15} color={RED} />
      <Hair43 y={90} w={1276} color={RED} thickness={2} progress={rise} opacity={0.62} />

      <div style={{ position: "absolute", left: 86, top: 180, opacity: revenueLine, transform: `translateY(${float(p, 0.2, 2)}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 62, fontWeight: 900, color: BLUE, lineHeight: 1 }}>+13.9%</div>
        <div style={{ marginTop: 6, fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT }}>收入增速</div>
      </div>
      <div style={{ position: "absolute", left: 760, top: 170, opacity: rise, transform: `translateY(${float(p, 1.4, 2)}px)` }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 70, fontWeight: 900, color: RED, lineHeight: 1 }}>+15.8%</div>
        <div style={{ marginTop: 6, fontFamily: FONT_STACK, fontSize: 22, color: INK_SOFT }}>人力成本增速</div>
      </div>

      <svg width={1440} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={150} y1={800} x2={1280} y2={800} stroke={`${INK}22`} strokeWidth={1.4} />
        <line x1={150} y1={800} x2={150} y2={380} stroke={`${INK}22`} strokeWidth={1.4} />
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1={150} y1={800 - i * 94} x2={1280} y2={800 - i * 94} stroke={`${INK}0D`} strokeWidth={1} />
        ))}
        <polygon points={`150,800 1280,${800 - 190 * lines} 1280,${800 - 260 * lines}`} fill={`${RED}14`} opacity={lines} />
        <path d={`M 150 800 L 1280 ${800 - 190 * revenueLine}`} fill="none" stroke={BLUE} strokeWidth={7} strokeLinecap="round" opacity={0.82} />
        <path d={`M 150 800 L 1280 ${800 - 260 * lines}`} fill="none" stroke={RED} strokeWidth={7} strokeLinecap="round" opacity={0.9} />
        <line x1={1280} y1={800 - 260 * lines} x2={1280} y2={800 - 190 * revenueLine} stroke={RED} strokeWidth={2} strokeDasharray="7 7" opacity={gap} />
        <circle cx={1280} cy={800 - 260 * lines} r={7} fill={RED} opacity={lines} />
        <circle cx={1280} cy={800 - 190 * revenueLine} r={6} fill={BLUE} opacity={revenueLine} />
      </svg>

      <div style={{ position: "absolute", left: 1018, top: 432, opacity: gap, textAlign: "right" }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>GAP</div>
        <div style={{ fontFamily: FONT_STACK, fontSize: 26, fontWeight: 800, color: RED }}>1.9 个百分点</div>
      </div>

      <div style={{ position: "absolute", left: 86, top: 706, width: 1190, height: 70, borderRadius: 6, border: `2px solid ${RED}44`, background: `${RED}0A`, opacity: fixed, transform: `translateY(${float(p, 2.1, 2)}px)` }}>
        <div style={{ position: "absolute", left: 18, top: 14, width: 32, height: 32, borderRadius: 4, background: RED, opacity: 0.8 }} />
        <div style={{ position: "absolute", left: 64, top: 11, fontFamily: FONT_STACK, fontSize: 25, fontWeight: 800, color: INK }}>固定支出</div>
        <div style={{ position: "absolute", left: 64, top: 40, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 1.2, color: FAINT }}>FIXED COST · HARD TO CUT</div>
        <div style={{ position: "absolute", right: 22, top: 18, fontFamily: FONT_STACK, fontSize: 23, color: RED }}>↓ 利润空间</div>
      </div>
      <div style={{ position: "absolute", left: 86, top: 822, fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT }}>
        收入还在涨，但工资涨得更快。
      </div>
    </SceneShell>
  );
};

export const Flywheel43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const ring = lineReveal(p, marks, 0);
  const center = pop(lineReveal(p, marks, 0));
  const analogy = lineReveal(p, marks, 2);
  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="高薪飞轮" y={56} color={INK_SOFT} />
      <Cap43 text="THE FLYWHEEL" x={1358} y={56} align="right" size={15} />
      <Hair43 y={90} w={1276} color={RED} thickness={2} progress={ring} opacity={0.62} />

      <svg width={1440} height={1080} style={{ position: "absolute", inset: 0 }}>
        <g transform={`rotate(${p * 12} 500 500)`}>
          <circle cx={500} cy={500} r={205} fill="none" stroke={`${BLUE}55`} strokeWidth={3} strokeDasharray="14 11" strokeDashoffset={1288 * (1 - ring)} opacity={0.8} />
        </g>
        <circle cx={500} cy={500} r={142} fill="none" stroke={`${RED}22`} strokeWidth={1.5} />
        {[0, 1, 2, 3].map((i) => {
          const a = -Math.PI / 2 + (i * Math.PI) / 2 + Math.PI / 4;
          const x = 500 + Math.cos(a) * 205;
          const y = 500 + Math.sin(a) * 205;
          const rot = (a * 180) / Math.PI + 90;
          const on = eo(seg(p, 0.2 + i * 0.04, 0.34 + i * 0.04));
          return <polygon key={i} points="-10,-8 12,0 -10,8" fill={RED} opacity={on * 0.72} transform={`translate(${x} ${y}) rotate(${rot})`} />;
        })}
      </svg>

      <div style={{ position: "absolute", left: 500, top: 500, transform: `translate(-50%,-50%) translateY(${float(p, 0.3, 3)}px) scale(${0.8 + center * 0.2})`, width: 184, height: 184, borderRadius: 92, background: "rgba(253,250,244,0.96)", border: `3px solid ${RED}66`, boxShadow: `0 18px 46px ${INK}18`, opacity: center, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 36, fontWeight: 900, color: INK }}>飞轮</div>
        <div style={{ marginTop: 4, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 2, color: FAINT }}>KEEP TURNING</div>
      </div>

      {[
        { x: 500, y: 295, label: "人", sub: "做事的人", color: RED, wide: false },
        { x: 710, y: 500, label: "游戏 · 广告", sub: "产品", color: BLUE, wide: true },
        { x: 500, y: 705, label: "收入", sub: "7518 亿", color: RED, wide: false },
        { x: 290, y: 500, label: "高薪", sub: "抢人", color: BLUE, wide: false },
      ].map((n, i) => {
        const on = pop(lineReveal(p, marks, i < 2 ? 0 : 1));
        return (
          <div key={n.label} style={{ position: "absolute", left: n.x, top: n.y, transform: `translate(-50%,-50%) translateY(${float(p, i * 0.8, 2.5)}px) scale(${0.72 + on * 0.28})`, width: n.wide ? 190 : 124, height: 124, borderRadius: 62, background: "rgba(253,250,244,0.95)", border: `2.5px solid ${n.color}77`, boxShadow: `0 10px 24px ${INK}10`, opacity: on, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ fontFamily: FONT_STACK, fontSize: n.wide ? 23 : 32, fontWeight: 900, color: n.color }}>{n.label}</div>
            <div style={{ marginTop: 6, fontFamily: MONO_STACK, fontSize: 11, letterSpacing: 1, color: INK_SOFT }}>{n.sub}</div>
          </div>
        );
      })}

      <div style={{ position: "absolute", left: 864, top: 236, width: 440, opacity: ring }}>
        <div style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: RED }}>MECHANISM</div>
        <div style={{ marginTop: 12, fontFamily: FONT_STACK, fontSize: 33, fontWeight: 900, color: INK, lineHeight: 1.55 }}>
          人 → 游戏 · 广告
          <br />
          收入 → 高薪 → 人
        </div>
        <div style={{ marginTop: 18, fontFamily: FONT_STACK, fontSize: 20, color: INK_SOFT, lineHeight: 1.7 }}>
          高薪不是白来的，是飞轮转速换来的。
        </div>
      </div>

      <Card43 x={1084} y={690} w={420} h={180} opacity={analogy} scale={0.96 + analogy * 0.04} accent={RED}>
        <div style={{ position: "absolute", left: 24, top: 20, fontFamily: MONO_STACK, fontSize: 12, letterSpacing: 2, color: FAINT }}>ANALOGY</div>
        <div style={{ position: "absolute", left: 24, top: 46, fontFamily: FONT_STACK, fontSize: 24, fontWeight: 800, color: INK, lineHeight: 1.55 }}>
          像养球队：门票卖不动，
          <br />
          球星工资照发。
        </div>
      </Card43>
    </SceneShell>
  );
};

export const Verdict43: React.FC<GenSceneProps> = ({ p, c1, c2, accent, marks }) => {
  const left = pop(lineReveal(p, marks, 0));
  const right = pop(lineReveal(p, marks, 1));
  const line = lineReveal(p, marks, 0);
  const stamp = lineReveal(p, marks, 1);
  return (
    <SceneShell c1={c1} c2={c2} accent={accent}>
      <Cap43 text="看一家公司" y={56} color={INK_SOFT} />
      <Cap43 text="FINAL TAKE" x={1358} y={56} align="right" size={15} />
      <Hair43 y={90} w={1276} color={RED} thickness={2} progress={line} opacity={0.62} />

      <div style={{ position: "absolute", left: 740, top: 150, width: 1, height: 500, backgroundImage: `repeating-linear-gradient(180deg, ${BLUE}55 0 8px, transparent 8px 16px)` }} />

      <div style={{ position: "absolute", left: 90, top: 190, width: 540, opacity: left, transform: `translateY(${(1 - left) * 14 + float(p, 0.2, 2)}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 20, color: FAINT, letterSpacing: 2 }}>可以复制</div>
        <div style={{ marginTop: 10, fontFamily: FONT_STACK, fontSize: 94, fontWeight: 900, color: INK, lineHeight: 1 }}>高薪</div>
        <div style={{ marginTop: 6, fontFamily: FONT_STACK, fontSize: 44, fontWeight: 900, color: BLUE }}>能学</div>
        <div style={{ marginTop: 22, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT, lineHeight: 1.7 }}>
          工资结构、股权、奖金规则，
          <br />
          都能抄。
        </div>
      </div>
      <svg width={80} height={80} style={{ position: "absolute", left: 440, top: 500, opacity: left }}>
        <circle cx="40" cy="40" r="28" fill="none" stroke={BLUE} strokeWidth={3.5} />
        <path d="M 24 24 L 56 56 M 56 24 L 24 56" stroke={BLUE} strokeWidth={0} />
        <path d="M 22 40 L 34 52 L 59 26" fill="none" stroke={BLUE} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={60} strokeDashoffset={60 * (1 - left)} />
      </svg>

      <div style={{ position: "absolute", left: 790, top: 190, width: 540, opacity: right, transform: `translateY(${(1 - right) * 14 + float(p, 1.3, 2)}px)` }}>
        <div style={{ fontFamily: FONT_STACK, fontSize: 20, color: FAINT, letterSpacing: 2 }}>抄不走</div>
        <div style={{ marginTop: 10, fontFamily: FONT_STACK, fontSize: 66, fontWeight: 900, color: INK, lineHeight: 1.15 }}>赚钱机器</div>
        <div style={{ marginTop: 6, fontFamily: FONT_STACK, fontSize: 44, fontWeight: 900, color: RED }}>学不来</div>
        <div style={{ marginTop: 22, fontFamily: FONT_STACK, fontSize: 21, color: INK_SOFT, lineHeight: 1.7 }}>
          14.39 亿月活，游戏、广告、
          <br />
          支付云，缺一不可。
        </div>
      </div>
      <svg width={84} height={84} style={{ position: "absolute", left: 1110, top: 500, opacity: right }}>
        <circle cx="42" cy="42" r="28" fill="none" stroke={RED} strokeWidth={4} />
        <path d="M 26 26 L 58 58 M 58 26 L 26 58" stroke={RED} strokeWidth={5} strokeLinecap="round" />
      </svg>

      <div style={{ position: "absolute", left: 90, top: 704, fontFamily: FONT_STACK, fontSize: 30, fontWeight: 800, color: INK, opacity: stamp }}>
        先看钱从哪来，再看能发多久。
      </div>
      <div style={{ position: "absolute", left: 90, top: 754, fontFamily: MONO_STACK, fontSize: 13, letterSpacing: 2, color: FAINT, opacity: stamp }}>
        REVENUE → PRODUCT → PEOPLE → PAY
      </div>
      <Stamp43 text="公司大赏" x={1180} y={720} size={38} rotate={-6} t={stamp} />
    </SceneShell>
  );
};

export const SCENE43_MAP: Record<string, React.FC<GenSceneProps>> = {
  "gen:tencent-company-2026:01": Opening43,
  "gen:tencent-company-2026:02": Payroll43,
  "gen:tencent-company-2026:03": Revenue43,
  "gen:tencent-company-2026:04": Games43,
  "gen:tencent-company-2026:05": AdsFintech43,
  "gen:tencent-company-2026:06": Cost43,
  "gen:tencent-company-2026:07": Flywheel43,
  "gen:tencent-company-2026:08": Verdict43,
};
