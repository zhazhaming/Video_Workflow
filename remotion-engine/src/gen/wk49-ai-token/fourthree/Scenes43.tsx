// wk49-ai-token 的 4:3 横屏场景组（1440×1080）——高密度版。
// 参考片语法：顶部 HUD + 满屏主视觉 + 背景网格/ghost 数字 + 悬浮 chip + 底部 7 段进度轨。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../../types";
import {
  AnswerGrid,
  BillingPanel,
  CountUp,
  DocTimeline,
  FileTree,
  HighlightSweep,
  PopIn,
  SplitMerge,
  TokenGrid,
  TrainingLoop,
} from "../../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const MONO = '"JetBrains Mono","Cascadia Code",Consolas,monospace';
const INK = "#1B1B22";
const LIGHT = "#F4EFE6";
const RED = "#C8452D";
const SECTIONS = ["翻车", "计费", "记忆", "为什么难", "怎么喂", "结果", "判断"];
const CN = ["人工", "智能", "正在", "改变", "我们的", "工作", "方式"];
const EN = ["AI", " changes", " work"];
const MODEL = ["cla", "ude", "-op", "us", "-", "4", "-", "5", "-", "202", "511", "01"];
const ANSWERS = [
  { page: "P.12", text: "付款周期 30 天" },
  { page: "P.27", text: "违约金 3.7%" },
  { page: "P.41", text: "验收标准 5 条" },
  { page: "P.58", text: "保密期 3 年" },
  { page: "P.73", text: "续约提前 60 天" },
  { page: "P.91", text: "争议管辖" },
];

const GridBg: React.FC<{ ink: string; p: number }> = ({ ink, p }) => (
  <div
    style={{
      position: "absolute",
      inset: -40,
      backgroundImage: `linear-gradient(${ink}0D 1px, transparent 1px), linear-gradient(90deg, ${ink}0D 1px, transparent 1px)`,
      backgroundSize: "48px 48px",
      transform: `translate(${(p % 1) * 12}px, ${(p % 1) * 8}px)`,
      opacity: 0.8,
    }}
  />
);

const Ghost: React.FC<{ text: string; x: number; y: number; size: number; ink: string; p: number }> = ({
  text,
  x,
  y,
  size,
  ink,
  p,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      fontFamily: MONO,
      fontSize: size,
      fontWeight: 900,
      letterSpacing: -6,
      color: ink,
      opacity: 0.055,
      transform: `translateY(${Math.sin(p * Math.PI * 2) * 6}px)`,
      pointerEvents: "none",
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

const Hud: React.FC<{ p: number; index: number; ink: string; accent: string }> = ({ p, index, ink, accent }) => (
  <div style={{ position: "absolute", left: 40, right: 40, top: 24, display: "flex", alignItems: "center", gap: 18, fontFamily: FONT }}>
    <span style={{ fontSize: 18, fontWeight: 900, color: ink }}>AI 是怎么工作的</span>
    <span style={{ fontSize: 13, fontFamily: MONO, color: `${ink}88` }}>EP.01 / {SECTIONS[index - 1]}</span>
    <div style={{ flex: 1, height: 6, borderRadius: 999, background: `${ink}16`, overflow: "hidden", marginLeft: 16 }}>
      <div style={{ height: "100%", width: `${((index - 1 + p) / 7) * 100}%`, background: accent, borderRadius: 999 }} />
    </div>
    <span style={{ fontSize: 13, fontFamily: MONO, color: `${ink}88` }}>{String(index).padStart(2, "0")} / 07</span>
  </div>
);

const Rail: React.FC<{ p: number; index: number; ink: string; accent: string }> = ({ p, index, ink, accent }) => (
  <div style={{ position: "absolute", left: 40, right: 40, top: 892, display: "flex", gap: 6, fontFamily: FONT }}>
    {SECTIONS.map((s, i) => {
      const active = i + 1 === index;
      const done = i + 1 < index;
      return (
        <div key={s} style={{ flex: 1 }}>
          <div style={{ height: 4, borderRadius: 999, background: active || done ? accent : `${ink}18`, opacity: active ? 1 : done ? 0.6 : 0.4 }} />
          <div style={{ marginTop: 6, fontSize: 12, fontWeight: active ? 900 : 700, color: active ? accent : `${ink}66` }}>{s}</div>
        </div>
      );
    })}
  </div>
);

const Chip: React.FC<{
  p: number;
  delay: number;
  x: number;
  y: number;
  label: string;
  value: string;
  ink: string;
  accent: string;
}> = ({ p, delay, x, y, label, value, ink, accent }) => (
  <div style={{ position: "absolute", left: x, top: y }}>
    <PopIn p={p} delay={delay} y={10} scaleFrom={0.94}>
      <div style={{ display: "inline-flex", alignItems: "baseline", gap: 8, background: "#FFFDF8", border: `1.5px solid ${accent}44`, borderRadius: 999, padding: "7px 14px", boxShadow: "0 8px 20px rgba(27,24,21,0.12)" }}>
        <span style={{ fontSize: 13, fontWeight: 800, color: `${ink}77` }}>{label}</span>
        <span style={{ fontSize: 20, fontWeight: 900, color: accent, fontFamily: MONO }}>{value}</span>
      </div>
    </PopIn>
  </div>
);

const Shell: React.FC<{
  p: number;
  index: number;
  title: string;
  c1: string;
  c2: string;
  accent: string;
  dark?: boolean;
  ghost: string;
  ghostX?: number;
  ghostY?: number;
  ghostSize?: number;
  children: React.ReactNode;
}> = ({ p, index, title, c1, c2, accent, dark, ghost, ghostX = 860, ghostY = 560, ghostSize = 320, children }) => {
  const ink = dark ? LIGHT : INK;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT, overflow: "hidden" }}>
      <GridBg ink={ink} p={p} />
      <Ghost text={ghost} x={ghostX} y={ghostY} size={ghostSize} ink={ink} p={p} />
      <Hud p={p} index={index} ink={ink} accent={accent} />
      <div style={{ position: "absolute", left: 80, top: 118, width: 480 }}>
        <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: 3, color: accent }}>{SECTIONS[index - 1]}</div>
        <div style={{ fontSize: 44, fontWeight: 900, color: ink, marginTop: 10, lineHeight: 1.2 }}>
          <HighlightSweep p={p} text={title} color={`${accent}22`} fontSize={44} ink={ink} />
        </div>
      </div>
      {children}
      <Rail p={p} index={index} ink={ink} accent={accent} />
    </AbsoluteFill>
  );
};

