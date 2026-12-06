// 杂志编辑风（Editorial）素材库：类型与契约。
// 每个 shot 通过 `asset` 字段选择一个动效组件；组件拿到整镜信息后自行完成画面与排版。

export type EdTheme = "dark" | "light" | "red";

export type EdLine = {
  text: string;
  start: number; // 镜内相对秒
  dur: number;
};

export type EdShot = {
  id: string;
  asset: string; // registry id，例如 "split-columns"
  image?: string; // 相对 public/ 的图片路径
  image2?: string;
  kicker?: string; // 左上小字 / 栏目
  title: string; // 主标题（可含 \n）
  title2?: string; // 第二行 / 副标题
  number?: string; // 大数字，例如 "427"
  unit?: string; // 单位，例如 "万辆"
  caption?: string; // 小段说明
  meta?: string[]; // 元数据标签
  theme?: EdTheme;
  durationSec: number;
  lines?: EdLine[];
};

export type EdProps = {
  title?: string;
  accent?: string;
  shots: EdShot[];
  bgm?: { src: string; volume: number } | null;
  voice?: { src: string; volume: number } | null;
  grain?: number;
  composition?: string;
};

export type EdAssetProps = {
  shot: EdShot;
  /** 全片绝对帧 */
  frame: number;
  /** 本镜起始帧 */
  start: number;
  /** 本镜时长（帧） */
  duration: number;
  /** 当前主题 */
  theme: EdTheme;
  accent: string;
};
