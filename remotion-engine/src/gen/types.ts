// AI 现场编写场景的类型合同（backend gen_scenes.py 约定）。
// 生成的组件位于 src/gen/<pid>/SceneNN.tsx，props 语义：
//   p      本镜进度 0~1（全部动画由 p 驱动，确定性）
//   c1/c2  调色板两色（大面积铺陈）
//   accent 强调色（高亮/发光点缀）
//   speed  0.5~2 速度微调
//   seed   确定性随机种子（随机只准用 rand(seed+k) 家族）
import type React from "react";
import type { VisualSpec } from "../dv/types";

export interface GenSceneMark {
  /** 本句在镜内的起点（0~1，已按镜长归一） */
  start: number;
  /** 本句在镜内的时长（0~1） */
  dur: number;
}

export interface GenSceneLine {
  /** 台词文本（场景可据此做关键词/数字视觉，不需要猜） */
  text: string;
  /** 本句在镜内的起点（秒，相对本镜） */
  start: number;
  /** 本句在镜内的时长（秒） */
  dur: number;
  /** 本句在镜内的序号（0 起） */
  index: number;
}

export interface GenSceneLayout {
  width: number;
  height: number;
  /** 平台安全区（已按 safeScale 换算成 1080×1920 画布坐标） */
  safe: { x: number; y: number; w: number; h: number };
  /** 字幕带：top 之上不放主体；bottom 以下是进度条 */
  subtitle: { top: number; bottom: number };
  /** 数据卡默认落点（upper/lower），场景可主动让位 */
  card: { upper: number; lower: number; height: number };
  /** HUD/镜标签区 */
  hud: { top: number; left: number };
}

export interface GenSceneProps {
  p: number;
  c1: string;
  c2: string;
  accent: string;
  speed: number;
  seed: number;
  /**
   * 逐句时间窗（P0 数据游标用）：场景可以把“解说某事件”的那一句映射到确定的 p，
   * 让游标在念到该事件时停在事件日，而不是线性扫过去。
   */
  marks?: GenSceneMark[];
  /** 逐句台词与真实秒数（P2）：场景可以读文案、跟着旁白推进，而不是只有 p */
  lines?: GenSceneLine[];
  /** 画布/安全区/字幕带/卡片落点（P2）：场景主动避开信息层，而不是盲画 */
  layout?: GenSceneLayout;
}

export type GenSceneComponent = React.FC<GenSceneProps>;

/**
 * P2：AI 现场编写的数据卡（src/gen/<pid>/CardNN.tsx）。
 * 外壳（位置/尺寸/进出场/配色）由 visual.style 控制，组件只画卡内内容，
 * 因此可以任意用 React/SVG/Canvas 排版，不必改引擎。
 */
export interface GenCardProps {
  spec: VisualSpec;
  /** 卡片出现后的进度 0~1（1=已完全出现） */
  p: number;
  accent: string;
  paper: boolean;
  ink: string;
  sub: string;
  font?: string;
  width: number;
  height: number;
}

export type GenCardComponent = React.FC<GenCardProps>;
