// Scene09 · 教程第 3 步：进仓库跑 review；老仓库换 scan
import React from "react";
import type { GenSceneProps } from "../types";
import { Card, Mono, Paper, RED, Rule, StepBadge, Tag, Terminal, easeOut, win } from "./ui";

const Scene09: React.FC<GenSceneProps> = ({ p, c1, c2, accent }) => {
  const runT = win(p, 0.06, 0.24);
  const scanT = win(p, 0.28, 0.5);
  const commentT = win(p, 0.54, 0.74);
  const scanCardT = win(p, 0.76, 0.9);

  return (
    <Paper c1={c1} c2={c2} grid={64} gridOpacity={0.06}>
      <Mono size={22} color="rgba(23,20,16,0.5)" style={{ position: "absolute", left: 90, top: 312, letterSpacing: 5 }}>
        STEP 03 / RUN A REVIEW
      </Mono>
      <StepBadge n="03" label="REVIEW" t={win(p, 0.02, 0.14)} x={822} y={298} />

      <Terminal x={84} y={384} w={912} h={380} t={runT} title="terminal — your-repo">
        <div style={{ fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 22, lineHeight: 1.7 }}>
          <div style={{ color: "#8FD3B2" }}>$ <span style={{ color: "#FFFDF7" }}>ocr review</span></div>
          <div style={{ marginTop: 10, color: "rgba(255,253,247,0.64)", opacity: scanT }}>
            <div><span style={{ color: "#8FD3B2" }}>→</span> selecting changed files</div>
            <div><span style={{ color: "#8FD3B2" }}>✓</span> file bundles ready</div>
            <div><span style={{ color: "#8FD3B2" }}>✓</span> rules matched by path &amp; language</div>
            <div><span style={{ color: "#8FD3B2" }}>✓</span> agent reading full files &amp; related diffs</div>
            <div style={{ marginTop: 8, color: "#F1C75B" }}>→ posting line-level comments</div>
          </div>
        </div>
      </Terminal>

      {/* diff + 评论 */}
      <Card x={84} y={800} w={912} h={318} t={commentT} fill="#1B1C1A" border="rgba(255,253,247,0.2)">
        <div style={{ padding: "20px 24px" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <Mono size={18} color="rgba(255,253,247,0.5)">UserService.java</Mono>
            <span style={{ marginLeft: 12, fontFamily: '"Cascadia Mono", monospace', fontSize: 17, color: "#F1C75B", border: "1px solid rgba(241,199,91,0.45)", padding: "2px 7px", borderRadius: 5 }}>L41</span>
            <span style={{ marginLeft: "auto", fontFamily: '"Cascadia Mono", monospace', fontSize: 17, color: "#F1C75B" }}>NPE · 高置信</span>
          </div>
          <div style={{ marginTop: 16, fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 22, lineHeight: 1.85, color: "rgba(255,253,247,0.76)" }}>
            <div style={{ display: "flex", gap: 14 }}><span style={{ width: 30, color: "rgba(255,253,247,0.26)" }}>40</span><span>public void audit(User user) {"{"}</span></div>
            <div style={{ display: "flex", gap: 14, background: "rgba(200,69,45,0.2)", borderLeft: `4px solid ${RED}`, marginLeft: -8, paddingLeft: 8 }}>
              <span style={{ width: 30, color: "rgba(255,253,247,0.45)" }}>41</span>
              <span><span style={{ color: RED }}>-</span> if (user.getRole().equals("admin")) {"{"}</span>
            </div>
            <div style={{ display: "flex", gap: 14 }}><span style={{ width: 30, color: "rgba(255,253,247,0.26)" }}>42</span><span style={{ color: "rgba(255,253,247,0.4)" }}>　　audit.log(user.getId());</span></div>
          </div>
        </div>
        <div style={{ position: "absolute", right: 24, top: 72, width: 350, background: "#FFFDF7", border: `2px solid ${RED}`, borderRadius: 13, padding: "14px 16px", transform: `translateX(${(1 - easeOut(commentT)) * 40}px)` }}>
          <div style={{ fontSize: 20, lineHeight: 1.45 }}>user.getRole() 可能为空，先判空再调用 equals。</div>
          <div style={{ marginTop: 8, fontFamily: '"Cascadia Mono", monospace', fontSize: 16, color: "rgba(23,20,16,0.48)" }}>rule: NPE · line 41</div>
        </div>
      </Card>

      {/* scan 分支 */}
      <Card x={560} y={1156} w={436} h={112} t={scanCardT} fill="rgba(255,253,247,0.72)" shadow={false}>
        <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "0 20px", gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: "rgba(36,92,90,0.12)", color: "#245C5A", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: '"Cascadia Mono", monospace', fontSize: 20 }}>02</div>
          <div>
            <div style={{ fontFamily: '"Cascadia Mono", monospace', fontSize: 25, fontWeight: 800 }}>ocr scan</div>
            <div style={{ fontSize: 18, color: "rgba(23,20,16,0.5)" }}>没有 diff？全仓也能审</div>
          </div>
        </div>
      </Card>

      <Tag x={88} y={1150} t={scanCardT} color={RED} rotate={-2}>review 审改动 · scan 扫全仓</Tag>
      <Rule x={90} y={1300} w={300} t={win(p, 0.88, 0.98)} color={accent} />
    </Paper>
  );
};

export default Scene09;