export const Scene01_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={1} title="100 页文档，没读完就忘" c1={c1} c2={c2} accent={accent} ghost="100" ghostX={860} ghostY={420} ghostSize={360}>
    <div style={{ position: "absolute", left: 80, top: 360 }}>
      <CountUp p={p} to={100} suffix=" 页" color={RED} fontSize={96} />
      <div style={{ fontSize: 20, fontWeight: 800, color: `${INK}88`, marginTop: 8 }}>一次丢进去，账单照走</div>
    </div>
    <Chip p={p} delay={0.25} x={80} y={560} label="账单" value="¥0.08" ink={INK} accent={RED} />
    <Chip p={p} delay={0.4} x={80} y={650} label="输入" value="48K" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 120, width: 780 }}>
      <FileTree p={Math.min(1, 0.1 + p * 0.9)} accent={accent} ink={INK} files={["合同.pdf", "附件 A", "附件 B", "扫描件 01-80"]} badge="100 页" width={780} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 440, width: 780 }}>
      <BillingPanel p={Math.min(1, 0.1 + p * 0.9)} accent={accent} ink={INK} inputK={48} outputK={2.4} cost={0.08} note="示例：一天问 50 次 ≈ ¥4" width={780} />
    </div>
  </Shell>
);

export const Scene02_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={2} title="AI 按块收费，不按字数" c1={c1} c2={c2} accent={accent} ghost="TOKEN" ghostX={780} ghostY={360} ghostSize={300}>
    <div style={{ position: "absolute", left: 80, top: 360 }}>
      <div style={{ fontSize: 20, fontWeight: 800, color: `${INK}88` }}>这句话</div>
      <CountUp p={p} to={7} suffix=" token" color={RED} fontSize={92} />
    </div>
    <Chip p={p} delay={0.3} x={80} y={540} label="15 个字" value="7 token" ink={INK} accent={RED} />
    <Chip p={p} delay={0.45} x={80} y={630} label="废话" value="+账单" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 130, width: 780 }}>
      <TokenGrid p={Math.min(1, 0.2 + p * 0.8)} accent={accent} ink={INK} tokens={CN} label="15 个字 → 7 块" fontSize={38} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 500, width: 780 }}>
      <BillingPanel p={Math.min(1, 0.2 + p * 0.8)} accent={accent} ink={INK} inputK={48} outputK={2.4} cost={0.08} note="输入、输出都算钱" width={780} />
    </div>
  </Shell>
);

export const Scene03_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={3} title="100 页放进去，中间就丢" c1={c1} c2={c2} accent={accent} dark ghost="50" ghostX={860} ghostY={420} ghostSize={360}>
    <div style={{ position: "absolute", left: 80, top: 360, width: 480, fontSize: 22, fontWeight: 800, color: `${LIGHT}CC`, lineHeight: 1.55 }}>
      开头记得，中间没印象。<br />桌子就那么大，堆太多就掉。
    </div>
    <Chip p={p} delay={0.25} x={80} y={560} label="第 50 页" value="没印象" ink={LIGHT} accent={RED} />
    <Chip p={p} delay={0.4} x={80} y={650} label="上下文" value="满了" ink={LIGHT} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 300, width: 780 }}>
      <DocTimeline p={Math.min(1, 0.2 + p * 0.8)} accent={accent} ink={LIGHT} pages={100} gapStart={35} gapEnd={65} width={780} />
    </div>
  </Shell>
);

