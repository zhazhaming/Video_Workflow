// 原语 5/6：LayerParallax —— 前 / 中 / 后景不同速度位移，造出"空间"。
// 治的 PPT 病：整张图一起平移，画面是平的。
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { clamp01 } from "./_shared";

export type ParallaxLayer = {
  src: string; // 相对 public/ 的图片路径
  depth: number; // 0 = 不动（背景），1 = 动得最多（前景）
  scale?: number;
  opacity?: number;
  /** 额外垂直偏移（px），默认由 depth 推 */
  yOffset?: number;
};

export const LayerParallax: React.FC<{
  p: number;
  layers: ParallaxLayer[];
  width: number;
  height: number;
  /** 最大位移（px），depth=1 的层走满这个距离 */
  range?: number;
  /** 位移方向：y = 上下，x = 左右 */
  axis?: "x" | "y";
  background?: string;
}> = ({ p, layers, width, height, range = 120, axis = "y", background }) => {
  const t = clamp01(p) - 0.5; // -0.5 ~ 0.5
  return (
    <AbsoluteFill style={{ background, overflow: "hidden" }}>
      {layers.map((l, i) => {
        const shift = t * range * clamp01(l.depth) * 2;
        const scale = l.scale ?? 1 + clamp01(l.depth) * 0.06;
        return (
          <AbsoluteFill
            key={`${i}-${l.src}`}
            style={{
              opacity: l.opacity ?? 1,
              transform:
                axis === "y"
                  ? `translate3d(0, ${shift + (l.yOffset ?? 0)}px, 0) scale(${scale})`
                  : `translate3d(${shift + (l.yOffset ?? 0)}px, 0, 0) scale(${scale})`,
              willChange: "transform",
            }}
          >
            <Img
              src={staticFile(l.src)}
              style={{ width, height, objectFit: "cover" }}
            />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};
