// 原语 6/6：SoftDepth —— 伪景深：背景高斯虚化 + 前景锐利 + 暗角聚焦。
// 治的 PPT 病：所有图层一样清晰，画面没有"焦点在哪"。
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { ease, type EaseName } from "../ease";
import { clamp01 } from "./_shared";

export const SoftDepth: React.FC<{
  p: number;
  bg: string; // 背景图（相对 public/）
  fg?: string; // 前景图（可选）
  width: number;
  height: number;
  /** 背景最大模糊半径 */
  blur?: number;
  /** 在 p 的这个位置完成"从糊到清" */
  focusAt?: number;
  easeName?: EaseName;
  /** 暗角强度 0~1 */
  vignette?: number;
  fgScale?: number;
}> = ({
  p,
  bg,
  fg,
  width,
  height,
  blur = 22,
  focusAt = 0.45,
  easeName = "softOut",
  vignette = 0.4,
  fgScale = 0.72,
}) => {
  const t = clamp01(p);
  // 0 → 全糊；focusAt 之后保持清晰
  const focus = ease(easeName, clamp01(t / Math.max(0.001, focusAt)));
  const bgBlur = blur * (1 - focus);

  return (
    <AbsoluteFill style={{ background: "#0E0D0C", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: "scale(1.08)" }}>
        <Img
          src={staticFile(bg)}
          style={{ width, height, objectFit: "cover", filter: `blur(${bgBlur.toFixed(2)}px) brightness(0.82)` }}
        />
      </AbsoluteFill>

      {/* 暗角：把注意力压向中央 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 38%, rgba(0,0,0,${(vignette * (0.4 + 0.6 * focus)).toFixed(3)}) 100%)`,
        }}
      />

      {fg ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <Img
            src={staticFile(fg)}
            style={{
              width: width * fgScale,
              height: height * fgScale,
              objectFit: "contain",
              transform: `translateY(${(1 - focus) * 26}px) scale(${0.97 + 0.03 * focus})`,
              filter: "drop-shadow(0 24px 60px rgba(0,0,0,0.55))",
            }}
          />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