export const Scene04_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={4} title="块数不等于字数" c1={c1} c2={c2} accent={accent} ghost="7 / 3 / 12" ghostX={760} ghostY={420} ghostSize={240}>
    <div style={{ position: "absolute", left: 80, top: 360, width: 480, fontSize: 22, fontWeight: 800, color: `${INK}88`, lineHeight: 1.55 }}>
      同一个词，不同模型切法不同。<br />用字数估钱，会估错。
    </div>
    <Chip p={p} delay={0.2} x={80} y={540} label="中文" value="7 token" ink={INK} accent={RED} />
    <Chip p={p} delay={0.35} x={80} y={630} label="英文" value="3 token" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 100, width: 780 }}>
      <TokenGrid p={Math.min(1, 0.2 + p * 0.8)} accent={accent} ink={INK} tokens={CN} label="中文 15 字 → 7 块" fontSize={32} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 380, width: 780 }}>
      <TokenGrid p={Math.min(1, 0.2 + p * 0.8)} accent={accent} ink={INK} tokens={EN} label="英文短句 → 3 块" fontSize={32} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 640, width: 780 }}>
      <TokenGrid p={Math.min(1, 0.2 + p * 0.8)} accent={accent} ink={INK} tokens={MODEL} label="模型名 24 字符 → 12 块" fontSize={26} />
    </div>
  </Shell>
);

export const Scene05_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={5} title="分段喂，别整本放" c1={c1} c2={c2} accent={accent} ghost="10" ghostX={900} ghostY={420} ghostSize={360}>
    <div style={{ position: "absolute", left: 80, top: 360, width: 480, fontSize: 22, fontWeight: 800, color: `${INK}88`, lineHeight: 1.55 }}>
      先分段，再按段回答，<br />最后要它指出原文。
    </div>
    <Chip p={p} delay={0.25} x={80} y={540} label="步骤" value="3 步" ink={INK} accent={RED} />
    <Chip p={p} delay={0.4} x={80} y={630} label="100 页 →" value="10 段" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 100, width: 780 }}>
      <FileTree p={Math.min(1, 0.1 + p * 0.9)} accent={accent} ink={INK} title="合同.pdf" files={["附件 A", "附件 B"]} badge="拆成 10 段" width={780} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 430, width: 780, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <span style={{ fontSize: 18, fontWeight: 800, color: `${INK}77` }}>拆段</span>
      <CountUp p={Math.min(1, 0.1 + p * 0.9)} to={10} suffix=" 段" color={accent} fontSize={26} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 490, width: 780 }}>
      <SplitMerge p={Math.min(1, 0.1 + p * 0.9)} count={10} accent={accent} ink={INK} width={780} />
    </div>
  </Shell>
);

export const Scene06_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={6} title="答案能指回原文哪一段" c1={c1} c2={c2} accent={accent} ghost="P.12" ghostX={820} ghostY={420} ghostSize={300}>
    <div style={{ position: "absolute", left: 80, top: 360, width: 480, fontSize: 22, fontWeight: 800, color: `${INK}88`, lineHeight: 1.55 }}>
      钱花在有用的 token 上，<br />不花在废话上。
    </div>
    <Chip p={p} delay={0.25} x={80} y={540} label="答案" value="10 段" ink={INK} accent={RED} />
    <Chip p={p} delay={0.4} x={80} y={630} label="出处" value="P.12" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 560, top: 100, width: 840 }}>
      <AnswerGrid p={Math.min(1, 0.1 + p * 0.9)} accent={accent} ink={INK} answers={ANSWERS} width={840} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 560 }}>
      <CountUp p={Math.min(1, 0.1 + p * 0.9)} to={10} suffix=" 段答案" color={accent} fontSize={28} />
    </div>
  </Shell>
);

export const Scene07_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={7} title="大模型怎么训练" c1={c1} c2={c2} accent={accent} ghost="NEXT" ghostX={760} ghostY={420} ghostSize={320}>
    <div style={{ position: "absolute", left: 80, top: 360, width: 480, fontSize: 22, fontWeight: 800, color: `${INK}88`, lineHeight: 1.55 }}>
      它只学一件事：<br />猜下一个 token。
    </div>
    <Chip p={p} delay={0.25} x={80} y={540} label="训练" value="循环" ink={INK} accent={RED} />
    <Chip p={p} delay={0.4} x={80} y={630} label="下一步" value="预告" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 720, top: 240, width: 560 }}>
      <TrainingLoop p={p} accent={accent} ink={INK} steps={["数据", "token", "猜下一个", "更新"]} width={500} />
    </div>
  </Shell>
);

export const SCENE43_MAP: Record<string, React.FC<GenSceneProps>> = {
  "gen:wk49-ai-token:01": Scene01_43,
  "gen:wk49-ai-token:02": Scene02_43,
  "gen:wk49-ai-token:03": Scene03_43,
  "gen:wk49-ai-token:04": Scene04_43,
  "gen:wk49-ai-token:05": Scene05_43,
  "gen:wk49-ai-token:06": Scene06_43,
  "gen:wk49-ai-token:07": Scene07_43,
};
