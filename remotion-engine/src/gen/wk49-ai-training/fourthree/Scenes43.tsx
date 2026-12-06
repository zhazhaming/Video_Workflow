// wk49-ai-training 的 4:3 横屏场景组（1440×1080）——高密度版。
// 语法沿用 01：顶部 HUD + 满屏主视觉 + 背景网格/ghost 数字 + 悬浮 chip + 底部 7 段进度轨。
import React from "react";
import { AbsoluteFill } from "remotion";
import type { GenSceneProps } from "../../types";
import {
  AnswerGrid,
  ChatStream,
  ContextWindow,
  CountUp,
  FlowSteps,
  HighlightSweep,
  PopIn,
  ProbabilityBars,
  TempSlider,
  TokenGrid,
} from "../../kits/ai-tech";

const FONT =
  '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const MONO = '"JetBrains Mono","Cascadia Code",Consolas,monospace';
const INK = "#1B1B22";
const LIGHT = "#F4EFE6";
const RED = "#C8452D";
const SECTIONS = ["翻车", "接龙", "凭什么", "幻觉", "给资料", "对比", "温度"];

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
  text, x, y, size, ink, p,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, fontFamily: MONO, fontSize: size, fontWeight: 900,
      letterSpacing: -6, color: ink, opacity: 0.055,
      transform: `translateY(${Math.sin(p * Math.PI * 2) * 6}px)`,
      pointerEvents: "none", whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

const Hud: React.FC<{ p: number; index: number; ink: string; accent: string }> = ({ p, index, ink, accent }) => (
  <div style={{ position: "absolute", left: 40, right: 40, top: 24, display: "flex", alignItems: "center", gap: 18, fontFamily: FONT }}>
    <span style={{ fontSize: 18, fontWeight: 900, color: ink }}>AI 到底会不会</span>
    <span style={{ fontSize: 13, fontFamily: MONO, color: `${ink}88` }}>EP.02 / {SECTIONS[index - 1]}</span>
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
  p: number; delay: number; x: number; y: number; label: string; value: string; ink: string; accent: string;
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
  p: number; index: number; title: string; c1: string; c2: string; accent: string;
  dark?: boolean; ghost: string; ghostX?: number; ghostY?: number; ghostSize?: number; children: React.ReactNode;
}> = ({ p, index, title, c1, c2, accent, dark, ghost, ghostX = 860, ghostY = 560, ghostSize = 320, children }) => {
  const ink = dark ? LIGHT : INK;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${c1}, ${c2})`, fontFamily: FONT, overflow: "hidden" }}>
      <GridBg ink={ink} p={p} />
      <Ghost text={ghost} x={ghostX} y={ghostY} size={ghostSize} ink={ink} p={p} />
      <Hud p={p} index={index} ink={ink} accent={accent} />
      <div style={{ position: "absolute", left: 80, top: 118, width: 480 }}>
        <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: 3, color: accent }}>{SECTIONS[index - 1]}</div>
        <div style={{ fontSize: 38, fontWeight: 900, color: ink, marginTop: 10, lineHeight: 1.25 }}>
          <HighlightSweep p={p} text={title} color={`${accent}22`} fontSize={38} ink={ink} />
        </div>
      </div>
      {children}
      <Rail p={p} index={index} ink={ink} accent={accent} />
    </AbsoluteFill>
  );
};

const PAIRS = [["天气", "好"], ["谢谢", "你"], ["因为", "所以"], ["首先", "其次"]];

export const Scene01_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={1} title="100 个字，猜了上百次" c1={c1} c2={c2} accent={accent} ghost="100" ghostX={850} ghostY={380} ghostSize={420}>
    <div style={{ position: "absolute", left: 80, top: 380 }}>
      <CountUp p={p} to={100} suffix=" 个字" color={RED} fontSize={100} />
      <div style={{ fontSize: 22, fontWeight: 800, color: `${INK}88`, marginTop: 8 }}>每一次，都要猜下一个</div>
    </div>
    <Chip p={p} delay={0.25} x={80} y={570} label="回答" value="接龙" ink={INK} accent={RED} />
    <Chip p={p} delay={0.4} x={80} y={660} label="猜测" value="100+" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 120, width: 780 }}>
      <ChatStream
        p={Math.min(1, 0.1 + p * 0.9)}
        accent={accent}
        ink={INK}
        question="帮我写一句天气文案"
        tokens={["今天", "天气", "真好", "，", "适合", "出门", "走走", "。"]}
        note="每吐一个字，都是一次选择"
        width={780}
      />
    </div>
    <div style={{ position: "absolute", left: 600, top: 500, width: 780 }}>
      <TokenGrid p={Math.min(1, 0.15 + p * 0.85)} accent={accent} ink={INK} tokens={["今天", "天气", "真好", "，", "适合", "出门"]} label="生成过程" fontSize={32} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 750, width: 780 }}>
      <FlowSteps p={Math.min(1, 0.15 + p * 0.85)} accent={accent} ink={INK} steps={["猜字", "接上", "再猜"]} />
    </div>
  </Shell>
);

export const Scene02_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={2} title="下一个词，是一道选择题" c1={c1} c2={c2} accent={accent} ghost="?" ghostX={980} ghostY={360} ghostSize={440}>
    <div style={{ position: "absolute", left: 80, top: 380, width: 480, fontSize: 22, fontWeight: 800, color: `${INK}88`, lineHeight: 1.55 }}>
      给它前半句，<br />它只选概率最高的。<br />选完接上去，再猜下一个。
    </div>
    <Chip p={p} delay={0.22} x={80} y={590} label="候选" value="3 个" ink={INK} accent={RED} />
    <Chip p={p} delay={0.36} x={80} y={680} label="选中" value="好 62%" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 130, width: 780 }}>
      <ProbabilityBars
        p={Math.min(1, 0.1 + p * 0.9)}
        accent={accent}
        ink={INK}
        prompt="今天天气真 ___"
        candidates={[{ label: "好", prob: 0.62 }, { label: "不错", prob: 0.21 }, { label: "热", prob: 0.09 }]}
        chosen={0}
        width={780}
      />
    </div>
    <div style={{ position: "absolute", left: 600, top: 560, width: 780 }}>
      <TokenGrid p={Math.min(1, 0.2 + p * 0.8)} accent={accent} ink={INK} tokens={["好", "，", "明天", "天气", "也", "不错"]} label="接上去再猜" fontSize={30} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 720, width: 780 }}>
      <FlowSteps p={Math.min(1, 0.15 + p * 0.85)} accent={accent} ink={INK} steps={["选最高", "接上去", "再猜"]} />
    </div>
  </Shell>
);

export const Scene03_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={3} title="它见过 15.6 万亿个 token" c1={c1} c2={c2} accent={accent} ghost="15.6T" ghostX={820} ghostY={360} ghostSize={260}>
    <div style={{ position: "absolute", left: 80, top: 380 }}>
      <CountUp p={p} to={15.6} decimals={1} suffix=" 万亿" color={RED} fontSize={96} />
      <div style={{ fontSize: 20, fontWeight: 800, color: `${INK}88`, marginTop: 6 }}>公开数据 · Llama 3 405B</div>
    </div>
    <Chip p={p} delay={0.24} x={80} y={590} label="token" value="词块" ink={INK} accent={RED} />
    <Chip p={p} delay={0.38} x={80} y={680} label="存的是" value="搭配" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 120, width: 780 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {PAIRS.map(([a, b], i) => (
          <PopIn key={`${a}-${b}`} p={p} delay={0.12 + i * 0.07} y={8} scaleFrom={0.95}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, background: "#FFFDF8", border: `1.5px solid ${INK}18`, borderRadius: 10, padding: "12px 14px", fontSize: 24, fontWeight: 850, color: INK }}>
              <span>{a}</span><span style={{ color: accent }}>→</span><span>{b}</span>
            </div>
          </PopIn>
        ))}
      </div>
    </div>
    <div style={{ position: "absolute", left: 600, top: 430, width: 780 }}>
      <TokenGrid p={Math.min(1, 0.2 + p * 0.8)} accent={accent} ink={INK} tokens={["它", "存", "的", "不是", "原文", "，", "是", "词", "的", "搭配"]} label="token 就是词块" fontSize={26} showCount={false} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 720, width: 780, fontSize: 24, fontWeight: 800, color: `${INK}88` }}>
      所以它像懂，其实在配模式。
    </div>
  </Shell>
);

export const Scene04_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={4} title="不知道，也会编一个最顺的" c1={c1} c2={c2} accent={accent} dark ghost="812" ghostX={880} ghostY={380} ghostSize={360}>
    <div style={{ position: "absolute", left: 80, top: 380 }}>
      <div style={{ fontSize: 22, fontWeight: 900, color: `${LIGHT}CC` }}>2024 年 · 一家航司</div>
      <div style={{ marginTop: 8 }}><CountUp p={p} to={812} suffix=" 加元" color={RED} fontSize={84} /></div>
      <div style={{ fontSize: 20, fontWeight: 700, color: `${LIGHT}99`, marginTop: 8 }}>为一句「听起来对」的话买单</div>
    </div>
    <Chip p={p} delay={0.24} x={80} y={620} label="政策" value="编的" ink={LIGHT} accent={RED} />
    <Chip p={p} delay={0.38} x={80} y={710} label="语气" value="很像真的" ink={LIGHT} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 120, width: 780 }}>
      <div style={{ background: "#FFFDF8", border: `2px solid ${accent}66`, borderRadius: 16, padding: "16px 18px", boxShadow: "0 18px 46px rgba(0,0,0,0.4)" }}>
        <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: 2, color: "#1B1B2277" }}>客服机器人</div>
        <div style={{ marginTop: 12, display: "flex", justifyContent: "flex-end" }}>
          <div style={{ maxWidth: "84%", background: "#1B1B22", color: "#F4EFE6", borderRadius: "12px 12px 3px 12px", padding: "10px 14px", fontSize: 20, fontWeight: 700 }}>我奶奶刚去世，能退票吗？</div>
        </div>
        <PopIn p={p} delay={0.24} y={6}>
          <div style={{ marginTop: 12, maxWidth: "94%", background: `${accent}12`, border: `1.5px solid ${accent}55`, borderRadius: "12px 12px 12px 3px", padding: "12px 14px", fontSize: 22, fontWeight: 750, color: "#1B1B22", lineHeight: 1.45 }}>
            可以。购票后 90 天内，可申请丧亲优惠。
          </div>
        </PopIn>
        <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "#1B1B2288" }}>没有这条政策，但语气很确定</span>
          <span style={{ border: `3px solid ${accent}`, color: accent, borderRadius: 8, padding: "4px 12px", fontSize: 22, fontWeight: 900, letterSpacing: 2, transform: "rotate(-8deg)" }}>编的</span>
        </div>
      </div>
    </div>
    <div style={{ position: "absolute", left: 600, top: 560, width: 780, fontSize: 24, fontWeight: 800, color: `${LIGHT}CC`, lineHeight: 1.5 }}>
      它没有「不知道」这个选项，<br />只有「下一个最顺的词」。
    </div>
  </Shell>
);

export const Scene05_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={5} title="把资料放进上下文" c1={c1} c2={c2} accent={accent} ghost="128K" ghostX={820} ghostY={380} ghostSize={280}>
    <div style={{ position: "absolute", left: 80, top: 380, width: 480 }}>
      {[
        ["1", "先给资料", "别空手猜"],
        ["2", "原文贴进去", "只答这一段"],
        ["3", "找不到", "就说找不到"],
      ].map(([n, t, s], i) => (
        <PopIn key={n} p={p} delay={0.12 + i * 0.09} y={8}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderBottom: i < 2 ? `1px dashed ${INK}14` : "none" }}>
            <span style={{ width: 32, height: 32, borderRadius: 8, border: `2px solid ${accent}`, color: accent, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 900 }}>{n}</span>
            <div>
              <div style={{ fontSize: 22, fontWeight: 900, color: INK }}>{t}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: `${INK}66` }}>{s}</div>
            </div>
          </div>
        </PopIn>
      ))}
    </div>
    <Chip p={p} delay={0.25} x={80} y={700} label="窗口" value="128K" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 130, width: 780 }}>
      <ContextWindow
        p={Math.min(1, 0.1 + p * 0.9)}
        accent={accent}
        ink={INK}
        chunks={["P1-10", "P11-20", "P21-30", "P31-40", "P41-50", "P51-60", "P61-70", "P71-80", "P81-90", "P91-100"]}
        active={2}
        prompt="只根据第 3 段回答：违约金是多少？"
        width={780}
      />
    </div>
    <div style={{ position: "absolute", left: 600, top: 470, width: 780 }}>
      <TokenGrid p={Math.min(1, 0.2 + p * 0.8)} accent={accent} ink={INK} tokens={["只", "根据", "第 3 段", "，", "找不到", "就", "说", "找不到"]} label="回答的边界" fontSize={28} showCount={false} />
    </div>
  </Shell>
);

export const Scene06_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={6} title="裸问 vs 给资料" c1={c1} c2={c2} accent={accent} ghost="P.3" ghostX={880} ghostY={380} ghostSize={320}>
    <div style={{ position: "absolute", left: 80, top: 380, width: 480, fontSize: 22, fontWeight: 800, color: `${INK}88`, lineHeight: 1.55 }}>
      裸问，它给你一段顺口的话。<br />给资料再问，它能指回原文。
    </div>
    <Chip p={p} delay={0.24} x={80} y={590} label="裸问" value="可能编" ink={INK} accent={RED} />
    <Chip p={p} delay={0.38} x={80} y={680} label="给资料" value="P.3" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 120, width: 780, display: "flex", gap: 12 }}>
      <PopIn p={p} delay={0.1} y={10}>
        <div style={{ width: 370, background: "#FFFDF8", border: `2px solid #E23A2E66`, borderRadius: 12, padding: "14px 16px", minHeight: 190 }}>
          <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: 2, color: "#E23A2E" }}>裸问</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: INK, marginTop: 8 }}>一段顺口的话</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: `${INK}77`, marginTop: 8, lineHeight: 1.5 }}>听起来都对，<br />但指不出出处。</div>
          <div style={{ marginTop: 10, fontSize: 16, fontWeight: 900, color: "#E23A2E" }}>可能编</div>
        </div>
      </PopIn>
      <PopIn p={p} delay={0.22} y={10}>
        <div style={{ width: 370, background: "#FFFDF8", border: `2px solid ${accent}`, borderRadius: 12, padding: "14px 16px", minHeight: 190 }}>
          <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: 2, color: accent }}>给资料</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: INK, marginTop: 8 }}>指回原文</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: `${INK}77`, marginTop: 8, lineHeight: 1.5 }}>答案后面带页码，<br />能回去核对。</div>
          <div style={{ marginTop: 10, fontSize: 16, fontWeight: 900, color: accent }}>P.3</div>
        </div>
      </PopIn>
    </div>
    <div style={{ position: "absolute", left: 600, top: 400, width: 780 }}>
      <AnswerGrid p={Math.min(1, 0.15 + p * 0.85)} accent={accent} ink={INK} answers={[{ page: "P.3", text: "违约金 3.7%" }, { page: "P.12", text: "付款周期 30 天" }, { page: "P.41", text: "验收标准 5 条" }, { page: "P.58", text: "保密期 3 年" }]} width={780} />
    </div>
    <div style={{ position: "absolute", left: 600, top: 730, width: 780, fontSize: 24, fontWeight: 850, color: `${INK}88` }}>
      先贴资料，再要出处——今天就能试。
    </div>
  </Shell>
);

export const Scene07_43: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => (
  <Shell p={p} index={7} title="下一条：温度" c1={c1} c2={c2} accent={accent} ghost="T" ghostX={980} ghostY={360} ghostSize={460}>
    <div style={{ position: "absolute", left: 80, top: 380, width: 480 }}>
      <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: 2, color: accent }}>记住</div>
      <div style={{ fontSize: 40, fontWeight: 900, color: INK, marginTop: 8, lineHeight: 1.3 }}>它不是数据库，<br />是概率模型。</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: `${INK}77`, marginTop: 12 }}>同一个问题，为什么每次答案不一样？</div>
    </div>
    <Chip p={p} delay={0.24} x={80} y={660} label="下一条" value="03" ink={INK} accent={RED} />
    <div style={{ position: "absolute", left: 600, top: 130, width: 780 }}>
      <TempSlider
        p={Math.min(1, 0.1 + p * 0.9)}
        accent={accent}
        ink={INK}
        value={1}
        answers={[
          { temp: "0.2", text: "北京今天晴，18 度。" },
          { temp: "1.0", text: "北京今天晴，微风，适合出门。" },
          { temp: "2.0", text: "北京今天像一块刚烤好的面包。" },
        ]}
        width={780}
      />
    </div>
    <div style={{ position: "absolute", left: 600, top: 520, width: 780, fontSize: 24, fontWeight: 800, color: `${INK}88`, lineHeight: 1.5 }}>
      同一个问题，采样不同，答案就不同。<br />下一条，拆温度。
    </div>
  </Shell>
);

export const SCENE43_MAP: Record<string, React.FC<GenSceneProps>> = {
  "gen:wk49-ai-training:01": Scene01_43,
  "gen:wk49-ai-training:02": Scene02_43,
  "gen:wk49-ai-training:03": Scene03_43,
  "gen:wk49-ai-training:04": Scene04_43,
  "gen:wk49-ai-training:05": Scene05_43,
  "gen:wk49-ai-training:06": Scene06_43,
  "gen:wk49-ai-training:07": Scene07_43,
};
